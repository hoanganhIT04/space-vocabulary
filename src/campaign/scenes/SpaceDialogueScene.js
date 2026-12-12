import Phaser from 'phaser';
import { TextureGenerator } from '../../managers/TextureGenerator.js';
import { CampaignTextures } from '../CampaignTextures.js';

/**
 * LEVEL 05: SPACE DIALOGUE — Alien Communication Center Phaser Scene.
 * Features Ambassador Vex inside a glowing council hologram chamber that reacts to player replies.
 */
export class SpaceDialogueScene extends Phaser.Scene {
  constructor() {
    super({ key: 'SpaceDialogueScene' });
    this.stars = [];
  }

  init(data = {}) {
    this.level = data.level;
  }

  create() {
    TextureGenerator.generateAll(this);
    CampaignTextures.generateAll(this);

    this.eventBus = this.registry.get('events');
    this.cameras.main.setBackgroundColor('#160a08');
    this.stars = [];

    const { width, height } = this.scale;
    const g = this.add.graphics().setDepth(0);
    g.fillStyle(0x9a3412, 0.24);
    g.fillCircle(width * 0.24, height * 0.3, 220);
    g.fillStyle(0x0ea5e9, 0.16);
    g.fillCircle(width * 0.78, height * 0.65, 220);

    for (let i = 0; i < 65; i++) {
      const s = this.add.image(Phaser.Math.Between(0, width), Phaser.Math.Between(0, height), 'star_dot');
      s.setAlpha(Phaser.Math.FloatBetween(0.2, 0.75)).setScale(0.65);
      this.stars.push({ sprite: s, speed: Phaser.Math.FloatBetween(6, 18) });
    }

    // Ambassador Vex Hologram Pedestal at top-center
    this.holoRing = this.add.ellipse(width * 0.5, 166, 118, 28, 0x38bdf8, 0.22).setDepth(4);
    this.holoRing.setStrokeStyle(2.5, 0x38bdf8, 0.9);

    this.ambassador = this.add.image(width * 0.5, 120, 'alien_npc').setDepth(5).setScale(1.45);
    this.phase = 0;

    this._onMood = ({ mood }) => {
      const map = {
        curious: 0x38bdf8,
        friendly: 0x34d399,
        happy: 0xfacc15,
        serious: 0xfb923c,
        error: 0xfb7185
      };
      const color = map[mood] || 0x38bdf8;
      this.holoRing.setStrokeStyle(3, color, 0.95);
      this.holoRing.setFillStyle(color, 0.24);
      this.tweens.add({
        targets: this.ambassador,
        scaleX: 1.56,
        scaleY: 1.56,
        duration: 140,
        yoyo: true
      });
    };

    this.eventBus.on('campaign:dialogue:mood', this._onMood);
    this.events.once('shutdown', () => {
      this.eventBus.off('campaign:dialogue:mood', this._onMood);
    });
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
    this.phase += dt * 2.1;
    if (this.ambassador) {
      this.ambassador.y = 118 + Math.sin(this.phase) * 6;
    }
  }
}
