"use client";

import { LOCALE_METADATA, SUPPORTED_LOCALES, type SupportedLocale } from "@sapargo/i18n";
import { Check, ChevronDown, Globe } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface LanguageSwitcherProps {
  currentLocale: SupportedLocale;
}

export function LanguageSwitcher({ currentLocale }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function handleOutsideClick(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  function buildLocaleHref(targetLocale: SupportedLocale): string {
    if (!pathname) return `/${targetLocale}`;
    const segments = pathname.split("/");
    if (segments.length > 1) {
      segments[1] = targetLocale;
      return segments.join("/") || `/${targetLocale}`;
    }
    return `/${targetLocale}`;
  }

  const currentMeta = LOCALE_METADATA[currentLocale];

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Language switcher"
        className="inline-flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.08] px-2.5 text-xs font-bold text-white backdrop-blur-xl transition hover:border-white/30 hover:bg-white/15 sm:h-9 sm:px-3"
      >
        <Globe className="h-3.5 w-3.5 text-teal-300" />
        <span className="hidden text-xs sm:inline">{currentMeta.flag}</span>
        <span>{currentLocale.toUpperCase()}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-300 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute end-0 top-full z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-white/20 bg-[#071424]/95 p-1.5 shadow-2xl backdrop-blur-2xl"
        >
          {SUPPORTED_LOCALES.map((code) => {
            const meta = LOCALE_METADATA[code];
            const isActive = code === currentLocale;
            return (
              <Link
                key={code}
                href={buildLocaleHref(code)}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                  isActive
                    ? "bg-brand-accent/20 text-white"
                    : "text-slate-200 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="flex items-center gap-2">
                  <span className="text-sm">{meta.flag}</span>
                  <span>{meta.nativeName}</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="text-[10px] font-bold uppercase text-slate-400">
                    {code}
                  </span>
                  {isActive && <Check className="h-3.5 w-3.5 text-brand-accent" />}
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
