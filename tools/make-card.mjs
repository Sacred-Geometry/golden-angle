// Share card: node tools/make-card.mjs  (needs the `playwright` package and a Chromium it can launch, as tools/smoke.mjs).
// Opens the page itself, shows construction A's finished figure, moves that drawing into a 1200 × 630 card beside the
// title and saves og-image.png at twice that size, 2400 × 1260, so previews stay sharp. No byline (the credit stays in
// the page, README and JSON-LD). After the card changes, raise the ?v= on og:image and twitter:image in index.html.

import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* fall through */ }
  if (process.env.PLAYWRIGHT_MODULE) return createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
  throw new Error('Cannot find the playwright package (npm install playwright, or set PLAYWRIGHT_MODULE).');
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml' };

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2, colorScheme: 'light', reducedMotion: 'reduce' });
page.on('pageerror', (e) => console.error(e.message));
await page.route('https://site.test/**', (r) => {
  let u = new URL(r.request().url()).pathname;
  if (u.endsWith('/')) u += 'index.html';
  const f = path.join(root, u);
  if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
  return r.fulfill({ body: fs.readFileSync(f), contentType: TYPES[path.extname(f)] || 'application/octet-stream' });
});
await page.goto('https://site.test/#A');
await page.waitForSelector('#figure .shape');
await page.evaluate(async () => {
  const fig = document.getElementById('figure');
  const card = document.createElement('div');
  card.id = 'og-card';
  card.innerHTML = `
    <div class="og-words">
      <p class="og-eyebrow">Sacred Geometry · Golden Angle</p>
      <h1 class="og-title">The Golden Angle</h1>
      <p class="og-value">G = 137.50776405…°</p>
      <p class="og-line">Construction A: half-angle, doubled. Error −2.6 × 10⁻⁷°</p>
    </div>
    <div class="og-figure"></div>`;
  const style = document.createElement('style');
  style.textContent = `
    html, body { overflow: hidden !important; }
    #og-card { position: fixed; inset: 0; z-index: 99999; width: 1200px; height: 630px; background: #f3eee3; display: grid; grid-template-columns: 540px 520px; gap: 30px; align-items: center; padding: 0 50px 0 60px; box-sizing: border-box; color: var(--ink); }
    .og-eyebrow { font: 22px/1.3 var(--serif); letter-spacing: 0.16em; text-transform: uppercase; color: #8a5a22; margin: 0 0 22px; }
    .og-title { font: 700 76px/1.12 var(--serif); margin: 0 0 18px; color: var(--ink); }
    .og-value { font: 36px/1.2 var(--serif); color: #8a5a22; margin: 0 0 26px; }
    .og-line { font: 24px/1.4 var(--serif); color: #4a4438; margin: 0; }
    .og-figure { width: 520px; height: 517px; background: #fff; }
    .og-figure .layer-grid, .og-figure .layer-axes, .og-figure .lens-ring { display: none !important; }
    .og-figure #figure { width: 520px !important; height: 517px !important; max-width: none !important; aspect-ratio: auto !important; border: 0 !important; border-radius: 0 !important; background: #fff !important; }`;
  document.head.appendChild(style);
  document.body.appendChild(card);
  card.querySelector('.og-figure').appendChild(fig);
  await new Promise((r) => setTimeout(r, 300));
  document.getElementById('zoom-fit')?.click();
  await new Promise((r) => setTimeout(r, 600));
  await document.fonts.ready;
});
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(root, 'og-image.png'), clip: { x: 0, y: 0, width: 1200, height: 630 } });
await browser.close();
console.log('og-image.png  2400 × 1260');
