import { icon as uiIcon, escapeHtml as uiEscape } from '../platform/ui.js';
import { MiniGameController } from './MiniGameController.js';
import { pickWords, shuffle } from './wordSelection.js';
import { WORD_ICONS, SYNONYM_ANTONYM_PAIRS } from './content.js';

export function buildPairRounds(vocab) {
  const words = pickWords(vocab, 5);
  const icons = new Set();
  const visualWords = pickWords(vocab, vocab.allWords.length, { topics: ['Animals', 'Food', 'Nature', 'Travel'] })
    .filter((word) => {
      const icon = WORD_ICONS[word.id];
      if (!icon || icons.has(icon)) return false;
      icons.add(icon); return true;
    }).slice(0, 5);
  return [
    { title: 'Nối từ với nghĩa', pairs: words.map((word) => ({ id: word.id, word, left: word.en, right: word.vi })) },
    { title: 'Nối từ với hình', pairs: visualWords.map((word) => ({ id: word.id, word, left: word.en, right: WORD_ICONS[word.id], visual: true })) },
    { title: 'Đồng nghĩa và trái nghĩa', pairs: shuffle(SYNONYM_ANTONYM_PAIRS).slice(0, 5).map((pair) => ({
      id: pair.wordId, word: vocab.getWordById(pair.wordId), left: pair.left, right: pair.right,
      tag: pair.relation === 'SYNONYM' ? 'Đồng nghĩa' : 'Trái nghĩa'
    })) }
  ];
}

export class PairMatchGame extends MiniGameController {
  constructor(context) {
    super(context, 'pairs', 'mg-word-connection');
    this.left = document.getElementById('cn-left-col');
    this.right = document.getElementById('cn-right-col');
    this.svg = document.getElementById('cn-wires-svg');
    this.feedback = document.getElementById('cn-feedback');
    window.addEventListener('resize', () => { if (this.state) this.drawWires(); });
  }

  start(session) {
    Object.assign(this.begin(session), { rounds: buildPairRounds(this.vocab), round: 0, combo: 0 });
    this.loadRound(0);
  }

  loadRound(index) {
    const st = this.state;
    if (!st) return;
    Object.assign(st, { round: index, selected: null, matched: new Set(), transitioning: false });
    st.rightOrder = shuffle(st.rounds[index].pairs);
    this.feedback.textContent = '';
    this.render();
  }

  render() {
    const st = this.state;
    if (!st) return;
    const roundIndex = st.round;
    const round = st.rounds[roundIndex];
    document.getElementById('cn-circuit-title').innerHTML = `${uiIcon('link')} ${uiEscape(round.title)}`;
    document.getElementById('cn-circuit-sub').textContent = `Vòng ${roundIndex + 1} / ${st.rounds.length} · Chọn một mục bên trái rồi nối với bên phải`;
    document.getElementById('cn-combo').textContent = `Combo ${st.combo}`;
    document.getElementById('cn-score').textContent = st.score;
    for (const [side, pairs, column] of [['left', round.pairs, this.left], ['right', st.rightOrder, this.right]]) {
      column.replaceChildren();
      for (const pair of pairs) {
        const button = document.createElement('button');
        const matched = st.matched.has(pair.id);
        button.type = 'button'; button.dataset.pairId = pair.id;
        button.className = `cn-node cn-${side} ${matched ? 'matched' : ''} ${side === 'left' && st.selected === pair.id ? 'selected' : ''} ${side === 'right' && pair.visual ? 'visual' : ''}`;
        button.disabled = matched || st.transitioning;
        button.innerHTML = `<span>${this._esc(pair[side])}</span>${side === 'left' && pair.tag ? `<small>${this._esc(pair.tag)}</small>` : ''}`;
        button.addEventListener('click', () => {
          if (this.state !== st || st.round !== roundIndex || st.transitioning || st.matched.has(pair.id)) return;
          this.audio.playClick();
          if (side === 'left') { st.selected = pair.id; this.render(); }
          else this.match(pair.id, roundIndex);
        });
        column.appendChild(button);
      }
    }
    this._schedule(() => this.drawWires(), 0);
  }

  match(rightId, roundIndex = this.state?.round) {
    const st = this.state;
    if (!st || st.finished || st.transitioning || st.round !== roundIndex || !st.selected || st.matched.has(rightId)) return;
    const pair = st.rounds[st.round].pairs.find((item) => item.id === st.selected);
    if (!pair || !st.rounds[st.round].pairs.some((item) => item.id === rightId)) return;
    const correct = pair.id === rightId;
    this.recordAttempt(pair.word, correct);
    this.eventBus.emit('minigame:connect:fx', { type: correct ? 'match' : 'error' });
    if (correct) {
      st.matched.add(rightId); st.selected = null; st.combo += 1;
      const points = 80 * Math.min(4, Math.floor(st.combo / 2) + 1);
      st.score += points; this.audio.playCorrect(st.combo);
      if (st.matched.size === st.rounds[st.round].pairs.length) {
        st.transitioning = true;
        this._schedule(() => {
          if (st.round + 1 === st.rounds.length) this.finish();
          else this.loadRound(st.round + 1);
        }, 500);
      }
      this.render();
      this.feedback.className = 'feedback-line correct';
      this.feedback.textContent = `Nối đúng! +${points} điểm · Combo ${st.combo}`;
    } else {
      st.combo = 0; this.audio.playIncorrect(); this.render();
      this.feedback.className = 'feedback-line error';
      this.feedback.textContent = 'Hai mục chưa khớp. Thử nối lại nhé!';
    }
  }

  drawWires() {
    const st = this.state;
    if (!st) return;
    const bounds = this.svg.getBoundingClientRect();
    if (!bounds.width) return;
    let lines = '';
    for (const id of st.matched) {
      const left = this.left.querySelector(`[data-pair-id="${id}"]`);
      const right = this.right.querySelector(`[data-pair-id="${id}"]`);
      if (!left || !right) continue;
      const a = left.getBoundingClientRect(), b = right.getBoundingClientRect();
      const x1 = a.right - bounds.left, y1 = a.top + a.height / 2 - bounds.top;
      const x2 = b.left - bounds.left, y2 = b.top + b.height / 2 - bounds.top;
      const mid = (x1 + x2) / 2;
      lines += `<path d="M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}" stroke="#facc15" stroke-width="3.5" fill="none" />`;
    }
    this.svg.innerHTML = lines;
  }
}
