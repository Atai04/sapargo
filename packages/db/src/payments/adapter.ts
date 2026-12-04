import crypto from "node:crypto";
import {
  DEFAULT_USD_TO_KGS_RATE,
  type PaymentEntityType,
  type PaymentProvider,
} from "@sapargo/shared";

/**
 * Provider-Agnostic Production Payment Adapter Layer (PLAN.md Section 5)
 *
 * - Physical travel services (border_permit, ride_booking, stay_booking):
 *   * FreedomPay KG (Kyrgyzstan local IP/OSOO — Visa/Mastercard/Elcart/Apple Pay, 0% App Store cut)
 *   * Stripe Checkout (International entity — Visa/Mastercard/Apple Pay/Google Pay)
 * - Digital content (pro_kit offline bundle):
 *   * RevenueCat In-App Purchase on iOS/Android for App Store / Play Store compliance.
 * - Security rule: Card numbers NEVER touch SaparGo servers; checkout always happens on
 *   the provider's hosted PCI-DSS / 3DS tokenized flow.
 */

export interface CheckoutSessionInput {
  orderId: string;
  userId: string;
  entityType: PaymentEntityType;
  amountUsd: number;
  description: string;
  successUrl: string;
  cancelUrl: string;
  webhookUrl?: string;
  customerEmail?: string;
}

export interface CheckoutSessionResult {
  provider: PaymentProvider;
  providerPaymentId: string;
  checkoutUrl: string;
  expiresAt?: string;
}

export interface WebhookVerificationResult {
  valid: boolean;
  providerPaymentId?: string;
  orderId?: string;
  status?: "succeeded" | "failed" | "refunded";
}

export interface PaymentAdapter {
  readonly provider: PaymentProvider;
  createCheckout(input: CheckoutSessionInput): Promise<CheckoutSessionResult>;
  verifyWebhook(rawBody: string, signatureHeader: string): Promise<WebhookVerificationResult>;
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a.toLowerCase(), "utf8");
  const bufB = Buffer.from(b.toLowerCase(), "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * FreedomPay KG official MD5 signature algorithm:
 * Sort keys alphabetically (excluding pg_sig), prepend scriptName, append secretKey, join by ";".
 */
export function signFreedomPayParams(
  scriptName: string,
  params: Record<string, string>,
  secretKey: string,
): string {
  const sortedKeys = Object.keys(params)
    .filter((k) => k !== "pg_sig" && params[k] !== undefined && params[k] !== "")
    .sort();
  const payload = [scriptName, ...sortedKeys.map((k) => params[k]!), secretKey].join(";");
  return crypto.createHash("md5").update(payload, "utf8").digest("hex");
}

/**
 * Official Stripe webhook signature helper: HMAC-SHA256 of `${timestamp}.${rawBody}`.
 */
export function computeStripeWebhookSignature(
  timestamp: string,
  rawBody: string,
  webhookSecret: string,
): string {
  return crypto
    .createHmac("sha256", webhookSecret)
    .update(`${timestamp}.${rawBody}`, "utf8")
    .digest("hex");
}

/**
 * 1. Sandbox adapter for local development & automated tests.
 */
export class SandboxPaymentAdapter implements PaymentAdapter {
  readonly provider: PaymentProvider = "sandbox";

  async createCheckout(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    const providerPaymentId = `sbx_${input.entityType}_${input.orderId.slice(0, 8)}_${Date.now()}`;
    const separator = input.successUrl.includes("?") ? "&" : "?";
    return {
      provider: this.provider,
      providerPaymentId,
      checkoutUrl: `${input.successUrl}${separator}sandbox_payment=${providerPaymentId}`,
    };
  }

  async verifyWebhook(rawBody: string, _signatureHeader: string): Promise<WebhookVerificationResult> {
    try {
      const parsed = JSON.parse(rawBody) as {
        providerPaymentId?: string;
        orderId?: string;
        status?: "succeeded" | "failed" | "refunded";
      };
      return {
        valid: Boolean(parsed.providerPaymentId && parsed.orderId),
        providerPaymentId: parsed.providerPaymentId,
        orderId: parsed.orderId,
        status: parsed.status ?? "succeeded",
      };
    } catch {
      return { valid: false };
    }
  }
}

export interface FreedomPayConfig {
  merchantId: string;
  secretKey: string;
  currency?: "KGS" | "USD";
  testingMode?: boolean;
  webhookScriptName?: string;
  apiBaseUrl?: string;
}

/**
 * 2. Production FreedomPay KG Adapter (Kyrgyzstan Local IP/OSOO Virtual POS)
 * Endpoint: https://api.freedompay.kg/init_payment.php
 */
export class FreedomPayPaymentAdapter implements PaymentAdapter {
  readonly provider: PaymentProvider = "freedompay";
  private readonly cfg: FreedomPayConfig;

  constructor(cfg: FreedomPayConfig) {
    this.cfg = cfg;
  }

  async createCheckout(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    const currency = this.cfg.currency ?? "KGS";
    const amount =
      currency === "KGS"
        ? String(Math.round(input.amountUsd * DEFAULT_USD_TO_KGS_RATE))
        : input.amountUsd.toFixed(2);

    const params: Record<string, string> = {
      pg_merchant_id: this.cfg.merchantId,
      pg_order_id: input.orderId,
      pg_amount: amount,
      pg_currency: currency,
      pg_description: input.description.slice(0, 180),
      pg_salt: crypto.randomBytes(12).toString("hex"),
      pg_success_url: input.successUrl,
      pg_failure_url: input.cancelUrl,
      pg_testing_mode: this.cfg.testingMode ? "1" : "0",
    };

    if (input.webhookUrl) {
      params.pg_result_url = input.webhookUrl;
    }
    if (input.customerEmail) {
      params.pg_user_contact_email = input.customerEmail;
    }

    params.pg_sig = signFreedomPayParams("init_payment.php", params, this.cfg.secretKey);

    const baseUrl = this.cfg.apiBaseUrl ?? "https://api.freedompay.kg";
    const response = await fetch(`${baseUrl}/init_payment.php`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams(params).toString(),
    });

    const xml = await response.text();
    const redirectMatch = xml.match(/<pg_redirect_url>(.*?)<\/pg_redirect_url>/);
    const paymentIdMatch = xml.match(/<pg_payment_id>(.*?)<\/pg_payment_id>/);

    if (!response.ok || !redirectMatch?.[1]) {
      throw new Error(`FreedomPay init_payment failed (HTTP ${response.status})`);
    }

    return {
      provider: this.provider,
      providerPaymentId: paymentIdMatch?.[1] ?? `fp_${input.orderId}`,
      checkoutUrl: redirectMatch[1].replace(/&amp;/g, "&"),
    };
  }

  async verifyWebhook(rawBody: string, _signatureHeader: string): Promise<WebhookVerificationResult> {
    try {
      const params: Record<string, string> = {};
      if (rawBody.trim().startsWith("{")) {
        const obj = JSON.parse(rawBody) as Record<string, unknown>;
        for (const [k, v] of Object.entries(obj)) {
          if (v !== undefined && v !== null) params[k] = String(v);
        }
      } else {
        for (const [k, v] of new URLSearchParams(rawBody).entries()) {
          params[k] = v;
        }
      }

      const providedSig = params.pg_sig;
      if (!providedSig || !params.pg_order_id) {
        return { valid: false };
      }

      const scriptName = this.cfg.webhookScriptName ?? "webhook";
      const expectedSig = signFreedomPayParams(scriptName, params, this.cfg.secretKey);
      if (!timingSafeHexEqual(providedSig, expectedSig)) {
        return { valid: false };
      }

      const status = params.pg_result === "1" ? "succeeded" : "failed";
      return {
        valid: true,
        providerPaymentId: params.pg_payment_id ?? `fp_${params.pg_order_id}`,
        orderId: params.pg_order_id,
        status,
      };
    } catch {
      return { valid: false };
    }
  }
}

export interface StripeConfig {
  secretKey: string;
  webhookSecret: string;
  apiBaseUrl?: string;
}

/**
 * 3. Production Stripe Checkout Adapter (Global Cards, Apple Pay & Google Pay)
 * Zero extra SDK dependencies — uses official Stripe REST API + HMAC-SHA256 webhook verification.
 */
export class StripePaymentAdapter implements PaymentAdapter {
  readonly provider: PaymentProvider = "stripe";
  private readonly cfg: StripeConfig;

  constructor(cfg: StripeConfig) {
    this.cfg = cfg;
  }

  async createCheckout(input: CheckoutSessionInput): Promise<CheckoutSessionResult> {
    const unitAmountCents = Math.max(50, Math.round(input.amountUsd * 100));
    const form = new URLSearchParams({
      mode: "payment",
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
      client_reference_id: input.orderId,
      "line_items[0][quantity]": "1",
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(unitAmountCents),
      "line_items[0][price_data][product_data][name]": input.description.slice(0, 120),
      "metadata[order_id]": input.orderId,
      "metadata[user_id]": input.userId,
      "metadata[entity_type]": input.entityType,
    });

    if (input.customerEmail) {
      form.set("customer_email", input.customerEmail);
    }

    const baseUrl = this.cfg.apiBaseUrl ?? "https://api.stripe.com";
    const response = await fetch(`${baseUrl}/v1/checkout/sessions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.cfg.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = (await response.json()) as {
      id?: string;
      url?: string;
      expires_at?: number;
      error?: { message?: string };
    };

    if (!response.ok || !data.id || !data.url) {
      throw new Error(data.error?.message ?? `Stripe checkout failed (HTTP ${response.status})`);
    }

    return {
      provider: this.provider,
      providerPaymentId: data.id,
      checkoutUrl: data.url,
      expiresAt: data.expires_at ? new Date(data.expires_at * 1000).toISOString() : undefined,
    };
  }

  async verifyWebhook(rawBody: string, signatureHeader: string): Promise<WebhookVerificationResult> {
    try {
      const parts = Object.fromEntries(
        signatureHeader.split(",").map((part) => {
          const [k, v] = part.trim().split("=");
          return [k, v];
        }),
      );
      const timestamp = parts.t;
      const v1 = parts.v1;
      if (!timestamp || !v1) return { valid: false };

      const expected = computeStripeWebhookSignature(timestamp, rawBody, this.cfg.webhookSecret);
      if (!timingSafeHexEqual(v1, expected)) {
        return { valid: false };
      }

      const event = JSON.parse(rawBody) as {
        type?: string;
        data?: {
          object?: {
            id?: string;
            client_reference_id?: string;
            metadata?: { order_id?: string };
          };
        };
      };

      const obj = event.data?.object;
      const orderId = obj?.metadata?.order_id ?? obj?.client_reference_id;
      const status =
        event.type === "checkout.session.completed"
          ? "succeeded"
          : event.type === "charge.refunded"
            ? "refunded"
            : "failed";

      return {
        valid: Boolean(obj?.id && orderId),
        providerPaymentId: obj?.id,
        orderId,
        status,
      };
    } catch {
      return { valid: false };
    }
  }
}

export function getPaymentAdapter(
  provider: PaymentProvider = "sandbox",
): PaymentAdapter {
  switch (provider) {
    case "sandbox":
      return new SandboxPaymentAdapter();
    case "freedompay": {
      const merchantId = process.env.FREEDOMPAY_MERCHANT_ID;
      const secretKey = process.env.FREEDOMPAY_SECRET_KEY;
      if (!merchantId || !secretKey) {
        throw new Error(
          "FreedomPay credentials missing. Set FREEDOMPAY_MERCHANT_ID and FREEDOMPAY_SECRET_KEY in environment variables.",
        );
      }
      return new FreedomPayPaymentAdapter({
        merchantId,
        secretKey,
        currency: process.env.FREEDOMPAY_CURRENCY === "USD" ? "USD" : "KGS",
        testingMode: process.env.FREEDOMPAY_TESTING_MODE === "true",
      });
    }
    case "stripe": {
      const secretKey = process.env.STRIPE_SECRET_KEY;
      const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET ?? "";
      if (!secretKey) {
        throw new Error(
          "Stripe credentials missing. Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET in environment variables.",
        );
      }
      return new StripePaymentAdapter({ secretKey, webhookSecret });
    }
    case "revenuecat":
      throw new Error(
        "RevenueCat IAP is handled natively inside apps/mobile via App Store / Play Store StoreKit.",
      );
  }
}
