"use client";

import { isValidLocale, type SupportedLocale } from "@sapargo/i18n";
import { ArrowUpRight, Heart, Search, Trash2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useCurrency } from "@/components/CurrencyProvider";
import { type FavoriteItemType, useFavorites } from "@/components/FavoritesProvider";

export default function FavoritesPage() {
  const params = useParams<{ locale: string }>();
  const locale: SupportedLocale = isValidLocale(params?.locale) ? params.locale : "en";
  const { favorites, toggleFavorite } = useFavorites();
  const { formatPrice } = useCurrency();

  const [filterType, setFilterType] = useState<"all" | FavoriteItemType>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return favorites.filter((f) => {
      if (filterType !== "all" && f.itemType !== filterType) return false;
      if (q && !`${f.title} ${f.subtitle}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [favorites, filterType, query]);

  return (
    <div className="min-h-screen bg-[#060d18] pb-28 pt-28 text-white sm:pt-32">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-5 sm:flex-row sm:items-end">
          <div>
            <h1 className="flex items-center gap-2.5 text-2xl font-black sm:text-3xl">
              <Heart className="h-6 w-6 fill-rose-500 text-rose-500" />
              {locale === "tr" ? "Favorilerim" : locale === "ru" ? "Избранное" : "Saved Favorites"}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {locale === "tr"
                ? "Beğendiğin turlar, oteller, boz üy ve rotalar — giriş yaptığında otomatik eşitlenir."
                : "Your saved tours, hotels, yurt camps, and destinations — synced automatically when you sign in."}
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter saved..."
              className="h-9 w-full rounded-full border border-white/15 bg-white/5 pl-8 pr-3 text-xs text-white outline-none focus:border-brand-accent"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {(["all", "tour", "hotel", "yurt", "taxi", "destination"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFilterType(t)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold capitalize transition ${
                filterType === t
                  ? "bg-brand-accent text-white"
                  : "border border-white/15 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-10 rounded-3xl border border-white/10 bg-white/[0.03] p-10 text-center">
            <Heart className="mx-auto h-10 w-10 text-slate-500" />
            <h2 className="mt-3 text-lg font-black text-white">No saved favorites yet</h2>
            <p className="mt-1 text-xs text-slate-400">
              Tap the heart icon on any tour, hotel, yurt camp, or destination to save it here.
            </p>
            <Link
              href={`/${locale}/tours`}
              className="mt-5 inline-flex rounded-full bg-brand-accent px-6 py-2.5 text-xs font-black text-white hover:bg-brand-accent-dark"
            >
              Explore Kyrgyzstan
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item) => (
              <div
                key={item.key}
                className="overflow-hidden rounded-2xl border border-white/12 bg-[#0a1526]"
              >
                {item.coverImageUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.coverImageUrl}
                    alt={item.title}
                    className="h-40 w-full object-cover"
                  />
                )}
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold uppercase text-teal-200">
                        {item.itemType}
                      </span>
                      <h3 className="mt-1.5 text-sm font-black text-white">{item.title}</h3>
                      {item.subtitle && (
                        <p className="mt-0.5 text-xs text-slate-400">{item.subtitle}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item)}
                      aria-label="Remove favorite"
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    {item.priceUsd !== undefined ? (
                      <span className="text-sm font-black text-white">
                        {formatPrice(item.priceUsd)}
                      </span>
                    ) : (
                      <span />
                    )}
                    <Link
                      href={item.href || `/${locale}/tours`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-orange-300 hover:text-orange-200"
                    >
                      Open <ArrowUpRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
