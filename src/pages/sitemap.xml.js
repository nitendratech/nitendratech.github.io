import { getCollection } from 'astro:content';
import { categories } from '../data/site.js';

// Generated at build time from the real pages + blog collection,
// so the sitemap can never drift out of sync with the site.
export async function GET({ site }) {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  const lastPage = Math.ceil(posts.length / 10);
  const pagerPaths = [];
  for (let n = 2; n <= lastPage; n++) pagerPaths.push(`blog/page/${n}/`);
  // Category archives + their pager pages
  const categoryPaths = [];
  for (const c of categories) {
    categoryPaths.push(`blog/category/${c.slug}/`);
    const count = posts.filter((p) => p.data.category === c.name).length;
    const catLast = Math.ceil(count / 10);
    for (let n = 2; n <= catLast; n++) categoryPaths.push(`blog/category/${c.slug}/page/${n}/`);
  }
  // Tag archives + their pager pages, tags index, full archive
  const tagPaths = ['blog/tags/', 'blog/archive/'];
  const tags = [...new Set(posts.flatMap((p) => p.data.tags ?? []))];
  for (const tag of tags) {
    tagPaths.push(`blog/tag/${tag}/`);
    const count = posts.filter((p) => (p.data.tags ?? []).includes(tag)).length;
    const tagLast = Math.ceil(count / 10);
    for (let n = 2; n <= tagLast; n++) tagPaths.push(`blog/tag/${tag}/page/${n}/`);
  }
  const staticPaths = ['', 'about/', 'contact/', 'search/', ...pagerPaths, ...categoryPaths, ...tagPaths];
  const urls = [
    ...staticPaths.map((p) => new URL(p, site).href),
    ...posts.map((p) => new URL(`blog/${p.id}/`, site).href),
  ];
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    urls.map((u) => `<url><loc>${u}</loc></url>`).join('\n') +
    `\n</urlset>`;
  return new Response(body, {
    headers: { 'Content-Type': 'application/xml' },
  });
}
