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
      className="flex h-8 shrink-0 items-center gap-0.5 rounded-full border border-white/15 bg-white/[0.08] p-1 backdrop-blur-xl sm:h-9"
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
            className={`inline-flex h-full items-center whitespace-nowrap rounded-full px-1.5 text-[10px] font-bold transition-all sm:px-2.5 sm:text-xs ${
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
