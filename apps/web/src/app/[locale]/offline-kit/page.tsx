import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { OfflineKitExperience } from "@/components/OfflineKitExperience";
import { loadDestinations } from "@/lib/destinations";

export default async function OfflineKitPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  const { destinations, source, liveCount } = await loadDestinations();

  return (
    <OfflineKitExperience
      locale={locale}
      destinations={destinations}
      dataSource={source}
      liveCount={liveCount}
    />
  );
}
