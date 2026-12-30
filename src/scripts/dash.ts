// Shared by the admin and customer dashboards: sign-in, menu and small page helpers.
import { createClient, type User } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';
import { cut, pager } from './pager';
export const db = createClient(SUPABASE_URL, SUPABASE_KEY);
export const $ = <T extends HTMLElement = HTMLElement>(i: string) => document.getElementById(i) as T;
export const ksh = (n: number) => 'KSh ' + n.toLocaleString('en-KE');
export const say = (t: string) => { $('msg').textContent = t; };
export const el = (tag: string, text = '', cls = '') => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
export const link = (t: string, h: string, cls = '') => { const a = el('a', t, cls) as HTMLAnchorElement; a.href = h; return a; };
export const btn = (t: string, f: (b: HTMLButtonElement) => void, cls = 'btn sm') => { const b = el('button', t, cls) as HTMLButtonElement; b.type = 'button'; b.onclick = () => f(b); return b; };
export const row = (cells: (string | Node | Node[])[], tag = 'td') => { const tr = el('tr'); for (const c of cells) { const td = el(tag); if (tag === 'th') td.setAttribute('scope', 'col'); td.append(...[c].flat()); tr.append(td); } return tr; };
export const when = (d: string, time = true) => new Date(d).toLocaleString('en-KE', { dateStyle: 'medium', ...(time ? { timeStyle: 'short' } : {}), timeZone: 'Africa/Nairobi' } as Intl.DateTimeFormatOptions);
export const ORDER = 'id, token, number, reference, email, name, phone, total, status, channel, created_at, paid_at, delivered_at, kind, stage, delivery, delivery_fee, address, note';
/** The steps a print order goes through, in words that fit how it is handed over. */
export const stages = (o: any): [string, string][] => [['new', 'Received'], ['printing', 'Printing'], ['sent', o.delivery === 'pickup' ? 'Ready to collect' : 'On the way'], ['done', o.delivery === 'pickup' ? 'Collected' : 'Delivered']];
export const drop = (o: any) => (o.delivery === 'pickup' ? 'Collecting from Pioneer House' : o.delivery === 'cbd' ? `Nairobi CBD: ${o.address}` : `Countrywide: ${o.address}`);
export const copy = (i: any) => `${i.pages} ${i.pages === 1 ? 'page' : 'pages'} × ${i.copies}, ${i.size}, ${i.colour ? 'colour' : 'black and white'}`;

/** Marks the menu item for the open screen. */
export const spot = (id: string) => document.querySelectorAll<HTMLElement>('[data-item]').forEach((l) => { const a = l.querySelector('a')!; if (l.dataset.item !== id) return a.removeAttribute('aria-current'); a.setAttribute('aria-current', 'page'); name(a.querySelector('span')!.textContent!); const g = l.closest('details'); document.querySelectorAll<HTMLDetailsElement>('.nav-g').forEach((d) => (d.open = d === g)); });
export const name = (t: string) => { document.title = `${t} | Aspax House Plans`; };
/** The search box in the top bar: finds a screen by name. */
function finder() {
  const q = $<HTMLInputElement>('find'), out = $('found'); const all = [...document.querySelectorAll<HTMLAnchorElement>('#side nav a')].filter((a) => !a.closest('li[hidden]')).map((a) => { const g = a.closest('details')?.querySelector('summary span')?.textContent; return { h: a.hash, t: a.querySelector('span')!.textContent!, g }; });
  const shut = () => { out.hidden = true; }; const draw = () => { const w = q.value.trim().toLowerCase(); const hit = w ? all.filter((x) => `${x.g ?? ''} ${x.t}`.toLowerCase().includes(w)) : all; out.replaceChildren(...(hit.length ? hit.map((x) => { const li = el('li'); const a = link('', x.h); a.append(el('b', x.t)); if (x.g) a.append(el('small', x.g)); a.onclick = () => { q.value = ''; shut(); }; li.append(a); return li; }) : [el('li', 'No screen with that name.', 'note')])); out.hidden = false; };
  q.onfocus = q.oninput = draw; q.onkeydown = (e) => { if (e.key === 'Escape') { shut(); q.blur(); } if (e.key === 'Enter') { e.preventDefault(); out.querySelector('a')?.click(); q.blur(); } if (e.key === 'ArrowDown') { e.preventDefault(); out.querySelector('a')?.focus(); } };
  addEventListener('click', (e) => { const t = e.target as Node; if (!q.parentElement!.contains(t)) shut(); const m = $<HTMLDetailsElement>('me'); if (!m.contains(t)) m.open = false; }); q.parentElement!.addEventListener('focusout', (e) => { if (!q.parentElement!.contains(e.relatedTarget as Node)) setTimeout(shut, 150); });
}
/** Shows the view named in the address, such as #orders. */
export let leave: { ok: () => boolean } = { ok: () => true };
export function views(open: Record<string, (arg: string) => void>, parent: Record<string, string> = {}) {
  let now = location.hash;
  const names = Object.keys(open); const menu = (on: boolean) => { $('side').classList.toggle('open', on); $('shade').hidden = !on; $('burger').setAttribute('aria-expanded', String(on)); };
  const go = () => { if (location.hash !== now && !leave.ok()) { history.replaceState(null, '', now || '#'); return; } leave.ok = () => true; now = location.hash; const [h, arg = ''] = location.hash.slice(1).split('/'); const v = names.includes(h) ? h : names[0]; document.querySelectorAll<HTMLElement>('[data-view]').forEach((s) => (s.hidden = s.dataset.view !== v));
    const full = location.hash.slice(1); const here = document.querySelector(`[data-item="${CSS.escape(full)}"]`) ? full : parent[v] ?? v; spot(here); menu(false); $<HTMLDetailsElement>('me').open = false; say(''); scrollTo(0, 0); open[v](arg); };
  $('burger').onclick = () => menu(!$('side').classList.contains('open')); $('shade').onclick = () => menu(false); addEventListener('keydown', (e) => e.key === 'Escape' && menu(false)); addEventListener('hashchange', go); finder(); go();
}

/** Runs `ready` once someone is signed in. Return a sentence from it to turn them away. */
export async function gate(ready: (u: User) => Promise<string | void>) {
  const { data: { session } } = await db.auth.getSession(); const here = location.pathname; if (!session) return location.replace(`/login/?next=${here}${location.hash}`);
  $('out').onclick = async () => { await db.auth.signOut(); location.href = '/login/'; }; const name = session.user.email ?? ''; $('who').textContent = name; $('ini').textContent = (name || 'A')[0].toUpperCase();
  const no = await ready(session.user); if (no) { await db.auth.signOut(); return location.replace(`/login/?next=${here}&no=1`); } $('frame').hidden = false;
}
export function passwordForm(id: string) {
  $(id).addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target as HTMLFormElement; const p = String(new FormData(f).get('new')); if (p.length < 8) return say('Use at least 8 characters.'); const { error } = await db.auth.updateUser({ password: p }); say(error ? error.message : 'Password saved. You can use it the next time you sign in.'); if (!error) f.reset(); });
}

/** Tick boxes for a table. Rows need data-id; `acts` are the buttons shown when something is ticked. */
export function ticks(table: HTMLElement, acts: [string, (ids: string[], b: HTMLButtonElement) => void, string?][]) {
  const wrap = table.closest<HTMLElement>('.scroll')!; const bar = wrap.previousElementSibling?.classList.contains('picked') ? (wrap.previousElementSibling as HTMLElement) : (wrap.insertAdjacentElement('beforebegin', el('div', '', 'picked')) as HTMLElement); bar.setAttribute('role', 'status');
  const rows = [...table.querySelectorAll<HTMLTableRowElement>('tr[data-id]')]; const boxes: HTMLInputElement[] = []; const box = (l: string) => { const i = Object.assign(document.createElement('input'), { type: 'checkbox' }); i.setAttribute('aria-label', l); return i; };
  const head = table.querySelector('tr'); const every = box('Select all'); if (head && rows.length) { const th = el('th'); th.append(every); head.prepend(th); }
  for (const r of rows) { const b = box(`Select ${r.querySelector('b')?.textContent ?? r.dataset.id}`); boxes.push(b); const td = el('td'); td.append(b); r.prepend(td); }
  const draw = () => { const on = rows.filter((_, i) => boxes[i].checked && !rows[i].hidden); rows.forEach((r, i) => r.classList.toggle('on', boxes[i].checked)); every.checked = on.length > 0 && on.length === rows.filter((r) => !r.hidden).length; every.indeterminate = on.length > 0 && !every.checked; bar.hidden = !on.length; if (!on.length) return bar.replaceChildren(); bar.replaceChildren(el('b', `${on.length} selected`), ...acts.map(([t, f, c]) => btn(t, (b) => f(on.map((r) => r.dataset.id!), b), `btn sm ${c ?? ''}`)), btn('Clear', () => { boxes.forEach((x) => (x.checked = false)); draw(); }, 'link')); };
  every.onchange = () => { rows.forEach((r, i) => (boxes[i].checked = every.checked && !r.hidden)); draw(); }; boxes.forEach((b) => (b.onchange = draw)); draw();
}
/** Asks before something is removed. Resolves true only when the red button is pressed. */
export function sure(title: string, text: string, yes: string): Promise<boolean> {
  return new Promise((done) => { const d = document.createElement('dialog'); d.className = 'sure'; const a = el('div', '', 'acts'); let ok = false; a.append(btn('Keep', () => d.close(), 'btn'), btn(yes, () => { ok = true; d.close(); }, 'btn red')); d.append(el('h2', title), el('p', text), a); d.onclose = () => { d.remove(); done(ok); }; document.body.append(d); d.showModal(); });
}
/** Shrinks a picture and stores a large and a small copy. Gives back the address without its ending. */
export async function picture(file: File): Promise<string> {
  if (!/^image\//.test(file.type)) throw new Error('Choose a picture file'); const pic = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be read'); }); const name = `${file.name.replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-s$/, '') || 'picture'}-${crypto.randomUUID().slice(0, 8)}`;
  for (const [size, end] of [[1600, ''], [640, '-s']] as [number, string][]) { const k = Math.min(1, size / Math.max(pic.width, pic.height)); const c = Object.assign(document.createElement('canvas'), { width: Math.round(pic.width * k), height: Math.round(pic.height * k) }); c.getContext('2d')!.drawImage(pic, 0, 0, c.width, c.height); let b: Blob | null = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82)); if (b?.type !== 'image/webp') b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)); if (!b) throw new Error('This picture could not be read'); const { error } = await db.storage.from('media').upload(`${name}${end}.webp`, b, { contentType: b.type }); if (error) throw new Error(error.message); }
  return `${SUPABASE_URL}/storage/v1/object/public/media/${name}`;
}
export const pic = (i: string, small = true) => `${/^https:/.test(i) ? i : `/images/${i}`}${small ? '-s' : ''}.webp`;
/** Buttons that choose a file. */
export const chooser = (t: string, on: (f: File[]) => void, cls = 'btn sm', many = false, accept = 'image/*') => { const l = el('label', t, cls); const i = Object.assign(document.createElement('input'), { type: 'file', accept, multiple: many, className: 'sr' }); i.onchange = () => { const f = [...(i.files ?? [])]; i.value = ''; if (f.length) on(f); }; l.append(i); return l; };

const at = new WeakMap<HTMLElement, number>();
/** Gives the rows for the current page and draws the page numbers under the table. */
export function slice<T>(table: HTMLElement, list: T[], draw: () => void, what = 'rows', size = 20): T[] {
  const wrap = table.closest<HTMLElement>('.scroll') ?? table; let nav = wrap.nextElementSibling as HTMLElement | null; if (!nav?.classList.contains('pager')) { nav = document.createElement('nav'); nav.className = 'pager'; wrap.insertAdjacentElement('afterend', nav); }
  const p = cut(list.length, size, at.get(table) ?? 1); at.set(table, p); pager(nav, list.length, size, p, (n) => { at.set(table, n); draw(); wrap.scrollIntoView({ block: 'nearest' }); }, what); return list.slice((p - 1) * size, p * size);
}
export const first = (table: HTMLElement) => at.set(table, 1);
/** Lets people choose or change the username they log in with. */
export async function usernameForm(id: string, user: string) {
  const f = $<HTMLFormElement>(id); const i = f.querySelector('input')!; const { data } = await db.from('profiles').select('username').eq('id', user).maybeSingle(); let has = Boolean(data); i.value = data?.username ?? '';
  f.onsubmit = async (e) => { e.preventDefault(); const username = i.value.trim().toLowerCase(); if (!/^[a-z0-9_]{3,20}$/.test(username)) return say('A username has 3 to 20 letters, numbers or underscores.'); const { error } = await (has ? db.from('profiles').update({ username }).eq('id', user) : db.from('profiles').insert({ username })); if (!error) has = true; say(error ? (error.code === '23505' ? 'That username is taken. Try another.' : error.code === '23514' ? 'That username cannot be used. Try another.' : error.message) : `Saved. You can now log in as ${username}.`); };
}
