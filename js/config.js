// Cấu hình thiệp cưới — chỉnh tại đây, không cần sửa code khác.
window.WEDDING_CONFIG = {
  // Thời điểm đồng hồ đếm ngược hướng tới (giờ Việt Nam, +07:00)
  weddingDate: "2027-03-14T11:00:00+07:00",

  // Ba nút trong thiệp mời ở màn Buổi tiệc
  event: {
    // Nút "Thêm vào lịch". Đổi title, start hoặc place thì chạy lại: node scripts/make-ics.js
    title: "Lễ cưới Hong Thang & Phuong Chi",
    start: "2027-03-14T10:30:00+07:00", // giờ đón khách, giờ Việt Nam
    place: "Trung tâm Hội nghị & Tiệc cưới De Valis, 187-189 Nguyễn Chí Thanh, Long Kim, Hòa Thành, Tây Ninh",
    // Nút "Chỉ đường": dán link chia sẻ từ Google Maps vào đây nếu muốn đổi. Để trống thì ẩn nút
    mapUrl: "https://www.google.com/maps/search/?api=1&query=Trung%20t%C3%A2m%20H%E1%BB%99i%20ngh%E1%BB%8B%20%26%20Ti%E1%BB%87c%20c%C6%B0%E1%BB%9Bi%20De%20Valis%2C%20187-189%20Nguy%E1%BB%85n%20Ch%C3%AD%20Thanh%2C%20Long%20Kim%2C%20H%C3%B2a%20Th%C3%A0nh%2C%20T%C3%A2y%20Ninh",
  },

  // URL Web App của Google Apps Script (xem apps-script/README.md).
  // Để trống thì form vẫn hiển thị nhưng báo "chưa cấu hình" khi gửi.
  rsvpEndpoint: "https://script.google.com/macros/s/AKfycbymRlByeW5UQUw8vCzaXVwihuYVAc3OIsAmGNH4S1JLHhgf87-mdatt2OYoD3D1FGuUYA/exec",

  // Nhạc nền: phát khi khách bấm vào con dấu trên bìa thư.
  // Chép file nhạc của bạn vào đường dẫn này (mp3 nên dưới ~5MB để tải nhanh).
  musicSrc: "assets/audio/music.mp3",
  musicVolume: 0.6, // 0 → 1

  // Hiện tên khách từ link ?to=... (bìa, lời mời, ô họ tên). Đổi thành false để tắt.
  showGuestName: true,

  // Cảnh mở đầu: cổng hoa tự mở, tranh Tây Ninh, chữ TC và tên trước khi hiện bìa phong bì. Đổi thành false để vào thẳng bìa.
  showIntro: true,

  // Hiệu ứng mở đầu của 4 màn bên trong (js/entrance.js). Đổi thành false để các màn hiện ngay.
  showEntrance: true,

  // Hai búp bê cô dâu, chú rể ở góc trái dưới. Đổi thành false để tắt hẳn.
  showDolls: true,

  // Phần "Một chút nhắn gửi yêu thương" (form lời chúc). Chỉ đổi thành true SAU KHI đã
  // triển khai bản Code.gs mới (xem apps-script/README.md): bản cũ không lưu lời chúc.
  showWishes: false,
};
