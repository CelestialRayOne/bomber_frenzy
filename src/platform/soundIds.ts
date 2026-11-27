// Every sound and music slot in the game. Files: src/assets/sfx/<id>-<n>.wav (variants) and
// src/assets/music/<id>.mp3. The owner picks each from 20 CC0 candidates at /dev/preview.html.

export const SFX = {
  bombPlace: 'Laying a bomb: short heavy metallic clunk',
  fuse: 'Bomb fuse: short electric sizzle',
  explode: 'Bomb explosion: punchy, short, satisfying boom',
  explodeBig: 'Golden bomb explosion: bigger, brighter boom',
  brickBreak: 'Crate destroyed: plastic/metal crate smash with debris',
  gold: 'Gold picked up: bright coin chime',
  portalReveal: 'Portal uncovered under a crate: sci-fi shimmer',
  portalOpen: 'Portal unlocked (all robots dead): rising energy whoosh',
  levelWin: 'Level won: short triumphant jingle',
  levelLose: 'Level lost: short sad jingle',
  playerHurt: 'Cadet takes damage: suit impact with a beep',
  playerDeath: 'Cadet dies: suit failure, dramatic',
  robotHurt: 'Robot takes damage: metallic clank',
  robotDeath: 'Robot destroyed: electric crunch, sparks',
  robotAttack: 'Robot melee attack: mechanical swipe or zap',
  laserCharge: 'Red robot charging its laser: rising whine',
  laserFire: 'Red robot laser shot: zap',
  chargerRev: 'Orange robot revving before its dash: engine rev',
  phantomPhase: 'Purple robot phasing: ghostly warble',
  splitterSplit: 'Pink robot splitting in two: squishy pop',
  kick: 'Kicking a bomb: solid kick thump',
  bombBump: 'Kicked bomb stops against a wall: thud',
  remoteClick: 'Remote detonator pressed: click and beep',
  wallPass: 'Wall passer activated: phase whoosh',
  teleport: 'Teleport pad used: zap swoosh',
  slime: 'Slime skates trail: wet squelch',
  quantum: 'Quantum wall flickering back in: hum or glitch',
  beamHum: 'Laser hazard beam: electric hum loop',
  conveyor: 'Conveyor belt: mechanical rumble loop',
  oxygenAlarm: 'Oxygen running low: alarm beep',
  bubbles: 'Underwater bubbles',
  asteroidWarn: 'Asteroid incoming: warning whistle or alarm',
  asteroidImpact: 'Asteroid impact: heavy crash',
  trainWarn: 'Train about to pass: horn or bell',
  trainPass: 'Train rushing past: fast whoosh and rumble',
  toxic: 'Walking in toxic pool: acid sizzle',
  bossRoar: 'Boss appears or enrages: robotic roar',
  bossShot: 'Boss fires: heavy blaster shot',
  bossStomp: 'Boss stomp: ground slam',
  bossDeath: 'Boss destroyed: big mechanical explosion',
  powerup: 'Special power-up picked up: fanfare or magical pickup',
  uiClick: 'Menu button click',
  uiBuy: 'Upgrade bought: cash register or upgrade chime',
  uiError: 'Not enough gold: error buzz',
  footstep: 'Cadet footstep on metal',
} as const;

export const MUSIC = {
  musicMenu: 'Main menu and workshop music: upbeat sci-fi loop',
  musicLevel: 'Level music: energetic, fast electronic loop',
  musicLevel2: 'Second level music, used on special levels: energetic electronic loop',
  musicBoss: 'Boss level music: intense, driving loop',
} as const;

export type SfxId = keyof typeof SFX;
export type MusicId = keyof typeof MUSIC;
export const SFX_IDS = Object.keys(SFX) as SfxId[];
export const MUSIC_IDS = Object.keys(MUSIC) as MusicId[];
