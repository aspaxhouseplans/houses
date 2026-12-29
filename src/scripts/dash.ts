// Shared by the admin and customer dashboards: sign-in, menu and small page helpers.
import { createClient, type User } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';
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
export const drop = (o: any) => (o.delivery === 'pickup' ? 'Collecting from Bihi Towers' : o.delivery === 'cbd' ? `Nairobi CBD: ${o.address}` : `Countrywide: ${o.address}`);
export const copy = (i: any) => `${i.pages} ${i.pages === 1 ? 'page' : 'pages'} × ${i.copies}, ${i.size}, ${i.colour ? 'colour' : 'black and white'}`;

/** Shows the view named in the address, such as #orders. */
export let leave: { ok: () => boolean } = { ok: () => true };
export function views(open: Record<string, (arg: string) => void>, parent: Record<string, string> = {}) {
  let now = location.hash;
  const names = Object.keys(open); const menu = (on: boolean) => { $('side').classList.toggle('open', on); $('shade').hidden = !on; $('burger').setAttribute('aria-expanded', String(on)); };
  const go = () => { if (location.hash !== now && !leave.ok()) { history.replaceState(null, '', now || '#'); return; } leave.ok = () => true; now = location.hash; const [h, arg = ''] = location.hash.slice(1).split('/'); const v = names.includes(h) ? h : names[0]; document.querySelectorAll<HTMLElement>('[data-view]').forEach((s) => (s.hidden = s.dataset.view !== v));
    document.querySelectorAll<HTMLElement>('[data-item]').forEach((l) => { const a = l.querySelector('a')!; const on = l.dataset.item === (parent[v] ?? v); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); if (on) $('where').textContent = a.querySelector('span')!.textContent; }); menu(false); say(''); scrollTo(0, 0); open[v](arg); };
  $('burger').onclick = () => menu(!$('side').classList.contains('open')); $('shade').onclick = () => menu(false); addEventListener('keydown', (e) => e.key === 'Escape' && menu(false)); addEventListener('hashchange', go); go();
}

/** Runs `ready` once someone is signed in. Return a sentence from it to turn them away. */
export async function gate(ready: (u: User) => Promise<string | void>) {
  const err = (t: string) => { $('g-msg').textContent = t; $('g-msg').hidden = !t; }; let email = '';
  const start = async () => {
    const { data: { session } } = await db.auth.getSession(); if (!session) { $('gate').hidden = false; $('frame').hidden = true; return; }
    const no = await ready(session.user); if (no) { await db.auth.signOut(); $('gate').hidden = false; return err(no); }
    $('gate').hidden = true; $('frame').hidden = false; $('who').textContent = session.user.email ?? ''; $('ini').textContent = (session.user.email ?? 'A')[0].toUpperCase();
  };
  const submit = (id: string, f: (d: FormData) => Promise<string | void>) => $(id).addEventListener('submit', async (e) => { e.preventDefault(); const form = e.target as HTMLFormElement; const b = form.querySelector('button')!; if (b.disabled) return; b.disabled = true; err(''); try { const m = await f(new FormData(form)); if (m) err(m); } catch { err('We could not connect. Check your internet and try again.'); } b.disabled = false; });
  submit('g-mail', async (d) => { email = String(d.get('email')).trim().toLowerCase(); const r = await fetch(`${SUPABASE_URL}/functions/v1/shop/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify({ email }) }); const j = await r.json().catch(() => ({})); if (!r.ok) return j.error ?? 'We could not send the code. Please try again.'; $('g-sent').textContent = `We sent a code to ${email}. If it is not there in a minute, look in spam.`; $('g-mail').hidden = true; $('g-code').hidden = false; $('g-code').querySelector('input')!.focus(); });
  submit('g-code', async (d) => { const { error } = await db.auth.verifyOtp({ email, token: String(d.get('code')).replace(/\D/g, ''), type: 'email' }); if (error) return 'That code is wrong or has expired. Check it, or ask for a new one.'; await start(); });
  submit('g-pass', async (d) => { const { error } = await db.auth.signInWithPassword({ email: String(d.get('email')).trim(), password: String(d.get('password')) }); if (error) return 'That email and password did not match.'; await start(); });
  $('g-back').onclick = () => { $('g-code').hidden = true; $('g-mail').hidden = false; err(''); };
  $('g-swap').onclick = () => { const p = $('g-pass').hidden; $('g-pass').hidden = !p; $('g-mail').hidden = p; $('g-code').hidden = true; $('g-swap').textContent = p ? 'Email me a code instead' : 'Sign in with a password'; err(''); };
  $('out').onclick = async () => { await db.auth.signOut(); location.href = location.pathname; };
  await start();
}
export function passwordForm(id: string) {
  $(id).addEventListener('submit', async (e) => { e.preventDefault(); const f = e.target as HTMLFormElement; const p = String(new FormData(f).get('new')); if (p.length < 10) return say('Use at least 10 characters.'); const { error } = await db.auth.updateUser({ password: p }); say(error ? error.message : 'Password saved. You can use it the next time you sign in.'); if (!error) f.reset(); });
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
  if (!/^image\//.test(file.type)) throw new Error('Choose a picture file'); const pic = await createImageBitmap(file).catch(() => { throw new Error('This picture could not be read'); }); const name = crypto.randomUUID();
  for (const [size, end] of [[1600, ''], [640, '-s']] as [number, string][]) { const k = Math.min(1, size / Math.max(pic.width, pic.height)); const c = Object.assign(document.createElement('canvas'), { width: Math.round(pic.width * k), height: Math.round(pic.height * k) }); c.getContext('2d')!.drawImage(pic, 0, 0, c.width, c.height); let b: Blob | null = await new Promise((r) => c.toBlob(r, 'image/webp', 0.82)); if (b?.type !== 'image/webp') b = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85)); if (!b) throw new Error('This picture could not be read'); const { error } = await db.storage.from('media').upload(`${name}${end}.webp`, b, { contentType: b.type }); if (error) throw new Error(error.message); }
  return `${SUPABASE_URL}/storage/v1/object/public/media/${name}`;
}
export const pic = (i: string, small = true) => `${/^https:/.test(i) ? i : `/images/${i}`}${small ? '-s' : ''}.webp`;
/** Buttons that choose a file. */
export const chooser = (t: string, on: (f: File[]) => void, cls = 'btn sm', many = false, accept = 'image/*') => { const l = el('label', t, cls); const i = Object.assign(document.createElement('input'), { type: 'file', accept, multiple: many, className: 'sr' }); i.onchange = () => { const f = [...(i.files ?? [])]; i.value = ''; if (f.length) on(f); }; l.append(i); return l; };
