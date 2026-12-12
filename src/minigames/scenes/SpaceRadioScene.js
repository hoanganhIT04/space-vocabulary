import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { MiniGameTextures } from '../MiniGameTextures.js';

/**
 * MINI-GAME: SPACE RADIO — Communication Satellite Phaser Scene.
 * Displays an orbiting satellite dish with pulsing radio rings & live equalizer bars during audio playback.
 */
export class SpaceRadioScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SpaceRadioScene' });
    this.stars = [];
    this.bars = [];
    this.waveBoost = 0;
  }

  init(data = {}) {
    this.level = data.level;
  }

  create() {
    TextureGenerator.generateAll(this);
    MiniGameTextures.generateAll(this);

    this.eventBus = this.registry.get('events');
    this.cameras.main.setBackgroundColor('#100720');
    this.stars = [];
    this.bars = [];
    this.waveBoost = 0;

    const { width, height } = this.scale;
    for (let i = 0; i < 75; i++) {
      const s = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), 'star_dot');
      s.setAlpha(Phaser.Math.FloatBetween(0.25, 0.85)).setScale(Phaser.Math.FloatBetween(0.4, 1.0));
      this.stars.push({ sprite: s, speed: Phaser.Math.FloatBetween(8, 22) });
    }

    this.satellite = this.add.image(width * 0.5, 118, 'space_satellite').setDepth(5).setScale(0.95);
    this.satPhase = 0;

    // Animated waveform equalizer bars across the background
    const barCount = 24;
    const totalW = Math.min(width * 0.85, 620);
    const startX = (width - totalW) * 0.5;
    const gap = totalW / barCount;
    for (let i = 0; i < barCount; i++) {
      const bar = this.add.rectangle(startX + i * gap + gap * 0.5, 198, Math.max(6, gap * 0.52), 18, 0xa855f7, 0.55).setDepth(3);
      this.bars.push({ rect: bar, phase: i * 0.45 });
    }

    this._onPulse = () => {
      this.waveBoost = 1.0;
      const ring = this.add.circle(this.satellite.x, this.satellite.y - 24, 16, 0x00f0ff, 0.14).setDepth(4);
      ring.setStrokeStyle(3, 0x00f0ff, 0.9);
      this.tweens.add({
        targets: ring,
        scale: 5.5,
        alpha: 0,
        duration: 850,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy()
      });
    };

    this.eventBus.on('minigame:radio:pulse', this._onPulse);
    this.events.once('shutdown', () => {
      this.eventBus.off('minigame:radio:pulse', this._onPulse);
    });
  }

  update(time, delta) {
    const dt = delta / 1000;
    const { width, height } = this.scale;

    for (const s of this.stars) {
      s.sprite.y += s.speed * dt;
      if (s.sprite.y > height + 8) {
        s.sprite.y = -8;
        s.sprite.x = Phaser.Math.Between(0, width);
      }
    }

    this.satPhase += dt * 1.5;
    if (this.satellite) {
      this.satellite.y = 114 + Math.sin(this.satPhase) * 8;
      this.satellite.rotation = Math.sin(this.satPhase * 0.6) * 0.08;
    }

    this.waveBoost = Math.max(0, this.waveBoost - dt * 0.75);
    for (const b of this.bars) {
      const baseH = 10 + Math.abs(Math.sin(time * 0.004 + b.phase)) * 18;
      const amp = baseH + this.waveBoost * (26 + Math.abs(Math.sin(time * 0.015 + b.phase * 1.7)) * 34);
      b.rect.height = amp;
      b.rect.fillColor = this.waveBoost > 0.2 ? 0x00f0ff : 0xa855f7;
    }
  }
}
