"use client";

import {
  getDictionary,
  pickLocalizedField,
  t,
  type SupportedLocale,
} from "@sapargo/i18n";
import { calculateSharedRideQuote, type DestinationPreview } from "@sapargo/shared";
import {
  ArrowRight,
  Calendar,
  Car,
  CheckCircle2,
  Database,
  LogIn,
  Mountain,
  Plus,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

interface SharedRidesMarketplaceProps {
  locale: SupportedLocale;
  destinations: readonly DestinationPreview[];
}

interface RideItem {
  id: string;
  isLiveDb: boolean;
  destination: DestinationPreview;
  departureCity: string;
  departureDate: string;
  vehicleModel: string;
  totalSeats: number;
  bookedSeats: number;
  totalVehiclePriceUsd: number;
}

interface BookingConfirmation {
  bookingId: string;
  savedToDb: boolean;
  providerPaymentId: string;
  telegramText: string;
  telegramButtons: string[];
}

export function SharedRidesMarketplace({
  locale,
  destinations,
}: SharedRidesMarketplaceProps) {
  const dict = getDictionary(locale);
  const { user, openAuthModal } = useAuth();

  const buildStarterRides = useCallback(
    (): RideItem[] =>
      destinations.slice(0, 6).map((dest, idx) => ({
        id: `demo-ride-${dest.slug}-${idx}`,
        isLiveDb: false,
        destination: dest,
        departureCity: dest.region === "Issyk-Kul" ? "Karakol" : "Bishkek",
        departureDate: `2026-07-${String(14 + idx).padStart(2, "0")}`,
        vehicleModel: idx % 2 === 0 ? "Mitsubishi Delica 4x4" : "Toyota Land Cruiser Prado",
        totalSeats: 4,
        bookedSeats: 2,
        totalVehiclePriceUsd: dest.sampleSharedSeatUsd * 4,
      })),
    [destinations],
  );

  const [rides, setRides] = useState<RideItem[]>(buildStarterRides);
  const [liveRideCount, setLiveRideCount] = useState(0);
  const [destinationFilter, setDestinationFilter] = useState<string>("all");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const dest = params.get("destination");
    if (dest) {
      setDestinationFilter(dest);
      setNewDestSlug(dest);
    }
  }, []);

  // "Start a Group" modal state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newDestSlug, setNewDestSlug] = useState(destinations[0]?.slug ?? "kel-suu");
  const [newCity, setNewCity] = useState("Bishkek");
  const [newDate, setNewDate] = useState("2026-07-20");
  const [newSeats, setNewSeats] = useState(2);
  const [creating, setCreating] = useState(false);

  // "Book a Seat" modal state
  const [bookingRide, setBookingRide] = useState<RideItem | null>(null);
  const [bookingSeats, setBookingSeats] = useState(1);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<BookingConfirmation | null>(null);

  const fetchLiveRides = useCallback(async () => {
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    const [ridesRes, destRes] = await Promise.all([
      supabase
        .from("shared_rides")
        .select(
          "id, destination_id, departure_city, departure_date, total_seats, booked_seats, total_vehicle_price_usd, status",
        )
        .in("status", ["open", "confirmed", "full"])
        .order("departure_date", { ascending: true })
        .limit(20),
      supabase.from("destinations").select("id, slug"),
    ]);

    if (ridesRes.error || !ridesRes.data || !destRes.data) return;

    const slugById = new Map(destRes.data.map((d) => [d.id, d.slug]));
    const mapped: RideItem[] = [];

    for (const row of ridesRes.data) {
      const slug = slugById.get(row.destination_id);
      const dest = destinations.find((d) => d.slug === slug) ?? destinations[0];
      if (!dest) continue;
      mapped.push({
        id: row.id,
        isLiveDb: true,
        destination: dest,
        departureCity: row.departure_city,
        departureDate: row.departure_date,
        vehicleModel: "Verified 4x4 (SaparGo Fleet)",
        totalSeats: row.total_seats,
        bookedSeats: row.booked_seats,
        totalVehiclePriceUsd: Number(row.total_vehicle_price_usd),
      });
    }

    setLiveRideCount(mapped.length);
    setRides([...mapped, ...buildStarterRides()]);
  }, [destinations, buildStarterRides]);

  useEffect(() => {
    void fetchLiveRides();
  }, [fetchLiveRides]);

  async function handleCreateGroup(e: React.FormEvent) {
    e.preventDefault();
    const dest = destinations.find((d) => d.slug === newDestSlug) ?? destinations[0]!;
    const totalPrice = dest.sampleSharedSeatUsd * 4;
    const perSeat = dest.sampleSharedSeatUsd;

    setCreating(true);
    try {
      const supabase = getWebSupabaseClient();
      if (supabase && user) {
        const destLookup = await supabase
          .from("destinations")
          .select("id")
          .eq("slug", dest.slug)
          .maybeSingle();

        if (destLookup.data?.id) {
          const insertRes = await supabase
            .from("shared_rides")
            .insert({
              destination_id: destLookup.data.id,
              created_by: user.id,
              departure_city: newCity,
              departure_date: newDate,
              total_seats: 4,
              booked_seats: newSeats,
              total_vehicle_price_usd: totalPrice,
              price_per_seat_usd: perSeat,
              commission_rate: 0.15,
              status: "open",
            })
            .select("id")
            .single();

          if (!insertRes.error && insertRes.data) {
            await fetchLiveRides();
            setShowCreateModal(false);
            return;
          }
        }
      }

      // Local sandbox preview if guest or destination not yet seeded in DB
      const created: RideItem = {
        id: `demo-custom-${Date.now()}`,
        isLiveDb: false,
        destination: dest,
        departureCity: newCity,
        departureDate: newDate,
        vehicleModel: "Verified 4x4 (Assigning Driver)",
        totalSeats: 4,
        bookedSeats: newSeats,
        totalVehiclePriceUsd: totalPrice,
      };
      setRides((prev) => [created, ...prev]);
      setShowCreateModal(false);
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmBooking() {
    if (!bookingRide) return;
    setBookingError(null);
    setBookingBusy(true);

    const quote = calculateSharedRideQuote({
      totalVehiclePriceUsd: bookingRide.totalVehiclePriceUsd,
      totalSeats: bookingRide.totalSeats,
      seatsRequested: bookingSeats,
    });

    try {
      const supabase = getWebSupabaseClient();
      let bookingId: string = crypto.randomUUID();
      let savedToDb = false;

      // 1. Atomic booking in Supabase if signed in & live ride
      if (supabase && user && bookingRide.isLiveDb) {
        const rpcRes = await supabase.rpc("create_ride_booking_atomic", {
          p_ride_id: bookingRide.id,
          p_seats_booked: bookingSeats,
          p_deposit_paid_usd: quote.depositDueOnlineUsd,
          p_remaining_cash_usd: quote.remainingCashToDriverUsd,
        });

        if (rpcRes.error) {
          throw new Error(rpcRes.error.message);
        }
        bookingId = rpcRes.data;
        savedToDb = true;
      }

      // 2. Payment Adapter checkout (15% deposit online)
      const checkoutRes = await fetch("/api/payments/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: bookingId,
          userId: user?.id ?? "guest-sandbox",
          entityType: "ride_booking",
          amountUsd: quote.depositDueOnlineUsd,
          platformFeeUsd: quote.depositDueOnlineUsd,
          description: `${bookingRide.departureCity} → ${bookingRide.destination.nameI18n.en} (${bookingSeats} seat)`,
          locale,
          customerEmail: user?.email ?? undefined,
        }),
      });

      const checkoutData = (await checkoutRes.json()) as {
        session?: {
          provider: "sandbox" | "freedompay" | "stripe" | "revenuecat";
          providerPaymentId: string;
          checkoutUrl: string;
        };
        error?: string;
      };
      if (!checkoutRes.ok || !checkoutData.session) {
        throw new Error(checkoutData.error ?? "Checkout failed");
      }

      // Live gateway (FreedomPay KG / Stripe): redirect straight to hosted PCI-DSS checkout
      if (checkoutData.session.provider !== "sandbox" && checkoutData.session.checkoutUrl) {
        window.location.href = checkoutData.session.checkoutUrl;
        return;
      }

      // 3. Sandbox mode only: confirm payment in DB
      if (supabase && user && savedToDb) {
        await supabase.rpc("confirm_sandbox_payment", {
          p_entity_type: "ride_booking",
          p_entity_id: bookingId,
          p_provider_payment_id: checkoutData.session.providerPaymentId,
          p_amount_usd: quote.depositDueOnlineUsd,
          p_platform_fee_usd: quote.depositDueOnlineUsd,
        });
      }

      // 4. Dispatch Telegram Supplier Bot notification
      const telegramRes = await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookingId,
          orderNumber: bookingId.slice(0, 4).toUpperCase(),
          routeLabel: `${bookingRide.departureCity} → ${bookingRide.destination.nameI18n.ru ?? bookingRide.destination.nameI18n.en}`,
          departureDate: bookingRide.departureDate,
          seatsBooked: bookingSeats,
          driverPayoutKgs: quote.remainingCashToDriverKgs,
        }),
      });
      const telegramData = (await telegramRes.json()) as {
        result?: {
          payload: {
            text: string;
            reply_markup: { inline_keyboard: { text: string }[][] };
          };
        };
      };

      const plainTelegramText = (telegramData.result?.payload.text ?? "")
        .replaceAll("<b>", "")
        .replaceAll("</b>", "")
        .replaceAll("<i>", "")
        .replaceAll("</i>", "");

      const buttons =
        telegramData.result?.payload.reply_markup.inline_keyboard[0]?.map((b) => b.text) ?? [
          "✅ Кабыл алуу / Принять",
          "❌ Баш тартуу / Отклонить",
        ];

      setRides((prev) =>
        prev.map((r) =>
          r.id === bookingRide.id
            ? { ...r, bookedSeats: Math.min(r.totalSeats, r.bookedSeats + bookingSeats) }
            : r,
        ),
      );

      setConfirmation({
        bookingId,
        savedToDb,
        providerPaymentId: checkoutData.session.providerPaymentId,
        telegramText: plainTelegramText,
        telegramButtons: buttons,
      });
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : "Booking error");
    } finally {
      setBookingBusy(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden pt-32 pb-20 lg:pt-28">
      <img
        src="/images/destinations/son-kul-hero.jpg"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 blur-2xl"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060d18]/80 via-[#060d18]/85 to-[#060d18]" />

      <div className="relative z-10 mx-auto max-w-6xl px-4 text-start sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold text-teal-200">
                <Car className="h-3.5 w-3.5" />
                {dict.nav.shared4x4}
              </span>
              <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
                <Database className="h-3 w-3" />
                {liveRideCount} Live DB rides
              </span>
            </div>
            <h1 className="mt-3 text-3xl font-black text-white sm:text-5xl">
              {dict.rides.title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">
              {dict.rides.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal("signin")}
                className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-3 text-xs font-bold text-teal-200 hover:bg-white/20"
              >
                <LogIn className="h-3.5 w-3.5" />
                {dict.nav.signIn}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 rounded-full bg-brand-accent px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-brand-accent/30 transition hover:-translate-y-0.5 hover:bg-brand-accent-dark"
            >
              <Plus className="h-4 w-4" />
              {dict.rides.startGroup}
            </button>
          </div>
        </div>

        {/* Destination Filter Bar (preserves ?destination= from Hero & Destination pages) */}
        <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setDestinationFilter("all")}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              destinationFilter === "all"
                ? "bg-white text-[#060d18]"
                : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            All Destinations ({rides.length})
          </button>
          {destinations.slice(0, 8).map((d) => (
            <button
              key={d.slug}
              type="button"
              onClick={() => {
                setDestinationFilter(d.slug);
                setNewDestSlug(d.slug);
              }}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                destinationFilter === d.slug
                  ? "bg-brand-accent text-white"
                  : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {pickLocalizedField(d.nameI18n, locale)}
            </button>
          ))}
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {rides
            .filter((r) => destinationFilter === "all" || r.destination.slug === destinationFilter)
            .map((ride) => {
            const seatsLeft = Math.max(0, ride.totalSeats - ride.bookedSeats);
            const quote = calculateSharedRideQuote({
              totalVehiclePriceUsd: ride.totalVehiclePriceUsd,
              totalSeats: ride.totalSeats,
              seatsRequested: 1,
            });
            const name = pickLocalizedField(ride.destination.nameI18n, locale);

            return (
              <div
                key={ride.id}
                className="glass-panel group flex flex-col justify-between overflow-hidden rounded-3xl transition hover:-translate-y-1.5 hover:border-teal-300/40"
              >
                <div>
                  <div
                    className={`relative h-40 overflow-hidden bg-gradient-to-br ${ride.destination.accentGradient}`}
                  >
                    {ride.destination.heroImage ? (
                      <img
                        src={ride.destination.heroImage}
                        alt={name}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Mountain className="h-12 w-12 text-white/30" />
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#060d18] via-transparent to-black/30" />

                    <div className="absolute end-3 top-3 flex items-center gap-1.5">
                      {ride.isLiveDb && (
                        <span className="rounded-full bg-emerald-500/85 px-2 py-0.5 text-[10px] font-black text-slate-950">
                          LIVE
                        </span>
                      )}
                      <span className="glass-pill inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        {dict.common.verified}
                      </span>
                    </div>

                    <span className="glass-pill absolute bottom-3 start-3 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold text-white">
                      <Calendar className="h-3 w-3 text-teal-300" />
                      {ride.departureDate}
                    </span>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-bold text-teal-300">
                      {ride.departureCity} → {name}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-400">{ride.vehicleModel}</p>

                    <div className="mt-3 flex items-baseline justify-between">
                      <div>
                        <span className="text-2xl font-black text-white">
                          ${quote.pricePerSeatUsd}
                        </span>
                        <span className="ms-1 text-xs text-slate-400">
                          {dict.rides.perSeat}
                        </span>
                      </div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                          seatsLeft > 0
                            ? "bg-orange-500/20 text-orange-300"
                            : "bg-emerald-500/20 text-emerald-300"
                        }`}
                      >
                        {seatsLeft > 0
                          ? t(locale, "rides.seatsLeft", { count: seatsLeft })
                          : "FULL"}
                      </span>
                    </div>

                    <p className="mt-3 text-xs leading-relaxed text-slate-300">
                      {t(locale, "rides.depositNote", {
                        percent: Math.round(quote.commissionRate * 100),
                      })}{" "}
                      (${quote.depositDueOnlineUsd} online / ${quote.remainingCashToDriverUsd}{" "}
                      cash)
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-5">
                  <button
                    type="button"
                    disabled={seatsLeft === 0}
                    onClick={() => {
                      setBookingRide(ride);
                      setBookingSeats(1);
                      setBookingError(null);
                      setConfirmation(null);
                    }}
                    className="w-full rounded-full bg-brand-accent py-2.5 text-xs font-bold text-white shadow-md shadow-brand-accent/25 transition hover:bg-brand-accent-dark disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {dict.rides.joinGroup}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: Start a New 4x4 Group */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6 text-start">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">{dict.rides.startGroup}</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateGroup} className="mt-5 space-y-4">
              <label className="block text-xs">
                <span className="mb-1 block text-slate-300">{dict.nav.destinations}</span>
                <select
                  value={newDestSlug}
                  onChange={(e) => setNewDestSlug(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-[#0b1526] px-3 py-2.5 text-xs text-white outline-none focus:border-brand-accent"
                >
                  {destinations.map((d) => (
                    <option key={d.slug} value={d.slug}>
                      {pickLocalizedField(d.nameI18n, locale)} (${d.sampleSharedSeatUsd}/seat)
                    </option>
                  ))}
                </select>
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="block text-xs">
                  <span className="mb-1 block text-slate-300">{dict.sprint3.departureCity}</span>
                  <select
                    value={newCity}
                    onChange={(e) => setNewCity(e.target.value)}
                    className="w-full rounded-xl border border-white/15 bg-[#0b1526] px-3 py-2.5 text-xs text-white outline-none"
                  >
                    <option value="Bishkek">Bishkek</option>
                    <option value="Karakol">Karakol</option>
                    <option value="Naryn">Naryn</option>
                    <option value="Osh">Osh</option>
                  </select>
                </label>

                <label className="block text-xs">
                  <span className="mb-1 block text-slate-300">{dict.sprint3.departureDate}</span>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    required
                    className="w-full rounded-xl border border-white/15 bg-[#0b1526] px-3 py-2 text-xs text-white outline-none"
                  />
                </label>
              </div>

              <div className="text-xs">
                <span className="mb-1.5 block text-slate-300">{dict.sprint3.yourSeats}</span>
                <div className="flex gap-2">
                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNewSeats(n)}
                      className={`flex-1 rounded-xl py-2 font-bold transition ${
                        newSeats === n
                          ? "bg-brand-accent text-white"
                          : "border border-white/15 bg-white/5 text-slate-300"
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full rounded-full bg-brand-accent py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 hover:bg-brand-accent-dark disabled:opacity-60"
              >
                {creating ? "..." : dict.rides.startGroup}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Book a Seat + Payment Adapter + Live Telegram Bot Order Preview */}
      {bookingRide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="glass-panel max-h-[90vh] w-full max-w-md overflow-y-auto rounded-3xl p-6 text-start">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold text-white">
                {bookingRide.departureCity} →{" "}
                {pickLocalizedField(bookingRide.destination.nameI18n, locale)}
              </h2>
              <button
                type="button"
                onClick={() => setBookingRide(null)}
                className="rounded-full p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {confirmation ? (
              <div className="mt-5 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="h-4 w-4" />
                    Deposit Paid (Sandbox)
                  </span>
                  {confirmation.savedToDb && (
                    <span className="rounded-full border border-teal-300/30 bg-teal-500/15 px-2.5 py-1 text-[10px] font-bold text-teal-200">
                      {dict.sprint3.savedToDb}
                    </span>
                  )}
                </div>

                {/* Live Telegram Supplier Bot Card Preview */}
                <div className="rounded-2xl border border-sky-400/30 bg-[#0d1c2e] p-4">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Send className="h-3.5 w-3.5" />
                    {dict.sprint3.telegramPreviewTitle}
                  </div>
                  <pre className="mt-2.5 whitespace-pre-wrap font-sans text-xs leading-relaxed text-slate-100">
                    {confirmation.telegramText}
                  </pre>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {confirmation.telegramButtons.map((btnLabel) => (
                      <span
                        key={btnLabel}
                        className="rounded-lg bg-white/10 px-2 py-1.5 text-center text-[10px] font-bold text-white"
                      >
                        {btnLabel}
                      </span>
                    ))}
                  </div>
                </div>

                <p className="text-[11px] text-slate-300">{dict.sprint3.contactLocked}</p>

                <div className="flex gap-2">
                  <Link
                    href={`/${locale}/trips`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-brand-accent py-2.5 text-xs font-bold text-white"
                  >
                    {dict.sprint3.viewInMyTrips}
                    <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBookingRide(null)}
                    className="rounded-full border border-white/15 bg-white/10 px-4 py-2.5 text-xs font-bold text-white"
                  >
                    OK
                  </button>
                </div>
              </div>
            ) : (
              (() => {
                const maxSeats = Math.max(1, bookingRide.totalSeats - bookingRide.bookedSeats);
                const quote = calculateSharedRideQuote({
                  totalVehiclePriceUsd: bookingRide.totalVehiclePriceUsd,
                  totalSeats: bookingRide.totalSeats,
                  seatsRequested: bookingSeats,
                });

                return (
                  <div className="mt-5 space-y-4">
                    <p className="text-xs text-slate-300">
                      {bookingRide.departureDate} • {bookingRide.vehicleModel}
                    </p>

                    {bookingError && (
                      <div className="rounded-xl border border-red-400/35 bg-red-500/15 px-3 py-2 text-xs text-red-200">
                        {bookingError}
                      </div>
                    )}

                    <div className="flex gap-2">
                      {Array.from({ length: maxSeats }, (_, i) => i + 1).map((n) => (
                        <button
                          key={n}
                          type="button"
                          onClick={() => setBookingSeats(n)}
                          className={`flex-1 rounded-xl py-2.5 text-xs font-bold ${
                            bookingSeats === n
                              ? "bg-brand-accent text-white"
                              : "border border-white/15 bg-white/5 text-slate-300"
                          }`}
                        >
                          {n} seat{n > 1 ? "s" : ""}
                        </button>
                      ))}
                    </div>

                    <div className="space-y-2 rounded-2xl border border-white/10 bg-white/5 p-4 text-xs">
                      <div className="flex justify-between text-slate-300">
                        <span>
                          {bookingSeats} × ${quote.pricePerSeatUsd}
                        </span>
                        <span className="font-bold text-white">${quote.subtotalUsd}</span>
                      </div>
                      <div className="flex justify-between gap-2 text-orange-300">
                        <span>{dict.sprint3.payOnlineDeposit}</span>
                        <span className="shrink-0 font-black">${quote.depositDueOnlineUsd}</span>
                      </div>
                      <div className="flex justify-between gap-2 text-emerald-300">
                        <span>{dict.sprint3.cashToDriver}</span>
                        <span className="shrink-0 font-bold">
                          ${quote.remainingCashToDriverUsd} (~
                          {quote.remainingCashToDriverKgs.toLocaleString("en-US")} KGS)
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={bookingBusy}
                      onClick={() => void handleConfirmBooking()}
                      className="w-full rounded-full bg-brand-accent py-3 text-xs font-bold text-white shadow-lg shadow-brand-accent/30 hover:bg-brand-accent-dark disabled:opacity-60"
                    >
                      {bookingBusy
                        ? "..."
                        : `${dict.rides.joinGroup} ($${quote.depositDueOnlineUsd})`}
                    </button>
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}
    </div>
  );
}
