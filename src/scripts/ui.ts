// Header menu, buy buttons, sliding rows and tabs, used on every page.
import { add, count, items, onCart } from './cart';
const all = <T extends HTMLElement>(s: string, from: ParentNode = document) => [...from.querySelectorAll<T>(s)];
const near = (e: Event, s: string) => (e.target as HTMLElement).closest<HTMLElement>(s);

const show = () => { all('[data-cart-count]').forEach((e) => (e.textContent = String(count()))); const ids = items().map((i) => i.id); all('.round[data-add]').forEach((r) => r.classList.toggle('done', ids.includes(JSON.parse(r.closest<HTMLElement>('[data-item]')!.dataset.item!).id))); };
show(); onCart(show);

// "Explore all plans": opens on click; closes with Escape, a click outside, or tabbing away
const ex = document.querySelector<HTMLButtonElement>('.explore')!, mg = document.getElementById('mega')!;
const open = (o: boolean) => { mg.hidden = !o; ex.setAttribute('aria-expanded', String(o)); };
ex.addEventListener('click', () => open(mg.hidden));
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !mg.hidden) { open(false); ex.focus(); } });
mg.addEventListener('focusout', (e) => { const t = e.relatedTarget as Node | null; if (t && !mg.contains(t) && t !== ex) open(false); });

document.addEventListener('click', (e) => {
  if (!mg.hidden && !near(e, '.nav')) open(false);
  const b = near(e, '[data-buy],[data-add]'), box = b?.closest<HTMLElement>('[data-item]');
  if (b && box) { const item = JSON.parse(box.dataset.item!); const had = items().some((i) => i.id === item.id); add(item); if (b.hasAttribute('data-buy') || had) location.href = '/checkout/'; }
  const a = near(e, '[data-scroll]'); if (a) { const u = a.parentElement!.querySelector('ul')!; u.scrollBy({ left: Number(a.dataset.scroll) * u.clientWidth * 0.8 }); }
});
for (const l of all('[role=tablist]')) {
  const tabs = all<HTMLButtonElement>('[role=tab]', l);
  const pick = (t: HTMLElement) => tabs.forEach((x) => { const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')!)!.hidden = !on; });
  l.addEventListener('click', (e) => { const t = near(e, '[role=tab]'); if (t) pick(t); });
  l.addEventListener('keydown', (e) => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { const t = tabs[(tabs.indexOf(document.activeElement as HTMLButtonElement) + d + tabs.length) % tabs.length]; pick(t); t.focus(); } });
}
