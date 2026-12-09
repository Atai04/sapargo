import assert from "node:assert/strict";
import test from "node:test";
import {
  COMBO_PACKAGES,
  LOCAL_EXPERIENCES,
  VERIFIED_YURT_CAMPS,
  build2GisUrl,
  buildGoogleMapsUrl,
  calculateStayQuote,
} from "./stays.ts";

test("Phase 2 catalog has verified yurt camps, experiences, and combos with valid KG GPS", () => {
  assert.ok(VERIFIED_YURT_CAMPS.length >= 5);
  assert.ok(LOCAL_EXPERIENCES.length >= 4);
  assert.ok(COMBO_PACKAGES.length >= 3);

  for (const camp of VERIFIED_YURT_CAMPS) {
    assert.ok(camp.latitude > 39 && camp.latitude < 43.5);
    assert.ok(camp.longitude > 69 && camp.longitude < 81);
    assert.ok(camp.pricePerPersonUsd > 0);
  }
});

test("build2GisUrl and buildGoogleMapsUrl produce valid navigation links", () => {
  const dgis = build2GisUrl(41.8428, 75.1342);
  assert.equal(dgis, "https://2gis.kg/geo/75.134200,41.842800?m=75.134200%2C41.842800%2F14");

  const dgisNamed = build2GisUrl(40.6389, 76.4056, "Озеро Кель-Суу");
  assert.ok(dgisNamed.startsWith("https://2gis.kg/search/"));
  assert.ok(dgisNamed.includes("76.405600%2C40.638900%2F13"));

  const gmaps = buildGoogleMapsUrl(41.8428, 75.1342);
  assert.equal(gmaps, "https://www.google.com/maps/search/?api=1&query=41.842800,75.134200");
});

test("calculateStayQuote splits 15% deposit online and balance to host on arrival", () => {
  const quote = calculateStayQuote({
    pricePerPersonUsd: 40,
    guests: 2,
    nights: 2,
  });
  assert.equal(quote.totalUsd, 160);
  assert.equal(quote.depositOnlineUsd, 24);
  assert.equal(quote.payHostOnArrivalUsd, 136);
});
