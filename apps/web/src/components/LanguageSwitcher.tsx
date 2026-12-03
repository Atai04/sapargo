"use client";

import { LOCALE_METADATA, SUPPORTED_LOCALES, type SupportedLocale } from "@sapargo/i18n";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface LanguageSwitcherProps {
  currentLocale: SupportedLocale;
}

export function LanguageSwitcher({ currentLocale }: LanguageSwitcherProps) {
  const pathname = usePathname();

  function buildLocaleHref(targetLocale: SupportedLocale): string {
    if (!pathname) return `/${targetLocale}`;
    const segments = pathname.split("/");
    if (segments.length > 1) {
      segments[1] = targetLocale;
      return segments.join("/") || `/${targetLocale}`;
    }
    return `/${targetLocale}`;
  }

  return (
    <div
      className="flex shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-white/10 p-0.5 backdrop-blur-xl sm:gap-1 sm:p-1"
      role="navigation"
      aria-label="Language switcher"
    >
      {SUPPORTED_LOCALES.map((code) => {
        const meta = LOCALE_METADATA[code];
        const isActive = code === currentLocale;
        return (
          <Link
            key={code}
            href={buildLocaleHref(code)}
            className={`rounded-full px-1.5 py-1 text-[10px] font-bold transition-all sm:px-2.5 sm:text-xs ${
              isActive
                ? "bg-brand-accent text-white shadow-sm shadow-brand-accent/40"
                : "text-slate-200/80 hover:bg-white/15 hover:text-white"
            }`}
            title={meta.nativeName}
          >
            {code.toUpperCase()}
          </Link>
        );
      })}
    </div>
  );
}
