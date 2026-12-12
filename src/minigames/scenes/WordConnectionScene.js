import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { MiniGameTextures } from '../MiniGameTextures.js';

/**
 * MINI-GAME: WORD CONNECTION — Energy Restoration Station Phaser Scene.
 * Renders glowing energy conduits and animated plasma bursts on successful node links.
 */
export class WordConnectionScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WordConnectionScene' });
    this.orbs = [];
  }

  init(data = {}) {
    this.level = data.level;
  }

  create() {
    TextureGenerator.generateAll(this);
    MiniGameTextures.generateAll(this);

    this.eventBus = this.registry.get('events');
    this.cameras.main.setBackgroundColor('#120e06');
    this.orbs = [];

    const { width, height } = this.scale;
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0xf59e0b, 0.16);
    g.fillCircle(width * 0.25, height * 0.35, 220);
    g.fillStyle(0x06b6d4, 0.16);
    g.fillCircle(width * 0.75, height * 0.65, 220);

    for (let i = 0; i < 55; i++) {
      const p = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), 'spark_pixel');
      p.setTint(i % 2 === 0 ? 0xfacc15 : 0x38bdf8).setAlpha(Phaser.Math.FloatBetween(0.18, 0.6));
      this.orbs.push({ sprite: p, vy: Phaser.Math.FloatBetween(-32, -10) });
    }

    this._onFx = ({ type }) => {
      const cx = this.scale.width * 0.5;
      const cy = this.scale.height * 0.5;
      const tint = type === 'match' ? 0xfacc15 : 0xfb7185;
      for (let i = 0; i < 16; i++) {
        const sp = this.add.image(cx, cy, 'spark_pixel').setDepth(10).setTint(tint);
        const a = Math.random() * Math.PI * 2;
        const d = Phaser.Math.Between(50, 170);
        this.tweens.add({
          targets: sp,
          x: cx + Math.cos(a) * d,
          y: cy + Math.sin(a) * d,
          alpha: 0,
          duration: 380,
          onComplete: () => sp.destroy()
        });
      }
    };

    this.eventBus.on('minigame:connect:fx', this._onFx);
    this.events.once('shutdown', () => {
      this.eventBus.off('minigame:connect:fx', this._onFx);
    });
  }

  update(_time, delta) {
    const dt = delta / 1000;
    const { width, height } = this.scale;
    for (const o of this.orbs) {
      o.sprite.y += o.vy * dt;
      if (o.sprite.y < -10) {
        o.sprite.y = height + 10;
        o.sprite.x = Phaser.Math.Between(0, width);
      }
    }
  }
}
