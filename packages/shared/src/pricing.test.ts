import assert from "node:assert/strict";
import test from "node:test";
import { calculateBorderPermitQuote, calculateSharedRideQuote } from "./pricing.ts";

test("calculateSharedRideQuote splits vehicle cost and reserves 15% commission as deposit", () => {
  const quote = calculateSharedRideQuote({
    totalVehiclePriceUsd: 260,
    totalSeats: 4,
    seatsRequested: 2,
    commissionRate: 0.15,
  });

  assert.equal(quote.pricePerSeatUsd, 65);
  assert.equal(quote.subtotalUsd, 130);
  assert.equal(quote.depositDueOnlineUsd, 19.5);
  assert.equal(quote.remainingCashToDriverUsd, 110.5);
});

test("calculateBorderPermitQuote computes net platform service fee accurately", () => {
  const quote = calculateBorderPermitQuote({
    travelersCount: 2,
    agencyCostPerTravelerUsd: 25,
    serviceFeePerTravelerUsd: 20,
  });

  assert.equal(quote.pricePerTravelerUsd, 45);
  assert.equal(quote.totalAmountUsd, 90);
  assert.equal(quote.totalAgencyCostUsd, 50);
  assert.equal(quote.netServiceFeeUsd, 40);
});
