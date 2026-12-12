import assert from "node:assert/strict";
import test from "node:test";
import {
  FreedomPayPaymentAdapter,
  SandboxPaymentAdapter,
  StripePaymentAdapter,
  buildFreedomPayWebhookXml,
  computeStripeWebhookSignature,
  getPaymentAdapter,
  signFreedomPayParams,
} from "./adapter.ts";

test("SandboxPaymentAdapter creates deterministic checkout URL and verifies webhook", async () => {
  const adapter = getPaymentAdapter("sandbox");
  assert.ok(adapter instanceof SandboxPaymentAdapter);

  const session = await adapter.createCheckout({
    orderId: "11111111-2222-3333-4444-555555555555",
    userId: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    entityType: "border_permit",
    amountUsd: 45,
    description: "Kel-Suu Border Permit (1 traveler)",
    successUrl: "https://sapargo.kg/en/trips",
    cancelUrl: "https://sapargo.kg/en/border-permit",
  });

  assert.equal(session.provider, "sandbox");
  assert.ok(session.providerPaymentId.startsWith("sbx_border_permit_11111111_"));
  assert.ok(session.checkoutUrl.includes(session.providerPaymentId));

  const verified = await adapter.verifyWebhook(
    JSON.stringify({
      providerPaymentId: session.providerPaymentId,
      orderId: "11111111-2222-3333-4444-555555555555",
      status: "succeeded",
    }),
    "sandbox-sig",
  );

  assert.equal(verified.valid, true);
  assert.equal(verified.status, "succeeded");
});

test("FreedomPayPaymentAdapter signs and verifies Kyrgyzstan webhook payloads with MD5", async () => {
  const secretKey = "test_freedompay_secret_kg";
  const adapter = new FreedomPayPaymentAdapter({
    merchantId: "550123",
    secretKey,
    webhookScriptName: "webhook",
  });

  const baseParams: Record<string, string> = {
    pg_order_id: "ord-kelsuu-77",
    pg_payment_id: "99887766",
    pg_amount: "3938",
    pg_currency: "KGS",
    pg_result: "1",
    pg_salt: "abc123salt",
  };
  const sig = signFreedomPayParams("webhook", baseParams, secretKey);
  const rawBody = new URLSearchParams({ ...baseParams, pg_sig: sig }).toString();

  const ok = await adapter.verifyWebhook(rawBody, "");
  assert.equal(ok.valid, true);
  assert.equal(ok.orderId, "ord-kelsuu-77");
  assert.equal(ok.providerPaymentId, "99887766");
  assert.equal(ok.status, "succeeded");

  const tampered = await adapter.verifyWebhook(
    new URLSearchParams({ ...baseParams, pg_amount: "1", pg_sig: sig }).toString(),
    "",
  );
  assert.equal(tampered.valid, false);

  const xmlAck = buildFreedomPayWebhookXml({
    status: "ok",
    description: "Accepted",
    secretKey,
  });
  assert.ok(xmlAck.includes("<pg_status>ok</pg_status>"));
  assert.ok(xmlAck.includes("<pg_salt>"));
  assert.ok(xmlAck.includes("<pg_sig>"));
});

test("StripePaymentAdapter verifies HMAC-SHA256 Stripe-Signature webhooks, multi-v1, and rejects stale/tampered bodies", async () => {
  const webhookSecret = "whsec_test_sapargo_secret";
  const adapter = new StripePaymentAdapter({
    secretKey: "sk_test_dummy",
    webhookSecret,
    toleranceSeconds: 300,
  });

  const rawBody = JSON.stringify({
    type: "checkout.session.completed",
    data: {
      object: {
        id: "cs_live_12345",
        client_reference_id: "ord-sonkul-88",
        metadata: { order_id: "ord-sonkul-88" },
      },
    },
  });

  const ts = String(Math.floor(Date.now() / 1000));
  const v1 = computeStripeWebhookSignature(ts, rawBody, webhookSecret);
  const header = `t=${ts},v1=oldrotatedsig,v1=${v1}`;

  const ok = await adapter.verifyWebhook(rawBody, header);
  assert.equal(ok.valid, true);
  assert.equal(ok.orderId, "ord-sonkul-88");
  assert.equal(ok.providerPaymentId, "cs_live_12345");
  assert.equal(ok.status, "succeeded");

  const staleTs = String(Math.floor(Date.now() / 1000) - 600);
  const staleV1 = computeStripeWebhookSignature(staleTs, rawBody, webhookSecret);
  const stale = await adapter.verifyWebhook(rawBody, `t=${staleTs},v1=${staleV1}`);
  assert.equal(stale.valid, false);

  const bad = await adapter.verifyWebhook(rawBody, `t=${ts},v1=deadbeef`);
  assert.equal(bad.valid, false);
});
