// House plans: list, bulk actions and the editing screen.
import { $, btn, chooser, db, el, first, ksh, leave, name as called, slice, link, pic, row, say, sure, ticks } from './dash';
import { count, dot, pairs, zone } from './admin-form';
import { send } from './plan-file';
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
  const fresh = arg === 'new'; const p = fresh ? { id: 0, name: '', slug: '', kind: 'plan', price: '', regular_price: null, active: true, details: {}, info: { ...blank }, product_files: [] } : list.find((x) => String(x.id) === arg); if (!p) return say('That plan was not found. It may have been deleted.');
  const i = p.info; f.hidden = false; $('pl-h').textContent = fresh ? 'Add house plan' : 'Edit house plan'; $('pl-c').textContent = fresh ? 'Add house plan' : `Plan ${p.id}`; called($('pl-h').textContent!); const g = (n: string) => f.elements.namedItem(n) as HTMLInputElement; const text = ['seoTitle', 'metaDescription', 'video', 'alt', 'short', 'label'], flags = ['boq', 'featured', 'popular', 'noindex'];
  g('name').value = p.name; g('slug').value = p.slug; g('slug').readOnly = !fresh; $('pl-slug-note').textContent = fresh ? 'Made from the name.' : 'Fixed, so links from Google keep working.'; g('kind').value = p.kind; g('active').value = p.active ? 'on' : ''; for (const k of FIELDS) g(k).value = i[k] ?? ''; for (const k of text) g(k).value = i[k] ?? ''; for (const k of flags) g(k).checked = !!i[k]; g('sheets').value = (i.sheets ?? []).join('\n'); f.querySelectorAll<HTMLInputElement>('[name=styles]').forEach((c) => (c.checked = i.styles.includes(c.value)));
  // A plan is stored with the price shoppers pay and the old price, so the discount is worked out from those.
  g('base').value = p.regular_price ?? p.price; g('sale').value = p.regular_price ? p.price : ''; g('pct').value = p.regular_price ? String(Math.round((1 - p.price / p.regular_price) * 100)) : ''; const radio = () => f.elements.namedItem('off') as RadioNodeList; radio().value = p.regular_price ? 'fixed' : '';
  const cost = () => { const base = Math.round(Number(g('base').value)), how = radio().value; const now = how === 'pct' ? Math.round((base * (100 - Number(g('pct').value))) / 100) : how === 'fixed' ? Math.round(Number(g('sale').value)) : base; return { base, how, now }; };
  let pics: string[] = [...i.images]; let dirty = false; let pdf: File | null = null; const touch = () => { dirty = true; paint(); }; leave.ok = () => !dirty || confirm('Leave without saving your changes?'); onbeforeunload = () => (dirty ? '' : undefined);
  const paint = () => {
    const on = g('active').value === 'on'; dot($('pl-dot'), on ? 'on' : ''); $('pl-state').textContent = dirty ? 'You have changes that are not saved.' : fresh ? 'This plan is not saved yet.' : p.active ? 'On sale now.' : 'Not on sale.'; $('pl-save').textContent = !on ? 'Save draft' : !fresh && p.active ? 'Save changes' : 'Publish plan';
    const { base, how, now } = cost(); $('pl-pct').hidden = how !== 'pct'; $('pl-sale').hidden = how !== 'fixed'; $('pl-pays').textContent = base > 0 && now > 0 ? `Shoppers pay ${ksh(now)}${how && now < base ? `, was ${ksh(base)}` : ''}.` : '';
    const t = g('seoTitle').value || g('name').value, d = g('metaDescription').value; g('seoTitle').placeholder = g('name').value; g('alt').placeholder = g('name').value; $('ps-u').textContent = `www.aspaxhouseplans.com/product/${g('slug').value}`; $('ps-t').textContent = t || 'Plan name'; $('ps-d').textContent = d || 'Add a description. Google often shows it under the title.'; count(g('seoTitle'), $('pl-tn'), 60, () => g('name').value); count(g('metaDescription'), $('pl-dn'), 155); count(g('alt'), $('pl-an'), 125);
  };
  let hand = !fresh; f.oninput = (e) => { const n = (e.target as HTMLInputElement).name; if (!n) return; if (n === 'slug') hand = true; if (n === 'name' && !hand) g('slug').value = slugify(g('name').value); touch(); };
  const add = (x: string[]) => { const n = x.filter((k) => !pics.includes(k)); if (n.length) { pics.push(...n); touch(); gallery(); } }; const lead = (k: string) => { pics = [k, ...pics.filter((x) => x !== k)]; touch(); gallery(); };
  const gallery = () => {
    $('pl-pics').hidden = !pics.length; $('pl-pics').replaceChildren(...pics.map((k, n) => { const b = el('figure'); b.append(Object.assign(new Image(), { src: pic(k), alt: `Picture ${n + 1}` })); const a = el('figcaption'); if (n) a.append(btn('Make first', () => lead(k), 'link')); else a.append(el('b', 'Main picture')); a.append(btn('Remove', () => { pics = pics.filter((x) => x !== k); touch(); gallery(); }, 'link')); b.append(a); return b; }));
    const z = zone(false, ([x]) => lead(x)); $('pl-thumb').replaceChildren(...(pics[0] ? [Object.assign(new Image(), { src: pic(pics[0]), alt: 'Thumbnail' }), z] : [z]));
  }; gallery(); $('pl-zone').replaceChildren(zone(true, add));
  const specs = pairs($('pl-specs'), i.specs ?? [], touch);
  const files = () => { const box = $('pl-files'); const line = (t: string, ready: boolean, b: HTMLElement) => { const r = el('div', '', 'f-row'); const s = el('span'); s.append(el('b', t), ready ? el('small', 'Ready to sell') : el('small', 'No PDF yet')); r.append(s, b); return r; };
    if (fresh) return box.replaceChildren(line(pdf?.name ?? 'Plan PDF', false, chooser(pdf ? 'Change PDF' : 'Choose PDF', ([x]) => { pdf = x; touch(); files(); }, 'btn sm', false, 'application/pdf,.pdf'))); if (pdf) return;
    box.replaceChildren(...p.product_files.map((x: any) => line(x.label, !!x.storage_path, chooser(x.storage_path ? 'Replace PDF' : 'Upload PDF', async ([k]) => { say(`Uploading ${k.name}…`); try { const m = await send(k, { ...x, product_id: p.id }); x.storage_path = 'new'; files(); say(m); } catch (e) { say(`Upload failed: ${(e as Error).message}`); } }, 'btn sm', false, 'application/pdf,.pdf')))); }; files();
  paint(); const { writer } = await import('./editor'); pen = writer($('pl-body'), i.description ?? '', touch); $('pl-del').hidden = fresh; const v = $<HTMLAnchorElement>('pl-view'); v.hidden = !p.active || fresh; v.href = `/product/${p.slug}/`;
  f.onsubmit = async (ev) => {
    ev.preventDefault(); const stop = (k: string, t: string) => { g(k).focus(); say(t); }; const name = g('name').value.trim(), slug = slugify(g('slug').value || name); if (name.length < 5) return stop('name', 'Give the plan a name.'); const { base, how, now } = cost(); if (!(base > 0)) return stop('base', 'Enter a price above zero.');
    if (how === 'pct' && !(Number(g('pct').value) > 0 && now > 0 && now < base)) return stop('pct', 'Enter a discount between 1 and 95 percent.'); if (how === 'fixed' && !(now > 0 && now < base)) return stop('sale', 'The price after discount must be lower than the base price.'); const video = g('video').value.trim(); if (video && !/^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(video)) return stop('video', 'Use a YouTube link that starts with https://');
    if (fresh && list.some((x) => x.slug === slug)) return stop('slug', `The address ${slug} is already used. Choose another.`); const active = g('active').value === 'on'; if (active && !pics.length) return say('Add at least one picture before you publish the plan.');
    const b = $<HTMLButtonElement>('pl-save'); b.disabled = true; const details: any = { ...p.details, images: pics, description: pen!.html(), sheets: g('sheets').value.split('\n').map((x) => x.trim()).filter(Boolean), specs: specs(), styles: [...f.querySelectorAll<HTMLInputElement>('[name=styles]:checked')].map((c) => c.value).concat(i.styles.filter((x: string) => !f.querySelector(`[name=styles][value="${x}"]`))) }; for (const k of FIELDS) details[k] = g(k).value ? Number(g(k).value) : null; for (const k of text) details[k] = g(k).value.trim(); for (const k of flags) details[k] = g(k).checked;
    const row: any = { name, price: now, regular_price: how ? base : null, kind: g('kind').value, active, details }; let id = p.id, error: any, note = '';
    if (fresh) { const r = await db.from('products').insert({ ...row, slug }).select('id').single(); error = r.error; id = r.data?.id; if (!error) { const r2 = await db.from('product_files').insert({ product_id: id, label: name }).select('id').single(); if (r2.error) note = ` The PDF was not added: ${r2.error.message}`; else if (pdf) { say(`Uploading ${pdf.name}…`); try { note = ` PDF: ${await send(pdf, { id: r2.data.id, product_id: id, label: name })}`; } catch (e) { note = ` The PDF did not upload: ${(e as Error).message}.`; } } else note = ' Now add its PDF.'; } } else { const r = await db.from('products').update(row).eq('id', p.id).select('id'); error = r.error ?? (r.data?.length ? null : { message: 'Sign in again' }); }
    b.disabled = false; if (error) return say(error.code === '23505' ? 'That web address is already used. Choose another.' : `Not saved: ${error.message}`); dirty = false; const m = (active ? 'Saved. The shop pages show it after the next hourly update.' : 'Saved as a draft. It is hidden from the shop.') + note; if (fresh) { location.hash = `#plan/${id}`; setTimeout(() => say(m), 900); } else { await edit(String(p.id)); say(m); }
  };
  $('pl-del').onclick = async () => { const m = await remove([String(p.id)]); if (m !== false) { dirty = false; location.hash = '#plans'; setTimeout(() => say(m), 700); } };
}
