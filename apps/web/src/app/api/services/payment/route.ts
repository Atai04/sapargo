import { createClient } from "@supabase/supabase-js";
import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

const payload = z.object({
  id: z.string().uuid(),
  action: z.enum(["checkout", "refund"]),
  locale: z.enum(["en", "tr", "ky", "ru", "ar", "ko"]),
});
const json = (status: number, data: object = {}) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

function authorized(raw: string, signature: string, secret: string) {
  const parts = signature.split(",");
  const time = parts.find((x) => x.startsWith("t="))?.slice(2);
  if (
    !time ||
    !/^\d+$/.test(time) ||
    Math.abs(Date.now() / 1000 - Number(time)) > 300
  )
    return false;
  const mac = createHmac("sha256", secret)
    .update(time + "." + raw)
    .digest();
  return parts.some(
    (x) =>
      /^v1=[a-f0-9]{64}$/.test(x) &&
      timingSafeEqual(mac, Buffer.from(x.slice(3), "hex")),
  );
}

export async function POST(req: Request) {
  const key = process.env.STRIPE_SECRET_KEY,
    secret = process.env.SERVICE_STRIPE_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL,
    role = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || !secret || !url || !role) return json(503);
  if (
    key.startsWith("sk_live_") &&
    process.env.SERVICE_LIVE_PAYMENTS !== "true"
  )
    return json(503);
  const db = createClient(url, role, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  async function stripe(
    path: string,
    body?: Record<string, string>,
    unique?: string,
  ) {
    const response = await fetch("https://api.stripe.com/v1/" + path, {
      method: body ? "POST" : "GET",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + key,
        ...(unique ? { "Idempotency-Key": unique } : {}),
      },
      body: body ? new URLSearchParams(body) : undefined,
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok) throw Error("Gateway");
    return response.json();
  }
  async function transition(
    id: string,
    event: string,
    intent: string,
    cents: number,
    refund: string | null = null,
  ) {
    const { data, error } = await db.rpc("service_money", {
      p_id: id,
      p_event: event,
      p_intent: intent,
      p_cents: cents,
      p_refund: refund,
    });
    if (error) throw Error("Money transition");
    return data;
  }
  async function refund(
    id: string,
    intent: string,
    cents: number,
    ref?: string,
  ) {
    const r = ref
      ? await stripe("refunds/" + encodeURIComponent(ref))
      : await stripe(
          "refunds",
          {
            payment_intent: intent,
            amount: String(cents),
            "metadata[service_request]": id,
          },
          "service-refund-" + id,
        );
    if (
      r.payment_intent !== intent ||
      r.amount !== cents ||
      r.currency !== "usd" ||
      !r.id
    )
      throw Error("Refund mismatch");
    return transition(
      id,
      r.status === "succeeded"
        ? "refunded"
        : ["failed", "canceled"].includes(r.status)
          ? "refund_due"
          : "refunding",
      intent,
      cents,
      r.id,
    );
  }
  try {
    const raw = await req.text();
    const signature = req.headers.get("stripe-signature");
    if (signature !== null) {
      if (!authorized(raw, signature, secret)) return json(400);
      const event = JSON.parse(raw);
      const obj = event.data.object;
      const id = obj.metadata?.service_request;
      if (!z.string().uuid().safeParse(id).success) return json(200);
      if (
        event.type === "checkout.session.completed" &&
        obj.payment_status === "paid" &&
        obj.currency === "usd" &&
        obj.mode === "payment" &&
        obj.client_reference_id === id
      ) {
        const state = await transition(
          id,
          "paid",
          obj.payment_intent,
          obj.amount_total,
        );
        if (state === "refund_due")
          await refund(id, obj.payment_intent, obj.amount_total);
      }
      if (
        ["refund.created", "refund.updated", "refund.failed"].includes(
          event.type,
        )
      )
        await refund(id, obj.payment_intent, obj.amount, obj.id);
      return json(200);
    }
    let input: unknown;
    try {
      input = JSON.parse(raw);
    } catch {
      return json(400);
    }
    const body = payload.safeParse(input);
    if (!body.success) return json(400);
    const token = req.headers.get("authorization")?.match(/^Bearer (.+)$/)?.[1];
    if (!token) return json(401);
    const {
      data: { user },
    } = await db.auth.getUser(token);
    if (!user) return json(401);
    const { id, action, locale } = body.data;
    const { data: r } = await db
      .from("service_requests")
      .select("traveler,total_kgs,status,starts_at,payment_state,service_id")
      .eq("id", id)
      .single();
    if (!r) return json(404);
    if (r.traveler !== user.id) {
      if (action !== "refund") return json(403);
      const { data: provider } = await db
        .from("travel_services")
        .select("provider")
        .eq("id", r.service_id)
        .single();
      if (provider?.provider !== user.id) return json(403);
    }
    const lookup = () =>
      db.from("service_charges").select("*").eq("request_id", id).maybeSingle();
    let { data: c } = await lookup();
    if (action === "refund") {
      if (
        r.status !== "cancelled" ||
        !c?.intent ||
        !["refund_due", "refunding"].includes(r.payment_state)
      )
        return json(409);
      return json(200, {
        state: await refund(id, c.intent, c.usd_cents, c.refund_id),
      });
    }
    const rate = Number(process.env.SERVICE_KGS_PER_USD);
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (
      process.env.PAYMENT_PROVIDER !== "stripe" ||
      !site ||
      !site.startsWith("https://") ||
      !Number.isFinite(rate) ||
      rate <= 0
    )
      return json(503);
    if (
      r.status !== "accepted" ||
      r.payment_state !== "unpaid" ||
      Date.parse(r.starts_at) <= Date.now()
    )
      return json(409);
    if (!c) {
      const cents = Math.round((r.total_kgs * 100) / rate);
      if (cents < 50 || cents > 99999999) return json(422);
      await db
        .from("service_charges")
        .insert({ request_id: id, usd_cents: cents, kgs_per_usd: rate });
      c = (await lookup()).data;
    }
    if (!c || c.intent) return json(409);
    if (c.checkout_id) {
      const prior = await stripe(
        "checkout/sessions/" + encodeURIComponent(c.checkout_id),
      );
      if (prior.status === "open")
        return json(200, { url: prior.url, cents: c.usd_cents });
      if (prior.status !== "expired") return json(409);
    }
    const redirect = new URL("/" + locale + "/transport", site).href;
    const params = {
      mode: "payment",
      client_reference_id: id,
      "metadata[service_request]": id,
      "payment_method_types[0]": "card",
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(c.usd_cents),
      "line_items[0][price_data][product_data][name]":
        "SaparGo · " + r.total_kgs + " KGS · " + id,
      success_url: redirect,
      cancel_url: redirect,
    };
    const session = await stripe(
      "checkout/sessions",
      params,
      "service-" + id + "-" + (c.checkout_id ?? "first"),
    );
    if (!session.url || !session.id) return json(502);
    const update = db
      .from("service_charges")
      .update({ checkout_id: session.id })
      .eq("request_id", id)
      .is("intent", null);
    const { data: changed } = await (
      c.checkout_id
        ? update.eq("checkout_id", c.checkout_id)
        : update.is("checkout_id", null)
    )
      .select("request_id")
      .single();
    if (!changed) return json(409);
    return json(200, { url: session.url, cents: c.usd_cents });
  } catch {
    return json(502);
  }
}

export async function GET() {
  const env = process.env;
  return json(200, {
    enabled: Boolean(
      env.PAYMENT_PROVIDER === "stripe" &&
      env.STRIPE_SECRET_KEY &&
      (!env.STRIPE_SECRET_KEY.startsWith("sk_live_") ||
        env.SERVICE_LIVE_PAYMENTS === "true") &&
      env.SERVICE_STRIPE_WEBHOOK_SECRET &&
      env.NEXT_PUBLIC_SUPABASE_URL &&
      env.SUPABASE_SERVICE_ROLE_KEY &&
      env.NEXT_PUBLIC_SITE_URL?.startsWith("https://") &&
      Number(env.SERVICE_KGS_PER_USD) > 0,
    ),
  });
}
