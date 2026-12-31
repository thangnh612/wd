/* Màn Album: sổ còng 8 trang, lật lên qua còng như lịch treo tường.
   Vị trí cuộn chọn số trang, js/album.js không chặn thao tác cuộn. Đổi số trang thì tờ giấy tự lật trọn một lượt.
   js/main.js gọi albumBook.show(chỗ đang xem) sau khi mở màn, và albumBook.spot() để nhớ chỗ đó cho nút Back.
   Nghe wd:screen, wd:entered, wd:lightbox; phát wd:page khi trang đã nằm yên (js/dolls.js tính lại chỗ đứng). */
(function () {
  "use strict";

  var MS = 900;     // một lượt lật
  var STRIPS = 7;   // số dải của tờ giấy cong
  var LEAD = .22;   // lật nhiều trang liền: tờ trước đi được bao xa thì tờ sau mới theo
  var PEEK_AT = 700, PEEK = .3; // vào Album: bao lâu thì trang 1 hé, hé bao nhiêu

  /* ---------------- Phần tính toán (tests/album.test.js) ----------------
     p[i]: tờ thứ i đã lật bao nhiêu, 0 là nằm yên, 1 là đã qua còng. cur: trang đang xem, tính từ 0 */

  // Vị trí cuộn tính từ đầu sổ → số trang
  function pageAt(y, step, n) { return Math.max(0, Math.min(n - 1, Math.round(y / step) || 0)); }
  function resting(cur, n) {
    for (var i = 0, p = []; i < n; i++) p.push(i < cur ? 1 : 0);
    return p;
  }
  function settled(p, cur) { return p.every(function (x, i) { return x === (i < cur ? 1 : 0); }); }
  // Đi tiếp dt (phần của một lượt lật). Đổi chiều giữa chừng thì mỗi tờ quay lại từ đúng chỗ đang dừng
  function advance(p, cur, dt) {
    return p.map(function (x, i) {
      if (i < cur) return x === 1 || (i > 0 && p[i - 1] < LEAD) ? x : Math.min(1, x + dt);
      return x === 0 || (i < p.length - 1 && p[i + 1] > 1 - LEAD) ? x : Math.max(0, x - dt);
    });
  }
  // Góc của dải trên cùng và góc gập thêm ở mỗi dải sau: cả tờ đi từ 0 tới 140 độ, cong nhất ở giữa
  function shape(q) {
    var bend = 100 * Math.sin(Math.PI * Math.min(1, q * 1.15));
    return { turn: Math.max(0, q * q * (3 - 2 * q) * 140 - bend * .3), fold: bend / STRIPS };
  }

  var api = { pageAt: pageAt, resting: resting, settled: settled, advance: advance, shape: shape };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof document === "undefined") return;

  /* ---------------- Trang và bộ nhớ ---------------- */
  var book = document.getElementById("book");
  if (!book) return;
  var root = document.documentElement;
  var view = book.querySelector(".bk-view"), stack = book.querySelector(".bk-sheets");
  var sheets = [].slice.call(stack.children), n = sheets.length, last = n - 1;
  var prev = book.querySelector(".bk-prev"), next = book.querySelector(".bk-next");
  var count = book.querySelector(".bk-no b");
  var still = window.matchMedia("(prefers-reduced-motion: reduce)");

  var on = false;    // đang ở màn Album
  var held = null;   // đang xem ảnh lớn: chỗ cần giữ
  var cur = 0, p = resting(0, n);
  var shown = -1;    // trang khách bấm và Tab được
  var goal = null;   // trang mà nút hoặc phím đang cuộn tới; "end": đang tới cụm phong bì
  var raf = 0, lastT = 0, peek = 0;
  var goalTimer, buildTimer, peekTimer, loadTimer;
  var box = { w: 0, h: 0, step: 1, book: 0 }; // kích thước lúc tính lần cuối

  book.style.setProperty("--n", n);
  book.style.setProperty("--K", STRIPS);
  // Điểm dừng cho scroll-snap, mỗi trang một điểm
  sheets.forEach(function (s, i) {
    var stop = document.createElement("i");
    stop.className = "bk-stop";
    stop.style.top = "calc(" + i + " * var(--step))";
    book.appendChild(stop);
    s.style.zIndex = n - i;
    s.hidden = true; // trang chưa cần tới thì ẩn hẳn để ảnh khỏi tải
  });
  var stopTwo = book.querySelectorAll(".bk-stop")[1];
  var under = sheets.map(function (s) { return dark(s, "bk-under"); }); // bóng tờ đang lật đổ xuống trang dưới

  function dark(parent, cls) {
    var e = document.createElement("i");
    e.className = cls;
    parent.appendChild(e);
    return e;
  }

  /* ---------------- Vị trí cuộn ---------------- */
  function top() { return book.getBoundingClientRect().top + window.scrollY; }
  function measure() {
    var from = book.getBoundingClientRect(), step = stopTwo.getBoundingClientRect().top - from.top; // có phần lẻ, offsetTop thì làm tròn
    var now = { w: view.offsetWidth, h: view.offsetHeight, step: step || 1, book: from.height };
    var same = now.w === box.w && now.h === box.h && Math.abs(now.step - box.step) < .5;
    box = now;
    return !same;
  }
  // Chỗ đang xem: số trang, thêm below (px tính từ mép dưới của sổ) nếu khách đã cuộn qua trang cuối
  function spot() {
    if (held) return held;
    if (typeof goal === "number") return { page: goal };
    var y = window.scrollY - top();
    return cur === last && y > last * box.step + 4 ? { page: last, below: Math.round(y - box.book) } : { page: cur };
  }
  function spotY(s) {
    return top() + (typeof s.below === "number" ? Math.max(last * box.step, box.book + s.below) : s.page * box.step);
  }
  /* Thanh địa chỉ co giãn cũng phát resize, nhưng sổ tính theo svh và lvh nên kích thước không đổi: không làm gì.
     Đổi thật (xoay máy, đổi bề rộng): cuộn lại về đúng trang, lượt lật đang chạy vẫn chạy tiếp.
     Gọi cả ở đầu sự kiện cuộn, vì sự kiện này có thể tới trước resize */
  var seenSpot = { page: 0 };
  function refit() {
    if (!measure()) return false;
    window.scrollTo(0, spotY(held || seenSpot));
    shed();
    rest();
    return true;
  }

  function sync(jump) {
    if (!on || held) return;
    if (refit()) return;
    var y = window.scrollY - top(), inView = y < box.book;
    root.classList.toggle("at-book", y < last * box.step + 40);
    if (goal === "end") {
      // "Mục khác": đi thẳng tới cụm phong bì, tới nơi mới đổi sang trang cuối chứ không lật dồn cả sổ
      if (y < box.book - 2 && window.scrollY + window.innerHeight < root.scrollHeight - 2) return;
      goal = null;
      jump = true;
    }
    if (typeof goal === "number" && Math.abs(y - goal * box.step) < 2) goal = null; // tới nơi
    var c = pageAt(y, box.step, n), was = cur;
    if (c !== cur || jump) {
      cur = c;
      count.textContent = c + 1;
      prev.setAttribute("aria-disabled", c === 0 ? "true" : "false");
      next.setAttribute("aria-label", c === last ? "Tới mục khác" : "Lật trang sau");
      for (var i = Math.min(was, c); i <= Math.max(was, c); i++) if (!jump || i === c) reveal(i);
      if (jump || !inView || still.matches) settle();
      else {
        reveal(cur + 1); // lật nhanh hơn tải: gọi trang kế luôn. Bình thường nó đã sẵn từ lúc trang trước nằm yên
        run();
      }
    }
    seenSpot = spot();
  }

  /* ---------------- Tải ảnh ----------------
     Trang đang xem tải trước. Tải xong thì tới hai trang sau và một trang trước, để lật tới là có ảnh. */
  function reveal(i) {
    if (!sheets[i] || !sheets[i].hidden) return;
    sheets[i].hidden = false;
    sheets[i].querySelectorAll("img").forEach(function (img) { img.loading = "eager"; });
  }
  function around() {
    clearTimeout(loadTimer);
    var at = cur, imgs = [].slice.call(sheets[at].querySelectorAll("img"));
    var left = imgs.filter(function (img) { return !img.complete; });
    function more() {
      clearTimeout(loadTimer);
      if (on && at === cur) [at + 1, at + 2, at - 1].forEach(reveal);
    }
    if (!left.length) { more(); return; }
    var wait = left.length;
    left.forEach(function (img) {
      ["load", "error"].forEach(function (type) {
        img.addEventListener(type, function () { if (!--wait) more(); }, { once: true });
      });
    });
    loadTimer = setTimeout(more, 1500);
  }

  /* ---------------- Tờ giấy cong ----------------
     STRIPS dải lồng nhau, mỗi dải gập thêm một chút so với dải trên. Kích thước nằm hết trong CSS nên đổi cỡ màn
     không phải dựng lại. Bóng chỉ đổi opacity để trình duyệt khỏi vẽ lại ảnh ở từng khung hình. */
  var curls = [];
  function copyOf(sheet) {
    var c = sheet.querySelector(".bk-cv").cloneNode(true);
    c.querySelectorAll("button").forEach(function (b) {
      var s = document.createElement("span");
      s.className = b.className;
      s.style.cssText = b.style.cssText;
      while (b.firstChild) s.appendChild(b.firstChild);
      b.parentNode.replaceChild(s, b);
    });
    c.querySelectorAll("[tabindex]").forEach(function (e) { e.removeAttribute("tabindex"); });
    var from = sheet.querySelectorAll("img");
    c.querySelectorAll("img").forEach(function (img, i) {
      img.alt = "";
      img.loading = "eager";
      img.decoding = "sync";
      if (!from[i].currentSrc) return;
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      img.src = from[i].currentSrc; // đúng file trang thật đang dùng, không tải thêm cỡ khác
    });
    return c;
  }
  function build(i) {
    var el = document.createElement("div"), parent = el, strips = [];
    el.className = "curl idle";
    el.style.zIndex = 20 + n - i;
    el.setAttribute("aria-hidden", "true");
    el.inert = true;
    var page = copyOf(sheets[i]);
    for (var k = 0; k < STRIPS; k++) {
      var strip = document.createElement("div"), front = document.createElement("div"), back = document.createElement("div");
      var leaf = document.createElement("div");
      strip.className = "strip";
      front.className = "st-front";
      back.className = "st-back";
      leaf.className = "leaf";
      leaf.style.setProperty("--i", k);
      leaf.appendChild(k ? page.cloneNode(true) : page);
      front.appendChild(leaf);
      strip.appendChild(front);
      strip.appendChild(back);
      parent.appendChild(strip);
      strips.push({ el: strip, shade: [dark(front, "sh-a"), dark(front, "sh-b"), dark(back, "sh-a"), dark(back, "sh-b")] });
      parent = strip;
    }
    stack.appendChild(el);
    return { el: el, strips: strips };
  }
  function drop(i) {
    if (curls[i]) curls[i].el.remove();
    curls[i] = null;
  }
  function shed() { curls.forEach(function (_, i) { if (!(p[i] > 0 && p[i] < 1)) drop(i); }); } // chừa tờ đang lật
  // Trang đã nằm yên một lúc: dựng sẵn tờ đang xem và tờ ngay trước, để lúc lật không bị khựng.
  // Tờ dựng sẵn (.idle) nằm khuất sau trang đang xem chứ không ẩn, nên trình duyệt đã vẽ xong trước khi lật
  function rest() {
    clearTimeout(buildTimer);
    var near = still.matches ? [] : [cur, cur - 1].filter(function (i) { return i >= 0 && i < last && !sheets[i].hidden; });
    curls.forEach(function (_, i) { if (near.indexOf(i) < 0 && !(p[i] > 0 && p[i] < 1)) drop(i); });
    near = near.filter(function (i) { return !curls[i]; });
    if (near.length) buildTimer = setTimeout(function () {
      if (!on || raf) return;
      curls[near[0]] = build(near[0]);
      rest(); // mỗi lần dựng một tờ, tờ còn lại chờ lượt sau
    }, 250);
  }

  function front(deg) { return (Math.sin(Math.min(90, deg) * Math.PI / 180) * .24).toFixed(3); }
  function back(deg) { return (Math.cos(Math.max(0, Math.min(50, deg - 90)) * Math.PI / 100) * .2).toFixed(3); }

  function draw() {
    book.classList.toggle("turned", p[0] > .8); // có tờ đã lật qua: dải trên còng là mặt sau tờ giấy
    var now = p.findIndex(function (q) { return q === 0; });
    p.forEach(function (q, i) {
      if (!(q > 0 && q < 1)) {
        if (curls[i]) curls[i].el.classList.add("idle");
        return;
      }
      var c = curls[i] || (curls[i] = build(i)), f = shape(q);
      c.el.classList.remove("idle");
      c.strips.forEach(function (s, k) {
        s.el.style.transform = "rotateX(" + (k ? f.fold : f.turn).toFixed(2) + "deg)";
        var a = f.turn + k * f.fold, b = a + f.fold;
        s.shade[0].style.opacity = front(a);
        s.shade[1].style.opacity = front(b);
        s.shade[2].style.opacity = back(b);
        s.shade[3].style.opacity = back(a);
      });
    });
    if (now < 0) now = last;
    book.classList.toggle("peeking", peek > 0);
    sheets[1].inert = peek > 0; // trang 2 chỉ lộ ra để nhìn, Tab không tới
    under.forEach(function (e, i) { e.style.opacity = i === now && i > 0 && p[i - 1] < 1 ? ((1 - p[i - 1]) * .16).toFixed(3) : 0; });
    if (peek > 0) now = 0; // trang 1 chỉ hé: khách bấm vào ảnh thì vẫn là ảnh của trang 1
    if (now === shown) return;
    // Khách đang ở một ảnh của trang cũ: đưa focus sang trang mới để Tab đi tiếp từ đó
    var move = shown >= 0 && sheets[shown].contains(document.activeElement);
    shown = now;
    sheets.forEach(function (s, i) { s.classList.toggle("on", i === now); });
    if (move) sheets[now].focus({ preventScroll: true });
  }

  function tick(t) {
    // t là mốc đầu khung hình, có thể sớm hơn lúc khách bấm: không để tờ giấy đi lùi
    var dt = Math.max(0, Math.min(100, t - lastT)) / MS;
    lastT = Math.max(lastT, t);
    if (peek > 0) {
      peek = Math.max(0, peek - dt);
      p[0] = PEEK * Math.sin(Math.PI * peek);
      if (!peek) p[0] = 0;
    } else p = advance(p, cur, dt);
    draw();
    if (peek > 0 || !settled(p, cur)) { raf = requestAnimationFrame(tick); return; }
    raf = 0;
    quiet();
  }
  function run() {
    peek = 0; // đang hé mà khách lật: đi tiếp từ chỗ đang hé
    if (settled(p, cur) || raf) return;
    lastT = performance.now();
    raf = requestAnimationFrame(tick);
  }
  function settle() {
    cancelAnimationFrame(raf);
    raf = peek = 0;
    p = resting(cur, n);
    draw();
    quiet();
  }
  // Trang đã nằm yên
  function quiet() {
    if (!on) return;
    around();
    rest();
    document.dispatchEvent(new CustomEvent("wd:page", { detail: { page: cur } }));
  }

  /* ---------------- Nút và phím ---------------- */
  function smooth() { return still.matches ? "auto" : "smooth"; }
  // Trang đích được nhớ lại, để bấm nhanh nhiều lần vẫn đủ số trang dù trình duyệt chưa cuộn xong
  function aim(to) {
    goal = to;
    clearTimeout(goalTimer);
    // Máy chậm có thể lâu mới tới sự kiện cuộn kế. Hết giờ mà chưa tới nơi (lệnh cuộn bị một lần cuộn khác đè mất) thì tới thẳng
    goalTimer = setTimeout(function () {
      var lost = goal === to; // vẫn chưa tới, và khách chưa tự cuộn đi chỗ khác
      goal = null;
      if (lost && on && !held && to !== "end" && cur !== to) window.scrollTo(0, spotY({ page: to }));
      sync(false);
    }, 1000);
  }
  function flip(by) {
    var to = (typeof goal === "number" ? goal : cur) + by;
    if (to < 0) return;
    if (to > last) more();
    else go(to);
  }
  function go(to) {
    aim(to);
    window.scrollTo({ top: top() + to * box.step, behavior: smooth() });
  }
  function more() {
    aim("end");
    window.scrollTo({ top: top() + box.book, behavior: smooth() });
  }
  prev.addEventListener("click", function () { flip(-1); });
  next.addEventListener("click", function () { flip(1); });
  book.querySelector(".bk-more").addEventListener("click", more);

  var KEYS = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, " ": 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 };
  document.addEventListener("keydown", function (e) {
    var by = KEYS[e.key];
    if (!on || e.ctrlKey || e.metaKey || e.altKey) return;
    if ((e.key === "Home" || e.key === "End") && !held) {
      // Tự cuộn thay trình duyệt: lệnh cuộn của lần bấm nút ngay trước đó đang chạy thì trình duyệt bỏ qua hai phím này
      e.preventDefault();
      if (e.key === "Home") go(0);
      else { goal = null; window.scrollTo({ top: root.scrollHeight, behavior: smooth() }); }
      return;
    }
    if (!by) return;
    if (e.key === " ") {
      if (e.target.closest && e.target.closest("a, button")) return; // phím cách trên nút là bấm nút
      if (e.shiftKey) by = -1;
    }
    if (held) { e.preventDefault(); return; } // phím thuộc về khung ảnh lớn, trang phía sau không cuộn theo
    if (window.scrollY - top() > last * box.step + 4) return; // đã qua trang cuối: cuộn bình thường
    var to = (typeof goal === "number" ? goal : cur) + by;
    if (to < 0 || to > last) return;
    e.preventDefault();
    if (!e.repeat || !raf) flip(by);
  });

  /* ---------------- Sự kiện của trang ---------------- */
  window.addEventListener("scroll", function () {
    if (!on) return;
    if (goal !== null) aim(goal); // còn đang cuộn tới đích
    sync(false);
  }, { passive: true });
  // Khách tự cuộn: bỏ trang đích
  ["wheel", "touchmove"].forEach(function (type) {
    window.addEventListener(type, function () { goal = null; }, { passive: true });
  });
  window.addEventListener("resize", function () { if (on) refit(); });

  function leave() {
    on = false;
    held = goal = null;
    [goalTimer, buildTimer, peekTimer, loadTimer].forEach(clearTimeout);
    settle();
    curls.forEach(function (_, i) { drop(i); });
  }
  document.addEventListener("wd:screen", function (e) {
    var here = e.detail.name === "album";
    if (on && !here) leave();
    on = here;
    root.classList.toggle("book-on", here); // bật scroll-snap
    root.classList.toggle("at-book", here);
  });
  document.addEventListener("wd:lightbox", function (e) {
    if (!on) return;
    if (e.detail.open) { held = spot(); return; }
    var back = held;
    held = null;
    if (back) window.scrollTo(0, spotY(back));
    sync(false);
  });
  // Lần đầu vào Album: trang 1 tự hé rồi hạ xuống, cho khách biết là lật được
  document.addEventListener("wd:entered", function (e) {
    if (e.detail.name !== "album") return;
    peekTimer = setTimeout(function () {
      if (!on || held || cur || raf || still.matches || goal !== null) return;
      peek = 1;
      lastT = performance.now();
      raf = requestAnimationFrame(tick);
    }, PEEK_AT);
  });

  window.albumBook = {
    spot: spot,
    show: function (s) {
      var ok = s && s.page >= 0 && s.page <= last;
      measure();
      goal = null;
      seenSpot = ok ? s : { page: 0 };
      window.scrollTo(0, spotY(seenSpot));
      sync(true);
      // Tiêu đề nằm ở trang 1 nên không nhận được focus khi mở lại một trang khác
      if (cur && !sheets[cur].contains(document.activeElement)) sheets[cur].focus({ preventScroll: true });
    },
  };
})();
