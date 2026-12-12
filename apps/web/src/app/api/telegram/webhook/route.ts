import {
  createSaparGoClient,
  escapeTelegramHtml,
  parseCompanyApprovalCallbackData,
  parseDriverCallbackData,
  parseTransferCallbackData,
} from "@sapargo/db";
import { NextResponse } from "next/server";

interface TelegramUpdate {
  message?: {
    text?: string;
    chat?: { id: number; first_name?: string; username?: string; type?: string };
  };
  callback_query?: {
    id: string;
    data?: string;
    from?: { id: number; first_name?: string; last_name?: string; username?: string };
    message?: {
      message_id: number;
      chat?: { id: number };
    };
  };
}

async function telegramPost(botToken: string, method: string, body: Record<string, unknown>) {
  return fetch(`https://api.telegram.org/bot${botToken}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => undefined);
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
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const canUseAdminDb = Boolean(
    supabaseUrl && serviceKey && !serviceKey.includes("your-service-role-key"),
  );

  // 0. Handle 1-Tap Founder Approval for Tour Companies (`company_approve:<id>` / `company_reject:<id>`)
  const companyCb = parseCompanyApprovalCallbackData(callback?.data);
  if (callback && companyCb) {
    const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
    const isFounder = !adminChatId || String(callback.from?.id ?? "") === adminChatId;

    if (!isFounder) {
      if (botToken) {
        await telegramPost(botToken, "answerCallbackQuery", {
          callback_query_id: callback.id,
          text: "⛔ Only SaparGo admin can approve companies.",
          show_alert: true,
        });
      }
      return NextResponse.json({ ok: true, unauthorized: true });
    }

    let companyName = "Tour Company";
    let companyTelegramId: string | null = null;
    let updatedCompany = false;

    if (canUseAdminDb) {
      const adminDb = createSaparGoClient(supabaseUrl!, serviceKey!);
      const nextStatus = companyCb.action === "approve" ? "approved" : "rejected";
      const { data: comp } = await adminDb
        .from("tour_companies" as never)
        .update({ status: nextStatus } as never)
        .eq("id", companyCb.companyId)
        .select("company_name, telegram_chat_id")
        .maybeSingle();

      const row = comp as { company_name?: string; telegram_chat_id?: string | null } | null;
      if (row) {
        updatedCompany = true;
        companyName = row.company_name ?? companyName;
        companyTelegramId = row.telegram_chat_id ?? null;
      }
    }

    if (botToken) {
      const label =
        companyCb.action === "approve"
          ? `✅ ${companyName} onaylandı! Artık tur yayınlayabilir.`
          : `❌ ${companyName} reddedildi.`;

      await telegramPost(botToken, "answerCallbackQuery", {
        callback_query_id: callback.id,
        text: label,
        show_alert: true,
      });

      if (callback.message?.chat?.id && callback.message.message_id) {
        await telegramPost(botToken, "editMessageText", {
          chat_id: callback.message.chat.id,
          message_id: callback.message.message_id,
          parse_mode: "HTML",
          text:
            companyCb.action === "approve"
              ? `✅ <b>Onaylandı / Approved:</b> ${escapeTelegramHtml(companyName)}`
              : `❌ <b>Reddedildi / Rejected:</b> ${escapeTelegramHtml(companyName)}`,
        });
      }

      // Notify the tour company if they provided their Telegram Chat ID
      if (companyCb.action === "approve" && companyTelegramId) {
        await telegramPost(botToken, "sendMessage", {
          chat_id: companyTelegramId,
          parse_mode: "HTML",
          text: [
            `🎉 <b>${escapeTelegramHtml(companyName)} — SaparGo hesabınız onaylandı!</b>`,
            `Ваш аккаунт туркомпании одобрен!`,
            ``,
            `Artık <b>/company</b> panelinden fotoğraf ve fiyat ekleyerek turlarınızı hemen yayınlayabilirsiniz.`,
          ].join("\n"),
        });
      }
    }

    return NextResponse.json({
      ok: true,
      action: companyCb.action,
      companyId: companyCb.companyId,
      dbUpdated: updatedCompany,
    });
  }

  // 1. Handle 1-Tap Manas Airport Transfer Auto-Claim (`transfer_accept:FRU-XXXX`)
  const transferCb = parseTransferCallbackData(callback?.data);
  if (callback && transferCb) {
    const driverFrom = callback.from;
    const driverDisplayName =
      [driverFrom?.first_name, driverFrom?.last_name].filter(Boolean).join(" ").trim() ||
      (driverFrom?.username ? `@${driverFrom.username}` : "SaparGo Driver");
    const driverContact = driverFrom?.username
      ? `@${driverFrom.username}`
      : driverFrom?.id
        ? `Telegram ID: ${driverFrom.id}`
        : "";

    if (!canUseAdminDb) {
      if (botToken) {
        await telegramPost(botToken, "answerCallbackQuery", {
          callback_query_id: callback.id,
          text: "⚠️ DB not configured for auto-claim.",
          show_alert: true,
        });
      }
      return NextResponse.json({ ok: true, action: "transfer_accept", dbUpdated: false });
    }

    const adminDb = createSaparGoClient(supabaseUrl!, serviceKey!);

    // Atomic first-come-first-served claim: succeeds ONLY while status = 'pending'
    const { data: claimed } = await adminDb
      .from("airport_transfers")
      .update({
        status: "confirmed",
        assigned_driver_name: driverDisplayName,
        assigned_driver_phone: driverContact,
        admin_note: `Telegram 1-tap auto-assigned (${driverDisplayName})`,
      })
      .eq("booking_ref", transferCb.bookingRef)
      .eq("status", "pending")
      .select(
        "booking_ref, traveler_name, contact_phone, flight_number, arrival_datetime, hotel_name_address, passengers_count, luggage_count, notes",
      )
      .maybeSingle();

    if (!claimed) {
      if (botToken) {
        await telegramPost(botToken, "answerCallbackQuery", {
          callback_query_id: callback.id,
          text: "⚠️ Бул буйрутманы башка айдоочу алып кетти / Заказ уже забрал другой водитель.",
          show_alert: true,
        });
      }
      return NextResponse.json({
        ok: true,
        action: "transfer_accept",
        bookingRef: transferCb.bookingRef,
        alreadyClaimed: true,
      });
    }

    if (botToken) {
      // A) Confirm to the winning driver immediately
      await telegramPost(botToken, "answerCallbackQuery", {
        callback_query_id: callback.id,
        text: "✅ Буйрутма сизге бекитилди! Туристтин номери личкага келди / Заказ ваш, контакты в личке.",
        show_alert: true,
      });

      // B) Lock the group card so other drivers see it is already taken
      if (callback.message?.chat?.id && callback.message.message_id) {
        await telegramPost(botToken, "editMessageText", {
          chat_id: callback.message.chat.id,
          message_id: callback.message.message_id,
          parse_mode: "HTML",
          text: [
            `✅ <b>Алынды / Заказ взят:</b> <code>${escapeTelegramHtml(claimed.booking_ref)}</code>`,
            `🚙 <b>Айдоочу / Водитель:</b> ${escapeTelegramHtml(driverDisplayName)}`,
            `🛫 <b>Рейс:</b> ${escapeTelegramHtml(claimed.flight_number)}`,
            `🏨 ${escapeTelegramHtml(claimed.hotel_name_address)}`,
          ].join("\n"),
        });
      }

      // C) Send full tourist contact details privately to the winning driver
      if (driverFrom?.id) {
        const dmText = [
          `🎉 <b>Сиз буйрутманы алдыңыз / Заказ закреплён за вами!</b>`,
          `🔖 <b>Код:</b> <code>${escapeTelegramHtml(claimed.booking_ref)}</code>`,
          ``,
          `👤 <b>Турист:</b> ${escapeTelegramHtml(claimed.traveler_name)}`,
          `📞 <b>Телефон / WhatsApp:</b> <code>${escapeTelegramHtml(claimed.contact_phone)}</code>`,
          `🛫 <b>Рейс:</b> ${escapeTelegramHtml(claimed.flight_number)}`,
          `📅 <b>Прилёт:</b> ${escapeTelegramHtml(claimed.arrival_datetime)}`,
          `🏨 <b>Отель / Адрес:</b> ${escapeTelegramHtml(claimed.hotel_name_address)}`,
          `👥 <b>Пассажиры / Багаж:</b> ${claimed.passengers_count} чел. · ${claimed.luggage_count} багаж`,
          claimed.notes ? `📝 <b>Заметка:</b> ${escapeTelegramHtml(claimed.notes)}` : "",
          ``,
          `<i>Туристке WhatsApp аркылуу жазып, унаа номерин жөнөтүңүз / Напишите туристу в WhatsApp и отправьте номер авто.</i>`,
        ]
          .filter(Boolean)
          .join("\n");

        await telegramPost(botToken, "sendMessage", {
          chat_id: driverFrom.id,
          text: dmText,
          parse_mode: "HTML",
        });
      }

      // D) Notify founder with a short confirmation (no manual action needed)
      const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID?.trim();
      if (adminChatId && String(driverFrom?.id ?? "") !== adminChatId) {
        await telegramPost(botToken, "sendMessage", {
          chat_id: adminChatId,
          parse_mode: "HTML",
          text: `✅ <b>${escapeTelegramHtml(claimed.booking_ref)}</b> otomatik atandı → Şoför: <b>${escapeTelegramHtml(driverDisplayName)}</b> (${escapeTelegramHtml(driverContact)})`,
        });
      }
    }

    return NextResponse.json({
      ok: true,
      action: "transfer_accept",
      bookingRef: claimed.booking_ref,
      assignedDriver: driverDisplayName,
      dbUpdated: true,
    });
  }

  // 2. Handle Shared 4x4 Ride Booking Accept / Reject
  const parsed = parseDriverCallbackData(callback?.data);
  if (!callback || !parsed) {
    return NextResponse.json({ ok: true, ignored: true });
  }

  let updated = false;

  if (canUseAdminDb) {
    const adminDb = createSaparGoClient(supabaseUrl!, serviceKey!);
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
