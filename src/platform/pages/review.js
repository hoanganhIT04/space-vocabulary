import { state, recordAnswer, save, today } from '../store.js';
import { words, tracks, lessonWords, wordsForTrack } from '../data.js';
import { heading, icon, escapeHtml as esc, speak } from '../ui.js';
import { StorageManager } from '../../managers/StorageManager.js';
import { celebrateCompletion } from '../feedback.js';

function pools() {
  const legacy = new StorageManager();
  const all = wordsForTrack(state.track);
  const mistakes = all.filter(w => state.answers[w.id]?.lastCorrect === false || state.answers[w.id]?.reviewRemaining > 0 || legacy.getMissedWordsMap()[w.id]);
  const saved = all.filter(w => state.saved.includes(w.id));
  const due = all.filter(w => state.answers[w.id]?.date < today());
  return { all, mistakes, saved, due };
}
export function renderReview() {
  const p = pools();
  const sentences = Object.values(state.exerciseReview || {}).filter(item => item.track === state.track && item.remaining > 0);
  return `${heading('NHẮC LẠI ĐỂ NHỚ LÂU', 'Khu vườn trí nhớ', 'Chăm chút những từ đã học, để kiến thức luôn xanh.')}<section class="review-hero"><div><span class="eyebrow">${tracks[state.track].short.toUpperCase()}</span><h2>Cho kiến thức thêm<br>một chút nắng</h2><p>Ôn nhanh bằng thẻ từ. Chỉ vài phút thôi!</p><button class="button primary" data-start-review>Ôn nhanh ngay ${icon('arrow')}</button></div><div class="review-plant">${icon('seedling')}<span>+1 bước tiến</span></div></section><div class="summary-grid"><button data-pool="mistakes"><span>${icon('bandage')}</span><strong>${p.mistakes.length}</strong><small>Từ cần luyện lại</small></button><button data-pool="due"><span>${icon('sun')}</span><strong>${p.due.length}</strong><small>Từ đến lượt ôn</small></button><button data-pool="saved"><span>${icon('save')}</span><strong>${p.saved.length}</strong><small>Từ đã lưu</small></button></div><div class="section-line"><h2>Bộ từ của bạn</h2><span class="subtle">${tracks[state.track].short}</span></div><div class="filter-chips"><button class="chip active" data-pool="mistakes">Cần luyện lại</button><button class="chip" data-pool="due">Đến lượt ôn</button><button class="chip" data-pool="saved">Đã lưu</button><button class="chip" data-pool="all">Tất cả</button></div><section class="review-sentences">${sentences.length ? `<h3>Mẫu câu cần luyện lại</h3>${sentences.map(item => `<div class="word-row"><div><strong>${esc(item.en)}</strong><small>${esc(item.vi)}</small></div><a class="button secondary" href="#/lesson/${item.lessonId}">Luyện lại</a></div>`).join('')}` : ''}</section><div id="review-list"></div><div id="review-session"></div>`;
}
export function bindReview(root, app) {
  let selected = 'mistakes', listPage = 0;
  function list(pool) {
    selected = pool;
    const data = pools()[pool];
    root.querySelectorAll('.chip').forEach(c => c.classList.toggle('active', c.dataset.pool === pool));
    root.querySelector('#review-list').innerHTML = data.length ? `<div class="word-list">${data.slice(listPage * 40, listPage * 40 + 40).map(w => `<div class="word-row"><span class="word-initial">${esc(w.en[0].toUpperCase())}</span><div><strong>${esc(w.en)}</strong><small>${esc(w.vi)}</small></div><span class="word-topic">${esc(w.topic)}</span><button class="icon-button" data-speak="${w.id}" aria-label="Nghe ${esc(w.en)}">${icon('sound')}</button></div>`).join('')}</div>` : `<div class="empty-state"><span>${icon(pool === 'saved' ? 'save' : 'leaf')}</span><h3>${pool === 'saved' ? 'Bộ sưu tập đang chờ bạn' : 'Mọi thứ đang rất ổn!'}</h3><p>${pool === 'saved' ? 'Lưu từ yêu thích trong trang Tra từ để ôn ở đây.' : 'Chưa có từ trong nhóm này. Học một bài mới hoặc ôn nhanh để khởi động nhé.'}</p><a class="button secondary" href="#/${pool === 'saved' ? 'dictionary' : 'learn'}">${pool === 'saved' ? 'Khám phá từ vựng' : 'Học bài mới'} ${icon('arrow')}</a></div>`;
    if (data.length > 40) {
      root.querySelector('#review-list').insertAdjacentHTML('beforeend', `<div class="pagination"><button class="button secondary" data-review-prev ${listPage ? '' : 'disabled'}>Trước</button><span>${listPage + 1} / ${Math.ceil(data.length / 40)}</span><button class="button secondary" data-review-next ${(listPage + 1) * 40 >= data.length ? 'disabled' : ''}>Sau</button></div>`);
      root.querySelector('[data-review-prev]').onclick = () => { listPage--; list(selected); };
      root.querySelector('[data-review-next]').onclick = () => { listPage++; list(selected); };
    }
    root.querySelectorAll('[data-speak]').forEach(b => b.onclick = () => speak(words.find(w => w.id === b.dataset.speak).en, app.toast));
  }
  root.querySelectorAll('[data-pool]').forEach(b => b.onclick = () => { listPage = 0; list(b.dataset.pool); });
  root.querySelector('[data-start-review]').onclick = () => {
    const p = pools(), pool = p[selected].length ? p[selected] : [...new Map([...p.mistakes, ...p.due, ...p.saved].map(w => [w.id, w])).values()];
    const deck = (pool.length ? pool : lessonWords(state.track)).slice(0, 10);
    const host = root.querySelector('#review-session');
    const previous = document.activeElement;
    let index = 0, known = 0, revealed = false;
    const close = () => { host.replaceChildren(); list(selected); previous?.focus(); };
    function draw() {
      const word = deck[index]; revealed = false;
      host.innerHTML = `<div class="modal-backdrop"><section class="orbit-modal flashcard-modal" role="dialog" aria-modal="true" aria-labelledby="flash-title"><button class="icon-button modal-close" data-close aria-label="Đóng ôn tập">${icon('close')}</button><span class="eyebrow">ÔN NHANH · ${index + 1} / ${deck.length}</span><h2 id="flash-title">${esc(word.en)}</h2><button class="icon-button" data-pronounce aria-label="Nghe phát âm">${icon('sound')}</button><div id="flash-answer"><p>Bạn nhớ nghĩa của từ này không?</p><button class="button primary" data-flip>Xem nghĩa ${icon('book')}</button></div><p class="form-note">Tự đánh giá để chọn từ cần ôn thêm.</p></section></div>`;
      host.querySelector('[data-close]').onclick = close;
      host.querySelector('[data-pronounce]').onclick = () => speak(word.en, app.toast);
      host.querySelector('[data-flip]').onclick = () => {
        if (revealed) return; revealed = true;
        host.querySelector('#flash-answer').innerHTML = `<h3>${esc(word.vi)}</h3><p class="flash-example">“${esc(word.example)}”</p><div class="result-actions"><button class="button secondary" data-rate="no">Cần ôn thêm</button><button class="button primary" data-rate="yes">Đã nhớ ${icon('check')}</button></div>`;
        host.querySelectorAll('[data-rate]').forEach(b => b.onclick = () => {
          const correct = b.dataset.rate === 'yes';
          known += Number(correct); recordAnswer(word.id, correct);
          if (word.track === 'general') new StorageManager().recordWordAttempt(word.id, correct);
          index++;
          if (index < deck.length) draw(); else {
            state.xp += known * 5; state.activity[today()] = (state.activity[today()] || 0) + deck.length; save();
            host.innerHTML = `<div class="modal-backdrop"><section class="orbit-modal flashcard-modal" role="dialog" aria-modal="true" aria-labelledby="review-done"><span class="completion-icon">${icon('seedling')}</span><h2 id="review-done">Trí nhớ vừa được tưới mát!</h2><p>Bạn đã ôn ${deck.length} từ · Tự đánh giá nhớ ${known} từ</p><div class="success-note">+${known * 5} XP · Hẹn bạn ở lần ôn tiếp theo.</div><button class="button primary full" data-done>Hoàn thành ${icon('check')}</button></section></div>`;
            celebrateCompletion(host.querySelector('.orbit-modal'));
            host.querySelector('[data-done]').onclick = app.refresh;
            host.querySelector('[data-done]').focus();
          }
        });
        host.querySelector('[data-rate]').focus();
      };
      host.querySelector('[data-close]').focus();
    }
    host.onkeydown = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') {
        const controls = [...host.querySelectorAll('button')], first = controls[0], last = controls.at(-1);
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    draw();
  };
  list(selected);
}
