import { loadPack } from '../content.js';
import { heading, icon, escapeHtml as esc } from '../ui.js';

export function renderSources() {
  return `${heading('NHỮNG NGƯỜI CÙNG XÂY DỰNG', 'Nguồn học liệu', 'Ghi nhận tác giả, nguồn dữ liệu và giấy phép của nội dung đang sử dụng.')}<div id="sources-host" role="status">Đang mở thông tin nguồn…</div>`;
}
export function bindSources(root) {
  let active = true;
  loadPack('attributions.json').then(sources => {
    if (!active) return;
    root.querySelector('#sources-host').innerHTML = sources.map(source => `<section class="panel source-panel"><h2><a href="${esc(source.url)}" target="_blank" rel="noopener noreferrer">${esc(source.repo || source.id)} ${icon('link')}</a></h2><p>${esc(source.license)}</p>${(source.notices || []).map(notice => `<details><summary>${esc(notice.file)}</summary><pre class="license-text">${esc(notice.text)}</pre></details>`).join('')}</section>`).join('');
  }).catch(() => { if (active) root.querySelector('#sources-host').textContent = 'Thông tin nguồn sẽ xuất hiện khi bộ học liệu được kết nối. Trong mỗi câu luyện cũng có đường dẫn về nguồn gốc.'; });
  return () => { active = false; };
}
