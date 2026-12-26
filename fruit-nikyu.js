// Mare dei Sogni: the Nikyu Nikyu no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-nikyu-), through FRUITKIT.add: see docs/fruits/nikyu.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Repel) and X (Paw Launch). C and the passive are not there yet
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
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

  // Z, Repel: a palm held up. Whatever strikes it meanwhile is thrown back as a greater paw of air; if nothing does, the palm lets a paw fly ahead
  const REPEL = { open: .08, speed: 700, range: 170, half: 24, great: { range: 220, half: 36, dmg: 1.4, knock: 1.4 } };
  function repel(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(240, .35, 'sine', .07, 420); W.noise(.3, .04, 2600); }
    const t = p.t - mv.wu - mv.act; if (t < 0) return;
    if (!mv.gone) { mv.gone = 1; p.hitSet = new Set(); W.tone(mv.caught ? 80 : 130, .4, 'sine', .18, -50); W.noise(.3, .16, 700); W.tone(700, .2, 'sine', .05, 500); W.shake(mv.caught ? 8 : 5); }
    const G = mv.caught ? REPEL.great : null, range = G ? G.range : REPEL.range, half = G ? G.half : REPEL.half, front = min(range, t * REPEL.speed), c = cos(p.face), sn = sin(p.face);
    for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn, off = abs(dy * c - dx * sn);
      if (along < -e.r || along > front + e.r || off > half + e.r) continue;
      p.hitSet.add(e); W.damage(e, G ? { ...mv, atk: mv.atk * G.dmg, knock: mv.knock * G.knock } : mv, p.face); W.freeze(G ? .12 : .08);
    }
  }
  // a blow that lands on the raised palm: it does nothing, and goes straight back
  function hurt(e, dmg, poise, p, W) {
    const mv = p.move; if (p.state !== 'attack' || !mv || mv.parts !== 'nikyurepel' || mv.caught || p.t < REPEL.open || p.t > mv.wu + mv.act) return undefined;
    mv.caught = 1; p.nkC = ((p.nkC | 0) + 1) % 1000; if (e && Number.isFinite(e.x)) p.face = atan2(e.y - p.y, e.x - p.x);
    p.t = max(p.t, mv.wu + mv.act - .06); p.invuln = max(p.invuln, .3); // the answer comes at once
    W.floater(p.x, p.y - 62, 'REPELLED', AIR.b, true); W.tone(1100, .18, 'square', .09, 500); W.noise(.1, .14, 3400); W.freeze(.12);
    return 'dodged';
  }
  // X, Paw Launch: the pirate pushes themself off with their own paws and crosses the ground like a shot, through whoever stands in the way
  const DASH = { dist: 200, half: 22, land: 42 };
  function launch(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; p.hitSet = new Set(); mv.ran = 0; W.tone(110, .35, 'sine', .08, 500); W.noise(.3, .04, 1800); }
    const t = p.t - mv.wu; if (t < 0) return;
    if (!mv.off) { mv.off = 1; W.tone(90, .45, 'sine', .2, -40); W.noise(.4, .18, 900); W.tone(620, .25, 'sawtooth', .04, 900); W.shake(7); }
    const c = cos(p.face), sn = sin(p.face), strike = (e) => { if (!p.hitSet.has(e)) { p.hitSet.add(e); W.damage(e, mv, p.face); W.freeze(.06); } };
    if (mv.ran < DASH.dist && !mv.stop) {
      p.invuln = max(p.invuln, .08); // nobody catches them in flight
      let left = min(DASH.dist * min(1, t / mv.act) - mv.ran, DASH.dist - mv.ran);
      while (left > 0 && !mv.stop) {
        const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
        if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r)) { mv.stop = 1; break; }
        p.x = x; p.y = y; mv.ran += d;
        for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < DASH.half + e.r) strike(e);
      }
    }
    // arriving: the air that was carried along bursts around them
    if (!mv.landed && (t >= mv.act || mv.stop)) { mv.landed = 1; W.tone(70, .35, 'sine', .15, -30); W.noise(.25, .12, 600); W.shake(5); for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < DASH.land + e.r) strike(e); }
  }
  function cast(F, mv) { return mv.parts === 'nikyurepel' || mv.parts === 'nikyulaunch'; }

  // the body: a palm drawn back, then pushed out flat
  const out = (a, b, x, y, lean) => ({ [a]: [x, y], [b]: [1, 5], lean, crouch: 2, wide: 5 });
  const palm = (a, b, x, y) => [[0, {}], [.55, { [a]: [-2, y + 2], [b]: [5, 4], lean: -1, crouch: 1, wide: 3 }], [1, { [a]: [-6, y], [b]: [6, 3], lean: -4, crouch: 3, wide: 4 }], [1.25, out(a, b, x, y, 5)], [2.2, out(a, b, x - 1, y, 4)], [3, {}]];
  const casts = {
    nikyum1: palm('r', 'l', 12, 3),
    nikyum2: palm('l', 'r', 12, 3),
    nikyum3: palm('r', 'l', 12, 0),
    nikyuz: [[0, {}], [.55, { r: [1, 5], l: [4, 5], lean: -2, crouch: 2, wide: 4 }], [1, { r: [10, -1], l: [-3, 6], lean: -2, crouch: 3, wide: 6 }], [1.85, { r: [9, -1], l: [-4, 6], lean: -4, crouch: 4, wide: 6 }], [2.1, { r: [13, 2], l: [-6, 5], lean: 7, crouch: 3, wide: 8 }], [2.7, { r: [12, 2], l: [-5, 5], lean: 5, crouch: 2, wide: 7 }], [3, {}]],
    nikyux: [[0, {}], [.5, { r: [-6, 5], l: [-6, 6], lean: -3, crouch: 4, wide: 6 }], [1, { r: [-8, 3], l: [-8, 5], lean: -6, crouch: 6, wide: 8 }], [1.1, { r: [-9, 0], l: [-9, 2], lean: 9, crouch: 3, wide: 6 }], [1.95, { r: [-9, 1], l: [-9, 3], lean: 8, crouch: 3, wide: 6 }], [2.25, { r: [6, 3], l: [-6, 5], lean: -5, crouch: 6, wide: 10 }], [3, {}]],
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
  
  // ---------- Repel in pictures ----------
  const motes = (g, x, y, n, r, col, k) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const b = rnd(i + 5) * PI * 2, u = (k * (.8 + rnd(i)) + rnd(i + 31)) % 1, d = r * (1 - u); g.fillRect(ev(x + cos(b) * d), ev(y + sin(b) * d * .8), u > .5 ? 4 : 2, u > .5 ? 4 : 2); } };
  const circle = (g, x, y, r, col, gap, turn) => { const n = max(12, round(r * 1.6)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r), 2, 2); } };
  // the raised palm: a great paw stands up in front of it, breathing, while the air is drawn in around it
  function guard(g, q, now) {
    const age = now - q.t0, k = floor(age / DRAW), pulse = k % 4 < 2 ? 0 : 2;
    const size = [12, 22, 32, 44, 40][min(4, k)] + (k > 4 ? pulse * 2 : 0);
    circle(g, q.x, q.y, size * .72 + 3, AIR.b, 5, k); circle(g, q.x, q.y, size * .72 + 9 - (k % 3) * 3, AIR.a, 3, k);
    motes(g, q.x, q.y, 16, 46, AIR.d, age / 240); motes(g, q.x + 1, q.y, 12, 38, AIR.w, age / 200);
    stamp(g, q.x, q.y, size, UP, true); stamp(g, q.x, q.y, size * .5, UP, false);
    if (k % 5 === 0) { g.fillStyle = AIR.w; for (let i = 3; i < 10; i++) { const d = size * .4 + i * 2; g.fillRect(ev(q.x - d), ev(q.y - d), 2, 2); g.fillRect(ev(q.x + d), ev(q.y - d), 2, 2); } }
  }
  // the flash of a blow turned away: a star and two rings that rush outward
  function clash(g, q, now) {
    const f = floor((now - q.t0) / 35); if (f > 7) return;
    if (f < 4) { const L = 18 + f * 9; for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2, long = i % 2 ? .6 : 1; for (let d = 6 + f * 5; d < L * long; d += 2) { g.fillStyle = d > L * long - 8 ? AIR.b : AIR.w; g.fillRect(ev(q.x + cos(b) * d), ev(q.y + sin(b) * d), f < 2 ? 4 : 2, f < 2 ? 4 : 2); } } }
    circle(g, q.x, q.y, 10 + f * 9, f < 4 ? AIR.w : AIR.b, f > 3 ? 3 : 0, f); circle(g, q.x, q.y, 6 + f * 7, AIR.a, 4, f);
  }
  // the paw let fly: it grows as it goes, leaves rings and fainter paws behind, and bursts where it ends
  function flight(g, q, now) {
    const t = (now - q.t0) / 1000, range = q.great ? REPEL.great.range : REPEL.range, end = range / REPEL.speed, c = cos(q.a), s = sin(q.a), big = q.great ? 84 : 58;
    const front = min(range, t * REPEL.speed), x = q.x + c * front, y = q.y + s * front, size = round(big * (.55 + .45 * min(1, front / 90)) / 2) * 2;
    // rings left standing in the air along the way
    for (let d = 30, i = 0; d < front; d += 36, i++) { const old = t - d / REPEL.speed; if (old > .2) continue; ring(g, q.x + c * d, q.y + s * d, (q.great ? 22 : 15) + old * 130, q.a, old < .07 ? AIR.w : old < .13 ? AIR.a : AIR.b); }
    if (t < end + .06) {
      // the air torn open behind it
      for (let i = -3; i <= 3; i++) { const off = i * size * .15, L = min(front, 80 - abs(i) * 14 + rnd(i + floor(now / 50)) * 24); g.fillStyle = i % 2 ? AIR.a : AIR.w; for (let j = size * .45; j < size * .45 + L; j += 2) if ((floor(j / 2) + i + floor(now / 40)) % 6) g.fillRect(ev(x - c * j - s * off), ev(y - s * j + c * off), 2, 2); }
      for (const [back, k] of [[64, .42], [36, .66]]) if (front > back) stamp(g, x - c * back, y - s * back, round(size * k / 2) * 2, UP, true);
      stamp(g, x, y, size, UP, false);
      circle(g, x, y, size * .68 + (floor(now / 40) % 2) * 3, AIR.a, 3, floor(now / 40));
    } else {
      const f = floor((t - end - .06) / .045); if (f > 6) return;
      if (f < 4) stamp(g, x, y, size + f * 8, UP, true);
      circle(g, x, y, size * .7 + f * 10, f < 3 ? AIR.w : AIR.b, f > 2 ? 3 : 0, f);
      for (let i = 0; i < (q.great ? 30 : 18); i++) { const b = rnd(i + 3) * PI * 2, r = size * .4 + f * (5 + 6 * rnd(i + 17)), w = f < 3 && i % 3 === 0 ? 4 : 2; g.fillStyle = AIR.d; g.fillRect(ev(x + cos(b) * r) + 2, ev(y + sin(b) * r) + 2, w, w); g.fillStyle = i % 2 ? AIR.a : AIR.b; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r), w, w); }
    }
  }
  const GUARDS = new Map(), SHOTS = [], CLASHES = [];
  function stance(p, m, o, now, me) {
    let G = GUARDS.get(p);
    if (!G || G.m !== m || p.t < G.t - .1) GUARDS.set(p, G = { m, t0: now, fk: me ? p.nkC | 0 : (p.fk && p.fk[0]) | 0, great: false, shot: false, x: 0, y: 0 });
    G.t = p.t; G.seen = now; G.o = o;
    const c = cos(p.face), s = sin(p.face); G.x = p.x + c * 24; G.y = p.y - 24 + s * 18;
    const n = me ? p.nkC | 0 : (p.fk && p.fk[0]) | 0;
    if (n !== G.fk) { G.fk = n; G.great = true; CLASHES.push({ x: G.x, y: G.y, t0: now }); }
    if (!G.shot && p.t >= m.wu + m.act) { G.shot = true; SHOTS.push({ p, x: p.x + c * 18, y: p.y - 24 + s * 12, a: p.face, great: G.great, t0: now, floor: p.y }); }
  }

  // ---------- Paw Launch in pictures ----------
  const RUSHES = new Map(), TRAILS = [];
  // a ring lying on the ground, broken into arcs
  function flat(g, x, y, r, col, gap, turn) { const n = max(12, round(r * 1.5)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r * .45), r < 30 ? 2 : 4, 2); } }
  const puffs = (g, x, y, f, n, seed, up) => { for (let i = 0; i < n; i++) { const b = rnd(i + seed) * PI * 2, r = 8 + f * (4 + 5 * rnd(i + seed + 7)), w = f < 3 ? 4 : 2; const X = ev(x + cos(b) * r), Y = ev(y + sin(b) * r * .45 - (up ? f * 2 * rnd(i + 2) : 0)); g.fillStyle = AIR.d; g.fillRect(X + 2, Y + 2, w, w); g.fillStyle = i % 3 ? AIR.a : AIR.w; g.fillRect(X, Y, w, w); } };
  // getting ready: a paw of air swells behind the pirate's back and everything is drawn into it
  function wind(g, R, now) {
    const age = now - R.t0, k = floor(age / DRAW), x = R.x - cos(R.a) * 24, y = R.y - 22 - sin(R.a) * 16, size = [14, 24, 34, 42, 50, 56, 60, 58][min(7, k)] + (k > 6 && k % 2 ? 4 : 0);
    circle(g, x, y, size * .78 + 8 - (k % 4) * 3, AIR.a, 3, k); motes(g, x, y, 22, 62, AIR.d, age / 200); motes(g, x, y, 14, 50, AIR.w, age / 170);
    stamp(g, x, y, size, UP, false);
    flat(g, R.x, R.y, 12 + (k % 4) * 6, AIR.a, 4, k);
  }
  // left behind: the paw that pushed, the faded shapes of the pirate along the way, the torn air, and the burst on arrival
  function trail(g, q, now) {
    const age = now - q.t0, f = floor(age / 45), c = cos(q.a), s = sin(q.a);
    const ran = hypot(q.tx - q.x, q.ty - q.y);
    if (f < 9) { const x = q.x - c * 24, y = q.y - 22 - s * 16; if (f < 5) stamp(g, x, y, 62 + f * 12, UP, f > 1); circle(g, x, y, 26 + f * 13, f < 3 ? AIR.w : AIR.b, f > 2 ? 3 : 0, f); if (f < 6) ring(g, x + c * f * 7, y + s * f * 7, 30 + f * 8, q.a, f < 3 ? AIR.a : AIR.b); puffs(g, q.x, q.y, f, 16, q.seed, true); flat(g, q.x, q.y, 16 + f * 9, f < 4 ? AIR.a : AIR.b, f > 3 ? 3 : 0, f); }
    if (age < 330) { for (let i = -3; i <= 3; i++) { const off = i * 8, lift = 22; g.fillStyle = i % 2 ? AIR.w : AIR.a; const from = ran * clamp((age - 90) / 240, 0, 1) + rnd(i + q.seed) * 24; for (let j = from; j < ran - 8; j += 2) if ((floor(j / 2) + i * 3 + floor(now / 40)) % 9 < 6) g.fillRect(ev(q.x + c * j - s * off), ev(q.y - lift + s * j + c * off), 2, 2); }
      for (let d = 40, i = 0; d < ran; d += 44, i++) ring(g, q.x + c * d, q.y - 22 + s * d, 16 + age * .07, q.a, age < 110 ? AIR.w : age < 220 ? AIR.a : AIR.b); }
  }
  // the pirate as they were a moment ago, fading away
  function ghost(g, G, now) {
    const age = now - G.t0; if (age > 260) return;
    const R = window.PX.paint(G.s, G.o); window.PX.stand(g, R, G.x, G.y, age < 110 ? AIR.a : AIR.b, .75 * (1 - age / 260));
  }
  function arrive(g, q, now) {
    const f = floor((now - q.t1) / 45); if (f < 0 || f > 8) return;
    if (f < 6) stamp(g, q.tx, q.ty - 20, 46 + f * 14, UP, true);
    flat(g, q.tx, q.ty, 14 + f * 8, f < 4 ? AIR.w : AIR.b, f > 3 ? 3 : 0, f); flat(g, q.tx, q.ty, 8 + f * 6, AIR.a, 4, f);
    puffs(g, q.tx, q.ty, f, 18, q.seed + 31, true);
  }
  function rush(p, m, s, o, fx, now) {
    let R = RUSHES.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) RUSHES.set(p, R = { m, t0: now, a: p.face, x: p.x, y: p.y, q: null, last: null });
    R.t = p.t; R.seen = now; R.a = p.face;
    if (p.t < m.wu) { R.x = p.x; R.y = p.y; return; }
    if (!R.q) TRAILS.push(R.q = { p, x: R.x, y: R.y, tx: p.x, ty: p.y, a: R.a, t0: now, t1: 1e12, seed: floor(now) % 89, ghosts: [] });
    const q = R.q;
    if (p.t < m.wu + m.act + .05) {
      q.tx = p.x; q.ty = p.y;
      if (!R.last || hypot(p.x - R.last.x, p.y - R.last.y) > 26) q.ghosts.push(R.last = { x: p.x, y: p.y - ((fx && fx.lift) || 0), s: { ...s }, o: { ...o }, t0: now });
    } else if (q.t1 === 1e12) q.t1 = now;
  }

  // ================= the body: where the hands are, and when a blow lets go =================
  const SEEN = new WeakMap(); // pirate -> the blow last answered
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'nikyu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyuz') { stance(p, m, o, now, me); return false; }
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyux') { rush(p, m, s, o, fx, now); return false; }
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
    // the palm's guard lasts while the gesture does
    for (const [p, G] of GUARDS) { if (p.state !== 'attack' || now - G.seen > 200) { GUARDS.delete(p); continue; } if (!G.shot) add(p.y + (sin(p.face) > -.3 ? 40 : -1), () => guard(g, G, now)); }
    for (let i = SHOTS.length - 1; i >= 0; i--) if (now - SHOTS[i].t0 > 700 || now < SHOTS[i].t0) SHOTS.splice(i, 1);
    for (const q of SHOTS) add(q.floor + (sin(q.a) > -.3 ? 90 : -1), () => flight(g, q, now));
    for (let i = CLASHES.length - 1; i >= 0; i--) if (now - CLASHES[i].t0 > 300 || now < CLASHES[i].t0) CLASHES.splice(i, 1);
    for (const q of CLASHES) add(q.y + 200, () => clash(g, q, now));
    for (const [p, R] of RUSHES) { if (p.state !== 'attack' || now - R.seen > 200) { if (R.q && R.q.t1 === 1e12) R.q.t1 = now; RUSHES.delete(p); continue; } if (!R.q) add(R.y - 1, () => wind(g, R, now)); }
    for (let i = TRAILS.length - 1; i >= 0; i--) if (now - TRAILS[i].t0 > 900 || now < TRAILS[i].t0) TRAILS.splice(i, 1);
    for (const q of TRAILS) { add(min(q.y, q.ty) - 6, () => trail(g, q, now)); for (const G of q.ghosts) add(G.y - 1, () => ghost(g, G, now)); add(q.ty - 2, () => arrive(g, q, now)); }
  }

  K.add({
    id: 'nikyu',
    fruit: {
      name: 'Nikyu Nikyu no Mi', type: 'Paramecia', rarity: 'epic', color: '#f7a8cc', dark: '#8a3a68', role: 'Repulsion and mobility', off: true,
      moves: [K.move('Repel', 'You raise a palm. A blow that meets it does nothing to you and goes back as a great paw of air. If nothing meets it, a paw of air flies ahead.', 'nikyuz', 190, [.2, .45, .4], 22, 60, 7, { parts: 'nikyurepel', short: 'Repel', icon: 'nikyu_repel', knock: 100, radius: 0 }),
        K.move('Paw Launch', 'You push yourself off with your own paws and shoot forward through whoever is in the way, bursting the air where you arrive. Nothing can touch you in flight.', 'nikyux', 240, [.38, .22, .4], 30, 90, 11, { parts: 'nikyulaunch', short: 'Launch', icon: 'nikyu_launch', knock: 110, radius: 0 })],
      passive: 'Paw pads grow on your palms: what they touch is pushed away.', desc: 'A rose-coloured fruit that nothing seems able to rest on.',
    },
    icons: { nikyu_launch: ['.........', '.ss......', 's.s..sss.', '....sSSSs', 'ssssSSSSs', '....sSSSs', 's.s..sss.', '.ss......', '.........'], nikyu_repel: ['.ss.s.ss.', 'ss.sss.ss', '.........', '..sssss..', '.sSSSSSs.', 'sSSSSSSSs', 'sSSSSSSSs', '.sSSSSSs.', '..sssss..'], fruit_nikyu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    casts, attack, veto, deal, hit, hurt, cast, run: { 'cast:nikyuz': repel, 'cast:nikyux': launch }, pack: (p) => [p.nkC | 0], body, things,
    style: 'Paw Strikes',
    reset: (p) => { GUARDS.delete(p); RUSHES.delete(p); for (const L of [BURSTS, SHOTS, TRAILS]) for (let i = L.length - 1; i >= 0; i--) if (L[i].p === p) L.splice(i, 1); }, leave: () => { GUARDS.clear(); RUSHES.clear(); TRAILS.length = 0; BURSTS.length = 0; SHOTS.length = 0; CLASHES.length = 0; },
    _: { BURSTS, SHOTS, GUARDS, CLASHES, TRAILS },
  });
})();
