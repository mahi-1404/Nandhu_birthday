/* Everything you may want to change is in config.js, not here. */
(function () {
  "use strict";
  const C = window.BIRTHDAY, INFO = window.PHOTO_INFO || {};
  if (!C) {
    document.body.innerHTML = '<p class="problem">config.js has a small typing mistake, so the page cannot start. Check that every line still has its quote marks and its comma at the end.</p>';
    return;
  }
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });

  /* ---------- Smooth wheel scrolling (phones keep their own natural scrolling) ---------- */
  const glide = !calm && window.Lenis ? new Lenis({ lerp: .14, prevent: (n) => n.matches && n.matches(".log, .page-in, .note") && n.scrollHeight > n.clientHeight + 1 }) : null;
  if (glide) { glide.on("scroll", ScrollTrigger.update); gsap.ticker.add(() => glide.raf(performance.now())); glide.stop(); }

  /* ---------- Words from config ---------- */
  const [bd, bm, by] = String(C.birthDate).split(/\D+/).map(Number);
  const age = Number(C.age) || new Date().getFullYear() - by;
  const target = new Date(by + age, bm - 1, bd);
  const codes = { nick: C.nickname || C.name, name: C.name, from: C.from, age: age, oldAge: age - 1, photos: ((C.reel || {}).photos || []).length };
  const say = (s) => String(s == null ? "" : s).replace(/\{(\w+)\}/g, (m, k) => (k in codes ? codes[k] : m));
  $$("[data-t]").forEach((el) => {
    const key = el.dataset.t;
    el.textContent = say(key[0] === "{" ? key : key.split(".").reduce((o, k) => (o || {})[k], C));
  });
  document.title = say("Happy birthday, {nick}");

  /* ---------- Photos that never crop a face ---------- */
  const infoOf = (img) => INFO[img.dataset.name] || { w: img.naturalWidth, h: img.naturalHeight, face: [.3, .2, .7, .55] };
  // Which part of the photo to show in a box of bw x bh: scale, and where the visible part starts (0 to 1)
  function crop(i, bw, bh) {
    const s = Math.max(bw / i.w, bh / i.h), vw = bw / (i.w * s), vh = bh / (i.h * s), f = i.face;
    const start = (a, b, v, at) => { let p = (a + b) / 2 - v * at; if (v >= b - a) p = clamp(p, b - v, a); return clamp(p, 0, 1 - v); };
    return { s, vw, vh, x: start(f[0], f[2], vw, .5), y: start(f[1], f[3], vh, .42) };
  }
  function fit(img) {
    if (img.dataset.free) return;
    const box = img.parentElement, bw = box.clientWidth, bh = box.clientHeight, i = infoOf(img); if (!bw || !bh || !i.w) return;
    const c = crop(i, bw, bh), pc = (p, v) => (v > .999 ? 50 : (p / (1 - v)) * 100).toFixed(2) + "%";
    img.style.objectPosition = pc(c.x, c.vw) + " " + pc(c.y, c.vh);
  }
  const refit = new ResizeObserver((list) => list.forEach((e) => $$(":scope > img.photo", e.target).forEach(fit)));
  function photo(parent, name, opt) {
    opt = opt || {};
    const img = new Image();
    img.className = "photo"; img.dataset.name = name; img.draggable = false; img.decoding = "async";
    img.alt = opt.alt || say("A photo of {nick}");
    if (!opt.now) img.loading = "lazy";
    img.addEventListener("load", () => fit(img));
    img.src = "photos/" + (opt.big ? "" : opt.tiny ? "tiny/" : "small/") + name;
    parent.appendChild(img); refit.observe(parent);
    return img;
  }

  /* ---------- Canvas helpers ---------- */
  function canvasOf(el, maxDpr) {
    const c = { el, g: el.getContext("2d"), w: 0, h: 0, d: 1 };
    c.size = () => {
      c.d = Math.min(devicePixelRatio || 1, maxDpr || 2); c.w = el.clientWidth; c.h = el.clientHeight;
      el.width = Math.max(1, Math.round(c.w * c.d)); el.height = Math.max(1, Math.round(c.h * c.d));
      c.g.setTransform(c.d, 0, 0, c.d, 0, 0);
      if (c.onsize) c.onsize();
    };
    c.size();
    let last = innerWidth + "x" + el.clientHeight;
    new ResizeObserver(() => { const k = innerWidth + "x" + el.clientHeight; if (k !== last) { last = k; c.size(); } }).observe(el);
    return c;
  }
  const blank = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  // Runs fn on every frame, only while el is on screen and fn does not return false.
  function loop(el, fn) {
    let seen = false, on = true, id = 0, prev = 0;
    const tick = (now) => {
      id = 0; const dt = Math.min(.05, (now - prev) / 1000 || .016); prev = now;
      if (fn(dt, now / 1000) === false) on = false;
      run();
    };
    const run = () => { if (seen && on && !id) id = requestAnimationFrame(tick); };
    new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; run(); }).observe(el);
    return { wake() { on = true; run(); } };
  }

  /* ---------- Film grain ---------- */
  (function () {
    const c = blank(180, 180), g = c.getContext("2d"), d = g.createImageData(180, 180);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() * 255; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); $("#grain").style.backgroundImage = "url(" + c.toDataURL() + ")";
  })();

  /* ---------- Music ---------- */
  const music = (function () {
    const btn = $("#music"), label = $(".music-label", btn);
    let audio = null, ctx = null, out = null, timer = 0, on = false;
    const hasBox = C.musicBox !== false;
    if (C.song) {
      audio = new Audio(); audio.loop = true; audio.preload = "auto"; audio.volume = .75;
      audio.addEventListener("error", () => { audio = null; if (on) start(); show(); });
      audio.src = "music/" + encodeURIComponent(C.song);
    }
    // Waking the sound up takes a moment, so do it while the page loads and not when the curtain moves
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!audio && hasBox && AC) ctx = new AC();
    // "Happy Birthday to You" as [note, beats]
    const tune = [[67, .75], [67, .25], [69, 1], [67, 1], [72, 1], [71, 2], [67, .75], [67, .25], [69, 1], [67, 1], [74, 1], [72, 2], [67, .75], [67, .25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2], [77, .75], [77, .25], [76, 1], [72, 1], [74, 1], [72, 3]];
    const bass = { 2: [48, 55], 5: [43, 50], 8: [43, 50], 11: [48, 55], 14: [48, 55], 18: [41, 48], 21: [48, 55], 24: [48, 55, 64] };
    function pluck(n, t, v) {
      const f = 440 * Math.pow(2, (n - 69) / 12);
      [[1, 1, 2.2], [2, .35, 1.2], [4.02, .16, .5]].forEach(([m, a, len]) => {
        const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * m;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v * a, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + len);
        o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
      });
    }
    function playBox() {
      if (!on || !ctx) return;
      const beat = .62; let t = ctx.currentTime + .15;
      tune.forEach(([n, b], i) => { pluck(n + 12, t, .13); (bass[i] || []).forEach((x, k) => pluck(x + 12, t + k * beat * .5, .07)); t += b * beat; });
      timer = setTimeout(playBox, (t - ctx.currentTime + 2.2) * 1000);
    }
    function start() {
      on = true;
      if (audio) { const p = audio.play(); if (p) p.catch(() => { if (audio) { on = false; show(); } }); }
      else if (hasBox) {
        if (AC) { clearTimeout(timer); if (!ctx) ctx = new AC(); if (out) out.disconnect(); out = ctx.createGain(); out.gain.value = .8; out.connect(ctx.destination); ctx.resume(); playBox(); }
      } else on = false;
      show();
    }
    function stop() { on = false; clearTimeout(timer); if (audio) audio.pause(); if (out) { out.disconnect(); out = null; } show(); }
    function show() {
      btn.hidden = !(audio || hasBox); btn.setAttribute("aria-pressed", on);
      btn.setAttribute("aria-label", on ? "Turn the music off" : "Turn the music on"); label.textContent = on ? "Music on" : "Music off";
    }
    btn.addEventListener("click", () => (on ? stop() : start()));
    document.addEventListener("visibilitychange", () => {
      if (!on) return;
      if (audio) document.hidden ? audio.pause() : audio.play().catch(() => {}); else if (ctx) document.hidden ? ctx.suspend() : ctx.resume();
    });
    show();
    // If the browser did not accept the swipe as permission to play, begin at the next touch
    function begin() {
      start();
      setTimeout(() => {
        if (audio ? !audio.paused : !ctx || ctx.state === "running") return;
        const again = () => { ["pointerup", "touchend", "keydown"].forEach((n) => removeEventListener(n, again)); if (audio ? audio.paused : ctx.state !== "running") start(); };
        ["pointerup", "touchend", "keydown"].forEach((n) => addEventListener(n, again));
      }, 500);
    }
    return { start: begin, get on() { return on; } };
  })();

  /* ---------- 1. Opening ---------- */
  (function () {
    const forced = /[?&]preview=birthday/.test(location.search);
    const name = $(".front-name"); let here = false, timer = 0;
    $("#countLine").textContent = say(C.showAge ? C.opening.countdownLine : C.opening.countdownLineNoAge);
    const two = (n) => String(n).padStart(2, "0");
    function tick() {
      const left = target - Date.now();
      if (forced || left <= 0) {
        if (!here) { here = true; clearInterval(timer); name.textContent = say(C.opening.birthdayTitle); name.classList.add("long"); $("#counting").hidden = true; $("#arrived").hidden = false; }
        return;
      }
      const s = Math.floor(left / 1000);
      $("#cd").textContent = Math.floor(s / 86400); $("#ch").textContent = two(Math.floor(s / 3600) % 24); $("#cm").textContent = two(Math.floor(s / 60) % 60); $("#cs").textContent = two(s % 60);
    }
    timer = setInterval(tick, 1000); tick();

    const html = document.documentElement, rest = $("#rest");
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    scrollTo(0, 0); html.classList.add("locked", "closed", "ready"); rest.inert = true;
    const title = $(".stage-title"); gsap.set(title, { autoAlpha: 0 });
    const unlock = () => { html.classList.remove("locked"); rest.inert = false; if (glide) { glide.resize(); glide.start(); } clearInterval(timer); $("#front").remove(); ScrollTrigger.refresh(); };
    /* ----- Lantern sky ----- */
    function lanterns() {
      const el = $("#curtain"), lift = $("#lift"), guide = $("#guide"), flash = $("#flash"), first = rest.firstElementChild, word = C.showAge ? String(age - 1) : say("{nick}").charAt(0);
      const sky = makeLanterns(el, word), s = { lift: 0, cam: 0, speed: 0, rise: 0, grow: 0, show: true }; let gone = false, last = 0, d = null, hint = null;
      lift.hidden = guide.hidden = false; lift.setAttribute("aria-label", say(C.opening.push || "Push the lantern up")); $("#pushNote").textContent = say(C.showAge ? C.opening.pushNote : C.opening.pushNoteNoAge);
      const paint = () => sky.draw(performance.now() / 1000 + 40, s);
      const place = () => { const p = sky.spot; lift.style.top = p.y - s.lift + "px"; lift.style.width = p.w + "px"; lift.style.height = p.h + "px"; };
      const fresh = () => { sky.size(Math.min(devicePixelRatio || 1, innerWidth < 700 ? 2 : 1.35)); place(); paint(); };
      fresh(); let was = innerWidth + "x" + el.clientHeight; new ResizeObserver(() => { const k = innerWidth + "x" + el.clientHeight; if (k !== was) { was = k; fresh(); } }).observe(el);
      document.fonts.load('80px "Gilda Display"', word).catch(() => {}).then(() => { sky.relabel(word); paint(); });
      const lp = loop(el, (dt) => { s.speed += ((s.cam - last) / Math.max(dt, .008) - s.speed) * (1 - Math.exp(-9 * dt)); last = s.cam; if (!gone) place(); paint(); return !calm; });
      // now and then the lantern lifts a little by itself, to show the way
      if (!calm) hint = gsap.timeline({ repeat: -1, repeatDelay: 1.6, delay: 1.4 }).to(s, { lift: () => sky.spot.h * .2, duration: .75, ease: "sine.out" }).to(s, { lift: 0, duration: 1, ease: "bounce.out" });

      function go() {
        if (gone) return; gone = true; if (hint) hint.kill(); gsap.killTweensOf(s); music.start(); lift.hidden = true;
        const arrive = () => {
          html.classList.remove("closed"); unlock(); s.show = false; guide.remove(); lift.remove(); gsap.set(title, { autoAlpha: 1 });
          if (!C.showAge) return; // no age moment: stay here, among the lanterns
          const y = Math.round(first.getBoundingClientRect().top + scrollY); if (glide) glide.scrollTo(y, { immediate: true, force: true }); else scrollTo(0, y); ScrollTrigger.update();
        };
        if (calm) { s.cam = 1; arrive(); paint(); return; }
        gsap.timeline()
          .to(["#front", guide], { autoAlpha: 0, duration: .6, ease: "power1.out" })
          .to(s, { rise: 1, duration: 2.5, ease: "sine.inOut" }, 0)
          .to(s, { cam: 1, duration: 4, ease: "power1.inOut" }, 0)
          .to(s, { grow: 1, duration: 1.7, ease: "power2.in" }, 2.2)
          .fromTo(flash, { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.05, ease: "power2.in" }, 2.85)
          .add(arrive, 4)
          .to(flash, { autoAlpha: 0, duration: 1.5, ease: "power1.inOut" }, 4.15);
      }
      const sec = $("#opening");
      sec.addEventListener("pointerdown", (e) => { if (gone || (e.pointerType === "mouse" && e.button)) return; if (hint) hint.pause(); gsap.killTweensOf(s); d = { y: e.clientY + s.lift, y0: e.clientY, t: performance.now(), on: false }; });
      addEventListener("pointermove", (e) => { if (!d || gone) return; if (Math.abs(e.clientY - d.y0) > 6) d.on = true; const p = clamp(d.y - e.clientY, -14, innerHeight); s.lift = p; if (calm) { place(); paint(); } if (p > innerHeight * .4) { d = null; go(); } });
      const release = (e) => { if (!d || gone) return; const up = d.y0 - e.clientY, v = up / Math.max(1, performance.now() - d.t); d = null; if (up > 70 || (up > 24 && v > .35)) go(); else gsap.to(s, { lift: 0, duration: .9, ease: "elastic.out(1,.5)", onComplete: () => { if (hint && !gone) hint.restart(true); } }); };
      addEventListener("pointerup", release); addEventListener("pointercancel", release);
      lift.addEventListener("click", go);
      let push = 0; addEventListener("wheel", (e) => { if (gone) return; push = Math.max(0, push + e.deltaY); if (push > 90) go(); }, { passive: true });
      addEventListener("keydown", (e) => { if (!gone && ["ArrowUp", "ArrowDown", "PageDown", " "].includes(e.key) && e.target.id !== "music" && !e.target.closest("#music")) { e.preventDefault(); go(); } });
    }

    /* ----- Velvet curtain ----- */
    function curtain() {
      const state = { open: 0 }; let el = $("#curtain"), curtainLoop;
      const live = window.makeCurtain ? makeCurtain(el) : null;
      if (live) {
        let scale = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.6 : 1.35), last = 0, speed = 0, seen = 0, sum = 0, n = 0, moved = -9;
        const lamp = { x: innerWidth * .3, y: innerHeight * .4 }, aim = { x: lamp.x, y: lamp.y };
        const paint = (t) => live.draw(t % 3600, state.open, speed, lamp.x, lamp.y);
        const fresh = () => { live.size(scale); paint(performance.now() / 1000); };
        fresh(); new ResizeObserver(fresh).observe(el);
        addEventListener("pointermove", (e) => { if (e.pointerType === "touch") return; const b = el.getBoundingClientRect(); aim.x = e.clientX - b.left; aim.y = e.clientY - b.top; moved = performance.now() / 1000; }, { passive: true });
        curtainLoop = loop(el, (dt, t) => {
          if (t - moved > 3.5) { aim.x = live.w * (.5 + .38 * Math.sin(t * .42)); aim.y = live.h * (.45 + .2 * Math.sin(t * .67)); }
          const k = 1 - Math.exp(-3.2 * dt); lamp.x += (aim.x - lamp.x) * k; lamp.y += (aim.y - lamp.y) * k;
          const now = (state.open - last) / Math.max(dt, .008); last = state.open; speed += (now - speed) * (1 - Math.exp(-6 * dt)); paint(t);
          // On a slower phone, draw fewer pixels instead of fewer frames
          if (++seen > 12) { sum += dt; if (++n === 24) { if (sum / n > .0215 && scale > .62) { scale *= .8; fresh(); } sum = n = 0; } }
          return !calm;
        });
      } else {
        // Older browsers: a simpler curtain
        const copy = el.cloneNode(); el.replaceWith(copy); el = copy;
        // Velvet: folds are a height map lit from the side
        function velvet(w, h, folds, seed, hem) {
          const c = blank(w, h), g = c.getContext("2d"), d = g.createImageData(c.width, c.height), p = d.data; w = c.width; h = c.height;
          for (let y = 0; y < h; y++) {
            const v = y / h, fall = .5 + .62 * Math.exp(-Math.pow((v - .45) / .42, 2));
            for (let x = 0; x < w; x++) {
              const u = x / w, ph = u * folds * 6.283 + .7 * Math.sin(u * 8 + seed) + .28 * Math.sin(v * 2.4 + u * 6 + seed), q = 2.3 * ph + 1.3 + seed;
              const slope = Math.cos(ph) + .62 * Math.cos(q), high = Math.sin(ph) + .3 * Math.sin(q);
              let l = clamp(.4 + .2 * slope + .2 * high, 0, 1); l = l * l * (3 - 2 * l) * fall + (Math.random() - .5) * .035;
              const a = clamp(l / .55, 0, 1), b = clamp((l - .55) / .5, 0, 1), i = (y * w + x) * 4;
              let R = mix(mix(24, 122, a), 206, b), G = mix(mix(1, 14, a), 66, b), B = mix(mix(8, 36, a), 86, b);
              if (hem && v > .952) { const f = clamp(.3 + l * 1.15, 0, 1) * (v > .966 ? .62 + .38 * Math.sin(x * 1.9) : 1); R = 235 * f; G = 190 * f; B = 112 * f; }
              p[i] = R; p[i + 1] = G; p[i + 2] = B; p[i + 3] = 255;
            }
          }
          g.putImageData(d, 0, 0); return c;
        }
        const cv = canvasOf(el, 1.5);
        const left = velvet(760, 640, 7, .4, true), right = velvet(760, 640, 7, 2.1, true), topCloth = velvet(1000, 160, 26, 1.2);
        let pelmet = null;
        cv.onsize = () => {
          const W = cv.w, H = cv.h, ph = H * .15; pelmet = blank(W * cv.d, (ph + 30) * cv.d);
          const g = pelmet.getContext("2d"); g.scale(cv.d, cv.d);
          const n = Math.max(3, Math.round(W / 230)), sw = W / n, base = ph * .52;
          for (let i = 0; i < n; i++) {
            const x = i * sw, edge = () => { g.moveTo(x, base); g.quadraticCurveTo(x + sw / 2, ph * 1.42, x + sw, base); };
            g.save(); g.beginPath(); edge(); g.lineTo(x + sw, 0); g.lineTo(x, 0); g.closePath(); g.clip();
            g.drawImage(topCloth, (i * 170) % 620, 0, 380, 160, x, 0, sw, ph * 1.1);
            for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x, base * k / 5); g.quadraticCurveTo(x + sw / 2, ph * 1.42 * k / 5 + 8, x + sw, base * k / 5); g.lineWidth = ph * .07; g.strokeStyle = k % 2 ? "rgba(20,0,6,.34)" : "rgba(214,84,104,.2)"; g.stroke(); }
            g.restore(); g.beginPath(); edge(); g.lineWidth = 6; g.strokeStyle = "#8f682d"; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "#f0d08d"; g.stroke();
          }
        };
        cv.onsize();
        let skip = true;
        function draw(dt, t) {
          if ((state.open === 0 || state.open === 1) && !calm && (skip = !skip)) return; // resting cloth needs fewer frames
          const g = cv.g, W = cv.w, H = cv.h, rows = state.open ? 160 : 60, rh = H / rows, k = state.open; g.clearRect(0, 0, W, H);
          const sh = left.height / rows, cloth = left.width * clamp(W / 1100, .5, 1);
          for (let i = 0; i < rows; i++) {
            const v = i / rows, tie = Math.exp(-Math.pow((v - .62) / .2, 2)), o = clamp(k * 1.35 - .35 * (1 - v), 0, 1), e = o * o * (3 - 2 * o);
            const sway = calm ? 0 : Math.sin(t * .8 + v * 2.6) * 2.2 * v * (1 + 7 * k * (1 - k));
            const w = (W / 2 + 5) * (1 - e * (.8 + .11 * tie)) + sway, y = i * rh;
            g.drawImage(left, 0, i * sh, cloth, sh, 0, y, w, rh + 1);
            g.drawImage(right, 0, i * sh, cloth, sh, W - w - (k ? 0 : sway * 2), y, w + 6, rh + 1);
          }
          g.drawImage(pelmet, 0, 0, W, H * .15 + 30);
        }
        curtainLoop = loop(el, (dt, t) => { draw(dt, t); return !calm; });
        const now = () => { skip = true; draw(0, performance.now() / 1000); }, pelmetAgain = cv.onsize;
        cv.onsize = () => { pelmetAgain(); now(); };
        now(); // the curtain is there from the very first frame
      }

      // Dust floating in the spotlight
      const dust = canvasOf($(".stage-dust"), 1), bits = Array.from({ length: 46 }, () => ({ x: Math.random(), y: Math.random(), r: rand(.6, 2.2), s: rand(.006, .02), p: rand(0, 6) }));
      loop(dust.el, (dt, t) => {
        const g = dust.g; g.clearRect(0, 0, dust.w, dust.h);
        bits.forEach((b) => { b.y = (b.y - b.s * dt + 1) % 1; g.globalAlpha = .25 + .3 * Math.sin(t + b.p); g.fillStyle = "#ffdf9f"; g.beginPath(); g.arc((b.x + .02 * Math.sin(t * .3 + b.p)) * dust.w, b.y * dust.h, b.r, 0, 7); g.fill(); });
        return !calm;
      });

      const person = $(".stage-person"), loaded = person.decode ? person.decode().catch(() => {}) : Promise.resolve();
      $("#open").addEventListener("click", async function () {
        this.disabled = true; music.start();
        await Promise.race([loaded, new Promise((r) => setTimeout(r, 2500))]); // never open on a half-loaded photo
        html.classList.remove("closed");
        const done = unlock;
        if (calm) { state.open = 1; curtainLoop.wake(); gsap.set(title, { autoAlpha: 1 }); done(); return; }
        gsap.timeline({ onComplete: done })
          .to("#front", { autoAlpha: 0, duration: .7, ease: "power1.out" })
          .to(state, { open: 1, duration: 4.4, ease: "sine.inOut" }, .2)
          .fromTo(".stage-beam", { opacity: 0 }, { opacity: 1, duration: 2.2 }, 1)
          .fromTo(".stage-person", { opacity: 0 }, { opacity: 1, duration: 1.8, ease: "power1.out" }, .7)
          .fromTo(title, { autoAlpha: 0, scale: 1.06 }, { autoAlpha: 1, scale: 1, duration: 2, ease: "power2.out" }, 2.4);
      });
      if (!calm) {
        const st = { trigger: "#opening", start: "top top", end: "bottom top", scrub: .6 };
        gsap.to(".stage-person", { yPercent: 9, scale: 1.05, ease: "none", scrollTrigger: st });
        gsap.to(".stage-beam", { rotate: 5, ease: "none", scrollTrigger: st });
      }
    }
    const theatre = C.opening.style === "curtain" || !window.makeLanterns; html.classList.add(theatre ? "curtain" : "lanterns"); (theatre ? curtain : lanterns)();
  })();

  /* ---------- Headings come into focus, like a camera lens ---------- */
  if (!calm) $$(".focus").forEach((h) => gsap.from(h, { opacity: 0, scale: 1.05, transformOrigin: "0 50%", duration: 1.4, ease: "power2.out", scrollTrigger: { trigger: h, start: "top 84%", once: true } }));

  /* ---------- 2. Age moment ---------- */
  if (!C.showAge) $("#age").remove();
  else (function () {
    const sec = $("#age"), line = $("#ageLine"), again = $("#ageAgain"), waiting = $("#ageWait"), more = $("#ageNext"), cv = canvasOf($("#ageCanvas"), 1.5); let hold = 0;
    const BW = 640, BH = 380, buf = blank(BW, BH), bg = buf.getContext("2d"), img = bg.createImageData(BW, BH), noise = new Float32Array(BW * BH);
    let oldM = null, newM = null, T = -1, embers = [], confetti = [], balloons = [];
    (function () {
      const grid = Array.from({ length: 4096 }, Math.random), at = (x, y) => grid[((y & 63) << 6) | (x & 63)];
      let lo = 9, hi = -9;
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) {
        let s = 0, a = .5, f = .013;
        for (let o = 0; o < 5; o++) { const X = x * f, Y = y * f, ix = Math.floor(X), iy = Math.floor(Y); let u = X - ix, v = Y - iy; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); s += a * mix(mix(at(ix, iy), at(ix + 1, iy), u), mix(at(ix, iy + 1), at(ix + 1, iy + 1), u), v); a *= .5; f *= 2.1; }
        s = s * .75 + .3 * (1 - y / BH); noise[y * BW + x] = s; lo = Math.min(lo, s); hi = Math.max(hi, s);
      }
      for (let i = 0; i < noise.length; i++) noise[i] = (noise[i] - lo) / (hi - lo);
    })();
    function mask(txt) {
      const c = blank(BW, BH), g = c.getContext("2d", { willReadFrequently: true });
      let size = 400; g.font = size + 'px "Gilda Display", Georgia, serif'; size = Math.min(size, size * (BW - 60) / g.measureText(txt).width);
      g.font = size + 'px "Gilda Display", Georgia, serif'; g.textAlign = "center"; g.textBaseline = "alphabetic"; g.lineJoin = "round"; g.lineWidth = 7; g.strokeStyle = g.fillStyle = "#fff";
      const m = g.measureText(txt), y = BH / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
      g.fillText(txt, BW / 2, y); g.strokeText(txt, BW / 2, y);
      const d = g.getImageData(0, 0, BW, BH).data, out = new Uint8Array(BW * BH); for (let i = 0; i < out.length; i++) out[i] = d[i * 4 + 3]; return out;
    }
    // side = 1 burns away, side = -1 appears out of the fire
    function paint(m, p, side, heat) {
      const d = img.data;
      for (let i = 0, j = 0; i < m.length; i++, j += 4) {
        if (!m[i]) { if (side > 0) d[j + 3] = 0; continue; }
        const e = side > 0 ? noise[i] - p : p - noise[i];
        if (e <= 0) { if (side > 0) d[j + 3] = 0; continue; }
        const y = (i / BW) / BH, sheen = .5 + .5 * Math.sin(y * 7 + (i % BW) * .006);
        let r = mix(196, 252, sheen), g = mix(142, 222, sheen), b = mix(72, 158, sheen);
        if (p > 0 && p < 1.15) {
          if (side > 0 && e < .2) { const k = clamp((e - .07) / .13, 0, 1); r *= mix(.16, 1, k); g *= mix(.07, 1, k); b *= mix(.07, 1, k); }
          if (e < .075) { const k = e / .075; r = 255; g = mix(238, 74, k); b = mix(176, 12, k); }
        }
        d[j] = r + heat * 60; d[j + 1] = g + heat * 40; d[j + 2] = b + heat * 20; d[j + 3] = m[i];
      }
    }
    const box = () => { const low = innerHeight <= 500, w = Math.min(cv.w * .98, 800, cv.h * (low ? .72 : cv.h < 700 ? .82 : .95)), h = w * BH / BW; return { x: (cv.w - w) / 2, y: cv.h * (low ? .3 : cv.h < 700 ? .37 : .41) - h / 2, w, h }; };
    const tones = [["#c4364f", "#6e1023", "#2d0510"], ["#fff6e4", "#ecd3af", "#a98359"], ["#f7dc9d", "#d0a251", "#7a5420"], ["#eda3a0", "#c25f68", "#6f2633"]];
    const sprites = tones.map((c) => {
      const s = blank(200, 260), g = s.getContext("2d"), gr = g.createRadialGradient(72, 70, 8, 100, 112, 118);
      gr.addColorStop(0, c[0]); gr.addColorStop(.55, c[1]); gr.addColorStop(1, c[2]); g.fillStyle = gr;
      g.beginPath(); g.moveTo(100, 236); g.bezierCurveTo(60, 214, 14, 166, 14, 102); g.bezierCurveTo(14, 46, 52, 10, 100, 10); g.bezierCurveTo(148, 10, 186, 46, 186, 102); g.bezierCurveTo(186, 166, 140, 214, 100, 236); g.fill();
      g.beginPath(); g.moveTo(100, 232); g.lineTo(90, 250); g.lineTo(110, 250); g.fill();
      g.fillStyle = "rgba(255,255,255,.42)"; g.filter = "blur(5px)"; g.beginPath(); g.ellipse(62, 62, 12, 25, .6, 0, 7); g.fill(); return s;
    });
    function party() {
      const W = cv.w, H = cv.h, small = W < 700, n = small ? 13 : 20;
      balloons = Array.from({ length: n }, (_, i) => {
        const stay = i < (small ? 4 : 7), l = i % 2 === 0;
        return { s: sprites[i % 4], w: rand(.75, 1.2) * (small ? 58 : 92), x: stay ? (l ? rand(.05, small ? .16 : .2) : rand(small ? .84 : .8, .95)) * W : rand(.04, .96) * W, y: H + rand(60, stay ? 260 : 620), v: rand(110, 175) * (H / 800), rest: stay ? rand(.09, .58) * H : -400, p: rand(0, 6) };
      });
      const colors = ["#f3e4cf", "#d9b36c", "#a62a3c", "#eda3a0", "#f7dc9d"];
      confetti = Array.from({ length: small ? 90 : 170 }, () => ({ x: rand(0, W), y: rand(-H * .9, -10), vy: rand(90, 210), w: rand(5, 10), h: rand(8, 15), a: rand(0, 6), s: rand(2, 6), p: rand(0, 6), c: colors[Math.floor(rand(0, 5))] }));
    }
    function draw(dt, t) {
      const g = cv.g, W = cv.w, H = cv.h, b = box(); g.clearRect(0, 0, W, H);
      if (!oldM) return true;
      const p1 = T < 0 ? 0 : clamp((T - 1.3) / 2.5, 0, 1.2), p2 = T < 0 ? 0 : clamp((T - 3) / 2.1, 0, 1.2), heat = T < 0 ? 0 : smooth(0, 1.3, T) * (1 - smooth(4.6, 6, T));
      const cx = W / 2, cy = b.y + b.h / 2, gl = g.createRadialGradient(cx, cy, 0, cx, cy, b.w * .62), str = .2 + heat * (.34 + .05 * Math.sin(t * 13));
      gl.addColorStop(0, "rgba(255,150,60," + str + ")"); gl.addColorStop(1, "rgba(255,110,40,0)"); g.fillStyle = gl; g.fillRect(0, 0, W, H);
      if (T < 7) { paint(oldM, p1, 1, heat * (T < 1.4 ? 1 : .3)); if (p2 > 0) paint(newM, p2, -1, 0); bg.putImageData(img, 0, 0); }
      balloons.forEach((q) => { if (q.rest < 0) balloon(g, q, dt, t); });
      g.drawImage(buf, b.x, b.y, b.w, b.h);
      if (T > 1.3 && T < 5) for (let k = 0; k < 90; k++) {
        const i = Math.floor(Math.random() * noise.length), second = Math.random() < .5, e = second ? p2 - noise[i] : noise[i] - p1;
        if ((second ? newM : oldM)[i] && e > 0 && e < .05 && embers.length < 260) embers.push({ x: b.x + (i % BW) / BW * b.w, y: b.y + (i / BW) / BH * b.h, vx: rand(-16, 16), vy: rand(-90, -25), l: rand(.7, 2), m: 2, r: rand(.8, 2.4) });
      }
      g.globalCompositeOperation = "lighter";
      embers = embers.filter((q) => (q.l -= dt) > 0);
      embers.forEach((q) => { q.x += (q.vx + Math.sin(t * 3 + q.y * .03) * 22) * dt; q.y += q.vy * dt; g.fillStyle = "rgba(255," + Math.round(90 + 90 * q.l / q.m) + ",50," + Math.min(1, q.l) + ")"; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); });
      g.globalCompositeOperation = "source-over";
      balloons.forEach((q) => { if (q.rest >= 0) balloon(g, q, dt, t); });
      confetti = confetti.filter((q) => q.y < H + 20);
      confetti.forEach((q) => { q.y += q.vy * dt; q.a += q.s * dt; g.save(); g.translate(q.x + Math.sin(t * 1.4 + q.p) * 26, q.y); g.rotate(q.a * .5); g.scale(1, Math.cos(q.a * 1.7)); g.fillStyle = q.c; g.fillRect(-q.w / 2, -q.h / 2, q.w, q.h); g.restore(); });
      if (T >= 0) { const was = T; T += dt; if (was < 4.2 && T >= 4.2) { line.textContent = say(C.ageMoment.after); party(); gsap.from(line, { opacity: 0, scale: 1.08, duration: 1.2, ease: "power2.out" }); } if (was < 4.2 && T >= 4.2) waiting.classList.remove("on"); if (was < 7 && T >= 7) more.classList.add("on"); }
      else if (hold > 0 && (hold -= dt) <= 0) T = 0;
      return !calm;
    }
    function balloon(g, q, dt, t) {
      const gap = q.y - q.rest; q.y -= Math.min(q.v, Math.max(0, gap) * .9) * dt; if (q.y < -300) return;
      const x = q.x + Math.sin(t * .7 + q.p) * 11, y = q.y + (q.rest >= 0 ? Math.sin(t * .9 + q.p) * 7 : 0), h = q.w * 1.3;
      g.strokeStyle = "rgba(243,228,207,.4)"; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y + h * .96); g.bezierCurveTo(x + 9 * Math.sin(t + q.p), y + h * 1.35, x - 10, y + h * 1.6, x + 4 * Math.sin(t * .8), y + h * 2.1); g.stroke();
      g.save(); g.translate(x, y + h * .5); g.rotate(Math.sin(t * .7 + q.p) * .06); g.drawImage(q.s, -q.w / 2, -h / 2, q.w, h); g.restore();
    }
    function play() { T = -1; hold = 2; waiting.classList.add("on"); embers = []; confetti = []; balloons = []; line.textContent = say(C.ageMoment.before); more.classList.remove("on"); lp.wake(); }
    line.textContent = say(calm ? C.ageMoment.after : C.ageMoment.before);
    const lp = loop(sec, draw);
    document.fonts.load('400px "Gilda Display"', "0123456789").catch(() => {}).then(() => {
      oldM = mask(String(calm ? age : age - 1)); newM = mask(String(age)); cv.onsize = () => lp.wake(); lp.wake();
    });
    if (!calm) { ScrollTrigger.create({ trigger: sec, start: "top 35%", once: true, onEnter: play }); again.addEventListener("click", play); } else more.classList.add("on");
    $("#ageGo").addEventListener("click", () => { const y = sec.getBoundingClientRect().bottom + scrollY - Math.min(110, innerWidth * .07); if (glide) glide.scrollTo(y, { duration: 1.6 }); else scrollTo(0, y); });
  })();

  /* ---------- Full-screen photo player ---------- */
  const player = (function () {
    const dlg = $("#player"), stage = $(".player-stage"), glow = $(".player-glow"), bar = $(".player-bar i"), tog = $("#pToggle"), HOLD = 3.6;
    let list = [], at = 0, playing = !calm, tween = null, ticket = 0;
    const label = () => { tog.setAttribute("aria-label", playing ? "Pause" : "Play"); tog.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (playing ? "M8 5v14M16 5v14" : "M8 5v14l11-7z") + '"/></svg>'; };
    async function show(i) {
      at = (i + list.length) % list.length; const mine = ++ticket; if (tween) tween.kill(); bar.style.transform = "scaleX(0)"; $("#pCount").textContent = at + 1 + " of " + list.length;
      const img = new Image(); img.alt = say("Photo " + (at + 1) + " of {nick}"); img.draggable = false; img.src = "photos/" + list[at];
      try { await img.decode(); } catch (e) { /* show it anyway */ }
      if (mine !== ticket || !dlg.open) return;
      const old = $$("img", stage); stage.appendChild(img); glow.src = "photos/small/" + list[at];
      if (calm) old.forEach((o) => o.remove());
      else { gsap.fromTo(img, { opacity: 0, scale: .985 }, { opacity: 1, duration: .5, ease: "power1.out" }); gsap.to(img, { scale: 1.035, duration: HOLD + .8, ease: "none" }); if (old.length) gsap.to(old, { opacity: 0, duration: .4, onComplete: () => old.forEach((o) => { gsap.killTweensOf(o); o.remove(); }) }); }
      new Image().src = "photos/" + list[(at + 1) % list.length]; if (playing) run();
    }
    const run = () => { tween = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: HOLD, ease: "none", onComplete: () => show(at + 1) }); };
    const toggle = () => { playing = !playing; label(); if (tween) tween.kill(); if (playing) run(); else bar.style.transform = "scaleX(0)"; };
    const step = (n) => show(at + n);
    $("#pPrev").addEventListener("click", () => step(-1)); $("#pNext").addEventListener("click", () => step(1)); tog.addEventListener("click", toggle); $("#pClose").addEventListener("click", () => dlg.close());
    let sx = 0, sy = 0; stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; stage.setPointerCapture(e.pointerId); });
    stage.addEventListener("pointerup", (e) => { const dx = e.clientX - sx, dy = e.clientY - sy, big = Math.abs(dx) > Math.abs(dy) ? dx : dy; if (Math.abs(big) < 34) toggle(); else step(big < 0 ? 1 : -1); });
    dlg.addEventListener("keydown", (e) => { if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); step(-1); } });
    dlg.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
    dlg.addEventListener("close", () => { if (glide) glide.start(); ticket++; if (tween) tween.kill(); $$("img", stage).forEach((o) => { gsap.killTweensOf(o); o.remove(); }); });
    return { open(photos, i) { list = photos; playing = !calm; label(); if (glide) glide.stop(); dlg.showModal(); show(i); } };
  })();

  /* ---------- 3. Photo ribbon: one long line of photos that loops the loop ---------- */
  (function () {
    const box = $("#loop"), list = Array.isArray(C.ribbon.photos) ? C.ribbon.photos : (C.reel || {}).photos || [], NS = "http://www.w3.org/2000/svg", ASPECT = .74, STEP = 8;
    if (!list.length) { box.remove(); return; }
    const svg = document.createElementNS(NS, "svg"); svg.setAttribute("aria-hidden", "true"); box.appendChild(svg);
    let total = 0, moved = false;
    const tiles = list.map((name, i) => {
      const b = make("button", "tile"), f = make("span"), inf = INFO[name], wide = inf && inf.w / inf.h > 1.25 ? 1.8 : 1;
      b.type = "button"; b.tabIndex = -1; b.setAttribute("aria-label", "Open photo " + (i + 1) + " of " + list.length); b.appendChild(f); box.appendChild(b);
      b.addEventListener("click", () => { if (!moved) player.open(list, i); });
      const t = { b, f, name, wide, at: total + wide / 2, on: null, z: 0 }; total += wide; return t;
    });
    new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); tiles.forEach((t) => photo(t.f, t.name, { now: true, tiny: true, alt: "" })); } }, { rootMargin: "150% 0px" }).observe(box);
    let table = [], units = 0, th = 0, tw = 0, off = 0, v = 0, push = 0, drag = null, ring = 1;
    function size() {
      const W = box.clientWidth, H = box.clientHeight, small = innerWidth <= 860; if (!W || !H) return;
      th = small ? clamp(Math.min(W * .2, H * .17), 62, 130) : clamp(Math.min(W * .088, H * .165), 84, 190); tw = th * ASPECT; const a = th * 1.4;
      const p = (x, y) => (x * W).toFixed(1) + " " + (y * H).toFixed(1);
      const d = small
        ? "M" + -a + " " + .78 * H + "C" + p(.1, .9) + " " + p(.3, .98) + " " + p(.55, .86) + "C" + p(1.02, .62) + " " + p(.96, .08) + " " + p(.52, .09) + "C" + p(.06, .1) + " " + p(0, .62) + " " + p(.42, .85) + "C" + p(.6, .95) + " " + p(.85, .92) + " " + (W + a) + " " + .74 * H
        : "M" + -a + " " + .78 * H + "C" + p(.16, .93) + " " + p(.4, .985) + " " + p(.6, .84) + "C" + p(.855, .655) + " " + p(.9, .11) + " " + p(.68, .1) + "C" + p(.45, .09) + " " + p(.42, .6) + " " + p(.63, .8) + "C" + p(.75, .915) + " " + p(.88, .84) + " " + (W + a) + " " + .62 * H;
      const rib = th * .13, line = (w, c, o) => '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + w + '" opacity="' + (o || 1) + '"/>';
      svg.innerHTML = '<defs><linearGradient id="satin" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="' + W + '" y2="' + H * .3 + '" spreadMethod="reflect"><stop offset="0" stop-color="#6e1023"/><stop offset=".3" stop-color="#b8465a"/><stop offset=".5" stop-color="#7a1429"/><stop offset=".75" stop-color="#cf6a78"/><stop offset="1" stop-color="#6e1023"/></linearGradient></defs>' + line(rib + 3, "#d9b36c") + line(rib, "url(#satin)");
      // Walk along the path. An upright photo needs more room where the path runs up or down.
      const path = $("path", svg), L = path.getTotalLength(); table = []; units = 0; let prev = path.getPointAtLength(0), topS = 0, topY = 1e9;
      for (let s = 0; s <= L; s += STEP) {
        const q = path.getPointAtLength(Math.min(L, s + STEP)), dx = q.x - prev.x, dy = q.y - prev.y, m = Math.hypot(dx, dy) || 1, c = Math.abs(dx / m), n = Math.abs(dy / m);
        table.push({ u: units, x: prev.x, y: prev.y, r: dy / m * 24 * (dx < 0 ? -1 : 1) }); if (prev.y < topY) { topY = prev.y; topS = table.length; }
        units += m * Math.pow(Math.pow(c / tw, 3) + Math.pow(n / th, 3), 1 / 3) / 1.1; prev = q;
      }
      ring = table[topS] ? table[topS].u : units / 2;
      // soften the tilt so it never jumps
      const k = Math.round(th * .7 / STEP), raw = table.map((t) => t.r); table.forEach((t, i) => { let s = 0, n = 0; for (let j = Math.max(0, i - k); j <= Math.min(raw.length - 1, i + k); j++) { s += raw[j]; n++; } t.r = s / n; });
      tiles.forEach((t) => { t.w = tw * t.wide; t.b.style.width = t.w + "px"; t.b.style.height = th + "px"; });
      place();
    }
    function place() {
      if (!table.length) return; const span = Math.max(total, units + 2);
      tiles.forEach((t) => {
        const u = (((t.at + off) % span) + span) % span, on = u < units;
        if (on !== t.on) { t.on = on; t.b.style.visibility = on ? "visible" : "hidden"; } if (!on) return;
        let lo = 0, hi = table.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; table[m].u <= u ? (lo = m) : (hi = m); }
        const A = table[lo], B = table[hi], k = clamp((u - A.u) / (B.u - A.u || 1), 0, 1);
        t.b.style.transform = "translate3d(" + (mix(A.x, B.x, k) - t.w / 2).toFixed(2) + "px," + (mix(A.y, B.y, k) - th / 2).toFixed(2) + "px,0) rotate(" + mix(A.r, B.r, k).toFixed(2) + "deg)";
        const z = u > ring ? 2 : 1; if (z !== t.z) { t.z = z; t.b.style.zIndex = z; }
      });
    }
    new ResizeObserver(size).observe(box);
    const lp = loop(box, (dt) => { push *= Math.exp(-3 * dt); if (!drag) { v *= Math.exp(-2.2 * dt); off += ((calm ? 0 : .5) + push + v) * dt; } place(); return !calm || !!drag || Math.abs(v) > .02; });
    if (!calm) ScrollTrigger.create({ trigger: box, start: "top bottom", end: "bottom top", onUpdate: (t) => { push = clamp(Math.abs(t.getVelocity()) / 900, 0, 3); } });
    box.addEventListener("pointerdown", (e) => { moved = false; v = 0; drag = { x: e.clientX, x0: e.clientX, t: performance.now(), on: false }; lp.wake(); });
    box.addEventListener("pointermove", (e) => {
      if (!drag) return; if (!drag.on) { if (Math.abs(e.clientX - drag.x0) < 7) return; drag.on = moved = true; box.setPointerCapture(e.pointerId); }
      const now = performance.now(), d = (e.clientX - drag.x) / (tw * 1.1); off += d; v = clamp(d / Math.max(.008, (now - drag.t) / 1000), -12, 12); drag.x = e.clientX; drag.t = now;
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((n) => box.addEventListener(n, () => { if (drag) { drag = null; lp.wake(); setTimeout(() => (moved = false), 60); } }));
  })();

  /* ---------- 4. Polaroid wall ---------- */
  (function () {
    const wall = $("#polaroids"), P = C.polaroids, tilt = [-5, 3.5, -2.5, 5, -3.5, 4, -4.5, 2.5, -3, 5.5], drop = [0, 26, 6, 32, 10, 14, -8, 24, 0, 18];
    const cards = P.photos.map((p, i) => {
      const w = make("div", "pola"), c = make("div", "pola-card"), f = make("div", "pola-photo"); w.style.setProperty("--r", tilt[i % 10] + "deg"); w.style.setProperty("--y", drop[i % 10] + "px");
      photo(f, p.photo, { alt: say(p.caption) }); c.append(f, make("p", "", say(p.caption))); w.appendChild(c); wall.appendChild(w); return w;
    });
    const dlg = $("#note"), wing = '<path d="M50 46C40 14 8 4 5 22c-2 13 16 25 45 24z" fill="FILL"/><path d="M50 46C24 46 14 62 23 74c9 10 24-6 27-28z" fill="DARK"/><path d="M44 40C34 24 18 17 14 24M43 50c-9 4-14 12-13 18" fill="none" stroke="#fff3d6" stroke-width="1.600" opacity=".8"/>';
    const tones = [["#e6bd72", "#b27a33"], ["#f6e3c8", "#d79a8e"], ["#e79a95", "#b34a5b"]], spots = [1, Math.floor(cards.length / 2) + 1, cards.length - 1];
    P.notes.slice(0, 3).forEach((txt, i) => {
      const b = make("button", "butterfly"), w = wing.replace("FILL", tones[i][0]).replace("DARK", tones[i][1]); b.type = "button"; b.setAttribute("aria-label", "Open secret note " + (i + 1));
      b.innerHTML = '<svg viewBox="0 0 100 90"><g class="wing">' + w + '</g><g transform="matrix(-1 0 0 1 100 0)"><g class="wing">' + w + '</g></g><path d="M50 30v34" stroke="#3b0714" stroke-width="4.500" stroke-linecap="round"/><path d="M50 31c-2-9-7-13-12-14M50 31c2-9 7-13 12-14" fill="none" stroke="#3b0714" stroke-width="1.600"/></svg>';
      const host = cards[spots[i]] || cards[0]; if (!host) return;
      b.style.cssText = ["right:-20px;bottom:15%;rotate:14deg", "left:-22px;bottom:12%;rotate:-16deg", "left:-18px;bottom:16%;rotate:-10deg"][i]; host.appendChild(b);
      if (!calm) gsap.to(b, { x: rand(-7, 7), y: -9, duration: rand(2.2, 3.2), ease: "sine.inOut", yoyo: true, repeat: -1 });
      b.addEventListener("click", () => { $("#noteText").textContent = say(txt); b.classList.add("read"); if (glide) glide.stop(); dlg.showModal(); if (!calm) gsap.fromTo(dlg, { rotateX: -70, opacity: 0, transformPerspective: 900 }, { rotateX: 0, opacity: 1, duration: .7, ease: "power3.out" }); });
    });
    $("#noteClose").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => glide && glide.start());
    if (!calm) cards.forEach((c, i) => gsap.from($(".pola-card", c), { rotation: i % 2 ? 26 : -26, opacity: 0, duration: 2.2, ease: "elastic.out(1,.42)", delay: (i % 5) * .09, scrollTrigger: { trigger: c, start: "top 88%", once: true } }));
    const gar = $("#garland"); let gw = 0;
    const lights = () => {
      const W = document.documentElement.clientWidth; if (W === gw) return; gw = W; const n = Math.max(2, Math.round(W / 420)), s = W / n; let wire = "M0 14", bulbs = "";
      for (let i = 0; i < n; i++) { const x = i * s; wire += "Q" + (x + s / 2) + " 110 " + (x + s) + " 14"; const m = Math.round(s / 48); for (let k = 0; k < m; k++) { const t = (k + .5) / m, bx = x + s * t, y = 14 * (1 - t) * (1 - t) + 220 * t * (1 - t) + 14 * t * t; bulbs += '<g class="bulb" style="animation-delay:' + (-(k * 1.7 + i) % 3.4).toFixed(1) + 's"><circle cx="' + bx + '" cy="' + (y + 10) + '" r="17" fill="url(#gl)"/><path d="M' + bx + " " + y + 'v5" stroke="#1c0309" stroke-width="4"/><circle cx="' + bx + '" cy="' + (y + 10) + '" r="4.500" fill="#fff0c2"/></g>'; } }
      gar.setAttribute("viewBox", "0 0 " + W + " 120"); gar.innerHTML = '<defs><radialGradient id="gl"><stop offset="0" stop-color="#ffcf7d" stop-opacity=".75"/><stop offset="1" stop-color="#ffb050" stop-opacity="0"/></radialGradient></defs><path d="' + wire + '" fill="none" stroke="#1c0309" stroke-width="2"/>' + bulbs;
    };
    lights(); addEventListener("resize", lights);
  })();

  /* ---------- 5. Magazine ---------- */
  (function () {
    const M = C.magazine, book = $("#book"), prev = $("#prev"), next = $("#next"), where = $("#where");
    const page = () => make("div", "page"), full = (n) => { const d = make("div", "page-full"); photo(d, n, { big: true, now: true }); return d; };
    const inner = (title) => { const d = make("div", "page-in"); if (title) d.appendChild(make("h3", "", say(title))); return d; };
    const listOf = (items) => { const l = make("div", "spread-list"); items.forEach((m) => { const d = make("div"); d.append(make("h4", "", say(m.title)), make("p", "", say(m.text))); l.appendChild(d); }); return l; };
    const pages = [], flips = []; let p, d;
    const moments = (M.moments || []).filter((m) => m.photos && m.photos.length), extra = moments.length * 2;
    p = page(); d = full(M.coverPhoto); d.append(make("div", "cover-shade"), make("div", "masthead", say("{nick}"))); { const c = make("div", "cover-lines"); M.coverLines.forEach((l, i) => c.appendChild(make(i ? "p" : "strong", "", say(l)))); c.appendChild(make("p", "", target.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }))); d.appendChild(c); } p.appendChild(d); pages.push(p);
    p = page(); d = inner("In this issue"); if (M.contentsPhoto) { const f = make("div", "contents-photo"); photo(f, M.contentsPhoto, { big: true }); d.appendChild(f); } { const l = make("ul", "contents"); [[M.memoriesTitle, 3], ...(moments.length ? [[M.momentsTitle, 5]] : []), [M.thingsTitle, 5 + extra], [M.letterTitle.replace(/,\s*$/, ""), 7 + extra]].forEach(([t, n]) => { const li = make("li"), b = make("button"); b.type = "button"; b.append(make("span", "", say(t)), make("span", "", n)); b.addEventListener("click", () => go(n)); li.appendChild(b); l.appendChild(li); }); d.appendChild(l); } p.appendChild(d); pages.push(p);
    p = page(); d = full(M.openingPhoto); { const q = make("div", "quote"); q.appendChild(make("p", "", say(M.openingQuote))); d.appendChild(q); } p.appendChild(d); pages.push(p);
    p = page(); d = inner(M.memoriesTitle); d.appendChild(listOf(M.memories)); p.appendChild(d); pages.push(p);
    p = page(); d = make("div", "photo-pair"); M.memoryPhotos.slice(0, 2).forEach((n) => { const f = make("div"); photo(f, n, { big: true }); d.appendChild(f); }); p.appendChild(d); pages.push(p);
    // beautiful moments: a whole-page photo beside a page of words, changing sides each time
    moments.forEach((m, i) => {
      p = page(); d = make("div", "page-full"); photo(d, m.photos[0], { big: true }); if (!i) { const q = make("div", "quote"); q.appendChild(make("p", "", say(M.momentsTitle))); d.appendChild(q); } p.appendChild(d); pages.push(p);
      p = page(); d = inner(m.title); d.classList.add("moment"); if (i % 2) { d.classList.add("wine"); flips.push(pages.length - 1); } d.appendChild(make("p", "", say(m.text)));
      const more = m.photos.slice(1, 3), box = make("div", "moment-photos"); if (more.some((n) => { const k = PHOTO_INFO[n]; return k && k.w > k.h; })) box.classList.add("rows");
      more.forEach((n) => { const f = make("div"); photo(f, n); box.appendChild(f); }); if (more.length) d.appendChild(box); p.appendChild(d); pages.push(p);
    });
    p = page(); d = inner(M.thingsTitle); d.appendChild(listOf(M.things)); p.appendChild(d); pages.push(p);
    p = page(); p.appendChild(full(M.thingsPhoto)); pages.push(p);
    p = page(); d = inner(M.letterTitle); d.classList.add("letter"); d.tabIndex = 0; M.letter.forEach((t) => d.appendChild(make("p", "", say(t)))); { const s = make("div", "hand"); s.append(say(M.letterSignoff), make("br"), say("{from}")); d.appendChild(s); } p.appendChild(d); pages.push(p);
    p = page(); p.appendChild(full(M.letterPhoto)); pages.push(p);
    p = page(); d = make("div", "back-cover"); d.append(make("b", "", say(M.backCover ? "{age}" : "")), make("p", "", say(M.backCover))); if (!C.showAge) $("b", d).textContent = say("{nick}")[0]; p.appendChild(d); pages.push(p);

    let single = null, turnedRound = false, sheets = [], at = 0, busy = 0;  // at = number of sheets turned
    function build() {
      const s = innerWidth < 900; if (s === single) return;
      const first = single == null ? 0 : single ? at : Math.max(0, at * 2 - 1); single = s; book.classList.toggle("single", s); book.textContent = ""; sheets = [];
      if (s === turnedRound) { flips.forEach((n) => pages.splice(n, 2, pages[n + 1], pages[n])); turnedRound = !s; } // side by side they swap, on a phone the photo always comes first
      for (let i = 0; i < pages.length; i += s ? 1 : 2) { const sh = make("div", "sheet"), f = make("div", "side recto"), b = make("div", "side back"); f.appendChild(pages[i]); if (!s) b.appendChild(pages[i + 1]); sh.append(f, b); book.appendChild(sh); sheets.push(sh); }
      at = s ? first : Math.ceil(first / 2); show();
    }
    const last = () => (single ? sheets.length - 1 : sheets.length);
    function show(moving) {
      const rank = (i) => (i < at ? i + 1 : sheets.length - i);
      // only the sheets around the open page are drawn, so a thick magazine stays light
      const near = (i) => i >= at - 2 && i <= at + 1, settle = () => sheets.forEach((s, i) => { s.style.zIndex = rank(i); s.classList.toggle("far", !near(i)); });
      sheets.forEach((s, i) => { s.classList.toggle("turned", i < at); s.style.zIndex = i === moving ? sheets.length + 2 : rank(i); if (near(i)) s.classList.remove("far"); });
      clearTimeout(busy); if (moving != null) busy = setTimeout(settle, 1100); else settle();
      pages.forEach((p, i) => { p.inert = !(single ? i === at : i === at * 2 || i === at * 2 - 1); });
      book.classList.toggle("at-start", at === 0); book.classList.toggle("at-end", at === last()); prev.disabled = at === 0; next.disabled = at === last();
      where.textContent = at === 0 ? "Cover" : at === last() ? "Back cover" : single ? "Page " + at : "Pages " + (at * 2 - 1) + " and " + at * 2;
    }
    function step(n) { const to = clamp(at + n, 0, last()); if (to === at) return; const moving = n > 0 ? at : to; at = to; show(moving); }
    function go(n) { const to = single ? n : Math.ceil(n / 2); (function hop() { if (at === to) return; step(to > at ? 1 : -1); setTimeout(hop, calm ? 0 : 230); })(); }
    prev.addEventListener("click", () => step(-1)); next.addEventListener("click", () => step(1));
    let sx = null, moved = false;
    const space = $(".book-space");
    space.addEventListener("pointerdown", (e) => { sx = e.clientX; moved = false; });
    const end = (x) => { if (sx == null) return; const dx = x - sx; sx = null; if (Math.abs(dx) > 38) { moved = true; step(dx < 0 ? 1 : -1); } };
    addEventListener("pointerup", (e) => end(e.clientX));
    space.addEventListener("pointercancel", () => (sx = null));
    book.addEventListener("click", (e) => { if (moved || e.target.closest("button")) return; if (String(getSelection())) return; const b = book.getBoundingClientRect(); step(at === 0 ? 1 : e.clientX > b.left + b.width / 2 ? 1 : -1); });
    let near = false; new IntersectionObserver((e) => (near = e[0].isIntersecting), { threshold: .5 }).observe(book);
    addEventListener("keydown", (e) => { if (!near || $("#note").open) return; if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); });
    build(); addEventListener("resize", build);
  })();

  /* ---------- 6. One photo becomes the sun, the others orbit around it ---------- */
  (function () {
    const Z = C.zoom, sec = $("#zoom"), el = $("#space"), title = $(".zoom-title"), end = $(".zoom-end"), cv = canvasOf(el, innerWidth < 700 ? 2 : 1.5), g = cv.g, TAU = 6.2832;
    const names = Z.photos.slice(0, 16), INNER = Math.round(names.length / 3), order = [Z.mainPhoto, ...names], GOLD = "#f3cd86";
    let W = 1, H = 1, big = null, paint = null, prog = calm ? 1 : 0, spin = 0, push = 0, sun = { x: 0, y: 0, r: 1 }, rings = [], sky = null, shade = null, blur = null, lp = null, drag = null, moved = false, over = -1, star = null, wait = 1.2;
    const balls = names.map((name, i) => { const ring = i < INNER ? 0 : 1, n = ring ? names.length - INNER : INNER, j = ring ? i - INNER : i; return { name, i, ring, a: j / n * TAU + (ring ? 0 : TAU / 2 / Math.max(1, names.length - INNER)), img: null, pic: null, x: 0, y: 0, r: 0, up: 0, z: 0 }; });
    const spot = (stops) => { const c = blank(256, 256), k = c.getContext("2d"), q = k.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, s]) => q.addColorStop(o, s)); k.fillStyle = q; k.fillRect(0, 0, 256, 256); return c; };
    const glow = spot([[0, "rgba(255,226,160,.95)"], [.3, "rgba(255,170,84,.5)"], [.6, "rgba(244,96,92,.15)"], [1, "rgba(200,40,120,0)"]]);
    // a halo of many faint beams, drawn small and shown large, so that no beam has a hard edge
    const rays = (() => { const c = blank(220, 220), k = c.getContext("2d"); k.translate(110, 110); k.globalCompositeOperation = "lighter"; for (let i = 0; i < 150; i++) { const q = k.createRadialGradient(0, 0, 26, 0, 0, rand(62, 108)), w = rand(.03, .13), a = rand(0, TAU); q.addColorStop(0, "rgba(255,206,132,.1)"); q.addColorStop(1, "rgba(255,150,96,0)"); k.fillStyle = q; k.beginPath(); k.moveTo(0, 0); k.arc(0, 0, 110, a - w, a + w); k.fill(); } return c; })();
    const mote = spot([[0, "rgba(255,246,222,1)"], [.16, "rgba(255,222,154,.8)"], [.42, "rgba(255,178,96,.2)"], [1, "rgba(255,150,80,0)"]]), DUST = Array.from({ length: 30 }, (_, i) => ({ o: rand(-1, 1), s: rand(.5, 1.25), p: rand(0, TAU), j: (i + rand(0, .8)) / 30 }));
    const twinkle = Array.from({ length: 34 }, () => ({ x: Math.random(), y: Math.random(), s: rand(1, 2.4), p: rand(0, TAU), v: rand(.8, 2.4) }));

    function face(I, w, h, near) { // cover the shape, move closer to the face, never past its edges
      const m = crop(I, w, h), f = I.face, z = Math.max(1, Math.min(near, m.vw / ((f[2] - f[0]) * 1.12), m.vh / ((f[3] - f[1]) * 1.12))), vw = m.vw / z, vh = m.vh / z, t = clamp((z - 1) * 4, 0, 1);
      return { vw, vh, x: mix(m.x, clamp((f[0] + f[2]) / 2 - vw / 2, 0, 1 - vw), t), y: mix(m.y, clamp((f[1] + f[3]) / 2 - vh / 2, 0, 1 - vh), t) };
    }
    function build(b) { // each planet is drawn once, then only moved
      if (!b.img || b.size < 2) return; const R = b.size * 1.25, d = cv.d, c = blank(R * 2.5 * d, R * 2.5 * d), k = c.getContext("2d"); k.scale(d, d); k.translate(R * 1.25, R * 1.25);
      k.globalAlpha = .8; k.drawImage(glow, -R * 1.25, -R * 1.25, R * 2.5, R * 2.5); k.globalAlpha = 1; const box = (s, q) => { k.beginPath(); k.roundRect(-s, -s, s * 2, s * 2, q); }; box(R * .9, R * .07); k.fillStyle = "#fff6e2"; k.fill();
      const I = INFO[b.name] || { w: b.img.naturalWidth, h: b.img.naturalHeight, face: [.3, .2, .7, .6] }, m = face(I, 1, 1, 1.7), nw = b.img.naturalWidth, nh = b.img.naturalHeight, r = R * .855;
      k.save(); box(r, R * .03); k.clip(); k.imageSmoothingQuality = "high"; k.drawImage(b.img, m.x * nw, m.y * nh, m.vw * nw, m.vh * nh, -r, -r, r * 2, r * 2);
      const q = k.createRadialGradient(-r * .3, -r * .4, r * .3, 0, 0, r * 1.45); q.addColorStop(0, "rgba(255,240,210,.12)"); q.addColorStop(.7, "rgba(40,6,40,0)"); q.addColorStop(1, "rgba(40,6,40,.28)"); k.fillStyle = q; k.fillRect(-r, -r, r * 2, r * 2); k.restore();
      k.lineWidth = Math.max(1.5, R * .035); k.strokeStyle = GOLD; box(R * .9, R * .07); k.stroke(); b.pic = c; b.full = R * 2.5 / R;
    }
    function size() {
      W = cv.w; H = cv.h; const wide = W > H, y = H * .45;
      sun = { x: W / 2, y, r: wide ? Math.min(H * .182, W * .15) : Math.min(W * .235, H * .15) }; const p = wide ? Math.min(H * .074, W * .047) : Math.min(W * .086, H * .051);
      rings = wide ? [{ rx: Math.min(W * .275, H * .56), ry: H * .238, t: -.12, v: .22 }, { rx: Math.min(W * .425, H * .95), ry: H * .345, t: -.12, v: .22 }] : [{ rx: W * .31, ry: H * .19, t: -.12, v: .22 }, { rx: W * .4, ry: H * .347, t: -.12, v: .22 }];
      shade = g.createLinearGradient(0, H * .6, 0, H); shade.addColorStop(0, "rgba(18,4,20,0)"); shade.addColorStop(.6, "rgba(18,4,20,.66)"); shade.addColorStop(1, "rgba(18,4,20,.84)");
      sky = blank(W * cv.d, H * cv.d); const k = sky.getContext("2d"); k.scale(cv.d, cv.d); for (let i = 0; i < W * H / 3600; i++) { k.globalAlpha = rand(.15, .85); k.fillStyle = ["#fff", "#ffe2b0", "#ffc4d6"][i % 3]; k.beginPath(); k.arc(rand(0, W), rand(0, H), rand(.3, 1.25), 0, TAU); k.fill(); }
      balls.forEach((b) => { b.size = p * (b.ring ? 1 : .86); build(b); }); sec.style.setProperty("--end", H * (wide ? .935 : .93) + "px"); soften(); if (lp) lp.wake();
    }
    function soften() { // a tall photo on a wide screen is shown whole, with a soft blurred copy of itself behind it
      blur = null; if (!big || big.width / big.height * 1.3 > W / H) return;
      const a = blank(40, 40 * H / W), b = blank(480, 480 * H / W), k = b.getContext("2d"), m = face({ w: big.width, h: big.height, face: (INFO[Z.mainPhoto] || {}).face || [.3, .2, .7, .6] }, W, H, 1);
      a.getContext("2d").drawImage(big, m.x * big.width, m.y * big.height, m.vw * big.width, m.vh * big.height, 0, 0, a.width, a.height);
      k.imageSmoothingQuality = "high"; k.filter = "blur(16px)"; k.drawImage(a, -30, -30, b.width + 60, b.height + 60); k.filter = "none"; k.fillStyle = "rgba(62,14,58,.74)"; k.fillRect(0, 0, b.width, b.height); blur = b;
    }
    const place = (o, a, k) => { const x = Math.cos(a) * o.rx * k, y = Math.sin(a) * o.ry * k, c = Math.cos(o.t), s = Math.sin(o.t); return [sun.x + x * c - y * s, sun.y + x * s + y * c]; };

    function draw(dt, t) {
      push *= Math.exp(-1.7 * dt); if (!calm && !(drag && drag.on)) spin += (1 + push) * dt;
      const e = 1 - Math.pow(1 - clamp(prog / .66, 0, 1), 1.7), out = smooth(.3, .85, prog), I = INFO[Z.mainPhoto] || { w: 1, h: 1, face: [.3, .2, .7, .6] };
      g.setTransform(cv.d, 0, 0, cv.d, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H);
      if (blur && e < .6) { g.globalAlpha = 1 - smooth(0, .6, e); g.drawImage(blur, 0, 0, W, H); g.globalAlpha = 1; }
      if (e > .01) {
        g.globalAlpha = smooth(0, .3, e); g.drawImage(sky, 0, 0, W, H); g.globalCompositeOperation = "lighter";
        twinkle.forEach((o) => { const s = o.s * 5, x = o.x * W, y = o.y * H; g.globalAlpha = Math.pow(.5 + .5 * Math.sin(t * o.v + o.p), 3) * .9; g.drawImage(glow, x - s, y - s, s * 2, s * 2); });
        // now and then a shooting star
        if (!calm && (wait -= dt) < 0 && !star) star = { x: rand(.1, .9) * W, y: rand(0, .3) * H, d: Math.random() < .5 ? -1 : 1, l: 0 };
        if (star) { star.l += dt * 1.3; const x = star.x + star.d * star.l * W * .5, y = star.y + star.l * H * .4, q = g.createLinearGradient(x, y, x - star.d * W * .13, y - H * .1); q.addColorStop(0, "rgba(255,244,214,.95)"); q.addColorStop(1, "rgba(255,200,140,0)"); g.globalAlpha = Math.sin(Math.min(1, star.l) * Math.PI); g.strokeStyle = q; g.lineWidth = 2.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - star.d * W * .13, y - H * .1); g.stroke(); if (star.l >= 1) { star = null; wait = rand(1.4, 3.6); } }
        const R = sun.r * (3.1 + .14 * Math.sin(t * 1.7)); g.globalAlpha = e * .85; g.drawImage(glow, sun.x - R, sun.y - R, R * 2, R * 2);
        g.globalAlpha = out * .8; g.save(); g.translate(sun.x, sun.y); g.rotate(t * .07); const q = sun.r * 2.7; g.drawImage(rays, -q, -q, q * 2, q * 2); g.rotate(-t * .16); g.globalAlpha = out * .55; g.drawImage(rays, -q * .9, -q * .9, q * 1.8, q * 1.8); g.restore();
        g.strokeStyle = GOLD; g.lineWidth = 1; rings.forEach((o) => { g.globalAlpha = out * .22; g.beginPath(); g.ellipse(sun.x, sun.y, o.rx * out, o.ry * out, o.t, 0, TAU); g.stroke(); });
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
      }
      balls.forEach((b) => {
        const o = rings[b.ring], k = smooth(.24 + b.i * .014, .7 + b.i * .014, prog), a = b.a + spin * o.v + (1 - k) * 2.6 * Math.sign(o.v), near = (Math.sin(a) + 1) / 2;
        b.k = k; b.now = a; b.z = Math.sin(a); [b.x, b.y] = place(o, a, k); b.up += ((b.i === over ? 1 : 0) - b.up) * (1 - Math.exp(-10 * dt)); b.r = b.size * mix(.78, 1.07, near) * k * (1 + b.up * .35); b.near = near;
      });
      const tail = (b) => { // a comet trail of gold dust along the orbit: close and bright at the photo, loose and faint at the end
        if (b.k < .01 || !b.pic) return; const o = rings[b.ring], long = -Math.sign(o.v) * (.5 + Math.min(.45, Math.abs(push) * .08)), m = Math.min(1, b.k) * mix(.4, 1, b.near);
        g.globalCompositeOperation = "lighter";
        for (let j = 0; j < 18; j++) { const u = j / 18, n = place(o, b.now + long * u, b.k), s = b.r * .5 * (1 - u) + 1.5; g.globalAlpha = m * .5 * (1 - u) * (1 - u); g.drawImage(mote, n[0] - s, n[1] - s, s * 2, s * 2); }
        DUST.forEach((q) => { const n = place(o, b.now + long * q.j * 1.1, b.k * (1 + q.o * .055 * (.3 + q.j))), s = b.r * .11 * q.s + 2; g.globalAlpha = m * (1 - q.j * q.j) * (.55 + .45 * Math.sin(t * 2.6 + q.p + b.i)); g.drawImage(mote, n[0] - s, n[1] - s, s * 2, s * 2); });
      };
      const planet = (b, show) => {
        if (b.k < .01 || !b.pic || show < .01) return;
        g.globalCompositeOperation = "source-over"; g.globalAlpha = show * Math.min(1, b.k * 1.6); const s = b.r * b.full; g.drawImage(b.pic, b.x - s / 2, b.y - s / 2, s, s); g.globalAlpha = 1;
      };
      const line = balls.slice().sort((a, b) => a.z - b.z); line.forEach(tail); line.forEach((b) => { if (b.z < 0 || b.k < .99) planet(b, 1); }); // they come out from behind the sun
      if (big) {
        const D = sun.r * 2, h0 = blur ? H * .86 : H, w0 = blur ? h0 * big.width / big.height : W, w = mix(w0, D, e), h = mix(h0, D, e), x = mix(blur ? W * .66 - w0 / 2 : 0, sun.x - sun.r, e), y = mix((H - h0) / 2, sun.y - sun.r, e), r = Math.max(blur ? 12 : 0, Math.min(w, h) / 2 * smooth(0, .8, e));
        const m = face(I, w, h, 1), sx = w / (m.vw * big.width), sy = h / (m.vh * big.height); paint = paint || g.createPattern(big, "no-repeat"); paint.setTransform(new DOMMatrix([sx, 0, 0, sy, x - m.x * big.width * sx, y - m.y * big.height * sy])); g.fillStyle = paint;
        g.beginPath(); if (r < 1) g.rect(x, y, w, h); else { g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); } g.fill();
        if (e > .4 || blur) { g.globalAlpha = blur ? 1 : smooth(.4, .9, e); g.strokeStyle = "#ffe6b0"; g.lineWidth = Math.max(2.5, sun.r * .03); g.stroke(); g.globalAlpha = 1; }
      }
      line.forEach((b) => { if (b.z >= 0) planet(b, b.k < .99 ? smooth(.78, .99, b.k) : 1); });
      const words = calm ? 0 : 1 - smooth(.03, .26, prog); // a soft shade so the title is easy to read
      if (words > .01 && !blur) { g.globalAlpha = words; g.fillStyle = shade; g.fillRect(0, H * .55, W, H * .45 + 1); g.globalAlpha = 1; }
      title.style.opacity = words; end.style.opacity = smooth(.72, .92, prog);
      return !calm;
    }
    cv.onsize = size; lp = loop(sec, draw); size();
    const load = async (src) => { const m = new Image(); m.src = "photos/" + src; await m.decode(); return m; }, pause = (n) => new Promise((r) => setTimeout(r, n));
    (async function () { // ready long before anyone gets here
      try { big = await createImageBitmap(await load(Z.mainPhoto)); soften(); } catch (e) {} lp.wake();
      for (const b of balls) { while (document.documentElement.classList.contains("closed") && $("#lift") && $("#lift").hidden) await pause(150); try { b.img = await load("small/" + b.name); build(b); } catch (e) {} lp.wake(); await pause(60); }
      if (calm) return; for (const v of [.05, .2, .45, .7, 1]) { if (document.documentElement.classList.contains("locked") || sec.getBoundingClientRect().top < innerHeight * 1.05) break; const was = prog; prog = v; draw(0, 1); prog = was; await pause(120); }
    })();
    if (!calm) ScrollTrigger.create({ trigger: sec, start: "top top", end: "bottom bottom", onUpdate: (s) => { prog = s.progress; push = clamp(push + Math.abs(s.getVelocity()) / 2600, -9, 9); }, onRefresh: (s) => { prog = s.progress; } });
    // spin it with a finger or the mouse, tap a photo to open it
    const at = (e) => { const b = el.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const hit = (e) => { if (prog < .7) return -1; const [x, y] = at(e), s = balls.slice().sort((a, b) => b.z - a.z), on = (b) => Math.max(Math.abs(x - b.x), Math.abs(y - b.y)) < b.r * .9; const f = s.find((b) => b.z >= 0 && on(b)); if (f) return f.i + 1; if (Math.hypot(x - sun.x, y - sun.y) < sun.r) return 0; const k = s.find(on); return k ? k.i + 1 : -1; };
    el.addEventListener("pointerdown", (e) => { drag = { x: e.clientX, on: false }; moved = false; });
    addEventListener("pointermove", (e) => { if (!drag) return; const dx = e.clientX - drag.x; if (!drag.on && Math.abs(dx) < 7) return; drag.on = moved = true; drag.x = e.clientX; spin += dx * .012; push = clamp(dx * .6, -9, 9); });
    ["pointerup", "pointercancel"].forEach((n) => addEventListener(n, () => { drag = null; }));
    el.addEventListener("click", (e) => { if (moved) return; const i = hit(e); if (i >= 0) player.open(order, i); });
    el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; const i = hit(e); over = i - 1; el.style.cursor = i >= 0 ? "pointer" : ""; });
    el.addEventListener("pointerleave", () => { over = -1; });
  })();

  /* ---------- 6b. Fly through every photo, then they gather into one heart ---------- */
  if (!C.reel || C.reel.show === false || !C.reel.photos.length) $("#reel").remove();
  else (function () {
    const list = C.reel.photos, N = list.length, sec = $("#reel"), el = $("#sky"), hello = $("#skyHello"), words = $("#skyWords"), cv = canvasOf(el, innerWidth < 700 ? 2 : 1.5), g = cv.g, TAU = 6.2832;
    const SH = innerWidth < 700 ? 400 : 500, SW = SH * .82, PAD = SH * .09, GAP = .21, C0 = -2.7, C1 = (N - 1) * GAP - .3;
    const shots = list.map((name, i) => { const a = i * 2.39996 + .5, r = .86 + .28 * ((i * 7) % 5) / 4; return { name, i, pics: null, born: 0, up: 0, ca: Math.cos(a), sa: Math.sin(a), r, tilt: Math.sin(i * 5.3) * .1, lean: Math.sin(i * 3.1) * .055, ph: i * 1.7, slot: { x: 0, y: 0 }, box: null }; });
    const dust = Array.from({ length: 70 }, () => ({ a: rand(0, TAU), r: rand(.15, 1.5), z: rand(0, 1), s: rand(.5, 1.5), p: rand(0, TAU) }));
    const glow = (() => { const c = blank(256, 256), k = c.getContext("2d"), q = k.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, "rgba(255,196,150,.62)"], [.25, "rgba(255,120,120,.3)"], [.6, "rgba(226,60,92,.09)"], [1, "rgba(200,30,70,0)"]].forEach(([o, s]) => q.addColorStop(o, s)); k.fillStyle = q; k.fillRect(0, 0, 256, 256); return c; })();
    let W = 1, H = 1, tile = 60, hx = 0, hy = 0, hw = 0, hh = 0, goal = calm ? 1 : 0, p = goal, mx = 0, my = 0, tx = 0, ty = 0, over = -1, at = null, beatT = 0;

    /* Every photo is shown as a small print. The cream paper and its shadow are one shared picture, the photo goes on top */
    const EDGE = SH * .022, paper = (() => { const c = blank(SW + PAD * 2, SH + PAD * 2), k = c.getContext("2d"), x = PAD, y = PAD, r = SH * .035; k.shadowColor = "rgba(20,0,8,.6)"; k.shadowBlur = PAD * .75; k.shadowOffsetY = PAD * .25; k.fillStyle = "#fbeedb"; k.beginPath(); k.moveTo(x + r, y); k.arcTo(x + SW, y, x + SW, y + SH, r); k.arcTo(x + SW, y + SH, x, y + SH, r); k.arcTo(x, y + SH, x, y, r); k.arcTo(x, y, x + SW, y, r); k.fill(); const half = (a) => { const o = blank(a.width / 2, a.height / 2), q = o.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(a, 0, 0, o.width, o.height); return o; }, b = half(c); return [c, b, half(b)]; })();
    // Two sharpness levels per photo: a light one for far away and for the heart, a clear one for passing close by
    async function print(q, big) {
      const img = new Image(); img.src = "photos/" + (big ? "small/" : "tiny/") + q.name; await img.decode();
      const nw = img.naturalWidth, nh = img.naturalHeight, m = crop(INFO[q.name] || { w: nw, h: nh, face: [.3, .2, .7, .6] }, SW - 2 * EDGE, SH - 2 * EDGE);
      const b = await createImageBitmap(img, Math.round(m.x * nw), Math.round(m.y * nh), Math.max(1, Math.round(m.vw * nw)), Math.max(1, Math.round(m.vh * nh)));
      if (!q.pics) { q.pics = [b, b]; q.born = performance.now(); } else q.pics[big ? 0 : 1] = b;
      if (sec.getBoundingClientRect().top > innerHeight) { g.globalAlpha = .01; g.drawImage(b, 0, 0, 8, 8); g.globalAlpha = 1; } lp.wake();
    }
    /* They are prepared one by one, starting while the lantern still waits. Scrolling always comes first */
    let moved = 0; addEventListener("scroll", () => { moved = performance.now(); }, { passive: true });
    const rest = (n) => new Promise((r) => { (function f() { n-- > 0 ? requestAnimationFrame(f) : r(); })(); });
    (async function () {
      const wait = (n) => new Promise((r) => setTimeout(r, n)), root = document.documentElement, lift = $("#lift");
      const near = () => !root.classList.contains("locked") && sec.getBoundingClientRect().top < innerHeight * .9, busy = () => performance.now() - moved < 220 || (root.classList.contains("closed") && (!lift || lift.hidden));
      await wait(900);
      for (const big of [false, true]) for (const q of shots) { while (!near() && busy()) await wait(100); await print(q, big).catch(() => {}); await rest(near() ? 3 : 1); }
    })();

    /* Fill a heart shape with exactly N prints, however many photos there are */
    const curve = Array.from({ length: 240 }, (_, i) => { const t = i / 240 * TAU; return [Math.pow(Math.sin(t), 3), (12.3 - (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))) / 29.3]; }); // x -1..1, y 0..1
    // top and bottom of the heart at one place from left (-1) to right (1)
    const span = (x) => { const y = []; for (let i = 0; i < 240; i++) { const a = curve[i], b = curve[(i + 1) % 240]; if ((a[0] <= x) !== (b[0] <= x)) y.push(a[1] + (x - a[0]) / (b[0] - a[0]) * (b[1] - a[1])); } return [Math.min(...y), Math.max(...y)]; };
    function arrange() {
      let cols = [], h = Math.sqrt(hw * hh / N) * 1.4, sum = 0;
      for (; h > 8; h *= .99) {
        const n = Math.max(1, Math.round(hw / (h * .845))); cols = []; sum = 0;
        for (let c = 0; c < n; c++) { const x = (c + .5) / n * 2 - 1, [a, b] = span(x), len = (b - a) * hh, k = Math.max(1, Math.round(len / (h * 1.03))); cols.push({ x: hx + x * hw / 2, y: hy - hh / 2 + a * hh, len, n: k }); sum += k; }
        if (sum >= N - 2) break;
      }
      const pack = (o, d) => (o.n + d) / o.len;
      while (sum > N) { cols.filter((o) => o.n > 1).reduce((m, o) => (pack(o, -1) > pack(m, -1) ? o : m)).n--; sum--; }
      while (sum < N) { cols.reduce((m, o) => (pack(o, 1) < pack(m, 1) ? o : m)).n++; sum++; }
      tile = h; const spots = []; cols.forEach((o) => { for (let k = 0; k < o.n; k++) spots.push({ x: o.x, y: o.y + o.len * (k + .5) / o.n }); });
      shots.forEach((q) => (q.slot = spots[(q.i * 23) % N] || spots[0])); // neighbours in the list end up far apart
      if (N % 23 === 0) shots.forEach((q) => (q.slot = spots[q.i]));
    }
    function size() {
      W = cv.w; H = cv.h; const side = W > 860 || W > H * 1.2;
      if (side) { hh = Math.min(H * .84, W * .5); hw = hh * 1.08; hx = W - Math.max(W * .05, 24) - hw / 2 - (W > 1100 ? W * .02 : 0); hy = H * .51; }
      else { hw = Math.min(W * .93, H * .56); hh = Math.min(hw * 1.14, H * .58); hx = W / 2; hy = Math.max(H * .045, 18) + hh / 2; }
      sec.classList.toggle("beside", side); sec.style.setProperty("--below", hy + hh / 2 + "px"); sec.style.setProperty("--left", hx - hw / 2 + "px"); arrange(); if (lp) lp.wake();
    }
    function stamp(q, x, y, h, rot, a) {
      if (a < .01) return; const px = h * cv.d, z = px > SH * .55 ? 0 : px > SH * .27 ? 1 : 2, k = h / SH, iw = (SW - 2 * EDGE) * k, ih = (SH - 2 * EDGE) * k, w = (SW + PAD * 2) * k, t = (SH + PAD * 2) * k;
      if (x + w < 0 || x - w > W || y + t < 0 || y - t > H) return; q.box = [x, y, h * .41, h * .5];
      g.globalAlpha = a; g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a * a; g.drawImage(paper[z], -w / 2, -t / 2, w, t); g.globalAlpha = a; g.drawImage(q.pics[px > SH * .5 ? 0 : 1], -iw / 2, -ih / 2, iw, ih); g.restore();
    }
    let lp = null;
    function draw(dt, t) {
      p += (goal - p) * (calm ? 1 : 1 - Math.exp(-(glide ? 16 : 11) * dt)); if (Math.abs(goal - p) < .0002) p = goal;
      tx += (mx - tx) * (1 - Math.exp(-4 * dt)); ty += (my - ty) * (1 - Math.exp(-4 * dt)); beatT += dt;
      const go = clamp(p / .68, 0, 1), cam = mix(C0, C1, go + .05 * smooth(0, .1, go) * (1 - go)), full = smooth(.86, .97, p), b = beatT % 1.7, beat = calm ? 0 : full * (Math.exp(-Math.pow((b - .18) / .09, 2)) + .6 * Math.exp(-Math.pow((b - .46) / .11, 2)));
      const quiet = calm ? 1 : mix(.2, 1, smooth(0, .07, p)), vx = W / 2, vy = H / 2, big = W < 700 ? Math.min(H * .32, W * .72) : H * .42, now = performance.now();
      g.imageSmoothingQuality = "medium"; g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      g.globalCompositeOperation = "lighter";
      { const r = Math.max(W, H) * .42, k = smooth(.6, .9, p), x = mix(vx, hx, k), y = mix(vy, hy, k), R = mix(r, hw * .86, k) * (1 + beat * .07); g.globalAlpha = .5 + .3 * k + beat * .2; g.drawImage(glow, x - R, y - R, R * 2, R * 2); }
      dust.forEach((o) => { const d = ((o.z * 4 - cam * .55 - t * .03) % 4 + 4) % 4 + .25, x = vx + Math.cos(o.a) * o.r * W * .5 / d - tx * 26 / d, y = vy + Math.sin(o.a) * o.r * H * .5 / d - ty * 20 / d, r = o.s * 5 / d; if (x < -40 || x > W + 40 || y < -40 || y > H + 40) return; g.globalAlpha = clamp((4 - d) / 1.5, 0, 1) * clamp((d - .25) * 3, 0, 1) * (.4 + .3 * Math.sin(t * 1.3 + o.p)); g.drawImage(glow, x - r * 2, y - r * 2, r * 4, r * 4); });
      g.globalCompositeOperation = "source-over";
      // far photos first, so the near ones pass in front
      for (let i = N - 1; i >= 0; i--) {
        const q = shots[i]; q.box = null; if (!q.pics) continue; const fresh = calm ? 1 : clamp((now - q.born) / 500, 0, 1), k = smooth(0, 1, clamp((p - (.62 + .15 * i / N)) / .15, 0, 1));
        if (k <= 0) {
          const d = i * GAP - cam; if (d < .3 || d > 6.5) continue;
          stamp(q, vx + (q.ca * q.r * W * (W < 700 ? .5 : .43) - tx * 30) / d, vy + (q.sa * q.r * H * .4 - ty * 24 + Math.sin(t * .8 + q.ph) * 7) / d, big / d, q.tilt + Math.sin(t * .5 + q.ph) * .03, fresh * quiet * clamp((6.5 - d) / 2.4, 0, 1) * clamp((d - .3) / .28, 0, 1));
        } else if (i !== over) settle(q, k, fresh, beat, t);
      }
      if (over >= 0 && shots[over].pics && p > .8) settle(shots[over], 1, 1, beat, t);
      shots.forEach((q) => { q.up += ((q.i === over && full > .5 ? 1 : 0) - q.up) * (1 - Math.exp(-11 * dt)); });
      g.globalAlpha = 1;
      const a = calm ? 0 : 1 - smooth(0, .075, p); hello.style.opacity = a; hello.style.visibility = a < .01 ? "hidden" : ""; hello.style.transform = "scale(" + (1 + clamp(p / .075, 0, 1) * .16).toFixed(4) + ")";
      words.style.opacity = full; words.style.visibility = full < .02 ? "hidden" : "visible"; words.style.transform = "translateY(" + ((1 - full) * 22).toFixed(1) + "px)";
      if (at && !calm) { const was = over; over = find(at.x, at.y); if (was !== over) el.style.cursor = over < 0 ? "" : "pointer"; }
      return !calm;
    }
    // k: 0 = out past the edge of the screen, 1 = in its place in the heart
    function settle(q, k, a, beat, t) {
      const s = 1 + beat * .028, sx = hx + (q.slot.x - hx) * s, sy = hy + (q.slot.y - hy) * s, ox = W / 2 + q.ca * (W * .5 + H * .34), oy = H / 2 + q.sa * H * .86, turn = Math.sin(k * Math.PI) * .22;
      let x = mix(ox, sx, k) - (oy - sy) * turn, y = mix(oy, sy, k) + (ox - sx) * turn; const h = mix(H * .34, tile, k) * s * (1 + q.up * (tile < 60 ? 1.7 : 1.25));
      if (q.up > .01) { x = mix(x, clamp(x, h * .43, W - h * .43), q.up); y = mix(y, clamp(y, h * .52, H - h * .52), q.up); }
      stamp(q, x, y, h, mix(q.tilt * 4, q.lean * (1 - q.up), k) + (calm ? 0 : Math.sin(t * .9 + q.ph) * .012 * k), a * clamp(k * 6, 0, 1));
    }
    function find(x, y) {
      if (over >= 0 && p > .86) { const b = shots[over].box; if (b && Math.abs(x - shots[over].slot.x) < tile * .45 && Math.abs(y - shots[over].slot.y) < tile * .55) return over; }
      const flat = p > .86;
      if (flat) { let best = -1, far = tile * .75; shots.forEach((q) => { const d = Math.hypot(x - q.slot.x, y - q.slot.y); if (q.box && d < far) { far = d; best = q.i; } }); return best; }
      for (let n = 0; n < N; n++) { const q = shots[n], b = q.box; if (!b) continue; if (Math.abs(x - b[0]) < b[2] && Math.abs(y - b[1]) < b[3]) return n; } return -1;
    }
    cv.onsize = size; lp = loop(sec, draw); size();
    if (!calm) ScrollTrigger.create({ trigger: sec, start: "top top", end: "bottom bottom", onUpdate: (s) => { goal = s.progress; }, onRefresh: (s) => { goal = s.progress; } });
    const spot = (e) => { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    el.addEventListener("pointermove", (e) => { if (e.pointerType !== "mouse") return; at = spot(e); mx = at.x / W * 2 - 1; my = at.y / H * 2 - 1; });
    el.addEventListener("pointerleave", () => { at = null; over = -1; mx = my = 0; });
    el.addEventListener("click", (e) => { const c = spot(e), i = find(c.x, c.y); if (i >= 0) player.open(list, i); });
    $("#reelPlay").addEventListener("click", () => player.open(list, 0));
  })();

  /* ---------- 7. The puzzle: put the photo together, then "Happy Birthday" is written in golden light ---------- */
  (function () {
    const sec = $("#hidden"), H = C.hidden, btn = $("#showPhoto"), hint = $("#puzzleHint"), frame = $("#frame"), field = $("#pieces"), cv = canvasOf($("#cover"), 1.5), TAU = 6.2832, COLS = clamp(H.across || 3, 2, 6), ROWS = clamp(H.down || 3, 2, 6);
    $("#hiddenWords").textContent = H.words.join(" ");
    const ghost = make("div", "ghost"), full = make("div", "full"); frame.append(ghost, full); photo(ghost, H.photo, { tiny: true, alt: "" }); const shot = photo(full, H.photo, { big: true, alt: say("A photo of {nick}") });
    let sheet = null, wall = null, lines = [], loose = [], glints = [], grains = [], write = -1, F = { x: 0, y: 0, w: 1, h: 1 }, shift = { x: 0, y: 0, s: 1 }, solved = false, arrived = calm, top = 5;
    const spot = (stops) => { const c = blank(128, 128), k = c.getContext("2d"), q = k.createRadialGradient(64, 64, 0, 64, 64, 64); stops.forEach(([o, s]) => q.addColorStop(o, s)); k.fillStyle = q; k.fillRect(0, 0, 128, 128); return c; };
    const spark = spot([[0, "#fffdf2"], [.12, "rgba(255,236,178,.95)"], [.35, "rgba(255,190,96,.32)"], [1, "rgba(255,140,60,0)"]]), embers = Array.from({ length: 26 }, () => ({ x: Math.random(), y: Math.random(), s: rand(3, 9), v: rand(.015, .05), w: rand(.4, 1.1), p: rand(0, TAU) }));
    const PACE = 1.9, fly = (x, y, s, a, v, l) => { if (loose.length < 900) loose.push({ x, y, s, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l, f: l }); };

    /* The pieces. Neighbours share one edge: a knob on one side, a hole on the other */
    const flip = () => (Math.random() < .5 ? -1 : 1), across = Array.from({ length: ROWS }, () => Array.from({ length: COLS - 1 }, flip)), down = Array.from({ length: ROWS - 1 }, () => Array.from({ length: COLS }, flip));
    const KNOB = [[0, 0, .35, .15, .37, .05], [.37, .05, .4, 0, .38, -.05], [.38, -.05, .2, -.2, .5, -.2], [.5, -.2, .8, -.2, .62, -.05], [.62, -.05, .6, 0, .63, .05], [.63, .05, .65, .15, 1, 0]];
    function outline(k, w, h, e) {
      const S = Math.min(w, h), side = (x, y, dx, dy, len, s) => { if (!s) return k.lineTo(x + dx * len, y + dy * len); const P = (u, v) => [x + dx * u * len - dy * v * S * s, y + dy * u * len + dx * v * S * s]; KNOB.forEach((q) => k.bezierCurveTo(...P(q[0], q[1]), ...P(q[2], q[3]), ...P(q[4], q[5]))); };
      k.beginPath(); k.moveTo(0, 0); side(0, 0, 1, 0, w, e[0]); side(w, 0, 0, 1, h, e[1]); side(w, h, -1, 0, w, e[2]); side(0, h, 0, -1, h, e[3]); k.closePath();
    }
    const bits = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const el = make("div", "bit"), can = document.createElement("canvas"); el.appendChild(can); can.style.animationDelay = -rand(0, 6) + "s"; field.appendChild(el);
      const b = { r, c, el, can, home: { x: 0, y: 0, s: 1, a: 0 }, set: false, e: [r ? -down[r - 1][c] : 0, c < COLS - 1 ? across[r][c] : 0, r < ROWS - 1 ? down[r][c] : 0, c ? -across[r][c - 1] : 0] }; bits.push(b); grab(b);
    }
    const order = bits.slice().sort(() => Math.random() - .5);

    function layout() {
      const W = cv.w, h = cv.h, I = INFO[H.photo] || { w: 3, h: 4 }, tall = h > W * .95, head = tall ? clamp(h * .085, 62, 96) : clamp(h * .125, 48, 96), foot = tall ? 78 : clamp(h * .16, 62, 116);
      let fh = tall ? h * .45 : h - head - foot, fw = fh * I.w / I.h; const most = W * (tall ? .78 : .34); if (fw > most) { fw = most; fh = fw * I.h / I.w; } F = { x: (W - fw) / 2, y: head, w: fw, h: fh };
      Object.assign(frame.style, { left: F.x + "px", top: F.y + "px", width: fw + "px", height: fh + "px" });
      const pw = fw / COLS, ph = fh / ROWS, m = Math.min(pw, ph) * .24, d = Math.min(2, devicePixelRatio || 1);
      bits.forEach((b) => {
        b.w = pw; b.h = ph; b.m = m; b.tx = F.x + b.c * pw; b.ty = F.y + b.r * ph; const cw = pw + 2 * m, ch = ph + 2 * m; Object.assign(b.el.style, { width: cw + "px", height: ch + "px", left: -m + "px", top: -m + "px" }); b.can.width = Math.round(cw * d); b.can.height = Math.round(ch * d);
        const k = b.can.getContext("2d"); k.scale(d, d); k.translate(m, m); outline(k, pw, ph, b.e); k.save(); k.shadowColor = "rgba(10,0,8,.6)"; k.shadowBlur = 7 * d; k.shadowOffsetY = 2 * d; k.fillStyle = "#5b1836"; k.fill(); k.restore();
        if (shot.naturalWidth) { k.save(); k.clip(); k.imageSmoothingQuality = "high"; const x0 = Math.max(0, b.c * pw - m), y0 = Math.max(0, b.r * ph - m), x1 = Math.min(fw, (b.c + 1) * pw + m), y1 = Math.min(fh, (b.r + 1) * ph + m), sx = shot.naturalWidth / fw, sy = shot.naturalHeight / fh; k.drawImage(shot, x0 * sx, y0 * sy, (x1 - x0) * sx, (y1 - y0) * sy, x0 - b.c * pw, y0 - b.r * ph, x1 - x0, y1 - y0); k.restore(); }
        k.lineWidth = 1.4; k.strokeStyle = "rgba(255,226,166,.85)"; k.stroke();
      });
      // where the loose pieces wait: on both sides of the frame, or below it on a tall screen
      const areas = tall ? [{ x: 12, y: F.y + fh + 14, w: W - 24, h: h - foot - F.y - fh - 18, l: order }] : [{ x: 16, y: head * .7, w: F.x - 40, h: h - head * .7 - 24, l: order.filter((b, i) => i % 2 === 0) }, { x: F.x + fw + 24, y: head * .95, w: F.x - 40, h: h - head * .95 - 24, l: order.filter((b, i) => i % 2) }];
      areas.forEach((a) => {
        const n = a.l.length; let best = { s: 0 }; for (let c = 1; c <= n; c++) { const r = Math.ceil(n / c), s = Math.min(1, a.w / c / (pw * 1.34), a.h / r / (ph * 1.3)); if (s > best.s + .001) best = { s, c, r }; }
        a.l.forEach((b, i) => { const row = Math.floor(i / best.c), inRow = Math.min(best.c, n - row * best.c), cw = a.w / inRow, ch = a.h / best.r, free = tall ? .04 : .12; b.home = { x: a.x + (i % best.c + .5) * cw - pw / 2 + rand(-free, free) * (cw - pw * best.s), y: a.y + (row + .5) * ch - ph / 2 + rand(-free, free) * ch * .4, s: best.s, a: rand(-9, 9) }; });
      });
      // when it is solved the photo moves aside on a wide screen, and the words get the free space
      shift = tall ? { x: 0, y: 0, s: 1 } : { x: W * .235 - W / 2, y: h * .48 - (F.y + fh / 2), s: Math.min(1.12, h * .86 / fh) }; const right = W * .235 + fw * shift.s / 2;
      words(tall ? { x: W * .04, y: F.y + fh + 6, w: W * .92, h: h - foot - F.y - fh - 8 } : { x: right + W * .035, y: h * .1, w: W * .97 - right - W * .035, h: h * .72 });
      bits.forEach((b) => put(b)); gsap.set(frame, solved ? { x: shift.x, y: shift.y, scale: shift.s } : { x: 0, y: 0, scale: 1 }); lp.wake();
    }
    const put = (b) => gsap.set(b.el, b.set ? { x: b.tx, y: b.ty, scale: 1, rotation: 0 } : arrived ? { x: b.home.x, y: b.home.y, scale: b.home.s, rotation: b.home.a, autoAlpha: 1 } : { x: F.x + F.w / 2 - b.w / 2, y: F.y + F.h / 2 - b.h / 2, scale: .3, rotation: 0, autoAlpha: 0 });

    /* The words, written in golden light on the same night sky as the photos before */
    function words(A) {
      const W = cv.w, h = cv.h, d = cv.d, font = (s) => s + 'px "La Belle Aurore", "Segoe Script", cursive', t = blank(8, 8).getContext("2d"); t.font = font(200);
      const wide = (l) => Math.max(...l.map((w) => { const m = t.measureText(w); return m.actualBoundingBoxLeft + m.actualBoundingBoxRight; })) / 200, high = (l) => { const f = t.measureText(l[0]), z = t.measureText(l[l.length - 1]); return (f.actualBoundingBoxAscent + f.actualBoundingBoxDescent + z.actualBoundingBoxAscent + z.actualBoundingBoxDescent) / 400 + (l.length - 1) * 1.12; }, fits = (l) => Math.min(A.w * .94 / wide(l), A.h * .96 / high(l)), one = [H.words.join(" ")], rows = fits(H.words) >= fits(one) ? H.words : one, size = fits(rows), step = size * 1.12, mid = A.y + A.h / 2, cx = A.x + A.w / 2;
      wall = blank(W * d, h * d); const g = wall.getContext("2d"); g.scale(d, d);
      const v = g.createRadialGradient(W / 2, h * .45, 0, W / 2, h * .45, Math.hypot(W, h) * .56); [[0, "#7d1c42"], [.34, "#54122f"], [.7, "#2c0a22"], [1, "#170412"]].forEach(([o, c]) => v.addColorStop(o, c)); g.fillStyle = v; g.fillRect(0, 0, W, h);
      for (let i = 0; i < W * h / 3200; i++) { g.globalAlpha = rand(.12, .8); g.fillStyle = ["#fff", "#ffe2b0", "#ffc4d6"][i % 3]; g.beginPath(); g.arc(rand(0, W), rand(0, h), rand(.3, 1.2), 0, TAU); g.fill(); } g.globalAlpha = 1;
      grains = []; lines = rows.map((text, i) => {
        t.font = font(size); const m = t.measureText(text), pad = size * .4, w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent, x = cx - w / 2 - pad, y = mid + (i - (rows.length - 1) / 2) * step - (up + dn) / 2 - pad, cw = w + pad * 2, ch = up + dn + pad * 2;
        const c = blank(cw * d, ch * d), k = c.getContext("2d"), bx = pad + m.actualBoundingBoxLeft, by = pad + up; k.scale(d, d); k.font = font(size); k.lineJoin = k.lineCap = "round";
        const pass = (lw, col, blur, glow) => { k.lineWidth = size * lw; k.strokeStyle = k.fillStyle = col; k.shadowColor = glow || "transparent"; k.shadowBlur = size * blur * d; k.strokeText(text, bx, by); k.fillText(text, bx, by); };
        pass(.012, "rgba(255,140,60,.5)", .24, "rgba(255,120,60,.85)"); pass(.012, "#e2923a", .06, "rgba(255,180,90,.9)");
        const gold = k.createLinearGradient(0, pad, 0, pad + up + dn); [[0, "#fff3cf"], [.4, "#ffdc93"], [1, "#f0ac4f"]].forEach(([o, s]) => gold.addColorStop(o, s)); pass(.001, gold, 0);
        // where the ink is: for the gold dust, and for the path of the sparkler
        const M = blank(cw, ch), q = M.getContext("2d", { willReadFrequently: true }); q.font = font(size); q.lineWidth = size * .03; q.fillText(text, bx, by); q.strokeText(text, bx, by); const D = q.getImageData(0, 0, M.width, M.height).data, path = [], ink = [];
        for (let a = 0; a < M.width; a++) { let s = 0, n = 0; for (let b = 0; b < M.height; b += 2) if (D[(b * M.width + a) * 4 + 3] > 120) { s += b; n++; ink.push([a, b]); } path.push(n ? s / n : -1); }
        let l = by - up * .3; for (let a = 0; a < path.length; a++) { if (path[a] < 0) path[a] = l; l = path[a] = mix(l, path[a], .16); }
        for (let j = 0; j < 300; j++) { const o = ink[Math.floor(Math.random() * ink.length)]; grains.push({ x: x + o[0] + rand(-2, 2), y: y + o[1] + rand(-2, 2), s: rand(5, 13) * clamp(size / 170, .6, 1.3) }); }
        return { c, x, y, w: cw, h: ch, pad, path };
      });
      glints = grains.filter((o, i) => i % Math.ceil(grains.length / 34) === 0).map((o) => ({ x: o.x, y: o.y, p: rand(0, TAU), v: rand(.9, 2.1) }));
      sheet = blank(W * d, h * d); const q = sheet.getContext("2d"); q.drawImage(wall, 0, 0); q.scale(d, d); lines.forEach((o) => q.drawImage(o.c, o.x, o.y, o.w, o.h)); q.globalCompositeOperation = "lighter"; q.globalAlpha = .3; grains.forEach((o) => q.drawImage(spark, o.x - o.s / 2, o.y - o.s / 2, o.s, o.s));
    }
    const lp = loop(sec, (dt, t) => {
      if (!sheet) return true; const g = cv.g, W = cv.w, h = cv.h, d = cv.d; g.setTransform(d, 0, 0, d, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; if (write >= 0 && write < 99) write += dt / PACE; const done = write >= lines.length; let tip = null;
      if (done) g.drawImage(sheet, 0, 0, W, h);
      else { g.drawImage(wall, 0, 0, W, h); lines.forEach((o, i) => { const u = clamp(write - i, 0, 1); if (u <= 0) return; const e = u * u * (3 - 2 * u) * .5 + u * .5, x = o.pad * .6 + (o.w - o.pad * 1.2) * e; g.drawImage(o.c, 0, 0, x * d, o.c.height, o.x, o.y, x, o.h); if (u < 1) tip = [o.x + x, o.y + o.path[Math.min(o.path.length - 1, x | 0)]]; }); }
      if (calm) return false; g.globalCompositeOperation = "lighter";
      embers.forEach((o) => { o.y -= o.v * dt; if (o.y < -.03) { o.y = 1.03; o.x = Math.random(); } g.globalAlpha = .35 + .35 * Math.sin(t * o.w * 2 + o.p); const x = o.x * W + Math.sin(t * o.w + o.p) * 22; g.drawImage(spark, x - o.s, o.y * h - o.s, o.s * 2, o.s * 2); });
      if (done) glints.forEach((o) => { const k = Math.pow(.5 + .5 * Math.sin(t * o.v + o.p), 7); if (k < .05) return; const s = 24 * k; g.globalAlpha = k; g.drawImage(spark, o.x - s, o.y - s, s * 2, s * 2); });
      if (tip) { // the sparkler itself
        const [x, y] = tip, s = clamp(Math.min(W, h) * .13, 46, 95) * rand(.85, 1.12); g.globalAlpha = 1; g.drawImage(spark, x - s, y - s, s * 2, s * 2); g.lineCap = "round";
        for (let i = 0; i < 16; i++) { const a = rand(0, TAU), r = s * rand(.3, .95), q = r * rand(.25, .6); g.globalAlpha = rand(.35, 1); g.strokeStyle = i % 3 ? "#ffd98f" : "#fffbe8"; g.lineWidth = rand(.8, 1.9); g.beginPath(); g.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); }
        for (let i = 0; i < 4; i++) fly(x, y, rand(5, 12), rand(0, TAU), rand(60, 330), rand(.5, 1.3));
      }
      loose = loose.filter((o) => (o.l -= dt) > 0); loose.forEach((o) => { o.vx *= 1 - 1.6 * dt; o.vy = o.vy * (1 - 1.6 * dt) + 260 * dt; o.x += o.vx * dt; o.y += o.vy * dt; g.globalAlpha = Math.min(1, o.l / o.f * 1.6); const s = o.s * (.5 + .5 * o.l / o.f) * 1.5; g.drawImage(spark, o.x - s / 2, o.y - s / 2, s, s); });
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; return true;
    });

    /* Dragging. A piece let go near its place clicks in, any other piece floats back */
    const T = (s) => (calm ? 0 : s);
    function grab(b) {
      let at = null; const el = b.el;
      el.addEventListener("pointerdown", (e) => { if (b.set || solved || !arrived || e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); gsap.killTweensOf(el); at = { x: e.clientX, y: e.clientY, px: +gsap.getProperty(el, "x"), py: +gsap.getProperty(el, "y") }; el.style.zIndex = ++top; el.classList.add("held"); gsap.to(el, { scale: 1, rotation: 0, duration: T(.18) }); });
      el.addEventListener("pointermove", (e) => { if (at) gsap.set(el, { x: at.px + e.clientX - at.x, y: at.py + e.clientY - at.y }); });
      const drop = () => { if (!at) return; at = null; el.classList.remove("held"); const x = +gsap.getProperty(el, "x"), y = +gsap.getProperty(el, "y"); if (Math.abs(x - b.tx) < b.w * .55 && Math.abs(y - b.ty) < b.h * .55) seat(b, .22); else gsap.to(el, { x: b.home.x, y: b.home.y, scale: b.home.s, rotation: b.home.a, duration: T(.6), ease: "power3.out" }); };
      el.addEventListener("pointerup", drop); el.addEventListener("pointercancel", drop);
    }
    function seat(b, time) {
      b.set = true; b.el.classList.add("set"); gsap.killTweensOf(b.el);
      gsap.to(b.el, { x: b.tx, y: b.ty, scale: 1, rotation: 0, autoAlpha: 1, duration: T(time), ease: "power2.out", onComplete() { if (!b.set) return; b.el.style.zIndex = 1; if (!calm) { const x = b.tx + b.w / 2, y = b.ty + b.h / 2; for (let i = 0; i < 22; i++) { const a = rand(0, TAU); fly(x + Math.cos(a) * b.w * .6, y + Math.sin(a) * b.h * .6, rand(6, 14), a, rand(120, 420), rand(.5, 1.2)); } } if (!solved && bits.every((q) => q.set)) finish(); } });
    }
    function finish() {
      solved = true; sec.classList.add("solved"); btn.textContent = "Play again"; btn.disabled = true;
      if (calm) { write = 99; gsap.set(full, { opacity: 1 }); gsap.set(frame, { x: shift.x, y: shift.y, scale: shift.s }); field.style.visibility = "hidden"; btn.disabled = false; lp.wake(); return; }
      for (let i = 0; i < 150; i++) { const u = rand(0, 1), v = i % 4; fly(F.x + (v < 2 ? u * F.w : (v - 2) * F.w), F.y + (v < 2 ? v * F.h : u * F.h), rand(6, 17), rand(0, TAU), rand(120, 620), rand(.8, 2)); }
      gsap.fromTo(full, { opacity: 0 }, { opacity: 1, duration: .8 }); gsap.fromTo(frame, { scale: 1 }, { scale: 1.035, duration: .35, yoyo: true, repeat: 1, ease: "sine.inOut" });
      gsap.delayedCall(1, () => { field.style.visibility = "hidden"; gsap.to(frame, { x: shift.x, y: shift.y, scale: shift.s, duration: 1.3, ease: "power2.inOut" }); });
      gsap.delayedCall(shift.x ? 2 : 1.2, () => { write = 0; lp.wake(); }); gsap.delayedCall((shift.x ? 2.4 : 1.6) + PACE * lines.length, () => { btn.disabled = false; });
    }
    function scatter() { // from the middle of the frame out into the sky
      arrived = true; field.style.visibility = ""; bits.forEach((b) => { b.set = false; b.el.classList.remove("set"); b.el.style.zIndex = ++top; });
      order.forEach((b, i) => gsap.fromTo(b.el, { x: F.x + F.w / 2 - b.w / 2, y: F.y + F.h / 2 - b.h / 2, scale: .3, rotation: rand(-90, 90), autoAlpha: 0 }, { x: b.home.x, y: b.home.y, scale: b.home.s, rotation: b.home.a, autoAlpha: 1, duration: T(1.1), delay: T(.25 + i * .07), ease: "back.out(1.3)" }));
    }
    btn.addEventListener("click", () => {
      if (solved) { solved = false; write = -1; sec.classList.remove("solved"); btn.textContent = "Solve it for me"; gsap.set(full, { opacity: 0 }); gsap.to(frame, { x: 0, y: 0, scale: 1, duration: T(.8), ease: "power2.inOut" }); lp.wake(); scatter(); return; }
      if (!arrived) scatter(); btn.disabled = true; const left = bits.filter((b) => !b.set); left.forEach((b, i) => gsap.delayedCall(T(.1 + i * .16), () => { b.el.style.zIndex = ++top; seat(b, .5); }));
    });
    const ready = document.fonts.load('80px "La Belle Aurore"').catch(() => {}); ready.then(() => { cv.onsize = layout; layout(); }); shot.addEventListener("load", () => ready.then(layout)); gsap.set(full, { opacity: 0 });
    if (!calm) ScrollTrigger.create({ trigger: sec, start: "top 45%", once: true, onEnter: () => { if (!arrived) scatter(); } });
  })();

  /* ---------- 8. Midnight: the phone starts buzzing and the messages fly out of it ---------- */
  (function () {
    const sec = $("#chat"), K = C.chat, phone = $("#phone"), clock = $("#clock"), count = $("#count"), heart = $("#heart"), sides = [$("#sideA"), $("#sideB")], cv = canvasOf($("#rings"), 1), TAU = 6.2832;
    const day = new Date(new Date().getFullYear(), bm - 1, bd); $("#lockDate").textContent = day.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); photo($("#lockPhoto"), K.wallpaper, { big: true });
    const notes = K.messages.map((m, i) => {
      const n = make("div", "ping" + (m.photo ? " pic" : "")), b = make("div", "ping-in"); n.style.order = i; b.style.animationDelay = -i * 1.3 + "s"; n.style.rotate = [-2.2, 1.6, -1.4, 2.2, 1.2, -1.8][i % 6] + "deg";
      if (m.photo) { const f = make("div", "ping-photo"); photo(f, m.photo); b.appendChild(f); } else { b.appendChild(make("span", "from", say("{from}").charAt(0))).setAttribute("aria-hidden", "true"); b.appendChild(make("p", "", say(m.text))); }
      n.appendChild(b); sides[i % 2].appendChild(n); return n;
    });
    const told = (n) => { count.textContent = n + (n === 1 ? " new message" : " new messages"); };

    let sky = null, rings = []; const embers = Array.from({ length: 22 }, () => ({ x: Math.random(), y: Math.random(), s: rand(1, 2.6), v: rand(.012, .04), p: rand(0, TAU) }));
    cv.onsize = () => { sky = blank(cv.w, cv.h); const g = sky.getContext("2d"); for (let i = 0; i < cv.w * cv.h / 3400; i++) { g.globalAlpha = rand(.12, .75); g.fillStyle = ["#fff", "#ffe2b0", "#ffc4d6"][i % 3]; g.beginPath(); g.arc(rand(0, cv.w), rand(0, cv.h), rand(.3, 1.2), 0, TAU); g.fill(); } if (lp) lp.wake(); };
    const lp = loop(sec, (dt, t) => {
      if (!sky) return true; const g = cv.g; g.setTransform(cv.d, 0, 0, cv.d, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, cv.w, cv.h); g.drawImage(sky, 0, 0, cv.w, cv.h); if (calm) return false;
      g.fillStyle = "#ffcf8a"; embers.forEach((o) => { o.y -= o.v * dt; if (o.y < 0) { o.y = 1; o.x = Math.random(); } g.globalAlpha = .45 + .4 * Math.sin(t * 1.6 + o.p); g.beginPath(); g.arc(o.x * cv.w + Math.sin(t * .7 + o.p) * 16, o.y * cv.h, o.s, 0, TAU); g.fill(); });
      if (rings.length) { const a = el.getBoundingClientRect(), b = phone.getBoundingClientRect(), x = b.left - a.left, y = b.top - a.top; rings = rings.filter((r) => (r.t += dt / 1.7) < 1); rings.forEach((r) => { if (r.t < 0) return; const e = 1 - Math.pow(1 - r.t, 2.2), q = e * 190; g.globalAlpha = Math.pow(1 - r.t, 1.4) * .75; g.strokeStyle = "#f3cd86"; g.lineWidth = 2.4 * (1 - r.t) + .5; g.beginPath(); g.roundRect(x - q, y - q, b.width + 2 * q, b.height + 2 * q, 42 + q); g.stroke(); }); }
      return true;
    });
    const el = cv.el; cv.onsize();
    function buzz(big) { for (let i = 0; i < (big ? 3 : 2); i++) rings.push({ t: -i * .13 }); gsap.fromTo(phone, { x: 0, rotation: 0 }, { keyframes: { x: [0, -5, 5, -4, 4, -2, 0], rotation: [0, -1.1, 1.1, -.8, .8, -.3, 0] }, duration: big ? .7 : .42, ease: "none" }); }

    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function run() {
      await wait(900); gsap.fromTo(clock, { scale: 1.16 }, { scale: 1, duration: .9, ease: "power3.out" }); clock.textContent = "12:00"; phone.classList.add("lit"); buzz(true); await wait(1100);
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i]; while (n.getBoundingClientRect().top > innerHeight * .93) await wait(140);
        const a = phone.getBoundingClientRect(), b = n.getBoundingClientRect(); buzz(); told(i + 1);
        gsap.fromTo(n, { x: a.left + a.width / 2 - b.left - b.width / 2, y: clamp(a.top + a.height * .55 - b.top - b.height / 2, -260, 260), scale: .25, autoAlpha: 0 }, { x: 0, y: 0, scale: 1, autoAlpha: 1, duration: 1.05, ease: "back.out(1.25)" });
        await wait(K.messages[i].photo ? 1700 : 900 + say(K.messages[i].text).length * 22);
      }
      gsap.to(heart, { autoAlpha: 1, duration: .8 });
    }
    if (calm) { clock.textContent = "12:00"; phone.classList.add("lit"); told(notes.length); }
    else { gsap.set(notes, { autoAlpha: 0 }); gsap.set(heart, { autoAlpha: 0 }); ScrollTrigger.create({ trigger: phone, start: "top 60%", once: true, onEnter: run }); }

    const svg = $("svg", heart).outerHTML;
    heart.addEventListener("click", () => {
      count.textContent = "Your heart is on its way"; if (calm) return; buzz();
      for (let i = 0; i < 14; i++) { const s = make("div", "floating-heart"); s.innerHTML = svg; s.style.left = rand(20, 80) + "%"; s.style.scale = rand(.7, 1.7); heart.parentNode.appendChild(s); gsap.to(s, { y: -rand(260, 620), x: rand(-150, 150), rotation: rand(-35, 35), opacity: 0, duration: rand(1.8, 3.4), delay: i * .06, ease: "power1.out", onComplete: () => s.remove() }); }
    });
  })();

  /* ---------- 9. Ending: a cake made of stardust ---------- */
  (function () {
    const sec = $("#ending"), area = $("#cake"), cv = canvasOf($("#cakeSky"), 1.5), TAU = 6.2832, TILT = .36, CT = Math.cos(TILT), ST = Math.sin(TILT);
    const wish = $("#wish"), final = $("#final"), all = $("#blowAll"), again = $("#relight"), up = $("#toTop"), number = C.showAge === false ? say("{nick}") : say("{age}"), many = C.showAge === false ? 12 : clamp(parseInt(say("{age}"), 10) || 12, 3, 48);
    const INKS = ["#ffcf7a", "#fff1cf", "#ff5c86", "#ffb45e"], LEVELS = 5, TIERS = [{ r: .98, y: 0, h: .5, ink: 0 }, { r: .7, y: .5, h: .46, ink: 2 }, { r: .43, y: .96, h: .4, ink: 0 }], THIN = innerWidth < 700 ? .62 : 1;
    /* The gold dust can end as her picture: js/portrait.js holds a place and a colour for every speck */
    const face = C.ending.finalShape !== "number" && window.PORTRAIT, raw = face ? atob(face.dots) : "", specks = [], hint = face ? new Image() : null; let hinted = false, fine = null, shown = 0, box = [0, 0, 1, 1];
    for (let k = 0, at = (i) => raw.charCodeAt(i); k < raw.length; k += 7) specks.push([(at(k) + at(k + 1) * 256) / 65535, (at(k + 2) + at(k + 3) * 256) / 65535, at(k + 5) / 255, at(k + 6) / 70, at(k + 4)]);
    if (hint) { hint.onload = () => { hinted = true; lp.wake(); }; hint.src = "photos/finale.webp"; } // only ever a faint hint of it, behind the specks
    // the finished picture: all the specks, still separate, drawn once so that it costs nothing to show
    function fineDust() { const d = Math.max(cv.d, 1.5), [, , w, h] = box, f = h / face.h; fine = blank(w * d, h * d); const k = fine.getContext("2d"); k.scale(d, d); specks.forEach((q) => { k.globalAlpha = q[2]; k.fillStyle = face.inks[q[4]]; k.beginPath(); k.arc(q[0] * w, q[1] * h, q[3] * f, 0, TAU); k.fill(); }); }
    let W = 1, H = 1, S = 100, cx = 0, cy = 0, a = calm ? 1 : 0, b = 0, going = calm, forming = false, spin = .4, turn = .22, wind = 0, blowing = false, until = 0, next = 0, done = false, light = 1, soft = null, beat = false, avg = .016, lite = 0, since = 0, gusts = [], puffs = [];

    /* Every speck knows three places: a star in the sky, a point on the cake, a point in the number */
    const dots = [], put = (r, t, y, ink, s, o) => dots.push(Object.assign({ r, t, y, ink, s, tier: 0, side: 0, d: Math.random(), p: rand(0, TAU), u: Math.random(), v: Math.random(), nx: 0, ny: 0 }, o));
    TIERS.forEach((q, i) => {
      const up = TIERS[i + 1], inner = up ? up.r : 0, n = (k) => Math.round(k * THIN);
      for (let j = 0; j < n(q.r * q.h * TAU * 330); j++) put(q.r, rand(0, TAU), q.y + rand(.02, q.h), q.ink, rand(.9, 1.7), { side: 1, tier: i });
      for (let j = 0; j < n(q.r * 250); j++) { put(q.r + rand(-.008, .008), j / n(q.r * 250) * TAU, q.y + q.h + rand(-.01, .012), 1, rand(1.5, 2.4), { side: .5, tier: i }); put(q.r + .02, j / n(q.r * 250) * TAU, q.y + .025 + .02 * Math.abs(Math.sin(j * .9)), i === 1 ? 1 : 0, rand(1.3, 2.3), { side: 1, tier: i }); }
      const waves = Math.round(q.r * 13); for (let j = 0; j < n(q.r * 560); j++) { const t = rand(0, TAU), k = Math.abs(Math.sin(t * waves / 2)); put(q.r + .012, t, q.y + q.h - .035 - .15 * k * rand(.93, 1.03), 1, rand(1.3, 2.2), { side: 1, tier: i }); } // icing
      for (let j = 0; j < n((q.r * q.r - inner * inner) * 420); j++) put(Math.sqrt(mix(inner * inner, q.r * q.r, Math.random())), rand(0, TAU), q.y + q.h, q.ink, rand(.9, 1.6), { tier: i });
      const roses = Math.round(q.r * 9); if (i < 2) for (let k = 0; k < roses; k++) for (let j = 0; j < n(34); j++) { const w = j * .52, z = .008 + j / 34 * .066; put(q.r + .03, (k + .5) / roses * TAU + Math.cos(w) * z / q.r, q.y + q.h * .4 + Math.sin(w) * z, i ? 1 : 2, rand(1.4, 2.3), { side: 1, tier: i }); } // roses
    });
    for (let j = 0; j < 420 * THIN; j++) put(j % 3 ? 1.24 : 1.17, rand(0, TAU), -.03, 0, rand(1.2, 2.2), { tier: 0 });
    const share = [[TIERS[0], TIERS[1].r, .45], [TIERS[1], TIERS[2].r, .33], [TIERS[2], .12, 1]], candles = []; { let left = many; share.forEach(([q, inner, part], i) => { const n = i === 2 ? left : Math.round(many * part); left -= n; for (let k = 0; k < n; k++) candles.push({ r: i === 2 ? (n > 1 ? .25 : 0) : (q.r + inner) / 2, t: (k + i * .5) / n * TAU, y: q.y + q.h, tier: i, on: true, f: 1, p: rand(0, TAU) }); }); }
    const KEEP = face ? 2 : 2300 / dots.length; // how many of the specks go on to form the number
    const HIGH = .2; candles.forEach((c) => { for (let j = 0; j < 11; j++) put(c.r, c.t, c.y + j / 11 * HIGH, j % 3 ? 1 : 2, 1.9, { tier: c.tier, stick: true }); });
    // the specks that stay longest on a slow device get the most important places in the picture
    let movers = 1; if (face) { const list = dots.filter((o) => !o.stick).sort((m, n) => m.p - n.p); movers = list.length; list.forEach((o, i) => { if (!specks[i]) return; o.f = specks[i]; o.fi = INKS.length + o.f[4]; }); INKS.push(...face.inks); }
    const sprite = (w, h, fn) => { const c = blank(w, h); fn(c.getContext("2d")); return c; };
    const halo = sprite(128, 128, (k) => { const q = k.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, "rgba(255,206,120,.75)"); q.addColorStop(.3, "rgba(255,150,70,.24)"); q.addColorStop(1, "rgba(255,110,50,0)"); k.fillStyle = q; k.fillRect(0, 0, 128, 128); });
    const flame = sprite(48, 96, (k) => { const q = k.createRadialGradient(24, 68, 2, 24, 58, 40); q.addColorStop(0, "#fffef2"); q.addColorStop(.35, "#ffe08a"); q.addColorStop(.75, "#ff9a35"); q.addColorStop(1, "rgba(255,90,30,.2)"); k.fillStyle = q; k.beginPath(); k.moveTo(24, 4); k.bezierCurveTo(30, 34, 46, 50, 42, 72); k.bezierCurveTo(39, 94, 9, 94, 6, 72); k.bezierCurveTo(2, 50, 18, 34, 24, 4); k.fill(); });
    const beads = INKS.map((ink) => sprite(16, 16, (k) => { k.fillStyle = ink; k.globalAlpha = .35; k.beginPath(); k.arc(8, 8, 7.6, 0, TAU); k.fill(); k.globalAlpha = 1; k.beginPath(); k.arc(8, 8, 5.4, 0, TAU); k.fill(); }));
    const mist = sprite(64, 64, (k) => { const q = k.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, "rgba(235,215,220,.34)"); q.addColorStop(1, "rgba(235,215,220,0)"); k.fillStyle = q; k.fillRect(0, 0, 64, 64); });

    function size() {
      W = cv.w; H = cv.h; const o = sec.getBoundingClientRect(), r = area.getBoundingClientRect(), x = r.left - o.left, y = r.top - o.top; S = Math.min(r.width / 2.56, r.height / 2.12, 250); cx = x + r.width / 2; cy = y + r.height / 2 + S * .6; soft = blank(W / 5, H / 5);
      if (face) { const h = Math.min(r.height * 1.16, r.width * face.h / face.w, 640), w = h * face.w / face.h; box = [cx - w / 2, y + Math.max(-h * .03, (r.height - h) / 2 + h * .02), w, h]; dots.forEach((o) => { o.nx = o.f ? box[0] + o.f[0] * w : cx; o.ny = o.f ? box[1] + o.f[1] * h : y + r.height / 2; }); fineDust(); lp.wake(); return; }
      const w = Math.min(r.width * .96, 900), h = r.height * .92, c = blank(w, h), k = c.getContext("2d", { willReadFrequently: true }); k.font = '300px "Gilda Display", Georgia, serif'; const m = k.measureText(number), wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, tall = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, f = Math.min(w / wide, h / tall) * 300 * .94; k.font = f + 'px "Gilda Display", Georgia, serif'; k.lineWidth = f * .018; k.fillText(number, (w - wide * f / 300) / 2 + m.actualBoundingBoxLeft * f / 300, (h - tall * f / 300) / 2 + m.actualBoundingBoxAscent * f / 300); k.strokeText(number, (w - wide * f / 300) / 2 + m.actualBoundingBoxLeft * f / 300, (h - tall * f / 300) / 2 + m.actualBoundingBoxAscent * f / 300);
      const D = k.getImageData(0, 0, c.width, c.height).data, ink = []; for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) if (D[(j * c.width + i) * 4 + 3] > 120) ink.push([i, j]);
      dots.forEach((o) => { const q = ink[Math.floor(Math.random() * ink.length)] || [w / 2, h / 2]; o.nx = cx - w / 2 + q[0] + rand(-1.4, 1.4); o.ny = y + r.height / 2 - h / 2 + q[1] + rand(-1.4, 1.4); }); lp.wake();
    }
    // from the cake to the screen. The last number says how much of it can be seen
    function spotOf(o) { const t = o.t + spin, z = o.r * Math.sin(t), x = o.r * Math.cos(t), k = S * (1 + z * .07); let see = 1; const over = TIERS[o.tier + 1]; if (o.side) see = z > 0 ? 1 : o.side === 1 ? .05 : .3; if (!o.side && over && z < 0 && Math.abs(x) < over.r && o.r <= 1) see = .08; return [cx + x * k, cy - o.y * k * CT + z * k * ST, see]; }

    const ease = (t) => t * t * (3 - 2 * t), lp = loop(sec, (dt, t) => {
      if (!soft) return true; if (b === 1 && forming && (shown === 1 || !face) && (beat = !beat)) return true; // the finished number only shimmers, so every other frame is enough
      const g = cv.g, d = cv.d; g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = "source-over"; g.globalAlpha = 1; g.clearRect(0, 0, W, H);
      if (!calm) { if (going && a < 1) a = Math.min(1, a + dt / 3.4); b = clamp(b + (forming ? dt : -dt) / 2.6, 0, 1); turn = mix(turn, held ? 0 : .22, Math.min(1, dt * 1.4)); spin += turn * dt; } else b = forming ? 1 : 0;
      // on a slower phone or laptop: fewer specks, so that it always stays smooth
      avg = mix(avg, dt, .05); since += dt; if (!calm && avg > .0225 && since > 1 && lite < 3) { lite++; since = 0; avg = .016; } const enough = [1, .74, .56, .42][lite];
      // once the flying specks have drawn her, the finest ones settle in between
      if (face) shown = calm ? (forming ? 1 : 0) : clamp(shown + (!forming ? -dt * 2 : b > .9 ? dt / 1.6 : 0), 0, 1);
      const near = ease(shown), lit = candles.filter((c) => c.on).length, now = t; light = mix(light, forming ? 1 : .34 + .66 * lit / candles.length, calm ? 1 : Math.min(1, dt * 2.5)); wind = mix(wind, blowing || now < until ? 1 : 0, Math.min(1, dt * 7));
      if (!done && a > .97 && wind > .55 && (next -= dt) < 0) { next = 2.3 / candles.length; const on = candles.filter((c) => c.on); if (on.length) out(on[Math.floor(Math.random() * Math.min(on.length, 5))]); }
      if (near > 0) { const R = box[3] * .72; g.globalAlpha = near * .16; g.drawImage(halo, cx - R, box[1] + box[3] * .46 - R, R * 2, R * 2); if (hinted) { g.globalAlpha = near * .26; g.drawImage(hint, ...box); } g.globalAlpha = near; g.drawImage(fine, ...box); }
      g.globalCompositeOperation = "lighter";
      if (a > .2) { g.globalAlpha = .5 * light * (a - .2) * (1 - b * (face ? .85 : .5)); const R = S * 2.6; g.drawImage(halo, cx - R, cy - S * .75 - R, R * 2, R * 2); }
      // the specks, gathered by colour and brightness so that thousands of them stay quick
      const wob = face ? .35 : 1.1, grain = face ? box[3] / face.h * 1.85 * Math.sqrt(Math.max(1, specks.length / (movers * enough))) : 1, bag = Array.from({ length: INKS.length * LEVELS }, () => []);
      for (const o of dots) {
        if (o.p > enough * TAU && !o.stick) continue;
        const e = ease(clamp(a * 1.7 - o.y * .35 - o.d * .3, 0, 1)), n = ease(clamp(b * 1.5 - o.d * .5, 0, 1)), sx = o.u * W, sy = o.v * H, tw = .55 + .45 * Math.sin(t * (1 + o.d * 2.5) + o.p); let x, y, br, size = o.s, ink = o.ink;
        if (e <= 0) { x = sx; y = sy; br = (o.d < .16 ? .9 : .1) * tw; }
        else { const q = spotOf(o), arc = Math.sin(e * Math.PI); x = mix(sx, q[0], e) + Math.cos(o.p + e * 5) * arc * 90; y = mix(sy, q[1], e) + Math.sin(o.p + e * 5) * arc * 60; br = mix(.35, q[2] * light * (.62 + .38 * tw), e); }
        if (n > 0) { const arc = Math.sin(n * Math.PI); x = mix(x, o.nx + Math.sin(t * 1.3 + o.p) * wob, n) + Math.cos(o.p + n * 6) * arc * 170; y = mix(y, o.ny + Math.cos(t * 1.1 + o.p) * wob, n) + Math.sin(o.p + n * 6) * arc * 130; if (face) { if (n > .55 && o.f) ink = o.fi; br = !o.f ? br * (1 - n) : mix(br, o.f[2] * (.82 + .18 * tw) * (1 - near * (o.d < .16 && o.f[3] > 1.12 ? .4 + .6 * (1 - tw) : 1)), n); size = mix(size, o.f ? o.f[3] * grain : size, n); } else { br = o.v > KEEP ? br * (1 - n) : mix(br, .5 + .5 * tw, n); size = mix(size, size * 1.35, n); } }
        const l = Math.round(br * LEVELS); if (l > 0) bag[ink * LEVELS + Math.min(LEVELS, l) - 1].push(x, y, size * (S > 150 ? 1.12 : 1));
      }
      bag.forEach((q, i) => { if (!q.length) return; const dot = beads[i / LEVELS | 0]; g.globalAlpha = (i % LEVELS + 1) / LEVELS; for (let j = 0; j < q.length; j += 3) { const w = q[j + 2] * 1.5; g.drawImage(dot, q[j] - w / 2, q[j + 1] - w / 2, w, w); } });
      // flames
      const show = clamp((a - .82) / .18, 0, 1) * (1 - clamp(b * 4, 0, 1));
      if (show > 0) candles.map((c) => [c, spotOf({ r: c.r, t: c.t, y: c.y + HIGH, tier: c.tier, side: 0 })]).forEach(([c, q]) => {
        c.f = mix(c.f, c.on ? 1 : 0, calm ? 1 : Math.min(1, dt * 9)); c.x = q[0]; c.py = q[1]; if (c.f < .02 || q[2] < .5) return; const k = show * c.f, fl = calm ? 1 : 1 + .1 * Math.sin(t * 11 + c.p) + .06 * Math.sin(t * 23 + c.p * 2), h = S * .19 * k * fl * (1 - wind * .25), w = S * .075 * k, seen = Math.max(q[2], .22);
        g.globalAlpha = seen * k * .8; g.drawImage(halo, q[0] - S * .24, q[1] - S * .3, S * .48, S * .48); g.globalAlpha = seen; g.save(); g.translate(q[0], q[1]); g.transform(1, 0, -(wind * (.95 + .25 * Math.sin(t * 30 + c.p)) + .06 * Math.sin(t * 5 + c.p)), 1, 0, 0); g.drawImage(flame, -w / 2, -h, w, h * 1.04); g.restore();
      });
      if (wind > .05 && !calm) { if (blowing || now < until) for (let i = 0; i < 2; i++) gusts.push({ x: cx - S * rand(1.7, 2.3), y: cy - S * rand(.3, 1.9), l: 1, v: S * rand(5, 8), n: rand(.3, .9) * S }); }
      g.strokeStyle = "#ffeccb"; g.lineCap = "round"; gusts = gusts.filter((o) => (o.l -= dt * 1.7) > 0); gusts.forEach((o) => { o.x += o.v * dt; g.globalAlpha = Math.sin(o.l * Math.PI) * .3; g.lineWidth = 1.4; g.beginPath(); g.moveTo(o.x - o.n, o.y); g.quadraticCurveTo(o.x - o.n / 2, o.y - 7, o.x, o.y); g.stroke(); });
      // a soft bloom: the same picture, small and blurred, laid over itself
      if (b < 1 && lite < 2) { const k = soft.getContext("2d"); k.globalCompositeOperation = "copy"; k.drawImage(cv.el, 0, 0, soft.width, soft.height); g.globalAlpha = .45; g.drawImage(soft, 0, 0, W, H); }
      g.globalCompositeOperation = "source-over"; puffs = puffs.filter((o) => (o.l -= dt * .55) > 0); puffs.forEach((o) => { o.y -= 46 * dt; o.x += Math.sin(o.l * 9 + o.p) * 14 * dt + wind * 30 * dt; const r = S * mix(.3, .06, o.l); g.globalAlpha = Math.sin(o.l * Math.PI) * .8; g.drawImage(mist, o.x - r, o.y - r, r * 2, r * 2); }); g.globalAlpha = 1;
      return !calm;
    });

    function out(c) { if (!c.on || done) return; c.on = false; if (!calm && c.x) puffs.push({ x: c.x, y: c.py - S * .1, l: 1, p: c.p }); const n = candles.filter((q) => q.on).length; sec.style.setProperty("--glow", n / candles.length); if (!n) { done = true; blowing = false; until = 0; all.disabled = true; setTimeout(finish, calm ? 0 : 1300); } lp.wake(); }
    function finish() { forming = true; wish.classList.add("off"); final.classList.remove("off"); all.hidden = true; again.hidden = up.hidden = false; shots = 0; clock = 1.5; lp.wake(); if (!calm) fire.wake(); }
    // press and hold to blow. A short tap is one short breath
    const breath = (s) => { until = Math.max(until, performance.now() / 1000 + s); if (calm) candles.slice().forEach(out); lp.wake(); };
    all.addEventListener("pointerdown", (e) => { if (e.button) return; blowing = true; all.classList.add("blowing"); breath(.65); }); ["pointerup", "pointercancel", "pointerleave", "blur"].forEach((n) => all.addEventListener(n, () => { blowing = false; all.classList.remove("blowing"); })); all.addEventListener("contextmenu", (e) => e.preventDefault());
    all.addEventListener("click", (e) => { if (!e.detail) breath(1); });
    // turn the cake with a finger or the mouse, tap a flame to blow it out
    let held = null; area.addEventListener("pointerdown", (e) => { held = { x: e.clientX, m: 0 }; }); addEventListener("pointermove", (e) => { if (!held) return; const d = e.clientX - held.x; held.x = e.clientX; held.m += Math.abs(d); spin -= d * .008; turn = clamp(-d * .35, -5, 5); if (calm) lp.wake(); });
    addEventListener("pointerup", (e) => { if (!held) return; const tap = held.m < 8; held = null; if (!tap || done || a < .97) return; const o = cv.el.getBoundingClientRect(), x = e.clientX - o.left, y = e.clientY - o.top; candles.filter((c) => c.on && Math.hypot(c.x - x, c.py - S * .08 - y) < Math.max(26, S * .17)).forEach(out); }); addEventListener("pointercancel", () => (held = null));
    /* These two appear right under the finger that was blowing, so only a press that began on them counts. */
    let from = null; addEventListener("pointerdown", (e) => (from = e.target), true); const own = (e) => !e.detail || e.currentTarget.contains(from);
    again.addEventListener("click", (e) => { if (!own(e)) return; done = forming = false; all.disabled = false; candles.forEach((c) => (c.on = true)); sec.style.setProperty("--glow", 1); wish.classList.remove("off"); final.classList.add("off"); again.hidden = up.hidden = true; all.hidden = false; lp.wake(); });
    up.addEventListener("click", (e) => own(e) && (glide ? glide.scrollTo(0, { duration: 2.6 }) : scrollTo(0, 0)));
    document.fonts.load('80px "Gilda Display"').catch(() => {}).then(() => { cv.onsize = size; size(); });
    if (!calm) ScrollTrigger.create({ trigger: area, start: "top 62%", once: true, onEnter: () => { going = true; } });

    /* Fireworks */
    const fw = canvasOf($("#fireworks"), 1); let rockets = [], sparks = [], clock = 0, shots = 0;
    const hues = [["#ffe2a0", "#d9b36c"], ["#ffb3a8", "#e0566a"], ["#fff3dc", "#f3d2a0"], ["#ff8f9c", "#b3324a"]];
    const fire = loop(sec, (dt) => {
      const g = fw.g, W = fw.w, H = fw.h; g.globalCompositeOperation = "destination-out"; g.fillStyle = "rgba(0,0,0,.09)"; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "lighter";
      if (done && (clock -= dt) < 0) { clock = shots < 14 ? rand(.18, .5) : rand(1, 2.2); shots++; const wide = W > 700, y = (wide ? rand(.1, .5) : rand(.3, .52)) * H, side = rand(.05, wide ? .27 : .34); rockets.push({ x: (shots % 2 ? side : 1 - side) * W, y: H, v: Math.sqrt(2 * 340 * (H - y)), to: y, c: hues[Math.floor(rand(0, 4))] }); }
      rockets = rockets.filter((r) => {
        const y0 = r.y; r.v -= 340 * dt; r.y -= r.v * dt; g.strokeStyle = "rgba(255,226,170,.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(r.x, y0); g.lineTo(r.x, r.y); g.stroke(); if (r.y > r.to && r.v > 18) return true;
        { const f = g.createRadialGradient(r.x, r.y, 0, r.x, r.y, 130); f.addColorStop(0, "rgba(255,240,205,.75)"); f.addColorStop(1, "rgba(255,190,120,0)"); g.fillStyle = f; g.fillRect(r.x - 130, r.y - 130, 260, 260); }
        const n = W < 700 ? 80 : 140, pow = rand(170, 330) * (W < 700 ? .72 : 1) * Math.min(1.15, W / 800 + .45); for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rand(-.05, .05), s = pow * Math.sqrt(rand(.12, 1)); sparks.push({ x: r.x, y: r.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: rand(1.1, 2.3), c: r.c[i % 2], r: rand(1.3, 2.9) }); } return false;
      });
      sparks = sparks.filter((s) => (s.l -= dt) > 0); if (sparks.length > 1100) sparks.splice(0, sparks.length - 1100);
      sparks.forEach((s) => { const px = s.x, py = s.y; s.vx *= 1 - 1.3 * dt; s.vy = s.vy * (1 - 1.3 * dt) + 62 * dt; s.x += s.vx * dt; s.y += s.vy * dt; g.globalAlpha = Math.min(1, s.l) * (s.l < .6 ? rand(.4, 1) : 1); g.strokeStyle = s.c; g.lineWidth = s.r; g.beginPath(); g.moveTo(px, py); g.lineTo(s.x, s.y); g.stroke(); }); g.globalAlpha = 1;
      if (!done && !sparks.length && !rockets.length) { g.globalCompositeOperation = "source-over"; g.clearRect(0, 0, W, H); return false; }
      return true;
    });
  })();

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener("load", () => ScrollTrigger.refresh());
})();
