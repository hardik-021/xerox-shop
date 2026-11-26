# Antigravity prompts

## Before the first prompt
1. Create an empty project folder and open it in Antigravity.
2. Make `docs/` and put these inside: PRD.md, Architecture.md, Rules.md, Phases.md, Design.md.
3. Make `docs/reference/` and put two files inside: `Print_Shop_Billing_Desk.html` and `home-page.html` (save the home page code you showed me with that name).
4. Run `git init` and make a first commit.
5. If Antigravity has a workspace rules setting, paste the contents of Rules.md there too. Check its current settings.
6. Have your three Supabase values ready (URL, publishable key, secret key). Do not paste them into the chat.

## Prompt 1: Start (Phase 1)
```
Read every file in /docs: PRD.md, Architecture.md, Rules.md, Phases.md, and Design.md. Do not read /docs/reference yet.

Build Phase 1 only: Next.js project with Tailwind, fonts and design tokens from Design.md, the Gujarati and English language switch with messages files, customer and owner shells, Supabase connection, tables (settings, owners), owner login and logout, and route protection.

Extra rules for this phase:
- Enable Row Level Security on every table with no public policies. All data access goes through server code using the secret key.
- Use the new Supabase publishable and secret keys. Not anon or service_role.
- Create .env.local.example with empty values for the variables in Architecture.md. Make sure .env.local is in .gitignore.
- Check that Shrikhand renders Gujarati letters. If it does not, tell me.
- Set up the motion tokens and reduced-motion support from Design.md. Do not build any animations yet.
- The app deploys to Cloudflare Workers with the OpenNext adapter (@opennextjs/cloudflare). Set it up for local development, tell me the exact commands for preview and deploy, keep dependencies small, use the Node runtime only, and never use the edge runtime.

Before writing code, list the files you will create and wait for my OK.
Also give me every manual step I must do in Supabase (SQL to run, owner user, turning off sign-ups, adding the owner to the owners table).
When done, give me test steps.
```

## Prompt 2: Phase 2 (catalog and pricing)
```
Read Rules.md, Architecture.md, Phases.md, and Memory.md. Read PRD.md for the starting catalog and pricing cases.
Build Phase 2 only: catalog tables, the public catalog storage bucket, lib/service-schema.js, lib/pricing.js for all four pricing modes with tests for every case in PRD.md, and the seed data (shop settings, three groups, seven services, size options, fields).
Give me the SQL to run in Supabase and the manual steps for the bucket.
List the files first and wait for my OK.
```

## Prompt 3: Phase 3 (customer pages)
```
Read Rules.md, Architecture.md, Phases.md, Design.md, and Memory.md.
Build Phase 3 only: the home page, group pages, and service pages with one renderer per pricing mode. No submitting yet.
Use /docs/reference/home-page.html for CONTENT and STRUCTURE only. Do not copy its look, colors, fonts, emoji, arrows, numbered tags, all-caps labels, blurred header, or card grid. Use Design.md for everything visual.
All text comes from the messages files and the database, in Gujarati and English.
List the files first and wait for my OK.
```

## Prompt 4: Any phase 4 to 8
Change the number each time.
```
Read Rules.md, Architecture.md, Phases.md, Design.md, and Memory.md.
Build Phase [number] only. Do not touch other phases.
List the files you will create or change and wait for my OK.
When done, tell me how to test it and what "done" looks like.
```

## Prompt 5: Phase 5M (customer motion pass)
Run this only after Phases 3 to 5 work.
```
Read Rules.md, Architecture.md, Phases.md, Design.md, and Memory.md.
Build Phase 5M only: the customer motion pass. No new features.
Implement the eleven customer moments from the Motion section of Design.md, with the exact timings and rules there. Put the helpers in lib/motion.js and keep them under 5 KB gzipped. No animation library.
Animate only transform and opacity. Respect prefers-reduced-motion and the Reduce animation switch.
Status page polling: every 10 seconds while the tab is visible, stop when collected, slow to 30 seconds after 5 minutes with no change.
List the files first and wait for my OK.
When done, tell me how to test each moment, and how to test with 4x CPU slowdown.
```

## Prompt 6: Phase 9A, 9B, 9C (billing)
Change the letter each time. Billing starts only after the owner has used Phases 1 to 8 for a week.
```
Read Rules.md, Architecture.md, Phases.md, Design.md, and Memory.md.
Build Phase [9A, 9B, or 9C] only.
Use /docs/reference/Print_Shop_Billing_Desk.html as the reference for fields, items, units, calculations, and the printable bill. Do not copy its localStorage code or its sample data. Do not copy its look. Use Design.md.
If the reference and the docs disagree, tell me before coding.
List the files first and wait for my OK.
```

## Prompt 7: Phase 10 (Google Drive backup)
```
Read Rules.md, Architecture.md, Phases.md, and Memory.md.
Build Phase 10 only: weekly backup to the owner's Google Drive using OAuth with the owner's own Google account and the drive.file scope. No service account. Use plain fetch against the Drive REST API, not the googleapis package.
Give me every manual step in Google Cloud Console, including publishing the OAuth app so the refresh token does not expire.
The refresh token stays on the server. If the last good backup is older than 8 days, the dashboard shows the red warning.
List the files first and wait for my OK.
```

## After every finished phase
```
Phase [number] is done and tested. Update docs/Memory.md: current status, what is done, changes from the docs, files changed (one line each), known bugs, next step. Under 60 lines. No secrets, only variable names.
```

## Design check (run after Phases 1, 3, 6, and 7)
```
Open the app in the browser at 360px wide and at desktop width. Compare every screen against Design.md, especially the "What to avoid" list and the self-check list at the end.
List every place where it looks generic or breaks the rules. Also list every animation that is not in the Motion section, anything that animates width, height, or position, and anything that is not smooth with 4x CPU slowdown. Fix only those. Do not change behavior.
```

## When something breaks
```
Here is the error: [paste it]
Fix only this. Do not change anything else. Tell me which file and which lines you changed.
```

## Phase 0: owner demo (optional, before Phase 1)
```
Build a clickable demo of this app in a new folder called demo. Do not touch /docs or any other folder.
Read PRD.md, Design.md, and Phases.md. Use /docs/reference/home-page.html for content and structure only. Use the real design and the signature motion from Design.md (registration snap intro, paper feed, price odometer, slip printing with stamp, new order highlight and chime on the owner side) and the real pricing rules from PRD.md.
No Supabase, no backend, no .env. All data is fake and kept in localStorage. Add a small "Demo" badge on every page and a "Reset demo" button in the owner screen.
Customer side, in Gujarati with an English switch: home page, group pages, and these service pages: Xerox (fake upload with a random page count from 1 to 20), passport photo (photo preview sheet, 8 photos 50, steps of 4 adding 30), wedding invitation (three size cards with placeholder reference images, prices 4, 5, from 10, number of cards, draft photo upload), Shraddhanjali card (normal paper 1, thin paper 2), and banner (name, mobile, photo upload).
Paid services (Xerox, passport photo) show UPI QR or cash and the order slip. Request services show a "details sent" popup with a reference number and a call button.
Owner side: any login works, 8 realistic fake orders and requests (Indian names, mixed services, payments, and statuses), Online and Cash side by side, Mark paid, status buttons, today's earnings. Orders placed on the customer side must appear in the owner screen in the same browser.
Do not build the service builder or billing. Tell me how to run it and deploy it to Cloudflare (a static export is enough for the demo), and list the screens to show in a 5 minute walkthrough.
```

## Habits that save you
- Commit to Git after every working phase.
- Build each feature plain first. Add motion in its own pass, not in the same prompt.
- Test animations on your own phone, not just your laptop.
- Run the test steps yourself. Do not trust "it works" from the agent.
- Skim every owner API route and confirm it checks the session.
- Start every new chat with: "Read Rules.md, Architecture.md, Phases.md, Design.md, and Memory.md, then continue with the next phase."
