import { NextResponse } from "next/server";
import { z } from "zod";
import { runSaparGoAiPlanner } from "@/lib/openai-planner";

const PlannerRequestSchema = z.object({
  prompt: z.string().trim().min(5).max(1500),
  locale: z.string().trim().max(8).optional().default("en"),
  days: z.number().int().min(1).max(21).default(5),
  travelers: z.number().int().min(1).max(20).default(2),
  budgetUsd: z.number().min(50).max(50000).default(1000),
  arrivalDate: z.string().trim().min(8).max(16).default("2027-06-15"),
  travelStyle: z.string().trim().max(40).optional().default("Adventure"),
  interests: z.array(z.string().trim().max(40)).max(10).optional().default([]),
});

/**
 * POST /api/ai/planner
 * Server-only OpenAI Travel Planner endpoint using process.env.OPENAI_API_KEY.
 * Never exposes the API key; gracefully returns 503 if unconfigured.
 */
export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        error: "SaparGo AI is temporarily unavailable because OPENAI_API_KEY is not configured in this environment.",
      },
      { status: 503 },
    );
  }

  try {
    const raw = await request.json();
    const parsed = PlannerRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid trip planner parameters", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const plan = await runSaparGoAiPlanner(parsed.data, { apiKey });
    return NextResponse.json({ ok: true, plan });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: err instanceof Error ? err.message : "Could not generate AI itinerary",
      },
      { status: 502 },
    );
  }
}
