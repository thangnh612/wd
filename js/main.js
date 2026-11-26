(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* ---------------- Mở thiệp ---------------- */
  var cover = document.getElementById("cover");
  var content = document.getElementById("content");
  var openBtn = document.getElementById("openBtn");
  var opened = false;
  var coverInner = document.getElementById("coverInner");

  function fitCover() {
    var s = Math.max(1, cover.clientHeight / coverInner.offsetHeight);
    coverInner.style.setProperty("--cs", s.toFixed(4));
  }
  fitCover();
  window.addEventListener("resize", fitCover);

  /* ---------------- Khung ảnh bên trái (màn hình rộng) ---------------- */
  // Ảnh hiện ở khung trái cho từng phần: [bìa, S1, S2, S3, S4, S5, S6, S7]
  // (tránh trùng với ảnh đang có trong cột bên phải cùng phần đó)
  var SIDE_PHOTOS = ["s1-hero", "s7-studio", "s7-1", "s4-bg", "s3-chandelier", "s7-4", "s7-3", "s1-hero"];
  var wideMQ = window.matchMedia("(min-width: 900px) and (min-aspect-ratio: 1/1)");
  var side = document.getElementById("side");
  var sideSlides = document.getElementById("sideSlides");
  var sideBuilt = false;
  var slideEls = {};
  var activeKey = null;

  function ensureSlide(key) {
    if (!key || slideEls[key]) return slideEls[key];
    var src = "assets/img/" + key + ".webp";
    var el = document.createElement("div");
    el.className = "side-slide";
    el.innerHTML = '<img class="blur" alt="" src="' + src + '"><img class="main" alt="" src="' + src + '">';
    sideSlides.appendChild(el);
    slideEls[key] = el;
    return el;
  }

  function showSide(i) {
    var key = SIDE_PHOTOS[i];
    if (!key || key === activeKey) return;
    var el = ensureSlide(key);
    ensureSlide(SIDE_PHOTOS[i + 1]); // tải trước ảnh kế tiếp
    if (activeKey) slideEls[activeKey].classList.remove("on");
    void el.offsetWidth;
    el.classList.add("on");
    activeKey = key;
  }

  function buildSide() {
    if (sideBuilt || !wideMQ.matches) return;
    sideBuilt = true;
    var secs = [cover].concat([].slice.call(document.querySelectorAll("#content > .sec")));
    showSide(0);
    setTimeout(function () { side.classList.add("ready"); }, 200);
    if (!("IntersectionObserver" in window)) return;
    // Phần nào đi qua đường giữa màn hình thì đổi ảnh theo phần đó
    var sio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) showSide(secs.indexOf(e.target));
      });
    }, { rootMargin: "-50% 0px -50% 0px", threshold: 0 });
    secs.forEach(function (s) { sio.observe(s); });
  }
  buildSide();
  if (wideMQ.addEventListener) wideMQ.addEventListener("change", buildSide);
  else if (wideMQ.addListener) wideMQ.addListener(buildSide);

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

  function openInvite(fromClick) {
    if (opened) return;
    opened = true;
    if (cfg.musicSrc) {
      if (fromClick === true) playMusic(); // mở qua #noi-dung thì để khách tự bấm nút nhạc
      else setPlayingUI(false);
      musicBtn.hidden = false;
      setTimeout(function () { musicBtn.classList.add("show"); }, reduceMotion ? 0 : 1200);
    }
    openBtn.classList.add("opening");
    var t1 = reduceMotion ? 0 : 450;
    var t2 = reduceMotion ? 0 : 1100;
    setTimeout(function () { cover.classList.add("leaving"); }, t1);
    setTimeout(function () {
      cover.hidden = true;
      content.hidden = false;
      window.scrollTo(0, 0);
      void content.offsetWidth; // ép trình duyệt tính style để transition chạy
      content.classList.add("shown");
      startReveal();
    }, t2);
  }
  openBtn.addEventListener("click", function () { openInvite(true); });
  if (location.hash === "#noi-dung") openInvite();

  /* ---------------- Hiện dần khi cuộn ---------------- */
  function startReveal() {
    var targets = document.querySelectorAll(".rv, .rz, .rz-soft");
    if (!("IntersectionObserver" in window) || reduceMotion) {
      targets.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      var batch = entries.filter(function (e) { return e.isIntersecting; })
        .sort(function (a, b) { return a.boundingClientRect.top - b.boundingClientRect.top; });
      batch.forEach(function (e, i) {
        e.target.style.transitionDelay = Math.min(i * 90, 450) + "ms";
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    targets.forEach(function (el) { io.observe(el); });
  }

  /* ---------------- Đếm ngược ---------------- */
  var target = new Date(cfg.weddingDate || "2027-01-16T16:00:00+07:00").getTime();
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

  /* ---------------- Form xác nhận tham dự ---------------- */
  var form = document.getElementById("rsvp");
  var msg = form.querySelector(".msg");
  var nameEl = form.elements.name;
  var countEl = form.elements.guests;
  var fieldset = form.querySelector("fieldset");
  var sendBtn = form.querySelector(".send");
  var STORE_KEY = "rsvp-sent";

  function say(text, kind) {
    msg.textContent = text;
    msg.className = "msg" + (kind ? " " + kind : "");
  }

  form.addEventListener("change", function (e) {
    if (e.target.name === "attend") {
      fieldset.classList.remove("err");
      var no = e.target.value === "no";
      countEl.disabled = no;
      if (no) countEl.value = "";
    }
  });
  nameEl.addEventListener("input", function () { nameEl.classList.remove("err"); });
  countEl.addEventListener("input", function () { countEl.classList.remove("err"); });

  try {
    if (localStorage.getItem(STORE_KEY)) say("Bạn đã gửi xác nhận. Cảm ơn bạn rất nhiều!", "ok");
  } catch (_) { /* bỏ qua nếu trình duyệt chặn bộ nhớ */ }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var name = nameEl.value.trim();
    var attend = (form.querySelector('input[name="attend"]:checked') || {}).value;
    var guests = parseInt(countEl.value, 10);
    var ok = true;

    if (!name) { nameEl.classList.add("err"); ok = false; }
    if (!attend) { fieldset.classList.add("err"); ok = false; }
    if (attend === "yes" && !(guests >= 1 && guests <= 20)) { countEl.classList.add("err"); ok = false; }
    if (!ok) { say("Bạn vui lòng điền đầy đủ thông tin nhé.", "bad"); return; }

    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(cfg.rsvpEndpoint || "")) {
      say("Form chưa được cấu hình đúng nơi nhận (rsvpEndpoint trong js/config.js).", "bad");
      return;
    }

    sendBtn.disabled = true;
    say("Đang gửi…");
    var body = new URLSearchParams({
      name: name,
      attend: attend === "yes" ? "Tham dự" : "Không tham dự",
      guests: attend === "yes" ? String(guests) : "0",
    });

    // Apps Script không trả header CORS → gửi no-cors (phản hồi "opaque").
    fetch(cfg.rsvpEndpoint, { method: "POST", mode: "no-cors", body: body })
      .then(function () {
        say("Cảm ơn bạn! Gia đình đã nhận được xác nhận.", "ok");
        form.reset();
        countEl.disabled = false;
        try { localStorage.setItem(STORE_KEY, "1"); } catch (_) {}
      })
      .catch(function () {
        say("Gửi không thành công, bạn thử lại giúp nhé.", "bad");
      })
      .then(function () { sendBtn.disabled = false; });
  });
})();
