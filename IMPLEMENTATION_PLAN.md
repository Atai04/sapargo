# SaparGo — Phased Implementation Plan

This plan translates the Master Product Specification into incremental, production-verified phases while preserving all working infrastructure, database records, RLS policies, and existing business workflows.

---

## Phase 1 — Audit, Bug Fixes & Localization Integrity (Immediate)
- [x] Full repository audit (`AUDIT.md`)
- [ ] Eliminate all Turkish text leaks on English / non-Turkish pages (`page.tsx`, `CompanyPortal.tsx`)
- [ ] Fix empty review state (`ReviewsSection.tsx` — remove `★ 0`, add localized "Be the first traveler..." state)
- [ ] Preserve destination context across all hero & destination-to-booking CTAs (`?destination=<slug>`)

## Phase 2 — Global Search, Advanced Filters & Multi-Currency (Immediate)
- [ ] Build `GlobalSearchBar` on Homepage (All / Tours / Hotels / Yurt Camps / Taxi + Destination autocomplete + Guests → URL-synced `/tours` results)
- [ ] Upgrade `TourMarketplaceFeed` with URL-synced search (`q`, `category`, `destination`, `maxPrice`, `sort`), sorting (Recommended, Lowest Price, Highest Price, Earliest Date, Most Seats), and clear cancellation/pricing transparency
- [ ] Add `CurrencyProvider` & Header `CurrencySwitcher` (`USD`, `KGS`, `EUR`, `TRY`, `RUB`, `KZT`) with transparent display-vs-settlement note and unit tests

## Phase 3 — Live Travel Intelligence & Digital Vouchers (Immediate)
- [ ] Add live Open-Meteo weather widget on all 12 destination pages (`DestinationWeatherCard.tsx`) with temperature, wind, precipitation, source attribution, and timestamp (zero API key required, graceful fallback)
- [ ] Add scannable QR Digital Voucher (`BookingVoucherCard.tsx`) with booking reference, guest count, business name, and Print/Save button on confirmed bookings

## Phase 4 — Next Priorities (Subsequent Sessions)
- [ ] Multi-service trip shopping cart & combined checkout
- [ ] Real-time in-app messaging between travelers and verified businesses (Supabase Realtime)
- [ ] Favorites / Wishlists with anonymous localStorage → authenticated Supabase merge
- [ ] Partner availability calendar & dynamic seasonal pricing
- [ ] Playwright E2E suite & Lighthouse CI performance/accessibility audit
- [ ] Production payment activation (FreedomPay KG / Stripe) + Resend transactional emails
