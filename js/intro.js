/* Cảnh mở đầu trước bìa phong bì: hai chú mèo kéo cổng hoa, tranh Tây Ninh hiện ra, chữ TC rồi tên hai bạn.
   Bật/tắt bằng showIntro trong js/config.js. Đoạn script ở đầu index.html quyết định có chạy hay không
   (class "intro" trên <html>); gỡ class đó là bìa phong bì hiện ra như bình thường.
   Mọi chuyển động là Web Animations dài bằng nhau, bắt đầu cùng lúc: sửa nhịp thì sửa số giây trong track(). */
(function () {
  "use strict";

  var html = document.documentElement;
  if (!html.classList.contains("intro")) return;
  clearTimeout(window.introWait);

  var anims = [], timers = [];
  try { run(); } catch (e) { // lỗi bất ngờ: gỡ sạch cảnh để khách vẫn vào được bìa
    console.error("Cảnh mở đầu lỗi:", e);
    timers.forEach(clearTimeout);
    anims.forEach(function (a) { a.cancel(); });
    var left = document.querySelector(".in-root");
    if (left) left.remove();
    strip();
    html.classList.remove("intro", "intro-on", "intro-garden");
  }

  function strip() { // những thứ cảnh đặt thêm vào trong tranh bìa
    Array.prototype.forEach.call(document.querySelectorAll(".cover-art .in-x"), function (n) { n.remove(); });
  }

  function run() {
  var GUARD = 300;          // ms sau khi cảnh tự hết: bỏ qua cú chạm vốn định bấm "bỏ qua"
  var WAIT = 3000;          // chờ ảnh tối đa, tính từ lúc mở trang (ms)
  var PRE = 0.9, END = 9.7; // giây: đứng chờ trước khi kéo, và từ lúc kéo tới lúc bấm được phong bì
  var PULL = 2.3;           // giây: thời gian mèo kéo rèm
  var BOW = 2.65, EXIT = 3.55, GONE = 4.3; // giây: mèo cúi chào, bắt đầu bước đi, đã khuất hẳn (chữ TC vẽ từ lúc này)
  var TOTAL = (PRE + END) * 1000;

  var cover = document.getElementById("cover");
  var art = cover.querySelector(".cover-art");
  var stage = cover.querySelector(".cover-stage");
  var garden = cover.querySelector(".garden");
  var openBtn = document.getElementById("openBtn");
  var W = cover.clientWidth, H = cover.clientHeight;
  var tall = window.matchMedia("(max-aspect-ratio: 1/1)").matches; // cùng điều kiện đổi tranh trong style.css
  var small = tall || H < 500;
  var state = "wait";

  /* ---------------- Tiện ích ---------------- */
  function el(cls, parent, tag) {
    var e = document.createElement(tag || "div");
    e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function draw(parent, html) {
    parent.insertAdjacentHTML("beforeend", '<svg class="in-svg" viewBox="0 0 1 1">' + html + "</svg>");
    return parent.lastChild;
  }
  function joint(x, y, parent) {
    var e = el("in-j", parent);
    e.style.left = x / 100 + "em";
    e.style.top = y / 100 + "em";
    return e;
  }
  // frames: [[giây, giá trị, easing tới khung sau]...], giây 0 là lúc bắt đầu kéo rèm
  function track(node, prop, frames) {
    var keys = frames.map(function (f) {
      var k = { offset: Math.min(1, Math.max(0, (f[0] + PRE) * 1000 / TOTAL)), easing: f[2] || "linear" };
      if (prop === "show") { k.opacity = f[1]; k.visibility = f[1] ? "visible" : "hidden"; }
      else k[prop] = f[1];
      return k;
    });
    function edge(from, offset) {
      var k = {};
      Object.keys(from).forEach(function (n) { k[n] = from[n]; });
      k.offset = offset;
      return k;
    }
    if (keys[0].offset > 0) keys.unshift(edge(keys[0], 0));
    if (keys[keys.length - 1].offset < 1) keys.push(edge(keys[keys.length - 1], 1));
    var a = node.animate(keys, { duration: TOTAL, fill: "both" });
    a.pause();
    a.id = "intro";
    anims.push(a);
    return a;
  }
  function loop(node, keys, ms, more) {
    var o = { duration: ms, iterations: Infinity, easing: "ease-in-out" };
    Object.keys(more || {}).forEach(function (k) { o[k] = more[k]; });
    node.animate(keys, o);
  }
  function fade(node, a, b, c, d) { track(node, "opacity", [[a, 0], [b, 1], [c, 1], [d, 0]]); }
  function px(n) { return n.toFixed(2) + "px"; }
  function move(x, y, more) { return "translate(" + px(x) + "," + px(y) + ")" + (more || ""); }
  function box(node, x, y, w, h) {
    node.style.cssText += ";left:" + px(x) + ";top:" + px(y) + (w ? ";width:" + px(w) : "") + (h ? ";height:" + px(h) : "");
    return node;
  }
  var OUT = "cubic-bezier(.22,.61,.36,1)", INOUT = "cubic-bezier(.45,.05,.4,1)", SPRING = "cubic-bezier(.3,1.35,.5,1)";

  /* ---------------- Hai chú mèo ----------------
     Khung vẽ 140 x 210 đơn vị, 100 đơn vị = 1em, chân ở y = 206. Cả hai vẽ với phía ngoài bên trái;
     mèo cô dâu được lật ngang. Mỗi bộ phận vẽ quanh khớp của nó. */
  var SHOULDER = [90, 108], UPPER = 27, FORE = 27; // tay phía trong: khớp vai, hai đoạn tay
  var FUR = {
    groom: { fill: "#2b2628", line: "#120e10", light: "#6d6468", paw: "#f7efe0", pawLine: "#b9a893", ear: "#d9a9a9" },
    bride: { fill: "#e9a565", line: "#8a4a22", light: "#c0713a", paw: "#fff1da", pawLine: "#b98655", ear: "#f4b9ae" }
  };
  function catArt(who) {
    var c = FUR[who], bride = who === "bride";
    var ol = 'stroke="' + c.line + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
    function p(d, fill, more) { return '<path d="' + d + '" fill="' + (fill || "none") + '" ' + (more || "") + "/>"; }
    function hair(d, w) { return p(d, "none", 'stroke="' + c.light + '" stroke-width="' + (w || 1.3) + '" stroke-linecap="round"' + (bride ? "" : ' opacity=".75"')); }
    function stripe(d) { return p(d, c.light, ""); }
    var pawArt = function (x, y, r) {
      return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="' + r * .95 + '" fill="' + c.paw + '" stroke="' + c.pawLine + '" stroke-width="1.5"/>';
    };
    var leg = p("M-12-8C-14 12-12 26-11 34C-17 36-18 46-11 46H8C14 46 13 37 10 34C13 22 13 6 12-8Z", c.fill, ol) +
      p("M-11.5 31L-7 28L-3 31.5L1 28L5 31.5L10 29.5C11 32 10.5 34 11 35C14 39 13 45 8 45H-11C-17 45-16 37-11.5 34.5Z", c.paw, 'stroke="' + c.pawLine + '" stroke-width="1"') +
      p("M-6 45V40M0 45V40", "none", 'stroke="' + c.pawLine + '" stroke-width="1.3" stroke-linecap="round"');
    var arm = p("M-7.5-3C-7.5-11 7.5-11 7.5-3L7 " + UPPER + "C7 34-7 34-7 " + UPPER + "Z", c.fill, ol) +
      (bride ? stripe("M-7 6L1 9L-7 11ZM7 15L-1 18L7 20Z") : hair("M-3 3C-4 9-4 14-3 20"));
    var fore = p("M-7 0C-7-8 7-8 7 0L6.5 " + (FORE - 3) + "H-6.5Z", c.fill, ol) +
      (bride ? stripe("M-6.5 5L1 8L-6.5 10ZM6.5 11L-1 14L6.5 16Z") : hair("M3 2C4 7 4 11 3 16")) +
      pawArt(0, FORE, 8.6) + p("M-3 " + (FORE + 7.5) + "V" + (FORE + 3.5) + "M3 " + (FORE + 7.5) + "V" + (FORE + 3.5), "none", 'stroke="' + c.pawLine + '" stroke-width="1.3" stroke-linecap="round"') +
      '<circle r="5.8" cy="-.5" fill="' + c.fill + '"/>'; // che đường viền ở khuỷu tay
    var tailD = "M4 2C-20 6-35-12-29-34C-25-48-33-57-41-53";
    var tail = p(tailD, "none", 'stroke="' + c.line + '" stroke-width="14.5" stroke-linecap="round"') +
      p(tailD, "none", 'stroke="' + c.fill + '" stroke-width="11" stroke-linecap="round"') +
      (bride ? p(tailD, "none", 'stroke="' + c.light + '" stroke-width="11" stroke-dasharray="4 11" stroke-dashoffset="-14"') : hair("M-8 1C-20 0-28-12-26-28"));
    var body = p("M52 94C44 108 37 130 39 152C41 170 54 177 70 177C86 177 99 170 101 152C103 130 96 108 88 94C82 86 58 86 52 94Z", c.fill, ol) +
      (bride
        ? p("M57 93C54 103 55 110 51 118L55 117C52 130 52 146 56 157C60 169 80 169 84 157C88 146 88 130 85 117L89 118C85 110 86 103 83 93Z", c.paw) +
          stripe("M42 124L52 129L40.5 131ZM39.5 141L50 146L39.5 149ZM98 124L88 129L99.5 131ZM100.5 141L90 146L100.5 149Z") +
          p("M62 120L64 126M78 120L76 126M70 136V142M62 150L64 155M78 150L76 155", "none", 'stroke="#e5c79f" stroke-width="1.5" stroke-linecap="round"')
        : hair("M50 112C45 124 44 136 46 148M57 108C53 118 52 126 52 134M92 118C96 130 96 140 94 152M64 160C70 163 76 162 80 159"));
    var ear = "M33 55C27 36 30 17 36 7C47 13 57 23 62 36Z", inn = "M38 44C35 32 36 23 39 17C45 21 50 27 53 34Z";
    var flip = 'transform="matrix(-1 0 0 1 140 0)"';
    var head = p(ear, c.fill, ol) + p(inn, c.ear) + p(ear, c.fill, ol + " " + flip) + p(inn, c.ear, flip) +
      p("M28 63C26 41 45 31 70 31C95 31 114 41 112 63C111 84 93 95 70 95C47 95 29 84 28 63Z", c.fill, ol) +
      (bride
        ? stripe("M67.5 33H72.5L70 47ZM57 34.5L62.5 33.5L63 45ZM83 34.5L77.5 33.5L77 45ZM29 60L40 64L29.5 66ZM31 72L42 73L33 78ZM111 60L100 64L110.5 66ZM109 72L98 73L107 78Z")
        : hair("M52 38C58 35 64 34 70 34M36 52C38 47 41 44 45 41M36 78C40 84 46 88 52 90M96 86C101 82 104 78 106 73"));
    function smile(x) { return "M" + (x - 7) + " 63C" + (x - 4) + " 56 " + (x + 4) + " 56 " + (x + 7) + " 63"; }
    var ink = bride ? "#5b2d16" : "#fdf7ec";
    var line = 'stroke="' + ink + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"';
    var muzzle = (bride ? p("M70 50C66 60 58 62 52 70C46 80 56 92 70 92C84 92 94 80 88 70C82 62 74 60 70 50Z", c.paw) : "") +
      '<ellipse cx="45" cy="73" rx="6.5" ry="4" fill="#e8798f" opacity="' + (bride ? .5 : .55) + '"/><ellipse cx="95" cy="73" rx="6.5" ry="4" fill="#e8798f" opacity="' + (bride ? .5 : .55) + '"/>' +
      p("M66 69.5C68 68 72 68 74 69.5C74 72 71.5 74 70 74.5C68.5 74 66 72 66 69.5Z", "#ee8f98") +
      p("M70 74.5V77M62.5 77.5C64 82 69 81.5 70 77C71 81.5 76 82 77.5 77.5", "none", line.replace("2.4", "2")) +
      p("M40 77L22 74M41 81L24 83M100 77L118 74M99 81L116 83", "none", 'stroke="' + (bride ? "#fffaf0" : "#fdf7ec") + '" stroke-width="1.4" stroke-linecap="round"') +
      (bride ? p("M22 74L40 77M24 83L41 81M118 74L100 77M116 83L99 81", "none", 'stroke="#a8632f" stroke-width=".7" stroke-linecap="round" opacity=".7"') : "");
    var shut = p(smile(53) + smile(87), "none", line);
    function eye(x) {
      return bride
        ? '<ellipse cx="' + x + '" cy="60" rx="5" ry="6.6" fill="#4a2413"/><circle cx="' + (x + 1.8) + '" cy="57.3" r="2" fill="#fff"/>'
        : '<ellipse cx="' + x + '" cy="60" rx="7" ry="7.6" fill="#f7e9b0"/><ellipse cx="' + (x + .8) + '" cy="60.3" rx="4.2" ry="5.9" fill="#1a1516"/><circle cx="' + (x + 2.4) + '" cy="57.6" r="1.8" fill="#fff"/>';
    }
    var bow = '<g stroke="#7d2743" stroke-width="1.6" stroke-linejoin="round">' + p("M70 97C62 89 52 88 50 92C48 98 49 104 52 106C58 107 65 103 70 98Z", "#c2496f") + p("M70 97C78 89 88 88 90 92C92 98 91 104 88 106C82 107 75 103 70 98Z", "#c2496f") +
      '<rect x="65.5" y="92.5" width="9" height="9.5" rx="3" fill="#d9638a"/></g>' + p("M54 95C57 96 60 97 63 98M86 95C83 96 80 97 77 98", "none", 'stroke="#f0a5bb" stroke-width="1.3" stroke-linecap="round"');
    var lace = 'stroke="#e39ab0" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"';
    var veil = p("M50 29C32 40 18 74 14 116Q20 122 25 117Q31 124 37 118Q44 125 50 118L62 92H78L90 118Q96 125 103 118Q109 124 115 117Q120 122 126 116C122 74 108 40 90 29Z", "#fffafa", lace + ' fill-opacity=".86"') +
      p("M40 44C30 64 25 86 24 108M100 44C110 64 115 86 116 108M34 74C32 88 34 100 36 110M106 74C108 88 106 100 104 110", "none", 'stroke="#efb9c8" stroke-width="1" stroke-linecap="round"');
    var petals = "";
    [0, 72, 144, 216, 288].forEach(function (a) { petals += '<path d="M0 0C-5-3-5-10 0-11.5C5-10 5-3 0 0Z" transform="rotate(' + a + ')"/>'; });
    var flower = p("M44 34C54 25 86 25 96 34C88 33 80 31 70 31C60 31 52 33 44 34Z", "#fffafa", lace) +
      '<g transform="translate(46 30)">' + p("M4 4C10 8 16 8 20 5C15 1 9 0 4 4ZM-5 3C-10 9-16 10-20 8C-16 2-10 0-5 3Z", "#8fae72", 'stroke="#5f7d47" stroke-width="1"') +
      '<g fill="#ea7d9d" stroke="#a83a60" stroke-width="1.2">' + petals + '</g><circle r="3" fill="#f7d774" stroke="#b98a2c" stroke-width=".8"/></g>';
    return { leg: leg, arm: arm, fore: fore, tail: tail, body: body, head: head, face: muzzle, open: eye(53) + eye(87), shut: shut, bow: bride ? "" : bow, veil: bride ? veil : "", flower: bride ? flower : "" };
  }
  function buildCat(who, parent) {
    var a = catArt(who), o = {};
    o.root = el("in-cat", parent);
    o.flip = el("in-flip", o.root);
    if (who === "bride") o.flip.style.transform = "scaleX(-1)";
    el("in-shade", o.flip);
    o.lean = joint(70, 206, o.flip);
    function at(x, y, html, on) { var j = joint(x, y, on); if (html) draw(j, html); return j; }
    function abs(html, on) { return draw(on, '<g transform="translate(-70 -92)">' + html + "</g>"); }
    var base = joint(-70, -206, o.lean);
    o.tail = at(48, 164, a.tail, base);
    o.legs = [at(57, 160, a.leg, base), at(83, 160, '<g transform="scale(-1 1)">' + a.leg + "</g>", base)];
    o.headBack = joint(70, 92, base);
    if (a.veil) abs(a.veil, o.headBack);
    o.outer = at(50, SHOULDER[1], a.arm, base);
    o.outerFore = at(0, UPPER, a.fore, o.outer);
    draw(base, a.body);
    o.head = joint(70, 92, base);
    abs(a.head, o.head);
    o.face = joint(0, 0, o.head);
    abs(a.face, o.face);
    o.open = joint(0, 0, o.face); abs(a.open, o.open);
    o.shut = joint(0, 0, o.face); abs(a.shut, o.shut);
    if (a.flower) abs(a.flower, o.head);
    if (a.bow) draw(base, a.bow);
    o.arm = at(SHOULDER[0], SHOULDER[1], a.arm, base);
    o.fore = at(0, UPPER, a.fore, o.arm);
    return o;
  }

  /* ---------------- Khung cảnh ---------------- */
  var root = el("in-root", cover);
  var scene = el("in-scene", root);
  scene.setAttribute("aria-hidden", "true");
  var skip = el("in-skip", root, "button");
  skip.type = "button";
  skip.textContent = "Bỏ qua";
  var pics = [];
  function pic(name, parent, cls) {
    var i = el(cls || "in-pic", parent, "img");
    i.alt = "";
    pics.push(i);
    i.dataset.src = "assets/img/" + name + ".webp";
    return i;
  }

  /* Tranh Tây Ninh: phóng nhẹ rồi trở về đúng cỡ. world vẽ theo toạ độ px của cover.webp (1672 x 941);
     cover-p.webp là phần x từ 560 của cùng tranh nên dùng chung toạ độ */
  var ph = tall ? art.offsetHeight : H;
  var k = tall ? Math.max(W / 1112, ph / 941) : Math.max(W / 1672, H / 941);
  var world = box(el("in-world", scene), tall ? W - 1672 * k : (W - 1672 * k) / 2, tall ? H - 941 * k : (H - 941 * k) / 2);
  world.style.fontSize = 100 * k + "px"; // 100px của tranh = 1em
  world.style.transformOrigin = tall ? px(W / 2 - (W - 1672 * k)) + " " + px(941 * k)
    : px(836 * k) + " " + px(H * .6 - (H - 941 * k) / 2);
  // Lớp trong tranh: nền, núi (sau dãy nhà), bùng binh. Thứ thêm vào (class in-x) dùng chung toạ độ với world
  var back = art.querySelector(".ca-bg"), sky = art.querySelector(".ca-sky"), hill = art.querySelector(".ca-hill"), isle = art.querySelector(".ca-isle");
  var ART = 1, BACK = +getComputedStyle(back).opacity; // độ nhạt của nền ở bìa, lấy từ style.css
  function under(cls, node) { // đặt thêm một lớp ngay dưới node
    var n = document.createElement("div");
    n.className = "in-x " + cls;
    node.parentNode.insertBefore(n, node);
    return n;
  }
  var zoom = [[0, "scale(1)", INOUT], [4.4, "scale(1.06)"], [8.3, "scale(1.06)", INOUT], [9.5, "scale(1)"]];
  var pale = [[3.3, 1, "ease-in-out"], [4.2, .44], [8.4, .44, "ease-in-out"], [9.4, ART]];
  [art, world].forEach(function (n) { track(n, "transform", zoom); });
  track(art, "opacity", pale);
  /* Núi dâng lên từ sau dãy nhà, rồi bùng binh nhô ra trước và lớn nhẹ; nền nhạt dần cùng lúc.
     Cả hai chỉ phóng to quanh điểm nằm trong hình nên luôn che kín hình gốc ở dưới; trước 4,4 giây về đúng chỗ */
  track(back, "opacity", [[.7, 1, "ease-in-out"], [2.3, BACK]]);
  under("in-erase", hill);
  track(hill, "transform", [[.7, "translateY(1.25em) scale(1)", "cubic-bezier(.3,.1,.25,1)"], [2.3, "translateY(0em) scale(1.07)", "linear"], [3.3, "translateY(0em) scale(1.09)", "ease-in-out"], [4.5, "translateY(0em) scale(1)"]]);
  var shade = under(tall ? "in-glow far" : "in-glow", isle);
  track(shade, "opacity", [[1.4, 0, "ease-in-out"], [2.7, 1], [3.3, 1, "ease-in-out"], [4.5, 0]]);
  track(isle, "opacity", [[.9, 0, "ease-in-out"], [1.5, 1]]);
  track(isle, "transform", [[1.4, "translateY(0em) scale(1)", "cubic-bezier(.35,.05,.25,1)"], [2.8, "translateY(0em) scale(1.17)", "linear"], [3.3, "translateY(0em) scale(1.185)", "ease-in-out"], [4.5, "translateY(0em) scale(1)"]]);
  track(world, "opacity", [[3.3, 1, "ease-in-out"], [4.2, .5], [8.4, .5], [8.9, 0]]);

  var PINK = 'fill="none" stroke="#d4708f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  function prop(x, y, html) { var j = joint(x, y, world); draw(j, html); return j; }

  // 1. Trời: vầng sáng sau đỉnh núi, mây, chim
  var sun = under("in-sun", hill);
  track(sun, "opacity", [[.5, 0, "ease-out"], [2.2, 1], [8.3, 1, "ease-in-out"], [9, 0]]);
  function cloud(x, y, s, from, to) {
    var c = prop(x, y, '<g transform="scale(' + s + ')"><path d="M0 40C4 28 18 25 27 31C25 12 46 2 62 11C71-5 100-6 109 13C125 6 142 17 140 32C152 27 165 31 171 40" fill="#fff" stroke="#d4708f" stroke-width="' + 1.7 / s + '" stroke-linecap="round"/><path d="M-24 46C10 43 40 47 66 45M84 47C120 43 160 48 196 44M30 54C60 51 90 55 122 52M62 11C56 13 53 17 52 22M109 13C102 13 97 16 94 21" ' + PINK.replace('"2"', '"' + 1.4 / s + '"') + "/></g>");
    track(c, "transform", [[-PRE, "translateX(" + from / 100 + "em)"], [END, "translateX(" + to / 100 + "em)"]]);
  }
  if (tall) { cloud(1060, 120, .9, -60, 60); cloud(1340, 30, .7, 40, -50); }
  else { cloud(560, 70, 1.15, -90, 90); cloud(890, 200, .8, 40, -70); cloud(1360, 60, 1, 70, -60); }
  var flock = joint(0, 0, world);
  [[0, 0, 1], [-34, 13, .85], [-30, -14, .8], [-66, 24, .75], [-64, -26, .7]].forEach(function (b, i) {
    var j = joint(b[0], b[1], flock);
    draw(j, '<path transform="scale(' + b[2] + ')" d="M-15-5C-9-11-3-9 0 0C3-9 9-11 15-5" fill="none" stroke="#b5476c" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>');
    loop(j, [{ transform: "scaleY(1)" }, { transform: "scaleY(-.35)" }], 260 + i * 25, { direction: "alternate" });
  });
  track(flock, "transform", [[1.5, "translate(" + (tall ? "9em,2.3em" : "6.4em,2.9em") + ")", "ease-in-out"], [5, "translate(" + (tall ? "15.2em,.6em" : "15em,.7em") + ")"]]);
  fade(flock, 1.4, 1.9, 4.2, 5);

  // 2. Núi: cáp treo
  var ROPE = [[981, 374], [1068, 342], [1140, 297], [1212, 286], [1281, 268]];
  function ropeAt(t) { // hai đoạn dây võng, nối nhau ở trụ giữa
    var i = t < .5 ? 0 : 2, u = t < .5 ? t * 2 : t * 2 - 1;
    return [0, 1].map(function (a) { return (1 - u) * (1 - u) * ROPE[i][a] + 2 * u * (1 - u) * ROPE[i + 1][a] + u * u * ROPE[i + 2][a]; });
  }
  var lift = document.createElement("div"); // dây cáp và cabin dâng lên cùng núi
  lift.className = "in-x";
  hill.appendChild(lift);
  function onHill(html) { var j = joint(0, 0, lift); draw(j, html); return j; }
  var rope = onHill( '<path d="M981 374Q1068 342 1140 297Q1212 286 1281 268M1140 334V295M1133 297H1147M1281 284V266" ' + PINK.replace('"2"', '"1.8"') + "/>");
  track(rope, "opacity", [[1, 0], [1.6, 1], [7.9, 1], [8.4, 0]]);
  function cabin(t0, t1) {
    var c = onHill( '<g stroke="#b5476c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M0 0V9" fill="none"/><path d="M-13 9H13L16 17V31C16 35 13 36 11 36H-11C-13 36-16 35-16 31V17Z" fill="#fff"/><path d="M-11 15H-2V24H-13V18ZM2 15H11L13 18V24H2Z" fill="#f7cdd8" stroke-width="1.4"/></g><path d="M0 33C-4 30-4 27-2 27C-1 27 0 28 0 28.500C0 28 1 27 2 27C4 27 4 30 0 33Z" fill="#c2496f"/>');
    var f = [], n = 12;
    for (var i = 0; i <= n; i++) {
      var q = ropeAt(t0 + (t1 - t0) * i / n);
      f.push([1.1 + 7.4 * i / n, "translate(" + q[0] / 100 + "em," + q[1] / 100 + "em)"]);
    }
    track(c, "transform", f);
    track(c, "opacity", [[1.1, 0], [1.6, 1], [7.9, 1], [8.4, 0]]);
  }
  cabin(.12, .86);
  if (!tall) cabin(.95, .3);

  // 3. Phố: xe hoa, chạy theo chiều vòng xoay và khuất sau lùm cây hai bên (lane cắt theo mép tán cây)
  // điện thoại dọc: xe đi ở làn xa, sau bùng binh
  var lane = tall ? under("in-lane far", shade) : el("in-lane", world);
  var car = joint(0, 0, lane);
  var cans = joint(-56, -12, car);
  draw(cans, '<g stroke="#b5476c" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"><path d="M0 0C-10 8-14 8-22 9M0 0C-12 4-22 2-34 5" fill="none"/><path d="M-30 5H-22V13H-30ZM-43 0H-35V8H-43Z" fill="#fff"/></g>');
  loop(cans, [{ transform: "rotate(-7deg)" }, { transform: "rotate(9deg)" }], 170, { direction: "alternate" });
  draw(car, '<ellipse cx="2" cy="1" rx="62" ry="5" fill="#b5476c" opacity=".28"/><g stroke="#a83c62" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">' +
    '<path d="M-56-10C-59-22-54-29-42-31C-34-46-22-51-4-51C14-51 24-44 33-32C48-31 57-27 58-18V-9C58-7 56-6 54-6H-52C-54-6-56-7-56-10Z" fill="#fdeef2"/>' +
    '<path d="M-34-31C-28-41-20-45-8-45V-31ZM-2-45C10-45 17-41 25-31H-2Z" fill="#f7cdd8"/><path d="M-5-31V-9M-44-20H-34M2-25H9M33-32C38-28 48-26 57-24" fill="none" stroke-width="1.500"/>' +
    '<path d="M46-27C50-18 50-13 47-7M-28-49C-20-30 20-30 40-30" fill="none" stroke="#e88aa6" stroke-width="2.500"/>' +
    '<g fill="#fff"><circle cx="-34" cy="-6" r="9.500"/><circle cx="35" cy="-6" r="9.500"/></g><g fill="#f0a5bb"><circle cx="-34" cy="-6" r="4"/><circle cx="35" cy="-6" r="4"/></g>' +
    '<path d="M42-31C36-39 31-37 33-31C34-27 38-28 42-31C48-39 53-36 51-31C50-27 46-28 42-31Z" fill="#e0688c"/>' +
    '<g fill="#ea7d9d" stroke-width="1.500"><circle cx="-14" cy="-54" r="5"/><circle cx="-4" cy="-56" r="6"/><circle cx="6" cy="-54" r="5"/></g><path d="M-20-52C-25-54-27-51-26-49M12-52C17-54 19-51 18-49" fill="none" stroke="#7d9c62"/></g>');
  // [x, y] theo đơn vị 100px của tranh. Điện thoại dọc chỉ thấy nửa phải tranh nên xe chạy ở làn phía xa
  var CAR = tall ? [[9.3, 7.24, .56], [11.4, 7.18, .55], [14.7, 7.06, .52]] : [[7, 9.02, 1], [10.2, 9, 1.03], [13.6, 9.16, 1.1]];
  track(car, "transform", CAR.map(function (c, i) { return [[1.2, 2.5, 4][i], "translate(" + c[0] + "em," + c[1] + "em) scale(" + c[2] + ")"]; }));

  // Quầng trắng sau chữ
  var veil = el("in-veil", scene);
  track(veil, "opacity", [[3.4, 0, "ease-in-out"], [4.3, 1], [8.4, 1, "ease-in-out"], [9.1, 0]]);

  /* ---------------- Cổng hoa ----------------
     Hai cánh cùng một đường viền (cánh phải lật ngang). Đường viền lồi ra khỏi trục giữa ít nhất 2px ở mọi
     độ cao nên khi khép luôn đè lên nhau. Đoạn thẳng NOTCH là chỗ mèo nắm. */
  var catH = tall ? Math.min(.225 * H, .52 * W) : Math.max(.29 * H, 122);
  var S = catH / 2.06, ground = H - Math.max(8, .022 * H); // S: 100 đơn vị vẽ mèo tính ra px
  var gripY = [ground - .74 * S, ground - .92 * S];
  var A = Math.max(16, Math.min(.07 * W, .036 * H)), M = .09 * H; // A: độ lồi, M: phần thừa phía ngoài để rèm nghiêng
  var EDGE = M + W / 2, PW = EDGE + 2 + A + 14; // EDGE: trục giữa tính trong khung của cánh trái

  function scallops(from, to, n, wide, line) { // các múi lồi nối nhau, độ cao so le
    var d = "", span = to - from, total = 0, i, w = [];
    for (i = 0; i < n; i++) { w.push(i % 2 ? .8 : 1.15); total += w[i]; }
    for (i = 0; i < n; i++) {
      var h = span * w[i] / total, x = line + A * wide * (i % 2 ? .95 : 1.33);
      d += "C" + x + " " + (from + h * .12) + " " + x + " " + (from + h * .88) + " " + line + " " + (from + h);
      from += h;
    }
    return d;
  }
  var n1 = gripY[1] - .14 * S, n2 = gripY[0] + .14 * S;
  var up = Math.max(3, Math.round(n1 / (tall ? 105 : H / 6.5)));
  if (up % 2 === 0) up++;
  var edgeD = "M" + (EDGE + 2) + " -4" + scallops(-4, n1, up, 1, EDGE + 2) + "V" + n2 + scallops(n2, H + 6, 1, .9, EDGE + 2);
  function panel(right) {
    var p = box(el("in-panel", scene), -M, 0, PW, H);
    if (right) p.style.left = px(W + M - PW);
    var g = gripY[right ? 1 : 0];
    p.style.transformOrigin = px(right ? PW - EDGE : EDGE) + " " + px(g);
    var inner = el("in-side", p);
    if (right) inner.style.transform = "scaleX(-1)";
    var shape = edgeD + "H-2V-4Z";
    draw(inner, [16, 10, 5].map(function (w) { return '<path d="' + edgeD + '" fill="none" stroke="#6b3b4a" stroke-opacity=".07" stroke-width="' + w + '"/>'; }).join(""));
    var cloth = el("in-cloth", inner);
    cloth.style.webkitClipPath = cloth.style.clipPath = 'path("' + shape + '")';
    var lines = '<path d="' + edgeD + '" fill="none" stroke="#6f9a5e" stroke-width="3"/><path d="' + edgeD + '" transform="translate(-8 0)" fill="none" stroke="#a9c79a" stroke-width="1.4"/>' +
      '<path d="' + edgeD + '" transform="translate(-14 0)" fill="none" stroke="#e3a3b4" stroke-width="1.6" stroke-dasharray=".1 7" stroke-linecap="round"/>';
    draw(inner, lines);
    return p;
  }
  var panels = [panel(true), panel(false)].reverse(); // cánh trái đứng sau trong HTML nên đè lên cánh phải

  // Hoạ tiết giữa mép cổng: bông hoa sáu cánh, hai nhánh lá uốn
  (function () {
    var petals = "", sepals = "", a;
    for (a = 0; a < 360; a += 60) {
      petals += '<path d="M0 0C-9-6-8-19 0-25C8-19 9-6 0 0Z" transform="rotate(' + a + ')"/><path d="M0-6V-15" fill="none" stroke-width="1" transform="rotate(' + a + ')"/>';
      sepals += '<path d="M0 0C-4-10-4-20 0-27C4-20 4-10 0 0Z" transform="rotate(' + (a + 30) + ')"/>';
    }
    var sprig = '<g fill="none" stroke="#6f9a5e" stroke-width="2.200" stroke-linecap="round"><path d="M0-22C2-44-14-52-13-68C-12-78 0-80 2-72C3-67-3-65-5-69"/><path d="M0-34C6-42 12-44 18-43"/></g>' +
      '<g fill="#a9c79a" stroke="#6f9a5e" stroke-width="1.300"><path d="M-2-40C-14-38-20-44-22-51C-13-52-5-48-2-40Z"/><path d="M-9-54C0-54 6-60 7-67C-2-66-8-62-9-54Z"/><path d="M14-43C19-50 26-50 30-47C27-41 20-39 14-43Z"/></g><circle cx="2" cy="-86" r="2.500" fill="#d9638a"/>';
    var j = joint(0, 0, panels[0]);
    j.style.left = px(EDGE + 2);
    j.style.top = px(n1 * .5);
    j.style.fontSize = Math.max(84, Math.min(150, H * .13)) + "px";
    draw(j, sprig + '<g transform="scale(-1)">' + sprig + '</g><g fill="#cfe0c3" stroke="#6f9a5e" stroke-width="1.200">' + sepals + '</g><g fill="#f6c3cf" stroke="#c2496f" stroke-width="1.500">' + petals + '</g><circle r="5" fill="#f7d774" stroke="#b98a2c" stroke-width="1.200"/>');
  })();

  /* ---------------- Khung hoa ---------------- */
  var ow = tall ? Math.min(.215 * W, .13 * H) : Math.min(.105 * W, .17 * H);
  var CX = tall ? .69 * S : Math.max(.72 * S, .066 * W); // tâm mèo khi đã đứng ở góc
  [0, 1].forEach(function (side) {
    var f = side ? " scaleX(-1)" : "";
    // hoa lan rủ hai góc trên
    var o = pic("orchid", scene);
    box(o, side ? W - ow * .74 : -ow * .26, 0, ow);
    o.style.transformOrigin = "50% 0";
    var oh = -ow * 923 / 260 - 40, lean = side ? -5 : 5, on = -ow * .22;
    track(o, "transform", [[2.5 + side * .12, move(0, oh, " rotate(" + lean * 3 + "deg)" + f), OUT], [3.7 + side * .12, move(0, on, " rotate(" + -lean * .6 + "deg)" + f), "ease-in-out"],
      [4.8, move(0, on, " rotate(" + lean * 1.3 + "deg)" + f), "ease-in-out"], [6.3, move(0, on, " rotate(" + lean * .6 + "deg)" + f), "ease-in-out"], [8.3, move(0, on, " rotate(" + lean + "deg)" + f), "ease-in"], [9.1, move(0, oh, f)]]);
  });
  // viền ren trên cùng, cùng kiểu với mép cổng
  (function () {
    var h = Math.max(20, .035 * H), n = Math.round(W / (tall ? 56 : 84)), w = W / n, d = "M0 " + h * .5, i;
    for (i = 0; i < n; i++) d += "c" + w * .12 + " " + h * .66 + " " + w * .88 + " " + h * .66 + " " + w + " 0";
    var l = box(el("in-lace", scene), 0, 0, W, h + 8), cloth = el("in-cloth", l);
    cloth.style.webkitClipPath = cloth.style.clipPath = 'path("' + d + "V-2H0Z" + '")';
    draw(l, '<path d="' + d + '" fill="none" stroke="#6f9a5e" stroke-width="2.400"/><path d="' + d + '" transform="translate(0 -6)" fill="none" stroke="#e3a3b4" stroke-width="1.500" stroke-dasharray=".1 6" stroke-linecap="round"/>');
    track(l, "transform", [[2.3, "translateY(-110%)", OUT], [3.1, "translateY(0)"], [8.4, "translateY(0)", "ease-in"], [9, "translateY(-110%)"]]);
  })();

  // Hoa ly: lớp xa đứng sau mèo, lớp gần đứng trước chân mèo
  function lily(x, y, size, rot, t, near) {
    var i = pic("lily", scene), s = size * S;
    box(i, x - s / 2, y - s * .44, s);
    var down = H - y + s;
    track(i, "transform", [[t, move(0, down, " rotate(" + (rot - 30) + "deg) scale(.6)"), "cubic-bezier(.2,.9,.35,1.08)"], [t + 1.1, move(0, 0, " rotate(" + rot + "deg)"), "ease-in-out"],
      [6, move(0, 0, " rotate(" + (rot + (near ? 4 : -3)) + "deg)"), "ease-in-out"], [8.3 + (near ? .1 : 0), move(0, 0, " rotate(" + rot + "deg)"), "ease-in"], [9.2, move(0, down, " rotate(" + (rot - 20) + "deg) scale(.8)")]]);
  }
  function lilies(list, near) {
    list.forEach(function (l, i) {
      lily(l[0] * S + CX, H - l[1] * S, l[2], l[3], (near ? EXIT - .05 : 2.4) + i * .1, near);
      lily(W - l[0] * S - CX, H - l[1] * S, l[2], -l[3] + 14, (near ? EXIT : 2.48) + i * .1, near);
    });
  }
  lilies([[-.62, 1.3, .95, -34], [.72, .78, 1, 24]].concat(tall ? [] : [[1.4, .42, .85, -10]]), false);

  /* ---------------- Mèo kéo rèm ---------------- */
  var cats = el("in-cats", scene);
  cats.style.fontSize = S + "px";
  track(cats, "visibility", [[GONE, "visible"], [GONE + .02, "hidden"]]);

  function smooth(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  var HOLD = [.52, .37];                              // mép rèm cách tâm mèo: lúc đầu, lúc cuối
  var last = Math.min(CX, .46 * S);                    // tâm mèo lúc mở hết, sau đó bước lại về CX
  var gripEnd = last + HOLD[1] * S, travel = W / 2 - gripEnd; // mép rèm đi từ giữa màn hình tới gripEnd
  var STEPS = 92, D2R = Math.PI / 180;
  function pullAt(t) { // t: 0 → 1. Trả về mọi thứ của một khung, tính bằng đơn vị S (trừ d)
    var p = t < .5 ? 2.6 * Math.pow(t, 2.38) : 1 - 2.6 * Math.pow(1 - t, 2.38);
    p = smooth(t) * .55 + p * .45;
    var d = travel * p;                          // rèm đã đi được bao xa
    var hold = HOLD[0] + (HOLD[1] - HOLD[0]) * smooth((p - .2) / .8); // mép rèm cách tâm mèo
    var speed = Math.sin(Math.PI * t);
    var walked = (d - (HOLD[0] - hold) * S) / S;    // quãng đường mèo đã lùi
    var phase = walked / (tall ? .24 : .34) * Math.PI;
    return { p: p, d: d, hold: hold, speed: speed, x: W / 2 - d - hold * S, phase: phase,
      bob: -.035 * Math.abs(Math.sin(phase)) * Math.min(1, speed * 1.6), lean: -9 * Math.sin(Math.PI * Math.min(1, t * 1.05)) };
  }
  // Góc vai và khuỷu để bàn tay chạm đúng điểm (x, y) so với chân mèo
  function reach(x, y, lean) {
    var r = -lean * D2R, X = x * Math.cos(r) - y * Math.sin(r), Y = x * Math.sin(r) + y * Math.cos(r);
    X -= (SHOULDER[0] - 70) / 100;
    Y -= (SHOULDER[1] - 206) / 100;
    var a = UPPER / 100, b = FORE / 100, q = Math.min(a + b - .002, Math.max(.05, Math.sqrt(X * X + Y * Y)));
    var bend = Math.acos((a * a + b * b - q * q) / (2 * a * b)), in1 = Math.acos((a * a + q * q - b * b) / (2 * a * q));
    var aim = Math.atan2(-X, Y);
    return [(aim + in1) / D2R, -(180 - bend / D2R)];
  }
  function rot(a) { return "rotate(" + a.toFixed(2) + "deg)"; }

  ["groom", "bride"].forEach(function (who, side) {
    var wrap = el("in-catw", cats);
    var c = buildCat(who, wrap), g = (gripY[side] - ground) / S; // độ cao chỗ nắm so với chân
    var X = [], P = [], L = [], U = [], F = [], G = [[], []], i;
    for (i = 0; i <= STEPS; i++) {
      var t = PULL * i / STEPS, s = pullAt(i / STEPS), ik = reach(s.hold, g - s.bob, s.lean);
      var x = s.x - .7 * S, sway = -3.2 * s.speed * (1 - .55 * i / STEPS); // phần rèm phía trên trễ hơn tay
      X.push([t, move(side ? W - x - 1.4 * S : x, ground - 2.06 * S + s.bob * S)]);
      P.push([t, "translateX(" + px(side ? s.d : -s.d) + ") skewX(" + (side ? -sway : sway).toFixed(3) + "deg)"]);
      L.push([t, rot(s.lean)]);
      U.push([t, rot(ik[0])]);
      F.push([t, rot(ik[1])]);
      G[0].push([t, rot(24 * Math.sin(s.phase) * Math.min(1, s.speed * 1.6))]);
      G[1].push([t, rot(-24 * Math.sin(s.phase) * Math.min(1, s.speed * 1.6))]);
    }
    // Rèm tuột khỏi tay, trượt nốt ra ngoài
    var off = W / 2 + A + 40 + M * .3;
    P[P.length - 1][2] = "cubic-bezier(.5,0,.7,1)";
    P.push([PULL + .55, "translateX(" + px(side ? off : -off) + ") skewX(0deg)"]);
    track(panels[side], "transform", P);
    track(panels[side], "visibility", [[0, "visible"], [PULL + .6, "visible"], [PULL + .62, "hidden"]]);
    // Thả rèm, bước lại chỗ đứng chào
    var home = CX - .7 * S, top = ground - 2.06 * S;
    X[STEPS][2] = INOUT;
    X.push([PULL + .55, move(side ? W - home - 1.4 * S : home, top)]);
    X[STEPS + 1][0] = BOW;
    [1, -1].forEach(function (d, n) { G[n].push([PULL + .1, rot(14 * d)], [PULL + .2, rot(0)], [PULL + .28, rot(-14 * d)], [BOW, rot(0)]); });
    // Chào xong, bước ra khỏi mép màn hình phía mình
    var away = home + 1.75 * S;
    for (i = 0; i <= 24; i++) {
      var u = i / 24, gone = away * Math.pow(u, 1.35), step = gone / (.36 * S) * Math.PI, when = EXIT + (GONE - EXIT) * u;
      var at = home - gone;
      X.push([when, move(side ? W - at - 1.4 * S : at, top - .03 * S * Math.abs(Math.sin(step)))]);
      G[0].push([when, rot(20 * Math.sin(step))]);
      G[1].push([when, rot(-20 * Math.sin(step))]);
    }
    track(c.root, "transform", X);
    track(c.legs[0], "transform", G[0]);
    track(c.legs[1], "transform", G[1]);
    // Cúi chào, một tay đặt trước ngực
    L.push([BOW, "rotate(0deg)", INOUT], [BOW + .3, "rotate(0deg) scale(1.03,.92)"], [BOW + .7, "rotate(0deg) scale(1.03,.92)", INOUT], [EXIT, "rotate(0deg)", "ease-in-out"], [EXIT + .2, "rotate(-4deg)"]);
    track(c.lean, "transform", L);
    U[STEPS][2] = OUT; F[STEPS][2] = OUT;
    U.push([PULL + .35, rot(-10), INOUT], [BOW + .15, rot(38)], [BOW + .7, rot(38), INOUT], [EXIT + .05, rot(-14)], [GONE, rot(16)]);
    F.push([PULL + .35, rot(-6), INOUT], [BOW + .15, rot(62)], [BOW + .7, rot(62), INOUT], [EXIT + .05, rot(-8)]);
    track(c.arm, "transform", U);
    track(c.fore, "transform", F);
    track(c.outer, "transform", [[-PRE, rot(12)], [0, rot(12), INOUT], [.5, rot(38), "ease-in-out"], [1.7, rot(30), INOUT], [2.5, rot(12)]]);
    track(c.outerFore, "transform", [[-PRE, rot(-8)], [0, rot(-8), INOUT], [.5, rot(-34)], [1.7, rot(-28), INOUT], [2.5, rot(-8)]]);
    // Đầu: nhìn nhau, gật, kéo, cúi chào, quay ra ngoài bước đi
    function head(x, y, a) { return "translate(" + x / 100 + "em," + y / 100 + "em) rotate(" + a + "deg)"; }
    var heads = [[-PRE, head(0, 0, 0), INOUT], [-.62, head(1, 0, 5), INOUT], [-.42, head(1, 5, 9), INOUT], [-.2, head(1, -1, 4), INOUT], [.15, head(0, 0, 6), INOUT], [PULL * .8, head(0, 0, 5), INOUT],
      [BOW, head(0, 0, 0), INOUT], [BOW + .3, head(1, 14, 4)], [BOW + .7, head(1, 14, 4), INOUT], [EXIT, head(0, -1, 0), "ease-in-out"], [EXIT + .2, head(-1, 0, -5)]];
    track(c.head, "transform", heads);
    track(c.headBack, "transform", heads);
    track(c.face, "transform", [[-PRE, "translate(0,0)", INOUT], [-.62, "translate(.055em,0)"], [PULL, "translate(.045em,0)", INOUT], [BOW, "translate(0,0)"], [BOW + .3, "translate(0,.04em)"], [BOW + .7, "translate(0,.04em)", INOUT], [EXIT, "translate(0,0)"], [EXIT + .2, "translate(-.055em,0)"]]);
    var SHUT = [[-PRE, 0], [-.5, 0], [-.44, 1], [-.22, 1], [-.16, 0], [1.2, 0], [1.26, 1], [2.3, 1], [2.36, 0], [BOW + .15, 0], [BOW + .21, 1], [BOW + .7, 1], [BOW + .76, 0]];
    track(c.shut, "opacity", SHUT);
    track(c.open, "opacity", SHUT.map(function (f) { return [f[0], 1 - f[1]]; }));
    loop(c.tail, [{ transform: "rotate(-7deg)" }, { transform: "rotate(11deg)" }], 620 + side * 90, { direction: "alternate" });
    // Chớp mắt: mắt khép quanh y = 60 (32 đơn vị trên cổ)
    c.open.style.transformOrigin = "0 -.32em";
    loop(c.open, [{ transform: "scaleY(1)" }, { transform: "scaleY(1)", offset: .9 }, { transform: "scaleY(.08)", offset: .94 }, { transform: "scaleY(1)", offset: .98 }, { transform: "scaleY(1)" }], 1900, { delay: side * 260 - 900 });
  });

  lilies([[-.05, .66, 1.05, 6], [-.72, .16, 1.05, 12], [.5, .1, .85, -22], [1.12, .2, .95, 30]].concat(tall ? [[1.75, .02, .8, -8]] : [[1.9, .1, 1.05, -16], [2.7, -.02, .8, 20]]), true);

  /* ---------------- Cánh hoa, bướm: chỉ ở hai dải bên, không qua vùng chữ ---------------- */
  var F6 = [[.05, 2.9, 1], [.9, 3.2, .8], [.09, 4.1, .75], [.95, 4.6, 1], [.02, 5.4, .85], [.94, 5.8, .7]];
  if (!small) F6 = F6.concat([[.1, 3.7, .9], [.88, 4, .9], [.13, 6.2, .7], [.93, 6.4, .8]]);
  F6.forEach(function (f, i) {
    var j = joint(0, 0, scene);
    j.style.fontSize = f[2] * Math.max(85, S * .9) + "px";
    draw(j, '<path d="M0-9C8-8 9 3 0 9C-8 4-8-6 0-9Z" fill="' + (i % 2 ? "#f3a9bc" : "#f9cdd7") + '" stroke="#d4708f" stroke-width="1"/><path d="M0-5C1 0 1 3 0 6" fill="none" stroke="#d4708f" stroke-width=".8"/>');
    var x = f[0] * W, dir = f[0] < .5 ? 1 : -1, sw = Math.min(26, W * .05), fall = H + 40, q = [], n = 6;
    for (var a = 0; a <= n; a++) q.push([f[1] + 3.6 * a / n, move(x + dir * (a % 2 ? sw : 0), -20 + fall * a / n, " rotate(" + dir * a * 65 + "deg)"), "ease-in-out"]);
    track(j, "transform", q);
    track(j, "opacity", [[f[1], 0], [f[1] + .3, 1], [Math.min(8.3, f[1] + 3), 1], [Math.min(8.9, f[1] + 3.5), 0]]);
  });
  var FLY = [[[-.06, .68], [.13, .6], [.24, .53], [.1, .5], [-.08, .46], 2.9], [[1.06, .7], [.86, .63], [.78, .55], [.92, .51], [1.08, .46], 3.5]];
  if (!small) FLY.push([[-.05, .3], [.09, .42], [.13, .56], [.2, .62], [.1, 1.1], 4.2]);
  FLY.forEach(function (f, i) {
    var j = joint(0, 0, scene), t0 = f[5];
    j.style.fontSize = Math.max(70, S * .75) + "px";
    [1, -1].forEach(function (s) {
      var w = joint(0, 0, j);
      draw(w, '<g transform="scale(' + s + ' 1)" stroke="#b5476c" stroke-width="1.300" stroke-linejoin="round"><path d="M0-1C5-16 21-20 23-11C24-3 12 2 0 2Z" fill="' + (i % 2 ? "#fbd9a8" : "#f7b9c9") + '"/><path d="M0 2C10 2 17 7 14 13C10 18 2 11 0 4Z" fill="' + (i % 2 ? "#fdebcf" : "#fbdbe3") + '"/><path d="M4-4C9-10 14-12 18-11" fill="none" stroke-width=".8"/></g>');
      loop(w, [{ transform: "scaleX(1)" }, { transform: "scaleX(.25)" }], 190, { direction: "alternate" });
    });
    draw(j, '<path d="M0-5V8M0-5C-1-10-4-12-5-12M0-5C1-10 4-12 5-12" fill="none" stroke="#7d2743" stroke-width="1.800" stroke-linecap="round"/>');
    track(j, "transform", f.slice(0, 5).map(function (q, n) { return [t0 + n * 1.1, move(q[0] * W, q[1] * H, " rotate(" + (n % 2 ? 14 : -12) + "deg)"), "ease-in-out"]; }));
    track(j, "opacity", [[t0, 0], [t0 + .3, 1], [t0 + 3.9, 1], [t0 + 4.3, 0]]);
  });

  /* ---------------- Chữ lồng TC và tên ---------------- */
  // Vệt sáng: một khe hẹp trượt ngang, bên trong là bản sao màu sáng trượt ngược lại nên đứng yên
  function shine(parent, x, w, h, make, t0, t1) {
    var win = box(el("in-shine", parent), x, 0, w * .34, h), inner = el("in-shine-in", win), a = -w * .4, b = w * 1.05;
    inner.style.width = px(w);
    make(inner);
    track(win, "transform", [[t0, move(a, 0)], [t1, move(b, 0)]]);
    track(inner, "transform", [[t0, move(-a, 0)], [t1, move(-b, 0)]]);
  }
  /* Chữ lồng TC vẽ lại theo dấu sáp, khung 220 x 285. C là một nét bút: tâm nét và nửa bề dày [x y r], điểm điều khiển B-spline */
  function curve(text, n) { // B-spline bậc ba qua các điểm điều khiển, n điểm mỗi đoạn
    var P = text.split(",").map(function (p) { return p.trim().split(" ").map(Number); }), out = [], i, j;
    for (i = 0; i < P.length - 3; i++) for (j = 0; j < n + (i === P.length - 4); j++) out.push([0, 1, 2].map(function (m) {
      var u = j / n, w = 1 - u;
      return (w * w * w * P[i][m] + (3 * u * u * u - 6 * u * u + 4) * P[i + 1][m] + (3 * w * w * w - 6 * w * w + 4) * P[i + 2][m] + u * u * u * P[i + 3][m]) / 6;
    }));
    return out;
  }
  function poly(list) { return "M" + list.map(function (p) { return p[0].toFixed(2) + " " + p[1].toFixed(2); }).join("L"); }
  // Viền của nét từ điểm i tới điểm j, nới thêm grow mỗi bên, hai đầu tròn
  function outline(L, i, j, grow) {
    var one = [], two = [], k, a;
    function dir(k) { var p = L[Math.max(k - 1, 0)], q = L[Math.min(k + 1, L.length - 1)]; return Math.atan2(q[1] - p[1], q[0] - p[0]); }
    function at(k, ang) { var r = L[k][2] + grow; return [L[k][0] + r * Math.cos(ang), L[k][1] + r * Math.sin(ang)]; }
    for (k = i; k <= j; k++) { one.push(at(k, dir(k) - Math.PI / 2)); two.unshift(at(k, dir(k) + Math.PI / 2)); }
    for (a = 1; a < 8; a++) { one.push(at(j, dir(j) + (a / 8 - .5) * Math.PI)); two.push(at(i, dir(i) + (a / 8 + .5) * Math.PI)); }
    return poly(one.concat(two)) + "Z";
  }
  var MC = curve("158.4 105.5 2.8, 130.6 82.9 2.4, 97 72.6 1.6, 62.7 83.7 1.5, 34.7 102.8 2.3, 10.9 132.3 3.8, 7.3 167.2 3.6, 39.2 185.7 1.4, 75.9 192.1 1.7, 109.1 188.2 1.4, 142.2 173.9 1.8, 168 154.7 2.4, 193.8 128.1 5, 213 92.4 7.1, 191 68 1.3, 152.3 77.1 2.7, 122.6 98.8 4.1, 99.3 122.7 5.8, 75.8 147.6 6.4, 55.8 176 6.8, 38.8 205.5 7.8, 30.2 241.3 9.1, 49.7 272.3 4.1, 86.9 277.2 1.8, 119.5 264.9 1.8, 146.8 243.3 1.7, 167.7 215.8 1.5, 185.9 186.4 1.3", 26);
  var BAR = "M26 8C32.7 10 37.5 11.5 51.4 11.5H151.6C171.4 11.5 174.8 10 182.3 8C184.7 12 185.3 15 186.3 20L194.4 58H192.4C174.6 27.1 163.3 15.6 130.2 15.6H63.1C36.1 15.6 25.3 35 11.6 58H9.6L22 17C23.5 12 24.6 11 26 8Z";
  var STEM = "M85.2 12H107.5V186C107.5 210 113 218 128.7 221.4V223.4H64.2V221.4C79.7 218 85.2 210 85.2 186Z";
  // Đường bút: chỉ dùng để làm lộ dần, r là cỡ đầu bút. Hai đầu kéo dài ra ngoài hình một chút
  function extend(L, n) {
    var a = L[0], b = L[1], y = L[L.length - 2], z = L[L.length - 1], u = Math.hypot(a[0] - b[0], a[1] - b[1]), w = Math.hypot(z[0] - y[0], z[1] - y[1]), out = L.slice();
    for (var i = 1; i <= n; i++) {
      out.unshift([a[0] + (a[0] - b[0]) / u * i, a[1] + (a[1] - b[1]) / u * i, a[2]]);
      out.push([z[0] + (z[0] - y[0]) / w * i, z[1] + (z[1] - y[1]) / w * i, z[2]]);
    }
    return out;
  }
  var AHEAD = 12;
  var PENS = {
    bar: extend(curve("4 70 8, 4 70 8, 4 70 8, 12 53 10, 20 35 13, 29 18 16, 46 12 13, 62 13.5 4, 74 13.5 2.4, 98 13.5 2.4, 122 13.5 2.4, 136 13.5 4, 153 12 13, 176 16 17, 184 34 15, 192 52 11, 199 68 8, 199 68 8, 199 68 8", 8), AHEAD),
    stem: extend(curve("96.4 -4 11.3, 96.4 -4 11.3, 96.4 -4 11.3, 96.4 60 11.3, 96.4 120 11.3, 96.4 180 11.3, 96.4 200 14, 96.4 211 23, 96.4 221 38, 96.4 221 38, 96.4 221 38", 8), AHEAD),
    c: extend(MC, AHEAD)
  };
  // C tự cắt chính nó: chia hai phần ở đỉnh vòng phải, mỗi phần một mặt nạ
  function near(x, y, from) { var best = from, d = 1e9; for (var i = from; i < MC.length; i++) { var q = Math.hypot(MC[i][0] - x, MC[i][1] - y); if (q < d) { d = q; best = i; } } return best; }
  var CUT = near(181, 72.7, 300), GAP = 1.7;
  /* Mỗi nét: chuỗi đoạn ngắn, bề rộng theo cỡ đầu bút cộng grow, chung một nhịp dash nên chạy liền một mạch, đầu tròn.
     lag: chạy sau đầu bút bao xa; tol: bề dày đổi quá mức này thì sang đoạn mới.
     Độ dài nét ghi ở data-len để track() dùng */
  function pen(name, i0, i1, grow, lag, tol) {
    var L = PENS[name], S = [0], i, h = "";
    for (i = 1; i < L.length; i++) S.push(S[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
    var all = S[S.length - 1];
    for (i = i0; i < i1;) {
      var e = i + 1;
      while (e < i1 && Math.abs(L[e + 1][2] - L[i][2]) < tol) e++;
      // cả nhóm dùng chung một độ lệch dash; mỗi đoạn tự lùi pha trong dasharray
      var c = S[i] + lag;
      if (c < all) h += '<path d="' + poly(L.slice(i, e + 1)) + '" stroke-width="' + (L[i][2] + L[e][2] + 2 * grow).toFixed(2) +
        '" stroke-dasharray="' + (all - c).toFixed(2) + " " + (2 * all).toFixed(2) + " " + c.toFixed(2) + ' 0"/>';
      i = e;
    }
    return '<g data-pen="' + name + '" data-len="' + all.toFixed(2) + '">' + h + "</g>";
  }
  // Đầu bút vừa khít bề dày nên tròn; lớp rộng hơn chạy ngay sau để mép nét là mép của hình
  function brush(name, i0, i1) { return pen(name, i0, i1, 0, 0, .3) + pen(name, i0, i1, 2.8, 9, 1); }
  // id: tiền tố của mặt nạ. live: có đường bút (chữ đang vẽ); không có thì là hình hoàn chỉnh (dùng cho vệt sáng)
  function monogram(id, fill, w, h, live) {
    function mask(n, inner) { return '<mask id="' + id + n + '" maskUnits="userSpaceOnUse" x="-10" y="-10" width="240" height="305">' + inner + "</mask>"; }
    function use(n) { return live ? ' mask="url(#' + id + n + ')"' : ""; }
    function line(s) { return '<g fill="none" stroke="#fff" stroke-linecap="round" stroke-linejoin="round">' + s + "</g>"; }
    var last = MC.length - 1, X = AHEAD;
    // khoảng của nét C đi trước thân T: phần trên cùng và nét chéo
    var cross = [];
    MC.forEach(function (p, n) { if (p[0] > 78 && p[0] < 115 && p[1] < 160) (cross[n < CUT ? 0 : 1] = cross[n < CUT ? 0 : 1] || []).push(n + X); });
    return '<svg viewBox="0 0 220 285" width="' + w + '" height="' + h + '">' +
      (live ? mask("Bar", line(brush("bar", 0, PENS.bar.length - 2))) + mask("Stem", line(brush("stem", 0, PENS.stem.length - 2))) +
        mask("C1", line(brush("c", 0, CUT + X + 14))) + mask("C2", line(brush("c", CUT + X - 8, PENS.c.length - 2))) : "") +
      // khe hở trên thân T đi cùng đầu bút của C
      mask("Gap", '<path d="M-10-10H230V295H-10Z" fill="#fff"/><g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">' +
        cross.map(function (q) { return pen("c", q[0], q[q.length - 1], GAP, 0, .12); }).join("") + "</g>") +
      '<g fill="' + fill + '"><path d="' + BAR + '"' + use("Bar") + '/><g mask="url(#' + id + 'Gap)"><path d="' + STEM + '"' + use("Stem") + '/></g><path d="' + outline(MC, 0, CUT + 2, 0) + '"' + use("C1") + '/><path d="' + outline(MC, CUT, last, 0) + '"' + use("C2") + "/></g></svg>";
  }
  var mh = tall ? Math.min(.2 * H, .5 * W) : .36 * H, mw = mh * 220 / 285, mid = tall ? .285 * H : .37 * H;
  var mono = box(el("in-mono", scene), W / 2 - mw / 2, mid - mh / 2, mw, mh);
  mono.innerHTML = monogram("in", "#8f3a55", mw, mh, true);
  // T: thanh ngang rồi thân; C: một mạch từ đầu tới cuối nét
  var PEN = { bar: [GONE, 4.7, "cubic-bezier(.4,0,.6,1)"], stem: [4.52, 4.92, "cubic-bezier(.3,0,.5,1)"], c: [4.8, 5.66, "cubic-bezier(.4,.1,.5,.95)"] };
  Array.prototype.forEach.call(mono.querySelectorAll("[data-pen]"), function (p) {
    var t = PEN[p.dataset.pen];
    track(p, "strokeDashoffset", [[t[0], +p.dataset.len, t[2]], [t[1], 0]]);
  });
  shine(mono, 0, mw, mh, function (n) { n.innerHTML = monogram("inShine", "#f6b9c8", mw, mh, false); }, 5.6, 6.1);
  track(mono, "transform", [[5.95, "scale(1)", "ease-in"], [6.3, "scale(1.05)"]]);
  track(mono, "opacity", [[GONE - .02, 0], [GONE, 1], [5.95, 1], [6.3, 0]]);

  var fs = tall ? Math.min(.135 * W, .07 * H) : Math.min(.062 * W, .135 * H);
  var names = el("in-names", scene);
  names.style.fontSize = px(fs);
  names.style.top = px(mid + (tall ? .02 * H : 0));
  function words(parent) {
    var rows = tall ? ["Hong Thang", "&", "Phuong Chi"] : ["Hong Thang & Phuong Chi"];
    rows.forEach(function (r) { el("in-row", parent).textContent = r; });
    el("in-date", parent).textContent = "14.03.2027";
  }
  words(names);
  Array.prototype.slice.call(names.children).forEach(function (r, i, all) {
    var t = i === all.length - 1 ? 6.4 : 6.2 + i * .1;
    track(r, "transform", [[t, move(0, 14), OUT], [t + .5, move(0, 0)]]);
    track(r, "opacity", [[t, 0], [t + .4, 1]]);
  });
  var nw = Math.min(W, fs * (tall ? 5.5 : 11));
  shine(names, (W - nw) / 2, nw, names.offsetHeight, words, 7.1, 7.8);
  track(names, "opacity", [[8.35, 1, "ease-in"], [8.75, 0]]);

  // Bìa phong bì hiện vào khi cảnh lui
  track(skip, "opacity", [[8.3, 1], [8.75, 0]]);
  // Nút nằm bên trái hoa lan, dưới viền ren
  skip.style.right = px(ow * .74 + 20);
  skip.style.top = px(Math.max(20, .035 * H) + 14);
  track(stage, "show", [[8.75, 0, "ease-out"], [9.55, 1]]);

  /* Cây lá quanh phong bì trượt vào từ góc gần nhất, cùng lúc phong bì hiện ra.
     Lớp .garden chỉ hiện (và chỉ tải ảnh) từ khi có class intro-garden, để không giành mạng với ảnh của cảnh */
  html.classList.add("intro-garden");
  var c0 = cover.getBoundingClientRect();
  var slides = Array.prototype.map.call(garden.querySelectorAll(".g"), function (n, i) {
    var r = n.getBoundingClientRect(), base = getComputedStyle(n).transform;
    var left = r.left + r.width / 2 - c0.left < W / 2, y = (r.top + r.height / 2 - c0.top) / H;
    return { node: n, base: base === "none" ? "" : " " + base, i: i,
      x: left ? c0.left - r.right : c0.left + W - r.left, y: (y - .5) * r.height * .8 };
  });
  html.classList.remove("intro-garden");
  function slid(s, k) { return move(s.x * k, s.y * k, s.base); }
  slides.forEach(function (s) {
    var t = 8.35 + s.i % 4 * .06;
    track(s.node, "transform", [[t, slid(s, 1), OUT], [t + 1.15, slid(s, 0)]]);
  });
  track(garden, "show", [[8.35, 0], [8.45, 1]]);
  Array.prototype.forEach.call(garden.querySelectorAll(".bl"), function (n) { track(n, "opacity", [[9.2, 0], [9.7, 1]]); });

  /* ---------------- Vòng đời ---------------- */
  function clean() { // trả bìa về đúng như khi không có cảnh
    if (state === "done") return;
    state = "done";
    timers.forEach(clearTimeout);
    window.removeEventListener("resize", onResize);
    document.removeEventListener("wd:screen", onScreen);
    document.removeEventListener("visibilitychange", play);
    document.removeEventListener("keydown", onKey, true);
    var focus = root.contains(document.activeElement);
    html.classList.remove("intro", "intro-on", "intro-garden");
    anims.forEach(function (a) { a.onfinish = null; a.cancel(); });
    anims = [];
    root.remove();
    strip();
    if (focus && !cover.hidden) openBtn.focus({ preventScroll: true });
  }
  // Cảnh tự hết: cú chạm hoặc phím bấm từ trước đó, hoặc ngay sau đó, không được mở luôn phong bì
  function finish() {
    var end = Date.now() + GUARD, held = pressed;
    var types = ["pointerdown", "click", "keydown", "keyup"];
    function guard(e) {
      var late = Date.now() > end;
      if (e.type === "pointerdown") { held = !late; return; }
      if (e.type !== "click" && e.key !== "Enter" && e.key !== " ") return;
      if (late && !held && !e.repeat) { off(); return; }
      e.preventDefault();
      e.stopPropagation();
      if (late && e.type !== "keydown") off();
    }
    function off() { types.forEach(function (t) { window.removeEventListener(t, guard, true); }); }
    types.forEach(function (t) { window.addEventListener(t, guard, true); });
    clean();
  }
  var pressed = false; // ngón tay đang đặt trên lớp phủ
  root.addEventListener("pointerdown", function () { pressed = true; });
  ["pointercancel", "click"].forEach(function (t) { root.addEventListener(t, function () { pressed = false; }); });
  function leave() { // bỏ qua: tan nhanh về bìa. Lớp phủ còn nhận chạm tới hết nên chạm đúp không mở phong bì
    if (state === "leaving" || state === "done") return;
    state = "leaving";
    var cs = getComputedStyle(art), from = { transform: cs.transform, opacity: cs.opacity };
    var ss = getComputedStyle(stage), shown = ss.visibility === "hidden" ? 0 : ss.opacity;
    html.classList.add("intro-garden");
    var gs = getComputedStyle(garden), green = gs.visibility === "hidden" ? 0 : +gs.opacity;
    var at = slides.map(function (s) { return green ? getComputedStyle(s.node).transform : slid(s, .4); });
    var layers = [[hill, "none", 1], [isle, "none", 1], [back, "none", BACK]].map(function (l) {
      var s = getComputedStyle(l[0]);
      return [l[0], { transform: s.transform, opacity: s.opacity }, { transform: l[1], opacity: l[2] }];
    });
    var extra = Array.prototype.slice.call(art.querySelectorAll(".in-x:not(.in-erase)"));
    var dims = extra.map(function (n) { return getComputedStyle(n).opacity; });
    anims.forEach(function (a) {
      var n = a.effect.target;
      a.onfinish = null;
      if (root.contains(n) || (n.closest && n.closest(".in-x"))) a.pause(); else a.cancel();
    });
    var opt = { duration: 500, easing: "ease-in-out", fill: "both" };
    var on = html.classList.contains("intro-on");
    if (!on) from.opacity = 0; // nền cổng chưa tải xong: tranh bìa hiện dần từ nền kem
    var dim = getComputedStyle(scene).opacity;
    html.classList.add("intro-on");
    anims.push(art.animate([from, { transform: "none", opacity: ART }], opt),
      scene.animate([{ opacity: dim }, { opacity: 0 }], opt),
      skip.animate([{ opacity: getComputedStyle(skip).opacity }, { opacity: 0 }], { duration: 200, fill: "both" }),
      stage.animate([{ opacity: shown, visibility: "visible" }, { opacity: 1, visibility: "visible" }], { duration: 450, delay: 200, easing: "ease-out", fill: "both" }));
    anims.push(garden.animate([{ opacity: green, visibility: "visible" }, { opacity: 1, visibility: "visible" }], opt));
    layers.forEach(function (l) { anims.push(l[0].animate([l[1], l[2]], opt)); });
    extra.forEach(function (n, i) { anims.push(n.animate([{ opacity: dims[i] }, { opacity: 0 }], { duration: 300, fill: "both" })); });
    slides.forEach(function (s, i) { anims.push(s.node.animate([{ transform: at[i] }, { transform: slid(s, 0) }], { duration: 680, easing: OUT, fill: "both" })); });
    leaveAt = Date.now() + 700;
    timers.push(setTimeout(clean, 700));
  }
  var leaveAt = 0;
  function tap() { // chạm liên tiếp: giữ lớp phủ thêm một chút để cú chạm sau không rơi vào phong bì
    if (state !== "leaving") { leave(); return; }
    if (leaveAt - Date.now() > 400) return;
    leaveAt = Date.now() + 400;
    timers.forEach(clearTimeout);
    timers = [setTimeout(clean, 400)];
  }
  function play() {
    if (state !== "ready" || document.hidden) return; // thẻ đang ẩn: chờ khách quay lại
    state = "play";
    var now = document.timeline.currentTime;
    anims.forEach(function (a) { a.play(); a.startTime = now; });
    anims[0].onfinish = finish;
  }

  // Phím bỏ qua. Nuốt cả phần giữ phím và nhả phím để không bấm luôn vào phong bì
  function onKey(e) {
    if (e.key !== "Enter" && e.key !== " " && e.key !== "Escape") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    e.stopPropagation();
    if (state === "leaving") return;
    function hold(ev) {
      if (ev.type === "keydown" && !ev.repeat) { release(); return; }
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.type === "keyup") release();
    }
    function release() { ["keydown", "keyup"].forEach(function (t) { window.removeEventListener(t, hold, true); }); }
    ["keydown", "keyup"].forEach(function (t) { window.addEventListener(t, hold, true); });
    leave();
  }
  function onScreen(e) { if (e.detail.name) clean(); } // Forward, đổi hash giữa chừng
  function onResize() { if (cover.clientWidth !== W || tall !== window.matchMedia("(max-aspect-ratio: 1/1)").matches) leave(); }

  root.addEventListener("click", tap);
  document.addEventListener("keydown", onKey, true);
  document.addEventListener("wd:screen", onScreen);
  document.addEventListener("visibilitychange", play);
  window.addEventListener("resize", onResize);

  /* ---------------- Chờ ảnh ---------------- */
  timers.push(setTimeout(function () { if (state === "wait") leave(); }, Math.max(0, WAIT - (Date.now() - window.introStart))));
  function load(img, src) {
    return new Promise(function (ok, no) { img.onload = ok; img.onerror = no; img.src = src; });
  }
  var bg = /url\("?([^")]+)"?\)/.exec(getComputedStyle(back).backgroundImage);
  var gate = load(new Image(), "assets/img/bg-floral.webp").then(function () { if (state === "wait") html.classList.add("intro-on"); });
  Promise.all([gate, load(new Image(), bg ? bg[1] : "assets/img/cover.webp"), load(new Image(), "assets/img/hill.webp"), load(new Image(), "assets/img/isle.webp")].concat(pics.map(function (i) { return load(i, i.dataset.src); }))).then(function () {
    if (state !== "wait") return;
    state = "ready";
    html.classList.add("intro-garden");
    // ảnh đang nằm ngoài mép: tải luôn, không chờ tới lúc trượt vào
    Array.prototype.forEach.call(garden.querySelectorAll("img"), function (i) { i.loading = "eager"; });
    play();
  }).catch(leave);
  }
})();
