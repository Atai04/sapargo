"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import {
  ArrowUpDown,
  BadgeCheck,
  Building2,
  CalendarDays,
  Clock,
  Heart,
  MapPin,
  Minus,
  Plus,
  Search,
  Send,
  ShoppingCart,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { BusinessCategory, PublicTourFeedItem } from "@/lib/marketplace-logic";
import { useAuth } from "./AuthProvider";
import { BookingVoucherCard } from "./BookingVoucherCard";
import { useCart } from "./CartProvider";
import { useCurrency } from "./CurrencyProvider";
import { useFavorites } from "./FavoritesProvider";

const CATEGORY_PILLS: { id: "all" | BusinessCategory; emoji: string; tr: string; en: string; ru: string }[] = [
  { id: "all", emoji: "✨", tr: "Tümü", en: "All", ru: "Все" },
  { id: "tour", emoji: "🏔", tr: "Turlar", en: "Tours", ru: "Туры" },
  { id: "hotel", emoji: "🏨", tr: "Oteller", en: "Hotels", ru: "Отели" },
  { id: "yurt", emoji: "⛺", tr: "Boz Üy", en: "Yurt Camps", ru: "Боз үй" },
  { id: "taxi", emoji: "🚕", tr: "Taksi", en: "Taxi", ru: "Такси" },
];

interface FeedLabels {
  badge: string;
  title: string;
  subtitle: string;
  companyCta: string;
  allFilter: string;
  perPerson: string;
  seatsLeft: string;
  soldOut: string;
  days: string;
  bookBtn: string;
  emptyTitle: string;
  emptyDesc: string;
  emptyCta: string;
  modalTitle: string;
  peopleLabel: string;
  nameLabel: string;
  phoneLabel: string;
  notesLabel: string;
  totalLabel: string;
  submitBtn: string;
  sendingBtn: string;
  successTitle: string;
  successDesc: string;
  closeBtn: string;
}

const LABELS: Record<SupportedLocale, FeedLabels> = {
  tr: {
    badge: "Doğrulanmış Yerel Tur Şirketleri",
    title: "Kırgızistan Grup Turları Akışı",
    subtitle:
      "Onaylı yerel tur şirketlerinin haftalık turlarını Instagram gibi kaydırarak incele, beğendiğin tura tıkla ve kişi sayısını gönder.",
    companyCta: "Tur Şirketi misin? Hesap Aç →",
    allFilter: "Tümü",
    perPerson: "/ kişi",
    seatsLeft: "koltuk kaldı",
    soldOut: "Doldu",
    days: "gün",
    bookBtn: "Kişi Sayısı Seç & Katıl",
    emptyTitle: "Henüz yayınlanmış tur yok",
    emptyDesc:
      "Onaylı tur şirketleri turlarını eklediğinde burada Instagram akışı gibi görünecek. Bir tur şirketiysen hemen hesabını açıp ilk turunu paylaşabilirsin.",
    emptyCta: "Tur Şirketi Hesabı Aç",
    modalTitle: "Tura Katıl",
    peopleLabel: "Kaç Kişi Katılacaksınız?",
    nameLabel: "Ad Soyad",
    phoneLabel: "WhatsApp / Telefon",
    notesLabel: "Not (isteğe bağlı)",
    totalLabel: "Toplam Tutar",
    submitBtn: "Talebi Gönder",
    sendingBtn: "Gönderiliyor...",
    successTitle: "Rezervasyon Talebin Alındı!",
    successDesc:
      "Tur şirketi bilgilerini aldı ve WhatsApp üzerinden buluşma detaylarını paylaşacak.",
    closeBtn: "Kapat",
  },
  en: {
    badge: "Verified Local Tour Companies",
    title: "Kyrgyzstan Group Tours Feed",
    subtitle:
      "Scroll upcoming group departures from verified local tour operators, pick the tour you love, and choose how many seats you need.",
    companyCta: "Run a Tour Company? Open Account →",
    allFilter: "All",
    perPerson: "/ person",
    seatsLeft: "seats left",
    soldOut: "Full",
    days: "days",
    bookBtn: "Select People & Join",
    emptyTitle: "No tours published yet",
    emptyDesc:
      "Verified tour companies will appear here as soon as they post their upcoming departures. Are you a local operator? Open your company account now.",
    emptyCta: "Open Tour Company Account",
    modalTitle: "Join This Tour",
    peopleLabel: "How many people?",
    nameLabel: "Full Name",
    phoneLabel: "WhatsApp / Phone",
    notesLabel: "Notes (optional)",
    totalLabel: "Total Price",
    submitBtn: "Send Booking Request",
    sendingBtn: "Sending...",
    successTitle: "Booking Request Sent!",
    successDesc:
      "The tour company received your request and will confirm meeting details via WhatsApp.",
    closeBtn: "Close",
  },
  ru: {
    badge: "Проверенные туркомпании Кыргызстана",
    title: "Лента групповых туров",
    subtitle:
      "Листайте ближайшие туры проверенных компаний как в Instagram, выбирайте маршрут и отправляйте количество человек.",
    companyCta: "Вы туркомпания? Открыть аккаунт →",
    allFilter: "Все",
    perPerson: "/ чел.",
    seatsLeft: "мест свободно",
    soldOut: "Мест нет",
    days: "дн.",
    bookBtn: "Выбрать кол-во человек",
    emptyTitle: "Пока нет опубликованных туров",
    emptyDesc:
      "Как только одобренные туркомпании добавят ближайшие выезды, они появятся здесь. Если вы организатор туров — откройте аккаунт компании.",
    emptyCta: "Открыть аккаунт туркомпании",
    modalTitle: "Записаться на тур",
    peopleLabel: "Сколько человек?",
    nameLabel: "Имя и фамилия",
    phoneLabel: "WhatsApp / Телефон",
    notesLabel: "Комментарий (необязательно)",
    totalLabel: "Итого",
    submitBtn: "Отправить заявку",
    sendingBtn: "Отправляем...",
    successTitle: "Заявка отправлена!",
    successDesc:
      "Туркомпания получила вашу заявку и свяжется с вами в WhatsApp для подтверждения.",
    closeBtn: "Закрыть",
  },
  ky: {
    badge: "Текшерилген жергиликтүү туркомпаниялар",
    title: "Кыргызстан топтук турлар лентасы",
    subtitle:
      "Жергиликтүү туркомпаниялардын жакынкы турларын Instagram сыяктуу сыдырып тандап, канча киши барарыңызды жөнөтүңүз.",
    companyCta: "Туркомпаниясызбы? Аккаунт ачуу →",
    allFilter: "Баары",
    perPerson: "/ киши",
    seatsLeft: "орун калды",
    soldOut: "Толду",
    days: "күн",
    bookBtn: "Киши санын тандоо",
    emptyTitle: "Азырынча тур жарыялана элек",
    emptyDesc:
      "Бекитилген туркомпаниялар турларын кошкондо бул жерде көрүнөт. Эгер тур уюштурсаңыз, компания аккаунтун ачыңыз.",
    emptyCta: "Компания аккаунтун ачуу",
    modalTitle: "Турга жазылуу",
    peopleLabel: "Канча киши барасыз?",
    nameLabel: "Аты-жөнү",
    phoneLabel: "WhatsApp / Телефон",
    notesLabel: "Кошумча маалымат",
    totalLabel: "Жалпы баасы",
    submitBtn: "Өтүнмө жөнөтүү",
    sendingBtn: "Жөнөтүлүүдө...",
    successTitle: "Өтүнмөңүз кабыл алынды!",
    successDesc:
      "Туркомпания сиздин өтүнмөңүздү алды жана WhatsApp аркылуу байланышат.",
    closeBtn: "Жабуу",
  },
  ar: {
    badge: "شركات سياحة محلية موثقة",
    title: "جولات قيرغيزستان الجماعية",
    subtitle:
      "تصفح الرحلات القادمة من الشركات السياحية الموثقة، اختر الرحلة المناسبة، وحدد عدد الأشخاص بسهولة.",
    companyCta: "هل لديك شركة سياحة؟ افتح حساباً →",
    allFilter: "الكل",
    perPerson: "/ شخص",
    seatsLeft: "مقاعد متبقية",
    soldOut: "مكتمل",
    days: "أيام",
    bookBtn: "اختر عدد الأشخاص واحجز",
    emptyTitle: "لا توجد جولات منشورة بعد",
    emptyDesc:
      "ستظهر جولات الشركات الموثقة هنا فور نشرها. إذا كنت تدير شركة سياحة، يمكنك فتح حسابك الآن.",
    emptyCta: "فتح حساب شركة سياحة",
    modalTitle: "الانضمام إلى الجولة",
    peopleLabel: "كم عدد الأشخاص؟",
    nameLabel: "الاسم الكامل",
    phoneLabel: "واتساب / الهاتف",
    notesLabel: "ملاحظات (اختياري)",
    totalLabel: "الإجمالي",
    submitBtn: "إرسال الطلب",
    sendingBtn: "جاري الإرسال...",
    successTitle: "تم إرسال طلبك بنجاح!",
    successDesc: "استلمت الشركة السياحية طلبك وستتواصل معك عبر واتساب.",
    closeBtn: "إغلاق",
  },
  ko: {
    badge: "인증된 현지 투어 회사",
    title: "키르기스스탄 그룹 투어 피드",
    subtitle:
      "인증된 현지 투어 회사의 주간 출발 투어를 인스타그램처럼 둘러보고 원하는 인원수를 바로 신청하세요.",
    companyCta: "투어 회사이신가요? 파트너 계정 열기 →",
    allFilter: "전체",
    perPerson: "/ 1인",
    seatsLeft: "자리 남음",
    soldOut: "마감",
    days: "일",
    bookBtn: "인원 선택 및 신청",
    emptyTitle: "아직 등록된 투어가 없습니다",
    emptyDesc:
      "승인된 투어 회사가 일정을 올리면 여기에 표시됩니다. 현지 투어 운영자라면 지금 회사 계정을 개설하세요.",
    emptyCta: "투어 회사 계정 개설",
    modalTitle: "투어 참가 신청",
    peopleLabel: "참가 인원",
    nameLabel: "이름",
    phoneLabel: "WhatsApp / 전화번호",
    notesLabel: "메모 (선택)",
    totalLabel: "총 금액",
    submitBtn: "신청 보내기",
    sendingBtn: "전송 중...",
    successTitle: "투어 신청이 완료되었습니다!",
    successDesc: "투어 회사가 신청을 받았으며 WhatsApp으로 안내드릴 예정입니다.",
    closeBtn: "닫기",
  },
};

export function TourMarketplaceFeed({ locale }: { locale: SupportedLocale }) {
  const L = LABELS[locale] ?? LABELS.en;
  const { user } = useAuth();
  const { currency, formatPrice } = useCurrency();
  const { addItem } = useCart();
  const { isFavorite, toggleFavorite } = useFavorites();
  const router = useRouter();
  const searchParams = useSearchParams();

  const initialCat = searchParams.get("category") as BusinessCategory | null;
  const initialDest = searchParams.get("destination") || "all";
  const initialQuery = searchParams.get("q") || "";
  const initialGuests = Number(searchParams.get("guests") || 2);

  const [tours, setTours] = useState<PublicTourFeedItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<"all" | BusinessCategory>(
    initialCat && ["tour", "hotel", "yurt", "taxi"].includes(initialCat) ? initialCat : "all",
  );
  const [filterSlug, setFilterSlug] = useState(initialDest);
  const [searchQuery, setSearchQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<"recommended" | "price_asc" | "price_desc" | "date_asc" | "seats_desc">(
    "recommended",
  );

  // Booking modal state
  const [selectedTour, setSelectedTour] = useState<PublicTourFeedItem | null>(null);
  const [peopleCount, setPeopleCount] = useState(
    Number.isFinite(initialGuests) && initialGuests >= 1 ? initialGuests : 2,
  );
  const [travelerName, setTravelerName] = useState("");
  const [travelerPhone, setTravelerPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    bookingRef: string;
    ticketToken?: string;
    tourTitle: string;
    companyName: string;
    peopleCount: number;
    totalUsd: number;
  } | null>(null);

  const loadFeed = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (categoryFilter !== "all") params.set("category", categoryFilter);
      if (filterSlug !== "all") params.set("destination", filterSlug);
      if (searchQuery.trim()) params.set("q", searchQuery.trim());
      if (sortBy !== "recommended") params.set("sort", sortBy);
      const qs = params.toString();
      const res = await fetch(`/api/tours/feed${qs ? `?${qs}` : ""}`, { cache: "no-store" });
      const json = (await res.json()) as { tours?: PublicTourFeedItem[] };
      setTours(json.tours ?? []);
    } catch {
      setTours([]);
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, filterSlug, searchQuery, sortBy]);

  // Sync active filters to URL so Back/Forward & shared links preserve exact query state
  useEffect(() => {
    const params = new URLSearchParams();
    if (categoryFilter !== "all") params.set("category", categoryFilter);
    if (filterSlug !== "all") params.set("destination", filterSlug);
    if (searchQuery.trim()) params.set("q", searchQuery.trim());
    if (sortBy !== "recommended") params.set("sort", sortBy);
    const qs = params.toString();
    router.replace(`/${locale}/tours${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [categoryFilter, filterSlug, searchQuery, sortBy, locale, router]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  useEffect(() => {
    if (user?.user_metadata?.full_name && !travelerName) {
      setTravelerName(String(user.user_metadata.full_name));
    }
  }, [user, travelerName]);

  const destinationFilters = useMemo(() => {
    const unique = Array.from(new Set(tours.map((t) => t.destination_slug)));
    return unique;
  }, [tours]);

  const filteredTours = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = tours.filter((t) => {
      const cat = t.category ?? t.company_type ?? "tour";
      if (categoryFilter !== "all" && cat !== categoryFilter) return false;
      if (filterSlug !== "all" && t.destination_slug !== filterSlug) return false;
      if (q) {
        const hay = `${t.title} ${t.company_name} ${t.departure_city} ${t.destination_slug} ${t.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === "price_asc") {
      return [...list].sort((a, b) => Number(a.price_per_person_usd) - Number(b.price_per_person_usd));
    }
    if (sortBy === "price_desc") {
      return [...list].sort((a, b) => Number(b.price_per_person_usd) - Number(a.price_per_person_usd));
    }
    if (sortBy === "date_asc") {
      return [...list].sort((a, b) => a.departure_date.localeCompare(b.departure_date));
    }
    if (sortBy === "seats_desc") {
      return [...list].sort((a, b) => b.seats_left - a.seats_left);
    }
    return list;
  }, [tours, categoryFilter, filterSlug, searchQuery, sortBy]);

  function getUnitLabel(item: PublicTourFeedItem) {
    const unit = item.price_unit ?? "person";
    if (unit === "night") return locale === "tr" ? "/ gece" : locale === "ru" || locale === "ky" ? "/ ночь" : "/ night";
    if (unit === "car") return locale === "tr" ? "/ araç" : locale === "ru" || locale === "ky" ? "/ авто" : "/ car";
    return L.perPerson;
  }

  function openBookingModal(tour: PublicTourFeedItem) {
    setSelectedTour(tour);
    setPeopleCount(Math.min(2, Math.max(1, tour.seats_left)));
    setErrorMsg(null);
    setConfirmation(null);
  }

  async function handleBookSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTour || !travelerName.trim() || !travelerPhone.trim()) return;
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/tours/book", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tourId: selectedTour.id,
          travelerName: travelerName.trim(),
          travelerPhone: travelerPhone.trim(),
          peopleCount,
          notes: notes.trim(),
          travelerUserId: user?.id,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        bookingRef?: string;
        ticketToken?: string;
        tourTitle?: string;
        companyName?: string;
        peopleCount?: number;
        totalUsd?: number;
        seatsLeft?: number;
      };
      if (!res.ok || !json.ok) {
        setErrorMsg(json.error ?? "Booking failed");
        return;
      }
      setConfirmation({
        bookingRef: json.bookingRef ?? "TOUR",
        ticketToken: json.ticketToken,
        tourTitle: json.tourTitle ?? selectedTour.title,
        companyName: json.companyName ?? selectedTour.company_name,
        peopleCount: json.peopleCount ?? peopleCount,
        totalUsd: json.totalUsd ?? selectedTour.price_per_person_usd * peopleCount,
      });
      setNotes("");
      void loadFeed();
    } catch {
      setErrorMsg("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060d18] pb-20 pt-28 text-white sm:pt-32">
      {/* Header */}
      <section className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-xs font-bold text-emerald-200">
              <BadgeCheck className="h-3.5 w-3.5 text-emerald-300" />
              {L.badge}
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">{L.title}</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300">{L.subtitle}</p>
          </div>

          <Link
            href={`/${locale}/company`}
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-orange-400/40 bg-orange-500/15 px-4 py-2.5 text-xs font-extrabold text-orange-200 transition hover:bg-orange-500/25"
          >
            <Building2 className="h-4 w-4" />
            {L.companyCta}
          </Link>
        </div>

        {/* Business Category Pills (All | Tours | Hotels | Yurt Camps | Taxi) */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORY_PILLS.map((pill) => {
            const label = locale === "tr" ? pill.tr : locale === "ru" || locale === "ky" ? pill.ru : pill.en;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => setCategoryFilter(pill.id)}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  categoryFilter === pill.id
                    ? "bg-brand-accent text-white shadow"
                    : "border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10"
                }`}
              >
                {pill.emoji} {label}
              </button>
            );
          })}
        </div>

        {/* Search + Sort Toolbar */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                locale === "tr"
                  ? "Rota, şirket veya şehir ara..."
                  : locale === "ru" || locale === "ky"
                    ? "Поиск по маршруту, компании или городу..."
                    : "Search by destination, company, or city..."
              }
              className="h-10 w-full rounded-2xl border border-white/15 bg-white/[0.05] pl-10 pr-3.5 text-xs text-white placeholder-slate-400 outline-none focus:border-brand-accent sm:text-sm"
            />
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={sortBy}
                onChange={(e) =>
                  setSortBy(
                    e.target.value as "recommended" | "price_asc" | "price_desc" | "date_asc" | "seats_desc",
                  )
                }
                aria-label="Sort listings"
                className="h-10 rounded-2xl border border-white/15 bg-[#0a1526] pl-8 pr-3 text-xs font-bold text-slate-100 outline-none focus:border-brand-accent"
              >
                <option value="recommended">
                  {locale === "tr" ? "Önerilen" : locale === "ru" ? "Рекомендуемые" : "Recommended"}
                </option>
                <option value="price_asc">
                  {locale === "tr" ? "En Düşük Fiyat" : locale === "ru" ? "Сначала дешевле" : "Lowest Price"}
                </option>
                <option value="price_desc">
                  {locale === "tr" ? "En Yüksek Fiyat" : locale === "ru" ? "Сначала дороже" : "Highest Price"}
                </option>
                <option value="date_asc">
                  {locale === "tr" ? "En Yakın Tarih" : locale === "ru" ? "Ближайшая дата" : "Earliest Date"}
                </option>
                <option value="seats_desc">
                  {locale === "tr" ? "En Çok Boş Yer" : locale === "ru" ? "Больше мест" : "Most Seats"}
                </option>
              </select>
            </div>

            {(categoryFilter !== "all" || filterSlug !== "all" || searchQuery.trim() !== "") && (
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter("all");
                  setFilterSlug("all");
                  setSearchQuery("");
                }}
                className="h-10 shrink-0 rounded-2xl border border-white/15 bg-white/5 px-3 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white"
              >
                {locale === "tr" ? "Sıfırla" : locale === "ru" ? "Сброс" : "Reset"}
              </button>
            )}
          </div>
        </div>

        {/* Destination Filter Chips */}
        {destinationFilters.length > 0 && (
          <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-2">
            <button
              type="button"
              onClick={() => setFilterSlug("all")}
              className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold transition ${
                filterSlug === "all"
                  ? "bg-white text-[#060d18]"
                  : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {L.allFilter} ({tours.length})
            </button>
            {destinationFilters.map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => setFilterSlug(slug)}
                className={`shrink-0 rounded-full px-4 py-1.5 text-xs font-bold capitalize transition ${
                  filterSlug === slug
                    ? "bg-brand-accent text-white"
                    : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {slug.replaceAll("-", " ")}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Instagram-Style Tour Cards Feed */}
      <section className="mx-auto mt-6 max-w-5xl px-4 sm:px-6">
        {loading ? (
          <div className="grid gap-6 md:grid-cols-2">
            {[1, 2].map((n) => (
              <div
                key={n}
                className="h-[460px] animate-pulse rounded-[28px] border border-white/10 bg-white/[0.04]"
              />
            ))}
          </div>
        ) : filteredTours.length === 0 ? (
          <div className="mx-auto max-w-xl rounded-[28px] border border-white/12 bg-white/[0.04] p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-500/15 text-orange-300 ring-1 ring-orange-400/30">
              <Building2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-black text-white">{L.emptyTitle}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">{L.emptyDesc}</p>
            <Link
              href={`/${locale}/company`}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-brand-accent/25 transition hover:bg-brand-accent-dark"
            >
              <Building2 className="h-4 w-4" />
              {L.emptyCta}
            </Link>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {filteredTours.map((tour) => {
              const isFull = tour.seats_left <= 0 || tour.status === "full";
              const initials = tour.company_name.slice(0, 2).toUpperCase();
              return (
                <article
                  key={tour.id}
                  className="overflow-hidden rounded-[28px] border border-white/12 bg-[#0a1526] shadow-2xl transition hover:border-white/25"
                >
                  {/* Instagram-style Company Header */}
                  <div className="flex items-center justify-between gap-3 px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-orange-500 to-teal-500 text-xs font-black text-white">
                        {initials}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                          {tour.company_name}
                          <BadgeCheck className="h-4 w-4 text-sky-400" />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {tour.departure_city}
                          </span>
                          {tour.company_instagram && (
                            <span>@{tour.company_instagram.replace(/^@/, "")}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Save to favorites"
                        onClick={() =>
                          toggleFavorite({
                            itemType: (tour.category ?? "tour") as "tour" | "hotel" | "yurt" | "taxi",
                            itemId: tour.id,
                            title: tour.title,
                            subtitle: `${tour.company_name} · ${tour.departure_city}`,
                            coverImageUrl: tour.cover_image_url,
                            priceUsd: Number(tour.price_per_person_usd),
                            href: `/${locale}/tours?destination=${encodeURIComponent(tour.destination_slug)}`,
                          })
                        }
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/5 text-slate-300 transition hover:bg-white/15"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isFavorite((tour.category ?? "tour") as "tour" | "hotel" | "yurt" | "taxi", tour.id)
                              ? "fill-rose-500 text-rose-500"
                              : ""
                          }`}
                        />
                      </button>
                      <span
                        className={`rounded-full px-3 py-1 text-[11px] font-extrabold ${
                          isFull
                            ? "bg-rose-500/20 text-rose-200"
                            : "bg-emerald-500/20 text-emerald-200"
                        }`}
                      >
                        {isFull ? L.soldOut : `${tour.seats_left} ${L.seatsLeft}`}
                      </span>
                    </div>
                  </div>

                  {/* Full-Bleed Visual Cover */}
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={tour.cover_image_url}
                      alt={tour.title}
                      className="h-full w-full object-cover"
                    />
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#0a1526] to-transparent" />
                    <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2">
                      <div className="rounded-2xl border border-white/20 bg-[#060d18]/85 px-3.5 py-2 backdrop-blur-md">
                        <span className="text-xl font-black text-white">
                          {formatPrice(Number(tour.price_per_person_usd))}
                        </span>
                        <span className="ms-1 text-xs text-slate-300">{getUnitLabel(tour)}</span>
                      </div>

                      <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#060d18]/80 px-3 py-1.5 text-xs font-bold text-slate-100 backdrop-blur-md">
                        <CalendarDays className="h-3.5 w-3.5 text-orange-300" />
                        {tour.departure_date}
                        <span className="text-slate-400">·</span>
                        <Clock className="h-3.5 w-3.5 text-teal-300" />
                        {tour.duration_days} {L.days}
                      </div>
                    </div>
                  </div>

                  {/* Content & 1-Tap Book CTA */}
                  <div className="p-4 pt-3 sm:p-5">
                    <h2 className="text-lg font-black leading-snug text-white">{tour.title}</h2>
                    {tour.description && (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-300 sm:text-sm">
                        {tour.description}
                      </p>
                    )}

                    {tour.included_items.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {tour.included_items.slice(0, 5).map((item) => (
                          <span
                            key={item}
                            className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[11px] font-semibold text-slate-200"
                          >
                            ✓ {item}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isFull}
                        onClick={() => openBookingModal(tour)}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-black transition ${
                          isFull
                            ? "cursor-not-allowed bg-white/10 text-slate-400"
                            : "bg-brand-accent text-white shadow-lg shadow-brand-accent/25 hover:bg-brand-accent-dark"
                        }`}
                      >
                        <Users className="h-4 w-4" />
                        {isFull ? L.soldOut : L.bookBtn}
                      </button>
                      {!isFull && (
                        <button
                          type="button"
                          aria-label="Add to trip cart"
                          onClick={() =>
                            addItem({
                              itemType: (tour.category ?? "tour") as "tour" | "hotel" | "yurt" | "taxi",
                              itemId: tour.id,
                              title: tour.title,
                              companyName: tour.company_name,
                              destinationSlug: tour.destination_slug,
                              serviceDate: tour.departure_date,
                              quantity: 1,
                              unitPriceUsd: Number(tour.price_per_person_usd),
                              depositRate: 0.15,
                              coverImageUrl: tour.cover_image_url,
                            })
                          }
                          className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/5 text-white transition hover:border-brand-accent hover:bg-orange-500/15"
                        >
                          <ShoppingCart className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* People Count & Quick Request Modal */}
      {selectedTour && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4">
          <div className="w-full max-w-md rounded-t-[28px] border border-white/15 bg-[#0a1526] p-5 shadow-2xl sm:rounded-[28px] sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-orange-300">{selectedTour.company_name}</div>
                <h3 className="mt-0.5 text-lg font-black text-white">{selectedTour.title}</h3>
                <div className="mt-1 text-xs text-slate-400">
                  {selectedTour.departure_date} · ${Number(selectedTour.price_per_person_usd)}{" "}
                  {L.perPerson}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTour(null)}
                className="rounded-full bg-white/10 p-2 text-slate-300 hover:bg-white/20 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {confirmation ? (
              <BookingVoucherCard
                bookingRef={confirmation.bookingRef}
                ticketToken={confirmation.ticketToken}
                tourTitle={confirmation.tourTitle}
                companyName={confirmation.companyName}
                peopleCount={confirmation.peopleCount}
                totalFormatted={formatPrice(confirmation.totalUsd)}
                titleLabel={L.successTitle}
                subtitleLabel={L.successDesc}
                closeLabel={L.closeBtn}
                onClose={() => setSelectedTour(null)}
              />
            ) : (
              <form onSubmit={handleBookSubmit} className="mt-5 space-y-4">
                {/* People Stepper */}
                <div className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
                  <div>
                    <div className="text-xs font-bold text-slate-200">{L.peopleLabel}</div>
                    <div className="text-[11px] text-slate-400">
                      Max {selectedTour.seats_left} {L.seatsLeft}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPeopleCount((c) => Math.max(1, c - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
                    >
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="w-7 text-center text-lg font-black text-white">
                      {peopleCount}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setPeopleCount((c) => Math.min(selectedTour.seats_left, c + 1))
                      }
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white hover:bg-white/20"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    {L.nameLabel}
                  </label>
                  <input
                    required
                    value={travelerName}
                    onChange={(e) => setTravelerName(e.target.value)}
                    placeholder="Alex Johnson"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-orange-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    {L.phoneLabel}
                  </label>
                  <input
                    required
                    value={travelerPhone}
                    onChange={(e) => setTravelerPhone(e.target.value)}
                    placeholder="+996 700 123 456"
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-orange-400"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-300">
                    {L.notesLabel}
                  </label>
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Hotel pickup / dietary note..."
                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-orange-400"
                  />
                </div>

                {errorMsg && (
                  <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                    {errorMsg}
                  </div>
                )}

                <div className="flex items-center justify-between rounded-2xl border border-orange-400/25 bg-orange-500/10 px-4 py-3">
                  <div>
                    <span className="block text-xs font-bold text-orange-200">{L.totalLabel}</span>
                    {currency !== "USD" && (
                      <span className="text-[10px] text-slate-400">
                        ≈ ${Math.round(Number(selectedTour.price_per_person_usd) * peopleCount * 100) / 100} USD
                      </span>
                    )}
                  </div>
                  <span className="text-xl font-black text-white">
                    {formatPrice(Number(selectedTour.price_per_person_usd) * peopleCount)}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-brand-accent py-3.5 text-sm font-black text-white shadow-lg shadow-brand-accent/25 transition hover:bg-brand-accent-dark disabled:opacity-50"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? L.sendingBtn : L.submitBtn}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
