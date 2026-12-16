import { refreshSelects } from '../select.js';
import { words, tracks } from '../data.js';
import { state, toggleSaved, save } from '../store.js';
import { heading, icon, escapeHtml as esc, speak } from '../ui.js';
import { loadPack, normalizeSearch } from '../content.js';

export function renderDictionary() {
  return `${heading('MỞ MỘT TỪ, MỞ MỘT THẾ GIỚI', 'Góc từ vựng', 'Tra nghĩa, xem ví dụ và lưu từ vào bộ ôn tập.')}<div class="dictionary-search">${icon('search')}<input id="word-search" type="search" placeholder="Tìm từ tiếng Anh hoặc nghĩa tiếng Việt…" aria-label="Tìm từ vựng" autocomplete="off"/><span>EN ↔ VI</span></div><div class="dictionary-tools"><label><span>Hướng học</span><select class="field" id="dict-track"><option value="all">Tất cả hướng học</option>${Object.entries(tracks).map(([id, t]) => `<option value="${id}">${t.short}</option>`).join('')}</select></label><label><span>Chủ đề</span><select class="field" id="dict-topic"><option value="all">Tất cả chủ đề</option></select></label><label><span>Trình độ</span><select class="field" id="dict-level"><option value="all">Tất cả trình độ</option>${['A1','A2','B1','B2','C1','C2'].map(x => `<option>${x}</option>`).join('')}</select></label></div><div class="dictionary-summary"><span id="dict-count" role="status">Đang mở kho từ đầy đủ…</span><label class="saved-toggle"><input type="checkbox" id="dict-saved"/> Chỉ từ đã lưu</label></div><div id="dictionary-results"></div><div id="dictionary-pagination"></div><p id="dictionary-status" role="status"></p><div class="gentle-note">${icon('book')} <a href="#/sources">Nguồn từ điển, câu ví dụ và giấy phép</a></div>`;
}
export function bindDictionary(root, app) {
  let page = 0, active = true, timer, generation = 0;
  const track = root.querySelector('#dict-track'), topic = root.querySelector('#dict-topic'), level = root.querySelector('#dict-level'), search = root.querySelector('#word-search'), onlySaved = root.querySelector('#dict-saved');
  let entries = words.map(word => ({ ...word, search: normalizeSearch(word.en + ' ' + word.vi) }));
  function topics() {
    const names = [...new Set(entries.filter(word => track.value === 'all' || word.track === track.value || word.tracks?.includes(track.value)).map(word => word.topic))].sort();
    topic.innerHTML = '<option value="all">Tất cả chủ đề</option>' + names.map(name => `<option>${esc(name)}</option>`).join('');
  }
  async function details(word) {
    if (!word.shard) return word;
    const shard = await loadPack(`dictionary/${word.shard}.json`);
    return shard.find(item => item.id === word.id) || word;
  }
  function draw() {
    if (!active) return;
    const query = normalizeSearch(search.value.trim()), currentGeneration = ++generation;
    const filtered = entries.filter(word => (track.value === 'all' || word.track === track.value || word.tracks?.includes(track.value)) && (topic.value === 'all' || word.topic === topic.value) && (level.value === 'all' || word.difficulty === level.value) && (!onlySaved.checked || state.saved.includes(word.id)) && (!query || word.search.includes(query)));
    if (query) filtered.sort((a, b) => Number(normalizeSearch(b.en) === query) - Number(normalizeSearch(a.en) === query) || Number(normalizeSearch(b.en).startsWith(query)) - Number(normalizeSearch(a.en).startsWith(query)));
    const maxPage = Math.max(0, Math.ceil(filtered.length / 8) - 1); page = Math.min(page, maxPage);
    const current = filtered.slice(page * 8, page * 8 + 8);
    root.querySelector('#dict-count').textContent = `${filtered.length.toLocaleString('vi-VN')} từ tìm thấy${query ? ` cho “${search.value.trim()}”` : ''}`;
    root.querySelector('#dictionary-results').innerHTML = current.length ? `<div class="dictionary-cards">${current.map(word => `<article class="dictionary-card"><div class="word-card-top"><span class="tag">${esc(word.difficulty || 'Tra cứu')}</span><button class="icon-button bookmark ${state.saved.includes(word.id) ? 'is-saved' : ''}" data-bookmark="${esc(word.id)}" aria-label="${state.saved.includes(word.id) ? 'Bỏ lưu' : 'Lưu'} ${esc(word.en)}" aria-pressed="${state.saved.includes(word.id)}">${icon('save')}</button></div><div class="word-card-title"><h2>${esc(word.en)}</h2><button class="pronounce" data-speak="${esc(word.id)}" aria-label="Nghe ${esc(word.en)}">${icon('sound')}</button></div><p class="word-meaning">${esc(word.vi)}</p><button class="text-button" data-details="${esc(word.id)}">Xem nghĩa, phiên âm & ví dụ ${icon('down')}</button><div data-definition="${esc(word.id)}"></div></article>`).join('')}</div>` : '<div class="empty-state"><h3>Chưa tìm thấy từ phù hợp</h3><p>Thử một từ khác hoặc mở rộng bộ lọc nhé.</p></div>';
    root.querySelector('#dictionary-pagination').innerHTML = maxPage ? `<div class="pagination"><button class="button secondary" data-prev ${page === 0 ? 'disabled' : ''}>← Trước</button><span>Trang ${page + 1} / ${maxPage + 1}</span><button class="button secondary" data-next ${page === maxPage ? 'disabled' : ''}>Sau →</button></div>` : '';
    root.querySelectorAll('[data-bookmark]').forEach(button => button.onclick = async () => {
      button.disabled = true;
      try {
        const word = await details(current.find(item => item.id === button.dataset.bookmark));
        if (!active || generation !== currentGeneration) return;
        state.savedWords ||= {}; state.savedWords[word.id] = word;
        if (!words.some(item => item.id === word.id)) words.push(word);
        toggleSaved(word.id); save(); draw(); app.toast(state.saved.includes(word.id) ? `Đã lưu “${word.en}”` : `Đã bỏ lưu “${word.en}”`);
      } catch { if (active) { button.disabled = false; app.toast('Chưa mở được mục từ. Anh thử lại nhé.'); } }
    });
    root.querySelectorAll('[data-speak]').forEach(button => button.onclick = () => speak(current.find(word => word.id === button.dataset.speak).en, app.toast));
    root.querySelectorAll('[data-details]').forEach(button => button.onclick = async () => {
      button.disabled = true;
      try {
        const word = await details(current.find(item => item.id === button.dataset.details));
        if (!active || generation !== currentGeneration) return;
        const host = [...root.querySelectorAll('[data-definition]')].find(item => item.dataset.definition === word.id);
        host.innerHTML = `<p class="phonetic">${esc(word.ipa || '')}</p>${(word.senses || [{ vi: word.vi, example: word.example }]).map(sense => `<p>${esc(sense.pos || '')} ${esc(sense.vi)}</p>${sense.example ? `<p class="word-example">${esc(sense.example)}</p>` : ''}`).join('')}${(word.corpusExamples || []).map(pair => `<div class="word-example"><p>${esc(pair.en)}</p><p>${esc(pair.vi)}</p><a href="${esc(pair.sourceUrl)}" target="_blank" rel="noopener noreferrer">Tatoeba · ${esc(pair.authors.join(', '))}</a></div>`).join('')}${word.wordnet?.length ? `<details><summary>Nghĩa tiếng Anh & từ liên quan</summary>${word.wordnet.map(sense => `<p>${esc(sense.definition.join('; '))}</p><p>${esc(sense.synonyms.join(', '))}</p>`).join('')}<a href="https://en-word.net/" target="_blank" rel="noopener noreferrer">Open English WordNet</a></details>` : ''}<a class="text-button" href="${esc(word.sourceUrl || 'https://github.com/thuongtin/word-atlas')}" target="_blank" rel="noopener noreferrer">Xem nguồn ${icon('link')}</a>`;
        button.remove();
      } catch { if (active) { button.disabled = false; app.toast('Chưa tải được nghĩa chi tiết.'); } }
    });
    root.querySelector('[data-prev]')?.addEventListener('click', () => { page--; draw(); search.focus(); });
    root.querySelector('[data-next]')?.addEventListener('click', () => { page++; draw(); search.focus(); });
    refreshSelects(root);
  }
  track.onchange = () => { topics(); page = 0; draw(); };
  [topic, level, onlySaved].forEach(element => element.onchange = () => { page = 0; draw(); });
  search.oninput = () => { clearTimeout(timer); timer = setTimeout(() => { page = 0; draw(); }, 160); };
  topics(); draw();
  loadPack('dictionary-index.json').then(data => {
    if (!active) return;
    entries = data.map(word => ({ ...word, search: normalizeSearch(word.en + ' ' + word.vi) }));
    topics(); draw(); root.querySelector('#dictionary-status').textContent = '';
  }).catch(() => { if (active) root.querySelector('#dictionary-status').textContent = 'Chưa tải được kho tra cứu đầy đủ. Bạn vẫn có thể tìm trong bộ từ đã mở.'; });
  return () => { active = false; clearTimeout(timer); };
}
