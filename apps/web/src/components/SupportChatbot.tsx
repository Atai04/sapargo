"use client";

import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import { Bot, MessageCircle, Send, Sparkles, X } from "lucide-react";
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
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", sender: "ai", text: dict.support.welcome },
  ]);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMessages([{ id: "welcome", sender: "ai", text: dict.support.welcome }]);
  }, [locale, dict.support.welcome]);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setBusy(true);

    try {
      const res = await fetch("/api/support/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, locale }),
      });
      const data = (await res.json()) as { reply?: string };
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: "ai",
          text: data.reply ?? dict.support.welcome,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { id: `e-${Date.now()}`, sender: "ai", text: dict.support.welcome },
      ]);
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
      {/* Floating 24/7 AI Support Launcher */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="fixed bottom-5 end-5 z-40 inline-flex items-center gap-2 rounded-full bg-brand-accent px-4 py-3 text-xs font-extrabold text-white shadow-2xl shadow-brand-accent/40 ring-1 ring-white/25 transition hover:-translate-y-0.5 hover:bg-brand-accent-dark"
        aria-label={dict.support.buttonLabel}
      >
        {open ? <X className="h-4 w-4" /> : <Sparkles className="h-4 w-4" />}
        <span>{dict.support.buttonLabel}</span>
      </button>

      {/* Glassmorphic 24/7 AI + WhatsApp Chat Drawer */}
      {open && (
        <div className="fixed bottom-20 end-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-[26px] border border-white/20 bg-[#071424]/95 shadow-2xl backdrop-blur-2xl sm:end-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-2 border-b border-white/10 bg-white/[0.04] px-4 py-3.5 text-start">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-accent/20 text-brand-accent ring-1 ring-brand-accent/40">
                <Bot className="h-5 w-5" />
              </span>
              <div>
                <p className="text-xs font-extrabold text-white">{dict.support.title}</p>
                <p className="text-[10px] text-emerald-300">{dict.support.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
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
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 leading-relaxed ${
                    msg.sender === "user"
                      ? "bg-brand-accent text-white"
                      : "border border-white/10 bg-white/[0.06] text-slate-100"
                  }`}
                >
                  {msg.text.replaceAll("**", "")}
                </div>
              </div>
            ))}
          </div>

          {/* Quick Suggestion Chips */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2">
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
              className="min-w-0 flex-1 rounded-full border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white outline-none focus:border-brand-accent"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-accent text-white transition hover:bg-brand-accent-dark disabled:opacity-50"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>

          {/* Direct Human Escalation via WhatsApp */}
          <div className="border-t border-white/10 bg-emerald-500/10 px-3 py-2.5">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-500 px-3 py-2 text-xs font-black text-slate-950 transition hover:bg-emerald-400"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {dict.support.whatsappCta}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
