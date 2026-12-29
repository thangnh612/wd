/* Búp bê cô dâu, chú rể ở góc trái dưới. Bật/tắt bằng showDolls trong js/config.js.
   Chỉ nghe sự kiện do main.js phát trên document, lỗi ở đây không ảnh hưởng phần còn lại:
   wd:opening (bấm phong bì) · wd:screen {name, greet, entering} · wd:entered {name} · wd:rsvp {attend} · wd:lightbox {open} */
(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var showBtn = document.getElementById("dollsShow");
  if (cfg.showDolls === false || !showBtn) return;

  var SRC = "assets/img/dolls.webp";
  var STORE_KEY = "dolls-hidden";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var phone = window.matchMedia("(max-width: 700px), (max-height: 500px)");
  var guest = (cfg.showGuestName !== false && window.getGuestName) ? window.getGuestName(location.search) : "";

  /* ---------------- Các lớp ảnh trong dolls.webp ----------------
     [x, y trong ảnh, rộng, cao, x, y trên khung vẽ]. Khung vẽ cao 424 đơn vị, 100 đơn vị = 1em.
     Với tay, hoa và hạt bay: x, y tính từ khớp hoặc tâm. */
  var ART = {
    bHair: [402, 0, 184, 242, 78, 6],
    bBody: [124, 0, 270, 304, 36, 112],
    bHead: [140, 320, 144, 142, 98, 6],
    bEyes: [154, 474, 76, 38, 132, 82],
    bShut: [0, 528, 76, 26, 132, 86],
    bSmile: [164, 528, 40, 24, 150, 108],
    bLaugh: [432, 474, 40, 28, 150, 108],
    bKiss: [260, 528, 28, 22, 156, 108],
    bUp: [436, 320, 26, 60, -13, -11],
    bFore: [558, 320, 26, 50, -13, -10],
    hOpen: [0, 474, 42, 46, -20, -13],
    hMitt: [318, 474, 26, 36, -13, -13],
    flowers: [292, 320, 96, 108, -48, -60],
    gBody: [0, 0, 116, 312, 112, 104],
    gHead: [0, 320, 132, 146, 104, -14],
    gEyes: [352, 474, 72, 36, 134, 70],
    gShut: [84, 528, 72, 26, 134, 74],
    gSmile: [212, 528, 40, 24, 150, 98],
    gLaugh: [480, 474, 40, 28, 150, 98],
    gKiss: [296, 528, 28, 22, 156, 98],
    gUp: [396, 320, 32, 74, -16, -15],
    gFore: [520, 320, 30, 58, -15, -14],
    heartA: [50, 474, 44, 40, -22, -20],
    heartB: [102, 474, 44, 40, -22, -20],
    petalA: [238, 474, 32, 38, -16, -19],
    petalB: [278, 474, 32, 38, -16, -19],
    bloom: [470, 320, 42, 60, -20, -31],
    hPoint: [540, 474, 34, 50, -15, -13],
  };
  // Viền ngoài của hai búp bê khi đứng yên (đơn vị khung vẽ): chỉ vùng này nhận chạm
  var OUTLINE = [[2, 420], [20, 380], [86, 240], [72, 222], [46, 215], [44, 180], [60, 110], [60, 60], [80, 30], [130, 20], [185, 35], [207, 70], [209, 110],
    [215, 150], [223, 110], [223, 45], [250, 8], [300, 0], [345, 30], [355, 85], [348, 112], [318, 142], [342, 165], [353, 200], [357, 300], [334, 310], [330, 402], [338, 424], [240, 424]];
  var BOX_W = 360, BOX_H = 424, PEEK = 0.36; // PEEK: phần còn thấy khi chỉ ló đầu

  function em(n) { return n / 100 + "em"; }
  function el(cls, parent, tag) {
    var e = document.createElement(tag || "div");
    e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function sprite(name, parent) {
    var a = ART[name], e = el("dl-s", parent);
    e.style.cssText = "left:" + em(a[4]) + ";top:" + em(a[5]) + ";width:" + em(a[2]) + ";height:" + em(a[3]) +
      ";background-position:" + em(-a[0]) + " " + em(-a[1]);
    return e;
  }
  function joint(x, y, parent) {
    var e = el("dl-j", parent);
    e.style.left = em(x);
    e.style.top = em(y);
    return e;
  }

  /* ---------------- Dựng DOM (chỉ khi ảnh đã tải xong) ---------------- */
  var root, box, hit, closeBtn, bubble, fx, B, G;

  function build() {
    root = el("dolls");
    bubble = el("dl-bubble", root, "p"); // đứng trước .dl-box để cánh hoa bay phía trên bóng thoại
    box = el("dl-box", root);
    hit = el("dl-hit", box, "button");
    hit.type = "button";
    hit.setAttribute("aria-label", "Nhận nụ hôn gió từ cô dâu chú rể");
    var shape = "polygon(" + OUTLINE.map(function (p) {
      return (p[0] / BOX_W * 100).toFixed(1) + "% " + (p[1] / BOX_H * 100).toFixed(1) + "%";
    }).join(",") + ")";
    hit.style.webkitClipPath = shape;
    hit.style.clipPath = shape;
    var art = el("dl-art", box);
    art.setAttribute("aria-hidden", "true");
    B = doll("b", art, -40, 138);
    G = doll("g", art, 118, 127);
    fx = el("dl-fx", art);
    closeBtn = el("dl-x", box, "button");
    closeBtn.type = "button";
    closeBtn.setAttribute("aria-label", "Ẩn búp bê");
    el("", closeBtn, "span").textContent = "×";
    bubble.setAttribute("role", "status");
    root.dataset.level = "gone";
    document.body.appendChild(root);

    hit.addEventListener("click", tap);
    closeBtn.addEventListener("click", dismiss);
    [hit, closeBtn].forEach(function (b) {
      b.addEventListener("focus", update);
      b.addEventListener("blur", update);
    });
  }

  function doll(k, parent, x, neck) {
    var d = el("dl-doll", parent), o = { k: k, d: d, face: {} };
    d.style.left = em(x);
    var bride = k === "b";
    function head() {
      var h = joint(170, neck, d), inner = el("dl-in", h);
      inner.style.left = em(-170);
      inner.style.top = em(-neck);
      return [h, inner];
    }
    var back = bride ? head() : null;
    if (back) sprite("bHair", back[1]);
    sprite(k + "Body", d);
    var h = head();
    sprite(k + "Head", h[1]);
    ["Eyes", "Shut", "Smile", "Laugh", "Kiss"].forEach(function (f) { o.face[f] = sprite(k + f, h[1]); });
    o.heads = back ? [back[0], h[0]] : [h[0]];
    o.arms = [arm(bride ? 133 : 126, false), arm(bride ? 207 : 215, bride)];

    function arm(sx, holds) {
      var up = joint(sx, bride ? 178 : 172, d);
      sprite(k + "Up", up);
      var fore = joint(0, bride ? 36 : 42, up);
      var a = { up: up, fore: fore };
      if (holds) {
        sprite("bFore", fore);
        a.flowers = joint(0, 38, fore);
        sprite("flowers", a.flowers);
      }
      var hand = joint(0, bride ? 36 : 43, fore);
      if (!holds) a.open = sprite("hOpen", hand);
      // Lòng bàn tay hướng ra trước: ngón cái luôn ở phía đầu
      if (a.open && sx < 170) hand.style.transform = "scaleX(-1)";
      a.mitt = sprite("hMitt", hand);
      if (!bride && sx > 170) a.point = sprite("hPoint", hand);
      if (!holds) sprite(k + "Fore", fore);
      return a;
    }
    return o;
  }

  /* ---------------- Tư thế ----------------
     d: [x, y, xoay, co dọc, lật ngang (-1)] cả người · h: [xoay, y] đầu · f: [x, y] mắt miệng lệch theo hướng nhìn
     l, r: [vai, khuỷu, bàn tay] tay bên trái/phải màn hình; bàn tay 0: khép, 1: xoè, 2: chỉ (chỉ có ở r của chú rể);
     r của cô dâu cầm hoa, số thứ ba là góc bó hoa · e: mắt · m: miệng */
  var REST = {
    b: { d: [0, 0, 0, 1], h: [0, 0], f: [0, 0], l: [17, -6, 0], r: [-22, 110, -88], e: "Eyes", m: "Smile" },
    g: { d: [0, 0, 0, 1], h: [0, 0], f: [0, 0], l: [9, -2, 0], r: [-9, 2, 0], e: "Eyes", m: "Smile" },
  };

  function set(o, p) {
    var rest = REST[o.k];
    function v(key) { return p && p[key] || rest[key]; }
    var d = v("d"), h = v("h"), f = v("f");
    o.d.style.transform = "translate(" + em(d[0]) + "," + em(d[1]) + ") rotate(" + d[2] + "deg) scale(" + (d[4] || 1) + "," + d[3] + ")";
    Object.keys(o.face).forEach(function (n) { o.face[n].style.transform = "translate(" + em(f[0]) + "," + em(f[1]) + ")"; });
    o.heads.forEach(function (e) { e.style.transform = "translateY(" + em(h[1]) + ") rotate(" + h[0] + "deg)"; });
    [v("l"), v("r")].forEach(function (a, i) {
      var arm = o.arms[i];
      arm.up.style.transform = "rotate(" + a[0] + "deg)";
      arm.fore.style.transform = "rotate(" + a[1] + "deg)";
      if (arm.flowers) { arm.flowers.style.transform = "rotate(" + a[2] + "deg)"; return; }
      arm.open.style.opacity = a[2] === 1 ? 1 : 0;
      if (arm.point) arm.point.style.opacity = a[2] === 2 ? 1 : 0;
      arm.mitt.style.opacity = a[2] ? 0 : 1;
    });
    face(o, v("e"), v("m"));
  }
  function face(o, eyes, mouth) {
    Object.keys(o.face).forEach(function (f) { o.face[f].style.opacity = f === eyes || f === mouth ? 1 : 0; });
  }
  function pose(b, g, ms) {
    box.style.setProperty("--t", (ms || 400) + "ms");
    set(B, b);
    set(G, g);
  }

  /* ---------------- Hạt bay: trái tim, cánh hoa ---------------- */
  function fly(name, x, y, frames, ms, delay) {
    if (!fx.animate || fx.childElementCount >= 40) return;
    // Búp bê nhỏ thì hạt phải to và bay xa hơn tương đối mới thấy
    var k = phone.matches ? 2.1 : 1.35, far = phone.matches ? 2.1 : 1.4;
    var w = joint(x, y, fx), s = sprite(name, w);
    w.style.opacity = 0;
    s.style.pointerEvents = "none";
    var a = w.animate(frames.map(function (f) {
      return { transform: "translate(" + em(f[0] * far) + "," + em(f[1] * far) + ") rotate(" + f[2] + "deg) scale(" + f[3] * k + ")", opacity: f[4], easing: f[5] || "linear" };
    }), { duration: ms, delay: delay || 0 });
    a.onfinish = function () { w.remove(); };
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hearts(n, x, y, gap, drift) {
    for (var i = 0; i < n; i++) {
      var dx = rnd(-60, 60) + (drift || 0), tilt = rnd(-18, 18);
      fly(i % 3 ? "heartA" : "heartB", x + rnd(-14, 14), y,
        [[0, 0, 0, .3, 0, "ease-out"], [dx * .3, -50, tilt, 1, 1], [dx, rnd(-230, -170), -tilt, .9, 0]], rnd(1700, 2300), i * gap);
    }
  }
  function confetti(n) {
    var names = ["petalA", "petalB", "bloom", "heartA"];
    for (var i = 0; i < n; i++) {
      var dx = rnd(-150, 260), top = rnd(-260, -120), spin = rnd(-260, 260);
      fly(names[i % 4], rnd(110, 260), rnd(40, 90),
        [[0, 0, 0, .4, 0, "ease-out"], [dx * .6, top, spin * .5, 1, 1, "ease-in"], [dx, top + rnd(260, 380), spin, .9, 0]], rnd(1900, 2700), i % 3 * 420 + rnd(0, 160));
    }
  }

  // Đèn flash: một quầng sáng nhỏ quanh búp bê, sáng lên rồi tắt đúng một lần
  function flash() {
    if (!fx.animate) return;
    var e = el("dl-flash", fx);
    e.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: .85, transform: "scale(1)", offset: .2, easing: "ease-out" }, { opacity: 0, transform: "scale(1.08)" }],
      { duration: 850 }).onfinish = function () { e.remove(); };
  }

  // "14.03" từ weddingDate, theo giờ Việt Nam dù máy khách ở múi giờ nào
  function partyDay() {
    var d = new Date(new Date(cfg.weddingDate).getTime() + 7 * 3600e3);
    return isNaN(d) ? "" : d.toISOString().slice(5, 10).split("-").reverse().join(".");
  }

  /* ---------------- Các động tác ---------------- */
  var cur = null, timers = [], bubbleTimer;

  function later(ms, fn) { timers.push(setTimeout(fn, ms)); }
  function stop() {
    timers.forEach(clearTimeout);
    timers = [];
    cur = null;
    if (!root) return;
    fx.textContent = ""; // gỡ phần tử thì animation dừng theo
    pose(null, null, 350);
  }
  function hush() {
    clearTimeout(bubbleTimer);
    if (bubble) bubble.classList.remove("show");
  }
  function speak(text, ms, low) {
    hush();
    bubble.textContent = text; // tên khách lấy từ URL: chỉ gán bằng textContent
    bubble.classList.toggle("low", !!low);
    bubble.classList.add("show");
    bubbleTimer = setTimeout(hush, ms);
  }

  var ACTS = {
    greet: function (still) {
      var ms = guest.length > 28 ? 6000 : 4600;
      speak(guest ? "Chào " + guest + "!" : "Chào bạn!", ms);
      if (!still) {
        for (var i = 0; i < 7; i++) later(450 + i * 330, wave(i % 2));
        later(450 + 7 * 330, function () { pose(null, null, 500); });
      }
      return ms;
    },
    love: function (still) {
      if (still) return 0;
      later(450, function () {
        pose({ d: [4, 0, 3, 1], h: [10, 0], e: "Shut" }, { d: [-12, 0, -3, 1], h: [-10, 0], e: "Shut" }, 700);
        hearts(8, 215, 60, 330);
      });
      later(4300, function () { pose(null, null, 600); });
      return 5000;
    },
    invite: function (still) {
      var day = partyDay();
      speak(day ? "Hẹn bạn " + day + " nhé!" : "Hẹn gặp bạn nhé!", 4000);
      if (!still) {
        var point = { d: [0, 0, 1.5, 1], h: [4, 0], f: [5, 0], r: [-86, -10, 2], m: "Laugh" };
        var look = { h: [5, 0], f: [8, 0] }, nod = { h: [7, 9], f: [8, 5], e: "Shut" };
        later(450, function () { pose(null, point, 480); });
        later(850, function () { pose(look, point, 420); });
        [1650, 2250].forEach(function (t) {
          later(t, function () { pose(nod, point, 260); });
          later(t + 300, function () { pose(look, point, 260); });
        });
        later(3400, function () { pose(null, null, 500); });
      }
      return 4000;
    },
    photo: function (still) {
      speak("Cười lên nào!", 4000);
      if (!still) {
        // Cô dâu xoay người để tay cầm hoa ra phía ngoài, không che mặt chú rể
        var b = { d: [6, 0, 0, 1, -1], h: [-5, 0], l: [12, -4, 0], r: [-142, -16, 158] };
        var g = { d: [-24, 0, 0, 1], h: [-5, 0], r: [-142, -22, 1] };
        later(450, function () { pose(b, g, 480); });
        later(1350, flash);
        later(1600, function () {
          b.m = g.m = "Laugh";
          b.e = g.e = "Shut";
          pose(b, g, 300);
        });
        later(3400, function () { pose(null, null, 500); });
      }
      return 4000;
    },
    party: function (still) {
      speak("Hẹn gặp bạn nhé!", 4200);
      if (!still) {
        for (var i = 0; i < 6; i++) later(450 + i * 300, jump(i % 2));
        later(550, function () { confetti(24); });
        later(450 + 6 * 300, function () { pose({ m: "Laugh", e: "Shut" }, { m: "Laugh", e: "Shut" }, 450); });
      }
      return 4200;
    },
    bow: function (still) {
      speak("Cảm ơn bạn đã báo tin nhé!", 4200);
      if (!still) {
        later(500, function () {
          pose({ d: [0, 0, 0, .93], h: [0, 20], e: "Shut" }, { d: [0, 0, 0, .92], h: [0, 22], l: [38, -112, 0], e: "Shut" }, 650);
        });
        later(2100, function () { pose(null, null, 650); });
      }
      return 4200;
    },
    kiss: function (still) {
      if (still) { speak("Thương bạn nhiều!", 2400); return 2400; }
      var hold = { h: [5, 0], l: [160, 87, 1], e: "Shut", m: "Kiss" }, holdG = { h: [-5, 0], r: [-174, -71, 1], e: "Shut", m: "Kiss" };
      later(200, function () { pose(hold, holdG, 420); });
      later(950, function () {
        pose({ h: [-4, 0], l: [112, 26, 1] }, { h: [4, 0], r: [-116, -24, 1] }, 380);
        hearts(3, 45, 100, 160, 30);
        hearts(3, 372, 100, 160, 50);
      });
      later(2300, function () { pose(null, null, 500); });
      return 2900;
    },
  };
  function wave(out) {
    return function () {
      pose({ h: [-4, 0], l: [100, out ? 28 : 58, 1], m: "Laugh" }, { h: [4, 0], r: [-104, out ? -20 : -52, 1], m: "Laugh" }, 320);
    };
  }
  function jump(down) {
    return function () {
      var y = down ? 0 : -46, s = down ? .96 : 1.02;
      pose({ d: [0, y, 0, s], l: [150, 12, 1], r: [-140, -14, 154], m: "Laugh", e: "Shut" },
        { d: [0, y, 0, s], l: [150, 10, 1], r: [-150, -10, 1], m: "Laugh", e: "Shut" }, 280);
    };
  }

  function act(name) {
    if (dismissed) return;
    if (!root || document.hidden) { pending = name; return; }
    pending = null;
    stop();
    if (blocked()) { update(); return; }
    cur = name;
    baseY = window.scrollY;
    update();
    later(ACTS[name](reduce.matches), function () { stop(); update(); });
  }
  function tap() {
    if (cur === "kiss" || cur === "party" || cur === "bow") return; // chạm liên tục: diễn cho xong đã
    act("kiss");
  }

  /* ---------------- Chớp mắt lúc nghỉ ---------------- */
  var blinkTimer;
  function blink() {
    clearTimeout(blinkTimer);
    if (document.hidden || !root) return;
    blinkTimer = setTimeout(function () {
      var level = root.dataset.level;
      if (!cur && !reduce.matches && (level === "up" || level === "peek")) {
        var o = Math.random() < .5 ? B : G;
        face(o, "Shut", "Smile");
        setTimeout(function () { if (!cur) face(o, "Eyes", "Smile"); }, 140);
      }
      blink();
    }, rnd(2600, 6000));
  }

  /* ---------------- Đứng, ló đầu, hay trốn hẳn ----------------
     up: cả người · peek: chỉ ló đầu · away: lặn xuống vì bên dưới có chữ hoặc liên kết · gone: ẩn hẳn */
  var screenName = "", lightbox = false, dismissed = false, scrolled = false, baseY = null, pending = null;
  var held = ""; // màn đang chạy hiệu ứng mở đầu: ẩn, chờ xong mới ló ra

  function blocked() { return !screenName || held || lightbox || dismissed; }
  function typing() {
    var a = document.activeElement;
    if (!a || !a.closest || !a.closest(".form") || a.tagName === "BUTTON") return false;
    var r = a.getBoundingClientRect();
    return r.bottom > 0 && r.top < window.innerHeight; // cuộn khỏi ô đang chọn thì không tính là đang nhập
  }
  function keyboardOpen() {
    var vv = window.visualViewport;
    return !!vv && vv.height * vv.scale < window.innerHeight * .75;
  }
  function keyFocus() {
    try { return hit.matches(":focus-visible") || closeBtn.matches(":focus-visible"); } catch (_) { return false; }
  }

  // Có chữ, liên kết hay ô nhập nào nằm dưới khung r không. photos: tính cả ảnh bấm được; noText: bỏ qua chữ
  function covers(r, photos, noText) {
    function over(q) { return q.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }
    var found = false;
    document.querySelectorAll(".screen:not([hidden]) > *, .cluster").forEach(function (part) {
      if (found || !over(part.getBoundingClientRect())) return;
      found = Array.prototype.some.call(part.querySelectorAll("a, button, input, textarea, label"), function (e) {
        return (photos || !e.hasAttribute("data-full")) && over(e.getBoundingClientRect());
      });
      if (noText) return;
      var walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT), range = document.createRange(), n;
      while (!found && (n = walk.nextNode())) {
        if (!n.data.trim() || !over(n.parentElement.getBoundingClientRect())) continue;
        range.selectNodeContents(n);
        found = Array.prototype.some.call(range.getClientRects(), over);
      }
    });
    return found;
  }

  function level() {
    if (blocked()) return "gone";
    if (cur === "party" || cur === "bow") return "up";
    if (typing() || keyboardOpen()) return "gone";
    if (cur || keyFocus()) return "up";
    if (!(phone.matches && scrolled) && !covers(area(1, closeBtn.offsetWidth), true)) return "up";
    return covers(area(PEEK, 0), false) ? "away" : "peek";
  }
  // Khung nhìn thấy của búp bê khi trồi lên một phần (part = 1: cả người)
  function area(part, extra) {
    var left = box.offsetLeft, bottom = window.innerHeight;
    return { left: left, right: left + box.offsetWidth + extra, top: bottom - box.offsetHeight * part, bottom: bottom };
  }
  function update() {
    if (!root) return;
    var l = level();
    if (l === "gone" && cur) stop();
    if (l === "gone" && !dismissed) hush();
    root.dataset.level = l;
    // Tự trồi lên diễn ngay trên nút hay liên kết thì để chạm xuyên qua. Hôn gió là do khách vừa chạm nên không cần
    root.classList.toggle("pass", !!cur && cur !== "kiss" && covers(area(1, closeBtn.offsetWidth), true, true));
  }

  var settleTimer;
  function settle() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(update, 180);
  }
  window.addEventListener("scroll", function () {
    if (!root) return;
    if (baseY !== null && phone.matches && Math.abs(window.scrollY - baseY) > 24) {
      // Khách đang đọc: thôi diễn, thu xuống. Ăn mừng sau khi gửi form thì vẫn diễn cho hết
      if (cur && cur !== "party" && cur !== "bow") { stop(); hush(); }
      if (!scrolled) {
        scrolled = true;
        if (!cur && root.dataset.level === "up") root.dataset.level = "peek";
      } else if (!cur && root.dataset.level === "up" && !keyFocus()) root.dataset.level = "peek";
    }
    settle();
  }, { passive: true });
  window.addEventListener("resize", settle);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", update);

  document.addEventListener("focusin", function (e) {
    if (!root || !e.target.closest(".form")) return;
    if (cur && e.target.tagName !== "BUTTON") { stop(); hush(); }
    update();
  });
  document.addEventListener("focusout", settle);

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      clearTimeout(blinkTimer);
      if (cur) { stop(); hush(); }
      return;
    }
    update();
    blink();
    if (pending) act(pending);
  });

  /* ---------------- Tải ảnh: chỉ sau khi khách mở thiệp ---------------- */
  var loading = false;
  function load() {
    if (loading || dismissed) return;
    loading = true;
    var img = new Image();
    img.onload = function () {
      build();
      stop();
      // Để trình duyệt vẽ trạng thái ẩn trước, rồi mới trượt lên
      requestAnimationFrame(function () { requestAnimationFrame(ready); });
    };
    img.onerror = function () { loading = false; };
    img.src = SRC;
  }
  function ready() {
    update();
    blink();
    if (pending) act(pending);
  }

  /* ---------------- Ẩn và hiện lại ---------------- */
  try { dismissed = localStorage.getItem(STORE_KEY) === "1"; } catch (_) { /* trình duyệt chặn bộ nhớ */ }
  showBtn.hidden = !dismissed;

  function remember(on) {
    dismissed = on;
    showBtn.hidden = !on;
    try { if (on) localStorage.setItem(STORE_KEY, "1"); else localStorage.removeItem(STORE_KEY); } catch (_) {}
  }
  function dismiss() {
    var byKey = keyFocus();
    stop();
    remember(true);
    update();
    speak("Tạm biệt bạn! Muốn gặp lại, bấm “Hiện lại búp bê” ở cuối trang nhé.", 5000, true);
    if (byKey) showBtn.focus({ preventScroll: true });
  }
  showBtn.addEventListener("click", function () {
    remember(false);
    hush();
    pending = "kiss";
    if (root) act("kiss"); else load();
  });

  /* ---------------- Sự kiện từ main.js ---------------- */
  var ON_ENTER = { "buoi-tiec": "invite", "chuyen-tinh": "love", album: "photo" };
  var HOLD = { "buoi-tiec": true, album: true };
  document.addEventListener("wd:opening", load);
  document.addEventListener("wd:screen", function (e) {
    screenName = e.detail.name;
    pending = null;
    scrolled = false;
    held = e.detail.entering && HOLD[screenName] ? screenName : "";
    baseY = null; // bỏ qua lần cuộn do chính trang tạo ra khi đổi màn
    setTimeout(function () { baseY = window.scrollY; }, 350);
    stop();
    hush();
    update();
    if (!screenName) return;
    if (e.detail.greet) act("greet");
    else if (ON_ENTER[screenName] && !held) act(ON_ENTER[screenName]);
    if (document.readyState === "complete") load();
    else window.addEventListener("load", load, { once: true }); // mở thẳng một màn: nhường nội dung tải trước
  });
  document.addEventListener("wd:entered", function () {
    if (!held) return;
    held = "";
    // Khách trên điện thoại đã cuộn xuống đọc thì chỉ ló đầu, không diễn
    if (phone.matches && scrolled) update();
    else act(ON_ENTER[screenName]);
  });
  document.addEventListener("wd:lightbox", function (e) { lightbox = e.detail.open; update(); });
  document.addEventListener("wd:rsvp", function (e) {
    // Màn cảm ứng: cất bàn phím để khách thấy búp bê
    var a = document.activeElement;
    if (window.matchMedia("(pointer: coarse)").matches && a && a.closest(".form")) a.blur();
    act(e.detail.attend === "yes" ? "party" : "bow");
  });
})();
