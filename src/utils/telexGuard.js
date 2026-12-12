/**
 * Smart Anti-Telex Guard for English input when a Vietnamese IME is enabled:
 * - Windows 10/11 Built-in Vietnamese Telex (VIE / TSF composition)
 * - UniKey / EVKey (Standard SendInput Unicode bursts)
 * - UniKey / EVKey (Clipboard Ctrl+V mode where e.data is null)
 * - macOS / Mobile Vietnamese Telex keyboards (atomic replacement & compositionend)
 */

const VIET_CHAR_MAP = (() => {
  const map = new Map();
  const rows = [
    ['a', '', ['a', 'á', 'à', 'ả', 'ã', 'ạ']],
    ['a', 'a', ['â', 'ấ', 'ầ', 'ẩ', 'ẫ', 'ậ']],
    ['a', 'w', ['ă', 'ắ', 'ằ', 'ẳ', 'ẵ', 'ặ']],
    ['e', '', ['e', 'é', 'è', 'ẻ', 'ẽ', 'ẹ']],
    ['e', 'e', ['ê', 'ế', 'ề', 'ể', 'ễ', 'ệ']],
    ['i', '', ['i', 'í', 'ì', 'ỉ', 'ĩ', 'ị']],
    ['o', '', ['o', 'ó', 'ò', 'ỏ', 'õ', 'ọ']],
    ['o', 'o', ['ô', 'ố', 'ồ', 'ổ', 'ỗ', 'ộ']],
    ['o', 'w', ['ơ', 'ớ', 'ờ', 'ở', 'ỡ', 'ợ']],
    ['u', '', ['u', 'ú', 'ù', 'ủ', 'ũ', 'ụ']],
    ['u', 'w', ['ư', 'ứ', 'ừ', 'ử', 'ữ', 'ự']],
    ['y', '', ['y', 'ý', 'ỳ', 'ỷ', 'ỹ', 'ỵ']]
  ];
  const tones = ['', 's', 'f', 'r', 'x', 'j'];

  for (const [base, vowelMod, chars] of rows) {
    chars.forEach((ch, idx) => {
      const toneKey = tones[idx];
      const isAccented = idx !== 0 || vowelMod !== '';
      map.set(ch, { base, vowelMod, toneKey, upper: false, isAccented });
      map.set(ch.toUpperCase(), {
        base: base.toUpperCase(),
        vowelMod: vowelMod.toUpperCase(),
        toneKey: toneKey.toUpperCase(),
        upper: true,
        isAccented
      });
    });
  }

  map.set('d', { base: 'd', vowelMod: '', toneKey: '', upper: false, isAccented: false });
  map.set('D', { base: 'D', vowelMod: '', toneKey: '', upper: true, isAccented: false });
  map.set('đ', { base: 'd', vowelMod: 'd', toneKey: '', upper: false, isAccented: true });
  map.set('Đ', { base: 'D', vowelMod: 'D', toneKey: '', upper: true, isAccented: true });

  return map;
})();

function getCharMeta(ch) {
  return (
    VIET_CHAR_MAP.get(ch) || {
      base: ch,
      vowelMod: '',
      toneKey: '',
      upper: ch !== ch.toLowerCase(),
      isAccented: false
    }
  );
}

// Dummy characters injected by EVKey / OpenKey / UniKey "Fix Chrome suggestion" before sending Backspaces
const IME_DUMMY_REGEX = /[·•\u200B-\u200D\uFEFF\u02CC]/g;

export function isImeDummyChunk(str) {
  if (!str) return false;
  return str.replace(IME_DUMMY_REGEX, '') === '';
}

export function stripImeDummyChars(str) {
  if (!str) return '';
  return str.replace(IME_DUMMY_REGEX, '');
}

export function hasVietnameseDiacritics(str) {
  if (!str) return false;
  const nfc = str.normalize('NFC');
  for (const ch of nfc) {
    const m = VIET_CHAR_MAP.get(ch);
    if (m && m.isAccented) return true;
  }
  return false;
}

/**
 * Expands a standalone Telex-mangled string back to its ASCII Telex keystrokes.
 * Example: "trê" -> "tree", "bôk" -> "book", "ưater" -> "water", "forét" -> "forest"
 */
export function expandTelexString(raw) {
  if (!raw) return '';
  const nfc = stripImeDummyChars(raw.normalize('NFC'));
  let out = '';

  for (let i = 0; i < nfc.length; i++) {
    const ch = nfc[i];
    const info = VIET_CHAR_MAP.get(ch);
    if (!info || !info.isAccented) {
      out += ch;
      continue;
    }

    const lowerBase = info.base.toLowerCase();
    if (lowerBase === 'u' && info.vowelMod.toLowerCase() === 'w') {
      const prevChar = out.length > 0 ? out[out.length - 1] : '';
      const nextChar = i + 1 < nfc.length ? nfc[i + 1].toLowerCase() : '';
      if (prevChar.toLowerCase() !== 'u' && nextChar !== 'w') {
        out += (info.upper ? 'W' : 'w') + info.toneKey;
        continue;
      }
    }

    out += info.base + info.vowelMod + info.toneKey;
  }

  return out;
}

/**
 * Given an IME shadow buffer before a keystroke (`baseShadow`), after the keystroke (`newShadow`),
 * and our clean ASCII string (`baseClean`), deduces the exact single ASCII keystroke `K`
 * and returns `baseClean + K` (or null if no valid Telex transition matches).
 */
export function resolveShadowTransition(baseShadow, newShadow, baseClean) {
  // 1. Single char appended at the end (normal ASCII or standalone 'w' -> 'ư')
  if (newShadow.length === baseShadow.length + 1 && newShadow.startsWith(baseShadow)) {
    const ch = newShadow[newShadow.length - 1];
    if (ch === 'ư') return baseClean + 'w';
    if (ch === 'Ư') return baseClean + 'W';
    const meta = getCharMeta(ch);
    if (!meta.isAccented) return baseClean + ch;
    return baseClean + expandTelexString(ch);
  }

  // 2. Same-length single-character mutation (add/change tone mark or vowel/consonant modifier)
  if (newShadow.length === baseShadow.length && baseShadow.length > 0) {
    let diffIdx = -1;
    let diffCount = 0;
    for (let i = 0; i < baseShadow.length; i++) {
      if (baseShadow[i] !== newShadow[i]) {
        diffIdx = i;
        diffCount++;
      }
    }
    if (diffCount === 1) {
      const oldM = getCharMeta(baseShadow[diffIdx]);
      const newM = getCharMeta(newShadow[diffIdx]);
      if (oldM.base.toLowerCase() === newM.base.toLowerCase()) {
        if (newM.toneKey && newM.toneKey !== oldM.toneKey) {
          return baseClean + newM.toneKey;
        }
        if (newM.vowelMod && newM.vowelMod !== oldM.vowelMod) {
          return baseClean + newM.vowelMod;
        }
      }
    }
  }

  // 3. Undo of a tone mark or vowel modifier: length increased by 1, one earlier ACCENTED char reverted + 1 trailing ASCII key
  if (newShadow.length === baseShadow.length + 1 && baseShadow.length > 0) {
    const trailing = newShadow[newShadow.length - 1];
    const head = newShadow.slice(0, -1);
    let diffIdx = -1;
    let diffCount = 0;
    for (let i = 0; i < baseShadow.length; i++) {
      if (baseShadow[i] !== head[i]) {
        diffIdx = i;
        diffCount++;
      }
    }
    if (diffCount === 1) {
      const oldM = getCharMeta(baseShadow[diffIdx]);
      const newM = getCharMeta(head[diffIdx]);
      const revertedMod = Boolean(oldM.vowelMod && !newM.vowelMod);
      const revertedTone = Boolean(oldM.toneKey && !newM.toneKey);
      if (
        oldM.base.toLowerCase() === newM.base.toLowerCase() &&
        (revertedMod || revertedTone) &&
        !getCharMeta(trailing).isAccented
      ) {
        return baseClean + trailing;
      }
    }
  }

  return null;
}

/**
 * Maps a physical KeyboardEvent.code to its ASCII character for English typing
 * when OS IME (e.g. Windows 10/11 built-in VIE Telex) masks e.key as 'Process'.
 */
export function hardwareCodeToChar(code, shiftKey = false) {
  if (!code) return null;
  if (/^Key([A-Z])$/.test(code)) {
    const ch = code.slice(3);
    return shiftKey ? ch : ch.toLowerCase();
  }
  if (code === 'Space') return ' ';
  if (code === 'Minus') return shiftKey ? '_' : '-';
  if (code === 'Quote') return shiftKey ? '"' : "'";
  return null;
}

/**
 * Stateful real-time English input guard using DOM-diff shadow tracking so it works
 * across UniKey/EVKey SendInput, UniKey Clipboard paste (e.data === null), and atomic IME rewrites.
 */
export class TelexEnglishGuard {
  constructor() {
    this.reset('');
  }

  reset(initialValue = '') {
    const clean = expandTelexString(initialValue);
    this.clean = clean;
    this.shadow = clean;
    this.lastDom = clean;
    this.pendingDummy = '';
    this.burst = null; // { baseShadow, baseClean, startedAt }
  }

  hasPendingDummy() {
    return this.pendingDummy.length > 0;
  }

  clearStrayDummy() {
    if (!this.pendingDummy) return { value: this.clean, changed: false };
    this.pendingDummy = '';
    this.lastDom = this.clean;
    return { value: this.clean, changed: true };
  }

  handleInput({ inputType = '', domValue = '', now = Date.now() }) {
    const currDom = (domValue || '').normalize('NFC');
    const prevDom = this.lastDom;

    // Expire stale burst (>80ms gap indicates separate human keystroke)
    if (this.burst && now - this.burst.startedAt > 80) {
      this.burst = null;
    }

    // 1. Deletion from the end (Backspace — could delete EVKey's dummy char OR start/continue a rewrite burst)
    const isEndDeletion =
      currDom.length < prevDom.length &&
      prevDom.startsWith(currDom) &&
      (inputType === 'deleteContentBackward' || prevDom.length - currDom.length <= 2);

    if (isEndDeletion) {
      let delCount = prevDom.length - currDom.length;

      // Consume EVKey / OpenKey dummy char deletions first without touching shadow/clean!
      if (this.pendingDummy.length > 0) {
        const dummyConsumed = Math.min(delCount, this.pendingDummy.length);
        this.pendingDummy = this.pendingDummy.slice(0, this.pendingDummy.length - dummyConsumed);
        delCount -= dummyConsumed;
        if (delCount === 0) {
          this.lastDom = currDom;
          if (this.burst) this.burst.startedAt = now;
          return { value: currDom, changed: false };
        }
      }

      if (!this.burst) {
        this.burst = {
          baseShadow: this.shadow,
          baseClean: this.clean,
          startedAt: now
        };
      } else {
        this.burst.startedAt = now;
      }
      this.shadow = this.shadow.slice(0, Math.max(0, this.shadow.length - delCount));
      this.clean = this.clean.slice(0, Math.max(0, this.clean.length - delCount));
      this.lastDom = this.clean;
      return { value: this.clean, changed: currDom !== this.clean };
    }

    // Full clear (Ctrl+A Delete / Cut / Reset)
    if (currDom === '') {
      this.reset('');
      return { value: '', changed: false };
    }

    // 2. Append at the end (covers insertText, insertFromPaste/UniKey Clipboard, EVKey dummy char, etc.)
    if (currDom.length > prevDom.length && currDom.startsWith(prevDom)) {
      const rawAdded = currDom.slice(prevDom.length);

      // EVKey / OpenKey "Fix Chrome suggestion" injects a dummy char (e.g. '·') right before Backspaces.
      // Let EVKey's immediate Backspace delete it cleanly without polluting shadow/clean!
      if (isImeDummyChunk(rawAdded)) {
        this.pendingDummy += rawAdded;
        this.lastDom = currDom;
        if (this.burst) this.burst.startedAt = now;
        return { value: currDom, changed: false, isDummy: true };
      }

      // If a real char arrived while a stray dummy was still sitting there, drop the dummy
      if (this.pendingDummy.length > 0) {
        this.pendingDummy = '';
      }

      const added = stripImeDummyChars(rawAdded);
      if (!added) {
        this.lastDom = this.clean;
        return { value: this.clean, changed: currDom !== this.clean };
      }

      if (this.burst) {
        this.shadow += added;
        this.burst.startedAt = now;

        const resolved = resolveShadowTransition(this.burst.baseShadow, this.shadow, this.burst.baseClean);
        if (resolved !== null) {
          this.clean = resolved;
          this.lastDom = this.clean;
          this.burst = null;
          return { value: this.clean, changed: currDom !== this.clean };
        }

        // Still mid-burst:
        // - Either UniKey/EVKey is still re-typing chars up to baseShadow.length (e.g. "el"+"e" -> 2BS + "ê" + "l")
        // - Or it just reverted an accented char up to baseShadow.length and the trailing undo key is about to arrive
        const isRevertingWait =
          this.shadow.length === this.burst.baseShadow.length &&
          hasVietnameseDiacritics(this.burst.baseShadow) &&
          this.shadow !== this.burst.baseShadow;

        if (this.shadow.length < this.burst.baseShadow.length || isRevertingWait) {
          this.lastDom = this.burst.baseClean;
          return { value: this.burst.baseClean, changed: currDom !== this.burst.baseClean };
        }

        // Real user backspace followed quickly by typing a different ASCII letter (e.g. "cat" -> BS -> "ca" + "r")
        this.burst = null;
        if (!hasVietnameseDiacritics(added)) {
          this.clean = this.clean + added;
          this.shadow = this.clean;
          this.lastDom = this.clean;
          return { value: this.clean, changed: currDom !== this.clean };
        }

        const expanded = expandTelexString(added);
        this.clean = this.clean + expanded;
        this.shadow = this.clean;
        this.lastDom = this.clean;
        return { value: this.clean, changed: currDom !== this.clean };
      }

      // Fresh append (no preceding backspaces)
      const prevShadow = this.shadow;
      const prevClean = this.clean;
      this.shadow += added;

      if (added === ' ') {
        this.clean = prevClean + ' ';
        this.shadow = this.clean;
        this.lastDom = this.clean;
        return { value: this.clean, changed: currDom !== this.clean };
      }

      const resolved = resolveShadowTransition(prevShadow, this.shadow, prevClean);
      if (resolved !== null) {
        this.clean = resolved;
        this.lastDom = this.clean;
        return { value: this.clean, changed: currDom !== this.clean };
      }

      const expanded = expandTelexString(added);
      this.clean = prevClean + expanded;
      if (added.length > 1) this.shadow = this.clean;
      this.lastDom = this.clean;
      return { value: this.clean, changed: currDom !== this.clean };
    }

    // 3. Atomic replacement (e.g. IME replaced "tre" -> "trê" or "break" -> "brèak" in a single event)
    this.burst = null;
    this.pendingDummy = '';
    const strippedDom = stripImeDummyChars(currDom);
    const atomicResolved = resolveShadowTransition(this.shadow, strippedDom, this.clean);
    if (atomicResolved !== null) {
      this.shadow = strippedDom;
      this.clean = atomicResolved;
      this.lastDom = this.clean;
      return { value: this.clean, changed: currDom !== this.clean };
    }

    // 4. Fallback (paste / selection replace / mid-word edit): expand any Vietnamese diacritics cleanly
    const expanded = expandTelexString(strippedDom);
    this.clean = expanded;
    this.shadow = expanded;
    this.lastDom = expanded;
    return { value: expanded, changed: expanded !== currDom };
  }
}
