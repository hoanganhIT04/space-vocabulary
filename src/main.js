import Phaser from 'phaser';
import { StorageManager } from './managers/StorageManager.js';
import { AudioManager } from './managers/AudioManager.js';
import { VocabularyManager } from './managers/VocabularyManager.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameplayScene } from './scenes/GameplayScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { UIManager } from './ui/UIManager.js';

// 6-Level Story Campaign: JOURNEY TO THE UNKNOWN
import { CampaignManager } from './campaign/CampaignManager.js';
import { CampaignUIManager } from './campaign/CampaignUIManager.js';
import { CampaignMapScene } from './campaign/scenes/CampaignMapScene.js';
import { WordHackerScene } from './campaign/scenes/WordHackerScene.js';
import { WordConnectionScene } from './campaign/scenes/WordConnectionScene.js';
import { AlienExplorerScene } from './campaign/scenes/AlienExplorerScene.js';
import { SpaceRadioScene } from './campaign/scenes/SpaceRadioScene.js';
import { SpaceDialogueScene } from './campaign/scenes/SpaceDialogueScene.js';
import { VocabularyBossScene } from './campaign/scenes/VocabularyBossScene.js';

function initApp() {
  const storage = new StorageManager();
  const audio = new AudioManager(storage);
  const vocab = new VocabularyManager(storage);
  const eventBus = new Phaser.Events.EventEmitter();

  const phaserConfig = {
    type: Phaser.AUTO,
    parent: 'game-container',
    width: window.innerWidth,
    height: window.innerHeight,
    backgroundColor: '#070a18',
    scale: {
      mode: Phaser.Scale.RESIZE,
      autoCenter: Phaser.Scale.CENTER_BOTH
    },
    render: {
      antialias: true,
      pixelArt: false
    },
    scene: [
      BootScene,
      MenuScene,
      GameplayScene,
      GameOverScene,
      CampaignMapScene,
      WordHackerScene,
      WordConnectionScene,
      AlienExplorerScene,
      SpaceRadioScene,
      SpaceDialogueScene,
      VocabularyBossScene
    ]
  };

  const game = new Phaser.Game(phaserConfig);
  const campaign = new CampaignManager({ game, storage, vocab, audio, eventBus });

  game.registry.set('storage', storage);
  game.registry.set('audio', audio);
  game.registry.set('vocab', vocab);
  game.registry.set('events', eventBus);
  game.registry.set('campaign', campaign);

  const ui = new UIManager({ game, storage, vocab, audio, eventBus, campaign });
  const campaignUi = new CampaignUIManager({
    game,
    campaign,
    storage,
    audio,
    eventBus,
    onExitToMainMenu: () => ui.showScreen('menu')
  });

  window.__SPACE_VOCAB__ = { game, storage, vocab, audio, ui, campaign, campaignUi };
}

window.addEventListener('DOMContentLoaded', initApp);
