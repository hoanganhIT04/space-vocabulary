import test from 'node:test';
import assert from 'node:assert/strict';
import { buildListeningGap, ListeningGame } from '../src/minigames/ListeningGame.js';
import { VOCABULARY_DATA } from '../src/data/vocabularyData.js';

function gapFor(word) {
  return buildListeningGap(word);
}

for (const [base, plural] of [['tourist', 'tourists'], ['star', 'stars']]) {
  test(`listening accepts the spoken plural ${plural} instead of ${base}`, () => {
    const word = VOCABULARY_DATA.find((w) => w.en === base);
    const gap = gapFor(word);
    assert.equal(gap.expectedAnswer.toLowerCase(), plural);
    assert.equal(gap.prompt.replace('______', gap.expectedAnswer), gap.speakText);
    const ui = Object.create(ListeningGame.prototype);
    ui.state = { deck: [gap], index: 0 };
    ui.input = { value: ` ${plural.toUpperCase()} ` };
    let accepted;
    ui.answer = (correct) => { accepted = correct; };
    ui.submitGap();
    assert.equal(accepted, true);
    ui.input.value = base;
    ui.submitGap();
    assert.equal(accepted, false, 'the singular cannot complete this plural sentence');
  });
}

test('every vocabulary gap can be reconstructed into the exact spoken sentence', () => {
  for (const word of VOCABULARY_DATA) {
    const gap = gapFor(word);
    assert.ok(gap.prompt.includes('______'), word.en);
    assert.equal(gap.prompt.replace('______', gap.expectedAnswer), gap.speakText, word.en);
  }
});

test('a missing example word uses matching fallback audio and prompt', () => {
  const gap = gapFor({ ...VOCABULARY_DATA[0], example: 'This sentence has no matching animal.' });
  assert.equal(gap.expectedAnswer, 'cat');
  assert.equal(gap.speakText, 'I heard the word cat on the radio.');
  assert.equal(gap.prompt, 'I heard the word ______ on the radio.');
});
