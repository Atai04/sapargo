# Phase 8 • Guide and rental reservations

Apply 20261213000016_booking_lifecycle.sql in a single transaction after Phase 7. Verify the database constraint names before running. For existing approved providers, the commission comes from tour_companies.commission_rate at request time. Existing requests use the current rate when available. Gross prices are KGS. The displayed net is an estimate before processing fees, not a payout.

- Availability uses Bishkek time. A day is 24 hours. The calendar checks the chosen start and entire duration. A company can block a free calendar day on its published listing.
- A pending request has exclusive priority for up to 15 minutes. After that it remains reviewable while the time is free. Accepted requests block the resource. Cancellation by either party is allowed before the start. A cancelled or declined request can be rebooked.
- The company portal and transport inbox refresh in-app notifications every 30 seconds while open. No emails, texts or Telegram messages are sent.
- The payment option is hidden without configuration. For sandbox testing set PAYMENT_PROVIDER=stripe, a Stripe test key, a dedicated SERVICE_STRIPE_WEBHOOK_SECRET, SERVICE_KGS_PER_USD and HTTPS NEXT_PUBLIC_SITE_URL. Configure the server SUPABASE_SERVICE_ROLE_KEY. Never expose these secrets in NEXT_PUBLIC variables. Keep SERVICE_LIVE_PAYMENTS=false. The existing non-service payment routes have separate configuration.
- Use a dedicated Stripe webhook endpoint /api/services/payment for checkout.session.completed, refund.created, refund.updated and refund.failed. The quote uses the configured KGS per USD at initial checkout. The user sees the USD total before redirect. Only signed paid events settle. Full refunds apply to paid cancellations, including late settlement. Users can check the refund from their inbox. Failed refunds require operator review in Stripe. Do not retry a failed transfer manually without reconciling its provider reference. An overdue or abandoned checkout does not automatically cancel an accepted reservation.
- Staging verification requires a test company, traveler and Stripe test account. Verify charge, signed callback, cancellation and refund against the same request. No live payment or payout is part of deployment.

Local validation with Node 24 and pnpm 9.15.4

```sh
pnpm install --frozen-lockfile
npm ci --prefix scripts/phase6
npm test --prefix scripts/phase6
node scripts/phase6/payment-check.mjs
pnpm --filter @sapargo/web build
pnpm exec playwright install chromium
pnpm test:e2e
```
