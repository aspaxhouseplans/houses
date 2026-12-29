// Page numbers for lists, on the shop and in the dashboards.
export const cut = (total: number, size: number, page: number) => Math.min(Math.max(1, page || 1), Math.max(1, Math.ceil(total / size)));
export function pager(nav: HTMLElement, total: number, size: number, page: number, go: (p: number) => void, what = 'items') {
  const last = Math.ceil(total / size); nav.hidden = last < 2; nav.className = 'pager'; if (last < 2) return nav.replaceChildren(); nav.setAttribute('aria-label', 'Pages');
  const b = (t: string, p: number, label: string) => { const x = document.createElement('button'); x.type = 'button'; x.textContent = t; x.setAttribute('aria-label', label); if (p === page && /^\d+$/.test(t)) x.setAttribute('aria-current', 'page'); x.disabled = p < 1 || p > last; x.onclick = () => p !== page && go(p); return x; };
  const near = [...new Set([1, page - 1, page, page + 1, last])].filter((p) => p >= 1 && p <= last); const mid: Node[] = []; near.forEach((p, i) => { if (i && p - near[i - 1] > 1) { const s = document.createElement('span'); s.textContent = '…'; mid.push(s); } mid.push(b(String(p), p, `Page ${p}`)); });
  const say = document.createElement('p'); say.textContent = `${(page - 1) * size + 1} to ${Math.min(page * size, total)} of ${total} ${what}`; const box = document.createElement('div'); box.append(b('Previous', page - 1, 'Previous page'), ...mid, b('Next', page + 1, 'Next page')); nav.replaceChildren(box, say);
}
/** Splits a finished list on the page. Without scripts, everything simply shows. */
export function split(list: HTMLElement, size: number, what: string) {
  const all = [...list.children] as HTMLElement[]; if (all.length <= size) return; const nav = list.insertAdjacentElement('afterend', document.createElement('nav')) as HTMLElement;
  const go = (p: number, move = true) => { all.forEach((e, i) => (e.hidden = i < (p - 1) * size || i >= p * size)); pager(nav, all.length, size, p, go, what); if (move) list.scrollIntoView({ block: 'start' }); }; go(1, false);
}
