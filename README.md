# SaparGo — Kyrgyzstan & Central Asia Tourism Super App

> **Live Web App:** [https://sapargo-kg.vercel.app](https://sapargo-kg.vercel.app)  
> **Languages:** 6 locales (`en`, `ru`, `tr`, `ky`, `ar` with full RTL, `ko`) • **152 SSG/SSR routes** • **Web + Admin + Expo iOS/Android Monorepo**

**SaparGo** is a production full-stack travel platform solving the hardest real-world logistics for tourists exploring Kyrgyzstan and Central Asia: signal-free mountain navigation, official Border Permits (Kel-Suu, Engilchek, Lenin Peak), shared 4x4 seat splitting, verified yurt camps (CBT), AI itinerary planning, winter ski/hot-springs transfers, and cross-border Kazakhstan & Pamir Highway (M41) expeditions.

---

## Key Features Implemented

### Traveler Experience (Web + iOS/Android)
- **6-Language i18n + Full RTL Architecture:** Shared dictionaries (`en`, `ru`, `tr`, `ky`, `ar`, `ko`) enforced by automated key-parity tests, logical CSS properties, and native React Native RTL layout direction.
- **Offline Mountain Kit & Studio Audio (`/[locale]/offline-kit`):** 12 Kyrgyzstan routes with downloadable GPX 1.1 trails, Fair Price Guide (KGS/USD), eSIM & local carrier guide (O! / MEGA / Beeline), and **20 studio-recorded Kyrgyz & Russian audio phrase cards** generated via ElevenLabs `eleven_v3`.
- **Dual-Option Transparent Border Permit (`/[locale]/border-permit`):** Direct free official portal guide (`portal.tunduk.kg` / `evisa.e-gov.kg`) + 2-minute SaparGo Concierge flow with private encrypted passport upload (auto-deleted 14 days after approval).
- **Shared 4x4 Marketplace (`/[locale]/shared-4x4`):** Dynamic per-seat cost splitting with disintermediation protection (driver phone unlocks after 15% online deposit + driver confirmation).
- **Yurt Camps, Experiences, Combos & Live Map (`/[locale]/stays`):** Verified yurt camps with honest heating/shower/toilet details, interactive Leaflet map (Street / OpenTopoMap / Esri Satellite), and 1-tap **`Open in 2GIS`** (`2gis.kg`) links.
- **AI Trip Planner (`/[locale]/planner`):** Instant day-by-day Kyrgyzstan itinerary generator by duration, budget, season, and interests with automatic border-permit detection and cost breakdown in USD/KGS.
- **Winter Ski & Hot Springs (`/[locale]/winter`):** Seasonal 4x4 packages for Karakol Ski Base, Chunkurchak, Ak-Suu geothermal pools, and frozen Ala-Archa Gorge.
- **Central Asia Expansion (`/[locale]/central-asia`):** Cross-border 4x4 routes for **Kazakhstan** (Almaty, Kolsai & Kaindy Lakes, Charyn Canyon, Karkara Pass) and **Tajikistan** (**Pamir Highway M41** shared Land Cruiser calculator + GBAO permit guidance).
- **24/7 AI Travel Assistant & Verified Reviews:** Context-aware multilingual chatbot (`/api/support/chat`) with live WhatsApp escalation + Supabase-backed traveler ratings & reviews (`reviews` table with RLS).
- **Zero-Friction Authentication:** Production Google OAuth 2.0 (PKCE), passwordless Email Magic Link / OTP (`@icloud.com`, `@yandex.ru`, `@mail.ru`), Email+Password, and Phone SMS OTP.

### Operations, Suppliers & Payments
- **Role-Gated Operations Admin Console (`/admin`):** Strict `role = 'admin'` PostgreSQL RLS gate with authenticated user analytics, Border Permit queue, 4x4 driver management, live **Supplier Applications (Approve/Reject)**, **Reviews Moderation**, and **MBank / ELQR CSV payout export**.
- **Mobile-First Supplier Portal (`/[locale]/partner`):** Built for local 4x4 drivers and yurt camp hosts to confirm bookings, toggle a 14-day availability calendar, track net KGS payouts, and submit partner onboarding applications (`/api/partner/apply`).
- **Live Bilingual Telegram Supplier Bot (`@sapargokg_bot`):** Real-time Kyrgyz/Russian order cards with inline `[Accept]` / `[Decline]` buttons via `/api/telegram/webhook`.
- **Provider-Agnostic Payment Adapter (`@sapargo/db/payments`):** Strategy-pattern checkout & cryptographic webhook verification (`/api/payments/webhook`) supporting **FreedomPay KG** (MD5 `pg_sig`), **Stripe Checkout** (HMAC-SHA256 `Stripe-Signature`), and **Sandbox** mode.
- **App Store / Play Store Ready Mobile App (`apps/mobile`):** Expo SDK 53 (React Native + Expo Router) with dark alpine UI, `eas.json` build profiles, and 6-language compliance pages (`/[locale]/legal`).

---

## Monorepo Architecture (`pnpm` + `Turborepo`)

```text
sapargo/
├── apps/
│   ├── web/              # Next.js 15 (App Router) + React 19 + Tailwind CSS + Leaflet
│   └── mobile/           # Expo SDK 53 (React Native + Expo Router) — iOS & Android
├── packages/
│   ├── shared/           # Domain models, Zod schemas, pricing/AI planner/Pamir engines
│   ├── i18n/             # 6-language dictionaries (en/ru/tr/ky/ar/ko) + RTL helpers
│   └── db/               # Typed Supabase client, SQL RLS migrations, Payment Adapters, Telegram Bot
├── scripts/              # ElevenLabs v3 audio generator & operational scripts
├── PLAN.md               # Phased product & business roadmap
├── ARCHITECTURE.md       # System architecture & data flow
├── LAUNCH_CHECKLIST.md   # Production domain, DB migrations & App Store/Play Store checklist
└── SUPPLIER_OUTREACH_KIT.md # Ready-to-send Kyrgyz/Russian partner onboarding templates
```

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend (Web)** | TypeScript, Next.js 15 (App Router, SSG/SSR, Middleware), React 19, Tailwind CSS, Leaflet, Lucide Icons |
| **Mobile (iOS & Android)** | React Native, Expo SDK 53, Expo Router, EAS Build |
| **Backend & Database** | Supabase (PostgreSQL, Row-Level Security, Auth OAuth 2.0 PKCE + OTP, Private Encrypted Storage, SQL RPCs), Next.js Route Handlers (REST API), Zod |
| **Payments & Security** | FreedomPay KG (MD5 `pg_sig`), Stripe Checkout (HMAC-SHA256 webhook verification), timing-safe comparisons, 14-day passport auto-deletion |
| **Integrations & AI** | Telegram Bot API (Webhooks + Inline Callbacks), ElevenLabs `eleven_v3` TTS, 2GIS Deep Links, OpenTopoMap & Esri Satellite |
| **DevOps & Quality** | pnpm Workspaces, Turborepo, Vercel CI/CD, Node native test runner (`19` unit tests), strict TypeScript (`tsc --noEmit`) |

---

## Quick Start

```bash
pnpm install
cp .env.example apps/web/.env.local
cp .env.example apps/mobile/.env

# Run web dev server
pnpm dev:web

# Run TypeScript checks & unit tests
./node_modules/.bin/tsc -p apps/web/tsconfig.json --noEmit
./node_modules/.bin/tsc -p apps/mobile/tsconfig.json --noEmit
node --test packages/i18n/src/*.test.ts packages/shared/src/*.test.ts packages/db/src/**/*.test.ts
```

## Deployment (Vercel)

1. Import this repository in **Vercel** with Root Directory `apps/web`.
2. Configure environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SITE_URL`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_ADMIN_CHAT_ID`, `PAYMENT_PROVIDER`).
3. Apply SQL migrations `000001`–`000007` in `packages/db/supabase/migrations/` via Supabase SQL Editor (see `LAUNCH_CHECKLIST.md`).
