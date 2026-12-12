import Phaser from 'phaser';
import {
  CAMPAIGN_LEVELS,
  DIFFICULTY_PRESETS,
  GAME_CONSTANTS,
  GAME_MODES
} from '../config/gameConfig.js';
import { AsteroidManager } from '../managers/AsteroidManager.js';
import { MissileManager } from '../managers/MissileManager.js';
import { PowerUpManager } from '../managers/PowerUpManager.js';
import { ScoreManager } from '../managers/ScoreManager.js';
import { TextureGenerator } from '../managers/TextureGenerator.js';

export class GameplayScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameplayScene' });
  }

  init(config = {}) {
    this.sessionConfig = {
      mode: config.mode || GAME_MODES.ENDLESS,
      campaignLevelId: config.campaignLevelId || 1,
      practiceTopic: config.practiceTopic || 'ALL',
      practiceDifficulty: config.practiceDifficulty || 'ALL',
      practiceDirection: config.practiceDirection || null,
      practiceMissedOnly: Boolean(config.practiceMissedOnly),
      onlyWordIds: config.onlyWordIds || null
    };
  }

  create() {
    TextureGenerator.generateAll(this);
    this.storage = this.registry.get('storage');
    this.vocab = this.registry.get('vocab');
    this.audio = this.registry.get('audio');
    this.eventBus = this.registry.get('events');

    this.settings = this.storage.getSettings();
    this.preset = DIFFICULTY_PRESETS[this.settings.difficulty] || DIFFICULTY_PRESETS.normal;
    this.campaignLevel =
      this.sessionConfig.mode === GAME_MODES.CAMPAIGN
        ? CAMPAIGN_LEVELS.find((l) => l.id === this.sessionConfig.campaignLevelId) || CAMPAIGN_LEVELS[0]
        : null;

    // Core gameplay managers
    this.scoreManager = new ScoreManager();
    this.asteroidManager = new AsteroidManager(this, this.vocab);
    this.missileManager = new MissileManager(this);
    this.powerUpManager = new PowerUpManager(this, this.audio);

    // State
    this.isPaused = false;
    this.isEnded = false;
    this.wave = this.campaignLevel ? this.campaignLevel.startWave : 1;
    this.waveKills = 0;
    this.waveTargetKills = this._getKillsForWave(this.wave);
    this.bossActive = false;
    this.campaignBossSpawned = false;
    this.spawnCooldownMs = 600;
    this.thrusterTimer = 0;

    this.isPractice = this.sessionConfig.mode === GAME_MODES.PRACTICE;
    this.maxLives = this.isPractice ? Infinity : this.preset.baseLives;
    this.lives = this.maxLives;

    // Visual layers
    this._createBackdrop();
    this._createDefenseLine();
    this._createSpaceship();
    this._createSlowMoOverlay();

    // Manager callbacks
    this.asteroidManager.onSelectChange = (asteroid) => {
      this._emitTargetUpdate(asteroid);
    };
    this.asteroidManager.onUserClickSelect = () => {
      this.audio.playClick();
      this.eventBus.emit('ui:focusInput');
    };
    this.powerUpManager.onStateChange = (state) => {
      if (this.shieldRing) {
        this.shieldRing.setVisible(state.shieldActive);
      }
      this.eventBus.emit('hud:powerups', state);
    };
    this.powerUpManager.onToast = (msg, type) => {
      this.eventBus.emit('hud:toast', { message: msg, type });
    };

    // Resize & cleanup listeners
    this.scale.on('resize', this._handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this._handleResize, this);
      this.asteroidManager?.reset();
      this.missileManager?.reset();
      this.powerUpManager?.reset();
    });

    // Emit initial HUD state
    this._emitHudState();
    this.eventBus.emit('hud:powerups', this.powerUpManager.getState());

    // Initial wave announcement & immediate spawn so action starts right away
    this._announceBanner(this._getStartBannerTitle(), this._getStartBannerSubtitle());
    if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) {
      this.time.delayedCall(550, () => {
        if (!this.isEnded) this._spawnBoss();
      });
    } else {
      this.time.delayedCall(350, () => {
        if (!this.isEnded) this._spawnNextAsteroid();
      });
    }
  }

  _getStartBannerTitle() {
    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN) {
      return this.campaignLevel.name;
    }
    if (this.sessionConfig.mode === GAME_MODES.PRACTICE) {
      return this.sessionConfig.practiceMissedOnly || this.sessionConfig.onlyWordIds
        ? 'REVIEW PRACTICE'
        : 'PRACTICE MODE';
    }
    if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) {
      return 'BOSS RUSH — BOSS #1';
    }
    return `WAVE ${this.wave}`;
  }

  _getStartBannerSubtitle() {
    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN) {
      return `Objective: Destroy ${this.campaignLevel.targetDestroys} asteroids${this.campaignLevel.hasBoss ? ' + Sector Boss' : ''}`;
    }
    if (this.sessionConfig.mode === GAME_MODES.PRACTICE) {
      return 'No lives lost • Focus on mastering vocabulary';
    }
    if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) {
      return 'Defeat successive Boss Asteroids!';
    }
    return 'Type the translation & press Enter to launch missiles!';
  }

  _getDefenseLineY() {
    const h = this.scale.height;
    const isCompact = h < 660;
    return h - (isCompact ? 116 : GAME_CONSTANTS.DEFENSE_LINE_OFFSET_BOTTOM);
  }

  _getShipY() {
    const h = this.scale.height;
    const isCompact = h < 660;
    return h - (isCompact ? 70 : GAME_CONSTANTS.SHIP_OFFSET_BOTTOM);
  }

  _createBackdrop() {
    const { width, height } = this.scale;
    this.nebula = this.add.graphics().setDepth(0);
    this._drawNebula(width, height);

    this.stars = [];
    for (let i = 0; i < 90; i++) {
      const layer = i % 3;
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star_dot'
      );
      star.setDepth(1);
      star.setScale(layer === 0 ? 0.4 : layer === 1 ? 0.72 : 1.05);
      star.setAlpha(layer === 0 ? 0.32 : layer === 1 ? 0.58 : 0.9);
      if (i % 6 === 0) star.setTint(0x38bdf8);
      else if (i % 9 === 0) star.setTint(0xa855f7);

      this.stars.push({
        sprite: star,
        speed: layer === 0 ? 15 : layer === 1 ? 34 : 58
      });
    }
  }

  _drawNebula(width, height) {
    this.nebula.clear();
    this.nebula.fillStyle(0x1e1042, 0.38);
    this.nebula.fillCircle(width * 0.22, height * 0.3, Math.min(width, height) * 0.34);
    this.nebula.fillStyle(0x0c4a6e, 0.24);
    this.nebula.fillCircle(width * 0.78, height * 0.55, Math.min(width, height) * 0.3);
  }

  _createDefenseLine() {
    this.defenseLineGraphics = this.add.graphics().setDepth(10);
    this.defenseLabel = this.add
      .text(14, this._getDefenseLineY() - 16, 'DEFENSE LINE', {
        fontFamily: '"Space Grotesk", "Segoe UI", sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#22d3ee'
      })
      .setAlpha(0.75)
      .setDepth(11);
    this._drawDefenseLine();
  }

  _drawDefenseLine() {
    const w = this.scale.width;
    const y = this._getDefenseLineY();
    const g = this.defenseLineGraphics;
    g.clear();

    // Soft glowing hazard zone under line
    g.fillStyle(0xef4444, 0.05);
    g.fillRect(0, y, w, this.scale.height - y);

    // Outer glow bar
    g.lineStyle(6, 0x00f0ff, 0.16);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y);
    g.strokePath();

    // Crisp dashed cyan line
    g.lineStyle(2, 0x22d3ee, 0.85);
    for (let x = 0; x < w; x += 22) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(Math.min(x + 12, w), y);
      g.strokePath();
    }

    this.defenseLabel.setPosition(14, y - 16);
  }

  _createSpaceship() {
    const x = this.scale.width * 0.5;
    const y = this._getShipY();

    this.ship = this.add.image(x, y, 'spaceship');
    this.ship.setDepth(20);
    this.ship.setScale(this.scale.width < 520 ? 0.82 : 0.96);

    // Shield bubble graphics
    this.shieldRing = this.add.graphics().setDepth(21);
    this._redrawShieldRing();
    this.shieldRing.setVisible(false);
  }

  _redrawShieldRing() {
    this.shieldRing.clear();
    this.shieldRing.lineStyle(3, 0x22d3ee, 0.95);
    this.shieldRing.fillStyle(0x22d3ee, 0.14);
    this.shieldRing.fillCircle(0, 0, 48);
    this.shieldRing.strokeCircle(0, 0, 48);
    this.shieldRing.setPosition(this.ship.x, this.ship.y);
  }

  _createSlowMoOverlay() {
    this.slowOverlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x312e81, 0.18)
      .setOrigin(0, 0)
      .setDepth(8)
      .setVisible(false);
  }

  _handleResize(gameSize) {
    if (!this.scene || !this.scene.isActive()) return;
    const { width, height } = gameSize;
    this._drawNebula(width, height);
    this._drawDefenseLine();
    if (this.ship) {
      this.ship.y = this._getShipY();
      this.ship.x = Phaser.Math.Clamp(this.ship.x, 48, Math.max(52, width - 48));
      this.ship.setScale(width < 520 ? 0.82 : 0.96);
    }
    if (this.slowOverlay) {
      this.slowOverlay.setSize(width, height);
    }
    this.asteroidManager.reclampToBounds(width);
  }

  // ==================== PUBLIC CONTROLS CALLED BY UI ====================

  setPaused(paused) {
    if (this.isEnded) return;
    this.isPaused = Boolean(paused);
    this.eventBus.emit('game:pauseChanged', this.isPaused);
  }

  togglePause() {
    this.setPaused(!this.isPaused);
  }

  cycleTarget() {
    if (this.isPaused || this.isEnded) return;
    const next = this.asteroidManager.cycleTarget();
    if (next) {
      this.audio.playClick();
    }
  }

  activateRadarHint() {
    if (this.isPaused || this.isEnded) return false;
    const target = this.asteroidManager.getSelectedAsteroid();
    if (!target) {
      this.eventBus.emit('hud:feedback', {
        status: 'info',
        message: 'No active asteroid to scan!'
      });
      return false;
    }

    if (!this.isPractice && !this.powerUpManager.consumeHintCharge()) {
      this.eventBus.emit('hud:feedback', {
        status: 'error',
        message: 'No Radar Hint charges left — destroy asteroids to collect drops!'
      });
      return false;
    }

    const res = this.asteroidManager.applyHintToSelected();
    this.audio.playPowerUp();

    // Visual radar pulse around target asteroid
    const ring = this.add.circle(target.container.x, target.container.y, 18, 0x34d399, 0.25).setDepth(28);
    ring.setStrokeStyle(2, 0x34d399, 0.95);
    this.tweens.add({
      targets: ring,
      scale: 3.4,
      alpha: 0,
      duration: 450,
      onComplete: () => ring.destroy()
    });

    this.eventBus.emit('hud:feedback', {
      status: 'hint',
      message: `📡 ${res.text}`
    });
    return true;
  }

  activateSpaceBomb() {
    if (this.isPaused || this.isEnded) return false;
    const active = this.asteroidManager.asteroids.filter((a) => !a.destroyed);
    if (active.length === 0) {
      this.eventBus.emit('hud:feedback', {
        status: 'info',
        message: 'No asteroids on screen to blast!'
      });
      return false;
    }

    if (!this.powerUpManager.consumeBombCharge()) {
      this.eventBus.emit('hud:feedback', {
        status: 'error',
        message: 'No Space Bomb charges available!'
      });
      return false;
    }

    this.audio.playBomb();
    this._triggerScreenShake(0.014, 280);

    // Expanding shockwave ring from ship
    const wave = this.add.circle(this.ship.x, this.ship.y, 24, 0xfb923c, 0.2).setDepth(29);
    wave.setStrokeStyle(5, 0xfb923c, 0.95);
    this.tweens.add({
      targets: wave,
      scale: Math.max(this.scale.width, this.scale.height) / 28,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => wave.destroy()
    });

    const doubleActive = this.powerUpManager.isDoubleScoreActive();
    let destroyedCount = 0;
    const revealedAnswers = [];

    // Copy list so mutations during destruction are safe
    const snapshot = [...this.asteroidManager.asteroids];
    for (const ast of snapshot) {
      if (ast.destroyed) continue;
      if (ast.type.key === 'boss') {
        // Bomb deals 1 damage to Boss
        const hitRes = this.asteroidManager.applyImpact(ast.id, { fromBomb: true });
        if (hitRes) {
          this._spawnExplosion(hitRes.x, hitRes.y, ast.type.accentColor, hitRes.destroyed);
          if (hitRes.destroyed) {
            this._handleBossDestroyed(ast.challenge.word);
          }
        }
      } else {
        // Destroys normal, fast, golden, and armored asteroids nearby
        const { x, y } = ast.container;
        const word = ast.challenge.word;
        if (ast.hasMissed) {
          revealedAnswers.push(`${ast.challenge.prompt} = ${ast.challenge.expectedDisplay}`);
        }
        this.asteroidManager.destroyAsteroid(ast);
        this._spawnExplosion(x, y, ast.type.accentColor, false);
        const pts = this.scoreManager.recordBombDestroy(word, doubleActive);
        this._spawnFloatingScore(x, y, `+${pts}`, '#fb923c');
        destroyedCount += 1;
        this.waveKills += 1;
      }
    }

    const revealMsg = revealedAnswers.length > 0 ? ` • Revealed: ${revealedAnswers[0]}` : '';
    this.eventBus.emit('hud:toast', {
      message: `💥 Space Bomb cleared ${destroyedCount} asteroid${destroyedCount === 1 ? '' : 's'}!${revealMsg}`,
      type: 'powerup'
    });

    this._checkWaveAndObjectives();
    this._emitHudState();
    this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
    return true;
  }

  submitAnswer(rawInput) {
    if (this.isPaused || this.isEnded) return { accepted: false };

    const trimmed = (rawInput || '').trim();
    if (!trimmed) return { accepted: false };

    const target = this.asteroidManager.getSelectedAsteroid();
    if (!target) {
      this.eventBus.emit('hud:feedback', {
        status: 'info',
        message: 'Waiting for incoming asteroids...'
      });
      return { accepted: false };
    }

    const isCorrect = this.vocab.validateAnswer(target.challenge, trimmed);

    if (isCorrect) {
      // Reserve hit immediately to prevent duplicate missiles on same asteroid
      const reservation = this.asteroidManager.reserveHit(target);
      if (!reservation) {
        return { accepted: false };
      }

      const { isLethal, solvedChallenge } = reservation;
      this.storage.recordWordAttempt(solvedChallenge.word.id, true);

      // Recoil ship & aim at target
      this.audio.playMissileLaunch();
      this.audio.playCorrect(this.scoreManager.combo + 1);
      this._playShipRecoil(target.container.x);

      const doubleScoreActive = this.powerUpManager.isDoubleScoreActive();

      // Launch homing missile to this exact asteroid ID
      this.missileManager.launch({
        fromX: this.ship.x,
        fromY: this.ship.y - 34,
        targetAsteroid: target,
        solvedChallenge,
        isLethal,
        onImpact: (missile, hitTarget, impactX, impactY) => {
          this._handleMissileImpact(missile, hitTarget, impactX, impactY, doubleScoreActive);
        }
      });

      this.eventBus.emit('hud:feedback', {
        status: 'correct',
        message: `Missile locked! "${solvedChallenge.word.en}" = ${solvedChallenge.word.vi}`
      });

      this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
      return { accepted: true, correct: true };
    }

    // INCORRECT ANSWER: do NOT destroy asteroid, do NOT reveal answer yet, reset combo, allow retry
    target.hasMissed = true;
    this.scoreManager.recordIncorrect(target.challenge.word, target.challenge.mode);
    this.storage.recordWordAttempt(target.challenge.word.id, false);
    this.audio.playIncorrect();

    // Subtle red wobble on asteroid card
    this.tweens.add({
      targets: target.container,
      x: target.container.x + 8,
      duration: 55,
      yoyo: true,
      repeat: 2
    });

    this.eventBus.emit('hud:feedback', {
      status: 'error',
      message: 'Incorrect! Try again — or click Radar Hint for a clue.'
    });
    this._emitHudState();
    return { accepted: true, correct: false };
  }

  _handleMissileImpact(missile, targetAsteroid, impactX, impactY, doubleScoreActive) {
    if (this.isEnded) return;
    const impact = this.asteroidManager.applyImpact(targetAsteroid.id);
    if (!impact) return;

    const word = missile.solvedChallenge.word;
    const isDestroyed = impact.destroyed;
    const bonusPoints = isDestroyed ? impact.type.scoreBonus : 0;

    const scoreResult = this.scoreManager.recordCorrect({
      word,
      bonusPoints,
      doubleScoreActive,
      destroyed: isDestroyed
    });

    if (isDestroyed) {
      const isBoss = impact.type.key === 'boss';
      this.audio.playExplosion(isBoss);
      this._spawnExplosion(impactX, impactY, impact.type.accentColor, isBoss);
      this._triggerScreenShake(isBoss ? 0.015 : 0.005, isBoss ? 300 : 120);

      const comboTag = scoreResult.multiplier > 1 ? ` x${scoreResult.multiplier}` : '';
      const doubleTag = scoreResult.doubleFactor > 1 ? ' (2X!)' : '';
      this._spawnFloatingScore(
        impactX,
        impactY - 12,
        `+${scoreResult.points}${comboTag}${doubleTag}`,
        impact.type.key === 'golden' ? '#facc15' : '#38bdf8'
      );

      this.waveKills += 1;

      if (isBoss) {
        this._handleBossDestroyed(word);
      } else {
        this.powerUpManager.maybeSpawnDrop(impactX, impactY);
      }

      this._checkWaveAndObjectives();
    } else {
      // Non-lethal hit on Armored or Boss asteroid
      this.audio.playArmorHit();
      this._spawnHitSparks(impactX, impactY, impact.type.accentColor);
      this._spawnFloatingScore(impactX, impactY - 18, `+${scoreResult.points} HIT!`, '#c084fc');
    }

    this._emitHudState();
    this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
  }

  _handleBossDestroyed() {
    this.bossActive = false;
    this.scoreManager.recordBossDefeated();
    this.powerUpManager.maybeSpawnDrop(this.scale.width * 0.5, this.scale.height * 0.35, { force: true });

    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN && this.campaignLevel?.hasBoss) {
      this._triggerVictory();
      return;
    }

    if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) {
      this.wave += 1;
      this.audio.playWaveClear();
      this._announceBanner(`BOSS DEFEATED!`, `Prepare for Boss #${this.wave}…`);
      this.time.delayedCall(1500, () => {
        if (!this.isEnded) this._spawnBoss();
      });
      return;
    }

    // Endless mode: Boss defeated -> advance to next wave
    this._advanceWave();
  }

  _checkWaveAndObjectives() {
    if (this.isEnded) return;

    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN) {
      const lv = this.campaignLevel;
      const reachedDestroys = this.scoreManager.asteroidsDestroyed >= lv.targetDestroys;
      const reachedScore = this.scoreManager.score >= lv.targetScore;

      if (lv.hasBoss) {
        if (reachedDestroys && !this.campaignBossSpawned) {
          this.campaignBossSpawned = true;
          this._spawnBoss(lv.bossHp || 4);
        }
      } else if (reachedDestroys && reachedScore) {
        this._triggerVictory();
      }
      return;
    }

    if (this.sessionConfig.mode === GAME_MODES.ENDLESS) {
      if (!this.bossActive && this.waveKills >= this.waveTargetKills) {
        this._advanceWave();
      }
    }
  }

  _advanceWave() {
    this.wave += 1;
    this.waveKills = 0;
    this.waveTargetKills = this._getKillsForWave(this.wave);
    this.audio.playWaveClear();

    if (this.wave % 5 === 0) {
      this._announceBanner(`WAVE ${this.wave} — BOSS ALERT!`, 'A Giant Boss Asteroid is approaching!');
      this.time.delayedCall(1200, () => {
        if (!this.isEnded) this._spawnBoss();
      });
    } else {
      const sub =
        this.wave === 2
          ? 'Speed increasing!'
          : this.wave === 3
            ? 'More asteroids & Fast meteors incoming!'
            : this.wave === 4
              ? 'Medium vocabulary & Armored rocks detected!'
              : 'Stay sharp — difficulty rising!';
      this._announceBanner(`WAVE ${this.wave}`, sub);
    }
    this._emitHudState();
  }

  _getKillsForWave(wave) {
    return 5 + Math.min(wave * 2, 14);
  }

  // ==================== SPAWNING LOGIC ====================

  _getActiveDirection() {
    if (this.sessionConfig.mode === GAME_MODES.PRACTICE && this.sessionConfig.practiceDirection) {
      return this.sessionConfig.practiceDirection;
    }
    return this.settings.languageDirection || 'mixed';
  }

  _getWaveDifficulties() {
    if (this.sessionConfig.mode === GAME_MODES.PRACTICE) {
      return this.sessionConfig.practiceDifficulty === 'ALL'
        ? ['A1', 'A2', 'B1', 'B2']
        : [this.sessionConfig.practiceDifficulty];
    }
    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN) {
      return this.campaignLevel.difficulties;
    }
    if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) {
      if (this.wave === 1) return ['A1', 'A2'];
      if (this.wave === 2) return ['A2', 'B1'];
      if (this.wave === 3) return ['B1'];
      return ['B1', 'B2'];
    }

    // Endless progression by wave (respecting settings preset floor/ceiling)
    if (this.wave === 1) return ['A1'];
    if (this.wave <= 3) return ['A1', 'A2'];
    if (this.wave <= 5) return ['A2', 'B1'];
    return ['A2', 'B1', 'B2'];
  }

  _getWaveTopics() {
    if (this.sessionConfig.mode === GAME_MODES.PRACTICE) {
      return this.sessionConfig.practiceTopic === 'ALL' ? ['ALL'] : [this.sessionConfig.practiceTopic];
    }
    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN) {
      return this.campaignLevel.topics;
    }
    return ['ALL'];
  }

  _getWaveSpeed() {
    const base = GAME_CONSTANTS.BASE_ASTEROID_SPEED;
    const waveBonus = (this.wave - 1) * 5.2;
    let speed = Math.min(GAME_CONSTANTS.MAX_ASTEROID_SPEED, base + waveBonus);
    speed *= this.preset.speedFactor;
    if (this.campaignLevel) speed *= this.campaignLevel.speedScale;
    if (this.isPractice) speed *= 0.72;
    return speed;
  }

  _getMaxConcurrentAsteroids() {
    if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) return 1;
    if (this.isPractice) return 2;
    if (this.campaignLevel) return this.campaignLevel.maxConcurrent;
    if (this.wave === 1) return 2;
    if (this.wave === 2) return 2;
    if (this.wave === 3) return 3;
    if (this.wave <= 5) return 4;
    return Math.min(5, 4 + Math.floor((this.wave - 5) / 3));
  }

  _getSpawnIntervalMs() {
    const base = this.isPractice ? 3400 : Math.max(1550, 3200 - (this.wave - 1) * 210);
    return base * this.preset.spawnIntervalFactor;
  }

  _pickAsteroidTypeKey() {
    if (this.isPractice) {
      return Math.random() < 0.14 ? 'GOLDEN' : 'NORMAL';
    }
    const roll = Math.random();
    if (this.wave <= 1) return 'NORMAL';
    if (this.wave === 2) return roll < 0.15 ? 'FAST' : 'NORMAL';
    if (this.wave === 3) {
      if (roll < 0.22) return 'FAST';
      if (roll < 0.34) return 'GOLDEN';
      return 'NORMAL';
    }
    if (this.wave === 4) {
      if (roll < 0.24) return 'ARMORED';
      if (roll < 0.4) return 'FAST';
      if (roll < 0.52) return 'GOLDEN';
      return 'NORMAL';
    }
    // Wave 5+ full variety
    if (roll < 0.26) return 'ARMORED';
    if (roll < 0.44) return 'FAST';
    if (roll < 0.6) return 'GOLDEN';
    return 'NORMAL';
  }

  _spawnNextAsteroid() {
    if (this.isEnded || this.bossActive) return;
    if (this.asteroidManager.asteroids.length >= this._getMaxConcurrentAsteroids()) return;

    this.asteroidManager.spawn({
      typeKey: this._pickAsteroidTypeKey(),
      difficulties: this._getWaveDifficulties(),
      topics: this._getWaveTopics(),
      direction: this._getActiveDirection(),
      speed: this._getWaveSpeed(),
      practiceMissedOnly: this.sessionConfig.practiceMissedOnly,
      onlyWordIds: this.sessionConfig.onlyWordIds
    });

    this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
  }

  _spawnBoss(customHp = null) {
    this.bossActive = true;
    const bossHp =
      customHp ??
      (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH
        ? 3 + this.wave
        : Math.min(7, 3 + Math.floor(this.wave / 5)));

    this.asteroidManager.spawn({
      typeKey: 'BOSS',
      difficulties: this._getWaveDifficulties(),
      topics: this._getWaveTopics(),
      direction: this._getActiveDirection(),
      speed: Math.max(24, this._getWaveSpeed() * 0.85),
      customHp: bossHp
    });

    this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
  }

  // ==================== UPDATE LOOP ====================

  update(_time, delta) {
    if (this.isPaused || this.isEnded) return;

    // Clamp delta to prevent huge jumps when switching browser tabs
    const clampedMs = Math.min(delta, 100);
    const dtSec = clampedMs / 1000;
    const reduced = this.settings.reducedAnimations;
    const slowFactor = this.powerUpManager.getSlowFactor();

    // Update slow-mo visual tint
    this.slowOverlay.setVisible(this.powerUpManager.isSlowMotionActive());

    // Parallax stars
    const { width, height } = this.scale;
    for (const s of this.stars) {
      s.sprite.y += s.speed * (reduced ? 0.25 : slowFactor) * dtSec;
      if (s.sprite.y > height + 8) {
        s.sprite.y = -8;
        s.sprite.x = Phaser.Math.Between(0, width);
      }
    }

    // Subtle spaceship tracking toward targeted asteroid
    const target = this.asteroidManager.getSelectedAsteroid();
    const desiredShipX = target
      ? Phaser.Math.Clamp(target.container.x, 60, Math.max(64, width - 60))
      : width * 0.5;
    this.ship.x = Phaser.Math.Linear(this.ship.x, desiredShipX, Math.min(1, dtSec * 5.5));
    this.ship.rotation = Phaser.Math.Clamp((desiredShipX - this.ship.x) * 0.0022, -0.22, 0.22);

    if (this.shieldRing.visible) {
      this.shieldRing.setPosition(this.ship.x, this.ship.y);
    }

    // Ship thruster particles
    if (!reduced) {
      this.thrusterTimer += dtSec;
      if (this.thrusterTimer >= 0.055) {
        this.thrusterTimer = 0;
        const p = this.add.image(this.ship.x + Phaser.Math.Between(-8, 8), this.ship.y + 30, 'particle_flame');
        p.setDepth(19);
        p.setScale(0.65);
        this.tweens.add({
          targets: p,
          y: p.y + 22,
          alpha: 0,
          scale: 0.1,
          duration: 240,
          onComplete: () => p.destroy()
        });
      }
    }

    // Spawn timer (non-Boss-Rush)
    if (this.sessionConfig.mode !== GAME_MODES.BOSS_RUSH && !this.bossActive) {
      this.spawnCooldownMs -= clampedMs * slowFactor;
      const activeCount = this.asteroidManager.asteroids.length;
      if (this.spawnCooldownMs <= 0 || activeCount === 0) {
        if (activeCount < this._getMaxConcurrentAsteroids()) {
          this._spawnNextAsteroid();
          this.spawnCooldownMs = this._getSpawnIntervalMs();
        } else {
          this.spawnCooldownMs = 450;
        }
      }
    }

    // Update missiles
    this.missileManager.update(dtSec, (id) => this.asteroidManager.getById(id), reduced);

    // Update power-ups
    this.powerUpManager.update(clampedMs, {
      defenseLineY: this._getDefenseLineY(),
      shipX: this.ship.x,
      shipY: this.ship.y
    });

    // Update asteroids & handle breaches/collisions
    const breaches = this.asteroidManager.update(dtSec, {
      slowFactor,
      defenseLineY: this._getDefenseLineY(),
      shipX: this.ship.x,
      shipY: this.ship.y,
      shipRadius: 34,
      reducedAnimations: reduced
    });

    for (const breach of breaches) {
      this._handleAsteroidBreach(breach);
      if (this.isEnded) break;
    }
  }

  _handleAsteroidBreach(breach) {
    const word = breach.challenge.word;
    this.scoreManager.recordMissedByBreach(word, breach.challenge.mode);
    this.storage.recordWordAttempt(word.id, false);
    this.scoreManager.combo = 0;

    if (breach.type.key === 'boss') {
      this.bossActive = false;
    }

    // Reveal the answer now that the asteroid was destroyed by breach/collision
    const answerReveal = `${breach.challenge.prompt} → ${breach.challenge.expectedDisplay}`;

    if (this.isPractice) {
      this._spawnExplosion(breach.x, breach.y, '#38bdf8', false);
      this.eventBus.emit('hud:toast', {
        message: `📚 Missed word: ${answerReveal}`,
        type: 'info'
      });
      this._emitHudState();
      this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
      return;
    }

    // Shield protects from 1 collision/breach!
    if (this.powerUpManager.consumeShield()) {
      this._spawnExplosion(breach.x, breach.y, '#22d3ee', false);
      this.eventBus.emit('hud:toast', {
        message: `🛡️ Shield blocked impact! (${answerReveal})`,
        type: 'powerup'
      });
      if (breach.type.key === 'boss') {
        this._spawnBoss();
      }
      this._emitHudState();
      this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
      return;
    }

    // Lose 1 life
    this.lives = Math.max(0, this.lives - 1);
    this.audio.playDamage();
    this._spawnExplosion(breach.x, breach.y, '#ef4444', true);
    this._triggerScreenShake(0.016, 260);
    this._flashShipDamage();

    const reasonText = breach.reason === 'ship' ? 'Spaceship hit!' : 'Defense line breached!';
    this.eventBus.emit('hud:toast', {
      message: `💔 ${reasonText} Answer was: ${answerReveal}`,
      type: 'danger'
    });

    this._emitHudState();

    if (this.lives <= 0) {
      this._triggerGameOver();
    } else if (breach.type.key === 'boss') {
      // Respawn boss if player still has lives
      this.time.delayedCall(900, () => {
        if (!this.isEnded) this._spawnBoss();
      });
    } else {
      this._emitTargetUpdate(this.asteroidManager.getSelectedAsteroid());
    }
  }

  finishPracticeSession() {
    if (this.isEnded) return;
    this._endSession({ victory: true, isPracticeSummary: true });
  }

  _triggerVictory() {
    if (this.isEnded) return;
    this.audio.playVictory();
    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN && this.campaignLevel) {
      this.storage.completeCampaignLevel(
        this.campaignLevel.id,
        this.scoreManager.score,
        CAMPAIGN_LEVELS.length
      );
    }
    this._endSession({ victory: true });
  }

  _triggerGameOver() {
    if (this.isEnded) return;
    this.audio.playGameOver();
    this._endSession({ victory: false });
  }

  _endSession({ victory = false, isPracticeSummary = false } = {}) {
    this.isEnded = true;
    const summary = this.scoreManager.getSummary();
    const record = this.storage.recordGameEnd({
      mode: this.sessionConfig.mode,
      score: summary.score,
      wave: this.wave,
      bossesDefeated: summary.bossesDefeated,
      correct: summary.correctAnswers,
      incorrect: summary.incorrectAnswers,
      missed: summary.missedAnswers,
      destroyed: summary.asteroidsDestroyed
    });

    const payload = {
      ...summary,
      victory,
      isPracticeSummary,
      isNewHighScore: record.isNewHighScore,
      mode: this.sessionConfig.mode,
      wave: this.wave,
      campaignLevel: this.campaignLevel,
      sessionConfig: this.sessionConfig
    };

    this.scene.start('GameOverScene', { victory });
    this.eventBus.emit('game:over', payload);
  }

  // ==================== VISUAL FX HELPERS ====================

  _playShipRecoil(targetX) {
    const baseY = this._getShipY();
    this.tweens.killTweensOf(this.ship);
    this.ship.y = baseY + 8;
    this.tweens.add({
      targets: this.ship,
      y: baseY,
      duration: 140,
      ease: 'Back.easeOut'
    });

    // Muzzle flash
    const flash = this.add.circle(this.ship.x, this.ship.y - 34, 12, 0x00f0ff, 0.85).setDepth(26);
    this.tweens.add({
      targets: flash,
      scale: 2.1,
      alpha: 0,
      duration: 140,
      onComplete: () => flash.destroy()
    });

    if (typeof targetX === 'number') {
      this.ship.rotation = Phaser.Math.Clamp((targetX - this.ship.x) * 0.0028, -0.25, 0.25);
    }
  }

  _flashShipDamage() {
    this.ship.setTint(0xef4444);
    this.time.delayedCall(260, () => {
      if (this.ship && this.ship.scene) this.ship.clearTint();
    });
  }

  _triggerScreenShake(intensity, duration) {
    if (this.settings.reducedAnimations) return;
    this.cameras.main.shake(duration, intensity);
  }

  _spawnHitSparks(x, y, hexColor) {
    const tint = Phaser.Display.Color.HexStringToColor(hexColor || '#c084fc').color;
    const count = this.settings.reducedAnimations ? 5 : 10;
    for (let i = 0; i < count; i++) {
      const spark = this.add.image(x, y, 'spark_pixel').setDepth(30).setTint(tint);
      const angle = Math.random() * Math.PI * 2;
      const dist = Phaser.Math.Between(24, 58);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.2,
        duration: 280,
        onComplete: () => spark.destroy()
      });
    }
  }

  _spawnExplosion(x, y, accentHex = '#fb923c', isBig = false) {
    const colors = [
      Phaser.Display.Color.HexStringToColor(accentHex).color,
      0xfacc15,
      0xf97316,
      0xffffff
    ];

    // Expanding blast ring
    const ring = this.add.circle(x, y, isBig ? 26 : 16, colors[0], 0.35).setDepth(29);
    ring.setStrokeStyle(3, 0xfef08a, 0.95);
    this.tweens.add({
      targets: ring,
      scale: isBig ? 4.2 : 2.6,
      alpha: 0,
      duration: isBig ? 460 : 300,
      ease: 'Cubic.easeOut',
      onComplete: () => ring.destroy()
    });

    // Pixel spark burst
    const count = this.settings.reducedAnimations ? 8 : isBig ? 28 : 16;
    for (let i = 0; i < count; i++) {
      const spark = this.add.image(x, y, 'spark_pixel').setDepth(31);
      spark.setTint(colors[i % colors.length]);
      spark.setScale(Phaser.Math.FloatBetween(0.7, isBig ? 1.8 : 1.25));
      const angle = (i / count) * Math.PI * 2 + Phaser.Math.FloatBetween(-0.25, 0.25);
      const dist = Phaser.Math.Between(isBig ? 45 : 28, isBig ? 135 : 85);
      this.tweens.add({
        targets: spark,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.1,
        duration: Phaser.Math.Between(260, isBig ? 560 : 420),
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy()
      });
    }
  }

  _spawnFloatingScore(x, y, text, color = '#38bdf8') {
    const label = this.add
      .text(x, y, text, {
        fontFamily: '"Space Grotesk", "Segoe UI", sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#090d1f',
        strokeThickness: 4
      })
      .setOrigin(0.5)
      .setDepth(36);

    this.tweens.add({
      targets: label,
      y: y - 48,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy()
    });
  }

  _announceBanner(title, subtitle) {
    this.eventBus.emit('hud:banner', { title, subtitle });
  }

  _emitHudState() {
    const summary = this.scoreManager.getSummary();
    let objectiveText = '';
    if (this.sessionConfig.mode === GAME_MODES.CAMPAIGN && this.campaignLevel) {
      objectiveText = this.campaignBossSpawned
        ? 'DEFEAT SECTOR BOSS!'
        : `Goal: ${summary.asteroidsDestroyed}/${this.campaignLevel.targetDestroys} • ${summary.score}/${this.campaignLevel.targetScore} pts`;
    } else if (this.sessionConfig.mode === GAME_MODES.BOSS_RUSH) {
      objectiveText = `Bosses Defeated: ${summary.bossesDefeated}`;
    } else if (this.isPractice) {
      objectiveText = `Practiced: ${summary.correctAnswers} correct`;
    } else {
      objectiveText = this.bossActive
        ? 'BOSS BATTLE!'
        : `Wave Progress: ${this.waveKills}/${this.waveTargetKills}`;
    }

    this.eventBus.emit('hud:update', {
      mode: this.sessionConfig.mode,
      score: summary.score,
      combo: summary.combo,
      multiplier: summary.multiplier,
      lives: this.lives,
      maxLives: this.maxLives,
      isPractice: this.isPractice,
      wave: this.wave,
      objectiveText
    });
  }

  _emitTargetUpdate(asteroid) {
    if (!asteroid || asteroid.destroyed) {
      this.eventBus.emit('hud:target', null);
      return;
    }
    const nextUpcoming = this.asteroidManager.getNextUpcomingAsteroid(asteroid.id);
    this.eventBus.emit('hud:target', {
      id: asteroid.id,
      prompt: asteroid.challenge.prompt,
      modeBadge: asteroid.challenge.modeBadge,
      expectedLang: asteroid.challenge.expectedLang || 'en',
      nextExpectedLang: nextUpcoming ? nextUpcoming.challenge.expectedLang : null,
      placeholder: asteroid.challenge.placeholder,
      typeLabel: asteroid.type.label,
      accentColor: asteroid.type.accentColor,
      hp: asteroid.hp,
      maxHp: asteroid.maxHp,
      hintDisplay: asteroid.hintDisplay
    });
  }
}
