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
    correctWords: {},
    wordProgress: {},
    encounteredWords: {},
    miniGameRecords: {},
    totalStats: {
      gamesPlayed: 0,
      totalCorrect: 0,
      totalIncorrect: 0,
      totalMissed: 0,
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
        // Older saves counted every correct answer as mastery without review dates.
        // Keep those answer totals, but require dated reviews before claiming mastery.
        correctWords: { ...(parsed.masteredWords || {}), ...(parsed.correctWords || {}) },
        masteredWords: parsed.wordProgress ? { ...(parsed.masteredWords || {}) } : {},
        wordProgress: { ...(parsed.wordProgress || {}) },
        encounteredWords: { ...(parsed.encounteredWords || {}) },
        miniGameRecords: { ...(parsed.miniGameRecords || {}) },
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

  getMiniGameRecord(gameId) {
    const record = this.state.miniGameRecords[gameId];
    return record ? { ...record } : null;
  }

  recordMiniGameEnd({ gameId, score, accuracy, timeSec, correctCount, incorrectCount }) {
    const previous = this.state.miniGameRecords[gameId];
    const record = {
      plays: (previous?.plays || 0) + 1,
      bestScore: Math.max(score, previous?.bestScore || 0),
      bestAccuracy: Math.max(accuracy, previous?.bestAccuracy || 0),
      bestTimeSec: previous ? Math.min(timeSec, previous.bestTimeSec) : timeSec,
      lastPlayedAt: Date.now()
    };
    this.state.miniGameRecords[gameId] = record;
    this.state.totalStats.gamesPlayed += 1;
    this.state.totalStats.totalCorrect += correctCount;
    this.state.totalStats.totalIncorrect += incorrectCount;
    this.save();
    return { ...record };
  }

  getAllStats() {
    return {
      highScores: { ...this.state.highScores },
      bestWave: this.state.bestWave,
      bestBossRush: this.state.bestBossRush,
      unlockedCampaignLevel: this.state.unlockedCampaignLevel,
      completedLevels: { ...this.state.completedLevels },
      missedCount: Object.keys(this.state.missedWords).length,
      masteredCount: Object.keys(this.getMasteredWordsMap()).length,
      encounteredCount: Object.keys(this.state.encounteredWords).length,
      learningCount: Object.keys(this.state.encounteredWords)
        .filter((id) => this.getWordLearningStatus(id) === 'learning').length,
      totalStats: { ...this.state.totalStats }
    };
  }

  recordGameEnd({ mode, score, wave, bossesDefeated, correct, incorrect, missed = 0, destroyed }) {
    this.state.totalStats.gamesPlayed += 1;
    this.state.totalStats.totalCorrect += correct;
    this.state.totalStats.totalIncorrect += incorrect;
    this.state.totalStats.totalMissed += missed;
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
    const progress = this.state.wordProgress[wordId] || { correctStreak: 0, correctDays: [] };
    const now = new Date();
    const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-');
    progress.lastAttemptAt = now.getTime();
    if (isCorrect) {
      this.state.correctWords[wordId] = (this.state.correctWords[wordId] || 0) + 1;
      progress.correctStreak += 1;
      if (!progress.correctDays.includes(today)) {
        progress.correctDays = [...progress.correctDays, today].slice(-3);
      }
      if (this.state.missedWords[wordId]) {
        this.state.missedWords[wordId].correctSinceMiss =
          (this.state.missedWords[wordId].correctSinceMiss || 0) + 1;
        // Remove from missed priority list after answering correctly 2 times
        if (this.state.missedWords[wordId].correctSinceMiss >= 2) {
          delete this.state.missedWords[wordId];
        }
      }
      if (progress.correctStreak >= 3 && progress.correctDays.length >= 3 && !this.state.missedWords[wordId]) {
        this.state.masteredWords[wordId] = this.state.correctWords[wordId];
      }
    } else {
      progress.correctStreak = 0;
      progress.correctDays = [];
      delete this.state.masteredWords[wordId];
      const entry = this.state.missedWords[wordId] || { misses: 0, correctSinceMiss: 0 };
      entry.misses += 1;
      entry.correctSinceMiss = 0;
      entry.lastMissedAt = Date.now();
      this.state.missedWords[wordId] = entry;
    }
    this.state.wordProgress[wordId] = progress;
    this.save();
  }

  getMissedWordsMap() {
    return { ...this.state.missedWords };
  }

  getMasteredWordsMap() {
    return Object.fromEntries(Object.entries(this.state.masteredWords)
      .filter(([id]) => !this.state.missedWords[id]));
  }

  getCorrectWordsMap() {
    return { ...this.state.correctWords };
  }

  getWordLearningStatus(wordId) {
    if (this.state.missedWords[wordId]) return 'review';
    if (this.state.masteredWords[wordId]) return 'mastered';
    if (this.state.encounteredWords[wordId] || this.state.correctWords[wordId]) return 'learning';
    return 'new';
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
