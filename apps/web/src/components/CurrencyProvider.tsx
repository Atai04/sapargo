"use client";

import { DEFAULT_USD_TO_KGS_RATE } from "@sapargo/shared";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type DisplayCurrency =
  | "USD"
  | "KGS"
  | "EUR"
  | "TRY"
  | "RUB"
  | "KZT"
  | "GBP"
  | "CNY"
  | "AED"
  | "KRW"
  | "JPY";

export const SUPPORTED_DISPLAY_CURRENCIES: DisplayCurrency[] = [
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
];

const CURRENCY_SYMBOLS: Record<DisplayCurrency, string> = {
  USD: "$",
  KGS: "сом",
  EUR: "€",
  TRY: "₺",
  RUB: "₽",
  KZT: "₸",
  GBP: "£",
  CNY: "¥",
  AED: "AED ",
  KRW: "₩",
  JPY: "¥",
};

const OFFLINE_FALLBACK_RATES: Record<DisplayCurrency, number> = {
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

export function convertUsdToDisplayAmount(
  amountUsd: number,
  currency: DisplayCurrency,
  rates: Record<DisplayCurrency, number>,
): number {
  const rate = rates[currency] ?? 1;
  // Exact cent-level multiplication before rounding to whole display unit
  const cents = Math.round(amountUsd * 100);
  return Math.round((cents * rate) / 100);
}

export function formatConvertedPrice(
  amountUsd: number,
  currency: DisplayCurrency,
  rates: Record<DisplayCurrency, number> = OFFLINE_FALLBACK_RATES,
): string {
  const symbol = CURRENCY_SYMBOLS[currency] ?? "$";
  const converted = convertUsdToDisplayAmount(amountUsd, currency, rates);
  const formatted = converted.toLocaleString("en-US");
  if (currency === "KGS") return `${formatted} ${symbol}`;
  return `${symbol}${formatted}`;
}

interface CurrencyContextValue {
  currency: DisplayCurrency;
  rates: Record<DisplayCurrency, number>;
  fetchedAt: string | null;
  source: string;
  isStale: boolean;
  setCurrency: (next: DisplayCurrency) => void;
  formatPrice: (amountUsd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("USD");
  const [rates, setRates] = useState<Record<DisplayCurrency, number>>(OFFLINE_FALLBACK_RATES);
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [source, setSource] = useState("loading");
  const [isStale, setIsStale] = useState(true);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const saved = window.localStorage.getItem("sapargo_currency") as DisplayCurrency | null;
      if (saved && saved in CURRENCY_SYMBOLS) {
        setCurrencyState(saved);
      }
    }

    let cancelled = false;
    fetch("/api/currency/rates")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            rates?: Record<DisplayCurrency, number>;
            fetchedAt?: string;
            source?: string;
            isStale?: boolean;
          } | null,
        ) => {
          if (cancelled || !data?.rates) return;
          setRates({ ...OFFLINE_FALLBACK_RATES, ...data.rates });
          setFetchedAt(data.fetchedAt ?? null);
          setSource(data.source ?? "open.er-api.com");
          setIsStale(Boolean(data.isStale));
        },
      )
      .catch(() => {
        if (!cancelled) {
          setSource("offline-reference-fallback");
          setIsStale(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      rates,
      fetchedAt,
      source,
      isStale,
      setCurrency: (next) => {
        setCurrencyState(next);
        if (typeof window !== "undefined") {
          window.localStorage.setItem("sapargo_currency", next);
        }
      },
      formatPrice: (amountUsd) => formatConvertedPrice(amountUsd, currency, rates),
    }),
    [currency, rates, fetchedAt, source, isStale],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "USD",
      rates: OFFLINE_FALLBACK_RATES,
      fetchedAt: null,
      source: "offline-reference-fallback",
      isStale: true,
      setCurrency: () => undefined,
      formatPrice: (usd) => formatConvertedPrice(usd, "USD", OFFLINE_FALLBACK_RATES),
    };
  }
  return ctx;
}

export function CurrencySwitcher() {
  const { currency, setCurrency, fetchedAt, isStale, source } = useCurrency();
  const titleText =
    currency === "USD"
      ? "Settlement currency: USD"
      : isStale
        ? `Estimated offline rate (${source}) — final settlement in USD/KGS`
        : `Live display rate from ${source} (${fetchedAt ? fetchedAt.slice(0, 10) : ""}) — final settlement in USD/KGS`;

  return (
    <select
      aria-label="Display currency"
      title={titleText}
      value={currency}
      onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
      className={`h-8 rounded-full border px-2.5 text-[11px] font-bold text-slate-100 outline-none transition hover:bg-white/15 focus:border-brand-accent ${
        isStale && currency !== "USD"
          ? "border-amber-400/40 bg-amber-500/15"
          : "border-white/15 bg-white/[0.07]"
      }`}
    >
      {SUPPORTED_DISPLAY_CURRENCIES.map((code) => (
        <option key={code} value={code} className="bg-[#0a1526] text-white">
          {code}
        </option>
      ))}
    </select>
  );
}
