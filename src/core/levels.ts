// The level table: everything about level N is a pure function of N.
import { hashSeed } from './rng';
import { type BossKind, LEVEL_COUNT, type LevelInfo, type LevelType, type RobotKind, SPECIAL_TYPES, type SpecialId } from './types';

export const BOSSES: readonly { kind: BossKind; name: string; type: LevelType; reward: SpecialId | null }[] = [
  { kind: 'gearhead', name: 'Gearhead', type: 'regular', reward: 'kick' },
  { kind: 'hauler', name: 'Hauler', type: 'conveyor', reward: 'magnet' },
  { kind: 'weaver', name: 'Warp Weaver', type: 'teleport', reward: 'remote' },
  { kind: 'flicker', name: 'Flicker', type: 'quantum', reward: 'shield' },
  { kind: 'prism', name: 'Prism', type: 'laser', reward: 'pierce' },
  { kind: 'leviathan', name: 'Leviathan', type: 'water', reward: 'wallpass' },
  { kind: 'meteor', name: 'Meteor Caller', type: 'asteroid', reward: 'goldArmor' },
  { kind: 'locomotor', name: 'Locomotor', type: 'train', reward: 'cluster' },
  { kind: 'sludge', name: 'Sludge Titan', type: 'toxic', reward: 'slime' },
  { kind: 'inferno', name: 'Inferno Core', type: 'ice', reward: 'linger' },
  { kind: 'hydra', name: 'Hydra Array', type: 'laser', reward: 'line' },
  { kind: 'hive', name: 'Nano Hive', type: 'conveyor', reward: 'regen' },
  { kind: 'solar', name: 'Solar Tyrant', type: 'asteroid', reward: 'golden' },
  { kind: 'reaper', name: 'Void Reaper', type: 'teleport', reward: null },
  { kind: 'omega', name: 'Omega Prime', type: 'quantum', reward: null },
];

/** Level at which each special type first appears (spec: ice in the first special slot, then one per boss). */
export const TYPE_INTRO: Readonly<Record<LevelType, number>> = {
  regular: 1, ice: 13, conveyor: 20, teleport: 30, quantum: 40, laser: 50, water: 60, asteroid: 70, train: 80, toxic: 90,
};

/** Level at which each robot first appears. */
export const ROBOT_INTRO: Readonly<Record<RobotKind, number>> = {
  walker: 1, laser: 3, hunter: 6, charger: 16, phantom: 31, splitter: 51, mini: 51,
};

export function levelWidth(level: number): number {
  if (level <= 100) return Math.round(17 + ((level - 1) * 44) / 99);
  return Math.round(61 + ((level - 100) * 10) / 50);
}

export function isBossLevel(level: number): boolean {
  return level % 10 === 0;
}

/** True when this non-boss level is a special-type slot (after level 10: regular, regular, special). */
export function isSpecialSlot(level: number): boolean {
  if (level <= 10 || isBossLevel(level)) return false;
  return (level - 10) % 3 === 0;
}

function typesAvailable(level: number): LevelType[] {
  return SPECIAL_TYPES.filter((t) => TYPE_INTRO[t] <= level);
}

export function levelType(level: number): LevelType {
  if (isBossLevel(level)) return BOSSES[level / 10 - 1]?.type ?? 'regular';
  if (!isSpecialSlot(level)) return 'regular';
  // A type is introduced at its intro level; the first special slot after a boss intro replays the new type.
  const avail = typesAvailable(level);
  if (!avail.length) return 'regular';
  const newest = avail.reduce((a, b) => (TYPE_INTRO[a] > TYPE_INTRO[b] ? a : b));
  if (level === TYPE_INTRO[newest] || level - TYPE_INTRO[newest] <= 3) return newest;
  // Otherwise mix: seeded pick, avoiding repeating the previous special slot's type.
  const prev = level - 3 > 10 ? levelTypeRaw(level - 3, avail) : null;
  const pool = avail.length > 1 && prev ? avail.filter((t) => t !== prev) : avail;
  return pool[hashSeed(level, 77) % pool.length] as LevelType;
}

function levelTypeRaw(level: number, avail: LevelType[]): LevelType {
  return avail[hashSeed(level, 77) % avail.length] as LevelType;
}

/** How many times this type has appeared up to (and including) this level, mapped to 0..1. */
function typeIntensity(level: number, type: LevelType): number {
  if (type === 'regular') return 0;
  const since = Math.max(0, level - TYPE_INTRO[type]);
  return Math.min(1, since / 80);
}

function robotMix(level: number): Partial<Record<RobotKind, number>> {
  const mix: Partial<Record<RobotKind, number>> = {};
  const add = (k: RobotKind, w: number) => {
    if (ROBOT_INTRO[k] <= level) mix[k] = w;
  };
  // Newer kinds start rare and grow towards an even share.
  const ramp = (k: RobotKind, full: number) => Math.min(full, 0.35 + (level - ROBOT_INTRO[k]) * 0.06) ;
  add('walker', Math.max(1.2, 4 - level * 0.03));
  add('laser', ramp('laser', 1.6));
  add('hunter', ramp('hunter', 1.6));
  add('charger', ramp('charger', 1.3));
  add('phantom', ramp('phantom', 1.2));
  add('splitter', ramp('splitter', 1.1));
  return mix;
}

function newRobotAt(level: number): RobotKind | null {
  for (const [k, l] of Object.entries(ROBOT_INTRO) as [RobotKind, number][]) if (l === level && k !== 'mini') return k;
  return null;
}

export function levelInfo(level: number): LevelInfo {
  const lv = Math.max(1, Math.min(LEVEL_COUNT, Math.floor(level)));
  const boss = isBossLevel(lv) ? BOSSES[lv / 10 - 1] ?? null : null;
  const type = levelType(lv);
  const baseWidth = levelWidth(lv);
  // Boss levels: a shorter maze plus a 13-column arena on the right.
  const width = boss ? Math.max(29, Math.round(baseWidth * 0.55) + 13) : baseWidth;
  const robotsBase = Math.round(4 + (baseWidth - 17) * 0.45);
  const robots = boss ? Math.max(2, Math.round(robotsBase * 0.4)) : robotsBase;
  return {
    level: lv,
    width,
    type,
    intensity: typeIntensity(lv, type),
    introducesType: type !== 'regular' && TYPE_INTRO[type] === lv,
    boss: boss?.kind ?? null,
    bossIndex: boss ? lv / 10 : 0,
    robots,
    mix: robotMix(lv),
    newRobot: newRobotAt(lv),
    hpScale: 1 + (lv - 1) * 0.05,
    dmgScale: 1 + (lv - 1) * 0.03,
    brickDensity: Math.min(0.62, 0.48 + lv * 0.001),
    wallDensity: 0.17 + Math.min(0.05, lv * 0.0004),
    seed: hashSeed(lv, 0xb0b),
    reward: boss?.reward ?? null,
  };
}

export function bossName(kind: BossKind): string {
  return BOSSES.find((b) => b.kind === kind)?.name ?? kind;
}
