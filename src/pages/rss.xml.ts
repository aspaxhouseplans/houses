import { posts } from '../lib/plans';
import { plain } from '../lib/article';
import { SITE } from '../config';
const x = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
export const GET = () => new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>${x(SITE.name)} Blog</title><link>${SITE.url}/blogs/</link><description>Building costs and house plan advice for Kenya.</description><language>en-ke</language>${posts.map((p) => `<item><title>${x(p.title)}</title><link>${SITE.url}/${p.slug}/</link><guid>${SITE.url}/${p.slug}/</guid><pubDate>${new Date(p.date.replace(' ', 'T') + '+03:00').toUTCString()}</pubDate><description>${x(plain(p.description || p.body).slice(0, 300))}</description></item>`).join('')}</channel></rss>`, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
