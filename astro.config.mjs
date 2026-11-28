// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://blog.colaborha.com.br',
  integrations: [sitemap({ filter: (page) => !page.endsWith('/design/') })],
});
