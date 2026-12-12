import { state, completed } from '../store.js';
import { tracks, lessonNames } from '../data.js';
import { icon, mascot } from '../ui.js';
import { renderCalendar, bindCalendar, renderDailyGoal } from '../calendar.js';
import { connectLessonNodes } from '../lessonPath.js';

export function renderLearn() {
  const track = tracks[state.track], done = completed();
  const currentUnit = Math.min(2, Math.floor(done.length / 4));
  return `<div class="learning-overview">
    <section class="journey-banner ${track.color}">
      <div class="hero-copy"><div class="hero-topline"><span class="banner-label">${icon(track.icon)} ${track.level}</span><button class="hero-course" data-goal>${track.short} ${icon('down')}</button></div>
      <span class="hero-eyebrow">HÀNH TRÌNH CỦA BẠN</span><h1>${track.units[currentUnit]}</h1><p>Từng bước nhỏ. Một thế giới mới.</p>
      <button class="button white" data-continue>${done.length === 12 ? 'Ôn lại hành trình' : 'Tiếp tục học'} ${icon('arrow')}</button>
      <div class="hero-progress"><span>${icon('flag')} ${done.length}/12 bài hoàn thành</span><div class="progress-track"><span style="width:${done.length / 12 * 100}%"></span></div></div></div>
      ${mascot('banner-mascot')}<span class="banner-orbit orbit-one"></span><span class="banner-orbit orbit-two"></span>
    </section><div id="streak-calendar-host">${renderCalendar()}</div>
  </div>
  <div class="learning-body"><div class="learning-main"><div class="section-line"><div><span class="eyebrow">KHÁM PHÁ THEO CÁCH CỦA BẠN</span><h2>Lộ trình học tập</h2></div><span class="path-total">3 chặng · 12 bài học</span></div>
  <div class="learning-path">${track.units.map((unit, u) => {
    const unitDone = done.filter(id => Math.floor(id / 4) === u).length;
    return `<section class="path-unit ${u === currentUnit ? 'active-unit' : ''}"><div class="unit-title"><span>CHẶNG ${String(u + 1).padStart(2, '0')}</span><h3>${unit}</h3><p>${unitDone}/4 bài hoàn thành</p></div>
    <div class="path-nodes"><svg class="lesson-connector" aria-hidden="true" focusable="false"><path /></svg>${lessonNames.map((name, n) => {
      const id = u * 4 + n, isDone = done.includes(id), locked = id > 0 && !done.includes(id - 1), current = !isDone && !locked;
      return `<div class="path-stop stop-${n} ${current ? 'current' : ''}">${current ? '<span class="start-bubble">TIẾP TỤC NÀO!</span>' : ''}<button class="lesson-node ${isDone ? 'done' : ''} ${locked ? 'locked' : ''}" data-lesson="${id}" ${locked ? 'disabled' : ''} aria-label="Chặng ${u + 1}: ${name}${locked ? ' — Chưa mở khóa' : ''}">${icon(isDone ? 'check' : locked ? 'lock' : n === 3 ? 'flag' : ['star','book','bolt'][n])}</button><span class="node-caption">${name}</span></div>`;
    }).join('')}<span class="path-decoration">${icon(['seedling','leaf','rocket'][u])}</span></div></section>`;
  }).join('')}</div></div>
  <aside class="learning-side">${renderDailyGoal()}<section class="next-milestone"><span class="milestone-art">${icon('trophy')}</span><span class="eyebrow">CỘT MỐC TIẾP THEO</span><h3>${done.length === 12 ? 'Hành trình đã hoàn thành!' : `Hoàn thành chặng ${currentUnit + 1}`}</h3><p>${done.length === 12 ? 'Bạn có thể ôn lại hoặc khám phá một hướng học mới.' : `Còn ${4 - done.filter(id => Math.floor(id / 4) === currentUnit).length} bài học để chinh phục cột mốc này.`}</p><button class="text-button" data-goal>Khám phá mục tiêu ${icon('arrow')}</button></section><div class="rail-footer">Mỗi ngày, một bước tiến.<br><span>Lingo Orbit · Học vui, tiến xa.</span></div></aside></div>`;
}
export function bindLearn(root, app) {
  root.querySelector('[data-continue]').onclick = () => {
    const next = Array.from({ length: 12 }, (_, i) => i).find(i => !completed().includes(i));
    app.go(`lesson/${next ?? 0}`);
  };
  root.querySelectorAll('[data-lesson]').forEach(b => b.onclick = () => app.go(`lesson/${b.dataset.lesson}`));
  bindCalendar(root.querySelector('#streak-calendar-host'));
  return connectLessonNodes(root);
}
