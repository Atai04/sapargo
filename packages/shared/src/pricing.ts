/**
 * Pricing, Commission & Disintermediation Protection Logic (PLAN.md Sections 1 & 6)
 *
 * Rule: Driver/host contact details remain locked until the traveler pays the
 * platform commission/deposit online. Remaining balance may be paid in cash or online.
 */

export const DEFAULT_RIDE_COMMISSION_RATE = 0.15; // 15% - 20%
export const DEFAULT_STAY_COMMISSION_RATE = 0.15; // 12% - 18%
export const DEFAULT_USD_TO_KGS_RATE = 87.5; // Approximate KGS per USD

export interface SharedRideSeatQuote {
  seatsRequested: number;
  effectiveGroupSize: number;
  pricePerSeatUsd: number;
  subtotalUsd: number;
  /** Paid online upfront to lock seat & guarantee platform commission */
  depositDueOnlineUsd: number;
  /** Paid directly to the verified driver upon meetup (or 0 if prepaid) */
  remainingCashToDriverUsd: number;
  remainingCashToDriverKgs: number;
  commissionRate: number;
}

export function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}

export function usdToKgs(amountUsd: number, rate = DEFAULT_USD_TO_KGS_RATE): number {
  return Math.round(amountUsd * rate);
}

/**
 * Calculates per-seat quote for joining or starting a shared 4x4 group.
 * As more seats fill, the per-seat cost decreases proportionally up to totalSeats.
 */
export function calculateSharedRideQuote(params: {
  totalVehiclePriceUsd: number;
  totalSeats: number;
  seatsRequested: number;
  commissionRate?: number;
  fullPrepayment?: boolean;
  usdToKgsRate?: number;
}): SharedRideSeatQuote {
  const {
    totalVehiclePriceUsd,
    totalSeats,
    seatsRequested,
    commissionRate = DEFAULT_RIDE_COMMISSION_RATE,
    fullPrepayment = false,
    usdToKgsRate = DEFAULT_USD_TO_KGS_RATE,
  } = params;

  if (totalSeats <= 0 || seatsRequested <= 0 || seatsRequested > totalSeats) {
    throw new Error("Invalid seat counts for shared ride quote");
  }
  if (totalVehiclePriceUsd <= 0) {
    throw new Error("Vehicle price must be positive");
  }

  const pricePerSeatUsd = roundCurrency(totalVehiclePriceUsd / totalSeats);
  const subtotalUsd = roundCurrency(pricePerSeatUsd * seatsRequested);
  const commissionUsd = roundCurrency(subtotalUsd * commissionRate);

  const depositDueOnlineUsd = fullPrepayment ? subtotalUsd : commissionUsd;
  const remainingCashToDriverUsd = roundCurrency(subtotalUsd - depositDueOnlineUsd);

  return {
    seatsRequested,
    effectiveGroupSize: totalSeats,
    pricePerSeatUsd,
    subtotalUsd,
    depositDueOnlineUsd,
    remainingCashToDriverUsd,
    remainingCashToDriverKgs: usdToKgs(remainingCashToDriverUsd, usdToKgsRate),
    commissionRate,
  };
}

export interface BorderPermitQuote {
  travelersCount: number;
  pricePerTravelerUsd: number;
  agencyCostPerTravelerUsd: number;
  totalAmountUsd: number;
  totalAgencyCostUsd: number;
  netServiceFeeUsd: number;
}

export function calculateBorderPermitQuote(params: {
  travelersCount: number;
  agencyCostPerTravelerUsd: number;
  serviceFeePerTravelerUsd: number;
}): BorderPermitQuote {
  const { travelersCount, agencyCostPerTravelerUsd, serviceFeePerTravelerUsd } = params;
  if (travelersCount <= 0) {
    throw new Error("At least one traveler is required");
  }

  const pricePerTravelerUsd = roundCurrency(
    agencyCostPerTravelerUsd + serviceFeePerTravelerUsd,
  );
  const totalAmountUsd = roundCurrency(pricePerTravelerUsd * travelersCount);
  const totalAgencyCostUsd = roundCurrency(agencyCostPerTravelerUsd * travelersCount);
  const netServiceFeeUsd = roundCurrency(totalAmountUsd - totalAgencyCostUsd);

  return {
    travelersCount,
    pricePerTravelerUsd,
    agencyCostPerTravelerUsd,
    totalAmountUsd,
    totalAgencyCostUsd,
    netServiceFeeUsd,
  };
}
