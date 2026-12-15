import { icon as uiIcon, escapeHtml as uiEscape } from '../platform/ui.js';
import { mountGameScreen, sharedRoomView, sharedResultView } from './gameView.js';
export class MiniGameUIManager {
  constructor({ manager, storage, audio, eventBus, controllers }) {
    Object.assign(this, { manager, storage, audio });
    this.controllers = new Map(controllers.map((controller) => [controller.id, controller]));
    this.roomScreen = mountGameScreen('screen-mini-room', '', sharedRoomView());
    this.resultScreen = mountGameScreen('screen-mini-result', '', sharedResultView());
    const byId = (id) => document.getElementById(id);
    this.roomTitle = byId('room-title');
    this.roomDescription = byId('room-description');
    this.roomInstructions = byId('room-instructions');
    this.roomMeta = byId('room-meta');
    this.roomRecord = byId('room-record');
    this.startButton = byId('btn-room-start');
    this.startButton.addEventListener('click', () => { this.audio.playClick(); this.manager.startRoom(this.roomId); });
    byId('btn-result-replay').addEventListener('click', () => { this.audio.playClick(); this.manager.startRoom(this.roomId); });
    byId('btn-result-room').addEventListener('click', () => { this.audio.playClick(); this.manager.openRoom(this.roomId); });
    document.querySelectorAll('[data-mini-home]').forEach((button) => {
      button.addEventListener('click', () => { this.audio.playClick(); this.manager.returnHome(); });
    });
    eventBus.on('minigame:leave', () => {
      this.roomScreen.classList.add('hidden');
      this.resultScreen.classList.add('hidden');
      for (const controller of this.controllers.values()) controller.stop();
      window.speechSynthesis?.cancel();
    });
    eventBus.on('minigame:room', ({ room, record }) => this.showRoom(room, record));
    eventBus.on('minigame:start', (session) => {
      this.roomId = session.room.id;
      this.controllers.get(session.room.id).start(session);
    });
    eventBus.on('minigame:result', (result) => this.showResult(result));
  }

  showRoom(room, record) {
    this.roomId = room.id;
    this.roomScreen.dataset.game = room.id;
    document.getElementById('room-art').innerHTML = uiIcon(room.icon);
    this.roomTitle.textContent = room.name;
    this.roomDescription.textContent = room.description;
    this.roomMeta.textContent = room.roundSummary;
    this.roomInstructions.textContent = room.instructions;
    this.roomRecord.textContent = record
      ? `Đã chơi ${record.plays} lượt · Điểm cao: ${record.bestScore} · Chính xác tốt nhất: ${record.bestAccuracy}%`
      : 'Chưa có lượt chơi · Vào chơi ngay, không cần mở khóa';
    const unsupported = room.requiresAudio && !('speechSynthesis' in window);
    this.startButton.disabled = Boolean(unsupported);
    this.startButton.innerHTML = unsupported ? 'Trình duyệt chưa hỗ trợ giọng đọc' : `Bắt đầu chơi ${uiIcon('arrow')}`;
    this.roomScreen.classList.remove('hidden');
  }

  showResult(result) {
    this.roomId = result.room.id;
    this.resultScreen.dataset.game = result.room.id;
    const byId = (id) => document.getElementById(id);
    byId('mini-result-title').textContent = `Hoàn thành ${result.room.name}`;
    byId('mini-result-score').textContent = result.score.toLocaleString();
    byId('mini-result-accuracy').textContent = `${result.accuracy}%`;
    byId('mini-result-time').textContent = `${result.timeSec}s`;
    byId('mini-result-correct').textContent = result.correctCount;
    byId('mini-result-incorrect').textContent = result.incorrectCount;
    byId('mini-result-best').textContent = result.record.bestScore.toLocaleString();
    const missedIds = new Set((result.missedWords || []).map((word) => word.id));
    const words = new Map([...(result.learnedWords || []), ...(result.missedWords || [])].map((word) => [word.id, word]));
    const list = byId('mini-result-words');
    list.replaceChildren();
    for (const word of words.values()) {
      const item = document.createElement('div');
      item.className = 'gx-vocab-chip';
      const status = missedIds.has(word.id) ? 'Cần ôn lại' : 'Đã luyện tập';
      item.textContent = `${word.en} — ${word.vi} · ${status}`;
      list.appendChild(item);
    }
    this.resultScreen.classList.remove('hidden');
  }
}
