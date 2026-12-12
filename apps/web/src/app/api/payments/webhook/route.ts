import { createSaparGoClient, sendDriverOrderNotification } from "@sapargo/db";
import { buildFreedomPayWebhookXml, getPaymentAdapter } from "@sapargo/db/payments";
import { PaymentProviderSchema } from "@sapargo/shared";
import { NextResponse } from "next/server";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/**
 * Production Payment Webhook Handler (FreedomPay KG / Stripe / Sandbox)
 * URL: POST /api/payments/webhook?provider=freedompay|stripe|sandbox
 */
export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const configuredRaw = process.env.PAYMENT_PROVIDER ?? "sandbox";
    const configuredParsed = PaymentProviderSchema.safeParse(configuredRaw);
    const configuredProvider = configuredParsed.success ? configuredParsed.data : "sandbox";

    const queryProviderRaw = url.searchParams.get("provider");
    const queryParsed = queryProviderRaw ? PaymentProviderSchema.safeParse(queryProviderRaw) : null;
    const requestedProvider = queryParsed?.success ? queryParsed.data : configuredProvider;

    // Security rule: never allow a query param to downgrade a live payment provider to sandbox.
    if (configuredProvider !== "sandbox" && requestedProvider !== configuredProvider) {
      return NextResponse.json(
        { error: "Provider mismatch for configured payment gateway" },
        { status: 403 },
      );
    }

    const provider = requestedProvider;
    const rawBody = await request.text();
    const signatureHeader =
      request.headers.get("stripe-signature") ??
      request.headers.get("x-sapargo-signature") ??
      "";

    const adapter = getPaymentAdapter(provider);
    const verification = await adapter.verifyWebhook(rawBody, signatureHeader);

    if (!verification.valid) {
      if (provider === "freedompay" && process.env.FREEDOMPAY_SECRET_KEY) {
        const xml = buildFreedomPayWebhookXml({
          status: "error",
          description: "Invalid signature",
          secretKey: process.env.FREEDOMPAY_SECRET_KEY,
        });
        return new NextResponse(xml, {
          status: 400,
          headers: { "Content-Type": "application/xml" },
        });
      }
      return NextResponse.json({ error: "Invalid payment webhook signature" }, { status: 400 });
    }

    // Persist verified payment status in Supabase (idempotent)
    let dbUpdated = false;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const orderId = verification.orderId;

    if (
      orderId &&
      supabaseUrl &&
      serviceKey &&
      !serviceKey.includes("your-service-role-key")
    ) {
      const adminDb = createSaparGoClient(supabaseUrl, serviceKey);
      const nextPaymentStatus = verification.status ?? "succeeded";

      if (UUID_REGEX.test(orderId)) {
        // 1. Update matching payment row (by entity_id or payment id)
        const { error: payErr } = await adminDb
          .from("payments")
          .update({
            status: nextPaymentStatus,
            provider,
            provider_payment_id: verification.providerPaymentId ?? null,
          })
          .or(`entity_id.eq.${orderId},id.eq.${orderId}`);

        if (!payErr) {
          dbUpdated = true;
        }

        // 2. Advance underlying booking or border permit status
        if (nextPaymentStatus === "succeeded") {
          const [{ error: rideErr }, { error: permitErr }] = await Promise.all([
            adminDb
              .from("ride_bookings")
              .update({ status: "paid", contact_unlocked: true })
              .eq("id", orderId)
              .eq("status", "pending_payment"),
            adminDb
              .from("border_permit_requests")
              .update({ status: "paid" })
              .eq("id", orderId)
              .eq("status", "draft"),
          ]);
          if (!rideErr || !permitErr) {
            dbUpdated = true;
          }
        } else if (nextPaymentStatus === "refunded") {
          await adminDb
            .from("ride_bookings")
            .update({ status: "refunded", contact_unlocked: false })
            .eq("id", orderId);
        }
      } else if (/^FRU-\d{4,}$/i.test(orderId) && nextPaymentStatus === "succeeded") {
        // 3. Confirm prepaid Manas Airport (FRU) transfer
        const { error: trErr } = await adminDb
          .from("airport_transfers")
          .update({ status: "confirmed" })
          .eq("booking_ref", orderId.toUpperCase())
          .eq("status", "pending");
        if (!trErr) {
          dbUpdated = true;
        }
      }
    }

    // Notify founder/ops via @sapargokg_bot when a live payment succeeds
    if (verification.status === "succeeded" && orderId) {
      await sendDriverOrderNotification(
        {
          bookingId: orderId,
          orderNumber: `PAID-${orderId.slice(0, 8)}`,
          routeLabel: `[💳 PAID via ${provider.toUpperCase()}${dbUpdated ? " | DB ✅" : ""}] Ref: ${orderId} • Tx: ${verification.providerPaymentId ?? "n/a"}`,
          departureDate: "Paid Online",
          seatsBooked: 1,
          driverPayoutKgs: 0,
          driverChatId: process.env.TELEGRAM_ADMIN_CHAT_ID,
        },
        process.env.TELEGRAM_BOT_TOKEN,
      ).catch(() => {});
    }

    // FreedomPay KG requires an MD5-signed XML acknowledgement response
    if (provider === "freedompay") {
      const secretKey = process.env.FREEDOMPAY_SECRET_KEY ?? "";
      const xml = secretKey
        ? buildFreedomPayWebhookXml({
            status: "ok",
            description: "Accepted",
            secretKey,
          })
        : `<?xml version="1.0" encoding="utf-8"?><response><pg_status>ok</pg_status><pg_description>Accepted</pg_description></response>`;
      return new NextResponse(xml, {
        status: 200,
        headers: { "Content-Type": "application/xml" },
      });
    }

    return NextResponse.json({ received: true, dbUpdated, verification });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing failed" },
      { status: 500 },
    );
  }
}
