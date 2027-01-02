// Mare dei Sogni: the pictures of the two kitchen games (kitchen-games.js). Everything here is painted on one pixel grid of 356 × 188 and shown three times as large:
// the galley and the apothecary, every ingredient, real fire, steam, liquid and the little explosions of a good hit. Only looks: no rule of the games lives here.
'use strict';
window.KITCHENART = (() => {
  const W = 356, H = 188, { max, min, abs, round, floor, ceil, sin, cos, atan2, hypot, PI, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);
  const make = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const [buf, B] = make(W, H);
  const hex = (h) => h[0] === '#' ? [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) : h.match(/\d+/g).slice(0, 3).map(Number), css = (c) => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  // four tones of a colour: shadows go towards blue, lights towards warm white
  const ramp = (h) => { const c = hex(h); return [mix(c, [30, 10, 50], .55), mix(c, [60, 20, 60], .28), c, mix(c, [255, 244, 210], .42)].map(css); };
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x), round(y), round(w), round(h)); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], dith = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
  // a shaded round thing, row by row: light from the upper left, tones meeting in a dither
  function ball(g, cx, cy, rx, ry, tones) { for (let y = ceil(cy - ry); y <= cy + ry; y++) for (let x = ceil(cx - rx); x <= cx + rx; x++) { const u = (x - cx) / (rx + .3), v = (y - cy) / (ry + .3), d = u * u + v * v; if (d > 1) continue; const l = (-u * .55 - v * .75) * .8 + sqrt(1 - d) * .55; const k = clamp(floor(l * 3 + 1.1 + (dith(x, y) - .5) * .8), 0, 3); R(g, x, y, 1, 1, tones[k]); } }
  function poly(g, pts, c) { let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); } for (let y = floor(y0); y <= y1; y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= y + .5) !== (b[1] <= y + .5)) xs.push(a[0] + (y + .5 - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((m, n) => m - n); for (let i = 0; i + 1 < xs.length; i += 2) R(g, xs[i], y, max(1, round(xs[i + 1]) - round(xs[i])), 1, c); } }
  function line(g, x0, y0, x1, y1, c, t = 1) { const n = max(abs(x1 - x0), abs(y1 - y0), 1); for (let i = 0; i <= n; i++) R(g, x0 + (x1 - x0) * i / n - floor(t / 2), y0 + (y1 - y0) * i / n - floor(t / 2), t, t, c); }
  // a dark line round everything painted on a sheet
  function outline(c, g, col = [32, 16, 26]) { const w = c.width, h = c.height, D = g.getImageData(0, 0, w, h), a = D.data, solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && a[(y * w + x) * 4 + 3] > 120, add = []; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1))) add.push((y * w + x) * 4); for (const i of add) { a[i] = col[0]; a[i + 1] = col[1]; a[i + 2] = col[2]; a[i + 3] = 255; } g.putImageData(D, 0, 0); return c; }

  // ================= the ingredients, 30 × 30 each =================
  const T = { white: ramp('#e8e2d4'), sack: ramp('#c8ac7c'), egg: ramp('#e8c8a0'), red: ramp('#d8402c'), green: ramp('#4aa040'), leaf: ramp('#6cb838'), cheese: ramp('#f0b830'), butter: ramp('#f4d458'), potato: ramp('#c08c48'), berry: ramp('#7a3a98'), blue: ramp('#4858b0'), nori: ramp('#28583c'), honey: ramp('#e89820'), cap: ramp('#9858b8'), stem: ramp('#e0d4b8'), coral: ramp('#e85858'), petal: ramp('#f088b0'), meat: ramp('#c84450'), fat: ramp('#f0d8c8'), fish: ramp('#6890b8'), wood: ramp('#a86a38'), spice: ramp('#d86828'), cloth: ramp('#b84848') };
  const leafShape = (g, x, y, a, len, t) => { const c = cos(a), s = sin(a), P = (u, v) => [x + c * u - s * v, y + s * u + c * v]; poly(g, [P(0, 0), P(len * .35, -len * .3), P(len, 0), P(len * .35, len * .3)], t[2]); poly(g, [P(0, 0), P(len * .35, -len * .3), P(len, 0)], t[3]); line(g, ...P(1, 0), ...P(len * .75, 0), t[1]); };
  const sackOf = (g, label) => { ball(g, 15, 19, 10, 9, T.sack); poly(g, [[9, 13], [21, 13], [18, 9], [21, 4], [15, 6], [9, 4], [12, 9]], T.sack[2]); line(g, 11, 10, 19, 10, T.wood[0], 2); label(); };
  const PAINT = {
    flour: (g) => sackOf(g, () => { ball(g, 15, 20, 5, 4, T.white); R(g, 14, 18, 2, 5, T.sack[1]); R(g, 6, 26, 5, 1, T.white[2]); R(g, 22, 25, 3, 1, T.white[3]); }),
    rice: (g) => { sackOf(g, () => {}); ball(g, 15, 12, 6, 3, T.white); for (const [x, y] of [[12, 11], [16, 10], [19, 12], [14, 13], [10, 25], [22, 27], [24, 24]]) R(g, x, y, 2, 1, '#ffffff'); },
    salt: (g) => { ball(g, 15, 18, 8, 9, ramp('#8ab8c8')); R(g, 9, 6, 12, 5, T.wood[2]); R(g, 9, 6, 12, 1, T.wood[3]); ball(g, 15, 21, 6, 5, T.white); R(g, 10, 14, 2, 6, '#e8fcff'); for (const [x, y] of [[13, 19], [17, 22], [15, 24], [19, 19]]) R(g, x, y, 1, 1, '#ffffff'); },
    spice: (g) => { poly(g, [[4, 17], [26, 17], [22, 27], [8, 27]], T.wood[2]); poly(g, [[4, 17], [26, 17], [25, 20], [5, 20]], T.wood[3]); ball(g, 15, 16, 10, 6, T.spice); for (const [x, y] of [[12, 12], [17, 14], [20, 16], [10, 17]]) R(g, x, y, 2, 2, T.red[2]); line(g, 18, 11, 24, 4, T.wood[1], 2); },
    egg: (g) => { ball(g, 11, 17, 7, 9, T.egg); ball(g, 20, 20, 7, 8, T.white); R(g, 8, 12, 2, 3, '#fff8e8'); R(g, 17, 16, 2, 2, '#ffffff'); },
    tomato: (g) => { ball(g, 15, 18, 11, 9, T.red); for (let i = 0; i < 5; i++) leafShape(g, 15, 9, -PI / 2 + (i - 2) * 1.15, 7, T.green); line(g, 15, 9, 16, 4, T.green[1], 2); R(g, 9, 13, 3, 2, '#ffc8b0'); },
    cheese: (g) => { poly(g, [[3, 16], [27, 8], [27, 23], [3, 25]], T.cheese[2]); poly(g, [[3, 16], [27, 8], [18, 6], [3, 13]], T.cheese[3]); poly(g, [[3, 22], [27, 19], [27, 23], [3, 25]], T.cheese[1]); for (const [x, y, r] of [[10, 18, 2], [19, 15, 3], [23, 21, 1], [15, 22, 1]]) { ball(g, x, y, r, r, [T.cheese[0], T.cheese[0], T.cheese[1], T.cheese[1]]); } },
    butter: (g) => { poly(g, [[4, 14], [20, 14], [20, 24], [4, 24]], T.butter[2]); poly(g, [[4, 14], [10, 8], [26, 8], [20, 14]], T.butter[3]); poly(g, [[20, 14], [26, 8], [26, 18], [20, 24]], T.butter[1]); poly(g, [[4, 21], [20, 21], [26, 15], [26, 22], [20, 28], [4, 28]], '#d8cbb0'); R(g, 5, 23, 14, 1, '#f4ecd8'); },
    potato: (g) => { ball(g, 12, 19, 10, 8, T.potato); ball(g, 21, 14, 7, 6, ramp('#cc9c58')); for (const [x, y] of [[9, 17], [15, 22], [22, 13], [12, 24]]) { R(g, x, y, 2, 1, T.potato[0]); R(g, x, y + 1, 2, 1, T.potato[3]); } },
    berries: (g) => { for (const [x, y, t] of [[11, 14, T.berry], [20, 13, T.blue], [8, 21, T.blue], [16, 22, T.berry], [23, 20, T.red], [15, 16, T.red]]) { ball(g, x, y, 5, 5, t); R(g, x - 2, y - 2, 1, 1, '#ffffff'); } leafShape(g, 15, 10, -2.4, 9, T.leaf); leafShape(g, 15, 10, -.6, 9, T.green); },
    nori: (g) => { poly(g, [[5, 7], [23, 4], [26, 24], [8, 27]], T.nori[1]); poly(g, [[8, 9], [25, 7], [27, 26], [10, 28]], T.nori[2]); for (let i = 0; i < 26; i++) R(g, 10 + (i * 7) % 15, 10 + (i * 11) % 16, 2, 1, i % 3 ? T.nori[1] : T.nori[3]); line(g, 8, 10, 24, 8, T.nori[3]); },
    greens: (g) => { for (const [a, l, t] of [[-2.5, 13, T.green], [-.7, 13, T.green], [-2, 15, T.leaf], [-1.15, 15, T.leaf], [-1.57, 17, ramp('#88cc48')]]) leafShape(g, 15, 23, a, l, t); R(g, 12, 21, 7, 6, '#d8e8a8'); line(g, 11, 23, 19, 23, T.wood[2], 2); },
    herbs: (g) => { for (const [x, h] of [[10, 6], [15, 3], [20, 7]]) { line(g, 15, 25, x, h + 3, T.green[1]); for (let y = h + 3; y < 20; y += 4) { leafShape(g, x + (15 - x) * (y - h) / 26, y, -2.6, 6, T.green); leafShape(g, x + (15 - x) * (y - h) / 26, y, -.55, 6, T.leaf); } } line(g, 12, 22, 18, 22, T.cloth[2], 3); line(g, 16, 23, 20, 27, T.cloth[1]); },
    rawmeat: (g) => { ball(g, 15, 17, 12, 9, T.meat); ball(g, 9, 14, 5, 4, T.meat); line(g, 5, 19, 12, 24, T.fat[2], 2); line(g, 12, 24, 22, 23, T.fat[2], 2); for (const [a, b, c, d] of [[10, 15, 15, 17], [15, 17, 22, 14], [14, 21, 19, 19]]) line(g, a, b, c, d, T.fat[3]); ball(g, 21, 17, 3, 3, T.fat); },
    seafish: (g) => { poly(g, [[22, 16], [29, 8], [27, 16], [29, 24]], T.fish[1]); ball(g, 14, 16, 12, 7, T.fish); for (let y = 18; y < 23; y++) R(g, 7, y, 14 - (y - 18) * 2, 1, '#e8f0f8'); poly(g, [[11, 10], [18, 5], [20, 11]], T.fish[1]); ball(g, 7, 14, 2, 2, [T.white[3], T.white[3], '#ffffff', '#ffffff']); R(g, 7, 14, 1, 2, '#101018'); line(g, 11, 13, 12, 19, T.fish[0]); R(g, 3, 18, 4, 1, T.fish[0]); },
    honey: (g) => { ball(g, 15, 19, 10, 8, T.honey); R(g, 8, 7, 14, 5, T.cloth[2]); for (let x = 8; x < 22; x += 3) R(g, x, 7, 1, 5, T.cloth[3]); line(g, 9, 12, 21, 12, T.wood[1], 2); R(g, 9, 16, 2, 7, '#ffe8a0'); poly(g, [[13, 16], [19, 16], [17, 22], [15, 22]], T.honey[1]); },
    mushroom: (g) => { poly(g, [[12, 16], [19, 16], [21, 26], [10, 26]], T.stem[2]); R(g, 17, 17, 2, 9, T.stem[1]); ball(g, 15, 13, 12, 8, T.cap); R(g, 3, 17, 25, 4, 'rgba(0,0,0,0)'); g.clearRect(3, 18, 25, 2); R(g, 6, 16, 19, 2, T.stem[1]); for (const [x, y] of [[10, 9], [19, 11], [14, 6], [23, 14], [7, 14]]) R(g, x, y, 3, 2, '#f8f0e0'); },
    coral: (g) => { const branch = (x, y, a, l, t) => { const x1 = x + cos(a) * l, y1 = y + sin(a) * l; line(g, x, y, x1, y1, T.coral[2], t); line(g, x - 1, y, x1 - 1, y1, T.coral[3]); if (l > 4) { branch(x1, y1, a - .6, l * .68, max(1, t - 1)); branch(x1, y1, a + .55, l * .62, max(1, t - 1)); } }; branch(15, 25, -PI / 2, 8, 4); branch(13, 24, -2.3, 7, 3); branch(17, 23, -.8, 7, 3); ball(g, 15, 27, 8, 2, ramp('#8a7a6a')); },
    blossom: (g) => { for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 2 / 5; ball(g, 15 + cos(a) * 7, 15 + sin(a) * 7, 6, 6, T.petal); } for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 2 / 5; line(g, 15, 15, 15 + cos(a) * 7, 15 + sin(a) * 7, T.petal[3]); R(g, 15 + cos(a) * 12, 15 + sin(a) * 12, 2, 2, T.petal[1]); } ball(g, 15, 15, 3, 3, T.cheese); },
  };
  const COLOR = { flour: '#f4f0e4', rice: '#fffdf4', salt: '#d8f4ff', spice: '#e87828', egg: '#ffd860', tomato: '#e84830', cheese: '#f8c838', butter: '#f8e060', potato: '#e0b870', berries: '#b058c8', nori: '#4a8a5a', greens: '#88d048', herbs: '#60b848', rawmeat: '#e86068', seafish: '#88b8e0', honey: '#f8a828', mushroom: '#c080e0', coral: '#f87070', blossom: '#f8a0c8' };
  const made = new Map(); function sprite(id) { if (!made.has(id)) { const [c, g] = make(30, 30); (PAINT[id] || PAINT.herbs)(g); made.set(id, outline(c, g)); } return made.get(id); }
  // a sprite centred on a point, turned in steps so that the pixels stay whole
  function put(g, c, x, y, s = 1, a = 0, part = 0) { g.save(); g.translate(round(x), round(y)); g.rotate(round(a / (PI / 12)) * (PI / 12)); const w = c.width * s, h = c.height * s; if (part) g.drawImage(c, part < 0 ? 0 : c.width / 2, 0, c.width / 2, c.height, part < 0 ? -w / 2 : 0, -h / 2, w / 2, h); else g.drawImage(c, -w / 2, -h / 2, w, h); g.restore(); }
  const shadow = (x, y, rx, a = .38) => { for (let k = -2; k <= 2; k++) { const w = rx * sqrt(1 - (k / 2.6) ** 2); R(B, x - w, y + k, w * 2, 1, `rgba(10,4,14,${a})`); } };

  // ================= light, fire, bits in the air =================
  const glows = new Map(); function glow(g, x, y, r, col, a = 1) {
    const k = r + col; if (!glows.has(k)) { const [c, q] = make(r * 2, r * 2), t = hex(col); for (let j = 0; j < r * 2; j++) for (let i = 0; i < r * 2; i++) { const d = hypot(i - r, j - r) / r; if (d >= 1) continue; const v = floor((1 - d) ** 1.6 * 5 + dith(i, j)) / 5; if (v > 0) R(q, i, j, 1, 1, `rgba(${t[0]},${t[1]},${t[2]},${v * .5})`); } glows.set(k, c); }
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = a; g.drawImage(glows.get(k), round(x - r), round(y - r)); g.restore();
  }
  // fire: one body of flame with tongues that sway and lick upwards, a darker skin round a white-hot heart
  const PALS = { hot: ['#8a1c18', '#d8401a', '#f88c20', '#ffd040', '#fff6c0'], violet: ['#3a1468', '#6c28b0', '#a050e8', '#d494ff', '#f8e8ff'], teal: ['#0a4a50', '#10807a', '#20c098', '#88f0cc', '#e8fff4'], pink: ['#5a1444', '#a82870', '#e85098', '#ff9cc8', '#ffe8f4'] };
  function fire(w, h) { let at = 0; return { draw(x, y, heat, dt, pal = 'hot') {
    at += dt; const P = PALS[pal], tall = h * min(1, heat);
    const high = (i) => { const edge = sqrt(max(0, 1 - ((i - w / 2) / (w / 2)) ** 2)), tongue = abs(sin(i * .16 + sin(at * 2.3 + i * .05) * 2.2)) ** 3; return tall * edge * (.45 + .4 * tongue + .12 * sin(i * .29 + at * 9) + .09 * sin(i * .67 - at * 13)); };
    for (let j = 0; j < tall * 1.15; j++) { let from = 0, col = -1; for (let i = 0; i <= w; i++) { let c = -1; if (i < w) { const top = high(i + sin(j * .2 - at * 8 + i * .03) * j * .12); if (j < top) { const v = 1 - j / top; c = v > .82 ? 4 : v > .58 ? 3 : v > .36 ? 2 : v > .15 ? 1 : 0; } } if (c !== col) { if (col >= 0) R(B, x + from, y - j - 1, i - from, 1, P[col]); from = i; col = c; } } }
    if (heat > .15 && Math.random() < dt * 14 * heat) bit({ x: x + rnd(w * .15, w * .85), y: y - tall * rnd(.4, .9), vx: rnd(-10, 10), vy: rnd(-45, -20), t: rnd(.3, .8), col: P[3], size: 1 });
  } }; }
  const bits = []; let shake = 0;
  const bit = (o) => { if (bits.length < 420) bits.push({ vx: 0, vy: 0, g: 0, t: .5, size: 1, ...o, life: o.t || .5 }); };
  // the things that happen: chips of food, a star of light, a puff of steam, a splash, a bang of magic
  const fx = {
    chips(x, y, col, n = 14) { for (let i = 0; i < n; i++) bit({ x, y, vx: rnd(-90, 90), vy: rnd(-130, -20), g: 340, t: rnd(.35, .7), col, size: Math.random() < .4 ? 3 : 2 }); },
    stars(x, y, col = '#ffe468', n = 8, v = 90) { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd(-.2, .2); bit({ x, y, vx: cos(a) * v * rnd(.6, 1.2), vy: sin(a) * v * rnd(.6, 1.2), t: rnd(.3, .55), col, kind: 'star' }); } },
    steam(x, y, col = '#e8f0f8', n = 1) { for (let i = 0; i < n; i++) bit({ x: x + rnd(-6, 6), y, vx: rnd(-6, 6), vy: rnd(-34, -16), t: rnd(.7, 1.3), col, kind: 'steam', size: rnd(2, 4) }); },
    splash(x, y, col, n = 16) { for (let i = 0; i < n; i++) bit({ x: x + rnd(-8, 8), y, vx: rnd(-55, 55), vy: rnd(-110, -30), g: 320, t: rnd(.3, .6), col, kind: 'drop' }); },
    magic(x, y, col, n = 30) { for (let i = 0; i < n; i++) { const a = rnd(0, PI * 2), v = rnd(20, 110); bit({ x, y, vx: cos(a) * v, vy: sin(a) * v - 30, g: 40, t: rnd(.5, 1.1), col: i % 3 ? col : '#ffffff', kind: 'star' }); } },
    shake(v = 3) { shake = max(shake, v); }, clear() { bits.length = 0; shake = 0; },
  };
  function drawBits(dt) {
    for (let i = bits.length - 1; i >= 0; i--) {
      const p = bits[i]; p.t -= dt; if (p.t <= 0) { bits.splice(i, 1); continue; } p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; const k = p.t / p.life;
      if (p.kind === 'star') { const s = k > .55 ? 2 : k > .25 ? 1 : 0; R(B, p.x, p.y, 1, 1, '#ffffff'); if (s) { R(B, p.x - s, p.y, s, 1, p.col); R(B, p.x + 1, p.y, s, 1, p.col); R(B, p.x, p.y - s, 1, s, p.col); R(B, p.x, p.y + 1, 1, s, p.col); } }
      else if (p.kind === 'steam') { const r = p.size + (1 - k) * 3, t = hex(p.col), a = min(.75, k * 1.1); p.vx += rnd(-40, 40) * dt; const puff = (cx, cy, rr, c) => { for (let y = -floor(rr); y <= rr; y++) { const w = sqrt(max(0, rr * rr - y * y)); R(B, cx - w, cy + y, w * 2 + 1, 1, c); } }; const at = (l) => `rgba(${clamp(t[0] + l, 0, 255) | 0},${clamp(t[1] + l, 0, 255) | 0},${clamp(t[2] + l, 0, 255) | 0},${a * .55})`; puff(p.x + 1, p.y + 1, r, at(-50)); puff(p.x, p.y, r * .8, at(0)); puff(p.x + r * .7, p.y - r * .5, r * .55, at(0)); puff(p.x - r * .25, p.y - r * .3, r * .4, at(40)); }
      else if (p.kind === 'drop') R(B, p.x, p.y, 2, 3, p.col); else R(B, p.x, p.y, p.size, p.size, p.col);
    }
  }

  // ================= the two rooms, painted once =================
  function planks(g, y0, y1, base, w = 17) { const t = ramp(base); for (let x = 0; x < W; x += w) { const c = (x / w) % 3; R(g, x, y0, w, y1 - y0, c === 1 ? t[1] : css(mix(hex(base), [40, 16, 40], .36))); R(g, x, y0, 1, y1 - y0, t[0]); R(g, x + 1, y0, 1, y1 - y0, t[2]); for (let i = 0; i < 6; i++) { const yy = y0 + ((x * 13 + i * 47) % (y1 - y0 - 6)); R(g, x + 4 + (i * 5 + x) % (w - 8), yy, 1, 5 + i % 4, t[0]); } R(g, x + 3, y0 + 5, 1, 1, t[3]); R(g, x + 3, y1 - 7, 1, 1, t[3]); } }
  function beam(g, x, y, w, h) { const t = ramp('#7a4a2c'); R(g, x, y, w, h, t[2]); R(g, x, y, w, 2, t[3]); R(g, x, y + h - 3, w, 3, t[0]); if (w > h) for (let i = x + 9; i < x + w; i += 46) { R(g, i, y + 3, 2, 2, '#c8a860'); R(g, i + 8, y + h / 2, 22, 1, t[1]); } else { R(g, x, y, 2, h, t[3]); R(g, x + w - 3, y, 3, h, t[0]); for (let i = y + 12; i < y + h; i += 40) R(g, x + w / 2, i, 1, 18, t[1]); } }
  const shelf = (g, x, y, w) => { beam(g, x, y, w, 5); poly(g, [[x + 4, y + 5], [x + 10, y + 5], [x + 4, y + 12]], '#4a2a1c'); poly(g, [[x + w - 4, y + 5], [x + w - 10, y + 5], [x + w - 4, y + 12]], '#4a2a1c'); };
  function jar(g, x, y, i) { const tones = ramp(['#c84830', '#d89828', '#5a9a40', '#8a4aa0', '#3a88a8', '#c8b088'][i % 6]), h = 10 + (i * 7) % 6, w = 8 + (i * 3) % 4; R(g, x, y - h, w, h, 'rgba(200,236,244,.35)'); R(g, x + 1, y - h + 3, w - 2, h - 4, tones[2]); R(g, x + w - 3, y - h + 3, 2, h - 4, tones[1]); R(g, x + 1, y - h + 1, 1, h - 3, '#e8fcff'); R(g, x + 1, y - h - 3, w - 2, 3, '#a86a38'); R(g, x + 1, y - h - 3, w - 2, 1, '#d89a58'); }
  function bottle(g, x, y, i) { const t = ramp(['#d83860', '#38a8d8', '#58c848', '#a858d8', '#e8a828', '#e878b0', '#30d0b0'][i % 7]), kind = i % 4; if (kind === 0) { ball(g, x + 5, y - 6, 5, 5, t); R(g, x + 4, y - 15, 3, 5, '#b8dce8'); } else if (kind === 1) { R(g, x + 1, y - 12, 8, 12, t[2]); R(g, x + 6, y - 12, 3, 12, t[1]); R(g, x + 3, y - 16, 4, 4, '#b8dce8'); } else if (kind === 2) { poly(g, [[x, y], [x + 10, y], [x + 6, y - 11], [x + 4, y - 11]], t[2]); R(g, x + 4, y - 16, 3, 6, '#b8dce8'); } else { ball(g, x + 4, y - 9, 3, 9, t); R(g, x + 3, y - 20, 3, 3, '#b8dce8'); } R(g, x + 2, y - 7, 1, 4, '#ffffff'); R(g, x + 3, y - (kind === 3 ? 22 : kind === 1 ? 18 : 17), 3, 2, '#a86a38'); }
  function hanging(g, x, y, what) { line(g, x, 12, x, y, '#2a1a12'); if (what === 'pan') { const t = ramp('#c87838'); line(g, x, y, x, y + 10, t[1], 2); ball(g, x, y + 20, 11, 11, t); ball(g, x, y + 20, 7, 7, [t[0], t[0], t[1], t[2]]); R(g, x - 5, y + 16, 2, 3, t[3]); } else if (what === 'garlic') { for (let i = 0; i < 5; i++) ball(g, x + (i % 2 ? 3 : -3), y + i * 5, 4, 4, T.white); leafShape(g, x, y, -2.2, 8, T.green); } else if (what === 'sausage') { for (let i = 0; i < 3; i++) ball(g, x + i - 1, y + 3 + i * 9, 3, 5, ramp('#a84030')); } else if (what === 'herbs') { for (let i = -4; i <= 4; i++) { line(g, x, y, x + i, y + 14, T.green[1]); leafShape(g, x + i * .6, y + 7 + abs(i), PI / 2 + i * .16, 7, i % 2 ? T.green : T.leaf); } R(g, x - 2, y, 5, 3, T.cloth[2]); } else if (what === 'ladle') { line(g, x, y, x, y + 18, '#8a96a8', 2); ball(g, x, y + 21, 5, 4, ramp('#8a96a8')); } }
  const rooms = {};
  function room(role) {
    if (rooms[role]) return rooms[role]; const [c, g] = make(W, H), [s, q] = make(W, H);
    if (role === 'cook') {
      planks(g, 0, H, '#8a5432');
      // the porthole: brass, bolts, and a hole the sea shows through
      for (let y = -23; y <= 23; y++) for (let x = -23; x <= 23; x++) { const d = hypot(x, y); if (d < 23 && d >= 17) R(g, 50 + x, 58 + y, 1, 1, ramp('#c89838')[clamp(floor(2 - (x + y) / 14 + (d > 21 ? -1 : 0) + dith(x & 3, y & 3) - .3), 0, 3)]); else if (d < 17) g.clearRect(50 + x, 58 + y, 1, 1); } for (let i = 0; i < 8; i++) R(g, 49 + cos(i * PI / 4) * 20, 57 + sin(i * PI / 4) * 20, 2, 2, '#fff0b0');
      shelf(q, 86, 62, 54); for (let i = 0; i < 4; i++) jar(q, 90 + i * 12, 62, i); shelf(q, 232, 56, 58); for (let i = 0; i < 4; i++) jar(q, 236 + i * 13, 56, i + 3); shelf(q, 286, 96, 46); for (let i = 0; i < 3; i++) jar(q, 291 + i * 13, 96, i + 1);
      beam(q, 0, 0, W, 13); hanging(q, 98, 16, 'garlic'); hanging(q, 150, 18, 'pan'); hanging(q, 180, 16, 'ladle'); hanging(q, 212, 17, 'pan'); hanging(q, 272, 16, 'sausage'); hanging(q, 122, 18, 'herbs'); beam(q, 0, 0, 11, H); beam(q, W - 11, 0, 11, H);
      const br = ramp('#a84c34'); R(q, 0, 164, W, 24, br[0]); for (let row = 0; row < 3; row++) for (let x = -(row % 2) * 9; x < W; x += 19) { R(q, x + 1, 166 + row * 8, 17, 6, br[(x + row * 5) % 3 ? 2 : 1]); R(q, x + 1, 166 + row * 8, 17, 1, br[3]); } beam(q, 0, 156, W, 9);
    } else {
      const st = ramp('#4a3a6a'); R(g, 0, 0, W, H, st[0]); for (let row = 0; row * 13 < H; row++) for (let x = -(row % 2) * 14; x < W; x += 29) { const k = (x * 7 + row * 31) % 5; R(g, x + 1, row * 13 + 1, 27, 11, k < 2 ? '#2a2044' : k < 4 ? '#2e2450' : '#332754'); R(g, x + 1, row * 13 + 1, 27, 1, st[1]); if (k === 3) R(g, x + 8, row * 13 + 5, 6, 1, st[0]); }
      // the arched window: a moon over the sea
      for (let y = -30; y <= 30; y++) for (let x = -22; x <= 22; x++) { const X = 48 + x, Y = 60 + y, inside = (yy) => (yy < -8 ? hypot(x, yy + 8) : abs(x)); const d = inside(y); if (d <= 18 && y <= 24) R(g, X, Y, 1, 1, y > 12 ? (dith(X, Y) > .6 && y % 3 === 0 ? '#8aa8e8' : '#1a2a5a') : dith(X, Y) < (y + 30) / 60 ? '#2a3a78' : '#161c48'); else if (d <= 22 && y <= 28) R(g, X, Y, 1, 1, ramp('#7a6a94')[(x + y) % 7 === 0 ? 1 : x < 0 ? 3 : 2]); }
      ball(g, 55, 46, 6, 6, ramp('#f0e8c0')); for (const [x, y] of [[36, 44], [42, 56], [60, 66], [38, 66], [46, 37], [64, 54]]) R(g, x, y, 1, 1, '#ffffff'); R(g, 47, 34, 2, 51, '#4a3a5a'); R(g, 30, 60, 37, 2, '#4a3a5a');
      shelf(q, 80, 56, 62); for (let i = 0; i < 5; i++) bottle(q, 83 + i * 12, 56, i); shelf(q, 230, 50, 66); for (let i = 0; i < 5; i++) bottle(q, 234 + i * 12, 50, i + 4); shelf(q, 262, 92, 70); for (let i = 0; i < 3; i++) bottle(q, 268 + i * 13, 92, i + 2);
      // a skull, books, a candle
      ball(q, 318, 83, 7, 6, T.white); R(q, 314, 87, 8, 5, T.white[2]); R(q, 314, 82, 3, 3, '#201430'); R(q, 320, 82, 3, 3, '#201430'); for (let x = 315; x < 322; x += 2) R(q, x, 89, 1, 3, '#201430');
      for (const [y, c2, w] of [[150, '#8a2a3a', 30], [143, '#2a5a6a', 26], [137, '#6a5a2a', 28]]) { const t = ramp(c2); R(q, 18 + (30 - w) / 2, y, w, 7, t[2]); R(q, 18 + (30 - w) / 2, y, w, 1, t[3]); R(q, 22 + (30 - w) / 2, y + 2, w - 8, 3, '#e8dcb8'); } R(q, 27, 123, 5, 14, '#f0e4c8'); R(q, 30, 123, 2, 14, '#c8b898'); R(q, 26, 135, 8, 2, '#c8a040'); R(q, 27, 125, 1, 5, '#ffffff');
      beam(q, 0, 0, W, 11); hanging(q, 92, 14, 'herbs'); hanging(q, 160, 13, 'herbs'); hanging(q, 196, 15, 'garlic'); hanging(q, 214, 13, 'herbs'); beam(q, 0, 0, 9, H); beam(q, W - 9, 0, 9, H);
      beam(q, 0, 156, W, 9); planks(q, 165, H, '#6a3a34', 23);
    }
    return (rooms[role] = [c, outline(s, q, [20, 10, 20])]);
  }
  // the room behind the game, alive: the sea through the porthole, the flames of the lamps
  function backdrop(role, now, dim) {
    const [wall, things] = room(role);
    if (role === 'cook') { for (let y = 40; y < 76; y++) { const sky = y < 58; R(B, 32, y, 36, 1, sky ? (dith(0, y) < (y - 40) / 22 ? '#9ad8f0' : '#68b8e8') : (y % 3 ? '#2a78b0' : '#3a90c8')); if (!sky && y % 4 === 1) for (let x = 0; x < 3; x++) R(B, 34 + ((now / 90 + x * 13 + y * 7) % 30), y, 4, 1, '#c8ecf8'); } const cx = 36 + (now / 320) % 24; R(B, cx, 47, 9, 2, '#ffffff'); R(B, cx + 2, 45, 4, 2, '#ffffff'); }
    B.drawImage(wall, 0, 0); B.drawImage(things, 0, 0);
    const flame = (x, y, r, col) => { const f = sin(now / 90 + x) * .5 + sin(now / 37 + x * 3) * .5; glow(B, x, y, r, col, .8 + f * .2); R(B, x - 1, y - 3, 3, 5, '#ff9828'); R(B, x, y - 4 - (f > 0 ? 1 : 0), 1, 3, '#ffe060'); R(B, x, y, 1, 2, '#fffbe0'); };
    if (role === 'cook') for (const x of [26, W - 27]) { line(B, x, 13, x, 22, '#2a1a12'); R(B, x - 6, 22, 13, 3, '#8a6a30'); R(B, x - 5, 25, 11, 13, '#40241a'); R(B, x - 4, 26, 9, 11, '#f8b848'); R(B, x - 1, 26, 1, 11, '#40241a'); R(B, x - 6, 38, 13, 3, '#8a6a30'); flame(x, 32, 34, '#ff9030'); }
    else { flame(29, 120, 30, '#ffb040'); for (const [x, y, c2] of [[111, 46, '#9040f0'], [265, 40, '#30d0b0'], [290, 82, '#f05890']]) glow(B, x, y, 24, c2, .6 + sin(now / 500 + x) * .25); for (let i = 0; i < 14; i++) { const y = (i * 37 - now / 90) % 150; R(B, (i * 83 + sin(now / 700 + i) * 9) % W, y < 0 ? y + 150 : y, 1, 1, i % 2 ? '#b890ff' : '#70e8d0'); } }
    if (dim) R(B, 0, 0, W, H, `rgba(14,8,20,${dim})`);
  }

  // ================= the pieces of the six stages. Places are the game’s own, three times smaller =================
  const k = (v) => v / 3;
  // the hand of the cook or the doctor: a sleeve, a cuff, a closed fist
  function hand(x, y, sleeve, from = -1) { const t = ramp(sleeve), s = ramp('#e8a878'); poly(B, [[x + from * 8, y - 5], [x + from * 46, y - 22], [x + from * 52, y - 6], [x + from * 9, y + 6]], t[2]); line(B, x + from * 8, y - 5, x + from * 46, y - 22, t[3], 2); poly(B, [[x + from * 7, y - 7], [x + from * 13, y - 9], [x + from * 15, y + 6], [x + from * 9, y + 8]], '#f4f0e8'); ball(B, x, y, 9, 7, s); for (let i = 0; i < 3; i++) R(B, x - 5 + i * 4, y + 1, 1, 5, s[0]); }
  function knife(x, y) { const st = ['#56607a', '#8a96ac', '#c8d4e4', '#f4faff'], w = ramp('#6a3a24'); poly(B, [[x - 8, y], [x + 7, y], [x + 7, y + 38], [x + 2, y + 45], [x - 8, y + 40]], st[2]); R(B, x - 8, y, 3, 40, st[3]); R(B, x + 4, y, 3, 39, st[1]); R(B, x - 8, y, 15, 3, st[0]); R(B, x - 3, y + 6, 2, 26, st[1]); R(B, x - 5, y - 22, 9, 22, w[2]); R(B, x - 5, y - 22, 3, 22, w[3]); R(B, x + 2, y - 22, 2, 22, w[0]); for (const d of [-18, -11, -4]) R(B, x - 1, y + d, 2, 2, '#f0c860'); outlineBox(x - 8, y, 15, 1); }
  const outlineBox = (x, y, w, h) => R(B, x, y - 1, w, h, '#20101a');
  // a pan seen from a little above: rim, black inside, wooden handle
  function pan(x, y, rx, handle = 1) { const iron = ['#181420', '#2c2838', '#4a4660', '#8a86a4']; const disc = (cy, a, b, c) => { for (let j = -b; j <= b; j++) { const w = a * sqrt(1 - (j / (b + .5)) ** 2); R(B, x - w, cy + j, w * 2, 1, c); } }; line(B, x + rx * handle, y + 1, x + (rx + 30) * handle, y - 2, iron[0], 6); line(B, x + (rx + 8) * handle, y, x + (rx + 30) * handle, y - 2, '#8a5030', 4); line(B, x + (rx + 8) * handle, y - 2, x + (rx + 30) * handle, y - 4, '#c88048'); disc(y + 6, rx - 2, 9, iron[0]); disc(y + 3, rx + 1, 10, iron[1]); disc(y, rx + 1, 10, iron[3]); disc(y + 1, rx - 1, 9, iron[2]); disc(y + 1, rx - 4, 7, iron[0]); disc(y + 2, rx - 8, 5, iron[1]); R(B, x - rx + 5, y - 3, 10, 1, '#c8c4e0'); }

  const hearth = fire(152, 46), big = fire(178, 66), under = fire(94, 26);
  const scenes = {
    chop(q, now, dt, S, ids) {
      backdrop('cook', now, .12);
      // the counter and the board
      const w = ramp('#c88c50'); poly(B, [[14, 80], [342, 80], [350, 134], [6, 134]], w[2]); R(B, 14, 80, 328, 3, w[3]); for (let i = 0; i < 6; i++) R(B, 12 - i, 87 + i * 8, 332 + i * 2, 1, w[1]); for (let i = 0; i < 30; i++) R(B, 24 + (i * 61) % 300, 84 + (i * 23) % 46, 9 + i % 8, 1, i % 3 ? w[1] : w[3]); R(B, 6, 134, 344, 10, w[1]); R(B, 6, 141, 344, 3, w[0]); R(B, 6, 134, 344, 1, w[3]); ball(B, 332, 92, 5, 3, [w[0], w[0], w[0], w[1]]);
      const x = k(q.KX); R(B, x - 13, 83, 27, 50, 'rgba(255,232,140,.22)'); R(B, x - 4, 83, 9, 50, 'rgba(255,240,170,.3)'); for (const d of [-13, 13]) for (let y = 84; y < 132; y += 6) R(B, x + d, y, 1, 3, '#fff4c0');
      for (const e of q.L) { const ex = k(e.x); if (ex > W - 22 || ex < 20) continue; const c = sprite(e.id); if (e.s != null && e.s > 0) { const t = min(1, e.cut * 5); shadow(ex - 10 * t, 122, 9); shadow(ex + 10 * t, 122, 9); put(B, c, ex - 9 * t, 108 + 4 * t, 1, -.5 * t, -1); put(B, c, ex + 9 * t, 108 + 4 * t, 1, .5 * t, 1); } else { shadow(ex, 122, 13); put(B, c, ex, 108 - abs(sin(now / 160 + e.at * 5)) * 2, 1); } }
      const down = q.chop || 0, ky = 46 + down * 42; if (down > .4) { R(B, x - 1, ky - 20, 1, 30, 'rgba(255,255,255,.5)'); R(B, x + 4, ky - 12, 1, 22, 'rgba(255,255,255,.35)'); R(B, x - 6, ky - 8, 1, 18, 'rgba(255,255,255,.35)'); } knife(x, ky); hand(x - 1, ky - 14, '#e8e4ec');
      // the bowl where what has been cut goes
      const done = q.L.filter((e) => e.s > 0).slice(-4); ball(B, 322, 144, 24, 10, ramp('#d8d0c0')); done.forEach((e, i) => put(B, sprite(e.id), 310 + i * 8, 136 - (i % 2) * 4, 1, i - 1.5)); for (let j = 0; j < 12; j++) { const a = 24 * sqrt(1 - (j / 13) ** 2); R(B, 322 - a, 143 + j, a * 2, 1, j < 2 ? '#f8f4e8' : j < 8 ? '#c8b8a0' : '#98866c'); }
    },
    fire(q, now, dt) {
      const heat = q.heat / 100; backdrop('cook', now, .2 - heat * .12);
      // the iron stove with its open mouth
      const iron = ['#14101a', '#262230', '#3c374c', '#6c6684']; R(B, 76, 138, 160, 34, iron[2]); R(B, 76, 138, 160, 3, iron[3]); R(B, 70, 133, 172, 6, iron[1]); R(B, 70, 133, 172, 1, iron[3]); R(B, 104, 143, 104, 25, iron[0]); glow(B, 156, 156, 60, '#ff7018', .35 + heat * .65); under.draw(109, 168, .25 + heat * .7, dt); for (let i = 106; i < 208; i += 17) R(B, i, 143, 3, 25, iron[1]); for (const [x, y] of [[82, 146], [228, 146], [82, 164], [228, 164]]) { R(B, x, y, 3, 3, '#c8a860'); R(B, x, y, 1, 1, '#fff0b0'); }
      hearth.draw(80, 134, .3 + heat * .7, dt); glow(B, 156, 124, 74, heat > .75 ? '#ff3010' : '#ff8020', heat * .9);
      pan(156, 108, 56); const ids = q.ids || [];
      ids.forEach((id, i) => { const hop = max(0, sin(now / 100 + i * 1.9)) * heat * 11, x = 156 + (i - (ids.length - 1) / 2) * min(22, 100 / max(1, ids.length)); put(B, sprite(id), x, 103 - hop, 1, sin(now / 260 + i * 2) * .5 * heat); });
      // the front rim, so that the food lies in the pan and not on it
      for (let x = -52; x <= 52; x++) { const y = 108 + 10 * sqrt(1 - (x / 57) ** 2); R(B, 156 + x, y - 1, 1, 2, '#6a6688'); R(B, 156 + x, y - 2, 1, 1, '#a8a4c4'); }
      if (heat > .2 && Math.random() < dt * heat * 30) { const x = 156 + rnd(-45, 45); bit({ x, y: 108, vx: rnd(-30, 30), vy: rnd(-60, -20), g: 160, t: .3, col: '#ffe890' }); }
      if (Math.random() < dt * heat * 12) fx.steam(156 + rnd(-40, 40), 92, q.heat > q.band + 16 ? '#3a3440' : '#e8f0f8');
      if (q.good && q.t > 0 && Math.random() < dt * 7) fx.stars(156 + rnd(-55, 55), 102 + rnd(-20, 5), '#ffe468', 4, 16);
      // the thermometer: brass and glass
      const br = ramp('#c89838'), Y = (v) => 165 - v * 1.3; R(B, 301, 30, 23, 142, br[1]); R(B, 301, 30, 3, 142, br[3]); R(B, 321, 30, 3, 142, br[0]); R(B, 306, 34, 13, 134, '#181020'); R(B, 306, Y(q.band + 16), 13, 32 * 1.3, 'rgba(120,230,100,.25)'); R(B, 306, Y(q.band + 10), 13, 20 * 1.3, 'rgba(120,230,100,.6)'); R(B, 303, Y(q.band + 10), 19, 1, '#c8ffb0'); R(B, 303, Y(q.band - 10), 19, 1, '#c8ffb0');
      const col = q.good ? ['#ffd840', '#fff4a8'] : q.heat > q.band ? ['#f04830', '#ff9878'] : ['#3888e0', '#90c8ff']; R(B, 309, Y(q.heat), 7, 166 - Y(q.heat), col[0]); R(B, 309, Y(q.heat), 2, 166 - Y(q.heat), col[1]); ball(B, 312, 168, 9, 8, ramp(col[0])); R(B, 298, Y(q.heat) - 1, 29, 3, '#ffffff'); R(B, 298, Y(q.heat) + 2, 29, 1, '#20101a'); R(B, 307, 36, 1, 126, 'rgba(255,255,255,.35)'); glow(B, 312, Y(q.heat), 16, col[0], .9);
    },
    toss(q, now, dt) {
      backdrop('cook', now, .16); const x = k(q.px), f = q.food;
      if (f) { const tx = k(f.x1), r = 15 + sin(now / 90) * 2; for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2 + now / 500; R(B, tx + cos(a) * r, 162 + sin(a) * r * .28, 2, 1, i % 2 ? '#ffe468' : '#fff8d0'); } glow(B, tx, 162, 20, '#ffc830', .9); shadow(k(f.x), 162, 6 + 10 * (1 - min(1, sin(PI * min(1, f.t))))); }
      shadow(x, 165, 36); hand(x + 66, 148, '#e8e4ec', 1); pan(x, 148, 34);
      if (!f && q.n < 5) (q.ids || []).slice(0, 3).forEach((id, i) => put(B, sprite(id), x - 17 + i * 17, 142, .8 + 0 * i));
      if (f) { const fx0 = k(f.x), fy = k(f.y); for (let i = 3; i >= 1; i--) { const t = max(0, f.t - i * .045); B.globalAlpha = .22 / i + .06; put(B, sprite(f.id), k(f.x0 + (f.x1 - f.x0) * t), k(440 - sin(PI * t) * 330), 1.4, t * 9); } B.globalAlpha = 1; put(B, sprite(f.id), fx0, fy, 1.4, f.t * 9); if (Math.random() < dt * 40) bit({ x: fx0 + rnd(-10, 10), y: fy + rnd(-10, 10), t: .35, col: COLOR[f.id], kind: 'star' }); }
      for (let i = 0; i < 5; i++) { const s = q.L[i], px = 284 + i * 11.4; ball(B, px + 4, 37, 4, 4, ramp(s == null ? '#3a3448' : s >= .95 ? '#f8c840' : s >= .7 ? '#70c850' : s >= .4 ? '#b8b4cc' : '#e84860')); }
    },
    order(q, now, dt) {
      backdrop('doc', now, .28); const listening = q.t >= q.seq.length * .72 + .2;
      beam(B, 14, 135, 328, 8); R(B, 20, 143, 316, 4, 'rgba(10,4,20,.5)');
      q.jars.forEach((id, i) => {
        const x = k(q.X(i)), lit = q.lit === i && q.litT > 0, lift = lit ? 7 : 0, col = COLOR[id];
        if (lit) { const c3 = hex(col); for (const [m, a] of [[1, .12], [.68, .12], [.36, .14]]) poly(B, [[x - 7 * m, 18], [x + 7 * m, 18], [x + 31 * m, 135], [x - 31 * m, 135]], `rgba(${c3[0]},${c3[1]},${c3[2]},${a})`); glow(B, x, 102 - lift, 44, col, 1); } else glow(B, x, 108, 26, col, .35);
        shadow(x, 135, 22, .5);
        const top = 76 - lift, bot = 133 - lift;
        for (let y = top; y <= bot; y++) { const e = y < top + 6 ? 21 - (top + 6 - y) : y > bot - 5 ? 21 - (y - bot + 5) : 21; R(B, x - e, y, e * 2 + 1, 1, lit ? 'rgba(255,248,210,.3)' : 'rgba(150,210,240,.17)'); R(B, x - e, y, 1, 1, lit ? '#fff4c0' : '#a8e0f8'); R(B, x + e, y, 1, 1, lit ? '#e8b848' : '#4a80a8'); }
        R(B, x - 16, bot, 33, 1, '#6aa8c8'); R(B, x - 17, top + 8, 3, 34, 'rgba(255,255,255,.4)'); R(B, x - 17, bot - 10, 3, 4, 'rgba(255,255,255,.4)');
        const wd = ramp('#b8783c'); R(B, x - 14, top - 9 - (lit ? 6 : 0), 29, 8, wd[2]); R(B, x - 14, top - 9 - (lit ? 6 : 0), 29, 2, wd[3]); R(B, x + 9, top - 8 - (lit ? 6 : 0), 6, 7, wd[1]); R(B, x - 16, top - 2, 33, 3, '#8a96a8'); R(B, x - 16, top - 2, 33, 1, '#e0e8f4');
        put(B, sprite(id), x, 108 - lift + sin(now / 420 + i * 1.3) * 3, lit ? 1.25 : 1);
        if (Math.random() < dt * (lit ? 26 : 1.2)) bit({ x: x + rnd(-16, 16), y: 126 - lift, vy: rnd(-30, -10), t: rnd(.6, 1.1), col, kind: 'star' });
        if (listening && q.cur === i) { const b = floor(sin(now / 160) * 2); for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const cx = x + sx * (26 + b), cy = 102 + sy * (40 + b); R(B, min(cx, cx - sx * 7), cy, 8, 2, '#ffd840'); R(B, cx, min(cy, cy - sy * 7), 2, 8, '#ffd840'); } }
      });
      for (let i = 0; i < q.seq.length; i++) { const v = q.L[i]; ball(B, 177 - 34 + i * 13.6, 42, 5, 5, ramp(v == null ? '#3a3050' : v ? '#70d850' : '#e84868')); if (v) glow(B, 177 - 34 + i * 13.6, 42, 9, '#60ff50', .6); }
    },
    pour(q, now, dt, S) {
      backdrop('doc', now, .24); const col = S.D.liquid, t = ramp(col), x = 177, bot = 160, h = 90, Y = (v) => bot - v * h, level = Y(q.fill);
      // the iron stand and the burner under the flask
      shadow(x, 163, 52); glow(B, x, 118, 66, col, .25 + q.fill * .55);
      // the bottle that pours, held by the doctor
      const tip = q.state === 'pour' || q.state === 'drip' ? 1 : 0; q.tilt = (q.tilt || 0) + (tip - (q.tilt || 0)) * min(1, dt * 12);
      B.save(); B.translate(150, 48); B.rotate(q.tilt * 1.75 + .15); const gl = 'rgba(190,235,250,.45)'; R(B, -11, -17, 23, 32, gl); R(B, -9, -12 + (1 - q.tilt) * 3, 19, 25, t[2]); R(B, 4, -9, 6, 22, t[1]); R(B, -7, -10, 3, 20, t[3]); R(B, -6, -27, 13, 11, gl); R(B, -8, -29, 17, 4, '#d8f4ff'); R(B, -11, 14, 23, 2, '#6aa8c8'); R(B, -11, -2, 23, 6, '#e8d8b0'); R(B, -2, 0, 5, 2, '#8a2a3a'); if (!q.tilt || q.tilt < .5) R(B, -4, -34, 9, 6, '#b8783c'); B.restore(); hand(143, 50, '#e8f0f4');
      // the stream
      if (q.flow > 0) { const w = 2 + q.flow * 7, x0 = 168, y0 = 44; for (let i = 0; i <= 14; i++) { const u = i / 14; R(B, x0 + (x - x0) * min(1, u * 2.2) - w / 2, y0 + u * u * (level - y0) + (1 - u) * u * 8, w, max(2, (level - y0) / 8), t[2]); } R(B, x - w / 2, y0 + 16, 1, max(0, level - y0 - 16), '#ffffff'); if (Math.random() < .8) fx.splash(x, level - 1, t[3], 2); if (Math.random() < dt * 8) fx.steam(x, level - 4, t[3]); }
      // the liquid, with a moving surface and bubbles
      if (q.fill > 0) { const amp = .6 + q.flow * 8; for (let i = -23; i <= 23; i++) { const s = level + sin(i * .35 + now / 110) * amp * .7; R(B, x + i, s, 1, bot - s + 1, t[2]); R(B, x + i, s, 1, 2, t[3]); if (i > 12) R(B, x + i, s + 2, 1, bot - s - 1, t[1]); if (i < -20 || i > 20) R(B, x + i, s + 2, 1, bot - s - 1, t[0]); } R(B, x - 24, level, 1, 1, t[3]); for (let i = 0; i < 16; i++) { const u = (now / 1100 + i * .173) % 1, by = bot - 2 - u * max(0, q.fill * h - 6); if (q.fill > .06) { const bx = x - 19 + (i * 29) % 39 + sin(now / 200 + i) * 2; R(B, bx, by, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 4 ? t[3] : '#ffffff'); } } }
      // the glass in front
      for (const s of [-1, 1]) { R(B, x + s * 25 - 1, bot - h - 8, 2, h + 9, s < 0 ? '#d8f8ff' : '#6aa8c8'); R(B, x + s * 28 - 2, bot - h - 10, 5, 2, '#d8f8ff'); } R(B, x - 26, bot + 1, 53, 3, '#9ad0e8'); R(B, x - 21, bot - h, 4, h - 8, 'rgba(255,255,255,.28)'); R(B, x - 15, bot - h + 4, 1, h - 20, 'rgba(255,255,255,.4)'); for (let i = 1; i < 10; i++) R(B, x + (i % 5 ? 18 : 13), Y(i / 10), i % 5 ? 6 : 11, 1, 'rgba(230,250,255,.6)');
      const L = Y(q.lines[q.i]); glow(B, x, L, 30, '#ffd030', .7); for (let i = -33; i <= 33; i++) if ((i + floor(now / 80)) % 6 < 4) R(B, x + i, L, 1, 2, '#ffe060'); poly(B, [[x + 33, L + 1], [x + 43, L - 5], [x + 43, L + 7]], '#ffd030'); poly(B, [[x - 33, L + 1], [x - 43, L - 5], [x - 43, L + 7]], '#ffd030');
      for (let i = 0; i < 3; i++) { const v = q.L[i], vx = 34 + i * 15; R(B, vx - 3, 47, 7, 4, '#d8f4ff'); ball(B, vx, 58, 6, 7, ramp(v == null ? '#4a4068' : v >= .95 ? '#f8c840' : v >= .7 ? '#70c850' : v >= .4 ? '#b8b4cc' : '#e84860')); R(B, vx - 2, 45, 5, 3, '#b8783c'); }
      // bottles waiting on the table
      bottle(B, 236, 156, 2); bottle(B, 252, 156, 5); bottle(B, 92, 156, 3);
    },
    stir(q, now, dt, S) {
      const col = S.D.liquid, t = ramp(col), done = clamp(q.inside / (q.dur * .8), 0, 1), x = 177, y = 118, C = hex(col), pal = q.speed > q.hi + .25 ? 'hot' : C[1] > C[0] ? 'teal' : C[2] > C[0] ? 'violet' : 'pink';
      backdrop('doc', now, .34); glow(B, x, 162, 84, pal === 'hot' ? '#ff6018' : pal === 'violet' ? '#9040ff' : pal === 'pink' ? '#ff4890' : '#20e8c0', .9);
      big.draw(x - 89, 172, .7 + q.speed * .15, dt, pal);
      glow(B, x, y - 6, 96, col, .3 + done * .7);
      // the iron cauldron
      const iron = ['#100c18', '#1e1a2c', '#343048', '#6c6890'];
      for (let j = 0; j <= 46; j++) { const w = 72 * sqrt(max(0, 1 - (j / 50) ** 2)) + (j < 6 ? 2 : 0); R(B, x - w, y + j, w * 2, 1, iron[2]); R(B, x - w, y + j, w * .3, 1, iron[3]); R(B, x + w * .45, y + j, w * .55, 1, iron[1]); R(B, x - w, y + j, 2, 1, iron[0]); R(B, x + w - 2, y + j, 2, 1, iron[0]); } for (let i = -3; i <= 3; i++) ball(B, x + i * 19, y + 21 + (9 - i * i) * .6, 2, 2, ramp('#8a86a8')); R(B, x - 54, y + 8, 5, 20, 'rgba(255,255,255,.18)');
      const disc = (cy, a, b, c) => { for (let j = -b; j <= b; j++) { const w = a * sqrt(1 - (j / (b + .5)) ** 2); R(B, x - w, cy + j, w * 2, 1, c); } };
      disc(y, 76, 23, iron[3]); disc(y + 1, 74, 22, iron[2]); disc(y + 1, 68, 19, iron[0]);
      // what is in it turns: two arms of light winding into the middle
      for (let j = -17; j <= 17; j++) { const w = floor(64 * sqrt(1 - (j / 17.5) ** 2)); for (let i = -w; i <= w; i++) { const u = i / 64, v = j / 17, r = hypot(u, v), a = atan2(v, u); const s = sin(a * 2 - q.angle * 1.4 + r * 9) + (dith(i + 80, j + 40) - .5) * .9; R(B, x + i, y + 2 + j, 1, 1, r > .93 ? t[0] : s > .75 ? t[3] : s > -.1 ? t[2] : t[1]); } } glow(B, x, y + 2, 34, col, done);
      for (let i = 0; i < 9; i++) { const u = (now / (600 - q.speed * 150) + i * .31) % 1, a = i * 2.4 + q.angle * .6, bx = x + cos(a) * 52 * (.3 + i % 4 * .2), by = y + 2 + sin(a) * 13 * (.3 + i % 4 * .2), r = u * 4; if (u < .8) { ball(B, bx, by - r * .5, r, r, [t[1], t[2], t[3], '#ffffff']); } else for (let n = 0; n < 6; n++) R(B, bx + cos(n) * 6 * (u - .7) * 3, by - 3 + sin(n) * 4 * (u - .7) * 3, 1, 1, '#ffffff'); }
      // the paddle and the hand that holds it
      const sx = x + cos(q.angle) * 42, sy = y + 2 + sin(q.angle) * 11, tx = x + cos(q.angle) * 68, ty = 70 + sin(q.angle) * 8; line(B, sx, sy, tx, ty, '#2a1610', 8); line(B, sx, sy, tx, ty, '#a86a38', 5); line(B, sx - 1, sy, tx - 1, ty, '#e0a868', 1); hand(tx, ty + 8, '#e8f0f4', cos(q.angle) < 0 ? -1 : 1); for (let i = -11; i <= 11; i++) R(B, sx + i, sy + abs(i) % 3 - 1, 1, 2, t[3]);
      // the front of the rim passes before the paddle
      for (let i = -70; i <= 70; i++) { const yy = y + 1 + 22 * sqrt(1 - (i / 75) ** 2); R(B, x + i, yy - 3, 1, 3, iron[2]); R(B, x + i, yy - 3, 1, 1, iron[3]); }
      if (Math.random() < dt * (3 + done * 14)) fx.steam(x + rnd(-50, 50), y - 8, t[3]); if (q.good && q.t > 0 && Math.random() < dt * 14) bit({ x: x + rnd(-60, 60), y: y + rnd(-6, 8), vy: rnd(-60, -25), t: rnd(.6, 1.1), col: t[3], kind: 'star' });
    },
  };

  // ================= before and after =================
  const confetti = []; let party = 0;
  function rays(x, y, col, now, a) { const t = hex(col); B.fillStyle = `rgba(${t[0]},${t[1]},${t[2]},${a})`; for (let i = 0; i < 14; i++) { const w = i / 14 * PI * 2 + now / 2600; B.beginPath(); B.moveTo(x, y); B.lineTo(x + cos(w) * 300, y + sin(w) * 300); B.lineTo(x + cos(w + .2) * 300, y + sin(w + .2) * 300); B.fill(); } }
  function intro(role, ids, now, dt) {
    backdrop(role, now, .55); const col = role === 'cook' ? '#ffb040' : '#a070ff'; rays(178, 52, col, now, .07); glow(B, 178, 52, 70, col, .9);
    const d = ids.length; ids.forEach((id, i) => { const s = i < d / 2 ? -1 : 1, n = s < 0 ? i : i - ceil(d / 2); put(B, sprite(id), 178 + s * (62 + (n % 3) * 30), 40 + (n % 2) * 26 + sin(now / 380 + i * 1.6) * 4, 1, sin(now / 700 + i) * .3); });
    for (let y = 96; y < 182; y++) { const w = 150 - max(0, 4 - min(y - 96, 181 - y)); R(B, 178 - w, y, w * 2, 1, 'rgba(14,8,22,.78)'); }
    if (Math.random() < dt * 14) bit({ x: rnd(20, 336), y: rnd(15, 90), vy: rnd(-20, -6), t: rnd(.5, 1), col, kind: 'star' });
  }
  function result(role, grade, now, dt, since) {
    const col = { s: '#ffc830', a: '#60d850', b: '#48a0f0', c: '#b8b0c8' }[grade]; backdrop(role, now, .62); rays(77, 88, col, now, .16); rays(243, 50, col, -now * .7, .08); glow(B, 77, 88, 82, col, 1); glow(B, 243, 50, 56, col, .8);
    for (let y = 100; y < 184; y++) { const w = 106 - max(0, 4 - min(y - 100, 183 - y)); R(B, 243 - w, y, w * 2, 1, 'rgba(14,8,22,.8)'); }
    if ((grade === 's' || grade === 'a') && since < 4 && Math.random() < dt * (grade === 's' ? 60 : 25)) confetti.push({ x: rnd(0, W), y: -4, vy: rnd(30, 70), a: rnd(0, 9), col: ['#ffc830', '#ff5a7c', '#60d850', '#48a0f0', '#d880ff'][floor(rnd(0, 5))] });
    for (let i = confetti.length - 1; i >= 0; i--) { const c = confetti[i]; c.y += c.vy * dt; c.a += dt * 7; if (c.y > H) { confetti.splice(i, 1); continue; } R(B, c.x + sin(c.a) * 4, c.y, abs(cos(c.a)) > .5 ? 3 : 1, 2, c.col); }
    if (Math.random() < dt * 9) bit({ x: 77 + rnd(-60, 60), y: 88 + rnd(-55, 55), t: rnd(.3, .7), col, kind: 'star' });
    party = since;
  }
  // puts the painted picture on the game’s canvas, three times its size, shaken if something hard has just happened
  function show(g, dt) { drawBits(dt); shake = max(0, shake - dt * 18); const sx = shake ? round(rnd(-shake, shake)) : 0, sy = shake ? round(rnd(-shake, shake)) : 0; g.imageSmoothingEnabled = false; g.drawImage(buf, sx * 3 - 2, sy * 3, W * 3, H * 3); }
  const reset = () => { fx.clear(); confetti.length = 0; };
  return { W, H, scenes, intro, result, show, fx, sprite, COLOR, reset };
})();
