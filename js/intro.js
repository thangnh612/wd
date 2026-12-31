/* Cảnh mở đầu trước bìa phong bì: cổng hoa tự mở, tranh Tây Ninh hiện ra, chữ TC rồi tên hai bạn.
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
  var PRE = 0.9, END = 9.7; // giây: đứng chờ trước khi rèm mở, và từ lúc rèm mở tới lúc bấm được phong bì
  var PULL = 2.3;           // giây: thời gian rèm mở
  var WRITE = 4.3;          // giây: bắt đầu vẽ chữ TC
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
  // frames: [[giây, giá trị, easing tới khung sau]...], giây 0 là lúc rèm bắt đầu mở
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
  var ART = +getComputedStyle(art).opacity; // độ nhạt của tranh ở bìa, lấy từ style.css
  var zoom = [[0, "scale(1)", INOUT], [4.4, "scale(1.06)"], [8.3, "scale(1.06)", INOUT], [9.5, "scale(1)"]];
  var pale = [[3.3, 1, "ease-in-out"], [4.2, .44], [8.4, .44, "ease-in-out"], [9.4, ART]];
  [art, world].forEach(function (n) { track(n, "transform", zoom); });
  track(art, "opacity", pale);
  /* Giới thiệu núi và bùng binh: hai lớp đậm (hill.webp, isle.webp) đè lên đúng chỗ trong tranh. Núi dâng lên từ sau
     dãy nhà, rồi bùng binh nhô ra; REST: về đúng cỡ. Từ lúc đó cả nhóm tan một lần, trả lại tranh gốc trước khi vẽ TC */
  var REST = 3.6;
  var front = el("in-x in-top", art), map = el("in-map", front);
  track(el("in-mist", map), "opacity", [[.7, 0, "ease-in-out"], [2.3, .34]]); // làm nhạt phần còn lại của tranh
  var sky = el("in-sky", map);
  el("in-erase", sky);
  var sun = el("in-sun", sky), hill = el("in-hill", sky);
  pic("hill", hill, "in-lay");
  var RISE = [[.7, "translateY(1.25em) scale(1)", "cubic-bezier(.3,.1,.25,1)"], [2.3, "translateY(0em) scale(1.07)", "linear"], [3, "translateY(0em) scale(1.09)", "ease-in-out"], [REST, "translateY(0em) scale(1)"]];
  track(hill, "transform", RISE);
  var lane = tall ? el("in-lane far", map) : null; // điện thoại dọc: xe đi ở làn xa, sau bùng binh
  track(el(tall ? "in-glow far" : "in-glow", map), "opacity", [[1.4, 0, "ease-in-out"], [2.7, 1], [3, 1, "ease-in-out"], [REST, 0]]);
  var isle = el("in-isle", map);
  pic("isle", isle, "in-lay");
  track(isle, "opacity", [[.9, 0, "ease-in-out"], [1.5, 1]]);
  track(isle, "transform", [[1.4, "scale(1)", "cubic-bezier(.35,.05,.25,1)"], [2.7, "scale(1.175)", "linear"], [3, "scale(1.185)", "ease-in-out"], [REST, "scale(1)"]]);
  track(front, "opacity", [[REST, 1, "ease-in-out"], [4.25, 0]]);
  track(world, "opacity", [[3.3, 1, "ease-in-out"], [4.2, .5], [8.4, .5], [8.9, 0]]);

  var PINK = 'fill="none" stroke="#d4708f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  function prop(x, y, html) { var j = joint(x, y, world); draw(j, html); return j; }

  // 1. Trời: vầng sáng sau đỉnh núi, mây, chim
  track(sun, "opacity", [[.5, 0, "ease-out"], [2.2, 1]]);
  track(el("in-sun rest", world), "opacity", [[REST, 0, "ease-in-out"], [4.25, 1]]); // thay chỗ khi nhóm trên tan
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
  var lift = el("in-hill", el("in-sky", world)); // dây cáp và cabin dâng lên cùng núi, ở lại sau khi lớp núi tan
  track(lift, "transform", RISE);
  function onHill(html) { var j = joint(0, 0, lift); draw(j, html); return j; }
  var rope = onHill( '<path d="M981 374Q1068 342 1140 297Q1212 286 1281 268M1140 334V295M1133 297H1147M1281 284V266" ' + PINK.replace('"2"', '"1.8"') + "/>");
  track(rope, "opacity", [[1, 0], [1.6, 1]]);
  function cabin(t0, t1) {
    var c = onHill( '<g stroke="#b5476c" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M0 0V9" fill="none"/><path d="M-13 9H13L16 17V31C16 35 13 36 11 36H-11C-13 36-16 35-16 31V17Z" fill="#fff"/><path d="M-11 15H-2V24H-13V18ZM2 15H11L13 18V24H2Z" fill="#f7cdd8" stroke-width="1.4"/></g><path d="M0 33C-4 30-4 27-2 27C-1 27 0 28 0 28.500C0 28 1 27 2 27C4 27 4 30 0 33Z" fill="#c2496f"/>');
    var f = [], n = 12;
    for (var i = 0; i <= n; i++) {
      var q = ropeAt(t0 + (t1 - t0) * i / n);
      f.push([1.1 + 7.4 * i / n, "translate(" + q[0] / 100 + "em," + q[1] / 100 + "em)"]);
    }
    track(c, "transform", f);
    track(c, "opacity", [[1.1, 0], [1.6, 1]]);
  }
  cabin(.12, .86);
  if (!tall) cabin(.95, .3);

  // 3. Phố: xe hoa, chạy theo chiều vòng xoay và khuất sau lùm cây hai bên (lane cắt theo mép tán cây)
  lane = lane || el("in-lane", world);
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
     độ cao nên khi khép luôn đè lên nhau. */
  // S: đơn vị cỡ chung của rèm, hoa ly, cánh hoa và bướm
  var S = (tall ? Math.min(.225 * H, .52 * W) : Math.max(.29 * H, 122)) / 2.06, ground = H - Math.max(8, .022 * H);
  var gripY = [ground - .74 * S, ground - .92 * S]; // độ cao điểm kéo của cánh trái, cánh phải: rèm nghiêng quanh điểm này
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
  var n1 = gripY[1] - .14 * S; // phần rèm phía trên điểm kéo: chia múi và đặt hoạ tiết theo đoạn này
  var up = Math.max(3, Math.round(n1 / (tall ? 105 : H / 6.5)));
  if (up % 2 === 0) up++;
  var edgeD = "M" + (EDGE + 2) + " -4" + scallops(-4, H + 6, up + 2, 1, EDGE + 2);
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
  var CX = tall ? .69 * S : Math.max(.72 * S, .066 * W); // tâm cụm hoa ly ở mỗi góc dưới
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

  // Hoa ly hai góc dưới: lớp sau nở trước, lớp trước (near) nở tiếp ngay sau
  function lily(x, y, size, rot, t, near) {
    var i = pic("lily", scene), s = size * S;
    box(i, x - s / 2, y - s * .44, s);
    var down = H - y + s;
    track(i, "transform", [[t, move(0, down, " rotate(" + (rot - 30) + "deg) scale(.6)"), "cubic-bezier(.2,.9,.35,1.08)"], [t + 1.1, move(0, 0, " rotate(" + rot + "deg)"), "ease-in-out"],
      [6, move(0, 0, " rotate(" + (rot + (near ? 4 : -3)) + "deg)"), "ease-in-out"], [8.3 + (near ? .1 : 0), move(0, 0, " rotate(" + rot + "deg)"), "ease-in"], [9.2, move(0, down, " rotate(" + (rot - 20) + "deg) scale(.8)")]]);
  }
  function lilies(list, near) {
    list.forEach(function (l, i) {
      lily(l[0] * S + CX, H - l[1] * S, l[2], l[3], (near ? 2.55 : 2.4) + i * .1, near);
      lily(W - l[0] * S - CX, H - l[1] * S, l[2], -l[3] + 14, (near ? 2.6 : 2.48) + i * .1, near);
    });
  }
  lilies([[-.62, 1.3, .95, -34], [.72, .78, 1, 24]].concat(tall ? [] : [[1.4, .42, .85, -10]]), false);

  /* ---------------- Mở rèm ---------------- */
  function smooth(x) { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); }
  var travel = W / 2 - Math.min(CX, .46 * S) - .37 * S; // mỗi cánh đi từ giữa màn hình ra gần mép
  var STEPS = 92;
  function pullAt(t) { // t: 0 → 1. d: rèm đã đi được bao xa (px)
    var p = t < .5 ? 2.6 * Math.pow(t, 2.38) : 1 - 2.6 * Math.pow(1 - t, 2.38);
    return { d: travel * (smooth(t) * .55 + p * .45), speed: Math.sin(Math.PI * t) };
  }
  panels.forEach(function (panel, side) {
    var P = [], dir = side ? 1 : -1, off = W / 2 + A + 40 + M * .3;
    for (var i = 0; i <= STEPS; i++) {
      var s = pullAt(i / STEPS), sway = 3.2 * s.speed * (1 - .55 * i / STEPS); // phần rèm phía trên trễ hơn điểm kéo
      P.push([PULL * i / STEPS, "translateX(" + px(dir * s.d) + ") skewX(" + (dir * sway).toFixed(3) + "deg)"]);
    }
    // Trượt nốt ra ngoài màn hình
    P[STEPS][2] = "cubic-bezier(.5,0,.7,1)";
    P.push([PULL + .55, "translateX(" + px(dir * off) + ") skewX(0deg)"]);
    track(panel, "transform", P);
    track(panel, "visibility", [[0, "visible"], [PULL + .6, "visible"], [PULL + .62, "hidden"]]);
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
  var PEN = { bar: [WRITE, 4.7, "cubic-bezier(.4,0,.6,1)"], stem: [4.52, 4.92, "cubic-bezier(.3,0,.5,1)"], c: [4.8, 5.66, "cubic-bezier(.4,.1,.5,.95)"] };
  Array.prototype.forEach.call(mono.querySelectorAll("[data-pen]"), function (p) {
    var t = PEN[p.dataset.pen];
    track(p, "strokeDashoffset", [[t[0], +p.dataset.len, t[2]], [t[1], 0]]);
  });
  shine(mono, 0, mw, mh, function (n) { n.innerHTML = monogram("inShine", "#f6b9c8", mw, mh, false); }, 5.6, 6.1);
  track(mono, "transform", [[5.95, "scale(1)", "ease-in"], [6.3, "scale(1.05)"]]);
  track(mono, "opacity", [[WRITE - .02, 0], [WRITE, 1], [5.95, 1], [6.3, 0]]);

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
    var t = 8.35 + ([0, 1, 2, 0, 1, 2, 3, 0][s.i] || 0) * .06; // độ trễ theo thứ tự cành trong .garden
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
    var early = state === "wait";
    state = "leaving";
    var cs = getComputedStyle(art), from = { transform: cs.transform, opacity: cs.opacity };
    var ss = getComputedStyle(stage), shown = ss.visibility === "hidden" ? 0 : ss.opacity;
    html.classList.add("intro-garden");
    var gs = getComputedStyle(garden), green = gs.visibility === "hidden" ? 0 : +gs.opacity;
    var at = slides.map(function (s) { return green ? getComputedStyle(s.node).transform : slid(s, .4); });
    if (early) front.remove(); // cảnh chưa chạy: bìa chỉ cần tranh gốc
    var shape = [hill, isle].map(function (n) { return getComputedStyle(n).transform; }), deep = getComputedStyle(front).opacity;
    anims.forEach(function (a) {
      var n = a.effect.target;
      a.onfinish = null;
      if (root.contains(n) || front.contains(n)) a.pause(); else a.cancel();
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
    // bỏ qua giữa đoạn giới thiệu: núi, bùng binh về đúng cỡ trong lúc tan vào tranh gốc
    [hill, isle].forEach(function (n, i) { anims.push(n.animate([{ transform: shape[i] }, { transform: "none" }], { duration: 300, easing: "ease-out", fill: "both" })); });
    anims.push(front.animate([{ opacity: deep }, { opacity: 0 }], opt));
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
  var bg = /url\("?([^")]+)"?\)/.exec(getComputedStyle(art).backgroundImage);
  var gate = load(new Image(), "assets/img/bg-floral.webp").then(function () { if (state === "wait") html.classList.add("intro-on"); });
  Promise.all([gate, load(new Image(), bg ? bg[1] : "assets/img/cover.webp")].concat(pics.map(function (i) { return load(i, i.dataset.src); }))).then(function () {
    if (state !== "wait") return;
    state = "ready";
    html.classList.add("intro-garden");
    // ảnh đang nằm ngoài mép: tải luôn, không chờ tới lúc trượt vào
    Array.prototype.forEach.call(garden.querySelectorAll("img"), function (i) { i.loading = "eager"; });
    play();
  }).catch(leave);
  }
})();
