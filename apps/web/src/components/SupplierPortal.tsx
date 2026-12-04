"use client";

import { getDictionary, pickLocalizedField, type SupportedLocale } from "@sapargo/i18n";
import {
  SAMPLE_SUPPLIER_BOOKINGS,
  calculateSupplierPayoutSummary,
  type CalendarDayStatus,
  type SupplierBookingRequest,
  type SupplierRole,
} from "@sapargo/shared";
import {
  CalendarDays,
  Car,
  CheckCircle2,
  Send,
  Tent,
  Wallet,
  XCircle,
} from "lucide-react";
import { useMemo, useState } from "react";

const CALENDAR_SLOTS = Array.from({ length: 14 }, (_, idx) => ({
  dayIndex: idx + 1,
  label: `Jul ${14 + idx}`,
}));

const INITIAL_CALENDAR: Record<number, CalendarDayStatus> = {
  1: "available",
  2: "booked",
  3: "booked",
  4: "available",
  5: "available",
  6: "booked",
  7: "booked",
  8: "available",
  9: "unavailable",
  10: "available",
  11: "available",
  12: "booked",
  13: "available",
  14: "available",
};

function nextDayStatus(current: CalendarDayStatus): CalendarDayStatus {
  if (current === "available") return "booked";
  if (current === "booked") return "unavailable";
  return "available";
}

export function SupplierPortal({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);
  const p = dict.partnerPage;

  const [role, setRole] = useState<SupplierRole>("driver_4x4");
  const [bookings, setBookings] = useState<SupplierBookingRequest[]>([
    ...SAMPLE_SUPPLIER_BOOKINGS,
  ]);
  const [calendar, setCalendar] = useState<Record<number, CalendarDayStatus>>(INITIAL_CALENDAR);

  // Onboarding Form State
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [assetName, setAssetName] = useState("");
  const [region, setRegion] = useState("");
  const [applying, setApplying] = useState(false);
  const [applied, setApplied] = useState(false);

  const visibleBookings = useMemo(
    () => bookings.filter((b) => b.role === role),
    [bookings, role],
  );
  const payout = useMemo(
    () => calculateSupplierPayoutSummary(visibleBookings),
    [visibleBookings],
  );

  function updateBookingStatus(id: string, status: "confirmed" | "declined") {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  }

  function toggleCalendarDay(dayIndex: number) {
    setCalendar((prev) => ({
      ...prev,
      [dayIndex]: nextDayStatus(prev[dayIndex] ?? "available"),
    }));
  }

  async function handlePartnerApply(e: React.FormEvent) {
    e.preventDefault();
    if (!fullName.trim() || !phone.trim()) return;
    setApplying(true);
    try {
      await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: `partner-${Date.now()}`,
          orderNumber: `PARTNER`,
          routeLabel: `[New ${role === "driver_4x4" ? "4x4 Driver" : "Yurt Host"}] ${fullName.trim()} | ${phone.trim()} | ${assetName.trim() || "N/A"} (${region.trim() || "KG"})`,
          departureDate: "Onboarding",
          seatsBooked: 1,
          driverPayoutKgs: 0,
        }),
      });
      setApplied(true);
    } finally {
      setApplying(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060d18] text-white">
      {/* Header */}
      <section className="border-b border-white/10 bg-gradient-to-b from-[#0d2036] to-[#060d18]">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
          <span className="inline-flex items-center gap-2 rounded-full border border-orange-400/30 bg-orange-500/15 px-3.5 py-1 text-xs font-bold text-orange-200">
            {p.badge}
          </span>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white sm:text-4xl">
            {p.title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
            {p.subtitle}
          </p>

          {/* Role Toggle (Mobile-First Large Touch Targets) */}
          <div className="mt-6 grid max-w-md grid-cols-2 gap-2 rounded-2xl border border-white/10 bg-white/5 p-1.5">
            <button
              type="button"
              onClick={() => setRole("driver_4x4")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition sm:text-sm ${
                role === "driver_4x4"
                  ? "bg-[#E36414] text-white shadow"
                  : "text-slate-300 hover:bg-white/5"
              }`}
            >
              <Car className="h-4 w-4" />
              {p.roleDriver}
            </button>
            <button
              type="button"
              onClick={() => setRole("yurt_host")}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-black transition sm:text-sm ${
                role === "yurt_host"
                  ? "bg-[#E36414] text-white shadow"
                  : "text-slate-300 hover:bg-white/5"
              }`}
            >
              <Tent className="h-4 w-4" />
              {p.roleHost}
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6">
        {/* Earnings & Payout KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-5">
            <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
              <Wallet className="h-4 w-4" />
              {p.netPayoutLabel}
            </div>
            <div className="mt-2 text-3xl font-black text-white">
              {payout.netPayoutKgs.toLocaleString()} KGS
            </div>
            <div className="mt-1 text-xs text-emerald-200/80">
              ${payout.netPayoutUsd} USD (MBank / ELQR)
            </div>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0c1829] p-5">
            <div className="text-xs font-bold text-slate-400">{p.confirmedOrders}</div>
            <div className="mt-2 text-3xl font-black text-white">{payout.confirmedCount}</div>
            <div className="mt-1 text-xs text-slate-400">Gross: ${payout.grossUsd} USD</div>
          </div>

          <div className="rounded-2xl border border-amber-500/25 bg-[#0c1829] p-5">
            <div className="text-xs font-bold text-amber-300">{p.pendingOrders}</div>
            <div className="mt-2 text-3xl font-black text-white">{payout.pendingCount}</div>
            <div className="mt-1 text-xs text-slate-400">Telegram Bot: @sapargokg_bot</div>
          </div>
        </div>

        {/* Incoming Orders List */}
        <section className="space-y-4">
          {visibleBookings.map((booking) => (
            <div
              key={booking.id}
              className="rounded-3xl border border-white/10 bg-[#0c1829] p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-black text-teal-300">
                      #{booking.id}
                    </span>
                    <span className="text-xs font-bold text-slate-300">
                      {booking.dateRange} • {booking.guests} pax • {booking.travelerName} (
                      {booking.travelerLang})
                    </span>
                  </div>
                  <h2 className="mt-2 text-lg font-black text-white">
                    {pickLocalizedField(booking.titleI18n, locale)}
                  </h2>
                  <p className="mt-1 text-xs text-slate-300">
                    {pickLocalizedField(booking.pickupOrNotesI18n, locale)}
                  </p>
                </div>

                <div className="text-end">
                  <div className="text-2xl font-black text-white">${booking.grossUsd}</div>
                  <span
                    className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black ${
                      booking.status === "confirmed"
                        ? "bg-emerald-500/20 text-emerald-300"
                        : booking.status === "declined"
                          ? "bg-rose-500/20 text-rose-300"
                          : "bg-amber-500/20 text-amber-300"
                    }`}
                  >
                    {booking.status === "confirmed"
                      ? p.statusConfirmed
                      : booking.status === "declined"
                        ? p.statusDeclined
                        : p.statusPending}
                  </span>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-white/10 pt-4">
                <button
                  type="button"
                  onClick={() => updateBookingStatus(booking.id, "confirmed")}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-black transition sm:flex-none ${
                    booking.status === "confirmed"
                      ? "bg-emerald-600 text-white"
                      : "bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/35"
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {p.confirmBtn}
                </button>
                <button
                  type="button"
                  onClick={() => updateBookingStatus(booking.id, "declined")}
                  className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-black transition sm:flex-none ${
                    booking.status === "declined"
                      ? "bg-rose-600 text-white"
                      : "bg-rose-500/15 text-rose-200 hover:bg-rose-500/30"
                  }`}
                >
                  <XCircle className="h-4 w-4" />
                  {p.declineBtn}
                </button>
              </div>
            </div>
          ))}
        </section>

        {/* 14-Day Interactive Availability Calendar */}
        <section className="rounded-3xl border border-white/10 bg-[#0c1829] p-5 sm:p-6">
          <div className="flex items-center gap-2 text-base font-black text-white">
            <CalendarDays className="h-5 w-5 text-teal-400" />
            {p.calendarTitle}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-7">
            {CALENDAR_SLOTS.map((slot) => {
              const st = calendar[slot.dayIndex] ?? "available";
              return (
                <button
                  key={slot.dayIndex}
                  type="button"
                  onClick={() => toggleCalendarDay(slot.dayIndex)}
                  className={`rounded-2xl border p-3 text-center transition ${
                    st === "available"
                      ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                      : st === "booked"
                        ? "border-orange-400/40 bg-orange-500/20 text-orange-200"
                        : "border-white/10 bg-white/5 text-slate-400"
                  }`}
                >
                  <div className="text-xs font-black text-white">{slot.label}</div>
                  <div className="mt-1 text-[10px] font-bold uppercase">
                    {st === "available"
                      ? p.calAvailable
                      : st === "booked"
                        ? p.calBooked
                        : p.calUnavailable}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Partner Onboarding Application -> Live Telegram Lead */}
        <section className="rounded-3xl border border-teal-400/25 bg-gradient-to-br from-[#0e2238] to-[#0a1626] p-6 sm:p-8">
          <h2 className="text-xl font-black text-white">{p.applyTitle}</h2>
          <p className="mt-2 text-sm text-slate-300">{p.applySubtitle}</p>

          {applied ? (
            <div className="mt-5 flex items-center gap-2 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 p-4 text-sm font-bold text-emerald-200">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              {p.applySuccess}
            </div>
          ) : (
            <form onSubmit={handlePartnerApply} className="mt-5 grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={p.namePlaceholder}
                className="rounded-xl border border-white/15 bg-[#060d18] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder={p.phonePlaceholder}
                className="rounded-xl border border-white/15 bg-[#060d18] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
              />
              <input
                type="text"
                value={assetName}
                onChange={(e) => setAssetName(e.target.value)}
                placeholder={p.assetPlaceholder}
                className="rounded-xl border border-white/15 bg-[#060d18] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
              />
              <input
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder={p.regionPlaceholder}
                className="rounded-xl border border-white/15 bg-[#060d18] px-4 py-3 text-sm text-white placeholder:text-slate-400 focus:border-orange-400 focus:outline-none"
              />
              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={applying}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E36414] px-6 py-3 text-sm font-black text-white transition hover:bg-[#c85510] disabled:opacity-60 sm:w-auto"
                >
                  <Send className="h-4 w-4" />
                  {p.applyBtn}
                </button>
              </div>
            </form>
          )}
        </section>
      </main>
    </div>
  );
}
