import Phaser from 'phaser';
import { GAME_CONSTANTS, POWERUP_TYPES } from '../config/gameConfig.js';

const ALL_POWERUP_KEYS = Object.keys(POWERUP_TYPES);

export class PowerUpManager {
  constructor(scene, audioManager) {
    this.scene = scene;
    this.audio = audioManager;
    this.drops = [];
    this.onStateChange = null;
    this.onToast = null;
    this.reset();
  }

  reset() {
    this.drops.forEach((d) => d.container?.destroy(true));
    this.drops = [];
    this.shieldActive = false;
    this.slowMotionRemainingMs = 0;
    this.doubleScoreRemainingMs = 0;
    this.hintCharges = GAME_CONSTANTS.INITIAL_HINTS;
    this.bombCharges = GAME_CONSTANTS.INITIAL_BOMBS;
    this._emitState();
  }

  getState() {
    return {
      shieldActive: this.shieldActive,
      slowMotionRemainingMs: Math.max(0, this.slowMotionRemainingMs),
      slowMotionDurationMs: POWERUP_TYPES.SLOW_MOTION.durationMs,
      doubleScoreRemainingMs: Math.max(0, this.doubleScoreRemainingMs),
      doubleScoreDurationMs: POWERUP_TYPES.DOUBLE_SCORE.durationMs,
      hintCharges: this.hintCharges,
      bombCharges: this.bombCharges
    };
  }

  isSlowMotionActive() {
    return this.slowMotionRemainingMs > 0;
  }

  isDoubleScoreActive() {
    return this.doubleScoreRemainingMs > 0;
  }

  getSlowFactor() {
    return this.isSlowMotionActive() ? POWERUP_TYPES.SLOW_MOTION.speedFactor : 1.0;
  }

  consumeShield() {
    if (!this.shieldActive) return false;
    this.shieldActive = false;
    this.audio.playShieldBlock();
    this._emitState();
    return true;
  }

  consumeHintCharge() {
    if (this.hintCharges <= 0) return false;
    this.hintCharges -= 1;
    this._emitState();
    return true;
  }

  consumeBombCharge() {
    if (this.bombCharges <= 0) return false;
    this.bombCharges -= 1;
    this._emitState();
    return true;
  }

  maybeSpawnDrop(x, y, { force = false } = {}) {
    if (!force && Math.random() > GAME_CONSTANTS.POWERUP_DROP_CHANCE) return null;

    // Avoid dropping shield if shield is already active
    const eligibleKeys = ALL_POWERUP_KEYS.filter((k) => !(k === 'SHIELD' && this.shieldActive));
    const chosenKey = eligibleKeys[Math.floor(Math.random() * eligibleKeys.length)];
    const def = POWERUP_TYPES[chosenKey];

    const container = this.scene.add.container(x, y);
    container.setDepth(26);

    const sprite = this.scene.add.image(0, 0, `orbit_${def.texture}`);
    container.add(sprite);

    const label = this.scene.add.text(0, 26, def.shortLabel, {
      fontFamily: 'Nunito, "Segoe UI", sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#8e9e80',
      backgroundColor: '#fffefa',
      padding: { x: 5, y: 2 }
    }).setOrigin(0.5);
    container.add(label);

    container.setSize(56, 56);
    container.setInteractive({ useHandCursor: true });

    const drop = {
      def,
      container,
      sprite,
      collected: false,
      vy: 64,
      bobPhase: Math.random() * Math.PI * 2
    };

    container.on('pointerdown', () => {
      if (!drop.collected) {
        this.collect(drop);
      }
    });

    this.drops.push(drop);
    return drop;
  }

  collect(drop) {
    if (!drop || drop.collected) return;
    drop.collected = true;
    const def = drop.def;

    this.audio.playPowerUp();

    if (def.key === 'shield') {
      this.shieldActive = true;
    } else if (def.key === 'slow_motion') {
      this.slowMotionRemainingMs = def.durationMs;
    } else if (def.key === 'double_score') {
      this.doubleScoreRemainingMs = def.durationMs;
    } else if (def.key === 'radar_hint') {
      this.hintCharges += 1;
    } else if (def.key === 'space_bomb') {
      this.bombCharges += 1;
    }

    // Pop animation before destroy
    const { x, y } = drop.container;
    drop.container.destroy(true);
    this.drops = this.drops.filter((d) => d !== drop);

    const floatTxt = this.scene.add.text(x, y, def.shortLabel, {
      fontFamily: 'Nunito, "Segoe UI", sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#79976c',
      stroke: '#fffefa',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(35);

    this.scene.tweens.add({
      targets: floatTxt,
      y: y - 42,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => floatTxt.destroy()
    });

    if (this.onToast) {
      const messages = { shield:'Khiên đã sẵn sàng: chặn một lần va chạm.', slow_motion:'Thiên thạch đang chậm lại trong 7 giây.', radar_hint:'Thêm một lượt gợi ý.', space_bomb:'Thêm một quả bom.', double_score:'Nhân đôi điểm trong 10 giây!' };
      this.onToast(messages[def.key], 'powerup');
    }
    this._emitState();
  }

  update(dtMs, { defenseLineY, shipX, shipY }) {
    const dtSec = dtMs / 1000;
    let changed = false;

    if (this.slowMotionRemainingMs > 0) {
      this.slowMotionRemainingMs = Math.max(0, this.slowMotionRemainingMs - dtMs);
      changed = true;
    }
    if (this.doubleScoreRemainingMs > 0) {
      this.doubleScoreRemainingMs = Math.max(0, this.doubleScoreRemainingMs - dtMs);
      changed = true;
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const drop = this.drops[i];
      if (drop.collected) continue;

      drop.bobPhase += dtSec * 4;
      drop.container.y += drop.vy * dtSec;
      drop.sprite.setScale(1 + Math.sin(drop.bobPhase) * 0.08);

      // Gentle magnetic pull toward ship when approaching defense line so keyboard-only players collect drops seamlessly!
      if (drop.container.y > defenseLineY - 120) {
        drop.container.x = Phaser.Math.Linear(drop.container.x, shipX, Math.min(1, dtSec * 4.2));
      }

      const distToShip = Math.hypot(drop.container.x - shipX, drop.container.y - shipY);
      if (distToShip < 54 || drop.container.y >= defenseLineY + 12) {
        this.collect(drop);
      }
    }

    if (changed) {
      this._emitState();
    }
  }

  _emitState() {
    if (this.onStateChange) {
      this.onStateChange(this.getState());
    }
  }
}
