-- Staff, with one super admin who manages the rest
create table public.staff (
  email text primary key check (email = lower(email) and email like '%_@_%'),
  role text not null default 'admin' check (role in ('super','admin')),
  added_at timestamptz not null default now()
);
insert into public.staff(email, role) values ('aspaxhouseplans@gmail.com', 'super');

create or replace function private.my_email() returns text
language sql stable security definer set search_path = '' as $$
  select lower(u.email) from auth.users u where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
$$;
create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.email = private.my_email());
$$;
create or replace function private.is_super() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.staff s where s.email = private.my_email() and s.role = 'super');
$$;
revoke all on function private.my_email(), private.is_super() from public;
grant execute on function private.my_email(), private.is_super() to authenticated;
drop table private.admins;

alter table public.staff enable row level security;
revoke all on public.staff from anon, authenticated;
grant select, delete on public.staff to authenticated;
grant insert (email) on public.staff to authenticated;
grant all on public.staff to service_role;
create policy "Staff see the team" on public.staff for select to authenticated using ((select private.is_admin()));
create policy "Super admin adds staff" on public.staff for insert to authenticated with check ((select private.is_super()) and role = 'admin');
create policy "Super admin removes staff" on public.staff for delete to authenticated using ((select private.is_super()) and role = 'admin');

-- Shop settings: printing prices and delivery fees, in Kenya shillings
create table public.settings (
  id boolean primary key default true check (id),
  print_prices jsonb not null default '{"A0":{"bw":150,"colour":150},"A1":{"bw":150,"colour":150},"A2":{"bw":150,"colour":150},"A3":{"bw":150,"colour":150},"A4":{"bw":150,"colour":150}}',
  cbd_fee integer not null default 0 check (cbd_fee >= 0),
  country_fee integer not null default 500 check (country_fee >= 0),
  updated_at timestamptz not null default now()
);
insert into public.settings default values;
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
grant select on public.settings to anon, authenticated;
grant update (print_prices, cbd_fee, country_fee) on public.settings to authenticated;
grant all on public.settings to service_role;
create policy "Anyone can read settings" on public.settings for select to anon, authenticated using (true);
create policy "Admins change settings" on public.settings for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create trigger settings_touch before update on public.settings for each row execute function private.touch();

-- Orders can be for plans or for printing, and printing can be delivered
alter table public.orders
  add column kind text not null default 'plans' check (kind in ('plans','print')),
  add column stage text not null default 'new' check (stage in ('new','printing','sent','done')),
  add column delivery text check (delivery in ('pickup','cbd','country')),
  add column delivery_fee integer not null default 0 check (delivery_fee >= 0),
  add column address text,
  add column note text;
create index on public.orders (lower(email));

create table public.print_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  filename text not null,
  storage_path text not null,
  pages integer not null check (pages > 0),
  copies integer not null check (copies between 1 and 500),
  size text not null check (size in ('A0','A1','A2','A3','A4')),
  colour boolean not null default false,
  sheet_price integer not null check (sheet_price > 0),
  price integer not null check (price > 0)
);
create index on public.print_items(order_id);
alter table public.print_items enable row level security;
revoke all on public.print_items from anon, authenticated;
grant select on public.print_items to authenticated;
grant all on public.print_items to service_role;

-- Buyers see orders made with their own, confirmed email. Staff see all of them.
revoke select on public.orders from authenticated;
grant select (id, token, number, reference, email, name, phone, total, status, channel, created_at, paid_at, delivered_at, kind, stage, delivery, delivery_fee, address, note) on public.orders to authenticated;
grant update (stage, delivered_at) on public.orders to authenticated;
drop policy "Admins read orders" on public.orders;
create policy "Buyers read their orders, staff read all" on public.orders for select to authenticated
  using (lower(email) = (select private.my_email()) or (select private.is_admin()));
drop policy "Admins read order items" on public.order_items;
create policy "Order items follow the order" on public.order_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));
create policy "Print items follow the order" on public.print_items for select to authenticated using (exists (select 1 from public.orders o where o.id = order_id));

-- Sign-in codes sent, to stop anyone flooding an inbox
create table public.code_requests (id bigint generated always as identity primary key, email text not null, ip_hash text not null, created_at timestamptz not null default now());
create index on public.code_requests (email, created_at);
create index on public.code_requests (ip_hash, created_at);
alter table public.code_requests enable row level security;
revoke all on public.code_requests from anon, authenticated;
grant all on public.code_requests to service_role;

-- Private bucket for drawings that customers send to be printed
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('prints', 'prints', false, 26214400, array['application/pdf']);
create policy "Admins read print files" on storage.objects for select to authenticated using (bucket_id = 'prints' and (select private.is_admin()));
create policy "Admins delete print files" on storage.objects for delete to authenticated using (bucket_id = 'prints' and (select private.is_admin()));

update public.products set active = false where id = 6027;
