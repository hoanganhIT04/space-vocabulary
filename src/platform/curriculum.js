// Original Vietnamese micro-lessons, sequenced using the linked open curricula.
// Each sentence is authored for this project; external passages keep separate attribution.
const voa = 'https://learningenglish.voanews.com/p/5644.html';
const esol = 'https://pressbooks.pub/esl31/';
const sentence = (en, vi, blank, choices) => ({ en, vi, blank, choices });
export const generalUnits = [
  { title: 'Xin chào, thế giới!', goal: 'Chào hỏi và giới thiệu tên của mình.', words: ['hello', 'name', 'friend', 'goodbye'], sources: [voa],
    sentences: [sentence('Hello, my name is Anna.', 'Xin chào, tên tôi là Anna.', 'name', ['name', 'book', 'food']), sentence('She is my friend.', 'Cô ấy là bạn của tôi.', 'is', ['is', 'are', 'am']), sentence('I am from Vietnam.', 'Tôi đến từ Việt Nam.', 'am', ['am', 'is', 'are']), sentence('What is your name?', 'Bạn tên là gì?', 'your', ['your', 'you', 'he'])] },
  { title: 'Gia đình và bản thân', goal: 'Nói về người thân với my, your và have.', words: ['mother', 'father', 'sister', 'brother'], sources: [voa, esol],
    sentences: [sentence('This is my mother.', 'Đây là mẹ của tôi.', 'my', ['my', 'I', 'me']), sentence('I have one sister.', 'Tôi có một chị gái hoặc em gái.', 'have', ['have', 'has', 'is']), sentence('My father is a teacher.', 'Bố tôi là giáo viên.', 'a', ['a', 'an', 'are']), sentence('We are a family.', 'Chúng tôi là một gia đình.', 'are', ['are', 'is', 'am'])] },
  { title: 'Đồ ăn và thức uống', goal: 'Gọi đồ ăn và nói điều mình thích.', words: ['apple', 'water', 'rice', 'bread'], sources: [voa, esol],
    sentences: [sentence('I would like some water.', 'Tôi muốn uống một ít nước.', 'some', ['some', 'a', 'an']), sentence('She likes rice.', 'Cô ấy thích cơm.', 'likes', ['likes', 'like', 'liking']), sentence('This is an apple.', 'Đây là một quả táo.', 'an', ['an', 'a', 'are']), sentence('Do you like bread?', 'Bạn có thích bánh mì không?', 'Do', ['Do', 'Does', 'Is'])] },
  { title: 'Đồ vật và màu sắc', goal: 'Miêu tả vật đơn giản và số lượng.', words: ['book', 'chair', 'red', 'blue'], sources: [voa, esol],
    sentences: [sentence('The book is blue.', 'Quyển sách có màu xanh dương.', 'is', ['is', 'are', 'am']), sentence('I have two books.', 'Tôi có hai quyển sách.', 'books', ['books', 'book', 'booking']), sentence('This chair is red.', 'Chiếc ghế này có màu đỏ.', 'This', ['This', 'These', 'Those']), sentence('There is a book on the chair.', 'Có một quyển sách trên ghế.', 'on', ['on', 'at', 'to'])] },
  { title: 'Một ngày của bạn', goal: 'Kể lịch sinh hoạt bằng hiện tại đơn.', words: ['morning', 'breakfast', 'work', 'sleep'], sources: [voa, esol],
    sentences: [sentence('I eat breakfast at seven.', 'Tôi ăn sáng lúc bảy giờ.', 'at', ['at', 'on', 'in']), sentence('He works every day.', 'Anh ấy làm việc mỗi ngày.', 'works', ['works', 'work', 'working']), sentence('What time do you sleep?', 'Bạn đi ngủ lúc mấy giờ?', 'do', ['do', 'does', 'are']), sentence('We study in the morning.', 'Chúng tôi học vào buổi sáng.', 'in', ['in', 'on', 'to'])] },
  { title: 'Ngôi nhà của mình', goal: 'Nói đồ vật ở đâu với there is và giới từ.', words: ['house', 'room', 'door', 'window'], sources: [voa, esol],
    sentences: [sentence('There are two rooms.', 'Có hai căn phòng.', 'are', ['are', 'is', 'am']), sentence('Please open the door.', 'Làm ơn mở cửa ra.', 'open', ['open', 'opens', 'opening']), sentence('The window is next to the door.', 'Cửa sổ ở cạnh cửa ra vào.', 'next', ['next', 'under', 'between']), sentence('My house has a small kitchen.', 'Nhà tôi có một căn bếp nhỏ.', 'has', ['has', 'have', 'having'])] },
  { title: 'Mua sắm mỗi ngày', goal: 'Hỏi giá và chọn món đồ cần mua.', words: ['shop', 'money', 'price', 'buy'], sources: [voa, esol],
    sentences: [sentence('How much is this book?', 'Quyển sách này giá bao nhiêu?', 'much', ['much', 'many', 'old']), sentence('I want to buy a shirt.', 'Tôi muốn mua một chiếc áo sơ mi.', 'buy', ['buy', 'buys', 'bought']), sentence('Do you have a blue shirt?', 'Bạn có áo sơ mi màu xanh dương không?', 'have', ['have', 'has', 'having']), sentence('The shop is open today.', 'Cửa hàng mở cửa hôm nay.', 'today', ['today', 'yesterday', 'ago'])] },
  { title: 'Đi và khám phá', goal: 'Hỏi đường và nói cách di chuyển.', words: ['bus', 'street', 'left', 'right'], sources: [voa, esol],
    sentences: [sentence('Where is the bus stop?', 'Trạm xe buýt ở đâu?', 'Where', ['Where', 'When', 'Who']), sentence('Turn left at the next street.', 'Rẽ trái ở đường tiếp theo.', 'left', ['left', 'leave', 'leaving']), sentence('I go to school by bus.', 'Tôi đi học bằng xe buýt.', 'by', ['by', 'on', 'at']), sentence('Can you help me?', 'Bạn có thể giúp tôi không?', 'Can', ['Can', 'Are', 'Does'])] },
];

export const foundationWords = [
  ['hello', 'xin chào'], ['name', 'tên'], ['friend', 'người bạn'], ['goodbye', 'tạm biệt'],
  ['mother', 'mẹ'], ['father', 'bố'], ['sister', 'chị gái hoặc em gái'], ['brother', 'anh trai hoặc em trai'],
  ['apple', 'quả táo'], ['water', 'nước'], ['rice', 'cơm'], ['bread', 'bánh mì'],
  ['book', 'quyển sách'], ['chair', 'cái ghế'], ['red', 'màu đỏ'], ['blue', 'màu xanh dương'],
  ['morning', 'buổi sáng'], ['breakfast', 'bữa sáng'], ['work', 'làm việc'], ['sleep', 'ngủ'],
  ['house', 'ngôi nhà'], ['room', 'căn phòng'], ['door', 'cửa ra vào'], ['window', 'cửa sổ'],
  ['shop', 'cửa hàng'], ['money', 'tiền'], ['price', 'giá tiền'], ['buy', 'mua'],
  ['bus', 'xe buýt'], ['street', 'đường phố'], ['left', 'bên trái'], ['right', 'bên phải'],
].map(([en, vi], index) => ({ id: `foundation-${en}`, en, vi, ipa: '', track: 'general', topic: generalUnits[Math.floor(index / 4)].title,
  difficulty: 'A1', difficultyScore: 1, example: generalUnits[Math.floor(index / 4)].sentences[0].en, sources: ['project'], reviewStatus: 'authored' }));

export function buildSentenceQuestions(unit, mode) {
  return generalUnits[unit].sentences.map((item, index) => ({
    id: `sentence-${unit}-${index}`, type: mode === 2 ? 'order' : 'cloze', ...item,
    prompt: mode === 2 ? item.vi : item.en.replace(new RegExp(`\\b${item.blank}\\b`), '______'),
    answers: mode === 2 ? [item.en] : [item.blank],
  }));
}
