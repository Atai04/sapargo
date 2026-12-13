"use client";

import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  RefreshCw,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWebSupabaseClient } from "@/lib/supabase";

interface AdminTourCompany {
  id: string;
  company_name: string;
  contact_name: string;
  phone_whatsapp: string;
  instagram_handle: string | null;
  telegram_chat_id: string | null;
  city: string;
  commission_rate: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface AdminTourBooking {
  id: string;
  booking_ref: string;
  company_id: string;
  traveler_name: string;
  traveler_phone: string;
  people_count: number;
  price_per_person_usd: number;
  total_usd: number;
  commission_rate: number;
  commission_usd: number;
  company_payout_usd: number;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  commission_paid: boolean;
  created_at: string;
}

export function AdminTourMarketplaceTab() {
  const [checks, edit] = useState<
    Record<string, { contact: boolean; docs: boolean; reason: string }>
  >({});
  const [notice, say] = useState("");
  const [reviews, setReviews] = useState<
    {
      company_id: string;
      decision: string;
      reason: string;
      reviewed_at: string;
    }[]
  >([]);
  const blank = { contact: false, docs: false, reason: "" };
  const [companies, setCompanies] = useState<AdminTourCompany[]>([]);
  const [bookings, setBookings] = useState<AdminTourBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [compRes, bookRes, history] = await Promise.all([
        supabase
          .from("tour_companies" as never)
          .select("*")
          .order("created_at", { ascending: false }),
        supabase
          .from("tour_bookings" as never)
          .select("*")
          .order("created_at", { ascending: false }),
        (supabase as SupabaseClient)
          .from("company_reviews")
          .select("company_id,decision,reason,reviewed_at")
          .order("reviewed_at", { ascending: false }),
      ]);
      if (history.error || compRes.error || bookRes.error)
        say("Bazı bilgiler alınamadı. Yeniden deneyin.");
      setReviews(history.data ?? []);
      setCompanies((compRes.data as unknown as AdminTourCompany[]) ?? []);
      setBookings((bookRes.data as unknown as AdminTourBooking[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function updateCompanyStatus(
    id: string,
    status: "approved" | "rejected",
  ) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setBusyId(id);
    try {
      const state = checks[id] ?? blank;
      const { error } = await (supabase as SupabaseClient).rpc(
        "review_business",
        {
          p_id: id,
          p_decision: status,
          p_contact: state.contact,
          p_docs: state.docs,
          p_reason: state.reason,
        },
      );
      if (error) {
        say("Karar kaydedilemedi. Bilgileri yenileyip tekrar deneyin.");
        return;
      }
      edit((prev) => ({ ...prev, [id]: blank }));
      say("Karar kaydedildi.");
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  async function toggleCommissionPaid(booking: AdminTourBooking) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setBusyId(booking.id);
    try {
      await supabase
        .from("tour_bookings" as never)
        .update({ commission_paid: !booking.commission_paid } as never)
        .eq("id", booking.id);
      await loadData();
    } finally {
      setBusyId(null);
    }
  }

  const companyNameById = new Map(companies.map((c) => [c.id, c.company_name]));
  const totalPeople = bookings.reduce(
    (s, b) => s + Number(b.people_count || 0),
    0,
  );
  const totalCommissionUsd = bookings.reduce(
    (s, b) => s + Number(b.commission_usd || 0),
    0,
  );
  const unpaidCommissionUsd = bookings
    .filter((b) => !b.commission_paid && b.status !== "cancelled")
    .reduce((s, b) => s + Number(b.commission_usd || 0), 0);

  return (
    <div className="space-y-6">
      <p role="status">{notice}</p>
      {/* KPI Summary */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="text-xs text-slate-400">Onaylı Tur Şirketi</div>
          <div className="mt-1 text-2xl font-black text-white">
            {companies.filter((c) => c.status === "approved").length}
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <Users className="h-3.5 w-3.5 text-sky-300" /> Anlaşılan Toplam Kişi
          </div>
          <div className="mt-1 text-2xl font-black text-sky-200">
            {totalPeople}
          </div>
        </div>
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-1 text-xs text-emerald-200">
            <Wallet className="h-3.5 w-3.5" /> Toplam Komisyonun
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-300">
            ${Math.round(totalCommissionUsd * 100) / 100}
          </div>
        </div>
        <div className="rounded-2xl border border-orange-400/25 bg-orange-500/10 p-4">
          <div className="text-xs text-orange-200">
            Tahsil Edilecek Komisyon
          </div>
          <div className="mt-1 text-2xl font-black text-orange-300">
            ${Math.round(unpaidCommissionUsd * 100) / 100}
          </div>
        </div>
      </div>

      {/* Section 1: Tour Companies (Approve / Reject) */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 text-base font-black text-white">
            <Building2 className="h-4 w-4 text-orange-300" />
            İşletme Başvuruları &amp; Hesapları ({companies.length})
          </h2>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
            />
            Yenile
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {companies.length === 0 ? (
            <p className="text-xs text-slate-400">
              Henüz kayıtlı tur şirketi yok.
            </p>
          ) : (
            companies.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a1526] p-4 xl:flex-row xl:items-center"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-white">
                      {c.company_name}
                    </span>
                    {c.status === "approved" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-2 py-0.5 text-[11px] font-bold text-emerald-200">
                        <BadgeCheck className="h-3 w-3" /> Onaylı (%
                        {Number(c.commission_rate)})
                      </span>
                    )}
                    {c.status === "pending" && (
                      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-200">
                        Onay Bekliyor
                      </span>
                    )}
                    {c.status === "rejected" && (
                      <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[11px] font-bold text-rose-200">
                        Reddedildi
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {c.contact_name} · {c.phone_whatsapp} · {c.city}
                    {c.instagram_handle ? ` · ${c.instagram_handle}` : ""}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="grid min-w-0 gap-2 text-xs">
                    {(["contact", "docs"] as const).map((k) => (
                      <label key={k}>
                        <input
                          type="checkbox"
                          checked={checks[c.id]?.[k] ?? false}
                          onChange={(e) =>
                            edit({
                              ...checks,
                              [c.id]: {
                                ...(checks[c.id] ?? blank),
                                [k]: e.target.checked,
                              },
                            })
                          }
                        />{" "}
                        {k === "contact"
                          ? "İletişim doğrulandı"
                          : "İşletme belgesi incelendi"}
                      </label>
                    ))}
                    <input
                      className="min-w-0 rounded-lg bg-slate-800 p-2"
                      placeholder="Karar gerekçesi"
                      aria-label="Karar gerekçesi"
                      maxLength={240}
                      value={checks[c.id]?.reason ?? ""}
                      onChange={(e) =>
                        edit({
                          ...checks,
                          [c.id]: {
                            ...(checks[c.id] ?? blank),
                            reason: e.target.value,
                          },
                        })
                      }
                    />
                    <details>
                      <summary>Karar geçmişi</summary>
                      {reviews
                        .filter((r) => r.company_id === c.id)
                        .map((r) => (
                          <p key={r.reviewed_at}>
                            {new Date(r.reviewed_at).toLocaleDateString(
                              "tr-TR",
                            )}{" "}
                            · {r.decision === "approved" ? "Onay" : "Ret"} ·{" "}
                            {r.reason}
                          </p>
                        ))}
                    </details>
                  </div>
                  {c.status !== "approved" && (
                    <button
                      type="button"
                      disabled={
                        busyId === c.id ||
                        (checks[c.id]?.reason.trim().length ?? 0) < 4 ||
                        !checks[c.id]?.contact ||
                        !checks[c.id]?.docs
                      }
                      onClick={() => void updateCompanyStatus(c.id, "approved")}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-black text-slate-950 hover:bg-emerald-400 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Onayla
                    </button>
                  )}
                  {c.status !== "rejected" && (
                    <button
                      type="button"
                      disabled={
                        busyId === c.id ||
                        (checks[c.id]?.reason.trim().length ?? 0) < 4
                      }
                      onClick={() => {
                        if (
                          window.confirm(
                            "İşletme reddedilsin ve rehber/araç ilanları yayından kaldırılsın mı?",
                          )
                        )
                          void updateCompanyStatus(c.id, "rejected");
                      }}
                      className="inline-flex items-center gap-1 rounded-xl border border-rose-400/40 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200 hover:bg-rose-500/25 disabled:opacity-50"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reddet
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Section 2: Live Commission Ledger */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <h2 className="flex items-center gap-2 text-base font-black text-white">
          <Wallet className="h-4 w-4 text-emerald-300" />
          Tur Anlaşmaları &amp; Komisyon Takibi ({bookings.length})
        </h2>

        <div className="mt-4 space-y-2.5">
          {bookings.length === 0 ? (
            <p className="text-xs text-slate-400">
              Henüz tur rezervasyonu yok.
            </p>
          ) : (
            bookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-[#0a1526] p-4 sm:flex-row sm:items-center"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-black text-orange-200">
                      {b.booking_ref}
                    </span>
                    <span className="text-sm font-black text-white">
                      {companyNameById.get(b.company_id) ?? "Şirket"}
                    </span>
                    <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-xs font-extrabold text-sky-200">
                      {b.people_count} kişi
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-300">
                    Turist: <b>{b.traveler_name}</b> ({b.traveler_phone}) ·
                    Toplam: <b>${Number(b.total_usd)}</b> ·{" "}
                    <span className="font-black text-emerald-300">
                      Komisyon (%{Number(b.commission_rate)}): $
                      {Number(b.commission_usd)}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={busyId === b.id}
                  onClick={() => void toggleCommissionPaid(b)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-black transition ${
                    b.commission_paid
                      ? "border border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                      : "bg-brand-accent text-white hover:bg-brand-accent-dark"
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {b.commission_paid
                    ? "Komisyon Alındı ✅"
                    : "Komisyon Tahsil Et"}
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
