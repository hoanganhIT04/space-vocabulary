import test from 'node:test';
import assert from 'node:assert/strict';
import { createLessonSpeech } from '../src/platform/lessonSpeech.js';

function harness() {
  const timers = new Map(), instances = [], results = [], statuses = [], unavailable = [];
  class Recognition {
    constructor() { this.aborted = false; instances.push(this); }
    start() { this.onstart?.(); }
    abort() { this.aborted = true; this.onend?.(); }
  }
  const host = { SpeechRecognition: Recognition, setTimeout(fn) { timers.set(timers.size + 1, fn); return timers.size; }, clearTimeout(id) { timers.delete(id); } };
  const speech = createLessonSpeech({ host, onResult: value => results.push(value), onStatus: (...value) => statuses.push(value), onUnavailable: value => unavailable.push(value) });
  const result = (recognition, ...words) => recognition.onresult({ resultIndex: 0, results: [words.map(transcript => ({ transcript }))] });
  return { speech, timers, instances, results, statuses, unavailable, result };
}

test('recognized alternatives are returned for comparison and capture has a time limit', () => {
  const h = harness(); h.speech.start();
  assert.equal(h.instances[0].lang, 'en-US');
  assert.equal(h.instances[0].interimResults, false);
  assert.equal(h.timers.size, 1);
  h.result(h.instances[0], 'bred', 'bread');
  assert.deepEqual(h.results, [['bred', 'bread']]);
  assert.equal(h.timers.size, 0);
});

test('stopping, retrying or leaving ignores delayed recognition callbacks', () => {
  const h = harness(); h.speech.start(); const first = h.instances[0];
  h.speech.stop(); h.result(first, 'apple');
  assert.equal(first.aborted, true); assert.deepEqual(h.results, []); assert.equal(h.timers.size, 0);
  h.speech.start(); const second = h.instances[1];
  h.result(first, 'apple'); h.result(second, 'bread');
  assert.deepEqual(h.results, [['bread']]);
  h.speech.dispose(); h.result(second, 'milk'); h.speech.start();
  assert.deepEqual(h.results, [['bread']]); assert.equal(h.instances.length, 2);
});

test('denied microphone access offers a fallback and no-recognition environments never start capture', () => {
  const h = harness(); h.speech.start();
  h.instances[0].onerror({ error: 'not-allowed' });
  assert.equal(h.unavailable.length, 1); assert.equal(h.results.length, 0); assert.equal(h.timers.size, 0);
  const messages = [];
  const speech = createLessonSpeech({ host: {}, onUnavailable: message => messages.push(message) });
  assert.equal(speech.supported, false); speech.start();
  assert.equal(messages.length, 1);
});

test('a capture timeout aborts the microphone and cannot produce a late answer', () => {
  const h = harness(); h.speech.start();
  [...h.timers.values()][0]();
  assert.equal(h.instances[0].aborted, true); assert.equal(h.timers.size, 0);
  h.result(h.instances[0], 'apple'); assert.deepEqual(h.results, []);
  assert.equal(h.statuses.at(-1)[0], 'idle');
});
