"use client";
import { booking } from "@/lib/booking";
import { BookingCalendar } from "./BookingCalendar";
import { useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { labels, type Kind, type Listing } from "@/lib/services";

const empty = {
  en: ["No listings have been published yet.", "List your service"],
  tr: ["Henüz yayımlanmış ilan yok.", "İşletme olarak ilan ekle"],
  ru: ["Объявлений пока нет.", "Предложить услугу"],
  ky: ["Азырынча жарыя жок.", "Кызмат кошуу"],
  ar: ["لا توجد إعلانات منشورة بعد.", "أضف خدمتك"],
  ko: ["아직 게시된 항목이 없습니다.", "서비스 등록"],
};
const field =
  "block w-full min-w-0 rounded-xl bg-slate-900 p-3 text-white ring-1 ring-slate-600";
function Offer({
  locale,
  item,
  t,
  demo,
}: {
  locale: keyof typeof labels;
  item: Listing;
  t: string[];
  demo: boolean;
}) {
  const [start, setStart] = useState("");
  const [unit, setUnit] = useState("day");
  const [qty, setQty] = useState(1);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [reference, setReference] = useState("");
  const total = qty * (unit === "day" ? item.daily_kgs : item.hourly_kgs!);
  return (
    <article className="min-w-0 rounded-3xl border border-white/15 bg-slate-800/60 p-6">
      <p className="text-teal-300">{item.city}</p>
      <h2 className="my-2 text-2xl font-bold">{item.name}</h2>
      <p>{item.languages.join(" · ") || t[6] + " · " + item.seats}</p>
      <p className="my-3 font-semibold">
        {item.daily_kgs} KGS / {t[8]}{" "}
        {item.hourly_kgs && (
          <>
            {" "}
            · {item.hourly_kgs} KGS / {t[7]}
          </>
        )}
      </p>
      <details>
        <summary className="cursor-pointer text-teal-300">{t[17]}</summary>
        <p className="my-4 whitespace-pre-line">{item.description}</p>
        {!demo && (
          <BookingCalendar
            id={item.id}
            locale={locale}
            qty={qty}
            unit={unit}
            onPick={setStart}
          />
        )}
        <form
          className="grid min-w-0 gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (demo || busy || reference) return;
            const values = new FormData(e.currentTarget);
            setBusy(true);
            setMessage("");
            try {
              const token = (await getWebSupabaseClient()?.auth.getSession())
                ?.data.session?.access_token;
              if (!token) {
                setMessage(t[13]!);
                return;
              }
              const res = await fetch("/api/services/request", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: "Bearer " + token,
                },
                body: JSON.stringify({
                  service: item.id,
                  unit,
                  qty,
                  expected: total,
                  start: values.get("start") + ":00+06:00",
                  contact: values.get("contact"),
                }),
              });
              if (res.status === 409) {
                setMessage(booking[locale][20]!);
                return;
              }
              if (!res.ok) throw Error();
              setReference((await res.json()).reference);
              setMessage(t[14] + " · " + booking[locale][18]);
            } catch {
              setMessage(t[15]!);
            } finally {
              setBusy(false);
            }
          }}
        >
          <fieldset
            disabled={busy || !!reference}
            className="grid min-w-0 gap-3"
          >
            <label>
              {t[18]}
              <select
                className={field}
                value={unit}
                onChange={(e) => {
                  setUnit(e.target.value);
                  setQty(1);
                }}
              >
                <option value="day">{t[8]}</option>
                {item.hourly_kgs && <option value="hour">{t[7]}</option>}
              </select>
            </label>
            <label>
              {unit === "hour" ? t[7] : t[8]}
              <input
                className={field}
                type="number"
                min={1}
                max={unit === "hour" ? 12 : 30}
                required
                value={qty || ""}
                onChange={(e) => setQty(Number(e.target.value))}
              />
            </label>
            <output className="text-xl font-bold text-teal-300">
              {total} KGS
            </output>
            {!demo && (
              <>
                <label>
                  {t[9]}
                  <input
                    className={field}
                    required
                    name="start"
                    type="datetime-local"
                    value={start}
                    onChange={(e) => setStart(e.target.value)}
                  />
                </label>
                <label>
                  {t[10]}
                  <input
                    className={field}
                    name="contact"
                    type="tel"
                    minLength={6}
                    maxLength={24}
                    required
                  />
                </label>
                <button className="rounded-xl bg-teal-300 p-3 font-bold text-slate-950">
                  {t[11]}
                </button>
              </>
            )}
          </fieldset>
          <p role="status" className="break-all">
            {message} {reference}{" "}
            {reference && (
              <a className="underline" href={`/${locale}/transport`}>
                {t[0]}
              </a>
            )}
          </p>
        </form>
      </details>
    </article>
  );
}

export function Services({
  kind,
  locale,
}: {
  kind: Kind;
  locale: keyof typeof labels;
}) {
  const t = labels[locale];
  const [catalog, setCatalog] = useState<{ items: Listing[]; demo: boolean }>();
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  useEffect(() => {
    const abort = new AbortController();
    fetch("/api/services?kind=" + kind, { signal: abort.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then(setCatalog)
      .catch(() => {
        if (!abort.signal.aborted) setError(true);
      });
    return () => abort.abort();
  }, [kind]);
  if (error) return <p role="alert">{t[15]}</p>;
  if (!catalog) return <p role="status">…</p>;
  if (!catalog.items.length)
    return (
      <div className="rounded-2xl border border-white/15 p-6 text-center">
        <p>{empty[locale][0]}</p>
        <a
          className="mt-3 inline-block text-teal-300 underline"
          href={`/${locale}/company`}
        >
          {empty[locale][1]}
        </a>
      </div>
    );
  const matches = catalog.items.filter((i) =>
    [i.name, i.city, i.description, ...i.languages, i.seats]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase()),
  );
  return (
    <>
      {catalog.demo && <p className="mb-4 text-amber-300">{t[12]}</p>}
      <input
        type="search"
        aria-label={t[5]}
        placeholder={t[5]}
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className={field}
      />
      <div className="mt-5 grid items-start gap-4 md:grid-cols-2">
        {!matches.length && <p>{t[16]}</p>}
        {matches.map((item) => (
          <Offer
            locale={locale}
            key={item.id}
            item={item}
            demo={catalog.demo}
            t={t}
          />
        ))}
      </div>
    </>
  );
}
