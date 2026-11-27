/* global window, localStorage */
// Dev helper: screenshots of the running dev server (port 5180).
// Usage: node scripts/shot.mjs [level] [botMoves] [outDir]   (env: SIZES=desktop,iframe,phone  PERKS=reroll:2)
// MENU=1 opens the in-game menu before the shot.
// INTRO=1 keeps the intro card up.
import { chromium } from '@playwright/test';

const level = Number(process.argv[2] ?? 1);
const moves = Number(process.argv[3] ?? 0);
const out = process.argv[4] ?? 'test-results/shots';
const sizes = (process.env.SIZES ?? 'desktop').split(',');
const all = { desktop: [1280, 720], iframe: [800, 450], phone: [390, 844], big: [1920, 1080] };

const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const name of sizes) {
  const [w, h] = all[name];
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto('http://localhost:5180/?debug=1');
  if (process.env.PERKS) {
    // e.g. PERKS=reroll:2,moves:1 (writes the save, then reloads)
    await page.evaluate((spec) => {
      const p = JSON.parse(localStorage.getItem('brickrush.progress') ?? 'null') ?? { version: 1, unlocked: 30, completed: [], gold: 0, perks: { moves: 0, damage: 0, luck: 0, reroll: 0, prospector: 0 }, seen: [], best: {}, settings: { sound: true } };
      for (const kv of spec.split(',')) { const [k, v] = kv.split(':'); p.perks[k] = Number(v); }
      localStorage.setItem('brickrush.progress', JSON.stringify(p));
    }, process.env.PERKS);
    await page.reload();
  }
  await page.waitForFunction(() => window.__game?.state?.());
  await page.evaluate((l) => window.__game.play(l), level);
  await page.waitForTimeout(400);
  if (!process.env.INTRO) await page.evaluate(() => window.__game.skipIntros());
  for (let i = 0; i < moves; i++) {
    await page.evaluate(() => window.__game.botStep());
    await page.waitForTimeout(700);
  }
  await page.waitForTimeout(500);
  if (process.env.MENU) {
    await page.evaluate(() => window.__game.game.scene.getScene('Play').openMenu());
    await page.waitForTimeout(300);
  }
  await page.screenshot({ path: `${out}/L${level}-${name}${process.env.MENU ? '-menu' : ''}.png` });
  const st = await page.evaluate(() => { const s = window.__game.state(); return { status: s.status, moves: s.movesLeft, left: Object.values(s.obstacles).filter((o) => o.kind !== 'wall').length }; });
  console.log(name, JSON.stringify(st), errors.length ? 'ERRORS ' + errors.join('\n') : '');
  await page.close();
}
await browser.close();
