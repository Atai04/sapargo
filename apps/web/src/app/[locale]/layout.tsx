import {
  SUPPORTED_LOCALES,
  getDictionary,
  getTextDirection,
  isRtlLocale,
  isValidLocale,
  type SupportedLocale,
} from "@sapargo/i18n";
import { Sparkles } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { HeaderAuthControls } from "@/components/HeaderAuthControls";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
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

  return (
    <AuthProvider locale={locale}>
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

            {/* Clean 5-Link Core Desktop Navigation */}
            <nav className="hidden h-9 items-center gap-0.5 rounded-full border border-white/15 bg-white/[0.06] p-1 backdrop-blur-xl lg:flex">
              <Link
                href={`/${locale}#destinations`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
              >
                {dict.nav.destinations}
              </Link>
              <Link
                href={`/${locale}/shared-4x4`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
              >
                {dict.nav.shared4x4}
              </Link>
              <Link
                href={`/${locale}/border-permit`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
              >
                {dict.nav.borderPermit}
              </Link>
              <Link
                href={`/${locale}/stays`}
                className="inline-flex h-full items-center whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-slate-200 transition hover:bg-white/12 hover:text-white"
              >
                {dict.nav.stays}
              </Link>
              <Link
                href={`/${locale}/planner`}
                className="inline-flex h-full items-center gap-1 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold text-orange-200 transition hover:bg-white/12 hover:text-white"
              >
                <Sparkles className="h-3 w-3 shrink-0 text-brand-accent" />
                {dict.nav.planner}
              </Link>
            </nav>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <HeaderAuthControls locale={locale} />
              <LanguageSwitcher currentLocale={locale} />
            </div>
          </div>

          {/* Clean 5-Link Scrollable Navigation Strip for Tablet/Mobile */}
          <nav className="flex items-center gap-1.5 overflow-x-auto border-t border-white/10 px-4 py-2 text-xs font-semibold text-slate-200 lg:hidden">
            <Link
              href={`/${locale}#destinations`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15"
            >
              {dict.nav.destinations}
            </Link>
            <Link
              href={`/${locale}/shared-4x4`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15"
            >
              {dict.nav.shared4x4}
            </Link>
            <Link
              href={`/${locale}/border-permit`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15"
            >
              {dict.nav.borderPermit}
            </Link>
            <Link
              href={`/${locale}/stays`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15"
            >
              {dict.nav.stays}
            </Link>
            <Link
              href={`/${locale}/planner`}
              className="inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 text-orange-200 transition hover:bg-white/15"
            >
              <Sparkles className="h-3 w-3 shrink-0 text-brand-accent" />
              {dict.nav.planner}
            </Link>
            <Link
              href={`/${locale}/trips`}
              className="inline-flex h-7 shrink-0 items-center whitespace-nowrap rounded-full border border-white/10 bg-white/[0.07] px-3 transition hover:bg-white/15 sm:hidden"
            >
              {dict.nav.myTrips}
            </Link>
          </nav>
        </header>

        <main className="flex-1">{children}</main>
        <SupportChatbot locale={locale} />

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
                ✈️ Manas FRU Transfer
              </Link>
              <Link
                href={`/${locale}/offline-kit`}
                className="text-slate-300 transition hover:text-white"
              >
                🗺️ {dict.nav.offlineKit}
              </Link>
              <Link
                href={`/${locale}/winter`}
                className="text-slate-300 transition hover:text-white"
              >
                ❄️ {dict.winterPage.filterSki}
              </Link>
              <Link
                href={`/${locale}/central-asia`}
                className="text-slate-300 transition hover:text-white"
              >
                🌍 {dict.centralAsiaPage.filterTajikistan} &amp; KZ
              </Link>
              <Link
                href={`/${locale}/partner`}
                className="text-emerald-300 transition hover:text-emerald-200"
              >
                🚙 {dict.partnerPage.roleDriver} / {dict.partnerPage.roleHost}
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
    </AuthProvider>
  );
}
