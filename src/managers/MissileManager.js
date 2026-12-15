import Phaser from 'phaser';
import { GAME_CONSTANTS } from '../config/gameConfig.js';

export class MissileManager {
  constructor(scene) {
    this.scene = scene;
    this.missiles = [];
  }

  reset() {
    this.missiles.forEach((m) => m.sprite?.destroy());
    this.missiles = [];
  }

  launch({ fromX, fromY, targetAsteroid, solvedChallenge, isLethal, onImpact }) {
    if (!targetAsteroid || targetAsteroid.destroyed) return null;

    const sprite = this.scene.add.image(fromX, fromY, 'orbit_missile');
    sprite.setDepth(25);
    sprite.setScale(0.95);

    const missile = {
      sprite,
      targetId: targetAsteroid.id,
      lastTargetX: targetAsteroid.container.x,
      lastTargetY: targetAsteroid.container.y,
      solvedChallenge,
      isLethal,
      resolved: false,
      trailTimer: 0,
      onImpact
    };

    const angle = Phaser.Math.Angle.Between(fromX, fromY, missile.lastTargetX, missile.lastTargetY);
    sprite.rotation = angle + Math.PI / 2;

    this.missiles.push(missile);
    return missile;
  }

  update(dtSec, getAsteroidById, reducedAnimations = false) {
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const m = this.missiles[i];
      if (m.resolved) {
        this.missiles.splice(i, 1);
        continue;
      }

      const target = getAsteroidById(m.targetId);
      if (target && !target.destroyed) {
        m.lastTargetX = target.container.x;
        m.lastTargetY = target.container.y;
      }

      const dx = m.lastTargetX - m.sprite.x;
      const dy = m.lastTargetY - m.sprite.y;
      const dist = Math.hypot(dx, dy);
      const step = GAME_CONSTANTS.MISSILE_SPEED * dtSec;

      if (dist <= Math.max(26, step)) {
        m.resolved = true;
        const impactX = m.lastTargetX;
        const impactY = m.lastTargetY;
        m.sprite.destroy();
        this.missiles.splice(i, 1);

        if (target && !target.destroyed && m.onImpact) {
          m.onImpact(m, target, impactX, impactY);
        }
        continue;
      }

      const angle = Math.atan2(dy, dx);
      m.sprite.x += Math.cos(angle) * step;
      m.sprite.y += Math.sin(angle) * step;
      m.sprite.rotation = angle + Math.PI / 2;

      // Subtle thruster spark trail
      if (!reducedAnimations) {
        m.trailTimer += dtSec;
        if (m.trailTimer >= 0.025) {
          m.trailTimer = 0;
          const spark = this.scene.add.image(m.sprite.x, m.sprite.y, 'particle_flame');
          spark.setDepth(24);
          spark.setScale(0.65);
          spark.setAlpha(0.8);
          this.scene.tweens.add({
            targets: spark,
            alpha: 0,
            scale: 0.1,
            duration: 180,
            onComplete: () => spark.destroy()
          });
        }
      }
    }
  }
}
