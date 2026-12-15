import { icon } from '../platform/ui.js';

export function mountGameScreen(id, game, markup) {
  const screen = document.getElementById(id);
  screen.classList.add('minigame-screen');
  screen.dataset.game = game;
  screen.innerHTML = markup;
  return screen;
}

export function gameTop(title, glyph, count = '') {
  return `<header class="mg-session-top"><button class="mg-back" data-mini-home type="button" aria-label="Về trạm mini game">${icon('left')}</button><div class="mg-session-name"><span class="mg-brand-glyph">${icon(glyph)}</span><strong>${title}</strong></div><span class="mg-session-count" data-game-count>${count}</span></header><div class="mg-meter" role="progressbar" aria-label="Tiến độ lượt chơi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><span data-game-meter></span></div>`;
}

export function updateGameProgress(screen, current, total, label) {
  const value = Math.min(100, Math.round(current / Math.max(1, total) * 100));
  screen.querySelector('[data-game-meter]').style.width = `${value}%`;
  screen.querySelector('.mg-meter').setAttribute('aria-valuenow', value);
  screen.querySelector('[data-game-count]').textContent = label;
}

export function sharedRoomView() {
  return `<div class="mg-session-card mg-room-card">${gameTop('Trạm mini game', 'game')}<div class="mg-room-body"><span class="mg-room-art" id="room-art"></span><span class="mg-kicker">MỘT LƯỢT CHƠI, MỘT BƯỚC TIẾN</span><h1 id="room-title"></h1><p id="room-description"></p><div id="room-meta" class="mg-room-meta"></div><div class="mg-room-instructions"><h2>Cách chơi</h2><p id="room-instructions"></p></div><button id="btn-room-start" class="mg-button mg-primary" type="button">Bắt đầu chơi ${icon('arrow')}</button><p id="room-record" class="mg-record"></p></div></div>`;
}

export function sharedResultView() {
  return `<div class="mg-session-card mg-result-card">${gameTop('Kết quả lượt chơi', 'flag')}<div class="mg-result-body"><span class="mg-result-art">${icon('trophy')}</span><span class="mg-kicker">LÀM TỐT LẮM!</span><h1 id="mini-result-title"></h1><p>Thêm một lượt luyện tập, thêm một chút tự tin.</p><div class="mg-result-stats"><div><span>Điểm lượt chơi</span><strong id="mini-result-score">0</strong></div><div><span>Độ chính xác</span><strong id="mini-result-accuracy">0%</strong></div><div><span>Thời gian</span><strong id="mini-result-time">0s</strong></div></div><div class="mg-result-details"><span><strong id="mini-result-correct">0</strong> câu đúng</span><span><strong id="mini-result-incorrect">0</strong> lần cần thử lại</span><span>Kỷ lục <strong id="mini-result-best">0</strong></span></div><section class="mg-result-vocabulary"><h2>Từ vựng vừa luyện</h2><div id="mini-result-words"></div></section><div class="mg-result-actions"><button class="mg-button mg-secondary" data-mini-home type="button">Về trạm game</button><button id="btn-result-replay" class="mg-button mg-primary" type="button">${icon('undo')} Chơi lại</button></div><button id="btn-result-room" class="hidden" type="button">Về phòng</button></div></div>`;
}
