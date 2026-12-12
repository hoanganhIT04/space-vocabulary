import { state, completed } from '../store.js';
import { tracks, lessonNames } from '../data.js';
import { icon, mascot, heading } from '../ui.js';

export function renderLearn() {
  const track = tracks[state.track];
  const done = completed();
  return `${heading('MỖI NGÀY MỘT BƯỚC TIẾN', 'Hành trình của bạn', 'Một chút mỗi ngày, một phiên bản tự tin hơn.')}<section class="journey-banner ${track.color}"><div><span class="banner-label">${track.symbol} ${track.level}</span><h2>${track.units[Math.min(2, Math.floor(done.length / 4))]}</h2><p>Những điều lớn lao bắt đầu từ một bài học nhỏ.</p><button class="button white" data-continue>Học tiếp ${icon('arrow')}</button></div>${mascot('banner-mascot')}<span class="banner-orbit orbit-one"></span><span class="banner-orbit orbit-two"></span></section><div class="section-line"><h2>Lộ trình học tập</h2><button class="text-button" data-goal>${icon('flag')} Đổi mục tiêu</button></div><div class="learning-path">${track.units.map((unit, u) => `<section class="path-unit"><div class="unit-title"><span>CHẶNG ${String(u + 1).padStart(2, '0')}</span><h3>${unit}</h3><p>${track.topics[u]} · 4 bài học ngắn</p></div><div class="path-nodes">${lessonNames.map((name, n) => {
    const id = u * 4 + n;
    const isDone = done.includes(id);
    const locked = id > 0 && !done.includes(id - 1);
    const current = !isDone && !locked;
    return `<div class="path-stop stop-${n} ${current ? 'current' : ''}">${current ? '<span class="start-bubble">BẮT ĐẦU NÀO!</span>' : ''}<button class="lesson-node ${isDone ? 'done' : ''} ${locked ? 'locked' : ''}" data-lesson="${id}" ${locked ? 'disabled' : ''} aria-label="${name}${locked ? ' — Chưa mở khóa' : ''}">${icon(isDone ? 'check' : locked ? 'lock' : n === 3 ? 'flag' : 'star')}</button><span class="node-caption">${name}</span></div>`;
  }).join('')}<div class="path-decoration">${u === 0 ? '🌼' : u === 1 ? '🌵' : '🪐'}</div></div></section>`).join('')}</div><div class="gentle-note">${icon('gem')} Chậm một chút cũng được. Cứ tiếp tục nhé!</div>`;
}
export function bindLearn(root, app) {
  root.querySelector('[data-continue]').onclick = () => {
    const next = Array.from({ length: 12 }, (_, i) => i).find(i => !completed().includes(i));
    app.go(`lesson/${next ?? 0}`);
  };
  root.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => app.go(`lesson/${b.dataset.lesson}`));
}
