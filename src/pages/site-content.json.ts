// The first version of every post, page and plan, and the names of the site's own pictures, for the admin to start from.
// All of it is already public on the site.
import { readdirSync } from 'node:fs';
import content from '../data/content.json';
import products from '../data/products.json';
const images = readdirSync('./public/images').filter((f) => f.endsWith('-s.webp')).map((f) => f.slice(0, -7)).sort();
export const GET = () => new Response(JSON.stringify({ content, products, images }), { headers: { 'Content-Type': 'application/json' } });
