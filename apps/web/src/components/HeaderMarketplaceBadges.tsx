"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import { Heart, MessageSquare, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { useCart } from "./CartProvider";
import { useFavorites } from "./FavoritesProvider";

export function HeaderMarketplaceBadges({ locale }: { locale: SupportedLocale }) {
  const { summary } = useCart();
  const { favorites } = useFavorites();

  return (
    <div className="hidden items-center gap-1 sm:flex">
      <Link
        href={`/${locale}/favorites`}
        aria-label="Favorites"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-200 transition hover:bg-white/15 hover:text-white"
      >
        <Heart className="h-3.5 w-3.5" />
        {favorites.length > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-black text-white">
            {favorites.length}
          </span>
        )}
      </Link>

      <Link
        href={`/${locale}/cart`}
        aria-label="Trip Cart"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-200 transition hover:bg-white/15 hover:text-white"
      >
        <ShoppingCart className="h-3.5 w-3.5" />
        {summary.totalItems > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-accent px-1 text-[9px] font-black text-white">
            {summary.totalItems}
          </span>
        )}
      </Link>

      <Link
        href={`/${locale}/messages`}
        aria-label="Messages"
        className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] text-slate-200 transition hover:bg-white/15 hover:text-white"
      >
        <MessageSquare className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
