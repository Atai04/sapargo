export type BusinessCategory = "tour" | "hotel" | "yurt" | "taxi";
export type PriceUnit = "person" | "night" | "car";
export type FeedSortOption = "recommended" | "price_asc" | "price_desc" | "date_asc" | "seats_desc";

export interface PublicTourFeedItem {
  id: string;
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
  seats_left: number;
  cover_image_url: string;
  description: string;
  included_items: string[];
  status: "published" | "full";
  company_id: string;
  company_name: string;
  company_type?: BusinessCategory;
  company_city: string;
  company_instagram: string | null;
}

export interface FeedFilterParams {
  q?: string;
  category?: string;
  destination?: string;
  date?: string;
  guests?: number;
  minPrice?: number;
  maxPrice?: number;
  sort?: FeedSortOption;
}

export function isTestListingRecord(
  item: Pick<PublicTourFeedItem, "title" | "description"> & { company_name?: string },
): boolean {
  const t = item.title.trim().toLowerCase();
  const d = (item.description ?? "").trim().toLowerCase();
  const c = (item.company_name ?? "").trim().toLowerCase();
  if (
    t === "test" ||
    t === "test tur" ||
    t === "test tour" ||
    t === "deneme" ||
    t === "тест" ||
    c === "test" ||
    c === "test tur" ||
    c === "test tour" ||
    c.startsWith("test ")
  ) {
    return true;
  }
  if (t.startsWith("test ") || t.endsWith(" test")) return true;
  if (d.includes("bishkekten cikariz")) return true;
  return false;
}

function normalizeSearch(text:string) {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/ı/g,"i").replace(/[-_]+/g," ").trim();
}

export function filterAndSortPublicFeed(
  items: PublicTourFeedItem[],
  params: FeedFilterParams,
): PublicTourFeedItem[] {
  const q = normalizeSearch(params.q ?? "");
  const category = (params.category ?? "all").trim().toLowerCase();
  const destination = (params.destination ?? "all").trim().toLowerCase();
  const date = (params.date ?? "").trim();
  const guests = typeof params.guests === "number" && Number.isFinite(params.guests) ? params.guests : 0;
  const maxPrice = typeof params.maxPrice === "number" && Number.isFinite(params.maxPrice) ? params.maxPrice : Infinity;
  const sort = params.sort ?? "recommended";

  const filtered = items.filter((item) => {
    if (isTestListingRecord(item)) return false;

    const itemCat = (item.category ?? item.company_type ?? "tour").toLowerCase();
    if (category && category !== "all" && itemCat !== category) return false;

    if (destination && destination !== "all") {
      const destSlug = item.destination_slug.toLowerCase();
      if (destSlug !== destination && !item.title.toLowerCase().includes(destination.replaceAll("-", " "))) {
        return false;
      }
    }

    if (date && item.departure_date < date) return false;
    if (guests > 0 && item.seats_left < guests) return false;
    if (params.minPrice !== undefined && Number(item.price_per_person_usd) < params.minPrice) return false;
    if (maxPrice >= 0 && Number(item.price_per_person_usd) > maxPrice) return false;

    if (q) {
      const haystack = `${item.title} ${item.company_name} ${item.departure_city} ${item.destination_slug} ${item.description}`.toLowerCase();
      if (!q.split(/\s+/).every(word => normalizeSearch(haystack).includes(word))) return false;
    }

    return true;
  });

  if (sort === "price_asc") {
    return [...filtered].sort((a, b) => Number(a.price_per_person_usd) - Number(b.price_per_person_usd));
  }
  if (sort === "price_desc") {
    return [...filtered].sort((a, b) => Number(b.price_per_person_usd) - Number(a.price_per_person_usd));
  }
  if (sort === "date_asc") {
    return [...filtered].sort((a, b) => a.departure_date.localeCompare(b.departure_date));
  }
  if (sort === "seats_desc") {
    return [...filtered].sort((a, b) => b.seats_left - a.seats_left);
  }
  return filtered;
}

export interface CartSummaryItem {
  serviceDate: string;
  quantity: number;
  unitPriceUsd: number;
  depositRate: number;
}

export interface CartFinancialSummary {
  subtotalUsd: number;
  depositDueOnlineUsd: number;
  remainingBalanceUsd: number;
  totalItems: number;
  scheduleConflictDates: string[];
}

export function calculateCartSummary(items: CartSummaryItem[]): CartFinancialSummary {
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

export function mergeByKey<T extends { key: string }>(local: T[], remote: T[]): T[] {
  const map = new Map<string, T>();
  for (const item of remote) map.set(item.key, item);
  for (const item of local) {
    if (!map.has(item.key)) map.set(item.key, item);
  }
  return Array.from(map.values());
}

export type DisplayCurrencyCode =
  | "USD"
  | "KGS"
  | "EUR"
  | "TRY"
  | "RUB"
  | "KZT"
  | "GBP"
  | "CNY"
  | "AED"
  | "KRW"
  | "JPY";

const SYMBOLS: Record<DisplayCurrencyCode, string> = {
  USD: "$",
  KGS: "сом",
  EUR: "€",
  TRY: "₺",
  RUB: "₽",
  KZT: "₸",
  GBP: "£",
  CNY: "¥",
  AED: "AED ",
  KRW: "₩",
  JPY: "¥",
};

export function convertUsdAmount(
  amountUsd: number,
  currency: DisplayCurrencyCode,
  rates: Record<DisplayCurrencyCode, number>,
): number {
  const rate = rates[currency] ?? 1;
  const cents = Math.round(amountUsd * 100);
  return Math.round((cents * rate) / 100);
}

export function formatCurrencyAmount(
  amountUsd: number,
  currency: DisplayCurrencyCode,
  rates: Record<DisplayCurrencyCode, number>,
): string {
  const symbol = SYMBOLS[currency] ?? "$";
  const formatted = convertUsdAmount(amountUsd, currency, rates).toLocaleString("en-US");
  return currency === "KGS" ? `${formatted} ${symbol}` : `${symbol}${formatted}`;
}
