import { icon as uiIcon } from '../platform/ui.js';
import { mountGameScreen, updateGameProgress } from './gameView.js';
import { explorerView } from './views/explorer.js';
import { MiniGameController } from './MiniGameController.js';
import { pickWords, shuffle } from './wordSelection.js';
import { WORD_ICONS } from './content.js';

export function buildExplorerZones(vocab) {
  const pools = [
    pickWords(vocab, 7, { topics: ['Animals', 'Food', 'Nature'], difficulties: ['A1'] }),
    pickWords(vocab, 7, { topics: ['Animals', 'Food', 'Nature', 'Travel', 'Education'] })
  ];
  return pools.map((pool, index) => {
    const quests = pool.slice(0, 3).map((word) => ({ word, questText: `Find the ${word.en}!`, clueVi: word.vi }));
    return {
      id: index + 1,
      name: ['Emerald Valley', 'Crystal Canyon'][index],
      npcName: ['Scout Zorblax', 'Botanist Lyra'][index],
      quests,
      objects: shuffle(pool).map((word) => ({ word, icon: WORD_ICONS[word.id] || '🌟' }))
    };
  });
}

export function explorerResult(scene) {
  return {
    sessionId: scene.session.id,
    score: scene.score,
    accuracy: Math.round(scene.correctCount / Math.max(1, scene.correctCount + scene.incorrectCount) * 100),
    timeSec: Math.max(1, Math.round((performance.now() - scene.startedAt) / 1000)),
    correctCount: scene.correctCount, incorrectCount: scene.incorrectCount,
    learnedWords: [...scene.learnedWords.values()], missedWords: [...scene.missedWords.values()]
  };
}

export function nearbyQuestItem(objects, quest, player, zone2Unlocked) {
  if (!quest) return null;
  return objects.find((item) => !item.collected &&
    (item.zoneId !== 2 || zone2Unlocked) && item.word.id === quest.word.id &&
    Math.hypot(player.x - item.container.x, player.y - item.container.y) < 42) || null;
}

export class ExplorerGame extends MiniGameController {
  constructor(context) {
    super(context, 'explorer', 'mg-alien-explorer');
    this.screen = mountGameScreen('mg-alien-explorer', 'explorer', explorerView());
    const byId = (id) => document.getElementById(id);
    this.eventBus.on('minigame:explorer:state', (state) => {
      if (!this.session || state.sessionId !== this.session.id) return;
      byId('ex-zone-name').textContent = state.zoneName;
      byId('ex-npc-name').textContent = state.npcName;
      byId('ex-quest-text').textContent = state.questText;
      byId('ex-clue-vi').textContent = state.clueVi ? `Gợi ý: ${state.clueVi}` : '';
      byId('ex-progress').textContent = `${state.completed} / ${state.total}`;
      byId('ex-score').textContent = state.score;
      byId('ex-feedback').textContent = state.feedback;
      byId('ex-zone-step').textContent = `KHU VỰC ${state.zoneIndex + 1} / 2`;
      byId('ex-crystal').innerHTML = `${uiIcon('gem')} ${state.bonusCrystal ? 'Đã tìm thấy tinh thể' : state.zoneIndex === 0 ? 'Tinh thể ở khu vực 2' : 'Tìm tinh thể thưởng'}`;
      byId('ex-crystal').classList.toggle('found', state.bonusCrystal);
      updateGameProgress(this.screen, state.completed, state.total, `${state.completed} / ${state.total}`);
    });
    this.eventBus.on('minigame:explorer:toast', (message) => { if (this.session) byId('ex-feedback').textContent = message; });
    document.querySelectorAll('[data-ex-dir]').forEach((button) => {
      const [x, y] = button.dataset.exDir.split(',').map(Number);
      const move = (event, dx, dy) => {
        event.preventDefault();
        if (this.session) this.game.scene.getScene('AlienExplorerScene').setTouchDirection(dx, dy);
      };
      button.addEventListener('pointerdown', (event) => move(event, x, y));
      for (const name of ['pointerup', 'pointerleave', 'pointercancel']) button.addEventListener(name, (event) => move(event, 0, 0));
    });
  }

  start(session) { this.begin(session); }
}
