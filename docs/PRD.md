# PRD: Chamunda Computer, Services, Orders and Billing

## Summary
One website for Chamunda Computer (ચામુંડા કોમ્પ્યુટર), a print shop in Rachharda, Gujarat. It has three parts:
1. **Customer site.** A home page with the shop's services. The customer opens a service page, fills in its details, and either places a paid order (Xerox, passport photos) or sends a request to the owner (cards, banners, and so on).
2. **Owner admin.** One login. The owner manages orders and requests, adds and edits services and their detail fields, makes counter bills, and sees all sales.
3. **Counter billing,** ported from the owner's existing billing desk file.

Reference files:
- `/docs/reference/home-page.html`: the current home page draft. Use its **content and structure only**. Do not copy its look (see Design.md). Its contact form sends nothing anywhere, so the real one must save to the database.
- `/docs/reference/Print_Shop_Billing_Desk.html`: reference for billing.

## Users
- **Customer:** orders from a phone, often a Gujarati speaker. No account.
- **Owner:** Sanjaybhai Nokam. Uses a phone or the shop PC. Works in Gujarati or English.

## How it should feel
The site behaves like a print machine that is switched on: files feed in, slips print out, payments get stamped. Customer screens are lively. Owner screens are fast and calm. Details are in Design.md.

## Shop details (starting settings, editable by the owner)
| Item | Value |
|---|---|
| Name | ચામુંડા કોમ્પ્યુટર (Chamunda Computer) |
| Tagline | પ્રિન્ટમાં ગુણવત્તા... સેવામાં શ્રેષ્ઠતા... |
| Proprietor | સંજયભાઈ નોકમ (Sanjaybhai Nokam) |
| Location | રાછરડા (Rachharda), Gujarat |
| Phone and WhatsApp | 9998481954 |
| UPI ID | set by the owner |
| Other works | બિલ બુક (bill books and receipt pads), લેટરપેડ (letterpads), સ્ટીકર પ્રિન્ટીંગ (stickers and labels), and all other printing |
| Promises | ઉત્તમ ગુણવત્તા (best quality), ઝડપી સેવા (fast service), યોગ્ય ભાવ (reasonable rates) |

## Customer site

### Home page
Built from the content in `home-page.html`:
- Shop name, tagline, and a tap-to-call button.
- Three service groups. Tapping one opens its own page (not a popup).
- Other works and the three promises.
- About: proprietor, location, phone.
- Contact form (name, mobile, what work). It saves to the owner's inbox and shows a confirmation.

### Service groups and services (starting catalog)
| Group | Service | Type | Online payment |
|---|---|---|---|
| Xerox and passport size photo | Xerox | Print by page | UPI or cash |
| Xerox and passport size photo | Passport photo | Photo pack | UPI or cash |
| Wedding and Shraddhanjali cards | Wedding invitation (લગ્ન કંકોત્રી) | Cards by size | None, request only |
| Wedding and Shraddhanjali cards | Shraddhanjali card (શ્રદ્ધાંજલિ કાર્ડ) | Cards by size | None, request only |
| Banner, visiting card, pamphlet | Banner | Simple request | None, request only |
| Banner, visiting card, pamphlet | Visiting card | Simple request | None, request only |
| Banner, visiting card, pamphlet | Pamphlet | Simple request | None, request only |

The owner can add, edit, hide, and reorder groups and services.

### What each service page does

**Xerox (print by page).** Same as before: upload a PDF or image (JPG, PNG, max 20 MB), page count read automatically, choose paper size, color or black and white, one or both sides, copies. Live price. Name, phone, UPI or cash. A rate board and a live sheet preview. Lamination and scanning are not ordered online. They stay a counter job.

**Passport photo (photo pack).**
- The customer uploads one photo.
- 8 photos cost Rs 50. More photos can only be added in steps of 4, and each step adds Rs 30. So 8 is 50, 12 is 80, 16 is 110, and so on, up to the owner's maximum (default 40).
- A live sheet preview shows the customer's own photo repeated in the chosen number of boxes.
- Name, phone, UPI or cash.

**Wedding invitation (cards by size).**
- Three fixed sizes that the customer cannot change: Book post, Vastu card, Cover kankotri.
- Price per card: Book post Rs 4, Vastu card Rs 5, Cover kankotri from Rs 10 ("10+"). For "from" prices the page says the final price is confirmed by the owner.
- Each size shows a reference photo of that kankotri, uploaded by the owner.
- The customer uploads photos of their draft details (up to 5 files, image or PDF), enters name, phone, and number of cards, and sees the price for the chosen size and quantity.
- No online payment. It goes to the owner as a request.

**Shraddhanjali card (cards by size).**
- Two fixed sizes: Normal paper at Rs 1 per card, Thin paper at Rs 2 per card.
- Same fields as the wedding invitation.
- No online payment. Request only.

**Banner, Visiting card, Pamphlet (simple request).**
- Name, mobile number, upload a photo or design (up to 3 files), and an optional note.
- No price shown. Request only.

### After the customer submits
- **Paid services (Xerox, passport photo):** the order slip with a token and the stamp. UPI customers pay with a QR, enter the UTR, and upload a screenshot. A status page follows the order.
- **Request services:** a popup says the details were sent successfully, shows a reference number, and tells the customer to contact the owner to complete the order, with a Call and a WhatsApp button for 9998481954. For "from" prices it also says the final price will be confirmed.

## Owner admin

### Orders and requests (one queue)
1. Login. Sign-ups are disabled.
2. Live queue of every order and request, with the number waiting. New ones appear by themselves with a highlight and an optional chime. The tab title shows the waiting count.
3. Filter by service, payment (online and cash side by side), and status.
4. For paid services: see the UTR and screenshot, then press "Mark paid".
5. For requests: see every answer, download the customer's files, call or WhatsApp the customer with one tap.
6. Status: pending, in progress, ready, collected.
7. "Create bill from this order" copies the customer's name and phone into a new bill (Phase 9).
8. Contact form messages appear here too.

### Service builder
The owner adds and edits services without a developer. Rules:
- Group and service names, descriptions: Gujarati required, English optional.
- Reference photos for a service and for each size option.
- **Pricing mode:** one of four (below). No formulas or code. The owner fills in numbers.
- **Payment:** online (UPI or cash) or none (request only).
- **Detail fields:** up to 12 per service. Types: short text, long text, number, choice list, file upload (image, PDF, or both, 1 to 5 files). Each is required or optional. Name and phone are always asked.
- **File keep time:** how many hours the customer's files stay (see retention).
- Show or hide a service. Reorder.
- Changing a service never changes old orders. Each order saves what the customer saw: names, option, price.

### Shop settings
Shop name, tagline, proprietor, address, phone, UPI ID, other works list.

### Counter billing
Ported from the billing desk file.
1. New bill: customer, phone, due date, notes, several items, discount.
2. Items use units: per piece, per 100, per book, per sqft. Product list and default rates are editable.
3. Payments: advance now, more later, by cash, UPI, or bank. Balance is calculated.
4. Job status: received, designing, printing, ready, delivered.
5. Printable bill (A5 and A4) with the shop details.
6. Bills list with search and filters.
7. Gujarati and English.

### Sales and backup
1. Sales page: paid online orders plus bill payments, by day and month.
2. Dashboard cards: waiting, today's earnings, last backup date.
3. "Download backup" button: one JSON of all tables except files, plus a sales CSV.
4. Automatic weekly backup to the owner's own Google Drive (Phase 10).

## Pricing modes
Each service uses exactly one. Prices live in the database and are edited in the service builder.

**1. Print by page** (Xerox). Config: color and B/W prices for one side and both sides, and a list of paper sizes with multipliers.
```
pairs = floor(pages / 2)
leftover = pages % 2
double: cost = pairs * double_rate + leftover * single_rate
single: cost = pages * single_rate
total = cost * copies * paper_multiplier
```
Starting rates: color 10 one side and 15 both sides, black and white 2 and 3. A4 and A3 multiplier 1 until the owner sets real A3 prices.
- 5 pages, B/W, both sides, 2 copies: (2*3 + 1*2) * 2 = 16
- 10 pages, color, both sides, 1 copy: 5 * 15 = 75
- 3 pages, color, one side, 3 copies: 3 * 10 * 3 = 90

**2. Photo pack** (Passport photo). Config: base quantity, base price, step quantity, step price, max quantity.
```
extra_steps = (qty - base_qty) / step_qty      (must be a whole number, qty >= base_qty)
total = base_price + extra_steps * step_price
```
Starting config: base 8, price 50, step 4, step price 30, max 40.
- 8 photos: 50
- 12 photos: 80
- 20 photos: 140
- 10 photos: rejected (not a valid step)

**3. Price per option** (Cards by size). Each option has a unit price and an optional "from" flag. Config: minimum and maximum quantity.
```
total = qty * unit_price
if the option is "from": the total is shown as an estimate, "from Rs X"
```
Starting options: Book post 4, Vastu card 5, Cover kankotri from 10. Shraddhanjali: Normal paper 1, Thin paper 2.
- 100 Book post cards: 400
- 50 Vastu cards: 250
- 100 Cover kankotri: from 1,000 (estimate)
- 200 Shraddhanjali, normal paper: 200
- 50 Shraddhanjali, thin paper: 100

**4. No price** (Banner, Visiting card, Pamphlet, Contact). Nothing is calculated. The request goes to the owner.

## Data retention
**Deleted automatically**
- Customer files and payment screenshots.
- When: each service has a keep time in hours. Starting values: Xerox 24, Passport photo 24, cards and simple requests 168 (7 days). The files are also deleted 24 hours after the owner marks the order collected.
- Uploads that never became an order are deleted after 24 hours.
- Why not 24 hours for everything: a kankotri or banner takes days of design work, and the owner needs the customer's files for that time.

**Kept permanently in the database**
- Orders and requests with every answer, bills, bill items, bill payments, services, options, fields, settings, sales history.
- The owner's own reference photos (public catalog images) are kept.

Rules:
- Deleting a file never deletes the order. The file record is marked deleted.
- After its keep time the server refuses to give out a file, even if the cleanup job has not run yet.
- If a file is gone and the order is not finished, the owner sees: "File expired. Ask the customer to upload it again."
- Sales and earnings come from kept records, never from files.
- Customer name and phone are kept with orders and bills. Only the owner can read them.

## Languages
- Customer site and owner side: Gujarati and English, with a switch (ગુ and EN). Customer site opens in Gujarati.
- Every built-in label exists in both languages in a messages file.
- Text the owner types (service names, field labels, options): Gujarati required, English optional. If English is missing, Gujarati shows.
- Review the Gujarati built-in text with the owner. Machine-made Gujarati can sound unnatural.

## Spam and abuse protection
The customer forms are public and accept files.
- Per-IP limits on upload links and on submissions (starting at 20 upload links and 10 submissions per hour).
- A hidden honeypot field on every form.
- File type and size checked on the server. Max 20 MB per file, max 5 files per field.
- If spam still appears, add a free captcha (Cloudflare Turnstile).

## Out of scope
Word file conversion, auto-printing, customer accounts, a payment gateway, multiple shops, SMS, WhatsApp, or browser push notifications, GST invoicing, owner-written formulas in the service builder, lamination or scanning orders online.

## Success criteria
A real shop runs a full week of orders, requests, and counter bills in this system, and the owner does not go back to WhatsApp files or paper for any of it.

## Open questions for the owner
- Cover kankotri "10+": is it always "from 10" with a final price after he sees the design?
- Is there a minimum number of cards for wedding and Shraddhanjali cards?
- Does the Shraddhanjali card need the same fields as the wedding invitation?
- Passport photo: one photo file only, or several different photos in one order?
- Should wedding, Shraddhanjali, banner, and similar jobs ever take an advance online?
- A3 and other paper size prices for Xerox.
- Who checks UPI payments at the counter, and from which app?
- How long does he need customers' design files? (This sets the keep times.)
