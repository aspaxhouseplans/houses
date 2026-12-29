// Header menu, buy buttons, sliding rows and tabs, used on every page.
import { add, count, items, ksh, line, onCart, total } from './cart';
const all = <T extends HTMLElement>(s: string, from: ParentNode = document) => [...from.querySelectorAll<T>(s)];
const near = (e: Event, s: string) => (e.target as HTMLElement).closest<HTMLElement>(s);

const show = () => { all('[data-cart-count]').forEach((e) => (e.textContent = String(count()))); const ids = items().map((i) => i.id); all('.round[data-add]').forEach((r) => r.classList.toggle('done', ids.includes(JSON.parse(r.closest<HTMLElement>('[data-item]')!.dataset.item!).id))); };
show(); onCart(show);
try { if (Object.keys(localStorage).some((k) => /^sb-.*-auth-token$/.test(k))) all('[data-account]').forEach((e) => (e.textContent = 'My plans')); } catch { /* signed out */ }

// The cart slides in from the side after adding a plan, or from the cart button
const cart = document.getElementById('cart') as HTMLDialogElement; const $c = (i: string) => document.getElementById(`cart-${i}`)!;
const fill = () => { const l = items(); $c('l').replaceChildren(...l.map(line)); $c('n').textContent = l.length === 1 ? '1 plan' : `${l.length} plans`; $c('s').textContent = ksh(total()); $c('0').hidden = l.length > 0; $c('f').hidden = !l.length; if (!l.length) $c('new').hidden = true; };
const showCart = (added = '') => { fill(); $c('new').hidden = !added; $c('new').querySelector('span')!.textContent = added; if (!cart.open) cart.showModal(); };
onCart(() => cart.open && fill()); $c('x').onclick = $c('k').onclick = () => cart.close(); cart.addEventListener('click', (e) => { if (e.target === cart) cart.close(); });
document.querySelector('[data-cart]')!.addEventListener('click', (e) => { if (location.pathname === '/checkout/') return; e.preventDefault(); showCart(); });

// "Explore all plans": opens on click; closes with Escape, a click outside, or tabbing away
const ex = document.querySelector<HTMLButtonElement>('.explore')!, mg = document.getElementById('mega')!, bar = document.querySelector<HTMLElement>('.links')!; const mouse = matchMedia('(hover: hover) and (min-width: 1181px)');
const open = (o: boolean) => { mg.hidden = !o; ex.setAttribute('aria-expanded', String(o)); };
ex.addEventListener('click', () => open(mg.hidden));
const rows = all('.mega > ul > li.has'); const unfold = (li: HTMLElement | null) => rows.forEach((r) => { const on = r === li; r.classList.toggle('open', on); r.querySelector('button')!.setAttribute('aria-expanded', String(on)); });
for (const r of rows) { r.querySelector('button')!.addEventListener('click', () => unfold(r.classList.contains('open') && !mouse.matches ? null : r)); r.addEventListener('mouseenter', () => mouse.matches && unfold(r)); }
// Menu panels open on hover through CSS. The keyboard opens them with the down arrow; Escape closes.
const tops = all('.links > li.has'); const flap = (li: HTMLElement | null) => tops.forEach((t) => { const on = t === li; t.classList.toggle('open', on); t.querySelector('a')!.setAttribute('aria-expanded', String(on)); });
for (const t of tops) {
  const a = t.querySelector('a')!; a.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); flap(t); setTimeout(() => t.querySelector<HTMLElement>('.m-panel a')?.focus(), 90); } });
  t.addEventListener('mouseenter', () => { open(false); flap(null); bar.classList.remove('shut'); a.setAttribute('aria-expanded', 'true'); }); t.addEventListener('mouseleave', () => a.setAttribute('aria-expanded', 'false'));
  t.addEventListener('focusout', (e) => { const n = e.relatedTarget as Node | null; if (n && !t.contains(n)) flap(null); });
}
document.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const o = document.querySelector<HTMLElement>('.links > li.open'); if (o) { flap(null); o.querySelector<HTMLElement>('a')!.focus(); } else bar.classList.add('shut'); if (!mg.hidden) { open(false); ex.focus(); } });
mg.addEventListener('focusout', (e) => { const t = e.relatedTarget as Node | null; if (t && !mg.contains(t) && t !== ex) open(false); });

document.addEventListener('click', (e) => {
  if (!mg.hidden && !near(e, '.nav')) open(false);
  const b = near(e, '[data-buy],[data-add]'), box = b?.closest<HTMLElement>('[data-item]');
  if (b && box) { const item = JSON.parse(box.dataset.item!); const had = items().some((i) => i.id === item.id); add(item); if (b.hasAttribute('data-buy')) location.href = '/checkout/'; else showCart(had ? 'This plan is already in your cart.' : 'Added to your cart.'); }
  const a = near(e, '[data-scroll]'); if (a) { const u = a.parentElement!.querySelector('ul')!; u.scrollBy({ left: Number(a.dataset.scroll) * u.clientWidth * 0.8 }); }
});
for (const l of all('[role=tablist]')) {
  const tabs = all<HTMLButtonElement>('[role=tab]', l);
  const pick = (t: HTMLElement) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')!)!.hidden = !on; });
  l.addEventListener('click', (e) => { const t = near(e, '[role=tab]'); if (t) pick(t); });
  l.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const t = tabs[(tabs.indexOf(document.activeElement as HTMLButtonElement) + d + tabs.length) % tabs.length]; pick(t); t.focus(); } });
}
