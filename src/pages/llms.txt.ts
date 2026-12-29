// A plain summary of the shop for AI assistants.
import { entries, houses, ksh, plans, posts } from '../lib/plans';
import { plain } from '../lib/article';
import { PRINT_DEFAULTS, PRINT_PAGE, SITE } from '../config';
const u = (h: string) => SITE.url + h; const one = (t: string, n = 150) => { const x = plain(t); return x.length > n ? x.slice(0, n).replace(/\s+\S*$/, '') + '…' : x; };
export const GET = () => {
  const low = Math.min(...houses.map((p) => p.price)); const pages = entries.filter((e) => e.type === 'page' && e.slug !== 'seller-payouts' && !e.meta?.noindex);
  const text = `# ${SITE.name}

> Architectural design company at ${SITE.address}. It sells ${plans.length} ready-made house plans for Kenya as PDF downloads, from ${ksh(low)}, plus custom designs and blueprint printing with delivery across Kenya.

## Key facts

- Prices are in Kenya shillings (KES). Buyers pay with M-Pesa, Visa or Mastercard through Paystack.
- Plans are PDF files. Structural and electrical drawings are available on request.
- No plan is approved in advance. The buyer submits the drawings to the county, signed by a registered architect and a registered structural engineer.
- Printing costs from ${ksh(PRINT_DEFAULTS.sheet)} a sheet. Delivery is free in Nairobi CBD and ${ksh(PRINT_DEFAULTS.country)} to the rest of Kenya.
- Phone and WhatsApp: ${SITE.whatsappDisplay}. Email: ${SITE.email}. Hours: ${SITE.hours}.

## Main pages

- [All house plans](${u('/shop/')}): search and filter by bedrooms, plot size, style and price
- [Blueprint printing in Kenya](${u(PRINT_PAGE)}): upload a PDF, see the price, pay and get it delivered
- [Custom house design](${u('/custom-floor-plan-design/')}): a plan drawn for your plot
- [Compare plans](${u('/compare/')})
- [Contact](${u('/contact-us/')})
- [Blog](${u('/blogs/')})

## Building guides

${posts.filter((p) => !p.meta?.noindex).map((p) => `- [${p.title}](${u(`/${p.slug}/`)}): ${one(p.description || p.body)}`).join('\n')}

## Plan categories and information

${pages.map((p) => `- [${p.title}](${u(`/${p.slug}/`)})`).join('\n')}

## House plans

${plans.filter((p) => !p.noindex).map((p) => `- [${p.name}](${u(`/product/${p.slug}/`)}): ${[p.beds && `${p.beds} bed`, p.baths && `${p.baths} bath`, p.area && `${p.area} m²`, p.boq && 'BOQ included', ksh(p.price)].filter(Boolean).join(', ')}`).join('\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
