import { escapeTelegramHtml } from "@sapargo/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const CompanyNotifySchema = z.object({
  companyId: z.string().min(4),
  companyName: z.string().trim().min(2).max(120),
  contactName: z.string().trim().min(2).max(120),
  phoneWhatsapp: z.string().trim().min(6).max(40),
  instagramHandle: z.string().trim().max(80).optional().default(""),
  telegramChatId: z.string().trim().max(40).optional().default(""),
  city: z.string().trim().max(80).optional().default("Bishkek"),
});

/**
 * POST /api/companies/register
 * Called right after a Tour Company creates their `tour_companies` record in Supabase.
 * Sends the founder an instant Telegram card with 1-tap [✅ Onayla] / [❌ Reddet] buttons.
 */
export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = CompanyNotifySchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid company registration payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const d = parsed.data;
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
    let telegramSent = false;

    if (botToken && adminChatId) {
      const text = [
        `🏢 <b>Yeni Tur Şirketi Başvurusu (Onay Bekliyor)</b>`,
        ``,
        `🏷 <b>Şirket:</b> ${escapeTelegramHtml(d.companyName)}`,
        `👤 <b>Yetkili:</b> ${escapeTelegramHtml(d.contactName)}`,
        `📞 <b>WhatsApp:</b> <code>${escapeTelegramHtml(d.phoneWhatsapp)}</code>`,
        d.instagramHandle ? `📸 <b>Instagram:</b> ${escapeTelegramHtml(d.instagramHandle)}` : "",
        `📍 <b>Şehir:</b> ${escapeTelegramHtml(d.city)}`,
        d.telegramChatId ? `🤖 <b>Telegram ID:</b> <code>${escapeTelegramHtml(d.telegramChatId)}</code>` : "",
        ``,
        `<i>Onayladığınız anda şirket kendi panelinden tur yayınlayabilir (varsayılan %12 komisyon).</i>`,
      ]
        .filter(Boolean)
        .join("\n");

      const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: adminChatId,
          text,
          parse_mode: "HTML",
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: "✅ Onayla / Approve",
                  callback_data: `company_approve:${d.companyId}`,
                },
                {
                  text: "❌ Reddet / Reject",
                  callback_data: `company_reject:${d.companyId}`,
                },
              ],
            ],
          },
        }),
      }).catch(() => undefined);

      telegramSent = Boolean(res?.ok);
    }

    return NextResponse.json({ ok: true, telegramSent });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Notification failed" },
      { status: 500 },
    );
  }
}
