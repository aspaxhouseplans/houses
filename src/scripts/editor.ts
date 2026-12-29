// The visual editor for posts, pages and plan descriptions. Loaded only when an editing screen opens.
import { Editor } from '@tiptap/core';
import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { el, picture, say, sure } from './dash';
import { decorate, plain } from '../lib/article';

export interface Writer { html: () => string; destroy: () => void }
const icon = (n: string) => document.querySelector(`#ed-icons [data-i="${n}"]`)!.innerHTML;
export function writer(box: HTMLElement, start: string, changed: () => void): Writer {
  const tools = el('div', '', 'e-tools'); tools.setAttribute('role', 'toolbar'); tools.setAttribute('aria-label', 'Formatting'); const area = el('div', '', 'e-area prose'); const code = Object.assign(document.createElement('textarea'), { className: 'e-code', hidden: true, spellcheck: false }); code.setAttribute('aria-label', 'HTML'); const view = el('div', '', 'e-area prose'); view.hidden = true; const foot = el('p', '', 'note e-foot'); box.replaceChildren(tools, area, code, view, foot);
  let mode = 'write'; let touched = false; let quiet = true;
  const ed = new Editor({ element: area, content: start, extensions: [StarterKit.configure({ heading: { levels: [2, 3, 4] }, link: { openOnClick: false, HTMLAttributes: { target: null, rel: null } } }), Image, TableKit.configure({ table: { resizable: false } }), TextAlign.configure({ types: ['heading', 'paragraph'] }), Placeholder.configure({ placeholder: 'Start writing here…' })],
    editorProps: { attributes: { 'aria-label': 'Text', role: 'textbox', 'aria-multiline': 'true' }, handleDrop: (_v, e) => files([...((e as DragEvent).dataTransfer?.files ?? [])]), handlePaste: (_v, e) => files([...((e as ClipboardEvent).clipboardData?.files ?? [])]) },
    onUpdate: () => { if (!quiet) { touched = true; changed(); } state(); }, onSelectionUpdate: () => state() });
  quiet = false;
  function files(list: File[]) { const p = list.filter((f) => /^image\//.test(f.type)); if (!p.length) return false; add(p); return true; }
  function insert(src: string) { const alt = prompt('Describe this picture in a few words. It helps Google and people who cannot see it.', '') ?? ''; ed.chain().focus().setImage({ src, alt }).run(); }
  async function add(list: File[]) { for (const f of list) { say('Adding the picture…'); try { insert(`${await picture(f)}.webp`); say(''); } catch (e) { say(`Picture not added: ${(e as Error).message}`); } } }
  const b = (n: string, label: string, run: () => void, on?: () => boolean) => { const x = el('button') as HTMLButtonElement; x.type = 'button'; x.innerHTML = icon(n); x.title = label; x.setAttribute('aria-label', label); x.onclick = run; (x as any).on = on; return x; };
  const c = () => ed.chain().focus(); const sep = () => el('i', '', 'sep');
  const kind = document.createElement('select'); kind.setAttribute('aria-label', 'Text style'); for (const [v, t] of [['0', 'Normal text'], ['2', 'Heading'], ['3', 'Smaller heading'], ['4', 'Smallest heading']]) kind.add(new Option(t, v)); kind.onchange = () => { const l = Number(kind.value); l ? c().setHeading({ level: l as 2 }).run() : c().setParagraph().run(); };
  const chain = () => { const old = ed.getAttributes('link').href ?? ''; const u = prompt('Where should this link go? Use /shop/ for a page on this site, or a full https:// address. Leave empty to remove the link.', old); if (u === null) return; const h = u.trim(); if (!h) return void c().extendMarkRange('link').unsetLink().run(); if (!/^(https?:\/\/|\/|#|mailto:|tel:)/i.test(h)) return say('Start the link with / or https://'); const r = c().extendMarkRange('link'); ed.state.selection.empty && !ed.isActive('link') ? r.insertContent([{ type: 'text', text: h, marks: [{ type: 'link', attrs: { href: h } }] }]).run() : r.setLink({ href: h }).run(); };
  const photo = b('photo', 'Add pictures', async () => { const { choose } = await import('./admin-media'); for (const x of await choose(true)) insert(`${/^https:/.test(x) ? x : `/images/${x}`}.webp`); });
  const grid = el('span', '', 'e-table'); grid.hidden = true; for (const [t, f] of [['Add row', () => c().addRowAfter().run()], ['Add column', () => c().addColumnAfter().run()], ['Remove row', () => c().deleteRow().run()], ['Remove column', () => c().deleteColumn().run()], ['Remove table', () => c().deleteTable().run()]] as [string, () => void][]) { const x = el('button', t, 'e-t') as HTMLButtonElement; x.type = 'button'; x.onclick = f; grid.append(x); }
  const write = [kind, sep(), b('bold', 'Bold', () => c().toggleBold().run(), () => ed.isActive('bold')), b('italic', 'Italic', () => c().toggleItalic().run(), () => ed.isActive('italic')), b('underline', 'Underline', () => c().toggleUnderline().run(), () => ed.isActive('underline')), b('strike', 'Strike through', () => c().toggleStrike().run(), () => ed.isActive('strike')), sep(), b('ul', 'Bullet list', () => c().toggleBulletList().run(), () => ed.isActive('bulletList')), b('ol', 'Numbered list', () => c().toggleOrderedList().run(), () => ed.isActive('orderedList')), b('quote', 'Quote', () => c().toggleBlockquote().run(), () => ed.isActive('blockquote')), sep(), b('chain', 'Link', chain, () => ed.isActive('link')), photo, b('table', 'Table', () => c().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), () => ed.isActive('table')), sep(), b('al', 'Align left', () => c().setTextAlign('left').run()), b('ac', 'Align centre', () => c().setTextAlign('center').run(), () => ed.isActive({ textAlign: 'center' })), sep(), b('undo', 'Undo', () => c().undo().run()), b('redo', 'Redo', () => c().redo().run()), grid];
  const modes = el('span', '', 'seg'); for (const [v, t] of [['write', 'Write'], ['look', 'Preview'], ['html', 'HTML']]) { const l = el('label'); const i = Object.assign(document.createElement('input'), { type: 'radio', name: `mode-${box.id}`, value: v, checked: v === 'write' }); i.onchange = () => turn(v); l.append(i, el('span', t)); modes.append(l); }
  tools.append(...write, modes);
  const html = () => (mode === 'html' ? code.value : touched ? ed.getHTML().replace(/<p><\/p>$/, '') : start);
  async function turn(v: string) {
    if (mode === 'html' && v !== 'html') { const now = code.value; if (now !== start) { start = now; touched = false; quiet = true; ed.commands.setContent(now); quiet = false; } }
    if (v === 'html') code.value = html(); if (v === 'look') { const { default: purify } = await import('dompurify'); mode = mode === 'html' ? 'write' : mode; view.innerHTML = purify.sanitize(decorate(html()).html); }
    mode = v; area.hidden = v !== 'write'; code.hidden = v !== 'html'; view.hidden = v !== 'look'; write.forEach((x) => (x.classList.toggle('off', v !== 'write'))); state();
  }
  code.oninput = () => { changed(); state(); };
  function state() { tools.querySelectorAll<HTMLButtonElement>('button').forEach((x) => { const on = (x as any).on; if (on) x.setAttribute('aria-pressed', String(on())); }); kind.value = String([2, 3, 4].find((l) => ed.isActive('heading', { level: l })) ?? 0); grid.hidden = !ed.isActive('table'); const t = plain(html()); const n = t ? t.split(' ').length : 0; foot.textContent = `${n.toLocaleString('en-KE')} words`; }
  const head = document.querySelector<HTMLElement>('[data-view]:not([hidden]) .e-top'); const see = new ResizeObserver(() => tools.style.setProperty('--under', `${(head?.offsetHeight ?? 64) + 2}px`)); if (head) see.observe(head);
  state(); void sure; return { html, destroy: () => { see.disconnect(); ed.destroy(); } };
}
