import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDriverOrderTelegramPayload,
  parseDriverCallbackData,
  sendDriverOrderNotification,
} from "./telegram.ts";

test("buildDriverOrderTelegramPayload formats bilingual Kyrgyz/Russian order card", () => {
  const payload = buildDriverOrderTelegramPayload({
    bookingId: "booking-402",
    orderNumber: "402",
    routeLabel: "Бишкек → Соң-Көл",
    departureDate: "2026-07-15",
    seatsBooked: 2,
    driverPayoutKgs: 12000,
  });

  assert.ok(payload.text.includes("#402"));
  assert.ok(payload.text.includes("12 000 сом"));
  assert.equal(payload.reply_markup.inline_keyboard[0]?.[0]?.callback_data, "ride_accept:booking-402");
  assert.equal(payload.reply_markup.inline_keyboard[0]?.[1]?.callback_data, "ride_reject:booking-402");
});

test("parseDriverCallbackData extracts action and bookingId safely", () => {
  assert.deepEqual(parseDriverCallbackData("ride_accept:abc-123"), {
    action: "accept",
    bookingId: "abc-123",
  });
  assert.deepEqual(parseDriverCallbackData("ride_reject:xyz-789"), {
    action: "reject",
    bookingId: "xyz-789",
  });
  assert.equal(parseDriverCallbackData("unknown:123"), null);
});

test("sendDriverOrderNotification simulates cleanly when bot token is omitted", async () => {
  const result = await sendDriverOrderNotification({
    bookingId: "booking-1",
    orderNumber: "101",
    routeLabel: "Bishkek → Kel-Suu",
    departureDate: "2026-08-01",
    seatsBooked: 2,
    driverPayoutKgs: 9600,
  });

  assert.equal(result.mode, "simulated");
  assert.equal(result.delivered, false);
  assert.ok(result.payload.text.includes("Bishkek → Kel-Suu"));
});
