import { sendDriverOrderNotification } from "@sapargo/db";
import { getPaymentAdapter } from "@sapargo/db/payments";
import { PaymentProviderSchema } from "@sapargo/shared";
import { NextResponse } from "next/server";

/**
 * Production Payment Webhook Handler (FreedomPay KG / Stripe / Sandbox)
 * URL: POST /api/payments/webhook?provider=freedompay|stripe|sandbox
 */
export async function POST(request: Request) {
  try {
    const url = new URL(request.url);
    const rawProvider =
      url.searchParams.get("provider") ?? process.env.PAYMENT_PROVIDER ?? "sandbox";
    const parsedProvider = PaymentProviderSchema.safeParse(rawProvider);
    const provider = parsedProvider.success ? parsedProvider.data : "sandbox";

    const rawBody = await request.text();
    const signatureHeader =
      request.headers.get("stripe-signature") ??
      request.headers.get("x-sapargo-signature") ??
      "";

    const adapter = getPaymentAdapter(provider);
    const verification = await adapter.verifyWebhook(rawBody, signatureHeader);

    if (!verification.valid) {
      return NextResponse.json({ error: "Invalid payment webhook signature" }, { status: 400 });
    }

    // Notify founder/ops via @sapargokg_bot when a live payment succeeds
    if (verification.status === "succeeded" && verification.orderId) {
      await sendDriverOrderNotification(
        {
          bookingId: verification.orderId,
          orderNumber: `PAID-${verification.orderId.slice(0, 8)}`,
          routeLabel: `[Payment Confirmed via ${provider.toUpperCase()}] ${verification.providerPaymentId ?? ""}`,
          departureDate: "Paid Online",
          seatsBooked: 1,
          driverPayoutKgs: 0,
          driverChatId: process.env.TELEGRAM_ADMIN_CHAT_ID,
        },
        process.env.TELEGRAM_BOT_TOKEN,
      ).catch(() => {});
    }

    // FreedomPay KG expects an XML acknowledgement response
    if (provider === "freedompay") {
      return new NextResponse(
        `<?xml version="1.0" encoding="utf-8"?><response><pg_status>ok</pg_status><pg_description>Accepted</pg_description></response>`,
        { status: 200, headers: { "Content-Type": "application/xml" } },
      );
    }

    return NextResponse.json({ received: true, verification });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Webhook processing failed" },
      { status: 500 },
    );
  }
}
