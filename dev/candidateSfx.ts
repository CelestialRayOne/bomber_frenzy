// Candidate-only sound sets for the dev preview: alternatives for a game sound, auditioned at /dev/preview.html.
// They are not game ids (src/platform/soundIds.ts), so the game never sees them. scripts/prep-sfx.mjs reads this file
// (like soundIds.ts) for the descriptions; a pick is installed into the target game id with scripts/use-sfx.mjs.

/** The game id each candidate set is meant for. */
export const CANDIDATE_TARGET = {
  deathVoice: 'playerDeath',
  deathPowerDown: 'playerDeath',
  deathMetalCrash: 'playerDeath',
  deathShortCircuit: 'playerDeath',
  deathSting: 'playerDeath',
  deathBurn: 'playerDeath',
} as const;

export const CANDIDATE_SFX = {
  deathVoice: 'Cadet dies (alternative): spoken death announcement / voice line ("game over", "you lose", death cries)',
  deathPowerDown: 'Cadet dies (alternative): robot / mech powering down, system failure, whine dying out',
  deathMetalCrash: 'Cadet dies (alternative): heavy metal crash, parts and debris falling (new recordings)',
  deathShortCircuit: 'Cadet dies (alternative): electrical sparks, short circuit burst, electric zap',
  deathSting: 'Cadet dies (alternative): dramatic game-over / defeat sting, dark impact with a tail',
  deathBurn: 'Cadet dies (alternative): carbonized by fire, crumbling to ash: flamethrower / blowtorch, welding, burning metal, steam hiss',
} as const;
