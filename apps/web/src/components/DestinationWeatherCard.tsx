import type { SupportedLocale } from "@sapargo/i18n";
import { Cloud, CloudRain, CloudSnow, Sun, Thermometer, Wind } from "lucide-react";

interface OpenMeteoResponse {
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    wind_speed_10m?: number;
    precipitation?: number;
    weather_code?: number;
  };
}

function getWeatherIcon(code: number | undefined) {
  if (code === undefined) return Cloud;
  if (code === 0 || code === 1) return Sun;
  if (code >= 71 && code <= 77) return CloudSnow;
  if (code >= 51 && code <= 99) return CloudRain;
  return Cloud;
}

const WEATHER_COPY: Record<
  SupportedLocale,
  { title: string; feelsLike: string; wind: string; source: string; unavailable: string }
> = {
  en: {
    title: "Live Mountain Weather",
    feelsLike: "Feels like",
    wind: "Wind",
    source: "Source: Open-Meteo",
    unavailable: "Live weather temporarily unavailable — check before departure.",
  },
  tr: {
    title: "Canlı Bölge Hava Durumu",
    feelsLike: "Hissedilen",
    wind: "Rüzgar",
    source: "Kaynak: Open-Meteo",
    unavailable: "Canlı hava durumu şu an alınamıyor — yola çıkmadan kontrol edin.",
  },
  ru: {
    title: "Погода на маршруте",
    feelsLike: "Ощущается",
    wind: "Ветер",
    source: "Источник: Open-Meteo",
    unavailable: "Данные о погоде временно недоступны.",
  },
  ky: {
    title: "Жандуу аба ырайы",
    feelsLike: "Сезилет",
    wind: "Шамал",
    source: "Булак: Open-Meteo",
    unavailable: "Аба ырайы убактылуу жеткиликтүү эмес.",
  },
  ar: {
    title: "الطقس المباشر في الوجهة",
    feelsLike: "الإحساس",
    wind: "الرياح",
    source: "المصدر: Open-Meteo",
    unavailable: "بيانات الطقس غير متاحة مؤقتاً.",
  },
  ko: {
    title: "실시간 현지 날씨",
    feelsLike: "체감",
    wind: "바람",
    source: "출처: Open-Meteo",
    unavailable: "실시간 날씨를 일시적으로 불러올 수 없습니다.",
  },
};

export async function DestinationWeatherCard({
  latitude,
  longitude,
  elevationMeters,
  locale,
}: {
  latitude: number;
  longitude: number;
  elevationMeters: number;
  locale: SupportedLocale;
}) {
  const c = WEATHER_COPY[locale] ?? WEATHER_COPY.en;
  let weather: OpenMeteoResponse["current"] | null = null;

  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(4)}&longitude=${longitude.toFixed(4)}&current=temperature_2m,apparent_temperature,wind_speed_10m,precipitation,weather_code&timezone=Asia%2FBishkek`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (res.ok) {
      const json = (await res.json()) as OpenMeteoResponse;
      weather = json.current ?? null;
    }
  } catch {
    weather = null;
  }

  if (!weather || weather.temperature_2m === undefined) {
    return (
      <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-slate-400">
        {c.unavailable}
      </div>
    );
  }

  const Icon = getWeatherIcon(weather.weather_code);
  const updatedTime = weather.time ? weather.time.replace("T", " ") : "";

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sky-400/20 bg-sky-500/10 px-4 py-3">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 text-sky-200">
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <div className="text-xs font-extrabold text-sky-200">
            {c.title} · {elevationMeters.toLocaleString("en-US")} m
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-slate-200">
            <span className="inline-flex items-center gap-1 font-black text-white">
              <Thermometer className="h-3.5 w-3.5 text-orange-300" />
              {Math.round(weather.temperature_2m)}°C
            </span>
            {weather.apparent_temperature !== undefined && (
              <span className="text-slate-300">
                {c.feelsLike} {Math.round(weather.apparent_temperature)}°C
              </span>
            )}
            {weather.wind_speed_10m !== undefined && (
              <span className="inline-flex items-center gap-1 text-slate-300">
                <Wind className="h-3.5 w-3.5 text-teal-300" />
                {Math.round(weather.wind_speed_10m)} km/h
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="text-[10px] text-slate-400">
        {c.source}
        {updatedTime ? ` · ${updatedTime} (KG)` : ""}
      </div>
    </div>
  );
}
