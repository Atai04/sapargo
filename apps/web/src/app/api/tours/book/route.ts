import { createSaparGoClient, escapeTelegramHtml, isSupabaseConfigured } from "@sapargo/db";
import { signTicketToken } from "@sapargo/db/tickets";
import { NextResponse } from "next/server";
import { z } from "zod";

const BookTourSchema = z.object({
  tourId: z.string().uuid(),
  travelerName: z.string().trim().min(2).max(120),
  travelerPhone: z.string().trim().min(6).max(40),
  peopleCount: z.number().int().min(1).max(30),
  notes: z.string().trim().max(400).optional().default(""),
  travelerUserId: z.string().uuid().optional(),
});

interface BookTourRpcResult {
  booking_id: string;
  booking_ref: string;
  tour_title: string;
  departure_date: string;
  company_name: string;
  company_telegram_chat_id: string | null;
  company_phone: string;
  people_count: number;
  price_per_person_usd: number;
  total_usd: number;
  commission_rate: number;
  commission_usd: number;
  company_payout_usd: number;
  seats_left: number;
}

/**
 * POST /api/tours/book
 * 1. Calls atomic `book_company_tour` RPC (decrements seats + computes exact SaparGo commission)
 * 2. Sends instant Telegram alert to the Tour Company (tourist name, WhatsApp, people_count)
 * 3. Sends instant Commission Alert to the Founder (company, people_count, total $, SaparGo commission $)
 */
export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = BookTourSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid tour booking details", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!isSupabaseConfigured(sbUrl, sbKey)) {
      return NextResponse.json({ error: "Database is not configured" }, { status: 503 });
    }

    const supabase = createSaparGoClient(sbUrl!, sbKey!);
    const { data, error } = await supabase.rpc("book_company_tour" as never, {
      p_tour_id: d.tourId,
      p_traveler_name: d.travelerName,
      p_traveler_phone: d.travelerPhone,
      p_people_count: d.peopleCount,
      p_notes: d.notes,
      p_traveler_user_id: d.travelerUserId ?? null,
    } as never);

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message || "Could not reserve seats for this tour" },
        { status: 400 },
      );
    }

    const res = data as unknown as BookTourRpcResult;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();

    if (botToken) {
      // 1. Notify the Tour Company directly if they provided their Telegram Chat ID
      if (res.company_telegram_chat_id) {
        const companyMsg = [
          `🎉 <b>Yeni Tur Rezervasyonu / Новая бронь #${escapeTelegramHtml(res.booking_ref)}</b>`,
          ``,
          `🏔 <b>Tur:</b> ${escapeTelegramHtml(res.tour_title)}`,
          `📅 <b>Tarih / Дата:</b> ${escapeTelegramHtml(res.departure_date)}`,
          `👥 <b>Kişi Sayısı / Человек:</b> <b>${res.people_count} kişi</b>`,
          `👤 <b>Turist:</b> ${escapeTelegramHtml(d.travelerName)}`,
          `📞 <b>WhatsApp:</b> <code>${escapeTelegramHtml(d.travelerPhone)}</code>`,
          d.notes ? `📝 <b>Not:</b> ${escapeTelegramHtml(d.notes)}` : "",
          ``,
          `💵 <b>Toplam:</b> $${res.total_usd} | <b>Net Kazancınız:</b> $${res.company_payout_usd} (SaparGo %${res.commission_rate}: $${res.commission_usd})`,
          `<i>Turiste WhatsApp'tan yazıp buluşma saatini onaylayın.</i>`,
        ]
          .filter(Boolean)
          .join("\n");

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: res.company_telegram_chat_id,
            text: companyMsg,
            parse_mode: "HTML",
          }),
        }).catch(() => undefined);
      }

      // 2. Notify the Founder with exact people count & SaparGo commission
      if (adminChatId) {
        const founderMsg = [
          `💰 <b>Yeni Tur Anlaşması #${escapeTelegramHtml(res.booking_ref)}</b>`,
          ``,
          `🏢 <b>Şirket:</b> ${escapeTelegramHtml(res.company_name)}`,
          `🏔 <b>Tur:</b> ${escapeTelegramHtml(res.tour_title)} (${escapeTelegramHtml(res.departure_date)})`,
          `👥 <b>Anlaşılan Kişi:</b> <b>${res.people_count} kişi</b> × $${res.price_per_person_usd} = <b>$${res.total_usd}</b>`,
          `✨ <b>SaparGo Komisyonu (%${res.commission_rate}):</b> <b>$${res.commission_usd}</b>`,
          `👤 <b>Turist:</b> ${escapeTelegramHtml(d.travelerName)} (${escapeTelegramHtml(d.travelerPhone)})`,
        ].join("\n");

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: adminChatId,
            text: founderMsg,
            parse_mode: "HTML",
          }),
        }).catch(() => undefined);
      }
    }

    const signingSecret =
      process.env.TICKET_SIGNING_SECRET ||
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.TELEGRAM_WEBHOOK_SECRET ||
      "sapargo-dev-ticket-signing-secret";
    const ticketToken = signTicketToken(res.booking_ref, signingSecret);

    return NextResponse.json({
      ok: true,
      bookingRef: res.booking_ref,
      ticketToken,
      tourTitle: res.tour_title,
      companyName: res.company_name,
      peopleCount: res.people_count,
      totalUsd: res.total_usd,
      seatsLeft: res.seats_left,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not book tour" },
      { status: 500 },
    );
  }
}
