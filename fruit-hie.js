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
  const LIFE = { hit: 320, shatter: 1100, break: 380 };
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
    if (p.state === 'attack' && p.move && clip === 'cast:hie_partisan' && p.t < p.move.wu) return forming(ctx, p, s, o, fx);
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
  const post = (x, y, a, i) => { const c = Math.cos(a), sn = Math.sin(a), off = (i - 1) * 15 * side(a); return { x: x - c * 14 - sn * off, y: y - sn * 14 + c * off, h: 40 + i * 4 + (sn < -.7 ? 10 : 0) }; };
  // one spear, pointing along (dx, dy) on the screen, its middle at (x, y). grow 0..1 = how far it has formed, from the tail to the point
  function spear(g, x, y, dx, dy, grow, seed, cut = 99) {
    const l = Math.hypot(dx, dy) || 1, c = dx / l, sn = dy / l, cells = new Map(), put = (u, v, col) => { const X = even(x + c * u - sn * v), Y = even(y + sn * u + c * v); cells.set(X + ',' + Y, [X, Y, col]); };
    const end = Math.min(cut, -17 + 34 * grow);
    for (let u = -17; u <= end; u++) {
      put(u, 0, u > 2 ? C.w : C.t); // the shaft, then the ridge of the blade
      if (u >= 3) { const w = u < 9 ? (u - 3) * .75 + 1 : (17 - u) * .55; for (let v = 1; v <= w; v++) { put(u, -v, v > 2.5 ? C.w : C.a); put(u, v, C.t); } }
      if (u >= 0 && u < 3) for (let v = 1; v <= 6 - u; v++) { put(u, -v, C.a); put(u, v, C.t); } // the two wings of a partisan
    }
    for (const [X, Y] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has(X + ex + ',' + (Y + ey))) dot(g, C.k, X + ex, Y + ey);
    for (const [X, Y, col] of cells.values()) dot(g, col, X, Y);
  }
  const SPEARS = [];
  const chips = (x, y, now, seed) => add({ kind: 'break', x: Math.round(x), y: Math.round(y), t0: now, seed });
  function loose(c, m, mine) {
    const cs = Math.cos(c.a), sn = Math.sin(c.a);
    for (let i = 0; i < 3; i++) {
      const q = post(c.x, c.y, c.a, i), off = (i - 1) * 7 * side(c.a), tx = c.x + cs * 130 - sn * off, ty = c.y + sn * 130 + cs * off, a = Math.atan2(ty - q.y, tx - q.x);
      SPEARS.push({ ...q, h0: q.h, a, i, wait: i * Z.gap, gone: 0, stuck: 0, mine, m, hit: new Set() });
    }
  }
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
      q.x = x1; q.y = y1; q.gone += step;
      q.h = q.gone < 60 ? q.h0 + (18 - q.h0) * (q.gone / 60) : q.gone > Z.far - 50 ? Math.max(0, 18 * (Z.far - q.gone) / 50) : 18;
      if (best) {
        chips(best.x - Math.cos(q.a) * 4, best.y - 18, now, q.i);
        if (near(q, W)) hitSound(1, W);
        if (q.mine) W.damage(best, { ...q.m, m: 1, lunge: 0, type: 'fruit', fruit: 'hie', clip: 'cast:hie_partisan', spear: 1, stag: Z.stag, knock: 8 }, q.a);
        SPEARS.splice(n, 1); continue;
      }
      if (q.gone >= Z.far) { q.stuck = now; if (near(q, W)) W.noise(.08, .08, 1400); }
    }
  }
  const flying = (g, q) => { if (q.wait > 0) spear(g, q.x, q.y - q.h, Math.cos(q.a), Math.sin(q.a), 1, q.i); else if (q.stuck) spear(g, q.x - Math.cos(q.a) * 9, q.y - 9, Math.cos(q.a) * .6, .8, 1, q.i, 6); else spear(g, q.x, q.y - q.h, Math.cos(q.a) * Z.speed, Math.sin(q.a) * Z.speed + (q.gone > Z.far - 50 ? 150 : q.gone < 60 ? (q.h0 - 18) * 5 : 0), 1, q.i); };

  // the pirate while the spears form: one after the other, out of frost
  function forming(ctx, p, s, o, fx) {
    const m = p.move, t = p.t, { R } = painted(s, o), X = Math.round(p.x), Y = Math.round(p.y);
    const list = [0, 1, 2].map((i) => ({ i, ...post(p.x, p.y, p.face, i), k: Math.max(0, Math.min(1, (t - i * .07) / .2)) })).filter((q) => t > q.i * .07);
    const show = (q) => { spear(ctx, q.x, q.y - q.h, Math.cos(p.face), Math.sin(p.face), q.k, q.i); if (q.k < 1) gather(ctx, q.x + Math.cos(p.face) * (-17 + 34 * q.k), q.y - q.h + Math.sin(p.face) * (-17 + 34 * q.k), q.k, q.i * 9 + 3); else if (t > m.wu - .08) dot(ctx, C.w, q.x + Math.cos(p.face) * 16, q.y - q.h + Math.sin(p.face) * 16, 4, 4); };
    const across = Math.abs(Math.cos(p.face)) > .7, behind = (q) => across || q.y <= p.y; // seen from the side they all wait behind you
    list.filter(behind).forEach(show);
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    list.filter((q) => !behind(q)).forEach(show);
    return true;
  }

  // ---------- the slow that the spears leave: ice climbing the legs, in steps ----------
  function chill(g, e, now, mark) {
    if (!mark.born) mark.born = now;
    const age = now - mark.born, step = age < 90 ? 1 : age < 200 ? 2 : 3, thaw = mark.t < .5, r = Math.round((e.r || 7) / 2) * 2, x = Math.round(e.x), y = Math.round(e.y);
    for (let i = 0; i < 7; i++) { const h = rnd(i * 5.7 + Math.floor(now / 220)); if (h < .5) dot(g, i % 2 ? C.w : C.a, x + (rnd(i * 3.1) - .5) * r * 3, y - 4 - rnd(i * 9.3) * 22); }
    if (thaw && Math.floor(now / 80) % 2) return;
    const tall = [0, 4, 8, 12][step], cells = new Map();
    for (let dx = -r; dx <= r; dx += 2) { const top = Math.max(2, Math.round(tall * (.45 + rnd(dx * 1.7 + 4) * .55) / 2) * 2); if (Math.abs(dx) >= r - 1 || rnd(dx * 2.3) > .35) for (let dy = 0; dy < top; dy += 2) cells.set((x + dx) + ',' + (y - dy), [x + dx, y - dy, dy >= top - 2 ? C.w : dy > 2 ? C.a : C.t]); }
    for (const [X, Y] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has((X + ex) + ',' + (Y + ey))) dot(g, C.k, X + ex, Y + ey);
    for (const [X, Y, col] of cells.values()) dot(g, col, X, Y);
  }

  // ================= sounds =================
  const near = (q, W) => Math.hypot(q.x - W.player.x, q.y - W.player.y) < 340;
  const swingSound = (n, W) => { W.noise(.09 + n * .02, .07, 3800 - n * 500); W.tone(1500 - n * 220, .07, 'triangle', .035, -500); };
  const hitSound = (n, W) => { W.tone(2100 - n * 180, .09, 'square', .03, -900); W.noise(.07, .1, 5200); if (n === 3) { W.noise(.35, .2, 2600); W.noise(.3, .14, 500); [1568, 1175, 880].forEach((f, i) => W.tone(f, .22, 'triangle', .05, -60, i * .05)); W.tone(70, .3, 'sine', .14, -20); } };
  function spark(q, W) { if (!add({ kind: 'hit', x: q.x, y: q.y, n: q.n, t0: performance.now() })) return false; if (near(q, W)) hitSound(q.n, W); return true; }

  K.add({
    id: 'hie',
    fruit: {
      name: 'Hie Hie no Mi', type: 'Logia', rarity: 'epic', color: '#aef2e2', dark: '#3b5f93', role: 'Ice and control', off: true, moves: [partisan],
      passive: 'Ice forms on your fists and weapon.', desc: 'A pale fruit covered in hoarfrost that never melts.',
    },
    icons: { fruit_hie: window.PX && window.PX.ICONS.fruit },
    casts,
    status: { hie_chill: { slow: Z.slow, max: Z.chill, draw: chill } },
    cast: (F, move, c, mine) => { if (move.cast !== 'hie_partisan') return false; loose(c, move, mine); return true; },
    sound: () => true,
    world: (W, dt) => fly(W, dt),
    things: (add, ctx) => { for (const q of SPEARS) add(q.y, () => flying(ctx, q), q); },
    // bare hands: the four punches of the fruit. A weapon keeps its own combo, numbers and reach, and the ice grows on it
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'hie' + (n + 1), mv: M1[n] }; },
    // the hammer turns to the enemy who has been pushed or has slipped to one side, so that the last blow lands (not with a lock: then you already face your enemy)
    tick: (p, dt, W) => { const z = p.state === 'attack' && p.move && p.move.clip === 'cast:hie_partisan' && p.t < p.move.wu ? p.move : null; if (z) { const n = Math.min(3, Math.floor(p.t / .07) + 1); if (n > (z.formed || 0)) { z.formed = n; W.tone(1500 + n * 240, .1, 'triangle', .035, 200); W.noise(.05, .04, 6000); } } if (p.state === 'attack' && p.move && p.move.clip === 'cast:hie4' && p.t < p.move.wu && !p.lock) { let best = null, far = 52; for (const e of W.targets()) { const d = Math.hypot(e.x - p.x, e.y - p.y), off = Math.atan2(Math.sin(Math.atan2(e.y - p.y, e.x - p.x) - p.face), Math.cos(Math.atan2(e.y - p.y, e.x - p.x) - p.face)); if (d < far && Math.abs(off) < 1.75) { far = d; best = e; } } if (best) p.face = Math.atan2(best.y - p.y, best.x - p.x); } const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.hieSwung && p.t >= m.wu * .8) { m.hieSwung = 1; swingSound(n, W); } },
    hit: (t, m, ang, dmg, W) => { if (m.spear) return { k: 'hie_chill', time: Z.chill }; const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return; const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n }; if (!spark(q, W)) return; if (W.keeps()) W.send('hie', 'spark', q); else W.request('hie', 'spark', q); },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('hie', 'spark', q); },
    body,
    under: (ctx, now) => { for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'shatter') frost(ctx, q, Math.max(0, now - q.t0) / LIFE.shatter); },
    over: (ctx, now) => { for (const q of FX) { const k = Math.max(0, now - q.t0) / LIFE[q.kind]; if (k >= 1) continue; if (q.kind === 'hit') sparkDraw(ctx, q, k); else if (q.kind === 'break') shards(ctx, q, k, 12, 24, q.x + q.seed); else if (k < .5) shards(ctx, { x: q.x, y: q.y - 6 }, k * 2, 16, 34, q.x); } },
    leave: () => { FX.length = 0; SPEARS.length = 0; },
    reset: () => { FX.length = 0; SPEARS.length = 0; },
  });
})();
