// A second look for the world, after the reference pictures of 2026-12-29: deep warm colours, a busy ground, tiled roofs, long soft shadows.
// Approved 2026-12-29 for the whole world, Grove 13 and the Shopping District included.
// ?look=old in the address shows the old look everywhere. Footprints, tiles, collisions and doors are read, never changed.
// Everything is painted on the same big pixels (2x2) as the rest of the game. Loaded before sabaody-art.js, which asks it at the right moments.
'use strict';
window.NEWLOOK = (() => {
  const on = !/[?&]look=old\b/.test(location.search);
  const KEEP = []; // places that stay in the old look: none since Nick's yes of 2026-12-29 for Grove 13 and the Shopping District
  const { floor, round, min, max, abs, hypot, sin, PI } = Math;
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)], mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k], clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); }, hash = (x, y) => rnd(x * 17.17 + y * 91.7);
  const ramp = (s) => s.split(' ').map((c) => hex('#' + c));

  // ================= colours =================
  // six tones for each matter, dark to light. Shadows turn to plum and navy, lights to straw
  const PAL = {
    trunk: '2b3f45 3d5a58 567a6c 759880 9db795 cbd7ae', root: '33353f 4d4f52 6d6d62 928d74 bab08c dfd4a8',
    moss: '24402f 35593a 4f7640 709446 99b354 c6cf70', leaf: '17302f 21463a 30603f 4a7d42 74994a aab55a',
    cream: '5a4350 836055 ab8462 cbab7a e2c892 f1e0ae', white: '55506a 777088 9d95a0 c2b8ae ddd2bc f2e9ce',
    pink: '54303f 7c3f45 a65a50 c47a5e da9c74 ecc096', lilac: '34284a 4b3a62 68527a 87708e a992a2 cbb6b6',
    sky: '1e3350 2b4c68 3e6a80 5c8a94 84aaa4 b2c8b4', mint: '1f3b40 2d5750 44755e 63936c 8cb07e b9cb94',
    peach: '5a3038 854638 b0633a d08a46 e4ae5e f2d084', tile: '3a1e2c 5e2a30 8a3c32 b15437 cf7646 e59e5e',
    rose: '3c1c34 5e263e 873646 aa4c4c c66c58 dc9470', teal: '122a3c 1a4250 28615f 3d8070 62a084 94bc94',
    green: '1c3030 2b4a32 426830 618432 8ba23c bcbc50', gold: '4e2e2c 7a4a2a a66c28 ca9430 e2b83c f4da62',
    red: '3a1828 621f2e 8e2c30 b84034 d65e3c ea8a52', blue: '18203e 232f58 324570 476084 688298 94a8ac',
    wood: '2a1a28 432730 603a32 825236 a6703e c4924e', plum: '26183a 3a234e 54325e 70466c 8e627c ae848e',
    stone: '33344c 4c4d62 6a6a72 8c8a80 ada890 cec8a4', dark: '141024 1c1832 262444 33395a 4f6478 86a0a4',
  };
  // the painter's colours are shared by everybody: they are changed in place, for the time a place is painted or looked at
  let P = null, OLD = null, active = false;
  const bind = (Q) => { P = Q; OLD = {}; for (const k of Object.keys(PAL)) if (P[k]) OLD[k] = P[k].map((c) => c.slice()); };
  const kept = (id) => KEEP.includes(id) || (window.SABAODY && [...(SABAODY.SHOPS || []), ...(SABAODY.INNS || [])].some((q) => q.id === id && KEEP.includes(q.section)));
  function set(want) { if (want === active || !P) return; active = want; for (const k of Object.keys(OLD)) { const R = want ? ramp(PAL[k]) : OLD[k]; R.forEach((c, i) => (P[k][i] = c.slice ? c.slice() : c)); } }
  const use = (id) => set(on && !kept(id));
  // run something (or a job in small steps) in the look of one place, then go back to the look of where the player is
  function during(id, f) { const was = active; use(id); try { return f(); } finally { set(was); } }
  function* steps(id, it) { let r; do { r = during(id, () => it.next()); if (!r.done) yield r.value; } while (!r.done); return r.value; }
  const WATER = ['#23557a', '#2a6284', '#33728e'].map(hex), WAVE = [[118, 178, 176], [72, 134, 156]];
  const EDGE = [42, 28, 52];

  // ================= foliage =================
  // a clump of leaves: a dark mass first, then many little leaves, each lit on its upper left and dark underneath
  function clump(S, cx, cy, rx, ry, R, seed, n = 26) {
    const set = (x, y, k) => { const X = round(x / 2) * 2, Y = round(y / 2) * 2, c = R[clamp(k, 0, 5)]; S.px(X, Y, c); S.px(X + 1, Y, c); S.px(X, Y + 1, c); S.px(X + 1, Y + 1, c); };
    for (let j = -ry - 3; j <= ry + 3; j += 2) for (let i = -rx - 3; i <= rx + 3; i += 2) { const d = hypot(i / (rx + 2), j / (ry + 2)) + (hash(round((cx + i) / 5), round((cy + j) / 5) + seed) - .5) * .34; if (d < .94) set(cx + i, cy + j, d > .8 ? 0 : 1); }
    const L = Array.from({ length: round(n * 1.5) + 6 }, (_, i) => { const a = rnd(seed + i) * 6.283, d = Math.sqrt(rnd(seed + i * 3.3)) * .96; return [cx + Math.cos(a) * d * rx, cy + sin(a) * d * ry]; }).sort((a, b) => a[1] - b[1]);
    for (const [x, y] of L) { const light = -(x - cx) / rx * .9 - (y - cy) / ry * 1.5 + (hash(x | 0, y | 0) - .5), k = light > 1.1 ? 4 : light > .2 ? 3 : light > -.7 ? 2 : 1, side = hash(y | 0, x | 0) > .5 ? 1 : -1;
      // one leaf cluster: ..##. / ####+ / .++..
      for (const [a, b, q] of [[0, -2, 1], [2, -2, 0], [-2, 0, 0], [0, 0, 0], [2, 0, 0], [4, 0, -1], [0, 2, -1], [2, 2, -2]]) set(x + a * side, y + b, k + q); if (k === 4 && hash(x * 3 | 0, y | 0) > .55) set(x, y - 2, 5); }
  }

  // ================= the ground =================
  const GRASS = ramp('2f4a34 456338 5c7c3e 739245 8fa84c b4bd5a'), BLADE = ramp('c9c468 e0d27c'), DIRT = ramp('6e4a3e 8c6244 a67c50 b8905c c8a46c d8b87c'),
    COB = ramp('5a4a52 7a6660 97826a ae9873 c4ad7f d8c390'), SAND = ramp('8e6a4a b89160 d2ae70 e2c280 efd694'), ROCKS = ramp('1c1c30 2e3046 464c60 646c72 868c80 a9a98c'), FOAM = [188, 214, 196];
  // loose marks on the grass, one letter for each big pixel: d dark · m shade · l light · t tip · w white · c heart of a flower
  const TUFTS = [['.t...t.', '.l.t.l.', 'tl.l.l.', '.lllll.', 'dmllmmd', '.ddddd.'], ['..t..', 't.l..', 'l.l.t', 'lllll', 'dmmmd'], ['t.t', 'lll', 'dmd'], ['...t......', '.t.l..t...', '.l.l.tl.t.', '.lllllllll', 'ddmmmmmmdd', '..dddddd..']], FLOWER = [['.w.', 'wcw', '.w.'], ['w...w', '.w.w.', '..c..', '.w.w.', 'w...w']];
  function* groundSteps(B, A) {
    const { w, h, tiles, high, under } = B, T = PLACES.T, TS = PLACES.TS, W = w * TS, Hh = h * TS, n = w * h, S = new A.Sheet(W, Hh), D = S.d, noise = A.noise;
    const sea = new Float32Array(n), road = new Float32Array(n), plaza = new Float32Array(n), beach = new Float32Array(n);
    for (let i = 0; i < n; i++) { const u = under[i], t = tiles[i]; sea[i] = u === T.DEEP ? 0 : u === T.SHALLOW ? 1 : u === T.SAND ? 2 : 3; road[i] = t === T.STREET || (t === T.BRIDGE && sea[i] < 2) ? 1 : 0; plaza[i] = t === T.FLOOR ? 1 : 0; beach[i] = u === T.SAND ? 1 : 0; }
    // the three fields, blended between tiles and shaken, at any pixel
    const at = (F, x, y) => { const fx = (x - 7.5) / TS, fy = (y - 7.5) / TS, X0 = floor(fx), Y0 = floor(fy), u = fx - X0, v = fy - Y0, a = clamp(X0, 0, w - 1), b = clamp(X0 + 1, 0, w - 1), ya = clamp(Y0, 0, h - 1) * w, yb = clamp(Y0 + 1, 0, h - 1) * w; return F[ya + a] * (1 - u) * (1 - v) + F[ya + b] * u * (1 - v) + F[yb + a] * (1 - u) * v + F[yb + b] * u * v; };
    const seaAt = (x, y) => at(sea, x, y) + (noise(x * 1.7, y * 1.7) - .5) * .9;
    // one big pixel
    const dot = (x, y, c, a = 255) => { if (x < 0 || y < 0 || x >= W - 1 || y >= Hh - 1) return; for (const i of [(y * W + x) * 4, (y * W + x + 1) * 4, ((y + 1) * W + x) * 4, ((y + 1) * W + x + 1) * 4]) { D[i] = c[0]; D[i + 1] = c[1]; D[i + 2] = c[2]; D[i + 3] = a; } };
    const tint = (x, y, c, k) => { if (x < 0 || y < 0 || x >= W || y >= Hh) return; const i = (y * W + x) * 4; if (D[i + 3] < 100) return; D[i] += (c[0] - D[i]) * k; D[i + 1] += (c[1] - D[i + 1]) * k; D[i + 2] += (c[2] - D[i + 2]) * k; };
    const kind = new Uint8Array((W >> 1) * (Hh >> 1)); // 1 grass · 2 dirt · 3 paving · 4 sand · 5 rock
    for (let y = 0; y < Hh; y += 2) { if (!(y & 6)) yield; for (let x = 0; x < W; x += 2) {
      const ax = x >> 1, ay = y >> 1, s = seaAt(x, y);
      if (s < .5) { if (s > .34) dot(x, y, FOAM, s > .43 ? 190 : 90); continue; }
      let C, al = 255, K = 0;
      if (s < 1.62) { C = WATER[s < .95 ? 0 : s < 1.3 ? 1 : 2]; al = s < .95 ? 170 : s < 1.3 ? 205 : 230; if (s > 1.36) { const q = seaAt(x, y - 12); C = q > 1.62 ? ROCKS[0] : C; al = 245; } if (s > 1.52) { C = FOAM; al = 235; } }
      else if (s < 2.42 && at(beach, x, y) + (noise(x * 3, y * 3) - .5) * .3 > .34) { K = 4; const q = noise(x * 5, y * 5); C = SAND[clamp(round(2.6 + (q - .5) * 3.4 - (s < 1.82 ? 1.2 : 0)), 1, 4)]; if (hash(ax, ay) > .975) C = SAND[1]; }
      else if (s < 2.3) { // a ledge of stones along the water: each stone lit on top, dark below
        const gx = floor((ax + (floor(ay / 5) & 1) * 4) / 8), gy = floor(ay / 5), ox = (ax + (floor(ay / 5) & 1) * 4) % 8, oy = ay % 5, q = hash(gx, gy), corner = (ox < 1 || ox > 6) && (oy < 1 || oy > 3); K = 5;
        C = ox === 0 || oy === 4 || corner ? ROCKS[1] : ROCKS[clamp((oy < 2 ? 4 : 3) - (ox > 5 ? 1 : 0) - (s < 1.85 ? 1 : 0) + (q > .7 ? 1 : 0), 1, 5)];
        if (s > 2.12 && noise(x * 5, y * 5) > .42) { C = GRASS[oy < 2 ? 3 : 2]; K = 1; } }
      else if (s < 2.42) { K = 4; C = SAND[clamp(round(2 + (noise(x * 5, y * 5) - .5) * 4), 1, 4)]; }
      else {
        const f = at(plaza, x, y) + (noise(x * 1.7, y * 1.7) - .5) * .3, r = at(road, x, y) + f * .9 + (noise(x * 1.7, y * 1.7) - .5) * .5 + (noise(x * 9, y * 9) - .5) * .22;
        if (r > .5 && f > .5) { K = 3; // old square slabs, two colours like a chessboard, worn
          const gx = floor(ax / 9), gy = floor(ay / 9), ox = ax % 9, oy = ay % 9, q = hash(gx + 7, gy), stain = noise(x * 2.2 + 40, y * 2.2);
          const base = ((gx + gy) & 1) ? 3 : 4; C = ox === 0 || oy === 0 ? COB[2] : COB[clamp(base + (oy === 1 || ox === 1 ? 1 : 0) - (stain > .66 ? 1 : 0) - (q > .84 ? 1 : 0), 1, 5)];
          if (q > .9 && abs(ox - oy) < 1 && ox > 2) C = COB[1]; if (hash(ax, ay) > .985) C = COB[1]; }
        else if (r > .5) { K = 2; // trodden earth with round pebbles
          const row = floor(ay / 4), ox = (ax + (row & 1) * 3) % 6, oy = ay % 4, q = hash(floor((ax + (row & 1) * 3) / 6), row), wear = noise(x * .9 + 30, y * .9);
          C = DIRT[wear > .62 ? 4 : wear < .34 ? 2 : 3]; if (q > .45 && ox > 0 && ox < 5 && oy < 3 && !((ox === 1 || ox === 4) && oy !== 1)) C = DIRT[oy === 0 ? 5 : oy === 2 ? 2 : 4]; else if (q > .45 && oy === 3 && ox > 1 && ox < 5) C = DIRT[1]; }
        else { K = 1; const k = noise(x * .55 + 40, y * .55) - .5, k2 = noise(x * 2.4, y * 2.4 + 90) - .5; C = GRASS[clamp(round(2.6 + k * 2.6 + k2 * 1.4), 1, 4)]; const q = hash(ax, ay); if (q > .985) C = GRASS[4]; else if (q < .025) C = GRASS[1]; }
      }
      kind[ay * (W >> 1) + ax] = K; dot(x, y, C, al);
    } }
    const kd = (x, y) => (x < 0 || y < 0 || x >= W || y >= Hh ? 0 : kind[(y >> 1) * (W >> 1) + (x >> 1)]);
    // where grass meets a path it hangs over it: ragged blades, and a shadow under them
    for (let y = 2; y < Hh - 6; y += 2) { if (!(y & 30)) yield; for (let x = 0; x < W; x += 2) { const k = kd(x, y); if ((k === 2 || k === 3 || k === 4) && kd(x, y - 2) === 1) { const q = hash(x, y); dot(x, y, GRASS[1]); if (q > .4) dot(x, y + 2, q > .75 ? GRASS[2] : GRASS[1]); if (q > .8) dot(x, y + 4, GRASS[1]); tint(x, y + 4, EDGE, .3); tint(x + 1, y + 4, EDGE, .3); dot(x, y - 2, GRASS[4]); }
      else if (k === 1 && (kd(x - 2, y) === 2 || kd(x + 2, y) === 2 || kd(x, y - 2) === 2)) dot(x, y, hash(x, y) > .5 ? GRASS[4] : GRASS[2]); } }
    // tufts and flowers, more of them beside the paths
    const ink = { d: GRASS[0], m: GRASS[1], l: GRASS[3], t: BLADE[0], w: [244, 236, 206], c: [226, 166, 60] };
    const stamp = (rows, x, y, o = {}) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') dot(x + (i - (r.length >> 1)) * 2, y + (j - rows.length + 1) * 2, o[q] || ink[q]); }));
    for (let gy = 1; gy < (Hh >> 4) - 1; gy++) { yield; for (let gx = 1; gx < (W >> 4) - 1; gx++) { const x = (gx * 16 + floor(rnd(gx * 7.7 + gy * 3.1) * 14)) & ~1, y = (gy * 16 + floor(rnd(gx * 2.3 + gy * 9.9) * 14)) & ~1; if (kd(x, y) !== 1 || kd(x - 6, y) !== 1 || kd(x + 6, y) !== 1) continue;
      const q = hash(gx, gy), edge = [[-18, 0], [18, 0], [0, -18], [0, 18]].some(([a, b]) => kd(x + a, y + b) === 2 || kd(x + a, y + b) === 3), thick = noise(x * .8 + 200, y * .8) > .55;
      if (q < (edge ? .75 : thick ? .6 : .2)) stamp(TUFTS[floor(rnd(gx * 5 + gy) * (edge || thick ? 4 : 3))], x, y, q < .12 ? { t: BLADE[1], l: GRASS[4] } : {});
      else if (q > .965) { const f = FLOWER[q > .985 ? 1 : 0]; stamp(f, x, y); if (q > .975) stamp(FLOWER[0], x + 10, y + 6, { w: [222, 150, 166] }); } } }
    // pebbles and fallen leaves on the paths
    for (let i = 0; i < n * .22; i++) { if (!(i & 511)) yield; const x = floor(rnd(i * 1.7) * W) & ~1, y = floor(rnd(i * 3.9 + 2) * Hh) & ~1, k = kd(x, y); if (k !== 2 && k !== 3) continue; const q = rnd(i * 11);
      if (q < .6) { dot(x, y, ROCKS[4]); dot(x + 2, y, ROCKS[3]); dot(x, y + 2, ROCKS[2]); dot(x + 2, y + 2, ROCKS[2]); tint(x + 4, y + 2, EDGE, .25); } else if (q < .8) { const c = q < .7 ? [198, 96, 52] : [214, 160, 56]; dot(x, y, c); dot(x + 2, y, c); dot(x + 2, y - 2, c); } }
    // bridges, piers, raised walks and stairs: warm planks with their own shade
    const tile = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : tiles[y * w + x]), lv = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : high[y * w + x]), R = PLACES.TILES, WOOD = ramp(PAL.wood), STONE = ramp(PAL.stone);
    for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) { if (!(tx & 31)) yield; const t = tile(tx, ty), l = lv(tx, ty), st = R[t].stair, X = tx * TS, Y = ty * TS; if (!(t === T.DECK || (t === T.BRIDGE && (under[ty * w + tx] < 2 || l)) || st)) continue;
      for (let j = 0; j < TS; j += 2) for (let i = 0; i < TS; i += 2) { const x = X + i, y = Y + j;
        if (st) { const V = st === 'n' || st === 's', k = (V ? (st === 'n' ? j : 14 - j) : st === 'w' ? i : 14 - i) % 6; dot(x, y, STONE[k === 0 ? 5 : k === 4 ? 1 : 3]); continue; }
        const row = floor(y / 6), c = (x + row * 26) % 46; dot(x, y, y % 6 === 4 ? WOOD[1] : c < 2 ? WOOD[2] : WOOD[clamp(3 + round((hash(row, floor((x + row * 26) / 46)) - .45) * 2.4) + (y % 6 === 0 ? 1 : 0), 2, 5)]); if (hash(x, y) > .97) dot(x, y, WOOD[2]); }
      for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) { const o = tile(tx + a, ty + b), ow = R[o], wet = !ow.walk && !ow.wall, drop = (ow.walk && !ow.stair && lv(tx + a, ty + b) < l) || wet; if (!drop || st) continue; if (b === 1) { for (let j = 0; j < 8; j += 2) for (let i = 0; i < TS; i += 2) dot(X + i, Y + TS - 8 + j, j === 0 ? WOOD[5] : WOOD[i % 8 === 0 ? 0 : 1]); } else { for (let k = 0; k < TS; k += 2) dot(b ? X + k : a < 0 ? X : X + 14, b ? Y : Y + k, WOOD[5]); } } }
    // long shadows: everything that stands throws one down and to the right
    const SH = [22, 24, 52], cast = new Uint8Array((W >> 1) * (Hh >> 1));
    const mark = (x, y, v) => { if (x < 0 || y < 0 || x >= W || y >= Hh) return; const i = (y >> 1) * (W >> 1) + (x >> 1); if (cast[i] < v) cast[i] = v; };
    const oval = (cx, cy, rx, ry, v = 2, ragged = 0) => { for (let y = -ry; y <= ry; y += 2) for (let x = -rx; x <= rx; x += 2) { let d = hypot(x / rx, y / ry); if (ragged) d += (noise((cx + x) * 4, (cy + y) * 4) - .5) * ragged; if (d < 1) mark(round(cx + x), round(cy + y), d > .86 ? 1 : v); } };
    for (const b of B.blocks) if (b.w > 2 && b.h > 1) { const x0 = b.x * TS, x1 = (b.x + b.w) * TS, y1 = (b.y + b.h) * TS; for (let y = y1 - b.h * TS + 10; y < y1 + 16; y += 2) for (let x = x0; x < x1 + 30; x += 2) { const slant = (y - (y1 - b.h * TS)) * .3; if (x > x1 + min(30, slant) - 2 || (y >= y1 && x < x0 + (y - y1) * 1.2 + 8)) continue; mark(x, y, y > y1 + 12 ? 1 : 2); } }
    for (const t of B.trunks) { const r = max(1, t.r) * TS; oval(t.x * TS + 8 + r * .7, t.y * TS + 8 + r * .55, round(r * 1.7 + 14), round(r * 1.1 + 10), 2, .3);
      for (let i = 0; i < 22 + t.r * 10; i++) oval(t.x * TS + 8 + (rnd(t.x * 3 + i) - .42) * r * 7, t.y * TS + 8 + (rnd(t.y * 5 + i * 2) - .35) * r * 5, 8 + floor(rnd(i) * 14), 4 + floor(rnd(i * 7) * 8), 1, .9); } // the light falls through the crown in patches
    for (const q of B.cast || []) { const r = q.r || 7; if (q.kind === 'palm') { oval(q.x + 30, q.y + 2, 22, 11, 2, .7); oval(q.x + 14, q.y + 1, 14, 3, 2); } else oval(q.x + r * .9, q.y + 1, round(r * 1.5), max(4, round(r * .7)), 2); }
    for (let y = 0; y < Hh; y += 2) { if (!(y & 62)) yield; for (let x = 0; x < W; x += 2) { const v = cast[(y >> 1) * (W >> 1) + (x >> 1)]; if (v) for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) tint(x + i, y + j, SH, v === 2 ? .42 : .22); } }
    return { D, W, Hh };
  }

  // ================= age =================
  // houses with their own shape keep it, and get the same grain and wear as the others: patches, and courses that can be counted
  function weather(S, seed) {
    const D = S.d, W = S.w, H = S.h;
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const patch = hash((x >> 3) + seed, y >> 3), grain = hash(x + seed, y), course = y % 8 === 0 && hash((x >> 4) + seed, y) > .3;
      const k = (patch > .8 ? .9 : patch < .12 ? 1.08 : 1) * (grain > .9 ? .88 : grain < .06 ? 1.1 : 1) * (course ? .84 : 1); if (k === 1) continue;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { if (x + i >= W || y + j >= H) continue; const o = ((y + j) * W + x + i) * 4; if (D[o + 3] < 200) continue; D[o] *= k; D[o + 1] *= k; D[o + 2] *= k; } }
  }

  // ================= houses =================
  // a whole front: stone foot, plaster or boards, timber, windows, a door under a cloth or an awning, and a roof of round tiles
  function* houseSteps(S, o, A) {
    const { b, x, w, mid, base, depth, dx, away, seed, L } = o, P = A.P, row = L.row, i = o.i;
    const R = P[row ? row[0] : L.R], Q = P[row ? row[1] : L.Q], W = P.wood, ST = P.stone, G = P.gold, two = !!row;
    const wallH = two ? 70 : 46, top = base - max(depth, wallH + 26), eave = base - wallH;
    const fill = (X, Y, a, c, col) => S.rect(round(X / 2) * 2, round(Y / 2) * 2, round(a / 2) * 2, round(c / 2) * 2, col);
    // ---- the wall ----
    for (let y = eave; y < base; y += 2) for (let X = x; X < x + w; X += 2) { const j = y - eave, stone = y >= base - 8, plank = !stone && seed % 3 === 2;
      let k = 3; if ((X - x) > w * .72) k = 2; if (hash(X >> 3, y >> 3) > .8) k--; if (hash(X, y) > .94) k++;
      if (plank) { if ((X - x) % 10 === 0) k = 1; else if ((X - x) % 10 === 2) k++; }
      if (j < 12) k = j < 6 ? 0 : 1; // under the eaves
      let c = R[clamp(k, 0, 5)];
      if (stone) { const off = (floor(y / 4) & 1) * 6; c = y % 4 === 0 && y > base - 8 || (X - x + off) % 12 === 0 ? ST[1] : ST[hash((X - x + off) / 12 | 0, y >> 2) > .5 ? 3 : 2]; if (y === base - 8) c = ST[4]; }
      else if (j > 16 && seed % 3 !== 2 && A.noise(X * 2.6 + seed * 9, y * 2.6) > .74) { const br = (y % 6 === 0 || (X + (floor(y / 6) & 1) * 6) % 12 === 0); c = br ? P.tile[1] : P.tile[3]; } // the plaster has fallen: brick
      fill(X, y, 2, 2, c); }
    // timber posts and beams
    const bays = max(2, round(w / 40)), bw = w / bays;
    for (let k = 0; k <= bays; k++) { const X = x + min(w - 6, k * bw - (k ? 3 : 0)); fill(X, eave, 6, wallH - 8, W[2]); fill(X, eave, 2, wallH - 8, W[4]); fill(X + 4, eave, 2, wallH - 8, W[0]); }
    if (two) { fill(x - 4, eave + 32, w + 8, 4, W[4]); fill(x - 4, eave + 36, w + 8, 4, W[2]); fill(x - 4, eave + 40, w + 8, 2, W[0]); }
    yield;
    // windows
    const window_ = (X, Y, ww, hh, shutter, box) => { fill(X - 2, Y - 2, ww + 4, hh + 4, W[0]); fill(X, Y, ww, hh, W[3]); const lit = hash(X, Y) > .45; fill(X + 2, Y + 2, ww - 4, hh - 4, lit ? G[3] : P.dark[2]); fill(X + 2, Y + 2, ww - 4, 4, lit ? G[2] : P.dark[1]); if (lit) fill(X + 2, Y + hh - 6, ww - 4, 4, G[4]); else { fill(X + 4, Y + 6, 2, 4, P.dark[5]); fill(X + 6, Y + 4, 2, 2, P.dark[4]); } fill(X + ww / 2 - 1, Y + 2, 2, hh - 4, W[2]); fill(X + 2, Y + hh / 2 - 1, ww - 4, 2, W[2]); fill(X - 4, Y + hh + 2, ww + 8, 2, W[4]); fill(X - 4, Y + hh + 4, ww + 8, 2, W[1]);
      if (shutter) for (const [a, lean] of [[X - 8, 0], [X + ww + 2, 1]]) { fill(a, Y - 2, 6, hh + 4, shutter[2]); fill(a + (lean ? 0 : 4), Y - 2, 2, hh + 4, shutter[0]); for (let q = 2; q < hh; q += 4) fill(a, Y + q, 6, 2, shutter[3]); }
      if (box) { fill(X - 2, Y + hh + 4, ww + 4, 6, W[3]); fill(X - 2, Y + hh + 8, ww + 4, 2, W[1]); for (let q = 0; q < ww + 2; q += 4) { fill(X - 2 + q, Y + hh + (hash(q, X) > .5 ? 0 : 2), 4, 4, P.leaf[3]); if (hash(X, q) > .5) fill(X + q, Y + hh - 2, 2, 2, [P.pink[5], P.gold[5], P.red[4]][q % 3]); } } };
    for (let k = 0; k < bays; k++) { const cx = x + (k + .5) * bw, sh = [P.teal, P.red, P.blue, P.green][(seed + k) % 4]; if (two) window_(cx - 8, eave + 12, 16, 14, sh, (seed + k) % 2 === 0); if (dx == null || abs(cx - dx) > 28) window_(cx - 8, two ? eave + 48 : eave + 16, 16, 14, two ? null : sh, !two && k % 2 === 0); }
    yield;
    // the door
    if (dx != null) {
      const X = round(dx / 2) * 2; fill(X - 14, base - 34, 28, 34, W[0]); fill(X - 12, base - 32, 24, 32, W[2]); for (let q = -12; q < 12; q += 6) fill(X + q, base - 32, 2, 32, W[1]); fill(X - 12, base - 32, 24, 2, W[4]); fill(X - 2, base - 30, 2, 30, W[0]); fill(X + 4, base - 16, 2, 4, G[4]); fill(X - 18, base - 2, 36, 4, ST[4]); fill(X - 18, base + 2, 36, 2, ST[1]);
      const C = P[L.awn ? L.awn[0] : 'red'], K = P[L.awn ? L.awn[1] : 'cream'];
      if (seed % 2) { fill(X - 16, base - 36, 32, 2, W[4]); for (let q = 0; q < 3; q++) { fill(X - 13 + q * 9, base - 34, 8, 16, C[3]); fill(X - 13 + q * 9, base - 34, 8, 4, C[2]); fill(X - 13 + q * 9, base - 20, 8, 2, C[4]); } fill(X - 4, base - 28, 8, 2, K[5]); fill(X - 2, base - 30, 4, 8, K[5]); }
      else { for (let j = 0; j < 12; j += 2) for (let q = -22 + (12 - j) / 2; q < 22 - (12 - j) / 2; q += 2) fill(X + q, base - 46 + j, 2, 2, (floor((q + 24) / 8) % 2 ? C : K)[j < 4 ? 4 : j < 8 ? 3 : 2]); for (let q = -22; q < 22; q += 8) fill(X + q + 2, base - 34, 4, 2, (floor((q + 24) / 8) % 2 ? C : K)[1]); for (let q = -20; q < 20; q += 2) fill(X + q, base - 32, 2, 2, W[0]); }
      // a standing sign with what is sold inside
      A.board(S, X + away * 34, base - 38, A.ICON[b.icon] ? b.icon : A.ICON[L.icon] ? L.icon : ['bread', 'fish', 'leaf', 'key', 'cup'][seed % 5], b.icon ? P.dark : Q, b.icon ? P.cream : W);
      for (const k of [-1, 1]) { const px = X + k * 22 - (k < 0 ? 6 : 0); if ((seed + k) % 3 === 0) continue; fill(px, base - 8, 8, 8, P.tile[3]); fill(px, base - 8, 8, 2, P.tile[4]); fill(px + 6, base - 8, 2, 8, P.tile[1]); clump(S, px + 4, base - 12, 6, 5, P.leaf, seed + k * 7, 4); }
    }
    // a lantern, a pipe down the corner
    { const lx = x + (away < 0 ? w - 14 : 10); fill(lx, eave + 8, 2, 6, W[0]); fill(lx - 4, eave + 14, 10, 12, P.red[3]); fill(lx - 4, eave + 14, 10, 2, P.wood[4]); fill(lx - 4, eave + 24, 10, 2, P.wood[4]); fill(lx - 2, eave + 16, 2, 8, P.red[5]); fill(lx + 4, eave + 16, 2, 8, P.red[1]); }
    { const px = x + w - 8; fill(px, eave - 2, 4, wallH - 6, ST[4]); fill(px + 2, eave - 2, 2, wallH - 6, ST[2]); for (let q = 14; q < wallH - 10; q += 18) fill(px - 2, eave + q, 8, 2, ST[1]); }
    yield;
    // ---- the roof: rows of round tiles, a heavy ridge, a chimney, moss in the corners ----
    const rx0 = x - 8, rx1 = x + w + 8, ry1 = eave + 8, ry0 = top;
    { const cx = x + (seed % 2 ? w * .72 : w * .14); fill(cx, ry0 - 14, 14, 24, ST[2]); fill(cx, ry0 - 14, 4, 24, ST[3]); fill(cx - 2, ry0 - 18, 18, 6, ST[4]); fill(cx - 2, ry0 - 12, 18, 2, ST[1]); fill(cx + 2, ry0 - 18, 10, 2, P.dark[0]); }
    for (let y = ry0; y < ry1; y += 2) { const t = (y - ry0) / (ry1 - ry0), cut = round(max(0, 10 - (y - ry0)) / 2) * 2;
      for (let X = rx0 + cut; X < rx1 - cut; X += 2) { const rowk = floor((y - ry0) / 8), ox = (X - rx0 + (rowk & 1) * 6) % 12, oy = (y - ry0) % 8, q = hash((X - rx0 + (rowk & 1) * 6) / 12 | 0, rowk + seed);
        let k = oy === 0 ? 4 : oy === 2 ? 3 : oy === 4 ? 2 : 1; if (ox === 0) k = 1; else if (ox === 2 && oy < 6) k++; else if (ox === 10) k--; if (oy === 6 && (ox < 4 || ox > 8)) k = 0; if (t < .3 && oy < 4) k++; if (X - rx0 > (rx1 - rx0) * .7) k--; if (q > .86) k--; else if (q < .08) k++;
        let c = Q[clamp(k, 0, 5)]; if (A.noise(X * 3 + seed * 17, y * 3) > .76 && oy > 2) c = P.moss[oy > 4 ? 2 : 3]; fill(X, y, 2, 2, c); } }
    fill(rx0 + 4, ry0 - 4, rx1 - rx0 - 8, 4, Q[4]); fill(rx0 + 4, ry0, rx1 - rx0 - 8, 4, Q[1]); fill(rx0 + 4, ry0 + 4, rx1 - rx0 - 8, 2, Q[0]); for (let X = rx0 + 8; X < rx1 - 10; X += 14) { fill(X, ry0 - 6, 8, 8, Q[3]); fill(X, ry0 - 6, 4, 2, Q[5]); fill(X + 6, ry0 - 4, 2, 6, Q[1]); }
    fill(rx0, ry1 - 2, rx1 - rx0, 2, W[4]); fill(rx0, ry1, rx1 - rx0, 4, W[2]); fill(rx0, ry1 + 4, rx1 - rx0, 2, W[0]); for (let X = rx0 + 2; X < rx1; X += 12) fill(X, ry1 - 2, 6, 6, Q[3]);
    for (const e of [rx0, rx1 - 4]) { fill(e, ry0 + 8, 4, ry1 - ry0 - 8, W[2]); fill(e, ry0 + 8, 2, ry1 - ry0 - 8, W[4]); }
    // a little window under its own hood, where the roof is deep enough
    if (ry1 - ry0 > 46 && w > 84) { const dw = 30, X = round((mid - dw / 2 + (seed % 3 - 1) * w * .14) / 2) * 2, Y = ry0 + round((ry1 - ry0) * .36 / 2) * 2; fill(X, Y, dw, 22, R[2]); fill(X, Y, dw, 6, R[0]); window_(X + 8, Y + 6, 14, 12); for (let j = 0; j < 10; j += 2) fill(X - 4 + (8 - j) / 2 * 2, Y - 10 + j, dw + 8 - (8 - j) * 2, 2, Q[j < 2 ? 5 : j < 6 ? 3 : 1]); fill(X - 4, Y, dw + 8, 2, Q[0]); }
    // ivy over one corner
    if (seed % 3 === 0) for (let k = 0; k < 7; k++) clump(S, x + 4 + rnd(seed + k) * 16, eave + 6 + k * 6, 7 - k * .6, 6, P.leaf, seed + k * 11, 4);
  }

  // ================= the light =================
  // warm from above, cool in the corners. Made once, laid over the picture
  let VEIL = null;
  function veil(W, H) { if (VEIL && VEIL.width === W && VEIL.height === H) return VEIL; const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
    for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const d = hypot((x - W * .46) / (W * .62), (y - H * .42) / (H * .7)), k = clamp((d - .55) / .6, 0, 1); if (k <= 0) continue; const q = floor(k * 7 + ((x + y) & 2) * .25) / 7; g.fillStyle = `rgb(${255 - q * 150 | 0},${255 - q * 140 | 0},${255 - q * 92 | 0})`; g.fillRect(x, y, 2, 2); } return (VEIL = c); }
  function light(g, cx, cy, VW, VH, now) {
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = '#f6ead6'; g.fillRect(0, 0, VW, VH); g.drawImage(veil(VW, VH), 0, 0);
    // two slow cloud shadows and a warm patch of sun from the upper left
    const x = ((now / 60) % 2400) - 600 - cx * .6; g.fillStyle = 'rgba(96,104,170,.22)'; g.beginPath(); g.ellipse(x, VH * .7, 210, 80, .2, 0, 7); g.ellipse(x + 900, VH * .1, 170, 60, .2, 0, 7); g.fill();
    g.globalCompositeOperation = 'soft-light'; const G = g.createRadialGradient(VW * .2, 0, 20, VW * .2, 0, VW * .95); G.addColorStop(0, 'rgba(255,214,130,.85)'); G.addColorStop(.5, 'rgba(255,200,120,.25)'); G.addColorStop(1, 'rgba(40,40,110,.5)'); g.fillStyle = G; g.fillRect(0, 0, VW, VH); g.restore();
  }
  return { on, get active() { return active; }, bind, use, during, steps, clump, groundSteps, houseSteps, weather, light, WATER, WAVE, hex };
})();
