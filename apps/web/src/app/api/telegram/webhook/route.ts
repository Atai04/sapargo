import { createSaparGoClient, parseDriverCallbackData } from "@sapargo/db";
import { NextResponse } from "next/server";

interface TelegramUpdate {
  message?: {
    text?: string;
    chat?: { id: number; first_name?: string; username?: string };
  };
  callback_query?: {
    id: string;
    data?: string;
    from?: { id: number; first_name?: string };
  };
}

/**
 * Telegram Bot Webhook Endpoint (ARCHITECTURE.md Section 5)
 * Handles inline button presses from drivers/hosts:
 *   - ride_accept:<bookingId>  -> marks booking driver_confirmed + unlocks contact
 *   - ride_reject:<bookingId>  -> flags booking for next driver / admin reassignment
 */
export async function POST(request: Request) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (expectedSecret) {
    const provided = request.headers.get("x-telegram-bot-api-secret-token");
    if (provided !== expectedSecret) {
      return NextResponse.json({ error: "Unauthorized webhook secret" }, { status: 401 });
    }
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  // Handle /start so drivers, yurt hosts, and admins can get their Telegram Chat ID in 1 tap
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (update.message?.chat?.id && update.message.text?.startsWith("/start")) {
    const chatId = update.message.chat.id;
    const rawFirstName = update.message.chat.first_name ?? "Достум";
    const firstName = rawFirstName
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
    if (botToken) {
      const welcome = [
        `🏔 <b>Саламатсызбы, ${firstName}! SaparGo Bot иштеп жатат ✅</b>`,
        `Привет! Бот SaparGo активен.`,
        ``,
        `🆔 <b>Сиздин Telegram Chat ID / Ваш Chat ID:</b> <code>${chatId}</code>`,
        ``,
        `Бул номерди SaparGo администраторуна жөнөтүңүз — жаңы 4x4 жана боз үй буйрутмалары түз ушул жерге келет.`,
        `Отправьте этот номер администратору SaparGo, чтобы получать заказы 4x4 и юрт напрямую сюда.`,
      ].join("\n");

      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          text: welcome,
          parse_mode: "HTML",
        }),
      }).catch(() => undefined);
    }

    return NextResponse.json({ ok: true, handled: "start", chatId });
  }

  const callback = update.callback_query;
  const parsed = parseDriverCallbackData(callback?.data);
  if (!callback || !parsed) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let updated = false;

  if (
    supabaseUrl &&
    serviceKey &&
    !serviceKey.includes("your-service-role-key")
  ) {
    const adminDb = createSaparGoClient(supabaseUrl, serviceKey);
    if (parsed.action === "accept") {
      const { error } = await adminDb
        .from("ride_bookings")
        .update({ status: "driver_confirmed", contact_unlocked: true })
        .eq("id", parsed.bookingId)
        .eq("status", "paid");
      updated = !error;
    } else {
      const { error } = await adminDb
        .from("ride_bookings")
        .update({ status: "cancelled", contact_unlocked: false })
        .eq("id", parsed.bookingId)
        .eq("status", "paid");
      updated = !error;
    }
  }

  // Acknowledge Telegram callback button press so spinner stops on driver's phone
  if (botToken) {
    const answerText =
      parsed.action === "accept"
        ? "✅ Буйрутма кабыл алынды / Заказ подтверждён!"
        : "❌ Буйрутма башка айдоочуга өткөрүлдү / Передано другому водителю.";

    await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        callback_query_id: callback.id,
        text: answerText,
        show_alert: true,
      }),
    }).catch(() => undefined);
  }

  return NextResponse.json({
    ok: true,
    action: parsed.action,
    bookingId: parsed.bookingId,
    dbUpdated: updated,
  });
}
