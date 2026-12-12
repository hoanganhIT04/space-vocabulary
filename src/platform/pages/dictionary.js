import { refreshSelects } from '../select.js';
import { words, tracks } from '../data.js';
import { state, toggleSaved } from '../store.js';
import { heading, icon, escapeHtml as esc, speak } from '../ui.js';

export function renderDictionary() {
  return `${heading('MỞ MỘT TỪ, MỞ MỘT THẾ GIỚI', 'Góc từ vựng', 'Tìm điều bạn tò mò. Lưu điều bạn muốn nhớ.')}<div class="dictionary-search">${icon('search')}<input id="word-search" type="search" placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt…" aria-label="Tìm từ vựng" autocomplete="off"/><span>EN ↔ VI</span></div><div class="dictionary-tools"><label><span>Hướng học</span><select class="field" id="dict-track"><option value="all">Tất cả hướng học</option>${Object.entries(tracks).map(([id, t]) => `<option value="${id}" ${id === state.track ? 'selected' : ''}>${t.short}</option>`).join('')}</select></label><label><span>Chủ đề</span><select class="field" id="dict-topic"><option value="all">Tất cả chủ đề</option></select></label><label><span>Trình độ</span><select class="field" id="dict-level"><option value="all">Tất cả trình độ</option>${['A1','A2','B1','B2'].map(x => `<option>${x}</option>`).join('')}</select></label></div><div class="dictionary-summary"><span id="dict-count" role="status"></span><label class="saved-toggle"><input type="checkbox" id="dict-saved"/> Chỉ từ đã lưu</label></div><div id="dictionary-results"></div><div id="dictionary-pagination"></div><div class="gentle-note">${icon('book')} Kho từ mẫu · Tổng quát, TOEIC và IELTS</div>`;
}
export function bindDictionary(root, app) {
  let page = 0;
  const track = root.querySelector('#dict-track'), topic = root.querySelector('#dict-topic'), level = root.querySelector('#dict-level'), search = root.querySelector('#word-search'), onlySaved = root.querySelector('#dict-saved');
  const normalize = x => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
  function topics() {
    const names = [...new Set(words.filter(w => track.value === 'all' || w.track === track.value).map(w => w.topic))];
    topic.innerHTML = '<option value="all">Tất cả chủ đề</option>' + names.map(t => `<option>${esc(t)}</option>`).join('');
  }
  function draw() {
    const query = normalize(search.value.trim());
    const filtered = words.filter(w => (track.value === 'all' || w.track === track.value) && (topic.value === 'all' || w.topic === topic.value) && (level.value === 'all' || w.difficulty === level.value) && (!onlySaved.checked || state.saved.includes(w.id)) && (!query || normalize(`${w.en} ${w.vi} ${(w.viAlts || []).join(' ')}`).includes(query)));
    const maxPage = Math.max(0, Math.ceil(filtered.length / 8) - 1); page = Math.min(page, maxPage);
    root.querySelector('#dict-count').textContent = `${filtered.length} từ tìm thấy${query ? ` cho “${search.value.trim()}”` : ''}`;
    root.querySelector('#dictionary-results').innerHTML = filtered.length ? `<div class="dictionary-cards">${filtered.slice(page * 8, page * 8 + 8).map(w => `<article class="dictionary-card"><div class="word-card-top"><span class="tag ${w.track}">${tracks[w.track].short} · ${w.difficulty}</span><button class="icon-button bookmark ${state.saved.includes(w.id) ? 'is-saved' : ''}" data-bookmark="${w.id}" aria-label="${state.saved.includes(w.id) ? 'Bỏ lưu' : 'Lưu'} ${esc(w.en)}" aria-pressed="${state.saved.includes(w.id)}">${icon('save')}</button></div><div class="word-card-title"><h2>${esc(w.en)}</h2><button class="pronounce" data-speak="${w.id}" aria-label="Nghe ${esc(w.en)}">${icon('sound')}</button></div>${w.ipa ? `<span class="phonetic">${esc(w.ipa)}</span>` : '<span class="phonetic">Nghe phát âm với nút loa</span>'}<p class="word-meaning">${esc(w.vi)}</p><div class="word-example">${esc(w.example)}</div><span class="topic-label">${esc(w.topic)}</span></article>`).join('')}</div>` : `<div class="empty-state"><span>${icon('search')}</span><h3>Chưa tìm thấy từ phù hợp</h3><p>Thử một từ khác hoặc mở rộng bộ lọc nhé.</p><button class="button secondary" data-reset>Xóa bộ lọc</button></div>`;
    root.querySelector('#dictionary-pagination').innerHTML = maxPage ? `<div class="pagination"><button class="button secondary" data-prev ${page === 0 ? 'disabled' : ''}>← Trước</button><span>Trang ${page + 1} / ${maxPage + 1}</span><button class="button secondary" data-next ${page === maxPage ? 'disabled' : ''}>Sau →</button></div>` : '';
    root.querySelectorAll('[data-bookmark]').forEach(b => b.onclick = () => { const name = words.find(w => w.id === b.dataset.bookmark).en; toggleSaved(b.dataset.bookmark); draw(); app.toast(state.saved.includes(b.dataset.bookmark) ? `Đã lưu “${name}” vào bộ từ ôn tập` : `Đã bỏ lưu “${name}”`); });
    root.querySelectorAll('[data-speak]').forEach(b => b.onclick = () => speak(words.find(w => w.id === b.dataset.speak).en, app.toast));
    root.querySelector('[data-prev]')?.addEventListener('click', () => { page--; draw(); root.querySelector('#word-search').focus(); });
    root.querySelector('[data-next]')?.addEventListener('click', () => { page++; draw(); root.querySelector('#word-search').focus(); });
    root.querySelector('[data-reset]')?.addEventListener('click', () => { track.value = 'all'; level.value = 'all'; search.value = ''; onlySaved.checked = false; topics(); page = 0; draw(); });
    refreshSelects(root);
  }
  track.onchange = () => { topics(); page = 0; draw(); };
  [topic, level, onlySaved].forEach(el => el.onchange = () => { page = 0; draw(); });
  search.oninput = () => { page = 0; draw(); };
  topics(); draw();
}
