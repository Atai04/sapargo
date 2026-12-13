import { createClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const {
    BOOKING_TELEGRAM_ENABLED,
    TELEGRAM_BOT_TOKEN,
    TELEGRAM_WEBHOOK_SECRET,
    CRON_SECRET,
    NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY,
  } = process.env;
  if (
    !CRON_SECRET ||
    req.headers.get("Authorization") !== "Bearer " + CRON_SECRET
  )
    return Response.json({}, { status: 401 });
  if (
    BOOKING_TELEGRAM_ENABLED !== "true" ||
    !TELEGRAM_WEBHOOK_SECRET ||
    !TELEGRAM_BOT_TOKEN ||
    !NEXT_PUBLIC_SUPABASE_URL ||
    !SUPABASE_SERVICE_ROLE_KEY
  )
    return Response.json({ enabled: false }, { status: 503 });
  const db = createClient(NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
  const { data, error } = await db.rpc("claim_booking_alerts");
  if (error) return Response.json({}, { status: 503 });
  const jobs = data as {
    alert_id: string;
    chat_id: string;
    event: string;
    request_id: string;
  }[];
  const results = await Promise.allSettled(
    jobs.map(async (j) => {
      const res = await fetch(
        "https://api.telegram.org/bot" + TELEGRAM_BOT_TOKEN + "/sendMessage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: AbortSignal.timeout(8000),
          body: JSON.stringify({
            chat_id: j.chat_id,
            text:
              "SaparGo · " +
              j.request_id.slice(0, 8) +
              " · " +
              j.event +
              "\nhttps://sapargo-kg.vercel.app/en/transport",
            disable_web_page_preview: true,
          }),
        },
      );
      if (!res.ok || !(await res.json()).ok) throw Error("Not delivered");
      const { error } = await db
        .from("booking_dispatch")
        .update({ sent_at: new Date().toISOString() })
        .eq("alert_id", j.alert_id);
      if (error) throw Error("Receipt not saved");
    }),
  );
  const sent = results.filter((r) => r.status === "fulfilled").length;
  return Response.json(
    { sent, failed: jobs.length - sent },
    { status: sent === jobs.length ? 200 : 502 },
  );
}
