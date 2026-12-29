/* Hiệu ứng mở đầu của 4 màn bên trong: chạy một lần khi khách mở màn lần đầu trong một lượt xem.
   js/main.js gọi playEntrance(màn, tên, done) sau khi đã hiện màn và đặt vị trí cuộn.
   Trạng thái ẩn chỉ nằm trong animation (fill: backwards), không nằm trong CSS: animation xong, bị huỷ
   hay không chạy được thì phần tử tự về đúng hình tĩnh. Tắt hẳn: showEntrance: false trong js/config.js. */
(function () {
  "use strict";

  var IMG_WAIT = 1200; // ms: chờ ảnh của phần có hiệu ứng, quá thì chạy luôn
  var LIMIT = 5500;    // ms: quá mốc này thì về thẳng trạng thái cuối

  var SOFT = "ease-in-out";
  var FADE = [{ opacity: 0 }, { opacity: 1 }];
  var LABEL = [{ opacity: 0, transform: "scale(.96)" }, { opacity: 1, transform: "none" }];
  // Tấm thiệp có sẵn translateX(-50%) để nằm giữa
  var UNFOLD = [
    { opacity: 0, transform: "translateX(-50%) scaleX(.02)" },
    { opacity: 1, offset: .12 },
    { opacity: 1, transform: "translateX(-50%) scaleX(1)" },
  ];
  var FADED = "sepia(.7) contrast(.3) brightness(1.75)";
  var DEVELOP = [
    { opacity: 0, filter: FADED },
    { opacity: 1, filter: FADED, offset: .18 },
    { opacity: 1, filter: "sepia(0) contrast(1) brightness(1)" },
  ];
  // d: 1 hoặc -1, chiều xoay
  function grow(d) {
    return [
      { opacity: 0, transform: "scale(.35) rotate(" + 14 * d + "deg)", easing: "cubic-bezier(.25,.7,.35,1)" },
      { opacity: 1, offset: .15 },
      { transform: "scale(1.03) rotate(" + -2.5 * d + "deg)", offset: .6, easing: SOFT },
      { transform: "scale(1) rotate(" + d + "deg)", offset: .82, easing: SOFT },
      { opacity: 1, transform: "scale(1) rotate(0deg)" },
    ];
  }
  function drop(d) {
    function at(y, r, offset, easing) {
      return { transform: "translateY(" + y + "%) rotate(" + r * d + "deg)", offset: offset, easing: easing };
    }
    return [at(-125, 0, 0, "cubic-bezier(.3,.6,.35,1)"), at(2, 4, .34, SOFT), at(0, -3, .52, SOFT), at(0, 1.7, .7, SOFT), at(0, -.7, .86, SOFT), at(0, 0, 1, SOFT)];
  }
  function rise() {
    return [
      { opacity: 0, transform: "translateY(" + Math.round(window.innerHeight * .09) + "px)" },
      { opacity: 1, offset: .45 },
      { opacity: 1, transform: "translateY(0)" },
    ];
  }

  /* Mỗi dòng: phần tử, khung hình, bắt đầu (ms), kéo dài (ms), đường cong.
     wait: chờ ảnh tải xong. pseudo: animation của ::before / ::after. all: chạy cả khi nằm dưới khung nhìn */
  var PLAN = {
    "trang-chinh": function (add) {
      add(".name-frame > img", FADE, 0, 450, "ease-out", { wait: true });
      add(".nf-text", FADE, 0, 450, "ease-out");
      add(".d-fan", function (i) { return grow(i ? -1 : 1); }, 150, 1300, "linear", { wait: true });
      add(".letter", rise(), 200, 850, "cubic-bezier(.2,.7,.3,1)");
    },
    "buoi-tiec": function (add) {
      add(".save", UNFOLD, 100, 800, "cubic-bezier(.3,.7,.25,1)", { pseudo: "::before" });
      add(".save", UNFOLD, 100, 800, "cubic-bezier(.3,.7,.25,1)", { pseudo: "::after" });
      add(".save .rv", FADE, 450, 450, "ease-out", { all: true });
    },
    "chuyen-tinh": function (add) {
      // Nhánh thứ i trong mỗi bên: từ mép ngoài vào giữa
      add(".d-hang i", function (i) { return drop(i % 2 ? -1 : 1); }, function (i) { return 100 + i % 4 * 90; }, 2600, "linear", { wait: true });
    },
    album: function (add) {
      add("h1", LABEL, 0, 550, "cubic-bezier(.2,.8,.3,1)");
      add(".hero .shot", DEVELOP, 150, 1500, "ease-out", { wait: true });
    },
  };

  function each(list, fn) { Array.prototype.forEach.call(list, fn); }
  function onScreen(el) {
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.top < window.innerHeight && r.bottom >= 0;
  }
  // .rv đã có hiệu ứng riêng thì bỏ kiểu hiện dần khi cuộn, để không chạy chồng
  function settleRv(el) {
    el.style.transition = "none";
    el.classList.add("in");
  }
  // Gọi fn khi ảnh (thẻ <img> hoặc nền CSS) trong các phần tử đã tải xong, hoặc lỗi
  function whenLoaded(els, fn) {
    var left = 1, seen = {};
    function one() { if (!--left) fn(); }
    function watch(img) {
      left++;
      if (img.complete) { one(); return; }
      img.addEventListener("load", one, { once: true });
      img.addEventListener("error", one, { once: true });
    }
    els.forEach(function (el) {
      each(el.tagName === "IMG" ? [el] : el.querySelectorAll("img"), watch);
      each([el].concat(Array.prototype.slice.call(el.querySelectorAll("i"))), function (e) {
        var m = /url\("?([^")]+)"?\)/.exec(getComputedStyle(e).backgroundImage);
        if (!m || seen[m[1]]) return;
        seen[m[1]] = true;
        var img = new Image();
        img.src = m[1];
        watch(img);
      });
    });
    one();
  }

  var stopCurrent = null;

  // Trả về trạng thái cuối ngay. quiet: không báo done (khách đã sang màn khác)
  window.stopEntrance = function () { if (stopCurrent) stopCurrent(true); };
  window.showSettled = function (screen) { each(screen.querySelectorAll(".rv"), settleRv); };

  window.playEntrance = function (screen, name, done) {
    window.stopEntrance();
    var anims = [], waiting = [], waitEls = [], timers = [], left = 0, ended = false;

    function finish(quiet) {
      if (ended) return;
      ended = true;
      stopCurrent = null;
      timers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", onHide);
      anims.forEach(function (a) { try { a.cancel(); } catch (_) {} });
      if (quiet !== true) done();
    }
    function onHide() { if (document.hidden) finish(); }
    function start() {
      waiting.splice(0).forEach(function (a) { a.play(); });
    }
    function add(what, frames, delay, ms, easing, opt) {
      opt = opt || {};
      each(typeof what === "string" ? screen.querySelectorAll(what) : what, function (el, i) {
        if (!opt.all && !onScreen(el)) return;
        if (el.classList.contains("rv") && !opt.pseudo) settleRv(el);
        var o = { delay: typeof delay === "function" ? delay(i) : delay, duration: ms, fill: "backwards" };
        if (opt.pseudo) o.pseudoElement = opt.pseudo;
        // Đường cong áp cho từng đoạn giữa hai khung hình, giống animation-timing-function của CSS
        var a = el.animate((typeof frames === "function" ? frames(i) : frames).map(function (f) { return Object.assign({ easing: easing }, f); }), o);
        anims.push(a);
        left++;
        a.onfinish = function () { if (!--left) finish(); };
        if (opt.wait) { a.pause(); waiting.push(a); waitEls.push(el); }
      });
    }

    stopCurrent = finish;
    if (document.hidden) { finish(); return; }
    document.addEventListener("visibilitychange", onHide);
    timers.push(setTimeout(finish, LIMIT));
    try {
      // Khung tên chứa hai cành lá nên không làm mờ cả khung, chỉ làm mờ hình và chữ bên trong
      each(screen.querySelectorAll(".name-frame"), settleRv);
      PLAN[name](add);
      // Phần còn lại trong khung nhìn: hiện dần
      add(Array.prototype.filter.call(screen.querySelectorAll(".rv:not(.in)"), onScreen), FADE, 0, 450, "ease-out");
      add(document.querySelectorAll(".cl-cv, .home-link"), FADE, 0, 450, "ease-out");
      if (!left) { finish(); return; }
      if (waiting.length) {
        timers.push(setTimeout(start, IMG_WAIT));
        whenLoaded(waitEls, start);
      }
    } catch (e) {
      console.warn("Bỏ qua hiệu ứng mở đầu:", e);
      finish();
    }
  };
})();
