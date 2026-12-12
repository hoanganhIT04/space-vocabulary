import test from 'node:test';
import assert from 'node:assert/strict';
import { ScoreManager } from '../src/managers/ScoreManager.js';
import { StorageManager } from '../src/managers/StorageManager.js';

const word = { id: 'cat', difficultyScore: 1 };

test('an empty session or a session of only missed asteroids never reports 100%', () => {
  const score = new ScoreManager();
  assert.equal(score.getAccuracy(), 0);
  score.recordMissedByBreach(word);
  assert.equal(score.getAccuracy(), 0);
  assert.equal(score.getSummary().missedAnswers, 1);
  assert.equal(score.getSummary().incorrectAnswers, 0);
});

test('overall accuracy includes breaches and exposes each outcome separately', () => {
  const score = new ScoreManager();
  score.recordCorrect({ word });
  score.recordCorrect({ word });
  score.recordIncorrect(word);
  score.recordMissedByBreach(word);
  const result = score.getSummary();
  assert.equal(result.correctAnswers, 2);
  assert.equal(result.incorrectAnswers, 1);
  assert.equal(result.missedAnswers, 1);
  assert.equal(result.accuracy, 50);
  assert.equal(result.missedWords.length, 1);
  assert.equal(result.missedWords[0].misses, 2);
});

test('missed asteroids break combos and reset cleanly between sessions', () => {
  const score = new ScoreManager();
  score.recordCorrect({ word });
  score.recordMissedByBreach(word);
  assert.equal(score.combo, 0);
  score.reset();
  assert.equal(score.getSummary().missedAnswers, 0);
  assert.equal(score.getAccuracy(), 0);
  score.recordCorrect({ word });
  assert.equal(score.getAccuracy(), 100);
});

test('missed totals persist and old saves default the new counter to zero', (t) => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let raw = JSON.stringify({ totalStats: { gamesPlayed: 2, totalCorrect: 5, totalIncorrect: 1, totalDestroyed: 5 } });
  globalThis.window = { localStorage: {
    getItem() { return raw; }, setItem(key, value) { raw = value; }
  } };
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  });
  const storage = new StorageManager();
  assert.equal(storage.getAllStats().totalStats.totalMissed, 0);
  storage.recordGameEnd({ mode: 'endless', score: 10, wave: 1, bossesDefeated: 0, correct: 1, incorrect: 0, missed: 2, destroyed: 1 });
  assert.equal(new StorageManager().getAllStats().totalStats.totalMissed, 2);
  assert.equal(storage.getAllStats().totalStats.totalCorrect, 6);
});
