// Standalone rooms: all games are available immediately.
export const MINI_GAME_ROOMS = [
  { id: 'scramble', sceneKey: 'WordHackerScene', name: 'Xếp chữ', icon: '🔤', accentHex: '#38bdf8',
    description: 'Ghép các chữ bị đảo thành từ tiếng Anh theo nghĩa gợi ý.',
    roundSummary: '8 từ mỗi lượt · Ghép chữ hoặc gõ đáp án · Từ vựng A1–A2',
    instructions: 'Bấm từng chữ theo thứ tự để ghép từ, hoặc gõ từ vào ô rồi nhấn Enter. Có thể hoàn tác hoặc xóa để xếp lại. Hoàn thành đủ 8 từ để kết thúc lượt chơi.' },
  { id: 'pairs', sceneKey: 'WordConnectionScene', name: 'Nối cặp', icon: '🔗', accentHex: '#facc15',
    description: 'Nối từ với nghĩa, hình ảnh và từ đồng nghĩa hoặc trái nghĩa.',
    roundSummary: '3 vòng · 15 cặp · Combo tăng điểm',
    instructions: 'Chọn một mục bên trái rồi chọn mục tương ứng bên phải. Hoàn thành 5 cặp mỗi vòng. Nối đúng liên tiếp để tăng combo; nối nhầm được thử lại.' },
];
