/**
 * Nhận phản hồi từ thiệp cưới và ghi vào Google Sheet:
 *   - xác nhận tham dự (không có type) → tab "RSVP"
 *   - lời chúc (type=wish)             → tab "Lời chúc"
 * Cách cài: xem apps-script/README.md
 */
var SHEET_NAME = "RSVP";
var WISH_SHEET_NAME = "Lời chúc";

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var p = (e && e.parameter) || {};
    // Chặn công thức bảng tính: thêm dấu ' phía trước, không xoá ký tự nào
    var clean = function (v, max) {
      var s = String(v || "").slice(0, max);
      return /^[=+\-@]/.test(s) ? "'" + s : s;
    };
    var open = function (name, header) {
      var sheet = ss.getSheetByName(name) || ss.insertSheet(name);
      if (sheet.getLastRow() === 0) sheet.appendRow(header);
      return sheet;
    };

    if (p.type === "wish") {
      // 1000 ký tự: bằng maxlength của form trong index.html
      open(WISH_SHEET_NAME, ["Thời gian", "Họ và tên", "Lời chúc", "Thắc mắc / lưu ý"]).appendRow([
        new Date(),
        clean(p.name, 80),
        clean(p.wish, 1000),
        clean(p.note, 1000),
      ]);
      return ContentService.createTextOutput("ok");
    }

    open(SHEET_NAME, ["Thời gian", "Họ và tên", "Tham dự", "Số người"]).appendRow([
      new Date(),
      clean(p.name, 80),
      clean(p.attend, 20),
      Math.max(0, Math.min(20, parseInt(p.guests, 10) || 0)),
    ]);
    return ContentService.createTextOutput("ok");
  } finally {
    lock.releaseLock();
  }
}
