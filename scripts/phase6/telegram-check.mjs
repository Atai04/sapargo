import { GET } from "../../apps/web/src/app/api/telegram/bookings/route.ts";
import assert from "node:assert/strict";
Object.assign(process.env, {
  BOOKING_TELEGRAM_ENABLED: "false",
  CRON_SECRET: "fixture",
  TELEGRAM_WEBHOOK_SECRET: "fixture",
  TELEGRAM_BOT_TOKEN: "fixture",
  NEXT_PUBLIC_SUPABASE_URL: "https://db.example",
  SUPABASE_SERVICE_ROLE_KEY: "fixture",
});
const req = new Request("https://site.example/api/telegram/bookings", {
  headers: { authorization: "Bearer fixture" },
});
let receipts = 0,
  deliveries = 0;
globalThis.fetch = async (url, init) => {
  const path = new URL(url).pathname;
  if (path.endsWith("claim_booking_alerts"))
    return Response.json(
      ["1", "2"].map((id) => ({
        alert_id: id,
        chat_id: id,
        event: "accepted",
        request_id: "abcdefgh-1234",
      })),
    );
  if (path.endsWith("sendMessage")) {
    const body = JSON.parse(init.body);
    assert(!body.text.includes("1234"));
    deliveries++;
    return Response.json({ ok: body.chat_id === "1" });
  }
  if (path.endsWith("booking_dispatch")) {
    receipts++;
    return Response.json({});
  }
  throw Error("Unexpected request");
};
assert.equal((await GET(req)).status, 503);
process.env.BOOKING_TELEGRAM_ENABLED = "true";
const res = await GET(req);
assert.equal(res.status, 502);
assert.deepEqual(await res.json(), { sent: 1, failed: 1 });
assert.equal(receipts, 1);
assert.equal(deliveries, 2);
console.log("Disabled mode, delivery, redaction and retry fixtures passed");
