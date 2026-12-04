import type { LocalizedText } from "./schemas.ts";

/**
 * Phase 3 Winter Tourism Module (PLAN.md Section 4 — December to March)
 * Extends SaparGo revenue to all 12 months of the year:
 * - Karakol Ski Base (3,040 m) transfers & ski packages
 * - Chunkurchak & ZIL Bishkek day ski ridges
 * - Ak-Suu & Altyn-Arashan winter geothermal hot springs
 * - Ala-Archa winter alpine gorge snow tours
 */

export type WinterCategory = "ski_resort" | "hot_springs" | "winter_tour";

export interface WinterPackageItem {
  id: string;
  slug: string;
  category: WinterCategory;
  region: "Issyk-Kul" | "Chuy";
  elevationMeters: number;
  seasonMonths: string;
  titleI18n: LocalizedText;
  subtitleI18n: LocalizedText;
  descriptionI18n: LocalizedText;
  includesI18n: LocalizedText[];
  image: string;
  pricePerPersonUsd: number;
  skipassEstimateKgs?: number;
  latitude: number;
  longitude: number;
  transferFrom: string;
}

export const WINTER_PACKAGES: readonly WinterPackageItem[] = [
  {
    id: "winter-karakol-ski",
    slug: "karakol-ski-base-transfer-package",
    category: "ski_resort",
    region: "Issyk-Kul",
    elevationMeters: 3040,
    seasonMonths: "Dec – Mar",
    titleI18n: {
      en: "Karakol Ski Base — 4x4 Transfer & Powder Weekend",
      ru: "Горнолыжная база Каракол — трансфер 4x4 и катание",
      tr: "Karakol Kayak Merkezi — 4x4 Transfer & Hafta Sonu",
      ky: "Каракол лыжа базасы — 4x4 трансфер жана эс алуу",
      ar: "منتجع كاراكول للتزلج — نقل 4x4 وعطلة ثلجية",
      ko: "카라콜 스키 리조트 — 4x4 픽업 & 파우더 스키",
    },
    subtitleI18n: {
      en: "Central Asia's #1 Alpine Ski Resort • 20 km of Pistes + Off-Piste",
      ru: "Лучший горнолыжный курорт Центральной Азии • 20 км трасс и фрирайд",
      tr: "Orta Asya'nın 1 Numaralı Kayak Merkezi • 20 km Pist + Freeride",
      ky: "Борбор Азиядагы эң мыкты лыжа базасы • 20 км трасса жана фрирайд",
      ar: "أفضل منتجع تزلج في آسيا الوسطى • 20 كم من المسارات",
      ko: "중앙아시아 최고 알파인 스키장 • 20km 슬로프 & 프리라이드",
    },
    descriptionI18n: {
      en: "Ski pine-lined powder slopes overlooking Lake Issyk-Kul with heated 4x4 winter-tire transport from Bishkek or Karakol town directly to the lifts.",
      ru: "Катание по хвойным склонам с видом на Иссык-Куль: зимний 4x4 на шипах из Бишкека или Каракола прямо до подъёмников.",
      tr: "Issık-Göl manzaralı çam ormanı pistlerinde kayak keyfi; Bişkek veya Karakol merkezden kış lastikli 4x4 araçla doğrudan telesiyeje ulaşım.",
      ky: "Ысык-Көл көрүнгөн карагайлуу беттерде лыжа тебүү; Бишкек же Караколдон кышкы дөңгөлөктүү 4x4 унаа менен түз базага жеткирүү.",
      ar: "تزلج على منحدرات الصنوبر المطلة على إيسيك-كول مع نقل شتوي بسيارة 4x4 مجهزة حتى المصاعد.",
      ko: "이식쿨 호수가 내려다보이는 소나무 설원 슬로프와 비슈케크/카라콜 출발 스노우타이어 4x4 픽업.",
    },
    includesI18n: [
      {
        en: "Winter-tire 4x4 transfer (Bishkek ↔ Karakol ↔ Ski Lifts)",
        ru: "Зимний трансфер 4x4 (Бишкек ↔ Каракол ↔ база)",
        tr: "Kış lastikli 4x4 transfer (Bişkek ↔ Karakol ↔ Pistler)",
        ky: "Кышкы 4x4 трансфер (Бишкек ↔ Каракол ↔ Лыжа базасы)",
        ar: "نقل شتوي 4x4 (بيشكيك ↔ كاراكول ↔ المنتجع)",
        ko: "스노우타이어 4x4 왕복 이동 (비슈케크 ↔ 카라콜 ↔ 스키장)",
      },
      {
        en: "Verified ski/snowboard rental partner discount (-15%)",
        ru: "Скидка 15% у проверенного проката лыж и сноубордов",
        tr: "Anlaşmalı kayak/snowboard ekipman kiralama (%15 indirim)",
        ky: "Текшерилген лыжа/сноуборд ижарасынан 15% арзандатуу",
        ar: "خصم 15% على استئجار معدات التزلج",
        ko: "제휴 스키/스노보드 장비 대여 15% 할인",
      },
      {
        en: "Optional evening Ak-Suu hot springs soak after skiing",
        ru: "Вечернее посещение горячих источников Ак-Суу после катания",
        tr: "Kayak sonrası isteğe bağlı Ak-Suu termal kaplıca keyfi",
        ky: "Лыжадан кийин Ак-Суу ысык булактарына баруу мүмкүнчүлүгү",
        ar: "إمكانية زيارة ينابيع أك-سو الحارة مساءً بعد التزلج",
        ko: "스키 후 아크수 천연 온천 방문 옵션",
      },
    ],
    image: "/images/destinations/ala-kol-hero.jpg",
    pricePerPersonUsd: 55,
    skipassEstimateKgs: 1800,
    latitude: 42.3925,
    longitude: 78.4631,
    transferFrom: "Bishkek / Karakol",
  },
  {
    id: "winter-chunkurchak-day",
    slug: "chunkurchak-bishkek-ski-day-trip",
    category: "ski_resort",
    region: "Chuy",
    elevationMeters: 2400,
    seasonMonths: "Dec – Mar",
    titleI18n: {
      en: "Chunkurchak Ski Ridge — 45 Min From Bishkek",
      ru: "Горнолыжный комплекс Чункурчак (45 мин от Бишкека)",
      tr: "Çunkurçak Kayak Merkezi — Bişkek'ten 45 Dk",
      ky: "Чуңкурчак лыжа базасы — Бишкектен 45 мүнөт",
      ar: "منتجع تشونكورتشاك للتزلج (45 دقيقة من بيشكيك)",
      ko: "춘쿠르착 스키 리조트 — 비슈케크에서 45분",
    },
    subtitleI18n: {
      en: "5 Modern Chairlifts • Beginner & Intermediate Friendly",
      ru: "5 кресельных подъёмников • Отлично для новичков и семей",
      tr: "5 Modern Telesiyej • Başlangıç & Orta Seviye İçin İdeal",
      ky: "5 заманбап аркан жол • Жаңы үйрөнгөндөргө жана үй-бүлөгө ыңгайлуу",
      ar: "5 مصاعد حديثة • مثالي للمبتدئين والعائلات",
      ko: "현대식 리프트 5기 • 초보자 및 가족 여행 추천",
    },
    descriptionI18n: {
      en: "Fastest winter escape from Bishkek with wide groomed slopes, sunny panoramic views, cozy ethno-cafes, and round-trip 4x4 hotel pickup.",
      ru: "Самый быстрый выезд на снег из Бишкека: широкие ухоженные трассы, солнце, уютные этно-кафе и трансфер от отеля.",
      tr: "Bişkek'ten en hızlı kar kaçamağı: geniş ezilmiş pistler, güneşli dağ panoraması, sıcak kafeler ve otelden gidiş-dönüş 4x4 transfer.",
      ky: "Бишкектен эң тез кышкы эс алуу: кенен трассалар, күнөстүү тоо көрүнүшү жана мейманканадан 4x4 трансфер.",
      ar: "أسرع رحلة ثلجية من بيشكيك مع مسارات واسعة ومقاهٍ دافئة ونقل ذهاباً وإياباً من الفندق.",
      ko: "비슈케크에서 가장 가까운 설원 리조트, 넓은 슬로프와 호텔 왕복 4x4 픽업 포함.",
    },
    includesI18n: [
      {
        en: "Door-to-door 4x4 hotel pickup in Bishkek",
        ru: "Трансфер 4x4 прямо от вашего отеля в Бишкеке",
        tr: "Bişkek otelinizden kapıdan kapıya 4x4 transfer",
        ky: "Бишкектеги мейманканаңыздан түз 4x4 трансфер",
        ar: "توصيل مباشر بسيارة 4x4 من فندقك في بيشكيك",
        ko: "비슈케크 호텔 도어투도어 4x4 픽업",
      },
      {
        en: "Equipment rental & English/Russian ski instructor option",
        ru: "Помощь с прокатом снаряжения и инструктором (RU / EN)",
        tr: "Ekipman kiralama ve TR/RU/EN kayak hocası desteği",
        ky: "Жабдык ижарасы жана инструктор табууга жардам",
        ar: "مساعدة في استئجار المعدات ومدرب تزلج",
        ko: "장비 대여 및 스키 강사 연결 지원",
      },
    ],
    image: "/images/destinations/chunkurchak-hero.jpg",
    pricePerPersonUsd: 28,
    skipassEstimateKgs: 1600,
    latitude: 42.6392,
    longitude: 74.6214,
    transferFrom: "Bishkek",
  },
  {
    id: "winter-hot-springs",
    slug: "ak-suu-altyn-arashan-winter-hot-springs",
    category: "hot_springs",
    region: "Issyk-Kul",
    elevationMeters: 2150,
    seasonMonths: "Nov – Apr",
    titleI18n: {
      en: "Ak-Suu & Altyn-Arashan Snow Hot Springs",
      ru: "Зимние горячие источники Ак-Суу и Алтын-Арашан",
      tr: "Ak-Suu & Altyn-Arashan Kar Altında Kaplıcalar",
      ky: "Ак-Суу жана Алтын-Арашан кышкы ысык булактары",
      ar: "ينابيع أك-سو وألتين-أراشان الحارة وسط الثلوج",
      ko: "아크수 & 알틴 아라샨 설원 천연 노천 온천",
    },
    subtitleI18n: {
      en: "42°C Natural Radon Pools Surrounded by Deep Alpine Snow",
      ru: "Природные радоновые ванны +42°C среди заснеженных гор",
      tr: "Karlarla Çevrili +42°C Doğal Radon Kaplıca Havuzları",
      ky: "Карлуу тоолордун курчоосундагы +42°C табигый ысык булактар",
      ar: "أحواض مياه حارة طبيعية +42°م وسط الثلوج الجبلية",
      ko: "눈 덮인 알파인 계곡 속 42°C 천연 라돈 온천",
    },
    descriptionI18n: {
      en: "Unforgettable winter ritual in Karakol: soak in steaming natural geothermal mineral pools while snow falls on spruce peaks, followed by hot lagman.",
      ru: "Незабываемый зимний ритуал в Караколе: купание в дымящихся термальных бассейнах под снегопадом и горячий ужин.",
      tr: "Karakol'da unutulmaz kış ritüeli: çam ormanlarına kar yağarken buharı tüten doğal termal havuzlarda yüzme ve sıcak lagman.",
      ky: "Караколдогу унутулгус кышкы эс алуу: кар жаап турганда бууланган табигый ысык сууга түшүү жана ысык тамак.",
      ar: "تجربة شتوية لا تُنسى في كاراكول: استرخاء في الينابيع المعدنية الساخنة أثناء تساقط الثلوج.",
      ko: "눈 내리는 카라콜 소나무 숲을 바라보며 즐기는 천연 노천 온천 힐링 투어.",
    },
    includesI18n: [
      {
        en: "Round-trip 4x4 transfer from Karakol to Ak-Suu thermal pools",
        ru: "Трансфер 4x4 Каракол ↔ термальные источники Ак-Суу",
        tr: "Karakol ↔ Ak-Suu termal havuzları gidiş-dönüş 4x4 transfer",
        ky: "Каракол ↔ Ак-Суу ысык булактарына 4x4 барып-келүү",
        ar: "نقل ذهاباً وإياباً 4x4 من كاراكول إلى الينابيع الحارة",
        ko: "카라콜 ↔ 아크수 온천 왕복 4x4 이동",
      },
      {
        en: "Entry tickets to outdoor & private indoor mineral pools",
        ru: "Входные билеты в открытые и закрытые минеральные бассейны",
        tr: "Açık ve özel kapalı mineral havuz giriş biletleri",
        ky: "Ачык жана жабык минералдык бассейндерге кирүү билети",
        ar: "تذاكر الدخول للأحواض المعدنية الخارجية والخاصة",
        ko: "야외 및 프라이빗 실내 온천 입장권 포함",
      },
    ],
    image: "/images/destinations/altyn-arashan-hero.jpg",
    pricePerPersonUsd: 32,
    latitude: 42.441,
    longitude: 78.578,
    transferFrom: "Karakol",
  },
  {
    id: "winter-ala-archa-glacier",
    slug: "ala-archa-winter-snow-gorge-tour",
    category: "winter_tour",
    region: "Chuy",
    elevationMeters: 2200,
    seasonMonths: "Nov – Apr",
    titleI18n: {
      en: "Ala-Archa Frozen Gorge & Pine Snow Walk",
      ru: "Зимняя Ала-Арча — заснеженное ущелье и водопад",
      tr: "Kışlık Ala-Arça Milli Parkı & Kar Yürüyüşü",
      ky: "Кышкы Ала-Арча — карлуу капчыгай жана сейилдөө",
      ar: "محمية ألا-أرتشا الشتوية والمشي وسط الثلوج",
      ko: "겨울 알라 아르차 국립공원 설경 트레킹",
    },
    subtitleI18n: {
      en: "Half-Day Guided Snow Walk • 40 Min From Bishkek",
      ru: "Полдня в горах с гидом • 40 минут от центра Бишкека",
      tr: "Yarım Gün Rehberli Kar Yürüyüşü • Bişkek'e 40 Dk",
      ky: "Гид менен жарым күндүк кар сейили • Бишкектен 40 мүнөт",
      ar: "جولة ثلجية لنصف يوم • 40 دقيقة من بيشكيك",
      ko: "비슈케크에서 40분 • 반일 가이드 설경 산책",
    },
    descriptionI18n: {
      en: "Walk snow-dusted spruce trails beside a rushing glacier river, feed friendly alpine squirrels, and enjoy hot samovar tea in the national park.",
      ru: "Прогулка по заснеженным хвойным тропам вдоль горной реки, ручные белки и горячий чай на свежем воздухе.",
      tr: "Buzul nehri boyunca karlı çam patikalarında yürüyüş, sevimli dağ sincapları ve park içinde sıcak çay molası.",
      ky: "Тоо суусун бойлой карлуу карагай жолдорунда сейилдеп, тыйын чычкандарга жем берип, ысык чай ичиңиз.",
      ar: "مشي عبر مسارات الصنوبر الثلجية بجانب النهر الجليدي مع الشاي الساخن في المحمية الوطنية.",
      ko: "빙하 계곡을 따라 눈 쌓인 전나무 숲길을 걷고 따뜻한 차를 즐기는 반일 투어.",
    },
    includesI18n: [
      {
        en: "National Park eco-entry fee + heated vehicle round-trip",
        ru: "Экосбор нацпарка + тёплый транспорт туда и обратно",
        tr: "Milli Park giriş ücreti + ısıtmalı araçla gidiş-dönüş",
        ky: "Улуттук паркка кирүү акысы + жылуу унаа барып-келүү",
        ar: "رسوم دخول المحمية الوطنية + نقل مدفأ ذهاباً وإياباً",
        ko: "국립공원 입장료 + 난방 차량 왕복 포함",
      },
      {
        en: "Crampon spikes (microspikes) & thermos tea provided",
        ru: "Ледоходы на обувь и горячий горный чай из термоса",
        tr: "Karda kaymaz krampon + termos dağ çayı dahil",
        ky: "Тайгаланбоочу жабдык жана термосто ысык тоо чайы",
        ar: "توفير مثبتات أحذية للثلج وشاي جبلي ساخن",
        ko: "아이젠(미끄럼 방지) 및 따뜻한 산악 차 제공",
      },
    ],
    image: "/images/destinations/ala-archa-hero.jpg",
    pricePerPersonUsd: 24,
    latitude: 42.5648,
    longitude: 74.4822,
    transferFrom: "Bishkek",
  },
];
