// Renders the social image from the live desk, and the icons from the SVG mark.
//   (dev server or `npx serve out` on :3000)  node scripts/brand/make-brand.mjs [baseUrl]
// Uses installed Chrome so the desk renders on the GPU, not in software.
import { chromium } from 'playwright';
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const base = process.argv[2] ?? 'http://localhost:3000';
const root = new URL('../../', import.meta.url);
const at = p => new URL(p, root).pathname;
const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu', '--ignore-gpu-blocklist'] });

// Social image: the desk with the name, without the links and captions nobody can click in a preview.
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 });
await page.goto(base + '/', { waitUntil: 'networkidle' });
await page.addStyleTag({
  content:
    'nextjs-portal,.skip-link,nav,[class*="panel"],[class*="cue"]{display:none!important}[class*="intro"] h1{font-size:40px!important}[class*="intro"] p{display:block!important;font-size:20px!important}',
});
await page.waitForSelector('section[data-ready]', { timeout: 30000 });
await page.waitForTimeout(2500);
const og = await sharp(await page.screenshot({ type: 'png' }))
  .resize(1200, 630)
  .png({ palette: true, quality: 95 })
  .toBuffer();
await browser.close();
for (const name of ['opengraph-image', 'twitter-image']) await writeFile(at(`app/${name}.png`), og);

const svg = await readFile(at('app/icon.svg'));
await sharp(svg, { density: 1200 }).resize(180, 180).png().toFile(at('app/apple-icon.png'));
await sharp(svg, { density: 2400 }).resize(1024, 1024).png().toFile(at('public/brand/avatar-1024.png'));
console.log('brand assets written');
