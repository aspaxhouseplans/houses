import { readFileSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Real last-changed dates for posts and pages, so search engines know what to read again.
const read = (f) => JSON.parse(readFileSync(new URL(f, import.meta.url), 'utf8'));
const dates = new Map(read('./src/data/content.json').map((e) => [`/${e.slug}/`, new Date(e.modified.replace(' ', 'T') + '+03:00').toISOString()]));
const changed = () => { try { for (const r of read('./src/data/content-live.json').rows) dates.set(`/${r.slug}/`, new Date(r.updated_at).toISOString()); } catch { /* none yet */ } return dates; };

export default defineConfig({
  site: 'https://www.aspaxhouseplans.com',
  trailingSlash: 'always',
  integrations: [sitemap({
    filter: (p) => !/\/(admin|account|login|register|checkout|order|compare|seller-payouts)\/$/.test(p),
    serialize: (item) => { const d = changed().get(new URL(item.url).pathname); if (d) item.lastmod = d; return item; },
  })],
});
