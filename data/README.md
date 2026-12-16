# Dữ liệu học tiếng Anh

Danh mục đầy đủ: [docs/english-learning-resources.md](../docs/english-learning-resources.md).

## Cấu trúc

- `sources.json`: danh sách 15 nguồn đã chốt và điều kiện sử dụng được nguồn công bố.
- `download-report.json`: trạng thái tải, commit GitHub, checksum SHA-256 của archive, số file và dung lượng thực tế từng nguồn.
- `import-report.json`: số lượng nội dung chuẩn hóa, nguồn đã nhập và số bản ghi chưa hỗ trợ.
- `raw/`: snapshot nguồn, SQLite, JSONL, CSV, giáo trình, ảnh, audio và video; được bỏ qua bởi Git.
- `cache/`: ZIP tải từ GitHub theo commit; được bỏ qua bởi Git.
- `processed/`: dữ liệu trung gian và `rejected.json` giải thích các bản ghi chưa được đưa vào giao diện; được bỏ qua bởi Git.
- `packages/`: các gói ZIP và manifest checksum để đính kèm GitHub Releases; được bỏ qua bởi Git.
- `../public/content/`: dữ liệu phục vụ giao diện, được tạo lại bằng bộ chuyển đổi; được bỏ qua bởi Git.
- `../public/media/`: một bộ media dùng chung trong game, được sao chép từ nguồn; được bỏ qua bởi Git.

## Tải và chuẩn hóa

### Cài nhanh từ GitHub Releases

Chỉ cần Node.js 20.19+ và npm; không cần Python hay tài khoản GitHub:

```sh
npm ci
npm run dev
```

`postinstall` tự tải đủ 5 ZIP từ release `data-v1.0.0`, kiểm tra dung lượng và SHA256 đã ghim trong `releases/data-v1.0.0.json`, rồi giải nén vào `public/content/` và `public/media/`. Lần đầu tải khoảng **1,95 GB**, nên cần khoảng **5 GB dung lượng trống** cho ZIP, nội dung đã giải nén và dependency; build cần thêm dung lượng cho `dist/`.

Các lần chạy sau kiểm tra toàn bộ danh sách file đã cài và dùng lại dữ liệu local, không cần mạng. Thiếu file sẽ cài lại gói tương ứng từ cache có checksum hợp lệ. Khi mạng ngắt, chạy lại `npm run data:setup`: gói đã xong được giữ, ZIP đang tải có đuôi `.part` được tải tiếp nếu máy chủ hỗ trợ Range. File không khớp checksum sẽ không được giải nén. Cache ZIP nằm ở `packages/`; trạng thái file đã cài nằm trong `cache/installed-learning-data.json`.

```sh
npm run data:setup              # Cài bổ sung hoặc tiếp tục sau lỗi mạng
npm run data:setup -- --repair  # Giải nén lại toàn bộ từ ZIP đã kiểm tra
```

`npm run dev` và `npm run build` cũng chạy kiểm tra/cài data trước khi thực thi. Bộ cài báo lỗi và dừng nếu tải hoặc giải nén thất bại; lệnh chạy lại được in trong terminal. ZIP chỉ được ghi vào hai thư mục nội dung, không được ghi đè mã nguồn. Dữ liệu lớn và trạng thái cài đặt vẫn được Git bỏ qua.

CI chỉ chạy test mã nguồn có thể dùng `npm ci --ignore-scripts`. Nếu muốn bỏ qua cả hook khi dev/build cho công việc không cần data, đặt biến môi trường `LINGO_SKIP_DATA=1`; chạy lại `npm run data:setup` khi cần thư viện đầy đủ.

### Tạo lại từ các nguồn gốc

Cần Python 3.10+ và Node.js 20+. Bộ tải Python chỉ dùng thư viện chuẩn; bộ đọc JavaScript dùng parser Rollup đã có trong dependency của Vite. Mã JavaScript tải từ nguồn được phân tích thành dữ liệu, không được thực thi.

```sh
npm ci
npm run data:fetch
npm run data:fetch:video
npm run data:import
npm run data:validate
npm run dev
```

`data:fetch` lấy snapshot của cả 9 repo và 6 nguồn web/dump. Chạy lại sẽ dùng các file tải hoàn tất và thử lại nguồn lỗi. Commit đã tải được ghim ở `.snapshot.json` của mỗi repo; để chủ động lấy phiên bản mới, đặt snapshot mới trong thư mục riêng trước khi chuyển đổi, thay vì xóa bản đang dùng.

`data:fetch:video` lấy một video chính 240p cho mỗi bài trong 52 bài VOA. Audio và tài liệu PDF lấy từ các liên kết chính thức trong bài. Video YouTube bên thứ ba nhúng trong giáo trình ESOL được giữ dưới dạng tham chiếu, không được sao chép sang giấy phép nội dung gốc.

Tatoeba được tải dưới dạng câu tiếng Anh, tiếng Việt kèm tên người đóng góp và bảng liên kết. Bộ chuyển đổi giữ các cặp Anh–Việt trực tiếp và URL gốc để ghi nguồn. Audio Tatoeba cần chọn giấy phép từng người đóng góp nên không thuộc gói thu thập này.

ESOL có bản xuất XML/EPUB/PDF công khai; khi trang Pressbooks từ chối truy cập, bộ chuyển đổi dùng các chương trong XML thay cho việc bỏ toàn bộ nguồn. Link trang lỗi được giữ trong báo cáo. LibreLingo là nguồn tham khảo cấu trúc khóa học; không mặc định tải mọi khóa của mọi ngôn ngữ bên ngoài repo nền tảng.

## Dữ liệu trong ứng dụng

- Bộ từ Word Atlas và TOEIC được nạp thêm sau khi mở ứng dụng. Các từ và ID cũ được giữ để bảo toàn tiến độ.
- Kho tra cứu đầy đủ tải chỉ mục khi mở trang Tra từ; định nghĩa chi tiết chia thành 256 mảnh, chỉ tải mảnh cần đọc. Có bổ sung ví dụ Anh–Việt Tatoeba và nghĩa/đồng nghĩa WordNet với nguồn riêng.
- Lộ trình cơ bản có 8 chặng, 32 bài. Câu tiếng Việt và mẫu câu ngắn trong `src/platform/curriculum.js` được biên soạn cho dự án dựa trên trình tự chủ đề của giáo trình mở.
- Bài học gồm chọn nghĩa, nhập từ, điền từ vào câu và sắp xếp câu; các ID tiến độ đã lưu được giữ lại.
- Phòng luyện đề tách biệt với tiến độ lộ trình. Câu khách quan được chấm bằng đáp án, câu sai được lưu để ôn lại. Viết/Nói lưu bản nháp, không tự suy ra band hay điểm thi.
- Nội dung do AI/cộng đồng tạo được giữ trạng thái nguồn, không được gắn nhãn là đề chính thức hay đáp án đã duyệt độc lập.
- Các dạng nhiều ô trả lời hoặc thiếu dữ kiện chưa hỗ trợ được giữ trong dữ liệu gốc và báo cáo loại, thay vì chấm bằng quy tắc sai.
- Trang Nguồn học liệu trong ứng dụng hiển thị giấy phép và thông báo bản quyền từ các nguồn tải về.

## Đóng gói GitHub Releases

```sh
npm run data:pack
```

Mặc định mỗi gói ZIP chứa tối đa khoảng 500 MB dữ liệu đầu vào, giữ cả cấu trúc `public/content/` và `public/media/`. `data/packages/manifest.json` ghi tên gói, số byte, số file và checksum. Có thể đổi kích thước bằng `npm run data:pack -- --max-mb 1000`.

Sau khi tải gói từ Release về, cài bằng:

```sh
python scripts/install_content_pack.py path/to/learning-data-001.zip --sha256 CHECKSUM_TRONG_MANIFEST
```

Bộ cài kiểm tra checksum và đường dẫn toàn bộ ZIP trước khi ghi, chỉ cho phép cài vào `public/content/` và `public/media/`. Chạy lần lượt với từng gói. Mã nguồn, tài liệu, nguồn dữ liệu và công cụ tải/import được đưa vào Git; snapshot và media lớn lưu bằng các gói Release.

Việc tạo ZIP thực hiện cục bộ. Release của bộ dữ liệu này: https://github.com/hoanganhIT04/space-vocabulary/releases/tag/data-v1.0.0 . Manifest và checksum đính kèm Release dùng để kiểm tra các gói tải xuống; không có thông tin đăng nhập trong manifest.


## Snapshot đã chuẩn bị ngày 16/12/2026

- 15/15 nguồn đã tải; 52/52 video chính VOA.
- 125.053 mục từ tra cứu; 8.322 mục từ theo hướng học; 23.277 cặp câu Anh–Việt.
- 2.142 câu hỏi khách quan; 382 đề Viết/Nói; 161 bài giáo trình.
- 49 bản ghi chưa hỗ trợ được giữ trong `processed/rejected.json`.
- `raw/` khoảng 3,40 GB; `cache/` khoảng 1,44 GB; bản phục vụ ứng dụng trong `public/` khoảng 2,10 GB.
- Đã tạo 5 gói Release, tổng 1.954.655.288 byte (khoảng 1,95 GB). Gói lớn nhất khoảng 505 MB, nằm dưới giới hạn 2 GiB/file.
- Thư mục `data/` gồm cả nguồn, cache, dữ liệu trung gian và ZIP nên tổng dung lượng khoảng 6,9 GB; bản `public/` và `dist/` là các bản phục vụ/chạy ứng dụng riêng.

Các số trên là dung lượng file, chưa cộng phần dư do hệ thống file. Manifest trong `packages/` là thông tin chính xác cho các ZIP hiện có.
