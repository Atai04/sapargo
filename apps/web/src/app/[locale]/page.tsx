import { getDictionary, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Compass,
  Globe2,
  Snowflake,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GuidedStartBar } from "@/components/GuidedStartBar";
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
      {/* 1. Cinematic Kyrgyzstan Hero */}
      <SpatialHeroExplorer
        locale={locale}
        destinations={heroDestinations.length > 0 ? heroDestinations : destinations}
      />

      {/* 2. Guided 1-Tap Start Bar + 3-Step Trust Flow */}
      <GuidedStartBar locale={locale} />

      {/* 3. Featured Kyrgyzstan Destinations (12 Iconic Routes) */}
      <SpatialGlassShowcase locale={locale} destinations={destinations} />

      {/* 4. Focused AI Trip Planner Spotlight + Compact Secondary Channels */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-12">
          {/* Primary Spotlight: AI Trip Planner */}
          <Link
            href={`/${locale}/planner`}
            className="glass-panel group flex flex-col justify-between gap-5 rounded-[28px] border-orange-400/30 bg-gradient-to-br from-[#0F4C5C]/45 via-[#071525]/85 to-[#E36414]/20 p-6 text-start transition hover:-translate-y-0.5 hover:border-brand-accent/60 sm:p-7 lg:col-span-7"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-1 text-[11px] font-bold text-orange-200">
                <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
                {dict.plannerPage.badge}
              </span>
              <h2 className="mt-3 text-2xl font-black text-white sm:text-3xl">
                {dict.plannerPage.title}
              </h2>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.plannerPage.subtitle}
              </p>
            </div>

            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-extrabold text-white shadow-lg shadow-brand-accent/30 transition group-hover:bg-brand-accent-dark">
              {dict.plannerPage.generateBtn}
              <ArrowUpRight className="h-4 w-4" />
            </span>
          </Link>

          {/* Compact Secondary Channels (Offline Kit, Winter Ski, Central Asia) */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            <div className="px-1 text-[11px] font-black uppercase tracking-[0.18em] text-slate-400">
              {dict.guidedFlow.moreTitle}
            </div>

            <Link
              href={`/${locale}/offline-kit`}
              className="glass-panel group flex items-center justify-between gap-4 rounded-2xl border-emerald-400/20 p-4 text-start transition hover:border-emerald-400/50"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
                  <Compass className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">
                    {dict.modules.offlineTitle}
                  </div>
                  <div className="text-xs text-slate-400">{dict.guidedFlow.offlineShort}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-emerald-300" />
            </Link>

            <Link
              href={`/${locale}/winter`}
              className="glass-panel group flex items-center justify-between gap-4 rounded-2xl border-sky-400/20 p-4 text-start transition hover:border-sky-300/50"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-500/15 text-sky-300 ring-1 ring-sky-400/30">
                  <Snowflake className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">{dict.winterPage.title}</div>
                  <div className="text-xs text-slate-400">{dict.winterPage.filterSki}</div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-sky-300" />
            </Link>

            <Link
              href={`/${locale}/central-asia`}
              className="glass-panel group flex items-center justify-between gap-4 rounded-2xl border-teal-400/20 p-4 text-start transition hover:border-teal-300/50"
            >
              <div className="flex items-center gap-3.5">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/30">
                  <Globe2 className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">
                    {dict.centralAsiaPage.title}
                  </div>
                  <div className="text-xs text-slate-400">
                    {dict.centralAsiaPage.filterTajikistan} &amp;{" "}
                    {dict.centralAsiaPage.filterKazakhstan}
                  </div>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-teal-300" />
            </Link>
          </div>
        </div>
      </section>

      {/* 5. Verified Traveler Reviews & App Ratings */}
      <ReviewsSection locale={locale} targetType="app" targetSlug="sapargo-app" />

      {/* 6. Subtle Dedicated Partner Strip (Separated from Tourist Funnel) */}
      <section className="mx-auto max-w-7xl px-4 pb-12 pt-2 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-400/20 bg-emerald-950/20 px-6 py-5 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
              <BriefcaseBusiness className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-white">
                {dict.guidedFlow.partnerStripTitle}
              </div>
              <div className="text-xs text-slate-400">{dict.partnerPage.badge}</div>
            </div>
          </div>

          <Link
            href={`/${locale}/partner`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-5 py-2.5 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/35"
          >
            {dict.guidedFlow.partnerStripCta}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
