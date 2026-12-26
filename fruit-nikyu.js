// Mare dei Sogni: the Nikyu Nikyu no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-nikyu-), through FRUITKIT.add: see docs/fruits/nikyu.md
// Built one move at a time, each one shown before the next. Done: the basic attacks. Z, X, C and the passive are not there yet
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, abs, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: three palm strikes and a double palm that throws back. With a weapon: the weapon's own blows, and every fourth one lets out a paw of air
  const M1 = [
    { m: .8, wu: .11, act: .1, rec: .17, stam: 10, stag: 12, range: 40, arc: 90, knock: 40, lunge: 8 },
    { m: .9, wu: .11, act: .1, rec: .17, stam: 10, stag: 12, range: 40, arc: 90, knock: 40, lunge: 8 },
    { m: 1, wu: .14, act: .1, rec: .22, stam: 11, stag: 16, range: 44, arc: 100, knock: 60, lunge: 9 },
    { m: 1.3, wu: .24, act: .13, rec: .38, stam: 16, stag: 34, range: 64, arc: 90, knock: 140, lunge: 12, fx: 'smash' },
  ];
  const FOURTH = { dmg: 1.3, stag: 1.6, knock: 2 };
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length; return { cast: 'nikyum' + (n + 1), mv: { ...M1[n] } };
  }
  // called while the blow is being prepared: the move is still the game's own copy, so the fourth blow of a weapon can be made heavier here
  function veto(kind, mv, p) {
    if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0 && p.combo % 4 === 3) { mv.nk4 = 1; mv.stag *= FOURTH.stag; mv.knock = (mv.knock || p.wb.prof.knock || 20) * FOURTH.knock; }
    return null;
  }
  const deal = (t, mv) => (mv.nk4 ? FOURTH.dmg : 1);
  function hit(t, mv, ang, dmg, W) {
    if (mv.fruit || mv.type !== 'light' || W.player.claw === 0) return;
    const big = mv.nk4 || mv.fx === 'smash';
    W.tone(big ? 110 : 190, big ? .28 : .14, 'sine', big ? .16 : .1, big ? -60 : -90); W.noise(big ? .24 : .09, big ? .12 : .06, big ? 600 : 1400); W.tone(big ? 620 : 880, .12, 'sine', .035, 260);
    if (big) { W.shake(5); W.freeze(.09); }
  }

  // the body: a palm drawn back, then pushed out flat
  const out = (a, b, x, y, lean) => ({ [a]: [x, y], [b]: [1, 5], lean, crouch: 2, wide: 5 });
  const palm = (a, b, x, y) => [[0, {}], [.55, { [a]: [-2, y + 2], [b]: [5, 4], lean: -1, crouch: 1, wide: 3 }], [1, { [a]: [-6, y], [b]: [6, 3], lean: -4, crouch: 3, wide: 4 }], [1.25, out(a, b, x, y, 5)], [2.2, out(a, b, x - 1, y, 4)], [3, {}]];
  const casts = {
    nikyum1: palm('r', 'l', 12, 3),
    nikyum2: palm('l', 'r', 12, 3),
    nikyum3: palm('r', 'l', 12, 0),
    nikyum4: [[0, {}], [.5, { r: [-3, 4], l: [-3, 6], lean: -3, crouch: 3, wide: 5 }], [1, { r: [-6, 2], l: [-6, 5], lean: -6, crouch: 4, wide: 7 }], [1.2, { r: [12, 2], l: [11, 5], lean: 7, crouch: 3, wide: 7 }], [2.4, { r: [11, 2], l: [10, 5], lean: 5, crouch: 2, wide: 6 }], [3, {}]],
  };

  // ================= pictures: paws of pressed air =================
  // pale rose air with a darker edge of its own colour
  const AIR = { w: '#ffffff', a: '#ffe1ee', b: '#f7a8cc', d: '#b9598f' };
  // a paw print, always upright: one broad pad below, three toes above it. Drawn here lying toward +x, then stood up: [x, y, radius along, radius across]
  const PADS = [[-.24, 0, .46, .62], [.42, -.56, .26, .23], [.62, 0, .28, .25], [.42, .56, .26, .23]];
  const UP = -PI / 2;
  const STEPS = 32, CACHE = new Map();
  // one picture of it, painted for this size and this direction (never a finished picture turned round)
  function paw(size, step, hollow) {
    const key = size + ':' + step + ':' + (hollow ? 1 : 0); let c = CACHE.get(key); if (c) return c;
    const a = step / STEPS * PI * 2, ca = cos(a), sa = sin(a), n = ceil(size / 2 * 1.15) + 2, w = n * 2 + 1;
    const inside = (cx, cy) => { const x = (cx * ca + cy * sa) / (size / 2), y = (-cx * sa + cy * ca) / (size / 2); for (const [px, py, rx, ry] of PADS) { const q = hypot((x - px) / rx, (y - py) / ry); if (q <= 1) return q; } return 9; };
    c = document.createElement('canvas'); c.width = c.height = w * 2; const g = c.getContext('2d');
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const X = (i - n) * 2, Y = (j - n) * 2, q = inside(X, Y);
      if (q > 1) { if (inside(X + 2, Y) <= 1 || inside(X - 2, Y) <= 1 || inside(X, Y + 2) <= 1 || inside(X, Y - 2) <= 1) { g.fillStyle = AIR.d; g.fillRect(i * 2, j * 2, 2, 2); } continue; }
      if (hollow && q < .55) continue;
      g.fillStyle = q > .74 ? AIR.b : q > .38 ? AIR.a : AIR.w; g.fillRect(i * 2, j * 2, 2, 2);
    }
    if (CACHE.size > 500) CACHE.clear(); CACHE.set(key, c); return c;
  }
  const angleStep = (a) => ((round(a / (PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
  const stamp = (g, x, y, size, a, hollow) => { const c = paw(size, angleStep(a), hollow); g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2)); };
  // a ring of pushed air, seen leaning: broken into arcs
  function ring(g, x, y, r, a, col) {
    const c = cos(a), s = sin(a), n = max(10, round(r));
    g.fillStyle = col; for (let i = 0; i < n; i++) { if (i % 5 === 4) continue; const b = i / n * PI * 2, u = cos(b) * r * .42, v = sin(b) * r; g.fillRect(ev(x + u * c - v * s), ev(y + u * s + v * c), 2, 2); }
  }

  // one strike of air from a hand: born at the contact, flies a little way, swells, breaks into puffs. About eight drawings
  const BURSTS = [], LIFE = 340, DRAW = 40;
  function burst(g, q, now) {
    const f = floor((now - q.t0) / DRAW), c = cos(q.a), s = sin(q.a), big = q.big;
    const size = (big ? [20, 36, 48, 56, 60, 62, 62, 62] : [10, 18, 24, 28, 30, 30, 30, 30])[min(7, f)], far = (big ? [2, 10, 20, 28, 34, 38, 41, 43] : [0, 6, 12, 17, 21, 23, 25, 26])[min(7, f)];
    const x = q.x + c * far, y = q.y + s * far;
    if (f < 6) stamp(g, x, y, size, UP, f >= 4);
    if (f <= 1) { g.fillStyle = AIR.w; for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2, r = (big ? 16 : 9) + f * 5; g.fillRect(ev(q.x + cos(b) * r), ev(q.y + sin(b) * r), 2, 2); g.fillRect(ev(q.x + cos(b) * (r - 3)), ev(q.y + sin(b) * (r - 3)), 2, 2); } }
    if (f >= 1 && f <= 6) ring(g, q.x + c * (far * .4), q.y + s * (far * .4), size * .55 + f * (big ? 4 : 2), q.a, f < 4 ? AIR.a : AIR.b);
    if (big && f >= 2 && f <= 7) ring(g, x + c * 8, y + s * 8, size * .4 + f * 4, q.a, f < 5 ? AIR.w : AIR.b);
    // streaks of air left behind
    if (f < 5) { g.fillStyle = f < 2 ? AIR.w : AIR.a; for (let i = -2; i <= 2; i++) { if (!big && (i === -2 || i === 2)) continue; const off = i * size * .2, L = (big ? 7 : 4) - abs(i), back = size * .55 + f * 2; for (let j = 0; j < L; j++) g.fillRect(ev(x - c * (back + j * 2) - s * off), ev(y - s * (back + j * 2) + c * off), 2, 2); } }
    // puffs thrown off to the sides
    if (f >= 3) for (let i = 0; i < (big ? 14 : 7); i++) { const b = q.a + (rnd(i + q.seed) - .5) * 3.2, r = size * .4 + (f - 3) * (3 + 4 * rnd(i + q.seed + 9)), w = f < 5 && i % 3 === 0 ? 4 : 2; g.fillStyle = AIR.d; g.fillRect(ev(x + cos(b) * r) + 2, ev(y + sin(b) * r) + 2, w, w); g.fillStyle = i % 2 ? AIR.a : AIR.b; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r), w, w); }
  }
  
  // ================= the body: where the hands are, and when a blow lets go =================
  const SEEN = new WeakMap(); // pirate -> the blow last answered
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'nikyu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (!on || p.state !== 'attack' || !m || !(/^cast:nikyum/.test(clip || '') || /^light\d/.test(clip || ''))) return false;
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return false;
    const weapon = !/^cast:nikyum/.test(clip), big = weapon ? m.nk4 || (!me && m.c > 0 && m.c % 4 === 0) : clip === 'cast:nikyum4';
    if (weapon && !big) return false;
    const id = SEEN.get(p); if (id && id.m === m && p.t >= id.t) { id.t = p.t; return false; }
    SEEN.set(p, { m, t: p.t });
    const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = (fx && fx.lift) || 0;
    const at = (h) => [p.x + (h[0] - 24) * S * f, p.y + (h[1] - 61) * S - lift];
    const r = at(H.r), l = at(H.l), from = clip === 'cast:nikyum2' ? l : clip === 'cast:nikyum4' ? [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2] : r;
    BURSTS.push({ p, x: from[0] + cos(p.face) * (big ? 14 : 8), y: from[1] + sin(p.face) * (big ? 10 : 6), a: p.face, big: !!big, t0: now, floor: p.y, seed: floor(now) % 97 });
    return false;
  }
  function things(add, g, now) {
    for (let i = BURSTS.length - 1; i >= 0; i--) if (now - BURSTS[i].t0 > LIFE || now < BURSTS[i].t0) BURSTS.splice(i, 1);
    for (const q of BURSTS) add(q.floor + (sin(q.a) > -.3 ? 64 : -1), () => burst(g, q, now));
  }

  K.add({
    id: 'nikyu',
    fruit: {
      name: 'Nikyu Nikyu no Mi', type: 'Paramecia', rarity: 'epic', color: '#f7a8cc', dark: '#8a3a68', role: 'Repulsion and mobility', off: true, moves: [],
      passive: 'Paw pads grow on your palms: what they touch is pushed away.', desc: 'A rose-coloured fruit that nothing seems able to rest on.',
    },
    icons: { fruit_nikyu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    casts, attack, veto, deal, hit, body, things,
    style: 'Paw Strikes',
    reset: (p) => { for (let i = BURSTS.length - 1; i >= 0; i--) if (BURSTS[i].p === p) BURSTS.splice(i, 1); }, leave: () => { BURSTS.length = 0; },
    _: { BURSTS },
  });
})();
