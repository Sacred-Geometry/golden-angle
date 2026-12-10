// Browser smoke test: node tools/smoke.mjs  (needs the `playwright` package and a Chromium it can launch).
// Serves the repo root on a free port, then checks the page in headless Chromium. No build step.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };

async function loadPlaywright() {
  try { return await import('playwright'); } catch { /* fall through */ }
  // Local runs: PLAYWRIGHT_MODULE=/path/to/node_modules/playwright
  if (process.env.PLAYWRIGHT_MODULE) return createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE);
  throw new Error('Cannot find the playwright package (npm install playwright, or set PLAYWRIGHT_MODULE).');
}

const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.join(root, rel.endsWith('/') ? rel + 'index.html' : rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('not found'); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const url = `http://127.0.0.1:${server.address().port}/`;

const failures = [];
const check = (ok, what) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}`); if (!ok) failures.push(what); };

const { chromium } = await loadPlaywright();
const browser = await chromium.launch({ args: ['--no-sandbox'] });
try {
  // 1. Desktop: loads clean, picker and table fill, keyboard works.
  {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await ctx.newPage();
    const problems = [];
    page.on('console', (m) => { if (m.type() === 'error') problems.push(`console: ${m.text()}`); });
    page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
    page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()}`));
    page.on('response', (r) => { if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`); });
    await page.goto(url, { waitUntil: 'networkidle' });

    await page.waitForSelector('#picker .pick');
    const picks = await page.locator('#picker .pick').count();
    check(picks > 0, `picker has ${picks} buttons`);
    const rows = await page.locator('#ranking-table tbody tr').count();
    check(rows >= picks && picks > 0, `ranking table has ${rows} rows`);
    check(await page.locator('#data-errors').isHidden(), 'no data error banner');

    // Ladder: Tab reaches a row, Enter selects it.
    await page.waitForSelector('#ladder .row');
    const ladderRows = await page.locator('#ladder .row').count();
    check(ladderRows > 0, `ladder has ${ladderRows} rows`);
    const second = page.locator('#ladder .row').nth(1);
    await second.focus();
    check(await second.evaluate((n) => document.activeElement === n), 'ladder row takes keyboard focus');
    await page.keyboard.press('Tab');
    check(await page.locator('#ladder .row').nth(2).evaluate((n) => document.activeElement === n), 'Tab moves to the next ladder row');
    await page.keyboard.press('Shift+Tab');
    await page.keyboard.press('Enter');
    const selected = await page.locator('#ladder .row.is-selected').count();
    check(selected === 1, 'Enter on a ladder row selects it');
    check(await page.locator('#picker .pick[aria-pressed="true"]').count() === 1, 'picker shows the same selection');

    // Step player: Enter on "See steps", then Enter on Next advances, Back returns.
    await page.locator('#start-steps').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('#panel .dots .dot.now');
    const stepOf = () => page.evaluate(() => [...document.querySelectorAll('#panel .dots .dot')].findIndex((d) => d.classList.contains('now')));
    const s0 = await stepOf();
    check(s0 === 0, 'Enter on "See steps" opens step 1');
    await page.locator('#next').focus();
    await page.keyboard.press('Enter');
    check(await stepOf() === 1, 'Enter on Next goes to step 2');
    await page.keyboard.press('ArrowRight');
    check(await stepOf() === 2 || await page.locator('#done, #replay').count() > 0, 'ArrowRight advances');
    await page.keyboard.press('Escape');
    check(await page.locator('#start-steps').count() === 1, 'Escape returns to the overview');

    check(problems.length === 0, `no console errors or failed requests${problems.length ? ': ' + problems.join(' | ') : ''}`);
    await ctx.close();
  }

  // 2. Phone width: no horizontal scroll.
  {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 800 } });
    const page = await ctx.newPage();
    await page.goto(url, { waitUntil: 'networkidle' });
    await page.waitForSelector('#picker .pick');
    await page.waitForSelector('#ladder .row');
    const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }));
    check(sw <= cw, `375 px: no horizontal scroll (scrollWidth ${sw}, clientWidth ${cw})`);
    await ctx.close();
  }

  // 3. Zoomed in or on a phone: through every step of the construction with the longest step text, the Back / Next
  //    row (or Done on the Completed card) is on screen and so is most of the figure, without any scrolling by the reader.
  //    Buttons are pressed with a DOM click, which, unlike Playwright's click, does not scroll them into view.
  {
    const data = JSON.parse(fs.readFileSync(path.join(root, 'data/constructions.json'), 'utf8'));
    const longest = data.constructions.reduce((a, c) => (Math.max(...c.steps.map((s) => s.text.length)) > Math.max(...a.steps.map((s) => s.text.length)) ? c : a));
    for (const [width, height] of [[375, 667], [683, 320], [911, 430]]) {
      const ctx = await browser.newContext({ viewport: { width, height } });
      const page = await ctx.newPage();
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.waitForSelector('#picker .pick');
      await page.locator(`#picker .pick[data-id="${longest.id}"]`).click();
      await page.locator('#start-steps').scrollIntoViewIfNeeded();
      await page.locator('#start-steps').evaluate((b) => b.click());
      const bad = [];
      for (let k = 0; k <= longest.steps.length; k++) {
        const m = await page.evaluate(() => {
          const btn = document.querySelector('#panel #next, #panel #done').getBoundingClientRect();
          const fig = document.querySelector('#figure').getBoundingClientRect();
          const top = document.querySelector('.site-header').getBoundingClientRect().bottom;
          const seen = Math.min(fig.bottom, innerHeight) - Math.max(fig.top, top);
          return { btnOk: btn.top >= top && btn.bottom <= innerHeight, figOk: seen >= Math.min(fig.height, innerHeight - top) / 2 };
        });
        if (!m.btnOk || !m.figOk) bad.push(`${k === longest.steps.length ? 'Completed' : `step ${k + 1}`}${m.btnOk ? '' : ' (button)'}${m.figOk ? '' : ' (figure)'}`);
        if (k < longest.steps.length) await page.locator('#next').evaluate((b) => b.click());
      }
      check(bad.length === 0, `${width}×${height}: Next and the figure on screen at every step of ${longest.id}${bad.length ? ': ' + bad.join(', ') : ''}`);
      await ctx.close();
    }
  }

  // 4. JavaScript off: the static table is there.
  {
    const ctx = await browser.newContext({ javaScriptEnabled: false });
    const page = await ctx.newPage();
    await page.goto(url);
    const n = await page.evaluate(() => document.querySelectorAll('table tbody tr').length);
    const visible = await page.locator('table caption', { hasText: 'All constructions' }).count();
    check(visible === 1 && n >= 19, `no JavaScript: static table present (${n} rows)`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

if (failures.length) { console.error(`\n${failures.length} check(s) failed.`); process.exit(1); }
console.log('\nSmoke test passed.');
