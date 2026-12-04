import { SUPPORTED_LOCALES, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CentralAsiaHub } from "@/components/CentralAsiaHub";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Central Asia Shared 4x4 — Pamir Highway (M41), Almaty, Kolsai & Charyn | SaparGo",
  description:
    "Split a verified Land Cruiser 4x4 on the Osh → Pamir Highway (Tajikistan) or cross from Bishkek/Karakol to Almaty, Kolsai Lakes, and Charyn Canyon (Kazakhstan).",
};

export default async function CentralAsiaPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <CentralAsiaHub locale={locale} />;
}
