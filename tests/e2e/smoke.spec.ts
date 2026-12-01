/* global window, localStorage */
// Smoke tests against the production build: boot, menus, a level played with real input, win/lose flows, saving,
// the Workshop, every level type, and the portrait-phone rotate prompt.
import { expect, type Page, test } from '@playwright/test';

type G = {
  game: {
    scene: { isActive(k: string): boolean; getScene(k: string): { children: { list: unknown[] } } };
    scale: { width: number; height: number };
  };
  world(): { time: number; status: string; player: { x: number; y: number; hp: number; dead: boolean }; info: { level: number; type: string }; boss: unknown } | undefined;
  play(level: number): void;
  win(): void;
  progress(): { gold: number; unlocked: number; cleared: number[]; basic: Record<string, number> };
  give(gold: number): void;
};
declare global {
  interface Window {
    __game: G;
  }
}

const errors: string[] = [];

async function boot(page: Page, query = '?debug=1', scene = 'Title'): Promise<void> {
  errors.length = 0;
  page.on('pageerror', (e) => errors.push(String(e.stack ?? e)));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  await page.goto(query);
  await page.waitForFunction((k) => !!window.__game && window.__game.game.scene.isActive(k), scene, { timeout: 30_000 });
  // The title menu slides in: let it land before clicking.
  if (scene === 'Title') await page.waitForTimeout(1000);
}

/** Dismiss intro cards (Enter) and wait out the level banner until the simulation is actually stepping. */
async function untilRunning(page: Page): Promise<void> {
  for (let i = 0; i < 40; i++) {
    const t = await page.evaluate(() => window.__game.world()?.time ?? 0);
    await page.waitForTimeout(250);
    const t2 = await page.evaluate(() => window.__game.world()?.time ?? 0);
    if (t2 > t) return;
    await page.keyboard.press('Enter');
  }
  throw new Error('level never started running');
}

/** Click a UI button by its label in the given scene (finds the text object and clicks its screen position). */
async function clickLabel(page: Page, scene: string, label: string): Promise<void> {
  const pos = await page.evaluate(
    ({ scene, label }) => {
      const g = window.__game.game;
      type Obj = { type?: string; text?: string; list?: Obj[]; getBounds?: () => { centerX: number; centerY: number } };
      const find = (list: Obj[]): Obj | null => {
        for (const o of list) {
          if (o.type === 'Text' && o.text === label) return o;
          if (o.list) {
            const f = find(o.list);
            if (f) return f;
          }
        }
        return null;
      };
      const t = find(g.scene.getScene(scene).children.list as Obj[]);
      if (!t?.getBounds) return null;
      const b = t.getBounds();
      const r = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
      return { x: r.left + (b.centerX / g.scale.width) * r.width, y: r.top + (b.centerY / g.scale.height) * r.height };
    },
    { scene, label },
  );
  expect(pos, `button "${label}" in ${scene}`).not.toBeNull();
  await page.mouse.click(pos!.x, pos!.y);
}

const active = (page: Page, key: string) => page.waitForFunction((k) => window.__game.game.scene.isActive(k), key, { timeout: 15_000 });

test.describe('landscape', () => {
  test.skip(({ isMobile, viewport }) => !!isMobile && !!viewport && viewport.height > viewport.width, 'portrait has its own test');

  test('title -> start mission -> level 1 plays with real input', async ({ page }) => {
    await boot(page);
    await clickLabel(page, 'Title', 'START MISSION');
    await active(page, 'Play');
    await untilRunning(page);
    const start = await page.evaluate(() => ({ ...window.__game.world()!.player }));
    await page.keyboard.down('ArrowDown');
    await page.waitForTimeout(500);
    await page.keyboard.up('ArrowDown');
    await page.keyboard.press('Space');
    await page.waitForTimeout(300);
    const after = await page.evaluate(() => ({ ...window.__game.world()!.player, level: window.__game.world()!.info.level }));
    expect(after.level).toBe(1);
    expect(Math.abs(after.x - start.x) + Math.abs(after.y - start.y)).toBeGreaterThan(0.3);
    expect(errors).toEqual([]);
  });

  test('keyboard: three keys at once (a diagonal and the bomb key) all reach the game', async ({ page }) => {
    // The game reads any number of held keys; a keyboard that can't send a combination (key ghosting) is out of its
    // reach, and /dev/keys.html shows what a keyboard really sends.
    await boot(page, '?debug=1&level=3&nointro=1', 'Play');
    await untilRunning(page);
    const start = await page.evaluate(() => ({ ...window.__game.world()!.player }));
    await page.keyboard.down('ArrowUp');
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(120);
    await page.keyboard.down('Space');
    await page.waitForTimeout(120);
    const bombs = await page.evaluate(() => (window.__game.world() as unknown as { bombs: unknown[] }).bombs.length);
    await page.waitForTimeout(250);
    await page.keyboard.up('Space');
    await page.keyboard.up('ArrowRight');
    await page.keyboard.up('ArrowUp');
    const end = await page.evaluate(() => ({ ...window.__game.world()!.player }));
    expect(bombs).toBe(1);
    expect(end.x - start.x).toBeGreaterThan(0.3);
    expect(start.y - end.y).toBeGreaterThan(0.3);
    expect(errors).toEqual([]);
  });

  test('win -> result card -> next level, progress saved across reload', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForFunction(() => !!window.__game && window.__game.game.scene.isActive('Title'));
    await page.evaluate(() => window.__game.play(1));
    await active(page, 'Play');
    await untilRunning(page);
    await page.evaluate(() => window.__game.win());
    await page.waitForFunction(() => window.__game.world()?.status === 'won', null, { timeout: 15_000 });
    await page.waitForTimeout(1200);
    await clickLabel(page, 'Hud', 'NEXT');
    await page.waitForFunction(() => window.__game.world()?.info.level === 2, null, { timeout: 15_000 });
    const p = await page.evaluate(() => window.__game.progress());
    expect(p.cleared).toContain(1);
    expect(p.unlocked).toBeGreaterThanOrEqual(2);
    expect(p.gold).toBeGreaterThan(0);
    await page.waitForTimeout(600); // let the async save land
    await page.reload();
    await page.waitForFunction(() => !!window.__game && window.__game.game.scene.isActive('Title'));
    const q = await page.evaluate(() => window.__game.progress());
    expect(q.cleared).toContain(1);
    expect(q.gold).toBe(p.gold);
    expect(errors).toEqual([]);
  });

  test('a win is saved the instant it happens, even if you leave during the victory animation', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForFunction(() => !!window.__game && window.__game.game.scene.isActive('Title'));
    await page.evaluate(() => window.__game.play(4));
    await active(page, 'Play');
    await untilRunning(page);
    await page.evaluate(() => window.__game.win());
    await page.waitForTimeout(700); // the save is async; well before the result card
    await page.reload();
    await page.waitForFunction(() => !!window.__game && window.__game.game.scene.isActive('Title'));
    const p = await page.evaluate(() => window.__game.progress());
    expect(p.cleared).toContain(4);
    expect(errors).toEqual([]);
  });

  test('death -> mission failed -> retry', async ({ page }) => {
    await boot(page, '?debug=1&level=5&nointro=1', 'Play');
    await untilRunning(page);
    await page.evaluate(() => {
      window.__game.world()!.player.hp = 1;
    });
    await page.keyboard.press('Space'); // stand on your own bomb
    await page.waitForFunction(() => window.__game.world()?.status === 'lost', null, { timeout: 15_000 });
    await page.waitForTimeout(1200);
    await clickLabel(page, 'Hud', 'RETRY');
    await page.waitForFunction(() => window.__game.world()?.status === 'play' && !window.__game.world()!.player.dead, null, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test('touch: joystick drag moves the cadet, bomb button lays a bomb', async ({ page }) => {
    await boot(page, '?debug=1&level=5&nointro=1&touch=1', 'Play');
    await untilRunning(page);
    const box = (await page.locator('canvas').boundingBox())!;
    const start = await page.evaluate(() => ({ ...window.__game.world()!.player }));
    // Drag right on the left half: the floating joystick.
    const sx = box.x + box.width * 0.2;
    const sy = box.y + box.height * 0.6;
    await page.mouse.move(sx, sy);
    await page.mouse.down();
    for (let k = 1; k <= 6; k++) await page.mouse.move(sx + k * 12, sy);
    await page.waitForTimeout(700);
    await page.mouse.up();
    const moved = await page.evaluate(() => ({ ...window.__game.world()!.player }));
    expect(moved.x - start.x).toBeGreaterThan(0.5);
    // Tap the bomb button (bottom right).
    const btn = await page.evaluate(() => {
      const hud = window.__game.game.scene.getScene('Hud') as unknown as { btns: { kind: string; x: number; y: number }[] };
      const b = hud.btns.find((x) => x.kind === 'bomb')!;
      const g = window.__game.game;
      const r = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
      return { x: r.left + (b.x / g.scale.width) * r.width, y: r.top + (b.y / g.scale.height) * r.height };
    });
    await page.mouse.click(btn.x, btn.y);
    await page.waitForTimeout(200);
    const bombs = await page.evaluate(() => (window.__game.world() as unknown as { bombs: unknown[] }).bombs.length);
    expect(bombs).toBe(1);
    expect(errors).toEqual([]);
  });

  test('map and workshop: buying an upgrade spends gold', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => window.__game.give(5000));
    await clickLabel(page, 'Title', 'LEVEL MAP');
    await active(page, 'Map');
    await clickLabel(page, 'Map', 'GEAR SHOP');
    await active(page, 'Workshop');
    const before = await page.evaluate(() => ({ gold: window.__game.progress().gold, hp: window.__game.progress().basic.hp ?? 0 }));
    // Click the price button sitting under the MAX HP card (same column, lower down).
    const target = await page.evaluate(() => {
      type Obj = { type?: string; text?: string; list?: Obj[]; parentContainer?: unknown; getBounds?: () => { centerX: number; centerY: number } };
      const texts: Obj[] = [];
      const walk = (l: Obj[]) => l.forEach((o) => { if (o.type === 'Text') texts.push(o); if (o.list) walk(o.list); });
      walk(window.__game.game.scene.getScene('Workshop').children.list as Obj[]);
      const name = texts.find((t) => t.text === 'MAX HP')!.getBounds!();
      const prices = texts.filter((t) => t.parentContainer && /^\d+$/.test(t.text ?? '')).map((t) => t.getBounds!());
      const p = prices.sort((a, b) => Math.abs(a.centerX - name.centerX) - Math.abs(b.centerX - name.centerX))[0]!;
      const g = window.__game.game;
      const r = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
      return { x: r.left + (p.centerX / g.scale.width) * r.width, y: r.top + (p.centerY / g.scale.height) * r.height };
    });
    await page.mouse.click(target.x, target.y);
    await page.waitForTimeout(200);
    const after = await page.evaluate(() => ({ gold: window.__game.progress().gold, hp: window.__game.progress().basic.hp ?? 0 }));
    expect(after.hp).toBe(before.hp + 1);
    expect(after.gold).toBeLessThan(before.gold);
    await clickLabel(page, 'Workshop', 'SPECIALS');
    await page.waitForTimeout(300);
    expect(errors).toEqual([]);
  });

  test('level map: locked levels cannot be opened and show nothing on hover', async ({ page }) => {
    await boot(page);
    await page.evaluate(() => {
      const p = window.__game.progress();
      p.cleared = [1, 2, 3];
      p.unlocked = 4;
    });
    await clickLabel(page, 'Title', 'LEVEL MAP');
    await active(page, 'Map');
    await page.waitForTimeout(500);
    // Screen position of a stop (the centre of its node), and the info strip's text.
    const stop = async (lv: number) => {
      const pos = await page.evaluate((lv) => {
        type Obj = { type?: string; text?: string; list?: Obj[]; parentContainer?: { x: number; y: number } | null };
        const find = (list: Obj[]): Obj | null => {
          for (const o of list) {
            if (o.type === 'Text' && o.text === String(lv)) return o;
            const f = o.list ? find(o.list) : null;
            if (f) return f;
          }
          return null;
        };
        const g = window.__game.game;
        const node = find(g.scene.getScene('Map').children.list as Obj[])?.parentContainer;
        if (!node) return null;
        const r = (document.querySelector('canvas') as HTMLCanvasElement).getBoundingClientRect();
        return { x: r.left + (node.x / g.scale.width) * r.width, y: r.top + (node.y / g.scale.height) * r.height };
      }, lv);
      expect(pos, `stop ${lv}`).not.toBeNull();
      return pos!;
    };
    const strip = () => page.evaluate(() => {
      type Obj = { type?: string; text?: string; list?: Obj[] };
      const find = (list: Obj[]): string | null => {
        for (const o of list) {
          if (o.type === 'Text' && /^(LEVEL \d|SECTOR LOCKED)/.test(o.text ?? '')) return o.text ?? null;
          const f = o.list ? find(o.list) : null;
          if (f) return f;
        }
        return null;
      };
      return find(window.__game.game.scene.getScene('Map').children.list as Obj[]);
    });
    expect(await strip()).toMatch(/^LEVEL 4 /);
    // An open stop shows its details on hover...
    const s2 = await stop(2);
    await page.mouse.move(s2.x, s2.y);
    await page.waitForTimeout(300);
    expect(await strip()).toMatch(/^LEVEL 2 /);
    // ...a locked one shows nothing and can't be opened.
    const s6 = await stop(6);
    await page.mouse.move(s6.x, s6.y);
    await page.waitForTimeout(300);
    expect(await strip()).toMatch(/^LEVEL 4 /);
    await page.mouse.click(s6.x, s6.y);
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => window.__game.game.scene.isActive('Map'))).toBe(true);
    // The level you're on opens.
    const s4 = await stop(4);
    await page.mouse.click(s4.x, s4.y);
    await page.waitForFunction(() => window.__game.world()?.info.level === 4, null, { timeout: 15_000 });
    expect(errors).toEqual([]);
  });

  test('pause menu: controls open on top of it, workshop is reachable', async ({ page }) => {
    await boot(page, '?debug=1&level=3&nointro=1', 'Play');
    await untilRunning(page);
    await page.keyboard.press('Escape');
    await page.waitForTimeout(300);
    await clickLabel(page, 'Hud', 'CONTROLS');
    await active(page, 'Controls');
    // Drawn after (above) the HUD and its pause menu.
    const order = await page.evaluate(() => {
      const keys = (window.__game.game.scene as unknown as { scenes: { sys: { settings: { key: string } } }[] }).scenes.map((x) => x.sys.settings.key);
      return { hud: keys.indexOf('Hud'), controls: keys.indexOf('Controls') };
    });
    expect(order.controls).toBeGreaterThan(order.hud);
    await clickLabel(page, 'Controls', 'DONE');
    await page.waitForTimeout(300);
    await clickLabel(page, 'Hud', 'GEAR SHOP');
    await active(page, 'Workshop');
    expect(errors).toEqual([]);
  });

  test('every level type and a boss boot and run without errors', async ({ page }) => {
    test.setTimeout(180_000);
    await boot(page);
    for (const level of [13, 22, 31, 43, 52, 61, 73, 82, 91, 10, 150]) {
      await page.evaluate((l) => window.__game.play(l), level);
      await page.waitForFunction((l) => window.__game.world()?.info.level === l, level, { timeout: 15_000 });
      await page.waitForTimeout(2500);
      const w = await page.evaluate(() => ({ status: window.__game.world()!.status, type: window.__game.world()!.info.type }));
      expect(['play', 'lost', 'won'], `level ${level}`).toContain(w.status);
    }
    expect(errors).toEqual([]);
  });
});

test.describe('portrait phone', () => {
  test.skip(({ isMobile, viewport }) => !(isMobile && viewport && viewport.height > viewport.width), 'portrait only');

  test('shows the rotate prompt', async ({ page }) => {
    await page.goto('./');
    await expect(page.locator('#rotate')).toBeVisible();
    await expect(page.locator('#rotate')).toContainText('Rotate your device');
  });
});
