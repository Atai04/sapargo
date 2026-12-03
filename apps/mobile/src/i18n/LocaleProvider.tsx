import {
  DEFAULT_LOCALE,
  getDictionary,
  getTextDirection,
  isRtlLocale,
  resolveLocale,
  t as translate,
  type Dictionary,
  type SupportedLocale,
  type TextDirection,
  type TranslationKey,
} from "@sapargo/i18n";
import * as Localization from "expo-localization";
import React, { createContext, useContext, useEffect, useMemo, useState } from "react";
import { I18nManager } from "react-native";

interface LocaleContextValue {
  locale: SupportedLocale;
  setLocale: (next: SupportedLocale) => void;
  dict: Dictionary;
  dir: TextDirection;
  isRtl: boolean;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function detectDeviceLocale(): SupportedLocale {
  try {
    const locales = Localization.getLocales();
    const first = locales[0]?.languageCode;
    return resolveLocale(first);
  } catch {
    return DEFAULT_LOCALE;
  }
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<SupportedLocale>(() => detectDeviceLocale());

  const isRtl = isRtlLocale(locale);
  const dir = getTextDirection(locale);

  useEffect(() => {
    // Ensure native RTL support is allowed; full native flip applies on reload when switching ar <-> ltr
    if (!I18nManager.isRTL && isRtl) {
      I18nManager.allowRTL(true);
    }
  }, [isRtl]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale: setLocaleState,
      dict: getDictionary(locale),
      dir,
      isRtl,
      t: (key, params) => translate(locale, key, params),
    }),
    [locale, dir, isRtl],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return ctx;
}
