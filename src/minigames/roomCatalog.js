// Standalone rooms: all games are available immediately.
export const MINI_GAME_ROOMS = [
  { id: 'scramble', sceneKey: 'WordHackerScene', renderMode: 'dom', name: 'Xếp chữ', icon: 'letters', accentHex: '#e7a347',
    description: 'Ghép các chữ bị đảo thành từ tiếng Anh theo nghĩa gợi ý.',
    roundSummary: '8 từ mỗi lượt · Ghép chữ hoặc gõ đáp án · Từ vựng A1–A2',
    instructions: 'Bấm từng chữ theo thứ tự để ghép từ, hoặc gõ từ vào ô rồi nhấn Enter. Có thể hoàn tác hoặc xóa để xếp lại. Hoàn thành đủ 8 từ để kết thúc lượt chơi.' },
  { id: 'pairs', sceneKey: 'WordConnectionScene', renderMode: 'dom', name: 'Nối cặp', icon: 'link', accentHex: '#20aa8d',
    description: 'Nối từ với nghĩa, hình ảnh và từ đồng nghĩa hoặc trái nghĩa.',
    roundSummary: '3 vòng · 15 cặp · Từ, hình ảnh & liên kết',
    instructions: 'Chọn một thẻ tiếng Anh bên trái, rồi chọn thẻ phù hợp bên phải. Ghép đủ 5 cặp để sang vòng tiếp theo. Chọn nhầm có thể thử lại.' },
  { id: 'explorer', sceneKey: 'AlienExplorerScene', name: 'Đi tìm đồ vật', icon: 'astronaut', accentHex: '#34d399',
    description: 'Di chuyển trên hành tinh và tìm đúng đồ vật theo yêu cầu tiếng Anh.',
    roundSummary: '2 khu vực · 6 nhiệm vụ · Có tinh thể thưởng',
    instructions: 'Dùng WASD, phím mũi tên, nút điều hướng hoặc bấm vào bản đồ để di chuyển. Đọc yêu cầu “Find the…” rồi đi tới đồ vật phù hợp. Xong 3 nhiệm vụ sẽ mở khu vực thứ hai. Thu thập tinh thể để thêm điểm.' },
  { id: 'listening', sceneKey: 'SpaceRadioScene', renderMode: 'dom', name: 'Nghe và trả lời', icon: 'headphones', accentHex: '#9a83cd', requiresAudio: true,
    description: 'Nghe từ, nghe câu và điền từ còn thiếu theo giọng đọc tiếng Anh.',
    roundSummary: '8 câu · 3 câu nghe từ, 3 câu nghe câu, 2 câu điền từ',
    instructions: 'Nghe phát âm rồi chọn từ hoặc câu chính xác. Ở phần cuối, gõ đúng từ vừa nghe vào chỗ trống. Có thể nghe lại hoặc nghe chậm bất cứ lúc nào; hoàn thành 8 câu để xem kết quả.' },
];
