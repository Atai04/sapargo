import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDriverOrderTelegramPayload,
  buildTransferDispatchTelegramPayload,
  parseCompanyApprovalCallbackData,
  parseDriverCallbackData,
  parseTransferCallbackData,
  sendDriverOrderNotification,
  sendTransferDispatchNotification,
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

test("buildTransferDispatchTelegramPayload builds privacy-safe 1-tap claim card", () => {
  const payload = buildTransferDispatchTelegramPayload({
    bookingRef: "FRU-4821",
    flightNumber: "TK344",
    arrivalLabel: "2026-07-15 14:30 (KG)",
    hotelAddress: "Orion Hotel Bishkek",
    passengersCount: 2,
    luggageCount: 3,
    vehicleClass: "sedan",
    driverPayoutKgs: 1936,
  });

  assert.ok(payload.text.includes("#FRU-4821"));
  assert.ok(payload.text.includes("TK344"));
  assert.ok(payload.text.includes("1 936 сом"));
  assert.equal(payload.reply_markup.inline_keyboard[0]?.[0]?.callback_data, "transfer_accept:FRU-4821");
});

test("parseTransferCallbackData extracts bookingRef safely", () => {
  assert.deepEqual(parseTransferCallbackData("transfer_accept:FRU-4821"), {
    action: "accept",
    bookingRef: "FRU-4821",
  });
  assert.equal(parseTransferCallbackData("transfer_accept:"), null);
  assert.equal(parseTransferCallbackData("ride_accept:123"), null);
});

test("sendTransferDispatchNotification simulates cleanly when bot token is omitted", async () => {
  const result = await sendTransferDispatchNotification({
    bookingRef: "FRU-9001",
    flightNumber: "FZ745",
    arrivalLabel: "2026-08-10 04:15 (KG)",
    hotelAddress: "Sheraton Bishkek",
    passengersCount: 3,
    luggageCount: 4,
    vehicleClass: "comfort_minivan",
    driverPayoutKgs: 2992,
  });

  assert.equal(result.mode, "simulated");
  assert.equal(result.delivered, false);
  assert.ok(result.payload.text.includes("FRU-9001"));
});

test("parseCompanyApprovalCallbackData extracts approve/reject action and companyId", () => {
  assert.deepEqual(parseCompanyApprovalCallbackData("company_approve:comp-42"), {
    action: "approve",
    companyId: "comp-42",
  });
  assert.deepEqual(parseCompanyApprovalCallbackData("company_reject:comp-99"), {
    action: "reject",
    companyId: "comp-99",
  });
  assert.equal(parseCompanyApprovalCallbackData("company_approve:"), null);
});
