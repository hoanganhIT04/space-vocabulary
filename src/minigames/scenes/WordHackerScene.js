import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { MiniGameTextures } from '../MiniGameTextures.js';

/**
 * MINI-GAME: WORD HACKER — Abandoned Space Station Phaser Backdrop & FX Scene.
 * Renders the animated cyber-station server matrix and live mainframe restoration effects.
 */
export class WordHackerScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WordHackerScene' });
    this.streams = [];
  }

  init(data = {}) {
    this.level = data.level;
  }

  create() {
    TextureGenerator.generateAll(this);
    MiniGameTextures.generateAll(this);

    this.eventBus = this.registry.get('events');
    this.cameras.main.setBackgroundColor('#050d1c');
    this.streams = [];

    const { width, height } = this.scale;
    this.gridGfx = this.add.graphics().setDepth(0);
    this._drawCyberGrid(width, height);

    // Falling cyber data particles
    for (let i = 0; i < 48; i++) {
      const p = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), 'spark_pixel');
      p.setTint(i % 3 === 0 ? 0x38bdf8 : 0x22d3ee).setAlpha(Phaser.Math.FloatBetween(0.15, 0.55));
      p.setScale(Phaser.Math.FloatBetween(0.5, 1.1));
      this.streams.push({ sprite: p, speed: Phaser.Math.FloatBetween(30, 95) });
    }

    this._onFx = ({ type }) => {
      const cx = this.scale.width * 0.5;
      const cy = this.scale.height * 0.35;
      const color = type === 'success' ? 0x34d399 : 0xfb7185;
      for (let i = 0; i < 18; i++) {
        const sp = this.add.image(cx, cy, 'spark_pixel').setDepth(10).setTint(color);
        const a = (i / 18) * Math.PI * 2;
        const d = Phaser.Math.Between(45, 140);
        this.tweens.add({
          targets: sp,
          x: cx + Math.cos(a) * d,
          y: cy + Math.sin(a) * d,
          alpha: 0,
          scale: 0.15,
          duration: 420,
          onComplete: () => sp.destroy()
        });
      }
    };

    this.eventBus.on('minigame:hacker:fx', this._onFx);
    this.events.once('shutdown', () => {
      this.eventBus.off('minigame:hacker:fx', this._onFx);
    });
  }

  _drawCyberGrid(width, height) {
    const g = this.gridGfx;
    g.clear();
    g.lineStyle(1, 0x0ea5e9, 0.12);
    for (let x = 0; x < width; x += 48) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, height);
      g.strokePath();
    }
    for (let y = 0; y < height; y += 48) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(width, y);
      g.strokePath();
    }
  }

  update(_time, delta) {
    const dt = delta / 1000;
    const { width, height } = this.scale;
    for (const s of this.streams) {
      s.sprite.y += s.speed * dt;
      if (s.sprite.y > height + 10) {
        s.sprite.y = -10;
        s.sprite.x = Phaser.Math.Between(0, width);
      }
    }
  }
}
