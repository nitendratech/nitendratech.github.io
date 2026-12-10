// Category branded image endpoint — one 1600x900 image per category.
// Shown as a banner on category pages; also og:image / schema image for
// every post in the category (metadata only, visitors don't download it).
import { categories } from '../../../data/site.js';
import { renderFeaturedJpeg } from '../../../lib/featured-image';

export async function getStaticPaths() {
  return categories.map((c) => ({
    params: { category: c.slug },
    props: { name: c.name },
  }));
}

export async function GET({ props }) {
  const jpg = await renderFeaturedJpeg(props.name, props.name, 1600, 80, 'NitendraTech Blog');
  return new Response(jpg, { headers: { 'Content-Type': 'image/jpeg' } });
}
