// Damage, deaths and drops.
import { brickGold, robotGold, SPECIAL_NUMBERS } from './progress';
import { makeRobot } from './robots';
import type { Dir } from './types';
import type { Pickup, Robot, World } from './world';

export function goldMult(w: World): number {
  return w.load.specials.util === 'goldArmor' ? 1 + SPECIAL_NUMBERS.goldBonus(w.load.cat.util) : 1;
}

export function damagePlayer(w: World, dmg: number, cause: string): void {
  const p = w.player;
  if (p.dead || p.won || dmg <= 0) return;
  const d = Math.max(1, Math.round(dmg));
  p.hp -= d;
  p.flash = 0.25;
  w.events.push({ e: 'playerHurt', dmg: d, x: p.x, y: p.y });
  if (p.hp <= 0) killPlayer(w, cause);
}

export function killPlayer(w: World, cause: string): void {
  const p = w.player;
  if (p.dead || p.won) return;
  p.hp = 0;
  p.dead = true;
  p.deadT = 0;
  p.deathCause = cause;
  p.kbLeft = 0;
  p.ghostT = 0;
  w.events.push({ e: 'playerDie', cause });
}

export function spawnPickup(w: World, kind: Pickup['kind'], x: number, y: number, amount: number): Pickup {
  const pk: Pickup = { id: w.nextId++, kind, x, y, amount, age: 0, slideDir: null };
  w.pickups.push(pk);
  return pk;
}

export function dropBrickGold(w: World, x: number, y: number): void {
  spawnPickup(w, 'gold', x, y, Math.max(1, Math.round(brickGold(w.info.level) * goldMult(w))));
}

export function damageRobot(w: World, r: Robot, dmg: number): void {
  if (r.state === 'dying' || dmg <= 0) return;
  const d = Math.max(1, Math.round(dmg));
  r.hp -= d;
  r.flash = 0.18;
  if (r.kind === 'hunter') r.alert = 8;
  w.events.push({ e: 'robotHurt', id: r.id, x: r.x, y: r.y, dmg: d });
  if (r.hp <= 0) killRobot(w, r);
}

export function killRobot(w: World, r: Robot): void {
  if (r.state === 'dying') return;
  r.hp = 0;
  r.state = 'dying';
  r.timer = 0;
  r.beam = null;
  w.kills++;
  const cx = Math.round(r.x);
  const cy = Math.round(r.y);
  w.events.push({ e: 'robotDie', id: r.id, kind: r.kind, x: r.x, y: r.y, dir: r.dir });
  if (!r.minion) spawnPickup(w, 'gold', cx, cy, Math.max(1, Math.round(robotGold(w.info.level, r.kind) * goldMult(w))));
  if (r.kind === 'splitter') {
    w.events.push({ e: 'split', x: r.x, y: r.y });
    for (let k = 0; k < 2; k++) {
      const m = makeRobot(w, 'mini', cx, cy, true);
      m.minion = r.minion;
      m.dir = (k === 0 ? (r.dir + 1) % 4 : (r.dir + 3) % 4) as Dir;
      m.wanderDir = m.dir;
      m.meleeCd = 0.8;
      w.robots.push(m);
    }
  }
}

/** Push the player back from a point. Distance falls off with distance from the source (owner). */
export function knockPlayer(w: World, fromX: number, fromY: number, radius: number, maxDist: number): void {
  const p = w.player;
  if (p.dead || p.won) return;
  const dx = p.x - fromX;
  const dy = p.y - fromY;
  const d = Math.hypot(dx, dy);
  if (d >= radius) return;
  const power = (radius - d) / radius;
  let dist = 0.5 + power * (maxDist - 0.5);
  if (w.load.specials.move === 'magnet') dist *= 1 - SPECIAL_NUMBERS.knockbackCut(w.load.cat.move);
  let dir: Dir;
  if (d < 0.25) dir = ((p.facing + 2) % 4) as Dir;
  else if (Math.abs(dx) >= Math.abs(dy)) dir = dx > 0 ? 1 : 3;
  else dir = dy > 0 ? 2 : 0;
  // Push along the axis the player is aligned with, if possible.
  const offX = Math.abs(p.x - Math.round(p.x));
  const offY = Math.abs(p.y - Math.round(p.y));
  if ((dir === 1 || dir === 3) && offY > 0.05 && offX < 0.05) dir = dy >= 0 ? 2 : 0;
  else if ((dir === 0 || dir === 2) && offX > 0.05 && offY < 0.05) dir = dx >= 0 ? 1 : 3;
  p.kbDir = dir;
  p.kbLeft = Math.max(p.kbLeft, dist);
  p.vel = 0;
  w.events.push({ e: 'knock', power });
}
