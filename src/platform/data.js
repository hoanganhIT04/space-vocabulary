import { VOCABULARY_DATA } from '../data/vocabularyData.js';

export const tracks = {
  general: { name: 'Tiếng Anh tổng quát', short: 'Tổng quát', icon: 'seedling', target: 'Giao tiếp tự tin', level: 'A1 · Nền tảng', color: 'mint', units: ['Xin chào, thế giới!', 'Một ngày thật vui', 'Đi và khám phá'], topics: ['Food', 'Daily Life', 'Travel'] },
  toeic: { name: 'Chinh phục TOEIC', short: 'TOEIC', icon: 'briefcase', target: 'TOEIC 650+', level: 'TOEIC · Khởi động', color: 'blue', units: ['Ngày đầu ở văn phòng', 'Kết nối trong công việc', 'Sẵn sàng cho chuyến đi'], topics: ['Office', 'Business', 'Travel'] },
  ielts: { name: 'Hành trình IELTS', short: 'IELTS', icon: 'graduation', target: 'IELTS 6.5', level: 'IELTS · Foundation', color: 'purple', units: ['Thế giới quanh ta', 'Học tập & phát triển', 'Ý tưởng cho tương lai'], topics: ['Environment', 'Education', 'Society'] },
};
const examWord = (id, en, vi, ipa, topic, example, track) => ({ id, en, vi, ipa, topic, example, track, difficulty: 'B1', difficultyScore: 2 });
export const words = [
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
  return words.filter(w => w.track === track && w.topic === tracks[track].topics[unit]).slice(0, 4);
}
export const lessonNames = ['Làm quen từ mới', 'Hiểu và ghi nhớ', 'Luyện tập phản xạ', 'Thử thách cuối chặng'];
