// Mare dei Sogni: the man-eating plant of Usopp's Devil seed, painted pixel by pixel after Nick's picture (green, lighter dots).
// One pixel of its canvas is one big pixel of the world (2 units). arms.js grows it, puts it down and makes it bite.
'use strict';
const PLANTS = (() => {
  const { cos, sin, PI, hypot, max, min, round, floor, abs, atan2 } = Math, rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const STEM = ['#1b3a17', '#2c5a22', '#44802c', '#62a238', '#8cc24a'], LEAF = ['#16401c', '#22602a', '#318236', '#4ca23c', '#80c24e', '#b4dc6c'];
  const SKIN = ['#20461a', '#356a22', '#558c2a', '#7eac34', '#aacb46', '#d6e27a'];
  const sheet = (W, H) => { const a = new Array(W * H).fill(null); return { W, H, a, set(x, y, c) { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < W && y < H) a[y * W + x] = c; }, get: (x, y) => (x >= 0 && y >= 0 && x < W && y < H ? a[y * W + x] : null) }; };
  const pick = (ramp, v, x, y) => { const f = max(0, min(.999, v)) * (ramp.length - 1), i = floor(f), d = [[0, .5], [.75, .25]][y & 1][x & 1]; return ramp[min(ramp.length - 1, i + (f - i > d + .12 ? 1 : 0))]; };
  const bez = (p, t) => { const u = 1 - t; return [0, 1].map((k) => u * u * u * p[0][k] + 3 * u * u * t * p[1][k] + 3 * u * t * t * p[2][k] + t * t * t * p[3][k]); };
  // a broad leaf that droops, with its midrib and veins
  function leaf(S, x, y, a, len, wid, droop, shade, seed) {
    for (let s = 0; s <= len; s += .4) { const k = s / len, cx = x + cos(a) * s, cy = y + sin(a) * s + droop * k * k * len, a2 = atan2(sin(a) + 2 * droop * k, cos(a)), nx = -sin(a2), ny = cos(a2), hw = wid * sin(PI * min(.98, k * .92 + .05)) ** .85 * (1 + .1 * sin(k * 19 + seed));
      for (let v = -hw; v <= hw; v += .5) { const up = (v * ny < 0 ? 1 : -1), vein = ((s - abs(v) * 1.1 + 40) % 5) < 1, rib = abs(v) < .6, edge = abs(v) > hw - 1; let l = shade + (up > 0 ? .2 : -.08) + .12 * k + (rnd(round(s) * 5 + round(v) * 11 + seed) - .5) * .12; if (vein) l -= .2; if (rib) l = shade + .46; if (edge) l -= .14; S.set(cx + nx * v, cy + ny * v, pick(LEAF, l, round(cx + nx * v), round(cy + ny * v))); } }
  }
  function outline(S) { const add = []; for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) if (!S.get(x, y) && (S.get(x + 1, y) || S.get(x - 1, y) || S.get(x, y + 1) || S.get(x, y - 1))) add.push([x, y]); for (const [x, y] of add) S.set(x, y, '#0b1608'); }
  function canvas(S) { const c = document.createElement('canvas'); c.width = S.W; c.height = S.H; const g = c.getContext('2d'); for (let y = 0; y < S.H; y++) for (let x = 0; x < S.W; x++) { const v = S.a[y * S.W + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } } return c; }
  // --- the plant in Nick's picture: a two-shelled head ringed with knobbed fingers, a knotted stalk, curling roots
  const DOT = ['#8fbe4e', '#c2e478', '#e6f7a6'], IN = ['#4c6a14', '#77961c', '#a6c22c', '#cbe04a', '#e4ee78'], ROD = ['#1d4a1c', '#2f6e26', '#4a9430', '#72b83e', '#a2d655'], DARK = '#0b1608';
  const disc = (S, x, y, r, f) => { for (let j = floor(y - r); j <= y + r; j++) for (let i = floor(x - r); i <= x + r; i++) { const nx = (i - x) / (r + .25), ny = (j - y) / (r + .25); if (nx * nx + ny * ny <= 1) S.set(i, j, f(nx, ny, i, j)); } };
  // a bendy round limb along a curve, with its own dark edge so that loops and crossings read
  function limb(S, p, r0, r1, ramp, seed, lift = 0) {
    const N = 110, at = (i) => { const t = i / N; return [...bez(p, t), r0 + (r1 - r0) * t]; };
    for (let i = 4; i <= N - 4; i++) { const [x, y, r] = at(i); disc(S, x, y, r + 1, () => DARK); if (i > 7) { const [px, py, pr] = at(i - 6); disc(S, px, py, pr, (nx, ny, a, b) => pick(ramp, .52 - nx * .4 - ny * .3 + lift, a, b)); } }
    for (let i = 0; i <= N; i++) { const [x, y, r] = at(i); disc(S, x, y, r, (nx, ny, a, b) => pick(ramp, .52 - nx * .4 - ny * .3 + lift + (rnd(a * 7 + b * 13 + seed) - .5) * .08, a, b)); }
  }
  // one jaw, side on: a spotted bowl with its lip, the dotted inside seen a little, and knobbed fingers reaching into the mouth
  // (hx, hy) = the hinge, side = -1 the upper one, 1 the lower one
  function jaw(S, hx, hy, R, side, gape, seed) {
    const a = side * (.1 + gape * .72), c = cos(a), sn = sin(a), L = R * 1.95, half = L / 2, T = R * .3, D = R * .78;
    const at = (u, v) => [hx + u * c - v * side * sn, hy + u * sn + v * side * c];
    const each = (f) => { for (let y = floor(hy - L - D); y <= hy + L + D; y++) for (let x = floor(hx - D); x <= hx + L + D; x++) { const dx = x - hx, dy = y - hy, u = dx * c + dy * sn, v = (-dx * sn + dy * c) * side; f(x, y, (u - half) / half, v); } };
    const spots = (n, place, big, cols) => { for (let i = 0; i < n; i++) { const t = i * 2.39996 + seed, q = Math.sqrt((i + .6) / n), [x, y] = at(...place(cos(t) * q, sin(t) * q)), r = max(.4, R * big * (.55 + .7 * rnd(seed * 3 + i))); disc(S, x, y, r, (nx, ny) => cols[nx + ny < 0 ? 2 : 1]); } };
    // the bowl, its edge dark
    each((x, y, k, v) => { if (v < 0) return; const d = k * k + (v / D) ** 2; if (d > 1.14) return; if (d > 1) return S.set(x, y, DARK); const nz = Math.sqrt(1 - d), light = -k * .3 - (v / D) * side * .5 + nz * .6; S.set(x, y, pick(SKIN, .16 + .66 * light + (rnd(x * 11 + y * 5 + seed) - .5) * .06 - (abs(sin(k * 5 / (1.4 - v / D))) < .14 ? .12 : 0), x, y)); });
    spots(round(R * .55), (p, q) => [half + p * half * .78, T * .9 + abs(q) * (D - T) * .8], .062, DOT);
    // fingers all along the lip, leaning into the mouth
    const n = max(8, min(15, round(R * .7))), w = max(.7, R * .058), edge = R < 16 ? .55 : 1;
    for (let i = 0; i < n; i++) { const t = i / (n - 1) * PI * 1.04 - PI * 1.02, k = cos(t), u = half + k * half * .97, v = sin(t) * T * .9, mu = k * .75, mv = -.8 + sin(t) * .25, m = hypot(mu, mv), l = R * (.3 + .12 * rnd(seed + i)), [x, y] = at(u, v), [tx, ty] = at(u + mu / m * l, v + mv / m * l);
      for (let s = 0; s <= 1; s += .1) disc(S, x + (tx - x) * s, y + (ty - y) * s, w + edge, () => DARK); disc(S, tx, ty, w * 1.6 + edge, () => DARK);
      for (let s = 0; s <= 1; s += .1) disc(S, x + (tx - x) * s, y + (ty - y) * s, w, (nx, ny, p, q) => pick(ROD, .4 + .35 * s - (nx + ny) * .3, p, q)); disc(S, tx, ty, w * 1.6, (nx, ny, p, q) => pick(ROD, .74 - (nx + ny) * .34, p, q)); }
    // the inside: a bright lip round a throat that darkens to the hinge
    each((x, y, k, v) => { const d = k * k + (v / T) ** 2; if (d > 1.1) return; if (d > 1) { if (v < 0) S.set(x, y, DARK); return; } if (d > .72) return S.set(x, y, pick(ROD, .9 - k * .1, x, y)); S.set(x, y, pick(IN, .02 + (k + 1) * .42 + .14 * d + (rnd(x * 3 + y * 17 + seed) - .5) * .1, x, y)); });
    spots(round(R * .7), (p, q) => [half + (p * .5 + .22) * half, q * T * .5], .036, DOT);
  }
  function sprig(S, x, y, a, len, wid, droop, shade, seed) { leaf(S, x, y, a, len, wid, droop, shade, seed); for (let i = 1; i < 4; i++) disc(S, x + cos(a) * len * i / 4.4, y + sin(a) * len * i / 4.4 + droop * (i / 4.4) ** 2 * len - wid * .35, max(.4, len * .018), () => DOT[1]); }
  const made = new Map();
  // H = how tall in pixels, face = 1 looks right, -1 looks left, gape = how wide the two shells are apart
  function plant(H, face, gape, seed = 1) {
    const key = [H, face, gape.toFixed(2), seed].join(); if (made.has(key)) return made.get(key);
    const W = round(H * 2), Hh = round(H * 1.62), S = sheet(W, Hh), bx = W / 2, by = Hh - round(H * .16), R = H * .3, hx = bx + H * .08, hy = by - H * .94, P = (x, y) => [bx + x * H, by + y * H];
    // curling tendril behind, then the back leaves
    let px = bx - H * .06, py = by - H * .3; for (let s = 0; s < 1; s += .008) { const a = PI * 1.08 + s * s * 7.4, st = H * .0075 * (1.25 - s); px += cos(a) * st; py += sin(a) * st; disc(S, px, py, max(.7, H * .022 * (1 - s)) , (nx, ny, i, j) => pick(STEM, .7 - (nx + ny) * .3, i, j)); }
    sprig(S, bx, by - H * .2, -.55, H * .36, H * .085, .2, .2, seed + 1); sprig(S, bx, by - H * .17, PI + .42, H * .34, H * .08, .24, .24, seed + 2);
    // the knotted stalk: up, round in a loop, then into the head
    limb(S, [P(.02, -.02), P(.24, -.08), P(.27, -.4), P(.03, -.41)], H * .07, H * .052, STEM, seed, -.04);
    limb(S, [P(.03, -.41), P(-.2, -.43), P(-.21, -.17), P(.0, -.18)], H * .052, H * .05, STEM, seed + 1);
    limb(S, [P(.0, -.18), P(.26, -.2), P(-.2, -.55), [hx - R * .74, hy + R * .06]], H * .05, H * .062, STEM, seed + 2, .06);
    for (let i = 0; i < 7; i++) disc(S, ...P([.16, .17, .05, -.14, .06, -.01, -.06][i], [-.1, -.27, -.41, -.3, -.36, -.5, -.59][i]), max(.4, H * .011), () => DOT[1]);
    // the mouth, side on: an upper and a lower jaw on one hinge at the top of the stalk
    jaw(S, hx - R * .72, hy, R, -1, gape, seed + 3); jaw(S, hx - R * .72, hy, R, 1, gape, seed + 4);
    disc(S, hx - R * .72, hy, R * .2, (nx, ny, i, j) => pick(STEM, .65 - (nx + ny) * .3, i, j));
    // front leaves and the roots that crawl over the ground
    sprig(S, bx - 1, by - H * .06, PI - .18, H * .3, H * .075, .2, .36, seed + 7); sprig(S, bx + 1, by - H * .05, .16, H * .27, H * .07, .18, .32, seed + 8);
    for (const [a, b, c, d, k] of [[[-.03, -.05], [-.2, -.16], [-.34, .02], [-.5, -.03], 0], [[.03, -.05], [.2, -.17], [.3, .04], [.5, -.02], 1], [[-.01, -.03], [-.06, .04], [-.2, .13], [-.3, .07], 2], [[.01, -.03], [.1, .02], [.14, .14], [.28, .09], 3]]) {
      limb(S, [P(...a), P(...b), P(...c), P(...d)], H * .045, H * .02, SKIN, seed + 9 + k, .06); const [ex, ey] = P(...d), dir = d[0] < 0 ? -1 : 1; let x = ex, y = ey; for (let s = 0; s < 1; s += .04) { const ang = (dir > 0 ? 0 : PI) - dir * s * 4.4, st = H * .0085 * (1.2 - s); x += cos(ang) * st * 1.4; y += sin(ang) * st * 1.4; disc(S, x, y, max(.6, H * .02 * (1 - s * .6)), (nx, ny, i, j) => pick(SKIN, .68 - (nx + ny) * .3, i, j)); } }
    outline(S); let c = canvas(S);
    if (face < 0) { const m = document.createElement('canvas'); m.width = W; m.height = Hh; const g = m.getContext('2d'); g.translate(W, 0); g.scale(-1, 1); g.drawImage(c, 0, 0); c = m; }
    const out = { c, bx, by }; made.set(key, out); return out;
  }
  // put one down with its foot at (x, y) of the world
  const put = (g, x, y, p) => { const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(p.c, round((x - p.bx * 2) / 2) * 2, round((y - p.by * 2) / 2) * 2, p.c.width * 2, p.c.height * 2); g.imageSmoothingEnabled = was; };
  return { plant, put };
})();
