"use client";
import { BookingCalendar } from "./BookingCalendar";
import { ServiceInbox } from "./ServiceInbox";
import { useState, useEffect } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWebSupabaseClient } from "@/lib/supabase";
import { labels, type Listing, type Kind } from "@/lib/services";

const copy = {
  en: [
    "Submit a listing",
    "Name",
    "City",
    "Description and terms",
    "Languages (comma-separated)",
    "Send for review",
    "Under review",
    "Published",
    "Listing already exists",
    "No listings yet",
  ],
  tr: [
    "İlan ekle",
    "Ad",
    "Şehir",
    "Açıklama ve koşullar",
    "Diller (virgülle ayırın)",
    "İncelemeye gönder",
    "İncelemede",
    "Yayında",
    "Bu ilan zaten var",
    "Henüz ilan yok",
  ],
  ru: [
    "Добавить объявление",
    "Название",
    "Город",
    "Описание и условия",
    "Языки через запятую",
    "Отправить на проверку",
    "На проверке",
    "Опубликовано",
    "Уже существует",
    "Пока нет объявлений",
  ],
  ky: [
    "Жарыя кошуу",
    "Аты",
    "Шаар",
    "Сүрөттөмө жана шарттар",
    "Тилдерди үтүр менен бөлүңүз",
    "Текшерүүгө жөнөтүү",
    "Текшерилүүдө",
    "Жарыяланды",
    "Жарыя бар",
    "Жарыя жок",
  ],
  ar: [
    "إضافة إعلان",
    "الاسم",
    "المدينة",
    "الوصف والشروط",
    "اللغات مفصولة بفاصلة",
    "إرسال للمراجعة",
    "قيد المراجعة",
    "منشور",
    "الإعلان موجود",
    "لا توجد إعلانات بعد",
  ],
  ko: [
    "등록하기",
    "이름",
    "도시",
    "설명 및 조건",
    "언어 (쉼표로 구분)",
    "검토 요청",
    "검토 중",
    "게시됨",
    "이미 등록됨",
    "아직 등록된 항목이 없습니다",
  ],
};
type Entry = Listing & { published: boolean; company: string };
const field =
  "block w-full min-w-0 rounded-xl bg-slate-950 p-3 text-white ring-1 ring-slate-600";
const action =
  "rounded-xl bg-teal-300 px-4 py-3 font-bold text-slate-950 disabled:opacity-50";

export function ServiceWorkspace({
  locale,
  admin = false,
}: {
  locale: keyof typeof labels;
  admin?: boolean;
}) {
  const t = labels[locale],
    c = copy[locale];
  const [kind, setKind] = useState<Kind>("guides");
  const [rows, setRows] = useState<Entry[]>();
  const [message, say] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, refresh] = useState(0);
  const db = getWebSupabaseClient() as SupabaseClient | null;
  useEffect(() => {
    if (!db) return;
    let active = true;
    db.rpc("service_workspace").then(({ data, error }) => {
      if (!active) return;
      if (error) say(t[15]!);
      else setRows(data);
    });
    return () => {
      active = false;
    };
  }, [db, revision, t]);
  if (!db) return null;
  async function decide(item: Entry) {
    if (!db || busy) return;
    setBusy(true);
    say("");
    try {
      const { error } = await db.rpc("set_service_visibility", {
        p_id: item.id,
        p_publish: !item.published,
      });
      if (error) say(t[15]!);
      else refresh((n) => n + 1);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="space-y-4 rounded-2xl border border-teal-300/20 bg-slate-900 p-5 text-slate-100">
      {!admin && <ServiceInbox locale={locale} />}
      <h2 className="text-xl font-bold">
        {t[2]} · {t[1]}
      </h2>
      {!admin && (
        <details>
          <summary className="cursor-pointer text-teal-300">{c[0]}</summary>
          <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (busy || !db) return;
              const form = e.currentTarget;
              const f = new FormData(form);
              const get = (k: string) => String(f.get(k) ?? "").trim();
              setBusy(true);
              say("");
              try {
                const { error } = await db.rpc("submit_service", {
                  p_kind: kind,
                  p_name: get("name"),
                  p_city: get("city"),
                  p_description: get("description"),
                  p_daily: Number(get("daily")),
                  p_hourly:
                    kind === "guides" && get("hourly")
                      ? Number(get("hourly"))
                      : null,
                  p_seats: kind === "car-rental" ? Number(get("seats")) : null,
                  p_languages:
                    kind === "guides"
                      ? get("languages")
                          .split(/[,،，]/)
                          .map((s) => s.trim())
                          .filter(Boolean)
                      : [],
                });
                if (error) say(error.code === "23505" ? c[8]! : t[15]!);
                else {
                  form.reset();
                  setKind("guides");
                  say(c[6]!);
                  refresh((n) => n + 1);
                }
              } finally {
                setBusy(false);
              }
            }}
          >
            <select
              disabled={busy}
              aria-label={c[0]}
              className={field}
              value={kind}
              onChange={(e) => setKind(e.target.value as Kind)}
            >
              <option value="guides">{t[2]}</option>
              <option value="car-rental">{t[1]}</option>
            </select>
            <label>
              {c[1]}
              <input
                required
                className={field}
                name="name"
                minLength={2}
                maxLength={100}
              />
            </label>
            <label>
              {c[2]}
              <input
                required
                className={field}
                name="city"
                minLength={2}
                maxLength={80}
              />
            </label>
            <label>
              {t[8]} · KGS
              <input
                required
                className={field}
                name="daily"
                type="number"
                min={1}
                max={1000000}
              />
            </label>
            {kind === "guides" ? (
              <>
                <label>
                  {c[4]}
                  <input
                    required
                    className={field}
                    name="languages"
                    maxLength={490}
                  />
                </label>
                <label>
                  {t[7]} · KGS
                  <input
                    className={field}
                    name="hourly"
                    type="number"
                    min={1}
                    max={1000000}
                  />
                </label>
              </>
            ) : (
              <label>
                {t[6]}
                <input
                  required
                  className={field}
                  name="seats"
                  type="number"
                  min={1}
                  max={20}
                />
              </label>
            )}
            <label className="sm:col-span-2">
              {c[3]}
              <textarea
                required
                name="description"
                className={field}
                minLength={10}
                maxLength={1200}
              />
            </label>
            <button disabled={busy || !rows} className={action}>
              {c[5]}
            </button>
          </form>
        </details>
      )}
      <p role="status">{message}</p>
      {rows?.length === 0 && <p>{c[9]}</p>}
      {rows?.map((item) => (
        <article
          className="space-y-2 break-words border-t border-white/15 pt-3"
          key={item.id}
        >
          <h3 className="font-bold">
            {item.name} · {item.city} · {item.published ? c[7] : c[6]}
          </h3>
          <p>
            {item.company} · {item.kind === "guides" ? t[2] : t[1]} ·{" "}
            {item.languages.join(", ") || t[6] + " " + item.seats}
          </p>
          <p>
            {item.daily_kgs} KGS / {t[8]}{" "}
            {item.hourly_kgs && (
              <>
                {" "}
                · {item.hourly_kgs} KGS / {t[7]}
              </>
            )}
          </p>
          <p className="whitespace-pre-line">{item.description}</p>
          {!admin && item.published && (
            <BookingCalendar manage id={item.id} locale={locale} />
          )}
          {admin && (
            <button
              type="button"
              className={action}
              disabled={busy}
              onClick={() => decide(item)}
            >
              {item.published ? "Unpublish" : "Publish"}
            </button>
          )}
        </article>
      ))}
    </section>
  );
}
