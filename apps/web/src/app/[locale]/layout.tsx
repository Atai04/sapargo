import {
  SUPPORTED_LOCALES,
  getDictionary,
  getTextDirection,
  isRtlLocale,
  isValidLocale,
  type SupportedLocale,
} from "@sapargo/i18n";
import { Volume2 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { AuthProvider } from "@/components/AuthProvider";
import { HeaderAuthControls } from "@/components/HeaderAuthControls";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { SaparGoLogo } from "@/components/SaparGoLogo";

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
        <header className="fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#060d18]/70 backdrop-blur-xl">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-2.5 sm:gap-3 sm:px-6 sm:py-3">
            <Link href={`/${locale}`} className="group flex shrink-0 items-center">
              <SaparGoLogo size="sm" />
            </Link>

            <nav className="hidden items-center gap-5 text-sm font-medium text-slate-200/90 lg:flex">
              <Link
                href={`/${locale}#destinations`}
                className="transition-colors hover:text-white"
              >
                {dict.nav.destinations}
              </Link>
              <Link
                href={`/${locale}#phrases`}
                className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-200 transition hover:bg-orange-500/25 hover:text-white"
              >
                <Volume2 className="h-3.5 w-3.5 text-brand-accent" />
                {dict.offlineKit.tabPhrases}
              </Link>
              <Link
                href={`/${locale}/offline-kit`}
                className="transition-colors hover:text-white"
              >
                {dict.nav.offlineKit}
              </Link>
              <Link
                href={`/${locale}/border-permit`}
                className="transition-colors hover:text-white"
              >
                {dict.nav.borderPermit}
              </Link>
              <Link
                href={`/${locale}/shared-4x4`}
                className="transition-colors hover:text-white"
              >
                {dict.nav.shared4x4}
              </Link>
              <Link
                href={`/${locale}/stays`}
                className="transition-colors hover:text-white"
              >
                {dict.nav.stays}
              </Link>
            </nav>

            <div className="flex items-center gap-2">
              <HeaderAuthControls locale={locale} />
              <LanguageSwitcher currentLocale={locale} />
            </div>
          </div>

          {/* Compact Navigation Bar for Mobile / Tablet */}
          <nav className="flex items-center gap-2 overflow-x-auto border-t border-white/10 px-4 py-2 text-xs font-semibold text-slate-200 lg:hidden">
            <Link
              href={`/${locale}#destinations`}
              className="shrink-0 rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              {dict.nav.destinations}
            </Link>
            <Link
              href={`/${locale}#phrases`}
              className="inline-flex shrink-0 items-center gap-1 rounded-full border border-orange-400/40 bg-orange-500/20 px-3 py-1 font-bold text-orange-200 hover:bg-orange-500/30"
            >
              <Volume2 className="h-3 w-3 text-brand-accent" />
              {dict.offlineKit.tabPhrases}
            </Link>
            <Link
              href={`/${locale}/offline-kit`}
              className="shrink-0 rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              {dict.nav.offlineKit}
            </Link>
            <Link
              href={`/${locale}/border-permit`}
              className="shrink-0 rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              {dict.nav.borderPermit}
            </Link>
            <Link
              href={`/${locale}/shared-4x4`}
              className="shrink-0 rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              {dict.nav.shared4x4}
            </Link>
            <Link
              href={`/${locale}/stays`}
              className="shrink-0 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3 py-1 font-bold text-emerald-200 hover:bg-emerald-500/25"
            >
              {dict.nav.stays}
            </Link>
            <Link
              href={`/${locale}/trips`}
              className="shrink-0 rounded-full bg-white/10 px-3 py-1 hover:bg-white/20"
            >
              {dict.nav.myTrips}
            </Link>
          </nav>
        </header>

        <main className="flex-1">{children}</main>

        <footer className="border-t border-white/10 bg-[#040912] py-8">
          <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 text-sm text-slate-400 sm:flex-row sm:items-center sm:px-6">
            <div>
              <span className="font-bold text-white">{dict.brand.name}</span>
              <span className="ms-2">{dict.brand.tagline}</span>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-slate-300">
                RTL-Ready ({dir.toUpperCase()})
              </span>
            </div>
          </div>
        </footer>
      </div>
    </AuthProvider>
  );
}
