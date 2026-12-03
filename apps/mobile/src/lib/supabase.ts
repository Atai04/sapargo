import { createSaparGoClient, isSupabaseConfigured, type SaparGoSupabaseClient } from "@sapargo/db";

let cachedClient: SaparGoSupabaseClient | null = null;

export function hasMobileSupabaseEnv(): boolean {
  return isSupabaseConfigured(
    process.env.EXPO_PUBLIC_SUPABASE_URL,
    process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getMobileSupabaseClient(): SaparGoSupabaseClient | null {
  if (!hasMobileSupabaseEnv()) return null;
  if (!cachedClient) {
    cachedClient = createSaparGoClient(
      process.env.EXPO_PUBLIC_SUPABASE_URL!,
      process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!,
    );
  }
  return cachedClient;
}
