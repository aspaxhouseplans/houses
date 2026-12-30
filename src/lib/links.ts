// Automatic internal links. Every build reads the current plans, pages and posts, works out what each one is about,
// and links the first natural mention of it from the text of the others. New posts and plans join in by themselves.
//
// The map has three levels: the home page and shop, then hub pages (bedrooms, styles, plot size, BOQ), then plans and guides.
// Plans point up to their hubs and sideways to similar plans. Guides point to the hub they help with. Hubs point to guides and to each other.
import { entries, footprint, houses, plans, plansFor, services, type Entry, type Plan } from './plans';
import { PRINT_PAGE } from '../config';

export interface Tip { h: string; t: string; d: string }
interface Target { h: string; words: string[]; test?: RegExp }

const STYLE_WORDS: Record<string, string[]> = {
  'a-frame-house-plans': ['A-frame house plans', 'A-frame plans', 'A-frames', 'A-frame'], 'bungalow-house-plans': ['bungalow house plans', 'bungalow plans', 'bungalows', 'bungalow'],
  'mansionette-house-plans': ['maisonette house plans', 'two storey house plans', 'maisonettes', 'maisonette', 'two storey plans', 'two storey house'], 'modern-house-plans': ['modern house plans', 'modern house designs', 'modern design'],
  'contemporary-house-plans': ['contemporary house plans', 'contemporary design'], 'flat-roof-house-plans': ['flat roof house plans', 'flat roof houses', 'hidden roof house plans', 'hidden roof', 'flat roof'], 'low-cost-house-plans': ['low cost house plans', 'low cost houses', 'cheapest house to build', 'low budget house'], 'farm-house-plans': ['farmhouse plans', 'farm house plans', 'farmhouse'],
};
const FIXED: Record<string, string[]> = {
  '50-by-100-house-plans-in-kenya': ['50 × 100 ft plot', '50 by 100 ft plot', '50 × 100 plot', '50 by 100 plot', '50x100 plot', '50×100 plot'], 'bq-for-2-bedroom-house': ['bill of quantities', 'BOQ', 'BQ'],
  'all-house-plans': ['ready-made house plans', 'all house plans', 'house plans in Kenya'], 'best-house-plans-in-kenya-and-prices': ['best house plans', 'house plan prices'],
  'how-much-does-it-cost-to-build-a-house-in-kenya': ['cost of building a house', 'cost to build a house', 'building costs', 'cost per square metre', 'cost per sqm'], 'how-many-bags-of-cement-for-a-2-bedroom-house-in-kenya': ['bags of cement', 'how much cement', 'cement'],
  'where-to-rent-heavy-construction-equipment-in-kenya': ['heavy construction equipment', 'construction machinery', 'excavator', 'concrete mixer'], 'electrical-companies-in-kenya': ['electrical companies', 'electrical work', 'electrical wiring'],
  '2-bedroom-house-construction-cost-in-kenya': ['2 bedroom house construction cost', 'worked BOQ'], 'small-2-bedroom-house-plans-in-kenya': ['small 2 bedroom house plans', 'small 2 bedroom house'], 'return-policy': ['return policy', 'returns and changes'], 'meet-our-team': ['our team', 'our architects'],
};
const COMMON = /^(house|single|small|pit|site|low|new|best|top|four|two|three)$/i;
const strip = (t: string) => t.replace(/[?:|].*$/, '').replace(/\s*\b(in|of) Kenya\b.*$/i, '').replace(/\b20\d\d\b/g, '').replace(/^(the|a|an|top \d+|\d+)\s+(?!bedroom)/i, '').replace(/\s+/g, ' ').trim();

/** The words that stand for a page. Tags typed in the admin count too, so a new post can say what it should be found by. */
function wordsFor(e: Entry): string[] {
  const s = e.slug; const own = [...(FIXED[s] ?? []), ...(STYLE_WORDS[s] ?? []), ...(e.meta?.tags ?? [])]; const beds = s.match(/^(\d)-bedroom(?:-floor-plans)?$/); const town = s.match(/^(\d)-bedroom-house-plans-in-(\w+)$/); const cost = s.match(/^cost-of-building-a-(\d)-bedroom/);
  if (beds) own.push(...['house plans', 'house plan', 'floor plans', 'plans', 'houses', 'house', 'bungalow', 'home'].map((x) => `${beds[1]} bedroom ${x}`));
  if (town) { const T = town[2][0].toUpperCase() + town[2].slice(1); own.push(...['house plans', 'house plan', 'house'].map((x) => `${town[1]} bedroom ${x} in ${T}`)); }
  if (cost) own.push(`cost of building a ${cost[1]} bedroom house`, `cost to build a ${cost[1]} bedroom house`, `building a ${cost[1]} bedroom house`);
  const title = strip(e.title); if (title.split(' ').length >= 2 && title.length < 60) own.unshift(title); return [...new Set(own)];
}
const SKIP = /^(privacy-policy|terms-conditions|seller-payouts|about-us)$/;
const rx = (w: string) => w.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/×| x /g, '(?:×|x|by)').replace(/[\s-]+/g, '[\\s\\u00a0-]+');
const targets: Target[] = [
  ...entries.filter((e) => !SKIP.test(e.slug) && !e.meta?.noindex).map((e) => ({ h: `/${e.slug}/`, words: wordsFor(e) })),
  { h: PRINT_PAGE, words: ['blueprint printing', 'printed drawings', 'printed plans', 'print your plans'] }, { h: '/custom-floor-plan-design/', words: ['custom house design', 'custom design', 'house drawn for you', 'change the plan', 'change a plan'] },
  ...services.filter((p) => !p.noindex).map((p) => ({ h: `/product/${p.slug}/`, words: ['site mobilization', 'site visit'] })),
  // Plans with a name of their own, such as Makazi or Hilltop, are linked when a guide mentions them.
  ...plans.filter((p) => !p.noindex).flatMap((p) => { const n = p.name.split(' ')[0]; return /^[A-Z][a-z]{3,}$/.test(n) && !COMMON.test(n) ? [{ h: `/product/${p.slug}/`, words: [`${n} plan`, `${n} house plan`, `${n} ${p.beds} bedroom`] }] : []; }),
].filter((t) => t.words.length);
// Longer phrases win, so "2 bedroom house plans in Meru" goes to Meru and not to the general page.
const phrases = targets.flatMap((t) => t.words.map((w) => ({ h: t.h, w, r: new RegExp(`(?<![\\w-])(?:${rx(w)})(?![\\w-])`, 'i') }))).sort((a, b) => b.w.length - a.w.length);
const NO = /^(a|h[1-6]|button|script|style|th|figcaption|summary|code|pre)$/;

/** Adds links to a piece of text. One link per page it points to, at most two in a paragraph, never to itself. */
export function linkify(html: string, self: string, max = 6): string {
  const used = new Set<string>([self, ...[...html.matchAll(/href="(?:https:\/\/(?:www\.)?aspaxhouseplans\.com)?(\/[^"#?]*)/g)].map((m) => m[1])]); let left = max; let here = 0; const stack: string[] = [];
  return html.split(/(<[^>]+>)/).map((part) => {
    if (part.startsWith('<')) { const m = part.match(/^<(\/?)([a-z0-9]+)/i); if (m) { const t = m[2].toLowerCase(); if (/^(p|li|td)$/.test(t) && !m[1]) here = 0; if (NO.test(t)) { if (m[1]) { const k = stack.lastIndexOf(t); if (k >= 0) stack.splice(k, 1); } else if (!part.endsWith('/>')) stack.push(t); } } return part; }
    if (stack.length || !left || here > 1 || part.trim().length < 12) return part;
    const spots: { a: number; b: number; h: string }[] = [];
    for (const p of phrases) { if (!left || here > 1) break; if (used.has(p.h)) continue; const m = p.r.exec(part); if (!m) continue; const a = m.index, b = a + m[0].length; if (spots.some((s) => a < s.b + 1 && b > s.a - 1)) continue; spots.push({ a, b, h: p.h }); used.add(p.h); left--; here++; }
    if (!spots.length) return part; spots.sort((x, y) => x.a - y.a); let out = '', at = 0; for (const s of spots) { out += `${part.slice(at, s.a)}<a href="${s.h}">${part.slice(s.a, s.b)}</a>`; at = s.b; } return out + part.slice(at);
  }).join('');
}

const find = (slug: string) => entries.find((e) => e.slug === slug && !e.meta?.noindex);
const tip = (slug: string, d: string, t?: string): Tip[] => { const e = find(slug); return e ? [{ h: `/${slug}/`, t: t ?? e.title.replace(/ in Kenya\??$/, ''), d }] : []; };
const hub: Record<number, string> = { 1: '1-bedroom', 2: '2-bedroom-floor-plans', 3: '3-bedroom-floor-plans', 4: '4-bedroom-floor-plans' }; const STYLE_HUB: [string, string][] = [['a-frame', 'a-frame-house-plans'], ['flat-roof', 'flat-roof-house-plans'], ['maisonette', 'mansionette-house-plans'], ['bungalow', 'bungalow-house-plans'], ['farm-house', 'farm-house-plans'], ['contemporary', 'contemporary-house-plans']];
const count = (n: number) => `${n} ${n === 1 ? 'plan' : 'plans'}`; const many = (slug: string) => count(plansFor(slug)?.list.length ?? 0);
const cost = (b?: number | null): Tip[] => [...(b ? tip(`cost-of-building-a-${b}-bedroom-house-in-kenya`, 'What each stage of the work costs') : []), ...tip('how-much-does-it-cost-to-build-a-house-in-kenya', 'Prices per square metre, by finish')].slice(0, 1);

/** Where to go next from a plan: its hubs, the next size down and up, and the guide that answers the next question. */
export function fromPlan(p: Plan): Tip[] {
  const same = houses.filter((x) => x.id !== p.id && x.beds === p.beds && x.area && !x.noindex); const a = p.area ?? 0; const smaller = same.filter((x) => a && x.area! < a * .95).sort((x, y) => y.area! - x.area!)[0], bigger = same.filter((x) => a && x.area! > a * 1.05).sort((x, y) => x.area! - y.area!)[0];
  const near = (x: Plan | undefined, d: string): Tip[] => (x ? [{ h: `/product/${x.slug}/`, t: x.name, d: `${d}: ${x.area} m²` }] : []); const st = STYLE_HUB.find(([s]) => p.styles.includes(s));
  return [...(p.beds && p.kind === 'plan' && hub[p.beds] ? tip(hub[p.beds], `Compare all ${many(hub[p.beds])}`) : tip('all-house-plans', 'Every plan, with size and price')), ...(st ? tip(st[1], many(st[1])) : []), ...(p.kind === 'plan' ? [...near(smaller, 'A little smaller'), ...near(bigger, 'A little bigger')] : []),
    ...(p.kind === 'plan' && p.area && p.area < 90 ? tip('low-cost-house-plans', 'Small houses, compared') : []), ...(p.kind === 'plan' && (footprint(p) ?? 999) <= 232 ? tip('50-by-100-house-plans-in-kenya', 'Other houses that fit') : []), ...(p.kind === 'outbuilding' ? [] : cost(p.kind === 'plan' ? p.beds : null)), ...(p.kind === 'outbuilding' ? tip('how-much-does-it-cost-to-build-a-house-in-kenya', 'Prices per square metre, by finish') : [])].slice(0, 7);
}
/** Where to go next from a page or a post. */
export function fromEntry(e: Entry): Tip[] {
  const s = e.slug; const b = Number(s.match(/(\d)-(?:bedroom|room)/)?.[1]) || null; const town = s.match(/-in-(nairobi|kisumu|kisii|kiambu|nyeri|meru|machakos|mombasa|kakamega)$/)?.[1]; const out: Tip[] = [];
  if (SKIP.test(s) || /^(return-policy|meet-our-team)$/.test(s)) return tip('all-house-plans', 'Every plan, with size and price');
  if (b && hub[b] !== s) out.push(...tip(hub[b], `Compare all ${many(hub[b])}`));
  if (town) for (const x of [2, 3]) if (x !== b) out.push(...tip(`${x}-bedroom-house-plans-in-${town}`, 'For the same county'));
  if (b === 3) out.push(...tip('3-bedroom-building-plans-kenya', 'Drawings the county asks for'), ...tip('3-room-house-plans-in-kenya', 'If you count rooms, not bedrooms'));
  if (b && e.type === 'page') { for (const x of [b - 1, b + 1]) if (hub[x]) out.push(...tip(hub[x], many(hub[x]))); if (!town) for (const t of entries.filter((x) => new RegExp(`^${b}-bedroom-house-plans-in-`).test(x.slug))) out.push(...tip(t.slug, 'County guide')); }
  if (e.type === 'page' && !town) out.push(...tip('best-house-plans-in-kenya-and-prices', 'Prices side by side'));
  if (!b && e.type === 'page') { for (const x of [1, 2, 3, 4]) out.push(...tip(hub[x], many(hub[x]))); for (const [, h] of STYLE_HUB) if (h !== s) out.push(...tip(h, many(h))); if (s !== 'modern-house-plans') out.push(...tip('modern-house-plans', many('modern-house-plans'))); if (s !== 'low-cost-house-plans') out.push(...tip('low-cost-house-plans', many('low-cost-house-plans'))); }
  if (e.type === 'post' && !b) out.push(...tip('2-bedroom-floor-plans', many('2-bedroom-floor-plans')), ...tip('3-bedroom-floor-plans', many('3-bedroom-floor-plans')), ...tip('low-cost-house-plans', many('low-cost-house-plans')), ...tip('50-by-100-house-plans-in-kenya', 'What fits a common plot'));
  if (e.type === 'post') for (const p of services.filter((x) => !x.noindex)) out.push({ h: `/product/${p.slug}/`, t: p.name, d: 'Preparing your land before building starts' });
  out.push(...cost(b), ...tip('bq-for-2-bedroom-house', 'Know the materials first')); if (e.type === 'page' && b === 2) out.push(...tip('how-many-bags-of-cement-for-a-2-bedroom-house-in-kenya', 'Split by stage'), ...tip('small-2-bedroom-house-plans-in-kenya', 'Sizes that work'));
  const seen = new Set([`/${s}/`]); return out.filter((x) => !seen.has(x.h) && seen.add(x.h)).slice(0, e.type === 'page' && !town ? 18 : 8);
}
