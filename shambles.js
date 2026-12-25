// Mare dei Sogni: Shambles, the exchange of the Ope Ope no Mi. Two things inside a ROOM change places in one moment.
// Here are its times, its pictures and its sounds. Who may be exchanged, and where everybody ends up, is decided in game.js (section SHAMBLES).
'use strict';
window.SHAMBLES = (() => {
  const { PI, sin, cos, round, floor, min, max, abs, hypot, atan2 } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  // on = the gesture (start, middle, end) · swap = when the two change places, on the clock of the gesture · away = seconds in which the bodies come apart before it, back = in which they are whole again · tail = the ring and the pieces after it
  const CFG = { on: [.24, .08, .2], swap: .28, far: .16, away: .07, back: .14, tail: .5, word: .62 };
  const C = { navy: '#0d2170', deep: '#1656c8', blue: '#2f8cf0', cyan: '#35d0e6', pale: '#a8f2fa', white: '#ffffff' };
  const R = (g, c, x, y, w = 1, h = w) => { g.fillStyle = c; g.fillRect(round(x), round(y), w, h); };
  const line = (g, x0, y0, x1, y1, c, w = 1) => { const n = max(1, round(max(abs(x1 - x0), abs(y1 - y0)))); g.fillStyle = c; for (let i = 0; i <= n; i++) g.fillRect(round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n), w, w); };

  // ================= the ring on the ground: ten drawings =================
  // [half width, how much of the circle is there, blades of light inside, thickness]
  const STAGES = [[3, 1, 0, 2], [8, 1, 0, 2], [16, 1, 3, 2], [21, 1, 6, 2], [24, 1, 8, 2], [25, 1, 9, 2], [25, 1, 7, 2], [25, .9, 3, 2], [27, .62, 0, 1], [29, .34, 0, 1]], RINGS = [];
  function ring(i) {
    if (RINGS[i]) return RINGS[i]; const [w, part, blades, th] = STAGES[i], c = document.createElement('canvas'); c.width = 72; c.height = 40; const g = c.getContext('2d'), X = 36, Y = 26, h = w * .38, n = max(12, w * 7);
    for (let p = 0; p < 2; p++) for (let j = 0; j < n; j++) { const a = j / n * TAU; if (part < 1 && (a * 5 / TAU + .2) % 1 > part) continue; const front = sin(a) > 0, x = X + cos(a) * w, y = Y + sin(a) * h; if (!p) R(g, C.deep, x - 1, y, th + 1, th + 1); else R(g, front ? C.white : C.cyan, x, y, 1, front && th > 1 ? 2 : 1); }
    for (let j = 0; j < blades; j++) { const u = (j + .5) / blades * 2 - 1, x = X + u * w * .82, y = Y + h * .5 * (1 - u * u), l = 7 + 5 * (1 - abs(u)) + rnd(j + i * 9) * 5, d = u * 5 + 3; line(g, x, y, x + d, y - l, C.cyan, 2); line(g, x, y, x + d * .7, y - l * .7, C.white); }
    return (RINGS[i] = c);
  }
  // which drawing: they grow until the exchange, then they open and break
  const stage = (d) => (d < 0 ? clamp(floor((d / .2 + 1) * 5), 0, 4) : 5 + floor(d / .3 * 5));
  function under(g, q) { const d = q.t - q.swap, i = stage(d); if (d < -.2 || i > 9) return; for (const p of [q.a, q.b]) g.drawImage(ring(i), round(p[0]) - 36, round(p[1]) - 26); }

  // ================= a body in pieces =================
  // c = the picture of the body, feet at (80, 126) · k = 0 whole, 1 scattered. The pieces are solid: they move and get smaller, they never fade
  const temp = document.createElement('canvas'); temp.width = 160; temp.height = 150; const tg = temp.getContext('2d', { willReadFrequently: true }); tg.imageSmoothingEnabled = false;
  const stageOf = (paint) => { tg.setTransform(1, 0, 0, 1, 0, 0); tg.globalAlpha = 1; tg.clearRect(0, 0, 160, 150); paint(tg); return temp; };
  // Everything is put together in memory and laid down once: hundreds of small drawings in one picture would be felt
  const OW = 224, OH = 214, out = document.createElement('canvas'); out.width = OW; out.height = OH; const og = out.getContext('2d'), sheet = new ImageData(OW, OH), px = new Uint32Array(sheet.data.buffer), INKS = ['#ffffff', '#35d0e6', '#2f8cf0'].map((c) => { const v = parseInt(c.slice(1), 16); return ((255 << 24) | ((v & 255) << 16) | (v & 65280) | (v >> 16)) >>> 0; });
  function pieces(g, x, y, paint, k, seed) {
    stageOf(paint); const D = new Uint32Array(tg.getImageData(0, 0, 160, 150).data.buffer), S = 4; px.fill(0);
    for (let v = 0; v < 148; v += S) for (let u = 0; u < 160; u += S) {
      let any = false; for (let b = 0; b < S && !any; b++) for (let a = 0; a < S; a++) if (D[(v + b) * 160 + u + a] >>> 24 > 120) { any = true; break; } if (!any) continue;
      const n = u * 3 + v * 7 + seed, a = rnd(n) * TAU, r = k * (6 + 20 * rnd(n + 1)), X = 32 + u + round(cos(a) * r), Y = 32 + v + round(sin(a) * r * .7 - k * 5), z = k > .8 ? 2 : k > .45 ? 3 : 4, lit = rnd(n + 2), ink = lit < k * .3 ? INKS[0] : lit < k * .75 ? INKS[1] : lit < k * 1.15 ? INKS[2] : 0;
      for (let b = 0; b < z; b++) for (let c = 0; c < z; c++) { const w = D[(v + b) * 160 + u + c]; if (w >>> 24 < 120) continue; const q = (Y + b) * OW + X + c; if (q >= 0 && q < px.length) px[q] = ink || (w | 0xff000000) >>> 0; }
    }
    og.putImageData(sheet, 0, 0); g.drawImage(out, round(x) - 112, round(y) - 158);
  }
  // how far apart the bodies are now: 0-1
  const broken = (q) => { const d = q.t - q.swap; return d < 0 ? clamp(1 + d / CFG.away, 0, 1) : clamp(1 - d / CFG.back, 0, 1); };

  // ================= the air around them =================
  function over(g, q) {
    const d = q.t - q.swap;
    [[q.a, q.ha], [q.b, q.hb]].forEach(([p, h], s) => {
      const [x, y] = p, m = y - h / 2;
      if (d < 0) { const k = clamp(1 + d / .22, 0, 1); for (let i = 0; i < 14; i++) { const u = k * 1.25 - rnd(i + s * 31) * .5; if (u < 0 || u > 1) continue; const a = rnd(i * 3 + s) * TAU, r = 34 * (1 - u) + 11, X = x + cos(a) * r, Y = m + sin(a) * r * .95, z = 1 + (i % 3); if (i % 4 === 0) { R(g, C.blue, X - 2, Y, 5, 1); R(g, C.blue, X, Y - 2, 1, 5); R(g, C.white, X, Y); } else R(g, [C.white, C.cyan, C.blue][i % 3], X, Y, z); } // squares and small crosses are drawn in
        const w = 13 + 11 * (1 - k), H = h / 2 + 3 + 9 * (1 - k), l = 7; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) for (const [c, o] of [[C.navy, 1], [C.cyan, 0]]) { R(g, c, i < 0 ? x - w - o : x + w - l - o, m + j * H - o, l + 1 + o * 2, 1 + o * 2); R(g, c, x + i * w - o, j < 0 ? m - H - o : m + H - l - o, 1 + o * 2, l + 1 + o * 2); }
        for (let i = 0; i < (s ? 3 : 1); i++) { const Y = m - h / 2 + ((q.t * 190 + i * h / 3) % h), W = 9 + 5 * rnd(i + floor(q.t * 30)); R(g, i ? C.cyan : C.white, x - W, Y, round(W * 2), 1); } }
      else { if (d < .035) { R(g, C.white, x - 2, m - h, 5, h * 2); R(g, C.white, x - 32, m - 1, 65, 3); for (let j = -h; j <= h; j++) { const w = round(10 * (1 - abs(j) / h) ** 1.6); if (w > 0) R(g, C.pale, x - w, m + j, w * 2 + 1, 1); const v = round(5 * (1 - abs(j) / h) ** 1.4); if (v > 0) R(g, C.white, x - v, m + j, v * 2 + 1, 1); } } else if (d < .08) { R(g, C.cyan, x - 1, m - h, 3, h * 2); R(g, C.white, x, m - h * .8, 1, round(h * 1.6)); R(g, C.cyan, x - 24, m, 49, 1); }
        const u = d / .34; if (u < 1) for (let i = 0; i < 22; i++) { const a = rnd(i * 5 + s * 17) * TAU, r = 9 + (20 + 26 * rnd(i * 2 + s)) * (1 - (1 - u) ** 2.4), z = u > .72 ? 1 : u > .4 ? 2 : 3; if (rnd(i * 9) < u * .7 - .1) continue; R(g, [C.white, C.cyan, C.blue, C.cyan][i % 4], x + cos(a) * r, m + sin(a) * r * .9, z); } }
    });
    // thin lines of space between the two: pulled tight, then gone
    if (d > -.13 && d < .05) { const k = clamp((d + .13) / .1, 0, 1), [ax, ay] = [q.a[0], q.a[1] - q.ha / 2], [bx, by] = [q.b[0], q.b[1] - q.hb / 2], n = hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / n, ny = (bx - ax) / n; for (let i = -1; i <= 1; i++) for (const [x0, y0, x1, y1] of [[ax, ay, bx, by], [bx, by, ax, ay]]) { const e = k * .5, bow = i * 9 * (1 - k * .7); let u0 = null; for (let j = 0; j <= 12; j++) { const u = j / 12 * e, B = sin(u * PI) * bow, P = [x0 + (x1 - x0) * u + nx * B, y0 + (y1 - y0) * u + ny * B]; if (u0) line(g, u0[0], u0[1], P[0], P[1], i ? C.blue : C.white); u0 = P; } } }
    if (q.word) word(g, q, d);
  }

  // ================= ブゥ‥ン!! =================
  // strokes of a brush on a small grid: [points…]. Drawn once in white on blue and once in blue on white, and they take turns
  const INK = [[[0, 3], [9, 3], [8, 8], [4, 13]], [[11, -1], [12, 1]], [[14, -2], [15, 0]], [[22, 2], [22, 5]], [[18, 5], [27, 5], [26, 9], [22, 13]], [[18, 5], [18, 8]], [[32, 8], [33, 8]], [[38, 7], [39, 7]], [[45, 3], [48, 5]], [[55, 2], [52, 8], [45, 12]], [[62, -1], [60, 7]], [[59, 11], [59, 11]], [[68, -2], [66, 6]], [[65, 10], [65, 10]]], WORDS = [];
  function sign(i) { if (WORDS[i]) return WORDS[i]; const c = document.createElement('canvas'); c.width = 84; c.height = 28; const g = c.getContext('2d'), [f, e] = i ? ['#1660d8', C.white] : [C.white, '#1660d8']; for (const [col, o] of [[e, 1], [f, 0]]) for (const P of INK) for (let j = 0; j < P.length - 1; j++) { const y = (q) => 7 + q[1] - floor(q[0] / 14) + (q[0] > 40 ? 1 : 0); line(g, 6 + P[j][0] - o, y(P[j]) - o, 6 + P[j + 1][0] - o, y(P[j + 1]) - o, col, 3 + o * 2); } return (WORDS[i] = c); }
  function word(g, q, d) { const t = d + .1; if (t < 0 || t > CFG.word) return; const c = sign(floor(t / .07) & 1), pop = t < .05 ? 1 : 0, [x, y] = d < 0 ? q.a : q.b, h = d < 0 ? q.ha : q.ha, cut = t > CFG.word - .1 ? round((t - CFG.word + .1) / .1 * 28) : 0, X = round(x) - 42 + (pop ? 2 : 0), Y = round(y - h - 32 - min(5, t * 30)); if (cut < 28) g.drawImage(c, 0, cut >> 1, 84, 28 - cut, X, Y + (cut >> 1), 84, 28 - cut); }

  // the picture itself folds for a moment around both of them: rows of the screen that slide sideways. (cx, cy) = the corner of the camera
  function fold(g, cv, q, cx, cy) { const d = q.t - q.swap; if (d < -.06 || d > .07) return; const k = 1 - abs(d) / .07; for (const p of [q.a, q.b]) { const X = round(p[0] - cx), Y = round(p[1] - cy) - 22; for (let j = -30; j < 30; j += 3) { const w = round(34 * Math.sqrt(1 - (j / 31) ** 2)), o = round(sin(j * .55 + q.t * 70) * 5 * k * (1 - abs(j) / 34)); if (!o || X - w < 6 || X + w > cv.width - 6 || Y + j < 0 || Y + j + 3 > cv.height) continue; g.drawImage(cv, X - w, Y + j, w * 2, 3, X - w + o, Y + j, w * 2, 3); } } }

  // who would be exchanged if the key went down now: four small corners
  function mark(g, x, y, r, h, now) { const w = r + 5, t = floor(now / 260) % 4 === 0 ? 1 : 0; for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const X = round(x + i * (w + t)), Y = round(y - h / 2 + j * (h / 2 + 2 + t)); for (const [c, o] of [[C.navy, 1], [C.cyan, 0]]) { R(g, c, i < 0 ? X - o : X - 3 - o, Y - o, 4 + o * 2, 1 + o * 2); R(g, c, X - o, j < 0 ? Y - o : Y - 3 - o, 1 + o * 2, 4 + o * 2); } } }

  // ================= sounds =================
  let G = null; const SOUND = (() => {
    const on = () => G && G.on() && G.ac(), osc = (A, type, f0, f1, t, d, vol, late = .01) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(max(18, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + max(.005, d * late)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(A.destination); o.start(t); o.stop(t + d + .02); };
    return { // press = the space is pressed together, for d seconds · turn = they have changed places
      press(n, d) { const A = on(); if (!A || n < .03) return; const t = A.currentTime; osc(A, 'sine', 190, 1250, t, d, .07 * n, .9); osc(A, 'triangle', 96, 420, t, d, .07 * n, .9); G.noise(d, .035 * n, 2100); },
      turn(n) { const A = on(); if (!A || n < .03) return; const t = A.currentTime; osc(A, 'sine', 240, 44, t, .2, .24 * n); G.noise(.05, .2 * n, 3000); G.noise(.16, .08 * n, 700, .02); osc(A, 'triangle', 1900, 620, t + .02, .15, .05 * n); osc(A, 'sine', 1318, 1318, t + .06, .26, .03 * n); osc(A, 'sine', 1976, 1976, t + .09, .3, .02 * n); },
      no(n) { const A = on(); if (!A) return; const t = A.currentTime; osc(A, 'sine', 330, 290, t, .1, .04 * n); } };
  })();
  return { CFG, MOVES: { 'cast:shambles': 1 }, tick: () => {}, under, over, pieces, broken, fold, mark, stage, SOUND, init: (g) => { G = g; }, _: { ring, sign } };
})();
