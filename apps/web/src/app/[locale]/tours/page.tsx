import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { TourMarketplaceFeed } from "@/components/TourMarketplaceFeed";

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <TourMarketplaceFeed locale={locale} />;
}
