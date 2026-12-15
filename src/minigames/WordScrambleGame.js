import { MiniGameController, matchesEnglish } from './MiniGameController.js';
import { pickWords, shuffle } from './wordSelection.js';
import { mountGameScreen, updateGameProgress } from './gameView.js';
import { scrambleView } from './views/scramble.js';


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
    mountGameScreen('mg-word-hacker', 'scramble', scrambleView());
    const byId = (id) => document.getElementById(id);
    this.input = byId('hk-input');
    this.form = byId('hk-form');
    this.feedback = byId('hk-feedback');
    this.tiles = byId('hk-tile-pool');
    this.checkButton = byId('btn-hk-check');
    this.method = 'tiles';
    this.guard = this._attachAntiTelex(this.input, this.form);
    this.form.addEventListener('submit', (event) => { event.preventDefault(); this.submit(this.method === 'keyboard'); });
    this.input.addEventListener('input', () => this.updateCheck());
    this.screen.querySelectorAll('[data-hk-mode]').forEach(button => button.addEventListener('click', () => {
      this.method = button.dataset.hkMode;
      this.screen.querySelectorAll('[data-hk-mode]').forEach(tab => tab.setAttribute('aria-selected', String(tab === button)));
      byId('hk-tiles-panel').classList.toggle('hidden', this.method !== 'tiles');
      byId('hk-keyboard-panel').classList.toggle('hidden', this.method !== 'keyboard');
      if (this.method === 'keyboard') this.input.focus();
      if (!this.state?.transitioning) {
        this.feedback.className = 'mg-feedback';
        this.feedback.textContent = this.method === 'tiles' ? 'Chọn các chữ cái để tạo thành từ.' : 'Gõ từ phù hợp với nghĩa phía trên.';
      }
      this.updateCheck();
    }));
    byId('btn-hk-clear').addEventListener('click', () => { if (this.state && !this.state.transitioning) { this.state.picked = []; this.render(); } });
    byId('btn-hk-undo').addEventListener('click', () => { if (this.state && !this.state.transitioning) { this.state.picked.pop(); this.render(); } });
  }

  start(session) {
    Object.assign(this.begin(session), { deck: buildScrambleDeck(this.vocab), index: 0, picked: [] });
    this.render();
  }

  updateCheck() {
    const st = this.state;
    this.checkButton.disabled = !st || st.transitioning || (this.method === 'keyboard' ? !this.input.value.trim() : st.picked.length !== st.deck[st.index].letters.length);
  }

  render() {
    const st = this.state;
    if (!st || st.finished) return;
    const index = st.index;
    const item = st.deck[index];
    updateGameProgress(this.screen, index, st.deck.length, `Từ ${index + 1} / ${st.deck.length}`);
    document.getElementById('hk-progress').textContent = `TỪ ${index + 1} / ${st.deck.length}`;
    document.getElementById('hk-score').textContent = st.score;
    document.getElementById('hk-mode-tag').textContent = 'GHÉP CHỮ THÀNH TỪ';
    document.getElementById('hk-integrity-bar').style.width = `${index / st.deck.length * 100}%`;
    document.getElementById('hk-clue').textContent = item.word.vi;
    document.getElementById('hk-word-meta').textContent = `${item.word.en.length} chữ cái · ${item.word.topic}`;
    const built = st.picked.map((i) => item.letters[i]).join('');
    document.getElementById('hk-answer-slots').innerHTML = item.letters.map((_, i) => `<span class="hk-slot ${built[i] ? 'filled' : ''}">${built[i] || '_'}</span>`).join('');
    this.feedback.className = 'mg-feedback';
    this.feedback.textContent = this.method === 'tiles' ? 'Chọn các chữ cái để tạo thành từ.' : 'Gõ từ phù hợp với nghĩa phía trên.';
    this.tiles.replaceChildren();
    item.letters.forEach((letter, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'hk-tile'; button.textContent = letter;
      button.disabled = st.picked.includes(i);
      button.addEventListener('click', () => {
        if (this.state !== st || st.index !== index || st.transitioning || st.picked.includes(i)) return;
        this.audio.playClick(); st.picked.push(i); this.render();
      });
      this.tiles.appendChild(button);
    });
    this.input.value = built.toLowerCase();
    this.guard.reset(this.input.value);
    this.updateCheck();
    if (this.method === 'keyboard') this._schedule(() => { if (this.state?.index === index) this.input.focus(); }, 30);
  }

  submit(fromTyping = false) {
    const st = this.state;
    if (!st || st.finished || st.transitioning) return;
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
      else {
        st.transitioning = true;
        this.feedback.className = 'mg-feedback correct';
        this.feedback.textContent = `Đúng rồi! ${item.word.en} — ${item.word.vi}`;
        if (this.checkButton) this.checkButton.disabled = true;
        this._schedule(() => { st.transitioning = false; this.render(); }, 500);
      }
    } else {
      this.audio.playIncorrect();
      this.feedback.className = 'mg-feedback error';
      this.feedback.textContent = 'Chưa đúng, thử xếp lại các chữ hoặc gõ đáp án nhé.';
      st.picked = []; this.input.value = ''; this.guard.reset('');
      const index = st.index;
      this._schedule(() => { if (this.state?.index === index) this.render(); }, 650);
    }
  }
}
