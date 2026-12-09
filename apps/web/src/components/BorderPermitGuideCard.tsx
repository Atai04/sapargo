import type { SupportedLocale } from "@sapargo/i18n";
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  MessageCircle,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

interface PermitGuideCopy {
  badge: string;
  title: string;
  subtitle: string;
  docsTitle: string;
  docs: [string, string, string, string];
  howTitle: string;
  howDesc: string;
  diyLabel: string;
  tundukLabel: string;
  conciergeLabel: string;
  whatsappLabel: string;
  timelineBadge: string;
}

const GUIDE_COPY: Record<SupportedLocale, PermitGuideCopy> = {
  tr: {
    badge: "Şeffaf Seçenek: Kendin Al veya SaparGo Halletsin",
    title: "Sınır İzni (Propusk) Nasıl Alınır & Gerekli Evraklar",
    subtitle:
      "Kel-Suu, Engilçek, Han Tengri ve Lenin Zirvesi gibi sınır bölgeleri için Kırgızistan Devlet Sınır Servisi (GPS KR) izni zorunludur. İster resmi portaldan kendin başvur, ister 2 dakikada bize gönder senin yerine halledelim.",
    docsTitle: "Gerekli Evraklar (4 Madde)",
    docs: [
      "Pasaport Taraması: Seyahat bitiminden en az 6 ay geçerli pasaportun fotoğraf sayfası (net tarama/fotoğraf).",
      "Kesin Giriş–Çıkış Tarihleri: Sınır bölgesinde kalacağın tarih aralığı (en fazla 30 gün).",
      "Tam Bölge / Rota Adı: Örn. Naryn / Ak-Say / Kök-Kıya (Kel-Suu), Issık-Göl / Engilçek veya Oş / Alay.",
      "Kontrol Noktası Kuralı: Askeri kontrolde orijinal pasaport + onaylı izin belgesi (çıktı/PDF) birlikte zorunludur.",
    ],
    howTitle: "Nasıl Başvurulur?",
    howDesc:
      "Resmi devlet kanalları (gps.gov.kg / Tunduk) üzerinden doğrudan bilgi alıp başvuru başlatabilirsin; yabancı turistler için yerel acente dilekçesi gerektiğinde SaparGo Bişkek partner acentemiz tüm süreci takip edip PDF'ini WhatsApp'tan iletir.",
    diyLabel: "Resmi Sınır Servisi (gps.gov.kg)",
    tundukLabel: "Tunduk E-Devlet (portal.tunduk.kg)",
    conciergeLabel: "SaparGo'ya Gönder (2 dk)",
    whatsappLabel: "WhatsApp'tan Gönder",
    timelineBadge: "Süre: 7–12 iş günü (en az 2 hafta önce başvur)",
  },
  en: {
    badge: "Transparent Choice: Apply Yourself or Let SaparGo Handle It",
    title: "How to Get a Kyrgyzstan Border Permit & Required Documents",
    subtitle:
      "An official State Border Service (GPS KR) permit is mandatory for Kel-Suu, Engilchek, Khan Tengri, and Lenin Peak. Apply directly via official portals or send your details to SaparGo in 2 minutes.",
    docsTitle: "Required Documents (4 Items)",
    docs: [
      "Passport Scan: High-resolution photo/scan of your passport bio page (valid 6+ months).",
      "Exact Entry & Exit Dates: Specific dates inside the border zone (up to 30-day window).",
      "Exact Border Zone Name: e.g. Naryn / Ak-Say / Kok-Kiya (Kel-Suu), Issyk-Kul / Engilchek, or Osh / Alay.",
      "Checkpoint Rule: You must carry your original physical passport together with the approved permit.",
    ],
    howTitle: "How to Apply",
    howDesc:
      "Check official rules and e-services on gps.gov.kg or portal.tunduk.kg. Because individual foreign travelers often need a registered local agency petition, SaparGo's licensed Bishkek partner can file it for you and deliver your approved PDF via WhatsApp & app.",
    diyLabel: "Official Border Service (gps.gov.kg)",
    tundukLabel: "Tunduk Gov Portal (portal.tunduk.kg)",
    conciergeLabel: "Send to SaparGo (2 min)",
    whatsappLabel: "Send via WhatsApp",
    timelineBadge: "Processing: 7–12 business days (apply 2+ weeks ahead)",
  },
  ru: {
    badge: "Прозрачный выбор: Оформите сами или через SaparGo",
    title: "Как получить погранпропуск и какие документы нужны",
    subtitle:
      "Для Кель-Суу, Энильчека, Хан-Тенгри и Пика Ленина обязателен пропуск Пограничной службы КР (ГПС КР). Подайте самостоятельно через официальный портал или поручите оформление SaparGo за 2 минуты.",
    docsTitle: "Необходимые документы (4 пункта)",
    docs: [
      "Скан паспорта: Чёткое фото главной страницы загранпаспорта (срок действия от 6 месяцев).",
      "Точные даты въезда и выезда: Период пребывания в погранзоне (обычно до 30 дней).",
      "Точное название зоны: Нарын / Ак-Сай / Кок-Кыя (Кель-Суу), Иссык-Куль / Энильчек или Ош / Алай.",
      "Правило КПП: На посту обязательно иметь оригинал паспорта вместе с готовым пропуском.",
    ],
    howTitle: "Как подать заявку?",
    howDesc:
      "Официальная информация и госуслуги доступны на gps.gov.kg и portal.tunduk.kg. Если для иностранных граждан требуется ходатайство местной турфирмы, партнёр SaparGo в Бишкеке оформит пропуск и пришлёт готовый PDF в WhatsApp.",
    diyLabel: "Погранслужба КР (gps.gov.kg)",
    tundukLabel: "Госпортал Түндүк (portal.tunduk.kg)",
    conciergeLabel: "Оформить через SaparGo",
    whatsappLabel: "Отправить в WhatsApp",
    timelineBadge: "Срок: 7–12 рабочих дней (подавайте за 2+ недели)",
  },
  ky: {
    badge: "Ачык тандоо: Өзүңүз алыңыз же SaparGo бүтүрсүн",
    title: "Чек ара уруксатын кантип алуу керек & Керектүү документтер",
    subtitle:
      "Көл-Суу, Эңилчек, Хан-Теңири жана Ленин чокусу үчүн КР Чек ара кызматынын уруксаты милдеттүү. Расмий порталдан өзүңүз тапшырыңыз же 2 мүнөттө SaparGo'го жөнөтүңүз.",
    docsTitle: "Керектүү документтер (4 пункт)",
    docs: [
      "Паспорттун көчүрмөсү: Мөөнөтү 6 айдан кем эмес паспорттун сүрөттүү бети (так сүрөт/скан).",
      "Кирүү–чыгуу даталары: Чек ара аймагында болуу мөөнөтү (30 күнгө чейин).",
      "Так аймак аталышы: Мисалы, Нарын / Ак-Сай / Көк-Кыя (Көл-Суу) же Ысык-Көл / Эңилчек.",
      "КПП эрежеси: Текшерүү постунда оригинал паспорт + уруксат кагазы бирге болушу шарт.",
    ],
    howTitle: "Кантип тапшыруу керек?",
    howDesc:
      "Расмий эрежелерди gps.gov.kg жана portal.tunduk.kg аркылуу көрө аласыз. Чет элдик туристтер үчүн жергиликтүү агенттик өтүнүчү талап кылынса, Бишкектеги SaparGo өнөктөшү даярдап WhatsApp аркылуу жиберет.",
    diyLabel: "Чек ара кызматы (gps.gov.kg)",
    tundukLabel: "Түндүк порталы (portal.tunduk.kg)",
    conciergeLabel: "SaparGo'го жөнөтүү (2 мүн)",
    whatsappLabel: "WhatsApp аркылуу",
    timelineBadge: "Мөөнөтү: 7–12 жумуш күнү (2+ жума мурда тапшырыңыз)",
  },
  ar: {
    badge: "خيار شفاف: قدّم بنفسك أو دَع SaparGo ينجزه لك",
    title: "كيفية الحصول على تصريح الحدود والوثائق المطلوبة",
    subtitle:
      "التصريح الرسمي من حرس الحدود القيرغيزي إلزامي لبحيرة كيل-سو وإنغيلتشيك وقمة لينين. يمكنك التقديم عبر البوابة الرسمية بنفسك أو إرسال بياناتك لـ SaparGo خلال دقيقتين.",
    docsTitle: "الوثائق المطلوبة (4 بنود)",
    docs: [
      "صورة جواز السفر: مسح ضوئي واضح لصفحة البيانات (صالح 6 أشهر على الأقل).",
      "تواريخ الدخول والخروج الدقيقة: الفترة المحددة داخل المنطقة الحدودية (حتى 30 يوماً).",
      "اسم المنطقة الحدودية: مثل نارين / كوك-كيا (كيل-سو) أو إيسيك-كول / إنغيلتشيك.",
      "قاعدة نقطة التفتيش: يجب حمل جواز السفر الأصلي مع التصريح المعتمد دائماً.",
    ],
    howTitle: "كيف تتقدم بالطلب؟",
    howDesc:
      "راجع البوابات الرسمية gps.gov.kg و portal.tunduk.kg. ولأن السياح الأجانب يحتاجون غالباً لطلب عبر وكالة محلية مسجلة، يقوم شريك SaparGo المرخص في بيشكيك بإنجازه وإرسال ملف PDF عبر واتساب.",
    diyLabel: "حرس الحدود الرسمي (gps.gov.kg)",
    tundukLabel: "بوابة توندوك (portal.tunduk.kg)",
    conciergeLabel: "أرسل إلى SaparGo (دقيقتان)",
    whatsappLabel: "إرسال عبر واتساب",
    timelineBadge: "المدة: 7–12 يوم عمل (قدّم قبل أسبوعين)",
  },
  ko: {
    badge: "투명한 선택: 직접 신청 또는 SaparGo 대행",
    title: "키르기스스탄 국경 허가서 발급 방법 및 필수 서류",
    subtitle:
      "켈수(Kel-Suu), 에닐첵, 레닌 피크 등 국경 지대는 키르기스스탄 국경수비대(GPS KR) 허가서가 필수입니다. 공식 포털에서 직접 신청하거나 2분 만에 SaparGo에 맡기실 수 있습니다.",
    docsTitle: "필수 준비 서류 (4가지)",
    docs: [
      "여권 사본: 여행 종료일 기준 유효기간 6개월 이상 여권의 인적사항 면 고화질 사진/스캔.",
      "정확한 출입국 날짜: 국경 지대 체류 시작일과 종료일 (최대 30일 범위).",
      "정확한 방문 구역명: 예) 나린 / 악사이 / 콕키야(켈수), 이식쿨 / 에닐첵, 오시 / 알라이.",
      "검문소 필수 지참: 군 검문소 통과 시 여권 원본과 승인된 허가서를 반드시 함께 제시해야 합니다.",
    ],
    howTitle: "신청 방법",
    howDesc:
      "gps.gov.kg 및 portal.tunduk.kg 공식 포털에서 규정을 확인하고 진행할 수 있습니다. 외국인 개인 신청 시 현지 여행사 공문이 필요한 경우, 비슈케크 공식 파트너를 통해 SaparGo가 대행 후 WhatsApp으로 PDF를 보내드립니다.",
    diyLabel: "공식 국경수비대 (gps.gov.kg)",
    tundukLabel: "툰둑 정부포털 (portal.tunduk.kg)",
    conciergeLabel: "SaparGo에 맡기기 (2분)",
    whatsappLabel: "WhatsApp으로 보내기",
    timelineBadge: "소요 기간: 영업일 7~12일 (최소 2주 전 신청)",
  },
};

interface BorderPermitGuideCardProps {
  locale: SupportedLocale;
  zoneHint?: string;
  compact?: boolean;
  hideInternalPermitLink?: boolean;
}

export function BorderPermitGuideCard({
  locale,
  zoneHint,
  compact = false,
  hideInternalPermitLink = false,
}: BorderPermitGuideCardProps) {
  const c = GUIDE_COPY[locale] ?? GUIDE_COPY.en;
  const whatsappNumber =
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777";
  const waText = encodeURIComponent(
    `SaparGo Border Permit Request${zoneHint ? ` (${zoneHint})` : ""}`,
  );

  return (
    <div className="glass-panel rounded-[26px] border-orange-400/25 bg-gradient-to-br from-[#0d1f35]/90 via-[#081526]/95 to-[#1f1610]/70 p-5 text-start sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-1 text-[11px] font-extrabold text-orange-200">
          <ShieldAlert className="h-3.5 w-3.5" />
          {c.badge}
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/25 bg-teal-500/10 px-3 py-1 text-[11px] font-bold text-teal-200">
          <Clock className="h-3.5 w-3.5" />
          {c.timelineBadge}
        </span>
      </div>

      <h3 className="mt-3 text-lg font-black text-white sm:text-xl">{c.title}</h3>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-sm">{c.subtitle}</p>

      {/* Required Documents + How-To */}
      <div className={`mt-4 grid gap-4 ${compact ? "md:grid-cols-1" : "md:grid-cols-12"}`}>
        <div
          className={`rounded-2xl border border-white/10 bg-white/[0.04] p-4 ${
            compact ? "" : "md:col-span-7"
          }`}
        >
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-teal-200">
            <FileText className="h-3.5 w-3.5" />
            {c.docsTitle}
          </div>
          <ul className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-200">
            {c.docs.map((item) => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div
          className={`flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 ${
            compact ? "" : "md:col-span-5"
          }`}
        >
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider text-orange-200">
              {c.howTitle}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{c.howDesc}</p>
          </div>

          {/* Side-by-Side Action Buttons: Official Portal Links vs. SaparGo Concierge/WhatsApp */}
          <div className="mt-4 flex flex-wrap gap-2">
            <a
              href="https://gps.gov.kg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-3.5 py-2 text-[11px] font-extrabold text-emerald-200 transition hover:bg-emerald-500/30"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {c.diyLabel}
            </a>
            <a
              href="https://portal.tunduk.kg"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-2 text-[11px] font-extrabold text-teal-200 transition hover:bg-teal-500/30"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {c.tundukLabel}
            </a>
            {!hideInternalPermitLink && (
              <Link
                href={`/${locale}/border-permit`}
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-4 py-2 text-[11px] font-black text-white shadow-md shadow-brand-accent/25 transition hover:bg-brand-accent-dark"
              >
                <Sparkles className="h-3.5 w-3.5" />
                {c.conciergeLabel}
              </Link>
            )}
            <a
              href={`https://wa.me/${whatsappNumber}?text=${waText}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#19B22E] px-4 py-2 text-[11px] font-black text-white shadow-md transition hover:bg-[#159926]"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              {c.whatsappLabel}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
