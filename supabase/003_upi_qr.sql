-- Kalp update 3: "Pay by UPI QR" and payment settings.
-- Run this AFTER schema.sql and 002_stock.sql: Supabase -> SQL Editor -> New query, paste, press "Run".
-- It is safe to run more than once.

-- ---------------------------------------------------------------------------
-- Orders: how the customer paid, and the UPI transaction ID (UTR) they entered.
-- New status "payment_pending": the customer says they paid by UPI; you check your bank.
-- ---------------------------------------------------------------------------
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (
  status in ('awaiting_payment', 'payment_pending', 'paid', 'shipped', 'delivered', 'cancelled', 'payment_failed')
);

alter table public.orders add column if not exists payment_method text not null default 'razorpay'
  check (payment_method in ('razorpay', 'upi_qr'));
alter table public.orders add column if not exists upi_utr text;
alter table public.orders add column if not exists payment_submitted_at timestamptz;

-- The same UTR can't be used for two orders.
create unique index if not exists orders_upi_utr_key on public.orders (upi_utr) where upi_utr is not null;

-- ---------------------------------------------------------------------------
-- Shop settings (one row): which payment options are switched on, and your UPI details.
-- ---------------------------------------------------------------------------
create table if not exists public.shop_settings (
  id integer primary key default 1 check (id = 1),
  razorpay_enabled boolean not null default true,
  upi_enabled boolean not null default false, -- turn on from the admin page after uploading your QR
  upi_id text not null default '8838491590@ibl',
  upi_payee_name text not null default 'Kalp Studioo',
  upi_qr_image text, -- photo uploaded from the admin page
  updated_at timestamptz not null default now()
);

insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

alter table public.shop_settings enable row level security;

-- Shoppers need to see the payment options and your UPI ID at checkout.
drop policy if exists "Anyone can view shop settings" on public.shop_settings;
create policy "Anyone can view shop settings" on public.shop_settings
  for select to anon, authenticated using (true);
