import assert from "node:assert/strict";
import test from "node:test";
import jsQR from "jsqr";
import { PNG } from "pngjs";
import QRCode from "qrcode";
import { signTicketToken, verifyTicketToken } from "../../../../packages/db/src/tickets.ts";
import {
  calculateCartSummary,
  convertUsdAmount,
  filterAndSortPublicFeed,
  formatCurrencyAmount,
  isTestListingRecord,
  mergeByKey,
  type PublicTourFeedItem,
} from "./marketplace-logic.ts";

const SAMPLE_FEED: PublicTourFeedItem[] = [
  {
    id: "1",
    title: "test tur",
    category: "tour",
    price_unit: "person",
    destination_slug: "kel-suu",
    departure_city: "Bishkek",
    departure_date: "2027-06-15",
    duration_days: 2,
    price_per_person_usd: 100,
    total_seats: 6,
    booked_seats: 0,
    seats_left: 6,
    cover_image_url: "https://example.com/1.jpg",
    description: "Bishkekten cikariz",
    included_items: [],
    status: "published",
    company_id: "c1",
    company_name: "Test Co",
    company_city: "Bishkek",
    company_instagram: null,
  },
  {
    id: "2",
    title: "Kel-Suu 2-Day 4x4 Expedition",
    category: "tour",
    price_unit: "person",
    destination_slug: "kel-suu",
    departure_city: "Bishkek",
    departure_date: "2027-07-10",
    duration_days: 2,
    price_per_person_usd: 140,
    total_seats: 6,
    booked_seats: 2,
    seats_left: 4,
    cover_image_url: "https://example.com/2.jpg",
    description: "Real expedition to Kel-Suu alpine lake",
    included_items: ["4x4", "Yurt"],
    status: "published",
    company_id: "c2",
    company_name: "Nomad Peaks KG",
    company_city: "Bishkek",
    company_instagram: "nomadpeaks",
  },
  {
    id: "3",
    title: "Son-Köl Lakeside Boz Üy Camp",
    category: "yurt",
    price_unit: "night",
    destination_slug: "son-kul",
    departure_city: "Kochkor",
    departure_date: "2027-07-05",
    duration_days: 1,
    price_per_person_usd: 55,
    total_seats: 10,
    booked_seats: 1,
    seats_left: 9,
    cover_image_url: "https://example.com/3.jpg",
    description: "Authentic heated yurt by Son-Köl",
    included_items: ["Dinner", "Breakfast"],
    status: "published",
    company_id: "c3",
    company_name: "Son-Kol Yurts",
    company_city: "Kochkor",
    company_instagram: null,
  },
];

test("QR code generated with qrcode is machine-readable by independent jsQR decoder and passes HMAC verification", async () => {
  const secret = "independent-qr-test-secret";
  const token = signTicketToken("TOUR-7742", secret, 3600);
  const pngBuffer = await QRCode.toBuffer(token, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 240,
  });

  const decodedPng = PNG.sync.read(pngBuffer);
  const qr = jsQR(new Uint8ClampedArray(decodedPng.data), decodedPng.width, decodedPng.height);

  assert.ok(qr, "jsQR must decode the generated QR PNG");
  assert.equal(qr.data, token);

  const verified = verifyTicketToken(qr.data, secret);
  assert.equal(verified.valid, true);
  if (verified.valid) {
    assert.equal(verified.payload.ref, "TOUR-7742");
  }
});

test("isTestListingRecord and filterAndSortPublicFeed isolate test listings and apply all search parameters", () => {
  assert.equal(isTestListingRecord({ title: "test tur", description: "Bishkekten cikariz" }), true);
  assert.equal(isTestListingRecord({ title: "Kel-Suu Expedition", description: "Real tour" }), false);

  const allReal = filterAndSortPublicFeed(SAMPLE_FEED, {});
  assert.equal(allReal.length, 2);
  assert.ok(allReal.every((x) => x.id !== "1"));

  const kelSuuOnly = filterAndSortPublicFeed(SAMPLE_FEED, { destination: "kel-suu" });
  assert.equal(kelSuuOnly.length, 1);
  assert.equal(kelSuuOnly[0]?.id, "2");

  const yurtOnly = filterAndSortPublicFeed(SAMPLE_FEED, { category: "yurt" });
  assert.equal(yurtOnly.length, 1);
  assert.equal(yurtOnly[0]?.id, "3");

  const sortedAsc = filterAndSortPublicFeed(SAMPLE_FEED, { sort: "price_asc" });
  assert.equal(sortedAsc[0]?.id, "3");
  assert.equal(sortedAsc[1]?.id, "2");

  const minSeats = filterAndSortPublicFeed(SAMPLE_FEED, { guests: 6 });
  assert.equal(minSeats.length, 1);
  assert.equal(minSeats[0]?.id, "3");
});

test("calculateCartSummary computes exact 15% deposit, 85% balance, and detects schedule conflicts", () => {
  const cart = [
    {
      serviceDate: "2027-07-10",
      quantity: 2,
      unitPriceUsd: 140,
      depositRate: 0.15,
    },
    {
      serviceDate: "2027-07-10",
      quantity: 1,
      unitPriceUsd: 60,
      depositRate: 0.15,
    },
  ];

  const summary = calculateCartSummary(cart);
  assert.equal(summary.subtotalUsd, 340);
  assert.equal(summary.depositDueOnlineUsd, 51);
  assert.equal(summary.remainingBalanceUsd, 289);
  assert.equal(summary.totalItems, 3);
  assert.deepEqual(summary.scheduleConflictDates, ["2027-07-10"]);
});

test("mergeByKey deduplicates anonymous and remote favorites cleanly", () => {
  const local = [
    { key: "tour:1", title: "A" },
    { key: "yurt:2", title: "B" },
  ];
  const remote = [{ key: "tour:1", title: "A" }];
  const merged = mergeByKey(local, remote);
  assert.equal(merged.length, 2);
});

test("currency conversion uses exact rates and formats KGS and international currencies", () => {
  const mockRates = {
    USD: 1,
    KGS: 87.5,
    EUR: 0.92,
    TRY: 35.5,
    RUB: 96,
    KZT: 510,
    GBP: 0.79,
    CNY: 7.25,
    AED: 3.67,
    KRW: 1390,
    JPY: 152,
  };
  assert.equal(convertUsdAmount(100, "KGS", mockRates), 8750);
  assert.equal(formatCurrencyAmount(100, "KGS", mockRates), "8,750 сом");
  assert.equal(formatCurrencyAmount(100, "EUR", mockRates), "€92");
  assert.equal(formatCurrencyAmount(100, "GBP", mockRates), "£79");
});
