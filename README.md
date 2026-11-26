# 🖨️ ચામુંડા કોમ્પ્યુટર (Chamunda Computer)

> ** ઝેરોક્ષ અને પ્રિન્ટિંગ શોપ પોર્ટલ — રાછરડા, ગુજરાત**  
> *A high-performance, bilingual Gujarati/English digital printing desk, online ordering system, and counter billing ledger for local print shops.*

---

## 🌟 વિશેષતાઓ (Features)

### 👥 ગ્રાહક સેવાઓ (Customer Portal)
- **દ્વિભાષી ઇન્ટરફેસ (Bilingual UI):** ગુજરાતી (ડિફોલ્ટ) અને English ભાષા વચ્ચે એક ક્લિકમાં સ્વિચ.
- **ઝેરોક્ષ ઓટો પેજ કાઉન્ટિંગ (Smart Xerox Calculator):** ગ્રાહકે અપલોડ કરેલી PDF ફાઇલના પાના સર્વર-સાઇડ આપોઆપ ગણીને સચોટ ભાવ નક્કી કરે છે (Single/Double side, Black & White / Color).
- **ફોટો પેક કેલ્ક્યુલેટર (Passport Photo Pack):** 8, 12, 16, 20 ફોટાના સ્ટેપ મુજબ લાઈવ ફોટોશીટ પ્રિવ્યૂ સાથે ભાવ ગણતરી.
- **વિવિધ પ્રિન્ટિંગ સામાન (Custom Print Catalog):** ચાંદલા કાર્ડ, વાસ્તુ કાર્ડ, શ્રદ્ધાંજલિ કાર્ડ, વિઝિટિંગ કાર્ડ, બિલ બુક, બેનર, પેમ્પલેટ, સ્ટીકર વગેરે.
- **UPI પેમેન્ટ અને ટ્રેકિંગ સ્લિપ (UPI QR & Order Slip):** `upi://pay` ડાયરેક્ટ QR કોડ, UTR નંબર એન્ટ્રી, અને રસીદ પ્રિન્ટિંગ સાથે લાઈવ ઓર્ડર સ્ટેટસ પેજ.
- **ફિઝિકલ પ્રિન્ટ શોપ મોશન (Signature Print Shop Motion):** રજિસ્ટ્રેશન સ્નેપ, પેપર ડ્રોપ, સ્ક્રૅમ્બલ ટેક્સ્ટ અને ઓડોમીટર પ્રાઇસ કાઉન્ટર.

### 💼 ઓનર મેનેજમેન્ટ ડેસ્ક (Owner Dashboard)
- **લાઈવ ઓર્ડર્સ કતાર (Live Order Queue):** ઓનલાઇન UPI અને રોકડ ઓર્ડર્સ અલગ વિભાગમાં લાઈવ અપડેટ (ઓડિયો ચાઇમ અને વાઇબ્રેશન એલર્ટ સાથે).
- **કેટેલોગ અને પ્રાઇસિંગ મેનેજર (Service & Catalog CMS):** નવી કેટેગરી, સર્વિસ, ડાયનેમિક ફિલ્ડ્સ અને ચારેય પ્રાઇસિંગ મોડ કસ્ટમાઇઝ કરવાની સુવિધા.
- **કાઉન્ટર બિલિંગ ડેસ્ક (Counter POS & Invoicing):**
  - દુકાને આવતા ગ્રાહકો માટે ઝડપી બિલિંગ (pc, per 100, book, sqft યુનિટ ગણતરી).
  - ઓટોમેટિક 4-ડિજિટ બિલ સિક્વન્સ નંબર (`#0001`, `#0002`... `#10000`).
  - ડિસ્કાઉન્ટ, એડવાન્સ પેમેન્ટ અને બાકી રકમ (Balance Due) નું ટ્રેકિંગ.
  - A4 અને A5 સાઇઝમાં ક્લીન બ્લેક એન્ડ વ્હાઇટ પ્રિન્ટેબલ બિલ મોડલ.
  - ઓર્ડર પરથી સીધું એક ક્લિકમાં બિલ બનાવવાની સુવિધા.
- **સંયુક્ત વેચાણ રિપોર્ટ & CSV (Combined Sales & Analytics):**
  - ઓનલાઇન ઓર્ડર્સ + કાઉન્ટર બિલનું દૈનિક અને માસિક કમ્બાઇન્ડ સેલ્સ.
  - રિસ્પોન્સિવ હેન્ડ-ડ્રોન SVG બાર ચાર્ટ (3px Risograph પિંક ઑફસેટ શેડો સાથે).
  - એક્સેલ/સ્પ્રેડશીટ માટે RFC 4180 કમ્પ્લાયન્ટ **CSV Export**.
- **સુરક્ષિત ફાઇલ રીટેન્શન (Automatic Retention Cleanup):** ગ્રાહકની ખાનગી ફાઇલો કામ પૂરું થયા પછી આપોઆપ ડિલીટ થઈ જાય છે.

---

## 🛠️ ટેકનોલોજી સ્ટેક (Tech Stack)

| Component | Technology |
|---|---|
| **Framework** | [Next.js 15 (App Router)](https://nextjs.org/) — React 19 (JavaScript Only, No TypeScript) |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) + Custom Risograph Design Tokens |
| **Database & Auth** | [Supabase](https://supabase.com/) (PostgreSQL + Row Level Security + Storage) |
| **Fonts** | `Hind Vadodara` (ગુજરાતી Display & Body), `Shrikhand` (English Slips & Tokens) |
| **PDF Processing** | `pdf-lib` (Node.js server-side fast page counting) |
| **Deployment** | [Cloudflare Workers](https://workers.cloudflare.com/) via OpenNext (`@opennextjs/cloudflare`) |
| **Testing** | Node.js native test runner (`node --test`) — 101 tests |

---

## 🚀 શરૂઆત કરવી (Getting Started)

### ૧. પ્રોજેક્ટ ક્લોન અને ડિપેન્ડન્સી ઇન્સ્ટોલ કરો
```bash
git clone https://github.com/<your-username>/xerox-shop.git
cd xerox-shop
npm install
```

### ૨. એન્વાયરમેન્ટ વેરિયેબલ્સ (`.env.local`) સેટ કરો
પ્રોજેક્ટ રૂટમાં `.env.local` ફાઇલ બનાવી તમારી Supabase કી મૂકો:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-anon-publishable-key
SUPABASE_SECRET_KEY=your-service-role-secret-key

CRON_SECRET=chamunda_cleanup_secret_2026
```

### ૩. ડેટાબેઝ સેટઅપ (Supabase SQL)
Supabase Dashboard ➔ **SQL Editor** માં જઈને નીચેની ફાઇલનો કોડ રન કરો:
- `scripts/phase9a-schema.sql` (બિલિંગ સિક્વન્સ, પ્રોડક્ટ્સ અને બિલિંગ ટેબલ)

Supabase Storage માં બે બકેટ બનાવો:
- `catalog` (Public Read)
- `uploads` (Private)

### ૪. લોકલ ડેવલપમેન્ટ સર્વર ચાલુ કરો
```bash
npm run dev
```
બ્રાઉઝરમાં ખોલો:
- **કસ્ટમર પોર્ટલ:** [http://localhost:3000](http://localhost:3000)
- **ઓનર લોગિન:** [http://localhost:3000/owner/login](http://localhost:3000/owner/login)
- **ઓનર ડેશબોર્ડ:** [http://localhost:3000/owner](http://localhost:3000/owner)
- **બિલિંગ ડેસ્ક:** [http://localhost:3000/owner/billing](http://localhost:3000/owner/billing)
- **વેચાણ એનાલિટિક્સ:** [http://localhost:3000/owner/sales](http://localhost:3000/owner/sales)

---

## 🧪 ટેસ્ટિંગ (Running Tests)

પ્રોજેક્ટમાં ૧૦૧ ઓટોમેટેડ યુનિટ ટેસ્ટ સામેલ છે જે પ્રાઇસિંગ, PDF કાઉન્ટિંગ, ઓર્ડર વેલિડેશન, રેટ લિમિટ અને બિલિંગ આંકડાઓની ચકાસણી કરે છે:

```bash
npm test
```

---

## 🌐 ક્લાઉડફ્લેર પર ડિપ્લોય કરવું (Deploy to Cloudflare Workers)

પ્રોજેક્ટ OpenNext adapter સાથે તૈયાર છે:

```bash
# ૧. Cloudflare માં લોગિન કરો
npx wrangler login

# ૨. બિલ્ડ અને ડિપ્લોય કરો
npm run deploy
```

---

## 📂 પ્રોજેક્ટ માળખું (Project Structure)

```text
xerox-shop/
├── app/
│   ├── (customer)/             # કસ્ટમર ફેસિંગ પેજીસ (Home, Services, Order status)
│   ├── api/                    # બેકએન્ડ API એન્ડપોઇન્ટ્સ (Orders, Bills, Sales, Upload)
│   ├── owner/                  # ઓનર કંટ્રોલ પેનલ (Dashboard, Billing, Services, Sales)
│   ├── globals.css             # Riso કલર ટોકન્સ અને પ્રિન્ટ CSS
│   └── layout.js               # રૂટ લેઆઉટ અને ફોન્ટ્સ સેટઅપ
├── components/                 # રિયુઝેબલ UI કમ્પોનન્ટ્સ (BillsList, SalesChart, Motion)
├── lib/                        # પ્યોર કેલ્ક્યુલેશન ફંક્શન્સ (pricing, billing, motion, auth)
├── messages/                   # ભાષા અનુવાદ ફાઇલો (gu.js, en.js)
├── scripts/                    # ડેટાબેઝ માઇગ્રેશન SQL સ્ક્રિપ્ટ્સ
└── wrangler.jsonc              # Cloudflare Workers configuration
```

---

## 📜 લાયસન્સ & માલિકી (License)
**ચામુંડા કોમ્પ્યુટર — રાછરડા, ગુજરાત**  
પ્રોપ્રાઇટર: સંજયભાઈ નોકમ  
All rights reserved © 2026.
