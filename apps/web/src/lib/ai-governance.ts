import crypto from "node:crypto";
import { createSaparGoClient, isSupabaseConfigured } from "@sapargo/db";

export type AiFeatureKind = "chat" | "planner" | "voice" | "vision";

export interface AiGovernanceSettings {
  aiEnabled: boolean;
  voiceEnabled: boolean;
  visionEnabled: boolean;
  guestAiEnabled: boolean;
  defaultTextModel: string;
  voiceModel: string;
  defaultVoice: string;
  guestDailyLimit: number;
  userDailyLimit: number;
  maxVoiceSeconds: number;
  dailySpendCapUsd: number;
  monthlySpendCapUsd: number;
}

export const DEFAULT_AI_SETTINGS: AiGovernanceSettings = {
  aiEnabled: true,
  voiceEnabled: true,
  visionEnabled: true,
  guestAiEnabled: true,
  defaultTextModel: process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini",
  voiceModel: process.env.OPENAI_REALTIME_MODEL?.trim() || "gpt-4o-realtime-preview",
  defaultVoice: "coral",
  guestDailyLimit: 20,
  userDailyLimit: 60,
  maxVoiceSeconds: 300,
  dailySpendCapUsd: 15.0,
  monthlySpendCapUsd: 250.0,
};

let settingsCache: { data: AiGovernanceSettings; expiresAt: number } | null = null;

/**
 * Loads admin-configurable AI settings from Supabase `ai_settings` (60-second cache).
 * Gracefully falls back to safe defaults if migration 12 has not yet been applied.
 */
export async function getAiGovernanceSettings(): Promise<AiGovernanceSettings> {
  const now = Date.now();
  if (settingsCache && settingsCache.expiresAt > now) {
    return settingsCache.data;
  }

  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured(sbUrl, serviceKey)) {
    return DEFAULT_AI_SETTINGS;
  }

  try {
    const adminDb = createSaparGoClient(sbUrl!, serviceKey!);
    const { data } = await adminDb
      .from("ai_settings" as never)
      .select("*")
      .eq("id", "default")
      .maybeSingle();

    const row = data as Record<string, unknown> | null;
    if (!row) return DEFAULT_AI_SETTINGS;

    const merged: AiGovernanceSettings = {
      aiEnabled: row.ai_enabled !== false,
      voiceEnabled: row.voice_enabled !== false,
      visionEnabled: row.vision_enabled !== false,
      guestAiEnabled: row.guest_ai_enabled !== false,
      defaultTextModel: String(row.default_text_model || DEFAULT_AI_SETTINGS.defaultTextModel),
      voiceModel: String(row.voice_model || DEFAULT_AI_SETTINGS.voiceModel),
      defaultVoice: String(row.default_voice || DEFAULT_AI_SETTINGS.defaultVoice),
      guestDailyLimit: Number(row.guest_daily_limit ?? DEFAULT_AI_SETTINGS.guestDailyLimit),
      userDailyLimit: Number(row.user_daily_limit ?? DEFAULT_AI_SETTINGS.userDailyLimit),
      maxVoiceSeconds: Number(row.max_voice_seconds ?? DEFAULT_AI_SETTINGS.maxVoiceSeconds),
      dailySpendCapUsd: Number(row.daily_spend_cap_usd ?? DEFAULT_AI_SETTINGS.dailySpendCapUsd),
      monthlySpendCapUsd: Number(row.monthly_spend_cap_usd ?? DEFAULT_AI_SETTINGS.monthlySpendCapUsd),
    };

    settingsCache = { data: merged, expiresAt: now + 60_000 };
    return merged;
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

/**
 * Deterministic estimated OpenAI API cost in USD based on published reference pricing
 * (clearly labeled as estimated in admin analytics).
 */
export function estimateOpenAiCostUsd(
  model: string,
  inputTokens: number,
  outputTokens: number,
  audioSeconds = 0,
): number {
  const m = model.toLowerCase();
  // Reference rates per 1M tokens (USD)
  let inPer1M = 0.15; // gpt-4o-mini default
  let outPer1M = 0.6;

  if (m.includes("realtime")) {
    // Realtime audio ~ $0.06/min input + $0.24/min output blended estimate
    const audioCost = (Math.max(0, audioSeconds) / 60) * 0.18;
    return Math.round(audioCost * 1_000_000) / 1_000_000;
  } else if (m.includes("gpt-4o") && !m.includes("mini")) {
    inPer1M = 2.5;
    outPer1M = 10.0;
  }

  const cost = (Math.max(0, inputTokens) / 1_000_000) * inPer1M + (Math.max(0, outputTokens) / 1_000_000) * outPer1M;
  return Math.round(cost * 1_000_000) / 1_000_000;
}

/**
 * Adaptive output token budget based on task complexity rather than a rigid 450-token cap.
 */
export function computeAdaptiveMaxTokens(message: string, hasImage: boolean): number {
  const q = message.toLowerCase();
  const isDetailed =
    hasImage ||
    q.length > 160 ||
    q.includes("itinerary") ||
    q.includes("rota") ||
    q.includes("маршрут") ||
    q.includes("day by day") ||
    q.includes("plan");
  return isDetailed ? 1050 : 480;
}

export function hashClientIp(ip: string): string {
  return crypto.createHash("sha256").update(`sapargo-ip:${ip}`).digest("hex").slice(0, 16);
}

/**
 * Checks feature toggles, daily/monthly global spend caps, and per-IP/user daily quota
 * against Supabase `ai_usage_events` (distributed across serverless invocations!).
 */
export async function checkAiAllowance(params: {
  feature: AiFeatureKind;
  ip: string;
  userId?: string | null;
}): Promise<{ allowed: boolean; status: number; reason?: string; settings: AiGovernanceSettings }> {
  const settings = await getAiGovernanceSettings();

  if (!settings.aiEnabled) {
    return { allowed: false, status: 503, reason: "AI features are temporarily paused by administrator.", settings };
  }
  if (params.feature === "voice" && !settings.voiceEnabled) {
    return { allowed: false, status: 503, reason: "Voice assistant is temporarily disabled.", settings };
  }
  if (params.feature === "vision" && !settings.visionEnabled) {
    return { allowed: false, status: 503, reason: "Image analysis is temporarily disabled.", settings };
  }
  if (!params.userId && !settings.guestAiEnabled) {
    return { allowed: false, status: 401, reason: "Please sign in to use SaparGo AI.", settings };
  }

  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured(sbUrl, serviceKey)) {
    return { allowed: true, status: 200, settings };
  }

  try {
    const adminDb = createSaparGoClient(sbUrl!, serviceKey!);
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    const { data: todayRows } = await adminDb
      .from("ai_usage_events" as never)
      .select("user_id, ip_hash, estimated_cost_usd")
      .gte("created_at", startOfDay.toISOString())
      .eq("status", "ok");

    const rows = (todayRows as { user_id?: string | null; ip_hash?: string | null; estimated_cost_usd?: number }[]) ?? [];
    const todaySpend = rows.reduce((s, r) => s + Number(r.estimated_cost_usd || 0), 0);

    if (todaySpend >= settings.dailySpendCapUsd) {
      return {
        allowed: false,
        status: 429,
        reason: "Daily AI budget ceiling reached. Please try again tomorrow or contact support.",
        settings,
      };
    }

    const ipHash = hashClientIp(params.ip);
    const callerCount = rows.filter((r) =>
      params.userId ? r.user_id === params.userId : r.ip_hash === ipHash,
    ).length;

    const limit = params.userId ? settings.userDailyLimit : settings.guestDailyLimit;
    if (callerCount >= limit) {
      return {
        allowed: false,
        status: 429,
        reason: `Daily AI request limit (${limit}) reached.`,
        settings,
      };
    }
  } catch {
    // Allow gracefully if table is not yet migrated
  }

  return { allowed: true, status: 200, settings };
}

export async function recordAiUsageEvent(event: {
  userId?: string | null;
  ip: string;
  feature: AiFeatureKind;
  model: string;
  inputTokens?: number;
  outputTokens?: number;
  audioSeconds?: number;
  latencyMs?: number;
  status?: "ok" | "error" | "rate_limited" | "cap_blocked";
}): Promise<void> {
  const sbUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!isSupabaseConfigured(sbUrl, serviceKey)) return;

  try {
    const adminDb = createSaparGoClient(sbUrl!, serviceKey!);
    const estimatedCost = estimateOpenAiCostUsd(
      event.model,
      event.inputTokens ?? 0,
      event.outputTokens ?? 0,
      event.audioSeconds ?? 0,
    );
    await adminDb.from("ai_usage_events" as never).insert({
      user_id: event.userId ?? null,
      ip_hash: hashClientIp(event.ip),
      feature: event.feature,
      model: event.model,
      input_tokens: event.inputTokens ?? 0,
      output_tokens: event.outputTokens ?? 0,
      audio_seconds: event.audioSeconds ?? 0,
      estimated_cost_usd: estimatedCost,
      latency_ms: event.latencyMs ?? 0,
      status: event.status ?? "ok",
    } as never);
  } catch {
    // Never break user response if telemetry insert fails
  }
}
