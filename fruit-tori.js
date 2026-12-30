// Mare dei Sogni: the Tori Tori no Mi, Model: Phoenix. Everything of this fruit goes in this file (and in files whose names begin with fruit-tori-), through FRUITKIT.add: see docs/fruits/tori.md
// Built one move at a time, each one shown before the next. Done: the basic attacks and Z (Phoenix Brand)
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, hypot, atan2, abs, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: a talon kick, a rising talon, a sweep of a flaming wing, both talons from above. With a weapon: its own blows, and every fourth one throws a crescent of blue fire.
  // The flames of the phoenix burn nobody: what hurts is the talon, the wing and the wind of it
  // half the speed they were first built at (Nick, 2026-12-26)
  const M1 = [
    { m: .85, wu: .22, act: .2, rec: .36, stam: 10, stag: 12, range: 44, arc: 80, knock: 40, lunge: 10 },
    { m: .9, wu: .22, act: .2, rec: .36, stam: 10, stag: 12, range: 44, arc: 90, knock: 45, lunge: 10 },
    { m: 1.05, wu: .3, act: .24, rec: .44, stam: 12, stag: 18, range: 56, arc: 170, knock: 75, lunge: 8 },
    { m: 1.4, wu: .44, act: .26, rec: .72, stam: 16, stag: 34, range: 52, arc: 110, knock: 140, lunge: 22, fx: 'smash' },
  ];
  const CRESCENT = { speed: 160, reach: 130, half: 22, dmg: .55 };
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length, mv = { ...M1[n] }; if (risen(p) && n >= 2) mv.range = round(mv.range * HY.reach);
    return { cast: 'torim' + (n + 1), mv };
  }
  function veto(kind, mv, p) { if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0 && p.combo % 4 === 3) mv.tr4 = 1; return null; }
  function hit(t, mv, ang, dmg, W) {
    if (mv.rush && t.def && !W.strong(t) && W.movable(t)) return { k: 'tori_rush', time: RUSH.hold, v: 0 };
    if (mv.fruit || mv.type !== 'light' || W.player.claw === 0 || mv.trc) return;
    const big = mv.fx === 'smash';
    if (risen(W.player)) { if (!big) BLOWS.push({ x: t.x, y: t.y - 20, a: ang, n: 6, r: 30, t0: performance.now() }); }
    else MARKS.push({ x: t.x, y: t.y - 20, a: ang, big, t0: performance.now(), floor: t.y });
    W.tone(big ? 90 : 160, big ? .26 : .12, 'sawtooth', big ? .08 : .05, -60); W.noise(big ? .28 : .1, big ? .13 : .08, big ? 800 : 2600); W.tone(big ? 660 : 990, .16, 'triangle', .04, 500);
    if (big) { W.shake(6); W.freeze(.09); }
  }
  // the crescent that a weapon's fourth blow throws: its owner's machine moves it and lets it strike
  const SHOTS = [];
  function tick(p, dt, W) {
    const mv = p.move; if (p.state !== 'attack' || !mv || !mv.tr4 || mv.thrown || p.t < mv.wu) return;
    mv.thrown = 1; SHOTS.push({ p, x: p.x, y: p.y, a: p.face, d: 14, far: CRESCENT.reach * (risen(p) ? HY.reach : 1), seen: new Set(), mv: { ...mv, atk: mv.atk * CRESCENT.dmg, trc: 1, tr4: 0 } });
    W.noise(.3, .1, 1800); W.tone(520, .3, 'triangle', .06, 420);
  }
  function world(W, dt) {
    window.TORISTORM.world(W, dt);
    for (let i = SHOTS.length - 1; i >= 0; i--) {
      const q = SHOTS[i]; if (q.p !== W.player || q.p.state === 'dead') { SHOTS.splice(i, 1); continue; }
      q.d += CRESCENT.speed * dt; const x = q.x + cos(q.a) * q.d, y = q.y + sin(q.a) * q.d;
      for (const e of W.targets()) if (!q.seen.has(e) && hypot(e.x - x, e.y - y) < CRESCENT.half + e.r) { q.seen.add(e); W.damage(e, q.mv, q.a); }
      if (q.d > q.far || !W.clear(q.x, q.y, x, y)) SHOTS.splice(i, 1);
    }
  }

  // Z, Phoenix Brand: the wings open, the pirate leaps and comes down on the enemy with both talons
  const BRAND = { reach: 190, ahead: 130, radius: 58, high: 74, turn: .26, back: .93 }; // turn, back = when, in the dive, the pirate is the whole phoenix
  // Z awakened, Flame Comet (Nick picked this look): he leaps high and comes down as a comet of blue fire, a ring of it bursting out where he lands
  const COMET = { reach: 250, ahead: 180, radius: 130, high: 120, turn: .28 }; // turn = when, in the leap, he is nothing but the comet
  const isComet = (m) => m.clip === 'cast:toricomet';
  const rules = (m) => (isComet(m) ? COMET : BRAND);
  function aim(p, W, reach) {
    let T = p.lock && p.lock.alive !== false && hypot(p.lock.x - p.x, p.lock.y - p.y) < reach ? p.lock : null, best = reach;
    if (!T) for (const e of W.targets()) { const d = hypot(e.x - p.x, e.y - p.y), off = atan2(sin(atan2(e.y - p.y, e.x - p.x) - p.face), cos(atan2(e.y - p.y, e.x - p.x) - p.face)); if (d < best && abs(off) < .9) { best = d; T = e; } }
    return T;
  }
  const down = (p) => { if (p.trFly) { p.trFly = 0; p.ghost = false; } };
  function brand(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.ran = 0; W.tone(220, mv.wu, 'triangle', .07, 520); W.noise(mv.wu, .05, 900); }
    const t = p.t - mv.wu; if (t < 0) return;
    const R = rules(mv), comet = R === COMET;
    if (!mv.off) {
      mv.off = 1; const T = aim(p, W, R.reach); if (T) p.face = atan2(T.y - p.y, T.x - p.x);
      mv.far = T ? max(0, hypot(T.x - p.x, T.y - p.y) - T.r - 12) : R.ahead;
      W.tone(330, .4, 'sawtooth', .05, 700); W.noise(.45, .16, 1500);
    }
    if (mv.landed) return;
    p.invuln = max(p.invuln, .08); p.ghost = true; p.trFly = 1;
    // it hangs for a moment, then drops like a stone
    const u = min(1, t / mv.act), c = cos(p.face), sn = sin(p.face);
    let left = mv.far * u ** 1.7 - mv.ran;
    while (left > 0 && !mv.stop) {
      const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
      if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r)) { mv.stop = 1; break; }
      p.x = x; p.y = y; mv.ran += d;
    }
    if (u >= 1) {
      mv.landed = 1; down(p); const X = p.x + c * 14, Y = p.y + sn * 11; let struck = 0;
      for (const e of W.targets()) if (hypot(e.x - X, e.y - Y) < R.radius + e.r) { W.damage(e, mv, atan2(e.y - p.y, e.x - p.x)); struck++; }
      W.noise(.7, .3, 500); W.tone(55, .8, 'sine', .25, -30); W.tone(880, .4, 'triangle', .07, 660); W.shake(struck ? 14 : 8); W.freeze(struck ? .16 : .06);
      if (comet) { W.noise(1.4, .34, 90); W.noise(.6, .2, 2400); W.tone(34, 1.4, 'sine', .3, -14); W.shake(26); W.freeze(struck ? .22 : .12); }
    }
  }
  // how high the pirate is at each moment of it
  function height(p, m) {
    const BRAND = rules(m);
    if (p.t < m.wu) return 30 * clamp((p.t / m.wu - .68) / .32, 0, 1) ** .6;
    const u = (p.t - m.wu) / m.act; if (u >= 1) return 0;
    return u < .3 ? 30 + (BRAND.high - 30) * sin(u / .3 * PI / 2) : BRAND.high * (1 - ((u - .3) / .7) ** 2.2);
  }

  // ================= the body: the poses =================
  // a kick is drawn with a leg when seen from the side; from the front and the back the pirate dips and rises, and the talon does the rest
  const kick = (ka, hop) => ({
    side: { bare: [[0, {}], [.6, { ka: 70, kl: 7, r: [-5, 1], l: [4, 1], lean: -2, crouch: 3 }], [1, { ka: ka + 30, kl: 11, r: [-7, -1], l: [-4, 0], lean: -4, crouch: 2, hop }], [1.2, { ka, kl: 16, r: [-8, -3], l: [-6, -1], lean: -5, hop: hop + 2 }], [2.3, { ka: ka + 5, kl: 14, r: [-7, -2], l: [-5, 0], lean: -4, hop }], [3, {}]] },
    flat: { bare: [[0, {}], [.6, { r: [-5, 3], l: [5, 3], crouch: 4, wide: 3 }], [1, { r: [-7, 0], l: [7, 0], crouch: 1, hop, wide: 4 }], [1.2, { r: [-8, -3], l: [8, -3], hop: hop + 2, wide: 5 }], [2.3, { r: [-7, -1], l: [7, -1], hop, wide: 4 }], [3, {}]] },
  });
  const sided = (c) => { c.side.held = c.side.bare; c.flat.held = c.flat.bare; return c; };
  const casts = {
    toripyre: [[0, {}], [.4, { crouch: 6, wide: 6 }], [1, { crouch: 1 }], [2, { crouch: 2, wide: 5 }], [2.5, { crouch: 5, wide: 6 }], [3, {}]],
    toriz: [[0, {}], [.4, { crouch: 6, wide: 6, lean: -1 }], [.68, { crouch: 7, wide: 7, lean: -3 }], [1, { crouch: 1, lean: -2 }], [1.3, { crouch: 2, lean: -3 }], [2, { crouch: 4, lean: 5, wide: 7 }], [2.3, { crouch: 6, lean: 3, wide: 8 }], [2.7, { crouch: 3, wide: 5 }], [3, {}]],
    toristorm: [[0, {}], [.5, { crouch: 8, wide: 8 }], [.95, { crouch: 9, wide: 9 }], [1.15, { crouch: 0, wide: 4 }], [2, { crouch: 1, wide: 4 }], [2.6, { crouch: 4, wide: 6 }], [3, {}]],
    toripillar: [[0, {}], [.5, { crouch: 7, wide: 7 }], [.95, { crouch: 8, wide: 8 }], [1.15, { crouch: 0, wide: 5 }], [2, { crouch: 1, wide: 5 }], [2.6, { crouch: 4, wide: 6 }], [3, {}]],
    toricomet: [[0, {}], [.4, { crouch: 7, wide: 7, lean: -1 }], [.75, { crouch: 8, wide: 8, lean: -3 }], [1, { crouch: 0, lean: -2 }], [1.3, { crouch: 2, lean: -2 }], [2, { crouch: 7, lean: 3, wide: 8 }], [2.35, { crouch: 6, lean: 2, wide: 8 }], [2.7, { crouch: 3, wide: 5 }], [3, {}]],
    torim1: sided(kick(12, 2)),
    torim2: sided(kick(-32, 4)),
    torim3: [[0, {}], [.6, { r: [-9, -2], l: [5, 4], lean: -3, crouch: 3, wide: 5 }], [1, { r: [-8, -6], l: [6, 3], lean: -5, crouch: 4, wide: 6 }], [1.3, { r: [12, 0], l: [-6, 3], lean: 4, crouch: 2, wide: 7 }], [1.8, { r: [9, 6], l: [-8, 0], lean: 6, crouch: 3, wide: 7 }], [2.4, { r: [3, 8], l: [-7, 2], lean: 4, crouch: 2, wide: 5 }], [3, {}]],
    torim4: [[0, {}], [.4, { r: [-6, 6], l: [6, 6], crouch: 6, wide: 6 }], [.9, { r: [-8, -8], l: [8, -8], lean: -2, hop: 14 }], [1.2, { r: [-10, -5], l: [10, -5], lean: 1, hop: 10, wide: 5 }], [1.5, { r: [-8, 2], l: [8, 2], lean: 2, crouch: 5, wide: 8 }], [2.4, { r: [-7, 4], l: [7, 4], crouch: 4, wide: 7 }], [3, {}]],
  };

  // ================= pictures =================
  // every move is painted in the hybrid form's own blues and golds (Nick)
  const F1 = '#1b4674', F2 = '#2f6ea6', F3 = '#4d9ac2', F4 = '#8cc0d4', G1 = '#a87c34', G2 = '#c9a44e', G3 = '#dcc682';
  const BLUE = { w: G3, a: F4, b: F3, c: F2, d: F1 }, GOLD = { l: G3, m: G2, d: G1 }, INK = '#10101c';
  // a sheet of cells of 2 x 2: paint into it, then it is laid down with a line round everything
  const SEE = .7; // how solid the fire is (Nick: a bit see-through)
  function sheet() {
    const M = new Map(), key = (i, j) => (i + 4096) * 8192 + (j + 4096);
    const put = (i, j, c) => M.set(key(i, j), c);
    const dot = (x, y, r, c) => { const i = x / 2, j = y / 2, k = r / 4; // r = how wide, in pixels
      if (k <= .5) return put(floor(i), floor(j), c);
      for (let a = floor(i - k); a <= i + k; a++) for (let b = floor(j - k); b <= j + k; b++) if ((a + .5 - i) ** 2 + (b + .5 - j) ** 2 <= k * k + .1) put(a, b, c); };
    // a tapering stroke from one point to another
    const line = (x0, y0, x1, y1, r0, r1, c) => { const n = max(1, Math.ceil(hypot(x1 - x0, y1 - y0))); for (let s = 0; s <= n; s++) { const v = s / n; dot(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, r0 + (r1 - r0) * v, typeof c === 'function' ? c(v) : c); } };
    const lay = (g, edge) => {
      const was = g.globalAlpha; g.globalAlpha = was * SEE;
      if (edge) { g.fillStyle = edge; for (const k of M.keys()) { const i = floor(k / 8192) - 4096, j = (k % 8192) - 4096; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!M.has(key(i + a, j + b))) g.fillRect((i + a) * 2, (j + b) * 2, 2, 2); } }
      for (const [k, c] of M) { g.fillStyle = c; g.fillRect((floor(k / 8192) - 4096) * 2, ((k % 8192) - 4096) * 2, 2, 2); }
      g.globalAlpha = was;
    };
    return { dot, line, lay };
  }
  // fire, painted as on the form's wings: a blue coat with a dark rim, a lighter one in it, and yellow at the heart
  const COATS = [[F2, 1.15, 1, F1], [F3, .8, .66], [G1, .55, .42], [G2, .34, .24]];
  function coats(g, paint) { const A = window.TORIART; const S = A.sheet(); for (const [col, len, wid] of COATS) paint(S, col, len, wid, A); S.lay(g, F1); }
  // a leg in that fire, from the hip to the foot, with three or four tongues for talons
  function burning(g, pts, a, open, size, toes = [-.8, .8, 0]) {
    const t = performance.now() / 1000, [F, E] = [pts[pts.length - 1], pts[pts.length - 2]], back = atan2(E[1] - F[1], E[0] - F[0]);
    coats(g, (S, col, len, wid, A) => {
      S.band(pts, pts.map(() => 7 * wid * size), col);
      for (let i = 0; i < 5; i++) { const v = (i + .5) / 5, n = min(pts.length - 2, floor(v * (pts.length - 1))), f = v * (pts.length - 1) - n, x = pts[n][0] + (pts[n + 1][0] - pts[n][0]) * f, y = pts[n][1] + (pts[n + 1][1] - pts[n][1]) * f;
        A.tongue(S, x, y, back + (i % 2 ? .55 : -.55), (9 + 4 * v) * len * size, 6 * wid * size, t, i + floor(F[0]), col); }
      for (const [i, n] of toes.entries()) A.tongue(S, F[0], F[1], a + n * open, 13 * len * size, 5 * wid * size, t, i + 9, col);
    });
  }
  // the leg of a phoenix: a tuft of blue feathers at the hip, a slim golden shank, three long toes ahead and one behind, each with a pale hooked claw. The fire trails off behind the knee
  function talon(g, hx, hy, fx, fy, a, open, step, behind, size = 1) {
    const dx = fx - hx, dy = fy - hy, kx = hx + dx * .45 - dy * .12, ky = hy + dy * .45 + abs(dx) * .12;
    burning(g, [[hx, hy], [kx, ky], [fx, fy]], a, open, size * 1.1, [2.6, -.8, .8, 0]);
  }
  // an arm become a wing: long feathers fanned from the shoulder, the outer ones longest. spread 0..1
  function wing(g, x, y, a, turn, len, spread, step, flat = .72) {
    const t = performance.now() / 1000, way = (b) => atan2(sin(b) * flat, cos(b));
    coats(g, (S, col, l, w, A) => {
      for (let i = 8; i >= 0; i--) { const u = i / 8; A.tongue(S, x, y, way(a - turn * u * 1.25 * spread), len * (1.12 - .5 * u) * (.35 + .65 * l), 13 * w, t, i + step, col); }
      // the arm itself along the leading edge
      const b = way(a + turn * .06); S.band([[x, y], [x + cos(b) * len * .55, y + sin(b) * len * .55]], [9 * w, 4 * w], col);
    });
  }
  // the path a talon or a wing has just cut: a crescent, thick in the middle of its youth, breaking up as it fades. k = 0..1 of its life
  function swipe(g, x, y, r, from, to, k, wide, flat = .72) {
    if (k >= 1 || k < 0) return; const way = to > from ? 1 : -1;
    crescentFire(g, { n: 1, t0: from * 100 }, performance.now(), k, r, wide, (v) => { const a = from + (to - from) * v; return [x + cos(a) * r, y + sin(a) * r * flat, a]; }, way);
  }
  // one flame on a sheet, along a: blue outside, lighter in it, yellow at the heart
  function flame(S, x, y, a, len, wid, t, seed) {
    const A = window.TORIART;
    for (const [col, l, w, edge] of COATS) { A.tongue(S, x, y, a, len * l, wid * w, t, seed, col, edge); S.disc(x, y, wid * w * .45, wid * w * .45, col, edge); }
  }
  // a feather shaken loose, turning as it sinks
  function feather(g, x, y, a, c) { const S = sheet(); S.line(x - cos(a) * 3, y - sin(a) * 2, x + cos(a) * 3, y + sin(a) * 2, 1, 3, (v) => (v < .3 ? GOLD.m : c)); S.lay(g, BLUE.d); }
  const DRIFT = [];
  const shed = (x, y, n, seed, now, floorY) => { for (let i = 0; i < n; i++) DRIFT.push({ x, y, vx: (rnd(seed + i) - .5) * 90, vy: -20 - rnd(seed + i + 9) * 60, a: rnd(seed + i + 3) * 6, t0: now, floor: floorY, c: i % 2 ? BLUE.a : BLUE.b }); };
  function drift(g, q, now) { const t = (now - q.t0) / 2000, x = q.x + q.vx * t * (1 - t * .5) + sin(t * 9 + q.a) * 5, y = min(q.floor, q.y + q.vy * t + 90 * t * t); feather(g, x, y, q.a + sin(t * 8 + q.a) * .9, q.c); }

  // where a foot or a wing is at each moment of a blow. u: 0..1 drawing back, 1..2 striking, 2..3 coming back
  const moment = (p, m) => (p.t < m.wu ? p.t / m.wu : p.t < m.wu + m.act ? 1 + (p.t - m.wu) / m.act : min(3, 2 + (p.t - m.wu - m.act) / m.rec));
  const ease = (v) => 1 - (1 - clamp(v, 0, 1)) ** 3;
  function limbs(g, p, A, now) {
    const m = A.m, u = moment(p, m), a = A.a, c = cos(a), s = sin(a), n = A.n, step = floor(now / 140), face = c >= 0 ? 1 : -1;
    const lift = (n === 4 ? (u < .9 ? 14 * ease(u / .9) : u < 1.5 ? 14 * (1 - (u - .9) / .6) : 0) : (u > .6 && u < 2.5 ? 3 : 0));
    const hx = p.x + c * 2, hy = p.y - 14 - lift;
    if (n === 1 || n === 2) {
      if (u > 2.5) return;
      const out = u < 1 ? .35 * u : u < 1.2 ? .35 + .65 * ease((u - 1) / .2) : u < 2 ? 1 : 1 - (u - 2) * 1.3;
      const rise = n === 2 ? 12 : -1, side = n === 2 ? (u < 1.1 ? .7 : -.25) * face : 0; // the second one comes up from below
      const fx = hx + cos(a + side) * 29 * max(.2, out), fy = hy + sin(a + side) * 21 * max(.2, out) - rise * clamp(out, 0, 1) + (1 - clamp(out, 0, 1)) * 9;
      talon(g, hx, hy, fx, fy, atan2(fy - hy, fx - hx), .6 + .4 * clamp(out, 0, 1), step, s < -.5);
    } else if (n === 3) {
      if (u < .2 || u > 2.6) return;
      const t = u < 1 ? 0 : ease(u < 2 ? (u - 1) * 1.15 : 1), turn = face, b = a + turn * (-2.1 + 3.5 * t);
      const spread = u < 1 ? .35 + .65 * u : u < 2.2 ? 1 : 1 - (u - 2.2) * 2;
      wing(g, p.x + c * 3, p.y - 23 - lift, b, turn, 44 * (u < 1 ? .55 + .45 * u : 1), clamp(spread, .1, 1), step);
    } else {
      if (u < .35 || u > 2.15) return;
      // wings open at the top of the leap, both talons come down together
      if (u < 1.7) for (const e of [-1, 1]) wing(g, p.x + e * 4, p.y - 25 - lift, e > 0 ? -.55 - (u > 1.1 ? (u - 1.1) * -1.6 : 0) : PI + .55 + (u > 1.1 ? (u - 1.1) * -1.6 : 0), -e, 30 * ease((u - .35) / .6), 1, step, 1);
      const down = u < 1 ? 0 : ease((u - 1) / .45);
      for (const e of [-1, 1]) {
        const fx = p.x + c * (8 + 20 * down) - s * 9 * e, fy = p.y + s * (6 + 14 * down) + c * 6 * e - lift - 14 + 12 * down;
        talon(g, p.x - s * 3 * e, hy, fx, fy, atan2(.55 + .5 * (1 - down), c * .9 || .01), .7 + .5 * down, step + e, s < -.5);
      }
    }
  }

  // ---------- Phoenix Brand in pictures ----------
  // the pirate in the middle of the change: the arms ARE the wings, from the shoulder, and below the knee the legs are a bird's.
  // Everything is one drawing, so nothing floats beside the body
  let SHEET = null;
  // the colour the pirate wears at a spot under the middle of the body, and its shade
  function worn(c, y) {
    const d = c.getImageData(70, y, 20, 1).data; let q = [58, 66, 96];
    for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200 && d[i] + d[i + 1] + d[i + 2] > 90) { q = [d[i], d[i + 1], d[i + 2]]; break; }
    return [1, .68].map((k) => 'rgb(' + q.map((n) => Math.round(n * k)).join() + ')');
  }
  // own = what a move other than the Brand says about its pose: height, wings, no striking talons
  function hybrid(g, p, s, o, m, now, own = {}) {
    const A = window.TORIART, u = own.u ?? moment(p, m), h = own.h ?? height(p, m), t = now / 1000;
    const bare = ['unarmed', 'knuckles'].includes(s.weapon), look = { ...s, weapon: 'unarmed', stow: bare || own.hold ? s.stow : s.weapon };
    const change = u < 1 ? clamp((u - .08) / .42, 0, 1) : u < 2.5 ? 1 : clamp((3 - u) * 2, 0, 1); // how far the arms and legs have turned
    const meet = {}, pull = change > .42 ? { R: 1, L: 1 } : null;
    // a weapon is painted first, on its own: what is in the hands is lifted off and carried by the wings
    let grip = null; if (own.hold && !bare) { window.PX.paint(s, { ...o, meet: {}, pull: { R: 1, L: 1 } }); const L = window.CHUNK && window.CHUNK.last; if (L) grip = { r: L.r, l: L.l, cells: L.held }; }
    const R = window.PX.paint(look, { ...o, meet, pull });
    if (!SHEET) { SHEET = document.createElement('canvas'); SHEET.width = 160; SHEET.height = 140; }
    const c = SHEET.getContext('2d'); c.clearRect(0, 0, 160, 140); c.imageSmoothingEnabled = false; window.PX.place(c, R, { x: 56, y: 40 });
    const x0 = round(p.x / 2) * 2, y0 = round((p.y - h) / 2) * 2, f = R.flip ? -1 : 1, side = o.dir === 1 || o.dir === 3, back = o.dir === 2;
    const tall = meet.R && change > .35 && !own.legs ? 2 * round(5 * ease((change - .35) / .45)) : 0; // bird legs are longer than a man's: they stand him taller
    const at = (q) => [x0 + (q[0] * 2 - 24) * f, y0 + q[1] * 2 + 1 - 61 - tall];
    const paste = (rows) => g.drawImage(SHEET, 0, 0, 160, rows, x0 - 24 - 56, y0 - 61 - 40 - tall, 160, rows);
    if (change <= .05 || !meet.R) { paste(140); return; }
    const hipY = 2 * meet.hip + 1, kneeY = round((hipY + (61 - hipY) * .25) / 2) * 2 + 1, legsBird = change > .35;
    // where the wings are: high while they open, one great beat as the pirate leaves the ground, spread and low at the blow
    const up = own.up ?? (u < .68 ? -.5 + 1.55 * ease(u / .68) : u < 1 ? 1.05 - 1.6 * ease((u - .68) / .32) : u < 1.3 ? -.55 + 1.6 * ease((u - 1) / .3) : u < 2 ? .75 : u < 2.25 ? .75 - 1.2 * ease((u - 2) / .25) : -.45 + .25 * sin(u * 6));
    const k = 1.4 * (.35 + .65 * ease(change)) * (own.size ?? 1), open = .25 + .75 * ease(change);
    const arms = side ? [{ sh: meet.L, dir: f, far: 1, up: min(.95, up + .5) }, { sh: meet.R, dir: -f, far: 0, up: min(.7, up + .25) }] : [meet.L, meet.R].map((sh) => ({ sh, dir: (sh[0] - 12) >= 0 ? 1 : -1, far: 0, up }));
    // the form seen from the side, in perspective: both wings sweep back behind him, the far one higher and smaller, the near one bigger and lower, over his body.
    // In a blow they come round to the front
    const turned = own.fire && side; if (turned) for (const W of arms) { W.dir = own.forward ? f : -f; W.size = W.far ? .7 : .94; W.up = W.far ? up * .65 + .85 : up * .8 - .08; }
    const faint = (draw) => (own.pale ? pale(g, .7, draw) : draw());
    const wingOf = (W) => (own.fire ? (draw) => draw() : faint)(() => { const S = A.sheet(), q = at(W.sh); if (own.fire) return A.flameWing(g, q[0], q[1], W.dir, W.up, W.flex ? open * W.flex.open : open, k * (W.size || 1), W.far, t, 1.3, .9, W.flex); A.wing(S, q[0], q[1], W.dir, W.up, W.flex ? open * W.flex.open : open, k, W.far, t * 3, 1.3, .88, 2.0, W.flex); S.lay(g); });
    // a wing that beats like a bird's: the elbow comes after the shoulder and the hand after the elbow, it half folds on the way up and the feathers stream behind
    if (own.flap) for (const W of arms) {
      const to = (lag, part) => { const x = own.flap(lag) + .07 * sin(t * 8 - part * 1.3 + W.dir); return turned ? x * (W.far ? .65 : .8) + (W.far ? .85 : -.08) : side ? x * .8 + (W.far ? .4 : .12) : x; };
      const vel = own.flap(0) - own.flap(.016);
      W.up = to(0, 0); W.flex = { elbow: to(.024, 1), hand: to(.05, 2), drag: clamp(vel * 1.1, -.55, .55), open: 1 - clamp(vel * .9, 0, .38) };
    }
    const winged = change > .42;
    // the shoulder of the shirt goes on over the root of the wing: that is where the arm leaves the body
    const sleeve = (W) => { if (own.hold) return; const q = at(W.sh), r = meet.sleeve || { m: '#3a5a9a', d: '#283c6a' }, S = A.sheet(); S.band([[q[0] - W.dir * 2, q[1]], [q[0] + W.dir * 4 * cos(W.up), q[1] - 4 * sin(W.up)]], [6, 5], r.m, r.d); S.lay(g, null, null, null, true); };
    // the legs
    const struck = !own.calm && u >= 1.93 && u < 2.55, a = p.face, legs = () => {
      const S = A.sheet();
      for (const [e, far] of [[-1, side ? 1 : 0], [1, 0]]) {
        // the talons of the Brand
        const hits = struck, reach = 13;
        const kx = x0 + (side ? (e * 4 + 1) * f : e * 6), ky = y0 + kneeY - 61 - 1 - tall, air = h > 2;
        let ax, ay, toe, wide = .65, size = 1.05;
        if (hits) { ax = kx + cos(a) * reach + (side ? 0 : e * 7); ay = y0 + sin(a) * reach * .5 + (side ? e * 2 : 0) - 1; toe = atan2(sin(a) * .7 + .35, cos(a) + (side ? 0 : e * .5)); wide = .9; size = 1.3; }
        else if (air) { ax = kx - (side ? 5 * f : -e * 4); ay = ky + 17; toe = side ? (f > 0 ? .7 : PI - .7) : PI / 2 - e * .35; wide = .8; size = 1.1; }
        else { ax = kx + (side ? f * 2 : e * 3); ay = y0 - 2; toe = side ? (f > 0 ? .08 : PI - .08) : PI / 2 - e * .6; }
        if (own.fire) burning(g, [[kx, ky - 6], [kx, ky], [ax, ay]], toe, wide, size); else A.leg(S, kx, ky, ax, ay, toe, wide, size, far);
      }
      S.lay(g);
    };
    // fire pouring off the change
    if (u < 1) faint(() => { const S = A.sheet(); for (let i = 0; i < 18; i++) { const q = (u * 2.6 + rnd(i + 30)) % 1, b = rnd(i) * PI * 2, d = 30 + 40 * (1 - q), px = x0 + cos(b) * d, py = y0 - 20 + sin(b) * d * .6; if (own.fire) A.tongue(S, px, py, -PI / 2 + .4 * cos(b), 8 + 10 * q, 4 + 3 * q, t, i, q > .6 ? A.FIRE[2] : A.FIRE[1]); else A.feather(S, px, py, b, 4 + 5 * q, 2.5 + q, [q > .6 ? A.C.light : A.C.cyan, A.C.white, 0]); } S.lay(g, null); });
    // the wings behind the body and the sleeves over their roots; seen from behind it is the other way round
    if (!back && winged) for (const W of arms) if (!(own.hold && side && !W.far)) wingOf(W);
    // the combo's own legs: the pirate's own, hip to shoe, with a knee that bends, and only a coat of blue fire and small talons over them
    const jointed = () => {
      const len = 61 - hipY, L1 = len * .53, L2 = len * .55, k = len / 21, hx = x0, hy = y0 + hipY - 61 - 1 - tall;
      const c0 = cos(a), s0 = sin(a), cloth = worn(c, 40 + hipY + 5), shoe = worn(c, 40 + 58);
      const footAt = (e, q) => [hx + e * (side ? 2 : 3) + c0 * q[0] * k * 1.25, hy + s0 * .6 * q[0] * k + q[1] * k];
      for (const e of [-1, 1]) {
        const H = [hx + e * (side ? 1 : 3), hy - 1], F = footAt(e, own.legs(e, 0)), dx = F[0] - H[0], dy = F[1] - H[1];
        const d = clamp(hypot(dx, dy), 3, L1 + L2 - .3), base = atan2(dy, dx), bend = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1));
        const out = abs(c0) > .35 ? (c0 > 0 ? 1 : -1) : -e, K = [H[0] + cos(base - bend * out) * L1, H[1] + sin(base - bend * out) * L1];
        const E = [H[0] + cos(base) * d, H[1] + sin(base) * d], shin = atan2(E[1] - K[1], E[0] - K[0]), far = e < 0 && side ? 1 : 0;
        // the foot points along the ground when he stands, and along the leg in a kick
        const kick = clamp((d - len * .8) / (len * .2), 0, 1) * clamp((len - (E[1] - H[1])) / (len * .5), 0, 1), toe = kick > .5 ? shin : side ? (f > 0 ? 0 : PI) : PI / 2 - e * .7;
        const T = [E[0] + cos(toe) * 4, E[1] + sin(toe) * 4];
        // the sweep of a talon that is moving fast
        const was = [2, 1].map((n) => footAt(e, own.legs(e, n))), sweep = hypot(F[0] - was[0][0], F[1] - was[0][1]);
        if (sweep > 9) pale(g, .5, () => { const S = A.sheet(); S.band([was[0], was[1], E], [1, 3, 6], A.C.cyan, A.C.blue); S.band([was[0], was[1], E], [1, 1, 2], A.C.white); S.lay(g, null); });
        const S = A.sheet();
        S.band([H, K, E], [6, 5.2, 4.6], cloth[far ? 1 : 0], cloth[1]);
        S.band([E, T], [5, 3.6], shoe[far ? 1 : 0], shoe[1]); S.lay(g, A.C.ink, null, null, true);
        // in the form coat and talons are fire too: tongues that climb the leg, and three hooks of blue-white flame at the toe
        if (own.fire) {
          {
            const G = A.sheet();
            for (const [col, len, wid] of [[A.FIRE[1], 1.15, 1], [A.FIRE[2], .8, .66], [A.GLOW[0], .55, .42], [A.GLOW[1], .34, .24]]) {
              G.band([[(H[0] + K[0]) / 2, (H[1] + K[1]) / 2], K, E], [5 * wid, 6 * wid, 6 * wid], col);
              for (let i = 0; i < 6; i++) { const v = i / 5, x = v < .4 ? H[0] + (K[0] - H[0]) * (.4 + v * 1.5) : K[0] + (E[0] - K[0]) * (v - .4) / .6, y = v < .4 ? H[1] + (K[1] - H[1]) * (.4 + v * 1.5) : K[1] + (E[1] - K[1]) * (v - .4) / .6; A.tongue(G, x + (i % 2 ? 2 : -2), y + 1, -PI / 2 + (i % 2 ? .45 : -.45) - .3 * out, (7 + 4 * v) * len, 4.4 * wid, t * 1.2, i + e * 5, col); }
              for (const n of [-1, 0, 1]) { const b = toe + n * .55; A.tongue(G, E[0], E[1], b, 9 * len, 3.6 * wid, t, n + e * 3 + 9, col); }
            }
            G.lay(g, A.FIRE[0]);
          }
          continue;
        }
        // the coat: thin enough to see the leg through, with tongues of fire trailing from the shin
        pale(g, .5, () => {
          const G = A.sheet();
          G.band([[(H[0] + K[0]) / 2, (H[1] + K[1]) / 2], K, E], [6, 6.4, 6], A.C.cyan, A.C.light);
          for (let i = 0; i < 4; i++) { const q = (i + .5) / 4, x = K[0] + (E[0] - K[0]) * q, y = K[1] + (E[1] - K[1]) * q; A.feather(G, x - out * 2, y, shin + PI + out * (.5 + .15 * sin(t * 14 + i * 2 + e)), 4 + 2 * rnd(i + e + 3), 2.4, [A.C.light, A.C.white, 0]); }
          G.lay(g, null);
        });
        const C = A.sheet();
        for (const n of [-1, 0, 1]) { const b = toe + n * .55, m = [T[0] + cos(b) * 2.5, T[1] + sin(b) * 2.5]; C.band([T, m, [m[0] + cos(b + .8 * out) * 2, m[1] + sin(b + .8 * out) * 2]], [2, 1.6, .6], far ? A.C.goldD : A.C.gold, A.C.goldD); }
        C.lay(g);
      }
    };
    if (legsBird && own.legs) { paste(40 + hipY + 1); jointed(); } else if (legsBird) { paste(40 + kneeY - 1); legs(); } else paste(140);
    if (!back) for (const W of arms) { if (winged && !(side && W.far)) sleeve(W); }
    else if (winged) for (const W of arms) { wingOf(W); sleeve(W); }
    // in the form the wings ARE the arms, from the shoulder: the near one lies over the body
    if (own.hold && winged) {
      if (side && !back) for (const W of arms) if (!W.far) wingOf(W);
      const J = arms.map((W) => { const q = at(W.sh); return { W, q, ...A.joints(q[0], q[1], W.dir, W.up, W.flex ? open * W.flex.open : open, k * (W.size || 1), 1.3, W.flex) }; });
      // no arm is left to see: feathers start right at the shoulder and lie over the root of each wing
      for (const { W, q, elbow, wrist } of J) {
        if (side && W.far && !back) continue;
        {
          const F = A.sheet();
          for (const [col, len, wid] of [[A.FIRE[1], 1.1, 1.15], [A.FIRE[2], .78, .8], [A.GLOW[0], .55, .55], [A.GLOW[1], .34, .34]]) {
            F.band([q, elbow, wrist], [9 * wid, 7 * wid, 2.6 * wid], col);
            for (let i = 0; i < 7; i++) { const v = i / 6, a = v < .5 ? q : elbow, b = v < .5 ? elbow : wrist, w = v < .5 ? v * 2 : v * 2 - 1, x = a[0] + (b[0] - a[0]) * w, y = a[1] + (b[1] - a[1]) * w; A.tongue(F, x, y, PI / 2 - W.dir * (.3 + .6 * v), (9 + 6 * sin(v * PI)) * len, 5.4 * wid, t, i + W.dir * 7, col); if (i % 2) A.tongue(F, x, y - 2, -PI / 2 - W.dir * .7, 9 * len, 4 * wid, t * 1.3, i, col); }
          }
          F.lay(g, A.FIRE[0]);
        }
      }
      // his face stays clear of his own fire
      if (meet.top) paste(40 + 2 * meet.top + 1);
      if (grip) {
        // each thing goes with the hand it was in: seen from the side, the hand that leads goes to the wing that reaches forward
        // seen from the side the right hand goes to the near wing
        const wingFor = (hand) => (side ? J.find((j) => !j.W.far === (hand === 'r')) : J.find((j) => j.W.dir === (((grip[hand][0] - 24) * f) >= 0 ? 1 : -1))) || J[0];
        const cells = grip.cells, at2 = new Map(cells.map((v, i) => [v[0] + ',' + v[1], i])), done = new Set();
        for (let i = 0; i < cells.length; i++) {
          if (done.has(i)) continue; const part = [i]; done.add(i);
          for (let n = 0; n < part.length; n++) { const [cx, cy] = cells[part[n]]; for (let dx = -2; dx <= 2; dx += 2) for (let dy = -2; dy <= 2; dy += 2) { const j = at2.get((cx + dx) + ',' + (cy + dy)); if (j !== undefined && !done.has(j)) { done.add(j); part.push(j); } } }
          let hand = null, near = 9; for (const h2 of ['r', 'l']) if (grip[h2]) for (const j of part) { const d = hypot(cells[j][0] + 1 - grip[h2][0], cells[j][1] - grip[h2][1]); if (d < near) { near = d; hand = h2; } }
          let dx = 0, dy = 0; if (hand) { const w = wingFor(hand).wrist; dx = round((w[0] - (x0 + (grip[hand][0] - 24) * f)) / 2) * 2; dy = round((w[1] - (y0 + grip[hand][1] - 61 - tall)) / 2) * 2; }
          // with a black line round it, so that it stands out from the pale wing
          const at3 = (j) => [x0 + (f > 0 ? cells[j][0] - 24 : 22 - cells[j][0]) + dx, y0 + cells[j][1] - 61 - tall + dy - 1];
          g.fillStyle = '#08060a'; for (const j of part) { const [px, py] = at3(j); g.fillRect(px - 2, py, 6, 2); g.fillRect(px, py - 2, 2, 6); }
          for (const j of part) { const [px, py] = at3(j); g.fillStyle = cells[j][2]; g.fillRect(px, py, 2, 2); }
        }
      }
    }
    // the last of the wings coming off him as they close
    if (u > 2.5 && !winged) faint(() => { const S = A.sheet(); for (let i = 0; i < 12; i++) { const e = i % 2 ? 1 : -1, q = clamp((u - 2.5) * 2, 0, 1), px = x0 + e * (10 + 30 * rnd(i) * (.5 + q)), py = y0 - 44 + 26 * rnd(i + 5) - (own.fire ? 16 * q : -22 * q * q); if (rnd(i + 9) > q - .25) if (own.fire) A.tongue(S, px, py, -PI / 2, 11 * (1 - q * .6), 6 * (1 - q * .5), t, i, A.FIRE[1]); else A.feather(S, px, py, PI / 2 - e * (.9 - q * .5), 8, 3.5, [A.C.cyan, A.C.light, 0]); } S.lay(g, null); });
  }
  // the whole bird in the dive
  const whole = (p, m) => { const u = (p.t - m.wu) / m.act; return p.t >= m.wu && u >= BRAND.turn && u < BRAND.back; };
  const heading = (a) => atan2(sin(a) * .65 + .42, cos(a));
  function soar(g, p, B, now) {
    const m = B.m, A = window.TORIART, u = (p.t - m.wu) / m.act, h = height(p, m), t = now / 1000, dir = heading(B.a), x = p.x, y = p.y - 20 - h;
    const k = .5 + .42 * ease((u - BRAND.turn) / .16), flap = cos((u - BRAND.turn) * 11);
    // the light it leaves behind it
    for (let i = B.ghosts.length - 1; i >= 0; i--) { const q = B.ghosts[i], age = (now - q.t) / 200; if (age >= 1) { B.ghosts.splice(i, 1); continue; } const was = g.globalAlpha; g.globalAlpha = was * .34 * (1 - age); A.phoenix(q.x, q.y, dir, q.flap, q.t / 1000, q.k).lay(g, null, age < .5 ? A.C.cyan : A.C.blue); g.globalAlpha = was; }
    const last = B.ghosts[B.ghosts.length - 1]; if (!last || now - last.t > 55) B.ghosts.push({ x, y, flap, k, t: now });
    // the fire streaming off its back and wings
    coats(g, (F, col, len, wid) => { for (let i = 0; i < 13; i++) { const v = i / 12 * 2 - 1, back = 8 + 22 * abs(v), px = x - cos(dir) * back * k - sin(dir) * v * 74 * k, py = y - sin(dir) * back * k + cos(dir) * v * 74 * k; A.tongue(F, px, py, dir + PI + v * .35, (62 - 20 * abs(v)) * len * k, 19 * wid * k, t, i, col); } });
    A.phoenix(x, y, dir, flap, t, k).lay(g);
    const S = A.sheet(); for (let i = 0; i < 22; i++) { const q = (t * 3 + rnd(i)) % 1, back = 30 + 130 * q, sw = (rnd(i + 7) - .5) * 90 * (.4 + q), px = x - cos(dir) * back - sin(dir) * sw, py = y - sin(dir) * back + cos(dir) * sw; A.feather(S, px, py, dir + PI, 4 + 9 * (1 - q), 3 + 2 * (1 - q), [i % 3 ? A.C.cyan : A.C.gold, A.C.light, 0]); } S.lay(g, A.C.deep);
  }

  // the blow: rings and tongues of fire, the brand it leaves on the ground
  const STRIKES = []; STRIKES.flash = [];
  function sigil(g, q, k) { // two wings and a tail burnt on the ground
    const S = sheet(), R = 30 + 34 * ease(k * 3.5), fade = clamp((k - .55) / .45, 0, 1), col = (v) => (k < .12 ? BLUE.w : v < .5 ? BLUE.a : BLUE.b);
    const at = (x, y) => [q.x + x * R, q.y + y * R * .5];
    const stroke = (pts, w) => { for (let i = 0; i < pts.length - 1; i++) { if (rnd(i * 7 + pts[0][0] * 31) < fade * 1.2) continue; const [a, b] = at(...pts[i]), [c, d] = at(...pts[i + 1]); S.line(a, b, c, d, w, w, col); } };
    for (const e of [-1, 1]) for (let f = 0; f < 4; f++) stroke([[e * .08, .1 + f * .04], [e * (.45 + f * .02), -.15 + f * .2], [e * (1 - f * .14), -.6 + f * .32]], 5 - f * .5);
    stroke([[0, -.75], [0, .1]], 6); stroke([[0, -.75], [.14, -.9]], 4); for (const e of [-1, 0, 1]) stroke([[0, .2], [e * .18, .65], [e * .42, 1]], 4);
    for (let i = 0; i < 46; i++) { const b = i / 46 * PI * 2; if (rnd(i + 3) < fade || i % 6 === 5) continue; S.dot(q.x + cos(b) * R * 1.12, q.y + sin(b) * R * .58, 3, col(.7)); }
    S.lay(g, k < .5 ? BLUE.d : null);
  }
  function strike(g, q, now) {
    const k = (now - q.t0) / 750; if (k >= 1) return; const X = q.x, Y = q.y, step = floor(now / 60);
    // rings racing outward
    { const S = sheet(); for (const [late, col] of [[0, BLUE.w], [.07, BLUE.a], [.16, BLUE.b]]) { const u = (k - late) / .42; if (u <= 0 || u >= 1) continue; const r = 14 + 92 * ease(u); for (let i = 0; i < 90; i++) { if (rnd(i + late * 100) < (u - .45) * 1.8) continue; const b = i / 90 * PI * 2; S.dot(X + cos(b) * r, Y + sin(b) * r * .5, 7 * (1 - u) + 2, col); } } S.lay(g, BLUE.d); }
    // tongues of fire all round
    if (k < .5) { const S = sheet(); for (let i = 0; i < 16; i++) { const b = i / 16 * PI * 2, d = 14 + 52 * ease(k * 2.4), x0 = X + cos(b) * d, y0 = Y + sin(b) * d * .5, h = max(3, (34 - 70 * abs(k - .14)) * (.5 + .8 * rnd(i))), w = sin(k * 30 + i * 2.1) * 5; S.line(x0, y0, x0 + w, y0 - h * .55, 10, 5, BLUE.b); S.line(x0 + w, y0 - h * .55, x0 - w * .4 + cos(b) * 4, y0 - h, 5, 1, BLUE.c); S.line(x0, y0, x0 + w * .6, y0 - h * .35, 5, 2, BLUE.a); } S.lay(g, BLUE.d); }
    if (k < .12) { const F = sheet(); F.dot(X, Y - 10, 66 - k * 320, BLUE.w); for (let i = 0; i < 12; i++) { const b = i / 12 * PI * 2 + .2, L = 46 + 40 * (i % 2) + k * 200; F.line(X + cos(b) * 24, Y - 10 + sin(b) * 17, X + cos(b) * L, Y - 10 + sin(b) * L * .7, 6, 1, BLUE.w); } F.lay(g, BLUE.a); }
    if (k < .6) { const S = sheet(); for (let i = 0; i < 24; i++) { const b = rnd(i + 8) * PI * 2, d = 16 + k * (120 + 90 * rnd(i)), x = X + cos(b) * d, y = Y - 8 + sin(b) * d * .5 - sin(k * PI) * 28 * rnd(i + 2); S.line(x, y, x - cos(b) * 7, y - sin(b) * 4, 3, 1, i % 4 ? BLUE.a : GOLD.l); } S.lay(g, BLUE.d); }
  }

  // one blow of fire in the air: born at the contact, gone a moment later
  const BURSTS = [], LIFE = 720, MARKS = [], FLY = [];
  function burst(g, q, now) {
    const k = (now - q.t0) / LIFE, a = q.a, x = q.x, y = q.y, face = cos(a) >= 0 ? 1 : -1;
    if (q.n === 1) swipe(g, x + cos(a) * 6, y - 14 + sin(a) * 4, 34, a - 1.05 * face, a + .6 * face, k, 13);
    if (q.n === 2) swipe(g, x + cos(a) * 8, y - 18 + sin(a) * 4, 32, a + 1.5 * face, a - 1.1 * face, k, 13, .95);
    if (q.n === 3) { swipe(g, x + cos(a) * 3, y - 21, 54, a - 1.9 * face, a + 1.4 * face, k, 17); swipe(g, x + cos(a) * 3, y - 17, 40, a - 1.6 * face, a + 1.2 * face, k + .1, 8); }
    if (q.n === 4) {
      const X = x + cos(a) * 30, Y = y + sin(a) * 22, S = sheet(), r = 10 + 40 * ease(k);
      // a ring of flames that stands up round the blow and runs outward, each flickering its own way
      const F = window.TORIART.sheet();
      if (k < .85) for (let i = 0; i < 13; i++) { const b = i / 13 * PI * 2 + .2, x0 = X + cos(b) * r, y0 = Y + sin(b) * r * .5, h = (34 - 24 * abs(k - .25)) * (.55 + .7 * rnd(i)) * (1 - k * .7); flame(F, x0, y0, -PI / 2 + cos(b) * .5, max(5, h), 13 * (1 - k * .6), now / 1000, i); }
      F.lay(g, null);
      if (k < .2) { const F = sheet(); F.dot(X, Y - 4, 22 - k * 60, BLUE.w); F.lay(g, BLUE.a); }
    }
  }
  // what a talon leaves where it lands: three claw strokes and sparks
  function claws(g, q, now) {
    const k = (now - q.t0) / 480; if (k >= 1) return; const S = sheet(), L = q.big ? 22 : 15, b = q.a + PI / 2 + .5;
    for (let i = -1; i <= 1; i++) { const ox = q.x + cos(q.a) * i * 9, oy = q.y + sin(q.a) * i * 6, h = min(1, k * 4), t = clamp((k - .35) * 1.6, 0, 1); if (t >= h) continue; S.line(ox - cos(b) * L * (1 - 2 * t), oy - sin(b) * L * (1 - 2 * t), ox - cos(b) * L * (1 - 2 * h), oy - sin(b) * L * (1 - 2 * h), 1, 3, (v) => (v > .5 ? BLUE.w : BLUE.a)); }
    for (let i = 0; i < 7; i++) { const c = rnd(i + 4) * PI * 2, d = 6 + k * (q.big ? 34 : 22); S.dot(q.x + cos(c) * d, q.y + sin(c) * d, k < .5 ? 3 : 2, i % 2 ? BLUE.a : GOLD.l); }
    S.lay(g);
  }
  function crescent(g, q, now) {
    const d = (now - q.t0) / 1000 * CRESCENT.speed + 14; const x = q.x + cos(q.a) * min(d, CRESCENT.reach), y = q.y - 18 + sin(q.a) * min(d, CRESCENT.reach);
    const k = clamp((d - CRESCENT.reach) / 50, 0, .99);
    // one great arc of fire, two thin echoes of it behind
    for (const [back, r, wide, age] of [[34, 17, 4, .62], [20, 23, 7, .5], [0, 31, 17, .34]]) swipe(g, x - cos(q.a) * (back + 26), y - sin(q.a) * (back + 26), r, q.a - 1.2, q.a + 1.2, age + k * .6, wide, 1);
  }

  // X, Phoenix Pyreapple: he hangs in the air, spins with both wings out and throws blue fire high; it comes down all round him.
  // The blow pushes enemies away; the flames that fall heal him and the pirates near him and burn nobody
  const PYRE = { reach: 120, rise: 30, drops: 90, spin: .11, friends: 120 };
  const PYRES = new Map(), DROPS = [], SPLASH = [], WAVES = [], MEND = [];
  // all of this move is pale fire that can be seen through: the same drawings in lighter blues, thinned
  // solid, like the form (Nick): the number only fades a thing as it dies away
  function pale(g, alpha, draw) { const was = g.globalAlpha; g.globalAlpha = was * min(1, alpha / .6); try { draw(); } finally { g.globalAlpha = was; } }
  const hover = (p, m, now) => (p.t < m.wu ? PYRE.rise * ease((p.t / m.wu - .45) / .55) : p.t < m.wu + m.act ? PYRE.rise + 4 * sin(now / 90) : PYRE.rise * (1 - clamp((p.t - m.wu - m.act) / m.rec, 0, 1) ** 2));
  function pyreBody(g, p, s, o, m, now, W) {
    let B = PYRES.get(p); if (!B || B.m !== m) PYRES.set(p, B = { m, n: 0, fired: 0 });
    B.seen = now;
    const u = moment(p, m), h = hover(p, m, now), spin = u >= 1 && u < 2;
    // the two wings beat as he turns
    const up = u < 1 ? -.5 + 1.5 * ease(u) : spin ? .3 + .6 * sin((u - 1) * PI * 8) : .9 - 1.3 * ease(u - 2);
    const dir = spin ? [0, 1, 2, 3][floor((p.t - m.wu) / PYRE.spin) % 4] : o.dir;
    if (spin && !B.fired) {
      B.fired = 1; WAVES.push({ x: p.x, y: p.y, t0: now });
      for (const q of [W.player, ...[...W.mates.values()].filter((q) => q.seen && !q.away)]) if (q === p || hypot(q.x - p.x, q.y - p.y) < PYRE.friends) MEND.push({ q, t0: now });
    }
    const want = spin || u >= 2 ? floor(PYRE.drops * clamp((p.t - m.wu) / (m.act * .85), 0, 1)) : 0;
    for (; B.n < want; B.n++) {
      const i = B.n, b = i * 2.399, d = 22 + (PYRE.reach - 16) * Math.sqrt(rnd(i + 3));
      DROPS.push({ x0: p.x + cos(b) * 26, y0: p.y - 34 - h, x: p.x + cos(b) * d, y: p.y + sin(b) * d * .62, t0: now, dur: 560 + 220 * rnd(i), high: 62 + 56 * rnd(i + 9), i });
    }
    hybrid(g, p, s, { ...o, dir }, m, now, { h, up, calm: true, fire: true, hold: true });
  }
  function drop(g, q, now) {
    const A = window.TORIART, k = (now - q.t0) / q.dur; if (k >= 1) { SPLASH.push({ x: q.x, y: q.y, t0: now, i: q.i }); return true; }
    const at = (v) => [q.x0 + (q.x - q.x0) * v, q.y0 + (q.y - q.y0) * v - sin(v * PI) * q.high];
    const [x, y] = at(k), [px, py] = at(max(0, k - .05)), S = A.sheet();
    const size = q.i % 4 ? .85 : 1.15; flame(S, x, y, atan2(y - py, x - px) + PI, 30 * size, 13 * size, now / 1000, q.i); S.lay(g, null);
  }
  function splash(g, q, now) {
    const A = window.TORIART, k = (now - q.t0) / 340; if (k >= 1) return; const S = A.sheet(), h = 24 * sin(min(1, k * 1.4) * PI);
    for (const [dx, tall, w] of [[-7, .55, 9], [7, .65, 9], [0, 1, 12]]) flame(S, q.x + dx * (1 + k), q.y, -PI / 2 + dx * .03, 6 + h * tall, w * (1 - k * .6), now / 1000, q.i + dx);
    for (let i = 0; i < 6; i++) { const b = rnd(q.i * 6 + i) * PI * 2, d = 6 + 22 * k; S.disc(q.x + cos(b) * d, q.y + sin(b) * d * .5 - sin(k * PI) * 10, 2.4 * (1 - k) + .6, 2.4 * (1 - k) + .6, i % 3 ? A.C.light : A.C.gold); }
    S.lay(g, null);
  }
  // the push: a ring of wind and fire racing out, and two arms of flame turning round him while he spins
  function wave(g, q, now) {
    const A = window.TORIART, k = (now - q.t0) / 1400;
    const R = sheet();
    for (const [late, col] of [[0, BLUE.w], [.05, BLUE.a], [.11, BLUE.b]]) { const u = (k - late) / .3; if (u <= 0 || u >= 1) continue; const r = 16 + PYRE.reach * ease(u); for (let i = 0; i < 100; i++) { if (rnd(i + late * 100) < (u - .5) * 2) continue; const b = i / 100 * PI * 2; R.dot(q.x + cos(b) * r, q.y + sin(b) * r * .62, 8 * (1 - u) + 2, col); } }
    R.lay(g, BLUE.d);
    if (k < .95) { const S = A.sheet(), fade = clamp((k - .75) / .2, 0, 1); for (const arm of [0, PI]) for (let i = 0; i < 22; i++) { const back = i / 22, b = arm + (now - q.t0) / 95 - back * 2.6, r = (34 + 70 * ease(k * 3)) * (1 - back * .25), x = q.x + cos(b) * r, y = q.y + sin(b) * r * .62; if (rnd(i + arm) > fade) A.feather(S, x, y, atan2(cos(b) * .62, -sin(b)) + PI, 17 * (1 - back) + 5, 8 * (1 - back) + 2.5, [back < .3 ? A.C.light : back < .65 ? A.C.cyan : A.C.blue, A.C.white, 0]); } S.lay(g, A.C.deep); }
  }
  // the healing aura, on everyone it heals for as long as it does: a circle of fire underfoot, a mantle of blue flame round the body,
  // and lights rising through it. Three layers, so that the pirate stands inside it
  const auraK = (M, now) => { const t = (now - M.t0) / 1000; return { t, q: M.q, in: ease(t * 3), out: clamp((t - 3.3) / .7, 0, 1) }; };
  function auraFloor(g, M, now) {
    const { t, q, in: a, out } = auraK(M, now); if (t >= 4) return; const A = window.TORIART, was = g.globalAlpha, X = q.x, Y = q.y - 1, R = 46 * a * (1 - out * .4) + 2 * sin(t * 7);
    for (const [r, alpha, col] of [[1, .11, A.C.cyan], [.68, .12, A.C.light], [.36, .18, A.C.white]]) { g.globalAlpha = was * alpha * (1 - out); g.fillStyle = col; g.beginPath(); g.ellipse(X, Y, R * r, R * r * .46, 0, 0, PI * 2); g.fill(); }
    g.globalAlpha = was * .5 * (1 - out);
    const S = A.sheet();
    for (let i = 0; i < 64; i++) { const b = i / 64 * PI * 2; if (i % 16 < 13) S.disc(X + cos(b + t * 1.6) * R, Y + sin(b + t * 1.6) * R * .46, 2, 1.6, i % 16 < 3 ? A.C.white : A.C.cyan); }
    for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2 - t * 1.2, x = X + cos(b) * R * .8, y = Y + sin(b) * R * .8 * .46; A.feather(S, x, y, atan2(cos(b) * .46, -sin(b)), 13 * a, 6, [A.C.light, A.C.white, 0]); }
    // a ring goes out from his feet each second: the heartbeat of it
    const beat = t % 1; if (beat < .6) { const r = R * (.3 + 1.2 * beat / .6); for (let i = 0; i < 56; i++) { const b = i / 56 * PI * 2; if (rnd(i + floor(t)) < beat * 1.3 - .2) continue; S.disc(X + cos(b) * r, Y + sin(b) * r * .46, 2.4 * (1 - beat) + .8, 1.8 * (1 - beat) + .6, A.C.light); } }
    S.lay(g, null); g.globalAlpha = was;
  }
  function auraFront(g, M, now) {
    const { t, q, out } = auraK(M, now); if (t >= 4) return; const A = window.TORIART, S = A.sheet(), was = g.globalAlpha;
    for (let i = 0; i < 9; i++) { const v = (t * .85 + rnd(i)) % 1, x = q.x + (rnd(i + 5) < .5 ? -1 : 1) * (14 + 20 * rnd(i + 11)) + sin(t * 4 + i) * 3, y = q.y - 4 - 68 * v, k = (1 - v) * 3.4 + 2; if (rnd(i + 40) < out) continue;
      if (i % 3) { S.band([[x - k, y], [x + k, y]], [2.6, 2.6], A.C.white, A.C.cyan); S.band([[x, y - k], [x, y + k]], [2.6, 2.6], A.C.white, A.C.cyan); } else A.feather(S, x, y + 5, -PI / 2 + sin(t * 3 + i) * .5, k * 2.6, k * 1.2, [A.C.gold, A.C.goldL, 0]); }
    // two threads of light winding up round him
    for (const e of [0, PI]) for (let i = 0; i < 14; i++) { const v = (t * .7 + i * .022) % 1, b = v * PI * 5 + e; if (sin(b) < 0 || rnd(i + 60) < out) continue; S.disc(q.x + cos(b) * (22 - 8 * v), q.y - 2 - 26 * v + sin(b) * 5, 1 + i * .14, 1 + i * .12, i > 10 ? A.C.white : A.C.light); }
    g.globalAlpha = was * .6; S.lay(g, A.C.blue); g.globalAlpha = was;
  }
  function pyreThings(add, g, now) {
    for (const [p, B] of PYRES) if (p.state !== 'attack' || p.move !== B.m || now - B.seen > 200) PYRES.delete(p);
    for (let i = DROPS.length - 1; i >= 0; i--) { const q = DROPS[i]; if (now < q.t0 || now - q.t0 > q.dur + 100) { if (now - q.t0 >= q.dur) SPLASH.push({ x: q.x, y: q.y, t0: now, i: q.i }); DROPS.splice(i, 1); continue; } add(q.y + 40, () => pale(g, .72, () => { if (drop(g, q, now)) q.t0 = now - q.dur - 101; })); }
    const old = (L, life) => { for (let i = L.length - 1; i >= 0; i--) if (now - L[i].t0 > life || now < L[i].t0) L.splice(i, 1); };
    old(SPLASH, 340); old(WAVES, 1400); old(MEND, 4000);
    for (const q of SPLASH) add(q.y + 4, () => pale(g, .72, () => splash(g, q, now)));
    for (const q of WAVES) add(q.y - 30, () => pale(g, .55, () => wave(g, q, now)));
    for (const q of MEND) { add(q.q.y - 34, () => pale(g, 1, () => auraFloor(g, q, now))); add(q.q.y - 14, () => { if (now - q.t0 < 3700) mending(g, q.q, now); }); add(q.q.y + 3, () => pale(g, 1, () => auraFront(g, q, now))); }
  }
  const pyreClear = () => { PYRES.clear(); for (const L of [DROPS, SPLASH, WAVES, MEND]) L.length = 0; };
  // the moment it goes off: enemies round him are thrown back (its owner's machine says who), and everybody hears it
  function pyre(F, mv, c, mine, W) {
    W.noise(.9, .16, 700); W.tone(330, .7, 'triangle', .1, 520); W.tone(880, .9, 'sine', .06, 440, .1);
    if (!mine) return;
    const p = W.player; W.shake(6);
    for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < PYRE.reach + e.r && W.clear(p.x, p.y, e.x, e.y)) W.damage(e, mv, atan2(e.y - p.y, e.x - p.x));
  }

  // X awakened: the fire goes up all at once and throws back everything round him
  function pillar_(F, mv, c, mine, W) {
    W.noise(1.6, .24, 160); W.noise(.7, .16, 1800); W.tone(55, 1.4, 'sine', .25, -12); W.tone(220, 1.2, 'triangle', .1, 660); W.tone(880, 1.4, 'sine', .06, 440, .15);
    if (!mine) return;
    const p = W.player; W.shake(20); W.freeze(.1);
    for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < 150 + e.r && W.clear(p.x, p.y, e.x, e.y)) W.damage(e, mv, atan2(e.y - p.y, e.x - p.x));
  }

  // C, Blue Transmigration Flame: a rush. He is on them in one beat of the wings, kicks, cuts with a wing from either side,
  // kicks them into the air, a flurry of talons, both wings crossed, and a turning heel that drives them into the ground
  // v = the moment in the move · w = its share of the damage · at = which side of them he is on · h = how high he is
  const RUSH = { reach: 190, ahead: 70, stand: 27, wide: 55, slam: 80, all: 420, hold: 1.75, beats: [
    { v: .12, w: 30, kind: 'kick', at: 0, h: 0 }, { v: .21, w: 30, kind: 'kick', at: 1.1, h: 0 }, { v: .30, w: 30, kind: 'wing', side: 1, at: -1.1, h: 0 },
    { v: .39, w: 30, kind: 'wing', side: -1, at: .5, h: 0 }, { v: .49, w: 40, kind: 'rise', at: 0, h: 8 },
    { v: .57, w: 18, kind: 'kick', at: -.8, h: 28 }, { v: .625, w: 18, kind: 'kick', at: .8, h: 32 }, { v: .68, w: 18, kind: 'kick', at: -.3, h: 28 }, { v: .735, w: 18, kind: 'kick', at: .3, h: 32 },
    { v: .82, w: 48, kind: 'cross', at: 0, h: 30 }, { v: .93, w: 140, kind: 'axe', at: 0, h: 0 }] };
  const RUSHES = new Map(), CUTS = [];
  const gv = (p, m) => (p.t - m.wu) / m.act;
  // the spot in front, as far as the ground goes
  function centre(p, W) {
    let d = RUSH.ahead; const at = (d) => [p.x + cos(p.face) * d, p.y + sin(p.face) * d];
    for (; d > 0; d -= 8) { const [x, y] = at(d); if (W.walkable(x, y) && W.clear(p.x, p.y, x, y)) break; }
    return at(max(0, d));
  }
  const nextBeat = (v) => RUSH.beats.findIndex((b) => v < b.v + .03);
  // how high he is: between one blow and the next, and the leap before the heel comes down
  function rise(v) {
    const B = RUSH.beats; if (v < B[0].v) return 6 * sin(clamp(v / B[0].v, 0, 1) * PI);
    if (v >= .84) return v < .9 ? 30 + 46 * ease((v - .84) / .06) : 76 * (1 - clamp((v - .9) / .03, 0, 1) ** 2);
    let i = B.length - 1; while (i > 0 && v < B[i].v) i--; const a = B[i], b = B[i + 1] || a;
    const f = clamp((v - a.v) / max(.01, b.v - a.v), 0, 1); return a.h + (b.h - a.h) * ease(f) + (b !== a ? 9 * sin(f * PI) : 0);
  }
  // to the place he strikes from: in short steps, never through a wall or into the sea
  function goTo(p, x, y, part, W) {
    const nx = p.x + (x - p.x) * part, ny = p.y + (y - p.y) * part;
    if (W.walkable(nx, ny) && W.clear(p.x, p.y, nx, ny) && !W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + p.r)) { p.x = nx; p.y = ny; }
  }
  function gale(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(200, mv.wu, 'triangle', .08, 560); W.noise(mv.wu, .06, 800); }
    if (p.t < mv.wu) return;
    if (!mv.off) {
      mv.off = 1; const T = aim(p, W); if (T) p.face = atan2(T.y - p.y, T.x - p.x);
      [mv.cx, mv.cy] = T ? [T.x, T.y] : centre(p, W); mv.a = p.face; mv.n = 0; mv.got = new Set();
      W.noise(.3, .16, 1200);
    }
    if (mv.landed) return;
    const v = gv(p, mv), X = mv.cx, Y = mv.cy;
    p.invuln = max(p.invuln, .08); p.ghost = true; p.trFly = 1;
    const i = nextBeat(v), b = RUSH.beats[i < 0 ? RUSH.beats.length - 1 : i], a = mv.a + PI + b.at;
    goTo(p, X + cos(a) * RUSH.stand, Y + sin(a) * RUSH.stand * .75, min(1, dt * 22), W);
    p.face = atan2(Y - p.y, X - p.x);
    while (mv.n < RUSH.beats.length && v >= RUSH.beats[mv.n].v) {
      const q = RUSH.beats[mv.n++], last = q.kind === 'axe'; let struck = 0;
      for (const e of W.targets()) {
        if (hypot(e.x - X, e.y - Y) > (last ? RUSH.slam : RUSH.wide) + e.r) continue;
        const first = !mv.got.has(e); mv.got.add(e); struck++;
        W.damage(e, { ...mv, atk: mv.atk * q.w / RUSH.all, knock: last ? 220 : 0, stag: last ? mv.stag : 8, rush: first && !last ? 1 : 0 }, atan2(e.y - Y, e.x - X));
      }
      if (last) { mv.landed = 1; down(p); W.noise(.9, .32, 450); W.tone(48, 1, 'sine', .26, -28); W.tone(880, .5, 'triangle', .07, 660); W.shake(struck ? 16 : 8); W.freeze(struck ? .18 : .05); }
      else {
        const big = q.kind === 'rise' || q.kind === 'cross';
        W.noise(big ? .22 : .08, big ? .15 : .09, q.kind === 'kick' ? 2400 : 1300); W.tone(q.kind === 'kick' ? 170 + mv.n * 14 : 440, big ? .24 : .1, 'sawtooth', .055, -80);
        if (struck) { W.shake(big ? 8 : 3); W.freeze(big ? .09 : .03); }
      }
    }
  }
  // the ones caught: they flinch, then go up with him, and come down with the heel
  function caught(e, now, mark) {
    const t = RUSH.hold - mark.t, up = ease((t - .72) / .16) * (1 - clamp((t - 1.6) / .08, 0, 1));
    return { lift: 2 * round((30 * up + (t < 1.6 ? 1.5 * abs(sin(now / 45)) : 0)) / 2) };
  }
  // what each blow leaves in the air
  function cut(g, q, now) {
    const A = window.TORIART, k = (now - q.t0) / q.life; if (k >= 1) return;
    pale(g, (q.kind === 'kick' ? .7 : .85) * (1 - clamp((k - .5) / .5, 0, 1)), () => {
      const S = A.sheet(), X = q.x, Y = q.y, c = cos(q.a), sn = sin(q.a);
      // a great curved stroke of feathers: from = where it starts, turn = how far round, r = how wide
      const sweep = (from, turn, r, w, flat) => swipe(g, X, Y, r, from, from + turn, k, w * 1.25, flat);
      // the three claws of a talon
      const claws = (dx, dy, a, len) => { for (const o of [-10, 0, 10]) { const nx = -sin(a) * o, ny = cos(a) * o, l = len * (o ? .8 : 1) * ease(k * 3), x0 = X + dx + nx - cos(a) * len / 2, y0 = Y + dy + ny - sin(a) * len / 2; flame(S, x0 + cos(a) * l, y0 + sin(a) * l, a + PI, max(4, l), 11 * (1 - k * .6), now / 1000, o + q.n); } };
      const pop = (r) => { for (let i = 0; i < 9; i++) { const b = i / 9 * PI * 2 + q.n, d = r * (.35 + ease(k * 1.8)); S.band([[X + cos(b) * d * .4, Y + sin(b) * d * .4], [X + cos(b) * d, Y + sin(b) * d]], [6 * (1 - k), 1], i % 3 ? A.C.white : A.C.gold); } };
      const dirA = atan2(sn, c || .01);
      if (q.kind === 'kick') { const e = q.n % 2 ? 1 : -1; sweep(dirA - e * 1.3, e * 2.4, 28, 7, .85); claws(8 + e * 4, (q.n % 3 - 1) * 8, dirA + e * .9, 40); pop(17); }
      else if (q.kind === 'wing') sweep(dirA - q.side * 2.1, q.side * 3.6, 46, 12, .72);
      else if (q.kind === 'rise') { sweep(PI * .85, -PI * 1.15 * (c >= 0 ? 1 : -1), 40, 11, 1.3); claws(0, -14, -PI / 2, 60); pop(34); }
      else { sweep(dirA - 2.3, 4, 62, 14, .8); sweep(dirA + 2.3, -4, 62, 14, .8); claws(0, 0, PI / 4, 70); claws(0, 0, PI * .75, 70); pop(40); }
      S.lay(g, A.C.deep);
    });
  }

  // the fire that stands up out of the ground where he lands
  function pillar(g, q, now) {
    const A = window.TORIART, k = (now - q.t0) / 900; if (k >= 1) return;
    pale(g, .6 * (1 - clamp((k - .55) / .45, 0, 1)), () => {
      const S = A.sheet(), H = 190 * ease(k * 3), W = 36 * (1 - k * .5);
      for (const i of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { const e = i / 8 * 2 - 1, x = q.x + e * W, h = H * (1 - e * e * .55) * (.75 + .25 * sin(now / 45 + i * 2)); flame(S, x, q.y, -PI / 2 + e * .12, max(6, h), 24 - 9 * abs(e), now / 1000, i); }
      for (let i = 0; i < 26; i++) { const b = rnd(i) * PI * 2, d = 20 + 150 * k * (.5 + rnd(i + 3) * .5), x = q.x + cos(b) * d, y = q.y + sin(b) * d * .55 - 60 * sin(k * PI) * rnd(i + 9); A.feather(S, x, y, b, 14 * (1 - k) + 4, 6 * (1 - k) + 2, [i % 3 ? A.C.light : A.C.gold, A.C.white, 0]); }
      S.lay(g, A.C.deep);
    });
  }
  const PILLARS = [];
  // nothing about it holds still: these say, moment by moment, how far he leans (+ = into the blow) and where his wings are
  const LEAN = [[0, 0], [.06, .25], [.105, .42], [.125, -.62], [.165, .1], [.185, .2], [.235, .2], [.27, -.42], [.305, .55], [.35, -.38], [.395, -.55], [.45, .4], [.475, .55], [.505, -.85], [.545, -.15], [.572, -.65], [.598, -.1], [.627, -.75], [.653, -.15], [.682, -.6], [.708, -.05], [.737, -.8], [.785, -.45], [.825, .6], [.85, 0], [.925, 0], [.935, .5], [.97, .15], [1, 0]];
  const FLAP = [[0, 1.1], [.09, .1], [.12, 1], [.17, .2], [.21, .9], [.265, 1.2], [.31, -.75], [.355, 1.2], [.40, -.75], [.45, 1], [.50, -.65], [.545, 1], [.572, -.1], [.598, .95], [.627, -.1], [.653, .95], [.682, -.1], [.708, .95], [.737, -.1], [.79, 1.25], [.825, -.8], [.86, .2], [.9, 1.2], [.935, -.75], [1, .1]];
  // the wings' own line: smooth through every beat, so that they never stop dead at the top or bottom
  function beat(v) {
    const K = FLAP; if (v <= K[0][0]) return K[0][1];
    let i = 1; while (i < K.length - 1 && v > K[i][0]) i++;
    const a = K[i - 1], b = K[i], a0 = K[i - 2] || a, b1 = K[i + 1] || b, T = b[0] - a[0], f = clamp((v - a[0]) / T, 0, 1), f2 = f * f, f3 = f2 * f;
    const m0 = (b[1] - a0[1]) / (b[0] - a0[0]) * T * .6, m1 = (b1[1] - a[1]) / (b1[0] - a[0]) * T * .6;
    return (2 * f3 - 3 * f2 + 1) * a[1] + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * b[1] + (f3 - f2) * m1;
  }
  function curve(K, v) { if (v <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (v < K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i], f = (v - a) / (b - a); return x + (y - x) * f * f * (3 - 2 * f); } return K[K.length - 1][1]; }
  // the whole turns: a cartwheel into the second kick, head over heels before the heel comes down
  const roll = (v) => [[.175, .235], [.85, .925]].reduce((a, [f, t]) => a + (v > f && v < t ? PI * 2 * ((v - f) / (t - f)) : 0), 0);
  const FEET = {
    1: [[0, 3, 21], [.05, -6, 14], [.1, 6, 18], [.17, -6, 9], [.21, 25, 1], [.238, 13, -11], [.27, -8, 16], [.31, 10, 12], [.36, -9, 14], [.4, 8, 17], [.45, -7, 11], [.49, -11, 14], [.54, -3, 8], [.57, 25, -4], [.598, 9, 11], [.627, -9, 16], [.652, -2, 7], [.68, 24, 6], [.708, 8, 14], [.737, -10, 15], [.785, -6, 11], [.825, 13, 16], [.86, 2, 6], [.9, 7, 3], [.918, -4, 10], [.938, 14, 18], [.975, 9, 21], [1, 3, 21]],
    '-1': [[0, -3, 21], [.05, -9, 16], [.09, -8, 7], [.12, 25, 5], [.143, 17, -9], [.18, -8, 14], [.21, -13, 11], [.27, 8, 14], [.31, -12, 11], [.36, 8, 15], [.4, -11, 13], [.445, 3, 17], [.468, -7, 8], [.49, 17, -16], [.51, 1, -24], [.545, -12, 6], [.57, -12, 15], [.6, -3, 7], [.627, 25, 2], [.652, 9, 13], [.68, -10, 15], [.71, -2, 6], [.737, 24, -8], [.77, 6, -2], [.8, -7, 16], [.825, -13, 12], [.86, -2, 5], [.893, -8, -20], [.91, 6, -25], [.93, 23, 13], [.955, 18, 21], [1, -3, 21]],
  };
  // a smooth line through them: a foot never stops dead on the way
  function foot(e, v) {
    const K = FEET[e]; if (v <= K[0][0]) return [K[0][1], K[0][2]];
    let i = 1; while (i < K.length - 1 && v > K[i][0]) i++;
    const a = K[i - 1], b = K[i], a0 = K[i - 2] || a, b1 = K[i + 1] || b, T = b[0] - a[0], f = clamp((v - a[0]) / T, 0, 1), f2 = f * f, f3 = f2 * f;
    return [1, 2].map((j) => { const m0 = (b[j] - a0[j]) / (b[0] - a0[0]) * T * .8, m1 = (b1[j] - a[j]) / (b1[0] - a[0]) * T * .8; return (2 * f3 - 3 * f2 + 1) * a[j] + (f3 - 2 * f2 + f) * m0 + (-2 * f3 + 3 * f2) * b[j] + (f3 - f2) * m1; });
  }
  const OW = 440, OH = 340, OX = 220, OY = 250, SPARE = [];
  const canvas = () => { const c = SPARE.pop() || document.createElement('canvas'); c.width = OW; c.height = OH; return c; };
  // him, drawn aside first, so that all of him can lean, turn and stretch
  function place(g, c, q) {
    const cx = q.x, cy = q.y - 24 - q.h; g.save(); g.imageSmoothingEnabled = false;
    g.translate(cx, cy); g.rotate(q.turn); g.scale(q.sx, q.sy); g.translate(-cx, -cy);
    g.drawImage(c, q.ox, q.oy); g.restore();
  }
  function galeBody(g, p, s, o, m, now, W) {
    let B = RUSHES.get(p); if (!B || B.m !== m) RUSHES.set(p, B = { m, n: 0, trail: [], ghosts: [], off: null });
    B.seen = now;
    const v = gv(p, m), loose = (...a) => { const n = DRIFT.length; shed(...a); for (let i = n; i < DRIFT.length; i++) DRIFT[i].pale = 1; };
    const legsAt = (e, back) => foot(e, max(0, v - back * .013));
    if (v < 0) { const u = p.t / m.wu, rise0 = (x) => -.6 + 1.7 * ease(x); hybrid(g, p, s, o, m, now, { h: -4 * sin(clamp(u * 1.6, 0, 1) * PI), up: rise0(u), flap: (lag) => rise0(u - lag * 4.6), calm: true, fire: true, hold: true, legs: (e) => foot(e, 0) }); return; }
    // each blow leaves its mark where it falls, on every machine
    while (B.n < RUSH.beats.length && v >= RUSH.beats[B.n].v) {
      const q = RUSH.beats[B.n++], x = p.x + cos(p.face) * RUSH.stand, y = p.y + sin(p.face) * RUSH.stand * .75;
      if (q.kind === 'axe') { STRIKES.push({ x, y, a: p.face, f: 1, t0: now, pale: 1 }); PILLARS.push({ x, y, t0: now }); loose(x, y - 24, 22, floor(now) % 89, now, y + 6); }
      else { const high = q.h + (q.h ? 6 : 0); CUTS.push({ x, y: y - 20 - high, floor: y, a: p.face, kind: q.kind, side: q.side, n: B.n, t0: now, life: q.kind === 'kick' ? 190 : 340 }); if (q.kind !== 'kick') loose(x, y - 20 - high, 5, B.n * 13, now, y + 4); }
    }
    const f = cos(p.face) >= 0 ? 1 : -1, h = rise(v), turn = (curve(LEAN, v) + roll(v)) * f;
    // he stretches as he darts and flattens as the heel lands
    const last = B.trail[B.trail.length - 1], fast = last ? clamp(hypot(p.x - last.x, p.y - h - last.y) / 30, 0, .22) : 0, flat = v > .93 && v < .975 ? .24 * sin((v - .93) / .045 * PI) : 0;
    B.trail.push({ x: p.x, y: p.y - h, t: now }); while (B.trail.length > 1 && now - B.trail[0].t > 160) B.trail.shift();
    const flip = v > .18 && v < .23 ? [0, 1, 2, 3][floor((v - .18) / .0125) % 4] : o.dir;
    const c = B.off || (B.off = canvas()), c2 = c.getContext('2d'), ox = round(p.x / 2) * 2 - OX, oy = round((p.y - h) / 2) * 2 - OY;
    c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, OW, OH); c2.imageSmoothingEnabled = false; c2.translate(-ox, -oy);
    hybrid(c2, p, s, { ...o, dir: flip }, m, now, { h, up: beat(v), flap: (lag) => beat(v - lag), calm: true, size: .85, fire: true, hold: true, legs: legsAt });
    const q = { x: p.x, y: p.y, h, turn, sx: 1 + fast + flat, sy: 1 - fast * .5 - flat, ox, oy, t: now };
    // where he was a moment ago he can still be seen, fainter the longer ago
    while (B.ghosts.length && now - B.ghosts[0].t > 190) SPARE.push(B.ghosts.shift().c);
    const was = g.globalAlpha;
    for (const gh of B.ghosts) { if (now - gh.t < 45) continue; g.globalAlpha = was * .34 * (1 - (now - gh.t) / 190); place(g, gh.c, gh); }
    g.globalAlpha = was;
    place(g, c, q);
    const prev = B.ghosts[B.ghosts.length - 1];
    if (!prev || now - prev.t >= 45) { const keep = canvas(); keep.getContext('2d').drawImage(c, 0, 0); B.ghosts.push({ ...q, c: keep }); }
  }
  // the light left where he was a moment ago
  function streak(g, p, B, now) {
    const A = window.TORIART, T = B.trail; if (T.length < 2) return;
    pale(g, .34, () => { const S = A.sheet(), pts = T.map((q) => [q.x, q.y - 22]); S.band(pts, pts.map((_, i) => 1 + 17 * i / pts.length), A.C.cyan, A.C.blue); S.band(pts, pts.map((_, i) => 1 + 6 * i / pts.length), A.C.white); S.lay(g, null); });
  }
  function galeThings(add, g, now) {
    for (const [p, B] of RUSHES) {
      if (p.state !== 'attack' || p.move !== B.m || now - B.seen > 200) { RUSHES.delete(p); continue; }
      const v = gv(p, B.m); if (v > 0 && v < .95) add(p.y - 6, () => streak(g, p, B, now));
    }
    for (let i = CUTS.length - 1; i >= 0; i--) if (now - CUTS[i].t0 > CUTS[i].life || now < CUTS[i].t0) CUTS.splice(i, 1);
    for (const q of CUTS) add(q.floor + 40, () => cut(g, q, now));
    for (let i = PILLARS.length - 1; i >= 0; i--) if (now - PILLARS[i].t0 > 900 || now < PILLARS[i].t0) PILLARS.splice(i, 1);
    for (const q of PILLARS) add(q.y + 30, () => pillar(g, q, now));
  }

  // ================= what everybody sees =================
  const ACT = new Map(), SEEN = new WeakMap();
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'tori' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (p.fruit === 'tori' && p.state === 'attack' && m && clip === 'cast:toriz') { // an ability works whatever is in the hand
      flight(p, m, now); if (!whole(p, m)) hybrid(ctx, p, s, o, m, now, { fire: true, hold: true }); return true; }
    if (p.fruit === 'tori' && p.state === 'attack' && m && clip === 'cast:toricomet') {
      comet(p, m, now); const u = (p.t - m.wu) / m.act; if (!(u >= COMET.turn && u < 1)) hybrid(ctx, p, s, o, m, now, { fire: true, hold: true }); return true; }
    if (p.fruit === 'tori' && p.state === 'attack' && m && clip === 'cast:toripillar') { pillarBody(ctx, p, s, o, m, now, W); return true; }
    if (p.fruit === 'tori' && p.state === 'attack' && m && clip === 'cast:toristorm') { // high over his own storm, both wings beating
      const u = moment(p, m); hybrid(ctx, p, s, o, m, now, { h: 44 * ease(p.t / m.wu) * (1 - clamp((p.t - m.wu - m.act) / m.rec, 0, 1) ** 2), up: u < 1 ? -.7 + .3 * u : u < 2 ? .5 + .6 * sin(p.t * 8) : .9 - 1.3 * ease(u - 2), calm: true, fire: true, hold: true }); return true; }
    if (p.fruit === 'tori' && p.state === 'attack' && m && clip === 'cast:toric') { galeBody(ctx, p, s, o, m, now, W); return true; }
    if (p.fruit === 'tori' && p.state === 'attack' && m && clip === 'cast:toripyre') { pyreBody(ctx, p, s, o, m, now, W); return true; }
    // the hybrid form: his own picture for as long as it lasts, and a moment more while the wings close
    const up = p.fruit === 'tori' && (me ? risen(p) : !!(p.fk && p.fk[0])); let F = FORMS.get(p);
    if (up && (!F || F.off)) FORMS.set(p, F = { born: now, last: now, x: p.x, y: p.y, go: 0, ph: 0, ghosts: [] });
    if (F && !up && !F.off) F.off = now;
    if (F && (p.state === 'dead' || (F.off && now - F.off >= 300))) { FORMS.delete(p); F = null; }
    const hand = bare(p.wb.kind) && (me ? p.claw !== 0 : !!p.claws), flying = () => { if (!F) return false; formBody(ctx, p, s, o, m, now, F, hand, clip); return true; };
    if (!on || p.state !== 'attack' || !m) return flying();
    const own = /^cast:torim(\d)/.exec(clip || '');
    if (own) { if (!F) ACT.set(p, { m, n: +own[1], a: p.face, seen: now }); }
    else if (!/^light\d/.test(clip || '') || !(me ? m.tr4 : m.c > 0 && m.c % 4 === 0)) return flying();
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return flying();
    const id = SEEN.get(p); if (id && id.m === m && p.t >= id.t) { id.t = p.t; return flying(); }
    SEEN.set(p, { m, t: p.t });
    const seed = floor(now) % 97;
    if (F && own) return flying();
    if (own) { const n = +own[1]; BURSTS.push({ x: p.x, y: p.y, a: p.face, n, t0: now }); shed(p.x + cos(p.face) * 26, p.y - (n === 4 ? 8 : 20) + sin(p.face) * 18, n >= 3 ? 5 : 2, seed, now, p.y + 2); }
    else { FLY.push({ x: p.x, y: p.y, a: p.face, t0: now, fire: !!F }); shed(p.x + cos(p.face) * 20, p.y - 20, 4, seed, now, p.y + 2); }
    return flying();
  }
  // ================= G, the hybrid form =================
  // wings and a coat of blue fire for a while: he hovers, crosses water, is quicker, and the wings strike farther
  const HY = { dur: 15, cd: 45, speed: 1.15, reach: 1.35, over: 3 }; // over = how long past its time the form lasts above water before it carries him back
  const water = (x, y, W) => { const P = W.place(), L = window.PLACES; return !!P && L.cell(P, x, y) >= 0 && x > L.TS && y > L.TS && x < (P.w - 1) * L.TS && y < (P.h - 1) * L.TS && !!L.tile(P, x, y).water; };
  const risen = (p) => p.hyT > 0;
  function burstAt(p) { STRIKES.flash.push({ x: p.x, y: p.y - 28, t0: performance.now(), pale: 1, fire: 1 }); }
  function fold(p, W) { p.hyT = 0; p.hyCd = HY.cd; burstAt(p); W.noise(.35, .07, 900); W.tone(520, .3, 'triangle', .05, -260); }
  function gear(p, W) {
    if (p.awake > 0) return true; // awake, the wings stay
    if (risen(p)) { if (water(p.x, p.y, W)) W.floater(p.x, p.y - 60, 'Not over water', '#aaa'); else fold(p, W); return true; }
    if (p.hyCd > 0) { W.floater(p.x, p.y - 54, `Hybrid Form: ${Math.ceil(p.hyCd)}s`, '#aaa'); return true; }
    if (p.state !== 'move' || p.z > 1) return true;
    p.hyT = HY.dur; p.hyOver = 0; p.hyLand = [p.x, p.y]; burstAt(p); W.cry('Hybrid Form!');
    W.tone(200, .5, 'triangle', .08, 500); W.noise(.55, .12, 1100); W.shake(4);
    return true;
  }
  function form(p, dt, W) {
    if (p.hyCd > 0) p.hyCd = max(0, p.hyCd - dt);
    if (!risen(p)) return;
    if (p.fruit !== 'tori') { p.hyT = 0; return; }
    p.hyT = max(.001, p.hyT - dt, p.awake || 0);
    const wet = water(p.x, p.y, W); if (!wet) { p.hyLand = [p.x, p.y]; p.hyOver = 0; }
    if (p.hyT > .001 || p.state !== 'move') return;
    // the time is up: on dry ground he folds his wings; over water they hold a moment longer, then bring him back
    if (!wet) return fold(p, W);
    p.hyOver += dt; if (p.hyOver > HY.over) { burstAt(p); p.x = p.hyLand[0]; p.y = p.hyLand[1]; p.vx = p.vy = 0; fold(p, W); }
  }
  // ================= the Awakening: hold the form key, at full mastery (a tap stays the Hybrid). 20 s awake, then 60 s of rest, as the others. New moves on the keys, built one at a time =================
  const AWAKE = { time: 20, cd: 60, hold: .6 };
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return;
    const top = (window.COMBAT.FRUITS.tori.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < top ? `Awakening: needs Phoenix mastery ${top} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0]; p.hyT = max(p.hyT || 0, AWAKE.time); p.hyOver = 0; p.hyLand = p.hyLand || [p.x, p.y]; burstAt(p);
    W.floater(p.x, p.y - 70, 'AWAKENING', '#dcc682', true); W.shake(10); W.noise(1.1, .2, 700); W.tone(110, .9, 'sine', .18, 180); [220, 330, 440].forEach((f, i) => W.tone(f, .5, 'triangle', .06, 120, i * .09));
  }
  function awaken(p, dt, W) {
    if (p.awake > 0) { p.awake -= dt; if (p.fruit !== 'tori') p.awake = 0; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; if (risen(p)) p.hyT = .001; } } // the wings fold as soon as he has ground under him
    else p.awakeCd = max(0, (p.awakeCd || 0) - dt);
    if (p !== W.player) return;
    if (p.fruit !== 'tori' || !W.input.down('gear')) p.trHold = 0;
    else if (p.trHold >= 0) { p.trHold += dt; if (p.trHold >= AWAKE.hold) { p.trHold = -1; wake(p, W); } }
  }

  // ================= Flame Comet: what is seen =================
  // painted ahead of time (tools/make_comet.py): the comet falling at three slants, and the ring bursting where it lands
  const pic = (src) => { const i = typeof Image === 'function' ? new Image() : {}; i.src = src; return i; };
  const COMETART = pic('fx/tori-comet.png'), BURSTART = pic('fx/tori-burst.png');
  const COMETS = new Map(), BLASTS = [];
  const feet = (p, m) => ({ x: p.x, y: p.y - 20 - height(p, m) });
  function comet(p, m, now) {
    let C = COMETS.get(p); if (!C || C.m !== m) COMETS.set(p, C = { m, tail: [], hit: 0, vx: 0, vy: 1 });
    C.seen = now; const u = (p.t - m.wu) / m.act, q = feet(p, m);
    if (u >= COMET.turn && u < 1) {
      const last = C.tail[C.tail.length - 1]; if (last) { const vx = q.x - last.x, vy = q.y - last.y; if (abs(vx) + abs(vy) > 1) { C.vx = C.vx * .5 + vx * .5; C.vy = C.vy * .5 + vy * .5; } }
      if (!last || now - last.t > 30) C.tail.push({ x: q.x, y: q.y, t: now });
      if (!C.turned) { C.turned = 1; STRIKES.flash.push({ x: q.x, y: q.y, t0: now, fire: 1 }); }
    }
    if (p.t >= m.wu + m.act && !C.hit) { C.hit = 1; BLASTS.push({ x: p.x + cos(p.face) * 14, y: p.y + sin(p.face) * 11, t0: now, sd: floor(now) % 97 }); }
  }
  const blit = (g, img, sx, sy, w, h, x, y, ax, ay, flip) => { // a painted frame, its own point (ax, ay) laid at (x, y), one of its pixels = 2 x 2
    if (!img.complete || !img.width) return; const sm = g.imageSmoothingEnabled; g.save(); g.imageSmoothingEnabled = false; g.translate(round(x / 2) * 2, round(y / 2) * 2); g.scale(flip ? -2 : 2, 2); g.drawImage(img, sx, sy, w, h, -ax, -ay, w, h); g.restore(); g.imageSmoothingEnabled = sm;
  };
  // fire drawn in toward him while he crouches
  function gather(g, p, m, now) {
    const A = window.TORIART, k = clamp(p.t / m.wu, 0, 1), y = p.y - 24 - height(p, m), t = now / 1000;
    pale(g, .75, () => {
      const S = A.sheet();
      for (let i = 0; i < 22; i++) { const v = (t * 2.2 + rnd(i)) % 1, a = i * 2.4 + v * 1.8, d = (1 - v) * (50 + 90 * rnd(i + 3)) + 10; flame(S, p.x + cos(a) * d, y + sin(a) * d * .7, a, (8 + 26 * v) * (.4 + k), 3 + 7 * v * k, t, i); }
      for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2 + t * 3, r = 20 + 34 * k; flame(S, p.x + cos(a) * r, p.y + sin(a) * r * .45, -PI / 2 + cos(a) * .3, 6 + 22 * k * (.6 + .4 * rnd(i + floor(t * 10))), 7, t, i + 40); }
      S.lay(g, A.C.deep);
    });
  }
  // the comet itself, with the embers it sheds
  function fly(g, p, C, now) {
    const m = C.m, q = feet(p, m), deg = atan2(abs(C.vx), max(.01, C.vy)) * 180 / PI, row = deg < 15 ? 0 : deg < 43 ? 1 : 2, n = floor(now / 45) % 8, A = window.TORIART, t = now / 1000;
    pale(g, .8, () => {
      const S = A.sheet();
      for (let i = 0; i < C.tail.length; i++) { const o = C.tail[i], age = (now - o.t) / 420; if (age >= 1) continue; for (let j = 0; j < 3; j++) { const a = rnd(i * 7 + j) * PI * 2, d = 8 + 46 * age * rnd(i + j * 3); flame(S, o.x + cos(a) * d, o.y + sin(a) * d - 14 * age, a, 14 * (1 - age) + 3, 6 * (1 - age) + 2, t, i + j); } }
      S.lay(g, A.C.deep);
    });
    blit(g, COMETART, n * 240, row * 240, 240, 240, q.x, q.y, 150, 190, C.vx < 0);
  }
  const BLAST_LIFE = 750;
  function blast(g, q, now, front) {
    const n = floor((now - q.t0) / BLAST_LIFE * 12); if (n < 0 || n >= 12) return;
    blit(g, BURSTART, n * 260, front ? 200 : 0, 260, 200, q.x, q.y, 130, 140);
  }
  // shock rings running out over the ground, dust and stones thrown up
  function shock(g, q, now) {
    const k = (now - q.t0) / 900; if (k < 0 || k >= 1) return; const was = g.globalAlpha;
    for (const [late, col] of [[0, '#ffffff'], [.12, G3], [.26, F4]]) { const v = (k - late) / .6; if (v <= 0 || v >= 1) continue; const r = 40 + 260 * (1 - (1 - v) ** 2), n = round(r * 2.4); g.globalAlpha = was * (1 - v); g.fillStyle = col; const w = v < .4 ? 4 : 2; for (let i = 0; i < n; i++) { const a = i / n * PI * 2; g.fillRect(round((q.x + cos(a) * r) / 2) * 2, round((q.y + sin(a) * r * .5) / 2) * 2, w, w); } }
    for (let i = 0; i < 46; i++) { const a = rnd(q.sd + i) * PI * 2, d = 24 + 150 * (1 - (1 - k) ** 2) * (.3 + .7 * rnd(i + 5)), h = sin(min(1, k * 1.3) * PI) * 60 * rnd(i + 11), w = 2 + 2 * floor(3 * rnd(i + 2) * (1 - k)); g.globalAlpha = was * (1 - k * k); g.fillStyle = ['#c8b48c', '#8a7458', '#5c4a3a'][i % 3]; g.fillRect(round((q.x + cos(a) * d) / 2) * 2, round((q.y + sin(a) * d * .5 - h) / 2) * 2, w, w); }
    g.globalAlpha = was;
  }

  // ================= X awakened, Fire Pillar (Nick picked this look): a twisting column of fire rises round him and floods the ground; it throws enemies back and heals him and the pirates near =================
  const PILLAR = { reach: 150, rise: 26 };
  // painted ahead of time (tools/make_pillar.py): 8 gathering, 5 shooting up, 8 standing, 6 lifting away · one flame cut in two: behind the pirate, then in front
  const PILLARART = pic('fx/tori-pillar.png'), FIRES = new Map();
  const lifted = (p, m) => (p.t < m.wu ? PILLAR.rise * ease((p.t / m.wu - .4) / .6) : p.t < m.wu + m.act ? PILLAR.rise + 3 * sin(p.t * 9) : PILLAR.rise * (1 - clamp((p.t - m.wu - m.act) / m.rec, 0, 1) ** 2));
  function pillarBody(g, p, s, o, m, now, W) {
    let F = FIRES.get(p); if (!F || F.m !== m) FIRES.set(p, F = { m, up: 0 });
    F.seen = now; const u = moment(p, m), h = lifted(p, m);
    if (p.t >= m.wu && !F.up) {
      F.up = now; BLASTS.push({ x: p.x, y: p.y, t0: now, sd: floor(now) % 97, rise: 1 });
    }
    if (p.t >= m.wu + m.act && !F.healed) { F.healed = 1; for (const q of [W.player, ...[...W.mates.values()].filter((q) => q.seen && !q.away)]) if (q === p || hypot(q.x - p.x, q.y - p.y) < PYRE.friends) MEND.push({ q, t0: now }); }
    // the wings: drawn in, then flung wide as the fire goes up, beating while it stands
    const up = u < 1 ? -.6 + .2 * u : u < 2 ? 1.05 + .2 * sin(p.t * 11) : 1.1 - 1.3 * ease(u - 2);
    hybrid(g, p, s, o, m, now, { h, up, calm: true, fire: true, hold: true });
  }
  function pillarFrame(m, at) { // at = seconds into the move
    const t = at - m.wu, stand = m.act - .1; if (t < 0) return min(7, max(0, floor(at / m.wu * 8)));
    if (t < .25) return 8 + floor(t / .05);
    if (t < stand) return 13 + floor((t - .25) / .06) % 8;
    const k = floor((t - stand) / .085); return k < 6 ? 21 + k : -1;
  }
  // the camera draws back a little while it stands, to take in the height of it
  function zoom(Z, W) {
    window.TORISTORM.zoom(Z, W);
    let v = 0; for (const [p, F] of FIRES) if (p.state === 'attack' && p.move === F.m && hypot(p.x - W.player.x, p.y - W.player.y) < 420) v = max(v, clamp((p.t - F.m.wu * .4) / .6, 0, 1) * clamp((F.m.wu + F.m.act + F.m.rec - p.t) / F.m.rec, 0, 1));
    if (v > 0) Z.v = max(Z.v, round((1 + .5 * v * v * (3 - 2 * v)) * 32) / 32);
  }
  function pillarThings(add, g, p, F) {
    const n = pillarFrame(F.m, p.t); if (n < 0) return;
    add(p.y - 3, () => pale(g, .92, () => blit(g, PILLARART, n * 190, 0, 190, 160, p.x, p.y, 95, 124)));
    add(p.y + 3, () => pale(g, .7, () => blit(g, PILLARART, n * 190, 160, 190, 160, p.x, p.y, 95, 124)));
  }

  // ================= the passives =================
  // 15% of every hit taken grows back over 4 s, and poison wears off twice as fast. Death is death: nothing here brings him back
  const HEAL = { share: .15, dur: 4 };
  const hurt = (e, dmg, poise, p) => { if (p.trHp == null) p.trHp = p.hp; }; // what he had before the blow: the game takes its share after this
  function mend(p, dt) {
    if (p.trHp != null) { const lost = p.trHp - p.hp; p.trHp = null; if (lost > 0 && p.hp > 0) (p.trMend || (p.trMend = [])).push({ left: lost * HEAL.share, rate: lost * HEAL.share / HEAL.dur }); }
    if (p.poison > 0) p.poison = max(0, p.poison - dt); // the game takes dt off as well: twice as fast
    if (!p.trMend) return;
    for (const q of p.trMend) { const h = min(q.left, q.rate * dt); q.left -= h; p.hp = min(p.maxHp, p.hp + h); }
    p.trMend = p.trMend.filter((q) => q.left > 1e-6); if (!p.trMend.length) p.trMend = null;
  }
  // while a wound closes an aura of fire wraps him, behind the body: a skin of light round the whole figure up past the head,
  // sharp tongues climbing its sides and tearing off the top, yellow streaks running up through it, a dark rim. In the game's
  // own 2x2 pixels, off the clock, so friends see the same
  const LICKS = [[-6, 3], [-7, 8], [-7, 13], [-6, 17], [-3, 20], [1, 21], [4, 19], [6, 17], [7, 13], [7, 8], [6, 3]]; // [aside, up]: where tongues start, in cells
  const HALF = [4, 6, 7, 7, 7, 7, 7, 7, 7, 7, 7, 8, 8, 8, 8, 8, 8, 7, 7, 6, 5, 3]; // half width of the skin, row by row from the feet
  function mending(g, p, now) {
    const x = round(p.x / 2), y = round((p.y - (p.z || 0)) / 2), t = floor(now / 70) * .07, F = new Map(), put = (c, r, v) => { const k = c * 100 + r; if (!(F.get(k)?.v >= v)) F.set(k, { c, r, v }); };
    for (let r = 0; r < HALF.length; r++) { // the skin, its edge waving upward
      const half = HALF[r] + sin(r * .75 - t * 11) * .8;
      for (let c = Math.ceil(-half); c <= floor(half); c++) put(c, r, half - abs(c) > 1.7 ? .001 : .14); // the inside is thin light, seen through
    }
    LICKS.forEach(([cx, cr], i) => { // the tongues: each grows, climbs a little and dies away, again and again
      const ph = (t * 1.9 + rnd(i + 3)) % 1, H = 6 * (.45 + .75 * sin(PI * ph)), out = cx / 8;
      for (let k = 0; k < H; k++) {
        const q = k / H, r = round(cr + ph * 3 + k), mid = cx + out * 3 * q + sin(k * .6 - t * 10 + i * 2) * 1.5 * q, half = 2.2 * (1 - q) ** .85;
        for (let c = Math.ceil(mid - half); c <= floor(mid + half); c++) put(c, r, .12 + (1 - abs(c - mid) / (half + .5)) * (1 - q) * .3);
        if (half < .5) put(round(mid), r, .08);
      }
      if (ph > .6) put(round(cx + out * 4 + sin(t * 6 + i) * 2), round(cr + H + 2 + (ph - .6) * 14), .2); // a spark torn off
    });
    for (let i = 0; i < 9; i++) { // yellow streaks running up through it, round the body
      const v = (t * 1.5 + rnd(i + 20)) % 1, side = i % 2 ? 1 : -1, r0 = floor(v * 22), at = side * ((HALF[min(HALF.length - 1, r0)] || 2) - 1.6 - (i % 3));
      for (let k = 0; k < 4 && r0 + k < HALF.length; k++) put(round(at + sin((r0 + k) * .5 - t * 8) * .7), r0 + k, k < 2 ? .6 : .48);
    }
    const dot = (c, r, col) => { g.fillStyle = col; g.fillRect((x + c) * 2, (y - r - 1) * 2, 2, 2); };
    const was = g.globalAlpha; g.globalAlpha = was * SEE;
    for (const { c, r } of F.values()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!F.has((c + a) * 100 + r + b) && r + b >= -1) dot(c + a, r + b, F1);
    for (const { c, r, v } of F.values()) { g.globalAlpha = was * SEE * (v < .01 ? .36 : 1); dot(c, r, v > .55 ? G3 : v > .4 ? G2 : v > .3 ? F4 : v > .13 ? F3 : v > .01 ? F2 : F4); }
    g.globalAlpha = was;
  }
  // him in the form, standing, gliding or striking. The wings never stop: slow beats at rest, fast ones on the move
  const FORMS = new Map();
  const curveAt = (K, u) => { if (u <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (u < K[i][0]) { const [a, x] = K[i - 1], [b, y] = K[i], f = (u - a) / (b - a); return x + (y - x) * f * f * (3 - 2 * f); } return K[K.length - 1][1]; };
  function formBody(g, p, s, o, m, now, F, hand, clip) {
    const dt = clamp((now - F.last) / 1000, 0, .1), go = clamp(hypot(p.x - F.x, p.y - F.y) / max(dt, .001) / 80, 0, 1); F.last = now; F.x = p.x; F.y = p.y;
    F.go += (go - F.go) * min(1, dt * 8); F.ph += dt * (5.5 + 5 * F.go);
    const age = (now - F.born) / 1000, shut = F.off ? clamp((now - F.off) / 300, 0, 1) : 0;
    const u = F.off ? 2.5 + .5 * shut : min(1.5, age * 2.2), own = /^cast:torim(\d)/.exec(clip || ''), n = !F.off && hand && p.state === 'attack' && m && own ? +own[1] : !F.off && p.state === 'attack' && m && !/^cast:/.test(clip || '') ? 5 : 0, q = n ? moment(p, m) : 0; // 5 = a blow of the weapon
    // the wings: their own beat, or the line of the blow they are striking
    const beatAt = (back) => .25 + .55 * sin(F.ph - back), sweepAt = (x) => curveAt([[0, .3], [.9, 1.25], [1.25, -.75], [2, -.6], [3, .25]], x);
    const flap = n >= 3 ? (lag) => sweepAt(q - lag * 4) : n ? (lag) => curveAt([[0, .3], [1, .95], [1.4, .2], [3, .25]], q - lag * 4) : (lag) => beatAt(lag * 14);
    // the legs hang loose and trail behind him as he goes; in a kick one snaps out
    const legs = (e, back) => {
      const rest = [e * 3 - 7 * F.go, 19.5 + 1.3 * sin(F.ph * .8 + e * 1.8 - back * .4) - 2 * F.go * (e > 0 ? 1 : .3)];
      if (!n || n === 3 || n === 5 || (n === 1 && e < 0) || (n === 2 && e > 0)) return rest;
      const x = max(0, q - back * .12), out = n === 2 ? [23, -3] : n === 4 ? [17 + e * 3, 9] : [24, 4], chamber = [-7, 9];
      return [0, 1].map((j) => curveAt([[0, rest[j]], [.8, chamber[j]], [1.25, out[j]], [2, out[j] * .9 + rest[j] * .1], [3, rest[j]]], x));
    };
    const h = (8 + 2 * sin(F.ph - 1)) * ease(age * 3) * (1 - shut) + (n === 4 ? 34 * sin(clamp(q / 1.2, 0, 1) * PI) - 8 * clamp((q - 1) / .2, 0, 1) * clamp((2.6 - q) / .5, 0, 1) : n === 2 ? 16 * sin(clamp((q - .8) / 1.3, 0, 1) * PI) : 0);
    if (n === 4) m.jetBlow = 1; // the game's own swing line stays off the slam too
    // each blow leaves its fire once, on every machine
    if (!n) F.hk = null; else if (q >= 1 && n !== 4 && !(F.hk === clip && p.t >= F.ht)) {
      F.hk = clip; F.ht = p.t; F.side = -(F.side || -1);
      const r = n === 1 ? 36 : n === 2 ? 32 : n === 3 ? m.range || 76 : n === 4 ? m.range || 70 : 30, ahead = n === 3 ? 0 : n === 4 ? 26 : 14;
      BLOWS.push({ x: p.x + cos(p.face) * ahead, y: p.y + sin(p.face) * ahead * .7, a: p.face, n, r, side: F.side, t0: now });
    } else if (n) F.ht = p.t;
    const way = cos(p.face) >= 0 ? 1 : -1;
    // 2 is a kick that carries him right over backwards, 4 a somersault into the ground, 3 a whirl with both wings out
    const turn = n ? (curveAt(TILT[n], q) - (n === 2 ? PI * 2 * ease((q - .95) / 1.1) : 0) + (n === 4 ? PI * 2 * ease((q - .3) / .8) : 0)) * way : 0;
    const dir = n === 3 && q > 1 && q < 1.9 ? [3, 0, 1, 2][floor((q - 1) / .225) % 4] : o.dir, flat = n === 4 && q > 1.2 && q < 1.8 ? .26 * sin((q - 1.2) / .6 * PI) : 0;
    const c = n || F.ghosts.length ? F.cv || (F.cv = canvas()) : null, c2 = c && c.getContext('2d'), ox = round(p.x / 2) * 2 - OX, oy = round((p.y - h) / 2) * 2 - OY;
    if (c) { c2.setTransform(1, 0, 0, 1, 0, 0); c2.clearRect(0, 0, OW, OH); c2.imageSmoothingEnabled = false; c2.translate(-ox, -oy); }
    hybrid(c2 || g, p, s, { ...o, dir }, m, now, { u, h, up: flap(0), flap, calm: true, size: n >= 3 ? .92 : .68, pale: true, legs, hold: true, fire: true, forward: n >= 3 && q > .9 && q < 2.4 });
    if (!c) return;
    // where he was a moment ago he can still be seen
    const here = { x: p.x, y: p.y, h, turn, sx: 1 + flat, sy: 1 - flat, ox, oy, t: now }, was = g.globalAlpha;
    while (F.ghosts.length && now - F.ghosts[0].t > 150) SPARE.push(F.ghosts.shift().c);
    for (const gh of F.ghosts) { if (now - gh.t < 40) continue; g.globalAlpha = was * .28 * (1 - (now - gh.t) / 150); place(g, gh.c, gh); }
    g.globalAlpha = was; place(g, c, here);
    const prev = F.ghosts[F.ghosts.length - 1];
    if (n && n !== 4 && q > .8 && q < 2.2 && (!prev || now - prev.t >= 40)) { const keep = canvas(); keep.getContext('2d').drawImage(c, 0, 0); F.ghosts.push({ ...here, c: keep }); }
  }
  // the fire a blow of the form leaves behind it, one shape for each: 1 a low crescent, 2 a rising one, 3 a whole ring, 4 the ground going up, 5 behind the weapon
  const BLOWS = [], BLOW = [0, 420, 460, 560, 0, 340, 300];
  // a pool of light on the air, three steps soft, that adds to whatever is under it
  function glow(g, x, y, rx, ry, col, a) {
    if (a <= 0 || rx < 2) return; const was = g.globalAlpha; g.fillStyle = col;
    for (const k of [1, .68, .4]) { g.globalAlpha = was * a * .2; g.beginPath(); g.ellipse(x, y, rx * k, ry * k, 0, 0, PI * 2); g.fill(); }
    g.globalAlpha = was;
  }
  // embers thrown off: little squares with a tail, slowing, then rising as fire does
  function embers(g, x, y, k, n, seed, reach, squash = .7) {
    for (let i = 0; i < n; i++) { const b = rnd(seed + i) * PI * 2, d = reach * (.4 + rnd(seed + i + 9)) * ease(k * 1.3), px = x + cos(b) * d, py = y + sin(b) * d * squash - 30 * k * k * rnd(seed + i + 3), size = k < .6 ? 4 : 2; if (rnd(seed + i + 5) < (k - .5) * 2) continue;
      g.fillStyle = [G2, G3, F3, F2][i % 4]; g.fillRect(round(px / 2) * 2, round(py / 2) * 2, size, size); g.fillRect(round((px - cos(b) * 5) / 2) * 2, round((py - sin(b) * 4) / 2) * 2, 2, 2); }
  }
  // a star of light where something lands
  function star(g, x, y, r, turn) {
    const A = window.TORIART; for (const [col, k] of [[F2, 1], [G2, .66], [G3, .4]]) { const S = A.sheet(); for (let i = 0; i < 8; i++) { const b = turn + i / 8 * PI * 2, L = r * (i % 2 ? .55 : 1) * (.55 + .45 * k); S.band([[x, y], [x + cos(b) * L, y + sin(b) * L]], [r * .34 * k, 1], col); } S.disc(x, y, r * .3 * k, r * .3 * k, col); S.lay(g, k === 1 ? F1 : null); }
  }
  // a shockwave: a broken ring that runs out and thins
  function ring(g, x, y, r, w, squash) {
    if (w < .6) return; const A = window.TORIART; const S = A.sheet(); for (const [col, k] of [[F2, 1], [F3, .6], [F4, .25]]) { for (let q = 0; q < 6; q++) { const pts = []; for (let i = 0; i <= 6; i++) { const b = q / 6 * PI * 2 + i / 6 * .85; pts.push([x + cos(b) * r, y + sin(b) * r * squash]); } S.band(pts, [1, w * k * .7, w * k, w * k, w * k, w * k * .7, 1], col); } } S.lay(g, null);
  }
  // the fire a blow leaves: a crescent with a white-hot heart, two thinner ones chasing it, tongues peeling off, sparks and a star where it ends
  function crescentFire(g, q, now, k, r, wide, path, f) {
    const A = window.TORIART, t = now / 1000, head = ease(k * 2.6), tail = clamp(k * 1.7 - .55, 0, 1), thin = 1 - k * k * .75;
    const arc = (S, v0, v1, off, w, col, edge, licks) => {
      if (v1 - v0 < .03 || w * thin < .6) return; const pts = [], ws = [];
      for (let i = 0; i <= 18; i++) { const u = i / 18, [x, y, b] = path(v0 + (v1 - v0) * u), px = x + cos(b) * off, py = y + sin(b) * off * .65; pts.push([px, py]); ws.push(max(.5, w * thin * sin(PI * clamp(u * .8 + .1, 0, 1)) ** 1.3 * (.55 + .65 * u)));
        if (licks && i % 2 === 0 && i > 1) A.tongue(S, px, py, b - f * (.75 + .3 * rnd(i)), w * (.9 + rnd(i + q.n)) * thin, w * .42 * thin, t, i + q.n * 11, col, edge); }
      S.band(pts, ws, col, edge);
    };
    const mid = path(tail + (head - tail) * .7); glow(g, mid[0], mid[1], r * 1.15, r * .8, F2, .5 * thin);
    const S = A.sheet();
    arc(S, max(0, tail - .12), head - .18, wide * .95, wide * .3, F2, null); arc(S, max(0, tail - .2), head - .3, -wide * .9, wide * .24, F3, null);
    for (const [col, w, edge] of [[F2, 1.25, F1], [F3, .9, null], [G1, .52, null], [G2, .36, null], [G3, .14, null]]) arc(S, tail, head, 0, wide * w, col, edge, w > .7);
    S.lay(g, F1);
    const [hx, hy] = path(head); if (k > .12 && k < .55) star(g, hx, hy, wide * 1.35 * sin((k - .12) / .43 * PI), t * 6);
    const [ex, ey] = path(.6); embers(g, ex, ey, k, 14 + q.n * 3, q.n * 31 + floor(q.t0) % 97, r * .9);
  }
  function blowFire(g, q, now) {
    const k = (now - q.t0) / BLOW[q.n]; if (k < 0 || k >= 1) return; const A = window.TORIART, t = now / 1000, c = cos(q.a), s = sin(q.a), f = c >= 0 ? 1 : -1;
    if (q.n === 6) { // on whoever was struck
      glow(g, q.x, q.y, 34, 30, F2, .7 * (1 - k)); if (k < .6) star(g, q.x, q.y, 24 * sin((k / .6) * PI * .8 + .4), q.a); ring(g, q.x, q.y, 8 + 30 * ease(k), 6 * (1 - k), .8); embers(g, q.x, q.y, k, 16, floor(q.t0) % 89, 46);
      return;
    }
    // the path of each blow, v = 0..1 along it: where the fire is and which way it faces
    const path = (v) => {
      if (q.n === 2) { const b = -1.25 + 2.7 * v; return [q.x + c * cos(b) * q.r, q.y - 20 + s * cos(b) * q.r * .5 - sin(b) * q.r, atan2(-sin(b), cos(b) * f)]; }
      const b = q.n === 3 ? q.a + f * (-2.4 + 6.1 * v) : q.a + (q.n === 5 ? q.side : 1) * f * (-1.3 + 2.3 * v);
      return [q.x + cos(b) * q.r, q.y - (q.n === 1 ? 12 : 20) + sin(b) * q.r * .62, b];
    };
    if (q.n === 3) { glow(g, q.x, q.y - 4, q.r * 1.2, q.r * .65, F2, .55 * (1 - k)); ring(g, q.x, q.y - 4, q.r * (.45 + .95 * ease(k)), 9 * (1 - k), .55); }
    // there is no 4: the slam leaves nothing behind (Nick)
    crescentFire(g, q, now, k, q.r, [0, 13, 14, 19, 0, 10][q.n], path, f);
  }
  // the whole of him leans, flips and lands with each blow
  const TILT = { 1: [[0, 0], [.8, .25], [1.2, -.55], [2, -.4], [3, 0]], 2: [[0, 0], [.85, .35], [1.05, -.2], [3, 0]], 3: [[0, 0], [.9, -.4], [1.25, .5], [2, .35], [3, 0]], 4: [[0, 0], [.35, -.2], [3, 0]], 5: [[0, 0], [.9, -.2], [1.3, .3], [2.2, .15], [3, 0]] };
  const BRANDS = new Map();
  function flight(p, m, now) {
    let B = BRANDS.get(p); if (!B || B.m !== m) BRANDS.set(p, B = { m, ghosts: [], hit: 0, turned: 0 });
    B.seen = now; B.a = p.face;
    const y = p.y - 20 - height(p, m), flash = () => { STRIKES.flash.push({ x: p.x, y, t0: now }); shed(p.x, y, 12, floor(now) % 71, now, p.y + 6); };
    if (whole(p, m) && !B.turned) { B.turned = 1; flash(); } if (B.turned === 1 && !whole(p, m)) { B.turned = 2; flash(); }
    if (p.t >= m.wu + m.act && !B.hit) { B.hit = 1; const x = p.x + cos(p.face) * 14, q = p.y + sin(p.face) * 11; STRIKES.push({ x, y: q, a: p.face, f: cos(p.face) >= 0 ? 1 : -1, t0: now }); shed(x, q - 24, 18, floor(now) % 89, now, q + 6); }
  }
  // the burst of light where the body changes
  function change(g, q, now) {
    const k = (now - q.t0) / 260; if (k >= 1) return; const A = window.TORIART, S = A.sheet();
    for (let i = 0; i < 18; i++) { const b = i / 18 * PI * 2 + .1, d = 8 + 64 * ease(k); if (q.fire) A.tongue(S, q.x + cos(b) * d, q.y + sin(b) * d * .8, b, (30 + 16 * (i % 2)) * (1 - k), 10 * (1 - k) + 2, now / 1000, i, i % 2 ? A.C.light : A.C.cyan); else A.feather(S, q.x + cos(b) * d, q.y + sin(b) * d * .8, b, (26 + 14 * (i % 2)) * (1 - k), 8 * (1 - k) + 2, [i % 2 ? A.C.light : A.C.cyan, A.C.white, 0]); }
    if (k < .4) S.disc(q.x, q.y, 30 * (1 - k), 28 * (1 - k), A.C.white, A.C.light); S.lay(g, A.C.deep);
  }
  // the world darkens while the phoenix is over it
  function under(g, now, W) {
    window.TORISTORM.under(g, now, W);
    let a = 0; for (const [p, B] of BRANDS) { if (p.state !== 'attack' || p.move !== B.m) continue; const u = moment(p, B.m); a = max(a, .4 * clamp((u - 1) / .25, 0, 1) * clamp((2.3 - u) / .3, 0, 1)); }
    for (const [p, C] of COMETS) { if (p.state !== 'attack' || p.move !== C.m) continue; a = max(a, .5 * clamp(p.t / C.m.wu, 0, 1)); }
    for (const [p, F] of FIRES) { if (p.state !== 'attack' || p.move !== F.m) continue; a = max(a, .5 * clamp(p.t / F.m.wu, 0, 1) * clamp((F.m.wu + F.m.act + F.m.rec - p.t) / F.m.rec, 0, 1)); }
    for (const q of BLASTS) a = max(a, .5 * clamp(1 - (now - q.t0) / 500, 0, 1));
    for (const q of BLASTS) shock(g, q, now);
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#041233'; veil(g, W); g.globalAlpha = was;
  }
  // over all that is in view, however far back the camera has drawn
  const veil = (g, W) => { const V = W.view(); g.fillRect(V.x - 40, V.y - 40, V.w + 80, V.h + 80); };
  // the two frames of the blow itself: a burst white on the dark, then dark on the light
  function over(g, now, W) {
    window.TORISTORM.over(g, now, W);
    for (const q of BLASTS) { const d = now - q.t0; if (d < 0 || d >= 150 || hypot(q.x - W.player.x, q.y - W.player.y) >= 500) continue;
      const [cx, cy] = W.camera(), was = g.globalAlpha; g.globalAlpha = was * (d < 60 ? .85 : .85 * (1 - (d - 60) / 90)); g.fillStyle = '#eaf6ff'; veil(g, W); g.globalAlpha = was; }
    for (const q of STRIKES) { const d = now - q.t0; if (q.pale || d < 0 || d >= 120 || hypot(q.x - W.player.x, q.y - W.player.y) >= 420) continue;
      const A = window.TORIART, [cx, cy] = W.camera(), dark = d < 65, was = g.globalAlpha; g.globalAlpha = was * .94; g.fillStyle = dark ? '#0d2038' : F4; veil(g, W); g.globalAlpha = was;
      const col = dark ? '#ffffff' : '#10245e'; const C = A.sheet(), Y = q.y - 12; C.disc(q.x, Y, 30, 22, col); for (let i = 0; i < 16; i++) { const b = i / 16 * PI * 2 + .2, L = i % 2 ? 62 : 100; C.band([[q.x + cos(b) * 16, Y + sin(b) * 12], [q.x + cos(b) * L, Y + sin(b) * L * .7]], [15, 1], col); } C.lay(g, null, null, null, true);
      const S = A.sheet(); for (let i = 0; i < 30; i++) { const b = i / 30 * PI * 2 + rnd(i) * .15, r = 120 + 60 * rnd(i + 4); S.band([[q.x + cos(b) * r, q.y + sin(b) * r * .7], [q.x + cos(b) * 420, q.y + sin(b) * 420 * .7]], [1, 9], col); } S.lay(g, null, null, null, true);
    }
  }
  function things(add, g, now, W) {
    window.TORISTORM.things(add, g, now, W);
    for (const q of [W.player, ...W.mates.values()]) if (q.fruit === 'tori' && q.state !== 'dead' && (q === W.player ? q.trMend : q.seen && !q.away && q.fk && q.fk[1])) add(q.y - 2, () => mending(g, q, now));
    for (const [p, C] of COMETS) { if (p.state !== 'attack' || p.move !== C.m || now - C.seen > 200) { COMETS.delete(p); continue; } const u = (p.t - C.m.wu) / C.m.act; if (u < 0) add(p.y + 30, () => gather(g, p, C.m, now)); else if (u >= COMET.turn && u < 1) add(p.y + 130, () => fly(g, p, C, now)); }
    for (const [p, F] of FIRES) { if (p.state !== 'attack' || p.move !== F.m || now - F.seen > 200) { FIRES.delete(p); continue; } pillarThings(add, g, p, F); }
    for (let i = BLASTS.length - 1; i >= 0; i--) { const q = BLASTS[i]; if (now - q.t0 > 900 || now < q.t0) { BLASTS.splice(i, 1); continue; } if (!q.rise) add(q.y - 30, () => blast(g, q, now, false)); if (!q.rise) add(q.y + 40, () => blast(g, q, now, true)); }
    pyreThings(add, g, now);
    galeThings(add, g, now);
    for (const [p, A] of BRANDS) { if (p.state !== 'attack' || p.move !== A.m || now - A.seen > 200) { BRANDS.delete(p); continue; } if (whole(p, A.m)) add(p.y + 130, () => soar(g, p, A, now)); }
    for (const [p, A] of ACT) { if (p.state !== 'attack' || p.move !== A.m || now - A.seen > 200) { ACT.delete(p); continue; } const back = sin(A.a) < -.5; add(p.y + (back ? -1 : 1), () => limbs(g, p, A, now)); }
    const old = (L, life) => { for (let i = L.length - 1; i >= 0; i--) if (now - L[i].t0 > life || now < L[i].t0) L.splice(i, 1); };
    old(BURSTS, LIFE); old(MARKS, 480); old(FLY, 1120); old(DRIFT, 1040); old(STRIKES, 1500); old(STRIKES.flash, 260);
    const thin = (q, draw) => (q.pale ? pale(g, .65, draw) : draw());
    for (const q of STRIKES.flash) add(q.y + 220, () => (q.fire ? change(g, q, now) : thin(q, () => change(g, q, now))));
    for (const q of STRIKES) { add(q.y - 40, () => { const k = (now - q.t0) / 1500; if (k < 1) thin(q, () => sigil(g, q, k)); }); add(q.y + 46, () => thin(q, () => strike(g, q, now))); }
    old(BLOWS, 960);
    for (const q of BLOWS) add(q.y + (q.n === 6 ? 30 : sin(q.a) > -.3 ? 40 : -2), () => blowFire(g, q, now));
    for (const q of BURSTS) add(q.y + (sin(q.a) > -.3 ? 40 : -2), () => burst(g, q, now));
    for (const q of MARKS) add(q.floor + 50, () => claws(g, q, now));
    for (const q of FLY) add(q.y + sin(q.a) * 60 + 20, () => (q.fire ? crescent(g, q, now) : crescent(g, q, now)));
    for (const q of DRIFT) add(q.floor + 2, () => thin(q, () => drift(g, q, now)));
  }
  const clear = () => { ACT.clear(); BRANDS.clear(); for (const L of [BURSTS, MARKS, FLY, DRIFT, SHOTS, STRIKES, STRIKES.flash]) L.length = 0; pyreClear(); RUSHES.clear(); FORMS.clear(); BLOWS.length = 0; PILLARS.length = 0; CUTS.length = 0; COMETS.clear(); FIRES.clear(); BLASTS.length = 0; if (window.TORISTORM) window.TORISTORM.clear(); };

  const brandMove = K.move('Phoenix Brand', 'Your wings open, you leap, and come down on the enemy with both talons. It throws them far.', 'toriz', 200, [.65, .85, .7], 22, 60, 7, { parts: 'toribrand', short: 'Brand', icon: 'tori_brand', knock: 190, radius: 0 });
  const cometMove = K.move('Flame Comet', 'You leap high and fall as a comet of blue fire. A ring of it bursts out where you land.', 'toricomet', 420, [.75, .8, .75], 30, 60, 9, { parts: 'toricomet', short: 'Comet', icon: 'tori_brand', knock: 260, radius: 0 });
  const pyreMove = K.move('Phoenix Pyreapple', 'You spin with both wings out and blue fire rains all round you. It throws enemies back and heals you and the pirates near you.', 'toripyre', 100, [.55, 1.3, .5], 28, 30, 45, { short: 'Pyreapple', icon: 'tori_pyre', knock: 220, radius: 0, heal: { frac: .25, dur: 4, r: PYRE.friends } });
  const pillarMove = K.move('Fire Pillar', 'A twisting column of blue fire rises round you and floods the ground. It throws enemies back and heals you and the pirates near you.', 'toripillar', 380, [.7, 1.6, .6], 34, 60, 45, { short: 'Pillar', icon: 'tori_pyre', knock: 260, radius: 0, heal: { frac: .45, dur: 4, r: PYRE.friends } });
  const STORM = () => window.TORISTORM;
  const stormMove = K.move('Fire Storm', 'The whole island turns into one spinning storm of fire with a blazing column in its eye, then bursts. It heals you and the pirates near you.', 'toristorm', 720, [1.3, 3.4, .6], 45, 90, 60, { short: 'Storm', icon: 'tori_gale', knock: 110, radius: 0, heal: { frac: .6, dur: 5, r: PYRE.friends } });
  const galeMove = K.move('Blue Transmigration Flame', 'A rush of talons and wings: kicks, two wing cuts, a kick that throws them into the air, a flurry, both wings crossed, and a turning heel into the ground.', 'toric', RUSH.all, [.45, 2.1, .55], 42, 90, 22, { parts: 'torigale', short: 'Transmigration', icon: 'tori_gale', knock: 200, radius: 0 });
  K.add({
    id: 'tori',
    fruit: {
      name: 'Tori Tori no Mi, Model: Phoenix', type: 'Mythical Zoan', rarity: 'legendary', color: '#3ab0f0', dark: '#1a5ac0', role: 'Healing and support',
      moves: [brandMove, pyreMove, galeMove], awake: [cometMove, pillarMove, stormMove],
      passive: 'G: Hybrid Form. Wings for 15 seconds: you hover, cross water, move 15% faster and your wings strike farther. Passive: 15% of every hit taken heals back over 4 seconds, and poison wears off twice as fast.', desc: 'A fruit that opens like two wings. The flame inside gives no heat.',
    },
    status: { tori_rush: { hold: true, max: 2, slow: .45, shape: caught } },
    icons: { tori_gale: ['c.......c', 'cc.y.y.cc', '.cc.y.cc.', '..cyycc..', '...ywy...', '..ccyyc..', '.cc.y.cc.', 'cc.y.y.cc', 'c.......c'], tori_pyre: ['.c.....c.', 'cCc...cCc', '.c..c..c.', '...cCc...', '..cCwCc..', 'y.cCCCc.y', '.y.ccc.y.', 'yy.....yy', '.........'], tori_brand: ['cc.....cc', '.cc...cc.', '..cc.cc..', '...ccc...', '....c....', '.y.....y.', 'yyy...yyy', 'y.y...y.y', '.........'] },
    casts, attack, veto, hit, world, body, things, under, over, zoom, style: 'Talons and Wings', run: { 'cast:toriz': brand, 'cast:toricomet': brand, 'cast:toric': gale }, cast: (F, mv, c, mine, W) => { if (mv.cast === 'toripyre') { pyre(F, mv, c, mine, W); return true; } if (mv.cast === 'toripillar') { pillar_(F, mv, c, mine, W); return true; } if (mv.cast === 'toristorm') { window.TORISTORM.cast(mv, c, mine, W); return true; } return mv.parts === 'toribrand' || mv.parts === 'toricomet' || mv.parts === 'torigale'; },
    hurt, gear, floor: (x, y, W) => risen(W.player) && water(x, y, W), stat: (k, p) => (k === 'speed' && risen(p) ? HY.speed : undefined), pack: (p) => (risen(p) || p.trMend || p.awake > 0 ? [risen(p) ? 1 : 0, p.trMend ? 1 : 0, p.awake > 0 ? 1 : 0] : 0),
    hud: (p, F, W) => { const top = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < top && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Hold form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    tick: (p, dt, W) => { mend(p, dt); awaken(p, dt, W); form(p, dt, W); if (p.trFly && !(p.state === 'attack' && p.move && (p.move.parts === 'toribrand' || p.move.parts === 'toricomet' || p.move.parts === 'torigale'))) down(p); tick(p, dt, W); }, // a flight broken off must not leave the pirate passing through bodies
    reset: (p) => { p.trHp = p.trMend = null; if (risen(p)) p.hyCd = HY.cd; p.hyT = 0; FORMS.delete(p); down(p); ACT.delete(p); BRANDS.delete(p); RUSHES.delete(p); SHOTS.length = 0; p.awake = p.awakeCd = 0; p.trHold = 0; COMETS.delete(p); FIRES.delete(p); BLASTS.length = 0; window.TORISTORM.clear(); }, leave: clear,
    _: { BURSTS, SHOTS, FLY, MEND },
  });
})();
