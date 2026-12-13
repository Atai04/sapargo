"use client";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWebSupabaseClient } from "@/lib/supabase";
import { booking, bishkek } from "@/lib/booking";
import { labels } from "@/lib/services";

export function BookingCalendar({
  id,
  locale,
  manage = false,
  unit = "hour",
  qty = 1,
  onPick,
}: {
  id: string;
  locale: keyof typeof booking;
  manage?: boolean;
  unit?: string;
  qty?: number;
  onPick?: (value: string) => void;
}) {
  const [open, setOpen] = useState(false),
    [day, setDay] = useState(""),
    [time, setTime] = useState("09:00");
  const [ranges, setRanges] = useState<{ begins: string; ends: string }[]>([]),
    [blocks, setBlocks] = useState<string[]>([]);
  const [loading, wait] = useState(true),
    [error, fail] = useState(false),
    [rev, reload] = useState(0);
  const t = booking[locale];
  const db = getWebSupabaseClient() as SupabaseClient | null;
  const start = Date.parse(day + "T00:00:00+06:00"),
    duration = qty * (unit === "day" ? 24 : 1) * 3600000;
  useEffect(() => {
    if (!open || !day || !db) return;
    let live = true;
    wait(true);
    fail(false);
    const end = start + 40 * 86400000;
    Promise.all([
      db.rpc("service_busy", {
        p_id: id,
        p_from: new Date(start).toISOString(),
        p_to: new Date(end).toISOString(),
      }),
      manage
        ? db
            .from("service_blocks")
            .select("day")
            .eq("service_id", id)
            .gte("day", day)
            .lte("day", bishkek(end).slice(0, 10))
        : Promise.resolve({ data: [], error: null }),
    ]).then(([r, b]) => {
      if (!live) return;
      fail(!!(r.error || b.error));
      setRanges(r.data ?? []);
      setBlocks((b.data ?? []).map((x) => x.day));
      wait(false);
    });
    const timer = setInterval(() => reload((x) => x + 1), 60000);
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [open, day, db, id, manage, rev, start]);
  if (!db) return null;
  async function block(date: string, blocked: boolean) {
    if (!db) return;
    wait(true);
    const r = await db.rpc("block_service_day", {
      p_id: id,
      p_day: date,
      p_block: !blocked,
    });
    if (r.error) {
      fail(true);
      wait(false);
    } else reload((n) => n + 1);
  }
  return (
    <details
      className="my-3 rounded-xl border border-white/20 p-3"
      onToggle={(e) => {
        setOpen(e.currentTarget.open);
        if (!day) setDay(bishkek(Date.now()).slice(0, 10));
      }}
    >
      <summary className="cursor-pointer text-teal-200">{t[0]} · UTC+6</summary>
      {open && (
        <>
          <div className="my-3 flex flex-wrap gap-2">
            <input
              className="min-w-0 rounded bg-slate-800 p-2"
              aria-label={t[0]}
              type="date"
              min={bishkek(Date.now()).slice(0, 10)}
              value={day}
              onChange={(e) => {
                if (e.target.value) {
                  wait(true);
                  setDay(e.target.value);
                }
              }}
            />
            {!manage && (
              <input
                className="rounded bg-slate-800 p-2"
                type="time"
                aria-label={labels[locale][9]}
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            )}
            <button type="button" onClick={() => reload((n) => n + 1)}>
              {t[21]}
            </button>
          </div>
          {error ? (
            <p role="alert">{labels[locale][15]}</p>
          ) : loading ? (
            "…"
          ) : (
            Array.from({ length: 7 }, (_, i) => {
              const a = start + i * 86400000,
                date = bishkek(a).slice(0, 10),
                blocked = blocks.includes(date);
              const from = manage
                  ? a
                  : Date.parse(date + "T" + time + ":00+06:00"),
                until = from + (manage ? 86400000 : duration);
              const occupied =
                !Number.isFinite(from) ||
                (!manage && from <= Date.now()) ||
                ranges.some(
                  (r) =>
                    Date.parse(r.begins) < until && Date.parse(r.ends) > from,
                );
              return (
                <button
                  key={date}
                  type="button"
                  disabled={occupied && !blocked}
                  onClick={() =>
                    manage
                      ? void block(date, blocked)
                      : onPick?.(date + "T" + time)
                  }
                  className="my-1 flex w-full justify-between gap-2 rounded-lg bg-teal-900/50 p-2 text-sm disabled:bg-slate-800 disabled:text-slate-300"
                >
                  <span>{date}</span>
                  <span>
                    {blocked ? t[3] : occupied ? t[1] : manage ? t[2] : t[19]}
                  </span>
                </button>
              );
            })
          )}
        </>
      )}
    </details>
  );
}
