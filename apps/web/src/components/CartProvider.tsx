"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getWebSupabaseClient } from "@/lib/supabase";
import { useAuth } from "./AuthProvider";

export type CartItemType = "tour" | "hotel" | "yurt" | "taxi" | "shared_4x4" | "transfer";

export interface CartItem {
  key: string;
  itemType: CartItemType;
  itemId: string;
  title: string;
  companyName: string;
  destinationSlug: string;
  serviceDate: string;
  quantity: number;
  unitPriceUsd: number;
  depositRate: number;
  coverImageUrl: string;
}

export interface CartFinancialSummary {
  subtotalUsd: number;
  depositDueOnlineUsd: number;
  remainingBalanceUsd: number;
  totalItems: number;
  scheduleConflictDates: string[];
}

const STORAGE_KEY = "sapargo_cart_v1";

/**
 * Pure deterministic cent-accurate cart financial summary & schedule conflict detector.
 * Preserves the 15% online deposit / 85% balance model without conflating deposit with commission.
 */
export function calculateCartSummary(items: CartItem[]): CartFinancialSummary {
  let subtotalCents = 0;
  let depositCents = 0;
  const dateCounts = new Map<string, number>();

  for (const item of items) {
    const lineCents = Math.round(item.unitPriceUsd * 100) * item.quantity;
    const rate = Number.isFinite(item.depositRate) ? item.depositRate : 0.15;
    subtotalCents += lineCents;
    depositCents += Math.round(lineCents * rate);

    if (item.serviceDate) {
      dateCounts.set(item.serviceDate, (dateCounts.get(item.serviceDate) ?? 0) + 1);
    }
  }

  const remainingCents = Math.max(0, subtotalCents - depositCents);
  const scheduleConflictDates = Array.from(dateCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([date]) => date);

  return {
    subtotalUsd: subtotalCents / 100,
    depositDueOnlineUsd: depositCents / 100,
    remainingBalanceUsd: remainingCents / 100,
    totalItems: items.reduce((sum, i) => sum + i.quantity, 0),
    scheduleConflictDates,
  };
}

interface CartContextValue {
  items: CartItem[];
  summary: CartFinancialSummary;
  addItem: (item: Omit<CartItem, "key">) => void;
  removeItem: (key: string) => void;
  updateQuantity: (key: string, quantity: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);

  // 1. Load local anonymous cart on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as CartItem[];
        if (Array.isArray(parsed)) setItems(parsed);
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  // 2. Persist cart to localStorage on change
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // ignore quota errors
    }
  }, [items]);

  // 3. Merge anonymous local cart into Supabase `cart_items` when user signs in
  useEffect(() => {
    if (!user) return;
    const supabase = getWebSupabaseClient();
    if (!supabase) return;

    let cancelled = false;
    (async () => {
      // Push any local items to DB (upsert avoids duplicates)
      if (items.length > 0) {
        for (const item of items) {
          await supabase
            .from("cart_items" as never)
            .upsert(
              {
                user_id: user.id,
                item_type: item.itemType,
                item_id: item.itemId,
                title: item.title,
                company_name: item.companyName,
                destination_slug: item.destinationSlug,
                service_date: item.serviceDate || null,
                quantity: item.quantity,
                unit_price_usd: item.unitPriceUsd,
                deposit_rate: item.depositRate,
                cover_image_url: item.coverImageUrl,
              } as never,
              { onConflict: "user_id,item_type,item_id,service_date" },
            )
            .then(() => undefined);
        }
      }

      const { data } = await supabase
        .from("cart_items" as never)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (cancelled || !Array.isArray(data) || data.length === 0) return;

      const merged: CartItem[] = (data as Record<string, unknown>[]).map((row) => ({
        key: `${row.item_type}:${row.item_id}:${row.service_date ?? ""}`,
        itemType: row.item_type as CartItemType,
        itemId: String(row.item_id),
        title: String(row.title),
        companyName: String(row.company_name ?? ""),
        destinationSlug: String(row.destination_slug ?? ""),
        serviceDate: String(row.service_date ?? ""),
        quantity: Number(row.quantity ?? 1),
        unitPriceUsd: Number(row.unit_price_usd ?? 0),
        depositRate: Number(row.deposit_rate ?? 0.15),
        coverImageUrl: String(row.cover_image_url ?? ""),
      }));
      setItems(merged);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const addItem = useCallback(
    (incoming: Omit<CartItem, "key">) => {
      const key = `${incoming.itemType}:${incoming.itemId}:${incoming.serviceDate}`;
      setItems((prev) => {
        const idx = prev.findIndex((x) => x.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx]!, quantity: Math.min(30, next[idx]!.quantity + incoming.quantity) };
          return next;
        }
        return [{ ...incoming, key }, ...prev];
      });

      if (user) {
        const supabase = getWebSupabaseClient();
        if (supabase) {
          void supabase
            .from("cart_items" as never)
            .upsert(
              {
                user_id: user.id,
                item_type: incoming.itemType,
                item_id: incoming.itemId,
                title: incoming.title,
                company_name: incoming.companyName,
                destination_slug: incoming.destinationSlug,
                service_date: incoming.serviceDate || null,
                quantity: incoming.quantity,
                unit_price_usd: incoming.unitPriceUsd,
                deposit_rate: incoming.depositRate,
                cover_image_url: incoming.coverImageUrl,
              } as never,
              { onConflict: "user_id,item_type,item_id,service_date" },
            )
            .then(() => undefined);
        }
      }
    },
    [user],
  );

  const removeItem = useCallback(
    (key: string) => {
      setItems((prev) => {
        const target = prev.find((x) => x.key === key);
        if (target && user) {
          const supabase = getWebSupabaseClient();
          if (supabase) {
            void supabase
              .from("cart_items" as never)
              .delete()
              .eq("user_id", user.id)
              .eq("item_type", target.itemType)
              .eq("item_id", target.itemId)
              .then(() => undefined);
          }
        }
        return prev.filter((x) => x.key !== key);
      });
    },
    [user],
  );

  const updateQuantity = useCallback(
    (key: string, quantity: number) => {
      const safeQty = Math.max(1, Math.min(30, quantity));
      setItems((prev) =>
        prev.map((x) => {
          if (x.key !== key) return x;
          if (user) {
            const supabase = getWebSupabaseClient();
            if (supabase) {
              void supabase
                .from("cart_items" as never)
                .update({ quantity: safeQty } as never)
                .eq("user_id", user.id)
                .eq("item_type", x.itemType)
                .eq("item_id", x.itemId)
                .then(() => undefined);
            }
          }
          return { ...x, quantity: safeQty };
        }),
      );
    },
    [user],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    if (user) {
      const supabase = getWebSupabaseClient();
      if (supabase) {
        void supabase
          .from("cart_items" as never)
          .delete()
          .eq("user_id", user.id)
          .then(() => undefined);
      }
    }
  }, [user]);

  const summary = useMemo(() => calculateCartSummary(items), [items]);

  const value = useMemo<CartContextValue>(
    () => ({ items, summary, addItem, removeItem, updateQuantity, clearCart }),
    [items, summary, addItem, removeItem, updateQuantity, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    return {
      items: [],
      summary: calculateCartSummary([]),
      addItem: () => undefined,
      removeItem: () => undefined,
      updateQuantity: () => undefined,
      clearCart: () => undefined,
    };
  }
  return ctx;
}
