import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { CampaignTextures } from '../CampaignTextures.js';

/**
 * LEVEL 06: VOCABULARY BOSS — Final Cosmic Portal Battle Scene.
 * Renders THE LEXICON OVERLORD above a swirling cosmic portal facing the player's spaceship.
 * Correct answers launch homing plasma missiles that damage the Boss; wrong answers trigger Boss counter-attacks.
 */
export class VocabularyBossScene extends Phaser.Scene {
  constructor() {
    super({ key: 'VocabularyBossScene' });
  }

  init(data = {}) {
    this.level = data.level;
  }

  create() {
    TextureGenerator.generateAll(this);
    CampaignTextures.generateAll(this);

    this.eventBus = this.registry.get('events');
    this.audio = this.registry.get('audio');
    this.cameras.main.setBackgroundColor('#12051a');

    this.stars = [];
    this.projectiles = [];
    this.bossPhase = 0;

    const { width, height } = this.scale;
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0x881337, 0.3);
    g.fillCircle(width * 0.5, 160, 240);
    g.fillStyle(0x4c1d95, 0.25);
    g.fillCircle(width * 0.5, height * 0.6, 260);

    for (let i = 0; i < 90; i++) {
      const s = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), 'star_dot');
      s.setAlpha(Phaser.Math.FloatBetween(0.3, 0.9)).setScale(Phaser.Math.FloatBetween(0.4, 1.05));
      this.stars.push({ sprite: s, speed: Phaser.Math.FloatBetween(25, 85) });
    }

    this.boss = this.add.image(width * 0.5, 160, 'lexicon_overlord').setDepth(10);
    this.boss.setScale(width < 520 ? 0.78 : 0.98);

    this.ship = this.add.image(width * 0.5, Math.min(height * 0.48, 355), 'spaceship').setDepth(12);
    this.ship.setScale(width < 520 ? 0.78 : 0.92);

    this._onBossAction = ({ action }) => {
      if (action === 'player_attack') this._animatePlayerStrike();
      else if (action === 'boss_attack') this._animateBossAttack();
      else if (action === 'boss_defeated') this._animateBossDefeat();
    };

    this.eventBus.on('campaign:boss:fx', this._onBossAction);
    this.events.once('shutdown', () => {
      this.eventBus.off('campaign:boss:fx', this._onBossAction);
    });
  }

  _animatePlayerStrike() {
    this.audio.playMissileLaunch();
    const missile = this.add.image(this.ship.x, this.ship.y - 26, 'missile').setDepth(14);
    this.tweens.add({
      targets: missile,
      x: this.boss.x,
      y: this.boss.y + 10,
      duration: 240,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        missile.destroy();
        this.audio.playExplosion(false);
        this._burst(this.boss.x, this.boss.y, 0x00f0ff, 20);
        this.cameras.main.shake(150, 0.008);
        this.boss.setTint(0xfca5a5);
        this.time.delayedCall(150, () => {
          if (this.boss && this.boss.scene) this.boss.clearTint();
        });
      }
    });
  }

  _animateBossAttack() {
    this.audio.playDamage();
    const blast = this.add.circle(this.boss.x, this.boss.y + 42, 16, 0xf43f5e, 0.9).setDepth(15);
    blast.setStrokeStyle(3, 0xfacc15, 1);
    this.tweens.add({
      targets: blast,
      x: this.ship.x,
      y: this.ship.y,
      duration: 280,
      ease: 'Quad.easeIn',
      onComplete: () => {
        blast.destroy();
        this._burst(this.ship.x, this.ship.y, 0xf43f5e, 18);
        this.cameras.main.shake(220, 0.015);
        this.ship.setTint(0xef4444);
        this.time.delayedCall(220, () => {
          if (this.ship && this.ship.scene) this.ship.clearTint();
        });
      }
    });
  }

  _animateBossDefeat() {
    this.audio.playExplosion(true);
    this.cameras.main.shake(450, 0.018);
    this._burst(this.boss.x, this.boss.y, 0xfacc15, 36);
    this._burst(this.boss.x, this.boss.y, 0x00f0ff, 26);
    this.boss.setVisible(false);
  }

  _burst(x, y, tint, count) {
    for (let i = 0; i < count; i++) {
      const p = this.add.image(x, y, 'spark_pixel').setDepth(20).setTint(tint);
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      const d = Phaser.Math.Between(35, 120);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        alpha: 0,
        scale: 0.15,
        duration: 420,
        onComplete: () => p.destroy()
      });
    }
  }

  update(_time, delta) {
    const dt = delta / 1000;
    const { width, height } = this.scale;
    for (const s of this.stars) {
      s.sprite.y += s.speed * dt;
      if (s.sprite.y > height + 8) {
        s.sprite.y = -8;
        s.sprite.x = Phaser.Math.Between(0, width);
      }
    }
    this.bossPhase += dt * 1.6;
    if (this.boss && this.boss.visible) {
      this.boss.x = width * 0.5 + Math.sin(this.bossPhase) * Math.min(130, width * 0.18);
      this.boss.y = 154 + Math.cos(this.bossPhase * 1.4) * 8;
    }
    if (this.ship) {
      this.ship.x = Phaser.Math.Linear(this.ship.x, this.boss ? this.boss.x : width * 0.5, dt * 3);
    }
  }
}
