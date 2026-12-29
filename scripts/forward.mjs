// After the build: makes a small forwarding page for every old address in public/_redirects.
// The host does not read redirect files, and Google treats an instant forward like this as a permanent move.
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
const site = (await readFile('src/config.ts', 'utf8')).match(/url: '(https:[^']+)'/)[1].replace(/\/$/, '');
const rules = (await readFile('public/_redirects', 'utf8')).split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/)); const done = new Set();
for (const [from, to] of rules) {
  const path = from.replace(/\*$/, '').replace(/\/$/, ''); if (!path || done.has(path)) continue; done.add(path); const file = `dist${path}/index.html`;
  if (await access(file).then(() => true, () => false)) { console.warn(`Not forwarding ${path}: a real page lives there.`); continue; }
  await mkdir(`dist${path}`, { recursive: true });
  await writeFile(file, `<!doctype html><html lang="en-KE"><head><meta charset="utf-8"><title>This page has moved</title><meta http-equiv="refresh" content="0; url=${to}"><link rel="canonical" href="${site}${to}"><script>location.replace(${JSON.stringify(to)} + location.hash)</script></head><body><p>This page has moved. <a href="${to}">Open the new page</a></p></body></html>`);
}
console.log(`${done.size} forwarding pages written.`);
