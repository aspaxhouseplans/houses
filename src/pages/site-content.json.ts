// The first version of every post, page and plan, for the admin editor to start from. All of it is already public on the site.
import content from '../data/content.json';
import products from '../data/products.json';
export const GET = () => new Response(JSON.stringify({ content, products }), { headers: { 'Content-Type': 'application/json' } });
