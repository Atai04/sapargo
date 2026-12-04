import { FEATURED_DESTINATIONS, type DestinationPreview } from "./kyrgyzstan.ts";
import { DEFAULT_USD_TO_KGS_RATE } from "./pricing.ts";
import type { LocalizedText } from "./schemas.ts";
import {
  LOCAL_EXPERIENCES,
  VERIFIED_YURT_CAMPS,
  type LocalExperienceItem,
  type YurtCampItem,
} from "./stays.ts";

export type TripSeason = "summer" | "shoulder" | "winter";
export type TripInterest =
  | "yurts"
  | "lakes"
  | "trekking"
  | "4x4_adventure"
  | "culture"
  | "winter_ski";

export interface TripPlannerInput {
  days: number;
  budgetPerPersonUsd: number;
  travelers: number;
  season: TripSeason;
  interests: readonly TripInterest[];
  startCity: "Bishkek" | "Osh";
}

export interface PlannedTripDay {
  dayNumber: number;
  destination: DestinationPreview;
  recommendedYurt: YurtCampItem | null;
  recommendedExperience: LocalExperienceItem | null;
  transportMode: "shared_4x4" | "sedan_transfer" | "trekking";
  estimatedDayCostUsd: number;
  highlightI18n: LocalizedText;
}

export interface GeneratedTripPlan {
  input: TripPlannerInput;
  days: PlannedTripDay[];
  requiresBorderPermit: boolean;
  borderPermitCostPerPersonUsd: number;
  estimatedTransportPerPersonUsd: number;
  estimatedStaysPerPersonUsd: number;
  estimatedMealsAndActivitiesPerPersonUsd: number;
  totalPerPersonUsd: number;
  totalGroupUsd: number;
  totalGroupKgs: number;
  withinBudget: boolean;
  budgetDeltaUsd: number;
  offlinePackTotalMb: number;
}

function getDestinationBySlug(slug: string): DestinationPreview {
  return FEATURED_DESTINATIONS.find((d) => d.slug === slug) ?? FEATURED_DESTINATIONS[0]!;
}

function getYurtForDestination(slug: string): YurtCampItem | null {
  return VERIFIED_YURT_CAMPS.find((y) => y.destinationSlug === slug) ?? null;
}

function getExperienceForDestination(slug: string): LocalExperienceItem | null {
  if (slug === "son-kul") {
    return LOCAL_EXPERIENCES.find((e) => e.id === "exp-sonkul-horse") ?? null;
  }
  if (slug === "issyk-kul" || slug === "skazka") {
    return LOCAL_EXPERIENCES.find((e) => e.id === "exp-bokonbayevo-eagle") ?? null;
  }
  if (slug === "jeti-oguz" || slug === "altyn-arashan") {
    return LOCAL_EXPERIENCES.find((e) => e.id === "exp-karakol-dinner") ?? null;
  }
  return null;
}

function selectOrderedRouteSlugs(input: TripPlannerInput): string[] {
  const days = Math.max(2, Math.min(14, Math.round(input.days)));
  const has = (interest: TripInterest) => input.interests.includes(interest);

  // Winter season: accessible year-round gorges, ski ridges & hot springs
  if (input.season === "winter" || has("winter_ski")) {
    const winterPool = [
      "ala-archa",
      "chunkurchak",
      "issyk-kul",
      "skazka",
      "jeti-oguz",
      "altyn-arashan",
      "kol-tor",
    ];
    return Array.from({ length: days }, (_, idx) => winterPool[idx % winterPool.length]!);
  }

  // Osh start (Southern Silk Road → Naryn → Issyk-Kul)
  if (input.startCity === "Osh") {
    const southPool = [
      "arslanbob",
      "son-kul",
      "tash-rabat",
      "kel-suu",
      "issyk-kul",
      "skazka",
      "jeti-oguz",
      "altyn-arashan",
      "ala-kol",
      "ala-archa",
    ];
    return Array.from({ length: days }, (_, idx) => southPool[idx % southPool.length]!);
  }

  // Classic Summer / Shoulder Kyrgyzstan scoring by user interests
  const scored: { slug: string; score: number }[] = [
    {
      slug: "ala-archa",
      score: 6 + (days <= 4 ? 3 : 0) + (has("trekking") ? 2 : 0),
    },
    {
      slug: "son-kul",
      score: 10 + (has("yurts") ? 5 : 0) + (has("lakes") ? 4 : 0) + (has("culture") ? 3 : 0),
    },
    {
      slug: "kel-suu",
      score:
        (input.season === "summer" ? 9 : 4) +
        (has("4x4_adventure") ? 6 : 0) +
        (has("lakes") ? 4 : 0) +
        (days >= 5 ? 3 : -3),
    },
    {
      slug: "tash-rabat",
      score: 7 + (has("culture") ? 5 : 0) + (has("yurts") ? 3 : 0),
    },
    {
      slug: "issyk-kul",
      score: 8 + (has("lakes") ? 3 : 0) + (has("culture") ? 4 : 0) + (has("yurts") ? 2 : 0),
    },
    {
      slug: "skazka",
      score: 7 + (has("culture") ? 2 : 0) + (has("4x4_adventure") ? 1 : 0),
    },
    {
      slug: "jeti-oguz",
      score: 7 + (has("lakes") ? 1 : 0) + (has("yurts") ? 2 : 0),
    },
    {
      slug: "ala-kol",
      score:
        (input.season === "summer" ? 8 : 2) +
        (has("trekking") ? 7 : 0) +
        (has("lakes") ? 3 : 0),
    },
    {
      slug: "altyn-arashan",
      score: 9 + (has("trekking") ? 4 : 0) + (has("4x4_adventure") ? 4 : 0) + (has("yurts") ? 2 : 0),
    },
    {
      slug: "kol-tor",
      score: 6 + (has("trekking") ? 3 : 0) + (has("lakes") ? 2 : 0),
    },
    {
      slug: "chunkurchak",
      score: 5 + (has("culture") ? 2 : 0),
    },
    {
      slug: "arslanbob",
      score: 6 + (has("culture") ? 4 : 0) + (days >= 9 ? 4 : 0),
    },
  ];

  // Pick top N unique destinations, then sort into logical geographic loop from Bishkek
  const geoOrder = [
    "ala-archa",
    "chunkurchak",
    "kol-tor",
    "son-kul",
    "tash-rabat",
    "kel-suu",
    "issyk-kul",
    "skazka",
    "jeti-oguz",
    "ala-kol",
    "altyn-arashan",
    "arslanbob",
  ];

  const topCount = Math.min(days, scored.length);
  const pickedSet = new Set(
    [...scored]
      .sort((a, b) => b.score - a.score)
      .slice(0, topCount)
      .map((item) => item.slug),
  );

  const ordered = geoOrder.filter((slug) => pickedSet.has(slug));
  while (ordered.length < days) {
    // Add an extra rest/exploration day at Son-Köl or Kel-Suu for longer trips
    ordered.push(ordered[ordered.length % ordered.length]!);
  }
  return ordered.slice(0, days);
}

function buildDayHighlight(
  dest: DestinationPreview,
  yurt: YurtCampItem | null,
  exp: LocalExperienceItem | null,
): LocalizedText {
  if (dest.requiresBorderPermit) {
    return {
      en: "Border checkpoint clearance + 4x4 canyon drive + turquoise glacial lake views.",
      ru: "Прохождение погранпоста + джип-тур 4x4 по каньону + бирюзовое озеро.",
      tr: "Sınır kontrolü geçişi + 4x4 kanyon sürüşü + turkuaz buzul gölü keşfi.",
      ky: "Чек ара постунан өтүү + 4x4 капчыгай жолу + көгүлтүр көл жээги.",
      ar: "عبور نقطة التفتيش الحدودية + جولة 4x4 في الوادي + إطلالة البحيرة الفيروزية.",
      ko: "국경 검문소 통과 + 4x4 협곡 드라이브 + 에메랄드 빙하 호수 감상.",
    };
  }
  if (yurt && exp) {
    return {
      en: "Scenic alpine pass + authentic lakeside yurt camp + local nomadic experience.",
      ru: "Живописный горный перевал + ночь в юрте у озера + местное впечатление.",
      tr: "Yüksek dağ geçidi + göl kenarı yurt konaklama + otantik yerel deneyim.",
      ky: "Кооз тоо ашуусу + көл жээгинде боз үй + жергиликтүү салттуу тур.",
      ar: "ممر جبلي خلاب + مبيت في يورت على البحيرة + تجربة محلية أصيلة.",
      ko: "절경 산악 고개 + 호숫가 유르트 숙박 + 현지 유목민 체험.",
    };
  }
  return dest.taglineI18n;
}

/**
 * Generates a complete, budget-aware day-by-day Kyrgyzstan itinerary
 * backed by real SaparGo destinations, verified yurt camps, and 4x4 pricing.
 */
export function generateKyrgyzstanTripPlan(input: TripPlannerInput): GeneratedTripPlan {
  const daysCount = Math.max(2, Math.min(14, Math.round(input.days)));
  const travelers = Math.max(1, Math.min(12, Math.round(input.travelers)));
  const budgetPerPersonUsd = Math.max(150, Math.round(input.budgetPerPersonUsd));

  const routeSlugs = selectOrderedRouteSlugs({
    ...input,
    days: daysCount,
    travelers,
    budgetPerPersonUsd,
  });

  const isComfortTier = budgetPerPersonUsd / daysCount >= 115;
  const mealsPerDayUsd = isComfortTier ? 22 : 14;

  let transportTotal = 0;
  let staysTotal = 0;
  let mealsAndActivitiesTotal = 0;
  let requiresBorderPermit = false;
  const uniquePackSlugs = new Set<string>();
  let offlinePackTotalMb = 0;

  const plannedDays: PlannedTripDay[] = routeSlugs.map((slug, idx) => {
    const dest = getDestinationBySlug(slug);
    const yurt = getYurtForDestination(slug);
    const exp = getExperienceForDestination(slug);

    if (dest.requiresBorderPermit) {
      requiresBorderPermit = true;
    }
    if (!uniquePackSlugs.has(dest.slug)) {
      uniquePackSlugs.add(dest.slug);
      offlinePackTotalMb += dest.offlineBundleSizeMb;
    }

    const transportMode: PlannedTripDay["transportMode"] =
      dest.vehicleRequirement === "hiking_only"
        ? "trekking"
        : dest.vehicleRequirement === "4x4_required"
          ? "shared_4x4"
          : "sedan_transfer";

    // Split multi-person vehicle savings cleanly for larger groups
    const groupDiscount = travelers >= 3 ? 0.88 : 1;
    const dayTransportUsd = Math.round(dest.sampleSharedSeatUsd * 0.72 * groupDiscount);
    const dayStayUsd = yurt ? yurt.pricePerPersonUsd : isComfortTier ? 42 : 26;
    const dayExpUsd = exp && idx % 2 === 1 ? exp.pricePerPersonUsd : 0;
    const dayMealsUsd = yurt?.amenities.mealsIncluded ? 6 : mealsPerDayUsd;

    transportTotal += dayTransportUsd;
    staysTotal += dayStayUsd;
    mealsAndActivitiesTotal += dayMealsUsd + dayExpUsd;

    return {
      dayNumber: idx + 1,
      destination: dest,
      recommendedYurt: yurt,
      recommendedExperience: dayExpUsd > 0 ? exp : null,
      transportMode,
      estimatedDayCostUsd: dayTransportUsd + dayStayUsd + dayMealsUsd + dayExpUsd,
      highlightI18n: buildDayHighlight(dest, yurt, dayExpUsd > 0 ? exp : null),
    };
  });

  const borderPermitCostPerPersonUsd = requiresBorderPermit ? 45 : 0;
  const totalPerPersonUsd =
    transportTotal + staysTotal + mealsAndActivitiesTotal + borderPermitCostPerPersonUsd;
  const totalGroupUsd = totalPerPersonUsd * travelers;
  const totalGroupKgs = Math.round(totalGroupUsd * DEFAULT_USD_TO_KGS_RATE);
  const budgetDeltaUsd = budgetPerPersonUsd - totalPerPersonUsd;

  return {
    input: {
      ...input,
      days: daysCount,
      travelers,
      budgetPerPersonUsd,
    },
    days: plannedDays,
    requiresBorderPermit,
    borderPermitCostPerPersonUsd,
    estimatedTransportPerPersonUsd: transportTotal,
    estimatedStaysPerPersonUsd: staysTotal,
    estimatedMealsAndActivitiesPerPersonUsd: mealsAndActivitiesTotal,
    totalPerPersonUsd,
    totalGroupUsd,
    totalGroupKgs,
    withinBudget: totalPerPersonUsd <= budgetPerPersonUsd,
    budgetDeltaUsd,
    offlinePackTotalMb,
  };
}
