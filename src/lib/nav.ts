import { footprint, houses, ksh, plans, posts, thumb, type Plan } from './plans';
import { minutes } from './article';
import { PRINT_PAGE } from '../config';
export interface Link { t: string; h: string; i: string; n?: number; d?: string }
export interface Panel { i: string; title: string; note: string; h: string; all: string; items: Link[]; side: { title: string; links: Link[]; more: [string, string] }; pick: { tag: string; img: string; off: number; name: string; h: string; price?: string; was?: string; go: string; to: string } }
export interface Item { t: string; h: string; hot?: boolean; panel?: Panel }

type F = (p: Plan) => boolean;
const n = (f: F) => houses.filter(f).length; const off = (p: Plan) => (p.regular ? Math.round((1 - p.price / p.regular) * 100) : 0);
const styles: [string, string, string][] = [['Flat and hidden roof', 'flat-roof', 'flat'], ['Sloping roof', 'sloping-roof', 'slope'], ['A-frame', 'a-frame', 'aframe'], ['Two storey', 'maisonette', 'storey']];
const budgets = [3500, 5000, 10000, 15000, 20000];
const count = (x: number) => `${x} ${x === 1 ? 'plan' : 'plans'}`;
const seen = (l: Link[]) => l.filter((x) => x.n === undefined || x.n > 0);
const pick = (p: Plan, tag: string, go: string, to: string): Panel['pick'] => ({ tag, img: thumb(p.images[0]), off: off(p), name: p.name, h: `/product/${p.slug}/`, price: ksh(p.price), was: p.regular ? ksh(p.regular) : undefined, go, to });

const beds = (b: number, h: string, towns: string[] = []): Item => {
  const mine: F = (p) => p.beds === b; const list = houses.filter(mine); const kinds = styles.filter(([, s]) => n((p) => mine(p) && p.styles.includes(s)) > 0);
  return { t: `${b} Bedroom`, h, panel: { i: 'bed', title: `${b} bedroom house plans`, note: `${count(list.length)}, ${kinds.length} roof styles`, h, all: `Shop all ${b} bedroom`, items: seen([
    ...kinds.map(([t, s, i]) => ({ t, h: `/shop/?beds=${b}&style=${s}`, i, n: n((p) => mine(p) && p.styles.includes(s)) })),
    { t: 'With a BOQ', h: `/shop/?beds=${b}&boq=1`, i: 'boq', n: n((p) => mine(p) && p.boq) }, { t: 'Fits a 50 × 100 plot', h: `/shop/?beds=${b}&plot=50x100`, i: 'plot', n: n((p) => mine(p) && (footprint(p) ?? 999) <= 232) },
    ...towns.map((t) => ({ t: `${b} bedroom in ${t}`, h: `/${b}-bedroom-house-plans-in-${t.toLowerCase()}/`, i: 'pin', d: 'County guide' })) ]).slice(0, 9),
    side: { title: 'By budget', links: seen(budgets.map((m) => ({ t: `Up to ${ksh(m)}`, h: `/shop/?beds=${b}&max=${m}`, i: 'tag', n: n((p) => mine(p) && p.price <= m) }))), more: ['All prices', h] }, pick: pick(list[0], 'Top pick', `Shop ${b} bedroom`, h) } };
};
const byOff = [...houses].sort((a, b) => off(b) - off(a)); const af = houses.filter((p) => p.styles.includes('a-frame')); const latest = posts[0];

/** The violet bar. Each entry with a panel opens it on hover, or with the keyboard. */
export const bar: Item[] = [
  beds(1, '/1-bedroom/'), beds(2, '/2-bedroom-floor-plans/', ['Nairobi', 'Kisumu', 'Mombasa', 'Kiambu', 'Meru']), beds(3, '/3-bedroom-floor-plans/', ['Nairobi', 'Kiambu', 'Kakamega', 'Kisii', 'Nyeri']), beds(4, '/4-bedroom-floor-plans/'),
  { t: 'A-Frame', h: '/a-frame-house-plans/', panel: { i: 'aframe', title: 'A-frame house plans', note: count(af.length), h: '/a-frame-house-plans/', all: 'Shop all A-frame', items: seen([1, 2, 3, 4].map((b) => ({ t: `${b} bedroom A-frame`, h: `/shop/?beds=${b}&style=a-frame`, i: 'aframe', n: af.filter((p) => p.beds === b).length }))),
    side: { title: 'By budget', links: seen(budgets.map((m) => ({ t: `Up to ${ksh(m)}`, h: `/shop/?style=a-frame&max=${m}`, i: 'tag', n: af.filter((p) => p.price <= m).length }))), more: ['All prices', '/a-frame-house-plans/'] }, pick: pick(af[0] ?? houses[0], 'Top pick', 'Shop A-frame', '/a-frame-house-plans/') } },
  { t: 'Blog', h: '/blogs/', panel: { i: 'news', title: 'Building guides', note: `${posts.length} articles for people building in Kenya`, h: '/blogs/', all: 'Read the blog', items: posts.slice(1, 7).map((p) => ({ t: p.title, h: `/${p.slug}/`, i: 'news', d: `${minutes(p.body)} min read` })),
    side: { title: 'Cost to build', links: [['1 bedroom house', '/cost-of-building-a-1-bedroom-house-in-kenya/'], ['2 bedroom house', '/cost-of-building-a-2-bedroom-house-in-kenya/'], ['3 bedroom house', '/cost-of-building-a-3-bedroom-house-in-kenya/']].filter(([, h]) => posts.some((p) => `/${p.slug}/` === h)).map(([t, h]) => ({ t, h, i: 'coins' })), more: ['All articles', '/blogs/'] },
    pick: latest?.image ? { tag: 'Latest article', img: thumb(latest.image), off: 0, name: latest.title, h: `/${latest.slug}/`, go: 'Read the article', to: `/${latest.slug}/` } : pick(houses[0], 'Top pick', 'Shop plans', '/shop/') } },
  { t: 'Printing', h: PRINT_PAGE },
  { t: 'More', h: '/shop/', panel: { i: 'grid', title: 'More from Aspax', note: 'Services and help', h: '/shop/', all: 'Shop all plans', items: [
    { t: 'Custom house design', h: '/custom-floor-plan-design/', i: 'pen', d: 'Drawn for your plot' }, { t: 'Print your plans', h: PRINT_PAGE, i: 'printer', d: 'Delivered in Kenya' }, { t: 'Compare plans', h: '/compare/', i: 'compare', d: 'Up to three together' }, { t: 'Packages', h: '/shop/?q=package', i: 'stack', d: 'Four plans in one' }, { t: 'My account', h: '/account/', i: 'user', d: 'Plans and orders' }, { t: 'Contact us', h: '/contact-us/', i: 'chat', d: 'Pioneer House, Nairobi' } ],
    side: { title: 'About Aspax', links: [{ t: 'About us', h: '/about-us/', i: 'house' }, { t: 'Our team', h: '/meet-our-team/', i: 'users' }, { t: 'Returns and changes', h: '/return-policy/', i: 'refresh' }], more: ['Contact us', '/contact-us/'] }, pick: pick(houses[1], 'Most viewed', 'See this plan', `/product/${houses[1].slug}/`) } },
  { t: 'Deals', h: '/shop/?sort=deal', hot: true, panel: { i: 'percent', title: 'Biggest savings', note: `${count(houses.filter((p) => off(p) > 0).length)} on offer`, h: '/shop/?sort=deal', all: 'Shop all deals', items: byOff.slice(1, 7).map((p) => ({ t: p.name, h: `/product/${p.slug}/`, i: 'house', d: `${ksh(p.price)}, ${off(p)}% off` })),
    side: { title: 'By budget', links: seen(budgets.map((m) => ({ t: `Up to ${ksh(m)}`, h: `/shop/?max=${m}`, i: 'tag', n: n((p) => p.price <= m) }))), more: ['All plans', '/shop/'] }, pick: pick(byOff[0], 'Best deal', 'Shop deals', '/shop/?sort=deal') } },
];

const roofs = (b: number): Link[] => seen(styles.map(([t, s, i]) => ({ t, h: `/shop/?beds=${b}&style=${s}`, i, n: n((p) => p.beds === b && p.styles.includes(s)) })));
/** The "Explore all plans" list. Entries with `sub` open underneath on hover or tap. */
export const explore: (Link & { sub?: Link[] })[] = [
  { t: '1 bedroom', h: '/1-bedroom/', i: 'bed', sub: roofs(1) }, { t: '2 bedroom', h: '/2-bedroom-floor-plans/', i: 'bed', sub: roofs(2) }, { t: '3 bedroom', h: '/3-bedroom-floor-plans/', i: 'bed', sub: roofs(3) }, { t: '4 bedroom', h: '/4-bedroom-floor-plans/', i: 'bed', sub: roofs(4) },
  { t: 'Low cost and small', h: '/low-cost-house-plans/', i: 'tag' }, { t: 'Bungalow', h: '/bungalow-house-plans/', i: 'house' }, { t: 'Flat and hidden roof', h: '/flat-roof-house-plans/', i: 'flat' }, { t: 'Sloping roof', h: '/shop/?style=sloping-roof', i: 'slope' }, { t: 'A-frame', h: '/a-frame-house-plans/', i: 'aframe' }, { t: 'Two storey', h: '/mansionette-house-plans/', i: 'storey' },
  { t: 'By plot size', h: '/50-by-100-house-plans-in-kenya/', i: 'plot', sub: [{ t: '40 × 80 ft', h: '/shop/?plot=40x80', i: 'plot' }, { t: '50 × 100 ft', h: '/shop/?plot=50x100', i: 'plot' }, { t: '100 × 100 ft', h: '/shop/?plot=100x100', i: 'plot' }] },
  { t: 'By budget', h: '/shop/?max=5000', i: 'tag', sub: budgets.map((m) => ({ t: `Up to ${ksh(m)}`, h: `/shop/?max=${m}`, i: 'tag' })) }, { t: 'With a BOQ', h: '/shop/?boq=1', i: 'boq' }, { t: 'Packages of four plans', h: '/shop/?q=package', i: 'stack' },
  { t: 'Print your plans', h: PRINT_PAGE, i: 'printer' }, { t: 'Custom house design', h: '/custom-floor-plan-design/', i: 'pen' }, { t: 'Blog', h: '/blogs/', i: 'news' },
];
export const total = plans.length;
