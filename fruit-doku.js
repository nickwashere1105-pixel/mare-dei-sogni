// Mare dei Sogni: the Doku Doku no Mi, the venom fruit. Everything of this fruit goes in this file, through FRUITKIT.add: see docs/fruits/doku.md
'use strict';
(() => {
  const K = window.FRUITKIT;

  // ================= rules =================
  // M1, Venom Claws: two raking swipes, a rising claw, both palms. m adds up to 3.7; the poison makes up the rest
  const M1 = [
    { wu: .11, act: .09, rec: .20, m: .8, stam: 8, stag: 8, knock: 3, range: 30, arc: 110, sweep: 1, lunge: 9 },
    { wu: .12, act: .09, rec: .22, m: .8, stam: 8, stag: 8, knock: 3, range: 30, arc: 110, sweep: 1, lunge: 10 },
    { wu: .14, act: .10, rec: .24, m: .9, stam: 10, stag: 12, knock: 4, range: 32, arc: 120, sweep: 1, lunge: 12 },
    { wu: .22, act: .10, rec: .36, m: 1.2, stam: 14, stag: 26, knock: 40, range: 40, arc: 100, lunge: 24, last: true },
  ];
  // the poison a blow leaves: `share` of the blow again every second, for `time` seconds. It does not stack: the newest blow counts
  const POISON = { share: .12, min: 3, time: 4, tick: .5 };
  const HAND = ['r', 'l', 'r', 'both']; // the hand that strikes
  const nOf = (clip) => (/^cast:doku[1-4]$/.test(clip || '') ? +clip.slice(-1) - 1 : -1);

  // ================= poses: eight for each blow. moments: 0 start · 1 end of the wind-up · 2 end of the strike · 3 back on guard
  const casts = {
    doku1: [[0, {}], [.5, { r: [0, -4], l: [5, 2], lean: -1, crouch: 1, wide: 2 }], [1, { r: [-3, -7], l: [6, 2], lean: -3, crouch: 1, wide: 3 }], [1.2, { r: [12, 0], l: [2, 3], lean: 3, wide: 4 }], [1.6, { r: [10, 8], l: [1, 4], lean: 5, crouch: 3, wide: 4 }], [2.2, { r: [9, 8], l: [1, 4], lean: 4, crouch: 3, wide: 4 }], [2.6, { r: [6, 4], l: [4, 3], lean: 2, crouch: 1, wide: 3 }], [3, {}]],
    doku2: [[0, {}], [.5, { l: [0, -4], r: [5, 2], lean: -1, crouch: 1, wide: 2 }], [1, { l: [-3, -7], r: [6, 2], lean: -3, crouch: 1, wide: 3 }], [1.2, { l: [12, 0], r: [2, 3], lean: 3, wide: 4 }], [1.6, { l: [10, 8], r: [1, 4], lean: 5, crouch: 3, wide: 4 }], [2.2, { l: [9, 8], r: [1, 4], lean: 4, crouch: 3, wide: 4 }], [2.6, { l: [6, 4], r: [4, 3], lean: 2, crouch: 1, wide: 3 }], [3, {}]],
    doku3: [[0, {}], [.5, { r: [0, 7], l: [6, 2], lean: 1, crouch: 4, wide: 3 }], [1, { r: [-3, 10], l: [7, 1], lean: 0, crouch: 6, wide: 4 }], [1.3, { r: [10, 2], l: [4, 2], lean: 3, crouch: 2, wide: 4 }], [1.7, { r: [9, -10], l: [2, 3], lean: -1, hop: 4, wide: 3 }], [2.3, { r: [8, -11], l: [2, 3], lean: -2, hop: 3, wide: 3 }], [2.7, { r: [6, -2], l: [4, 3], crouch: 1, hop: 0, wide: 3 }], [3, {}]],
    doku4: [[0, {}], [.5, { r: [0, 3], l: [1, 3], lean: -2, crouch: 2, wide: 3 }], [1, { r: [-6, 2], l: [-5, 2], lean: -5, crouch: 4, wide: 5 }], [1.25, { r: [13, 0], l: [12, 2], lean: 5, crouch: 2, wide: 6 }], [1.6, { r: [14, 0], l: [13, 3], lean: 7, crouch: 3, wide: 6 }], [2.3, { r: [13, 1], l: [12, 3], lean: 6, crouch: 3, wide: 6 }], [2.7, { r: [7, 4], l: [6, 4], lean: 2, crouch: 1, wide: 3 }], [3, {}]],
  };

  // Z, Hydra: a great venom dragon with two smaller heads bursts from your arms and lunges. It bites whatever is in its way, once, and poisons it
  const Z = { dmg: 200, stag: 70, far: 200, wide: 22, lunge: .34, bite: .12, melt: .6, venom: .1 };
  casts.doku_hydra = [[0, {}], [.35, { r: [-2, 4], l: [-1, 4], lean: -2, crouch: 3, wide: 4 }], [.75, { r: [-7, 1], l: [-6, 1], lean: -5, crouch: 5, wide: 5 }], [1, { r: [-8, 0], l: [-7, 0], lean: -6, crouch: 5, wide: 6 }], [1.2, { r: [13, -1], l: [12, 2], lean: 5, crouch: 2, wide: 6 }], [2.2, { r: [14, -1], l: [13, 2], lean: 7, crouch: 3, wide: 6 }], [2.7, { r: [7, 4], l: [6, 4], lean: 2, crouch: 1, wide: 3 }], [3, {}]];
  const hydra = K.move('Hydra', 'A great dragon of venom bursts from your arms and lunges. It bites everything in its way and poisons it.', 'doku_hydra', Z.dmg, [.4, .2, .4], 22, Z.stag, 7, { short: 'Hydra' });

  // ================= pictures: chunky pixels (2x2), own colours. The outline of the venom is a darker purple, not black (Nick) =================
  const C = { k: '#3d0f5c', d: '#6e1f9c', m: '#a43bd0', l: '#d46cf0', w: '#f6d0ff', g: '#a6ee52', G: '#4d8a1e' };
  const even = (v) => Math.round(v / 2) * 2;
  const dot = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  const rnd = (s) => { const v = Math.sin(s * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
  // a set of 2x2 cells ('x,y' -> colour) with the outline round it
  function inked(g, cells) {
    for (const [x, y] of cells.values()) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has(x + a + ',' + (y + b))) dot(g, C.k, x + a, y + b);
    for (const [x, y, c] of cells.values()) dot(g, c, x, y);
  }
  // a drop or lump of venom, r pixels round, lit from above
  function blob(g, x, y, r) {
    const cells = new Map(), X = even(x), Y = even(y);
    for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) { if (Math.hypot(dx, dy) > r + .6) continue; const c = dx + dy < -r * .6 ? C.l : dx + dy > r * .7 ? C.d : C.m; cells.set(X + dx + ',' + (Y + dy), [X + dx, Y + dy, c]); }
    inked(g, cells); if (r >= 4) dot(g, C.w, X - r / 2, Y - r / 2);
  }
  // venom that hangs on a fist: it wobbles, bubbles and drips
  function glove(g, x, y, t, seed, big = 0) {
    const w = Math.floor(t * 9 + seed);
    blob(g, x, y, 2 + big); if (rnd(w) > .5) dot(g, C.l, x + (rnd(w * 3) - .5) * 8, y - 5 - big);
    for (let i = 0; i < 2; i++) { const u = (t * 1.9 + rnd(seed + i * 5)) % 1; dot(g, i ? C.l : C.m, x + (i ? 2 : -2), y + 4 + u * 14, 2, 4); }
    const u = (t * 1.3 + rnd(seed * 3)) % 1; dot(g, C.g, x + (rnd(seed + Math.floor(t * 1.3)) - .5) * 10, y - 4 - u * 12, u < .5 ? 4 : 2, u < .5 ? 4 : 2);
  }
  // three claws of venom through the air, along an arc round (x, y)
  function claws(g, x, y, from, to, r, k) {
    const head = Math.min(1, k * 2.2), tail = Math.max(0, k * 1.7 - .55);
    if (tail >= head) return;
    for (let c = 0; c < 3; c++) {
      const cells = new Map(), rr = r + (c - 1) * 8;
      for (let u = tail; u <= head; u += .02) { const a = from + (to - from) * u, thick = Math.max(0, Math.sin((u - tail) / (head - tail + .001) * Math.PI * .85 + .15)) * (c === 1 ? 4 : 3); for (let d = -thick / 2; d <= thick / 2; d += 1.5) { const X = even(x + Math.cos(a) * (rr + d)), Y = even(y + Math.sin(a) * (rr + d) * .8); cells.set(X + ',' + Y, [X, Y, u > head - .12 ? C.w : d < -1 ? C.l : d < 1.5 ? C.m : C.d]); } }
      inked(g, cells);
    }
    for (let i = 0; i < 12; i++) { const u = rnd(i * 3.3 + 1); if (u > head || u < tail - .3) continue; const a = from + (to - from) * u, far = r + 12 + (head - u) * 40 * (.5 + rnd(i)); dot(g, i % 4 === 0 ? C.g : i % 2 ? C.l : C.m, x + Math.cos(a) * far, y + Math.sin(a) * far * .8 + (head - u) * 12, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
  }
  // the head at the front of the gush: a skull of venom that opens its jaws
  const SKULL = [
    ['...mllllm...', '..mlwllllm..', '.mlwllllmmm.', '.mllllllmmm.', 'mmkkllmkkmmd', 'mmkgkmmkgkmd', 'mmkkmmmkkmmd', '.mmmmkkmmmd.', '.dmwmwmwmd..', '..dkkkkkkd..', '..dkkkkkkd..', '..dwmwmwmd..', '...dmmmmd...', '....dddd....'],
    ['...mllllm...', '..mlwllllm..', '.mlwllllmmm.', 'mmkkllmkkmmd', 'mmkgkmmkgkmd', '.mmmmkkmmmd.', '.dmwmwmwmd..', '..dmmmmmd...', '...dddddd...'],
  ];
  function skull(g, x, y, shut, gone) {
    const rows = SKULL[shut ? 0 : 1], cells = new Map(), X = even(x) - 12, Y = even(y) - rows.length;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < 12; i++) { const ch = rows[j][i]; if (ch === '.' || rnd(i * 13 + j * 7) < gone * 1.1) continue; cells.set(X + i * 2 + ',' + (Y + j * 2), [X + i * 2, Y + j * 2, C[ch]]); }
    inked(g, cells);
  }
  // both palms: a great gush of venom shoots ahead, opening into a skull-shaped head with its jaws wide
  function gush(g, x, y, a, k) {
    const c = Math.cos(a), s = Math.sin(a), len = Math.min(1, k * 2.6) * 52, gone = Math.max(0, (k - .5) / .5), px = -s, py = c, cells = new Map();
    const put = (u, v, col) => { const X = even(x + c * u + px * v), Y = even(y + s * u + py * v); cells.set(X + ',' + Y, [X, Y, col]); };
    for (let u = 4; u <= len; u += 1.5) { if (u < len * gone) continue; const half = 1.5 + u / 52 * 6 + Math.sin(u * .5 - k * 30) * 1.5; for (let v = -half; v <= half; v += 1.5) put(u, v, v < -half * .45 ? C.l : v > half * .45 ? C.d : C.m); }
    inked(g, cells);
    if (gone < .85) skull(g, x + c * (len + 4), y + s * (len + 4), k < .12 ? 0 : 1, gone);
    for (let i = 0; i < 22; i++) { const v = (rnd(i * 7.1) - .5) * 1.5, d = (20 + rnd(i * 2.9) * 50) * Math.min(1, k * 1.8); dot(g, i % 5 === 0 ? C.g : i % 2 ? C.l : C.m, x + Math.cos(a + v) * d, y + Math.sin(a + v) * d + k * k * 20, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
  }

  // ---------- what stays for a moment after a blow: seen by everybody ----------
  const FX = [];
  const add = (q) => { if (FX.some((o) => o.kind === q.kind && o.x === q.x && o.y === q.y && q.t0 - o.t0 < 200)) return false; FX.push(q); if (FX.length > 40) FX.shift(); return true; };
  const LIFE = { hit: 420, pool: 1600, trail: 2200 };
  // where a blow lands: a burst of venom, drops that fall
  function splat(g, q, k) {
    const s = 1 + q.n * .22;
    if (k < .35) { const R = (8 + k * 36) * s; for (let i = 0; i < 7; i++) { const a = i * .698 + q.n, d = R * (.6 + rnd(q.x + i) * .6); if (i % 3) dot(g, i % 2 ? C.l : C.m, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .8, 4, 4); else blob(g, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .8, 2); } if (k < .15) blob(g, q.x, q.y, even(4 * s)); }
    for (let i = 0; i < 12 + q.n * 3; i++) { const a = rnd(q.y + i * 3.1) * 6.283, v = (10 + rnd(i * 5.3) * 26) * s, x = q.x + Math.cos(a) * v * k, y = q.y + Math.sin(a) * v * k * .6 - 30 * k + 60 * k * k; if (k > .75 && i % 2) continue; dot(g, i % 4 === 0 ? C.g : i % 2 ? C.l : C.m, x, y, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
  }
  // and the stain it leaves on the ground, with bubbles that rise from it
  function pool(g, q, k) {
    const R = (9 + q.n * 3) * Math.min(1, .4 + k * 4), fade = Math.min(1, (1 - k) * 2.5), was = g.globalAlpha;
    g.globalAlpha = was * .75 * fade;
    for (let y = -R; y <= R; y += 2) for (let x = -R * 1.5; x <= R * 1.5; x += 2) { const d = Math.hypot(x / 1.5, y) / R + (rnd(Math.floor(x / 4) * 3.1 + Math.floor(y / 4) * 7.7 + q.x) - .5) * .4; if (d < 1) dot(g, d > .72 ? C.d : rnd(x * 2.3 + y) > .9 ? C.l : C.m, q.x + x, q.y + y * .55); }
    g.globalAlpha = was * fade;
    for (let i = 0; i < 4; i++) { const u = (k * 3 + rnd(q.x + i)) % 1; if (u < .7) dot(g, i % 2 ? C.g : C.l, q.x + (rnd(q.y + i * 5) - .5) * R * 2, q.y - u * 8, u < .4 ? 4 : 2, u < .4 ? 4 : 2); }
    g.globalAlpha = was;
  }
  // poisoned: bubbles and drops that run off the body, a sick tint at the feet
  function venomed(g, e, now) {
    const x = Math.round(e.x), y = Math.round(e.y), r = (e.r || 7) + 3, was = g.globalAlpha;
    g.globalAlpha = was * .5; for (let i = 0; i < 22; i++) { const a = i * .286; dot(g, i % 3 ? C.m : C.d, x + Math.cos(a) * r * (.6 + rnd(i) * .5), y + 2 + Math.sin(a) * r * .4, 4, 2); } g.globalAlpha = was;
    for (let i = 0; i < 6; i++) { const u = (now / 900 + rnd(i * 4.1)) % 1, bx = x + (rnd(i * 7.7) - .5) * r * 2.2; if (i < 3) blob(g, bx, y - 6 - u * 34, u < .6 ? 2 : 1); else { const dy = y - 30 + u * 30; dot(g, C.k, bx, dy, 2, 6); dot(g, i % 2 ? C.l : C.g, bx, dy, 2, 4); } }
  }

  // ---------- venom on a weapon ----------
  function steel(s, o) {
    const q = window.PX.parts(s, o, 1), out = [];
    for (const layer of q.list) { if (layer.n !== 'handR' && layer.n !== 'handL') continue; const px = layer.px, [hx, hy] = layer.at; for (let i = 0; i < px.length; i++) { const v = px[i]; if (!v || (v & 0xffffff) === 0x0d1116) continue; const x = i % window.PX.W, y = Math.floor(i / window.PX.W), d = Math.hypot(x - hx, y - hy); if (d > 3) out.push([x, y, d]); } }
    return out;
  }
  function painted(s, o) { const R = window.PX.paint(s, o), L = R.small && window.CHUNK && window.CHUNK.last; return { R, L, hand: L ? { r: L.r || R.hand.r, l: L.l || L.r || R.hand.l } : R.hand }; }
  // the far part of the blade is soaked: purple, with drops that fall from it
  function soak(g, pix, at, t, seed) {
    if (!pix.length) return;
    const far = Math.max(...pix.map((v) => v[2])), cells = new Map();
    for (const [x, y, d] of pix) if (d >= far * .35) { const [X, Y] = at([x, y]); cells.set(even(X) + ',' + even(Y), [even(X), even(Y), rnd(even(X) * 7.3 + even(Y) * 3.9 + seed) < .2 ? C.l : d > far * .7 ? C.m : C.d]); }
    const list = [...cells.values()]; inked(g, cells);
    for (let i = 0; i < 3 && list.length; i++) { const u = (t * 2 + i / 3) % 1, [x, y] = list[Math.floor(rnd(seed + i * 9 + Math.floor(t * 2 + i / 3)) * list.length)]; dot(g, C.k, x, y + 2 + u * 14, 2, 4); dot(g, i ? C.l : C.g, x, y + 2 + u * 14); }
  }
  const bareKind = (k) => k === 'unarmed' || k === 'knuckles';
  const combo = (p) => window.ANIMS.setOf(p.sprite && p.sprite.style, p.wb.kind).light.length;
  const stepOfWeapon = (p, clip) => { const r = /^light(\d)$/.exec(clip || ''); return r ? (+r[1] >= combo(p) - 1 ? 3 : Math.min(2, +r[1])) : -1; };

  // what a strike throws through the air, the same for bare hands and weapons
  function strike(g, n, p, X, Y, k) {
    const a = p.face;
    if (n === 3) gush(g, X + Math.cos(a) * 20, Y - 18 + Math.sin(a) * 14, a, k);
    else if (n === 2) claws(g, X, Y - 18, a + 1.3, a - 1.1, 40, k);
    else claws(g, X, Y - 18, a + (n ? 1.2 : -1.2), a + (n ? -1 : 1), 38, k);
  }
// ---------- Hydra ----------
  const HYDRAS = [], HEADS = new Map();
  const PAL = [C.k, C.d, C.m, C.l, C.w, C.g, C.G];
  const RGB = PAL.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  // a dragon's head, painted once for each way it points and each gape of its jaws, one canvas pixel to one art pixel
  function headArt(turn, gape, big) {
    const key = turn + ',' + gape + ',' + big; let c = HEADS.get(key); if (c) return c;
    const S = 96, a = turn / 48 * Math.PI * 2; c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(S / 2, S / 2); g.rotate(a); if (Math.cos(a) < -.01) g.scale(1, -1); g.scale(big / 100, big / 100);
    const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    const open = [.08, .38, .68][gape];
    // the horns and the frill behind the skull
    poly(C.d, [[-2, -6], [-20, -20], [-6, -13], [-15, -28], [4, -11]]); poly(C.d, [[-2, 6], [-18, 14], [-6, 12], [-12, 21], [4, 9]]);
    // the mouth seen inside
    poly(C.k, [[0, 0], [30, -2], [28 * Math.cos(open), 28 * Math.sin(open) + 3], [0, 8]]);
    // the lower jaw, swung open
    g.save(); g.translate(2, 3); g.rotate(open);
    poly(C.d, [[-3, -1], [24, 1], [27, 4], [18, 9], [6, 10], [-4, 7]]); poly(C.m, [[0, 1], [23, 2], [24, 4], [8, 4]]);
    for (let x = 7; x < 24; x += 5) poly(C.w, [[x, 1], [x + 3, 1], [x + 2, -4]]);
    poly(C.g, [[6, -1], [20, -2], [26, -5], [22, 0], [8, 1]]); // the tongue
    g.restore();
    // the upper skull
    g.save(); g.rotate(-open * .35);
    poly(C.m, [[-6, -9], [4, -14], [13, -13], [18, -9], [30, -7], [34, -3], [32, 2], [14, 2], [4, 4], [-6, 6]]);
    poly(C.l, [[-4, -9], [4, -13], [12, -12], [17, -8], [29, -6], [31, -4], [16, -5], [6, -8]]);
    poly(C.d, [[-6, 0], [14, -1], [31, 0], [32, 2], [14, 3], [-6, 6]]);
    for (let x = 12; x < 31; x += 5) poly(C.w, [[x, 2], [x + 3.4, 2], [x + 2, 8]]); poly(C.w, [[28, 2], [33, 2], [32, 11]]); // fangs
    poly(C.k, [[6, -10], [17, -8], [14, -3], [7, -5]]); poly(C.g, [[8, -8], [15, -7], [13, -4], [9, -5]]); // the eye
    poly(C.k, [[29, -5], [32, -4], [30, -2]]); // the nostril
    g.restore();
    // hard pixels, and the outline round them
    const img = g.getImageData(0, 0, S, S), d = img.data, on = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) { if (d[i * 4 + 3] < 120) { d[i * 4 + 3] = 0; continue; } on[i] = 1; let best = 0, far = 1e9; RGB.forEach((q, n) => { const e = (d[i * 4] - q[0]) ** 2 + (d[i * 4 + 1] - q[1]) ** 2 + (d[i * 4 + 2] - q[2]) ** 2; if (e < far) { far = e; best = n; } }); [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = RGB[best]; d[i * 4 + 3] = 255; }
    for (let i = 0; i < S * S; i++) if (!on[i] && (on[i - 1] || on[i + 1] || on[i - S] || on[i + S])) { [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = RGB[0]; d[i * 4 + 3] = 255; }
    g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0); HEADS.set(key, c); return c;
  }
  function head(g, x, y, a, gape, big = 100) { const c = headArt(((Math.round(a / (Math.PI * 2) * 48) % 48) + 48) % 48, gape, big); g.drawImage(c, even(x) - c.width, even(y) - c.height, c.width * 2, c.height * 2); }
  // a neck of venom through these points [x, y, half]: thick at the root or at the head as they say, lit from above, with spines
  function neck(g, pts, t, gone) {
    const cells = new Map();
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay, ar] = pts[i - 1], [bx, by, br] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 4));
      for (let j = 0; j <= n; j++) {
        const f = j / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, r = ar + (br - ar) * f;
        if (gone && rnd(i * 17 + j * 5) < gone * 1.2) continue;
        for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) { if (dx * dx + dy * dy > r * r + 2) continue; const X = even(x + dx), Y = even(y + dy + gone * gone * 26), lit = (dy + dx * .4) / r, col = lit < -.55 ? C.l : lit > .5 ? C.d : ((i + j) % 5 === 0 && lit > 0) ? C.d : C.m; const key = X + ',' + Y, old = cells.get(key); if (!old || col !== C.d) cells.set(key, [X, Y, col]); }
      }
    }
    inked(g, cells);
    if (!gone) for (let i = 1; i < pts.length - 1; i += 2) { const [x, y, r] = pts[i]; dot(g, C.k, x - 2, y - r - 6, 6, 6); dot(g, C.l, x, y - r - 4, 2, 4); }
    for (let i = 1; i < pts.length; i += 2) { const [x, y, r] = pts[i], u = (t * 1.6 + rnd(i * 3.7)) % 1; dot(g, i % 4 === 1 ? C.g : C.m, x + (rnd(i) - .5) * r, y + r + u * 20, u < .5 ? 4 : 2, 4); }
  }
  // how far the lunge has come (0..1) at this age in seconds
  const reachAt = (t) => { const k = Math.min(1, Math.max(0, (t - .06) / Z.lunge)); return 1 - (1 - k) * (1 - k); };
  // one neck and its head, from just ahead of the pirate to `far` pixels out, swung `off` to one side and `lift` above the ground
  function serpent(g, q, far, off, lift, big, phase, from) {
    const c = Math.cos(q.a), s = Math.sin(q.a), px = -s, py = c, t = q.t, gone = Math.max(0, (t - Z.melt) / .4);
    if (gone >= 1) return;
    const len = from + far, pts = [], N = Math.max(3, Math.round(len / 16));
    for (let i = 0; i <= N; i++) {
      const f = i / N, along = from + far * f, wave = Math.sin(f * 7 - t * 16 + phase) * 9 * Math.sin(f * Math.PI), side = off * Math.sin(f * Math.PI * .5) + wave;
      pts.push([q.x + c * along + px * side, q.y + s * along + py * side * .7 - 22 - lift * Math.sin(f * Math.PI * .8), (5 + f * 6) * big / 100]);
    }
    neck(g, pts, t, gone);
    if (gone < .6) { const [hx, hy] = pts[N], [bx, by] = pts[N - 1], aim = Math.atan2(hy - by, hx - bx) * .35 + q.a * .65 + Math.atan2(Math.sin(Math.atan2(hy - by, hx - bx) - q.a), 1) * .1, a = Math.cos(q.a - aim) > .5 ? aim : q.a, gape = t > Z.lunge + .06 && t < Z.lunge + .06 + Z.bite + .12 ? 0 : t < .1 ? 1 : 2; head(g, hx, hy + gone * gone * 26, a, gape, big); }
  }
  function dragon(g, q) {
    const k = reachAt(q.t), far = Z.far * k, grow = Math.min(1, q.t / .14);
    // they burst out ahead of the pirate, never on their face; up and down the screen the three fan wider and stagger, or they pile into one
    const up = Math.abs(Math.sin(q.a)), from = 44 - 30 * k, wide = 34 + 34 * up, short = .72 - .2 * up;
    const side = [() => serpent(g, q, far * short, -wide, 20, 66, 2.1, from), () => serpent(g, q, far * short, wide, 4, 66, 4.2, from)];
    side[0](); serpent(g, q, far, 0, 26, Math.round(80 + 40 * grow), 0, from); side[1]();
  }
  function hydraCast(c, m, mine, W) {
    HYDRAS.push({ x: Math.round(c.x), y: Math.round(c.y), a: c.a, m, mine, t: 0, done: new Set(), bit: 0 });
    add({ kind: 'trail', x: Math.round(c.x), y: Math.round(c.y), a: c.a, t0: performance.now() });
    if (near(c, W)) { W.shake(4); W.noise(.5, .18, 500); W.tone(130, .5, 'sawtooth', .09, -60); W.tone(360, .35, 'square', .03, -200); }
  }
  function hydras(W, dt) {
    for (let n = HYDRAS.length - 1; n >= 0; n--) {
      const q = HYDRAS[n]; q.t += dt; const far = 14 + Z.far * reachAt(q.t), c = Math.cos(q.a), s = Math.sin(q.a);
      if (q.mine && q.t < Z.lunge + Z.bite + .1) for (const t of W.targets()) {
        const dx = t.x - q.x, dy = t.y - q.y, along = dx * c + dy * s, off = Math.abs(dy * c - dx * s);
        if (q.done.has(t) || along < -4 || along - t.r > far + 20 || off > Z.wide + t.r + along * .06 || !W.clear(q.x, q.y, t.x, t.y)) continue;
        q.done.add(t); W.damage(t, { ...q.m, m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_hydra', hydra: 1, stag: q.m.stag, knock: 26 }, q.a);
      }
      if (!q.bit && q.t > Z.lunge + .06) { q.bit = 1; const x = Math.round(q.x + c * (Z.far + 30)), y = Math.round(q.y + s * (Z.far + 30) - 22), t0 = performance.now(); add({ kind: 'hit', x, y, n: 3, t0 }); add({ kind: 'pool', x, y: y + 24, n: 5, t0 }); if (near(q, W)) { W.shake(6); W.noise(.2, .2, 1800); W.tone(80, .25, 'square', .09, -30); } }
      if (q.t > Z.melt + .45) HYDRAS.splice(n, 1);
    }
  }
  // the venom the dragon drips along its way
  function trail(g, q, k) { const c = Math.cos(q.a), s = Math.sin(q.a), run = Math.min(1, k * 7); for (let i = 1; i <= 9; i++) { const f = i / 9; if (f > run) break; const off = (rnd(q.x + i * 3.7) - .5) * 34, x = Math.round(q.x + c * (20 + f * Z.far) - s * off), y = Math.round(q.y + s * (20 + f * Z.far) + c * off * .6); pool(g, { x, y, n: 1 + (i % 3) }, k); } }
  // the pirate while the venom gathers: it boils up round the arms and two eyes open behind them
  function coiling(g, p, s, o, fx) {
    const m = p.move, t = p.t, { R, hand } = painted(s, o), X = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1, k = Math.min(1, t / m.wu);
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    for (let i = 0; i < 46; i++) { const a = rnd(i * 2.3) * 6.283 + t * 3, u = (t * 1.8 + rnd(i * 7.7)) % 1, d = 14 + rnd(i * 5.1) * 26 * k; if (rnd(i * 8.9) < k) dot(g, i % 7 === 0 ? C.g : i % 2 ? C.m : C.l, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * .45 - u * 26 * k, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
    // two necks rise wide of the shoulders, their heads looking out so the pirate stays in plain sight
    for (const side of [-1, 1]) { const pts = [], h = 74 * k; for (let i = 0; i <= 5; i++) { const f = i / 5; pts.push([p.x + side * (10 + 46 * Math.sin(f * 1.57) * k) + Math.sin(f * 5 + t * 12) * 3, p.y - 10 - h * f, 3 + 3 * f]); } neck(g, pts, t, 0); if (k > .35) { const [hx, hy] = pts[5]; head(g, hx + side * 6, hy, side < 0 ? Math.PI : 0, k > .8 ? 2 : 1, 54); } }
    if (!window.PX.stand(g, R, X, Y, fx.tint, fx.alpha)) window.PX.place(g, R, { x: X - 24, y: Y - 61 });
    for (const h of [hand.l, hand.r]) { const [x, y] = at(h); glove(g, x, y, t, 5, Math.round(k * 4)); }
    return true;
  }

  // ---------- the pirate during a blow ----------
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    if (p.state !== 'attack' || !p.move) return false;
    if (clip === 'cast:doku_hydra') return p.t < p.move.wu ? coiling(ctx, p, s, o, fx) : false;
    const armed = !bareKind(p.wb.kind), n = armed ? stepOfWeapon(p, clip) : nOf(clip); if (n < 0 || (armed && !K.armed(p, W.player))) return false;
    const m = p.move, t = p.t, hit = t - m.wu, dir = o.dir, X = Math.round(p.x), Y = Math.round(p.y);
    const fine = armed && !window.CHUNK ? steel(s, o) : null, look = armed ? s : { ...s, weapon: 'unarmed', stow: bareKind(s.weapon) ? s.stow : s.weapon }, { R, L, hand } = painted(look, o), big = R.big || 1;
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    const pix = armed ? (L ? L.held.map(([x, y]) => [x, y, Math.min(Math.hypot(x - hand.r[0], y - hand.r[1]), Math.hypot(x - hand.l[0], y - hand.l[1]))]) : fine || steel(s, o)) : null;
    const hands = [['l', at(hand.l)], ['r', at(hand.r)]];
    const fists = () => { if (armed) return; for (const [side, [x, y]] of hands) glove(ctx, x, y, t, side === 'l' ? 3 : 8, HAND[n] === 'both' || HAND[n] === side ? Math.round(Math.min(1, t / m.wu) * (n === 3 ? 2 : 1)) : 0); };
    const swing = () => { if (hit >= 0 && hit < m.act + .2) strike(ctx, n, p, X, Y, hit / (m.act + .2)); };
    const behind = dir === 2;
    if (behind) { fists(); swing(); }
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    if (armed) soak(ctx, pix, at, t, n);
    if (!behind) { fists(); swing(); }
    // venom is drawn to the hands while the blow is wound up
    if (t < m.wu) for (const [side, [x, y]] of hands) { if (HAND[n] !== 'both' && HAND[n] !== side) continue; for (let i = 0; i < 9; i++) { const a = i * .7 + t * 5, d = (1 - ((t * 3 + rnd(i * 7 + n)) % 1)) * (n === 3 ? 24 : 16) + 5; dot(ctx, i % 4 === 0 ? C.g : i % 2 ? C.l : C.m, x + Math.cos(a) * d, y + Math.sin(a) * d * .8, i % 3 ? 2 : 4, 2); } }
    return true;
  }

  // ================= sounds =================
  const near = (q, W) => Math.hypot(q.x - W.player.x, q.y - W.player.y) < 340;
  const swingSound = (n, W) => { W.noise(.12 + n * .03, .08, 1500 - n * 200); W.tone(260 - n * 30, .12, 'sawtooth', .03, -90); if (n === 3) { W.noise(.4, .14, 700); W.tone(110, .35, 'sawtooth', .07, -40); } };
  const hitSound = (n, W) => { W.noise(.1 + n * .02, .14, 900); W.tone(180 - n * 20, .14, 'square', .03, -70); [620, 470].forEach((f, i) => W.tone(f + n * 30, .08, 'sine', .04, 200, .04 + i * .05)); };
  function spark(q, W) { const t0 = performance.now(); if (!add({ kind: 'hit', x: q.x, y: q.y, n: q.n, t0 })) return false; add({ kind: 'pool', x: q.x, y: q.y + 20, n: q.n, t0 }); if (near(q, W)) hitSound(q.n, W); return true; }

  K.add({
    id: 'doku',
    fruit: {
      name: 'Doku Doku no Mi', type: 'Paramecia', rarity: 'epic', color: '#c867e6', dark: '#3d0f5c', role: 'Venom and area denial', off: true, moves: [hydra],
      passive: 'Your blows poison.', desc: 'A dark purple fruit that sweats something you should not touch.',
    },
    icons: { fruit_doku: window.PX && window.PX.ICONS.fruit },
    casts,
    status: { doku_venom: { light: true, max: POISON.time, draw: venomed, tick: (W, e, dt, mark) => { mark.acc = (mark.acc || 0) + dt; if (mark.acc >= POISON.tick) { mark.acc -= POISON.tick; W.drain(e, mark.v * POISON.tick, mark.by, C.l); } } } },
    cast: (F, move, c, mine, W) => { if (move.cast !== 'doku_hydra') return false; hydraCast(c, move, mine, W); return true; },
    sound: () => true,
    world: (W, dt) => hydras(W, dt),
    things: (add, ctx) => { for (const q of HYDRAS) add(q.y + Math.sin(q.a) * Z.far * reachAt(q.t) + 6, () => dragon(ctx, q), q); },
    // bare hands: the four strikes of the fruit. A weapon keeps its own combo, numbers and reach, soaked in venom
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'doku' + (n + 1), mv: M1[n] }; },
    tick: (p, dt, W) => { const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.dokuSwung && p.t >= m.wu * .85) { m.dokuSwung = 1; swingSound(n, W); } },
    // every blow of the combo poisons
    hit: (t, m, ang, dmg, W) => {
      if (m.hydra) { add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: 2, t0: performance.now() }); return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * Z.venom)) }; }
      const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return;
      const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n };
      if (spark(q, W)) { if (W.keeps()) W.send('doku', 'spark', q); else W.request('doku', 'spark', q); }
      return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) };
    },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('doku', 'spark', q); },
    body,
    under: (ctx, now) => { for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'pool') pool(ctx, q, Math.max(0, now - q.t0) / LIFE.pool); else if (q.kind === 'trail') trail(ctx, q, Math.max(0, now - q.t0) / LIFE.trail); },
    over: (ctx, now) => { for (const q of FX) if (q.kind === 'hit') { const k = Math.max(0, now - q.t0) / LIFE.hit; if (k < 1) splat(ctx, q, k); } },
    leave: () => { FX.length = 0; HYDRAS.length = 0; },
    reset: () => { FX.length = 0; HYDRAS.length = 0; },
  });
})();
