import type { LocalizedText } from "./schemas.ts";

/**
 * Phase 2 Catalog (PLAN.md Modules E, F, G):
 * - Module E: Verified Yurt Camps & CBT Guesthouses (Son-Köl, Kel-Suu, Issyk-Kul South)
 * - Module F: Authentic Local Experiences (Horseback, Eagle Hunt, Shyrdak, Family Dinner)
 * - Module G: High-Margin All-in-One Combo Packages
 * - 2GIS Deep Link & Google Maps navigation helpers (zero map tile cost!)
 */

export type StayRegionKey = "Naryn" | "Issyk-Kul";

export interface YurtAmenities {
  heatedStove: boolean;
  hotShower: boolean;
  westernToilet: boolean;
  electricitySolar: boolean;
  mealsIncluded: boolean;
  wifiAvailable: boolean;
}

export interface YurtCampItem {
  id: string;
  slug: string;
  region: StayRegionKey;
  destinationSlug: string;
  nameI18n: LocalizedText;
  locationI18n: LocalizedText;
  descriptionI18n: LocalizedText;
  honestNoteI18n: LocalizedText;
  image: string;
  pricePerPersonUsd: number;
  commissionRate: number;
  maxGuestsPerYurt: number;
  elevationMeters: number;
  latitude: number;
  longitude: number;
  rating: number;
  reviewCount: number;
  hostName: string;
  amenities: YurtAmenities;
}

export interface LocalExperienceItem {
  id: string;
  slug: string;
  category: "horse_trek" | "eagle_hunt" | "workshop" | "dinner";
  region: StayRegionKey;
  nameI18n: LocalizedText;
  durationI18n: LocalizedText;
  descriptionI18n: LocalizedText;
  image: string;
  pricePerPersonUsd: number;
  commissionRate: number;
  latitude: number;
  longitude: number;
  hostName: string;
  rating: number;
}

export interface ComboPackageItem {
  id: string;
  slug: string;
  region: StayRegionKey;
  days: number;
  titleI18n: LocalizedText;
  subtitleI18n: LocalizedText;
  includesI18n: LocalizedText[];
  image: string;
  pricePerPersonUsd: number;
  regularPriceUsd: number;
  commissionRate: number;
  includesBorderPermit: boolean;
  latitude: number;
  longitude: number;
}

/**
 * Builds a universal 2GIS Kyrgyzstan navigation URL centered and zoomed on the exact GPS pin.
 * When a place label/search query is provided (e.g. "Озеро Кель-Суу"), 2GIS opens the exact
 * place search centered at zoom 13 instead of falling back to the broader district (e.g. At-Bashy).
 */
export function build2GisUrl(
  latitude: number,
  longitude: number,
  placeQuery?: string,
): string {
  const lat = latitude.toFixed(6);
  const lon = longitude.toFixed(6);
  const trimmed = placeQuery?.trim();
  if (trimmed) {
    return `https://2gis.kg/search/${encodeURIComponent(trimmed)}?m=${lon}%2C${lat}%2F13`;
  }
  return `https://2gis.kg/geo/${lon},${lat}?m=${lon}%2C${lat}%2F14`;
}

/**
 * Builds a fallback Google Maps pin URL for international travelers.
 */
export function buildGoogleMapsUrl(latitude: number, longitude: number): string {
  return `https://www.google.com/maps/search/?api=1&query=${latitude.toFixed(6)},${longitude.toFixed(6)}`;
}

export interface StayBookingQuote {
  guests: number;
  nights: number;
  unitPriceUsd: number;
  totalUsd: number;
  depositOnlineUsd: number;
  payHostOnArrivalUsd: number;
  commissionRate: number;
}

export function calculateStayQuote(params: {
  pricePerPersonUsd: number;
  guests: number;
  nights: number;
  commissionRate?: number;
}): StayBookingQuote {
  const guests = Math.max(1, Math.floor(params.guests));
  const nights = Math.max(1, Math.floor(params.nights));
  const commissionRate = params.commissionRate ?? 0.15;
  const totalUsd = Math.round(params.pricePerPersonUsd * guests * nights);
  const depositOnlineUsd = Math.max(5, Math.round(totalUsd * commissionRate));
  const payHostOnArrivalUsd = Math.max(0, totalUsd - depositOnlineUsd);

  return {
    guests,
    nights,
    unitPriceUsd: params.pricePerPersonUsd,
    totalUsd,
    depositOnlineUsd,
    payHostOnArrivalUsd,
    commissionRate,
  };
}

export const VERIFIED_YURT_CAMPS: readonly YurtCampItem[] = [
  {
    id: "yurt-sonkul-batai",
    slug: "son-kul-batai-aral-yurts",
    region: "Naryn",
    destinationSlug: "son-kul",
    nameI18n: {
      en: "Batai Aral Lakeside Yurt Camp",
      ru: "Юрточный лагерь Батай-Арал (Сон-Куль)",
      tr: "Batai Aral Göl Kenarı Yurt Kampı",
      ky: "Батай-Арал боз үй лагери (Соң-Көл)",
      ar: "مخيم يورت باتاي أرال على ضفاف سون-كول",
    },
    locationI18n: {
      en: "Son-Köl North-West Shore • 3,016 m",
      ru: "Северо-западный берег Сон-Куля • 3016 м",
      tr: "Son-Köl Kuzeybatı Kıyısı • 3.016 m",
      ky: "Соң-Көлдүн түндүк-батыш жээги • 3016 м",
      ar: "الشاطئ الشمالي الغربي لسون-كول • 3,016 م",
    },
    descriptionI18n: {
      en: "Authentic family-run nomadic yurts steps from Son-Köl lake with wood-heated stoves, thick felt shyrdaks, and homemade dinner & breakfast.",
      ru: "Семейные юрты у самой воды Сон-Куля: печка на дровах, тёплые шырдаки, домашний ужин и завтрак.",
      tr: "Son-Köl kıyısına birkaç adım mesafede aile işletmesi geleneksel yurtlar; odun sobası, kalın şırdaklar, akşam yemeği ve kahvaltı dahil.",
      ky: "Соң-Көлдүн жээгиндеги үй-бүлөлүк боз үйлөр: жылуу меш, шырдактар, үй тамагы (кечки жана эртең мененки) кирет.",
      ar: "خيام يورت عائلية أصيلة على ضفاف بحيرة سون-كول مع مدفأة حطب وعشاء وإفطار منزلي.",
    },
    honestNoteI18n: {
      en: "Honest info: Heated wood stove & solar phone charging inside dining yurt; clean outdoor eco-toilet (no private shower at 3,016 m).",
      ru: "Честно: печка топится вечером, зарядка от солнечных панелей в юрте-столовой; чистый уличный эко-туалет, душа нет (3016 м).",
      tr: "Dürüst bilgi: Akşam soba yakılır, yemek yurtunda güneş enerjili şarj var; temiz dış eko-tuvalet, 3.016 m'de sıcak duş yoktur.",
      ky: "Так маалымат: кечинде меш жагылат, ашкана боз үйдө күн батареясынан кубаттоо бар; таза сырткы даараткана, душ жок (3016 м).",
      ar: "معلومة صريحة: مدفأة حطب وشحن شمسي في خيمة الطعام؛ دورة مياه خارجية نظيفة ولا يوجد دش على ارتفاع 3,016 م.",
    },
    image: "/images/destinations/son-kul-card.jpg",
    pricePerPersonUsd: 38,
    commissionRate: 0.15,
    maxGuestsPerYurt: 4,
    elevationMeters: 3016,
    latitude: 41.8428,
    longitude: 75.1342,
    rating: 4.9,
    reviewCount: 42,
    hostName: "Aigul & Talant",
    amenities: {
      heatedStove: true,
      hotShower: false,
      westernToilet: false,
      electricitySolar: true,
      mealsIncluded: true,
      wifiAvailable: false,
    },
  },
  {
    id: "yurt-kelsuu-kokkiya",
    slug: "kok-kiya-kelsuu-yurt-camp",
    region: "Naryn",
    destinationSlug: "kel-suu",
    nameI18n: {
      en: "Kök-Kiya Valley Yurt Camp (Kel-Suu)",
      ru: "Юрточный лагерь Кёк-Кыя (Кель-Суу)",
      tr: "Kök-Kıya Vadisi Yurt Kampı (Kel-Suu)",
      ky: "Көк-Кыя өрөөнүндөгү боз үйлөр (Көл-Суу)",
      ar: "مخيم يورت وادي كوك-كيا (كيل-سو)",
    },
    locationI18n: {
      en: "Kök-Kiya Valley • 8 km to Kel-Suu Lake",
      ru: "Долина Кёк-Кыя • 8 км до озера Кель-Суу",
      tr: "Kök-Kıya Vadisi • Kel-Suu Gölü'ne 8 km",
      ky: "Көк-Кыя өрөөнү • Көл-Сууга 8 км",
      ar: "وادي كوك-كيا • 8 كم من بحيرة كيل-سو",
    },
    descriptionI18n: {
      en: "Closest verified base camp to Kel-Suu Canyon Lake with warm iron stoves, horse rentals to the canyon, and hearty hot lagman dinner.",
      ru: "Ближайший проверенный лагерь к озеру Кель-Суу: тёплые печки, аренда лошадей до каньона и горячий ужин.",
      tr: "Kel-Suu Kanyon Gölü'ne en yakın doğrulanmış ana kamp; sıcak sobalı yurtlar, kanyona at kiralama ve sıcak akşam yemeği.",
      ky: "Көл-Сууга эң жакын текшерилген боз үй лагери: жылуу меш, көлгө ат ижарасы жана ысык тамак.",
      ar: "أقرب مخيم معتمد لبحيرة كيل-سو مع مدافئ دافئة وتأجير خيول للوادي وعشاء ساخن.",
    },
    honestNoteI18n: {
      en: "Honest info: Zero mobile signal; border permit required before arrival. Hot washbasin & generator power 19:00–22:00.",
      ru: "Честно: связи нет совсем, обязателен погранпропуск заранее. Генератор работает с 19:00 до 22:00, баня по запросу.",
      tr: "Dürüst bilgi: Telefon hiç çekmez, gelmeden Sınır İzni şarttır. 19:00–22:00 arası jeneratör ve istek üzerine sıcak banya.",
      ky: "Так маалымат: байланыш такыр жок, чек ара уруксаты алдын ала керек. 19:00–22:00 генератор иштейт.",
      ar: "معلومة صريحة: لا توجد إشارة اتصال، التصريح الحدودي إلزامي مسبقاً. الكهرباء من 19:00 إلى 22:00.",
    },
    image: "/images/destinations/kel-suu-card.jpg",
    pricePerPersonUsd: 45,
    commissionRate: 0.15,
    maxGuestsPerYurt: 4,
    elevationMeters: 3340,
    latitude: 40.742,
    longitude: 76.351,
    rating: 4.8,
    reviewCount: 31,
    hostName: "Bakyt & Family",
    amenities: {
      heatedStove: true,
      hotShower: true,
      westernToilet: false,
      electricitySolar: true,
      mealsIncluded: true,
      wifiAvailable: false,
    },
  },
  {
    id: "yurt-issykkul-tong",
    slug: "issyk-kul-south-beach-yurts",
    region: "Issyk-Kul",
    destinationSlug: "issyk-kul",
    nameI18n: {
      en: "Tong Wild Shore Eco-Yurts (Issyk-Kul)",
      ru: "Эко-юрты Тонг на южном берегу Иссык-Куля",
      tr: "Tong Sahil Eko-Yurt Kampı (Issık-Göl)",
      ky: "Тоң жээгиндеги эко-боз үйлөр (Ысык-Көл)",
      ar: "مخيم يورت تونغ البيئي (إيسيك-كول)",
    },
    locationI18n: {
      en: "Bokonbayevo / Tong Beach • 1,609 m",
      ru: "Боконбаево / пляж Тонг • 1609 м",
      tr: "Bokonbayevo / Tong Sahili • 1.609 m",
      ky: "Бөкөнбаев / Тоң жээги • 1609 м",
      ar: "بوكونباييفو / شاطئ تونغ • 1,609 م",
    },
    descriptionI18n: {
      en: "Comfort lakeside yurts with private sandy beach, hot showers, flushing toilets, Wi-Fi, and sunset views over snow-capped Tian Shan peaks.",
      ru: "Комфортные юрты на диком пляже Иссык-Куля: горячий душ, европейские туалеты, Wi-Fi и закаты над Тянь-Шанем.",
      tr: "Issık-Göl güney kıyısında özel kumsal, sıcak duş, alafranga tuvalet, Wi-Fi ve Tanrı Dağları gün batımı manzaralı konforlu yurtlar.",
      ky: "Ысык-Көлдүн жээгиндеги ыңгайлуу боз үйлөр: ысык душ, заманбап даараткана, Wi-Fi жана кумдуу жээк.",
      ar: "خيام يورت مريحة على شاطئ إيسيك-كول مع دش ساخن ودورات مياه حديثة وواي فاي.",
    },
    honestNoteI18n: {
      en: "Honest info: Full 24/7 electricity, hot showers, modern western toilets, and 4G signal. Ideal for families & first night outside Bishkek.",
      ru: "Честно: 24/7 электричество, горячий душ, современные туалеты и 4G. Идеально для семей с детьми.",
      tr: "Dürüst bilgi: 7/24 elektrik, sıcak duş, modern tuvalet ve 4G çekimi mevcut. Aileler için en konforlu yurt deneyimi.",
      ky: "Так маалымат: 24/7 электр жарыгы, ысык душ, заманбап даараткана жана 4G бар. Үй-бүлөлөр үчүн эң ыңгайлуу.",
      ar: "معلومة صريحة: كهرباء 24/7 ودش ساخن ودورات مياه حديثة وتغطية 4G. مثالي للعائلات.",
    },
    image: "/images/destinations/issyk-kul-card.jpg",
    pricePerPersonUsd: 42,
    commissionRate: 0.15,
    maxGuestsPerYurt: 4,
    elevationMeters: 1609,
    latitude: 42.179,
    longitude: 77.081,
    rating: 4.9,
    reviewCount: 64,
    hostName: "Nargiza (CBT Bokonbayevo)",
    amenities: {
      heatedStove: true,
      hotShower: true,
      westernToilet: true,
      electricitySolar: true,
      mealsIncluded: true,
      wifiAvailable: true,
    },
  },
  {
    id: "yurt-altyn-arashan",
    slug: "altyn-arashan-hot-springs-yurts",
    region: "Issyk-Kul",
    destinationSlug: "altyn-arashan",
    nameI18n: {
      en: "Altyn-Arashan Hot Springs Yurt Lodge",
      ru: "Юрты у горячих источников Алтын-Арашан",
      tr: "Altyn-Arashan Kaplıca Yurt & Dağ Evi",
      ky: "Алтын-Арашан ысык булак боз үйлөрү",
      ar: "مخيم يورت ينابيع ألتين-أراشان الحارة",
    },
    locationI18n: {
      en: "Altyn-Arashan Valley (Karakol) • 2,600 m",
      ru: "Долина Алтын-Арашан (Каракол) • 2600 м",
      tr: "Altyn-Arashan Vadisi (Karakol) • 2.600 m",
      ky: "Алтын-Арашан өрөөнү (Каракол) • 2600 м",
      ar: "وادي ألتين-أراشان (كاراكول) • 2,600 م",
    },
    descriptionI18n: {
      en: "Cozy alpine yurts and timber cabins steps from natural radon geothermal hot spring pools after the Ala-Köl glacier trek.",
      ru: "Уютные юрты и домики в шаге от природных термальных ванн — лучший отдых после трека на озеро Ала-Куль.",
      tr: "Ala-Köl yürüyüşünden sonra doğal jeotermal kaplıca havuzlarına yürüme mesafesinde sıcak yurtlar ve ahşap odalar.",
      ky: "Ала-Көл жүрүшүнөн кийин эс алуу үчүн табигый ысык булактардын жанындагы жылуу боз үйлөр.",
      ar: "خيام يورت دافئة وأكواخ خشبية على خطوات من الينابيع الحارة الطبيعية بعد مسار ألا-كول.",
    },
    honestNoteI18n: {
      en: "Honest info: Natural indoor hot-spring bath included for guests; solar electricity until 23:00, outdoor clean toilets.",
      ru: "Честно: природная горячая ванна включена для гостей; электричество до 23:00, уличные туалеты.",
      tr: "Dürüst bilgi: Misafirlere doğal kaplıca havuzu dahil; 23:00'e kadar güneş enerjili elektrik, temiz dış tuvalet.",
      ky: "Так маалымат: коноктор үчүн табигый ысык булак кирет; 23:00гө чейин жарык, сырткы таза даараткана.",
      ar: "معلومة صريحة: يشمل الدخول لحوض الينابيع الحارة؛ كهرباء شمسية حتى 23:00 ودورات مياه خارجية نظيفة.",
    },
    image: "/images/destinations/altyn-arashan-card.jpg",
    pricePerPersonUsd: 36,
    commissionRate: 0.15,
    maxGuestsPerYurt: 4,
    elevationMeters: 2600,
    latitude: 42.3756,
    longitude: 78.6119,
    rating: 4.9,
    reviewCount: 53,
    hostName: "Elaman (Karakol)",
    amenities: {
      heatedStove: true,
      hotShower: true,
      westernToilet: false,
      electricitySolar: true,
      mealsIncluded: true,
      wifiAvailable: false,
    },
  },
  {
    id: "yurt-tash-rabat",
    slug: "tash-rabat-silk-road-yurts",
    region: "Naryn",
    destinationSlug: "tash-rabat",
    nameI18n: {
      en: "Tash Rabat Silk Road Yurt Valley",
      ru: "Юрточный лагерь у Таш-Рабата",
      tr: "Taş Rabat İpek Yolu Yurt Vadisi",
      ky: "Таш-Рабат Жибек Жолу боз үйлөрү",
      ar: "مخيم يورت طريق الحرير في تاش رباط",
    },
    locationI18n: {
      en: "Tash Rabat Gorge • 3,200 m",
      ru: "Ущелье Таш-Рабат • 3200 м",
      tr: "Taş Rabat Vadisi • 3.200 m",
      ky: "Таш-Рабат капчыгайы • 3200 м",
      ar: "وادي تاش رباط • 3,200 م",
    },
    descriptionI18n: {
      en: "Sleep 300 meters from the 15th-century stone caravanserai with heated yurts, hot banya sauna, and quiet alpine river views.",
      ru: "Ночёвка в 300 метрах от караван-сарая XV века: тёплые юрты с печкой, горячая баня и горная река.",
      tr: "15. yüzyıl taş kervansarayına 300 metre mesafede sobalı yurtlar, sıcak banya ve dere kenarı huzuru.",
      ky: "XV кылымдагы кербен сарайдан 300 метр алыстыктагы жылуу боз үйлөр жана ысык мончо.",
      ar: "إقامة على بُعد 300 متر من خان القرن الخامس عشر مع خيام دافئة وساونا ساخنة.",
    },
    honestNoteI18n: {
      en: "Honest info: Heated stove, hot banya shower, western toilet block, electricity until 23:00. Cold nights even in July (+3°C).",
      ru: "Честно: печка, горячая баня, европейский туалет, свет до 23:00. Ночью даже в июле +3°C.",
      tr: "Dürüst bilgi: Soba, sıcak banya duşu, modern tuvalet, 23:00'e kadar elektrik. Temmuzda bile gece +3°C olabilir.",
      ky: "Так маалымат: меш, ысык мончо, заманбап даараткана, 23:00гө чейин жарык. Июлда да түнү салкын (+3°C).",
      ar: "معلومة صريحة: مدفأة وحمام ساخن ودورات مياه حديثة؛ الأجواء باردة ليلاً حتى في الصيف.",
    },
    image: "/images/destinations/tash-rabat-card.jpg",
    pricePerPersonUsd: 40,
    commissionRate: 0.15,
    maxGuestsPerYurt: 4,
    elevationMeters: 3200,
    latitude: 40.8244,
    longitude: 75.2917,
    rating: 4.8,
    reviewCount: 27,
    hostName: "Marat (At-Bashi)",
    amenities: {
      heatedStove: true,
      hotShower: true,
      westernToilet: true,
      electricitySolar: true,
      mealsIncluded: true,
      wifiAvailable: false,
    },
  },
];

export const LOCAL_EXPERIENCES: readonly LocalExperienceItem[] = [
  {
    id: "exp-sonkul-horse",
    slug: "son-kul-guided-horseback-trek",
    category: "horse_trek",
    region: "Naryn",
    nameI18n: {
      en: "Son-Köl Alpine Horseback Ride with Local Guide",
      ru: "Конная прогулка по Сон-Кулю с местным гидом",
      tr: "Son-Köl Yaylası Rehberli At Turu",
      ky: "Соң-Көл жайлоосунда гид менен ат минүү",
      ar: "جولة ركوب خيل جبلية في سون-كول مع مرشد",
    },
    durationI18n: {
      en: "Full Day (5–6 hours)",
      ru: "Полный день (5–6 часов)",
      tr: "Tam Gün (5–6 saat)",
      ky: "Толук күн (5–6 саат)",
      ar: "يوم كامل (5–6 ساعات)",
    },
    descriptionI18n: {
      en: "Ride calm mountain horses across green jailoo pastures to panoramic ridges above Son-Köl Lake — beginner-friendly with saddle instruction.",
      ru: "Спокойные горные лошади по зелёным пастбищам к панорамным хребтам Сон-Куля — подходит даже новичкам.",
      tr: "Yeşil yaylalardan Son-Köl'ü tepeden gören sırtlara sakin dağ atlarıyla sürüş — yeni başlayanlar için uygun.",
      ky: "Соң-Көлдүн кооз жайлоолорун жана тоо кыркаларын жоош тоо аттары менен кыдыруу — жаңы үйрөнгөндөргө да ылайыктуу.",
      ar: "جولة على خيول جبلية هادئة عبر المراعي الخضراء نحو إطلالات بانورامية على سون-كول.",
    },
    image: "/images/destinations/son-kul-hero.jpg",
    pricePerPersonUsd: 35,
    commissionRate: 0.15,
    latitude: 41.8428,
    longitude: 75.1342,
    hostName: "Talant (Son-Köl)",
    rating: 4.9,
  },
  {
    id: "exp-bokonbayevo-eagle",
    slug: "bokonbayevo-eagle-hunting-show",
    category: "eagle_hunt",
    region: "Issyk-Kul",
    nameI18n: {
      en: "Golden Eagle Hunter Demonstration (Berkutchi)",
      ru: "Соколиная охота с беркутом (Боконбаево)",
      tr: "Bokonbayevo Kartal Avı Gösterisi (Bürkütçü)",
      ky: "Бүркүтчү өнөрү жана саятчылык (Бөкөнбаев)",
      ar: "عرض الصيد بالنسر الذهبي التقليدي (بوكونباييفو)",
    },
    durationI18n: {
      en: "1.5 hours + Photos",
      ru: "1,5 часа + фото",
      tr: "1,5 saat + Fotoğraf",
      ky: "1,5 саат + Сүрөт",
      ar: "ساعة ونصف + تصوير",
    },
    descriptionI18n: {
      en: "Meet a 4th-generation Kyrgyz berkutchi master near Issyk-Kul, watch the golden eagle swoop across the steppe, and hold the bird safely.",
      ru: "Встреча с потомственным кыргызским беркутчи у Иссык-Куля: полёт беркута, история традиций и фото с птицей.",
      tr: "Issık-Göl kıyısında 4. kuşak Kırgız bürkütçü ustasıyla tanışın, kartalın uçuşunu izleyin ve fotoğraf çektirin.",
      ky: "Ысык-Көлдүн жээгиндеги ата-бабасынан келген бүркүтчү менен жолугушуп, бүркүт учуруу өнөрүн көрүңүз.",
      ar: "لقاء صياد نسور قيرغيزي تقليدي قرب إيسيك-كول لمشاهدة تحليق النسر الذهبي والتصوير معه.",
    },
    image: "/images/destinations/issyk-kul-hero.jpg",
    pricePerPersonUsd: 25,
    commissionRate: 0.15,
    latitude: 42.1128,
    longitude: 77.0021,
    hostName: "Ruslan Berkutchi",
    rating: 4.9,
  },
  {
    id: "exp-shyrdak-workshop",
    slug: "shyrdak-felt-carpet-workshop",
    category: "workshop",
    region: "Issyk-Kul",
    nameI18n: {
      en: "UNESCO Shyrdak Felt Carpet Workshop & Tea",
      ru: "Мастер-класс по войлочным коврам Шырдак (ЮНЕСКО)",
      tr: "UNESCO Şırdak Keçe Halı Atölyesi & Çay",
      ky: "ЮНЕСКО Шырдак жасоо чеберканасы жана чай",
      ar: "ورشة صناعة سجاد الشيرداك التراثي (اليونسكو)",
    },
    durationI18n: {
      en: "2 hours • Take home souvenir",
      ru: "2 часа • Сувенир с собой",
      tr: "2 saat • Kendi keçe hediyeliğin",
      ky: "2 саат • Өз колуңуз менен белек",
      ar: "ساعتان • هدية تذكارية من صنعك",
    },
    descriptionI18n: {
      en: "Learn centuries-old nomadic wool-felting with women artisans in Bokonbayevo and craft your own miniature Shyrdak ornament over boorsok & jam.",
      ru: "Научитесь древнему ремеслу валяния шерсти у мастериц в Боконбаево, сделайте мини-шырдак и попробуйте боорсоки с чаем.",
      tr: "Bokonbayevo'lu kadın ustalardan geleneksel keçe sanatını öğrenip kendi mini şırdak süsünüzü yapın; boorsok ve çay ikramı dahil.",
      ky: "Бөкөнбаевдеги уз апалардан салттуу шырдак жасоону үйрөнүп, боорсок менен ысык чай ичиңиз.",
      ar: "تعلّم فن اللباد التقليدي مع الحرفيات المحليات واصنع تذكارك الخاص مع الشاي والخبز التقليدي.",
    },
    image: "/images/destinations/skazka-hero.jpg",
    pricePerPersonUsd: 22,
    commissionRate: 0.15,
    latitude: 42.118,
    longitude: 76.995,
    hostName: "Altyn Oimok Artisans",
    rating: 5.0,
  },
  {
    id: "exp-karakol-dinner",
    slug: "karakol-family-dinner-ashlanfu",
    category: "dinner",
    region: "Issyk-Kul",
    nameI18n: {
      en: "Authentic Karakol Family Dinner & Cooking",
      ru: "Домашний ужин в каракольской семье (Ашлямфу и Манты)",
      tr: "Karakol Yerel Ailede Akşam Yemeği & Mutfak",
      ky: "Караколдогу жергиликтүү үй-бүлөдө кечки тамак",
      ar: "عشاء عائلي أصيل في كاراكول مع طهي تقليدي",
    },
    durationI18n: {
      en: "2.5 hours • 4-course feast",
      ru: "2,5 часа • Ужин из 4 блюд",
      tr: "2,5 saat • 4 çeşit yöresel sofra",
      ky: "2,5 саат • 4 түрлүү улуттук даам",
      ar: "ساعتان ونصف • وليمة من 4 أطباق",
    },
    descriptionI18n: {
      en: "Dine inside a warm Karakol home with freshly steamed manti, famous Karakol ashlan-fu, homemade berry compote, and mountain hospitality.",
      ru: "Ужин в гостеприимной семье в Караколе: горячие манты, знаменитое каракольское ашлямфу и домашний компот.",
      tr: "Karakol'da misafirperver bir aile sofrasında taze mantı, meşhur Karakol aşlanfu ve ev yapımı komposto deneyimi.",
      ky: "Караколдогу меймандос үй-бүлөдө ысык манты, атактуу Каракол ашлянфусу жана үйдө жасалган даамдар.",
      ar: "تجربة عشاء دافئة في منزل عائلي بكاراكول مع المانتي الطازج وأشهر أطباق المنطقة.",
    },
    image: "/images/destinations/jeti-oguz-card.jpg",
    pricePerPersonUsd: 20,
    commissionRate: 0.15,
    latitude: 42.4907,
    longitude: 78.3936,
    hostName: "Gulnara Family Home",
    rating: 4.9,
  },
];

export const COMBO_PACKAGES: readonly ComboPackageItem[] = [
  {
    id: "combo-kelsuu-3d",
    slug: "3-day-kel-suu-all-in-one",
    region: "Naryn",
    days: 3,
    titleI18n: {
      en: "3-Day Kel-Suu All-In-One Expedition",
      ru: "3 дня на Кель-Суу «Всё включено»",
      tr: "3 Günlük Kel-Suu Her Şey Dahil Paket",
      ky: "Көл-Сууга 3 күндүк толук сапар",
      ar: "باقة كيل-سو الشاملة (3 أيام)",
    },
    subtitleI18n: {
      en: "Border Permit + Shared 4x4 + 2 Nights Yurt + All Meals",
      ru: "Погранпропуск + 4x4 + 2 ночи в юрте + питание",
      tr: "Sınır İzni + Ortak 4x4 + 2 Gece Yurt + Tüm Yemekler",
      ky: "Чек ара уруксаты + 4x4 унаа + 2 түн боз үй + тамак-аш",
      ar: "التصريح الحدودي + دفع رباعي + ليلتان في يورت + الوجبات",
    },
    includesI18n: [
      {
        en: "Official Naryn Border Permit arranged in advance",
        ru: "Официальный погранпропуск в Нарынскую зону",
        tr: "Resmi Narın Sınır İzni önceden hazırlanır",
        ky: "Нарын чек ара уруксаты алдын ала даярдалат",
        ar: "إصدار تصريح حدود نارين الرسمي مسبقاً",
      },
      {
        en: "Verified 4x4 Delica / Prado round-trip from Bishkek or Naryn",
        ru: "Проверенный 4x4 (Delica / Prado) туда и обратно",
        tr: "Doğrulanmış 4x4 Delica / Prado gidiş-dönüş ulaşım",
        ky: "Текшерилген 4x4 Delica / Prado барып-келүү",
        ar: "نقل ذهاباً وإياباً بسيارة 4x4 موثقة",
      },
      {
        en: "2 nights at Kök-Kiya heated yurt camp + breakfast & dinner",
        ru: "2 ночи в тёплом юрточном лагере Кёк-Кыя + завтраки и ужины",
        tr: "Kök-Kıya sobalı yurt kampında 2 gece + kahvaltı ve akşam yemeği",
        ky: "Көк-Кыя жылуу боз үйдө 2 түн + эртең мененки жана кечки тамак",
        ar: "ليلتان في مخيم يورت دافئ بوادي كوك-كيا مع الوجبات",
      },
    ],
    image: "/images/destinations/kel-suu-hero.jpg",
    pricePerPersonUsd: 215,
    regularPriceUsd: 255,
    commissionRate: 0.15,
    includesBorderPermit: true,
    latitude: 40.6975,
    longitude: 76.3822,
  },
  {
    id: "combo-sonkul-2d",
    slug: "2-day-son-kul-nomad-combo",
    region: "Naryn",
    days: 2,
    titleI18n: {
      en: "2-Day Son-Köl Nomad & Horseback Combo",
      ru: "2 дня на Сон-Куле: 4x4 + Юрта + Кони",
      tr: "2 Günlük Son-Köl Yurt & At Turu Paketi",
      ky: "Соң-Көлгө 2 күндүк сапар: 4x4 + Боз үй + Ат минүү",
      ar: "باقة سون-كول للرحّل وركوب الخيل (يومان)",
    },
    subtitleI18n: {
      en: "Shared 4x4 + Lakeside Yurt + Guided Horse Ride + Meals",
      ru: "Попутный 4x4 + Юрта у воды + Конная прогулка + Еда",
      tr: "Ortak 4x4 + Göl Kenarı Yurt + At Turu + Yemekler",
      ky: "Жолдош 4x4 + Көл жээгинде боз үй + Ат минүү + Тамак",
      ar: "دفع رباعي مشترك + يورت على البحيرة + ركوب خيل + وجبات",
    },
    includesI18n: [
      {
        en: "4x4 transfer via scenic 33 Parrots Pass (3,133 m)",
        ru: "Трансфер 4x4 через перевал «33 попугая» (3133 м)",
        tr: "33 Papağan Geçidi'nden (3.133 m) 4x4 transfer",
        ky: "«33 тоту куш» ашуусу аркылуу 4x4 унаа",
        ar: "نقل بسيارة 4x4 عبر ممر 33 ببغاء الجبلي",
      },
      {
        en: "1 night at Batai Aral lakeside yurt + dinner & breakfast",
        ru: "1 ночь в юрте Батай-Арал у озера + ужин и завтрак",
        tr: "Batai Aral göl kenarı yurtunda 1 gece + akşam yemeği ve kahvaltı",
        ky: "Батай-Арал боз үйдө 1 түн + кечки жана эртең мененки тамак",
        ar: "ليلة واحدة في يورت باتاي أرال مع العشاء والإفطار",
      },
      {
        en: "Guided alpine horseback ride across nomadic pastures",
        ru: "Конная прогулка с местным гидом по джайлоо",
        tr: "Yerel rehber eşliğinde yaylada at turu",
        ky: "Жергиликтүү гид менен жайлоодо ат минүү",
        ar: "جولة ركوب خيل مع مرشد محلي عبر المراعي",
      },
    ],
    image: "/images/destinations/son-kul-hero.jpg",
    pricePerPersonUsd: 139,
    regularPriceUsd: 165,
    commissionRate: 0.15,
    includesBorderPermit: false,
    latitude: 41.8428,
    longitude: 75.1342,
  },
  {
    id: "combo-issykkul-3d",
    slug: "3-day-issyk-kul-south-hot-springs",
    region: "Issyk-Kul",
    days: 3,
    titleI18n: {
      en: "3-Day Issyk-Kul South, Skazka & Altyn-Arashan",
      ru: "3 дня: Юг Иссык-Куля, Сказка и Алтын-Арашан",
      tr: "3 Günlük Issık-Göl, Skazka & Altyn-Arashan Paketi",
      ky: "3 күндүк Ысык-Көл, Жомок жана Алтын-Арашан туру",
      ar: "باقة جنوب إيسيك-كول وسكازكا وألتين-أراشان (3 أيام)",
    },
    subtitleI18n: {
      en: "Beach Yurt + Eagle Show + Skazka + UAZ 4x4 Hot Springs",
      ru: "Юрта у пляжа + Беркутчи + Сказка + УАЗ 4x4 в источники",
      tr: "Sahil Yurt + Kartal Gösterisi + Skazka + UAZ 4x4 Kaplıca",
      ky: "Жээктеги боз үй + Бүркүтчү + Жомок + УАЗ 4x4 Ысык булак",
      ar: "يورت الشاطئ + عرض النسر + سكازكا + ينابيع ألتين-أراشان",
    },
    includesI18n: [
      {
        en: "1 night Tong Beach comfort yurt + Golden Eagle demonstration",
        ru: "1 ночь в комфорт-юрте Тонг + шоу с беркутом",
        tr: "Tong Sahil konforlu yurtta 1 gece + kartal avı gösterisi",
        ky: "Тоң жээгиндеги ыңгайлуу боз үйдө 1 түн + бүркүтчү өнөрү",
        ar: "ليلة في يورت شاطئ تونغ المريح + عرض الصيد بالنسر",
      },
      {
        en: "Skazka Fairytale Canyon & Jeti-Ögüz Red Cliffs stops",
        ru: "Остановки в каньоне Сказка и ущелье Джети-Огуз",
        tr: "Skazka Masal Kanyonu ve Jeti-Ögüz Kızıl Kayalıklar durakları",
        ky: "Жомок капчыгайы жана Жети-Өгүз кызыл аскалары",
        ar: "جولات في وادي سكازكا الخيالي وصخور جيتي-أوغوز",
      },
      {
        en: "Soviet UAZ 4x4 ride + 1 night at Altyn-Arashan hot springs",
        ru: "Заброска на УАЗ 4x4 + 1 ночь у горячих источников Алтын-Арашан",
        tr: "UAZ 4x4 çıkışı + Altyn-Arashan kaplıcalarında 1 gece konaklama",
        ky: "УАЗ 4x4 унаасы + Алтын-Арашан ысык булактарында 1 түн",
        ar: "رحلة بسيارة UAZ 4x4 + ليلة في ينابيع ألتين-أراشان الحارة",
      },
    ],
    image: "/images/destinations/altyn-arashan-hero.jpg",
    pricePerPersonUsd: 189,
    regularPriceUsd: 225,
    commissionRate: 0.15,
    includesBorderPermit: false,
    latitude: 42.3756,
    longitude: 78.6119,
  },
];
