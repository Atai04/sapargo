import { createSaparGoClient, isSupabaseConfigured } from "@sapargo/db";
import { NextResponse } from "next/server";
import {
  filterAndSortPublicFeed,
  type FeedFilterParams,
  type FeedSortOption,
  type PublicTourFeedItem,
} from "@/lib/marketplace-logic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const filterParams: FeedFilterParams = {
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    destination: searchParams.get("destination") ?? undefined,
    date: searchParams.get("date") ?? undefined,
    guests: searchParams.get("guests") ? Number(searchParams.get("guests")) : undefined,
    minPrice: searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined,
    maxPrice: searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined,
    sort: (searchParams.get("sort") as FeedSortOption | null) ?? "recommended",
  };

  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!isSupabaseConfigured(sbUrl, sbKey)) {
    return NextResponse.json({
      tours: [],
      total: 0,
      appliedFilters: filterParams,
      source: "unconfigured",
    });
  }

  try {
    const supabase = createSaparGoClient(sbUrl!, sbKey!);
    const { data, error } = await supabase.rpc("get_public_tour_feed" as never);
    if (error) {
      return NextResponse.json({
        tours: [],
        total: 0,
        appliedFilters: filterParams,
        source: "migration_pending",
      });
    }
    const rawTours = Array.isArray(data) ? (data as PublicTourFeedItem[]) : [];
    const tours = filterAndSortPublicFeed(rawTours, filterParams);
    return NextResponse.json({
      tours,
      total: tours.length,
      appliedFilters: filterParams,
      source: "live",
    });
  } catch {
    return NextResponse.json({
      tours: [],
      total: 0,
      appliedFilters: filterParams,
      source: "error",
    });
  }
}
