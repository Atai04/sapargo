import { SUPPORTED_LOCALES, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StaysAndExperiencesHub } from "@/components/StaysAndExperiencesHub";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Yurt Camps, Local Experiences & Combo Packages | SaparGo",
  description:
    "Book verified Kyrgyzstan yurt camps at Son-Köl, Kel-Suu, and Issyk-Kul with live map, 2GIS navigation, horseback treks, eagle hunting, and all-in-one combo tours.",
};

export default async function StaysPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <StaysAndExperiencesHub locale={locale} />;
}
