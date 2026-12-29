// Draws a house on a plot, to scale. Feet for the plot, square metres for the house.
export interface Plot { id: string; label: string; w: number; d: number }
export const sqm = (p: Plot) => (p.w * p.d) / 10.7639;
export const share = (foot: number, p: Plot) => Math.round((foot / sqm(p)) * 100);
export function draw(svg: SVGSVGElement, plot: Plot, foot: number) {
  const set = (sel: string, a: Record<string, number | string>) => { const e = svg.querySelector(sel)!; for (const k in a) e.setAttribute(k, String(a[k])); };
  const ft2 = foot * 10.7639;
  const w = Math.min(plot.w - 6, Math.sqrt(ft2 * 1.05)), h = ft2 / w;
  const ox = (100 - plot.w) / 2, oy = 100 - plot.d;
  set('.land', { x: ox, y: oy, width: plot.w, height: plot.d });
  set('.house', { x: ox + (plot.w - w) / 2, y: oy + (plot.d - h) / 2, width: w, height: h });
  set('.dw', { x1: ox, x2: ox + plot.w, y1: 106, y2: 106 });
  set('.dd', { x1: ox - 6, x2: ox - 6, y1: oy, y2: 100 });
  set('.tw', { x: 50, y: 114 }); set('.td', { x: ox - 9, y: oy + plot.d / 2 + 2 });
  svg.querySelector('.tw')!.textContent = `${plot.w} ft`; svg.querySelector('.td')!.textContent = `${plot.d} ft`;
}
