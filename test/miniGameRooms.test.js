import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { MiniGameManager } from '../src/minigames/MiniGameManager.js';

function harness() {
  const events = new EventEmitter();
  const starts = [];
  const records = new Map();
  const rooms = ['scramble', 'pairs', 'explorer', 'listening'].map((id) => ({ id, sceneKey: id }));
  const manager = new MiniGameManager({ rooms, eventBus: events, audio: { playVictory() {} },
    game: { scene: { isActive() { return false; }, isPaused() { return false; }, stop() {}, start(...args) { starts.push(args); } } },
    storage: {
      getMiniGameRecord(id) { return records.get(id) || null; },
      recordMiniGameEnd(result) { records.set(result.gameId, result); return result; }
    }
  });
  return { manager, events, starts, records };
}

test('every mini-game room is available without campaign progress', () => {
  const { manager, starts } = harness();
  for (const id of ['listening', 'explorer', 'pairs', 'scramble']) {
    assert.equal(manager.openRoom(id), true);
    assert.equal(manager.startRoom(id), true);
    assert.equal(starts.at(-1)[0], id);
  }
  assert.equal(manager.openRoom('missing'), false);
});

test('leaving a room invalidates old results and a replay gets a new session', () => {
  const { manager, records } = harness();
  manager.startRoom('pairs');
  const previousId = manager.activeSession.id;
  manager.openRoom('explorer');
  assert.equal(manager.finishGame({ sessionId: previousId }), false);
  assert.equal(records.size, 0);
  manager.startRoom('pairs');
  assert.notEqual(manager.activeSession.id, previousId);
});

test('each result is recorded once for the active room, without unlocking another room', () => {
  const { manager, records, events } = harness();
  let results = 0;
  events.on('minigame:result', () => results++);
  manager.startRoom('listening');
  const result = { sessionId: manager.activeSession.id, score: 120 };
  assert.equal(manager.finishGame(result), true);
  assert.equal(manager.finishGame(result), false);
  assert.equal(records.get('listening').score, 120);
  assert.equal(records.size, 1);
  assert.equal(results, 1);
});
