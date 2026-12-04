import { getDictionary, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { Car, Compass, FileCheck2, Tent } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HomeAudioPhrasesSection } from "@/components/HomeAudioPhrasesSection";
import { ReviewsSection } from "@/components/ReviewsSection";
import { SpatialGlassShowcase } from "@/components/SpatialGlassShowcase";
import { SpatialHeroExplorer } from "@/components/SpatialHeroExplorer";
import { loadDestinations } from "@/lib/destinations";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;
  const dict = getDictionary(locale);

  const { destinations } = await loadDestinations();
  const heroDestinations = destinations.filter((d) => Boolean(d.heroImage && d.cardImage));

  return (
    <div>
      {/* 1. Cinematic Wisata Hero + Rome Explorer 3D Coverflow (Real Photo Pairs) */}
      <SpatialHeroExplorer
        locale={locale}
        destinations={heroDestinations.length > 0 ? heroDestinations : destinations}
      />

      {/* 2. Quick-Access Kyrgyz & Russian Studio Audio Phrases (1-Tap Offline Play) */}
      <HomeAudioPhrasesSection locale={locale} />

      {/* 3. Doha Explorer Spatial Glassmorphism Showcase (All 12 Kyrgyzstan Routes) */}
      <SpatialGlassShowcase locale={locale} destinations={destinations} />

      {/* 4. Four-Module Conversion Funnel (Frosted Glass Cards) */}
      <section className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <Link
            href={`/${locale}/offline-kit`}
            className="glass-panel group rounded-3xl p-6 text-start transition duration-300 hover:-translate-y-1.5 hover:border-emerald-400/40"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/30">
              <Compass className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-bold text-white group-hover:text-emerald-200">
              {dict.modules.offlineTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {dict.modules.offlineDesc}
            </p>
          </Link>

          <Link
            href={`/${locale}/border-permit`}
            className="glass-panel group rounded-3xl p-6 text-start transition duration-300 hover:-translate-y-1.5 hover:border-brand-accent/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-accent/20 text-orange-300 ring-1 ring-orange-400/30">
              <FileCheck2 className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-bold text-white group-hover:text-orange-200">
              {dict.modules.permitTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {dict.modules.permitDesc}
            </p>
          </Link>

          <Link
            href={`/${locale}/shared-4x4`}
            className="glass-panel group rounded-3xl p-6 text-start transition duration-300 hover:-translate-y-1.5 hover:border-teal-400/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-200 ring-1 ring-teal-400/30">
              <Car className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-bold text-white group-hover:text-teal-200">
              {dict.modules.ridesTitle}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {dict.modules.ridesDesc}
            </p>
          </Link>

          <Link
            href={`/${locale}/stays`}
            className="glass-panel group rounded-3xl p-6 text-start transition duration-300 hover:-translate-y-1.5 hover:border-amber-400/50"
          >
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/30">
              <Tent className="h-6 w-6" />
            </div>
            <h2 className="mt-5 text-lg font-bold text-white group-hover:text-amber-200">
              {dict.nav.stays}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              {dict.staysPage.subtitle}
            </p>
          </Link>
        </div>
      </section>

      {/* 5. Verified Traveler Reviews & App Ratings */}
      <ReviewsSection locale={locale} targetType="app" targetSlug="sapargo-app" />
    </div>
  );
}
