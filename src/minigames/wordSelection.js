export function shuffle(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function pickWords(vocab, count, { topics = ['ALL'], difficulties = ['A1', 'A2'], minLength = 3, maxLength = 14 } = {}) {
  const available = vocab.allWords.filter((word) =>
    (topics.includes('ALL') || topics.includes(word.topic)) &&
    difficulties.includes(word.difficulty) && word.en.length >= minLength &&
    word.en.length <= maxLength && !word.en.includes(' '));
  const missed = new Set(vocab.storage.getMissedWordIds());
  const picked = [];
  while (available.length && picked.length < count) {
    const toReview = available.filter((word) => missed.has(word.id));
    const pool = toReview.length && Math.random() < 0.45 ? toReview : available;
    const word = pool[Math.floor(Math.random() * pool.length)];
    picked.push(word);
    available.splice(available.indexOf(word), 1);
  }
  return picked;
}
