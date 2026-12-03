import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
  getDictionary,
  getTextDirection,
  isRtlLocale,
  pickLocalizedField,
  resolveLocale,
  t,
} from "./index.ts";

function collectLeafKeys(obj: Record<string, unknown>, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (value && typeof value === "object" && !Array.isArray(value)) {
      keys.push(...collectLeafKeys(value as Record<string, unknown>, fullKey));
    } else {
      keys.push(fullKey);
    }
  }
  return keys.sort();
}

test("all supported locales have identical translation keys", () => {
  const baseKeys = collectLeafKeys(getDictionary(DEFAULT_LOCALE));
  for (const locale of SUPPORTED_LOCALES) {
    const localeKeys = collectLeafKeys(getDictionary(locale));
    assert.deepEqual(localeKeys, baseKeys, `Missing or extra keys in locale: ${locale}`);
  }
});

test("RTL helpers identify Arabic as RTL and others as LTR", () => {
  assert.equal(isRtlLocale("ar"), true);
  assert.equal(getTextDirection("ar"), "rtl");
  assert.equal(isRtlLocale("en"), false);
  assert.equal(isRtlLocale("tr"), false);
  assert.equal(isRtlLocale("ru"), false);
  assert.equal(isRtlLocale("ky"), false);
  assert.equal(getTextDirection("ky"), "ltr");
});

test("t() interpolates parameters and resolves locale prefixes", () => {
  assert.equal(resolveLocale("tr-TR"), "tr");
  assert.equal(resolveLocale("ar-AE"), "ar");
  assert.equal(resolveLocale("fr-FR"), "en");
  assert.equal(t("tr", "rides.seatsLeft", { count: 2 }), "2 boş koltuk");
  assert.equal(t("en", "destinations.offlineSize", { size: 42 }), "Offline Pack: 42 MB");
});

test("pickLocalizedField returns requested locale or falls back to English", () => {
  const record = { en: "Kel-Suu Lake", ky: "Көл-Суу көлү" };
  assert.equal(pickLocalizedField(record, "ky"), "Көл-Суу көлү");
  assert.equal(pickLocalizedField(record, "ar"), "Kel-Suu Lake");
  assert.equal(pickLocalizedField(null, "en"), "");
});
