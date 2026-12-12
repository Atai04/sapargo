import {
  SUPPORTED_LOCALES,
  getDictionary,
  isValidLocale,
  localizeRegion,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  FEATURED_DESTINATIONS,
  build2GisUrl,
  calculateSharedRideQuote,
} from "@sapargo/shared";
import {
  ArrowLeft,
  Car,
  Compass,
  MapPin,
  Mountain,
  Navigation,
  ShieldAlert,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BorderPermitGuideCard } from "@/components/BorderPermitGuideCard";
import { DestinationWeatherCard } from "@/components/DestinationWeatherCard";
import { DownloadGpxButton } from "@/components/DownloadGpxButton";
import { ReviewsSection } from "@/components/ReviewsSection";
import { loadDestinations } from "@/lib/destinations";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { locale: rawLocale, slug } = await params;
  if (!isValidLocale(rawLocale)) return {};
  const locale: SupportedLocale = rawLocale;
  const dest = FEATURED_DESTINATIONS.find((item) => item.slug === slug);
  if (!dest) return {};

  const name = pickLocalizedField(dest.nameI18n, locale);
  const summary = pickLocalizedField(dest.summaryI18n, locale);
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://sapargo.kg";

  return {
    title: `${name} (${dest.region}) — Offline Map, 4x4 & Guide`,
    description: summary,
    alternates: {
      canonical: `${baseUrl}/${locale}/destinations/${slug}`,
      languages: Object.fromEntries(
        SUPPORTED_LOCALES.map((code) => [code, `${baseUrl}/${code}/destinations/${slug}`]),
      ),
    },
    openGraph: {
      title: `${name} — SaparGo Kyrgyzstan`,
      description: summary,
      images: dest.heroImage ? [{ url: dest.heroImage }] : [],
    },
  };
}

export function generateStaticParams() {
  return SUPPORTED_LOCALES.flatMap((locale) =>
    FEATURED_DESTINATIONS.map((dest) => ({ locale, slug: dest.slug })),
  );
}

export default async function DestinationDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale: rawLocale, slug } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;
  const dict = getDictionary(locale);

  const { destinations } = await loadDestinations();
  const destination = destinations.find((item) => item.slug === slug);
  if (!destination) notFound();

  const name = pickLocalizedField(destination.nameI18n, locale);
  const tagline = pickLocalizedField(destination.taglineI18n, locale);
  const summary = pickLocalizedField(destination.summaryI18n, locale);

  return (
    <div className="pb-20">
      {/* Full-bleed Cinematic Hero Banner */}
      <section
        className={`relative flex min-h-[56vh] items-end overflow-hidden bg-gradient-to-br ${destination.accentGradient} pt-32 pb-12 lg:pt-28`}
      >
        {destination.heroImage ? (
          <img
            src={destination.heroImage}
            alt={name}
            className="animate-ken-burns absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-[#060d18]/45 to-[#060d18]/65" />

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4 text-start sm:px-6">
          <Link
            href={`/${locale}`}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
          >
            <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" />
            {dict.nav.destinations}
          </Link>

          <div className="mt-6 flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-teal-200">
              <MapPin className="h-3.5 w-3.5" />
              {localizeRegion(destination.region, locale)}
            </span>
            <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-white">
              <Mountain className="h-3.5 w-3.5 text-teal-300" />
              {destination.elevationMeters.toLocaleString("en-US")} m
            </span>
            <span className="glass-pill rounded-full px-3 py-1 text-emerald-300">
              {dict.destinations.roadStatus[destination.roadStatus]}
            </span>
          </div>

          <h1 className="mt-4 text-4xl font-black tracking-tight text-white sm:text-6xl">
            {name}
          </h1>
          <p className="mt-2 text-base font-semibold text-orange-300 sm:text-lg">
            {tagline}
          </p>
        </div>
      </section>

      {/* Dual-Photo Glass Details Section */}
      <section className="mx-auto -mt-4 max-w-6xl px-4 sm:px-6">
        <div className="glass-panel grid gap-6 rounded-[32px] p-5 sm:p-8 lg:grid-cols-12">
          <div
            className={`overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${destination.accentGradient} lg:col-span-5`}
          >
            {destination.cardImage ? (
              <img
                src={destination.cardImage}
                alt={`${name} gallery`}
                className="h-full min-h-[300px] w-full object-cover"
              />
            ) : (
              <div className="flex h-full min-h-[300px] flex-col items-center justify-center gap-2 p-6 text-center">
                <Mountain className="h-16 w-16 text-white/30" />
                <p className="text-xs font-semibold text-slate-300">
                  {localizeRegion(destination.region, locale)} • {destination.elevationMeters.toLocaleString("en-US")} m
                </p>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-between text-start lg:col-span-7">
            <div>
              <p className="text-base leading-relaxed text-slate-200">{summary}</p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-bold text-teal-200">
                    <Compass className="h-4 w-4" />
                    {t(locale, "destinations.offlineSize", {
                      size: destination.offlineBundleSizeMb,
                    })}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-400">
                    GPS: {destination.latitude.toFixed(4)}° N,{" "}
                    {destination.longitude.toFixed(4)}° E
                  </p>
                  <p className="mt-1 text-xs text-slate-300">
                    {dict.destinations.vehicle[destination.vehicleRequirement]}
                  </p>
                </div>

                <Link
                  href={`/${locale}/shared-4x4?destination=${encodeURIComponent(destination.slug)}`}
                  className="group rounded-2xl border border-orange-400/25 bg-orange-500/10 p-4 transition hover:border-brand-accent/60 hover:bg-orange-500/15"
                >
                  <div className="flex items-center gap-2 text-sm font-bold text-white">
                    <Car className="h-4 w-4 text-brand-accent" />
                    {dict.hero.ctaRides}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-300">
                    {dict.destinations.vehicle[destination.vehicleRequirement]}
                  </p>
                </Link>
              </div>

              {/* Live Mountain Weather (Open-Meteo, zero API key, 30-min cache) */}
              <DestinationWeatherCard
                latitude={destination.latitude}
                longitude={destination.longitude}
                elevationMeters={destination.elevationMeters}
                locale={locale}
              />

              {/* GPX Waypoints list */}
              <div className="mt-5 grid gap-2 sm:grid-cols-2">
                {destination.waypoints.map((wp) => (
                  <div
                    key={wp.name}
                    className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-white">{wp.name}</p>
                      <p className="text-[10px] text-slate-400">
                        {dict.offlineKit.waypointTypes[wp.kind]}
                      </p>
                    </div>
                    <span className="font-semibold text-teal-200">
                      {wp.elevationMeters.toLocaleString("en-US")} m
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-6">
              {destination.requiresBorderPermit ? (
                <div className="inline-flex items-center gap-2 rounded-xl border border-orange-400/30 bg-orange-500/15 px-3.5 py-2 text-xs font-bold text-orange-200">
                  <ShieldAlert className="h-4 w-4" />
                  {dict.destinations.requiresPermit} ({destination.permitZoneCode})
                </div>
              ) : (
                <span className="text-xs font-semibold text-emerald-300">
                  {dict.destinations.noPermit}
                </span>
              )}

              <div className="flex flex-wrap gap-2.5">
                <a
                  href={build2GisUrl(
                    destination.latitude,
                    destination.longitude,
                    destination.nameI18n.ru ?? destination.nameI18n.en,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#19B22E] px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-emerald-500/25 transition hover:bg-[#159926]"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  {dict.staysPage.open2Gis}
                </a>
                <DownloadGpxButton
                  destination={destination}
                  label={dict.offlineKit.downloadGpx}
                />
                {destination.requiresBorderPermit && (
                  <Link
                    href={`/${locale}/border-permit`}
                    className="rounded-full bg-brand-accent px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark"
                  >
                    {dict.hero.ctaPermit}
                  </Link>
                )}
                <Link
                  href={`/${locale}/shared-4x4`}
                  className="glass-pill rounded-full px-5 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  {dict.hero.ctaRides}
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* If this destination requires a Border Permit, show Official Portal Link + Required Docs + SaparGo Concierge right here */}
        {destination.requiresBorderPermit && (
          <div className="mt-6">
            <BorderPermitGuideCard
              locale={locale}
              zoneHint={destination.permitZoneCode ?? name}
            />
          </div>
        )}
      </section>

      {/* Traveler Reviews & Ratings for this Destination */}
      <ReviewsSection
        locale={locale}
        targetType="destination"
        targetSlug={destination.slug}
      />
    </div>
  );
}
