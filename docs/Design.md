# Design

## Direction
The site behaves like a print machine that is switched on. Files feed in, ink lands, slips print out, payments get stamped. The look comes from the shop: a photocopy and Risograph print room with the bold hand-painted lettering of Gujarati shop signboards.

White sheets sit on a grey desk. Everything has a black toner outline. Three flat ink colors do the work. Nothing is glossy, soft, or glowing.

Two moods:
- **Customer side:** lively. Things move because the customer did something, and a few signature moments make it memorable.
- **Owner side:** fast and calm. The owner uses it all day, so only small, useful motion.

The memorable things are the registration snap, the printing slip, and the stamps. Everything else stays quiet and disciplined.

## What to avoid
These are common signs of a generated design. Do not use them.
- Cream background with a serif headline and a terracotta accent.
- Near-black background with one neon accent.
- Content cut into identical rounded cards with the same soft grey shadow.
- Gradients, glass blur, glowing buttons, purple or indigo.
- Small all-caps labels above headings.
- One word in a headline set in a different color or italic.
- Numbered markers on things that are not a sequence.
- Arrows on button text, middle dots between words, emoji used as icons.
- Monospace type for small data labels.
- Scroll-triggered fade-and-slide on sections, parallax, hover wobble on everything, idle bouncing, confetti, decorative spinners.
- The look of the old home page draft: Inter, blue and yellow rounded boxes, a blurred sticky header, numbered tags like "01 • Xerox", arrows on links, check marks and phone emoji, and a grid of identical cards. Keep its words and structure, not its look.

## Palette
| Name | Hex | Use |
|---|---|---|
| Desk | #E9EAEC | Page background. Flat. |
| Sheet | #FFFFFF | Panels, forms, tables, bills. |
| Toner | #000000 | Text, outlines, icons. |
| Muted | #55575C | Helper text, secondary info. |
| Riso Blue | #0078BF | Actions, links, focus ring. White text on it is fine. |
| Riso Pink | #FF48B0 | Stamps, unpaid, things that need attention. |
| Riso Yellow | #FFE800 | Waiting states, the shop name strip, highlights. |
| Riso Green | #00A95C | Ready and paid. |
| Error | #C0112B | Error text on white. |

Rules:
- Pink, yellow, and green are fills with black text on top. Never text color on white.
- Blue is the only action color. One primary button per screen.
- Status colors are fixed: pending is yellow, in progress is blue, ready is green, collected is black, unpaid is pink, paid is green, and no payment needed is plain white.
- Black is true black. Do not tint it.

## Type
Two families, clearly different. Both load through `next/font/google`.

**Hind Vadodara** does almost everything: body, labels, buttons, tables, forms, bills. Covers Gujarati and Latin. Weights 400, 500, 700.

**Shrikhand** is display only, the signboard voice:
- the shop name
- page titles on the customer side
- the order token
- the price total on the slip

Never use Shrikhand in tables, small text, or below 24px. Check that Gujarati letters render in it. If not, use Hind Vadodara 700 for Gujarati headings.

Scale in px: 14, 16, 18, 24, 32, 44. Body is 16.
Line height: 1.5 for English, 1.7 for Gujarati.
Line length: 65 characters at most.
Sentence case everywhere. Tabular figures for numbers where the font allows.

## Shape and depth
Each kind of thing has its own shape, on purpose.
- **Sheets** (panels, tables, bills): square corners, 2px black outline, no shadow.
- **Buttons and inputs:** 6px radius, 2px black outline, 48px tall.
- **Filter chips:** fully round.
- **Stamps:** 4px radius, 3px outline, tilted 4 to 8 degrees.
- **Hard shadow** (`4px 4px 0 #000`) on exactly two things: the primary button and the order slip.
- **Misregistration offset:** charts only. A pink layer sits 3px behind each blue bar, like a badly aligned print.
- No soft shadows. No gradients.
- Optional: very faint paper grain, 3 to 4 percent, on the desk only.

## Components

**Shop name strip.** Full-width yellow band, black outline below, shop name in Shrikhand, left aligned. On the right: the language switch (ગુ and EN) and a Call button.

**Home page.** The first screen is the signboard: the shop name strip, the tagline in Hind Vadodara, and a big Call button. Right under it come the three service groups. No hero image and no marketing paragraph.

**Service group rows.** The three groups are big rows on a white sheet, separated by thick black rules, not a grid of identical cards. Each row has the group name in Shrikhand, one line of description, its services as plain text links, and a small drawn mark on the right made from simple shapes (a sheet with a folded corner for Xerox, a card with a ribbon line for wedding cards, a banner on two poles for printing). The first row is taller than the others. Tapping a row opens its page.

**Other works and promises.** A short list written like a painted rate board: bill books, letterpads, stickers, and all other printing. The three promises sit on one line as plain bold words (best quality, fast service, reasonable rates). No check marks, no pills.

**About and contact.** One sheet. Proprietor, place, and phone on the left, the contact form on the right (stacked on phones).

**Size cards.** For wedding and Shraddhanjali cards. Each size is a row with the owner's reference photo on the left, the size name, and the price line, for example "Rs 4 per card" or "from Rs 10 per card". On desktop they sit side by side. The selected one gets a 4px Riso Blue outline and a small blue block in the corner. If no photo is uploaded yet, show a drawn placeholder sheet. The customer cannot edit sizes.

**Photo sheet preview.** For the passport photo page. A drawn sheet shows the customer's own photo repeated in boxes, one box per photo, from their device only until they submit. Quantity moves in steps with "-4" and "+4" buttons, never below the base. Under the sheet: "8 photos Rs 50, each extra 4 photos Rs 30".

**Request popup.** Shown after a request is sent. A slip (white, hard shadow, perforated edge) with a "Sent" stamp, the reference number in Shrikhand, and the text "Your details were sent. Please contact the owner to complete your order." Two buttons: Call (primary blue) and WhatsApp. For "from" prices it adds "The final price will be confirmed by the owner."

**Upload tray.** A big sheet with a dashed black border and crop marks at the four corners, like printer registration marks. Before upload: "Tap to choose a file" and the limits. After upload: a drawn sheet with the page count written on it, and the file name beside it.

**Live sheet stack.** A drawn sheet next to the form that shows the options as they are chosen:
- Color shows a strip of Blue, Pink, and Yellow along the bottom. Black and white shows one black strip.
- One side is a plain sheet. Both sides adds faint lines along the back edge.
- Copies show as stacked sheets, each offset 3px, up to 5 sheets, then "+N".
- A3 draws the sheet larger than A4.

**Option toggles.** Big paired buttons: Size, Color or Black and white, One side or Both sides. Selected means filled Riso Blue with white text. Unselected is white with a black outline. They feel physical: pressing moves them 2px into their shadow.

**Price slip.** Sticky at the bottom on phones, sticky in the right column on desktop. A narrow receipt strip with a dotted line between each label and amount. The total is in Shrikhand. The Place order button sits under it.

**Order slip.** A printed ticket: white, hard shadow, perforated bottom edge made with a CSS mask. The token is big, in Shrikhand. Small text: shop name, date, amount. A stamp sits across a corner. This is what the customer shows at the counter.

**Status tracker.** A real sequence, so steps are numbered. Four square blocks in a row: pending, in progress, ready, collected. Done blocks fill with their status color. The current one has a thick black outline. The label sits under each block.

**Stamps.** Rubber stamp look, tilted, thick outline, sentence case: "Paid" (green), "Verify" (yellow), "Unpaid" (pink), "Cash" (white). They appear on order rows, bill rows, and the order slip.

**Rate board.** On the Xerox page only, a sheet that opens from a "Rates" button. Four big numbers in a 2 by 2 grid, like a painted shop board: color one side, color both sides, black and white one side, black and white both sides.

**Owner ledger.** White sheets, 1px black row lines, sticky table header, no zebra stripes. Status is a 10px solid square plus text, not a pill. Money is right aligned.

**Service builder (owner).** Quiet and plain, in the same ledger style. One long sheet with sections: Basics, Pricing, Size options (rows with a photo upload), Detail fields (rows with up and down buttons, not drag), Payment and files. A live preview of the customer page sits beside it on desktop and under it on phones, in a bordered frame. One "Save service" button. Unsaved changes show a yellow bar at the top. No wizard, no animation.

**Bill print.** Black on white only. No color, shadow, or outlines except table lines. Shop name, bill number, items, discount, total, paid, balance. A5 and A4.

## Layout
Left aligned text. Center only for the order token and the rate board numbers.

Home page on a phone:
```
+--------------------------------+
| Shop name       [GU|EN]  [Call]|
| tagline                        |
+================================+
| Xerox and passport photo       |
| Xerox, Passport photo   [mark] |
|                                |
+--------------------------------+
| Wedding and Shraddhanjali cards|
| Kankotri, Shraddhanjali [mark] |
+--------------------------------+
| Banner, visiting card, pamphlet|
| Banner, Visiting card.. [mark] |
+--------------------------------+
| Other works (rate board list)  |
| About, contact                 |
+--------------------------------+
```

Wedding invitation page on a phone:
```
+--------------------------------+
| Wedding invitation             |
| Choose a size                  |
| +------+ Book post             |
| | photo| Rs 4 per card         |
| +------+                       |
| +------+ Vastu card            |
| | photo| Rs 5 per card         |
| +------+                       |
| +------+ Cover kankotri        |
| | photo| from Rs 10 per card   |
| +------+                       |
| Your draft details [upload]    |
| Name, Phone, Number of cards   |
+--------------------------------+
| 100 cards x Rs 4 ........ 400  |
| [ Send details ]               |
+--------------------------------+
```

Xerox page on a phone:
```
+--------------------------------+
| Shop name      [GU|EN]  [Call] |
+--------------------------------+
| +----------------------------+ |
| |  [sheet]  Tap to choose    | |
| |  PDF, JPG, PNG, up to 20MB | |
| +----------------------------+ |
| Size     [A4]    [A3]          |
| Print    [Color] [Black/white] |
| Sides    [One]   [Both]        |
| Copies   [-]  2  [+]  [stack]  |
| Name                           |
| Phone                          |
| Pay      [UPI]   [Cash]        |
+--------------------------------+
| 5 pages, 2 copies ........ 16  |
| Total               Rs 16      |
| [ Place order ]                |
+--------------------------------+
```

Xerox page on desktop, two columns:
```
+--------------------------------------------------------+
| Shop name (Shrikhand, yellow strip)   [GU|EN]  [Call]  |
+-----------------------------+--------------------------+
| Upload tray                 |  [ live sheet stack ]    |
| Size, Print, Sides, Copies  |                          |
| Name, Phone, Pay            |  +--------------------+  |
|                             |  | price slip, sticky |  |
|                             |  | [ Place order ]    |  |
+-----------------------------+--+--------------------+--+
```

Owner screen on desktop:
```
+----------+---------------------------------------------+
| Shop     | Waiting 6     Today Rs 1,240    Last backup   |
|          +----------------------+----------------------+
| Orders   | Online payments      | Cash                 |
| Billing  | row  row  row        | row  row  row        |
| Sales    |                      |                      |
| Prices   |                      |                      |
+----------+----------------------+----------------------+
```
On a phone, the left column becomes a top bar, and Online and Cash become two tabs.

## Motion

### Principles
Everything in this shop is physical: paper feeds, ink lands, slips print, stamps thunk. Motion copies those things. It always answers something the person did, or tells them something changed. Nothing moves just to look busy.

### Tokens
```
--t-fast: 120ms      presses, toggles, status squares
--t-base: 220ms      sheets opening, fills
--t-print: 900ms     the slip printing
--ease-out: cubic-bezier(.2, .7, .2, 1)
--ease-thunk: cubic-bezier(.3, 1.5, .5, 1)     small overshoot, for stamps landing
printer line feed: steps(8, end)
```

### Customer side: the eleven moments
1. **Registration snap.** First visit of a session only, about 700ms. The shop name is printed three times, in Blue, Pink, and Yellow, offset 8 to 10px apart with multiply blending. The layers slide into register, then the black name settles on the yellow strip. Never delays the form. Skipped on later loads. The layers are hidden from screen readers.
2. **Paper feed.** When a file is chosen, the drawn sheet drops into the tray in two steps (fall, small settle). The page count rolls up from 0 like an odometer in 500ms.
3. **Live sheet stack.** Changing an option swaps the stack in 120ms. Copies add or remove sheets one at a time.
4. **Tactile toggles.** Press moves the button 2px into its shadow in 120ms. Selecting locks it in blue. Size cards do the same: the card presses down 2px and the blue outline snaps on.
5. **Price slip.** Line items print in one at a time with the printer line feed, about 150ms each. The total rolls like an odometer when it changes, with a brief yellow highlight behind it.
6. **Slip printer.** On Place order, a black slot appears at the top. The slip slides out of it over 900ms with the line feed easing. The token digits scramble for 500ms, then lock. Then the stamp lands with the thunk easing and the slip shakes for 40ms. On Android phones, a 20ms vibration goes with the stamp.
7. **Live status.** The status page checks for changes every 10 seconds while the tab is visible. When the owner changes the status, the next tracker block fills with ink from left to right in 300ms and the browser tab title changes, for example "Ready: K7P2QX". Ready also adds a green stamp and a short vibration.
8. **Drag to upload.** On desktop, while a file is dragged over the tray, the crop marks move 6px inward and the dashed border marches. This is the only looping animation, and it stops when the drag ends.
9. **Rate board.** Opens as a bottom sheet. The four prices count up from 0 in 400ms, once per open.
10. **Photo sheet.** On the passport photo page the uploaded photo fills the sheet. Each +4 adds four boxes that pop in one at a time, 60ms apart, scaling from 0.8 to 1. The count rolls like an odometer.
11. **Request sent.** After a request is sent, the popup slip prints out of the slot like the order slip, then the "Sent" stamp lands. The reference number simply appears, with no scramble.

### Owner side: fast and calm
1. **New order.** The row drops in at the top with a yellow highlight that fades over 2 seconds. A short chime plays, made with the Web Audio API (two quick tones, no sound file). A mute switch is remembered in the browser. The tab title shows the waiting count, for example "(3) Orders".
2. **Counters.** Waiting and Today's earnings roll to the new number in 300ms.
3. **Mark paid.** The stamp lands on the row with the thunk easing.
4. **Status change.** The status square fills in 120ms.
5. **Charts.** Bars grow from the baseline in 300ms, once, on load.
6. Everything else is instant. No intro, no slip, no paper feed.

### Rules for all motion
- Animate only `transform` and `opacity`. Never width, height, top, left, or shadow size.
- Motion code is small vanilla JavaScript in `lib/motion.js` (odometer, scramble, polling, vibration, chime). Under 5 KB gzipped. No animation library.
- At most 3 things moving at once.
- No scroll-triggered reveals, parallax, hover wobble, idle bouncing, confetti, or decorative spinners.
- The person is never made to wait for an animation. Buttons work while things move.
- Respect `prefers-reduced-motion`, and give the owner a "Reduce animation" switch. In that mode: the slip simply appears, numbers change without rolling, and nothing slides. Stamps and fills still show, but without movement.
- Polling stays light: pause when the tab is hidden, stop when the order is collected, slow to every 30 seconds after 5 minutes with no change.
- It must stay smooth on a mid-range Android phone with 4x CPU slowdown in browser dev tools. If it is not smooth, remove the animation. Never lower the frame rate.

## Voice and copy
Short, plain, specific. Sentence case. Same name for an action all the way through.
- Buttons: "Place order" (paid services), "Send details" (requests), "Mark paid", "Save service", "Add payment", "Download backup".
- After "Mark paid", the message says "Marked paid".
- Errors say what happened and what to do: "This PDF has a password. Remove it and upload again."
- Empty states invite action: "No orders yet. New orders appear here as customers place them."
- No exclamation marks, no "Welcome to", no emoji.
- The customer site opens in Gujarati with a GU and EN switch. Every label exists in both. Text the owner types has Gujarati required and English optional. If English is missing, show Gujarati.

## Accessibility and quality floor
- Touch targets at least 44px.
- Focus ring: 3px Riso Blue with 2px offset, always visible.
- Text contrast at least 4.5 to 1. Pink, yellow, and green fills only carry black text.
- Works at 360px with no sideways scroll, except tables inside their own scroll box.
- Light theme only for now.
- Gujarati text never clipped: allow taller line height and do not fix heights on text.
- Status changes are also announced in text for screen readers, not only through color or motion.

## Self-check before finishing any screen
1. Cover the shop name. Could this be any SaaS dashboard? If yes, something generic slipped in. Find it.
2. More than one hard shadow on the screen, or any soft shadow? Remove them.
3. Identical rounded cards in a grid? Replace them with sheets and rows.
4. Shrikhand in small text or a table? Switch to Hind Vadodara.
5. An all-caps label, an arrow on a button, or an emoji? Remove it.
6. Pink, yellow, or green used as text color? Make them fills.
7. Is it clean at 360px?
8. Is every animation on the list in the Motion section? If not, cut it.
9. Does anything animate width, height, or position properties? Change it to transform.
10. Is it smooth with 4x CPU slowdown? Is reduced motion respected?
11. Home page and service rows: do they look like a grid of identical cards, or carry anything from the old home page draft (Inter, numbered tags, arrows, emoji, blurred header)? Remove it.
12. Is every label available in Gujarati, and does Gujarati text fit without clipping?
