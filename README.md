# Thiệp cưới Hong Thang & Phuong Chi

Trang web tĩnh (HTML/CSS/JS thuần, không cần build) dựng lại từ thiết kế Canva "phuong chi".

## Chạy thử trên máy

```powershell
python -m http.server 5173 --directory C:\Program1\WD
```

Mở http://localhost:5173. Thêm `#noi-dung` vào cuối URL để bỏ qua trang bìa khi chỉnh sửa.

## Cấu trúc

| Đường dẫn | Nội dung |
|---|---|
| `index.html` | Toàn bộ nội dung, toạ độ lấy từ Canva (đơn vị px của khổ 1366) |
| `css/style.css` | Bố cục, font, hiệu ứng |
| `js/config.js` | **Ngày cưới** và **URL nhận RSVP**: chỉnh ở đây |
| `js/main.js` | Mở thiệp, hiện dần khi cuộn, đếm ngược, gửi form |
| `assets/img/` | Ảnh xuất từ bản sao Canva (đã xoá chữ) |
| `apps-script/` | Script Google Sheets nhận RSVP và hướng dẫn cài |
| `_design/` | File export gốc từ Canva để tham chiếu. **Không cần upload khi đăng web** |

## Bố cục theo thiết bị

| Màn hình | Bố cục |
|---|---|
| Điện thoại (< 600px) | Một cột theo thiết kế Canva, phủ kín bề ngang |
| Tablet dọc (600px trở lên, màn hình dọc) | Một cột phủ kín bề ngang, tối đa 820px |
| Máy tính, tablet ngang (≥ 900px và màn hình ngang) | Chia đôi: bên trái là khung ảnh cưới cố định, bên phải là cột thiệp (rộng 420–560px) |

Khung ảnh bên trái đổi ảnh theo phần thiệp đang ở giữa màn hình (mờ dần sang ảnh mới, zoom nhẹ). Bên dưới ảnh có tên cô dâu chú rể và ngày cưới.
Đổi ảnh cho từng phần trong mảng `SIDE_PHOTOS` ở `js/main.js`. Điện thoại không tải các ảnh này.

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
| Chữ lồng TC trên con dấu sáp "đập" (scale 0.85 ↔ 1.15, chu kỳ ~0.9s) | Đo từ bản xem trước Canva |
| Bấm con dấu thì chuyển sang trang nội dung, nội dung mờ → rõ trong ~1.27s | Đo từ Canva (một lần fade khi vào trang) |
| Ảnh zoom 1.15 → 1 | Đo được tỉ lệ scale từ Canva. Thời lượng 2.4s là ước lượng |
| Chữ và khối mờ → rõ lần lượt khi cuộn tới | Ước lượng: Canva chỉ đo được một lần fade 1.27s, chưa xác định có chạy theo từng phần tử khi cuộn hay không |
| Dấu sáp "bật" rồi thu nhỏ khi bấm, bìa mờ dần | Thêm mới |
| Số đếm ngược "rơi" nhẹ khi đổi giá trị, hover/active trên nút và lựa chọn | Thêm mới |

Font: Canva không cho đọc tên font, nên đây là font Google gần giống nhất (đều có tiếng Việt): Bodoni Moda, Cormorant Garamond, Playfair Display, Montserrat, Space Grotesk, Lora, Merriweather.

Người dùng bật "giảm chuyển động" trong hệ điều hành sẽ không thấy animation.

## Đăng web

Upload mọi thứ trừ `_design/` lên một host tĩnh bất kỳ (Netlify, Vercel, GitHub Pages, Cloudflare Pages).
Thẻ `og:image` đang là đường dẫn tương đối. Sau khi có domain, đổi thành URL đầy đủ để Zalo/Facebook hiện ảnh xem trước.
