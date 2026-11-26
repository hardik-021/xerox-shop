# Rules for the AI

Read this file, Architecture.md, Phases.md, and Design.md at the start of every session. Read Memory.md too if it exists.

## Workflow
1. Work on one phase at a time. Never start the next phase until I say so.
2. Before coding, list the files you will create or change, and wait for my OK.
3. After coding, tell me how to test it and what "done" looks like.
4. If something is unclear, ask. Do not guess.
5. Do not refactor or rename anything outside the current phase.
6. Do not mark a phase finished until it has been tested.

## Tech rules
- JavaScript only. No TypeScript.
- Next.js App Router only.
- Hosting is Cloudflare Workers through the OpenNext adapter. Node runtime only, never the edge runtime. Keep dependencies small and report the Worker size after builds. Every Supabase call counts toward the subrequest limit, so batch work.
- Allowed libraries: `next`, `react`, `tailwindcss`, `@supabase/supabase-js`, `pdf-lib`, `qrcode`. Phase 10 adds no library: call the Drive REST API with `fetch`.
- Fonts only through `next/font/google`.
- Animation uses CSS, the Web Animations API, and the Web Audio API. No animation library.
- Icons are small inline SVG files. No icon library.
- No UI component kits (no shadcn, no Material, no Chakra).
- Any other library needs my approval first, with the reason.
- Secrets live in environment variables. `.env.local` stays out of Git.

## Security rules
- Never trust the browser. Calculate prices on the server.
- Customer code can never set an order to paid.
- Every owner page and API route checks the session and the owners table.
- Row Level Security on every table, no public policies.
- Validate file type (PDF, JPG, PNG) and size (20 MB) on the server.
- Storage is private. Signed URLs only, short expiry.
- UTR is unique. Reject duplicates with a clear message.
- Never log file contents, phone numbers, or UTRs.
- Never put the secret key, Google keys, or tokens in browser code.
- Check every submission against its service definition on the server: required fields, text lengths, file types and counts, quantity rules. Rebuild the price from the service. Ignore any price the browser sends.
- Rate limit upload links, order submissions, and the contact form. Every public form has a honeypot field.
- Render owner-entered text as plain text only, never as HTML.

## Data rules
- Money columns are `numeric(12,2)`. Never float.
- Bill numbers come from a database sequence.
- Bill items save their own name and rate.
- Prices, product rates, and shop details come from the database. Never hardcode them.
- Orders, bills, and payments are never deleted by any job. Only files and screenshots expire.
- Deleting a file clears the path and saves `file_deleted_at`. The order stays.
- No sample or fake data in the real app.
- Services, groups, options, fields, prices, keep times, and shop details live in the database. Never hardcode a service in a component. Code has one renderer per pricing mode.
- Every label exists in Gujarati and English. For text the owner types, Gujarati is required and English is optional.
- Each file's keep time comes from its service. Never use one fixed number for all files.

## Code rules
- Small functions with clear names.
- All price logic lives in `lib/pricing.js`. All bill logic lives in `lib/billing.js`. Nothing else calculates money.
- Both have tests using the cases in PRD.md. `lib/pricing.js` covers all four pricing modes.
- Every API route has try/catch and returns JSON with a proper status code.
- Show short, plain error messages. Never show stack traces or database errors.
- All user-facing text goes through `lib/i18n.js`. No text hardcoded in components.
- Comments only where the reason is not obvious.

## Design rules
Follow Design.md exactly. The goal is a look that belongs to a print shop and does not read as AI generated.
- No gradients, glass blur, soft grey drop shadows, or purple and indigo.
- No cream background with a serif and a terracotta accent.
- No grid of identical rounded cards.
- No all-caps eyebrow labels above headings.
- No arrows added to button text. No emoji.
- Motion follows the Motion section of Design.md. Use only the moments listed there. No scroll-triggered reveals, parallax, confetti, idle bouncing, or decorative spinners.
- Do not number things unless they are a real sequence.
- Before finishing any screen, check it against the self-check list at the end of Design.md.
- `/docs/reference/home-page.html` is a content and structure reference only. Do not copy its look: Inter, blue and yellow rounded boxes, blurred header, numbered tags, arrows, emoji, check marks, or the card grid.
- Mobile first. Check 360px wide before desktop.

## Motion and performance rules
- Build the feature plain first and make it work. Motion is added in its own pass, never mixed into the first build of a feature.
- Animate only `transform` and `opacity`.
- All motion helpers live in `lib/motion.js`, under 5 KB gzipped.
- Respect `prefers-reduced-motion` and the owner's "Reduce animation" switch.
- Polling must pause when the tab is hidden and stop when the order is collected.
- Test with 4x CPU slowdown in browser dev tools. If it is not smooth, remove the animation.
- Animations never block the person. Buttons work while things move.

## Do not
- Do not build Word conversion, auto-printing, customer accounts, or a payment gateway.
- Do not let the owner enter formulas or code in the service builder. Only the four pricing modes with plain numbers.
- Do not change prices or the pricing formula without asking.
- Do not delete or rewrite working code to "improve" it.
- Do not add features that are not in the current phase.

## Memory
After each finished phase, update Memory.md: status, what is done, changes from the docs, files changed, known bugs, next step. Under 60 lines. No secrets.
