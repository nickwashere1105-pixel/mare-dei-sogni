// Mare dei Sogni — Gear 3: giant fists and feet, and the stones they break.
// The giant hand is not the small one enlarged: it is modelled again with rounded shapes (back of the hand, four fingers, thumb with its nail),
// lit from above in four tones and inked line by line, at the exact size needed. Every size is painted once and kept.
'use strict';
window.GIANT = (() => {
  const OUT = '#16110d', CACHE = new Map(), mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // shapes = [{ x, y, rx, ry, rot, p, c, flat }] in pixels, painted in order; every shape gets its own ink line, the whole gets a dark outline
  function model(w, h, shapes, tone, marks = []) {
    const c = mk(w, h), g = c.getContext('2d'), im = g.createImageData(w, h), d = im.data, own = new Int16Array(w * h).fill(-1), hex = (s) => { const n = parseInt(s.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
    const put = (i, s) => { const [r, gg, b] = hex(s); d[i * 4] = r; d[i * 4 + 1] = gg; d[i * 4 + 2] = b; d[i * 4 + 3] = 255; };
    shapes.forEach((q, si) => {
      const a = (q.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a), p = q.p || 2.3, T = { hi: tone(q.c, .2), base: q.c, lo: tone(q.c, -.2), deep: tone(q.c, -.38), ink: tone(q.c, -.62) }, R = Math.max(q.rx, q.ry) + 2;
      for (let y = Math.max(0, Math.floor(q.y - R)); y < Math.min(h, q.y + R); y++) for (let x = Math.max(0, Math.floor(q.x - R)); x < Math.min(w, q.x + R); x++) {
        const dx = x + .5 - q.x, dy = y + .5 - q.y, u = (dx * ca + dy * sa), v = (-dx * sa + dy * ca), k = Math.abs(u / q.rx) ** p + Math.abs(v / q.ry) ** p, i = y * w + x;
        if (k <= 1) { own[i] = si; const nx = u / q.rx, ny = v / q.ry, l = -(nx * ca - ny * sa) * .42 - (nx * sa + ny * ca) * .8; put(i, q.flat ? T.base : l > .5 ? T.hi : l > -.32 ? T.base : l > -.66 ? T.lo : T.deep); }
        else if (!q.soft && Math.abs(u / (q.rx + 1)) ** p + Math.abs(v / (q.ry + 1)) ** p <= 1 && own[i] >= 0) put(i, T.ink);
      }
    });
    g.putImageData(im, 0, 0); for (const [x0, y0, x1, y1, col] of marks) { g.fillStyle = col; const n = Math.max(1, Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const x = Math.round(x0 + (x1 - x0) * i / n), y = Math.round(y0 + (y1 - y0) * i / n); if (own[y * w + x] >= 0) g.fillRect(x, y, 1, 1); } }
    const e = g.getImageData(0, 0, w, h), s = e.data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && own[y * w + x] >= 0; g.fillStyle = OUT; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x, y, 1, 1);
    return c;
  }
  const kept = (key, f) => { let c = CACHE.get(key); if (!c) { if (CACHE.size > 260) CACHE.clear(); c = f(); CACHE.set(key, c); } return c; };
  // view: side (knuckles to the right), front (coming at you), back (going away)
  function fistArt(n, view, skin, tone) {
    return kept(`f${n}${view}${skin}`, () => {
      const m = 3, w = n + m * 2, S = [], q = (x, y, rx, ry, o = {}) => S.push({ x: m + x * n, y: m + y * n, rx: rx * n, ry: ry * n, c: skin, ...o }), dk = tone(skin, -.42), hi = tone(skin, .42), M = [], l = (a, b, c, d, col = dk) => n > 15 && M.push([m + a * n, m + b * n, m + c * n, m + d * n, col]);
      if (view === 'side') {
        q(.37, .5, .37, .47, { p: 2.5 }); q(.72, .16, .25, .145, { p: 2.6, rot: 6 }); q(.755, .385, .245, .14, { p: 2.7 }); q(.74, .605, .245, .135, { p: 2.7 }); q(.69, .82, .235, .125, { p: 2.6, rot: -6 });
        q(.44, .68, .3, .135, { p: 2.4, rot: -14 }); q(.63, .63, .075, .07, { p: 3, rot: -14, c: tone(skin, .35), flat: 1 });
        l(.16, .2, .27, .13); l(.2, .27, .33, .18); l(.12, .55, .2, .5); l(.62, .1, .7, .07, hi); l(.66, .33, .74, .3, hi); l(.65, .55, .73, .52, hi); l(.86, .13, .9, .18); l(.88, .36, .92, .41); l(.3, .74, .4, .7);
      } else if (view === 'front') {
        q(.5, .5, .48, .44, { p: 2.6 }); for (let i = 0; i < 4; i++) q(.155 + i * .23, .41 + (i === 3 ? .02 : i === 0 ? .015 : 0), .125, .33 - (i === 3 ? .03 : 0), { p: 2.7 });
        q(.4, .8, .35, .135, { p: 2.5, rot: -6 }); q(.66, .765, .065, .07, { p: 3, c: tone(skin, .35), flat: 1 });
        for (let i = 0; i < 4; i++) { l(.1 + i * .23, .2, .17 + i * .23, .17, hi); l(.1 + i * .23, .52, .2 + i * .23, .52); } l(.2, .84, .3, .83);
      } else {
        for (let i = 0; i < 4; i++) q(.17 + i * .22, .2 + (i === 0 || i === 3 ? .05 : 0), .135, .17, { p: 2.4 }); q(.5, .58, .47, .42, { p: 2.6 });
        for (let i = 0; i < 4; i++) l(.24 + i * .175, .3, .3 + i * .13, .62); l(.2, .78, .34, .86); l(.66, .3, .78, .27, hi);
      }
      return model(w, w, S, tone, M);
    });
  }
  // a giant shoe, sole down. side: toes to the right. front: toe cap. sole: seen from below
  function footArt(n, view, shoe, tone) {
    return kept(`s${n}${view}${shoe}`, () => {
      const m = 3, W = view === 'side' ? Math.round(n * 1.35) : n, w = W + m * 2, h = n + m * 2, S = [], q = (x, y, rx, ry, o = {}) => S.push({ x: m + x * W, y: m + y * n, rx: rx * W, ry: ry * n, c: shoe, ...o }), sole = '#c9b48a', M = [], hi = tone(shoe, .45), l = (a, b, c, d, col = hi) => M.push([m + a * W, m + b * n, m + c * W, m + d * n, col]);
      if (view === 'side') { q(.29, .3, .22, .33, { p: 3 }); q(.29, .62, .28, .31, { p: 2.6 }); q(.62, .66, .37, .26, { p: 2.5 }); q(.5, .91, .49, .1, { p: 5, c: sole }); l(.44, .36, .56, .46); l(.48, .3, .6, .4); l(.38, .44, .5, .55); l(.7, .5, .84, .54); for (let i = 0; i < 6; i++) l(.08 + i * .16, .9, .08 + i * .16, .98, '#8a7448'); }
      else if (view === 'front') { q(.5, .34, .34, .36, { p: 2.6 }); q(.5, .62, .46, .33, { p: 2.5 }); q(.5, .91, .49, .1, { p: 5, c: sole }); l(.34, .36, .66, .36); l(.33, .46, .67, .46); l(.28, .6, .4, .56); }
      else { q(.5, .5, .42, .49, { p: 2.7, c: shoe }); q(.5, .5, .36, .44, { p: 2.7, c: sole }); for (let i = 1; i < 8; i++) l(.22, .1 + i * .1, .78, .1 + i * .1, '#8a7448'); }
      return model(w, h, S, tone, M);
    });
  }
  const disc = (r, c) => kept(`d${r}${c}`, () => { const n = r * 2 + 1, k = mk(n, n), g = k.getContext('2d'); g.fillStyle = c; for (let y = 0; y < n; y++) { const dy = y - r, h = Math.floor(Math.sqrt(Math.max(0, (r + .35) ** 2 - dy * dy))); g.fillRect(r - h, y, h * 2 + 1, 1); } return k; });
  const ROUND = [], round = (r) => ROUND[r] || (ROUND[r] = { n: r * 2 + 1, a: Array.from({ length: r * 2 + 1 }, (_, y) => r - Math.floor(Math.sqrt(Math.max(0, (r + .35) ** 2 - (y - r) ** 2)))) }); // the same disc for a pen (see sprite.js)
  const stamp = (g, r, c, x, y) => { r = Math.max(1, Math.round(r)); x = Math.round(x) - r; y = Math.round(y) - r; if (!(g.stamp && g.stamp(round(r), c, x, y))) g.drawImage(disc(r, c), x, y); };
  // an inflated limb: P = path, w0 → w1 = thickness from the body to the wrist or ankle. bulge = air travelling along it (0-1)
  function limb(g, P, q, w0, w1, o = {}) {
    const r = (k) => { let v = w0 / 2 + (w1 - w0) / 2 * Math.min(1, k * (o.fast || 1.25)) ** (o.pow || .8); if (o.bulge != null) v += w1 * .22 * Math.exp(-(((k - o.bulge) / .13) ** 2)); return Math.max(1, v); }, n = P.length, sk = q.skin, sl = q.sleeve, cut = o.cut ?? .16, C = (k) => (k < cut ? sl : sk), step = Math.max(1, Math.floor(n / 46)), L = []; for (let i = 0; i < n; i += step) L.push(P[i]); if (L[L.length - 1] !== P[n - 1]) L.push(P[n - 1]);
    for (const p of L) stamp(g, r(p[2]) + 1, OUT, p[0], p[1]); for (const p of L) stamp(g, r(p[2]), q.tone(C(p[2]), -.36), p[0], p[1]); for (const p of L) { const v = r(p[2]); if (v > 2.5) stamp(g, v * .93, q.tone(C(p[2]), -.17), p[0] - v * .06, p[1] - v * .1); } for (const p of L) { const v = r(p[2]); stamp(g, v * .74, C(p[2]), p[0] - v * .14, p[1] - v * .24); } for (const p of L) { const v = r(p[2]); if (v > 4) stamp(g, v * .24, q.tone(C(p[2]), .22), p[0] - v * .28, p[1] - v * .56); }
    g.fillStyle = q.tone(sk, -.5); for (const k of [.36, .58, .8]) { const p = L[Math.min(L.length - 1, Math.round(k * L.length))]; if (!p || p[2] < cut) continue; const v = r(p[2]); if (v < 5) continue; for (let j = 0; j < 3; j++) for (let i = 0; i < v * .4; i++) g.fillRect(Math.round(p[0] + j * 2 - v * .1 + i * .5), Math.round(p[1] - v * .1 + i - j), 1, 1); } // the little strokes of stretched skin
    const e = L.find((p) => p[2] >= cut); if (e && cut > 0) { const v = r(e[2]); g.fillStyle = q.tone(sl, -.35); }
  }
  // draws a fist or a shoe with its centre in x, y. a = where it is going
  function hand(g, x, y, a, q, n) { n = Math.max(8, Math.round(n)); const c = Math.cos(a), s = Math.sin(a), side = Math.abs(c) > .5, A = fistArt(n, side ? 'side' : s > 0 ? 'front' : 'back', q.skin, q.tone), h = A.width / 2; g.save(); g.translate(Math.round(x), Math.round(y)); if (side) { const f = c < 0 ? -1 : 1; g.scale(f, 1); const r = Math.round(Math.atan2(s, Math.abs(c)) * 180 / Math.PI / 15) * 15; if (r) g.rotate(r * Math.PI / 180); } g.imageSmoothingEnabled = false; g.drawImage(A, -Math.round(h), -Math.round(h)); g.restore(); }
  function foot(g, x, y, a, q, n, rot = 0) { n = Math.max(8, Math.round(n)); const c = Math.cos(a), side = Math.abs(c) > .5, A = footArt(n, side ? 'side' : rot < -60 ? 'sole' : 'front', q.shoe, q.tone); g.save(); g.translate(Math.round(x), Math.round(y)); if (side) { g.scale(c < 0 ? -1 : 1, 1); const r = Math.round(rot / 15) * 15; if (r) g.rotate(r * Math.PI / 180); } g.imageSmoothingEnabled = false; g.drawImage(A, -Math.round(A.width * (side ? .42 : .5)), -Math.round(A.height / 2)); g.restore(); }

  // ---------- stones ----------
  const ROCK = Array.from({ length: 40 }, () => ({ on: false })); let live = 0, nx = 0;
  function rocks(x, y, n, power = 1, dir = null) { for (let i = 0; i < n; i++) { const q = ROCK[nx = (nx + 1) % 40]; if (!q.on) live++; const a = dir == null ? Math.random() * 6.283 : dir + (Math.random() - .5) * 1.6, v = (40 + Math.random() * 90) * power; Object.assign(q, { on: true, x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 4, z: 3, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6, vz: (70 + Math.random() * 110) * power, t: 0, life: .8 + Math.random() * .5, s: 2 + Math.floor(Math.random() * 5), f: Math.floor(Math.random() * 4), hop: 0 }); } }
  function tick(dt) { if (!live) return; for (const q of ROCK) { if (!q.on) continue; q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.vz -= 420 * dt; if (q.z < 0) { q.z = 0; if (q.hop++ < 2) { q.vz = -q.vz * .38; q.vx *= .5; q.vy *= .5; } else { q.vz = q.vx = q.vy = 0; } } if (q.t > q.life + .5) { q.on = false; live--; } } }
  function draw(g) { if (!live) return; for (const q of ROCK) { if (!q.on || (q.t > q.life && Math.floor(q.t * 20) % 2)) continue; const s = q.s, X = Math.round(q.x), Y = Math.round(q.y), Z = Math.round(q.y - q.z), f = q.hop > 2 ? 0 : (Math.floor(q.t * 14) + q.f) % 4; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(X - 1, Y, s, 1); g.fillStyle = OUT; g.fillRect(X - 1, Z - s, s + 2, s + 1); g.fillRect(X, Z - s - 1, s, s + 3); g.fillStyle = '#8a8478'; g.fillRect(X, Z - s, s, s + 1); g.fillStyle = '#c4beb0'; if (f % 2) g.fillRect(X, Z - s, Math.ceil(s / 2), Math.ceil(s * .7)); else g.fillRect(X, Z - s, s, Math.ceil(s / 2)); g.fillStyle = '#5a5448'; g.fillRect(X + (f < 2 ? s - 1 : 0), Z - 1, 1, 1); } }
  return { model, kept, stamp, fistArt, footArt, limb, hand, foot, rocks, tick, draw, get stones() { return live; } };
})();
