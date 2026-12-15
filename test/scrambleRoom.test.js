import test from 'node:test';
import assert from 'node:assert/strict';
import { buildScrambleDeck, WordScrambleGame } from '../src/minigames/WordScrambleGame.js';
import { matchesEnglish } from '../src/minigames/MiniGameController.js';
import { VOCABULARY_DATA } from '../src/data/vocabularyData.js';

const vocab = { allWords: VOCABULARY_DATA, storage: { getMissedWordIds: () => [] } };
test('scramble rounds contain eight distinct words and never sentence puzzles', () => {
  for (let i = 0; i < 40; i++) {
    const deck = buildScrambleDeck(vocab);
    assert.equal(deck.length, 8);
    assert.equal(new Set(deck.map((item) => item.word.id)).size, 8);
    for (const item of deck) {
      assert.equal(item.letters.slice().sort().join(''), item.word.en.toUpperCase().split('').sort().join(''));
      assert.notEqual(item.letters.join(''), item.word.en.toUpperCase());
      assert.equal(item.targetSentence, undefined);
    }
  }
});

test('the last correct word completes one independent session, without a next level', () => {
  const game = Object.create(WordScrambleGame.prototype);
  const word = { id: 'apple', en: 'apple' };
  const results = [];
  Object.assign(game, {
    state: { deck: [{ word, letters: ['P', 'P', 'A', 'E', 'L'] }], index: 0, picked: [], score: 0, correct: 0, incorrect: 0, learned: new Map(), missed: new Map(), startedAt: performance.now() },
    session: { id: 12 }, input: { value: 'apple' },
    storage: { recordWordAttempt() {} }, eventBus: { emit() {} }, audio: { playCorrect() {} },
    manager: { finishGame(result) { results.push(result); } }
  });
  game.submit(true); game.submit(true);
  assert.equal(results.length, 1);
  assert.equal(results[0].sessionId, 12);
  assert.equal(results[0].score, 120);
  assert.equal(results[0].correctCount, 1);
});

test('English answers retain normalization and accidental Telex recovery', () => {
  assert.equal(matchesEnglish(' APPLE. ', 'apple'), true);
  assert.equal(matchesEnglish('trê', 'tree'), true);
  assert.equal(matchesEnglish('aple', 'apple'), false);
});

test('a second submit during correct-answer feedback cannot answer the next word', () => {
  const game = Object.create(WordScrambleGame.prototype), pending = [];
  const word = { id: 'apple', en: 'apple' };
  Object.assign(game, {
    state: { deck: [{ word }, { word }], index: 0, picked: [], score: 0, correct: 0, incorrect: 0, learned: new Map(), missed: new Map() },
    input: { value: 'apple' }, feedback: {}, checkButton: {},
    storage: { recordWordAttempt() {} }, eventBus: { emit() {} }, audio: { playCorrect() {} },
    _schedule(callback) { pending.push(callback); }, render() {},
  });
  game.submit(true); game.submit(true);
  assert.equal(game.state.correct, 1);
  assert.equal(game.state.index, 1);
  assert.equal(pending.length, 1);
  pending[0]();
  assert.equal(game.state.transitioning, false);
});

test('a wrong answer resets immediately without a delayed render overwriting the retry', () => {
  const game = Object.create(WordScrambleGame.prototype), pending = [];
  let renders = 0;
  Object.assign(game, {
    state: { deck: [{ word: { id: 'apple', en: 'apple' } }], index: 0, picked: [1, 2], score: 0, correct: 0, incorrect: 0, learned: new Map(), missed: new Map() },
    input: { value: 'aple' }, feedback: {}, guard: { reset() {} },
    storage: { recordWordAttempt() {} }, eventBus: { emit() {} }, audio: { playIncorrect() {} },
    _schedule(callback) { pending.push(callback); }, render() { renders++; }
  });
  game.submit(true);
  assert.equal(game.state.incorrect, 1);
  assert.equal(game.state.index, 0);
  assert.deepEqual(game.state.picked, []);
  assert.equal(game.input.value, '');
  assert.equal(renders, 1);
  assert.equal(pending.length, 0);
});
