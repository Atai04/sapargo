import { createClient, type SupabaseClient, type SupabaseClientOptions } from "@supabase/supabase-js";
import type { Database } from "./database.types.ts";

export type SaparGoSupabaseClient = SupabaseClient<Database>;

export function isSupabaseConfigured(
  url: string | undefined,
  anonKey: string | undefined,
): boolean {
  if (!url || !anonKey) return false;
  if (url.includes("your-project-ref") || anonKey.includes("your-anon-key")) {
    return false;
  }
  return url.startsWith("https://") || url.startsWith("http://");
}

export function createSaparGoClient(
  supabaseUrl: string,
  supabaseKey: string,
  options?: SupabaseClientOptions<"public">,
): SaparGoSupabaseClient {
  return createClient<Database>(supabaseUrl, supabaseKey, options);
}
