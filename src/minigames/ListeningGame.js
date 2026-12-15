import { MiniGameController, matchesEnglish } from './MiniGameController.js';
import { pickWords, shuffle } from './wordSelection.js';
import { mountGameScreen, updateGameProgress } from './gameView.js';
import { listeningView } from './views/listening.js';

export function buildListeningDeck(vocab) {
  const difficulties = vocab.learningTrack && vocab.learningTrack !== 'general' ? ['B1', 'B2'] : ['A1', 'A2'];
  const words = pickWords(vocab, 8, { difficulties });
  const distractors = (word, count) => shuffle(vocab.allWords.filter((other) => other.id !== word.id && difficulties.includes(other.difficulty))).slice(0, count);
  return words.map((word, index) => {
    if (index < 6) {
      const sentence = index >= 3;
      return {
        kind: sentence ? 'sentence_choice' : 'word_choice', band: sentence ? 2 : 1, word,
        speakText: sentence ? word.example : word.en,
        prompt: sentence ? 'Nghe và chọn câu vừa được đọc.' : 'Nghe và chọn từ vừa được đọc.',
        clueVi: `Gợi ý: ${word.vi}`,
        choices: shuffle([word, ...distractors(word, sentence ? 2 : 3)]).map((choice) => ({
          label: sentence ? choice.example : choice.en, isCorrect: choice.id === word.id
        }))
      };
    }
    return buildListeningGap(word);
  });
}

export function buildListeningGap(word) {
    const regex = new RegExp(`\\b${word.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(s|es|ed|ing)?\\b`, 'i');
    const match = word.example.match(regex);
    const expectedAnswer = match ? match[0] : word.en;
    const speakText = match ? word.example : `I heard the word ${word.en} on the radio.`;
    return { kind: 'gap_fill', band: 3, word, speakText, expectedAnswer,
      prompt: speakText.replace(regex, '______'), clueVi: `Nghe và gõ từ còn thiếu (${word.vi})` };
}

export class ListeningGame extends MiniGameController {
  constructor(context) {
    super(context, 'listening', 'mg-space-radio');
    this.screen = mountGameScreen('mg-space-radio', 'listening', listeningView());
    const byId = (id) => document.getElementById(id);
    this.input = byId('rd-input'); this.form = byId('rd-form');
    this.choices = byId('rd-choices'); this.feedback = byId('rd-feedback');
    this.guard = this._attachAntiTelex(this.input, this.form);
    this.form.addEventListener('submit', (event) => { event.preventDefault(); this.submitGap(); });
    byId('btn-rd-play').addEventListener('click', () => this.play(0.92));
    byId('btn-rd-slow').addEventListener('click', () => this.play(0.68));
  }

  start(session) {
    Object.assign(this.begin(session), { deck: buildListeningDeck(this.vocab), index: 0 });
    this.render();
  }

  render() {
    const st = this.state;
    if (!st || st.finished) return;
    const item = st.deck[st.index];
    updateGameProgress(this.screen, st.index, st.deck.length, `Câu ${st.index + 1} / ${st.deck.length}`);
    this.screen.querySelectorAll('[data-rd-band]').forEach((step) => {
      step.classList.toggle('active', Number(step.dataset.rdBand) === item.band);
      step.classList.toggle('complete', Number(step.dataset.rdBand) < item.band);
    });
    document.getElementById('rd-band-label').textContent = ['NGHE TỪ', 'NGHE CÂU', 'NGHE VÀ ĐIỀN TỪ'][item.band - 1];
    document.getElementById('rd-progress').textContent = `CÂU ${st.index + 1} / ${st.deck.length}`;
    document.getElementById('rd-score').textContent = st.score;
    document.getElementById('rd-prompt').textContent = item.prompt;
    document.getElementById('rd-clue').textContent = item.clueVi;
    this.feedback.className = 'mg-feedback';
    this.feedback.textContent = 'Cứ nghe lại bao nhiêu lần bạn cần.';
    const gap = item.kind === 'gap_fill';
    this.form.classList.toggle('hidden', !gap);
    this.choices.className = gap ? 'hidden' : `listening-choices${item.kind === 'sentence_choice' ? ' sentences' : ''}`;
    this.choices.replaceChildren();
    this.input.value = ''; this.guard.reset('');
    if (gap) {
      this._schedule(() => { if (this.state?.deck[this.state.index] === item) this.input.focus(); }, 40);
    } else {
      for (const [index, choice] of item.choices.entries()) {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'listening-choice';
        const number = document.createElement('span'); number.textContent = index + 1; number.setAttribute('aria-hidden', 'true');
        button.append(number, document.createTextNode(choice.label));
        button.addEventListener('click', () => {
          this.answer(choice.isCorrect, item);
          if (!choice.isCorrect) button.classList.add('is-wrong');
        });
        this.choices.appendChild(button);
      }
    }
    this.play(0.92);
  }

  submitGap() {
    const st = this.state;
    if (!st || st.finished) return;
    const item = st.deck[st.index];
    if (item.kind !== 'gap_fill' || !this.input.value.trim()) return;
    this.answer(matchesEnglish(this.input.value, item.expectedAnswer), item);
  }

  answer(correct, item) {
    const st = this.state;
    if (!st || st.finished || st.deck[st.index] !== item) return;
    this.recordAttempt(item.word, correct);
    if (correct) {
      st.score += item.band === 3 ? 180 : 120;
      this.audio.playCorrect(st.correct);
      st.index += 1;
      if (st.index === st.deck.length) this.finish();
      else this.render();
    } else {
      this.audio.playIncorrect();
      this.feedback.className = 'mg-feedback error';
      this.feedback.textContent = 'Chưa đúng. Bấm Nghe lại hoặc Nghe chậm rồi thử lại nhé.';
      this.input.value = ''; this.guard.reset('');
    }
  }

  play(rate) {
    const st = this.state;
    if (!st || st.finished || !('speechSynthesis' in window)) return;
    const item = st.deck[st.index];
    this.utterance = null;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(item.speakText);
    this.utterance = utterance;
    utterance.lang = 'en-US'; utterance.rate = rate;
    const player = this.screen.querySelector('.listening-studio');
    const status = this.screen.querySelector('#rd-play-status');
    const isCurrent = () => this.state === st && this.utterance === utterance && st.deck[st.index] === item;
    player.classList.remove('is-speaking');
    status.textContent = 'Đang chuẩn bị giọng đọc…';
    utterance.onstart = () => {
      if (!isCurrent()) return;
      player.classList.add('is-speaking');
      status.textContent = rate < 0.8 ? 'Đang đọc chậm…' : 'Đang phát giọng đọc…';
    };
    utterance.onend = () => {
      if (!isCurrent()) return;
      player.classList.remove('is-speaking');
      status.textContent = 'Bấm loa để nghe lại';
    };
    utterance.onerror = () => {
      if (!isCurrent()) return;
      player.classList.remove('is-speaking');
      status.textContent = 'Bấm loa để thử lại';
      this.feedback.className = 'mg-feedback error';
      this.feedback.textContent = 'Chưa phát được giọng đọc. Bấm Nghe lại để thử lại.';
    };
    window.speechSynthesis.speak(utterance);
  }
}
