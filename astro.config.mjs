import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://aspaxhouseplans.com',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (p) => !/\/(admin|checkout|order|compare)\/$/.test(p) })],
});
