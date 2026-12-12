import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { CompanyPortal } from "@/components/CompanyPortal";

export default async function CompanyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <CompanyPortal locale={locale} />;
}
