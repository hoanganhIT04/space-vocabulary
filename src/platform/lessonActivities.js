import { lessonWords } from './data.js';
import { wordsForTrack } from './lessonLibrary.js';

export function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

const plans = [
  ['meaning', 'listening', 'letters', 'reading', 'listening', 'letters', 'meaning', 'sentence'],
  ['listening', 'meaning', 'sentence', 'reading', 'letters', 'sentence', 'listening', 'meaning'],
  ['reading', 'listening', 'letters', 'sentence', 'meaning', 'sentence', 'listening', 'letters'],
  ['listening', 'letters', 'sentence', 'reading', 'reading', 'listening', 'meaning', 'sentence'],
];
const wordOrder = [0, 1, 2, 3, 0, 1, 2, 3];

export function normalizeLessonAnswer(text) {
  return String(text).normalize('NFKC').toLowerCase().replace(/[\p{P}\p{S}]/gu, '').replace(/\s+/g, ' ').trim();
}

export function makeLessonChoices(word, track, kind, peers = []) {
  const field = kind === 'meaning' ? 'vi' : 'en';
  const seen = new Set([normalizeLessonAnswer(word[field])]);
  const distractors = [...shuffled(peers.filter(item => item.id !== word.id)), ...shuffled(wordsForTrack(track).filter(item => item.id !== word.id))]
    .filter(item => {
      const label = normalizeLessonAnswer(item[field]);
      if (seen.has(label)) return false;
      seen.add(label); return true;
    }).slice(0, 3);
  return shuffled([word, ...distractors]);
}

export function makeLessonTiles(answer, kind) {
  const labels = kind === 'sentence' ? answer.trim().split(/\s+/u) : Array.from(answer.toUpperCase());
  const original = labels.map((label, id) => ({ id, label }));
  let tiles = shuffled(original);
  if (tiles.map(tile => tile.label).join('|') === labels.join('|')) tiles = [...original.slice(1), original[0]];
  return tiles;
}

export function assembledLessonAnswer(tiles, picked, kind) {
  return picked.map(id => tiles.find(tile => tile.id === id)?.label ?? '').join(kind === 'sentence' ? ' ' : '');
}

export function lessonWordExample(word, track) {
  const term = word.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const matches = new RegExp(`\\b${term}(?:s|es|ed|ing)?\\b`, 'i');
  const examples = [word.example, ...wordsForTrack(track || word.track).filter(item => normalizeLessonAnswer(item.en) === normalizeLessonAnswer(word.en)).map(item => item.example)];
  return examples.find(example => example && matches.test(example)) || '';
}

export function buildLessonActivities(track, lessonId) {
  const unit = Math.floor(lessonId / 4), deck = lessonWords(track, unit);
  return plans[lessonId % 4].map((kind, index) => {
    const word = deck[wordOrder[index]];
    const answer = kind === 'sentence' ? word.example : word.en;
    return {
      kind, word, answer, correctValue: word.id, translation: '', sentenceId: kind === 'sentence' ? `${track}-${lessonId}-example-${word.id}` : null,
      choices: ['meaning', 'listening'].includes(kind) ? makeLessonChoices(word, track, kind, deck) : [],
      tiles: ['letters', 'sentence'].includes(kind) ? makeLessonTiles(answer, kind) : [],
    };
  });
}
