import Phaser from 'phaser';
import { TextureGenerator } from '../managers/TextureGenerator.js';
import { CampaignTextures } from '../campaign/CampaignTextures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    TextureGenerator.generateAll(this);
    CampaignTextures.generateAll(this);
    this.scene.start('MenuScene');
  }
}
