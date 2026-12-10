import { defineConfig } from 'astro/config';

// https://astro.new/config
export default defineConfig({
  site: 'https://nitendratech.github.io',
  redirects: {
    // Blog home moved to the root (Dec 9, 2026); old index URL redirects there.
    // Post, category, tag, archive and /blog/page/<n>/ URLs are unchanged.
    '/blog/': '/',
  },
});
