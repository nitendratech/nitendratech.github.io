// Featured thumbnail endpoint — 800x450 for listing cards and hero srcset.
// Keeps blog/category/tag pages light: ten thumbs ≈ a quarter of the bytes
// of ten full 1600x900 heroes.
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
  const jpg = await renderFeaturedJpeg(props.title, props.category, 800, 78);
  return new Response(jpg, { headers: { 'Content-Type': 'image/jpeg' } });
}
