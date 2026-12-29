-- Category, tags, author, search settings and page type for posts and pages
alter table public.content add column meta jsonb not null default '{}' check (jsonb_typeof(meta) = 'object');
-- A publish date in the future schedules a post: only staff see it until then
alter policy "Anyone reads published content" on public.content using (status = 'published' and published_at <= now());
alter policy "Readers see published, staff see all" on public.content using ((status = 'published' and published_at <= now()) or (select private.is_admin()));
