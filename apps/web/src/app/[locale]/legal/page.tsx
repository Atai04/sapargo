import {
  SUPPORTED_LOCALES,
  getDictionary,
  isValidLocale,
  type SupportedLocale,
} from "@sapargo/i18n";
import { CloudSnow, CreditCard, Lock, MessageCircle, ShieldCheck, Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Privacy Policy, Terms & Refund Policy | SaparGo Kyrgyzstan",
  description:
    "SaparGo privacy policy (14-day automatic passport deletion), high-altitude weather refund rules, transparent 15% deposit terms, and account deletion instructions.",
};

export default async function LegalPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;
  const dict = getDictionary(locale);
  const legal = dict.legalPage;

  const sections = [
    {
      icon: Lock,
      color: "text-teal-300",
      title: legal.privacyTitle,
      body: legal.privacyBody,
    },
    {
      icon: CloudSnow,
      color: "text-sky-300",
      title: legal.refundTitle,
      body: legal.refundBody,
    },
    {
      icon: CreditCard,
      color: "text-amber-300",
      title: legal.paymentTitle,
      body: legal.paymentBody,
    },
    {
      icon: Trash2,
      color: "text-rose-300",
      title: legal.deletionTitle,
      body: legal.deletionBody,
    },
  ];

  return (
    <div className="min-h-screen bg-[#060d18] text-white">
      <section className="border-b border-white/10 bg-gradient-to-b from-[#0d1f35] to-[#060d18]">
        <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-500/15 px-3.5 py-1 text-xs font-bold text-teal-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            {legal.badge}
          </div>
          <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-4xl">
            {legal.title}
          </h1>
          <p className="mt-2 text-xs font-semibold text-slate-400">{legal.updated}</p>
        </div>
      </section>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-10 sm:px-6">
        {sections.map((sec) => {
          const Icon = sec.icon;
          return (
            <article
              key={sec.title}
              className="rounded-3xl border border-white/10 bg-[#0c1829] p-6 sm:p-7"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/5">
                  <Icon className={`h-5 w-5 ${sec.color}`} />
                </span>
                <h2 className="text-lg font-black text-white sm:text-xl">{sec.title}</h2>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-300">{sec.body}</p>
            </article>
          );
        })}

        <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-emerald-400/25 bg-emerald-950/25 p-6">
          <div>
            <div className="text-sm font-black text-white">SaparGo Support • Bishkek, Kyrgyzstan</div>
            <div className="mt-1 text-xs text-slate-300">
              WhatsApp 24/7: +996 709 391 777 • Telegram Bot: @sapargokg_bot
            </div>
          </div>
          <a
            href="https://wa.me/996709391777?text=SaparGo%20Privacy%20%2F%20Account%20Support"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950 transition hover:bg-emerald-300"
          >
            <MessageCircle className="h-4 w-4" />
            {dict.support.whatsappCta}
          </a>
        </div>
      </main>
    </div>
  );
}
