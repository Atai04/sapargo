import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { SharedRidesMarketplace } from "@/components/SharedRidesMarketplace";
import { loadDestinations } from "@/lib/destinations";

export default async function SharedRidesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  const { destinations } = await loadDestinations();

  return <SharedRidesMarketplace locale={locale} destinations={destinations} />;
}
