-- Kalp database setup.
-- Paste this whole file into Supabase -> SQL Editor -> New query, then press "Run".
-- It is safe to run more than once: existing tables and sample data are left alone.
-- Afterwards, also run 002_stock.sql.

-- ---------------------------------------------------------------------------
-- Products: jewellery, the handwritten letter and flower bouquets
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null check (category in ('rings', 'earrings', 'necklaces', 'bracelets', 'letters', 'bouquets')),
  price integer not null check (price >= 0), -- in rupees
  description text not null default '',
  images text[] not null default '{}',
  -- Fresh flowers can only go to PIN codes listed in delivery_pincodes.
  local_delivery_only boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Combo gift boxes, made of several products sold together at one price
-- ---------------------------------------------------------------------------
create table if not exists public.combos (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  price integer not null check (price >= 0), -- in rupees
  image text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.combo_items (
  combo_id uuid not null references public.combos (id) on delete cascade,
  -- A product that is part of a combo cannot be deleted until it is removed from the combo.
  product_id uuid not null references public.products (id) on delete restrict,
  primary key (combo_id, product_id)
);

-- ---------------------------------------------------------------------------
-- PIN codes that can receive fresh flowers.
-- A code can be a full 6-digit PIN (562149) or a prefix (560 = every PIN starting with 560).
-- ---------------------------------------------------------------------------
create table if not exists public.delivery_pincodes (
  code text primary key check (code ~ '^[0-9]{3,6}$'),
  label text not null default '',
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Orders
-- ---------------------------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number bigint generated always as identity (start with 1001) unique,
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'paid', 'shipped', 'delivered', 'cancelled', 'payment_failed')),

  buyer_name text not null,
  buyer_phone text not null,
  buyer_email text not null,

  is_gift boolean not null default false,
  recipient_name text not null,
  recipient_phone text not null,
  address_line1 text not null,
  address_line2 text not null default '',
  city text not null,
  state text not null,
  pincode text not null,
  delivery_date date,

  note text not null default '',
  letter_for_me boolean not null default false,
  letter_occasion text,

  items jsonb not null, -- snapshot of what was bought and at what price
  subtotal integer not null,
  shipping integer not null,
  total integer not null,

  razorpay_order_id text unique,
  razorpay_payment_id text,
  paid_at timestamptz,

  courier text,
  tracking_number text,
  shipped_at timestamptz,

  created_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);

-- ---------------------------------------------------------------------------
-- Security: visitors may only read active products, combos and PIN codes.
-- Orders and all changes go through the website's server using the secret key.
-- ---------------------------------------------------------------------------
alter table public.products enable row level security;
alter table public.combos enable row level security;
alter table public.combo_items enable row level security;
alter table public.delivery_pincodes enable row level security;
alter table public.orders enable row level security;

drop policy if exists "Anyone can view active products" on public.products;
create policy "Anyone can view active products" on public.products
  for select to anon, authenticated using (is_active);

drop policy if exists "Anyone can view active combos" on public.combos;
create policy "Anyone can view active combos" on public.combos
  for select to anon, authenticated using (is_active);

drop policy if exists "Anyone can view combo items" on public.combo_items;
create policy "Anyone can view combo items" on public.combo_items
  for select to anon, authenticated using (true);

drop policy if exists "Anyone can view delivery pincodes" on public.delivery_pincodes;
create policy "Anyone can view delivery pincodes" on public.delivery_pincodes
  for select to anon, authenticated using (true);

-- ---------------------------------------------------------------------------
-- Photo storage (public so product photos can be shown on the site)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

-- ---------------------------------------------------------------------------
-- Sample data. Edit or delete these from the admin page.
-- ---------------------------------------------------------------------------
insert into public.products (slug, name, category, price, description, local_delivery_only, sort_order) values
  ('dainty-heart-ring', 'Dainty Heart Ring', 'rings', 699,
   'A whisper-thin band with a tiny heart. Adjustable, anti-tarnish and made for everyday wear.', false, 10),
  ('pearl-solitaire-ring', 'Pearl Solitaire Ring', 'rings', 799,
   'A single freshwater pearl on a slim gold-toned band. Quietly elegant.', false, 20),
  ('pearl-ear-studs', 'Pearl Ear Studs', 'earrings', 599,
   'Classic little pearl studs that go with everything, from workdays to weddings.', false, 30),
  ('tiny-gold-hoops', 'Tiny Gold Hoops', 'earrings', 649,
   'Lightweight huggie hoops with a soft gold finish.', false, 40),
  ('initial-pendant-necklace', 'Initial Pendant Necklace', 'necklaces', 999,
   'A delicate chain with a hand-picked initial. Tell us the letter in your note.', false, 50),
  ('moonlight-pearl-necklace', 'Moonlight Pearl Necklace', 'necklaces', 1199,
   'A single floating pearl on a fine chain, like a little moon.', false, 60),
  ('infinity-chain-bracelet', 'Infinity Chain Bracelet', 'bracelets', 749,
   'A fine chain bracelet with an infinity charm, for a love that keeps going.', false, 70),
  ('tiny-charm-bracelet', 'Tiny Charm Bracelet', 'bracelets', 849,
   'A dainty bracelet with a star, a heart and a moon.', false, 80),
  ('handwritten-letter', 'Handwritten Letter', 'letters', 199,
   'Your words, handwritten on textured paper and sealed with wax. Or let us write it for you.', false, 90),
  ('fresh-flower-bouquet', 'Fresh Flower Bouquet', 'bouquets', 500,
   'Seasonal fresh flowers, hand-tied and wrapped in blush paper. Delivered in Bengaluru only.', true, 100),
  ('dried-flower-bouquet', 'Dried Flower Bouquet', 'bouquets', 1000,
   'Preserved and dried flowers that last for months. Delivered across India.', false, 110)
on conflict (slug) do nothing;

insert into public.delivery_pincodes (code, label) values
  ('560', 'All Bengaluru PIN codes (560xxx)'),
  ('562149', 'Bagaluru')
on conflict (code) do nothing;

-- Combo prices are about 10% less than buying the items separately.
insert into public.combos (slug, name, description, price, sort_order) values
  ('little-love-box', 'The Little Love Box',
   'A Dainty Heart Ring and a handwritten letter, packed in our blush gift box.', 809, 10),
  ('bloom-box', 'The Bloom Box',
   'Pearl Ear Studs, a handwritten letter and a dried flower bouquet that lasts for months.', 1619, 20),
  ('complete-kalp-box', 'The Complete Kalp Box',
   'Everything we love: the Initial Pendant Necklace, Pearl Ear Studs, a handwritten letter and a dried flower bouquet.', 2519, 30)
on conflict (slug) do nothing;

insert into public.combo_items (combo_id, product_id)
select c.id, p.id
from (values
  ('little-love-box', 'dainty-heart-ring'),
  ('little-love-box', 'handwritten-letter'),
  ('bloom-box', 'pearl-ear-studs'),
  ('bloom-box', 'handwritten-letter'),
  ('bloom-box', 'dried-flower-bouquet'),
  ('complete-kalp-box', 'initial-pendant-necklace'),
  ('complete-kalp-box', 'pearl-ear-studs'),
  ('complete-kalp-box', 'handwritten-letter'),
  ('complete-kalp-box', 'dried-flower-bouquet')
) as v (combo_slug, product_slug)
join public.combos c on c.slug = v.combo_slug
join public.products p on p.slug = v.product_slug
on conflict do nothing;
