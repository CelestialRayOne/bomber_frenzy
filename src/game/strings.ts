// Every player-facing string that is not a number.
import type { BossKind, LevelType, RobotKind } from '../core/types';

export const TYPE_NAMES: Readonly<Record<LevelType, string>> = {
  regular: 'Space Station', ice: 'Ice Level', conveyor: 'Conveyor Level', teleport: 'Teleport Level', quantum: 'Quantum Level',
  laser: 'Laser Level', water: 'Water Level', asteroid: 'Asteroid Level', train: 'Train Level', toxic: 'Toxic Level',
};

export const TYPE_INTRO: Readonly<Record<LevelType, string>> = {
  regular: 'Blast every robot, then find the portal hidden under a brick.',
  ice: 'The floor is frozen! You slide and keep your momentum, so brake early before corners.',
  conveyor: 'Conveyor belts carry you, your bombs and your gold. Walking against the belt slows you down.',
  teleport: 'Step on a pad to warp to the pad of the same colour. Step off before you can use it again.',
  quantum: 'Glowing walls flicker in and out of existence. Get out of the way when they flash, or they crush you!',
  laser: 'Laser beams link the red emitters. Crossing a beam hurts, so cross quickly.',
  water: 'Underwater! Watch your oxygen bar. Finish the level before it runs out.',
  asteroid: 'Asteroids are falling! A flashing circle marks where each one will land. Impacts set off bombs.',
  train: 'Trains race along the tracks. When a track flashes red, get off it. A train hit is fatal!',
  toxic: 'Toxic pools slow you down and burn. Robots don\'t mind them.',
};

export const ROBOT_NAMES: Readonly<Record<RobotKind, string>> = {
  walker: 'Walker Bot', laser: 'Laser Bot', hunter: 'Hunter Bot', charger: 'Charger Bot', phantom: 'Phantom Bot',
  splitter: 'Splitter Bot', mini: 'Mini Bot',
};

export const ROBOT_INTRO: Readonly<Record<RobotKind, string>> = {
  walker: 'Slow and clumsy, but it never stops coming for you.',
  laser: 'Fires a laser when it lines up with you. Walls and bricks block the beam, bombs don\'t.',
  hunter: 'Wanders around until it spots you or gets hit, then rushes in. Tougher than most.',
  charger: 'Revs up when it lines up with you, then charges in a straight line. Dodge sideways!',
  phantom: 'Floats right through bricks. It can come from anywhere.',
  splitter: 'Splits into two fast mini bots when destroyed.',
  mini: 'Small and fast.',
};

export const BOSS_TAUNTS: Readonly<Record<BossKind, string>> = {
  gearhead: 'GRIND. CRUSH. REPEAT.',
  hauler: 'Special delivery: one flattened cadet.',
  weaver: 'Space bends to my will.',
  flicker: 'Now you see me...',
  prism: 'Every colour of pain.',
  leviathan: 'The deep has teeth.',
  meteor: 'The sky is falling. On you.',
  locomotor: 'NEXT STOP: OBLIVION.',
  sludge: 'Have a taste of my sludge.',
  inferno: 'Feel the heat, little cadet.',
  hydra: 'Three heads, zero mercy.',
  hive: 'The swarm is endless.',
  solar: 'Bow before the sun.',
  reaper: 'Your oxygen ends here.',
  omega: 'I AM THE END OF ALL CADETS.',
};

export const TIPS: readonly string[] = [
  'Hold two directions at once to move diagonally.',
  'Steel blocks never break. Brick blocks crumble in one blast.',
  'Flames chain-react: one bomb can set off a whole line.',
  'Your own flames hurt you as much as they hurt robots. Keep your distance!',
  'Getting caught in a blast knocks you back. The closer to the bomb, the further you fly.',
  'Robots drop more gold than bricks. Spend it in the Workshop.',
  'Robots can hit you from the next tile, even while you stand on your bomb.',
  'Bigger blast radius means more bricks per bomb.',
  "Robots switch off when they're off screen.",
  'A portal you find early stays locked until every robot is gone.',
  "Can't find the portal? After a while, its brick starts to glow.",
  'Upgrade your HP before tough levels: dying costs 5% of your gold.',
];
