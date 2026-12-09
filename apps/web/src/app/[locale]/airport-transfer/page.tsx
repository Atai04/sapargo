import { SUPPORTED_LOCALES, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AirportTransferExperience } from "@/components/AirportTransferExperience";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Manas Airport (FRU) Pickup & Bishkek Hotel Transfer — SaparGo",
  description:
    "Pre-book your verified Manas Airport (FRU) taxi to your Bishkek hotel before flying to Kyrgyzstan. Get confirmed car photo, brand, license plate, and driver contact.",
};

export default async function AirportTransferPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <AirportTransferExperience locale={locale} />;
}
