"use client";

import {
  getDictionary,
  isRtlLocale,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import type { DestinationPreview } from "@sapargo/shared";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  MapPin,
  Mountain,
  ShieldAlert,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

interface SpatialHeroExplorerProps {
  locale: SupportedLocale;
  destinations: readonly DestinationPreview[];
}

function getCircularOffset(index: number, activeIndex: number, total: number): number {
  let diff = index - activeIndex;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function SpatialHeroExplorer({
  locale,
  destinations,
}: SpatialHeroExplorerProps) {
  const dict = getDictionary(locale);
  const isRtl = isRtlLocale(locale);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });

  const total = destinations.length;
  const active = destinations[activeIndex] ?? destinations[0]!;

  const goNext = useCallback(() => {
    setActiveIndex((prev) => (prev + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    setActiveIndex((prev) => (prev - 1 + total) % total);
  }, [total]);

  // Subtle auto-rotate when user is not interacting
  useEffect(() => {
    if (isPaused || total <= 1) return;
    const timer = window.setInterval(goNext, 6500);
    return () => window.clearInterval(timer);
  }, [isPaused, goNext, total]);

  // Keyboard arrow support (RTL-aware)
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "ArrowRight") {
        if (isRtl) goPrev();
        else goNext();
      } else if (e.key === "ArrowLeft") {
        if (isRtl) goNext();
        else goPrev();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrev, isRtl]);

  function handleActiveCardMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rotateX: (0.5 - y) * 14,
      rotateY: (x - 0.5) * 18,
      glareX: x * 100,
      glareY: y * 100,
    });
  }

  function resetTilt() {
    setTilt({ rotateX: 0, rotateY: 0, glareX: 50, glareY: 50 });
  }

  const activeName = pickLocalizedField(active.nameI18n, locale);
  const activeTagline = pickLocalizedField(active.taglineI18n, locale);
  const activeSummary = pickLocalizedField(active.summaryI18n, locale);
  const directionSign = isRtl ? -1 : 1;

  return (
    <section
      className="relative flex min-h-[92vh] w-full flex-col justify-center overflow-hidden pt-20 pb-12"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      {/* Dynamic Cinematic Background Crossfade (Wisata Reference) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {destinations.map((dest, idx) => {
          const isCurrent = idx === activeIndex;
          if (!dest.heroImage) return null;
          return (
            <img
              key={dest.slug}
              src={dest.heroImage}
              alt=""
              aria-hidden="true"
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-out ${
                isCurrent ? "opacity-100 animate-ken-burns" : "opacity-0"
              }`}
            />
          );
        })}
        {/* Layered Deep Turquoise & Night Scrim for crisp contrast */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#060d18]/75 via-[#071826]/55 to-[#060d18]" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#060d18]/85 via-[#060d18]/40 to-[#060d18]/70 rtl:bg-gradient-to-l" />
      </div>

      {/* Main Content Grid */}
      <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-8">
        {/* Left/Start Editorial Column (Wisata Style) */}
        <div className="text-start lg:col-span-5">
          <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold text-teal-100">
            <WifiOff className="h-3.5 w-3.5 text-emerald-300" />
            {dict.hero.badge}
          </span>

          <p className="mt-6 text-xs font-bold uppercase tracking-[0.28em] text-teal-200/90">
            {dict.explorer.exploreOverline}
          </p>

          <h1
            key={active.slug}
            className="mt-2 text-4xl font-black uppercase leading-[1.03] tracking-tight text-white drop-shadow-md sm:text-6xl"
          >
            {activeName}
          </h1>

          <p className="mt-2 text-base font-semibold text-orange-300 sm:text-lg">
            {activeTagline}
          </p>

          <p className="mt-4 max-w-lg text-sm leading-relaxed text-slate-200/90 sm:text-base">
            {activeSummary}
          </p>

          {/* Live Mountain Metadata Pills */}
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-white">
              <Mountain className="h-3.5 w-3.5 text-teal-300" />
              {active.elevationMeters.toLocaleString("en-US")} m
            </span>
            <span
              className={`glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
                active.roadStatus === "open" ? "text-emerald-300" : "text-amber-300"
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              {dict.destinations.roadStatus[active.roadStatus]}
            </span>
            {active.requiresBorderPermit ? (
              <span className="glass-pill inline-flex items-center gap-1.5 rounded-full border-orange-400/40 bg-orange-500/20 px-3 py-1.5 text-orange-200">
                <ShieldAlert className="h-3.5 w-3.5" />
                {dict.destinations.requiresPermit}
              </span>
            ) : (
              <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-slate-200">
                {t(locale, "destinations.offlineSize", {
                  size: active.offlineBundleSizeMb,
                })}
              </span>
            )}
          </div>

          {/* Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href={
                active.requiresBorderPermit
                  ? `/${locale}/border-permit`
                  : `/${locale}/destinations/${active.slug}`
              }
              className="group inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3.5 text-sm font-bold text-white shadow-xl shadow-brand-accent/30 transition hover:-translate-y-0.5 hover:bg-brand-accent-dark"
            >
              {active.requiresBorderPermit ? dict.hero.ctaPermit : dict.explorer.expand}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:group-hover:-translate-x-0.5" />
            </Link>

            <Link
              href={`/${locale}/shared-4x4`}
              className="glass-pill inline-flex items-center gap-2 rounded-full px-6 py-3.5 text-sm font-bold text-white transition hover:-translate-y-0.5 hover:bg-white/20"
            >
              {dict.hero.ctaRides}
              <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs text-teal-200">
                ${active.sampleSharedSeatUsd}
              </span>
            </Link>
          </div>
        </div>

        {/* Right/End 3D Spatial Coverflow Carousel (Rome Explorer Reference) */}
        <div className="flex flex-col items-center lg:col-span-7">
          <div className="perspective-stage relative flex h-[430px] w-full items-center justify-center sm:h-[470px]">
            {destinations.map((dest, idx) => {
              const offset = getCircularOffset(idx, activeIndex, total);
              const absOffset = Math.abs(offset);
              const isVisible = absOffset <= 2;
              const isCenter = offset === 0;

              if (!isVisible) return null;

              const translateX = offset * directionSign * 145;
              const translateZ = isCenter ? 90 : -95 * absOffset;
              const rotateY = isCenter ? tilt.rotateY : -offset * directionSign * 26;
              const rotateX = isCenter ? tilt.rotateX : 0;
              const scale = isCenter ? 1 : absOffset === 1 ? 0.84 : 0.7;
              const opacity = isCenter ? 1 : absOffset === 1 ? 0.82 : 0.48;
              const zIndex = 30 - absOffset * 10;

              const destName = pickLocalizedField(dest.nameI18n, locale);
              const destSummary = pickLocalizedField(dest.summaryI18n, locale);

              return (
                <div
                  key={dest.slug}
                  onClick={() => {
                    if (!isCenter) setActiveIndex(idx);
                  }}
                  onMouseMove={isCenter ? handleActiveCardMouseMove : undefined}
                  onMouseLeave={isCenter ? resetTilt : undefined}
                  style={{
                    transform: `translateX(${translateX}px) translateZ(${translateZ}px) rotateY(${rotateY}deg) rotateX(${rotateX}deg) scale(${scale})`,
                    opacity,
                    zIndex,
                    transition: isCenter
                      ? "transform 180ms ease-out, opacity 500ms ease"
                      : "transform 650ms cubic-bezier(0.22, 1, 0.36, 1), opacity 500ms ease",
                  }}
                  className={`absolute h-[390px] w-[265px] overflow-hidden rounded-[28px] border border-white/25 bg-slate-900 shadow-[0_30px_70px_rgba(0,0,0,0.65)] sm:h-[430px] sm:w-[300px] ${
                    isCenter
                      ? "cursor-default ring-1 ring-white/40"
                      : "cursor-pointer hover:brightness-110"
                  }`}
                >
                  {/* Card Real Photo or Alpine Gradient */}
                  {dest.cardImage ? (
                    <img
                      src={dest.cardImage}
                      alt={destName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div
                      className={`h-full w-full bg-gradient-to-br ${dest.accentGradient}`}
                    />
                  )}

                  {/* Specular Glass Glare on Center Card */}
                  {isCenter && (
                    <div
                      className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                      style={{
                        background: `radial-gradient(circle at ${tilt.glareX}% ${tilt.glareY}%, rgba(255,255,255,0.22) 0%, transparent 58%)`,
                      }}
                    />
                  )}

                  {/* Bottom Scrim */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050b14]/95 via-[#050b14]/35 to-black/25" />

                  {/* Top Spatial Controls on Center Card */}
                  {isCenter && (
                    <div className="absolute inset-x-4 top-4 flex items-center justify-between">
                      <Link
                        href={`/${locale}/destinations/${dest.slug}`}
                        className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-white transition hover:bg-white/25"
                      >
                        {dict.explorer.expand}
                        <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      <span className="glass-pill rounded-full px-2.5 py-1 text-[11px] font-bold text-slate-200">
                        {idx + 1}/{total}
                      </span>
                    </div>
                  )}

                  {/* Card Footer Info */}
                  <div className="absolute inset-x-4 bottom-4 text-start">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                      {dest.region}
                    </p>
                    <h2 className="mt-0.5 text-xl font-extrabold text-white drop-shadow">
                      {destName}
                    </h2>
                    {isCenter ? (
                      <>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-200/90">
                          {destSummary}
                        </p>
                        <div className="mt-2.5 flex items-center gap-1.5 text-[10px] font-medium text-slate-300/80">
                          <MapPin className="h-3 w-3 text-brand-accent" />
                          <span>
                            {dest.latitude.toFixed(4)}° N, {dest.longitude.toFixed(4)}° E
                          </span>
                        </div>
                      </>
                    ) : (
                      <p className="mt-1 text-[11px] text-slate-300">
                        {dest.elevationMeters.toLocaleString("en-US")} m
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Floating Glass Pill Dock (Rome Explorer Signature) */}
          <div className="glass-pill mt-3 flex items-center gap-3 rounded-full px-3 py-2 sm:gap-4 sm:px-4">
            <button
              type="button"
              onClick={isRtl ? goNext : goPrev}
              aria-label="Previous destination"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-3 pe-1">
              {active.heroImage ? (
                <img
                  src={active.heroImage}
                  alt={activeName}
                  className="h-9 w-9 rounded-full object-cover ring-2 ring-white/30"
                />
              ) : (
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br ${active.accentGradient} ring-2 ring-white/30`}
                >
                  <Mountain className="h-4 w-4 text-white" />
                </span>
              )}
              <div className="min-w-[115px] text-start">
                <p className="text-xs font-bold text-white">{activeName}</p>
                <p className="text-[11px] text-slate-300">
                  {active.region} • {active.elevationMeters} m
                </p>
              </div>
            </div>

            <div className="hidden items-center gap-1.5 sm:flex">
              {destinations.map((dest, idx) => (
                <button
                  key={dest.slug}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={pickLocalizedField(dest.nameI18n, locale)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex
                      ? "w-6 bg-brand-accent"
                      : "w-1.5 bg-white/35 hover:bg-white/60"
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={isRtl ? goPrev : goNext}
              aria-label="Next destination"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/25"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
