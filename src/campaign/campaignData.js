/**
 * JOURNEY TO THE UNKNOWN — 6-Level Language-Learning Campaign
 * Each level is a genuinely distinct playable mini-game with its own Phaser scene,
 * mechanics, UI layout, environment, and language focus.
 */

export const WORD_ICONS = {
  'ani-01': '🐱', 'ani-02': '🐶', 'ani-03': '🐦', 'ani-04': '🐟',
  'ani-05': '🐘', 'ani-06': '🐒', 'ani-07': '🐇', 'ani-08': '🐬',
  'ani-09': '🦋', 'ani-10': '🐧', 'ani-11': '🐿️', 'ani-12': '🦁',
  'ani-13': '🏞️', 'ani-14': '🐋', 'ani-15': '🦎', 'ani-16': '🦉',
  'foo-01': '🍎', 'foo-02': '🍞', 'foo-03': '💧', 'foo-04': '🥛',
  'foo-05': '🍌', 'foo-06': '🧀', 'foo-07': '🍳', 'foo-08': '🥦',
  'foo-09': '😋', 'foo-10': '📜', 'foo-11': '🧂', 'foo-12': '🌶️',
  'foo-13': '🍵', 'foo-14': '🥗', 'foo-15': '🍽️', 'foo-16': '🍜',
  'tra-01': '🚆', 'tra-02': '🏨', 'tra-03': '🎫', 'tra-04': '🗺️',
  'tra-05': '✈️', 'tra-06': '🏖️', 'tra-07': '🛂', 'tra-08': '🧳',
  'tra-09': '🧭', 'tra-10': '📸', 'tra-11': '📍', 'tra-12': '🛫',
  'tra-13': '🎁', 'tra-14': '⛰️', 'tra-15': '🗓️', 'tra-16': '🛏️',
  'tec-01': '💻', 'tec-02': '📱', 'tec-03': '🖥️', 'tec-04': '📧',
  'tec-05': '📷', 'tec-06': '🤖', 'tec-07': '⌨️', 'tec-08': '🔐',
  'tec-09': '⚙️', 'tec-10': '⬇️', 'tec-11': '🗄️', 'tec-12': '🌐',
  'tec-13': '🛰️', 'tec-14': '📶', 'tec-15': '🧮', 'tec-16': '🛡️',
  'edu-01': '📖', 'edu-02': '👩‍🏫', 'edu-03': '🧑‍🎓', 'edu-04': '🏫',
  'edu-05': '✏️', 'edu-06': '📝', 'edu-07': '📓', 'edu-08': '🏛️',
  'edu-09': '🔬', 'edu-10': '📋', 'edu-11': '💡', 'edu-12': '🔍',
  'edu-13': '🎓', 'edu-14': '🏅', 'edu-15': '📚', 'edu-16': '🧪',
  'dai-01': '🏠', 'dai-02': '👨‍👩‍👧', 'dai-03': '🤝', 'dai-04': '😄',
  'dai-05': '✨', 'dai-06': '⏰', 'dai-07': '🌅', 'dai-08': '🏘️',
  'dai-09': '📅', 'dai-10': '🎨', 'dai-11': '🔄', 'dai-12': '🧹',
  'dai-13': '💰', 'dai-14': '🙏', 'dai-15': '⏱️', 'dai-16': '💪',
  'nat-01': '☀️', 'nat-02': '🌙', 'nat-03': '⭐', 'nat-04': '🌳',
  'nat-05': '🏞️', 'nat-06': '🌧️', 'nat-07': '🏔️', 'nat-08': '🌲',
  'nat-09': '🌊', 'nat-10': '⛅', 'nat-11': '🌋', 'nat-12': '🌍',
  'nat-13': '🌇', 'nat-14': '🧊', 'nat-15': '🪸', 'nat-16': '🌌',
  'hea-01': '🩺', 'hea-02': '😴', 'hea-03': '❤️', 'hea-04': '💪',
  'hea-05': '🏥', 'hea-06': '🥱', 'hea-07': '💊', 'hea-08': '🏃',
  'hea-09': '🤕', 'hea-10': '🥦', 'hea-11': '🤒', 'hea-12': '🩹',
  'hea-13': '🛡️', 'hea-14': '⚡', 'hea-15': '📋', 'hea-16': '🧘'
};

export const CAMPAIGN_LEVELS = [
  {
    id: 1,
    code: 'LEVEL 01',
    name: 'Word Hacker',
    sceneKey: 'WordHackerScene',
    location: 'Abandoned Space Station',
    icon: '💻',
    accentHex: '#38bdf8',
    bgHex: '#06101f',
    topic: 'Everyday & Space Basics',
    topics: ['Food', 'Daily Life', 'Technology', 'Nature'],
    difficulty: 'A1',
    difficulties: ['A1'],
    languageFocus: 'Spelling • Vocabulary • Word Formation',
    storyIntro:
      'Your ship docks at a dark abandoned space station. Its mainframe was scrambled by the mysterious energy blast — decrypt the code words and logs to reboot it.',
    transmission: {
      speaker: 'ARIA-9 (Ship AI)',
      text: 'Station computer offline! Rearrange scrambled English letters (e.g. PPAEL → APPLE) and decrypt final command sentences to restore power.'
    },
    objective: 'Decrypt 5 scrambled words + 2 scrambled sentences to restore the station computer.',
    instructions: 'Click letter tiles in order (or type directly on keyboard) to unscramble each word. In the final stage, arrange the word blocks to rebuild full English sentences.',
    optionalObjective: 'Finish under 120s with ≥ 85% accuracy',
    targetTimeSec: 120,
    postStory: 'The station computer has been restored! Its star charts point toward a nearby Energy Restoration Station.',
    rewardXp: 150,
    rewardCoins: 80
  },
  {
    id: 2,
    code: 'LEVEL 02',
    name: 'Word Connection',
    sceneKey: 'WordConnectionScene',
    location: 'Energy Restoration Station',
    icon: '⚡',
    accentHex: '#facc15',
    bgHex: '#120f05',
    topic: 'Meanings, Visuals & Synonyms/Antonyms',
    topics: ['Animals', 'Food', 'Daily Life', 'Health', 'Nature'],
    difficulty: 'A1–A2',
    difficulties: ['A1', 'A2'],
    languageFocus: 'Vocabulary Recognition • Associations • Synonyms & Antonyms',
    storyIntro:
      'The galaxy’s energy relay grid is severed! Reconnect matching linguistic power conduits across 3 circuits to bring the energy network back online.',
    transmission: {
      speaker: 'Grid Relay Unit #02',
      text: 'Power circuits disconnected! Link English words to Vietnamese meanings, visual icons, and synonym/antonym pairs. Chain matches for combo power surges!'
    },
    objective: 'Complete all 3 Energy Circuits (15 total connections).',
    instructions: 'Click a node on the left column, then click its matching node on the right column to weld an energy cable. Consecutive correct links multiply your combo bonus!',
    optionalObjective: 'Reach a 5x connection combo streak',
    targetTimeSec: 135,
    postStory: 'The energy network is operational! Long-range scanners detect a living alien planet broadcasting a faint distress pulse.',
    rewardXp: 200,
    rewardCoins: 110
  },
  {
    id: 3,
    code: 'LEVEL 03',
    name: 'Alien Explorer',
    sceneKey: 'AlienExplorerScene',
    location: 'Unknown Alien Planet',
    icon: '🪐',
    accentHex: '#34d399',
    bgHex: '#051a14',
    topic: 'Animals, Food, Nature & Objects',
    topics: ['Animals', 'Food', 'Nature', 'Travel', 'Education'],
    difficulty: 'A1–A2',
    difficulties: ['A1', 'A2'],
    languageFocus: 'Vocabulary • Object Recognition • Contextual Learning',
    storyIntro:
      'Touchdown on an uncharted emerald world! Friendly alien scouts need specific Earth-like items before they can unlock the canyon leading to the signal tower.',
    transmission: {
      speaker: 'Scout Zorblax (Alien NPC)',
      text: 'Greetings explorer! Walk across our valley, read my English requests (like "Find the apple"), and collect the exact objects while avoiding decoys!'
    },
    objective: 'Complete 3 Valley quests to unlock Crystal Canyon, then complete 3 Canyon quests (6 total).',
    instructions: 'Move your explorer with WASD / Arrow Keys (or click/tap anywhere on the terrain to walk). Walk up to the requested object (or click it when nearby) to collect it!',
    optionalObjective: 'Collect the hidden Bonus Star Crystal in Crystal Canyon',
    targetTimeSec: 150,
    postStory: 'The alien planet reveals a mysterious radio signal pulsing from an orbital Communication Satellite!',
    rewardXp: 250,
    rewardCoins: 140
  },
  {
    id: 4,
    code: 'LEVEL 04',
    name: 'Space Radio',
    sceneKey: 'SpaceRadioScene',
    location: 'Communication Satellite',
    icon: '📡',
    accentHex: '#a855f7',
    bgHex: '#130824',
    topic: 'Listening, Pronunciation & Sentences',
    topics: ['Travel', 'Technology', 'Nature', 'Daily Life', 'Health'],
    difficulty: 'A2',
    difficulties: ['A1', 'A2'],
    languageFocus: 'Listening • Pronunciation Recognition • Comprehension',
    storyIntro:
      'Orbiting the Communication Satellite, static-filled audio broadcasts loop across space. Tune into spoken English words and sentences to lock onto the transmitter.',
    transmission: {
      speaker: 'ARIA-9 (Ship AI)',
      text: 'Audio receivers calibrated! Listen carefully to each English broadcast, use Replay or Slow Speed whenever needed, and fill the missing words in damaged transmissions.'
    },
    objective: 'Decode 8 audio transmissions across 3 Frequency Bands (Words, Sentences, Gap Fill).',
    instructions: 'Press Replay (or Slow 0.7x) to hear the English pronunciation. Select the matching word/sentence in Bands 1–2, then type the missing spoken word in Band 3.',
    optionalObjective: 'Decode with ≥ 85% listening accuracy',
    targetTimeSec: 150,
    postStory: 'The signal has been traced straight to the Alien Communication Center — someone there witnessed the explosion!',
    rewardXp: 300,
    rewardCoins: 170
  },
  {
    id: 5,
    code: 'LEVEL 05',
    name: 'Space Dialogue',
    sceneKey: 'SpaceDialogueScene',
    location: 'Alien Communication Center',
    icon: '👽',
    accentHex: '#fb923c',
    bgHex: '#1c0c08',
    topic: 'Real Conversations & Grammar',
    topics: ['Daily Life', 'Travel', 'Technology', 'Education'],
    difficulty: 'A2–B1',
    difficulties: ['A2', 'B1'],
    languageFocus: 'Communication • Grammar • Sentence Structure • Practical English',
    storyIntro:
      'Inside the Alien Communication Center, Ambassador Vex holds the black-box records of the cosmic blast. Communicate clearly in English to earn his trust and learn the truth.',
    transmission: {
      speaker: 'Ambassador Vex',
      text: 'Welcome, traveler from Earth! Let us speak in English. Choose natural replies, build clear sentences, and answer my final questions to uncover what caused the explosion.'
    },
    objective: 'Complete all 7 Diplomatic Dialogue exchanges (Responses, Sentence Builder & Typed Replies).',
    instructions: 'Read Ambassador Vex’s message carefully. Choose the best English response, assemble grammatical sentences from word chips, and type key answers in the final exchange.',
    optionalObjective: 'Finish with ≤ 1 communication error',
    targetTimeSec: 165,
    postStory: 'You discovered the source of the explosion: a rogue AI entity called THE LEXICON OVERLORD shattered the Final Cosmic Portal!',
    rewardXp: 360,
    rewardCoins: 210
  },
  {
    id: 6,
    code: 'LEVEL 06',
    name: 'Vocabulary Boss',
    sceneKey: 'VocabularyBossScene',
    location: 'Final Cosmic Portal',
    icon: '👾',
    accentHex: '#f43f5e',
    bgHex: '#14061b',
    topic: 'Comprehensive Mastery (All Topics)',
    topics: ['ALL'],
    difficulty: 'A2–B1',
    difficulties: ['A1', 'A2', 'B1'],
    languageFocus: 'Vocabulary • Spelling • Listening • Grammar Recall',
    storyIntro:
      'At the heart of the fractured Cosmic Portal hovers THE LEXICON OVERLORD. Combine every skill from your journey — vocabulary, spelling, listening, and grammar — to defeat it!',
    transmission: {
      speaker: 'THE LEXICON OVERLORD',
      text: 'Silence shall rule this galaxy! Every correct English strike weakens my core — every mistake feeds my cosmic cannon!'
    },
    objective: 'Deplete the Lexicon Overlord’s 10 HP bar while protecting your spaceship (4 Shields)!',
    instructions: 'Answer Vocabulary, Spelling, Listening, and Grammar challenges to fire plasma strikes at the Boss. Wrong answers trigger a Boss counter-attack (-1 Shield).',
    optionalObjective: 'Defeat the Boss with ≥ 3 Shields remaining',
    targetTimeSec: 180,
    postStory: 'The final enemy is defeated and the galaxy’s communication network is fully restored! Earth awaits your return!',
    rewardXp: 500,
    rewardCoins: 350,
    isFinalBoss: true
  }
];

// Curated Synonym & Antonym Pairs linked to shared VOCABULARY_DATA words (for Level 02 Circuit 3)
export const SYNONYM_ANTONYM_PAIRS = [
  { wordId: 'dai-04', left: 'happy', right: 'joyful', relation: 'SYNONYM' },
  { wordId: 'dai-05', left: 'beautiful', right: 'pretty', relation: 'SYNONYM' },
  { wordId: 'foo-09', left: 'delicious', right: 'tasty', relation: 'SYNONYM' },
  { wordId: 'hea-04', left: 'strong', right: 'weak', relation: 'ANTONYM' },
  { wordId: 'hea-06', left: 'tired', right: 'energetic', relation: 'ANTONYM' },
  { wordId: 'hea-10', left: 'healthy', right: 'sick', relation: 'ANTONYM' },
  { wordId: 'tra-09', left: 'journey', right: 'trip', relation: 'SYNONYM' },
  { wordId: 'edu-11', left: 'knowledge', right: 'wisdom', relation: 'SYNONYM' },
  { wordId: 'dai-15', left: 'punctual', right: 'late', relation: 'ANTONYM' },
  { wordId: 'dai-14', left: 'grateful', right: 'thankful', relation: 'SYNONYM' }
];

// Level 05: Space Dialogue Conversation Script (3 phases: Choices, Sentence Arrangement, Typed Reply)
export const SPACE_DIALOGUE_SCRIPT = [
  {
    id: 'dlg-1',
    phase: 'choice',
    wordId: 'dai-04',
    speaker: 'Ambassador Vex',
    mood: 'curious',
    situation: 'Greeting at the Alien Communication Center',
    npcLine: 'Welcome, traveler from Earth! How are you feeling after flying through the storm?',
    choices: [
      {
        text: "I'm fine, thank you! It's great to meet you.",
        isCorrect: true,
        explanation: 'Correct! A polite, natural response to "How are you?"'
      },
      {
        text: 'I am 25 years old yesterday.',
        isCorrect: false,
        explanation: 'This answers an age question and mixes tenses ("am" with "yesterday"). Respond with how you feel!'
      },
      {
        text: 'Yes, the apple is on the table.',
        isCorrect: false,
        explanation: 'This is off-topic. Answer the greeting about how you are feeling.'
      }
    ]
  },
  {
    id: 'dlg-2',
    phase: 'choice',
    wordId: 'tra-04',
    speaker: 'Ambassador Vex',
    mood: 'friendly',
    situation: 'Asking politely for portal coordinates',
    npcLine: 'Our archives hold the star map to Earth. How would you politely ask to see it?',
    choices: [
      {
        text: 'Give map now!',
        isCorrect: false,
        explanation: 'Too abrupt and missing an article ("the"). Use "Could you..." for polite requests.'
      },
      {
        text: 'Could you please show me the star map?',
        isCorrect: true,
        explanation: 'Great! "Could you please + verb..." is polite and grammatically accurate.'
      },
      {
        text: 'Where are you going to eat map?',
        isCorrect: false,
        explanation: 'Wrong verb ("eat") and doesn’t ask to see the map.'
      }
    ]
  },
  {
    id: 'dlg-3',
    phase: 'choice',
    wordId: 'tec-12',
    speaker: 'Ambassador Vex',
    mood: 'serious',
    situation: 'Explaining why you came',
    npcLine: 'Why did you repair our space radio and energy network?',
    choices: [
      {
        text: 'Because I want to restore the network and return home.',
        isCorrect: true,
        explanation: 'Perfect! "Because + subject + verb" clearly explains a reason.'
      },
      {
        text: 'Because wanting home yesterday.',
        isCorrect: false,
        explanation: 'Missing a subject ("I") and finite verb ("want").'
      },
      {
        text: 'No, I do not have a bicycle.',
        isCorrect: false,
        explanation: 'A "Why" question expects a reason ("Because..."), not an unrelated "No".'
      }
    ]
  },
  {
    id: 'dlg-4',
    phase: 'arrange',
    wordId: 'nat-16',
    speaker: 'Ambassador Vex',
    mood: 'curious',
    situation: 'Asking about the mysterious explosion',
    npcLine: 'You want to know what caused the blast. Ask me properly by arranging the words:',
    promptVi: 'Sắp xếp câu: "Điều gì đã gây ra vụ nổ năng lượng?"',
    correctSentence: 'What caused the energy explosion?',
    words: ['What', 'caused', 'the', 'energy', 'explosion?'],
    explanation: 'Question structure: Question word ("What") + past verb ("caused") + object ("the energy explosion?").'
  },
  {
    id: 'dlg-5',
    phase: 'arrange',
    wordId: 'dai-03',
    speaker: 'Ambassador Vex',
    mood: 'friendly',
    situation: 'Offering teamwork to stop the Overlord',
    npcLine: 'The Lexicon Overlord caused the explosion at the Final Portal! How will you respond?',
    promptVi: 'Sắp xếp câu: "Chúng ta có thể hợp tác cùng nhau để đánh bại nó."',
    correctSentence: 'We can work together to defeat it.',
    words: ['We', 'can', 'work', 'together', 'to', 'defeat', 'it.'],
    explanation: 'Modal verb order: Subject ("We") + modal ("can") + base verb ("work together to defeat it.").'
  },
  {
    id: 'dlg-6',
    phase: 'typed',
    wordId: 'tec-08',
    speaker: 'Ambassador Vex',
    mood: 'serious',
    situation: 'Unlocking the Portal Coordinates Vault',
    npcLine: 'Before I open the portal coordinates, complete this sentence with the English word for "mật khẩu":',
    sentenceTemplate: 'Please enter the secret ______ to unlock the vault.',
    clueVi: 'Gợi ý: mật khẩu (bắt đầu bằng P)',
    acceptedAnswers: ['password'],
    explanation: 'The English word for "mật khẩu" is "password".'
  },
  {
    id: 'dlg-7',
    phase: 'typed',
    wordId: 'dai-14',
    speaker: 'Ambassador Vex',
    mood: 'happy',
    situation: 'Thanking the Ambassador before the Final Battle',
    npcLine: 'The portal coordinates are uploaded to your ship! Express your gratitude by completing the reply:',
    sentenceTemplate: '______ you so much for helping me find the way home!',
    clueVi: 'Gợi ý: cảm ơn (Thank / Thanks — điền 1 từ)',
    acceptedAnswers: ['thank'],
    explanation: 'Before "you", we always use "Thank" ("Thank you so much!"), not "Thanks you".'
  }
];

// Level 06: Grammar Boss Challenges (combined with Vocab, Spelling, and Listening from VocabularyManager)
export const BOSS_GRAMMAR_CHALLENGES = [
  {
    wordId: 'dai-02',
    prompt: 'Choose the grammatically correct sentence:',
    choices: [
      { id: 'a', label: 'My family always has dinner together.', isCorrect: true },
      { id: 'b', label: 'My family always having dinner together.', isCorrect: false },
      { id: 'c', label: 'My family are always has dinner together.', isCorrect: false }
    ],
    explanation: '"My family" takes singular present simple verb "has".'
  },
  {
    wordId: 'tra-05',
    prompt: 'Fill in the correct verb form: "She ___ at the airport two hours ago."',
    choices: [
      { id: 'a', label: 'arrived', isCorrect: true },
      { id: 'b', label: 'arriving', isCorrect: false },
      { id: 'c', label: 'arrives', isCorrect: false }
    ],
    explanation: '"two hours ago" indicates past simple tense → "arrived".'
  },
  {
    wordId: 'edu-08',
    prompt: 'Choose the right preposition: "I study English ___ the library."',
    choices: [
      { id: 'a', label: 'in', isCorrect: true },
      { id: 'b', label: 'on', isCorrect: false },
      { id: 'c', label: 'to', isCorrect: false }
    ],
    explanation: 'We use "in" (or "at") for enclosed buildings like "in the library".'
  },
  {
    wordId: 'nat-03',
    prompt: 'Select the correct plural sentence:',
    choices: [
      { id: 'a', label: 'Thousands of stars twinkle in the night sky.', isCorrect: true },
      { id: 'b', label: 'Thousands of star twinkles in the night sky.', isCorrect: false },
      { id: 'c', label: 'Thousand of stars twinkling in the night sky.', isCorrect: false }
    ],
    explanation: 'Plural subject "Thousands of stars" pairs with base verb "twinkle".'
  },
  {
    wordId: 'hea-02',
    prompt: 'Choose the correct modal sentence:',
    choices: [
      { id: 'a', label: 'You should sleep eight hours every night.', isCorrect: true },
      { id: 'b', label: 'You should to sleeping eight hours every night.', isCorrect: false },
      { id: 'c', label: 'You shoulds sleep eight hours every night.', isCorrect: false }
    ],
    explanation: 'After modal verb "should", always use the base infinitive without "to" → "should sleep".'
  }
];
