import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Real last-changed dates for posts and pages, so search engines know what to read again.
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const dates = new Map(read('./src/data/content.json').map((e) => [`/${e.slug}/`, new Date(e.modified.replace(' ', 'T') + '+03:00').toISOString()]));
const changed = () => { try { for (const r of read('./src/data/content-live.json').rows) dates.set(`/${r.slug}/`, new Date(r.updated_at).toISOString()); } catch { /* none yet */ } return dates; };

// Pages and plans marked "Hide from Google" in the admin stay out of the sitemap.
const secret = () => { const s = new Set(); try { for (const r of read('./src/data/content-live.json').rows) if (r.meta?.noindex) s.add(`/${r.slug}/`); for (const p of Object.values(read('./src/data/live.json'))) if (p.details?.noindex) s.add(`/product/${p.slug}/`); } catch { /* none yet */ } return s; };

export default defineConfig({
  site: 'https://www.aspaxhouseplans.com',
  trailingSlash: 'always',
  integrations: [sitemap({
    filter: (p) => !/\/(admin|account|login|register|checkout|order|compare|seller-payouts)\/$/.test(p) && !secret().has(new URL(p).pathname),
    serialize: (item) => { const d = changed().get(new URL(item.url).pathname); if (d) item.lastmod = d; return item; },
  })],
});
