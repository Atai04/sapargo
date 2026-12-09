import { sendDriverOrderNotification } from "@sapargo/db";
import { NextResponse } from "next/server";
import { z } from "zod";

const NotifyDriverSchema = z.object({
  bookingId: z.string().min(4),
  orderNumber: z.string().min(1).max(24),
  routeLabel: z.string().min(2).max(160),
  departureDate: z.string().min(4).max(32),
  seatsBooked: z.number().int().min(1).max(12),
  driverPayoutKgs: z.number().nonnegative(),
  driverChatId: z.string().optional(),
});

// Lightweight per-IP rate limiter to prevent public Telegram spam abuse
const RATE_WINDOW_MS = 10 * 60 * 1000;
const RATE_MAX_REQUESTS = 20;
const ipHits = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (ipHits.get(ip) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    ipHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  ipHits.set(ip, recent);
  return false;
}

export async function POST(request: Request) {
  try {
    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    if (isRateLimited(ip)) {
      return NextResponse.json(
        { error: "Too many notification requests. Please wait a few minutes." },
        { status: 429 },
      );
    }

    const raw = await request.json();
    const parsed = NotifyDriverSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid Telegram notification payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    // Security rule: only allow custom driverChatId overrides when server/admin secret matches;
    // public browser requests always route safely to TELEGRAM_ADMIN_CHAT_ID.
    const adminSecret = process.env.TELEGRAM_WEBHOOK_SECRET;
    const providedSecret = request.headers.get("x-sapargo-admin-secret");
    const allowCustomChatId = Boolean(adminSecret && providedSecret === adminSecret);
    const targetChatId = allowCustomChatId
      ? (parsed.data.driverChatId ?? process.env.TELEGRAM_ADMIN_CHAT_ID)
      : process.env.TELEGRAM_ADMIN_CHAT_ID;

    const result = await sendDriverOrderNotification(
      {
        ...parsed.data,
        driverChatId: targetChatId,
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
