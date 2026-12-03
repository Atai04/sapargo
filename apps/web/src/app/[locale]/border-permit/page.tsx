import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { BorderPermitWizard } from "@/components/BorderPermitWizard";

export default async function BorderPermitPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  return <BorderPermitWizard locale={locale} />;
}
