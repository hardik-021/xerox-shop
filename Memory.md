# Memory

## Status
Phase 9C complete. OpenNext Cloudflare bundle and Next.js production build pass cleanly (28 routes). All 101 tests pass in ~640ms.

## What is done (Phase 9C)
- Sales Calculation & Aggregation (`lib/billing.js`, `lib/billing.test.js`):
  - Pure functions: `aggregateCombinedSales`, `generateSalesCSV` with 21 unit tests.
  - Groups paid online orders (`payment_status = 'paid'`) and counter bill payments (`bill_payments`) by day or month.
  - Computes online total, counter total, combined sales, breakdown by payment mode (Cash, UPI, Bank), and tracks unpaid balances in warning pink.
  - RFC 4180 compliant CSV export format.
- Sales API Routes:
  - `GET /api/owner/sales`: queries Supabase for paid orders, bill payments, and unpaid bills within year/month.
  - `GET /api/owner/sales/export`: returns downloadable CSV attachment (`sales-[prefix].csv`).
- Visual & Dashboard Components (`components/owner/SalesChart.js`, `components/owner/SalesDashboard.js`):
  - SVG hand-drawn bar chart with Risograph misregistration pink offset (`#FF48B0` at 3px offset) and 300ms grow-in animation from baseline.
  - KPI summary cards (Today, Month, Online, Counter, Unpaid Balance), Daily/Monthly view toggle, Period navigation (`‹` `2026-11` `›`), Chart/Table view toggle, CSV export download button, and payment mode breakdown.
  - Page at `/owner/sales` with owner nav link.
  - Bilingual Gujarati/English strings in `messages/gu.js` and `messages/en.js`.

## Changes from docs
- None. Grouped paid online orders + bill payments as specified. Followed Design.md (flat desk #E9EAEC, 2px toner border, Risograph misregistration #FF48B0 offset, Hind Vadodara / Shrikhand).

## Files changed (Phase 9C)
lib/billing.js, lib/billing.test.js, messages/gu.js, messages/en.js, components/owner/SalesChart.js, components/owner/SalesDashboard.js, components/owner/OwnerNav.js, app/owner/sales/page.js, app/api/owner/sales/route.js, app/api/owner/sales/export/route.js, Memory.md

## Next step
Phase 10: Google Drive backup (service account backup cron, daily dump of DB tables + customer files).
