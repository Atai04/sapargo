import crypto from "node:crypto";

export interface TicketTokenPayload {
  /** Opaque booking reference (e.g. TOUR-4821). Never embed personal PII. */
  ref: string;
  /** Unix epoch seconds when this voucher token expires */
  exp: number;
}

export type TicketVerifyResult =
  | { valid: true; payload: TicketTokenPayload }
  | { valid: false; reason: "malformed" | "invalid_signature" | "expired" };

function base64UrlEncode(input: Buffer | string): string {
  return Buffer.from(input).toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

/**
 * Creates a compact, cryptographically signed HMAC-SHA256 voucher token:
 *   SG1.<base64url(json)>.<base64url(hmac)>
 */
export function signTicketToken(
  bookingRef: string,
  secret: string,
  ttlSeconds = 60 * 60 * 24 * 60,
  nowMs = Date.now(),
): string {
  const payload: TicketTokenPayload = {
    ref: bookingRef.trim().toUpperCase(),
    exp: Math.floor(nowMs / 1000) + ttlSeconds,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac("sha256", secret)
    .update(`SG1.${encodedPayload}`)
    .digest("base64url");
  return `SG1.${encodedPayload}.${sig}`;
}

export function verifyTicketToken(
  token: string | undefined | null,
  secret: string,
  nowMs = Date.now(),
): TicketVerifyResult {
  if (!token || typeof token !== "string") {
    return { valid: false, reason: "malformed" };
  }
  const parts = token.trim().split(".");
  if (parts.length !== 3 || parts[0] !== "SG1") {
    return { valid: false, reason: "malformed" };
  }

  const [, encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) {
    return { valid: false, reason: "malformed" };
  }

  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(`SG1.${encodedPayload}`)
    .digest("base64url");

  const providedBuf = Buffer.from(providedSig, "utf8");
  const expectedBuf = Buffer.from(expectedSig, "utf8");
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false, reason: "invalid_signature" };
  }

  let parsed: TicketTokenPayload;
  try {
    parsed = JSON.parse(base64UrlDecode(encodedPayload)) as TicketTokenPayload;
  } catch {
    return { valid: false, reason: "malformed" };
  }

  if (!parsed?.ref || typeof parsed.exp !== "number") {
    return { valid: false, reason: "malformed" };
  }

  if (Math.floor(nowMs / 1000) > parsed.exp) {
    return { valid: false, reason: "expired" };
  }

  return { valid: true, payload: parsed };
}
