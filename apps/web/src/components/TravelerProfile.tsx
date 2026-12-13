"use client";
import { useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getWebSupabaseClient } from "@/lib/supabase";
import { labels } from "@/lib/services";
import { ServiceInbox } from "./ServiceInbox";
const copy = {
  en: [
    "My profile",
    "Full name",
    "Currency",
    "Save",
    "Saved",
    "Booking history",
    "Connect Telegram",
    "Disconnect",
    "Open bot within 10 min",
    "Telegram notifications are off",
  ],
  tr: [
    "Profilim",
    "Ad soyad",
    "Para birimi",
    "Kaydet",
    "Kaydedildi",
    "Rezervasyon geçmişi",
    "Telegram’ı bağla",
    "Bağlantıyı kes",
    "Botu 10 dakika içinde aç",
    "Telegram bildirimleri kapalı",
  ],
  ru: [
    "Мой профиль",
    "Имя",
    "Валюта",
    "Сохранить",
    "Сохранено",
    "История брони",
    "Подключить Telegram",
    "Отключить",
    "Откройте бота за 10 минут",
    "Уведомления отключены",
  ],
  ky: [
    "Профилим",
    "Аты-жөнү",
    "Валюта",
    "Сактоо",
    "Сакталды",
    "Брондор",
    "Telegram кошуу",
    "Ажыратуу",
    "Ботту 10 мүнөттө ачыңыз",
    "Билдирмелер өчүк",
  ],
  ar: [
    "ملفي",
    "الاسم",
    "العملة",
    "حفظ",
    "تم الحفظ",
    "الحجوزات",
    "ربط Telegram",
    "قطع الاتصال",
    "افتح البوت خلال 10 دقائق",
    "الإشعارات متوقفة",
  ],
  ko: [
    "프로필",
    "이름",
    "통화",
    "저장",
    "저장됨",
    "예약 기록",
    "Telegram 연결",
    "연결 해제",
    "10분 내에 봇 열기",
    "알림 꺼짐",
  ],
};
export function TravelerProfile({
  uid,
  locale,
  bot,
}: {
  uid: string;
  locale: keyof typeof copy;
  bot: string;
}) {
  const t = copy[locale],
    error = labels[locale][15]!;
  const [profile, setProfile] = useState<{
    full_name: string;
    preferred_currency: string;
  } | null>(null);
  const [msg, say] = useState(""),
    [state, setState] = useState(""),
    [link, setLink] = useState("");
  const db = getWebSupabaseClient() as SupabaseClient | null;
  useEffect(() => {
    if (!db) return;
    let active = true;
    db.from("profiles")
      .select("full_name,preferred_currency")
      .eq("id", uid)
      .single()
      .then(({ data }) => {
        if (active) {
          if (data) setProfile(data);
          else say(error);
        }
      });
    const read = () =>
      db.rpc("booking_channel", { p_action: "status" }).then(({ data }) => {
        if (active) {
          setState(data);
          if (data === "on") setLink("");
        }
      });
    void read();
    const tick = setInterval(() => {
      if (link) void read();
    }, 10000);
    return () => {
      active = false;
      clearInterval(tick);
    };
  }, [db, uid, error, link]);
  if (!db) return null;
  async function channel(action: string) {
    const { data, error: err } = await db!.rpc("booking_channel", {
      p_action: action,
    });
    if (err) {
      say(error);
      return;
    }
    if (action === "link")
      setLink("https://t.me/" + bot + "?start=booking_" + data);
    else {
      setState("off");
      setLink("");
    }
  }
  return (
    <section className="my-5 rounded-3xl border border-white/15 bg-slate-900/70 p-5">
      <h2 className="font-bold text-xl">{t[0]}</h2>
      {profile && (
        <form
          className="my-4 flex flex-wrap items-end gap-3"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            const { error: err } = await db
              .from("profiles")
              .update({
                full_name: String(f.get("full_name")).trim(),
                preferred_currency: f.get("currency"),
              })
              .eq("id", uid)
              .select("id")
              .single();
            say(err ? error : t[4]!);
          }}
        >
          <label>
            {t[1]}
            <input
              required
              name="full_name"
              maxLength={100}
              defaultValue={profile.full_name ?? ""}
              className="block w-full rounded-xl bg-slate-800 p-3"
            />
          </label>
          <label>
            {t[2]}
            <select
              name="currency"
              defaultValue={profile.preferred_currency}
              className="block rounded-xl bg-slate-800 p-3"
            >
              {["USD", "KGS", "EUR"].map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </label>
          <button className="rounded-xl bg-teal-300 p-3 font-bold text-slate-950">
            {t[3]}
          </button>
        </form>
      )}
      <p role="status">{msg}</p>
      {state === "on" || link ? (
        <button className="text-rose-300" onClick={() => channel("disable")}>
          Telegram · {t[7]}
        </button>
      ) : bot && state === "off" ? (
        <button className="text-teal-300" onClick={() => channel("link")}>
          {t[6]}
        </button>
      ) : (
        <span className="text-sm text-slate-400">{t[9]}</span>
      )}
      {link && (
        <a
          className="ms-3 underline"
          href={link}
          target="_blank"
          rel="noreferrer"
        >
          {t[8]}
        </a>
      )}
      <details className="mt-5">
        <summary className="cursor-pointer font-bold">
          {t[5]} · {labels[locale][2]} / {labels[locale][1]}
        </summary>
        <ServiceInbox locale={locale} history />
      </details>
    </section>
  );
}
