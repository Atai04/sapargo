// No network access. Exercise the actual Next.js handler against deterministic HTTP fixtures.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  POST,
  GET,
} from "../../apps/web/src/app/api/services/payment/route.ts";
const id = "00000000-0000-4000-8000-000000000001";
const env = process.env;
Object.assign(env, {
  STRIPE_SECRET_KEY: "sk_test_fixture",
  SERVICE_STRIPE_WEBHOOK_SECRET: "fixture",
  PAYMENT_PROVIDER: "stripe",
  SERVICE_KGS_PER_USD: "100",
  SUPABASE_SERVICE_ROLE_KEY: "fixture",
  NEXT_PUBLIC_SUPABASE_URL: "https://db.example",
  NEXT_PUBLIC_SITE_URL: "https://site.example",
});
let traveler = "guest",
  status = "accepted",
  payment_state = "unpaid",
  charge = null,
  created = 0,
  transitions = 0;
const reply = (x) => Response.json(x);
globalThis.fetch = async (input, init = {}) => {
  const u = new URL(input),
    p = u.pathname;
  if (u.hostname === "db.example") {
    if (p === "/auth/v1/user")
      return reply({
        id: "guest",
        aud: "authenticated",
        email: "test@example.com",
        app_metadata: {},
        user_metadata: {},
      });
    if (p.endsWith("/service_requests"))
      return reply({
        traveler,
        total_kgs: 1000,
        status,
        payment_state,
        starts_at: "2099-01-01T00:00:00Z",
      });
    if (p.endsWith("/service_charges")) {
      if (init.method === "POST") {
        charge = JSON.parse(init.body);
        return reply({});
      }
      if (init.method === "PATCH") {
        Object.assign(charge, JSON.parse(init.body));
        return reply({ request_id: id });
      }
      return reply(charge ? [charge] : []);
    }
    if (p.endsWith("/rpc/service_money")) {
      const v = JSON.parse(init.body);
      assert.equal(v.p_cents, 1000);
      assert.equal(v.p_intent, "pi_fixture");
      transitions++;
      payment_state = v.p_event;
      charge.intent = v.p_intent;
      return reply(payment_state);
    }
  }
  if (u.hostname === "api.stripe.com") {
    if (p === "/v1/checkout/sessions") {
      assert.equal(
        init.body.get("line_items[0][price_data][unit_amount]"),
        "1000",
      );
      assert.equal(init.body.get("client_reference_id"), id);
      created++;
      return reply({
        id: "cs_fixture",
        url: "https://checkout.stripe.com/test",
      });
    }
    if (p.endsWith("/cs_fixture"))
      return reply({ status: "open", url: "https://checkout.stripe.com/test" });
    if (p === "/v1/refunds") {
      assert.equal(init.body.get("payment_intent"), "pi_fixture");
      assert.equal(init.body.get("amount"), "1000");
      return reply({
        id: "re_fixture",
        amount: 1000,
        status: "succeeded",
        currency: "usd",
        payment_intent: "pi_fixture",
      });
    }
  }
  throw Error("Unexpected request");
};
const post = (body, headers = { Authorization: "Bearer fixture" }) =>
  POST(
    new Request("https://site.example/api/services/payment", {
      method: "POST",
      body: JSON.stringify(body),
      headers,
    }),
  );
const order = { id, locale: "tr", action: "checkout", amount: 1 };
assert.equal((await GET()).status, 200);
assert.equal((await post(order, {})).status, 401);
traveler = "someone";
assert.equal((await post(order)).status, 403);
traveler = "guest";
status = "pending";
assert.equal((await post(order)).status, 409);
status = "accepted";
assert.equal((await post(order)).status, 200);
assert.equal((await post(order)).status, 200);
assert.equal(created, 1);
const event = {
  type: "checkout.session.completed",
  data: {
    object: {
      metadata: { service_request: id },
      payment_status: "paid",
      currency: "usd",
      mode: "payment",
      client_reference_id: id,
      amount_total: 1000,
      payment_intent: "pi_fixture",
    },
  },
};
const sign = (t) => ({
  "stripe-signature":
    "t=" +
    t +
    ",v1=" +
    createHmac("sha256", "fixture")
      .update(t + "." + JSON.stringify(event))
      .digest("hex"),
});
assert.equal((await post(event, sign(1))).status, 400);
assert.equal((await post(event, { "stripe-signature": "bad" })).status, 400);
assert.equal(transitions, 0);
assert.equal(
  (await post(event, sign(Math.floor(Date.now() / 1000)))).status,
  200,
);
assert.equal(payment_state, "paid");
assert.equal((await post({ ...order, action: "refund" })).status, 409);
status = "cancelled";
payment_state = "refund_due";
assert.equal((await post({ ...order, action: "refund" })).status, 200);
assert.equal(payment_state, "refunded");
console.log("Checkout, price integrity, webhook and refund fixtures passed");
