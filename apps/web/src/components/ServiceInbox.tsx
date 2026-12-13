"use client";
import { booking, paymentLabel } from "@/lib/booking";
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
  fee_kgs: number | null;
  hold_until: string | null;
  payment_state: string;
  paid_cents: number | null;
  status: string;
  travel_services: { name: string } | null;
};
export function ServiceInbox({
  locale,
  history = false,
}: {
  locale: keyof typeof copy;
  history?: boolean;
}) {
  const [limit, extend] = useState(history ? 10 : 100);
  const [uid, setUid] = useState<string>();
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState(false);
  const [revision, refresh] = useState(0);
  const t = copy[locale];
  const b = booking[locale];
  const [alerts, setAlerts] = useState<
    { id: string; event: string; request_id: string }[]
  >([]);
  const [working, setWorking] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const statusLabel = (value: string) =>
    value === "cancelled"
      ? b[6]
      : value === "pending"
        ? t[1]
        : value === "accepted"
          ? t[2]
          : value === "declined"
            ? t[3]
            : b[paymentLabel[value] ?? 22];
  useEffect(() => {
    fetch("/api/services/payment")
      .then((r) => r.json())
      .then((x) => setEnabled(x.enabled === true))
      .catch(() => setEnabled(false));
  }, []);
  async function action(id: string, kind: "checkout" | "refund" | "cancel") {
    const db = getWebSupabaseClient() as SupabaseClient;
    if (working || (kind === "cancel" && !window.confirm(b[5]))) return;
    setWorking(true);
    setError(false);
    try {
      if (kind === "cancel") {
        const r = await db.rpc("cancel_service", { p_id: id });
        if (r.error) throw Error();
        if (rows.find((r) => r.id === id)?.payment_state !== "paid") return;
        kind = "refund";
      }
      const token = (await db.auth.getSession()).data.session?.access_token;
      const res = await fetch("/api/services/payment", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token,
        },
        body: JSON.stringify({ id, action: kind, locale }),
      });
      if (!res.ok) throw Error();
      const result = await res.json();
      if (
        result.url &&
        new URL(result.url).origin === "https://checkout.stripe.com" &&
        Number.isSafeInteger(result.cents) &&
        window.confirm(
          b[10] + " · " + (result.cents / 100).toFixed(2) + " USD?",
        )
      )
        window.location.assign(result.url);
    } catch {
      setError(true);
    } finally {
      setWorking(false);
      refresh((n) => n + 1);
    }
  }
  useEffect(() => {
    const db = getWebSupabaseClient();
    if (!db) return;
    const { data } = db.auth.onAuthStateChange((_, session) => {
      setUid(session?.user.id);
      setRows([]);
      setAlerts([]);
      refresh((v) => v + 1);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  useEffect(() => {
    if (!uid) return;
    const db = getWebSupabaseClient() as SupabaseClient;
    let active = true;
    const timer = setInterval(() => refresh((n) => n + 1), 30000);
    db.from("service_alerts")
      .select("id,event,request_id")
      .eq("recipient", uid)
      .eq("seen", false)
      .order("sent_at", { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (active) setAlerts(data ?? []);
      });
    const requests = db
      .from("service_requests")
      .select(
        "id,traveler,starts_at,contact,quantity,unit,total_kgs,fee_kgs,hold_until,payment_state,paid_cents,status,travel_services(name)",
      );
    if (history) requests.eq("traveler", uid);
    requests
      .order("created_at", { ascending: false })
      .limit(limit)
      .then(({ data, error }) => {
        if (active) {
          if (error) setError(true);
          setRows((data ?? []) as unknown as Row[]);
        }
      });
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [uid, revision, history, limit]);
  async function decide(id: string, status: string) {
    const db = getWebSupabaseClient() as SupabaseClient;
    setError(false);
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
      <button
        type="button"
        className="text-teal-300 p-2"
        onClick={() => {
          setError(false);
          refresh((n) => n + 1);
        }}
      >
        {b[21]}
      </button>
      {alerts.length > 0 && (
        <aside aria-live="polite" className="rounded-xl bg-slate-800 p-4">
          <h3>
            {b[16]} · {alerts.length}
          </h3>
          {alerts.map((a) => (
            <div key={a.id} className="flex justify-between gap-2">
              <a className="underline" href={"#req-" + a.request_id}>
                {a.request_id.slice(0, 8)} · {statusLabel(a.event)}
              </a>
              <button
                onClick={async () => {
                  const { error } = await (
                    getWebSupabaseClient() as SupabaseClient
                  )
                    .from("service_alerts")
                    .update({ seen: true })
                    .eq("id", a.id);
                  if (error) setError(true);
                  else refresh((n) => n + 1);
                }}
              >
                {b[17]}
              </button>
            </div>
          ))}
        </aside>
      )}
      {error && <p role="alert">{labels[locale][15]}</p>}
      {history && !rows.length && !error && <p>{labels[locale][16]}</p>}
      {rows.map((r) => (
        <article
          id={"req-" + r.id}
          key={r.id}
          className="mt-4 rounded-xl border border-teal-300/20 p-4"
        >
          <p className="font-bold">
            {r.travel_services?.name} · {statusLabel(r.status)}
          </p>
          <p>
            {new Date(r.starts_at).toLocaleString(locale, {
              timeZone: "Asia/Bishkek",
            })}{" "}
            (UTC+6) · {r.quantity} {labels[locale][r.unit === "hour" ? 7 : 8]} ·{" "}
            {r.total_kgs} KGS
          </p>
          <p className="break-all text-xs">{r.id}</p>
          {r.status === "pending" &&
            r.hold_until &&
            Date.parse(r.hold_until) > Date.now() && (
              <p>
                {b[7]} ·{" "}
                {new Date(r.hold_until).toLocaleString(locale, {
                  timeZone: "Asia/Bishkek",
                })}{" "}
                UTC+6
              </p>
            )}
          {r.status === "accepted" || r.payment_state !== "unpaid" ? (
            <p>
              {statusLabel(r.payment_state)}{" "}
              {r.paid_cents && (r.paid_cents / 100).toFixed(2) + " USD"}
            </p>
          ) : null}
          {r.traveler !== uid &&
            r.fee_kgs !== null &&
            r.status === "accepted" && (
              <p>
                {b[8]} {r.fee_kgs} KGS · {b[9]}{" "}
                {(r.total_kgs - r.fee_kgs).toFixed(2)} KGS
              </p>
            )}
          {r.traveler === uid &&
            enabled &&
            r.status === "accepted" &&
            r.payment_state === "unpaid" &&
            Date.parse(r.starts_at) > Date.now() && (
              <button
                disabled={working}
                className="p-3 text-teal-300"
                onClick={() => action(r.id, "checkout")}
              >
                {b[10]}
              </button>
            )}
          {["pending", "accepted"].includes(r.status) &&
            Date.parse(r.starts_at) > Date.now() && (
              <button
                disabled={working}
                className="p-3 text-rose-300"
                onClick={() => action(r.id, "cancel")}
              >
                {b[4]}
              </button>
            )}
          {["refund_due", "refunding"].includes(r.payment_state) && (
            <button
              disabled={working}
              className="p-3 text-teal-300"
              onClick={() => action(r.id, "refund")}
            >
              {b[15]}
            </button>
          )}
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
      {history && rows.length === limit && limit < 1000 && (
        <button
          className="p-3 text-teal-200"
          onClick={() => extend((n) => n + 10)}
        >
          +10
        </button>
      )}
    </section>
  );
}
