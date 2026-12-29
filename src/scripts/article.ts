// Brings in edits made in the admin after the site was built. On the "not found" page it can show a brand new post.
import { day, decorate, minutes } from '../lib/article';
const live = document.getElementById('live'); const box = document.getElementById('article');
export async function fresh(onNew?: (found: boolean) => void) {
  if (!live) return; const { u, k, at } = JSON.parse(live.textContent!); const slug = location.pathname.replace(/^\/|\/$/g, '');
  if (!/^[a-z0-9-]{1,120}$/.test(slug)) return onNew?.(false);
  try {
    const r = await fetch(`${u}/rest/v1/content?slug=eq.${slug}&select=title,seo_title,description,image,body,updated_at${onNew ? '' : `&updated_at=gt.${new Date(at).toISOString()}`}`, { headers: { apikey: k } }); const [e] = r.ok ? await r.json() : []; if (!e) return onNew?.(false);
    const { default: purify } = await import('dompurify'); const { html, toc } = decorate(e.body); const $$ = <T extends HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];
    document.title = e.seo_title || e.title; $$('[data-title]').forEach((x) => (x.textContent = e.title)); $$('[data-body]').forEach((x) => (x.innerHTML = purify.sanitize(html))); $$('[data-when]').forEach((x) => (x.textContent = `Updated ${day(e.updated_at)}`)); $$('[data-min]').forEach((x) => (x.textContent = `${minutes(e.body)} min read`));
    $$<HTMLImageElement>('[data-hero]').forEach((x) => { x.hidden = !e.image; if (e.image) x.src = (/^https:/.test(e.image) ? e.image : `/images/${e.image}`) + '.webp'; });
    $$('[data-toc]').forEach((n) => { n.hidden = toc.length < 3; n.querySelector('ul')!.replaceChildren(...toc.map((t) => { const li = document.createElement('li'); const a = document.createElement('a'); a.href = `#${t.id}`; a.textContent = t.t; li.append(a); return li; })); });
    $$<HTMLAnchorElement>('[data-wa-share]').forEach((a) => (a.href = `https://wa.me/?text=${encodeURIComponent(`${e.title} ${location.origin}/${slug}/`)}`)); $$<HTMLAnchorElement>('[data-fb-share]').forEach((a) => (a.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${location.origin}/${slug}/`)}`));
    onNew?.(true);
  } catch { onNew?.(false); }
}
if (live && !document.getElementById('lost') && (box || document.querySelector('[data-body]'))) fresh();
