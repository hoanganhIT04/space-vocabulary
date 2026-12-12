import test from 'node:test';
import assert from 'node:assert/strict';
import { words } from '../src/platform/data.js';
import { buildScrambleDeck } from '../src/minigames/WordScrambleGame.js';
import { buildListeningDeck } from '../src/minigames/ListeningGame.js';

for (const track of ['toeic', 'ielts']) {
  test(`${track} game decks contain eight playable questions from the selected bank`, () => {
    const vocab = { learningTrack: track, allWords: words.filter(w => w.track === track), storage: { getMissedWordIds: () => [] } };
    const scramble = buildScrambleDeck(vocab), listening = buildListeningDeck(vocab);
    assert.equal(scramble.length, 8);
    assert.equal(listening.length, 8);
    assert.equal(new Set(scramble.map(x => x.word.id)).size, 8);
    for (const round of scramble) assert.equal([...round.word.en.toUpperCase()].sort().join(''), [...round.letters].sort().join(''));
    for (const question of listening) {
      assert.equal(question.word.track, track);
      if (question.choices) {
        assert.equal(question.choices.filter(x => x.isCorrect).length, 1);
        assert.ok(question.choices.length >= 3);
      } else assert.equal(question.prompt.replace('______', question.expectedAnswer), question.speakText);
    }
  });
}
