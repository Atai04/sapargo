"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import {
  Bot,
  Camera,
  EyeOff,
  MessageCircle,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";
import { SaparGoVoiceModal } from "./SaparGoVoiceModal";

interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
  hasImage?: boolean;
}

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777";

/**
 * Compresses an uploaded image on an offscreen canvas (max 1024px, JPEG 0.82),
 * which also strips EXIF GPS/camera metadata for traveler privacy.
 */
async function compressAndStripExif(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      try {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas unavailable"));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Invalid image file"));
    };
    img.src = objectUrl;
  });
}

export function SupportChatbot({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);
  const pathname = usePathname() ?? "/";
  const { user } = useAuth();
  const accountScope = user?.id ? `u_${user.id}` : "guest";
  const storageKey = `sapargo_ai_chat_${accountScope}_${locale}`;

  const [open, setOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [temporaryMode, setTemporaryMode] = useState(false);
  const [input, setInput] = useState("");
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", sender: "ai", text: dict.support.welcome },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Account-isolated history load (prevents cross-account leakage on shared devices)
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (temporaryMode) return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-24));
          return;
        }
      }
    } catch {
      // ignore
    }
    setMessages([{ id: "welcome", sender: "ai", text: dict.support.welcome }]);
  }, [locale, dict.support.welcome, storageKey, temporaryMode]);

  useEffect(() => {
    if (typeof window === "undefined" || temporaryMode) return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-24)));
    } catch {
      // ignore
    }
  }, [messages, storageKey, temporaryMode]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function persistMessageToSupabase(role: "user" | "assistant", content: string, hasImage = false) {
    if (!user || temporaryMode) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    let convId = conversationId;
    if (!convId) {
      const { data: conv } = await supabase
        .from("ai_conversations" as never)
        .insert({
          user_id: user.id,
          title: content.slice(0, 60),
          locale,
          is_temporary: false,
        } as never)
        .select("id")
        .single();
      const row = conv as { id?: string } | null;
      if (row?.id) {
        convId = row.id;
        setConversationId(convId);
      }
    }

    if (convId) {
      await supabase
        .from("ai_messages" as never)
        .insert({
          conversation_id: convId,
          user_id: user.id,
          role,
          content: content.slice(0, 12000),
          has_image: hasImage,
        } as never)
        .then(() => undefined);
    }
  }

  async function clearHistory() {
    abortRef.current?.abort();
    setMessages([{ id: "welcome", sender: "ai", text: dict.support.welcome }]);
    setConversationId(null);
    setImagePreview(null);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(storageKey);
    }
    if (user && conversationId) {
      const supabase = getWebSupabaseClient();
      if (supabase) {
        await supabase
          .from("ai_conversations" as never)
          .delete()
          .eq("id", conversationId)
          .eq("user_id", user.id)
          .then(() => undefined);
      }
    }
  }

  async function handleImagePick(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) return;
    if (file.size > 8 * 1024 * 1024) return;
    try {
      const compressed = await compressAndStripExif(file);
      setImagePreview(compressed);
    } catch {
      // ignore invalid image
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim() || (imagePreview ? "Identify this photo and suggest relevant Kyrgyzstan travel tips." : "");
    if (!trimmed || busy) return;

    const currentImage = imagePreview;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: currentImage ? `📷 ${trimmed}` : trimmed,
      hasImage: Boolean(currentImage),
    };
    const aiMsgId = `a-${Date.now() + 1}`;
    const historyPayload = messages
      .filter((m) => m.id !== "welcome" && m.text.trim().length > 0)
      .slice(-10)
      .map((m) => ({
        role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));

    setMessages((prev) => [...prev, userMsg, { id: aiMsgId, sender: "ai", text: "" }]);
    setInput("");
    setImagePreview(null);
    setBusy(true);
    void persistMessageToSupabase("user", trimmed, Boolean(currentImage));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: trimmed,
          locale,
          pathname,
          history: historyPayload,
          imageDataUrl: currentImage ?? undefined,
          userId: user?.id,
          stream: true,
        }),
      });

      const contentType = res.headers.get("content-type") ?? "";
      if (res.ok && contentType.includes("text/event-stream") && res.body) {
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let accumulated = "";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() ?? "";
          for (const line of lines) {
            const clean = line.trim();
            if (!clean.startsWith("data:")) continue;
            const raw = clean.slice(5).trim();
            if (raw === "[DONE]") continue;
            try {
              const parsed = JSON.parse(raw) as { token?: string };
              if (parsed.token) {
                accumulated += parsed.token;
                setMessages((prev) =>
                  prev.map((m) => (m.id === aiMsgId ? { ...m, text: accumulated } : m)),
                );
              }
            } catch {
              // ignore malformed SSE chunk
            }
          }
        }

        const finalReply = accumulated || dict.support.welcome;
        setMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, text: finalReply } : m)),
        );
        void persistMessageToSupabase("assistant", finalReply);
      } else {
        const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
        const fallbackText = data.reply || data.error || dict.support.welcome;
        setMessages((prev) =>
          prev.map((m) => (m.id === aiMsgId ? { ...m, text: fallbackText } : m)),
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === aiMsgId && !m.text ? { ...m, text: dict.support.welcome } : m,
        ),
      );
    } finally {
      setBusy(false);
    }
  }

  const lastUserQuestion =
    [...messages].reverse().find((m) => m.sender === "user")?.text ?? "SaparGo Kyrgyzstan";
  const whatsappUrl = `https://wa.me/${DEFAULT_WHATSAPP_NUMBER}?text=${encodeURIComponent(
    `SaparGo (${locale.toUpperCase()}): ${lastUserQuestion}`,
  )}`;

  const quickChips = [
    dict.support.quickPermit,
    dict.support.quick4x4,
    dict.support.quickYurts,
    dict.support.quickPrices,
  ];

  return (
    <>
      <SaparGoVoiceModal
        open={voiceOpen}
        locale={locale}
        onClose={() => setVoiceOpen(false)}
        onSwitchToText={() => setOpen(true)}
      />

      {/* Floating 24/7 AI Support Launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-20 end-4 z-40 inline-flex items-center gap-2 rounded-full bg-brand-accent px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-brand-accent/40 ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-brand-accent-dark lg:bottom-5 lg:end-5"
        data-testid="ai-help-launcher"
        aria-label={dict.support.buttonLabel}
      >
        {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        <span>{dict.support.buttonLabel}</span>
      </button>

      {/* Glassmorphic 24/7 Streaming OpenAI + Vision + Voice Drawer */}
      {open && (
        <div className="fixed bottom-36 end-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-[26px] border border-white/20 bg-[#071424]/95 shadow-2xl backdrop-blur-2xl lg:bottom-20 lg:end-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-white/10 bg-white/[0.04] px-4 py-3.5 text-start">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-accent/20 text-brand-accent ring-1 ring-brand-accent/40">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-white">{dict.support.title}</p>
                <p className="text-[10px] text-emerald-300">
                  {temporaryMode ? "Temporary Chat (No Memory)" : "OpenAI Live · Voice + Vision"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  setVoiceOpen(true);
                }}
                title="Start Real-Time Voice Conversation"
                aria-label="Start Real-Time Voice Conversation"
                className="rounded-full bg-teal-500/20 p-1.5 text-teal-200 hover:bg-teal-500/35"
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTemporaryMode((v) => !v)}
                title="Toggle temporary chat (memory off)"
                aria-label="Toggle temporary chat"
                className={`rounded-full p-1.5 ${
                  temporaryMode
                    ? "bg-amber-500/25 text-amber-200"
                    : "text-slate-400 hover:bg-white/10 hover:text-white"
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => void clearHistory()}
                title="Clear conversation"
                aria-label="Clear conversation"
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={listRef}
            className="max-h-72 space-y-2.5 overflow-y-auto p-4 text-start text-xs"
          >
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-brand-accent text-white"
                      : "border border-white/10 bg-white/[0.06] text-slate-100"
                  }`}
                >
                  {msg.text ? msg.text.replaceAll("**", "") : "..."}
                </div>
              </div>
            ))}
          </div>

          {/* Image Preview Strip (Vision) */}
          {imagePreview && (
            <div className="flex items-center justify-between gap-2 border-t border-white/10 bg-white/[0.04] px-3 py-2">
              <div className="flex items-center gap-2">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imagePreview}
                  alt="Uploaded preview"
                  className="h-10 w-10 rounded-lg object-cover ring-1 ring-white/20"
                />
                <span className="text-[11px] font-semibold text-teal-200">
                  Photo ready (EXIF stripped)
                </span>
              </div>
              <button
                type="button"
                onClick={() => setImagePreview(null)}
                aria-label="Remove photo"
                className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Quick Suggestion Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2">
            <Link
              href={`/${locale}/ai-planner`}
              onClick={() => setOpen(false)}
              className="shrink-0 whitespace-nowrap rounded-full border border-orange-400/35 bg-orange-500/15 px-2.5 py-1 text-[11px] font-bold text-orange-200 hover:bg-orange-500/25"
            >
              ✨ Full AI Planner
            </Link>
            {quickChips.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void sendMessage(chip)}
                className="shrink-0 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-1 text-[11px] font-semibold text-teal-200 transition hover:bg-white/15"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* Input Form with Photo Upload / Camera & Send */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-1.5 border-t border-white/10 p-3"
          >
            <label
              title="Upload or capture photo for AI analysis"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:bg-white/15 hover:text-white"
            >
              <Camera className="h-3.5 w-3.5" />
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => void handleImagePick(e.target.files?.[0])}
              />
            </label>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onPaste={(e) => {
                const file = e.clipboardData?.files?.[0];
                if (file && file.type.startsWith("image/")) {
                  void handleImagePick(file);
                }
              }}
              placeholder={dict.support.placeholder}
              className="flex-1 rounded-full border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white outline-none focus:border-brand-accent"
            />
            <button
              type="submit"
              disabled={busy || (!input.trim() && !imagePreview)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent text-white transition hover:bg-brand-accent-dark disabled:opacity-40"
              aria-label="Send message"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Direct Human WhatsApp Escalation */}
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 border-t border-emerald-400/20 bg-emerald-500/15 px-4 py-2.5 text-xs font-bold text-emerald-200 transition hover:bg-emerald-500/25"
          >
            <MessageCircle className="h-3.5 w-3.5" />
            {dict.support.whatsappCta}
          </a>
        </div>
      )}
    </>
  );
}
