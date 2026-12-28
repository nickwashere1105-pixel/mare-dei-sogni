// Mare dei Sogni: the bird of fire of Usopp's Firebird Star, painted pixel by pixel: feather over feather, a hawk's head, talons and long tail plumes.
// One pixel of its canvas is one big pixel of the world (2 units). arms.js flies it and wraps it in the fire.
'use strict';
const PLUMES = (() => {
  const { sin, cos, PI, hypot, max, min, round, floor, atan2, abs } = Math, rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const F = ['#4e0a04', '#8c1606', '#c4300a', '#ec5c10', '#ff8c1c', '#ffb82e', '#ffdc58', '#fff09c', '#fffbe4'], EDGE = '#a82c06';
  const made = new Map();
  // a = the way it flies, s = size
  function paint(a, s, flap = 1) {
    const key = [a.toFixed(2), s, flap].join(); if (made.has(key)) return made.get(key);
    const W = round(430 * s) + 8, A = new Array(W * W).fill(null), C = W / 2, flip = cos(a) < -.01 ? -1 : 1, ca = cos(a), sa = sin(a);
    let to = (u, v) => [C + (u * ca - v * flip * sa) * s, C + (u * sa + v * flip * ca) * s];
    const set = (x, y, c) => { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < W && y < W) A[y * W + x] = c; };
    const col = (l, x, y) => { const f = max(0, min(.999, l)) * (F.length - 1), i = floor(f), d = [[0, .5], [.75, .25]][y & 1][x & 1]; return F[min(F.length - 1, i + (f - i > d + .12 ? 1 : 0))]; };
    const disc = (x, y, r, f) => { for (let j = floor(y - r); j <= y + r; j++) for (let i = floor(x - r); i <= x + r; i++) { const nx = (i - x) / (r + .3), ny = (j - y) / (r + .3); if (nx * nx + ny * ny <= 1) set(i, j, f(nx, ny, i, j)); } };
    const bez = (p, t) => { const q = 1 - t; return [0, 1].map((k) => q * q * q * p[0][k] + 3 * q * q * t * p[1][k] + 3 * q * t * t * p[2][k] + t * t * t * p[3][k]); };
    // one feather along a curve: dark rim, a vane shaded from root to tip, barbs, a bright quill
    function quill(p, wid, root, tip, seed, sharp = .8) {
      const P = p.map((q) => to(...q)), L = hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]) + 4, N = max(8, round(L * 1.6)), w = max(.9, wid * s);
      const rad = (t) => max(.45, w * (t < .25 ? .6 + 1.6 * t : 1) * (t > .55 ? max(0, 1 - ((t - .55) / .45) ** (1 / sharp)) : 1));
      for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = bez(P, t); disc(x, y, rad(t) + .9, () => EDGE); }
      for (let i = 0; i <= N; i++) { const t = i / N, [x, y] = bez(P, t), r = rad(t); disc(x, y, r, (nx, ny, px, py) => col(.08 + root + (tip - root) * t - .1 * (nx + ny) + (((i * .62 + abs(nx * 2 + ny * 2)) % 3) < 1 ? -.09 : 0) + (rnd(px * 3 + py * 7 + seed) - .5) * .06, px, py)); }
      for (let i = 0; i <= N * .72; i++) { const [x, y] = bez(P, i / N); set(x, y, col(root + .3, round(x), round(y))); }
    }
    // a straight-ish feather from (x, y) going at angle d for len, curling by c
    const feather = (x, y, d, len, wid, root, tip, seed, c = 0) => quill([[x, y], [x + cos(d) * len * .35, y + sin(d) * len * .35], [x + cos(d + c * .5) * len * .7, y + sin(d + c * .5) * len * .7], [x + cos(d + c) * len, y + sin(d + c) * len]], wid, root, tip, seed);
    const lerp = (P, k) => { const n = min(P.length - 2, floor(k)), f = k - n; return [P[n][0] + (P[n + 1][0] - P[n][0]) * f, P[n][1] + (P[n + 1][1] - P[n][1]) * f]; };
    const rad = (d) => d * PI / 180;
    // a whole wing: long primaries at the hand, secondaries on the forearm, two rows of short coverts over the arm
    function wing(J, k, dim, seed) {
      const was = to; to = (u, v) => was(u, -4 + (v + 4) * flap);
      for (let i = 0; i < 9; i++) { const q = i / 8, [x, y] = lerp(J, 3 - q * 1.15); feather(x, y, rad(-112 - q * 52), (66 - q * 14 - (i === 0 ? 8 : 0)) * k, 4.6 * k, .56 - dim, .2 - dim * .5, seed + i, -.3 + q * .1); }
      for (let i = 0; i < 10; i++) { const q = i / 9, [x, y] = lerp(J, 1.85 - q * 1.7); feather(x, y, rad(-168 - q * 16), (46 - q * 12) * k, 4.8 * k, .66 - dim, .3 - dim * .5, seed + 20 + i, -.22); }
      for (let i = 0; i < 12; i++) { const q = i / 11, [x, y] = lerp(J, 2.75 - q * 2.6); feather(x, y, rad(-138 - q * 40), (27 - q * 7) * k, 4.2 * k, .8 - dim, .48 - dim, seed + 40 + i, -.2); }
      for (let i = 0; i < 12; i++) { const q = i / 11, [x, y] = lerp(J, 2.8 - q * 2.7); feather(x + 1, y, rad(-135 - q * 40), (13 - q * 3) * k, 3.2 * k, .95 - dim, .68 - dim, seed + 60 + i); }
      for (let i = 0; i < 30; i++) { const q = i / 29 * 2.9, [x, y] = to(...lerp(J, q)); disc(x, y, max(.8, (5.4 - q * 1.3) * k * s), (nx, ny, px, py) => col(.82 - dim - .2 * (nx * .4 - ny), px, py)); }
      to = was;
    }
    // the far wing, behind and in shadow
    wing([[14, -8], [30, -32], [42, -62], [34, -88]], .82, .22, 300);
    // tail: a fan of long plumes streaming in S curves, thin wisps peeling off them
    for (const [n, [dy, b1, b2, len, w]] of [[-34, -26, 14, 118, 4], [36, 30, -12, 112, 4], [-14, 16, -30, 156, 5], [18, -18, 30, 146, 5], [2, 12, -12, 182, 6]].entries()) {
      const p = [[-22, 3], [-22 - len * .34, 3 + b1], [-22 - len * .66, 3 + dy + b2], [-22 - len, 3 + dy]];
      quill(p, w, .72, .16, 500 + n, 1.5);
      for (const [t, side, l] of [[.3, -1, 34], [.45, 1, 30], [.62, -1, 26], [.76, 1, 22]]) { const [x, y] = bez(p, t), [x2, y2] = bez(p, t + .03), d = atan2(y2 - y, x2 - x); feather(x, y, d + side * .34, l * (.8 + .4 * rnd(n * 7 + t * 10)), 1.9, .6, .14, 520 + n * 11 + t * 9, -side * .5); }
    }
    // legs tucked under, talons open
    for (const [x, d] of [[-8, 0], [2, 3]]) { quill([[x, 8], [x - 2, 21], [x - 9, 25], [x - 18, 25 + d]], 3, .76, .68, 40); for (const t of [-.6, -.05, .5]) feather(x - 17, 25 + d, rad(160) + t, 13, 1.3, .95, .7, 41, -.7); }
    // body, neck and head in one outline, then the breast covered in pointed feathers
    const spine = [[-30, 4], [0, 21], [52, 18], [62, -20]], thick = (t) => (t < .45 ? 4 + 14 * sin(PI / 2 * t / .45) : 18 - 8 * min(1, (t - .45) / .5));
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i <= 140; i++) { const t = i / 140, [x, y] = to(...bez(spine, t)), r = s * thick(t); disc(x, y, pass ? r : r + .9, pass ? (nx, ny, px, py) => col(.64 + .2 * ny - .1 * nx + (rnd(px * 5 + py * 11) - .5) * .05, px, py) : () => EDGE); }
      const [x, y] = to(40, -1); disc(x, y, 16 * s + (pass ? 0 : .9), pass ? (nx, ny, px, py) => col(.76 - .2 * ny + .08 * nx, px, py) : () => EDGE);
    }
    for (let row = 0; row < 3; row++) for (let i = 0; i < 9 - row; i++) { const t = .14 + i * .085 + row * .03, [x, y] = bez(spine, t), [x2, y2] = bez(spine, t + .02), d = atan2(y2 - y, x2 - x), off = thick(t) * (.62 - row * .48); feather(x - sin(d) * off, y + cos(d) * off, d + PI + .12 - row * .1, 12 - row, 2.6, .9 - row * .07, .56 - row * .04, 620 + row * 20 + i); }
    // the near wing, in front
    wing([[8, -4], [-8, -34], [-4, -68], [-22, -92]], 1, 0, 100);
    { const was = to, H = [34, -16], to2 = (u, v) => was(65 + (u - H[0]) * 1.45, -25 + (v - H[1]) * 1.45); to = to2;
    // the head comes last, in front of both wings
    for (let row = 0; row < 3; row++) for (let i = 0; i < 4; i++) feather(50 - i * 9 - row * 3, -13 + row * 8 + i * 2, rad(172 - row * 6), 17, 2.8, .82 - row * .06 - i * .03, .46 - i * .03, 800 + row * 9 + i, -.2);
    for (let row = 0; row < 4; row++) for (let i = 0; i < 4; i++) { const x = 56 - i * 9 - row * 2, y = -23 + row * 6 + i * 6; feather(x, y, rad(166 - row * 7 - i * 4), 19 - row, 2.5, .86 - row * .05 - i * .02, .42 - i * .03, 700 + row * 9 + i, -.25); }
    // crest: long plumes swept back from the head
    feather(30, -23, rad(-158), 34, 2.6, .88, .2, 600, -.45); feather(32, -25, rad(-138), 26, 2.4, .92, .26, 601, -.4); feather(27, -17, rad(-176), 28, 2.2, .84, .18, 602, -.25);
    // hooked beak and a hard eye under a dark brow
    const poly = (pts, c) => { const P = pts.map((q) => to(...q)), xs = P.map((q) => q[0]), ys = P.map((q) => q[1]); for (let y = floor(min(...ys)); y <= max(...ys); y++) for (let x = floor(min(...xs)); x <= max(...xs); x++) { let hit = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) hit = !hit; if (hit) set(x, y, c); } };
    poly([[40, -25], [55, -23], [64, -17], [65, -5], [59, -11], [52, -13], [41, -12]], '#3a0702'); poly([[42, -23.5], [54, -21.5], [62, -16], [63, -8.5], [58, -13.5], [43, -15.5]], '#ffe14a'); poly([[43, -23], [54, -21], [59, -17.5], [44, -19.5]], '#fff6c0');
    poly([[41, -13], [52, -12], [46, -7], [40, -8]], EDGE); poly([[42, -12], [49, -11.4], [45, -9]], '#e89c18');
    poly([[30, -23], [43, -20], [41, -17.5], [31, -19]], EDGE); poly([[34, -19], [40, -18], [38.5, -14.5], [35, -15]], '#fffbe4'); poly([[20, -19], [34, -20.5], [40, -17], [35, -14.5]], '#8c1606');
    poly([[34, -19.5], [42, -18.5], [40.5, -15], [36, -15.5]], '#2a0400'); poly([[35.5, -18.5], [40.5, -17.8], [39.5, -16], [37, -16.3]], '#fff6b0'); { const [x, y] = to(39, -17.2); disc(x, y, max(.5, 1 * s), () => '#100000'); }
    poly([[29, -25], [44, -20.5], [43, -18.5], [31, -21]], '#3a0702');
    to = was; }
    const c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d');
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const v = A[y * W + x]; if (v) { g.fillStyle = v; g.fillRect(x, y, 1, 1); } }
    const on = (i, j) => i >= 0 && j >= 0 && i < W && j < W && A[j * W + i] !== null, ux = -ca * .9, uy = -sa * .9 - .5, ul = hypot(ux, uy), pts = [];
    for (let j = 0; j < W; j += 3) for (let i = 0; i < W; i += 3) if (on(i, j)) pts.push([i - C, j - C, rnd(i * 7 + j * 13), !on(i + round(ux / ul * 5), j + round(uy / ul * 5)), rnd(i + j * 3)]);
    const out = { c, C, pts, ux: ux / ul, uy: uy / ul }; made.set(key, out); return out;
  }
  // its middle at (x, y) of the world
  const put = (g, x, y, b) => { const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(b.c, round((x - b.C * 2) / 2) * 2, round((y - b.C * 2) / 2) * 2, b.c.width * 2, b.c.height * 2); g.imageSmoothingEnabled = was; };
  return { paint, put };
})();
