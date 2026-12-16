import { state, save } from './store.js';
import { StorageManager } from '../managers/StorageManager.js';
import { icon } from './ui.js';
import { createInterfaceAudio } from './interfaceAudio.js';

export const soundEnabled = () => state.sound !== false && new StorageManager().getSettings().sfxEnabled !== false;
export const interfaceAudio = createInterfaceAudio({ enabled: soundEnabled });

export function soundToggle() {
  const on = soundEnabled();
  return `<button class="icon-button lesson-sound-toggle" type="button" data-sound-toggle aria-pressed="${on}" aria-label="${on ? 'Tắt' : 'Bật'} hiệu ứng âm thanh" title="${on ? 'Tắt' : 'Bật'} hiệu ứng âm thanh">${icon(on ? 'sound' : 'muted')}</button>`;
}
export function setSoundEnabled(on) {
  state.sound = Boolean(on); save();
  const storage = new StorageManager();
  storage.updateSettings({ sfxEnabled: Boolean(on), ...(!on ? { musicEnabled: false } : {}) });
  interfaceAudio.stop();
  const runtime = window.__SPACE_VOCAB__;
  if (runtime) { runtime.storage.state = runtime.storage.load(); runtime.audio.setSfxEnabled(on); runtime.audio.setMusicEnabled(false); }
  document.querySelectorAll('[data-sound-toggle]').forEach(button => {
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', `${on ? 'Tắt' : 'Bật'} hiệu ứng âm thanh`);
    button.title = button.getAttribute('aria-label'); button.innerHTML = icon(on ? 'sound' : 'muted');
  });
  const checkbox = document.getElementById('profile-sound');
  if (checkbox) checkbox.checked = on;
  if (on) { interfaceAudio.unlock(); interfaceAudio.play('select'); }
}

export function installInteractionFeedback(root) {
  const active = () => !document.body.classList.contains('orbit-game');
  const unlock = event => { if (event.isTrusted && active()) interfaceAudio.unlock(); };
  root.addEventListener('pointerdown', unlock, { capture:true, passive:true });
  root.addEventListener('keydown', unlock, true);
  root.addEventListener('click', event => {
    if (!event.isTrusted || !active()) return;
    interfaceAudio.unlock();
    const target = event.target.closest('button, a, [role="option"], input[type="checkbox"], input[type="radio"]');
    if (!target || target.matches(':disabled, [aria-disabled="true"]')) return;
    if (target.matches('[data-sound-toggle]')) { setSoundEnabled(!soundEnabled()); return; }
    if (target.matches('#check-answer, #practice-submit, #profile-sound, [data-play], [data-slow], [data-preview-speak], [data-microphone], [data-pronounce], [data-listen], [data-speak]')) return;
    interfaceAudio.play(target.matches('[data-flip]') ? 'flip' : target.matches('.lesson-token, [data-token]') ? 'place' : target.matches('[data-answer], [data-choice], [role="option"], input') ? 'select' : 'tap');
  }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) interfaceAudio.stop(); });
  window.addEventListener('pagehide', () => interfaceAudio.stop());
}

const vectors = [[-52,-45],[-20,-65],[25,-60],[55,-35],[60,12],[25,40],[-24,35],[-55,5]];
function particles(className) {
  const element = document.createElement('span'); element.className = className; element.setAttribute('aria-hidden','true');
  element.innerHTML = vectors.map(([x,y], i) => `<i style="--dx:${x}px;--dy:${y}px;--spin:${i % 2 ? 120 : -100}deg;--delay:${i * 15}ms"></i>`).join('');
  element.addEventListener('animationend', event => { if (event.target === element.lastElementChild) element.remove(); });
  return element;
}
export function showAnswerFeedback(container, correct, xp = 5) {
  interfaceAudio.play(correct ? 'correct' : 'incorrect');
  container.classList.remove('answer-feedback-correct','answer-feedback-incorrect');
  container.classList.add(correct ? 'answer-feedback-correct' : 'answer-feedback-incorrect');
  const panel = container.querySelector('.lesson-feedback');
  if (!panel) return;
  const mark = panel.querySelector(':scope > .icon');
  if (mark) mark.outerHTML = icon(correct ? 'check' : 'close');
  else panel.insertAdjacentHTML('afterbegin', icon(correct ? 'check' : 'close'));
  if (correct) {
    const reward = document.createElement('span'); reward.className = 'orbit-xp-pop'; reward.setAttribute('aria-hidden','true'); reward.textContent = `+${xp} XP`;
    panel.append(reward, particles('orbit-answer-particles'));
  }
}
export function celebrateCompletion(container) {
  interfaceAudio.play('complete');
  container.classList.add('orbit-completion');
  container.append(particles('orbit-completion-particles'));
}
