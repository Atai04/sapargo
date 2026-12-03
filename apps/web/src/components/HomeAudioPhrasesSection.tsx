"use client";

import { getDictionary, pickLocalizedField, type SupportedLocale } from "@sapargo/i18n";
import { PHRASE_CARDS } from "@sapargo/shared";
import { ArrowUpRight, ChevronDown, ChevronUp, Volume2, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

interface HomeAudioPhrasesSectionProps {
  locale: SupportedLocale;
}

export function HomeAudioPhrasesSection({ locale }: HomeAudioPhrasesSectionProps) {
  const dict = getDictionary(locale);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  function fallbackBrowserSpeech(text: string, lang: "ky-KG" | "ru-RU", id: string) {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSpeakingId(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = 0.9;
    utterance.onend = () => setSpeakingId(null);
    utterance.onerror = () => setSpeakingId(null);
    setSpeakingId(id);
    window.speechSynthesis.speak(utterance);
  }

  function playPhrase(text: string, lang: "ky-KG" | "ru-RU", id: string) {
    if (typeof window === "undefined") return;

    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }

    setSpeakingId(id);

    const audio = new Audio(`/audio/phrases/${id}.mp3`);
    audioRef.current = audio;

    audio.onended = () => {
      if (audioRef.current === audio) audioRef.current = null;
      setSpeakingId((curr) => (curr === id ? null : curr));
    };

    audio.onerror = () => {
      if (audioRef.current === audio) audioRef.current = null;
      fallbackBrowserSpeech(text, lang, id);
    };

    void audio.play().catch(() => {
      if (audioRef.current === audio) audioRef.current = null;
      fallbackBrowserSpeech(text, lang, id);
    });
  }

  const visibleCards = showAll ? PHRASE_CARDS : PHRASE_CARDS.slice(0, 4);

  return (
    <section
      id="phrases"
      className="relative scroll-mt-32 overflow-hidden py-12 sm:py-16 lg:scroll-mt-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="glass-panel rounded-[28px] p-5 sm:rounded-[32px] sm:p-7">
          {/* Header Row */}
          <div className="flex flex-wrap items-end justify-between gap-4 text-start">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="glass-pill inline-flex items-center gap-1.5 rounded-full border-orange-400/35 bg-orange-500/15 px-3 py-1 text-[11px] font-bold text-orange-200">
                  <Volume2 className="h-3.5 w-3.5 text-brand-accent" />
                  {dict.offlineKit.tabPhrases}
                </span>
                <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold text-emerald-300">
                  <WifiOff className="h-3 w-3" />
                  {dict.common.offlineBadge}
                </span>
              </div>

              <h2 className="mt-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
                {dict.offlineKit.tabPhrases}
              </h2>
              <p className="mt-1.5 max-w-2xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.offlineKit.showToLocal}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowAll((prev) => !prev)}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white transition hover:bg-white/20"
              >
                {showAll ? (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    4 / {PHRASE_CARDS.length}
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    {dict.explorer.viewAll} ({PHRASE_CARDS.length})
                  </>
                )}
              </button>

              <Link
                href={`/${locale}/offline-kit?tab=phrases`}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white shadow-md shadow-brand-accent/25 transition hover:bg-brand-accent-dark"
              >
                {dict.nav.offlineKit}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* Phrase Cards Grid */}
          <div className="mt-6 grid gap-3.5 md:grid-cols-2">
            {visibleCards.map((card) => {
              const kyId = `${card.id}-ky`;
              const ruId = `${card.id}-ru`;
              const isKyPlaying = speakingId === kyId;
              const isRuPlaying = speakingId === ruId;

              return (
                <div
                  key={card.id}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 text-start transition hover:border-white/20"
                >
                  <p className="text-xs font-bold text-orange-300 sm:text-sm">
                    {pickLocalizedField(card.meaningI18n, locale)}
                  </p>

                  <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                    {/* Kyrgyz Audio Button Card */}
                    <button
                      type="button"
                      onClick={() => playPhrase(card.kyrgyz, "ky-KG", kyId)}
                      className={`group flex items-center justify-between gap-2.5 rounded-xl border p-3 text-start transition ${
                        isKyPlaying
                          ? "border-brand-accent bg-brand-accent/20 ring-1 ring-brand-accent/50"
                          : "border-white/10 bg-black/25 hover:border-teal-300/40 hover:bg-white/[0.07]"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                          Кыргызча (KY)
                        </span>
                        <p className="mt-0.5 text-sm font-extrabold text-white">
                          {card.kyrgyz}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {card.kyrgyzPhonetic}
                        </p>
                      </div>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                          isKyPlaying
                            ? "bg-brand-accent text-white shadow-md shadow-brand-accent/40"
                            : "bg-white/10 text-teal-200 group-hover:bg-teal-400/20"
                        }`}
                      >
                        <Volume2 className={`h-4 w-4 ${isKyPlaying ? "animate-pulse" : ""}`} />
                      </span>
                    </button>

                    {/* Russian Audio Button Card */}
                    <button
                      type="button"
                      onClick={() => playPhrase(card.russian, "ru-RU", ruId)}
                      className={`group flex items-center justify-between gap-2.5 rounded-xl border p-3 text-start transition ${
                        isRuPlaying
                          ? "border-brand-accent bg-brand-accent/20 ring-1 ring-brand-accent/50"
                          : "border-white/10 bg-black/25 hover:border-sky-300/40 hover:bg-white/[0.07]"
                      }`}
                    >
                      <div className="min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                          Русский (RU)
                        </span>
                        <p className="mt-0.5 text-sm font-extrabold text-white">
                          {card.russian}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {card.russianPhonetic}
                        </p>
                      </div>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                          isRuPlaying
                            ? "bg-brand-accent text-white shadow-md shadow-brand-accent/40"
                            : "bg-white/10 text-sky-200 group-hover:bg-sky-400/20"
                        }`}
                      >
                        <Volume2 className={`h-4 w-4 ${isRuPlaying ? "animate-pulse" : ""}`} />
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
