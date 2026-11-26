-- scripts/phase9a-schema.sql
-- Chamunda Computer - Phase 9A Billing Tables & Sequence

-- 1. Sequence for Bill Numbers (starting at 1)
CREATE SEQUENCE IF NOT EXISTS bill_no_seq START WITH 1 INCREMENT BY 1;

-- 2. Products table
CREATE TABLE IF NOT EXISTS public.products (
  id text PRIMARY KEY,
  slug text UNIQUE NOT NULL,
  name_gu text NOT NULL,
  name_en text,
  unit text NOT NULL DEFAULT 'pc',
  rate numeric(12,2) NOT NULL DEFAULT 0,
  default_qty integer NOT NULL DEFAULT 1,
  sort_order integer NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Seed default 10 products from reference
INSERT INTO public.products (id, slug, name_gu, name_en, unit, rate, default_qty, sort_order, active)
VALUES
  ('chandla', 'chandla', 'ચાંદલા કાર્ડ', 'Chandla Card', 'c100', 350, 100, 1, true),
  ('vastu', 'vastu', 'વાસ્તુ કાર્ડ', 'Vastu Card', 'c100', 400, 100, 2, true),
  ('shraddhanjali', 'shraddhanjali', 'શ્રદ્ધાંજલિ કાર્ડ', 'Shraddhanjali Card', 'c100', 300, 100, 3, true),
  ('visiting', 'visiting', 'વિઝિટિંગ કાર્ડ', 'Visiting Card', 'c100', 250, 100, 4, true),
  ('billbook', 'billbook', 'બિલ બુક', 'Bill Book', 'book', 120, 5, 5, true),
  ('letterpad', 'letterpad', 'લેટરપેડ', 'Letterpad', 'c100', 900, 100, 6, true),
  ('banner', 'banner', 'બેનર', 'Banner', 'sqft', 18, 12, 7, true),
  ('poster', 'poster', 'પોસ્ટર', 'Poster', 'pc', 40, 10, 8, true),
  ('pamphlet', 'pamphlet', 'પેમ્પલેટ', 'Pamphlet', 'c100', 150, 500, 9, true),
  ('sticker', 'sticker', 'સ્ટીકર', 'Sticker', 'c100', 200, 200, 10, true)
ON CONFLICT (id) DO NOTHING;

-- 3. Bills table
CREATE TABLE IF NOT EXISTS public.bills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_no integer NOT NULL DEFAULT nextval('bill_no_seq'),
  customer_name text NOT NULL,
  phone text,
  delivery_date date,
  status text NOT NULL DEFAULT 'received',
  notes text,
  subtotal numeric(12,2) NOT NULL DEFAULT 0,
  discount numeric(12,2) NOT NULL DEFAULT 0,
  total_amount numeric(12,2) NOT NULL DEFAULT 0,
  paid_amount numeric(12,2) NOT NULL DEFAULT 0,
  balance_amount numeric(12,2) NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_bills_bill_no ON public.bills (bill_no DESC);
CREATE INDEX IF NOT EXISTS idx_bills_created_at ON public.bills (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bills_customer ON public.bills (customer_name);

-- 4. Bill items table
CREATE TABLE IF NOT EXISTS public.bill_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  product_id text,
  item_name_gu text NOT NULL,
  item_name_en text,
  description text,
  qty numeric(12,2) NOT NULL DEFAULT 1,
  unit text NOT NULL DEFAULT 'pc',
  rate numeric(12,2) NOT NULL DEFAULT 0,
  amount numeric(12,2) NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bill_items_bill_id ON public.bill_items (bill_id);

-- 5. Bill payments table
CREATE TABLE IF NOT EXISTS public.bill_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  bill_id uuid NOT NULL REFERENCES public.bills(id) ON DELETE CASCADE,
  amount numeric(12,2) NOT NULL,
  mode text NOT NULL DEFAULT 'cash',
  notes text,
  paid_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bill_payments_bill_id ON public.bill_payments (bill_id);

-- 6. Row Level Security (RLS) on all 4 tables, no public policies
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bill_payments ENABLE ROW LEVEL SECURITY;
