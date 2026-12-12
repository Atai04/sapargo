import { BORDER_PERMIT_ZONES, FEATURED_DESTINATIONS } from "@sapargo/shared";
import { NextResponse } from "next/server";
import { z } from "zod";
import { fetchVerifiedLiveInventory } from "@/lib/openai-planner";

const ChatHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(1200),
});

const ChatRequestSchema = z.object({
  message: z.string().trim().min(1).max(800),
  locale: z.enum(["en", "ru", "tr", "ky", "ar", "ko"]).default("en"),
  pathname: z.string().max(160).optional().default("/"),
  history: z.array(ChatHistoryItemSchema).max(10).optional().default([]),
  stream: z.boolean().optional().default(true),
});

// Lightweight server-side IP rate limiter (cost protection: max 20 messages / 10 min per IP)
const RATE_WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || entry.resetAt <= now) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_REQUESTS_PER_WINDOW) return false;
  entry.count += 1;
  return true;
}

/**
 * POST /api/support/chat
 * Powers the floating 24/7 SaparGo AI Help widget using process.env.OPENAI_API_KEY exclusively
 * on the server side. Supports real-time SSE streaming, page context, multi-turn history,
 * live Supabase marketplace grounding, and per-IP rate limiting.
 */
export async function POST(request: Request) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "Rate limit reached. Please wait a few minutes before sending more messages." },
      { status: 429 },
    );
  }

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

  const apiKey = process.env.OPENAI_API_KEY?.trim();
  const model = process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";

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

  // Ground the assistant with real verified inventory & Kyrgyzstan facts (never fabricated)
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
      : "No live partner listings are published yet — direct travelers to browse /tours or /shared-4x4 without inventing prices or companies.";

  const destinationList = FEATURED_DESTINATIONS.map(
    (d) =>
      `${d.nameI18n.en} (${d.region}, ${d.elevationMeters}m, ${d.requiresBorderPermit ? "permit required" : "no permit"})`,
  ).join("; ");

  const permitSummary = BORDER_PERMIT_ZONES.map((z) => `${z.nameI18n.en} (${z.processingDays})`).join(
    ", ",
  );

  const systemPrompt = [
    "You are SaparGo AI, the helpful 24/7 Kyrgyzstan travel concierge inside the SaparGo super-app.",
    `Respond naturally and concisely in the user's language (locale: ${parsedBody.locale}).`,
    `The user is currently viewing page: ${parsedBody.pathname}`,
    "STRICT RULES:",
    "- NEVER invent hotel names, tour companies, prices, availability, or live road conditions.",
    "- Only cite real listings from the Verified Live Listings list below.",
    "- For emergencies in Kyrgyzstan, always mention 112 (Rescue/MChS) and 103 (Ambulance).",
    "- Keep answers concise, warm, and actionable (2–5 short sentences or bullet points).",
    "",
    `Verified Kyrgyzstan Destinations: ${destinationList}`,
    `Border Permit Zones: ${permitSummary}`,
    `Verified Live Marketplace Listings:\n${liveSummary}`,
  ].join("\n");

  const messages = [
    { role: "system", content: systemPrompt },
    ...parsedBody.history.slice(-8),
    { role: "user", content: parsedBody.message },
  ];

  // Streaming SSE path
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
        max_tokens: 450,
        temperature: 0.5,
        stream: true,
      }),
      signal: AbortSignal.timeout(20_000),
    });

    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        { error: `OpenAI stream error (HTTP ${upstream.status})` },
        { status: 502 },
      );
    }

    const encoder = new TextEncoder();
    const decoder = new TextDecoder();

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

  // Non-streaming JSON fallback
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      max_tokens: 450,
      temperature: 0.5,
    }),
    signal: AbortSignal.timeout(20_000),
  });

  if (!res.ok) {
    return NextResponse.json({ error: `OpenAI error (HTTP ${res.status})` }, { status: 502 });
  }

  const json = (await res.json()) as {
    model?: string;
    choices?: { message?: { content?: string } }[];
  };
  const reply = json.choices?.[0]?.message?.content?.trim() ?? "";
  return NextResponse.json({ reply, model: json.model ?? model });
}
