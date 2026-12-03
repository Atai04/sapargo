import type { PaymentEntityType, PaymentProvider } from "@sapargo/shared";

/**
 * Provider-Agnostic Payment Adapter Layer (PLAN.md Section 5)
 *
 * - Physical travel services (border_permit, ride_booking, stay_booking):
 *   FreedomPay (Kyrgyzstan local IP/OSOO) or Stripe (international entity) — 0% App Store cut.
 * - Digital content (pro_kit offline bundle):
 *   RevenueCat In-App Purchase on iOS/Android for full App Store / Play Store compliance.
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

/**
 * Sandbox adapter for Sprint 1–3 development and automated tests.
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

export function getPaymentAdapter(
  provider: PaymentProvider = "sandbox",
): PaymentAdapter {
  switch (provider) {
    case "sandbox":
      return new SandboxPaymentAdapter();
    case "freedompay":
    case "stripe":
    case "revenuecat":
      throw new Error(
        `Payment adapter "${provider}" will be wired with live credentials in Sprint 3. Set PAYMENT_PROVIDER=sandbox for local development.`,
      );
  }
}
