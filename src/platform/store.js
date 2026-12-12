const KEY = 'lingo_orbit_v1';
const defaults = () => ({ track: 'general', name: 'Nhà thám hiểm', goal: 10, saved: [], progress: {}, answers: {}, activity: {}, xp: 0, onboarded: false, sound: true });
export function readState() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    if (!raw || typeof raw !== 'object') return defaults();
    return { ...defaults(), ...raw, track: ['general', 'toeic', 'ielts'].includes(raw.track) ? raw.track : 'general', saved: Array.isArray(raw.saved) ? raw.saved : [] };
  } catch { return defaults(); }
}
export const state = readState();
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch { window.dispatchEvent(new CustomEvent('orbit:storage-error')); }
}
export function today() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function completed(track = state.track) { return state.progress[track] || []; }
export function toggleSaved(id) {
  state.saved = state.saved.includes(id) ? state.saved.filter(x => x !== id) : [...state.saved, id];
  save();
}
export function recordAnswer(id, correct) {
  const prev = state.answers[id] || { correct: 0, wrong: 0 };
  state.answers[id] = { correct: prev.correct + Number(correct), wrong: prev.wrong + Number(!correct), lastCorrect: correct, date: today() };
  save();
}
export function finishLesson(track, lesson, correct, total) {
  const first = !completed(track).includes(lesson);
  if (first) state.progress[track] = [...completed(track), lesson];
  const xp = correct * 5 + (first ? 10 : 0);
  state.xp += xp;
  state.activity[today()] = (state.activity[today()] || 0) + total;
  save();
  return xp;
}
export function streak() {
  let count = 0;
  const day = new Date();
  if (!state.activity[today()]) day.setDate(day.getDate() - 1);
  for (let i = 0; i < 3660; i++) {
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
    if (!state.activity[key]) break;
    count++; day.setDate(day.getDate() - 1);
  }
  return count;
}
