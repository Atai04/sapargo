import { AdminConsole } from "@/components/AdminConsole";
import { loadDestinations } from "@/lib/destinations";
import { hasSupabaseEnv } from "@/lib/supabase";

const VALID_TABS = [
  "overview",
  "analytics",
  "permits",
  "rides",
  "partners",
  "reviews",
  "destinations",
  "payouts",
] as const;
type AdminTab = (typeof VALID_TABS)[number];

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab: rawTab } = await searchParams;
  const initialTab: AdminTab = VALID_TABS.includes(rawTab as AdminTab)
    ? (rawTab as AdminTab)
    : "overview";

  const { destinations } = await loadDestinations();

  return (
    <AdminConsole
      initialTab={initialTab}
      supabaseReady={hasSupabaseEnv()}
      initialDestinations={destinations}
    />
  );
}
