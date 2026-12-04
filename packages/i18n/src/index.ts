import ar from "./locales/ar.json" with { type: "json" };
import en from "./locales/en.json" with { type: "json" };
import ko from "./locales/ko.json" with { type: "json" };
import ky from "./locales/ky.json" with { type: "json" };
import ru from "./locales/ru.json" with { type: "json" };
import tr from "./locales/tr.json" with { type: "json" };

export const SUPPORTED_LOCALES = ["en", "ru", "tr", "ky", "ar", "ko"] as const;
export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: SupportedLocale = "en";
export const RTL_LOCALES: readonly SupportedLocale[] = ["ar"];

export type TextDirection = "ltr" | "rtl";

export interface LocaleMetadata {
  code: SupportedLocale;
  nativeName: string;
  englishName: string;
  dir: TextDirection;
  flag: string;
}

export const LOCALE_METADATA: Record<SupportedLocale, LocaleMetadata> = {
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    dir: "ltr",
    flag: "🇬🇧",
  },
  ru: {
    code: "ru",
    nativeName: "Русский",
    englishName: "Russian",
    dir: "ltr",
    flag: "🇷🇺",
  },
  tr: {
    code: "tr",
    nativeName: "Türkçe",
    englishName: "Turkish",
    dir: "ltr",
    flag: "🇹🇷",
  },
  ky: {
    code: "ky",
    nativeName: "Кыргызча",
    englishName: "Kyrgyz",
    dir: "ltr",
    flag: "🇰🇬",
  },
  ar: {
    code: "ar",
    nativeName: "العربية",
    englishName: "Arabic",
    dir: "rtl",
    flag: "🇦🇪",
  },
  ko: {
    code: "ko",
    nativeName: "한국어",
    englishName: "Korean",
    dir: "ltr",
    flag: "🇰🇷",
  },
};

export type Dictionary = typeof en;

const DICTIONARIES: Record<SupportedLocale, Dictionary> = {
  en,
  ru,
  tr,
  ky,
  ar,
  ko,
};

export function isValidLocale(value: string | undefined | null): value is SupportedLocale {
  if (!value) return false;
  return (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function resolveLocale(value: string | undefined | null): SupportedLocale {
  if (!value) return DEFAULT_LOCALE;
  const normalized = value.toLowerCase().split("-")[0];
  return isValidLocale(normalized) ? normalized : DEFAULT_LOCALE;
}

export function isRtlLocale(locale: SupportedLocale): boolean {
  return RTL_LOCALES.includes(locale);
}

export function getTextDirection(locale: SupportedLocale): TextDirection {
  return isRtlLocale(locale) ? "rtl" : "ltr";
}

export function getDictionary(locale: SupportedLocale): Dictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES[DEFAULT_LOCALE];
}

type NestedKeyOf<T> = T extends object
  ? {
      [K in Extract<keyof T, string>]: T[K] extends object
        ? `${K}.${NestedKeyOf<T[K]>}`
        : K;
    }[Extract<keyof T, string>]
  : never;

export type TranslationKey = NestedKeyOf<Dictionary>;

export function t(
  locale: SupportedLocale,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const dict = getDictionary(locale);
  const segments = key.split(".");
  let current: unknown = dict;

  for (const segment of segments) {
    if (current && typeof current === "object" && segment in current) {
      current = (current as Record<string, unknown>)[segment];
    } else {
      current = undefined;
      break;
    }
  }

  let result = typeof current === "string" ? current : key;

  if (params) {
    for (const [paramKey, paramValue] of Object.entries(params)) {
      result = result.replaceAll(`{${paramKey}}`, String(paramValue));
    }
  }

  return result;
}

export type LocalizedRecord = Partial<Record<SupportedLocale | "ko", string>> & {
  en?: string;
};

/**
 * Picks the best available string from a Supabase JSONB multilingual column
 * (e.g., name_i18n, summary_i18n), falling back to English then any non-empty value.
 */
export function pickLocalizedField(
  field: LocalizedRecord | Record<string, unknown> | null | undefined,
  locale: SupportedLocale,
  fallback: SupportedLocale = DEFAULT_LOCALE,
): string {
  if (!field || typeof field !== "object") return "";
  const record = field as Record<string, unknown>;

  const direct = record[locale];
  if (typeof direct === "string" && direct.trim().length > 0) {
    return direct;
  }

  const fb = record[fallback];
  if (typeof fb === "string" && fb.trim().length > 0) {
    return fb;
  }

  for (const val of Object.values(record)) {
    if (typeof val === "string" && val.trim().length > 0) {
      return val;
    }
  }

  return "";
}

/**
 * Localizes Kyrgyzstan region keys ("Naryn", "Issyk-Kul", "Chuy", etc.)
 * into the active UI language, falling back to the raw region string.
 */
export function localizeRegion(region: string, locale: SupportedLocale): string {
  const dict = getDictionary(locale);
  const regions = dict.regions as Record<string, string> | undefined;
  return regions?.[region] ?? region;
}
