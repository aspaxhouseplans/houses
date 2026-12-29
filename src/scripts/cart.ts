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
export const ksh = (n: number) => 'KSh ' + n.toLocaleString('en-KE');
