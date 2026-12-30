// The two little places of the first quest: the captain's cabin of the ship that came back, and the service compartment under it.
// What can be looked at or changes is drawn by story.js over these; here are the walls, the floors and the furniture.
'use strict';
{
  const { T, TS } = PLACES, { floor, sin, hypot } = Math;
  const mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const rand = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
  const box = (g, x, y, w, h, c, lit, dark, edge = '#1c121c') => { R(g, edge, x - 2, y - 2, w + 4, h + 4); R(g, c, x, y, w, h); R(g, lit, x, y, w, 2); R(g, lit, x, y, 2, h); R(g, dark, x, y + h - 2, w, 2); R(g, dark, x + w - 2, y, 2, h); };
  // boards running left to right, each of its own shade, with their joints and nails
  function boards(g, x0, y0, w, h, cols, joint) {
    for (let j = 0; j * 12 < h; j++) { const y = y0 + j * 12, th = Math.min(12, h - j * 12); R(g, cols[floor(rand(j, 3) * cols.length)], x0, y, w, th); R(g, joint, x0, y + th - 2, w, 2);
      for (let x = x0 + floor(rand(j, 7) * 40) * 2; x < x0 + w; x += 96) { R(g, joint, x, y, 2, th); R(g, '#3a2420', x - 6, y + 4, 2, 2); R(g, '#3a2420', x + 6, y + 4, 2, 2); }
      for (let i = 0; i < w / 22; i++) R(g, 'rgba(40,20,16,.18)', x0 + floor(rand(i, j) * (w - 12) / 2) * 2, y + 2 + floor(rand(j, i) * 4) * 2, 6 + floor(rand(i, i + j) * 4) * 2, 2); }
  }
  // the shade a wall throws on the floor under it
  const skirt = (g, x, y, w) => { R(g, 'rgba(14,8,20,.45)', x, y, w, 4); R(g, 'rgba(14,8,20,.22)', x, y + 4, w, 6); };
  const plan = (w, h, solid, gap) => { const tiles = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const wall = y < 4 || x === 0 || x === w - 1 || (y === h - 1 && !(gap && x >= gap[0] && x <= gap[1])); tiles[y * w + x] = wall ? T.WALL : solid.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) ? T.HULL : T.FLOOR; } return tiles; };
  const room = (w, h, tiles, spawn, obstacles, paint) => ({ w, h, tiles, high: null, spawn: mid(...spawn), props: [], obstacles, folk: [], foes: [], breaks: [], sealed: 0, room: true,
    *steps() { const c = document.createElement('canvas'); c.width = w * TS; c.height = h * TS; paint(c.getContext('2d')); this.ready = { c }; },
    paint(g) { const q = this.ready; this.ready = null; if (!q) paint(g); else if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); } });

  // ---------- the captain's cabin ----------
  // painted like every inside on Sabaody (rooms.js): long warm planks, soft six-tone walls, arched windows onto the groves, light falling in, a root of the great tree in the corner
  function* cabinSteps(g) {
    const { Sheet, P, clump, noise } = SABAODYART, { floor, round, sin, abs, hypot, min, max, PI, cos, sqrt } = Math, W = 40 * TS, H = 23 * TS, WALL = 112, S = new Sheet(W, H), mix = SABAODYART.mix;
    const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); }, F = P.wood;
    for (let y = WALL; y < H; y++) { if (!(y & 15)) yield; for (let x = 0; x < W; x++) { const r = floor(y / 8), c = floor((x + r * 37) / 62), e = y % 8 === 0 || (x + r * 37) % 62 === 0; S.px(x, y, e ? F[1] : mix(F[2], F[4], .26 + rnd(r * 13 + c * 7) * .36 + (y % 8 === 1 ? .14 : 0) + (noise(x * 3, y * 14) - .5) * .25)); } }
    yield;
    for (let y = 0; y < WALL; y++) for (let x = 0; x < W; x++) { if (y < 10) S.tone(x, y, P.wood, .3 + (y === 9 ? .35 : 0)); else if (y > WALL - 30) S.tone(x, y, P.wood, .66 - (y - WALL + 30) * .009 - (x % 22 < 2 ? .22 : 0) + (x % 22 === 2 || y === WALL - 29 ? .2 : 0)); else S.tone(x, y, P.cream, .66 - (y < 24 ? (24 - y) * .022 : 0) + ((x + y) % 32 < 2 || (x - y + 512) % 32 < 2 ? .07 : 0)); }
    yield; for (let x = 0; x < W; x++) for (let k = 0; k < 8; k++) if ((x + k) % 2 || k < 4) S.px(x, WALL + k, F[1], .42 - k * .045);
    // the stern windows: the groves outside, pale trunks, green shore, the sea and bubbles
    const view = (x0, w, y0, h, seed) => {
      for (let j = -3; j < h + 3; j++) for (let i = -3; i < w + 3; i++) {
        const arch = j < w / 2 ? hypot(i - w / 2 + .5, j - w / 2) : abs(i - w / 2 + .5); if (arch > w / 2 + 3) continue; const x = x0 + i, y = y0 + j;
        if (arch > w / 2 || j < 0 || j >= h) { S.tone(x, y, P.white, arch > w / 2 + 2 || j >= h + 2 ? .3 : .82); continue; }
        const sea = h * .72, land = h * .62 + sin((x + seed) / 9) * 3; let R = P.sky, v = .95 - j / h * .45;
        if (j > sea) { R = P.teal; v = .62 + (noise(x * 6, y * 24) > .62 ? .3 : 0) - (j - sea) / h * .5; } else if (j > land) { R = P.moss; v = .8 - (j - land) / 12 + (noise(x * 14, y * 14) - .5) * .5; }
        const t = (x - x0 - w * (.28 + .4 * rnd(seed))) / (w * (.14 + .05 * rnd(seed + 1))); if (abs(t) < 1 && j < land + 4) { R = P.trunk; v = .72 - t * .3 + (floor((t + 1) * 3) % 2 ? .12 : -.1) + (noise(x * 9, y * 3) - .5) * .25; }
        S.tone(x, y, R, v);
      }
      for (let k = 0; k < 3; k++) { const bx = x0 + 5 + rnd(seed + k * 3) * (w - 10), by = y0 + 12 + rnd(seed + k * 5) * (h * .6), r = 2.5 + rnd(seed + k * 7) * 4; for (let a = 0; a < 40; a++) S.px(round(bx + cos(a / 40 * 2 * PI) * r), round(by + sin(a / 40 * 2 * PI) * r), [225, 255, 246], .85); S.rect(round(bx - r * .4), round(by - r * .4), 2, 2, [255, 255, 255]); }
      for (let j = 0; j < h; j++) S.px(x0 + floor(w / 2), y0 + j, P.white[3]); for (let i = 0; i < w; i++) S.px(x0 + i, y0 + floor(h * .45), P.white[3]);
      for (let i = -5; i < w + 5; i++) for (let j = 0; j < 5; j++) S.tone(x0 + i, y0 + h + 3 + j, P.wood, .85 - j * .14);
    };
    for (let i = 0; i < 5; i++) { view(202 + i * 50, 36, 18 + abs(i - 2) * 3, 60, i * 7 + 3); yield; }
    for (const [x, d] of [[180, 1], [462, -1]]) for (let y = 14; y < 92; y++) { const w = 9 + sin(y / 6) * 2 + (y > 62 ? -4 : 0); for (let i = -w; i <= w; i++) S.tone(round(x + i), y, P.red, .55 + sin(i * .9) * .22 - (y > 84 ? .15 : 0)); if (y > 60 && y < 66) for (let i = -8; i <= 8; i++) S.tone(x + i, y, P.gold, .8 - (y - 61) * .1); }
    // the walls round, and the way out
    for (let y = 0; y < H; y++) for (const x0 of [0, W - TS]) for (let i = 0; i < TS; i++) S.tone(x0 + i, y, P.wood, .3 + (x0 ? (i < 2 ? .4 : 0) : i > TS - 3 ? .4 : 0));
    for (let x = 0; x < W; x++) for (let y = H - TS; y < H; y++) { const gap = x >= 19 * TS && x < 21 * TS; if (gap) S.px(x, y, mix(P.cream[4], P.mint[5], (y - H + TS) / TS), 1); else S.tone(x, y, P.wood, .34 + (y < H - TS + 2 ? .4 : 0)); }
    yield;
    // the great rug
    { const R = P.red.map((c) => mix(c, P.wood[2], .3)); for (let y = 11 * TS; y < 19 * TS; y++) for (let x = 11 * TS; x < 29 * TS; x++) { const a = min(x - 11 * TS, 29 * TS - 1 - x), b = min(y - 11 * TS, 19 * TS - 1 - y), d = min(a, b), c = hypot((x - 20 * TS) / 1.6, y - 15 * TS); S.px(x, y, d < 2 ? R[1] : d < 6 ? P.cream[4] : d < 9 ? R[2] : abs(c - 30) < 2 || abs(c - 40) < 1 ? P.gold[4] : c < 30 && (abs(x - 20 * TS) < 30 - abs(y - 15 * TS) * 4 || abs(y - 15 * TS) < 30 - abs(x - 20 * TS) * 4) ? P.gold[3 + ((x + y) & 2 ? 1 : 0)] : ((x + y) % 20 < 2 || (x - y + 640) % 20 < 2) ? mix(R[3], P.cream[3], .25) : R[3]); } }
    yield;
    // a root of the great tree has grown in through the planking, with moss on its back
    for (let y = 10; y < H - TS; y++) { const k = y / H, x = W - 22 + sin(y / 23) * 6 - k * 8, r = 12 * (1 - k * .75); for (let t = -r; t <= r; t++) if (x + t < W) S.tone(round(x + t), y, sin(y / 9 + t * .5) + sin(y / 31 + 2) > .7 && t < r * .4 ? P.moss : P.root, .84 - (t + r) / (2 * r) * .56 + (abs(t - r * .2) < 1 ? -.14 : 0)); }
    S.line(); g.drawImage(S.canvas(), 0, 0); yield;
  }
  // the furniture: each thing painted on its own, with the line round it that everything on Sabaody has
  function cabinThings(g) {
    const { Sheet, P, drum, box, clump, thing } = SABAODYART, { floor, round, sin, cos, abs, hypot, PI, sqrt } = Math, rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
    const put = (x, y, w, h, paint) => { const S = new Sheet(w + 4, h + 4); paint(S); S.line(); g.fillStyle = 'rgba(40,20,40,.28)'; g.fillRect(x + 6, y + h - 4, w - 2, 8); g.drawImage(S.canvas(), x - 2, y - 2); };
    const slab = (S, x, y, w, h, R, v = .7, grain = true) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.tone(x + i, y + j, R, v - j / h * .2 - i / w * .1 + (j === 0 || i === 0 ? .22 : 0) - (grain && j % 7 === 6 ? .14 : 0)); };
    const stand = (kind, x, y) => { const o = thing(kind, x, y); if (o) g.drawImage(o.c, x - o.ox, y - o.oy); };
    // the captain's desk with its chair
    put(15 * TS + 66, 8 * TS - 46, 36, 42, (S) => { slab(S, 2, 8, 36, 34, P.red, .66, false); slab(S, 0, 2, 40, 7, P.gold, .8, false); slab(S, 0, 8, 5, 34, P.wood, .6); slab(S, 35, 8, 5, 34, P.wood, .5); });
    put(15 * TS, 8 * TS - 8, 160, 48, (S) => { slab(S, 2, 2, 160, 22, P.wood, .92); slab(S, 8, 24, 148, 24, P.wood, .56, false); for (let i = 0; i < 4; i++) { slab(S, 16 + i * 36, 29, 28, 13, P.wood, .72, false); S.rect(28 + i * 36, 34, 5, 3, P.gold[4]); }
      slab(S, 54, 5, 48, 16, P.cream, .95, false); for (const [a, b, w] of [[60, 9, 10], [72, 12, 16], [90, 8, 6], [64, 15, 8]]) S.rect(a, b, w, 1, P.wood[3]); S.rect(84, 15, 3, 3, P.red[2]); slab(S, 132, 5, 9, 9, P.dark, .5, false); S.rect(138, 0, 2, 8, P.white[5]); slab(S, 112, 9, 16, 11, P.cream, .7, false); });
    put(15 * TS + 12, 8 * TS - 30, 18, 28, (S) => { S.lathe(11, 16, 28, drum(2), P.gold, { bend: 2 }); S.lathe(11, 26, 30, drum(7), P.gold, { bend: 3 }); S.lathe(11, 2, 17, (t) => 4 + t * 5, P.cream, { bend: 3 }); });
    // bookshelves
    put(2 * TS, 3 * TS, 6 * TS, 6 * TS + 2, (S) => { slab(S, 2, 2, 96, 98, P.wood, .55, false); for (let s = 0; s < 3; s++) { const y = 8 + s * 31; slab(S, 7, y, 86, 24, P.dark, .35, false); let x = 9, i = s * 7; while (x < 84) { const w = 4 + floor(rnd(i + s) * 3) * 2, h = 15 + floor(rnd(s + i * 3) * 4) * 2; if (rnd(i + 9) > .12) { const C = [P.red, P.teal, P.gold, P.green, P.plum, P.cream, P.blue][floor(rnd(i * 5) * 7)]; slab(S, x, y + 24 - h, w, h, C, .72, false); S.rect(x, y + 28 - h, w, 2, P.gold[4]); } x += w + 1; i++; } slab(S, 5, y + 24, 90, 5, P.wood, .9, false); } });
    // a globe on its stand
    put(10 * TS - 4, 5 * TS, 40, 64, (S) => { S.lathe(22, 38, 58, drum(2.4), P.wood, { bend: 2 }); S.lathe(22, 56, 62, drum(14), P.wood, { bend: 4 }); S.lathe(22, 4, 40, (t) => 18 * sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)), P.blue, { bend: 6, paint: (u, t, x, y) => (SABAODYART.noise(x * 9, y * 9) > .58 ? P.moss : null) }); for (let x = 3; x < 42; x++) S.px(x, 22 + round(sin(x / 13) * 2), P.gold[4]); });
    // the shelves where the snail lives
    put(29 * TS, 4 * TS, 8 * TS, 5 * TS + 8, (S) => { for (const x of [2, 122]) slab(S, x, 2, 8, 86, P.wood, .5, false); for (const y of [20, 52, 78]) slab(S, 0, y, 132, 7, P.wood, .9, false);
      for (const [x, C] of [[14, P.teal], [30, P.tile], [106, P.plum]]) S.lathe(x + 6, 4, 19, (t) => (t < .25 ? 2.5 : 6), C, { bend: 3 }); S.lathe(20, 36, 51, (t) => (t < .25 ? 2.5 : 6), P.cream, { bend: 3 }); for (let k = 0; k < 3; k++) for (let a = 0; a < 60; a++) { const q = a / 60 * 2 * PI; S.rect(round(104 + cos(q) * (14 - k * 4)), round(46 - k * 2 + sin(q) * (6 - k * 1.6)), 3, 2, P.cream[a % 3 ? 4 : 2]); } slab(S, 28, 62, 28, 16, P.wood, .7); });
    // the bunk and the sea chest
    put(33 * TS, 11 * TS - 8, 6 * TS, 104, (S) => { slab(S, 2, 2, 96, 104, P.wood, .6, false); slab(S, 10, 10, 80, 88, P.white, .92, false); slab(S, 18, 14, 64, 20, P.white, 1, false); slab(S, 10, 40, 80, 58, P.teal, .66, false); for (let j = 50; j < 92; j += 14) S.rect(12, j, 76, 3, P.gold[4]); for (let y = 6; y < 100; y++) for (let i = 0; i < 9; i++) S.tone(i, y, P.red, .5 + sin(i * 1.1 + y / 9) * .25); });
    put(33 * TS + 12, 18 * TS, 68, 30, (S) => { slab(S, 2, 8, 68, 24, P.wood, .66); slab(S, 2, 2, 68, 9, P.wood, .92, false); for (const a of [8, 58]) slab(S, a, 2, 6, 30, P.stone, .8, false); slab(S, 31, 9, 10, 11, P.gold, .85, false); });
    // the chart table
    put(2 * TS + 6, 13 * TS, 7 * TS - 6, 40, (S) => { for (const a of [8, 88]) slab(S, a, 22, 9, 20, P.wood, .45, false); slab(S, 2, 2, 106, 24, P.wood, .86); slab(S, 12, 6, 62, 17, P.cream, .95, false); for (let i = 0; i < 9; i++) S.rect(16 + floor(rnd(i + 2) * 26) * 2, 8 + floor(rnd(i * 3) * 6) * 2, 6, 1, P.wood[3]); slab(S, 82, 10, 14, 9, P.gold, .8, false); });
    for (const [k, x, y] of [['barrel', TS + 20, 18 * TS], ['barrel', TS + 46, 19 * TS + 6], ['stack', 2 * TS + 4, 21 * TS], ['crate', 26 * TS + 8, 21 * TS], ['crate', 28 * TS + 14, 21 * TS + 4]]) stand(k, x, y);
    // pots of green, a coil of rope, and two lamps hung from the beam
    for (const [x, y, s] of [[12 * TS, 7 * TS, 3], [28 * TS, 7 * TS, 9], [8 * TS, 20 * TS, 5], [31 * TS, 20 * TS, 11]]) put(x - 14, y - 22, 28, 40, (S) => { S.lathe(16, 26, 40, (t) => 10 - t * 3, P.tile, { bend: 3 }); clump(S, 16, 18, 12, 10, P.leaf, s, 16); });
    for (const x of [12 * TS - 4, 28 * TS - 4]) { g.fillStyle = '#3a2a30'; g.fillRect(x, 10, 2, 30); put(x - 8, 38, 16, 24, (S) => { S.lathe(10, 6, 20, (t) => 5 + sin(t * PI) * 3, P.gold, { bend: 3 }); S.rect(4, 2, 12, 4, P.wood[3]); S.rect(5, 20, 10, 4, P.wood[3]); }); }
    // the wheel on the wall, and a picture of a ship
    put(2 * TS + 96, 22, 56, 56, (S) => { for (let a = 0; a < 90; a++) { const q = a / 90 * 2 * PI; for (let k = 0; k < 5; k++) S.tone(round(30 + cos(q) * (19 + k)), round(30 + sin(q) * (19 + k)), P.wood, .9 - k * .14); } for (let n = 0; n < 8; n++) { const q = n / 8 * 2 * PI; for (let d = 3; d < 29; d++) S.rect(round(29 + cos(q) * d), round(29 + sin(q) * d), 3, 3, P.wood[d > 23 ? 4 : 3]); } S.lathe(30, 24, 36, (t) => 6 * sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2)), P.gold, { bend: 3 }); });
    put(W0(), 30, 60, 42, (S) => { slab(S, 2, 2, 60, 42, P.gold, .8, false); slab(S, 6, 6, 52, 34, P.sky, .9, false); slab(S, 6, 26, 52, 14, P.teal, .6, false); slab(S, 24, 10, 14, 16, P.white, .9, false); slab(S, 18, 27, 28, 6, P.wood, .7, false); });
    function W0() { return 40 * TS - 2 * TS - 92; }
  }
  // light through the stern windows, as in the other rooms of Sabaody
  const cabinArt = () => ({ inside: true, sprites: [], arches: [], heaps: [], springs: [], under() {}, over() {}, list: () => [],
    light(g, cx, cy, VW, VH, now) { const sin = Math.sin; g.save(); g.fillStyle = 'rgba(255,214,150,.09)'; g.fillRect(-cx, -cy, 640, 368); for (let i = 0; i < 5; i++) { const x = 220 + i * 50; g.fillStyle = `rgba(214,255,238,${(.085 + .02 * sin(now / 1700 + i * 2)).toFixed(3)})`; g.beginPath(); g.moveTo(x - 14 - cx, 22 - cy); g.lineTo(x + 14 - cx, 22 - cy); g.lineTo(x + (i - 2) * 34 + 40 - cx, 260 - cy); g.lineTo(x + (i - 2) * 34 - 36 - cx, 260 - cy); g.closePath(); g.fill(); }
      for (const x of [12 * TS - 3, 28 * TS - 3]) { const G = g.createRadialGradient(x - cx, 52 - cy, 2, x - cx, 52 - cy, 56); G.addColorStop(0, 'rgba(255,205,110,.34)'); G.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = G; g.fillRect(x - 58 - cx, -6 - cy, 116, 116); } g.restore(); } });
  PLACES.add({ id: 'q1-cabin', name: 'The captain’s cabin', make: () => ({ ...room(40, 23, plan(40, 23, [[2, 7, 7, 8], [10, 7, 11, 8], [15, 7, 24, 9], [29, 7, 36, 8], [33, 11, 38, 16], [33, 18, 37, 19], [2, 13, 8, 15], [1, 17, 3, 20], [26, 20, 29, 21]], [19, 20]), [20, 19], [], () => {}),
    *steps() { const c = document.createElement('canvas'); c.width = 40 * TS; c.height = 23 * TS; const g = c.getContext('2d'); yield* cabinSteps(g); cabinThings(g); this.ready = { c }; },
    paint(g) { let q = this.ready; if (!q) { for (const _ of this.steps()); q = this.ready; } this.ready = null; if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = cabinArt(); } }) });

  // ---------- the hidden hold inside the ship: the place of the fight ----------
  // Indoors, painted like the cabin and every inside on Sabaody: warm planking, the ship's ribs, round windows that look out under the sea, roots of the great mangroves grown through the hull
  const POSTS = [[19, 15], [37, 15], [19, 26], [37, 26]], PORTS = [10, 21, 33, 43];
  function* holdSteps(g) {
    const { Sheet, P, noise, mix } = SABAODYART, { floor, round, sin, cos, abs, hypot, min, max, PI } = Math, W = 56 * TS, H = 34 * TS, WALL = 80, S = new Sheet(W, H), F = P.wood;
    const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
    for (let y = WALL; y < H; y++) { if (!(y & 15)) yield; for (let x = 0; x < W; x++) { const r = floor(y / 8), c = floor((x + r * 37) / 62), e = y % 8 === 0 || (x + r * 37) % 62 === 0; S.px(x, y, e ? F[1] : mix(F[2], F[4], .24 + rnd(r * 13 + c * 7) * .34 + (y % 8 === 1 ? .14 : 0) + (noise(x * 3, y * 14) - .5) * .25)); } }
    yield;
    for (let y = 0; y < WALL; y++) for (let x = 0; x < W; x++) { if (y < 10) S.tone(x, y, F, .3 + (y === 9 ? .35 : 0)); else if (y > WALL - 14) S.tone(x, y, F, .66 - (y - WALL + 14) * .02 + (y === WALL - 13 ? .24 : 0)); else S.tone(x, y, F, .52 - (y < 24 ? (24 - y) * .016 : 0) + (x % 16 < 2 ? -.2 : x % 16 === 2 ? .14 : 0) + (rnd(floor(x / 16)) - .5) * .16); }
    yield; for (let x = 0; x < W; x++) for (let k = 0; k < 8; k++) if ((x + k) % 2 || k < 4) S.px(x, WALL + k, F[1], .42 - k * .045);
    // round windows in the hull: under the sea of Sabaody, with the roots going down and bubbles going up
    for (const [n, tx] of PORTS.entries()) { const cx = tx * TS, cy = 42; for (let y = -30; y <= 30; y++) for (let x = -30; x <= 30; x++) { const d = hypot(x, y); if (d > 29) continue; if (d > 22) { S.tone(cx + x, cy + y, P.gold, .7 - y / 70 - (d > 26.5 || d < 23.5 ? .25 : 0)); continue; }
          let R = P.teal, v = .74 - (y + 22) / 80; const root = x - (-8 + sin((y + n * 9) / 9) * 4 + n * 4); if (abs(root) < 5 - y / 14) { R = y < -6 && noise(x * 9, y * 9) > .55 ? P.moss : P.trunk; v = .7 - root / 14; } else if (noise((x + n * 40) * 5, y * 3) > .7) v += .2; S.tone(cx + x, cy + y, R, v); }
      for (let k = 0; k < 4; k++) { const bx = cx - 14 + rnd(n * 7 + k * 3) * 28, by = cy - 14 + rnd(n * 5 + k * 5) * 28, r = 1.5 + rnd(n + k * 7) * 3; for (let a = 0; a < 30; a++) S.px(round(bx + cos(a / 30 * 2 * PI) * r), round(by + sin(a / 30 * 2 * PI) * r), [225, 255, 246], .9); S.rect(round(bx - 1), round(by - 1), 2, 2, [255, 255, 255]); }
      for (let a = 0; a < 8; a++) S.rect(round(cx + cos(a * PI / 4) * 25.5) - 1, round(cy + sin(a * PI / 4) * 25.5) - 1, 3, 3, P.gold[5]); }
    yield;
    // the ribs of the hull against the back wall, a beam along the top, iron bands
    for (const tx of [15, 27, 38, 49]) for (let y = 0; y < WALL + 6; y++) { const w = 7 + max(0, y - WALL + 16) * .5; for (let i = -w; i <= w; i++) S.tone(round(tx * TS + i), y, F, .92 - (i + w) / (2 * w) * .5); if (y % 26 === 14) for (let j = 0; j < 4; j++) for (let i = -w; i <= w; i++) S.tone(round(tx * TS + i), y + j, P.stone, .8 - j * .14); }
    for (let x = 0; x < W; x++) for (let j = 0; j < 8; j++) S.tone(x, j, F, .9 - j * .09);
    // the sides of the hull, rib after rib, and the near wall
    for (let y = 0; y < H; y++) for (const x0 of [0, W - TS]) for (let i = 0; i < TS; i++) S.tone(x0 + i, y, F, .3 + (x0 ? (i < 2 ? .4 : 0) : i > TS - 3 ? .4 : 0));
    for (let y = 108; y < H - 30; y += 56) for (const x0 of [0, W - TS - 6]) for (let j = 0; j < 12; j++) for (let i = 0; i < TS + 6; i++) S.tone(x0 + i, y + j, F, .9 - j * .06 - (i % 9 === 4 && j % 6 === 3 ? .4 : 0));
    for (let x = 0; x < W; x++) for (let y = H - TS; y < H; y++) S.tone(x, y, F, .34 + (y < H - TS + 3 ? .42 : 0));
    yield;
    // where the fight is: a round floor of planks laid crosswise, bound with iron
    { const cx = 28 * TS + 8, cy = 20 * TS + 8, rx = 168, ry = 126; for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const d = hypot(x / rx, y / ry); if (d > 1) continue; const X = cx + x, Y = cy + y;
          if (d > .955) S.tone(X, Y, P.stone, .72 - y / 420 - (d > .985 ? .3 : 0)); else { const c = floor((X + 800) / 9), e = (X + 800) % 9 === 0 || (Y + c * 31) % 70 === 0; S.tone(X, Y, P.cream, (e ? .16 : .44 + rnd(c * 3 + floor((Y + c * 31) / 70)) * .2 + (noise(X * 14, Y * 3) - .5) * .2) - (d > .9 ? .16 : 0)); } }
      for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI; S.rect(round(cx + cos(a) * rx * .976) - 1, round(cy + sin(a) * ry * .976) - 1, 3, 2, P.white[4]); } }
    yield;
    // mangrove roots have pushed in through the planking, mossy on their backs
    const root = (x0, y0, x1, y1, r0, bend, seed) => { const n = round(hypot(x1 - x0, y1 - y0)); for (let k = 0; k <= n; k++) { const t = k / n, x = x0 + (x1 - x0) * t + sin(t * PI) * bend + sin(t * 9 + seed) * 4, y = y0 + (y1 - y0) * t, r = r0 * (1 - t * .75);
          for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { if (i * i + j * j > r * r) continue; const v = .86 - (i + j + 2 * r) / (4 * r) * .62; S.tone(round(x + i), round(y + j), j < -r * .3 && noise((x + i) * 5, (y + j) * 5) > .45 ? P.moss : P.root, v); } } };
    root(8, 0, 30, 330, 13, 14, 1); root(20, 4, 190, 50, 9, 0, 3); root(W - 6, 20, W - 26, 420, 14, -16, 2); root(W - 14, 6, W - 200, 54, 8, 0, 5); root(W - 4, H - 180, W - 120, H - 22, 9, -20, 4); root(4, H - 150, 110, H - 20, 9, 18, 6);
    yield; S.line(); g.drawImage(S.canvas(), 0, 0);
  }
  // light in the hold: cool from the round windows, warm from the lamps
  const holdArt = () => ({ inside: true, sprites: [], arches: [], heaps: [], springs: [], under() {}, over() {}, list: () => [],
    light(g, cx, cy, VW, VH, now) { const sin = Math.sin; g.save(); g.fillStyle = 'rgba(255,214,150,.08)'; g.fillRect(-cx, -cy, 56 * TS, 34 * TS);
      for (const [i, tx] of PORTS.entries()) { const x = tx * TS; g.fillStyle = `rgba(196,255,236,${(.075 + .022 * sin(now / 1500 + i * 2)).toFixed(3)})`; g.beginPath(); g.moveTo(x - 20 - cx, 42 - cy); g.lineTo(x + 20 - cx, 42 - cy); g.lineTo(x + 76 - cx, 300 - cy); g.lineTo(x - 30 - cx, 300 - cy); g.closePath(); g.fill(); }
      for (const tx of [6, 15.5, 27.5, 38.5, 50]) { const x = tx * TS; if (x - cx < -90 || x - cx > VW + 90 || cy > 160) continue; const G = g.createRadialGradient(x - cx, 40 - cy, 2, x - cx, 40 - cy, 80); G.addColorStop(0, 'rgba(255,200,100,.3)'); G.addColorStop(1, 'rgba(255,200,100,0)'); g.fillStyle = G; g.fillRect(x - 80 - cx, -40 - cy, 160, 160); } g.restore(); } });
  // what was built in the hold for the salvage job, painted over the floor
  function holdThings(g) {
    const { Sheet, P, drum, thing, noise } = SABAODYART, { floor, round, sin, cos, abs, hypot, sqrt, PI, min, max } = Math, rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };
    const put = (x, y, w, h, paint, shade = true) => { const S = new Sheet(w + 4, h + 4); paint(S); S.line(); if (shade) { g.fillStyle = 'rgba(22,24,52,.3)'; g.fillRect(x + 8, y + h - 6, w - 2, 10); } g.drawImage(S.canvas(), x - 2, y - 2); };
    const slab = (S, x, y, w, h, R, v = .7) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.tone(x + i, y + j, R, v - j / h * .22 - i / w * .1 + (j < 2 || i < 2 ? .2 : 0)); };
    // the old mark in the middle of the stone: a round iron hatch with thirteen on it
    { const cx = 28 * TS + 8, cy = 20 * TS + 8; put(cx - 58, cy - 42, 116, 84, (S) => { for (let y = -40; y <= 40; y++) for (let x = -56; x <= 56; x++) { const d = hypot(x / 56, y / 40); if (d > 1) continue; S.tone(60 + x, 44 + y, d > .82 ? P.stone : P.teal, d > .82 ? .75 - y / 90 - (d > .94 ? .25 : 0) : .34 - y / 200 + (noise(x * 7, y * 7) - .5) * .25 + (d > .76 ? -.2 : 0)); }
        for (let i = 0; i < 20; i++) { const a = i / 20 * 2 * PI; S.rect(round(60 + cos(a) * 51), round(44 + sin(a) * 36), 3, 2, P.stone[5]); }
        const ONE = ['..##..', '.###..', '..##..', '..##..', '..##..', '..##..', '######'], THREE = ['#####.', '....##', '....##', '.####.', '....##', '....##', '#####.']; [ONE, THREE].forEach((R, n) => R.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === '#') for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) S.tone(32 + n * 32 + i * 4 + a, 26 + j * 5 + b, P.gold, .9 - j * .07 - b * .04); }))); }, false); }
    // resin channels from the mechanism to the hatch
    for (const L of [[[39, 9], [39, 12], [33, 12], [33, 18]], [[39, 12], [50, 12], [50, 10]]]) for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], x = min(a, c) * TS + 6, y = min(b, d) * TS + 6, w = abs(c - a) * TS + 4, h = abs(d - b) * TS + 4; const S = new Sheet(w + 4, h + 4); slab(S, 2, 2, w, h, P.mint, .72); S.line(); g.drawImage(S.canvas(), x - 2, y - 2); }
    // boot prints: several people, heading for the mechanism
    for (let i = 0; i < 20; i++) { const x = 8 * TS + i * 22 + (i % 3) * 6, y = 18 * TS - floor(i * 6.2) + (i & 1 ? 14 : 0); g.fillStyle = 'rgba(52,30,42,.55)'; for (const [dx, dy, w, h] of [[0, 0, 8, 6], [2, -2, 6, 2], [-6, 2, 4, 4]]) g.fillRect(x + dx, floor((y + dy) / 2) * 2, w, h); }
    // the hatch in the hull and the ladder down from it
    put(3 * TS - 2, 2 * TS + 4, 44, 5 * TS + 8, (S) => { for (const x of [6, 36]) slab(S, x, 2, 6, 92, P.wood, .72); for (let y = 8; y < 90; y += 12) slab(S, 12, y, 24, 5, P.wood, .92); });
    // the empty cargo frames
    for (let k = 0; k < 3; k++) put(floor((14 + k * 2.6) * TS), 6 * TS, 34, 46, (S) => { for (const x of [2, 30]) slab(S, x, 2, 5, 44, P.wood, .6); for (const y of [14, 40]) slab(S, 2, y, 33, 5, P.wood, .9); for (const [x, y] of [[3, 16], [31, 16], [3, 42], [31, 42]]) S.rect(x, y, 2, 2, P.white[5]); });
    // the cable over its wheel, and the pressure door into the roots
    for (let x = 0; x < 60; x++) { g.fillStyle = '#4a3038'; g.fillRect(46 * TS - 10 + x, 92 - round(x * .72) + 2, 2, 2); g.fillStyle = '#d9bd86'; g.fillRect(46 * TS - 10 + x, 92 - round(x * .72), 2, 2); }
    put(46 * TS - 18, 78, 24, 36, (S) => { slab(S, 8, 18, 10, 18, P.wood, .6); S.lathe(13, 2, 22, (t) => 11 * sqrt(max(0, 1 - (t * 2 - 1) ** 2)), P.stone, { bend: 4 }); S.rect(11, 10, 4, 4, P.dark[1]); });
    put(W0(), 6 * TS - 6, 46, 70, (S) => { for (let y = 2; y < 70; y++) for (let x = 2; x < 46; x++) if (y > 20 || hypot(x - 24, y - 22) < 22) S.tone(x, y, P.root, .7 - x / 100 + (noise(x * 9, y * 4) - .5) * .4); for (let y = 12; y < 70; y++) for (let x = 10; x < 38; x++) if (y > 26 || hypot(x - 24, y - 27) < 14) S.tone(x, y, P.stone, .55 - (x % 9 === 0 ? .2 : 0) - y / 500); for (const y of [30, 48, 62]) for (const x of [13, 33]) S.rect(x, y, 2, 2, P.white[5]); slab(S, 18, 40, 12, 12, P.gold, .8); S.rect(23, 45, 3, 3, P.dark[1]); });
    function W0() { return 52 * TS - 14; }
    // the metal plate the mechanism stands on
    put(37 * TS, 8 * TS + 4, 4 * TS, 16, (S) => { slab(S, 2, 2, 64, 16, P.stone, .8); for (let x = 8; x < 60; x += 10) { S.rect(x, 7, 4, 2, P.white[4]); S.rect(x + 4, 12, 4, 2, P.stone[1]); } }, false);
    // salvage cargo, well clear of the ring
    for (const [k, x, y] of [['crate', 8 * TS - 16, 27 * TS - 24], ['crate', 8 * TS + 8, 27 * TS - 20], ['barrel', 9 * TS + 20, 28 * TS - 28], ['crate', 6 * TS - 4, 25 * TS - 24], ['barrel', 47 * TS - 10, 26 * TS - 28], ['barrel', 48 * TS, 27 * TS - 24], ['crate', 45 * TS - 12, 29 * TS - 24], ['crate', 24 * TS - 12, 7 * TS - 20], ['barrel', 26 * TS - 8, 7 * TS - 24], ['crate', 31 * TS - 12, 7 * TS - 20]]) {
      if (k === 'barrel') put(x, y, 24, 32, (S) => { S.lathe(14, 6, 30, (t) => 9 + sin(t * PI) * 2.6, P.wood, { bend: 3, paint: (u, t) => (abs(t - .18) < .07 || abs(t - .82) < .07 ? P.stone : null) }); S.lathe(14, 3, 8, () => 8.4, P.wood, { bend: 3 }); });
      else put(x, y, 28, 28, (S) => { slab(S, 2, 2, 28, 10, P.wood, 1); slab(S, 2, 12, 28, 18, P.wood, .7); slab(S, 6, 16, 20, 10, P.wood, .5); for (let i = 0; i < 10; i++) S.rect(10 + i * 1.6, 24 - i * .8, 3, 2, P.wood[4]); });
    }
  }
  const at = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  // lamps on the ribs
  function lamps(g) { const { Sheet, P, drum } = SABAODYART, { sin } = Math; for (const tx of [6, 15.5, 27.5, 38.5, 50]) { const S = new Sheet(22, 34); S.rect(10, 0, 2, 6, P.wood[1]); S.lathe(11, 9, 26, (t) => 5 + sin(t * 3.14) * 3, P.gold, { bend: 3 }); S.rect(5, 6, 12, 3, P.wood[3]); S.rect(6, 26, 10, 4, P.wood[3]); S.line(); g.drawImage(S.canvas(), tx * TS - 11, 24); } }
  PLACES.add({ id: 'q1-hold', name: 'Beneath the ship', make: () => ({
    ...room(56, 34, plan(56, 34, [[1, 4, 54, 4], [14, 5, 20, 7], [37, 5, 41, 6], [53, 5, 54, 10], [5, 24, 9, 29], [46, 25, 49, 29], [23, 5, 26, 7], [31, 5, 32, 7]]), [5, 9], POSTS.map(([x, y]) => ({ ...at(x, y), r: 12, kind: 'decor' })), () => {}),
    *steps() { const c = document.createElement('canvas'); c.width = 56 * TS; c.height = 34 * TS; const g = c.getContext('2d'); yield* holdSteps(g); holdThings(g); lamps(g); this.ready = { c }; },
    paint(g) { let q = this.ready; if (!q) { for (const _ of this.steps()); q = this.ready; } this.ready = null; if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = holdArt(); },
    // the fight (encounter.js, enforcer.js): the whole hold is the ring, the four posts are the cover
    arena: { enforcer: true, fixed: true, box: { x0: TS + 14, y0: 5 * TS + 8, x1: 55 * TS - 14, y1: 32 * TS - 2 }, gate: [], ...at(28, 20), boss: at(30, 20), trigger: { ...at(31, 17), r: 12 * TS }, players: [0, 1, 2, 3, 4].map((i) => at(20 + [0, -1, 1, -2, 2][i], 20 + [0, 2, -2, 4, -4][i])), posts: POSTS.map(([x, y]) => ({ ...at(x, y), r: 12 })) } }) });

  // the ways in and out. They are walked by the story (story.js calls travel with these names), so the doors themselves lie where no foot can go
  const way = (id, from, to, at, arrive, face) => PLACES.door({ id, from, to, at, x: 8, y: 8, w: 2, h: 2, walk: true, label: '', arrive: { ...mid(...arrive), face } });
  way('q1-plank', 'sab-yard', 'q1-cabin', 'q1-gang', [174, 51], Math.PI / 2);
  way('q1-gang', 'q1-cabin', 'sab-yard', 'q1-plank', [20, 20], -Math.PI / 2);
  way('q1-hatch', 'sab-yard', 'q1-hold', 'q1-ladder', [170, 51], Math.PI / 2);
  way('q1-ladder', 'q1-hold', 'sab-yard', 'q1-hatch', [4, 9], 0);
}
