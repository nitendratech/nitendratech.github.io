// Featured (hero) image endpoint — 1600x900, Google Discover eligible.
// Used for og:image, BlogPosting schema, and the post-page hero (srcset).
// Listing cards use the 800x450 thumb endpoint instead (performance).
import { getCollection } from 'astro:content';
import { renderFeaturedJpeg } from '../../../lib/featured-image';

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { title: post.data.title, category: post.data.category },
  }));
}

export async function GET({ props }) {
  const jpg = await renderFeaturedJpeg(props.title, props.category, 1600, 80);
  return new Response(jpg, { headers: { 'Content-Type': 'image/jpeg' } });
}
