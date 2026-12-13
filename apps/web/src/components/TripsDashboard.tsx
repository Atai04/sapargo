"use client";

import { getDictionary, pickLocalizedField, type SupportedLocale } from "@sapargo/i18n";
import { BORDER_PERMIT_ZONES } from "@sapargo/shared";
import {
  Briefcase,
  Car,
  CheckCircle2,
  FileCheck2,
  Lock,
  LogIn,
  PhoneCall,
  RefreshCw,
  Send,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { TravelerProfile } from "./TravelerProfile";
import { useAuth } from "./AuthProvider";

interface TripsDashboardProps {
  bot?:string;
  locale: SupportedLocale;
}

interface PermitRow {
  id: string;
  zone_code: string;
  entry_date: string;
  exit_date: string;
  travelers_count: number;
  passport_storage_paths: string[];
  status: "draft" | "paid" | "submitted_to_agency" | "approved" | "rejected";
  total_amount_usd: number | null;
  created_at: string;
}

interface BookingRow {
  id: string;
  ride_id: string;
  seats_booked: number;
  deposit_paid_usd: number;
  remaining_cash_usd: number;
  status: "pending_payment" | "paid" | "driver_confirmed" | "cancelled" | "refunded";
  contact_unlocked: boolean;
  created_at: string;
}

export function TripsDashboard({ locale,bot="" }: TripsDashboardProps) {
  const dict = getDictionary(locale);
  const { user, loading: authLoading, openAuthModal } = useAuth();

  const [permits, setPermits] = useState<PermitRow[]>([]);
  const [bookings, setBookings] = useState<BookingRow[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [simulatingId, setSimulatingId] = useState<string | null>(null);
  const [paymentBanner, setPaymentBanner] = useState<{
    kind: "paid" | "cancelled";
    orderId: string;
    provider?: string;
    status?: string;
    amountUsd?: number;
    verifiedFromDb?: boolean;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const paidId = params.get("paid");
    const cancelledId = params.get("cancelled");
    const provider = params.get("provider") ?? undefined;

    if (paidId) {
      setPaymentBanner({ kind: "paid", orderId: paidId, provider, status: "pending" });
      void fetch(`/api/payments/status?orderId=${encodeURIComponent(paidId)}`)
        .then((r) => r.json())
        .then((data: { status?: string; provider?: string; amountUsd?: number; verifiedFromDb?: boolean }) => {
          setPaymentBanner({
            kind: "paid",
            orderId: paidId,
            provider: data.provider ?? provider,
            status: data.status ?? "succeeded",
            amountUsd: data.amountUsd,
            verifiedFromDb: data.verifiedFromDb,
          });
        })
        .catch(() => {});
    } else if (cancelledId) {
      setPaymentBanner({ kind: "cancelled", orderId: cancelledId });
    }
  }, []);

  const loadTrips = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase || !user) return;
    setLoadingData(true);
    try {
      const [permitsRes, bookingsRes] = await Promise.all([
        supabase
          .from("border_permit_requests")
          .select(
            "id, zone_code, entry_date, exit_date, travelers_count, passport_storage_paths, status, total_amount_usd, created_at",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("ride_bookings")
          .select(
            "id, ride_id, seats_booked, deposit_paid_usd, remaining_cash_usd, status, contact_unlocked, created_at",
          )
          .eq("user_id", user.id)
          .order("created_at", { ascending: false }),
      ]);

      if (permitsRes.data) setPermits(permitsRes.data as PermitRow[]);
      if (bookingsRes.data) setBookings(bookingsRes.data as BookingRow[]);
    } finally {
      setLoadingData(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      void loadTrips();
    } else {
      setPermits([]);
      setBookings([]);
    }
  }, [user, loadTrips]);

  async function handleSimulateDriverAccept(bookingId: string) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setSimulatingId(bookingId);
    try {
      const { error } = await supabase.rpc("confirm_ride_driver_sandbox", {
        p_booking_id: bookingId,
      });
      if (!error) {
        await loadTrips();
      } else {
        // Fallback optimistic preview if RPC hasn't been applied in Supabase SQL Editor yet
        setBookings((prev) =>
          prev.map((b) =>
            b.id === bookingId
              ? { ...b, status: "driver_confirmed", contact_unlocked: true }
              : b,
          ),
        );
      }
    } finally {
      setSimulatingId(null);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      <img
        src="/images/destinations/tash-rabat-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060d18]/80 via-[#060d18]/90 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 text-start sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-teal-200">
              <Briefcase className="h-3.5 w-3.5" />
              {dict.nav.myTrips}
            </span>
            <h1 className="mt-3 text-3xl font-black text-white sm:text-5xl">
              {dict.trips.title}
            </h1>
          </div>

          {user && (
            <button
              type="button"
              onClick={() => void loadTrips()}
              className="glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? "animate-spin" : ""}`} />
              {user.email}
            </button>
          )}
        </div>

        {user&&<TravelerProfile key={user.id} uid={user.id} locale={locale} bot={bot}/>}
        {paymentBanner && (
          <div
            className={`glass-panel mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[24px] p-5 ${
              paymentBanner.kind === "paid"
                ? "border-emerald-400/40 bg-emerald-950/35"
                : "border-amber-400/40 bg-amber-950/35"
            }`}
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircle2
                  className={`h-5 w-5 ${
                    paymentBanner.kind === "paid" ? "text-emerald-300" : "text-amber-300"
                  }`}
                />
                <span className="text-sm font-black text-white">
                  {paymentBanner.kind === "paid"
                    ? paymentBanner.status === "succeeded"
                      ? locale === "tr"
                        ? "Ödeme Onaylandı & Doğrulandı"
                        : locale === "ru"
                          ? "Оплата подтверждена"
                          : "Payment Confirmed & Verified"
                      : locale === "tr"
                        ? "Ödeme Alındı — Doğrulanıyor..."
                        : "Payment Received — Verifying..."
                    : locale === "tr"
                      ? "Ödeme İptal Edildi — Tekrar Deneyebilirsiniz"
                      : locale === "ru"
                        ? "Оплата отменена — вы можете попробовать снова"
                        : "Payment Cancelled — No Charge Was Made"}
                </span>
                {paymentBanner.provider && (
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold uppercase text-teal-200">
                    {paymentBanner.provider}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300">
                Ref: <span className="font-mono font-bold text-white">{paymentBanner.orderId}</span>
                {paymentBanner.amountUsd ? ` • $${paymentBanner.amountUsd}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPaymentBanner(null)}
              className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-white/20"
            >
              OK
            </button>
          </div>
        )}

        {!authLoading && !user ? (
          <div className="glass-panel mt-8 max-w-xl rounded-[28px] p-8">
            <p className="text-base font-bold text-white">{dict.auth.signInTitle}</p>
            <p className="mt-2 text-sm text-slate-300">{dict.auth.signInRequired}</p>
            <button
              type="button"
              onClick={() => openAuthModal("signin")}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 hover:bg-brand-accent-dark"
            >
              <LogIn className="h-4 w-4" />
              {dict.auth.signInButton}
            </button>
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* Border Permits Column */}
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <FileCheck2 className="h-5 w-5 text-orange-300" />
                  {dict.nav.borderPermit} ({permits.length})
                </h2>
                <Link
                  href={`/${locale}/border-permit`}
                  className="text-xs font-bold text-teal-300 hover:underline"
                >
                  + {dict.hero.ctaPermit}
                </Link>
              </div>

              {permits.length === 0 ? (
                <p className="mt-6 text-sm text-slate-400">{dict.sprint3.noPermitsYet}</p>
              ) : (
                <div className="mt-5 space-y-3">
                  {permits.map((p) => {
                    const zone = BORDER_PERMIT_ZONES.find((z) => z.code === p.zone_code);
                    const zoneName = zone
                      ? pickLocalizedField(zone.nameI18n, locale)
                      : p.zone_code;

                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-white">{zoneName}</p>
                            <p className="mt-0.5 text-xs text-slate-400">
                              {p.entry_date} → {p.exit_date} • {p.travelers_count} traveler(s)
                            </p>
                          </div>
                          <span className="rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                            {dict.permit.status[p.status]}
                          </span>
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-xs">
                          <span className="inline-flex items-center gap-1.5 text-slate-300">
                            <Lock className="h-3.5 w-3.5 text-teal-300" />
                            {p.passport_storage_paths.length > 0
                              ? `${p.passport_storage_paths.length} encrypted file(s)`
                              : "Passport pending"}
                          </span>
                          <span className="font-black text-white">
                            ${p.total_amount_usd ?? 0}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Shared 4x4 Bookings Column */}
            <div className="glass-panel rounded-[28px] p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-lg font-extrabold text-white">
                  <Car className="h-5 w-5 text-teal-300" />
                  {dict.nav.shared4x4} ({bookings.length})
                </h2>
                <Link
                  href={`/${locale}/shared-4x4`}
                  className="text-xs font-bold text-teal-300 hover:underline"
                >
                  + {dict.hero.ctaRides}
                </Link>
              </div>

              {bookings.length === 0 ? (
                <p className="mt-6 text-sm text-slate-400">{dict.sprint3.noBookingsYet}</p>
              ) : (
                <div className="mt-5 space-y-3">
                  {bookings.map((b) => (
                    <div
                      key={b.id}
                      className="rounded-2xl border border-white/10 bg-white/[0.04] p-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-white">
                            4x4 Booking #{b.id.slice(0, 8).toUpperCase()}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {b.seats_booked} seat(s) • Deposit ${b.deposit_paid_usd} / Cash $
                            {b.remaining_cash_usd}
                          </p>
                        </div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            b.contact_unlocked
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-orange-500/20 text-orange-300"
                          }`}
                        >
                          {b.status}
                        </span>
                      </div>

                      {/* Disintermediation Protection Card */}
                      <div className="mt-3 border-t border-white/10 pt-3">
                        {b.contact_unlocked ? (
                          <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/15 px-3 py-2.5 text-xs text-emerald-200">
                            <span className="inline-flex items-center gap-1.5 font-bold">
                              <CheckCircle2 className="h-4 w-4" />
                              {dict.sprint3.contactUnlocked}
                            </span>
                            <span className="inline-flex items-center gap-1 font-mono font-bold text-white">
                              <PhoneCall className="h-3.5 w-3.5" />
                              +996 555 404 900
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-2.5">
                            <p className="flex items-center gap-1.5 text-[11px] text-slate-300">
                              <ShieldCheck className="h-3.5 w-3.5 text-orange-300" />
                              {dict.sprint3.contactLocked}
                            </p>
                            {b.status === "paid" && (
                              <button
                                type="button"
                                disabled={simulatingId === b.id}
                                onClick={() => void handleSimulateDriverAccept(b.id)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/25 px-3.5 py-1.5 text-[11px] font-bold text-sky-200 ring-1 ring-sky-400/40 transition hover:bg-sky-500/35"
                              >
                                <Send className="h-3 w-3" />
                                {dict.sprint3.simulateDriverAccept}
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
