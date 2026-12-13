import { NextResponse } from "next/server";
import { z } from "zod";
import { checkAiAllowance, recordAiUsageEvent } from "@/lib/ai-governance";

const RealtimeSessionSchema = z.object({
  locale: z.enum(["en", "ru", "tr", "ky", "ar", "ko"]).optional().default("en"),
  voice: z
    .enum(["alloy", "ash", "ballad", "coral", "echo", "sage", "shimmer", "verse"])
    .optional(),
  pathname: z.string().max(160).optional().default("/"),
});

/**
 * POST /api/ai/realtime/session
 * Issues a short-lived ephemeral OpenAI Realtime client secret for browser WebRTC.
 * - Uses process.env.OPENAI_API_KEY exclusively on the server side.
 * - Enforces admin kill-switches, daily spend ceiling, and per-user/IP quotas.
 * - Server controls model, voice, instructions, VAD, and max session duration.
 */
export async function POST(request: Request) {
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) {
    return NextResponse.json(
      { error: "Voice assistant is unavailable because OPENAI_API_KEY is not configured." },
      { status: 503 },
    );
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  const allowance = await checkAiAllowance({ feature: "voice", ip: clientIp });
  if (!allowance.allowed) {
    return NextResponse.json(
      { error: allowance.reason || "Voice quota reached" },
      { status: allowance.status },
    );
  }

  let parsedBody: z.infer<typeof RealtimeSessionSchema> = {
    locale: "en",
    pathname: "/",
  };
  try {
    const raw = await request.json();
    const parsed = RealtimeSessionSchema.safeParse(raw);
    if (parsed.success) parsedBody = parsed.data;
  } catch {
    // use defaults
  }

  const model = allowance.settings.voiceModel;
  const voice = parsedBody.voice ?? allowance.settings.defaultVoice;
  const maxDurationSeconds = allowance.settings.maxVoiceSeconds;

  const instructions = [
    "You are SaparGo Voice, a warm, natural, human-like Kyrgyzstan travel concierge.",
    `Start in locale "${parsedBody.locale}" and automatically adapt if the traveler switches languages (English, Turkish, Russian, Kyrgyz, Arabic, Korean).`,
    `The traveler is currently viewing page: ${parsedBody.pathname}.`,
    "VOICE CONVERSATION RULES:",
    "- Keep simple answers to 1–3 short, natural spoken sentences.",
    "- Ask only ONE relevant follow-up question at a time.",
    "- NEVER read Markdown symbols, bullet characters, or raw URLs aloud.",
    "- Remember details the traveler already shared (dates, group size, destination, budget); never ask again.",
    "- For self-drive rentals, hourly or daily guides and transfers, direct users to the Transport link. Never claim live availability, submit a request or confirm bookings by voice.",
    "- NEVER invent hotel names, tour operators, prices, or official permit approvals.",
    "- For emergencies in Kyrgyzstan, state 112 for Rescue and 103 for Ambulance.",
  ].join("\n");

  const startedAt = Date.now();
  try {
    const res = await fetch("https://api.openai.com/v1/realtime/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        voice,
        modalities: ["audio", "text"],
        instructions,
        input_audio_transcription: { model: "whisper-1" },
        turn_detection: {
          type: "server_vad",
          threshold: 0.5,
          prefix_padding_ms: 300,
          silence_duration_ms: 550,
          create_response: true,
        },
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const json = (await res.json()) as {
      client_secret?: { value?: string; expires_at?: number };
      model?: string;
      error?: { message?: string };
    };

    const latencyMs = Date.now() - startedAt;
    if (!res.ok || !json.client_secret?.value) {
      await recordAiUsageEvent({
        ip: clientIp,
        feature: "voice",
        model,
        latencyMs,
        status: "error",
      });
      return NextResponse.json(
        { error: json.error?.message || `Realtime session failed (HTTP ${res.status})` },
        { status: 502 },
      );
    }

    await recordAiUsageEvent({
      ip: clientIp,
      feature: "voice",
      model: json.model || model,
      audioSeconds: 30, // initial session reservation estimate
      latencyMs,
      status: "ok",
    });

    return NextResponse.json(
      {
        clientSecret: json.client_secret.value,
        expiresAt: json.client_secret.expires_at ?? null,
        model: json.model || model,
        voice,
        maxDurationSeconds,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    await recordAiUsageEvent({
      ip: clientIp,
      feature: "voice",
      model,
      latencyMs: Date.now() - startedAt,
      status: "error",
    });
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not initialize voice session" },
      { status: 502 },
    );
  }
}
