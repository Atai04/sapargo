"use client";

import {
  getDictionary,
  localizeRegion,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import { calculateSharedRideQuote, type DestinationPreview } from "@sapargo/shared";
import {
  ArrowUpRight,
  Car,
  Compass,
  Images,
  MapPin,
  Mountain,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

interface SpatialGlassShowcaseProps {
  locale: SupportedLocale;
  destinations: readonly DestinationPreview[];
}

export function SpatialGlassShowcase({
  locale,
  destinations,
}: SpatialGlassShowcaseProps) {
  const dict = getDictionary(locale);
  const [selectedSlug, setSelectedSlug] = useState(destinations[0]?.slug ?? "kel-suu");
  const [regionFilter, setRegionFilter] = useState<string>("ALL");
  const [useAltPhoto, setUseAltPhoto] = useState(false);

  const regions = ["ALL", ...Array.from(new Set(destinations.map((d) => d.region)))];
  const filtered =
    regionFilter === "ALL"
      ? destinations
      : destinations.filter((d) => d.region === regionFilter);

  const selected =
    filtered.find((d) => d.slug === selectedSlug) ?? filtered[0] ?? destinations[0]!;

  const selectedName = pickLocalizedField(selected.nameI18n, locale);
  const selectedTagline = pickLocalizedField(selected.taglineI18n, locale);
  const selectedSummary = pickLocalizedField(selected.summaryI18n, locale);
  const hasDualPhotos = Boolean(selected.heroImage && selected.cardImage);
  const displayPhoto = useAltPhoto
    ? (selected.cardImage ?? selected.heroImage)
    : (selected.heroImage ?? selected.cardImage);

  const sampleQuote = calculateSharedRideQuote({
    totalVehiclePriceUsd: selected.sampleSharedSeatUsd * 4,
    totalSeats: 4,
    seatsRequested: 1,
  });

  return (
    <section
      id="destinations"
      className="relative overflow-hidden py-20 sm:py-24"
    >
      {/* Ambient Blurred Aura (Doha Explorer VisionOS Glass Vibe) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {displayPhoto ? (
          <img
            src={displayPhoto}
            alt=""
            aria-hidden="true"
            className="h-full w-full scale-110 object-cover opacity-20 blur-3xl transition-all duration-700"
          />
        ) : (
          <div
            className={`h-full w-full bg-gradient-to-br ${selected.accentGradient} opacity-25 blur-3xl`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-[#060d18] via-[#060d18]/75 to-[#060d18]" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6">
        {/* Section Heading + Region Filter Pills */}
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 text-start">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-4xl">
              {dict.destinations.sectionTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-300 sm:text-base">
              {dict.destinations.sectionSubtitle}
            </p>
          </div>

          <div className="glass-pill flex max-w-full items-center gap-1 overflow-x-auto rounded-full p-1">
            {regions.map((region) => {
              const active = regionFilter === region;
              return (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    active
                      ? "bg-brand-primary-light text-white shadow"
                      : "text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {region === "ALL" ? dict.explorer.viewAll : localizeRegion(region, locale)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Doha Explorer Spatial Glassmorphism Container */}
        <div className="glass-panel rounded-[26px] p-3 sm:rounded-[32px] sm:p-6">
          <div className="grid gap-5 lg:grid-cols-12 lg:gap-6">
            {/* Start Column: Large Featured Photo Panel */}
            <div
              className={`relative flex min-h-[390px] flex-col justify-between overflow-hidden rounded-[20px] border border-white/15 bg-gradient-to-br ${selected.accentGradient} sm:min-h-[450px] sm:rounded-[24px] lg:col-span-7`}
            >
              {displayPhoto ? (
                <img
                  key={displayPhoto}
                  src={displayPhoto}
                  alt={selectedName}
                  className="absolute inset-0 h-full w-full object-cover transition-all duration-700"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                  <Mountain className="h-28 w-28 text-white/20" />
                </div>
              )}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050b14]/95 via-[#050b14]/35 to-[#050b14]/45" />

              {/* Top Bar inside Featured Panel */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 p-5">
                <div className="flex items-center gap-2">
                  <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold text-white">
                    <MapPin className="h-3.5 w-3.5 text-brand-accent" />
                    {localizeRegion(selected.region, locale)}
                  </span>
                  <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold text-teal-200">
                    <Mountain className="h-3.5 w-3.5" />
                    {selected.elevationMeters.toLocaleString("en-US")} m
                  </span>
                </div>

                {/* Toggle between the 2 uploaded real photos for this location */}
                {hasDualPhotos && (
                  <button
                    type="button"
                    onClick={() => setUseAltPhoto((prev) => !prev)}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/25"
                  >
                    <Images className="h-3.5 w-3.5 text-teal-300" />
                    {dict.explorer.switchPhoto} ({useAltPhoto ? "2/2" : "1/2"})
                  </button>
                )}
              </div>

              {/* Bottom Info Overlay (Doha Style) */}
              <div className="relative z-10 p-5 text-start sm:p-6">
                <p className="text-xs font-bold uppercase tracking-widest text-orange-300">
                  {selectedTagline}
                </p>
                <h3 className="mt-1 text-3xl font-black text-white sm:text-4xl">
                  {selectedName}
                </h3>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-200">
                  {selectedSummary}
                </p>

                {/* Glass Action Bar */}
                <div className="mt-5 flex flex-col items-stretch justify-between gap-3 rounded-2xl border border-white/15 bg-black/45 p-3.5 backdrop-blur-xl sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs sm:justify-start sm:gap-4">
                    <div>
                      <p className="text-slate-400">{dict.explorer.startingFrom}</p>
                      <p className="text-base font-extrabold text-white">
                        ${sampleQuote.pricePerSeatUsd}{" "}
                        <span className="text-[11px] font-medium text-teal-300">
                          (${sampleQuote.depositDueOnlineUsd} online)
                        </span>
                      </p>
                    </div>
                    <div className="hidden h-8 w-px bg-white/15 sm:block" />
                    <div>
                      <p className="text-slate-400">{dict.common.offlineBadge}</p>
                      <p className="text-sm font-bold text-emerald-300">
                        {t(locale, "destinations.offlineSize", {
                          size: selected.offlineBundleSizeMb,
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/${locale}/destinations/${selected.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-brand-accent px-4 py-2.5 text-xs font-bold text-white transition hover:bg-brand-accent-dark"
                    >
                      {dict.explorer.expand}
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/${locale}/shared-4x4`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
                    >
                      <Car className="h-3.5 w-3.5" />
                      4x4
                    </Link>
                  </div>
                </div>
              </div>
            </div>

            {/* End Column: "Must-See Destinations" List (Doha Explorer Right Panel) */}
            <div className="flex flex-col lg:col-span-5">
              <div className="mb-3 flex items-center justify-between px-1">
                <h3 className="text-sm font-bold tracking-wide text-white">
                  {dict.explorer.mustSee}
                </h3>
                <span className="text-xs font-semibold text-teal-300">
                  {filtered.length} / {destinations.length}
                </span>
              </div>

              <div className="flex max-h-[430px] flex-1 flex-col gap-2.5 overflow-y-auto pe-1">
                {filtered.map((dest) => {
                  const isSelected = dest.slug === selected.slug;
                  const name = pickLocalizedField(dest.nameI18n, locale);
                  const tagline = pickLocalizedField(dest.taglineI18n, locale);
                  const thumb = dest.cardImage ?? dest.heroImage;

                  return (
                    <button
                      key={dest.slug}
                      type="button"
                      onClick={() => {
                        setSelectedSlug(dest.slug);
                        setUseAltPhoto(false);
                      }}
                      className={`group flex w-full items-center gap-3.5 rounded-2xl border p-2.5 text-start transition-all ${
                        isSelected
                          ? "border-teal-300/60 bg-white/15 shadow-lg shadow-black/25"
                          : "border-white/10 bg-white/[0.04] hover:border-white/25 hover:bg-white/10"
                      }`}
                    >
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={name}
                          className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-white/15 transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${dest.accentGradient} ring-1 ring-white/15`}
                        >
                          <Mountain className="h-6 w-6 text-white/75" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-bold text-white">{name}</p>
                          <span className="shrink-0 text-xs font-bold text-teal-200">
                            ${dest.sampleSharedSeatUsd}
                          </span>
                        </div>
                        <p className="truncate text-xs text-slate-300/90">{tagline}</p>
                        <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Compass className="h-3 w-3 text-emerald-300" />
                            {dict.destinations.vehicle[dest.vehicleRequirement]}
                          </span>
                          {dest.requiresBorderPermit && (
                            <span className="inline-flex items-center gap-1 rounded-md bg-orange-500/20 px-1.5 py-0.5 font-semibold text-orange-300">
                              <ShieldAlert className="h-3 w-3" />
                              Permit
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
