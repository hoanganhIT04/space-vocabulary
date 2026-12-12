import {
  BOSS_GRAMMAR_CHALLENGES,
  CAMPAIGN_LEVELS,
  SPACE_DIALOGUE_SCRIPT,
  SYNONYM_ANTONYM_PAIRS,
  WORD_ICONS
} from './campaignData.js';

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export class LevelManager {
  constructor(vocabularyManager) {
    this.vocab = vocabularyManager;
  }

  getAllLevels() {
    return CAMPAIGN_LEVELS;
  }

  getLevelById(id) {
    return CAMPAIGN_LEVELS.find((l) => l.id === id) || null;
  }

  getNextLevel(id) {
    return this.getLevelById(id + 1);
  }

  pickDistinctWords(count, { topics = ['ALL'], difficulties = ['A1'], minLength = 3, maxLength = 14 } = {}) {
    const picked = [];
    const exclude = new Set();
    for (let i = 0; i < count * 3 && picked.length < count; i++) {
      const w = this.vocab.pickWord({
        topics,
        difficulties,
        excludeIds: exclude,
        preferMissed: true
      });
      exclude.add(w.id);
      if (w.en.length >= minLength && w.en.length <= maxLength && !w.en.includes(' ')) {
        picked.push(w);
      }
    }
    return picked;
  }

  pickDistractors(targetWord, count = 3, difficulties = null) {
    let pool = this.vocab.allWords.filter((w) => w.id !== targetWord.id);
    if (difficulties && difficulties.length) {
      const filtered = pool.filter((w) => difficulties.includes(w.difficulty));
      if (filtered.length >= count) pool = filtered;
    }
    return shuffle(pool).slice(0, count);
  }

  /**
   * LEVEL 01: WORD HACKER — 5 scrambled words + 2 scrambled sentences
   */
  buildWordHackerDeck() {
    const lv = this.getLevelById(1);
    const words = this.pickDistinctWords(7, {
      topics: lv.topics,
      difficulties: lv.difficulties,
      minLength: 4,
      maxLength: 8
    });

    const wordRounds = words.slice(0, 5).map((w) => {
      const letters = w.en.toUpperCase().split('');
      let scrambled = shuffle(letters);
      if (scrambled.join('') === letters.join('')) {
        scrambled = [...letters.slice(1), letters[0]];
      }
      return {
        kind: 'word',
        word: w,
        clueVi: w.vi,
        icon: WORD_ICONS[w.id] || '💻',
        scrambledLetters: scrambled,
        target: w.en.toLowerCase()
      };
    });

    const sentenceRounds = words.slice(5, 7).map((w) => {
      // Clean simple sentence from word.example (limit to <= 8 tokens for clean arcade puzzle)
      const rawTokens = w.example.replace(/[“”"]/g, '').split(/\s+/);
      const tokens = rawTokens.length <= 9 ? rawTokens : ['The', w.en, 'is', 'very', 'important', 'today.'];
      let scrambled = shuffle(tokens);
      if (scrambled.join(' ') === tokens.join(' ')) {
        scrambled = [...tokens.slice(1), tokens[0]];
      }
      return {
        kind: 'sentence',
        word: w,
        clueVi: `Decrypt sentence featuring “${w.en}” (${w.vi})`,
        icon: WORD_ICONS[w.id] || '🖥️',
        scrambledTokens: scrambled,
        targetTokens: tokens,
        targetSentence: tokens.join(' ')
      };
    });

    return [...wordRounds, ...sentenceRounds];
  }

  /**
   * LEVEL 02: WORD CONNECTION — 3 Energy Circuits (EN↔VI, EN↔Image, Synonyms/Antonyms)
   */
  buildWordConnectionCircuits() {
    const lv = this.getLevelById(2);
    const enViWords = this.pickDistinctWords(5, { topics: lv.topics, difficulties: lv.difficulties });
    const imgWords = this.pickDistinctWords(5, {
      topics: ['Animals', 'Food', 'Nature', 'Travel'],
      difficulties: ['A1', 'A2']
    });
    const synAntPairs = shuffle(SYNONYM_ANTONYM_PAIRS).slice(0, 5);

    return [
      {
        id: 1,
        title: 'Circuit 1: English ↔ Vietnamese',
        subtitle: 'Connect each English terminal to its Vietnamese meaning',
        pairs: enViWords.map((w) => ({
          pairId: w.id,
          word: w,
          leftLabel: w.en,
          rightLabel: w.vi,
          badge: w.difficulty
        }))
      },
      {
        id: 2,
        title: 'Circuit 2: English ↔ Visual Specimen',
        subtitle: 'Connect each English word to its matching icon',
        pairs: imgWords.map((w) => ({
          pairId: w.id,
          word: w,
          leftLabel: w.en,
          rightLabel: `${WORD_ICONS[w.id] || '✨'}`,
          rightHint: w.topic,
          isVisual: true,
          badge: w.topic
        }))
      },
      {
        id: 3,
        title: 'Circuit 3: Synonyms & Antonyms',
        subtitle: 'Connect each word to its matching Synonym or Antonym',
        pairs: synAntPairs.map((p, idx) => ({
          pairId: `sa-${idx}-${p.wordId}`,
          word: this.vocab.getWordById(p.wordId),
          leftLabel: `${p.left}`,
          leftTag: p.relation,
          rightLabel: p.right,
          badge: p.relation
        }))
      }
    ];
  }

  /**
   * LEVEL 03: ALIEN EXPLORER — 2 Zones (Valley + Crystal Canyon), 3 quest targets + 4 decoys per zone
   */
  buildAlienExplorerZones() {
    const lv = this.getLevelById(3);
    const zone1Pool = this.pickDistinctWords(7, {
      topics: ['Animals', 'Food', 'Nature'],
      difficulties: ['A1']
    });
    const zone2Pool = this.pickDistinctWords(7, {
      topics: lv.topics,
      difficulties: ['A1', 'A2']
    });

    const makeZone = (id, name, npcName, pool) => {
      const quests = pool.slice(0, 3).map((w) => ({
        word: w,
        icon: WORD_ICONS[w.id] || '🌟',
        questText: `Find the ${w.en}!`,
        clueVi: w.vi
      }));
      const objects = shuffle(pool).map((w) => ({
        word: w,
        icon: WORD_ICONS[w.id] || '🌟',
        isQuestTarget: quests.some((q) => q.word.id === w.id)
      }));
      return { id, name, npcName, quests, objects };
    };

    return [
      makeZone(1, 'Emerald Valley', 'Scout Zorblax', zone1Pool),
      makeZone(2, 'Crystal Canyon', 'Botanist Lyra', zone2Pool)
    ];
  }

  /**
   * LEVEL 04: SPACE RADIO — 3 Frequency Bands (3 Word Pronunciation, 3 Short Sentences, 2 Listening Gap Fill)
   */
  buildSpaceRadioTransmissions() {
    const lv = this.getLevelById(4);
    const words = this.pickDistinctWords(8, { topics: lv.topics, difficulties: lv.difficulties });

    const band1 = words.slice(0, 3).map((w) => {
      const dist = this.pickDistractors(w, 3, lv.difficulties);
      return {
        band: 1,
        bandLabel: 'BAND 1 • WORD PRONUNCIATION',
        kind: 'word_choice',
        word: w,
        speakText: w.en,
        prompt: 'Listen to the spoken English word and lock onto the matching frequency:',
        clueVi: `Nghĩa: ${w.vi}`,
        choices: shuffle([w, ...dist]).map((c) => ({
          id: c.id,
          label: c.en,
          isCorrect: c.id === w.id
        }))
      };
    });

    const band2 = words.slice(3, 6).map((w) => {
      const dist = this.pickDistractors(w, 2, lv.difficulties);
      return {
        band: 2,
        bandLabel: 'BAND 2 • SHORT SENTENCE LISTENING',
        kind: 'sentence_choice',
        word: w,
        speakText: w.example,
        prompt: 'Listen to the short English broadcast and pick the exact sentence you heard:',
        clueVi: `Từ khóa: ${w.vi}`,
        choices: shuffle([w, ...dist]).map((c) => ({
          id: c.id,
          label: c.example,
          isCorrect: c.id === w.id
        }))
      };
    });

    const band3 = words.slice(6, 8).map((w) => {
      const regex = new RegExp(`\\b${w.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es|ed|ing)?\\b`, 'i');
      const match = w.example.match(regex);
      const expectedAnswer = match ? match[0] : w.en;
      const speakText = match ? w.example : `I heard the word ${w.en} on the radio.`;
      const blanked = speakText.replace(regex, '______');
      return {
        band: 3,
        bandLabel: 'BAND 3 • LISTEN & FILL MISSING WORD',
        kind: 'gap_fill',
        word: w,
        speakText,
        prompt: blanked,
        clueVi: `Nghe và gõ từ còn thiếu (${w.vi})`,
        expectedAnswer
      };
    });

    return [...band1, ...band2, ...band3];
  }

  /**
   * LEVEL 05: SPACE DIALOGUE — 7 interactive NPC dialogue turns
   */
  buildSpaceDialogueScript() {
    return SPACE_DIALOGUE_SCRIPT.map((turn) => ({
      ...turn,
      word: this.vocab.getWordById(turn.wordId),
      shuffledWords: turn.words ? shuffle(turn.words) : null
    }));
  }

  /**
   * LEVEL 06: VOCABULARY BOSS — Dynamic multi-skill boss attacks (Vocab, Spelling, Listening, Grammar)
   */
  generateBossChallenge(stepIndex, usedWordIds = new Set()) {
    const cycle = ['vocab', 'spelling', 'listening', 'grammar'];
    const kind = cycle[stepIndex % cycle.length];

    if (kind === 'grammar') {
      const g = BOSS_GRAMMAR_CHALLENGES[Math.floor(stepIndex / 4) % BOSS_GRAMMAR_CHALLENGES.length];
      return {
        kind: 'grammar',
        phaseLabel: 'GRAMMAR SHIELD',
        word: this.vocab.getWordById(g.wordId),
        prompt: g.prompt,
        choices: shuffle(g.choices),
        explanation: g.explanation
      };
    }

    const w = this.vocab.pickWord({
      topics: ['ALL'],
      difficulties: ['A1', 'A2', 'B1'],
      excludeIds: usedWordIds,
      preferMissed: true
    });
    usedWordIds.add(w.id);

    if (kind === 'vocab') {
      const dist = this.pickDistractors(w, 3, ['A1', 'A2', 'B1']);
      return {
        kind: 'vocab',
        phaseLabel: 'VOCABULARY STRIKE',
        word: w,
        icon: WORD_ICONS[w.id] || '⚡',
        prompt: `Translate to English: “${w.vi}”`,
        choices: shuffle([w, ...dist]).map((c) => ({
          id: c.id,
          label: c.en,
          isCorrect: c.id === w.id
        }))
      };
    }

    if (kind === 'spelling') {
      const missing = this.vocab.createChallenge(w, 'missing');
      return {
        kind: 'spelling',
        phaseLabel: 'SPELLING BREACH',
        word: w,
        prompt: missing.prompt,
        subPrompt: `Type the complete English word for “${w.vi}”`,
        expectedAnswer: w.en
      };
    }

    // Listening
    const dist = this.pickDistractors(w, 3, ['A1', 'A2', 'B1']);
    return {
      kind: 'listening',
      phaseLabel: 'SONIC DISRUPTION',
      word: w,
      speakText: w.en,
      prompt: 'Listen to the transmission and select the spoken English word:',
      subPrompt: `Clue: ${w.vi}`,
      choices: shuffle([w, ...dist]).map((c) => ({
        id: c.id,
        label: c.en,
        isCorrect: c.id === w.id
      }))
    };
  }
}
