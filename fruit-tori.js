// Mare dei Sogni: the Tori Tori no Mi, Model: Phoenix. Everything of this fruit goes in this file (and in files whose names begin with fruit-tori-), through FRUITKIT.add: see docs/fruits/tori.md
// Built one move at a time, each one shown before the next. Done: the basic attacks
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
    const n = p.combo % M1.length; return { cast: 'torim' + (n + 1), mv: { ...M1[n] } };
  }
  function veto(kind, mv, p) { if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0 && p.combo % 4 === 3) mv.tr4 = 1; return null; }
  function hit(t, mv, ang, dmg, W) {
    if (mv.fruit || mv.type !== 'light' || W.player.claw === 0 || mv.trc) return;
    const big = mv.fx === 'smash';
    MARKS.push({ x: t.x, y: t.y - 20, a: ang, big, t0: performance.now(), floor: t.y });
    W.tone(big ? 90 : 160, big ? .26 : .12, 'sawtooth', big ? .08 : .05, -60); W.noise(big ? .28 : .1, big ? .13 : .08, big ? 800 : 2600); W.tone(big ? 660 : 990, .16, 'triangle', .04, 500);
    if (big) { W.shake(6); W.freeze(.09); }
  }
  // the crescent that a weapon's fourth blow throws: its owner's machine moves it and lets it strike
  const SHOTS = [];
  function tick(p, dt, W) {
    const mv = p.move; if (p.state !== 'attack' || !mv || !mv.tr4 || mv.thrown || p.t < mv.wu) return;
    mv.thrown = 1; SHOTS.push({ p, x: p.x, y: p.y, a: p.face, d: 14, seen: new Set(), mv: { ...mv, atk: mv.atk * CRESCENT.dmg, trc: 1, tr4: 0 } });
    W.noise(.3, .1, 1800); W.tone(520, .3, 'triangle', .06, 420);
  }
  function world(W, dt) {
    for (let i = SHOTS.length - 1; i >= 0; i--) {
      const q = SHOTS[i]; if (q.p !== W.player || q.p.state === 'dead') { SHOTS.splice(i, 1); continue; }
      q.d += CRESCENT.speed * dt; const x = q.x + cos(q.a) * q.d, y = q.y + sin(q.a) * q.d;
      for (const e of W.targets()) if (!q.seen.has(e) && hypot(e.x - x, e.y - y) < CRESCENT.half + e.r) { q.seen.add(e); W.damage(e, q.mv, q.a); }
      if (q.d > CRESCENT.reach || !W.clear(q.x, q.y, x, y)) SHOTS.splice(i, 1);
    }
  }

  // ================= the body: the poses =================
  // a kick is drawn with a leg when seen from the side; from the front and the back the pirate dips and rises, and the talon does the rest
  const kick = (ka, hop) => ({
    side: { bare: [[0, {}], [.6, { ka: 70, kl: 7, r: [-5, 1], l: [4, 1], lean: -2, crouch: 3 }], [1, { ka: ka + 30, kl: 11, r: [-7, -1], l: [-4, 0], lean: -4, crouch: 2, hop }], [1.2, { ka, kl: 16, r: [-8, -3], l: [-6, -1], lean: -5, hop: hop + 2 }], [2.3, { ka: ka + 5, kl: 14, r: [-7, -2], l: [-5, 0], lean: -4, hop }], [3, {}]] },
    flat: { bare: [[0, {}], [.6, { r: [-5, 3], l: [5, 3], crouch: 4, wide: 3 }], [1, { r: [-7, 0], l: [7, 0], crouch: 1, hop, wide: 4 }], [1.2, { r: [-8, -3], l: [8, -3], hop: hop + 2, wide: 5 }], [2.3, { r: [-7, -1], l: [7, -1], hop, wide: 4 }], [3, {}]] },
  });
  const sided = (c) => { c.side.held = c.side.bare; c.flat.held = c.flat.bare; return c; };
  const casts = {
    torim1: sided(kick(12, 2)),
    torim2: sided(kick(-32, 4)),
    torim3: [[0, {}], [.6, { r: [-9, -2], l: [5, 4], lean: -3, crouch: 3, wide: 5 }], [1, { r: [-8, -6], l: [6, 3], lean: -5, crouch: 4, wide: 6 }], [1.3, { r: [12, 0], l: [-6, 3], lean: 4, crouch: 2, wide: 7 }], [1.8, { r: [9, 6], l: [-8, 0], lean: 6, crouch: 3, wide: 7 }], [2.4, { r: [3, 8], l: [-7, 2], lean: 4, crouch: 2, wide: 5 }], [3, {}]],
    torim4: [[0, {}], [.4, { r: [-6, 6], l: [6, 6], crouch: 6, wide: 6 }], [.9, { r: [-8, -8], l: [8, -8], lean: -2, hop: 14 }], [1.2, { r: [-10, -5], l: [10, -5], lean: 1, hop: 10, wide: 5 }], [1.5, { r: [-8, 2], l: [8, 2], lean: 2, crouch: 5, wide: 8 }], [2.4, { r: [-7, 4], l: [7, 4], crouch: 4, wide: 7 }], [3, {}]],
  };

  // ================= pictures =================
  const BLUE = { w: '#f2feff', a: '#8ef2ff', b: '#2fc4f2', c: '#1c7fd8', d: '#143a8c' }, GOLD = { l: '#ffe98a', m: '#f4b92c', d: '#b46a14' }, INK = '#10101c';
  // a sheet of cells of 2 x 2: paint into it, then it is laid down with a line round everything
  function sheet() {
    const M = new Map(), key = (i, j) => (i + 4096) * 8192 + (j + 4096);
    const put = (i, j, c) => M.set(key(i, j), c);
    const dot = (x, y, r, c) => { const i = x / 2, j = y / 2, k = r / 4; // r = how wide, in pixels
      if (k <= .5) return put(floor(i), floor(j), c);
      for (let a = floor(i - k); a <= i + k; a++) for (let b = floor(j - k); b <= j + k; b++) if ((a + .5 - i) ** 2 + (b + .5 - j) ** 2 <= k * k + .1) put(a, b, c); };
    // a tapering stroke from one point to another
    const line = (x0, y0, x1, y1, r0, r1, c) => { const n = max(1, Math.ceil(hypot(x1 - x0, y1 - y0))); for (let s = 0; s <= n; s++) { const v = s / n; dot(x0 + (x1 - x0) * v, y0 + (y1 - y0) * v, r0 + (r1 - r0) * v, typeof c === 'function' ? c(v) : c); } };
    const lay = (g, edge) => {
      if (edge) { g.fillStyle = edge; for (const k of M.keys()) { const i = floor(k / 8192) - 4096, j = (k % 8192) - 4096; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!M.has(key(i + a, j + b))) g.fillRect((i + a) * 2, (j + b) * 2, 2, 2); } }
      for (const [k, c] of M) { g.fillStyle = c; g.fillRect((floor(k / 8192) - 4096) * 2, ((k % 8192) - 4096) * 2, 2, 2); }
    };
    return { dot, line, lay };
  }
  // the leg of a phoenix: a tuft of blue feathers at the hip, a slim golden shank, three long toes ahead and one behind, each with a pale hooked claw. The fire trails off behind the knee
  function talon(g, hx, hy, fx, fy, a, open, step, behind) {
    const L = sheet(), F = sheet(), dx = fx - hx, dy = fy - hy, kx = hx + dx * .45 - dy * .12, ky = hy + dy * .45 + abs(dx) * .12;
    L.line(hx, hy, kx, ky, 8, 6, (v) => (v < .6 ? BLUE.b : BLUE.a));
    L.line(kx, ky, fx, fy, 5, 5, (v) => (floor(v * 8) % 2 ? GOLD.m : GOLD.l));
    const toe = (turn, len) => { const b = a + turn * open, mx = fx + cos(b) * len, my = fy + sin(b) * len * .85; L.line(fx, fy, mx, my, 5, 3, GOLD.m); const c = b + (turn > 0 && turn < 2 ? -1 : 1) * 1.1; L.line(mx, my, mx + cos(c) * 6, my + sin(c) * 6, 3, 1, '#fffbea'); L.dot(fx, fy, 6, GOLD.l); };
    toe(2.6, 7); toe(-.8, 10); toe(.8, 10); toe(0, 12);
    for (let i = 0; i < 4; i++) { const u = i / 4, x = hx + (kx - hx) * u, y = hy + (ky - hy) * u, r = rnd(i + step * 3); F.line(x, y, x - cos(a) * (8 + 9 * r), y - 3 - 6 * r, 5, 1, (v) => (v < .35 ? BLUE.a : v < .7 ? BLUE.b : BLUE.c)); }
    F.lay(g, BLUE.d); L.lay(g, INK);
  }
  // an arm become a wing: long feathers fanned from the shoulder, the outer ones longest. spread 0..1
  function wing(g, x, y, a, turn, len, spread, step, flat = .72) {
    const F = sheet(), N = 9;
    const at = (b, d) => [x + cos(b) * d, y + sin(b) * d * flat];
    for (let i = N - 1; i >= 0; i--) {
      const u = i / (N - 1), b = a - turn * u * 1.25 * spread, d = len * (1 - .52 * u) + (rnd(i + step) - .5) * 3;
      const [ex, ey] = at(b, d), [mx, my] = at(b + turn * .1, d * .55);
      const tip = i % 2 ? BLUE.b : BLUE.c;
      F.line(x, y, mx, my, 6, 7, i % 2 ? BLUE.a : BLUE.b); F.line(mx, my, ex, ey, 7, 1.5, (v) => (v < .45 ? (i % 2 ? BLUE.a : BLUE.b) : v < .85 ? tip : BLUE.a));
    }
    // the arm itself along the leading edge, with its golden coverts
    const [ax, ay] = at(a + turn * .06, len * .5); F.line(x, y, ax, ay, 7, 4, BLUE.w);
    for (let i = 0; i < 5; i++) { const b = a - turn * (i * .16 + .08) * spread, [gx, gy] = at(b, len * .3 - i); F.line(x, y, gx, gy, 5, 2, i % 2 ? GOLD.m : GOLD.l); }
    F.lay(g, BLUE.d);
    const E = sheet(); for (let i = 0; i < 9; i++) { const b = a - turn * rnd(i + step * 3) * 1.7, d = len * (.7 + .55 * rnd(i * 5 + step)), [px, py] = at(b, d); E.dot(px, py - rnd(i) * 7, i % 3 ? 3 : 5, i % 2 ? BLUE.a : BLUE.b); } E.lay(g);
  }
  // the path a talon or a wing has just cut: a crescent, thick in the middle of its youth, breaking up as it fades. k = 0..1 of its life
  function swipe(g, x, y, r, from, to, k, wide, flat = .72) {
    if (k >= 1) return; const n = max(14, round(r * abs(to - from) / 2)), head = min(1, k * 2.6), tail = clamp((k - .25) * 1.5, 0, 1); const S = sheet();
    for (let i = 0; i <= n; i++) {
      const u = i / n; if (u > head || u < tail) continue; if (k > .6 && rnd(i + 2) < (k - .6) * 2.2) continue;
      const a = from + (to - from) * u, w = wide * sin(PI * clamp((u - tail) / max(.05, head - tail), .04, .96)) * (1 - k * .5);
      for (let d = 0; d < w; d += 2) { const q = d / max(2, w); S.dot(x + cos(a) * (r - d), y + sin(a) * (r - d) * flat, 3, q < .2 ? BLUE.w : q < .45 ? BLUE.a : q < .75 ? BLUE.b : BLUE.c); }
    }
    S.lay(g, BLUE.d);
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

  // one blow of fire in the air: born at the contact, gone a moment later
  const BURSTS = [], LIFE = 720, MARKS = [], FLY = [];
  function burst(g, q, now) {
    const k = (now - q.t0) / LIFE, a = q.a, x = q.x, y = q.y, face = cos(a) >= 0 ? 1 : -1;
    if (q.n === 1) swipe(g, x + cos(a) * 6, y - 14 + sin(a) * 4, 34, a - 1.05 * face, a + .6 * face, k, 13);
    if (q.n === 2) swipe(g, x + cos(a) * 8, y - 18 + sin(a) * 4, 32, a + 1.5 * face, a - 1.1 * face, k, 13, .95);
    if (q.n === 3) { swipe(g, x + cos(a) * 3, y - 21, 54, a - 1.9 * face, a + 1.4 * face, k, 17); swipe(g, x + cos(a) * 3, y - 17, 40, a - 1.6 * face, a + 1.2 * face, k + .1, 8); }
    if (q.n === 4) {
      const X = x + cos(a) * 30, Y = y + sin(a) * 22, S = sheet(), r = 10 + 40 * ease(k);
      if (k < .85) for (let i = 0; i < 44; i++) { const b = i / 44 * PI * 2; if (rnd(i) < (k - .4) * 2) continue; S.dot(X + cos(b) * r, Y + sin(b) * r * .5, k < .3 ? 6 : 4, k < .18 ? BLUE.w : i % 2 ? BLUE.a : BLUE.b); }
      // tongues of fire that stand up round the blow, each one bending its own way and shrinking
      if (k < .65) for (let i = 0; i < 11; i++) { const b = i / 11 * PI * 2 + .2, d = r * .6, x0 = X + cos(b) * d, y0 = Y + sin(b) * d * .5, h = max(3, (26 - 36 * abs(k - .22)) * (.45 + .8 * rnd(i))), w = sin(k * 26 + i * 2.1) * 5, mx = x0 + cos(b) * h * .2 + w, my = y0 - h * .55; S.line(x0, y0, mx, my, 9, 5, (v) => (v < .5 ? BLUE.a : BLUE.b)); S.line(mx, my, mx - w * 1.4 + cos(b) * 3, my - h * .5, 5, 1, (v) => (v < .5 ? BLUE.b : BLUE.c)); }
      S.lay(g, BLUE.d);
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
    // one great arc of fire, two thin echoes of it behind, and sparks torn off its tips
    for (const [back, r, wide, age] of [[34, 17, 4, .62], [20, 23, 7, .5], [0, 31, 17, .34]]) swipe(g, x - cos(q.a) * (back + 26), y - sin(q.a) * (back + 26), r, q.a - 1.2, q.a + 1.2, age + k * .6, wide, 1);
    const S = sheet(), step = floor(now / 100); for (let i = 0; i < 10; i++) { const e = i % 2 ? 1 : -1, far = 8 + 30 * rnd(i + step), side = e * (22 + 8 * rnd(i * 3 + step)); S.dot(x - cos(q.a) * far - sin(q.a) * side, y - sin(q.a) * far + cos(q.a) * side, i % 3 ? 2 : 5, i % 2 ? BLUE.a : BLUE.w); } if (k < .6) S.lay(g, BLUE.d);
  }

  // ================= what everybody sees =================
  const ACT = new Map(), SEEN = new WeakMap();
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'tori' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (!on || p.state !== 'attack' || !m) return false;
    const own = /^cast:torim(\d)/.exec(clip || '');
    if (own) ACT.set(p, { m, n: +own[1], a: p.face, seen: now });
    else if (!/^light\d/.test(clip || '') || !(me ? m.tr4 : m.c > 0 && m.c % 4 === 0)) return false;
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return false;
    const id = SEEN.get(p); if (id && id.m === m && p.t >= id.t) { id.t = p.t; return false; }
    SEEN.set(p, { m, t: p.t });
    const seed = floor(now) % 97;
    if (own) { const n = +own[1]; BURSTS.push({ x: p.x, y: p.y, a: p.face, n, t0: now }); shed(p.x + cos(p.face) * 26, p.y - (n === 4 ? 8 : 20) + sin(p.face) * 18, n >= 3 ? 5 : 2, seed, now, p.y + 2); }
    else { FLY.push({ x: p.x, y: p.y, a: p.face, t0: now }); shed(p.x + cos(p.face) * 20, p.y - 20, 4, seed, now, p.y + 2); }
    return false;
  }
  function things(add, g, now) {
    for (const [p, A] of ACT) { if (p.state !== 'attack' || p.move !== A.m || now - A.seen > 200) { ACT.delete(p); continue; } const back = sin(A.a) < -.5; add(p.y + (back ? -1 : 1), () => limbs(g, p, A, now)); }
    const old = (L, life) => { for (let i = L.length - 1; i >= 0; i--) if (now - L[i].t0 > life || now < L[i].t0) L.splice(i, 1); };
    old(BURSTS, LIFE); old(MARKS, 480); old(FLY, 1120); old(DRIFT, 1040);
    for (const q of BURSTS) add(q.y + (sin(q.a) > -.3 ? 40 : -2), () => burst(g, q, now));
    for (const q of MARKS) add(q.floor + 50, () => claws(g, q, now));
    for (const q of FLY) add(q.y + sin(q.a) * 60 + 20, () => crescent(g, q, now));
    for (const q of DRIFT) add(q.floor + 2, () => drift(g, q, now));
  }
  const clear = () => { ACT.clear(); for (const L of [BURSTS, MARKS, FLY, DRIFT, SHOTS]) L.length = 0; };

  K.add({
    id: 'tori',
    fruit: {
      name: 'Tori Tori no Mi, Model: Phoenix', type: 'Mythical Zoan', rarity: 'legendary', color: '#3ab0f0', dark: '#1a5ac0', role: 'Healing and support', off: true, moves: [],
      passive: 'Blue flames that burn nobody.', desc: 'A fruit that opens like two wings. The flame inside gives no heat.',
    },
    casts, attack, veto, hit, tick, world, body, things, style: 'Talons and Wings',
    reset: (p) => { ACT.delete(p); SHOTS.length = 0; }, leave: clear,
    _: { BURSTS, SHOTS, FLY },
  });
})();
