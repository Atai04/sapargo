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

export interface TransferDispatchNotificationInput {
  bookingRef: string;
  flightNumber: string;
  arrivalLabel: string;
  hotelAddress: string;
  passengersCount: number;
  luggageCount: number;
  vehicleClass: "sedan" | "comfort_minivan" | "vip_4x4";
  driverPayoutKgs: number;
  targetChatId?: string;
}

export function escapeTelegramHtml(input: string): string {
  return input.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const VEHICLE_CLASS_LABELS: Record<TransferDispatchNotificationInput["vehicleClass"], string> = {
  sedan: "Sedan (1–3 чел.)",
  comfort_minivan: "Minivan (до 6 чел.)",
  vip_4x4: "VIP 4x4 (Prado / LX)",
};

export function buildTransferDispatchTelegramPayload(
  input: TransferDispatchNotificationInput,
): TelegramOrderMessagePayload {
  const formattedKgs = input.driverPayoutKgs.toLocaleString("en-US").replaceAll(",", " ");
  const vehicleLabel = VEHICLE_CLASS_LABELS[input.vehicleClass] ?? input.vehicleClass;

  const text = [
    `✈️ <b>SaparGo Трансфер Манас (FRU) #${escapeTelegramHtml(input.bookingRef)}</b>`,
    ``,
    `🛫 <b>Рейс:</b> ${escapeTelegramHtml(input.flightNumber.toUpperCase())}`,
    `📅 <b>Келүү / Прилёт:</b> ${escapeTelegramHtml(input.arrivalLabel)}`,
    `🏨 <b>Отель / Адрес:</b> ${escapeTelegramHtml(input.hotelAddress)}`,
    `🚗 <b>Авто:</b> ${escapeTelegramHtml(vehicleLabel)}`,
    `👥 <b>Жүргүнчү / Багаж:</b> ${input.passengersCount} чел. · ${input.luggageCount} багаж`,
    `💵 <b>Төлөм / Оплата:</b> ${formattedKgs} сом`,
    ``,
    `<i>Биринчи баскан айдоочу алат. Телефон номери личкага келет / Первый нажавший забирает заказ; контакты туриста придут в личку.</i>`,
  ].join("\n");

  return {
    text,
    parse_mode: "HTML",
    reply_markup: {
      inline_keyboard: [
        [
          {
            text: "✅ Ишти алуу / Забрать заказ",
            callback_data: `transfer_accept:${input.bookingRef}`,
          },
        ],
      ],
    },
  };
}

export interface ParsedTransferCallback {
  action: "accept";
  bookingRef: string;
}

export function parseTransferCallbackData(
  data: string | undefined | null,
): ParsedTransferCallback | null {
  if (!data) return null;
  if (data.startsWith("transfer_accept:")) {
    const bookingRef = data.slice("transfer_accept:".length).trim();
    return bookingRef ? { action: "accept", bookingRef } : null;
  }
  return null;
}

export interface ParsedCompanyApprovalCallback {
  action: "approve" | "reject";
  companyId: string;
}

export function parseCompanyApprovalCallbackData(
  data: string | undefined | null,
): ParsedCompanyApprovalCallback | null {
  if (!data) return null;
  if (data.startsWith("company_approve:")) {
    const companyId = data.slice("company_approve:".length).trim();
    return companyId ? { action: "approve", companyId } : null;
  }
  if (data.startsWith("company_reject:")) {
    const companyId = data.slice("company_reject:".length).trim();
    return companyId ? { action: "reject", companyId } : null;
  }
  return null;
}

export async function sendTransferDispatchNotification(
  input: TransferDispatchNotificationInput,
  botToken?: string,
): Promise<TelegramSendResult> {
  const payload = buildTransferDispatchTelegramPayload(input);

  if (!botToken || !input.targetChatId) {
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
        chat_id: input.targetChatId,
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
