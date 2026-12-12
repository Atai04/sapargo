import { BORDER_PERMIT_ZONES, FEATURED_DESTINATIONS } from "@sapargo/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  checkAiAllowance,
  computeAdaptiveMaxTokens,
  recordAiUsageEvent,
} from "@/lib/ai-governance";
import { fetchVerifiedLiveInventory } from "@/lib/openai-planner";

const ChatHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(1600),
});

const ALLOWED_IMAGE_PREFIXES = [
  "data:image/jpeg;base64,",
  "data:image/png;base64,",
  "data:image/webp;base64,",
];
const MAX_IMAGE_DATA_URL_LENGTH = 2_800_000; // ~2 MB base64 cap

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(1000),
  locale: z.enum(["en", "ru", "tr", "ky", "ar", "ko"]).default("en"),
  pathname: z.string().max(160).optional().default("/"),
  history: z.array(ChatHistoryItemSchema).max(12).optional().default([]),
  imageDataUrl: z.string().max(MAX_IMAGE_DATA_URL_LENGTH).optional(),
  userId: z.string().uuid().optional(),
  stream: z.boolean().optional().default(true),
});

/**
 * POST /api/support/chat
 * Unified SaparGo AI Concierge supporting:
 * - Real-time SSE streaming (`text/event-stream`)
 * - OpenAI Vision multimodal image analysis (with strict MIME & size validation)
 * - Adaptive output token budgets based on task complexity
 * - Distributed Supabase governance checks & usage telemetry (`ai_usage_events`)
 */
export async function POST(request: Request) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  let parsedBody: z.infer<typeof ChatRequestSchema>;
  try {
    const raw = await request.json();
    const parsed = ChatRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid chat request" }, { status: 400 });
    }
    parsedBody = parsed.data;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const hasImage = Boolean(parsedBody.imageDataUrl);
  if (hasImage) {
    const validMime = ALLOWED_IMAGE_PREFIXES.some((p) =>
      parsedBody.imageDataUrl!.startsWith(p),
    );
    if (!validMime) {
      return NextResponse.json(
        { error: "Unsupported image format. Please upload JPEG, PNG, or WebP." },
        { status: 400 },
      );
    }
  }

  const feature = hasImage ? "vision" : "chat";
  const allowance = await checkAiAllowance({
    feature,
    ip: clientIp,
    userId: parsedBody.userId ?? null,
  });

  if (!allowance.allowed) {
    await recordAiUsageEvent({
      userId: parsedBody.userId ?? null,
      ip: clientIp,
      feature,
      model: allowance.settings.defaultTextModel,
      status: allowance.status === 429 ? "rate_limited" : "cap_blocked",
    });
    return NextResponse.json({ error: allowance.reason }, { status: allowance.status });
  }

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = allowance.settings.defaultTextModel;

  if (!apiKey) {
    return NextResponse.json(
      {
        configured: false,
        reply:
          "SaparGo AI is temporarily offline in this environment. You can still browse verified routes or reach our Bishkek team on WhatsApp below.",
      },
      { status: 503 },
    );
  }

  const { listings } = await fetchVerifiedLiveInventory();
  const liveSummary =
    listings.length > 0
      ? listings
          .slice(0, 8)
          .map(
            (l) =>
              `- [${l.category ?? "tour"}] ${l.title} by ${l.company_name} (${l.destination_slug}, ${l.departure_date}, $${l.price_per_person_usd}, ${l.seats_left} seats left)`,
          )
          .join("\n")
      : "No live partner listings are published yet — never invent prices or companies.";

  const destinationList = FEATURED_DESTINATIONS.map(
    (d) =>
      `${d.nameI18n.en} (${d.region}, ${d.elevationMeters}m, ${d.requiresBorderPermit ? "permit required" : "no permit"})`,
  ).join("; ");

  const permitSummary = BORDER_PERMIT_ZONES.map((z) => `${z.nameI18n.en} (${z.processingDays})`).join(
    ", ",
  );

  const systemPrompt = [
    "You are SaparGo AI, the helpful 24/7 Kyrgyzstan travel concierge inside the SaparGo super-app.",
    `Respond naturally in the user's language (locale: ${parsedBody.locale}).`,
    `Current page context: ${parsedBody.pathname}`,
    "STRICT RULES:",
    "- NEVER invent hotel names, tour companies, prices, availability, or live road conditions.",
    "- Only cite real listings from the Verified Live Listings list below.",
    "- If analyzing an uploaded photo: describe visible features, suggest likely Kyrgyzstan destinations or translate signs/menus clearly, state uncertainty honestly, NEVER identify private individuals, and refuse to process sensitive ID/passport/payment card details.",
    "- For emergencies in Kyrgyzstan, always mention 112 (Rescue/MChS) and 103 (Ambulance).",
    "",
    `Verified Kyrgyzstan Destinations: ${destinationList}`,
    `Border Permit Zones: ${permitSummary}`,
    `Verified Live Marketplace Listings:\n${liveSummary}`,
  ].join("\n");

  const userContent = hasImage
    ? [
        { type: "text", text: parsedBody.message },
        {
          type: "image_url",
          image_url: { url: parsedBody.imageDataUrl!, detail: "auto" },
        },
      ]
    : parsedBody.message;

  const messages = [
    { role: "system", content: systemPrompt },
    ...parsedBody.history.slice(-10),
    { role: "user", content: userContent },
  ];

  const maxTokens = computeAdaptiveMaxTokens(parsedBody.message, hasImage);
  const startedAt = Date.now();

  if (parsedBody.stream) {
    const upstream = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: maxTokens,
        temperature: 0.5,
        stream: true,
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!upstream.ok || !upstream.body) {
      await recordAiUsageEvent({
        userId: parsedBody.userId ?? null,
        ip: clientIp,
        feature,
        model,
        latencyMs: Date.now() - startedAt,
        status: "error",
      });
      return NextResponse.json(
        { error: `OpenAI stream error (HTTP ${upstream.status})` },
        { status: 502 },
      );
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();
    let totalCharsOut = 0;

    const stream = new ReadableStream({
      async start(controller) {
        const reader = upstream.body!.getReader();
        let buffer = "";
        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split("\n");
            buffer = lines.pop() ?? "";
            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed.startsWith("data:")) continue;
              const payload = trimmed.slice(5).trim();
              if (payload === "[DONE]") {
                controller.enqueue(encoder.encode("data: [DONE]\n\n"));
                continue;
              }
              try {
                const parsed = JSON.parse(payload) as {
                  choices?: { delta?: { content?: string } }[];
                };
                const token = parsed.choices?.[0]?.delta?.content;
                if (token) {
                  totalCharsOut += token.length;
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token })}\n\n`));
                }
              } catch {
                // ignore malformed chunk
              }
            }
          }
        } finally {
          controller.close();
          reader.releaseLock();
          void recordAiUsageEvent({
            userId: parsedBody.userId ?? null,
            ip: clientIp,
            feature,
            model,
            inputTokens: Math.ceil((parsedBody.message.length + 1400) / 4) + (hasImage ? 450 : 0),
            outputTokens: Math.ceil(totalCharsOut / 4),
            latencyMs: Date.now() - startedAt,
            status: "ok",
          });
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
      },
    });
  }

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: maxTokens,
      temperature: 0.5,
    }),
    signal: AbortSignal.timeout(25_000),
  });

  if (!res.ok) {
    await recordAiUsageEvent({
      userId: parsedBody.userId ?? null,
      ip: clientIp,
      feature,
      model,
      latencyMs: Date.now() - startedAt,
      status: "error",
    });
    return NextResponse.json({ error: `OpenAI error (HTTP ${res.status})` }, { status: 502 });
  }

  const json = (await res.json()) as {
    model?: string;
    usage?: { prompt_tokens?: number; completion_tokens?: number };
    choices?: { message?: { content?: string } }[];
  };
  const reply = json.choices?.[0]?.message?.content?.trim() ?? "";

  await recordAiUsageEvent({
    userId: parsedBody.userId ?? null,
    ip: clientIp,
    feature,
    model: json.model ?? model,
    inputTokens: json.usage?.prompt_tokens ?? 0,
    outputTokens: json.usage?.completion_tokens ?? 0,
    latencyMs: Date.now() - startedAt,
    status: "ok",
  });

  return NextResponse.json({ reply, model: json.model ?? model });
}
