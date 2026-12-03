import type { DestinationPreview } from "./kyrgyzstan.ts";
import type { LocalizedText } from "./schemas.ts";

/**
 * Offline Travel Kit Data (PLAN.md Phase 1 Module A)
 * 1. Regional Offline Map & GPX Bundles
 * 2. Fair Price Guide (KGS Som + USD) to protect tourists from overcharging
 * 3. Kyrgyz & Russian Offline Audio Phrasebook Cards
 * 4. Real GPX XML generator for offline navigation apps (OsmAnd, Organic Maps, Garmin)
 */

export interface OfflineRegionalPack {
  id: string;
  region: string;
  titleI18n: LocalizedText;
  descriptionI18n: LocalizedText;
  sizeMb: number;
  trailCount: number;
  destinationSlugs: readonly string[];
  includes: readonly ("vector_map" | "gpx_trails" | "water_sources" | "emergency_sos")[];
}

export const OFFLINE_REGIONAL_PACKS: readonly OfflineRegionalPack[] = [
  {
    id: "naryn-kelsuu-sonkul",
    region: "Naryn",
    titleI18n: {
      en: "Naryn, Kel-Suu & Son-Köl Pack",
      ru: "Пакет Нарын, Кель-Суу и Сон-Куль",
      tr: "Narın, Kel-Suu & Son-Köl Paketi",
      ky: "Нарын, Көл-Суу жана Соң-Көл топтому",
      ar: "حزمة نارين وكيل-سو وسون-كول",
    },
    descriptionI18n: {
      en: "Border checkpoints, 4x4 river crossings, lakeside yurt clusters, and Tash Rabat valley tracks.",
      ru: "Погранпосты, броды 4x4, юрточные лагеря у озера и треки долины Таш-Рабат.",
      tr: "Sınır kontrol noktaları, 4x4 dere geçişleri, göl kenarı yurt kampları ve Taş Rabat yolları.",
      ky: "Чек ара посттору, 4x4 суу кечүүлөрү, боз үй лагерлери жана Таш-Рабат жолдору.",
      ar: "نقاط التفتيش الحدودية، معابر الدفع الرباعي، مخيمات اليورت ومسارات تاش رباط.",
    },
    sizeMb: 92,
    trailCount: 9,
    destinationSlugs: ["kel-suu", "son-kul", "tash-rabat"],
    includes: ["vector_map", "gpx_trails", "water_sources", "emergency_sos"],
  },
  {
    id: "issykkul-karakol-alakol",
    region: "Issyk-Kul",
    titleI18n: {
      en: "Issyk-Kul, Karakol & Ala-Köl Pack",
      ru: "Пакет Иссык-Куль, Каракол и Ала-Куль",
      tr: "Issık-Göl, Karakol & Ala-Köl Paketi",
      ky: "Ысык-Көл, Каракол жана Ала-Көл топтому",
      ar: "حزمة إيسيك-كول وكاراكول وألا-كول",
    },
    descriptionI18n: {
      en: "Full Ala-Köl → Altyn-Arashan GPX trek, Sirota water spring, Jeti-Ögüz trails, and Skazka canyon pins.",
      ru: "Полный GPX-трек Ала-Куль → Алтын-Арашан, родники, Джети-Огуз и каньон Сказка.",
      tr: "Tam Ala-Köl → Altyn-Arashan GPX rotası, su kaynakları, Jeti-Ögüz ve Skazka noktaları.",
      ky: "Ала-Көл → Алтын-Арашан толук GPX треги, булактар, Жети-Өгүз жана Жомок капчыгайы.",
      ar: "مسار GPX الكامل من ألا-كول إلى ألتين-أراشان، ينابيع المياه، جيتي-أوغوز ووادي سكازكا.",
    },
    sizeMb: 118,
    trailCount: 14,
    destinationSlugs: ["ala-kol", "altyn-arashan", "skazka", "jeti-oguz", "issyk-kul"],
    includes: ["vector_map", "gpx_trails", "water_sources", "emergency_sos"],
  },
  {
    id: "bishkek-chuy-alpine",
    region: "Chuy",
    titleI18n: {
      en: "Bishkek, Ala-Archa & Köl-Tör Pack",
      ru: "Пакет Бишкек, Ала-Арча и Кёль-Тор",
      tr: "Bişkek, Ala-Arça & Köl-Tör Paketi",
      ky: "Бишкек, Ала-Арча жана Көл-Төр топтому",
      ar: "حزمة بيشكيك وألا-أرتشا وكول-تور",
    },
    descriptionI18n: {
      en: "Day hikes near Bishkek, Ak-Sai waterfall, Ratsek hut, Chunkurchak ridge, and Kegeti trailhead.",
      ru: "Однодневные походы у Бишкека: Ак-Сай, хижина Рацека, Чункурчак и Кегети.",
      tr: "Bişkek yakını günübirlik yürüyüşler: Ak-Sai şelalesi, Ratsek kulübesi, Çunkurçak ve Kegeti.",
      ky: "Бишкекке жакын жүрүштөр: Ак-Сай шаркыратмасы, Рацек, Чуңкурчак жана Кегети.",
      ar: "مسارات يوم واحد قرب بيشكيك: شلال أك-ساي، كوخ راتسيك، تشونكورتشاك وكيجيتي.",
    },
    sizeMb: 64,
    trailCount: 7,
    destinationSlugs: ["ala-archa", "chunkurchak", "kol-tor"],
    includes: ["vector_map", "gpx_trails", "water_sources"],
  },
  {
    id: "south-arslanbob-osh",
    region: "Jalal-Abad",
    titleI18n: {
      en: "Arslanbob & Southern Highlands Pack",
      ru: "Пакет Арсланбоб и Южные горы",
      tr: "Arslanbob & Güney Dağları Paketi",
      ky: "Арстанбап жана Түштүк тоолору топтому",
      ar: "حزمة أرسلانبوب والمرتفعات الجنوبية",
    },
    descriptionI18n: {
      en: "Walnut forest trails, Big & Small Waterfalls, Sacred Lake loop, and CBT village guesthouse map.",
      ru: "Тропы орехового леса, Большой и Малый водопады, Святое озеро и гостевые дома.",
      tr: "Ceviz ormanı patikaları, Büyük/Küçük Şelale, Kutsal Göl rotası ve CBT köy evleri.",
      ky: "Жаңгак токоюнун жолдору, Чоң/Кичи шаркыратма, Ыйык көл жана конок үйлөр.",
      ar: "مسارات غابة الجوز، الشلال الكبير والصغير، البحيرة المقدسة وخريطة بيوت الضيافة.",
    },
    sizeMb: 58,
    trailCount: 6,
    destinationSlugs: ["arslanbob"],
    includes: ["vector_map", "gpx_trails", "water_sources"],
  },
];

export type FairPriceCategory = "transport" | "stays" | "activities" | "essentials";

export interface FairPriceItem {
  id: string;
  category: FairPriceCategory;
  titleI18n: LocalizedText;
  fairRangeKgs: [number, number];
  unitI18n: LocalizedText;
  tipI18n: LocalizedText;
}

export const FAIR_PRICE_GUIDE: readonly FairPriceItem[] = [
  {
    id: "manas-airport-taxi",
    category: "transport",
    titleI18n: {
      en: "Manas Airport (FRU) → Bishkek Center Taxi",
      ru: "Такси Аэропорт Манас → Центр Бишкека",
      tr: "Manas Havalimanı → Bişkek Merkez Taksi",
      ky: "Манас аэропорту → Бишкек борбору такси",
      ar: "تاكسي مطار ماناس ← وسط بيشكيك",
    },
    fairRangeKgs: [900, 1400],
    unitI18n: { en: "per car", ru: "за авто", tr: "araç başı", ky: "унаага", ar: "للسيارة" },
    tipI18n: {
      en: "Use Yandex Go app or agree before boarding. Airport touts often quote 3,000+ KGS.",
      ru: "Вызывайте через Yandex Go. Зазывалы на выходе часто просят 3000+ сом.",
      tr: "Yandex Go kullanın veya binmeden anlaşın; kapıdaki taksiciler 3.000+ som isteyebilir.",
      ky: "Yandex Go аркылуу чакырыңыз. Аэропорттогу айдоочулар 3000+ сом сурашы мүмкүн.",
      ar: "استخدم تطبيق Yandex Go أو اتفق قبل الركوب؛ سائقو المطار يطلبون أحياناً أكثر من 3,000 سوم.",
    },
  },
  {
    id: "marshrutka-karakol",
    category: "transport",
    titleI18n: {
      en: "Bishkek → Karakol Shared Marshrutka",
      ru: "Маршрутка Бишкек → Каракол",
      tr: "Bişkek → Karakol Marshrutka (Minibüs)",
      ky: "Бишкек → Каракол маршрутка",
      ar: "حافلة مشتركة بيشكيك ← كاراكول",
    },
    fairRangeKgs: [500, 650],
    unitI18n: { en: "per seat", ru: "за место", tr: "kişi başı", ky: "бир орунга", ar: "للمقعد" },
    tipI18n: {
      en: "Departs from Bishkek New Bus Station every 30–40 min. Shared sedan taxi is 900–1,200 KGS/seat.",
      ru: "Отправляется с автовокзала каждые 30–40 мин. Попутное такси — 900–1200 сом/место.",
      tr: "Bişkek otogarından 30–40 dakikada bir kalkar. Paylaşımlı sedan taksi kişi başı 900–1.200 som.",
      ky: "Автобекеттен ар 30–40 мүнөттө жөнөйт. Жеңил такси орун башына 900–1200 сом.",
      ar: "تنطلق كل 30–40 دقيقة من محطة الحافلات. التاكسي المشترك 900–1,200 سوم للمقعد.",
    },
  },
  {
    id: "uaz-altyn-arashan",
    category: "transport",
    titleI18n: {
      en: "Karakol → Altyn-Arashan Soviet UAZ 4x4",
      ru: "УАЗ 4x4 Каракол → Алтын-Арашан",
      tr: "Karakol → Altyn-Arashan UAZ 4x4 Araç",
      ky: "Каракол → Алтын-Арашан УАЗ 4x4",
      ar: "سيارة UAZ 4x4 كاراكول ← ألتين-أراشان",
    },
    fairRangeKgs: [6000, 8000],
    unitI18n: { en: "round-trip vehicle", ru: "авто туда-обратно", tr: "gidiş-dönüş araç", ky: "барып-келүү унаа", ar: "السيارة ذهاباً وإياباً" },
    tipI18n: {
      en: "Fits 5–6 hikers. Split the cost in SaparGo Shared 4x4 to pay ~$15–$20 per person.",
      ru: "Вмещает 5–6 человек. Делите поездку в SaparGo 4x4 и платите ~$15–20 с человека.",
      tr: "5–6 kişi alır. SaparGo Ortak 4x4 ile bölüşünce kişi başı ~$15–20'a gelir.",
      ky: "5–6 киши батат. SaparGo аркылуу бөлүшсөңүз киши башына ~$15–20 болот.",
      ar: "تتسع لـ 5–6 أشخاص. شاركها عبر SaparGo لتدفع نحو 15–20 دولاراً للشخص.",
    },
  },
  {
    id: "yurt-camp-night",
    category: "stays",
    titleI18n: {
      en: "Lakeside Yurt Stay (Dinner + Breakfast)",
      ru: "Ночь в юрте у озера (ужин + завтрак)",
      tr: "Göl Kenarı Yurt Konaklama (Akşam + Kahvaltı)",
      ky: "Көл жээгинде боз үй (кечки тамак + эртең мененки)",
      ar: "إقامة ليلة في يورت (عشاء + إفطار)",
    },
    fairRangeKgs: [2200, 3500],
    unitI18n: { en: "per person / night", ru: "чел. / ночь", tr: "kişi / gece", ky: "киши / түн", ar: "للشخص / ليلة" },
    tipI18n: {
      en: "Always confirm heated stove, blanket layers, and toilet/shower setup before sunset.",
      ru: "Уточните наличие печки, тёплых одеял и душа заранее — ночью у Сон-Куля бывает +2°C.",
      tr: "Gün batmadan soba, yorgan katmanı ve sıcak su/tuvalet durumunu mutlaka teyit edin.",
      ky: "Күн батканга чейин меш, жылуу жууркан жана душ бар-жогун тактап алыңыз.",
      ar: "تأكد دائماً من وجود مدفأة وبطانيات دافئة وتفاصيل الحمام قبل غروب الشمس.",
    },
  },
  {
    id: "horse-rental-day",
    category: "activities",
    titleI18n: {
      en: "Guided Horseback Riding (Son-Köl / Kel-Suu)",
      ru: "Конная прогулка с гидом (Сон-Куль / Кель-Суу)",
      tr: "Rehberli At Kiralama (Son-Köl / Kel-Suu)",
      ky: "Гид менен ат минүү (Соң-Көл / Көл-Суу)",
      ar: "ركوب الخيل مع مرشد (سون-كول / كيل-سو)",
    },
    fairRangeKgs: [1500, 2500],
    unitI18n: { en: "per horse / day", ru: "лошадь / день", tr: "at / gün", ky: "ат / күн", ar: "للحصان / يوم" },
    tipI18n: {
      en: "Local horse guide is typically an extra 1,500–2,000 KGS/day shared across the whole group.",
      ru: "Услуги конного гида обычно +1500–2000 сом/день на всю группу.",
      tr: "Yerel at rehberi genelde tüm grup için günlük ek 1.500–2.000 somdur.",
      ky: "Ат гидинин акысы бүт топко кошумча күнүнө 1500–2000 сом.",
      ar: "المرشد المحلي يكلف عادةً 1,500–2,000 سوم إضافية يومياً تُقسم على المجموعة كلها.",
    },
  },
  {
    id: "kelsuu-boat-ride",
    category: "activities",
    titleI18n: {
      en: "Kel-Suu Motor Boat Canyon Ride",
      ru: "Прогулка на лодке по озеру Кель-Суу",
      tr: "Kel-Suu Gölü Tekne Turu",
      ky: "Көл-Суу көлүндө кайык менен сейилдөө",
      ar: "جولة بالقارب في بحيرة كيل-سو",
    },
    fairRangeKgs: [800, 1200],
    unitI18n: { en: "per person", ru: "с человека", tr: "kişi başı", ky: "киши башына", ar: "للشخص" },
    tipI18n: {
      en: "Bring cash in KGS Som — zero card terminals or mobile signal at Kok-Kiya valley.",
      ru: "Берите наличные сомы — в долине Кок-Кыя нет связи и терминалов.",
      tr: "Yanınızda mutlaka nakit Kırgız Somu olsun — vadide ne POS ne de telefon çekiyor.",
      ky: "Накталай сом ала жүрүңүз — Көк-Кыя өрөөнүндө байланыш жана терминал жок.",
      ar: "احمل نقوداً بعملة السوم — لا توجد شبكات اتصال أو أجهزة بطاقات في الوادي.",
    },
  },
  {
    id: "sim-card-tourist",
    category: "essentials",
    titleI18n: {
      en: "Local SIM Card (O! / Beeline / Mega — 30 GB)",
      ru: "Местная SIM-карта (O! / Beeline / Mega — 30 ГБ)",
      tr: "Yerel SIM Kart (O! / Beeline / Mega — 30 GB)",
      ky: "Жергиликтүү SIM карта (O! / Beeline / Mega)",
      ar: "شريحة اتصال محلية (O! / Beeline — 30 غيغابايت)",
    },
    fairRangeKgs: [350, 600],
    unitI18n: { en: "per month", ru: "в месяц", tr: "aylık", ky: "айына", ar: "شهرياً" },
    tipI18n: {
      en: "O! and Mega have the best rural highway coverage; remember signal drops completely in high passes.",
      ru: "O! и Mega лучше ловят в регионах, но на высокогорных перевалах связи нет — качайте офлайн-карты.",
      tr: "O! ve Mega taşrada en iyi çeken operatörlerdir; yüksek geçitlerde yine de offline harita şarttır.",
      ky: "O! жана Mega аймактарда жакшы тартат, бирок бийик ашууларда оффлайн карта керек.",
      ar: "تغطي O! وMega الطرق الريفية جيداً، لكن الإشارة تنقطع في الممرات العالية لذا حمّل الخرائط أوفلاين.",
    },
  },
];

export type PhraseCategory = "greetings" | "transport" | "bargaining" | "stays" | "emergency";

export interface OfflinePhraseCard {
  id: string;
  category: PhraseCategory;
  meaningI18n: LocalizedText;
  kyrgyz: string;
  kyrgyzPhonetic: string;
  russian: string;
  russianPhonetic: string;
}

export const PHRASE_CARDS: readonly OfflinePhraseCard[] = [
  {
    id: "hello",
    category: "greetings",
    meaningI18n: {
      en: "Hello / Peace be upon you",
      ru: "Здравствуйте / Мир вам",
      tr: "Merhaba / Selamün aleyküm",
      ky: "Саламатсызбы",
      ar: "مرحباً / السلام عليكم",
    },
    kyrgyz: "Саламатсызбы!",
    kyrgyzPhonetic: "Sa-la-mat-syz-by!",
    russian: "Здравствуйте!",
    russianPhonetic: "Zdrast-vuy-te!",
  },
  {
    id: "thank-you",
    category: "greetings",
    meaningI18n: {
      en: "Thank you very much",
      ru: "Большое спасибо",
      tr: "Çok teşekkür ederim",
      ky: "Чоң рахмат",
      ar: "شكراً جزيلاً",
    },
    kyrgyz: "Чоң рахмат!",
    kyrgyzPhonetic: "Chong rakh-mat!",
    russian: "Большое спасибо!",
    russianPhonetic: "Bol-sho-ye spa-si-bo!",
  },
  {
    id: "how-much",
    category: "bargaining",
    meaningI18n: {
      en: "How much does this cost?",
      ru: "Сколько это стоит?",
      tr: "Bunun fiyatı ne kadar?",
      ky: "Бул канча турат?",
      ar: "كم سعر هذا؟",
    },
    kyrgyz: "Бул канча турат?",
    kyrgyzPhonetic: "Bul kan-cha tu-rat?",
    russian: "Сколько это стоит?",
    russianPhonetic: "Skol-ko e-to sto-it?",
  },
  {
    id: "fair-price",
    category: "bargaining",
    meaningI18n: {
      en: "Can we agree on a fair price?",
      ru: "Можно немного дешевле?",
      tr: "Biraz indirim yapabilir misiniz?",
      ky: "Кичине арзандатып бересизби?",
      ar: "هل يمكن تخفيض السعر قليلاً؟",
    },
    kyrgyz: "Кичине арзандатып бересизби?",
    kyrgyzPhonetic: "Ki-chi-ne ar-zan-da-typ be-re-siz-bi?",
    russian: "Можно немного дешевле?",
    russianPhonetic: "Mozh-no nem-no-go de-shev-le?",
  },
  {
    id: "road-open",
    category: "transport",
    meaningI18n: {
      en: "Is the mountain road open for 4x4?",
      ru: "Горная дорога открыта для 4x4?",
      tr: "Dağ yolu 4x4 araç için açık mı?",
      ky: "Тоо жолу 4x4 унаага ачыкпы?",
      ar: "هل الطريق الجبلي مفتوح للدفع الرباعي؟",
    },
    kyrgyz: "Тоо жолу 4x4 унаага ачыкпы?",
    kyrgyzPhonetic: "Too jo-lu 4x4 u-naa-ga a-chyk-py?",
    russian: "Горная дорога открыта для 4x4?",
    russianPhonetic: "Gor-na-ya do-ro-ga ot-kry-ta dlya 4x4?",
  },
  {
    id: "stop-photo",
    category: "transport",
    meaningI18n: {
      en: "Please stop here for a photo",
      ru: "Остановите здесь для фото, пожалуйста",
      tr: "Fotoğraf için burada durabilir miyiz?",
      ky: "Сүрөткө түшкөнгө токтоп коёсузбу?",
      ar: "توقف هنا للتصوير من فضلك",
    },
    kyrgyz: "Сүрөткө түшкөнгө токтоп коёсузбу?",
    kyrgyzPhonetic: "Su-rot-ko tush-kon-go tok-top ko-yo-suz-bu?",
    russian: "Остановите здесь для фото, пожалуйста.",
    russianPhonetic: "Os-ta-no-vi-te zdes dlya fo-to, po-zha-luys-ta.",
  },
  {
    id: "yurt-available",
    category: "stays",
    meaningI18n: {
      en: "Do you have space in a yurt tonight?",
      ru: "Есть свободные места в юрте на сегодня?",
      tr: "Bu gece yurtta boş yeriniz var mı?",
      ky: "Бүгүн түнгө боз үйдө бош орун барбы?",
      ar: "هل يوجد مكان متاح في اليورت الليلة؟",
    },
    kyrgyz: "Бүгүн түнгө боз үйдө бош орун барбы?",
    kyrgyzPhonetic: "Bu-gun tun-go boz uy-do bosh o-run bar-by?",
    russian: "Есть свободные места в юрте на сегодня?",
    russianPhonetic: "Yest svo-bod-ny-ye mes-ta v yur-te na se-vod-nya?",
  },
  {
    id: "hot-tea",
    category: "stays",
    meaningI18n: {
      en: "Hot tea and drinking water, please",
      ru: "Горячий чай и питьевую воду, пожалуйста",
      tr: "Sıcak çay ve içme suyu alabilir miyiz?",
      ky: "Ысык чай жана ичүүчү суу бериңизчи",
      ar: "شاي ساخن ومياه شرب من فضلك",
    },
    kyrgyz: "Ысык чай жана ичүүчү суу бериңизчи.",
    kyrgyzPhonetic: "Y-syk chay ja-na ich-uu-chu suu be-ri-ngiz-chi.",
    russian: "Горячий чай и питьевую воду, пожалуйста.",
    russianPhonetic: "Go-rya-chiy chay i pit-ye-vu-yu vo-du, po-zha-luys-ta.",
  },
  {
    id: "border-permit",
    category: "emergency",
    meaningI18n: {
      en: "Here is my official Border Permit and passport",
      ru: "Вот мой официальный погранпропуск и паспорт",
      tr: "İşte resmi Sınır İznim ve pasaportum",
      ky: "Мына менин расмий чек ара уруксатым жана паспортум",
      ar: "إليك تصريح الحدود الرسمي وجواز سفري",
    },
    kyrgyz: "Мына менин чек ара уруксатым жана паспортум.",
    kyrgyzPhonetic: "My-na me-nin chek a-ra u-ruk-sa-tym ja-na pas-por-tum.",
    russian: "Вот мой пограничный пропуск и паспорт.",
    russianPhonetic: "Vot moy po-gra-nich-ny pro-pusk i pas-port.",
  },
  {
    id: "need-help",
    category: "emergency",
    meaningI18n: {
      en: "I need help / Please call rescue (112)",
      ru: "Мне нужна помощь / Вызовите МЧС (112)",
      tr: "Yardıma ihtiyacım var / Lütfen 112'yi arayın",
      ky: "Мага жардам керек / 112ге чалыңызчы",
      ar: "أحتاج إلى مساعدة / اتصل بالطوارئ 112",
    },
    kyrgyz: "Мага жардам керек! 112ге чалыңызчы!",
    kyrgyzPhonetic: "Ma-ga jar-dam ke-rek! 112-ge cha-ly-ngyz-chy!",
    russian: "Мне нужна помощь! Позвоните 112!",
    russianPhonetic: "Mne nuzh-na po-moshch! Poz-vo-ni-te 112!",
  },
];

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Generates a standards-compliant GPX 1.1 XML file for offline GPS apps
 * (OsmAnd, Organic Maps, Gaia GPS, Garmin) from a DestinationPreview.
 */
export function generateDestinationGpx(destination: DestinationPreview): string {
  const waypointsXml = destination.waypoints
    .map(
      (wp) => `  <wpt lat="${wp.latitude.toFixed(6)}" lon="${wp.longitude.toFixed(6)}">
    <ele>${wp.elevationMeters}</ele>
    <name>${escapeXml(wp.name)}</name>
    <type>${escapeXml(wp.kind)}</type>
  </wpt>`,
    )
    .join("\n");

  const trackPointsXml = [
    ...destination.waypoints,
    {
      name: destination.nameI18n.en,
      kind: "viewpoint" as const,
      latitude: destination.latitude,
      longitude: destination.longitude,
      elevationMeters: destination.elevationMeters,
    },
  ]
    .map(
      (pt) => `      <trkpt lat="${pt.latitude.toFixed(6)}" lon="${pt.longitude.toFixed(6)}">
        <ele>${pt.elevationMeters}</ele>
      </trkpt>`,
    )
    .join("\n");

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="SaparGo Offline Travel Kit" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata>
    <name>${escapeXml(`SaparGo — ${destination.nameI18n.en}`)}</name>
    <desc>${escapeXml(destination.summaryI18n.en)}</desc>
  </metadata>
${waypointsXml}
  <trk>
    <name>${escapeXml(destination.nameI18n.en)} Route</name>
    <trkseg>
${trackPointsXml}
    </trkseg>
  </trk>
</gpx>
`;
}
