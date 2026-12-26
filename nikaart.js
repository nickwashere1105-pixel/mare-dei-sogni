// Mare dei Sogni — Gear 5 on big pixels (one cell = 2x2 pixels).
// nika.js decides every pose, moment and rule, and its brushes paint every part at the size it needs. Here is the paper of half the size they paint on (half), and the parts that are too small to be painted by a formula: face, trunk, shoes, weapons, drawn cell by cell.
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
  function pose(F) { const o = { ...F, hz: F.hz / 2, hx: (F.hx || 0) / 2, sh: F.sh / 2, bend: (F.bend || 0) / 2, z: (F.z || 0) / 2, hd: { ...F.hd, x: F.hd.x / 2, z: F.hd.z / 2 }, R: A2(F.R), L: A2(F.L), fR: P2(F.fR), fL: P2(F.fL) }; for (const n of ['nR', 'nL']) if (F[n]) o[n] = F[n] / 2; for (const n of ['vR', 'vL']) if (F[n]) o[n] = L2(F[n]); if (F.fists) o.fists = F.fists.map(A2); if (F.trail) o.trail = [F.trail[0], F.trail[1] / 2]; if (F.spear) o.spear = [F.spear[0] / 2, F.spear[1] / 2, F.spear[2]]; return o; }
  const measures = (g) => { const o = { ...g }; for (const n of ['G', 'S', 'W', 'H', 'leg', 'hw', 'hh', 'arm', 'n', 'mid']) o[n] = g[n] / 2; return o; };
  const pirate = (p) => ({ x: p.x / 2, y: p.y / 2, z: (p.z || 0) / 2, vx: (p.vx || 0) / 2, vy: (p.vy || 0) / 2, zv: (p.zv || 0) / 2, flame: p.flame, get nc() { return p.nc; }, set nc(v) { p.nc = v; } });

  // ---------- a picture with a quarter of the pixels: of every four the one that is seen most ----------
  // the pictures come from PX.parts, which paints them again on the same sheets in every frame: so this is done anew every time (they are 48x64)
  const FEW = new WeakMap();
  function fewer(c) { let q = FEW.get(c); const w = c.width >> 1, h = c.height >> 1, s = new Int32Array(c.getContext('2d').getImageData(0, 0, w * 2, h * 2).data.buffer), g = (q || (q = mk(w, h))).getContext('2d'), im = g.createImageData(w, h), d = new Int32Array(im.data.buffer); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const k = y * 2 * w * 2 + x * 2, v = [s[k], s[k + 1], s[k + w * 2], s[k + w * 2 + 1]].filter((e) => (e >>> 24) > 120); if (v.length < 2) continue; const n = (e) => v.filter((u) => u === e).length; d[y * w + x] = v.reduce((m, e) => (n(e) > n(m) ? e : m)); } g.putImageData(im, 0, 0); FEW.set(c, q); return q; }

  // ---------- the face, eight or nine cells wide. It can be squashed and stretched: eyes and mouth keep their size and only change place ----------
  const FACES = new PX.Shelf(400), RED = '#c8324c', TEETH = '#ffffff';
  // eyes: i ink, w white, p the red pupil, s skin (a heavy lid), . nothing. The first one is the left eye; the right one is its mirror
  const EYES = { ring: ['wpw', 'wpw'], big: ['www', 'wiw'], shut: ['.i.', 'i.i'], hurt: ['i..', '.ii'], dizzy: ['iwi', 'wiw'], half: ['iii', 'wpw'], fierce: ['iw.', 'wpw'] };
  const LOOK = { grin: ['ring', 'grin'], joy: ['shut', 'grin'], laugh: ['shut', 'open'], wow: ['big', 'oh'], hurt: ['hurt', 'wave'], dizzy: ['dizzy', 'wave'], strain: ['fierce', 'grit'], bleh: ['ring', 'tongue'], calm: ['none', 'smile'], tired: ['half', 'wave'], fierce: ['fierce', 'grin'] };
  function head(w, h, view, ex, C) {
    const key = [w, h, view, ex, C.key].join('|'); let c = FACES.get(key); if (c) return c; const P = 3, sk = C.skin, dk = C.tone(sk, -.22), side = view === 'side', g = (c = mk(w + P * 2, h + P * 2)).getContext('2d'), px = (x, y, q, l = 1) => { if (!q) return; g.fillStyle = q; g.fillRect(P + x, P + y, l, 1); };
    const on = (x, y) => { const u = Math.abs((x + .5 - w / 2) / (w / 2)), v = (y + .5 - h / 2) / (h / 2); return u ** 2.7 + Math.abs(v) ** (v > 0 ? 2.5 : 2.8) <= 1.02; };
    // ears, or the fins of the people of the sea
    const er = R(h * .52), ears = side ? [] : [[-1, -1], [w, 1]]; for (const [x, s] of ears) { if (C.race === 'tide') { for (const [d, l] of [[-1, 2], [1, 2]]) for (let i = 0; i < l; i++) { px(x + s * i, er + d, i ? C.acc : sk); } px(x, er, sk); px(x + s * 2, er - 2, INK); px(x + s * 2, er, INK); px(x + s * 2, er + 2, INK); } else { px(x, er, dk); px(x + s, er, INK); px(x, er - 1, INK); px(x, er + 1, INK); } }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!on(x + a, y + b) && !(ears.length && y === er && a)) px(x + a, y + b, INK);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) px(x, y, y > h - 1.6 || (side ? x < 1 : x > w - 1.6) ? dk : sk);
    FACES.set(key, c); if (view === 'back') return c;
    const [E, M] = LOOK[ex] || LOOK.grin, ey = Math.max(2, R(h * .44)), my = Math.min(h - 2, Math.max(ey + 2, R(h * .7))), at = side ? [R(w * .74 - 1.5)] : [R(w * .28 - 1.5), R(w * .72 - 1.5)], m0 = side ? R(w * .48) : R(w * .5 - Math.max(2, w * .32)), m1 = side ? w - 1 : w - 1 - m0, ink = { i: INK, w: '#ffffff', p: C.eye, s: sk };
    if (side) { px(R(w * .3), er, dk); px(R(w * .3), er + 1, INK); if (C.race === 'tide') { px(R(w * .3) - 1, er - 1, C.acc); px(R(w * .3) - 2, er - 2, C.acc); px(R(w * .3) - 1, er + 1, C.acc); } px(w, my - 2, sk); px(w + 1, my - 2, INK); px(w, my - 3, INK); px(w, my - 1, INK); }
    if (C.beard === 'full' || C.beard === 'goatee' || C.beard === 'sideburns') { const full = C.beard === 'full', a = C.beard === 'goatee' ? R((m0 + m1) / 2) - 1 : full ? (side ? R(w * .4) : 0) : 0; if (C.beard === 'sideburns') { for (const x of side ? [R(w * .42)] : [0, w - 1]) for (let y = er; y < h - 1; y++) px(x, y, C.hair); } else for (let y = full ? er + 1 : my + 1; y < h + 2; y++) for (let x = a; x <= (full ? w - 1 : a + 2); x++) { const e = y - (h - 1); if (e > 0 && (x < a + e || x > (full ? w - 1 : a + 2) - e)) continue; px(x, y, (x + y) % 3 ? C.hair : C.tone(C.hair, -.25)); if (e > 0) { px(x, y + 1, INK); } } }
    if (E === 'none') { for (let y = 1; y < my - 1; y++) for (let x = side ? R(w * .4) : 0; x < w; x++) if (on(x, y)) px(x, y, C.tone(sk, -.42)); } else at.forEach((x0, n) => { const A = EYES[E], f = !side && n; A.forEach((r, j) => { for (let i = 0; i < 3; i++) px(x0 + i, ey + 1 - A.length + j, ink[r[f ? 2 - i : i]]); }); if (C.fem && E === 'ring') px(side || n ? x0 + 3 : x0 - 1, ey, INK); });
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
    const side = view === 'side', back = view === 'back', h = Math.max(2, R(H)), fem = C.fem, T = C.tone, sk = [C.skin, T(C.skin, -.22), T(C.skin, -.42)], cl = [C.cloth, T(C.cloth, -.22), T(C.cloth, -.42)], st = C.stripes && [C.stripes, T(C.stripes, -.22), T(C.stripes, -.42)], bd = C.band && [C.band, T(C.band, -.22)], rows = [];
    for (let j = 0; j < h; j++) { const v = h > 1 ? 1 - j / (h - 1) : 1, w = Math.max(2, R(W * (v > .85 ? .9 : fem ? (v > .6 ? .94 : v > .25 ? .72 : .9) : v > .5 ? 1 : v > .2 ? .86 : .9))), x0 = R(spine(v) - w / 2); rows.push([x0, y0 - h + j, w, v, j]); }
    g.fillStyle = INK; for (const [x, y, w] of rows) { g.fillRect(x - 1, y, w + 2, 1); } g.fillRect(rows[0][0], rows[0][1] - 1, rows[0][2], 1);
    for (const [x, y, w, v, j] of rows) for (let i = 0; i < w; i++) {
      const n = w > 1 ? (i / (w - 1)) * 2 - 1 : 0, f = side ? n * c : n, dark = side ? (f < -.6 ? 1 : 0) : n > .7 ? 1 : 0, gap = side ? 1 - 1.15 * C.open * (.5 + .5 * v) : .12 + .5 * C.open * (.45 + .55 * v), open = !back && (side ? f > gap : Math.abs(n) < gap); let q;
      if (C.bare || open) { q = sk[dark]; if (C.band && fem && v > .5 && v < .85) q = bd[dark]; else if (!side && !back && j === 1 && Math.abs(n) < .55 && w > 4 && !fem) q = Math.abs(n) < .15 ? sk[1] : q; else if (!back && v < .5 && (side ? 0 : Math.abs(n) < .2)) q = sk[1]; }
      else { const K = st && j % 2 ? st : cl; q = K[dark]; if (C.mark && !back && (side ? f - 2 / w < gap : Math.abs(n) - 2 / w < gap)) q = C.mark; else if (!C.mark && !back && (side ? f + 2 / w > gap : Math.abs(n) - 2 / w < gap)) q = K[1]; if (back && Math.abs(n) < .15 && v < .8) q = K[1]; }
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

  return { wing, half, pose, measures, pirate, fewer, head, trunk, shoe };
})();
