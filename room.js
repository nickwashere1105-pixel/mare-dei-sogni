// Mare dei Sogni: ROOM, the space of the Ope Ope no Mi. A great sphere opens around the pirate and stays where it was opened until they close it: no clock, no cost. They can walk inside it, and out of it.
// Here live its pictures, its moments and its sounds. Whether somebody has it open is decided in game.js, and in a room of friends by the host.
//
// One pirate has at most one ROOM: p.room = { k: what it is doing, t: since when (seconds), x, y: where on the ground its middle is }.  wait -> open -> on -> close -> nothing
// The sphere is painted pixel by pixel in memory from lists made once (SHELL: which pixels belong to the rim and to the lines, for 24 sizes), so nothing is stretched or blurred and every line stays one pixel wide.
'use strict';
window.ROOM = (() => {
  const { PI, sin, cos, hypot, floor, round, min, max, abs, sqrt, atan2, ceil, exp } = Math, TAU = PI * 2, clamp = (v, a, b) => max(a, min(b, v)), rnd = (n) => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
  // ================= numbers =================
  // R = radius in the world · HIGH = height of the centre above the feet · FLAT = how flat a circle lying on the ground looks
  // on = the gesture (start, middle, end) · grow = seconds the sphere takes to reach its size · calm = seconds until everything has settled · shut = seconds to fold it away, of which pull = the light withdraws, fold = it closes, the rest = the last flash
  const CFG = { R: 240, HIGH: 20, FLAT: .46, on: [.52, .3, .24], grow: .6, calm: 1.8, shut: .6, pull: .15, fold: .33, motes: 64, fps: 24 };
  const SIZES = [5, 10, 16, 24, 34, 46, 60, 76, 93, 111, 129, 147, 164, 180, 194, 206, 216, 224, 230, 234, 238, 240, 243, 246], N = 533, C0 = 266; // the sheet of the sphere is N x N, its centre at C0
  const NEAR = 224; // from this size on it wears the clear veil of the standing sphere
  const nearest = (r) => { let b = SIZES[0]; for (const s of SIZES) if (abs(s - r) < abs(b - r)) b = s; return b; };

  // ================= colours =================
  const INK = (r, g, b, a) => ((round(a * 255) << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const LINE = [0, INK(52, 116, 236, .3), INK(70, 146, 250, .46), INK(104, 188, 255, .6), INK(158, 226, 255, .78), INK(218, 247, 255, .94), INK(255, 255, 255, 1)]; // the lines on the surface, from faint to bright
  const RIM = [INK(38, 98, 226, .86), INK(56, 142, 248, .92), INK(104, 196, 255, .96), INK(176, 236, 255, 1), INK(255, 255, 255, 1)], EDGE = INK(10, 26, 92, .5), HAZE = [0, INK(48, 112, 236, .14), INK(56, 128, 244, .26), INK(76, 156, 252, .42), INK(124, 204, 255, .58)];
  const HEX = { navy: '#0d2170', deep: '#1c4fd0', blue: '#3a8af6', sky: '#68c0ff', pale: '#b4ecff', white: '#ffffff' };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16);

  // ================= the geometry of a sphere =================
  // A net of triangles made of great circles (an icosahedron cut five times), turned so that no corner stands exactly in the middle
  const NET = (() => {
    const f = (1 + sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]], F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const unit = (p) => { const l = hypot(...p); return p.map((v) => v / l); }, turn = ([x, y, z]) => { const a = .31, b = .52, c = .2; [y, z] = [y * cos(a) - z * sin(a), y * sin(a) + z * cos(a)]; [x, z] = [x * cos(b) - z * sin(b), x * sin(b) + z * cos(b)]; return [x * cos(c) - y * sin(c), x * sin(c) + y * cos(c), z]; };
    const key = (p) => p.map((v) => round(v * 500)).join(), P = new Map(), E = new Map(), q = 5, add = (p) => { const u = turn(unit(p)), k = key(u); if (!P.has(k)) P.set(k, u); return k; };
    for (const T of F) { const [a, b, c] = T.map((i) => V[i]), G = []; for (let i = 0; i <= q; i++) for (let j = 0; j <= q - i; j++) G[i * 10 + j] = add([0, 1, 2].map((d) => (a[d] * (q - i - j) + b[d] * i + c[d] * j) / q)); const join = (m, n) => { const k = m < n ? m + '|' + n : n + '|' + m; E.set(k, [P.get(m), P.get(n)]); }; for (let i = 0; i < q; i++) for (let j = 0; j < q - i; j++) { join(G[i * 10 + j], G[i * 10 + 10 + j]); join(G[i * 10 + j], G[i * 10 + j + 1]); join(G[i * 10 + 10 + j], G[i * 10 + j + 1]); } }
    return { dots: [...P.values()], lines: [...E.values()] };
  })();
  // a sphere of one size: the pixels of its rim (where, at which angle, how deep) and those of the net on the side that faces us (where, and which point of the sphere)
  const SHELLS = new Map();
  function shell(r) {
    let S = SHELLS.get(r); if (S) return S; const at = [], an = [], de = [], th = [], deep = min(23, r * .5), lo = max(0, C0 - ceil(r) - 3), hi = C0 + ceil(r) + 3;
    for (let y = lo; y <= hi; y++) for (let x = lo; x <= hi; x++) { const X = x - C0, Y = y - C0, d = r - hypot(X, Y); if (d < -1.5 || d > deep) continue; at.push(y * N + x); an.push(round((atan2(Y, X) / TAU + 1) * 256) & 255); de.push(d); th.push(BAYER[(y & 3) * 4 + (x & 3)]); }
    const seen = new Map(), put = (p, dot) => { if (p[2] < .1) return; const x = C0 + round(p[0] * (r - 2)), y = C0 + round(p[1] * (r - 2)), i = y * N + x, q = seen.get(i); if (q) { q[3] = q[3] || dot; return; } seen.set(i, [p[0], p[1], p[2], dot]); };
    if (r > 24) { for (const [a, b] of NET.lines) { if (a[2] < 0 && b[2] < 0) continue; const n = ceil(hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * r * 1.15); let px = -1, py = -1, L = []; for (let i = 0; i <= n; i++) { const t = i / n, p = [0, 1, 2].map((d) => a[d] + (b[d] - a[d]) * t), l = hypot(...p); L.push(p.map((v) => v / l)); }
        // a line of single pixels: a corner that is there only because of the rounding is left out
        const at2 = (p) => [round(p[0] * (r - 2)), round(p[1] * (r - 2))], Q = []; for (const p of L) { const [x, y] = at2(p); if (x === px && y === py) continue; px = x; py = y; Q.push([p, x, y]); } for (let i = 0; i < Q.length; i++) { if (i && i < Q.length - 1 && abs(Q[i - 1][1] - Q[i + 1][1]) === 1 && abs(Q[i - 1][2] - Q[i + 1][2]) === 1) { Q.splice(i, 1); i--; continue; } } for (const q of Q) put(q[0], 0); }
      for (const p of NET.dots) put(p, 1); }
    const m = seen.size, inOrder = [...seen].sort((a, b) => a[0] - b[0]); S = { r, at: Int32Array.from(at), an: Uint8Array.from(an), de: Float32Array.from(de), th: Float32Array.from(th), li: new Int32Array(m), lx: new Float32Array(m), ly: new Float32Array(m), lz: new Float32Array(m), dot: new Uint8Array(m) }; let k = 0; for (const [i, q] of inOrder) { S.li[k] = i; S.lx[k] = q[0]; S.ly[k] = q[1]; S.lz[k] = q[2]; S.dot[k++] = q[3]; }
    SHELLS.set(r, S); return S;
  }
  // what the sphere does to the ground it covers: one flat colour, a little stronger near the rim, where we look through more of it. Painted once for every size, laid down more or less see-through
  // veil = the same for the standing sphere: a clear blue, and thinner
  // Only a quarter of it is kept, the other three are its mirrors
  const DISCS = new Map();
  function disc(r, veil) {
    let D = DISCS.get(veil ? -r : r); if (D) return D; const n = r + 1, c = document.createElement('canvas'); c.width = c.height = n; const im = new ImageData(n, n), q = new Uint32Array(im.data.buffer), A = veil ? INK(34, 104, 244, .2) : INK(22, 52, 158, .78), B = veil ? INK(30, 96, 240, .3) : INK(16, 42, 146, 1);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = hypot(x, y) / r; if (d >= 1) continue; const k = (d - .66) / .22; q[y * n + x] = k > BAYER[(y & 3) * 4 + (x & 3)] ? B : A; }
    c.getContext('2d').putImageData(im, 0, 0); DISCS.set(veil ? -r : r, c); return c;
  }
  function lay(g, c, x, y) { const n = c.width, m = n - 1; g.drawImage(c, x, y); g.save(); g.translate(x + 1, y); g.scale(-1, 1); g.drawImage(c, 1, 0, m, n, 1, 0, m, n); g.restore(); g.save(); g.translate(x, y + 1); g.scale(1, -1); g.drawImage(c, 0, 1, n, m, 0, 1, n, m); g.translate(1, 0); g.scale(-1, 1); g.drawImage(c, 1, 1, m, m, 1, 1, m, m); g.restore(); }
  // where the sphere cuts the ground: a circle seen from above and ahead, with the marks of an instrument. It lies under everybody
  let floorArt = null;
  function ground() {
    if (floorArt) return floorArt; const w = CFG.R * 2 + 9, h = ceil(CFG.R * 2 * CFG.FLAT) + 9, c = document.createElement('canvas'); c.width = w; c.height = h; const im = new ImageData(w, h), q = new Uint32Array(im.data.buffer), cx = w >> 1, cy = h >> 1, dot = (x, y, v) => { x = round(cx + x); y = round(cy + y); if (x >= 0 && y >= 0 && x < w && y < h) q[y * w + x] = v; };
    const ring = (r, v, gap) => { for (let i = 0; i < 5000; i++) { const a = i / 5000 * TAU; if (gap && gap(a)) continue; dot(cos(a) * r, sin(a) * r * CFG.FLAT, v); } };
    ring(CFG.R - 1, INK(24, 60, 170, .5)); ring(CFG.R - 2, INK(96, 184, 255, .62)); ring(CFG.R - 9, INK(76, 156, 250, .34), (a) => (a * 36 / TAU) % 1 > .72); ring(CFG.R * .66, INK(76, 156, 250, .24), (a) => floor(a * 90 / TAU) % 2); ring(CFG.R * .3, INK(76, 156, 250, .26), (a) => (a * 12 / TAU) % 1 > .8);
    for (let i = 0; i < 108; i++) { const a = i / 108 * TAU, l = i % 9 ? 3 : 9; for (let k = 0; k < l; k += .4) { const r = CFG.R - 10 - k; dot(cos(a) * r, sin(a) * r * CFG.FLAT, INK(96, 184, 255, i % 9 ? .34 : .5)); } }
    c.getContext('2d').putImageData(im, 0, 0); return (floorArt = c);
  }
  // a ball of light, from one pixel to a fist, and a star of four points
  const ORBS = new Map();
  function orb(r) { let c = ORBS.get(r); if (c) return c; const n = r * 2 + 5, m = r + 2; c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), at = (x, y, v) => { g.fillStyle = v; g.fillRect(x, y, 1, 1); }; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const d = hypot(x - m, y - m), e = hypot(x - m + r * .22, y - m + r * .22); if (d > r + 1.35) continue; at(x, y, d > r + .35 ? HEX.deep : e > r * .92 ? HEX.blue : e > r * .72 ? HEX.sky : e > r * .5 ? HEX.pale : HEX.white); } ORBS.set(r, c); return c; }
  const drawOrb = (g, x, y, r) => { r = round(r); if (r < 1) { g.fillStyle = HEX.pale; g.fillRect(round(x), round(y), 1, 1); return; } g.drawImage(orb(min(r, 26)), round(x) - r - 2, round(y) - r - 2); };
  function star(g, x, y, l, w = 1) { x = round(x); y = round(y); for (const [c, k, t] of [[HEX.blue, 1, w], [HEX.pale, .72, w], [HEX.white, .4, w + 1]]) { const n = round(l * k), h = round(l * k * .62), o = t >> 1; g.fillStyle = c; g.fillRect(x - n, y - o, n * 2 + 1, t); g.fillRect(x - o, y - h, t, h * 2 + 1); } }

  // ================= one ROOM =================
  const SHEETS = [], sheet = () => { const s = SHEETS.pop(); if (s) return s; const c = document.createElement('canvas'); c.width = c.height = N; return { c, g: c.getContext('2d', { willReadFrequently: true }) }; }; // canvases are used again: opening and closing a hundred times makes nothing new
  let count = 0;
  // x, y = the place on the ground where it stays · delay = seconds until the sphere comes out of the hand · ok = it may open (a guest waits here for the answer of the host)
  function begin(p, x, y, delay = 0, ok = true) { if (p.room && p.room.k !== 'close') return false; const old = p.room; p.room = { k: 'wait', x: round(x), y: round(y), S: tall(p), t: -delay, ok, seed: (++count * 7.31) % 97, pulses: [], cells: [], next: 0, hand: null, sh: old ? old.sh : sheet(), said: 0, r: 0 }; return true; }
  function end(p) { const q = p.room; if (!q || q.k === 'close') return false; if (q.k === 'wait') { drop(p); return true; } q.from = max(20, size(q)); q.k = 'close'; q.t = 0; return true; }
  function drop(p) { const q = p.room; if (!q) return; if (q.sh) SHEETS.push(q.sh); p.room = null; }
  // it is there already: for whoever arrives later, or comes from another place
  function stand(p, x, y) { drop(p); begin(p, x, y); const q = p.room; q.k = 'on'; q.t = CFG.calm; return q; }
  const open = (p) => !!(p.room && p.room.k !== 'close'), // how far a point of the ground is from the sphere: 0 = inside
    away = (q, x, y) => max(0, hypot(x - q.x, y - q.y) - CFG.R), inside = (p, x = p.x, y = p.y) => !!(p.room && p.room.k !== 'wait' && !away(p.room, x, y)), whole = (p) => !!(p.room && (p.room.k === 'on' || (p.room.k === 'open' && p.room.t >= CFG.grow)));
  // how it grows: at once most of the way, then slower and slower, a touch too far and back. far = the ROOM of a friend: it changes size thirty times a second, not sixty
  const size = (q) => { if (q.k === 'on') return CFG.R; const t = q.far ? floor(q.t * 30) / 30 : q.t; if (q.k === 'open') { const k = clamp(t / CFG.grow, 0, 1), e = 1 - (1 - k) ** 3.4, o = clamp((k - .52) / .48, 0, 1); return max(5, CFG.R * e + 6 * sin(o * PI)); } if (q.k === 'close') { const k = clamp((t - CFG.pull) / CFG.fold, 0, 1), s = clamp(t / CFG.pull, 0, 1); return max(4, (q.from - 3 * sin(s * PI)) * (1 - k ** 2.3)); } return 0; };
  // time passes. near = 0-1, how close it is to the ears
  function tick(p, dt, near) {
    const q = p.room; if (!q) return; const was = q.t; q.t += dt;
    if (q.k === 'wait') { if (!q.said && near > 0) { q.said = 1; SOUND.gather(near, max(.1, -was)); } if (q.t >= 0 && q.ok) { q.k = 'open'; q.t = 0; SOUND.expand(near); if (near > .3) G.shake(2.6 * near); } return; }
    if (q.k === 'open' && q.t >= CFG.calm) { q.k = 'on'; q.t = 0; q.quiet = 1.2 + rnd(q.seed) * 2; }
    if (q.k === 'close') { if (was === 0) SOUND.fold(near); if (q.t >= CFG.shut) drop(p); return; }
    // now and then a pulse runs along the rim, and somewhere on the surface a piece of the net lights up. Never at the same distance from the last one
    for (const L of [q.pulses, q.cells]) for (let i = L.length - 1; i >= 0; i--) if ((L[i].t += dt) > L[i].life) L.splice(i, 1);
    if (q.k !== 'on') return; q.quiet -= dt; q.calmC = (q.calmC ?? .4) - dt;
    if (q.quiet <= 0) { const v = Math.random(); q.quiet = 1.6 + v * v * 6.5; if (q.pulses.length < 3) q.pulses.push({ a: Math.random() * 256, d: Math.random() < .5 ? 1 : -1, v: 62 + Math.random() * 60, t: 0, life: 1.5 + Math.random() * 1.3, pow: .5 + Math.random() * .45 }); if (Math.random() < .35) q.wave = { t: 0, c: point() }; SOUND.detail(near); }
    if (q.wave && (q.wave.t += dt) > 1.7) q.wave = null;
    if (q.calmC <= 0) { q.calmC = .7 + Math.random() * 2.1; if (q.cells.length < 3) q.cells.push({ c: point(), w: .28 + Math.random() * .3, t: 0, life: 1.7 + Math.random() * 1.6 }); }
  }
  // somewhere on the side of the sphere that faces us, but not in front of the pirate
  function point() { const a = Math.random() * TAU, s = .52 + Math.random() * .34; return [cos(a) * s, sin(a) * s, sqrt(1 - s * s)]; }

  // ================= painting the sphere =================
  const film = new ImageData(N, N), px = new Uint32Array(film.data.buffer), FLOW = new Float32Array(256), WIDE = new Float32Array(256);
  const RINGS = [[.9, .35, .13], [-1.15, .5, -.1], [.25, 1.25, .075]]; // three hoops that turn slowly inside the surface: how they lean, and how fast
  // The first of a sorted list of pixels that is not above a row
  const from = (L, row) => { const v = row * N; let a = 0, b = L.length; while (a < b) { const m = (a + b) >> 1; if (L[m] < v) a = m + 1; else b = m; } return a; };
  // top, low = the rows that the camera can see: the others are left out
  // lit = light of the rim (0-1.4) · net = extra light of the whole net · wave = [point, how far it has come (0-2), strength]
  function paint(q, S, now, lit, net, wave, top, low) {
    const r = S.r, t = now + q.seed * 9, small = r < 40; px.fill(0, top * N, low * N);
    for (let a = 0; a < 256; a++) { const b = a / 256 * TAU, hi = max(0, cos(b + 2.36)) ** 3, lo = max(0, cos(b - .8)) ** 5; let v = .3 + .15 * sin(b * 3 + t * .8) + .12 * sin(b * 5 - t * 1.25 + 1) + .08 * sin(b * 11 + t * 2.4) + hi * .42 + lo * .16, w = 7.4 + hi * 8.5 + lo * 4.6 + 1.4 * sin(b * 4 - t * .9);
      for (const u of q.pulses) { const h = u.a + u.d * u.v * u.t, d = ((((a - h) * u.d) % 256) + 384) % 256 - 128, k = min(1, u.t * 4, (u.life - u.t) * 2.5) * u.pow; if (d <= 0 && d > -34) { v += k * (1 + d / 34) * 1.1; w += k * (1 + d / 34) * 5; } else if (d > 0 && d < 4) v += k * (1 - d / 4); }
      FLOW[a] = v * lit; WIDE[a] = max(1, w * (.5 + .5 * lit) * (small ? .4 : 1)); }
    // the haze that lies against the inside of the rim, then the net, the hoops, and the rim itself on top
    const { at, an, de, th } = S, n0 = from(at, top), n = from(at, low); for (let i = n0; i < n; i++) { const d = de[i]; if (d < 1.5) continue; const w = WIDE[an[i]], k = 1 - (d - 1.5) / w; if (k <= 0) continue; const v = k * k * 4.5 * (.55 + .45 * min(1.2, lit)) + th[i] - .5; if (v >= 1) px[at[i]] = HAZE[v > 4 ? 4 : v | 0]; }
    const { li, lx, ly, lz, dot } = S, m = from(li, low), W = wave, cells = q.cells, nc = cells.length;
    for (let i = from(li, top); i < m; i++) { const z = lz[i], x = lx[i], y = ly[i]; let v = net + (z < .4 ? 1.55 : z < .56 ? 1.05 : 0) * lit;
      if (W) { const s = 1 - (x * W[0][0] + y * W[0][1] + z * W[0][2]), d = W[1] - s; if (d > -.05 && d < .5) v += W[2] * (d < 0 ? 1 + d * 20 : 1 - d / .5); }
      for (let j = 0; j < nc; j++) { const c = cells[j], s = 1 - (x * c.c[0] + y * c.c[1] + z * c.c[2]), k = c.t / c.life, reach = c.w * c.w * min(1, k * 3.4); if (s < reach) { const f = k > .62 ? 1 - (k - .62) / .38 : 1, e = s > reach * .8 && k < .3 ? 1.6 : 0; v += (2.1 + e) * f * (1 - s / reach * .45); } }
      if (dot[i]) v += v > .9 ? 1.4 : 0; if (v >= 1) px[li[i]] = LINE[v > 6 ? 6 : v | 0]; }
    if (r > 60) for (let h = 0; h < 3; h++) { const [a, b, s] = RINGS[h], A = a + sin(t * .11 + h) * .18, B = b + t * s, ux = cos(B), uz = -sin(B), vx = sin(A) * sin(B), vy = cos(A), vz = sin(A) * cos(B), R1 = r - 3, k = ceil(R1 * 5.4), from = (h * 1.7 + t * .16) % TAU; let lx1 = 1e9, ly1 = 1e9;
      for (let i = 0; i < k; i++) { const w = i / k * TAU, c = cos(w), d = sin(w), X = ux * c + vx * d, Y = vy * d, Z = uz * c + vz * d, x = round(X * R1), y = round(Y * R1); if (Z < -.02 || (x === lx1 && y === ly1)) continue; lx1 = x; ly1 = y; const mid = X * X + Y * Y; if (mid < .1) continue; const g = ((w - from) % TAU + TAU) % TAU / TAU, v = (mid < .3 ? 1 : 2) + (g > .82 ? 2 * (g - .82) / .18 : 0) * lit; px[(C0 + y) * N + C0 + x] = LINE[min(5, v * min(1, lit + .2)) | 0] || 0; if (i % round(k / 72) === 0 && mid > .3) { const f = 1 - 4 / R1; px[(C0 + round(Y * R1 * f)) * N + C0 + round(X * R1 * f)] = LINE[2]; } } }
    // the marks of an instrument, turning slowly along the rim: short ones, and twelve long ones with a point
    if (r > 90) { const turn = t * .035; for (let i = 0; i < 108; i++) { const a = i / 108 * TAU + turn, c = cos(a), s = sin(a), big = i % 9 === 0, v = FLOW[round((a / TAU % 1 + 1) * 256) & 255], col = LINE[clamp(round(1.6 + v * 2.6 + (big ? 1 : 0)), 1, 5)]; for (let k = 4; k < (big ? 10 : 6.5); k++) px[(C0 + round(s * (r - k))) * N + C0 + round(c * (r - k))] = col; if (big) { const X = C0 + round(c * (r - 14)), Y = C0 + round(s * (r - 14)); for (const [i2, j2] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) px[(Y + j2) * N + X + i2] = col; } } }
    for (let i = n0; i < n; i++) { const d = de[i]; if (d >= 1.5) continue; if (d < -.5) { px[at[i]] = EDGE; continue; } const v = FLOW[an[i]] + (d > .5 ? .12 : 0); px[at[i]] = RIM[v < .24 ? 0 : v < .42 ? 1 : v < .64 ? 2 : v < .98 ? 3 : 4]; }
    const o = C0 - r - 3, w = r * 2 + 7, a = max(o, top); if (min(o + w, low) > a) q.sh.g.putImageData(film, 0, 0, o, a, w, min(o + w, low) - a); q.drawn = r; q.top = top; q.low = low;
  }
  // space bends along the rim: every piece of the picture there is laid down a few pixels out of place, inside it as in a ball of glass, outside it as in hot air. The screen is copied once, for all the ROOMs together
  let COPY = null, copy = null; const BENT = 10;
  function bend(g, x, y, r, V, now, push, q, low) {
    const W = V[2] - BENT, H = V[3] - BENT, lay = (ring, way, n, skip) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, c = cos(a), s = sin(a), v = way * max(0, push * (1 + .55 * sin(a * 4 + now * 1.7 + q.seed) + .35 * sin(a * 7 - now * 2.6)) - skip), dx = round(c * v), dy = round(s * v); if (!dx && !dy) continue; const X = round(x + c * ring - BENT / 2), Y = round(y + s * ring - BENT / 2), sx = X - V[0], sy = Y - V[1]; if (sx < 0 || sy < 0 || sx > W || sy > H || sx + dx < 0 || sy + dy < 0 || sx + dx > W || sy + dy > H) continue; g.drawImage(COPY, sx + dx, sy + dy, BENT, BENT, X, Y, BENT, BENT); } };
    const n = ceil(TAU * r / (BENT - 1)); if (!low) lay(r + 5, 1, n, .6); lay(r - 7, -1, n, 0); // of the ROOM of a friend, only the inside
  }

  // ================= what is drawn, below and above everybody =================
  const tall = (p) => (p.sprite ? (p.sprite.race === 'titan' ? 1.4 : 1) : p.scale || 1);
  const spot = (p, q, r) => { const x = q.x, y = q.y - round(CFG.HIGH * q.S); if (q.k !== 'open' || !q.hand || r > 90) return [x, y]; const k = clamp((r - 6) / 80, 0, 1); return [round(q.hand[0] + (x - q.hand[0]) * k), round(q.hand[1] + (y - q.hand[1]) * k)]; }; // it is born in the hand, and by the time it is a little bigger than the pirate its middle is where it will stay
  const sees = (x, y, r, V) => x + r > V[0] && x - r < V[0] + V[2] && y + r > V[1] && y - r < V[1] + V[3];
  // a ring of pixels on the ground or in the air. gap = share of it that is missing
  let VIEW = [0, 0, 9999, 9999]; // what the camera sees: the rest is not drawn
  function hoop(g, x, y, r, flat, c, w, gap, seed) { const n = max(12, ceil(r * TAU / max(1, w))), x0 = VIEW[0] - 4, y0 = VIEW[1] - 4, x1 = VIEW[0] + VIEW[2] + 4, y1 = VIEW[1] + VIEW[3] + 4; g.fillStyle = c; for (let i = 0; i < n; i++) { if (gap && .62 * rnd(floor(i / 7) + seed) + .38 * rnd(floor(i / 3) * 5 + seed) < gap * .94) continue; const a = i / n * TAU, X = x + cos(a) * r, Y = y + sin(a) * r * flat; if (X < x0 || Y < y0 || X > x1 || Y > y1) continue; g.fillRect(round(X - w / 2), round(Y - w / 2), w, w); } }
  // an orbit leaning around the body: only its far half (back) or its near half. from, to = 0-1 along the ring
  function orbit(g, x, y, rx, ry, lean, back, from, to, c) { const n = ceil(rx * 7); g.fillStyle = c; let X = 1e9, Y = 1e9; for (let i = 0; i < n; i++) { const u = i / n; if (((u - from) % 1 + 1) % 1 > to) continue; const a = u * TAU, d = sin(a); if ((d < 0) !== !!back) continue; const a1 = round(x + cos(a) * rx), b1 = round(y + d * ry + cos(a) * lean); if (a1 === X && b1 === Y) continue; X = a1; Y = b1; g.fillRect(a1, b1, 1, 1); } }
  function under(g, p, now, V, far) {
    if (p.room) p.room.far = far; const q = p.room && p.room.hide > now ? null : p.room, T = now / 1000, m = p.state === 'attack' && p.move, x = round(p.x), y = round(p.y), S = tall(p);
    if (m && m.clip === 'cast:roomon' && p.t < m.wu) { const k = p.t / m.wu, e = 1 - (1 - k) ** 2; // the first signs: a circle draws itself on the ground, two orbits close around the body
      g.fillStyle = 'rgba(20,52,160,.2)'; for (let j = -10; j <= 10; j++) { const w = round(sqrt(max(0, 1 - (j / 10.5) ** 2)) * 24 * e * S); if (w) g.fillRect(x - w, y + j, w * 2, 1); } orbit(g, x, y, 24 * S, 24 * CFG.FLAT * S, 0, 1, T * .6, e, HEX.blue); orbit(g, x, y, 24 * S, 24 * CFG.FLAT * S, 0, 0, T * .6, e, HEX.sky); if (k > .25) { const f = (k - .25) / .75; orbit(g, x, y - 20 * S, 17 * S, 5 * S, 5, 1, -T * 1.3, f * .8, HEX.blue); orbit(g, x, y - 26 * S, 15 * S, 4 * S, -6, 1, T * 1.7, f * .7, HEX.blue); } }
    if (!q || q.k === 'wait') return; const r = nearest(size(q)), [X, Y] = spot(p, q, r); if (!sees(X, Y, r + 170, V)) return; const s = r, a0 = g.globalAlpha, gx = q.x, gy = q.y; VIEW = V;
    // for a moment the other side is all there is: a dark blue nothing with lights in it. Then the world comes back, a little colder
    const deep = q.k === 'open' ? (q.t < .22 ? 1 : clamp(1 - (q.t - .22) / .75, 0, 1)) : 0, calm = q.k === 'close' ? clamp(1 - q.t / (CFG.pull + CFG.fold * .8), 0, 1) : 1; const near = s >= NEAR; if (near) { g.globalAlpha = calm * (1 - round(deep * 8) / 8) * (far ? .62 : 1); lay(g, disc(s, 1), X, Y); } if (deep > .06 || !near) { g.globalAlpha = (near ? .68 * round(deep * 8) / 8 : .22 * calm + .46 * round(deep * 8) / 8) * (far ? .8 : 1); lay(g, disc(s), X, Y); } g.globalAlpha = 1;
    if (deep > .05) for (let i = 0; i < 150; i++) { const a = rnd(i + q.seed) * TAU, d = sqrt(rnd(i * 3 + 5)) * CFG.R * .96; if (d > r - 6 || rnd(i * 7 + 1) > deep * 1.2) continue; const sx = round(X + cos(a) * d), sy = round(Y + sin(a) * d), b = i % 9 === 0; g.fillStyle = b ? HEX.white : i % 3 ? HEX.blue : HEX.pale; g.fillRect(sx, sy, 1, 1); if (b) { g.fillStyle = HEX.sky; g.fillRect(sx - 1, sy, 1, 1); g.fillRect(sx + 1, sy, 1, 1); g.fillRect(sx, sy - 1, 1, 1); g.fillRect(sx, sy + 1, 1, 1); } }
    const flat = CFG.FLAT, u = 0; if (r > CFG.R - 11) { const c = ground(); g.globalAlpha = calm * (q.k === 'open' ? clamp((q.t - .3) / .4, 0, 1) : 1) * (.82 + .18 * sin(T * 1.3 + q.seed)); g.drawImage(c, gx - (c.width >> 1), gy - (c.height >> 1)); } else hoop(g, gx, gy, r * .99, flat, HEX.sky, 1, 0, 0); g.globalAlpha = 1;
    // (of the ROOM of a friend there is one wave where mine has two) the first wave on the ground, faster than the sphere; then a second one, slow, that goes through the whole field
    if (q.k === 'open') { const k = q.t / .62; if (k < 1) { const e = 1 - (1 - k) ** 2.6; hoop(g, gx, gy, 14 + CFG.R * 1.5 * e, flat, HEX.white, 2, .12 + k * .8, 3); if (!far) hoop(g, gx, gy, 6 + CFG.R * 1.42 * e, flat, HEX.sky, 2, .3 + k * .7, 9); } const j = (q.t - .55) / .85; if (j > 0 && j < 1) hoop(g, gx, gy, 12 + (CFG.R - 16) * (1 - (1 - j) ** 1.7), flat, HEX.pale, 1, .1 + j * .55, floor(T * 9)); }
    if (q.k === 'on' && q.wave && q.wave.t < 1.3) { const j = q.wave.t / 1.3; hoop(g, gx, gy, 14 + (CFG.R - 20) * j, flat, HEX.sky, 1, .35 + j * .5, 5); }
    if (q.k === 'close') { const j = clamp((q.t - .04) / .36, 0, 1); if (j < 1) hoop(g, gx, gy, (CFG.R - 6) * (1 - j ** 1.6) + 5, flat, HEX.pale, 2, .2 + j * .3, 7); }
    whirl(g, p, q, T, 1); g.globalAlpha = a0;
  }
  // a thread of light that sometimes turns around the pirate, while they are inside. back = the half behind the body
  function whirl(g, p, q, T, back) { if (q.k !== 'on' || p.away || !inside(p)) return; const w = sin(T * .53 + q.seed) + sin(T * .31 + q.seed * 2), S = tall(p); if (w < .75) return; const k = min(1, (w - .75) * 3); orbit(g, round(p.x), round(p.y - (p.z || 0)) - 16 * S, 17 * S, 5 * S, 4 * sin(T * .4), back, T * .8, .3 * k, back ? HEX.blue : HEX.pale); }

  const youthOf = (q) => (q.k === 'open' ? clamp(1 - q.t / 1.25, 0, 1) : 0), ebbOf = (q) => (q.k === 'close' ? clamp(q.t / CFG.pull, 0, 1) : 0);
  // everybody's spheres, over everything that stands on the ground. L = the pirates, me = the one who is playing
  function over(g, L, now, V, me) {
    let ready = false; for (const p of L) { const q = p.room; if (!q || q.k === 'wait' || q.hide > now) continue; const r = nearest(size(q)); if (r <= 60) continue; const [X, Y] = spot(p, q, r); if (!sees(X, Y, r + 12, V)) continue;
      if (!ready) { if (!COPY || COPY.width !== V[2] || COPY.height !== V[3]) { COPY = document.createElement('canvas'); COPY.width = V[2]; COPY.height = V[3]; copy = COPY.getContext('2d', { alpha: false }); } copy.drawImage(g.canvas, 0, 0); ready = true; } bend(g, X, Y, r, V, now / 1000, q.k === 'close' ? 1.9 * (1 - ebbOf(q)) + (q.t > CFG.pull ? 3 : 0) : 1.9 + 4.5 * youthOf(q), q, p !== me); }
    for (const p of L) sphere(g, p, now, V, p !== me);
  }
  function sphere(g, p, now, V, low) {
    const q = p.room, T = now / 1000; if (!q || q.k === 'wait' || q.hide > now) return; // hidden while it is grown over the island (fruit-ope.js, World Piercer)
    const r = nearest(size(q)), [X, Y] = spot(p, q, r); if (!sees(X, Y, r + 170, V)) return; const s = r, S = shell(s), a0 = g.globalAlpha; VIEW = V;
    const youth = youthOf(q), ebb = ebbOf(q), lit = 1 + youth * .7 - ebb * .35, fold = q.k === 'close' && q.t > CFG.pull;
    // repainted for every picture while it changes size, about twenty-four times a second while it stands: the camera moves in every picture anyway
    const seenTop = clamp(V[1] - Y + C0, 0, N), seenLow = clamp(V[1] + V[3] - Y + C0, 0, N);
    if (q.drawn !== s || now >= q.next || now < q.next - 200 || seenTop < q.top || seenLow > q.low) { q.next = now + (q.k !== 'on' ? (low ? 30 : 0) : 1000 / (low ? CFG.fps * .6 : CFG.fps)); const w = q.k === 'open' ? [[-.45, -.3, .84], q.t / .5 * 1.1, 3.4 * clamp(1.6 - q.t, 0, 1)] : q.wave ? [q.wave.c, q.wave.t / 1.7 * 2.2, 1.9 * (1 - q.wave.t / 1.7)] : null; paint(q, S, T, lit, youth > .3 ? (youth - .3) * 3.6 : fold ? 2.4 : 0, w, max(0, seenTop - 16), min(N, seenLow + 16)); }
    { const o = C0 - q.drawn - 3, w = q.drawn * 2 + 7, a = max(o, seenTop), h = min(o + w, seenLow) - a; if (h > 0) g.drawImage(q.sh.c, o, a, w, h, X - C0 + o, Y - C0 + a, w, h); }
    motes(g, p, q, T, X, Y, r, ebb, fold ? clamp((q.t - CFG.pull) / CFG.fold, 0, 1) : 0); whirl(g, p, q, T, 0);
    if (q.k === 'open') { // the moment itself
      const k = q.t / .42; if (k < 1) { const e = 1 - (1 - k) ** 2.4, R1 = 18 + CFG.R * 1.55 * e; hoop(g, X, Y, R1, 1, HEX.white, k < .3 ? 3 : 2, .05 + k * .85, 1); if (!low) hoop(g, X, Y, R1 * .93, 1, HEX.blue, 1, .35 + k * .6, 4); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd(i + q.seed) * .3, d = 26 + CFG.R * 1.4 * e * (.75 + rnd(i * 3) * .4), l = (10 + 16 * rnd(i + 2)) * (1 - k); g.fillStyle = i % 3 ? HEX.sky : HEX.white; for (let j = 0; j < l; j++) g.fillRect(round(X + cos(a) * (d + j)), round(Y + sin(a) * (d + j)), 1, 1); } }
      if (q.t < .1) { const f = 1 - q.t / .1; drawOrb(g, X, Y, 10 * f + 2); star(g, X, Y, 52 * f + 8, f > .5 ? 3 : 1); } }
    if (q.k === 'close' && q.t > CFG.pull + CFG.fold * .6) { const k = clamp((q.t - CFG.pull - CFG.fold * .6) / (CFG.shut - CFG.pull - CFG.fold * .6), 0, 1), f = sin(min(1, k * 1.25) * PI); drawOrb(g, X, Y, 4 * f); if (k < .8) star(g, X, Y, 26 * f, 1); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + rnd(i), d = 6 + 20 * k * (.5 + rnd(i + 4)); if (rnd(i * 5) < k * .9) continue; g.fillStyle = i % 2 ? HEX.sky : HEX.pale; g.fillRect(round(X + cos(a) * d), round(Y + sin(a) * d), k < .5 ? 2 : 1, k < .5 ? 2 : 1); } }
    g.globalAlpha = a0;
  }
  // Dust of light, slowly on its way. What goes out on one side comes in on the other, so there are always the same few and none is ever made new. It makes way for the pirate who opened the space: who runs through it leaves a wake of short streaks
  function motes(g, p, q, T, X, Y, r, ebb, fold) {
    const L = CFG.R * 2 + 24, vx = p.vx || 0, vy = p.vy || 0, v = hypot(vx, vy), R2 = r - 7, bx = p.x - X, by = p.y - (p.z || 0) - 22 * q.S - Y, here = !p.away;
    for (let i = 0; i < CFG.motes; i++) { const h = rnd(i + q.seed), wrap = (n) => ((n % L) + L) % L - L / 2; let x = wrap(h * L * 7 + T * (3 + 5 * rnd(i + 9)) * (i % 2 ? 1 : -1) + 5 * sin(T * .7 + i)), y = wrap(rnd(i * 3 + q.seed) * L * 5 - T * (3 + 6 * rnd(i * 2))); const far = hypot(x, y); if (far > R2 && !fold) continue; const pull = max(ebb * .12, fold * 1.05); x *= 1 - min(1, pull); y *= 1 - min(1, pull); let near = 0; if (here && !fold) { const u = x - bx, w = y - by, f = hypot(u, w); if (f < 46) { near = 1 - f / 46; const k = near * near * 24 / (f || 1); x += u * k; y += w * k; } } if (X + x < VIEW[0] - 9 || Y + y < VIEW[1] - 9 || X + x > VIEW[0] + VIEW[2] + 9 || Y + y > VIEW[1] + VIEW[3] + 9) continue;
      const tw = sin(T * (1.4 + rnd(i) * 1.8) + i * 2.1); if (tw < -.55) continue; const big = i % 5 === 0 && tw > .2, a = round(X + x), b = round(Y + y); g.fillStyle = far > R2 - 14 || tw < 0 ? HEX.blue : i % 3 ? HEX.sky : HEX.pale;
      if (near && v > 60) { const n = round(min(8, v / 14) * near + 1); for (let j = 1; j <= n; j++) g.fillRect(round(a - vx / v * j), round(b - vy / v * j), 1, 1); g.fillStyle = HEX.pale; }
      if (big) { g.fillRect(a - 1, b, 3, 1); g.fillRect(a, b - 1, 1, 3); g.fillStyle = HEX.white; g.fillRect(a, b, 1, 1); } else g.fillRect(a, b, 1, 1); }
  }
  // the light in the hand, during the gestures. h = the middle of the open palm, from the feet · off = the short one that folds it away
  function gesture(g, p, h, now, off, V) {
    const m = p.move, T = now / 1000, X = p.x + h[0], Y = p.y + h[1], S = tall(p), q = p.room; if (q && q.k === 'wait') q.hand = [X, Y];
    if (!off) { const k = p.t / m.wu; if (k >= 1 && !(q && q.k === 'wait')) { if (p.t < m.wu + m.act) { const f = 1 - (p.t - m.wu) / m.act; for (let i = 0; i < 6; i++) { const a = T * 5 + i / 6 * TAU, d = 5 + 5 * f; g.fillStyle = i % 2 ? HEX.sky : HEX.pale; if (rnd(i + floor(T * 12)) < f) g.fillRect(round(X + cos(a) * d), round(Y + sin(a) * d * .7), 1, 1); } } return; }
      const e = clamp(k, 0, 1); if (e > .12 && window.QUAKE) QUAKE.lens(g, X, Y, 9 + 9 * e, 0, PI, [V[0], V[1]], (1 + 1.6 * e) * (sin(T * 21) > 0 ? 1 : .5), 7, 1);
      for (let i = 0; i < 18; i++) { const c = (e * 2.2 + rnd(i * 3)) % 1, on = i / 18 < e * 1.3; if (!on) continue; const d = (1 - c) * (14 + 20 * e) * (.6 + .6 * rnd(i)) + 2, a = rnd(i * 7) * TAU + c * 3.6; g.fillStyle = c > .7 ? HEX.white : c > .35 ? HEX.pale : HEX.blue; const x = round(X + cos(a) * d), y = round(Y + sin(a) * d * .8); g.fillRect(x, y, 1, 1); if (c > .25 && i % 3) { g.fillStyle = HEX.blue; g.fillRect(round(X + cos(a - .22) * (d + 2)), round(Y + sin(a - .22) * (d + 2) * .8), 1, 1); } }
      if (e > .3) { const f = (e - .3) / .7; orbit(g, X, Y, 9 + 3 * f, 3, 3, 0, T * 2.1, f, HEX.sky); orbit(g, X, Y, 8 + 3 * f, 3.4, -4, 0, -T * 2.7, f, HEX.pale); drawOrb(g, X, Y, 1 + 5 * f + (sin(T * 34) > 0 ? .5 : 0)); if (f > .55) star(g, X, Y, 6 + 14 * (f - .55), 1); orbit(g, p.x, p.y - 20 * S, 17 * S, 5 * S, 5, 0, -T * 1.3, f * .8, HEX.sky); orbit(g, p.x, p.y - 26 * S, 15 * S, 4 * S, -6, 0, T * 1.7, f * .7, HEX.sky); } return; }
    if (q && q.t < .32) { const e = clamp(q.t / .32, 0, 1); for (let i = 0; i < 10; i++) { const c = (e * 1.6 + rnd(i * 3)) % 1, d = (1 - c) * 22 + 1, a = rnd(i * 7) * TAU + c * 3; g.fillStyle = c > .6 ? HEX.pale : HEX.sky; g.fillRect(round(X + cos(a) * d), round(Y + sin(a) * d * .8), 1, 1); } }
  }

  // ================= sounds =================
  // All made here, without files. The hum is one for the whole game, however many ROOMs are open: it follows the closest one and goes out with the last
  document.addEventListener('visibilitychange', () => { if (document.hidden) SOUND.hum(0); });
  let G = null; const SOUND = (() => {
    let hum = null; const on = () => G && G.on() && G.ac(), osc = (A, type, f0, f1, t, d, vol, dest = A.destination, late = .01) => { const o = A.createOscillator(), g = A.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(max(18, f1), t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + max(.005, d * late)); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(dest); o.start(t); o.stop(t + d + .02); };
    return {
      gather(n, d) { const A = on(); if (!A || n <= 0) return; const t = A.currentTime; osc(A, 'sine', 46, 82, t, d + .06, .13 * n, undefined, .85); osc(A, 'triangle', 220, 660, t, d + .04, .028 * n, undefined, .9); osc(A, 'sine', 331, 1320, t + d * .3, d * .72, .022 * n, undefined, .9); G.noise(d, .02 * n, 700); for (let i = 0; i < 4; i++) osc(A, 'sine', 1180 * 1.19 ** i, 1180 * 1.19 ** i, t + d * (.36 + i * .15), .16, .016 * n); },
      expand(n) { const A = on(); if (!A || n <= 0) return; const t = A.currentTime; osc(A, 'sine', 128, 34, t, .75, .2 * n); osc(A, 'triangle', 300, 1500, t, .3, .035 * n, undefined, .5); G.noise(.42, .09 * n, 520); G.noise(.3, .05 * n, 2600, .04); [784, 1175, 1568, 2349].forEach((f, i) => osc(A, 'sine', f, f, t + .16 + i * .045, .9 - i * .1, .024 * n)); osc(A, 'triangle', 587, 587, t + .52, .5, .034 * n); osc(A, 'sine', 880, 880, t + .52, .8, .03 * n); },
      fold(n) { const A = on(); if (!A || n <= 0) return; const t = A.currentTime; osc(A, 'triangle', 1040, 160, t, .4, .04 * n); osc(A, 'sine', 420, 52, t + .02, .42, .1 * n); G.noise(.3, .035 * n, 1500); G.noise(.09, .06 * n, 420, .4); osc(A, 'sine', 988, 988, t + .43, .3, .026 * n); osc(A, 'sine', 659, 659, t + .43, .42, .03 * n); },
      detail(n) { const A = on(); if (!A || n <= .2) return; const t = A.currentTime, f = [1318, 1568, 1760, 2093][floor(Math.random() * 4)]; osc(A, 'sine', f, f * 1.01, t, .5, .0055 * n); osc(A, 'sine', f * 1.5, f * 1.5, t + .09, .4, .0035 * n); },
      // v = 0-1: how loud the hum should be now. 0 = it goes out, and what made it is thrown away
      hum(v) {
        const A = on(); if (!A) { if (hum) { try { hum.all.forEach((o) => o.stop()); } catch (e) {} hum = null; } return; } const t = A.currentTime;
        if (v <= 0) { if (hum) { const h = hum; hum = null; h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(0, t, .07); h.all.forEach((o) => o.stop(t + .5)); h.all[0].onended = () => { try { h.g.disconnect(); } catch (e) {} }; } return; }
        if (!hum) { const g = A.createGain(), f = A.createBiquadFilter(), all = [], add = (type, fr, vol, to = f) => { const o = A.createOscillator(), a = A.createGain(); o.type = type; o.frequency.value = fr; a.gain.value = vol; o.connect(a).connect(to); o.start(); all.push(o); return a; }; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 420; f.connect(g).connect(A.destination); add('sine', 65.4, .5); add('sine', 65.9, .4); add('triangle', 130.8, .12); add('sine', 196.6, .08); add('sine', .13, 70, f.frequency); hum = { g, all, v: 0 }; }
        if (abs(hum.v - v) > .04) { hum.v = v; hum.g.gain.setTargetAtTime(.02 * v, t, .35); }
      }, get humming() { return !!hum; } };
  })();
  // once in every step, for everybody at once. L = [[pirate, how loud it is 0-1, how loud its hum is 0-1], …]
  function step(L, dt) { let loud = 0; for (const [p, near, hum] of L) { if (!p.room) continue; tick(p, dt, near); if (p.room && (p.room.k === 'on' || (p.room.k === 'open' && p.room.t > .5))) loud = max(loud, hum); } SOUND.hum(document.hidden ? 0 : loud); }
  // everything it paints with, a little at a time, before it is needed the first time
  function* prep() { for (const r of SIZES) { shell(r); yield; disc(r); if (r >= NEAR) disc(r, 1); yield; } ground(); yield; for (let r = 1; r <= 20; r++) orb(r); ready = true; }
  let ready = false, job = null; const warm = (ms = 3) => { if (ready) return; job = job || prep(); const t = performance.now(); while (!ready && performance.now() - t < ms) if (job.next().done) break; };
  const MOVES = { 'cast:roomon': 1 };
  return { CFG, MOVES, begin, end, drop, stand, open, away, inside, whole, size, step, under, over, gesture, warm, init: (g) => { G = g; }, SOUND, tick: () => {}, get ready() { return ready; }, get spare() { return SHEETS.length; }, _: { shell, disc, paint, bend, motes, spot, SHELLS, SHEETS } };
})();
