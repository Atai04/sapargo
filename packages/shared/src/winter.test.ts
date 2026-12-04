import assert from "node:assert/strict";
import test from "node:test";
import { WINTER_PACKAGES } from "./winter.ts";

test("WINTER_PACKAGES covers ski resorts, hot springs, and winter tours with valid KG GPS", () => {
  assert.ok(WINTER_PACKAGES.length >= 4);
  const categories = new Set(WINTER_PACKAGES.map((p) => p.category));
  assert.ok(categories.has("ski_resort"));
  assert.ok(categories.has("hot_springs"));
  assert.ok(categories.has("winter_tour"));

  for (const pkg of WINTER_PACKAGES) {
    assert.ok(pkg.latitude > 40 && pkg.latitude < 43.5);
    assert.ok(pkg.longitude > 73 && pkg.longitude < 80);
    assert.ok(pkg.pricePerPersonUsd > 0);
  }
});
