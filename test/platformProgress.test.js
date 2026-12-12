import test from 'node:test';
import assert from 'node:assert/strict';
import { words, lessonWords, tracks } from '../src/platform/data.js';

const storage = new Map();
globalThis.localStorage = { getItem: key => storage.get(key) || null, setItem: (key, value) => storage.set(key, value) };
const { state, readState, save, completed, finishLesson, recordAnswer, today, streak } = await import('../src/platform/store.js');
const clean = () => { Object.assign(state, { track: 'general', progress: {}, answers: {}, saved: [], activity: {}, xp: 0 }); storage.clear(); };

test('every track has enough distinct words for all three mock units', () => {
  assert.equal(new Set(words.map(w => w.id)).size, words.length);
  for (const track of Object.keys(tracks)) for (let unit = 0; unit < 3; unit++) {
    const deck = lessonWords(track, unit);
    assert.equal(deck.length, 4);
    assert.equal(new Set(deck.map(w => w.vi)).size, 4);
    assert.ok(deck.every(w => w.track === track && w.example));
  }
});
test('switching tracks and replaying a lesson preserves independent progress without duplicate completion bonuses', () => {
  clean();
  assert.equal(finishLesson('general', 0, 6, 8), 40);
  state.track = 'toeic';
  assert.deepEqual(completed(), []);
  finishLesson('toeic', 0, 8, 8);
  assert.deepEqual(completed('general'), [0]);
  assert.equal(finishLesson('general', 0, 8, 8), 40);
  assert.deepEqual(completed('general'), [0]);
  assert.equal(state.xp, 130);
  assert.equal(readState().activity[today()], 24);
});
test('a mistake stays in review until two later correct answers', () => {
  clean(); recordAnswer('foo-01', false); recordAnswer('foo-01', true);
  assert.equal(state.answers['foo-01'].reviewRemaining, 1);
  recordAnswer('foo-01', true);
  assert.equal(state.answers['foo-01'].reviewRemaining, 0);
  recordAnswer('foo-01', false);
  assert.equal(state.answers['foo-01'].reviewRemaining, 2);
});
test('saved preferences and invalid stored shapes recover without losing valid progress', () => {
  clean();
  localStorage.setItem('lingo_orbit_v1', JSON.stringify({ name: null, track: 'unknown', goal: -1, xp: -10, answers: null, activity: [], progress: { general: [0, 0, 99], ielts: null }, saved: ['foo-01', 'foo-01', 3] }));
  const restored = readState();
  assert.equal(restored.name, 'Nhà thám hiểm'); assert.equal(restored.goal, 10); assert.equal(restored.xp, 0);
  assert.deepEqual(restored.progress.general, [0]); assert.deepEqual(restored.answers, {}); assert.deepEqual(restored.saved, ['foo-01']);
  state.name = 'Orbit'; save(); assert.equal(readState().name, 'Orbit');
});
test('the current study streak remains available before today is completed', () => {
  clean();
  const previous = new Date(); previous.setDate(previous.getDate() - 1);
  const date = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, '0')}-${String(previous.getDate()).padStart(2, '0')}`;
  state.activity[date] = 5;
  assert.equal(streak(), 1);
  state.activity[today()] = 8;
  assert.equal(streak(), 2);
});
