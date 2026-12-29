import raw from '../data/products.json';
import live from '../data/live.json';
import content from '../data/content.json';

export interface Plan {
  id: number; slug: string; name: string; kind: string; beds: number | null; baths: number | null; storeys: number | null;
  area: number | null; materials: { foundation_blocks?: number; walls_blocks?: number; iron_sheets?: number };
  price: number; regular: number | null; styles: string[]; images: string[]; description: string;
  seoTitle: string; metaDescription: string; views: number; boq: boolean; sheets: string[]; oldSlug: string;
}
export interface Entry { id: number; slug: string; title: string; type: string; date: string; modified: string; image: string | null; description: string; body: string }

const overlay = live as Record<string, { name: string; price: number; regular: number | null }>;
const synced = Object.keys(overlay).length > 0;

/** Everything on sale. Once prices have been fetched, anything switched off in the admin page is left out. */
export const all: Plan[] = (raw as Plan[])
  .filter((p) => !synced || overlay[p.id])
  .map((p) => (overlay[p.id] ? { ...p, ...overlay[p.id] } : p))
  .map((p) => ({ ...p, styles: styleOf(p) }));
/** Roof and shape come from the plan itself: the old site had tagged most bungalows as maisonettes. */
function styleOf(p: Plan) {
  const s = p.styles.filter((x) => x !== 'maisonette');
  if (/flat roof|hidden roof/i.test(p.name)) s.push('flat-roof');
  if (/skillion|split roof|sloping|single slope|butterfly/i.test(p.name)) s.push('sloping-roof');
  if (p.storeys === 2) s.push('maisonette');
  return s;
}
export const plans = all.filter((p) => p.kind !== 'service').sort((a, b) => b.views - a.views);
export const houses = plans.filter((p) => p.kind === 'plan');
export const bundles = plans.filter((p) => p.kind === 'bundle');
export const services = all.filter((p) => p.kind === 'service');

export const entries = content as Entry[];
export const posts = entries.filter((e) => e.type === 'post').sort((a, b) => b.date.localeCompare(a.date));

export const STYLES: Record<string, string> = {
  'flat-roof': 'Flat or hidden roof', 'sloping-roof': 'Sloping roof', 'a-frame': 'A-frame', maisonette: 'Two storey', bungalow: 'Bungalow', 'farm-house': 'Farm house', contemporary: 'Contemporary', modern: 'Modern',
};
export const ksh = (n: number) => 'KSh ' + n.toLocaleString('en-KE');
export const footprint = (p: Plan) => (p.area ? Math.round(p.area / (p.storeys ?? 1)) : null);
export const thumb = (i: string) => `/images/${i}-s.webp`;
export const full = (i: string) => `/images/${i}.webp`;

/** Which plans belong on a landing page such as /2-bedroom-floor-plans/ or /3-bedroom-house-plans-in-kisii/. */
export function plansFor(slug: string): { list: Plan[]; query: string } | null {
  const beds = slug.match(/^(?:small-)?(\d)-bedroom/) ?? slug.match(/^(3)-room/);
  if (beds) return { list: houses.filter((p) => p.beds === Number(beds[1])), query: `?beds=${beds[1]}` };
  const style: Record<string, string> = {
    'farm-house-plans': 'farm-house', 'bungalow-house-plans': 'bungalow', 'mansionette-house-plans': 'maisonette',
    'contemporary-house-plans': 'contemporary', 'modern-house-plans': 'modern', 'a-frame-house-plans': 'a-frame',
  };
  if (style[slug]) return { list: houses.filter((p) => p.styles.includes(style[slug])), query: `?style=${style[slug]}` };
  if (slug === '50-by-100-house-plans-in-kenya') return { list: houses.filter((p) => (footprint(p) ?? 999) <= 232), query: '?plot=50x100' };
  if (['all-house-plans', 'best-house-plans-in-kenya-and-prices', 'bq-for-2-bedroom-house'].includes(slug)) {
    return slug.startsWith('bq') ? { list: houses.filter((p) => p.boq), query: '?boq=1' } : { list: plans, query: '' };
  }
  return null;
}
