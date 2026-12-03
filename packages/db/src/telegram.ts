/**
 * SaparGo Supplier Telegram Bot Module (ARCHITECTURE.md Section 5)
 *
 * Drivers and yurt camp hosts in the mountains don't use complex web dashboards.
 * They receive instant bilingual (Kyrgyz / Russian) booking cards in Telegram with
 * inline [✅ Кабыл алуу / Принять] and [❌ Баш тартуу / Отклонить] buttons.
 */

export interface DriverOrderNotificationInput {
  bookingId: string;
  orderNumber: string;
  routeLabel: string;
  departureDate: string;
  seatsBooked: number;
  driverPayoutKgs: number;
  driverChatId?: string;
}

export interface TelegramInlineButton {
  text: string;
  callback_data: string;
}

export interface TelegramOrderMessagePayload {
  text: string;
  parse_mode: "HTML";
  reply_markup: {
    inline_keyboard: TelegramInlineButton[][];
  };
}

export interface TelegramSendResult {
  delivered: boolean;
  mode: "live" | "simulated";
  payload: TelegramOrderMessagePayload;
  telegramMessageId?: number;
  error?: string;
}

export function buildDriverOrderTelegramPayload(
  input: DriverOrderNotificationInput,
): TelegramOrderMessagePayload {
  const formattedKgs = input.driverPayoutKgs.toLocaleString("en-US").replaceAll(",", " ");

  const text = [
    `<b>SaparGo Жаңы буйрутма / Новый заказ #${input.orderNumber}</b>`,
    ``,
    `🚙 <b>Маршрут:</b> ${input.routeLabel}`,
    `📅 <b>Күнү / Дата:</b> ${input.departureDate}`,
    `👥 <b>Туристтер:</b> ${input.seatsBooked} киши / чел.`,
    `💵 <b>Сиздин акыңыз / Ваша выплата:</b> ${formattedKgs} сом`,
    ``,
    `<i>15 мүнөттүн ичинде жооп бериңиз / Ответьте в течение 15 минут.</i>`,
  ].join("\n");

  return {
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "✅ Кабыл алуу / Принять",
            callback_data: `ride_accept:${input.bookingId}`,
          },
          {
            text: "❌ Баш тартуу / Отклонить",
            callback_data: `ride_reject:${input.bookingId}`,
          },
        ],
      ],
    },
  };
}

export interface ParsedTelegramCallback {
  action: "accept" | "reject";
  bookingId: string;
}

export function parseDriverCallbackData(data: string | undefined | null): ParsedTelegramCallback | null {
  if (!data) return null;
  if (data.startsWith("ride_accept:")) {
    const bookingId = data.slice("ride_accept:".length).trim();
    return bookingId ? { action: "accept", bookingId } : null;
  }
  if (data.startsWith("ride_reject:")) {
    const bookingId = data.slice("ride_reject:".length).trim();
    return bookingId ? { action: "reject", bookingId } : null;
  }
  return null;
}

export async function sendDriverOrderNotification(
  input: DriverOrderNotificationInput,
  botToken?: string,
): Promise<TelegramSendResult> {
  const payload = buildDriverOrderTelegramPayload(input);

  if (!botToken || !input.driverChatId) {
    return {
      delivered: false,
      mode: "simulated",
      payload,
    };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: input.driverChatId,
        ...payload,
      }),
    });

    const body = (await res.json()) as {
      ok?: boolean;
      result?: { message_id?: number };
      description?: string;
    };

    if (!res.ok || !body.ok) {
      return {
        delivered: false,
        mode: "live",
        payload,
        error: body.description ?? `HTTP ${res.status}`,
      };
    }

    return {
      delivered: true,
      mode: "live",
      payload,
      telegramMessageId: body.result?.message_id,
    };
  } catch (err) {
    return {
      delivered: false,
      mode: "live",
      payload,
      error: err instanceof Error ? err.message : "Telegram API request failed",
    };
  }
}
