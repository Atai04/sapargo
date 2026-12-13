"use client";
import { ServiceWorkspace } from "./ServiceWorkspace";

import type { SupportedLocale } from "@sapargo/i18n";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  ExternalLink,
  ImagePlus,
  LogIn,
  MessageCircle,
  Plus,
  RefreshCw,
  Trash2,
  Users,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { BusinessCategory, PriceUnit } from "@/lib/marketplace-logic";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

const BUSINESS_CATEGORIES: {
  id: BusinessCategory;
  emoji: string;
  tr: string;
  en: string;
  ru: string;
  defaultUnit: PriceUnit;
  defaultIncluded: string;
}[] = [
  {
    id: "tour",
    emoji: "🏔",
    tr: "Tur Şirketi / Tur",
    en: "Tour Company",
    ru: "Туркомпания / Тур",
    defaultUnit: "person",
    defaultIncluded: "4x4 Transport, Yurt Camp, Meals, Guide",
  },
  {
    id: "hotel",
    emoji: "🏨",
    tr: "Otel / Guesthouse",
    en: "Hotel / Guesthouse",
    ru: "Отель / Гостевой дом",
    defaultUnit: "night",
    defaultIncluded: "Breakfast, Wi-Fi, Private Bath, Mountain View",
  },
  {
    id: "yurt",
    emoji: "⛺",
    tr: "Boz Üy / Yurt Kampı",
    en: "Yurt Camp (Boz Üy)",
    ru: "Боз үй / Юрточный лагерь",
    defaultUnit: "night",
    defaultIncluded: "Heated Yurt, Dinner & Breakfast, Hot Tea, Horse Riding",
  },
  {
    id: "taxi",
    emoji: "🚕",
    tr: "Taksi / Transfer",
    en: "Taxi / Transfer",
    ru: "Такси / Трансфер",
    defaultUnit: "car",
    defaultIncluded: "Airport Pickup, A/C Vehicle, Luggage Space, Verified Driver",
  },
];

interface TourCompanyRow {
  id: string;
  owner_user_id: string;
  company_name: string;
  business_type?: BusinessCategory;
  contact_name: string;
  phone_whatsapp: string;
  telegram_chat_id: string | null;
  instagram_handle: string | null;
  city: string;
  commission_rate: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
}

interface CompanyTourRow {
  id: string;
  company_id: string;
  title: string;
  category?: BusinessCategory;
  price_unit?: PriceUnit;
  destination_slug: string;
  departure_city: string;
  departure_date: string;
  duration_days: number;
  price_per_person_usd: number;
  total_seats: number;
  booked_seats: number;
  cover_image_url: string;
  description: string;
  included_items: string[];
  status: "published" | "full" | "archived";
  created_at: string;
}

interface CompanyBookingRow {
  id: string;
  booking_ref: string;
  tour_id: string;
  traveler_name: string;
  traveler_phone: string;
  people_count: number;
  price_per_person_usd: number;
  total_usd: number;
  commission_rate: number;
  commission_usd: number;
  company_payout_usd: number;
  status: "pending" | "confirmed" | "completed" | "cancelled";
  commission_paid: boolean;
  notes: string;
  created_at: string;
}

const PRESET_COVERS = [
  {
    label: "Kel-Suu",
    slug: "kel-suu",
    url: "https://images.unsplash.com/photo-1589561253898-768105ca91a8?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Son-Köl",
    slug: "son-kul",
    url: "https://images.unsplash.com/photo-1565073624497-7144969d0a07?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Ala-Archa",
    slug: "ala-archa",
    url: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?auto=format&fit=crop&w=1200&q=80",
  },
  {
    label: "Issyk-Kul",
    slug: "issyk-kul",
    url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=80",
  },
];

export function CompanyPortal({ locale }: { locale: SupportedLocale }) {
  const { user, loading: authLoading, openAuthModal } = useAuth();
  const isRuOrKy = locale === "ru" || locale === "ky";
  const isTr = locale === "tr";

  const [company, setCompany] = useState<TourCompanyRow | null>(null);
  const [tours, setTours] = useState<CompanyTourRow[]>([]);
  const [bookings, setBookings] = useState<CompanyBookingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"create" | "tours" | "bookings">("create");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Registration form
  const [businessType, setBusinessType] = useState<BusinessCategory>("tour");
  const [companyName, setCompanyName] = useState("");
  const [contactName, setContactName] = useState("");
  const [phoneWhatsapp, setPhoneWhatsapp] = useState("");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [city, setCity] = useState("Bishkek");
  const [registering, setRegistering] = useState(false);

  // New Listing form (Tour / Hotel / Yurt / Taxi)
  const [listingCategory, setListingCategory] = useState<BusinessCategory>("tour");
  const [priceUnit, setPriceUnit] = useState<PriceUnit>("person");
  const [tourTitle, setTourTitle] = useState("");
  const [destSlug, setDestSlug] = useState("kel-suu");
  const [departureCity, setDepartureCity] = useState("Bishkek");
  const [departureDate, setDepartureDate] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400_000);
    return d.toISOString().slice(0, 10);
  });
  const [durationDays, setDurationDays] = useState(2);
  const [priceUsd, setPriceUsd] = useState(110);
  const [totalSeats, setTotalSeats] = useState(6);
  const [coverUrl, setCoverUrl] = useState(PRESET_COVERS[0]!.url);
  const [description, setDescription] = useState("");
  const [includedText, setIncludedText] = useState("4x4 Transport, Yurt Camp, Meals, Guide");
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const loadCompanyWorkspace = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }
    const supabase = getWebSupabaseClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { data: comp } = await supabase
        .from("tour_companies" as never)
        .select("*")
        .eq("owner_user_id", user.id)
        .maybeSingle();

      const compRow = comp as unknown as TourCompanyRow | null;
      setCompany(compRow);
      if (compRow?.business_type) {
        setListingCategory(compRow.business_type);
        const catMeta = BUSINESS_CATEGORIES.find((c) => c.id === compRow.business_type);
        if (catMeta) setPriceUnit(catMeta.defaultUnit);
      }

      if (compRow) {
        const [toursRes, bookingsRes] = await Promise.all([
          supabase
            .from("company_tours" as never)
            .select("*")
            .eq("company_id", compRow.id)
            .order("created_at", { ascending: false }),
          supabase
            .from("tour_bookings" as never)
            .select("*")
            .eq("company_id", compRow.id)
            .order("created_at", { ascending: false }),
        ]);
        setTours((toursRes.data as unknown as CompanyTourRow[]) ?? []);
        setBookings((bookingsRes.data as unknown as CompanyBookingRow[]) ?? []);
      }
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadCompanyWorkspace();
  }, [loadCompanyWorkspace]);

  async function handleRegisterCompany(e: React.FormEvent) {
    e.preventDefault();
    if (!user || !companyName.trim() || !contactName.trim() || !phoneWhatsapp.trim()) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    setRegistering(true);
    setStatusMessage(null);
    try {
      const { data, error } = await supabase
        .from("tour_companies" as never)
        .insert({
          owner_user_id: user.id,
          company_name: companyName.trim(),
          business_type: businessType,
          contact_name: contactName.trim(),
          phone_whatsapp: phoneWhatsapp.trim(),
          instagram_handle: instagramHandle.trim() || null,
          telegram_chat_id: telegramChatId.trim() || null,
          city: city.trim() || "Bishkek",
          status: "pending",
        } as never)
        .select("*")
        .single();

      if (error || !data) {
        setStatusMessage(error?.message ?? "Could not create company account.");
        return;
      }

      const created = data as unknown as TourCompanyRow;
      setCompany(created);

      // Fire instant 1-tap approval card to Founder's Telegram
      await fetch("/api/companies/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyId: created.id,
          companyName: created.company_name,
          contactName: created.contact_name,
          phoneWhatsapp: created.phone_whatsapp,
          instagramHandle: created.instagram_handle ?? "",
          telegramChatId: created.telegram_chat_id ?? "",
          city: created.city,
        }),
      }).catch(() => undefined);
    } finally {
      setRegistering(false);
    }
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !company) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    setUploadingPhoto(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const filePath = `${company.id}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("tour-photos").upload(filePath, file, {
        upsert: true,
        contentType: file.type,
      });
      if (!error) {
        const { data } = supabase.storage.from("tour-photos").getPublicUrl(filePath);
        if (data?.publicUrl) setCoverUrl(data.publicUrl);
      }
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handlePublishTour(e: React.FormEvent) {
    e.preventDefault();
    if (!company || !tourTitle.trim()) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    setPublishing(true);
    setStatusMessage(null);
    try {
      const includedItems = includedText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

      const { error } = await supabase.from("company_tours" as never).insert({
        company_id: company.id,
        title: tourTitle.trim(),
        category: listingCategory,
        price_unit: priceUnit,
        destination_slug: destSlug,
        departure_city: departureCity.trim() || company.city,
        departure_date: departureDate,
        duration_days: Number(durationDays),
        price_per_person_usd: Number(priceUsd),
        total_seats: Number(totalSeats),
        booked_seats: 0,
        cover_image_url: coverUrl,
        description: description.trim(),
        included_items: includedItems,
        status: "published",
      } as never);

      if (error) {
        setStatusMessage(error.message);
        return;
      }

      setTourTitle("");
      setDescription("");
      setStatusMessage(
        isTr
          ? "✅ Turunuz yayınlandı! Artık turist akışında görünüyor."
          : isRuOrKy
            ? "✅ Тур опубликован и уже виден туристам в ленте!"
            : "✅ Tour published! It is now live in the traveler feed.",
      );
      setTab("tours");
      void loadCompanyWorkspace();
    } finally {
      setPublishing(false);
    }
  }

  async function handleDeleteTour(tourId: string) {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    await supabase.from("company_tours" as never).delete().eq("id", tourId);
    void loadCompanyWorkspace();
  }

  async function handleBookingStatus(bookingId: string, nextStatus: "confirmed" | "completed") {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;
    await supabase
      .from("tour_bookings" as never)
      .update({ status: nextStatus } as never)
      .eq("id", bookingId);
    void loadCompanyWorkspace();
  }

  const totalPeopleBooked = bookings.reduce((sum, b) => sum + Number(b.people_count || 0), 0);
  const totalNetUsd = bookings.reduce((sum, b) => sum + Number(b.company_payout_usd || 0), 0);

  return (
    <div className="min-h-screen bg-[#060d18] pb-20 pt-28 text-white sm:pt-32">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        {/* Header */}
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/30 bg-orange-500/15 px-3 py-1 text-xs font-bold text-orange-200">
              <Building2 className="h-3.5 w-3.5" />
              {isTr
                ? "İşletme Hesabı (Tur · Otel · Boz Üy · Taksi)"
                : isRuOrKy
                  ? "Бизнес-аккаунт (Тур · Отель · Боз үй · Такси)"
                  : "Business Account (Tour · Hotel · Yurt · Taxi)"}
            </span>
            <h1 className="mt-3 text-3xl font-black tracking-tight">
              {isTr
                ? "İşletmeni Yayınla, Kendi Fiyatını Belirle"
                : isRuOrKy
                  ? "Публикуйте услуги со своими ценами"
                  : "Publish Your Business & Set Your Own Prices"}
            </h1>
            <p className="mt-1.5 text-sm text-slate-300">
              {isTr
                ? "Tur şirketi, otel, boz üy (yurt kampı) veya taksi hesabını aç. Onaylandıktan sonra ne yayınlamak istiyorsan seçip kendi fiyatınla paylaş."
                : isRuOrKy
                  ? "Откройте аккаунт для туркомпании, отеля, юрточного лагеря или такси — публикуйте предложения со своими ценами."
                  : "Open one account for your tour company, hotel, yurt camp, or taxi service and post listings with your own pricing."}
            </p>
          </div>
          <Link
            href={`/${locale}/tours`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-bold text-slate-200 hover:bg-white/10"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {isTr ? "Tur Akışını Gör" : isRuOrKy ? "Лента туров" : "View Tour Feed"}
          </Link>
        </div>

        {/* 1. Not logged in */}
        {authLoading || loading ? (
          <div className="mt-10 h-56 animate-pulse rounded-3xl border border-white/10 bg-white/[0.04]" />
        ) : !user ? (
          <div className="mt-10 rounded-3xl border border-white/12 bg-white/[0.04] p-8 text-center">
            <LogIn className="mx-auto h-10 w-10 text-orange-300" />
            <h2 className="mt-4 text-xl font-black">
              {isTr
                ? "Şirket Hesabı Açmak İçin Giriş Yap"
                : isRuOrKy
                  ? "Войдите, чтобы открыть аккаунт компании"
                  : "Sign in to open your Tour Company account"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-300">
              {isTr
                ? "Google veya e-posta ile 10 saniyede giriş yapıp şirket profilini oluşturabilirsin."
                : isRuOrKy
                  ? "Войдите через Google или email за 10 секунд, чтобы подать заявку туркомпании."
                  : "Sign in with Google or email in 10 seconds to create your verified company profile."}
            </p>
            <button
              type="button"
              onClick={() => openAuthModal("signin", "tour_company")}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3 text-sm font-black text-white shadow-lg shadow-brand-accent/25 hover:bg-brand-accent-dark"
            >
              <LogIn className="h-4 w-4" />
              {isTr ? "Giriş Yap / Kayıt Ol" : isRuOrKy ? "Войти / Регистрация" : "Sign In"}
            </button>
          </div>
        ) : !company ? (
          /* 2. Logged in -> Register Company Form */
          <form
            onSubmit={handleRegisterCompany}
            className="mt-8 space-y-4 rounded-3xl border border-white/12 bg-white/[0.04] p-6 sm:p-8"
          >
            <h2 className="text-lg font-black">
              {isTr
                ? "İşletme Bilgileri (Onaya Gönder)"
                : isRuOrKy
                  ? "Данные вашего бизнеса"
                  : "Business Details (Sent for Approval)"}
            </h2>
            <div>
              <label className="mb-2 block text-xs font-bold text-slate-300">
                {isTr ? "İşletme Türü *" : isRuOrKy ? "Тип бизнеса *" : "Business Type *"}
              </label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {BUSINESS_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setBusinessType(cat.id)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                      businessType === cat.id
                        ? "border-brand-accent bg-orange-500/20 text-white"
                        : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {cat.emoji} {isTr ? cat.tr : isRuOrKy ? cat.ru : cat.en}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  {isTr ? "Şirket / Marka Adı *" : isRuOrKy ? "Название компании *" : "Company Name *"}
                </label>
                <input
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="Nomad Peaks Tours KG"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  {isTr ? "Yetkili Ad Soyad *" : isRuOrKy ? "Контактное лицо *" : "Contact Person *"}
                </label>
                <input
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="Aibek Asanov"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  WhatsApp *
                </label>
                <input
                  required
                  value={phoneWhatsapp}
                  onChange={(e) => setPhoneWhatsapp(e.target.value)}
                  placeholder="+996 700 123 456"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Instagram
                </label>
                <input
                  value={instagramHandle}
                  onChange={(e) => setInstagramHandle(e.target.value)}
                  placeholder="@nomadpeaks.kg"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  {isTr ? "Şehir" : isRuOrKy ? "Город" : "City"}
                </label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Bishkek"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">
                  Telegram Chat ID (@sapargokg_bot → /start)
                </label>
                <input
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="123456789 (anlık sipariş bildirimi için)"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                />
              </div>
            </div>

            {statusMessage && (
              <div className="rounded-xl border border-rose-400/30 bg-rose-500/15 px-3.5 py-2 text-xs text-rose-200">
                {statusMessage}
              </div>
            )}

            <button
              type="submit"
              disabled={registering}
              className="inline-flex items-center gap-2 rounded-2xl bg-brand-accent px-6 py-3 text-sm font-black text-white shadow-lg shadow-brand-accent/25 hover:bg-brand-accent-dark disabled:opacity-50"
            >
              <Building2 className="h-4 w-4" />
              {registering
                ? "..."
                : isTr
                  ? "Başvuruyu Gönder (Onay İste)"
                  : isRuOrKy
                    ? "Отправить заявку на одобрение"
                    : "Submit Company Application"}
            </button>
          </form>
        ) : company.status !== "approved" ? (
          /* 3. Pending or Rejected Approval Screen */
          <div className="mt-10 rounded-3xl border border-amber-400/30 bg-amber-500/10 p-8 text-center">
            <Clock className="mx-auto h-10 w-10 text-amber-300" />
            <h2 className="mt-4 text-xl font-black text-white">
              {company.status === "pending"
                ? isTr
                  ? `${company.company_name} — Onay Bekleniyor`
                  : isRuOrKy
                    ? `${company.company_name} — Ожидает одобрения`
                    : `${company.company_name} — Pending Admin Approval`
                : isTr
                  ? "Başvuru Reddedildi"
                  : "Application Rejected"}
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-200">
              {isTr
                ? "Başvurun SaparGo yöneticisine Telegram'dan anında iletildi. Onaylandığı anda buradan fotoğraf ve fiyatla turlarını yayınlayabilirsin."
                : isRuOrKy
                  ? "Заявка уже отправлена администратору SaparGo в Telegram. Как только её одобрят, вы сможете публиковать туры."
                  : "Your application was sent to the SaparGo founder. Once approved, you can publish tours immediately from this page."}
            </p>
            <button
              type="button"
              onClick={() => void loadCompanyWorkspace()}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2 text-xs font-bold text-white hover:bg-white/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              {isTr ? "Durumu Yenile" : isRuOrKy ? "Обновить статус" : "Refresh Status"}
            </button>
          </div>
        ) : (
          /* 4. Approved Company Dashboard */
          <div className="mt-8 space-y-6">
            <ServiceWorkspace key={company.id} locale={locale} />
            {/* Summary Strip */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                  <BadgeCheck className="h-4 w-4" />
                  {company.company_name}
                </div>
                <div className="mt-1 text-xs text-slate-300">
                  {isTr
                    ? `SaparGo Komisyon: %${Number(company.commission_rate)}`
                    : isRuOrKy
                      ? `Комиссия SaparGo: ${Number(company.commission_rate)}%`
                      : `SaparGo Commission: ${Number(company.commission_rate)}%`}
                </div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Users className="h-4 w-4 text-sky-300" />
                  {isTr ? "Toplam Turist" : isRuOrKy ? "Всего туристов" : "Total Guests"}
                </div>
                <div className="mt-1 text-2xl font-black">{totalPeopleBooked}</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4">
                <div className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Wallet className="h-4 w-4 text-orange-300" />
                  {isTr ? "Net Kazancınız" : isRuOrKy ? "Ваш доход" : "Your Net Payout"}
                </div>
                <div className="mt-1 text-2xl font-black text-emerald-300">
                  ${Math.round(totalNetUsd * 100) / 100}
                </div>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setTab("create")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black transition ${
                  tab === "create"
                    ? "bg-brand-accent text-white"
                    : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                <Plus className="h-3.5 w-3.5" />
                {isTr ? "Yeni Tur Yayınla" : isRuOrKy ? "Добавить тур" : "Post New Tour"}
              </button>
              <button
                type="button"
                onClick={() => setTab("tours")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black transition ${
                  tab === "tours"
                    ? "bg-white text-[#060d18]"
                    : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                <CalendarDays className="h-3.5 w-3.5" />
                {isTr ? `Turlarım (${tours.length})` : isRuOrKy ? `Мои туры (${tours.length})` : `My Tours (${tours.length})`}
              </button>
              <button
                type="button"
                onClick={() => setTab("bookings")}
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-black transition ${
                  tab === "bookings"
                    ? "bg-white text-[#060d18]"
                    : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                <Users className="h-3.5 w-3.5" />
                {isTr
                  ? `Gelen Talepler (${bookings.length})`
                  : isRuOrKy
                    ? `Заявки (${bookings.length})`
                    : `Bookings (${bookings.length})`}
              </button>
            </div>

            {statusMessage && (
              <div className="rounded-2xl border border-emerald-400/30 bg-emerald-500/10 px-4 py-3 text-xs font-semibold text-emerald-200">
                {statusMessage}
              </div>
            )}

            {/* Tab 1: Create Listing (Choose Category: Tour / Hotel / Yurt / Taxi) */}
            {tab === "create" && (
              <form
                onSubmit={handlePublishTour}
                className="space-y-4 rounded-3xl border border-white/12 bg-white/[0.04] p-6"
              >
                <div>
                  <label className="mb-2 block text-xs font-bold text-slate-300">
                    {isTr
                      ? "Ne Yayınlamak İstiyorsun?"
                      : isRuOrKy
                        ? "Что вы хотите опубликовать?"
                        : "What would you like to publish?"}
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {BUSINESS_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => {
                          setListingCategory(cat.id);
                          setPriceUnit(cat.defaultUnit);
                          setIncludedText(cat.defaultIncluded);
                        }}
                        className={`rounded-xl border px-3 py-2.5 text-xs font-extrabold transition ${
                          listingCategory === cat.id
                            ? "border-brand-accent bg-orange-500/25 text-white shadow"
                            : "border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        {cat.emoji} {isTr ? cat.tr : isRuOrKy ? cat.ru : cat.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      {isTr ? "Tur Başlığı *" : isRuOrKy ? "Название тура *" : "Tour Title *"}
                    </label>
                    <input
                      required
                      value={tourTitle}
                      onChange={(e) => setTourTitle(e.target.value)}
                      placeholder="Kel-Suu 2-Day 4x4 Expedition + Yurt Camp"
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      {isTr ? "Bölge" : isRuOrKy ? "Направление" : "Destination"}
                    </label>
                    <select
                      value={destSlug}
                      onChange={(e) => setDestSlug(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-[#0a1526] px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                    >
                      <option value="kel-suu">Kel-Suu</option>
                      <option value="son-kul">Son-Köl</option>
                      <option value="issyk-kul">Issyk-Kul</option>
                      <option value="karakol">Karakol / Altyn-Arashan</option>
                      <option value="ala-archa">Ala-Archa</option>
                      <option value="sary-chelek">Sary-Chelek</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      {isTr ? "Kalkış Şehri" : isRuOrKy ? "Город выезда" : "Departure City"}
                    </label>
                    <input
                      value={departureCity}
                      onChange={(e) => setDepartureCity(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      {isTr ? "Kalkış Tarihi *" : isRuOrKy ? "Дата выезда *" : "Departure Date *"}
                    </label>
                    <input
                      type="date"
                      required
                      value={departureDate}
                      onChange={(e) => setDepartureDate(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-orange-400"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-300">
                        {isTr ? "Gün" : isRuOrKy ? "Дней" : "Days"}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={durationDays}
                        onChange={(e) => setDurationDays(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-300">
                        $ / {isTr ? "kişi" : isRuOrKy ? "чел" : "pp"}
                      </label>
                      <input
                        type="number"
                        min={5}
                        value={priceUsd}
                        onChange={(e) => setPriceUsd(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-bold text-slate-300">
                        {isTr ? "Koltuk" : isRuOrKy ? "Мест" : "Seats"}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={60}
                        value={totalSeats}
                        onChange={(e) => setTotalSeats(Number(e.target.value))}
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white outline-none"
                      />
                    </div>
                  </div>

                  {/* Cover Photo Picker or Upload */}
                  <div className="sm:col-span-2">
                    <label className="mb-2 block text-xs font-bold text-slate-300">
                      {isTr ? "Kapak Fotoğrafı (Seç veya Yükle)" : isRuOrKy ? "Фото тура" : "Cover Photo"}
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      {PRESET_COVERS.map((preset) => (
                        <button
                          key={preset.slug}
                          type="button"
                          onClick={() => setCoverUrl(preset.url)}
                          className={`overflow-hidden rounded-xl border-2 transition ${
                            coverUrl === preset.url ? "border-brand-accent" : "border-white/10 opacity-70"
                          }`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={preset.url} alt={preset.label} className="h-14 w-20 object-cover" />
                        </button>
                      ))}
                      <label className="flex h-14 cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-white/25 bg-white/5 px-4 text-xs font-bold text-slate-200 hover:bg-white/10">
                        <ImagePlus className="h-4 w-4 text-orange-300" />
                        {uploadingPhoto ? "..." : isTr ? "Fotoğraf Yükle" : isRuOrKy ? "Загрузить" : "Upload"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={handlePhotoUpload}
                        />
                      </label>
                    </div>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      {isTr ? "Dahil Olanlar (virgülle ayır)" : isRuOrKy ? "Что включено (через запятую)" : "Included (comma-separated)"}
                    </label>
                    <input
                      value={includedText}
                      onChange={(e) => setIncludedText(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-bold text-slate-300">
                      {isTr ? "Kısa Açıklama" : isRuOrKy ? "Описание" : "Short Description"}
                    </label>
                    <textarea
                      rows={2}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Bishkek çıkışlı 2 günlük 4x4 + yurt kampı..."
                      className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={publishing}
                  className="inline-flex items-center gap-2 rounded-2xl bg-brand-accent px-6 py-3 text-sm font-black text-white shadow-lg shadow-brand-accent/25 hover:bg-brand-accent-dark disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" />
                  {publishing
                    ? "..."
                    : isTr
                      ? "Turu Yayınla (Akışa Ekle)"
                      : isRuOrKy
                        ? "Опубликовать тур"
                        : "Publish Tour"}
                </button>
              </form>
            )}

            {/* Tab 2: My Tours */}
            {tab === "tours" && (
              <div className="grid gap-4 sm:grid-cols-2">
                {tours.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400 sm:col-span-2">
                    {isTr ? "Henüz yayınladığın bir tur yok." : "No tours published yet."}
                  </div>
                ) : (
                  tours.map((t) => (
                    <div
                      key={t.id}
                      className="overflow-hidden rounded-2xl border border-white/12 bg-[#0a1526]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={t.cover_image_url} alt={t.title} className="h-36 w-full object-cover" />
                      <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-black text-white">{t.title}</h3>
                          <button
                            type="button"
                            onClick={() => void handleDeleteTour(t.id)}
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-1 text-xs text-slate-400">
                          {t.departure_date} · ${Number(t.price_per_person_usd)} ·{" "}
                          <span className="font-bold text-emerald-300">
                            {t.booked_seats}/{t.total_seats}{" "}
                            {isTr ? "dolu" : isRuOrKy ? "занято" : "booked"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Tab 3: Incoming Bookings */}
            {tab === "bookings" && (
              <div className="space-y-3">
                {bookings.length === 0 ? (
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">
                    {isTr ? "Henüz gelen turist talebi yok." : "No bookings yet."}
                  </div>
                ) : (
                  bookings.map((b) => {
                    const waDigits = b.traveler_phone.replace(/[^\d]/g, "");
                    return (
                      <div
                        key={b.id}
                        className="flex flex-col justify-between gap-3 rounded-2xl border border-white/12 bg-[#0a1526] p-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[11px] font-black text-orange-200">
                              {b.booking_ref}
                            </span>
                            <span className="text-sm font-black text-white">{b.traveler_name}</span>
                            <span className="rounded-full bg-sky-500/20 px-2.5 py-0.5 text-xs font-extrabold text-sky-200">
                              {b.people_count} {isTr ? "kişi" : isRuOrKy ? "чел." : "guests"}
                            </span>
                          </div>
                          <div className="mt-1 text-xs text-slate-300">
                            {isTr ? "Toplam" : isRuOrKy ? "Итого" : "Total"}:{" "}
                            <b>${Number(b.total_usd)}</b> ·{" "}
                            {isTr ? "Net Kazancınız" : isRuOrKy ? "Ваш доход" : "Your Payout"}:{" "}
                            <b className="text-emerald-300">${Number(b.company_payout_usd)}</b> ·
                            SaparGo ({Number(b.commission_rate)}%): ${Number(b.commission_usd)}
                          </div>
                          {b.notes && <div className="mt-1 text-xs text-slate-400">{b.notes}</div>}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {waDigits && (
                            <a
                              href={`https://wa.me/${waDigits}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 py-2 text-xs font-bold text-emerald-200 hover:bg-emerald-500/30"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                              WhatsApp
                            </a>
                          )}
                          {b.status === "pending" && (
                            <button
                              type="button"
                              onClick={() => void handleBookingStatus(b.id, "confirmed")}
                              className="inline-flex items-center gap-1 rounded-xl bg-brand-accent px-3 py-2 text-xs font-black text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              {isTr ? "Onayla" : isRuOrKy ? "Подтвердить" : "Confirm"}
                            </button>
                          )}
                          {b.status === "confirmed" && (
                            <button
                              type="button"
                              onClick={() => void handleBookingStatus(b.id, "completed")}
                              className="inline-flex items-center gap-1 rounded-xl border border-emerald-400/40 bg-emerald-500/15 px-3 py-2 text-xs font-bold text-emerald-200"
                            >
                              {isTr ? "Tamamlandı" : isRuOrKy ? "Завершено" : "Mark Completed"}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
