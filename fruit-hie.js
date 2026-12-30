// Mare dei Sogni: the Hie Hie no Mi, the ice fruit. Everything of this fruit goes in this file, through FRUITKIT.add: see docs/fruits/hie.md
'use strict';
(() => {
  const K = window.FRUITKIT;

  // ================= rules =================
  // M1, Frost Knuckles: jab, cross, hook, hammer. m adds up to 4.2
  const M1 = [
    { wu: .11, act: .08, rec: .20, m: .9, stam: 8, stag: 8, knock: 3, range: 28, arc: 80, lunge: 8 },
    { wu: .12, act: .08, rec: .22, m: .9, stam: 8, stag: 8, knock: 3, range: 30, arc: 90, lunge: 10 },
    { wu: .14, act: .10, rec: .24, m: 1.0, stam: 10, stag: 12, knock: 4, range: 30, arc: 130, sweep: 1, lunge: 10 },
    { wu: .20, act: .10, rec: .34, m: 1.4, stam: 14, stag: 26, knock: 46, range: 38, arc: 110, lunge: 26, last: true },
  ];
  const HAND = ['l', 'r', 'l', 'both']; // the fist that strikes
  const nOf = (clip) => (/^cast:hie[1-4]$/.test(clip || '') ? +clip.slice(-1) - 1 : -1);

  // ================= poses: eight for each blow =================
  // moments: 0 start · 1 end of the wind-up · 2 end of the strike · 3 back on guard
  const casts = {
    hie1: [[0, {}], [.5, { l: [2, 4], r: [5, 1], lean: -1, crouch: 1, wide: 2 }], [1, { l: [-2, 3], r: [5, 1], lean: -2, crouch: 2, wide: 3 }], [1.2, { l: [12, 2], r: [3, 2], lean: 3, wide: 4 }], [1.7, { l: [13, 2], r: [3, 2], lean: 4, wide: 4 }], [2.2, { l: [9, 3], r: [4, 2], lean: 2, wide: 3 }], [2.6, { l: [6, 3], r: [5, 3], lean: 1, wide: 2 }], [3, {}]],
    hie2: [[0, {}], [.5, { r: [-1, 4], l: [6, 2], lean: -1, crouch: 1, wide: 2 }], [1, { r: [-5, 2], l: [7, 2], lean: -3, crouch: 2, wide: 4 }], [1.2, { r: [12, 2], l: [0, 5], lean: 4, wide: 5 }], [1.7, { r: [13, 3], l: [-2, 5], lean: 5, wide: 5 }], [2.2, { r: [10, 3], l: [1, 5], lean: 3, wide: 4 }], [2.6, { r: [6, 4], l: [4, 4], lean: 1, wide: 2 }], [3, {}]],
    hie3: [[0, {}], [.5, { l: [0, 3], r: [4, 3], lean: -2, crouch: 2, wide: 3 }], [1, { l: [-5, 0], r: [5, 3], lean: -3, crouch: 3, wide: 4 }], [1.3, { l: [6, -1], r: [2, 4], lean: 2, crouch: 1, wide: 4 }], [1.7, { l: [12, 2], r: [-2, 5], lean: 4, wide: 5 }], [2.2, { l: [8, 6], r: [-1, 5], lean: 3, wide: 4 }], [2.6, { l: [4, 6], r: [3, 4], lean: 1, wide: 3 }], [3, {}]],
    hie4: [[0, {}], [.5, { r: [2, -3], l: [2, -3], lean: -1, crouch: 3, wide: 3 }], [1, { r: [1, -10], l: [2, -10], lean: -4, hop: 5, wide: 3 }], [1.3, { r: [9, -2], l: [8, -2], lean: 3, hop: 3, wide: 4 }], [1.6, { r: [8, 11], l: [7, 11], lean: 6, crouch: 6, wide: 5, hop: 0 }], [2.4, { r: [8, 11], l: [7, 11], lean: 5, crouch: 6, wide: 5 }], [2.7, { r: [6, 7], l: [5, 7], lean: 2, crouch: 3, wide: 3 }], [3, {}]],
  };

  // Z, Ice Block: Partisan: three spears of ice form over the shoulders, then fly. They slow whom they hit and never freeze
  const Z = { each: 70, stag: 20, speed: 430, far: 210, gap: .05, slow: .55, chill: 3 };
  casts.hie_partisan = [[0, {}], [.35, { r: [2, -4], l: [6, 2], lean: -1, wide: 2 }], [.7, { r: [-2, -8], l: [9, 0], lean: -3, crouch: 1, wide: 3 }], [1, { r: [-4, -8], l: [10, 0], lean: -4, crouch: 2, wide: 4 }], [1.25, { r: [12, 0], l: [0, 5], lean: 4, crouch: 1, wide: 5 }], [1.8, { r: [13, 3], l: [-2, 5], lean: 5, wide: 5 }], [2.4, { r: [8, 4], l: [2, 4], lean: 2, wide: 3 }], [3, {}]];
  const partisan = K.move('Ice Block: Partisan', 'Three spears of ice form over your shoulders and fly. Whoever they hit is slowed.', 'hie_partisan', Z.each, [.38, .2, .34], 22, Z.stag, 7, { short: 'Partisan', hits: 3 });

// X, Ice Time: a wave of frost runs along the ground to one enemy, and ice closes round them in steps. It holds for 2 s at most
  const X = { reach: 140, run: .18, hold: 2 };
  casts.hie_icetime = [[0, {}], [.35, { r: [-2, 2], l: [6, 2], lean: -1, crouch: 1, wide: 2 }], [.7, { r: [-6, 1], l: [8, 1], lean: -3, crouch: 3, wide: 4 }], [1, { r: [-7, 0], l: [9, 1], lean: -4, crouch: 3, wide: 4 }], [1.2, { r: [13, 1], l: [0, 4], lean: 5, crouch: 2, wide: 5 }], [1.9, { r: [13, 1], l: [-1, 4], lean: 5, crouch: 2, wide: 5 }], [2.5, { r: [8, 3], l: [2, 4], lean: 2, wide: 3 }], [3, {}]];
  const iceTime = K.move('Ice Time', 'Frost runs along the ground and ice closes round one enemy. Captains break out sooner, and a boss only loses its guard.', 'hie_icetime', 160, [.42, .16, .4], 30, 80, 12, { short: 'Ice Time' });

// C, Ice Age: you drive your hands into the ground and the cold runs out all round you. Whoever it reaches is frozen (a boss never is)
  const AGE = { reach: 150, grow: .5, hold: 2 };
  casts.hie_iceage = [[0, {}], [.4, { r: [2, -10], l: [3, -10], lean: -3, wide: 3 }], [.8, { r: [1, -12], l: [2, -12], lean: -4, hop: 4, wide: 4 }], [1, { r: [6, -6], l: [5, -6], crouch: 2, wide: 4, hop: 0 }], [1.2, { r: [9, 11], l: [6, 11], lean: 6, crouch: 6, wide: 6 }], [2.4, { r: [9, 11], l: [6, 11], lean: 5, crouch: 6, wide: 6 }], [2.7, { r: [6, 7], l: [5, 7], lean: 2, crouch: 3, wide: 3 }], [3, {}]];
  const iceAge = K.move('Ice Age', 'The ground freezes all round you, far and wide. Every enemy it reaches is frozen. Captains break out sooner, and a boss only loses its guard.', 'hie_iceage', 360, [.7, .25, .6], 45, 120, 21, { short: 'Ice Age' });

// Passives: the sea freezes under your feet, so you can walk on it. Enemies who come close are chilled and move 15% slower
  const NEAR = { reach: 40, slow: .85 };
  // is there water at this spot of this place? (never outside the map)
  const water = (x, y, W) => { const P = W.place(), L = window.PLACES; return !!P && L.cell(P, x, y) >= 0 && x > L.TS && y > L.TS && x < (P.w - 1) * L.TS && y < (P.h - 1) * L.TS && !!L.tile(P, x, y).water; };

  // ================= pictures: chunky pixels (2x2), own colours =================
  const C = { k: '#1f4a86', w: '#f6ffff', a: '#aef2e2', t: '#4fc0b4', v: '#3b5f93' };
  // k is the outline of the ice: dark blue, not the black of the pirate (Nick)
  // the ice on a fist, seen pointing to the right. The fist sits in the second column, halfway down. It is the same size on every blow (Nick)
  const ICE = ['.kk.', 'kawk', 'ktak', '.kk.'];
  const even = (v) => Math.round(v / 2) * 2;
  const dot = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  // grid turned toward the side the pirate looks at (0 down, 1 right, 2 up, 3 left), then put so that (x, y) is the fist
  function ice(g, rows, x, y, dir) {
    const H = rows.length, W = rows[0].length, cy = Math.floor(H / 2);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const c = rows[j][i]; if (c === '.') continue;
      const u = i - 1, v = j - cy, [dx, dy] = dir === 1 ? [u, v] : dir === 3 ? [-u, v] : dir === 0 ? [v, u] : [v, -u];
      dot(g, C[c], x + dx * 2, y + dy * 2);
    }
  }
  const rnd = (s) => { const v = Math.sin(s * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); };

  // frost that gathers on the fist while it is drawn back
  function gather(g, x, y, k, seed) { for (let i = 0; i < 6; i++) { const a = i * 1.047 + rnd(seed + i), d = (1 - ((k * 1.6 + rnd(seed + i * 7)) % 1)) * 16 + 4; dot(g, i % 2 ? C.w : C.a, x + Math.cos(a) * d, y + Math.sin(a) * d * .8); } }
  // what the fist leaves behind it in the air
  function streak(g, n, x, y, face, k) {
    const c = Math.cos(face), s = Math.sin(face), fade = 1 - k;
    if (n === 2) { for (let i = 0; i < 11; i++) { const a = face - 1.5 + i * .25 * Math.min(1, .35 + k * 1.6), r = 22 + (i % 2) * 2; if (i / 11 < k - .45) continue; dot(g, i > 7 ? C.w : i > 3 ? C.a : C.t, x + Math.cos(a) * r, y - 18 + Math.sin(a) * r * .65, i > 7 ? 4 : 2, 2); } return; }
    for (let line = -1; line <= 1; line++) { const len = (line ? 8 : 14) * fade + 2; for (let d = 0; d < len; d += 2) { const b = 10 + d + (line ? 4 : 0); dot(g, d < 4 ? C.w : d < 9 ? C.a : C.t, x - c * b - s * line * 5, y - s * b + c * line * 5); } }
  }
  // ---------- what stays for a moment after a blow: seen by everybody ----------
  const FX = [];
  const add = (q) => { if (FX.some((o) => o.kind === q.kind && o.x === q.x && o.y === q.y && q.t0 - o.t0 < 200)) return false; FX.push(q); if (FX.length > 40) FX.shift(); return true; };
  const LIFE = { hit: 320, shatter: 1100, break: 380, burst: 420, spikes: 950, cold: 700, path: 2100, ring: 420, smash: 700, sheet: 2700, snow: 2400, flash: 180, rubble: 900, age: 4100 };
  function shards(g, q, k, count, far, seed) {
    for (let i = 0; i < count; i++) { const a = rnd(seed + i) * 6.283, v = (.45 + rnd(seed + i * 3)) * far, x = q.x + Math.cos(a) * v * k, y = q.y + Math.sin(a) * v * k * .6 + 26 * k * k, big = i % 3 === 0 && k < .6; if (k > .7 && i % 2) continue; dot(g, C.v, x, y + 2, big ? 4 : 2, 2); dot(g, i % 4 === 0 ? C.w : i % 4 === 1 ? C.t : C.a, x, y, big ? 4 : 2, 2); if (big) dot(g, C.w, x, y - 2); }
  }
  function sparkDraw(g, q, k) {
    const s = 1 + q.n * .25;
    if (k < .3) { const r = (k < .15 ? 8 : 12) * s; for (let d = -r; d <= r; d += 2) { dot(g, C.w, q.x + d, q.y); dot(g, C.w, q.x, q.y + d * .8); if (Math.abs(d) < r * .6) { dot(g, C.a, q.x + d, q.y + d); dot(g, C.a, q.x + d, q.y - d); } } }
    else shards(g, q, (k - .3) / .7, 6 + q.n * 2, 16 * s, q.x + q.y);
  }
  // the hammer blow: frost spreads on the ground in four steps, then goes away in pieces
  function frost(g, q, k) {
    const R = k < .08 ? 10 : k < .16 ? 17 : k < .26 ? 23 : 26, gone = Math.max(0, (k - .55) / .45);
    for (let y = -R; y <= R; y += 2) for (let x = -R; x <= R; x += 2) { const d = Math.hypot(x, y) / R; if (d > 1) continue; const h = rnd(x * 3.1 + y * 17.3 + q.x); if (h < gone * 1.1) continue; const ray = Math.abs(Math.sin(Math.atan2(y, x) * 4 + q.x)) > .93; if (!ray && h < d * .9) continue; dot(g, ray ? C.w : d > .72 ? C.t : C.a, q.x + x, q.y + y * .55); }
  }

  // ---------- the ice on a weapon ----------
  // where the weapon is, taken from the drawing itself (every weapon, every swing): the pixels of the two hand layers that are not the hand
  function steel(s, o) {
    const q = window.PX.parts(s, o, 1), out = [];
    for (const layer of q.list) {
      if (layer.n !== 'handR' && layer.n !== 'handL') continue;
      const px = layer.px, [hx, hy] = layer.at;
      for (let i = 0; i < px.length; i++) { const v = px[i]; if (!v || (v & 0xffffff) === 0x0d1116) continue; const x = i % window.PX.W, y = Math.floor(i / window.PX.W), d = Math.hypot(x - hx, y - hy); if (d > 3) out.push([x, y, d]); }
    }
    return out;
  }
  // paints the pirate and says where the two hands are on the sheet. The small pirates of chunk.js say it themselves (CHUNK.last); the finer bodies give the shoulders' hands
  function painted(s, o) {
    const R = window.PX.paint(s, o), L = R.small && window.CHUNK && window.CHUNK.last;
    return { R, L, hand: L ? { r: L.r || R.hand.r, l: L.l || L.r || R.hand.l } : R.hand };
  }
  // the ice lies on the far part of the blade, the same on every blow
  function coat(g, cells, seed) {
    if (!cells.size) return;
    for (const [x, y] of [...cells.values()]) for (const d of [-2, 2]) if (cells.has(x + d + ',' + (y + 2)) && !cells.has(x + d + ',' + y) && !cells.has(x + ',' + (y + 2))) cells.set(x + d + ',' + y, [x + d, y]);
    const list = [...cells.values()];
    for (const [x, y] of list) for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has(x + dx + ',' + (y + dy))) dot(g, C.k, x + dx, y + dy);
    for (const [x, y] of list) { const h = rnd(x * 7.3 + y * 3.9 + seed); dot(g, h < .18 ? C.w : h < .75 ? C.a : C.t, x, y); }
  }
  function sheath(pix, at) {
    const cells = new Map();
    if (!pix.length) return cells;
    const far = Math.max(...pix.map((v) => v[2]));
    for (const [x, y, d] of pix) if (d >= far * .35) { const [X, Y] = at([x, y]); cells.set(even(X) + ',' + even(Y), [even(X), even(Y)]); }
    return cells;
  }
  // which blow of a weapon combo this is (3 = the last one, which shatters the ice)
  const bareKind = (k) => k === 'unarmed' || k === 'knuckles';
  const combo = (p) => window.ANIMS.setOf(p.sprite && p.sprite.style, p.wb.kind).light.length;
  const stepOfWeapon = (p, clip) => { const r = /^light(\d)$/.exec(clip || ''); return r ? (+r[1] >= combo(p) - 1 ? 3 : Math.min(2, +r[1])) : -1; };

  // ---------- the pirate during a blow ----------
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    if (p.state === 'attack' && p.move && clip === 'cast:hie_pheasant' && p.t < p.move.wu) return gathering(ctx, p, s, o, fx);
    if (p.state === 'attack' && p.move && clip === 'cast:hie_partisan' && p.t < p.move.wu) return forming(ctx, p, s, o, fx);
    if (p.state === 'attack' && p.move && (clip === 'cast:hie_icetime' || clip === 'cast:hie_iceage') && p.t < p.move.wu) return calling(ctx, p, s, o, fx);
    if (p.state !== 'attack' || !p.move) return false;
    if (!bareKind(p.wb.kind)) return armedBody(ctx, p, s, o, fx, clip, now, W);
    const n = nOf(clip); if (n < 0) return false;
    const m = p.move, bare = bareKind(s.weapon), { R, hand } = painted({ ...s, weapon: 'unarmed', stow: bare ? s.stow : s.weapon }, o);
    const X = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1, t = p.t, hit = t - m.wu, dir = o.dir;
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    const hands = [['l', at(hand.l)], ['r', at(hand.r)]], broken = n === 3 && hit > m.act * .75;
    const fists = () => { if (broken) return; for (const [, [x, y]] of hands) ice(ctx, ICE, x, y, dir); };
    if (dir === 2) fists(); // from behind, the body hides what it holds in front
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    if (dir !== 2) fists();
    for (const [side, [x, y]] of hands) {
      if (HAND[n] !== 'both' && HAND[n] !== side) continue;
      if (t < m.wu) gather(ctx, x, y, t / m.wu, n * 13 + 1);
      else if (hit < m.act + .08 && !broken) { const k = Math.min(1, hit / (m.act + .08)); if (n === 3) { for (let i = -1; i <= 1; i++) for (let d = 6; d < 22 * (1 - k) + 8; d += 2) dot(ctx, d < 12 ? C.w : C.a, x + i * 5 - Math.cos(p.face) * d * .4, y - d); } else streak(ctx, n, n === 2 ? X : x, n === 2 ? Y : y, p.face, k); }
    }
    if (broken && !m.hieBroke) { m.hieBroke = 1; const gx = Math.round(p.x + Math.cos(p.face) * 24), gy = Math.round(p.y + Math.sin(p.face) * 24); add({ kind: 'shatter', x: gx, y: gy, t0: now }); }
    return true;
  }

  // with a weapon in hand the swing is the weapon's own: the ice only grows on it
  function armedBody(ctx, p, s, o, fx, clip, now, W) {
    const step = stepOfWeapon(p, clip); if (step < 0 || !K.armed(p, W.player)) return false;
    const m = p.move, t = p.t, hit = t - m.wu, fine = window.CHUNK ? null : steel(s, o), { R, L, hand } = painted(s, o), pix = L ? L.held.map(([x, y]) => [x, y, Math.min(Math.hypot(x - hand.r[0], y - hand.r[1]), Math.hypot(x - hand.l[0], y - hand.l[1]))]) : fine || steel(s, o), X = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1;
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    const broken = step === 3 && hit > m.act;
    const cells = broken ? new Map() : sheath(pix, at);
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    coat(ctx, cells, step);
    if (pix.length && t < m.wu) { const tip = pix.reduce((a, b) => (b[2] > a[2] ? b : a)), [x, y] = at(tip); gather(ctx, x, y, t / m.wu, step * 13 + 1); }
    if (broken && !m.hieBroke) { m.hieBroke = 1; const gx = Math.round(p.x + Math.cos(p.face) * 28), gy = Math.round(p.y + Math.sin(p.face) * 28); add({ kind: 'shatter', x: gx, y: gy, t0: now }); }
    return true;
  }

  // ---------- the spears ----------
  // where spear i waits before it flies: behind the shoulders, on the ground plan (h = its height above the ground)
  const side = (a) => (Math.cos(a) < -.7 ? -1 : 1); // looking left, the same picture as looking right, mirrored
  const post = (x, y, a, i) => { const c = Math.cos(a), sn = Math.sin(a), off = (i - 1) * 15 * side(a); return { x: x - c * 14 - sn * off, y: y - sn * 14 + c * off, h: 40 }; };
  // where spear i is DRAWN while it waits, measured from your feet: well clear of the body and of the other two, the face stays free (Nick).
  // Seen from the side: one over the head, two behind the back. Seen from the front or the back: one at each side and one high in the middle
  const ACROSS = [[-4, -90], [-48, -60], [-52, -20]], DOWN = [[-40, -48], [0, -88], [40, -48]], UP = [[-40, -28], [0, -108], [40, -28]];
  const show = (x, y, a, i) => { const c = Math.cos(a), sn = Math.sin(a), k = c * c, V = sn < 0 ? UP : DOWN; return { x: x + ACROSS[i][0] * (c < 0 ? -1 : 1) * k + V[i][0] * (1 - k), y: y + ACROSS[i][1] * k + V[i][1] * (1 - k) }; };
  // one great spear of faceted ice, pointing along (dx, dy) on the screen, its middle at (x, y). grow 0..1 = how far it has formed, from the tail to the point
  const TAIL = -53, TIP = 28; // a long shaft behind the head (Nick)
  function spear(g, x, y, dx, dy, grow, seed, cut = 99) {
    const l = Math.hypot(dx, dy) || 1, c = dx / l, sn = dy / l, up = c < 0 ? -1 : 1, cells = new Map(), now = performance.now();
    const at = (u, v) => [even(x + c * u - sn * v * up), even(y + sn * u + c * v * up)], put = (u, v, col) => { const [X, Y] = at(u, v); cells.set(X + ',' + Y, [X, Y, col]); };
    const end = Math.min(cut, TAIL + (TIP - TAIL) * grow);
    // half steps, so that a slanted spear has no holes
    for (let u = TAIL; u <= end; u += 1) {
      for (let v = -1; v <= 2; v++) if (u < 4) put(u, v, v < 0 ? C.w : v < 1 ? C.a : v < 2 ? C.t : C.v); // the thick shaft, lit from above
      if (u < TAIL + 6) { const w = 3 - Math.abs(u - TAIL - 3); for (let v = 2; v <= w + 1; v++) { put(u, -v, C.a); put(u, v + 1, C.v); } } // the crystal at its end
      if (u >= 4) { const w = u < 12 ? (u - 4) * .85 + 3 : (TIP - u) * .62 + .5; for (let v = 0; v <= w; v++) { const facet = ((u + v) % 9 + 9) % 9 < 2; put(u, -v, v < 1 ? C.w : v > w - 1.5 ? C.a : facet ? C.w : C.a); put(u, v + 1, v < 1 ? C.a : facet ? C.a : v > w - 1.5 ? C.v : C.t); } } // the blade: a bright ridge and cut faces
      if (u >= -3 && u < 5) { const w = 11 - (u + 3); for (let v = 2; v <= w; v++) { put(u - (v - 2) * .6, -v, v > w - 2 ? C.w : C.a); put(u - (v - 2) * .6, v + 1, v > w - 2 ? C.t : C.v); } } // the two swept wings of a partisan
    }
    for (const [X, Y] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has(X + ex + ',' + (Y + ey))) dot(g, C.k, X + ex, Y + ey);
    for (const [X, Y, col] of cells.values()) dot(g, col, X, Y);
    if (grow < 1) return;
    // a glint runs from the tail to the point, and the point flashes like a star when it gets there
    const k = ((now / 520 + seed * .31) % 1 + 1) % 1;
    if (k < .7 && cut > TIP) { const u = TAIL + (TIP - TAIL) * (k / .7); for (let d = -3; d <= 3; d++) { const [X, Y] = at(u + d, -d * .5); if (cells.has(X + ',' + Y)) dot(g, '#ffffff', X, Y, 4, 2); } }
    else if (k >= .7 && cut > TIP) star(g, ...at(TIP - 3, -1), Math.round(10 * Math.sin((k - .7) / .3 * Math.PI)));
  }
  function star(g, x, y, r) { if (r < 2) return; for (let d = 2; d <= r; d += 2) for (const [a, b] of [[d, 0], [-d, 0], [0, d], [0, -d]]) dot(g, d > r * .6 ? C.a : '#ffffff', x + a, y + b); dot(g, '#ffffff', x - 2, y - 2, 6, 6); }
  // cold mist: soft square puffs, the only see-through thing
  function puff(g, x, y, size, alpha) { if (alpha <= .02) return; const was = g.globalAlpha, w = even(size); g.globalAlpha = was * alpha; g.fillStyle = C.a; g.fillRect(even(x - w / 2), even(y - w / 4), w, even(w / 2)); g.fillRect(even(x - w / 4), even(y - w / 2), even(w / 2), w); g.fillStyle = C.w; g.fillRect(even(x - w / 4), even(y - w / 4), even(w / 2), even(w / 2)); g.globalAlpha = was; }
  const SPEARS = [];
  const chips = (x, y, now, seed) => add({ kind: 'break', x: Math.round(x), y: Math.round(y), t0: now, seed });
  function loose(c, m, mine) {
    add({ kind: 'cold', x: Math.round(c.x), y: Math.round(c.y), t0: performance.now() });
    const cs = Math.cos(c.a), sn = Math.sin(c.a);
    for (let i = 0; i < 3; i++) {
      const q = post(c.x, c.y, c.a, i), off = (i - 1) * 7 * side(c.a), tx = c.x + cs * 130 - sn * off, ty = c.y + sn * 130 + cs * off, a = Math.atan2(ty - q.y, tx - q.x);
      const at = show(c.x, c.y, c.a, i);
      SPEARS.push({ ...q, h0: q.h, a, i, trail: [], ox: at.x - q.x, oy: at.y - (q.y - q.h), py: c.y, wait: i * Z.gap, gone: 0, stuck: 0, mine, m, hit: new Set() });
    }
  }
  const seen = (q) => { const k = Math.min(1, q.gone / 90), left = 1 - k * k * (3 - 2 * k); return [q.x + q.ox * left, q.y - q.h + q.oy * left]; };
  // every step: they fly, hit the first enemy in their way, stop at walls, and the ones that hit nothing stand in the ground for a moment
  function fly(W, dt) {
    const now = performance.now();
    for (let n = SPEARS.length - 1; n >= 0; n--) {
      const q = SPEARS[n];
      if (q.stuck) { if (now - q.stuck > 650) { chips(q.x, q.y - 6, now, q.i + 3); SPEARS.splice(n, 1); } continue; }
      if (q.wait > 0) { q.wait -= dt; if (q.wait <= 0 && near(q, W)) { W.noise(.12, .09, 2400); W.tone(900 + q.i * 140, .12, 'triangle', .04, -420); } continue; }
      const step = Z.speed * dt, x0 = q.x, y0 = q.y, x1 = x0 + Math.cos(q.a) * step, y1 = y0 + Math.sin(q.a) * step;
      if (!W.clear(x0, y0, x1, y1)) { chips(x0, y0 - q.h, now, q.i); if (near(q, W)) W.noise(.1, .08, 4200); SPEARS.splice(n, 1); continue; }
      let best = null, first = 2;
      for (const t of W.targets()) { if (q.hit.has(t)) continue; const k = Math.max(0, Math.min(1, ((t.x - x0) * (x1 - x0) + (t.y - y0) * (y1 - y0)) / (step * step))); if (k < first && Math.hypot(x0 + (x1 - x0) * k - t.x, y0 + (y1 - y0) * k - t.y) < t.r + 6) { first = k; best = t; } }
      q.trail.unshift(seen(q)); if (q.trail.length > 9) q.trail.pop();
      q.x = x1; q.y = y1; q.gone += step;
      const level = 22 + (1 - q.i) * 14 * Math.abs(Math.cos(q.a)); // seen from the side they fly one above the other, so that all three are seen
      q.h = q.gone < 60 ? q.h0 + (level - q.h0) * (q.gone / 60) : q.gone > Z.far - 50 ? Math.max(0, level * (Z.far - q.gone) / 50) : level;
      if (best) {
        chips(best.x - Math.cos(q.a) * 4 + (q.i - 1) * 6, best.y - 18, now, q.i);
        add({ kind: 'burst', x: Math.round(best.x + (q.i - 1) * 7), y: Math.round(best.y - 20 - (q.i % 2) * 8), t0: now });
        add({ kind: 'spikes', x: Math.round(best.x), y: Math.round(best.y), t0: now });
        if (near(q, W)) { hitSound(1, W); W.noise(.28, .13, 1500); W.tone(2600 - q.i * 300, .22, 'triangle', .03, -700); }
        if (q.mine) W.damage(best, { ...q.m, m: 1, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_partisan', spear: 1, stag: Z.stag, knock: 8 }, q.a);
        SPEARS.splice(n, 1); continue;
      }
      if (q.gone >= Z.far) { q.stuck = now; add({ kind: 'spikes', x: Math.round(q.x), y: Math.round(q.y), t0: now }); if (near(q, W)) W.noise(.08, .08, 1400); }
    }
  }
  function flying(g, q) {
    const [x, y] = seen(q);
    if (q.wait > 0) return spear(g, x, y, Math.cos(q.a), Math.sin(q.a), 1, q.i);
    if (q.stuck) return spear(g, q.x - Math.cos(q.a) * 14, q.y - 14, Math.cos(q.a) * .6, .8, 1, q.i, 12);
    const cs = Math.cos(q.a), sn = Math.sin(q.a), now = performance.now();
    q.trail.forEach(([tx, ty], n) => { const h = rnd(n * 7.7 + q.i + Math.floor(now / 60)); puff(g, tx - cs * 34 + (h - .5) * 8, ty - sn * 34 + (rnd(h * 91) - .5) * 8, 16 - n, .55 - n * .055); dot(g, n % 2 ? C.w : C.a, tx - cs * 46 + (h - .5) * 18, ty - sn * 46 + (rnd(h * 37) - .5) * 18 + n, n < 3 ? 4 : 2, 2); });
    for (const side of [-1, 1]) for (let d = 56; d < Math.min(84, q.gone + 34); d += 2) dot(g, d < 66 ? C.w : C.a, x - cs * d - sn * side * 8, y - sn * d + cs * side * 8); // two lines of cold air
    const [bx, by] = q.trail[0] || [x - cs, y - sn]; // it points the way it is seen to move
    spear(g, x, y, x - bx, y - by, 1, q.i);
  }
  // ice that bursts out of the ground around the feet, stands, and breaks
  function spikes(g, q, k, front) {
    for (let n = 0; n < 9; n++) {
      const a = n * .698 + rnd(q.x + n) * .5, back = Math.sin(a) < 0; if (back === front) continue;
      const d = 9 + rnd(q.y + n * 3) * 9, bx = q.x + Math.cos(a) * d, by = q.y + Math.sin(a) * d * .5, grown = Math.min(1, Math.max(0, (k - n * .008) / .09)), gone = Math.max(0, (k - .7) / .3);
      const tall = even((10 + rnd(q.x * 3 + n) * 16) * (back ? 1.15 : .75) * grown * (1 - gone)), lean = Math.cos(a) * .45; if (tall < 4) continue;
      crystal(g, bx, by, tall, lean);
    }
  }
  function crystal(g, x, y, tall, lean) {
    const cells = new Map();
    for (let h = 0; h < tall; h += 2) { const w = h > tall - 5 ? 0 : h > tall * .5 ? 1 : 2; for (let i = -w; i <= w; i++) { const X = even(x + lean * h) + i * 2, Y = even(y) - h; cells.set(X + ',' + Y, [X, Y, i < 0 ? C.w : i === 0 ? (h > tall - 7 ? C.w : C.a) : C.t]); } }
    for (const [X, Y] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, -2]]) if (!cells.has(X + ex + ',' + (Y + ey))) dot(g, C.k, X + ex, Y + ey);
    for (const [X, Y, col] of cells.values()) dot(g, col, X, Y);
  }
  // the flash of a spear that strikes: a star, a ring of cold and flakes thrown out
  function burst(g, q, k) {
    puff(g, q.x, q.y, 18 + k * 34, .7 * (1 - k));
    if (k < .35) star(g, even(q.x), even(q.y), Math.round(22 * (1 - k / .35)));
    const R = 8 + k * 30; for (let i = 0; i < 16; i++) { const a = i * .3927, d = R + (i % 2) * 4; if (k < .7 || i % 2) dot(g, i % 3 ? C.a : C.w, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .7, k < .4 ? 4 : 2, 2); }
    shards(g, q, k, 14, 40, q.x * 1.3 + q.y);
  }

  // a little cold round you: soft mist low down and a few flakes drifting, never over the face
  function cold(g, x, y, t, k) {
    for (let i = 0; i < 7; i++) { const u = (t * .9 + i / 7) % 1, a = i * .9 + t * 1.3; puff(g, x + Math.cos(a) * (14 + u * 14), y - 2 + Math.sin(a) * 5 - u * 8, 8 + u * 8, .24 * k * Math.sin(u * Math.PI)); }
    for (let i = 0; i < 12; i++) { const u = (t * .7 + rnd(i * 3.7)) % 1, side = i % 2 ? 1 : -1, fx = x + side * (13 + rnd(i * 9.1) * 22) + Math.sin(t * 4 + i) * 3, fy = y - 52 + u * 50; if (rnd(i * 1.9) < k && u < .92) dot(g, i % 3 ? C.a : C.w, fx, fy); }
  }
  // the pirate while the spears form: one after the other, out of frost
  function forming(ctx, p, s, o, fx) {
    const m = p.move, t = p.t, { R } = painted(s, o), X = Math.round(p.x), Y = Math.round(p.y);
    const list = [0, 1, 2].map((i) => ({ i, ...show(p.x, p.y, p.face, i), k: Math.max(0, Math.min(1, (t - i * .07) / .2)) })).filter((q) => t > q.i * .07);
    const one = (q) => { const c = Math.cos(p.face), sn = Math.sin(p.face), u = TAIL + (TIP - TAIL) * q.k; spear(ctx, q.x, q.y, c, sn, q.k, q.i); if (q.k < 1) { gather(ctx, q.x + c * u, q.y + sn * u, q.k, q.i * 9 + 3); gather(ctx, q.x + c * u * .4, q.y + sn * u * .4, q.k, q.i * 5 + 11); star(ctx, even(q.x + c * u), even(q.y + sn * u), 6); } };
    const grow = Math.min(1, t / m.wu);
    for (let i = 0; i < 44; i++) { const a = rnd(i * 2.3) * 6.283, d = (6 + rnd(i * 5.1) * 24) * grow; if (rnd(i * 8.9) < grow) dot(ctx, i % 5 === 0 ? C.w : i % 2 ? C.a : C.t, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * .5, i % 3 ? 2 : 4, 2); } // frost spreads under your feet
    for (const q of list) for (let i = 0; i < 4; i++) { const k = (t * 2.4 + i * .25 + q.i * .1) % 1, a = i * 1.7 + q.i; puff(ctx, q.x + Math.cos(a) * 20 * (1 - k), q.y + Math.sin(a) * 12 * (1 - k) - 4 * k, 8 + k * 8, .4 * Math.sin(k * Math.PI)); }
    list.forEach(one);
    cold(ctx, p.x, p.y, t, Math.min(1, t / .18));
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    return true;
  }

  // ---------- Ice Time ----------
  const WAVES = [];
  // great ice is painted once and kept: a faceted prism, w wide and h high, its tip leaning to one side
  const ART = new Map();
  function art(key, W, H, paint) { let c = ART.get(key); if (!c) { c = document.createElement('canvas'); c.width = W; c.height = H; paint(c.getContext('2d')); ART.set(key, c); } return c; }
  function prismArt(w, h, lean) {
    const W = w + even(Math.abs(lean) * h) + 8, H = h + 6;
    return art(`p${w},${h},${lean}`, W, H, (g) => {
      const cells = new Map(), rows = h / 2, half = w / 4, mid = W / 4 - (lean * rows) / 2;
      for (let j = 0; j < rows; j++) {
        const f = j / rows, side = half * (1 - .18 * Math.min(f, .7)), t = Math.max(0, (f - .7) / .3), c = mid + lean * j;
        const l = Math.round(c - side * (1 - t) - half * .2 * t), r = Math.round(c + side * (1 - t) - half * .2 * t);
        for (let i = l; i <= r; i++) {
          const u = (i - l) / Math.max(1, r - l), ridge = u > .3 && u < .42, grain = rnd(i * 3.7 + j * 1.3 + w);
          let col = u < .3 ? '#d6fbf4' : ridge ? C.w : u < .68 ? C.a : u < .9 ? '#62b4e6' : C.v;
          if (f < .16 + grain * .1 && u > .42) col = u < .68 ? '#62b4e6' : C.v; else if (t > 0 && u < .45) col = C.w; else if (u >= .42 && u < .68 && (j + i * 2) % 17 < 2) col = C.w; else if (grain > .975) col = C.w;
          cells.set(i + ',' + j, [i, j, col]);
        }
      }
      for (const [i, j] of cells.values()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1]]) if (!cells.has((i + a) + ',' + (j + b))) { g.fillStyle = C.k; g.fillRect((i + a) * 2, H - 2 - (j + b) * 2, 2, 2); }
      for (const [i, j, col] of cells.values()) { g.fillStyle = col; g.fillRect(i * 2, H - 2 - j * 2, 2, 2); }
    });
  }
  // a prism standing at (x, y) that has come grow (0..1) of the way out of the ground
  function prism(g, x, y, w, h, lean, grow) {
    if (grow <= .04) return;
    const c = prismArt(even(w), even(h), Math.round(lean * 20) / 20), tall = even(c.height * Math.min(1, grow)); if (tall < 2) return;
    g.drawImage(c, 0, 0, c.width, tall, even(x - c.width / 2), even(y - tall + 2), c.width, tall);
  }
  // the frozen ground: a sheet of ice with cracks
  function sheetArt() {
    return art('sheet', 180, 96, (g) => {
      for (let y = 0; y < 96; y += 2) for (let x = 0; x < 180; x += 2) { const d = Math.hypot((x - 90) / 90, (y - 48) / 48) + rnd(Math.floor(x / 10) * 7.1 + Math.floor(y / 6) * 3.3) * .22; if (d > 1) continue; g.fillStyle = d > .86 ? '#62b4e6' : rnd(x * 1.9 + y * 5.3) > .93 ? C.w : d > .55 ? '#aee4f4' : '#d6fbf4'; g.fillRect(x, y, 2, 2); }
      for (let n = 0; n < 9; n++) { let x = 90, y = 48; const a = n * .7 + rnd(n) * .4; for (let i = 0; i < 34; i++) { x += Math.cos(a) * 2.6 + (rnd(n * 9 + i) - .5) * 3; y += Math.sin(a) * 1.4 + (rnd(n * 5 + i) - .5) * 2; if (Math.hypot((x - 90) / 90, (y - 48) / 48) > .85) break; g.fillStyle = C.w; g.fillRect(even(x), even(y), 2, 2); g.fillStyle = '#62b4e6'; g.fillRect(even(x), even(y) + 2, 2, 2); } }
    });
  }
  function ground(g, x, y, size, alpha) { if (alpha <= .02 || size <= .05) return; const c = sheetArt(), was = g.globalAlpha, w = even(c.width * size), h = even(c.height * size); g.globalAlpha = was * alpha; g.drawImage(c, even(x - w / 2), even(y - h / 2), w, h); g.globalAlpha = was; }
  // great ice that stands in front of a pirate turns clear, so that nobody is lost behind it
  function placed(g, x, y, w, h, lean, grow, crew) {
    const hides = crew.some(([, q]) => y >= q.y - 2 && q.y > y - h - 8 && Math.abs(x + lean * h * .4 - q.x) < w / 2 + 12 + Math.abs(lean) * h * .4), was = g.globalAlpha;
    if (hides) g.globalAlpha = was * .28; prism(g, x, y, w, h, lean, grow); g.globalAlpha = was;
  }
  // the glacier behind and beside a frozen enemy: [across, down, wide, high, lean]
  const BACK = [[-40, -4, 30, 66, -.28], [-24, -9, 34, 100, -.14], [0, -13, 40, 128, .02], [23, -9, 34, 92, .16], [41, -3, 28, 60, .3]], FRONT = [[-44, 7, 22, 36, -.4], [-29, 11, 16, 22, -.25], [30, 11, 16, 24, .26], [45, 7, 22, 40, .42]];
  function glacier(g, e, list, age, crew) { const size = (e.def && e.def.scale) || 1; const fine = crew.some(([, q]) => q.fruit === 'hie' && (q.awake > 0 || (q.fk && q.fk[0]))); list.forEach(([dx, dy, w, h, lean], n) => (fine ? shardUp : placed)(g, e.x + dx * size, e.y + dy, w * size, h * size, lean, (age - 60 - n * 35) / 170, crew)); }
  // the wave: broken ice that bursts up one after another as the cold races to the enemy. Low all the way, but never two alike (Nick)
  const along = (q) => { const dx = q.tx - q.x, dy = q.ty - q.y, len = Math.hypot(dx, dy) || 1; return { dx, dy, len, ux: dx / len, uy: dy / len }; };
  function crest(add, ctx, q, age, crew) {
    const { dx, dy, len, ux, uy } = along(q), seed = (q.x * 3 + q.y * 7) % 997;
    for (let n = 0, d = 10; d < len - 16; n++) {
      const r = (i) => rnd(seed + n * 13.7 + i * 3.1), f = d / len, born = f * 210 + r(1) * 70, t = age - born, grow = Math.min(t / 80, (1750 + born + r(2) * 300 - age) / 240);
      const off = (n % 2 ? 1 : -1) * (r(3) * r(4) * 32 + 2) + (r(5) - .5) * 6, x = q.x + dx * f - uy * off, y = q.y + dy * f + ux * off * .6;
      d += 5 + r(6) * 12;
      if (grow <= 0) continue;
      const big = r(7) > .72, w = big ? 12 + r(8) * 6 : 6 + r(8) * 6, h = big ? 19 + r(9) * 9 : 7 + r(9) * 12, lean = Math.max(-.8, Math.min(.8, (r(10) - .5) * 1.1 - uy * Math.sign(off) * .3 + ux * .18)), pop = t < 130 ? 1.25 - Math.abs(t - 80) / 320 : 1;
      add(y, () => {
        if (big) placed(ctx, x + (r(11) - .5) * 16, y - 1, w * .6, h * .55, -lean, grow, crew); // a splinter at its side
        placed(ctx, x, y, w, h * pop, lean, grow, crew);
        if (t < 260) { const k = t / 260; for (let i = 0; i < 6; i++) { const a = r(20 + i) * 6.283, v = 8 + r(30 + i) * 14; dot(ctx, i % 2 ? C.w : C.a, x + Math.cos(a) * v * k, y - 6 + Math.sin(a) * v * .5 * k - 16 * k * (1 - k), i < 2 ? 4 : 2, i < 2 ? 4 : 2); } } // chips thrown up as it breaks out
        if (big && grow >= 1) star(ctx, even(x + lean * h), even(y - h + 2), Math.round(7 * Math.max(0, Math.sin(age / 90 + n * 2)))); // a glint on the tip
      }, q);
    }
    // cold mist rolling along behind the front
    for (let i = 0; i < 9; i++) { const f = (i + .5) / 9, t = age - f * 210; if (t < 0 || t > 1100) continue; const off = (rnd(seed + i * 5.3) - .5) * 34, x = q.x + dx * f - uy * off + Math.sin(age / 260 + i) * 4, y = q.y + dy * f + ux * off * .6; add(y + 6, () => puff(ctx, x, y - 3 - t / 120, 12 + t / 60, .5 * (1 - t / 1100)), q); }
  }
  // the ground under the wave: frost in patches, and cracks that run ahead to the enemy
  function scar(g, q, age) {
    const { dx, dy, len, ux, uy } = along(q), reach = Math.min(1, age / 210), fade = Math.min(1, (LIFE.path - age) / 500), seed = (q.x * 3 + q.y * 7) % 997, was = g.globalAlpha;
    if (fade <= 0) return;
    for (let i = 0; i < 26; i++) { const f = rnd(seed + i * 2.9); if (f > reach) continue; const off = (rnd(seed + i * 7.1) - .5) * 44, x = q.x + dx * f - uy * off, y = q.y + dy * f + ux * off * .6, w = even(6 + rnd(seed + i) * 12); g.globalAlpha = was * fade * .55; g.fillStyle = i % 3 ? '#d6fbf4' : '#aee4f4'; g.fillRect(even(x - w / 2), even(y - 2), w, 4); g.fillRect(even(x - w / 4), even(y - 4), even(w / 2), 8); }
    g.globalAlpha = was * fade;
    for (let c = 0; c < 4; c++) {
      let off = 0; const spread = (c - 1.5) * 15;
      for (let d = 0; d < len * reach; d += 2) { const f = d / len; off += (rnd(seed + c * 31 + Math.floor(d / 6)) - .5) * 3.4; const o = off + spread * Math.min(1, f * 1.6), x = q.x + dx * f - uy * o, y = q.y + dy * f + ux * o * .6; dot(g, '#62b4e6', x, y + 2); dot(g, c % 2 ? C.w : C.a, x, y); if (d % 26 === 12) for (let j = 1; j < 6; j++) dot(g, j < 3 ? C.w : C.a, x + (ux * j + (c < 2 ? uy : -uy) * j) * 2, y + (uy * j - (c < 2 ? ux : -ux) * j) * 1.4); }
    }
    g.globalAlpha = was;
  }
  // snow that falls where the great ice stands
  function snow(g, q, k) { const fade = Math.min(1, (1 - k) * 3); for (let i = 0; i < 80; i++) { if (rnd(i * 4.7) > fade) continue; const u = (k * (2 + rnd(i * 1.3)) + rnd(i * 2.1)) % 1, x = q.x + (rnd(i * 8.3) - .5) * 190 + Math.sin(u * 9 + i) * 5, y = q.y - 130 + u * 140 + (rnd(i * 6.1) - .5) * 30; dot(g, i % 3 ? C.w : C.a, x, y, i % 7 === 0 ? 4 : 2, i % 7 === 0 ? 4 : 2); } }
  // the pieces of the glacier when it breaks
  function rubble(g, q, k) { for (let i = 0; i < 18; i++) { const a = i * .349 + rnd(q.x + i * 3.1) * .3, v = 70 + rnd(i * 5.9) * 90, up = 60 + rnd(i * 2.3) * 90, t = k * .9, d = 16 + v * t, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d * .5 + 8, z = Math.max(0, rnd(i) * 90 + up * t - 280 * t * t); if (k > .7 && i % 2) continue; prism(g, x, y - z, 8 + (i % 3) * 4, 14 + (i % 4) * 6, (rnd(i * 7) - .5) * .9, 1); } }
// ---------- Ice Age ----------
  const AGES = [];
  // What is seen is far wider than what hurts: the whole screen freezes (looks only). The tallest ice stands where the reach ends
  const IMPACT = 150, BROKEN = 2800; // the hard stills when the hands land · when the great ice comes apart
  // ice that comes out of the ground: rings [when, how far, how many, wide, low, high, clear]
  const PEAKS = [];
  [[0, 44, 9, 16, 16, 30, 1], [70, 90, 15, 20, 28, 50, 1], [170, 148, 30, 26, 56, 96, 1], // the three that show the reach
    [300, 205, 26, 18, 18, 42, .62], [430, 275, 30, 20, 22, 50, .5], [560, 350, 30, 26, 30, 62, .45], // further out, only looks: clearer, so the reach is read
    [850, 68, 11, 12, 14, 34, 1], [1250, 122, 18, 12, 20, 44, 1], [1700, 172, 22, 14, 22, 52, .9]] // more that keeps bursting up while it holds
    .forEach(([when, d, many, w, lo, hi, clear], r) => { for (let i = 0; i < many; i++) { const k = r * 47 + i, a = i * 6.283 / many + r * .4 + (rnd(k) - .5) * .5, sn = Math.sin(a), far = d + (rnd(k + 3) - .5) * 22; PEAKS.push({ when: when + rnd(k + 5) * 90, d: far, dx: Math.cos(a) * far, dy: sn * far * .8, w: w + rnd(k + 7) * 8, h: (lo + rnd(k + 9) * (hi - lo)) * (sn > .3 ? .45 : sn < -.5 ? .84 : 1), lean: Math.cos(a) * .42 + (rnd(k + 11) - .5) * .3, clear, seed: k }); } });
  // great glaciers far off, at the sides and behind: [across, down, wide, high, lean]
  const GIANTS = [[-285, -40, 64, 150, -.22], [-245, 80, 46, 96, -.3], [290, -30, 66, 158, .24], [250, 92, 44, 90, .3], [-175, -105, 52, 118, -.12], [180, -110, 56, 126, .14], [-60, -150, 40, 80, -.05], [75, -155, 44, 88, .08]];
  const spread = (age) => Math.min(1, age / (AGE.grow * 1000)); // how far the cold has run, of the whole reach
  const overshoot = (t) => (t < 70 ? t / 70 * 1.3 : t < 170 ? 1.3 - (t - 70) / 100 * .36 : t < 240 ? .94 + (t - 170) / 70 * .06 : 1);
  // a prism that shoots up past its height and settles, and then goes on growing in jerks
  function erupt(g, x, y, c, t, seen) {
    if (t <= 0) return;
    const w = even(c.w), h = even(c.h), img = prismArt(w, h, Math.round(c.lean * 20) / 20), swell = overshoot(t) * (1 + Math.min(.22, Math.floor(Math.max(0, t - 500 - rnd(c.seed) * 400) / 320) * .055)), tall = even(img.height * swell);
    const hides = seen.some(([, q]) => y >= q.y - 2 && q.y > y - tall - 8 && Math.abs(x + c.lean * tall * .4 - q.x) < w / 2 + 12 + Math.abs(c.lean) * tall * .4), was = g.globalAlpha;
    g.globalAlpha = was * (hides ? .26 : c.clear); g.drawImage(img, even(x - img.width / 2), even(y - tall + 2), img.width, tall);
    if (!hides && t > 900 + rnd(c.seed * 3) * 1400 && h > 30) { let cx = even(x + c.lean * h * .3), cy = even(y - h * .7); for (let i = 0; i < 9; i++) { dot(g, C.k, cx, cy); dot(g, C.w, cx + 2, cy); cx += rnd(c.seed + i) > .5 ? 2 : -2; cy += 2; } } // it cracks
    g.globalAlpha = was;
    if (t < 220) { const k = t / 220; for (let i = 0; i < 5; i++) { const a = rnd(c.seed + i * 3) * 6.283, v = 10 + rnd(c.seed + i) * 22; dot(g, i % 2 ? C.w : C.a, x + Math.cos(a) * v * k, y - 8 + Math.sin(a) * v * .5 * k - 24 * k * (1 - k), i < 2 ? 4 : 2, i < 2 ? 4 : 2); } }
    else if (!hides && h > 40) star(g, even(x + c.lean * h), even(y - tall + 4), Math.round(8 * Math.max(0, Math.sin(t / 110 + c.seed * 2.3) - .5) * 2));
  }
  function fieldArt() {
    const W = AGE.reach * 2 + 24, H = even(W * .8);
    return art('field', W, H, (g) => {
      for (let y = 0; y < H; y += 2) for (let x = 0; x < W; x += 2) { const d = Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2)) + (rnd(Math.floor(x / 14) * 7.1 + Math.floor(y / 8) * 3.3) - .5) * .12; if (d > 1) continue; g.fillStyle = d > .91 ? (d > .95 ? '#62b4e6' : C.w) : rnd(x * 1.9 + y * 5.3) > .95 ? C.w : d > .6 ? '#aee4f4' : rnd(Math.floor((x + y * 2) / 26) * 2.2) > .6 ? '#c4eef8' : '#d6fbf4'; g.fillRect(x, y, 2, 2); }
      for (let n = 0; n < 22; n++) { let x = W / 2, y = H / 2; const a = n * .2856 + rnd(n) * .25; for (let i = 0; i < 80; i++) { x += Math.cos(a) * 2.4 + (rnd(n * 9 + i) - .5) * 4; y += Math.sin(a) * 1.9 + (rnd(n * 5 + i) - .5) * 3; if (Math.hypot((x - W / 2) / (W / 2), (y - H / 2) / (H / 2)) > .92) break; g.fillStyle = C.w; g.fillRect(even(x), even(y), 2, 2); g.fillStyle = '#62b4e6'; g.fillRect(even(x), even(y) + 2, 2, 2); } }
    });
  }
  const FAR = 440; // how far the freezing is seen
  function wideArt() {
    return art('wide', FAR * 2, FAR * 1.6, (g) => {
      for (let y = 0; y < FAR * 1.6; y += 4) for (let x = 0; x < FAR * 2; x += 4) { const h = rnd(Math.floor((x + y) / 44) * 5.3 + Math.floor((x - y * 2) / 60) * 1.7); g.fillStyle = rnd(x * 1.3 + y * 7.9) > .965 ? C.w : h > .66 ? '#c4eef8' : h > .33 ? '#aee4f4' : '#98d8f0'; g.fillRect(x, y, 4, 4); }
      for (let n = 0; n < 40; n++) { let x = FAR, y = FAR * .8; const a = n * .157 + rnd(n * 3) * .12; for (let i = 0; i < 170; i++) { x += Math.cos(a) * 3 + (rnd(n * 9 + i) - .5) * 6; y += Math.sin(a) * 2.4 + (rnd(n * 5 + i) - .5) * 4; g.fillStyle = C.w; g.fillRect(even(x), even(y), 2, 2); g.fillStyle = '#62b4e6'; g.fillRect(even(x), even(y) + 2, 2, 2); } }
    });
  }
  const fading = (age, over = 700) => Math.min(1, Math.max(0, (LIFE.age - age) / over));
  function sheet(g, q, img, R, alpha) {
    if (R < 4 || alpha <= 0) return; const was = g.globalAlpha;
    g.save(); g.beginPath(); for (let i = 0; i <= 64; i++) { const a = i * .0982, r = R * (1 + (rnd((i % 64) * 3.7) - .5) * .2); g.lineTo(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * .8); } g.clip(); g.globalAlpha = was * alpha; g.drawImage(img, even(q.x - img.width / 2), even(q.y - img.height / 2)); g.restore();
  }
  // a ring of white that tears outward
  function shock(g, q, t, far) { if (t <= 0 || t >= 420) return; const k = t / 420, R = 12 + (1 - (1 - k) * (1 - k)) * far, was = g.globalAlpha, n = Math.round(R * 1.3); g.globalAlpha = was * (1 - k); for (let i = 0; i < n; i++) { const a = i / n * 6.283, j = rnd(i * 1.7) * 6, x = q.x + Math.cos(a) * (R + j), y = q.y + Math.sin(a) * (R + j) * .8; dot(g, C.w, x, y, 6, 6); dot(g, C.a, q.x + Math.cos(a) * (R - 8), q.y + Math.sin(a) * (R - 8) * .8, 4, 4); if (i % 3 === 0) dot(g, '#62b4e6', q.x + Math.cos(a) * (R - 18 - j), q.y + Math.sin(a) * (R - 18 - j) * .8, 4, 4); } g.globalAlpha = was; }
  // under everybody's feet: the frozen world and the frozen reach
  function field(g, q, age) {
    const t = age - IMPACT; if (t <= 0) return;
    sheet(g, q, wideArt(), FAR * Math.min(1, t / 750), .6 * fading(age));
    sheet(g, q, fieldArt(), (AGE.reach + 12) * spread(t), .9 * fading(age));
    shock(g, q, t, 250); shock(g, q, t - 240, 330); shock(g, q, t - 560, 420); shock(g, q, age - BROKEN, 300);
  }
  function peaks(add, ctx, q, age, seen) {
    if (age >= BROKEN) return; const t = age - IMPACT;
    for (const c of PEAKS) { if (t <= c.when) continue; const x = q.x + c.dx, y = q.y + c.dy; add(y, () => erupt(ctx, x, y, c, t - c.when, seen), q); }
    GIANTS.forEach(([dx, dy, w, h, lean], i) => { const c = { w, h, lean, clear: .82, seed: 900 + i }, born = 380 + i * 70; if (t > born) add(q.y + dy, () => erupt(ctx, q.x + dx, q.y + dy, c, t - born, seen), q); });
  }
  // everything falls to pieces at once, and the pieces fly
  function crumble(g, q, t) {
    const k = t / (LIFE.age - BROKEN);
    PEAKS.forEach((c, i) => { if (i % 2) return; const x = q.x + c.dx, y = q.y + c.dy - c.h * .45; shards(g, { x, y }, Math.min(1, k * 1.3), 6, 26 + c.h * .3, c.seed); });
    GIANTS.forEach(([dx, dy, w, h], i) => shards(g, { x: q.x + dx, y: q.y + dy - h * .5 }, k, 16, 70, 900 + i));
    for (let i = 0; i < 46; i++) { const a = i * 2.4, v = 90 + rnd(i * 5.9) * 200, up = 90 + rnd(i * 2.3) * 150, s = t / 1000, d = 30 + rnd(i * 4.1) * 120 + v * s, z = Math.max(0, 20 + rnd(i) * 70 + up * s - 300 * s * s); if (k > .65 && i % 2) continue; prism(g, q.x + Math.cos(a) * d, q.y + Math.sin(a) * d * .7 - z, 8 + (i % 4) * 4, 12 + (i % 5) * 6, (rnd(i * 7) - .5) * .9, 1); }
  }
  // a blizzard: it whips across the whole screen, and turns round the middle of the cold
  function storm(g, q, age, cam) {
    const t = age / 1000, fade = fading(age, 900) * Math.min(1, Math.max(0, age - IMPACT) / 300); if (fade <= 0) return;
    const [cx, cy] = cam, was = g.globalAlpha;
    if (q.near) for (let i = 0; i < 230; i++) { if (rnd(i * 4.7) > fade) continue; const v = 380 + rnd(i * 1.9) * 420, x = cx + ((rnd(i * 8.3) * 760 + t * v) % 760) - 60, y = cy + ((rnd(i * 6.1) * 420 + t * v * .32 + Math.sin(t * 5 + i) * 8) % 420) - 30, len = 4 + (i % 4) * 4; if (Math.abs(x - q.x) < 18 && y - q.y < 4 && y - q.y > -56) continue; for (let d = 0; d < len; d += 2) dot(g, d < 4 ? C.w : C.a, x - d, y - d * .32, i % 11 === 0 ? 4 : 2, i % 11 === 0 ? 4 : 2); }
    for (let i = 0; i < 130; i++) { if (rnd(i * 4.7) > fade) continue; const a = i * 2.4 + t * (2.6 + (i % 3) * .8), r = (26 + rnd(i * 3.3) * (AGE.reach + 50)) * spread(age), x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r * .8 - ((t * 60 + rnd(i) * 90) % 90); if (Math.abs(x - q.x) < 16 && y - q.y < -8 && y - q.y > -54) continue; dot(g, i % 3 ? C.w : C.a, x, y, i % 9 === 0 ? 4 : 2, i % 9 === 0 ? 4 : 2); }
    if (age < AGE.grow * 1000 + IMPACT + 200) for (let i = 0; i < 30; i++) { const a = i * .21, R = (AGE.reach + 6) * spread(age - IMPACT); puff(g, q.x + Math.cos(a) * R, q.y + Math.sin(a) * R * .8 - 6, 22, .5); }
    g.globalAlpha = was;
  }
  // frost that creeps in from the edges of the screen
  function rimArt() {
    return art('rim', 640, 360, (g) => {
      const spike = (x, y, ix, iy, len, wide, seed) => { for (let d = 0; d < len; d += 2) { const half = even(wide * (1 - d / len) / 2); for (let o = -half; o <= half; o += 2) { g.fillStyle = Math.abs(o) >= half - 1 ? '#62b4e6' : o < 0 ? C.w : C.a; g.fillRect(even(x + ix * d + (iy ? o : 0)), even(y + iy * d + (ix ? o : 0)), 2, 2); } } };
      for (let x = 0, i = 0; x <= 640; x += 9 + rnd(++i * 3.1) * 24) { const c = Math.abs(x - 320) / 320; for (const [y, way, k] of [[0, 1, 1], [358, -1, 2]]) spike(x + rnd(i * k) * 12, y, 0, way, 6 + rnd(i * 7 * k) * rnd(i * k + 2) * 46 + c * c * 26, 10 + rnd(i * k + 5) * 22, x); }
      for (let y = 0, i = 90; y <= 360; y += 9 + rnd(++i * 3.1) * 24) { const c = Math.abs(y - 180) / 180; for (const [x, way, k] of [[0, 1, 1], [638, -1, 2]]) spike(x, y + rnd(i * k) * 12, way, 0, 8 + rnd(i * 7 * k) * rnd(i * k + 2) * 60 + c * c * 30, 10 + rnd(i * k + 5) * 22, y); }
    });
  }
  function rim(g, q, age, cam) {
    if (!q.near || age < IMPACT) return; const k = Math.min(1, (age - IMPACT) / 900), grow = 1 + (1 - k) * .3, was = g.globalAlpha, [cx, cy] = cam, w = even(640 * grow), h = even(360 * grow);
    g.globalAlpha = was * .8 * fading(age, 900); g.drawImage(rimArt(), even(cx + 320 - w / 2), even(cy + 180 - h / 2), w, h); g.globalAlpha = was;
  }
  // the impact frames: the whole picture turns to hard black, white and ice blue, with lines that rush to the middle. Two beats of two, never a flicker
  function stills(g, q, age, cam) {
    if (!q.near) return;
    const hit = age < IMPACT ? age : age >= BROKEN && age < BROKEN + IMPACT ? age - BROKEN : -1; if (hit < 0) return;
    const first = hit < IMPACT / 2, [cx, cy] = cam, c = g.canvas, zoom = first ? 1.1 : 1.04, x = q.x, y = q.y - 16;
    g.save(); const m = g.getTransform(), px = m.a * x + m.e, py = m.d * y + m.f;
    g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.filter = first ? 'grayscale(1) contrast(4) invert(1)' : 'grayscale(1) contrast(3)'; g.drawImage(c, px - px * zoom, py - py * zoom, c.width * zoom, c.height * zoom); g.filter = 'none';
    g.globalCompositeOperation = 'multiply'; g.fillStyle = first ? '#dff8ff' : '#7fc8f0'; g.fillRect(0, 0, c.width, c.height); g.restore();
    for (let i = 0; i < 56; i++) { const a = i * .1122 + rnd(i + (first ? 0 : 60)) * .1, from = 70 + rnd(i * 3.3) * 110, col = i % 3 === 0 ? '#14305c' : i % 3 === 1 ? '#ffffff' : C.a; for (let d = from; d < 420; d += 3) { const wide = even(Math.min(8, 2 + (d - from) / 34)); dot(g, col, x + Math.cos(a) * d, y + Math.sin(a) * d, wide, wide); } }
    star(g, even(x), even(q.y + 8), first ? 26 : 38); // at the hands, under the pirate
    if (age >= BROKEN) for (let n = 0; n < 9; n++) { let ax = x, ay = y; const a = n * .698 + .3; for (let i = 0; i < 60; i++) { ax += Math.cos(a) * 7 + (rnd(n * 9 + i) - .5) * 10; ay += Math.sin(a) * 5 + (rnd(n * 5 + i) - .5) * 8; dot(g, '#14305c', ax, ay + 4, 4, 4); dot(g, '#ffffff', ax, ay, 4, 4); } }
  }
  function age(c, m, mine, W) {
    const q = { x: Math.round(c.x), y: Math.round(c.y), m, mine, t: 0, done: new Set() };
    AGES.push(q); add({ kind: 'age', x: q.x, y: q.y, near: near(q, W), t0: performance.now() });
    add({ kind: 'cold', x: q.x, y: q.y, t0: performance.now() });
    if (near(q, W)) { W.shake(10); W.noise(1.1, .22, 240); W.noise(.7, .16, 1500); W.tone(52, .8, 'sine', .16, -14); [880, 1175, 1568, 2093].forEach((f, i) => W.tone(f, .3, 'triangle', .035, 80, i * .09)); }
  }
  // the cold runs out and takes each enemy as it gets there, once
  function ages(W, dt) {
    for (let n = AGES.length - 1; n >= 0; n--) {
      const q = AGES[n]; q.t += dt; const R = AGE.reach * spread(q.t * 1000);
      if (q.mine) for (const t of W.targets()) { const d = Math.hypot(t.x - q.x, t.y - q.y); if (q.done.has(t) || d - t.r > R || !W.clear(q.x, q.y, t.x, t.y)) continue; q.done.add(t); W.damage(t, { ...q.m, m: 1, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_iceage', age: 1, stag: q.m.stag, knock: .1 }, Math.atan2(t.y - q.y, t.x - q.x)); }
      if (q.t >= AGE.grow) AGES.splice(n, 1);
    }
    for (const q of FX) {
    if (q.kind === 'age') { const t = performance.now() - q.t0; for (const [at, n] of [[320, 6], [620, 5], [1000, 4], [1420, 4], [1870, 4]]) if (t >= at && !(q.hit >= at)) { q.hit = at; if (q.near) { W.shake(n); W.noise(.25, .1, 2200 + n * 100); W.tone(70 + n * 6, .2, 'sine', .08, -20); } } } if (q.kind === 'age' && !q.broke && performance.now() - q.t0 >= BROKEN) { q.broke = 1; if (near(q, W)) { W.shake(10); W.noise(.6, .2, 3000); W.noise(.5, .14, 400); W.tone(1900, .22, 'square', .03, -1300); } }
    }
  }
  // the one it is for: your locked enemy, or the nearest in front of you
  function victim(c, W) {
    const lock = W.player.lock; let best = null, far = 1e9;
    for (const t of W.targets()) { const d = Math.hypot(t.x - c.x, t.y - c.y), off = Math.abs(Math.atan2(Math.sin(Math.atan2(t.y - c.y, t.x - c.x) - c.a), Math.cos(Math.atan2(t.y - c.y, t.x - c.x) - c.a))); if (d - t.r > X.reach || (off > 1.05 && d > t.r + 14) || !W.clear(c.x, c.y, t.x, t.y)) continue; const rank = t === lock ? -1 : d + off * 30; if (rank < far) { far = rank; best = t; } }
    return best;
  }
  function freeze(c, m, mine, W) {
    const t = victim(c, W), q = { x: c.x + Math.cos(c.a) * 12, y: c.y + Math.sin(c.a) * 12, tx: t ? t.x : c.x + Math.cos(c.a) * X.reach, ty: t ? t.y : c.y + Math.sin(c.a) * X.reach, t, m, mine, age: 0 };
    WAVES.push(q); add({ kind: 'path', x: Math.round(q.x), y: Math.round(q.y), tx: Math.round(q.tx), ty: Math.round(q.ty), t0: performance.now() });
    add({ kind: 'cold', x: Math.round(c.x), y: Math.round(c.y), t0: performance.now() }); add({ kind: 'ring', x: Math.round(c.x), y: Math.round(c.y), t0: performance.now() });
    if (near(q, W)) { W.noise(.45, .16, 1800); W.noise(.5, .14, 500); W.tone(520, .3, 'triangle', .05, 700); W.shake(3); }
  }
  function waves(W, dt) {
    for (let n = WAVES.length - 1; n >= 0; n--) {
      const q = WAVES[n]; q.age += dt; if (q.age < X.run) continue; WAVES.splice(n, 1); const t = q.t; if (!t || !t.alive) continue;
      { const at = { x: Math.round(t.x), y: Math.round(t.y), t0: performance.now() }; add({ kind: 'sheet', ...at }); add({ kind: 'snow', ...at }); add({ kind: 'burst', ...at, y: at.y - 22 }); add({ kind: 'burst', ...at, y: at.y - 70 }); if (near(q, W)) { add({ kind: 'flash', ...at }); W.shake(7); W.noise(.9, .2, 260); W.tone(62, .5, 'sine', .14, -16); } }
      if (near(q, W)) { hitSound(2, W); W.noise(.5, .16, 900); [1318, 1760, 2349].forEach((f, i) => W.tone(f, .2, 'triangle', .04, 40, i * .07)); }
      if (q.mine) W.damage(t, { ...q.m, m: 1, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_icetime', freeze: 1, stag: q.m.stag, knock: .1 }, Math.atan2(t.y - q.y, t.x - q.x));
    }
    // whoever was in the ice and no longer is: it breaks (by itself, or because they fell)
    for (const e of W.enemies()) if (e.hieIce && !(e.marks && (e.marks.hie_freeze || e.marks.hie_age || e.marks.hie_world))) {
      const q = { x: Math.round(e.x), y: Math.round(e.y), t0: performance.now() };
      if (performance.now() - e.hieIce.seen < 300) { add({ kind: 'shatter', ...q }); add({ kind: 'burst', x: q.x, y: q.y - 34, t0: q.t0 }); add({ kind: 'smash', x: q.x, y: q.y - 30, t0: q.t0 }); add({ kind: 'rubble', x: q.x, y: q.y, t0: q.t0 }); if (near(q, W)) W.shake(5); if (near(q, W)) { W.noise(.4, .2, 3200); W.tone(1900, .18, 'square', .03, -1200); } }
      e.hieIce = null;
    }
  }
  // how long this enemy has been in this ice. It is kept on the enemy: on a friend's machine the mark is new with every message
  const since = (e, key, now) => { let s = e[key]; if (!s || now - s.seen > 300) s = e[key] = { born: now }; s.seen = now; return now - s.born; };
  // the ice on a frozen enemy: frost, ice up the legs, up to the chest, closed. Then it cracks
  function block(g, e, now, mark) {
    const age = since(e, 'hieIce', now), size = (e.def && e.def.scale) || 1, half = even(((e.r || 7) + 18) * size), high = even(88 * size);
    const up = age < 90 ? .12 : age < 210 ? .38 : age < 340 ? .66 : 1, ending = mark.t < .45, shake = ending && Math.floor(now / 45) % 2 ? 2 : 0;
    const x = even(e.x) + shake, y = even(e.y) + 4, cells = new Map(), full = g.globalAlpha, was = full * (e.hieIce.veil ? .4 : 1); // clear when a pirate stands against it
    for (let dx = -half; dx <= half; dx += 2) {
      const u = dx / half, jag = rnd(Math.floor(dx / 6) * 3.3 + 2), top = even(high * (1 - Math.abs(u) * .34 + jag * .16) * up);
      for (let dy = Math.abs(u) > .8 ? 2 : 0; dy < top; dy += 2) cells.set(dx + ',' + dy, [dx, dy, top]);
    }
    for (const [dx, dy, top] of cells.values()) {
      const u = dx / half, face = u < -.45 ? C.a : u < .35 ? '#7fc8f0' : C.v, edge = dy >= top - 4;
      g.globalAlpha = was * (edge ? .85 : u < -.45 ? .46 : u < .35 ? .28 : .5); dot(g, edge ? C.w : face, x + dx, y - dy);
      if (Math.abs(dx + dy * .25 - half * .3) < 2 || Math.abs(dx - dy * .18 + half * .5) < 2) { g.globalAlpha = was * .55; dot(g, C.w, x + dx, y - dy); } // the cut faces
    }
    g.globalAlpha = was;
    for (const [dx, dy] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has((dx + ex) + ',' + (dy + ey)) && dy + ey >= 0) dot(g, C.k, x + dx + ex, y - dy - ey);
    // a light runs across it, and stars flash on its edges
    if (up === 1) { const k = (now / 700 % 1) * 1.8 - .4; for (const [dx, dy] of cells.values()) if (Math.abs((dx / half + dy / high) - (k * 2 - .8)) < .09) dot(g, '#ffffff', x + dx, y - dy); const s1 = now / 330 % 1, n1 = Math.floor(now / 330); star(g, x + even((rnd(n1) - .5) * half * 1.6), y - even(8 + rnd(n1 * 3) * high * .8), Math.round(8 * Math.sin(s1 * Math.PI))); }
    if (ending) { const many = mark.t < .22 ? 5 : 3; for (let n = 0; n < many; n++) { let cx = even((rnd(n * 4.1) - .5) * half), cy = even(10 + rnd(n * 7.7) * high * .6); for (let i = 0; i < 9; i++) { dot(g, C.k, x + cx, y - cy); dot(g, C.w, x + cx + 2, y - cy); cx += rnd(n * 13 + i) > .5 ? 2 : -2; cy += n % 2 ? 2 : -2; } } }
    for (let i = 0; i < 8; i++) { const u = (now / 900 + rnd(i * 2.9)) % 1; dot(g, i % 2 ? C.w : C.a, x + (rnd(i * 6.1) - .5) * half * 3, y - u * high); }
    puff(g, x - half, y - 2, 16, .35); puff(g, x + half, y, 14, .3); g.globalAlpha = full;
  }
  // the ring of ice round you while you call the cold: high behind, low in front, so that you are always seen
  function stockade(g, x, y, front, k, sink = 1) { for (let n = 0; n < 12; n++) { const a = n * .5236 + .26, back = Math.sin(a) < 0; if (back === front) continue; const h = (back ? 40 + rnd(n * 4.4) * 30 : 14 + rnd(n * 4.4) * 8) * (Math.abs(Math.cos(a)) < .4 && back ? .7 : 1); prism(g, x + Math.cos(a) * 44, y + Math.sin(a) * 22, back ? 18 : 12, h, Math.cos(a) * .4, Math.min((k - (n % 4) * .1) / .55, sink)); } }
  function blizzard(g, x, y, t, k, front) { for (let i = 0; i < 70; i++) { const a = i * 2.4 + t * (5 + (i % 3)), r = 24 + rnd(i * 3.3) * 46, back = Math.sin(a) < 0; if (back === front || rnd(i * 7.7) > k) continue; const fx = x + Math.cos(a) * r, fy = y + Math.sin(a) * r * .45 - ((t * 60 + rnd(i) * 70) % 70); if (Math.abs(fx - x) < 15 && fy - y < -18 && fy - y > -52) continue; dot(g, i % 3 ? C.a : C.w, fx, fy, i % 5 === 0 ? 6 : 4, 2); dot(g, C.t, fx - Math.cos(a + 1.57) * 5, fy - Math.sin(a + 1.57) * 2); } }
  // the pirate while the cold gathers in the hand
  function calling(ctx, p, s, o, fx) {
    if (p.move.clip === 'cast:hie_iceage') { wideArt(); fieldArt(); rimArt(); } // painted before it is needed
    const m = p.move, t = p.t, { R, hand } = painted(s, o), X0 = Math.round(p.x), Y0 = Math.round(p.y), big = R.big || 1, k = Math.min(1, t / m.wu);
    const hx = X0 + ((R.flip ? 23 - hand.r[0] : hand.r[0] - 24) * big), hy = Y0 + (hand.r[1] - 61) * big;
    for (let i = 0; i < 60; i++) { const a = rnd(i * 2.3) * 6.283, d = (8 + rnd(i * 5.1) * 30) * k; if (rnd(i * 8.9) < k) dot(ctx, i % 5 === 0 ? C.w : i % 2 ? C.a : C.t, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d * .5, i % 3 ? 2 : 4, 2); }
    ground(ctx, p.x, p.y, .3 + k * .65, .8 * k);
    const ring = (front) => stockade(ctx, p.x, p.y, front, k);
    ring(false); blizzard(ctx, p.x, p.y, t, k, false);
    cold(ctx, p.x, p.y, t, Math.min(1, t / .18));
    if (!window.PX.stand(ctx, R, X0, Y0, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X0 - 24, y: Y0 - 61 });
    ring(true); blizzard(ctx, p.x, p.y, t, k, true);
    for (let i = 0; i < 18; i++) { const u = (t * 2.6 + i / 18) % 1, a = i * 2.1 + t * 7, d = (1 - u) * 22 + 3; if (hy + Math.sin(a) * d * .7 < p.y - 26) continue; dot(ctx, i % 3 === 0 ? C.w : C.a, hx + Math.cos(a) * d, hy + Math.sin(a) * d * .7, u > .5 ? 4 : 2, 2); } // cold drawn into the hand
    puff(ctx, hx, hy, 6 + k * 8, .35 * k); star(ctx, even(hx), even(hy), Math.round(k * (6 + Math.sin(t * 30) * 2)));
    return true;
  }

  // ---------- the slow that the spears leave: ice climbing the legs, in steps ----------
  function chill(g, e, now, mark) {
    const age = since(e, 'hieCold', now), step = age < 90 ? 1 : age < 200 ? 2 : 3, thaw = mark.t < .5, r = Math.round((e.r || 7) / 2) * 2, x = Math.round(e.x), y = Math.round(e.y);
    for (let i = 0; i < 7; i++) { const h = rnd(i * 5.7 + Math.floor(now / 220)); if (h < .5) dot(g, i % 2 ? C.w : C.a, x + (rnd(i * 3.1) - .5) * r * 3, y - 4 - rnd(i * 9.3) * 22); }
    if (thaw && Math.floor(now / 80) % 2) return;
    const tall = [0, 4, 8, 12][step], cells = new Map();
    for (let dx = -r; dx <= r; dx += 2) { const top = Math.max(2, Math.round(tall * (.45 + rnd(dx * 1.7 + 4) * .55) / 2) * 2); if (Math.abs(dx) >= r - 1 || rnd(dx * 2.3) > .35) for (let dy = 0; dy < top; dy += 2) cells.set((x + dx) + ',' + (y - dy), [x + dx, y - dy, dy >= top - 2 ? C.w : dy > 2 ? C.a : C.t]); }
    for (const [X, Y] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has((X + ex) + ',' + (Y + ey))) dot(g, C.k, X + ex, Y + ey);
    for (const [X, Y, col] of cells.values()) dot(g, col, X, Y);
  }

// ---------- the passives ----------
  const FLOES = [], STEP = new Map(); // ice on the sea where somebody with this fruit has walked · where each of them last left some
  // a floe: a ragged slab of ice with a thick edge in the water, cracks across it and broken bits round it
  function floeArt(seed) {
    return art('floe' + seed, 76, 46, (g) => {
      const cells = new Set(); for (let y = 2; y < 40; y += 2) for (let x = 2; x < 74; x += 2) { const a = Math.atan2((y - 20) / 14, (x - 38) / 28), jag = rnd(seed * 31 + Math.floor((a + 3.15) * 2.6)); if (Math.hypot((x - 38) / 28, (y - 20) / 14) < .82 + jag * .36) cells.add(x + ',' + y); }
      const put = (c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, has = (x, y) => cells.has(x + ',' + y);
      for (const key of cells) { const [x, y] = key.split(',').map(Number); if (!has(x, y + 2)) { put('#3b8fd0', x, y + 2); put(C.k, x, y + 4); } } // the side that shows above the water
      for (const key of cells) { const [x, y] = key.split(',').map(Number), edge = !has(x + 2, y) || !has(x - 2, y) || !has(x, y - 2); put(edge ? C.k : !has(x, y - 4) || !has(x - 4, y) ? C.w : !has(x, y + 4) ? C.a : rnd(seed + x * 1.3 + y * 5.1) > .9 ? C.w : rnd(seed + Math.floor((x + y) / 14)) > .5 ? '#d6fbf4' : '#aee4f4', x, y); }
      for (let n = 0; n < 3; n++) { let x = 20 + rnd(seed + n) * 36, y = 10 + rnd(seed * 3 + n) * 18; for (let i = 0; i < 12; i++) { x += rnd(seed * 7 + n * 13 + i) * 5 - 1; y += rnd(seed * 5 + n * 11 + i) * 4 - 2; if (!has(even(x), even(y) + 2)) break; put('#62b4e6', even(x), even(y)); put(C.w, even(x), even(y) - 2); } }
      for (let n = 0; n < 7; n++) { const x = even(4 + rnd(seed * 11 + n) * 66), y = even(4 + rnd(seed * 17 + n) * 36); if (!has(x, y)) { put(C.k, x, y + 2, 4, 2); put(C.w, x, y, 4, 2); } }
    });
  }
  function passives(W, dt) {
    const now = performance.now();
    for (let i = FLOES.length - 1; i >= 0; i--) if (now - FLOES[i].seen > 1600) FLOES.splice(i, 1);
    const mine = W.crew().filter(([, q]) => q.fruit === 'hie' && q.state !== 'dead');
    for (const [id, q] of mine) {
      if (water(q.x, q.y, W)) { const last = STEP.get(id); if (!last || !FLOES.includes(last) || Math.hypot(q.x - last.x, q.y - last.y) > 17) { const r = (i) => rnd(q.x * 1.7 + q.y * 2.3 + i), f = { x: Math.round(q.x + (r(1) - .5) * 10), y: Math.round(q.y + (r(2) - .5) * 6), seed: 1 + Math.floor(r(3) * 6), size: .8 + r(4) * .4, born: now, seen: now }; FLOES.push(f); STEP.set(id, f); } else last.seen = now; }
      if (W.keeps()) for (const e of W.enemies()) if (e.alive && Math.hypot(e.x - q.x, e.y - q.y) < NEAR.reach + (e.r || 7)) K.mark(e, { k: 'hie_frost', time: .5 }, id);
    }
  }
  function floes(g, now) {
    const was = g.globalAlpha;
    for (const f of FLOES) {
      const c = floeArt(f.seed), age = now - f.born, pop = age < 160 ? .5 + age / 160 * .65 : age < 260 ? 1.15 - (age - 160) / 100 * .15 : 1, w = even(c.width * pop * f.size), h = even(c.height * pop * f.size), fade = Math.min(1, Math.max(0, (1600 - (now - f.seen)) / 600));
      g.globalAlpha = was * fade; g.drawImage(c, even(f.x - w / 2), even(f.y - h / 2 + 2), w, h);
      if (age < 320) for (let i = 0; i < 10; i++) { const k = age / 320, a = i * .628 + f.seed; dot(g, i % 2 ? C.w : C.a, f.x + Math.cos(a) * (16 + k * 26), f.y + 2 + Math.sin(a) * (8 + k * 12) - 14 * k * (1 - k), i < 4 ? 4 : 2, i < 4 ? 4 : 2); } // water thrown up as it freezes
      puff(g, f.x + (f.seed - 3) * 8 + Math.sin(now / 300 + f.seed) * 4, f.y - 2 - (age % 900) / 90, 12, .4 * fade * (1 - (age % 900) / 900));
      if (age % 1100 < 220) star(g, even(f.x + (f.seed - 3) * 7), even(f.y - 2), Math.round(10 * Math.sin((age % 1100) / 220 * Math.PI)));
    }
    g.globalAlpha = was;
  }
  // the chill on somebody who stands close: a little rime at the feet and flakes around them
  function frosted(g, e, now) {
    const x = Math.round(e.x), y = Math.round(e.y), r = (e.r || 7) + 6, born = since(e, 'hieRime', now), grow = Math.min(1, born / 220);
    for (let i = 0; i < 26; i++) { const a = i * .2416; dot(g, i % 3 ? C.a : C.w, x + Math.cos(a) * (r + rnd(i * 3.1) * 6) * grow, y + 2 + Math.sin(a) * (r * .45) * grow, 4, 2); } // rime on the ground
    for (const [dx, dy, t, lean] of [[-r, 1, 12, -.4], [-r + 7, 5, 8, -.2], [r - 6, 5, 9, .25], [r + 1, 0, 13, .4]]) crystal(g, x + dx, y + dy, even(t * grow), lean);
    for (let i = 0; i < 4; i++) { const u = (now / 800 + i / 4) % 1; puff(g, x + (i % 2 ? 1 : -1) * (6 + u * 10), y - 2 - u * 16, 8 + u * 8, .45 * Math.sin(u * Math.PI)); }
    for (let i = 0; i < 9; i++) { const u = (now / 1100 + rnd(i * 4.3)) % 1; dot(g, i % 2 ? C.w : C.a, x + (rnd(i * 7.9) - .5) * r * 2.6 + Math.sin(u * 6 + i) * 3, y - 42 + u * 40, i % 4 ? 2 : 4, i % 4 ? 2 : 4); }
  }

  // ================= the Awakening: hold the form key at full mastery. 20 s awake, then 60 s of rest. New abilities on Z X C =================
  const AWAKE = { time: 20, cd: 60 };
  // Z awakened, Ice Block: Pheasant Beak. path / burst = shares of its damage · far = how far it flies · fly = seconds in the air
  const BEAK = { path: .6, burst: .5, far: 225, fly: .85, wide: 36, blast: 82 };
  casts.hie_pheasant = [[0, {}], [.3, { r: [-2, -6], l: [0, -6], lean: -2, crouch: 4, wide: 5 }], [.7, { r: [-3, -12], l: [1, -12], lean: -5, hop: 3, wide: 5 }], [1, { r: [-5, -13], l: [-1, -13], lean: -7, hop: 5, wide: 6 }], [1.2, { r: [14, 1], l: [11, 3], lean: 8, crouch: 3, wide: 7 }], [2.2, { r: [14, 3], l: [11, 5], lean: 7, crouch: 3, wide: 7 }], [2.6, { r: [8, 4], l: [4, 4], lean: 3, wide: 4 }], [3, {}]];
  const beak = K.move('Ice Block: Pheasant Beak', 'A great hawk of ice builds itself over you, flies through everyone ahead and bursts into a glacier.', 'hie_pheasant', 420, [.95, .5, .4], 40, 120, 12, { short: 'Pheasant Beak' });

  // ---- the bird: ONE body of ice. It is painted pixel by pixel on its own small sheet (one of its pixels = 2 of the world): wings, neck, tail and crest are all laid into the same picture, ----
  // ---- with one dark rim round the whole of it, scales and feathers inside, and frost on every point ----
  const BW = 420, BH = 320, OX = 210, OY = 170;
  const rgb = ['#0a1f55', '#10397f', '#1759a8', '#237fc8', '#46a9e2', '#86d3f3', '#cdf1fc', '#ffffff'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const RIM = [10, 30, 70];
  let sheetB = null;
  const NOISE = Float32Array.from({ length: 4096 }, (_, i) => { const v = Math.sin(i * 127.1 + 31.7) * 43758.5453; return v - Math.floor(v); });
  const nz = (n) => NOISE[(n | 0) & 4095];
  const smooth = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  const bz = (P, t) => { const u = 1 - t; return [u * u * u * P[0][0] + 3 * u * u * t * P[1][0] + 3 * u * t * t * P[2][0] + t * t * t * P[3][0], u * u * u * P[0][1] + 3 * u * u * t * P[1][1] + 3 * u * t * t * P[2][1] + t * t * t * P[3][1]]; };
  // a pointed piece of ice from (rx, ry) to (tx, ty), w wide at its belly, bent by `bend`. tone = how light · frost = how much of its point is white
  function quill(L, rx, ry, tx, ty, w, tone, frost = .22, bend = 0, deep = 0) {
    const dx = tx - rx, dy = ty - ry, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, A = [], B = [];
    for (let i = 0; i <= 7; i++) { const k = i / 7, h = w * Math.sin(Math.PI * (.22 + .78 * k)) * (1 - k * .15), o = bend * Math.sin(Math.PI * k), x = rx + dx * k + nx * o, y = ry + dy * k + ny * o; A.push([x + nx * h, y + ny * h]); B.push([x - nx * h, y - ny * h]); }
    L.push({ p: [...A, ...B.reverse()], tone, frost, ax: [rx, ry, tx, ty], deep });
  }
  // a thick curved body (neck, back, a plume of the tail): a row of overlapping scales along a curve
  function trunk(L, P, w0, w1, tone, n, bulge = 0) {
    const half = (t) => w0 + (w1 - w0) * t + bulge * Math.sin(Math.PI * t), A = [], B = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, [x, y] = bz(P, t), [x2, y2] = bz(P, Math.min(1, t + .02)), [x1, y1] = bz(P, Math.max(0, t - .02)), l = Math.hypot(x2 - x1, y2 - y1) || 1, nx = -(y2 - y1) / l, ny = (x2 - x1) / l, h = half(t); A.push([x + nx * h, y + ny * h]); B.push([x - nx * h, y - ny * h]); }
    L.push({ p: [...A, ...B.reverse()], tone, frost: 0, ax: [P[0][0], P[0][1], P[3][0], P[3][1]] });
    for (let i = 0; i < n; i++) { // the scales, lying back toward the tail, row on row
      const t = (i + .5) / n, [x, y] = bz(P, t), [x0, y0] = bz(P, Math.max(0, t - .06)), l = Math.hypot(x - x0, y - y0) || 1, ux = (x - x0) / l, uy = (y - y0) / l, h = half(t), len = 6 + h * .9;
      for (const [o, up] of i % 2 ? [[-.55, 1], [.35, 0]] : [[-.1, 0], [.62, -1]]) quill(L, x - uy * o * h + ux * len * .5, y + ux * o * h + uy * len * .5, x - uy * o * h * 1.15 - ux * len * .7, y + ux * o * h * 1.15 - uy * len * .7, 2.2 + h * .16, tone + up, 0);
    }
  }
  // ---- the hawk: a diving one, an arrowhead in ONE piece. Wings, body and tail share their roots; every feather lies inside one outline ----
  // a whole wing: its front edge is one curve from shoulder to tip, its back edge another from the hip to the tip, and the feathers fill exactly the space between, their points making the edge
  function sail(L, front, back, tone, deep = 0, n = 11) {
    const F = [], B = []; for (let i = 0; i <= 14; i++) F.push(bz(front, i / 14));
    for (let i = 0; i < n; i++) { const [x, y] = bz(back, i / n), [x2, y2] = bz(back, (i + .7) / n), [mx, my] = bz(front, Math.min(1, (i + .7) / n * .9 + .1)); B.push([x2 + (x2 - mx) * .06, y2 + (y2 - my) * .06]); const [nx, ny] = bz(back, (i + 1) / n); B.push([nx + (mx - nx) * .16, ny + (my - ny) * .16]); }
    L.push({ p: [...F, ...B.slice(0, -1).reverse(), back[0]], tone: tone + 1, frost: 0, ax: [front[0][0], front[0][1], front[3][0], front[3][1]], deep });
    for (let i = 0; i < n; i++) { const [tx, ty] = B[i * 2], [rx, ry] = bz(front, Math.min(.97, i / n * .84 + .04)); quill(L, rx, ry, tx, ty, 5.6 - i * .12, tone + (i % 2), .22, 0, deep); }
    for (let i = 0; i < n - 1; i++) { const [tx, ty] = B[i * 2 + 2], [rx, ry] = bz(front, i / n * .86 + .02); quill(L, rx, ry, rx + (tx - rx) * .56, ry + (ty - ry) * .56, 5, tone + 2 + (i % 2), .14, 0, deep); }
    trunk(L, front, 7.5, 1.6, tone + 2, 9);
    const tip = front[3], [ax, ay] = bz(front, .8); quill(L, ax, ay, tip[0] - 16, tip[1] + (tip[1] - ay) * .2, 4.2, tone + 3, .5, 0, deep);
  }
  // d = -1 the wing above, +1 the wing below · o = how far it is opened
  function hawkWing(L, d, o, k, tone, deep) {
    const y = (v) => d * v * o * k * 1.16, x = (v) => v - (1 - o) * 26 * Math.min(1, Math.abs(v) / 110);
    sail(L, [[18, d * 6], [x(8), y(42)], [x(-40), y(78)], [x(-132 * k), y(76)]], [[-36, d * 5], [x(-46), y(22)], [x(-76), y(52)], [x(-132 * k), y(76)]], tone, deep);
  }
  function hawkTail(L, wave) {
    const w = wave(.3) * 5, tips = [[-112, -23 + w], [-126, -10 + w], [-132, 1 + w], [-126, 12 + w], [-112, 25 + w]];
    L.push({ p: [[-34, -9], ...tips.flatMap(([x, y], i) => (i < 4 ? [[x, y], [x + 18, y + 6]] : [[x, y]])), [-34, 9]], tone: 2, frost: 0, ax: [-34, 0, -120, w] });
    tips.forEach(([x, y], i) => quill(L, -34, (i - 2) * 3, x, y, 6.6, 2 + (i % 2), .28));
  }
  const hawkBody = (L) => { trunk(L, [[-50, 0], [-22, 0], [6, 0], [30, 0]], 9, 11, 2, 11, 7); for (let i = 0; i < 4; i++) for (const d of [-1, 1]) quill(L, 24 - i * 15, d * 5, -8 - i * 17, d * (13 - i), 4.6, 3, .2); };
  // side on, facing right: the head in profile, the near wing below and the far one above, a little smaller
  function sideBird(flap, wave) {
    const L = [], o = .8 + .2 * flap(0), o2 = .8 + .2 * flap(.04);
    hawkWing(L, -1, o2, .9, 1, 1);
    hawkTail(L, wave);
    for (let i = 0; i < 2; i++) quill(L, -14 - i * 8, 6, -44 - i * 10, 18 + i * 2, 3.4, 4, .5, 2); // talons drawn up under the tail
    hawkBody(L);
    hawkWing(L, 1, o, .96, 2, 0);
    for (let i = 0; i < 6; i++) quill(L, 34 - i, -7 + i * 2.6, 2 - (i % 2) * 9 + i * 2, -16 + i * 6.4, 4.4, 4, .4, -2); // the hackles, laid back over the shoulders
    trunk(L, [[22, 0], [28, -3], [34, -6], [43, -4]], 13.5, 10.5, 3, 5);
    const slab = (p, tone) => L.push({ p, tone, frost: 0, ax: [p[0][0], p[0][1], p[1][0], p[1][1]] });
    slab([[41, -13], [64, -13], [67, -10], [67, 9], [57, 9], [57, 1], [41, 1]], 5); // the square beak
    slab([[41, -13], [64, -13], [67, -10], [67, -7], [41, -7]], 6); // the light along its flat top
    slab([[57, -2], [67, -2], [67, 9], [57, 9]], 4); // the blunt hook
    slab([[47, -7], [52, -7], [52, -4], [47, -4]], 1); // the nostril
    slab([[41, 3], [54, 4], [54, 12], [43, 11]], 3); // the lower jaw
    quill(L, 51, -12, 12, -18, 4.6, 6, .4, 3); // the brow
    return { L, eye: [44, -7] };
  }
  // from above, flying toward +x: the same arrowhead, both wings alike
  function topBird(flap, wave) {
    const L = [], o = .8 + .2 * flap(0);
    hawkWing(L, -1, o, .95, 2, 0); hawkWing(L, 1, o, .95, 1, 0);
    hawkTail(L, wave); hawkBody(L);
    for (const d of [-1, 1]) { for (let i = 0; i < 3; i++) quill(L, 36, d * (3 + i * 2), 6 - i * 4, d * (8 + i * 6), 4, 4, .4, -d * 2); }
    trunk(L, [[24, 0], [32, 0], [40, 0], [48, 0]], 11, 7.5, 3, 4);
    L.push({ p: [[44, -7], [66, -7], [66, 7], [44, 7]], tone: 6, frost: 0, ax: [44, 0, 66, 0] }); // the square beak, from above
    quill(L, 44, 0, 70, 0, 6.2, 5, .3);
    return { L, eye: [47, -4] };
  }
  // st: face · flap · wave · grow (0..1: the body freezes into being from the tail to the beak) · burst (0..1: it breaks apart) · pitch · t
  function paintBird(st) {
    if (!sheetB) { sheetB = document.createElement('canvas'); sheetB.width = BW; sheetB.height = BH; }
    const c = Math.cos(st.face), sn = Math.sin(st.face), side = Math.abs(c) > .5, B = (side ? sideBird : topBird)(st.flap, st.wave);
    const flip = side && c < 0 ? -1 : 1, rot = side ? Math.atan2(sn, Math.abs(c)) * .45 + (st.pitch || 0) : st.face, cr = Math.cos(rot), sr = Math.sin(rot);
    const g = sheetB.getContext('2d'), img = g.createImageData(BW, BH), d = img.data, id = new Int16Array(BW * BH).fill(-1);
    const size = side ? .48 : .4, place = (x, y) => [OX + (x * cr - y * sr) * flip * size, OY + (x * sr + y * cr) * size]; // end on it is drawn a little smaller, so the screen holds all of it
    const burst = st.burst || 0;
    B.L.forEach((F, i) => {
      let pts = F.p.map(([x, y]) => place(x, y));
      if (burst > 0) { // it comes apart: every piece off along its own line, turning and falling
        const mx = pts.reduce((a, p) => a + p[0], 0) / pts.length, my = pts.reduce((a, p) => a + p[1], 0) / pts.length, a = Math.atan2(my - OY, mx - OX) + (rnd(i) - .5), far = 30 + rnd(i * 3.1) * 70, turn = burst * (i % 2 ? 5 : -5), ct = Math.cos(turn), st_ = Math.sin(turn), k = 1 - .65 * burst;
        pts = pts.map(([x, y]) => [mx + Math.cos(a) * far * burst + ((x - mx) * ct - (y - my) * st_) * k, my + Math.sin(a) * far * .7 * burst + 50 * burst * burst + ((x - mx) * st_ + (y - my) * ct) * k]);
      }
      let lo = 1e9, hi = -1e9; for (const p of pts) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
      const a0 = place(F.ax[0], F.ax[1]), a1 = place(F.ax[2], F.ax[3]), ax = a1[0] - a0[0], ay = a1[1] - a0[1], al = ax * ax + ay * ay || 1, al_ = Math.sqrt(al);
      const xs = [];
      for (let y = Math.max(2, Math.ceil(lo)); y <= Math.min(BH - 3, Math.floor(hi)); y++) {
        xs.length = 0; for (let n = 0; n < pts.length; n++) { const p0 = pts[n], p1 = pts[(n + 1) % pts.length]; if ((p0[1] <= y && p1[1] > y) || (p1[1] <= y && p0[1] > y)) xs.push(p0[0] + (y - p0[1]) / (p1[1] - p0[1]) * (p1[0] - p0[0])); }
        xs.sort((a, b) => a - b);
        for (let n = 0; n + 1 < xs.length; n += 2) for (let x = Math.max(2, Math.round(xs[n])); x <= Math.min(BW - 3, Math.round(xs[n + 1])); x++) {
          const along = ((x - a0[0]) * ax + (y - a0[1]) * ay) / al, across = ((x - a0[0]) * ay - (y - a0[1]) * ax) / al_;
          // deep blue at the root and in the heart, clear toward the point; one face of each piece catches the light
          let tone = F.tone + (along > .7 ? 1 : along < .22 ? -1 : 0) + ((across > 0) === (flip > 0) ? 1 : 0) - (F.deep || 0) * .5;
          if (Math.abs(across) < .8 && along > .1 && along < .85) tone += 2;
          // the clear ice: what lies deeper shows through in broken patches
          const cell = nz(((x + y * 2) / 13 | 0) * 71 + ((x * 2 - y + 512) / 17 | 0) * 31 + 5); if (cell > .84) tone += 1; else if (cell < .14) tone -= 1;
          let col;
          if (F.frost && along > 1 - F.frost - nz(x * 17 + y * 29) * .12) col = rgb[nz(x * 51 + y * 33 + 7) > .7 ? 6 : 7]; // snow on the points
          else {
            if (nz(x * 37 + y * 91 + 3) > .975) tone += 3;
            const gl = x * flip * .6 + y * .4 - ((st.t * 260) % 300 - 150) - OX * flip * .6 - OY * .4; if (gl > 0 && gl < 11) tone += gl < 5 ? 3 : 1;
            col = rgb[Math.max(0, Math.min(7, Math.round(tone)))];
          }
          const q = (y * BW + x) * 4; d[q] = col[0]; d[q + 1] = col[1]; d[q + 2] = col[2]; d[q + 3] = 242; id[y * BW + x] = i;
        }
      }
    });
    // one body: a dark rim round the whole of it only. Inside, the pieces part with a soft deeper blue and a lit edge
    const set = (p, col, a = 255) => { d[p * 4] = col[0]; d[p * 4 + 1] = col[1]; d[p * 4 + 2] = col[2]; d[p * 4 + 3] = a; };
    const edge = [];
    for (let y = 2; y < BH - 2; y++) for (let x = 2; x < BW - 2; x++) {
      const p = y * BW + x, me = id[p];
      if (me < 0) { if (id[p - 1] >= 0 || id[p + 1] >= 0 || id[p - BW] >= 0 || id[p + BW] >= 0) edge.push(p); continue; }
      const up = id[p - BW], left = id[p - flip];
      if (up < 0 || left < 0) set(p, rgb[6]);
      else if (id[p + BW] >= 0 && id[p + BW] > me) set(p, rgb[1]); // the shadow of the piece that lies over it
      else if (up !== me && me > up) set(p, rgb[5]);
    }
    for (const p of edge) set(p, RIM);
    // freezing into being: a white-hot edge runs from the tail to the beak and the ice stays behind it
    if (st.grow < 1) {
      const front = -175 + st.grow * 285;
      for (let y = 0; y < BH; y++) for (let x = 0; x < BW; x++) { const p = y * BW + x; if (!d[p * 4 + 3]) continue; const u = (x - OX) * flip * cr + (y - OY) * sr * (side ? 1 : 1), v = u + (rnd(((x / 3) | 0) * 9.1 + ((y / 3) | 0) * 4.7) - .5) * 16; if (v > front) d[p * 4 + 3] = 0; else if (v > front - 9) set(p, rgb[7]); else if (v > front - 17) set(p, rgb[5]); }
    }
    if (!burst && st.grow >= 1) { const [ex, ey] = place(B.eye[0], B.eye[1]).map(Math.round); for (let a = -1; a <= 3; a++) for (let b = -1; b <= 2; b++) { const p = (ey + b) * BW + ex + a * flip; set(p, a < 0 || a > 2 || b < 0 || b > 1 ? RIM : a === 2 && b === 0 ? rgb[7] : [120, 255, 255]); } }
    g.putImageData(img, 0, 0); return { c: sheetB, eye: place(B.eye[0], B.eye[1]) };
  }
  // the bird at (x, y) on the ground plan, h above it
  function drawBird(g, x, y, h, st) { const q = paintBird(st), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(q.c, even(x - OX * 2), even(y - h - OY * 2), BW * 2, BH * 2); g.imageSmoothingEnabled = sm; }
  // ---- the awakening's own ice and vapour, as pixel art on the same pixels as the ground (one art pixel = 2 x 2): ragged, shaded, outlined; no plain circles or triangles (Nick) ----
  const PAL = ['#0a1f55', '#10397f', '#1759a8', '#237fc8', '#46a9e2', '#86d3f3', '#cdf1fc', '#ffffff'], PRGB = PAL.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dith = (x, y) => (BAYER[((y & 3) << 2) | (x & 3)] + .5) / 16;
  const hash = (x, y, s) => rnd(x * 17.31 + y * 41.93 + s * 93.17);
  const vnoise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = hash(X, Y, s), b = hash(X + 1, Y, s), c = hash(X, Y + 1, s), d = hash(X + 1, Y + 1, s); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  // a picture painted pixel by pixel: at(x, y) gives a tone of PAL, or -1 for nothing
  function pixels(key, W, H, at, rim) {
    return art(key, W, H, (g) => {
      const img = g.createImageData(W, H), d = img.data, T = new Int8Array(W * H).fill(-1);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) T[y * W + x] = at(x, y);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let t = T[y * W + x];
        if (t < 0 && rim != null && ((x && T[y * W + x - 1] >= 0) || (x < W - 1 && T[y * W + x + 1] >= 0) || (y && T[(y - 1) * W + x] >= 0) || (y < H - 1 && T[(y + 1) * W + x] >= 0))) t = rim;
        if (t < 0) continue;
        const q = (y * W + x) * 4; d[q] = PRGB[t][0]; d[q + 1] = PRGB[t][1]; d[q + 2] = PRGB[t][2]; d[q + 3] = 255;
      }
      g.putImageData(img, 0, 0);
    });
  }
  const stamp2 = (g, c, x, y) => { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, even(x), even(y), c.width * 2, c.height * 2); g.imageSmoothingEnabled = sm; };
  // smoke: a billow of several uneven lobes, its edge torn by noise, lit from above, with curls in the shade. stage 0 = thick .. 3 = blowing apart
  function cloudArt(r, n, stage) {
    const W = r * 2 + 6, H = Math.round(r * 1.7) + 6, L = Array.from({ length: 6 }, (_, i) => { const a = i * 1.047 + rnd(n * 7 + i) * .8, far = i ? r * (.42 + rnd(n + i * 3) * .2) : 0; return [W / 2 + Math.cos(a) * far, H / 2 + Math.sin(a) * far * .6, r * (i ? .34 + rnd(n * 3 + i) * .2 : .58)]; });
    return pixels(`c${r},${n},${stage}`, W, H, (x, y) => {
      const wx = x + (vnoise(x / 3.5, y / 3.5, n) - .5) * r * .55, wy = y + (vnoise(x / 3.5, y / 3.5, n + 9) - .5) * r * .55;
      let best = -1, light = 0, curl = 0;
      for (const [cx, cy, R] of L) { const d = Math.hypot(wx - cx, wy - cy) / R; if (d < 1 && 1 - d > best) { best = 1 - d; light = (cy - wy) / R * .75 + (cx - wx) / R * .3; curl = Math.abs(d - .62) < .09 && wy > cy && wx < cx + R * .4 ? 1 : 0; } }
      if (best < 0) return -1;
      const gone = stage * .2; if (vnoise(x / 2.6, y / 2.6, n + 4) < gone || (best < .16 + stage * .09 && dith(x, y) < .35 + stage * .2)) return -1;
      let t = light > .32 ? 7 : light > -.12 ? 6 : light > -.5 ? 5 : 4;
      if (curl) t = Math.min(7, t + 1) === t ? t - 1 : t - 1;
      return best < .1 && t < 6 ? 4 : t;
    }, null);
  }
  function vapour(g, x, y, r, alpha, n = 0) {
    if (alpha <= .08 || r < 4) return;
    const R = Math.max(3, Math.min(22, Math.round(r / 2))), stage = Math.max(0, Math.min(3, Math.floor((1 - alpha) * 4))), c = cloudArt(R, n & 3, stage), was = g.globalAlpha;
    g.globalAlpha = was * Math.min(1, .35 + alpha * .75); stamp2(g, c, x - c.width, y - c.height); g.globalAlpha = was;
  }
  // a band of cold breath along at(u) = [x, y, front]: ragged tongues at the edges, streaks of light along it, its lower side in shade, small curls peeling off, the tail breaking into dots
  function ribbon(g, at, wide, front, alpha = 1, n = 64) {
    if (alpha <= .05) return;
    const cells = new Map(), was = g.globalAlpha;
    const put = (x, y, t, pr) => { const X = Math.round(x), Y = Math.round(y), k = X * 4096 + Y, o = cells.get(k); if (!o || pr > o[3]) cells.set(k, [X, Y, t, pr]); };
    let len = 0, last = null;
    for (let i = 0; i <= n; i++) {
      const u = i / n, P = at(u); if (!last) { last = P; continue; }
      const ax = last[0] / 2, ay = last[1] / 2, bx = P[0] / 2, by = P[1] / 2, l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l, up = ny < 0 ? 1 : -1; last = P;
      if (!!P[2] !== front) { len += l; continue; }
      for (let s = 0; s < l; s += .7, len += .7) {
        const f = s / l, x = ax + (bx - ax) * f, y = ay + (by - ay) * f, w = wide / 2 * Math.sin(Math.PI * Math.pow(u, .75)) + .4;
        const top = w * (.75 + vnoise(len / 4.5, 1, 3) * .9), low = w * (.6 + vnoise(len / 3.2, 7, 5) * .8);
        for (let v = -low; v <= top; v += .7) {
          const px = x + nx * up * v, py = y + ny * up * v, k = v / (v > 0 ? top : low);
          if ((u < .28 && dith(Math.round(px), Math.round(py)) > u * 3.5) || (Math.abs(k) > .72 && vnoise(px / 2, py / 2, 11) < .42)) continue;
          const streak = vnoise(len / 9, v * 1.3, 8);
          put(px, py, k > .45 ? 7 : k > -.2 ? (streak > .6 ? 7 : 6) : k > -.62 ? (streak > .66 ? 6 : 5) : 4, 1 - Math.abs(k) * .5);
        }
        if (w > 2 && Math.floor(len / 17) !== Math.floor((len - .7) / 17)) { const side = Math.floor(len / 17) % 2 ? 1 : -1, R = w * .9; for (let q = 0; q < 1; q += .06) { const a = q * 4.6, rr = R * (1 - q * .7), px = x + nx * up * side * (w * .7 + R - Math.cos(a) * rr) - (bx - ax) / l * Math.sin(a) * rr, py = y + ny * up * side * (w * .7 + R - Math.cos(a) * rr) - (by - ay) / l * Math.sin(a) * rr; put(px, py, q < .5 ? 7 : 6, .6); if (q < .5) put(px + 1, py, 5, .1); } }
      }
    }
    g.globalAlpha = was * alpha;
    for (const [x, y, t] of cells.values()) { g.fillStyle = PAL[t]; g.fillRect(x * 2, y * 2, 2, 2); }
    g.globalAlpha = was;
  }
  // two of them winding up round (x, y): R across, `high` tall, turning with t
  function helix(ctx, x, y, t, R, high, wide, front, alpha, rise = 1) {
    for (let j = 0; j < 2; j++) ribbon(ctx, (u) => { const a = u * 6.6 - t * 7 + j * Math.PI, r = R * (.55 + .45 * Math.sin(Math.PI * u)) * (1 + .12 * j); return [x + Math.cos(a) * r, y - high * u * rise + Math.sin(a) * r * .34, Math.sin(a) > 0]; }, wide, front, alpha);
  }
  // is (x, y) inside the shape P, and how near its edge
  function inShape(P, x, y) { let inside = false, d = 1e9; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [ax, ay] = P[j], [bx, by] = P[i]; if ((ay > y) !== (by > y) && x < ax + (y - ay) / (by - ay) * (bx - ax)) inside = !inside; const dx = bx - ax, dy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - ax - dx * k, y - ay - dy * k)); } return inside ? d : -1; }
  // one broken crystal (in art pixels, foot at bx, by): uneven sides with notches, a slanted split head, three faces, cracks, a cap of snow
  function crystalShape(bx, by, w, h, tilt, seed) {
    const P = [], side = (s, i, n) => { const f = i / n, notch = (i % 2 ? 1 : -1) * rnd(seed + i * 3 + s) * w * .13; return [bx + s * w / 2 * (1 - f * .22) + notch + tilt * h * f, by - h * .72 * f]; };
    for (let i = 0; i <= 5; i++) P.push(side(-1, i, 5));
    P.push([bx - w * .12 + tilt * h * .9, by - h * (.9 + rnd(seed) * .06)], [bx + w * (rnd(seed + 2) - .4) * .5 + tilt * h, by - h], [bx + w * .14 + tilt * h * .9, by - h * .86], [bx + w * .3 + tilt * h * .92, by - h * (.88 + rnd(seed + 5) * .08)]);
    for (let i = 5; i >= 0; i--) P.push(side(1, i, 5));
    return { P, bx, by, w, h, tilt, seed };
  }
  function crystalTone(c, x, y) {
    const d = inShape(c.P, x + .5, y + .5); if (d < 0) return -1;
    const f = (c.by - y) / c.h, cx = c.bx + c.tilt * c.h * f, u = (x + .5 - cx) / c.w + .5 + (vnoise(x / 5, y / 7, c.seed) - .5) * .16;
    let t = u < .3 ? 6 : u < .66 ? 4 : 2;
    const facet = hash(Math.floor((x + y * .6) / 4), Math.floor((y - x * .4) / 6), c.seed); if (facet > .8) t += 1; else if (facet < .18) t -= 1; // light caught in the ice
    if (Math.abs(u - .3) < .6 / c.w || Math.abs(u - .66) < .5 / c.w) t = u < .5 ? 7 : 5; // the edges between the faces
    if (f > .72 + Math.abs(u - .4) * .18) t = u < .45 ? 7 : u < .7 ? 6 : 4; // the head
    const vein = vnoise(x / 2.2 + y / 6, y / 4, c.seed + 3); if (vein > .47 && vein < .51 && f < .7) t += 2; // cracks
    if (d < 1 && u < .5) t = 7;
    if (f < .12 + vnoise(x / 2.5, 0, c.seed) * .16 && dith(x, y) < .8) t = vnoise(x / 2, y / 2, c.seed + 8) > .5 ? 7 : 6; // snow at its foot
    return Math.max(1, Math.min(7, t));
  }
  function clusterArt(w, h, lean) {
    const W = Math.ceil(w * 2 + Math.abs(lean) * h * 1.6) + 10, H = h + 8, seed = w * 7 + h * 3, foot = H - 4, mid = W / 2;
    const list = [[-.34, .5, .56, -.34], [.4, .46, .46, .38], [0, 1, 1, 0], [-.6, .36, .28, -.55], [.66, .34, .24, .6], [-.14, .4, .3, -.12], [.2, .36, .2, .2]].map(([dx, sw, sh, tilt], i) => crystalShape(mid + dx * w, foot + (i > 4 ? 2 : 0), Math.max(3, w * sw), Math.max(4, h * sh), lean * (dx ? .7 : 1) + tilt, seed + i * 40));
    return pixels(`q${w},${h},${lean}`, W, H, (x, y) => {
      for (let i = list.length - 1; i >= 0; i--) { const t = crystalTone(list[i], x, y); if (t >= 0) return t; if (inShape(list[i].P, x + 1.5, y + .5) >= 0 || inShape(list[i].P, x - .5, y + .5) >= 0 || inShape(list[i].P, x + .5, y + 1.5) >= 0) return 1; }
      const e = Math.hypot((x - mid) / (w * 1.05), (y - foot) / 3.4); return e < 1 && dith(x, y) > e * .8 ? (vnoise(x / 2, y / 2, seed) > .5 ? 7 : 6) : -1; // crumbs of ice round the foot
    }, null);
  }
  function shardUp(g, x, y, w, h, lean, grow, crew = []) {
    if (grow <= .04) return;
    const c = clusterArt(Math.round(w / 2), Math.round(h / 2), Math.round(lean * 10) / 10), tall = Math.max(1, Math.round(c.height * Math.min(1, grow))), was = g.globalAlpha, sm = g.imageSmoothingEnabled;
    if (crew.some(([, q]) => y >= q.y - 2 && q.y > y - h - 8 && Math.abs(x + lean * h * .4 - q.x) < w / 2 + 12 + Math.abs(lean) * h * .4)) g.globalAlpha = was * .32; // never hides anybody
    g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, c.width, tall, even(x - c.width), even(y + 8 - tall * 2), c.width * 2, tall * 2);
    g.imageSmoothingEnabled = sm; g.globalAlpha = was;
  }
  // a loose splinter turning in the air: an uneven piece with a lit face, a dark face and a chipped edge; sixteen ways round
  function chipArt(S, way, v) {
    const a = way * Math.PI / 8, c = Math.cos(a), s = Math.sin(a), W = Math.ceil(S * 2.8) + 3, m = W / 2;
    const P = [[-1, -.05], [-.5, -.3 - rnd(v) * .2], [-.05, -.2], [.35, -.42 - rnd(v + 1) * .15], [1.35, 0], [.5, .18], [.3, .45 + rnd(v + 2) * .15], [-.3, .2]].map(([x, y]) => [m + (x * c - y * s) * S, m + (x * s + y * c) * S]);
    return pixels(`k${S},${way},${v}`, W, W, (x, y) => { const d = inShape(P, x + .5, y + .5); if (d < 0) return -1; const dx = x + .5 - m, dy = y + .5 - m, v1 = dy * c - dx * s, u1 = dx * c + dy * s; return v1 < -.4 ? (d < 1 ? 7 : u1 > S * .5 ? 7 : 6) : v1 < .7 ? 5 : hash(x, y, v) > .7 ? 4 : 3; }, 1);
  }
  function chip(g, x, y, size, turn) {
    if (size < 2) { flake(g, x, y, 1); return; }
    const S = Math.max(2, Math.min(9, Math.round(size / 1.7))), way = ((Math.round(turn / (Math.PI / 8)) % 16) + 16) % 16, c = chipArt(S, way, Math.floor(size * 7) % 4);
    stamp2(g, c, x - c.width, y - c.height);
  }
  // snowflakes and specks, in pixels: a dot, a cross, or a little star
  function flake(g, x, y, r, a = 1) {
    const was = g.globalAlpha, X = even(x), Y = even(y); g.globalAlpha = was * a; g.fillStyle = PAL[7]; g.fillRect(X, Y, 2, 2);
    if (r > 1.1) { g.fillStyle = PAL[6]; for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]]) g.fillRect(X + dx, Y + dy, 2, 2); }
    if (r > 1.7) { g.fillStyle = PAL[5]; for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4], [-2, -2], [2, 2]]) g.fillRect(X + dx, Y + dy, 2, 2); }
    g.globalAlpha = was;
  }
  function snowRound(g, x, y, t, k, front) { for (let i = 0; i < 80; i++) { const a = i * 2.4 + t * (5 + (i % 3)), r = 24 + rnd(i * 3.3) * 50; if ((Math.sin(a) < 0) === front || rnd(i * 7.7) > k) continue; const fx = x + Math.cos(a) * r, fy = y + Math.sin(a) * r * .45 - ((t * 60 + rnd(i) * 70) % 70); if (Math.abs(fx - x) < 15 && fy - y < -18 && fy - y > -52) continue; for (let j = 1; j < 4; j++) { g.fillStyle = PAL[7 - j]; const b = a - j * .09; g.fillRect(even(fx + (Math.cos(b) - Math.cos(a)) * r), even(fy + (Math.sin(b) - Math.sin(a)) * r * .45), 2, 2); } flake(g, fx, fy, i % 7 === 0 ? 1.9 : i % 3 === 0 ? 1.3 : 1); } }
  // the frozen ground: a sheet of cracked ice in uneven plates, a torn edge, ferns of frost and small spikes pushing up
  function frostArt(step) {
    const s = step / 20, W = Math.round(176 * s) + 4, H = Math.round(96 * s) + 4, RX = W / 2 - 2, RY = H / 2 - 2;
    const plates = Array.from({ length: 46 }, (_, i) => { const a = i * 2.39996, r = Math.sqrt((i + .5) / 46); return [W / 2 + Math.cos(a) * r * RX, H / 2 + Math.sin(a) * r * RY, hash(i, 3, 2)]; });
    const ferns = new Set();
    const fern = (x, y, a, len, depth, seed) => { for (let d = 0; d < len; d++) { const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d * .55; ferns.add((Math.round(px) * 1024) + Math.round(py)); if (depth && d % 5 === 3) for (const sd of [-1, 1]) fern(px, py, a + sd * (.85 + rnd(seed + d) * .3), (len - d) * .42, depth - 1, seed * 1.3 + d); } };
    for (let n = 0; n < 10; n++) fern(W / 2, H / 2, n * .628 + rnd(n) * .4, RX * (.5 + rnd(n * 9) * .35), 1, n * 13 + 1);
    return pixels('frost' + step, W, H, (x, y) => {
      const e = Math.hypot((x - W / 2) / RX, (y - H / 2) / RY) + (vnoise(x / 7, y / 5, 21) - .5) * .42 + (vnoise(x / 2.5, y / 2, 22) - .5) * .12;
      if (e > 1 || (e > .76 && dith(x, y) < (e - .76) * 4)) return -1;
      let a = 1e9, b = 1e9, tone = .5; for (const [px, py, t] of plates) { const d = Math.hypot(x - px, (y - py) * 1.7); if (d < a) { b = a; a = d; tone = t; } else if (d < b) b = d; }
      if (ferns.has(x * 1024 + y) && e < .8) return 7;
      if (b - a < 1.1) return e > .6 ? 4 : 7;
      if (b - a < 2.4 && e < .7) return 5;
      return hash(x, y, 4) > .985 ? 7 : e > .66 ? 4 : tone > .66 ? 6 : tone > .3 ? 5 : e < .3 ? 6 : 4;
    }, null);
  }
  function rime(g, x, y, size, alpha) { if (alpha <= .02 || size <= .08) return; const c = frostArt(Math.max(2, Math.min(20, Math.round(size * 20)))), was = g.globalAlpha; g.globalAlpha = was * alpha * .72; stamp2(g, c, x - c.width, y - c.height); g.globalAlpha = was; }
  // a ring of cold rushing outward: a broken crest of splinters and torn smoke, not a drawn circle
  function wave(g, q, t, far) {
    if (t <= 0 || t >= 460) return;
    const k = t / 460, R = 12 + (1 - (1 - k) * (1 - k)) * far, n = 34;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(i * 3.1) * .2, r = R * (.9 + rnd(i * 5.7) * .2), x = q.x + Math.cos(a) * r, y = q.y + Math.sin(a) * r * .68; if (i % 3 === 0) vapour(g, q.x + Math.cos(a) * (r - 12), q.y + Math.sin(a) * (r - 12) * .68, 12 + k * 14, 1 - k, i); if (rnd(i * 9.9) > k * .7) chip(g, x, y, (7 + rnd(i) * 7) * (1 - k * .55), Math.atan2(Math.sin(a) * .68, Math.cos(a))); for (let j = 1; j < 4; j++) flake(g, q.x + Math.cos(a + .05 * j) * (r - j * 9), q.y + Math.sin(a + .05 * j) * (r - j * 9) * .68, 1, (1 - k) * (1 - j * .2)); }
  }
  // what is thrown out when something of ice breaks: splinters that arc and fall, flakes, and a billow. k = 0..1
  function shatterAt(g, x, y, k, n, far, seed) {
    if (k >= 1) return;
    for (let i = 0; i < 9; i++) { const a = i * .7 + seed, r = far * .75 * (1 - (1 - k) * (1 - k)) * (.4 + rnd(seed + i) * .6); vapour(g, x + Math.cos(a) * r, y + Math.sin(a) * r * .6 - k * 14, 14 + k * 24, 1 - k, i); }
    for (let i = 0; i < n; i++) { const a = rnd(seed + i * 1.9) * 6.283, v = far * (.4 + rnd(seed + i * 4.3) * .9), e = 1 - (1 - k) * (1 - k), px = x + Math.cos(a) * v * e, py = y + Math.sin(a) * v * .55 * e - (30 + rnd(i + seed) * 34) * k + 78 * k * k; chip(g, px, py, (4 + rnd(seed + i * 7.7) * 10) * (1 - k * .6), a + k * (i % 2 ? 9 : -9)); if (i % 2) flake(g, px - Math.cos(a) * 9, py + 4, 1.3, 1 - k); }
  }
  // a jagged streak of the blow, from r0 out to r1 along a
  function streakOut(g, x, y, a, r0, r1, col, seed) {
    g.fillStyle = col; const c = Math.cos(a), s = Math.sin(a) * .65;
    for (let r = r0; r < r1; r += 3) { const f = (r - r0) / (r1 - r0), w = 1 + Math.floor(f * 3.4 + vnoise(r / 14, seed, 6) * 1.5 - .5), j = (vnoise(r / 22, seed, 7) - .5) * 10; for (let v = 0; v < w; v++) g.fillRect(even(x + c * r - Math.sin(a) * (j + v * 2)), even(y + s * r + Math.cos(a) * (j + v * 2)), 2, 2); }
  }
  // the breaks of the awakening, kept apart from the fruit's other blows: [kind, x, y, when]
  const BITS = [];
  const bit = (kind, x, y, seed = 0) => { BITS.push({ kind, x, y, seed, t0: performance.now() }); if (BITS.length > 40) BITS.shift(); };
  const BIT_LIFE = { wake: 1100, hit: 900, break: 650 };
  function bitsUnder(g, now) { for (let i = BITS.length - 1; i >= 0; i--) if (now - BITS[i].t0 > 2800) BITS.splice(i, 1); for (const q of BITS) if (q.kind !== 'break') { const a = now - q.t0; rime(g, q.x, q.y, Math.min(q.kind === 'hit' ? .92 : .72, .2 + a / 260), Math.min(1, (2800 - a) / 900)); } }
  function bitsThings(put, g, now) {
    for (const q of BITS) { const a = now - q.t0, life = BIT_LIFE[q.kind]; if (a >= life) continue; put(q.y + 45, () => { const k = a / life; if (q.kind === 'break') shatterAt(g, q.x, q.y, k, 12, 34, q.seed); else { shatterAt(g, q.x, q.y - 24, k, q.kind === 'hit' ? 40 : 22, q.kind === 'hit' ? 120 : 70, q.x + 1); wave(g, q, a, q.kind === 'hit' ? 130 : 90); } }, q); }
  }
  // the jagged nest of ice that stands up round you while the bird is made: the far half behind you, the near half before you
  const NEST = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * 6.283 + .2; return { a, r: 46 + (i % 3) * 8, w: 13 + (i % 4) * 3, h: (Math.sin(a) < 0 ? 48 : 22) + (i % 3) * 10, lean: Math.cos(a) * .5 }; });
  function nest(ctx, x, y, front, k) { for (const c of NEST) { const dy = Math.sin(c.a) * c.r * .5; if ((dy > 0) !== front) continue; const g = overshoot(k * 620 - (c.h % 9) * 14); if (g > 0) shardUp(ctx, x + Math.cos(c.a) * c.r, y + dy, c.w, c.h, c.lean, Math.min(1, g)); } }
  const flapAt = (cycle) => (lag) => Math.cos((cycle - lag * 2.2) * 6.283);
  const waveAt = (t) => (lag) => Math.sin(t * 9 - lag * 4);
  // before it flies it stands in the air above you, building itself out of shards
  const HIGH = 82;
  function gathering(ctx, p, s, o, fx) {
    const m = p.move, t = p.t, k = Math.min(1, t / m.wu), { R } = painted(s, o), X = Math.round(p.x), Y = Math.round(p.y), c = Math.cos(p.face), sn = Math.sin(p.face);
    rime(ctx, p.x, p.y, .3 + k * .6, Math.min(1, k * 2));
    const bx = p.x - c * 8, by = p.y - sn * 8, high = HIGH + 6 * smooth(k);
    helix(ctx, p.x, p.y, t, 46 - 12 * k, 64 * smooth(k * 1.7), 5, false, Math.min(1, k * 3));
    nest(ctx, p.x, p.y, false, k);
    snowRound(ctx, p.x, p.y, t, Math.min(1, k * 1.6), false);
    // the bird freezes into being from the tail to the beak, wings half shut, then throws them open past where they rest
    const open = k < .66 ? -.05 : k < .86 ? -.05 + 1.4 * smooth((k - .66) / .2) : 1.35 - .35 * smooth((k - .86) / .14);
    drawBird(ctx, bx, by, high, { face: p.face, t, grow: Math.min(1, k / .66), flap: () => open, wave: waveAt(t), pitch: side3(c) * -.2 * smooth((k - .6) / .4) });
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    nest(ctx, p.x, p.y, true, k);
    helix(ctx, p.x, p.y, t, 46 - 12 * k, 64 * smooth(k * 1.7), 5, true, Math.min(1, k * 3));
    snowRound(ctx, p.x, p.y, t, Math.min(1, k * 1.6), true);
    // the air is drawn in toward it
    for (let i = 0; i < 46; i++) { const u = (t * 2.1 + rnd(i * 3.3)) % 1, a = i * 2.4, r = (1 - u) * 170 * (1 - k * .4); if (k < .78) { const x = bx + Math.cos(a) * r, y = by - high + Math.sin(a) * r * .65; chip(ctx, x, y, 2 + (i % 3), a + Math.PI); vapour(ctx, x + Math.cos(a) * 10, y + Math.sin(a) * 7, 7, .5 * u, i); } }
    // wings open: a ring of cold leaves it
    if (k > .76) wave(ctx, { x: bx, y: by - high + 20 }, (k - .76) * m.wu * 1000 * 1.6, 170);
    return true;
  }
  const side3 = (c) => (Math.abs(c) > .5 ? 1 : 0);

  // ---- the flight ----
  const BIRDS = [];
  function launch(c, m, mine, W) {
    const cs = Math.cos(c.a), sn = Math.sin(c.a); let far = 0;
    while (far < BEAK.far && W.clear(c.x, c.y, c.x + cs * (far + 15), c.y + sn * (far + 15))) far += 15;
    BIRDS.push({ x0: c.x, y0: c.y, a: c.a, far: Math.max(30, far), t: 0, born: performance.now(), mine, m, done: new Set(), ice: [], hit: false });
    add({ kind: 'flash', x: Math.round(c.x), y: Math.round(c.y), t0: performance.now() });
    if (near({ x: c.x, y: c.y }, W)) { W.shake(8); W.noise(.7, .2, 700); W.tone(880, .5, 'sawtooth', .05, 900); W.tone(1760, .45, 'triangle', .05, -900, .08); }
  }
  // where it is at time t: it starts high, and dives harder and harder
  const whereB = (q) => { const k = Math.min(1, q.t / BEAK.fly), d = q.far * (k * .35 + k * k * .65); return { k, d, x: q.x0 + Math.cos(q.a) * d, y: q.y0 + Math.sin(q.a) * d, h: (k < .7 ? HIGH + 8 - (HIGH - 26) * smooth(k / .7) : 34 - 30 * smooth((k - .7) / .3)) }; };
  const strikeB = (W, q, t, share, more) => W.damage(t, { ...q.m, m: share, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_pheasant', bird: 1, stag: q.m.stag, knock: .1, ...more }, Math.atan2(t.y - q.y0, t.x - q.x0));
  function birds(W, dt) {
    for (let n = BIRDS.length - 1; n >= 0; n--) {
      const q = BIRDS[n]; q.t += dt; const P = whereB(q);
      if (!q.hit) {
        // ice bursts out of the ground under it, taller the farther it gets
        while (q.ice.length * 21 + 26 < P.d) { const i = q.ice.length, d = i * 21 + 26, side = i % 2 ? 1 : -1, off = 7 + rnd(i * 4.1) * 12; q.ice.push({ x: q.x0 + Math.cos(q.a) * d - Math.sin(q.a) * off * side, y: q.y0 + Math.sin(q.a) * d + Math.cos(q.a) * off * side * .7, w: 12 + rnd(i) * 10, h: 20 + i * 4 + rnd(i * 7) * 14, lean: Math.cos(q.a) * .35 + side * .18, at: q.t }); if (near(q, W)) { W.noise(.12, .1, 2400 + i * 200); W.shake(3); } }
        if (q.mine) for (const t of W.targets()) { if (q.done.has(t)) continue; const cs = Math.cos(q.a), sn = Math.sin(q.a), along = (t.x - q.x0) * cs + (t.y - q.y0) * sn, off = Math.abs((t.x - q.x0) * sn - (t.y - q.y0) * cs); if (along < 0 || along > P.d + 20 || off > BEAK.wide + t.r || !W.clear(q.x0, q.y0, t.x, t.y)) continue; q.done.add(t); strikeB(W, q, t, BEAK.path); }
        if (P.k >= 1) {
          q.hit = true; q.at = q.t; q.x = P.x; q.y = P.y;
          if (q.mine) for (const t of W.targets()) if (Math.hypot(t.x - P.x, t.y - P.y) - t.r < BEAK.blast && W.clear(P.x, P.y, t.x, t.y)) strikeB(W, q, t, BEAK.burst, { burst: 1, uid: {} });
          const at = { x: Math.round(P.x), y: Math.round(P.y), t0: performance.now() }; bit('hit', at.x, at.y);
          if (near(q, W)) { add({ kind: 'flash', ...at }); W.shake(14); W.noise(.9, .26, 300); W.noise(.6, .2, 3200); W.tone(48, .7, 'sine', .18, -16); [1318, 1760, 2349, 2637].forEach((f, i) => W.tone(f, .28, 'triangle', .04, 60, i * .06)); }
        }
      } else if (q.t - q.at > 2.2) {
        for (const c of CROWN) bit('break', q.x + c[0], q.y + c[1] - c[3] * .4, c[3]);
        if (near(q, W)) { W.shake(5); W.noise(.4, .18, 3000); }
        BIRDS.splice(n, 1);
      }
    }
  }
  // the glacier it becomes: [across, down, wide, high, lean, when]
  const CROWN = [[-20, -14, 30, 92, -.3, 40], [20, -16, 30, 100, .28, 70], [0, -8, 40, 140, .02, 0], [-46, -2, 26, 64, -.55, 90], [46, -4, 26, 68, .55, 110], [-30, 12, 20, 36, -.45, 130], [30, 13, 20, 38, .45, 150], [0, 18, 22, 28, .05, 170], [-64, 8, 14, 26, -.7, 190], [64, 8, 14, 28, .7, 200]];
  function birdThings(put, ctx, W) {
    for (const q of BIRDS) {
      for (const c of q.ice) { const age = q.t - c.at, fade = q.hit ? Math.max(0, 1 - (q.t - q.at - 1.6) * 2) : 1; if (fade > 0) put(c.y, () => shardUp(ctx, c.x, c.y, c.w, c.h, c.lean, overshoot(age * 1000) * Math.min(1, fade)), q); }
      if (!q.hit) {
        const P = whereB(q), cs = Math.cos(q.a), sn = Math.sin(q.a), flat = Math.abs(cs) > .5;
        // three long bands of frost stream behind it and twist round one another, one from each wing and one from the tail
        const stream = (front) => { for (let j = 0; j < 3; j++) ribbon(ctx, (u) => { const back = (1 - u) * Math.min(270, P.d + 120) + 10, a = u * 7 - q.t * 11 + j * 2.094, r = 12 + 40 * (1 - u); return [P.x - cs * back - sn * Math.cos(a) * r, P.y - sn * back - P.h - (flat ? 8 : 0) + (flat ? Math.cos(a) * r * .8 : cs * Math.cos(a) * r), Math.sin(a) > 0]; }, (6.5 - j) * (front ? .7 : 1.3), front, front ? .8 : .95); };
        put(P.y + 30, () => {
          stream(false);
          for (let i = 1; i < 12; i++) { const d = Math.max(0, P.d - i * 14), x = q.x0 + cs * d, y = q.y0 + sn * d; vapour(ctx, x + Math.sin(i * 2 + q.t * 9) * 10, y - P.h - 6, 30 - i, .7 - i * .055, i, i + q.t * 2); }
          // two great beats, and the wings swept right back for the last of the dive
          const beat = flapAt(q.t * 2.6), tuck = smooth((P.k - .72) / .28);
          drawBird(ctx, P.x, P.y, P.h, { face: q.a, t: q.t, grow: 1, flap: (lag) => beat(lag) * (1 - tuck) + .25 * tuck, wave: waveAt(q.t), pitch: side3(cs) * (.1 + .35 * tuck) });
          // shards and snow torn off it
          for (let i = 0; i < 34; i++) { const u = (q.t * 2.6 + rnd(i * 5.7)) % 1, back = u * 170, x = P.x - cs * back + (rnd(i * 3.3) - .5) * 90, y = P.y - sn * back - P.h + (rnd(i * 8.1) - .5) * 90 + u * u * 40; if (back > P.d + 40) continue; if (i % 3) flake(ctx, x, y, 1.8 * (1 - u) + .5, 1 - u * .5); else chip(ctx, x, y, 7 * (1 - u) + 2, i + q.t * 9); }
        }, q);
      } else {
        const age = (q.t - q.at) * 1000;
        if (age < 550) put(q.y + 40, () => drawBird(ctx, q.x, q.y, 6, { face: q.a, t: q.t, grow: 1, burst: age / 550, flap: () => .4, wave: waveAt(q.t) }), q);
        // and a great whirl of frost goes up round the glacier
        const up = Math.min(1, age / 500), gone = Math.min(1, (1700 - age) / 500);
        if (age < 1700) { put(q.y - 24, () => helix(ctx, q.x, q.y, q.t, 50 + 70 * up, 190 * up, 9, false, gone), q); put(q.y + 36, () => helix(ctx, q.x, q.y, q.t, 50 + 70 * up, 190 * up, 9, true, gone), q); }
        for (const [dx, dy, w, h, lean, when] of CROWN) put(q.y + dy, () => shardUp(ctx, q.x + dx, q.y + dy, w, h, lean, overshoot(age - when), W.crew()), q);
      }
    }
  }
  // the view draws back while the bird is up, so that all of it is seen
  let wide = 1;
  function zoom(Z, W) {
    const p = W.player, casting = p.state === 'attack' && p.move && p.move.clip === 'cast:hie_pheasant' && p.t < p.move.wu, want = casting ? 1 + .2 * smooth(p.t / .5) : BIRDS.some((q) => (!q.hit || q.t - q.at < .9) && near({ x: q.x0, y: q.y0 }, W)) ? 1.2 : 1;
    const casts_ = p.state === 'attack' && p.move && p.move.clip === 'cast:hie_world' && p.t < p.move.wu, big = casts_ || WORLDS.some((q) => hears(q, W) && q.t < WORLD.hold + .9);
    const to = big ? WORLD.view : want;
    wide += Math.max(wide > 1.2 ? -.04 : -.012, Math.min(big ? .04 : .03, to - wide)); Z.v = Math.max(Z.v, Math.round(wide * 32) / 32);
  }
  function birdUnder(ctx, W) {
    // while it is in the air the day goes dark and blue round it, so that the ice shines
    let dusk = 0; const p = W.player; if (p.state === 'attack' && p.move && p.move.clip === 'cast:hie_pheasant' && p.t < p.move.wu) dusk = smooth(p.t / (p.move.wu * .5));
    for (const q of BIRDS) if (near({ x: q.x0, y: q.y0 }, W)) dusk = Math.max(dusk, q.hit ? 1 - smooth((q.t - q.at - .5) / .9) : 1);
    for (const q of CAPS) if (near(q, W)) dusk = Math.max(dusk, smooth(q.t / .25) * .85);
    if (dusk > 0) { ctx.fillStyle = `rgba(6,18,58,${(.46 * dusk).toFixed(3)})`; ctx.fillRect(p.x - 800, p.y - 480, 1600, 960); }
    for (const q of BIRDS) if (q.hit) { const age = (q.t - q.at) * 1000; if (age < 210) { ctx.fillStyle = age < 70 ? 'rgba(235,252,255,.92)' : age < 140 ? 'rgba(8,24,66,.86)' : 'rgba(180,232,250,.5)'; ctx.fillRect(q.x - 700, q.y - 420, 1400, 840); if (age < 140) for (let i = 0; i < 28; i++) { const a = i * .2244 + rnd(i) * .2; streakOut(ctx, q.x, q.y - 20, a, 80 + rnd(i * 5) * 70, 480, age < 70 ? '#1759a8' : '#ffffff', i); } } }
    bitsUnder(ctx, performance.now());
    for (const q of BIRDS) if (!q.hit) { const P = whereB(q); rime(ctx, P.x, P.y, .3, .6); ctx.fillStyle = 'rgba(10,30,60,.28)'; for (let y = -10; y <= 10; y += 2) { const w = even(52 * Math.sqrt(1 - (y * y) / 121)); ctx.fillRect(even(P.x - w), even(P.y + y), w * 2, 2); } }
    for (const q of BIRDS) if (q.hit) { const age = (q.t - q.at) * 1000; wave(ctx, q, age, 130); wave(ctx, q, age - 130, 190); }
  }

  // ================= X awakened, Ice Time Capsule: frost races out and whoever stands there is sealed inside one great crystal, which then bursts =================
  // reach = how far · run = seconds the frost takes · around = who is caught · hold = how long sealed · seal / burst = shares of its damage
  const CAP = { reach: 190, run: .32, around: 40, hold: 2.4, seal: .35, burst: .65 };
  casts.hie_capsule = casts.hie_icetime;
  const capsule = K.move('Ice Time Capsule', 'Frost races out and seals whoever stands there inside one great crystal. Then it bursts.', 'hie_capsule', 460, [.75, .35, .45], 40, 110, 14, { short: 'Time Capsule' });
  const SHELL = [[26, 3], [43, 18], [47, 60], [36, 80], [16, 80], [5, 60], [9, 18]];
  // one great six-sided crystal: the far face dark, the middle one clear so that whoever is inside is seen, hard bright edges, veins, a band of light going round, and cracks before it gives
  // (part 'glaze' is the clear middle face alone, laid on thin so that whoever is inside shows through it)
  function shellArt(shine, crack, part) {
    return pixels(`shell${shine},${crack},${part}`, 52, 84, (x, y) => {
      const d = inShape(SHELL, x + .5, y + .5); if (d < 0) return -1;
      if (part !== 'glaze' && y > 56 && d >= 1.3 && x > 16 && x < 35) return -1; // the foot stays open where they stand
      const clear = d >= 1.3 && x >= 16 && x < 36 && y >= 18;
      if (part === 'glaze') return clear && y <= 72 ? ((x + Math.round(y * .55) + shine * 6) % 36 < 4 ? 7 : y > 52 ? 4 : vnoise(x / 6, y / 9, 2) > .62 ? 6 : 5) : -1;
      if (crack) for (let n = 0; n < crack * 3; n++) { let cx = 14 + rnd(n * 7.1) * 24, cy = 16 + rnd(n * 3.3) * 50; for (let i = 0; i < 9; i++) { if (Math.abs(x - cx) < .8 && Math.abs(y - cy) < .8) return 7; if (Math.abs(x - cx - 1) < .8 && Math.abs(y - cy) < .8) return 1; cx += (rnd(n * 9 + i) - .5) * 5; cy += rnd(n * 5 + i) * 3.4; } }
      if (d < 1.3) return x < 26 ? 7 : 5;
      const face = x < 16 ? 0 : x < 36 ? 1 : 2;
      if (Math.abs(x - 16) < 1 || Math.abs(x - 36) < 1) return 6;
      if (y < 18) return x < 26 ? (y < 10 ? 7 : 6) : (y < 10 ? 6 : 4);
      const gl = (x + Math.round(y * .55) + shine * 6) % 36; if (gl < 3) return 7; if (gl < 5) return 6;
      const v = vnoise(x / 3 + y / 8, y / 6, 9); if (v > .485 && v < .515) return 7;
      if (y > 72 && dith(x, y) < (y - 72) / 9) return vnoise(x / 2, y / 2, 4) > .5 ? 7 : 6;
      if (face === 1) return y > 72 ? 4 : -1;
      return face === 0 ? (vnoise(x / 4, y / 7, 6) > .6 ? 6 : 5) : vnoise(x / 4, y / 7, 8) > .62 ? 4 : 3;
    }, 1);
  }
  const CAPS = [];
  function seal(c, m, mine, W) {
    const lock = mine ? W.player.lock : null; let best = null, far = 1e9;
    for (const t of W.targets()) { const d = Math.hypot(t.x - c.x, t.y - c.y), off = Math.abs(Math.atan2(Math.sin(Math.atan2(t.y - c.y, t.x - c.x) - c.a), Math.cos(Math.atan2(t.y - c.y, t.x - c.x) - c.a))); if (d - t.r > CAP.reach || (off > 1.05 && d > t.r + 14) || !W.clear(c.x, c.y, t.x, t.y)) continue; const rank = t === lock ? -1 : d + off * 30; if (rank < far) { far = rank; best = t; } }
    let tx = best && best.x, ty = best && best.y;
    if (!best) { let d = 0; while (d < CAP.reach * .7 && W.clear(c.x, c.y, c.x + Math.cos(c.a) * (d + 14), c.y + Math.sin(c.a) * (d + 14))) d += 14; tx = c.x + Math.cos(c.a) * d; ty = c.y + Math.sin(c.a) * d; }
    CAPS.push({ x0: c.x, y0: c.y, x: tx, y: ty, t: 0, m, mine, done: false, size: Math.max(1, Math.min(1.5, (best && best.def && best.def.scale) || 1)) });
    if (near(c, W)) { W.noise(.45, .16, 1800); W.noise(.6, .16, 500); W.tone(420, .4, 'triangle', .05, 900); W.shake(4); }
  }
  const inCap = (q, W) => W.targets().filter((t) => Math.hypot(t.x - q.x, t.y - q.y) - t.r < CAP.around && W.clear(q.x, q.y, t.x, t.y));
  const strikeC = (W, q, t, share, more) => W.damage(t, { ...q.m, m: share, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_capsule', stag: q.m.stag, knock: .1, uid: {}, ...more }, Math.atan2(t.y - q.y0, t.x - q.x0));
  function capsules(W, dt) {
    for (let n = CAPS.length - 1; n >= 0; n--) {
      const q = CAPS[n]; q.t += dt;
      if (!q.done && q.t >= CAP.run) {
        q.done = true;
        if (q.mine) for (const t of inCap(q, W)) strikeC(W, q, t, CAP.seal, { capsule: 1 });
        bit('wake', q.x, q.y);
        if (near(q, W)) { add({ kind: 'flash', x: Math.round(q.x), y: Math.round(q.y), t0: performance.now() }); W.shake(9); W.noise(.8, .22, 280); W.tone(56, .6, 'sine', .16, -16); [1318, 1760, 2349, 2637].forEach((f, i) => W.tone(f, .26, 'triangle', .04, 60, i * .06)); }
      }
      const open = CAP.run + CAP.hold;
      if (q.t >= open) {
        if (q.mine) for (const t of inCap(q, W)) strikeC(W, q, t, CAP.burst, { crack: 1 });
        bit('hit', q.x, q.y);
        for (const [dx, dy] of [[-30, -20], [30, -30], [0, -80], [-14, -120], [18, -100]]) bit('break', q.x + dx * q.size, q.y + dy * q.size, dx + dy);
        if (near(q, W)) { add({ kind: 'flash', x: Math.round(q.x), y: Math.round(q.y), t0: performance.now() }); W.shake(14); W.noise(.9, .26, 300); W.noise(.6, .22, 3200); W.tone(1900, .2, 'square', .03, -1300); W.tone(48, .7, 'sine', .18, -16); }
        CAPS.splice(n, 1);
      }
    }
  }
  // the pillars that lean in behind it and the spikes at its foot: [across, down, wide, high, lean, when]
  const CAP_BACK = [[-44, -6, 14, 58, .45, 40], [44, -6, 14, 58, -.45, 70], [-30, -14, 12, 76, .3, 100], [30, -14, 12, 76, -.3, 130]];
  const CAP_FRONT = [[-30, 9, 12, 22, -.45, 60], [30, 9, 12, 24, .45, 90], [-52, 10, 10, 16, -.7, 150], [52, 10, 10, 18, .7, 180]];
  function capThings(put, ctx, W) {
    for (const q of CAPS) {
      if (!q.done) {
        // the frost on its way: ground ice jumping up along the line, smoke at its head
        put(q.y0 + (q.y - q.y0) * .5, () => { const k = Math.min(1, q.t / CAP.run), dx = q.x - q.x0, dy = q.y - q.y0, len = Math.hypot(dx, dy) || 1; for (let d = 18, i = 0; d < len * k; d += 18, i++) shardUp(ctx, q.x0 + dx * d / len, q.y0 + dy * d / len + (i % 2 ? 4 : -3), 10 + (i % 3) * 3, 16 + i * 3, (i % 2 ? .3 : -.2), Math.min(1, (k - d / len) * 4)); vapour(ctx, q.x0 + dx * k, q.y0 + dy * k - 6, 22, 1, 1); for (let i = 0; i < 8; i++) chip(ctx, q.x0 + dx * k + (rnd(i * 3) - .5) * 30, q.y0 + dy * k - rnd(i * 7) * 26, 4 + rnd(i) * 6, i + q.t * 9); }, q);
        continue;
      }
      const age = (q.t - CAP.run) * 1000, left = CAP.run + CAP.hold - q.t, up = Math.min(1, age / 260), s = q.size, shake = left < .45 && Math.floor(q.t * 22) % 2 ? 2 : 0;
      for (const [dx, dy, w, h, lean, when] of CAP_BACK) put(q.y + dy, () => shardUp(ctx, q.x + dx * s, q.y + dy, w * s, h * s, lean, overshoot(age - when), W.crew()), q);
      put(q.y - 24, () => helix(ctx, q.x, q.y, q.t * .6, 58 * s, 130 * s * up, 7, false, Math.min(1, age / 200)), q);
      put(q.y + 1.5, () => {
        const gl = Math.floor(q.t * 9) % 6, br = left < .25 ? 3 : left < .55 ? 2 : left < .95 ? 1 : 0, c = shellArt(gl, br, 'solid'), glaze = shellArt(gl, br, 'glaze'), tall = Math.max(1, Math.round(c.height * up)), w = even(c.width * 2 * s), h = even(tall * 2 * s), was = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled;
        const veil = [...W.crew()].some(([, p]) => p.y < q.y - 4 && p.y > q.y - 170 * s && Math.abs(p.x - q.x) < 56 * s) ? .5 : 1; // never hides a pirate
        ctx.imageSmoothingEnabled = false;
        for (const [art_, a] of [[glaze, .34], [c, .94]]) { ctx.globalAlpha = was * a * veil; ctx.drawImage(art_, 0, 0, c.width, tall, even(q.x - w / 2) + shake, even(q.y + 8 - h), w, h); }
        ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = was;
      }, q);
      for (const [dx, dy, w, h, lean, when] of CAP_FRONT) put(q.y + dy, () => shardUp(ctx, q.x + dx * s, q.y + dy, w * s, h * s, lean, overshoot(age - when)), q);
      put(q.y + 36, () => { for (let i = 0; i < 22; i++) flake(ctx, q.x + (rnd(i) - .5) * 150 * s + Math.sin(q.t * 3 + i) * 5, q.y - ((rnd(i * 3) * 160 + q.t * 22) % 160) * s, 1 + rnd(i * 5) * .9, up); }, q);
    }
    // while the hands gather the cold
    const p = W.player;
    if (p.state === 'attack' && p.move && p.move.clip === 'cast:hie_capsule' && p.t < p.move.wu) put(p.y + 2, () => { const k = Math.min(1, p.t / p.move.wu); for (let i = 0; i < 7; i++) { const a = i * .9 + p.t * 7, r = 40 * (1 - k * .6); vapour(ctx, p.x + Math.cos(a) * r, p.y + 2 + Math.sin(a) * r * .35, 9 + k * 7, .8 * k + .2, i); } for (let i = 0; i < 16; i++) { const u = (p.t * 2.4 + rnd(i * 3.3)) % 1, a = i * 2.4, r = (1 - u) * 80; chip(ctx, p.x + Math.cos(a) * r, p.y - 24 + Math.sin(a) * r * .6, 3 + (i % 3) * 2, a + Math.PI); } }, p);
  }
  function capUnder(ctx) { for (const q of CAPS) if (!q.done) { const k = Math.min(1, q.t / CAP.run), dx = q.x - q.x0, dy = q.y - q.y0, len = Math.hypot(dx, dy) || 1; for (let d = 14; d < len * k; d += 26) rime(ctx, q.x0 + dx * d / len, q.y0 + dy * d / len + 2, .22, .9); } else rime(ctx, q.x, q.y + 2, .7 * Math.min(1, (q.t - CAP.run) * 5), 1); }

  // ================= C awakened, Frozen World: the sea and the land freeze over, a mountain of ice the size of the island bursts up, holds, and shatters (Nick: "island level") =================
  // reach = how far it takes on Dawn Island (the whole of it) · away = elsewhere · spread = seconds for the frost to run out · hold = until it breaks · first = its share when the cold arrives
  const WORLD = { reach: 960, away: 430, spread: .55, rise: .25, hold: 2.9, first: .25, gone: 1.5, view: 2.5 };
  casts.hie_world = casts.hie_iceage;
  const world = K.move('Frozen World', 'The sea and the land freeze over and a mountain of ice the size of the island bursts up. Everyone in sight is frozen, then it shatters.', 'hie_world', 750, [1.1, .4, .6], 60, 130, 60, { short: 'Frozen World' });
  const WORLDS = [];
  // its name, as on a Mega card (Nick): big slanted Japanese lettering, "aisu warudo" (Ice World), slammed on letter by letter in a storm of effects
  const TITLE = { from: 1.13, gap: .055, out: WORLD.hold, gone: .6, cw: 132, ch: 150, step: 93, rise: 11, n: 7, art: new Image() };
  TITLE.art.src = 'fx/ice-world.png';
  const titleBuf = document.createElement('canvas'), letterBuf = document.createElement('canvas');
  // a flat shape filled row by row, so that its edges stay on the pixel grid
  function poly(g, col, P) {
    let lo = 1e9, hi = -1e9; for (const p of P) { lo = Math.min(lo, p[1]); hi = Math.max(hi, p[1]); }
    g.fillStyle = col;
    for (let y = Math.max(0, Math.round(lo)); y < Math.min(g.canvas.height, Math.round(hi)); y++) {
      const xs = []; for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length]; if ((y0 <= y + .5) !== (y1 <= y + .5)) xs.push(x0 + (y + .5 - y0) * (x1 - x0) / (y1 - y0)); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(Math.round(xs[i]), y, Math.max(1, Math.round(xs[i + 1]) - Math.round(xs[i])), 1);
    }
  }
  function gem(g, x, y, r, a, hue) { // a cut shard of ice: outline, lit half, shaded half, a glint
    const C = [['#ffffff', '#86d3f3', '#237fc8'], ['#e9dcff', '#a77bf0', '#4b22a8'], ['#ffffff', '#cdf1fc', '#46a9e2']][hue], at = (u, v) => [x + Math.cos(a) * u - Math.sin(a) * v, y + Math.sin(a) * u + Math.cos(a) * v];
    poly(g, '#050c2c', [at(r + 3, 0), at(r * .2, r * .45 + 2.5), at(-r - 3, 0), at(r * .2, -r * .45 - 2.5)]);
    poly(g, C[1], [at(r, 0), at(r * .2, r * .45), at(-r, 0), at(r * .2, -r * .45)]);
    poly(g, C[2], [at(r, 0), at(r * .2, r * .45), at(-r, 0)]);
    poly(g, C[0], [at(r * .8, -1), at(r * .15, -r * .36), at(-r * .2, -2)]);
  }
  function star(g, x, y, r) { x = Math.round(x); y = Math.round(y); g.fillStyle = '#ffffff'; for (let i = -r; i <= r; i++) { const t = Math.max(1, Math.round((1 - Math.abs(i) / r) * r * .3)); g.fillRect(x + i, y - (t >> 1), 1, t); g.fillRect(x - (t >> 1), y + i, t, 1); } }
  function bolt(g, x0, y0, x1, y1, seed, w) { // broken, forked frost lightning
    let px = x0, py = y0; const n = 11;
    for (let i = 1; i <= n; i++) {
      const k = i / n, x = x0 + (x1 - x0) * k + (i < n ? (rnd(seed + i * 3.3) - .5) * 34 : 0), y = y0 + (y1 - y0) * k + (i < n ? (rnd(seed + i * 7.1) - .5) * 14 : 0);
      for (const [col, t] of [['#46a9e2', w + 3], ['#ffffff', w]]) poly(g, col, [[px - t / 2, py], [px + t / 2, py], [x + t / 2, y], [x - t / 2, y]]);
      if (w > 2 && i % 4 === 2) bolt(g, x, y, x + (rnd(seed + i) - .5) * 180, y + 40 + rnd(seed * i) * 70, seed * 1.7 + i, 1);
      px = x; py = y;
    }
  }
  function title(ctx, W) {
    const q = WORLDS.find((o) => o.t >= TITLE.from && o.t < TITLE.out + TITLE.gone && hears(o, W)); if (!q || !TITLE.art.complete || !TITLE.art.width) return;
    const V = W.view(), GW = Math.ceil(V.w / 2), GH = Math.ceil(V.h / 2);
    if (titleBuf.width !== GW || titleBuf.height !== GH) { titleBuf.width = GW; titleBuf.height = GH; }
    const g = titleBuf.getContext('2d'), a = q.t - TITLE.from, out = Math.max(0, (q.t - TITLE.out) / TITLE.gone), fade = 1 - out, m = GW / 800, big = 1.13;
    const cx = GW / 2, cy = GH * .66, beat = Math.floor(a * 24), R = Math.hypot(GW, GH);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    // rays wheeling out from behind the name, like the foil of a card
    g.globalAlpha = Math.max(0, (.42 - Math.min(.2, a * .25)) * fade);
    for (let i = 0; i < 22; i++) { const t = i * .2856 + a * .45, half = .035 + rnd(i * 2.3) * .05; poly(g, ['#ffffff', '#86d3f3', '#8a4be8', '#cdf1fc'][i % 4], [[cx, cy], [cx + Math.cos(t - half) * R, cy + Math.sin(t - half) * R], [cx + Math.cos(t + half) * R, cy + Math.sin(t + half) * R]]); }
    // speed lines rushing in from the edges, new every beat
    g.globalAlpha = .85 * fade;
    for (let i = 0; i < 46; i++) { const t = rnd(i * 9.7 + beat) * 6.283, r0 = (.3 + rnd(i * 3.1 + beat) * .14) * GW, w = .006 + rnd(i + beat * 2.2) * .008; poly(g, i % 3 ? '#ffffff' : '#86d3f3', [[cx + Math.cos(t) * r0, cy + Math.sin(t) * r0 * .7], [cx + Math.cos(t - w) * R, cy + Math.sin(t - w) * R], [cx + Math.cos(t + w) * R, cy + Math.sin(t + w) * R]]); }
    g.globalAlpha = 1;
    // frost lightning out of the sky onto the summits
    if (out < .3) for (let i = 0; i < 3; i++) { const n = Math.floor(a * 9) * 13 + i * 101; if (rnd(n) > .3) bolt(g, rnd(n + 1) * GW, -8, cx + (rnd(n + 2) - .5) * GW * .7, GH * (.18 + rnd(n + 3) * .34), n, 4); }
    // shards of ice blown out of the name
    for (let i = 0; i < 54; i++) { const t = rnd(i * 4.7) * 6.283, d = a - rnd(i * 2.9) * .5; if (d < 0) continue; const k = (d * (.55 + rnd(i * 8.1) * .7)) % 1.15, r = (60 + k * 430) * m; gem(g, cx + Math.cos(t) * r, cy + Math.sin(t) * r * .62 + k * k * 40 * m, (5 + rnd(i * 6.3) * 13) * m * (.5 + k), t + d * (i % 2 ? 5 : -5), i % 3); }
    // rings of cold from the slam
    for (let j = 0; j < 3; j++) { const k = (a - j * .13) / .5; if (k <= 0 || k >= 1) continue; const r = k * GW * .62, t = (1 - k) * 14; g.globalAlpha = 1 - k; for (let i = 0; i < 40; i++) { const p = i * .15708, p2 = p + .15708; poly(g, j === 1 ? '#8a4be8' : '#ffffff', [[cx + Math.cos(p) * r, cy + Math.sin(p) * r * .45], [cx + Math.cos(p2) * r, cy + Math.sin(p2) * r * .45], [cx + Math.cos(p2) * (r - t), cy + Math.sin(p2) * (r - t) * .45], [cx + Math.cos(p) * (r - t), cy + Math.sin(p) * (r - t) * .45]]); } g.globalAlpha = 1; }
    // the name: each letter drops in huge, flashes white, then shakes; a light sweeps across; at the end it breaks apart
    const { cw, ch, step, rise, n } = TITLE, L = letterBuf.getContext('2d');
    if (letterBuf.width !== cw || letterBuf.height !== ch) { letterBuf.width = cw; letterBuf.height = ch; }
    for (let i = 0; i < n; i++) {
      const d = a - i * TITLE.gap; if (d < 0) continue;
      const k = Math.min(1, d / .11), size = (1 + (1 - k) * (1 - k) * 2.2) * m * big, jolt = d < .34 ? (.34 - d) * 30 : 1;
      const x = cx + (i - (n - 1) / 2) * step * big * m + Math.round((rnd(beat * 7 + i) - .5) * jolt) * m, y = cy - (i - (n - 1) / 2) * rise * big * m + Math.round((rnd(beat * 11 + i) - .5) * jolt) * m + Math.sin(a * 7 - i * .8) * 3 * m;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, cw, ch); L.drawImage(TITLE.art, i * cw, 0, cw, ch, 0, 0, cw, ch);
      L.globalCompositeOperation = 'source-atop';
      const sweep = ((a * 1.5) % 1) * 1300 - 200 - i * step;
      L.fillStyle = 'rgba(255,255,255,.75)'; for (let yy = 0; yy < ch; yy++) { L.fillRect(Math.round(sweep - yy * .6), yy, 16, 1); L.fillRect(Math.round(sweep - yy * .6) + 24, yy, 5, 1); }
      if (d >= .11 && d < .2) { L.fillStyle = '#ffffff'; L.fillRect(0, 0, cw, ch); }
      if (!out) g.drawImage(letterBuf, Math.round(x - cw * size / 2), Math.round(y - ch * size / 2), Math.round(cw * size), Math.round(ch * size));
      else for (let p = 0; p < 6; p++) { // six pieces of the letter, thrown off
        const sx = (p % 2) * (cw / 2), sy = Math.floor(p / 2) * (ch / 3), t = Math.atan2(sy + ch / 6 - ch / 2, sx + cw / 4 - cw / 2) + (rnd(i * 7 + p) - .5), v = (120 + rnd(i * 3 + p * 5) * 340) * m;
        g.save(); g.globalAlpha = fade; g.translate(x + (sx + cw / 4 - cw / 2) * size + Math.cos(t) * v * out, y + (sy + ch / 6 - ch / 2) * size + Math.sin(t) * v * out + 160 * m * out * out); g.rotate((rnd(i + p * 9) - .5) * 5 * out); g.drawImage(letterBuf, sx, sy, cw / 2, ch / 3, -cw * size / 4, -ch * size / 6, cw * size / 2, ch * size / 3); g.restore();
      }
    }
    // glints on the letters and all over, and a driving snow across everything
    for (let i = 0; i < 16; i++) { const t = (a * 2.6 + rnd(i * 5.1)) % 1, s0 = Math.floor(a * 2.6 + rnd(i * 5.1)) * 31 + i; if (a < .4) break; star(g, cx + (rnd(s0) - .5) * step * n * m, cy + (rnd(s0 + 1) - .5) * 120 * m - (rnd(s0) - .5) * rise * n * m, Math.round(Math.sin(t * 3.1416) * (6 + rnd(s0 + 2) * 12) * m * fade)); }
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 150; i++) { const x = ((rnd(i) * GW + a * (420 + rnd(i * 3) * 400)) % (GW + 60)) - 30, y = ((rnd(i * 7) * GH + a * (150 + rnd(i * 5) * 160)) % (GH + 40)) - 20, len = 2 + Math.floor(rnd(i * 11) * 9); g.globalAlpha = .8 * fade; for (let j = 0; j < len; j++) g.fillRect(Math.round(x + j * 2), Math.round(y + j), 2, 1); }
    g.globalAlpha = 1;
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(titleBuf, V.x, V.y, GW * 2, GH * 2); ctx.restore();
  }
  // the peaks, far to near: foot from the middle (dx, dy), wide, high, lean, all in world units, and when each breaks out
  const PEAKS_W = [[300, 268, 74, 150, -.3, .62], [548, 262, 82, 170, .28, .56], [356, 276, 88, 210, -.14, .66], [486, 282, 96, 236, .13, .72], [420, 286, 150, 284, .01, .88], [262, 290, 48, 86, -.55, .48], [590, 286, 52, 92, .55, .44], [372, 300, 70, 118, -.22, .4], [470, 304, 74, 126, .2, .36], [420, 312, 58, 96, 0, .3],
    [250, 300, 34, 44, -.8, .08], [286, 318, 46, 70, -.4, .14], [322, 324, 30, 40, -.6, .02], [346, 332, 58, 86, -.16, .2], [398, 336, 36, 48, .1, .05], [428, 340, 66, 66, -.04, .24], [470, 332, 32, 52, .3, .11], [506, 330, 56, 92, .18, .18], [548, 318, 34, 46, .55, .04], [586, 304, 44, 62, .7, .1], [378, 346, 24, 30, -.3, 0], [456, 350, 26, 28, .2, .06]]
    .map(([x, y, w, h, lean, when], i) => ({ dx: (x - 420) * 2, dy: (y - 238) * 2, w, h, lean, when, seed: i < 10 ? 11 + i * 12 : 100 + i * 7 }));
  // one peak of real glacier ice (Nick: "more realistic ice"): a broken outline, sharp ridges with a lit side and a shaded side, long flutes down the faces,
  // old layers showing through, crevasses with a bright lip, snow lying on the head and dripping down, deep blue inside and pale where the light comes through at the edges
  function peakArt(c) {
    const big = c.h > 90, W = Math.ceil(c.w * 1.45 + Math.abs(c.lean) * c.h) + 8, H = c.h + 10, mid = W / 2 - c.lean * c.h * .5, foot = c.h + 4, R = (i) => rnd(c.seed * 7.31 + i * 3.17);
    // the outline: up the left side in steps and notches, over two or three summits, down the right
    const P = [], at = (u, f) => [mid + u * c.w + c.lean * f * c.h, foot - f * c.h];
    const L = [[-.62, 0], [-.54, .14], [-.5 - R(1) * .08, .26], [-.38, .33], [-.4, .47 + R(2) * .08], [-.27, .6], [-.29, .7], [-.16, .82 + R(3) * .06]], T = [[-.05, 1], [.06, .86 + R(4) * .05], [.14, .93 - R(5) * .08], [.21, .78]], D = [[.34, .68 + R(6) * .08], [.3, .55], [.45, .42 + R(7) * .06], [.46, .27], [.57, .17], [.62, 0]];
    for (const [u, f] of [...L, ...T, ...D]) P.push(at(u + (R(P.length + 11) - .5) * .05, f));
    // the ridges run from the summits to the foot: [u at the head, height of the head, u at the foot]
    const ridges = [[-.16, .8, -.34], [-.05, 1, .02 + (R(8) - .5) * .2], [.14, .92, .34]];
    const ridgeU = (i, f) => { const [u0, f0, u1] = ridges[i], k = Math.max(0, Math.min(1, (f0 - f) / f0)); return u0 + (u1 - u0) * k + (vnoise(f * 11, i * 9, c.seed) - .5) * .13 * Math.min(1, k * 3 + .2) + (vnoise(f * 37, i * 5, c.seed + 2) - .5) * .045; };
    const cracks = Array.from({ length: big ? 5 : 2 }, (_, i) => ({ f: .16 + R(20 + i) * .56, u: -.3 + R(30 + i) * .6, len: .14 + R(40 + i) * .22, slope: (R(50 + i) - .5) * .5 }));
    const cut = (x) => foot - vnoise(x / 6, c.seed, 41) * c.h * .1 - vnoise(x / 2.2, c.seed, 42) * 4;
    const img = pixels(`ice${c.seed}`, W, H, (x, y) => {
      if (y > cut(x)) return -1;
      const d = inShape(P, x + .5, y + .5); if (d < 0) return -1;
      const f = (foot - y) / c.h, u = (x + .5 - mid - c.lean * f * c.h) / c.w;
      let face = 0, near1 = 9, side = 0;
      for (let i = 0; i < 3; i++) { if (f > ridges[i][1] + .02) continue; const e = (u - ridgeU(i, f)) * c.w; if (e > 0) face = i + 1; if (Math.abs(e) < Math.abs(near1 === 9 ? 1e9 : near1)) { near1 = e; side = i; } }
      // the light comes from the left: each face its own depth of blue
      let v = [5.7, 4.3, 3.2, 2][face];
      if (face === 0 && u > -.2) v -= .5;
      v += (f - .5) * 1.5; // paler towards the head
      // flutes worn down the faces
      const flute = vnoise((u * c.w - f * c.h * .1 * (face - 1.5)) / 3.4, f * c.h / 26, c.seed + 4), fine = vnoise(u * c.w / 1.7, f * c.h / 11, c.seed + 5);
      v += (flute - .5) * 2.5 + (fine - .5) * .8;
      // old layers in the ice
      const band = Math.sin(f * c.h / 5.5 + vnoise(u * 3, f * 4, c.seed + 6) * 5); if (band > .9) v += .7; else if (band < -.93) v -= .7;
      // a sharp edge on each ridge: bright on the lit side, a deep shadow just past it
      if (near1 !== 9) { if (near1 <= 0 && near1 > -1.3) v = side === 2 ? 5 : 7; else if (near1 > 0 && near1 < 2.6 + (1 - f) * 2) v -= 1.5 - near1 * .25; }
      // light through the thin edges, and the deep heart of it
      if (d < 4 && face < 3) v += (4 - d) * .34; if (d > c.w * .16 && f < .5) v -= .7;
      for (const k of cracks) { const q = (u - k.u) / k.len; if (q < 0 || q > 1) continue; const cy = k.f + q * k.slope * k.len + (vnoise(q * 9, k.f * 30, c.seed + 9) - .5) * .05, e = (cy - f) * c.h, thick = Math.sin(q * 3.1416) * (big ? 3.4 : 2); if (e > 0 && e < thick) v = e < thick * .5 ? .8 : 1.8; else if (e <= 0 && e > -1.2 && q > .25 && q < .75) v = Math.min(7, v + 1.6); }
      // snow lies on the head and the shoulders, and runs down the flutes
      const line = .83 - vnoise(u * c.w / 5, 3, c.seed + 7) * .2 - Math.pow(vnoise(u * c.w / 2.3, 7, c.seed + 8), 3) * .24;
      const ledge = (f > .3 && f < .7 && vnoise(u * c.w / 9, f * c.h / 3.2, c.seed + 10) > .74 && d < c.w * .2);
      if (f > line || ledge) v = face === 0 ? (flute > .34 ? 7 : 6) : face === 1 ? (flute > .5 ? 7 : 6) : face === 2 ? (flute > .55 ? 6 : 5) : flute > .6 ? 5 : 4;
      // where it meets the ground: pale with frost
      if (f < .09) v += (.09 - f) * 34;
      if (hash(x, y, c.seed) > .995 && face < 2) v = 7;
      return Math.max(1, Math.min(7, Math.floor(v + .5 + (dith(x, y) - .5) * .75)));
    }, 1);
    img.foot = mid; return img;
  }
  // the whole place frozen over, painted once where it is called: the sea in broken plates, the land under frost that lets it show
  function worldSheet(q, W) {
    const gw = q.dawn ? 830 : 520, gh = q.dawn ? 500 : 320, X = q.x - gw, Y = q.y - gh, P = W.place(), L = window.PLACES;
    const wet = (x, y) => L.cell(P, x, y) < 0 || !!L.tile(P, x, y).water;
    const seeds = new Map(), seed = (i, j) => { const k = i * 4096 + j; let v = seeds.get(k); if (!v) seeds.set(k, (v = [i * 26 + rnd(i * 7.1 + j * 3.3) * 22, j * 26 + rnd(i * 1.7 + j * 9.9) * 22, rnd(i + j * 71)])); return v; };
    const c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d'), img = g.createImageData(gw, gh), d = img.data;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const wx = X + x * 2, wy = Y + y * 2, sea = wet(wx + (vnoise(x / 5, y / 5, 31) - .5) * 26, wy + (vnoise(x / 5, y / 5, 32) - .5) * 26); let t, a;
      if (sea) {
        const u = x + vnoise(x / 9, y / 9, 3) * 6, v = y + vnoise(x / 9, y / 9, 4) * 6, I = Math.floor(u / 26), J = Math.floor(v / 26); let near1 = 1e9, near2 = 1e9, tone = 0;
        for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const s = seed(i, j), e = Math.hypot(u - s[0], v - s[1]); if (e < near1) { near2 = near1; near1 = e; tone = s[2]; } else if (e < near2) near2 = e; }
        t = near2 - near1 < 1.3 ? 4 : near2 - near1 < 2.6 ? 2 : tone > .66 ? 2 : tone > .3 ? 1 : 2; a = 248;
      } else {
        const n = vnoise(x / 13, y / 9, 12), m = vnoise(x / 3, y / 3, 6);
        t = m > .87 ? 7 : n > .6 ? 6 : n > .3 ? 5 : 4; a = t === 7 ? 235 : dith(x, y) < .5 ? 215 : 165;
      }
      const o = (y * gw + x) * 4; d[o] = PRGB[t][0]; d[o + 1] = PRGB[t][1]; d[o + 2] = PRGB[t][2]; d[o + 3] = a;
    }
    g.putImageData(img, 0, 0); return { img: c, x: X, y: Y };
  }
  function freezeWorld(c, m, mine, W) {
    const P = W.place(), dawn = !!P && P.id === 'dawn', L = window.PLACES;
    const x = dawn ? P.w * L.TS / 2 : c.x, y = dawn ? P.h * L.TS / 2 : c.y - 30;
    const q = { x: Math.round(x / 2) * 2, y: Math.round(y / 2) * 2, x0: c.x, y0: c.y, dawn, m, mine, t: 0, done: new Set(), broke: false, reach: dawn ? WORLD.reach : WORLD.away, size: dawn ? 1 : .55 };
    WORLDS.push(q);
    if (hears(q, W)) { W.shake(12); W.noise(1.4, .22, 200); W.noise(.9, .16, 1400); W.tone(44, 1.1, 'sine', .18, -12); [523, 659, 880, 1175, 1568].forEach((f, i) => W.tone(f, .4, 'triangle', .035, 90, i * .1)); }
  }
  const hears = (q, W) => Math.hypot(q.x0 - W.player.x, q.y0 - W.player.y) < 1000;
  const strikeW = (W, q, t, share, more) => W.damage(t, { ...q.m, m: share, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_world', stag: q.m.stag, knock: .1, uid: {}, ...more }, Math.atan2(t.y - q.y0, t.x - q.x0));
  const takes = (q, t, R, W) => Math.hypot(t.x - q.x0, t.y - q.y0) - t.r <= R && (q.dawn || W.clear(q.x0, q.y0, t.x, t.y));
  function worlds(W, dt) {
    for (let n = WORLDS.length - 1; n >= 0; n--) {
      const q = WORLDS[n]; q.t += dt;
      if (q.mine && !q.broke) { const R = q.reach * Math.min(1, q.t / WORLD.spread); for (const t of W.targets()) if (!q.done.has(t) && takes(q, t, R, W)) { q.done.add(t); strikeW(W, q, t, WORLD.first, { world: 1 }); } }
      for (const [at, k] of [[.4, 6], [.6, 7], [.8, 8], [1.1, 10]]) if (q.t >= at && !(q.beat >= at)) { q.beat = at; if (hears(q, W)) { W.shake(k); W.noise(.3, .13, 1800 + k * 160); W.tone(48 + k * 4, .3, 'sine', .12, -16); } }
      if (!q.broke && q.t >= WORLD.hold) {
        q.broke = true;
        if (q.mine) for (const t of q.done) if (t.alive !== false && W.targets().includes(t)) strikeW(W, q, t, 1 - WORLD.first, { crack: 1 });
        for (let i = 0; i < 10; i++) { const c = PEAKS_W[i]; bit('break', q.x + c.dx * q.size, q.y + (c.dy - c.h) * q.size, i * 13 + 3); }
        if (hears(q, W)) { W.shake(16); W.noise(.9, .24, 2800); W.noise(1.1, .2, 320); W.tone(1900, .3, 'square', .035, -1500); W.tone(52, .9, 'sine', .18, -20); }
      }
      if (q.t >= WORLD.hold + WORLD.gone) WORLDS.splice(n, 1);
    }
  }
  const fadeW = (q) => (q.broke ? Math.max(0, 1 - (q.t - WORLD.hold - .4) / (WORLD.gone - .4)) : 1);
  function worldUnder(ctx) {
    for (const q of WORLDS) {
      const S = q.sheet; if (!S) continue;
      const k = Math.min(1, q.t / WORLD.spread), R = 40 + (1 - (1 - k) * (1 - k)) * (q.dawn ? 1300 : 640), was = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled;
      ctx.save(); if (k < 1) { ctx.beginPath(); for (let i = 0; i <= 72; i++) { const a = i * .08727, r = R * (1 + (rnd((i % 72) * 3.7) - .5) * .16); ctx.lineTo(q.x0 + Math.cos(a) * r, q.y0 + Math.sin(a) * r * .7); } ctx.clip(); }
      ctx.imageSmoothingEnabled = false; ctx.globalAlpha = was * Math.min(1, fadeW(q) * 1.3); ctx.drawImage(S.img, S.x, S.y, S.img.width * 2, S.img.height * 2);
      ctx.restore(); ctx.globalAlpha = was; ctx.imageSmoothingEnabled = sm;
      if (k < 1) wave(ctx, { x: q.x0, y: q.y0 }, k * 459, q.dawn ? 1100 : 500);
    }
  }
  function peak(ctx, q, c, W) {
    const up = overshoot((q.t - WORLD.rise - c.when) * 1000 * .45); if (up <= .02) return;
    const img = c.img || (c.img = peakArt(c)), s = q.size, x = q.x + c.dx * s, y = q.y + c.dy * s, tall = Math.max(1, Math.round(img.height * Math.min(1, up))), h = tall * 2 * s;
    const hides = (p) => p.y < y - 2 && p.y > y - h && Math.abs(p.x - x - c.lean * (y - p.y)) < c.w * s + 8;
    const was = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled, shake = q.t > WORLD.hold - .4 && Math.floor(q.t * 24) % 2 ? 2 : 0;
    ctx.globalAlpha = was * ([...W.crew()].some(([, p]) => hides(p)) ? .82 : 1);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(img, 0, 0, img.width, tall, even(x - img.foot * 2 * s) + shake, even(y + 6 - h), even(img.width * 2 * s), even(h));
    // cracks of light before it gives
    if (q.t > WORLD.hold - .6 && c.h > 80) { ctx.fillStyle = PAL[7]; for (let n = 0; n < 2; n++) { let cx = x + (rnd(c.seed + n) - .5) * c.w * s, cy = y - h * (.2 + rnd(c.seed * 3 + n) * .5); for (let i = 0; i < 22 * Math.min(1, (q.t - WORLD.hold + .6) / .5); i++) { ctx.fillRect(even(cx), even(cy), 2, 4); cx += rnd(c.seed * 9 + i + n) > .5 ? 4 : -4; cy -= 4; } } }
    ctx.imageSmoothingEnabled = sm; ctx.globalAlpha = was;
  }
  function worldThings(put, ctx, W) {
    for (const q of WORLDS) {
      if (q.t > WORLD.hold + .14) continue;
      const s = q.size;
      for (const c of PEAKS_W) put(q.y + c.dy * s, () => peak(ctx, q, c, W), q);
      // cold round its foot and snow over everything
      const breath = Math.min(1, Math.max(0, (q.t - .5) * 2));
      for (let i = 0; i < 40; i++) { const a = i / 40 * 6.283; if (Math.sin(a) < -.2) continue; const y = q.y + (168 + Math.sin(a) * 60 + rnd(i * 3) * 14) * s; put(y, () => vapour(ctx, q.x + Math.cos(a + q.t * .1) * (360 + rnd(i) * 60) * s, y, 40, breath, i), q); }
      put(q.y + 400, () => { for (let i = 0; i < 260; i++) flake(ctx, q.x + ((rnd(i) * 1500 + q.t * (60 + rnd(i * 2) * 90)) % 1500 - 750) * (q.dawn ? 1 : .6), q.y + ((rnd(i * 3) * 900 + q.t * 80) % 900 - 450) * (q.dawn ? 1 : .6), 1 + rnd(i * 5), breath); }, q);
    }
    // the cold gathering while the hands go down
    const p = W.player;
    if (p.state === 'attack' && p.move && p.move.clip === 'cast:hie_world' && p.t < p.move.wu) put(p.y + 2, () => { const k = Math.min(1, p.t / p.move.wu); helix(ctx, p.x, p.y, p.t, 48 - k * 18, 80 * k + 10, 10, true, 1); for (let i = 0; i < 26; i++) { const u = (p.t * 1.6 + rnd(i * 3.3)) % 1, a = i * 2.4, r = (1 - u) * 190; chip(ctx, p.x + Math.cos(a) * r, p.y - 24 + Math.sin(a) * r * .6, 4 + (i % 3) * 3, a + Math.PI); } }, p);
  }
  // the mountain comes down: every peak breaks across into pieces that fly apart and drop
  function fall(ctx, q) {
    const k = Math.min(1, (q.t - WORLD.hold - .14) / (WORLD.gone - .14)), s = q.size, was = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled;
    ctx.imageSmoothingEnabled = false; ctx.globalAlpha = was * Math.min(1, (1 - k) * 1.7);
    for (const c of PEAKS_W) {
      const img = c.img || (c.img = peakArt(c)), n = c.h > 100 ? 5 : c.h > 50 ? 3 : 2, x = q.x + c.dx * s, y = q.y + c.dy * s;
      for (let i = 0; i < n; i++) {
        const r0 = Math.round(img.height * i / n), rows = Math.round(img.height * (i + 1) / n) - r0, side = (i % 2 ? 1 : -1) * (.5 + rnd(c.seed + i)), out = c.dx * .5 + side * 60;
        const px = x - img.foot * 2 * s + out * k * s, py = y + 6 - (img.height - r0) * 2 * s - (40 + rnd(c.seed * 3 + i) * 90) * k * s + (110 + (n - i) * 90) * k * k * s;
        ctx.save(); ctx.translate(even(px + img.width * s), even(py + rows * s)); ctx.rotate(side * k * .7); ctx.drawImage(img, 0, r0, img.width, rows, -img.width * s, -rows * s, img.width * 2 * s, rows * 2 * s); ctx.restore();
      }
    }
    ctx.globalAlpha = was; ctx.imageSmoothingEnabled = sm;
  }
  // the moment it bursts and the moment it erupts: hard stills
  function worldOver(ctx, W) {
    for (const q of WORLDS) {
      if (!hears(q, W)) continue;
      const at = q.t >= WORLD.hold ? (q.t - WORLD.hold) * 1000 : (q.t - 1.13) * 1000;
      if (at >= 0 && at < 210) { ctx.fillStyle = at < 70 ? 'rgba(235,252,255,.9)' : at < 140 ? 'rgba(8,24,66,.82)' : 'rgba(180,232,250,.45)'; ctx.fillRect(q.x - 1000, q.y - 640, 2000, 1280); if (at < 140) for (let i = 0; i < 44; i++) streakOut(ctx, q.x, q.y, i * .1428 + rnd(i) * .1, 200 + rnd(i * 5) * 170, 1100, at < 70 ? '#1759a8' : '#ffffff', i); }
      if (q.t > WORLD.hold + .14) { fall(ctx, q); const k = Math.min(1, (q.t - WORLD.hold) / WORLD.gone); wave(ctx, { x: q.x, y: q.y }, k * 1.6 * 459, q.dawn ? 800 : 420); for (let i = 0; i < 70; i++) { const c = PEAKS_W[i % 22], a = rnd(i * 4.1) * 6.283, v = (40 + rnd(i * 5.9) * 220) * q.size; chip(ctx, q.x + c.dx * q.size + Math.cos(a) * v * k, q.y + (c.dy - c.h * (.3 + rnd(i) * 1.2)) * q.size + Math.sin(a) * v * .5 * k + 340 * k * k, (8 + rnd(i * 7) * 12) * (1 - k * .6), a + k * (i % 2 ? 8 : -8)); } }
    }
  }

  // ---- being awake: the ground freezes under you, the air is cold round you ----
  const TRAIL = [];
  const awakeOf = (q, me) => (q === me ? q.awake > 0 : !!(q.fk && q.fk[0]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const max = (window.COMBAT.FRUITS.hie.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Ice mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    add({ kind: 'flash', x: Math.round(p.x), y: Math.round(p.y), t0: performance.now() }); bit('wake', Math.round(p.x), Math.round(p.y));
    W.floater(p.x, p.y - 70, 'AWAKENING', '#d6fbf4', true); W.shake(10); W.noise(1, .22, 260); W.tone(60, .7, 'sine', .15, -18); [880, 1175, 1568, 2093].forEach((f, i) => W.tone(f, .3, 'triangle', .04, 80, i * .08));
    return true;
  }
  function awakeTick(p, dt) {
    if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = Math.max(0, (p.awakeCd || 0) - dt);
  }
  function trail(W) {
    const now = performance.now();
    for (let i = TRAIL.length - 1; i >= 0; i--) if (now - TRAIL[i].born > 2600) TRAIL.splice(i, 1);
    for (const [id, q] of W.crew()) if (q.fruit === 'hie' && q.state !== 'dead' && awakeOf(q, W.player)) { const last = TRAIL.findLast((f) => f.id === id); if (!last || Math.hypot(q.x - last.x, q.y - last.y) > 22 || now - last.born > 900) TRAIL.push({ id, x: q.x, y: q.y, born: now }); }
  }
  function awakeUnder(ctx, now) { for (const f of TRAIL) { const age = now - f.born; rime(ctx, f.x, f.y + 2, Math.min(.3, .1 + age / 600), Math.min(.8, (2600 - age) / 700)); } }
  function awakeThings(put, ctx, W) {
    const now = performance.now(), ring = (q, i) => now / 600 + i * 1.2566;
    for (const [, q] of W.crew()) if (q.fruit === 'hie' && q.state !== 'dead' && awakeOf(q, W.player)) {
      put(q.y + 1, () => { const t = now / 1000; for (let i = 0; i < 9; i++) { const u = (t * .6 + i / 9) % 1, a = i * .9 + t * 1.3; vapour(ctx, q.x + Math.cos(a) * (14 + u * 14), q.y - 1 + Math.sin(a) * 5 - u * 10, 7 + u * 9, .65 * Math.sin(u * Math.PI), i, a); } for (let i = 0; i < 5; i++) { const a = ring(q, i); if (Math.sin(a) < 0) chip(ctx, q.x + Math.cos(a) * 24, q.y - 32 + Math.sin(a) * 9, 4.5, -1.57 + Math.cos(a) * .3); } }, q);
      put(q.y + 2, () => { for (let i = 0; i < 5; i++) { const a = ring(q, i); if (Math.sin(a) >= 0) chip(ctx, q.x + Math.cos(a) * 24, q.y - 20 + Math.sin(a) * 9, 4.5, -1.57 + Math.cos(a) * .3); } for (let i = 0; i < 12; i++) { const u = (now / 1400 + rnd(i * 3.7)) % 1, side = i % 2 ? 1 : -1; flake(ctx, q.x + side * (13 + rnd(i * 9.1) * 22) + Math.sin(now / 250 + i) * 3, q.y - 52 + u * 50, .9, Math.sin(u * Math.PI)); } }, q);
    }
    bitsThings(put, ctx, now);
  }

  // ================= sounds =================
  const near = (q, W) => Math.hypot(q.x - W.player.x, q.y - W.player.y) < 340;
  const swingSound = (n, W) => { W.noise(.09 + n * .02, .07, 3800 - n * 500); W.tone(1500 - n * 220, .07, 'triangle', .035, -500); };
  const hitSound = (n, W) => { W.tone(2100 - n * 180, .09, 'square', .03, -900); W.noise(.07, .1, 5200); if (n === 3) { W.noise(.35, .2, 2600); W.noise(.3, .14, 500); [1568, 1175, 880].forEach((f, i) => W.tone(f, .22, 'triangle', .05, -60, i * .05)); W.tone(70, .3, 'sine', .14, -20); } };
  function spark(q, W) { if (!add({ kind: 'hit', x: q.x, y: q.y, n: q.n, t0: performance.now() })) return false; if (near(q, W)) hitSound(q.n, W); return true; }

  K.add({
    id: 'hie',
    fruit: {
      name: 'Hie Hie no Mi', type: 'Logia', rarity: 'epic', special: 1.15, color: '#aef2e2', dark: '#3b5f93', role: 'Ice and control', moves: [partisan, iceTime, iceAge], awake: [beak, capsule, world],
      passive: 'The sea freezes under your feet, so you can walk on it. Enemies who come close move slower.', desc: 'A pale fruit covered in hoarfrost that never melts.',
    },
    icons: { fruit_hie: window.PX && window.PX.ICONS.fruit },
    casts,
    status: { hie_chill: { slow: Z.slow, max: Z.chill, draw: chill }, hie_freeze: { hold: true, max: X.hold, draw: block }, hie_age: { hold: true, max: AGE.hold, draw: block }, hie_seal: { hold: true, max: CAP.hold, draw: () => {} }, hie_world: { hold: true, max: WORLD.hold, draw: block }, hie_frost: { slow: NEAR.slow, max: .6, draw: frosted } },
    floor: water,
    cast: (F, move, c, mine, W) => { if (move.cast === 'hie_partisan') loose(c, move, mine); else if (move.cast === 'hie_icetime') freeze(c, move, mine, W); else if (move.cast === 'hie_iceage') age(c, move, mine, W); else if (move.cast === 'hie_pheasant') launch(c, move, mine, W); else if (move.cast === 'hie_capsule') seal(c, move, mine, W); else if (move.cast === 'hie_world') freezeWorld(c, move, mine, W); else return false; return true; },
    sound: () => true,
    world: (W, dt) => { fly(W, dt); waves(W, dt); ages(W, dt); passives(W, dt); birds(W, dt); capsules(W, dt); worlds(W, dt); for (const q of WORLDS) if (!q.sheet && hears(q, W)) q.sheet = worldSheet(q, W); trail(W); },
    zoom, gear: wake, fine: (ctx, now, W) => title(ctx, W), pack: (p) => [p.awake > 0 ? 1 : 0],
    hud: (p, F, W) => { const max = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < max && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    things: (add, ctx, now, W) => { birdThings(add, ctx, W); capThings(add, ctx, W); worldThings(add, ctx, W); awakeThings(add, ctx, W); for (const e of W.enemies()) if (e.hieIce && e.alive) { const age = performance.now() - e.hieIce.born, size = (e.def && e.def.scale) || 1; e.hieIce.veil = W.crew().some(([, q]) => Math.abs(q.x - e.x) < ((e.r || 7) + 30) * size && q.y - e.y < 8 && e.y - q.y < 40); if (e.marks && (e.marks.hie_age || e.marks.hie_world)) continue; add(e.y - 7, () => glacier(ctx, e, BACK, age, W.crew()), e); add(e.y + 9, () => glacier(ctx, e, FRONT, age, W.crew()), e); } for (const q of FX) { const age = Math.max(0, now - q.t0); if (q.kind === 'path') crest(add, ctx, q, age, W.crew()); else if (q.kind === 'ring' && age < LIFE.ring) { add(q.y - 8, () => stockade(ctx, q.x, q.y, false, 1, 1 - age / LIFE.ring), q); add(q.y + 14, () => stockade(ctx, q.x, q.y, true, 1, 1 - age / LIFE.ring), q); } }  for (const q of FX) if (q.kind === 'age') peaks(add, ctx, q, Math.max(0, now - q.t0), [...W.crew(), ...W.enemies().map((e) => [0, e])]); for (const q of SPEARS) add(!q.stuck && q.gone < 90 ? Math.min(q.y, q.py - 1) : q.y, () => flying(ctx, q), q); for (const q of FX) if (q.kind === 'spikes') { const k = Math.max(0, now - q.t0) / LIFE.spikes; if (k < 1) { add(q.y - 6, () => spikes(ctx, q, k, false), q); add(q.y + 8, () => spikes(ctx, q, k, true), q); } } },
    // bare hands: the four punches of the fruit. A weapon keeps its own combo, numbers and reach, and the ice grows on it
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'hie' + (n + 1), mv: M1[n] }; },
    // the hammer turns to the enemy who has been pushed or has slipped to one side, so that the last blow lands (not with a lock: then you already face your enemy)
    tick: (p, dt, W) => { awakeTick(p, dt); const z = p.state === 'attack' && p.move && p.move.clip === 'cast:hie_partisan' && p.t < p.move.wu ? p.move : null; if (z) { const n = Math.min(3, Math.floor(p.t / .07) + 1); if (n > (z.formed || 0)) { z.formed = n; W.tone(1500 + n * 240, .1, 'triangle', .035, 200); W.noise(.05, .04, 6000); } } if (p.state === 'attack' && p.move && p.move.clip === 'cast:hie4' && p.t < p.move.wu && !p.lock) { let best = null, far = 52; for (const e of W.targets()) { const d = Math.hypot(e.x - p.x, e.y - p.y), off = Math.atan2(Math.sin(Math.atan2(e.y - p.y, e.x - p.x) - p.face), Math.cos(Math.atan2(e.y - p.y, e.x - p.x) - p.face)); if (d < far && Math.abs(off) < 1.75) { far = d; best = e; } } if (best) p.face = Math.atan2(best.y - p.y, best.x - p.x); } const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.hieSwung && p.t >= m.wu * .8) { m.hieSwung = 1; swingSound(n, W); } },
    hit: (t, m, ang, dmg, W) => { if (m.world) return { k: 'hie_world', time: WORLD.hold - .2 }; if (m.capsule) return { k: 'hie_seal', time: CAP.hold }; if (m.crack) return; if (m.bird) return { k: 'hie_age', time: AGE.hold }; if (m.spear) return { k: 'hie_chill', time: Z.chill }; if (m.age) return { k: 'hie_age', time: AGE.hold }; if (m.freeze) return { k: 'hie_freeze', time: X.hold }; const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return; const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n }; if (!spark(q, W)) return; if (W.keeps()) W.send('hie', 'spark', q); else W.request('hie', 'spark', q); },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('hie', 'spark', q); },
    body,
    under: (ctx, now, W) => { floes(ctx, now); worldUnder(ctx); awakeUnder(ctx, now); birdUnder(ctx, W); capUnder(ctx); for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'age') field(ctx, q, Math.max(0, now - q.t0)); else if (q.kind === 'path') scar(ctx, q, Math.max(0, now - q.t0)); else if (q.kind === 'sheet') { const k = Math.max(0, now - q.t0) / LIFE.sheet; ground(ctx, q.x, q.y, Math.min(1.15, .35 + k * 9), Math.min(.85, (1 - k) * 3)); } else if (q.kind === 'shatter' || q.kind === 'spikes') frost(ctx, q, Math.max(0, now - q.t0) / LIFE[q.kind]); },
    over: (ctx, now, W) => { worldOver(ctx, W); for (const q of FX) { const k = Math.max(0, now - q.t0) / LIFE[q.kind]; if (k >= 1) continue; if (q.kind === 'spikes' || q.kind === 'path' || q.kind === 'ring' || q.kind === 'sheet') continue; if (q.kind === 'age') { const a = k * LIFE.age; if (a >= BROKEN) crumble(ctx, q, a - BROKEN); storm(ctx, q, a, W.camera()); } else if (q.kind === 'snow') snow(ctx, q, k); else if (q.kind === 'rubble') rubble(ctx, q, k); else if (q.kind === 'flash') { const was = ctx.globalAlpha, [cx, cy] = W.camera(); ctx.globalAlpha = was * .45 * (1 - k); ctx.fillStyle = '#dff8ff'; ctx.fillRect(cx - 40, cy - 40, 1360, 800); ctx.globalAlpha = was; } else if (q.kind === 'smash') { shards(ctx, q, k, 34, 56, q.x + 3); shards(ctx, { x: q.x, y: q.y - 14 }, k, 18, 38, q.y); } else if (q.kind === 'cold') cold(ctx, q.x, q.y, .4 + k, 1 - k); else if (q.kind === 'burst') burst(ctx, q, k); else if (q.kind === 'hit') sparkDraw(ctx, q, k); else if (q.kind === 'break') shards(ctx, q, k, 12, 24, q.x + q.seed); else if (k < .5) shards(ctx, { x: q.x, y: q.y - 6 }, k * 2, 16, 34, q.x); } for (const q of FX) if (q.kind === 'age') { const a = Math.max(0, now - q.t0); rim(ctx, q, a, W.camera()); stills(ctx, q, a, W.camera()); } },
    leave: () => { WORLDS.length = 0; BIRDS.length = 0; CAPS.length = 0; BITS.length = 0; TRAIL.length = 0; FLOES.length = 0; FX.length = 0; SPEARS.length = 0; WAVES.length = 0; AGES.length = 0; },
    reset: (p, W) => { if (p && p.state !== 'dead' && water(p.x, p.y, W)) { const s = W.settle(p.x, p.y, 6); if (s) { p.x = s.x; p.y = s.y; p.vx = p.vy = 0; } } FX.length = 0; SPEARS.length = 0; WAVES.length = 0; AGES.length = 0; BIRDS.length = 0; CAPS.length = 0; WORLDS.length = 0; BITS.length = 0; TRAIL.length = 0; if (p) p.awake = p.awakeCd = 0; },
  });
})();
