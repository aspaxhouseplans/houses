-- Aspax House Plans shop: catalogue, orders and private plan files.
create schema if not exists private;

create table public.products (
  id integer primary key,
  slug text not null unique,
  name text not null,
  kind text not null default 'plan' check (kind in ('plan','bundle','outbuilding','service')),
  price integer not null check (price > 0),
  regular_price integer check (regular_price is null or regular_price > price),
  active boolean not null default true,
  file_ready boolean not null default false,
  updated_at timestamptz not null default now()
);
comment on column public.products.price is 'Whole Kenya shillings. This is the price that is charged.';

create table public.product_files (
  id bigint generated always as identity primary key,
  product_id integer not null references public.products(id) on delete cascade,
  label text not null,
  filename text,
  source_url text,
  storage_path text,
  size_bytes bigint,
  uploaded_at timestamptz
);
create index on public.product_files(product_id);
comment on table public.product_files is 'Private. storage_path is empty until the PDF is uploaded to the plans bucket. Several products may share one PDF.';

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  token uuid not null unique default gen_random_uuid(),
  number bigint generated always as identity (start with 1001) unique,
  reference text not null unique,
  email text not null,
  name text not null,
  phone text not null,
  total integer not null check (total > 0),
  status text not null default 'pending' check (status in ('pending','paid','failed')),
  channel text,
  ip_hash text,
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  delivered_at timestamptz
);
create index on public.orders(created_at desc);
create index on public.orders(ip_hash, created_at);

create table public.order_items (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id integer not null references public.products(id),
  name text not null,
  price integer not null
);
create index on public.order_items(order_id);
create index on public.order_items(product_id);

-- Who may open the admin page. Held in a schema the API does not expose.
create table private.admins (email text primary key check (email = lower(email)));
insert into private.admins values ('aspaxhouseplans@gmail.com');
alter table private.admins enable row level security;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u join private.admins a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function private.is_admin() from public;
grant usage on schema private to authenticated;
grant execute on function private.is_admin() to authenticated;

-- A plan is ready to download when every file listed for it has been uploaded.
create function private.refresh_file_ready() returns trigger
language plpgsql security definer set search_path = '' as $$
declare pid integer;
begin
  foreach pid in array array_remove(array[
    case when tg_op <> 'INSERT' then old.product_id end,
    case when tg_op <> 'DELETE' then new.product_id end], null) loop
    update public.products p set file_ready =
      exists (select 1 from public.product_files f where f.product_id = pid)
      and not exists (select 1 from public.product_files f where f.product_id = pid and f.storage_path is null)
    where p.id = pid;
  end loop;
  return null;
end $$;
create trigger product_files_ready after insert or update or delete on public.product_files
  for each row execute function private.refresh_file_ready();

create function private.touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger products_touch before update on public.products
  for each row execute function private.touch();

alter table public.products enable row level security;
alter table public.product_files enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

revoke all on public.products, public.product_files, public.orders, public.order_items from anon, authenticated;
grant select on public.products to anon, authenticated;
grant update (price, regular_price, active, name) on public.products to authenticated;
grant select, insert, update, delete on public.product_files to authenticated;
grant select on public.orders, public.order_items to authenticated;
grant update (delivered_at) on public.orders to authenticated;
grant all on public.products, public.product_files, public.orders, public.order_items to service_role;

create policy "Anyone can see plans on sale" on public.products for select to anon using (active);
create policy "Shoppers and admins see plans" on public.products for select to authenticated using (active or (select private.is_admin()));
create policy "Admins edit products" on public.products for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins manage files" on public.product_files for all to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins read orders" on public.orders for select to authenticated using ((select private.is_admin()));
create policy "Admins mark orders delivered" on public.orders for update to authenticated using ((select private.is_admin())) with check ((select private.is_admin()));
create policy "Admins read order items" on public.order_items for select to authenticated using ((select private.is_admin()));

-- Private bucket: PDFs are only reachable through short-lived links made after payment.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('plans', 'plans', false, 52428800, array['application/pdf']);
create policy "Admins read plan files" on storage.objects for select to authenticated using (bucket_id = 'plans' and (select private.is_admin()));
create policy "Admins upload plan files" on storage.objects for insert to authenticated with check (bucket_id = 'plans' and (select private.is_admin()));
create policy "Admins replace plan files" on storage.objects for update to authenticated using (bucket_id = 'plans' and (select private.is_admin())) with check (bucket_id = 'plans' and (select private.is_admin()));
create policy "Admins delete plan files" on storage.objects for delete to authenticated using (bucket_id = 'plans' and (select private.is_admin()));
