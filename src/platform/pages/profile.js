import { state, save, completed, streak } from '../store.js';
import { tracks, lessonCount } from '../data.js';
import { heading, icon, escapeHtml as esc } from '../ui.js';
import { StorageManager } from '../../managers/StorageManager.js';

export function renderProfile() {
  const learned = Object.keys(state.answers).filter(id => state.answers[id].correct > 0).length;
  const lessons = Object.values(state.progress).reduce((sum, ids) => sum + ids.length, 0);
  const badges = [
    { icon: 'seedling', name: 'Bước đầu tiên', desc: 'Hoàn thành 1 bài học', unlocked: lessons >= 1 },
    { icon: 'fire', name: 'Giữ lửa', desc: 'Học 3 ngày liên tiếp', unlocked: streak() >= 3 },
    { icon: 'book', name: 'Nhà sưu tầm', desc: 'Lưu 10 từ yêu thích', unlocked: state.saved.length >= 10 },
    { icon: 'rocket', name: 'Vươn xa hơn', desc: 'Tích lũy 100 XP', unlocked: state.xp >= 100 },
  ];
  const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; return { label: ['CN','T2','T3','T4','T5','T6','T7'][d.getDay()], day: d.getDate(), count: state.activity[key] || 0, today: i === 6 }; });
  const storage = new StorageManager();
  return `${heading('MỖI NỖ LỰC ĐỀU ĐƯỢC GHI NHẬN', 'Câu chuyện của bạn', 'Nhìn lại những bước nhỏ đã đưa bạn đến đây.')}<section class="profile-hero"><div class="profile-avatar">${esc(state.name[0]?.toUpperCase() || 'O')}<span>${icon('star')}</span></div><div><span class="eyebrow">NHÀ DU HÀNH NGÔN NGỮ</span><h2>${esc(state.name)}</h2><p>${icon(tracks[state.track].icon)} Đang học ${tracks[state.track].short}</p></div><button class="button white" data-edit-profile>Chỉnh sửa</button></section><form id="profile-form" class="panel profile-edit hidden"><label class="field-label" for="display-name">Tên hiển thị</label><input class="field" id="display-name" maxlength="30" value="${esc(state.name)}" required/><div class="result-actions"><button type="button" class="button secondary" data-cancel-edit>Hủy</button><button class="button primary" type="submit">Lưu tên ${icon('check')}</button></div></form><div class="profile-stats"><div><span>${icon('fire')}</span><strong>${streak()}</strong><small>Ngày liên tiếp</small></div><div><span>${icon('bolt')}</span><strong>${state.xp}</strong><small>Tổng XP</small></div><div><span>${icon('leaf')}</span><strong>${learned}</strong><small>Từ đã luyện đúng</small></div><div><span>${icon('flag')}</span><strong>${lessons}</strong><small>Bài hoàn thành</small></div></div><section class="panel activity-panel"><div class="card-title"><h3>Nhịp học của bạn</h3><span class="subtle">7 ngày gần đây</span></div><p>Không cần hoàn hảo. Chỉ cần đều đặn.</p><div class="week-grid">${week.map(d => `<div class="week-day ${d.today ? 'today' : ''}"><span>${d.label}</span><div class="day-circle ${d.count ? 'studied' : ''}">${d.count ? icon('check') : d.day}</div><small>${d.count ? `${d.count} câu` : '—'}</small></div>`).join('')}</div></section><div class="section-line"><h2>Những hành trình đang đi</h2><button class="text-button" data-goal>Đổi mục tiêu ${icon('arrow')}</button></div><div class="track-progress-list">${Object.entries(tracks).map(([id, t]) => `<div class="track-progress-card"><span class="track-progress-icon ${t.color}">${icon(t.icon)}</span><div><strong>${t.name}</strong><small>${t.target}${id === state.track ? ' · Đang học' : ''}</small><div class="progress-track"><span style="width:${completed(id).length / lessonCount(id) * 100}%"></span></div></div><span>${completed(id).length}/${lessonCount(id)} bài</span></div>`).join('')}</div><div class="section-line"><h2>Bộ sưu tập thành tích</h2><span class="subtle">${badges.filter(b => b.unlocked).length}/${badges.length} đã đạt</span></div><div class="achievement-grid">${badges.map(b => `<div class="achievement ${b.unlocked ? 'unlocked' : ''}"><span>${icon(b.icon)}</span><h3>${b.name}</h3><p>${b.desc}</p><small>${b.unlocked ? '✓ Đã đạt' : 'Đang chờ bạn'}</small></div>`).join('')}</div><section class="panel preferences"><h3>Góc cài đặt</h3><div class="preference-row"><div><strong>Âm thanh trò chơi</strong><p>Hiệu ứng và nhạc nền khi chơi mini game</p></div><label class="orbit-switch"><input type="checkbox" id="profile-sound" aria-label="Âm thanh trò chơi" ${storage.getSettings().sfxEnabled ? 'checked' : ''}/><span></span></label></div><div class="preference-row"><div><strong>Mục tiêu mỗi ngày</strong><p>${state.goal} câu luyện tập · Có thể thay đổi bất cứ lúc nào</p></div><button class="text-button" data-goal>Thay đổi</button></div><div class="local-save-note">${icon('save')}<p>Tiến độ đang được lưu trên trình duyệt này. Bạn có thể đổi hướng học bất cứ lúc nào; mỗi hướng giữ tiến độ riêng.</p></div></section>`;
}
export function bindProfile(root, app) {
  const form = root.querySelector('#profile-form');
  root.querySelector('[data-edit-profile]').onclick = () => { form.classList.toggle('hidden'); if (!form.classList.contains('hidden')) root.querySelector('#display-name').focus(); };
  root.querySelector('[data-cancel-edit]').onclick = () => form.classList.add('hidden');
  form.onsubmit = e => { e.preventDefault(); const name = root.querySelector('#display-name').value.trim(); if (!name) { root.querySelector('#display-name').setCustomValidity('Nhập tên để Orbit gọi bạn nhé.'); root.querySelector('#display-name').reportValidity(); return; } state.name = name; save(); app.refresh(); app.toast('Đã cập nhật tên của bạn.'); };
  root.querySelector('#display-name').oninput = e => e.target.setCustomValidity('');
  root.querySelector('#profile-sound').onchange = e => {
    const on = e.target.checked, storage = new StorageManager();
    storage.updateSettings({ sfxEnabled: on, musicEnabled: on }); state.sound = on; save();
    const runtime = window.__SPACE_VOCAB__;
    if (runtime) { runtime.storage.state = runtime.storage.load(); runtime.audio.setSfxEnabled(on); runtime.audio.setMusicEnabled(false); }
    app.toast(on ? 'Đã bật âm thanh trò chơi.' : 'Đã tắt âm thanh trò chơi.');
  };
}
