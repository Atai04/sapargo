import assert from "node:assert/strict";
import test from "node:test";
import { CENTRAL_ASIA_ROUTES, calculatePamirSplitQuote } from "./central-asia.ts";

test("CENTRAL_ASIA_ROUTES covers Pamir Highway (TJ) and Kazakhstan routes with valid GPS", () => {
  const countries = new Set(CENTRAL_ASIA_ROUTES.map((r) => r.country));
  assert.ok(countries.has("tajikistan"));
  assert.ok(countries.has("kazakhstan"));
  assert.ok(countries.has("silk_road"));

  for (const route of CENTRAL_ASIA_ROUTES) {
    assert.ok(route.latitude >= 36 && route.latitude <= 46, `lat out of bounds for ${route.id}`);
    assert.ok(route.longitude >= 68 && route.longitude <= 82, `lng out of bounds for ${route.id}`);
    assert.ok((route.titleI18n.ko ?? "").length > 0, `Korean translation missing for ${route.id}`);
    assert.ok((route.titleI18n.ar ?? "").length > 0, `Arabic translation missing for ${route.id}`);
  }
});

test("calculatePamirSplitQuote splits Land Cruiser cost and 15% online deposit accurately", () => {
  const quote = calculatePamirSplitQuote({
    fullVehicleUsd: 1480,
    maxSeats: 4,
    seatsRequested: 2,
  });

  assert.equal(quote.perSeatUsd, 370);
  assert.equal(quote.totalRequestedUsd, 740);
  assert.equal(quote.depositOnlineUsd, 111);
  assert.equal(quote.remainingCashUsd, 629);
  assert.ok(quote.remainingCashKgs > 50000);
});
