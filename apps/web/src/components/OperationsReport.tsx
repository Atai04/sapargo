"use client";
import { useState, useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWebSupabaseClient } from "@/lib/supabase";
type Month = {
  month: string;
  requests: number;
  paid: number;
  gross: number;
  fees: number;
  cents: number;
  refunded: number;
};
type Report = {
  months: Month[];
  pending: number;
  refunds: number;
  listings: number;
};
const fmt = (n: number) =>
  n.toLocaleString("tr-TR", { maximumFractionDigits: 2 });
export function OperationsReport() {
  const [report, setReport] = useState<Report>();
  const [error, fail] = useState(false);
  const [period, setPeriod] = useState(6);
  const [revision, reload] = useState(0);
  const [metric, select] = useState<"gross" | "fees">("gross");
  useEffect(() => {
    let live = true;
    const db = getWebSupabaseClient() as SupabaseClient | null;
    if (!db) {
      fail(true);
      return;
    }
    db.rpc("operations_report").then(({ data, error }) => {
      if (live) {
        fail(!!error);
        setReport(error ? undefined : data);
      }
    });
    return () => {
      live = false;
    };
  }, [revision]);
  const months = report?.months.slice(-period) ?? [];
  const sum = (key: Exclude<keyof Month, "month">) =>
    months.reduce((n, m) => n + Number(m[key]), 0);
  const peak = Math.max(1, ...months.map((m) => m[metric]));
  return (
    <section className="space-y-5 rounded-3xl border border-teal-300/20 bg-gradient-to-br from-teal-950/50 to-slate-950 p-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-teal-300">
            Rehberler ve araç kiralama
          </p>
          <h2 className="text-xl font-bold">Rezervasyon ve gelir</h2>
        </div>
        <div className="flex gap-2">
          <select
            aria-label="Dönem"
            className="rounded-xl bg-slate-800 p-2"
            value={period}
            onChange={(e) => setPeriod(Number(e.target.value))}
          >
            {[3, 6, 12].map((n) => (
              <option key={n} value={n}>
                Son {n} ay
              </option>
            ))}
          </select>
          <button
            className="p-2 text-teal-200"
            onClick={() => reload((n) => n + 1)}
          >
            Yenile
          </button>
        </div>
      </div>
      {error ? (
        <p role="alert">Rapor alınamadı. Lütfen tekrar deneyin.</p>
      ) : !report ? (
        <p>Yükleniyor…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              ["Tahsil edilen", fmt(sum("cents") / 100) + " USD"],
              ["Komisyon", fmt(sum("fees")) + " KGS"],
              ["İade edilen", fmt(sum("refunded") / 100) + " USD"],
              ["Ödenen / talep", sum("paid") + " / " + sum("requests")],
            ].map(([k, v]) => (
              <div key={k} className="rounded-2xl bg-white/5 p-4">
                <p className="text-xs text-slate-300">{k}</p>
                <strong className="text-xl">{v}</strong>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            {(["gross", "fees"] as const).map((k) => (
              <button
                key={k}
                aria-pressed={metric === k}
                className={
                  "rounded-full px-4 py-2 text-sm " +
                  (metric === k ? "bg-teal-300 text-slate-950" : "bg-slate-800")
                }
                onClick={() => select(k)}
              >
                {k === "gross" ? "Ödenen rezervasyonlar" : "Komisyon"} · KGS
              </button>
            ))}
          </div>
          <figure className="space-y-2">
            {months.map((m) => (
              <div
                key={m.month}
                className="flex items-center gap-3 text-xs tabular-nums"
              >
                <span>{m.month}</span>
                <div className="h-3 flex-1 rounded-full bg-white/10">
                  <div
                    style={{ width: (100 * m[metric]) / peak + "%" }}
                    className="h-full rounded-full bg-teal-300"
                  />
                </div>
                <span>{fmt(m[metric])}</span>
              </div>
            ))}
            <figcaption className="pt-2 text-xs text-slate-300">
              Bişkek saatine göre talep ayı. Tahsilat ve komisyon yalnızca
              ödenmiş aktif rezervasyonları içerir.
            </figcaption>
          </figure>
          <div className="flex flex-wrap gap-4 border-t border-white/10 pt-4 text-sm">
            <a href="/admin?tab=companies" className="text-teal-200 underline">
              {report.pending} işletme incelemede
            </a>
            <span>{report.listings} yayında</span>
            <span>{report.refunds} bekleyen iade</span>
          </div>
        </>
      )}
    </section>
  );
}
