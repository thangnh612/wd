(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  // Báo cho js/dolls.js biết trang vừa làm gì
  function fire(name, detail) { document.dispatchEvent(new CustomEvent("wd:" + name, { detail: detail })); }

  /* ---------------- Tên khách (?to=...) ---------------- */
  var guest = (cfg.showGuestName !== false && window.getGuestName) ? window.getGuestName(location.search) : "";
  if (guest) {
    var coverGuest = document.getElementById("coverGuest");
    var inviteGuest = document.getElementById("inviteGuest");
    coverGuest.querySelector(".cg-name").textContent = guest;
    coverGuest.classList.toggle("is-long", guest.length > 28);
    inviteGuest.textContent = guest;
    coverGuest.hidden = false;
    document.getElementById("cover").classList.add("has-guest"); // cây lá nhường chỗ cho tên
    document.getElementById("cover").classList.toggle("has-long", guest.length > 14);
  }

  var cover = document.getElementById("cover");
  var content = document.getElementById("content");
  var openBtn = document.getElementById("openBtn");
  var opened = false; // true sau khi khách vào nội dung lần đầu

  /* ---------------- Nhạc nền ---------------- */
  var audio = document.getElementById("bgMusic");
  var musicBtn = document.getElementById("musicBtn");
  var musicVol = typeof cfg.musicVolume === "number" ? cfg.musicVolume : 0.6;
  var userPaused = false;
  var fadeTimer = null;

  function setPlayingUI(on) {
    musicBtn.classList.toggle("playing", on);
    musicBtn.setAttribute("aria-pressed", on ? "true" : "false");
    musicBtn.setAttribute("aria-label", on ? "Tắt nhạc" : "Bật nhạc");
  }

  function fadeTo(target, ms, done) {
    clearInterval(fadeTimer);
    var start = audio.volume, steps = Math.max(1, Math.round(ms / 50)), i = 0;
    fadeTimer = setInterval(function () {
      i++;
      audio.volume = Math.min(1, Math.max(0, start + (target - start) * (i / steps)));
      if (i >= steps) { clearInterval(fadeTimer); if (done) done(); }
    }, 50);
  }

  function playMusic() {
    if (!cfg.musicSrc) return;
    if (!audio.src) audio.src = cfg.musicSrc;
    audio.volume = 0;
    // play() phải được gọi ngay trong sự kiện bấm để trình duyệt cho phép phát
    var p = audio.play();
    if (p && p.then) {
      p.then(function () { setPlayingUI(true); fadeTo(musicVol, 1500); })
       .catch(function () { setPlayingUI(false); });
    }
  }

  function pauseMusic() {
    fadeTo(0, 400, function () { audio.pause(); });
    setPlayingUI(false);
  }

  audio.addEventListener("error", function () {
    console.warn("Không tải được nhạc nền:", cfg.musicSrc);
    musicBtn.hidden = true;
  });

  musicBtn.addEventListener("click", function () {
    if (audio.paused || musicBtn.getAttribute("aria-pressed") === "false") {
      userPaused = false;
      playMusic();
    } else {
      userPaused = true;
      pauseMusic();
    }
  });

  // Tạm dừng khi khách chuyển tab / khoá màn hình, phát lại khi quay về
  document.addEventListener("visibilitychange", function () {
    if (!opened || userPaused || !audio.src) return;
    if (document.hidden) audio.pause();
    else audio.play().then(function () { setPlayingUI(true); }).catch(function () {});
  });

  // Thẻ bị ẩn: cây lá ở bìa đứng yên
  document.addEventListener("visibilitychange", function () { cover.classList.toggle("still", document.hidden); });

  function showMusicBtn(delay) {
    if (!cfg.musicSrc || !musicBtn.hidden) return;
    musicBtn.hidden = false;
    setTimeout(function () { musicBtn.classList.add("show"); }, reduceMotion ? 0 : delay);
  }

  /* Điện thoại: khách cuộn xuống đọc thì nút nhạc mờ đi để không che chữ (.tuck, chỉ có tác dụng từ 700px
     trở xuống, xem css/style.css). turnY: chỗ đổi chiều cuộn gần nhất */
  var turnY = 0, tucked = false;
  function tuckMusic(on) {
    tucked = on;
    turnY = window.scrollY;
    if (on) musicBtn.classList.add("quick"); // từ đây ẩn hiện trong .25s, lần hiện đầu tiên vẫn .6s
    musicBtn.classList.toggle("tuck", on);
  }
  window.addEventListener("scroll", function () {
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var y = Math.max(0, Math.min(window.scrollY, max)); // iOS kéo quá mép
    var atEnd = y >= max - 4;
    if (tucked) {
      if (atEnd || turnY - y >= 8 || (y < turnY && y <= 80)) tuckMusic(false);
      else turnY = Math.max(turnY, y);
    } else if (!atEnd && y - turnY > 24) tuckMusic(true);
    else turnY = Math.min(turnY, y);
  }, { passive: true });

  /* ---------------- Chuyển màn bằng hash ----------------
     Không có hash → bìa. #noi-dung và hash lạ → Trang chính. */
  var HOME = "trang-chinh";
  var BASE_TITLE = document.title;
  var screens = {};
  document.querySelectorAll(".screen").forEach(function (el) { screens[el.dataset.screen] = el; });
  var links = document.querySelectorAll(".cl-cv a");
  // Thẻ lún xuống khi nhấn. Dùng class thay cho :active để màn cảm ứng nào cũng phản hồi ngay
  links.forEach(function (a) {
    a.addEventListener("pointerdown", function (e) { if (e.button === 0) a.classList.add("press"); });
    ["pointerup", "pointercancel", "pointerleave"].forEach(function (type) {
      a.addEventListener(type, function () { a.classList.remove("press"); });
    });
  });
  var current; // undefined: chưa vẽ; "": bìa; còn lại: tên màn
  var opening = false;
  var greet = false; // true: vừa mở phong bì, búp bê sẽ chào
  var openTimers = [];
  var seen = {}; // màn đã mở trong lượt xem này: không chạy lại hiệu ứng mở đầu
  var entering = ""; // màn vừa mở lần đầu, chờ startEntrance()
  var canEnter = cfg.showEntrance !== false && !reduceMotion && !!window.playEntrance && !!document.body.animate;

  // Gọi sau khi đặt vị trí cuộn, trong cùng lượt với render() nên màn chưa kịp hiện trước hiệu ứng
  function startEntrance() {
    var name = entering;
    entering = "";
    if (name) window.playEntrance(screens[name], name, function () { fire("entered", { name: name }); });
  }

  function wanted() {
    var h = location.hash.slice(1);
    if (!h) return "";
    return Object.prototype.hasOwnProperty.call(screens, h) ? h : HOME;
  }

  function render() {
    var name = wanted();
    if (lightbox.open) lightbox.close();
    if (name === current) return;
    openTimers.forEach(clearTimeout);
    opening = false;
    entering = "";
    if (window.stopEntrance) window.stopEntrance();
    var first = current === undefined;
    current = name;
    document.documentElement.classList.remove("deep");
    cover.classList.remove("opening", "leaving");
    cover.hidden = !!name;
    content.hidden = !name;
    document.title = BASE_TITLE;
    if (!name) { fire("screen", { name: "" }); return; }

    Object.keys(screens).forEach(function (k) { screens[k].hidden = k !== name; });
    content.classList.toggle("on-home", name === HOME);
    content.dataset.at = name; // css/style.css: nền chung của màn và cụm phong bì
    if (canEnter) {
      if (seen[name]) window.showSettled(screens[name]);
      else entering = name;
      seen[name] = true;
    }
    links.forEach(function (a) {
      if (a.getAttribute("href") === "#" + name) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    if (name !== HOME) document.title = screens[name].dataset.title + " — " + BASE_TITLE.split(" — ")[0];
    opened = true;
    showMusicBtn(first ? 0 : 1200);
    if (!first) screens[name].querySelector("h1").focus({ preventScroll: true });
    fire("screen", { name: name, greet: greet, entering: !!entering });
    greet = false;
  }

  // Nhớ vị trí cuộn của từng mục lịch sử để Back và tải lại về đúng chỗ
  var scrollTimer;
  function saveScroll() {
    clearTimeout(scrollTimer);
    history.replaceState({ y: Math.round(window.scrollY) }, "");
  }
  function restoreScroll() {
    clearTimeout(scrollTimer);
    window.scrollTo(0, (history.state && history.state.y) || 0);
    tuckMusic(false); // trang tự cuộn, không phải khách
  }
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  window.addEventListener("scroll", function () {
    clearTimeout(scrollTimer);
    scrollTimer = setTimeout(saveScroll, 200);
  }, { passive: true });
  window.addEventListener("pagehide", saveScroll);
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest('a[href^="#"]')) saveScroll();
  }, true);
  // popstate chạy cho cả bấm liên kết #..., Back và Forward
  window.addEventListener("popstate", function () { render(); restoreScroll(); startEntrance(); });

  openBtn.addEventListener("click", function () {
    if (opening) return;
    opening = true;
    if (cfg.musicSrc && !userPaused && !(audio.src && !audio.paused)) playMusic();
    cover.classList.add("opening");
    fire("opening");
    openTimers = [
      setTimeout(function () { cover.classList.add("leaving"); }, reduceMotion ? 0 : 500),
      setTimeout(function () {
        history.pushState(null, "", "#" + HOME);
        greet = true;
        render();
        window.scrollTo(0, 0);
        tuckMusic(false);
        startEntrance();
      }, reduceMotion ? 0 : 1250),
    ];
  });

  /* ---------------- Hiện dần khi cuộn ---------------- */
  (function () {
    var targets = document.querySelectorAll(".rv");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      targets.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    // Phần tử trong màn đang ẩn chưa giao với khung nhìn, nên chỉ hiện dần khi màn được mở
    var io = new IntersectionObserver(function (entries) {
      entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; })
        .forEach(function (e, i) {
          e.target.style.transitionDelay = Math.min(i * 90, 450) + "ms";
          e.target.classList.add("in");
          io.unobserve(e.target);
        });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0.08 });
    targets.forEach(function (el) { io.observe(el); });
  })();

  /* ---------------- Xem ảnh lớn ---------------- */
  var lightbox = document.getElementById("lightbox");
  var lbImg = lightbox.querySelector("img");
  var lbCount = lightbox.querySelector(".lb-c");
  var shots = [], shotIndex = 0;

  function showShot(i) {
    shotIndex = (i + shots.length) % shots.length;
    var btn = shots[shotIndex];
    lbImg.removeAttribute("src"); // không để ảnh cũ đứng lại trong lúc tải
    lbImg.src = btn.dataset.full;
    lbImg.alt = btn.querySelector("img").alt;
    lbCount.textContent = (shotIndex + 1) + " / " + shots.length;
  }
  // Mọi ảnh của màn đang mở. Trong một cụm .trio: xếp từ trái sang, rồi từ trên xuống,
  // vì ảnh lớn đứng đầu trong HTML nhưng ở chương 2 nằm bên phải trên máy tính
  function shotsIn(screen) {
    var list = [], group = 0, last;
    screen.querySelectorAll("[data-full]").forEach(function (el) {
      var r = el.getBoundingClientRect(), trio = el.closest(".trio");
      if (!trio || trio !== last) group++;
      last = trio;
      list.push({ el: el, group: group, x: r.left, y: r.top });
    });
    list.sort(function (a, b) {
      if (a.group !== b.group) return a.group - b.group;
      return Math.abs(a.x - b.x) > 30 ? a.x - b.x : a.y - b.y;
    });
    return list.map(function (s) { return s.el; });
  }
  document.querySelectorAll("[data-full]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      shots = shotsIn(btn.closest(".screen"));
      showShot(shots.indexOf(btn));
      lightbox.showModal();
      fire("lightbox", { open: true });
    });
  });
  lightbox.querySelector(".lb-x").addEventListener("click", function () { lightbox.close(); });
  lightbox.querySelector(".lb-p").addEventListener("click", function () { showShot(shotIndex - 1); });
  lightbox.querySelector(".lb-n").addEventListener("click", function () { showShot(shotIndex + 1); });
  lightbox.addEventListener("close", function () { fire("lightbox", { open: false }); });
  lightbox.addEventListener("click", function (e) { if (e.target === lightbox) lightbox.close(); });
  lightbox.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") showShot(shotIndex - 1);
    if (e.key === "ArrowRight") showShot(shotIndex + 1);
  });
  var touchX = null;
  lightbox.addEventListener("touchstart", function (e) { touchX = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
  lightbox.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50) showShot(shotIndex + (dx < 0 ? 1 : -1));
  });

  render();
  restoreScroll();
  startEntrance();

  /* ---------------- Ba nút trong thiệp mời ---------------- */
  var ev = cfg.event || {};
  var mapLink = document.getElementById("mapLink");
  if (ev.mapUrl) mapLink.href = ev.mapUrl;
  else mapLink.hidden = true;
  // iPhone, iPad, Mac: giữ link tới file .ics trong HTML, máy mở bằng ứng dụng Lịch. Máy khác: Google Calendar.
  // iPad thường tự nhận là Macintosh
  if (ev.start && !/iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent)) {
    var calLink = document.getElementById("calLink");
    calLink.href = window.weddingCalendar.googleUrl(ev);
    calLink.target = "_blank";
    calLink.rel = "noopener";
  }
  // Tự cuộn, không dùng link #... vì hash dùng để chuyển màn
  document.getElementById("rsvpBtn").addEventListener("click", function () {
    var card = document.querySelector(".card");
    card.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    card.querySelector("h2").focus({ preventScroll: true }); // bàn phím và trình đọc màn hình đi tiếp từ form
  });

  /* ---------------- Đếm ngược ---------------- */
  var target = new Date(cfg.weddingDate || "2027-03-14T11:00:00+07:00").getTime();
  var nums = {};
  document.querySelectorAll("#countdown .cd-num").forEach(function (el) { nums[el.dataset.k] = el; });

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function setNum(k, v) {
    var el = nums[k];
    if (!el || el.textContent === v) return;
    el.textContent = v;
    if (!reduceMotion) {
      el.classList.remove("tick");
      void el.offsetWidth; // khởi động lại animation
      el.classList.add("tick");
    }
  }
  function tick() {
    var diff = Math.max(0, target - Date.now());
    var s = Math.floor(diff / 1000);
    setNum("d", pad(Math.floor(s / 86400)));
    setNum("h", pad(Math.floor((s % 86400) / 3600)));
    setNum("m", pad(Math.floor((s % 3600) / 60)));
    setNum("s", pad(s % 60));
    if (diff === 0) clearInterval(timer);
  }
  var timer = setInterval(tick, 1000);
  tick();

  /* ---------------- Gửi form tới Google Sheet ---------------- */
  // Dùng chung cho hai form: khoá nút khi đang gửi, báo kết quả ở .msg
  function sayIn(form) {
    var msg = form.querySelector(".msg");
    return function (text, kind) {
      msg.textContent = text;
      msg.className = "msg" + (kind ? " " + kind : "");
      fire("say", { kind: kind || "" });
    };
  }
  function send(form, say, data, onOk) {
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(cfg.rsvpEndpoint || "")) {
      say("Form chưa được cấu hình đúng nơi nhận (rsvpEndpoint trong js/config.js).", "bad");
      return;
    }
    var btn = form.querySelector(".send");
    btn.disabled = true;
    say("Đang gửi…");
    // Apps Script không trả header CORS → gửi no-cors (phản hồi "opaque").
    fetch(cfg.rsvpEndpoint, { method: "POST", mode: "no-cors", body: new URLSearchParams(data) })
      .then(onOk, function () { say("Gửi không thành công, bạn thử lại giúp nhé.", "bad"); })
      .then(function () { btn.disabled = false; });
  }
  function clearErrOnInput(el) {
    el.addEventListener("input", function () { el.classList.remove("err"); });
  }

  /* ---------------- Form xác nhận tham dự ---------------- */
  var form = document.getElementById("rsvp");
  var say = sayIn(form);
  var nameEl = form.elements.name;
  var countEl = form.elements.guests;
  var countBox = form.querySelector(".count");
  var fieldset = form.querySelector("fieldset");
  var STORE_KEY = "rsvp-sent";

  function attending() { return (form.querySelector('input[name="attend"]:checked') || {}).value; }
  // Ô số lượng chỉ mở khi chọn "Tất nhiên". Khoá ô để phím Tab bỏ qua ngay, không chờ thu xong
  function syncCount() {
    var yes = attending() === "yes";
    countBox.classList.toggle("open", yes);
    countEl.disabled = !yes;
    if (!yes) { countEl.value = ""; countEl.classList.remove("err"); }
  }
  form.addEventListener("change", function (e) {
    if (e.target.name !== "attend") return;
    fieldset.classList.remove("err");
    syncCount();
    fire("attend", { attend: e.target.value });
  });
  window.addEventListener("pageshow", syncCount); // tải lại hoặc quay lại trang: trình duyệt có thể tự chọn lại như cũ
  if (guest) nameEl.value = guest;
  clearErrOnInput(nameEl);
  clearErrOnInput(countEl);

  try {
    if (localStorage.getItem(STORE_KEY)) say("Bạn đã gửi xác nhận. Cảm ơn bạn rất nhiều!", "ok");
  } catch (_) { /* bỏ qua nếu trình duyệt chặn bộ nhớ */ }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = nameEl.value.trim();
    var attend = attending();
    var guests = parseInt(countEl.value, 10);
    var ok = true;

    if (!name) { nameEl.classList.add("err"); ok = false; }
    if (!attend) { fieldset.classList.add("err"); ok = false; }
    if (attend === "yes" && !(guests >= 1 && guests <= 20)) { countEl.classList.add("err"); ok = false; }
    if (!ok) { say("Bạn vui lòng điền đầy đủ thông tin nhé.", "bad"); return; }

    send(form, say, {
      name: name,
      attend: attend === "yes" ? "Tham dự" : "Không tham dự",
      guests: attend === "yes" ? String(guests) : "0",
    }, function () {
      say("Cảm ơn bạn! Chúng mình đã nhận được xác nhận.", "ok");
      // Gửi bằng Enter trong ô số lượng: ô sắp ẩn nên chuyển focus sang nút gửi
      var inCount = document.activeElement === countEl;
      form.reset();
      syncCount();
      if (inCount) {
        var btn = form.querySelector(".send");
        btn.disabled = false;
        btn.focus({ preventScroll: true });
      }
      try { localStorage.setItem(STORE_KEY, "1"); } catch (_) {}
      fire("rsvp", { attend: attend });
    });
  });

  /* ---------------- Form lời chúc (bật bằng showWishes) ---------------- */
  if (cfg.showWishes === true) {
    var wishForm = document.getElementById("wish");
    var wishSay = sayIn(wishForm);
    var wName = wishForm.elements.name, wWish = wishForm.elements.wish, wNote = wishForm.elements.note;
    document.getElementById("wishSec").hidden = false;
    if (guest) wName.value = guest;
    clearErrOnInput(wName);
    [wWish, wNote].forEach(function (el) {
      el.addEventListener("input", function () { wWish.classList.remove("err"); });
    });

    wishForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = { type: "wish", name: wName.value.trim(), wish: wWish.value.trim(), note: wNote.value.trim() };
      var text = data.wish || data.note;
      if (!data.name) wName.classList.add("err");
      if (!text) wWish.classList.add("err");
      if (!data.name || !text) {
        wishSay("Bạn vui lòng ghi họ tên và ít nhất một lời nhắn nhé.", "bad");
        return;
      }
      send(wishForm, wishSay, data, function () {
        wishSay("Cảm ơn bạn! Chúng mình đã nhận được lời nhắn.", "ok");
        wWish.value = "";
        wNote.value = "";
      });
    });
  }
})();
