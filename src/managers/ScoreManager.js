import { COMBO_THRESHOLDS, SCORE_BY_DIFFICULTY_SCORE } from '../config/gameConfig.js';

export class ScoreManager {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.asteroidsDestroyed = 0;
    this.correctAnswers = 0;
    this.incorrectAnswers = 0;
    this.missedAnswers = 0;
    this.bossesDefeated = 0;
    this.sessionMissedWords = new Map();
  }

  getComboMultiplier(combo = this.combo) {
    for (const rule of COMBO_THRESHOLDS) {
      if (combo >= rule.streak) return rule.multiplier;
    }
    return 1;
  }

  getBasePoints(word) {
    const level = word?.difficultyScore || 1;
    return SCORE_BY_DIFFICULTY_SCORE[level] || 10;
  }

  recordCorrect({ word, bonusPoints = 0, doubleScoreActive = false, destroyed = false }) {
    this.correctAnswers += 1;
    this.combo += 1;
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    if (destroyed) {
      this.asteroidsDestroyed += 1;
    }

    const basePoints = this.getBasePoints(word);
    const multiplier = this.getComboMultiplier(this.combo);
    const doubleFactor = doubleScoreActive ? 2 : 1;
    const points = (basePoints + bonusPoints) * multiplier * doubleFactor;

    this.score += points;

    return {
      points,
      basePoints,
      bonusPoints,
      combo: this.combo,
      multiplier,
      doubleFactor,
      totalScore: this.score
    };
  }

  recordBombDestroy(word, doubleScoreActive = false) {
    this.asteroidsDestroyed += 1;
    const basePoints = Math.round(this.getBasePoints(word) * 0.5);
    const points = basePoints * (doubleScoreActive ? 2 : 1);
    this.score += points;
    return points;
  }

  recordBossDefeated() {
    this.bossesDefeated += 1;
  }

  recordIncorrect(word, mode = '') {
    this.incorrectAnswers += 1;
    this.combo = 0;
    if (word && word.id) {
      const existing = this.sessionMissedWords.get(word.id) || {
        word,
        misses: 0,
        lastMode: mode
      };
      existing.misses += 1;
      existing.lastMode = mode;
      this.sessionMissedWords.set(word.id, existing);
    }
  }

  recordMissedByBreach(word, mode = '') {
    this.missedAnswers += 1;
    this.combo = 0;
    if (word && word.id) {
      const existing = this.sessionMissedWords.get(word.id) || {
        word,
        misses: 0,
        lastMode: mode
      };
      existing.misses += 1;
      existing.lastMode = mode;
      this.sessionMissedWords.set(word.id, existing);
    }
  }

  getAccuracy() {
    const total = this.correctAnswers + this.incorrectAnswers + this.missedAnswers;
    if (total === 0) return 0;
    return Math.round((this.correctAnswers / total) * 100);
  }

  getSummary() {
    return {
      score: this.score,
      combo: this.combo,
      multiplier: this.getComboMultiplier(),
      maxCombo: this.maxCombo,
      asteroidsDestroyed: this.asteroidsDestroyed,
      correctAnswers: this.correctAnswers,
      incorrectAnswers: this.incorrectAnswers,
      missedAnswers: this.missedAnswers,
      bossesDefeated: this.bossesDefeated,
      accuracy: this.getAccuracy(),
      missedWords: Array.from(this.sessionMissedWords.values())
    };
  }
}
