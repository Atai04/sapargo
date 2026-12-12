"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import {
  AlertTriangle,
  CalendarDays,
  Check,
  MapPin,
  Printer,
  Share2,
  ShieldAlert,
  ShoppingCart,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import { useState } from "react";
import type { AiPlannerOutput } from "@/lib/openai-planner";
import { useCart } from "./CartProvider";
import { useCurrency } from "./CurrencyProvider";

const EXAMPLE_PROMPTS: Record<SupportedLocale, string> = {
  en: "I am traveling to Kyrgyzstan for 7 days with my wife. Our total budget is $1,000. We love alpine lakes, mountains, horseback riding, and traditional food. We arrive in Bishkek on June 15.",
  tr: "Eşimle birlikte 7 günlüğüne Kırgızistan'a geliyoruz. Toplam bütçemiz $1.000. Dağ gölleri, at binme, boz üy ve yerel yemekleri seviyoruz. 15 Haziran'da Bişkek'e iniyoruz.",
  ru: "Мы едем в Кыргызстан на 7 дней вдвоём. Бюджет $1000. Любим горные озёра, конные прогулки, юрты и национальную кухню. Прилетаем в Бишкек 15 июня.",
  ky: "Жубайым менен Кыргызстанга 7 күнгө келе жатабыз. Бюджет $1000. Тоо көлдөрү, ат минүү, боз үй жана улуттук тамактарды жакшы көрөбүз.",
  ar: "أسافر إلى قيرغيزستان لمدة 7 أيام مع زوجتي بميزانية 1000 دولار. نحب البحيرات الجبلية وركوب الخيل والطعام التقليدي. نصل إلى بيشكيك في 15 يونيو.",
  ko: "아내와 함께 7일 동안 키르기스스탄을 여행합니다. 총 예산은 $1,000이며 알프스 호수, 승마, 전통 음식을 좋아합니다. 6월 15일 비슈케크에 도착합니다.",
};

const INTEREST_OPTIONS = [
  "Alpine Lakes",
  "Horseback Riding",
  "Yurt Camps",
  "Hiking",
  "Traditional Food",
  "Photography",
  "Silk Road Culture",
  "4x4 Expeditions",
];

const STYLES = ["Adventure", "Cultural", "Family", "Budget", "Luxury", "Photography", "Romantic"];

export function SaparGoAiPlanner({ locale }: { locale: SupportedLocale }) {
  const { formatPrice, currency } = useCurrency();
  const { addItem } = useCart();

  const [prompt, setPrompt] = useState(EXAMPLE_PROMPTS[locale] ?? EXAMPLE_PROMPTS.en);
  const [arrivalDate, setArrivalDate] = useState("2027-06-15");
  const [days, setDays] = useState(7);
  const [travelers, setTravelers] = useState(2);
  const [budgetUsd, setBudgetUsd] = useState(1000);
  const [travelStyle, setTravelStyle] = useState("Adventure");
  const [interests, setInterests] = useState<string[]>(["Alpine Lakes", "Yurt Camps", "Traditional Food"]);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [plan, setPlan] = useState<AiPlannerOutput | null>(null);
  const [copied, setCopied] = useState(false);

  function toggleInterest(item: string) {
    setInterests((prev) => (prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]));
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    if (!prompt.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/ai/planner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: prompt.trim(),
          locale,
          days,
          travelers,
          budgetUsd,
          arrivalDate,
          travelStyle,
          interests,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        plan?: AiPlannerOutput;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.plan) {
        setErrorMsg(json.error ?? "Could not generate itinerary. Please try again.");
        return;
      }
      setPlan(json.plan);
    } catch {
      setErrorMsg("Network error while reaching SaparGo AI.");
    } finally {
      setLoading(false);
    }
  }

  function handleShare() {
    if (!plan || typeof navigator === "undefined" || !navigator.clipboard) return;
    const text = [
      `SaparGo AI Kyrgyzstan Itinerary (${days} days, ${travelers} travelers)`,
      plan.summary,
      ...plan.days.map((d) => `Day ${d.dayNumber}: ${d.title} (${d.location})`),
    ].join("\n");
    void navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2500);
  }

  return (
    <div className="min-h-screen bg-[#060d18] pb-28 pt-28 text-white sm:pt-32">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        {/* Header */}
        <div className="border-b border-white/10 pb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-200">
            <Sparkles className="h-3.5 w-3.5 text-brand-accent" />
            SaparGo AI · Live Inventory Tool-Calling
          </span>
          <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">
            {locale === "tr"
              ? "Yapay Zeka ile Kırgızistan Rotanı Planla"
              : locale === "ru"
                ? "AI Планировщик поездки по Кыргызстану"
                : "Plan Your Kyrgyzstan Journey with SaparGo AI"}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-300">
            {locale === "tr"
              ? "Tarih, bütçe ve ilgi alanlarını yaz — SaparGo AI gerçek onaylı ilanları, sınır izinlerini ve dağ sürüş sürelerini kontrol ederek gün gün rota çıkarsın."
              : "Describe your dates, budget, and interests. SaparGo AI queries verified Kyrgyzstan destinations, border permit rules, and real approved marketplace listings — never inventing prices."}
          </p>
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleGenerate}
          className="mt-6 space-y-5 rounded-3xl border border-white/12 bg-white/[0.04] p-5 sm:p-7 print:hidden"
        >
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-300">
              {locale === "tr" ? "Seyahat İsteğin" : "Describe Your Dream Trip"}
            </label>
            <textarea
              rows={3}
              required
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="w-full rounded-2xl border border-white/15 bg-black/30 p-3.5 text-sm text-white outline-none focus:border-brand-accent"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-300">
                <CalendarDays className="h-3.5 w-3.5 text-orange-300" /> Arrival Date
              </label>
              <input
                type="date"
                value={arrivalDate}
                onChange={(e) => setArrivalDate(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-300">Days (1–21)</label>
              <input
                type="number"
                min={1}
                max={21}
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-300">
                <Users className="h-3.5 w-3.5 text-sky-300" /> Travelers
              </label>
              <input
                type="number"
                min={1}
                max={20}
                value={travelers}
                onChange={(e) => setTravelers(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
              />
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-bold text-slate-300">
                <Wallet className="h-3.5 w-3.5 text-emerald-300" /> Total Budget (USD)
              </label>
              <input
                type="number"
                min={50}
                step={50}
                value={budgetUsd}
                onChange={(e) => setBudgetUsd(Number(e.target.value))}
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white outline-none focus:border-brand-accent"
              />
            </div>
          </div>

          {/* Travel Style + Interests */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {STYLES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setTravelStyle(s)}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                    travelStyle === s
                      ? "bg-white text-[#060d18]"
                      : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {INTEREST_OPTIONS.map((tag) => {
                const active = interests.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleInterest(tag)}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                      active
                        ? "border border-teal-400/50 bg-teal-500/20 text-teal-200"
                        : "border border-white/10 bg-white/[0.03] text-slate-400 hover:text-white"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-rose-400/30 bg-rose-500/15 p-3.5 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-2xl bg-brand-accent px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-brand-accent/25 transition hover:bg-brand-accent-dark disabled:opacity-50"
          >
            <Sparkles className="h-4 w-4" />
            {loading ? "Generating verified itinerary..." : "Generate Day-by-Day Itinerary"}
          </button>
        </form>

        {/* Generated Result */}
        {plan && (
          <div className="mt-8 space-y-6">
            {/* Summary + Export Controls */}
            <div className="rounded-3xl border border-teal-400/25 bg-teal-950/25 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-xl font-black text-white">Your Kyrgyzstan Itinerary</h2>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-200">
                    {plan.summary}
                  </p>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={handleShare}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-bold text-white hover:bg-white/20"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Share2 className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Share"}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-black text-[#060d18]"
                  >
                    <Printer className="h-3.5 w-3.5" /> Save PDF
                  </button>
                </div>
              </div>

              {/* Deterministic Budget Breakdown */}
              <div className="mt-5 grid gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
                  <div className="text-[11px] text-slate-400">Total Budget</div>
                  <div className="mt-0.5 text-lg font-black text-white">
                    {formatPrice(plan.budget.totalBudgetUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
                  <div className="text-[11px] text-slate-400">Per Person</div>
                  <div className="mt-0.5 text-lg font-black text-teal-200">
                    {formatPrice(plan.budget.budgetPerPersonUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
                  <div className="text-[11px] text-slate-400">Per Day</div>
                  <div className="mt-0.5 text-lg font-black text-sky-200">
                    {formatPrice(plan.budget.budgetPerDayUsd)}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/25 p-3.5">
                  <div className="text-[11px] text-slate-400">Verified Listings Matched</div>
                  <div className="mt-0.5 text-lg font-black text-emerald-300">
                    {formatPrice(plan.budget.matchedListingsTotalUsd)}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-black uppercase ${
                    plan.budget.budgetStatus === "OVER_BUDGET"
                      ? "bg-rose-500/20 text-rose-200"
                      : plan.budget.budgetStatus === "INCOMPLETE_PRICING" ||
                          plan.budget.budgetStatus === "UNKNOWN"
                        ? "bg-amber-500/20 text-amber-200"
                        : "bg-emerald-500/20 text-emerald-200"
                  }`}
                >
                  {plan.budget.budgetStatus.replaceAll("_", " ")}
                </span>
                <span className="text-slate-300">{plan.budget.pricingDisclaimer}</span>
              </div>

              {plan.permitWarnings.length > 0 && (
                <div className="mt-4 space-y-1.5 rounded-2xl border border-orange-400/30 bg-orange-500/10 p-4 text-xs text-orange-200">
                  <div className="flex items-center gap-1.5 font-black">
                    <ShieldAlert className="h-4 w-4" /> Border Permit &amp; Safety Notes
                  </div>
                  {plan.permitWarnings.map((w, i) => (
                    <p key={i}>• {w}</p>
                  ))}
                </div>
              )}
            </div>

            {/* Matched Real Verified Marketplace Listings (Add to Cart) */}
            {plan.matchedListings.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-base font-black text-white">
                  Verified SaparGo Listings Matching Your Trip
                </h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  {plan.matchedListings.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-white/12 bg-[#0a1526] p-4"
                    >
                      <div>
                        <div className="text-sm font-black text-white">{item.title}</div>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {item.companyName} · {item.departureDate} · {item.seatsLeft} seats left
                        </div>
                        <div className="mt-1 text-sm font-black text-emerald-300">
                          {formatPrice(item.pricePerPersonUsd)} / pax
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            itemType: (item.category as "tour" | "hotel" | "yurt" | "taxi") || "tour",
                            itemId: item.id,
                            title: item.title,
                            companyName: item.companyName,
                            destinationSlug: item.destinationSlug,
                            serviceDate: item.departureDate,
                            quantity: travelers,
                            unitPriceUsd: item.pricePerPersonUsd,
                            depositRate: 0.15,
                            coverImageUrl: item.coverImageUrl,
                          })
                        }
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-brand-accent px-3.5 py-2 text-xs font-black text-white hover:bg-brand-accent-dark"
                      >
                        <ShoppingCart className="h-3.5 w-3.5" /> Add to Cart
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Day-by-Day Timeline */}
            <div className="space-y-3">
              {plan.days.map((day) => (
                <div
                  key={day.dayNumber}
                  className="rounded-2xl border border-white/12 bg-[#0a1526] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-full bg-brand-accent px-3 py-1 text-xs font-black text-white">
                        Day {day.dayNumber}
                      </span>
                      <h3 className="text-base font-black text-white">{day.title}</h3>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-300">
                      <MapPin className="h-3.5 w-3.5" /> {day.location}
                    </span>
                  </div>

                  <ul className="mt-3 space-y-1.5 text-xs leading-relaxed text-slate-200 sm:text-sm">
                    {day.activities.map((act, idx) => (
                      <li key={idx}>• {act}</li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-400">
                    <span>🚙 {day.transportNote}</span>
                    {day.permitNote && <span className="text-orange-300">🛂 {day.permitNote}</span>}
                  </div>
                </div>
              ))}
            </div>

            <p className="text-[11px] text-slate-500">
              Generated by {plan.modelUsed} at {plan.generatedAt} · Inventory source:{" "}
              {plan.inventorySource} · Display currency: {currency}. Always confirm live availability
              at checkout.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
