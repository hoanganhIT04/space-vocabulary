import Phaser from 'phaser';
import { ASTEROID_TYPES } from '../config/gameConfig.js';

export class AsteroidManager {
  constructor(scene, vocabularyManager) {
    this.scene = scene;
    this.vocab = vocabularyManager;
    this.asteroids = [];
    this.selectedId = null;
    this.nextId = 1;
    this.onSelectChange = null;
  }

  reset() {
    this.asteroids.forEach((a) => {
      if (a.container && !a.container.scene) return;
      a.container?.destroy(true);
    });
    this.asteroids = [];
    this.selectedId = null;
  }

  getActiveWordIds() {
    return new Set(this.asteroids.filter((a) => !a.destroyed).map((a) => a.challenge.word.id));
  }

  getById(id) {
    return this.asteroids.find((a) => a.id === id && !a.destroyed) || null;
  }

  getTargetableAsteroids() {
    return this.asteroids.filter((a) => !a.destroyed && (a.hp - a.pendingHits) > 0);
  }

  getSelectedAsteroid() {
    const current = this.asteroids.find(
      (a) => a.id === this.selectedId && !a.destroyed && (a.hp - a.pendingHits) > 0
    );
    if (current) return current;
    return this.autoSelectNearest();
  }

  getNextUpcomingAsteroid(excludeId = this.selectedId) {
    const candidates = this.getTargetableAsteroids().filter((a) => a.id !== excludeId);
    if (candidates.length === 0) return null;
    candidates.sort((a, b) => {
      const scoreA = a.container.y + (a.type.key === 'fast' ? 40 : 0);
      const scoreB = b.container.y + (b.type.key === 'fast' ? 40 : 0);
      return scoreB - scoreA;
    });
    return candidates[0];
  }

  selectAsteroid(id) {
    const target = this.asteroids.find(
      (a) => a.id === id && !a.destroyed && (a.hp - a.pendingHits) > 0
    );
    if (!target) return null;
    this.selectedId = target.id;
    this._refreshReticles();
    if (this.onSelectChange) this.onSelectChange(target);
    return target;
  }

  autoSelectNearest() {
    const candidates = this.getTargetableAsteroids();
    if (candidates.length === 0) {
      if (this.selectedId !== null) {
        this.selectedId = null;
        this._refreshReticles();
        if (this.onSelectChange) this.onSelectChange(null);
      }
      return null;
    }

    // Prioritize nearest to defense line (largest y); tie-break with Fast asteroids
    candidates.sort((a, b) => {
      const scoreA = a.container.y + (a.type.key === 'fast' ? 40 : 0);
      const scoreB = b.container.y + (b.type.key === 'fast' ? 40 : 0);
      return scoreB - scoreA;
    });

    const chosen = candidates[0];
    const changed = this.selectedId !== chosen.id;
    this.selectedId = chosen.id;
    this._refreshReticles();
    if (changed && this.onSelectChange) this.onSelectChange(chosen);
    return chosen;
  }

  cycleTarget() {
    const candidates = this.getTargetableAsteroids().sort((a, b) => a.container.x - b.container.x);
    if (candidates.length <= 1) return this.getSelectedAsteroid();
    const idx = candidates.findIndex((a) => a.id === this.selectedId);
    const next = candidates[(idx + 1) % candidates.length];
    return this.selectAsteroid(next.id);
  }

  spawn({
    typeKey = 'NORMAL',
    difficulties = null,
    topics = null,
    direction = 'mixed',
    speed = 40,
    customHp = null,
    practiceMissedOnly = false,
    onlyWordIds = null
  } = {}) {
    const type = ASTEROID_TYPES[typeKey] || ASTEROID_TYPES.NORMAL;
    const isGolden = type.key === 'golden';

    // Golden asteroids pick harder vocabulary when available
    const effectiveDifficulties = isGolden
      ? ['B1', 'B2']
      : difficulties;

    const word = this.vocab.pickWord({
      difficulties: effectiveDifficulties,
      topics,
      excludeIds: this.getActiveWordIds(),
      preferMissed: true,
      practiceMissedOnly,
      onlyWordIds
    });

    const challenge = this.vocab.createChallenge(word, direction);
    const width = this.scene.scale.width;
    const margin = Math.min(130, Math.max(78, width * 0.14));

    let spawnX = width * 0.5;
    if (type.key !== 'boss') {
      // Try up to 8 candidate X positions to minimize horizontal overlap with nearby asteroids
      let bestX = Phaser.Math.Between(margin, Math.max(margin + 10, width - margin));
      let bestMinDist = -1;
      for (let attempt = 0; attempt < 8; attempt++) {
        const candidateX = Phaser.Math.Between(margin, Math.max(margin + 10, width - margin));
        let minDist = 9999;
        for (const existing of this.asteroids) {
          if (existing.destroyed) continue;
          if (existing.container.y < 230) {
            minDist = Math.min(minDist, Math.abs(candidateX - existing.container.x));
          }
        }
        if (minDist > bestMinDist) {
          bestMinDist = minDist;
          bestX = candidateX;
        }
      }
      spawnX = bestX;
    }

    const startY = type.key === 'boss' ? -80 : -52;
    const hp = customHp ?? type.hp;
    const id = this.nextId++;

    const container = this.scene.add.container(spawnX, startY);
    container.setDepth(type.key === 'boss' ? 18 : 15);

    // Reticle behind sprite
    const reticle = this.scene.add.image(0, 0, 'orbit_reticle');
    reticle.setScale(type.scale * 0.98);
    reticle.setVisible(false);
    container.add(reticle);

    // Main asteroid sprite
    const sprite = this.scene.add.image(0, 0, `orbit_asteroid_${type.key}`);
    sprite.setScale(type.scale * (width < 520 ? 0.82 : 0.94));
    container.add(sprite);

    // Label card positioned cleanly below the asteroid center for maximum legibility
    const cardY = type.key === 'boss' ? 68 : 48;
    const cardBg = this.scene.add.graphics();
    container.add(cardBg);

    const badgeText = this.scene.add.text(0, cardY - 19, '', {
      fontFamily: 'Nunito, "Segoe UI", sans-serif',
      fontSize: '10px',
      fontStyle: 'bold',
      color: '#93a17e'
    }).setOrigin(0.5);
    container.add(badgeText);

    const promptText = this.scene.add.text(0, cardY + 1, '', {
      fontFamily: 'Nunito, "Segoe UI", sans-serif',
      fontSize: width < 520 ? '14px' : '16px',
      fontStyle: 'bold',
      color: '#486d59',
      align: 'center'
    }).setOrigin(0.5);
    container.add(promptText);

    const hintText = this.scene.add.text(0, cardY + 21, '', {
      fontFamily: 'Nunito, "Segoe UI", sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#579b79',
      align: 'center'
    }).setOrigin(0.5);
    hintText.setVisible(false);
    container.add(hintText);

    // HP Bar (visible for Armored and Boss)
    const hpBg = this.scene.add.graphics();
    const hpFill = this.scene.add.graphics();
    container.add(hpBg);
    container.add(hpFill);

    const asteroid = {
      id,
      type,
      hp,
      maxHp: hp,
      pendingHits: 0,
      destroyed: false,
      hasMissed: false,
      hintLevel: 0,
      hintDisplay: '',
      challenge,
      direction,
      difficulties: effectiveDifficulties,
      topics,
      practiceMissedOnly,
      onlyWordIds,
      speed: speed * type.speedMultiplier,
      rotSpeed: type.key === 'fast' || type.key === 'boss' ? 0 : Phaser.Math.FloatBetween(-0.45, 0.45),
      wobblePhase: Math.random() * Math.PI * 2,
      container,
      sprite,
      reticle,
      cardBg,
      badgeText,
      promptText,
      hintText,
      hpBg,
      hpFill,
      cardY,
      radius: (type.key === 'boss' ? 62 : 38) * (width < 520 ? 0.85 : 1)
    };

    // Click / tap anywhere on asteroid or its text card to target it (using a centered Zone avoids container-origin offset issues)
    const hitW = type.key === 'boss' ? 210 : 168;
    const hitH = type.key === 'boss' ? 190 : 148;
    const hitZone = this.scene.add.zone(0, 18, hitW, hitH).setInteractive({ useHandCursor: true });
    container.add(hitZone);
    hitZone.on('pointerdown', () => {
      if (!asteroid.destroyed && (asteroid.hp - asteroid.pendingHits) > 0) {
        this.selectAsteroid(asteroid.id);
        if (this.onUserClickSelect) this.onUserClickSelect(asteroid);
      }
    });

    this.asteroids.push(asteroid);
    this._redrawCard(asteroid);
    this._redrawHpBar(asteroid);

    if (!this.selectedId) {
      this.autoSelectNearest();
    } else {
      this._refreshReticles();
    }

    return asteroid;
  }

  _redrawCard(asteroid) {
    const isSelected = asteroid.id === this.selectedId;
    const badgeParts = [asteroid.challenge.modeBadge === 'MISSING' ? 'ĐIỀN CHỮ' : asteroid.challenge.modeBadge];
    if (asteroid.type.badge) badgeParts.push(({armored:'GIÁP',golden:'VÀNG +35',fast:'NHANH',boss:'BOSS'})[asteroid.type.key]);
    if (asteroid.maxHp > 1) badgeParts.push(`HP ${asteroid.hp}/${asteroid.maxHp}`);
    asteroid.badgeText.setText(badgeParts.join(' • '));
    asteroid.promptText.setWordWrapWidth(Math.min(230, this.scene.scale.width - 64), true);
    asteroid.promptText.setText(asteroid.challenge.prompt);
    asteroid.promptText.y = asteroid.cardY + Math.max(0, (asteroid.promptText.height - 22) / 2);

    const hasHint = Boolean(asteroid.hintDisplay);
    asteroid.hintText.setVisible(hasHint);
    if (hasHint) {
      asteroid.hintText.setWordWrapWidth(Math.min(230, this.scene.scale.width - 64), true);
      asteroid.hintText.setText(asteroid.hintDisplay);
      asteroid.hintText.y = asteroid.promptText.y + asteroid.promptText.height / 2 + 13;
    }

    const contentWidth = Math.max(
      asteroid.promptText.width,
      asteroid.badgeText.width,
      hasHint ? asteroid.hintText.width : 0,
      96
    );
    const padX = 16;
    const cardW = Math.min(270, this.scene.scale.width - 28, contentWidth + padX * 2);
    const cardH = 22 + asteroid.badgeText.height + asteroid.promptText.height + (hasHint ? asteroid.hintText.height + 7 : 0);
    asteroid.cardWidth = cardW;
    asteroid.container.x = Phaser.Math.Clamp(asteroid.container.x, cardW / 2 + 10, this.scene.scale.width - cardW / 2 - 10);
    const topY = asteroid.cardY - 28;

    const g = asteroid.cardBg;
    g.clear();
    g.fillStyle(isSelected ? 0xeff8e9 : 0xfffefa, .98);
    g.fillRoundedRect(-cardW / 2, topY, cardW, cardH, 10);

    const borderColor = isSelected
      ? 0x76b69a
      : 0xd6e3cd;
    g.lineStyle(isSelected ? 2.5 : 1.5, borderColor, isSelected ? 1 : 0.78);
    g.strokeRoundedRect(-cardW / 2, topY, cardW, cardH, 10);
  }

  _redrawHpBar(asteroid) {
    asteroid.hpBg.clear();
    asteroid.hpFill.clear();
    if (asteroid.maxHp <= 1) return;

    const barW = asteroid.type.key === 'boss' ? 124 : 74;
    const barH = asteroid.type.key === 'boss' ? 10 : 7;
    const y = asteroid.type.key === 'boss' ? -72 : -50;
    const ratio = Math.max(0, asteroid.hp / asteroid.maxHp);

    asteroid.hpBg.fillStyle(0xe6ddcc, 0.9);
    asteroid.hpBg.fillRoundedRect(-barW / 2 - 2, y - 2, barW + 4, barH + 4, 4);

    const color = asteroid.type.key === 'boss' ? 0xd89a73 : 0xa990c9;
    asteroid.hpFill.fillStyle(color, 1);
    if (ratio > 0) {
      asteroid.hpFill.fillRoundedRect(-barW / 2, y, barW * ratio, barH, 3);
    }
  }

  _refreshReticles() {
    this.asteroids.forEach((a) => {
      if (a.destroyed) return;
      const selected = a.id === this.selectedId;
      a.reticle.setVisible(selected);
      a.container.setDepth(selected ? 22 : a.type.key === 'boss' ? 18 : 15);
      this._redrawCard(a);
    });
  }

  applyHintToSelected() {
    const target = this.getSelectedAsteroid();
    if (!target) return null;
    // If the player already answered incorrectly, using a hint reveals the correct answer directly;
    // otherwise first hint reveals a partial clue and second hint reveals the full answer.
    target.hintLevel = target.hasMissed ? 2 : Math.min(2, target.hintLevel + 1);
    const result = this.vocab.applyHint(target.challenge, target.hintLevel);
    target.hintDisplay = result.text;
    this._redrawCard(target);
    if (this.onSelectChange) this.onSelectChange(target);
    return { asteroid: target, ...result };
  }

  /**
   * Reserves an incoming missile hit on the target asteroid so duplicate lethal
   * missiles cannot be fired at the same asteroid. If the asteroid has >1 HP
   * remaining after this hit, immediately assigns a fresh vocabulary challenge.
   */
  reserveHit(asteroid) {
    if (!asteroid || asteroid.destroyed) return null;
    if (asteroid.hp - asteroid.pendingHits <= 0) return null;

    const solvedChallenge = asteroid.challenge;
    asteroid.pendingHits += 1;
    const remainingAfterPending = asteroid.hp - asteroid.pendingHits;
    const isLethal = remainingAfterPending <= 0;

    if (!isLethal) {
      // Immediately assign next vocabulary challenge for multi-HP armored/boss asteroids
      const exclude = this.getActiveWordIds();
      exclude.add(solvedChallenge.word.id);
      const nextWord = this.vocab.pickWord({
        difficulties: asteroid.difficulties,
        topics: asteroid.topics,
        excludeIds: exclude,
        preferMissed: true,
        practiceMissedOnly: asteroid.practiceMissedOnly,
        onlyWordIds: asteroid.onlyWordIds
      });
      asteroid.challenge = this.vocab.createChallenge(nextWord, asteroid.direction);
      asteroid.hintLevel = 0;
      asteroid.hintDisplay = '';
      asteroid.hasMissed = false;
      this._redrawCard(asteroid);
      if (this.onSelectChange) this.onSelectChange(asteroid);
    } else {
      // Visual lock-on tint indicating incoming lethal missile
      asteroid.sprite.setTint(0x7dd3fc);
      if (this.selectedId === asteroid.id) {
        this.selectedId = null;
        this.autoSelectNearest();
      }
    }

    return { isLethal, solvedChallenge };
  }

  applyImpact(asteroidId, { fromBomb = false } = {}) {
    const asteroid = this.getById(asteroidId);
    if (!asteroid) return null;

    asteroid.hp = Math.max(0, asteroid.hp - 1);
    if (!fromBomb) {
      asteroid.pendingHits = Math.max(0, asteroid.pendingHits - 1);
    }

    if (asteroid.hp <= 0) {
      const snapshot = {
        id: asteroid.id,
        x: asteroid.container.x,
        y: asteroid.container.y,
        type: asteroid.type,
        challenge: asteroid.challenge,
        hasMissed: asteroid.hasMissed
      };
      this.destroyAsteroid(asteroid);
      return { destroyed: true, ...snapshot };
    }

    // Survived hit (Armored / Boss): flash & update HP bar
    this._redrawHpBar(asteroid);
    this._redrawCard(asteroid);
    this.scene.tweens.add({
      targets: asteroid.sprite,
      scaleX: asteroid.sprite.scaleX * 1.15,
      scaleY: asteroid.sprite.scaleY * 1.15,
      duration: 85,
      yoyo: true
    });
    asteroid.sprite.setTint(0xfca5a5);
    this.scene.time.delayedCall(120, () => {
      if (!asteroid.destroyed && asteroid.sprite) {
        asteroid.sprite.clearTint();
      }
    });

    return {
      destroyed: false,
      id: asteroid.id,
      x: asteroid.container.x,
      y: asteroid.container.y,
      type: asteroid.type,
      remainingHp: asteroid.hp
    };
  }

  destroyAsteroid(asteroid) {
    if (!asteroid || asteroid.destroyed) return;
    asteroid.destroyed = true;
    const wasSelected = this.selectedId === asteroid.id;
    asteroid.container?.destroy(true);
    this.asteroids = this.asteroids.filter((a) => a.id !== asteroid.id);
    if (wasSelected) {
      this.selectedId = null;
      this.autoSelectNearest();
    }
  }

  update(dtSec, { slowFactor = 1, defenseLineY, shipX, shipY, shipRadius = 34, reducedAnimations = false }) {
    const breaches = [];

    for (let i = this.asteroids.length - 1; i >= 0; i--) {
      const a = this.asteroids[i];
      if (a.destroyed) continue;

      a.container.y += a.speed * slowFactor * dtSec;

      if (!reducedAnimations) {
        if (a.rotSpeed !== 0) {
          a.sprite.rotation += a.rotSpeed * dtSec;
        }
        if (a.reticle.visible) {
          a.reticle.rotation += 1.2 * dtSec;
        }
        if (a.type.key === 'boss') {
          a.wobblePhase += dtSec * 1.1;
          const halfW = this.scene.scale.width * 0.5;
          const amp = Math.min(130, this.scene.scale.width * 0.2);
          a.container.x = halfW + Math.sin(a.wobblePhase) * amp;
          const margin = (a.cardWidth || 200) / 2 + 10;
          a.container.x = Phaser.Math.Clamp(a.container.x, margin, this.scene.scale.width - margin);
        }
      }

      // Check collision with spaceship
      const dx = a.container.x - shipX;
      const dy = a.container.y - shipY;
      const dist = Math.hypot(dx, dy);
      if (dist <= a.radius + shipRadius) {
        breaches.push({
          reason: 'ship',
          x: a.container.x,
          y: a.container.y,
          type: a.type,
          challenge: a.challenge
        });
        this.destroyAsteroid(a);
        continue;
      }

      // Check crossing defense line
      if (a.container.y + a.radius * 0.55 >= defenseLineY) {
        breaches.push({
          reason: 'line',
          x: a.container.x,
          y: a.container.y,
          type: a.type,
          challenge: a.challenge
        });
        this.destroyAsteroid(a);
      }
    }

    if (!this.selectedId && this.asteroids.length > 0) {
      this.autoSelectNearest();
    }

    return breaches;
  }

  reclampToBounds(width) {
    const margin = Math.min(110, Math.max(64, width * 0.12));
    this.asteroids.forEach((a) => {
      if (a.destroyed) return;
      a.container.x = Phaser.Math.Clamp(a.container.x, margin, Math.max(margin + 10, width - margin));
      this._redrawCard(a);
    });
  }
}
