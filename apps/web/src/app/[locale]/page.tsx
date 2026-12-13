import { discoveryMetadata } from "@/lib/discovery-seo";
import { ServiceLinks } from "@/components/ServiceLinks";
import { getDictionary, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { ArrowUpRight, BriefcaseBusiness } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { GlobalSearchBar } from "@/components/GlobalSearchBar";
import { GuidedStartBar } from "@/components/GuidedStartBar";
import { ReviewsSection } from "@/components/ReviewsSection";
import { SpatialGlassShowcase } from "@/components/SpatialGlassShowcase";
import { SpatialHeroExplorer } from "@/components/SpatialHeroExplorer";
import { loadDestinations } from "@/lib/destinations";

export const generateMetadata = discoveryMetadata(false);

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;
  const dict = getDictionary(locale);

  const businessCtaByLocale: Record<SupportedLocale, string> = {
    tr: "İşletme Hesabı Aç",
    en: "Open Business Account",
    ru: "Открыть бизнес-аккаунт",
    ky: "Ишкер аккаунтун ачуу",
    ar: "افتح حساب عمل",
    ko: "비즈니스 계정 열기",
  };
  const businessCta = businessCtaByLocale[locale] ?? businessCtaByLocale.en;

  const { destinations } = await loadDestinations();
  const heroDestinations = destinations.filter((d) => Boolean(d.heroImage && d.cardImage));

  return (
    <div>
      {/* 1. Cinematic Kyrgyzstan Hero */}
      <SpatialHeroExplorer
        locale={locale}
        destinations={heroDestinations.length > 0 ? heroDestinations : destinations}
      />

      {/* 2. Global Marketplace Search Bar */}
      <GlobalSearchBar locale={locale} />
      <ServiceLinks locale={locale} />

      {/* 3. Guided 1-Tap Start Bar + 3-Step Trust Flow */}
      <GuidedStartBar locale={locale} />

      {/* 3. Featured Kyrgyzstan Destinations (12 Iconic Routes) */}
      <SpatialGlassShowcase locale={locale} destinations={destinations} />

      {/* 4. Verified Traveler Reviews & App Ratings */}
      <ReviewsSection locale={locale} targetType="app" targetSlug="sapargo-app" />

      {/* 5. Subtle Dedicated Partner Strip (Separated from Tourist Funnel) */}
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

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/${locale}/company`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-brand-accent-dark"
            >
              🏢 {businessCta}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
            <Link
              href={`/${locale}/partner`}
              className="inline-flex shrink-0 items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-5 py-2.5 text-xs font-extrabold text-emerald-200 transition hover:bg-emerald-500/35"
            >
              {dict.guidedFlow.partnerStripCta}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
