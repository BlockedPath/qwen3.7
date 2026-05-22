export const BOSSES = {
  abomination: {
    name: 'The Abomination',
    hp: 800,
    speed: 35,
    radius: 24,
    damage: 25,
    attackRange: 60,
    attackCooldown: 2.0,
    knockbackResist: 0.2,
    score: 500,
    xp: 20,
    phases: ['chase', 'slam', 'spawn'],
    phaseTimers: { chase: 5, slam: 2, spawn: 8 },
  },
  hiveQueen: {
    name: 'Hive Queen',
    hp: 600,
    speed: 50,
    radius: 20,
    damage: 15,
    attackRange: 180,
    attackCooldown: 3.5,
    knockbackResist: 0.4,
    score: 500,
    xp: 20,
    phases: ['chase', 'summon', 'acidPool'],
    phaseTimers: { chase: 4, summon: 3, acidPool: 5 },
  },
  plagueBearer: {
    name: 'Plague Bearer',
    hp: 700,
    speed: 40,
    radius: 18,
    damage: 10,
    attackRange: 96,
    attackCooldown: 8.0,
    knockbackResist: 0.3,
    score: 500,
    xp: 25,
    phases: ['poison', 'teleport', 'volley'],
    phaseTimers: { poison: 6, teleport: 1, volley: 3 },
  },
};

const BOSS_ORDER = ['abomination', 'hiveQueen', 'plagueBearer'];

export function getBossForWave(wave) {
  const cycle = Math.floor((wave / 5 - 1) % BOSS_ORDER.length);
  return BOSS_ORDER[Math.max(0, cycle)];
}

export function getBossDef(bossId) {
  return BOSSES[bossId];
}
