// Runs before each build: copies current prices from Supabase, so pages match what is charged.
// If Supabase cannot be reached, the build carries on with the last prices saved.
import { readFile, writeFile } from 'node:fs/promises';
const config = await readFile('src/config.ts', 'utf8');
const url = config.match(/SUPABASE_URL = '(.+?)'/)[1];
const key = config.match(/SUPABASE_KEY = '(.+?)'/)[1];
try {
  const res = await fetch(`${url}/rest/v1/products?select=id,name,price,regular_price`, {
    headers: { apikey: key }, signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`status ${res.status}`);
  const rows = await res.json();
  if (!rows.length) throw new Error('no products returned');
  await writeFile('src/data/live.json', JSON.stringify(Object.fromEntries(
    rows.map((r) => [r.id, { name: r.name, price: r.price, regular: r.regular_price }]))));
  console.log(`Prices updated for ${rows.length} products.`);
} catch (e) {
  console.warn(`Could not fetch prices (${e.message}). Using the saved ones.`);
}
