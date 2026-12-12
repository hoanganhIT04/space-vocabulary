import { normalizeAnswer } from '../managers/VocabularyManager.js';
import { TelexEnglishGuard, expandTelexString, hardwareCodeToChar, hasVietnameseDiacritics, stripImeDummyChars } from '../utils/telexGuard.js';

export function matchesEnglish(input, expected) {
  const cleaned = normalizeAnswer(stripImeDummyChars(input));
  return cleaned === normalizeAnswer(expected) ||
    (hasVietnameseDiacritics(cleaned) && normalizeAnswer(expandTelexString(cleaned)) === normalizeAnswer(expected));
}

export class MiniGameController {
  constructor(context, id, screenId) {
    Object.assign(this, context);
    this.id = id;
    this.screen = document.getElementById(screenId);
    this._sessionId = 0;
    this._pendingTimeouts = new Set();
    this.state = null;
  }

  begin(session) {
    this.session = session;
    this.state = { correct: 0, incorrect: 0, score: 0, startedAt: performance.now(), learned: new Map(), missed: new Map() };
    this.screen.classList.remove('hidden');
    return this.state;
  }

  stop() {
    this._sessionId += 1;
    for (const id of this._pendingTimeouts) window.clearTimeout(id);
    this._pendingTimeouts.clear();
    this.state = null;
    this.session = null;
    this.screen.classList.add('hidden');
  }

  _schedule(callback, delay) {
    const sessionId = this._sessionId;
    const id = window.setTimeout(() => {
      this._pendingTimeouts.delete(id);
      if (sessionId === this._sessionId) callback();
    }, delay);
    this._pendingTimeouts.add(id);
    return id;
  }

  _cancelTimeout(id) { window.clearTimeout(id); this._pendingTimeouts.delete(id); }

  recordAttempt(word, correct) {
    this.state[correct ? 'correct' : 'incorrect'] += 1;
    this.state[correct ? 'learned' : 'missed'].set(word.id, word);
    this.storage.recordWordAttempt(word.id, correct);
  }

  finish() {
    const st = this.state;
    if (!st || st.finished) return;
    st.finished = true;
    this.manager.finishGame({
      sessionId: this.session.id, score: st.score,
      correctCount: st.correct, incorrectCount: st.incorrect,
      accuracy: Math.round(st.correct / Math.max(1, st.correct + st.incorrect) * 100),
      timeSec: Math.max(1, Math.round((performance.now() - st.startedAt) / 1000)),
      learnedWords: [...st.learned.values()], missedWords: [...st.missed.values()]
    });
  }

  _esc(str) { return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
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

}
