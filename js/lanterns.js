/* The night sky full of lanterns. You do not need to edit this file. */
window.makeLanterns = function (canvas, label) {
  "use strict";
  const g = canvas.getContext("2d"), TAU = 6.2832;
  const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), rand = (a, b) => a + Math.random() * (b - a);

  /* ---------- One paper lantern, lit from inside ---------- */
  function paper(text) {
    const c = sheet(400, 500), k = c.getContext("2d");
    const body = () => { k.beginPath(); k.moveTo(64, 160); k.bezierCurveTo(62, 54, 134, 18, 200, 18); k.bezierCurveTo(266, 18, 338, 54, 336, 160); k.bezierCurveTo(338, 270, 304, 380, 286, 446); k.quadraticCurveTo(200, 470, 114, 446); k.bezierCurveTo(96, 380, 62, 270, 64, 160); k.closePath(); };
    body(); let q = k.createRadialGradient(200, 410, 14, 200, 330, 340);
    [[0, "#fffbe6"], [.12, "#ffe9a6"], [.32, "#ffbf5c"], [.56, "#f5812f"], [.8, "#c63f27"], [1, "#7c1622"]].forEach(([o, s]) => q.addColorStop(o, s)); k.fillStyle = q; k.fill();
    k.save(); body(); k.clip();
    q = k.createLinearGradient(60, 0, 340, 0); [[0, "rgba(80,6,16,.72)"], [.2, "rgba(130,20,20,.2)"], [.5, "rgba(255,220,140,.1)"], [.8, "rgba(130,20,20,.22)"], [1, "rgba(80,6,16,.74)"]].forEach(([o, s]) => q.addColorStop(o, s)); k.fillStyle = q; k.fillRect(0, 0, 400, 500);
    // wire ribs and paper folds
    [-1, -.62, -.24, .24, .62, 1].forEach((x) => { k.beginPath(); k.moveTo(200 + x * 34, 18); k.bezierCurveTo(200 + x * 150, 70, 200 + x * 142, 260, 200 + x * 86, 452); k.strokeStyle = "rgba(110,22,18,.3)"; k.lineWidth = 3.5; k.stroke(); k.strokeStyle = "rgba(255,236,180,.26)"; k.lineWidth = 1.5; k.stroke(); });
    for (let i = 0; i < 60; i++) { const x = rand(60, 340), y = rand(20, 440); k.beginPath(); k.moveTo(x, y); k.lineTo(x + rand(-16, 16), y + rand(20, 80)); k.strokeStyle = Math.random() < .5 ? "rgba(255,240,190,.07)" : "rgba(110,20,20,.07)"; k.lineWidth = rand(1, 5); k.stroke(); }
    if (text) { k.font = '168px "Gilda Display", Georgia, serif'; k.textAlign = "center"; k.textBaseline = "middle"; const w = k.measureText(text).width; if (w > 200) k.font = Math.floor(168 * 200 / w) + 'px "Gilda Display", Georgia, serif'; k.shadowColor = "rgba(255,226,150,.9)"; k.shadowBlur = 16; k.fillStyle = "#7a1420"; k.fillText(text, 200, 222); k.shadowBlur = 0; k.fillText(text, 200, 222); }
    k.restore();
    k.beginPath(); k.ellipse(200, 447, 87, 13, 0, 0, TAU); k.fillStyle = "#5a1214"; k.fill(); k.beginPath(); k.ellipse(200, 447, 76, 8, 0, 0, TAU); k.fillStyle = "#ffdf8d"; k.fill(); k.strokeStyle = "#d9a24e"; k.lineWidth = 4; k.beginPath(); k.ellipse(200, 447, 87, 13, 0, 0, TAU); k.stroke();
    return c;
  }
  const half = (c) => { const o = sheet(c.width / 2, c.height / 2), k = o.getContext("2d"); k.imageSmoothingQuality = "high"; k.drawImage(c, 0, 0, o.width, o.height); return o; };
  const plain = [paper("")]; for (let i = 0; i < 4; i++) plain.push(half(plain[i]));
  const soft = (() => { const o = sheet(110, 130), k = o.getContext("2d"); k.drawImage(plain[4], 26, 28, 58, 74); const p = sheet(26, 31), q = p.getContext("2d"); q.drawImage(o, 0, 0, 26, 31); const r = sheet(220, 260), z = r.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(p, 0, 0, 220, 260); return r; })();
  const halo = (() => { const c = sheet(256, 256), k = c.getContext("2d"), q = k.createRadialGradient(128, 128, 0, 128, 128, 128); [[0, "rgba(255,190,96,.75)"], [.16, "rgba(255,150,64,.36)"], [.42, "rgba(232,86,44,.12)"], [1, "rgba(200,40,40,0)"]].forEach(([o, s]) => q.addColorStop(o, s)); k.fillStyle = q; k.fillRect(0, 0, 256, 256); return c; })();
  const cloud = (() => { const c = sheet(700, 300), k = c.getContext("2d"); for (let i = 0; i < 70; i++) { const a = rand(0, TAU), d = Math.sqrt(Math.random()), x = 350 + Math.cos(a) * d * 230, y = 165 + Math.sin(a) * d * 62, r = rand(38, 108), q = k.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, y > 170 ? "rgba(214,98,84,.13)" : "rgba(120,34,58,.15)"); q.addColorStop(1, "rgba(90,20,44,0)"); k.fillStyle = q; k.fillRect(x - r, y - r, 2 * r, 2 * r); } return c; })();
  let main = paper(label);

  /* ---------- The scene ---------- */
  let W = 1, H = 1, stars = [], field = [], clouds = [], hills = [], ripples = [], big = 100, home = 0;
  const TRAVEL = 2.7, SEA = .8;
  const sky = [[-.3, 60, 14, 30], [0, 226, 132, 78], [.09, 186, 78, 66], [.26, 112, 30, 48], [.55, 62, 13, 34], [1.2, 34, 6, 22], [2.2, 20, 4, 16], [4, 12, 2, 11]];
  const tone = (a) => { let i = 1; while (i < sky.length - 1 && sky[i][0] < a) i++; const p = sky[i - 1], q = sky[i], t = clamp((a - p[0]) / (q[0] - p[0]), 0, 1); return "rgb(" + [1, 2, 3].map((n) => Math.round(mix(p[n], q[n], t))) + ")"; };
  function build() {
    const small = W < 700; big = Math.min(H * .215, W * .42, 230); home = H * (H < 500 ? .72 : .695);
    stars = Array.from({ length: small ? 130 : 240 }, () => ({ x: Math.random() * W, y: rand(-TRAVEL * .16 * H, H * .7), r: rand(.4, 1.5), p: rand(0, TAU), s: rand(.5, 1.7) }));
    field = Array.from({ length: small ? 120 : 210 }, () => {
      const z = Math.pow(Math.random(), 2.1), par = .22 + .95 * z, top = -TRAVEL * par * H - 120; let x = Math.random();
      if (z > .3) x = Math.random() < .5 ? rand(-.03, small ? .13 : .2) : rand(small ? .87 : .8, 1.03);
      return { x, z, par, top, len: H * mix(.74, .95, z) - top, y0: Math.random(), h: mix(11, small ? 74 : 118, z), v: mix(5, 20, z), p: rand(0, TAU), a: mix(.62, 1, Math.min(1, z * 2)) };
    }).sort((a, b) => a.z - b.z);
    clouds = Array.from({ length: 9 }, (_, i) => ({ x: rand(-.25, .95), y: -rand(.75, 2.3) * H, w: rand(.7, 1.5) * Math.max(W, 620), par: rand(.85, 1.25), a: rand(.6, 1), d: i % 2 ? 1 : -1 }));
    hills = [[.055, .6, "#5a1a2e"], [.036, 1.3, "#33091c"]].map(([h, f, c], n) => { const pts = []; for (let i = 0; i <= 60; i++) { const x = i / 60; pts.push([x * W, h * H * (.55 + .3 * Math.sin(x * 6 * f + 1 + n * 2.4) + .2 * Math.sin(x * 15 * f + n))]); } return { pts, c, par: .5 + n * .2 }; });
    ripples = Array.from({ length: small ? 70 : 150 }, () => ({ x: Math.random(), y: Math.pow(Math.random(), 1.4), w: rand(.02, .1), p: rand(0, TAU) }));
  }
  function lamp(img, x, y, h, tilt, a, glow) {
    const w = h * .8; g.globalCompositeOperation = "lighter"; g.globalAlpha = a * glow; const r = h * 2.3; g.drawImage(halo, x - r, y - r + h * .12, r * 2, r * 2); g.globalCompositeOperation = "source-over"; g.globalAlpha = a;
    g.save(); g.translate(x, y); g.rotate(tilt); g.drawImage(img, -w / 2, -h / 2, w, h); g.restore();
  }
  // s: lift (px the finger has pushed), cam (0 to 1, how high we are), speed, rise and grow (0 to 1), show (main lantern visible)
  function draw(t, s) {
    const cam = s.cam * TRAVEL * H + s.lift * .16, horizon = SEA * H + cam * .62;
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    const q = g.createLinearGradient(0, 0, 0, H); for (let i = 0; i <= 10; i++) q.addColorStop(i / 10, tone((horizon - i / 10 * H) / H)); g.fillStyle = q; g.fillRect(0, 0, W, H);
    // stars stretch into lines when we fly
    const streak = Math.min(90, Math.abs(s.speed) * H * TRAVEL * .035); g.strokeStyle = g.fillStyle = "#ffe9c8"; g.lineCap = "round";
    stars.forEach((o) => { const y = o.y + cam * .16; if (y < -5 || y > Math.min(H, horizon - H * .12)) return; g.globalAlpha = (.35 + .45 * Math.sin(t * o.s + o.p)) * clamp((horizon - y) / H * 1.7 - .3, .1, 1); if (g.globalAlpha < .03) return; if (streak > 2) { g.lineWidth = o.r * 1.3; g.beginPath(); g.moveTo(o.x, y); g.lineTo(o.x, y - streak * o.r); g.stroke(); } else { g.beginPath(); g.arc(o.x, y, o.r, 0, TAU); g.fill(); } });
    g.globalAlpha = 1;
    if (horizon < H + 90) {
      hills.forEach((h) => { const b = SEA * H + cam * .62; g.fillStyle = h.c; g.beginPath(); g.moveTo(0, b + 2); h.pts.forEach(([x, y]) => g.lineTo(x, b - y)); g.lineTo(W, b + 2); g.fill(); });
      const sea = g.createLinearGradient(0, horizon, 0, horizon + H * .22); sea.addColorStop(0, "#8a3038"); sea.addColorStop(.12, "#4d1228"); sea.addColorStop(1, "#170411"); g.fillStyle = sea; g.fillRect(0, horizon, W, H - horizon + 2);
      g.globalCompositeOperation = "lighter";
      field.forEach((o) => { if (o.z > .5) return; const y = o.sy; if (y == null || y > horizon || y < horizon - H * .6) return; const n = (horizon - y) / H, x = o.sx, yy = horizon + 4 + n * H * .26, w = o.h * 1.3 * (1 + .3 * Math.sin(t * 1.7 + o.p)); g.globalAlpha = .2 * (1 - n); g.drawImage(halo, x - w, yy - o.h * 1.1, w * 2, o.h * 3.4); });
      if (s.show) { const n = clamp(s.lift / H, 0, 1); for (let i = 0; i < 9; i++) { const yy = horizon + 5 + i * H * .021 + n * 26, w = big * (1.05 - i * .045) * (1 + .13 * Math.sin(t * 2.1 + i * 1.7)); g.globalAlpha = (.52 - i * .045) * (1 - n); g.drawImage(halo, W / 2 - w + Math.sin(t * 1.3 + i * 1.1) * 6, yy - 9, w * 2, 22); } }
      ripples.forEach((o) => { const y = horizon + 3 + o.y * H * .2; if (y > H) return; const c = 1 - Math.min(1, Math.abs(o.x - .5) * 2.1); g.globalAlpha = (.06 + .26 * c) * (.5 + .5 * Math.sin(t * 1.4 + o.p)); g.fillStyle = "#ffb469"; const w = o.w * W * (.4 + o.y); g.fillRect(o.x * W - w / 2 + Math.sin(t * .6 + o.p) * 8, y, w, 1 + o.y * 1.3); });
      g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    }
    const near = []; field.forEach((o) => {
      const y = o.top + (((o.y0 - t * o.v / o.len) % 1) + 1) % 1 * o.len, sy = y + cam * o.par, edge = Math.min(1, (o.len + o.top - y) / 60); o.sy = sy; o.sx = o.x * W + Math.sin(t * .35 + o.p) * (6 + 16 * o.z); if (sy < -o.h * 2 || sy > H + o.h * 2) return;
      if (o.z > .82) { near.push(o); return; }
      const need = o.h * 1.4; let i = 0; while (i < plain.length - 1 && plain[i + 1].height > need) i++; const zone = clamp(1.5 - Math.hypot((o.sx - W / 2) / (W < 700 ? W * .5 : Math.min(W * .3, H * .5)), (sy - H * .28) / (H * .25)), 0, .85) * clamp(1 - s.cam * 8, 0, 1); // stay out of the way of the name
      lamp(plain[i], o.sx, sy, o.h, Math.sin(t * .5 + o.p) * .07, o.a * clamp(edge, 0, 1) * (1 - zone), .55 + .12 * Math.sin(t * 3 + o.p * 5));
    });
    g.globalAlpha = 1; clouds.forEach((c) => { const y = c.y + cam * c.par; if (y < -c.w * .5 || y > H + 40) return; g.globalAlpha = c.a; g.drawImage(cloud, c.x * W + c.d * t * 5 % 60, y, c.w, c.w * .43); });
    near.forEach((o) => { const w = o.h * 1.9; g.globalAlpha = .62; g.drawImage(soft, o.sx - w / 2, o.sy - w * .6, w, w * 1.18); });
    if (s.show) {
      const bob = Math.sin(t * 1.15) * 5 * (1 - s.rise), y = mix(home - s.lift + bob, H * .41, s.rise), h = big * mix(1, 5.2, s.grow * s.grow), x = W / 2 + Math.sin(t * .8) * 4 * (1 - s.rise) + Math.sin(s.rise * 6.3) * W * .03;
      lamp(main, x, y, h, Math.sin(t * .8) * .025 + Math.sin(s.rise * 6.3) * .09, 1, 1 + .1 * Math.sin(t * 7) + s.rise * .4);
      // sparks trail behind while it flies
      if (s.speed > .02) { g.globalCompositeOperation = "lighter"; g.fillStyle = "#ffc06a"; for (let i = 0; i < 26; i++) { const k = (i / 26 + t * .9) % 1; g.globalAlpha = (1 - k) * Math.min(1, s.speed * 2.5); g.beginPath(); g.arc(x + Math.sin(i * 12.9 + t * 2) * h * (.12 + .28 * k), y + h * .45 + k * H * .5, 1.6 * (1 - k) + .5, 0, TAU); g.fill(); } }
    }
    g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
  }
  return {
    size(d) { W = canvas.clientWidth || 1; H = canvas.clientHeight || 1; canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingQuality = "medium"; build(); },
    relabel(text) { main = paper(text); }, draw,
    get spot() { return { y: home, h: big, w: big * .8, H }; }
  };
};
