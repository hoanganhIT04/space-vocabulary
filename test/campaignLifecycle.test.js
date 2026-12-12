import test from 'node:test';
import assert from 'node:assert/strict';
import { createBossHarness } from './helpers/campaignHarness.js';

test('leaving after the final boss hit cancels completion and rewards', (t) => {
  const { ui, timers, results, runTimers } = createBossHarness(t);
  ui.bossState.bossHp = 1;
  ui._resolveBossAnswer(true);
  assert.equal(timers.size, 1);
  ui.hideAll();
  assert.equal(timers.size, 0);
  runTimers();
  assert.equal(results.length, 0);
});

test('a queued callback from the previous session cannot change a replay', (t) => {
  const { ui, timers } = createBossHarness(t);
  ui._resolveBossAnswer(true);
  const alreadyQueued = [...timers.values()][0];
  ui.hideAll();
  const replay = { current: { word: { id: 'new' } }, stepIndex: 0 };
  ui.bossState = replay;
  alreadyQueued();
  assert.equal(replay.stepIndex, 0);
  assert.equal(replay.current.word.id, 'new');
});

test('leaving clears all mini-game states and cancels audio and UI timers', (t) => {
  const { ui, timers, runTimers } = createBossHarness(t);
  let calls = 0;
  let cancelledAudio = 0;
  window.speechSynthesis.cancel = () => { cancelledAudio++; };
  for (const key of ['hackerState', 'connectState', 'radioState', 'dialogueState']) ui[key] = {};
  ui._schedule(() => calls++, 30); // deferred input focus
  ui._schedule(() => calls++, 650); // connection circuit transition
  ui.hideAll();
  runTimers();
  assert.equal(timers.size, 0);
  assert.equal(calls, 0);
  assert.equal(cancelledAudio, 1);
  for (const key of ['hackerState', 'connectState', 'radioState', 'dialogueState', 'bossState']) {
    assert.equal(ui[key], null);
  }
  ui._schedule(() => calls++, 40);
  runTimers();
  assert.equal(calls, 1, 'the next session can schedule work normally');
  assert.equal(ui._pendingTimeouts.size, 0);
});

test('a queued defeat cannot open results after returning to the map', (t) => {
  const { ui, results, runTimers } = createBossHarness(t);
  ui.bossState.shields = 1;
  ui._resolveBossAnswer(false);
  ui.hideAll();
  runTimers();
  assert.equal(results.length, 0);
});
