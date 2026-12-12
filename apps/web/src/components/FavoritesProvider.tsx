"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

export type FavoriteItemType = "tour" | "hotel" | "yurt" | "taxi" | "destination" | "shared_4x4";

export interface FavoriteItem {
  key: string;
  itemType: FavoriteItemType;
  itemId: string;
  title: string;
  subtitle: string;
  coverImageUrl: string;
  priceUsd?: number;
  href: string;
}

const STORAGE_KEY = "sapargo_favorites_v1";

/**
 * Pure deduplicating merge helper for anonymous localStorage -> authenticated Supabase favorites.
 */
export function mergeFavoriteLists(local: FavoriteItem[], remote: FavoriteItem[]): FavoriteItem[] {
  const map = new Map<string, FavoriteItem>();
  for (const item of remote) {
    map.set(item.key, item);
  }
  for (const item of local) {
    if (!map.has(item.key)) {
      map.set(item.key, item);
    }
  }
  return Array.from(map.values());
}

interface FavoritesContextValue {
  favorites: FavoriteItem[];
  isFavorite: (itemType: FavoriteItemType, itemId: string) => boolean;
  toggleFavorite: (item: Omit<FavoriteItem, "key">) => void;
}

const FavoritesContext = createContext<FavoritesContextValue | null>(null);

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FavoriteItem[];
        if (Array.isArray(parsed)) setFavorites(parsed);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favorites));
    } catch {
      // ignore storage errors
    }
  }, [favorites]);

  // Merge anonymous favorites into Supabase on sign-in
  useEffect(() => {
    if (!user) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    let cancelled = false;
    (async () => {
      for (const fav of favorites) {
        await supabase
          .from("favorites" as never)
          .upsert(
            {
              user_id: user.id,
              item_type: fav.itemType,
              item_id: fav.itemId,
              title: fav.title,
              subtitle: fav.subtitle,
              cover_image_url: fav.coverImageUrl,
              price_usd: fav.priceUsd ?? null,
              href: fav.href,
            } as never,
            { onConflict: "user_id,item_type,item_id" },
          )
          .then(() => undefined);
      }

      const { data } = await supabase
        .from("favorites" as never)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cancelled || !Array.isArray(data)) return;
      const remote: FavoriteItem[] = (data as Record<string, unknown>[]).map((row) => ({
        key: `${row.item_type}:${row.item_id}`,
        itemType: row.item_type as FavoriteItemType,
        itemId: String(row.item_id),
        title: String(row.title),
        subtitle: String(row.subtitle ?? ""),
        coverImageUrl: String(row.cover_image_url ?? ""),
        priceUsd: row.price_usd !== null && row.price_usd !== undefined ? Number(row.price_usd) : undefined,
        href: String(row.href ?? ""),
      }));
      setFavorites((prev) => mergeFavoriteLists(prev, remote));
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const isFavorite = useCallback(
    (itemType: FavoriteItemType, itemId: string) =>
      favorites.some((f) => f.key === `${itemType}:${itemId}`),
    [favorites],
  );

  const toggleFavorite = useCallback(
    (incoming: Omit<FavoriteItem, "key">) => {
      const key = `${incoming.itemType}:${incoming.itemId}`;
      const exists = favorites.some((f) => f.key === key);

      // Optimistic update
      setFavorites((prev) =>
        exists ? prev.filter((f) => f.key !== key) : [{ ...incoming, key }, ...prev],
      );

      if (user) {
        const supabase = getWebSupabaseClient();
        if (!supabase) return;
        if (exists) {
          void supabase
            .from("favorites" as never)
            .delete()
            .eq("user_id", user.id)
            .eq("item_type", incoming.itemType)
            .eq("item_id", incoming.itemId)
            .then(({ error }) => {
              // Rollback on failure
              if (error) {
                setFavorites((prev) => [{ ...incoming, key }, ...prev]);
              }
            });
        } else {
          void supabase
            .from("favorites" as never)
            .upsert(
              {
                user_id: user.id,
                item_type: incoming.itemType,
                item_id: incoming.itemId,
                title: incoming.title,
                subtitle: incoming.subtitle,
                cover_image_url: incoming.coverImageUrl,
                price_usd: incoming.priceUsd ?? null,
                href: incoming.href,
              } as never,
              { onConflict: "user_id,item_type,item_id" },
            )
            .then(({ error }) => {
              if (error) {
                setFavorites((prev) => prev.filter((f) => f.key !== key));
              }
            });
        }
      }
    },
    [favorites, user],
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({ favorites, isFavorite, toggleFavorite }),
    [favorites, isFavorite, toggleFavorite],
  );

  return <FavoritesContext.Provider value={value}>{children}</FavoritesContext.Provider>;
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    return {
      favorites: [],
      isFavorite: () => false,
      toggleFavorite: () => undefined,
    };
  }
  return ctx;
}
