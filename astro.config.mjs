// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://blog.colaborha.com.br',
  // CSS pequeno (~3 KB): embutido no HTML evita uma requisição que bloqueia a renderização.
  build: { inlineStylesheets: 'always' },
  integrations: [sitemap({ filter: (page) => !page.endsWith('/design/') })],
});
