"use client";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWebSupabaseClient } from "@/lib/supabase";
import { labels } from "@/lib/services";

const copy = {
  en: ["Requests", "Pending", "Accepted", "Declined", "Accept", "Decline"],
  tr: ["Talepler", "Bekliyor", "Onaylandı", "Reddedildi", "Onayla", "Reddet"],
  ru: ["Заявки", "Ожидает", "Принято", "Отклонено", "Принять", "Отклонить"],
  ky: [
    "Өтүнмөлөр",
    "Күтүүдө",
    "Кабыл алынды",
    "Четке кагылды",
    "Кабыл алуу",
    "Баш тартуу",
  ],
  ar: ["الطلبات", "قيد الانتظار", "مقبول", "مرفوض", "قبول", "رفض"],
  ko: ["요청", "대기 중", "승인됨", "거절됨", "승인", "거절"],
};
type Row = {
  id: string;
  traveler: string;
  starts_at: string;
  contact: string;
  quantity: number;
  unit: string;
  total_kgs: number;
  status: string;
  travel_services: { name: string } | null;
};
export function ServiceInbox({ locale }: { locale: keyof typeof copy }) {
  const [uid, setUid] = useState<string>();
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState(false);
  const [revision, refresh] = useState(0);
  const t = copy[locale];
  useEffect(() => {
    const db = getWebSupabaseClient();
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) => {
      setUid(session?.user.id);
      setRows([]);
      refresh((v) => v + 1);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!uid) return;
    const db = getWebSupabaseClient() as SupabaseClient;
    let active = true;
    db.from("service_requests")
      .select(
        "id,traveler,starts_at,contact,quantity,unit,total_kgs,status,travel_services(name)",
      )
      .order("created_at", { ascending: false })
      .limit(100)
      .then(({ data, error }) => {
        if (active) {
          setError(Boolean(error));
          setRows((data ?? []) as unknown as Row[]);
        }
      });
    return () => {
      active = false;
    };
  }, [uid, revision]);
  async function decide(id: string, status: string) {
    const db = getWebSupabaseClient() as SupabaseClient;
    const { error } = await db
      .from("service_requests")
      .update({ status })
      .eq("id", id)
      .eq("status", "pending")
      .select("id")
      .single();
    if (error) setError(true);
    else refresh((v) => v + 1);
  }
  if (!uid) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">{t[0]}</h2>
      {error && <p role="alert">{labels[locale][15]}</p>}
      {rows.map((r) => (
        <article
          key={r.id}
          className="mt-4 rounded-xl border border-teal-300/20 p-4"
        >
          <p className="font-bold">
            {r.travel_services?.name} ·{" "}
            {t[r.status === "pending" ? 1 : r.status === "accepted" ? 2 : 3]}
          </p>
          <p>
            {new Date(r.starts_at).toLocaleString(locale, {
              timeZone: "Asia/Bishkek",
            })}{" "}
            (UTC+6) · {r.quantity} {labels[locale][r.unit === "hour" ? 7 : 8]} ·{" "}
            {r.total_kgs} KGS
          </p>
          <p className="break-all text-xs">{r.id}</p>
          {r.traveler !== uid && (
            <>
              <p>{r.contact}</p>
              {r.status === "pending" && (
                <div className="flex gap-4">
                  <button
                    className="p-2 text-teal-300"
                    onClick={() => decide(r.id, "accepted")}
                  >
                    {t[4]}
                  </button>
                  <button
                    className="p-2 text-rose-300"
                    onClick={() => decide(r.id, "declined")}
                  >
                    {t[5]}
                  </button>
                </div>
              )}
            </>
          )}
        </article>
      ))}
    </section>
  );
}
