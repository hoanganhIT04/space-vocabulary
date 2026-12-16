import {
  faRoute, faClockRotateLeft, faBookOpen, faGamepad, faUser, faArrowRight,
  faChevronRight, faChevronLeft, faChevronDown, faCheck, faLock, faStar,
  faMagnifyingGlass, faVolumeHigh, faBookmark, faXmark, faFireFlameCurved,
  faGem, faFlag, faSeedling, faBriefcase, faGraduationCap, faCalendarDays,
  faBullseye, faBolt, faRocket, faLink, faHeadphones, faUserAstronaut,
  faFont, faLeaf, faSun, faTrophy, faWandMagicSparkles, faCommentDots,
  faBandage, faCircleCheck, faCircle, faHeart, faShieldHalved, faSatelliteDish,
  faBomb, faInfinity, faRobot, faGaugeHigh, faHouse, faGear, faPause, faPlay,
  faRotateLeft, faKeyboard, faEarthAmericas, faCircleQuestion, faMicrophone, faVolumeXmark,
} from '@fortawesome/free-solid-svg-icons';
import { assetUrl } from './content.js';
let currentRecording;
export function stopSpeaking() {
  if (currentRecording) { currentRecording.pause(); currentRecording = null; }
  window.speechSynthesis?.cancel();
}

export const escapeHtml = (v) => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const glyphs = {
  path: faRoute, review: faClockRotateLeft, book: faBookOpen, game: faGamepad,
  user: faUser, arrow: faArrowRight, chevron: faChevronRight, left: faChevronLeft,
  down: faChevronDown, check: faCheck, lock: faLock, star: faStar, search: faMagnifyingGlass,
  sound: faVolumeHigh, save: faBookmark, close: faXmark, fire: faFireFlameCurved,
  gem: faGem, flag: faFlag, seedling: faSeedling, briefcase: faBriefcase,
  graduation: faGraduationCap, calendar: faCalendarDays, target: faBullseye,
  bolt: faBolt, rocket: faRocket, link: faLink, headphones: faHeadphones,
  astronaut: faUserAstronaut, letters: faFont, leaf: faLeaf, sun: faSun,
  trophy: faTrophy, sparkles: faWandMagicSparkles, thought: faCommentDots,
  bandage: faBandage, circleCheck: faCircleCheck, circle: faCircle, heart: faHeart,
  shield: faShieldHalved, radar: faSatelliteDish, bomb: faBomb, infinity: faInfinity,
  robot: faRobot, slow: faGaugeHigh, home: faHouse, settings: faGear, pause: faPause,
  play: faPlay, undo: faRotateLeft, keyboard: faKeyboard, globe: faEarthAmericas,
  question: faCircleQuestion, microphone: faMicrophone, muted: faVolumeXmark,
};
export function icon(name, cls = '') {
  const glyph = glyphs[name] || glyphs.star;
  const [width, height, , , paths] = glyph.icon;
  return `<svg class="icon fa-icon ${escapeHtml(cls)}" data-icon="${glyph.iconName}" viewBox="0 0 ${width} ${height}" fill="currentColor" aria-hidden="true" focusable="false">${(Array.isArray(paths) ? paths : [paths]).map(d => `<path d="${d}"/>`).join('')}</svg>`;
}
export function mascot(cls = '') {
  return `<svg class="mascot ${cls}" viewBox="0 0 220 220" fill="none" aria-hidden="true"><ellipse cx="112" cy="201" rx="67" ry="10" fill="#0b8e7918"/><path d="m49 116-24 31c-8 13 6 24 16 15l21-19m110-27 23 24c13 13 0 25-12 17l-21-17" fill="#18b49a" stroke="#098b79" stroke-width="4"/><path d="m75 173-8 23c-3 8 24 12 28 4l7-22m30-4 8 23c4 9 29 4 25-4l-9-23" fill="#ffc95f" stroke="#e4a83a" stroke-width="4"/><path d="M53 90c0-43 27-64 58-64s59 21 59 64v57c0 29-25 42-58 42s-59-15-59-42V90Z" fill="#27c2a6" stroke="#0a9b84" stroke-width="4"/><path d="m68 39-7-22c-2-7 4-11 10-6l23 20m47 0 24-20c5-4 11 1 8 7l-9 23" fill="#27c2a6" stroke="#0a9b84" stroke-width="4"/><ellipse cx="112" cy="114" rx="48" ry="49" fill="#eaffef"/><ellipse cx="91" cy="99" rx="6" ry="9" fill="#234d4d"/><ellipse cx="133" cy="99" rx="6" ry="9" fill="#234d4d"/><circle cx="79" cy="115" r="8" fill="#ffaaa0"/><circle cx="145" cy="115" r="8" fill="#ffaaa0"/><path d="M101 119q11 17 23 0" fill="#fb8d7c" stroke="#234d4d" stroke-width="3" stroke-linecap="round"/><path d="m92 53 14-5 15 5" stroke="#0a9b84" stroke-width="4" stroke-linecap="round"/><path d="m153 147 9-15 9 15-9 6-9-6Z" fill="#ffe183"/><path d="m30 66 4-10 4 10 10 4-10 4-4 10-4-10-10-4 10-4Zm152-1 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffc95f"/></svg>`;
}
export function heading(kicker, title, desc = '') { return `<div class="page-heading"><span class="eyebrow">${kicker}</span><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div>`; }
export function speak(text, onError = () => {}, recording) {
  stopSpeaking();
  if (recording) {
    currentRecording = new Audio(assetUrl(recording));
    currentRecording.play().catch(() => speak(text, onError));
    return;
  }
  if (!('speechSynthesis' in window)) { onError('Trình duyệt chưa hỗ trợ phát âm.'); return; }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US'; utterance.rate = 0.85;
  utterance.onerror = e => { if (!['interrupted', 'canceled'].includes(e.error)) onError('Chưa phát được âm thanh. Anh thử lại nhé.'); };
  speechSynthesis.speak(utterance);
}
