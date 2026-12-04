/* Đọc tên khách từ link: ?to=<tên đã mã hoá>. Trả "" nếu không có tên hợp lệ.
   Chỉ gán kết quả bằng textContent, không dùng innerHTML. */
(function () {
  "use strict";

  var MAX_LEN = 60;

  function getGuestName(search) {
    var raw;
    try {
      raw = new URLSearchParams(search || "").get("to");
    } catch (_) {
      return "";
    }
    if (!raw || raw.indexOf("�") !== -1) return "";
    return Array.from(raw.trim()).slice(0, MAX_LEN).join("").trim();
  }

  if (typeof window !== "undefined") window.getGuestName = getGuestName;
  if (typeof module !== "undefined" && module.exports) module.exports = { getGuestName: getGuestName };
})();
