// The media library: every picture on the site, and a window for choosing one while editing.
import { $, btn, chooser, db, el, first, link, pic, picture, say, slice, sure, when } from './dash';
import { original } from './admin-content';
import { SUPABASE_URL } from '../config';
interface Pic { base: string; name: string; own: boolean; at: string; size: number; used: string[] }
const HOME = `${SUPABASE_URL}/storage/v1/object/public/media/`; const FILTERS: [string, string][] = [['', 'All pictures'], ['up', 'Uploaded here'], ['site', 'From the website'], ['free', 'Not used']];

async function load(): Promise<Pic[]> {
  const files: any[] = []; for (let offset = 0; ; offset += 1000) { const { data, error } = await db.storage.from('media').list('', { limit: 1000, offset, sortBy: { column: 'created_at', order: 'desc' } }); if (error) throw new Error(error.message); files.push(...data); if (data.length < 1000) break; }
  const [base, { data: text, error: e1 }, { data: plans, error: e2 }] = await Promise.all([original(), db.from('content').select('id, title, image, body'), db.from('products').select('id, name, details')]); if (e1 || e2) throw new Error((e1 ?? e2)!.message);
  // Where each picture is used, so nobody deletes one that is on show.
  const used = new Map<string, Set<string>>(); const mark = (b: string, where: string) => { if (b) used.set(b, (used.get(b) ?? new Set()).add(where)); }; const changed = new Set(text.map((t) => t.id)); const own = new Map(base.products.map((p: any) => [p.id, p]));
  for (const t of [...text, ...base.content.filter((c: any) => !changed.has(c.id))]) { mark(t.image, t.title); for (const m of (t.body ?? '').matchAll(/(?:\/images\/|(https:\/\/[^"'\s]+\/media\/))([^"'\s]+?)(?:-s)?\.webp/g)) mark((m[1] ?? '') + m[2], t.title); }
  for (const p of plans) for (const i of (p.details as any)?.images ?? (own.get(p.id) as any)?.images ?? []) mark(i, p.name);
  const at = (b: string) => [...(used.get(b) ?? [])];
  return [...files.filter((f) => /\.webp$/.test(f.name) && !/-s\.webp$/.test(f.name)).map((f) => { const name = f.name.slice(0, -5); return { base: HOME + name, name, own: true, at: f.created_at, size: f.metadata?.size ?? 0, used: at(HOME + name) }; }), ...((base as any).images as string[]).map((n) => ({ base: n, name: n, own: false, at: '', size: 0, used: at(n) }))];
}
const match = (p: Pic, q: string, f: string) => (!f || (f === 'up' ? p.own : f === 'site' ? !p.own : !p.used.length)) && `${p.name.replace(/-/g, ' ')} ${p.name} ${p.used.join(' ')}`.toLowerCase().includes(q.trim().toLowerCase());
const image = (p: Pic) => Object.assign(new Image(), { src: pic(p.base), alt: p.name, loading: 'lazy' as const, width: 320, height: 200 });
const many = (n: number) => `${n} ${n === 1 ? 'picture' : 'pictures'}`;
const address = (p: Pic) => new URL(pic(p.base, false), location.origin).href;
async function copy(list: Pic[]) { try { await navigator.clipboard.writeText(list.map(address).join('\n')); say(list.length === 1 ? 'Link copied.' : `${list.length} links copied.`); } catch { prompt('Copy this link:', address(list[0])); } }
/** Uploads files one by one and reports any that fail. */
export async function upload(files: File[], note: (t: string) => void) { const done: string[] = [], bad: string[] = []; for (const [i, f] of files.entries()) { note(`Uploading ${i + 1} of ${files.length}: ${f.name}`); try { done.push(await picture(f)); } catch (e) { bad.push(`${f.name}: ${(e as Error).message}`); } } note([done.length && `${many(done.length)} uploaded.`, ...bad].filter(Boolean).join('\n')); return done; }

let ticked = new Set<string>();
export async function show() {
  const box = $('md-list'), q = $<HTMLInputElement>('md-q'), f = $<HTMLSelectElement>('md-s'); let list: Pic[]; ticked = new Set(); try { list = await load(); } catch (e) { return say(`The pictures did not load: ${(e as Error).message}`); }
  const remove = async (items: Pic[]) => { const on = items.filter((p) => p.used.length); if (!(await sure(`Delete ${many(items.length)}?`, on.length ? `${on.length === 1 ? `"${on[0].name}" is` : `${on.length} of them are`} in use (${[...new Set(on.flatMap((p) => p.used))].slice(0, 3).join('; ')}). Those pages would show an empty space. This cannot be undone.` : 'None of them are used on the site. This cannot be undone.', 'Delete'))) return; const { data, error } = await db.storage.from('media').remove(items.flatMap((p) => [`${p.name}.webp`, `${p.name}-s.webp`])); await show(); say(error?.message ?? (data?.length ? `${many(items.length)} deleted.` : 'Not deleted. Sign in again.')); };
  const bar = () => { const on = list.filter((p) => ticked.has(p.base)); const mine = on.filter((p) => p.own); const b = $('md-bar'); b.hidden = !on.length; b.replaceChildren(el('b', `${on.length} selected`), btn('Copy links', () => copy(on)), ...(mine.length ? [btn(mine.length === on.length ? 'Delete' : `Delete the ${mine.length} uploaded`, () => remove(mine), 'btn sm red')] : []), btn('Clear', () => { ticked.clear(); draw(); }, 'link')); };
  const draw = () => {
    const rows = list.filter((p) => match(p, q.value, f.value)); $('md-n').textContent = many(rows.length); const now = slice(box, rows, draw, 'pictures', 24);
    box.replaceChildren(...(now.length ? now.map((p) => { const c = el('article', '', 'm-card'); const t = el('label', '', 'm-pic'); const i = Object.assign(document.createElement('input'), { type: 'checkbox', checked: ticked.has(p.base) }); i.setAttribute('aria-label', `Select ${p.name}`); i.onchange = () => { i.checked ? ticked.add(p.base) : ticked.delete(p.base); c.classList.toggle('on', i.checked); bar(); }; t.append(image(p), i); c.classList.toggle('on', i.checked);
      const d = el('div'); const b = el('b', p.name); b.title = p.name; d.append(b, el('small', p.own ? `${when(p.at, false)}, ${Math.max(1, Math.round(p.size / 1024))} KB` : 'From the website')); const u = el('small', p.used.length ? `Used in ${p.used.length === 1 ? p.used[0] : `${p.used.length} places`}` : 'Not used', p.used.length ? 'm-used' : ''); u.title = p.used.join('\n'); d.append(u); const a = el('div', '', 'acts'); const v = link('View', address(p), 'btn sm'); v.target = '_blank'; v.rel = 'noopener'; a.append(btn('Copy link', () => copy([p])), v); if (p.own) a.append(btn('Delete', () => remove([p]), 'btn sm red')); d.append(a); c.append(t, d); return c; }) : [el('p', list.length ? 'No pictures match.' : 'No pictures yet.', 'none')])); bar();
  };
  const take = async (files: File[]) => { await upload(files, say); const t = $('msg').textContent!; f.value = 'up'; q.value = ''; first(box); await show(); say(t); };
  $('md-up').replaceChildren(chooser('Upload pictures', take, 'btn buy', true)); const drop = $('md-drop'); drop.ondragover = (e) => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over'); drop.ondrop = (e) => { e.preventDefault(); drop.classList.remove('over'); const x = [...(e.dataTransfer?.files ?? [])]; if (x.length) take(x); };
  $('md-all').onclick = () => { const p = [...box.querySelectorAll<HTMLInputElement>('input')]; const on = p.some((i) => !i.checked); p.forEach((i) => { if (i.checked !== on) i.click(); }); };
  q.oninput = f.onchange = () => { first(box); draw(); }; draw();
}

/** Opens the library in a window. Gives back the pictures chosen, or none if it is closed. */
export function choose(several = false): Promise<string[]> {
  return new Promise((done) => {
    const d = document.createElement('dialog'); d.className = 'sure library'; let out: string[] = []; let list: Pic[] = []; const on = new Set<string>(); const note = el('p', 'Loading pictures…', 'note'); note.setAttribute('role', 'status'); const grid = el('div', '', 'm-grid small'); const q = Object.assign(document.createElement('input'), { type: 'search', placeholder: 'Search pictures' }); q.setAttribute('aria-label', 'Search pictures'); const f = document.createElement('select'); f.setAttribute('aria-label', 'Show'); for (const [v, t] of FILTERS) f.add(new Option(t, v));
    const finish = (x: string[]) => { out = x; d.close(); }; const use = btn('Use these', () => finish([...on]), 'btn add'); use.hidden = !several; use.disabled = true;
    const draw = () => { const rows = list.filter((p) => match(p, q.value, f.value)); const now = slice(grid, rows, draw, 'pictures', 18); grid.replaceChildren(...now.map((p) => { const b = el('button', '', 'm-pick') as HTMLButtonElement; b.type = 'button'; b.append(image(p), el('span', p.name)); b.setAttribute('aria-label', p.name); if (several) b.setAttribute('aria-pressed', String(on.has(p.base))); b.onclick = () => { if (!several) return finish([p.base]); on.has(p.base) ? on.delete(p.base) : on.add(p.base); b.setAttribute('aria-pressed', String(on.has(p.base))); use.disabled = !on.size; use.textContent = on.size ? `Use ${many(on.size)}` : 'Use these'; }; return b; })); note.textContent = rows.length ? '' : 'No pictures match.'; };
    const up = chooser('Upload new', async (files) => { const got = await upload(files, (t) => (note.textContent = t)); if (got.length) finish(got); }, 'btn buy sm', several); q.oninput = f.onchange = () => { first(grid); draw(); };
    const top = el('div', '', 'l-top'); top.append(el('h2', several ? 'Choose pictures' : 'Choose a picture'), btn('Close', () => d.close(), 'btn sm')); const tools = el('div', '', 'tools'); tools.append(q, f, up, use); const body = el('div', '', 'l-body'); body.append(note, grid); d.append(top, tools, body); d.onclose = () => { d.remove(); done(out); }; document.body.append(d); d.showModal(); load().then((l) => { list = l; draw(); }).catch((e) => (note.textContent = `The pictures did not load: ${e.message}`));
  });
}
