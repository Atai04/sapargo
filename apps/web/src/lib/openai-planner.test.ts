import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateDeterministicTripBudget,
  runSaparGoAiPlanner,
} from "./openai-planner.ts";
import type { PublicTourFeedItem } from "./marketplace-logic.ts";

const REAL_LISTING: PublicTourFeedItem = {
  id: "real-uuid-101",
  title: "Kel-Suu 2-Day 4x4 Expedition",
  category: "tour",
  price_unit: "person",
  destination_slug: "kel-suu",
  departure_city: "Bishkek",
  departure_date: "2027-06-18",
  duration_days: 2,
  price_per_person_usd: 150,
  total_seats: 6,
  booked_seats: 2,
  seats_left: 4,
  cover_image_url: "https://example.com/kelsuu.jpg",
  description: "Verified 4x4 trip to Kel-Suu",
  included_items: ["4x4", "Yurt"],
  status: "published",
  company_id: "comp-1",
  company_name: "Nomad Peaks KG",
  company_city: "Bishkek",
  company_instagram: "nomadpeaks",
};

test("calculateDeterministicTripBudget computes exact per-person, per-day, and remaining budget", () => {
  const res = calculateDeterministicTripBudget(1000, 5, 2, [{ pricePerPersonUsd: 150 }]);
  assert.equal(res.totalBudgetUsd, 1000);
  assert.equal(res.budgetPerPersonUsd, 500);
  assert.equal(res.budgetPerDayUsd, 200);
  assert.equal(res.matchedListingsTotalUsd, 300);
  assert.equal(res.estimatedRemainingForFoodAndLocalUsd, 700);
  assert.equal(res.withinBudget, true);
});

test("runSaparGoAiPlanner executes OpenAI tool calling, grounds in live inventory, and drops fabricated listing IDs", async () => {
  let callCount = 0;

  const mockedFetch: typeof fetch = async (_url, init) => {
    callCount += 1;
    // Verify API key is passed only in Authorization header
    const headers = init?.headers as Record<string, string>;
    assert.equal(headers.Authorization, "Bearer mock-test-key");

    if (callCount === 1) {
      return new Response(
        JSON.stringify({
          model: "gpt-4o-mini",
          choices: [
            {
              message: {
                role: "assistant",
                content: null,
                tool_calls: [
                  {
                    id: "tc_1",
                    type: "function",
                    function: { name: "searchLiveMarketplace", arguments: '{"destinationSlug":"kel-suu"}' },
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    return new Response(
      JSON.stringify({
        model: "gpt-4o-mini",
        choices: [
          {
            message: {
              role: "assistant",
              content: JSON.stringify({
                summary: "5-day alpine lakes itinerary for 2 travelers.",
                days: [
                  {
                    dayNumber: 1,
                    title: "Bishkek to Naryn",
                    location: "Naryn",
                    activities: ["Depart Bishkek", "Stop at Burana Tower"],
                    transportNote: "5.5 hours paved road",
                  },
                ],
                // Includes one real ID and one hallucinated ID that MUST be filtered out
                recommendedListingIds: ["real-uuid-101", "hallucinated-hotel-999"],
                permitWarnings: ["Kel-Suu requires a Naryn border zone permit."],
              }),
            },
          },
        ],
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  };

  const plan = await runSaparGoAiPlanner(
    {
      prompt: "5 days to Kel-Suu for 2 people",
      locale: "en",
      days: 5,
      travelers: 2,
      budgetUsd: 1000,
      arrivalDate: "2027-06-15",
      travelStyle: "Adventure",
      interests: ["Alpine Lakes"],
    },
    {
      apiKey: "mock-test-key",
      fetchImpl: mockedFetch,
      inventoryLoader: async () => ({ listings: [REAL_LISTING], source: "live_supabase" }),
    },
  );

  assert.equal(callCount, 2);
  assert.equal(plan.modelUsed, "gpt-4o-mini");
  assert.equal(plan.inventorySource, "live_supabase");
  assert.equal(plan.days.length, 1);
  // Anti-hallucination check: only the real listing survives
  assert.equal(plan.matchedListings.length, 1);
  assert.equal(plan.matchedListings[0]?.id, "real-uuid-101");
  assert.equal(plan.budget.matchedListingsTotalUsd, 300);
  assert.equal(plan.budget.withinBudget, true);
});
