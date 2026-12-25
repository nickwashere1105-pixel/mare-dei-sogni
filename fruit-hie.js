// Mare dei Sogni: the Rime Rime no Mi, the ice fruit (its id in the code and in saves is "hie"). Everything of this fruit goes in this file, through FRUITKIT.add: see docs/fruits/hie.md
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
  const nOf = (clip) => (/^cast:rime[1-4]$/.test(clip || '') ? +clip.slice(-1) - 1 : -1);

  // ================= poses: eight for each blow =================
  // moments: 0 start · 1 end of the wind-up · 2 end of the strike · 3 back on guard
  const casts = {
    rime1: [[0, {}], [.5, { l: [2, 4], r: [5, 1], lean: -1, crouch: 1, wide: 2 }], [1, { l: [-2, 3], r: [5, 1], lean: -2, crouch: 2, wide: 3 }], [1.2, { l: [12, 2], r: [3, 2], lean: 3, wide: 4 }], [1.7, { l: [13, 2], r: [3, 2], lean: 4, wide: 4 }], [2.2, { l: [9, 3], r: [4, 2], lean: 2, wide: 3 }], [2.6, { l: [6, 3], r: [5, 3], lean: 1, wide: 2 }], [3, {}]],
    rime2: [[0, {}], [.5, { r: [-1, 4], l: [6, 2], lean: -1, crouch: 1, wide: 2 }], [1, { r: [-5, 2], l: [7, 2], lean: -3, crouch: 2, wide: 4 }], [1.2, { r: [12, 2], l: [0, 5], lean: 4, wide: 5 }], [1.7, { r: [13, 3], l: [-2, 5], lean: 5, wide: 5 }], [2.2, { r: [10, 3], l: [1, 5], lean: 3, wide: 4 }], [2.6, { r: [6, 4], l: [4, 4], lean: 1, wide: 2 }], [3, {}]],
    rime3: [[0, {}], [.5, { l: [0, 3], r: [4, 3], lean: -2, crouch: 2, wide: 3 }], [1, { l: [-5, 0], r: [5, 3], lean: -3, crouch: 3, wide: 4 }], [1.3, { l: [6, -1], r: [2, 4], lean: 2, crouch: 1, wide: 4 }], [1.7, { l: [12, 2], r: [-2, 5], lean: 4, wide: 5 }], [2.2, { l: [8, 6], r: [-1, 5], lean: 3, wide: 4 }], [2.6, { l: [4, 6], r: [3, 4], lean: 1, wide: 3 }], [3, {}]],
    rime4: [[0, {}], [.5, { r: [2, -3], l: [2, -3], lean: -1, crouch: 3, wide: 3 }], [1, { r: [1, -10], l: [2, -10], lean: -4, hop: 5, wide: 3 }], [1.3, { r: [9, -2], l: [8, -2], lean: 3, hop: 3, wide: 4 }], [1.6, { r: [8, 11], l: [7, 11], lean: 6, crouch: 6, wide: 5, hop: 0 }], [2.4, { r: [8, 11], l: [7, 11], lean: 5, crouch: 6, wide: 5 }], [2.7, { r: [6, 7], l: [5, 7], lean: 2, crouch: 3, wide: 3 }], [3, {}]],
  };

  // ================= pictures: chunky pixels (2x2), own colours =================
  const C = { k: '#0d1116', w: '#f6ffff', a: '#aef2e2', t: '#4fc0b4', v: '#3b5f93' };
  // the ice on a fist, one for each blow, seen pointing to the right. The fist sits in the second column, halfway down
  const ICE = [
    ['.kk.', 'kawk', 'ktak', '.kk.'],
    ['.kkk..', 'kaawk.', 'kaaawk', 'kttak.', '.kkk..'],
    ['...k...', '.kkwk..', 'kaaawk.', 'kaaaawk', 'ktaaak.', '.kttkk.', '..kk...'],
    ['..kkkk..', '.kawwwk.', 'kaaawwwk', 'kaaaaawk', 'ktaaaaak', 'kttaaaak', '.kvtttk.', '..kkkk..'],
  ];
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
  const LIFE = { hit: 320, shatter: 1100 };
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
    if (window.CHUNK) window.CHUNK.last = null;
    const R = window.PX.paint(s, o), L = R.small && window.CHUNK && window.CHUNK.last;
    return { R, L, hand: L ? { r: L.r || R.hand.r, l: L.l || L.r || R.hand.l } : R.hand };
  }
  // step 0: rime on the far end · 1: on most of the blade · 2: all of it, with barbs · 3: a thick sheath
  const REACH = [.35, .15, 0, 0];
  function coat(g, cells, step, seed) {
    if (!cells.size) return;
    for (const [x, y] of [...cells.values()]) for (const d of [-2, 2]) if (cells.has(x + d + ',' + (y + 2)) && !cells.has(x + d + ',' + y) && !cells.has(x + ',' + (y + 2))) cells.set(x + d + ',' + y, [x + d, y]);
    const list = [...cells.values()];
    for (const [x, y] of list) for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) if (!cells.has(x + dx + ',' + (y + dy))) dot(g, C.k, x + dx, y + dy);
    for (const [x, y] of list) { const h = rnd(x * 7.3 + y * 3.9 + seed); dot(g, h < .18 ? C.w : h < .75 ? C.a : C.t, x, y); }
  }
  function sheath(pix, step, at) {
    const cells = new Map(), put = (x, y) => { const X = even(x), Y = even(y); cells.set(X + ',' + Y, [X, Y]); };
    if (!pix.length) return cells;
    const far = Math.max(...pix.map((v) => v[2]));
    pix.forEach(([x, y, d], i) => {
      if (d < far * REACH[step]) return; const [X, Y] = at([x, y]); put(X, Y);
      if (step >= 1 && d > far * .45) put(X, Y - 2); if (step >= 3) { put(X + 2, Y); put(X, Y - 2); }
      if (step >= 2 && i % (step === 3 ? 3 : 7) === 0) { const a = rnd(i * 5.1) * 6.283; put(X + Math.cos(a) * 3, Y + Math.sin(a) * 3); if (step === 3) put(X + Math.cos(a) * 5, Y + Math.sin(a) * 5); }
    });
    return cells;
  }
  // which step of the ice a blow of a weapon is: it grows along the combo, and the last blow has the most
  const bareKind = (k) => k === 'unarmed' || k === 'knuckles';
  const combo = (p) => window.ANIMS.setOf(p.sprite && p.sprite.style, p.wb.kind).light.length;
  const stepOfWeapon = (p, clip) => { const r = /^light(\d)$/.exec(clip || ''); return r ? (+r[1] >= combo(p) - 1 ? 3 : Math.min(2, +r[1])) : -1; };

  // ---------- the pirate during a blow ----------
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    if (p.state !== 'attack' || !p.move) return false;
    if (!bareKind(p.wb.kind)) return armedBody(ctx, p, s, o, fx, clip, now, W);
    const n = nOf(clip); if (n < 0) return false;
    const m = p.move, bare = bareKind(s.weapon), { R, hand } = painted({ ...s, weapon: 'unarmed', stow: bare ? s.stow : s.weapon }, o);
    const X = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1, t = p.t, hit = t - m.wu, dir = o.dir;
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    const hands = [['l', at(hand.l)], ['r', at(hand.r)]], broken = n === 3 && hit > m.act * .75;
    const fists = () => { if (broken) return; for (const [side, [x, y]] of hands) { const striking = HAND[n] === 'both' || HAND[n] === side; ice(ctx, ICE[striking ? (t < m.wu * .55 ? Math.max(0, n - 1) : n) : Math.max(0, n - 1)], x, y, dir); } };
    if (dir === 2) fists(); // from behind, the body hides what it holds in front
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    if (dir !== 2) fists();
    for (const [side, [x, y]] of hands) {
      if (HAND[n] !== 'both' && HAND[n] !== side) continue;
      if (t < m.wu) gather(ctx, x, y, t / m.wu, n * 13 + 1);
      else if (hit < m.act + .08 && !broken) { const k = Math.min(1, hit / (m.act + .08)); if (n === 3) { for (let i = -1; i <= 1; i++) for (let d = 6; d < 22 * (1 - k) + 8; d += 2) dot(ctx, d < 12 ? C.w : C.a, x + i * 5 - Math.cos(p.face) * d * .4, y - d); } else streak(ctx, n, n === 2 ? X : x, n === 2 ? Y : y, p.face, k); }
    }
    if (broken && !m.rimeBroke) { m.rimeBroke = 1; const gx = Math.round(p.x + Math.cos(p.face) * 24), gy = Math.round(p.y + Math.sin(p.face) * 24); add({ kind: 'shatter', x: gx, y: gy, t0: now }); }
    return true;
  }

  // with a weapon in hand the swing is the weapon's own: the ice only grows on it
  function armedBody(ctx, p, s, o, fx, clip, now, W) {
    const step = stepOfWeapon(p, clip); if (step < 0 || !K.armed(p, W.player)) return false;
    const m = p.move, t = p.t, hit = t - m.wu, fine = window.CHUNK ? null : steel(s, o), { R, L, hand } = painted(s, o), pix = L ? L.held.map(([x, y]) => [x, y, Math.min(Math.hypot(x - hand.r[0], y - hand.r[1]), Math.hypot(x - hand.l[0], y - hand.l[1]))]) : fine || steel(s, o), X = Math.round(p.x), Y = Math.round(p.y), big = R.big || 1;
    const at = (h) => [X + ((R.flip ? 23 - h[0] : h[0] - 24) * big), Y + (h[1] - 61) * big];
    const last = step === 3, broken = last && hit > m.act, grown = t < m.wu * .55 ? Math.max(0, step - 1) : step;
    const cells = broken ? new Map() : sheath(pix, grown, at);
    if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 });
    coat(ctx, cells, grown, step);
    if (pix.length && t < m.wu) { const tip = pix.reduce((a, b) => (b[2] > a[2] ? b : a)), [x, y] = at(tip); gather(ctx, x, y, t / m.wu, step * 13 + 1); }
    if (broken && !m.rimeBroke) { m.rimeBroke = 1; const gx = Math.round(p.x + Math.cos(p.face) * 28), gy = Math.round(p.y + Math.sin(p.face) * 28); add({ kind: 'shatter', x: gx, y: gy, t0: now }); }
    return true;
  }

  // ================= sounds =================
  const near = (q, W) => Math.hypot(q.x - W.player.x, q.y - W.player.y) < 340;
  const swingSound = (n, W) => { W.noise(.09 + n * .02, .07, 3800 - n * 500); W.tone(1500 - n * 220, .07, 'triangle', .035, -500); };
  const hitSound = (n, W) => { W.tone(2100 - n * 180, .09, 'square', .03, -900); W.noise(.07, .1, 5200); if (n === 3) { W.noise(.35, .2, 2600); W.noise(.3, .14, 500); [1568, 1175, 880].forEach((f, i) => W.tone(f, .22, 'triangle', .05, -60, i * .05)); W.tone(70, .3, 'sine', .14, -20); } };
  function spark(q, W) { if (!add({ kind: 'hit', x: q.x, y: q.y, n: q.n, t0: performance.now() })) return false; if (near(q, W)) hitSound(q.n, W); return true; }

  K.add({
    id: 'hie',
    fruit: {
      name: 'Rime Rime no Mi', type: 'Logia', rarity: 'epic', color: '#aef2e2', dark: '#3b5f93', role: 'Ice and control', off: true, moves: [],
      passive: 'Ice gathers on your fists.', desc: 'A pale fruit covered in hoarfrost that never melts.',
    },
    icons: { fruit_hie: window.PX && window.PX.ICONS.fruit },
    casts,
    // bare hands: the four punches of the fruit. A weapon keeps its own combo, numbers and reach, and the ice grows on it
    attack: (kind, p) => { if (kind !== 'light' || !bareKind(p.wb.kind)) return null; const n = p.combo % M1.length; return { cast: 'rime' + (n + 1), mv: M1[n] }; },
    // the hammer turns to the enemy who has been pushed or has slipped to one side, so that the last blow lands (not with a lock: then you already face your enemy)
    tick: (p, dt, W) => { if (p.state === 'attack' && p.move && p.move.clip === 'cast:rime4' && p.t < p.move.wu && !p.lock) { let best = null, far = 52; for (const e of W.targets()) { const d = Math.hypot(e.x - p.x, e.y - p.y), off = Math.atan2(Math.sin(Math.atan2(e.y - p.y, e.x - p.x) - p.face), Math.cos(Math.atan2(e.y - p.y, e.x - p.x) - p.face)); if (d < far && Math.abs(off) < 1.75) { far = d; best = e; } } if (best) p.face = Math.atan2(best.y - p.y, best.x - p.x); } const m = p.move, n = p.state !== 'attack' || !m ? -1 : !bareKind(p.wb.kind) && p.claw !== 0 ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n >= 0 && !m.rimeSwung && p.t >= m.wu * .8) { m.rimeSwung = 1; swingSound(n, W); } },
    hit: (t, m, ang, dmg, W) => { const p = W.player, n = !bareKind(p.wb.kind) && p.claw !== 0 && m.type === 'light' ? stepOfWeapon(p, m.clip) : nOf(m.clip); if (n < 0) return; const q = { x: Math.round(t.x - Math.cos(ang) * 4), y: Math.round(t.y - 20), n }; if (!spark(q, W)) return; if (W.keeps()) W.send('hie', 'spark', q); else W.request('hie', 'spark', q); },
    net: (from, e, d, W) => { if (e !== 'spark' || !d) return; const q = { x: Math.round(W.num(d.x, 0, 1e5)), y: Math.round(W.num(d.y, 0, 1e5)), n: W.num(d.n, 0, 3) | 0 }; if (spark(q, W) && W.keeps() && from) W.send('hie', 'spark', q); },
    body,
    under: (ctx, now) => { for (let i = FX.length - 1; i >= 0; i--) if (now - FX[i].t0 > LIFE[FX[i].kind]) FX.splice(i, 1); for (const q of FX) if (q.kind === 'shatter') frost(ctx, q, Math.max(0, now - q.t0) / LIFE.shatter); },
    over: (ctx, now) => { for (const q of FX) { const k = Math.max(0, now - q.t0) / LIFE[q.kind]; if (k >= 1) continue; if (q.kind === 'hit') sparkDraw(ctx, q, k); else if (k < .5) shards(ctx, { x: q.x, y: q.y - 6 }, k * 2, 16, 34, q.x); } },
    leave: () => { FX.length = 0; },
    reset: () => { FX.length = 0; },
  });
})();
