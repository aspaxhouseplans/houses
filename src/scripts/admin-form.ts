// Pieces shared by the add and edit screens: picture drop zone, tags, letter counts and the status dot.
import { btn, el, say } from './dash';

/** "12/60" next to a label. Turns red when the text is longer than Google shows. */
export function count(input: HTMLInputElement | HTMLTextAreaElement, out: HTMLElement, max: number, fallback = () => '') {
  const n = (input.value || fallback()).length; out.textContent = `${n}/${max}`; out.classList.toggle('no', n > max);
}
export const dot = (d: HTMLElement, s: string) => { d.className = `dot ${s}`; };

/** A box to drop pictures on, with the media library as a second way in. */
export function zone(several: boolean, on: (p: string[]) => void) {
  const w = el('div', '', 'zone'); const l = el('label', '', 'z-in'); const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: several, className: 'sr' });
  const ic = el('span', '', 'z-ic'); ic.innerHTML = document.querySelector('#ed-icons [data-i="cloud"]')!.innerHTML; const t = el('b', several ? 'Upload pictures' : 'Upload a picture'); const s = el('span', 'Drop here or click to choose'); l.append(ic, t, s, i);
  const take = async (f: File[]) => { if (!f.length) return; const { upload } = await import('./admin-media'); w.classList.add('busy'); let m = ''; const got = await upload(several ? f : f.slice(0, 1), (x) => { m = x; s.textContent = x; }); w.classList.remove('busy'); s.textContent = 'Drop here or click to choose'; if (got.length < (several ? f.length : 1)) say(m); if (got.length) on(got); };
  i.onchange = () => { const f = [...(i.files ?? [])]; i.value = ''; take(f); };
  l.ondragover = (e) => { e.preventDefault(); w.classList.add('over'); }; l.ondragleave = () => w.classList.remove('over'); l.ondrop = (e) => { e.preventDefault(); w.classList.remove('over'); take([...(e.dataTransfer?.files ?? [])]); };
  w.append(l, btn('Choose from media', async () => { const { choose } = await import('./admin-media'); const x = await choose(several); if (x.length) on(x); }, 'btn sm')); return w;
}

/** Tags: type one and press Enter or a comma. */
export function tags(box: HTMLElement, start: string[], changed: () => void) {
  const list = [...start]; const i = Object.assign(document.createElement('input'), { placeholder: 'Type a tag, then press Enter', maxLength: 40 }); i.setAttribute('aria-label', 'Add a tag'); const chips = el('div', '', 'tags');
  const draw = () => { chips.replaceChildren(...list.map((t) => { const b = btn('', () => { list.splice(list.indexOf(t), 1); changed(); draw(); i.focus(); }, 'tag'); b.append(el('span', t), el('i', '×')); b.setAttribute('aria-label', `Remove tag ${t}`); return b; })); chips.hidden = !list.length; };
  const add = () => { let any = false; for (const t of i.value.split(',').map((x) => x.trim()).filter(Boolean)) if (!list.some((x) => x.toLowerCase() === t.toLowerCase()) && list.length < 15) { list.push(t); any = true; } i.value = ''; if (any) { changed(); draw(); } };
  i.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(); } }; i.onblur = add; draw(); box.replaceChildren(i, chips); return () => { add(); return [...list]; };
}

/** Name and value pairs, such as "Roof type: Hidden roof". */
export function pairs(box: HTMLElement, start: [string, string][], changed: () => void) {
  const rows = el('div', '', 'pairs'); const line = (n = '', v = '') => { const r = el('div', '', 'pair'); const mk = (x: string, p: string, l: string) => { const i = Object.assign(document.createElement('input'), { value: x, placeholder: p, maxLength: 120 }); i.setAttribute('aria-label', l); i.oninput = changed; return i; }; const x = btn('×', () => { r.remove(); changed(); }, 'p-x'); x.setAttribute('aria-label', 'Remove this detail'); r.append(mk(n, 'Name, such as Roof type', 'Detail name'), mk(v, 'Value, such as Hidden roof', 'Detail value'), x); rows.append(r); return r; };
  start.forEach(([n, v]) => line(n, v)); box.replaceChildren(rows, btn('+ Add a detail', () => { line().querySelector('input')!.focus(); }));
  return () => [...rows.children].map((r) => [...r.querySelectorAll('input')].map((i) => i.value.trim()) as [string, string]).filter(([n, v]) => n && v);
}
