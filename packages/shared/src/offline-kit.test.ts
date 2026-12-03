import assert from "node:assert/strict";
import test from "node:test";
import { FEATURED_DESTINATIONS } from "./kyrgyzstan.ts";
import {
  FAIR_PRICE_GUIDE,
  OFFLINE_REGIONAL_PACKS,
  PHRASE_CARDS,
  generateDestinationGpx,
} from "./offline-kit.ts";

test("all 12 Kyrgyzstan destinations have unique slugs and valid GPS bounds", () => {
  assert.equal(FEATURED_DESTINATIONS.length, 12);
  const slugs = new Set(FEATURED_DESTINATIONS.map((d) => d.slug));
  assert.equal(slugs.size, 12);

  for (const dest of FEATURED_DESTINATIONS) {
    assert.ok(dest.latitude >= 39 && dest.latitude <= 43.5, `Invalid lat for ${dest.slug}`);
    assert.ok(dest.longitude >= 69 && dest.longitude <= 80.5, `Invalid lon for ${dest.slug}`);
    assert.ok(dest.waypoints.length >= 1, `Missing waypoints for ${dest.slug}`);
  }
});

test("generateDestinationGpx produces valid GPX 1.1 XML with waypoints", () => {
  const kelSuu = FEATURED_DESTINATIONS[0]!;
  const gpx = generateDestinationGpx(kelSuu);
  assert.ok(gpx.includes('version="1.1"'));
  assert.ok(gpx.includes("Kel-Suu Lake"));
  assert.ok(gpx.includes("Kok-Kiya Border Post"));
  assert.ok(gpx.includes("<trkpt"));
});

test("offline kit catalogs contain packs, fair prices, and phrase cards", () => {
  assert.ok(OFFLINE_REGIONAL_PACKS.length >= 4);
  assert.ok(FAIR_PRICE_GUIDE.length >= 7);
  assert.ok(PHRASE_CARDS.length >= 10);
});
