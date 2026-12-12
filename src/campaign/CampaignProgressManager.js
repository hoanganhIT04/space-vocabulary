import { CAMPAIGN_LEVELS } from './campaignData.js';

const CAMPAIGN_STORAGE_KEY = 'space_vocabulary_campaign6_v1';

function createDefaultState() {
  return {
    unlockedLevel: 1,
    completedLevels: {}, // { [id]: { stars, bestScore, bestAccuracy, bestTimeSec, completedAt } }
    xp: 0,
    coins: 0,
    seenEnding: false
  };
}

export class CampaignProgressManager {
  constructor() {
    this.state = this.load();
  }

  load() {
    const fallback = createDefaultState();
    try {
      const raw = window.localStorage.getItem(CAMPAIGN_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        ...fallback,
        ...parsed,
        unlockedLevel: Math.max(1, Math.min(CAMPAIGN_LEVELS.length, parsed.unlockedLevel || 1)),
        completedLevels: { ...(parsed.completedLevels || {}) }
      };
    } catch {
      return fallback;
    }
  }

  save() {
    try {
      window.localStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  isLevelUnlocked(levelId) {
    return levelId >= 1 && levelId <= this.state.unlockedLevel;
  }

  getLevelRecord(levelId) {
    return this.state.completedLevels[levelId] || null;
  }

  getLevelState(levelId) {
    if (this.state.completedLevels[levelId]) return 'completed';
    if (this.isLevelUnlocked(levelId)) return 'available';
    return 'locked';
  }

  /**
   * Awards 1 to 3 stars based on accuracy, completion time, and optional objective.
   */
  calculateStars({ accuracy, timeSec, targetTimeSec, optionalMet }) {
    let stars = 1; // 1 star for completing the level
    if (accuracy >= 70 && timeSec <= targetTimeSec * 1.35) {
      stars = 2;
    }
    if (accuracy >= 85 && (optionalMet || timeSec <= targetTimeSec)) {
      stars = 3;
    }
    return stars;
  }

  recordLevelComplete({ levelId, score, accuracy, timeSec, optionalMet }) {
    const level = CAMPAIGN_LEVELS.find((l) => l.id === levelId);
    if (!level) return null;

    const stars = this.calculateStars({
      accuracy,
      timeSec,
      targetTimeSec: level.targetTimeSec || 150,
      optionalMet
    });

    const prev = this.state.completedLevels[levelId];
    const isFirstClear = !prev;
    const starGain = Math.max(0, stars - (prev?.stars || 0));

    const xpGained = isFirstClear
      ? level.rewardXp + stars * 25
      : Math.round(level.rewardXp * 0.3) + starGain * 30;
    const coinsGained = isFirstClear
      ? level.rewardCoins + stars * 15
      : Math.round(level.rewardCoins * 0.25) + starGain * 20;

    this.state.xp += xpGained;
    this.state.coins += coinsGained;

    this.state.completedLevels[levelId] = {
      stars: Math.max(stars, prev?.stars || 0),
      bestScore: Math.max(score, prev?.bestScore || 0),
      bestAccuracy: Math.max(accuracy, prev?.bestAccuracy || 0),
      bestTimeSec: prev?.bestTimeSec ? Math.min(timeSec, prev.bestTimeSec) : timeSec,
      completedAt: Date.now()
    };

    // Strict sequential unlocking: Level N -> unlocks Level N + 1
    let newlyUnlockedLevel = null;
    if (levelId + 1 <= CAMPAIGN_LEVELS.length && levelId + 1 > this.state.unlockedLevel) {
      this.state.unlockedLevel = levelId + 1;
      newlyUnlockedLevel = levelId + 1;
    }

    if (level.isFinalBoss) {
      this.state.seenEnding = true;
    }

    this.save();

    return {
      stars,
      xpGained,
      coinsGained,
      isFirstClear,
      newlyUnlockedLevel,
      isCampaignEnding: Boolean(level.isFinalBoss)
    };
  }

  getTotalStars() {
    return Object.values(this.state.completedLevels).reduce((sum, r) => sum + (r.stars || 0), 0);
  }

  getCompletedCount() {
    return Object.keys(this.state.completedLevels).length;
  }

  getSummary() {
    return {
      unlockedLevel: this.state.unlockedLevel,
      completedCount: this.getCompletedCount(),
      totalLevels: CAMPAIGN_LEVELS.length,
      totalStars: this.getTotalStars(),
      maxStars: CAMPAIGN_LEVELS.length * 3,
      xp: this.state.xp,
      coins: this.state.coins,
      seenEnding: this.state.seenEnding
    };
  }

  reset() {
    this.state = createDefaultState();
    this.save();
  }
}
