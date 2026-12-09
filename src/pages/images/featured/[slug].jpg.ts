// Featured (hero) image generator — Dec 9, 2026.
// Renders a branded 1600x900 JPG per post at build time (Google Discover
// large-image eligible). Binary images cannot be pushed through the GitHub
// connector (verified: base64 is stored as text), so images are generated
// from frontmatter during `astro build` instead of committed to public/.
// Every post's frontmatter carries image: /images/featured/<slug>.jpg;
// scheduled posts get their image automatically when auto-publish builds.
import { getCollection } from 'astro:content';
import sharp from 'sharp';

const ACCENTS = {
  'Data Engineering': '#22d3ee',
  'AI & ML Platforms': '#a78bfa',
  'Cloud & Architecture': '#38bdf8',
  'Core Tech & Programming': '#34d399',
  'Engineering Leadership': '#fbbf24',
  'General Technology': '#f472b6',
  'Non-Technical': '#fb923c',
};

export async function getStaticPaths() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.map((post) => ({
    params: { slug: post.id },
    props: { title: post.data.title, category: post.data.category },
  }));
}

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
   .replace(/"/g, '&quot;');

function wrapTitle(title) {
  const size = title.length <= 45 ? 94 : title.length <= 75 ? 82
    : title.length <= 110 ? 70 : 60;
  const maxChars = Math.floor(1320 / (0.60 * size));
  const words = title.split(/\s+/);
  const lines = [];
  let line = '';
  for (const w of words) {
    if ((line + ' ' + w).trim().length > maxChars && line) {
      lines.push(line); line = w;
    } else line = (line + ' ' + w).trim();
  }
  if (line) lines.push(line);
  return { size, lines: lines.slice(0, 5) };
}

export async function GET({ props }) {
  const { title, category } = props;
  const accent = ACCENTS[category] ?? '#22d3ee';
  const { size, lines } = wrapTitle(title);
  const lineHeight = Math.round(size * 1.18);
  const startY = 470 - ((lines.length - 1) * lineHeight) / 2;
  const tspans = lines
    .map((l, i) => `<tspan x="110" y="${startY + i * lineHeight}">${esc(l)}</tspan>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900">
  <rect width="1600" height="900" fill="#050810"/>
  <circle cx="1420" cy="120" r="340" fill="${accent}" opacity="0.07"/>
  <circle cx="1500" cy="820" r="260" fill="${accent}" opacity="0.05"/>
  <rect x="0" y="0" width="1600" height="14" fill="${accent}"/>
  <rect x="110" y="150" width="64" height="8" fill="${accent}"/>
  <text x="110" y="215" font-family="DejaVu Sans, Arial, sans-serif" font-size="34" font-weight="bold" letter-spacing="6" fill="${accent}">${esc(category.toUpperCase())}</text>
  <text font-family="DejaVu Sans, Arial, sans-serif" font-size="${size}" font-weight="bold" fill="#f8fafc">${tspans}</text>
  <text x="110" y="800" font-family="DejaVu Sans, Arial, sans-serif" font-size="40" font-weight="bold" fill="${accent}">nitendratech</text>
  <text x="110" y="848" font-family="DejaVu Sans, Arial, sans-serif" font-size="30" fill="#94a3b8">Nitendra Gautam · Lead Data Engineer</text>
</svg>`;
  const jpg = await sharp(Buffer.from(svg)).jpeg({ quality: 85 }).toBuffer();
  return new Response(jpg, { headers: { 'Content-Type': 'image/jpeg' } });
}
