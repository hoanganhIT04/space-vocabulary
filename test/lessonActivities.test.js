import test from 'node:test';
import assert from 'node:assert/strict';
import { tracks, lessonWords } from '../src/platform/data.js';
import { buildLessonActivities, makeLessonTiles, assembledLessonAnswer, normalizeLessonAnswer } from '../src/platform/lessonActivities.js';

test('every lesson uses all five activity types and practices each of its four track words twice', () => {
  for (const track of Object.keys(tracks)) for (let id = 0; id < tracks[track].units.length * 4; id++) {
    const activities = buildLessonActivities(track, id), deck = lessonWords(track, Math.floor(id / 4));
    assert.equal(activities.length, 8);
    assert.deepEqual(new Set(activities.map(item => item.kind)), new Set(['meaning', 'listening', 'letters', 'sentence', 'reading']));
    for (const word of deck) assert.equal(activities.filter(item => item.word.id === word.id).length, 2);
    assert.ok(activities.every(item => item.word.track === track));
    for (const activity of activities.filter(item => item.choices.length)) {
      const field = activity.kind === 'meaning' ? 'vi' : 'en';
      assert.equal(activity.choices.length, 4);
      assert.equal(activity.choices.filter(word => word.id === activity.word.id).length, 1);
      assert.equal(new Set(activity.choices.map(word => normalizeLessonAnswer(word[field]))).size, 4);
      assert.ok(activity.choices.every(word => word.track === track));
    }
  }
});

test('tiles preserve every letter and sentence token, including repeated words and punctuation', () => {
  for (const [answer, kind] of [['APPLE', 'letters'], ['biodiversity', 'letters'], ['The cat and the dog play.', 'sentence'], ['We don’t forget our grandmother’s recipe.', 'sentence']]) {
    const tiles = makeLessonTiles(answer, kind);
    assert.equal(new Set(tiles.map(tile => tile.id)).size, tiles.length);
    const originalOrder = tiles.slice().sort((a, b) => a.id - b.id).map(tile => tile.id);
    assert.equal(normalizeLessonAnswer(assembledLessonAnswer(tiles, originalOrder, kind)), normalizeLessonAnswer(answer));
    assert.notEqual(normalizeLessonAnswer(assembledLessonAnswer(tiles, originalOrder.slice(1), kind)), normalizeLessonAnswer(answer));
    assert.notEqual(tiles.map(tile => tile.id).join(','), originalOrder.join(','));
  }
});

test('repeated identical tiles can exchange places without making a valid sentence incorrect', () => {
  const answer = 'The dog and the cat play.', tiles = makeLessonTiles(answer, 'sentence');
  const ids = tiles.slice().sort((a, b) => a.id - b.id).map(tile => tile.id);
  const sameWord = tiles.filter(tile => tile.label.toLowerCase() === 'the');
  [ids[sameWord[0].id], ids[sameWord[1].id]] = [ids[sameWord[1].id], ids[sameWord[0].id]];
  assert.equal(normalizeLessonAnswer(assembledLessonAnswer(tiles, ids, 'sentence')), normalizeLessonAnswer(answer));
});
