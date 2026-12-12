import test from 'node:test';
import assert from 'node:assert/strict';
import { MiniGameController } from '../src/minigames/MiniGameController.js';

function harness(t) {
  const timers = new Map();
  let nextId = 0;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  globalThis.window = {
    setTimeout(fn) { timers.set(++nextId, fn); return nextId; },
    clearTimeout(id) { timers.delete(id); }
  };
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  });
  const game = Object.create(MiniGameController.prototype);
  Object.assign(game, { _sessionId: 0, _pendingTimeouts: new Set(), screen: { classList: { add() {}, remove() {} } } });
  game.begin({ id: 1 });
  return { game, timers };
}

test('exiting any mini-game cancels pending focus, retry, and round transitions', (t) => {
  const { game, timers } = harness(t);
  let called = 0;
  game._schedule(() => called++, 30);
  game._schedule(() => called++, 500);
  game._schedule(() => called++, 650);
  const queued = [...timers.values()];
  game.stop();
  assert.equal(timers.size, 0);
  assert.equal(game.state, null);
  for (const fn of queued) fn();
  assert.equal(called, 0);
});

test('already queued old callbacks cannot change a replay while new callbacks work', (t) => {
  const { game, timers } = harness(t);
  let calls = 0;
  game._schedule(() => { game.state.score = 999; }, 500);
  const oldCallback = [...timers.values()][0];
  game.stop(); game.begin({ id: 2 });
  oldCallback();
  assert.equal(game.state.score, 0);
  game._schedule(() => calls++, 50);
  for (const fn of timers.values()) fn();
  assert.equal(calls, 1);
  assert.equal(game._pendingTimeouts.size, 0);
});
