import { getPaymentAdapter } from "@sapargo/db/payments";
import { PaymentEntityTypeSchema, PaymentProviderSchema } from "@sapargo/shared";
import { NextResponse } from "next/server";
import { z } from "zod";

const CheckoutRequestSchema = z.object({
  orderId: z.string().min(4),
  userId: z.string().min(4),
  entityType: PaymentEntityTypeSchema,
  amountUsd: z.number().positive(),
  description: z.string().min(2).max(200),
  locale: z.string().default("en"),
  customerEmail: z.string().email().optional(),
});

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = CheckoutRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid checkout payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const envProvider = process.env.PAYMENT_PROVIDER ?? "sandbox";
    const providerResult = PaymentProviderSchema.safeParse(envProvider);
    const provider = providerResult.success ? providerResult.data : "sandbox";

    const adapter = getPaymentAdapter(provider);
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    const session = await adapter.createCheckout({
      orderId: parsed.data.orderId,
      userId: parsed.data.userId,
      entityType: parsed.data.entityType,
      amountUsd: parsed.data.amountUsd,
      description: parsed.data.description,
      successUrl: `${siteUrl}/${parsed.data.locale}/trips?paid=${parsed.data.orderId}`,
      cancelUrl: `${siteUrl}/${parsed.data.locale}/trips?cancelled=${parsed.data.orderId}`,
      webhookUrl: `${siteUrl}/api/payments/webhook?provider=${provider}`,
      customerEmail: parsed.data.customerEmail,
    });

    return NextResponse.json({
      ok: true,
      session,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment checkout error" },
      { status: 500 },
    );
  }
}
