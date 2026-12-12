import { state, completed, recordAnswer, finishLesson } from '../store.js';
import { tracks, words, lessonWords, lessonNames } from '../data.js';
import { heading, icon, mascot, escapeHtml as esc, speak } from '../ui.js';

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export function renderLesson(args) {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id < 0 || id > 11 || (id > 0 && !completed().includes(id - 1))) return `${heading('TỪNG BƯỚC MỘT', 'Bài học chưa mở khóa', 'Hoàn thành bài trước để tiếp tục nhé.')}<a class="button primary" href="#/learn">Về lộ trình</a>`;
  return '<div id="lesson-stage"></div>';
}
export function bindLesson(root, app, args) {
  const stage = root.querySelector('#lesson-stage');
  if (!stage) return;
  const id = Number(args[0]), track = state.track, deck = lessonWords(track, Math.floor(id / 4));
  const session = { index: 0, correct: 0, checked: false, selected: null, mistakes: [] }, total = deck.length * 2;
  function draw() {
    const word = deck[session.index % deck.length], typing = session.index >= deck.length;
    const choices = shuffled([word, ...shuffled(words.filter(w => w.track === track && w.id !== word.id && w.vi !== word.vi)).slice(0, 3)]);
    session.checked = false; session.selected = null;
    stage.innerHTML = `<div class="lesson-top"><a class="icon-button" href="#/learn" aria-label="Thoát bài học">${icon('close')}</a><div class="progress-track"><span style="width:${session.index / total * 100}%"></span></div><strong>${session.index + 1}<span> / ${total}</span></strong></div><div class="lesson-meta">${tracks[track].short} · Chặng ${Math.floor(id / 4) + 1} · ${lessonNames[id % 4]}</div><div class="question-area"><span class="eyebrow">${typing ? 'THỬ TÀI GHI NHỚ' : 'CHỌN NGHĨA ĐÚNG'}</span><h1>${typing ? 'Từ này trong tiếng Anh là gì?' : 'Bạn biết từ này chứ?'}</h1><div class="question-word"><span class="question-avatar">${icon(typing ? 'thought' : 'search')}</span><div><strong>${esc(typing ? word.vi : word.en)}</strong>${!typing && word.ipa ? `<small>${esc(word.ipa)}</small>` : ''}</div>${!typing ? `<button class="icon-button" data-speak aria-label="Nghe phát âm">${icon('sound')}</button>` : ''}</div><form id="answer-question">${typing ? '<label class="field-label" for="lesson-answer">Nhập từ tiếng Anh</label><input class="field lesson-input" id="lesson-answer" placeholder="Viết câu trả lời của bạn…" autocomplete="off" autocapitalize="off" spellcheck="false" required />' : `<div class="answer-choices">${choices.map((w, n) => `<button type="button" class="answer-choice" data-answer="${w.id}"><span>${n + 1}</span>${esc(w.vi)}</button>`).join('')}</div>`}<div class="lesson-feedback" aria-live="polite"></div><div class="lesson-actions"><span>${icon('gem')} Mỗi câu đúng +5 XP</span><button class="button primary" id="check-answer" type="submit" ${typing ? '' : 'disabled'}>Kiểm tra ${icon('check')}</button></div></form></div>`;
    stage.querySelector('[data-speak]')?.addEventListener('click', () => speak(word.en, app.toast));
    stage.querySelectorAll('[data-answer]').forEach(b => b.onclick = () => {
      if (session.checked) return;
      session.selected = b.dataset.answer;
      stage.querySelectorAll('[data-answer]').forEach(x => x.classList.toggle('selected', x === b));
      stage.querySelector('#check-answer').disabled = false;
    });
    stage.querySelector('form').onsubmit = e => {
      e.preventDefault();
      if (session.checked) { session.index++; if (session.index >= total) result(); else draw(); return; }
      const input = stage.querySelector('input');
      const correct = typing ? input.value.trim().toLowerCase().normalize('NFC') === word.en.toLowerCase() : session.selected === word.id;
      session.checked = true;
      if (correct) session.correct++; else session.mistakes.push(word);
      recordAnswer(word.id, correct);
      stage.querySelectorAll('[data-answer], input').forEach(x => x.disabled = true);
      const feedback = stage.querySelector('.lesson-feedback');
      feedback.className = `lesson-feedback visible ${correct ? 'correct' : 'incorrect'}`;
      feedback.innerHTML = `${icon(correct ? 'check' : 'book')}<div><strong>${correct ? 'Chính xác! Làm tốt lắm.' : 'Thêm một lần để nhớ lâu hơn nhé!'}</strong><p>${esc(word.en)} — ${esc(word.vi)}</p></div>`;
      stage.querySelector('#check-answer').innerHTML = `Tiếp tục ${icon('arrow')}`;
      stage.querySelector('#check-answer').focus();
    };
    if (typing) stage.querySelector('input').focus();
  }
  function result() {
    const xp = finishLesson(track, id, session.correct, total), misses = [...new Map(session.mistakes.map(w => [w.id, w])).values()];
    app.syncStats();
    stage.innerHTML = `<div class="result-page">${mascot()}<span class="eyebrow">THÊM MỘT BƯỚC TIẾN!</span><h1>Bạn vừa làm được rồi!</h1><p>Một bài học nhỏ, một phiên bản giỏi hơn.</p><div class="result-stats"><div><span>${icon('bolt')} KINH NGHIỆM</span><strong>+${xp} XP</strong></div><div><span>${icon('target')} CHÍNH XÁC</span><strong>${Math.round(session.correct / total * 100)}%</strong></div><div><span>${icon('seedling')} ĐÃ LUYỆN</span><strong>${deck.length} từ</strong></div></div>${misses.length ? `<section class="panel"><h3>Mình cùng ghi nhớ lại</h3><div class="result-words">${misses.map(w => `<span>${esc(w.en)} <small>${esc(w.vi)}</small></span>`).join('')}</div><p>Các từ này đã được thêm vào Ôn tập.</p></section>` : `<div class="success-note">${icon('sparkles')} Tuyệt vời! Bạn trả lời đúng tất cả các câu.</div>`}<div class="result-actions"><a class="button secondary" href="#/review">Ôn tập</a><a class="button primary" href="#/learn">Về hành trình ${icon('arrow')}</a></div></div>`;
    app.toast(`Đã lưu bài học · +${xp} XP`);
  }
  draw();
}
