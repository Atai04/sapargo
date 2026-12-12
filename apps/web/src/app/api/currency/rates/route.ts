import { DEFAULT_USD_TO_KGS_RATE } from "@sapargo/shared";
import { NextResponse } from "next/server";

const SUPPORTED_CURRENCY_CODES = [
  "USD",
  "KGS",
  "EUR",
  "TRY",
  "RUB",
  "KZT",
  "GBP",
  "CNY",
  "AED",
  "KRW",
  "JPY",
] as const;

type SupportedCurrencyCode = (typeof SUPPORTED_CURRENCY_CODES)[number];

/** Offline fallback rates — NEVER labeled as live; returned only with isStale: true */
const FALLBACK_RATES: Record<SupportedCurrencyCode, number> = {
  USD: 1,
  KGS: DEFAULT_USD_TO_KGS_RATE,
  EUR: 0.92,
  TRY: 35.5,
  RUB: 96,
  KZT: 510,
  GBP: 0.79,
  CNY: 7.25,
  AED: 3.67,
  KRW: 1390,
  JPY: 152,
};

interface CachedRatesPayload {
  base: "USD";
  rates: Record<SupportedCurrencyCode, number>;
  fetchedAt: string;
  source: string;
  isStale: boolean;
}

let memoryCache: { payload: CachedRatesPayload; expiresAt: number } | null = null;

/**
 * GET /api/currency/rates
 * Server-side exchange-rate retrieval from open.er-api.com (no API key required)
 * with 1-hour caching, explicit timestamp, and transparent stale-rate flag.
 */
export async function GET() {
  const now = Date.now();
  if (memoryCache && memoryCache.expiresAt > now) {
    return NextResponse.json(memoryCache.payload, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200" },
    });
  }

  try {
    const res = await fetch("https://open.er-api.com/v6/latest/USD", {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      result?: string;
      time_last_update_utc?: string;
      rates?: Record<string, number>;
    };

    if (json.result !== "success" || !json.rates) {
      throw new Error("Invalid exchange rate payload");
    }

    const filtered = {} as Record<SupportedCurrencyCode, number>;
    for (const code of SUPPORTED_CURRENCY_CODES) {
      const val = json.rates[code];
      filtered[code] = typeof val === "number" && Number.isFinite(val) && val > 0 ? val : FALLBACK_RATES[code];
    }

    const payload: CachedRatesPayload = {
      base: "USD",
      rates: filtered,
      fetchedAt: json.time_last_update_utc
        ? new Date(json.time_last_update_utc).toISOString()
        : new Date(now).toISOString(),
      source: "open.er-api.com",
      isStale: false,
    };

    memoryCache = { payload, expiresAt: now + 3600 * 1000 };
    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200" },
    });
  } catch {
    if (memoryCache) {
      return NextResponse.json({ ...memoryCache.payload, isStale: true });
    }
    return NextResponse.json({
      base: "USD",
      rates: FALLBACK_RATES,
      fetchedAt: new Date(now).toISOString(),
      source: "offline-reference-fallback",
      isStale: true,
    } satisfies CachedRatesPayload);
  }
}
