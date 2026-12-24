# Nhận xác nhận tham dự và lời chúc bằng Google Sheets

1. Tạo một Google Sheet mới (ví dụ "RSVP đám cưới").
2. Mở **Tiện ích mở rộng → Apps Script**. Xoá code mẫu, dán toàn bộ nội dung `Code.gs`, bấm **Lưu**.
3. Bấm **Triển khai → Tùy chọn triển khai mới**:
   - Loại: **Ứng dụng web**
   - Thực thi dưới dạng: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
4. Cấp quyền khi Google hỏi, rồi chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/.../exec`).
5. Dán URL đó vào `rsvpEndpoint` trong `js/config.js`.

Mỗi lần khách bấm "Gửi thông tin xác nhận", một dòng mới được thêm vào tab **RSVP**: thời gian, họ tên, tham dự / không, số người.

Lời chúc được ghi vào tab **Lời chúc**: thời gian, họ tên, lời chúc, thắc mắc / lưu ý. Tab tự tạo khi có lời chúc đầu tiên.

## Bật form lời chúc

1. Dán `Code.gs` mới vào Apps Script và triển khai **phiên bản mới** (xem lưu ý bên dưới).
2. Đổi `showWishes` thành `true` trong `js/config.js`.
3. Gửi thử một lời chúc và kiểm tra tab **Lời chúc**.

Làm đúng thứ tự này. Với bản `Code.gs` cũ, lời chúc bị mất mà khách vẫn thấy báo thành công.

Lưu ý: nếu sửa `Code.gs` sau này, phải **Triển khai → Quản lý triển khai → Chỉnh sửa → Phiên bản mới**. URL giữ nguyên.
