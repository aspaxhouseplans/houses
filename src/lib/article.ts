// Shared by the build, the live page refresh and the editor preview.
export const plain = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&#0?39;|&rsquo;|&#8217;/g, '’').replace(/\s+/g, ' ').trim();
export const minutes = (h: string) => Math.max(1, Math.round(plain(h).split(' ').length / 220));
export const slugify = (t: string) => t.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 90).replace(/-+$/, '');
export const day = (d: string) => new Date(/[TZ]/.test(d) ? d : d.replace(' ', 'T') + '+03:00').toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Nairobi' });
/** Adds heading links, scrolling tables and lazy pictures, and lists the headings. */
export function decorate(body: string) {
  const toc: { id: string; t: string }[] = []; const used = new Set<string>();
  const html = body.replace(/<h2([^>]*)>(.*?)<\/h2>/gs, (_, a: string, t: string) => { const text = plain(t); if (!text) return ''; let id = slugify(text) || 'part'; while (used.has(id)) id += '-2'; used.add(id); toc.push({ id, t: text }); return `<h2${a.replace(/\sid="[^"]*"/, '')} id="${id}">${t}</h2>`; })
    .replace(/<table/g, '<div class="scroll"><table').replace(/<\/table>/g, '</table></div>').replace(/<img (?![^>]*loading=)/g, '<img loading="lazy" ');
  return { html, toc };
}
