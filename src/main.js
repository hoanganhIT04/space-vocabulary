import { SpaceRadioScene } from './minigames/scenes/SpaceRadioScene.js';
import { ListeningGame } from './minigames/ListeningGame.js';
import { AlienExplorerScene } from './minigames/scenes/AlienExplorerScene.js';
import { ExplorerGame } from './minigames/ExplorerGame.js';
import { WordConnectionScene } from './minigames/scenes/WordConnectionScene.js';
import { PairMatchGame } from './minigames/PairMatchGame.js';
import { WordHackerScene } from './minigames/scenes/WordHackerScene.js';
import { WordScrambleGame } from './minigames/WordScrambleGame.js';
import Phaser from 'phaser';
import { StorageManager } from './managers/StorageManager.js';
import { AudioManager } from './managers/AudioManager.js';
import { VocabularyManager } from './managers/VocabularyManager.js';
import { BootScene } from './scenes/BootScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { GameplayScene } from './scenes/GameplayScene.js';
import { GameOverScene } from './scenes/GameOverScene.js';
import { UIManager } from './ui/UIManager.js';

import { MiniGameManager } from './minigames/MiniGameManager.js';
import { MiniGameUIManager } from './minigames/MiniGameUIManager.js';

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
      WordHackerScene,
      WordConnectionScene,
      AlienExplorerScene,
      SpaceRadioScene
    ]
  };

  const game = new Phaser.Game(phaserConfig);
  const miniGames = new MiniGameManager({ game, storage, vocab, audio, eventBus });

  game.registry.set('storage', storage);
  game.registry.set('audio', audio);
  game.registry.set('vocab', vocab);
  game.registry.set('events', eventBus);
  game.registry.set('miniGames', miniGames);

  const ui = new UIManager({ game, storage, vocab, audio, eventBus, miniGames });
  const miniContext = { game, manager: miniGames, storage, vocab, audio, eventBus };
  const miniGameUi = new MiniGameUIManager({ manager: miniGames, storage, audio, eventBus, controllers: [new WordScrambleGame(miniContext), new PairMatchGame(miniContext), new ExplorerGame(miniContext), new ListeningGame(miniContext)] });
  window.__SPACE_VOCAB__ = { game, storage, vocab, audio, ui, miniGames, miniGameUi };
}

window.addEventListener('DOMContentLoaded', initApp);
