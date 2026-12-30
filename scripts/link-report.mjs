// After the build: counts the links that point to each page from the main text of other pages, and warns about pages with too few.
import { readdir, readFile } from 'node:fs/promises';
const map = await readFile('dist/sitemap-0.xml', 'utf8'); const pages = [...map.matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map((m) => m[1]); const inn = new Map(pages.map((p) => [p, new Set()])); let total = 0; const bad = new Set(); const files = new Set((await readdir('dist', { recursive: true })).map((f) => '/' + f.replace(/\\/g, '/')));
for (const p of pages) {
  const h = await readFile(`dist${p}index.html`, 'utf8'); const main = h.slice(h.indexOf('<main'), h.indexOf('</main>')); for (const m of main.matchAll(/<a [^>]*href="(\/[^"#?]*)/g)) { const t = m[1]; if (t !== p && inn.has(t)) { inn.get(t).add(p); total++; } else if (!files.has(t + 'index.html') && !files.has(t) && t !== '/') bad.add(`${p} -> ${t}`); }
}
const weak = [...inn].filter(([p, s]) => s.size < 2 && p !== '/').map(([p, s]) => `${p} (${s.size})`); console.log(`Links in the text: ${total} across ${pages.length} pages.${weak.length ? `\nPages with fewer than 2 links to them: ${weak.join(', ')}` : ' Every page has at least 2.'}`); if (bad.size) console.warn(`Links to pages that do not exist:\n${[...bad].join('\n')}`);
