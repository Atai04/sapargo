import { fetchDestinationsWithFallback, type DestinationsLoadResult } from "@sapargo/db";
import { getWebSupabaseClient } from "./supabase";

export async function loadDestinations(): Promise<DestinationsLoadResult> {
  return fetchDestinationsWithFallback(getWebSupabaseClient());
}
