// Dev helper: screenshots of the running dev server (port 5190).
// Usage: node scripts/shot.mjs [path-query] [outName] [waitMs]
//   e.g. node scripts/shot.mjs "?debug=1&level=13" lvl13 2500
// Env: SIZES=desktop,phone  PRE=js (before keys)  EVAL=js (after keys)  KEYS="ArrowRight:600,Space:50" (key:holdMs, run in order after the wait)
import { chromium } from '@playwright/test';

const query = process.argv[2] ?? '?debug=1';
const name = process.argv[3] ?? 'shot';
const wait = Number(process.argv[4] ?? 2500);
const sizes = (process.env.SIZES ?? 'desktop').split(',');
const all = { desktop: [1280, 720], phone: [844, 390], big: [1920, 1080], iframe: [800, 450] };

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const s of sizes) {
  const [w, h] = all[s];
  const page = await browser.newPage({ viewport: { width: w, height: h }, hasTouch: s === 'phone', isMobile: s === 'phone' });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`${m.type()}: ${m.text()}`); });
  await page.goto(`http://localhost:5190/${query}`);
  await page.waitForTimeout(wait);
  if (process.env.PRE) await page.evaluate(process.env.PRE);
  for (const step of (process.env.KEYS ?? '').split(',').filter(Boolean)) {
    const [key, ms] = step.split(':');
    if (key === 'wait') { await page.waitForTimeout(Number(ms)); continue; }
    if (key === 'eval') continue;
    await page.keyboard.down(key);
    await page.waitForTimeout(Number(ms ?? 50));
    await page.keyboard.up(key);
  }
  if (process.env.EVAL) await page.evaluate(process.env.EVAL);
  if (process.env.AFTER) await page.waitForTimeout(Number(process.env.AFTER));
  await page.screenshot({ path: `test-results/${name}-${s}.png` });
  console.log(`${name}-${s}: ${errors.length ? errors.join('\n') : 'no errors'}`);
  await page.close();
}
await browser.close();
