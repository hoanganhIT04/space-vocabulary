import { VOCABULARY_DATA, TOPICS, DIFFICULTIES } from '../data/vocabularyData.js';
import { LANGUAGE_DIRECTIONS } from '../config/gameConfig.js';
import { expandTelexString, hasVietnameseDiacritics } from '../utils/telexGuard.js';

export function normalizeAnswer(input) {
  if (typeof input !== 'string') return '';
  return input
    .normalize('NFC')
    .replace(/[·•\u200B-\u200D\uFEFF\u02CC]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:'"()[\]]+$/g, '')
    .replace(/^[.,!?;:'"()[\]]+/g, '')
    .trim();
}

function capitalizeFirst(str) {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

export class VocabularyManager {
  constructor(storageManager) {
    this.storage = storageManager;
    this.allWords = VOCABULARY_DATA;
    this.wordById = new Map(this.allWords.map((w) => [w.id, w]));
    this.recentWordIds = [];
  }

  getTopics() {
    return TOPICS;
  }

  getDifficulties() {
    return DIFFICULTIES;
  }

  getWordById(id) {
    return this.wordById.get(id) || null;
  }

  getFilteredWords({ search = '', topic = 'ALL', difficulty = 'ALL', onlyMissed = false } = {}) {
    const q = normalizeAnswer(search);
    const missedMap = this.storage.getMissedWordsMap();

    return this.allWords.filter((w) => {
      if (onlyMissed && !missedMap[w.id]) return false;
      if (topic && topic !== 'ALL' && w.topic !== topic) return false;
      if (difficulty && difficulty !== 'ALL' && w.difficulty !== difficulty) return false;
      if (q) {
        const matchEn = normalizeAnswer(w.en).includes(q);
        const matchVi = normalizeAnswer(w.vi).includes(q);
        const matchTopic = normalizeAnswer(w.topic).includes(q);
        const matchAlts = (w.viAlts || []).some((alt) => normalizeAnswer(alt).includes(q));
        return matchEn || matchVi || matchTopic || matchAlts;
      }
      return true;
    });
  }

  pickWord({
    difficulties = null,
    topics = null,
    excludeIds = new Set(),
    preferMissed = true,
    practiceMissedOnly = false,
    onlyWordIds = null
  } = {}) {
    let pool = this.allWords;

    if (onlyWordIds && onlyWordIds.length > 0) {
      const idSet = new Set(onlyWordIds);
      const exact = this.allWords.filter((w) => idSet.has(w.id));
      if (exact.length > 0) pool = exact;
    } else if (practiceMissedOnly) {
      const missedIds = new Set(this.storage.getMissedWordIds());
      const missedPool = this.allWords.filter((w) => missedIds.has(w.id));
      if (missedPool.length > 0) pool = missedPool;
    }

    if (!onlyWordIds && !practiceMissedOnly) {
      if (topics && topics.length > 0 && !topics.includes('ALL')) {
        const topicSet = new Set(topics);
        const filtered = pool.filter((w) => topicSet.has(w.topic));
        if (filtered.length > 0) pool = filtered;
      }
      if (difficulties && difficulties.length > 0 && !difficulties.includes('ALL')) {
        const diffSet = new Set(difficulties);
        const filtered = pool.filter((w) => diffSet.has(w.difficulty));
        if (filtered.length > 0) pool = filtered;
      }
    }

    // Avoid words currently visible on screen
    let available = pool.filter((w) => !excludeIds.has(w.id));
    if (available.length === 0) available = pool;

    // Avoid very recently used words when pool is large enough
    const fresh = available.filter((w) => !this.recentWordIds.includes(w.id));
    if (fresh.length > 0) available = fresh;

    // Prioritize previously missed words (~45% chance when present in pool)
    if (preferMissed) {
      const missedIds = new Set(this.storage.getMissedWordIds());
      const missedAvailable = available.filter((w) => missedIds.has(w.id));
      if (missedAvailable.length > 0 && (practiceMissedOnly || Math.random() < 0.45)) {
        const chosen = missedAvailable[Math.floor(Math.random() * missedAvailable.length)];
        this._markRecent(chosen.id);
        return chosen;
      }
    }

    const chosen = available[Math.floor(Math.random() * available.length)];
    this._markRecent(chosen.id);
    return chosen;
  }

  _markRecent(wordId) {
    this.recentWordIds.push(wordId);
    if (this.recentWordIds.length > 14) {
      this.recentWordIds.shift();
    }
  }

  createChallenge(word, direction = LANGUAGE_DIRECTIONS.MIXED) {
    let mode = direction;
    if (mode === LANGUAGE_DIRECTIONS.MIXED) {
      const roll = Math.random();
      if (roll < 0.42) {
        mode = LANGUAGE_DIRECTIONS.VI_TO_EN;
      } else if (roll < 0.72) {
        mode = LANGUAGE_DIRECTIONS.EN_TO_VI;
      } else {
        mode = word.en.length >= 4 ? LANGUAGE_DIRECTIONS.MISSING : LANGUAGE_DIRECTIONS.VI_TO_EN;
      }
    }

    if (mode === LANGUAGE_DIRECTIONS.VI_TO_EN) {
      return {
        word,
        mode,
        expectedLang: 'en',
        modeBadge: 'VI → EN',
        prompt: capitalizeFirst(word.vi),
        expectedDisplay: word.en,
        acceptedAnswers: [word.en],
        placeholder: 'Type English word (no tonal marks)...',
        hiddenIndices: [],
        revealedIndices: []
      };
    }

    if (mode === LANGUAGE_DIRECTIONS.EN_TO_VI) {
      return {
        word,
        mode,
        expectedLang: 'vi',
        modeBadge: 'EN → VI',
        prompt: capitalizeFirst(word.en),
        expectedDisplay: word.vi,
        acceptedAnswers: [word.vi, ...(word.viAlts || [])],
        placeholder: 'Nhập nghĩa tiếng Việt (có dấu)...',
        hiddenIndices: [],
        revealedIndices: []
      };
    }

    // Mode C: Missing Letters (e.g., A _ P L E)
    const upper = word.en.toUpperCase();
    const letterIndices = [];
    for (let i = 0; i < upper.length; i++) {
      if (/[A-Z]/.test(upper[i])) letterIndices.push(i);
    }

    // Hide ~35–45% of letters, always keeping first letter visible when length >= 4 for fairness
    const candidateIndices = letterIndices.length >= 4 ? letterIndices.slice(1) : letterIndices;
    const numToHide = Math.max(1, Math.min(candidateIndices.length, Math.round(letterIndices.length * 0.4)));
    const shuffled = [...candidateIndices].sort(() => Math.random() - 0.5);
    const hiddenIndices = shuffled.slice(0, numToHide).sort((a, b) => a - b);

    return {
      word,
      mode: LANGUAGE_DIRECTIONS.MISSING,
      expectedLang: 'en',
      modeBadge: 'MISSING',
      prompt: this._formatMasked(upper, hiddenIndices, []),
      expectedDisplay: word.en.toUpperCase(),
      acceptedAnswers: [word.en],
      placeholder: 'Complete English word (no tonal marks)...',
      hiddenIndices,
      revealedIndices: []
    };
  }

  _formatMasked(upperWord, hiddenIndices, revealedIndices) {
    const hiddenSet = new Set(hiddenIndices);
    const revealedSet = new Set(revealedIndices);
    return upperWord
      .split('')
      .map((ch, idx) => {
        if (ch === ' ') return '  ';
        if (hiddenSet.has(idx) && !revealedSet.has(idx)) return '_';
        return ch;
      })
      .join(' ');
  }

  validateAnswer(challenge, userInput) {
    const normalizedInput = normalizeAnswer(userInput);
    if (!normalizedInput) return false;
    if (challenge.acceptedAnswers.some((ans) => normalizeAnswer(ans) === normalizedInput)) {
      return true;
    }
    // Safety net: if an English answer still arrived with Telex marks (e.g. fast submit during OS IME composition),
    // also validate its exact Telex-expanded ASCII form (e.g. "trê" -> "tree").
    if (challenge.expectedLang === 'en' && hasVietnameseDiacritics(normalizedInput)) {
      const recovered = normalizeAnswer(expandTelexString(normalizedInput));
      return challenge.acceptedAnswers.some((ans) => normalizeAnswer(ans) === recovered);
    }
    return false;
  }

  applyHint(challenge, hintLevel = 1) {
    if (!challenge) return { text: '', revealedFull: false };

    if (hintLevel >= 2) {
      return {
        text: `Đáp án: ${challenge.expectedDisplay}`,
        revealedFull: true
      };
    }

    // Hint level 1: useful partial reveal
    if (challenge.mode === LANGUAGE_DIRECTIONS.MISSING) {
      const remaining = challenge.hiddenIndices.filter((i) => !challenge.revealedIndices.includes(i));
      if (remaining.length > 0) {
        challenge.revealedIndices.push(remaining[0]);
      }
      const upper = challenge.word.en.toUpperCase();
      challenge.prompt = this._formatMasked(upper, challenge.hiddenIndices, challenge.revealedIndices);
      return {
        text: `Gợi ý: ${challenge.word.vi} (${challenge.prompt})`,
        revealedFull: remaining.length <= 1
      };
    }

    if (challenge.mode === LANGUAGE_DIRECTIONS.VI_TO_EN) {
      const en = challenge.word.en;
      const first = en.charAt(0).toUpperCase();
      const last = en.length > 3 ? en.charAt(en.length - 1).toUpperCase() : '_';
      const middle = en.length > 3 ? ' _'.repeat(en.length - 2) : ' _'.repeat(Math.max(1, en.length - 1));
      const pattern = en.length > 3 ? `${first}${middle} ${last}` : `${first}${middle}`;
      return {
        text: `Gợi ý: ${pattern} (${en.length} chữ cái)`,
        revealedFull: false
      };
    }

    // EN -> VI hint: show first letter of each Vietnamese word
    const viWords = challenge.word.vi.split(' ');
    const maskedVi = viWords
      .map((w) => (w.length > 1 ? `${w[0]}${'_'.repeat(Math.min(w.length - 1, 4))}` : w))
      .join(' ');
    return {
      text: `Gợi ý: ${maskedVi} (${viWords.length} từ)`,
      revealedFull: false
    };
  }
}
