// The simulation entry points: build a level, advance it by one fixed step.
import { updateBombs, updateExplosions } from './bombs';
import { updateAttacks, updateBoss } from './boss';
import { generate } from './gen';
import { initHazards, updateHazards, updatePickups, winLevel } from './hazards';
import { levelInfo } from './levels';
import { updatePlayer } from './player';
import { computeField, robotsAlive, updateRobots } from './robots';
import { STEP, type Loadout } from './types';
import { makeRobot } from './robots';
import { type Input, NO_INPUT, type World } from './world';

/** Seconds of death animation before the level counts as lost; burning to ash takes a little longer (choice). */
export const DEATH_TIME = 2.2;
export const BURN_DEATH_TIME = 2.8;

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
  if (portalLevel && !w.portal.open && !w.curse?.broken && enemiesCleared(w)) {
    w.portal.open = true;
    w.portal.openedAt = w.time;
    w.events.push({ e: 'portalOpen', x: w.portal.x, y: w.portal.y });
  }
  // Cursed portal destroyed: void bots come out one a second; the portal is gone (owner).
  const cu = w.curse;
  if (cu?.graceT) cu.graceT = Math.max(0, cu.graceT - dt);
  if (cu?.broken && cu.spawnLeft > 0 && !w.player.dead) {
    cu.spawnT -= dt;
    if (cu.spawnT <= 0) {
      cu.spawnT = 0.25; // owner: one every 0.25 s
      cu.spawnLeft--;
      const r = makeRobot(w, 'void', w.portal.x, w.portal.y, true);
      r.speed = w.load.speed * 0.8; // owner: 80% of the cadet's speed
      // Owner: a very few are smarter and cut you off (head for the spot ahead of you); the rest chase.
      r.ai = cu.spawnLeft % 8 === 3 ? 'ambusher' : 'chaser';
      r.aggro = Infinity;
      r.meleeCd = 0.4;
      w.robots.push(r);
      w.events.push({ e: 'voidSpawn', x: w.portal.x, y: w.portal.y });
    }
  }
  const p = w.player;
  if (portalLevel && !cu?.broken && w.portal.open && w.portal.revealed && !p.dead && !p.won &&
    Math.abs(p.x - w.portal.x) < 0.35 && Math.abs(p.y - w.portal.y) < 0.35) {
    // Entering the portal sweeps up all gold still lying around (owner).
    // Scraps left lying around stay there (owner: no auto-pickup); a revealed hidden upgrade is still taken.
    for (const pk of w.pickups) {
      if (pk.kind === 'upgrade' && !pk.wins) w.events.push({ e: 'upgrade', x: pk.x, y: pk.y, ...(pk.upgrade ? { upgrade: pk.upgrade } : {}) });
    }
    w.pickups = w.pickups.filter((pk) => pk.kind !== 'upgrade' || pk.wins);
    winLevel(w);
  }
  if (p.dead && p.deadT > (p.deathKind === 'burn' ? BURN_DEATH_TIME : DEATH_TIME)) w.status = 'lost';
  if (p.won && p.wonT > 1.4) w.status = 'won';
}
