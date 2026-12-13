import { Services } from "@/components/Services";
import { ServiceLinks } from "@/components/ServiceLinks";
import { labels } from "@/lib/services";
import { isValidLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isValidLocale(locale)) notFound();
  return (
    <section className="mx-auto max-w-5xl px-4 pb-32 pt-12">
      <h1 className="text-center text-3xl font-bold">{labels[locale][1]}</h1>
      <ServiceLinks locale={locale} hub />
      <Services kind="car-rental" locale={locale} />
    </section>
  );
}
