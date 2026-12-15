import { icon as uiIcon } from '../platform/ui.js';
import { mountAsteroidScreens } from '../asteroids/view.js';
import { GAME_MODES } from '../config/gameConfig.js';
import {
  TelexEnglishGuard,
  expandTelexString,
  hardwareCodeToChar,
  hasVietnameseDiacritics,
  stripImeDummyChars
} from '../utils/telexGuard.js';

export class UIManager {
  constructor({ game, storage, vocab, audio, eventBus, miniGames }) {
    this.game = game;
    this.storage = storage;
    this.vocab = vocab;
    this.audio = audio;
    this.events = eventBus;
    this.miniGames = miniGames;

    this.currentScreen = 'menu';
    this.lastSessionConfig = null;
    this.lastGameOverPayload = null;
    this.bannerTimer = null;
    this.toastTimer = null;
    this.feedbackTimer = null;
    this.guardPulseTimer = null;
    this.resetConfirmPending = false;

    this.telexGuard = new TelexEnglishGuard();
    this.currentExpectedLang = 'en';
    this.currentTargetId = null;
    this.imeHwBuffer = '';
    this.imeComposingActive = false;
    this.imeSawHardwareKey = false;
    this.suppressCompEvents = false;
    this.dummyCleanupTimer = null;

    mountAsteroidScreens();
    this._cacheElements();
    this._populateStaticDropdowns();
    this._renderMiniGameCards();
    this._bindDOMEvents();
    this._bindGameEvents();
    this._syncSettingsUI();
    this.showScreen('menu');
  }

  _cacheElements() {
    this.screens = {
      menu: document.getElementById('screen-menu'),
      modes: document.getElementById('screen-modes'),
      practiceSetup: document.getElementById('screen-practice-setup'),
      pause: document.getElementById('screen-pause'),
      gameover: document.getElementById('screen-gameover'),
      vocab: document.getElementById('screen-vocab'),
      settings: document.getElementById('screen-settings')
    };

    this.hud = document.getElementById('hud-overlay');

    // Menu stats
    this.menuBestScore = document.getElementById('menu-best-score');
    this.menuMastered = document.getElementById('menu-mastered');
    this.menuMissed = document.getElementById('menu-missed');

    // Mode metas
    this.modeEndlessMeta = document.getElementById('mode-endless-meta');
    this.modePracticeMeta = document.getElementById('mode-practice-meta');
    this.modeBossMeta = document.getElementById('mode-boss-meta');

    // Practice setup
    this.practiceTopic = document.getElementById('practice-topic');
    this.practiceDifficulty = document.getElementById('practice-difficulty');
    this.practiceDirection = document.getElementById('practice-direction');
    this.practiceMissedOnly = document.getElementById('practice-missed-only');
    this.practiceMissedCountLabel = document.getElementById('practice-missed-count-label');

    // HUD elements
    this.hudScoreVal = document.getElementById('hud-score-val');
    this.hudDoubleBadge = document.getElementById('hud-double-badge');
    this.hudComboPill = document.getElementById('hud-combo-pill');
    this.hudComboVal = document.getElementById('hud-combo-val');
    this.hudMultVal = document.getElementById('hud-mult-val');
    this.hudLivesVal = document.getElementById('hud-lives-val');
    this.hudShieldBadge = document.getElementById('hud-shield-badge');
    this.hudWaveLabel = document.getElementById('hud-wave-label');
    this.hudObjectiveVal = document.getElementById('hud-objective-val');
    this.btnFinishPractice = document.getElementById('btn-finish-practice');

    this.btnUseHint = document.getElementById('btn-use-hint');
    this.hudHintCount = document.getElementById('hud-hint-count');
    this.btnUseBomb = document.getElementById('btn-use-bomb');
    this.hudBombCount = document.getElementById('hud-bomb-count');
    this.btnCycleTarget = document.getElementById('btn-cycle-target');

    this.timerSlowmo = document.getElementById('timer-slowmo');
    this.barSlowmo = document.getElementById('bar-slowmo');
    this.timerDouble = document.getElementById('timer-double');
    this.barDouble = document.getElementById('bar-double');

    this.waveBanner = document.getElementById('wave-banner');
    this.waveBannerTitle = document.getElementById('wave-banner-title');
    this.waveBannerSub = document.getElementById('wave-banner-sub');
    this.hudToast = document.getElementById('hud-toast');

    this.hudTargetBadge = document.getElementById('hud-target-badge');
    this.hudTargetPrompt = document.getElementById('hud-target-prompt');
    this.btnLangGuard = document.getElementById('btn-lang-guard');
    this.hudNextLang = document.getElementById('hud-next-lang');
    this.hudFeedback = document.getElementById('hud-feedback');
    this.answerForm = document.getElementById('answer-form');
    this.answerInput = document.getElementById('answer-input');

    // Game Over elements
    this.goBadge = document.getElementById('go-badge');
    this.goTitle = document.getElementById('go-title');
    this.goSubtitle = document.getElementById('go-subtitle');
    this.goScore = document.getElementById('go-score');
    this.goMaxCombo = document.getElementById('go-max-combo');
    this.goDestroyed = document.getElementById('go-destroyed');
    this.goCorrect = document.getElementById('go-correct');
    this.goIncorrect = document.getElementById('go-incorrect');
    this.goMissed = document.getElementById('go-missed');
    this.goAccuracy = document.getElementById('go-accuracy');
    this.goReviewCount = document.getElementById('go-review-count');
    this.goReviewList = document.getElementById('go-review-list');
    this.btnGoPracticeMissed = document.getElementById('btn-go-practice-missed');

    // Vocabulary browser
    this.vocabSearch = document.getElementById('vocab-search');
    this.vocabTopicFilter = document.getElementById('vocab-topic-filter');
    this.vocabDiffFilter = document.getElementById('vocab-diff-filter');
    this.vocabMissedFilter = document.getElementById('vocab-missed-filter');
    this.vocabList = document.getElementById('vocab-list');
    this.vocabSummaryText = document.getElementById('vocab-summary-text');

    // Settings
    this.setSfx = document.getElementById('set-sfx');
    this.setMusic = document.getElementById('set-music');
    this.setDifficulty = document.getElementById('set-difficulty');
    this.setDirection = document.getElementById('set-direction');
    this.setAntiTelex = document.getElementById('set-anti-telex');
    this.setReduced = document.getElementById('set-reduced');
    this.btnResetProgress = document.getElementById('btn-reset-progress');
  }

  _populateStaticDropdowns() {
    const topics = this.vocab.getTopics();
    const optionsHtml =
      '<option value="ALL">Tất cả chủ đề</option>' +
      topics.map((t) => `<option value="${t}">${t}</option>`).join('');
    this.practiceTopic.innerHTML = optionsHtml;
    this.vocabTopicFilter.innerHTML = optionsHtml;
  }

  _getGameplayScene() {
    const scene = this.game.scene.getScene('GameplayScene');
    return scene && scene.scene.isActive() ? scene : null;
  }

  _bindDOMEvents() {
    // Main Menu buttons
    document.getElementById('btn-menu-vocab').addEventListener('click', () => {
      this.audio.playClick();
      this.showScreen('vocab');
    });

    document.getElementById('btn-menu-settings').addEventListener('click', () => {
      this.audio.playClick();
      this.showScreen('settings');
    });

    // Back buttons
    document.querySelectorAll('[data-back]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.audio.playClick();
        this.showScreen(btn.dataset.back);
      });
    });

    // Mode Selection buttons
    document.getElementById('btn-start-endless').addEventListener('click', () => {
      this.audio.playClick();
      this.startGame({ mode: GAME_MODES.ENDLESS });
    });

    document.getElementById('btn-open-practice').addEventListener('click', () => {
      this.audio.playClick();
      this.showScreen('practiceSetup');
    });

    document.getElementById('btn-start-boss-rush').addEventListener('click', () => {
      this.audio.playClick();
      this.startGame({ mode: GAME_MODES.BOSS_RUSH });
    });

    // Practice launch
    document.getElementById('btn-launch-practice').addEventListener('click', () => {
      this.audio.playClick();
      this.startGame({
        mode: GAME_MODES.PRACTICE,
        practiceTopic: this.practiceTopic.value,
        practiceDifficulty: this.practiceDifficulty.value,
        practiceDirection: this.practiceDirection.value,
        practiceMissedOnly: this.practiceMissedOnly.checked
      });
    });

    // Gameplay Answer Form + Real-time English Anti-Telex Guard
    // Handles: Windows 10/11 built-in VIE Telex (OS IME composition), UniKey/EVKey SendInput,
    // UniKey Clipboard mode (insertFromPaste with data=null), and macOS/mobile IMEs.
    this.answerInput.addEventListener('keydown', (e) => {
      if (!this._isEnglishGuardActive()) return;
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const isImeKey = e.isComposing || e.key === 'Process' || e.keyCode === 229 || this.imeComposingActive;
      if (!isImeKey) return;

      if (!this.imeSawHardwareKey) {
        this.imeHwBuffer = this.telexGuard.clean || expandTelexString(this.answerInput.value);
      }

      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        if (this.imeComposingActive || hasVietnameseDiacritics(this.answerInput.value)) {
          e.preventDefault();
          const finalVal =
            this.imeSawHardwareKey && this.imeHwBuffer
              ? this.imeHwBuffer
              : expandTelexString(this.answerInput.value);
          this._commitCleanEnglishFromIme(finalVal);
          this.answerForm.requestSubmit();
        }
        return;
      }

      if (e.code === 'Backspace') {
        this.imeHwBuffer = this.imeHwBuffer.slice(0, -1);
        this.imeSawHardwareKey = true;
        return;
      }

      const hwChar = hardwareCodeToChar(e.code, e.shiftKey);
      if (hwChar !== null) {
        this.imeHwBuffer += hwChar;
        this.imeSawHardwareKey = true;
      }
    });

    this.answerInput.addEventListener('compositionstart', () => {
      if (this.suppressCompEvents) return;
      this.imeComposingActive = true;
    });

    this.answerInput.addEventListener('input', (e) => {
      if (this.suppressCompEvents) return;
      if (!this._isEnglishGuardActive()) {
        this._resetInputTrackers(this.answerInput.value);
        return;
      }

      // Branch A: OS IME Composition (e.g. Windows 10/11 built-in VIE Telex)
      if (e.isComposing || this.imeComposingActive) {
        if (hasVietnameseDiacritics(this.answerInput.value)) {
          const cleanStr =
            this.imeSawHardwareKey && this.imeHwBuffer
              ? this.imeHwBuffer
              : expandTelexString(this.answerInput.value);
          const isDesktopPointer =
            typeof window.matchMedia === 'function' && window.matchMedia('(pointer: fine)').matches;
          if (this.imeSawHardwareKey || isDesktopPointer) {
            this._commitCleanEnglishFromIme(cleanStr);
            this._pulseLangGuard();
          }
        } else {
          this.telexGuard.reset(this.answerInput.value);
        }
        return;
      }

      // Branch B: Non-composing input (UniKey / EVKey SendInput, EVKey Chrome dummy '·', UniKey Clipboard paste)
      const res = this.telexGuard.handleInput({
        inputType: e.inputType || '',
        domValue: this.answerInput.value,
        now: performance.now()
      });
      clearTimeout(this.dummyCleanupTimer);
      if (res.isDummy) {
        // Safety cleanup in case an IME dummy char ('·') wasn't followed by a Backspace within 50ms
        this.dummyCleanupTimer = window.setTimeout(() => {
          if (this.telexGuard.hasPendingDummy()) {
            const cleaned = this.telexGuard.clearStrayDummy();
            if (cleaned.changed && this._isEnglishGuardActive()) {
              this.answerInput.value = cleaned.value;
            }
          }
        }, 50);
      }
      if (res.changed) {
        this.answerInput.value = res.value;
        try {
          this.answerInput.setSelectionRange(res.value.length, res.value.length);
        } catch {
          // Ignore on unsupported input types
        }
        this._pulseLangGuard();
      }
      this.imeHwBuffer = this.telexGuard.clean;
      this.imeSawHardwareKey = false;
    });

    this.answerInput.addEventListener('compositionend', () => {
      if (this.suppressCompEvents) return;
      this.imeComposingActive = false;
      if (this._isEnglishGuardActive() && hasVietnameseDiacritics(this.answerInput.value)) {
        const cleaned =
          this.imeSawHardwareKey && this.imeHwBuffer
            ? this.imeHwBuffer
            : expandTelexString(this.answerInput.value);
        this.answerInput.value = cleaned;
        try {
          this.answerInput.setSelectionRange(cleaned.length, cleaned.length);
        } catch {
          // Ignore
        }
        this._pulseLangGuard();
      }
      this._resetInputTrackers(this.answerInput.value);
    });

    this.btnLangGuard.addEventListener('click', () => {
      this.audio.playClick();
      const next = !(this.storage.getSettings().autoCleanEnglishTelex !== false);
      this.storage.updateSettings({ autoCleanEnglishTelex: next });
      this.setAntiTelex.checked = next;
      if (next && this.currentExpectedLang === 'en' && hasVietnameseDiacritics(this.answerInput.value)) {
        const cleaned = expandTelexString(this.answerInput.value);
        this.answerInput.value = cleaned;
        this._resetInputTrackers(cleaned);
      }
      this._updateLangGuardPill();
      this.answerInput.focus();
    });

    this.answerForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const scene = this._getGameplayScene();
      if (!scene) return;
      const val = stripImeDummyChars(this.answerInput.value);
      const res = scene.submitAnswer(val);
      if (res.accepted) {
        this.answerInput.value = '';
        this._resetInputTrackers('');
        if (!res.correct) {
          this._shakeInput();
        }
      }
      this.answerInput.focus();
    });

    // HUD buttons
    document.getElementById('btn-pause').addEventListener('click', () => {
      this.audio.playClick();
      this._getGameplayScene()?.togglePause();
    });

    this.btnFinishPractice.addEventListener('click', () => {
      this.audio.playClick();
      this._getGameplayScene()?.finishPracticeSession();
    });

    this.btnUseHint.addEventListener('click', () => {
      this._getGameplayScene()?.activateRadarHint();
      this.answerInput.focus();
    });

    this.btnUseBomb.addEventListener('click', () => {
      this._getGameplayScene()?.activateSpaceBomb();
      this.answerInput.focus();
    });

    this.btnCycleTarget.addEventListener('click', () => {
      this._getGameplayScene()?.cycleTarget();
      this.answerInput.focus();
    });

    // Pause buttons
    document.getElementById('btn-resume').addEventListener('click', () => {
      this.audio.playClick();
      this._getGameplayScene()?.setPaused(false);
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      this.audio.playClick();
      if (this.lastSessionConfig) {
        this.startGame(this.lastSessionConfig);
      }
    });

    document.getElementById('btn-pause-menu').addEventListener('click', () => {
      this.audio.playClick();
      this.returnToMainMenu();
    });

    // Game Over buttons
    document.getElementById('btn-go-retry').addEventListener('click', () => {
      this.audio.playClick();
      if (this.lastSessionConfig) {
        this.startGame(this.lastSessionConfig);
      }
    });

    document.getElementById('btn-go-menu').addEventListener('click', () => {
      this.audio.playClick();
      this.returnToMainMenu();
    });

    this.btnGoPracticeMissed.addEventListener('click', () => {
      this.audio.playClick();
      const missedIds = (this.lastGameOverPayload?.missedWords || []).map((m) => m.word.id);
      this.startGame({
        mode: GAME_MODES.PRACTICE,
        practiceTopic: 'ALL',
        practiceDifficulty: 'ALL',
        practiceDirection: this.storage.getSettings().languageDirection,
        practiceMissedOnly: missedIds.length === 0,
        onlyWordIds: missedIds.length > 0 ? missedIds : null
      });
    });

    // Vocabulary filters
    const refreshVocab = () => this._renderVocabList();
    this.vocabSearch.addEventListener('input', refreshVocab);
    this.vocabTopicFilter.addEventListener('change', refreshVocab);
    this.vocabDiffFilter.addEventListener('change', refreshVocab);
    this.vocabMissedFilter.addEventListener('change', refreshVocab);

    // Settings controls
    this.setSfx.addEventListener('change', () => {
      this.storage.updateSettings({ sfxEnabled: this.setSfx.checked });
      this.audio.setSfxEnabled(this.setSfx.checked);
      if (this.setSfx.checked) this.audio.playClick();
    });

    this.setMusic.addEventListener('change', () => {
      this.storage.updateSettings({ musicEnabled: this.setMusic.checked });
      this.audio.setMusicEnabled(this.setMusic.checked);
    });

    this.setDifficulty.addEventListener('change', () => {
      this.audio.playClick();
      this.storage.updateSettings({ difficulty: this.setDifficulty.value });
    });

    this.setDirection.addEventListener('change', () => {
      this.audio.playClick();
      this.storage.updateSettings({ languageDirection: this.setDirection.value });
    });

    this.setAntiTelex.addEventListener('change', () => {
      this.audio.playClick();
      this.storage.updateSettings({ autoCleanEnglishTelex: this.setAntiTelex.checked });
      this._updateLangGuardPill();
    });

    this.setReduced.addEventListener('change', () => {
      this.audio.playClick();
      this.storage.updateSettings({ reducedAnimations: this.setReduced.checked });
    });

    this.btnResetProgress.addEventListener('click', () => {
      if (!this.resetConfirmPending) {
        this.resetConfirmPending = true;
        this.btnResetProgress.textContent = 'Click again to confirm reset';
        window.setTimeout(() => {
          this.resetConfirmPending = false;
          this.btnResetProgress.textContent = 'Reset Learning Progress';
        }, 3500);
        return;
      }
      this.resetConfirmPending = false;
      this.btnResetProgress.textContent = 'Progress Reset!';
      this.storage.resetProgress();

      this._refreshMenuStats();
      window.setTimeout(() => {
        this.btnResetProgress.textContent = 'Reset Learning Progress';
      }, 1500);
    });

    // Global keyboard shortcuts during gameplay
    window.addEventListener('keydown', (e) => {
      if (this.currentScreen !== 'playing') return;
      const scene = this._getGameplayScene();
      if (!scene) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        scene.togglePause();
        return;
      }

      if (scene.isPaused) return;

      if (e.key === 'Tab') {
        e.preventDefault();
        scene.cycleTarget();
        this.answerInput.focus();
        return;
      }

      // Radar Hint shortcut: F1 or Alt+H
      if (e.key === 'F1' || (e.altKey && !e.ctrlKey && e.code === 'KeyH')) {
        e.preventDefault();
        scene.activateRadarHint();
        this.answerInput.focus();
        return;
      }

      // Space Bomb shortcut: F2 or Alt+B
      if (e.key === 'F2' || (e.altKey && !e.ctrlKey && e.code === 'KeyB')) {
        e.preventDefault();
        scene.activateSpaceBomb();
        this.answerInput.focus();
      }
    });
  }

  _bindGameEvents() {
    for (const event of ['minigame:room', 'minigame:start', 'minigame:result']) {
      this.events.on(event, () => this.showScreen('mini-game'));
    }
    this.events.on('minigame:home', () => this.showScreen('menu'));
    this.events.on('hud:update', (data) => {
      this.hudScoreVal.textContent = data.score.toLocaleString();
      this.hudComboVal.textContent = data.combo;
      this.hudMultVal.textContent = `x${data.multiplier}`;
      this.hudComboPill.classList.toggle('hot', data.multiplier >= 2);

      if (data.isPractice) {
        this.hudLivesVal.innerHTML = uiIcon('infinity');
        this.hudLivesVal.setAttribute('aria-label', 'Không giới hạn mạng');
        this.btnFinishPractice.classList.remove('hidden');
      } else {
        this.hudLivesVal.innerHTML = data.lives > 0 ? uiIcon('heart').repeat(data.lives) : uiIcon('close');
        this.hudLivesVal.setAttribute('aria-label', `Còn ${data.lives} mạng`);
        this.btnFinishPractice.classList.add('hidden');
      }

      const labelPrefix =
        data.mode === GAME_MODES.BOSS_RUSH
          ? `BOSS ${data.wave}`
          : data.mode === GAME_MODES.PRACTICE
            ? 'LUYỆN TẬP'
            : `ĐỢT ${data.wave}`;
      this.hudWaveLabel.textContent = labelPrefix;
      this.hudObjectiveVal.textContent = data.objectiveText;
    });

    this.events.on('hud:powerups', (state) => {
      this.hudShieldBadge.classList.toggle('hidden', !state.shieldActive);
      this.hudDoubleBadge.classList.toggle('hidden', state.doubleScoreRemainingMs <= 0);

      const isPractice = this.lastSessionConfig?.mode === GAME_MODES.PRACTICE;
      this.hudHintCount.textContent = isPractice ? '∞' : state.hintCharges;
      this.btnUseHint.disabled = !isPractice && state.hintCharges <= 0;

      this.hudBombCount.textContent = state.bombCharges;
      this.btnUseBomb.disabled = state.bombCharges <= 0;

      // Slow-mo timer
      if (state.slowMotionRemainingMs > 0) {
        this.timerSlowmo.classList.remove('hidden');
        const pct = Math.max(0, (state.slowMotionRemainingMs / state.slowMotionDurationMs) * 100);
        this.barSlowmo.style.width = `${pct}%`;
      } else {
        this.timerSlowmo.classList.add('hidden');
      }

      // Double score timer
      if (state.doubleScoreRemainingMs > 0) {
        this.timerDouble.classList.remove('hidden');
        const pct = Math.max(0, (state.doubleScoreRemainingMs / state.doubleScoreDurationMs) * 100);
        this.barDouble.style.width = `${pct}%`;
      } else {
        this.timerDouble.classList.add('hidden');
      }
    });

    this.events.on('hud:target', (target) => {
      if (!target) {
        this.hudTargetBadge.textContent = 'MỤC TIÊU';
        this.hudTargetPrompt.textContent = 'Đang tìm thiên thạch…';
        this.answerInput.placeholder = 'Gõ đáp án rồi nhấn Enter…';
        this.hudNextLang.classList.add('hidden');
        return;
      }

      const prevLang = this.currentExpectedLang;
      const nextLang = target.expectedLang || 'en';
      const targetChanged = this.currentTargetId !== target.id;
      this.currentTargetId = target.id;
      this.currentExpectedLang = nextLang;

      this.answerInput.lang = nextLang;
      if (targetChanged || prevLang !== nextLang) {
        this._resetInputTrackers(this.answerInput.value);
      }

      this.hudTargetBadge.textContent = target.modeBadge === 'MISSING' ? 'ĐIỀN CHỮ' : target.modeBadge;
      this.hudTargetPrompt.textContent = target.prompt;
      this.answerInput.placeholder = nextLang === 'vi' ? 'Nhập nghĩa tiếng Việt có dấu…' : 'Nhập từ tiếng Anh…';
      this._updateLangGuardPill();

      if (target.nextExpectedLang && target.nextExpectedLang !== nextLang) {
        this.hudNextLang.textContent =
          target.nextExpectedLang === 'vi' ? 'Tiếp: VI' : 'Tiếp: EN';
        this.hudNextLang.classList.remove('hidden');
      } else {
        this.hudNextLang.classList.add('hidden');
      }
    });

    this.events.on('hud:feedback', ({ status, message }) => {
      this.hudFeedback.className = `feedback-line ${status || ''}`;
      this.hudFeedback.textContent = message || '';
      clearTimeout(this.feedbackTimer);
      this.feedbackTimer = window.setTimeout(() => {
        this.hudFeedback.textContent = '';
      }, 3200);
    });

    this.events.on('hud:banner', ({ title, subtitle }) => {
      this.waveBannerTitle.textContent = title;
      this.waveBannerSub.textContent = subtitle || '';
      this.waveBanner.classList.remove('hidden');
      clearTimeout(this.bannerTimer);
      this.bannerTimer = window.setTimeout(() => {
        this.waveBanner.classList.add('hidden');
      }, 2200);
    });

    this.events.on('hud:toast', ({ message, type }) => {
      this.hudToast.className = `hud-toast ${type || ''}`;
      this.hudToast.textContent = message;
      this.hudToast.classList.remove('hidden');
      clearTimeout(this.toastTimer);
      this.toastTimer = window.setTimeout(() => {
        this.hudToast.classList.add('hidden');
      }, 3200);
    });

    this.events.on('game:pauseChanged', (isPaused) => {
      this.screens.pause.classList.toggle('hidden', !isPaused);
      this.hud.inert = isPaused;
      if (isPaused) document.getElementById('btn-resume').focus();
      else {
        this.answerInput.focus();
      }
    });

    this.events.on('game:over', (payload) => {
      this.lastGameOverPayload = payload;
      this._renderGameOver(payload);
      this.showScreen('gameover');
    });

    this.events.on('ui:focusInput', () => {
      if (this.currentScreen === 'playing') {
        this.answerInput.focus();
      }
    });
  }

  _shakeInput() {
    this.answerForm.classList.remove('shake');
    void this.answerForm.offsetWidth; // trigger reflow
    this.answerForm.classList.add('shake');
  }

  _isEnglishGuardActive() {
    return (
      this.currentExpectedLang === 'en' &&
      this.storage.getSettings().autoCleanEnglishTelex !== false
    );
  }

  _resetInputTrackers(val = '') {
    this.telexGuard.reset(val);
    this.imeHwBuffer = this.telexGuard.clean;
    this.imeComposingActive = false;
    this.imeSawHardwareKey = false;
  }

  _commitCleanEnglishFromIme(cleanStr) {
    this.suppressCompEvents = true;
    try {
      // Blurring and refocusing terminates active Windows/macOS TSF IME composition cleanly
      this.answerInput.blur();
      this.answerInput.focus();
      this.answerInput.value = cleanStr;
      this.answerInput.setSelectionRange(cleanStr.length, cleanStr.length);
    } catch {
      this.answerInput.value = cleanStr;
    } finally {
      this.suppressCompEvents = false;
    }
    this._resetInputTrackers(cleanStr);

    // Safety net in case a browser dispatches a trailing microtask composition commit
    queueMicrotask(() => {
      if (this._isEnglishGuardActive() && hasVietnameseDiacritics(this.answerInput.value)) {
        this.answerInput.value = cleanStr;
        try {
          this.answerInput.setSelectionRange(cleanStr.length, cleanStr.length);
        } catch {
          // Ignore
        }
        this._resetInputTrackers(cleanStr);
      }
    });
  }

  _pulseLangGuard() {
    this.btnLangGuard.classList.add('pulse');
    clearTimeout(this.guardPulseTimer);
    this.guardPulseTimer = window.setTimeout(() => {
      this.btnLangGuard.classList.remove('pulse');
    }, 260);
  }

  _updateLangGuardPill() {
    const guardOn = this.storage.getSettings().autoCleanEnglishTelex !== false;
    const isVi = this.currentExpectedLang === 'vi';

    this.answerForm.classList.toggle('lang-vi', isVi);
    this.btnLangGuard.classList.toggle('lang-vi', isVi);
    this.btnLangGuard.classList.toggle('lang-en', !isVi);
    this.btnLangGuard.classList.toggle('guard-off', !isVi && !guardOn);

    if (isVi) {
      this.btnLangGuard.textContent = 'VI · Có dấu';
    } else if (guardOn) {
      this.btnLangGuard.textContent = 'EN · Sửa dấu';
    } else {
      this.btnLangGuard.textContent = 'EN · Giữ nguyên';
    }
  }

  _syncSettingsUI() {
    const s = this.storage.getSettings();
    this.setSfx.checked = s.sfxEnabled;
    this.setMusic.checked = s.musicEnabled;
    this.setDifficulty.value = s.difficulty;
    this.setDirection.value = s.languageDirection;
    this.setAntiTelex.checked = s.autoCleanEnglishTelex !== false;
    this.setReduced.checked = s.reducedAnimations;
    this._updateLangGuardPill();
  }

  showScreen(screenName) {
    this.currentScreen = screenName;
    Object.values(this.screens).forEach((el) => el.classList.add('hidden'));
    this.hud.classList.add('hidden');

    if (screenName === 'playing') {
      this.hud.classList.remove('hidden');
      this.hud.inert = false;
      window.setTimeout(() => { if (this.currentScreen === 'playing' && !this.hud.inert && !this.hud.classList.contains('hidden')) this.answerInput.focus(); }, 80);
      return;
    }

    const target = this.screens[screenName];
    if (target) {
      target.classList.remove('hidden');
    }

    if (screenName === 'menu') this._refreshMenuStats();
    if (screenName === 'modes') this._refreshModeMetas();
    if (screenName === 'practiceSetup') this._refreshPracticeSetup();
    if (screenName === 'vocab') this._renderVocabList();
    if (screenName === 'settings') this._syncSettingsUI();
  }

  _renderMiniGameCards() {
    const grid = document.getElementById('mini-game-grid');
    const rooms = [{ id: 'asteroids', name: 'Bắn thiên thạch', icon: 'rocket', description: 'Gõ đáp án để bảo vệ tàu. Chọn Endless, luyện tập hoặc Boss Rush.', accentHex: '#38bdf8' }, ...this.miniGames.rooms];
    grid.replaceChildren();
    for (const room of rooms) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'room-card';
      button.dataset.roomId = room.id;
      button.style.setProperty('--room-accent', room.accentHex);
      button.innerHTML = '<span class="room-icon">' + uiIcon(room.icon) + '</span><strong>' + this._escapeHtml(room.name) + '</strong><span class="room-card-description">' + this._escapeHtml(room.description) + '</span><span class="room-card-link">Vào phòng →</span>';
      button.addEventListener('click', () => {
        this.audio.playClick();
        if (room.id === 'asteroids') this.showScreen('modes');
        else this.miniGames.openRoom(room.id);
      });
      grid.appendChild(button);
    }
  }

  startGame(config) {
    this.miniGames.leave();
    this.lastSessionConfig = { ...config };
    this.answerInput.value = '';
    this._resetInputTrackers('');
    this.currentTargetId = null;
    this.currentExpectedLang = 'en';
    this._updateLangGuardPill();
    this.events.emit('hud:target', null);
    this.hudFeedback.textContent = '';
    this.hudToast.classList.add('hidden');
    this.waveBanner.classList.add('hidden');
    this.screens.pause.classList.add('hidden');

    // Stop any non-gameplay scenes cleanly and start GameplayScene
    this.game.scene.stop('MenuScene');
    this.game.scene.stop('GameOverScene');
    this.game.scene.stop('GameplayScene');
    this.game.scene.start('GameplayScene', config);

    this.showScreen('playing');
  }

  returnToMainMenu() {
    this.game.scene.stop('GameplayScene');
    this.game.scene.stop('GameOverScene');
    if (!this.game.scene.isActive('MenuScene')) {
      this.game.scene.start('MenuScene');
    }
    this.showScreen('menu');
  }

  _refreshMenuStats() {
    const stats = this.storage.getAllStats();
    const bestOverall = Math.max(
      stats.highScores.endless || 0,
      ...this.miniGames.rooms.map((room) => this.storage.getMiniGameRecord(room.id)?.bestScore || 0),
      stats.highScores.boss_rush || 0
    );
    this.menuBestScore.textContent = bestOverall.toLocaleString();
    this.menuMastered.textContent = `${stats.masteredCount} / ${this.vocab.allWords.length}`;
    this.menuMissed.textContent = stats.missedCount;
  }

  _refreshModeMetas() {
    const stats = this.storage.getAllStats();
    this.modeEndlessMeta.textContent = `Kỷ lục ${(stats.highScores.endless || 0).toLocaleString()} điểm · Đợt ${stats.bestWave}`;
    this.modePracticeMeta.textContent = `${this.vocab.allWords.length} từ trong bộ đang chọn · ${stats.missedCount} từ cần ôn`;
    this.modeBossMeta.textContent = `Kỷ lục ${stats.bestBossRush} Boss liên tiếp`;
  }

  _refreshPracticeSetup() {
    const missedCount = this.storage.getMissedWordIds().length;
    this.practiceMissedCountLabel.textContent =
      missedCount > 0
        ? `${missedCount} từ đang chờ bạn ôn lại`
        : 'Chưa có từ cần luyện lại';
    this.practiceMissedOnly.disabled = missedCount === 0;
    if (missedCount === 0) this.practiceMissedOnly.checked = false;
  }

  _renderGameOver(payload) {
    if (payload.isPracticeSummary) {
      this.goTitle.textContent = 'Thêm một chuyến bay, thêm từ mới';
      this.goSubtitle.textContent = 'Bạn đã luyện tập xong. Cùng xem lại những từ cần nhớ nhé!';
    } else if (payload.victory) {
      this.goTitle.textContent = 'Hoàn thành chuyến bay!';
      this.goSubtitle.textContent = 'Một hành trình đáng nhớ. Xem lại vốn từ của bạn bên dưới.';
    } else {
      this.goTitle.textContent = 'Hẹn bạn ở chuyến bay tiếp theo';
      this.goSubtitle.textContent = `Đã đến đợt ${payload.wave}. Ôn lại vài từ rồi cùng bay xa hơn nhé!`;
    }

    this.goBadge.classList.toggle('hidden', !payload.isNewHighScore);
    this.goScore.textContent = payload.score.toLocaleString();
    this.goMaxCombo.textContent = payload.maxCombo;
    this.goDestroyed.textContent = payload.asteroidsDestroyed;
    this.goCorrect.textContent = payload.correctAnswers;
    this.goIncorrect.textContent = payload.incorrectAnswers;
    this.goMissed.textContent = payload.missedAnswers;
    this.goAccuracy.textContent = `${payload.accuracy}%`;


    // Vocabulary review list
    const missed = payload.missedWords || [];
    this.goReviewCount.textContent = `${missed.length} từ cần ôn`;
    this.btnGoPracticeMissed.classList.toggle('hidden', missed.length === 0);

    if (missed.length === 0) {
      this.goReviewList.innerHTML = `<div class="review-empty">${uiIcon('star')} Chuyến bay này bạn không bỏ lỡ từ nào!</div>`;
    } else {
      this.goReviewList.innerHTML = missed
        .map(
          ({ word, misses }) => `
          <div class="review-item">
            <div class="review-item-top">
              <div>
                <span class="review-word-en">${this._escapeHtml(word.en)}</span>
                <span> — </span>
                <span class="review-word-vi">${this._escapeHtml(word.vi)}</span>
              </div>
              <div class="vocab-badges">
                <span class="mini-badge diff-${word.difficulty}">${word.difficulty}</span>
                <span class="mini-badge">${this._escapeHtml(word.topic)}</span>
                <span class="mini-badge miss-flag">Cần ôn ${misses} lần</span>
              </div>
            </div>
            <div class="review-example">“${this._escapeHtml(word.example)}”</div>
          </div>
        `
        )
        .join('');
    }
  }

  _renderVocabList() {
    const words = this.vocab.getFilteredWords({
      search: this.vocabSearch.value,
      topic: this.vocabTopicFilter.value,
      difficulty: this.vocabDiffFilter.value,
      onlyMissed: this.vocabMissedFilter.checked
    });

    const missedMap = this.storage.getMissedWordsMap();
    const correctMap = this.storage.getCorrectWordsMap();
    const stats = this.storage.getAllStats();

    this.vocabSummaryText.textContent = `Showing ${words.length} of ${this.vocab.allWords.length} words • ${stats.encounteredCount} seen • ${stats.learningCount} learning • ${stats.masteredCount} mastered • ${stats.missedCount} need review`;

    if (words.length === 0) {
      this.vocabList.innerHTML = `<div class="review-empty" style="grid-column:1/-1;color:#94a3b8;">No vocabulary words match your filters.</div>`;
      return;
    }

    const canSpeak = 'speechSynthesis' in window;
    this.vocabList.innerHTML = words
      .map((w) => {
        const isMissed = Boolean(missedMap[w.id]);
        const correctCount = correctMap[w.id] || 0;
        const status = this.storage.getWordLearningStatus(w.id);
        const statusLabel = { new: 'New', learning: 'Learning', mastered: '✓ Mastered' }[status];
        return `
          <article class="vocab-item ${isMissed ? 'missed' : ''}">
            <div class="vocab-item-head">
              <span class="vocab-en">${this._escapeHtml(w.en)}</span>
              ${
                canSpeak
                  ? `<button class="btn-speak" data-speak="${this._escapeHtml(w.en)}" type="button" title="Listen">${uiIcon('sound')}</button>`
                  : ''
              }
            </div>
            <div class="vocab-vi">${this._escapeHtml(w.vi)}</div>
            <p class="vocab-ex">“${this._escapeHtml(w.example)}”</p>
            <div class="vocab-badges">
              <span class="mini-badge diff-${w.difficulty}">${w.difficulty}</span>
              <span class="mini-badge">${this._escapeHtml(w.topic)}</span>
              ${isMissed ? `<span class="mini-badge miss-flag">Review (${missedMap[w.id].misses}x)</span>` : ''}
              ${statusLabel ? `<span class="mini-badge">${statusLabel}</span>` : ''}
              ${correctCount > 0 ? `<span class="mini-badge">${correctCount} correct</span>` : ''}
            </div>
          </article>
        `;
      })
      .join('');

    this.vocabList.querySelectorAll('[data-speak]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.dataset.speak;
        if ('speechSynthesis' in window && text) {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(text);
          utter.lang = 'en-US';
          utter.rate = 0.92;
          window.speechSynthesis.speak(utter);
        }
      });
    });
  }

  _escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
