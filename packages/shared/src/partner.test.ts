import assert from "node:assert/strict";
import test from "node:test";
import {
  SAMPLE_SUPPLIER_BOOKINGS,
  calculateSupplierPayoutSummary,
} from "./partner.ts";

test("calculateSupplierPayoutSummary computes 15% platform fee and net KGS payout for MBank/ELQR", () => {
  const summary = calculateSupplierPayoutSummary(SAMPLE_SUPPLIER_BOOKINGS);
  // Confirmed sample bookings: SPG-402 ($1110) + SPG-404 ($320) = $1430 gross
  assert.equal(summary.confirmedCount, 2);
  assert.equal(summary.pendingCount, 2);
  assert.equal(summary.grossUsd, 1430);
  assert.equal(summary.commissionUsd, 215); // Math.round(1430 * 0.15)
  assert.equal(summary.netPayoutUsd, 1215);
  assert.ok(summary.netPayoutKgs > 100000);
});
