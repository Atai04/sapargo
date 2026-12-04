import {
  BORDER_PERMIT_ZONES,
  FAIR_PRICE_GUIDE,
  FEATURED_DESTINATIONS,
  VERIFIED_YURT_CAMPS,
} from "@sapargo/shared";
import { NextResponse } from "next/server";
import { z } from "zod";

const ChatRequestSchema = z.object({
  message: z.string().min(1).max(600),
  locale: z.enum(["en", "ru", "tr", "ky", "ar", "ko"]).default("en"),
});

function buildSmartLocalReply(
  message: string,
  locale: "en" | "ru" | "tr" | "ky" | "ar" | "ko",
): string {
  const q = message.toLowerCase();

  const isPermit =
    q.includes("permit") ||
    q.includes("пропуск") ||
    q.includes("izin") ||
    q.includes("sınır") ||
    q.includes("уруксат") ||
    q.includes("чек ара") ||
    q.includes("تصريح") ||
    q.includes("허가") ||
    q.includes("켈수") ||
    q.includes("kel-suu") ||
    q.includes("кель-суу") ||
    q.includes("көл-суу");

  const is4x4 =
    q.includes("4x4") ||
    q.includes("delica") ||
    q.includes("driver") ||
    q.includes("şoför") ||
    q.includes("водител") ||
    q.includes("машин") ||
    q.includes("унаа") ||
    q.includes("동행") ||
    q.includes("차량") ||
    q.includes("سيارة");

  const isYurt =
    q.includes("yurt") ||
    q.includes("юрт") ||
    q.includes("боз үй") ||
    q.includes("stay") ||
    q.includes("유르트") ||
    q.includes("송쿨") ||
    q.includes("son-k") ||
    q.includes("сон-к") ||
    q.includes("соң-к") ||
    q.includes("يورت");

  const isPrice =
    q.includes("price") ||
    q.includes("taxi") ||
    q.includes("taksi") ||
    q.includes("fiyat") ||
    q.includes("цен") ||
    q.includes("такси") ||
    q.includes("баа") ||
    q.includes("сом") ||
    q.includes("택시") ||
    q.includes("가격") ||
    q.includes("시세") ||
    q.includes("سعر");

  const isEmergency =
    q.includes("112") ||
    q.includes("help") ||
    q.includes("emergency") ||
    q.includes("acil") ||
    q.includes("помощ") ||
    q.includes("жардам") ||
    q.includes("긴급") ||
    q.includes("구조") ||
    q.includes("طوارئ");

  if (isEmergency) {
    const map = {
      en: "🚨 Emergency in Kyrgyzstan: Call **112** (Rescue / MChS) or **103** (Ambulance). Download offline maps in SaparGo before entering valleys. Tap WhatsApp below if you need immediate human help from our Bishkek team.",
      ru: "🚨 Экстренные службы в Кыргызстане: **112** (МЧС / спасение) и **103** (скорая). Если нужна срочная помощь нашей команды — нажмите кнопку WhatsApp ниже.",
      tr: "🚨 Kırgızistan acil numaraları: **112** (Kurtarma / MÇS) ve **103** (Ambulans). Acil canlı destek için aşağıdaki **WhatsApp** butonundan doğrudan bize yazabilirsin.",
      ky: "🚨 Кыргызстанда шашылыш номерлер: **112** (ӨКМ / куткаруу) жана **103** (тез жардам). Түз жардам керек болсо төмөнкү **WhatsApp** баскычын басыңыз.",
      ar: "🚨 أرقام الطوارئ في قيرغيزستان: **112** (الإنقاذ) و**103** (الإسعاف). للمساعدة الفورية اضغط على زر واتساب أدناه.",
      ko: "🚨 키르기스스탄 긴급 번호: **112**(구조/비상) 및 **103**(구급차). 즉시 현지 도움이 필요하시면 아래 **WhatsApp** 버튼을 눌러주세요.",
    };
    return map[locale];
  }

  if (isPermit) {
    const zonesCount = BORDER_PERMIT_ZONES.length;
    const map = {
      en: `🛂 Border Permits are mandatory for **Kel-Suu (Naryn)**, **Engilchek (Karakol)**, **Lenin Peak**, and **Karavshin** (${zonesCount} zones, 3–10 business days, from $45 via SaparGo). Not needed for Son-Köl or Ala-Köl! Open the **Border Permit** page to either apply yourself via the official portal or let SaparGo handle it in 2 minutes.`,
      ru: `🛂 Погранпропуск обязателен для **Кель-Суу (Нарын)**, **Энильчека (Каракол)**, **пика Ленина** и **Каравшина** (оформление 3–10 рабочих дней, от $45 через SaparGo). На Сон-Куль и Ала-Куль пропуск не нужен! На странице «Погранпропуск» есть и официальный портал для самостоятельной подачи, и оформление через нас.`,
      tr: `🛂 Sınır İzni **Kel-Suu (Narın)**, **Engilçek (Karakol)**, **Lenin Zirvesi** ve **Karavşin** için zorunludur (3–10 iş günü, SaparGo ile $45'tan başlar). Son-Köl ve Ala-Köl için gerekmez! **Sınır İzni** sayfasında hem resmi devlet portalı rehberini hem de 2 dakikada hızlı başvuruyu bulabilirsin.`,
      ky: `🛂 Чек ара уруксаты **Көл-Суу (Нарын)**, **Эңилчек (Каракол)**, **Ленин чокусу** жана **Каравшин** үчүн милдеттүү (3–10 иш күнү, SaparGo аркылуу $45тан). Соң-Көл жана Ала-Көлгө керек эмес! «Чек ара уруксаты» бетинде расмий сайт аркылуу өзүңүз алуу колдонмосу да, биз аркылуу тез алуу да бар.`,
      ar: `🛂 التصريح الحدودي إلزامي لمناطق **كيل-سو** و**إنجيلتشيك** و**قمة لينين** و**كارافشين** (3–10 أيام عمل، ابتداءً من 45$). غير مطلوب لسون-كول أو ألا-كول. يمكنك التقديم بنفسك عبر البوابة الرسمية أو عبر SaparGo خلال دقيقتين.`,
      ko: `🛂 국경 허가증은 **켈수(나린)**, **엥길체크(카라콜)**, **레닌 피크**, **카랍신** 방문 시 필수입니다(영업일 3~10일, SaparGo $45부터). 송쿨과 알라콜은 불필요! «국경 허가증» 페이지에서 공식 사이트 직접 신청 또는 2분 대행 신청을 선택할 수 있습니다.`,
    };
    return map[locale];
  }

  if (is4x4) {
    const map = {
      en: "🚙 Shared 4x4 seats (Delica / Prado / UAZ) start around **$25–$65 per seat** depending on route (Son-Köl ~$45, Kel-Suu ~$65, Altyn-Arashan ~$30). You pay only a **15% deposit online** and the rest to your verified driver on meetup. Visit **Shared 4x4** to join or start a group!",
      ru: "🚙 Попутные места на 4x4 (Delica / Prado / УАЗ) стоят примерно **$25–$65 за место** (Сон-Куль ~$45, Кель-Суу ~$65, Алтын-Арашан ~$30). Онлайн оплачивается только **15% предоплаты**, остаток — водителю при встрече. Загляните в раздел «Попутный 4x4»!",
      tr: "🚙 Ortak 4x4 koltuk fiyatları (Delica / Prado / UAZ) rotaya göre kişi başı **~$25–$65** (Son-Köl ~$45, Kel-Suu ~$65, Altyn-Arashan ~$30). Sadece **%15 kapora** online, kalan tutar buluşmada şoföre ödenir. **Ortak 4x4** sayfasından koltuk kapabilir veya yeni grup açabilirsin!",
      ky: "🚙 Жолдош 4x4 (Delica / Prado / УАЗ) бир орун баасы багытка жараша **~$25–$65** (Соң-Көл ~$45, Көл-Суу ~$65, Алтын-Арашан ~$30). Онлайн болгону **15% алдын ала төлөм**, калганы жолукканда айдоочуга берилет. «Жолдош 4x4» бөлүмүн караңыз!",
      ar: "🚙 تبدأ مقاعد الدفع الرباعي المشتركة من **25$ إلى 65$ للمقعد** (سون-كول 45$، كيل-سو 65$). تدفع عربون **15% فقط عبر الإنترنت** والباقي للسائق عند اللقاء.",
      ko: "🚙 4x4 동행 좌석(델리카·프라다·우아즈)은 1인 **$25~$65** 수준입니다(송쿨 ~$45, 켈수 ~$65, 알틴 아라샨 ~$30). 온라인으로 **15% 예약금**만 결제하고 잔액은 기사님께 직접 결제하세요.",
    };
    return map[locale];
  }

  if (isYurt) {
    const campsCount = VERIFIED_YURT_CAMPS.length;
    const map = {
      en: `⛺ We have **${campsCount} verified yurt camps** across Son-Köl, Kel-Suu, Issyk-Kul South (Tong), Altyn-Arashan, and Tash Rabat from **$36–$45/person** (dinner & breakfast included). Every camp lists honest stove, shower, and toilet specs + **1-click 2GIS navigation** on our **Yurts & Combos** page!`,
      ru: `⛺ У нас **${campsCount} проверенных юрточных лагерей** (Сон-Куль, Кель-Суу, Иссык-Куль, Алтын-Арашан, Таш-Рабат) от **$36–$45 с человека** (ужин и завтрак включены). В разделе «Юрты и туры» указаны честные удобства и кнопка **2GIS**!`,
      tr: `⛺ Son-Köl, Kel-Suu, Issık-Göl (Tong), Altyn-Arashan ve Taş Rabat'ta **${campsCount} doğrulanmış yurt kampımız** var (**$36–$45/kişi**, akşam yemeği + kahvaltı dahil). **Yurt & Turlar** sayfasında soba, sıcak duş, tuvalet bilgileri ve tek tık **2GIS yol tarifi** seni bekliyor!`,
      ky: `⛺ Соң-Көл, Көл-Суу, Ысык-Көл (Тоң), Алтын-Арашан жана Таш-Рабатта **${campsCount} текшерилген боз үй лагери** бар (**$36–$45/киши**, тамак-аш кирет). «Боз үй & Турлар» бөлүмүндө бардык шарттар жана **2GIS** баскычы бар!`,
      ar: `⛺ لدينا **${campsCount} مخيمات يورت موثقة** في سون-كول وكيل-سو وإيسيك-كول وألتين-أراشان وتاش رباط (36$–45$ للشخص شامل العشاء والإفطار) مع زر **2GIS** المباشر.`,
      ko: `⛺ 송쿨·켈수·이식쿨·알틴 아라샨·타쉬 라바트에 **${campsCount}개의 검증된 유르트 캠프**가 있습니다(1인 **$36~$45**, 조식·석식 포함). «유르트 & 투어»에서 난방·샤워 정보와 **2GIS 길찾기**를 확인하세요!`,
    };
    return map[locale];
  }

  if (isPrice) {
    const airportTaxi = FAIR_PRICE_GUIDE[0]!;
    const map = {
      en: `💵 Fair local prices in Kyrgyzstan: Manas Airport → Bishkek taxi is **${airportTaxi.fairRangeKgs[0]}–${airportTaxi.fairRangeKgs[1]} KGS** (use Yandex Go!), Bishkek → Karakol marshrutka **500–650 KGS**, lakeside yurt with meals **2,200–3,500 KGS**, guided horse **1,500–2,500 KGS/day**. See all fair prices in **Offline Map → Fair Price Guide**!`,
      ru: `💵 Честные цены в Кыргызстане: такси Аэропорт Манас → Бишкек **${airportTaxi.fairRangeKgs[0]}–${airportTaxi.fairRangeKgs[1]} сом** (лучше Yandex Go), маршрутка в Каракол **500–650 сом**, ночь в юрте с едой **2200–3500 сом**, аренда лошади **1500–2500 сом/день**.`,
      tr: `💵 Kırgızistan adil fiyatlar: Manas Havalimanı → Bişkek taksi **${airportTaxi.fairRangeKgs[0]}–${airportTaxi.fairRangeKgs[1]} Som** (Yandex Go kullan!), Bişkek → Karakol minibüs **500–650 Som**, yemekli yurt **2.200–3.500 Som**, at kiralama **1.500–2.500 Som/gün**.`,
      ky: `💵 Кыргызстандагы адилет баалар: Манас аэропорту → Бишкек такси **${airportTaxi.fairRangeKgs[0]}–${airportTaxi.fairRangeKgs[1]} сом** (Yandex Go колдонуңуз), Бишкек → Каракол маршрутка **500–650 сом**, тамактуу боз үй **2200–3500 сом**, ат ижарасы **1500–2500 сом/күн**.`,
      ar: `💵 الأسعار العادلة: تاكسي مطار ماناس ← بيشكيك **${airportTaxi.fairRangeKgs[0]}–${airportTaxi.fairRangeKgs[1]} سوم** (استخدم Yandex Go)، حافلة كاراكول **500–650 سوم**، ليلة في يورت مع وجبات **2,200–3,500 سوم**.`,
      ko: `💵 키르기스스탄 적정 시세: 마나스 공항 → 비슈케크 택시 **${airportTaxi.fairRangeKgs[0]}~${airportTaxi.fairRangeKgs[1]} 솜**(Yandex Go 추천), 카라콜 마슈르트카 **500~650 솜**, 유르트 1박(식사 포함) **2,200~3,500 솜**.`,
    };
    return map[locale];
  }

  const routesCount = FEATURED_DESTINATIONS.length;
  const fallback = {
    en: `🏔 I can help you plan all ${routesCount} Kyrgyzstan routes (Kel-Suu, Son-Köl, Ala-Köl, Altyn-Arashan, Tash Rabat & more), Border Permits, Shared 4x4s, Yurt Camps, and fair prices! For custom requests or direct booking help, tap **Chat on WhatsApp** below.`,
    ru: `🏔 Я помогу с любым из ${routesCount} маршрутов Кыргызстана (Кель-Суу, Сон-Куль, Ала-Куль, Алтын-Арашан), погранпропусками, 4x4 и юртами! Если нужен живой оператор — нажмите **Написать в WhatsApp** ниже.`,
    tr: `🏔 Kırgızistan'daki ${routesCount} rota (Kel-Suu, Son-Köl, Ala-Köl, Altyn-Arashan, Taş Rabat vb.), Sınır İzni, Ortak 4x4, Yurt Kampları ve adil fiyatlar hakkında yardımcı olabilirim! Birebir konuşmak istersen alttaki **WhatsApp** butonundan direkt yazabilirsin.`,
    ky: `🏔 Кыргызстандын ${routesCount} негизги багыты (Көл-Суу, Соң-Көл, Ала-Көл, Алтын-Арашан), чек ара уруксаты, 4x4 унаа жана боз үйлөр боюнча жардам берем! Түз байланыш үчүн төмөнкү **WhatsApp** баскычын басыңыз.`,
    ar: `🏔 يمكنني مساعدتك في جميع الوجهات الـ ${routesCount} في قيرغيزستان، تصاريح الحدود، سيارات 4x4 ومخيمات اليورت. للتحدث مع فريقنا مباشرة اضغط على زر **واتساب** أدناه.`,
    ko: `🏔 키르기스스탄 ${routesCount}대 명소(켈수·송쿨·알라콜·알틴 아라샨 등), 국경 허가증, 4x4 동행, 유르트, eSIM까지 모두 도와드립니다! 직접 상담이 필요하면 아래 **WhatsApp** 버튼을 눌러주세요.`,
  };
  return fallback[locale];
}

export async function POST(request: Request) {
  try {
    const raw = await request.json();
    const parsed = ChatRequestSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid message" }, { status: 400 });
    }

    const reply = buildSmartLocalReply(parsed.data.message, parsed.data.locale);
    return NextResponse.json({ ok: true, reply });
  } catch {
    return NextResponse.json({ error: "Chat error" }, { status: 500 });
  }
}
