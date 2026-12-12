import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { CampaignTextures } from '../CampaignTextures.js';

/**
 * LEVEL 03: ALIEN EXPLORER — Unknown Alien Planet (Playable 2D Top-Down Exploration!)
 *
 * Player walks an Explorer Astronaut around a 2-zone alien terrain (Emerald Valley & Crystal Canyon),
 * receives English quests from Alien NPCs ("Find the apple!"), avoids decoy objects,
 * unlocks Zone 2 after completing Zone 1's quests, and can find a hidden bonus Star Crystal.
 */
export class AlienExplorerScene extends Phaser.Scene {
  constructor() {
    super({ key: 'AlienExplorerScene' });
  }

  init(data = {}) {
    this.level = data.level;
  }

  create() {
    TextureGenerator.generateAll(this);
    CampaignTextures.generateAll(this);

    this.storage = this.registry.get('storage');
    this.audio = this.registry.get('audio');
    this.eventBus = this.registry.get('events');
    this.campaign = this.registry.get('campaign');

    this.cameras.main.setBackgroundColor('#051a14');

    this.zones = this.campaign.levels.buildAlienExplorerZones();
    this.currentZoneIdx = 0; // 0 = Emerald Valley, 1 = Crystal Canyon
    this.currentQuestIdx = 0;
    this.zone2Unlocked = false;
    this.bonusCrystalCollected = false;

    this.startedAt = performance.now();
    this.score = 0;
    this.correctCount = 0;
    this.incorrectCount = 0;
    this.learnedWords = new Map();
    this.missedWords = new Map();
    this.isEnded = false;
    this.isPaused = false;
    this.wrongCooldownMs = 0;

    this.worldObjects = [];
    this.walkTarget = null;
    this.touchDir = { x: 0, y: 0 };

    this._buildTerrain();
    this._spawnNpcsAndObjects();
    this._createPlayer();
    this._setupControls();

    this.scale.on('resize', this._handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this._handleResize, this);
    });

    this._emitExplorerState('Walk up to (or click) the requested object!');
  }

  _getPlayArea() {
    const w = this.scale.width;
    const h = this.scale.height;
    return {
      left: 36,
      right: Math.max(260, w - 36),
      top: 132,
      bottom: Math.max(320, h - 78),
      midX: w * 0.5
    };
  }

  _buildTerrain() {
    const area = this._getPlayArea();
    const w = this.scale.width;
    const h = this.scale.height;

    this.terrainGfx = this.add.graphics().setDepth(0);
    // Zone 1: Emerald Valley (Left)
    this.terrainGfx.fillStyle(0x064e3b, 0.55);
    this.terrainGfx.fillRoundedRect(area.left, area.top, area.midX - area.left - 8, area.bottom - area.top, 20);
    this.terrainGfx.lineStyle(2, 0x34d399, 0.55);
    this.terrainGfx.strokeRoundedRect(area.left, area.top, area.midX - area.left - 8, area.bottom - area.top, 20);

    // Zone 2: Crystal Canyon (Right)
    this.terrainGfx.fillStyle(0x1e1b4b, 0.58);
    this.terrainGfx.fillRoundedRect(area.midX + 8, area.top, area.right - area.midX - 8, area.bottom - area.top, 20);
    this.terrainGfx.lineStyle(2, 0xa855f7, 0.55);
    this.terrainGfx.strokeRoundedRect(area.midX + 8, area.top, area.right - area.midX - 8, area.bottom - area.top, 20);

    // Subtle alien flora spots
    for (let i = 0; i < 24; i++) {
      this.terrainGfx.fillStyle(i % 2 === 0 ? 0x10b981 : 0x818cf8, 0.18);
      this.terrainGfx.fillCircle(
        Phaser.Math.Between(area.left + 24, area.right - 24),
        Phaser.Math.Between(area.top + 24, area.bottom - 24),
        Phaser.Math.Between(6, 18)
      );
    }

    // Zone headers
    this.add
      .text((area.left + area.midX) * 0.5, area.top + 18, '🌿 ZONE 1: EMERALD VALLEY', {
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#6ee7b7'
      })
      .setOrigin(0.5)
      .setDepth(2);

    this.zone2Header = this.add
      .text((area.midX + area.right) * 0.5, area.top + 18, '🔒 ZONE 2: CRYSTAL CANYON (LOCKED)', {
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#c4b5fd'
      })
      .setOrigin(0.5)
      .setDepth(2);

    // Glowing Laser Barrier between Zone 1 and Zone 2
    this.barrier = this.add.container(area.midX, (area.top + area.bottom) * 0.5).setDepth(12);
    const barH = area.bottom - area.top - 24;
    const barRect = this.add.rectangle(0, 0, 14, barH, 0xa855f7, 0.65);
    barRect.setStrokeStyle(2, 0xfacc15, 0.95);
    const barTxt = this.add
      .text(0, 0, 'LOCKED', {
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fef08a',
        backgroundColor: '#1e1b4b',
        padding: { x: 4, y: 2 }
      })
      .setOrigin(0.5);
    this.barrier.add([barRect, barTxt]);

    // Ambient twinkling stars outside terrain
    for (let i = 0; i < 35; i++) {
      const s = this.add.image(Phaser.Math.Between(0, w), Phaser.Math.Between(0, h), 'star_dot');
      s.setAlpha(0.28).setScale(0.6).setDepth(0);
    }
  }

  _spawnNpcsAndObjects() {
    const area = this._getPlayArea();
    const z1W = area.midX - area.left - 16;
    const z2W = area.right - area.midX - 16;
    const playH = area.bottom - area.top;

    // NPC 1 (Scout Zorblax in Zone 1)
    this.npc1 = this.add.image(area.left + z1W * 0.18, area.top + playH * 0.24, 'alien_npc').setDepth(14);
    this.add
      .text(this.npc1.x, this.npc1.y - 42, 'Scout Zorblax', {
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#6ee7b7',
        backgroundColor: '#022c22cc',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5)
      .setDepth(15);

    // NPC 2 (Botanist Lyra in Zone 2)
    this.npc2 = this.add.image(area.midX + 16 + z2W * 0.82, area.top + playH * 0.24, 'alien_npc').setDepth(14);
    this.npc2.setTint(0xc4b5fd);
    this.add
      .text(this.npc2.x, this.npc2.y - 42, 'Botanist Lyra', {
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ddd6fe',
        backgroundColor: '#1e1b4bcc',
        padding: { x: 6, y: 2 }
      })
      .setOrigin(0.5)
      .setDepth(15);

    // Spawn 7 interactive objects in Zone 1 & 7 in Zone 2 at well-spaced coordinates
    const zone1Slots = [
      [0.24, 0.56], [0.55, 0.26], [0.80, 0.34],
      [0.48, 0.58], [0.80, 0.64], [0.28, 0.84], [0.68, 0.86]
    ];
    const zone2Slots = [
      [0.20, 0.30], [0.50, 0.26], [0.22, 0.58],
      [0.54, 0.54], [0.82, 0.58], [0.30, 0.84], [0.72, 0.84]
    ];

    this.zones[0].objects.forEach((objData, idx) => {
      const [rx, ry] = zone1Slots[idx % zone1Slots.length];
      this._createWorldObject(
        area.left + 12 + z1W * rx,
        area.top + playH * ry,
        objData,
        1
      );
    });

    this.zones[1].objects.forEach((objData, idx) => {
      const [rx, ry] = zone2Slots[idx % zone2Slots.length];
      this._createWorldObject(
        area.midX + 14 + z2W * rx,
        area.top + playH * ry,
        objData,
        2
      );
    });

    // Optional Bonus Star Crystal hidden in Zone 2 corner
    this.bonusCrystal = this.add
      .image(area.right - 44, area.bottom - 44, 'alien_crystal_bonus')
      .setDepth(14)
      .setAlpha(0.45);
  }

  _createWorldObject(x, y, objData, zoneId) {
    const container = this.add.container(x, y).setDepth(13);

    const ring = this.add.circle(0, 0, 26, zoneId === 1 ? 0x10b981 : 0x8b5cf6, 0.22);
    ring.setStrokeStyle(2, zoneId === 1 ? 0x34d399 : 0xc084fc, 0.85);

    const emoji = this.add
      .text(0, -1, objData.icon, {
        fontSize: '28px'
      })
      .setOrigin(0.5);

    container.add([ring, emoji]);
    const hitZone = this.add.zone(0, 0, 62, 62).setInteractive({ useHandCursor: true });
    container.add(hitZone);

    const item = {
      container,
      ring,
      emoji,
      zoneId,
      word: objData.word,
      collected: false
    };

    if (zoneId === 2) {
      container.setAlpha(0.42);
    }

    hitZone.on('pointerdown', () => {
      if (this.isEnded || this.isPaused || item.collected) return;
      if (item.zoneId === 2 && !this.zone2Unlocked) {
        this._spawnFloatingText(x, y - 24, '🔒 Complete Zone 1 first!', '#fde047');
        return;
      }
      // Walk player directly to clicked object and interact on arrival!
      this.walkTarget = { x: item.container.x, y: item.container.y, interactItem: item };
    });

    this.worldObjects.push(item);
  }

  _createPlayer() {
    const area = this._getPlayArea();
    this.player = this.add.image(area.left + 84, (area.top + area.bottom) * 0.5, 'astronaut_explorer');
    this.player.setDepth(20);
    this.playerSpeed = 245;
  }

  _setupControls() {
    this.cursors = this.input.keyboard.addKeys(
      {
        up: Phaser.Input.Keyboard.KeyCodes.UP,
        down: Phaser.Input.Keyboard.KeyCodes.DOWN,
        left: Phaser.Input.Keyboard.KeyCodes.LEFT,
        right: Phaser.Input.Keyboard.KeyCodes.RIGHT
      },
      false
    );
    this.wasd = this.input.keyboard.addKeys(
      {
        up: Phaser.Input.Keyboard.KeyCodes.W,
        down: Phaser.Input.Keyboard.KeyCodes.S,
        left: Phaser.Input.Keyboard.KeyCodes.A,
        right: Phaser.Input.Keyboard.KeyCodes.D
      },
      false
    );

    // Click/tap on empty terrain to walk smoothly there
    this.input.on('pointerdown', (pointer, currentlyOver) => {
      if (this.isEnded || this.isPaused) return;
      if (currentlyOver && currentlyOver.length > 0) return; // Handled by object click
      this.walkTarget = { x: pointer.x, y: pointer.y, interactItem: null };
    });
  }

  setTouchDirection(dx, dy) {
    this.touchDir.x = dx;
    this.touchDir.y = dy;
    if (dx !== 0 || dy !== 0) this.walkTarget = null;
  }

  _handleResize() {
    // Keep player inside valid bounds on resize
    if (!this.player) return;
    const area = this._getPlayArea();
    this.player.x = Phaser.Math.Clamp(this.player.x, area.left + 20, area.right - 20);
    this.player.y = Phaser.Math.Clamp(this.player.y, area.top + 30, area.bottom - 20);
  }

  _getCurrentQuest() {
    const zone = this.zones[this.currentZoneIdx];
    if (!zone) return null;
    return zone.quests[this.currentQuestIdx] || null;
  }

  _interactWithItem(item) {
    if (!item || item.collected || this.isEnded) return;
    const quest = this._getCurrentQuest();
    if (!quest) return;

    if (item.word.id === quest.word.id) {
      // CORRECT OBJECT FOUND!
      item.collected = true;
      this.correctCount += 1;
      this.score += 150;
      this.learnedWords.set(item.word.id, item.word);
      this.storage.recordWordAttempt(item.word.id, true);
      this.audio.playCorrect(this.correctCount);

      this._spawnSparks(item.container.x, item.container.y, 0x34d399);
      this._spawnFloatingText(item.container.x, item.container.y - 26, `✓ ${item.word.en.toUpperCase()}! +150`, '#34d399');
      item.container.destroy(true);

      this.currentQuestIdx += 1;
      if (this.currentQuestIdx >= this.zones[this.currentZoneIdx].quests.length) {
        if (this.currentZoneIdx === 0) {
          // Unlock Zone 2: Crystal Canyon!
          this._unlockZone2();
        } else {
          // All 6 quests completed!
          this._finishExplorerLevel();
          return;
        }
      }
      this._emitExplorerState(`Awesome! Found "${item.word.en}" (${item.word.vi})!`);
    } else if (this.wrongCooldownMs <= 0) {
      // DECOY OBJECT! Give educational feedback and keep exploring!
      this.wrongCooldownMs = 900;
      this.incorrectCount += 1;
      this.missedWords.set(quest.word.id, quest.word);
      this.storage.recordWordAttempt(quest.word.id, false);
      this.audio.playIncorrect();

      this._spawnSparks(item.container.x, item.container.y, 0xfb7185);
      this._spawnFloatingText(item.container.x, item.container.y - 26, `${item.word.en} (${item.word.vi})`, '#fda4af');
      this._emitExplorerState(
        `That’s "${item.word.en}" (${item.word.vi}), not "${quest.word.en}"! Keep exploring!`
      );
    }
  }

  _unlockZone2() {
    this.zone2Unlocked = true;
    this.currentZoneIdx = 1;
    this.currentQuestIdx = 0;
    this.audio.playWaveClear();

    this.tweens.add({
      targets: this.barrier,
      alpha: 0,
      scaleY: 0.1,
      duration: 450,
      onComplete: () => this.barrier.destroy(true)
    });

    this.zone2Header.setText('🔮 ZONE 2: CRYSTAL CANYON (UNLOCKED!)');
    this.worldObjects.forEach((o) => {
      if (o.zoneId === 2 && !o.collected) o.container.setAlpha(1);
    });
    if (this.bonusCrystal) this.bonusCrystal.setAlpha(1);

    this.eventBus.emit('campaign:explorer:toast', '🔓 Crystal Canyon unlocked! Meet Botanist Lyra & find 3 more items!');
  }

  _finishExplorerLevel() {
    this.isEnded = true;
    const timeSec = Math.max(1, Math.round((performance.now() - this.startedAt) / 1000));
    const total = this.correctCount + this.incorrectCount;
    const accuracy = total === 0 ? 100 : Math.round((this.correctCount / total) * 100);

    this.campaign.finishLevel({
      level: this.level,
      victory: true,
      score: this.score + (this.bonusCrystalCollected ? 200 : 0),
      accuracy,
      timeSec,
      optionalMet: this.bonusCrystalCollected,
      correctCount: this.correctCount,
      incorrectCount: this.incorrectCount,
      learnedWords: Array.from(this.learnedWords.values()),
      missedWords: Array.from(this.missedWords.values())
    });
  }

  _emitExplorerState(feedback = '') {
    const zone = this.zones[this.currentZoneIdx];
    const quest = this._getCurrentQuest();
    const totalCompleted = this.currentZoneIdx * 3 + this.currentQuestIdx;
    this.eventBus.emit('campaign:explorer:state', {
      zoneName: zone?.name || '',
      npcName: zone?.npcName || '',
      questText: quest ? quest.questText : 'All quests complete!',
      clueVi: quest ? quest.clueVi : '',
      completed: totalCompleted,
      total: 6,
      score: this.score,
      bonusCrystal: this.bonusCrystalCollected,
      feedback
    });
  }

  update(_time, delta) {
    if (this.isEnded || this.isPaused) return;
    const clampedMs = Math.min(delta, 80);
    const dt = clampedMs / 1000;
    if (this.wrongCooldownMs > 0) this.wrongCooldownMs = Math.max(0, this.wrongCooldownMs - clampedMs);

    const area = this._getPlayArea();
    const maxRight = this.zone2Unlocked ? area.right - 22 : area.midX - 24;

    let dx = this.touchDir.x;
    let dy = this.touchDir.y;
    if (this.cursors.left.isDown || this.wasd.left.isDown) dx -= 1;
    if (this.cursors.right.isDown || this.wasd.right.isDown) dx += 1;
    if (this.cursors.up.isDown || this.wasd.up.isDown) dy -= 1;
    if (this.cursors.down.isDown || this.wasd.down.isDown) dy += 1;

    if (dx !== 0 || dy !== 0) {
      this.walkTarget = null;
      const len = Math.hypot(dx, dy);
      this.player.x += (dx / len) * this.playerSpeed * dt;
      this.player.y += (dy / len) * this.playerSpeed * dt;
    } else if (this.walkTarget) {
      const tx = Phaser.Math.Clamp(this.walkTarget.x, area.left + 22, maxRight);
      const ty = Phaser.Math.Clamp(this.walkTarget.y, area.top + 36, area.bottom - 22);
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, tx, ty);
      if (dist <= 10) {
        const targetItem = this.walkTarget.interactItem;
        this.walkTarget = null;
        if (targetItem) this._interactWithItem(targetItem);
      } else {
        const step = Math.min(dist, this.playerSpeed * dt);
        this.player.x += ((tx - this.player.x) / dist) * step;
        this.player.y += ((ty - this.player.y) / dist) * step;
      }
    }

    this.player.x = Phaser.Math.Clamp(this.player.x, area.left + 22, maxRight);
    this.player.y = Phaser.Math.Clamp(this.player.y, area.top + 36, area.bottom - 22);

    // Proximity collection when walking directly onto a world object
    for (const item of this.worldObjects) {
      if (item.collected) continue;
      if (item.zoneId === 2 && !this.zone2Unlocked) continue;
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, item.container.x, item.container.y);
      if (dist < 42) {
        this._interactWithItem(item);
        if (this.isEnded) return;
      }
    }

    // Check optional Bonus Star Crystal in Zone 2
    if (this.zone2Unlocked && !this.bonusCrystalCollected && this.bonusCrystal) {
      this.bonusCrystal.rotation += 1.6 * dt;
      if (Phaser.Math.Distance.Between(this.player.x, this.player.y, this.bonusCrystal.x, this.bonusCrystal.y) < 40) {
        this.bonusCrystalCollected = true;
        this.score += 200;
        this.audio.playPowerUp();
        this._spawnSparks(this.bonusCrystal.x, this.bonusCrystal.y, 0xfacc15);
        this._spawnFloatingText(this.bonusCrystal.x, this.bonusCrystal.y - 24, '⭐ BONUS CRYSTAL! +200', '#facc15');
        this.bonusCrystal.destroy();
        this.bonusCrystal = null;
        this._emitExplorerState('⭐ Found the hidden Bonus Star Crystal!');
      }
    }
  }

  _spawnSparks(x, y, tint) {
    for (let i = 0; i < 14; i++) {
      const p = this.add.image(x, y, 'spark_pixel').setDepth(28).setTint(tint);
      const a = (i / 14) * Math.PI * 2;
      const d = Phaser.Math.Between(24, 64);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d,
        alpha: 0,
        duration: 320,
        onComplete: () => p.destroy()
      });
    }
  }

  _spawnFloatingText(x, y, text, color) {
    const t = this.add
      .text(x, y, text, {
        fontFamily: '"Space Grotesk", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#022c22',
        strokeThickness: 4
      })
      .setOrigin(0.5)
      .setDepth(32);
    this.tweens.add({
      targets: t,
      y: y - 36,
      alpha: 0,
      duration: 950,
      onComplete: () => t.destroy()
    });
  }
}
