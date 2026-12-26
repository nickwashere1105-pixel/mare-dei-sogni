// Mare dei Sogni — Gear 5 on big pixels (one cell = 2x2 pixels).
// nika.js decides every pose, moment and rule, and its brushes paint every part at the size it needs. Here is the paper of half the size they paint on (half), and the parts that are too small to be painted by a formula: face, trunk, shoes, weapons, drawn cell by cell, and the giant fist.
'use strict';
window.NIKAART = (() => {
  const R = Math.round, F = Math.floor, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), INK = '#16110d', mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---------- the paper: as big as the picture, with a quarter of the pixels. What fn paints on it is laid over the picture, every pixel twice as wide and high ----------
  // the coordinates of fn are the world's, divided by two. A paper inside another (what flies above everybody) is a second sheet
  const PAPERS = []; let deep = 0;
  function half(g, fn) {
    if (g.flush) g.flush(); const raw = g.ctx || g, w = Math.ceil(raw.canvas.width / 2), h = Math.ceil(raw.canvas.height / 2); let q = PAPERS[deep]; if (!q || q.canvas.width !== w || q.canvas.height !== h) q = PAPERS[deep] = mk(w, h).getContext('2d');
    const m = raw.getTransform(); q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, w, h); q.setTransform(m.a, m.b, m.c, m.d, R(m.e / 2), R(m.f / 2)); q.imageSmoothingEnabled = false;
    deep++; const p = PX.pen(q); try { fn(p); } finally { p.flush(); deep--; } raw.save(); raw.setTransform(1, 0, 0, 1, 0, 0); raw.imageSmoothingEnabled = false; raw.drawImage(q.canvas, 0, 0, w, h, 0, 0, w * 2, h * 2); raw.restore();
  }
  // a pose of nika.js (points and sizes in pixels) for the paper
  const P2 = (h) => h && { x: h.x / 2, y: h.y / 2, z: h.z / 2 }, L2 = (L) => L && L.map(([x, y]) => [x / 2, y / 2]), A2 = (e) => e && { ...e, h: P2(e.h), ...(typeof e.n === 'number' ? { n: e.n / 2 } : {}), ...(e.s != null ? { s: e.s / 2 } : {}), ...(e.via ? { via: e.via.map((v) => v / 2) } : {}) };
  function pose(F) { const o = { ...F, hz: F.hz / 2, hx: (F.hx || 0) / 2, sh: F.sh / 2, bend: (F.bend || 0) / 2, z: (F.z || 0) / 2, hd: { ...F.hd, x: F.hd.x / 2, z: F.hd.z / 2 }, R: A2(F.R), L: A2(F.L), fR: P2(F.fR), fL: P2(F.fL) }; for (const n of ['nR', 'nL']) if (F[n]) o[n] = F[n] / 2; for (const n of ['vR', 'vL']) if (F[n]) o[n] = L2(F[n]); if (F.fists) o.fists = F.fists.map(A2); if (F.say) o.say = [F.say[0], F.say[1], F.say[2] / 2, F.say[3] / 2]; if (F.trail) o.trail = [F.trail[0], F.trail[1] / 2]; if (F.spear) o.spear = [F.spear[0] / 2, F.spear[1] / 2, F.spear[2]]; return o; }
  const measures = (g) => { const o = { ...g }; for (const n of ['G', 'S', 'W', 'H', 'leg', 'hw', 'hh', 'arm', 'n', 'mid']) o[n] = g[n] / 2; if (g.G < 1.8) { o.hw *= 1.1; o.hh *= 1.34; o.W *= 1.16; } return o; }; // a small head on long limbs
  const pirate = (p) => ({ x: p.x / 2, y: p.y / 2, z: (p.z || 0) / 2, vx: (p.vx || 0) / 2, vy: (p.vy || 0) / 2, zv: (p.zv || 0) / 2, flame: p.flame, get nc() { return p.nc; }, set nc(v) { p.nc = v; } });

  // ---------- a picture with a quarter of the pixels: of every four the one that is seen most ----------
  // the pictures come from PX.parts, which paints them again on the same sheets in every frame: so this is done anew every time (they are 48x64)
  const FEW = new WeakMap();
  function fewer(c) { let q = FEW.get(c); const w = c.width >> 1, h = c.height >> 1, s = new Int32Array(c.getContext('2d').getImageData(0, 0, w * 2, h * 2).data.buffer), g = (q || (q = mk(w, h))).getContext('2d'), im = g.createImageData(w, h), d = new Int32Array(im.data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * 2 * w * 2 + x * 2, v = [s[k], s[k + 1], s[k + w * 2], s[k + w * 2 + 1]].filter((e) => (e >>> 24) > 120); if (v.length < 2) continue; const n = (e) => v.filter((u) => u === e).length; d[y * w + x] = v.reduce((m, e) => (n(e) > n(m) ? e : m)); } g.putImageData(im, 0, 0); FEW.set(c, q); return q; }

  // ---------- the face, eight or nine cells wide. It can be squashed and stretched: eyes and mouth keep their size and only change place ----------
  const FACES = new PX.Shelf(400), RED = '#c8324c', TEETH = '#ffffff';
  // eyes: i ink, w white, p the red pupil, s skin (a heavy lid), . nothing. The first one is the left eye; the right one is its mirror
  const EYES = { ring: ['wpw', 'wpw'], big: ['www', 'wiw'], shut: ['.i.', 'i.i'], hurt: ['i..', '.ii'], dizzy: ['iwi', 'wiw'], half: ['iii', 'wpw'], fierce: ['iw.', 'wpw'] };
  const LOOK = { blank: ['void', 'void'], grin: ['ring', 'grin'], joy: ['shut', 'grin'], laugh: ['shut', 'open'], wow: ['big', 'oh'], hurt: ['hurt', 'wave'], dizzy: ['dizzy', 'wave'], strain: ['fierce', 'grit'], bleh: ['ring', 'tongue'], calm: ['none', 'smile'], tired: ['half', 'wave'], fierce: ['fierce', 'grin'] };
  function head(w, h, view, ex, C) {
    const cap = C.hairKind !== 'bald' && C.hairKind !== 'mohawk' && h > 6, key = [w, h, view, ex, cap, C.key].join('|'); let c = FACES.get(key); if (c) return c; const P = 3, sk = C.skin, dk = C.tone(sk, -.22), side = view === 'side', g = (c = mk(w + P * 2, h + P * 2)).getContext('2d'), px = (x, y, q, l = 1) => { if (!q) return; g.fillStyle = q; g.fillRect(P + x, P + y, l, 1); };
    const on = (x, y) => { const u = Math.abs((x + .5 - w / 2) / (w / 2)), v = (y + .5 - h / 2) / (h / 2); return u ** 2.7 + Math.abs(v) ** (v > 0 ? 2.5 : 2.8) <= 1.02; };
    // ears, or the fins of the people of the sea
    const er = R(h * .52), ears = side ? [] : [[-1, -1], [w, 1]]; for (const [x, s] of ears) { if (C.race === 'tide') { for (const [d, l] of [[-1, 2], [1, 2]]) for (let i = 0; i < l; i++) { px(x + s * i, er + d, i ? C.acc : sk); } px(x, er, sk); px(x + s * 2, er - 2, INK); px(x + s * 2, er, INK); px(x + s * 2, er + 2, INK); } else { px(x, er, dk); px(x + s, er, INK); px(x, er - 1, INK); px(x, er + 1, INK); } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on(x + a, y + b) && !(ears.length && y === er && a) && !(cap && y < h * .34)) px(x + a, y + b, INK); // no line under the hair
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) px(x, y, y > h - 1.6 || (side ? x < 1 : x > w - 1.6) ? dk : sk);
    FACES.set(key, c); if (view === 'back') return c;
    const [E, M] = LOOK[ex] || LOOK.grin, ey = Math.max(2, R(h * .44)), my = Math.min(h - 2, Math.max(ey + 2, R(h * .7))), at = side ? [R(w * .74 - 1.5)] : [R(w * .28 - 1.5), R(w * .72 - 1.5)], m0 = side ? R(w * .48) : R(w * .5 - Math.max(2, w * .32)), m1 = side ? w - 1 : w - 1 - m0, ink = { i: INK, w: '#ffffff', p: C.eye, s: sk };
    if (side) { px(R(w * .3), er, dk); px(R(w * .3), er + 1, INK); if (C.race === 'tide') { px(R(w * .3) - 1, er - 1, C.acc); px(R(w * .3) - 2, er - 2, C.acc); px(R(w * .3) - 1, er + 1, C.acc); } px(w, my - 2, sk); px(w + 1, my - 2, INK); px(w, my - 3, INK); px(w, my - 1, INK); }
    if (C.beard === 'full' || C.beard === 'goatee' || C.beard === 'sideburns') { const full = C.beard === 'full', a = C.beard === 'goatee' ? R((m0 + m1) / 2) - 1 : full ? (side ? R(w * .4) : 0) : 0; if (C.beard === 'sideburns') { for (const x of side ? [R(w * .42)] : [0, w - 1]) for (let y = er; y < h - 1; y++) px(x, y, C.hair); } else for (let y = full ? er + 1 : my + 1; y < h + 2; y++) for (let x = a; x <= (full ? w - 1 : a + 2); x++) { const e = y - (h - 1); if (e > 0 && (x < a + e || x > (full ? w - 1 : a + 2) - e)) continue; px(x, y, (x + y) % 3 ? C.hair : C.tone(C.hair, -.25)); if (e > 0) { px(x, y + 1, INK); } } }
    if (E === 'none') { for (let y = 1; y < my - 1; y++) for (let x = side ? R(w * .4) : 0; x < w; x++) if (on(x, y)) px(x, y, C.tone(sk, -.42)); } else if (E !== 'void') at.forEach((x0, n) => { const A = EYES[E], f = !side && n; A.forEach((r, j) => { for (let i = 0; i < 3; i++) px(x0 + i, ey + 1 - A.length + j, ink[r[f ? 2 - i : i]]); }); if (C.fem && E === 'ring') px(side || n ? x0 + 3 : x0 - 1, ey, INK); });
    const L = m1 - m0 + 1, mid = R((m0 + m1) / 2);
    if (M === 'grin' || M === 'grit') { px(m0 - 1, my - 1, INK); if (!side) px(m1 + 1, my - 1, INK); px(m0, my, TEETH, L); px(m0 + 1, my + 1, TEETH, L - 2); px(m0 - 1, my, INK); if (!side) px(m1 + 1, my, INK); px(m0, my + 1, INK); px(m1, my + 1, INK); if (M === 'grit') for (let x = m0 + 1; x < m1; x += 2) { px(x, my, '#8a7fa8'); px(x, my + 1, '#8a7fa8'); } }
    if (M === 'open') { px(m0 - 1, my - 1, INK); if (!side) px(m1 + 1, my - 1, INK); px(m0, my - 1, TEETH, L); px(m0 - 1, my, INK); if (!side) px(m1 + 1, my, INK); px(m0, my, RED, L); px(m0, my + 1, INK); px(m1, my + 1, INK); px(m0 + 1, my + 1, '#7a1830', L - 2); }
    if (M === 'oh') { px(mid - 1, my - 1, INK, 3); px(mid - 1, my, INK); px(mid, my, RED); px(mid + 1, my, INK); px(mid - 1, my + 1, INK, 3); }
    if (M === 'wave') for (let x = m0; x <= m1; x++) px(x, my + ((x - m0) % 2 ? 0 : 1), INK);
    if (M === 'tongue') { px(m0, my, INK, L); px(mid, my + 1, RED, 2); px(mid, my + 2, RED, 2); px(mid - 1, my + 1, INK); px(mid + 2, my + 1, INK); px(mid, my + 3, INK, 2); }
    if (M === 'smile') { px(m0 + 1, my, INK, L - 2); px(m0, my - 1, INK); px(m1, my - 1, INK); }
    if ((C.beard === 'mustache' || C.beard === 'full') && M !== 'oh') { px(m0, my - 1, C.hair, L); px(m0 - 1, my, C.hair); if (!side) px(m1 + 1, my, C.hair); }
    if (C.scar === 'eye') { px(at[0] + 1, ey - 2, '#a8584a'); px(at[0] + 1, ey + 1, '#a8584a'); } if (C.scar === 'cheek') px(side ? at[0] - 1 : w - 2, ey + 2, '#a8584a', 2); if (C.scar === 'cross') { px(mid - 1, ey, '#a8584a'); px(mid, ey + 1, '#a8584a'); }
    if (C.race === 'oni' && (M === 'grin' || M === 'grit')) { px(m1 - 1, my - 1, TEETH); if (!side) px(m0 + 1, my - 1, TEETH); }
    return c;
  }

  // ---------- the trunk: soft shoulders, a waist, the clothes blown open, the wide sash ----------
  // spine(v) = where the middle is at height v (0 hips, 1 neck), y0 = the hips
  function trunk(g, spine, y0, W, H, view, C, c) {
    const side = view === 'side', back = view === 'back', h = Math.max(2, R(H)), fem = C.fem, T = C.tone, sk = [C.skin, T(C.skin, -.22), T(C.skin, -.42)], cl = [C.cloth, T(C.cloth, -.22), T(C.cloth, -.42)], st = C.stripes && C.k < .5 && [C.stripes, T(C.stripes, -.22), T(C.stripes, -.42)], bd = C.band && [C.band, T(C.band, -.22)], rows = [];
    for (let j = 0; j < h; j++) { const v = h > 1 ? 1 - j / (h - 1) : 1, w = Math.max(2, R(W * (v > .85 ? .9 : fem ? (v > .6 ? .94 : v > .25 ? .72 : .9) : v > .55 ? 1.04 : v > .4 ? .94 : v > .2 ? .84 : 1))), x0 = R(spine(v) - w / 2); rows.push([x0, y0 - h + j, w, v, j]); }
    g.fillStyle = INK; for (const [x, y, w] of rows) { g.fillRect(x - 1, y, w + 2, 1); } g.fillRect(rows[0][0], rows[0][1] - 1, rows[0][2], 1);
    for (const [x, y, w, v, j] of rows) for (let i = 0; i < w; i++) {
      const n = w > 1 ? (i / (w - 1)) * 2 - 1 : 0, f = side ? n * c : n, dark = side ? (f < -.6 ? 1 : 0) : n > .7 ? 1 : 0, op = C.k > .5 ? Math.max(C.open, .72) : C.open, gap = side ? 1 - 1.15 * op * (.5 + .5 * v) : .12 + .6 * op * (.45 + .55 * v), open = !back && (side ? f > gap : Math.abs(n) < gap); let q;
      if (C.bare || open) { q = sk[dark]; if (C.band && fem && v > .5 && v < .85) q = bd[dark]; }
      else { const K = st && j % 2 ? st : cl; q = K[dark]; if (C.mark && !back && (side ? f - 2 / w < gap : Math.abs(n) - 2 / w < gap)) q = C.mark; else if (!C.mark && !back && w > 6 && !side && n - 2 / w < gap && n > 0) q = K[1]; if (back && Math.abs(n) < .15 && v < .8) q = K[1]; }
      g.fillStyle = q; g.fillRect(x + i, y, 1, 1); }
    // the sash
    const [x, , w] = rows[h - 1], a = [C.acc, T(C.acc, -.3), T(C.acc, .3)]; g.fillStyle = INK; g.fillRect(x - 1, y0 - 1, w + 2, 3); g.fillStyle = a[0]; g.fillRect(x, y0 - 1, w, 2); g.fillStyle = a[1]; g.fillRect(x, y0, w, 1); g.fillStyle = a[2]; g.fillRect(x + 1, y0 - 1, Math.max(1, w >> 1), 1);
  }
  // round cartoon shoes. d = which way they point, tip = how far the toes are up
  function shoe(g, x, y, d, z, C, view, tip = 0) { x = R(x); y = R(y); const w = Math.max(3, R((view === 'side' ? 8.4 : 6.4) * z)), h = Math.max(2, R(4.4 * z)), x0 = view === 'side' ? (d > 0 ? x - 1 : x - w + 2) : x - (w >> 1), up = tip > .4 ? 1 : 0, hi = C.tone(C.shoe, .3), lo = C.sole || C.tone(C.shoe, -.3); for (let i = -1; i <= w; i++) { const toe = view === 'side' && (d > 0 ? i > w - 3 : i < 2) ? up : 0, e = i < 0 || i >= w; g.fillStyle = INK; g.fillRect(x0 + i, y - h - toe + (e ? 1 : -1), 1, h + (e ? -1 : 2)); if (e) continue; for (let j = 0; j < h; j++) { g.fillStyle = j === h - 1 ? lo : j === 0 && i > 0 && i < w - 1 ? hi : C.shoe; g.fillRect(x0 + i, y - h + j - toe, 1, 1); } } }

  // a wing: four long feathers in a fan, the lowest one behind. The same measures as BOUND.feathers
  function wing(g, x, y, q, [main, hi, lo, len], G, now, k = 1, lift = 0) {
    const beat = Math.sin(now / 420) * .1 + lift * .35, F5 = []; for (let i = 3; i >= 0; i--) { const a = -.6 + i * .36 - beat, l = len * G * k * (.95 - i * .16); F5.push([Math.cos(a) * q, Math.sin(a), l]); }
    const row = (dx, dy, l, col, w, from) => { for (let j = from; j <= l; j++) { const t = j / l, d = w; g.fillStyle = col; g.fillRect(R(x + dx * j - d / 2), R(y + dy * j + t * t * 2 - d / 2), d, d); } };
    for (const [dx, dy, l] of F5) row(dx, dy, l + 1, INK, 4, 0); for (const [dx, dy, l] of F5) { row(dx, dy, l, lo, 2, 0); row(dx, dy - .02, l - 1, hi, 1, 0); } const [dx, dy, l] = F5[3]; row(dx, dy, l * .7, main, 1, 2);
  }

  // ---------- hair: one black line around the whole head of it, every lock with its own light and shade, no black inside ----------
  // L = the locks of nika.js (points along a curve), D = their thickness at a point, front = the fringe, which lies on the forehead
  const HAIRLOW = (C) => (C.k > .5 ? '#aaa0d2' : C.tone(C.hair, -.3));
  function locks(g, L, D, C, front) {
    const lo = HAIRLOW(C), dot = (x, y, d, c) => { d = Math.max(1, R(d)); const X = R(x - d / 2), Y = R(y - d / 2); if (d < 3) { g.fillStyle = c; g.fillRect(X, Y, d, d); } else oval(g, X, Y, d, d, c, 2); };
    if (!front) for (const l of L) for (const p of l.C) dot(p[0], p[1], D(l, p[2]) + 2, INK);
    for (const l of L) for (const p of l.C) dot(p[0], p[1] + (front ? 1 : 0), D(l, p[2]), lo); // the whole of it first, then the light: no line between two locks
    for (const l of L) for (const p of l.C) { const d = D(l, p[2]); if (d > 1.6) dot(p[0] - (front ? 0 : .5), p[1] - (front ? 0 : l.fat ? 1.2 : .5), d - (front ? 0 : l.fat ? 2 : .9), C.hair); }
    if (!front) for (const l of L) if (l.sharp && l.o < -.2) for (const p of l.C) { if (p[2] > .5) break; const d = D(l, p[2]), s = p[0] < L[0].C[0][0] + 1 ? -1 : 1; g.fillStyle = lo; g.fillRect(R(p[0] + s * d * .1), R(p[1] + d * .42), 1, 1); } // where one lock leaves the next
  }

  // the cloud: one white flame around the shoulders, with tongues that point outwards. B = [x, y, thickness] along it
  function blaze(g, B, cx, cy, G, t, wild) {
    const n = B.length, put = (x, y, d, c) => { d = Math.max(1, R(d)); const X = R(x - d / 2), Y = R(y - d / 2); if (d < 3) { g.fillStyle = c; g.fillRect(X, Y, d, d); } else oval(g, X, Y, d, d, c, 2); }, T = [];
    B.forEach(([x, y, d], i) => { if (i % 4 !== 2 || i < 4 || i > n - 5) return; const [ax, ay] = B[Math.max(0, i - 1)], [bx, by] = B[Math.min(n - 1, i + 1)], l = Math.hypot(bx - ax, by - ay) || 1; let nx = (by - ay) / l, ny = -(bx - ax) / l; if (nx * (x - cx) + ny * (y - cy) < 0) { nx = -nx; ny = -ny; } const h = (7.4 + 1.8 * Math.sin(t * 4 - i * .7) + wild * 3) * G, w = i < n / 2 ? 1 : -1, s = -(bx - ax) / l * w, q = -(by - ay) / l * w;  for (let k = 0; k <= 1; k += .16) T.push([x + nx * (d * .3 + h * k) - s * h * k * k * .8, y + ny * (d * .3 + h * k) - q * h * k * k * .8, d * .86 * (1 - k)]); });
    for (const [x, y, d] of B) if (d > 2) put(x, y + 1, d * .84, '#d3d0ea'); for (const [x, y, d] of T) if (d > 1.2) put(x, y, d, '#ffffff'); for (const [x, y, d] of B) if (d > 2) put(x, y, d * .84, '#ffffff');
  }

  // ---------- the face of a cartoon: eyes and mouth are laid over head and hair, and may be bigger than the head ----------
  // x, y = the middle of the head, w, h = its size now (squashed or stretched), t = seconds
  const oval = (g, x, y, w, h, c, k = 2.4) => { g.fillStyle = c; for (let j = 0; j < h; j++) { const v = Math.abs((j + .5 - h / 2) / (h / 2)), l = Math.max(1, R(w * (1 - v ** k) ** (1 / k))) , m = Math.min((w - l) & 1 ? l + 1 : l, w > 2 && h > 3 && (j === 0 || j === h - 1) ? w - 2 : w); g.fillRect(x + ((w - Math.min(w, m)) >> 1), y + j, Math.min(w, m), 1); } };
  const DARK0 = '#6a1428', eye = (g, x, y, w, h, c) => { oval(g, x - 1, y - 1, w + 2, h + 2, INK); oval(g, x, y, w, h, c); };
  function face(g, X, Y, w, h, view, ex, C, c, t) {
    if (view === 'back') return; X = R(X); Y = R(Y); const side = view === 'side', sk = C.skin, W = '#ffffff', px = (x, y, l, k, q) => { g.fillStyle = q; g.fillRect(x, y, l, k); }, jit = F(t * 22) % 2;
    const pop = ex === 'wow' || ex === 'dizzy'; let ew = pop ? 5 : clamp(R(w * .3), 2, 6), eh = clamp(R(h * .26), 2, 9), ty = R(Y - h * .17); if (ex === 'wow') { ew = 6; eh = 9 + jit; ty = R(Y - 6); } if (ex === 'dizzy') { eh = 5; ty = R(Y - 3); }
    if (side) { const e = X - c * R(w * .4), y = Y - 1, b = c > 0 ? e - 1 : e; px(e - c * (c > 0 ? 2 : 2), y, 1, 2, INK); px(b, y - 1, 2, 1, INK); px(b, y + 3, 2, 1, INK); px(b, y, 2, 3, sk); px(e, y + 1, 1, 1, C.tone(sk, -.4)); }
    // where the locks part on the forehead you see skin, and the parting runs up towards the crown
    if (!pop && h > 8 && C.hairKind !== 'bald' && C.hairKind !== 'mohawk') { const lo = HAIRLOW(C); for (const [e, d] of side ? [[X + c * 2, c]] : [[X - 2, -1], [X + 3, 1]]) { px(Math.min(e, e - d), ty - 2, 2, 1, sk); px(e - d, ty - 3, 1, 1, C.tone(sk, -.22)); px(e - d, ty - 4, 1, 1, lo); px(e - d * (side ? 3 : 2), ty - 5, side ? 2 : 1, 1, lo); if (side) px(e - d * 5, ty - 6, 2, 1, lo); else px(e - d * 2, ty - 6, 1, 1, lo); } }
    // the two eyes touch each other. From the side the far one looks over the nose
    const E = side ? [[c > 0 ? X + R(w * .5) - 2 : X - R(w * .5) - Math.max(2, ew - 1) + 2, Math.max(2, ew - 1), 1], [c > 0 ? X + R(w * .5) - 3 - ew : X - R(w * .5) + 3, ew, 0]] : pop ? [[X - ew - 1, ew, 0], [X, ew, 1]] : [[X - ew, ew, 0], [X + 1, ew, 1]]; if (side && !pop) { const e = c > 0 ? X + R(w * .5) - 1 : X - R(w * .5) + 1, f = Math.max(2, ew - 1); E[0][0] = c > 0 ? e - f : e + 1; E[1][0] = c > 0 ? e - f - 1 - ew : e + f + 2; }
    if (side && ex === 'wow') { // the eyes leave the face, the jaw drops, the tongue flies out
      const e = X + c * R(w * .5), b = Y - R(h * .1), o = (k) => 1 + R(k * (3 + 1.5 * Math.sin(t * 13))), jw = 5, jh = 9 + jit, jx = c > 0 ? e - jw : e; oval(g, jx - 1, b, jw + 2, jh + 2, INK, 4); oval(g, jx, b + 1, jw, jh, sk, 4); px(jx + (c > 0 ? 1 : 0), b + 2, jw - 1, jh - 4, DARK0); px(jx + (c > 0 ? 1 : 0), b + 2, jw - 1, 1, W);
      for (const [r, q] of [[1, INK], [0, '#ff6f86']]) for (let k = 0; k <= 10; k++) { const m = k / 10, d = 2 + m * 2 + r * 2; g.fillStyle = q; if (k < 10 || r) g.fillRect(R(e - c * 2 + c * k * 1.1 - d / 2), R(b + 6 + Math.sin(m * 4 + t * 16) * 1.2 * m + m * 2 - d / 2), R(d), R(d)); }
      const a = e + c * (1 + o(.4)), E2 = [[a + (c > 0 ? 6 + o(.5) : -11 - o(.5)), 5], [a + (c > 0 ? 0 : -5), 5]]; px(Math.min(e, a), Y - 4, Math.abs(a - e) + 1, 1, INK); for (const [x, l] of E2) { eye(g, x, Y - 9, l, 9 + jit, W); px(x + 1, Y - 1 + jit, l - 2, 1, '#b9c3f0'); px(x + 1 + (c > 0 ? 1 : 0), Y - 5, 2, 3, C.eye); px(x + (c > 0 ? 3 : 1), Y - 4, 1, 1, INK); } return; }
    const shut = ex === 'joy' || ex === 'laugh' || ex === 'hurt'; if (ex !== 'calm') for (const [x, e, far] of E) {
      if (shut) { oval(g, x - 1, ty, e + 2, Math.max(4, eh + 1), sk); const m = ty + R(eh / 2) + 1; if (ex === 'hurt' || (ex === 'laugh' && jit)) { const r = (side ? c > 0 : !far) ? 1 : -1, a = r > 0 ? x : x + e - 1; px(a, m - 1, 1, 1, INK); px(a + r, m, Math.min(2, e - 1) * r, 1, INK); px(a + r * Math.min(2, e - 1), m, 1, 1, INK); px(a, m + 1, 1, 1, INK); } else { px(x, m, 1, 2, INK); px(x + 1, m - 1, Math.max(1, e - 2), 1, INK); px(x + 1, m - 2, Math.max(1, e - 2), 1, INK); px(x + e - 1, m, 1, 2, INK); } continue; }
      const hh = ex === 'bleh' && far ? eh + 2 : eh, y = ex === 'bleh' && far ? ty - 2 : ty, open = ['grin', 'bleh', 'fierce', 'strain', 'tired'].includes(ex) || !LOOK[ex]; if (open) { px(x, y - 1, e, 1, INK); const u0 = side ? (c > 0 ? x - 1 : x + e) : far ? x + e : x - 1; if (!(side && far)) px(u0, y, 1, 1, INK); px(x, y, e, hh, W); } else eye(g, x, y, e, hh, W);
      if (ex === 'dizzy') { const m = y + (hh >> 1); px(x + 1, m - 1, e - 2, 1, INK); px(x + e - 2, m - 1, 1, 2, INK); px(x + (jit ? 1 : 2), m + 1, Math.max(1, e - 3), 1, INK); px(x + 1, m, 1, 1, C.eye); continue; }
      const small = ex === 'wow', pw = small || e < 3 || e === 3 ? 1 : 2, ph = small ? 2 : Math.max(2, R(hh * .55)), lx = side ? (c > 0 ? x + e - pw - (e > 3 ? 1 : 0) : x + (e > 3 ? 1 : 0)) : far ? x + (small ? e >> 1 : e > 3 ? 1 : 0) : x + (small ? e >> 1 : e - pw - (e > 3 ? 1 : 0)), py = y + hh - ph - (small ? hh >> 1 : 0); px(lx, py, pw, ph, C.eye); if (pw > 1) px(side ? (c > 0 ? lx + 1 : lx) : far ? lx : lx + 1, py, 1, ph, INK); else px(lx, py, 1, 1, INK);
      if (ex === 'fierce' || ex === 'strain') { const n = Math.max(1, hh >> 2), r = side ? c : far ? -1 : 1; for (let i = 0; i < e; i++) { const d = r > 0 ? i : e - 1 - i; px(x + i, y - 1, 1, n + (d > e / 2 ? 2 : 1), i < 0 ? sk : INK); } } if (ex === 'tired') { oval(g, x, y, e, hh, W); px(x, y, e, hh >> 1, C.tone(sk, -.22)); px(x, y + (hh >> 1), e, 1, INK); px(lx, y + (hh >> 1) + 1, pw, 1, INK); }
    }
    if (C.fem && ex !== 'calm') { const x = side ? (c > 0 ? E[1][0] - 2 : E[1][0] + ew + 1) : 0; if (side) px(x, ty, 1, 1, INK); else { px(X - ew - 2, ty, 1, 1, INK); px(X + ew + 1, ty, 1, 1, INK); } }
    // the mouth goes from cheek to cheek, and out of the face
    const base = ty + eh, mw = side ? Math.max(4, R(w * .42)) : Math.max(5, R(w * .56)), mx = side ? (c > 0 ? X + R(w * .5) - mw : X - R(w * .5)) : X - (mw >> 1), my = Math.max(base + (shut ? 2 : 1), R(Y + h * .15)), cx = mx + (mw >> 1), RED = '#c8324c', DARK = DARK0, TG = '#ff8a9a';
    if (ex === 'grin' || ex === 'fierce' || ex === 'strain' || ex === 'joy') { // corners up, teeth, a chin below
      const mh = 2, hard = ex === 'strain' || ex === 'fierce'; for (let j = -1; j <= mh; j++) { const n = j < 0 ? (ex === 'joy' ? 0 : mw) : j === mh ? 2 : j === mh - 1 ? 1 : 0; if (j < 0) { px(mx - 1, my - 1, 1, 1, INK); if (!side) px(mx + mw, my - 1, 1, 1, INK); continue; } px(mx - 1 + n, my + j, mw + 2 - n * 2, 1, INK); if (j >= 0 && j < mh) px(mx + n, my + j, mw - n * 2, 1, hard && j === mh >> 1 ? INK : W); }
      if (!hard) for (let x = mx + 2; x < mx + mw - 1; x += 3) px(x, my + 1, 1, 1, '#c9c0dc'); }
    if (ex === 'laugh') { const mh = Math.max(5, R(h * .56)) + jit; oval(g, mx - 1, my - 2, mw + 2, mh + 2, INK, 3); oval(g, mx, my - 1, mw, mh, DARK, 3); px(mx + 1, my - 1, mw - 2, 1, W); px(mx + 1, my, mw - 2, 1, W); oval(g, mx + 1, my + mh - 4, mw - 2, 3, TG); for (const s of side ? [-c] : [-1, 1]) { const d = (t * 3 + (s > 0 ? .5 : 0)) % 1; px(R(X + s * (w * .5 + 1 + d * 6)), R(Y - h * .1 - Math.sin(d * 3.1) * 5), 1, 2, '#8fd8ff'); } }
    if (ex === 'wow') { const mh = R(h * .95) + jit, m = Math.max(4, mw - 2), x = cx - (m >> 1), y = base; oval(g, x - 1, y - 1, m + 2, mh + 2, INK, 3); oval(g, x, y, m, mh, DARK, 3); px(x + 1, y, m - 2, 1, W); oval(g, x + 1, y + (mh >> 1), Math.max(2, m - 2), mh >> 1, RED); oval(g, x + 1, y + mh - 3, Math.max(2, m - 2), 2, TG); }
    if (ex === 'bleh' || ex === 'dizzy') { const n = Math.max(2, mw >> 1), l = R(h * .5) + jit; px(mx, my, mw, 1, INK); px(mx - 1, my - 1, 1, 1, INK); px(mx + mw, my - 1, 1, 1, INK); const x = side ? (c > 0 ? mx + mw - n - 1 : mx + 1) : cx - (n >> 1) + (ex === 'dizzy' ? 1 : 0); px(x - 1, my + 1, n + 2, l, INK); px(x, my + l + 1, n, 1, INK); px(x, my + 1, n, l, TG); px(x + (n >> 1), my + 1, 1, l - 1, RED); }
    if (ex === 'tired') { const mh = Math.max(3, R(h * .34)); oval(g, cx - 3, my - 1, 6, mh + 2, INK); oval(g, cx - 2, my, 4, mh, DARK); px(cx - 1, my + (mh >> 1), 2, mh, TG); }
    if (ex === 'hurt') { oval(g, mx, my - 1, mw, 4, INK, 3); for (let x = mx + 1; x < mx + mw - 1; x++) px(x, my + (x & 1), 1, 1, W); }
    if (ex === 'calm') { px(mx + 1, my, mw - 2, 1, INK); px(mx, my - 1, 1, 1, INK); px(mx + mw - 1, my - 1, 1, 1, INK); }
    if (C.beard === 'mustache' || C.beard === 'full') { const y = my - 1; px(mx, y, mw, 1, C.hair); px(mx - 1, y + 1, 1, 1, C.hair); px(mx + mw, y + 1, 1, 1, C.hair); }
    if (ex === 'strain') { for (const s of side ? [-c] : [-1, 1]) { const d = (t * 4 + (s > 0 ? .5 : 0)) % 1; px(R(X + s * (w * .5 + 2 + d * 5)), R(Y - h * .5 - d * 4), 1, 2, '#8fd8ff'); } }
  }

  // ---------- what else belongs to a cartoon ----------
  // letters of five by five cells
  const ABC = { A: '0e1f111f11', B: '1e111e111e', C: '0f1010100f', E: '1f101c101f', G: '0f1013110f', H: '11111f1111', I: '1f0404041f', K: '1112' + '1c1211', L: '101010101f', M: '111b151111', N: '1119151311', O: '0e1111110e', P: '1e111e1010', R: '1e111e1211', S: '0f100e011e', T: '1f04040404', U: '111111110e', W: '1111151b11', Y: '110a040404', Z: '1f0204081f', '!': '0404040004', D: '1e1111111e' };
  // a word that jumps out of a blow: each letter hops and stands a little crooked
  function word(g, s, x, y, k, c = '#ffd84a') { const up = k < .2 ? k / .2 : 1, z = k > .8 ? (F(k * 60) % 2) : 0; if (z) return; const w = s.length * 6 - 1; for (const [o, q] of [[1, INK], [0, 0]]) [...s].forEach((l, i) => { const b = ABC[l], X = R(x - w / 2 * up + i * 6 * up), Y = R(y + (i % 2 ? 1 : -1) + Math.sin(k * 14 + i) * 1.4 * (1 - k)); if (b) for (let j = 0; j < 5; j++) { const v = parseInt(b.slice(j * 2, j * 2 + 2), 16); for (let n = 0; n < 5; n++) if (v >> (4 - n) & 1) { g.fillStyle = o ? INK : j < 2 ? '#ffffff' : c; g.fillRect(X + n - o, Y + j - o, 1 + 2 * o, 1 + 2 * o); } } }); }
  const cloudlet = (g, x, y, r, c = '#ffffff', d = '#cfc8e4') => { r = Math.max(1, r); oval(g, R(x - r), R(y - r), R(r * 2), R(r * 2), d); if (r > 1.6) oval(g, R(x - r), R(y - r), Math.max(1, R(r * 1.6)), Math.max(1, R(r * 1.6)), c); };
  // little birds around the head of whoever is dizzy
  function birds(g, x, y, r, t, front) { for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.094, s = Math.sin(a); if ((s > 0) !== front) continue; const X = R(x + Math.cos(a) * r), Y = R(y + s * r * .3), d = s > 0 ? -1 : 1, f = F(t * 14 + i) % 2; g.fillStyle = INK; g.fillRect(X - 2, Y - 2, 5, 4); g.fillStyle = '#ffd84a'; g.fillRect(X - 1, Y - 1, 3, 2); g.fillStyle = '#ff8a3a'; g.fillRect(X + d * 2, Y - 1, 1, 1); g.fillStyle = '#fff6c0'; g.fillRect(X, Y - (f ? 3 : 0), 1, 2); } }
  // the fight you cannot see: one ball of dust that rolls, and out of it, for a moment each, a fist, a shoe, a face. q = { t: seconds, u: how far the fight is, calm: just before the end }
  function scuffle(g, x, y, r, q, C) {
    const t = q.t, rnd = (i) => { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - F(v); }, roll = F(t * 14) / 14 * 5.5, sx = 1 + .07 * Math.sin(t * 17), sy = 1 - .07 * Math.sin(t * 17), n = 8, B = [], hop = q.calm ? 0 : Math.abs(Math.sin(t * 8.5)) * 2.4; y -= hop;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + roll, d = r * .58; B.push([x + Math.cos(a) * d * sx, y + Math.sin(a) * d * .86 * sy, r * (.4 + .09 * (i % 3))]); }
    const PV = (X, Y, a, l, w, c) => { for (const [o, col] of [[1, INK], [0, c]]) for (let k = 0; k <= l; k++) { const d = w + o * 2; g.fillStyle = col; g.fillRect(R(X + Math.cos(a) * k - d / 2), R(Y + Math.sin(a) * k - d / 2), d, d); } };
    if (!q.calm) for (let s = 0; s < 5; s++) { const v = t / .34 + s * .618, id = F(v) * 7 + s * 13, k = v % 1, e = k < .3 ? k / .3 : k > .7 ? (1 - k) / .3 : 1, a = rnd(id) * 6.283, l = r * .62 + r * .62 * e, w = (s + F(v)) % 5, X = x + Math.cos(a) * l * sx, Y = y + Math.sin(a) * l * .86; if (e < .2) continue; const bx = x + Math.cos(a) * r * .4, by = y + Math.sin(a) * r * .35, len = Math.hypot(X - bx, Y - by), b = Math.atan2(Y - by, X - bx);
      if (w < 2) { PV(bx, by, b, len, 3, C.skin); eye(g, R(X) - 3, R(Y) - 3, 7, 6, C.skin); g.fillStyle = C.tone(C.skin, -.3); g.fillRect(R(X) - 1, R(Y), 3, 1); } else if (w === 2) { PV(bx, by, b, len, 3, C.pants); eye(g, R(X) - 3, R(Y) - 2, 8, 5, C.shoe); g.fillStyle = '#f0e6ff'; g.fillRect(R(X) - 2, R(Y) + 2, 6, 1); } else if (w === 3) { PV(bx, by, b, len, 3, '#5a6a8a'); eye(g, R(X) - 3, R(Y) - 2, 7, 5, '#5a3a26'); } else if (Y < y) { eye(g, R(X) - 5, R(Y) - 5, 10, 10, C.hair); oval(g, R(X) - 4, R(Y) - 1, 8, 6, C.skin); g.fillStyle = INK; g.fillRect(R(X) - 3, R(Y), 2, 1); g.fillRect(R(X) + 1, R(Y), 2, 1); g.fillRect(R(X) - 3, R(Y) + 2, 6, 2); g.fillStyle = '#ffffff'; g.fillRect(R(X) - 2, R(Y) + 2, 4, 1); } }
    const all = (o, dx, dy, k, c) => { for (const [X, Y, d] of B) oval(g, R(X - d * k + dx) - o, R(Y - d * k + dy) - o, R(d * 2 * k) + o * 2, R(d * 2 * k) + o * 2, c); oval(g, R(x - r * .62 * k) - o, R(y - r * .56 * k + dy) - o, R(r * 1.24 * k) + o * 2, R(r * 1.12 * k) + o * 2, c); };
    all(1, 0, 0, 1, '#6a6288'); all(0, 0, 0, 1, '#cfc8e4'); all(0, -.5, -1, .86, '#ffffff');
    g.fillStyle = '#cfc8e4'; for (let i = 0; i < 3; i++) { const a0 = roll + i * 2.1, d = r * .42; for (let k = 0; k < 1.7; k += .12) { const m = d * (1 - k * .32); g.fillRect(R(x + Math.cos(a0 + k * 1.6) * m), R(y + Math.sin(a0 + k * 1.6) * m * .8), 1, 1); } }
    for (let i = 0; i < 3; i++) { const v = t / .4 + i / 3, k = v % 1, a = rnd(F(v) * 3 + i) * 3.14 + 3.14, d = r * (1 + .5 * k); g.fillStyle = i % 2 ? '#ffffff' : '#ffd84a'; const X = R(x + Math.cos(a) * d), Y = R(y + Math.sin(a) * d * .9); g.fillRect(X - 1, Y, 3, 1); g.fillRect(X, Y - 1, 1, 3); }
  }
  // a wooden sign held up by somebody who knows what is about to happen
  function sign(g, x, y, s) { x = R(x); y = R(y); const w = s.length * 6 + 3; g.fillStyle = INK; g.fillRect(x - 1, y - 2, 3, 12); g.fillStyle = '#a8743e'; g.fillRect(x, y - 2, 1, 11); g.fillStyle = INK; g.fillRect(x - (w >> 1) - 1, y - 11, w + 2, 11); g.fillStyle = '#f4e4b8'; g.fillRect(x - (w >> 1), y - 10, w, 9); [...s].forEach((l, i) => { const b = ABC[l]; if (b) for (let j = 0; j < 5; j++) { const v = parseInt(b.slice(j * 2, j * 2 + 2), 16); for (let n = 0; n < 5; n++) if (v >> (4 - n) & 1) { g.fillStyle = '#b0203e'; g.fillRect(x - (w >> 1) + 2 + i * 6 + n, y - 8 + j, 1, 1); } } }); }
  // the soul of the fallen: it leaves with a halo and two small wings
  function soul(g, x, y, t, C) { const Y = y - t * 14, X = x + Math.sin(t * 4) * 3, f = F(t * 8) % 2; g.globalAlpha = clamp(1.6 - t * .5, 0, .85); for (const s of [-1, 1]) { eye(g, R(X + s * 7 - 2), R(Y - 1 - f), 4, 3, '#ffffff'); } eye(g, R(X - 4), R(Y - 5), 8, 10, '#eef4ff'); g.fillStyle = INK; g.fillRect(R(X - 2), R(Y - 2), 1, 2); g.fillRect(R(X + 1), R(Y - 2), 1, 2); g.fillRect(R(X - 1), R(Y + 1), 2, 1); g.fillStyle = '#ffd84a'; g.fillRect(R(X - 3), R(Y - 9), 6, 1); g.fillRect(R(X - 4), R(Y - 8), 1, 1); g.fillRect(R(X + 3), R(Y - 8), 1, 1); g.globalAlpha = 1; }

  // the whole pirate rolled up into one rubber ball: hair, face, sash. b = { a: how far it has rolled, k: how flat it is against something, d: in which direction }
  function roll(g, x, y, b, C, tint) {
    const r = 9.5, sx = 1 - .45 * b.k, sy = 1 + .35 * b.k, cd = Math.cos(b.d), sd = Math.sin(b.d), t = R(b.a / (Math.PI / 6)) * Math.PI / 6, ca = Math.cos(-t), sa = Math.sin(-t), X = R(x), Y = R(y), n = 15, dk = PX.shade(C.skin, -.22), px = (i, j, c) => { g.fillStyle = tint || c; g.fillRect(X + i, Y + j, 1, 1); };
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const p = (i * cd + j * sd) / sx, q = (-i * sd + j * cd) / sy, d = Math.hypot(p, q); if (d > r + 1.1) continue; if (d > r) { px(i, j, INK); continue; } const U = p * cd - q * sd, V = p * sd + q * cd, u = U * ca - V * sa, v = U * sa + V * ca, low = U * .6 + V > r * .72; let c;
      if (v < -3.2 - Math.abs(Math.sin(u * 1.1)) * 1.6) c = low ? '#c4cbe6' : C.hair; else if (v > 7) c = C.acc; else { c = low ? dk : C.skin; for (const s of [-1, 1]) { const e = Math.hypot(u - s * 2.9, (v + .4) * .8); if (e < 3.3) c = e > 2.5 ? INK : e < 1 ? '#c02744' : '#ffffff'; } if (v > 3.6 && Math.abs(u) < 5.2) c = v > 6.2 || v < 4.2 || Math.abs(u) > 4.4 ? INK : '#ffffff'; }
      px(i, j, c); }
    px(-5, -6, '#ffffff'); px(-4, -7, '#ffffff');
  }
  // ----- the giant fist of the Bajrang Gun: modelled in depth out of soft tubes, then lit and cut into flat colours.
  // view 0 = raised, the fingers and the thumb look at you · view 1 = coming down, the back of the hand and the knuckles first
  // a tube = [group, x0, y0, r0, x1, y1, r1, height]; tubes of one group melt into each other
  const FIST = [(() => { const T = [['palm', .5, .5, .34, .5, .6, .33, -.12], ['palm', .24, .66, .17, .33, .84, .17, .04], ['palm', .52, .84, .25, .52, 1.12, .23, -.05], ['mound', .8, .7, .15, .68, .86, .155, .1]];
    [[.8, .19, .134], [.565, .148, .14], [.335, .17, .133], [.13, .245, .116]].forEach(([x, y, r], i) => { const e = [.4, .43, .52, .53][i]; T.push(['f' + i, x, y, r, x - .004, e, r * .97, .2 - i * .012], ['f' + i, x, y + .05, r * .93, x, e - .05, r * .93, .225 - i * .012]); });
    T.push(['th', .875, .66, .125, .74, .62, .118, .3], ['th', .74, .62, .116, .47, .545, .104, .35]); return T; })(),
  (() => { const T = [['back', .47, -.1, .23, .47, .14, .235, -.02], ['back', .47, .26, .3, .47, .44, .34, -.06], ['thumb', .84, .28, .11, .89, .46, .108, .02], ['thumb', .89, .46, .105, .83, .62, .094, .05]];
    [[.8, .575, .14], [.585, .625, .15], [.345, .615, .145], [.13, .555, .124]].forEach(([x, y, r], i) => { T.push(['back', .47 + (x - .47) * .55, .24, .06, x, y, r * .6, .1], ['back', x, y, r, x, y + .01, r, .12], ['g' + i, x + (x - .47) * .02, y + .11, r * .99, x, y + .215, r * .94, .11]); }); return T; })()];
  // lines on it, from (x0, y0) to (x1, y1), bent by b
  const CREASE = [(() => { const M = [[.655, .52, .672, .615, .012], [.34, .93, .54, .95, .02]]; [[.8, .19], [.565, .148], [.335, .17], [.13, .245]].forEach(([x, y]) => M.push([x - .07, y + .085, x + .06, y + .08, .016], [x - .05, y + .108, x + .045, y + .105, .012])); return M; })(),
    (() => { const M = []; [[.8, .575], [.585, .625], [.345, .615], [.13, .555]].forEach(([x, y]) => M.push([x - .06, y - .035, x + .05, y - .04, -.018], [x - .04, y - .067, x + .035, y - .07, -.014])); return M; })()];
  function giantFist(n, view, skin, dark) {
    const pad = 3, W = n + pad * 2, H = Math.round(n * 1.04) + pad * 2, c = mk(W, H), g = c.getContext('2d'), D = g.createImageData(W, H), hgt = new Float32Array(W * H).fill(-9), who = new Int8Array(W * H).fill(-1), TUBE = FIST[view], names = [...new Set(TUBE.map((t) => t[0]))], top = new Float32Array(names.length);
    for (let j = 0; j < H; j++) { const y = (j - pad + .5) / n; if (view ? y < 0 : y > 1) continue; const ROW = TUBE.filter((t) => y > Math.min(t[2] - t[3], t[5] - t[6]) && y < Math.max(t[2] + t[3], t[5] + t[6])); for (let i = 0; i < W; i++) {
      const x = (i - pad + .5) / n; top.fill(-9);
      for (const [name, x0, y0, r0, x1, y1, r1, z] of ROW) { const dx = x1 - x0, dy = y1 - y0, k = Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy || 1))), r = r0 + (r1 - r0) * k, q = r * r - (x - x0 - dx * k) ** 2 - (y - y0 - dy * k) ** 2; if (q <= 0) continue; const h = z + Math.sqrt(q), G = names.indexOf(name), a = top[G]; if (a < -8) top[G] = h; else { const m = .07, e = Math.max(0, m - Math.abs(a - h)) / m; top[G] = Math.max(a, h) + e * e * m * .25; } }
      let b = -1; for (let G = 0; G < names.length; G++) if (top[G] > -8 && (b < 0 || top[G] > top[b])) b = G; if (b >= 0) { who[j * W + i] = b; hgt[j * W + i] = top[b]; }
    } }
    const tones = dark ? ['#07040a', '#130d18', '#251b2b', '#4b3b4e', '#8d7484', '#ffe3e8'] : [PX.shade(skin, -.46), PX.shade(skin, -.26), PX.shade(skin, -.1), skin, PX.shade(skin, .16), PX.shade(skin, .36)], line = dark ? '#a01c38' : PX.shade(skin, -.52), RGB = (h) => (h[0] === '#' ? [1, 3, 5].map((q) => parseInt(h.slice(q, q + 2), 16)) : h.match(/\d+/g).slice(0, 3).map(Number)), pal = tones.map(RGB), ln = RGB(line), ink = RGB(INK), red = RGB('#c02744'), th = Math.max(1, Math.round(n * .007));
    const put = (i, j, q) => { const o = (j * W + i) * 4; D.data[o] = q[0]; D.data[o + 1] = q[1]; D.data[o + 2] = q[2]; D.data[o + 3] = 255; }, at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? -1 : who[j * W + i]);
    const slope = (i, j, di, dj, b) => { const s = Math.max(1, Math.round(n * .008)), A = at(i + di * s, j + dj * s) === b, B = at(i - di * s, j - dj * s) === b, h = (a, e) => hgt[e * W + a]; return A && B ? (h(i + di * s, j + dj * s) - h(i - di * s, j - dj * s)) * n / (2 * s) : A ? (h(i + di * s, j + dj * s) - h(i, j)) * n / s : B ? (h(i, j) - h(i - di * s, j - dj * s)) * n / s : 0; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const b = at(i, j); if (b < 0) { let near = 0; for (let e = 1; e <= Math.max(1, Math.round(n * .006)) && !near; e++) near = at(i - e, j) >= 0 || at(i + e, j) >= 0 || at(i, j - e) >= 0 || at(i, j + e) >= 0; if (near && (view ? j >= pad : j < pad + n)) put(i, j, ink); continue; }
      const h = hgt[j * W + i]; let edge = 0, deep = 0; for (let e = 1; e <= th * 4; e++) for (const [u, v] of [[e, 0], [-e, 0], [0, e], [0, -e]]) { const o = at(i + u, j + v); if (o >= 0 && o !== b && hgt[(j + v) * W + i + u] > h + (e > th ? .03 : 0)) { if (e <= th) edge = 1; else deep = 1; } } if (edge) { put(i, j, ln); continue; }
      const sx = -slope(i, j, 1, 0, b), sy = -slope(i, j, 0, 1, b), l = Math.hypot(sx, sy, 1), nx = sx / l, ny = sy / l, nz = 1 / l, lit = -nx * .46 - ny * .56 + nz * .69, rim = nx * .62 + ny * .6 + nz * .1;
      let t = lit > .955 ? 4 : lit > .7 ? 3 : lit > .42 ? 2 : lit > .1 ? 1 : 0; if (lit > .992) t = 5; if (dark) t = lit > .985 ? 5 : lit > .95 ? 4 : lit > .86 ? 3 : lit > .6 ? 2 : lit > .2 ? 1 : 0; if (deep && t > 0) t = Math.max(0, Math.min(t - 1, 2)); put(i, j, dark && rim > .8 && !deep ? red : pal[t]);
    }
    const seg = (x0, y0, x1, y1, b, q, w) => { const L = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * n * 1.5); for (let s = 0; s <= L; s++) { const k = s / L, x = pad + (x0 + (x1 - x0) * k) * n, y = pad + (y0 + (y1 - y0) * k + b * Math.sin(k * Math.PI)) * n, r = Math.max(1, Math.round(w * (.4 + .6 * Math.sin(k * Math.PI)))); for (let a = 0; a < r; a++) if (at(Math.round(x), Math.round(y) + a) >= 0) put(Math.round(x), Math.round(y) + a, q); } };
    if (n > 34) for (const [a, b, d, e, f] of CREASE[view]) seg(a, b, d, e, f, dark ? ln : pal[1], th);
    if (!view && n > 24) { // the nail of the thumb
      const X = .452, Y = .533, A = .07, B = .056, ca = Math.cos(.27), sa = Math.sin(.27), N = dark ? ['#a08894', '#5a4654'] : [PX.shade(skin, .5), PX.shade(skin, .24)]; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const u = (i - pad + .5) / n - X, v = (j - pad + .5) / n - Y, p = (u * ca + v * sa) / A, q = (v * ca - u * sa) / B, d = Math.abs(p) ** 2.8 + Math.abs(q) ** 2.8; if (d < 1.35 && at(i, j) >= 0) put(i, j, d > 1 ? ln : RGB(N[q > .2 || p > .45 ? 1 : 0])); }
    }
    if (dark && n > 50) { // the Haki of the Awakening: one bright curl on the hand, a small one on the thumb or the knuckles
      const curl = (x, y, r, a0, s, len) => { for (let q = 0; q < len; q += .012) { const R = r * (1 - q / (len * 1.04)), a = a0 + s * q, w = Math.max(1, Math.round(n * .013 * Math.sin(Math.min(1, .15 + q / len) * Math.PI * .92))); const X = Math.round(pad + (x + Math.cos(a) * R) * n), Y = Math.round(pad + (y + Math.sin(a) * R) * n); for (let u = 0; u < w; u++) for (let v = 0; v < w; v++) if (at(X + u, Y + v) >= 0) put(X + u, Y + v, pal[5]); } };
      if (view) curl(.45, .32, .16, 2.6, 1, 11.5); else { curl(.7, .84, .085, .4, -1, 10); }
    }
    g.putImageData(D, 0, 0); return c;
  }
  return { locks, blaze, roll, face, word, cloudlet, birds, scuffle, sign, soul, wing, half, pose, measures, pirate, fewer, head, trunk, shoe, giantFist };
})();
