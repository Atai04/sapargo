import { NextResponse } from "next/server";

interface ProbeCacheEntry {
  status: number;
  body: Record<string, unknown>;
  expiresAt: number;
}

const PROBE_CACHE_TTL_MS = 5 * 60 * 1000; // Max 1 live OpenAI metadata probe per 5 minutes (prevents abuse)
let cachedProbe: ProbeCacheEntry | null = null;

/**
 * GET /api/ai/health
 * Secure post-deployment verification endpoint for OpenAI integration.
 * - NEVER returns or logs any portion of process.env.OPENAI_API_KEY.
 * - Default call makes ZERO upstream OpenAI API requests.
 * - `?probe=1` performs a zero-token metadata check against `/v1/models/<model>`,
 *   rate-limited via a 5-minute server-side cache to prevent public abuse.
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

  const now = Date.now();
  if (cachedProbe && cachedProbe.expiresAt > now) {
    return NextResponse.json(
      { ...cachedProbe.body, cached: true },
      { status: cachedProbe.status, headers: { "Cache-Control": "no-store" } },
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
    const status = res.ok ? 200 : 502;
    const body = {
      configured: true,
      reachable: res.ok,
      httpStatus: res.status,
      model,
      latencyMs,
      cached: false,
      checkedAt: new Date().toISOString(),
    };
    cachedProbe = { status, body, expiresAt: now + PROBE_CACHE_TTL_MS };
    return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
  } catch {
    const body = {
      configured: true,
      reachable: false,
      model,
      latencyMs: Date.now() - startedAt,
      cached: false,
      checkedAt: new Date().toISOString(),
    };
    return NextResponse.json(body, { status: 502, headers: { "Cache-Control": "no-store" } });
  }
}
