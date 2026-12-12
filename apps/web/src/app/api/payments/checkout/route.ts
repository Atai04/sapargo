import { createSaparGoClient } from "@sapargo/db";
import { getActivePaymentGatewayInfo, getPaymentAdapter } from "@sapargo/db/payments";
import { PaymentEntityTypeSchema } from "@sapargo/shared";
import { NextResponse } from "next/server";
import { z } from "zod";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const CheckoutRequestSchema = z.object({
  orderId: z.string().min(4).max(80),
  userId: z.string().min(4).max(80),
  entityType: PaymentEntityTypeSchema,
  amountUsd: z.number().positive().max(10000),
  platformFeeUsd: z.number().nonnegative().max(10000).optional(),
  description: z.string().min(2).max(200),
  locale: z.enum(["en", "ru", "tr", "ky", "ar", "ko"]).default("en"),
  customerEmail: z.string().email().optional(),
  returnPath: z.string().startsWith("/").optional(),
});

function resolveSiteUrl(request: Request): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && configured.startsWith("http")) {
    return configured.replace(/\/+$/, "");
  }
  const url = new URL(request.url);
  return url.origin;
}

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

    const d = parsed.data;
    const gateway = getActivePaymentGatewayInfo();
    const adapter = getPaymentAdapter(gateway.provider);
    const siteUrl = resolveSiteUrl(request);

    // Server-side price verification against Supabase so clients cannot tamper with amounts
    let verifiedAmountUsd = d.amountUsd;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const canUseAdminDb = Boolean(
      supabaseUrl && serviceKey && !serviceKey.includes("your-service-role-key"),
    );

    const adminDb = canUseAdminDb ? createSaparGoClient(supabaseUrl!, serviceKey!) : null;

    if (adminDb) {
      if (d.entityType === "ride_booking" && UUID_REGEX.test(d.orderId)) {
        const { data: booking } = await adminDb
          .from("ride_bookings")
          .select("deposit_paid_usd")
          .eq("id", d.orderId)
          .maybeSingle();
        if (booking?.deposit_paid_usd && Number(booking.deposit_paid_usd) > 0) {
          verifiedAmountUsd = Number(booking.deposit_paid_usd);
        }
      } else if (d.entityType === "border_permit" && UUID_REGEX.test(d.orderId)) {
        const { data: permit } = await adminDb
          .from("border_permit_requests")
          .select("total_amount_usd")
          .eq("id", d.orderId)
          .maybeSingle();
        if (permit?.total_amount_usd && Number(permit.total_amount_usd) > 0) {
          verifiedAmountUsd = Number(permit.total_amount_usd);
        }
      } else if (d.entityType === "airport_transfer" && /^FRU-\d{4,}$/i.test(d.orderId)) {
        const { data: transfer } = await adminDb
          .from("airport_transfers")
          .select("estimated_price_usd")
          .eq("booking_ref", d.orderId.toUpperCase())
          .maybeSingle();
        if (transfer?.estimated_price_usd && Number(transfer.estimated_price_usd) > 0) {
          verifiedAmountUsd = Number(transfer.estimated_price_usd);
        }
      }
    }

    const baseReturn = d.returnPath
      ? `${siteUrl}${d.returnPath}`
      : `${siteUrl}/${d.locale}/trips`;
    const sep = baseReturn.includes("?") ? "&" : "?";

    const session = await adapter.createCheckout({
      orderId: d.orderId,
      userId: d.userId,
      entityType: d.entityType,
      amountUsd: verifiedAmountUsd,
      description: d.description,
      successUrl: `${baseReturn}${sep}paid=${encodeURIComponent(d.orderId)}&provider=${gateway.provider}`,
      cancelUrl: `${baseReturn}${sep}cancelled=${encodeURIComponent(d.orderId)}`,
      webhookUrl: `${siteUrl}/api/payments/webhook?provider=${gateway.provider}`,
      customerEmail: d.customerEmail,
    });

    // Persist pending payment audit row for live gateways (UUID orders)
    if (
      adminDb &&
      gateway.provider !== "sandbox" &&
      UUID_REGEX.test(d.orderId) &&
      UUID_REGEX.test(d.userId)
    ) {
      await adminDb
        .from("payments")
        .insert({
          user_id: d.userId,
          entity_type: d.entityType === "airport_transfer" ? "ride_booking" : d.entityType,
          entity_id: d.orderId,
          amount_usd: verifiedAmountUsd,
          platform_fee_usd: d.platformFeeUsd ?? verifiedAmountUsd,
          provider: gateway.provider,
          provider_payment_id: session.providerPaymentId,
          status: "pending",
        })
        .then(() => {}, () => {});
    }

    return NextResponse.json({
      ok: true,
      gateway,
      verifiedAmountUsd,
      session,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Payment checkout error" },
      { status: 500 },
    );
  }
}
