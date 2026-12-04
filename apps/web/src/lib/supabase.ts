import { createSaparGoClient, isSupabaseConfigured, type SaparGoSupabaseClient } from "@sapargo/db";

let cachedClient: SaparGoSupabaseClient | null = null;

export function hasSupabaseEnv(): boolean {
  return isSupabaseConfigured(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );
}

export function getWebSupabaseClient(): SaparGoSupabaseClient | null {
  if (!hasSupabaseEnv()) return null;
  if (!cachedClient) {
    cachedClient = createSaparGoClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        auth: {
          flowType: "pkce",
          detectSessionInUrl: true,
          persistSession: true,
          autoRefreshToken: true,
        },
      },
    );
  }
  return cachedClient;
}
