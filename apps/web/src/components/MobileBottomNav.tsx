"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import { Briefcase, Compass, Heart, Map, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCart } from "./CartProvider";
import { useFavorites } from "./FavoritesProvider";

export function MobileBottomNav({ locale }: { locale: SupportedLocale }) {
  const pathname = usePathname() ?? "";
  const { summary } = useCart();
  const { favorites } = useFavorites();

  const items = [
    {
      href: `/${locale}`,
      label: locale === "tr" ? "Keşfet" : locale === "ru" ? "Обзор" : "Explore",
      icon: Compass,
      badge: 0,
      active: pathname === `/${locale}` || pathname === `/${locale}/`,
    },
    {
      href: `/${locale}/offline-kit`,
      label: locale === "tr" ? "Harita" : locale === "ru" ? "Карта" : "Map",
      icon: Map,
      badge: 0,
      active: pathname.includes("/offline-kit"),
    },
    {
      href: `/${locale}/favorites`,
      label: locale === "tr" ? "Favori" : locale === "ru" ? "Избр." : "Saved",
      icon: Heart,
      badge: favorites.length,
      active: pathname.includes("/favorites"),
    },
    {
      href: `/${locale}/cart`,
      label: locale === "tr" ? "Sepet" : locale === "ru" ? "Корзина" : "Cart",
      icon: ShoppingCart,
      badge: summary.totalItems,
      active: pathname.includes("/cart"),
    },
    {
      href: `/${locale}/trips`,
      label: locale === "tr" ? "Geziler" : locale === "ru" ? "Поездки" : "Trips",
      icon: Briefcase,
      badge: 0,
      active: pathname.includes("/trips"),
    },
  ];

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/12 bg-[#060d18]/95 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-xl py-1 text-[10px] font-bold transition ${
                item.active ? "text-brand-accent" : "text-slate-400 hover:text-white"
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {item.badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-accent px-1 text-[9px] font-black text-white">
                    {item.badge}
                  </span>
                )}
              </span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
