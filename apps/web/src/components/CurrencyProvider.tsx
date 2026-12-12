"use client";

import { DEFAULT_USD_TO_KGS_RATE } from "@sapargo/shared";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type DisplayCurrency = "USD" | "KGS" | "EUR" | "TRY" | "RUB" | "KZT";

export interface CurrencyConfig {
  code: DisplayCurrency;
  symbol: string;
  rateFromUsd: number;
  decimals: number;
}

/**
 * Reference display rates relative to 1 USD.
 * Clearly labeled as display estimates; final settlement currency is confirmed at checkout.
 */
export const DISPLAY_CURRENCIES: Record<DisplayCurrency, CurrencyConfig> = {
  USD: { code: "USD", symbol: "$", rateFromUsd: 1, decimals: 0 },
  KGS: { code: "KGS", symbol: "сом", rateFromUsd: DEFAULT_USD_TO_KGS_RATE, decimals: 0 },
  EUR: { code: "EUR", symbol: "€", rateFromUsd: 0.92, decimals: 0 },
  TRY: { code: "TRY", symbol: "₺", rateFromUsd: 35.5, decimals: 0 },
  RUB: { code: "RUB", symbol: "₽", rateFromUsd: 96, decimals: 0 },
  KZT: { code: "KZT", symbol: "₸", rateFromUsd: 510, decimals: 0 },
};

export const SUPPORTED_DISPLAY_CURRENCIES: DisplayCurrency[] = [
  "USD",
  "KGS",
  "EUR",
  "TRY",
  "RUB",
  "KZT",
];

export function formatConvertedPrice(amountUsd: number, currency: DisplayCurrency): string {
  const cfg = DISPLAY_CURRENCIES[currency] ?? DISPLAY_CURRENCIES.USD;
  const converted = Math.round(amountUsd * cfg.rateFromUsd);
  const formatted = converted.toLocaleString("en-US");
  if (cfg.code === "KGS") return `${formatted} ${cfg.symbol}`;
  return `${cfg.symbol}${formatted}`;
}

interface CurrencyContextValue {
  currency: DisplayCurrency;
  setCurrency: (next: DisplayCurrency) => void;
  formatPrice: (amountUsd: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({ children }: { children: React.ReactNode }) {
  const [currency, setCurrencyState] = useState<DisplayCurrency>("USD");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const saved = window.localStorage.getItem("sapargo_currency") as DisplayCurrency | null;
    if (saved && saved in DISPLAY_CURRENCIES) {
      setCurrencyState(saved);
    }
  }, []);

  const value = useMemo<CurrencyContextValue>(
    () => ({
      currency,
      setCurrency: (next) => {
        setCurrencyState(next);
        if (typeof window !== "undefined") {
          window.localStorage.setItem("sapargo_currency", next);
        }
      },
      formatPrice: (amountUsd) => formatConvertedPrice(amountUsd, currency),
    }),
    [currency],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): CurrencyContextValue {
  const ctx = useContext(CurrencyContext);
  if (!ctx) {
    return {
      currency: "USD",
      setCurrency: () => undefined,
      formatPrice: (usd) => formatConvertedPrice(usd, "USD"),
    };
  }
  return ctx;
}

export function CurrencySwitcher() {
  const { currency, setCurrency } = useCurrency();
  return (
    <select
      aria-label="Display currency"
      value={currency}
      onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
      className="h-8 rounded-full border border-white/15 bg-white/[0.07] px-2.5 text-[11px] font-bold text-slate-100 outline-none transition hover:bg-white/15 focus:border-brand-accent"
    >
      {SUPPORTED_DISPLAY_CURRENCIES.map((code) => (
        <option key={code} value={code} className="bg-[#0a1526] text-white">
          {code}
        </option>
      ))}
    </select>
  );
}
