export const escapeHtml = (v) => String(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shapes = {
  path: '<path d="M5 20v-5a3 3 0 0 1 3-3h8a3 3 0 0 0 0-6H9"/><path d="m12 3-3 3 3 3"/><circle cx="5" cy="20" r="1"/>',
  review: '<path d="M3 10a9 9 0 1 1 2 8M3 4v6h6"/><path d="M12 7v5l3 2"/>',
  book: '<path d="M12 5C8 2 3 4 3 4v15s5-2 9 1c4-3 9-1 9-1V4s-5-2-9 1Z"/><path d="M12 5v15"/>',
  game: '<path d="M7 7h10c3 0 4 4 5 10 .4 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.4 1-4-2C3 11 4 7 7 7Z"/><path d="M6 10v5m-2-2.5h4m8-2h.1m3 3h.1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>',
  arrow: '<path d="M4 12h16m-6-6 6 6-6 6"/>',
  chevron: '<path d="m9 5 7 7-7 7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3l-5.6 2.9 1.1-6.2L3 9.6l6.2-.9Z"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>',
  sound: '<path d="m11 4-6 5H2v6h3l6 5V4Zm4 4a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  save: '<path d="M6 3h12v18l-6-4-6 4V3Z"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  fire: '<path d="M13 2c3 5-2 6 1 10 2-1 3-3 3-3s4 4 3 8a8 8 0 0 1-16-1c0-4 4-7 4-7s-1 5 2 5c2-4-1-6 3-12Z"/>',
  gem: '<path d="m3 8 4-5h10l4 5-9 13L3 8Zm0 0h18M7 3l5 18 5-18"/>',
  flag: '<path d="M5 22V3c5-4 9 4 14 0v11c-5 4-9-4-14 0"/>',
};
export function icon(name, cls = '') { return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${shapes[name] || shapes.star}</svg>`; }
export function mascot(cls = '') {
  return `<svg class="mascot ${cls}" viewBox="0 0 220 220" fill="none" aria-hidden="true"><ellipse cx="112" cy="201" rx="67" ry="10" fill="#0b8e7918"/><path d="m49 116-24 31c-8 13 6 24 16 15l21-19m110-27 23 24c13 13 0 25-12 17l-21-17" fill="#18b49a" stroke="#098b79" stroke-width="4"/><path d="m75 173-8 23c-3 8 24 12 28 4l7-22m30-4 8 23c4 9 29 4 25-4l-9-23" fill="#ffc95f" stroke="#e4a83a" stroke-width="4"/><path d="M53 90c0-43 27-64 58-64s59 21 59 64v57c0 29-25 42-58 42s-59-15-59-42V90Z" fill="#27c2a6" stroke="#0a9b84" stroke-width="4"/><path d="m68 39-7-22c-2-7 4-11 10-6l23 20m47 0 24-20c5-4 11 1 8 7l-9 23" fill="#27c2a6" stroke="#0a9b84" stroke-width="4"/><ellipse cx="112" cy="114" rx="48" ry="49" fill="#eaffef"/><ellipse cx="91" cy="99" rx="6" ry="9" fill="#234d4d"/><ellipse cx="133" cy="99" rx="6" ry="9" fill="#234d4d"/><circle cx="79" cy="115" r="8" fill="#ffaaa0"/><circle cx="145" cy="115" r="8" fill="#ffaaa0"/><path d="M101 119q11 17 23 0" fill="#fb8d7c" stroke="#234d4d" stroke-width="3" stroke-linecap="round"/><path d="m92 53 14-5 15 5" stroke="#0a9b84" stroke-width="4" stroke-linecap="round"/><path d="m153 147 9-15 9 15-9 6-9-6Z" fill="#ffe183"/><path d="m30 66 4-10 4 10 10 4-10 4-4 10-4-10-10-4 10-4Zm152-1 3-7 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffc95f"/></svg>`;
}
export function heading(kicker, title, desc = '') { return `<div class="page-heading"><span class="eyebrow">${kicker}</span><h1>${title}</h1>${desc ? `<p>${desc}</p>` : ''}</div>`; }
export function speak(text, onError = () => {}) {
  if (!('speechSynthesis' in window)) { onError('Trình duyệt chưa hỗ trợ phát âm.'); return; }
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'en-US'; utterance.rate = 0.85;
  utterance.onerror = e => { if (!['interrupted', 'canceled'].includes(e.error)) onError('Chưa phát được âm thanh. Anh thử lại nhé.'); };
  speechSynthesis.speak(utterance);
}
