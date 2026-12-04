import type { LocalizedText } from "./schemas.ts";

/**
 * Kyrgyzstan Tourist eSIM & Local SIM Guide (PLAN.md Phase 2 Module H)
 * Provides affiliate-ready instant eSIM cards before landing at Manas Airport (FRU)
 * plus honest local carrier comparison (O!, Mega, Beeline) for rural/mountain routes.
 */

export interface EsimPlanItem {
  id: string;
  provider: string;
  badgeI18n: LocalizedText;
  dataLabel: string;
  validityDays: number;
  priceUsd: number;
  affiliateUrl: string;
  highlightsI18n: LocalizedText;
}

export interface LocalSimCarrier {
  id: string;
  name: string;
  fairPriceKgs: string;
  dataIncluded: string;
  ruralCoverageScore: number; // 1..5
  bestRegionsI18n: LocalizedText;
  tipI18n: LocalizedText;
}

export const ESIM_PLANS: readonly EsimPlanItem[] = [
  {
    id: "airalo-kg-5gb",
    provider: "Airalo — Kyrgyzstan",
    badgeI18n: {
      en: "Best Value",
      ru: "Выгодный выбор",
      tr: "En Avantajlı",
      ky: "Эң пайдалуу",
      ar: "أفضل قيمة",
      ko: "가성비 추천",
    },
    dataLabel: "5 GB (4G / LTE)",
    validityDays: 30,
    priceUsd: 16,
    affiliateUrl: "https://www.airalo.com/kyrgyzstan-esim",
    highlightsI18n: {
      en: "Instant QR activation before flight; connects automatically upon landing at Bishkek Manas Airport.",
      ru: "Мгновенная активация по QR до вылета; интернет работает сразу после посадки в аэропорту Манас.",
      tr: "Uçuş öncesi QR ile anında kurulum; Bişkek Manas Havalimanı'na iner inmez internet başlar.",
      ky: "Учаар алдында QR менен тез орнотуу; Манас аэропортуна конор замат интернет иштейт.",
      ar: "تفعيل فوري عبر QR قبل الرحلة؛ يعمل الإنترنت فور هبوطك في مطار ماناس.",
      ko: "출발 전 QR로 즉시 설치, 비슈케크 마나스 공항 착륙 즉시 자동 연결.",
    },
  },
  {
    id: "saily-kg-10gb",
    provider: "Saily — Kyrgyzstan",
    badgeI18n: {
      en: "Heavy Data",
      ru: "Много трафика",
      tr: "Bol İnternet",
      ky: "Көп интернет",
      ar: "بيانات وفيرة",
      ko: "대용량 추천",
    },
    dataLabel: "10 GB (4G / LTE)",
    validityDays: 30,
    priceUsd: 24,
    affiliateUrl: "https://saily.com/esim-kyrgyzstan/",
    highlightsI18n: {
      en: "Great for 10–14 day trips uploading Kel-Suu & Son-Köl photos and using Yandex Go / 2GIS daily.",
      ru: "Отлично подходит для поездок на 10–14 дней, навигации 2GIS, Yandex Go и загрузки фото.",
      tr: "10–14 günlük geziler, günlük 2GIS / Yandex Go kullanımı ve fotoğraf paylaşımı için ideal.",
      ky: "10–14 күндүк сапарлар, 2GIS / Yandex Go жана сүрөт жүктөө үчүн абдан ыңгайлуу.",
      ar: "مثالي لرحلات 10–14 يوماً مع استخدام 2GIS وYandex Go ومشاركة الصور يومياً.",
      ko: "10~14일 일정 동안 2GIS·Yandex Go 사용 및 사진 업로드에 넉넉한 용량.",
    },
  },
  {
    id: "holafly-asia-unlimited",
    provider: "Holafly — Central Asia",
    badgeI18n: {
      en: "Multi-Country",
      ru: "Несколько стран",
      tr: "Çoklu Ülke",
      ky: "Бир нече өлкө",
      ar: "عدة دول",
      ko: "중앙아시아 통합",
    },
    dataLabel: "Unlimited Data",
    validityDays: 10,
    priceUsd: 39,
    affiliateUrl: "https://esim.holafly.com/esim-kyrgyzstan/",
    highlightsI18n: {
      en: "Ideal if combining Kyrgyzstan + Kazakhstan (Almaty) or Uzbekistan in one Silk Road trip.",
      ru: "Идеально, если совмещаете Кыргызстан + Казахстан (Алматы) или Узбекистан в одной поездке.",
      tr: "Kırgızistan + Kazakistan (Almatı) veya Özbekistan rotasını tek eSIM'le gezmek isteyenlere özel.",
      ky: "Кыргызстан + Казакстан (Алматы) же Өзбекстанды бир сапарда кыдыргандар үчүн ыңгайлуу.",
      ar: "مثالي لمن يجمع بين قيرغيزستان وكازاخستان أو أوزبكستان في رحلة واحدة.",
      ko: "키르기스스탄 + 카자흐스탄(알마티)·우즈베키스탄 연계 여행객에게 최적.",
    },
  },
];

export const LOCAL_SIM_CARRIERS: readonly LocalSimCarrier[] = [
  {
    id: "carrier-o",
    name: "O! (Nur Telecom)",
    fairPriceKgs: "400 – 550 KGS (~$5–$6)",
    dataIncluded: "40 GB + Unlimited Night / 30 days",
    ruralCoverageScore: 5,
    bestRegionsI18n: {
      en: "Best overall in Bishkek, Issyk-Kul, Karakol & Chuy highways",
      ru: "Лучший в Бишкеке, на Иссык-Куле, в Караколе и Чуйской области",
      tr: "Bişkek, Issık-Göl, Karakol ve ana yollarda en güçlü 4G",
      ky: "Бишкек, Ысык-Көл, Каракол жана Чүй жолдорунда эң мыкты",
      ar: "الأفضل في بيشكيك وإيسيك-كول وكاراكول والطرق الرئيسية",
      ko: "비슈케크·이식쿨·카라콜 및 주요 도로 최고 4G 커버리지",
    },
    tipI18n: {
      en: "Official O! kiosk is open 24/7 inside Manas Airport arrivals hall; passport required for free registration.",
      ru: "Официальный киоск O! работает 24/7 в зале прилёта аэропорта Манас; нужен паспорт.",
      tr: "Manas Havalimanı gelen yolcu salonunda 7/24 resmi O! standı var; pasaportla 3 dakikada kayıt yapılır.",
      ky: "Манас аэропортунда O! расмий бөлүмү 24/7 иштейт; каттоо үчүн паспорт керек.",
      ar: "كشك O! الرسمي مفتوح 24/7 في صالة الوصول بمطار ماناس؛ يلزم جواز السفر للتسجيل.",
      ko: "마나스 공항 입국장 내 24시간 공식 부스 운영, 여권 제시 시 3분 개통.",
    },
  },
  {
    id: "carrier-mega",
    name: "MEGA (MegaCom)",
    fairPriceKgs: "390 – 520 KGS (~$4.5–$6)",
    dataIncluded: "30–50 GB / 30 days",
    ruralCoverageScore: 5,
    bestRegionsI18n: {
      en: "Strongest signal in Naryn, Osh, Jalal-Abad & remote mountain villages",
      ru: "Лучший приём в Нарыне, Оше, Джалал-Абаде и отдалённых горных сёлах",
      tr: "Narın, Oş, Celal-Abad ve uzak dağ köylerinde en geniş çekim ağı",
      ky: "Нарын, Ош, Жалал-Абад жана алыскы тоо айылдарында эң жакшы тартат",
      ar: "أقوى تغطية في نارين وأوش وجلال آباد والقرى الجبلية البعيدة",
      ko: "나린·오시·잘랄아바드 및 오지 산간 마을 최강 수신율",
    },
    tipI18n: {
      en: "Top pick if spending several days in Naryn (At-Bashi / Kel-Suu approach) or Southern Kyrgyzstan.",
      ru: "Лучший выбор для поездок в Нарын (Ат-Башы / Кель-Суу) и на юг Кыргызстана.",
      tr: "Narın (At-Başı / Kel-Suu yolu) ve Güney Kırgızistan rotalarında en güvenilir yerel hat.",
      ky: "Нарын (Ат-Башы / Көл-Суу багыты) жана Түштүк Кыргызстан үчүн эң ишенимдүү тандоо.",
      ar: "الخيار الأفضل لرحلات نارين وجنوب قيرغيزستان.",
      ko: "나린(켈수 방면) 및 남부 키르기스스탄 장기 일정 시 가장 안정적.",
    },
  },
  {
    id: "carrier-beeline",
    name: "Beeline KG",
    fairPriceKgs: "350 – 500 KGS (~$4–$5.5)",
    dataIncluded: "30 GB + Social Media / 30 days",
    ruralCoverageScore: 4,
    bestRegionsI18n: {
      en: "Great urban speed in Bishkek, Osh & Issyk-Kul resort towns",
      ru: "Высокая скорость в Бишкеке, Оше и курортах Иссык-Куля",
      tr: "Bişkek, Oş ve Issık-Göl sahil kasabalarında hızlı ve ekonomik",
      ky: "Бишкек, Ош жана Ысык-Көл курортторунда тез жана арзан",
      ar: "سرعة ممتازة في بيشكيك وأوش ومدن إيسيك-كول السياحية",
      ko: "비슈케크·오시·이식쿨 휴양지 빠른 속도와 합리적 요금",
    },
    tipI18n: {
      en: "Easy top-up via MBank or street payment terminals anywhere in Kyrgyzstan.",
      ru: "Удобное пополнение через MBank или терминалы по всей стране.",
      tr: "Kırgızistan'ın her yerindeki ödeme terminallerinden veya MBank'tan kolayca bakiye yüklenir.",
      ky: "Өлкөнүн каалаган жериндеги терминалдардан же MBank аркылуу оңой толукталат.",
      ar: "سهل إعادة الشحن عبر MBank أو أجهزة الدفع المنتشرة في كل مكان.",
      ko: "키르기스스탄 전역의 결제 단말기 또는 MBank로 간편 충전 가능.",
    },
  },
];
