import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://aspaxhouseplans.com',
  trailingSlash: 'always',
  integrations: [sitemap({ filter: (p) => !/\/(admin|account|checkout|order|compare)\/$/.test(p) })],
});
