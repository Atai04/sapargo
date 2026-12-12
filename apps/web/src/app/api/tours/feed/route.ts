import { createSaparGoClient, isSupabaseConfigured } from "@sapargo/db";
import { NextResponse } from "next/server";

export type BusinessCategory = "tour" | "hotel" | "yurt" | "taxi";
export type PriceUnit = "person" | "night" | "car";

export interface PublicTourFeedItem {
  id: string;
  title: string;
  category?: BusinessCategory;
  price_unit?: PriceUnit;
  destination_slug: string;
  departure_city: string;
  departure_date: string;
  duration_days: number;
  price_per_person_usd: number;
  total_seats: number;
  booked_seats: number;
  seats_left: number;
  cover_image_url: string;
  description: string;
  included_items: string[];
  status: "published" | "full";
  company_id: string;
  company_name: string;
  company_type?: BusinessCategory;
  company_city: string;
  company_instagram: string | null;
}

export async function GET() {
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!isSupabaseConfigured(sbUrl, sbKey)) {
    return NextResponse.json({ tours: [], source: "unconfigured" });
  }

  try {
    const supabase = createSaparGoClient(sbUrl!, sbKey!);
    const { data, error } = await supabase.rpc("get_public_tour_feed" as never);
    if (error) {
      return NextResponse.json({ tours: [], source: "migration_pending" });
    }
    const tours = Array.isArray(data) ? (data as PublicTourFeedItem[]) : [];
    return NextResponse.json({ tours, source: "live" });
  } catch {
    return NextResponse.json({ tours: [], source: "error" });
  }
}
