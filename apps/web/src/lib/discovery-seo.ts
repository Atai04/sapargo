import { SUPPORTED_LOCALES, isValidLocale } from "@sapargo/i18n";
import type { Metadata } from "next";
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://sapargo-kg.vercel.app"
).replace(/\/+$/, "");
const copy = {
  en: [
    "Explore Kyrgyzstan",
    "Kyrgyzstan tours and stays",
    "Plan mountain routes, find offline maps and explore destinations across Kyrgyzstan.",
    "Compare listings by destination, departure date, group size and price.",
  ],
  tr: [
    "Kırgızistan’ı keşfet",
    "Kırgızistan turları ve konaklama",
    "Dağ rotalarını planla, çevrimdışı haritaları ve Kırgızistan’ın göllerini keşfet.",
    "İlanları rota, hareket tarihi, kişi sayısı ve fiyata göre karşılaştır.",
  ],
  ru: [
    "Откройте Кыргызстан",
    "Туры и жильё в Кыргызстане",
    "Планируйте горные маршруты, изучайте озёра Кыргызстана и скачивайте офлайн-карты.",
    "Сравнивайте предложения по направлению, дате выезда, числу гостей и цене.",
  ],
  ky: [
    "Кыргызстанды ачыңыз",
    "Кыргызстандагы турлар жана турак жай",
    "Тоолуу багыттарды пландап, офлайн карталарды жана Кыргызстандын көлдөрүн изилдеңиз.",
    "Сунуштарды багыт, күн, адам саны жана баа боюнча салыштырыңыз.",
  ],
  ar: [
    "اكتشف قيرغيزستان",
    "الجولات والإقامة في قيرغيزستان",
    "خطط لمسارات الجبال واستكشف البحيرات والخرائط دون اتصال بالإنترنت.",
    "قارن العروض حسب الوجهة وتاريخ المغادرة وعدد المسافرين والسعر.",
  ],
  ko: [
    "키르기스스탄 탐험",
    "키르기스스탄 투어와 숙소",
    "산악 여행을 계획하고 오프라인 지도와 키르기스스탄의 호수를 살펴보세요.",
    "여행지, 출발일, 인원 및 가격별로 상품을 비교하세요.",
  ],
};
export function discoveryMetadata(tours: boolean) {
  return async ({
    params,
  }: {
    params: Promise<{ locale: string }>;
  }): Promise<Metadata> => {
    const { locale } = await params;
    if (!isValidLocale(locale)) return {};
    const url = (lang: string) =>
      siteUrl + "/" + lang + (tours ? "/tours" : "");
    const title = copy[locale][Number(tours)],
      description = copy[locale][2 + Number(tours)];
    return {
      title,
      description,
      alternates: {
        canonical: url(locale),
        languages: {
          ...Object.fromEntries(SUPPORTED_LOCALES.map((l) => [l, url(l)])),
          "x-default": url("en"),
        },
      },
      openGraph: {
        title,
        description,
        url: url(locale),
        siteName: "SaparGo",
        type: "website",
        images: [siteUrl + "/images/preview/ala-archa-hero.webp"],
      },
    };
  };
}
