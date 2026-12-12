# SaparGo — Comprehensive Repository & Production Audit

**Audit Date:** 2026-12-13  
**Production URL:** `https://sapargo-kg.vercel.app/en`  
**Monorepo:** pnpm workspaces (`apps/web`, `apps/mobile`, `packages/db`, `packages/i18n`, `packages/shared`)  
**Stack:** Next.js 15 App Router, React 19, TypeScript 5.8, Tailwind CSS 3.4, Supabase (PostgreSQL + Auth + RLS + Storage), Leaflet, Zod, Telegram Bot API, FreedomPay KG / Stripe payment adapters.

---

## 1. Confirmed Strengths (Preserve & Build Upon)
- **Multilingual Routing (`apps/web/src/middleware.ts`):** Automatic `Accept-Language` detection across 6 locales (`en`, `ru`, `tr`, `ky`, `ar` RTL, `ko`) with fallback to `en`.
- **Upwork-Style 2-Sided Account Onboarding (`AuthProvider.tsx`):** Clean 2-role picker (Traveler vs. Business Owner for Tour / Hotel / Yurt / Taxi) with Google OAuth, 6-digit email OTP, password, and SMS support.
- **Database Security & RLS (`packages/db/supabase/migrations/`):** 10 versioned migrations with Row Level Security, `SECURITY DEFINER` atomic RPCs (`book_company_tour`, `get_public_tour_feed`, `get_airport_transfer_by_ref`), private encrypted storage for passports, and public buckets for verified media.
- **Telegram Operational Automation:** 1-tap founder company approval (`company_approve:<id>`), 1-tap airport transfer driver claim (`transfer_accept:<ref>`), and instant commission/booking alerts.
- **Payment Abstraction (`packages/db/src/payments/adapter.ts`):** Verified FreedomPay KG (MD5) and Stripe (HMAC-SHA256) adapters + sandbox adapter with 10/10 passing unit tests.

---

## 2. Observed Production & Repository Issues (Prioritized)

| # | Severity | Issue | Exact Location | Planned Fix |
|---|----------|-------|----------------|-------------|
| 1 | **High** | Hardcoded Turkish text (`🏢 Tur Şirketi Hesabı Aç`) appears on English (`/en`) and all non-Turkish homepages. | `apps/web/src/app/[locale]/page.tsx:61` | Localize across all 6 languages (`en/ru/tr/ky/ar/ko`). |
| 2 | **High** | Hardcoded Turkish labels (`SaparGo Komisyon`, `dolu`, `kişi`, `Toplam:`, `Onayla`, `Tamamlandı`) leak into non-Turkish business portals. | `apps/web/src/components/CompanyPortal.tsx` | Full localization helper for all 6 locales. |
| 3 | **High** | Empty review section displays an unattractive `★ 0` badge and empty right column. | `apps/web/src/components/ReviewsSection.tsx:121` | Hide numeric rating when 0 reviews; display localized `"Be the first traveler to share your experience."` card. |
| 4 | **High** | Destination-to-booking CTAs lose destination context (`SpatialHeroExplorer` & `destinations/[slug]` link to unfiltered `/tours`). | `SpatialHeroExplorer.tsx`, `destinations/[slug]/page.tsx` | Pass `?destination=<slug>` and read URL params (`q`, `category`, `destination`, `sort`, `maxPrice`) in `TourMarketplaceFeed.tsx`. |
| 5 | **High** | Missing prominent Global Search Bar on the homepage. | `apps/web/src/app/[locale]/page.tsx` | Add `GlobalSearchBar.tsx` with Category tabs, Destination autocomplete, Guests selector → routes to `/[locale]/tours?...`. |
| 6 | **Medium** | Marketplace Feed lacks keyword search, price range filter, and sorting (Recommended / Lowest Price / Earliest Departure / Most Seats). | `apps/web/src/components/TourMarketplaceFeed.tsx` | Add full URL-synced search, price filter, and sorting toolbar. |
| 7 | **Medium** | Missing multi-currency display switcher (USD / KGS / EUR / TRY / RUB / KZT) with transparent display-vs-settlement disclosure. | `apps/web/src/app/[locale]/layout.tsx` | Add `CurrencyProvider.tsx` + header `CurrencySwitcher` + localized price formatting. |
| 8 | **Medium** | Destination pages lack live weather conditions & freshness timestamps. | `apps/web/src/app/[locale]/destinations/[slug]/page.tsx` | Add live Open-Meteo server-fetched weather widget (`DestinationWeatherCard.tsx`) with source & timestamp. |
| 9 | **Medium** | Confirmed tour bookings lack a scannable digital QR voucher / printable ticket. | `apps/web/src/components/TourMarketplaceFeed.tsx` | Add `BookingVoucherCard.tsx` with deterministic SVG QR code, booking ref, guests, date, total & print button. |
| 10 | **Info** | External credentials still needed for full commercial launch: `sapargo.kg` domain, Google OAuth *Publish App*, FreedomPay KG / Stripe production keys, Resend transactional email. | `.env.example`, `LAUNCH_CHECKLIST.md` | Document clearly in `PROGRESS.md` & integration checklist without blocking independent engineering. |
