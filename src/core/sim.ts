// The simulation entry points: build a level, advance it by one fixed step.
import { updateBombs, updateExplosions } from './bombs';
import { updateAttacks, updateBoss } from './boss';
import { generate } from './gen';
import { initHazards, updateHazards, updatePickups, winLevel } from './hazards';
import { levelInfo } from './levels';
import { updatePlayer } from './player';
import { computeField, robotsAlive, updateRobots } from './robots';
import { STEP, type Loadout } from './types';
import { type Input, NO_INPUT, type World } from './world';

export function createLevel(level: number, load: Loadout): World {
  const w = generate(levelInfo(level), load);
  initHazards(w);
  computeField(w, w.field, false);
  computeField(w, w.fieldGhost, true);
  return w;
}

/** Every enemy is gone: robots and (if any) the boss. */
export function enemiesCleared(w: World): boolean {
  return robotsAlive(w) === 0 && (!w.boss || w.boss.dead);
}

export function step(w: World, input: Input = NO_INPUT, dt = STEP): void {
  if (w.status !== 'play') return;
  w.time += dt;
  w.fieldT -= dt;
  if (w.fieldT <= 0) {
    w.fieldT = 0.3;
    computeField(w, w.field, false);
    computeField(w, w.fieldGhost, true);
  }
  updatePlayer(w, input, dt);
  updateBombs(w, dt);
  updateExplosions(w, dt);
  updateRobots(w, dt);
  updateBoss(w, dt);
  updateAttacks(w, dt);
  updateHazards(w, dt);
  updatePickups(w, dt);

  // Portal: unlocks when every enemy is gone; a portal found early stays locked (owner).
  // Every level, boss levels included, is finished through the portal (owner).
  const portalLevel = true;
  if (portalLevel && !w.portal.open && enemiesCleared(w)) {
    w.portal.open = true;
    w.portal.openedAt = w.time;
    w.events.push({ e: 'portalOpen', x: w.portal.x, y: w.portal.y });
  }
  const p = w.player;
  if (portalLevel && w.portal.open && w.portal.revealed && !p.dead && !p.won &&
    Math.abs(p.x - w.portal.x) < 0.35 && Math.abs(p.y - w.portal.y) < 0.35) {
    // Entering the portal sweeps up all gold still lying around (owner).
    for (const pk of w.pickups) {
      if (pk.kind === 'special') continue;
      // A revealed upgrade still lying there is taken too.
      if (pk.kind === 'upgrade') {
        w.events.push({ e: 'upgrade', x: pk.x, y: pk.y, ...(pk.upgrade ? { upgrade: pk.upgrade } : {}) });
        continue;
      }
      w.roundGold += pk.amount;
      w.events.push({ e: 'gold', amount: pk.amount, x: pk.x, y: pk.y });
    }
    w.pickups = w.pickups.filter((pk) => pk.kind === 'special');
    winLevel(w);
  }
  if (p.dead && p.deadT > 2.2) w.status = 'lost';
  if (p.won && p.wonT > 1.4) w.status = 'won';
}
