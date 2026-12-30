import raw from '../data/products.json';
import live from '../data/live.json';
import content from '../data/content.json';
import liveContent from '../data/content-live.json';

export interface Plan {
  id: number; slug: string; name: string; kind: string; beds: number | null; baths: number | null; storeys: number | null;
  area: number | null; materials: { foundation_blocks?: number; walls_blocks?: number; iron_sheets?: number };
  price: number; regular: number | null; styles: string[]; images: string[]; description: string;
  seoTitle: string; metaDescription: string; views: number; boq: boolean; sheets: string[]; oldSlug: string;
  specs?: [string, string][]; size?: [number, number]; video?: string; alt?: string; short?: string; label?: string; featured?: boolean; popular?: boolean; noindex?: boolean;
}
export interface Entry { id: number; slug: string; title: string; type: string; date: string; modified: string; image: string | null; description: string; body: string; seoTitle?: string; meta?: Meta }
interface Meta { category?: string; tags?: string[]; author?: string; noindex?: boolean; seo_description?: string; kind?: string }

interface Live { slug: string; kind: string; name: string; price: number; regular: number | null; details: Partial<Plan> }
const overlay = live as unknown as Record<string, Live>;
const synced = Object.keys(overlay).length > 0; const base = raw as unknown as Plan[]; const known = new Set(base.map((p) => p.id));
const blank = { beds: null, baths: null, storeys: null, area: null, materials: {}, styles: [], images: [], description: '', seoTitle: '', metaDescription: '', views: 0, boq: false, sheets: [], oldSlug: '' };

/** Everything on sale: the plans in the site's files, with changes and new plans from the admin on top. */
export const all: Plan[] = [
  ...base.filter((p) => !synced || overlay[p.id]).map((p) => { const o = overlay[p.id]; return o ? { ...p, ...o.details, name: o.name, price: o.price, regular: o.regular, kind: o.kind ?? p.kind } : p; }),
  ...Object.entries(overlay).filter(([id]) => !known.has(Number(id))).map(([id, o]) => ({ ...blank, ...o.details, id: Number(id), slug: o.slug, kind: o.kind, name: o.name, price: o.price, regular: o.regular }) as Plan),
].filter((p) => p.images.length > 0).map((p) => ({ ...p, styles: styleOf(p) }));
/** Roof and shape come from the plan itself: the old site had tagged most bungalows as maisonettes. */
function styleOf(p: Plan) {
  const s = p.styles.filter((x) => x !== 'maisonette' && x !== 'bungalow');
  if (/flat roof|hidden roof/i.test(p.name)) s.push('flat-roof');
  if (/skillion|split roof|sloping|single slope|butterfly/i.test(p.name)) s.push('sloping-roof');
  if (p.storeys === 2) s.push('maisonette'); else if (p.kind === 'plan' && p.storeys === 1 && !s.includes('a-frame')) s.push('bungalow');
  return s;
}
export const plans = all.filter((p) => p.kind !== 'service').sort((a, b) => b.views - a.views);
export const houses = plans.filter((p) => p.kind === 'plan');
export const bundles = plans.filter((p) => p.kind === 'bundle');
export const services = all.filter((p) => p.kind === 'service');

const local = (iso: string) => new Date(Date.parse(iso) + 10800000).toISOString().slice(0, 19).replace('T', ' ');
const rows = liveContent.rows as { id: number; type: string; slug: string; title: string; description: string; seo_title: string; image: string | null; body: string; meta?: Meta; published_at: string; updated_at: string }[];
const edited = new Set(rows.map((r) => r.id)); const hidden = new Set(liveContent.hidden as number[]);
/** Posts and pages from the site's files, with anything written or changed in the admin on top. */
export const entries: Entry[] = [
  ...(content as Entry[]).filter((e) => !edited.has(e.id) && !hidden.has(e.id)),
  ...rows.map((r) => ({ id: r.id, type: r.type, slug: r.slug, title: r.title, seoTitle: r.seo_title, description: r.description, image: r.image, body: r.body, meta: r.meta, date: local(r.published_at), modified: local(r.updated_at) })),
];
export const posts = entries.filter((e) => e.type === 'post').sort((a, b) => b.date.localeCompare(a.date));

export const STYLES: Record<string, string> = {
  'flat-roof': 'Flat or hidden roof', 'sloping-roof': 'Sloping roof', 'a-frame': 'A-frame', maisonette: 'Two storey', bungalow: 'Bungalow', 'farm-house': 'Farm house', contemporary: 'Contemporary', modern: 'Modern',
};
export const ksh = (n: number) => 'KSh ' + n.toLocaleString('en-KE');
/** Ground the house covers. The size on the drawing is used where we have it. */
export const footprint = (p: Plan) => (p.size ? Math.round(p.size[0] * p.size[1]) : p.area ? Math.round(p.area / (p.storeys ?? 1)) : null);
/** Pictures are either a name in /images/ or the address of one uploaded in the admin. */
const at = (i: string) => (i.startsWith('https://') ? i : `/images/${i}`);
export const thumb = (i: string) => `${at(i)}-s.webp`;
export const full = (i: string) => `${at(i)}.webp`;

/** Which plans belong on a landing page such as /2-bedroom-floor-plans/ or /3-bedroom-house-plans-in-kisii/. */
export function plansFor(slug: string): { list: Plan[]; query: string } | null {
  const beds = slug.match(/^(?:small-)?(\d)-bedroom/) ?? slug.match(/^(3)-room/);
  if (beds) return { list: houses.filter((p) => p.beds === Number(beds[1])), query: `?beds=${beds[1]}` };
  const style: Record<string, string> = {
    'farm-house-plans': 'farm-house', 'bungalow-house-plans': 'bungalow', 'mansionette-house-plans': 'maisonette',
    'contemporary-house-plans': 'contemporary', 'modern-house-plans': 'modern', 'a-frame-house-plans': 'a-frame', 'flat-roof-house-plans': 'flat-roof',
  };
  if (style[slug]) return { list: houses.filter((p) => p.styles.includes(style[slug])), query: `?style=${style[slug]}` };
  if (slug === 'low-cost-house-plans') return { list: houses.filter((p) => p.area && p.area < 90), query: '?sort=low' };
  if (slug === '50-by-100-house-plans-in-kenya') return { list: houses.filter((p) => (footprint(p) ?? 999) <= 232), query: '?plot=50x100' };
  if (['all-house-plans', 'best-house-plans-in-kenya-and-prices', 'bq-for-2-bedroom-house'].includes(slug)) {
    return slug.startsWith('bq') ? { list: houses.filter((p) => p.boq), query: '?boq=1' } : { list: plans, query: '' };
  }
  return null;
}
