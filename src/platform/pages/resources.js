import { loadPack, assetUrl, normalizeSearch } from '../content.js';
import { heading, icon, escapeHtml as esc } from '../ui.js';

const names = { voa: 'VOA · 52 bài giao tiếp', esol: 'ESOL · Ngữ pháp & bài đọc', wikibooks: 'Wikibooks · Nền tảng' };
export function renderResources() {
  return `${heading('HỌC CHO CUỘC SỐNG', 'Thư viện bài học', 'Hội thoại, ngữ pháp và bài đọc theo lộ trình cơ bản.')}<div id="resources-host" role="status">Đang mở giáo trình…</div>`;
}
export function bindResources(root, app) {
  const host = root.querySelector('#resources-host');
  let active = true, resources = [], page = 0, source = 'voa', query = '';
  function list() {
    const filtered = resources.filter(item => (source === 'all' || item.sourceId === source) && (!query || normalizeSearch(item.title).includes(normalizeSearch(query))));
    const max = Math.max(0, Math.ceil(filtered.length / 12) - 1); page = Math.min(page, max);
    host.innerHTML = `<div class="filter-chips">${Object.entries({ ...names, all: 'Tất cả giáo trình' }).map(([id, title]) => `<button class="chip ${source === id ? 'active' : ''}" data-source="${id}">${title}</button>`).join('')}</div><label class="field-label" for="resource-query">Tìm bài học</label><input class="field" id="resource-query" type="search" value="${esc(query)}" placeholder="Chào hỏi, gia đình, thì hiện tại…"/><p>${filtered.length} bài học · Nội dung nguồn bằng tiếng Anh</p><div class="resource-grid">${filtered.slice(page * 12, page * 12 + 12).map(item => `<button class="resource-card" data-resource="${esc(item.id)}"><span class="tag">${esc(names[item.sourceId] || item.sourceId)}</span><h3>${esc(item.title)}</h3><span class="text-button">Mở bài học ${icon('arrow')}</span></button>`).join('')}</div>${max ? `<div class="pagination"><button class="button secondary" data-prev ${page ? '' : 'disabled'}>← Trước</button><span>${page + 1} / ${max + 1}</span><button class="button secondary" data-next ${page < max ? '' : 'disabled'}>Sau →</button></div>` : ''}<p class="form-note">Đọc bài gốc rồi luyện các mẫu câu tiếng Việt trong <a href="#/learn">Lộ trình học</a>.</p>`;
    host.querySelectorAll('[data-source]').forEach(button => button.onclick = () => { source = button.dataset.source; page = 0; list(); });
    host.querySelector('#resource-query').onchange = event => { query = event.target.value; page = 0; list(); };
    host.querySelectorAll('[data-resource]').forEach(button => button.onclick = () => show(resources.find(item => item.id === button.dataset.resource)));
    host.querySelector('[data-prev]')?.addEventListener('click', () => { page--; list(); });
    host.querySelector('[data-next]')?.addEventListener('click', () => { page++; list(); });
  }
  function show(resource) {
    host.innerHTML = `<button class="text-button" data-back>← Về danh sách bài học</button><article class="panel lesson-resource"><span class="tag">${esc(names[resource.sourceId])}</span><h1>${esc(resource.title)}</h1>${resource.video ? `<video class="course-video" controls preload="metadata" src="${esc(assetUrl(resource.video))}"><track kind="captions"/></video>` : ''}<div class="resource-media">${(resource.media || []).map(media => media.url.endsWith('.mp3') ? `<audio controls preload="none" src="${esc(assetUrl(media.url))}"></audio>` : media.url.endsWith('.pdf') ? `<a class="button secondary" href="${esc(assetUrl(media.url))}" target="_blank" rel="noopener noreferrer">${icon('book')} Tài liệu PDF</a>` : '').join('')}</div><div class="practice-passage">${esc(resource.text)}</div><a class="button secondary" href="${esc(resource.sourceUrl)}" target="_blank" rel="noopener noreferrer">Xem bài gốc ${icon('link')}</a></article>`;
    host.querySelector('[data-back]').onclick = () => { host.querySelectorAll('audio,video').forEach(media => media.pause()); list(); };
    host.scrollIntoView({ block: 'start' });
  }
  loadPack('resources.json').then(items => { if (active) { resources = items; list(); } }).catch(() => { if (active) { host.innerHTML = '<p>Chưa mở được giáo trình. Anh thử tải lại trang nhé.</p><button class="button secondary" data-retry>Thử lại</button>'; host.querySelector('[data-retry]').onclick = app.refresh; } });
  return () => { active = false; host.querySelectorAll('audio,video').forEach(media => media.pause()); };
}

export function renderSources() {
  return `${heading('NHỮNG NGƯỜI CÙNG XÂY DỰNG', 'Nguồn học liệu', 'Ghi nhận tác giả, nguồn dữ liệu và giấy phép của nội dung đang sử dụng.')}<div id="sources-host" role="status">Đang mở thông tin nguồn…</div>`;
}
export function bindSources(root) {
  let active = true;
  loadPack('attributions.json').then(sources => {
    if (!active) return;
    root.querySelector('#sources-host').innerHTML = sources.map(source => `<section class="panel source-panel"><h2><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.repo || source.id)} ${icon('link')}</a></h2><p>${esc(source.license)}</p>${(source.notices || []).map(notice => `<details><summary>${esc(notice.file)}</summary><pre class="license-text">${esc(notice.text)}</pre></details>`).join('')}</section>`).join('');
  }).catch(() => { if (active) root.querySelector('#sources-host').textContent = 'Thông tin nguồn nằm trong tài liệu dự án docs/english-learning-resources.md.'; });
  return () => { active = false; };
}
