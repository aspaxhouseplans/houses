// House plans: list, bulk actions and the editing screen.
import { $, btn, chooser, db, el, first, ksh, leave, slice, link, pic, picture, row, say, sure, ticks } from './dash';
import { original } from './admin-content';
import { slugify } from '../lib/article';
import type { Writer } from './editor';
let list: any[] = [];
const FIELDS = ['beds', 'baths', 'storeys', 'area'] as const; const blank = { beds: null, baths: null, storeys: null, area: null, images: [], styles: [], description: '', seoTitle: '', metaDescription: '', boq: false, sheets: [], materials: {} };
async function load() {
  const [base, { data, error }] = await Promise.all([original(), db.from('products').select('*, product_files(id, label, filename, storage_path)').order('id', { ascending: false })]); if (error) throw new Error(error.message); const by = new Map(base.products.map((p: any) => [p.id, p]));
  list = data.map((d: any) => { const b: any = by.get(d.id) ?? {}; return { ...d, info: { ...blank, ...b, ...d.details } }; }).filter((p: any) => p.kind !== 'service');
}
async function change(ids: string[], v: object, done: string) { const { data, error } = await db.from('products').update(v).in('id', ids.map(Number)).select('id'); if (error || !data?.length) return say(error?.message ?? 'Not saved. Sign in again.'); await show(); say(done); }
const plans = (n: number) => `${n} ${n === 1 ? 'plan' : 'plans'}`;

/** Deletes plans that were never sold. Sold ones are only taken off sale, so past buyers keep their downloads. */
async function remove(ids: string[]) {
  if (!(await sure(`Delete ${plans(ids.length)}?`, 'The plan, its page and its PDF are removed and cannot be brought back. Plans that someone has ordered are taken off sale instead, so buyers keep their downloads.', 'Delete'))) return false;
  let gone = 0; const kept: string[] = [], errors: string[] = [];
  for (const id of ids) { const p = list.find((x) => String(x.id) === id); const { data, error } = await db.from('products').delete().eq('id', Number(id)).select('id'); if (error?.code === '23503') { const { error: e2 } = await db.from('products').update({ active: false }).eq('id', Number(id)); e2 ? errors.push(e2.message) : kept.push(p?.name ?? id); continue; } if (error || !data?.length) { errors.push(error?.message ?? 'Sign in again'); continue; } gone++; const files = (p?.product_files ?? []).map((f: any) => f.storage_path).filter(Boolean); if (files.length) await db.storage.from('plans').remove(files); }
  const msg = [gone && `${plans(gone)} deleted.`, kept.length && `${plans(kept.length)} had orders, so ${kept.length === 1 ? 'it was' : 'they were'} taken off sale instead: ${kept.join(', ')}.`, errors.length && `Not deleted: ${errors[0]}`].filter(Boolean).join('\n'); return msg;
}
export async function show() {
  try { await load(); } catch (e) { return say((e as Error).message); } const q = $<HTMLInputElement>('pl-q'), s = $<HTMLSelectElement>('pl-s'); const t = $('pl-list');
  const draw = () => {
    const rows = list.filter((p) => (!s.value || (s.value === 'on' ? p.active : s.value === 'off' ? !p.active : !p.file_ready)) && `${p.id} ${p.name}`.toLowerCase().includes(q.value.trim().toLowerCase())); $('pl-n').textContent = plans(rows.length);
    t.replaceChildren(...(rows.length ? [row(['Plan', 'Price', 'On sale', 'PDF', ''], 'th'), ...slice(t, rows, draw, 'plans').map((p) => { const name = el('div', '', 'e-name'); if (p.info.images[0]) name.append(Object.assign(new Image(), { src: pic(p.info.images[0]), alt: '', width: 84, height: 56, loading: 'lazy' })); const w = el('div'); const a = link('', `#plan/${p.id}`); a.append(el('b', p.name)); w.append(a, el('small', [`Plan ${p.id}`, p.info.beds && `${p.info.beds} bedroom`, p.info.area && `${p.info.area} m²`].filter(Boolean).join(', '))); name.append(w);
      const price = [el('span', ksh(p.price), 'nw')]; if (p.regular_price) price.push(el('small', `was ${ksh(p.regular_price)}`)); const acts = el('div', '', 'acts'); acts.append(link('Edit', `#plan/${p.id}`, 'btn sm')); if (p.active) { const v = link('View', `/product/${p.slug}/`, 'btn sm'); v.target = '_blank'; acts.append(v); }
      const r = row([name, price, p.active ? el('span', 'On sale', 'chip ok') : el('span', 'Off sale', 'chip'), p.file_ready ? el('span', 'Ready', 'chip ok') : el('span', 'Missing', 'chip no'), acts]); r.dataset.id = String(p.id); return r; })] : [row([el('p', 'No plans here.', 'none')])]));
    if (rows.length) ticks(t, [['Put on sale', (ids) => change(ids, { active: true }, `${plans(ids.length)} on sale.`)], ['Take off sale', (ids) => change(ids, { active: false }, `${plans(ids.length)} taken off sale.`)], ['Delete', async (ids) => { const m = await remove(ids); if (m !== false) { await show(); say(m); } }, 'red']]);
  }; q.oninput = s.onchange = () => { first(t); draw(); }; draw();
}

let pen: Writer | null = null;
export async function edit(arg: string) {
  const f = $<HTMLFormElement>('plan'); pen?.destroy(); pen = null; f.hidden = true; try { await load(); } catch (e) { return say((e as Error).message); }
  const fresh = arg === 'new'; const p = fresh ? { id: 0, name: '', slug: '', kind: 'plan', price: '', regular_price: null, active: false, details: {}, info: { ...blank }, product_files: [] } : list.find((x) => String(x.id) === arg); if (!p) return say('That plan was not found. It may have been deleted.');
  $('where').textContent = fresh ? 'New plan' : `Edit plan ${p.id}`; f.hidden = false; const g = (n: string) => f.elements.namedItem(n) as HTMLInputElement;
  g('name').value = p.name; g('price').value = p.price; g('regular').value = p.regular_price ?? ''; g('kind').value = p.kind; g('active').checked = p.active; g('boq').checked = p.info.boq; for (const k of FIELDS) g(k).value = p.info[k] ?? ''; g('seoTitle').value = p.info.seoTitle ?? ''; g('metaDescription').value = p.info.metaDescription ?? ''; f.querySelectorAll<HTMLInputElement>('[name=styles]').forEach((c) => (c.checked = p.info.styles.includes(c.value)));
  let pics: string[] = [...p.info.images]; let dirty = false; const touch = () => { dirty = true; $('pl-state').textContent = 'Not saved yet'; }; leave.ok = () => !dirty || confirm('Leave without saving your changes?'); onbeforeunload = () => (dirty ? '' : undefined); f.oninput = (e) => { if ((e.target as HTMLInputElement).name) touch(); };
  const gallery = () => { $('pl-pics').replaceChildren(...pics.map((i, n) => { const b = el('figure'); b.append(Object.assign(new Image(), { src: pic(i), alt: `Picture ${n + 1}` })); const a = el('figcaption'); if (n) a.append(btn('Make first', () => { pics = [i, ...pics.filter((x) => x !== i)]; touch(); gallery(); }, 'link')); else a.append(el('b', 'Main picture')); a.append(btn('Remove', () => { pics = pics.filter((x) => x !== i); touch(); gallery(); }, 'link')); b.append(a); return b; }), chooser('Add pictures', async (fs) => { for (const x of fs) { say(`Uploading ${x.name}…`); try { pics.push(await picture(x)); touch(); gallery(); say(''); } catch (e) { say(`${x.name}: ${(e as Error).message}`); break; } } }, 'btn', true)); }; gallery();
  const { writer } = await import('./editor'); pen = writer($('pl-body'), p.info.description ?? '', touch);
  $('pl-state').replaceChildren(fresh ? 'New plan' : p.active ? el('span', 'On sale', 'chip ok') : el('span', 'Off sale', 'chip')); $('pl-del').hidden = fresh; const fl = $('pl-files'); fl.replaceChildren(...(fresh ? [el('p', 'Save the plan first, then add its PDF.', 'note')] : p.product_files.map((x: any) => el('p', `${x.label}: ${x.storage_path ? 'uploaded' : 'missing'}`)).concat(link('Upload or change PDFs', '#files', 'btn sm'))));
  f.onsubmit = async (ev) => {
    ev.preventDefault(); const num = (k: string) => (g(k).value ? Number(g(k).value) : null); const price = num('price'), regular = num('regular'); const name = g('name').value.trim(); if (name.length < 5) { g('name').focus(); return say('Give the plan a name.'); } if (!price || price < 1) { g('price').focus(); return say('Enter a price above zero.'); } if (regular !== null && regular <= price) { g('regular').focus(); return say('The old price must be higher than the price. Clear it if there is no discount.'); } if (g('active').checked && !pics.length) return say('Add at least one picture before you put the plan on sale.');
    const b = $<HTMLButtonElement>('pl-save'); b.disabled = true; const details: any = { ...p.details, images: pics, description: pen!.html(), seoTitle: g('seoTitle').value.trim(), metaDescription: g('metaDescription').value.trim(), boq: g('boq').checked, styles: [...f.querySelectorAll<HTMLInputElement>('[name=styles]:checked')].map((c) => c.value).concat(p.info.styles.filter((x: string) => !f.querySelector(`[name=styles][value="${x}"]`))) }; for (const k of FIELDS) details[k] = num(k);
    const v: any = { name, price, regular_price: regular, kind: g('kind').value, active: g('active').checked, details }; let id = p.id, error;
    if (fresh) { const r = await db.from('products').insert({ ...v, slug: `${slugify(name)}-${Date.now().toString(36).slice(-4)}` }).select('id').single(); error = r.error; id = r.data?.id; if (!error) { const r2 = await db.from('product_files').insert({ product_id: id, label: name }); error = r2.error; } } else { const r = await db.from('products').update(v).eq('id', p.id).select('id'); error = r.error ?? (r.data?.length ? null : { message: 'Sign in again' }); }
    b.disabled = false; if (error) return say(`Not saved: ${error.message}`); dirty = false; const m = v.active ? 'Saved. The shop pages show it after the next site update.' : 'Saved. The plan is off sale.'; if (fresh) { location.hash = `#plan/${id}`; setTimeout(() => say(`${m} Now add its PDF.`), 900); } else { await edit(String(p.id)); say(m); }
  };
  $('pl-del').onclick = async () => { const m = await remove([String(p.id)]); if (m !== false) { dirty = false; location.hash = '#plans'; setTimeout(() => say(m), 700); } };
}
