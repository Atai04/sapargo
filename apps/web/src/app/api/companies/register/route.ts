import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

// The application is already persisted. Only notify for a matching pending owner.
export async function POST(request: Request) {
  const token = request.headers
    .get("authorization")
    ?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return Response.json({}, { status: 401 });
  const parsed = z
    .object({ companyId: z.string().uuid() })
    .safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({}, { status: 400 });
  const {
    BOOKING_TELEGRAM_ENABLED,
    TELEGRAM_BOT_TOKEN,
    TELEGRAM_ADMIN_CHAT_ID,
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
  } = process.env;
  if (
    BOOKING_TELEGRAM_ENABLED !== "true" ||
    !TELEGRAM_BOT_TOKEN ||
    !TELEGRAM_ADMIN_CHAT_ID ||
    !NEXT_PUBLIC_SUPABASE_URL ||
    !NEXT_PUBLIC_SUPABASE_ANON_KEY
  )
    return Response.json({ telegramSent: false });
  const db = createClient(
    NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY,
    { global: { headers: { Authorization: "Bearer " + token } } },
  );
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return Response.json({}, { status: 401 });
  const { data } = await db
    .from("tour_companies")
    .select("id")
    .eq("id", parsed.data.companyId)
    .eq("owner_user_id", user.id)
    .eq("status", "pending")
    .single();
  if (!data) return Response.json({}, { status: 403 });
  const response = await fetch(
    "https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendMessage",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        chat_id: TELEGRAM_ADMIN_CHAT_ID,
        text: "SaparGo · Yeni işletme başvurusu",
        reply_markup: {
          inline_keyboard: [
            [
              {
                text: "Başvuruyu incele",
                url: "https://sapargo-kg.vercel.app/admin?tab=companies",
              },
            ],
          ],
        },
      }),
    },
  ).catch(() => null);
  return Response.json({ telegramSent: Boolean(response?.ok) });
}
