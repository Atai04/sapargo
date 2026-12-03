"use client";

import {
  getDictionary,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  DEFAULT_USD_TO_KGS_RATE,
  FAIR_PRICE_GUIDE,
  OFFLINE_REGIONAL_PACKS,
  PHRASE_CARDS,
  type DestinationPreview,
  type FairPriceCategory,
} from "@sapargo/shared";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Compass,
  Droplets,
  HardDriveDownload,
  Map as MapIcon,
  MapPin,
  Mountain,
  ShieldAlert,
  Tent,
  Trash2,
  Volume2,
  Wallet,
  WifiOff,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { DownloadGpxButton } from "./DownloadGpxButton";

interface OfflineKitExperienceProps {
  locale: SupportedLocale;
  destinations: readonly DestinationPreview[];
  dataSource: "supabase" | "fallback";
  liveCount: number;
}

type KitTab = "map" | "packs" | "prices" | "phrases";

const STORAGE_KEY = "sapargo_saved_offline_packs_v1";

// Accurate Kyrgyzstan bounding box for topographic GPS projection
const KG_BOUNDS = {
  minLon: 70.6,
  maxLon: 80.2,
  minLat: 39.5,
  maxLat: 43.3,
};

function projectToMapPercent(lat: number, lon: number): { x: number; y: number } {
  const x = ((lon - KG_BOUNDS.minLon) / (KG_BOUNDS.maxLon - KG_BOUNDS.minLon)) * 86 + 7;
  const y = ((KG_BOUNDS.maxLat - lat) / (KG_BOUNDS.maxLat - KG_BOUNDS.minLat)) * 80 + 10;
  return {
    x: Math.max(5, Math.min(95, x)),
    y: Math.max(8, Math.min(92, y)),
  };
}

const REFERENCE_CITIES = [
  { name: "Bishkek", lat: 42.8746, lon: 74.5698 },
  { name: "Karakol", lat: 42.4907, lon: 78.3936 },
  { name: "Naryn", lat: 41.4287, lon: 75.9911 },
  { name: "Osh", lat: 40.5283, lon: 72.7985 },
];

export function OfflineKitExperience({
  locale,
  destinations,
  dataSource,
  liveCount,
}: OfflineKitExperienceProps) {
  const dict = getDictionary(locale);
  const [activeTab, setActiveTab] = useState<KitTab>("map");
  const [selectedSlug, setSelectedSlug] = useState(destinations[0]?.slug ?? "kel-suu");
  const [savedPacks, setSavedPacks] = useState<string[]>([]);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [priceCategory, setPriceCategory] = useState<"all" | FairPriceCategory>("all");
  const [currency, setCurrency] = useState<"KGS" | "USD">("KGS");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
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

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const requestedTab = params.get("tab");
      if (
        requestedTab === "map" ||
        requestedTab === "packs" ||
        requestedTab === "prices" ||
        requestedTab === "phrases"
      ) {
        setActiveTab(requestedTab);
      }

      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedPacks(parsed);
      }
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  function persistPacks(next: string[]) {
    setSavedPacks(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage restrictions
    }
  }

  function handleSavePack(packId: string) {
    setDownloadingId(packId);
    window.setTimeout(() => {
      if (!savedPacks.includes(packId)) {
        persistPacks([...savedPacks, packId]);
      }
      setDownloadingId(null);
    }, 550);
  }

  function handleRemovePack(packId: string) {
    persistPacks(savedPacks.filter((id) => id !== packId));
  }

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

  function speakPhrase(text: string, lang: "ky-KG" | "ru-RU", id: string) {
    if (typeof window === "undefined") return;

    // Stop any currently playing audio or browser speech
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    // Tapping the active button stops playback
    if (speakingId === id) {
      setSpeakingId(null);
      return;
    }

    setSpeakingId(id);

    // Prefer pre-generated studio ElevenLabs MP3 (100% offline-capable & natural KY/RU)
    const audio = new Audio(`/audio/phrases/${id}.mp3`);
    audioRef.current = audio;

    audio.onended = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      setSpeakingId((curr) => (curr === id ? null : curr));
    };

    audio.onerror = () => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      fallbackBrowserSpeech(text, lang, id);
    };

    void audio.play().catch(() => {
      if (audioRef.current === audio) {
        audioRef.current = null;
      }
      fallbackBrowserSpeech(text, lang, id);
    });
  }

  const selected = destinations.find((d) => d.slug === selectedSlug) ?? destinations[0]!;
  const selectedName = pickLocalizedField(selected.nameI18n, locale);
  const selectedSummary = pickLocalizedField(selected.summaryI18n, locale);

  const savedTotalMb = OFFLINE_REGIONAL_PACKS.filter((p) => savedPacks.includes(p.id)).reduce(
    (sum, p) => sum + p.sizeMb,
    0,
  );

  const filteredPrices =
    priceCategory === "all"
      ? FAIR_PRICE_GUIDE
      : FAIR_PRICE_GUIDE.filter((item) => item.category === priceCategory);

  const tabs: { id: KitTab; label: string; icon: typeof MapIcon }[] = [
    { id: "map", label: dict.offlineKit.tabMap, icon: MapIcon },
    { id: "packs", label: dict.offlineKit.tabPacks, icon: HardDriveDownload },
    { id: "prices", label: dict.offlineKit.tabPrices, icon: Wallet },
    { id: "phrases", label: dict.offlineKit.tabPhrases, icon: Volume2 },
  ];

  function renderWaypointIcon(kind: DestinationPreview["waypoints"][number]["kind"]) {
    switch (kind) {
      case "camp":
        return <Tent className="h-3.5 w-3.5 text-emerald-300" />;
      case "water":
        return <Droplets className="h-3.5 w-3.5 text-sky-300" />;
      case "warning_4x4":
        return <AlertTriangle className="h-3.5 w-3.5 text-amber-300" />;
      case "checkpoint":
        return <ShieldAlert className="h-3.5 w-3.5 text-orange-300" />;
      default:
        return <Mountain className="h-3.5 w-3.5 text-teal-200" />;
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      {/* Ambient Background */}
      <img
        src="/images/destinations/ala-kol-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060d18]/80 via-[#060d18]/90 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 text-start sm:px-6">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-emerald-300">
                <WifiOff className="h-3.5 w-3.5" />
                {dict.offlineKit.badge}
              </span>
              <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-teal-200">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                {dataSource === "supabase"
                  ? `Supabase Live (${liveCount} synced / ${destinations.length} total)`
                  : `Offline Catalog (${destinations.length} routes)`}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-black text-white sm:text-5xl">
              {dict.offlineKit.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {dict.offlineKit.subtitle}
            </p>
          </div>

          <div className="glass-pill rounded-2xl px-4 py-3 text-xs font-semibold text-slate-200">
            {t(locale, "offlineKit.savedSummary", {
              count: savedPacks.length,
              size: savedTotalMb,
            })}
          </div>
        </div>

        {/* Spatial Tab Switcher */}
        <div className="mt-8 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:flex-wrap">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-2 rounded-full px-4 py-2.5 text-xs font-bold transition sm:px-5 sm:text-sm ${
                  active
                    ? "bg-brand-accent text-white shadow-lg shadow-brand-accent/30"
                    : "glass-pill text-slate-200 hover:bg-white/15 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: INTERACTIVE KYRGYZSTAN TOPOGRAPHIC MAP */}
        {activeTab === "map" && (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Quick 1-Tap Route Selector for Phones */}
            <div className="flex gap-2 overflow-x-auto pb-1 md:hidden">
              {destinations.map((dest) => {
                const isSelected = dest.slug === selected.slug;
                return (
                  <button
                    key={`chip-${dest.slug}`}
                    type="button"
                    onClick={() => setSelectedSlug(dest.slug)}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                      isSelected
                        ? "bg-brand-accent text-white"
                        : "glass-pill text-slate-200"
                    }`}
                  >
                    {pickLocalizedField(dest.nameI18n, locale)}
                  </button>
                );
              })}
            </div>

            {/* Map Canvas (Horizontally scrollable on narrow phones so 12 pins never overlap) */}
            <div className="glass-panel relative overflow-x-auto rounded-[24px] p-3 sm:rounded-[28px] sm:p-4 lg:col-span-8">
              {/* Topographic Grid + Stylized Kyrgyzstan Terrain & Lakes */}
              <div className="relative h-[380px] min-w-[540px] w-full overflow-hidden rounded-2xl border border-white/10 bg-[radial-gradient(ellipse_at_60%_40%,rgba(15,76,92,0.55),rgba(6,13,24,0.96))] sm:h-[460px] md:min-w-0 lg:h-[520px]">
                {/* Topographic contour lines SVG */}
                <svg
                  viewBox="0 0 1000 560"
                  className="pointer-events-none absolute inset-0 h-full w-full opacity-40"
                  aria-hidden="true"
                >
                  {/* Lat/Lon subtle grid */}
                  {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
                    <line
                      key={`v-${x}`}
                      x1={x}
                      y1="0"
                      x2={x}
                      y2="560"
                      stroke="rgba(148,163,184,0.14)"
                      strokeDasharray="4 6"
                    />
                  ))}
                  {[110, 220, 330, 440].map((y) => (
                    <line
                      key={`h-${y}`}
                      x1="0"
                      y1={y}
                      x2="1000"
                      y2={y}
                      stroke="rgba(148,163,184,0.14)"
                      strokeDasharray="4 6"
                    />
                  ))}
                  {/* Simplified Kyrgyzstan outline */}
                  <path
                    d="M 110 380 L 185 335 L 250 325 L 285 260 L 365 215 L 445 145 L 545 135 L 675 140 L 820 165 L 915 215 L 870 295 L 770 355 L 650 405 L 520 430 L 385 450 L 250 465 L 155 440 Z"
                    fill="rgba(26,107,128,0.16)"
                    stroke="rgba(94,234,212,0.4)"
                    strokeWidth="2"
                  />
                  {/* Lake Issyk-Kul silhouette */}
                  <ellipse
                    cx="685"
                    cy="210"
                    rx="72"
                    ry="22"
                    fill="rgba(56,189,248,0.38)"
                    stroke="rgba(125,211,252,0.7)"
                    strokeWidth="1.5"
                  />
                  {/* Lake Son-Köl silhouette */}
                  <ellipse
                    cx="478"
                    cy="275"
                    rx="20"
                    ry="11"
                    fill="rgba(56,189,248,0.35)"
                    stroke="rgba(125,211,252,0.65)"
                    strokeWidth="1.2"
                  />
                </svg>

                {/* Reference Cities */}
                {REFERENCE_CITIES.map((city) => {
                  const pos = projectToMapPercent(city.lat, city.lon);
                  return (
                    <div
                      key={city.name}
                      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2"
                    >
                      <span className="block h-1.5 w-1.5 rounded-full bg-slate-300/60" />
                      <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-400/80">
                        {city.name}
                      </span>
                    </div>
                  );
                })}

                {/* Interactive 12 Destination GPS Pins */}
                {destinations.map((dest) => {
                  const pos = projectToMapPercent(dest.latitude, dest.longitude);
                  const isSelected = dest.slug === selected.slug;
                  const name = pickLocalizedField(dest.nameI18n, locale);

                  const pinColor = dest.requiresBorderPermit
                    ? "bg-brand-accent ring-orange-300/60"
                    : dest.roadStatus === "caution"
                      ? "bg-amber-400 ring-amber-200/60"
                      : "bg-emerald-400 ring-emerald-200/60";

                  return (
                    <button
                      key={dest.slug}
                      type="button"
                      onClick={() => setSelectedSlug(dest.slug)}
                      style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
                      className={`group absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-200 ${
                        isSelected ? "z-30 scale-125" : "z-20 hover:z-30 hover:scale-110"
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute -inset-2.5 animate-ping rounded-full bg-teal-300/40" />
                      )}
                      <span
                        className={`relative block h-4 w-4 rounded-full ring-4 ${pinColor} shadow-lg`}
                      />
                      <span
                        className={`pointer-events-none absolute start-1/2 top-full mt-1.5 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[10px] font-bold transition ${
                          isSelected
                            ? "bg-white text-slate-900 shadow-lg"
                            : "bg-[#060d18]/85 text-slate-200 opacity-85 group-hover:opacity-100"
                        }`}
                      >
                        {name}
                      </span>
                    </button>
                  );
                })}

                {/* Map Legend */}
                <div className="glass-pill absolute bottom-3 start-3 flex flex-wrap items-center gap-3 rounded-full px-3.5 py-1.5 text-[11px] font-semibold text-slate-200">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                    {dict.destinations.roadStatus.open}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                    {dict.destinations.roadStatus.caution}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-full bg-brand-accent" />
                    {dict.destinations.requiresPermit}
                  </span>
                </div>
              </div>
            </div>

            {/* Selected Route Inspector Drawer */}
            <div className="glass-panel flex flex-col justify-between rounded-[28px] p-5 lg:col-span-4">
              <div>
                <div
                  className={`relative h-44 overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-br ${selected.accentGradient}`}
                >
                  {selected.heroImage ? (
                    <img
                      src={selected.heroImage}
                      alt={selectedName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Mountain className="h-14 w-14 text-white/30" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060d18]/90 via-transparent to-black/25" />
                  <div className="absolute bottom-3 start-3 end-3 flex items-end justify-between">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                        {selected.region} • {selected.elevationMeters.toLocaleString("en-US")} m
                      </span>
                      <h2 className="text-xl font-black text-white">{selectedName}</h2>
                    </div>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-slate-300">
                  {selectedSummary}
                </p>

                <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-slate-200">
                    {dict.destinations.vehicle[selected.vehicleRequirement]}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-teal-200">
                    {t(locale, "destinations.offlineSize", {
                      size: selected.offlineBundleSizeMb,
                    })}
                  </span>
                </div>

                {/* GPX Waypoints (Camps, Water, 4x4 Alerts, Border Posts) */}
                <div className="mt-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    GPX Waypoints ({selected.waypoints.length})
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {selected.waypoints.map((wp) => (
                      <div
                        key={wp.name}
                        className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs"
                      >
                        <div className="flex items-center gap-2">
                          {renderWaypointIcon(wp.kind)}
                          <div>
                            <p className="font-semibold text-white">{wp.name}</p>
                            <p className="text-[10px] text-slate-400">
                              {dict.offlineKit.waypointTypes[wp.kind]}
                            </p>
                          </div>
                        </div>
                        <span className="text-[11px] font-semibold text-teal-200">
                          {wp.elevationMeters.toLocaleString("en-US")} m
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-white/10 pt-4">
                <DownloadGpxButton
                  destination={selected}
                  label={dict.offlineKit.downloadGpx}
                />
                <Link
                  href={`/${locale}/destinations/${selected.slug}`}
                  className="inline-flex items-center gap-1 rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-accent-dark"
                >
                  {dict.explorer.expand}
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: OFFLINE REGIONAL PACKS DOWNLOADER */}
        {activeTab === "packs" && (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {OFFLINE_REGIONAL_PACKS.map((pack) => {
              const isSaved = savedPacks.includes(pack.id);
              const isDownloading = downloadingId === pack.id;
              return (
                <div
                  key={pack.id}
                  className="glass-panel flex flex-col justify-between rounded-3xl p-6"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs font-bold">
                      <span className="inline-flex items-center gap-1.5 text-teal-300">
                        <MapPin className="h-3.5 w-3.5" />
                        {pack.region}
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-slate-200">
                        {pack.sizeMb} MB •{" "}
                        {t(locale, "offlineKit.trailsCount", { count: pack.trailCount })}
                      </span>
                    </div>

                    <h2 className="mt-3 text-xl font-bold text-white">
                      {pickLocalizedField(pack.titleI18n, locale)}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                      {pickLocalizedField(pack.descriptionI18n, locale)}
                    </p>

                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {pack.destinationSlugs.map((slug) => {
                        const dest = destinations.find((d) => d.slug === slug);
                        if (!dest) return null;
                        return (
                          <span
                            key={slug}
                            className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200"
                          >
                            {pickLocalizedField(dest.nameI18n, locale)}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/10 pt-4">
                    {isSaved ? (
                      <>
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          {dict.offlineKit.packSaved}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePack(pack.id)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-red-500/20 hover:text-red-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {dict.offlineKit.removePack}
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={isDownloading}
                        onClick={() => handleSavePack(pack.id)}
                        className="inline-flex items-center gap-2 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-bold text-white shadow-lg shadow-brand-accent/25 transition hover:bg-brand-accent-dark disabled:opacity-60"
                      >
                        <HardDriveDownload className="h-4 w-4" />
                        {isDownloading ? "..." : `${dict.offlineKit.downloadPack} (${pack.sizeMb} MB)`}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: FAIR PRICE GUIDE (KGS SOM + USD) */}
        {activeTab === "prices" && (
          <div className="mt-6">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(["all", "transport", "stays", "activities", "essentials"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setPriceCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                        priceCategory === cat
                          ? "bg-brand-primary-light text-white"
                          : "glass-pill text-slate-300 hover:text-white"
                      }`}
                    >
                      {dict.offlineKit.priceCategories[cat]}
                    </button>
                  ),
                )}
              </div>

              <div className="glass-pill flex items-center gap-1 rounded-full p-1 text-xs font-bold">
                {(["KGS", "USD"] as const).map((curr) => (
                  <button
                    key={curr}
                    type="button"
                    onClick={() => setCurrency(curr)}
                    className={`rounded-full px-3 py-1 transition ${
                      currency === curr ? "bg-brand-accent text-white" : "text-slate-300"
                    }`}
                  >
                    {curr}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {filteredPrices.map((item) => {
                const [minKgs, maxKgs] = item.fairRangeKgs;
                const priceDisplay =
                  currency === "KGS"
                    ? `${minKgs.toLocaleString("en-US")} – ${maxKgs.toLocaleString("en-US")} KGS`
                    : `$${Math.round(minKgs / DEFAULT_USD_TO_KGS_RATE)} – $${Math.round(maxKgs / DEFAULT_USD_TO_KGS_RATE)} USD`;

                return (
                  <div key={item.id} className="glass-panel rounded-3xl p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                          {dict.offlineKit.priceCategories[item.category]}
                        </span>
                        <h3 className="mt-1 text-base font-bold text-white">
                          {pickLocalizedField(item.titleI18n, locale)}
                        </h3>
                      </div>
                      <div className="shrink-0 text-end">
                        <p className="text-lg font-black text-emerald-300">{priceDisplay}</p>
                        <p className="text-[11px] text-slate-400">
                          {pickLocalizedField(item.unitI18n, locale)}
                        </p>
                      </div>
                    </div>
                    <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-xs leading-relaxed text-slate-300">
                      <Compass className="me-1.5 inline h-3.5 w-3.5 text-orange-300" />
                      {pickLocalizedField(item.tipI18n, locale)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: KYRGYZ & RUSSIAN OFFLINE AUDIO PHRASEBOOK */}
        {activeTab === "phrases" && (
          <div className="mt-6">
            <p className="mb-4 text-xs font-medium text-teal-200">
              {dict.offlineKit.showToLocal}
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              {PHRASE_CARDS.map((card) => (
                <div key={card.id} className="glass-panel rounded-3xl p-5">
                  <p className="text-sm font-bold text-orange-300">
                    {pickLocalizedField(card.meaningI18n, locale)}
                  </p>

                  <div className="mt-4 space-y-3">
                    {/* Kyrgyz */}
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                          Кыргызча (KY)
                        </span>
                        <p className="mt-0.5 text-lg font-extrabold text-white">
                          {card.kyrgyz}
                        </p>
                        <p className="text-xs text-slate-400">{card.kyrgyzPhonetic}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakPhrase(card.kyrgyz, "ky-KG", `${card.id}-ky`)}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
                          speakingId === `${card.id}-ky`
                            ? "bg-brand-accent text-white"
                            : "bg-white/10 text-teal-200 hover:bg-white/20"
                        }`}
                        title={dict.offlineKit.speakKyrgyz}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Russian */}
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.05] p-3.5">
                      <div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                          Русский (RU)
                        </span>
                        <p className="mt-0.5 text-lg font-extrabold text-white">
                          {card.russian}
                        </p>
                        <p className="text-xs text-slate-400">{card.russianPhonetic}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakPhrase(card.russian, "ru-RU", `${card.id}-ru`)}
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition ${
                          speakingId === `${card.id}-ru`
                            ? "bg-brand-accent text-white"
                            : "bg-white/10 text-sky-200 hover:bg-white/20"
                        }`}
                        title={dict.offlineKit.speakRussian}
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
