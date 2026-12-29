// Blog posts and pages: list, bulk actions and the editing screen.
import { $, btn, chooser, db, el, first as top, leave, slice, link, pic, picture, row, say, sure, ticks, when } from './dash';
import { slugify } from '../lib/article';
import type { Writer } from './editor';
interface Entry { id: number; type: 'post' | 'page'; slug: string; title: string; seo_title: string; description: string; image: string | null; body: string; status: 'draft' | 'published' | 'trash'; published_at: string; updated_at: string; own?: boolean }
let first: { content: any[]; products: any[] } | null = null; let list: Entry[] = [];
export const original = async () => (first ??= await fetch('/site-content.json').then((r) => { if (!r.ok) throw new Error('The site files did not load. Refresh the page.'); return r.json(); }));
const nai = (d: string) => new Date(d.replace(' ', 'T') + '+03:00').toISOString(); const TAKEN = /^(shop|blogs|product|checkout|order|compare|admin|account|contact-us|custom-floor-plan-design|blueprint-printing-services-in-kenya|images|brands|404)$/;

async function load() {
  const [base, { data, error }, { data: gone }] = await Promise.all([original(), db.from('content').select('*').order('published_at', { ascending: false }), db.from('content_hidden').select('id')]); if (error) throw new Error(error.message);
  const have = new Set(data.map((d) => d.id)); const off = new Set((gone ?? []).map((g) => g.id)); const own = new Set(base.content.map((c: any) => c.id));
  list = [...data.map((d) => ({ ...d, own: own.has(d.id) })), ...base.content.filter((c: any) => !have.has(c.id) && !off.has(c.id)).map((c: any): Entry => ({ id: c.id, type: c.type, slug: c.slug, title: c.title, seo_title: '', description: c.description ?? '', image: c.image, body: c.body, status: 'published', published_at: nai(c.date), updated_at: nai(c.modified), own: true }))].sort((a, b) => b.published_at.localeCompare(a.published_at));
}
const bare = ({ own: _o, updated_at: _u, ...e }: Entry) => e;
const mark = (s: string) => (s === 'published' ? el('span', 'Published', 'chip ok') : s === 'draft' ? el('span', 'Draft', 'chip go') : el('span', 'In the bin', 'chip no'));

async function setStatus(ids: string[], status: Entry['status'], done: string, type: string) {
  const rows = list.filter((e) => ids.includes(String(e.id))).map((e) => ({ ...bare(e), status })); const { data, error } = await db.from('content').upsert(rows).select('id'); if (error || !data?.length) return say(error?.message ?? 'Not saved. Sign in again.'); await show(type as 'post'); say(done);
}
export async function show(type: 'post' | 'page') {
  const v = type === 'post' ? 'blog' : 'pages'; const t = $(`${v}-list`); try { await load(); } catch (e) { return say((e as Error).message); }
  const f = $<HTMLSelectElement>(`${v}-s`), q = $<HTMLInputElement>(`${v}-q`); const word = type === 'post' ? 'post' : 'page';
  const draw = () => {
    const all = list.filter((e) => e.type === type); const rows = all.filter((e) => (f.value ? e.status === f.value : e.status !== 'trash') && `${e.title} ${e.slug}`.toLowerCase().includes(q.value.trim().toLowerCase())); $(`${v}-n`).textContent = `${rows.length} ${rows.length === 1 ? word : word + 's'}`;
    t.replaceChildren(...(rows.length ? [row(['Title', 'Status', type === 'post' ? 'Published' : 'Address', 'Changed', ''], 'th'), ...slice(t, rows, draw, word + 's').map((e) => { const name = el('div', '', 'e-name'); if (e.image) name.append(Object.assign(new Image(), { src: pic(e.image), alt: '', width: 84, height: 56, loading: 'lazy' })); const w = el('div'); const a = link('', `#entry/${e.id}`); a.append(el('b', e.title)); w.append(a); if (type === 'post') w.append(el('small', `/${e.slug}/`)); name.append(w); const acts = el('div', '', 'acts');
      if (e.status === 'trash') acts.append(btn('Restore', () => setStatus([String(e.id)], 'draft', `"${e.title}" is back as a draft.`, type))); else { acts.append(link('Edit', `#entry/${e.id}`, 'btn sm')); if (e.status === 'published') { const o = link('View', `/${e.slug}/`, 'btn sm'); o.target = '_blank'; acts.append(o); } }
      const r = row([name, mark(e.status), type === 'post' ? when(e.published_at, false) : `/${e.slug}/`, when(e.updated_at, false), acts]); r.dataset.id = String(e.id); return r; })] : [row([el('p', `No ${word}s here.`, 'none')])]));
    if (!rows.length) return; const s = (n: number) => `${n} ${n === 1 ? word : word + 's'}`;
    ticks(t, f.value === 'trash' ? [['Restore as drafts', (ids) => setStatus(ids, 'draft', `${s(ids.length)} restored as drafts.`, type)], ['Delete for good', async (ids) => { if (!(await sure(`Delete ${s(ids.length)} for good?`, 'The text is removed and cannot be brought back.', 'Delete for good'))) return; const { data, error } = await db.from('content').delete().in('id', ids.map(Number)).select('id'); await show(type); say(error?.message ?? `${s(data?.length ?? 0)} deleted for good.`); }, 'red']]
      : [['Publish', (ids) => setStatus(ids, 'published', `${s(ids.length)} published.`, type)], ['Change to draft', (ids) => setStatus(ids, 'draft', `${s(ids.length)} changed to draft. They leave the site at the next update.`, type)], ['Delete', async (ids) => { if (await sure(`Move ${s(ids.length)} to the bin?`, 'They leave the site. You can restore them from the bin.', 'Move to the bin')) setStatus(ids, 'trash', `${s(ids.length)} moved to the bin.`, type); }, 'red']]);
  }; f.onchange = q.oninput = () => { top(t); draw(); }; draw();
}

let pen: Writer | null = null;
export async function edit(arg: string) {
  const f = $<HTMLFormElement>('entry'); pen?.destroy(); pen = null; f.hidden = true; try { await load(); } catch (e) { return say((e as Error).message); }
  const fresh = arg === 'post' || arg === 'page'; const e: Entry | undefined = fresh ? { id: 0, type: arg as 'post', slug: '', title: '', seo_title: '', description: '', image: null, body: '', status: 'draft', published_at: new Date().toISOString(), updated_at: '' } : list.find((x) => String(x.id) === arg); if (!e) return say('That page was not found. It may have been deleted.');
  const post = e.type === 'post'; $('where').textContent = fresh ? `New ${e.type}` : post ? 'Edit post' : 'Edit page'; $<HTMLAnchorElement>('en-back').href = post ? '#blog' : '#pages'; $('en-back').textContent = post ? 'Back to blog posts' : 'Back to pages'; f.hidden = false;
  const g = (n: string) => f.elements.namedItem(n) as HTMLInputElement; g('title').value = e.title; g('slug').value = e.slug; g('seo_title').value = e.seo_title; g('description').value = e.description; g('date').value = new Date(Date.parse(e.published_at) + 10800000).toISOString().slice(0, 16); $('en-date').hidden = !post;
  // The address stays fixed once a page exists, so links from Google and other sites keep working.
  g('slug').readOnly = !fresh; $('en-slug-note').textContent = fresh ? 'Made from the title. Short is better.' : 'Fixed, so links from Google keep working.';
  let image = e.image; let dirty = false; const touch = () => { dirty = true; $('en-state').textContent = 'Not saved yet'; }; leave.ok = () => !dirty || confirm('Leave without saving your changes?'); onbeforeunload = () => (dirty ? '' : undefined);
  const cover = () => { const b = $('en-image'); b.replaceChildren(); if (image) b.append(Object.assign(new Image(), { src: pic(image), alt: 'Main picture' })); const a = el('div', '', 'acts'); a.append(chooser(image ? 'Change picture' : 'Choose picture', async ([x]) => { say('Uploading the picture…'); try { image = await picture(x); touch(); cover(); say(''); } catch (err) { say((err as Error).message); } })); if (image) a.append(btn('Remove', () => { image = null; touch(); cover(); }, 'link')); b.append(a); }; cover();
  const seo = () => { const t = g('seo_title').value || g('title').value, d = g('description').value; $('sn-t').textContent = t || 'Title'; $('sn-u').textContent = `aspaxhouseplans.com/${g('slug').value}`; $('sn-d').textContent = d || 'Add a short summary. Google often shows it under the title.'; $('en-tn').textContent = `${t.length} of about 60 characters`; $('en-dn').textContent = `${d.length} of about 155 characters`; $('en-tn').classList.toggle('no', t.length > 65); $('en-dn').classList.toggle('no', d.length > 165); };
  let hand = !fresh; f.oninput = (x) => { const n = (x.target as HTMLInputElement).name; if (!n) return; if (n === 'slug') hand = true; if (n === 'title' && !hand) g('slug').value = slugify(g('title').value); touch(); seo(); }; seo();
  const { writer } = await import('./editor'); pen = writer($('en-body'), e.body, touch);
  $('en-state').replaceChildren(fresh ? 'New' : mark(e.status)); $('en-pub').textContent = e.status === 'published' ? 'Save and update' : 'Publish'; $('en-draft').textContent = e.status === 'published' ? 'Change to draft' : 'Save draft'; $('en-del').hidden = fresh; const v = $<HTMLAnchorElement>('en-view'); v.hidden = e.status !== 'published'; v.href = `/${e.slug}/`;
  const save = async (status: Entry['status'], b: HTMLElement) => {
    const title = g('title').value.trim(), slug = slugify(g('slug').value || title); if (!title) { g('title').focus(); return say('Give it a title first.'); } if (!slug) { g('slug').focus(); return say('Give it an address first.'); } if (fresh && (TAKEN.test(slug) || list.some((x) => x.slug === slug))) { g('slug').focus(); return say(`The address /${slug}/ is already used. Choose another.`); }
    const body = pen!.html(); if (status === 'published' && body.replace(/<[^>]*>/g, '').trim().length < 20 && !e.own) return say('Write something before you publish.');
    b.setAttribute('disabled', ''); const data = { ...(fresh ? {} : { id: e.id }), type: e.type, slug: fresh ? slug : e.slug, title, seo_title: g('seo_title').value.trim(), description: g('description').value.trim(), image, body, status, published_at: new Date(g('date').value + ':00+03:00').toISOString() };
    const { data: out, error } = await (fresh ? db.from('content').insert(data) : db.from('content').upsert(data)).select('id').single(); b.removeAttribute('disabled'); if (error) return say(error.code === '23505' ? 'That address is already used. Choose another.' : `Not saved: ${error.message}`);
    dirty = false; const done = status === 'published' ? (post ? 'Published. Readers can open it now.' : 'Published.') : status === 'trash' ? 'Moved to the bin.' : 'Saved as a draft. Only staff can see it.'; if (status === 'trash') { location.hash = post ? '#blog' : '#pages'; setTimeout(() => say(done), 600); return; } if (fresh) { location.hash = `#entry/${out.id}`; setTimeout(() => say(done), 900); } else { await edit(String(e.id)); say(done); }
  };
  $('en-pub').onclick = (x) => save('published', x.currentTarget as HTMLElement); $('en-draft').onclick = (x) => save('draft', x.currentTarget as HTMLElement); $('en-del').onclick = async (x) => { const b = x.currentTarget as HTMLElement; if (await sure(`Move "${e.title}" to the bin?`, 'It leaves the site. You can restore it from the bin.', 'Move to the bin')) save('trash', b); };
}
