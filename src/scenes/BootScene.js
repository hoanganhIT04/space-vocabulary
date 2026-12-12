import Phaser from 'phaser';
import { TextureGenerator } from '../managers/TextureGenerator.js';
import { MiniGameTextures } from '../minigames/MiniGameTextures.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: 'BootScene' });
  }

  create() {
    TextureGenerator.generateAll(this);
    MiniGameTextures.generateAll(this);
    this.scene.start('MenuScene');
  }
}
