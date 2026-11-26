/**
 * Nhận phản hồi RSVP từ thiệp cưới và ghi vào Google Sheet.
 * Cách cài: xem apps-script/README.md
 */
var SHEET_NAME = "RSVP";

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
    if (sheet.getLastRow() === 0) {
      sheet.appendRow(["Thời gian", "Họ và tên", "Tham dự", "Số người"]);
    }
    var p = (e && e.parameter) || {};
    // Chặn công thức bảng tính: thêm dấu ' phía trước, không xoá ký tự nào
    var clean = function (v, max) {
      var s = String(v || "").slice(0, max);
      return /^[=+\-@]/.test(s) ? "'" + s : s;
    };
    sheet.appendRow([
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
