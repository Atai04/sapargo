import { createClient } from "@supabase/supabase-js";
import { hasSupabaseEnv } from "@/lib/supabase";
import type { Listing } from "@/lib/services";

const samples: Listing[] = [
  {
    id: "g1",
    kind: "guides",
    name: "Aida",
    city: "Bishkek",
    description: "Bishkek · Ala-Archa",
    languages: ["English", "Кыргызча", "Русский"],
    seats: null,
    daily_kgs: 4800,
    hourly_kgs: 800,
  },
  {
    id: "g2",
    kind: "guides",
    name: "Emir",
    city: "Karakol",
    description: "Karakol · Jeti-Ögüz",
    languages: ["Türkçe", "Кыргызча"],
    seats: null,
    daily_kgs: 5400,
    hourly_kgs: 900,
  },
  {
    id: "c1",
    kind: "car-rental",
    name: "Compact",
    city: "Bishkek",
    description: "FWD · AT",
    languages: [],
    seats: 5,
    daily_kgs: 3200,
    hourly_kgs: null,
  },
  {
    id: "c2",
    kind: "car-rental",
    name: "SUV",
    city: "Osh",
    description: "4×4 · AT",
    languages: [],
    seats: 7,
    daily_kgs: 6800,
    hourly_kgs: null,
  },
];
export async function GET(req: Request) {
  const kind = new URL(req.url).searchParams.get("kind");
  if (kind !== "guides" && kind !== "car-rental")
    return Response.json({}, { status: 400 });
  if (!hasSupabaseEnv())
    return Response.json({
      demo: true,
      items: samples.filter((s) => s.kind === kind),
    });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
  const { data, error } = await db
    .from("travel_services")
    .select(
      "id,kind,name,city,description,languages,seats,daily_kgs,hourly_kgs",
    )
    .eq("kind", kind)
    .eq("published", true)
    .order("daily_kgs");
  if (error) return Response.json({}, { status: 503 });
  return Response.json({ demo: false, items: data });
}
