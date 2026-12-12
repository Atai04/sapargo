import { NextResponse } from "next/server";

/**
 * GET /api/ai/health
 * Secure post-deployment verification endpoint for OpenAI integration.
 * - NEVER returns or logs any portion of process.env.OPENAI_API_KEY.
 * - Pass `?probe=1` to run a live server-side connectivity check against OpenAI.
 */
export async function GET(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
  const configured = Boolean(apiKey && apiKey.length > 10);

  const { searchParams } = new URL(request.url);
  const shouldProbe = searchParams.get("probe") === "1";

  if (!configured) {
    return NextResponse.json(
      {
        configured: false,
        reachable: false,
        model,
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!shouldProbe) {
    return NextResponse.json(
      {
        configured: true,
        reachable: null,
        model,
        checkedAt: new Date().toISOString(),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const startedAt = Date.now();
  try {
    const res = await fetch(`https://api.openai.com/v1/models/${encodeURIComponent(model)}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${apiKey}` },
      signal: AbortSignal.timeout(6000),
    });
    const latencyMs = Date.now() - startedAt;
    return NextResponse.json(
      {
        configured: true,
        reachable: res.ok,
        httpStatus: res.status,
        model,
        latencyMs,
        checkedAt: new Date().toISOString(),
      },
      { status: res.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json(
      {
        configured: true,
        reachable: false,
        model,
        latencyMs: Date.now() - startedAt,
        checkedAt: new Date().toISOString(),
      },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
