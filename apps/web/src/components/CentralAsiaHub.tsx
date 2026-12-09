"use client";

import { getDictionary, pickLocalizedField, type SupportedLocale } from "@sapargo/i18n";
import {
  CENTRAL_ASIA_ROUTES,
  build2GisUrl,
  calculatePamirSplitQuote,
  type CentralAsiaCountry,
} from "@sapargo/shared";
import {
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe2,
  MessageCircle,
  Mountain,
  Send,
  ShieldAlert,
  Users,
} from "lucide-react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { useMemo, useState } from "react";
import type { LiveMapPin } from "./LiveKyrgyzstanMap";

const LiveKyrgyzstanMap = dynamic(
  () => import("./LiveKyrgyzstanMap").then((m) => m.LiveKyrgyzstanMap),
  { ssr: false },
);

const WHATSAPP_NUMBER = "996709391777";

export function CentralAsiaHub({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);
  const ca = dict.centralAsiaPage;

  const [filter, setFilter] = useState<"all" | CentralAsiaCountry>("all");
  const [seatsByRoute, setSeatsByRoute] = useState<Record<string, number>>({});
  const [sentRoutes, setSentRoutes] = useState<Record<string, boolean>>({});
  const [sendingId, setSendingId] = useState<string | null>(null);

  const routes = useMemo(
    () =>
      filter === "all"
        ? CENTRAL_ASIA_ROUTES
        : CENTRAL_ASIA_ROUTES.filter((r) => r.country === filter),
    [filter],
  );

  const mapPins = useMemo<LiveMapPin[]>(
    () =>
      routes.map((r) => ({
        id: r.id,
        title: pickLocalizedField(r.titleI18n, locale),
        subtitle: `${r.departureCity} → ${r.arrivalCity} • ${r.durationDays}d`,
        kind: "route",
        latitude: r.latitude,
        longitude: r.longitude,
        priceLabel: `$${Math.round(r.fullVehicleUsd / r.maxSeats)}/seat`,
        elevationMeters: r.maxElevationMeters,
      })),
    [routes, locale],
  );

  async function requestCrossBorderSeat(routeId: string, title: string, seats: number, kgs: number) {
    setSendingId(routeId);
    try {
      await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: `ca-${routeId}-${Date.now()}`,
          orderNumber: `CA-${Math.floor(1000 + Math.random() * 9000)}`,
          routeLabel: `[Central Asia] ${title}`,
          departureDate: "Flexible",
          seatsBooked: seats,
          driverPayoutKgs: kgs,
        }),
      });
      setSentRoutes((prev) => ({ ...prev, [routeId]: true }));
    } finally {
      setSendingId(null);
    }
  }

  return (
    <div className="min-h-screen bg-[#060d18] text-white">
      {/* Hero Banner */}
      <section className="relative overflow-hidden border-b border-white/10 bg-gradient-to-b from-[#0b1b2f] via-[#071222] to-[#060d18]">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1 text-xs font-bold text-teal-200">
            <Globe2 className="h-3.5 w-3.5" />
            {ca.badge}
          </div>
          <h1 className="mt-4 max-w-3xl text-3xl font-black tracking-tight text-white sm:text-5xl">
            {ca.title}
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
            {ca.subtitle}
          </p>

          {/* Filter Pills */}
          <div className="mt-7 flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: ca.filterAll },
                { id: "tajikistan", label: `🏔️ ${ca.filterTajikistan}` },
                { id: "kazakhstan", label: `🌲 ${ca.filterKazakhstan}` },
                { id: "silk_road", label: `🛂 ${ca.filterSilkRoad}` },
              ] as const
            ).map((item) => {
              const active = filter === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
                    active
                      ? "bg-[#E36414] text-white shadow-lg shadow-orange-900/30"
                      : "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Routes Grid */}
      <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          {routes.map((route) => {
            const seats = seatsByRoute[route.id] ?? 1;
            const quote = calculatePamirSplitQuote({
              fullVehicleUsd: route.fullVehicleUsd,
              maxSeats: route.maxSeats,
              seatsRequested: seats,
            });
            const title = pickLocalizedField(route.titleI18n, locale);
            const sent = sentRoutes[route.id];
            const waText = encodeURIComponent(
              `SaparGo Central Asia 4x4: ${title} (${seats} seat(s), est. $${quote.totalRequestedUsd})`,
            );

            return (
              <article
                key={route.id}
                className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0c1829] shadow-xl"
              >
                <div className="relative h-56 w-full overflow-hidden">
                  <Image
                    src={route.heroImage}
                    alt={title}
                    fill
                    className="object-cover transition duration-500 hover:scale-105"
                    sizes="(max-width: 1024px) 100vw, 50vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0c1829] via-[#0c1829]/30 to-transparent" />
                  <div className="absolute start-4 top-4 flex flex-wrap gap-2">
                    <span className="rounded-full bg-[#060d18]/85 px-3 py-1 text-[11px] font-black tracking-wide text-teal-300 backdrop-blur">
                      {route.routeCode} • {route.durationDays}D
                    </span>
                    <span className="rounded-full bg-[#060d18]/85 px-3 py-1 text-[11px] font-bold text-slate-200 backdrop-blur">
                      <Mountain className="me-1 inline h-3 w-3 text-amber-400" />
                      {route.maxElevationMeters} m
                    </span>
                    {route.requiresGbaoPermit && (
                      <span className="rounded-full bg-amber-500/90 px-3 py-1 text-[11px] font-black text-slate-950">
                        <ShieldAlert className="me-1 inline h-3 w-3" />
                        {ca.gbaoBadge}
                      </span>
                    )}
                  </div>
                  <div className="absolute bottom-3 start-4 end-4 flex items-center justify-between text-xs font-bold text-slate-200">
                    <span>
                      {route.departureCity} → {route.arrivalCity}
                    </span>
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 backdrop-blur">
                      {pickLocalizedField(route.seasonI18n, locale)}
                    </span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h2 className="text-xl font-black text-white">{title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    {pickLocalizedField(route.summaryI18n, locale)}
                  </p>

                  {/* Border Crossing & Permit Box */}
                  <div className="mt-4 rounded-2xl border border-white/10 bg-white/5 p-3.5 text-xs">
                    <div className="font-bold text-teal-300">
                      🛂 {ca.borderLabel}: {pickLocalizedField(route.borderCrossingI18n, locale)}
                    </div>
                    <p className="mt-1 leading-relaxed text-slate-300">
                      {pickLocalizedField(route.permitNoteI18n, locale)}
                    </p>
                  </div>

                  {/* Highlights */}
                  <ul className="mt-3 space-y-1.5 text-xs text-slate-300">
                    {route.highlightsI18n.map((h, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <Compass className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>{pickLocalizedField(h, locale)}</span>
                      </li>
                    ))}
                  </ul>

                  {/* Interactive 4x4 Split Calculator */}
                  <div className="mt-5 rounded-2xl border border-orange-500/25 bg-[#071120] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                        <Users className="h-3.5 w-3.5 text-orange-400" />
                        {ca.seatsLabel}
                      </span>
                      <div className="flex gap-1.5">
                        {[1, 2, 3, 4].map((n) => (
                          <button
                            key={n}
                            type="button"
                            onClick={() =>
                              setSeatsByRoute((prev) => ({ ...prev, [route.id]: n }))
                            }
                            className={`h-7 w-7 rounded-full text-xs font-black transition ${
                              seats === n
                                ? "bg-[#E36414] text-white"
                                : "bg-white/10 text-slate-300 hover:bg-white/20"
                            }`}
                          >
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="mt-3 flex items-baseline justify-between border-t border-white/10 pt-3">
                      <div>
                        <span className="text-2xl font-black text-white">
                          ${quote.totalRequestedUsd}
                        </span>
                        <span className="ms-2 text-xs text-slate-400">
                          (${quote.perSeatUsd} {ca.perSeatLabel})
                        </span>
                      </div>
                      <div className="text-end text-[11px] text-slate-300">
                        <div className="font-bold text-emerald-300">
                          {ca.depositOnline}: ${quote.depositOnlineUsd}
                        </div>
                        <div>
                          {ca.balanceDriver}: ${quote.remainingCashUsd} (~
                          {quote.remainingCashKgs.toLocaleString("en-US")} KGS)
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-5 flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      disabled={sendingId === route.id || sent}
                      onClick={() =>
                        requestCrossBorderSeat(route.id, title, seats, quote.remainingCashKgs)
                      }
                      className={`inline-flex flex-1 items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs font-black transition ${
                        sent
                          ? "bg-emerald-600 text-white"
                          : "bg-[#E36414] text-white hover:bg-[#c85510]"
                      }`}
                    >
                      {sent ? (
                        <>
                          <CheckCircle2 className="h-4 w-4" />
                          {ca.requestSent}
                        </>
                      ) : (
                        <>
                          <Send className="h-3.5 w-3.5" />
                          {ca.requestSeat}
                        </>
                      )}
                    </button>

                    <a
                      href={build2GisUrl(route.latitude, route.longitude)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400 px-3.5 py-2.5 text-xs font-black text-slate-950 hover:bg-emerald-300"
                    >
                      📍 2GIS
                      <ExternalLink className="h-3 w-3" />
                    </a>

                    <a
                      href={`https://wa.me/${WHATSAPP_NUMBER}?text=${waText}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Interactive Central Asia Map */}
        <div className="mt-10 rounded-3xl border border-white/10 bg-[#0c1829] p-5 sm:p-6">
          <h3 className="mb-4 text-lg font-black text-white">🗺️ {ca.mapTitle}</h3>
          <LiveKyrgyzstanMap locale={locale} pins={mapPins} />
        </div>
      </section>
    </div>
  );
}
