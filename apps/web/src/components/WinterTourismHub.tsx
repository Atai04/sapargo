"use client";

import {
  getDictionary,
  localizeRegion,
  pickLocalizedField,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  DEFAULT_USD_TO_KGS_RATE,
  WINTER_PACKAGES,
  build2GisUrl,
  calculateStayQuote,
  type WinterCategory,
  type WinterPackageItem,
} from "@sapargo/shared";
import {
  CheckCircle2,
  Compass,
  Flame,
  MapPin,
  MessageCircle,
  Mountain,
  Navigation,
  Send,
  Snowflake,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { LiveMapPin } from "./LiveKyrgyzstanMap";

const LiveKyrgyzstanMap = dynamic(
  () => import("./LiveKyrgyzstanMap").then((m) => m.LiveKyrgyzstanMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full items-center justify-center rounded-[26px] border border-white/15 bg-[#0b192c] text-xs font-bold text-slate-300">
        2GIS Map loading...
      </div>
    ),
  },
);

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777";

export function WinterTourismHub({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);
  const [filter, setFilter] = useState<"all" | WinterCategory>("all");

  const [bookingPkg, setBookingPkg] = useState<WinterPackageItem | null>(null);
  const [tripDate, setTripDate] = useState("2026-12-20");
  const [guests, setGuests] = useState(2);
  const [busy, setBusy] = useState(false);
  const [confirmedRef, setConfirmedRef] = useState<string | null>(null);

  const filtered =
    filter === "all"
      ? WINTER_PACKAGES
      : WINTER_PACKAGES.filter((item) => item.category === filter);

  const mapPins = useMemo<LiveMapPin[]>(
    () =>
      WINTER_PACKAGES.map((item) => ({
        id: item.id,
        title: pickLocalizedField(item.titleI18n, locale),
        subtitle: pickLocalizedField(item.subtitleI18n, locale),
        kind: item.category === "hot_springs" ? "yurt" : "experience",
        latitude: item.latitude,
        longitude: item.longitude,
        elevationMeters: item.elevationMeters,
        priceLabel: `$${item.pricePerPersonUsd} ${dict.staysPage.perPerson}`,
      })),
    [locale, dict.staysPage.perPerson],
  );

  const quote = bookingPkg
    ? calculateStayQuote({
        pricePerPersonUsd: bookingPkg.pricePerPersonUsd,
        guests,
        nights: 1,
      })
    : null;

  async function handleBookWinter(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingPkg || !quote) return;
    setBusy(true);
    try {
      const refCode = `WNT-${Math.floor(1000 + Math.random() * 9000)}`;
      await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: `winter-${refCode.toLowerCase()}`,
          orderNumber: refCode,
          routeLabel: `❄️ ${bookingPkg.titleI18n.en} (${bookingPkg.transferFrom})`,
          departureDate: tripDate,
          seatsBooked: guests,
          driverPayoutKgs: Math.round(quote.payHostOnArrivalUsd * DEFAULT_USD_TO_KGS_RATE),
        }),
      });
      setConfirmedRef(refCode);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      <img
        src="/images/destinations/chunkurchak-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061020]/80 via-[#060d18]/90 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 text-start sm:px-6">
        {/* Header */}
        <span className="glass-pill inline-flex items-center gap-2 rounded-full border-sky-400/35 bg-sky-500/15 px-3.5 py-1.5 text-xs font-bold text-sky-200">
          <Snowflake className="h-3.5 w-3.5 text-sky-300" />
          {dict.winterPage.badge}
        </span>

        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
          {dict.winterPage.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {dict.winterPage.subtitle}
        </p>

        {/* Filter Pills */}
        <div className="mt-7 glass-pill inline-flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full p-1.5 text-xs font-bold">
          {(
            [
              ["all", dict.winterPage.filterAll],
              ["ski_resort", dict.winterPage.filterSki],
              ["hot_springs", dict.winterPage.filterSprings],
              ["winter_tour", dict.winterPage.filterTours],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`shrink-0 whitespace-nowrap rounded-full px-4 py-2 transition ${
                filter === key
                  ? "bg-sky-400 text-slate-950 shadow"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Winter Cards */}
        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {filtered.map((pkg) => {
            const title = pickLocalizedField(pkg.titleI18n, locale);
            const subtitle = pickLocalizedField(pkg.subtitleI18n, locale);
            const desc = pickLocalizedField(pkg.descriptionI18n, locale);
            const waUrl = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
              `SaparGo Winter (${locale.toUpperCase()}): ${title}`,
            )}`;

            return (
              <div
                key={pkg.id}
                className="glass-panel group flex flex-col justify-between overflow-hidden rounded-[28px] border-sky-400/20 transition hover:-translate-y-1 hover:border-sky-300/45"
              >
                <div>
                  <div className="relative h-56 overflow-hidden">
                    <img
                      src={pkg.image}
                      alt={title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-black/25 to-black/30" />

                    <div className="absolute inset-x-3 top-3 flex flex-wrap items-center justify-between gap-2">
                      <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white">
                        <MapPin className="h-3 w-3 text-sky-300" />
                        {localizeRegion(pkg.region, locale)} • {pkg.seasonMonths}
                      </span>
                      <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-sky-200">
                        {pkg.category === "hot_springs" ? (
                          <Flame className="h-3 w-3 text-orange-300" />
                        ) : (
                          <Mountain className="h-3 w-3 text-sky-300" />
                        )}
                        {pkg.elevationMeters.toLocaleString("en-US")} m
                      </span>
                    </div>

                    <a
                      href={build2GisUrl(pkg.latitude, pkg.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-3 end-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-3 py-1 text-[11px] font-black text-slate-950 shadow transition hover:bg-emerald-400"
                    >
                      <Navigation className="h-3 w-3" />
                      {dict.staysPage.open2Gis}
                    </a>
                  </div>

                  <div className="p-5 sm:p-6">
                    <p className="text-xs font-bold text-sky-300">{subtitle}</p>
                    <h2 className="mt-1 text-xl font-black text-white">{title}</h2>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">{desc}</p>

                    <ul className="mt-4 space-y-1.5 text-xs text-slate-200">
                      {pkg.includesI18n.map((inc, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />
                          <span>{pickLocalizedField(inc, locale)}</span>
                        </li>
                      ))}
                    </ul>

                    {pkg.skipassEstimateKgs && (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-sky-200">
                        <Snowflake className="h-3 w-3" />
                        {dict.winterPage.skipassNote}:{" "}
                        {pkg.skipassEstimateKgs.toLocaleString("en-US")} KGS / day
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 px-5 py-4 sm:px-6">
                  <div>
                    <span className="text-2xl font-black text-white">
                      ${pkg.pricePerPersonUsd}
                    </span>
                    <span className="ms-1 text-[11px] text-slate-400">
                      {dict.staysPage.perPerson}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-2 text-xs font-bold text-emerald-200 ring-1 ring-emerald-400/35 transition hover:bg-emerald-500/30"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {dict.winterPage.whatsappAsk}
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmedRef(null);
                        setBookingPkg(pkg);
                      }}
                      className="rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white shadow-md shadow-brand-accent/25 transition hover:bg-brand-accent-dark"
                    >
                      {dict.winterPage.bookWinter}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Winter Map (Satellite / Topo / 2GIS) */}
        <div className="glass-panel mt-10 rounded-[28px] p-5 sm:p-6">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
            <Compass className="h-4 w-4 text-sky-300" />
            {dict.winterPage.mapTitle}
          </h2>
          <LiveKyrgyzstanMap
            locale={locale}
            pins={mapPins}
            heightClassName="h-[380px] sm:h-[430px]"
          />
        </div>
      </div>

      {/* Winter Booking Modal -> Live Telegram Bot */}
      {bookingPkg && quote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[28px] p-6 text-start">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-sky-300">
                  ❄️ {bookingPkg.transferFrom} • {bookingPkg.seasonMonths}
                </span>
                <h3 className="mt-1 text-lg font-black text-white">
                  {pickLocalizedField(bookingPkg.titleI18n, locale)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingPkg(null)}
                className="rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {confirmedRef ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-xs text-emerald-200">
                  <p className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-4 w-4" />
                    {dict.staysPage.hostNotified}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] text-white">
                    Ref: #{confirmedRef} • Telegram LIVE ✅
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingPkg(null)}
                  className="w-full rounded-full bg-brand-accent py-3 text-xs font-bold text-white"
                >
                  OK
                </button>
              </div>
            ) : (
              <form onSubmit={handleBookWinter} className="mt-5 space-y-4 text-xs">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-slate-300">{dict.sprint3.departureDate}</span>
                    <input
                      type="date"
                      required
                      value={tripDate}
                      onChange={(e) => setTripDate(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-slate-300">{dict.staysPage.guests}</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                </div>

                <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex justify-between text-slate-300">
                    <span>{dict.sprint3.payOnlineDeposit}</span>
                    <span className="font-black text-emerald-300">${quote.depositOnlineUsd}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{dict.sprint3.cashToDriver}</span>
                    <span className="font-bold text-white">
                      ${quote.payHostOnArrivalUsd} (~
                      {Math.round(quote.payHostOnArrivalUsd * DEFAULT_USD_TO_KGS_RATE).toLocaleString(
                        "en-US",
                      )}{" "}
                      KGS)
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3.5 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {busy ? "..." : dict.staysPage.sendHostRequest}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
