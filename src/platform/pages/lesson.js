import { state, completed, recordAnswer, finishLesson, save } from '../store.js';
import { tracks, lessonNames, lessonCount } from '../data.js';
import { buildLessonQuestions, choicesForWord, gradeLessonAnswer } from '../lessonQuestions.js';
import { heading, icon, mascot, escapeHtml as esc, speak } from '../ui.js';
import { assetUrl } from '../content.js';
import { interfaceAudio, soundToggle, showAnswerFeedback, celebrateCompletion } from '../feedback.js';

function shuffled(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [result[i], result[j]] = [result[j], result[i]]; }
  return result;
}
export function renderLesson(args) {
  const id = Number(args[0]);
  if (!Number.isInteger(id) || id < 0 || id >= lessonCount(state.track) || (id > 0 && !completed().includes(id - 1))) return `${heading('TỪNG BƯỚC MỘT', 'Bài học chưa mở khóa', 'Hoàn thành bài trước để tiếp tục nhé.')}<a class="button primary" href="#/learn">Về lộ trình</a>`;
  return '<div id="lesson-stage"></div>';
}
export function bindLesson(root, app, args) {
  const stage = root.querySelector('#lesson-stage');
  if (!stage) return;
  const id = Number(args[0]), track = state.track, questions = buildLessonQuestions(track, id), total = questions.length;
  const session = { index: 0, correct: 0, checked: false, selected: null, mistakes: [], tokens: [] };
  let active = true;
  function draw() {
    if (!active) return;
    interfaceAudio.stop();
    const q = questions[session.index], word = q.word, ordering = q.type === 'order', typing = q.type === 'typing';
    const options = q.type === 'meaning' ? shuffled(choicesForWord(word, track)).map(w => ({ value: w.id, label: w.vi })) : q.type === 'cloze' ? shuffled(q.choices).map(value => ({ value, label: value })) : [];
    session.checked = false; session.selected = null; session.tokens = [];
    const tokens = ordering ? shuffled(q.en.split(/\s+/).map((text, index) => ({ text, index }))) : [];
    const label = { meaning: 'CHỌN NGHĨA ĐÚNG', typing: 'THỬ TÀI GHI NHỚ', cloze: 'DÙNG TỪ TRONG CÂU', order: 'SẮP XẾP CÂU' }[q.type];
    const title = ordering ? 'Ghép các từ thành câu đúng' : typing ? 'Từ này trong tiếng Anh là gì?' : q.type === 'cloze' ? 'Chọn từ để hoàn thành câu' : 'Bạn biết từ này chứ?';
    const display = ordering ? (track === 'general' ? q.vi : 'Sắp xếp lại câu ví dụ của từ: ' + word.en) : q.prompt;
    const controls = typing ? '<label class="field-label" for="lesson-answer">Nhập từ tiếng Anh</label><input class="field lesson-input" id="lesson-answer" placeholder="Viết câu trả lời của bạn…" autocomplete="off" autocapitalize="off" spellcheck="false" required />' : ordering ? '<div class="sentence-answer" id="sentence-answer" aria-live="polite"><span>Chọn các từ bên dưới theo thứ tự</span></div><div class="sentence-tokens">' + tokens.map(token => `<button type="button" class="button secondary" data-token="${token.index}">${esc(token.text)}</button>`).join('') + '</div><button class="text-button" type="button" data-reset-sentence>Làm lại câu</button>' : `<div class="answer-choices">${options.map((choice, n) => `<button type="button" class="answer-choice" data-answer="${esc(choice.value)}"><span>${n + 1}</span>${esc(choice.label)}</button>`).join('')}</div>`;
    stage.innerHTML = `<div class="lesson-top"><a class="icon-button" href="#/learn" aria-label="Thoát bài học">${icon('close')}</a><div class="progress-track"><span style="width:${session.index / total * 100}%"></span></div><strong>${session.index + 1}<span> / ${total}</span></strong>${soundToggle()}</div><div class="lesson-meta">${tracks[track].short} · Chặng ${Math.floor(id / 4) + 1} · ${lessonNames[id % 4]}</div><div class="question-area"><span class="eyebrow">${label}</span><h1>${title}</h1><div class="question-word"><span class="question-avatar">${icon(typing ? 'thought' : 'book')}</span><div><strong>${esc(display)}</strong>${word?.ipa && q.type === 'meaning' ? `<small>${esc(word.ipa)}</small>` : ''}</div>${q.type === 'meaning' ? '<button class="icon-button" data-speak aria-label="Nghe phát âm">' + icon('sound') + '</button>' : ''}</div>${word?.image && q.type === 'meaning' ? `<img class="lesson-illustration" src="${esc(assetUrl(word.image))}" alt="" loading="lazy"/>` : ''}<form id="answer-question">${controls}<div class="lesson-feedback" aria-live="polite"></div><div class="lesson-actions"><span>${icon('gem')} Mỗi câu đúng +5 XP</span><button class="button primary" id="check-answer" type="submit" ${typing ? '' : 'disabled'}>Kiểm tra ${icon('check')}</button></div></form></div>`;
    stage.querySelector('[data-speak]')?.addEventListener('click', () => speak(word.en, app.toast, word.audio));
    stage.querySelectorAll('[data-answer]').forEach(button => button.onclick = () => {
      if (session.checked) return;
      session.selected = button.dataset.answer;
      stage.querySelectorAll('[data-answer]').forEach(item => item.classList.toggle('selected', item === button));
      stage.querySelector('#check-answer').disabled = false;
    });
    function showTokens() {
      stage.querySelector('#sentence-answer').textContent = session.tokens.map(token => token.text).join(' ') || 'Chọn các từ bên dưới theo thứ tự';
      stage.querySelectorAll('[data-token]').forEach(button => button.disabled = session.tokens.some(token => token.index === Number(button.dataset.token)));
      stage.querySelector('#check-answer').disabled = session.tokens.length !== tokens.length;
    }
    stage.querySelectorAll('[data-token]').forEach(button => button.onclick = () => {
      if (!session.checked) { session.tokens.push(tokens.find(token => token.index === Number(button.dataset.token))); showTokens(); }
    });
    stage.querySelector('[data-reset-sentence]')?.addEventListener('click', () => { if (!session.checked) { session.tokens = []; showTokens(); } });
    stage.querySelector('form').onsubmit = event => {
      event.preventDefault();
      if (session.checked) { session.index++; if (session.index >= total) result(); else { draw(); interfaceAudio.play('navigate'); } return; }
      const answer = typing ? stage.querySelector('input').value : ordering ? session.tokens.map(token => token.text).join(' ') : session.selected;
      const correct = gradeLessonAnswer(q, answer);
      interfaceAudio.stop();
      session.checked = true;
      if (correct) session.correct++; else session.mistakes.push(q);
      if (word) recordAnswer(word.id, correct);
      else {
        state.exerciseReview ||= {};
        const previous = state.exerciseReview[q.id];
        state.exerciseReview[q.id] = { prompt: q.prompt, en: q.en, vi: q.vi, lessonId: id, track, remaining: correct ? Math.max(0, (previous?.remaining || 0) - 1) : 2 };
        save();
      }
      stage.querySelectorAll('[data-answer], [data-token], [data-reset-sentence], input').forEach(item => item.disabled = true);
      const feedback = stage.querySelector('.lesson-feedback');
      feedback.className = `lesson-feedback visible ${correct ? 'correct' : 'incorrect'}`;
      feedback.innerHTML = `${icon(correct ? 'check' : 'book')}<div><strong>${correct ? 'Chính xác! Làm tốt lắm.' : 'Mình cùng ghi nhớ lại nhé.'}</strong><p>${esc(word && ['typing','meaning'].includes(q.type) ? word.en + ' — ' + word.vi : q.en)}</p>${q.vi ? `<p>${esc(q.vi)}</p>` : ''}</div>`;
      stage.querySelectorAll('[data-answer]').forEach(button => { button.classList.toggle('answer-is-right', gradeLessonAnswer(q, button.dataset.answer)); button.classList.toggle('answer-is-wrong', button.dataset.answer === session.selected && !correct); });
      showAnswerFeedback(stage.querySelector('.question-area'), correct);
      stage.querySelector('#check-answer').innerHTML = `Tiếp tục ${icon('arrow')}`;
      stage.querySelector('#check-answer').focus();
    };
    if (typing) stage.querySelector('input').focus();
  }
  function result() {
    const xp = finishLesson(track, id, session.correct, total);
    app.syncStats();
    stage.innerHTML = `<div class="result-page">${mascot()}<span class="eyebrow">THÊM MỘT BƯỚC TIẾN!</span><h1>Bạn vừa làm được rồi!</h1><p>Một bài học nhỏ, một phiên bản giỏi hơn.</p><div class="result-stats"><div><span>${icon('bolt')} KINH NGHIỆM</span><strong>+${xp} XP</strong></div><div><span>${icon('target')} CHÍNH XÁC</span><strong>${Math.round(session.correct / total * 100)}%</strong></div><div><span>${icon('seedling')} ĐÃ LUYỆN</span><strong>${total} câu</strong></div></div>${session.mistakes.length ? `<section class="panel"><h3>Mình cùng ghi nhớ lại</h3><div class="result-words">${session.mistakes.map(q => `<span>${esc(q.en || q.word.en)} <small>${esc(q.vi || q.word.vi)}</small></span>`).join('')}</div><p>Từ và mẫu câu cần luyện đã được lưu trong Ôn tập.</p></section>` : `<div class="success-note">${icon('sparkles')} Tuyệt vời! Bạn trả lời đúng tất cả các câu.</div>`}<div class="result-actions"><a class="button secondary" href="#/review">Ôn tập</a><a class="button primary" href="#/learn">Về hành trình ${icon('arrow')}</a></div></div>`;
    celebrateCompletion(stage.querySelector('.result-page'));
    app.toast(`Đã lưu bài học · +${xp} XP`);
  }
  if (!total) stage.innerHTML = '<p>Bài học chưa có nội dung.</p>'; else draw();
  return () => { active = false; interfaceAudio.stop(); window.speechSynthesis?.cancel(); };
}
