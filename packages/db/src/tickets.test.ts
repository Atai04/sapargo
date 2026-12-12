import assert from "node:assert/strict";
import test from "node:test";
import { signTicketToken, verifyTicketToken } from "./tickets.ts";

const TEST_SECRET = "unit-test-hmac-secret-256bit";

test("signTicketToken and verifyTicketToken round-trip valid voucher token", () => {
  const now = 1_780_000_000_000;
  const token = signTicketToken("tour-4821", TEST_SECRET, 3600, now);
  assert.ok(token.startsWith("SG1."));

  const res = verifyTicketToken(token, TEST_SECRET, now + 60_000);
  assert.equal(res.valid, true);
  if (res.valid) {
    assert.equal(res.payload.ref, "TOUR-4821");
  }
});

test("verifyTicketToken rejects tampered signature or wrong secret", () => {
  const now = 1_780_000_000_000;
  const token = signTicketToken("TOUR-9999", TEST_SECRET, 3600, now);
  const tampered = `${token.slice(0, -4)}AAAA`;

  assert.deepEqual(verifyTicketToken(tampered, TEST_SECRET, now), {
    valid: false,
    reason: "invalid_signature",
  });
  assert.deepEqual(verifyTicketToken(token, "wrong-secret", now), {
    valid: false,
    reason: "invalid_signature",
  });
});

test("verifyTicketToken rejects expired and malformed tokens", () => {
  const now = 1_780_000_000_000;
  const token = signTicketToken("TOUR-1111", TEST_SECRET, 60, now);

  assert.deepEqual(verifyTicketToken(token, TEST_SECRET, now + 120_000), {
    valid: false,
    reason: "expired",
  });
  assert.deepEqual(verifyTicketToken("not-a-valid-token", TEST_SECRET, now), {
    valid: false,
    reason: "malformed",
  });
});
