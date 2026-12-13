# Phase 9 · Operations

Apply 20261213000017_operations.sql once, in a transaction after Phase 8. The prior administrator and company status values remain in place. Check the dashboard as an administrator after deployment.

## Operating the service

- At /admin?tab=companies, manually verify contact and business documents before approval. Record a concise justification without document numbers or sensitive identification. A rejection removes the company's guide and rental listings from public view. Reapproval does not republish those listings automatically. Existing tour, accommodation and driver records are separate.
- At /admin the chart covers guide and car-rental requests by creation month in Bishkek. It distinguishes KGS contract and commission values from settled USD cents and refunded amounts. This is not a bank reconciliation or payout statement.
- At /tr/trips signed-in travelers can update their profile and view their own guide and rental requests. For a real listing, obtain the provider's permission, name, service area, terms and daily KGS price. Guides also supply languages and optional hourly prices. Rentals require seat count. Use the approved company account to submit, then review as a separate administrator.

## Notifications

New booking delivery is off by default. Keep BOOKING_TELEGRAM_ENABLED=false and SERVICE_LIVE_PAYMENTS=false. No production messages or payments are needed for verification. Telegram account linking requires a private chat and a single-use link valid for ten minutes. App alerts remain available independently.

If separately authorized, configure the bot username without @, its token, webhook secret, CRON_SECRET and Supabase server variables. Set the webhook with the same secret on /api/telegram/webhook. Schedule a protected GET /api/telegram/bookings with the cron bearer secret. A batch processes ten events, with at most five attempts. Delivery is at least once. Review unsuccessful rows in booking_dispatch before any manual replay. Only enable after staging checks. Legacy company approval buttons no longer authorize decisions.

## Verification

Run npm ci --prefix scripts/phase6, npm test --prefix scripts/phase6, node scripts/phase6/telegram-check.mjs and node scripts/phase6/payment-check.mjs using Node 24. Build the web app and run pnpm test:e2e with Chromium installed. Local checks simulate authenticated database roles and message delivery. Live account flows require authorized test accounts.
