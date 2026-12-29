// The facts shown on /compare/, worked out once when the site is built.
import { footprint, plans, thumb } from './plans';
import { BUILD_RATES } from '../config';
const b = BUILD_RATES[0]; const mil = (n: number) => (n / 1e6).toFixed(1).replace(/\.0$/, '');
export const compareRows = plans.map((p) => ({ id: p.id, name: p.name, slug: p.slug, image: thumb(p.images[0]), price: p.price, rows: {
  Bedrooms: p.beds, Bathrooms: p.baths, 'Floor area': p.area && `${p.area} m²`, Floors: p.storeys && (p.storeys === 1 ? 'Single storey' : `${p.storeys} storeys`),
  'Share of a 50 × 100 plot': footprint(p) && p.kind === 'plan' ? `About ${Math.round((footprint(p)! / 464.5) * 100)}%` : null,
  'Building cost, basic finish': p.area && p.kind === 'plan' ? `KSh ${mil(p.area * b.low)} to ${mil(p.area * b.high!)} million` : null,
  'Foundation blocks': p.materials.foundation_blocks?.toLocaleString('en-KE'), 'Wall blocks': p.materials.walls_blocks?.toLocaleString('en-KE'), 'Iron sheets': p.materials.iron_sheets?.toLocaleString('en-KE'),
  'Bill of quantities': p.boq ? 'Included' : 'Not included' } }));
