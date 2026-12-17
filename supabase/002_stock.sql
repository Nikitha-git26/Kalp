-- Kalp update 2: stock management.
-- Run this AFTER schema.sql: Supabase -> SQL Editor -> New query, paste this whole file, press "Run".
-- It is safe to run more than once.

-- ---------------------------------------------------------------------------
-- Products: stock quantity and a manual "out of stock" switch
-- stock = null means "not counted" (made to order, like handwritten letters).
-- ---------------------------------------------------------------------------
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'products' and column_name = 'stock'
  ) then
    alter table public.products add column stock integer check (stock is null or stock >= 0);
    -- Give the sample jewellery 5 pieces each. Letters and bouquets stay "not counted".
    update public.products set stock = 5 where category in ('rings', 'earrings', 'necklaces', 'bracelets');
  end if;
end $$;

alter table public.products add column if not exists sold_out boolean not null default false;

-- ---------------------------------------------------------------------------
-- Orders: which pieces the order takes from stock, and whether they are held for it.
-- While a shopper is paying, their pieces are held for 20 minutes so nobody else can buy them.
-- ---------------------------------------------------------------------------
alter table public.orders add column if not exists stock_units jsonb not null default '[]'; -- [{product_id, quantity}]
alter table public.orders add column if not exists stock_reserved boolean not null default false;
alter table public.orders add column if not exists reserved_until timestamptz;

-- Hold stock for a new order. Fails with OUT_OF_STOCK (details: {"name", "available"}) if a piece ran out.
create or replace function public.reserve_order_stock(p_order_id uuid)
returns void
language plpgsql
as $$
declare
  u record;
  cur_stock integer;
  cur_sold_out boolean;
begin
  for u in
    select p.id, p.name, sum((e->>'quantity')::int) as quantity
    from public.orders o
    cross join jsonb_array_elements(o.stock_units) e
    join public.products p on p.id = (e->>'product_id')::uuid
    where o.id = p_order_id and not o.stock_reserved
    group by p.id
    order by p.id -- always lock rows in the same order so two checkouts can't deadlock
  loop
    -- Lock the row, then read the latest stock.
    select stock, sold_out into cur_stock, cur_sold_out from public.products where id = u.id for update;
    if cur_sold_out or (cur_stock is not null and cur_stock < u.quantity) then
      raise exception 'OUT_OF_STOCK'
        using detail = json_build_object('name', u.name, 'available', case when cur_sold_out then 0 else cur_stock end)::text;
    end if;
    if cur_stock is not null then
      update public.products set stock = stock - u.quantity where id = u.id;
    end if;
  end loop;

  update public.orders
  set stock_reserved = true, reserved_until = now() + interval '20 minutes'
  where id = p_order_id;
end $$;

-- Put held stock back (unpaid checkout that expired, or a cancelled order).
create or replace function public.release_order_stock(p_order_id uuid)
returns void
language plpgsql
as $$
declare
  units jsonb;
begin
  update public.orders
  set stock_reserved = false, reserved_until = null
  where id = p_order_id and stock_reserved and status in ('awaiting_payment', 'payment_failed', 'cancelled')
  returning stock_units into units;

  if units is null then
    return;
  end if;

  update public.products p
  set stock = p.stock + u.quantity
  from (
    select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::int) as quantity
    from jsonb_array_elements(units) e
    group by 1
  ) u
  where p.id = u.product_id and p.stock is not null;
end $$;

-- Release every unpaid checkout whose 20 minutes are up. Returns how many were released.
create or replace function public.release_expired_reservations()
returns integer
language plpgsql
as $$
declare
  r record;
  n integer := 0;
begin
  for r in
    select id from public.orders
    where status in ('awaiting_payment', 'payment_failed') and stock_reserved and reserved_until < now()
  loop
    perform public.release_order_stock(r.id);
    n := n + 1;
  end loop;
  return n;
end $$;

-- Called once an order is paid: keeps the held stock, or takes it now if the hold had expired.
-- Returns each product's remaining stock, and whether there wasn't enough left (oversold).
create or replace function public.commit_order_stock(p_order_id uuid)
returns table (item_id uuid, product_name text, stock_left integer, oversold boolean)
language plpgsql
as $$
declare
  units jsonb;
  was_reserved boolean;
  r record;
begin
  select o.stock_units, o.stock_reserved into units, was_reserved
  from public.orders o where o.id = p_order_id for update;
  if units is null then
    return;
  end if;

  update public.orders set stock_reserved = true, reserved_until = null where id = p_order_id;

  for r in
    select p.id, p.name, p.stock, p.sold_out, u.quantity
    from (
      select (e->>'product_id')::uuid as product_id, sum((e->>'quantity')::int) as quantity
      from jsonb_array_elements(units) e
      group by 1
    ) u
    join public.products p on p.id = u.product_id
    order by p.id
    for update of p
  loop
    item_id := r.id;
    product_name := r.name;
    if not was_reserved and r.stock is not null then
      stock_left := greatest(r.stock - r.quantity, 0);
      oversold := r.stock < r.quantity or r.sold_out;
      update public.products set stock = stock_left where id = r.id;
    else
      stock_left := r.stock;
      oversold := false;
    end if;
    return next;
  end loop;
end $$;

-- Add or remove stock from the admin page without overwriting a sale that happens at the same moment.
create or replace function public.adjust_product_stock(p_product_id uuid, p_delta integer)
returns integer
language sql
as $$
  update public.products
  set stock = greatest(coalesce(stock, 0) + p_delta, 0)
  where id = p_product_id
  returning stock;
$$;

-- Only the website's server (secret key) may call these.
revoke execute on function public.reserve_order_stock(uuid) from public, anon, authenticated;
revoke execute on function public.release_order_stock(uuid) from public, anon, authenticated;
revoke execute on function public.release_expired_reservations() from public, anon, authenticated;
revoke execute on function public.commit_order_stock(uuid) from public, anon, authenticated;
revoke execute on function public.adjust_product_stock(uuid, integer) from public, anon, authenticated;
grant execute on function public.reserve_order_stock(uuid) to service_role;
grant execute on function public.release_order_stock(uuid) to service_role;
grant execute on function public.release_expired_reservations() to service_role;
grant execute on function public.commit_order_stock(uuid) to service_role;
grant execute on function public.adjust_product_stock(uuid, integer) to service_role;
