"use client";

import {
  getDictionary,
  localizeRegion,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  DEFAULT_USD_TO_KGS_RATE,
  build2GisUrl,
  generateKyrgyzstanTripPlan,
  type TripInterest,
  type TripSeason,
} from "@sapargo/shared";
import {
  ArrowUpRight,
  Calendar,
  Car,
  CheckCircle2,
  Compass,
  MapPin,
  MessageCircle,
  Mountain,
  Navigation,
  Send,
  ShieldAlert,
  Sparkles,
  Tent,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { LiveKyrgyzstanMap, type LiveMapPin } from "./LiveKyrgyzstanMap";

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777";

const ALL_INTERESTS: readonly TripInterest[] = [
  "yurts",
  "lakes",
  "trekking",
  "4x4_adventure",
  "culture",
  "winter_ski",
];

export function AiTripPlanner({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);

  const [days, setDays] = useState(7);
  const [budgetPerPersonUsd, setBudgetPerPersonUsd] = useState(650);
  const [travelers, setTravelers] = useState(2);
  const [season, setSeason] = useState<TripSeason>("summer");
  const [startCity, setStartCity] = useState<"Bishkek" | "Osh">("Bishkek");
  const [interests, setInterests] = useState<TripInterest[]>([
    "yurts",
    "lakes",
    "4x4_adventure",
  ]);

  const [sendingTelegram, setSendingTelegram] = useState(false);
  const [telegramSent, setTelegramSent] = useState(false);

  function toggleInterest(item: TripInterest) {
    setInterests((prev) => {
      if (prev.includes(item)) {
        return prev.length > 1 ? prev.filter((x) => x !== item) : prev;
      }
      if (item === "winter_ski") {
        setSeason("winter");
      }
      return [...prev, item];
    });
  }

  const plan = useMemo(
    () =>
      generateKyrgyzstanTripPlan({
        days,
        budgetPerPersonUsd,
        travelers,
        season,
        interests,
        startCity,
      }),
    [days, budgetPerPersonUsd, travelers, season, interests, startCity],
  );

  const mapPins = useMemo<LiveMapPin[]>(() => {
    const seen = new Set<string>();
    const list: LiveMapPin[] = [];
    for (const item of plan.days) {
      if (seen.has(item.destination.slug)) continue;
      seen.add(item.destination.slug);
      list.push({
        id: item.destination.slug,
        title: `${dict.plannerPage.dayPrefix} ${item.dayNumber}: ${pickLocalizedField(item.destination.nameI18n, locale)}`,
        subtitle: pickLocalizedField(item.highlightI18n, locale),
        kind: item.recommendedYurt ? "yurt" : "route",
        latitude: item.destination.latitude,
        longitude: item.destination.longitude,
        elevationMeters: item.destination.elevationMeters,
        priceLabel: `~$${item.estimatedDayCostUsd}`,
      });
    }
    return list;
  }, [plan.days, locale, dict.plannerPage.dayPrefix]);

  const routeSummaryText = plan.days
    .map((d) => `${dict.plannerPage.dayPrefix} ${d.dayNumber}: ${pickLocalizedField(d.destination.nameI18n, locale)}`)
    .join(" → ");

  const whatsappUrl = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `SaparGo AI Trip Plan (${days}d, ${travelers} pax, ~$${plan.totalPerPersonUsd}/pp, ${season}):\n${routeSummaryText}`,
  )}`;

  async function handleSendTelegramPlan() {
    setSendingTelegram(true);
    try {
      const refCode = `AI-${Math.floor(1000 + Math.random() * 9000)}`;
      await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: `planner-${refCode.toLowerCase()}`,
          orderNumber: refCode,
          routeLabel: `AI ${days}d (${startCity}): ${plan.days
            .slice(0, 4)
            .map((d) => d.destination.nameI18n.en)
            .join(" → ")}`,
          departureDate: `${season.toUpperCase()} (${days}d)`,
          seatsBooked: travelers,
          driverPayoutKgs: Math.round(
            plan.estimatedTransportPerPersonUsd * travelers * DEFAULT_USD_TO_KGS_RATE,
          ),
        }),
      });
      setTelegramSent(true);
      window.setTimeout(() => setTelegramSent(false), 5000);
    } finally {
      setSendingTelegram(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      <img
        src="/images/destinations/ala-kol-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060d18]/80 via-[#060d18]/90 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 text-start sm:px-6">
        {/* Header */}
        <span className="glass-pill inline-flex items-center gap-2 rounded-full border-orange-400/35 bg-orange-500/15 px-3.5 py-1.5 text-xs font-bold text-orange-200">
          <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
          {dict.plannerPage.badge}
        </span>

        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
          {dict.plannerPage.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {dict.plannerPage.subtitle}
        </p>

        {/* Main 2-Column Layout: Controls (Start) + Live Plan & Budget (End) */}
        <div className="mt-8 grid gap-6 lg:grid-cols-12">
          {/* Controls Panel */}
          <div className="space-y-5 lg:col-span-5">
            <div className="glass-panel rounded-[28px] p-5 sm:p-6">
              {/* Days */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Calendar className="h-3.5 w-3.5 text-teal-300" />
                    {dict.plannerPage.daysLabel}
                  </span>
                  <span className="rounded-full bg-brand-accent/20 px-2.5 py-0.5 text-orange-200">
                    {days}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {[3, 5, 7, 10, 14].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDays(d)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        days === d
                          ? "bg-brand-accent text-white shadow"
                          : "bg-white/10 text-slate-300 hover:bg-white/15"
                      }`}
                    >
                      {d}d
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={2}
                  max={14}
                  value={days}
                  onChange={(e) => setDays(Number(e.target.value))}
                  className="mt-3 w-full accent-[#E36414]"
                />
              </div>

              {/* Budget per Person */}
              <div className="mt-5 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5 text-slate-200">
                    <Wallet className="h-3.5 w-3.5 text-emerald-300" />
                    {dict.plannerPage.budgetLabel}
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-emerald-200">
                    ${budgetPerPersonUsd.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {[350, 600, 900, 1400].map((b) => (
                    <button
                      key={b}
                      type="button"
                      onClick={() => setBudgetPerPersonUsd(b)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        budgetPerPersonUsd === b
                          ? "bg-emerald-500 text-slate-950"
                          : "bg-white/10 text-slate-300 hover:bg-white/15"
                      }`}
                    >
                      ${b}
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={200}
                  max={2000}
                  step={50}
                  value={budgetPerPersonUsd}
                  onChange={(e) => setBudgetPerPersonUsd(Number(e.target.value))}
                  className="mt-3 w-full accent-[#10B981]"
                />
              </div>

              {/* Travelers & Start City */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-5 text-xs">
                <label className="block">
                  <span className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-200">
                    <Users className="h-3.5 w-3.5 text-teal-300" />
                    {dict.plannerPage.travelersLabel}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={travelers}
                    onChange={(e) => setTravelers(Math.max(1, Number(e.target.value)))}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-brand-accent"
                  />
                </label>

                <div>
                  <span className="mb-1.5 flex items-center gap-1.5 font-bold text-slate-200">
                    <MapPin className="h-3.5 w-3.5 text-orange-300" />
                    {dict.plannerPage.startCityLabel}
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/15 bg-black/40 p-1">
                    {(["Bishkek", "Osh"] as const).map((city) => (
                      <button
                        key={city}
                        type="button"
                        onClick={() => setStartCity(city)}
                        className={`rounded-lg py-1.5 text-xs font-bold transition ${
                          startCity === city
                            ? "bg-brand-primary-light text-white"
                            : "text-slate-300 hover:text-white"
                        }`}
                      >
                        {city}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Season */}
              <div className="mt-5 border-t border-white/10 pt-5 text-xs">
                <span className="mb-2 block font-bold text-slate-200">
                  {dict.plannerPage.seasonLabel}
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["summer", "shoulder", "winter"] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSeason(s)}
                      className={`rounded-xl border px-2.5 py-2 text-[11px] font-bold transition ${
                        season === s
                          ? "border-brand-accent bg-brand-accent/20 text-white"
                          : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {dict.plannerPage.seasons[s]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interests */}
              <div className="mt-5 border-t border-white/10 pt-5 text-xs">
                <span className="mb-2.5 block font-bold text-slate-200">
                  {dict.plannerPage.interestsLabel}
                </span>
                <div className="flex flex-wrap gap-2">
                  {ALL_INTERESTS.map((interest) => {
                    const active = interests.includes(interest);
                    return (
                      <button
                        key={interest}
                        type="button"
                        onClick={() => toggleInterest(interest)}
                        className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                          active
                            ? "border-teal-400/60 bg-teal-500/20 text-teal-100"
                            : "border-white/10 bg-white/[0.04] text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {active ? "✓ " : "+ "}
                        {dict.plannerPage.interests[interest]}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Budget Summary & 1-Click Booking Actions */}
            <div className="glass-panel rounded-[28px] p-5 sm:p-6">
              <h2 className="text-sm font-extrabold text-white">
                {dict.plannerPage.breakdownTitle}
              </h2>

              <div
                className={`mt-3 rounded-2xl border p-3 text-xs font-bold ${
                  plan.withinBudget
                    ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                    : "border-amber-400/35 bg-amber-500/15 text-amber-200"
                }`}
              >
                {plan.withinBudget
                  ? t(locale, "plannerPage.withinBudget", {
                      amount: Math.abs(plan.budgetDeltaUsd),
                    })
                  : t(locale, "plannerPage.overBudget", {
                      amount: Math.abs(plan.budgetDeltaUsd),
                    })}
              </div>

              <div className="mt-4 space-y-2 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>{dict.plannerPage.transportCost}</span>
                  <span className="font-bold text-white">
                    ${plan.estimatedTransportPerPersonUsd}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>{dict.plannerPage.staysCost}</span>
                  <span className="font-bold text-white">
                    ${plan.estimatedStaysPerPersonUsd}
                  </span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>{dict.plannerPage.mealsCost}</span>
                  <span className="font-bold text-white">
                    ${plan.estimatedMealsAndActivitiesPerPersonUsd}
                  </span>
                </div>
                {plan.requiresBorderPermit && (
                  <div className="flex justify-between text-orange-200">
                    <span>{dict.plannerPage.permitCost}</span>
                    <span className="font-bold">${plan.borderPermitCostPerPersonUsd}</span>
                  </div>
                )}

                <div className="flex justify-between border-t border-white/10 pt-3 text-sm">
                  <span className="font-bold text-slate-200">
                    {dict.plannerPage.totalPerPerson}
                  </span>
                  <span className="font-black text-teal-300">
                    ${plan.totalPerPersonUsd.toLocaleString("en-US")}
                  </span>
                </div>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>
                    {dict.plannerPage.totalGroup} ({travelers})
                  </span>
                  <span className="font-semibold text-slate-200">
                    ${plan.totalGroupUsd.toLocaleString("en-US")} (~
                    {plan.totalGroupKgs.toLocaleString("en-US")} KGS)
                  </span>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-5 space-y-2.5">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-4 py-3 text-xs font-black text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
                >
                  <MessageCircle className="h-4 w-4" />
                  {dict.plannerPage.sendWhatsApp}
                </a>

                <button
                  type="button"
                  disabled={sendingTelegram}
                  onClick={() => void handleSendTelegramPlan()}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent px-4 py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/25 transition hover:bg-brand-accent-dark disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {sendingTelegram ? "..." : dict.plannerPage.sendTelegram}
                </button>

                {telegramSent && (
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    {dict.plannerPage.telegramSent}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Permit Alert + Day-by-Day Itinerary + Live Map */}
          <div className="space-y-5 lg:col-span-7">
            {plan.requiresBorderPermit && (
              <div className="flex flex-col items-start justify-between gap-3 rounded-3xl border border-orange-400/35 bg-orange-500/15 p-5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-orange-300" />
                  <div>
                    <p className="text-sm font-extrabold text-orange-100">
                      {dict.plannerPage.permitAlertTitle}
                    </p>
                    <p className="mt-0.5 text-xs text-orange-100/85">
                      {dict.plannerPage.permitAlertDesc}
                    </p>
                  </div>
                </div>
                <Link
                  href={`/${locale}/border-permit`}
                  className="shrink-0 rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white hover:bg-brand-accent-dark"
                >
                  {dict.hero.ctaPermit}
                </Link>
              </div>
            )}

            {/* Day-by-Day Cards */}
            <div className="space-y-3.5">
              {plan.days.map((day) => {
                const destName = pickLocalizedField(day.destination.nameI18n, locale);
                const highlight = pickLocalizedField(day.highlightI18n, locale);

                return (
                  <div
                    key={`${day.dayNumber}-${day.destination.slug}`}
                    className="glass-panel grid overflow-hidden rounded-[26px] transition hover:border-teal-300/40 sm:grid-cols-12"
                  >
                    <div className="relative h-44 sm:col-span-4 sm:h-auto">
                      {day.destination.heroImage ? (
                        <img
                          src={day.destination.heroImage}
                          alt={destName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div
                          className={`h-full w-full bg-gradient-to-br ${day.destination.accentGradient}`}
                        />
                      )}
                      <span className="absolute start-3 top-3 rounded-full bg-[#060d18]/85 px-3 py-1 text-xs font-black text-white backdrop-blur">
                        {dict.plannerPage.dayPrefix} {day.dayNumber}
                      </span>
                    </div>

                    <div className="flex flex-col justify-between p-4 sm:col-span-8 sm:p-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 font-bold text-teal-300">
                            <Mountain className="h-3.5 w-3.5" />
                            {localizeRegion(day.destination.region, locale)} •{" "}
                            {day.destination.elevationMeters.toLocaleString("en-US")} m
                          </span>
                          <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-extrabold text-emerald-300">
                            ~${day.estimatedDayCostUsd}
                          </span>
                        </div>

                        <h3 className="mt-1 text-lg font-black text-white">{destName}</h3>
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {highlight}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5 text-[11px]">
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-slate-200">
                            <Car className="h-3 w-3 text-teal-300" />
                            {dict.destinations.vehicle[day.destination.vehicleRequirement]}
                          </span>
                          {day.recommendedYurt && (
                            <Link
                              href={`/${locale}/stays`}
                              className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-1 font-semibold text-amber-200 hover:bg-amber-500/25"
                            >
                              <Tent className="h-3 w-3" />
                              {pickLocalizedField(day.recommendedYurt.nameI18n, locale)}
                            </Link>
                          )}
                          {day.recommendedExperience && (
                            <Link
                              href={`/${locale}/stays`}
                              className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-200 hover:bg-sky-500/25"
                            >
                              <Sparkles className="h-3 w-3" />
                              {pickLocalizedField(day.recommendedExperience.nameI18n, locale)}
                            </Link>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                        <a
                          href={build2GisUrl(day.destination.latitude, day.destination.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-3 py-1.5 text-[11px] font-black text-slate-950 hover:bg-emerald-400"
                        >
                          <Navigation className="h-3 w-3" />
                          {dict.staysPage.open2Gis}
                        </a>
                        <Link
                          href={`/${locale}/destinations/${day.destination.slug}`}
                          className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold text-white hover:bg-white/20"
                        >
                          {dict.explorer.expand}
                          <ArrowUpRight className="h-3 w-3" />
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Live Route Map */}
            <div className="glass-panel rounded-[28px] p-5">
              <h2 className="mb-3 flex items-center gap-2 text-sm font-extrabold text-white">
                <Compass className="h-4 w-4 text-teal-300" />
                {dict.plannerPage.routeMapTitle}
              </h2>
              <LiveKyrgyzstanMap
                locale={locale}
                pins={mapPins}
                heightClassName="h-[360px] sm:h-[400px]"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
