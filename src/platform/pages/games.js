import { enhanceSelects, refreshSelects, closeSelects } from '../select.js';
import { MINI_GAME_ROOMS } from '../../minigames/roomCatalog.js';
import { StorageManager } from '../../managers/StorageManager.js';
import { words, tracks, wordsForTrack } from '../data.js';
import { state, save, recordAnswer, today } from '../store.js';
import { heading, icon, escapeHtml as esc } from '../ui.js';

const supportsTrack = id => ['asteroids', 'scramble', 'listening'].includes(id);
const rooms = [{ id: 'asteroids', name: 'Bắn thiên thạch', description: 'Lái phi thuyền, gõ đúng từ và bảo vệ dải ngân hà!', icon: 'rocket', roundSummary: 'Endless · Luyện tập · Boss Rush', skill: 'TỪ VỰNG & PHẢN XẠ', tone: 'peach' }, ...MINI_GAME_ROOMS.map(r => ({ ...r, skill: ({ scramble: 'CHÍNH TẢ & GHI NHỚ', pairs: 'LIÊN KẾT & NHẬN BIẾT', explorer: 'KHÁM PHÁ & TỪ VỰNG', listening: 'LẮNG NGHE & THẤU HIỂU' })[r.id], tone: 'lavender' }))];
let runtime, loading, closeGame;

export function renderGames() {
  const storage = new StorageManager();
  return `${heading('CHƠI MỘT CHÚT, GIỎI THÊM NHIỀU', 'Trạm mini game', 'Đổi không khí. Thử phản xạ. Và học thêm điều mới.')}<section class="games-hero"><div><span class="banner-label">LEARN THROUGH PLAY</span><h2>Học mà chơi.<br>Nhớ thật lâu.</h2><p>Mỗi lượt chơi là một cơ hội để tiến bộ.</p><button type="button" class="game-track" data-goal>${icon(tracks[state.track].icon)} Bộ từ ${tracks[state.track].short} ${icon('down')}</button></div><div class="game-controller-art">${icon('game')}<span class="art-spark spark-a">${icon('star')}</span><span class="art-spark spark-b">${icon('star')}</span><span class="art-letter">A</span><span class="art-letter second-letter">B</span></div></section><div class="section-line"><h2>Chọn thử thách của bạn</h2><span class="subtle">${rooms.length} trò chơi</span></div><div class="game-cards">${rooms.map(r => { const record = storage.getMiniGameRecord(r.id); const best = r.id === 'asteroids' ? Math.max(...Object.values(storage.state.highScores)) : record?.bestScore || 0; return `<article class="game-card"><div class="game-cover ${r.tone}"><span class="game-skill">${r.skill}</span><span class="game-art">${icon(r.icon)}</span><span class="cover-dot one"></span><span class="cover-dot two"></span><span class="cover-star">${icon('star')}</span></div><div class="game-card-body"><div class="game-card-title"><h3>${esc(r.name)}</h3><span class="tag">${supportsTrack(r.id) && state.track !== 'general' ? tracks[state.track].short : 'Tổng quát'}</span></div><p>${esc(r.description)}</p><small>${r.id === 'scramble' ? '8 từ mỗi lượt · Ghép chữ hoặc gõ đáp án' : esc(r.roundSummary)}</small><div class="game-card-bottom"><span>${icon('trophy')} ${best ? `Kỷ lục: ${best.toLocaleString()}` : 'Lập kỷ lục đầu tiên!'}</span><button class="button primary" data-play="${r.id}">Chơi ngay ${icon('arrow')}</button></div></div></article>`; }).join('')}</div><section class="game-note"><span>${icon('sparkles')}</span><div><h3>Chơi theo cách của bạn</h3><p>Bắn thiên thạch, Xếp chữ và Nghe sử dụng bộ từ của hướng học đang chọn. Nối cặp và Đi tìm đồ vật luyện bộ từ nền tảng qua hình ảnh.</p></div></section>`;
}
export function bindGames(root, app) {
  root.querySelectorAll('[data-play]').forEach(b => b.onclick = async () => {
    if (loading) return;
    b.disabled = true; b.textContent = 'Đang mở game…';
    try { await launch(b.dataset.play, app); } catch (error) { console.error('Unable to launch game', error); closeGame?.(); app.toast('Chưa mở được game. Anh thử tải lại trang nhé.'); }
    finally { b.disabled = false; b.innerHTML = `Chơi ngay ${icon('arrow')}`; }
  });
}
async function launch(id, app) {
  loading = true;
  const legacy = document.getElementById('app'), platform = document.getElementById('platform');
  try {
    legacy.classList.remove('hidden');
    if (!runtime) {
      const { initApp } = await import('../../main.js');
      initApp(); runtime = window.__SPACE_VOCAB__;
      if (!runtime.game.scene.isBooted) await new Promise(resolve => runtime.game.events.once('ready', resolve));
      const original = runtime.storage.recordWordAttempt.bind(runtime.storage);
      runtime.storage.recordWordAttempt = (wordId, correct) => { original(wordId, correct); recordAnswer(wordId, correct); };
      const reward = (correct, total) => { state.xp += correct * 5; state.activity[today()] = (state.activity[today()] || 0) + total; save(); };
      runtime.miniGames.events.on('minigame:result', r => reward(r.correctCount, r.correctCount + r.incorrectCount));
      for (const event of ['minigame:room', 'minigame:start', 'minigame:result']) {
        runtime.miniGames.events.on(event, ({ room }) => { if (room.renderMode === 'dom') runtime.game.loop.sleep(); });
      }
      runtime.miniGames.events.on('game:over', r => reward(r.correctAnswers || 0, (r.correctAnswers || 0) + (r.incorrectAnswers || 0)));
      runtime.miniGames.events.on('minigame:home', () => closeGame?.());
      const menu = runtime.ui.returnToMainMenu.bind(runtime.ui);
      runtime.ui.returnToMainMenu = () => { menu(); closeGame?.(); };
      const showScreen = runtime.ui.showScreen.bind(runtime.ui);
      runtime.ui.showScreen = name => {
        if (name === 'menu' && closeGame) { closeGame(); return; }
        showScreen(name); enhanceSelects(legacy); refreshSelects(legacy);
      };
    }
    runtime.storage.state = runtime.storage.load();
    runtime.audio.setSfxEnabled(runtime.storage.getSettings().sfxEnabled);
    runtime.audio.setMusicEnabled(id === 'asteroids' && runtime.storage.getSettings().musicEnabled);
    const bank = supportsTrack(id) ? state.track : 'general';
    runtime.vocab.allWords = wordsForTrack(bank).filter(word => /^[A-Za-z][A-Za-z'-]{1,23}$/.test(word.en));
    runtime.vocab.learningTrack = bank;
    runtime.vocab.wordById = new Map(words.map(w => [w.id, w]));
    runtime.vocab.recentWordIds = [];
    runtime.vocab.getTopics = () => [...new Set(runtime.vocab.allWords.map(w => w.topic))];
    runtime.ui._populateStaticDropdowns();
    enhanceSelects(legacy); refreshSelects(legacy);
    document.body.classList.add('orbit-game');
    document.body.classList.add('orbit-minigame');
    document.body.classList.toggle('orbit-asteroids', id === 'asteroids');
    document.body.classList.toggle('orbit-explorer', id === 'explorer');
    platform.classList.add('hidden');
    runtime.game.loop.wake();
    const exit = document.createElement('button'); exit.className = 'orbit-game-exit'; exit.innerHTML = '← Trạm mini game';
    closeGame = () => {
      closeSelects();
      runtime.miniGames.leave();
      runtime.game.scene.getScenes(true).forEach(s => runtime.game.scene.stop(s.sys.settings.key));
      runtime.audio.stopMusic?.();
      runtime.audio.setMusicEnabled(false);
      runtime.game.loop.sleep();
      legacy.classList.add('hidden'); platform.classList.remove('hidden'); document.body.classList.remove('orbit-game', 'orbit-minigame', 'orbit-explorer', 'orbit-asteroids'); exit.remove(); closeGame = null;
      app.refresh();
    };
    exit.onclick = () => closeGame?.(); document.body.append(exit);
    runtime.ui.showScreen('mini-game');
    if (id === 'asteroids') { runtime.miniGames.leave(); runtime.game.scene.start('MenuScene'); runtime.ui.showScreen('modes'); }
    else {
      runtime.miniGames.openRoom(id);
      runtime.miniGameUi.roomMeta.textContent = `${runtime.miniGameUi.roomMeta.textContent.replace('A1–A2', bank === 'general' ? 'A1–A2' : 'B1')} · Bộ từ ${tracks[bank].short}`;
    }
    runtime.game.scale.refresh();
  } catch (error) {
    closeGame?.();
    runtime?.audio.setMusicEnabled(false);
    runtime?.game.loop.sleep();
    legacy.classList.add('hidden'); platform.classList.remove('hidden'); document.body.classList.remove('orbit-game', 'orbit-minigame', 'orbit-explorer', 'orbit-asteroids');
    throw error;
  } finally { loading = false; }
}
window.addEventListener('hashchange', () => closeGame?.());

