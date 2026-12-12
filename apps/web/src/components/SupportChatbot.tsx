"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import { Bot, MessageCircle, RotateCcw, Send, Sparkles, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

interface ChatMessage {
  id: string;
  sender: "ai" | "user";
  text: string;
}

const DEFAULT_WHATSAPP_NUMBER =
  process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777";

export function SupportChatbot({ locale }: { locale: SupportedLocale }) {
  const dict = getDictionary(locale);
  const pathname = usePathname() ?? "/";
  const storageKey = `sapargo_ai_chat_${locale}`;

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", sender: "ai", text: dict.support.welcome },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);

  // Restore persistent conversation memory per locale
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as ChatMessage[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed.slice(-20));
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    setMessages([{ id: "welcome", sender: "ai", text: dict.support.welcome }]);
  }, [locale, dict.support.welcome, storageKey]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(messages.slice(-20)));
    } catch {
      // ignore
    }
  }, [messages, storageKey]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  function clearHistory() {
    setMessages([{ id: "welcome", sender: "ai", text: dict.support.welcome }]);
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(storageKey);
    }
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    const aiMsgId = `a-${Date.now() + 1}`;
    const historyPayload = messages
      .filter((m) => m.id !== "welcome" && m.text.trim().length > 0)
      .slice(-8)
      .map((m) => ({
        role: m.sender === "user" ? ("user" as const) : ("assistant" as const),
        content: m.text,
      }));

    setMessages((prev) => [...prev, userMsg, { id: aiMsgId, sender: "ai", text: "" }]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          locale,
          pathname,
          history: historyPayload,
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
              // ignore chunk parse error
            }
          }
        }

        if (!accumulated) {
          setMessages((prev) =>
            prev.map((m) => (m.id === aiMsgId ? { ...m, text: dict.support.welcome } : m)),
          );
        }
      } else {
        const data = (await res.json().catch(() => ({}))) as { reply?: string; error?: string };
        setMessages((prev) =>
          prev.map((m) =>
            m.id === aiMsgId
              ? { ...m, text: data.reply || data.error || dict.support.welcome }
              : m,
          ),
        );
      }
    } catch {
      setMessages((prev) =>
        prev.map((m) => (m.id === aiMsgId ? { ...m, text: dict.support.welcome } : m)),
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
      {/* Floating 24/7 AI Support Launcher (positioned above MobileBottomNav on mobile) */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-20 end-4 z-40 inline-flex items-center gap-2 rounded-full bg-brand-accent px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-brand-accent/40 ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-brand-accent-dark lg:bottom-5 lg:end-5"
        aria-label={dict.support.buttonLabel}
      >
        {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        <span>{dict.support.buttonLabel}</span>
      </button>

      {/* Glassmorphic 24/7 Streaming OpenAI + WhatsApp Chat Drawer */}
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
                <p className="text-[10px] text-emerald-300">OpenAI Live · {dict.support.subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={clearHistory}
                title="Clear conversation"
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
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

          {/* Quick Suggestion Chips + Link to Full AI Planner */}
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

          {/* Input Form */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-white/10 p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={dict.support.placeholder}
              className="flex-1 rounded-full border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white outline-none focus:border-brand-accent"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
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
