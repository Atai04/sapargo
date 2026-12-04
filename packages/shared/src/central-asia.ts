import { DEFAULT_RIDE_COMMISSION_RATE, DEFAULT_USD_TO_KGS_RATE } from "./pricing.ts";
import type { LocalizedText } from "./schemas.ts";

/**
 * Phase 3: Central Asia Expansion (PLAN.md Section 4)
 * Cross-border 4x4 & Silk Road routes connecting Kyrgyzstan with:
 *  - Kazakhstan (Almaty, Kolsai & Kaindy Lakes, Charyn Canyon, Karkara Pass)
 *  - Tajikistan (Pamir Highway M41 Shared 4x4 from Osh + GBAO Permit guidance)
 */

export type CentralAsiaCountry = "kazakhstan" | "tajikistan" | "silk_road";

export interface CrossBorderRoute {
  id: string;
  country: CentralAsiaCountry;
  routeCode: string;
  titleI18n: LocalizedText;
  summaryI18n: LocalizedText;
  durationDays: number;
  maxElevationMeters: number;
  departureCity: string;
  arrivalCity: string;
  borderCrossingI18n: LocalizedText;
  permitNoteI18n: LocalizedText;
  requiresGbaoPermit: boolean;
  fullVehicleUsd: number;
  maxSeats: number;
  seasonI18n: LocalizedText;
  latitude: number;
  longitude: number;
  heroImage: string;
  highlightsI18n: LocalizedText[];
}

export interface PamirSplitQuote {
  perSeatUsd: number;
  totalRequestedUsd: number;
  depositOnlineUsd: number;
  remainingCashUsd: number;
  remainingCashKgs: number;
}

export function calculatePamirSplitQuote(params: {
  fullVehicleUsd: number;
  maxSeats: number;
  seatsRequested: number;
  commissionRate?: number;
}): PamirSplitQuote {
  const commissionRate = params.commissionRate ?? DEFAULT_RIDE_COMMISSION_RATE;
  const seats = Math.max(1, Math.min(params.maxSeats, Math.round(params.seatsRequested)));
  const perSeatUsd = Math.round(params.fullVehicleUsd / Math.max(1, params.maxSeats));
  const totalRequestedUsd = perSeatUsd * seats;
  const depositOnlineUsd = Math.round(totalRequestedUsd * commissionRate);
  const remainingCashUsd = totalRequestedUsd - depositOnlineUsd;
  const remainingCashKgs = Math.round(remainingCashUsd * DEFAULT_USD_TO_KGS_RATE);

  return {
    perSeatUsd,
    totalRequestedUsd,
    depositOnlineUsd,
    remainingCashUsd,
    remainingCashKgs,
  };
}

export const CENTRAL_ASIA_ROUTES: readonly CrossBorderRoute[] = [
  {
    id: "pamir-highway-osh-dushanbe-7d",
    country: "tajikistan",
    routeCode: "M41 PAMIR",
    titleI18n: {
      en: "Pamir Highway Shared 4x4: Osh → Wakhan → Khorog → Dushanbe",
      ru: "Памирский тракт (попутный 4x4): Ош → Вахан → Хорог → Душанбе",
      tr: "Pamir Otoyolu Paylaşımlı 4x4: Oş → Vahan Vadisi → Horog → Duşanbe",
      ky: "Памир тракты (шерик 4x4): Ош → Вахан → Хорог → Дүйшөмбү",
      ar: "طريق بامير السريع 4x4 مشترك: أوش ← وادي واخان ← خوروغ ← دوشنبه",
      ko: "파미르 하이웨이 셰어 4x4: 오시 → 와칸 계곡 → 호로그 → 두샨베",
    },
    summaryI18n: {
      en: "The legendary Roof of the World overland expedition starting in Osh (Kyrgyzstan). Cross 4,655 m Ak-Baital Pass, Karakul Lake, Murghab, and the Afghan-border Wakhan Corridor in a verified Land Cruiser 200.",
      ru: "Легендарная экспедиция по «Крыше мира» из Оша (Кыргызстан): перевал Ак-Байтал (4655 м), озеро Каракуль, Мургаб и Ваханский коридор на проверенном Land Cruiser 200.",
      tr: "Oş'tan (Kırgızistan) başlayan efsanevi 'Dünyanın Çatısı' rotası. Doğrulanmış Land Cruiser 200 ile 4.655 m Ak-Baytal Geçidi, Karakul Gölü, Murgab ve Vahan Koridoru'nu geçin.",
      ky: "Оштон башталган атактуу «Дүйнөнүн чатыры» экспедициясы: Ак-Байтал ашуусу (4655 м), Кара-Көл, Мургаб жана Вахан коридору.",
      ar: "رحلة «سقف العالم» الأسطورية من أوش عبر ممر أك بايتال (4655 م) وبحيرة كاراكول وممر واخان بسيارة لاند كروزر موثقة.",
      ko: "오시에서 출발하는 전설의 파미르 하이웨이(M41)! 검증된 랜드크루저 200으로 4,655m 아크바이탈 고개와 카라쿨 호수, 와칸 계곡을 횡단합니다.",
    },
    durationDays: 7,
    maxElevationMeters: 4655,
    departureCity: "Osh (KG)",
    arrivalCity: "Dushanbe (TJ)",
    borderCrossingI18n: {
      en: "Kyzyl-Art / Bor-Dobo Pass (4,280 m)",
      ru: "Перевал Кызыл-Арт / Бор-Добо (4280 м)",
      tr: "Kızıl-Art / Bor-Dobo Sınır Kapısı (4.280 m)",
      ky: "Кызыл-Арт / Бор-Дөбө чек арасы (4280 м)",
      ar: "معبر كيزيل أرت / بور-دوبو (4280 م)",
      ko: "키질-아르트 / 보르-도보 국경 (4,280m)",
    },
    permitNoteI18n: {
      en: "Tajikistan e-Visa + GBAO Permit required (check current Kyzyl-Art border opening status before departure).",
      ru: "Нужны e-Visa Таджикистана + пропуск ГБАО (уточняйте статус перехода Кызыл-Арт перед выездом).",
      tr: "Tacikistan e-Vizesi + GBAO İzni zorunludur (çıkış öncesi Kızıl-Art kapısı güncel geçiş durumu teyit edilir).",
      ky: "Тажикстан e-Visa + ГБАО уруксаты керек (чыгардан мурда Кызыл-Арт өткөрмө абалын тактайбыз).",
      ar: "يلزم تأشيرة طاجيكستان الإلكترونية + تصريح GBAO (يتم تأكيد حالة معبر كيزيل أرت قبل الانطلاق).",
      ko: "타지키스탄 전자비자 + GBAO 허가서 필수 (출발 전 키질-아르트 국경 개방 여부 확인).",
    },
    requiresGbaoPermit: true,
    fullVehicleUsd: 1480,
    maxSeats: 4,
    seasonI18n: {
      en: "Jun – Oct",
      ru: "Июнь – Окт",
      tr: "Haz – Eki",
      ky: "Июнь – Окт",
      ar: "يونيو – أكتوبر",
      ko: "6월 – 10월",
    },
    latitude: 38.1704,
    longitude: 73.9665,
    heroImage: "/images/destinations/kel-suu-2.jpg",
    highlightsI18n: [
      {
        en: "Split a $1,480 Land Cruiser 4x4 across 4 travelers (~$370/seat)",
        ru: "Делите Land Cruiser ($1480) на 4 путешественников (~$370/место)",
        tr: "$1.480 Land Cruiser 4x4 aracını 4 gezgin bölüşün (~$370/koltuk)",
        ky: "$1480 Land Cruiser 4x4 унаасын 4 саякатчы бөлүшүңүз (~$370/орун)",
        ar: "شارك سيارة لاند كروزر ($1480) بين 4 مسافرين (~$370/مقعد)",
        ko: "$1,480 랜드크루저를 4명이 분담 (1인 약 $370)",
      },
      {
        en: "Ak-Baital Pass (4,655 m), Bulunkul & Wakhan hot springs",
        ru: "Перевал Ак-Байтал (4655 м), Булункуль и источники Вахана",
        tr: "Ak-Baytal Geçidi (4.655 m), Bulunkul ve Vahan kaplıcaları",
        ky: "Ак-Байтал ашуусу (4655 м), Булуң-Көл жана Вахан булактары",
        ar: "ممر أك بايتال (4655 م) وبحيرة بولونكول وينابيع واخان",
        ko: "아크바이탈 고개(4,655m), 불룬쿨 호수 및 와칸 온천",
      },
    ],
  },
  {
    id: "almaty-kolsai-kaindy-2d",
    country: "kazakhstan",
    routeCode: "KZ ALMATY",
    titleI18n: {
      en: "Kazakhstan Lakes: Almaty → Kolsai & Kaindy Sunken Forest",
      ru: "Озёра Казахстана: Алматы → Кольсай и озеро Каинды",
      tr: "Kazakistan Gölleri: Almatı → Kolsay & Batık Orman Kayındı Gölü",
      ky: "Казакстан көлдөрү: Алматы → Көлсай жана Кайыңды көлү",
      ar: "بحيرات كازاخستان: ألماتي ← كولساي وبحيرة كايندي الغارقة",
      ko: "카자흐스탄 호수 투어: 알마티 → 콜사이 & 카인디 수몰 숲 호수",
    },
    summaryI18n: {
      en: "Combine Kyrgyzstan with Southern Kazakhstan! Turquoise alpine Kolsai Lakes, the surreal submerged spruce trunks of Kaindy Lake (4x4 required), and Saty village homestay.",
      ru: "Совместите Кыргызстан с Южным Казахстаном: бирюзовые Кольсайские озёра, мистический затопленный лес Каинды (нужен 4x4) и гостевой дом в Саты.",
      tr: "Kırgızistan gezinizi Güney Kazakistan ile birleştirin! Turkuaz Kolsay Gölleri, su altındaki çam ormanıyla ünlü Kayındı Gölü (4x4 şart) ve Satı köyü konaklaması.",
      ky: "Кыргызстан сапарын Түштүк Казакстан менен айкалыштырыңыз: Көлсай көлдөрү, Кайыңды суу астындагы токою (4x4) жана Саты айылы.",
      ar: "اجمع بين قيرغيزستان وجنوب كازاخستان: بحيرات كولساي الفيروزية وغابة كايندي المغمورة (4x4) وضيافة قرية ساتي.",
      ko: "키르기스스탄과 남부 카자흐스탄 연계! 에메랄드빛 콜사이 호수와 신비로운 카인디 수몰 숲(4x4 필수), 사티 마을 홈스테이.",
    },
    durationDays: 2,
    maxElevationMeters: 2250,
    departureCity: "Bishkek / Almaty",
    arrivalCity: "Almaty (KZ)",
    borderCrossingI18n: {
      en: "Korday Border (24/7, 30 min from Bishkek)",
      ru: "Граница Кордай (24/7, 30 мин от Бишкека)",
      tr: "Korday Sınır Kapısı (7/24, Bişkek'e 30 dk)",
      ky: "Кордай чек арасы (24/7, Бишкектен 30 мүнөт)",
      ar: "معبر كورداي (24/7، 30 دقيقة من بيشكيك)",
      ko: "코르다이 국경 (24시간, 비슈케크에서 30분)",
    },
    permitNoteI18n: {
      en: "Visa-free up to 30 days for 80+ nationalities (EU, US, UK, TR, KR, UAE, CIS). National park fee included.",
      ru: "Безвиз до 30 дней для 80+ стран (СНГ, ЕС, США, Турция, Корея, ОАЭ). Экосбор нацпарка включён.",
      tr: "Türkiye, AB, ABD, Kore, BAE ve BDT vatandaşları için 30 güne kadar vizesiz. Milli park girişi dahil.",
      ky: "80+ өлкө үчүн 30 күнгө чейин визасыз. Улуттук парк акысы кирет.",
      ar: "بدون تأشيرة حتى 30 يوماً لأكثر من 80 جنسية بما فيها الخليج وأوروبا وتركيا.",
      ko: "한국 포함 80개국 이상 30일 무비자 입국. 국립공원 입장료 포함.",
    },
    requiresGbaoPermit: false,
    fullVehicleUsd: 560,
    maxSeats: 4,
    seasonI18n: {
      en: "Apr – Nov",
      ru: "Апр – Ноя",
      tr: "Nis – Kas",
      ky: "Апр – Ноя",
      ar: "أبريل – نوفمبر",
      ko: "4월 – 11월",
    },
    latitude: 42.9875,
    longitude: 78.3238,
    heroImage: "/images/destinations/ala-kol-1.jpg",
    highlightsI18n: [
      {
        en: "Seamless Bishkek → Korday → Almaty → Kolsai 4x4 logistics",
        ru: "Удобная логистика Бишкек → Кордай → Алматы → Кольсай",
        tr: "Bişkek → Korday → Almatı → Kolsay sorunsuz 4x4 transferi",
        ky: "Бишкек → Кордай → Алматы → Көлсай 4x4 логистикасы",
        ar: "نقل 4x4 سلس من بيشكيك ← كورداي ← ألماتي ← كولساي",
        ko: "비슈케크 → 코르다이 → 알마티 → 콜사이 원스톱 4x4 이동",
      },
      {
        en: "Kaindy 4x4 river-crossing shuttle included",
        ru: "Внедорожный трансфер через реку к Каинды включён",
        tr: "Kayındı dere geçişli 4x4 araç transferi dahil",
        ky: "Кайыңдыга суудан өтүүчү 4x4 трансфер кирет",
        ar: "يشمل نقل 4x4 عبر النهر إلى بحيرة كايندي",
        ko: "카인디 호수 계곡 도강 4x4 셔틀 포함",
      },
    ],
  },
  {
    id: "charyn-canyon-silk-road-loop",
    country: "kazakhstan",
    routeCode: "KZ CHARYN",
    titleI18n: {
      en: "Charyn Canyon (Valley of Castles) & Black Canyon Express",
      ru: "Чарынский каньон (Долина Замков) и Чёрный каньон",
      tr: "Çarın Kanyonu (Kaleler Vadisi) & Kara Kanyon Ekspres",
      ky: "Чарын капчыгайы (Сепилдер өрөөнү) жана Кара капчыгай",
      ar: "وادي شارين (وادي القلاع) والوادي الأسود السريع",
      ko: "차른 캐니언 (성채 계곡) & 블랙 캐니언 당일/1박 투어",
    },
    summaryI18n: {
      en: "Central Asia's 'Little Grand Canyon' carved 12 million years ago. Walk the dramatic 3 km red-sandstone Valley of Castles down to the Charyn River oasis.",
      ru: "«Младший брат Гранд-Каньона» возрастом 12 млн лет: пешая прогулка 3 км по Долине Замков к реке Чарын и панорама Чёрного каньона.",
      tr: "Orta Asya'nın 12 milyon yıllık 'Küçük Büyük Kanyonu'. Kızıl kumtaşı Kaleler Vadisi'nde 3 km yürüyüp Çarın Nehri vahasına inin.",
      ky: "Орто Азиянын 12 млн жылдык «Кичи Гранд-Каньону»: Сепилдер өрөөнү аркылуу Чарын дарыясына чейин сейилдөө.",
      ar: "«جراند كانيون آسيا الوسطى» بعمر 12 مليون سنة مع مسار مشي 3 كم حتى واحة نهر شارين.",
      ko: "중앙아시아의 '리틀 그랜드 캐니언'! 붉은 사암의 성채 계곡 3km 트레킹과 블랙 캐니언 파노라마.",
    },
    durationDays: 1,
    maxElevationMeters: 1200,
    departureCity: "Almaty / Karakol",
    arrivalCity: "Almaty (KZ)",
    borderCrossingI18n: {
      en: "Karkara Pass (May–Oct) or Korday (Year-round)",
      ru: "Перевал Каркара (май–окт) или Кордай (круглый год)",
      tr: "Karkara Geçidi (May–Eki) veya Korday (Yıl boyu)",
      ky: "Каркыра ашуусу (май–окт) же Кордай (жыл бою)",
      ar: "ممر كاركارا (مايو–أكتوبر) أو كورداي (طوال العام)",
      ko: "카르카라 국경 (5~10월) 또는 코르다이 (연중)",
    },
    permitNoteI18n: {
      en: "No special border permit required — standard passport entry only.",
      ru: "Спецпропуск не нужен — достаточно загранпаспорта.",
      tr: "Özel sınır izni gerekmez — sadece pasaport yeterlidir.",
      ky: "Атайын чек ара уруксаты керек эмес — паспорт жетиштүү.",
      ar: "لا حاجة لتصريح حدودي خاص — جواز السفر فقط.",
      ko: "별도 국경 허가서 불필요 — 여권만으로 통과 가능.",
    },
    requiresGbaoPermit: false,
    fullVehicleUsd: 316,
    maxSeats: 4,
    seasonI18n: {
      en: "Year-round",
      ru: "Круглый год",
      tr: "Yıl boyu",
      ky: "Жыл бою",
      ar: "طوال العام",
      ko: "연중 가능",
    },
    latitude: 43.3526,
    longitude: 79.0801,
    heroImage: "/images/destinations/skazka-1.jpg",
    highlightsI18n: [
      {
        en: "Pair effortlessly with Karakol → Karkara summer crossing",
        ru: "Идеально совмещается с летним переходом Каракол → Каркара",
        tr: "Yazın Karakol → Karkara dağ geçişiyle mükemmel birleşir",
        ky: "Жайында Каракол → Каркыра өтмөгү менен оңой биригет",
        ar: "مثالي للدمج مع عبور كاراكول ← كاركارا الصيفي",
        ko: "여름철 카라콜 → 카르카라 국경 통과 루트와 완벽 연계",
      },
    ],
  },
  {
    id: "karakol-karkara-almaty-hop",
    country: "silk_road",
    routeCode: "KG ⇄ KZ",
    titleI18n: {
      en: "Scenic Border Hop: Karakol (Issyk-Kul) → Karkara Pass → Almaty",
      ru: "Горный переход: Каракол (Иссык-Куль) → Каркара → Алматы",
      tr: "Manzaralı Dağ Sınır Geçişi: Karakol (Issık-Göl) → Karkara → Almatı",
      ky: "Тоолуу чек ара өтмөгү: Каракол → Каркыра → Алматы",
      ar: "عبور جبلي خلاب: كاراكول (إيسيك-كول) ← ممر كاركارا ← ألماتي",
      ko: "알프스 국경 횡단: 카라콜 (이식쿨) → 카르카라 고개 → 알마티",
    },
    summaryI18n: {
      en: "Skip the 8-hour detour back to Bishkek! Cross straight from Karakol over green Karkara Valley into Kazakhstan, stopping at Kolsai & Charyn en route to Almaty Airport.",
      ru: "Не тратьте 8 часов на возвращение в Бишкек! Пересеките границу из Каракола через зелёную долину Каркара прямо к Кольсаю, Чарыну и аэропорту Алматы.",
      tr: "Bişkek'e 8 saat geri dönmeden Karakol'dan yemyeşil Karkara Yaylası sınır kapısını geçerek doğrudan Kolsay, Çarın ve Almatı Havalimanı'na ulaşın.",
      ky: "Бишкекке 8 саат кайтпай, Караколдон Каркыра өрөөнү аркылуу түз Көлсай, Чарын жана Алматыга өтүңүз.",
      ar: "تجاوز العودة الطويلة إلى بيشكيك واعبر مباشرة من كاراكول عبر وادي كاركارا الأخضر نحو كولساي وشارين وألماتي.",
      ko: "비슈케크로 8시간 우회하지 마세요! 카라콜에서 푸른 카르카라 국경을 넘어 콜사이·차른을 거쳐 알마티 공항으로 직행합니다.",
    },
    durationDays: 1,
    maxElevationMeters: 2150,
    departureCity: "Karakol (KG)",
    arrivalCity: "Almaty (KZ)",
    borderCrossingI18n: {
      en: "Karkara / Kegen Checkpoint (Open May – Oct, 08:00–18:00)",
      ru: "КПП Каркара / Кеген (открыт май – окт, 08:00–18:00)",
      tr: "Karkara / Kegen Kapısı (Mayıs – Ekim açık, 08:00–18:00)",
      ky: "Каркыра / Кеген бекети (май – окт ачык, 08:00–18:00)",
      ar: "معبر كاركارا / كيغين (مفتوح مايو – أكتوبر، 08:00–18:00)",
      ko: "카르카라 / 케겐 국경 (5~10월 개방, 08:00~18:00)",
    },
    permitNoteI18n: {
      en: "Saves 300+ km between Issyk-Kul and Almaty. Coordinated KG driver + KZ partner driver handover at the gate.",
      ru: "Экономит 300+ км между Иссык-Кулем и Алматы. Стыковка водителей КГ и КЗ прямо на КПП.",
      tr: "Issık-Göl ile Almatı arasında 300+ km tasarruf sağlar. Kapıda Kırgız & Kazak şoför senkronize teslimi.",
      ky: "Ысык-Көл менен Алматынын ортосунда 300+ км үнөмдөйт. Чек арада эки айдоочу так убакытта тосуп алат.",
      ar: "يوفر أكثر من 300 كم بين إيسيك-كول وألماتي مع تسليم منسق بين السائقين عند المعبر.",
      ko: "이식쿨–알마티 간 300km 이상 단축! 국경 게이트에서 키르기스·카자흐 기사 원스톱 인계.",
    },
    requiresGbaoPermit: false,
    fullVehicleUsd: 380,
    maxSeats: 4,
    seasonI18n: {
      en: "May – Oct",
      ru: "Май – Окт",
      tr: "May – Eki",
      ky: "Май – Окт",
      ar: "مايو – أكتوبر",
      ko: "5월 – 10월",
    },
    latitude: 42.7351,
    longitude: 79.2225,
    heroImage: "/images/destinations/issyk-kul-1.jpg",
    highlightsI18n: [
      {
        en: "Coordinated KG + KZ drivers at Karkara checkpoint",
        ru: "Синхронная пересадка у КПП Каркара без ожидания",
        tr: "Karkara kapısında beklemesiz koordineli araç değişimi",
        ky: "Каркыра бекетинде күтүүсүз унаа алмашуу",
        ar: "تبديل منسق للسيارات عند بوابة كاركارا بدون انتظار",
        ko: "카르카라 국경 대기 없는 완벽 차량 연계",
      },
    ],
  },
];
