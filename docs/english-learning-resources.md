# Nguồn dữ liệu và học liệu cho GameLearnEnglish

Ngày tổng hợp và kiểm tra dung lượng: **13/12/2026**.

Tài liệu lưu toàn bộ các link đã giới thiệu trong cuộc trao đổi: từ điển, từ vựng TOEIC/IELTS, bộ đề, giáo trình cơ bản và nền tảng học kiểu Duolingo. Mục tiêu là tận dụng các nguồn này cho dự án cá nhân, có thể mở rộng sang nhiều chế độ học.

## 1. Từ điển, từ vựng và câu ví dụ

| Nguồn | Link | Cách tận dụng |
| --- | --- | --- |
| English–Vietnamese Dictionary | https://github.com/skypediacode/english-vietnamese-dictionary | Kho SQLite Anh–Việt: nghĩa, từ loại, IPA, ví dụ; dùng để tra cứu và bổ sung nghĩa Việt. Repo công bố CC BY-SA 4.0. |
| Kaikki / Wiktionary tiếng Việt | https://kaikki.org/viwiktionary/rawdata.html | JSONL có mục từ nhiều ngôn ngữ và giải nghĩa tiếng Việt; lọc tiếng Anh để đưa vào game. Giữ thông tin nguồn và giấy phép Wiktionary theo bản dữ liệu. |
| Tatoeba | https://tatoeba.org/en/downloads | Xuất cặp câu Anh–Việt làm ví dụ, bài dịch và ghép câu. Câu chữ chủ yếu CC BY 2.0 FR, một phần CC0; audio có giấy phép riêng theo người đóng góp. |
| Open English WordNet | https://en-word.net/ | Nghĩa tiếng Anh, nhóm đồng nghĩa và quan hệ giữa từ; tạo câu hỏi đồng nghĩa và phân loại. Công bố CC BY 4.0 và nguồn gốc Princeton WordNet. |

Link bổ sung phục vụ tải dữ liệu: [Open English WordNet — Downloads](https://en-word.net/downloads).

## 2. Từ vựng theo TOEIC, IELTS và cấp độ

| Nguồn | Link | Cách tận dụng |
| --- | --- | --- |
| Word Atlas — bản Việt | https://github.com/thuongtin/word-atlas | Từ vựng luyện IELTS có nghĩa Việt, ví dụ, chủ đề, cấp độ, ảnh và audio. Dữ liệu công bố CC BY 4.0; mã ứng dụng MIT. |
| Word Atlas — JSON bản Việt | https://github.com/thuongtin/word-atlas/blob/main/data/word-atlas.json | Điểm lấy dữ liệu trực tiếp để chuyển sang cấu trúc của game. |
| Word Atlas — tài liệu dự án gốc | https://github.com/designfuchen/word-atlas/blob/main/README.en.md | Xem định dạng, quy trình tạo và cách dùng dữ liệu; bản gốc và bản Việt dùng chung nhiều media. |
| Open Vocabularies | https://github.com/ringooai/open-vocabularies | Dữ liệu từ vựng theo kỳ thi, có TOEIC trong `data/en/`; kiểm tra file thực tế khi import vì README và cấu trúc có thể thay đổi. Repo công bố MIT. |
| CEFR-J / Open Language Profiles | https://github.com/openlanguageprofiles/olp-en-cefrj | CSV phân cấp từ vựng; có bộ CEFR-J và bộ C1/C2 của Octanove. CEFR-J cho dùng miễn phí với trích dẫn; Octanove CC BY-SA 4.0. |

Thông tin chất lượng: [Word Atlas — Provenance and limitations](https://github.com/designfuchen/word-atlas/blob/main/README.en.md#provenance-and-limitations). Dự án gốc công khai dùng AI để tạo nội dung và chưa rà thủ công toàn bộ; cần duyệt nghĩa, ví dụ và nhãn cấp độ khi nhập.

## 3. Ngân hàng câu hỏi và đề ôn tập

| Nguồn | Link | Cách tận dụng |
| --- | --- | --- |
| TOEIC Question Ocean | https://github.com/kdeppaei/toeic-question-ocean | Câu hỏi mô phỏng Parts 1–7, đề luyện, đáp án, giải thích và transcript; câu hỏi nằm trong các file `question-bank*.js`. Repo MIT; ảnh có thông tin nguồn riêng. Phần dịch chủ yếu là tiếng Trung, cần Việt hóa. |
| IELTS AI Dataset | https://github.com/LuchoBazz/ielts-ai-dataset | Bài Reading, Listening, Writing do AI tạo; dữ liệu JSON/Markdown và một số audio, ảnh. Repo công bố CC BY 4.0. File hiện nằm dưới `datasets/`; không mặc định số đề bằng các ví dụ trong README. |
| BandReady / IELTS Prep | https://github.com/Luxshan2000/ielts-prep | Nội dung luyện bốn kỹ năng, ngữ pháp và từ vựng trong `content/`. Mã ứng dụng MIT; nội dung gốc của dự án công bố riêng theo CC0. |

Thông tin chất lượng: [BandReady — FAQ](https://github.com/Luxshan2000/ielts-prep#-faq). Dự án nói đáp án chưa được kiểm tra độc lập; điểm band do AI ước tính chưa được hiệu chuẩn. Khi dùng làm câu hỏi trong game, cần kiểm tra đáp án và độ khó.

Các nguồn này cung cấp nội dung luyện tập do cộng đồng biên soạn hoặc tạo bằng AI; không coi là đề thi chính thức hay thang điểm đã được thẩm định.

## 4. Lộ trình và bài học cơ bản kiểu Duolingo

| Nguồn | Link | Cách tận dụng |
| --- | --- | --- |
| VOA — Let's Learn English Level 1 | https://learningenglish.voanews.com/p/5644.html | Khung khóa học 52 bài cho người mới, hội thoại, phát âm và hoạt động; dùng làm cơ sở xây lộ trình giao tiếp. |
| Giáo án VOA Level 1 | https://learningenglish.voanews.com/a/6220041.html | Tải PDF tổng hợp mục tiêu, thứ tự và hoạt động của bài học. |
| A Digital Workbook for Beginning ESOL | https://pressbooks.pub/esl31/ | Ngữ pháp, bài đọc và bài tập tự chấm; 10 unit ở ba mức độ. Nội dung gốc CC BY 4.0; video nhúng có điều kiện riêng. |
| Wikibooks — English as an Additional Language | https://en.wikibooks.org/wiki/English_as_an_Additional_Language | Tham khảo các chương từ bảng chữ cái, chào hỏi, số đếm đến cấu trúc câu; giữ giấy phép và ghi nguồn theo trang khi biên soạn lại. |
| LibreLingo | https://github.com/kantord/LibreLingo | Tham khảo nền tảng học ngôn ngữ, cách tổ chức khóa và dạng bài. Các khóa học nằm ở repo riêng; đây không phải bộ Anh–Việt có sẵn để nhập ngay. |
| Tài liệu khóa học LibreLingo | https://github.com/kantord/LibreLingo/blob/main/docs/courses/README.md | Cấu trúc Course → Module → Skill; nội dung khai báo bằng YAML, có quy trình xuất JSON. |

Link hướng dẫn tái sử dụng đã trao đổi:

- [Chính sách nội dung VOA Learning English](https://learningenglish.voanews.com/p/6861.html): trang công bố nội dung gốc thuộc public domain, yêu cầu ghi nguồn; tài nguyên của hãng tin bên thứ ba được loại trừ.
- [ESOL — hướng dẫn sử dụng và chỉnh sửa](https://pressbooks.pub/esl31/back-matter/frequently-asked-questions-for-teachers/): hướng dẫn sao chép, sửa và dùng bài tập H5P; video của bên thứ ba không thuộc giấy phép nội dung gốc.

Gợi ý kết hợp cho game: dùng **VOA làm khung lộ trình**, **ESOL làm nguồn bài tập**, **LibreLingo làm tham khảo cấu trúc**, từ điển Anh–Việt và Tatoeba để bổ sung nghĩa/câu. Các nguồn chủ yếu bằng tiếng Anh, cần Việt hóa và chuẩn hóa dữ liệu.

Lộ trình mẫu do dự án tự thiết kế: Chào hỏi → Giới thiệu bản thân → Gia đình → Đồ vật và màu sắc → Ăn uống → Sinh hoạt hằng ngày → Mua sắm → Hỏi đường. Mỗi chủ đề chia thành bài 3–5 phút: từ qua ảnh → mẫu câu → ghép câu → nghe chọn đáp án → hội thoại → ôn lỗi sai.

## 5. Dung lượng đã kiểm tra

Quy ước ở đây: **1 MB = 1.000.000 byte; 1 GB = 1.000.000.000 byte**. Windows có thể hiển thị số khác khi dùng GiB.

### 5.1. File hiện tại trong các repo GitHub

Đã đọc metadata Git Trees API, dạng `https://api.github.com/repos/{owner}/{repo}/git/trees/HEAD?recursive=1`, rồi cộng `size` của các mục `type=blob`. Các kết quả đều không bị cắt (`truncated=false`). Đây là tổng file của phiên bản hiện tại, **không phải kích thước ZIP hay dung lượng clone có lịch sử Git**. Chưa tải toàn bộ dữ liệu về máy.

| Repo | Tổng file hiện tại | Ghi chú |
| --- | ---: | --- |
| English–Vietnamese Dictionary | 46,51 MB | Riêng `dictionary_en_vi.db`: 44.953.600 byte, khoảng 44,95 MB. |
| Word Atlas bản Việt | 709,87 MB | Khoảng 388,23 MB audio; 273,34 MB ảnh; 15,91 MB video giới thiệu; còn lại là dữ liệu chữ, mã và tài liệu. Riêng JSON: 9.932.261 byte. |
| Open Vocabularies | 1,60 MB | Bao gồm cả dữ liệu tiếng Nhật; riêng TOEIC nhỏ hơn tổng này. |
| CEFR-J / Open Language Profiles | 0,35 MB | Bốn file, gồm các CSV và README. |
| TOEIC Question Ocean | 9,80 MB | Khoảng 7,85 MB ảnh; không có sẵn thư viện MP3 trong cây file được đo. |
| IELTS AI Dataset | 31,96 MB | Khoảng 28,10 MB audio; 3,45 MB ảnh. |
| BandReady / IELTS Prep | 60,45 MB | Tổng repo; chưa bao gồm model AI, audio TTS sinh tại máy và cache khi chạy. |
| LibreLingo | 5,77 MB | Repo nền tảng; chưa cộng các khóa học ở repo riêng, dependency hay bản build. |
| **Tổng 8 repo trên** | **866,31 MB ≈ 0,87 GB** | Tổng chính xác theo metadata: **866.314.886 byte**. |

Word Atlas bản gốc được đo riêng là **695,59 MB**. Nếu giữ nguyên cả hai repo Word Atlas, tổng 9 repo là **1.561.900.841 byte ≈ 1,56 GB**. Khi tích hợp nên tái sử dụng media trùng để giảm dung lượng; mức tiết kiệm chính xác cần so hash file sau khi tải.

### 5.2. Dung lượng công bố trên trang tải

| Nguồn | Dung lượng có căn cứ | Nguồn số liệu |
| --- | --- | --- |
| Kaikki — viwiktionary | JSONL khoảng **273 MB**; bản `.gz` khoảng **32,8 MB** | [Trang raw data](https://kaikki.org/viwiktionary/rawdata.html). Chỉ tính file dữ liệu chính, không cộng log lỗi, Lua và template. Đây là toàn bộ bản viwiktionary, lọc mục từ tiếng Anh sẽ nhỏ hơn. |
| Open English WordNet | Bản JSON ZIP 2026 công bố khoảng **9 MB** | [Downloads](https://en-word.net/downloads). Chọn một bản và một định dạng; dữ liệu giải nén sẽ lớn hơn ZIP. |
| VOA — giáo án Level 1 | PDF tổng hợp **20,3 MB** | [Trang tải giáo án](https://learningenglish.voanews.com/a/6220041.html). Chưa tính video, audio và các tài liệu riêng. |
| ESOL — bản xuất ebook | PDF khoảng **1,99 MB**, EPUB **2,17 MB**, XML **1,13 MB** | [Kho bản xuất](https://openlibrary-repo.ecampusontario.ca/jspui/handle/123456789/759). Các định dạng trùng nội dung; bản PDF không chứa đầy đủ bài tập tương tác và video. |
| Tatoeba | **Chưa đo** | [Downloads](https://tatoeba.org/en/downloads) hỗ trợ xuất cặp ngôn ngữ. Cần chốt Anh–Việt hay toàn bộ câu tiếng Anh trước khi đo. Không mặc định tải toàn bộ các ngôn ngữ/audio. |
| Wikibooks | **Chưa đo** | Tùy số chương, bản HTML và ảnh thực sự lấy về; không tính toàn bộ website Wikibooks. |

Chỉ riêng 8 repo chính + JSONL Kaikki giải nén đã khoảng **1,14 GB**. Con số này chưa cộng Tatoeba, WordNet giải nén, giáo trình web và tài nguyên VOA.

## 6. Ước lượng tổng dung lượng để lên kế hoạch

Các khoảng dưới đây là **dự toán**, không phải kết quả đã tải và đo tất cả. Phạm vi là dữ liệu phục vụ tiếng Anh/Anh–Việt từ các link trên, chọn một phiên bản hiện tại và tránh lưu nhiều bản trùng nội dung.

| Phạm vi thu thập | Dự toán lưu trên đĩa |
| --- | ---: |
| Chỉ dữ liệu chữ: từ điển, câu, cấp độ, bài tập, đề, nội dung giáo trình; bỏ ảnh/audio/video | **0,5–1,5 GB** |
| Các nguồn chữ trên + ảnh/audio hiện có trong các repo, dùng một bộ media Word Atlas | **1,5–3 GB** |
| Thêm một bản video chính mỗi bài của 52 bài VOA, chọn chất lượng vừa phải | **Khoảng 5–20 GB tổng cộng** |
| Dung lượng nên dành sẵn để nhập liệu, giữ bản gốc, tạo chỉ mục và có chỗ xử lý tạm | **20–30 GB** cho phương án có video chọn lọc |

Căn cứ dự toán video: giả sử 52 video, mỗi video 5–10 phút, bitrate trung bình 1–3 Mb/s thì riêng video khoảng **1,95–11,7 GB**. Đây là giả định tính toán, **chưa đo thời lượng/bitrate thực tế của từng bài VOA**. Tải thêm mọi biến thể phát âm, speaking, mọi độ phân giải hoặc giữ nhiều bản sao có thể vượt khoảng trên.

Chưa tính vào dự toán: `.git` và toàn bộ lịch sử, `node_modules`, môi trường Python, bản build, model AI/TTS/STT, audio mới tự sinh, mọi khóa LibreLingo bên ngoài, bản dump Wiktionary tiếng Anh/toàn thế giới và toàn bộ media Tatoeba. Các phần đó là phạm vi mở rộng riêng, không có một tổng hữu hạn chỉ từ danh sách link hiện tại.

## 7. Cách tận dụng các nguồn trong dự án

1. Nhập từ điển Anh–Việt, CEFR-J và Word Atlas để có nghĩa, chủ đề và độ khó.
2. Nhập câu Anh–Việt từ Tatoeba; giữ liên kết và tác giả câu để ghi nguồn.
3. Chuyển VOA/ESOL thành lộ trình cơ bản, bài nhỏ và câu hỏi phù hợp người Việt.
4. Thêm ngân hàng TOEIC/IELTS thành các chế độ ôn tập riêng; rà đáp án và giải thích trước khi phát hành.
5. Giữ metadata cho mỗi mục: nguồn, URL gốc, phiên bản/ngày lấy, giấy phép và ghi nhận chỉnh sửa; tách media dùng chung để tránh lưu trùng.
6. Sau khi tải thật, đo lại dung lượng theo từng nguồn và cập nhật bảng trên; chỉ đóng gói vào game những mục đã được chuẩn hóa và duyệt.

Trạng thái cập nhật **16/12/2026**: đã tải 15 nguồn vào `data/raw/`, có snapshot ghim commit và checksum trong `data/download-report.json`; dữ liệu đã chuẩn hóa và tích hợp vào game. Chi tiết vận hành ở [data/README.md](../data/README.md).

## 8. Kết quả thu thập và triển khai thực tế

- Dữ liệu nguồn: **3.395.051.062 byte ≈ 3,40 GB**; cache ZIP nguồn: khoảng **1,44 GB**. Đây là hai bản lưu ở các giai đoạn khác nhau, không phải hai bộ nội dung độc lập.
- Bản phục vụ ứng dụng: khoảng **2,10 GB**, gồm dữ liệu tra cứu, bài luyện và một bộ media dùng chung; không cần nạp toàn bộ vào bộ nhớ khi mở trang.
- Đã nhập **125.053 mục từ**, **8.322 từ theo hướng học**, **23.277 cặp câu Anh–Việt**, **2.142 câu hỏi khách quan**, **382 đề Viết/Nói** và **161 bài giáo trình**.
- Có đủ **52 video chính VOA**, kèm audio/tài liệu lấy từ liên kết chính thức.
- **49 bản ghi chưa hỗ trợ** được giữ trong dữ liệu nguồn và `data/processed/rejected.json`; không đưa vào phần tự chấm.
- Lộ trình cơ bản: **8 chặng / 32 bài**, có học từ, điền từ vào câu, sắp xếp câu và ôn tập; phòng luyện đề và thư viện giáo trình có trang riêng.
- Các thư mục raw/cache/processed/packages và `public/content`, `public/media` được bỏ qua bởi Git. Script `npm run data:pack` tạo ZIP và manifest checksum để dùng cho GitHub Releases.
- ESOL được lấy thêm bản xuất XML/EPUB/PDF vì trang Pressbooks trả HTTP 403. Wikibooks có một liên kết điều hướng không tồn tại; các chương đọc được đã lưu. Các vấn đề này được ghi trong báo cáo tải.

