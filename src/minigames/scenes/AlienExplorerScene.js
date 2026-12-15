import Phaser from 'phaser';
import { buildExplorerZones, explorerResult, nearbyQuestItem } from '../ExplorerGame.js';
import { explorerLayout } from '../explorerLayout.js';

// Each island gets the whole play area. The second opens after three finds.
export class AlienExplorerScene extends Phaser.Scene {
  constructor() { super({ key: 'AlienExplorerScene' }); }
  init(data = {}) { this.session = data.session; }

  create() {
    this.storage = this.registry.get('storage');
    this.audio = this.registry.get('audio');
    this.eventBus = this.registry.get('events');
    this.miniGames = this.registry.get('miniGames');
    this.zones = buildExplorerZones(this.registry.get('vocab'));
    Object.assign(this, { currentZoneIdx: 0, currentQuestIdx: 0, zone2Unlocked: false,
      bonusCrystalCollected: false, startedAt: performance.now(), score: 0,
      correctCount: 0, incorrectCount: 0, learnedWords: new Map(), missedWords: new Map(),
      isEnded: false, wrongCooldownMs: 0, worldObjects: [], walkTarget: null, touchDir: { x: 0, y: 0 } });
    this.cameras.main.setBackgroundColor('#f7faf2');
    this.terrainGfx = this.add.graphics().setDepth(0);
    this._createPlayer();
    this._loadIsland();
    this._setupControls();
    this.scale.on('resize', this._handleResize, this);
    this.events.once('shutdown', () => this.scale.off('resize', this._handleResize, this));
    this._emitExplorerState('Tìm đồ vật theo lời nhắn của người bạn đồng hành.');
  }

  _loadIsland() {
    this.worldObjects.forEach(item => item.container.destroy(true));
    this.worldObjects = [];
    this.walkTarget = null;
    this.bonusCrystal?.destroy(true);
    this.bonusCrystal = null;
    this.zones[this.currentZoneIdx].objects.forEach((data, index) => this._createWorldObject(data, index));
    if (this.currentZoneIdx === 1 && !this.bonusCrystalCollected) {
      const diamond = this.add.graphics();
      const points = [{ x: 0, y: -21 }, { x: 15, y: 0 }, { x: 0, y: 22 }, { x: -15, y: 0 }];
      diamond.fillStyle(0xf8d576).lineStyle(2, 0xdcb756).fillPoints(points, true).strokePoints(points, true);
      diamond.lineStyle(1.5, 0xffedb3).lineBetween(-14, 0, 14, 0).lineBetween(0, -19, 0, 20);
      this.bonusCrystal = this.add.container(0, 0, [this.add.ellipse(0, 26, 33, 9, 0xd9cdb0, .5), diamond]).setDepth(8);
    }
    this._handleResize(true);
  }

  _drawTerrain() {
    const { left, right, top, bottom } = this.layout;
    const width = right - left, height = bottom - top, violet = this.currentZoneIdx === 1;
    const g = this.terrainGfx.clear();
    g.fillStyle(violet ? 0xe5dded : 0xd6e7cc).fillRoundedRect(left, top + 7, width, height, 35);
    g.fillStyle(violet ? 0xf0eaf6 : 0xeaf3df).fillRoundedRect(left, top, width, height, 35);
    g.lineStyle(2, violet ? 0xe0d6eb : 0xdce9cf).strokeRoundedRect(left, top, width, height, 35);
    for (let i = 0; i < 9; i++) {
      const x = left + width * (.08 + (i % 5) * .19), y = top + height * (.09 + Math.floor(i / 5) * .83);
      g.fillStyle(violet ? 0xe1d5ed : 0xd7e8c7, .65).fillEllipse(x, y, 46, 20);
      g.lineStyle(2, violet ? 0xc5b0d7 : 0xb4d09e, .8);
      g.lineBetween(x - 5, y, x - 8, y - 7).lineBetween(x, y + 1, x + 2, y - 8).lineBetween(x + 5, y, x + 8, y - 5);
    }
    for (let x = left + 30; x < right - 20; x += 18) {
      g.fillStyle(violet ? 0xe2d8eb : 0xd9e8ca, .9).fillCircle(x, top + height * .5 + Math.sin(x / 90) * 8, 3);
    }
    g.lineStyle(2, 0xe4ebda).strokeCircle(right - 27, top - 20, 10);
    g.lineBetween(right - 44, top - 18, right - 10, top - 24);
  }

  _createWorldObject(data, index) {
    const violet = this.currentZoneIdx === 1;
    const shadow = this.add.ellipse(0, 30, 64, 15, violet ? 0xd3c5df : 0xc7dcb7, .65);
    const ring = this.add.circle(0, 0, 31, 0xfffefa).setStrokeStyle(2, violet ? 0xdacde7 : 0xd0e2c3);
    const art = this.add.text(0, -1, data.icon, { fontSize: '34px' }).setOrigin(.5);
    const hit = this.add.zone(0, 0, 68, 70).setInteractive({ useHandCursor: true });
    const container = this.add.container(0, 0, [shadow, ring, art, hit]).setDepth(10);
    const item = { container, ring, word: data.word, zoneId: this.currentZoneIdx + 1, collected: false, index };
    hit.on('pointerover', () => ring.setStrokeStyle(3, 0xe4ba67));
    hit.on('pointerout', () => ring.setStrokeStyle(2, violet ? 0xdacde7 : 0xd0e2c3));
    hit.on('pointerdown', () => {
      if (!this.isEnded && !item.collected) this.walkTarget = { x: container.x, y: container.y, interactItem: item };
    });
    this.worldObjects.push(item);
  }

  _createPlayer() {
    const g = this.add.graphics();
    g.fillStyle(0x9ebda8, .3).fillEllipse(0, 30, 39, 12);
    g.fillStyle(0x78bda9).fillRoundedRect(-23, -7, 46, 29, 10);
    g.fillStyle(0xfffefa).lineStyle(2, 0x95bba8);
    g.fillRoundedRect(-14, -4, 28, 31, 9).strokeRoundedRect(-14, -4, 28, 31, 9);
    g.fillStyle(0xe9b85a).fillRoundedRect(-14, 22, 12, 10, 4).fillRoundedRect(3, 22, 12, 10, 4);
    g.fillStyle(0xfffefa).fillCircle(0, -14, 21).strokeCircle(0, -14, 21);
    g.fillStyle(0x419f93).fillRoundedRect(-14, -25, 28, 19, 8);
    g.fillStyle(0xc5eee2).fillRoundedRect(-10, -22, 11, 4, 2);
    g.fillStyle(0xe8b65b).fillCircle(4, 9, 3);
    this.player = this.add.container(0, 0, [g]).setDepth(20);
    this.playerSpeed = 265;
  }

  _setupControls() {
    this.keys = this.input.keyboard.addKeys({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT', w: 'W', a: 'A', s: 'S', d: 'D' }, false);
    this.input.on('pointerdown', (pointer, over) => {
      if (this.isEnded || over?.length || pointer.y < this.layout.top || pointer.y > this.layout.bottom) return;
      this.walkTarget = { x: pointer.x, y: pointer.y, interactItem: null };
    });
  }

  setTouchDirection(x, y) {
    this.touchDir = { x, y };
    if (x || y) this.walkTarget = null;
  }

  _handleResize(resetPlayer = false) {
    if (!this.player) return;
    const previous = this.layout;
    const ratio = previous && { x: (this.player.x - previous.left) / (previous.right - previous.left), y: (this.player.y - previous.top) / (previous.bottom - previous.top) };
    this.layout = explorerLayout(this.scale.width, this.scale.height);
    this._drawTerrain();
    this.worldObjects.forEach(item => {
      if (!item.collected) { const p = this.layout.objects[item.index]; item.container.setPosition(p.x, p.y); }
    });
    this.bonusCrystal?.setPosition(this.layout.crystal.x, this.layout.crystal.y);
    if (resetPlayer === true || !ratio) this.player.setPosition(this.layout.player.x, this.layout.player.y);
    else this.player.setPosition(this.layout.left + ratio.x * (this.layout.right - this.layout.left), this.layout.top + ratio.y * (this.layout.bottom - this.layout.top));
    this.walkTarget = null;
  }

  _getCurrentQuest() { return this.zones[this.currentZoneIdx]?.quests[this.currentQuestIdx] || null; }

  _interactWithItem(item) {
    if (!item || item.collected || this.isEnded) return;
    const quest = this._getCurrentQuest();
    if (!quest) return;
    if (item.word.id === quest.word.id) {
      item.collected = true;
      this.walkTarget = null;
      this.correctCount++;
      this.score += 150;
      this.learnedWords.set(item.word.id, item.word);
      this.storage.recordWordAttempt(item.word.id, true);
      this.audio.playCorrect(this.correctCount);
      this._celebrate(item.container.x, item.container.y, item.word.en, 0x65b795);
      item.container.destroy(true);
      this.currentQuestIdx++;
      if (this.currentQuestIdx === 3) {
        if (this.currentZoneIdx === 1) { this._finishExplorerLevel(); return; }
        this.zone2Unlocked = true; this.currentZoneIdx = 1; this.currentQuestIdx = 0;
        this.audio.playWaveClear();
        this._loadIsland();
        this._emitExplorerState('Đã mở Crystal Canyon! Tìm thêm 3 đồ vật và một tinh thể thưởng.');
      } else this._emitExplorerState(`Tìm đúng rồi! ${item.word.en} là ${item.word.vi}.`);
    } else if (this.wrongCooldownMs <= 0) {
      this.walkTarget = null;
      this.wrongCooldownMs = 900;
      this.incorrectCount++;
      this.missedWords.set(quest.word.id, quest.word);
      this.storage.recordWordAttempt(quest.word.id, false);
      this.audio.playIncorrect();
      this._emitExplorerState(`Đây là ${item.word.en} (${item.word.vi}). Thử tìm ${quest.word.en} nhé!`);
    }
  }

  _emitExplorerState(feedback = '') {
    const zone = this.zones[this.currentZoneIdx], quest = this._getCurrentQuest();
    this.eventBus.emit('minigame:explorer:state', {
      sessionId: this.session.id, zoneIndex: this.currentZoneIdx, zoneName: zone.name, npcName: zone.npcName,
      questText: quest?.questText || 'Hoàn thành chuyến khám phá!', clueVi: quest?.clueVi || '',
      completed: this.currentZoneIdx * 3 + this.currentQuestIdx, total: 6, score: this.score,
      bonusCrystal: this.bonusCrystalCollected, feedback
    });
  }

  update(_time, delta) {
    if (this.isEnded || !this.layout) return;
    const ms = Math.min(delta, 80), dt = ms / 1000;
    this.wrongCooldownMs = Math.max(0, this.wrongCooldownMs - ms);
    const k = this.keys, area = this.layout;
    const dx = this.touchDir.x + (k.right.isDown || k.d.isDown ? 1 : 0) - (k.left.isDown || k.a.isDown ? 1 : 0);
    const dy = this.touchDir.y + (k.down.isDown || k.s.isDown ? 1 : 0) - (k.up.isDown || k.w.isDown ? 1 : 0);
    if (dx || dy) {
      this.walkTarget = null;
      const length = Math.hypot(dx, dy);
      this.player.x += dx / length * this.playerSpeed * dt;
      this.player.y += dy / length * this.playerSpeed * dt;
    } else if (this.walkTarget) {
      const tx = Phaser.Math.Clamp(this.walkTarget.x, area.left + 26, area.right - 26);
      const ty = Phaser.Math.Clamp(this.walkTarget.y, area.top + 34, area.bottom - 28);
      const distance = Math.hypot(tx - this.player.x, ty - this.player.y);
      if (distance <= 8) {
        const item = this.walkTarget.interactItem;
        this.walkTarget = null;
        if (item) this._interactWithItem(item);
      } else {
        const step = Math.min(distance, this.playerSpeed * dt);
        this.player.x += (tx - this.player.x) / distance * step;
        this.player.y += (ty - this.player.y) / distance * step;
      }
    }
    if (this.isEnded) return;
    this.player.x = Phaser.Math.Clamp(this.player.x, this.layout.left + 26, this.layout.right - 26);
    this.player.y = Phaser.Math.Clamp(this.player.y, this.layout.top + 34, this.layout.bottom - 28);
    // Walking past decoys never counts as an answer; a wrong attempt requires a click.
    const nearby = nearbyQuestItem(this.worldObjects, this._getCurrentQuest(), this.player, this.zone2Unlocked);
    if (nearby) this._interactWithItem(nearby);
    if (this.isEnded) return;
    if (this.bonusCrystal && !this.bonusCrystalCollected && Math.hypot(this.player.x - this.bonusCrystal.x, this.player.y - this.bonusCrystal.y) < 38) {
      this.bonusCrystalCollected = true; this.score += 200;
      this.audio.playPowerUp();
      this._celebrate(this.bonusCrystal.x, this.bonusCrystal.y, '+200', 0xd7ab49);
      this.bonusCrystal.destroy(true); this.bonusCrystal = null;
      this._emitExplorerState('Bạn đã tìm thấy tinh thể! Thêm 200 điểm cho chuyến khám phá.');
    }
  }

  _celebrate(x, y, word, color) {
    for (let i = 0; i < 10; i++) {
      const dot = this.add.circle(x, y, 3, color).setDepth(30), angle = i / 10 * Math.PI * 2;
      this.tweens.add({ targets: dot, x: x + Math.cos(angle) * 47, y: y + Math.sin(angle) * 47, alpha: 0, duration: 450, onComplete: () => dot.destroy() });
    }
    const text = this.add.text(x, y - 28, word, { fontFamily: 'Nunito, sans-serif', fontSize: '16px', fontStyle: 'bold', color: '#3e8c70', backgroundColor: '#fffefa', padding: { x: 10, y: 5 } }).setOrigin(.5).setDepth(32);
    this.tweens.add({ targets: text, y: y - 65, alpha: 0, duration: 850, onComplete: () => text.destroy() });
  }

  _finishExplorerLevel() {
    if (this.isEnded) return;
    this.isEnded = true;
    this.miniGames.finishGame(explorerResult(this));
  }
}
