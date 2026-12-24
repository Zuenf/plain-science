import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

// GitHub Pages: для проектной страницы (user.github.io/repo) задай BASE_PATH=/repo
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site: process.env.SITE_URL || 'https://example.github.io',
  base,
  trailingSlash: 'always',
  integrations: [mdx()],
  markdown: {
    shikiConfig: { theme: 'css-variables' },
  },
  vite: {
    build: { cssMinify: true },
  },
});
