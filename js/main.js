(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG || {};
  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.documentElement.classList.add("js");

  /* ---------------- Tên khách (?to=...) ---------------- */
  var guest = (cfg.showGuestName !== false && window.getGuestName) ? window.getGuestName(location.search) : "";
  if (guest) {
    var coverGuest = document.getElementById("coverGuest");
    var inviteGuest = document.getElementById("inviteGuest");
    coverGuest.querySelector(".cg-name").textContent = guest;
    inviteGuest.textContent = guest;
    coverGuest.hidden = false;
    inviteGuest.hidden = false;
    inviteGuest.parentNode.classList.add("has-guest");

    // Màn hình rộng (16:9, điện thoại xoay ngang) không đủ chỗ phía trên phong bì
    // → viết tên lên phần trống dưới con dấu, như địa chỉ trên phong thư
    var placeCoverGuest = function () {
      var cover = document.getElementById("cover");
      if (cover.hidden) return;
      coverGuest.classList.remove("cg-on-env");
      coverGuest.style.top = "";
      coverGuest.style.removeProperty("--eh");
      coverGuest.style.removeProperty("--k");
      if (coverGuest.getBoundingClientRect().top >= 8) return;
      var env = document.getElementById("openBtn").getBoundingClientRect();
      coverGuest.classList.add("cg-on-env");
      coverGuest.style.setProperty("--eh", Math.round(env.height) + "px");
      // Khoảng trống dưới con dấu: 74% → 92.5% chiều cao phong bì.
      // Tên dài (2 dòng) thì thu nhỏ chữ dần cho vừa, rồi căn giữa trong khoảng đó.
      var band = env.height * 0.185;
      var k = 1;
      while (coverGuest.offsetHeight > band && k > 0.55) {
        k -= 0.05;
        coverGuest.style.setProperty("--k", k.toFixed(2));
      }
      var free = Math.max(0, band - coverGuest.offsetHeight);
      coverGuest.style.top = Math.round(env.top + env.height * 0.74 + free / 2 - cover.getBoundingClientRect().top) + "px";
    };
    placeCoverGuest();
    window.addEventListener("resize", placeCoverGuest);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCoverGuest);
  }

  /* ---------------- Mở thiệp ---------------- */
  var cover = document.getElementById("cover");
  var content = document.getElementById("content");
  var openBtn = document.getElementById("openBtn");
  var opened = false;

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
    var t1 = reduceMotion ? 0 : 500;
    var t2 = reduceMotion ? 0 : 1250;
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
  if (guest) nameEl.value = guest;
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
