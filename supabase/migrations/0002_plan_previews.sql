-- Blurred pictures of each plan, safe to show before payment.
alter table public.products add column preview_at timestamptz;
comment on column public.products.preview_at is 'When the blurred preview was made. Empty means there is none to show.';
grant update (preview_at) on public.products to authenticated;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('previews', 'previews', true, 1048576, array['image/jpeg']);
create policy "Admins see previews" on storage.objects for select to authenticated using (bucket_id = 'previews' and (select private.is_admin()));
create policy "Admins add previews" on storage.objects for insert to authenticated with check (bucket_id = 'previews' and (select private.is_admin()));
create policy "Admins replace previews" on storage.objects for update to authenticated using (bucket_id = 'previews' and (select private.is_admin())) with check (bucket_id = 'previews' and (select private.is_admin()));
