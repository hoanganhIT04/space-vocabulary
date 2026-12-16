import { readFile, stat, readdir } from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';
import { validateQuestion } from '../src/platform/content.js';
import { tracks, lessonCount } from '../src/platform/data.js';
import { buildLessonQuestions, gradeLessonAnswer } from '../src/platform/lessonQuestions.js';

const json = async name => JSON.parse(await readFile(`public/content/${name}.json`, 'utf8'));
const manifest = await json('manifest');
for (const [name, count] of [['vocabulary', manifest.counts.vocabulary], ['practice', manifest.counts.practice], ['prompts', manifest.counts.prompts], ['resources', manifest.counts.resources]]) {
  const items = await json(name);
  assert.equal(items.length, count, `${name} count`);
  assert.equal(new Set(items.map(item => item.id)).size, items.length, `${name} unique identifiers`);
  for (const item of items) {
    if (name === 'practice') assert.ok(validateQuestion(item), `Unsupported grading: ${item.id}`);
    if (name === 'vocabulary') assert.ok(item.en && item.vi && item.sources?.length, `Missing attribution: ${item.id}`);
    for (const field of ['audio', 'image', 'video']) if (item[field]) {
      const media = path.resolve('public', item[field]);
      assert.ok(media.startsWith(path.resolve('public') + path.sep), 'Media path escapes public');
      assert.ok((await stat(media)).size > 0, `Missing media: ${item[field]}`);
    }
  }
  console.log(`${name}: ${items.length} valid records`);
}
const index = await json('dictionary-index');
assert.equal(index.length, manifest.counts.dictionary);
assert.equal(new Set(index.map(item => item.id)).size, index.length);
const expected = new Map(index.map(item => [item.id, item.shard]));
for (const file of await readdir('public/content/dictionary')) {
  const shard = JSON.parse(await readFile(`public/content/dictionary/${file}`, 'utf8'));
  for (const item of shard) assert.equal(expected.get(item.id), file.slice(0, -5), `Broken dictionary index: ${item.id}`);
}
for (const track of Object.keys(tracks)) for (let id = 0; id < lessonCount(track); id++) {
  const questions = buildLessonQuestions(track, id);
  assert.ok(questions.length, `Empty lesson: ${track}/${id}`);
  for (const question of questions) {
    assert.ok(gradeLessonAnswer(question, question.answers[0]), `Invalid answer: ${track}/${id}`);
    if (question.type === 'cloze') { assert.ok(question.prompt.includes('______')); assert.ok(question.choices.includes(question.blank)); }
  }
}
console.log(`Dictionary: ${index.length} entries with valid shards. All learning paths are playable.`);
