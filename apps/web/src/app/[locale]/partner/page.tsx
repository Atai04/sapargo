import { SUPPORTED_LOCALES, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SupplierPortal } from "@/components/SupplierPortal";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "SaparGo Partner Portal — 4x4 Drivers & Yurt Camp Hosts (MBank / ELQR)",
  description:
    "Mobile-first supplier screen for verified Kyrgyzstan 4x4 drivers and yurt camp hosts. Manage bookings, availability calendar, and MBank/ELQR payouts.",
};

export default async function PartnerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <SupplierPortal locale={locale} />;
}
