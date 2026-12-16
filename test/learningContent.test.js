import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, lessonCount } from '../src/platform/data.js';
import { generalUnits } from '../src/platform/curriculum.js';
import { buildLessonQuestions, gradeLessonAnswer } from '../src/platform/lessonQuestions.js';
import { isCorrectAnswer, validateQuestion } from '../src/platform/content.js';

test('the beginner path covers eight topics with vocabulary, cloze, ordering and review', () => {
  assert.equal(generalUnits.length, 8);
  assert.equal(lessonCount('general'), 32);
  for (let unit = 0; unit < generalUnits.length; unit++) {
    assert.ok(generalUnits[unit].sources.length);
    const cloze = buildLessonQuestions('general', unit * 4 + 1);
    for (const question of cloze) {
      assert.ok(question.prompt.includes('______'));
      assert.equal(question.prompt.replace('______', question.blank), question.en);
      assert.equal(question.choices.filter(choice => choice === question.blank).length, 1);
    }
    const ordering = buildLessonQuestions('general', unit * 4 + 2);
    assert.ok(ordering.every(question => question.type === 'order'));
    for (const question of ordering) assert.ok(gradeLessonAnswer(question, question.en.toUpperCase().replace(/[.!?]$/, '')));
  }
});
test('every course lesson has supported questions and a nonempty expected answer', () => {
  for (const track of Object.keys(tracks)) for (let id = 0; id < lessonCount(track); id++) {
    const questions = buildLessonQuestions(track, id);
    assert.ok(questions.length);
    assert.ok(questions.every(question => question.answers[0] && gradeLessonAnswer(question, question.answers[0])));
  }
});
test('objective practice grades option keys and acceptable spelling variants without guessing', () => {
  const question = { id: 'sample', prompt: 'Choose one', choices: [{ value: 'A', label: 'A. First' }, { value: 'B', label: 'B. Second' }], answers: ['B'] };
  assert.ok(validateQuestion(question));
  assert.ok(isCorrectAnswer(question, ' b '));
  assert.equal(isCorrectAnswer(question, 'A'), false);
  assert.equal(validateQuestion({ ...question, answers: ['C'] }), false);
  assert.ok(isCorrectAnswer({ answers: ["don't"] }, 'DON’T'));
  assert.equal(isCorrectAnswer({ answers: ['15'] }, '50'), false);
});
