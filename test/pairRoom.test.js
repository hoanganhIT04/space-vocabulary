import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPairRounds, PairMatchGame } from '../src/minigames/PairMatchGame.js';
import { VOCABULARY_DATA } from '../src/data/vocabularyData.js';
const vocab = { allWords: VOCABULARY_DATA, storage: { getMissedWordIds: () => [] }, getWordById(id) { return VOCABULARY_DATA.find((word) => word.id === id); } };

test('all three matching rounds have five unique valid pairs and unambiguous icons', () => {
  for (let i = 0; i < 30; i++) {
    const rounds = buildPairRounds(vocab);
    assert.equal(rounds.length, 3);
    for (const round of rounds) {
      assert.equal(round.pairs.length, 5);
      assert.equal(new Set(round.pairs.map((pair) => pair.id)).size, 5);
      assert.equal(new Set(round.pairs.map((pair) => pair.right)).size, 5);
      assert.ok(round.pairs.every((pair) => pair.word && pair.left && pair.right));
    }
  }
});

test('matching the last pair schedules only one finish and blocks stale clicks', () => {
  const game = Object.create(PairMatchGame.prototype);
  const pending = [], results = [];
  const pair = { id: 'cat', word: { id: 'cat' } };
  Object.assign(game, {
    state: { rounds: [{ pairs: [pair] }], round: 0, matched: new Set(), selected: 'cat', combo: 0, score: 0, correct: 0, incorrect: 0, learned: new Map(), missed: new Map(), startedAt: performance.now() },
    session: { id: 4 }, storage: { recordWordAttempt() {} }, eventBus: { emit() {} }, audio: { playCorrect() {} },
    feedback: {}, render() {}, _schedule(fn) { pending.push(fn); }, manager: { finishGame(result) { results.push(result); } }
  });
  game.match('cat'); game.match('cat');
  assert.equal(game.state.correct, 1);
  assert.equal(pending.length, 1);
  pending[0]();
  assert.equal(results.length, 1);
  assert.equal(results[0].sessionId, 4);
});
