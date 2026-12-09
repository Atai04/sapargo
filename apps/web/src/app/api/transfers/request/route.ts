import { createSaparGoClient, isSupabaseConfigured, sendDriverOrderNotification } from "@sapargo/db";
import { DEFAULT_USD_TO_KGS_RATE } from "@sapargo/shared";
import { NextResponse } from "next/server";
import { z } from "zod";

const VEHICLE_PRICES_USD: Record<"sedan" | "comfort_minivan" | "vip_4x4", number> = {
  sedan: 18,
  comfort_minivan: 28,
  vip_4x4: 38,
};

const AirportTransferRequestSchema = z.object({
  travelerName: z.string().trim().min(2).max(120),
  contactPhone: z.string().trim().min(6).max(40),
  contactEmail: z.string().trim().email().optional().or(z.literal("")),
  flightNumber: z.string().trim().min(2).max(24),
  arrivalDate: z.string().trim().min(8).max(16),
  arrivalTime: z.string().trim().min(4).max(10),
  passengersCount: z.number().int().min(1).max(12),
  luggageCount: z.number().int().min(0).max(20),
  hotelNameAddress: z.string().trim().min(2).max(240),
  vehicleClass: z.enum(["sedan", "comfort_minivan", "vip_4x4"]).default("sedan"),
  notes: z.string().trim().max(400).optional().default(""),
  locale: z.string().trim().max(8).optional().default("en"),
});

function generateBookingRef(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `FRU-${num}`;
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = AirportTransferRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid airport transfer details", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const bookingRef = generateBookingRef();
    const estimatedPriceUsd = VEHICLE_PRICES_USD[d.vehicleClass];
    // Kyrgyzstan is UTC+6 year-round
    const arrivalIso = `${d.arrivalDate}T${d.arrivalTime.length === 5 ? `${d.arrivalTime}:00` : d.arrivalTime}+06:00`;

    let savedToDb = false;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (isSupabaseConfigured(sbUrl, sbKey)) {
      const supabase = createSaparGoClient(sbUrl!, sbKey!);
      const { error } = await supabase.from("airport_transfers").insert({
        booking_ref: bookingRef,
        traveler_name: d.travelerName,
        contact_phone: d.contactPhone,
        contact_email: d.contactEmail || null,
        flight_number: d.flightNumber.toUpperCase(),
        arrival_datetime: arrivalIso,
        passengers_count: d.passengersCount,
        luggage_count: d.luggageCount,
        hotel_name_address: d.hotelNameAddress,
        vehicle_class: d.vehicleClass,
        estimated_price_usd: estimatedPriceUsd,
        notes: d.notes,
        locale: d.locale,
        status: "pending",
      });
      if (!error) {
        savedToDb = true;
      }
    }

    // Instant Telegram founder alert via @sapargokg_bot
    await sendDriverOrderNotification(
      {
        bookingId: bookingRef,
        orderNumber: bookingRef,
        routeLabel: `[✈️ MANAS FRU → ${d.hotelNameAddress.slice(0, 48)}] Flight ${d.flightNumber.toUpperCase()} | ${d.travelerName} (${d.contactPhone}) | ${d.vehicleClass}`,
        departureDate: `${d.arrivalDate} ${d.arrivalTime} (KG)`,
        seatsBooked: d.passengersCount,
        driverPayoutKgs: Math.round(estimatedPriceUsd * DEFAULT_USD_TO_KGS_RATE),
        driverChatId: process.env.TELEGRAM_ADMIN_CHAT_ID,
      },
      process.env.TELEGRAM_BOT_TOKEN,
    ).catch(() => {});

    return NextResponse.json({
      ok: true,
      bookingRef,
      estimatedPriceUsd,
      savedToDb,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not create airport transfer request" },
      { status: 500 },
    );
  }
}
