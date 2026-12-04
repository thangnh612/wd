# Thiệp cưới Hong Thang & Phuong Chi

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) dựng lại từ thiết kế Canva "PC+HT 17/11" (khổ 1366px).

## Chạy thử trên máy

```powershell
python -m http.server 5173 --directory C:\Program1\WD
```

Mở http://localhost:5173. Thêm `#noi-dung` vào cuối URL để bỏ qua trang bìa khi chỉnh sửa.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ nội dung. Phần ảnh dùng toạ độ Canva (đơn vị px của khổ 1366); phần chữ dài dùng bố cục dòng chảy để tự xuống dòng trên điện thoại |
| `css/style.css` | Bố cục, font, hiệu ứng |
| `js/config.js` | **Ngày cưới** và **URL nhận RSVP**: chỉnh ở đây |
| `js/main.js` | Mở thiệp, hiện dần khi cuộn, đếm ngược, gửi form, hiện tên khách |
| `js/guest.js` | Đọc tên khách từ `?to=` trong link |
| `tests/` | Test cho `js/guest.js` (`node --test tests/`) |
| `assets/img/` | Ảnh chụp: cắt từ file gốc theo đúng khung Canva, mỗi ảnh 2 cỡ (`*-s.webp` ≈ 1.3× khổ Canva, `*.webp` ≈ 2×). Trình duyệt tự chọn cỡ theo màn hình qua `srcset`. Phong bì, chữ lồng, `&`, nhẫn: xuất từ bản sao Canva |
| `apps-script/` | Script Google Sheets nhận RSVP và hướng dẫn cài |
| `_design/` | File export gốc từ Canva để tham chiếu. **Không cần upload khi đăng web** |

## Bố cục theo thiết bị

Thiết kế mới là khổ web (1366px), nên trang phủ kín bề ngang trên mọi màn hình.

| Màn hình | Bố cục |
|---|---|
| Máy tính, tablet (> 700px) | Theo đúng thiết kế Canva, co giãn theo bề ngang |
| Điện thoại (≤ 700px) | Phần ảnh chỉ lấy vùng giữa khổ 1366 để ảnh to hơn (`--cx`, `--cw` trên từng `section`). Chữ nhỏ được giữ ở cỡ tối thiểu 12px và tự xuống dòng |

Trang bìa: ảnh phủ kín màn hình, phong bì được đặt theo đúng vị trí trên ảnh dù ảnh bị cắt.

## Link riêng cho từng khách

> **Đang tạm tắt:** `showGuestName: false` trong `js/config.js`. Đổi thành `true` để bật lại.

Thêm `?to=<tên khách>` vào link thì tên hiện ở 3 chỗ:
- trang bìa, dạng "Kính gửi …": phía trên phong bì, hoặc viết lên phong bì (dưới con dấu) khi màn hình rộng không đủ chỗ
- trên đường kẻ đứt sau "Trân trọng kính mời:"
- điền sẵn trong ô họ tên của form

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

## Ảnh gốc dùng cho từng khung

File gốc nằm trong `_design/goc/` (không đưa lên git).

| Khung | File gốc |
|---|---|
| `cover` (bìa) | NHT_8247 |
| `s1-hero` (cầu thang, đèn chùm) | NHT_8507 |
| `s3-oval` (cửa sổ) | NHT_8143 |
| `s4-date` (hành lang) | NHT_7932 |
| `s5-door` (khung cửa, giơ hoa) | NHT_8207 |
| `s6-1` … `s6-4` (album) | NHT_8157, NHT_8522, NHT_8237, NHT_8224 |

## Nhạc nền

1. Chép file nhạc vào `assets/audio/music.mp3`. Nên nén dưới ~5MB, 128kbps là đủ.
2. Đổi đường dẫn hoặc âm lượng (0 → 1) bằng `musicSrc` và `musicVolume` trong `js/config.js`.

Cách hoạt động:
- Nhạc bắt đầu khi khách bấm con dấu, âm lượng tăng dần trong 1.5s và lặp lại liên tục.
- Nút tròn góc dưới phải dùng để tắt/bật.
- Nhạc tự dừng khi khách chuyển tab hoặc khoá màn hình, và phát lại khi quay về.
- Nếu không tìm thấy file nhạc, nút tự ẩn và trang vẫn chạy bình thường.
- Mở bằng `#noi-dung` thì nhạc không tự phát: trình duyệt chỉ cho phát sau khi khách bấm.

## Hiệu ứng

| Hiệu ứng | Nguồn |
|---|---|
| Chữ lồng TC trên dấu sáp "đập" (scale 0.85 ↔ 1.15, chu kỳ ~0.9s) | Đo từ bản xem trước Canva của thiết kế trước, giữ nguyên cho thiết kế mới (chưa đo lại) |
| Bấm phong bì thì chuyển sang trang nội dung, nội dung mờ → rõ trong ~1.27s | Đo từ Canva (thiết kế trước) |
| Ảnh zoom 1.15 → 1 | Tỉ lệ đo từ Canva (thiết kế trước). Thời lượng 2.4s là ước lượng |
| Chữ và khối mờ → rõ lần lượt khi cuộn tới | Ước lượng |
| Phong bì phóng nhẹ rồi nhấc lên, mờ dần khi bấm; bìa mờ dần | Thêm mới |
| Số đếm ngược "rơi" nhẹ khi đổi giá trị, hover/active trên nút và lựa chọn | Thêm mới |

Font: Canva không cho đọc tên font, nên đây là font Google gần giống nhất: Bodoni Moda (chỉ dùng cho chữ không dấu), Pinyon Script (tên viết tay), Cormorant Garamond, Playfair Display, Montserrat, Space Grotesk, Lora, Merriweather.

Người dùng bật "giảm chuyển động" trong hệ điều hành sẽ không thấy animation.

## Đăng web

Web đang chạy trên Cloudflare Worker `wd`: https://wd.tc626.workers.dev

- Worker đã nối với repo GitHub `thangnh612/wd`. Mỗi lần push lên `main`, Cloudflare tự chạy `npx wrangler deploy`.
- Cấu hình deploy nằm trong `wrangler.jsonc`.
- `.assetsignore` liệt kê các file không đưa lên web: README, docs, tests, apps-script.
- Xem tiến trình build trong Cloudflare: Workers & Pages → `wd` → Deployments.

Thẻ `og:image` đang là đường dẫn tương đối. Sau khi có domain, đổi thành URL đầy đủ để Zalo/Facebook hiện ảnh xem trước.
