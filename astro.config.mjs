// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// TODO (Fase 6): trocar pela URL final (ex.: https://blog.colaborha.com.br)
export default defineConfig({
  site: 'https://blog-colaborha.pages.dev',
  integrations: [sitemap({ filter: (page) => !page.endsWith('/design/') })],
});
