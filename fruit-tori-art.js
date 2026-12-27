// Mare dei Sogni: the drawings of the Phoenix. Clean shapes filled cell by cell on the big pixels, every feather and claw its own, with a line round the whole body
'use strict';
window.TORIART = (() => {
  const { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, PI } = Math;
  // one set of colours for every move: those of the hybrid form's fire (Nick). Muted blues, yellow inside
  const C = { ink: '#1b4674', deep: '#1b4674', blue: '#2f6ea6', cyan: '#4d9ac2', light: '#8cc0d4', white: '#dcc682', gold: '#c9a44e', goldL: '#dcc682', goldD: '#a87c34', claw: '#2a1a22', horn: '#dcc682' };
  const lerp = (a, b, t) => a + (b - a) * t, mix = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)];

  // ---------- a sheet of cells of 2 x 2 ----------
  // at(x, y) turns the drawing's own coordinates into the island's: move, mirror and tilt it whole
  const SEE = .7;
  function sheet(at = (x, y) => [x, y]) {
    const M = new Map(), key = (i, j) => (j + 8192) * 16384 + (i + 8192);
    function poly(pts, fill, edge) {
      const P = pts.map((p) => { const q = at(p[0], p[1]); return [q[0] / 2, q[1] / 2]; });
      let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = min(y0, p[1]); y1 = max(y1, p[1]); }
      const rows = new Map();
      for (let j = floor(y0); j <= ceil(y1); j++) {
        const y = j + .5, xs = [];
        for (let n = 0, m = P.length - 1; n < P.length; m = n++) { const a = P[n], b = P[m]; if ((a[1] > y) !== (b[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((a, b) => a - b); const R = [];
        for (let n = 0; n + 1 < xs.length; n += 2) for (let i = ceil(xs[n] - .5); i + .5 <= xs[n + 1]; i++) R.push(i);
        if (R.length) rows.set(j, new Set(R));
      }
      for (const [j, R] of rows) for (const i of R) {
        const rim = edge && !(R.has(i - 1) && R.has(i + 1) && rows.get(j - 1) && rows.get(j - 1).has(i) && rows.get(j + 1) && rows.get(j + 1).has(i));
        M.set(key(i, j), rim ? edge : fill);
      }
    }
    // a line of one cell, so that the thinnest points are never lost
    function hair(a, b, c) { const p = at(a[0], a[1]), q = at(b[0], b[1]), n = max(1, ceil(hypot(q[0] - p[0], q[1] - p[1]) / 1.5)); for (let s = 0; s <= n; s++) M.set(key(floor(lerp(p[0], q[0], s / n) / 2), floor(lerp(p[1], q[1], s / n) / 2)), c); }
    // a tapering band through several points: widths one for each
    function band(pts, widths, fill, edge) {
      const L = [], R = [];
      for (let i = 0; i < pts.length; i++) { const a = pts[max(0, i - 1)], b = pts[min(pts.length - 1, i + 1)], d = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, w = widths[i] / 2; L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); R.push([pts[i][0] - nx * w, pts[i][1] - ny * w]); }
      poly(L.concat(R.reverse()), fill, edge);
    }
    const disc = (x, y, rx, ry, fill, edge, turn = 0) => { const P = []; for (let i = 0; i < 20; i++) { const b = i / 20 * PI * 2, u = cos(b) * rx, v = sin(b) * ry; P.push([x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn)]); } poly(P, fill, edge); };
    function lay(g, outline = C.ink, mono = null, gap = null, solid = false) { // mono: the whole shape in one colour (the frames of a great blow)
      const was = g.globalAlpha; if (!solid && !mono) g.globalAlpha = was * SEE; // fire is a bit see-through (Nick)
      if (outline) { const O = new Set(); for (const k of M.keys()) for (const d of [1, -1, 16384, -16384]) if (!M.has(k + d)) O.add(k + d); g.fillStyle = outline; for (const k of O) g.fillRect((k % 16384 - 8192) * 2, (floor(k / 16384) - 8192) * 2, 2, 2); }
      let last = null; for (const [k, v] of M) { const c = mono ? (gap && v === C.deep ? gap : mono) : v; if (c !== last) g.fillStyle = last = c; g.fillRect((k % 16384 - 8192) * 2, (floor(k / 16384) - 8192) * 2, 2, 2); }
      g.globalAlpha = was;
    }
    return { poly, band, disc, hair, lay };
  }

  // one feather: from its root, along a, len long and wid wide, its end bent by bend. tones = [body, light streak, the end]
  function feather(S, x, y, a, len, wid, tones, bend = 0) {
    const c = cos(a), s = sin(a), T = [0, .16, .5, .78, 1], W = [.55, .95, 1, .72, 0];
    const pt = (t, side) => { const b = bend * len * t * t; return [x + c * len * t - s * (b + side), y + s * len * t + c * (b + side)]; };
    const w = (t) => { let i = 0; while (i < 3 && t > T[i + 1]) i++; return lerp(W[i], W[i + 1], (t - T[i]) / (T[i + 1] - T[i])) * wid / 2; };
    const shape = (t0, t1, k0, k1, fill, edge) => { const ts = [t0, ...T.filter((t) => t > t0 && t < t1), t1]; S.poly(ts.map((t) => pt(t, w(t) * k0)).concat(ts.slice().reverse().map((t) => pt(t, w(t) * k1))), fill, edge); };
    S.hair(pt(.5, 0), pt(1, 0), C.ink);
    shape(0, 1, 1, -1, tones[0], C.deep);
    if (wid > 5) { shape(.1, .7, .1, -.55, tones[1]); if (tones[2]) shape(.68, .96, .55, -.55, tones[2]); }
  }

  // ---------- a wing that is an arm ----------
  // it grows from the shoulder (x, y). side = which way it opens (1 right, -1 left) · up = how high the arm is lifted (radians) · open 0..1 · k = its size · far = the one behind the body
  // span = how long the arm is, fan = how long its feathers are, sweep = how late along the hand they turn outward
  // flex = a wing that bends: elbow and hand = where the outer two parts have got to (they come after the shoulder), drag = how hard the air pulls the feathers back
  function wing(S, x, y, side, up, open, k, far = 0, wave = 0, span = 1, fan = 1, sweep = 1.35, flex = null) {
    const elbow = flex ? flex.elbow : up, hand = flex ? flex.hand : up, drag = flex ? flex.drag : 0;
    const o = max(.12, min(1, open)), at = (p) => [x + p[0] * side, y + p[1]], ang = (a) => (side > 0 ? a : PI - a);
    const a1 = k * span, U = [cos(up) * 11 * a1, -sin(up) * 11 * a1], W = [U[0] + cos(elbow + .45 * o) * 14 * a1, U[1] - sin(elbow + .45 * o) * 14 * a1], tipUp = hand - .1, H = [W[0] + cos(tipUp) * 11 * a1, W[1] - sin(tipUp) * 11 * a1];
    const P = far ? [C.deep, C.blue, C.cyan] : [C.blue, C.cyan, C.light], Q = far ? [C.blue, C.cyan, C.blue] : [C.cyan, C.light, C.white], G = far ? [C.goldD, C.gold] : [C.gold, C.goldL];
    const hang = 1.28 - hand * .42 + (1 - o) * .5 + drag * .5; // the way the long feathers hang
    const put = (base, a, len, wid, tones, bend) => { const b = at(base); feather(S, b[0], b[1], ang(a), len * k * fan, wid * k, tones, bend * side); };
    // the long ones of the hand, the outermost along the arm's own line
    for (let i = 7; i >= 0; i--) { const t = i / 7, a = lerp(hang - .15, -tipUp + .06, t ** sweep * o); put(mix(W, H, t), a + sin(wave * 6 + i) * .04 + drag * (.35 + .65 * t) + (flex ? sin(wave * 9 - i * .8) * .09 : 0), (17 + 13 * sin(min(1, t * .82 + .12) * PI)) * (.55 + .45 * o), 6.4, [P[0], P[1], i % 2 ? Q[0] : P[1]], -.07); }
    for (let i = 0; i < 7; i++) { const t = i / 6; put(mix(U, W, t), hang + .28 - t * .3 + sin(wave * 5 + i * 1.7) * .05 + drag * .4 + (flex ? sin(wave * 9 + i * .8) * .07 : 0), (13 + 6 * t) * (.6 + .4 * o), 6, [i % 2 ? P[0] : P[1], i % 2 ? P[1] : P[2], Q[0]], -.06); }
    for (let i = 0; i < 3; i++) put(mix([0, 0], U, i / 2), hang + .55 - i * .12, 7 + i * 3, 5.5, [P[1], P[2], 0], -.05);
    // the short ones over them: cyan, then gold, as on the bird itself
    for (let i = 0; i < 9; i++) { const t = i / 8, base = t < .6 ? mix(U, W, t / .6) : mix(W, H, (t - .6) / .4); put(base, hang - .05 - t * t * (hang + tipUp - .2) * .75, 11 - abs(t - .55) * 6, 4.6, [Q[0], Q[1], 0], -.04); }
    for (let i = 0; i < 7; i++) { const t = i / 6, base = t < .5 ? mix([0, 0], U, t * 2) : mix(U, W, t * 2 - 1); put([base[0], base[1] + k], hang + .1 - t * .4, 6.5, 4, [G[0], G[1], 0], 0); }
    // the arm itself along the leading edge
    S.band([[0, 0], U, W, mix(W, H, .85)].map(at), [4.6 * k + 2, 4 * k + 1, 3 * k + 1, 1.5], far ? C.cyan : C.light, C.deep);
    S.band([[0, -k * .7], [U[0], U[1] - k * .9], [W[0], W[1] - k * .7]].map(at), [1.6 * k, 1.4 * k, k], far ? C.light : C.white);
  }

  // ---------- the same, as living fire ----------
  // one tongue of flame from (x, y) toward a: it sways along its length and its reach leaps and sinks
  function tongue(S, x, y, a, len, wid, t, seed, col, edge) {
    const leap = .82 + .22 * sin(t * 13 + seed * 2.3) + .12 * sin(t * 23 + seed * 5.1), L = len * leap, nx = -sin(a), ny = cos(a), sway = (v) => sin(t * 10 - v * 4 + seed * 1.7) * len * .13 * v;
    const pts = [0, .34, .68, 1].map((v) => [x + cos(a) * L * v + nx * sway(v), y + sin(a) * L * v + ny * sway(v) - v * v * len * .12]); // fire leans upward
    S.band(pts, [wid, wid * .92, wid * .55, .5], col, edge);
  }
  // its own blues, so that fire stays blue whatever is paled round it: rim, outer, middle, heart
  const FIRE = ['#1b4674', '#2f6ea6', '#4d9ac2', '#8cc0d4'], GLOW = ['#a87c34', '#c9a44e', '#dcc682']; // and the yellow that burns inside it: edge, body, heart
  // a wing of fire on the same bones as the feathered one. Three coats, the outer the faintest, and sparks leaving it
  function flameWing(g, x, y, side, up, open, k, far, t, span = 1, fan = 1, flex = null) {
    const elbow = flex ? flex.elbow : up, hand = flex ? flex.hand : up, drag = flex ? flex.drag : 0, o = max(.12, min(1, open)), a1 = k * span, ang = (a) => (side > 0 ? a : PI - a), at = (p) => [x + p[0] * side, y + p[1]];
    const U = [cos(up) * 11 * a1, -sin(up) * 11 * a1], W = [U[0] + cos(elbow + .45 * o) * 14 * a1, U[1] - sin(elbow + .45 * o) * 14 * a1], H = [W[0] + cos(hand - .1) * 11 * a1, W[1] - sin(hand - .1) * 11 * a1];
    const hang = 1.28 - hand * .42 + (1 - o) * .5 + drag * .5, licks = [];
    for (let i = 5; i >= 0; i--) { const v = i / 5; licks.push([mix(W, H, v), lerp(hang - .15, -(hand - .1) + .06, v * v * o) + drag * (.35 + .65 * v), (22 + 17 * sin(min(1, v * .82 + .12) * PI)) * (.55 + .45 * o), 8]); }
    for (let i = 0; i < 5; i++) { const v = i / 4; licks.push([mix(U, W, v), hang + .24 - v * .3 + drag * .4, 15 + 8 * v, 7.6]); }
    for (let i = 0; i < 3; i++) licks.push([mix([0, 0], U, i / 2), hang + .5 - i * .12, 9 + i * 3, 7]);
    const was = g.globalAlpha, C1 = sheet(); // every coat on one sheet: stacked sheets would turn solid again
    for (const [coat, len, wid] of [[FIRE[far ? 0 : 1], 1.12, 1.15], [FIRE[far ? 1 : 2], .76, .76], [GLOW[0], .52, .56], [GLOW[far ? 0 : 1], .34, .34]]) {
      const S = C1;
      licks.forEach(([p, a, l, w], i) => { const b = at(p); tongue(S, b[0], b[1], ang(a), l * k * fan * len, w * k * wid, t, i + side * 3, coat); });
      // the top edge burns upward
      for (let i = 0; i < 6; i++) { const v = i / 5, p = v < .5 ? mix([0, 0], U, v * 2) : mix(U, W, v * 2 - 1), b = at(p); tongue(S, b[0], b[1], -PI / 2 - side * (.35 + .5 * v), (9 + 8 * sin(v * PI)) * k * len, 5 * k * wid, t * 1.3, i * 2 + 1, coat); }
      S.band([[0, 0], U, W, mix(W, H, .85)].map(at), [6 * k * wid, 5.4 * k * wid, 3.8 * k * wid, 1.5], coat);
    }
    C1.lay(g, FIRE[0]);
    const S = sheet(); S.band([[0, 0], U, W].map(at), [2.4 * k, 2.2 * k, 1.2], GLOW[2]);
    for (let i = 0; i < 9; i++) { const v = (t * 1.6 + i * .37) % 1, p = at(mix(U, H, (i * .61) % 1)); if (v < .85) S.disc(p[0] - side * v * 6 + sin(t * 7 + i) * 3, p[1] + 8 - v * 30, 1.8 - v, 1.8 - v, i % 3 ? FIRE[2] : GLOW[1]); }
    S.lay(g, null); g.globalAlpha = was;
  }

  // where that wing's elbow and wrist are: what it holds is carried at the wrist
  function joints(x, y, side, up, open, k, span = 1, flex = null) {
    const o = max(.12, min(1, open)), a1 = k * span, elbow = flex ? flex.elbow : up, U = [x + cos(up) * 11 * a1 * side, y - sin(up) * 11 * a1];
    return { elbow: U, wrist: [U[0] + cos(elbow + .45 * o) * 14 * a1 * side, U[1] - sin(elbow + .45 * o) * 14 * a1] };
  }

  // ---------- the leg of the bird, from the knee down ----------
  // knee -> ankle (the foot's root). a = the way the foot points · open = how wide the toes are · k = size
  function leg(S, kx, ky, ax, ay, a, open, k, far = 0, toes = .72) { // toes = how big the foot is against the shank
    const gold = far ? C.goldD : C.gold, lite = far ? C.gold : C.goldL, mid = [lerp(kx, ax, .5), lerp(ky, ay, .5)];
    const toe = (turn, len, thick) => {
      const b = a + turn * open, b2 = b + .5 * (turn < 0 ? -1 : 1) * (abs(turn) > 2 ? -1 : .7);
      const j = [ax + cos(b) * len * k, ay + sin(b) * len * k], e = [j[0] + cos(b2) * len * .55 * k, j[1] + sin(b2) * len * .55 * k], tip = [e[0] + cos(b2 + .9) * 4.2 * k, e[1] + sin(b2 + .9) * 4.2 * k], c1 = [e[0] + cos(b2) * 2.8 * k, e[1] + sin(b2) * 2.8 * k];
      S.hair(c1, tip, C.claw); S.band([e, c1, tip], [2.8 * k, 2 * k, .6], C.horn, C.claw);
      S.band([[ax, ay], j, e], [thick * k, thick * k * .85, thick * k * .65], gold, C.goldD); S.hair([ax, ay], j, lite); S.disc(j[0], j[1], thick * k * .42, thick * k * .42, lite);
    };
    const whole_k = k; k = whole_k * toes; toe(2.75, 5.5, 3.6); k = whole_k;
    S.band([[kx, ky], mid, [ax, ay]], [5 * k, 3.6 * k, 4.2 * k], gold, C.goldD);
    for (let i = 1; i < 6; i++) { const t = i / 6, x = lerp(kx, ax, t), y = lerp(ky, ay, t), d = hypot(ax - kx, ay - ky) || 1, nx = -(ay - ky) / d, ny = (ax - kx) / d; S.hair([x + nx * k * 1.4, y + ny * k * 1.4], [x - nx * k * .2, y - ny * k * .2], i % 2 ? lite : C.goldD); }
    k = whole_k * toes; toe(-1, 7.5, 3.8); toe(1, 7.5, 3.8); toe(0, 9, 4.2); k = whole_k;
    const t = toes / .72; S.disc(ax, ay, 2.6 * k * t, 2.4 * k * t, gold); S.disc(ax - k * .6 * t, ay - k * .6 * t, 1.2 * k * t, 1.1 * k * t, lite);
    // the trousers end in a ruff of blue fire
    const down = atan2(ay - ky, ax - kx);
    for (let i = -2; i <= 2; i++) feather(S, kx - cos(down) * 2 * k + i * 1.2 * k, ky - sin(down) * 2 * k, down + i * .4, (5 - abs(i)) * k, 3.4 * k, [i % 2 ? C.blue : C.cyan, C.light, 0]);
  }

  // ---------- the whole phoenix, seen from the side ----------
  // head toward +x, about 190 x 110 at k = 1. flap: -1 wings low .. 1 wings high · t = time, for the tail
  function bird(S, flap, t, k = 1) {
    const P = (x, y) => [x * k, y * k], up = .35 + flap * .75;
    wing(S, 24 * k, -10 * k, -1, up + .5, 1, 2.9 * k, 1, t);
    // the tail: long streamers that wave, each ending in a golden eye
    for (const [n, dy, len, w] of [[0, -22, 140, 9], [4, 40, 132, 9], [1, -6, 172, 11], [3, 24, 178, 11], [2, 10, 210, 13]]) {
      const pts = [], ws = []; for (let i = 0; i <= 12; i++) { const u = i / 12; pts.push(P(-18 - len * u, 5 + dy * u * 1.3 + sin(u * 6.5 - t * 7 + n * 1.3) * 9 * u)); ws.push(max(1.4, w * (1 - u * .75)) * k); }
      S.band(pts, ws, n % 2 ? C.blue : C.cyan, C.deep); S.band(pts.slice(0, 10), ws.slice(0, 10).map((v) => v * .35), n % 2 ? C.cyan : C.light);
      const e = pts[12], f = pts[11], a = atan2(e[1] - f[1], e[0] - f[0]);
      feather(S, f[0], f[1], a, 28 * k, 17 * k, [C.cyan, C.light, 0]); feather(S, e[0], e[1], a, 14 * k, 9 * k, [C.gold, C.goldL, 0]);
    }
    for (let i = -3; i <= 3; i++) feather(S, -14 * k, (4 + i * 2) * k, PI - i * .17, (30 - abs(i) * 4) * k, 9 * k, [i % 2 ? C.blue : C.cyan, C.light, i % 2 ? C.cyan : C.gold]);
    // body, breast and neck
    S.disc(0, 2 * k, 24 * k, 14 * k, C.cyan, C.deep, -.2);
    const neck = [P(10, -1), P(24, -10), P(30, -23), P(37, -30)]; S.band(neck, [22 * k, 13 * k, 9 * k, 9 * k], C.cyan, C.deep);
    S.band([P(8, 6), P(22, -2), P(31, -17), P(37, -27)], [10 * k, 7 * k, 4 * k, 3 * k], C.light); S.band([P(14, 4), P(25, -5), P(32, -18)], [4 * k, 2.6 * k, 1.5 * k], C.white);
    for (let i = 0; i < 6; i++) feather(S, (20 - i * 6) * k, (8 + sin(i) * 2) * k, PI * .8 + i * .03, 14 * k, 6 * k, [C.blue, C.cyan, 0]);
    for (let i = 0; i < 4; i++) feather(S, (29 - i * 4) * k, (-23 + i * 6) * k, PI * .93 - i * .06, 13 * k, 5 * k, [C.cyan, C.light, 0], -.12); // the mane down the neck
    const H = (u, v) => P(39 + (u - 40) * 1.4, -31 + (v + 31) * 1.4);
    // head: crest, golden mask, hooked beak. Drawn a size up, about its own middle
    for (const [dx, dy, a, len] of [[37, -35, PI + .75, 24], [35, -32, PI + .42, 30], [34, -28, PI + .12, 24]]) feather(S, ...H(dx, dy), a, len * k, 8 * k, [C.cyan, C.light, C.gold], .18);
    S.disc(...H(40, -31), 13 * k, 11 * k, C.light, C.deep);
    S.poly([H(46, -36), H(55, -33), H(60, -28), H(57, -24), H(55, -28), H(46, -27)], C.gold, C.goldD); S.hair(H(47, -34), H(56, -31), C.goldL); S.poly([H(46, -27), H(54, -26), H(50, -22), H(45, -24)], C.goldD);
    S.poly([H(33, -33), H(42, -36), H(48, -32), H(43, -30), H(36, -29)], C.gold); S.disc(...H(43, -32.5), 3.2 * k, 2.8 * k, C.ink); S.disc(...H(43.8, -33), 1.2 * k, 1.2 * k, C.white);
    S.hair(H(36, -37), H(45, -37), C.white);
    wing(S, 1 * k, -4 * k, -1, up, 1, 3.2 * k, 0, t + .4);
  }
  // a profile drawn at (x, y), looking along dir (radians), never upside down
  function phoenix(x, y, dir, flap, t, k = 1) {
    const f = cos(dir) >= 0 ? 1 : -1, tilt = max(-1.1, min(1.1, atan2(sin(dir), abs(cos(dir))))), c = cos(tilt), s = sin(tilt);
    const S = sheet((u, v) => [x + (u * c - v * s) * f, y + u * s + v * c]); bird(S, flap, t, k); return S;
  }
  return { C, sheet, feather, wing, joints, flameWing, tongue, FIRE, GLOW, leg, bird, phoenix };
})();
