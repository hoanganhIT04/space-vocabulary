import { icon as uiIcon, escapeHtml as uiEscape } from '../platform/ui.js';
import { MiniGameController, matchesEnglish } from './MiniGameController.js';
import { pickWords, shuffle } from './wordSelection.js';


export function buildScrambleDeck(vocab) {
  const examTrack = vocab.learningTrack && vocab.learningTrack !== 'general';
  return pickWords(vocab, 8, { minLength: 4, maxLength: examTrack ? 14 : 10, difficulties: examTrack ? ['B1', 'B2'] : ['A1', 'A2'] }).map((word) => {
    const letters = word.en.toUpperCase().split('');
    let scrambled = shuffle(letters);
    if (scrambled.join('') === letters.join('')) scrambled = [...letters.slice(1), letters[0]];
    return { word, letters: scrambled };
  });
}

export class WordScrambleGame extends MiniGameController {
  constructor(context) {
    super(context, 'scramble', 'mg-word-hacker');
    const byId = (id) => document.getElementById(id);
    this.input = byId('hk-input');
    this.form = byId('hk-form');
    this.feedback = byId('hk-feedback');
    this.tiles = byId('hk-tile-pool');
    this.guard = this._attachAntiTelex(this.input, this.form);
    this.form.addEventListener('submit', (event) => { event.preventDefault(); this.submit(true); });
    byId('btn-hk-check').addEventListener('click', () => this.submit(true));
    byId('btn-hk-clear').addEventListener('click', () => { if (this.state) { this.state.picked = []; this.render(); } });
    byId('btn-hk-undo').addEventListener('click', () => { if (this.state) { this.state.picked.pop(); this.render(); } });
  }

  start(session) {
    Object.assign(this.begin(session), { deck: buildScrambleDeck(this.vocab), index: 0, picked: [] });
    this.render();
  }

  render() {
    const st = this.state;
    if (!st || st.finished) return;
    const index = st.index;
    const item = st.deck[index];
    document.getElementById('hk-progress').textContent = `TỪ ${index + 1} / ${st.deck.length}`;
    document.getElementById('hk-score').textContent = st.score;
    document.getElementById('hk-mode-tag').textContent = 'GHÉP CHỮ THÀNH TỪ';
    document.getElementById('hk-integrity-bar').style.width = `${index / st.deck.length * 100}%`;
    document.getElementById('hk-clue').innerHTML = `${uiIcon('letters')} Nghĩa: ${uiEscape(item.word.vi)}`;
    const built = st.picked.map((i) => item.letters[i]).join('');
    document.getElementById('hk-answer-slots').innerHTML = item.letters.map((_, i) => `<span class="hk-slot ${built[i] ? 'filled' : ''}">${built[i] || '_'}</span>`).join('');
    this.feedback.textContent = '';
    this.tiles.replaceChildren();
    item.letters.forEach((letter, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'hk-tile'; button.textContent = letter;
      button.disabled = st.picked.includes(i);
      button.addEventListener('click', () => {
        if (this.state !== st || st.index !== index || st.picked.includes(i)) return;
        this.audio.playClick(); st.picked.push(i); this.render();
        if (st.picked.length === item.letters.length) this.submit();
      });
      this.tiles.appendChild(button);
    });
    this.input.value = built.toLowerCase();
    this.guard.reset(this.input.value);
    this._schedule(() => { if (this.state?.index === index) this.input.focus(); }, 30);
  }

  submit(fromTyping = false) {
    const st = this.state;
    if (!st || st.finished) return;
    const item = st.deck[st.index];
    const candidate = fromTyping ? this.input.value : st.picked.map((i) => item.letters[i]).join('');
    if (!candidate.trim()) return;
    const correct = matchesEnglish(candidate, item.word.en);
    this.recordAttempt(item.word, correct);
    this.eventBus.emit('minigame:hacker:fx', { type: correct ? 'success' : 'error' });
    if (correct) {
      st.score += 120;
      st.index += 1; st.picked = [];
      this.audio.playCorrect(st.correct);
      if (st.index === st.deck.length) this.finish();
      else this.render();
    } else {
      this.audio.playIncorrect();
      this.feedback.className = 'feedback-line error';
      this.feedback.textContent = 'Chưa đúng, thử xếp lại các chữ hoặc gõ đáp án nhé.';
      st.picked = []; this.input.value = ''; this.guard.reset('');
      const index = st.index;
      this._schedule(() => { if (this.state?.index === index) this.render(); }, 650);
    }
  }
}
