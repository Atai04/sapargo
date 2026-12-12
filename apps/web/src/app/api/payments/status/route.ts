import { createSaparGoClient } from "@sapargo/db";
import { getActivePaymentGatewayInfo } from "@sapargo/db/payments";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Verifies the real persisted payment status for an order after hosted checkout redirect.
 * GET /api/payments/status?orderId=<uuid-or-FRU-ref>
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const orderId = (url.searchParams.get("orderId") ?? "").trim();

  if (!orderId || orderId.length < 4 || orderId.length > 80) {
    return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
  }

  const gateway = getActivePaymentGatewayInfo();
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey || serviceKey.includes("your-service-role-key")) {
    return NextResponse.json({
      orderId,
      status: gateway.provider === "sandbox" ? "succeeded" : "pending",
      provider: gateway.provider,
      verifiedFromDb: false,
    });
  }

  const adminDb = createSaparGoClient(supabaseUrl, serviceKey);

  // 1. Airport transfer lookup by FRU-XXXX booking reference
  if (/^FRU-\d{4,}$/i.test(orderId)) {
    const { data: transfer } = await adminDb
      .from("airport_transfers")
      .select("booking_ref, status, estimated_price_usd, vehicle_class, flight_number")
      .eq("booking_ref", orderId.toUpperCase())
      .maybeSingle();

    if (transfer) {
      return NextResponse.json({
        orderId: transfer.booking_ref,
        status: transfer.status === "confirmed" || transfer.status === "completed" ? "succeeded" : "pending",
        provider: gateway.provider,
        amountUsd: Number(transfer.estimated_price_usd ?? 0),
        entityType: "airport_transfer",
        verifiedFromDb: true,
      });
    }
  }

  // 2. Standard UUID order lookup in payments table
  if (UUID_REGEX.test(orderId)) {
    const { data: payment } = await adminDb
      .from("payments")
      .select("id, entity_type, entity_id, amount_usd, provider, provider_payment_id, status, created_at")
      .or(`entity_id.eq.${orderId},id.eq.${orderId}`)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (payment) {
      return NextResponse.json({
        orderId,
        status: payment.status,
        provider: payment.provider,
        providerPaymentId: payment.provider_payment_id,
        amountUsd: Number(payment.amount_usd ?? 0),
        entityType: payment.entity_type,
        verifiedFromDb: true,
      });
    }
  }

  return NextResponse.json({
    orderId,
    status: "pending",
    provider: gateway.provider,
    verifiedFromDb: false,
  });
}
