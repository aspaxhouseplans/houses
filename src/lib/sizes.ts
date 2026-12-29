// Adds width, height and a description to pictures inside articles, so pages do not jump while loading. Build time only.
import { existsSync } from 'node:fs';
import sharp from 'sharp';
const seen = new Map<string, { width?: number; height?: number }>();
export async function sized(html: string, title: string) {
  for (const [tag, src] of [...html.matchAll(/<img [^>]*src="(\/images\/[^"]+)"[^>]*>/g)].map((m) => [m[0], m[1]])) {
    const file = `./public${decodeURIComponent(src)}`; if (!seen.has(src) && existsSync(file)) seen.set(src, await sharp(file).metadata()); const m = seen.get(src); let out = tag;
    if (m?.width && !/\swidth=/.test(tag)) out = out.replace('<img ', `<img width="${m.width}" height="${m.height}" `);
    if (!/\salt="[^"]+"/.test(tag)) out = out.replace(/\salt(="")?(?=[\s/>])/, '').replace('<img ', `<img alt="${title.replace(/"/g, '&quot;')}" `);
    html = html.replace(tag, out);
  }
  return html;
}
