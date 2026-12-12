import Phaser from 'phaser';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameOverScene' });
    this.stars = [];
    this.particles = [];
    this.victory = false;
  }

  init(data = {}) {
    this.victory = Boolean(data.victory);
  }

  create() {
    this.stars = [];
    this.particles = [];
    const { width, height } = this.scale;

    for (let i = 0; i < 65; i++) {
      const s = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star_dot'
      );
      s.setScale(Phaser.Math.FloatBetween(0.4, 1.0));
      s.setAlpha(Phaser.Math.FloatBetween(0.3, 0.85));
      this.stars.push({ sprite: s, speed: Phaser.Math.FloatBetween(10, 32) });
    }

    if (this.victory) {
      // Subtle celebratory drifting sparks
      const palette = [0x00f0ff, 0xfacc15, 0xa855f7, 0x34d399];
      for (let i = 0; i < 24; i++) {
        const p = this.add.image(
          Phaser.Math.Between(0, width),
          Phaser.Math.Between(0, height),
          'spark_pixel'
        );
        p.setTint(palette[i % palette.length]);
        p.setAlpha(0.7);
        this.particles.push({
          sprite: p,
          vx: Phaser.Math.FloatBetween(-20, 20),
          vy: Phaser.Math.FloatBetween(-35, -12)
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

    for (const p of this.particles) {
      p.sprite.x += p.vx * dt;
      p.sprite.y += p.vy * dt;
      if (p.sprite.y < -12) {
        p.sprite.y = height + 12;
        p.sprite.x = Phaser.Math.Between(0, width);
      }
    }
  }
}
