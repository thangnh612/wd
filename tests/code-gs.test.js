"use strict";
const test = require("node:test");
const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const CODE = fs.readFileSync(path.join(__dirname, "../apps-script/Code.gs"), "utf8");

// Chạy Code.gs với Google Sheet giả, trả về các tab đã ghi
function run(...posts) {
  const tabs = {};
  const sheet = (name) => ({
    getLastRow: () => tabs[name].length,
    appendRow: (row) => tabs[name].push(Array.from(row)),
  });
  const ctx = vm.createContext({
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { createTextOutput: (t) => t },
    SpreadsheetApp: {
      getActiveSpreadsheet: () => ({
        getSheetByName: (n) => (tabs[n] ? sheet(n) : null),
        insertSheet: (n) => { tabs[n] = []; return sheet(n); },
      }),
    },
  });
  vm.runInContext(CODE, ctx);
  posts.forEach((parameter) => assert.equal(ctx.doPost({ parameter }), "ok"));
  return tabs;
}

test("old RSVP payload still goes to the RSVP tab, unchanged", () => {
  const tabs = run(
    { name: "Anh Minh", attend: "Tham dự", guests: "2" },
    { name: "Chị Lan", attend: "Không tham dự", guests: "0" }
  );
  assert.deepEqual(Object.keys(tabs), ["RSVP"]);
  assert.deepEqual(tabs.RSVP[0], ["Thời gian", "Họ và tên", "Tham dự", "Số người"]);
  assert.deepEqual(tabs.RSVP[1].slice(1), ["Anh Minh", "Tham dự", 2]);
  assert.deepEqual(tabs.RSVP[2].slice(1), ["Chị Lan", "Không tham dự", 0]);
});

test("type=wish goes to its own tab", () => {
  const tabs = run({ type: "wish", name: "Anh Minh", wish: "Chúc hai bạn\nhạnh phúc", note: "" });
  assert.deepEqual(Object.keys(tabs), ["Lời chúc"]);
  assert.deepEqual(tabs["Lời chúc"][0], ["Thời gian", "Họ và tên", "Lời chúc", "Thắc mắc / lưu ý"]);
  assert.deepEqual(tabs["Lời chúc"][1].slice(1), ["Anh Minh", "Chúc hai bạn\nhạnh phúc", ""]);
});

test("formulas are neutralised in both tabs", () => {
  const tabs = run({ name: "=1+1", attend: "Tham dự", guests: "1" }, { type: "wish", name: "@x", wish: "=A1", note: "+1" });
  assert.equal(tabs.RSVP[1][1], "'=1+1");
  assert.deepEqual(tabs["Lời chúc"][1].slice(1), ["'@x", "'=A1", "'+1"]);
});

test("form maxlength matches what Code.gs keeps", () => {
  const html = fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  const lens = [...html.matchAll(/<textarea[^>]*maxlength="(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual(lens, [1000, 1000]);
  const tabs = run({ type: "wish", name: "a", wish: "x".repeat(1200), note: "" });
  assert.equal(tabs["Lời chúc"][1][2].length, 1000);
});
