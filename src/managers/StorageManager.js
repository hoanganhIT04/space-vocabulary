import { DEFAULT_SETTINGS, GAME_MODES } from '../config/gameConfig.js';

const STORAGE_KEY = 'space_vocabulary_save_v1';

function createDefaultState() {
  return {
    settings: { ...DEFAULT_SETTINGS },
    highScores: {
      [GAME_MODES.CAMPAIGN]: 0,
      [GAME_MODES.ENDLESS]: 0,
      [GAME_MODES.BOSS_RUSH]: 0
    },
    bestWave: 1,
    bestBossRush: 0,
    unlockedCampaignLevel: 1,
    completedLevels: {},
    missedWords: {},
    masteredWords: {},
    encounteredWords: {},
    totalStats: {
      gamesPlayed: 0,
      totalCorrect: 0,
      totalIncorrect: 0,
      totalDestroyed: 0
    }
  };
}

export class StorageManager {
  constructor() {
    this.state = this.load();
  }

  load() {
    const fallback = createDefaultState();
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        ...fallback,
        ...parsed,
        settings: { ...fallback.settings, ...(parsed.settings || {}) },
        highScores: { ...fallback.highScores, ...(parsed.highScores || {}) },
        completedLevels: { ...(parsed.completedLevels || {}) },
        missedWords: { ...(parsed.missedWords || {}) },
        masteredWords: { ...(parsed.masteredWords || {}) },
        encounteredWords: { ...(parsed.encounteredWords || {}) },
        totalStats: { ...fallback.totalStats, ...(parsed.totalStats || {}) }
      };
    } catch {
      return fallback;
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota or private browsing errors gracefully
    }
  }

  getSettings() {
    return { ...this.state.settings };
  }

  updateSettings(partial) {
    this.state.settings = { ...this.state.settings, ...partial };
    this.save();
    return this.getSettings();
  }

  getHighScore(mode) {
    return this.state.highScores[mode] || 0;
  }

  getAllStats() {
    return {
      highScores: { ...this.state.highScores },
      bestWave: this.state.bestWave,
      bestBossRush: this.state.bestBossRush,
      unlockedCampaignLevel: this.state.unlockedCampaignLevel,
      completedLevels: { ...this.state.completedLevels },
      missedCount: Object.keys(this.state.missedWords).length,
      masteredCount: Object.keys(this.state.masteredWords).length,
      totalStats: { ...this.state.totalStats }
    };
  }

  recordGameEnd({ mode, score, wave, bossesDefeated, correct, incorrect, destroyed }) {
    this.state.totalStats.gamesPlayed += 1;
    this.state.totalStats.totalCorrect += correct;
    this.state.totalStats.totalIncorrect += incorrect;
    this.state.totalStats.totalDestroyed += destroyed;

    let isNewHighScore = false;
    if (mode !== GAME_MODES.PRACTICE) {
      const prev = this.state.highScores[mode] || 0;
      if (score > prev) {
        this.state.highScores[mode] = score;
        isNewHighScore = true;
      }
    }
    if (wave > this.state.bestWave) {
      this.state.bestWave = wave;
    }
    if (mode === GAME_MODES.BOSS_RUSH && bossesDefeated > this.state.bestBossRush) {
      this.state.bestBossRush = bossesDefeated;
    }
    this.save();
    return { isNewHighScore };
  }

  completeCampaignLevel(levelId, score, totalLevels) {
    const existing = this.state.completedLevels[levelId];
    this.state.completedLevels[levelId] = {
      bestScore: Math.max(score, existing?.bestScore || 0),
      completedAt: Date.now()
    };
    if (levelId + 1 <= totalLevels && levelId + 1 > this.state.unlockedCampaignLevel) {
      this.state.unlockedCampaignLevel = levelId + 1;
    }
    this.save();
  }

  recordWordAttempt(wordId, isCorrect) {
    if (!wordId) return;
    this.state.encounteredWords[wordId] = (this.state.encounteredWords[wordId] || 0) + 1;
    if (isCorrect) {
      this.state.masteredWords[wordId] = (this.state.masteredWords[wordId] || 0) + 1;
      if (this.state.missedWords[wordId]) {
        this.state.missedWords[wordId].correctSinceMiss =
          (this.state.missedWords[wordId].correctSinceMiss || 0) + 1;
        // Remove from missed priority list after answering correctly 2 times
        if (this.state.missedWords[wordId].correctSinceMiss >= 2) {
          delete this.state.missedWords[wordId];
        }
      }
    } else {
      const entry = this.state.missedWords[wordId] || { misses: 0, correctSinceMiss: 0 };
      entry.misses += 1;
      entry.correctSinceMiss = 0;
      entry.lastMissedAt = Date.now();
      this.state.missedWords[wordId] = entry;
    }
    this.save();
  }

  getMissedWordsMap() {
    return { ...this.state.missedWords };
  }

  getMasteredWordsMap() {
    return { ...this.state.masteredWords };
  }

  getEncounteredWordsMap() {
    return { ...this.state.encounteredWords };
  }

  getMissedWordIds() {
    return Object.entries(this.state.missedWords)
      .sort((a, b) => (b[1].misses - a[1].misses) || (b[1].lastMissedAt - a[1].lastMissedAt))
      .map(([id]) => id);
  }

  resetProgress() {
    const preservedSettings = { ...this.state.settings };
    this.state = createDefaultState();
    this.state.settings = preservedSettings;
    this.save();
  }
}
