import { state, streak, today } from './store.js';
import { icon } from './ui.js';

export function calendarDays(activity, year, month, now = new Date()) {
  const current = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const offset = (new Date(year, month, 1).getDay() + 6) % 7;
  const length = new Date(year, month + 1, 0).getDate();
  return [...Array(offset).fill(null), ...Array.from({ length }, (_, i) => {
    const day = i + 1;
    const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const date = new Date(year, month, day).getTime();
    return { day, key, count: activity[key] || 0, done: activity[key] > 0, future: date > current, isToday: date === current };
  })];
}

export function renderCalendar(date = new Date()) {
  const year = date.getFullYear(), month = date.getMonth();
  const days = calendarDays(state.activity, year, month);
  const count = days.filter(day => day?.done).length;
  return `<section class="streak-calendar" aria-labelledby="calendar-title">
    <span class="calendar-ring ring-left"></span><span class="calendar-ring ring-right"></span>
    <div class="calendar-cover"><span class="streak-flame">${icon('fire')}</span><div><h2 id="calendar-title">Lịch giữ lửa</h2><p><strong data-streak>${streak()}</strong> ngày liên tiếp</p></div><span class="calendar-xp">${icon('bolt')} <strong data-xp>${state.xp}</strong> XP</span></div>
    <div class="calendar-month"><button class="calendar-arrow" data-month="-1" aria-label="Tháng trước">${icon('left')}</button><h3>Tháng ${month + 1}, ${year}</h3><button class="calendar-arrow" data-month="1" aria-label="Tháng sau">${icon('chevron')}</button></div>
    <div class="calendar-weekdays" aria-hidden="true">${['T2','T3','T4','T5','T6','T7','CN'].map(day => `<span>${day}</span>`).join('')}</div>
    <div class="calendar-dates">${days.map(day => day ? `<span class="calendar-date ${day.done ? 'checked-in' : ''} ${day.future ? 'future' : ''} ${day.isToday ? 'is-today' : ''}" role="img" aria-label="${day.day}/${month + 1}/${year}: ${day.done ? `Đã học ${day.count} câu` : day.future ? 'Chưa đến ngày' : 'Chưa điểm danh'}" ${day.isToday ? 'aria-current="date"' : ''}><span>${day.day}</span>${day.done ? icon('fire') : !day.future ? '<i class="attendance-dot"></i>' : ''}</span>` : '<span aria-hidden="true"></span>').join('')}</div>
    <div class="calendar-legend"><span><i class="legend-dot attended"></i>Đã học</span><span><i class="legend-dot"></i>Chưa học</span><strong>${count} ngày trong tháng</strong></div>
  </section>`;
}

export function bindCalendar(host) {
  let month = new Date();
  function bind() {
    host.querySelectorAll('[data-month]').forEach(button => button.onclick = () => {
      const direction = button.dataset.month;
      month = new Date(month.getFullYear(), month.getMonth() + Number(direction), 1);
      host.innerHTML = renderCalendar(month); bind();
      host.querySelector(`[data-month="${direction}"]`).focus();
    });
  }
  bind();
}

export function renderDailyGoal() {
  const activity = state.activity[today()] || 0;
  const percent = Math.min(100, Math.round(activity / state.goal * 100));
  return `<section class="rail-card daily-goal-card"><div class="card-title"><span class="daily-target">${icon('target')}</span><h3>Mục tiêu hôm nay</h3><strong>${percent}%</strong></div><div class="daily-label"><strong>${Math.min(activity, state.goal)}<span> / ${state.goal} câu luyện tập</span></strong></div><div class="progress-track"><span style="width:${percent}%"></span></div><a class="text-button" href="#/review">${percent === 100 ? 'Tiếp tục giữ phong độ' : 'Luyện thêm một chút'} ${icon('arrow')}</a></section>`;
}
