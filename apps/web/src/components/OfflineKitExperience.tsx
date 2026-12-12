"use client";

import {
  getDictionary,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  DEFAULT_USD_TO_KGS_RATE,
  ESIM_PLANS,
  FAIR_PRICE_GUIDE,
  LOCAL_SIM_CARRIERS,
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
  Download,
  Droplets,
  ExternalLink,
  FileDown,
  HardDriveDownload,
  Map as MapIcon,
  MapPin,
  Mountain,
  PhoneCall,
  ShieldAlert,
  Signal,
  Smartphone,
  Tent,
  Trash2,
  Volume2,
  Wallet,
  Wifi,
  WifiOff,
} from "lucide-react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { downloadTextFile } from "@/lib/download";
import { DownloadGpxButton } from "./DownloadGpxButton";
import type { LiveMapPin } from "./LiveKyrgyzstanMap";

const LiveKyrgyzstanMap = dynamic(
  () => import("./LiveKyrgyzstanMap").then((m) => m.LiveKyrgyzstanMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full flex-col items-center justify-center gap-2 rounded-[26px] border border-white/15 bg-[#0b192c] text-xs font-bold text-slate-300 sm:h-[500px]">
        <MapIcon className="h-6 w-6 animate-pulse text-[#19B22E]" />
        <span>2GIS Map loading...</span>
      </div>
    ),
  },
);

const PACK_DATA_PREFIX = "sapargo_offline_pack_data_v2_";

function escapeXml(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildRegionalCombinedGpx(
  packTitle: string,
  packDestinations: readonly DestinationPreview[],
): string {
  const waypointsXml = packDestinations
    .flatMap((dest) => {
      const mainWp = `  <wpt lat="${dest.latitude}" lon="${dest.longitude}">
    <ele>${dest.elevationMeters}</ele>
    <name>${escapeXml(dest.nameI18n.en)}</name>
    <desc>${escapeXml(dest.summaryI18n.en)}</desc>
  </wpt>`;
      const subWps = dest.waypoints.map(
        (wp) => `  <wpt lat="${wp.latitude}" lon="${wp.longitude}">
    <ele>${wp.elevationMeters}</ele>
    <name>${escapeXml(`${dest.nameI18n.en} — ${wp.name}`)}</name>
    <type>${escapeXml(wp.kind)}</type>
  </wpt>`,
      );
      return [mainWp, ...subWps];
    })
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="SaparGo Kyrgyzstan" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(packTitle)}</name>
    <desc>SaparGo Offline GPX Pack — Import into Organic Maps, Maps.me, or Garmin</desc>
  </metadata>
${waypointsXml}
</gpx>`;
}

function buildOfflinePocketGuideHtml(
  packTitle: string,
  locale: SupportedLocale,
  packDestinations: readonly DestinationPreview[],
): string {
  const routeRows = packDestinations
    .map((d) => {
      const wps = d.waypoints
        .map(
          (w) =>
            `<li><strong>${escapeXml(w.name)}</strong> (${w.kind}, ${w.elevationMeters}m) — ${w.latitude.toFixed(4)}, ${w.longitude.toFixed(4)}</li>`,
        )
        .join("");
      return `<div class="card">
        <h3>${escapeXml(pickLocalizedField(d.nameI18n, locale))} (${d.elevationMeters} m)</h3>
        <p>${escapeXml(pickLocalizedField(d.summaryI18n, locale))}</p>
        <p class="meta">GPS: ${d.latitude.toFixed(4)}° N, ${d.longitude.toFixed(4)}° E • ${d.requiresBorderPermit ? "Border Permit REQUIRED" : "No Permit Needed"}</p>
        <ul>${wps}</ul>
      </div>`;
    })
    .join("");

  const phraseRows = PHRASE_CARDS.slice(0, 8)
    .map(
      (p) =>
        `<tr><td>${escapeXml(pickLocalizedField(p.meaningI18n, locale))}</td><td><strong>${escapeXml(p.kyrgyz)}</strong><br><small>${escapeXml(p.kyrgyzPhonetic)}</small></td><td><strong>${escapeXml(p.russian)}</strong></td></tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>SaparGo Offline Guide — ${escapeXml(packTitle)}</title>
<style>
  body{font-family:system-ui,-apple-system,sans-serif;background:#0b132b;color:#f8fafc;margin:0;padding:20px;line-height:1.5;}
  h1,h2,h3{margin:0 0 8px;} .sos{background:#7f1d1d;border:1px solid #ef4444;border-radius:14px;padding:14px;margin:16px 0;}
  .card{background:#111c33;border:1px solid #233554;border-radius:14px;padding:16px;margin:12px 0;}
  .meta{color:#5eead4;font-size:13px;font-weight:700;} ul{padding-left:18px;font-size:13px;}
  table{width:100%;border-collapse:collapse;background:#111c33;border-radius:12px;overflow:hidden;font-size:13px;}
  td,th{padding:10px;border-bottom:1px solid #233554;text-align:left;}
</style>
</head>
<body>
  <h1>SaparGo — ${escapeXml(packTitle)}</h1>
  <p>100% Offline Mountain Survival Guide • Open anytime without mobile signal.</p>
  <div class="sos"><strong>Kyrgyzstan Emergency SOS:</strong> Unified <strong>112</strong> • Police <strong>102</strong> • Ambulance <strong>103</strong> • Mountain Rescue <strong>161</strong> • SaparGo WhatsApp: +996 709 391 777</div>
  <h2>Routes &amp; GPS Waypoints</h2>
  ${routeRows}
  <h2>Offline Kyrgyz &amp; Russian Phrases</h2>
  <table><thead><tr><th>Meaning</th><th>Kyrgyz (KY)</th><th>Russian (RU)</th></tr></thead><tbody>${phraseRows}</tbody></table>
</body>
</html>`;
}

function triggerFileDownload(content: string, filename: string, mimeType: string) {
  void downloadTextFile(content, filename, mimeType.split(";")[0] ?? mimeType);
}

interface OfflineKitExperienceProps {
  locale: SupportedLocale;
  destinations: readonly DestinationPreview[];
  dataSource: "supabase" | "fallback";
  liveCount: number;
}

type KitTab = "map" | "packs" | "prices" | "phrases" | "esim";

const STORAGE_KEY = "sapargo_saved_offline_packs_v1";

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
  const [packToast, setPackToast] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [priceCategory, setPriceCategory] = useState<"all" | FairPriceCategory>("all");
  const [currency, setCurrency] = useState<"KGS" | "USD">("KGS");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    setIsOnline(typeof navigator !== "undefined" ? navigator.onLine : true);
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);
    window.addEventListener("online", goOnline);
    window.addEventListener("offline", goOffline);
    return () => {
      window.removeEventListener("online", goOnline);
      window.removeEventListener("offline", goOffline);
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
        requestedTab === "phrases" ||
        requestedTab === "esim"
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

  async function handleSavePack(packId: string) {
    const pack = OFFLINE_REGIONAL_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    setDownloadingId(packId);

    try {
      const packDests = pack.destinationSlugs
        .map((slug) => destinations.find((d) => d.slug === slug))
        .filter((d): d is DestinationPreview => Boolean(d));
      const packTitle = pickLocalizedField(pack.titleI18n, locale);

      // 1. Build real combined GPX 1.1 file and persist full route bundle offline
      const gpxXml = buildRegionalCombinedGpx(packTitle, packDests);
      try {
        window.localStorage.setItem(
          `${PACK_DATA_PREFIX}${packId}`,
          JSON.stringify({
            id: packId,
            title: packTitle,
            savedAt: new Date().toISOString(),
            gpxXml,
            destinations: packDests.map((d) => ({
              slug: d.slug,
              name: pickLocalizedField(d.nameI18n, locale),
              lat: d.latitude,
              lng: d.longitude,
              elevation: d.elevationMeters,
              waypoints: d.waypoints,
            })),
          }),
        );
      } catch {
        // Ignore storage quota restrictions
      }

      // 2. Cache offline studio phrase audio MP3s via browser Cache API for Airplane Mode
      if (typeof window !== "undefined" && "caches" in window) {
        try {
          const cache = await window.caches.open("sapargo-offline-v1");
          const audioUrls = PHRASE_CARDS.slice(0, 6).flatMap((p) => [
            `/audio/phrases/${p.id}-ky.mp3`,
            `/audio/phrases/${p.id}-ru.mp3`,
          ]);
          await Promise.allSettled(audioUrls.map((url) => cache.add(url)));
        } catch {
          // Ignore cache API restrictions
        }
      }

      // 3. Download real .gpx file ready for Organic Maps / Maps.me / Garmin
      triggerFileDownload(gpxXml, `sapargo-${packId}.gpx`, "application/gpx+xml;charset=utf-8");

      if (!savedPacks.includes(packId)) {
        persistPacks([...savedPacks, packId]);
      }
      setPackToast(`✓ ${packTitle} (.gpx) indirildi ve tarayıcı önbelleğine kaydedildi!`);
      window.setTimeout(() => setPackToast(null), 4500);
    } finally {
      setDownloadingId(null);
    }
  }

  function handleDownloadPocketGuide(packId: string) {
    const pack = OFFLINE_REGIONAL_PACKS.find((p) => p.id === packId);
    if (!pack) return;
    const packDests = pack.destinationSlugs
      .map((slug) => destinations.find((d) => d.slug === slug))
      .filter((d): d is DestinationPreview => Boolean(d));
    const packTitle = pickLocalizedField(pack.titleI18n, locale);
    const html = buildOfflinePocketGuideHtml(packTitle, locale, packDests);
    triggerFileDownload(html, `sapargo-${packId}-offline-guide.html`, "text/html;charset=utf-8");
    setPackToast(`✓ ${packTitle} Offline Cep Rehberi (.html) indirildi — internetsiz açılabilir!`);
    window.setTimeout(() => setPackToast(null), 4500);
  }

  function handleRemovePack(packId: string) {
    try {
      window.localStorage.removeItem(`${PACK_DATA_PREFIX}${packId}`);
    } catch {
      // Ignore storage restrictions
    }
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
    { id: "esim", label: dict.offlineKit.tabEsim, icon: Smartphone },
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
                {isOnline ? (
                  <Wifi className="h-3.5 w-3.5 text-emerald-400" />
                ) : (
                  <WifiOff className="h-3.5 w-3.5 text-amber-400" />
                )}
                {isOnline
                  ? dataSource === "supabase"
                    ? `Online • ${destinations.length} routes synced (${liveCount} live)`
                    : `Online • ${destinations.length} routes`
                  : "Offline Mode Active (Cached Data)"}
              </span>
            </div>

            <h1 className="mt-4 text-3xl font-black text-white sm:text-5xl">
              {dict.offlineKit.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
              {dict.offlineKit.subtitle}
            </p>
          </div>

          <div className="flex flex-col items-end gap-2">
            <div className="glass-pill rounded-2xl px-4 py-2.5 text-xs font-semibold text-slate-200">
              {t(locale, "offlineKit.savedSummary", {
                count: savedPacks.length,
                size: savedTotalMb,
              })}
            </div>
            <div className="inline-flex flex-wrap items-center gap-2 rounded-2xl border border-rose-400/30 bg-rose-950/35 px-3.5 py-2 text-[11px] font-bold text-rose-200">
              <PhoneCall className="h-3.5 w-3.5 text-rose-400" />
              <span>SOS KG: 112</span>
              <span>•</span>
              <span>Police 102</span>
              <span>•</span>
              <span>Rescue 161</span>
            </div>
          </div>
        </div>

        {packToast && (
          <div className="mt-4 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-xs font-bold text-emerald-200">
            {packToast}
          </div>
        )}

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

            {/* Live Interactive Zoomable Map (Mountain Topo / Satellite / Street + 2GIS) */}
            <div className="lg:col-span-8">
              <LiveKyrgyzstanMap
                locale={locale}
                selectedId={selected.slug}
                onSelectPin={(id) => setSelectedSlug(id)}
                pins={destinations.map<LiveMapPin>((dest) => ({
                  id: dest.slug,
                  title: pickLocalizedField(dest.nameI18n, locale),
                  subtitle: pickLocalizedField(dest.taglineI18n, locale),
                  kind: dest.requiresBorderPermit ? "yurt" : "route",
                  latitude: dest.latitude,
                  longitude: dest.longitude,
                  elevationMeters: dest.elevationMeters,
                  priceLabel: `${dest.elevationMeters.toLocaleString("en-US")} m`,
                }))}
              />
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
          <div className="mt-6 space-y-5">
            {/* Phone-friendly How-To Banner (iOS Safari / Android) */}
            <div className="glass-panel flex flex-col justify-between gap-3 rounded-2xl border-teal-400/25 bg-teal-950/25 p-4 sm:flex-row sm:items-center">
              <div className="text-xs leading-relaxed text-slate-200">
                <strong className="text-teal-200">
                  {locale === "tr"
                    ? "📱 iPhone / Android Kullanım İpucu:"
                    : locale === "ru"
                      ? "📱 Подсказка для iPhone / Android:"
                      : locale === "ky"
                        ? "📱 iPhone / Android кеңеши:"
                        : locale === "ar"
                          ? "📱 نصيحة لـ iPhone / Android:"
                          : locale === "ko"
                            ? "📱 iPhone / Android 사용 팁:"
                            : "📱 iPhone / Android Tip:"}
                </strong>{" "}
                {locale === "tr"
                  ? "Offline Rehberi Aç (PDF) ek uygulama olmadan telefonunuzda açılır. .gpx dosyasını ücretsiz Organic Maps veya Maps.me ile açabilirsiniz."
                  : locale === "ru"
                    ? "Офлайн-гид (PDF) открывается прямо на телефоне без приложений. Файл .gpx откройте в бесплатном Organic Maps или Maps.me."
                    : locale === "ky"
                      ? "Офлайн гид (PDF) телефондо дароо ачылат. .gpx файлын акысыз Organic Maps же Maps.me аркылуу ачыңыз."
                      : locale === "ar"
                        ? "يفتح الدليل (PDF) مباشرة على هاتفك بدون تطبيقات. افتح ملف .gpx عبر Organic Maps أو Maps.me المجاني."
                        : locale === "ko"
                          ? "오프라인 가이드(PDF)는 별도 앱 없이 바로 열립니다. .gpx 파일은 무료 Organic Maps 또는 Maps.me로 여세요."
                          : "Open Offline Guide (PDF) works right on your phone with no app needed. Open .gpx files in free Organic Maps or Maps.me."}
              </div>
              <a
                href="https://organicmaps.app"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-500/15 px-3.5 py-2 text-[11px] font-extrabold text-emerald-200 hover:bg-emerald-500/30"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Organic Maps (Free)
              </a>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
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

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-t border-white/10 pt-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={`/api/offline/pack?pack=${encodeURIComponent(pack.id)}&format=guide&locale=${locale}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-[#19B22E] px-4 py-2 text-xs font-black text-white shadow-md transition hover:bg-[#159926]"
                      >
                        <FileDown className="h-3.5 w-3.5" />
                        {locale === "tr"
                          ? "Offline Rehberi Aç / PDF"
                          : locale === "ru"
                            ? "Офлайн-гид / PDF"
                            : locale === "ky"
                              ? "Офлайн гид / PDF"
                              : locale === "ar"
                                ? "دليل أوفلاين / PDF"
                                : locale === "ko"
                                  ? "오프라인 가이드 / PDF"
                                  : "Offline Guide / PDF"}
                      </a>

                      <a
                        href={`/api/offline/pack?pack=${encodeURIComponent(pack.id)}&format=gpx&locale=${locale}`}
                        download={`sapargo-${pack.id}.gpx`}
                        onClick={() => {
                          if (!savedPacks.includes(pack.id)) {
                            persistPacks([...savedPacks, pack.id]);
                          }
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-2 text-xs font-bold text-teal-200 transition hover:bg-teal-500/30"
                      >
                        {isSaved ? (
                          <Download className="h-3.5 w-3.5" />
                        ) : (
                          <HardDriveDownload className="h-3.5 w-3.5" />
                        )}
                        {locale === "tr"
                          ? "GPX İndir"
                          : locale === "ru"
                            ? "Скачать GPX"
                            : locale === "ky"
                              ? "GPX жүктөө"
                              : "Download GPX"}
                      </a>
                    </div>

                    {isSaved && (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                          <CheckCircle2 className="h-4 w-4" />
                          {dict.offlineKit.packSaved}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemovePack(pack.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-300 transition hover:bg-red-500/20 hover:text-red-200"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          {dict.offlineKit.removePack}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
            </div>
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

        {/* TAB 5: KYRGYZSTAN eSIM & LOCAL SIM GUIDE (Phase 2 Module H) */}
        {activeTab === "esim" && (
          <div className="mt-6 space-y-6">
            <div className="glass-panel rounded-[28px] p-6">
              <h2 className="text-xl font-black text-white sm:text-2xl">{dict.esim.title}</h2>
              <p className="mt-1.5 max-w-3xl text-xs leading-relaxed text-slate-300 sm:text-sm">
                {dict.esim.subtitle}
              </p>

              {/* Mountain Offline Reminder Banner */}
              <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-amber-400/30 bg-amber-500/10 p-3.5 text-xs text-amber-100">
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                <span>{dict.esim.mountainWarning}</span>
              </div>

              {/* Instant Travel eSIM Cards (Affiliate Ready) */}
              <h3 className="mt-6 flex items-center gap-2 text-sm font-extrabold text-teal-200">
                <Smartphone className="h-4 w-4" />
                {dict.esim.instantTitle}
              </h3>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                {ESIM_PLANS.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex flex-col justify-between rounded-2xl border border-white/15 bg-white/[0.04] p-5 transition hover:border-teal-300/40"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-full bg-brand-accent/20 px-2.5 py-0.5 text-[10px] font-bold text-orange-200">
                          {pickLocalizedField(plan.badgeI18n, locale)}
                        </span>
                        <span className="text-xs font-bold text-teal-300">
                          {plan.validityDays}d
                        </span>
                      </div>
                      <h4 className="mt-3 text-base font-extrabold text-white">
                        {plan.provider}
                      </h4>
                      <p className="mt-0.5 text-xs font-semibold text-emerald-300">
                        {plan.dataLabel}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {pickLocalizedField(plan.highlightsI18n, locale)}
                      </p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
                      <span className="text-2xl font-black text-white">${plan.priceUsd}</span>
                      <a
                        href={plan.affiliateUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white transition hover:bg-brand-accent-dark"
                      >
                        {dict.esim.getEsim}
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}
              </div>

              {/* Local Physical SIM Carriers Comparison */}
              <h3 className="mt-8 flex items-center gap-2 text-sm font-extrabold text-emerald-200">
                <Signal className="h-4 w-4" />
                {dict.esim.localTitle}
              </h3>
              <div className="mt-3 grid gap-4 md:grid-cols-3">
                {LOCAL_SIM_CARRIERS.map((carrier) => (
                  <div
                    key={carrier.id}
                    className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-base font-extrabold text-white">{carrier.name}</h4>
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300">
                        {carrier.ruralCoverageScore}/5
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-bold text-teal-300">{carrier.fairPriceKgs}</p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{carrier.dataIncluded}</p>

                    <div className="mt-3 rounded-xl border border-white/10 bg-black/25 p-3 text-xs">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        {dict.esim.coverageLabel}
                      </p>
                      <p className="mt-1 font-semibold text-white">
                        {pickLocalizedField(carrier.bestRegionsI18n, locale)}
                      </p>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-300">
                      {pickLocalizedField(carrier.tipI18n, locale)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
