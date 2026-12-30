// After the build: sorts the one long sitemap into named ones (plans, house plan pages, blog, other pages),
// adds the plan pictures, and writes the index under the names search engines and WordPress users expect.
import { readFile, rm, writeFile } from 'node:fs/promises';

const read = (f) => readFile(f, 'utf8'); const SITE = 'https://www.aspaxhouseplans.com';
const urls = [...(await read('dist/sitemap-0.xml')).matchAll(/<url><loc>([^<]*)<\/loc>(?:<lastmod>([^<]*)<\/lastmod>)?/g)].map((m) => ({ loc: m[1], mod: m[2] ?? '' }));
const pics = new Map([...(await read('dist/image-sitemap.xml')).matchAll(/<url><loc>([^<]*)<\/loc>(.*?)<\/url>/g)].map((m) => [m[1], m[2]]));
const posts = new Set((await read('dist/rss.xml')).match(/<link>[^<]*<\/link>/g).map((l) => l.slice(6, -7)));
const kind = ({ loc }) => { const p = loc.replace(SITE, ''); if (p.startsWith('/product/')) return 'product'; if (posts.has(loc) || p.startsWith('/blogs/')) return 'post'; return /bedroom|room-house|house-plans|a-frame|bungalow|^\/shop\//.test(p) ? 'house-plans' : 'page'; };

const top = '<?xml version="1.0" encoding="UTF-8"?>\n'; const ns = 'xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"'; const parts = []; let total = 0;
for (const name of ['product', 'house-plans', 'post', 'page']) {
  const list = urls.filter((u) => kind(u) === name); if (!list.length) continue; total += list.length;
  await writeFile(`dist/${name}-sitemap.xml`, `${top}<urlset ${ns} xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${list.map((u) => `<url><loc>${u.loc}</loc>${u.mod && `<lastmod>${u.mod}</lastmod>`}${pics.get(u.loc) ?? ''}</url>`).join('\n')}\n</urlset>\n`);
  const last = list.map((u) => u.mod).sort().at(-1); parts.push(`<sitemap><loc>${SITE}/${name}-sitemap.xml</loc>${last && `<lastmod>${last}</lastmod>`}</sitemap>`); console.log(`${name}-sitemap.xml: ${list.length}`);
}
if (total !== urls.length || !total) throw new Error('The sitemaps do not hold every page.');
const index = `${top}<sitemapindex ${ns}>\n${parts.join('\n')}\n</sitemapindex>\n`; for (const f of ['sitemap_index.xml', 'sitemap-index.xml', 'sitemap.xml']) await writeFile(`dist/${f}`, index); await rm('dist/sitemap-0.xml');
