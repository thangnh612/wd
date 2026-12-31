"use strict";
const test = require("node:test");
const assert = require("assert/strict");
const { pageAt, resting, settled, advance, shape } = require("../js/album.js");
const N = 8, FRAME = 16.7 / 900;

// Chạy tới khi mọi tờ nằm yên. curAt(khung): trang đang xem ở khung hình đó
function play(p, curAt, dt = FRAME) {
  for (let i = 0; i < 2000; i++) {
    const cur = curAt(i);
    if (i > 100 && settled(p, cur)) return { p, frames: i };
    const next = advance(p, cur, dt);
    next.forEach((x, k) => {
      assert.ok(x >= 0 && x <= 1);
      assert.ok(Math.abs(x - p[k]) <= dt + 1e-9, "tờ giấy không nhảy cóc");
      if (k) assert.ok(next[k - 1] >= x, "tờ sau không vượt tờ trước");
    });
    p = next;
  }
  assert.fail("bị kẹt giữa lượt lật");
}

test("vị trí cuộn ra số trang", () => {
  assert.deepEqual([0, 149, 150, 300, 449, 451, 2100].map((y) => pageAt(y, 300, N)), [0, 0, 1, 1, 1, 2, 7]);
  assert.equal(pageAt(-80, 300, N), 0); // iOS kéo quá mép trên
  assert.equal(pageAt(9999, 300, N), 7); // đang ở cụm phong bì
  assert.equal(pageAt(0, 0, N), 0);
  [320, 438.24, 557.04].forEach((step) => {
    for (let i = 0; i < N; i++) assert.equal(pageAt(Math.round(i * step), step, N), i);
  });
});

test("một lượt lật mất 900ms", () => {
  let p = resting(0, N), ms = 0;
  while (!settled(p, 1)) { p = advance(p, 1, 10 / 900); ms += 10; }
  assert.ok(Math.abs(ms - 900) <= 10, ms + "ms");
});

test("lật dồn nhiều trang, cả hai chiều, đều tới đúng trang", () => {
  assert.deepEqual(play(resting(0, N), () => 7).p, resting(7, N));
  assert.deepEqual(play(resting(7, N), () => 0).p, resting(0, N));
});

test("đổi chiều ở bất kỳ lúc nào cũng không kẹt", () => {
  for (let at = 1; at < 100; at += 3) {
    assert.deepEqual(play(resting(0, N), (i) => (i < at ? 6 : 2)).p, resting(2, N));
    assert.deepEqual(play(resting(7, N), (i) => (i < at ? 1 : i < at + 9 ? 5 : 3)).p, resting(3, N));
  }
});

test("tờ giấy đi từ 0 tới 140 độ, cong nhất ở giữa", () => {
  assert.deepEqual(shape(0), { turn: 0, fold: 0 });
  assert.ok(Math.abs(shape(1).turn - 140) < 1e-9 && Math.abs(shape(1).fold) < 1e-9);
  const mid = shape(.45).fold;
  assert.ok(mid > shape(.1).fold && mid > shape(.85).fold);
  for (let q = 0, last = 0; q <= 1; q += .01) {
    const t = shape(q).turn;
    assert.ok(t >= last - 1e-9);
    last = t;
  }
});
