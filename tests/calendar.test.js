"use strict";
const test = require("node:test");
const assert = require("assert/strict");
const fs = require("fs");
const path = require("path");
global.window = {};
require("../js/config.js");
const { googleUrl, ics } = require("../js/calendar.js");
const ev = window.WEDDING_CONFIG.event;
const unfold = (s) => s.replace(/\r\n /g, "");

test("event starts at 10:30 Vietnam time, written in UTC", () => {
  assert.match(ics(ev), /\r\nDTSTART:20270314T033000Z\r\n/);
  assert.equal(new URL(googleUrl(ev)).searchParams.get("dates"), "20270314T033000Z/20270314T033000Z");
});

test("ics has no end time", () => {
  assert.doesNotMatch(ics(ev), /DTEND|DURATION/);
});

test("title and place survive encoding", () => {
  const q = new URL(googleUrl(ev)).searchParams;
  assert.equal(q.get("text"), ev.title);
  assert.equal(q.get("location"), ev.place);
  assert.ok(unfold(ics(ev)).includes("\r\nSUMMARY:" + ev.title + "\r\n"));
  assert.ok(unfold(ics(ev)).includes("\r\nLOCATION:" + ev.place.replace(/,/g, "\\,") + "\r\n"));
});

test("ics lines end with CRLF and stay within 75 bytes", () => {
  const lines = ics(ev).split("\r\n");
  assert.equal(lines.pop(), "");
  lines.forEach((l) => {
    assert.ok(!/[\r\n]/.test(l));
    assert.ok(Buffer.byteLength(l) <= 75, l);
  });
});

test("assets/thiep-cuoi.ics matches js/config.js (run: node scripts/make-ics.js)", () => {
  assert.equal(fs.readFileSync(path.join(__dirname, "../assets/thiep-cuoi.ics"), "utf8"), ics(ev));
});

test("map link is empty or a valid https URL", () => {
  if (ev.mapUrl) assert.equal(new URL(ev.mapUrl).protocol, "https:");
});
