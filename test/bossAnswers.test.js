import test from 'node:test';
import assert from 'node:assert/strict';
import { createBossHarness } from './helpers/campaignHarness.js';

test('repeated clicks count one boss hit and one next-round timer', (t) => {
  const { ui, timers, controls, attempts, runTimers } = createBossHarness(t);
  const previousQuestion = ui.bossState.current;
  ui._resolveBossAnswer(true, previousQuestion);
  ui._resolveBossAnswer(true, previousQuestion);
  assert.equal(ui.bossState.bossHp, 9);
  assert.equal(ui.bossState.correct, 1);
  assert.equal(ui.bossState.score, 180);
  assert.equal(attempts.length, 1);
  assert.equal(timers.size, 1);
  assert.ok(controls.every((control) => control.disabled));
  runTimers();
  assert.ok(controls.every((control) => !control.disabled));
  ui._resolveBossAnswer(true, previousQuestion);
  assert.equal(ui.bossState.bossHp, 9, 'a detached old choice cannot answer the new question');
  ui._resolveBossAnswer(true);
  assert.equal(ui.bossState.bossHp, 8, 'the new question accepts an answer');
});

test('repeated Enter submissions count only one spelling answer', (t) => {
  const { ui, timers } = createBossHarness(t);
  ui.bsInput.value = 'cat';
  ui._submitBossTyped();
  ui._submitBossTyped();
  assert.equal(ui.bossState.correct, 1);
  assert.equal(timers.size, 1);
});

test('a double-click on a wrong choice loses one shield and permits a retry', (t) => {
  const { ui, runTimers } = createBossHarness(t);
  ui._resolveBossAnswer(false);
  ui._resolveBossAnswer(false);
  assert.equal(ui.bossState.shields, 3);
  assert.equal(ui.bossState.incorrect, 1);
  runTimers();
  assert.equal(ui.bsInput.value, '');
  ui._resolveBossAnswer(true);
  assert.equal(ui.bossState.correct, 1);
});

test('the final hit schedules exactly one completion and reward', (t) => {
  const { ui, results, runTimers } = createBossHarness(t);
  ui.bossState.bossHp = 1;
  ui._resolveBossAnswer(true);
  ui._resolveBossAnswer(true);
  runTimers();
  assert.equal(results.length, 1);
  assert.equal(results[0].victory, true);
  assert.equal(results[0].correctCount, 1);
});
