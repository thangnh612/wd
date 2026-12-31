"use strict";
const test = require("node:test");
const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");

// Link cũ có ?to=<tên khách> vẫn mở được, nhưng trang không đọc phần này
test("trang không đọc tham số trong link", () => {
  const root = path.join(__dirname, "..");
  const files = fs.readdirSync(path.join(root, "js")).map((f) => "js/" + f).concat("index.html");
  for (const f of files) {
    const code = fs.readFileSync(path.join(root, f), "utf8");
    assert.doesNotMatch(code, /location\.(search|href)|document\.URL|getGuestName|[?&]to=/, f);
  }
});
