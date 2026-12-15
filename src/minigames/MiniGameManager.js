import { MINI_GAME_ROOMS } from './roomCatalog.js';

export class MiniGameManager {
  constructor({ game, storage, vocab, audio, eventBus, rooms = MINI_GAME_ROOMS }) {
    Object.assign(this, { game, storage, vocab, audio, events: eventBus, rooms });
    this.sessionSequence = 0;
    this.activeSession = null;
  }

  getRoom(id) { return this.rooms.find((room) => room.id === id) || null; }

  leave() {
    this.activeSession = null;
    this.events.emit('minigame:leave');
    for (const key of ['MenuScene', 'GameplayScene', 'GameOverScene', ...this.rooms.map((room) => room.sceneKey)]) {
      if (this.game.scene.isActive(key) || this.game.scene.isPaused(key)) this.game.scene.stop(key);
    }
  }

  openRoom(id) {
    const room = this.getRoom(id);
    if (!room) return false;
    this.leave();
    this.game.scene.start('MenuScene');
    this.events.emit('minigame:room', { room, record: this.storage.getMiniGameRecord(id) });
    return true;
  }

  startRoom(id) {
    const room = this.getRoom(id);
    if (!room) return false;
    this.leave();
    const session = { id: ++this.sessionSequence, room };
    this.activeSession = session;
    this.events.emit('minigame:start', session);
    if (room.renderMode !== 'dom') this.game.scene.start(room.sceneKey, { session });
    return true;
  }

  finishGame(result) {
    const session = this.activeSession;
    if (!session || session.id !== result.sessionId) return false;
    this.leave();
    const record = this.storage.recordMiniGameEnd({ ...result, gameId: session.room.id });
    this.audio.playVictory();
    this.game.scene.start('MenuScene');
    this.events.emit('minigame:result', { ...result, room: session.room, record });
    return true;
  }

  returnHome() {
    this.leave();
    this.game.scene.start('MenuScene');
    this.events.emit('minigame:home');
  }
}
