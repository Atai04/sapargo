import { createSaparGoClient, isSupabaseConfigured } from "@sapargo/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const ref = url.searchParams.get("ref")?.trim().toUpperCase();
    if (!ref || ref.length < 4 || ref.length > 20) {
      return NextResponse.json({ error: "Invalid booking reference" }, { status: 400 });
    }

    const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!isSupabaseConfigured(sbUrl, sbKey)) {
      return NextResponse.json({ error: "Database not configured" }, { status: 503 });
    }

    const supabase = createSaparGoClient(sbUrl!, sbKey!);
    const { data, error } = await supabase.rpc("get_airport_transfer_by_ref", { p_ref: ref });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ found: false }, { status: 404 });
    }

    return NextResponse.json({ found: true, transfer: data });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lookup failed" },
      { status: 500 },
    );
  }
}
