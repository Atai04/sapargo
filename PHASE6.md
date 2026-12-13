# SaparGo Phase 6

This implementation starts from GitHub d36874a. It covers REQ-11 and REQ-12 and the transport shortcuts in the voice interface. The unpublished 232-page build was unavailable. Reconcile any existing migration numbered 20261213000014 before deploying.

## Verify locally

Use pnpm 9.15.4. Run these commands without Supabase credentials for the sample catalog tests.

```sh
pnpm install --frozen-lockfile
pnpm --filter @sapargo/web build
pnpm exec playwright install chromium
pnpm test:e2e
npm ci --prefix scripts/phase6
npm test --prefix scripts/phase6
```

Set CHROMIUM_PATH to an existing Chromium executable if needed. The SQL suite uses an in-memory PostgreSQL instance with simulated auth roles. The browser tests cover local sample data. The real Supabase, voice and deployment integrations require separate staging checks.

## Activate real requests

1. Compare the database migration history against packages/db/supabase/migrations. Run the new migration once on staging after reviewing naming conflicts and backing up the database.
2. Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY for the build and server. Without them sample listings are read-only. A configured but unavailable database produces an error.
3. Use a trusted database operator to add reviewed travel_services records. Set provider to the supplier's auth user ID. Include kind (guides or car-rental), name, city, description, daily_kgs, and either languages with optional hourly_kgs or seats. Include vehicle terms or guide experience in the description. Each listing represents one resource. Set published only after checking prices, contact consent and availability.
4. Sign in as a traveler. Browse /tr/transport, /tr/guides or /tr/car-rental. Request a future slot in Bishkek time. Check the pending reference. Sign in as the assigned supplier on another device and accept or decline on /tr/transport. Reload as the traveler to verify the decision. Requests do not take payment. Pending requests do not reserve a slot. The inbox shows the latest 100 visible requests.
5. Review the live voice transport link with microphone permission and a configured voice backend. The voice assistant directs users to the booking form. It cannot confirm reservations.

## Performance

The homepage uses 24 bundled WebP derivatives and only mounts the current hero background. Keep the original files for detail views. When changing a destination, rebuild the corresponding derivative in public/images/preview and update the allowlist in src/lib/preview.ts. Target widths are 1200 px for hero photos and 520 px for cards, WebP quality 74.
