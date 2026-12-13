import type { SupportedLocale } from "@sapargo/i18n";
const labels = {
  en: [
    "Minimum",
    "Maximum",
    "From date",
    "Guests",
    "Minimum exceeds maximum",
    "Find a trip",
  ],
  tr: [
    "En düşük",
    "En yüksek",
    "Bu tarihten itibaren",
    "Kişi",
    "Alt sınır üst sınırı aşıyor",
    "Seyahat ara",
  ],
  ru: [
    "Цена от",
    "Цена до",
    "Начиная с",
    "Гости",
    "Минимум выше максимума",
    "Найти поездку",
  ],
  ky: [
    "Эң аз",
    "Эң көп",
    "Ушул күндөн",
    "Коноктор",
    "Эң аз баа эң көп баадан жогору",
    "Сапар издөө",
  ],
  ar: [
    "الحد الأدنى",
    "الحد الأقصى",
    "بدءًا من",
    "الضيوف",
    "الحد الأدنى أكبر من الحد الأقصى",
    "ابحث عن رحلة",
  ],
  ko: [
    "최저가",
    "최고가",
    "출발일 이후",
    "인원",
    "최저가가 최고가보다 높습니다",
    "여행 검색",
  ],
};
export const searchLabel = (locale: SupportedLocale) => labels[locale][5];
export type Criteria = {
  minPrice: string;
  maxPrice: string;
  date: string;
  guests: string;
};
export function invalidRange(v: Criteria) {
  return !!v.maxPrice && +v.minPrice > +v.maxPrice;
}
export function DiscoveryFields({
  locale,
  value,
  onChange,
  pricesOnly = false,
}: {
  locale: SupportedLocale;
  value: Criteria;
  onChange: (v: Criteria) => void;
  pricesOnly?: boolean;
}) {
  const copy = labels[locale];
  return (
    <div
      className={
        pricesOnly
          ? "col-span-full grid grid-cols-2 gap-3"
          : "mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4"
      }
    >
      {(["minPrice", "maxPrice", "date", "guests"] as const).map((key, i) =>
        pricesOnly && i >= 2 ? null : (
          <label
            key={key}
            className="min-w-0 text-xs font-semibold text-teal-100"
          >
            {copy[i]} {i < 2 ? "· USD" : ""}
            <input
              className="mt-1 block h-11 w-full min-w-0 rounded-xl border border-white/15 bg-slate-950/50 px-3 text-base text-white [color-scheme:dark] focus:border-teal-300"
              type={i === 2 ? "date" : "number"}
              name={key}
              min={i === 2 ? undefined : i === 3 ? 1 : 0}
              step={i < 2 ? "0.01" : 1}
              value={value[key]}
              placeholder="—"
              onChange={(e) => onChange({ ...value, [key]: e.target.value })}
            />
          </label>
        ),
      )}
      {invalidRange(value) && (
        <p className="col-span-full text-sm text-orange-200" role="alert">
          {copy[4]}
        </p>
      )}
    </div>
  );
}
