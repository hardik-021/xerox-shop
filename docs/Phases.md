# Phases

Build one phase at a time. Each phase must work and be tested before the next one starts. Build each feature plain first. Motion has its own pass.

## Phase 0 (optional): Owner demo
A clickable demo with fake data, in a separate `demo` folder, to show the owner before the real build. It uses the real design and motion from Design.md, the real home page content, and the real pricing rules. It never touches the main project. Delete it after the owner has seen it.
- Home page, group pages, and the service pages: Xerox, passport photo, wedding invitation, Shraddhanjali card, banner.
- Paid orders show the slip. Requests show the "details sent" popup.
- Owner screen: login, queue of fake orders and requests, Online and Cash side by side, Mark paid.
- **Done when:** the owner can tap through a Xerox order, a passport photo order, and a kankotri request on a phone, and see each appear in the owner screen.

## Phase 1: Setup, design base, owner login
- Create the Next.js project with Tailwind.
- Load fonts. Define the design tokens from Design.md as CSS variables: colors, type scale, radii, shadows, motion durations and easings.
- Reduced-motion support: the system setting plus a data attribute the owner can switch on. No animations yet.
- Language switch (ગુ and EN) and the messages files. Gujarati is the default on the customer side.
- Base layouts: customer shell and owner shell (left column on desktop, top bar on phone).
- Connect Supabase. Tables: settings, owners. Row Level Security everywhere.
- Owner login and logout. Protect `/owner` and every owner API.
- `.env.local.example` with empty values.
- **Done when:** the owner can log in and out, `/owner` is blocked without a session, a user not in the owners table is refused, the language switch works, and both shells look right at 360px and on desktop.

## Phase 2: Catalog tables, seed data, pricing
- Tables: service_categories, services, service_fields, service_options. Storage bucket `catalog` (public read).
- `lib/service-schema.js` that validates pricing configs for the four modes.
- `lib/pricing.js` for all four modes as pure functions, with tests for every case in PRD.md (Xerox, photo pack, price per option, invalid photo quantity).
- Seed the starting catalog and shop settings from PRD.md.
- **Done when:** all pricing tests pass, and a service with a bad pricing config is rejected.

## Phase 3: Customer pages (view only, no submit)
- Home page built from `/docs/reference/home-page.html`: content and structure only, in the look from Design.md. Shop strip, tagline, call button, three groups, other works, promises, about, contact form layout.
- Group pages and service pages, with one renderer per pricing mode: Xerox form, passport photo page, size cards with reference images, simple request form.
- Live price on every page that has one. Photo sheet preview. Rate board.
- Forms do not submit yet.
- **Done when:** every seeded service opens from the home page in Gujarati and English, size cards show the right prices (Cover kankotri says "from Rs 10"), and the passport photo page steps 8, 12, 16 with prices 50, 80, 110.

## Phase 4: Uploads and submitting
- Signed upload URLs, the `order_files` table, the `orders` table, rate limits and the honeypot.
- Server-side validation with `lib/order-validate.js`: required fields, file rules, quantity rules, price rebuilt on the server.
- Page counting for Xerox: PDFs through `pdf-lib`, images count as 1 page.
- Submitting a paid service with cash: order slip and status page at `/order/[token]`.
- Submitting a request service: the "details sent" popup with reference number, call and WhatsApp buttons.
- Contact form saves to the owner's inbox.
- **Done when:** a 5 page PDF and a 200 page PDF both count correctly with no CPU limit error, a 25 MB file is refused, a tampered price is ignored, a kankotri request shows the popup and saves, and the 11th submission in an hour from one IP is refused.

## Phase 5: UPI payment
- UPI QR from the `upi://pay` link with amount and token.
- UTR input and screenshot upload on the status page.
- Payment status becomes `pending_verification`. Reject duplicate UTRs.
- **Done when:** a UPI order shows "payment pending verification" and a duplicate UTR is refused.

## Phase 5M: Customer motion pass
Only after Phases 3 to 5 work. No new features.
- `lib/motion.js`: odometer, digit scramble, polling helper, vibration helper.
- Build the eleven customer moments from Design.md.
- Status page polling: every 10 seconds while visible, stops when collected, slows after 5 minutes of no change.
- **Done when:** the full flow plays all moments, nothing blocks the form, reduced motion shows instant changes, and it stays smooth on a mid-range phone with 4x CPU slowdown.

## Phase 6: Owner orders dashboard
- One live queue for every order and request. Refreshes every 8 seconds while the tab is visible. New items get a highlight, an optional chime with a mute switch, and the tab title shows the count.
- Filters: service, payment (Online and Cash side by side), status.
- Paid services: UTR and screenshot view, "Mark paid" (sets `paid_at`).
- Requests: every answer shown, files downloadable, call and WhatsApp buttons.
- Status changes. "File expired" message when files are gone.
- Counters roll to new numbers. The stamp lands on Mark paid.
- Today's earnings from paid orders. Contact messages appear in the queue.
- **Done when:** the owner can take a Xerox order from pending to collected, read a kankotri request with its files, and earnings update correctly.

## Phase 7: Owner service builder and shop settings
- Services list with reorder and show or hide.
- Service editor: names, descriptions, pricing mode and its numbers, size options with reference photo upload, detail fields (five types, up to 12), payment mode, file keep hours.
- Validation through `lib/service-schema.js`. A live preview of the customer page while editing.
- Add a new group and a new service end to end.
- Shop settings: name, tagline, proprietor, address, phone, UPI ID, other works.
- Old orders keep their saved names, option, and price.
- **Done when:** the owner adds a "Flex board" service with a custom field and a photo upload, it appears on the customer site, a customer submits it, and it shows in the queue. Changing a price changes the next order only.

## Phase 8: Retention, manual backup, deploy
- Cleanup route and a Cloudflare Cron Trigger, using each service's keep time. Delete files in batches. Download route refuses expired files.
- "Download backup" button (JSON of all tables except files, plus a sales CSV). Writes to `backup_log`. Dashboard shows the last backup date.
- Error messages and empty states checked in both languages.
- Deploy to Cloudflare Workers with the OpenNext adapter. Give me the build and deploy steps, the list of secrets to add in Cloudflare, and the Worker size after the build.
- Add the Cloudflare domain to the allowed URLs in Supabase Auth.
- **Done when:** an expired file is gone from storage and its order is still there, an unattached upload is cleaned after 24 hours, the backup downloads and includes services, and the full flow works on a real phone with mobile data.

## Trial gate
Phases 9 and 10 start only after the owner has used Phases 1 to 8 for one real week.

## Phase 9A: Billing tables and new bill
- Tables: products, bills, bill_items, bill_payments. Bill number sequence.
- `lib/billing.js` with tests (subtotal, discount, paid, balance).
- Products editable in settings, in Gujarati and English.
- New bill form ported from the billing desk file.
- **Done when:** the owner can create a bill with several items and a discount, and the total matches the billing desk's math for the same items.

## Phase 9B: Bills list, payments, status, print
- Bills list with search and filters.
- Add payments (advance and later), balance updates.
- Job status changes: received, designing, printing, ready, delivered.
- Printable bill, A5 and A4.
- "Create bill from this order" on the orders screen, copying name and phone.
- **Done when:** a bill goes from received to delivered with two payments, and the printed page is clean black on white.

## Phase 9C: Combined sales and CSV
- Sales page: paid online orders plus bill payments, by day and month. Unpaid balances shown separately. Charts are hand-drawn SVG with the grow-in and pink offset style from Design.md.
- CSV export for sales and bills.
- **Done when:** a day with two online orders and two bill payments shows the correct combined total.

## Phase 10: Automatic Google Drive backup
- OAuth with the owner's own Google account, `drive.file` scope only. Publish the OAuth app.
- Weekly Cloudflare Cron Trigger uploads the backup JSON to a Drive folder using plain `fetch`, not the `googleapis` package. Result saved in `backup_log`.
- Dashboard turns red if the last good backup is older than 8 days.
- Test a restore into a separate test project once.
- **Done when:** a backup file appears in the owner's Drive without anyone pressing a button, and a failed backup shows the red warning.

## After this (not now)
Word to PDF conversion, auto-print agent, WhatsApp or SMS when an order is ready, a payment gateway, online advance for design jobs.
