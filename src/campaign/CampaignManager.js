import { CampaignProgressManager } from './CampaignProgressManager.js';
import { LevelManager } from './LevelManager.js';
import { StoryManager } from './StoryManager.js';

const ALL_SCENE_KEYS = [
  'MenuScene',
  'GameplayScene',
  'GameOverScene',
  'CampaignMapScene',
  'WordHackerScene',
  'WordConnectionScene',
  'AlienExplorerScene',
  'SpaceRadioScene',
  'SpaceDialogueScene',
  'VocabularyBossScene'
];

export class CampaignManager {
  constructor({ game, storage, vocab, audio, eventBus }) {
    this.game = game;
    this.storage = storage;
    this.vocab = vocab;
    this.audio = audio;
    this.events = eventBus;

    this.progress = new CampaignProgressManager();
    this.levels = new LevelManager(vocab);
    this.story = new StoryManager();

    this.activeLevelId = null;
  }

  getMapViewModel() {
    const levels = this.levels.getAllLevels().map((lv) => {
      const record = this.progress.getLevelRecord(lv.id);
      return {
        ...lv,
        state: this.progress.getLevelState(lv.id),
        stars: record?.stars || 0,
        bestScore: record?.bestScore || 0,
        bestAccuracy: record?.bestAccuracy || 0,
        bestTimeSec: record?.bestTimeSec || null
      };
    });

    return {
      title: this.story.getCampaignTitle(),
      premise: this.story.getCampaignPremise(),
      summary: this.progress.getSummary(),
      levels
    };
  }

  canAccessLevel(levelId) {
    return this.progress.isLevelUnlocked(levelId);
  }

  openCampaignMap() {
    this._stopAllScenes();
    this.game.scene.start('CampaignMapScene', { mode: 'map' });
    this.events.emit('campaign:openMap', this.getMapViewModel());
  }

  openLevelIntro(levelId) {
    if (!this.canAccessLevel(levelId)) {
      this.audio.playIncorrect();
      this.events.emit('campaign:lockedNotice', {
        levelId,
        requiredLevelId: Math.max(1, levelId - 1)
      });
      return false;
    }

    const level = this.levels.getLevelById(levelId);
    if (!level) return false;

    this.activeLevelId = levelId;
    this._stopAllScenes();
    this.game.scene.start('CampaignMapScene', { mode: 'intro', accentHex: level.accentHex, bgHex: level.bgHex });
    this.events.emit('campaign:openIntro', {
      level,
      record: this.progress.getLevelRecord(levelId)
    });
    return true;
  }

  launchLevel(levelId) {
    if (!this.canAccessLevel(levelId)) return false;
    const level = this.levels.getLevelById(levelId);
    if (!level) return false;

    this.activeLevelId = levelId;
    this._stopAllScenes();
    this.game.scene.start(level.sceneKey, { level });
    this.events.emit('campaign:launchLevel', { level });
    return true;
  }

  finishLevel(result) {
    const { level, victory, score, accuracy, timeSec, optionalMet, correctCount, incorrectCount, learnedWords, missedWords } =
      result;

    if (!victory) {
      this.audio.playGameOver();
      this._stopAllScenes();
      this.game.scene.start('CampaignMapScene', { mode: 'result', bgHex: level.bgHex, victory: false });
      this.events.emit('campaign:showResult', {
        level,
        victory: false,
        score,
        accuracy,
        timeSec,
        correctCount,
        incorrectCount,
        learnedWords: learnedWords || [],
        missedWords: missedWords || [],
        rewards: null,
        nextLevel: null,
        postStory: 'Mission failed — regroup and try again!',
        endingSlides: null
      });
      return;
    }

    this.audio.playVictory();
    const rewards = this.progress.recordLevelComplete({
      levelId: level.id,
      score,
      accuracy,
      timeSec,
      optionalMet: Boolean(optionalMet)
    });

    const nextLevel = this.levels.getNextLevel(level.id);
    const isEnding = Boolean(rewards?.isCampaignEnding);

    this._stopAllScenes();
    this.game.scene.start('CampaignMapScene', {
      mode: isEnding ? 'ending' : 'result',
      bgHex: level.bgHex,
      accentHex: level.accentHex,
      victory: true
    });

    this.events.emit('campaign:showResult', {
      level,
      victory: true,
      score,
      accuracy,
      timeSec,
      optionalMet: Boolean(optionalMet),
      correctCount,
      incorrectCount,
      learnedWords: learnedWords || [],
      missedWords: missedWords || [],
      rewards,
      nextLevel,
      postStory: this.story.getLevelPostStory(level.id),
      endingSlides: isEnding ? this.story.getEndingSlides() : null
    });
  }

  exitToMainMenu() {
    this._stopAllScenes();
    this.game.scene.start('MenuScene');
  }

  _stopAllScenes() {
    ALL_SCENE_KEYS.forEach((key) => {
      if (this.game.scene.isActive(key) || this.game.scene.isPaused(key)) {
        this.game.scene.stop(key);
      }
    });
  }
}
