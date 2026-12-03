import {
  FEATURED_DESTINATIONS,
  type BorderPermitZoneCode,
  type DestinationPreview,
  type LocalizedText,
  type RoadStatus,
  type VehicleRequirement,
} from "@sapargo/shared";
import type { SaparGoSupabaseClient } from "./client.ts";

export interface DestinationsLoadResult {
  destinations: DestinationPreview[];
  source: "supabase" | "fallback";
  liveCount: number;
}

const QUERY_TIMEOUT_MS = 1800;
const CACHE_TTL_MS = 30_000;

let cachedResult: { value: DestinationsLoadResult; expiresAt: number } | null = null;

function asLocalizedText(value: unknown, fallback: LocalizedText): LocalizedText {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const rec = value as Record<string, unknown>;
    if (typeof rec.en === "string" && rec.en.length > 0) {
      return {
        en: rec.en,
        ru: typeof rec.ru === "string" ? rec.ru : fallback.ru,
        tr: typeof rec.tr === "string" ? rec.tr : fallback.tr,
        ky: typeof rec.ky === "string" ? rec.ky : fallback.ky,
        ar: typeof rec.ar === "string" ? rec.ar : fallback.ar,
      };
    }
  }
  return fallback;
}

/**
 * Fetches published destinations from live Supabase with a strict timeout and
 * short in-memory cache so pages render fast even on weak mountain connections.
 */
export async function fetchDestinationsWithFallback(
  client: SaparGoSupabaseClient | null,
): Promise<DestinationsLoadResult> {
  if (cachedResult && Date.now() < cachedResult.expiresAt) {
    return cachedResult.value;
  }

  if (!client) {
    return {
      destinations: [...FEATURED_DESTINATIONS],
      source: "fallback",
      liveCount: 0,
    };
  }

  try {
    const queryPromise = client
      .from("destinations")
      .select(
        "slug, name_i18n, summary_i18n, region, requires_border_permit, permit_zone_code, vehicle_requirement, road_status, best_months, latitude, longitude, offline_bundle_size_mb, cover_image_url",
      )
      .eq("is_published", true);

    const timeoutPromise = new Promise<null>((resolve) => {
      setTimeout(() => resolve(null), QUERY_TIMEOUT_MS);
    });

    const response = await Promise.race([queryPromise, timeoutPromise]);

    if (!response || response.error || !response.data || response.data.length === 0) {
      const fallbackResult: DestinationsLoadResult = {
        destinations: [...FEATURED_DESTINATIONS],
        source: "fallback",
        liveCount: 0,
      };
      cachedResult = { value: fallbackResult, expiresAt: Date.now() + 10_000 };
      return fallbackResult;
    }

    const dbBySlug = new Map(response.data.map((row) => [row.slug, row]));

    const merged: DestinationPreview[] = FEATURED_DESTINATIONS.map((local) => {
      const remote = dbBySlug.get(local.slug);
      if (!remote) return local;

      return {
        ...local,
        region: remote.region ?? local.region,
        nameI18n: asLocalizedText(remote.name_i18n, local.nameI18n),
        summaryI18n: asLocalizedText(remote.summary_i18n, local.summaryI18n),
        requiresBorderPermit: remote.requires_border_permit ?? local.requiresBorderPermit,
        permitZoneCode:
          (remote.permit_zone_code as BorderPermitZoneCode | null) ?? local.permitZoneCode,
        vehicleRequirement:
          (remote.vehicle_requirement as VehicleRequirement | null) ?? local.vehicleRequirement,
        roadStatus: (remote.road_status as RoadStatus) ?? local.roadStatus,
        bestMonths: remote.best_months ?? local.bestMonths,
        latitude: remote.latitude ?? local.latitude,
        longitude: remote.longitude ?? local.longitude,
        offlineBundleSizeMb: remote.offline_bundle_size_mb
          ? Number(remote.offline_bundle_size_mb)
          : local.offlineBundleSizeMb,
        heroImage: remote.cover_image_url ?? local.heroImage,
      };
    });

    const liveResult: DestinationsLoadResult = {
      destinations: merged,
      source: "supabase",
      liveCount: response.data.length,
    };
    cachedResult = { value: liveResult, expiresAt: Date.now() + CACHE_TTL_MS };
    return liveResult;
  } catch {
    return {
      destinations: [...FEATURED_DESTINATIONS],
      source: "fallback",
      liveCount: 0,
    };
  }
}
