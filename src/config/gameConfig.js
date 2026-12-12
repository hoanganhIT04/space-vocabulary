export const GAME_MODES = {
  CAMPAIGN: 'campaign',
  ENDLESS: 'endless',
  PRACTICE: 'practice',
  BOSS_RUSH: 'boss_rush'
};

export const LANGUAGE_DIRECTIONS = {
  MIXED: 'mixed',
  VI_TO_EN: 'vi-en',
  EN_TO_VI: 'en-vi',
  MISSING: 'missing'
};

export const ASTEROID_TYPES = {
  NORMAL: {
    key: 'normal',
    label: 'Normal',
    hp: 1,
    speedMultiplier: 1.0,
    scoreBonus: 0,
    scale: 1.0,
    texture: 'asteroid_normal',
    accentColor: '#38bdf8',
    badge: null
  },
  ARMORED: {
    key: 'armored',
    label: 'Armored',
    hp: 2,
    speedMultiplier: 0.78,
    scoreBonus: 15,
    scale: 1.15,
    texture: 'asteroid_armored',
    accentColor: '#a855f7',
    badge: 'ARMOR'
  },
  GOLDEN: {
    key: 'golden',
    label: 'Golden',
    hp: 1,
    speedMultiplier: 1.12,
    scoreBonus: 35,
    scale: 1.02,
    texture: 'asteroid_golden',
    accentColor: '#fbbf24',
    badge: 'GOLD +35'
  },
  FAST: {
    key: 'fast',
    label: 'Fast',
    hp: 1,
    speedMultiplier: 1.55,
    scoreBonus: 15,
    scale: 0.88,
    texture: 'asteroid_fast',
    accentColor: '#fb7185',
    badge: 'FAST'
  },
  BOSS: {
    key: 'boss',
    label: 'Boss',
    hp: 4,
    speedMultiplier: 0.34,
    scoreBonus: 120,
    scale: 1.75,
    texture: 'asteroid_boss',
    accentColor: '#f97316',
    badge: 'BOSS'
  }
};

export const POWERUP_TYPES = {
  SHIELD: {
    key: 'shield',
    name: 'Shield',
    shortLabel: 'SHIELD',
    description: 'Absorbs one collision or breach',
    color: '#22d3ee',
    icon: '🛡️',
    texture: 'powerup_shield',
    autoActivate: true
  },
  SLOW_MOTION: {
    key: 'slow_motion',
    name: 'Slow Motion',
    shortLabel: 'SLOW-MO',
    description: 'Slows all asteroids for 7s',
    color: '#818cf8',
    icon: '⏱️',
    texture: 'powerup_slow',
    durationMs: 7000,
    speedFactor: 0.38,
    autoActivate: true
  },
  RADAR_HINT: {
    key: 'radar_hint',
    name: 'Radar Hint',
    shortLabel: 'HINT',
    description: 'Reveals letters or clue on target',
    color: '#34d399',
    icon: '📡',
    texture: 'powerup_hint',
    autoActivate: false
  },
  SPACE_BOMB: {
    key: 'space_bomb',
    name: 'Space Bomb',
    shortLabel: 'BOMB',
    description: 'Destroys nearby normal asteroids',
    color: '#fb923c',
    icon: '💥',
    texture: 'powerup_bomb',
    autoActivate: false
  },
  DOUBLE_SCORE: {
    key: 'double_score',
    name: 'Double Score',
    shortLabel: '2X PTS',
    description: 'Doubles score earned for 10s',
    color: '#facc15',
    icon: '⚡',
    texture: 'powerup_double',
    durationMs: 10000,
    autoActivate: true
  }
};

export const SCORE_BY_DIFFICULTY_SCORE = {
  1: 10, // Easy (A1)
  2: 20, // Medium (A2 / B1)
  3: 30  // Hard (B2)
};

export const COMBO_THRESHOLDS = [
  { streak: 10, multiplier: 5 },
  { streak: 5, multiplier: 3 },
  { streak: 3, multiplier: 2 },
  { streak: 0, multiplier: 1 }
];

export const DIFFICULTY_PRESETS = {
  easy: {
    label: 'Easy (A1-A2)',
    speedFactor: 0.82,
    spawnIntervalFactor: 1.18,
    baseLives: 5,
    allowedDifficulties: ['A1', 'A2']
  },
  normal: {
    label: 'Normal (A1-B1)',
    speedFactor: 1.0,
    spawnIntervalFactor: 1.0,
    baseLives: 3,
    allowedDifficulties: ['A1', 'A2', 'B1']
  },
  hard: {
    label: 'Hard (A2-B2)',
    speedFactor: 1.18,
    spawnIntervalFactor: 0.88,
    baseLives: 3,
    allowedDifficulties: ['A2', 'B1', 'B2']
  }
};

export const CAMPAIGN_LEVELS = [
  {
    id: 1,
    name: 'Sector 1: Orbit Cadets',
    description: 'Warm up with slow A1 vocabulary asteroids.',
    targetScore: 100,
    targetDestroys: 8,
    startWave: 1,
    difficulties: ['A1'],
    topics: ['Animals', 'Food', 'Daily Life'],
    hasBoss: false,
    speedScale: 0.85,
    maxConcurrent: 2
  },
  {
    id: 2,
    name: 'Sector 2: Nebula Drift',
    description: 'Faster asteroids & broader everyday words.',
    targetScore: 220,
    targetDestroys: 12,
    startWave: 2,
    difficulties: ['A1', 'A2'],
    topics: ['Travel', 'Nature', 'Food', 'Daily Life'],
    hasBoss: false,
    speedScale: 0.95,
    maxConcurrent: 3
  },
  {
    id: 3,
    name: 'Sector 3: Meteor Swarm',
    description: 'More simultaneous threats & Fast asteroids appear.',
    targetScore: 360,
    targetDestroys: 15,
    startWave: 3,
    difficulties: ['A1', 'A2'],
    topics: ['ALL'],
    hasBoss: false,
    speedScale: 1.02,
    maxConcurrent: 4
  },
  {
    id: 4,
    name: 'Sector 4: Iron Belt',
    description: 'Medium B1 vocabulary & Armored asteroids arrive.',
    targetScore: 520,
    targetDestroys: 16,
    startWave: 4,
    difficulties: ['A2', 'B1'],
    topics: ['Technology', 'Education', 'Health', 'Travel'],
    hasBoss: false,
    speedScale: 1.06,
    maxConcurrent: 4
  },
  {
    id: 5,
    name: 'Sector 5: Golden Dreadnought',
    description: 'Golden asteroids and your first Boss Asteroid!',
    targetScore: 700,
    targetDestroys: 14,
    startWave: 5,
    difficulties: ['A2', 'B1', 'B2'],
    topics: ['ALL'],
    hasBoss: true,
    bossHp: 4,
    speedScale: 1.1,
    maxConcurrent: 4
  },
  {
    id: 6,
    name: 'Sector 6: Singularity Core',
    description: 'Advanced B1–B2 challenge culminating in an Overlord Boss.',
    targetScore: 950,
    targetDestroys: 18,
    startWave: 6,
    difficulties: ['B1', 'B2'],
    topics: ['ALL'],
    hasBoss: true,
    bossHp: 6,
    speedScale: 1.15,
    maxConcurrent: 5
  }
];

export const DEFAULT_SETTINGS = {
  sfxEnabled: true,
  musicEnabled: true,
  difficulty: 'normal',
  languageDirection: LANGUAGE_DIRECTIONS.MIXED,
  reducedAnimations: false,
  autoCleanEnglishTelex: true
};

export const GAME_CONSTANTS = {
  DEFENSE_LINE_OFFSET_BOTTOM: 126,
  SHIP_OFFSET_BOTTOM: 78,
  BASE_ASTEROID_SPEED: 34, // pixels per second at wave 1
  MAX_ASTEROID_SPEED: 92,
  POWERUP_DROP_CHANCE: 0.32,
  MISSILE_SPEED: 760,
  INITIAL_HINTS: 2,
  INITIAL_BOMBS: 1
};
