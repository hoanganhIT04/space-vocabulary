import test from 'node:test';
import assert from 'node:assert/strict';
import { buildListeningDeck, ListeningGame } from '../src/minigames/ListeningGame.js';
import { VOCABULARY_DATA } from '../src/data/vocabularyData.js';
const vocab = { allWords: VOCABULARY_DATA, storage: { getMissedWordIds: () => [] } };

test('listening has eight distinct questions with the three retained activities', () => {
  const deck = buildListeningDeck(vocab);
  assert.equal(new Set(deck.map((item) => item.word.id)).size, 8);
  assert.deepEqual(deck.map((item) => item.kind), ['word_choice', 'word_choice', 'word_choice', 'sentence_choice', 'sentence_choice', 'sentence_choice', 'gap_fill', 'gap_fill']);
  for (const question of deck.filter((item) => item.choices)) assert.equal(question.choices.filter((choice) => choice.isCorrect).length, 1);
});

test('stale answers from a previous listening question cannot score twice', () => {
  const game = Object.create(ListeningGame.prototype);
  const question = { word: { id: 'cat' }, band: 1 };
  Object.assign(game, {
    state: { deck: [question, { word: { id: 'dog' }, band: 1 }], index: 0, score: 0, correct: 0, incorrect: 0, learned: new Map(), missed: new Map() },
    storage: { recordWordAttempt() {} }, audio: { playCorrect() {} }, render() {}
  });
  game.answer(true, question); game.answer(true, question);
  assert.equal(game.state.correct, 1);
  assert.equal(game.state.index, 1);
  assert.equal(game.state.score, 120);
});
