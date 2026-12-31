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

  // Z, Hydra: one great venom dragon pours out of your arm and lunges. It bites whatever is in its way, once, and poisons it
  const Z = { dmg: 200, stag: 70, far: 200, wide: 22, lunge: .34, bite: .12, melt: .6, venom: .1 };
  casts.doku_hydra = [[0, {}], [.35, { r: [2, 2], l: [0, 3], lean: -2, crouch: 3, wide: 4 }], [.75, { r: [5, -3], l: [-3, 2], lean: -4, crouch: 4, wide: 5 }], [1, { r: [4, -2], l: [-4, 2], lean: -5, crouch: 5, wide: 6 }], [1.2, { r: [14, -1], l: [-5, 3], lean: 6, crouch: 2, wide: 6 }], [2.2, { r: [15, -1], l: [-6, 3], lean: 7, crouch: 3, wide: 6 }], [2.7, { r: [8, 4], l: [1, 4], lean: 2, crouch: 1, wide: 3 }], [3, {}]];
  const hydra = K.move('Hydra', 'A great dragon of venom pours out of your arm and lunges. It bites everything in its way and poisons it.', 'doku_hydra', Z.dmg, [.4, .2, .4], 22, Z.stag, 7, { short: 'Hydra' });

  // X, Chloro Ball: a ball of venom is thrown. Where it lands it bursts into a cloud that stays, and whoever stands in it is hurt and poisoned
  const CL = { dmg: 120, stag: 40, speed: 330, far: 190, burst: 46, life: 5, cloud: 52, every: .7, tick: 16 };
  casts.doku_ball = [[0, {}], [.4, { r: [-3, -8], l: [5, 1], lean: -3, crouch: 2, wide: 4 }], [.8, { r: [-6, -10], l: [6, 1], lean: -5, crouch: 3, wide: 5 }], [1, { r: [-7, -9], l: [7, 1], lean: -6, crouch: 3, wide: 5 }], [1.25, { r: [13, -3], l: [-3, 3], lean: 6, crouch: 2, wide: 6 }], [2.2, { r: [11, 7], l: [-4, 3], lean: 7, crouch: 3, wide: 6 }], [2.7, { r: [6, 4], l: [1, 4], lean: 2, crouch: 1, wide: 3 }], [3, {}]];
  const chloro = K.move('Chloro Ball', 'A thrown ball of venom that bursts into a poison cloud. The cloud stays, and hurts whoever stands in it.', 'doku_ball', CL.dmg, [.35, .15, .35], 32, CL.stag, 12, { short: 'Chloro' });

  // C, Venom Demon, Hell's Judgment: a giant demon of venom rises behind you, slams the ground and floods it. Columns of venom erupt under whoever it reaches
  const DM = { dmg: 280, stag: 80, slam: .74, spread: .42, reach: 170, life: 4.9, every: .7, tick: 30 };
  casts.doku_demon = [[0, {}], [.4, { r: [3, -6], l: [3, -6], lean: -2, crouch: 3, wide: 5 }], [.8, { r: [1, -13], l: [1, -13], lean: -5, crouch: 1, wide: 6 }], [1, { r: [0, -14], l: [0, -14], lean: -6, crouch: 1, wide: 7 }], [1.7, { r: [0, -15], l: [0, -15], lean: -7, crouch: 1, wide: 7 }], [2, { r: [10, 9], l: [10, 9], lean: 6, crouch: 7, wide: 8 }], [2.3, { r: [10, 10], l: [10, 10], lean: 6, crouch: 7, wide: 8 }], [2.7, { r: [6, 5], l: [4, 5], lean: 2, crouch: 2, wide: 4 }], [3, {}]];
  const demon = K.move('Venom Demon', 'Hell\'s Judgment: a giant demon of venom rises behind you, slams the ground and floods it with venom.', 'doku_demon', DM.dmg, [.45, .25, .55], 44, DM.stag, 22, { short: 'Demon' });

  // ================= pictures: chunky pixels (2x2), own colours. The outline of the venom is a darker purple, not black (Nick) =================
  const C = { k: '#3d0f5c', d: '#6e1f9c', m: '#a43bd0', l: '#d46cf0', w: '#f6d0ff', g: '#a6ee52', G: '#4d8a1e' };
  const even = (v) => Math.round(v / 2) * 2;
  const dot = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  const rnd = (s) => { const v = Math.sin(s * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };
  // a set of 2x2 cells ('x,y' -> colour) with the outline round it
  function inked(g, cells, line = C.k) {
    for (const [x, y] of cells.values()) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has(x + a + ',' + (y + b))) dot(g, line, x + a, y + b);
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
  const LIFE = { hit: 420, pool: 1600, trail: 2200, crest: 380, boom: 1000 };
  // where a blow lands: a burst of venom, drops that fall
  function splat(g, q, k) {
    const s = 1 + q.n * .22;
    if (k < .35) { const R = (8 + k * 36) * s; for (let i = 0; i < 7; i++) { const a = i * .698 + q.n, d = R * (.6 + rnd(q.x + i) * .6); if (i % 3) dot(g, i % 2 ? C.l : C.m, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .8, 4, 4); else blob(g, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .8, 2); } if (k < .15) blob(g, q.x, q.y, even(4 * s)); }
    for (let i = 0; i < 12 + q.n * 3; i++) { const a = rnd(q.y + i * 3.1) * 6.283, v = (10 + rnd(i * 5.3) * 26) * s, x = q.x + Math.cos(a) * v * k, y = q.y + Math.sin(a) * v * k * .6 - 30 * k + 60 * k * k; if (k > .75 && i % 2) continue; dot(g, i % 4 === 0 ? C.g : i % 2 ? C.l : C.m, x, y, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
  }
  // and the stain it leaves on the ground, with bubbles that rise from it
  function pool(g, q, k, C_ = C) {
    const R = (9 + q.n * 3) * Math.min(1, .4 + k * 4), fade = Math.min(1, (1 - k) * 2.5), was = g.globalAlpha;
    g.globalAlpha = was * .75 * fade;
    for (let y = -R; y <= R; y += 2) for (let x = -R * 1.5; x <= R * 1.5; x += 2) { const d = Math.hypot(x / 1.5, y) / R + (rnd(Math.floor(x / 4) * 3.1 + Math.floor(y / 4) * 7.7 + q.x) - .5) * .4; if (d < 1) dot(g, d > .72 ? C_.d : rnd(x * 2.3 + y) > .9 ? C_.l : C_.m, q.x + x, q.y + y * .55); }
    g.globalAlpha = was * fade;
    for (let i = 0; i < 4; i++) { const u = (k * 3 + rnd(q.x + i)) % 1; if (u < .7) dot(g, i % 2 ? C_.g : C_.l, q.x + (rnd(q.y + i * 5) - .5) * R * 2, q.y - u * 8, u < .4 ? 4 : 2, u < .4 ? 4 : 2); }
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
  // the Hydra is liquid venom, drawn from Nick's examples: a glossy blue-violet, a darker rim inside, a near-black violet line round it
  const H = { k: '#1b0060', d: '#3f10c8', m: '#7b3dff', l: '#a97eff', w: '#eee4ff', g: '#eee4ff' };
  const PAL = [H.k, H.d, H.m, H.l, H.w];
  const RGB = PAL.map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  // a dragon's head, painted once for each way it points and each gape of its jaws, one canvas pixel to one art pixel
  function headArt(turn, gape, big) {
    const key = turn + ',' + gape + ',' + big; let c = HEADS.get(key); if (c) return c;
    const S = 112, a = turn / 48 * Math.PI * 2; c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(S / 2, S / 2); g.rotate(a); if (Math.cos(a) < -.01) g.scale(1, -1); g.scale(big / 100, big / 100);
    const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    const stroke = (col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const open = [.1, .55, .95][gape];
    // the crest swept back off the skull
    for (const [mid, tip] of [[[-12, -22], [-34, -27]], [[-20, -11], [-42, -9]], [[-18, 3], [-34, 8]], [[-10, 14], [-22, 22]]]) { poly(H.m, [[4, -9], mid, tip, [mid[0] + 8, mid[1] + 8], [-2, 5]]); stroke(H.l, 1.6, [[2, -8], mid, tip]); }
    poly(H.k, [[0, 0], [30 * Math.cos(open * .45), -30 * Math.sin(open * .45)], [28 * Math.cos(open * .8), 28 * Math.sin(open * .8) + 3], [0, 8]]); // inside the mouth
    // the lower jaw: a long bar with a comb of round fangs
    g.save(); g.translate(1, 4); g.rotate(open * .8);
    for (let x = 12; x < 34; x += 6) stroke(H.l, 3.4, [[x, 3], [x + 2.5, -5 - (x > 26 ? 3 : 0)]]);
    poly(H.m, [[-5, -2], [32, 1], [35, 4], [30, 8], [6, 10], [-6, 7]]); stroke(H.l, 1.6, [[2, 2], [30, 3]]);
    g.restore();
    // the upper skull and its comb
    g.save(); g.rotate(-open * .45);
    for (let x = 14; x < 38; x += 6) stroke(H.l, 3.4, [[x, -3], [x + 2.5, 5 + (x > 30 ? 4 : 0)]]);
    poly(H.m, [[-8, -7], [-2, -13], [9, -14], [18, -10], [36, -10], [41, -6], [39, -2], [14, -1], [6, 3], [-8, 8]]);
    stroke(H.l, 2.6, [[-2, -10], [9, -11], [18, -7.5], [36, -7.5]]);
    poly(H.m, [[2, -12], [8, -21], [13, -13]]); poly(H.m, [[24, -9], [30, -16], [33, -9]]); stroke(H.l, 2.4, [[2, -13], [10, -13], [18, -9]]); // brow and nose horns
    poly(H.k, [[5, -9], [16, -7], [12, -3], [6, -5]]); poly(H.w, [[7, -7.5], [14.5, -6.5], [11.5, -4.5]]); // the eye
    g.restore();
    // hard pixels, a dark rim just inside the edge, and the line round them
    const img = g.getImageData(0, 0, S, S), d = img.data, on = new Uint8Array(S * S);
    for (let i = 0; i < S * S; i++) { if (d[i * 4 + 3] < 120) { d[i * 4 + 3] = 0; continue; } on[i] = 1; let best = 0, far = 1e9; RGB.forEach((q, n) => { const e = (d[i * 4] - q[0]) ** 2 + (d[i * 4 + 1] - q[1]) ** 2 + (d[i * 4 + 2] - q[2]) ** 2; if (e < far) { far = e; best = n; } }); [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = RGB[best]; d[i * 4 + 3] = 255; on[i] = 1 + best; }
    for (let i = 0; i < S * S; i++) {
      const by = on[i - 1] && on[i + 1] && on[i - S] && on[i + S];
      if (on[i] === 3 && !by) [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = RGB[1];
      if (!on[i] && (on[i - 1] || on[i + 1] || on[i - S] || on[i + S])) { [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = RGB[0]; d[i * 4 + 3] = 255; }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0); HEADS.set(key, c); return c;
  }
  function head(g, x, y, a, gape, big = 100) { const c = headArt(((Math.round(a / (Math.PI * 2) * 48) % 48) + 48) % 48, gape, big); g.drawImage(c, even(x) - c.width, even(y) - c.height, c.width * 2, c.height * 2); }
  // cells of liquid venom -> glossy: a dark rim, a bright streak up and to the left, the line round it
  function gloss(g, set, pal = H) {
    const has = (x, y) => set.has(x + ',' + y), cells = new Map();
    for (const [key, [x, y]] of set) cells.set(key, [x, y, !(has(x - 2, y) && has(x + 2, y) && has(x, y - 2) && has(x, y + 2)) ? pal.d : !has(x - 6, y - 6) ? pal.l : !has(x + 6, y + 6) ? pal.d : pal.m]);
    inked(g, cells, pal.k);
  }
  const fill = (set, x, y, r) => { for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) { if (dx * dx + dy * dy > r * r + 2) continue; const X = even(x + dx), Y = even(y + dy); set.set(X + ',' + Y, [X, Y]); } };
  // a neck of venom through these points [x, y, half]: lumps flow up it, curled fins stand along its back and drops fall from it
  function neck(g, pts, t, gone) {
    const set = new Map(), shine = []; let run = 0;
    if (gone) { // it comes apart into drops that sag, fall and shrink
      for (let i = 0; i < pts.length; i++) { const [x, y, r] = pts[i], R = even(r * (1.15 - gone)); if (R >= 2) fill(set, x + (rnd(i * 3.3) - .5) * 14 * gone, y + gone * gone * (14 + rnd(i * 5.7) * 34), R); if (gone < .7) fill(set, x + (rnd(i * 9.1) - .5) * 20, y + gone * (20 + rnd(i) * 30), 2); }
      gloss(g, set); return;
    }
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay, ar] = pts[i - 1], [bx, by, br] = pts[i], len = Math.hypot(bx - ax, by - ay) || 1, n = Math.max(1, Math.ceil(len / 3)), tx = (bx - ax) / len, ty = (by - ay) / len, up = tx >= 0 ? 1 : -1;
      for (let j = 0; j <= n; j++) {
        const f = j / n, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, r = (ar + (br - ar) * f) * (1 + .2 * Math.sin((run + len * f) * .3 - t * 18));
        fill(set, x, y, r); if (j === 0 && i % 2 === 0) shine.push([x - r * .35, y - r * .45]);
      }
      if (i % 3 === 1) { const r = br, nx = ty * up, ny = -tx * up; for (let v = 0; v <= r + 5; v += 2) fill(set, bx + nx * (r + v * .8) - tx * v * v * .09, by + ny * (r + v * .8) - ty * v * v * .09, Math.max(1, 4 - v / 3)); }
      run += len;
    }
    gloss(g, set);
    for (const [x, y] of shine) { dot(g, H.w, x, y, 4, 2); dot(g, H.w, x - 2, y + 2, 2, 2); }
    for (let i = 1; i < pts.length; i += 2) { const [x, y, r] = pts[i], u = (t * 1.6 + rnd(i * 3.7)) % 1, X = x + (rnd(i) - .5) * r, Y = y + r + u * 22; dot(g, H.k, X - 2, Y - 2, 6, u < .5 ? 8 : 6); dot(g, H.m, X, Y, 2, u < .5 ? 4 : 2); }
  }
  // the splash of a bite: two curled waves of venom with round fingers
  function crest(g, q, k) {
    if (k >= 1) return;
    for (let b = 0; b < 6.3; b += .07) { const R = 10 + 50 * Math.sqrt(k); if (rnd(Math.floor(b * 9)) < k * .9) continue; dot(g, H.k, q.x + Math.cos(b) * R, q.y + 26 + Math.sin(b) * R * .42, 4, 4); dot(g, k < .5 ? H.w : H.l, q.x + Math.cos(b) * R, q.y + 24 + Math.sin(b) * R * .42, 4, 2); }
    if (k < .3) for (let i = 0; i < 12; i++) { const b = i * .524 + q.a, len = (i % 2 ? 24 : 42) * (1 - k * 1.6); for (let v = 10 + k * 60; v < len + k * 60; v += 2) dot(g, v < 26 + k * 60 ? H.w : H.l, q.x + Math.cos(b) * v, q.y + Math.sin(b) * v * .8, v < 26 + k * 60 ? 4 : 2, v < 26 + k * 60 ? 4 : 2); }
    for (const side of [-1, 1]) {
      const set = new Map(), R = 12 + 24 * Math.sqrt(k), thick = 5 * (1 - k) + 1;
      for (let u = 0; u <= 1; u += .03) { const a = q.a + side * (.25 + u * 1.7); fill(set, q.x + Math.cos(a) * R, q.y + Math.sin(a) * R * .85, thick * Math.sin(.4 + u * 2.3)); }
      for (let i = 0; i < 5; i++) { const a = q.a + side * (.4 + i * .34), len = (12 + rnd(i + side) * 10) * Math.min(1, k * 3); for (let v = 0; v <= len; v += 2) { const b = a + side * v * .012; fill(set, q.x + Math.cos(b) * (R + v), q.y + Math.sin(b) * (R + v) * .85 + k * k * v * 1.4, (v > len - 3 ? 4 : 2) * (1 - k * .6)); } }
      gloss(g, set);
    }
  }
  // how far the lunge has come (0..1) at this age in seconds
  const reachAt = (t) => { const k = Math.min(1, Math.max(0, (t - .06) / Z.lunge)); return 1 - (1 - k) * (1 - k); };
  // one neck and its head, from the pirate's back to `far` pixels out, swung `off` to one side and `lift` above the ground
  const handOf = (q) => q.hand || [q.x + Math.cos(q.a) * 18, q.y - 20 + Math.sin(q.a) * 12];
  // the dragon at this moment: the line of its neck from the hand to the skull, and its head
  function shape(q) {
    const c = Math.cos(q.a), s = Math.sin(q.a), px = -s, py = c, t = q.t, k = reachAt(t), gone = Math.max(0, (t - Z.melt) / .4);
    if (gone >= 1) return null;
    const [x0, y0] = handOf(q), end = 74 + (Z.far - 60) * k, ex = q.x + c * end, ey = q.y + s * end - 26, pts = [], N = Math.max(6, Math.round(Math.hypot(ex - x0, ey - y0) / 15));
    const flank = (x0 < q.x - 1 ? -1 : 1) * 30 * s * s;
    for (let i = 0; i <= N; i++) {
      // it corkscrews out of the arm: the coil is wide while it flies and pulls straight as it bites
      const f = i / N, wave = Math.sin(f * 9 - t * 17) * (10 + 16 * (1 - k)) * Math.sin(f * Math.PI), rise = 20 * Math.sin(f * Math.PI * .85) * Math.abs(c);
      pts.push([x0 + (ex - x0) * f + px * wave + flank * Math.min(1, f * 5) * (1 - f * .6), y0 + (ey - y0) * f + py * wave * .8 - rise, f < .22 ? 5 + f * 24 : 10 - (f - .22) * 2.5]);
    }
    const [hx, hy] = pts[N], [bx, by] = pts[N - 1], turn = Math.atan2(hy - by, hx - bx), a = Math.cos(q.a - turn) > .85 ? turn : q.a;
    return { pts, t, k, gone, a, x: hx, y: hy, big: Math.round(42 + 18 * Math.min(1, t / .14)), gape: t > Z.lunge + .06 && t < Z.lunge + .06 + Z.bite + .12 ? 0 : t < .1 ? 1 : 2 };
  }
  // where a point of the head picture lands on screen
  function spot(x, y, a, big, lx, ly) { const fy = Math.cos(a) < -.01 ? -ly : ly, k = big / 50; return [x + (lx * Math.cos(a) - fy * Math.sin(a)) * k, y + (lx * Math.sin(a) + fy * Math.cos(a)) * k]; }
  function face(g, x, y, a, gape, big, t) {
    const set = new Map();
    for (const side of [-1, 1]) for (let u = 0; u <= 1; u += .04) { const [wx, wy] = spot(x, y, a, big, 34 - u * 58, side * (6 + u * 18 + Math.sin(u * 9 - t * 20) * 5 * u)); fill(set, wx, wy, u > .85 ? 1 : u > .5 ? 2 : 3); } // two long whiskers stream back
    gloss(g, set);
    head(g, x, y, a, gape, big);
    // the eye burns
    const [ex, ey] = spot(x, y, a, big, 11, -7 - gape * 3);
    for (let i = 5; i >= 1; i--) { const [tx, ty] = spot(x, y, a, big, 11 - i * 6, -8 - gape * 3 - i * 1.6 + Math.sin(t * 30 + i) * 1.5); dot(g, i < 3 ? H.w : H.l, tx, ty, i < 3 ? 4 : 2, i < 3 ? 4 : 2); }
    dot(g, H.w, ex - 4, ey - 2, 10, 4); dot(g, H.w, ex - 2, ey - 4, 4, 8);
  }
  // whatever pours out of the arm never crosses the pirate's face
  function offFace(g, x, y, draw) { g.save(); g.beginPath(); g.rect(x - 2000, y - 2000, 4000, 4000); g.ellipse(x, y - 33, 10, 10, 0, 0, 6.3); g.clip('evenodd'); draw(); g.restore(); }
  function dragonDraw(g, q) { offFace(g, q.x, q.y, () => dragonBody(g, q)); }
  function dragonBody(g, q) {
    const n = shape(q); if (!n) return;
    const { pts, t, gone } = n;
    neck(g, pts, t, gone);
    if (!gone) {
      // pale belly plates under the neck
      for (let i = 2; i < pts.length - 1; i++) { const [x, y, r] = pts[i], [bx, by] = pts[i - 1], d = Math.hypot(x - bx, y - by) || 1, tx = (x - bx) / d, ty = (y - by) / d, up = tx >= 0 ? 1 : -1; for (let v = -.7; v <= .7; v += .12) dot(g, H.l, x - ty * up * r * .55 + tx * (v * v * 7) - ty * up * v * 1, y + tx * up * r * .55 + ty * (v * v * 7) + v * r * .5 * Math.abs(ty), 2, 2); }
      // drops of venom spiral round it
      for (let i = 0; i < 16; i++) { const f = (i / 16 + t * 1.5) % 1, j = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1))), u = f * (pts.length - 1) - j, x = pts[j][0] + (pts[j + 1][0] - pts[j][0]) * u, y = pts[j][1] + (pts[j + 1][1] - pts[j][1]) * u, o = Math.sin(f * 15 + t * 9 + i * 2.1) * (pts[j][2] + 9), px = -Math.sin(q.a), py = Math.cos(q.a); const X = x + px * o, Y = y + py * o, col = i % 4 ? H.l : H.w; dot(g, H.k, X - 2, Y, 8, 4); dot(g, H.k, X, Y - 4, 4, 10); dot(g, col, X, Y, 4, 4); dot(g, col, X, Y - 2, 2, 2); }
    }
    // speed lines while it flies
    if (t > .07 && t < .06 + Z.lunge) for (let i = 0; i < 9; i++) { const back = 20 + rnd(i * 3.3) * 90, side = (rnd(i * 7.1) - .5) * 90, len = 14 + rnd(i) * 26, c = Math.cos(q.a), s = Math.sin(q.a); for (let v = 0; v < len; v += 2) dot(g, i % 2 ? H.w : H.l, n.x - c * (back + v) - s * side, n.y - s * (back + v) + c * side, 2, 2); }
    if (gone < .35) face(g, n.x, n.y + gone * gone * 30, n.a, n.gape, n.big, t);
    else { const set = new Map(); for (let i = 0; i < 9; i++) fill(set, n.x + Math.cos(n.a) * 26 + (rnd(i * 2.7) - .5) * 60, n.y + Math.sin(n.a) * 26 + (rnd(i * 4.9) - .5) * 36 + gone * gone * (16 + rnd(i) * 34), even(10 * (1 - gone)) + 2); gloss(g, set); }
  }
  // venom sheathes the arm the dragon comes out of, from shoulder to fist
  function sheath(g, sx, sy, hx, hy, k, t) {
    if (k <= 0) return;
    const set = new Map();
    for (let u = 0; u <= 1; u += .06) fill(set, sx + (hx - sx) * u, sy + (hy - sy) * u, even((2 + 2 * u + Math.sin(u * 9 - t * 22)) * k) + 1);
    fill(set, hx, hy, even(5 * k) + 1); gloss(g, set);
    for (let i = 0; i < 4; i++) { const u = (t * 2 + rnd(i * 5.5)) % 1; dot(g, i % 2 ? H.l : H.m, sx + (hx - sx) * rnd(i * 2.2), sy + (hy - sy) * rnd(i * 2.2) + 6 + u * 16, 2, 4); }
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
      if (!q.bit && q.t > Z.lunge + .06) { q.bit = 1; const x = Math.round(q.x + c * (Z.far + 30)), y = Math.round(q.y + s * (Z.far + 30) - 22), t0 = performance.now(); add({ kind: 'crest', x, y, a: q.a, t0 }); add({ kind: 'hit', x, y, n: 3, t0 }); add({ kind: 'pool', x, y: y + 24, n: 5, venom: H, t0 }); if (near(q, W)) { W.shake(8); W.noise(.3, .22, 1800); W.noise(.45, .12, 400); W.tone(80, .25, 'square', .09, -30); } }
      if (q.t > Z.melt + .45) HYDRAS.splice(n, 1);
    }
  }
  // the venom the dragon drips along its way
  function trail(g, q, k) { const c = Math.cos(q.a), s = Math.sin(q.a), run = Math.min(1, k * 7); for (let i = 1; i <= 9; i++) { const f = i / 9; if (f > run) break; const off = (rnd(q.x + i * 3.7) - .5) * 34, x = Math.round(q.x + c * (20 + f * Z.far) - s * off), y = Math.round(q.y + s * (20 + f * Z.far) + c * off * .6); pool(g, { x, y, n: 1 + (i % 3) }, k, H); } }
  // ---------- Chloro Ball ----------
  const BALLS = [], CLOUDS = [], PUFFS = new Map(), BALLART = new Map();
  // a ball of venom r pixels round, or a puff of its cloud: painted once
  function orb(r, puff, pal = H) {
    const map = puff ? PUFFS : BALLART, key = r + pal.k; let c = map.get(key); if (c) return c;
    const S = (r + 3) * 2; c = document.createElement('canvas'); c.width = c.height = S * 2; const g = c.getContext('2d'); g.translate(S, S);
    const set = new Map(); fill(set, 0, 0, r);
    if (!puff) { gloss(g, set, pal); for (let a = 3.5; a < 4.7; a += .12) dot(g, H.w, Math.cos(a) * (r - 6), Math.sin(a) * (r - 6), 4, 2); }
    else { // a billow of gas: deep inside, a lit rim on top and a curl
      const has = (x, y) => set.has(x + ',' + y), cells = new Map();
      for (const [key, [x, y]] of set) cells.set(key, [x, y, !(has(x, y - 2) && has(x - 2, y) && has(x + 2, y)) && y < r * .4 ? pal.l : !has(x - 4, y - 4) ? pal.m : pal.d]);
      inked(g, cells, pal.k);
      for (let a = 1.6; a < 6.2; a += .16) { const d = r * .55 * (1 - (a - 1.6) / 8); dot(g, a > 4.6 ? pal.l : pal.m, Math.cos(a) * d, Math.sin(a) * d, 2, 2); }
    }
    map.set(key, c); return c;
  }
  const paintOrb = (g, x, y, r, puff, pal) => { const c = orb(Math.max(4, even(r)), puff, pal); g.drawImage(c, even(x) - c.width / 2, even(y) - c.height / 2); };
  function ballCast(c, m, mine, W) {
    BALLS.push({ x: Math.round(c.x), y: Math.round(c.y), a: c.a, m, mine, t: 0, d: 14 });
    if (near(c, W)) { W.noise(.18, .1, 1300); W.tone(300, .2, 'sine', .05, -160); }
  }
  const ballAt = (b) => { const f = Math.min(1, (b.d - 14) / (CL.far - 14)); return { x: b.x + Math.cos(b.a) * b.d, y: b.y + Math.sin(b.a) * b.d, h: 26 * (1 - f * f * f) + Math.sin(f * Math.PI) * 22 + 6 }; };
  // the ball bursts here: the one who threw it hurts what is close, everyone gets the cloud
  function burst(W, q, m, mine) {
    const t0 = performance.now(); CLOUDS.push({ x: q.x, y: q.y, m, mine, t: 0, next: CL.every });
    add({ kind: 'boom', x: q.x, y: q.y, a: q.a, t0 }); add({ kind: 'crest', x: q.x, y: q.y - 18, a: q.a, t0 }); add({ kind: 'hit', x: q.x, y: q.y - 18, n: 3, t0 }); add({ kind: 'pool', x: q.x, y: q.y, n: 8, venom: H, t0 });
    if (mine) for (const t of W.targets()) if (Math.hypot(t.x - q.x, t.y - q.y) < CL.burst + t.r) W.damage(t, { ...m, m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_ball', cloud: 1, stag: CL.stag, knock: 20 }, Math.atan2(t.y - q.y, t.x - q.x));
    if (near(q, W)) { W.shake(10); W.noise(.12, .22, 3200); W.noise(.35, .2, 900); W.noise(.6, .1, 300); W.tone(95, .4, 'sawtooth', .08, -40); }
  }
  function balls(W, dt) {
    for (let n = BALLS.length - 1; n >= 0; n--) {
      const b = BALLS[n]; b.t += dt; const was = ballAt(b); b.d = Math.min(CL.far, b.d + CL.speed * dt); const q = ballAt(b);
      if (!W.clear(was.x, was.y, q.x, q.y)) { BALLS.splice(n, 1); burst(W, { x: Math.round(was.x), y: Math.round(was.y), a: b.a }, b.m, b.mine); continue; }
      if (b.d >= CL.far || W.targets().some((t) => Math.hypot(t.x - q.x, t.y - q.y) < t.r + 10)) { BALLS.splice(n, 1); burst(W, { x: Math.round(q.x), y: Math.round(q.y), a: b.a }, b.m, b.mine); }
    }
    for (let n = CLOUDS.length - 1; n >= 0; n--) {
      const q = CLOUDS[n]; q.t += dt;
      if (q.mine && q.t >= q.next && q.t < CL.life) { q.next += CL.every; for (const t of W.targets()) if (Math.hypot(t.x - q.x, (t.y - q.y) / .65) < CL.cloud + t.r) W.damage(t, { ...q.m, atk: Math.round((q.m.atk || 0) * CL.tick / CL.dmg), m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_ball', cloud: 1, stag: 0, knock: 0 }, Math.atan2(t.y - q.y, t.x - q.x)); }
      if (q.t > CL.life + .5) CLOUDS.splice(n, 1);
    }
  }
  // a skull of venom, `cell` pixels to each of its squares
  function bigSkull(g, x, y, cell, shut) {
    const rows = SKULL[shut ? 0 : 1], X0 = even(x) - cell * 6, Y0 = even(y) - (rows.length * cell) / 2, ink = { m: H.m, l: H.l, w: H.w, k: H.k, d: H.d, g: H.w };
    for (const pass of [0, 1]) for (let j = 0; j < rows.length; j++) for (let i = 0; i < 12; i++) { const ch = rows[j][i]; if (ch === '.') continue; dot(g, pass ? ink[ch] || H.m : H.k, X0 + i * cell - (pass ? 0 : 2), Y0 + j * cell - (pass ? 0 : 2), cell + (pass ? 0 : 4), cell + (pass ? 0 : 4)); }
  }
  // a round bead or drop of light, never a little box
  function bead(g, x, y, z, col, line = H.k) {
    const X = even(x), Y = even(y);
    if (z <= 2) return dot(g, col, X, Y, 2, 2);
    const set = new Map(); fill(set, X, Y, even(z / 2)); for (const [a, b] of set.values()) for (const [i, j] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!set.has(a + i + ',' + (b + j))) dot(g, line, a + i, b + j);
    for (const [a, b] of set.values()) dot(g, col, a, b);
  }
  // a ring of light flat on the ground (or tipped round a ball)
  function hoop(g, x, y, rx, ry, col, from = 0, len = 6.3, w = 4, line = H.k) { for (let a = from; a < from + len; a += Math.max(.03, 3 / rx)) { dot(g, line, x + Math.cos(a) * rx, y + Math.sin(a) * ry + 2, w, 2); dot(g, col, x + Math.cos(a) * rx, y + Math.sin(a) * ry, w, 2); } }
  function ballDraw(g, b) {
    const q = ballAt(b), r = 14 + Math.sin(b.t * 30) * 2, y = q.y - q.h, was = g.globalAlpha;
    dot(g, 'rgba(20,0,60,.35)', q.x - 12, q.y - 2, 24, 6);
    // the smoke and drops it leaves behind
    for (let i = 12; i >= 1; i--) { const back = i * 8; if (b.d - back < 16) continue; const x = q.x - Math.cos(b.a) * back + Math.sin(i * 2.4 + b.t * 30) * (2 + i * .5), yy = y - Math.sin(b.a) * back + Math.cos(i * 1.7 + b.t * 26) * (2 + i * .5); g.globalAlpha = was * (1 - i / 14); paintOrb(g, x, yy, 13 - i * .7, i % 2 === 0); if (i % 3 === 0) dot(g, H.l, x, yy + 8 + ((b.t * 90 + i * 9) % 22), 4, 6); }
    g.globalAlpha = was * .28; paintOrb(g, q.x, y, r + 8, true); g.globalAlpha = was;
    hoop(g, q.x, y, 24, 8, H.l, b.t * 16, 3.6);
    paintOrb(g, q.x, y, r, false); bigSkull(g, q.x, y + 2, 2, Math.floor(b.t * 14) % 2);
    hoop(g, q.x, y, 22, 11, H.w, b.t * -19 + 2, 2.2);
    for (let i = 0; i < 7; i++) { const a = b.t * 17 + i * .9; dot(g, i % 2 ? H.w : H.l, q.x + Math.cos(a) * 25, y + Math.sin(a) * 14, 4, 4); }
  }
  // the burst: a white blink, a star, rings racing over the ground, cracks, a rain of venom and a great skull that rises
  function boom(g, q, k) {
    if (k >= 1) return;
    const was = g.globalAlpha, cy = q.y - 20;
    if (k < .09) { for (let y = -52; y <= 52; y += 4) { const w = Math.sqrt(52 * 52 - y * y) * 1.25; dot(g, H.w, q.x - w, cy + y, even(w * 2), 4); } }
    for (let i = 0; i < 9; i++) { const a = i * .698 + q.a, len = (30 + rnd(i * 3.1) * 46) * Math.min(1, k * 5); let x = q.x, y = q.y; for (let v = 6; v < len; v += 3) { x = q.x + Math.cos(a) * v + (rnd(i * 9 + Math.floor(v / 9)) - .5) * 9; y = q.y + (Math.sin(a) * v + (rnd(i * 5 + Math.floor(v / 9)) - .5) * 9) * .5; g.globalAlpha = was * Math.min(1, (1 - k) * 2.5); dot(g, H.k, x - 2, y, 6, 4); dot(g, v < len * .6 && k < .5 ? H.w : H.l, x, y, 2, 2); } }
    g.globalAlpha = was;
    for (const [delay, max] of [[0, 110], [.1, 80], [.22, 58]]) { const u = (k - delay) / .45; if (u > 0 && u < 1) { const R = 14 + max * Math.sqrt(u); g.globalAlpha = was * (1 - u * .7); hoop(g, q.x, q.y, R, R * .45, u < .4 ? H.w : H.l, 0, 6.3, u < .5 ? 6 : 4); } }
    g.globalAlpha = was;
    if (k < .28) for (let i = 0; i < 14; i++) { const a = i * .449 + q.a, len = (i % 2 ? 44 : 78) * (1 - k * 2.2), o = 16 + k * 150; for (let v = o; v < o + len; v += 3) { const th = (1 - (v - o) / len) * 8 + 2; dot(g, v < o + len * .4 ? H.w : H.l, q.x + Math.cos(a) * v - th / 2, cy + Math.sin(a) * v * .75 - th / 2, even(th), even(th)); } }
    for (let i = 0; i < 26; i++) { const a = rnd(i * 2.9) * 6.283, v = 30 + rnd(i * 7.3) * 80, u = Math.min(1, k / (.45 + rnd(i) * .3)), x = q.x + Math.cos(a) * v * u, gy = q.y + Math.sin(a) * v * u * .45, h = Math.sin(u * Math.PI) * (20 + rnd(i * 4.7) * 46);
      if (u < 1) { paintOrb(g, x, gy - h, 4 + (i % 3) * 2, false); dot(g, H.l, x - Math.cos(a) * 7, gy - h + (u < .5 ? 7 : -7), 2, 4); }
      else { g.globalAlpha = was * Math.min(1, (1 - k) * 3); dot(g, H.k, x - 4, gy - 2, 10, 2); dot(g, H.k, x - 8, gy, 18, 4); dot(g, H.k, x - 4, gy + 4, 10, 2); dot(g, i % 2 ? H.m : H.d, x - 4, gy, 10, 4); dot(g, i % 2 ? H.m : H.d, x - 6, gy + 2, 14, 2); if (k < .75) dot(g, H.w, x, gy - 6 - (k * 40 % 8), 4, 4); g.globalAlpha = was; } }
    const s = Math.min(1, k * 4);
    if (k > .08) { g.globalAlpha = was * Math.min(1, (1 - k) * 2) * .95; bigSkull(g, q.x + Math.sin(k * 26) * 3, q.y - 46 - k * 62, even(2 + 4 * s), k > .5 && Math.floor(k * 24) % 2); g.globalAlpha = was; }
  }
  // the cloud: billows heaped like a hill, boiling slowly. Its back half is behind whoever stands in it, its front half thin and low
  const BILLOWS = Array.from({ length: 30 }, (_, i) => { const high = i < 14 ? 0 : i < 23 ? 1 : i < 28 ? 2 : 3, a = i * 2.39996, d = Math.sqrt(rnd(i * 3.7) * .7 + .3) * [1, .7, .42, .12][high]; return { dx: Math.cos(a) * d, dy: Math.sin(a) * d * .55, up: [8, 24, 40, 54][high], r: [15, 15, 13, 11][high] + Math.round(rnd(i * 9.1) * 3), ph: rnd(i * 5.3) * 6.28 }; }).sort((a, b) => a.dy - b.dy || a.up - b.up);
  function cloudDraw(g, q, front) {
    const grow = Math.min(1, q.t / .4), pop = 1 + Math.max(0, .22 - Math.abs(q.t - .34)) * .9, beat = Math.max(0, 1 - (q.t % CL.every) / .25), end = Math.max(0, (q.t - CL.life + .6) / 1.1), was = g.globalAlpha, fade = Math.max(0, 1 - end), R = CL.cloud * grow * pop;
    if (!front) { // the ground under it seethes: a glowing rim that beats each time it hurts, and bubbles that pop
      g.globalAlpha = was * .55 * fade; for (let y = -R * .62; y <= R * .62; y += 4) { const w = R * 1.2 * Math.sqrt(Math.max(0, 1 - (y / (R * .62)) ** 2)); dot(g, H.d, q.x - w, q.y + y, even(w * 2), 4); }
      g.globalAlpha = was * fade; hoop(g, q.x, q.y, R * 1.22, R * .64, beat > .4 ? H.w : H.l, q.t * 1.6, 6.3, beat > .4 ? 6 : 4);
      for (let i = 0; i < 3; i++) if (beat > 0) { g.globalAlpha = was * fade * beat; hoop(g, q.x, q.y, R * (1.22 + (1 - beat) * .5), R * (.64 + (1 - beat) * .26), H.l); break; }
    }
    g.globalAlpha = was * (front ? .5 : .92) * fade;
    for (const p of BILLOWS) {
      if ((p.dy > .12) !== front) continue;
      const k = Math.min(1, Math.max(0, grow * 1.5 - p.up / 110)); if (!k) continue;
      const roll = p.ph + q.t * (p.up > 30 ? 1.7 : 1.1), x = q.x + p.dx * R + Math.cos(roll) * 5, y = q.y + p.dy * R - p.up * k * pop * (front ? .45 : 1) + Math.sin(roll) * 4 - end * end * 26, r = p.r * k * (1 + .14 * Math.sin(q.t * 5 + p.ph));
      paintOrb(g, x, y, r, true);
      if (!front && beat > .5 && p.up > 20) { dot(g, H.w, x - r * .45, y - r * .55, 6, 2); dot(g, H.w, x - r * .6, y - r * .35, 2, 4); }
    }
    g.globalAlpha = was * fade * (front ? .8 : 1);
    // billows that tear off the top and drift away
    if (!front) for (let i = 0; i < 9; i++) { const u = (q.t * .8 + rnd(i * 8.3)) % 1, a = rnd(i * 1.9) * 6.283; g.globalAlpha = was * fade * (1 - u) * .9; paintOrb(g, q.x + Math.cos(a) * R * (.5 + u * .6), q.y - 34 - u * 56, 9 - u * 6, true); }
    // two streams of venom circling it, one behind and one in front
    g.globalAlpha = was * fade;
    for (let n = 0; n < 2; n++) for (let j = 0; j < 22; j++) { const a = q.t * (n ? -3.4 : 4.2) + n * 3.1 - (n ? -j : j) * .05, down = Math.sin(a); if ((down > 0) !== front) continue; const rx = R * (n ? 1.05 : 1.3), x = q.x + Math.cos(a) * rx, y = q.y - (n ? 36 : 12) + down * R * .4, th = 10 - j * .4; if (th < 2) continue; bead(g, x, y, th, j < 4 ? H.w : H.l); }
    if (front) {
      for (let i = 0; i < 20; i++) { const u = (q.t * .7 + rnd(i * 4.4)) % 1, x = q.x + (rnd(i * 2.1) - .5) * R * 2.3 + Math.sin(u * 9 + i) * 5, y = q.y + (rnd(i * 6.6) - .5) * 26 - u * 76, z = u < .4 ? 7 : u < .75 ? 4 : 2; bead(g, x, y, z, i % 3 ? H.l : H.w); }
      // now and then a small skull shows in the fumes
      for (let i = 0; i < 2; i++) { const c = q.t * .75 + i * .5, u = c % 1, a = rnd(Math.floor(c) * 3.3 + i * 7) * 6.283; if (q.t < .7 || u > .7) continue; g.globalAlpha = was * fade * Math.sin(u / .7 * Math.PI) * .9; bigSkull(g, q.x + Math.cos(a) * R * .7, q.y - 28 - u * 46 + Math.sin(a) * 10, 2, u > .4); }
    }
    g.globalAlpha = was;
  }

  // the pirate as they throw: the ball swells over the raised hand
  function thrower(g, p, s, o, fx) {
    const m = p.move, t = p.t, { R, hand } = painted(s, o), X0 = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1, k = Math.min(1, t / m.wu), c = Math.cos(p.face), sn = Math.sin(p.face);
    const at = (h) => [X0 + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big], l = at(hand.l), r = at(hand.r), [hx, hy] = l[1] < r[1] ? l : r, behind = sn < -.5;
    const grow = () => {
      if (t < m.wu) sheath(g, X0, Y - 19, hx, hy, Math.min(1, k * 1.6), t);
      if (t >= m.wu) return;
      const bx = hx - c * 6, by = hy - 16 - 6 * k;
      for (let i = 0; i < 16; i++) { const u = (t * 2.4 + rnd(i * 3.9)) % 1, a = rnd(i * 6.1) * 6.283; if (Math.sin(a) < 0 && u > .3) continue; dot(g, i % 2 ? H.l : H.m, X0 + Math.cos(a) * (26 - u * 8), Y + Math.sin(a) * 9 - u * 30 * k, i % 3 ? 4 : 2, 6); }
      hoop(g, X0, Y, 14 + 18 * k, 6 + 7 * k, H.l, t * 9, 4.6);
      for (let i = 0; i < 26; i++) { const b = rnd(i * 2.3) * 6.283 + t * 8, d = (1 - ((t * 3 + rnd(i * 7.7)) % 1)) * 30 + 6; dot(g, i % 5 === 0 ? H.w : i % 2 ? H.m : H.l, bx + Math.cos(b) * d, by + Math.sin(b) * d, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
      hoop(g, bx, by, 10 + 16 * k, 4 + 6 * k, H.w, t * 18, 3);
      paintOrb(g, bx, by, 4 + 12 * k + Math.sin(t * 34) * k * 2, false);
      if (k > .6) bigSkull(g, bx, by + 2, 2, Math.floor(t * 16) % 2);
    };
    if (behind) grow();
    if (!window.PX.stand(g, R, X0, Y, fx.tint, fx.alpha)) window.PX.place(g, R, { x: X0 - 24, y: Y - 61 });
    if (!behind) offFace(g, X0, Y, grow);
    return true;
  }

  // ---------- Venom Demon ----------
  const DEMONS = [], FIEND = new Map();
  // the demon's colours: crimson venom with a deep plum line (Nick's picture)
  const V = { k: '#3a0034', d: '#52004a', m: '#8c0052', l: '#c6314a', w: '#ff9aa8', f: '#840021' };
  const VPAL = [V.k, V.d, V.m, V.l, V.w, V.f].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  // the demon is Nick's own sprite, exactly as sent: 18 frames cut out of their picture into doku-demon.png, facing right.
  // Each is [x, y, width, height, the middle of its foot]
  const SPRITE = typeof Image === 'undefined' ? {} : new Image(); SPRITE.src = 'doku-demon.png';
  const FRAMES = [[0, 0, 61, 118, 32], [62, 0, 62, 120, 29], [125, 0, 64, 120, 30], [190, 0, 70, 95, 34], [261, 0, 77, 85, 33], [339, 0, 87, 90, 36], [427, 0, 109, 106, 55], [537, 0, 120, 110, 55], [658, 0, 158, 140, 56], [817, 0, 158, 139, 56], [0, 141, 157, 139, 58], [158, 141, 156, 140, 55], [315, 141, 150, 140, 57], [466, 141, 137, 139, 57], [604, 141, 137, 148, 57], [742, 141, 170, 141, 60], [913, 141, 170, 139, 58], [0, 290, 170, 139, 57]];
  // which frame shows when: it takes shape (0 to 7), reaches out (8 to 11), rears up (12 to 14), strikes as the flood breaks out (15 to 17), then goes back the way it came
  const SINK = 1.7, BACK = [8, 7, 6, 5, 4, 3, 2, 1];
  function frameAt(t) {
    if (t < .36) return Math.floor(t / .045);
    if (t < .58) return 8 + Math.min(3, Math.floor((t - .36) / .055));
    if (t < DM.slam) return 12 + Math.min(2, Math.floor((t - .58) / .0534));
    if (t < SINK) return 15 + (Math.floor((t - DM.slam) / .09) % 3);
    return BACK[Math.floor((t - SINK) / .05)] ?? -1;
  }
  // hard pixels in the crimson colours, a lit edge above, a dark rim below, and the line round it
  function hardV(g, W0, H0) {
    const img = g.getImageData(0, 0, W0, H0), d = img.data, on = new Uint8Array(W0 * H0);
    for (let i = 0; i < W0 * H0; i++) { if (d[i * 4 + 3] < 120) { d[i * 4 + 3] = 0; continue; } let best = 0, far = 1e9; VPAL.concat([[255, 255, 255]]).forEach((q, n) => { const e = (d[i * 4] - q[0]) ** 2 + (d[i * 4 + 1] - q[1]) ** 2 + (d[i * 4 + 2] - q[2]) ** 2; if (e < far) { far = e; best = n; } }); [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = best < 6 ? VPAL[best] : [255, 255, 255]; d[i * 4 + 3] = 255; on[i] = 1 + best; }
    for (let i = 0; i < W0 * H0; i++) {
      if (on[i] === 3 && !on[i + W0]) [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = VPAL[1];
      if (on[i] === 3 && on[i + W0] && !on[i - W0]) [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = VPAL[3];
      if (!on[i] && (on[i - 1] || on[i + 1] || on[i - W0] || on[i + W0])) { [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]] = VPAL[0]; d[i * 4 + 3] = 255; }
    }
    g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0);
  }
  // running venom painted over whatever is already there: narrow tongues with a dark side and a wet shine
  function runs(g, n, x0, x1, y0, y1, seed, drip) {
    g.save(); g.globalCompositeOperation = 'source-atop'; g.lineCap = 'round';
    const line = (col, w, x, y, x2, y2) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 2, (y + y2) / 2, x2, y2); g.stroke(); };
    for (let i = 0; i < n; i++) {
      const x = x0 + rnd(i * 3.3 + seed) * (x1 - x0), y = y0 + rnd(i * 7.1 + seed) * (y1 - y0), len = 7 + rnd(i * 5.9 + seed) * 15 + drip * (i % 3) * 3, w = 2.2 + rnd(i * 1.7 + seed) * 2.4, bend = (rnd(i + seed) - .5) * 7;
      line(V.d, w + 2.4, x + 1.6, y, x + bend + 1.6, y + len); line(i % 4 ? V.l : V.m, w, x, y, x + bend, y + len);
      g.fillStyle = i % 4 ? V.l : V.m; g.beginPath(); g.arc(x + bend, y + len, w * .8, 0, 6.3); g.fill();
      if (i % 5 === 0) line(V.w, 1.3, x - .6, y + 1, x + bend * .5 - .6, y + len * .5);
    }
    g.restore();
  }
  // one spout of the eruption: a ragged tongue of venom with drops flung off its crown
  function spoutArt(n) {
    const key = 'spout' + n; let c = FIEND.get(key); if (c) return c;
    const W0 = 32, H0 = 52; c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(W0 / 2, H0 - 1);
    const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, s = n ? -1 : 1;
    poly(V.m, [[-13, 0], [-7, -5], [-6, -20], [-11, -34], [-13, -40], [-6, -35], [-4, -44], [0, -50], [3, -38], [7, -44], [12, -45], [8, -34], [6, -20], [7, -7], [14, 0]].map(([x, y]) => [x * s, y]));
    for (const [x, y, r] of [[-12, -46, 2.2], [11, -50, 1.8], [-8, -12, 2.6], [10, -28, 2]]) { g.fillStyle = V.l; g.beginPath(); g.arc(x * s, y, r, 0, 6.3); g.fill(); }
    runs(g, 9, -7, 6, -42, -16, 5 + n, 0);
    hardV(g, W0, H0); FIEND.set(key, c); return c;
  }
  const reachOf = (t) => { const k = Math.min(1, Math.max(0, (t - DM.slam) / DM.spread)); return DM.reach * (1 - (1 - k) * (1 - k)); };
  function demonCast(c, m, mine, W) {
    DEMONS.push({ x: Math.round(c.x), y: Math.round(c.y), dir: Math.cos(c.a) < -.01 ? -1 : 1, m, mine, t: 0, done: new Set(), next: DM.slam + DM.spread + DM.every, spouts: [], roared: 0, slammed: 0 });
    if (near(c, W)) { W.shake(5); W.noise(.8, .14, 250); W.tone(55, .8, 'sawtooth', .09, 30); }
  }
  const spout = (q, x, y, big, delay = 0) => q.spouts.push({ x: Math.round(x), y: Math.round(y), t: q.t + delay, big });
  function demons(W, dt) {
    for (let n = DEMONS.length - 1; n >= 0; n--) {
      const q = DEMONS[n]; q.t += dt;
      if (!q.roared && q.t > .12) { q.roared = 1; if (near(q, W)) { W.noise(.55, .2, 600); W.tone(150, .55, 'sawtooth', .11, -80); W.tone(97, .6, 'square', .05, -40); } }
      if (!q.slammed && q.t >= DM.slam) {
        q.slammed = 1; if (near(q, W)) { W.shake(14); W.noise(.18, .25, 3000); W.noise(.9, .24, 350); W.tone(60, .7, 'square', .12, -30); }
        for (let i = 0; i < 13; i++) { const a = i * 2.39996, d = 50 + 110 * rnd(q.x + i * 3.1); spout(q, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .6, .55 + rnd(i * 7) * .5, d / DM.reach * DM.spread); }
        spout(q, q.x + q.dir * 80, q.y - 8, 1.5);
      }
      const R = reachOf(q.t), inside = (t, r) => Math.hypot(t.x - q.x, (t.y - q.y) / .65) < r + t.r && W.clear(q.x, q.y, t.x, t.y);
      const strike = (t, atk, stag, knock) => W.damage(t, { ...q.m, atk, m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_demon', demon: 1, stag, knock }, Math.atan2(t.y - q.y, t.x - q.x));
      if (R > 0 && q.t < DM.slam + DM.spread + .1) for (const t of W.targets()) if (!q.done.has(t) && inside(t, R)) { q.done.add(t); spout(q, t.x, t.y, 1.1); if (q.mine) strike(t, q.m.atk, DM.stag, 30); }
      if (q.t >= q.next && q.t < DM.life) { q.next += DM.every; for (const t of W.targets()) if (inside(t, DM.reach)) { spout(q, t.x, t.y, .6); if (q.mine) strike(t, Math.round((q.m.atk || 0) * DM.tick / DM.dmg), 0, 0); } }
      for (let i = q.spouts.length - 1; i >= 0; i--) if (q.t - q.spouts[i].t > .75) q.spouts.splice(i, 1);
      if (q.t > DM.life + .6) DEMONS.splice(n, 1);
    }
  }
  // the ground: the light goes out of it, then the flood
  function flood(g, q) {
    const was = g.globalAlpha, dusk = Math.min(1, q.t / .3) * Math.min(1, Math.max(0, (2.3 - q.t) / .5));
    if (dusk > 0) { g.globalAlpha = was * .42 * dusk; dot(g, '#22000e', q.x - 700, q.y - 500, 1400, 1000); }
    const end = Math.max(0, (q.t - DM.life) / .6), fade = Math.max(0, 1 - end), ring = (r, col, from, len, w, ry = r * .65, y = q.y) => hoop(g, q.x, y, r, ry, col, from, len, w, V.k);
    const R = q.t < DM.slam ? 46 * Math.min(1, q.t / .5) : Math.max(46, reachOf(q.t));
    const lake = (r, col, alpha) => { g.globalAlpha = was * alpha * fade; for (let y = -r * .65; y <= r * .65; y += 4) { const w = r * Math.sqrt(Math.max(0, 1 - (y / (r * .65)) ** 2)) + Math.sin(y * .21 + q.t * 5) * 5 + rnd(Math.round(y)) * 8; dot(g, col, q.x - w, q.y + y, even(w * 2), 4); } };
    lake(R + 4, V.k, .7); lake(R, V.d, .74); lake(R * .62, V.m, .4);
    g.globalAlpha = was * fade;
    ring(R, V.l, q.t * 1.3, 6.3, 4);
    for (let i = 0; i < 3; i++) { const u = (q.t * .9 + i / 3) % 1; g.globalAlpha = was * fade * (1 - u); ring(R * (.2 + u * .75), V.m, i, 4.4, 4); }
    g.globalAlpha = was * fade;
    for (let i = 0; i < 24; i++) { const u = (q.t * (1 + rnd(i)) + rnd(i * 5.7)) % 1, a = rnd(i * 2.2) * 6.283, d = Math.sqrt(rnd(i * 8.8)) * R * .92, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d * .65; if (u < .6) bead(g, x, y - u * 6, 3 + u * 8, i % 4 ? V.m : V.l, V.k); else if (u < .8) hoop(g, x, y - 4, 4 + (u - .6) * 34, 2 + (u - .6) * 14, V.l, 0, 6.3, 2, V.k); }
    g.globalAlpha = was;
    if (q.slammed) { const k = q.t - DM.slam; if (k < .09) { for (let y = -90; y <= 90; y += 4) { const w = Math.sqrt(8100 - y * y) * 2; dot(g, '#ffe4e8', q.x - w, q.y + y * .6, even(w * 2), 4); } }
      for (const [delay, max] of [[0, 220], [.1, 180], [.22, 140]]) { const u = (k - delay) / .5; if (u > 0 && u < 1) { const r = 20 + max * Math.sqrt(u); g.globalAlpha = was * (1 - u * .8); ring(r, u < .4 ? V.w : V.l, 0, 6.3, 6, r * .6); } } g.globalAlpha = was; }
  }
  // the demon stands behind the pirate, clear of them. Drawn after the world has been made into big pixels, so every pixel of the sprite stays as it was sent
  function fiend(g, q) {
    const n = frameAt(q.t); if (n < 0 || !SPRITE.complete || !SPRITE.naturalWidth) return;
    const [sx, sy, w, h, ax] = FRAMES[n];
    g.save(); g.imageSmoothingEnabled = false; g.translate(Math.round(q.x - q.dir * 125), Math.round(q.y + 8)); g.scale(q.dir, 1); g.drawImage(SPRITE, sx, sy, w, h, -ax, -h, w, h); g.restore();
  }
  // a column of venom that bursts up and falls apart
  function column(g, q, c) {
    const k = (q.t - c.t) / .75; if (k < 0 || k > 1) return;
    const up = Math.sin(Math.min(1, k * 1.8) * 1.57), fall = Math.max(0, (k - .55) / .45), H1 = 92 * c.big * up, was = g.globalAlpha;
    g.globalAlpha = was * (1 - fall * fall);
    hoop(g, c.x, c.y, (14 + k * 30) * c.big, (7 + k * 13) * c.big, k < .25 ? V.w : V.l, 0, 6.3, 4, V.k);
    const art = spoutArt((c.x >> 2) & 1), wide = 56 * c.big * (1 + fall * .5), tall = H1 * (1 - fall * .75);
    if (tall > 4) g.drawImage(art, even(c.x - wide / 2 + Math.sin(q.t * 22) * 2), even(c.y + 4 - tall), even(wide), even(tall));
    for (let i = 0; i < 8; i++) { const a = i * .785 + c.y, v = (10 + k * 34) * c.big; bead(g, c.x + Math.cos(a) * v, c.y - H1 * .8 - Math.sin(a) * v * .5 + k * k * 60, 6 * (1 - k) + 2, i % 2 ? V.l : V.w, V.k); }
    g.globalAlpha = was;
  }

  // the pirate as they call it: both hands full of venom, up, then down on the ground
  function caller(g, p, s, o, fx) {
    const m = p.move, t = p.t, { R, hand } = painted(s, o), X0 = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1, k = Math.min(1, t / m.wu);
    const at = (h) => [X0 + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    if (!window.PX.stand(g, R, X0, Y, fx.tint, fx.alpha)) window.PX.place(g, R, { x: X0 - 24, y: Y - 61 });
    if (t < m.wu + .5) for (const h of [hand.l, hand.r]) { const [x, y] = at(h); glove(g, x, y, t, 5, Math.round(k * 3)); }
    for (let i = 0; i < 18; i++) { const u = (t * 2.2 + rnd(i * 3.9)) % 1, a = rnd(i * 6.1) * 6.283; if (Math.sin(a) > 0 && u > .35) continue; dot(g, i % 2 ? H.l : H.m, X0 + Math.cos(a) * (30 - u * 8), Y + Math.sin(a) * 10 - u * 44 * k, i % 3 ? 4 : 2, 6); }
    return true;
  }

  // the pirate while the dragon is out: venom climbs the arm, and in the wind-up a head grows out of the fist
  function arm(g, p, s, o, fx) {
    const m = p.move, t = p.t, { R, hand } = painted(s, o), X = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1, k = Math.min(1, t / m.wu);
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    const a = p.face, c = Math.cos(a), sn = Math.sin(a), l = at(hand.l), r = at(hand.r), [hx, hy] = l[0] * c + l[1] * sn > r[0] * c + r[1] * sn ? l : r, sx = X + c * 3, sy = Y - 19, behind = sn < -.5;
    for (const q of HYDRAS) if (Math.hypot(q.x - X, q.y - Y) < 40) q.hand = [hx, hy];
    const coat = () => sheath(g, sx, sy, hx, hy, Math.min(1, k * 1.6) * Math.min(1, Math.max(0, (m.wu + .8 - t) * 4)), t);
    const grow = () => {
      if (t >= m.wu) return;
      for (let i = 0; i < 40; i++) { const b = rnd(i * 2.3) * 6.283 + t * 7, d = (1 - ((t * 2.6 + rnd(i * 7.7)) % 1)) * 46 + 6; dot(g, i % 5 === 0 ? H.w : i % 2 ? H.m : H.l, hx + Math.cos(b) * d, hy + Math.sin(b) * d * .7, i % 3 ? 2 : 4, i % 3 ? 2 : 4); }
      if (k > .3) {
        const u = (k - .3) / .7, size = Math.round(18 + 24 * u), out = 8 + size, side = (hx < X - 1 ? -1 : 1) * 26 * sn * sn * u, x = hx + c * out + side, y = hy + sn * out - 6 * u * Math.abs(c);
        neck(g, [[hx, hy, 6], [(hx + x) / 2 - sn * Math.sin(t * 20) * 5, (hy + y) / 2 + c * Math.sin(t * 20) * 5, 6], [x, y, 5 + 4 * u]], t, 0);
        face(g, x, y, Math.atan2(sn, c), k > .75 ? 2 : 1, size, t);
      }
    };
    if (behind) { coat(); grow(); }
    if (!window.PX.stand(g, R, X, Y, fx.tint, fx.alpha)) window.PX.place(g, R, { x: X - 24, y: Y - 61 });
    if (!behind) { coat(); offFace(g, X, Y, grow); }
    return true;
  }

  // ---------- the pirate during a blow ----------
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    if (p.state !== 'attack' || !p.move) return false;
    if (clip === 'cast:doku_hydra') return arm(ctx, p, s, o, fx);
    if (clip === 'cast:doku_ball') return thrower(ctx, p, s, o, fx);
    if (clip === 'cast:doku_demon' || clip === 'cast:doku_meteor' || clip === 'cast:doku_wave' || clip === 'cast:doku_toge') return caller(ctx, p, s, o, fx);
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

  // Passives. Venom can't hurt you. And the air round you is venom: whoever stays within reach of you for a moment is poisoned
  const AURA = { reach: 40, wait: .6, again: 1, time: 2, v: 6, hit: 3 };
  const NEAR = new Map(); // enemy -> seconds spent close to me
  function aura(p, dt, W) {
    p.poison = 0; p.poisonImm = Math.max(p.poisonImm || 0, .1);
    if (p.state === 'dead') return NEAR.clear();
    const now = new Set();
    for (const t of W.targets()) {
      if (Math.hypot(t.x - p.x, t.y - p.y) > AURA.reach + (t.r || 8)) continue;
      now.add(t); let n = (NEAR.get(t) || 0) + dt;
      if (n >= AURA.wait) {
        n -= AURA.again; const M = t.marks && t.marks.doku_venom;
        if (!M || M.v <= AURA.v) add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: 1, t0: performance.now() });
        if (!M || M.v <= AURA.v) W.damage(t, { atk: AURA.hit, m: 1, stag: 0, knock: 0, lunge: 0, type: 'fruit', fruit: 'doku', aura: 1 }, Math.atan2(t.y - p.y, t.x - p.x)); // a stronger venom already on them stays
      }
      NEAR.set(t, n);
    }
    for (const t of NEAR.keys()) if (!now.has(t)) NEAR.delete(t);
  }
  // what you see of it: fumes curling round your feet as far as it reaches
  function fumes(g, q, now) {
    const t = now / 1000, x = q.x, y = q.y + 2, rx = AURA.reach, ry = rx * .55, was = g.globalAlpha;
    g.globalAlpha = was * .2; for (let dy = -ry; dy <= ry; dy += 2) { const w = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)) + Math.sin(dy * .4 + t * 4) * 3; dot(g, H.d, x - w, y + dy, even(w * 2), 2); }
    g.globalAlpha = was * .85; hoop(g, x, y, rx, ry, H.m, t * .9, 2.4, 4, H.k); hoop(g, x, y, rx, ry, H.m, t * .9 + 3.14, 2.4, 4, H.k);
    const u0 = (t * .8) % 1; g.globalAlpha = was * .6 * (1 - u0); hoop(g, x, y, rx * (.35 + u0 * .65), ry * (.35 + u0 * .65), H.l, 0, 6.3, 2, H.k); // a breath going outward
    for (let i = 0; i < 16; i++) {
      const u = (t * .55 + i / 16) % 1, a = i * 2.39996 + t * .35, d = .72 + .28 * rnd(i * 5.1);
      g.globalAlpha = was * Math.sin(u * Math.PI); bead(g, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d - u * 20, 4 + (1 - u) * 5, i % 3 ? H.m : H.l);
    }
    g.globalAlpha = was;
  }

  // ================= the Awakening: the form key at full mastery. 20 s awake, then 60 s of rest (as the Ice). Three new moves on Z, X and C =================
  const AWAKE = { time: 20, cd: 60 };
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const max = (window.COMBAT.FRUITS.doku.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Venom mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', '#f6d0ff', true); W.shake(10); W.noise(1.1, .2, 500); W.tone(55, 1, 'sawtooth', .16, -20); [130, 196, 277].forEach((f, i) => W.tone(f, .45, 'square', .035, 120, i * .09));
    return true;
  }
  const awakeTick = (p, dt) => { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = Math.max(0, (p.awakeCd || 0) - dt); };

  // ---------- Z awakened, Doku Boshi: a ball of venom as big as a house is wound together in the sky and dropped. A lake of venom is left ----------
  // form = it winds itself together · fall = when it lets go · hit = when it lands · pool = how long the lake lies · rx, ry = how far the splash and the lake reach · high = how high it hangs
  const DB = { dmg: 420, impact: .72, ticks: 5, every: .45, stag: 120, reach: 260, ahead: 140, form: .62, fall: 1.05, hit: 1.3, pool: 3.2, rx: 236, ry: 106, high: 116 };
  const METEORS = [];
  const pic = () => (typeof Image === 'function' ? new Image() : {}); // the check_*.js tools load this file without a browser
  const BALL = pic(); BALL.src = 'fx/doku-ball.png';
  const MBACK = pic(); MBACK.src = 'fx/doku-splash-back.png';
  const MFRONT = pic(); MFRONT.src = 'fx/doku-splash-front.png';
  const LAKE = pic(); LAKE.src = 'fx/doku-pool.png';
  // frame n of a sheet of big pixels, its anchor at x, y
  function sheet(g, img, n, cols, w, h, ax, ay, x, y) { if (!img.width) return; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(img, (n % cols) * w, Math.floor(n / cols) * h, w, h, even(x) - ax * 2, even(y) - ay * 2, w * 2, h * 2); g.imageSmoothingEnabled = sm; }
  casts.doku_meteor = [[0, {}], [.5, { r: [2, -6], l: [2, -6], lean: -2, crouch: 3, wide: 5 }], [1, { r: [1, -13], l: [1, -13], lean: -5, crouch: 1, wide: 6, hop: 2 }], [1.3, { r: [0, -15], l: [0, -15], lean: -6, crouch: 0, wide: 7, hop: 5 }], [1.68, { r: [-2, -15], l: [-2, -15], lean: -8, crouch: 1, wide: 7, hop: 4 }], [1.86, { r: [12, 9], l: [12, 9], lean: 8, crouch: 8, wide: 8 }], [2.5, { r: [10, 9], l: [10, 9], lean: 6, crouch: 7, wide: 8 }], [3, {}]];
  const meteor = K.move('Doku Boshi', 'A ball of venom as big as a house is wound together in the sky and dropped. It bursts into a lake of venom that eats whoever lies in it.', 'doku_meteor', DB.dmg, [.3, 1.1, .5], 40, DB.stag, 14, { short: 'Boshi' });
  // where it comes down: on the nearest enemy in front, else a little ahead. The owner chooses; friends are told
  function aimMeteor(c, W) {
    let best = null, bd = DB.reach;
    for (const t of W.targets()) { const d = Math.hypot(t.x - c.x, t.y - c.y); if (d < bd && Math.cos(Math.atan2(t.y - c.y, t.x - c.x) - c.a) > .2 && W.clear(c.x, c.y, t.x, t.y)) { bd = d; best = t; } }
    c.tx = Math.round(best ? best.x : c.x + Math.cos(c.a) * DB.ahead); c.ty = Math.round(best ? best.y : c.y + Math.sin(c.a) * DB.ahead * .7);
  }
  function meteorCast(c, m, mine, W) {
    if (mine) aimMeteor(c, W);
    METEORS.push({ x: even(c.tx), y: even(c.ty), x0: c.x, y0: c.y, a: c.a, m, mine, t: 0, n: 0 });
    if (near(c, W)) { W.noise(1, .1, 600); W.tone(70, 1.2, 'sawtooth', .06, 90); }
  }
  const inLake = (q, t, k = 1) => Math.hypot((t.x - q.x) / (DB.rx * k + (t.r || 8)), (t.y - q.y) / (DB.ry * k + (t.r || 8))) <= 1;
  function meteors(W, dt) {
    for (let n = METEORS.length - 1; n >= 0; n--) {
      const q = METEORS[n]; q.t += dt;
      const strike = (t, share, stag, knock, kind) => W.damage(t, { ...q.m, atk: Math.round((q.m.atk || 0) * share), m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_meteor', vm: kind, stag, knock }, Math.atan2(t.y - q.y, t.x - q.x));
      if (!q.n && q.t >= DB.hit) {
        q.n = 1;
        if (q.mine) { for (const t of W.targets()) if (inLake(q, t)) strike(t, DB.impact, q.m.stag, 40, 1); W.smash(q.x, q.y, 120, 2); }
        if (near(q, W)) { W.shake(16); W.noise(.25, .3, 2600); W.noise(.9, .24, 500); W.noise(1.6, .12, 220); W.tone(48, .9, 'sine', .24, -16); W.tone(120, .5, 'sawtooth', .09, -70); }
      }
      // whoever lies in the lake is eaten away
      const due = DB.hit + .5 + (q.n - 1) * DB.every;
      if (q.n >= 1 && q.n <= DB.ticks && q.t >= due) { q.n++; if (q.mine) for (const t of W.targets()) if (inLake(q, t, .9)) strike(t, (1 - DB.impact) / DB.ticks, 0, 0, 2); if (near(q, W)) W.noise(.2, .06, 900); }
      if (q.t > DB.hit + DB.pool + .6) METEORS.splice(n, 1);
    }
  }
  // how high the ball is, and which drawing of it shows
  const meteorAt = (q) => { const f = Math.max(0, Math.min(1, (q.t - DB.fall) / (DB.hit - DB.fall))); return { h: DB.high * (1 - f * f) + (f ? 8 * (1 - f) : Math.sin(q.t * 7) * 3) + 34 * f * f, frame: q.t < DB.form ? Math.min(7, Math.floor(q.t / DB.form * 8)) : f ? 16 + Math.floor(q.t * 24) % 4 : 8 + Math.floor(q.t * 12) % 8 }; };
  // on the ground: the shadow that grows under it, then the lake
  function lake(g, q) {
    if (q.t < DB.hit) {
      const k = Math.min(1, q.t / DB.hit), rx = 30 + 100 * k * k, ry = rx * .45, was = g.globalAlpha; g.globalAlpha = was * (.2 + .35 * k);
      for (let dy = -ry; dy <= ry; dy += 2) { const w = rx * Math.sqrt(Math.max(0, 1 - (dy / ry) ** 2)); dot(g, '#12001e', q.x - w, q.y + dy, even(w * 2), 2); }
      g.globalAlpha = was * .9; hoop(g, q.x, q.y, rx + 8, ry + 5, H.m, q.t * 5, 1.6, 4, H.k); hoop(g, q.x, q.y, rx + 8, ry + 5, H.m, q.t * 5 + 3.14, 1.6, 4, H.k); g.globalAlpha = was; return;
    }
    const a = q.t - DB.hit, fade = Math.min(1, Math.max(0, (DB.pool + .6 - a) / .6)), n = a < .42 ? Math.floor(a / .07) : 6 + Math.floor(a * 9) % 8, was = g.globalAlpha;
    g.globalAlpha = was * fade; sheet(g, LAKE, n, 2, 288, 144, 144, 72, q.x, q.y); g.globalAlpha = was;
  }
  // venom climbs from the caller's hands up to the ball
  function feed(g, q) {
    if (q.t >= DB.fall) return;
    const { h } = meteorAt(q), ax = q.x0, ay = q.y0 - 44, bx = q.x, by = q.y - h, fade = Math.min(1, (DB.fall - q.t) * 6);
    for (let i = 0; i < 26; i++) {
      const u = (q.t * 1.7 + i / 26) % 1; if (u > fade) continue;
      const x = ax + (bx - ax) * u + Math.sin(u * 9 + i * 2.4 + q.t * 6) * 9 * (1 - u), y = ay + (by - ay) * u - Math.sin(u * Math.PI) * 40;
      bead(g, x, y, i % 4 ? 3 + (1 - u) * 4 : 7, i % 9 === 0 ? '#a6ee52' : i % 3 ? H.m : H.l, H.k);
    }
  }
  function ballOver(g, q) { if (q.t >= DB.hit) return; feed(g, q); const b = meteorAt(q); sheet(g, BALL, b.frame, 4, 128, 188, 64, 120, q.x, q.y - b.h); }
  function splash(g, q, img) { const a = q.t - DB.hit; if (a < 0) return; const n = Math.floor(a / .065); if (n < 18) sheet(g, img, n, 3, 320, 224, 160, 160, q.x, q.y); }
  // the shock of the landing bends the ground: the ring of the screen between from and to (in big pixels) is pushed outward
  let BENT = null;
  function bend(g, x, y, from, to, push) {
    const T = g.getTransform(), c = g.canvas, W2 = c.width >> 1, H2 = c.height >> 1, cx = Math.round((x * T.a + T.e) / 2), cy = Math.round((y * T.d + T.f) / 2);
    if (!BENT) { BENT = document.createElement('canvas'); BENT.g = BENT.getContext('2d', { willReadFrequently: true }); }
    if (BENT.width !== W2 || BENT.height !== H2) { BENT.width = W2; BENT.height = H2; }
    BENT.g.imageSmoothingEnabled = false; BENT.g.drawImage(c, 0, 0, W2, H2);
    const x0 = Math.max(0, cx - Math.ceil(to)), x1 = Math.min(W2, cx + Math.ceil(to)), y0 = Math.max(0, cy - Math.ceil(to * .5)), y1 = Math.min(H2, cy + Math.ceil(to * .5));
    if (x1 - x0 < 4 || y1 - y0 < 4) return;
    const img = BENT.g.getImageData(0, 0, W2, H2), src = new Uint32Array(img.data.buffer), out = src.slice();
    for (let j = y0; j < y1; j++) for (let i = x0; i < x1; i++) {
      const u = i - cx, v = (j - cy) / .5, r = Math.hypot(u, v); if (r <= from || r >= to) continue;
      const k = 1 - push * Math.sin((r - from) / (to - from) * Math.PI) ** 2 / r, sx = Math.max(0, Math.min(W2 - 1, Math.round(cx + u * k))), sy = Math.max(0, Math.min(H2 - 1, Math.round(cy + v * k * .5)));
      out[j * W2 + i] = src[sy * W2 + sx];
    }
    img.data.set(new Uint8ClampedArray(out.buffer)); BENT.g.putImageData(img, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(BENT, x0, y0, x1 - x0, y1 - y0, x0 * 2, y0 * 2, (x1 - x0) * 2, (y1 - y0) * 2); g.restore();
  }
  // stones torn out of the ground, thrown up and falling back
  const STONE = pic(); STONE.src = 'fx/zushi-rocks.png';
  function stones(g, q) {
    const a = q.t - DB.hit; if (a < 0 || a > 1.1) return;
    for (let i = 0; i < 22; i++) {
      const born = rnd(i * 4.1) * .1, u = a - born, life = .5 + rnd(i * 1.7) * .5; if (u <= 0 || u > life) continue;
      const an = i * 2.39996, v = 90 + rnd(i) * 170, x = q.x + Math.cos(an) * (30 + v * u), y = q.y + Math.sin(an) * (14 + v * u * .45), z = 4 * (40 + rnd(i + 3) * 70) * (u / life) * (1 - u / life);
      sheet(g, STONE, (i + Math.floor(u * 14)) % 2, 6, 32, 32, 16, 16, x, y - z);
    }
  }
  // the flash as it lands, and the rings it sends over the ground
  function blast(g, q, W) {
    const a = q.t - DB.hit; if (a < 0 || a > 1.1) return;
    if (near(q, W) && a < .12) { const V = W.view(); g.fillStyle = a < .06 ? 'rgba(255,240,255,.92)' : 'rgba(150,60,230,.6)'; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); }
    stones(g, q);
    for (const [at, dur, push] of [[.1, .45, 14], [.34, .36, 8]]) { const u = (a - at) / dur; if (u > 0 && u < 1 && near(q, W)) { const r = 20 + u * 260; bend(g, q.x, q.y, Math.max(1, r - 34), r + 34, push * (1 - u)); } }
    const was = g.globalAlpha;
    for (const [at, speed] of [[0, 520], [.14, 420]]) { const u = a - at; if (u <= 0 || u > .5) continue; const rx = 40 + u * speed; g.globalAlpha = was * (1 - u * 2); hoop(g, q.x, q.y, rx, rx * .45, u < .15 ? '#fff0ff' : H.l, 0, 6.3, u < .2 ? 6 : 4, H.k); }
    g.globalAlpha = was;
  }

  // ---------- X awakened, Doku Tsunami: a wall of venom rears up in front of the caller, rolls over everyone in its way and crashes. It leaves the ground poisoned ----------
  // start = how far ahead it rears up · go = how far it rolls · rise, roll, crash = seconds · wide = half its width · puddle: how long one lies, how often it eats
  const DW = { dmg: 460, sweep: .8, stag: 110, start: 40, go: 330, rise: .26, roll: 1.05, crash: .55, wide: 92, drag: 46, ticks: 4, every: .5, lie: 2.6 };
  const WAVES = [];
  const SIDE = pic(); SIDE.src = 'fx/doku-wave-side.png';
  const TOWARD = pic(); TOWARD.src = 'fx/doku-wave-front.png';
  const AWAY = pic(); AWAY.src = 'fx/doku-wave-back.png';
  const PUD = pic(); PUD.src = 'fx/doku-puddle.png';
  casts.doku_wave = [[0, {}], [.5, { r: [-6, 8], l: [-5, 8], lean: -3, crouch: 7, wide: 6 }], [1, { r: [-4, 10], l: [-3, 10], lean: -5, crouch: 9, wide: 7 }], [1.25, { r: [10, -10], l: [8, -10], lean: 3, crouch: 1, wide: 7, hop: 4 }], [1.8, { r: [13, -5], l: [12, -5], lean: 8, crouch: 3, wide: 8 }], [2.4, { r: [11, -3], l: [10, -3], lean: 6, crouch: 3, wide: 7 }], [3, {}]];
  const tsunami = K.move('Doku Tsunami', 'A great wave of venom rears up, rolls over everyone in front of you and crashes down, leaving the ground poisoned.', 'doku_wave', DW.dmg, [.4, .5, .4], 44, DW.stag, 16, { short: 'Tsunami' });
  function waveCast(c, m, mine, W) {
    const cs = Math.cos(c.a), sn = Math.sin(c.a);
    WAVES.push({ x0: c.x, y0: c.y, a: c.a, cs, sn, m, mine, t: 0, done: new Set(), pud: [], next: 0, n: 0, crashed: 0 });
    if (near(c, W)) { W.shake(8); W.noise(1.4, .18, 500); W.noise(.8, .12, 1400); W.tone(60, 1.1, 'sawtooth', .09, 40); }
  }
  // how far along it is, and where its foot stands
  const waveD = (q) => DW.start + DW.go * Math.max(0, Math.min(1.08, (q.t - DW.rise * .5) / (DW.rise * .5 + DW.roll)));
  const waveXY = (q, d = waveD(q)) => ({ x: q.x0 + q.cs * d, y: q.y0 + q.sn * d });
  function waves(W, dt) {
    for (let n = WAVES.length - 1; n >= 0; n--) {
      const q = WAVES[n]; q.t += dt; const d = waveD(q), end = DW.rise + DW.roll;
      const strike = (t, share, stag, knock, kind) => W.damage(t, { ...q.m, atk: Math.round((q.m.atk || 0) * share), m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_wave', vm: kind, stag, knock }, q.a);
      if (q.t < end + DW.crash * .5) for (const t of W.targets()) {
        const dx = t.x - q.x0, dy = t.y - q.y0, along = dx * q.cs + dy * q.sn, off = Math.abs(dy * q.cs - dx * q.sn);
        if (q.done.has(t) || along < -4 || along > d + DW.drag + t.r || off > DW.wide + t.r || !W.clear(q.x0, q.y0, t.x, t.y)) continue;
        q.done.add(t); if (q.mine) strike(t, DW.sweep, q.m.stag, DW.drag, 1); if (near(q, W)) { W.shake(5); W.noise(.14, .14, 900); }
      }
      // puddles left behind it, one every few steps
      const step = 44, at = DW.start + q.pud.length * step;
      if (at < d - 20 && q.pud.length < 8 && q.t < end) { const i = q.pud.length, side = (rnd(q.x0 + i * 3.7) - .5) * 80, p = waveXY(q, at); q.pud.push({ x: even(p.x - q.sn * side), y: even(p.y + q.cs * side * .6), t: q.t, v: (i * 5) % 6 }); }
      if (!q.crashed && q.t >= end) {
        q.crashed = 1; const p = waveXY(q); W.smash(p.x, p.y, 90, 2);
        for (let i = 0; i < 5; i++) { const side = (i - 2) * 44; q.pud.push({ x: even(p.x - q.sn * side + q.cs * (28 - Math.abs(i - 2) * 14)), y: even(p.y + q.cs * side * .6 + q.sn * (28 - Math.abs(i - 2) * 14)), t: q.t, v: (i + 2) % 6 }); }
        if (near(p, W)) { W.shake(14); W.noise(.25, .28, 2200); W.noise(1.2, .2, 320); W.tone(55, .8, 'sine', .2, -18); }
      }
      // whoever stands in what it left is eaten away
      if (q.n < DW.ticks && q.t >= .9 + q.n * DW.every) { q.n++; if (q.mine) for (const t of W.targets()) if (q.pud.some((p) => Math.hypot((t.x - p.x) / (46 + (t.r || 8)), (t.y - p.y) / (24 + (t.r || 8))) <= 1)) strike(t, (1 - DW.sweep) / DW.ticks, 0, 0, 2); }
      if (q.t > end + DW.lie + .6) WAVES.splice(n, 1);
    }
  }
  function puddlesDraw(g, q) {
    const was = g.globalAlpha, over = DW.rise + DW.roll + DW.lie;
    for (const p of q.pud) { g.globalAlpha = was * Math.min(1, (q.t - p.t) * 5, Math.max(0, (over - q.t) / .6)); sheet(g, PUD, p.v, 2, 112, 64, 56, 32, p.x, p.y); }
    g.globalAlpha = was;
  }
  // which way it is seen: side on (mirrored going left), coming at you, or going away
  function waveDraw(g, q) {
    const end = DW.rise + DW.roll, a = q.t - end; if (a > DW.crash) return;
    const f = q.t < DW.rise ? Math.floor(q.t / DW.rise * 4) : a < 0 ? 4 + Math.floor((q.t - DW.rise) * 14) % 8 : 12 + Math.min(5, Math.floor(a / DW.crash * 6)), p = waveXY(q);
    if (Math.abs(q.cs) >= Math.abs(q.sn) * .9) { g.save(); g.translate(even(p.x), even(p.y)); if (q.cs < 0) g.scale(-1, 1); sheet(g, SIDE, f, 4, 272, 208, 150, 164, 0, 0); g.restore(); }
    else if (q.sn > 0) sheet(g, TOWARD, f, 4, 304, 184, 152, 142, p.x, p.y);
    else sheet(g, AWAY, f, 4, 304, 184, 152, 142, p.x, p.y);
  }
  function waveBlast(g, q, W) {
    const a = q.t - DW.rise - DW.roll; if (a < 0 || a > .6) return;
    const p = waveXY(q), was = g.globalAlpha;
    if (near(p, W) && a < .06) { const V = W.view(); g.fillStyle = 'rgba(240,220,255,.7)'; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); }
    for (let i = 0; i < 40; i++) { const u = a * (1.2 + rnd(i * 2.9)); if (u > .7) continue; const an = q.a + (rnd(i * 5.3) - .5) * 3.4, v = 90 + rnd(i) * 190; bead(g, p.x + Math.cos(an) * v * u, p.y + Math.sin(an) * v * u * .6 - 4 * (30 + rnd(i + 7) * 60) * (u / .7) * (1 - u / .7), (i % 7 ? 6 : 10) * (1 - u), i % 9 === 0 ? '#a6ee52' : i % 3 ? H.m : H.l, H.k); }
    if (near(p, W)) { const u = a / .45; if (u < 1) bend(g, p.x, p.y, Math.max(1, 20 + u * 220 - 30), 50 + u * 220, 12 * (1 - u)); }
    g.globalAlpha = was;
  }

  // ---------- C awakened, Doku Kyojin: the demon of the third move, as big as the island. It floods the island, stands up out of the middle of it and slams down ----------
  // flood = the venom runs out, and takes its first bite · rise = it takes shape · rear = it draws back · slam = the blow · sink = it goes back into its flood · life = all gone
  const DT = { dmg: 760, first: .25, stag: 130, wu: 1, flood: .1, reachAll: 1, rise: .45, roar: 1.5, rear: 2.4, slam: 2.75, again: .65, blows: 3, sink: 4.65, life: 6.3, reach: 1400, away: 300, view: 2.5 };
  const FIELDS = [];
  // the sheets: 18 frames of the demon, three across, each standing on the middle of its foot (tools/make_venom.py)
  const GIANT = pic(); GIANT.src = 'fx/doku-giant.png';
  const GIANT_S = pic(); GIANT_S.src = 'fx/doku-giant-small.png';
  const BIG = { w: 449, h: 393 }, SMALL = { w: 232, h: 203 };
  const SLAM = pic(); SLAM.src = 'fx/doku-slam.png';
  const SEA = pic(); SEA.src = 'fx/doku-sea.png';
  const NAME = pic(); NAME.src = 'fx/doku-name.png';
  casts.doku_toge = [[0, {}], [.35, { r: [3, -6], l: [3, -6], lean: -2, crouch: 3, wide: 5 }], [.7, { r: [0, -15], l: [0, -15], lean: -7, crouch: 0, wide: 7, hop: 6 }], [1, { r: [0, -15], l: [0, -15], lean: -7, crouch: 1, wide: 7 }], [1.6, { r: [1, -13], l: [1, -13], lean: -5, crouch: 2, wide: 7 }], [2.2, { r: [10, 10], l: [10, 10], lean: 7, crouch: 9, wide: 9 }], [2.7, { r: [6, 5], l: [4, 5], lean: 2, crouch: 2, wide: 4 }], [3, {}]];
  const thornfield = K.move('Doku Kyojin', 'Your venom demon, as big as the island, rises out of a flood of venom and slams down on everything.', 'doku_toge', DT.dmg, [DT.wu, .6, .6], 60, DT.stag, 60, { short: 'Giant' });
  function fieldCast(c, m, mine, W) {
    const P = W.place(), dawn = !!P && P.id === 'dawn', TS = window.PLACES.TS, size = dawn ? 1 : .45, left = Math.cos(c.a) < -.01;
    const x = even(dawn ? P.w * TS / 2 : c.x + Math.cos(c.a) * 120), y = even(dawn ? P.h * TS / 2 : c.y + Math.sin(c.a) * 60);
    FIELDS.push({ x, y, gx: even(x + (dawn ? (left ? 90 : -90) : 0)), gy: even(y + (dawn ? 340 : 60)), left, x0: c.x, y0: c.y, dawn, size, m, mine, t: 0, got: new Set(), ended: 0 });
    if (near(c, W)) { W.shake(8); W.noise(1.4, .16, 300); W.tone(45, 1.4, 'sawtooth', .14, 30); }
  }
  const inField = (W, f, t) => Math.hypot(t.x - f.x0, t.y - f.y0) - (t.r || 8) <= (f.dawn ? DT.reach : DT.away) && (f.dawn || W.clear(f.x0, f.y0, t.x, t.y));
  function fields(W, dt) {
    for (let n = FIELDS.length - 1; n >= 0; n--) {
      const f = FIELDS[n], was = f.t; f.t += dt;
      const strike = (t, share, stag, knock) => W.damage(t, { ...f.m, atk: Math.round((f.m.atk || 0) * share), m: 1, lunge: 0, type: 'fruit', fruit: 'doku', clip: 'cast:doku_toge', vm: 1, stag, knock }, Math.atan2(t.y - f.y0, t.x - f.x0));
      // the flood bites each enemy as it reaches it
      if (f.mine && f.t >= DT.flood && !f.ended) { const k = Math.min(1, (f.t - DT.flood) / (DT.reachAll - DT.flood)); for (const t of W.targets()) if (!f.got.has(t) && inField(W, f, t) && (k >= 1 || Math.hypot(t.x - f.x0, t.y - f.y0) <= k * k * 1300 * f.size)) { f.got.add(t); strike(t, DT.first, 0, 0); } }
      if (was < DT.rise && f.t >= DT.rise && near(f, W)) { W.shake(12); W.noise(1.2, .2, 200); W.tone(38, 1.2, 'sine', .22, 10); }
      if (was < DT.roar && f.t >= DT.roar && near(f, W)) { W.shake(14); W.noise(.9, .24, 520); W.tone(70, .9, 'sawtooth', .16, -25); W.tone(104, .8, 'square', .06, -40); }
      // three blows, one after the other
      if (f.ended < DT.blows && f.t >= DT.slam + f.ended * DT.again) { f.ended++; if (f.mine) for (const t of W.targets()) if (f.got.has(t) || inField(W, f, t)) strike(t, (1 - DT.first) / DT.blows, f.m.stag, 30); W.smash(f.gx, f.gy, 200 * f.size, 2); if (near(f, W)) { W.shake(24); W.noise(.3, .32, 2800); W.noise(1.4, .26, 380); W.tone(46, 1.2, 'sine', .27, -16); W.tone(120, .6, 'sawtooth', .1, -70); } }
      if (f.t > DT.life) FIELDS.splice(n, 1);
    }
  }
  // which blow it is on, and how long ago that blow landed
  const blow = (t) => { const i = Math.max(0, Math.min(DT.blows - 1, Math.floor((t - DT.slam + .06) / DT.again))); return { i, a: t - DT.slam - i * DT.again, last: i === DT.blows - 1 }; };
  // its weight: it stretches up before each blow and comes down flat and wide on it
  function heft(t) {
    if (t > DT.rear && t < DT.slam - .06) { const u = (t - DT.rear) / (DT.slam - .06 - DT.rear); return [1 - .05 * u, 1 + .09 * u]; }
    if (t < DT.slam - .06 || t >= DT.sink) return [1, 1];
    const b = blow(t);
    if (b.a < 0) return [.95, 1.09];
    if (b.a < .3) { const k = Math.exp(-b.a * 9) * Math.cos(b.a * 24); return [1 + .2 * k, 1 - .24 * k]; }
    if (b.last) return [1 + Math.sin(t * 11) * .015, 1 - Math.sin(t * 11) * .025];
    const u = Math.min(1, (b.a - .3) / (DT.again - .36)); return [1 - .05 * u, 1 + .09 * u];
  }
  // the demon: it comes up out of the flood, breathes, rears back, strikes, and goes down again
  function giantDraw(g, f) {
    const t = f.t, img = f.dawn ? GIANT : GIANT_S, S = f.dawn ? BIG : SMALL; if (t < DT.rise || !img.width) return;
    let n, up = 1;
    if (t < DT.roar) { const u = (t - DT.rise) / (DT.roar - DT.rise); n = Math.min(7, Math.floor(u * 8)); up = 1 - (1 - Math.min(1, u * 1.5)) ** 2; }
    else if (t < DT.rear) n = [8, 9, 10, 11][Math.floor((t - DT.roar) * 9) % 4];
    else if (t < DT.slam - .06) n = 12 + Math.min(2, Math.floor((t - DT.rear) / (DT.slam - .06 - DT.rear) * 3));
    else if (t < DT.sink) { const b = blow(t); n = b.a < .27 ? 15 + Math.min(2, Math.floor((b.a + .06) / .09)) : b.last ? [17, 16][Math.floor(t * 7) % 2] : 12 + Math.min(2, Math.floor((b.a - .27) / (DT.again - .33) * 3)); }
    else { const u = Math.min(1, (t - DT.sink) / (DT.life - .5 - DT.sink)); n = Math.max(0, 7 - Math.floor(u * 8)); up = 1 - u * u; }
    if (up <= .02) return;
    const h = Math.round(S.h * up), breathe = t > DT.roar && t < DT.rear ? Math.round(Math.sin(t * 9)) * 2 : 0, shudder = t > DT.roar && t < DT.roar + .5 || t > DT.slam && t < DT.sink && blow(t).a < .25 ? (Math.floor(t * 30) & 1) * 4 - 2 : 0, sm = g.imageSmoothingEnabled;
    g.save(); g.imageSmoothingEnabled = false; g.translate(f.gx + shudder, f.gy); const [sx, sy] = heft(t); g.scale(f.left ? -sx : sx, sy);
    g.drawImage(img, (n % 3) * S.w, Math.floor(n / 3) * S.h, S.w, h, -S.w, -h * 2 + breathe, S.w * 2, h * 2); g.restore(); g.imageSmoothingEnabled = sm;
    // venom boils where it stands
    const wide = S.w * .8 * Math.min(1, up * 1.4);
    for (let i = 0; i < 26; i++) { const u = (t * 1.3 + rnd(i * 3.1)) % 1, x = f.gx + (rnd(i * 7.7) - .5) * wide * 2, y = f.gy + (rnd(i * 2.3) - .5) * 30 * f.size; bead(g, x, y - Math.sin(u * Math.PI) * (20 + rnd(i) * 60) * f.size, (8 + rnd(i + 4) * 12) * f.size * (1 - u * .6), i % 5 === 0 ? '#ff9aa8' : i % 2 ? '#c6314a' : '#8c0052', '#24001a'); }
  }
  // the ring of venom each blow throws out: its far half goes behind the demon, its near half in front
  function slamDraw(g, f, near) {
    if (f.t < DT.slam || !SLAM.width) return; const n = Math.floor(Math.max(0, blow(f.t).a) / .07); if (n > 9) return;
    const k = f.dawn ? 1 : .5, w = even(1280 * k), h = even(800 * k), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    const from = near ? 220 : 0, tall = near ? 180 : 220;
    g.drawImage(SLAM, (n % 2) * 640, Math.floor(n / 2) * 400 + from, 640, tall, f.gx + (f.left ? -90 : 90) * f.size - w / 2, f.gy - 130 * f.size - h * .55 + from / 400 * h, w, tall / 400 * h); g.imageSmoothingEnabled = sm;
  }
  // the lake that runs out from the caller's feet and covers the island
  function seaUnder(g, f, W) {
    const dusk = Math.min(1, f.t / .5) * Math.min(1, Math.max(0, (DT.life - f.t) / .9)); // the sky goes dark
    if (Math.hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1500) { const V = W.view(); g.fillStyle = `rgba(34,0,22,${.46 * dusk})`; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); }
    if (!SEA.width) return;
    const k = Math.min(1, Math.max(0, (f.t - DT.flood) / (DT.reachAll - DT.flood))); if (k <= 0) return;
    const fade = Math.min(1, Math.max(0, (DT.life - f.t) / .9)), r = 40 + k * k * 1300 * f.size, was = g.globalAlpha, sm = g.imageSmoothingEnabled;
    g.save(); g.beginPath(); g.ellipse(f.x0, f.y0, r, r * .62, 0, 0, 6.3); g.clip(); g.globalAlpha = was * fade; g.imageSmoothingEnabled = false;
    const w = even(1200 * f.size), h = even(800 * f.size); g.drawImage(SEA, 0, (Math.floor(f.t * 6) % 3) * 400, 600, 400, f.x - w / 2, f.y - h / 2, w, h); g.restore(); g.imageSmoothingEnabled = sm;
    if (k < 1) hoop(g, f.x0, f.y0, r, r * .62, '#c6314a', 0, 6.3, 6, '#24001a');
  }
  // the flashes, the rings over the ground, and the name, huge, the way a card shows it
  function fieldOver(g, f, W) {
    const V = W.view(), close = Math.hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1500; if (!close) return;
    for (const [at, dur] of [[DT.roar, .1], [DT.slam, .16], [DT.slam + DT.again, .08], [DT.slam + DT.again * 2, .12]]) { const a = f.t - at; if (a >= 0 && a < dur) { g.fillStyle = a < dur / 2 ? 'rgba(255,240,240,.92)' : 'rgba(198,30,70,.55)'; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); } }
    const was = g.globalAlpha;
    for (const [at, much] of [[DT.roar, .6], [DT.slam + .05, 1], [DT.slam + DT.again, .8], [DT.slam + DT.again * 2, 1]]) { const u = f.t - at; if (u <= 0 || u > .8) continue; const rx = 60 + u * 900 * f.size * much; g.globalAlpha = was * (1 - u / .8); hoop(g, f.gx, f.gy, rx, rx * .56, u < .2 ? '#fff0f0' : '#c6314a', 0, 6.3, 8, '#24001a'); const r = 20 + u * 420; if (u < .5) bend(g, f.gx, f.gy, Math.max(1, r - 40), r + 40, 18 * much * (1 - u * 2)); }
    stones(g, { x: f.gx, y: f.gy, t: f.t - DT.slam + DB.hit });
    g.globalAlpha = was;
    const a = f.t - DT.roar + .2; if (NAME.width && a > 0 && a < 1.5) {
      const k = V.w / 1600 < .7 ? .5 : 1, z = k * (1 + 1.2 * Math.max(0, 1 - a / .14)), j = a < .3 ? (Math.floor(f.t * 30) & 1) * 4 : 0, x = V.x + V.w / 2 + j, y = V.y + V.h * .76, sm = g.imageSmoothingEnabled;
      g.imageSmoothingEnabled = false; g.globalAlpha = was * Math.min(1, (1.5 - a) / .25);
      for (const n of [Math.floor(f.t * 12) % 2, 2]) g.drawImage(NAME, 0, n * 200, 800, 200, even(x - 800 * z), even(y - 200 * z), even(1600 * z), even(400 * z));
      g.globalAlpha = was; g.imageSmoothingEnabled = sm;
    }
  }
  // on Dawn Island the camera draws back over the whole island
  let wide = 1;
  function zoom(Z, W) {
    const p = W.player, casting = p.state === 'attack' && p.move && p.move.clip === 'cast:doku_toge', big = casting || FIELDS.some((f) => Math.hypot(f.x0 - p.x, f.y0 - p.y) < 1500 && f.t < DT.life - .7);
    wide += Math.max(-.04, Math.min(.05, (big ? DT.view : 1) - wide)); Z.v = Math.max(Z.v, Math.round(wide * 32) / 32);
  }

  K.add({
    id: 'doku',
    fruit: {
      name: 'Doku Doku no Mi', type: 'Paramecia', rarity: 'epic', color: '#c867e6', dark: '#3d0f5c', role: 'Venom and area denial', moves: [hydra, chloro, demon], awake: [meteor, tsunami, thornfield],
      passive: 'Your blows poison. Poison can’t hurt you, and whoever stays close to you is poisoned.', desc: 'A dark purple fruit that sweats something you should not touch.',
    },
    icons: { fruit_doku: window.PX && window.PX.ICONS.fruit },
    casts,
    status: { doku_venom: { light: true, max: POISON.time, draw: venomed, tick: (W, e, dt, mark) => { mark.acc = (mark.acc || 0) + dt; if (mark.acc >= POISON.tick) { mark.acc -= POISON.tick; W.drain(e, mark.v * POISON.tick, mark.by, C.l); } } } },
    cast: (F, move, c, mine, W) => { if (move.cast === 'doku_hydra') hydraCast(c, move, mine, W); else if (move.cast === 'doku_ball') ballCast(c, move, mine, W); else if (move.cast === 'doku_demon') demonCast(c, move, mine, W); else if (move.cast === 'doku_toge') fieldCast(c, move, mine, W); else if (move.cast === 'doku_wave') waveCast(c, move, mine, W); else if (move.cast === 'doku_meteor') meteorCast(c, move, mine, W); else return false; return true; },
    sound: () => true,
    world: (W, dt) => { hydras(W, dt); balls(W, dt); demons(W, dt); meteors(W, dt); waves(W, dt); fields(W, dt); },
    fine: (ctx) => { for (const q of DEMONS) fiend(ctx, q); },
    things: (add, ctx) => { for (const q of HYDRAS) add(Math.sin(q.a) < -.5 ? q.y - 1 : q.y + Math.max(0, Math.sin(q.a)) * Z.far * reachAt(q.t) + 6, () => dragonDraw(ctx, q), q);
      for (const q of DEMONS) { for (const c of q.spouts) add(c.y + 2, () => column(ctx, q, c), c); }
      for (const b of BALLS) add(ballAt(b).y + 4, () => ballDraw(ctx, b), b);
      for (const q of METEORS) { add(q.y - DB.ry * .7, () => splash(ctx, q, MBACK), q); add(q.y + DB.ry * .7, () => splash(ctx, q, MFRONT), q); }
      for (const f of FIELDS) { add(f.gy, () => giantDraw(ctx, f), f); add(f.gy - 2, () => slamDraw(ctx, f, false), f); add(f.gy + 90 * f.size, () => slamDraw(ctx, f, true), f); }
      for (const q of WAVES) add(waveXY(q).y + 24, () => waveDraw(ctx, q), q);
      for (const q of CLOUDS) { add(q.y - CL.cloud * .55, () => cloudDraw(ctx, q, false), q); add(q.y + CL.cloud * .5, () => cloudDraw(ctx, q, true), q); } },
    // bare hands: the four strikes of the fruit. A weapon keeps its own combo, numbers and reach, soaked in venom
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'doku' + (n + 1), mv: M1[n] }; },
    gear: wake, pack: (p) => [p.awake > 0 ? 1 : 0],
    hud: (p, F, W) => { const max = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < max && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    tick: (p, dt, W) => { awakeTick(p, dt); aura(p, dt, W); const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.dokuSwung && p.t >= m.wu * .85) { m.dokuSwung = 1; swingSound(n, W); } },
    // every blow of the combo poisons
    hit: (t, m, ang, dmg, W) => {
      if (m.aura) return { k: 'doku_venom', time: AURA.time, v: AURA.v };
      if (m.vm) { add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: m.vm === 1 ? 3 : 1, t0: performance.now() }); return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * (m.vm === 1 ? Z.venom : POISON.share))) }; }
      if (m.hydra) { add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: 2, t0: performance.now() }); return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * Z.venom)) }; }
      if (m.demon) return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) };
      if (m.cloud) { add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: 1, t0: performance.now() }); return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) }; }
      const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return;
      const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n };
      if (spark(q, W)) { if (W.keeps()) W.send('doku', 'spark', q); else W.request('doku', 'spark', q); }
      return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) };
    },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('doku', 'spark', q); },
    body, zoom,
    under: (ctx, now, W) => { for (const f of FIELDS) seaUnder(ctx, f, W); for (const q of WAVES) puddlesDraw(ctx, q); for (const q of METEORS) lake(ctx, q); for (const [, q] of W.crew()) if (q.fruit === 'doku' && q.state !== 'dead') fumes(ctx, q, now); for (const q of DEMONS) flood(ctx, q); for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'pool') pool(ctx, q, Math.max(0, now - q.t0) / LIFE.pool, q.venom); else if (q.kind === 'trail') trail(ctx, q, Math.max(0, now - q.t0) / LIFE.trail); },
    over: (ctx, now, W) => { for (const q of METEORS) { ballOver(ctx, q); blast(ctx, q, W); } for (const q of WAVES) waveBlast(ctx, q, W); for (const f of FIELDS) fieldOver(ctx, f, W); for (const q of FX) if (q.kind === 'boom') boom(ctx, q, Math.max(0, now - q.t0) / LIFE.boom); else if (q.kind === 'crest') crest(ctx, q, Math.max(0, now - q.t0) / LIFE.crest); else if (q.kind === 'hit') { const k = Math.max(0, now - q.t0) / LIFE.hit; if (k < 1) splat(ctx, q, k); } },
    leave: () => { NEAR.clear(); FX.length = 0; HYDRAS.length = 0; BALLS.length = 0; CLOUDS.length = 0; DEMONS.length = 0; METEORS.length = 0; WAVES.length = 0; FIELDS.length = 0; },
    reset: (p) => { if (p) p.awake = p.awakeCd = 0; METEORS.length = 0; WAVES.length = 0; FIELDS.length = 0; NEAR.clear(); FX.length = 0; HYDRAS.length = 0; BALLS.length = 0; CLOUDS.length = 0; DEMONS.length = 0; },
  });
})();
