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
  const LIFE = { hit: 320, shatter: 1100, break: 380, burst: 420, spikes: 950, cold: 700 };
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
      const tall = even((10 + rnd(q.x * 3 + n) * 16) * (back ? 1.15 : .75) * grown * (1 - gone)), lean = Math.cos(a) * .45, cells = new Map(); if (tall < 4) continue;
      for (let h = 0; h < tall; h += 2) { const w = h > tall - 5 ? 0 : h > tall * .5 ? 1 : 2; for (let i = -w; i <= w; i++) { const X = even(bx + lean * h) + i * 2, Y = even(by) - h; cells.set(X + ',' + Y, [X, Y, i < 0 ? C.w : i === 0 ? (h > tall - 7 ? C.w : C.a) : C.t]); } }
      for (const [X, Y] of cells.values()) for (const [ex, ey] of [[2, 0], [-2, 0], [0, -2]]) if (!cells.has(X + ex + ',' + (Y + ey))) dot(g, C.k, X + ex, Y + ey);
      for (const [X, Y, col] of cells.values()) dot(g, col, X, Y);
    }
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
    for (let i = 0; i < 7; i++) { const u = (t * .9 + i / 7) % 1, a = i * .9 + t * 1.3; puff(g, x + Math.cos(a) * (14 + u * 14), y - 2 + Math.sin(a) * 5 - u * 8, 10 + u * 10, .34 * k * Math.sin(u * Math.PI)); }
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
    things: (add, ctx, now) => { for (const q of SPEARS) add(!q.stuck && q.gone < 90 ? Math.min(q.y, q.py - 1) : q.y, () => flying(ctx, q), q); for (const q of FX) if (q.kind === 'spikes') { const k = Math.max(0, now - q.t0) / LIFE.spikes; if (k < 1) { add(q.y - 6, () => spikes(ctx, q, k, false), q); add(q.y + 8, () => spikes(ctx, q, k, true), q); } } },
    // bare hands: the four punches of the fruit. A weapon keeps its own combo, numbers and reach, and the ice grows on it
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'hie' + (n + 1), mv: M1[n] }; },
    // the hammer turns to the enemy who has been pushed or has slipped to one side, so that the last blow lands (not with a lock: then you already face your enemy)
    tick: (p, dt, W) => { const z = p.state === 'attack' && p.move && p.move.clip === 'cast:hie_partisan' && p.t < p.move.wu ? p.move : null; if (z) { const n = Math.min(3, Math.floor(p.t / .07) + 1); if (n > (z.formed || 0)) { z.formed = n; W.tone(1500 + n * 240, .1, 'triangle', .035, 200); W.noise(.05, .04, 6000); } } if (p.state === 'attack' && p.move && p.move.clip === 'cast:hie4' && p.t < p.move.wu && !p.lock) { let best = null, far = 52; for (const e of W.targets()) { const d = Math.hypot(e.x - p.x, e.y - p.y), off = Math.atan2(Math.sin(Math.atan2(e.y - p.y, e.x - p.x) - p.face), Math.cos(Math.atan2(e.y - p.y, e.x - p.x) - p.face)); if (d < far && Math.abs(off) < 1.75) { far = d; best = e; } } if (best) p.face = Math.atan2(best.y - p.y, best.x - p.x); } const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.hieSwung && p.t >= m.wu * .8) { m.hieSwung = 1; swingSound(n, W); } },
    hit: (t, m, ang, dmg, W) => { if (m.spear) return { k: 'hie_chill', time: Z.chill }; const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return; const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n }; if (!spark(q, W)) return; if (W.keeps()) W.send('hie', 'spark', q); else W.request('hie', 'spark', q); },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('hie', 'spark', q); },
    body,
    under: (ctx, now) => { for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'shatter' || q.kind === 'spikes') frost(ctx, q, Math.max(0, now - q.t0) / LIFE[q.kind]); },
    over: (ctx, now) => { for (const q of FX) { const k = Math.max(0, now - q.t0) / LIFE[q.kind]; if (k >= 1) continue; if (q.kind === 'spikes') continue; if (q.kind === 'cold') cold(ctx, q.x, q.y, .4 + k, 1 - k); else if (q.kind === 'burst') burst(ctx, q, k); else if (q.kind === 'hit') sparkDraw(ctx, q, k); else if (q.kind === 'break') shards(ctx, q, k, 12, 24, q.x + q.seed); else if (k < .5) shards(ctx, { x: q.x, y: q.y - 6 }, k * 2, 16, 34, q.x); } },
    leave: () => { FX.length = 0; SPEARS.length = 0; },
    reset: () => { FX.length = 0; SPEARS.length = 0; },
  });
})();
