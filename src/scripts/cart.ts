// The cart lives in the shopper's browser. Prices here are only for display: the server charges its own.
export interface Item { id: number; name: string; price: number; slug: string; image: string }
const KEY = 'aspax-cart';
let memory: Item[] = [];
export function items(): Item[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? v.filter((i) => i && Number.isInteger(i.id) && Number.isFinite(i.price)) : []; } catch { return memory; }
}
export function save(list: Item[]) {
  memory = list;
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* private browsing: keep it in memory */ }
  window.dispatchEvent(new Event('cart'));
}
export const add = (i: Item) => { if (!items().some((x) => x.id === i.id)) save([...items(), i]); };
export const remove = (id: number) => save(items().filter((i) => i.id !== id));
export const count = () => items().length;
export const total = () => items().reduce((s, i) => s + i.price, 0);
export const onCart = (f: () => void) => { window.addEventListener('cart', f); window.addEventListener('storage', f); window.addEventListener('pageshow', f); };
/** One line of the cart, used by the side panel and the checkout. */
export function line(i: Item) {
  const li = document.createElement('li'); const url = `/product/${encodeURIComponent(i.slug)}/`; const p = document.createElement('a'); p.href = url; p.className = 'l-pic'; p.tabIndex = -1; p.ariaHidden = 'true'; if (/^(\/images\/|https:\/\/[a-z0-9]+\.supabase\.co\/storage\/)/.test(String(i.image))) p.append(Object.assign(new Image(), { src: i.image, alt: '', width: 112, height: 76 }));
  const d = document.createElement('div'); const a = Object.assign(document.createElement('a'), { href: url, textContent: i.name }); const n = Object.assign(document.createElement('small'), { textContent: `Plan ${i.id}, PDF download` }); const b = Object.assign(document.createElement('b'), { textContent: ksh(i.price) }); const r = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Remove' }); r.setAttribute('aria-label', `Remove ${i.name}`); r.onclick = () => remove(i.id); d.append(a, n, b, r); li.append(p, d); return li;
}
export const ksh = (n: number) => 'KSh ' + n.toLocaleString('en-KE');
