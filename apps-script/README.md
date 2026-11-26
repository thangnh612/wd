# Nhận RSVP bằng Google Sheets

1. Tạo một Google Sheet mới (ví dụ "RSVP đám cưới").
2. Mở **Tiện ích mở rộng → Apps Script**. Xoá code mẫu, dán toàn bộ nội dung `Code.gs`, bấm **Lưu**.
3. Bấm **Triển khai → Tùy chọn triển khai mới**:
   - Loại: **Ứng dụng web**
   - Thực thi dưới dạng: **Tôi**
   - Người có quyền truy cập: **Bất kỳ ai**
4. Cấp quyền khi Google hỏi, rồi chép **URL ứng dụng web** (dạng `https://script.google.com/macros/s/.../exec`).
5. Dán URL đó vào `rsvpEndpoint` trong `js/config.js`.

Mỗi lần khách bấm "Gửi thông tin xác nhận", một dòng mới được thêm vào tab **RSVP**: thời gian, họ tên, tham dự / không, số người.

Lưu ý: nếu sửa `Code.gs` sau này, phải **Triển khai → Quản lý triển khai → Chỉnh sửa → Phiên bản mới**. URL giữ nguyên.
