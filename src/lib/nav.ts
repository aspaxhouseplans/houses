import { houses, ksh, plans, thumb } from './plans';
type L = [string, string];
const n = (f: (p: (typeof houses)[number]) => boolean) => houses.filter(f).length;
/** The "Explore all plans" menu. */
export const mega: { title: string; links: { t: string; h: string; i: string; n?: number }[] }[] = [
  { title: 'By bedrooms', links: [
    { t: '1 bedroom', h: '/1-bedroom/', i: 'house', n: n((p) => p.beds === 1) }, { t: '2 bedroom', h: '/2-bedroom-floor-plans/', i: 'house', n: n((p) => p.beds === 2) },
    { t: '3 bedroom', h: '/3-bedroom-floor-plans/', i: 'house', n: n((p) => p.beds === 3) }, { t: '4 bedroom', h: '/4-bedroom-floor-plans/', i: 'house', n: n((p) => p.beds === 4) }, { t: 'Packages of four plans', h: '/shop/?q=package', i: 'stack' } ] },
  { title: 'By roof and shape', links: [
    { t: 'Flat and hidden roof', h: '/shop/?style=flat-roof', i: 'flat', n: n((p) => p.styles.includes('flat-roof')) }, { t: 'Sloping roof', h: '/shop/?style=sloping-roof', i: 'slope', n: n((p) => p.styles.includes('sloping-roof')) },
    { t: 'A-frame', h: '/a-frame-house-plans/', i: 'aframe', n: n((p) => p.styles.includes('a-frame')) }, { t: 'Two storey', h: '/mansionette-house-plans/', i: 'storey', n: n((p) => p.styles.includes('maisonette')) }, { t: 'All house plans', h: '/shop/', i: 'grid', n: plans.length } ] },
  { title: 'By plot and budget', links: [
    { t: 'Fits a 40 × 80 plot', h: '/shop/?plot=40x80', i: 'plot' }, { t: 'Fits a 50 × 100 plot', h: '/50-by-100-house-plans-in-kenya/', i: 'plot' }, { t: 'Up to KSh 5,000', h: '/shop/?max=5000', i: 'tag' }, { t: 'Up to KSh 10,000', h: '/shop/?max=10000', i: 'tag' }, { t: 'With a BOQ', h: '/shop/?boq=1', i: 'file' } ] },
  { title: 'Services', links: [
    { t: 'Custom house design', h: '/custom-floor-plan-design/', i: 'pen' }, { t: 'Print your plans', h: '/blueprint-printing-services-in-kenya/', i: 'printer' }, { t: 'Compare plans', h: '/compare/', i: 'compare' }, { t: 'Building guides', h: '/blogs/', i: 'book' }, { t: 'Contact us', h: '/contact-us/', i: 'chat' } ] },
];
const top = houses[0];
export const feature = { t: top.name, h: `/product/${top.slug}/`, img: thumb(top.images[0]), p: ksh(top.price) };
const beds = (b: number, all: string, towns: L[]): L[] => [[`All ${b} bedroom plans`, all], ['Flat and hidden roof', `/shop/?beds=${b}&style=flat-roof`], ['Sloping roof', `/shop/?beds=${b}&style=sloping-roof`], ['Up to KSh 10,000', `/shop/?beds=${b}&max=10000`], ...towns];
/** Links along the violet bar, each with its own small menu. */
export const bar: { t: string; h: string; sub?: L[]; hot?: boolean }[] = [
  { t: '1 Bedroom', h: '/1-bedroom/' },
  { t: '2 Bedroom', h: '/2-bedroom-floor-plans/', sub: beds(2, '/2-bedroom-floor-plans/', [['2 bedroom in Nairobi', '/2-bedroom-house-plans-in-nairobi/'], ['2 bedroom in Kisumu', '/2-bedroom-house-plans-in-kisumu/'], ['2 bedroom in Mombasa', '/2-bedroom-house-plans-in-mombasa/']]) },
  { t: '3 Bedroom', h: '/3-bedroom-floor-plans/', sub: beds(3, '/3-bedroom-floor-plans/', [['3 bedroom in Nairobi', '/3-bedroom-house-plans-in-nairobi/'], ['3 bedroom in Kiambu', '/3-bedroom-house-plans-in-kiambu/'], ['3 bedroom in Kakamega', '/3-bedroom-house-plans-in-kakamega/']]) },
  { t: '4 Bedroom', h: '/4-bedroom-floor-plans/' }, { t: 'A-Frame', h: '/a-frame-house-plans/' },
  { t: 'Guides', h: '/blogs/', sub: [['Cost of a 2 bedroom house', '/cost-of-building-a-2-bedroom-house-in-kenya/'], ['Cost of a 3 bedroom house', '/cost-of-building-a-3-bedroom-house-in-kenya/'], ['How many bags of cement?', '/how-many-bags-of-cement-for-a-2-bedroom-house-in-kenya/'], ['All building guides', '/blogs/']] },
  { t: 'Printing', h: '/blueprint-printing-services-in-kenya/' }, { t: 'Custom design', h: '/custom-floor-plan-design/' }, { t: 'Deals', h: '/shop/?sort=deal', hot: true },
];
