// Cấu hình thiệp cưới — chỉnh tại đây, không cần sửa code khác.
window.WEDDING_CONFIG = {
  // Thời điểm đồng hồ đếm ngược hướng tới (giờ Việt Nam, +07:00)
  weddingDate: "2027-03-14T11:00:00+07:00",

  // URL Web App của Google Apps Script (xem apps-script/README.md).
  // Để trống thì form vẫn hiển thị nhưng báo "chưa cấu hình" khi gửi.
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbymRlByeW5UQUw8vCzaXVwihuYVAc3OIsAmGNH4S1JLHhgf87-mdatt2OYoD3D1FGuUYA/exec",

  // Nhạc nền: phát khi khách bấm vào con dấu trên bìa thư.
  // Chép file nhạc của bạn vào đường dẫn này (mp3 nên dưới ~5MB để tải nhanh).
  musicSrc: "assets/audio/music.mp3",
  musicVolume: 0.6, // 0 → 1

  // Hiện tên khách từ link ?to=... (bìa, lời mời, ô họ tên). Đổi thành false để tắt.
  showGuestName: true,

  // Cảnh mở đầu: hai chú mèo kéo cổng hoa trước khi hiện bìa phong bì. Đổi thành false để vào thẳng bìa.
  showIntro: true,

  // Hiệu ứng mở đầu của 4 màn bên trong (js/entrance.js). Đổi thành false để các màn hiện ngay.
  showEntrance: true,

  // Hai búp bê cô dâu, chú rể ở góc trái dưới. Đổi thành false để tắt hẳn.
  showDolls: true,

  // Phần "Một chút nhắn gửi yêu thương" (form lời chúc). Chỉ đổi thành true SAU KHI đã
  // triển khai bản Code.gs mới (xem apps-script/README.md): bản cũ không lưu lời chúc.
  showWishes: false,
};
