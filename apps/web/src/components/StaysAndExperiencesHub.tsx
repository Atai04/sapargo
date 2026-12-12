"use client";

import {
  getDictionary,
  localizeRegion,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import {
  COMBO_PACKAGES,
  DEFAULT_USD_TO_KGS_RATE,
  LOCAL_EXPERIENCES,
  VERIFIED_YURT_CAMPS,
  build2GisUrl,
  calculateStayQuote,
  type StayRegionKey,
} from "@sapargo/shared";
import {
  CheckCircle2,
  Compass,
  Droplets,
  Flame,
  Map as MapIcon,
  MapPin,
  Navigation,
  Package,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Sun,
  Tent,
  Utensils,
  Wifi,
  X,
} from "lucide-react";
import dynamic from "next/dynamic";
import { useMemo, useState } from "react";
import type { LiveMapPin } from "./LiveKyrgyzstanMap";

const LiveKyrgyzstanMap = dynamic(
  () => import("./LiveKyrgyzstanMap").then((m) => m.LiveKyrgyzstanMap),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[440px] w-full items-center justify-center rounded-[26px] border border-white/15 bg-[#0b192c] text-xs font-bold text-slate-300">
        2GIS Map loading...
      </div>
    ),
  },
);

interface StaysAndExperiencesHubProps {
  locale: SupportedLocale;
}

type StaysTab = "yurts" | "experiences" | "combos" | "map";

interface BookingTarget {
  id: string;
  title: string;
  unitPriceUsd: number;
  commissionRate: number;
  allowNights: boolean;
  hostName: string;
  regionLabel: string;
}

export function StaysAndExperiencesHub({ locale }: StaysAndExperiencesHubProps) {
  const dict = getDictionary(locale);
  const [activeTab, setActiveTab] = useState<StaysTab>("yurts");
  const [regionFilter, setRegionFilter] = useState<"ALL" | StayRegionKey>("ALL");

  // Interactive Booking Modal (triggers real live SaparGo Telegram Bot!)
  const [bookingTarget, setBookingTarget] = useState<BookingTarget | null>(null);
  const [checkInDate, setCheckInDate] = useState("2026-07-18");
  const [guests, setGuests] = useState(2);
  const [nights, setNights] = useState(2);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState<{
    orderRef: string;
    deliveredLive: boolean;
  } | null>(null);

  const filteredYurts =
    regionFilter === "ALL"
      ? VERIFIED_YURT_CAMPS
      : VERIFIED_YURT_CAMPS.filter((y) => y.region === regionFilter);

  const filteredExperiences =
    regionFilter === "ALL"
      ? LOCAL_EXPERIENCES
      : LOCAL_EXPERIENCES.filter((e) => e.region === regionFilter);

  const filteredCombos =
    regionFilter === "ALL"
      ? COMBO_PACKAGES
      : COMBO_PACKAGES.filter((c) => c.region === regionFilter);

  const mapPins = useMemo<LiveMapPin[]>(() => {
    const yurtPins: LiveMapPin[] = VERIFIED_YURT_CAMPS.map((y) => ({
      id: y.id,
      title: pickLocalizedField(y.nameI18n, locale),
      subtitle: pickLocalizedField(y.locationI18n, locale),
      kind: "yurt",
      latitude: y.latitude,
      longitude: y.longitude,
      elevationMeters: y.elevationMeters,
      priceLabel: `$${y.pricePerPersonUsd} / ${dict.staysPage.perPersonNight}`,
    }));
    const expPins: LiveMapPin[] = LOCAL_EXPERIENCES.map((e) => ({
      id: e.id,
      title: pickLocalizedField(e.nameI18n, locale),
      subtitle: pickLocalizedField(e.durationI18n, locale),
      kind: "experience",
      latitude: e.latitude,
      longitude: e.longitude,
      priceLabel: `$${e.pricePerPersonUsd} ${dict.staysPage.perPerson}`,
    }));
    return [...yurtPins, ...expPins];
  }, [locale, dict]);

  const quote = bookingTarget
    ? calculateStayQuote({
        pricePerPersonUsd: bookingTarget.unitPriceUsd,
        guests,
        nights: bookingTarget.allowNights ? nights : 1,
        commissionRate: bookingTarget.commissionRate,
      })
    : null;

  async function handleConfirmStayBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!bookingTarget || !quote) return;
    setBookingBusy(true);
    try {
      const orderRef = `YRT-${Math.floor(1000 + Math.random() * 9000)}`;

      // 1. Create hosted checkout session for the 15% online deposit
      const checkoutRes = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: orderRef,
          userId: "guest-stay-user",
          entityType: "stay_booking",
          amountUsd: quote.depositOnlineUsd,
          platformFeeUsd: quote.depositOnlineUsd,
          description: `SaparGo Stay Deposit (15%): ${bookingTarget.title} (${guests} pax)`,
          locale,
          returnPath: `/${locale}/trips`,
        }),
      });
      const checkoutData = (await checkoutRes.json()) as {
        session?: {
          provider: "sandbox" | "freedompay" | "stripe" | "revenuecat";
          checkoutUrl: string;
        };
      };

      // Live gateway (FreedomPay KG / Stripe): redirect to PCI-DSS hosted checkout
      if (
        checkoutRes.ok &&
        checkoutData.session &&
        checkoutData.session.provider !== "sandbox" &&
        checkoutData.session.checkoutUrl
      ) {
        window.location.href = checkoutData.session.checkoutUrl;
        return;
      }

      const res = await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId: `stay-${orderRef.toLowerCase()}`,
          orderNumber: orderRef,
          routeLabel: `${bookingTarget.title} (${bookingTarget.allowNights ? `${nights} түн/ноч.` : "Тур"})`,
          departureDate: checkInDate,
          seatsBooked: guests,
          driverPayoutKgs: Math.round(quote.payHostOnArrivalUsd * DEFAULT_USD_TO_KGS_RATE),
        }),
      });
      const json = (await res.json()) as { result?: { delivered?: boolean } };
      setBookingSuccess({
        orderRef,
        deliveredLive: Boolean(json.result?.delivered),
      });
    } finally {
      setBookingBusy(false);
    }
  }

  const tabs: { id: StaysTab; label: string; icon: typeof Tent }[] = [
    { id: "yurts", label: dict.staysPage.tabYurts, icon: Tent },
    { id: "experiences", label: dict.staysPage.tabExperiences, icon: Sparkles },
    { id: "combos", label: dict.staysPage.tabCombos, icon: Package },
    { id: "map", label: dict.staysPage.tabLiveMap, icon: MapIcon },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      <img
        src="/images/destinations/son-kul-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-15 blur-3xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060d18]/80 via-[#060d18]/90 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-7xl px-4 text-start sm:px-6">
        {/* Header */}
        <span className="glass-pill inline-flex items-center gap-2 rounded-full border-emerald-400/35 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-bold text-emerald-200">
          <ShieldCheck className="h-3.5 w-3.5" />
          {dict.staysPage.badge}
        </span>

        <h1 className="mt-4 text-3xl font-black tracking-tight text-white sm:text-5xl">
          {dict.staysPage.title}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
          {dict.staysPage.subtitle}
        </p>

        {/* Tab Bar + Region Filter */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <div className="glass-pill flex max-w-full items-center gap-1.5 overflow-x-auto rounded-full p-1.5">
            {tabs.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold transition ${
                    active
                      ? "bg-brand-accent text-white shadow-md shadow-brand-accent/30"
                      : "text-slate-200 hover:bg-white/10"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {activeTab !== "map" && (
            <div className="glass-pill flex items-center gap-1 rounded-full p-1 text-xs">
              {(["ALL", "Naryn", "Issyk-Kul"] as const).map((region) => (
                <button
                  key={region}
                  type="button"
                  onClick={() => setRegionFilter(region)}
                  className={`rounded-full px-3 py-1.5 font-bold transition ${
                    regionFilter === region
                      ? "bg-brand-primary-light text-white"
                      : "text-slate-300 hover:text-white"
                  }`}
                >
                  {region === "ALL" ? dict.explorer.viewAll : localizeRegion(region, locale)}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* TAB 1: VERIFIED YURT CAMPS (CBT) */}
        {activeTab === "yurts" && (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredYurts.map((camp) => {
              const name = pickLocalizedField(camp.nameI18n, locale);
              const location = pickLocalizedField(camp.locationI18n, locale);
              const desc = pickLocalizedField(camp.descriptionI18n, locale);
              const honest = pickLocalizedField(camp.honestNoteI18n, locale);

              return (
                <div
                  key={camp.id}
                  className="glass-panel group flex flex-col justify-between overflow-hidden rounded-[28px] transition hover:-translate-y-1 hover:border-teal-300/40"
                >
                  <div>
                    <div className="relative h-52 overflow-hidden">
                      <img
                        src={camp.image}
                        alt={name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-transparent to-black/30" />

                      <div className="absolute inset-x-3 top-3 flex items-center justify-between">
                        <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-white">
                          <MapPin className="h-3 w-3 text-brand-accent" />
                          {localizeRegion(camp.region, locale)}
                        </span>
                        <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" />
                          {camp.rating} ({camp.reviewCount})
                        </span>
                      </div>

                      <a
                        href={build2GisUrl(camp.latitude, camp.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-3 end-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-3 py-1 text-[11px] font-black text-slate-950 shadow transition hover:bg-emerald-400"
                      >
                        <Navigation className="h-3 w-3" />
                        {dict.staysPage.open2Gis}
                      </a>
                    </div>

                    <div className="p-5">
                      <p className="text-[11px] font-bold text-teal-300">{location}</p>
                      <h2 className="mt-1 text-lg font-extrabold text-white">{name}</h2>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{desc}</p>

                      {/* Honest Amenity Badges (PLAN.md Rule 4: Zero Bad Surprises!) */}
                      <div className="mt-4 flex flex-wrap gap-1.5 text-[11px]">
                        {camp.amenities.heatedStove && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/15 px-2.5 py-1 font-semibold text-orange-200">
                            <Flame className="h-3 w-3" />
                            {dict.staysPage.amenityStove}
                          </span>
                        )}
                        {camp.amenities.mealsIncluded && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 font-semibold text-emerald-200">
                            <Utensils className="h-3 w-3" />
                            {dict.staysPage.amenityMeals}
                          </span>
                        )}
                        {camp.amenities.hotShower && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-1 font-semibold text-sky-200">
                            <Droplets className="h-3 w-3" />
                            {dict.staysPage.amenityShower}
                          </span>
                        )}
                        {camp.amenities.electricitySolar && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-slate-200">
                            <Sun className="h-3 w-3 text-amber-300" />
                            {dict.staysPage.amenityPower}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-semibold text-slate-200">
                          {camp.amenities.westernToilet
                            ? dict.staysPage.amenityToilet
                            : dict.staysPage.amenityEcoToilet}
                        </span>
                        {camp.amenities.wifiAvailable && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 px-2.5 py-1 font-semibold text-teal-200">
                            <Wifi className="h-3 w-3" />
                            {dict.staysPage.amenityWifi}
                          </span>
                        )}
                      </div>

                      <p className="mt-3 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-[11px] leading-relaxed text-slate-300">
                        {honest}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
                    <div>
                      <span className="text-2xl font-black text-white">
                        ${camp.pricePerPersonUsd}
                      </span>
                      <span className="ms-1 text-[11px] text-slate-400">
                        {dict.staysPage.perPersonNight}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setBookingSuccess(null);
                        setNights(2);
                        setBookingTarget({
                          id: camp.id,
                          title: name,
                          unitPriceUsd: camp.pricePerPersonUsd,
                          commissionRate: camp.commissionRate,
                          allowNights: true,
                          hostName: camp.hostName,
                          regionLabel: localizeRegion(camp.region, locale),
                        });
                      }}
                      className="rounded-full bg-brand-accent px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand-accent/25 transition hover:bg-brand-accent-dark"
                    >
                      {dict.staysPage.bookNow}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 2: LOCAL EXPERIENCES (Module F) */}
        {activeTab === "experiences" && (
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {filteredExperiences.map((exp) => {
              const name = pickLocalizedField(exp.nameI18n, locale);
              const duration = pickLocalizedField(exp.durationI18n, locale);
              const desc = pickLocalizedField(exp.descriptionI18n, locale);

              return (
                <div
                  key={exp.id}
                  className="glass-panel group grid overflow-hidden rounded-[28px] transition hover:border-teal-300/40 sm:grid-cols-12"
                >
                  <div className="relative h-52 sm:col-span-5 sm:h-auto">
                    <img
                      src={exp.image}
                      alt={name}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <a
                      href={build2GisUrl(exp.latitude, exp.longitude)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="absolute bottom-3 start-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-1 text-[10px] font-black text-slate-950"
                    >
                      <Navigation className="h-3 w-3" />
                      {dict.staysPage.open2Gis}
                    </a>
                  </div>

                  <div className="flex flex-col justify-between p-5 sm:col-span-7">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-teal-300">
                          {localizeRegion(exp.region, locale)} • {duration}
                        </span>
                        <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                          <Star className="h-3 w-3 fill-amber-300" />
                          {exp.rating}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-lg font-extrabold text-white">{name}</h2>
                      <p className="mt-2 text-xs leading-relaxed text-slate-300">{desc}</p>
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-3.5">
                      <div>
                        <span className="text-2xl font-black text-white">
                          ${exp.pricePerPersonUsd}
                        </span>
                        <span className="ms-1 text-[11px] text-slate-400">
                          {dict.staysPage.perPerson}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setBookingSuccess(null);
                          setNights(1);
                          setBookingTarget({
                            id: exp.id,
                            title: name,
                            unitPriceUsd: exp.pricePerPersonUsd,
                            commissionRate: exp.commissionRate,
                            allowNights: false,
                            hostName: exp.hostName,
                            regionLabel: localizeRegion(exp.region, locale),
                          });
                        }}
                        className="rounded-full bg-brand-accent px-4 py-2 text-xs font-bold text-white hover:bg-brand-accent-dark"
                      >
                        {dict.staysPage.bookNow}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: ALL-IN-ONE COMBO PACKAGES (Module G) */}
        {activeTab === "combos" && (
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {filteredCombos.map((combo) => {
              const title = pickLocalizedField(combo.titleI18n, locale);
              const subtitle = pickLocalizedField(combo.subtitleI18n, locale);
              const savings = Math.max(0, combo.regularPriceUsd - combo.pricePerPersonUsd);

              return (
                <div
                  key={combo.id}
                  className="glass-panel flex flex-col justify-between overflow-hidden rounded-[28px] border-orange-400/25 transition hover:-translate-y-1 hover:border-brand-accent/60"
                >
                  <div>
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={combo.image}
                        alt={title}
                        className="h-full w-full object-cover"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-black/25 to-transparent" />
                      <span className="absolute start-3 top-3 rounded-full bg-brand-accent px-3 py-1 text-[11px] font-black text-white shadow">
                        {t(locale, "staysPage.saveBadge", { amount: savings })}
                      </span>
                      <a
                        href={build2GisUrl(combo.latitude, combo.longitude)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute bottom-3 end-3 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-1 text-[10px] font-black text-slate-950"
                      >
                        <Navigation className="h-3 w-3" />
                        {dict.staysPage.open2Gis}
                      </a>
                    </div>

                    <div className="p-5">
                      <p className="text-xs font-bold text-orange-300">{subtitle}</p>
                      <h2 className="mt-1 text-xl font-black text-white">{title}</h2>

                      <ul className="mt-4 space-y-2 text-xs text-slate-200">
                        {combo.includesI18n.map((inc, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                            <span>{pickLocalizedField(inc, locale)}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/10 px-5 py-4">
                    <div>
                      <span className="me-1.5 text-xs text-slate-400 line-through">
                        ${combo.regularPriceUsd}
                      </span>
                      <span className="text-2xl font-black text-white">
                        ${combo.pricePerPersonUsd}
                      </span>
                      <span className="ms-1 text-[11px] text-slate-400">
                        {dict.staysPage.perPerson}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setBookingSuccess(null);
                        setNights(1);
                        setBookingTarget({
                          id: combo.id,
                          title,
                          unitPriceUsd: combo.pricePerPersonUsd,
                          commissionRate: combo.commissionRate,
                          allowNights: false,
                          hostName: "SaparGo Concierge",
                          regionLabel: localizeRegion(combo.region, locale),
                        });
                      }}
                      className="rounded-full bg-brand-accent px-4 py-2.5 text-xs font-bold text-white shadow-md shadow-brand-accent/30 hover:bg-brand-accent-dark"
                    >
                      {dict.staysPage.bookNow}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 4: LIVE INTERACTIVE MAP (Satellite / Mountain Topo / Street + 2GIS) */}
        {activeTab === "map" && (
          <div className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#E36414]" />
                {dict.staysPage.tabYurts} ({VERIFIED_YURT_CAMPS.length})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-3 w-3 rounded-full bg-[#38BDF8]" />
                {dict.staysPage.tabExperiences} ({LOCAL_EXPERIENCES.length})
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <Compass className="h-3.5 w-3.5" />
                2GIS.kg & OpenTopoMap
              </span>
            </div>

            <LiveKyrgyzstanMap locale={locale} pins={mapPins} />
          </div>
        )}
      </div>

      {/* Live Telegram Host Booking Modal */}
      {bookingTarget && quote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md">
          <div className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[28px] p-6 text-start">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
                  {bookingTarget.regionLabel} • {bookingTarget.hostName}
                </span>
                <h3 className="mt-1 text-lg font-black text-white">{bookingTarget.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                className="rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {bookingSuccess ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 text-xs text-emerald-200">
                  <p className="flex items-center gap-1.5 font-bold">
                    <CheckCircle2 className="h-4 w-4" />
                    {dict.staysPage.hostNotified}
                  </p>
                  <p className="mt-1.5 font-mono text-[11px] text-white">
                    Ref: #{bookingSuccess.orderRef} •{" "}
                    {bookingSuccess.deliveredLive ? "Telegram LIVE ✅" : "Telegram Ready"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setBookingTarget(null)}
                  className="w-full rounded-full bg-brand-accent py-3 text-xs font-bold text-white"
                >
                  OK
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmStayBooking} className="mt-5 space-y-4 text-xs">
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-slate-300">{dict.staysPage.checkInDate}</span>
                    <input
                      type="date"
                      required
                      value={checkInDate}
                      onChange={(e) => setCheckInDate(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-slate-300">{dict.staysPage.guests}</span>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={guests}
                      onChange={(e) => setGuests(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                </div>

                {bookingTarget.allowNights && (
                  <label className="block">
                    <span className="mb-1 block text-slate-300">{dict.staysPage.nights}</span>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={nights}
                      onChange={(e) => setNights(Number(e.target.value))}
                      className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2.5 text-white outline-none focus:border-brand-accent"
                    />
                  </label>
                )}

                <div className="space-y-1.5 rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex justify-between text-slate-300">
                    <span>{dict.sprint3.payOnlineDeposit}</span>
                    <span className="font-black text-emerald-300">${quote.depositOnlineUsd}</span>
                  </div>
                  <div className="flex justify-between text-slate-300">
                    <span>{dict.sprint3.cashToDriver}</span>
                    <span className="font-bold text-white">
                      ${quote.payHostOnArrivalUsd} (~
                      {Math.round(quote.payHostOnArrivalUsd * DEFAULT_USD_TO_KGS_RATE).toLocaleString(
                        "en-US",
                      )}{" "}
                      KGS)
                    </span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={bookingBusy}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-accent py-3.5 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:bg-brand-accent-dark disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  {bookingBusy ? "..." : dict.staysPage.sendHostRequest}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
