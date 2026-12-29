// Tells Google Images about every plan picture and article cover.
import { full, plans, posts } from '../lib/plans';
import { SITE } from '../config';
const abs = (h: string) => new URL(h, SITE.url).href.replace(/&/g, '&amp;'); const one = (h: string, pics: string[]) => `<url><loc>${abs(h)}</loc>${pics.map((i) => `<image:image><image:loc>${abs(full(i))}</image:loc></image:image>`).join('')}</url>`;
export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">${plans.filter((p) => !p.noindex).map((p) => one(`/product/${p.slug}/`, p.images)).join('')}${posts.filter((p) => p.image && !p.meta?.noindex).map((p) => one(`/${p.slug}/`, [p.image!])).join('')}</urlset>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
