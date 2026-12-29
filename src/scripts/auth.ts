// Log in, register and password reset.
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_KEY, SUPABASE_URL } from '../config';
export const db = createClient(SUPABASE_URL, SUPABASE_KEY); const $ = (i: string) => document.getElementById(i)!;
const next = () => { const n = new URLSearchParams(location.search).get('next') ?? ''; return /^\/(admin|account)\/$/.test(n) ? n : ''; };
export const say = (t: string, good = false) => { const m = $('msg'); m.textContent = t; m.hidden = !t; m.classList.toggle('good', good); };
export const show = (k: string, [h, p]: [string, string]) => { say(''); document.querySelectorAll<HTMLElement>('.a-form').forEach((f) => (f.hidden = f.id !== `f-${k}`)); $('h').textContent = h; $('p').textContent = p; $(`f-${k}`).querySelector('input')!.focus(); };
export function form(id: string, run: (d: Record<string, string>) => Promise<void>) {
  $(id).addEventListener('submit', async (e) => { e.preventDefault(); const b = $(id).querySelector<HTMLButtonElement>('.btn.buy')!; if (b.disabled) return; const t = b.textContent; b.disabled = true; b.textContent = 'Please wait…'; say(''); try { await run(Object.fromEntries(new FormData(e.target as HTMLFormElement)) as Record<string, string>); } catch (x) { say((x as Error) instanceof TypeError ? 'We could not connect. Check your internet and try again.' : (x as Error).message); } b.disabled = false; b.textContent = t; });
}
const call = async (route: string, body: object) => { const r = await fetch(`${SUPABASE_URL}/functions/v1/shop/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPABASE_KEY }, body: JSON.stringify(body) }); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.error ?? 'Something went wrong. Please try again.'); return j; };
export const sendCode = (email: string, username = '') => call('login', { email, username });
export async function byCode(email: string, code: string) { const { error } = await db.auth.verifyOtp({ email, token: code.replace(/\D/g, ''), type: 'email' }); if (error) throw new Error('That code is wrong or has expired. Check it, or ask for a new one.'); }
export async function byPassword(who: string, password: string) {
  who = who.trim().toLowerCase(); if (who.includes('@')) { const { error } = await db.auth.signInWithPassword({ email: who, password }); if (error) throw new Error(error.status === 429 ? 'Too many tries. Wait a few minutes, or use a code from your email.' : 'That email and password do not match. If you never set a password, use a code instead.'); return; }
  const s = await call('signin', { username: who, password }); const { error } = await db.auth.setSession(s); if (error) throw new Error('We could not log you in. Please try again.');
}
export async function setPassword(password: string) { if (password.length < 8) throw new Error('Use at least 8 characters.'); const { error } = await db.auth.updateUser({ password }); if (error && error.code !== 'same_password') throw new Error(error.message); }
export async function setUsername(name: string) {
  const username = name.trim().toLowerCase(); if (!/^[a-z0-9_]{3,20}$/.test(username)) throw new Error('A username has 3 to 20 letters, numbers or underscores.'); const { data: { session } } = await db.auth.getSession(); const id = session!.user.id;
  const { data } = await db.from('profiles').select('id').eq('id', id).maybeSingle(); const { error } = await (data ? db.from('profiles').update({ username }).eq('id', id) : db.from('profiles').insert({ username })); if (error) throw new Error(error.code === '23505' ? 'That username is taken. Try another.' : error.code === '23514' ? 'That username cannot be used. Try another.' : error.message);
}
/** Sends people to the page they came for: staff to the admin, everyone else to their account. */
export async function done() { let n = next(); if (!n) { const { data: { session } } = await db.auth.getSession(); const { data } = await db.from('staff').select('role').eq('email', (session?.user.email ?? '').toLowerCase()).maybeSingle(); n = data ? '/admin/' : '/account/'; } location.replace(n + (/^#[\w/]+$/.test(location.hash) && location.hash !== '#forgot' ? location.hash : '')); }
export async function ready() {
  document.querySelectorAll<HTMLButtonElement>('[data-peek]').forEach((b) => (b.onclick = () => { const i = $(b.dataset.peek!) as HTMLInputElement; const on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', on ? 'Hide password' : 'Show password'); }));
  document.querySelectorAll<HTMLAnchorElement>('[data-keep]').forEach((a) => (a.search = location.search)); const { data: { session } } = await db.auth.getSession(); if (session && !location.search.includes('no=1')) done(); else if (location.search.includes('no=1')) say('This email is not on the shop team. Log in with a staff account.');
}
