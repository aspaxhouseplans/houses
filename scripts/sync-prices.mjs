// Runs before each build: copies plans, prices, blog posts and pages from Supabase, so the site matches the admin.
// If Supabase cannot be reached, the build carries on with the last copy saved.
import { readFile, writeFile } from 'node:fs/promises';
const config = await readFile('src/config.ts', 'utf8');
const url = config.match(/SUPABASE_URL = '(.+?)'/)[1];
const key = config.match(/SUPABASE_KEY = '(.+?)'/)[1];
const get = async (path) => {
  const out = [];
  for (let from = 0; ; from += 1000) {
    const res = await fetch(`${url}/rest/v1/${path}`, { headers: { apikey: key, Range: `${from}-${from + 999}` }, signal: AbortSignal.timeout(20000) });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const rows = await res.json(); out.push(...rows); if (rows.length < 1000) return out;
  }
};
try {
  const rows = await get('products?select=id,slug,kind,name,price,regular_price,details&order=id');
  if (!rows.length) throw new Error('no products returned');
  await writeFile('src/data/live.json', JSON.stringify(Object.fromEntries(rows.map((r) => [r.id, { slug: r.slug, kind: r.kind, name: r.name, price: r.price, regular: r.regular_price, details: r.details }]))));
  console.log(`Plans updated: ${rows.length}.`);
} catch (e) { console.warn(`Could not fetch plans (${e.message}). Using the saved ones.`); }
try {
  const [posts, hidden] = await Promise.all([get('content?select=id,type,slug,title,description,seo_title,image,body,meta,published_at,updated_at&order=id'), get('content_hidden?select=id&order=id')]);
  await writeFile('src/data/content-live.json', JSON.stringify({ rows: posts, hidden: hidden.map((h) => h.id) }));
  console.log(`Posts and pages updated: ${posts.length} changed, ${hidden.length} switched off.`);
} catch (e) { console.warn(`Could not fetch posts and pages (${e.message}). Using the saved ones.`); }
