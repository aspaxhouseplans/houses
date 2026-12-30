// A plain summary of the shop for AI assistants.
import { entries, houses, ksh, plans, plansFor, posts } from '../lib/plans';
import { plain } from '../lib/article';
import { PRINT_DEFAULTS, PRINT_PAGE, SITE } from '../config';
const u = (h: string) => SITE.url + h; const one = (t: string, n = 150) => { const x = plain(t); return x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '…' : x; };
/** One plan in a line: beds, baths, size and price. */
const facts = (p: (typeof plans)[number]) => [p.beds && `${p.beds} bed`, p.baths && `${p.baths} bath`, p.area && `${p.area} m²`, p.size && `${p.size[0]} × ${p.size[1]} m overall`, p.boq && 'BOQ included', ksh(p.price)].filter(Boolean).join(', ');
const HELP = /^(about-us|privacy-policy|terms-conditions|return-policy|meet-our-team|contact-us)$/;
const line = (e: (typeof entries)[number]) => { const m = plansFor(e.slug); return `- [${e.title}](${u(`/${e.slug}/`)})${m ? `: ${m.list.length} plans` : e.description ? `: ${one(e.description)}` : ''}`; };

/** The short file links to everything. The full one also holds the text of every plan and guide. */
export function summary(full = false) {
  const low = Math.min(...houses.map((p) => p.price)); const pages = entries.filter((e) => e.type === 'page' && e.slug !== 'seller-payouts' && !e.meta?.noindex); const sale = plans.filter((p) => !p.noindex); const guides = posts.filter((p) => !p.meta?.noindex);
  const groups: [string, typeof plans][] = [...[1, 2, 3, 4].map((n) => [`${n} bedroom house plans`, sale.filter((p) => p.kind === 'plan' && p.beds === n)] as [string, typeof plans]), ['Packages and small buildings', sale.filter((p) => p.kind !== 'plan' || !p.beds || p.beds > 4)]];
  return `# ${SITE.name}

> Architectural design company at ${SITE.address}. It sells ${sale.length} ready-made house plans for Kenya as PDF downloads, from ${ksh(low)}, plus custom designs and blueprint printing with delivery across Kenya.

## Key facts

- Prices are in Kenya shillings (KES). Buyers pay with M-Pesa, Visa or Mastercard through Paystack.
- Plans are PDF files. Structural and electrical drawings are available on request.
- Each price is for the drawings, not for building the house.
- No plan is approved in advance. The buyer submits the drawings to the county, signed by a registered architect and a registered structural engineer.
- Plans can be changed to suit a plot. Large changes may cost extra, agreed before work starts.
- Printing costs from ${ksh(PRINT_DEFAULTS.sheet)} a sheet. Delivery is free in Nairobi CBD and ${ksh(PRINT_DEFAULTS.country)} to the rest of Kenya.
- Phone and WhatsApp: ${SITE.whatsappDisplay}. Email: ${SITE.email}. Hours: ${SITE.hours}.

## Main pages

- [All house plans](${u('/shop/')}): search and filter by bedrooms, plot size, style and price
- [Blueprint printing in Kenya](${u(PRINT_PAGE)}): upload a PDF, see the price, pay and get it delivered
- [Custom house design](${u('/custom-floor-plan-design/')}): a plan drawn for your plot
- [Blog](${u('/blogs/')}): building costs and house plan advice
- [Contact](${u('/contact-us/')}): phone, WhatsApp, email and office map
- [Sitemap](${u('/sitemap/')}): every page in one list
${full ? '' : `- [Full text for AI assistants](${u('/llms-full.txt')}): the description of every plan and the text of every guide\n`}
## House plan pages by size, style and county

${pages.filter((e) => !HELP.test(e.slug)).map(line).join('\n')}

${groups.map(([h, l]) => `## ${h}\n\n${l.map((p) => (full ? `### ${p.name}\n\n${u(`/product/${p.slug}/`)}\n\n${facts(p)}\n\n${plain(p.description.replace(/<\/(h2|li|p)>/g, '. ')).replace(/([.:?!])\s*\.(\s|$)/g, '$1 ')}` : `- [${p.name}](${u(`/product/${p.slug}/`)}): ${facts(p)}`)).join(full ? '\n\n' : '\n')}`).join('\n\n')}

## Building guides

${guides.map((p) => (full ? `### ${p.title}\n\n${u(`/${p.slug}/`)}\n\n${plain(p.body.replace(/<\/(h[1-6]|li|p|td|th)>/g, ' \n'))}` : line(p))).join(full ? '\n\n' : '\n')}

## About and policies

${pages.filter((e) => HELP.test(e.slug)).map(line).join('\n')}
`;
}
export const GET = () => new Response(summary(), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
