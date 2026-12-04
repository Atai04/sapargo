import { getDictionary, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Car,
  Compass,
  FileCheck2,
  Globe2,
  Snowflake,
  Sparkles,
  Tent,
} from "lucide-react";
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

      {/* 4.5 Phase 3 Spotlight Row: AI Trip Planner + Winter Ski & Hot Springs */}
      <section className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-2">
          <Link
            href={`/${locale}/planner`}
            className="glass-panel group flex flex-col justify-between gap-5 rounded-[28px] border-orange-400/30 bg-gradient-to-br from-[#0F4C5C]/45 via-[#071525]/85 to-[#E36414]/20 p-6 text-start transition hover:-translate-y-0.5 hover:border-brand-accent/60 sm:p-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-1 text-[11px] font-bold text-orange-200">
                <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
                {dict.plannerPage.badge}
              </span>
              <h2 className="mt-3 text-2xl font-black text-white">
                {dict.plannerPage.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.plannerPage.subtitle}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-brand-accent/30 transition group-hover:bg-brand-accent-dark">
              {dict.plannerPage.generateBtn}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={`/${locale}/winter`}
            className="glass-panel group flex flex-col justify-between gap-5 rounded-[28px] border-sky-400/30 bg-gradient-to-br from-[#0C2D48]/60 via-[#071525]/85 to-[#38BDF8]/15 p-6 text-start transition hover:-translate-y-0.5 hover:border-sky-300/60 sm:p-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/35 bg-sky-500/15 px-3 py-1 text-[11px] font-bold text-sky-200">
                <Snowflake className="h-3.5 w-3.5 text-sky-300" />
                {dict.winterPage.badge}
              </span>
              <h2 className="mt-3 text-2xl font-black text-white">
                {dict.winterPage.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.winterPage.subtitle}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-sky-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-sky-400/25 transition group-hover:bg-sky-300">
              {dict.winterPage.bookWinter}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={`/${locale}/central-asia`}
            className="glass-panel group flex flex-col justify-between gap-5 rounded-[28px] border-teal-400/30 bg-gradient-to-br from-[#0A2F35]/60 via-[#071525]/85 to-[#14B8A6]/15 p-6 text-start transition hover:-translate-y-0.5 hover:border-teal-300/60 sm:p-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3 py-1 text-[11px] font-bold text-teal-200">
                <Globe2 className="h-3.5 w-3.5 text-teal-300" />
                {dict.centralAsiaPage.badge}
              </span>
              <h2 className="mt-3 text-2xl font-black text-white">
                {dict.centralAsiaPage.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.centralAsiaPage.subtitle}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-teal-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-teal-400/25 transition group-hover:bg-teal-300">
              {dict.centralAsiaPage.filterTajikistan} &amp; {dict.centralAsiaPage.filterKazakhstan}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          <Link
            href={`/${locale}/partner`}
            className="glass-panel group flex flex-col justify-between gap-5 rounded-[28px] border-emerald-400/30 bg-gradient-to-br from-[#0B2A22]/60 via-[#071525]/85 to-[#10B981]/15 p-6 text-start transition hover:-translate-y-0.5 hover:border-emerald-300/60 sm:p-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 text-[11px] font-bold text-emerald-200">
                <BriefcaseBusiness className="h-3.5 w-3.5 text-emerald-300" />
                {dict.partnerPage.badge}
              </span>
              <h2 className="mt-3 text-2xl font-black text-white">
                {dict.partnerPage.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.partnerPage.subtitle}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-xs font-extrabold text-slate-950 shadow-lg shadow-emerald-400/25 transition group-hover:bg-emerald-300">
              {dict.partnerPage.roleDriver} / {dict.partnerPage.roleHost}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>
        </div>
      </section>

      {/* 5. Verified Traveler Reviews & App Ratings */}
      <ReviewsSection locale={locale} targetType="app" targetSlug="sapargo-app" />
    </div>
  );
}
