import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { notFound } from "next/navigation";
import { TripsDashboard } from "@/components/TripsDashboard";

export default async function TripsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  if (!isValidLocale(rawLocale)) notFound();
  const locale: SupportedLocale = rawLocale;

  const bot=process.env.BOOKING_TELEGRAM_ENABLED==="true" && process.env.TELEGRAM_WEBHOOK_SECRET && process.env.TELEGRAM_BOT_TOKEN && process.env.CRON_SECRET && process.env.SUPABASE_SERVICE_ROLE_KEY ? process.env.TELEGRAM_BOT_USERNAME??"" : "";
  return <TripsDashboard locale={locale} bot={/^[a-z0-9_]{5,32}$/i.test(bot)?bot:""} />;
}
