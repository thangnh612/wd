"use strict";
const test = require("node:test");
const assert = require("assert/strict");
const { getGuestName } = require("../js/guest.js");

test("decodes Vietnamese name with literal &", () => {
  assert.equal(getGuestName("?to=Anh%20Minh%20%26%20gia%20%C4%91%C3%ACnh"), "Anh Minh & gia đình");
});

test("treats + as a space", () => {
  assert.equal(getGuestName("?to=Ch%E1%BB%8B+Lan"), "Chị Lan");
});

test("returns empty string when there is no query", () => {
  assert.equal(getGuestName(""), "");
});

test("returns empty string for empty to=", () => {
  assert.equal(getGuestName("?to="), "");
});

test("returns empty string for whitespace-only name", () => {
  assert.equal(getGuestName("?to=%20%20"), "");
});

test("returns empty string for malformed percent-encoding without throwing", () => {
  assert.equal(getGuestName("?to=%E0%A4%A"), "");
});

test("returns HTML as raw text (caller must use textContent)", () => {
  assert.equal(getGuestName("?to=" + encodeURIComponent("<b>x</b>")), "<b>x</b>");
});

test("cuts to 60 code points without splitting a character", () => {
  const r = getGuestName("?to=" + encodeURIComponent("ệ".repeat(70)));
  assert.equal(r.length, 60);
  assert.equal(r, "ệ".repeat(60));
});

test("normalizes combining marks to NFC before cutting", () => {
  const nfd = "ệ".normalize("NFD"); // 3 code points
  // Without NFC: 91 code points, cut to 60 → last letter becomes "ẹ"
  const r = getGuestName("?to=" + encodeURIComponent("a" + nfd.repeat(30)));
  assert.equal(r, "a" + "ệ".repeat(30));
});

test("trims trailing space left by the 60-character cut", () => {
  const r = getGuestName("?to=" + encodeURIComponent("x".repeat(59) + " y"));
  assert.equal(r, "x".repeat(59));
});
