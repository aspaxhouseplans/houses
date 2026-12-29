// One-series bar chart with a tooltip that works with mouse, touch and keyboard.
export interface Bar { label: string; full: string; value: number }
const NS = 'http://www.w3.org/2000/svg';
const mk = (t: string, a: Record<string, string | number>, text = '') => { const e = document.createElementNS(NS, t); for (const [k, v] of Object.entries(a)) e.setAttribute(k, String(v)); if (text) e.textContent = text; return e; };
const short = (n: number) => (n >= 1e6 ? `${+(n / 1e6).toFixed(1)}M` : n >= 1000 ? `${+(n / 1000).toFixed(1)}k` : String(n));
export function bars(box: HTMLElement, list: Bar[], title: string) {
  const W = Math.max(280, box.clientWidth), H = 270, L = 52, B = 30, T = 12; const max = Math.max(...list.map((b) => b.value)); const top = Math.max(max, 4); const pow = 10 ** Math.floor(Math.log10(top / 4)); const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s * 4 >= top)!; const lim = step * 4;
  const y = (v: number) => H - B - (v / lim) * (H - B - T); const svg = mk('svg', { viewBox: `0 0 ${W} ${H}`, role: 'group', 'aria-label': title }); const tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true;
  if (max > 0) for (let i = 1; i <= 4; i++) svg.append(mk('line', { x1: L, x2: W, y1: y(i * step), y2: y(i * step), stroke: '#e6e0f3' }), mk('text', { x: L - 10, y: y(i * step) + 5, 'text-anchor': 'end' }, short(i * step)));
  svg.append(mk('line', { x1: L, x2: W, y1: H - B, y2: H - B, stroke: '#8f82ad' })); const slot = (W - L) / list.length; const w = Math.min(24, slot * 0.6); const skip = slot < 34 ? 2 : 1;
  list.forEach((b, i) => {
    const cx = L + slot * (i + 0.5), h = H - B - y(b.value), r = Math.min(4, h); const g = mk('g', {}); if (h > 0) g.append(mk('path', { class: 'b', fill: '#6f2bdc', d: `M${cx - w / 2} ${H - B}v${-(h - r)}q0 ${-r} ${r} ${-r}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - r}z` })); if ((list.length - 1 - i) % skip === 0) g.append(mk('text', { x: cx, y: H - 8, 'text-anchor': 'middle' }, b.label));
    const hit = mk('rect', { class: 'hit', x: L + slot * i, y: T, width: slot, height: H - B - T, tabindex: 0, role: 'img', 'aria-label': `${b.full}: KSh ${b.value.toLocaleString('en-KE')}` }); const show = () => { const v = document.createElement('b'); v.textContent = `KSh ${b.value.toLocaleString('en-KE')}`; tip.replaceChildren(v, b.full); tip.hidden = false; tip.style.left = `${Math.min(Math.max(cx, 80), W - 80)}px`; tip.style.top = `${Math.max(y(b.value), 62)}px`; }; const hide = () => (tip.hidden = true);
    hit.addEventListener('pointerenter', show); hit.addEventListener('pointerleave', hide); hit.addEventListener('focus', show); hit.addEventListener('blur', hide); g.append(hit); svg.append(g);
  });
  box.replaceChildren(svg, tip); if (!max) { const p = document.createElement('p'); p.className = 'none'; p.style.cssText = 'position:absolute;inset:60px 0 auto;pointer-events:none'; p.textContent = 'Your first payment will show here.'; box.append(p); }
}
