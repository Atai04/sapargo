import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import {
  ArrowUpRight,
  Car,
  CheckCircle2,
  Compass,
  FileCheck2,
  PlaneLanding,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";

const AIRPORT_LABELS: Record<SupportedLocale, { title: string; desc: string }> = {
  tr: { title: "Manas Havalimanı", desc: "FRU → Otel taksi & plaka takibi" },
  en: { title: "Manas Airport Taxi", desc: "Pre-book FRU → hotel pickup" },
  ru: { title: "Трансфер Манас", desc: "Встреча FRU → отель и фото авто" },
  ky: { title: "Манас трансфер", desc: "FRU → мейманкана тосуп алуу" },
  ar: { title: "توصيل مطار ماناس", desc: "حجز سيارة للفندق مع صورة اللوحة" },
  ko: { title: "마나스 공항 픽업", desc: "FRU → 호텔 사전 배차·차량 사진" },
};

const TOURS_LABELS: Record<SupportedLocale, { title: string; desc: string }> = {
  tr: { title: "Grup Turları Akışı", desc: "Onaylı tur şirketlerini kaydır & koltuk seç" },
  en: { title: "Group Tours Feed", desc: "Scroll verified local tours & pick seats" },
  ru: { title: "Групповые туры", desc: "Лента проверенных туркомпаний" },
  ky: { title: "Топтук турлар", desc: "Туркомпаниялардын даяр турлары" },
  ar: { title: "جولات جماعية", desc: "تصفح جولات الشركات الموثقة" },
  ko: { title: "그룹 투어 피드", desc: "인증된 현지 투어 둘러보기" },
};

export function GuidedStartBar({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);
  const g = dict.guidedFlow;
  const airport = AIRPORT_LABELS[locale] ?? AIRPORT_LABELS.en;
  const tours = TOURS_LABELS[locale] ?? TOURS_LABELS.en;

  const actions = [
    {
      href: `/${locale}/tours`,
      title: tours.title,
      desc: tours.desc,
      icon: Car,
      accent: "bg-teal-500/20 text-teal-200 ring-teal-400/30 group-hover:border-teal-400/50",
    },
    {
      href: `/${locale}/airport-transfer`,
      title: airport.title,
      desc: airport.desc,
      icon: PlaneLanding,
      accent: "bg-sky-500/20 text-sky-200 ring-sky-400/30 group-hover:border-sky-400/50",
    },
    {
      href: `/${locale}/border-permit`,
      title: dict.nav.borderPermit,
      desc: g.permitShort,
      icon: FileCheck2,
      accent: "bg-orange-500/20 text-orange-200 ring-orange-400/30 group-hover:border-orange-400/50",
    },
    {
      href: `/${locale}/offline-kit`,
      title: dict.nav.offlineKit,
      desc: g.offlineShort,
      icon: Compass,
      accent: "bg-emerald-500/20 text-emerald-200 ring-emerald-400/30 group-hover:border-emerald-400/50",
    },
  ];

  const steps = [
    {
      title: g.step1Title,
      desc: g.step1Desc,
      icon: Compass,
    },
    {
      title: g.step2Title,
      desc: g.step2Desc,
      icon: ShieldCheck,
    },
    {
      title: g.step3Title,
      desc: g.step3Desc,
      icon: CheckCircle2,
    },
  ];

  return (
    <section className="mx-auto max-w-7xl px-4 pb-6 pt-10 sm:px-6">
      {/* 1. Quick 1-Tap Intent Launcher */}
      <div className="glass-panel rounded-[28px] border-white/12 p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-orange-300">
              {g.eyebrow}
            </span>
            <h2 className="mt-1 text-xl font-black tracking-tight text-white sm:text-2xl">
              {g.title}
            </h2>
          </div>
          <p className="max-w-md text-xs text-slate-300 sm:text-sm">{g.subtitle}</p>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {actions.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#071120]/80 p-4 text-start transition duration-200 hover:-translate-y-0.5 hover:border-white/25 hover:bg-[#0b192e]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${item.accent}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <ArrowUpRight className="h-4 w-4 text-slate-500 transition group-hover:text-white" />
                </div>
                <div className="mt-3.5">
                  <div className="text-sm font-extrabold text-white">{item.title}</div>
                  <div className="mt-0.5 text-xs leading-snug text-slate-400">{item.desc}</div>
                </div>
              </Link>
            );
          })}
        </div>

        {/* 2. 3-Step Trust Strip ("How SaparGo Works") */}
        <div className="mt-6 border-t border-white/10 pt-5">
          <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">
            {g.howItWorksTitle}
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-3">
            {steps.map((step) => {
              const StepIcon = step.icon;
              return (
                <div
                  key={step.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.03] p-3.5"
                >
                  <StepIcon className="mt-0.5 h-4 w-4 shrink-0 text-teal-300" />
                  <div>
                    <div className="text-xs font-extrabold text-white">{step.title}</div>
                    <div className="mt-0.5 text-xs leading-relaxed text-slate-400">{step.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
