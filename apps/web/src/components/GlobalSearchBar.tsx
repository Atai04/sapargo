"use client";

import { DiscoveryFields, invalidRange } from "./DiscoveryFields";
import type { SupportedLocale } from "@sapargo/i18n";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { BusinessCategory } from "@/lib/marketplace-logic";

const SEARCH_COPY: Record<
  SupportedLocale,
  {
    placeholder: string;
    dateLabel: string;
    guestsLabel: string;
    searchBtn: string;
    tabs: { id: "all" | BusinessCategory; label: string }[];
  }
> = {
  en: {
    placeholder: "Where in Kyrgyzstan? (Kel-Suu, Son-Köl, Karakol...)",
    dateLabel: "Date",
    guestsLabel: "Travelers",
    searchBtn: "Search",
    tabs: [
      { id: "all", label: "All" },
      { id: "tour", label: "Tours" },
      { id: "hotel", label: "Hotels" },
      { id: "yurt", label: "Yurt Camps" },
      { id: "taxi", label: "Taxi" },
    ],
  },
  tr: {
    placeholder: "Kırgızistan'da nereye? (Kel-Suu, Son-Köl, Karakol...)",
    dateLabel: "Tarih",
    guestsLabel: "Kişi",
    searchBtn: "Ara",
    tabs: [
      { id: "all", label: "Tümü" },
      { id: "tour", label: "Turlar" },
      { id: "hotel", label: "Oteller" },
      { id: "yurt", label: "Boz Üy" },
      { id: "taxi", label: "Taksi" },
    ],
  },
  ru: {
    placeholder: "Куда поехать? (Кёль-Суу, Сон-Куль, Каракол...)",
    dateLabel: "Дата",
    guestsLabel: "Гости",
    searchBtn: "Найти",
    tabs: [
      { id: "all", label: "Все" },
      { id: "tour", label: "Туры" },
      { id: "hotel", label: "Отели" },
      { id: "yurt", label: "Боз үй" },
      { id: "taxi", label: "Такси" },
    ],
  },
  ky: {
    placeholder: "Кайда барасыз? (Көл-Суу, Соң-Көл, Каракол...)",
    dateLabel: "Күнү",
    guestsLabel: "Киши",
    searchBtn: "Издөө",
    tabs: [
      { id: "all", label: "Баары" },
      { id: "tour", label: "Турлар" },
      { id: "hotel", label: "Отелдер" },
      { id: "yurt", label: "Боз үй" },
      { id: "taxi", label: "Такси" },
    ],
  },
  ar: {
    placeholder: "إلى أين في قيرغيزستان؟ (كيل-سو، سون-كول، كاراكول...)",
    dateLabel: "التاريخ",
    guestsLabel: "المسافرون",
    searchBtn: "بحث",
    tabs: [
      { id: "all", label: "الكل" },
      { id: "tour", label: "جولات" },
      { id: "hotel", label: "فنادق" },
      { id: "yurt", label: "خيام" },
      { id: "taxi", label: "تاكسي" },
    ],
  },
  ko: {
    placeholder: "키르기스스탄 어디로? (켈수, 송쿨, 카라콜...)",
    dateLabel: "날짜",
    guestsLabel: "인원",
    searchBtn: "검색",
    tabs: [
      { id: "all", label: "전체" },
      { id: "tour", label: "투어" },
      { id: "hotel", label: "호텔" },
      { id: "yurt", label: "유르트" },
      { id: "taxi", label: "택시" },
    ],
  },
};

const QUICK_DESTINATIONS = [
  { slug: "kel-suu", label: "Kel-Suu" },
  { slug: "son-kul", label: "Son-Köl" },
  { slug: "issyk-kul", label: "Issyk-Kul" },
  { slug: "karakol", label: "Karakol" },
  { slug: "ala-archa", label: "Ala-Archa" },
];

export function GlobalSearchBar({ locale }: { locale: SupportedLocale }) {
  const c = SEARCH_COPY[locale] ?? SEARCH_COPY.en;
  const router = useRouter();

  const [category, setCategory] = useState<"all" | BusinessCategory>("all");
  const [query, setQuery] = useState("");
  const [date, setDate] = useState("");
  const [guests, setGuests] = useState(2);

  const [criteria,setCriteria]=useState({minPrice:"",maxPrice:"",date:"",guests:""});
  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    navigate();
  }

  function navigate(destination?: string) {
    const params = new URLSearchParams();
    if (category !== "all") params.set("category", category);
    if (destination) params.set("destination",destination);
    else if (query.trim()) params.set("q", query.trim());
    if (date) params.set("date", date);
    if(invalidRange(criteria)) return;
    if(criteria.minPrice) params.set("minPrice",criteria.minPrice);
    if(criteria.maxPrice) params.set("maxPrice",criteria.maxPrice);
    if (guests >= 1) params.set("guests", String(guests));
    const qs = params.toString();
    router.push(`/${locale}/tours${qs ? `?${qs}` : ""}`);
  }

  return (
    <section id="discovery" className="scroll-mt-28 relative z-20 mx-auto -mt-8 max-w-5xl px-4 sm:px-6">
      <div className="glass-panel rounded-[28px] border-white/15 bg-[#081324]/95 ring-1 ring-teal-200/20 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
        {/* Category Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pb-3">
          {c.tabs.map((tab) => (
            <button
              key={tab.id} aria-pressed={category===tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`shrink-0 rounded-full px-2.5 sm:px-3.5 min-h-11 text-xs font-extrabold transition ${
                category === tab.id
                  ? "bg-brand-accent text-white shadow"
                  : "bg-white/[0.06] text-slate-300 hover:bg-white/12 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Fields */}
        <form onSubmit={handleSearch} className="grid grid-cols-2 gap-2.5 sm:grid-cols-12">
          <div className="relative col-span-2 sm:col-span-5">
            <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-teal-300" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={c.placeholder}
              aria-label={c.placeholder}
              className="h-11 w-full rounded-2xl border border-white/15 bg-white/[0.06] pl-10 pr-3.5 text-base text-white placeholder-slate-400 outline-none focus:border-brand-accent sm:text-sm"
            />
          </div>

          <div className="relative min-w-0 sm:col-span-3">
            <CalendarDays className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-300" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label={c.dateLabel}
              className="h-11 w-full rounded-2xl border border-white/15 bg-white/[0.06] pl-9 pr-1 text-sm text-white [color-scheme:dark] outline-none focus:border-brand-accent"
            />
          </div>

          <div className="relative sm:col-span-2">
            <Users className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-sky-300" />
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
              aria-label={c.guestsLabel}
              className="h-11 w-full rounded-2xl border border-white/15 bg-[#0a1526] pl-10 pr-3 text-xs font-bold text-white outline-none focus:border-brand-accent"
            >
              {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                <option key={n} value={n}>
                  {n} {c.guestsLabel}
                </option>
              ))}
            </select>
          </div>

          <DiscoveryFields pricesOnly locale={locale} value={criteria} onChange={setCriteria}/>
          <button
            disabled={invalidRange(criteria)}
            type="submit"
            className="col-span-2 sm:row-start-1 sm:col-start-11 flex h-12 items-center justify-center disabled:opacity-50 gap-2 rounded-2xl bg-brand-accent px-5 text-xs font-black text-white shadow-lg shadow-brand-accent/25 transition hover:bg-brand-accent-dark sm:col-span-2 sm:text-sm"
          >
            <Search className="h-4 w-4" />
            {c.searchBtn}
          </button>
        </form>

        {/* Quick Destination Autocomplete Chips */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {QUICK_DESTINATIONS.map((d) => (
            <button
              key={d.slug}
              type="button"
              onClick={() => navigate(d.slug)}
              className="rounded-full border border-white/10 bg-white/[0.04] px-3 min-h-10 text-[11px] font-semibold text-slate-300 transition hover:border-teal-400/40 hover:bg-teal-500/15 hover:text-white"
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
