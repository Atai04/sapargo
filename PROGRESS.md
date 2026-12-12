# SaparGo — Persistent Development Progress Tracker

**Last Updated:** 2026-12-13

| Feature / Requirement | Priority | Status | Files / Artifacts | Verification |
|-----------------------|----------|--------|-------------------|--------------|
| Full Repository Audit & Living Docs (`AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `PROGRESS.md`) | P0 | VERIFIED | `AUDIT.md`, `IMPLEMENTATION_PLAN.md`, `PROGRESS.md` | Verified against repo |
| Fix Turkish text leaks on English & non-Turkish pages | P0 | VERIFIED | `apps/web/src/app/[locale]/page.tsx`, `apps/web/src/components/CompanyPortal.tsx` | `tsc --noEmit` 0 errors |
| Fix empty review `★ 0` badge & localized empty state | P0 | VERIFIED | `apps/web/src/components/ReviewsSection.tsx` | `tsc --noEmit` 0 errors |
| Preserve destination context on Hero & Destination CTAs | P0 | VERIFIED | `SpatialHeroExplorer.tsx`, `destinations/[slug]/page.tsx`, `TourMarketplaceFeed.tsx` | `tsc --noEmit` 0 errors |
| Homepage Global Search Bar (Category + Destination + Date + Travelers) | P0 | VERIFIED | `GlobalSearchBar.tsx`, `apps/web/src/app/[locale]/page.tsx` | `tsc --noEmit` 0 errors |
| Advanced Marketplace Search, Filters & Sorting (URL-synced) | P0 | VERIFIED | `TourMarketplaceFeed.tsx`, `apps/web/src/app/[locale]/tours/page.tsx` | `tsc --noEmit` 0 errors |
| Multi-Currency Display Switcher (`USD/KGS/EUR/TRY/RUB/KZT`) | P1 | VERIFIED | `CurrencyProvider.tsx`, `layout.tsx`, `TourMarketplaceFeed.tsx` | `tsc --noEmit` 0 errors |
| Live Open-Meteo Destination Weather Widget (with source & timestamp) | P1 | VERIFIED | `DestinationWeatherCard.tsx`, `destinations/[slug]/page.tsx` | `tsc --noEmit` 0 errors |
| Scannable QR Digital Booking Voucher + Print/PDF | P1 | VERIFIED | `BookingVoucherCard.tsx`, `TourMarketplaceFeed.tsx` | `tsc --noEmit` 0 errors |
| 2-Sided Business Marketplace (Tour/Hotel/Yurt/Taxi + Commission Ledger) | P0 | VERIFIED | `20261213000009_tour_marketplace.sql`, `20261213000010_business_categories.sql`, `CompanyPortal.tsx`, `AdminTourMarketplaceTab.tsx` | 10/10 unit tests + `tsc` passed |
| Telegram 1-Tap Company Approval & Driver Auto-Dispatch | P0 | VERIFIED | `telegram.ts`, `telegram/webhook/route.ts`, `companies/register/route.ts` | 10/10 unit tests passed |
| FreedomPay KG / Stripe Production Payment Activation | P1 | REQUIRES PRODUCTION CONFIGURATION | `packages/db/src/payments/adapter.ts` | Sandbox & signature tests pass; awaits live merchant keys |
| Custom Domain (`sapargo.kg`) & Google OAuth Publish | P1 | BLOCKED BY EXTERNAL DEPENDENCY | `LAUNCH_CHECKLIST.md` | Requires domain purchase & Google Cloud Console publish |
| Multi-Service Shopping Cart & Combined Checkout | P2 | NOT STARTED | — | Scheduled for Phase 4 |
| In-App Real-Time Messaging (Supabase Realtime) | P2 | NOT STARTED | — | Scheduled for Phase 4 |
| Favorites / Wishlists (Anonymous → Auth Merge) | P2 | NOT STARTED | — | Scheduled for Phase 4 |
| Playwright E2E Suite & Lighthouse CI | P2 | NOT STARTED | — | Scheduled for Phase 4 |
