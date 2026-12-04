import { DEFAULT_RIDE_COMMISSION_RATE, DEFAULT_USD_TO_KGS_RATE } from "./pricing.ts";
import type { LocalizedText } from "./schemas.ts";

/**
 * Phase 3: Mobile-First Supplier Portal (PLAN.md Section 4)
 * Built for Kyrgyzstan 4x4 drivers and yurt camp hosts (opens cleanly from Telegram bot links).
 * Includes booking accept/decline flow, availability calendar, and MBank/ELQR KGS payout breakdown.
 */

export type SupplierRole = "driver_4x4" | "yurt_host";
export type SupplierBookingStatus = "pending" | "confirmed" | "declined";
export type CalendarDayStatus = "available" | "booked" | "unavailable";

export interface SupplierBookingRequest {
  id: string;
  role: SupplierRole;
  titleI18n: LocalizedText;
  dateRange: string;
  guests: number;
  grossUsd: number;
  travelerName: string;
  travelerLang: string;
  pickupOrNotesI18n: LocalizedText;
  status: SupplierBookingStatus;
}

export interface SupplierPayoutSummary {
  confirmedCount: number;
  pendingCount: number;
  grossUsd: number;
  commissionUsd: number;
  netPayoutUsd: number;
  netPayoutKgs: number;
}

export function calculateSupplierPayoutSummary(
  bookings: readonly SupplierBookingRequest[],
  commissionRate: number = DEFAULT_RIDE_COMMISSION_RATE,
): SupplierPayoutSummary {
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const pending = bookings.filter((b) => b.status === "pending");
  const grossUsd = confirmed.reduce((sum, b) => sum + b.grossUsd, 0);
  const commissionUsd = Math.round(grossUsd * commissionRate);
  const netPayoutUsd = grossUsd - commissionUsd;
  const netPayoutKgs = Math.round(netPayoutUsd * DEFAULT_USD_TO_KGS_RATE);

  return {
    confirmedCount: confirmed.length,
    pendingCount: pending.length,
    grossUsd,
    commissionUsd,
    netPayoutUsd,
    netPayoutKgs,
  };
}

export const SAMPLE_SUPPLIER_BOOKINGS: readonly SupplierBookingRequest[] = [
  {
    id: "SPG-401",
    role: "driver_4x4",
    titleI18n: {
      en: "Bishkek → Kel-Suu (Toyota Sequoia 4x4)",
      ru: "Бишкек → Кель-Суу (Toyota Sequoia 4x4)",
      tr: "Bişkek → Kel-Suu (Toyota Sequoia 4x4)",
      ky: "Бишкек → Көл-Суу (Toyota Sequoia 4x4)",
      ar: "بيشكيك ← كيل-سو (Toyota Sequoia 4x4)",
      ko: "비슈케크 → 켈수 (토요타 세쿼이아 4x4)",
    },
    dateRange: "15 Jul – 17 Jul",
    guests: 4,
    grossUsd: 380,
    travelerName: "Min-Jae K.",
    travelerLang: "EN / KO",
    pickupOrNotesI18n: {
      en: "Pickup at Bishkek Orion Hotel 07:30. Border permits already approved.",
      ru: "Подача к отелю Orion (Бишкек) в 07:30. Погранпропуска уже готовы.",
      tr: "Bişkek Orion Otel'den 07:30 alış. Sınır izinleri onaylı.",
      ky: "Бишкек Orion мейманканасынан 07:30 алуу. Чек ара уруксаттары даяр.",
      ar: "الالتقاط من فندق أوريون بيشكيك 07:30. تصاريح الحدود جاهزة.",
      ko: "비슈케크 오리온 호텔 07:30 픽업. 국경 허가서 승인 완료.",
    },
    status: "pending",
  },
  {
    id: "SPG-402",
    role: "driver_4x4",
    titleI18n: {
      en: "Osh → Murghab → Khorog (Pamir M41 4x4)",
      ru: "Ош → Мургаб → Хорог (Памир M41 4x4)",
      tr: "Oş → Murgab → Horog (Pamir M41 4x4)",
      ky: "Ош → Мургаб → Хорог (Памир M41 4x4)",
      ar: "أوش ← مورغاب ← خوروغ (طريق بامير M41)",
      ko: "오시 → 무르갑 → 호로그 (파미르 M41 4x4)",
    },
    dateRange: "20 Jul – 26 Jul",
    guests: 3,
    grossUsd: 1110,
    travelerName: "Clara & Marco",
    travelerLang: "EN",
    pickupOrNotesI18n: {
      en: "3 confirmed seats; 1 open seat remaining in Land Cruiser.",
      ru: "3 места оплачены; осталось 1 свободное место в Land Cruiser.",
      tr: "3 koltuk onaylı; Land Cruiser'da 1 boş koltuk kaldı.",
      ky: "3 орун төлөндү; Land Cruiser'де 1 бош орун калды.",
      ar: "3 مقاعد مؤكدة؛ يتبقى مقعد واحد في لاند كروزر.",
      ko: "3석 예약 확정, 랜드크루저 잔여 1석.",
    },
    status: "confirmed",
  },
  {
    id: "SPG-403",
    role: "yurt_host",
    titleI18n: {
      en: "Son-Köl Lakeside Yurt (Heated Stove + Dinner & Breakfast)",
      ru: "Юрта у озера Сон-Куль (печка + ужин и завтрак)",
      tr: "Son-Köl Göl Kenarı Yurdu (Sobalı + Akşam & Kahvaltı)",
      ky: "Соң-Көл боз үйү (меш + кечки тамак жана эртең мененки)",
      ar: "خيمة يورت على بحيرة سون-كول (مدفأة + وجبتان)",
      ko: "송쿨 호숫가 유르트 (난로 + 석식·조식 포함)",
    },
    dateRange: "18 Jul – 20 Jul",
    guests: 2,
    grossUsd: 160,
    travelerName: "Ahmet & Zeynep",
    travelerLang: "TR / EN",
    pickupOrNotesI18n: {
      en: "Requesting 2 horses for morning pasture ride (add-on cash).",
      ru: "Хотят 2 лошади на утреннюю прогулку (доплата на месте).",
      tr: "Sabah yayla gezisi için 2 at talep ediyorlar (yerinde ödeme).",
      ky: "Эртең менен жайлоого 2 ат сурашат (жеринде төлөм).",
      ar: "يطلبان حصانين لجولة صباحية (دفع إضافي في الموقع).",
      ko: "아침 초원 승마용 말 2필 추가 요청 (현장 결제).",
    },
    status: "pending",
  },
  {
    id: "SPG-404",
    role: "yurt_host",
    titleI18n: {
      en: "Kel-Suu Valley Cozy Yurt Camp (2 Nights)",
      ru: "Юртовый лагерь долины Кель-Суу (2 ночи)",
      tr: "Kel-Suu Vadisi Yurt Kampı (2 Gece)",
      ky: "Көл-Суу өрөөнүндөгү боз үй лагери (2 түн)",
      ar: "مخيم يورت وادي كيل-سو (ليلتان)",
      ko: "켈수 계곡 유르트 캠프 (2박)",
    },
    dateRange: "22 Jul – 24 Jul",
    guests: 4,
    grossUsd: 320,
    travelerName: "Elena S.",
    travelerLang: "RU",
    pickupOrNotesI18n: {
      en: "Vegetarian dinner requested; deposit already verified via SaparGo.",
      ru: "Просят вегетарианский ужин; депозит 15% оплачен через SaparGo.",
      tr: "Vejetaryen akşam yemeği istendi; %15 kapora SaparGo'da onaylı.",
      ky: "Вегетариандык кечки тамак суралды; 15% алдын ала төлөм тастыкталды.",
      ar: "طلب عشاء نباتي؛ تم تأكيد العربون عبر SaparGo.",
      ko: "채식 석식 요청, SaparGo 15% 예약금 확인 완료.",
    },
    status: "confirmed",
  },
];
