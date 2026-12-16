import { VOCABULARY_DATA } from '../data/vocabularyData.js';
import { generalUnits, foundationWords } from './curriculum.js';
import { loadPack, contentState } from './content.js';

export const tracks = {
  general: { name: 'Tiếng Anh tổng quát', short: 'Tổng quát', icon: 'seedling', target: 'Giao tiếp hằng ngày', level: 'A1 · Nền tảng', color: 'mint', units: generalUnits.map(unit => unit.title), topics: generalUnits.map(unit => unit.title) },
  toeic: { name: 'Chinh phục TOEIC', short: 'TOEIC', icon: 'briefcase', target: 'TOEIC 650+', level: 'TOEIC · Khởi động', color: 'blue', units: ['Ngày đầu ở văn phòng', 'Kết nối trong công việc', 'Sẵn sàng cho chuyến đi'], topics: ['Office', 'Business', 'Travel'] },
  ielts: { name: 'Hành trình IELTS', short: 'IELTS', icon: 'graduation', target: 'IELTS 6.5', level: 'IELTS · Foundation', color: 'purple', units: ['Thế giới quanh ta', 'Học tập & phát triển', 'Ý tưởng cho tương lai'], topics: ['Environment', 'Education', 'Society'] },
};
const examWord = (id, en, vi, ipa, topic, example, track) => ({ id, en, vi, ipa, topic, example, track, difficulty: 'B1', difficultyScore: 2 });
export const words = [
  ...foundationWords,
  ...VOCABULARY_DATA.map(w => ({ ...w, track: 'general' })),
  ...[
    ['meeting', 'cuộc họp', '/ˈmiːtɪŋ/', 'Office', 'The team meeting starts at nine.'],
    ['deadline', 'hạn chót', '/ˈdedlaɪn/', 'Office', 'We need to meet the project deadline.'],
    ['schedule', 'lịch trình', '/ˈskedʒuːl/', 'Office', 'Please check the meeting schedule.'],
    ['colleague', 'đồng nghiệp', '/ˈkɒliːɡ/', 'Office', 'My colleague helped me with the report.'],
    ['invoice', 'hóa đơn', '/ˈɪnvɔɪs/', 'Business', 'Please send the invoice by email.'],
    ['revenue', 'doanh thu', '/ˈrevənjuː/', 'Business', 'The company increased its revenue.'],
    ['negotiate', 'đàm phán', '/nɪˈɡəʊʃieɪt/', 'Business', 'We will negotiate a new contract.'],
    ['contract', 'hợp đồng', '/ˈkɒntrækt/', 'Business', 'Read the contract before you sign.'],
    ['reservation', 'sự đặt chỗ', '/ˌrezəˈveɪʃn/', 'Travel', 'I have a reservation for tonight.'],
    ['boarding', 'việc lên máy bay', '/ˈbɔːdɪŋ/', 'Travel', 'Boarding begins in twenty minutes.'],
    ['departure', 'sự khởi hành', '/dɪˈpɑːtʃə/', 'Travel', 'Our departure was delayed.'],
    ['itinerary', 'lịch trình chuyến đi', '/aɪˈtɪnərəri/', 'Travel', 'The itinerary includes two meetings.'],
  ].map((w, i) => examWord(`toeic-${i}`, ...w, 'toeic')),
  ...[
    ['biodiversity', 'đa dạng sinh học', '/ˌbaɪəʊdaɪˈvɜːsəti/', 'Environment', 'Forests support rich biodiversity.'],
    ['sustainable', 'bền vững', '/səˈsteɪnəbl/', 'Environment', 'We need more sustainable transport.'],
    ['emissions', 'khí thải', '/ɪˈmɪʃnz/', 'Environment', 'Cities are working to reduce emissions.'],
    ['conservation', 'sự bảo tồn', '/ˌkɒnsəˈveɪʃn/', 'Environment', 'Wildlife conservation is essential.'],
    ['curriculum', 'chương trình học', '/kəˈrɪkjələm/', 'Education', 'The curriculum includes practical skills.'],
    ['research', 'nghiên cứu', '/rɪˈsɜːtʃ/', 'Education', 'Her research focuses on education.'],
    ['scholarship', 'học bổng', '/ˈskɒləʃɪp/', 'Education', 'She received a university scholarship.'],
    ['academic', 'thuộc học thuật', '/ˌækəˈdemɪk/', 'Education', 'Reading builds academic vocabulary.'],
    ['urbanization', 'đô thị hóa', '/ˌɜːbənaɪˈzeɪʃn/', 'Society', 'Urbanization changes how people live.'],
    ['innovation', 'sự đổi mới', '/ˌɪnəˈveɪʃn/', 'Society', 'Innovation can improve everyday life.'],
    ['community', 'cộng đồng', '/kəˈmjuːnəti/', 'Society', 'The library serves the local community.'],
    ['inequality', 'sự bất bình đẳng', '/ˌɪnɪˈkwɒləti/', 'Society', 'Education can help reduce inequality.'],
  ].map((w, i) => examWord(`ielts-${i}`, ...w, 'ielts')),
];

export function lessonWords(track, unit = 0) {
  if (track === 'general') return (generalUnits[unit]?.words || []).map(en => words.find(word => word.id === `foundation-${en}`)).filter(Boolean);
  return words.filter(w => w.track === track && w.topic === tracks[track].topics[unit]).slice(0, 4);
}
export const lessonNames = ['Làm quen từ mới', 'Dùng từ trong câu', 'Sắp xếp câu', 'Ôn tập cuối chặng'];
export const lessonCount = (track = 'general') => (tracks[track]?.units.length || 0) * lessonNames.length;
export const wordsForTrack = track => words.filter(word => word.track === track || word.tracks?.includes(track));
export async function loadLearningLibrary() {
  try {
    const [library, manifest] = await Promise.all([loadPack('vocabulary.json'), loadPack('manifest.json')]);
    const known = new Set(words.map(word => word.id));
    for (const word of library) if (!known.has(word.id)) { words.push(word); known.add(word.id); }
    const byEnglish = new Map();
    for (const word of library) if (!byEnglish.has(word.en.toLowerCase()) || word.image) byEnglish.set(word.en.toLowerCase(), word);
    for (const word of words.filter(item => item.id.startsWith('foundation-'))) {
      const match = byEnglish.get(word.en);
      if (match) for (const field of ['ipa', 'image', 'audio']) if (match[field]) word[field] = match[field];
    }
    contentState.manifest = manifest; contentState.ready = true; contentState.error = null;
  } catch (error) { contentState.error = error.message; }
  return contentState;
}
