/* Búp bê cô dâu, chú rể ở góc trái dưới. Bật/tắt bằng showDolls trong js/config.js.
   Nghe sự kiện do main.js phát trên document, lỗi ở đây không ảnh hưởng phần còn lại:
   wd:opening (bấm phong bì) · wd:screen {name, greet, entering} · wd:entered {name} · wd:attend {attend} (khách đổi lựa chọn tham dự) ·
   wd:say {kind} (dòng báo của form đổi chữ) · wd:rsvp {attend} · wd:lightbox {open} ·
   wd:page {page} (js/album.js, trang Album đã nằm yên)
   Ngoài ra đọc trạng thái phát của #bgMusic, và nghe thao tác của khách khi búp bê đứng nghỉ. */
(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var showBtn = document.getElementById("dollsShow");
  if (cfg.showDolls === false || !showBtn) return;

  var SRC = "assets/img/dolls.webp";
  var STORE_KEY = "dolls-hidden";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var phone = window.matchMedia("(max-width: 700px), (max-height: 500px)");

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
    bWide: [402, 248, 84, 40, 128, 78],
    bOh: [402, 292, 24, 24, 158, 104],
    gWide: [494, 248, 80, 40, 130, 66],
    gOh: [432, 292, 24, 24, 158, 94],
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
  var root, box, hit, closeBtn, bubble, hint, fx, B, G;

  function build() {
    root = el("dolls");
    bubble = el("dl-bubble", root, "p"); // đứng trước .dl-box để cánh hoa bay phía trên bóng thoại
    hint = el("dl-bubble", root, "p"); // câu nói lúc che mắt: chỉ để nhìn, trình đọc màn hình không đọc chen lúc khách đang gõ
    hint.setAttribute("aria-hidden", "true");
    hint.textContent = "Chúng mình không nhìn đâu!";
    box = el("dl-box", root);
    hit = el("dl-hit", box, "button");
    hit.type = "button";
    hit.setAttribute("aria-label", "Chạm để cô dâu chú rể diễn");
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
    hit.addEventListener("mousedown", function (e) { if (cur === "hide") e.preventDefault(); }); // con trỏ vẫn ở ô đang gõ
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
    ["Eyes", "Shut", "Wide", "Smile", "Laugh", "Kiss", "Oh"].forEach(function (f) { o.face[f] = sprite(k + f, h[1]); });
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
     r của cô dâu cầm hoa, số thứ ba là góc bó hoa · e: mắt · m: miệng · no: 1 khi bó hoa đã rời tay, đang bay */
  var REST = {
    b: { d: [0, 0, 0, 1], h: [0, 0], f: [0, 0], l: [17, -6, 0], r: [-22, 110, -88], e: "Eyes", m: "Smile" },
    g: { d: [0, 0, 0, 1], h: [0, 0], f: [0, 0], l: [9, -2, 0], r: [-9, 2, 0], e: "Eyes", m: "Smile" },
  };

  function body(d, sx) {
    return "translate(" + em(d[0]) + "," + em(d[1]) + ") rotate(" + d[2] + "deg) scale(" + sx + "," + d[3] + ")";
  }
  // Đổi chiều lật ngang mà bề ngang không về 0: thu còn THIN, đổi chiều tức thì, rồi mở ra.
  // Tư thế đích đã nằm trong style, nên huỷ animation lúc nào cũng về đúng chỗ
  var THIN = .3;
  function turn(o, from, d, ms) {
    var old = o.at, sx = d[4] || 1;
    o.d.style.transition = "none";
    o.d.style.transform = body(d, sx);
    o.turning = o.d.animate([
      { transform: from, easing: "ease-in" },
      { transform: body(old, -sx * THIN), offset: .5 },
      { transform: body(d, sx * THIN), offset: .5, easing: "ease-out" },
      { transform: body(d, sx) },
    ], { duration: ms });
  }
  function place(o, d, ms, smooth) {
    smooth = smooth || o.turning; // đang xoay dở mà bị cắt ngang thì cũng xoay về
    var from = smooth ? getComputedStyle(o.d).transform : "", sx = d[4] || 1;
    var mirrored = from.indexOf("matrix(-") === 0; // chiều đang thấy, kể cả khi đang xoay dở
    if (o.turning) {
      o.turning.cancel();
      o.turning = null;
      o.d.style.transform = from;
      void o.d.offsetWidth; // chốt vị trí đang xoay dở rồi mới chuyển tiếp từ đó
    }
    if (smooth && o.d.animate && mirrored !== sx < 0) turn(o, from, d, ms);
    else {
      o.d.style.transition = "";
      o.d.style.transform = body(d, sx);
    }
    o.at = d;
  }

  // smooth: lật ngang thì xoay qua THIN thay vì dẹp về 0
  function set(o, p, ms, smooth) {
    var rest = REST[o.k];
    function v(key) { return p && p[key] || rest[key]; }
    var h = v("h"), f = v("f");
    o.d.style.setProperty("--t", ms + "ms");
    place(o, v("d"), ms, smooth);
    Object.keys(o.face).forEach(function (n) { o.face[n].style.transform = "translate(" + em(f[0]) + "," + em(f[1]) + ")"; });
    o.heads.forEach(function (e) { e.style.transform = "translateY(" + em(h[1]) + ") rotate(" + h[0] + "deg)"; });
    [v("l"), v("r")].forEach(function (a, i) {
      var arm = o.arms[i];
      arm.up.style.transform = "rotate(" + a[0] + "deg)";
      arm.fore.style.transform = "rotate(" + a[1] + "deg)";
      if (arm.flowers) {
        arm.flowers.style.transform = "rotate(" + a[2] + "deg)";
        hold(o, arm.flowers, !(p && p.no));
        return;
      }
      arm.open.style.opacity = a[2] === 1 ? 1 : 0;
      if (arm.point) arm.point.style.opacity = a[2] === 2 ? 1 : 0;
      arm.mitt.style.opacity = a[2] ? 0 : 1;
    });
    face(o, v("e"), v("m"));
  }
  function face(o, eyes, mouth) {
    Object.keys(o.face).forEach(function (f) { o.face[f].style.opacity = f === eyes || f === mouth ? 1 : 0; });
  }
  function pose(b, g, ms, smooth) {
    set(B, b, ms || 400, smooth);
    set(G, g, ms || 400, smooth);
  }

  // Bó hoa ở trên tay, hoặc đang bay. Rời tay và về tay đều ở đây để không lúc nào thấy hai bó hay mất bó
  function hold(o, flowers, inHand) {
    if (inHand === !o.tossed) return;
    flowers.style.opacity = inHand ? 1 : 0;
    if (inHand) { o.tossed.remove(); o.tossed = null; return; }
    // Cô dâu đang lật ngang nên bó hoa bay cũng soi gương, khớp với bó trên tay
    var w = o.tossed = joint(TOSS.x, TOSS.y, fx), frames = [];
    sprite("flowers", w).classList.add("dl-mirror");
    for (var i = 0; i <= 10; i++) {
      var t = i / 10;
      frames.push({ transform: "translate(" + em(TOSS.side * Math.sin(Math.PI * t)) + "," + em(-TOSS.up * 4 * t * (1 - t)) + ") rotate(" + -360 * t + "deg)" });
    }
    if (w.animate) w.animate(frames, { duration: TOSS.ms, fill: "forwards" }); // đứng ở cuối đường bay tới khi tay bắt lại
  }

  /* ---------------- Hạt bay: trái tim, cánh hoa ---------------- */
  function fly(name, x, y, frames, ms, delay) {
    if (!fx.animate || fx.childElementCount >= 40) return;
    // Búp bê nhỏ thì hạt phải to và bay xa hơn tương đối mới thấy
    var k = phone.matches ? 2.1 : 1.35, far = phone.matches ? 2.1 : 1.4;
    var w = joint(x, y, fx), s = ART[name] ? sprite(name, w) : el("dl-ch", w);
    if (!ART[name]) s.textContent = name; // nốt nhạc, chữ z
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

  /* ---------------- Động tác theo bảng nhịp ----------------
     b: cô dâu, g: chú rể, mỗi dòng [bắt đầu (ms), kéo dài (ms), tư thế]; null: về tư thế nghỉ.
     fx: hạt bay [hình hoặc chữ, x, y, bắt đầu, kéo dài, các mốc [dx, dy, xoay, cỡ, độ rõ]]. */
  // Đường bay của bó hoa: rời và về đúng bàn tay (x, y trên khung vẽ) ở tư thế tung trong MOVES.toss
  var TOSS = { x: 68, y: 123.1, up: 190, side: 14, ms: 1300 };

  function rise(name, x, y, at, dx, size) {
    return [name, x, y, at, 1900, [[0, 0, 0, .3 * size, 0, "ease-out"], [dx * .3, -45, 10, size, 1], [dx, -170, -10, .9 * size, 0]]];
  }
  function petal(name, at, dx) {
    return [name, 70, -20, at, 1700, [[0, 0, 0, .5, 0, "ease-out"], [dx / 2, -24, 60, 1.1, 1, "ease-in"], [dx, 230, 200, 1, 0]]];
  }
  function note(name, x, y, at) {
    return [name, x, y, at, 1900, [[0, 0, -10, .5, 0, "ease-out"], [-8, -50, 10, 1, 1], [12, -140, -8, .9, 0]]];
  }
  function snore(name, x, y, at, ms) {
    return [name, x, y, at, ms, [[0, 0, -8, .5, 0, "ease-out"], [18, -45, 6, .9, 1], [40, -110, -6, 1.25, 0]]];
  }

  // Hai tay che mắt, bó hoa của cô dâu vẫn ở trên tay
  var SHY = {
    b: { h: [-4, 8], l: [154, -300, 1], r: [-148, 300, -204], e: "Shut" },
    g: { h: [4, 8], l: [164, -303, 1], r: [-156, 294, 1], e: "Shut" },
  };

  var MOVES = {
    dance: (function () {
      function hers(way) { return { d: [-4, -4, 0, 1.01, way], h: [-4, 0], l: [150, 8, 1], m: "Laugh", e: "Shut" }; }
      function his(tilt, eyes) { return { d: [8, 0, 1.5, 1], h: [tilt, 0], f: [-5, 0], l: [146, 12, 1], m: "Laugh", e: eyes }; }
      return {
        b: [[500, 420, { d: [-4, 0, 0, 1, -1], h: [-5, 0], l: [146, 10, 1], m: "Laugh" }],
          [1150, 230, hers(1)], [1390, 230, hers(-1)], [1630, 230, hers(1)], [1870, 230, hers(-1)],
          [2250, 350, { d: [-4, 0, 0, 1, -1], h: [-5, 0], l: [146, 10, 1], m: "Laugh", e: "Shut" }], [3700, 500, null]],
        g: [[500, 420, his(-6)], [1150, 460, his(-3, "Shut")], [1630, 460, his(-6)], [2250, 350, his(-6, "Shut")], [3700, 500, null]],
        fx: [rise("heartA", 120, 50, 2300, -50, 1.2), rise("heartB", 230, 40, 2450, 10, 1), rise("heartA", 300, 50, 2600, 60, 1.2)],
      };
    })(),
    toss: (function () {
      function hers(squash, h, f, more) {
        return Object.assign({ d: [6, 0, 0, squash, -1], h: [h, 0], f: f, l: [17, -6, 0], r: [-150, -10, 160], m: "Laugh" }, more);
      }
      function cheer(out) { return { h: [out ? 4 : -4, 0], r: out ? [-142, -30, 1] : [-128, -60, 1], m: "Laugh", e: "Shut" }; }
      var near = [4, -3], high = [6, -8], air = 1160;
      return {
        b: [[400, 400, { d: [6, 0, 0, .97, -1], h: [3, 4], r: [-40, 30, 20] }], [950, 200, hers(1, -3, near)],
          [air, 60, hers(1, -3, near, { no: 1 })], [1300, 300, hers(1, -6, high, { no: 1 })], [air + TOSS.ms, 40, hers(1, -6, high)],
          [2520, 130, hers(.96, -3, near, { e: "Shut" })], [2700, 250, hers(1, -3, near, { e: "Shut" })], [4000, 500, null]],
        g: [[1200, 300, { h: [-7, 0], f: [-7, -8], m: "Laugh" }], [2560, 240, cheer(0)], [2850, 200, cheer(1)], [3100, 200, cheer(0)], [3350, 200, cheer(1)], [4000, 500, null]],
        fx: [petal("petalA", 1750, -60), petal("petalB", 1840, 50), petal("petalA", 1930, 10)],
      };
    })(),
    cheek: {
      b: [[500, 400, { h: [-2, 0], f: [6, 0] }], [1500, 160, { d: [-2, 0, -1.5, 1], h: [-7, 0], e: "Shut" }],
        [2350, 350, { d: [-2, 0, -1, 1], h: [-9, 3], l: [150, 96, 0], e: "Shut", m: "Laugh" }], [3700, 500, null]],
      g: [[500, 400, { h: [-3, 0], f: [-8, 0] }], [1050, 420, { d: [-20, 0, -5, 1], h: [-9, 0], f: [-13, 0], e: "Shut", m: "Kiss" }],
        [2250, 380, { h: [4, 0], f: [-6, 0], m: "Laugh" }], [3700, 500, null]],
      fx: [rise("heartA", 196, 60, 1520, -20, 1.1), rise("heartB", 200, 50, 1750, 30, 1.3), rise("heartA", 205, 60, 1980, -50, 1)],
    },
    music: (function () {
      var right = { d: [4, -3, 3.2, 1], h: [-4, 0], m: "Laugh", e: "Shut" }, left = { d: [-4, 0, -3.2, 1], h: [4, 0], m: "Laugh" };
      var rightG = { d: [4, -3, 3, 1], h: [-5, 0], l: [20, -4, 0], r: [-8, 4, 0], m: "Laugh" };
      var leftG = { d: [-4, 0, -3, 1], h: [5, 0], l: [8, -4, 0], r: [-20, 4, 0], m: "Laugh", e: "Shut" };
      function sway(a, b) {
        return [0, 1, 2, 3, 4, 5, 6].map(function (i) { return [300 + i * 600, 560, i % 2 ? b : a]; }).concat([[4500, 600, null]]);
      }
      return {
        b: sway(right, left), g: sway(rightG, leftG),
        fx: [note("♪", 60, 20, 600), note("♫", 330, 10, 1500), note("♪", 200, -10, 2400), note("♫", 40, 20, 3200)],
      };
    })(),
    look: {
      b: [[500, 450, { h: [5, 0], f: [10, 0] }], [1500, 120, { h: [5, 0], f: [10, 0], e: "Shut" }], [1680, 120, { h: [5, 0], f: [10, 0] }],
        [2000, 400, { h: [8, 3], f: [8, 2], e: "Shut", m: "Laugh" }], [3500, 500, null]],
      g: [[900, 450, { h: [-5, 0], f: [-10, 0] }], [2000, 400, { h: [-8, 0], f: [-9, 0], m: "Laugh" }], [3500, 500, null]],
      fx: [rise("heartA", 210, 50, 2150, 0, 1.2)],
    },
    // Ngủ: chạy tới DOZE_LOOP[1] rồi lặp lại đoạn DOZE_LOOP (một nhịp thở) cho tới khi khách thao tác
    doze: {
      b: [[400, 900, { h: [5, 8], e: "Shut" }], [1500, 900, { d: [4, 0, 2, 1], h: [11, 12], e: "Shut" }],
        [2600, 800, { d: [4, 0, 2, .99], h: [12, 16], e: "Shut" }], [3500, 800, { d: [4, 0, 2, 1], h: [11, 12], e: "Shut" }]],
      g: [[700, 900, { h: [-4, 8], e: "Shut" }], [1700, 900, { d: [-10, 0, -2, 1], h: [-10, 12], e: "Shut" }],
        [2800, 800, { d: [-10, 0, -2, .99], h: [-11, 16], e: "Shut" }], [3700, 800, { d: [-10, 0, -2, 1], h: [-10, 12], e: "Shut" }]],
      fx: [snore("z", 215, -6, 1900, 1700), snore("z", 225, -10, 2700, 1700), snore("Z", 218, -8, 3400, 1450)],
    },
    // Giật mình tỉnh dậy: mốc 4900 trong số đo là 0 ở đây
    wake: {
      b: [[0, 160, { d: [0, -22, 0, 1.02], h: [-3, -4], l: [52, 16, 1] }], [180, 180, { d: [0, 0, 0, .97], l: [36, 10, 1] }],
        [600, 250, { h: [4, 0], f: [6, 0], m: "Laugh" }], [1600, 450, null]],
      g: [[0, 160, { d: [0, -22, 0, 1.02], h: [3, -4], l: [28, 8, 1], r: [-48, -14, 1] }], [180, 180, { d: [0, 0, 0, .97], l: [20, 6, 1], r: [-34, -10, 1] }],
        [600, 250, { h: [-4, 0], f: [-6, 0], m: "Laugh", r: [-160, -78, 0] }], [1600, 450, null]],
      fx: [],
    },
    // Khách chọn "Tất nhiên". 240ms đầu dành cho việc bỏ tay xuống nếu đang che mắt, wow cũng vậy
    happy: (function () {
      function hers(d, h, eyes) { return { d: d, h: [h, 0], l: [150, 12, 1], m: "Laugh", e: eyes }; }
      function his(d, h, eyes) { return { d: d, h: [h, 0], r: [-150, -10, 1], m: "Laugh", e: eyes }; }
      var up = [0, -20, 0, 1.01], down = [0, 0, 0, .98];
      function heart(name, x, y, at, dx, tilt, size) {
        return [name, x, y, at, 1500, [[0, 0, 0, .22, 0, "ease-out"], [dx / 2, -36, tilt * .75, size, 1], [dx, -75, tilt, size, 0]]];
      }
      return {
        b: [[240, 220, hers(up, -6, "Shut")], [460, 180, hers(down, -6, "Shut")], [900, 300, hers(null, 6, "Eyes")], [2400, 400, null]],
        g: [[310, 220, his(up, 6, "Shut")], [530, 180, his(down, 6, "Shut")], [970, 300, his(null, -6, "Eyes")], [2400, 400, null]],
        fx: [heart("heartA", 120, 50, 600, -29, -8, .81), heart("heartB", 215, 35, 780, 7, 2, .74), heart("heartA", 300, 45, 960, 32, 9, .81)],
      };
    })(),
    // Khách chọn "Rất tiếc"
    wow: (function () {
      function hers(y, sy) { return { d: [-3, y, -1.5, sy], h: [-3, -3], f: [0, -3], l: [127, -258, 1], m: "Oh", e: "Wide" }; }
      function his(y, sy) { return { d: [3, y, 1.5, sy], h: [3, -3], f: [0, -3], l: [137, -262, 1], r: [-131, 258, 1], m: "Oh", e: "Wide" }; }
      return {
        b: [[240, 160, hers(-10, 1.02)], [400, 160, hers(0, 1)], [1500, 300, { h: [5, 0], f: [6, 0], l: [133, -260, 1], m: "Oh", e: "Wide" }], [2700, 420, null]],
        g: [[280, 160, his(-10, 1.02)], [440, 160, his(0, 1)], [1560, 300, { h: [-5, 0], f: [-6, 0], m: "Oh", e: "Wide" }], [2700, 420, null]],
        fx: [],
      };
    })(),
    // Che mắt. Số khuỷu lớn hơn 180 là cố ý: tay đi lên trước ngực mình, không quét sang người bên cạnh
    hide: { b: [[0, 420, SHY.b]], g: [[90, 420, SHY.g]], fx: [] },
    peepB: { b: [[0, 260, { h: [-1, 4], l: [169, -318, 1], r: [-106, 244, -176], f: [5, 1] }], [960, 220, SHY.b]], g: [], fx: [] },
    peepG: { b: [], g: [[0, 260, { h: [1, 4], l: [171, -314, 1], r: [-118, 256, 1], f: [5, 1] }], [960, 220, SHY.g]], fx: [] },
  };
  var DOZE_LOOP = [2600, 4400];

  // Diễn các dòng bắt đầu trong khoảng [from, to). Trả về lúc mọi thứ, kể cả hạt bay, đã xong
  function play(move, from, to) {
    var end = 0;
    from = from || 0;
    function row(o) {
      return function (r) {
        if (r[0] < from || r[0] >= to) return;
        later(r[0] - from, function () { set(o, r[2], r[1], true); });
        end = Math.max(end, r[0] - from + r[1]);
      };
    }
    move.b.forEach(row(B));
    move.g.forEach(row(G));
    move.fx.forEach(function (f) {
      if (f[3] < from || f[3] >= to) return;
      fly(f[0], f[1], f[2], f[5], f[4], f[3] - from);
      end = Math.max(end, f[3] - from + f[4]);
    });
    return end;
  }
  function moving(name) {
    return function (still) { return still ? 0 : play(MOVES[name]); };
  }

  /* ---------------- Các động tác ---------------- */
  var cur = null, timers = [], bubbleTimer;

  function later(ms, fn) {
    var id = setTimeout(function () { timers.splice(timers.indexOf(id), 1); fn(); }, ms);
    timers.push(id);
  }
  function clear() {
    timers.forEach(clearTimeout);
    timers = [];
  }
  function stop(ms) {
    var was = cur;
    clear();
    clearTimeout(lowerTimer);
    lowerTimer = 0;
    cur = null;
    asleep = false;
    if (was) rested(was);
    if (!root) return;
    pose(null, null, ms || (was === "hide" ? 380 : 350), !!MOVES[was]);
    fx.textContent = ""; // gỡ phần tử thì animation dừng theo
  }
  function hush() {
    clearTimeout(bubbleTimer);
    if (bubble) [bubble, hint].forEach(function (b) { b.classList.remove("show"); });
  }
  function speak(text, ms, low) {
    hush();
    bubble.textContent = text;
    bubble.classList.toggle("low", !!low);
    bubble.classList.add("show");
    bubbleTimer = setTimeout(hush, ms);
  }

  var ACTS = {
    greet: function (still) {
      var ms = 4600;
      speak("Chào bạn!", ms);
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
    dance: moving("dance"),
    toss: moving("toss"),
    cheek: moving("cheek"),
    music: moving("music"),
    look: moving("look"),
    doze: function () {
      asleep = true;
      play(MOVES.doze, 0, DOZE_LOOP[1]);
      later(DOZE_LOOP[1], breathe);
      return 0; // không tự xong: chờ wake()
    },
    happy: feel("happy", { m: "Laugh", e: "Shut" }),
    wow: feel("wow", { m: "Oh", e: "Wide" }),
  };
  function feel(name, look) {
    return function (still) {
      if (!still) return play(MOVES[name]);
      pose(look, look);
      return 2000;
    };
  }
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
    stop(name in FORM ? 240 : 0);
    if (blocked() || shy()) { update(); return; }
    cur = name;
    baseY = window.scrollY;
    update();
    if (cur !== name) return; // không có chỗ đứng
    later(ACTS[name](reduce.matches), done);
  }
  function done() { stop(); update(); }

  // Khách chạm: lần lượt từng động tác
  var TAPS = ["kiss", "dance", "toss", "cheek"], nextTap = 0;
  function tap() {
    if (asleep) { wake(); return; } // trình đọc màn hình bấm thẳng, không có pointerdown hay keydown
    // Chạm liên tục: diễn cho xong đã. Lần chạm vừa đánh thức búp bê cũng dừng ở đây, không tính vào vòng
    if (TAPS.indexOf(cur) >= 0 || cur === "party" || cur === "bow" || cur === "doze" || cur in FORM) return;
    if (reduce.matches) { act("kiss"); return; } // chỉ có bóng thoại
    var name = TAPS[nextTap];
    act(name);
    if (cur === name) nextTap = (nextTap + 1) % TAPS.length;
  }

  /* ---------------- Theo khách điền form (máy tính) ----------------
     hide: che mắt khi con trỏ nằm trong ô chữ hoặc ô số · happy, wow: khách chọn tham dự hoặc không.
     Ba động tác này không giữ búp bê đứng lại: che form thì búp bê vẫn ló đầu hoặc lặn xuống như lúc nghỉ. */
  var FORM = { hide: true, happy: true, wow: true };
  var LOWER_AFTER = 250;    // rời ô bao lâu mới bỏ tay, để chuyển thẳng sang ô khác tay vẫn giữ
  var PEEP = [7000, 10000]; // cách nhau bao lâu thì một búp bê hé mắt, thay phiên
  var lowerTimer = 0, hinted = false;
  var answered = false; // form vừa báo kết quả: con trỏ còn trong ô cũng không che, tới khi khách bấm vào ô hoặc gõ tiếp

  function writing(e) { return !!e && !!e.matches && e.matches(".form textarea, .form input:not([type=radio])"); }
  function shy() { return !phone.matches && !answered && !document.hidden && writing(document.activeElement) && typing(); }
  // Che mắt hoặc bỏ tay xuống cho khớp với con trỏ. Gọi ở cuối update()
  function cover() {
    var l = root.dataset.level;
    if (shy() && (l === "up" || l === "peek")) {
      clearTimeout(lowerTimer);
      lowerTimer = 0;
      if (cur !== "hide") hide();
    } else if (cur === "hide" && !lowerTimer) lowerTimer = setTimeout(done, LOWER_AFTER);
  }
  function hide() {
    stop();
    hush();
    cur = "hide";
    if (reduce.matches) { pose(SHY.b, SHY.g); return; }
    play(MOVES.hide);
    later(rnd(PEEP[0], PEEP[1]), peep("peepG"));
    // Bóng thoại: một lần mỗi lần mở trang. Đang che ô khách gõ thì để dành cho lần sau
    if (hinted || meets(hint, document.activeElement)) return;
    hinted = true;
    hint.classList.add("show");
    bubbleTimer = setTimeout(hush, 2200);
  }
  function peep(name) {
    return function () {
      if (root.dataset.level === "up") play(MOVES[name]);
      later(rnd(PEEP[0], PEEP[1]), peep(name === "peepG" ? "peepB" : "peepG"));
    };
  }
  function meets(a, b) {
    var r = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
  }
  // Khách quay lại ô: bấm vào ô đang có con trỏ thì không có focusin, nên nghe cả hai
  ["pointerdown", "input"].forEach(function (type) {
    document.addEventListener(type, function (e) {
      if (!answered || !writing(e.target)) return;
      answered = false;
      if (root) update();
    });
  });

  /* ---------------- Động tác nghỉ ----------------
     Chỉ chạy khi búp bê đang đứng cả người và không diễn gì; bị cắt ngang bởi mọi động tác khác.
     Mỗi số là [ít nhất, nhiều nhất] mili giây tính từ lúc diễn xong lượt trước. */
  var IDLE = { look: [20000, 30000], music: [15000, 20000], doze: [0, 0] };
  var DOZE_AFTER = 60000; // khách để yên bao lâu thì búp bê ngủ
  var IDLE_GAP = 4000;    // nghỉ tối thiểu trước mỗi động tác nghỉ
  var due = { look: 0, music: 0 }, quietSince = 0, freeAt = 0, idleTimer, watching = false, asleep = false;
  var music = document.getElementById("bgMusic");
  var STIRS = ["scroll", "keydown", "pointerdown", "pointermove"];

  function musicOn() { return !!music && !music.paused && !music.ended && music.readyState > 2; }
  function rested(name) {
    freeAt = Date.now() + IDLE_GAP;
    if (name in due) due[name] = Date.now() + rnd(IDLE[name][0], IDLE[name][1]);
  }
  // Khách còn đang thao tác. Chỉ nghe khi búp bê đứng nghỉ, xem plan()
  function stir(e) {
    // Trình duyệt có thể tự phát pointermove khi hình chuyển động dưới con trỏ đứng yên
    if (e.type === "pointermove" && e.movementX === 0 && e.movementY === 0) return;
    quietSince = Date.now();
    if (asleep) wake();
  }
  function watch(on) {
    if (on === watching) return;
    watching = on;
    STIRS.forEach(function (type) {
      if (on) window.addEventListener(type, stir, { passive: true });
      else window.removeEventListener(type, stir, { passive: true });
    });
    if (!on) return;
    quietSince = Date.now();
    rested("look");
  }
  // Hẹn động tác nghỉ kế tiếp, hoặc thôi hẹn khi không còn đứng nghỉ
  function plan() {
    clearTimeout(idleTimer);
    var on = !!root && !document.hidden && !reduce.matches && root.dataset.level === "up" && (!cur || cur in IDLE);
    watch(on);
    if (!on || cur) return;
    var at = Math.min(due.look, quietSince + DOZE_AFTER, musicOn() ? due.music : Infinity);
    idleTimer = setTimeout(idle, Math.max(at, freeAt) - Date.now());
  }
  function idle() {
    update(); // trang có thể đã đổi dưới chân búp bê mà không cuộn
    if (!watching || cur) return;
    var now = Date.now();
    var name = quietSince + DOZE_AFTER <= now ? "doze" : musicOn() && due.music <= now ? "music" : due.look <= now ? "look" : "";
    if (!name || freeAt > now) return;
    stop();
    cur = name;
    clearTimeout(idleTimer);
    var ms = ACTS[name](false);
    if (ms) later(ms, done);
  }
  function breathe() {
    play(MOVES.doze, DOZE_LOOP[0], DOZE_LOOP[1]);
    later(DOZE_LOOP[1] - DOZE_LOOP[0], breathe);
  }
  function wake() {
    asleep = false;
    quietSince = Date.now(); // trình đọc màn hình đánh thức qua tap(), không qua stir()
    clear();
    fx.textContent = "";
    later(play(MOVES.wake), done);
  }
  if (music) {
    music.addEventListener("playing", plan);
    ["pause", "ended", "emptied", "error"].forEach(function (type) {
      music.addEventListener(type, function () { if (cur === "music") done(); else plan(); });
    });
  }
  if (reduce.addEventListener) reduce.addEventListener("change", function () { if (cur in IDLE) stop(); update(); });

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
  // Ô số lượng đang đóng và các trang Album chưa lật tới vẫn có toạ độ dù không nhìn thấy, nên bỏ qua
  function covers(r, photos, noText) {
    function over(q) { return q.width > 0 && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }
    function shut(e) { return !!e.closest(".count:not(.open), .sheet:not(.on), .curl"); }
    var found = false;
    document.querySelectorAll(".screen:not([hidden]) > *, .cluster").forEach(function (part) {
      if (found || !over(part.getBoundingClientRect())) return;
      found = Array.prototype.some.call(part.querySelectorAll("a, button, input, textarea, label"), function (e) {
        return (photos || !e.hasAttribute("data-full")) && over(e.getBoundingClientRect()) && !shut(e);
      });
      if (noText) return;
      var walk = document.createTreeWalker(part, NodeFilter.SHOW_TEXT), range = document.createRange(), n;
      while (!found && (n = walk.nextNode())) {
        if (!n.data.trim() || !over(n.parentElement.getBoundingClientRect()) || shut(n.parentElement)) continue;
        range.selectNodeContents(n);
        found = Array.prototype.some.call(range.getClientRects(), over);
      }
    });
    return found;
  }

  var HEIGHT = ["gone", "away", "peek", "up"]; // thấp đến cao
  function level() {
    if (blocked()) return "gone";
    if (cur === "party" || cur === "bow") return "up";
    if (phone.matches && typing() || keyboardOpen()) return "gone";
    if (cur && !(cur in IDLE || cur in FORM) || keyFocus()) return "up"; // động tác nghỉ không giữ búp bê đứng lại
    if (!(phone.matches && scrolled) && !covers(area(1, closeBtn.offsetWidth), true)) return "up";
    return covers(area(PEEK, 0), false) ? "away" : "peek";
  }
  // Khung nhìn thấy của búp bê khi trồi lên một phần (part = 1: cả người)
  function area(part, extra) {
    var left = box.offsetLeft, bottom = root.offsetHeight; // ở Album trên điện thoại, .dolls kết thúc trên thanh dưới
    return { left: left, right: left + box.offsetWidth + extra, top: bottom - box.offsetHeight * part, bottom: bottom };
  }
  function update() {
    if (!root) return;
    var l = level();
    if (cur && (l === "gone" || l !== "up" && cur in IDLE || l === "away" && cur in FORM)) { stop(); hush(); }
    if (l === "gone" && !dismissed) hush();
    root.dataset.level = l;
    cover();
    // Tự trồi lên diễn ngay trên nút hay liên kết thì để chạm xuyên qua. Động tác do khách vừa chạm, hay lúc đứng nghỉ thì không cần
    root.classList.toggle("pass", !!cur && TAPS.indexOf(cur) < 0 && !(cur in IDLE || cur in FORM) && covers(area(1, closeBtn.offsetWidth), true, true));
    plan();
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
  // Chữ trong form đổi chỗ mà trang không cuộn: dòng báo đổi chữ, ô số lượng mở hoặc thu
  document.addEventListener("wd:say", function (e) {
    if (e.detail.kind) answered = true;
    update();
  });
  if (window.ResizeObserver) {
    var formSize = new ResizeObserver(function () {
      // Ô đang mở mà chạm búp bê thì nhường chỗ ngay, còn trồi lên lại thì chờ dừng hẳn
      if (root && HEIGHT.indexOf(level()) < HEIGHT.indexOf(root.dataset.level)) update();
      settle();
    });
    document.querySelectorAll(".form").forEach(function (f) { formSize.observe(f); });
  }

  document.addEventListener("focusin", function (e) {
    if (!root || !e.target.closest(".form")) return;
    answered = false;
    if (cur && cur !== "hide" && e.target.tagName !== "BUTTON") {
      // Máy tính: vào ô chữ thì che mắt (update). Vào hai ô chọn thì diễn tiếp, trừ khi đang che form. Bóng thoại che form thì chỉ cất bóng thoại
      if (phone.matches || keyboardOpen() || covers(area(1, closeBtn.offsetWidth), true)) { stop(); hush(); }
      else if (covers(bubble.getBoundingClientRect(), false)) hush();
    }
    update();
  });
  document.addEventListener("focusout", function () {
    if (cur === "hide") cover();
    settle();
  });

  document.addEventListener("visibilitychange", function () {
    if (document.hidden) {
      clearTimeout(blinkTimer);
      if (cur) { stop(); hush(); }
      plan();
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
  document.addEventListener("wd:page", settle); // Album vừa lật xong một trang
  document.addEventListener("wd:lightbox", function (e) { lightbox = e.detail.open; update(); });
  document.addEventListener("wd:attend", function (e) {
    if (!root || phone.matches || document.hidden) return;
    answered = writing(document.activeElement); // có trình duyệt không chuyển con trỏ sang ô chọn khi bấm chuột
    hush();
    act(e.detail.attend === "yes" ? "happy" : "wow");
  });
  document.addEventListener("wd:rsvp", function (e) {
    answered = true;
    // Màn cảm ứng: cất bàn phím để khách thấy búp bê
    var a = document.activeElement;
    if (window.matchMedia("(pointer: coarse)").matches && a && a.closest(".form")) a.blur();
    act(e.detail.attend === "yes" ? "party" : "bow");
  });
})();
