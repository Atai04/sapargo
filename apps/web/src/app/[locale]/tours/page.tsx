import { discoveryMetadata } from "@/lib/discovery-seo";
import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { TourMarketplaceFeed } from "@/components/TourMarketplaceFeed";

export const generateMetadata = discoveryMetadata(true);

export default async function ToursPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#060d18] pb-20 pt-32">
          <div className="mx-auto max-w-5xl px-4 sm:px-6">
            <div className="h-72 animate-pulse rounded-[28px] bg-white/[0.04]" />
          </div>
        </div>
      }
    >
      <TourMarketplaceFeed locale={locale} />
    </Suspense>
  );
}
