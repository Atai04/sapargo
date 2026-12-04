import { SUPPORTED_LOCALES, isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AiTripPlanner } from "@/components/AiTripPlanner";

export function generateStaticParams() {
  return SUPPORTED_LOCALES.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "AI Kyrgyzstan Trip Planner — Day-by-Day Itinerary & Budget | SaparGo",
  description:
    "Generate your personalized day-by-day Kyrgyzstan itinerary with 4x4 costs, verified yurt camps, border permit alerts, and live 2GIS map.",
};

export default async function PlannerPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <AiTripPlanner locale={locale} />;
}
