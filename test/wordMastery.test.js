import test from 'node:test';
import assert from 'node:assert/strict';
import { StorageManager } from '../src/managers/StorageManager.js';

function storageHarness(t, saved = null) {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  let raw = saved ? JSON.stringify(saved) : null;
  globalThis.window = { localStorage: {
    getItem() { return raw; },
    setItem(key, value) { raw = value; }
  } };
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  });
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 10, 12).getTime() });
  return new StorageManager();
}

function nextDay(t) { t.mock.timers.tick(24 * 60 * 60 * 1000); }

test('one correct answer and repeated practice on the same day are still learning', (t) => {
  const storage = storageHarness(t);
  assert.equal(storage.getWordLearningStatus('cat'), 'new');
  for (let i = 0; i < 10; i++) storage.recordWordAttempt('cat', true);
  assert.equal(storage.getWordLearningStatus('cat'), 'learning');
  assert.equal(storage.getAllStats().masteredCount, 0);
  assert.equal(storage.getAllStats().learningCount, 1);
  assert.equal(storage.getAllStats().encounteredCount, 1);
  assert.equal(storage.getCorrectWordsMap().cat, 10);
});

test('three dated correct reviews establish mastery and a mistake removes it', (t) => {
  const storage = storageHarness(t);
  for (let day = 0; day < 3; day++) {
    storage.recordWordAttempt('cat', true);
    nextDay(t);
  }
  assert.equal(storage.getWordLearningStatus('cat'), 'mastered');
  assert.equal(storage.getAllStats().masteredCount, 1);
  assert.equal(new StorageManager().getWordLearningStatus('cat'), 'mastered', 'mastery survives reload');
  storage.recordWordAttempt('cat', false);
  assert.equal(storage.getWordLearningStatus('cat'), 'review');
  assert.equal(storage.getAllStats().masteredCount, 0);
  assert.equal(storage.getAllStats().missedCount, 1);
  assert.deepEqual(storage.getMasteredWordsMap(), {});
  assert.equal(storage.getCorrectWordsMap().cat, 3, 'historical successes are preserved');
  for (let day = 0; day < 3; day++) {
    storage.recordWordAttempt('cat', true);
    if (day < 2) assert.notEqual(storage.getWordLearningStatus('cat'), 'mastered');
    nextDay(t);
  }
  assert.equal(storage.getWordLearningStatus('cat'), 'mastered');
  assert.equal(storage.getAllStats().missedCount, 0);
});

test('legacy saves preserve answer counts, settings, and campaign progress without false mastery', (t) => {
  const storage = storageHarness(t, {
    masteredWords: { cat: 10, dog: 2 },
    encounteredWords: { cat: 11, dog: 4 },
    missedWords: { dog: { misses: 2, correctSinceMiss: 0 } },
    unlockedCampaignLevel: 4,
    highScores: { endless: 400 },
    settings: { difficulty: 'hard' }
  });
  assert.deepEqual(storage.getCorrectWordsMap(), { cat: 10, dog: 2 });
  assert.equal(storage.getWordLearningStatus('cat'), 'learning');
  assert.equal(storage.getWordLearningStatus('dog'), 'review');
  assert.equal(storage.getAllStats().masteredCount, 0);
  assert.equal(storage.getAllStats().unlockedCampaignLevel, 4);
  assert.equal(storage.getHighScore('endless'), 400);
  assert.equal(storage.getSettings().difficulty, 'hard');
  storage.save();
  assert.deepEqual(new StorageManager().getCorrectWordsMap(), { cat: 10, dog: 2 });
});

test('reset removes learning history while keeping settings', (t) => {
  const storage = storageHarness(t);
  storage.updateSettings({ difficulty: 'hard' });
  storage.recordWordAttempt('cat', true);
  storage.resetProgress();
  assert.deepEqual(storage.getCorrectWordsMap(), {});
  assert.equal(storage.getWordLearningStatus('cat'), 'new');
  assert.equal(storage.getSettings().difficulty, 'hard');
});

test('mini-game scores and play counts persist independently for each room', (t) => {
  const storage = storageHarness(t);
  const result = { score: 120, accuracy: 80, timeSec: 30, correctCount: 4, incorrectCount: 1 };
  storage.recordMiniGameEnd({ ...result, gameId: 'scramble' });
  storage.recordMiniGameEnd({ ...result, score: 90, gameId: 'scramble' });
  storage.recordMiniGameEnd({ ...result, score: 600, gameId: 'pairs' });
  const reloaded = new StorageManager();
  assert.equal(reloaded.getMiniGameRecord('scramble').bestScore, 120);
  assert.equal(reloaded.getMiniGameRecord('scramble').plays, 2);
  assert.equal(reloaded.getMiniGameRecord('pairs').bestScore, 600);
  assert.equal(reloaded.getMiniGameRecord('listening'), null);
  assert.equal(reloaded.getAllStats().totalStats.gamesPlayed, 3);
  reloaded.resetProgress();
  assert.equal(reloaded.getMiniGameRecord('pairs'), null);
});
