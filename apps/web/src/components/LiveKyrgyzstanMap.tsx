"use client";

import "leaflet/dist/leaflet.css";
import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import { build2GisUrl, buildGoogleMapsUrl } from "@sapargo/shared";
import {
  Crosshair,
  ExternalLink,
  Layers,
  MapPin,
  Maximize2,
  Minus,
  Mountain,
  Navigation,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

export interface LiveMapPin {
  id: string;
  title: string;
  subtitle: string;
  kind: "yurt" | "experience" | "route";
  latitude: number;
  longitude: number;
  priceLabel?: string;
  elevationMeters?: number;
}

type MapLayerKey = "twogis" | "topo" | "satellite";

const TILE_LAYERS: Record<
  MapLayerKey,
  { url: string; attribution: string; maxZoom: number }
> = {
  // 100% free, zero-API-key crisp light cream/mint/blue map matching 2GIS aesthetic
  twogis: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; World Street Map",
    maxZoom: 18,
  },
  topo: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri &mdash; World Topo Map",
    maxZoom: 18,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri World Imagery",
    maxZoom: 17,
  },
};

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

interface LiveKyrgyzstanMapProps {
  locale: SupportedLocale;
  pins: readonly LiveMapPin[];
  selectedId?: string;
  onSelectPin?: (pinId: string) => void;
  heightClassName?: string;
}

export function LiveKyrgyzstanMap({
  locale,
  pins,
  selectedId,
  onSelectPin,
  heightClassName = "h-[440px] sm:h-[500px]",
}: LiveKyrgyzstanMapProps) {
  const dict = getDictionary(locale);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const tileLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const markersRef = useRef<import("leaflet").LayerGroup | null>(null);
  const userMarkerRef = useRef<import("leaflet").LayerGroup | null>(null);

  const [layer, setLayer] = useState<MapLayerKey>("twogis");
  const [mapReady, setMapReady] = useState(false);
  const [activeId, setActiveId] = useState<string>(selectedId ?? pins[0]?.id ?? "");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);

  const effectiveSelectedId = selectedId ?? activeId;
  const activePin = pins.find((p) => p.id === effectiveSelectedId) ?? pins[0];

  const filteredPins = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return pins;
    return pins.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q),
    );
  }, [pins, searchQuery]);

  // Initialize Leaflet map once on client
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const initialCenter: [number, number] = activePin
        ? [activePin.latitude, activePin.longitude]
        : [41.55, 75.85];

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: pins.length > 1 ? 7 : 10,
        zoomControl: false,
        scrollWheelZoom: true,
      });

      const cfg = TILE_LAYERS[layer];
      tileLayerRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      }).addTo(map);

      markersRef.current = L.layerGroup().addTo(map);
      userMarkerRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
      setMapReady(true);

      // Recalculate container bounds cleanly inside dynamic tabs/drawers
      window.setTimeout(() => {
        if (!cancelled) map.invalidateSize();
      }, 180);

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        const observer = new ResizeObserver(() => {
          map.invalidateSize();
        });
        observer.observe(containerRef.current);
        map.once("unload", () => observer.disconnect());
      }
    }

    void initMap();

    return () => {
      cancelled = true;
      setMapReady(false);
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        markersRef.current = null;
        userMarkerRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile layer (2GIS Street / Mountain Topo / Satellite)
  useEffect(() => {
    async function switchLayer() {
      if (!mapReady || !mapRef.current) return;
      const L = await import("leaflet");
      if (tileLayerRef.current) {
        tileLayerRef.current.remove();
      }
      const cfg = TILE_LAYERS[layer];
      tileLayerRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      }).addTo(mapRef.current);
    }
    void switchLayer();
  }, [layer, mapReady]);

  // Render crisp 2GIS-style labeled pill markers with full clickable hitboxes
  useEffect(() => {
    async function renderPins() {
      if (!mapReady || !mapRef.current || !markersRef.current) return;
      const L = await import("leaflet");
      const group = markersRef.current;
      group.clearLayers();

      for (const pin of filteredPins) {
        const isSelected = pin.id === effectiveSelectedId;
        const bgColor =
          pin.kind === "yurt"
            ? "#E36414"
            : pin.kind === "experience"
              ? "#0284C7"
              : "#19B22E";

        const shortTitle = escapeHtml(
          pin.title.length > 20 ? `${pin.title.slice(0, 19)}…` : pin.title,
        );
        const priceHtml = pin.priceLabel
          ? `<span style="margin-left:5px;padding:1px 5px;border-radius:9999px;background:rgba(255,255,255,0.22);font-size:10px;">${escapeHtml(pin.priceLabel)}</span>`
          : "";

        const iconWidth = isSelected ? 180 : 140;
        const iconHeight = 36;

        const icon = L.divIcon({
          className: "sapargo-2gis-pin",
          html: `<div style="width:${iconWidth}px;height:${iconHeight}px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;cursor:pointer;">
            <div style="
              display:inline-flex;align-items:center;white-space:nowrap;
              padding:${isSelected ? "4px 10px" : "3px 8px"};
              border-radius:9999px;
              background:${isSelected ? bgColor : "#ffffff"};
              color:${isSelected ? "#ffffff" : "#0f172a"};
              font-family:system-ui,-apple-system,sans-serif;
              font-size:${isSelected ? "12px" : "11px"};
              font-weight:800;
              border:2px solid ${bgColor};
              box-shadow:0 ${isSelected ? "8px 20px" : "4px 12px"} rgba(15,23,42,${isSelected ? "0.35" : "0.22"});
              transition:all 150ms ease;
            ">
              <span style="width:7px;height:7px;border-radius:9999px;background:${isSelected ? "#ffffff" : bgColor};margin-right:6px;flex-shrink:0;"></span>
              ${shortTitle}${isSelected ? priceHtml : ""}
            </div>
            <div style="
              width:0;height:0;
              border-left:6px solid transparent;
              border-right:6px solid transparent;
              border-top:7px solid ${bgColor};
              margin-top:-1px;
            "></div>
          </div>`,
          iconSize: [iconWidth, iconHeight],
          iconAnchor: [Math.round(iconWidth / 2), iconHeight],
        });

        const marker = L.marker([pin.latitude, pin.longitude], {
          icon,
          zIndexOffset: isSelected ? 900 : 100,
        }).addTo(group);

        marker.on("click", () => {
          setActiveId(pin.id);
          onSelectPin?.(pin.id);
        });
      }
    }

    void renderPins();
  }, [filteredPins, effectiveSelectedId, onSelectPin, mapReady]);

  // Smooth flyTo when selected pin changes
  useEffect(() => {
    if (!mapReady || !mapRef.current || !activePin) return;
    mapRef.current.flyTo([activePin.latitude, activePin.longitude], 9, {
      duration: 0.65,
    });
  }, [activePin?.id, activePin?.latitude, activePin?.longitude, mapReady]);

  function handleSelectPin(pin: LiveMapPin) {
    setActiveId(pin.id);
    onSelectPin?.(pin.id);
    setSearchFocused(false);
    mapRef.current?.flyTo([pin.latitude, pin.longitude], 10, { duration: 0.65 });
  }

  async function handleFitAll() {
    if (!mapRef.current || pins.length === 0) return;
    const L = await import("leaflet");
    const bounds = L.latLngBounds(pins.map((p) => [p.latitude, p.longitude] as [number, number]));
    mapRef.current.fitBounds(bounds, { padding: [48, 48], maxZoom: 11 });
  }

  function handleLocateUser() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsStatus("GPS tarayıcıda desteklenmiyor");
      return;
    }
    setLocating(true);
    setGpsStatus(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        const L = await import("leaflet");
        if (mapRef.current && userMarkerRef.current) {
          userMarkerRef.current.clearLayers();
          const userIcon = L.divIcon({
            className: "sapargo-gps-dot",
            html: `<div style="width:18px;height:18px;border-radius:9999px;background:#2563EB;border:3px solid #ffffff;box-shadow:0 0 0 8px rgba(37,99,235,0.28);"></div>`,
            iconSize: [18, 18],
            iconAnchor: [9, 9],
          });
          L.marker([latitude, longitude], { icon: userIcon, zIndexOffset: 1000 }).addTo(
            userMarkerRef.current,
          );
          mapRef.current.flyTo([latitude, longitude], 12, { duration: 0.8 });
        }
        setLocating(false);
      },
      () => {
        setLocating(false);
        setGpsStatus("Konum izni reddedildi");
        window.setTimeout(() => setGpsStatus(null), 3000);
      },
      { enableHighAccuracy: true, timeout: 8000 },
    );
  }

  return (
    <div className="space-y-4">
      {/* 2GIS-Style Interactive Map Canvas */}
      <div className="relative overflow-hidden rounded-[26px] border border-white/15 bg-[#e8f0ec] shadow-2xl">
        {/* Top-Left 2GIS-Style Floating White Search Box */}
        <div className="absolute start-3 top-3 z-[450] w-[220px] sm:w-[270px]">
          <div className="flex items-center gap-2 rounded-2xl border border-slate-200/90 bg-white/95 px-3 py-2 text-slate-900 shadow-lg backdrop-blur-md">
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#19B22E] text-[10px] font-black text-white">
              2G
            </span>
            <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Kel-Suu, Son-Köl, Karakol..."
              className="w-full bg-transparent text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-slate-400 hover:text-slate-700"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Search Suggestions Dropdown */}
          {searchFocused && filteredPins.length > 0 && (
            <div className="mt-1.5 max-h-52 overflow-y-auto rounded-2xl border border-slate-200 bg-white/98 p-1.5 shadow-xl">
              {filteredPins.slice(0, 6).map((pin) => (
                <button
                  key={pin.id}
                  type="button"
                  onMouseDown={() => handleSelectPin(pin)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl px-2.5 py-2 text-start transition hover:bg-emerald-50"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-slate-900">{pin.title}</div>
                    <div className="truncate text-[10px] text-slate-500">{pin.subtitle}</div>
                  </div>
                  {pin.priceLabel && (
                    <span className="shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-700">
                      {pin.priceLabel}
                    </span>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Top-Right 2GIS-Style Layer Switcher */}
        <div className="absolute end-3 top-3 z-[450] flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-white/95 p-1 shadow-lg backdrop-blur-md">
          <Layers className="ms-1.5 hidden h-3.5 w-3.5 text-[#19B22E] sm:block" />
          {(
            [
              ["twogis", "2GIS"],
              ["topo", dict.staysPage.mapLayerTopo],
              ["satellite", dict.staysPage.mapLayerSatellite],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayer(key)}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-extrabold transition ${
                layer === key
                  ? "bg-[#19B22E] text-white shadow-sm"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Right-Side 2GIS-Style Floating Zoom + GPS + Fit Controls */}
        <div className="absolute bottom-4 end-3 z-[450] flex flex-col gap-2">
          <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white/95 text-slate-800 shadow-lg">
            <button
              type="button"
              onClick={() => mapRef.current?.zoomIn()}
              className="flex h-9 w-9 items-center justify-center border-b border-slate-200 transition hover:bg-emerald-50 hover:text-[#19B22E]"
              aria-label="Zoom in"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => mapRef.current?.zoomOut()}
              className="flex h-9 w-9 items-center justify-center transition hover:bg-emerald-50 hover:text-[#19B22E]"
              aria-label="Zoom out"
            >
              <Minus className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleLocateUser}
            disabled={locating}
            title="GPS"
            className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/95 text-slate-800 shadow-lg transition hover:bg-emerald-50 hover:text-[#19B22E] disabled:opacity-50"
            aria-label="Locate me"
          >
            <Crosshair className={`h-4 w-4 ${locating ? "animate-spin text-[#19B22E]" : ""}`} />
          </button>

          <button
            type="button"
            onClick={() => void handleFitAll()}
            title="Show all pins"
            className="flex h-9 w-9 items-center justify-center rounded-2xl border border-slate-200/90 bg-white/95 text-slate-800 shadow-lg transition hover:bg-emerald-50 hover:text-[#19B22E]"
            aria-label="Fit all locations"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>

        {gpsStatus && (
          <div className="absolute bottom-4 start-3 z-[450] rounded-xl bg-slate-900/90 px-3 py-1.5 text-[11px] font-bold text-white shadow">
            {gpsStatus}
          </div>
        )}

        <div ref={containerRef} className={`w-full ${heightClassName}`} />
      </div>

      {/* Selected Pin 2GIS-Style Action Strip */}
      {activePin && (
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl border-emerald-400/25 p-4 text-start sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#19B22E]/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300">
                <MapPin className="h-3 w-3" />
                {activePin.latitude.toFixed(4)}° N, {activePin.longitude.toFixed(4)}° E
              </span>
              {activePin.elevationMeters && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-teal-200">
                  <Mountain className="h-3 w-3" />
                  {activePin.elevationMeters.toLocaleString("en-US")} m
                </span>
              )}
              {activePin.priceLabel && (
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-300">
                  {activePin.priceLabel}
                </span>
              )}
            </div>
            <h3 className="mt-1.5 text-base font-extrabold text-white">{activePin.title}</h3>
            <p className="text-xs text-slate-300">{activePin.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <a
              href={build2GisUrl(activePin.latitude, activePin.longitude, activePin.title)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#19B22E] px-4 py-2.5 text-xs font-black text-white shadow-lg shadow-emerald-500/25 transition hover:bg-[#159926]"
            >
              <Navigation className="h-3.5 w-3.5" />
              {dict.staysPage.open2Gis}
            </a>
            <a
              href={buildGoogleMapsUrl(activePin.latitude, activePin.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-white/20"
            >
              <ExternalLink className="h-3.5 w-3.5 text-teal-300" />
              {dict.staysPage.openGoogleMaps}
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
