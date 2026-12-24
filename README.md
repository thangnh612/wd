# Thiệp cưới Hong Thang & Phuong Chi

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) dựng theo thiết kế Canva "CHITHANG_THIEP ONLINE" (5 trang, khổ 1366px). Tiệc cưới 14.03.2027 tại Tây Ninh.

## Chạy thử trên máy

```powershell
# chạy trong thư mục gốc của repo
python -m http.server 5173
```

Mở http://localhost:5173. Thêm hash ở bảng dưới vào cuối URL để mở thẳng một màn, bỏ qua bìa.

## Các màn

Tất cả nằm trong một `index.html`. Đổi màn bằng hash nên nhạc không ngắt và `?to=` không mất.

| Hash | Màn |
|---|---|
| (không có) | Bìa |
| `#trang-chinh`, `#noi-dung` | Trang chính |
| `#buoi-tiec` | Save the date, timeline, dress code, xác nhận tham dự, lời chúc |
| `#chuyen-tinh` | Our Love Story (trái tim 21 ảnh) |
| `#album` | Album 20 ảnh, chia hai chương |

Cụm phong bì có 3 liên kết ở cuối trang là một khối dùng chung cho cả 4 màn.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ nội dung |
| `css/style.css` | Bố cục, font, hiệu ứng |
| `js/config.js` | **Ngày cưới**, **URL nhận form**, nhạc, bật/tắt tên khách và lời chúc: chỉnh ở đây |
| `js/main.js` | Mở thiệp, chuyển màn, nhạc, đếm ngược, xem ảnh lớn, gửi form |
| `js/dolls.js` | Hai búp bê ở góc trái dưới: tư thế, động tác, lúc nào ló đầu hoặc ẩn |
| `js/guest.js` | Đọc tên khách từ `?to=` trong link |
| `tests/` | Test cho `js/guest.js` và `apps-script/Code.gs` (`node --test tests/`) |
| `assets/img/` | Ảnh web đã nén. `*-s.webp`: cỡ nhỏ cho điện thoại; `*-l.webp`: cỡ lớn, chỉ tải khi khách bấm xem ảnh; `album-*-m.webp`, `album-*-x.webp`: cỡ cho ô ảnh lớn của Album trên màn nét cao |
| `apps-script/` | Script Google Sheets nhận form và hướng dẫn cài |
| `resources/` | Ảnh gốc và file thiết kế, chỉ để trên máy, không đưa lên git hay web |

## Bố cục theo thiết bị

`--u` trong CSS là 1px của khổ Canva 1366px, co giãn theo bề ngang và ngừng phóng to từ 1640px.

| Màn hình | Bố cục |
|---|---|
| > 700px | Theo thiết kế Canva |
| ≤ 700px | Cụm phong bì xếp dọc, hoa và bàn tiệc nằm dưới timeline, album: một ảnh rộng rồi một cặp ảnh nhỏ, lặp lại |
| Màn hình dọc | Bìa dùng ảnh cắt riêng (`cover-p.webp`): thấy núi và tháp, phong bì nằm ở phần trời |

## Album

| Phần | Ảnh (`album-NN`) | Bố cục trên máy tính |
|---|---|---|
| Mở đầu | 01 | Ảnh ngang |
| Chương 1 "Áo dài và nắng cũ" | 02–10 | 02 lớn bên trái cạnh 03, 04 · hàng 05–07 · 08 ngang cạnh 09, 10 |
| Dải nghỉ | | Thang & Chi · 14.03.2027 |
| Chương 2 "Váy trắng và hoa hồng tím" | 11–19 | 11 lớn bên phải cạnh 12, 13 · hàng 14–16 · 17 lớn bên phải cạnh 18, 19 |
| Ảnh kết | 20 | Ảnh ngang |

- Mỗi cụm `.trio` trong `index.html` có đúng 3 ảnh; ảnh đầu là ảnh rộng trên điện thoại. Xem ảnh lớn đi theo thứ tự nhìn thấy trên trang, qua cả hai chương.
- Bề rộng các cỡ: ô thường `-s` 400, không hậu tố 720, `-m` 1120, `-x` 1600. Ảnh ngang 08, 20: 640, 1120, `-x` 1600; ảnh 01: 800, 1400, `-x` 2400. `-l` là ảnh đủ khung, cạnh dài 1600.
- Tên chương sửa ở `.chap-t`. Chữ ă, đ, ĩ, ũ, ơ, ư viết thẳng ở đây làm trang tải thêm khoảng 170KB font; chữ "cũ" đang viết là `cu&#771;` để tránh việc này.

## Form lời chúc

Đang tắt (`showWishes: false`). Chỉ bật sau khi triển khai bản `Code.gs` mới, xem `apps-script/README.md`. Với bản cũ, lời chúc bị mất mà khách vẫn thấy báo thành công.

## Link riêng cho từng khách

> Bật/tắt bằng `showGuestName` trong `js/config.js` (`true` = hiện tên, `false` = tắt).

Thêm `?to=<tên khách>` vào link thì tên hiện ở:
- trang bìa, dạng "Kính gửi …", phía trên phong bì
- trên đường kẻ đứt sau "Trân trọng kính mời:"
- ô họ tên của form xác nhận và form lời chúc (điền sẵn)

Link không có `?to=` thì trang giữ nguyên như cũ.

Tạo link hàng loạt bằng Google Sheet:

| | A | B |
|---|---|---|
| 1 | Tên khách | Link |
| 2 | Anh Minh & gia đình | `="https://wd.tc626.workers.dev/?to="&ENCODEURL(A2)` |

Kéo công thức ở cột B xuống cho các dòng tiếp theo.

Lưu ý:
- Tên tối đa 60 ký tự. Phần dư sẽ bị cắt, kể cả cắt giữa một từ, nên hãy viết tên ngắn gọn.
- Đổi domain thì sửa phần `https://wd.tc626.workers.dev/` trong công thức.
- Ảnh xem trước khi gửi qua Zalo/Facebook giống nhau cho mọi link. Tên chỉ hiện khi khách mở thiệp.
- Test của hàm đọc tên: `node --test tests/` (cần Node 16.17 trở lên).

## Búp bê cô dâu, chú rể

Tắt hẳn: `showDolls: false` trong `js/config.js`.

| Lúc nào | Búp bê làm gì |
|---|---|
| Vừa mở phong bì | Ló lên, vẫy tay, bóng thoại "Chào <tên khách>!" hoặc "Chào bạn!" |
| Vào Thông tin buổi tiệc | Chú rể chỉ tay, cô dâu nhìn theo và gật, "Hẹn bạn 14.03 nhé!" (ngày lấy từ `weddingDate`) |
| Vào Our Love Story | Nghiêng đầu vào nhau, trái tim bay |
| Vào Album | Tạo dáng, đèn flash nháy một lần, "Cười lên nào!" |
| Gửi form xong | Tham dự: nhảy và tung hoa. Không tham dự: cúi chào cảm ơn. Gửi lỗi: không làm gì |
| Khách chạm vào | Hôn gió |

- Điện thoại: cuộn trang thì chỉ ló đầu; chỗ dừng có chữ hay liên kết bên dưới thì lặn hẳn. Đang nhập form hoặc xem ảnh lớn thì ẩn.
- Nút × ẩn búp bê, trình duyệt nhớ lựa chọn này (`dolls-hidden` trong localStorage). Nút "Hiện lại búp bê" khi đó nằm cuối trang.
- `assets/img/dolls.webp` gộp mọi lớp ảnh (đầu, thân, tay, hoa, trái tim). Vị trí từng lớp nằm trong bảng `ART`; đổi ảnh thì phải sửa bảng này. Ảnh chỉ tải sau khi khách mở thiệp.

## Nguồn ảnh

| Ảnh | Nguồn |
|---|---|
| Hoa, phong bì, khung, mèo, bàn tiệc, nền, tranh bìa | Xuất từ PDF của Canva kèm lớp trong suốt |
| `love-01` … `love-21` | `resources/Love story imgs`, cắt theo khung Canva |
| `album-01` … `album-20` | `resources/Ảnh cưới`, theo thứ tự: NHT_8224, 7921, 8157, 8237, 8507, 8143, (giày cưới), 8247, 7932, 8207, 8953, 9303, 9071, 8970, 9171, 9052, 9049, 9258, 8949, 9155. Ảnh giày cưới (07) lấy từ PDF của Canva vì không có ảnh gốc |

## Nhạc nền

1. Chép file nhạc vào `assets/audio/music.mp3`. Nên nén dưới ~5MB, 128kbps là đủ.
2. Đổi đường dẫn hoặc âm lượng (0 → 1) bằng `musicSrc` và `musicVolume` trong `js/config.js`.

Cách hoạt động:
- Nhạc bắt đầu khi khách bấm con dấu, âm lượng tăng dần trong 1.5s và lặp lại liên tục.
- Nút tròn góc dưới phải dùng để tắt/bật.
- Nhạc tự dừng khi khách chuyển tab hoặc khoá màn hình, và phát lại khi quay về.
- Nếu không tìm thấy file nhạc, nút tự ẩn và trang vẫn chạy bình thường.
- Mở thẳng một màn bằng hash thì nhạc không tự phát: trình duyệt chỉ cho phát sau khi khách bấm.

## Hiệu ứng

- Chữ lồng TC trên dấu sáp "đập" nhẹ; bấm phong bì thì phong bì nhấc lên và bìa mờ dần.
- Chữ và khối hiện dần khi cuộn tới; đổi màn thì mờ → rõ.
- Số đếm ngược "rơi" nhẹ khi đổi giá trị.
- Rê chuột hoặc Tab tới một thẻ trong cụm phong bì: thẻ phóng to, nhấc lên (thẻ "Thông tin buổi tiệc" rút lên khỏi phong bì), hoa đung đưa, phần còn lại nhạt đi. Độ nhấc, nghiêng, phóng là `--lift`, `--tilt`, `--grow` ở `.c-env`, `.c-pink`, `.c-green` trong `css/style.css`. Màn cảm ứng: thẻ lún xuống khi chạm.

Font Google thay cho font trả phí của Canva: Noto Serif Display (tiêu đề), Noto Serif (đoạn văn), Montserrat, Ysabeau, Space Grotesk, Italianno, Pinyon Script. Tất cả có đủ dấu tiếng Việt.

Người dùng bật "giảm chuyển động" trong hệ điều hành sẽ không thấy animation.

## Đăng web

Web đang chạy trên Cloudflare Worker `wd`: https://wd.tc626.workers.dev

- Worker đã nối với repo GitHub `thangnh612/wd`. Mỗi lần push lên `main`, Cloudflare tự chạy `npx wrangler deploy`.
- Cấu hình deploy nằm trong `wrangler.jsonc`.
- `.assetsignore` liệt kê các file không đưa lên web: README, docs, tests, apps-script.
- Xem tiến trình build trong Cloudflare: Workers & Pages → `wd` → Deployments.

Thẻ `og:image` đang là đường dẫn tương đối. Sau khi có domain, đổi thành URL đầy đủ để Zalo/Facebook hiện ảnh xem trước.
