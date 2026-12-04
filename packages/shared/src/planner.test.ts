import assert from "node:assert/strict";
import test from "node:test";
import { generateKyrgyzstanTripPlan } from "./planner.ts";

test("generateKyrgyzstanTripPlan builds a 7-day summer itinerary with border permit detection", () => {
  const plan = generateKyrgyzstanTripPlan({
    days: 7,
    budgetPerPersonUsd: 700,
    travelers: 2,
    season: "summer",
    interests: ["yurts", "4x4_adventure", "lakes"],
    startCity: "Bishkek",
  });

  assert.equal(plan.days.length, 7);
  assert.equal(plan.requiresBorderPermit, true);
  assert.equal(plan.borderPermitCostPerPersonUsd, 45);
  assert.ok(plan.totalPerPersonUsd > 0);
  assert.equal(plan.totalGroupUsd, plan.totalPerPersonUsd * 2);
  assert.ok(plan.offlinePackTotalMb > 0);
});

test("generateKyrgyzstanTripPlan builds a winter ski itinerary with no border permit needed", () => {
  const plan = generateKyrgyzstanTripPlan({
    days: 4,
    budgetPerPersonUsd: 500,
    travelers: 2,
    season: "winter",
    interests: ["winter_ski"],
    startCity: "Bishkek",
  });

  assert.equal(plan.days.length, 4);
  assert.equal(plan.requiresBorderPermit, false);
  assert.equal(plan.borderPermitCostPerPersonUsd, 0);
  assert.ok(plan.days.some((d) => d.destination.slug === "chunkurchak"));
});
