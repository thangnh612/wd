# Ghi tên khách mời trên thiệp

## Mục đích
Mỗi khách nhận một link riêng. Khi mở link, khách thấy tên mình trên thiệp, giống thiệp in có ghi tên.

## Cách làm đã chọn: tên nằm trong link (cách A)
- Link có dạng `https://demo.tc626.workers.dev/?to=<tên đã mã hoá>`.
- Cách B (mã ngắn, danh sách nằm trong web) bị loại: phải đưa web lên lại mỗi lần thêm khách, và ai cũng xem được toàn bộ danh sách.
- Cách C (mã ngắn, danh sách trong Google Sheet) bị loại: cần cài thêm phần Apps Script, và tên có thể hiện chậm. Có thể làm sau nếu muốn link gọn.

## Tên hiện ở đâu
1. **Trang bìa:** dòng "Kính gửi" và tên khách, đặt ngay trên phong bì, căn giữa.
   - Font: Montserrat cho "Kính gửi", Pinyon Script cho tên.
   - Màu chữ trắng, có bóng mờ để đọc được trên ảnh.
   - (Đây là đề xuất của tôi.)
   - Khi phía trên phong bì không đủ chỗ (màn hình 16:9, điện thoại xoay ngang), tên được viết lên phần trống dưới con dấu, chữ màu nâu #5f4f3c. Bổ sung sau khi review.
   - Tên nằm trong khoảng 74% → 92,5% chiều cao phong bì và được căn giữa trong khoảng đó. Tên dài xuống 2 dòng thì chữ tự thu nhỏ dần, tối đa còn 55% và không nhỏ hơn 12px, để không tràn khỏi đáy phong bì. Bổ sung sau.
2. **Phần lời mời:** tên viết bằng Pinyon Script, nằm ngay trên đường kẻ đứt sau dòng "Trân trọng kính mời:".
3. **Form xác nhận tham dự:** ô "Họ tên" được điền sẵn tên khách. Khách vẫn sửa được.

## Khi link không có tên
Trang giữ nguyên như hiện tại:
- Không có dòng "Kính gửi".
- Đường kẻ đứt để trống.
- Ô họ tên để trống.

## Quy tắc xử lý tên
- Đọc tham số `to` bằng `URLSearchParams`.
- Chuẩn hoá tên về dạng dựng sẵn (NFC) trước khi cắt, để chữ gõ kiểu tổ hợp (Unikey) không bị mất dấu ở chỗ cắt. Bổ sung sau.
- Cắt khoảng trắng hai đầu và giới hạn 60 ký tự. Cắt khoảng trắng thêm một lần sau khi cắt độ dài.
- Gán tên vào trang bằng `textContent`, không dùng `innerHTML`, để không chạy mã lạ trong link.
- Link vẫn kết hợp được với `#noi-dung`.

## Tạo link cho khách
- Danh sách khách nằm trong Google Sheet: cột A là tên, cột B là link.
- Công thức cột B: `="https://demo.tc626.workers.dev/?to="&ENCODEURL(A2)`
- Hướng dẫn được ghi vào README.

## Không làm
- Không cá nhân hoá ảnh xem trước khi chia sẻ qua Zalo/Facebook. Ảnh này là tĩnh, mọi link đều giống nhau.
- Không theo dõi khách nào đã mở thiệp.

## Phần để người làm tự quyết
- Cỡ chữ và khoảng cách cụ thể.
- Hiệu ứng hiện tên: dùng chung kiểu mờ → rõ đang có.
