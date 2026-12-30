// Plain facts about a group of plans, worked out from the plans themselves, for category pages.
import { footprint, ksh, type Plan } from './plans';
const range = (n: number[]) => [Math.min(...n), Math.max(...n)];
export function groupFacts(title: string, list: Plan[]) {
  const what = title.toLowerCase().replace(/^best | in kenya.*$/g, '').replace(/\ba frame\b|a-frame/g, 'A-frame').replace('mansionette', 'maisonette').replace(/(\d)-bedroom/, '$1 bedroom').replace(/\bin ([a-z])/, (_m, c: string) => `in ${c.toUpperCase()}`); const n = list.length; const plans = `${n} ${n === 1 ? 'plan' : 'plans'}`;
  const [lo, hi] = range(list.map((p) => p.price)); const areas = list.filter((p) => p.area && p.kind === 'plan').map((p) => p.area!); const [s, b] = areas.length ? range(areas) : [0, 0]; const boq = list.filter((p) => p.boq).length; const small = list.filter((p) => p.area && p.kind === 'plan').sort((x, y) => x.area! - y.area!)[0]; const cheap = [...list].sort((x, y) => x.price - y.price)[0]; const fits = list.filter((p) => (footprint(p) ?? 999) <= 232).length;
  const cost = lo === hi ? ksh(lo) : `${ksh(lo)} to ${ksh(hi)}`; const size = areas.length ? (s === b ? `${s} m²` : `${s} to ${b} m²`) : '';
  const desc = `Our ${what} for Kenya: ${n} ${n === 1 ? 'design' : 'designs'}${size ? `, ${size}` : ''}, with floor area and price side by side. From ${ksh(lo)}. Pay with M-Pesa and download the PDF.`;
  const intro = `There ${n === 1 ? 'is' : 'are'} ${plans} here. Prices run from ${cost}${size ? `, and the houses measure ${size}` : ''}. ${boq ? `${boq} ${boq === 1 ? 'includes' : 'include'} a bill of quantities.` : 'You can ask us for a bill of quantities with any of them.'}`;
  const faq: [string, string][] = [[`How much do ${what} cost in Kenya?`, `On this page they cost ${cost} for the PDF drawings. The lowest is ${cheap.name} at ${ksh(cheap.price)}. This is the price of the plan, not of building the house.`]];
  if (small && areas.length > 1) faq.push([`What size are ${what}?`, `The ones here measure ${size} of floor area. The smallest is ${small.name} at ${small.area} m².`]);
  if (fits) faq.push(['Which of these fit a 50 × 100 plot?', `${fits} of the ${plans} cover no more than half of a 50 × 100 ft plot. Check your county's building line and plot coverage rules before you buy.`]);
  faq.push(['Can I change the plan after buying?', 'Yes. Tell us what to change, such as room sizes, doors or windows. Large changes may cost extra, and we agree the price with you first.']);
  return { desc, intro, faq };
}
