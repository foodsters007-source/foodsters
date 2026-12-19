-- =====================================================================
-- FOODSTERS database setup
-- Paste this whole file into Supabase > SQL Editor > New query > Run.
-- Safe to run once on a fresh project.
-- =====================================================================

-- ---------- People ----------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  phone text,
  email text,
  name text,
  role text not null default 'staff' check (role in ('staff','vendor','admin')),
  created_at timestamptz not null default now()
);

-- Every new sign-in gets a profile automatically (role = staff)
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, phone, email) values (new.id, new.phone, new.email)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;

-- ---------- Menu, spots, settings ----------
create table public.menu_items (
  id bigint generated always as identity primary key,
  name text not null,
  price integer not null check (price >= 0),
  category text not null default 'Other',
  active boolean not null default true,          -- admin: on the menu at all
  unavailable_on date,                           -- vendor: sold out on this date only
  sort integer not null default 0,
  created_at timestamptz not null default now()
);
create unique index menu_items_name_key on public.menu_items (lower(name));

create table public.spots (
  id bigint generated always as identity primary key,
  name text not null unique,
  sort integer not null default 0
);

create table public.settings (
  id integer primary key default 1 check (id = 1),
  upi_id text not null default '',
  canteen_name text not null default 'Canteen'
);
insert into public.settings (id) values (1);

-- ---------- Orders ----------
create table public.orders (
  id bigint generated always as identity primary key,
  order_date date not null default (now() at time zone 'Asia/Kolkata')::date,
  token integer not null,
  user_id uuid not null references public.profiles(id),
  customer_name text not null,
  items jsonb not null,                -- [{id,name,price,qty}]
  total integer not null,
  spot text not null,
  deliver_at text,                     -- null = now, else 'HH:MM'
  note text,
  pay text not null check (pay in ('cash','upi')),
  screenshot_path text,
  paid boolean not null default false,
  status text not null default 'new'
    check (status in ('new','accepted','preparing','ready','delivered','rejected','cancelled')),
  reject_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_date_idx on public.orders (order_date);

-- Place an order: prices are taken from the menu, never from the phone
create function public.place_order(
  p_items jsonb, p_spot text, p_deliver_at text, p_note text, p_pay text, p_screenshot text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_row record;
  v_name text;
  v_token integer;
  v_order public.orders;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select coalesce(nullif(name,''), email, phone) into v_name from profiles where id = auth.uid();
  if p_pay = 'upi' and coalesce(p_screenshot,'') = '' then
    raise exception 'Please upload the payment screenshot';
  end if;
  for v_row in
    select m.id, m.name, m.price, (x->>'qty')::int as qty, m.active, m.unavailable_on
    from jsonb_array_elements(p_items) x join menu_items m on m.id = (x->>'id')::bigint
  loop
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 50 then continue; end if;
    if not v_row.active or v_row.unavailable_on = v_today then
      raise exception '% is not available today', v_row.name;
    end if;
    v_items := v_items || jsonb_build_object('id',v_row.id,'name',v_row.name,'price',v_row.price,'qty',v_row.qty);
    v_total := v_total + v_row.price * v_row.qty;
  end loop;
  if jsonb_array_length(v_items) = 0 then raise exception 'Your cart is empty'; end if;

  perform pg_advisory_xact_lock(hashtext('foodsters_token_' || v_today));
  select coalesce(max(token),0) + 1 into v_token from orders where order_date = v_today;

  insert into orders (order_date, token, user_id, customer_name, items, total, spot, deliver_at, note, pay, screenshot_path)
  values (v_today, v_token, auth.uid(), v_name, v_items, v_total, p_spot, nullif(p_deliver_at,''),
          nullif(left(p_note,200),''), p_pay, nullif(p_screenshot,''))
  returning * into v_order;
  return v_order;
end $$;

-- Vendor/admin: mark an item available / not available for today
create function public.set_item_today(p_id bigint, p_available boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  update menu_items set unavailable_on =
    case when p_available then null else (now() at time zone 'Asia/Kolkata')::date end
  where id = p_id;
end $$;

-- Staff: cancel own order while it is still new
create function public.cancel_order(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update orders set status = 'cancelled', updated_at = now()
  where id = p_id and user_id = auth.uid() and status = 'new';
end $$;

-- ---------- Security rules (Row Level Security) ----------
alter table public.profiles   enable row level security;
alter table public.menu_items enable row level security;
alter table public.spots      enable row level security;
alter table public.settings   enable row level security;
alter table public.orders     enable row level security;

create policy "see own profile or all if vendor/admin" on public.profiles for select
  using (id = auth.uid() or public.my_role() in ('vendor','admin'));
create policy "edit own name" on public.profiles for update
  using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());
create policy "admin edits anyone" on public.profiles for update
  using (public.my_role() = 'admin');

create policy "signed-in read menu" on public.menu_items for select using (auth.uid() is not null);
create policy "admin writes menu" on public.menu_items for all
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

create policy "signed-in read spots" on public.spots for select using (auth.uid() is not null);
create policy "admin writes spots" on public.spots for all
  using (public.my_role() = 'admin') with check (public.my_role() = 'admin');

create policy "signed-in read settings" on public.settings for select using (auth.uid() is not null);
create policy "admin writes settings" on public.settings for update using (public.my_role() = 'admin');

create policy "see own orders or all if vendor/admin" on public.orders for select
  using (user_id = auth.uid() or public.my_role() in ('vendor','admin'));
create policy "vendor/admin update orders" on public.orders for update
  using (public.my_role() in ('vendor','admin'));

-- ---------- Live updates ----------
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.menu_items;

-- ---------- Payment screenshots (private storage) ----------
insert into storage.buckets (id, name, public) values ('screenshots', 'screenshots', false)
on conflict (id) do nothing;

create policy "upload own screenshot" on storage.objects for insert
  with check (bucket_id = 'screenshots' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "see own screenshot or all if vendor/admin" on storage.objects for select
  using (bucket_id = 'screenshots' and ((storage.foldername(name))[1] = auth.uid()::text
         or public.my_role() in ('vendor','admin')));
create policy "vendor/admin delete old screenshots" on storage.objects for delete
  using (bucket_id = 'screenshots' and public.my_role() in ('vendor','admin'));

-- ---------- Keep-alive (called by the free GitHub alarm every 3 days) ----------
create function public.keep_alive() returns integer
language sql security definer set search_path = public as $$
  select count(*)::int from orders where order_date = (now() at time zone 'Asia/Kolkata')::date
$$;
grant execute on function public.keep_alive() to anon;

-- ---------- Table access for the app (newer Supabase projects need this) ----------
-- Row Level Security above still decides which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
grant execute on function public.keep_alive() to anon;


-- ---------- Daily menu (also in update-daily-menu.sql) ----------
alter table public.menu_items add column if not exists available_on date;

-- Vendor/admin: turn one item on/off for today
create or replace function public.set_item_today(p_id bigint, p_available boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  update menu_items set available_on =
    case when p_available then (now() at time zone 'Asia/Kolkata')::date else null end
  where id = p_id;
end $$;

-- Vendor/admin: set the whole of today's menu in one go
create or replace function public.set_today_menu(p_ids bigint[]) returns void
language plpgsql security definer set search_path = public as $$
declare v_today date := (now() at time zone 'Asia/Kolkata')::date;
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  update menu_items set available_on = v_today where id = any(p_ids);
  update menu_items set available_on = null where available_on = v_today and not (id = any(p_ids));
end $$;

-- Orders: only items switched on for today can be ordered
create or replace function public.place_order(
  p_items jsonb, p_spot text, p_deliver_at text, p_note text, p_pay text, p_screenshot text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_row record;
  v_name text;
  v_token integer;
  v_order public.orders;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select coalesce(nullif(name,''), email, phone) into v_name from profiles where id = auth.uid();
  if p_pay = 'upi' and coalesce(p_screenshot,'') = '' then
    raise exception 'Please upload the payment screenshot';
  end if;
  for v_row in
    select m.id, m.name, m.price, (x->>'qty')::int as qty, m.active, m.available_on
    from jsonb_array_elements(p_items) x join menu_items m on m.id = (x->>'id')::bigint
  loop
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 50 then continue; end if;
    if not v_row.active or v_row.available_on is distinct from v_today then
      raise exception '% is not available today', v_row.name;
    end if;
    v_items := v_items || jsonb_build_object('id',v_row.id,'name',v_row.name,'price',v_row.price,'qty',v_row.qty);
    v_total := v_total + v_row.price * v_row.qty;
  end loop;
  if jsonb_array_length(v_items) = 0 then raise exception 'Your cart is empty'; end if;

  perform pg_advisory_xact_lock(hashtext('foodsters_token_' || v_today));
  select coalesce(max(token),0) + 1 into v_token from orders where order_date = v_today;

  insert into orders (order_date, token, user_id, customer_name, items, total, spot, deliver_at, note, pay, screenshot_path)
  values (v_today, v_token, auth.uid(), v_name, v_items, v_total, p_spot, nullif(p_deliver_at,''),
          nullif(left(p_note,200),''), p_pay, nullif(p_screenshot,''))
  returning * into v_order;
  return v_order;
end $$;

grant execute on function public.set_item_today(bigint, boolean) to authenticated;
grant execute on function public.set_today_menu(bigint[]) to authenticated;
grant execute on function public.place_order(jsonb, text, text, text, text, text) to authenticated;


-- ---------- Pay-later + lunch subscription (also in update-lunch-paylater.sql) ----------

-- ---------- Orders: allow "monthly" (lunch subscription) and track payment ----------
alter table public.orders drop constraint if exists orders_pay_check;
alter table public.orders add constraint orders_pay_check check (pay in ('cash','upi','monthly'));
alter table public.orders add column if not exists paid_at timestamptz;
alter table public.orders add column if not exists is_lunch boolean not null default false;

-- ---------- Lunch days each person has booked ----------
create table if not exists public.lunch_days (
  user_id uuid not null references public.profiles(id) on delete cascade,
  day date not null,
  spot text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);
alter table public.lunch_days enable row level security;
drop policy if exists "see own lunch days or all if vendor/admin" on public.lunch_days;
create policy "see own lunch days or all if vendor/admin" on public.lunch_days for select
  using (user_id = auth.uid() or public.my_role() in ('vendor','admin'));

-- ---------- Monthly lunch bills (payment status per person per month) ----------
create table if not exists public.monthly_bills (
  user_id uuid not null references public.profiles(id) on delete cascade,
  month text not null,                       -- 'YYYY-MM'
  paid boolean not null default false,
  screenshot_path text,
  paid_at timestamptz,
  primary key (user_id, month)
);
alter table public.monthly_bills enable row level security;
drop policy if exists "see own bills or all if vendor/admin" on public.monthly_bills;
create policy "see own bills or all if vendor/admin" on public.monthly_bills for select
  using (user_id = auth.uid() or public.my_role() in ('vendor','admin'));

-- ---------- Place an order: UPI screenshot is now optional (pay later) ----------
create or replace function public.place_order(
  p_items jsonb, p_spot text, p_deliver_at text, p_note text, p_pay text, p_screenshot text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_row record;
  v_name text;
  v_token integer;
  v_order public.orders;
  v_shot text := nullif(p_screenshot,'');
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  if p_pay not in ('cash','upi') then raise exception 'Choose cash or UPI'; end if;
  select coalesce(nullif(name,''), email, phone) into v_name from profiles where id = auth.uid();
  for v_row in
    select m.id, m.name, m.price, (x->>'qty')::int as qty, m.active, m.available_on
    from jsonb_array_elements(p_items) x join menu_items m on m.id = (x->>'id')::bigint
  loop
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 50 then continue; end if;
    if not v_row.active or v_row.available_on is distinct from v_today then
      raise exception '% is not available today', v_row.name;
    end if;
    v_items := v_items || jsonb_build_object('id',v_row.id,'name',v_row.name,'price',v_row.price,'qty',v_row.qty);
    v_total := v_total + v_row.price * v_row.qty;
  end loop;
  if jsonb_array_length(v_items) = 0 then raise exception 'Your cart is empty'; end if;

  perform pg_advisory_xact_lock(hashtext('foodsters_token_' || v_today));
  select coalesce(max(token),0) + 1 into v_token from orders where order_date = v_today;

  insert into orders (order_date, token, user_id, customer_name, items, total, spot, deliver_at, note, pay,
                      screenshot_path, paid, paid_at)
  values (v_today, v_token, auth.uid(), v_name, v_items, v_total, p_spot, nullif(p_deliver_at,''),
          nullif(left(p_note,200),''), p_pay, v_shot, v_shot is not null, case when v_shot is not null then now() end)
  returning * into v_order;
  return v_order;
end $$;

-- ---------- Staff: upload a UPI screenshot later for one of their own orders ----------
create or replace function public.attach_payment(p_order bigint, p_path text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_path,'') = '' then raise exception 'Please upload the screenshot'; end if;
  update orders set screenshot_path = p_path, paid = true, paid_at = now(), updated_at = now()
  where id = p_order and user_id = auth.uid() and pay <> 'monthly';
  if not found then raise exception 'Order not found'; end if;
end $$;

-- ---------- Staff: choose lunch days for a month (only days after today can change) ----------
create or replace function public.set_lunch_days(p_month text, p_days date[], p_spot text) returns void
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_start date := to_date(p_month || '-01', 'YYYY-MM-DD');
  v_end date := (to_date(p_month || '-01', 'YYYY-MM-DD') + interval '1 month')::date;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  if coalesce(p_spot,'') = '' then raise exception 'Choose where to deliver lunch'; end if;
  delete from lunch_days
   where user_id = auth.uid() and day >= v_start and day < v_end and day > v_today
     and not (day = any(coalesce(p_days, '{}')));
  insert into lunch_days (user_id, day, spot)
  select auth.uid(), d, p_spot from unnest(coalesce(p_days, '{}')) d
   where d > v_today and d >= v_start and d < v_end
  on conflict (user_id, day) do update set spot = excluded.spot;
end $$;

-- ---------- Staff: pick today's lunch dish (billed monthly) ----------
create or replace function public.place_lunch_order(p_item bigint, p_note text) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_spot text;
  v_m record;
  v_name text;
  v_token integer;
  v_order public.orders;
begin
  if auth.uid() is null then raise exception 'Please sign in'; end if;
  select spot into v_spot from lunch_days where user_id = auth.uid() and day = v_today;
  if v_spot is null then raise exception 'You have not booked lunch for today'; end if;
  if exists (select 1 from orders where user_id = auth.uid() and order_date = v_today and is_lunch
             and status not in ('rejected','cancelled')) then
    raise exception 'You have already chosen today''s lunch';
  end if;
  select * into v_m from menu_items where id = p_item;
  if v_m.id is null or not v_m.active or v_m.available_on is distinct from v_today then
    raise exception 'That dish is not available today';
  end if;
  select coalesce(nullif(name,''), email, phone) into v_name from profiles where id = auth.uid();

  perform pg_advisory_xact_lock(hashtext('foodsters_token_' || v_today));
  select coalesce(max(token),0) + 1 into v_token from orders where order_date = v_today;

  insert into orders (order_date, token, user_id, customer_name, items, total, spot, note, pay, is_lunch)
  values (v_today, v_token, auth.uid(), v_name,
          jsonb_build_array(jsonb_build_object('id',v_m.id,'name',v_m.name,'price',v_m.price,'qty',1)),
          v_m.price, v_spot, nullif(left(p_note,200),''), 'monthly', true)
  returning * into v_order;
  return v_order;
end $$;

-- ---------- Staff: pay a monthly lunch bill with a UPI screenshot ----------
create or replace function public.pay_monthly_bill(p_month text, p_path text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if coalesce(p_path,'') = '' then raise exception 'Please upload the screenshot'; end if;
  insert into monthly_bills (user_id, month, paid, screenshot_path, paid_at)
  values (auth.uid(), p_month, true, p_path, now())
  on conflict (user_id, month) do update set paid = true, screenshot_path = excluded.screenshot_path, paid_at = now();
end $$;

-- ---------- Vendor/admin: mark a monthly bill paid or unpaid ----------
create or replace function public.set_bill_paid(p_user uuid, p_month text, p_paid boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  insert into monthly_bills (user_id, month, paid, paid_at)
  values (p_user, p_month, p_paid, case when p_paid then now() end)
  on conflict (user_id, month) do update set paid = p_paid, paid_at = case when p_paid then now() end;
end $$;

-- ---------- Cancel: staff can cancel a waiting order (lunch too) ----------
create or replace function public.cancel_order(p_id bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  update orders set status = 'cancelled', updated_at = now()
  where id = p_id and user_id = auth.uid() and status = 'new';
end $$;

-- ---------- Live updates + access ----------
do $$ begin
  alter publication supabase_realtime add table public.lunch_days;
exception when others then null; end $$;
grant select on public.lunch_days, public.monthly_bills to authenticated;
grant execute on function public.place_order(jsonb, text, text, text, text, text) to authenticated;
grant execute on function public.attach_payment(bigint, text) to authenticated;
grant execute on function public.set_lunch_days(text, date[], text) to authenticated;
grant execute on function public.place_lunch_order(bigint, text) to authenticated;
grant execute on function public.pay_monthly_bill(text, text) to authenticated;
grant execute on function public.set_bill_paid(uuid, text, boolean) to authenticated;
grant execute on function public.cancel_order(bigint) to authenticated;


-- ---------- Vendor adds items (also in update-vendor-items.sql) ----------
create or replace function public.vendor_add_item(p_name text, p_price integer, p_category text) returns bigint
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_name text := btrim(coalesce(p_name, ''));
  v_cat text := coalesce(nullif(btrim(coalesce(p_category, '')), ''), 'Other');
  v_id bigint;
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  if v_name = '' then raise exception 'Enter the item name'; end if;
  if p_price is null or p_price < 0 then raise exception 'Enter a valid price'; end if;
  select id into v_id from menu_items where lower(name) = lower(v_name);
  if v_id is not null then
    update menu_items set price = p_price, category = coalesce(nullif(btrim(coalesce(p_category, '')), ''), category), active = true, available_on = v_today where id = v_id;
  else
    insert into menu_items (name, price, category, active, available_on, sort)
    values (v_name, p_price, v_cat, true, v_today, (select coalesce(max(sort), 0) + 1 from menu_items))
    returning id into v_id;
  end if;
  return v_id;
end $$;
grant execute on function public.vendor_add_item(text, integer, text) to authenticated;


-- ---------- Usage meter (also in update-usage.sql) ----------
create or replace function public.admin_usage() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_month date := date_trunc('month', (now() at time zone 'Asia/Kolkata'))::date;
begin
  if my_role() <> 'admin' then raise exception 'Not allowed'; end if;
  return jsonb_build_object(
    'db_bytes',     pg_database_size(current_database()),
    'app_bytes',    (select coalesce(sum(pg_total_relation_size(c.oid)), 0) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r'),
    'files_bytes',  (select coalesce(sum((o.metadata->>'size')::bigint), 0) from storage.objects o where o.bucket_id = 'screenshots'),
    'files_count',  (select count(*) from storage.objects o where o.bucket_id = 'screenshots'),
    'users',        (select count(*) from auth.users),
    'mau',          (select count(*) from auth.users u where (u.last_sign_in_at at time zone 'Asia/Kolkata')::date >= v_month),
    'logins_today', (select count(*) from auth.users u where (u.last_sign_in_at at time zone 'Asia/Kolkata')::date = v_today),
    'orders',       (select count(*) from public.orders),
    'orders_month', (select count(*) from public.orders where order_date >= v_month),
    'oldest_order', (select min(order_date) from public.orders),
    'lunch_days',   (select count(*) from public.lunch_days),
    'menu_items',   (select count(*) from public.menu_items)
  );
end $$;
grant execute on function public.admin_usage() to authenticated;


-- ---------- Canteen edits name/price (also in update-vendor-edit.sql) ----------
create or replace function public.vendor_edit_item(p_id bigint, p_name text, p_price integer) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text := btrim(coalesce(p_name, ''));
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  if v_name = '' then raise exception 'Enter the item name'; end if;
  if p_price is null or p_price < 0 then raise exception 'Enter a valid price'; end if;
  if exists (select 1 from menu_items where lower(name) = lower(v_name) and id <> p_id) then
    raise exception 'Another item is already called %', v_name;
  end if;
  update menu_items set name = v_name, price = p_price where id = p_id;
  if not found then raise exception 'Item not found'; end if;
end $$;
grant execute on function public.vendor_edit_item(bigint, text, integer) to authenticated;


-- ---------- Phone orders (also in update-phone-orders.sql) ----------

-- Names typed by the canteen for people who are not app members
create table if not exists public.phone_customers (
  id bigint generated always as identity primary key,
  name text not null,
  created_at timestamptz not null default now()
);
create unique index if not exists phone_customers_name_idx on public.phone_customers (lower(name));
alter table public.phone_customers enable row level security;
drop policy if exists "canteen and admin see phone customers" on public.phone_customers;
create policy "canteen and admin see phone customers" on public.phone_customers for select
  using (public.my_role() in ('vendor','admin'));
grant select on public.phone_customers to authenticated;

-- Orders: mark where they came from; phone orders for non-members have no account
alter table public.orders add column if not exists source text not null default 'app';
alter table public.orders drop constraint if exists orders_source_check;
alter table public.orders add constraint orders_source_check check (source in ('app','phone'));
alter table public.orders add column if not exists phone_customer_id bigint references public.phone_customers(id) on delete set null;
alter table public.orders alter column user_id drop not null;

-- Canteen places a phone order for a member (p_user) or a phone customer (p_customer / p_new_name)
create or replace function public.vendor_place_order(
  p_user uuid, p_customer bigint, p_new_name text, p_items jsonb, p_spot text, p_pay text, p_note text
) returns public.orders
language plpgsql security definer set search_path = public as $$
declare
  v_today date := (now() at time zone 'Asia/Kolkata')::date;
  v_items jsonb := '[]'::jsonb;
  v_total integer := 0;
  v_row record;
  v_name text;
  v_cust bigint := p_customer;
  v_new text := btrim(regexp_replace(coalesce(p_new_name, ''), '\s+', ' ', 'g'));
  v_token integer;
  v_order public.orders;
begin
  if my_role() not in ('vendor','admin') then raise exception 'Not allowed'; end if;
  if p_pay not in ('cash','upi') then raise exception 'Choose cash or UPI'; end if;
  if coalesce(btrim(p_spot), '') = '' then raise exception 'Choose where to deliver'; end if;

  if p_user is not null then
    select coalesce(nullif(name,''), email, phone) into v_name from profiles where id = p_user;
    if v_name is null then raise exception 'Member not found'; end if;
    v_cust := null;
  elsif v_new <> '' then
    if length(v_new) < 2 then raise exception 'Enter at least 2 letters of the name'; end if;
    select id, name into v_cust, v_name from phone_customers where lower(name) = lower(v_new);
    if v_cust is null then
      insert into phone_customers (name) values (v_new) returning id, name into v_cust, v_name;
    end if;
  elsif v_cust is not null then
    select name into v_name from phone_customers where id = v_cust;
    if v_name is null then raise exception 'Name not found'; end if;
  else
    raise exception 'Choose who the order is for';
  end if;

  for v_row in
    select m.id, m.name, m.price, (x->>'qty')::int as qty, m.active
    from jsonb_array_elements(p_items) x join menu_items m on m.id = (x->>'id')::bigint
  loop
    if v_row.qty is null or v_row.qty < 1 or v_row.qty > 50 then continue; end if;
    if not v_row.active then raise exception '% is not on the menu', v_row.name; end if;
    v_items := v_items || jsonb_build_object('id',v_row.id,'name',v_row.name,'price',v_row.price,'qty',v_row.qty);
    v_total := v_total + v_row.price * v_row.qty;
  end loop;
  if jsonb_array_length(v_items) = 0 then raise exception 'Add at least one item'; end if;

  perform pg_advisory_xact_lock(hashtext('foodsters_token_' || v_today));
  select coalesce(max(token),0) + 1 into v_token from orders where order_date = v_today;

  insert into orders (order_date, token, user_id, phone_customer_id, source, customer_name, items, total,
                      spot, note, pay, status)
  values (v_today, v_token, p_user, v_cust, 'phone', v_name, v_items, v_total,
          btrim(p_spot), nullif(left(btrim(coalesce(p_note,'')),200),''), p_pay, 'accepted')
  returning * into v_order;
  return v_order;
end $$;
grant execute on function public.vendor_place_order(uuid, bigint, text, jsonb, text, text, text) to authenticated;
