# SaparGo — Kyrgyzstan Tourism Super App

Offline mountain maps, one-tap official Border Permits (Kel-Suu, Engilchek, Lenin Peak), and verified Shared 4x4 rides across Kyrgyzstan — built in **5 languages (`en`, `ru`, `tr`, `ky`, `ar` with full RTL)**.

## Architecture (pnpm + Turborepo Monorepo)

- **`apps/web`** — Next.js 15 (App Router) + Tailwind CSS: Spatial Glassmorphism SEO showcase (`/[locale]`), Interactive Map & Offline GPX Travel Kit (`/[locale]/offline-kit`), Border Permit Wizard (`/[locale]/border-permit`), Shared 4x4 Marketplace (`/[locale]/shared-4x4`), Traveler Trips Dashboard (`/[locale]/trips`), and 5-tab Operations Admin Console (`/admin`).
- **`apps/mobile`** — Expo SDK 53 (React Native + Expo Router) iOS & Android app with 5 tabs and shared multilingual/RTL support.
- **`packages/i18n`** — Shared 5-language dictionaries (`en`, `ru`, `tr`, `ky`, `ar`) + RTL helpers + Supabase `JSONB` resolver.
- **`packages/shared`** — Domain Zod schemas, brand tokens, 12 Kyrgyzstan routes + GPX 1.1 generator, Fair Price Guide, Offline KY/RU Phrasebook, and dynamic 4x4 deposit/commission calculator.
- **`packages/db`** — Typed Supabase PostgreSQL client, 8-table RLS migrations, atomic booking RPCs, provider-agnostic Payment Adapter (`sandbox` / `freedompay` / `stripe` / `revenuecat`), and bilingual Kyrgyz/Russian Telegram Supplier Bot module.

## Quick Start

```bash
pnpm install
cp .env.example apps/web/.env.local
cp .env.example apps/mobile/.env
pnpm dev:web
```

## Deploying Web to Vercel

1. Import this GitHub repository in **Vercel**.
2. Set **Root Directory** to `apps/web`.
3. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (e.g. `https://sapargo.vercel.app`)
   - `PAYMENT_PROVIDER=sandbox`
4. Click **Deploy**.
