import { getActivePaymentGatewayInfo } from "@sapargo/db/payments";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

/**
 * Public, non-secret payment gateway capability endpoint.
 * Lets the web/mobile UI display accurate payment method badges and live/sandbox mode.
 */
export async function GET() {
  const info = getActivePaymentGatewayInfo();
  return NextResponse.json(info, {
    headers: { "Cache-Control": "no-store" },
  });
}
