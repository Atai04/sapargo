import { createSaparGoClient, isSupabaseConfigured } from "@sapargo/db";
import { verifyTicketToken } from "@sapargo/db/tickets";
import { NextResponse } from "next/server";
import { z } from "zod";

const VerifySchema = z.object({
  token: z.string().min(8).max(512),
  markCheckedIn: z.boolean().optional().default(false),
});

function getTicketSecret(): string {
  return (
    process.env.TICKET_SIGNING_SECRET ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.TELEGRAM_WEBHOOK_SECRET ||
    "sapargo-dev-ticket-signing-secret"
  );
}

/**
 * POST /api/tickets/verify
 * Validates a scanned QR voucher token:
 * 1. Verifies HMAC-SHA256 signature & expiration
 * 2. Looks up booking status in Supabase (rejects cancelled tickets)
 * 3. Checks ticket_checkins to prevent duplicate check-in
 */
export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = VerifySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ valid: false, reason: "invalid_request" }, { status: 400 });
    }

    const verification = verifyTicketToken(parsed.data.token, getTicketSecret());
    if (!verification.valid) {
      return NextResponse.json(
        { valid: false, reason: verification.reason },
        { status: verification.reason === "expired" ? 410 : 400 },
      );
    }

    const bookingRef = verification.payload.ref;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!isSupabaseConfigured(sbUrl, serviceKey)) {
      return NextResponse.json({
        valid: true,
        bookingRef,
        status: "signature_verified_only",
        checkedIn: false,
      });
    }

    const adminDb = createSaparGoClient(sbUrl!, serviceKey!);
    const { data: bookingRow } = await adminDb
      .from("tour_bookings" as never)
      .select("booking_ref, traveler_name, people_count, total_usd, status")
      .eq("booking_ref", bookingRef)
      .maybeSingle();

    const booking = bookingRow as {
      booking_ref: string;
      traveler_name: string;
      people_count: number;
      total_usd: number;
      status: string;
    } | null;

    if (!booking) {
      return NextResponse.json({ valid: false, reason: "booking_not_found", bookingRef }, { status: 404 });
    }

    if (booking.status === "cancelled") {
      return NextResponse.json(
        { valid: false, reason: "ticket_cancelled", bookingRef, status: "cancelled" },
        { status: 409 },
      );
    }

    const { data: existingCheckin } = await adminDb
      .from("ticket_checkins" as never)
      .select("booking_ref, checked_in_at")
      .eq("booking_ref", bookingRef)
      .maybeSingle();

    if (existingCheckin) {
      const ci = existingCheckin as { checked_in_at: string };
      return NextResponse.json(
        {
          valid: false,
          reason: "duplicate_checkin",
          bookingRef,
          checkedInAt: ci.checked_in_at,
          travelerName: booking.traveler_name,
          peopleCount: booking.people_count,
        },
        { status: 409 },
      );
    }

    let checkedIn = false;
    if (parsed.data.markCheckedIn) {
      const { error: ciErr } = await adminDb
        .from("ticket_checkins" as never)
        .insert({ booking_ref: bookingRef } as never);
      if (ciErr) {
        return NextResponse.json(
          { valid: false, reason: "duplicate_checkin", bookingRef },
          { status: 409 },
        );
      }
      checkedIn = true;
    }

    return NextResponse.json({
      valid: true,
      bookingRef,
      status: booking.status,
      travelerName: booking.traveler_name,
      peopleCount: booking.people_count,
      totalUsd: Number(booking.total_usd),
      checkedIn,
    });
  } catch (err) {
    return NextResponse.json(
      { valid: false, error: err instanceof Error ? err.message : "Verification error" },
      { status: 500 },
    );
  }
}
