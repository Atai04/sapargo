import { SUPPORTED_LOCALES, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { WinterTourismHub } from "@/components/WinterTourismHub";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Kyrgyzstan Winter Ski & Hot Springs — Karakol, Chunkurchak, Ak-Suu | SaparGo",
  description:
    "Book winter 4x4 transfers to Karakol Ski Base, Chunkurchak Ski Resort, Ak-Suu geothermal snow hot springs, and frozen Ala-Archa Gorge.",
};

export default async function WinterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <WinterTourismHub locale={locale} />;
}
