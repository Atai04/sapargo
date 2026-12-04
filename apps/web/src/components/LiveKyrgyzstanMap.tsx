"use client";

import "leaflet/dist/leaflet.css";
import { getDictionary, type SupportedLocale } from "@sapargo/i18n";
import { build2GisUrl, buildGoogleMapsUrl } from "@sapargo/shared";
import { ExternalLink, Layers, MapPin, Mountain, Navigation } from "lucide-react";
import { useEffect, useRef, useState } from "react";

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

type MapLayerKey = "topo" | "street" | "satellite";

const TILE_LAYERS: Record<
  MapLayerKey,
  { url: string; attribution: string; maxZoom: number }
> = {
  street: {
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
    maxZoom: 18,
  },
  topo: {
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenTopoMap (CC-BY-SA)",
    maxZoom: 16,
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri World Imagery",
    maxZoom: 17,
  },
};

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
  heightClassName = "h-[430px] sm:h-[480px]",
}: LiveKyrgyzstanMapProps) {
  const dict = getDictionary(locale);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const tileLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const markersRef = useRef<import("leaflet").LayerGroup | null>(null);

  const [layer, setLayer] = useState<MapLayerKey>("topo");
  const [activeId, setActiveId] = useState<string>(selectedId ?? pins[0]?.id ?? "");

  const effectiveSelectedId = selectedId ?? activeId;
  const activePin = pins.find((p) => p.id === effectiveSelectedId) ?? pins[0];

  // Initialize Leaflet map once on client
  useEffect(() => {
    let cancelled = false;

    async function initMap() {
      if (!containerRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (cancelled || !containerRef.current) return;

      const map = L.map(containerRef.current, {
        center: [41.55, 75.85],
        zoom: 7,
        zoomControl: true,
        scrollWheelZoom: false,
      });

      const cfg = TILE_LAYERS[layer];
      tileLayerRef.current = L.tileLayer(cfg.url, {
        attribution: cfg.attribution,
        maxZoom: cfg.maxZoom,
      }).addTo(map);

      markersRef.current = L.layerGroup().addTo(map);
      mapRef.current = map;
    }

    void initMap();

    return () => {
      cancelled = true;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileLayerRef.current = null;
        markersRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Switch tile layer (Street / Mountain Topo / Satellite)
  useEffect(() => {
    async function switchLayer() {
      if (!mapRef.current) return;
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
  }, [layer]);

  // Render interactive pins
  useEffect(() => {
    async function renderPins() {
      if (!mapRef.current || !markersRef.current) return;
      const L = await import("leaflet");
      const group = markersRef.current;
      group.clearLayers();

      for (const pin of pins) {
        const isSelected = pin.id === effectiveSelectedId;
        const color =
          pin.kind === "yurt"
            ? "#E36414"
            : pin.kind === "experience"
              ? "#38BDF8"
              : "#10B981";

        const icon = L.divIcon({
          className: "sapargo-map-pin",
          html: `<div style="
            display:flex;align-items:center;justify-content:center;
            width:${isSelected ? 22 : 16}px;height:${isSelected ? 22 : 16}px;
            border-radius:9999px;
            background:${color};
            border:2.5px solid #ffffff;
            box-shadow:0 0 ${isSelected ? 16 : 8}px ${color};
            transition:all 150ms ease;
          "></div>`,
          iconSize: [isSelected ? 22 : 16, isSelected ? 22 : 16],
          iconAnchor: [isSelected ? 11 : 8, isSelected ? 11 : 8],
        });

        const marker = L.marker([pin.latitude, pin.longitude], { icon }).addTo(group);
        marker.bindTooltip(
          `<strong>${pin.title}</strong>${pin.priceLabel ? ` • ${pin.priceLabel}` : ""}`,
          { direction: "top", offset: [0, -10] },
        );

        marker.on("click", () => {
          setActiveId(pin.id);
          onSelectPin?.(pin.id);
        });
      }
    }

    void renderPins();
  }, [pins, effectiveSelectedId, onSelectPin]);

  // Smooth flyTo when selected pin changes
  useEffect(() => {
    if (!mapRef.current || !activePin) return;
    mapRef.current.flyTo([activePin.latitude, activePin.longitude], 9, {
      duration: 0.65,
    });
  }, [activePin?.id, activePin?.latitude, activePin?.longitude]);

  return (
    <div className="space-y-4">
      {/* Map Frame + Layer Switcher */}
      <div className="relative overflow-hidden rounded-[26px] border border-white/15 bg-[#071525] shadow-2xl">
        {/* Floating Layer Toggle Pills */}
        <div className="absolute end-3 top-3 z-[400] flex items-center gap-1 rounded-full border border-white/20 bg-[#060d18]/85 p-1 backdrop-blur-xl">
          <Layers className="ms-2 hidden h-3.5 w-3.5 text-teal-300 sm:block" />
          {(
            [
              ["topo", dict.staysPage.mapLayerTopo],
              ["satellite", dict.staysPage.mapLayerSatellite],
              ["street", dict.staysPage.mapLayerStreet],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setLayer(key)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                layer === key
                  ? "bg-brand-accent text-white shadow"
                  : "text-slate-200 hover:bg-white/10"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div ref={containerRef} className={`w-full ${heightClassName}`} />
      </div>

      {/* Selected Pin Action Strip with 1-Click 2GIS & Google Maps Navigation */}
      {activePin && (
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-2xl p-4 text-start sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-accent/20 px-2.5 py-0.5 text-[10px] font-bold uppercase text-orange-200">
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
              href={build2GisUrl(activePin.latitude, activePin.longitude)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg shadow-emerald-500/25 transition hover:bg-emerald-400"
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
