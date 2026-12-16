import { lessonWords, wordsForTrack } from './data.js';
import { buildSentenceQuestions } from './curriculum.js';
import { normalizeAnswer } from './content.js';

export function buildLessonQuestions(track, id) {
  const unit = Math.floor(id / 4), mode = id % 4, deck = lessonWords(track, unit);
  const meaning = deck.map(word => ({ id: `${id}-meaning-${word.id}`, type: 'meaning', word, prompt: word.en, answers: [word.id] }));
  const typing = deck.map(word => ({ id: `${id}-typing-${word.id}`, type: 'typing', word, prompt: word.vi, answers: [word.en] }));
  let sentences;
  if (track === 'general') sentences = buildSentenceQuestions(unit, mode);
  else sentences = deck.map(word => ({ id: `${id}-sentence-${word.id}`, type: 'order', word,
    en: word.example, vi: word.vi, prompt: word.example, answers: [word.example] })).filter(item => item.en && item.en.split(/\s+/).length <= 20);
  if (mode === 0) return [...meaning, ...typing];
  if (mode === 1) return track === 'general' ? sentences : [...meaning, ...typing];
  if (mode === 2) return sentences.length ? sentences : typing;
  return [...meaning, ...sentences.map(item => track === 'general' ? { ...item, type: 'cloze' } : item), ...typing];
}
export function choicesForWord(word, track) {
  const seen = new Set([word.vi]);
  const choices = [word];
  for (const candidate of wordsForTrack(track)) {
    if (candidate.id !== word.id && !seen.has(candidate.vi)) { choices.push(candidate); seen.add(candidate.vi); }
    if (choices.length === 4) break;
  }
  return choices;
}
export function gradeLessonAnswer(question, answer) {
  const clean = value => normalizeAnswer(value).replace(/[.!?]+$/g, '');
  return question.answers.some(expected => clean(expected) === clean(answer));
}
