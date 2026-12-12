import Phaser from 'phaser';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super({ key: 'MenuScene' });
    this.stars = [];
    this.floaters = [];
    this.ship = null;
    this.thrusterTimer = 0;
  }

  create() {
    this.stars = [];
    this.floaters = [];

    const { width, height } = this.scale;
    this._createBackdrop(width, height);
    this._createAmbientObjects(width, height);

    this.scale.on('resize', this._handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this._handleResize, this);
    });
  }

  _createBackdrop(width, height) {
    // Deep space nebula accents
    const g = this.add.graphics();
    g.setDepth(0);
    g.fillStyle(0x2e1065, 0.25);
    g.fillCircle(width * 0.18, height * 0.25, Math.min(width, height) * 0.32);
    g.fillStyle(0x0c4a6e, 0.22);
    g.fillCircle(width * 0.82, height * 0.72, Math.min(width, height) * 0.34);
    this.nebula = g;

    // Multi-layer parallax stars
    for (let i = 0; i < 85; i++) {
      const layer = i % 3;
      const star = this.add.image(
        Phaser.Math.Between(0, width),
        Phaser.Math.Between(0, height),
        'star_dot'
      );
      star.setDepth(1);
      star.setScale(layer === 0 ? 0.45 : layer === 1 ? 0.75 : 1.1);
      star.setAlpha(layer === 0 ? 0.35 : layer === 1 ? 0.6 : 0.9);
      if (i % 7 === 0) star.setTint(0x38bdf8);
      else if (i % 11 === 0) star.setTint(0xc084fc);

      this.stars.push({
        sprite: star,
        speed: layer === 0 ? 12 : layer === 1 ? 26 : 46
      });
    }
  }

  _createAmbientObjects(width, height) {
    // Floating decorative asteroids
    const textures = ['asteroid_normal', 'asteroid_golden', 'asteroid_armored', 'asteroid_fast'];
    for (let i = 0; i < 6; i++) {
      const sprite = this.add.image(
        Phaser.Math.Between(60, Math.max(80, width - 60)),
        Phaser.Math.Between(50, Math.max(80, height - 50)),
        textures[i % textures.length]
      );
      sprite.setDepth(3);
      sprite.setScale(Phaser.Math.FloatBetween(0.45, 0.85));
      sprite.setAlpha(0.55);
      this.floaters.push({
        sprite,
        vx: Phaser.Math.FloatBetween(-16, 16),
        vy: Phaser.Math.FloatBetween(10, 26),
        rot: Phaser.Math.FloatBetween(-0.4, 0.4)
      });
    }

    // Animated hero spaceship cruising near bottom
    this.ship = this.add.image(width * 0.5, height * 0.84, 'spaceship');
    this.ship.setDepth(6);
    this.ship.setScale(1.05);
    this.shipBaseY = height * 0.84;
    this.shipPhase = 0;
  }

  _handleResize(gameSize) {
    const { width, height } = gameSize;
    if (this.nebula) {
      this.nebula.clear();
      this.nebula.fillStyle(0x2e1065, 0.25);
      this.nebula.fillCircle(width * 0.18, height * 0.25, Math.min(width, height) * 0.32);
      this.nebula.fillStyle(0x0c4a6e, 0.22);
      this.nebula.fillCircle(width * 0.82, height * 0.72, Math.min(width, height) * 0.34);
    }
    this.shipBaseY = height * 0.84;
  }

  update(_time, delta) {
    const dt = delta / 1000;
    const { width, height } = this.scale;
    const reduced = this.registry.get('storage')?.getSettings().reducedAnimations;

    for (const s of this.stars) {
      s.sprite.y += s.speed * (reduced ? 0.2 : 1) * dt;
      if (s.sprite.y > height + 8) {
        s.sprite.y = -8;
        s.sprite.x = Phaser.Math.Between(0, width);
      }
    }

    for (const f of this.floaters) {
      f.sprite.x += f.vx * (reduced ? 0.2 : 1) * dt;
      f.sprite.y += f.vy * (reduced ? 0.2 : 1) * dt;
      if (!reduced) f.sprite.rotation += f.rot * dt;

      if (f.sprite.y > height + 70) {
        f.sprite.y = -70;
        f.sprite.x = Phaser.Math.Between(40, Math.max(60, width - 40));
      }
      if (f.sprite.x < -70) f.sprite.x = width + 70;
      if (f.sprite.x > width + 70) f.sprite.x = -70;
    }

    if (this.ship) {
      this.shipPhase += dt * (reduced ? 0.4 : 1.4);
      this.ship.x = width * 0.5 + Math.sin(this.shipPhase * 0.65) * Math.min(180, width * 0.22);
      this.ship.y = this.shipBaseY + Math.cos(this.shipPhase * 1.5) * 9;
      this.ship.rotation = Math.cos(this.shipPhase * 0.65) * 0.08;

      if (!reduced) {
        this.thrusterTimer += dt;
        if (this.thrusterTimer >= 0.05) {
          this.thrusterTimer = 0;
          const flame = this.add.image(
            this.ship.x + Phaser.Math.Between(-8, 8),
            this.ship.y + 34,
            'particle_flame'
          );
          flame.setDepth(5);
          flame.setScale(0.75);
          this.tweens.add({
            targets: flame,
            y: flame.y + 26,
            alpha: 0,
            scale: 0.15,
            duration: 280,
            onComplete: () => flame.destroy()
          });
        }
      }
    }
  }
}
