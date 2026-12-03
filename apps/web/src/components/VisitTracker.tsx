"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";

const VISITOR_STORAGE_KEY = "sapargo_vid_v1";
const SESSION_STORAGE_KEY = "sapargo_sid_v1";

function generateToken(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

function getOrCreateStorageId(storage: Storage, key: string): string {
  try {
    const existing = storage.getItem(key);
    if (existing && existing.length > 4) return existing;
    const created = generateToken();
    storage.setItem(key, created);
    return created;
  } catch {
    return generateToken();
  }
}

function detectDeviceType(): "mobile" | "tablet" | "desktop" {
  const width = window.innerWidth;
  if (width < 640) return "mobile";
  if (width < 1024) return "tablet";
  return "desktop";
}

function extractReferrerHost(): string | null {
  try {
    if (!document.referrer) return null;
    const url = new URL(document.referrer);
    if (url.host === window.location.host) return null;
    return url.host;
  } catch {
    return null;
  }
}

export function VisitTracker({ locale }: { locale: SupportedLocale }) {
  const pathname = usePathname();
  const lastTrackedPathRef = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname || pathname.startsWith("/admin")) return;
    if (lastTrackedPathRef.current === pathname) return;
    lastTrackedPathRef.current = pathname;

    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    const visitorId = getOrCreateStorageId(window.localStorage, VISITOR_STORAGE_KEY);
    const sessionId = getOrCreateStorageId(window.sessionStorage, SESSION_STORAGE_KEY);
    const deviceType = detectDeviceType();
    const referrer = extractReferrerHost();

    void supabase
      .rpc("record_site_visit", {
        p_visitor_id: visitorId,
        p_session_id: sessionId,
        p_path: pathname,
        p_locale: locale,
        p_device_type: deviceType,
        p_referrer: referrer,
      })
      .then(() => {
        // Silently recorded
      });
  }, [pathname, locale]);

  return null;
}
