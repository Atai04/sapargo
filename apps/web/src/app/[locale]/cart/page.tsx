"use client";

import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import { useCurrency } from "@/components/CurrencyProvider";

export default function CartPage() {
  const params = useParams<{ locale: string }>();
  const locale: SupportedLocale = isValidLocale(params?.locale) ? params.locale : "en";
  const { items, summary, updateQuantity, removeItem, clearCart } = useCart();
  const { formatPrice, currency } = useCurrency();
  const { user } = useAuth();

  const [travelerName, setTravelerName] = useState(
    (user?.user_metadata?.full_name as string | undefined) ?? "",
  );
  const [travelerPhone, setTravelerPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [results, setResults] = useState<{ title: string; ok: boolean; ref?: string; error?: string }[] | null>(
    null,
  );

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!travelerName.trim() || !travelerPhone.trim() || items.length === 0) return;
    setSubmitting(true);
    const outcomes: { title: string; ok: boolean; ref?: string; error?: string }[] = [];

    for (const item of items) {
      if (item.itemType === "tour" || item.itemType === "hotel" || item.itemType === "yurt" || item.itemType === "taxi") {
        try {
          const res = await fetch("/api/tours/book", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              tourId: item.itemId,
              travelerName: travelerName.trim(),
              travelerPhone: travelerPhone.trim(),
              peopleCount: item.quantity,
              notes: `Multi-service cart booking (${item.serviceDate || "flexible"})`,
              travelerUserId: user?.id,
            }),
          });
          const json = (await res.json()) as { ok?: boolean; bookingRef?: string; error?: string };
          if (res.ok && json.ok) {
            outcomes.push({ title: item.title, ok: true, ref: json.bookingRef });
            removeItem(item.key);
          } else {
            outcomes.push({ title: item.title, ok: false, error: json.error ?? "Booking failed" });
          }
        } catch {
          outcomes.push({ title: item.title, ok: false, error: "Network error" });
        }
      } else {
        outcomes.push({
          title: item.title,
          ok: false,
          error: "Complete this service directly on its dedicated booking page.",
        });
      }
    }

    setResults(outcomes);
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen bg-[#060d18] pb-28 pt-28 text-white sm:pt-32">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black sm:text-3xl">
              <ShoppingCart className="h-6 w-6 text-brand-accent" />
              {locale === "tr" ? "Seyahat Sepetim" : locale === "ru" ? "Корзина поездки" : "Trip Cart"}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {locale === "tr"
                ? "Turlar, oteller, boz üy ve transferleri tek sepette birleştir."
                : "Combine tours, hotels, yurt camps, and transfers with transparent deposit breakdown."}
            </p>
          </div>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="rounded-full border border-white/15 px-3.5 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10"
            >
              Clear
            </button>
          )}
        </div>

        {/* Partial / Full Checkout Outcomes (Never hides partial failures) */}
        {results && (
          <div className="mt-6 space-y-2 rounded-2xl border border-white/15 bg-white/[0.04] p-4">
            <div className="text-sm font-black text-white">Booking Results</div>
            {results.map((r, i) => (
              <div
                key={`${r.title}-${i}`}
                className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs ${
                  r.ok
                    ? "border border-emerald-400/30 bg-emerald-500/10 text-emerald-200"
                    : "border border-rose-400/30 bg-rose-500/10 text-rose-200"
                }`}
              >
                <span className="font-bold">{r.title}</span>
                {r.ok ? (
                  <span className="inline-flex items-center gap-1 font-mono font-black">
                    <CheckCircle2 className="h-3.5 w-3.5" /> {r.ref}
                  </span>
                ) : (
                  <span>{r.error}</span>
                )}
              </div>
            ))}
          </div>
        )}

        {items.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <ShoppingCart className="mx-auto h-10 w-10 text-slate-500" />
            <h2 className="mt-3 text-lg font-black text-white">
              {locale === "tr" ? "Sepetin şu an boş" : "Your trip cart is empty"}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              {locale === "tr"
                ? "Turlar, oteller, boz üy veya taksi ekleyerek seyahatini planla."
                : "Add verified tours, hotels, yurt camps, or transfers to build your Kyrgyzstan itinerary."}
            </p>
            <Link
              href={`/${locale}/tours`}
              className="mt-5 inline-flex rounded-full bg-brand-accent px-6 py-2.5 text-xs font-black text-white hover:bg-brand-accent-dark"
            >
              {locale === "tr" ? "Pazar Yerini Keşfet" : "Explore Marketplace"}
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Cart Items List */}
            <div className="space-y-3 lg:col-span-7">
              {summary.scheduleConflictDates.length > 0 && (
                <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <b>Schedule overlap warning:</b> Multiple items share date(s):{" "}
                    {summary.scheduleConflictDates.join(", ")}. Verify timing before confirming.
                  </div>
                </div>
              )}

              {items.map((item) => (
                <div
                  key={item.key}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-white/12 bg-[#0a1526] p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3.5">
                    {item.coverImageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        className="h-16 w-20 shrink-0 rounded-xl object-cover"
                      />
                    )}
                    <div>
                      <div className="text-sm font-black text-white">{item.title}</div>
                      <div className="mt-0.5 text-xs text-slate-400">{item.companyName}</div>
                      {item.serviceDate && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-teal-300">
                          <CalendarDays className="h-3 w-3" /> {item.serviceDate}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3 sm:justify-end">
                    <div className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 p-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity - 1)}
                        className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-black">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.key, item.quantity + 1)}
                        className="rounded-lg p-1.5 text-slate-200 hover:bg-white/10"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="min-w-[70px] text-end text-sm font-black text-white">
                      {formatPrice(item.unitPriceUsd * item.quantity)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeItem(item.key)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                      aria-label="Remove item"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Summary & Checkout Stepper */}
            <form
              onSubmit={handleCheckoutSubmit}
              className="h-fit space-y-4 rounded-3xl border border-white/12 bg-white/[0.04] p-5 lg:col-span-5"
            >
              <h2 className="text-base font-black text-white">Combined Trip Summary</h2>
              <div className="space-y-2 border-b border-white/10 pb-4 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Total Trip Cost ({summary.totalItems} units)</span>
                  <span className="font-bold text-white">{formatPrice(summary.subtotalUsd)}</span>
                </div>
                <div className="flex justify-between text-emerald-300">
                  <span>15% Online Deposit</span>
                  <span className="font-black">{formatPrice(summary.depositDueOnlineUsd)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>85% Remaining Balance (paid to provider)</span>
                  <span>{formatPrice(summary.remainingBalanceUsd)}</span>
                </div>
                {currency !== "USD" && (
                  <p className="pt-1 text-[10px] text-slate-400">
                    Display currency: {currency}. Final settlement calculated in USD (${summary.subtotalUsd.toFixed(2)}) / KGS.
                  </p>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">Full Name</label>
                <input
                  required
                  value={travelerName}
                  onChange={(e) => setTravelerName(e.target.value)}
                  placeholder="Alex Johnson"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-accent"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold text-slate-300">WhatsApp / Phone</label>
                <input
                  required
                  value={travelerPhone}
                  onChange={(e) => setTravelerPhone(e.target.value)}
                  placeholder="+996 700 123 456"
                  className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white outline-none focus:border-brand-accent"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-2xl bg-brand-accent py-3.5 text-sm font-black text-white shadow-lg shadow-brand-accent/25 hover:bg-brand-accent-dark disabled:opacity-50"
              >
                {submitting ? "Reserving..." : "Confirm Trip Requests"}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
