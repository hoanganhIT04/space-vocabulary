import './platform.css';
import './pages.css';
import './select.css';
import './refresh.css';
import './lesson.css';
import './content.css';
import './practice.css';
import './feedback.css';
import '../minigames/styles/rooms.css';
import '../minigames/styles/pairs.css';
import '../minigames/styles/scramble.css';
import '../minigames/styles/listening.css';
import '../minigames/styles/explorer.css';
import '../asteroids/asteroids.css';
import { state, save, streak } from './store.js';
import { tracks, words, loadLearningLibrary } from './data.js';
import { icon, escapeHtml, stopSpeaking } from './ui.js';
import { enhanceSelects, closeSelects } from './select.js';
import { installInteractionFeedback, interfaceAudio } from './feedback.js';
import { renderLearn, bindLearn } from './pages/learn.js';
import { renderLesson as renderInteractiveLesson, bindLesson as bindInteractiveLesson } from './pages/interactiveLesson.js';
import { renderLesson as renderSentenceLesson, bindLesson as bindSentenceLesson } from './pages/lesson.js';
import { renderReview, bindReview } from './pages/review.js';
import { renderDictionary, bindDictionary } from './pages/dictionary.js';
import { renderGames, bindGames } from './pages/games.js';
import { renderProfile, bindProfile } from './pages/profile.js';
import { renderPractice, bindPractice } from './pages/practice.js';
import { renderResources, bindResources } from './pages/resources.js';
import { renderSources, bindSources } from './pages/sources.js';

// Preserve the new interactive cards, listening and speaking flow. Beginner
// grammar and ordering nodes use the authored Vietnamese sentence exercises.
const sentenceNode = args => state.track === 'general' && [1, 2].includes(Number(args[0]) % 4);
const renderLesson = args => (sentenceNode(args) ? renderSentenceLesson : renderInteractiveLesson)(args);
const bindLesson = (root, app, args) => (sentenceNode(args) ? bindSentenceLesson : bindInteractiveLesson)(root, app, args);

const root = document.getElementById('platform');
installInteractionFeedback(root);
let previousRoute;
let disposePage = () => {};
const pages = { learn: { render: renderLearn, bind: bindLearn }, lesson: { render: renderLesson, bind: bindLesson }, review: { render: renderReview, bind: bindReview }, dictionary: { render: renderDictionary, bind: bindDictionary }, games: { render: renderGames, bind: bindGames }, profile: { render: renderProfile, bind: bindProfile }, practice: { render: renderPractice, bind: bindPractice }, resources: { render: renderResources, bind: bindResources }, sources: { render: renderSources, bind: bindSources } };
const nav = [['learn', 'path', 'Lộ trình học'], ['review', 'review', 'Ôn tập'], ['dictionary', 'book', 'Tra từ vựng'], ['practice', 'target', 'Luyện đề'], ['games', 'game', 'Mini game']];
export const app = {
  go(route) { if (location.hash === `#/${route}`) render(); else location.hash = `/${route}`; },
  toast(message) {
    document.getElementById('orbit-toast')?.remove();
    const box = document.createElement('div'); box.id = 'orbit-toast'; box.role = 'status'; box.textContent = message;
    root.append(box); setTimeout(() => box.remove(), 4000);
  },
  refresh: () => render(),
  syncStats() {
    root.querySelectorAll('[data-streak]').forEach(el => el.textContent = streak());
    root.querySelectorAll('[data-xp]').forEach(el => el.textContent = state.xp);
  },
};
function render() {
  interfaceAudio.stop();
  interfaceAudio.setCaptureActive(false);
  stopSpeaking();
  disposePage();
  disposePage = () => {};
  closeSelects();
  const route = (location.hash.slice(2) || 'learn').split('/');
  const name = pages[route[0]] ? route[0] : 'learn';
  const track = tracks[state.track];
  root.innerHTML = `
    <a class="skip-link" href="#page-content">Đến nội dung chính</a>
    <aside class="sidebar">
      <a href="#/learn" class="brand"><span class="brand-symbol">o<span>${icon('star')}</span></span>lingo<span class="brand-orbit">orbit</span></a>
      <div class="brand-caption">HỌC VUI. TIẾN XA.</div>
      <nav aria-label="Điều hướng chính">${nav.map(([id, glyph, title]) => `<a href="#/${id}" class="nav-item ${name === id || (name === 'lesson' && id === 'learn') ? 'active' : ''}" ${name === id ? 'aria-current="page"' : ''}>${icon(glyph)}<span>${title}</span>${id === 'games' ? '<span class="new-dot"></span>' : ''}</a>`).join('')}<a href="#/profile" class="nav-item mobile-profile ${name === 'profile' ? 'active' : ''}" ${name === 'profile' ? 'aria-current="page"' : ''}>${icon('user')}<span>Hồ sơ</span></a></nav>
      <div class="sidebar-bottom"><span class="sidebar-orbit">${icon('rocket')}</span><h3>Hành trình của riêng bạn</h3><p>Chọn đích đến. Tiến từng bước.</p><button class="sidebar-course" data-goal>${icon(track.icon)}<span>${track.short}</span>${icon('down')}</button></div>
      <button class="account" data-profile><span class="avatar">${escapeHtml(state.name[0]?.toUpperCase() || 'O')}</span><span><strong>${escapeHtml(state.name)}</strong><small>Nhà du hành ngôn ngữ</small></span>${icon('chevron')}</button>
    </aside>
    <div class="workspace"><div class="content-grid single-layout page-${name} ${name === 'lesson' ? 'focus-layout' : ''}"><main id="page-content" tabindex="-1">${pages[name].render(route.slice(1), app)}</main></div></div>
    <div id="modal-host"></div>`;
  root.querySelectorAll('[data-goal]').forEach(b => b.onclick = showGoal);
  root.querySelector('[data-profile]').onclick = () => app.go('profile');
  root.querySelector('.skip-link').onclick = e => { e.preventDefault(); root.querySelector('main').focus(); };
  disposePage = pages[name].bind?.(root.querySelector('main'), app, route.slice(1)) || (() => {});
  enhanceSelects(root);
  root.querySelector('.workspace').scrollTop = 0;
  root.querySelector('main').classList.add('orbit-page-enter');
  const currentRoute = route.join('/');
  if (previousRoute && previousRoute !== currentRoute) interfaceAudio.play('navigate');
  previousRoute = currentRoute;
}
function showGoal() {
  const host = document.getElementById('modal-host');
  host.innerHTML = `<div class="modal-backdrop"><section class="orbit-modal" role="dialog" aria-modal="true" aria-labelledby="goal-title"><button class="icon-button modal-close" data-close aria-label="Đóng">${icon('close')}</button><span class="eyebrow">HÀNH TRÌNH CỦA RIÊNG BẠN</span><h2 id="goal-title">Bạn muốn chinh phục điều gì?</h2><p>Chọn hướng học. Bạn có thể đổi bất cứ lúc nào.</p><form id="goal-form"><div class="goal-options">${Object.entries(tracks).map(([id, t]) => `<label class="goal-option"><input type="radio" name="track" value="${id}" ${state.track === id ? 'checked' : ''}/><span class="goal-icon">${icon(t.icon)}</span><span><strong>${t.name}</strong><small>${t.target}</small></span></label>`).join('')}</div><label class="field-label" for="daily-goal">Mục tiêu luyện tập mỗi ngày</label><select id="daily-goal" class="field"><option value="5" ${state.goal === 5 ? 'selected' : ''}>Nhẹ nhàng · 5 câu</option><option value="10" ${state.goal === 10 ? 'selected' : ''}>Đều đặn · 10 câu</option><option value="20" ${state.goal === 20 ? 'selected' : ''}>Bứt phá · 20 câu</option></select><p class="form-note">Lộ trình từ vựng và phòng luyện đề được lưu tiến độ riêng. Bạn có thể đổi hướng học bất cứ lúc nào.</p><button class="button primary full" type="submit">Bắt đầu hành trình ${icon('arrow')}</button></form></section></div>`;
  const previous = document.activeElement;
  const close = () => { closeSelects(); host.replaceChildren(); previous?.focus(); };
  host.querySelector('[data-close]').onclick = close;
  host.querySelector('.modal-backdrop').onclick = e => { if (e.target.classList.contains('modal-backdrop')) close(); };
  host.querySelector('.orbit-modal').onkeydown = e => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') {
      const nodes = [...host.querySelectorAll('button:not(:disabled), input:checked')];
      const first = nodes[0], last = nodes.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  enhanceSelects(host);
  host.querySelector('[data-close]').focus();
  host.querySelector('form').onsubmit = e => {
    e.preventDefault(); state.track = new FormData(e.target).get('track'); state.goal = Number(host.querySelector('select').value); state.onboarded = true; save(); app.go('learn'); render(); app.toast(`Sẵn sàng cùng ${tracks[state.track].short}!`);
  };
}
window.addEventListener('hashchange', render);
window.addEventListener('orbit:storage-error', () => app.toast('Bộ nhớ trình duyệt không khả dụng. Tiến độ chỉ giữ trong phiên này.'));
render();
for (const word of Object.values(state.savedWords || {})) if (word?.id && word.en && word.vi && !words.some(item => item.id === word.id)) words.push(word);
loadLearningLibrary().then(() => {
  // Do not interrupt an active lesson, test, draft or search when a background pack arrives.
  const route = location.hash.slice(2).split('/')[0];
  if (!route || ['learn', 'games', 'profile', 'review'].includes(route)) render();
});
