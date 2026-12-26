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
  const DM = { dmg: 280, stag: 80, slam: .34, spread: .42, reach: 170, life: 4.4, every: .7, tick: 30 };
  casts.doku_demon = [[0, {}], [.4, { r: [3, -6], l: [3, -6], lean: -2, crouch: 3, wide: 5 }], [.8, { r: [1, -13], l: [1, -13], lean: -5, crouch: 1, wide: 6 }], [1, { r: [0, -14], l: [0, -14], lean: -6, crouch: 1, wide: 7 }], [1.7, { r: [0, -15], l: [0, -15], lean: -7, crouch: 1, wide: 7 }], [2, { r: [10, 9], l: [10, 9], lean: 6, crouch: 7, wide: 8 }], [2.3, { r: [10, 10], l: [10, 10], lean: 6, crouch: 7, wide: 8 }], [2.7, { r: [6, 5], l: [4, 5], lean: 2, crouch: 2, wide: 4 }], [3, {}]];
  const demon = K.move('Venom Demon', 'Hell\'s Judgment: a giant demon of venom rises behind you, slams the ground and floods it with venom.', 'doku_demon', DM.dmg, [.62, .25, .55], 44, DM.stag, 22, { short: 'Demon' });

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
  const V = { k: '#3a0034', d: '#72085c', m: '#ab1150', l: '#da3b56', w: '#ffb0bc', f: '#740014' };
  const VPAL = [V.k, V.d, V.m, V.l, V.w, V.f].map((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)));
  // the demon in profile, facing right: a heap of running venom, a bat wing, a dragon's head and two clawed arms.
  // strike 0: the near arm is raised, 1: driven into the ground. drip 0 / 1: the venom runs
  function fiendArt(strike, drip) {
    const key = strike + ',' + drip; let c = FIEND.get(key); if (c) return c;
    const W0 = 112, H0 = 90; c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(W0 / 2, H0); g.scale(.82, .82);
    const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    const stroke = (col, w, pts) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); };
    const ball = (col, x, y, r) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); };
    // a clawed arm: shoulder, elbow, hand, three hooked talons pointing `aim`
    const limb = (col, lit, sh, el, ha, aim) => {
      stroke(col, 15, [sh, el]); stroke(col, 11, [el, ha]); ball(col, el[0], el[1], 7); ball(col, ha[0], ha[1], 8); stroke(lit, 2.6, [[sh[0], sh[1] - 5], [el[0], el[1] - 5], [ha[0], ha[1] - 4]]);
      for (const f of [-1, 0, 1]) { const a = aim + f * .6, mx = ha[0] + Math.cos(a) * 11, my = ha[1] + Math.sin(a) * 9; stroke(col, 5, [ha, [mx, my]]); stroke(col, 2.6, [[mx, my], [mx + Math.cos(a + .8) * 7, my + Math.sin(a + .8) * 7]]); }
    };
    // the far wing and the far arm, in shadow
    poly(V.f, [[-4, -60], [-22, -96], [-2, -108], [26, -100], [12, -96], [14, -86], [2, -92], [2, -78]]);
    if (!strike) limb(V.f, V.m, [8, -54], [34, -42], [52, -46], .2); else limb(V.f, V.m, [8, -50], [34, -34], [50, -26], .6);
    // the near wing: an arched bone and a scalloped web
    const wing = [[-16, -54], [-38, -74], [-62, -90], [-50, -100], [-28, -106], [-2, -100], [14, -90], [-2, -92], [-6, -82], [-16, -90], [-19, -76], [-30, -82], [-28, -68]];
    poly(V.d, wing); stroke(V.l, 4, [[-16, -56], [-30, -84], [-28, -106]]); stroke(V.l, 3.4, [[-62, -90], [-50, -100], [-28, -106], [-2, -100], [14, -90]]); stroke(V.m, 2.4, [[-30, -84], [-60, -90]]); stroke(V.m, 2.4, [[-30, -84], [-6, -82]]);
    // the body: a hunched heap that pools at its foot
    poly(V.m, [[-56, 0], [-52, -9], [-42, -13], [-45, -24], [-35, -28], [-39, -39], [-27, -42], [-29, -54], [-16, -56], [-13, -66], [2, -70], [16, -66], [23, -52], [17, -38], [25, -27], [22, -16], [34, -8], [40, 0]]);
    // tongues of venom running down it
    for (let i = 0; i < 26; i++) {
      const u = rnd(i * 4.7), x = -40 + rnd(i * 2.3) * 58, top = -62 + u * 46 + Math.abs(x + 8) * .35, len = 8 + rnd(i * 6.1) * 18 + drip * (i % 3) * 3, y1 = Math.min(-3, top + len), bend = (x + 8) * .12;
      const col = i % 3 === 0 ? V.l : i % 3 === 1 ? V.d : V.l, w = 2.6 + rnd(i) * 3;
      stroke(col, w, [[x, top], [x + bend * .4, (top + y1) / 2], [x + bend, y1]]); ball(col, x + bend, y1 + drip * 2, w * .72);
      if (i % 3 === 0) stroke(V.w, 1.3, [[x - 1, top + 2], [x + bend * .4 - 1, (top + y1) / 2]]);
    }
    stroke(V.l, 3, [[-52, -5], [-36, -2], [-14, -6], [8, -2], [34, -4]]);
    for (const [x, y] of [[-29, -55], [-38, -40], [-44, -25], [-20, -62]]) poly(V.d, [[x, y], [x - 13, y - 7], [x + 2, y - 9]]); // spines down the back
    runs(g, 40, -48, 22, -66, -18, 2, drip); runs(g, 14, -52, 4, -104, -82, 31, drip);
    // drips hanging off the wing, the jaw and the neck
    for (const [x, y, n] of [[-60, -89, 9], [-30, -81, 12], [-17, -89, 7], [30, -58, 8], [40, -52, 6], [-42, -39, 8]]) { const len = n + drip * 3; stroke(V.m, 3, [[x, y], [x, y + len]]); ball(V.l, x, y + len, 2.4); }
    // the neck and the head, lined so the face stands clear of the body
    const rimmed = (col, pts) => { stroke(V.k, 4.5, pts.concat([pts[0]])); poly(col, pts); };
    poly(V.m, [[-10, -62], [2, -80], [18, -84], [30, -76], [20, -52]]); stroke(V.d, 3, [[2, -60], [14, -74]]); stroke(V.d, 3, [[8, -54], [20, -68]]); stroke(V.l, 3, [[-6, -66], [6, -80], [18, -83]]);
    rimmed(V.d, [[16, -86], [0, -104], [-10, -106], [2, -96], [8, -82]]); rimmed(V.l, [[24, -90], [16, -108], [7, -114], [15, -100], [18, -86]]); // horns
    rimmed(V.d, [[14, -76], [-6, -80], [6, -74], [-4, -68], [16, -68]]); // frill
    poly(V.k, [[22, -76], [52, -72], [44, -54], [24, -66]]); // the open mouth
    rimmed(V.d, [[16, -68], [28, -66], [42, -56], [46, -55], [38, -50], [26, -56], [14, -64]]); stroke(V.l, 2.4, [[18, -66], [28, -63], [42, -55]]); // lower jaw
    rimmed(V.m, [[10, -84], [20, -93], [33, -91], [46, -82], [55, -76], [53, -70], [42, -72], [30, -74], [20, -70], [10, -74]]); stroke(V.l, 3.4, [[14, -87], [24, -91], [33, -88], [46, -80], [54, -74]]); stroke(V.d, 2, [[20, -76], [36, -76], [50, -72]]);
    for (let x = 27; x < 52; x += 7) poly(V.w, [[x, -73], [x + 5, -73], [x + 3, -64]]); for (let x = 25; x < 42; x += 7) poly(V.w, [[x, -60 + (x - 26) * .35], [x + 5, -58 + (x - 26) * .35], [x + 3.5, -68 + (x - 26) * .4]]);
    poly(V.k, [[23, -86], [35, -85], [31, -79], [25, -81]]); poly('#ffffff', [[25, -84.5], [33, -83.5], [30, -81]]); // the eye
    // the near arm, its hand dark with venom
    if (!strike) limb(V.m, V.l, [0, -52], [30, -46], [44, -64], -.9); else limb(V.m, V.l, [0, -50], [26, -26], [47, -12], .5);
    const hand = strike ? [47, -12] : [44, -64];
    for (const f of [-1, 0, 1]) { const a = (strike ? .5 : -.9) + f * .6, mx = hand[0] + Math.cos(a) * 11, my = hand[1] + Math.sin(a) * 9; stroke(V.f, 5, [hand, [mx, my]]); stroke(V.f, 2.6, [[mx, my], [mx + Math.cos(a + .8) * 7, my + Math.sin(a + .8) * 7]]); }
    ball(V.f, hand[0], hand[1], 7);
    hardV(g, W0, H0); FIEND.set(key, c); return c;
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
  // before it has a shape: stage 0 a standing pillar of venom, stage 1 a slumped heap with something stirring in it
  function heapArt(stage, drip) {
    const key = 'heap' + stage + drip; let c = FIEND.get(key); if (c) return c;
    const W0 = 112, H0 = 90; c = document.createElement('canvas'); c.width = W0; c.height = H0; const g = c.getContext('2d', { willReadFrequently: true });
    g.translate(W0 / 2, H0); g.scale(.82, .82);
    const poly = (col, pts) => { g.fillStyle = col; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); };
    if (!stage) poly(V.m, [[-30, 0], [-22, -10], [-20, -48], [-24, -66], [-18, -86], [-12, -82], [-8, -100], [0, -96], [6, -106], [12, -92], [20, -94], [22, -74], [18, -52], [23, -30], [21, -10], [32, 0]]);
    else poly(V.m, [[-44, 0], [-36, -12], [-33, -28], [-22, -34], [-20, -52], [-10, -50], [-4, -64], [6, -56], [20, -66], [24, -50], [34, -48], [30, -32], [38, -18], [36, -8], [46, 0]]);
    runs(g, stage ? 46 : 54, stage ? -38 : -26, stage ? 40 : 26, stage ? -60 : -104, -14, 11 + stage, drip);
    hardV(g, W0, H0); FIEND.set(key, c); return c;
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
    const was = g.globalAlpha, dusk = Math.min(1, q.t / .3) * Math.min(1, Math.max(0, (1.9 - q.t) / .5));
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
  // the demon itself: a pillar of venom stands up behind the pirate and takes its shape
  function fiend(g, q) {
    const rise = Math.min(1, Math.max(0, (q.t - .06) / .24)), sink = Math.max(0, (q.t - 1.5) / .55), up = (1 - (1 - rise) ** 2) * (1 - sink * sink), was = g.globalAlpha;
    const base = q.y - 12, x = even(q.x - q.dir * 8 + (sink ? Math.sin(q.t * 40) * 3 * sink : 0)), alpha = Math.min(1, (1 - sink) * 1.6);
    g.globalAlpha = was * alpha;
    const drip = Math.floor(q.t * 7) % 2, put = (art, sx, sy, dy) => { const w = art.width * 2, h = art.height * 2; g.save(); g.translate(x, 0); g.scale(q.dir, 1); g.drawImage(art, even(-w * sx / 2), even(base - h * sy + dy), even(w * sx), even(h * sy)); g.restore(); };
    // out of the pool: a pillar shoots up, slumps into a heap and the heap grows into the demon; it goes back the same way
    const born = q.t < .19 || sink > .7, stirring = !born && (q.t < .28 || sink > .4);
    if (born) { const k = sink ? 1 - (sink - .7) / .3 : Math.min(1, q.t / .11), melt = sink ? 0 : Math.max(0, (q.t - .12) / .07); if (k > 0) put(heapArt(melt > .5 || sink > .85 ? 1 : 0, drip), 1.3 - k * .3 + melt * .2, (.25 + k * .75) * (1 - melt * .3), 0); }
    else if (stirring) put(heapArt(1, drip), 1.04, 1, 0);
    else {
      const strike = q.t >= DM.slam - .04 ? 1 : 0, grow = Math.min(1, (q.t - .28) / .08), sy = (.84 + grow * .16) * (1 - sink * .4);
      put(fiendArt(strike, drip), 1.08 - grow * .08 + sink * .2, sy, (strike && q.t < DM.slam + .12 ? 6 : 0) + Math.sin(q.t * 7) * 2);
    }
    if (up > 0) {
      // venom streams off it
      for (let i = 0; i < 14; i++) { const u = (q.t * 1.3 + rnd(i * 4.1)) % 1, yy = base - (20 + rnd(i * 2.7) * 110) * up + u * 70; if (yy < base) bead(g, x + (rnd(i * 9.3) - .5) * 150, yy, 7 - u * 4, i % 3 ? V.m : V.l, V.k); }
      if (!born && !stirring && up > .9) { const ex = x + q.dir * 47, ey = base - 122 + Math.sin(q.t * 7) * 2; for (let i = 0; i < 7; i++) { const th = 8 - i; dot(g, i < 2 ? '#ffffff' : V.w, ex - q.dir * i * 5 + Math.sin(q.t * 24 + i) * 2, ey - i * 2.4, th, th > 3 ? 4 : 2); } }
    }
    for (let i = 0; i < 7; i++) { const art = spoutArt(i % 2), h = (18 + rnd(i * 3.7) * 18 + Math.sin(q.t * 8 + i * 1.7) * 6) * Math.min(1, q.t * 8) * (1 - sink * sink); if (h > 4) g.drawImage(art, even(x + (i - 3) * 17 - 22 + rnd(i * 5.3) * 8), even(base + 8 - h + rnd(i * 8.1) * 6), 44, even(h)); }
    if (rise < 1 || sink) for (let i = 0; i < 40; i++) { const u = Math.sin((rnd(i * 2.9) * .5 + .5 * (sink || rise)) * Math.PI); bead(g, x + (rnd(i * 6.7) - .5) * 230, base - u * (8 + rnd(i * 4.4) * 46), 4 + rnd(i) * 8, i % 3 ? V.m : V.l, V.k); }
    g.globalAlpha = was;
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
    if (clip === 'cast:doku_demon') return caller(ctx, p, s, o, fx);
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
      name: 'Doku Doku no Mi', type: 'Paramecia', rarity: 'epic', color: '#c867e6', dark: '#3d0f5c', role: 'Venom and area denial', off: true, moves: [hydra, chloro, demon],
      passive: 'Your blows poison.', desc: 'A dark purple fruit that sweats something you should not touch.',
    },
    icons: { fruit_doku: window.PX && window.PX.ICONS.fruit },
    casts,
    status: { doku_venom: { light: true, max: POISON.time, draw: venomed, tick: (W, e, dt, mark) => { mark.acc = (mark.acc || 0) + dt; if (mark.acc >= POISON.tick) { mark.acc -= POISON.tick; W.drain(e, mark.v * POISON.tick, mark.by, C.l); } } } },
    cast: (F, move, c, mine, W) => { if (move.cast === 'doku_hydra') hydraCast(c, move, mine, W); else if (move.cast === 'doku_ball') ballCast(c, move, mine, W); else if (move.cast === 'doku_demon') demonCast(c, move, mine, W); else return false; return true; },
    sound: () => true,
    world: (W, dt) => { hydras(W, dt); balls(W, dt); demons(W, dt); },
    things: (add, ctx) => { for (const q of HYDRAS) add(Math.sin(q.a) < -.5 ? q.y - 1 : q.y + Math.max(0, Math.sin(q.a)) * Z.far * reachAt(q.t) + 6, () => dragonDraw(ctx, q), q);
      for (const q of DEMONS) { add(q.y - 8, () => fiend(ctx, q), q); for (const c of q.spouts) add(c.y + 2, () => column(ctx, q, c), c); }
      for (const b of BALLS) add(ballAt(b).y + 4, () => ballDraw(ctx, b), b);
      for (const q of CLOUDS) { add(q.y - CL.cloud * .55, () => cloudDraw(ctx, q, false), q); add(q.y + CL.cloud * .5, () => cloudDraw(ctx, q, true), q); } },
    // bare hands: the four strikes of the fruit. A weapon keeps its own combo, numbers and reach, soaked in venom
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'doku' + (n + 1), mv: M1[n] }; },
    tick: (p, dt, W) => { const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.dokuSwung && p.t >= m.wu * .85) { m.dokuSwung = 1; swingSound(n, W); } },
    // every blow of the combo poisons
    hit: (t, m, ang, dmg, W) => {
      if (m.hydra) { add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: 2, t0: performance.now() }); return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * Z.venom)) }; }
      if (m.demon) return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) };
      if (m.cloud) { add({ kind: 'hit', x: Math.round(t.x), y: Math.round(t.y - 20), n: 1, t0: performance.now() }); return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) }; }
      const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return;
      const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n };
      if (spark(q, W)) { if (W.keeps()) W.send('doku', 'spark', q); else W.request('doku', 'spark', q); }
      return { k: 'doku_venom', time: POISON.time, v: Math.max(POISON.min, Math.round(dmg * POISON.share)) };
    },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('doku', 'spark', q); },
    body,
    under: (ctx, now) => { for (const q of DEMONS) flood(ctx, q); for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'pool') pool(ctx, q, Math.max(0, now - q.t0) / LIFE.pool, q.venom); else if (q.kind === 'trail') trail(ctx, q, Math.max(0, now - q.t0) / LIFE.trail); },
    over: (ctx, now) => { for (const q of FX) if (q.kind === 'boom') boom(ctx, q, Math.max(0, now - q.t0) / LIFE.boom); else if (q.kind === 'crest') crest(ctx, q, Math.max(0, now - q.t0) / LIFE.crest); else if (q.kind === 'hit') { const k = Math.max(0, now - q.t0) / LIFE.hit; if (k < 1) splat(ctx, q, k); } },
    leave: () => { FX.length = 0; HYDRAS.length = 0; BALLS.length = 0; CLOUDS.length = 0; DEMONS.length = 0; },
    reset: () => { FX.length = 0; HYDRAS.length = 0; BALLS.length = 0; CLOUDS.length = 0; DEMONS.length = 0; },
  });
})();
