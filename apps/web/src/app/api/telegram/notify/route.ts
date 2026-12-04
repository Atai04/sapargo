import { sendDriverOrderNotification } from "@sapargo/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const NotifyDriverSchema = z.object({
  bookingId: z.string().min(4),
  orderNumber: z.string().min(1).max(24),
  routeLabel: z.string().min(2).max(120),
  departureDate: z.string().min(4).max(32),
  seatsBooked: z.number().int().min(1).max(12),
  driverPayoutKgs: z.number().nonnegative(),
  driverChatId: z.string().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = NotifyDriverSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Telegram notification payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const result = await sendDriverOrderNotification(
      {
        ...parsed.data,
        driverChatId: parsed.data.driverChatId ?? process.env.TELEGRAM_ADMIN_CHAT_ID,
      },
      process.env.TELEGRAM_BOT_TOKEN,
    );

    return NextResponse.json({ ok: true, result });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Telegram notify failed" },
      { status: 500 },
    );
  }
}
