import { z } from "zod";

export const LocalizedTextSchema = z
  .object({
    en: z.string().min(1),
    ru: z.string().optional(),
    tr: z.string().optional(),
    ky: z.string().optional(),
    ar: z.string().optional(),
    ko: z.string().optional(),
  })
  .strict();

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;

export const ProfileRoleSchema = z.enum(["tourist", "driver", "host", "admin"]);
export type ProfileRole = z.infer<typeof ProfileRoleSchema>;

export const CurrencySchema = z.enum(["USD", "KGS", "EUR"]);
export type Currency = z.infer<typeof CurrencySchema>;

export const RoadStatusSchema = z.enum(["open", "caution", "closed_snow"]);
export type RoadStatus = z.infer<typeof RoadStatusSchema>;

export const VehicleRequirementSchema = z.enum([
  "4x4_required",
  "sedan_ok",
  "hiking_only",
]);
export type VehicleRequirement = z.infer<typeof VehicleRequirementSchema>;

export const BorderPermitZoneCodeSchema = z.enum([
  "NARYN_KELSUU",
  "KARAKOL_ENGILCHEK",
  "OSH_LENIN_PEAK",
  "BATKEN_KARAVSHIN",
]);
export type BorderPermitZoneCode = z.infer<typeof BorderPermitZoneCodeSchema>;

export const BorderPermitStatusSchema = z.enum([
  "draft",
  "paid",
  "submitted_to_agency",
  "approved",
  "rejected",
]);
export type BorderPermitStatus = z.infer<typeof BorderPermitStatusSchema>;

export const TravelerPassportSchema = z.object({
  fullName: z.string().min(2).max(120),
  nationality: z.string().min(2).max(60),
  passportNumber: z.string().min(4).max(32),
  dateOfBirth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD"),
});
export type TravelerPassport = z.infer<typeof TravelerPassportSchema>;

export const BorderPermitRequestCreateSchema = z
  .object({
    zoneCode: BorderPermitZoneCodeSchema,
    entryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    exitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    travelers: z.array(TravelerPassportSchema).min(1).max(12),
    passportStoragePaths: z.array(z.string().min(1)).default([]),
  })
  .refine((data) => data.exitDate >= data.entryDate, {
    message: "Exit date must be on or after entry date",
    path: ["exitDate"],
  });
export type BorderPermitRequestCreate = z.infer<typeof BorderPermitRequestCreateSchema>;

export const SharedRideStatusSchema = z.enum([
  "open",
  "confirmed",
  "full",
  "in_progress",
  "completed",
  "cancelled",
]);
export type SharedRideStatus = z.infer<typeof SharedRideStatusSchema>;

export const RideBookingStatusSchema = z.enum([
  "pending_payment",
  "paid",
  "driver_confirmed",
  "cancelled",
  "refunded",
]);
export type RideBookingStatus = z.infer<typeof RideBookingStatusSchema>;

export const SharedRideCreateSchema = z.object({
  destinationId: z.string().uuid(),
  departureCity: z.string().min(2).max(80),
  departureDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  returnDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  totalSeats: z.number().int().min(1).max(12),
  totalVehiclePriceUsd: z.number().positive(),
  commissionRate: z.number().min(0.1).max(0.25).default(0.15),
});
export type SharedRideCreate = z.infer<typeof SharedRideCreateSchema>;

export const RideBookingCreateSchema = z.object({
  rideId: z.string().uuid(),
  seatsBooked: z.number().int().min(1).max(8),
});
export type RideBookingCreate = z.infer<typeof RideBookingCreateSchema>;

export const StayCategorySchema = z.enum([
  "yurt_camp",
  "guesthouse",
  "glamping",
  "horse_trek",
  "eagle_hunt",
  "workshop",
]);
export type StayCategory = z.infer<typeof StayCategorySchema>;

export const PaymentEntityTypeSchema = z.enum([
  "border_permit",
  "ride_booking",
  "stay_booking",
  "airport_transfer",
  "pro_kit",
]);
export type PaymentEntityType = z.infer<typeof PaymentEntityTypeSchema>;

export const PaymentProviderSchema = z.enum([
  "sandbox",
  "freedompay",
  "stripe",
  "revenuecat",
]);
export type PaymentProvider = z.infer<typeof PaymentProviderSchema>;

export const PaymentStatusSchema = z.enum([
  "pending",
  "succeeded",
  "failed",
  "refunded",
]);
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
