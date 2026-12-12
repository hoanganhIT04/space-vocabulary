import { normalizeAnswer } from '../managers/VocabularyManager.js';
import {
  TelexEnglishGuard,
  expandTelexString,
  hardwareCodeToChar,
  hasVietnameseDiacritics,
  stripImeDummyChars
} from '../utils/telexGuard.js';

/**
 * Unified UI & Mini-Game Controller for the 6-Level Story Campaign: JOURNEY TO THE UNKNOWN.
 * Each of the 6 levels has its own distinct layout, mechanics, interactions, and completion condition:
 *   01: Word Hacker      (Scrambled letter tiles + typing + scrambled sentences)
 *   02: Word Connection  (Two-column cable-linking board across EN-VI, Images, Synonyms/Antonyms)
 *   03: Alien Explorer   (Live 2D Phaser planet exploration HUD + NPC quests)
 *   04: Space Radio      (Satellite audio tuner: words, short sentences, listening gap-fill)
 *   05: Space Dialogue   (Alien NPC conversation with choices, sentence builder, typed reply & explanations)
 *   06: Vocabulary Boss  (Lexicon Overlord 10 HP multi-skill showdown + Campaign Ending Cinematic)
 */
export class CampaignUIManager {
  constructor({ game, campaign, storage, audio, eventBus, onExitToMainMenu }) {
    this.game = game;
    this.campaign = campaign;
    this.storage = storage;
    this.audio = audio;
    this.events = eventBus;
    this.onExitToMainMenu = onExitToMainMenu;

    this.activeLevel = null;
    this.nextLevelId = null;
    this.endingSlides = null;
    this.endingSlideIdx = 0;
    this._sessionId = 0;
    this._pendingTimeouts = new Set();

    // Active mini-game runtime states
    this.hackerState = null;
    this.connectState = null;
    this.radioState = null;
    this.dialogueState = null;
    this.bossState = null;

    this._cacheElements();
    this._bindGlobalCampaignButtons();
    this._bindMiniGameEvents();
    this._bindCampaignBusEvents();
  }

  _cacheElements() {
    this.screens = {
      map: document.getElementById('screen-c6-map'),
      intro: document.getElementById('screen-c6-intro'),
      result: document.getElementById('screen-c6-result'),
      mgHacker: document.getElementById('mg-word-hacker'),
      mgConnect: document.getElementById('mg-word-connection'),
      mgExplorer: document.getElementById('mg-alien-explorer'),
      mgRadio: document.getElementById('mg-space-radio'),
      mgDialogue: document.getElementById('mg-space-dialogue'),
      mgBoss: document.getElementById('mg-vocab-boss')
    };

    // Map
    this.mapStars = document.getElementById('c6-map-stars');
    this.mapCompleted = document.getElementById('c6-map-completed');
    this.mapXp = document.getElementById('c6-map-xp');
    this.mapCoins = document.getElementById('c6-map-coins');
    this.mapNotice = document.getElementById('c6-map-notice');
    this.mapNodes = document.getElementById('c6-map-nodes');

    // Intro
    this.introCode = document.getElementById('c6-intro-code');
    this.introTitle = document.getElementById('c6-intro-title');
    this.introLoc = document.getElementById('c6-intro-loc');
    this.introStory = document.getElementById('c6-intro-story');
    this.introSpeaker = document.getElementById('c6-intro-speaker');
    this.introTrans = document.getElementById('c6-intro-trans');
    this.introObj = document.getElementById('c6-intro-obj');
    this.introInstr = document.getElementById('c6-intro-instr');
    this.introTopic = document.getElementById('c6-intro-topic');
    this.introDiff = document.getElementById('c6-intro-diff');
    this.introFocus = document.getElementById('c6-intro-focus');
    this.introBest = document.getElementById('c6-intro-best');

    // Level 01: Word Hacker
    this.hkProgress = document.getElementById('hk-progress');
    this.hkIntegrityBar = document.getElementById('hk-integrity-bar');
    this.hkScore = document.getElementById('hk-score');
    this.hkModeTag = document.getElementById('hk-mode-tag');
    this.hkClue = document.getElementById('hk-clue');
    this.hkAnswerSlots = document.getElementById('hk-answer-slots');
    this.hkTilePool = document.getElementById('hk-tile-pool');
    this.hkForm = document.getElementById('hk-form');
    this.hkInput = document.getElementById('hk-input');
    this.hkFeedback = document.getElementById('hk-feedback');

    // Level 02: Word Connection
    this.cnCircuitTitle = document.getElementById('cn-circuit-title');
    this.cnCircuitSub = document.getElementById('cn-circuit-sub');
    this.cnCombo = document.getElementById('cn-combo');
    this.cnScore = document.getElementById('cn-score');
    this.cnLeftCol = document.getElementById('cn-left-col');
    this.cnRightCol = document.getElementById('cn-right-col');
    this.cnSvg = document.getElementById('cn-wires-svg');
    this.cnFeedback = document.getElementById('cn-feedback');

    // Level 03: Alien Explorer HUD
    this.exZone = document.getElementById('ex-zone-name');
    this.exNpc = document.getElementById('ex-npc-name');
    this.exQuest = document.getElementById('ex-quest-text');
    this.exClue = document.getElementById('ex-clue-vi');
    this.exProgress = document.getElementById('ex-progress');
    this.exScore = document.getElementById('ex-score');
    this.exFeedback = document.getElementById('ex-feedback');

    // Level 04: Space Radio
    this.rdBand = document.getElementById('rd-band-label');
    this.rdProgress = document.getElementById('rd-progress');
    this.rdScore = document.getElementById('rd-score');
    this.rdPrompt = document.getElementById('rd-prompt');
    this.rdClue = document.getElementById('rd-clue');
    this.rdChoices = document.getElementById('rd-choices');
    this.rdForm = document.getElementById('rd-form');
    this.rdInput = document.getElementById('rd-input');
    this.rdFeedback = document.getElementById('rd-feedback');

    // Level 05: Space Dialogue
    this.dgProgress = document.getElementById('dg-progress');
    this.dgScore = document.getElementById('dg-score');
    this.dgSituation = document.getElementById('dg-situation');
    this.dgLog = document.getElementById('dg-chat-log');
    this.dgChoices = document.getElementById('dg-choices');
    this.dgArrangeWrap = document.getElementById('dg-arrange-wrap');
    this.dgArrangePreview = document.getElementById('dg-arrange-preview');
    this.dgArrangePool = document.getElementById('dg-arrange-pool');
    this.dgForm = document.getElementById('dg-form');
    this.dgTemplate = document.getElementById('dg-typed-template');
    this.dgInput = document.getElementById('dg-input');
    this.dgExplain = document.getElementById('dg-explain');

    // Level 06: Vocabulary Boss
    this.bsHpText = document.getElementById('bs-hp-text');
    this.bsHpFill = document.getElementById('bs-hp-fill');
    this.bsShields = document.getElementById('bs-shields');
    this.bsScore = document.getElementById('bs-score');
    this.bsPhaseTag = document.getElementById('bs-phase-tag');
    this.bsPrompt = document.getElementById('bs-prompt');
    this.bsSub = document.getElementById('bs-sub');
    this.bsSpeakBtn = document.getElementById('bs-speak-btn');
    this.bsChoices = document.getElementById('bs-choices');
    this.bsForm = document.getElementById('bs-form');
    this.bsInput = document.getElementById('bs-input');
    this.bsFeedback = document.getElementById('bs-feedback');

    // Result & Ending
    this.resTitle = document.getElementById('c6-res-title');
    this.resSubtitle = document.getElementById('c6-res-subtitle');
    this.resStars = document.getElementById('c6-res-stars');
    this.resStoryBox = document.getElementById('c6-res-story-box');
    this.resStoryText = document.getElementById('c6-res-story-text');
    this.resEndingBox = document.getElementById('c6-res-ending-box');
    this.resEndingSpeaker = document.getElementById('c6-res-ending-speaker');
    this.resEndingTitle = document.getElementById('c6-res-ending-title');
    this.resEndingText = document.getElementById('c6-res-ending-text');
    this.resScore = document.getElementById('c6-res-score');
    this.resAccuracy = document.getElementById('c6-res-accuracy');
    this.resTime = document.getElementById('c6-res-time');
    this.resXp = document.getElementById('c6-res-xp');
    this.resCoins = document.getElementById('c6-res-coins');
    this.resOptional = document.getElementById('c6-res-optional');
    this.resVocabList = document.getElementById('c6-res-vocab-list');
    this.btnResNext = document.getElementById('btn-c6-res-next');
  }

  hideAll() {
    this._sessionId += 1;
    for (const id of this._pendingTimeouts) window.clearTimeout(id);
    this._pendingTimeouts.clear();
    this.hackerState = null;
    this.connectState = null;
    this.radioState = null;
    this.dialogueState = null;
    this.bossState = null;
    window.speechSynthesis?.cancel();
    Object.values(this.screens).forEach((el) => el?.classList.add('hidden'));
  }

  _schedule(callback, delay) {
    const sessionId = this._sessionId;
    const id = window.setTimeout(() => {
      this._pendingTimeouts.delete(id);
      if (this._sessionId === sessionId) callback();
    }, delay);
    this._pendingTimeouts.add(id);
    return id;
  }

  _cancelTimeout(id) {
    window.clearTimeout(id);
    this._pendingTimeouts.delete(id);
  }

  _bindGlobalCampaignButtons() {
    document.getElementById('btn-c6-map-home').addEventListener('click', () => {
      this.audio.playClick();
      this.hideAll();
      this.campaign.exitToMainMenu();
      if (this.onExitToMainMenu) this.onExitToMainMenu();
    });

    document.getElementById('btn-c6-intro-back').addEventListener('click', () => {
      this.audio.playClick();
      this.campaign.openCampaignMap();
    });

    document.getElementById('btn-c6-intro-start').addEventListener('click', () => {
      this.audio.playClick();
      if (this.activeLevel) this.campaign.launchLevel(this.activeLevel.id);
    });

    // Exit buttons inside each mini-game back to Campaign Map
    document.querySelectorAll('[data-c6-exit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.campaign.openCampaignMap();
      });
    });

    // Result screen buttons
    this.btnResNext.addEventListener('click', () => {
      this.audio.playClick();
      if (this.nextLevelId) this.campaign.openLevelIntro(this.nextLevelId);
    });
    document.getElementById('btn-c6-res-retry').addEventListener('click', () => {
      this.audio.playClick();
      if (this.activeLevel) this.campaign.launchLevel(this.activeLevel.id);
    });
    document.getElementById('btn-c6-res-map').addEventListener('click', () => {
      this.audio.playClick();
      this.campaign.openCampaignMap();
    });
    document.getElementById('btn-c6-ending-next').addEventListener('click', () => {
      this.audio.playClick();
      if (!this.endingSlides) return;
      this.endingSlideIdx = (this.endingSlideIdx + 1) % this.endingSlides.length;
      this._renderEndingSlide();
    });
  }

  _attachAntiTelex(inputEl, formEl) {
    const guard = new TelexEnglishGuard();
    let hwBuf = '';
    let composing = false;
    let sawHw = false;
    let suppress = false;
    let dummyTimer = null;

    const reset = (v = '') => {
      guard.reset(v);
      hwBuf = guard.clean;
      composing = false;
      sawHw = false;
    };

    const commitIme = (clean) => {
      suppress = true;
      try {
        inputEl.blur();
        inputEl.focus();
        inputEl.value = clean;
        inputEl.setSelectionRange(clean.length, clean.length);
      } catch {
        inputEl.value = clean;
      } finally {
        suppress = false;
      }
      reset(clean);
    };

    inputEl.addEventListener('keydown', (e) => {
      if (this.storage.getSettings().autoCleanEnglishTelex === false) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      const isIme = e.isComposing || e.key === 'Process' || e.keyCode === 229 || composing;
      if (!isIme) return;
      if (!sawHw) hwBuf = guard.clean || expandTelexString(inputEl.value);
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (composing || hasVietnameseDiacritics(inputEl.value)) {
          e.preventDefault();
          commitIme(sawHw && hwBuf ? hwBuf : expandTelexString(inputEl.value));
          formEl.requestSubmit();
        }
        return;
      }
      if (e.code === 'Backspace') {
        hwBuf = hwBuf.slice(0, -1);
        sawHw = true;
        return;
      }
      const ch = hardwareCodeToChar(e.code, e.shiftKey);
      if (ch !== null) {
        hwBuf += ch;
        sawHw = true;
      }
    });

    inputEl.addEventListener('compositionstart', () => {
      if (!suppress) composing = true;
    });

    inputEl.addEventListener('input', (e) => {
      if (suppress) return;
      if (this.storage.getSettings().autoCleanEnglishTelex === false) {
        reset(inputEl.value);
        return;
      }
      if (e.isComposing || composing) {
        if (hasVietnameseDiacritics(inputEl.value)) {
          const clean = sawHw && hwBuf ? hwBuf : expandTelexString(inputEl.value);
          const desktop = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
          if (sawHw || desktop) commitIme(clean);
        } else {
          guard.reset(inputEl.value);
        }
        return;
      }
      const res = guard.handleInput({ inputType: e.inputType || '', domValue: inputEl.value, now: performance.now() });
      this._cancelTimeout(dummyTimer);
      if (res.isDummy) {
        dummyTimer = this._schedule(() => {
          if (guard.hasPendingDummy()) {
            const c = guard.clearStrayDummy();
            if (c.changed) inputEl.value = c.value;
          }
        }, 50);
      }
      if (res.changed) {
        inputEl.value = res.value;
        try {
          inputEl.setSelectionRange(res.value.length, res.value.length);
        } catch {
          // ignore
        }
      }
      hwBuf = guard.clean;
      sawHw = false;
    });

    inputEl.addEventListener('compositionend', () => {
      if (suppress) return;
      composing = false;
      if (this.storage.getSettings().autoCleanEnglishTelex !== false && hasVietnameseDiacritics(inputEl.value)) {
        inputEl.value = sawHw && hwBuf ? hwBuf : expandTelexString(inputEl.value);
      }
      reset(inputEl.value);
    });

    return { reset };
  }

  _bindMiniGameEvents() {
    // Anti-Telex on all English typing mini-game inputs
    this.hkTelex = this._attachAntiTelex(this.hkInput, this.hkForm);
    this.rdTelex = this._attachAntiTelex(this.rdInput, this.rdForm);
    this.dgTelex = this._attachAntiTelex(this.dgInput, this.dgForm);
    this.bsTelex = this._attachAntiTelex(this.bsInput, this.bsForm);

    // Level 01: Word Hacker controls
    document.getElementById('btn-hk-undo').addEventListener('click', () => {
      if (!this.hackerState) return;
      this.audio.playClick();
      this.hackerState.pickedIndices.pop();
      this._renderWordHackerRound();
    });
    document.getElementById('btn-hk-clear').addEventListener('click', () => {
      if (!this.hackerState) return;
      this.audio.playClick();
      this.hackerState.pickedIndices = [];
      this.hkInput.value = '';
      this.hkTelex.reset('');
      this._renderWordHackerRound();
    });
    document.getElementById('btn-hk-check').addEventListener('click', () => {
      this._submitWordHacker();
    });
    this.hkForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this._submitWordHacker(true);
    });

    // Level 03: Alien Explorer touch D-pad + clue toggle
    document.querySelectorAll('[data-ex-dir]').forEach((btn) => {
      const [dx, dy] = btn.dataset.exDir.split(',').map(Number);
      const go = (e) => {
        e.preventDefault();
        this.game.scene.getScene('AlienExplorerScene')?.setTouchDirection(dx, dy);
      };
      const stop = (e) => {
        e.preventDefault();
        this.game.scene.getScene('AlienExplorerScene')?.setTouchDirection(0, 0);
      };
      btn.addEventListener('pointerdown', go);
      btn.addEventListener('pointerup', stop);
      btn.addEventListener('pointerleave', stop);
      btn.addEventListener('pointercancel', stop);
    });

    // Level 04: Space Radio controls
    document.getElementById('btn-rd-play').addEventListener('click', () => {
      if (!this.radioState) return;
      const item = this.radioState.items[this.radioState.index];
      if (item) this._playRadioAudio(item.speakText, 0.92);
    });
    document.getElementById('btn-rd-slow').addEventListener('click', () => {
      if (!this.radioState) return;
      const item = this.radioState.items[this.radioState.index];
      if (item) this._playRadioAudio(item.speakText, 0.68);
    });
    this.rdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this._submitRadioGapFill();
    });

    // Level 05: Space Dialogue controls
    document.getElementById('btn-dg-clear').addEventListener('click', () => {
      if (!this.dialogueState) return;
      this.dialogueState.pickedWordIndices = [];
      this._renderDialogueTurn();
    });
    document.getElementById('btn-dg-send-arrange').addEventListener('click', () => {
      this._submitDialogueArrange();
    });
    this.dgForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this._submitDialogueTyped();
    });

    // Level 06: Boss controls
    this.bsSpeakBtn.addEventListener('click', () => {
      if (this.bossState?.current?.speakText) {
        this._speak(this.bossState.current.speakText, 0.9);
      }
    });
    this.bsForm.addEventListener('submit', (e) => {
      e.preventDefault();
      this._submitBossTyped();
    });
  }

  _bindCampaignBusEvents() {
    this.events.on('campaign:openMap', (vm) => {
      this.hideAll();
      this._renderCampaignMap(vm);
      this.screens.map.classList.remove('hidden');
    });

    this.events.on('campaign:lockedNotice', ({ levelId, requiredLevelId }) => {
      this.mapNotice.textContent = `🔒 Level 0${levelId} is locked! Complete Level 0${requiredLevelId} first to unlock this location.`;
      this.mapNotice.classList.remove('hidden');
      this._cancelTimeout(this._noticeTimer);
      this._noticeTimer = this._schedule(() => this.mapNotice.classList.add('hidden'), 3000);
    });

    this.events.on('campaign:openIntro', ({ level, record }) => {
      this.hideAll();
      this.activeLevel = level;
      this._renderLevelIntro(level, record);
      this.screens.intro.classList.remove('hidden');
    });

    this.events.on('campaign:launchLevel', ({ level }) => {
      this.hideAll();
      this.activeLevel = level;
      if (level.id === 1) this._startWordHacker(level);
      else if (level.id === 2) this._startWordConnection(level);
      else if (level.id === 3) this.screens.mgExplorer.classList.remove('hidden');
      else if (level.id === 4) this._startSpaceRadio(level);
      else if (level.id === 5) this._startSpaceDialogue(level);
      else if (level.id === 6) this._startVocabularyBoss(level);
    });

    this.events.on('campaign:explorer:state', (st) => {
      this.exZone.textContent = st.zoneName;
      this.exNpc.textContent = `👽 ${st.npcName}`;
      this.exQuest.textContent = st.questText;
      this.exClue.textContent = st.clueVi ? `Gợi ý: ${st.clueVi}` : '';
      this.exProgress.textContent = `${st.completed} / ${st.total}`;
      this.exScore.textContent = st.score.toLocaleString();
      this.exFeedback.textContent = st.feedback || '';
    });

    this.events.on('campaign:explorer:toast', (msg) => {
      this.exFeedback.textContent = msg;
    });

    this.events.on('campaign:showResult', (payload) => {
      this.hideAll();
      this._renderResult(payload);
      this.screens.result.classList.remove('hidden');
    });
  }

  // ==================== MAP & INTRO RENDERERS ====================

  _renderCampaignMap(vm) {
    this.mapStars.textContent = `${vm.summary.totalStars} / ${vm.summary.maxStars}`;
    this.mapCompleted.textContent = `${vm.summary.completedCount} / ${vm.summary.totalLevels}`;
    this.mapXp.textContent = vm.summary.xp.toLocaleString();
    this.mapCoins.textContent = vm.summary.coins.toLocaleString();
    this.mapNotice.classList.add('hidden');

    this.mapNodes.innerHTML = '';
    vm.levels.forEach((lv, idx) => {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `c6-loc-card state-${lv.state} ${lv.isFinalBoss ? 'is-boss' : ''}`;
      card.style.setProperty('--loc-accent', lv.accentHex);

      const statusEl =
        lv.state === 'completed'
          ? `<div class="c6-stars">${'★'.repeat(lv.stars)}${'☆'.repeat(3 - lv.stars)}</div><span class="c6-badge done">✓ COMPLETED • REPLAY</span>`
          : lv.state === 'available'
            ? `<span class="c6-badge play">▶ AVAILABLE NOW</span>`
            : `<span class="c6-badge lock">🔒 LOCKED</span>`;

      card.innerHTML = `
        <div class="c6-loc-top">
          <span class="c6-loc-icon">${lv.icon}</span>
          <div>
            <div class="c6-loc-code">${lv.code} • ${lv.difficulty}</div>
            <h3>${lv.name}</h3>
            <div class="c6-loc-place">${lv.location}</div>
          </div>
        </div>
        <p class="c6-loc-focus">${lv.languageFocus}</p>
        <div class="c6-loc-foot">${statusEl}</div>
      `;

      card.addEventListener('click', () => this.campaign.openLevelIntro(lv.id));
      this.mapNodes.appendChild(card);

      if (idx < vm.levels.length - 1) {
        const arrow = document.createElement('div');
        arrow.className = `c6-path-step ${vm.levels[idx + 1].state !== 'locked' ? 'unlocked' : ''}`;
        arrow.textContent = '➜';
        this.mapNodes.appendChild(arrow);
      }
    });
  }

  _renderLevelIntro(level, record) {
    this.introCode.textContent = `${level.icon} ${level.code} — ${level.location.toUpperCase()}`;
    this.introCode.style.color = level.accentHex;
    this.introCode.style.borderColor = level.accentHex;
    this.introTitle.textContent = level.name.toUpperCase();
    this.introLoc.textContent = level.languageFocus;
    this.introStory.textContent = level.storyIntro;
    this.introSpeaker.textContent = `📡 ${level.transmission.speaker}`;
    this.introTrans.textContent = `“${level.transmission.text}”`;
    this.introObj.textContent = level.objective;
    this.introInstr.textContent = level.instructions;
    this.introTopic.textContent = level.topic;
    this.introDiff.textContent = level.difficulty;
    this.introFocus.textContent = level.optionalObjective;

    if (record) {
      this.introBest.textContent = `Best: ${'★'.repeat(record.stars)}${'☆'.repeat(3 - record.stars)} • ${record.bestScore} pts • ${record.bestAccuracy}% (${record.bestTimeSec}s)`;
      this.introBest.classList.remove('hidden');
    } else {
      this.introBest.classList.add('hidden');
    }
  }

  // ==================== MINI-GAME 01: WORD HACKER ====================

  _startWordHacker(level) {
    const deck = this.campaign.levels.buildWordHackerDeck();
    this.hackerState = {
      level,
      deck,
      index: 0,
      pickedIndices: [],
      startedAt: performance.now(),
      score: 0,
      correct: 0,
      incorrect: 0,
      learned: new Map(),
      missed: new Map()
    };
    this.screens.mgHacker.classList.remove('hidden');
    this._renderWordHackerRound();
  }

  _renderWordHackerRound() {
    const st = this.hackerState;
    const item = st.deck[st.index];
    const pct = Math.round((st.index / st.deck.length) * 100);
    this.hkProgress.textContent = `NODE ${st.index + 1} / ${st.deck.length}`;
    this.hkIntegrityBar.style.width = `${pct}%`;
    this.hkScore.textContent = st.score.toLocaleString();
    this.hkFeedback.textContent = '';

    if (item.kind === 'word') {
      this.hkModeTag.textContent = 'DECRYPT WORD • SPELLING';
      this.hkClue.textContent = `${item.icon} Vietnamese clue: “${item.clueVi}”`;
      this.hkForm.classList.remove('hidden');

      const built = st.pickedIndices.map((i) => item.scrambledLetters[i]).join('');
      this.hkAnswerSlots.innerHTML = item.scrambledLetters
        .map((_, idx) => `<span class="hk-slot ${built[idx] ? 'filled' : ''}">${built[idx] || '_'}</span>`)
        .join('');

      this.hkTilePool.innerHTML = '';
      item.scrambledLetters.forEach((ch, idx) => {
        const used = st.pickedIndices.includes(idx);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `hk-tile ${used ? 'used' : ''}`;
        btn.textContent = ch;
        btn.disabled = used;
        btn.addEventListener('click', () => {
          this.audio.playClick();
          st.pickedIndices.push(idx);
          this._renderWordHackerRound();
          if (st.pickedIndices.length === item.scrambledLetters.length) {
            this._submitWordHacker();
          }
        });
        this.hkTilePool.appendChild(btn);
      });
      this.hkInput.value = built.toLowerCase();
      this.hkTelex.reset(this.hkInput.value);
      this._schedule(() => this.hkInput.focus(), 30);
    } else {
      // Scrambled English Sentence!
      this.hkModeTag.textContent = 'DECRYPT COMMAND LOG • SENTENCE ORDER';
      this.hkClue.textContent = `${item.icon} ${item.clueVi}`;
      this.hkForm.classList.add('hidden');

      const builtWords = st.pickedIndices.map((i) => item.scrambledTokens[i]);
      this.hkAnswerSlots.innerHTML = builtWords.length
        ? builtWords.map((t) => `<span class="hk-word-slot">${this._esc(t)}</span>`).join('')
        : `<span class="hk-word-placeholder">Click the scrambled words below in order…</span>`;

      this.hkTilePool.innerHTML = '';
      item.scrambledTokens.forEach((tok, idx) => {
        const used = st.pickedIndices.includes(idx);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `hk-word-tile ${used ? 'used' : ''}`;
        btn.textContent = tok;
        btn.disabled = used;
        btn.addEventListener('click', () => {
          this.audio.playClick();
          st.pickedIndices.push(idx);
          this._renderWordHackerRound();
          if (st.pickedIndices.length === item.scrambledTokens.length) {
            this._submitWordHacker();
          }
        });
        this.hkTilePool.appendChild(btn);
      });
    }
  }

  _submitWordHacker(fromTyping = false) {
    const st = this.hackerState;
    if (!st) return;
    const item = st.deck[st.index];
    let isCorrect = false;

    if (item.kind === 'word') {
      const candidate = fromTyping
        ? stripImeDummyChars(this.hkInput.value)
        : st.pickedIndices.map((i) => item.scrambledLetters[i]).join('');
      const cleaned = normalizeAnswer(candidate);
      isCorrect =
        cleaned === item.target ||
        (hasVietnameseDiacritics(cleaned) && normalizeAnswer(expandTelexString(cleaned)) === item.target);
    } else {
      const built = st.pickedIndices.map((i) => item.scrambledTokens[i]).join(' ');
      isCorrect = built === item.targetSentence;
    }

    if (isCorrect) {
      st.correct += 1;
      st.score += item.kind === 'sentence' ? 200 : 120;
      st.learned.set(item.word.id, item.word);
      this.storage.recordWordAttempt(item.word.id, true);
      this.audio.playCorrect(st.correct);
      this.events.emit('campaign:hacker:fx', { type: 'success' });

      st.index += 1;
      st.pickedIndices = [];
      if (st.index >= st.deck.length) {
        const timeSec = Math.max(1, Math.round((performance.now() - st.startedAt) / 1000));
        const acc = Math.round((st.correct / Math.max(1, st.correct + st.incorrect)) * 100);
        this.campaign.finishLevel({
          level: st.level,
          victory: true,
          score: st.score,
          accuracy: acc,
          timeSec,
          optionalMet: timeSec <= st.level.targetTimeSec && acc >= 85,
          correctCount: st.correct,
          incorrectCount: st.incorrect,
          learnedWords: Array.from(st.learned.values()),
          missedWords: Array.from(st.missed.values())
        });
        this.hackerState = null;
      } else {
        this._renderWordHackerRound();
      }
    } else {
      st.incorrect += 1;
      st.missed.set(item.word.id, item.word);
      this.storage.recordWordAttempt(item.word.id, false);
      this.audio.playIncorrect();
      this.events.emit('campaign:hacker:fx', { type: 'error' });
      this.hkFeedback.className = 'feedback-line error';
      this.hkFeedback.textContent =
        item.kind === 'word'
          ? 'Decryption failed! Check the spelling and try again.'
          : 'Sentence order incorrect! Remember: Subject + Verb + Object.';
      st.pickedIndices = [];
      this.hkInput.value = '';
      this.hkTelex.reset('');
      this._schedule(() => this._renderWordHackerRound(), 650);
    }
  }

  // ==================== MINI-GAME 02: WORD CONNECTION ====================

  _startWordConnection(level) {
    const circuits = this.campaign.levels.buildWordConnectionCircuits();
    this.connectState = {
      level,
      circuits,
      circuitIdx: 0,
      selectedLeftId: null,
      matchedIds: new Set(),
      rightOrder: [],
      startedAt: performance.now(),
      combo: 0,
      maxCombo: 0,
      score: 0,
      correct: 0,
      incorrect: 0,
      learned: new Map(),
      missed: new Map()
    };
    this.screens.mgConnect.classList.remove('hidden');
    this._loadConnectionCircuit(0);
  }

  _loadConnectionCircuit(idx) {
    const st = this.connectState;
    st.circuitIdx = idx;
    st.selectedLeftId = null;
    st.matchedIds = new Set();
    const circuit = st.circuits[idx];
    // Shuffle right column independently
    st.rightOrder = [...circuit.pairs].sort(() => Math.random() - 0.5);
    this._renderWordConnection();
  }

  _renderWordConnection() {
    const st = this.connectState;
    const circuit = st.circuits[st.circuitIdx];
    this.cnCircuitTitle.textContent = `${circuit.title} (${st.circuitIdx + 1}/${st.circuits.length})`;
    this.cnCircuitSub.textContent = circuit.subtitle;
    this.cnCombo.textContent = `Combo x${Math.max(1, st.combo)}`;
    this.cnScore.textContent = st.score.toLocaleString();

    this.cnLeftCol.innerHTML = '';
    circuit.pairs.forEach((p) => {
      const matched = st.matchedIds.has(p.pairId);
      const selected = st.selectedLeftId === p.pairId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.pairId = p.pairId;
      btn.className = `cn-node cn-left ${matched ? 'matched' : ''} ${selected ? 'selected' : ''}`;
      btn.disabled = matched;
      btn.innerHTML = `
        <span>${this._esc(p.leftLabel)}</span>
        ${p.leftTag ? `<span class="mini-badge">${p.leftTag}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        this.audio.playClick();
        st.selectedLeftId = p.pairId;
        this._renderWordConnection();
      });
      this.cnLeftCol.appendChild(btn);
    });

    this.cnRightCol.innerHTML = '';
    st.rightOrder.forEach((p) => {
      const matched = st.matchedIds.has(p.pairId);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.dataset.pairId = p.pairId;
      btn.className = `cn-node cn-right ${matched ? 'matched' : ''} ${p.isVisual ? 'visual' : ''}`;
      btn.disabled = matched;
      btn.innerHTML = p.isVisual
        ? `<span class="cn-emoji">${p.rightLabel}</span><small>${this._esc(p.rightHint || '')}</small>`
        : `<span>${this._esc(p.rightLabel)}</span>`;
      btn.addEventListener('click', () => this._attemptConnectionMatch(p.pairId, btn));
      this.cnRightCol.appendChild(btn);
    });

    window.requestAnimationFrame(() => this._redrawConnectionWires());
  }

  _attemptConnectionMatch(rightPairId, rightBtn) {
    const st = this.connectState;
    if (!st || !st.selectedLeftId) {
      this.cnFeedback.className = 'feedback-line info';
      this.cnFeedback.textContent = 'Select a terminal on the left column first!';
      return;
    }

    const circuit = st.circuits[st.circuitIdx];
    const leftPair = circuit.pairs.find((p) => p.pairId === st.selectedLeftId);
    if (st.selectedLeftId === rightPairId) {
      st.matchedIds.add(rightPairId);
      st.selectedLeftId = null;
      st.correct += 1;
      st.combo += 1;
      if (st.combo > st.maxCombo) st.maxCombo = st.combo;
      const bonus = 80 * Math.min(4, Math.max(1, Math.floor(st.combo / 2) + 1));
      st.score += bonus;
      if (leftPair?.word) {
        st.learned.set(leftPair.word.id, leftPair.word);
        this.storage.recordWordAttempt(leftPair.word.id, true);
      }
      this.audio.playCorrect(st.combo);
      this.events.emit('campaign:connect:fx', { type: 'match' });
      this.cnFeedback.className = 'feedback-line correct';
      this.cnFeedback.textContent = `⚡ Connected! +${bonus} pts (Combo ${st.combo})`;

      if (st.matchedIds.size >= circuit.pairs.length) {
        this._renderWordConnection();
        if (st.circuitIdx + 1 < st.circuits.length) {
          this.audio.playWaveClear();
          this._schedule(() => this._loadConnectionCircuit(st.circuitIdx + 1), 650);
        } else {
          this._schedule(() => {
            const timeSec = Math.max(1, Math.round((performance.now() - st.startedAt) / 1000));
            const acc = Math.round((st.correct / Math.max(1, st.correct + st.incorrect)) * 100);
            this.campaign.finishLevel({
              level: st.level,
              victory: true,
              score: st.score,
              accuracy: acc,
              timeSec,
              optionalMet: st.maxCombo >= 5,
              correctCount: st.correct,
              incorrectCount: st.incorrect,
              learnedWords: Array.from(st.learned.values()),
              missedWords: Array.from(st.missed.values())
            });
            this.connectState = null;
          }, 500);
        }
      } else {
        this._renderWordConnection();
      }
    } else {
      st.incorrect += 1;
      st.combo = 0;
      if (leftPair?.word) {
        st.missed.set(leftPair.word.id, leftPair.word);
        this.storage.recordWordAttempt(leftPair.word.id, false);
      }
      this.audio.playIncorrect();
      this.events.emit('campaign:connect:fx', { type: 'error' });
      rightBtn.classList.add('wrong');
      this.cnFeedback.className = 'feedback-line error';
      this.cnFeedback.textContent = 'Short circuit! Those nodes do not match — combo reset.';
      this._schedule(() => {
        rightBtn.classList.remove('wrong');
        this.cnCombo.textContent = 'Combo x1';
      }, 420);
    }
  }

  _redrawConnectionWires() {
    const st = this.connectState;
    if (!st || !this.cnSvg) return;
    const svgRect = this.cnSvg.getBoundingClientRect();
    if (svgRect.width <= 0) return;

    let lines = '';
    st.matchedIds.forEach((pairId) => {
      const lEl = this.cnLeftCol.querySelector(`[data-pair-id="${pairId}"]`);
      const rEl = this.cnRightCol.querySelector(`[data-pair-id="${pairId}"]`);
      if (!lEl || !rEl) return;
      const lr = lEl.getBoundingClientRect();
      const rr = rEl.getBoundingClientRect();
      const x1 = lr.right - svgRect.left;
      const y1 = lr.top + lr.height * 0.5 - svgRect.top;
      const x2 = rr.left - svgRect.left;
      const y2 = rr.top + rr.height * 0.5 - svgRect.top;
      const mx = (x1 + x2) * 0.5;
      lines += `<path d="M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}" stroke="#facc15" stroke-width="3.5" fill="none" stroke-linecap="round" />`;
    });
    this.cnSvg.innerHTML = lines;
  }

  // ==================== MINI-GAME 04: SPACE RADIO ====================

  _startSpaceRadio(level) {
    const items = this.campaign.levels.buildSpaceRadioTransmissions();
    this.radioState = {
      level,
      items,
      index: 0,
      startedAt: performance.now(),
      score: 0,
      correct: 0,
      incorrect: 0,
      learned: new Map(),
      missed: new Map()
    };
    this.screens.mgRadio.classList.remove('hidden');
    this._renderRadioRound();
  }

  _renderRadioRound() {
    const st = this.radioState;
    const item = st.items[st.index];
    this.rdBand.textContent = item.bandLabel;
    this.rdProgress.textContent = `SIGNAL ${st.index + 1} / ${st.items.length}`;
    this.rdScore.textContent = st.score.toLocaleString();
    this.rdPrompt.textContent = item.prompt;
    this.rdClue.textContent = item.clueVi;
    this.rdFeedback.textContent = '';

    this._playRadioAudio(item.speakText, 0.92);

    if (item.kind === 'gap_fill') {
      this.rdChoices.classList.add('hidden');
      this.rdForm.classList.remove('hidden');
      this.rdInput.value = '';
      this.rdTelex.reset('');
      this._schedule(() => this.rdInput.focus(), 40);
    } else {
      this.rdForm.classList.add('hidden');
      this.rdChoices.classList.remove('hidden');
      this.rdChoices.className = item.kind === 'sentence_choice' ? 'rd-choices-list' : 'gx-choices-grid';
      this.rdChoices.innerHTML = '';
      item.choices.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gx-choice-btn';
        btn.innerHTML = `<span class="gx-choice-key">${idx + 1}</span><span>${this._esc(c.label)}</span>`;
        btn.addEventListener('click', () => this._handleRadioAnswer(c.isCorrect, item));
        this.rdChoices.appendChild(btn);
      });
    }
  }

  _submitRadioGapFill() {
    const st = this.radioState;
    if (!st) return;
    const item = st.items[st.index];
    const cleaned = normalizeAnswer(stripImeDummyChars(this.rdInput.value));
    const expected = normalizeAnswer(item.expectedAnswer);
    const ok =
      cleaned === expected ||
      (hasVietnameseDiacritics(cleaned) && normalizeAnswer(expandTelexString(cleaned)) === expected);
    this._handleRadioAnswer(ok, item);
  }

  _handleRadioAnswer(isCorrect, item) {
    const st = this.radioState;
    if (!st || st.items[st.index] !== item) return;
    if (isCorrect) {
      st.correct += 1;
      st.score += item.band === 3 ? 180 : 120;
      st.learned.set(item.word.id, item.word);
      this.storage.recordWordAttempt(item.word.id, true);
      this.audio.playCorrect(st.correct);
      st.index += 1;
      if (st.index >= st.items.length) {
        const timeSec = Math.max(1, Math.round((performance.now() - st.startedAt) / 1000));
        const acc = Math.round((st.correct / Math.max(1, st.correct + st.incorrect)) * 100);
        this.campaign.finishLevel({
          level: st.level,
          victory: true,
          score: st.score,
          accuracy: acc,
          timeSec,
          optionalMet: acc >= 85,
          correctCount: st.correct,
          incorrectCount: st.incorrect,
          learnedWords: Array.from(st.learned.values()),
          missedWords: Array.from(st.missed.values())
        });
        this.radioState = null;
      } else {
        this._renderRadioRound();
      }
    } else {
      st.incorrect += 1;
      st.missed.set(item.word.id, item.word);
      this.storage.recordWordAttempt(item.word.id, false);
      this.audio.playIncorrect();
      this.rdFeedback.className = 'feedback-line error';
      this.rdFeedback.textContent = 'Static interference! Press Replay (or Slow 0.7x) and listen again.';
      this.rdInput.value = '';
      this.rdTelex.reset('');
    }
  }

  _playRadioAudio(text, rate = 0.92) {
    this.events.emit('campaign:radio:pulse');
    this._speak(text, rate);
  }

  // ==================== MINI-GAME 05: SPACE DIALOGUE ====================

  _startSpaceDialogue(level) {
    const script = this.campaign.levels.buildSpaceDialogueScript();
    this.dialogueState = {
      level,
      script,
      index: 0,
      pickedWordIndices: [],
      history: [],
      startedAt: performance.now(),
      score: 0,
      correct: 0,
      incorrect: 0,
      learned: new Map(),
      missed: new Map()
    };
    this.screens.mgDialogue.classList.remove('hidden');
    this._renderDialogueTurn();
  }

  _renderDialogueTurn() {
    const st = this.dialogueState;
    const turn = st.script[st.index];
    this.dgProgress.textContent = `EXCHANGE ${st.index + 1} / ${st.script.length}`;
    this.dgScore.textContent = st.score.toLocaleString();
    this.dgSituation.textContent = `📍 ${turn.situation}`;
    this.dgExplain.classList.add('hidden');
    this.events.emit('campaign:dialogue:mood', { mood: turn.mood });

    // Render chat log (previous replies + current NPC line)
    const bubbles = [
      ...st.history.slice(-2),
      { who: 'npc', speaker: turn.speaker, text: turn.npcLine }
    ];
    this.dgLog.innerHTML = bubbles
      .map(
        (b) => `
        <div class="dg-bubble ${b.who}">
          <span class="dg-who">${this._esc(b.speaker)}</span>
          <p>${this._esc(b.text)}</p>
        </div>
      `
      )
      .join('');

    this.dgChoices.classList.add('hidden');
    this.dgArrangeWrap.classList.add('hidden');
    this.dgForm.classList.add('hidden');

    if (turn.phase === 'choice') {
      this.dgChoices.classList.remove('hidden');
      this.dgChoices.innerHTML = '';
      turn.choices.forEach((c) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'dg-choice-btn';
        btn.textContent = c.text;
        btn.addEventListener('click', () => this._handleDialogueChoice(c, turn));
        this.dgChoices.appendChild(btn);
      });
    } else if (turn.phase === 'arrange') {
      this.dgArrangeWrap.classList.remove('hidden');
      const built = st.pickedWordIndices.map((i) => turn.shuffledWords[i]).join(' ');
      this.dgArrangePreview.textContent = built || turn.promptVi;
      this.dgArrangePool.innerHTML = '';
      turn.shuffledWords.forEach((w, idx) => {
        const used = st.pickedWordIndices.includes(idx);
        const chip = document.createElement('button');
        chip.type = 'button';
        chip.className = `hk-word-tile ${used ? 'used' : ''}`;
        chip.textContent = w;
        chip.disabled = used;
        chip.addEventListener('click', () => {
          this.audio.playClick();
          st.pickedWordIndices.push(idx);
          this._renderDialogueTurn();
        });
        this.dgArrangePool.appendChild(chip);
      });
    } else {
      this.dgForm.classList.remove('hidden');
      this.dgTemplate.innerHTML = `<strong>${this._esc(turn.sentenceTemplate)}</strong><br/><small>${this._esc(turn.clueVi)}</small>`;
      this.dgInput.value = '';
      this.dgTelex.reset('');
      this._schedule(() => this.dgInput.focus(), 40);
    }
  }

  _handleDialogueChoice(choice, turn) {
    const st = this.dialogueState;
    if (!st || st.script[st.index] !== turn) return;
    if (choice.isCorrect) {
      this._advanceDialogue(choice.text, turn);
    } else {
      st.incorrect += 1;
      if (turn.word) {
        st.missed.set(turn.word.id, turn.word);
        this.storage.recordWordAttempt(turn.word.id, false);
      }
      this.audio.playIncorrect();
      this.events.emit('campaign:dialogue:mood', { mood: 'error' });
      this.dgExplain.textContent = `💡 Explanation: ${choice.explanation}`;
      this.dgExplain.classList.remove('hidden');
    }
  }

  _submitDialogueArrange() {
    const st = this.dialogueState;
    if (!st) return;
    const turn = st.script[st.index];
    const built = st.pickedWordIndices.map((i) => turn.shuffledWords[i]).join(' ');
    if (built === turn.correctSentence) {
      this._advanceDialogue(built, turn);
    } else {
      st.incorrect += 1;
      if (turn.word) {
        st.missed.set(turn.word.id, turn.word);
        this.storage.recordWordAttempt(turn.word.id, false);
      }
      this.audio.playIncorrect();
      this.events.emit('campaign:dialogue:mood', { mood: 'error' });
      this.dgExplain.textContent = `💡 Grammar Tip: ${turn.explanation}`;
      this.dgExplain.classList.remove('hidden');
      st.pickedWordIndices = [];
      this._renderDialogueTurn();
      this.dgExplain.textContent = `💡 Grammar Tip: ${turn.explanation}`;
      this.dgExplain.classList.remove('hidden');
    }
  }

  _submitDialogueTyped() {
    const st = this.dialogueState;
    if (!st) return;
    const turn = st.script[st.index];
    const cleaned = normalizeAnswer(stripImeDummyChars(this.dgInput.value));
    const recovered = hasVietnameseDiacritics(cleaned) ? normalizeAnswer(expandTelexString(cleaned)) : cleaned;
    const ok = turn.acceptedAnswers.some((a) => normalizeAnswer(a) === cleaned || normalizeAnswer(a) === recovered);
    if (ok) {
      const filled = turn.sentenceTemplate.replace('______', turn.acceptedAnswers[0]);
      this._advanceDialogue(filled, turn);
    } else {
      st.incorrect += 1;
      if (turn.word) {
        st.missed.set(turn.word.id, turn.word);
        this.storage.recordWordAttempt(turn.word.id, false);
      }
      this.audio.playIncorrect();
      this.events.emit('campaign:dialogue:mood', { mood: 'error' });
      this.dgExplain.textContent = `💡 Explanation: ${turn.explanation}`;
      this.dgExplain.classList.remove('hidden');
      this.dgInput.value = '';
      this.dgTelex.reset('');
      this.dgInput.focus();
    }
  }

  _advanceDialogue(playerReplyText, turn) {
    const st = this.dialogueState;
    if (!st || st.script[st.index] !== turn) return;
    st.correct += 1;
    st.score += turn.phase === 'choice' ? 120 : 170;
    if (turn.word) {
      st.learned.set(turn.word.id, turn.word);
      this.storage.recordWordAttempt(turn.word.id, true);
    }
    st.history.push({ who: 'npc', speaker: turn.speaker, text: turn.npcLine });
    st.history.push({ who: 'player', speaker: 'You', text: playerReplyText });
    this.audio.playCorrect(st.correct);
    this.events.emit('campaign:dialogue:mood', { mood: 'happy' });

    st.index += 1;
    st.pickedWordIndices = [];
    if (st.index >= st.script.length) {
      const timeSec = Math.max(1, Math.round((performance.now() - st.startedAt) / 1000));
      const acc = Math.round((st.correct / Math.max(1, st.correct + st.incorrect)) * 100);
      this.campaign.finishLevel({
        level: st.level,
        victory: true,
        score: st.score,
        accuracy: acc,
        timeSec,
        optionalMet: st.incorrect <= 1,
        correctCount: st.correct,
        incorrectCount: st.incorrect,
        learnedWords: Array.from(st.learned.values()),
        missedWords: Array.from(st.missed.values())
      });
      this.dialogueState = null;
    } else {
      this._renderDialogueTurn();
    }
  }

  // ==================== MINI-GAME 06: VOCABULARY BOSS ====================

  _startVocabularyBoss(level) {
    this.bossState = {
      level,
      bossHp: 10,
      bossMaxHp: 10,
      shields: 4,
      stepIndex: 0,
      usedWordIds: new Set(),
      current: null,
      startedAt: performance.now(),
      score: 0,
      correct: 0,
      incorrect: 0,
      learned: new Map(),
      missed: new Map()
    };
    this.screens.mgBoss.classList.remove('hidden');
    this._nextBossRound();
  }

  _nextBossRound() {
    const st = this.bossState;
    if (!st) return;
    st.current = this.campaign.levels.generateBossChallenge(st.stepIndex, st.usedWordIds);
    st.stepIndex += 1;
    this._renderBossRound();
  }

  _renderBossRound() {
    const st = this.bossState;
    const ch = st.current;
    this.bsHpText.textContent = `BOSS HP ${st.bossHp} / ${st.bossMaxHp}`;
    this.bsHpFill.style.width = `${(st.bossHp / st.bossMaxHp) * 100}%`;
    this.bsShields.textContent = st.shields > 0 ? '🛡️'.repeat(st.shields) : '💥';
    this.bsScore.textContent = st.score.toLocaleString();

    this.bsPhaseTag.textContent = ch.phaseLabel;
    this.bsPrompt.textContent = ch.icon ? `${ch.icon} ${ch.prompt}` : ch.prompt;
    this.bsSub.textContent = ch.subPrompt || '';
    this.bsFeedback.textContent = '';

    const isListening = ch.kind === 'listening';
    this.bsSpeakBtn.classList.toggle('hidden', !isListening);
    if (isListening && ch.speakText) this._speak(ch.speakText, 0.9);

    if (ch.kind === 'spelling') {
      this.bsChoices.classList.add('hidden');
      this.bsForm.classList.remove('hidden');
      this.bsInput.value = '';
      this.bsTelex.reset('');
      this._schedule(() => this.bsInput.focus(), 40);
    } else {
      this.bsForm.classList.add('hidden');
      this.bsChoices.classList.remove('hidden');
      this.bsChoices.className = ch.kind === 'grammar' ? 'rd-choices-list' : 'gx-choices-grid';
      this.bsChoices.innerHTML = '';
      ch.choices.forEach((c, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'gx-choice-btn';
        btn.innerHTML = `<span class="gx-choice-key">${idx + 1}</span><span>${this._esc(c.label)}</span>`;
        btn.addEventListener('click', () => this._resolveBossAnswer(c.isCorrect, ch));
        this.bsChoices.appendChild(btn);
      });
    }
    this._setBossAnswerLocked(false);
  }

  _setBossAnswerLocked(locked) {
    if (this.bossState) this.bossState.answerLocked = locked;
    for (const container of [this.bsChoices, this.bsForm]) {
      container.querySelectorAll('button, input').forEach((el) => {
        el.disabled = locked;
      });
    }
  }

  _submitBossTyped() {
    const st = this.bossState;
    if (!st || st.answerLocked || st.current?.kind !== 'spelling') return;
    const cleaned = normalizeAnswer(stripImeDummyChars(this.bsInput.value));
    const expected = normalizeAnswer(st.current.expectedAnswer);
    const ok =
      cleaned === expected ||
      (hasVietnameseDiacritics(cleaned) && normalizeAnswer(expandTelexString(cleaned)) === expected);
    this._resolveBossAnswer(ok);
  }

  _resolveBossAnswer(isCorrect, challenge = this.bossState?.current) {
    const st = this.bossState;
    if (!st || !challenge || st.current !== challenge || st.answerLocked) return;
    const ch = st.current;
    this._setBossAnswerLocked(true);

    if (isCorrect) {
      st.correct += 1;
      st.bossHp = Math.max(0, st.bossHp - 1);
      st.score += 180;
      if (ch.word) {
        st.learned.set(ch.word.id, ch.word);
        this.storage.recordWordAttempt(ch.word.id, true);
      }
      this.audio.playCorrect(st.correct);
      this.events.emit('campaign:boss:fx', { action: st.bossHp === 0 ? 'boss_defeated' : 'player_attack' });

      this.bsHpText.textContent = `BOSS HP ${st.bossHp} / ${st.bossMaxHp}`;
      this.bsHpFill.style.width = `${(st.bossHp / st.bossMaxHp) * 100}%`;

      if (st.bossHp <= 0) {
        const timeSec = Math.max(1, Math.round((performance.now() - st.startedAt) / 1000));
        const acc = Math.round((st.correct / Math.max(1, st.correct + st.incorrect)) * 100);
        const snap = { ...st };
        this.bossState = null;
        this._schedule(() => {
          this.campaign.finishLevel({
            level: snap.level,
            victory: true,
            score: snap.score + snap.shields * 150,
            accuracy: acc,
            timeSec,
            optionalMet: snap.shields >= 3,
            correctCount: snap.correct,
            incorrectCount: snap.incorrect,
            learnedWords: Array.from(snap.learned.values()),
            missedWords: Array.from(snap.missed.values())
          });
        }, 700);
      } else {
        this._schedule(() => this._nextBossRound(), 320);
      }
    } else {
      st.incorrect += 1;
      st.shields = Math.max(0, st.shields - 1);
      if (ch.word) {
        st.missed.set(ch.word.id, ch.word);
        this.storage.recordWordAttempt(ch.word.id, false);
      }
      this.events.emit('campaign:boss:fx', { action: 'boss_attack' });
      this.bsShields.textContent = st.shields > 0 ? '🛡️'.repeat(st.shields) : '💥';
      this.bsFeedback.className = 'feedback-line error';
      this.bsFeedback.textContent = ch.explanation
        ? `Boss attacks! (-1 Shield) 💡 ${ch.explanation}`
        : 'Boss counter-attacks! (-1 Shield) Try again!';

      if (st.shields <= 0) {
        const timeSec = Math.max(1, Math.round((performance.now() - st.startedAt) / 1000));
        const acc = Math.round((st.correct / Math.max(1, st.correct + st.incorrect)) * 100);
        const snap = { ...st };
        this.bossState = null;
        this._schedule(() => {
          this.campaign.finishLevel({
            level: snap.level,
            victory: false,
            score: snap.score,
            accuracy: acc,
            timeSec,
            optionalMet: false,
            correctCount: snap.correct,
            incorrectCount: snap.incorrect,
            learnedWords: Array.from(snap.learned.values()),
            missedWords: Array.from(snap.missed.values())
          });
        }, 550);
      } else {
        this._schedule(() => {
          if (this.bossState !== st) return;
          this._setBossAnswerLocked(false);
          if (ch.kind === 'spelling') {
            this.bsInput.value = '';
            this.bsTelex.reset('');
            this.bsInput.focus();
          }
        }, 320);
      }
    }
  }

  // ==================== RESULT & CAMPAIGN ENDING ====================

  _renderResult(payload) {
    const { level, victory, score, accuracy, timeSec, optionalMet, rewards, nextLevel, postStory, endingSlides } = payload;

    this.resTitle.textContent = victory
      ? endingSlides
        ? 'CAMPAIGN COMPLETE!'
        : `${level.code}: ${level.name.toUpperCase()} CLEARED!`
      : `${level.code}: MISSION FAILED`;
    this.resSubtitle.textContent = level.location;

    const stars = victory && rewards ? rewards.stars : 0;
    this.resStars.innerHTML = [1, 2, 3]
      .map((n) => `<span class="gx-big-star ${n <= stars ? 'earned' : ''}">★</span>`)
      .join('');

    this.resStoryText.textContent = postStory;
    this.resStoryBox.classList.toggle('hidden', Boolean(endingSlides));

    if (victory && endingSlides) {
      this.endingSlides = endingSlides;
      this.endingSlideIdx = 0;
      this._renderEndingSlide();
      this.resEndingBox.classList.remove('hidden');
    } else {
      this.endingSlides = null;
      this.resEndingBox.classList.add('hidden');
    }

    this.resScore.textContent = score.toLocaleString();
    this.resAccuracy.textContent = `${accuracy}%`;
    this.resTime.textContent = `${timeSec}s`;
    this.resXp.textContent = victory && rewards ? `+${rewards.xpGained}` : '+0';
    this.resCoins.textContent = victory && rewards ? `+${rewards.coinsGained}` : '+0';
    this.resOptional.textContent = optionalMet ? '✓ Bonus Met' : 'Standard';

    if (victory && nextLevel && this.campaign.canAccessLevel(nextLevel.id)) {
      this.nextLevelId = nextLevel.id;
      this.btnResNext.textContent = `Next: ${nextLevel.code} ${nextLevel.name} →`;
      this.btnResNext.classList.remove('hidden');
    } else {
      this.nextLevelId = null;
      this.btnResNext.classList.add('hidden');
    }

    const learned = payload.learnedWords || [];
    const missed = payload.missedWords || [];
    const items = [
      ...missed.map((w) => ({ w, status: 'missed' })),
      ...learned.filter((w) => !missed.some((m) => m.id === w.id)).map((w) => ({ w, status: 'learned' }))
    ];
    this.resVocabList.innerHTML = items.length
      ? items
          .map(
            ({ w, status }) => `
            <div class="gx-vocab-chip ${status}">
              <strong>${this._esc(w.en)}</strong>
              <span>— ${this._esc(w.vi)}</span>
              <span class="mini-badge ${status === 'missed' ? 'miss-flag' : ''}">${status === 'missed' ? 'Review' : ({ mastered: '✓ Mastered', review: 'Review', learning: 'Learning', new: 'New' }[this.storage.getWordLearningStatus(w.id)])}</span>
            </div>`
          )
          .join('')
      : `<div class="review-empty">No vocabulary recorded yet.</div>`;
  }

  _renderEndingSlide() {
    if (!this.endingSlides) return;
    const s = this.endingSlides[this.endingSlideIdx];
    this.resEndingSpeaker.textContent = `🌍 ${s.speaker} (${this.endingSlideIdx + 1}/${this.endingSlides.length})`;
    this.resEndingTitle.textContent = s.title;
    this.resEndingText.textContent = s.text;
  }

  _speak(text, rate = 0.9) {
    if (!('speechSynthesis' in window) || !text) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = rate;
    window.speechSynthesis.speak(u);
  }

  _esc(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
