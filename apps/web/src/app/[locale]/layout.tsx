import {
  SUPPORTED_LOCALES,
  getDictionary,
  getTextDirection,
  isRtlLocale,
  isValidLocale,
  type SupportedLocale,
} from "@sapargo/i18n";
import { PlaneLanding } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { CartProvider } from "@/components/CartProvider";
import { CurrencyProvider, CurrencySwitcher } from "@/components/CurrencyProvider";
import { FavoritesProvider } from "@/components/FavoritesProvider";
import { HeaderAuthControls } from "@/components/HeaderAuthControls";
import { HeaderMarketplaceBadges } from "@/components/HeaderMarketplaceBadges";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { MobileBottomNav } from "@/components/MobileBottomNav";
import { SaparGoLogo } from "@/components/SaparGoLogo";
import { SupportChatbot } from "@/components/SupportChatbot";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) {
    notFound();
  }

  const locale: SupportedLocale = rawLocale;
  const dir = getTextDirection(locale);
  const dict = getDictionary(locale);
  const toursNavLabel: Record<SupportedLocale, string> = {
    tr: "Grup Turları",
    en: "Group Tours",
    ru: "Групповые туры",
    ky: "Топтук турлар",
    ar: "جولات جماعية",
    ko: "그룹 투어",
  };
  const companyNavLabel: Record<SupportedLocale, string> = {
    tr: "Tur Şirketi Hesabı",
    en: "Tour Company",
    ru: "Для туркомпаний",
    ky: "Туркомпаниялар",
    ar: "حساب شركة سياحة",
    ko: "투어 회사 계정",
  };
  const toursLabel = toursNavLabel[locale] ?? toursNavLabel.en;
  const companyLabel = companyNavLabel[locale] ?? companyNavLabel.en;
  const airportNavLabel: Record<SupportedLocale, string> = {
    tr: "Manas Transfer",
    en: "Airport Taxi",
    ru: "Трансфер Манас",
    ky: "Манас трансфер",
    ar: "توصيل المطار",
    ko: "마나스 공항 픽업",
  };
  const airportLabel = airportNavLabel[locale] ?? airportNavLabel.en;

  return (
    <AuthProvider locale={locale}>
      <CurrencyProvider>
      <FavoritesProvider>
      <CartProvider>
      <div
        dir={dir}
        lang={locale}
        className={`min-h-screen flex flex-col overflow-x-clip bg-[#060d18] text-slate-50 ${
          isRtlLocale(locale) ? "font-arabic" : "font-sans"
        }`}
      >
        <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#060d18]/75 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-2.5 sm:px-6 sm:py-3">
            <Link href={`/${locale}`} className="group flex shrink-0 items-center">
              <SaparGoLogo size="sm" />
            </Link>

            {/* Clean 4-Link Core Desktop Navigation (Focused Business Flows) */}
            <nav className="hidden h-9 items-center gap-0.5 rounded-full border border-white/15 bg-white/[0.06] p-1 backdrop-blur-xl lg:flex">
              <Link
                href={`/${locale}/tours`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-orange-200 transition hover:bg-white/12 hover:text-white"
              >
                {toursLabel}
              </Link>
              <Link
                href={`/${locale}/airport-transfer`}
                className="inline-flex h-full items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-sky-200 transition hover:bg-white/12 hover:text-white"
              >
                <PlaneLanding className="h-3.5 w-3.5 shrink-0 text-sky-300" />
                {airportLabel}
              </Link>
              <Link
                href={`/${locale}/border-permit`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
              >
                {dict.nav.borderPermit}
              </Link>
              <Link
                href={`/${locale}/offline-kit`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-emerald-200 transition hover:bg-white/12 hover:text-white"
              >
                {dict.nav.offlineKit}
              </Link>
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <HeaderMarketplaceBadges locale={locale} />
              <HeaderAuthControls locale={locale} />
              <CurrencySwitcher />
              <LanguageSwitcher currentLocale={locale} />
            </div>
          </div>

          {/* Clean 4-Link Scrollable Navigation Strip for Tablet/Mobile */}
          <nav className="flex items-center gap-1.5 overflow-x-auto border-t border-white/10 px-4 py-2 text-xs font-semibold text-slate-200 lg:hidden">
            <Link
              href={`/${locale}/tours`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-orange-400/30 bg-orange-500/15 px-3 text-orange-200 transition hover:bg-orange-500/25"
            >
              {toursLabel}
            </Link>
            <Link
              href={`/${locale}/airport-transfer`}
              className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-sky-400/25 bg-sky-500/15 px-3 text-sky-200 transition hover:bg-sky-500/25"
            >
              <PlaneLanding className="h-3 w-3 shrink-0 text-sky-300" />
              {airportLabel}
            </Link>
            <Link
              href={`/${locale}/border-permit`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15"
            >
              {dict.nav.borderPermit}
            </Link>
            <Link
              href={`/${locale}/offline-kit`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-emerald-400/20 bg-emerald-500/10 px-3 text-emerald-200 transition hover:bg-emerald-500/20"
            >
              {dict.nav.offlineKit}
            </Link>
            <Link
              href={`/${locale}/company`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15"
            >
              {companyLabel}
            </Link>
          </nav>
        </header>

        <main className="flex-1 pb-16 lg:pb-0">{children}</main>
        <SupportChatbot locale={locale} />
        <MobileBottomNav locale={locale} />

        <footer className="border-t border-white/10 bg-[#040912] py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-sm text-slate-400 sm:flex-row sm:items-center sm:px-6">
            <div>
              <span className="font-bold text-white">{dict.brand.name}</span>
              <span className="ms-2">{dict.brand.tagline}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <Link
                href={`/${locale}/airport-transfer`}
                className="text-sky-300 transition hover:text-sky-200"
              >
                ✈️ {airportLabel}
              </Link>
              <Link
                href={`/${locale}/offline-kit`}
                className="text-slate-300 transition hover:text-white"
              >
                🗺️ {dict.nav.offlineKit}
              </Link>
              <Link
                href={`/${locale}/company`}
                className="text-orange-300 transition hover:text-orange-200"
              >
                🏢 {companyLabel}
              </Link>
              <Link
                href={`/${locale}/partner`}
                className="text-emerald-300 transition hover:text-emerald-200"
              >
                🚙 {dict.partnerPage.roleDriver}
              </Link>
              <Link
                href={`/${locale}/legal`}
                className="text-slate-300 transition hover:text-white"
              >
                🛡️ {dict.legalPage.linkLabel}
              </Link>
            </div>
          </div>
        </footer>
      </div>
      </CartProvider>
      </FavoritesProvider>
      </CurrencyProvider>
    </AuthProvider>
  );
}
