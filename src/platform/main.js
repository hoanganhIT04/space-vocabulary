import './platform.css';
import './pages.css';
import { state, save, streak, today } from './store.js';
import { tracks } from './data.js';
import { icon, mascot, escapeHtml } from './ui.js';
import { renderLearn, bindLearn } from './pages/learn.js';
import { renderLesson, bindLesson } from './pages/lesson.js';
import { renderReview, bindReview } from './pages/review.js';
import { renderDictionary, bindDictionary } from './pages/dictionary.js';
import { renderGames, bindGames } from './pages/games.js';
import { renderProfile, bindProfile } from './pages/profile.js';

const root = document.getElementById('platform');
const pages = { learn: { render: renderLearn, bind: bindLearn }, lesson: { render: renderLesson, bind: bindLesson }, review: { render: renderReview, bind: bindReview }, dictionary: { render: renderDictionary, bind: bindDictionary }, games: { render: renderGames, bind: bindGames }, profile: { render: renderProfile, bind: bindProfile } };
const nav = [['learn', 'path', 'Lộ trình học'], ['review', 'review', 'Ôn tập'], ['dictionary', 'book', 'Tra từ vựng'], ['games', 'game', 'Mini game'], ['profile', 'user', 'Hồ sơ của bạn']];
export const app = {
  go(route) { if (location.hash === `#/${route}`) render(); else location.hash = `/${route}`; },
  toast(message) {
    document.getElementById('orbit-toast')?.remove();
    const box = document.createElement('div'); box.id = 'orbit-toast'; box.role = 'status'; box.textContent = message;
    root.append(box); setTimeout(() => box.remove(), 4000);
  },
  refresh: () => render(),
  syncStats() {
    root.querySelector('[title="Chuỗi ngày học"] strong').textContent = streak();
    root.querySelector('[title="Điểm kinh nghiệm"] strong').textContent = state.xp;
  },
};
function rail() {
  const activity = state.activity[today()] || 0;
  const percent = Math.min(100, Math.round(activity / state.goal * 100));
  return `<aside class="right-rail"><section class="rail-card buddy-card"><div class="buddy-scene">${mascot()}<span class="speech-bubble">You got this!</span></div><h3>Chào ${escapeHtml(state.name)}!</h3><p>Orbit luôn ở đây, cùng bạn<br>giỏi hơn mỗi ngày.</p></section><section class="rail-card"><div class="card-title"><h3>Mục tiêu hôm nay</h3><span>🎯</span></div><p>Thêm một chút, tiến xa một chút.</p><div class="daily-label"><strong>${Math.min(activity, state.goal)} / ${state.goal} câu</strong><span>${percent}%</span></div><div class="progress-track"><span style="width:${percent}%"></span></div><a class="text-button" href="#/review">Luyện tập ngay ${icon('arrow')}</a></section><section class="rail-card tip-card"><span class="tip-icon">💡</span><h3>Mẹo nhỏ, hiệu quả lớn</h3><p>Đặt một câu với từ vừa học. Não bộ sẽ nhớ tốt hơn khi từ có câu chuyện riêng!</p></section><div class="rail-footer">Được tạo cho những bước tiến nhỏ.<br><span>Lingo Orbit © 2026 · Bản trải nghiệm</span></div></aside>`;
}
function render() {
  const route = (location.hash.slice(2) || 'learn').split('/');
  const name = pages[route[0]] ? route[0] : 'learn';
  const track = tracks[state.track];
  root.innerHTML = `<a class="skip-link" href="#page-content">Đến nội dung chính</a><aside class="sidebar"><a href="#/learn" class="brand"><span class="brand-symbol">o<span>✦</span></span>lingo<span class="brand-orbit">orbit</span></a><div class="brand-caption">HỌC VUI. TIẾN XA.</div><nav aria-label="Điều hướng chính">${nav.map(([id, glyph, title]) => `<a href="#/${id}" class="nav-item ${name === id || (name === 'lesson' && id === 'learn') ? 'active' : ''}" ${name === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${title}</span>${id === 'games' ? '<span class="new-dot"></span>' : ''}</a>`).join('')}</nav><div class="sidebar-bottom"><div class="mini-mascot">${mascot()}</div><h3>Nhỏ mà có võ!</h3><p>10 phút hôm nay.<br>Tự tin hơn ngày mai.</p><button class="button soft" data-goal>Chọn mục tiêu ${icon('arrow')}</button></div><button class="account" data-profile><span class="avatar">${escapeHtml(state.name[0]?.toUpperCase() || 'O')}</span><span><strong>${escapeHtml(state.name)}</strong><small>Nhà du hành ngôn ngữ</small></span>${icon('chevron')}</button></aside><div class="workspace"><header class="topbar"><button class="track-switch" data-goal><span>${track.symbol}</span><span>${track.short}</span><span class="down-caret">⌄</span></button><div class="top-stats"><span title="Chuỗi ngày học">${icon('fire')}<strong>${streak()}</strong><span class="stat-unit"> ngày</span></span><span title="Điểm kinh nghiệm">${icon('gem')}<strong>${state.xp}</strong><span class="stat-unit"> XP</span></span><a href="#/profile" class="avatar small" aria-label="Mở hồ sơ">${escapeHtml(state.name[0]?.toUpperCase() || 'O')}</a></div></header><div class="content-grid ${name === 'lesson' ? 'focus-layout' : ''}"><main id="page-content" tabindex="-1">${pages[name].render(route.slice(1), app)}</main>${name === 'lesson' ? '' : rail()}</div></div><div id="modal-host"></div>`;
  root.querySelectorAll('[data-goal]').forEach(b => b.onclick = showGoal);
  root.querySelector('[data-profile]').onclick = () => app.go('profile');
  root.querySelector('.skip-link').onclick = e => { e.preventDefault(); root.querySelector('main').focus(); };
  pages[name].bind?.(root.querySelector('main'), app, route.slice(1));
  root.querySelector('.workspace').scrollTop = 0;
}
function showGoal() {
  const host = document.getElementById('modal-host');
  host.innerHTML = `<div class="modal-backdrop"><section class="orbit-modal" role="dialog" aria-modal="true" aria-labelledby="goal-title"><button class="icon-button modal-close" data-close aria-label="Đóng">${icon('close')}</button><span class="eyebrow">HÀNH TRÌNH CỦA RIÊNG BẠN</span><h2 id="goal-title">Bạn muốn chinh phục điều gì?</h2><p>Chọn hướng học. Bạn có thể đổi bất cứ lúc nào.</p><form id="goal-form"><div class="goal-options">${Object.entries(tracks).map(([id, t]) => `<label class="goal-option"><input type="radio" name="track" value="${id}" ${state.track === id ? 'checked' : ''}/><span class="goal-emoji">${t.symbol}</span><span><strong>${t.name}</strong><small>${t.target}</small></span></label>`).join('')}</div><label class="field-label" for="daily-goal">Mục tiêu luyện tập mỗi ngày</label><select id="daily-goal" class="field"><option value="5" ${state.goal === 5 ? 'selected' : ''}>Nhẹ nhàng · 5 câu</option><option value="10" ${state.goal === 10 ? 'selected' : ''}>Đều đặn · 10 câu</option><option value="20" ${state.goal === 20 ? 'selected' : ''}>Bứt phá · 20 câu</option></select><p class="form-note">Nội dung TOEIC / IELTS hiện là bài luyện từ vựng mẫu, chưa phải đề thi hoặc đánh giá điểm thi.</p><button class="button primary full" type="submit">Bắt đầu hành trình ${icon('arrow')}</button></form></section></div>`;
  const previous = document.activeElement;
  const close = () => { host.replaceChildren(); previous?.focus(); };
  host.querySelector('[data-close]').onclick = close;
  host.querySelector('.modal-backdrop').onclick = e => { if (e.target.classList.contains('modal-backdrop')) close(); };
  host.querySelector('.orbit-modal').onkeydown = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const nodes = [...host.querySelectorAll('button, input:checked, select')];
      const first = nodes[0], last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  host.querySelector('[data-close]').focus();
  host.querySelector('form').onsubmit = e => {
    e.preventDefault(); state.track = new FormData(e.target).get('track'); state.goal = Number(host.querySelector('select').value); state.onboarded = true; save(); app.go('learn'); render(); app.toast(`Sẵn sàng cùng ${tracks[state.track].short}!`);
  };
}
window.addEventListener('hashchange', render);
window.addEventListener('orbit:storage-error', () => app.toast('Bộ nhớ trình duyệt không khả dụng. Tiến độ chỉ giữ trong phiên này.'));
render();
