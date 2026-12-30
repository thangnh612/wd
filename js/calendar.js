/* Sự kiện cho nút "Thêm vào lịch", lấy từ mục event trong js/config.js. Chỉ có giờ bắt đầu.
   Giờ ghi theo UTC (đuôi Z) nên điện thoại để múi giờ nào cũng đúng thời điểm. */
(function () {
  "use strict";

  // "2027-03-14T10:30:00+07:00" → "20270314T033000Z"
  function utc(iso) { return new Date(iso).toISOString().replace(/[-:]|\.\d+/g, ""); }

  // Google bắt buộc có mốc kết thúc nên để bằng mốc bắt đầu
  function googleUrl(ev) {
    var at = utc(ev.start);
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(ev.title) +
      "&dates=" + at + "/" + at + "&location=" + encodeURIComponent(ev.place);
  }

  // Nội dung file .ics (RFC 5545): không có DTEND và DURATION
  function ics(ev) {
    function text(s) { return s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n"); }
    // Mỗi dòng tối đa 75 byte, dòng nối bắt đầu bằng dấu cách. Cắt theo ký tự để không vỡ chữ có dấu
    function fold(line) {
      var out = "", size = 0;
      Array.from(line).forEach(function (ch) {
        var n = unescape(encodeURIComponent(ch)).length;
        if (size + n > 75) { out += "\r\n "; size = 1; }
        out += ch;
        size += n;
      });
      return out;
    }
    return [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Thiep cuoi Hong Thang Phuong Chi//VI",
      "BEGIN:VEVENT",
      "UID:tiec-cuoi@wd.tc626.workers.dev",
      "DTSTAMP:20261230T000000Z",
      "DTSTART:" + utc(ev.start),
      "SUMMARY:" + text(ev.title),
      "LOCATION:" + text(ev.place),
      "END:VEVENT",
      "END:VCALENDAR",
      "",
    ].map(fold).join("\r\n");
  }

  var api = { googleUrl: googleUrl, ics: ics };
  if (typeof window !== "undefined") window.weddingCalendar = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
