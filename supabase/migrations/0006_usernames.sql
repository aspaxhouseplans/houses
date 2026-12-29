-- A username people can sign in with instead of their email. Only the owner can read or change it.
create table public.profiles (
  id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  username text unique check (username ~ '^[a-z0-9_]{3,20}$' and username not in ('admin','administrator','aspax','aspaxhouseplans','support','help','staff','root','owner','superadmin')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant insert (username), update (username) on public.profiles to authenticated;
grant all on public.profiles to service_role;
create policy "People see their own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "People make their own profile" on public.profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "People change their own profile" on public.profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
