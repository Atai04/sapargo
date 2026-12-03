import assert from "node:assert/strict";
import test from "node:test";
import { SandboxPaymentAdapter, getPaymentAdapter } from "./adapter.ts";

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
