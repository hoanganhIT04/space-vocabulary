import { CampaignUIManager } from '../../src/campaign/CampaignUIManager.js';

export function createBossHarness(t) {
  const timers = new Map();
  let nextTimerId = 0;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, 'window');
  globalThis.window = {
    setTimeout(fn) {
      const id = ++nextTimerId;
      timers.set(id, fn);
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    speechSynthesis: { cancel() {} }
  };
  t.after(() => {
    if (previousWindow) Object.defineProperty(globalThis, 'window', previousWindow);
    else delete globalThis.window;
  });

  const attempts = [];
  const results = [];
  const controls = [{ disabled: false }, { disabled: false }];
  const ui = Object.create(CampaignUIManager.prototype);
  Object.assign(ui, {
    _sessionId: 0,
    _pendingTimeouts: new Set(),
    screens: {},
    storage: { recordWordAttempt(...args) { attempts.push(args); } },
    audio: { playCorrect() {}, playClick() {} },
    events: { emit() {} },
    campaign: {
      finishLevel(result) { results.push(result); },
      levels: {
        generateBossChallenge(step) {
          return { kind: 'spelling', word: { id: `word-${step}` }, expectedAnswer: 'dog' };
        }
      }
    },
    bossState: {
      current: { kind: 'spelling', word: { id: 'cat' }, expectedAnswer: 'cat' },
      level: { id: 6 },
      bossHp: 10, bossMaxHp: 10, shields: 4,
      correct: 0, incorrect: 0, score: 0,
      stepIndex: 0, usedWordIds: new Set(), startedAt: performance.now(),
      learned: new Map(), missed: new Map()
    },
    bsHpText: {},
    bsHpFill: { style: {} },
    bsShields: {},
    bsFeedback: {},
    bsChoices: { querySelectorAll: () => controls.slice(0, 1) },
    bsForm: { querySelectorAll: () => controls.slice(1) },
    bsInput: { value: '', focus() {} },
    bsTelex: { reset() {} },
    _renderBossRound() { this._setBossAnswerLocked(false); }
  });
  return {
    ui, timers, attempts, results, controls,
    runTimers() {
      const pending = [...timers.values()];
      timers.clear();
      pending.forEach((fn) => fn());
    }
  };
}
