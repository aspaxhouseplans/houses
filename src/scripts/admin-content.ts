// Blog posts and pages: list, bulk actions and the editing screen.
import { $, btn, db, el, first as top, leave, name as called, slice, link, pic, row, say, spot, sure, ticks, when } from './dash';
import { count, dot, tags, zone } from './admin-form';
import { slugify } from '../lib/article';
import type { Writer } from './editor';
interface Meta { category?: string; tags?: string[]; author?: string; noindex?: boolean; seo_description?: string; kind?: string }
interface Entry { id: number; type: 'post' | 'page'; slug: string; title: string; seo_title: string; description: string; image: string | null; body: string; status: 'draft' | 'published' | 'trash'; published_at: string; updated_at: string; meta: Meta; own?: boolean }
let first: { content: any[]; products: any[]; images: string[] } | null = null; let list: Entry[] = [];
export const original = async () => (first ??= await fetch('/site-content.json').then((r) => { if (!r.ok) throw new Error('The site files did not load. Refresh the page.'); return r.json(); }));
const nai = (d: string) => new Date(d.replace(' ', 'T') + '+03:00').toISOString(); const TAKEN = /^(shop|blogs|product|checkout|order|compare|admin|account|contact-us|custom-floor-plan-design|blueprint-printing-services-in-kenya|images|brands|404)$/;

async function load() {
  const [base, { data, error }, { data: gone }] = await Promise.all([original(), db.from('content').select('*').order('published_at', { ascending: false }), db.from('content_hidden').select('id')]); if (error) throw new Error(error.message);
  const have = new Set(data.map((d) => d.id)); const off = new Set((gone ?? []).map((g) => g.id)); const own = new Set(base.content.map((c: any) => c.id));
  list = [...data.map((d) => ({ ...d, own: own.has(d.id) })), ...base.content.filter((c: any) => !have.has(c.id) && !off.has(c.id)).map((c: any): Entry => ({ id: c.id, type: c.type, slug: c.slug, title: c.title, seo_title: c.seoTitle ?? '', description: c.description ?? '', image: c.image, body: c.body, status: 'published', published_at: nai(c.date), updated_at: nai(c.modified), meta: {}, own: true }))].sort((a, b) => b.published_at.localeCompare(a.published_at));
}
const bare = ({ own: _o, updated_at: _u, ...e }: Entry) => e;
const later = (e: Entry) => e.status === 'published' && Date.parse(e.published_at) > Date.now();
const mark = (e: Entry) => later(e) ? el('span', 'Scheduled', 'chip go') : mark1(e.status);
const mark1 = (s: string) => (s === 'published' ? el('span', 'Published', 'chip ok') : s === 'draft' ? el('span', 'Draft', 'chip go') : el('span', 'In the bin', 'chip no'));

async function setStatus(ids: string[], status: Entry['status'], done: string, type: string) {
  const rows = list.filter((e) => ids.includes(String(e.id))).map((e) => ({ ...bare(e), status })); const { data, error } = await db.from('content').upsert(rows).select('id'); if (error || !data?.length) return say(error?.message ?? 'Not saved. Sign in again.'); await show(type as 'post'); say(done);
}
export async function show(type: 'post' | 'page') {
  const v = type === 'post' ? 'blog' : 'pages'; const t = $(`${v}-list`); try { await load(); } catch (e) { return say((e as Error).message); }
  const f = $<HTMLSelectElement>(`${v}-s`), q = $<HTMLInputElement>(`${v}-q`); const word = type === 'post' ? 'post' : 'page';
  const draw = () => {
    const all = list.filter((e) => e.type === type); const rows = all.filter((e) => (f.value === 'later' ? later(e) : f.value ? e.status === f.value : e.status !== 'trash') && `${e.title} ${e.slug}`.toLowerCase().includes(q.value.trim().toLowerCase())); $(`${v}-n`).textContent = `${rows.length} ${rows.length === 1 ? word : word + 's'}`;
    t.replaceChildren(...(rows.length ? [row(['Title', 'Status', type === 'post' ? 'Published' : 'Address', 'Changed', ''], 'th'), ...slice(t, rows, draw, word + 's').map((e) => { const name = el('div', '', 'e-name'); if (e.image) name.append(Object.assign(new Image(), { src: pic(e.image), alt: '', width: 84, height: 56, loading: 'lazy' })); const w = el('div'); const a = link('', `#entry/${e.id}`); a.append(el('b', e.title)); w.append(a); if (type === 'post') w.append(el('small', [e.meta?.category, `/${e.slug}/`].filter(Boolean).join(', '))); name.append(w); const acts = el('div', '', 'acts');
      if (e.status === 'trash') acts.append(btn('Restore', () => setStatus([String(e.id)], 'draft', `"${e.title}" is back as a draft.`, type))); else { acts.append(link('Edit', `#entry/${e.id}`, 'btn sm')); if (e.status === 'published' && !later(e)) { const o = link('View', `/${e.slug}/`, 'btn sm'); o.target = '_blank'; acts.append(o); } }
      const r = row([name, mark(e), type === 'post' ? when(e.published_at, false) : `/${e.slug}/`, when(e.updated_at, false), acts]); r.dataset.id = String(e.id); return r; })] : [row([el('p', `No ${word}s here.`, 'none')])]));
    if (!rows.length) return; const s = (n: number) => `${n} ${n === 1 ? word : word + 's'}`;
    ticks(t, f.value === 'trash' ? [['Restore as drafts', (ids) => setStatus(ids, 'draft', `${s(ids.length)} restored as drafts.`, type)], ['Delete for good', async (ids) => { if (!(await sure(`Delete ${s(ids.length)} for good?`, 'The text is removed and cannot be brought back.', 'Delete for good'))) return; const { data, error } = await db.from('content').delete().in('id', ids.map(Number)).select('id'); await show(type); say(error?.message ?? `${s(data?.length ?? 0)} deleted for good.`); }, 'red']]
      : [['Publish', (ids) => setStatus(ids, 'published', `${s(ids.length)} published.`, type)], ['Change to draft', (ids) => setStatus(ids, 'draft', `${s(ids.length)} changed to draft. They leave the site at the next update.`, type)], ['Delete', async (ids) => { if (await sure(`Move ${s(ids.length)} to the bin?`, 'They leave the site. You can restore them from the bin.', 'Move to the bin')) setStatus(ids, 'trash', `${s(ids.length)} moved to the bin.`, type); }, 'red']]);
  }; f.onchange = q.oninput = () => { top(t); draw(); }; draw();
}

let pen: Writer | null = null; const HOST = 'www.aspaxhouseplans.com/'; const TEAM = 'Aspax team';
const today = (d = new Date()) => new Date(d.getTime() + 10800000).toISOString().slice(0, 10);
export async function edit(arg: string) {
  const f = $<HTMLFormElement>('entry'); pen?.destroy(); pen = null; f.hidden = true; try { await load(); } catch (e) { return say((e as Error).message); }
  const fresh = arg === 'post' || arg === 'page'; const e: Entry | undefined = fresh ? { id: 0, type: arg as 'post', slug: '', title: '', seo_title: '', description: '', image: null, body: '', status: 'published', published_at: new Date().toISOString(), updated_at: '', meta: {} } : list.find((x) => String(x.id) === arg); if (!e) return say('That page was not found. It may have been deleted.');
  const post = e.type === 'post', word = post ? 'post' : 'page', home = post ? '#blog' : '#pages'; const m = e.meta ?? {}; f.hidden = false; if (!fresh) spot(home.slice(1)); called(`${fresh ? 'Add' : 'Edit'} ${word}`);
  $('en-h').textContent = `${fresh ? 'Add' : 'Edit'} ${post ? 'blog post' : 'page'}`; $('en-list').textContent = post ? 'Blog' : 'Pages'; $('en-c').textContent = $('en-h').textContent; $('en-h2').textContent = post ? 'Post details' : 'Page details'; $('en-tl').textContent = post ? 'Post title' : 'Page title'; $('en-sn').textContent = post ? 'One or two sentences, shown on the blog list and in search results.' : 'One or two sentences, shown in search results.';
  for (const i of ['en-back', 'en-list', 'en-cancel']) $<HTMLAnchorElement>(i).href = home; f.querySelectorAll<HTMLElement>('[data-post]').forEach((x) => (x.hidden = !post)); f.querySelectorAll<HTMLElement>('[data-page]').forEach((x) => (x.hidden = post));
  const g = (n: string) => f.elements.namedItem(n) as HTMLInputElement; const first = today(new Date(e.published_at));
  g('title').value = e.title; g('slug').value = e.slug; g('seo_title').value = e.seo_title; g('description').value = e.description; g('seo_description').value = m.seo_description ?? ''; g('noindex').checked = !!m.noindex; g('category').value = m.category ?? ''; g('kind').value = m.kind ?? ''; g('author').value = m.author ?? TEAM; g('date').value = first; g('status').value = e.status === 'published' ? 'published' : 'draft';
  $('en-cats').replaceChildren(...[...new Set(['Building costs', 'Materials', 'House plans', 'Permits and approvals', 'Building tips', ...list.map((x) => x.meta?.category ?? '')])].filter(Boolean).map((x) => Object.assign(document.createElement('option'), { value: x })));
  // The address stays fixed once a page exists, so links from Google and other sites keep working.
  g('slug').readOnly = !fresh; $('en-slug-note').textContent = fresh ? 'Made from the title. Short is better.' : 'Fixed, so links from Google keep working.';
  let image = e.image; let dirty = false; const touch = () => { dirty = true; paint(); }; leave.ok = () => !dirty || confirm('Leave without saving your changes?'); onbeforeunload = () => (dirty ? '' : undefined);
  const cover = () => { const b = $('en-image'); const z = zone(false, ([x]) => { image = x; touch(); cover(); }); if (!image) return b.replaceChildren(z); const a = el('div', '', 'z-one'); a.append(Object.assign(new Image(), { src: pic(image), alt: 'Cover picture' }), btn('Remove', () => { image = null; touch(); cover(); }, 'btn sm red')); b.replaceChildren(a, z); }; cover();
  const labels = tags($('en-tags'), m.tags ?? [], touch);
  /** Midnight does not matter to readers, so a new date goes live at 6 in the morning, Nairobi time. */
  const goes = () => { const d = g('date').value; return d === first && !fresh ? e.published_at : d === today() ? new Date().toISOString() : new Date(`${d}T06:00:00+03:00`).toISOString(); };
  const paint = () => {
    const on = g('status').value === 'published', wait = on && g('date').value > today(); dot($('en-dot'), wait ? 'wait' : on ? 'on' : ''); $('en-state').textContent = dirty ? 'You have changes that are not saved.' : fresh ? `This ${word} is not saved yet.` : e.status === 'trash' ? 'In the bin.' : later(e) ? `Goes live ${when(e.published_at)}.` : e.status === 'published' ? 'Live on the site.' : 'Draft. Only staff can see it.';
    $('en-dnote').textContent = wait ? 'Goes live on this day at 6 in the morning.' : 'Today publishes straight away. Choose a later date to schedule it.'; $('en-pub').textContent = !on ? 'Save draft' : wait ? `Schedule ${word}` : !fresh && e.status === 'published' ? 'Save changes' : `Publish ${word}`;
    const t = g('seo_title').value || g('title').value, d = g('seo_description').value || g('description').value; g('seo_title').placeholder = g('title').value; g('seo_description').placeholder = g('description').value; $('sn-t').textContent = t || 'Title'; $('sn-u').textContent = HOST + g('slug').value; $('sn-d').textContent = d || 'Add a short summary. Google often shows it under the title.'; count(g('seo_title'), $('en-tn'), 60, () => g('title').value); count(g('seo_description'), $('en-dn'), 155, () => g('description').value);
  };
  let hand = !fresh; f.oninput = (x) => { const n = (x.target as HTMLInputElement).name; if (!n) return; if (n === 'slug') hand = true; if (n === 'title' && !hand) g('slug').value = slugify(g('title').value); touch(); }; paint();
  const { writer } = await import('./editor'); pen = writer($('en-body'), e.body, touch);
  $('en-del').hidden = fresh || e.status === 'trash'; const v = $<HTMLAnchorElement>('en-view'); v.hidden = fresh || e.status !== 'published' || later(e); v.href = `/${e.slug}/`;
  const save = async (status: Entry['status'], b: HTMLElement) => {
    const title = g('title').value.trim(), slug = slugify(g('slug').value || title); if (!title) { g('title').focus(); return say('Give it a title first.'); } if (!slug) { g('slug').focus(); return say('Give it an address first.'); } if (fresh && (TAKEN.test(slug) || list.some((x) => x.slug === slug))) { g('slug').focus(); return say(`The address /${slug}/ is already used. Choose another.`); } if (!g('date').value) { g('date').focus(); return say('Choose a publish date.'); }
    const body = pen!.html(); if (status === 'published' && body.replace(/<[^>]*>/g, '').trim().length < 20 && !e.own) return say('Write something before you publish.');
    const author = g('author').value.trim(); const meta: Meta = { ...m, category: g('category').value.trim(), tags: labels(), author: author === TEAM ? '' : author, noindex: g('noindex').checked, seo_description: g('seo_description').value.trim(), kind: g('kind').value }; for (const k of Object.keys(meta) as (keyof Meta)[]) if (!meta[k] || (meta[k] as string[]).length === 0) delete meta[k];
    b.setAttribute('disabled', ''); const data = { ...(fresh ? {} : { id: e.id }), type: e.type, slug: fresh ? slug : e.slug, title, seo_title: g('seo_title').value.trim(), description: g('description').value.trim(), image, body, status, published_at: goes(), meta };
    const { data: out, error } = await (fresh ? db.from('content').insert(data) : db.from('content').upsert(data)).select('id').single(); b.removeAttribute('disabled'); if (error) return say(error.code === '23505' ? 'That address is already used. Choose another.' : `Not saved: ${error.message}`);
    dirty = false; const done = status === 'trash' ? 'Moved to the bin.' : status === 'draft' ? 'Saved as a draft. Only staff can see it.' : Date.parse(data.published_at) > Date.now() ? `Scheduled. It goes live ${when(data.published_at)}.` : 'Published. Readers can open it now.'; if (status === 'trash') { location.hash = home; setTimeout(() => say(done), 600); return; } if (fresh) { location.hash = `#entry/${out.id}`; setTimeout(() => say(done), 900); } else { await edit(String(e.id)); say(done); }
  };
  $('en-pub').onclick = (x) => save(g('status').value as 'draft', x.currentTarget as HTMLElement); $('en-del').onclick = async (x) => { const b = x.currentTarget as HTMLElement; if (await sure(`Move "${e.title}" to the bin?`, 'It leaves the site. You can restore it from the bin.', 'Move to the bin')) save('trash', b); };
}
