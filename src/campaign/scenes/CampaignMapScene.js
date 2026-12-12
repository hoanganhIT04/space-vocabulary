import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { CampaignTextures } from '../CampaignTextures.js';

export class CampaignMapScene extends Phaser.Scene {
  constructor() {
    super({ key: 'CampaignMapScene' });
    this.stars = [];
    this.sparks = [];
  }

  init(data = {}) {
    this.mode = data.mode || 'map';
    this.bgHex = data.bgHex || '#060a1b';
    this.accentHex = data.accentHex || '#38bdf8';
    this.victory = Boolean(data.victory);
  }

  create() {
    TextureGenerator.generateAll(this);
    CampaignTextures.generateAll(this);

    this.stars = [];
    this.sparks = [];
    this.earth = null;
    this.ship = null;

    const { width, height } = this.scale;
    this.cameras.main.setBackgroundColor(this.mode === 'ending' ? '#04091b' : this.bgHex);

    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0x1d4ed8, 0.22);
    g.fillCircle(width * 0.2, height * 0.3, 240);
    g.fillStyle(0x7c3aed, 0.2);
    g.fillCircle(width * 0.8, height * 0.7, 240);

    for (let i = 0; i < 95; i++) {
      const s = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star_dot'
      );
      s.setScale(Phaser.Math.FloatBetween(0.35, 1.05));
      s.setAlpha(Phaser.Math.FloatBetween(0.3, 0.9));
      this.stars.push({ sprite: s, speed: Phaser.Math.FloatBetween(10, 32) });
    }

    if (this.mode === 'ending') {
      // Campaign Ending Cinematic: radiant restored Earth & returning hero ship
      this.earth = this.add.image(width * 0.5, height * 0.22, 'campaign_earth').setDepth(4);
      this.earth.setScale(width < 520 ? 0.9 : 1.25);

      this.ship = this.add.image(width * 0.5, height * 0.86, 'spaceship').setDepth(6);
      this.tweens.add({
        targets: this.ship,
        y: height * 0.38,
        scale: 0.72,
        duration: 4200,
        ease: 'Sine.easeInOut'
      });
    }

    if (this.victory || this.mode === 'ending') {
      const colors = [0x00f0ff, 0xfacc15, 0x34d399, 0xa855f7];
      for (let i = 0; i < 28; i++) {
        const p = this.add.image(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height),
          'spark_pixel'
        );
        p.setTint(colors[i % colors.length]).setAlpha(0.75);
        this.sparks.push({
          sprite: p,
          vx: Phaser.Math.FloatBetween(-24, 24),
          vy: Phaser.Math.FloatBetween(-42, -14)
        });
      }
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
    if (this.earth) this.earth.rotation += 0.05 * dt;
    for (const p of this.sparks) {
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.sprite.y < -12) {
        p.sprite.y = height + 12;
        p.sprite.x = Phaser.Math.Between(0, width);
      }
    }
  }
}
