"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import { DEFAULT_USD_TO_KGS_RATE } from "@sapargo/shared";
import {
  Briefcase,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Hotel,
  MessageCircle,
  Phone,
  PlaneLanding,
  Search,
  Send,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useEffect, useState } from "react";

type VehicleClass = "sedan" | "comfort_minivan" | "vip_4x4";

interface TrackedTransfer {
  booking_ref: string;
  traveler_name: string;
  flight_number: string;
  arrival_datetime: string;
  passengers_count: number;
  luggage_count: number;
  hotel_name_address: string;
  vehicle_class: VehicleClass;
  estimated_price_usd: number;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  assigned_driver_name: string | null;
  assigned_driver_phone: string | null;
  assigned_car_brand: string | null;
  assigned_car_plate: string | null;
  assigned_car_photo_url: string | null;
  admin_note: string | null;
}

interface TransferCopy {
  badge: string;
  title: string;
  subtitle: string;
  tabBook: string;
  tabTrack: string;
  vehicleTitle: string;
  sedan: string;
  sedanDesc: string;
  minivan: string;
  minivanDesc: string;
  vip4x4: string;
  vip4x4Desc: string;
  flightLabel: string;
  dateLabel: string;
  timeLabel: string;
  passengersLabel: string;
  luggageLabel: string;
  hotelLabel: string;
  hotelPlaceholder: string;
  nameLabel: string;
  phoneLabel: string;
  emailLabel: string;
  notesLabel: string;
  notesPlaceholder: string;
  submitBtn: string;
  successTitle: string;
  successDesc: string;
  refLabel: string;
  trackPlaceholder: string;
  trackBtn: string;
  notFound: string;
  statusPending: string;
  statusPendingDesc: string;
  statusConfirmed: string;
  driverAssignedTitle: string;
  plateLabel: string;
  carLabel: string;
  driverLabel: string;
  callDriver: string;
  fixedPriceBadge: string;
}

const COPY: Record<SupportedLocale, TransferCopy> = {
  tr: {
    badge: "Manas Havalimanı (FRU) → Bişkek Otel Transferi",
    title: "Kırgızistan'a Gelmeden Taksini Hazırla",
    subtitle:
      "Uçuş saatini ve gideceğin oteli önceden gir — gece 04:00'te bile doğrulanmış şoförümüz isminle seni karşılasın. Onaylandığında aracın fotoğrafı, markası ve plakası anında burada ve WhatsApp'ta paylaşılır.",
    tabBook: "Transfer Ayarla (FRU)",
    tabTrack: "Aracımı / Plakamı Gör",
    vehicleTitle: "1. Araç Sınıfı Seç (Sabit Şeffaf Fiyat)",
    sedan: "Ekonomi Sedan",
    sedanDesc: "1–3 kişi • 2 valiz (Camry / Sonata)",
    minivan: "Aile Minivan",
    minivanDesc: "4–6 kişi • 5 valiz (Stepwgn / Alphard)",
    vip4x4: "VIP 4x4 SUV",
    vip4x4Desc: "1–4 kişi • Lüks SUV (Prado / Sequoia)",
    flightLabel: "Uçuş Numarası",
    dateLabel: "Manas'a İniş Tarihi",
    timeLabel: "İniş Saati (Kırgızistan)",
    passengersLabel: "Yolcu Sayısı",
    luggageLabel: "Valiz Sayısı",
    hotelLabel: "Gidilecek Otel / Adres (Bişkek)",
    hotelPlaceholder: "Örn. Hyatt Regency Bishkek veya Apple Hostel, Çuy Cad.",
    nameLabel: "Ad Soyad (Karşılama Tabelası İçin)",
    phoneLabel: "WhatsApp / Telegram Numaranız",
    emailLabel: "E-posta (Opsiyonel)",
    notesLabel: "Ek Not (Bebek koltuğu, gece inişi vb.)",
    notesPlaceholder: "İsim tabelası, SIM kart durağı veya ek bilgi...",
    submitBtn: "Manas Karşılama Talebi Gönder",
    successTitle: "Karşılama Talebin Alındı!",
    successDesc:
      "Bişkek ekibimiz aracını ayarlayıp onayladığında, şoförün araç markasını, plakasını ve gerçek araç fotoğrafını bu takip kodunla ve WhatsApp üzerinden anında göreceksin.",
    refLabel: "Takip Kodun",
    trackPlaceholder: "Takip kodunu gir (ör. FRU-4821)",
    trackBtn: "Aracımı Sorgula",
    notFound: "Bu takip koduna ait kayıt bulunamadı.",
    statusPending: "Araç & Şoför Atanıyor",
    statusPendingDesc:
      "Bişkek ekibimiz uçuş saatine uygun doğrulanmış şoförü ayarlıyor. Onaylandığında araç fotoğrafı ve plaka burada açılacak.",
    statusConfirmed: "Onaylandı — Sizi Bu Araç Alacak ✅",
    driverAssignedTitle: "Atanan Araç ve Şoför Bilgileri",
    plateLabel: "Araç Plakası",
    carLabel: "Araç Marka & Model",
    driverLabel: "Şoför",
    callDriver: "Şoförle İletişime Geç",
    fixedPriceBadge: "Havalimanı pazarlığı yok • Sabit fiyat • Varışta nakit veya kart",
  },
  en: {
    badge: "Manas Airport (FRU) → Bishkek Hotel Transfer",
    title: "Pre-Book Your Manas Airport Pickup Before Landing",
    subtitle:
      "Enter your flight number, landing time, and hotel before arriving in Kyrgyzstan. Even for 4 AM flights, our verified driver meets you at arrivals — once confirmed, we send you the car photo, brand, and license plate.",
    tabBook: "Book Airport Pickup",
    tabTrack: "Track My Car & Plate",
    vehicleTitle: "1. Choose Vehicle Class (Fixed Transparent Price)",
    sedan: "Standard Sedan",
    sedanDesc: "1–3 pax • 2 bags (Camry / Sonata)",
    minivan: "Family Minivan",
    minivanDesc: "4–6 pax • 5 bags (Stepwgn / Alphard)",
    vip4x4: "VIP 4x4 SUV",
    vip4x4Desc: "1–4 pax • Premium SUV (Prado / Sequoia)",
    flightLabel: "Flight Number",
    dateLabel: "Arrival Date (Manas FRU)",
    timeLabel: "Landing Time (KG UTC+6)",
    passengersLabel: "Passengers",
    luggageLabel: "Suitcases",
    hotelLabel: "Destination Hotel / Address in Bishkek",
    hotelPlaceholder: "e.g. Hyatt Regency Bishkek or Apple Hostel, Chuy Ave",
    nameLabel: "Full Name (For Arrival Sign)",
    phoneLabel: "WhatsApp / Telegram Number",
    emailLabel: "Email (Optional)",
    notesLabel: "Notes (SIM stop, child seat, late night)",
    notesPlaceholder: "Name sign request, exchange stop, or special requests...",
    submitBtn: "Request Manas Airport Pickup",
    successTitle: "Airport Pickup Request Received!",
    successDesc:
      "Our Bishkek operations team is assigning your verified driver. Once confirmed, you will see your driver's car brand, license plate, and real car photo via this code and WhatsApp.",
    refLabel: "Your Tracking Code",
    trackPlaceholder: "Enter booking ref (e.g. FRU-4821)",
    trackBtn: "Check My Vehicle",
    notFound: "No transfer found for this tracking code.",
    statusPending: "Assigning Driver & Car",
    statusPendingDesc:
      "Our Bishkek team is matching a verified car for your landing time. Car photo and license plate will appear here once confirmed.",
    statusConfirmed: "Confirmed — This Vehicle Will Pick You Up ✅",
    driverAssignedTitle: "Assigned Vehicle & Driver Details",
    plateLabel: "License Plate",
    carLabel: "Vehicle Brand & Model",
    driverLabel: "Driver",
    callDriver: "Message Driver on WhatsApp",
    fixedPriceBadge: "No airport haggling • Fixed fare • Pay driver on arrival or online",
  },
  ru: {
    badge: "Аэропорт Манас (FRU) → Трансфер в отель Бишкека",
    title: "Закажите встречу в аэропорту Манас заранее",
    subtitle:
      "Укажите рейс, время прилёта и отель до вылета в Кыргызстан. Даже в 4 утра вас встретит проверенный водитель. После подтверждения вы получите фото автомобиля, марку и госномер.",
    tabBook: "Заказать трансфер",
    tabTrack: "Проверить авто и номер",
    vehicleTitle: "1. Выберите класс авто (фиксированная цена)",
    sedan: "Стандарт Седан",
    sedanDesc: "1–3 чел. • 2 чемодана (Camry / Sonata)",
    minivan: "Семейный Минивэн",
    minivanDesc: "4–6 чел. • 5 чемоданов (Stepwgn / Alphard)",
    vip4x4: "VIP Внедорожник 4x4",
    vip4x4Desc: "1–4 чел. • Премиум (Prado / Sequoia)",
    flightLabel: "Номер рейса",
    dateLabel: "Дата прилёта (Манас)",
    timeLabel: "Время прилёта (KG UTC+6)",
    passengersLabel: "Пассажиры",
    luggageLabel: "Багаж",
    hotelLabel: "Отель / адрес в Бишкеке",
    hotelPlaceholder: "Например: Hyatt Regency Bishkek или ул. Чуй 150",
    nameLabel: "Имя и фамилия (для таблички)",
    phoneLabel: "Ваш WhatsApp / Telegram",
    emailLabel: "Email (необязательно)",
    notesLabel: "Пожелания",
    notesPlaceholder: "Табличка с именем, остановка за SIM-картой...",
    submitBtn: "Отправить заявку на встречу",
    successTitle: "Заявка на встречу принята!",
    successDesc:
      "Наша команда в Бишкеке подберёт авто и отправит вам марку, госномер и реальное фото машины по коду ниже и в WhatsApp.",
    refLabel: "Код отслеживания",
    trackPlaceholder: "Введите код (напр. FRU-4821)",
    trackBtn: "Найти авто",
    notFound: "Трансфер с таким кодом не найден.",
    statusPending: "Подбираем водителя и авто",
    statusPendingDesc:
      "Команда в Бишкеке назначает проверенного водителя. После подтверждения здесь появятся фото машины и госномер.",
    statusConfirmed: "Подтверждено — вас встретит этот автомобиль ✅",
    driverAssignedTitle: "Назначенный автомобиль и водитель",
    plateLabel: "Госномер",
    carLabel: "Марка и модель",
    driverLabel: "Водитель",
    callDriver: "Написать водителю в WhatsApp",
    fixedPriceBadge: "Без торга в аэропорту • Фиксированная цена",
  },
  ky: {
    badge: "Манас аэропорту (FRU) → Бишкек мейманкана трансфери",
    title: "Кыргызстанга келээрден мурда таксиңизди даярдаңыз",
    subtitle:
      "Учуу номерин, конуу саатын жана мейманканаңызды алдын ала киргизиңиз. Ырасталганда унаанын сүрөтү, маркасы жана мамлекеттик номери дароо сизге жөнөтүлөт.",
    tabBook: "Трансфер буйрутмасы",
    tabTrack: "Унаамды текшерүү",
    vehicleTitle: "1. Унаа классын тандаңыз (туруктуу баа)",
    sedan: "Стандарт Седан",
    sedanDesc: "1–3 киши • 2 чемодан (Camry / Sonata)",
    minivan: "Үй-бүлөлүк Минивэн",
    minivanDesc: "4–6 киши • 5 чемодан (Stepwgn / Alphard)",
    vip4x4: "VIP 4x4 Жол тандабас",
    vip4x4Desc: "1–4 киши • Премиум (Prado / Sequoia)",
    flightLabel: "Рейс номери",
    dateLabel: "Конуу күнү (Манас)",
    timeLabel: "Конуу сааты (KG UTC+6)",
    passengersLabel: "Жүргүнчү саны",
    luggageLabel: "Жүк саны",
    hotelLabel: "Бара турган мейманкана / дарек",
    hotelPlaceholder: "Мисалы: Hyatt Regency Bishkek же Чүй пр.",
    nameLabel: "Аты-жөнүңүз",
    phoneLabel: "WhatsApp / Telegram номериңиз",
    emailLabel: "Email (милдеттүү эмес)",
    notesLabel: "Кошумча маалымат",
    notesPlaceholder: "Аты жазылган такта, SIM-карта...",
    submitBtn: "Манас тосуп алуу өтүнүчүн жөнөтүү",
    successTitle: "Өтүнүчүңүз кабыл алынды!",
    successDesc:
      "Бишкектеги командабыз унааны бекиткенде, айдоочунун унаасынын сүрөтүн, маркасын жана номерин ушул код менен көрө аласыз.",
    refLabel: "Текшерүү коду",
    trackPlaceholder: "Кодду киргизиңиз (мис. FRU-4821)",
    trackBtn: "Унааны текшерүү",
    notFound: "Бул код боюнча буйрутма табылган жок.",
    statusPending: "Айдоочу жана унаа дайындалууда",
    statusPendingDesc:
      "Командабыз учуу саатыңызга ылайык унаа таап жатат. Ырасталганда унаанын сүрөтү жана номери бул жерде ачылат.",
    statusConfirmed: "Ырасталды — сизди ушул унаа алат ✅",
    driverAssignedTitle: "Дайындалган унаа жана айдоочу",
    plateLabel: "Унаа номери",
    carLabel: "Унаа маркасы",
    driverLabel: "Айдоочу",
    callDriver: "Айдоочуга WhatsApp жазуу",
    fixedPriceBadge: "Аэропортто соодалашуу жок • Ачык баа",
  },
  ar: {
    badge: "مطار ماناس (FRU) ← توصيل إلى فندقك في بيشكيك",
    title: "احجز استقبالك من مطار ماناس قبل السفر",
    subtitle:
      "أدخل رقم رحلتك وموعد الوصول واسم الفندق مسبقاً — وعند التأكيد نرسل لك صورة السيارة والماركة ورقم اللوحة وبيانات السائق فوراً.",
    tabBook: "حجز استقبال المطار",
    tabTrack: "تتبع سيارتي ورقم اللوحة",
    vehicleTitle: "1. اختر فئة السيارة (سعر ثابت وشفاف)",
    sedan: "سيدان قياسي",
    sedanDesc: "1–3 ركاب • حقيبتان (Camry / Sonata)",
    minivan: "ميني فان عائلي",
    minivanDesc: "4–6 ركاب • 5 حقائب (Stepwgn / Alphard)",
    vip4x4: "دفع رباعي فاخر VIP",
    vip4x4Desc: "1–4 ركاب • فخامة (Prado / Sequoia)",
    flightLabel: "رقم الرحلة",
    dateLabel: "تاريخ الوصول (مطار ماناس)",
    timeLabel: "وقت الهبوط (توقيت قيرغيزستان)",
    passengersLabel: "عدد الركاب",
    luggageLabel: "عدد الحقائب",
    hotelLabel: "اسم الفندق أو العنوان في بيشكيك",
    hotelPlaceholder: "مثال: Hyatt Regency Bishkek",
    nameLabel: "الاسم الكامل (للوحة الاستقبال)",
    phoneLabel: "رقم واتساب / تيليغرام",
    emailLabel: "البريد الإلكتروني (اختياري)",
    notesLabel: "ملاحظات إضافية",
    notesPlaceholder: "مقعد أطفال، شراء شريحة SIM...",
    submitBtn: "إرسال طلب استقبال المطار",
    successTitle: "تم استلام طلب الاستقبال!",
    successDesc:
      "سيقوم فريقنا في بيشكيك بتعيين السائق وإرسال صورة السيارة وماركتها ورقم اللوحة عبر هذا الرمز وعبر واتساب.",
    refLabel: "رمز التتبع الخاص بك",
    trackPlaceholder: "أدخل رمز التتبع (مثال: FRU-4821)",
    trackBtn: "عرض سيارتي",
    notFound: "لم يتم العثور على حجز بهذا الرمز.",
    statusPending: "جاري تعيين السائق والسيارة",
    statusPendingDesc:
      "يقوم فريقنا بتأكيد سيارة موثّقة لموعد رحلتك. ستظهر صورة السيارة ورقم اللوحة هنا فور التأكيد.",
    statusConfirmed: "تم التأكيد — هذه السيارة ستستقبلك ✅",
    driverAssignedTitle: "بيانات السيارة والسائق المعيّن",
    plateLabel: "رقم اللوحة",
    carLabel: "نوع السيارة",
    driverLabel: "السائق",
    callDriver: "تواصل مع السائق عبر واتساب",
    fixedPriceBadge: "بدون مساومة في المطار • سعر ثابت",
  },
  ko: {
    badge: "마나스 공항(FRU) → 비슈케크 호텔 픽업",
    title: "키르기스스탄 도착 전 공항 픽업을 미리 예약하세요",
    subtitle:
      "항공편명, 도착 시간, 호텔 주소를 미리 입력하시면 새벽 도착도 검증된 기사가 마중 나갑니다. 확정 시 차량 사진, 차종, 번호판을 즉시 보내드립니다.",
    tabBook: "공항 픽업 예약",
    tabTrack: "배정 차량·번호판 조회",
    vehicleTitle: "1. 차량 등급 선택 (투명한 고정 요금)",
    sedan: "스탠다드 세단",
    sedanDesc: "1~3인 • 캐리어 2개 (Camry / Sonata)",
    minivan: "패밀리 미니밴",
    minivanDesc: "4~6인 • 캐리어 5개 (Stepwgn / Alphard)",
    vip4x4: "VIP 4x4 SUV",
    vip4x4Desc: "1~4인 • 프리미엄 (Prado / Sequoia)",
    flightLabel: "항공편명",
    dateLabel: "마나스 도착 날짜",
    timeLabel: "도착 시간 (현지 UTC+6)",
    passengersLabel: "인원 수",
    luggageLabel: "수하물 개수",
    hotelLabel: "비슈케크 호텔명 / 주소",
    hotelPlaceholder: "예: Hyatt Regency Bishkek",
    nameLabel: "성함 (공항 피켓용)",
    phoneLabel: "WhatsApp / 텔레그램 번호",
    emailLabel: "이메일 (선택)",
    notesLabel: "추가 요청사항",
    notesPlaceholder: "유심 구매 정차, 네임보드 등...",
    submitBtn: "마나스 공항 픽업 신청",
    successTitle: "픽업 신청이 접수되었습니다!",
    successDesc:
      "비슈케크 팀이 차량을 배정하면 아래 조회 코드와 WhatsApp으로 차량 사진, 차종, 번호판을 보내드립니다.",
    refLabel: "조회 코드",
    trackPlaceholder: "코드 입력 (예: FRU-4821)",
    trackBtn: "차량 확인",
    notFound: "해당 코드의 예약을 찾을 수 없습니다.",
    statusPending: "차량 및 기사 배정 중",
    statusPendingDesc:
      "도착 시간에 맞는 검증된 차량을 배정 중입니다. 확정되면 차량 사진과 번호판이 여기에 표시됩니다.",
    statusConfirmed: "확정됨 — 이 차량이 마중 나갑니다 ✅",
    driverAssignedTitle: "배정 차량 및 기사 정보",
    plateLabel: "차량 번호판",
    carLabel: "차종 및 모델",
    driverLabel: "담당 기사",
    callDriver: "기사님께 WhatsApp 연락",
    fixedPriceBadge: "공항 바가지 걱정 없음 • 고정 요금",
  },
};

const VEHICLE_OPTIONS: { id: VehicleClass; priceUsd: number }[] = [
  { id: "sedan", priceUsd: 22 },
  { id: "comfort_minivan", priceUsd: 34 },
  { id: "vip_4x4", priceUsd: 48 },
];

export function AirportTransferExperience({ locale }: { locale: SupportedLocale }) {
  const c = COPY[locale] ?? COPY.en;
  const [mode, setMode] = useState<"book" | "track">("book");

  // Booking Form State
  const [vehicleClass, setVehicleClass] = useState<VehicleClass>("sedan");
  const [flightNumber, setFlightNumber] = useState("");
  const [arrivalDate, setArrivalDate] = useState("2027-06-20");
  const [arrivalTime, setArrivalTime] = useState("04:30");
  const [passengersCount, setPassengersCount] = useState(2);
  const [luggageCount, setLuggageCount] = useState(2);
  const [hotelNameAddress, setHotelNameAddress] = useState("");
  const [travelerName, setTravelerName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [payingOnline, setPayingOnline] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [createdRef, setCreatedRef] = useState<string | null>(null);

  // Tracker State
  const [trackCode, setTrackCode] = useState("");
  const [tracking, setTracking] = useState(false);
  const [tracked, setTracked] = useState<TrackedTransfer | null>(null);
  const [trackError, setTrackError] = useState<string | null>(null);

  async function lookupRef(refToFetch: string) {
    const clean = refToFetch.trim().toUpperCase();
    if (!clean) return;
    setTracking(true);
    setTrackError(null);
    setTracked(null);
    try {
      const res = await fetch(`/api/transfers/track?ref=${encodeURIComponent(clean)}`);
      const data = (await res.json()) as {
        found?: boolean;
        transfer?: TrackedTransfer;
        error?: string;
      };
      if (!res.ok || !data.found || !data.transfer) {
        setTrackError(c.notFound);
        return;
      }
      setTracked(data.transfer);
    } catch {
      setTrackError(c.notFound);
    } finally {
      setTracking(false);
    }
  }

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const refParam = params.get("ref");
      if (refParam) {
        setMode("track");
        setTrackCode(refParam.toUpperCase());
        void lookupRef(refParam);
      }
    } catch {
      // ignore
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/transfers/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          travelerName: travelerName.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          flightNumber: flightNumber.trim().toUpperCase(),
          arrivalDate,
          arrivalTime,
          passengersCount,
          luggageCount,
          hotelNameAddress: hotelNameAddress.trim(),
          vehicleClass,
          notes: notes.trim(),
          locale,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        bookingRef?: string;
        error?: string;
      };
      if (!res.ok || !data.ok || !data.bookingRef) {
        throw new Error(data.error ?? "Failed to submit transfer");
      }
      setCreatedRef(data.bookingRef);
      setTrackCode(data.bookingRef);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Error");
    } finally {
      setSubmitting(false);
    }
  }

  const selectedPriceUsd =
    VEHICLE_OPTIONS.find((v) => v.id === vehicleClass)?.priceUsd ?? 18;

  const supportWa =
    process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP?.replace(/[^\d]/g, "") || "996709391777";

  return (
    <div className="relative min-h-screen overflow-hidden pb-20 pt-28 sm:pt-32">
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0a1c33] via-[#060d18] to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-5xl px-4 text-start sm:px-6">
        <span className="inline-flex items-center gap-2 rounded-full border border-teal-400/35 bg-teal-500/15 px-3.5 py-1.5 text-xs font-extrabold text-teal-200">
          <PlaneLanding className="h-3.5 w-3.5" />
          {c.badge}
        </span>

        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
          {c.title}
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {c.subtitle}
        </p>

        {/* Mode Switcher */}
        <div className="mt-6 inline-flex flex-wrap gap-1.5 rounded-full border border-white/15 bg-white/[0.06] p-1.5 backdrop-blur-xl">
          <button
            type="button"
            onClick={() => setMode("book")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
              mode === "book"
                ? "bg-brand-accent text-white shadow-md shadow-brand-accent/30"
                : "text-slate-200 hover:bg-white/10"
            }`}
          >
            <PlaneLanding className="h-3.5 w-3.5" />
            {c.tabBook}
          </button>
          <button
            type="button"
            onClick={() => setMode("track")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition ${
              mode === "track"
                ? "bg-[#19B22E] text-white shadow-md shadow-emerald-500/30"
                : "text-slate-200 hover:bg-white/10"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            {c.tabTrack}
          </button>
        </div>

        {mode === "book" ? (
          <div className="mt-8">
            {createdRef ? (
              <div className="glass-panel rounded-[28px] border-emerald-400/35 p-6 sm:p-8">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1.5 text-xs font-black text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  {c.successTitle}
                </span>

                <div className="mt-4 flex flex-wrap items-baseline gap-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {c.refLabel}:
                  </span>
                  <span className="rounded-xl border border-teal-400/40 bg-teal-500/15 px-4 py-1.5 font-mono text-2xl font-black text-teal-200">
                    {createdRef}
                  </span>
                </div>

                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300">
                  {c.successDesc}
                </p>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button
                    type="button"
                    disabled={payingOnline}
                    onClick={async () => {
                      if (!createdRef) return;
                      setPayingOnline(true);
                      try {
                        const res = await fetch("/api/payments/checkout", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            orderId: createdRef,
                            userId: "guest-transfer-user",
                            entityType: "airport_transfer",
                            amountUsd: selectedPriceUsd,
                            description: `Manas FRU Airport Transfer (${createdRef}) — ${vehicleClass}`,
                            locale,
                            customerEmail: contactEmail || undefined,
                            returnPath: `/${locale}/trips`,
                          }),
                        });
                        const data = (await res.json()) as {
                          session?: { checkoutUrl?: string };
                        };
                        if (res.ok && data.session?.checkoutUrl) {
                          window.location.href = data.session.checkoutUrl;
                        }
                      } finally {
                        setPayingOnline(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-5 py-2.5 text-xs font-black text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                  >
                    💳 {payingOnline ? "..." : `Pay Online ($${selectedPriceUsd})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMode("track");
                      void lookupRef(createdRef);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#19B22E] px-5 py-2.5 text-xs font-black text-white shadow-lg transition hover:bg-[#159926]"
                  >
                    <Car className="h-4 w-4" />
                    {c.tabTrack} ({createdRef})
                  </button>
                  <a
                    href={`https://wa.me/${supportWa}?text=${encodeURIComponent(`SaparGo Manas Transfer ${createdRef} — Flight ${flightNumber.toUpperCase()} (${arrivalDate} ${arrivalTime}) → ${hotelNameAddress}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/15 px-5 py-2.5 text-xs font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <MessageCircle className="h-4 w-4" />
                    WhatsApp
                  </a>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Vehicle Class Selector */}
                <div className="glass-panel rounded-[28px] p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-black uppercase tracking-wider text-teal-200">
                      {c.vehicleTitle}
                    </h2>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300">
                      <ShieldCheck className="h-4 w-4" />
                      {c.fixedPriceBadge}
                    </span>
                  </div>

                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    {VEHICLE_OPTIONS.map((v) => {
                      const active = vehicleClass === v.id;
                      const label =
                        v.id === "sedan"
                          ? c.sedan
                          : v.id === "comfort_minivan"
                            ? c.minivan
                            : c.vip4x4;
                      const desc =
                        v.id === "sedan"
                          ? c.sedanDesc
                          : v.id === "comfort_minivan"
                            ? c.minivanDesc
                            : c.vip4x4Desc;
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setVehicleClass(v.id)}
                          className={`flex flex-col justify-between rounded-2xl border p-4 text-start transition ${
                            active
                              ? "border-brand-accent bg-orange-500/15 ring-2 ring-brand-accent/50"
                              : "border-white/10 bg-white/[0.04] hover:border-white/25"
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between">
                              <Car className="h-5 w-5 text-orange-300" />
                              <span className="text-xl font-black text-white">${v.priceUsd}</span>
                            </div>
                            <div className="mt-2.5 text-sm font-extrabold text-white">{label}</div>
                            <div className="mt-1 text-xs text-slate-300">{desc}</div>
                          </div>
                          <div className="mt-3 text-[11px] font-bold text-teal-300">
                            ~{Math.round(v.priceUsd * DEFAULT_USD_TO_KGS_RATE).toLocaleString("en-US")} KGS
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Flight & Hotel Form */}
                <div className="glass-panel grid gap-4 rounded-[28px] p-5 sm:grid-cols-2 sm:p-7">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <PlaneLanding className="h-3.5 w-3.5 text-teal-300" />
                      {c.flightLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={flightNumber}
                      onChange={(e) => setFlightNumber(e.target.value)}
                      placeholder="TK 344 / FZ 1401 / KC 109"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white uppercase placeholder:normal-case placeholder:text-slate-500 focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                        <Calendar className="h-3.5 w-3.5 text-teal-300" />
                        {c.dateLabel} *
                      </label>
                      <input
                        type="date"
                        required
                        value={arrivalDate}
                        onChange={(e) => setArrivalDate(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm text-white focus:border-brand-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                        <Clock className="h-3.5 w-3.5 text-teal-300" />
                        {c.timeLabel} *
                      </label>
                      <input
                        type="time"
                        required
                        value={arrivalTime}
                        onChange={(e) => setArrivalTime(e.target.value)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-3 text-sm text-white focus:border-brand-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Hotel className="h-3.5 w-3.5 text-orange-300" />
                      {c.hotelLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={hotelNameAddress}
                      onChange={(e) => setHotelNameAddress(e.target.value)}
                      placeholder={c.hotelPlaceholder}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                        <Users className="h-3.5 w-3.5 text-teal-300" />
                        {c.passengersLabel}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={12}
                        value={passengersCount}
                        onChange={(e) => setPassengersCount(Number(e.target.value) || 1)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white focus:border-brand-accent focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-200">
                        <Briefcase className="h-3.5 w-3.5 text-teal-300" />
                        {c.luggageLabel}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={luggageCount}
                        onChange={(e) => setLuggageCount(Number(e.target.value) || 0)}
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white focus:border-brand-accent focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-200">
                      {c.nameLabel} *
                    </label>
                    <input
                      type="text"
                      required
                      value={travelerName}
                      onChange={(e) => setTravelerName(e.target.value)}
                      placeholder="Ahmet Yılmaz / Anna Kim"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-200">
                      {c.phoneLabel} *
                    </label>
                    <input
                      type="tel"
                      required
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="+90 555 ... / +971 50 ..."
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-bold text-slate-200">
                      {c.emailLabel}
                    </label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="traveler@email.com"
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm text-white placeholder:text-slate-500 focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-bold text-slate-200">
                      {c.notesLabel}
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={c.notesPlaceholder}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-brand-accent focus:outline-none"
                    />
                  </div>

                  {errorMsg && (
                    <div className="sm:col-span-2 rounded-xl border border-rose-400/40 bg-rose-500/15 px-4 py-2.5 text-xs font-bold text-rose-200">
                      {errorMsg}
                    </div>
                  )}

                  <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <div>
                      <div className="text-xs text-slate-400">Manas FRU → Bishkek</div>
                      <div className="text-2xl font-black text-white">
                        ${selectedPriceUsd}{" "}
                        <span className="text-xs font-bold text-teal-300">
                          (~{Math.round(selectedPriceUsd * DEFAULT_USD_TO_KGS_RATE).toLocaleString("en-US")} KGS)
                        </span>
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3.5 text-sm font-black text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                    >
                      <Send className="h-4 w-4" />
                      {submitting ? "..." : c.submitBtn}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* TRACK MY ASSIGNED CAR, PLATE & PHOTO */
          <div className="mt-8 space-y-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void lookupRef(trackCode);
              }}
              className="glass-panel flex flex-col gap-3 rounded-[26px] p-5 sm:flex-row"
            >
              <input
                type="text"
                required
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value.toUpperCase())}
                placeholder={c.trackPlaceholder}
                className="flex-1 rounded-xl border border-white/15 bg-black/40 px-4 py-3 font-mono text-sm font-bold text-white uppercase placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:text-slate-400 focus:border-[#19B22E] focus:outline-none"
              />
              <button
                type="submit"
                disabled={tracking}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#19B22E] px-6 py-3 text-sm font-black text-white shadow-md transition hover:bg-[#159926] disabled:opacity-60"
              >
                <Search className="h-4 w-4" />
                {tracking ? "..." : c.trackBtn}
              </button>
            </form>

            {trackError && (
              <div className="rounded-2xl border border-amber-400/35 bg-amber-500/15 p-4 text-xs font-bold text-amber-200">
                {trackError}
              </div>
            )}

            {tracked && (
              <div className="glass-panel overflow-hidden rounded-[28px] border-white/15">
                <div className="border-b border-white/10 bg-white/[0.04] p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-lg font-black text-teal-300">
                      {tracked.booking_ref}
                    </span>
                    <span
                      className={`rounded-full px-3.5 py-1 text-xs font-black ${
                        tracked.status === "confirmed" || tracked.status === "completed"
                          ? "bg-emerald-500/20 text-emerald-300"
                          : "bg-amber-500/20 text-amber-200"
                      }`}
                    >
                      {tracked.status === "confirmed" || tracked.status === "completed"
                        ? c.statusConfirmed
                        : c.statusPending}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-2 text-xs text-slate-300 sm:grid-cols-3">
                    <div>
                      ✈️ <strong>{tracked.flight_number}</strong> •{" "}
                      {tracked.arrival_datetime.slice(0, 16).replace("T", " ")}
                    </div>
                    <div>🏨 {tracked.hotel_name_address}</div>
                    <div>
                      👤 {tracked.traveler_name} ({tracked.passengers_count} pax, {tracked.luggage_count} bags)
                    </div>
                  </div>
                </div>

                {tracked.status === "confirmed" || tracked.status === "completed" ? (
                  <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-12">
                    {/* Vehicle Photo */}
                    <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#0b192c] md:col-span-6">
                      {tracked.assigned_car_photo_url ? (
                        <img
                          src={tracked.assigned_car_photo_url}
                          alt={tracked.assigned_car_brand ?? "Assigned Transfer Vehicle"}
                          className="h-64 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-64 flex-col items-center justify-center gap-2 text-slate-400">
                          <Car className="h-12 w-12 text-teal-400/60" />
                          <span className="text-xs font-semibold">
                            {tracked.assigned_car_brand ?? "Verified SaparGo Vehicle"}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Car Plate + Brand + Driver Details */}
                    <div className="flex flex-col justify-between space-y-4 md:col-span-6">
                      <div>
                        <h3 className="text-sm font-black uppercase tracking-wider text-emerald-300">
                          {c.driverAssignedTitle}
                        </h3>

                        {/* Kyrgyzstan License Plate Style Badge */}
                        {tracked.assigned_car_plate && (
                          <div className="mt-3">
                            <span className="text-[11px] font-bold text-slate-400">
                              {c.plateLabel}
                            </span>
                            <div className="mt-1 inline-flex items-center gap-2.5 rounded-xl border-2 border-slate-900 bg-white px-4 py-2 text-slate-950 shadow-lg">
                              <span className="rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                                KG
                              </span>
                              <span className="font-mono text-xl font-black tracking-wider">
                                {tracked.assigned_car_plate}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="mt-4 space-y-2 text-sm">
                          <div>
                            <span className="text-xs text-slate-400">{c.carLabel}: </span>
                            <strong className="text-white">
                              {tracked.assigned_car_brand ?? "—"}
                            </strong>
                          </div>
                          <div>
                            <span className="text-xs text-slate-400">{c.driverLabel}: </span>
                            <strong className="text-white">
                              {tracked.assigned_driver_name ?? "—"}
                            </strong>
                          </div>
                          {tracked.admin_note && (
                            <p className="rounded-xl border border-teal-400/25 bg-teal-500/10 p-3 text-xs text-teal-100">
                              {tracked.admin_note}
                            </p>
                          )}
                        </div>
                      </div>

                      {tracked.assigned_driver_phone && (
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`https://wa.me/${tracked.assigned_driver_phone.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full bg-[#19B22E] px-5 py-2.5 text-xs font-black text-white hover:bg-[#159926]"
                          >
                            <MessageCircle className="h-4 w-4" />
                            {c.callDriver}
                          </a>
                          <a
                            href={`tel:${tracked.assigned_driver_phone}`}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20"
                          >
                            <Phone className="h-3.5 w-3.5" />
                            {tracked.assigned_driver_phone}
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-sm text-slate-300">{c.statusPendingDesc}</div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
