# Architecture

## Stack
- Next.js (App Router), JavaScript only, no TypeScript
- Tailwind CSS, with design tokens as CSS variables (see Design.md)
- Supabase: PostgreSQL, file storage, owner login (Auth)
- `pdf-lib` to count PDF pages (Xerox only)
- `qrcode` to draw the UPI QR
- Fonts through `next/font/google`: Hind Vadodara and Shrikhand
- Motion: CSS animations, the Web Animations API, and the Web Audio API. No animation library.
- Hosting: Cloudflare Workers, using the OpenNext adapter for Next.js (`@opennextjs/cloudflare`). See the Cloudflare notes at the end.
- Phase 10 only: the Google Drive REST API, called with plain `fetch`. Do not use the `googleapis` package, it is too large for a Worker.

## The core idea: services are data
Services are not hardcoded. The owner creates them in the admin, and the customer pages are drawn from the database.

A **service** has:
- a **pricing mode**, one of four, chosen from a fixed list
- optional **options** (sizes) with a price and reference photo
- extra **fields** the customer fills in
- a **payment mode** (online or none)
- a **file keep time** in hours

The code has one renderer per pricing mode, not per service. Adding a service never needs a code change. The owner cannot write formulas. He only fills in numbers.

| Pricing mode | Used by | Customer sees |
|---|---|---|
| `per_page_print` | Xerox | file upload with page count, size, color, sides, copies |
| `pack_plus_extra` | Passport photo | photo upload, quantity in steps, photo sheet preview |
| `per_unit_by_option` | Wedding invitation, Shraddhanjali | size cards with reference photos, number of cards, price |
| `no_price` | Banner, Visiting card, Pamphlet, Contact | just the fields |

## How it works

**Customer, paid service (Xerox, passport photo)**
1. Opens the service page. Files upload straight to private storage with a signed upload URL.
2. The server counts pages (Xerox), checks the files, and calculates the price from the service definition.
3. Name, phone, UPI or cash, submit. The order is saved.
4. Lands on `/order/[token]` with the slip. UPI customers scan the QR, pay, enter the UTR, and upload a screenshot. Payment status becomes `pending_verification`.
5. The status page follows the owner's updates.

**Customer, request service (cards, banners, contact)**
1. Opens the service page, picks a size if there is one, fills the fields, uploads files.
2. Submit. The server saves an order with `payment_status = 'not_required'`.
3. A popup shows the reference number and tells the customer to contact the owner.

**Owner**
1. Logs in at `/owner/login`.
2. Works from one admin: Orders, Services, Billing, Sales, Settings.
3. Orders: one queue for every service.
4. Services: builds and edits the catalog.

## Folder structure
```
/app
  page.js                              home page
  /services/[category]/page.js         group page, lists its services
  /services/[category]/[service]/page.js   service page, one renderer per pricing mode
  /order/[token]/page.js               order status, payment (paid services only)
  /owner
    layout.js                          admin shell and session check
    login/page.js
    page.js                            orders and requests queue
    /services/page.js                  list, reorder, show or hide
    /services/[id]/page.js             service builder
    /billing/page.js, /billing/new, /billing/[id]
    /sales/page.js
    /settings/page.js                  shop details, other works
  /api
    /upload-url/route.js
    /orders/route.js                   create an order or request
    /orders/[token]/route.js
    /orders/[token]/payment/route.js
    /owner/orders/route.js
    /owner/orders/[id]/route.js
    /owner/orders/[id]/file/route.js
    /owner/services/route.js
    /owner/services/[id]/route.js
    /owner/catalog-image/route.js
    /owner/bills/route.js, /owner/bills/[id]/route.js, /owner/bills/[id]/payments/route.js
    /owner/products/route.js
    /owner/sales/route.js
    /owner/settings/route.js
    /owner/backup/route.js
    /cron/cleanup/route.js
    /cron/backup/route.js              Phase 10
/lib
  supabase-server.js                   server client, secret key
  supabase-browser.js                  browser client, publishable key
  auth.js                              session and owners table check
  pricing.js                           all four modes, pure functions, tested
  service-schema.js                    validates a service definition and its pricing config
  order-validate.js                    checks an order against its service definition
  billing.js                           bill totals and balance, pure, tested
  retention.js                         expiry rules
  rate-limit.js                        per-IP limits
  upi.js                               builds the upi:// link
  motion.js                            odometer, scramble, polling, vibration, chime
  i18n.js, /messages/gu.js, /messages/en.js
/components
/docs                                  these files, plus /reference
```

## Database tables
All money columns are `numeric(12,2)`. Text the owner types has `_gu` (required) and `_en` (optional) columns.

**settings** (one row): `shop_name_gu, shop_name_en, tagline_gu, tagline_en, proprietor_gu, proprietor_en, address_gu, address_en, phone, upi_id, other_works (jsonb list)`

**owners**: `user_id` (matches the Supabase Auth user)

**service_categories**: `id, slug, name_gu, name_en, description_gu, description_en, sort_order, active`

**services**: `id, category_id (nullable for hidden services like contact), slug, name_gu, name_en, description_gu, description_en, pricing_mode (per_page_print | pack_plus_extra | per_unit_by_option | no_price), pricing_config (jsonb), payment_mode (upi_or_cash | none), file_keep_hours, success_message_gu, success_message_en, sort_order, active`

`pricing_config` by mode:
```
per_page_print:     {"color_single":10,"color_double":15,"bw_single":2,"bw_double":3,
                     "sizes":[{"name":"A4","multiplier":1},{"name":"A3","multiplier":1}]}
pack_plus_extra:    {"base_qty":8,"base_price":50,"step_qty":4,"step_price":30,"max_qty":40}
per_unit_by_option: {"min_qty":1,"max_qty":10000}
no_price:           {}
```
`lib/service-schema.js` rejects any other shape.

**service_options** (sizes for `per_unit_by_option`): `id, service_id, name_gu, name_en, image_path (public catalog bucket), unit_price, price_is_from (boolean), sort_order, active`

**service_fields**: `id, service_id, key, label_gu, label_en, type (text | textarea | number | select | file), required, choices (jsonb, for select), file_accept (image | pdf | image_pdf), file_max (1 to 5), sort_order`
Maximum 12 fields per service. Name and phone are built in and are not rows here.

**orders** (every order and request):
`id, token (unique), service_id, service_name_gu, service_name_en (saved copies), customer_name, phone, option_id (nullable), option_name_gu, option_name_en (saved copies), quantity (nullable), print_options (jsonb, Xerox only: paper_size, color_mode, sides, copies, page_count), answers (jsonb: field key to value), total_price (nullable), price_is_estimate, payment_method (upi | cash | null), payment_status (not_required | unpaid | pending_verification | paid), paid_at, utr (unique, nullable), screenshot_file_id (nullable), status (pending | in_progress | ready | collected), created_at, completed_at`

**order_files**: `id, order_id (nullable until the order is saved), field_key, path, file_name, size_bytes, created_at, delete_after, deleted_at`
Unattached uploads have no `order_id` and `delete_after = created_at + 24 hours`.

**products, bills, bill_items, bill_payments**: as in the billing desk plan. Bill numbers come from a database sequence. Each bill item saves its own name and rate.

**rate_limits**: `key, window_start, count`

**backup_log**: `id, kind (manual | drive), status (ok | failed), created_at, note`

## Storage
- `uploads` (private): customer files and payment screenshots. Prefixes `files/` and `proofs/`. Signed URLs only, short expiry.
- `catalog` (public read, owner write): the owner's reference photos for options and services. Customers see these.

## Security
- Row Level Security on every table, no public policies.
- The browser never reads tables directly. Customer pages are server-rendered and customer APIs run on the server with the secret key, returning only what that page needs.
- Every `/api/owner/*` route and every `/owner` page checks the session and the `owners` table.
- The server rebuilds every price from the service definition. It never accepts a price from the browser.
- `order-validate.js` checks each submission against the service definition: required fields present, text lengths limited, file ids exist and are unattached, file types and counts allowed, quantity valid for the mode (for photo packs, `qty >= base` and a whole number of steps).
- `utr` has a unique constraint.
- Rate limits and a honeypot on upload links, order submission, and the contact form.
- Sign-ups are disabled in Supabase Auth.
- Owner-entered text is always rendered as plain text, never as HTML.

## Retention and cleanup
- When an order is saved, each file gets `delete_after = created_at + service.file_keep_hours`.
- `/api/cron/cleanup` (protected by `CRON_SECRET`) deletes: files past `delete_after`, files of orders collected more than 24 hours ago, and unattached uploads older than 24 hours. It removes them from storage and sets `deleted_at`.
- The file download route checks `delete_after` itself and refuses expired files, so limits hold even if the cron job is late.
- The schedule is a Cloudflare Cron Trigger (see the Cloudflare notes). The download check is what enforces the keep time between runs.
- Orders, requests, bills, and payments are never deleted by any job.
- Watch storage: the free plan has 1 GB. Long keep times for design files add up. At about 50 MB a day, 7 days is about 350 MB.

## Live updates
- Polling, not Supabase Realtime. Tables have no public policies, so the browser cannot subscribe to them. Polling through the API routes is simpler and safe at this volume.
- Customer: the status page calls `GET /api/orders/[token]` every 10 seconds. It pauses when the tab is hidden, stops when the order is collected, and slows to every 30 seconds after 5 minutes with no change.
- Owner: the orders page calls `GET /api/owner/orders?since=<timestamp>` every 8 seconds while the tab is visible. It returns only new or changed orders.
- New order alert: a highlight, a chime made with the Web Audio API (no sound file), and the count in the browser tab title. The mute choice is saved in the browser.
- The registration snap intro plays once per session, remembered with `sessionStorage`.

## Sales
- Online earnings: orders where `payment_status = 'paid'`, grouped by `paid_at`.
- Counter earnings: `bill_payments`, grouped by `paid_at`.
- Requests with no price never count as earnings. When the owner finishes a design job he makes a bill from the order, and the bill payments count.
- Unpaid bill balances are shown separately.

## Backups
- Phase 8: `/api/owner/backup` returns one JSON of all tables except files, plus a sales CSV. The JSON includes services, options, and fields, so the catalog can be restored. It writes to `backup_log`.
- Phase 10: `/api/cron/backup` uploads the same JSON to the owner's Google Drive every week, using OAuth with the owner's own Google account and the `drive.file` scope. Not a service account, because service accounts have no storage quota in a normal Drive. Publish the OAuth app so the refresh token does not expire after 7 days. The refresh token stays on the server only.
- The dashboard shows the last good backup date and turns red when it is older than 8 days.

## UPI link
```
upi://pay?pa=<upi_id>&pn=<shop_name>&am=<amount>&tn=<token>&cu=INR
```

## Environment variables
```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=
CRON_SECRET=
# Phase 10 only
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```
Only the first two may reach the browser. Keep `.env.local` out of Git and commit `.env.local.example` with empty values.

## Technical notes
- Do not upload files through API routes. Workers have 128 MB of memory and limited CPU time. Use signed upload URLs.
- Bill numbers come from a database sequence, never max plus one in the browser.
- Prices in `lib/pricing.js` and totals in `lib/billing.js` are pure functions with tests.
- The owner can edit a service at any time. Old orders keep their saved names, option, and price.
- Printing a bill uses a print stylesheet: black on white, no shadows, A5 and A4.

## Cloudflare notes
- **Limits on the Workers Free plan:** 10 ms of CPU time per request and per cron run, 50 subrequests per invocation, a 3 MB Worker size, 5 Cron Triggers per account, 100,000 requests a day. Waiting on the network (Supabase calls) does not count as CPU time.
- **Workers Paid (about $5 a month):** 30 seconds of CPU by default, 10,000 subrequests, a 10 MB Worker size.
- **Plan:** build and test on Free. Expect to move to Paid before real customers use it. Counting pages in a large PDF, building the backup JSON, and Next.js itself can exceed 10 ms of CPU or the 3 MB size.
- **Subrequests:** every call to Supabase counts as one. The cleanup job must delete files in batches (one call with many paths) and stay well under 50 calls per run. Group backup queries too.
- **Cron:** Cron Triggers run in UTC. India time is UTC+5:30, so 2:00 AM in India is 20:30 UTC the day before. The trigger runs a `scheduled` handler in a small custom worker entry that does the cleanup, or calls `/api/cron/cleanup` with `CRON_SECRET`. Check the OpenNext Cloudflare docs for how to add it.
- **Next.js:** Node runtime only. Do not set `runtime = "edge"`. Keep dependencies small and check the Worker size after every build.
- **Polling uses requests.** The pause-when-hidden and stop-when-collected rules in Live updates keep this far below 100,000 a day.
- **Secrets:** set them in Cloudflare (dashboard or `wrangler secret`), never in the repo. Local development still uses `.env.local`.
- **Auth URLs:** add the Cloudflare domain (workers.dev or the custom domain) to the allowed URLs in Supabase Auth.
