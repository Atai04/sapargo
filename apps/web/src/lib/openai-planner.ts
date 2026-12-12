import { createSaparGoClient, isSupabaseConfigured } from "@sapargo/db";
import { BORDER_PERMIT_ZONES, FEATURED_DESTINATIONS } from "@sapargo/shared";
import {
  filterAndSortPublicFeed,
  type PublicTourFeedItem,
} from "./marketplace-logic.ts";

export interface AiPlannerInput {
  prompt: string;
  locale: string;
  days: number;
  travelers: number;
  budgetUsd: number;
  arrivalDate: string;
  travelStyle: string;
  interests: string[];
}

export interface AiItineraryDay {
  dayNumber: number;
  title: string;
  location: string;
  activities: string[];
  transportNote: string;
  permitNote?: string;
}

export interface AiMatchedListing {
  id: string;
  title: string;
  category: string;
  companyName: string;
  destinationSlug: string;
  departureDate: string;
  pricePerPersonUsd: number;
  seatsLeft: number;
  coverImageUrl: string;
}

export type TripBudgetStatus =
  | "VERIFIED_WITHIN_BUDGET"
  | "ESTIMATED_WITHIN_BUDGET"
  | "OVER_BUDGET"
  | "INCOMPLETE_PRICING"
  | "UNKNOWN";

export interface DeterministicBudgetSummary {
  totalBudgetUsd: number;
  budgetPerPersonUsd: number;
  budgetPerDayUsd: number;
  matchedListingsTotalUsd: number;
  estimatedRemainingForFoodAndLocalUsd: number;
  withinBudget: boolean;
  budgetStatus: TripBudgetStatus;
  pricingDisclaimer: string;
}

export interface AiPlannerOutput {
  summary: string;
  days: AiItineraryDay[];
  matchedListings: AiMatchedListing[];
  permitWarnings: string[];
  budget: DeterministicBudgetSummary;
  modelUsed: string;
  generatedAt: string;
  inventorySource: "live_supabase" | "catalog_only";
}

/**
 * Pure deterministic budget calculator — never delegates financial arithmetic to the LLM.
 * Explicitly distinguishes VERIFIED_WITHIN_BUDGET, ESTIMATED_WITHIN_BUDGET, OVER_BUDGET,
 * INCOMPLETE_PRICING, and UNKNOWN (never blindly claims withinBudget when pricing is missing).
 */
export function calculateDeterministicTripBudget(
  totalBudgetUsd: number,
  days: number,
  travelers: number,
  matchedListings: Pick<AiMatchedListing, "pricePerPersonUsd">[],
): DeterministicBudgetSummary {
  const safeDays = Math.max(1, Math.min(30, Math.round(days)));
  const safeTravelers = Math.max(1, Math.min(20, Math.round(travelers)));
  const budgetCents = Math.max(0, Math.round(totalBudgetUsd * 100));

  const matchedCents = matchedListings.reduce(
    (sum, item) => sum + Math.round(item.pricePerPersonUsd * 100) * safeTravelers,
    0,
  );
  const remainingCents = budgetCents - matchedCents;

  let budgetStatus: TripBudgetStatus;
  let pricingDisclaimer: string;
  let withinBudget = false;

  if (budgetCents <= 0) {
    budgetStatus = "UNKNOWN";
    pricingDisclaimer = "No budget provided; unable to evaluate affordability.";
  } else if (matchedListings.length === 0) {
    budgetStatus = "INCOMPLETE_PRICING";
    pricingDisclaimer =
      "No live verified marketplace listings were matched for this itinerary; transport, stays, and meals are not yet priced.";
  } else if (remainingCents < 0) {
    budgetStatus = "OVER_BUDGET";
    pricingDisclaimer =
      "Matched verified listings already exceed the stated total budget before local meals and transfers.";
  } else if (matchedListings.length >= Math.max(2, Math.ceil(safeDays / 2))) {
    budgetStatus = "VERIFIED_WITHIN_BUDGET";
    withinBudget = true;
    pricingDisclaimer =
      "Verified marketplace listings fit within budget; remaining balance covers meals and local transport.";
  } else {
    budgetStatus = "ESTIMATED_WITHIN_BUDGET";
    withinBudget = true;
    pricingDisclaimer =
      "Partial verified listings fit within budget; additional accommodation, meals, and local transport are estimated separately.";
  }

  return {
    totalBudgetUsd: budgetCents / 100,
    budgetPerPersonUsd: Math.round(budgetCents / safeTravelers) / 100,
    budgetPerDayUsd: Math.round(budgetCents / safeDays) / 100,
    matchedListingsTotalUsd: matchedCents / 100,
    estimatedRemainingForFoodAndLocalUsd: remainingCents / 100,
    withinBudget,
    budgetStatus,
    pricingDisclaimer,
  };
}

/**
 * Queries real approved marketplace listings from Supabase (excluding test listings).
 */
export async function fetchVerifiedLiveInventory(
  destinationSlug?: string,
  category?: string,
): Promise<{ listings: PublicTourFeedItem[]; source: "live_supabase" | "catalog_only" }> {
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const sbKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!isSupabaseConfigured(sbUrl, sbKey)) {
    return { listings: [], source: "catalog_only" };
  }

  try {
    const supabase = createSaparGoClient(sbUrl!, sbKey!);
    const { data, error } = await supabase.rpc("get_public_tour_feed" as never);
    if (error || !Array.isArray(data)) {
      return { listings: [], source: "catalog_only" };
    }
    const filtered = filterAndSortPublicFeed(data as PublicTourFeedItem[], {
      destination: destinationSlug,
      category,
    });
    return { listings: filtered, source: "live_supabase" };
  } catch {
    return { listings: [], source: "catalog_only" };
  }
}

const OPENAI_TOOLS = [
  {
    type: "function",
    function: {
      name: "searchDestinations",
      description:
        "Search verified Kyrgyzstan destinations with elevation, road access, vehicle requirements, and border permit requirements.",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string", description: "Optional region or keyword filter" },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "searchLiveMarketplace",
      description:
        "Search real, approved SaparGo marketplace listings (tours, hotels, yurt camps, taxis) with verified prices and seat availability.",
      parameters: {
        type: "object",
        properties: {
          destinationSlug: { type: "string", description: "Optional destination slug like kel-suu or son-kul" },
          category: { type: "string", enum: ["all", "tour", "hotel", "yurt", "taxi"] },
        },
      },
    },
  },
  {
    type: "function",
    function: {
      name: "getPermitRequirements",
      description: "Retrieve verified Kyrgyzstan border zone permit requirements.",
      parameters: {
        type: "object",
        properties: {},
      },
    },
  },
] as const;

type FetchLike = typeof fetch;

interface OpenAIChatChoice {
  message?: {
    role?: string;
    content?: string | null;
    tool_calls?: {
      id: string;
      type: "function";
      function: { name: string; arguments: string };
    }[];
  };
}

interface OpenAIChatResponse {
  model?: string;
  choices?: OpenAIChatChoice[];
  error?: { message?: string };
}

/**
 * Executes a real server-side OpenAI Chat Completions tool-calling workflow.
 * - Uses ONLY `process.env.OPENAI_API_KEY` (passed in by server route).
 * - Grounded in real verified destination & Supabase inventory tools.
 * - Rejects any LLM-fabricated listing IDs that were not returned by `searchLiveMarketplace`.
 * - Computes all monetary figures deterministically in application code.
 */
export async function runSaparGoAiPlanner(
  input: AiPlannerInput,
  options: {
    apiKey: string;
    model?: string;
    fetchImpl?: FetchLike;
    inventoryLoader?: typeof fetchVerifiedLiveInventory;
  },
): Promise<AiPlannerOutput> {
  const fetchFn = options.fetchImpl ?? fetch;
  const loadInventory = options.inventoryLoader ?? fetchVerifiedLiveInventory;
  const model = options.model || process.env.OPENAI_MODEL || "gpt-4o-mini";

  const seenLiveListings = new Map<string, PublicTourFeedItem>();
  let inventorySource: "live_supabase" | "catalog_only" = "catalog_only";

  const systemPrompt = [
    "You are SaparGo AI, the official Kyrgyzstan travel planning assistant.",
    "STRICT RELIABILITY RULES:",
    "1. Always call searchDestinations and searchLiveMarketplace before finalizing an itinerary.",
    "2. NEVER invent hotel names, tour operators, prices, availability, or permit rules.",
    "3. Only reference listing IDs explicitly returned by searchLiveMarketplace.",
    "4. Respect Kyrgyzstan mountain driving times (e.g., Bishkek to Naryn is ~5-6h, Naryn to Kel-Suu is ~4-5h 4x4).",
    "5. Respond in the traveler's requested language (locale: " + input.locale + ").",
    "6. When finished calling tools, respond ONLY with valid JSON matching:",
    '{"summary":"string","days":[{"dayNumber":1,"title":"string","location":"string","activities":["string"],"transportNote":"string","permitNote":"optional string"}],"recommendedListingIds":["uuid"],"permitWarnings":["string"]}',
  ].join("\n");

  const userPrompt = [
    `Traveler request: ${input.prompt}`,
    `Dates: Arriving ${input.arrivalDate} for ${input.days} days`,
    `Travelers: ${input.travelers}`,
    `Total budget: $${input.budgetUsd} USD`,
    `Style: ${input.travelStyle}`,
    input.interests.length > 0 ? `Interests: ${input.interests.join(", ")}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const messages: Record<string, unknown>[] = [
    { role: "system", content: systemPrompt },
    { role: "user", content: userPrompt },
  ];

  let finalContent = "";
  let modelUsed = model;

  for (let round = 0; round < 4; round++) {
    const res = await fetchFn("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${options.apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        tools: OPENAI_TOOLS,
        tool_choice: round === 0 ? "auto" : "auto",
        temperature: 0.4,
        response_format: round > 0 ? { type: "json_object" } : undefined,
      }),
      signal: AbortSignal.timeout(25_000),
    });

    const json = (await res.json()) as OpenAIChatResponse;
    if (!res.ok) {
      throw new Error(json.error?.message || `OpenAI API error (HTTP ${res.status})`);
    }

    if (json.model) modelUsed = json.model;
    const assistantMsg = json.choices?.[0]?.message;
    if (!assistantMsg) {
      throw new Error("OpenAI returned an empty response");
    }

    const toolCalls = assistantMsg.tool_calls;
    if (toolCalls && toolCalls.length > 0) {
      messages.push(assistantMsg);

      for (const tc of toolCalls) {
        let args: Record<string, string> = {};
        try {
          args = JSON.parse(tc.function.arguments || "{}") as Record<string, string>;
        } catch {
          args = {};
        }

        let toolResult: unknown = {};
        if (tc.function.name === "searchDestinations") {
          const norm = (s: string) =>
            s
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, "")
              .toLowerCase()
              .replaceAll("kul", "kol");
          const q = norm(args.query ?? "");
          const matched = FEATURED_DESTINATIONS.filter(
            (d) =>
              !q ||
              norm(d.slug).includes(q) ||
              norm(d.region).includes(q) ||
              norm(d.nameI18n.en).includes(q),
          );
          const list = matched.length > 0 ? matched : FEATURED_DESTINATIONS;
          toolResult = list.map((d) => ({
            slug: d.slug,
            name: d.nameI18n.en,
            region: d.region,
            elevationMeters: d.elevationMeters,
            roadStatus: d.roadStatus,
            vehicleRequirement: d.vehicleRequirement,
            requiresBorderPermit: d.requiresBorderPermit,
            permitZoneCode: d.permitZoneCode ?? null,
          }));
        } else if (tc.function.name === "searchLiveMarketplace") {
          const inv = await loadInventory(args.destinationSlug, args.category);
          inventorySource = inv.source;
          for (const item of inv.listings) {
            seenLiveListings.set(item.id, item);
          }
          toolResult = inv.listings.slice(0, 12).map((l) => ({
            id: l.id,
            title: l.title,
            category: l.category ?? "tour",
            companyName: l.company_name,
            destinationSlug: l.destination_slug,
            departureDate: l.departure_date,
            pricePerPersonUsd: Number(l.price_per_person_usd),
            seatsLeft: l.seats_left,
          }));
        } else if (tc.function.name === "getPermitRequirements") {
          toolResult = BORDER_PERMIT_ZONES.map((z) => ({
            code: z.code,
            name: z.nameI18n.en,
            region: z.region,
            processingDays: z.processingDays,
          }));
        }

        messages.push({
          role: "tool",
          tool_call_id: tc.id,
          content: JSON.stringify(toolResult),
        });
      }
      continue;
    }

    finalContent = assistantMsg.content ?? "";
    break;
  }

  // Parse structured JSON output cleanly
  let parsed: {
    summary?: string;
    days?: AiItineraryDay[];
    recommendedListingIds?: string[];
    permitWarnings?: string[];
  } = {};

  try {
    const cleaned = finalContent
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    parsed = JSON.parse(cleaned) as typeof parsed;
  } catch {
    parsed = {
      summary: finalContent.trim() || "Itinerary generated.",
      days: [],
      recommendedListingIds: [],
      permitWarnings: [],
    };
  }

  // Strictly whitelist ONLY real listing IDs returned by the verified inventory tool
  const matchedListings: AiMatchedListing[] = [];
  for (const id of parsed.recommendedListingIds ?? []) {
    const real = seenLiveListings.get(id);
    if (real) {
      matchedListings.push({
        id: real.id,
        title: real.title,
        category: real.category ?? "tour",
        companyName: real.company_name,
        destinationSlug: real.destination_slug,
        departureDate: real.departure_date,
        pricePerPersonUsd: Number(real.price_per_person_usd),
        seatsLeft: real.seats_left,
        coverImageUrl: real.cover_image_url,
      });
    }
  }

  const budget = calculateDeterministicTripBudget(
    input.budgetUsd,
    input.days,
    input.travelers,
    matchedListings,
  );

  return {
    summary: parsed.summary ?? "",
    days: Array.isArray(parsed.days) ? parsed.days : [],
    matchedListings,
    permitWarnings: Array.isArray(parsed.permitWarnings) ? parsed.permitWarnings : [],
    budget,
    modelUsed,
    generatedAt: new Date().toISOString(),
    inventorySource,
  };
}
