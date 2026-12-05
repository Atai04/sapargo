import { createSaparGoClient, isSupabaseConfigured, sendDriverOrderNotification } from "@sapargo/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const PartnerApplySchema = z.object({
  role: z.enum(["driver_4x4", "yurt_host"]),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(40),
  assetName: z.string().trim().max(160).optional().default(""),
  region: z.string().trim().max(80).optional().default("Kyrgyzstan"),
  locale: z.string().trim().max(8).optional().default("ru"),
});

/**
 * POST /api/partner/apply
 * 1. Validates supplier application payload with Zod
 * 2. Persists row into Supabase `public.supplier_applications` (RLS-protected)
 * 3. Sends an instant founder alert via Telegram Bot (@sapargokg_bot)
 */
export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = PartnerApplySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid partner application", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const data = parsed.data;
    let savedToDb = false;

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (isSupabaseConfigured(sbUrl, sbKey)) {
      const supabase = createSaparGoClient(sbUrl!, sbKey!);
      const { error } = await supabase.from("supplier_applications").insert({
        role: data.role,
        full_name: data.fullName,
        phone: data.phone,
        asset_name: data.assetName,
        region: data.region || "Kyrgyzstan",
        locale: data.locale,
        status: "pending",
      });
      if (!error) {
        savedToDb = true;
      }
    }

    await sendDriverOrderNotification(
      {
        bookingId: `partner-${Date.now()}`,
        orderNumber: "PARTNER",
        routeLabel: `[New ${data.role === "driver_4x4" ? "4x4 Driver" : "Yurt Host"}] ${data.fullName} | ${data.phone} | ${data.assetName || "N/A"} (${data.region || "KG"})`,
        departureDate: savedToDb ? "Saved to DB ✅" : "Telegram Lead",
        seatsBooked: 1,
        driverPayoutKgs: 0,
        driverChatId: process.env.TELEGRAM_ADMIN_CHAT_ID,
      },
      process.env.TELEGRAM_BOT_TOKEN,
    ).catch(() => {});

    return NextResponse.json({ ok: true, savedToDb });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Application failed" },
      { status: 500 },
    );
  }
}
