"use client";

import { Activity, CheckCircle2, RefreshCw, ShieldAlert, Sparkles, Wallet } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";

interface AiSettingsRow {
  id: string;
  ai_enabled: boolean;
  voice_enabled: boolean;
  vision_enabled: boolean;
  guest_ai_enabled: boolean;
  default_text_model: string;
  voice_model: string;
  default_voice: string;
  guest_daily_limit: number;
  user_daily_limit: number;
  max_voice_seconds: number;
  daily_spend_cap_usd: number;
  monthly_spend_cap_usd: number;
}

interface AiUsageEventRow {
  id: string;
  feature: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  audio_seconds: number;
  estimated_cost_usd: number;
  latency_ms: number;
  status: string;
  created_at: string;
}

export function AdminAiControlTab() {
  const [settings, setSettings] = useState<AiSettingsRow | null>(null);
  const [events, setEvents] = useState<AiUsageEventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const loadData = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [setRes, evRes] = await Promise.all([
        supabase.from("ai_settings" as never).select("*").eq("id", "default").maybeSingle(),
        supabase
          .from("ai_usage_events" as never)
          .select("*")
          .order("created_at", { ascending: false })
          .limit(200),
      ]);
      if (setRes.data) setSettings(setRes.data as unknown as AiSettingsRow);
      setEvents((evRes.data as unknown as AiUsageEventRow[]) ?? []);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function saveSettings(next: AiSettingsRow) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    setSaving(true);
    setSavedNotice(false);
    try {
      await supabase
        .from("ai_settings" as never)
        .update({
          ai_enabled: next.ai_enabled,
          voice_enabled: next.voice_enabled,
          vision_enabled: next.vision_enabled,
          guest_ai_enabled: next.guest_ai_enabled,
          guest_daily_limit: Number(next.guest_daily_limit),
          user_daily_limit: Number(next.user_daily_limit),
          max_voice_seconds: Number(next.max_voice_seconds),
          daily_spend_cap_usd: Number(next.daily_spend_cap_usd),
          monthly_spend_cap_usd: Number(next.monthly_spend_cap_usd),
          default_voice: next.default_voice,
          updated_at: new Date().toISOString(),
        } as never)
        .eq("id", "default");
      setSettings(next);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  }

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayEvents = events.filter((e) => e.created_at.startsWith(todayPrefix));
  const todaySpend = todayEvents.reduce((s, e) => s + Number(e.estimated_cost_usd || 0), 0);
  const totalSpend = events.reduce((s, e) => s + Number(e.estimated_cost_usd || 0), 0);
  const avgLatency =
    events.length > 0
      ? Math.round(events.reduce((s, e) => s + Number(e.latency_ms || 0), 0) / events.length)
      : 0;
  const errorCount = events.filter((e) => e.status === "error").length;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <Sparkles className="h-3.5 w-3.5 text-orange-300" /> AI Requests Today
          </div>
          <div className="mt-1 text-2xl font-black text-white">{todayEvents.length}</div>
        </div>
        <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
          <div className="flex items-center gap-1 text-xs text-emerald-200">
            <Wallet className="h-3.5 w-3.5" /> Est. Spend Today
          </div>
          <div className="mt-1 text-2xl font-black text-emerald-300">${todaySpend.toFixed(4)}</div>
          <div className="text-[10px] text-slate-400">
            Cap: ${settings ? Number(settings.daily_spend_cap_usd).toFixed(2) : "15.00"}/day
          </div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <Activity className="h-3.5 w-3.5 text-sky-300" /> Avg Latency
          </div>
          <div className="mt-1 text-2xl font-black text-sky-200">{avgLatency} ms</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
          <div className="flex items-center gap-1 text-xs text-slate-400">
            <ShieldAlert className="h-3.5 w-3.5 text-amber-300" /> Recent Errors / Est. Total
          </div>
          <div className="mt-1 text-lg font-black text-white">
            {errorCount} err · ${totalSpend.toFixed(4)}
          </div>
        </div>
      </div>

      {/* Emergency Kill-Switches & Spending Caps */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-black text-white">
            AI Emergency Switches &amp; Cost Controls
          </h2>
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} /> Refresh
          </button>
        </div>

        {!settings ? (
          <p className="mt-3 text-xs text-amber-200">
            Run migration <code>20261213000012_ai_intelligence_platform.sql</code> in Supabase SQL
            Editor to enable live admin AI controls and telemetry.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            <div className="grid gap-2.5 sm:grid-cols-4">
              {(
                [
                  { key: "ai_enabled", label: "Master AI Enabled" },
                  { key: "voice_enabled", label: "WebRTC Voice" },
                  { key: "vision_enabled", label: "Image Vision" },
                  { key: "guest_ai_enabled", label: "Guest AI Access" },
                ] as const
              ).map((toggle) => (
                <button
                  key={toggle.key}
                  type="button"
                  disabled={saving}
                  onClick={() =>
                    void saveSettings({ ...settings, [toggle.key]: !settings[toggle.key] })
                  }
                  className={`rounded-2xl border p-3 text-start text-xs font-extrabold transition ${
                    settings[toggle.key]
                      ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-200"
                      : "border-rose-400/40 bg-rose-500/15 text-rose-200"
                  }`}
                >
                  <div>{toggle.label}</div>
                  <div className="mt-1 text-[10px] uppercase">
                    {settings[toggle.key] ? "ACTIVE" : "DISABLED"}
                  </div>
                </button>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-4">
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Daily Spend Cap ($)
                </label>
                <input
                  type="number"
                  step="1"
                  value={settings.daily_spend_cap_usd}
                  onChange={(e) =>
                    setSettings({ ...settings, daily_spend_cap_usd: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Monthly Spend Cap ($)
                </label>
                <input
                  type="number"
                  step="10"
                  value={settings.monthly_spend_cap_usd}
                  onChange={(e) =>
                    setSettings({ ...settings, monthly_spend_cap_usd: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Guest Daily Limit
                </label>
                <input
                  type="number"
                  value={settings.guest_daily_limit}
                  onChange={(e) =>
                    setSettings({ ...settings, guest_daily_limit: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold text-slate-400">
                  Max Voice Sec
                </label>
                <input
                  type="number"
                  value={settings.max_voice_seconds}
                  onChange={(e) =>
                    setSettings({ ...settings, max_voice_seconds: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                />
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => void saveSettings(settings)}
                className="rounded-xl bg-brand-accent px-5 py-2.5 text-xs font-black text-white hover:bg-brand-accent-dark disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save AI Governance Settings"}
              </button>
              {savedNotice && (
                <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" /> Saved
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Recent Telemetry Events */}
      <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
        <h3 className="text-sm font-black text-white">Recent AI Usage Telemetry ({events.length})</h3>
        <div className="mt-3 space-y-2">
          {events.slice(0, 15).map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#0a1526] px-3.5 py-2 text-xs"
            >
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-200">
                  {ev.feature}
                </span>
                <span className="font-mono text-slate-300">{ev.model}</span>
                <span className="text-slate-400">
                  {ev.input_tokens}in / {ev.output_tokens}out
                  {ev.audio_seconds > 0 ? ` · ${ev.audio_seconds}s audio` : ""}
                </span>
              </div>
              <div className="flex items-center gap-3 text-slate-300">
                <span>{ev.latency_ms}ms</span>
                <span className="font-bold text-emerald-300">
                  ${Number(ev.estimated_cost_usd).toFixed(5)}
                </span>
                <span className="text-[10px] uppercase text-slate-400">{ev.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
