// Mare dei Sogni: the Abyss Abyss Fruit, a darkness of our own that takes things in. Everything of this fruit goes in this file (and in files whose names begin with fruit-abyss-), through FRUITKIT.add: see docs/fruits/abyss.md
// Built one move at a time, each one shown to Nick before the next. So far: the basic attack, four hits, and Z (Void Grip).
// 1 = a dark-wrapped blow from above · 2 = the same back the other way · 3 = a black lash that tugs them in · 4 = the ground turns into a hole and a great black one opens over it
// No weapon of its own: the strike is made with whatever is in the hand, or with the bare hand. Rules first, drawing below.
'use strict';
(() => {
  const K = window.FRUITKIT; if (!K) return;
  const { PI, sin, cos, round, min, max, abs, hypot, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (i) => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================= rules =================
  // built = hits in the chain · slow = the whole blow takes this many times the weapon's own · lashReach, tug, near, drag = the third hit (how far, pixels dragged at most, never closer than, seconds) · last* = the fourth
  const CFG = { slow: 1.15, built: 4, gunReach: 36, lashReach: 72, lashArc: 60, tug: 34, near: 22, drag: .2, lastReach: 68, lastArc: 130, last: 1.45, lastStag: 30, lastSlow: 1.3, mark: .8, up: .7, burning: 2 };
  function attack(kind, p) {
    if (kind !== 'light') return; // the other attacks stay the weapon's own
    const n = p.combo % CFG.built, L = p.wb.prof.light, A = p.wb.set.light, base = { ...L[n % L.length], ...A[n % A.length].mv }, q = (p.wb.set.tempo || 1) * CFG.slow * (n === 3 ? CFG.lastSlow : 1);
    const mv = { ...base, m: base.m ?? 1, wu: base.wu * q, act: base.act * q, rec: base.rec * q, stam: (base.stam || 0) * (p.wb.stamMul || 1), arc: max(90, base.arc || p.wb.prof.arc || 100), sweep: 1, ab: n + 1, jetBlow: 1 }; // jetBlow: the common white trail stays away, this blow leaves its own
    if (p.wb.prof.ranged) mv.range = CFG.gunReach;
    if (n === 2) { mv.range = max(CFG.lashReach, mv.range || p.wb.range || 0); mv.arc = CFG.lashArc; mv.sweep = 0; mv.knock = 1; delete mv.radius; delete mv.hits; } // no push: the tug is the only movement
    if (n === 3) { mv.m = max(CFG.last, base.m || 1); mv.stag = (base.stag || 0) + CFG.lastStag; mv.arc = CFG.lastArc; mv.sweep = 0; mv.range = max(CFG.lastReach, mv.range || p.wb.range || 0); mv.knock = 1; delete mv.radius; delete mv.hits; }
    return { cast: 'ab_m' + (n + 1), mv, atk: p.wb.atk };
  }
  // ---------- Z, Void Grip: a hole opens in your palm, drags one enemy into your hand, and you crush them ----------
  // reach, arc = who can be taken · drag = most pixels dragged · near = where they stop · pull = seconds on the way · crush = seconds after the wind-up when the blow comes · held = how long they cannot act · first = the share of the damage that takes hold
  const Z = { wu: .34, act: .55, rec: .38, reach: 140, arc: 120, drag: 120, near: 22, pull: .26, crush: .4, held: 1, first: .15 };
  const HOLDS = new WeakMap(); // the move -> who it has
  const still = (t) => t.def && (t.def.figure || t.def.king); // nothing drags or lifts the Admiral or a Sea King
  function pick(p, W) {
    const ok = (t) => { const d = hypot(t.x - p.x, t.y - p.y); let a = Math.atan2(t.y - p.y, t.x - p.x) - p.face; a = Math.atan2(sin(a), cos(a)); return d < Z.reach + t.r && (abs(a) < Z.arc * PI / 360 || d < 30); };
    const L = W.targets(); if (p.lock && L.includes(p.lock) && ok(p.lock)) return p.lock;
    return L.filter(ok).sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0] || null;
  }
  function grip(p, m, dt, W) {
    if (p.t < m.wu) return;
    if (!m.sent) {
      m.sent = 1; const t = pick(p, W); HOLDS.set(m, t);
      if (t) { p.face = Math.atan2(t.y - p.y, t.x - p.x); W.damage(t, { ...m, m: Z.first, stag: 0, knock: 1, zg: 1 }, p.face); }
    }
    const t = HOLDS.get(m); // m.x = where they are from the pirate: friends draw from it
    m.x = t && t.alive ? [round(t.x - p.x), round(t.y - p.y)] : m.x || [round(cos(p.face) * 80), round(sin(p.face) * 60)];
    if (!m.done && p.t >= m.wu + Z.crush) { m.done = 1; if (t && t.alive) W.damage(t, { ...m, m: 1 - Z.first, knock: 70, zg: 2 }, Math.atan2(t.y - p.y, t.x - p.x)); }
  }

  function hit(t, m, ang, dmg, W) {
    if (m.zg) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zg === 2 || still(t)) return { k: 'ab_dim', time: CFG.mark, v: CFG.mark, ...more };
      const d = hypot(t.x - W.player.x, t.y - W.player.y), pull = round(clamp(d - Z.near, 0, Z.drag) * (t.def && t.def.weak ? 1 : .5));
      return { k: 'ab_held', time: Z.held, v: pull * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...more };
    }
    if (!m.ab) return;
    // a status replaces the burn of a lit back (Lunarians): keep it, and let the mark last as long as the fire
    const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {}, time = burn ? CFG.burning : CFG.mark;
    if (m.ab === 3 && !still(t)) { // v = pixels to drag x 100 + the angle the blow went (0 to 2 pi)
      const d = hypot(t.x - W.player.x, t.y - W.player.y), pull = round(clamp(d - CFG.near, 0, CFG.tug) * (t.def && t.def.weak ? 1 : .5));
      return { k: 'ab_tug', time, v: pull * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...more };
    }
    if (m.ab === 4 && !still(t)) { const d = burn ? CFG.burning : CFG.up; return { k: 'ab_up', time: d, v: d, ...more }; }
    return { k: 'ab_dim', time, v: time, ...more };
  }
  // only the machine that runs the enemies moves them
  function tugged(W, e, dt, mark, over = CFG.drag) {
    const px = Math.floor(mark.v / 100), a = mark.v % 100, left = px - (mark.gone || 0); if (left <= 0 || !W.movable(e)) return;
    const step = min(left, px / over * dt), x = e.x - cos(a) * step, y = e.y - sin(a) * step; mark.gone = (mark.gone || 0) + step;
    if (W.walkable(x, y) && W.clear(e.x, e.y, x, y) && !W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + (e.r || 6))) { e.x = x; e.y = y; }
  }
  // drawn up into the hole, dropped, settles. Even steps and no turning in the air, so the big pixels stay sharp
  function thrown(e, now, mark) {
    const dur = mark.v * (e.def.weak ? 1 : .55), u = clamp((dur - mark.t) / dur, 0, 1), H = e.def.weak ? 24 : 12;
    if (u < .7) return { lift: round(sin(u / .7 * PI) * H / 2) * 2 };
    return u < .84 ? { sx: 1.3, sy: .7 } : null;
  }

  // ================= drawing: big pixels (2x2), on even places =================
  // (Nick) black like a black hole, with a purple shine round its edge
  const BLACK = '#000000', EDGE = ['#4a1478', '#9b3ee0', '#d9a0ff'];
  const B = (g, x, y, w, h, c = BLACK) => { g.fillStyle = c; g.fillRect(round(x / 2) * 2, round(y / 2) * 2, w * 2, h * 2); };
  const disc = (g, x, y, r, c) => { for (let j = -r; j <= r; j += 2) { const w = round(sqrt(max(0, r * r - j * j)) / 2) * 2; if (w) B(g, x - w, y + j, w, 1, c); } };
  // many round blots that flow into one body of black
  const ink = (g, L) => { for (const [x, y, r] of L) if (r >= 4) disc(g, x, y, r + 4, EDGE[0]); for (const [x, y, r] of L) if (r >= 4) disc(g, x, y, r + 2, EDGE[1]); for (const [x, y, r] of L) disc(g, x, y, max(2, r)); }; // all the edges first, so no edge is left inside a shape
  // the shine: a bright stretch of the edge that runs round a hole
  const shine = (g, x, y, rx, ry, t) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const a = t * 7 + k * PI + i / 16 * 1.5; B(g, x + cos(a) * rx - 1, y + sin(a) * ry - 1, 1, 1, i > 4 && i < 13 ? EDGE[2] : EDGE[1]); } };
  // the points of one stroke, set close enough that it reads as a single body and not a string of beads
  const dense = (P) => { const L = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay, ar] = P[i - 1], [bx, by, br] = P[i], n = max(1, Math.ceil(hypot(bx - ax, by - ay) / 2)); for (let j = 1; j <= n; j++) L.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, round(ar + (br - ar) * j / n)]); } return L; };
  const way = (x, y, a, along, across = 0) => [x + cos(a) * along - sin(a) * across, y + (sin(a) * along + cos(a) * across) * .7];
  // round a hole the light thins out: every other pixel black near the edge, fewer further away
  function halo(g, x, y, r, R, flat = 1) {
    for (let j = -round(R * flat / 2) * 2; j <= R * flat; j += 2) for (let i = -round(R / 2) * 2; i <= R; i += 2) {
      const d = hypot(i, j / flat); if (d <= r || d > R) continue; const u = (d - r) / (R - r), odd = (i + j) / 2 & 1, sparse = !(i / 2 & 1) && !(j / 2 & 1);
      if (u < .45 ? odd : sparse) B(g, x + i, y + j, 1, 1);
    }
  }
  // matter on its way in: curved streaks that turn round the hole, thin far out and thick where they arrive
  function spiral(g, x, y, r, R, n, t, flat = 1) {
    for (let i = 0; i < n; i++) {
      const u = (t * (1.6 + rnd(i) * .7) + rnd(i + 3)) % 1, from = i / n * PI * 2 + rnd(i + 9);
      for (let j = 0; j < 16; j++) { const v = u - j * .022; if (v < 0) break; const d = R - (R - r * .6) * v * v, a = from + v * 3.6 + t * 2, s = v > .7 && j < 9 ? 2 : 1; B(g, x + cos(a) * d, y + sin(a) * d * flat, s, s); }
    }
  }
  const hole = (g, x, y, r, t, R = r * 2.2, n = 9) => { if (r < 2) return; halo(g, x, y, r, r + 8); spiral(g, x, y, r, R, n, t); disc(g, x, y, r + 4, EDGE[0]); disc(g, x, y, r + 2, EDGE[1]); disc(g, x, y, r); shine(g, x, y, r + 1, r + 1, t); };
  // a little flame of black that rises and thins
  const wisp = (g, x, y, t, sd) => ink(g, [[x + sin(t * 9 + sd) * 2, y - t * 18, round(4 * (1 - t))], [x + sin(t * 9 + sd + 1) * 2, y - t * 18 + 5, round(3 * (1 - t))]]);

  // the hand: a small black hole grows in it while the blow is drawn back, pulling threads out of the air
  function gather(g, q) {
    const k = clamp(q.u / .85, 0, 1), c = cos(q.face), s = sin(q.face), hx = q.x - c * 12, hy = q.y - 28 - s * 6;
    hole(g, hx, hy, round(2 + 6 * k), q.u * .9, 14 + 22 * k, 7);
  }
  // a crescent of dark: it rushes to its end, then its tail catches up and breaks into drops
  function crescent(g, q, at) {
    const t = q.u - .82; if (t < 0 || t > 1.35) return; const head = min(1, t / .3), tail = clamp((t - .28) / .8, 0, 1); if (head - tail < .03) return;
    const L = []; for (let i = 0; i <= 26; i++) { const v = i / 26, u = tail + (head - tail) * v, [x, y] = at(u); L.push([x, y, round((2 + 9 * sin(min(1, v * 1.05) * PI * .72)) * (1 - tail * .65))]); }
    ink(g, dense(L));
    for (let i = 0; i < 9; i++) { const u = tail + (head - tail) * rnd(i + 1), [x, y] = at(u), k = (t * 2.2 + rnd(i)) % 1; for (let j = 0; j < 7; j++) { const d = 26 * (1 - k) + j * 3, b = i * .7 + k * 2 - j * .12; B(g, x + cos(b) * d, y + sin(b) * d * .8, 1, 1); } } // the air runs into the cut
  }
  const over1 = (g, q) => { const fx = cos(q.face), fy = sin(q.face), side = fx < -.1 ? -1 : 1; crescent(g, q, (u) => { const a = -PI * .66 + u * PI * .92, reach = cos(a) * 42, high = sin(a) * 36; return abs(fx) > .45 ? [q.x + fx * reach, q.y - 26 + high + fy * reach * .6] : [q.x + side * (8 + cos(a) * 18), q.y - 26 + high + fy * reach * .6]; }); };
  const over2 = (g, q) => { const s = cos(q.face) < -.1 ? -1 : 1; crescent(g, q, (u) => { const a = q.face + s * (2.4 - 3.3 * u); return [q.x + cos(a) * 44, q.y - 24 + sin(a) * 20 + 6 * sin(u * PI)]; }); };

  // the third hit: a lash of shadow that runs along the ground, whips, takes hold and comes home
  function lash(g, q) {
    const t = q.u - .55; if (t < 0 || t > 2) return;
    const reach = CFG.lashReach * (t < .55 ? 1 - (1 - t / .55) ** 3 : 1 - clamp((t - .8) / 1, 0, 1) ** 2); if (reach < 8) return;
    const L = []; for (let i = 0; i <= 32; i++) { const v = i / 32, wave = sin(v * 9 - t * 16) * 9 * (1 - v * .55) * clamp(1.1 - t * .8, .15, 1), [x, y] = way(q.x, q.y, q.face, 6 + reach * v, wave); L.push([x, y - sin(v * PI * .8) * 20 * clamp(1.3 - t, .2, 1) - 6 * v, max(3, round(6 * (1 - v) + 3))]); } // it rears up off the ground and strikes at the chest
    // it ends in three hooks that close as it takes hold
    const [ex, ey] = L[L.length - 1], open = clamp(1 - (t - .45) / .3, 0, 1);
    for (const s of [-1, 0, 1]) for (let j = 1; j <= 4; j++) { const a = q.face + s * (.35 + .8 * open) - s * j * .16 * (1 - open) * 2; L.push([ex + cos(a) * j * 4, ey + sin(a) * j * 3, max(1, 5 - j)]); }
    ink(g, dense(L));
    hole(g, ex, ey, 5, q.u, 18, 6);
  }

  // --- Z: a thick rope of black from the palm to whoever it has, a hole at each end ---
  function rope(g, x0, y0, x1, y1, reach, t) {
    const n = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / n, ny = (x1 - x0) / n;
    for (const [off, r0, phase] of [[1, 5, 0], [-1, 3, 2]]) { // two strands twisting round each other
      const P = []; for (let i = 0; i <= 20; i++) { const v = i / 20 * reach, w = sin(v * 11 - t * 22 + phase) * 7 * sin(min(1, i / 20) * PI) * off; P.push([x0 + (x1 - x0) * v + nx * w, y0 + (y1 - y0) * v + ny * w, max(4, round(r0 * (1 - .4 * sin(i / 20 * PI))))]); }
      ink(g, dense(P));
    }
  }
  const palm = (p) => [p.x + cos(p.face) * 18, p.y - 26 + sin(p.face) * 12];
  function grasp(g, p, front) { // the rope and the far hole lie behind the bodies, so whoever is held is seen; the hole in the palm is in front
    const m = p.move, t = p.t, [x, y] = palm(p), after = t - m.wu;
    if (after < 0) { if (!front) return; const k = t / m.wu; hole(g, x, y, round(3 + 9 * k), t * 2, 20 + 26 * k, 10); return; }
    const to = m.x ? [p.x + m.x[0], p.y + m.x[1] - 24] : [x + cos(p.face) * 60, y + sin(p.face) * 45];
    if (after < Z.crush) { const out = min(1, after / .08); if (front) { hole(g, x, y, 7, t * 2, 20, 7); return; } rope(g, x, y, to[0], to[1], out, t); hole(g, x + (to[0] - x) * out, y + (to[1] - y) * out, round(11 + 3 * sin(t * 30)), t * 2.4, 30, 10); debris(g, to[0], to[1], t, 34, .8); }
    else if (front && after < Z.crush + .12) hole(g, x, y, round(9 * (1 - (after - Z.crush) / .12)), t * 2, 22, 6);
  }
  const grips = (W) => [W.player, ...W.mates.values()].filter((p) => p.state === 'attack' && p.move && p.move.clip === 'cast:ab_z' && !p.away);

  // --- where a blow lands: a black hole opens on them, drinks, and shuts to nothing. Nothing flies out ---
  const LAND = [];
  const swell = (t, grow, shut, end) => (t < grow ? sin(t / grow * PI / 2) : t < shut ? 1 + .08 * sin(t * 40) : max(0, 1 - ((t - shut) / (end - shut)) ** 2));
  // thin lines that snap into the point where the hole shut
  const snap = (g, x, y, u, n, R, sd) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + sd, far = R * (1 - u), len = R * .6 * (1 - u) + 4; for (let d = far; d < far + len; d += 2) B(g, x + cos(a) * d, y + sin(a) * d, 1, 1); } };
  function swallow(g, L) {
    const t = L.t, [x, y] = [L.x, L.y - 24], big = L.n === 5, k = swell(t, .09, .26, .38);
    if (k > 0) hole(g, x, y, round((big ? 20 : 13) * k), t * 1.6 + L.sd, 16 + (big ? 40 : 20) * k, big ? 16 : 10);
    else if (t < .5) snap(g, x, y, (t - .38) / .12, big ? 14 : 8, big ? 48 : 26, L.sd);
  }
  // --- the fourth hit: the ground turns into a hole, and a great black one opens over it ---
  const RX = 40, RY = 20, LIFE4 = 1.3, SHUT = .72, GONE = .95;
  const spot = (q) => [q.x + cos(q.face) * 56, q.y + sin(q.face) * 42];
  function maw(g, x, y, grow, t) {
    const rx = RX * grow, ry = RY * grow; if (rx < 4) return;
    halo(g, x, y, rx, rx + 12, .5);
    for (const [more, c] of [[4, EDGE[0]], [2, EDGE[1]], [0, BLACK]]) for (let j = -round((ry + more) / 2) * 2; j <= ry + more; j += 2) { const w = round((rx + more) * sqrt(max(0, 1 - (j / (ry + more)) ** 2)) / 2) * 2; if (w) B(g, x - w, y + j, w, 1, c); }
    shine(g, x, y, rx + 1, ry + 1, t * .6);
    spiral(g, x, y, rx, rx * 1.9, 12, t, .5);
  }
  // loose stones drawn in from all round, stretched as they fall
  function debris(g, x, y, t, R, flat) {
    for (let i = 0; i < 16; i++) { const u = (t * 1.5 + rnd(i)) % 1, a = i * 2.4 + u * 2.5, d = R * (1 - u * u); for (let j = 0; j < 1 + round(u * 3); j++) B(g, x + cos(a - j * .07) * (d + j * 2), y + sin(a - j * .07) * (d + j * 2) * flat, u > .6 || i % 3 ? 1 : 2, u > .6 || i % 3 ? 1 : 2); }
  }
  // while the arm is up: it opens under them
  function open4(g, q) {
    const k = clamp((q.u - .1) / .9, 0, 1); if (!k || q.u >= 1) return; const [x, y] = spot(q);
    maw(g, x, y, k, q.u); debris(g, x, y, q.u, 70, .5);
  }
  function erupt(g, L, front) {
    const t = L.t; if (t > LIFE4) return;
    if (!front) { maw(g, L.x, L.y, t < SHUT ? 1 : 1 - clamp((t - SHUT) / (LIFE4 - SHUT), 0, 1), 1 + t); return; }
    const x = L.x, y = L.y - 24, k = swell(t, .14, SHUT, GONE);
    if (k > 0) { const r = round(26 * k); hole(g, x, y, r, t * 1.8 + L.sd, 30 + 40 * k, 18); debris(g, x, y, t, 30 + 44 * k, .8); }
    else if (t < GONE + .16) snap(g, x, y, (t - GONE) / .16, 14, 56, L.sd);
    if (t < .3) { const u = 1 - t / .3; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; B(g, x + cos(a) * (18 + 52 * u), y + sin(a) * (18 + 52 * u) * .8, 1, 1); } } // a ring that closes instead of spreading
  }

  // --- on the enemy: the dark clings to them for a moment ---
  function clings(g, e, now, mark) {
    const t = now / 1000, P = window.PX.pen(g);
    for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i * .27 + e.id * .13) % 1; wisp(P, e.x + [-10, 9, -3, 6][i], e.y - [6, 14, 26, 2][i] - (thrownLift(e, now, mark) || 0), u, i + e.id); }
    P.flush();
  }
  const thrownLift = (e, now, mark) => (e.marks && e.marks.ab_up === mark ? (thrown(e, now, mark) || {}).lift : 0);

  // ================= the world =================
  const moment = (m, t) => (t < m.wu ? t / m.wu : t < m.wu + m.act ? 1 + (t - m.wu) / m.act : min(3, 2 + (t - m.wu - m.act) / m.rec));
  function blows(W) {
    const L = [];
    for (const p of [W.player, ...W.mates.values()]) { const m = p.state === 'attack' && p.move, n = m && /^cast:ab_m([1-4])$/.exec(m.clip); if (!n || p.away) continue; L.push({ p, n: +n[1], x: p.x, y: p.y, face: p.face, u: moment(m, p.t) }); }
    return L;
  }
  function world(W, dt) {
    for (let i = LAND.length - 1; i >= 0; i--) if ((LAND[i].t += dt) >= LAND[i].life) LAND.splice(i, 1);
    const now = new Set();
    for (const q of blows(W)) if (q.u >= 1) {
      now.add(q.p); if (q.p.abLanded) continue; q.p.abLanded = 1;
      const [x, y] = q.n === 4 ? spot(q) : [q.x + cos(q.face) * (q.n === 3 ? CFG.lashReach : 30), q.y + sin(q.face) * (q.n === 3 ? CFG.lashReach * .7 : 24)];
      LAND.push({ x, y, n: q.n, t: q.n === 3 ? -.04 : 0, life: q.n === 4 ? LIFE4 : .5, sd: Math.random() * 9 });
      if (hypot(x - W.player.x, y - W.player.y) > 320) continue;
      if (q.n === 4) { W.noise(.5, .24, 130); W.noise(.3, .14, 1800); W.tone(44, .8, 'sine', .25, -18); W.tone(150, .4, 'sawtooth', .06, -110); W.shake(8); if (q.p === W.player) W.freeze(.08); }
      else if (q.n === 3) { W.noise(.22, .14, 900); W.tone(260, .25, 'sawtooth', .05, -200); W.tone(60, .3, 'sine', .15, -20); W.shake(3); }
      else { W.noise(.14, .14, 340); W.tone(q.n === 1 ? 110 : 140, .24, 'sine', .15, -60); W.tone(420, .12, 'sawtooth', .03, -320); W.shake(2); }
    }
    for (const p of [W.player, ...W.mates.values()]) if (!now.has(p)) p.abLanded = 0;
    // Z: heard when the hole opens, seen and heard again when it crushes
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:ab_z' && !p.away ? p.move : null, at = !m ? 0 : p.t >= m.wu + Z.crush ? 2 : p.t >= m.wu ? 1 : 0, was = p.abGrip || 0; p.abGrip = at; if (at <= was) continue;
      const near = hypot(p.x - W.player.x, p.y - W.player.y) < 320; if (!near) continue;
      if (at === 1) { W.noise(.4, .14, 500); W.tone(300, .35, 'sawtooth', .05, -260); W.tone(55, .5, 'sine', .18, 20); }
      else if (m.x) { LAND.push({ x: p.x + m.x[0], y: p.y + m.x[1], n: 5, t: 0, life: .5, sd: Math.random() * 9 }); W.noise(.4, .22, 160); W.noise(.2, .12, 1800); W.tone(46, .6, 'sine', .24, -18); W.shake(6); if (p === W.player) W.freeze(.07); }
    }
  }
  const paint = (g, fn) => { const P = window.PX.pen(g); fn(P); P.flush(); };
  // below the bodies: the hole in the ground
  function under(g, now, W) {
    const L = blows(W), G = grips(W); if (!L.length && !LAND.length && !G.length) return;
    paint(g, (P) => { for (const p of G) grasp(P, p, 0); for (const l of LAND) if (l.n === 4 && l.t >= 0) erupt(P, l, 0); for (const q of L) { if (q.n === 4) open4(P, q); } });
  }
  // above them: what is in the hand, the crescents, the lash, the black holes where blows land
  function over(g, now, W) {
    const L = blows(W), G = grips(W); if (!L.length && !LAND.length && !G.length) return;
    paint(g, (P) => { for (const p of G) grasp(P, p, 1); for (const q of L) { if (q.u < .85) gather(P, q); if (q.n === 1) over1(P, q); if (q.n === 2) over2(P, q); if (q.n === 3) lash(P, q); } for (const l of LAND) { if (l.t < 0) continue; if (l.n === 4) erupt(P, l, 1); else swallow(P, l); } });
  }
  const reset = () => {}, leave = () => { LAND.length = 0; };

  K.add({
    id: 'abyss',
    fruit: { name: 'Abyss Abyss Fruit', type: 'Logia', rarity: 'legendary', color: '#b45cf0', dark: '#000000', role: 'Darkness', off: true, moves: [K.move('Void Grip', 'A black hole opens in your palm, drags one enemy into your hand and crushes them. They cannot act while you have them.', 'ab_z', 200, [Z.wu, Z.act, Z.rec], 22, 55, 7, { parts: 'ab_grip', icon: 'fruit_abyss_z', knock: 1 })], passive: 'Your blows open black holes that take things in.', desc: 'A black fruit with a hollow in its side that no light comes back out of. It is strangely cold, and your hand wants to stay on it.' },
    casts: {
      // eight drawings each. 1: draw back low, coil, up high, over, contact as the wind-up ends, follow through, held, stance
      ab_m1: [[0, {}], [.3, { r: [-4, 2], l: [4, 4], ang: -60, lean: -2, crouch: 3, wide: 2 }], [.66, { r: [-6, -10], l: [7, 0], ang: -130, lean: -4, crouch: 1, wide: 3, hop: 2 }], [.86, { r: [5, -8], l: [4, 2], ang: -70, lean: 2, crouch: 1, wide: 4 }], [1, { r: [13, 1], l: [-4, 4], ang: 20, lean: 6, crouch: 4, wide: 5 }], [1.35, { r: [8, 9], l: [-6, 3], ang: 75, lean: 6, crouch: 6, wide: 5 }], [2.35, { r: [6, 9], l: [-4, 4], ang: 80, lean: 3, crouch: 4, wide: 4 }], [3, {}]],
      // 2: the backhand. across the body, far round, turn, out as the wind-up ends, through, held high, settle
      ab_m2: [[0, {}], [.3, { r: [-3, 5], l: [4, 4], ang: 140, lean: -2, crouch: 3, wide: 3 }], [.66, { r: [-9, 2], l: [8, 1], ang: 186, lean: -5, crouch: 4, wide: 4 }], [.86, { r: [0, 7], l: [3, 3], ang: 95, lean: 0, crouch: 4, wide: 5 }], [1, { r: [12, 1], l: [-5, 3], ang: 0, lean: 5, crouch: 3, wide: 5 }], [1.35, { r: [11, -6], l: [-7, 3], ang: -50, lean: 6, crouch: 2, wide: 5 }], [2.35, { r: [9, -6], l: [-5, 4], ang: -55, lean: 3, crouch: 2, wide: 4 }], [3, {}]],
      // 3: the lash. sink, hand to the ground, coil, flick, the whole arm out as it flies, haul back, settle
      ab_m3: [[0, {}], [.3, { r: [-3, 7], l: [4, 3], ang: 100, lean: -1, crouch: 5, wide: 4 }], [.66, { r: [-7, 9], l: [8, 1], ang: 120, lean: -3, crouch: 7, wide: 5 }], [.86, { r: [5, 9], l: [2, 3], ang: 40, lean: 4, crouch: 6, wide: 6 }], [1, { r: [15, 4], l: [-6, 3], ang: 5, lean: 8, crouch: 5, wide: 6 }], [1.4, { r: [14, 2], l: [-6, 3], ang: -5, lean: 7, crouch: 4, wide: 6 }], [2.35, { r: [-5, 0], l: [6, 1], ang: -45, lean: -5, crouch: 3, wide: 4 }], [3, {}]],
      // Z: the open palm goes out, held as the hole grows, out as it takes hold, hauled back to the hip, cocked, driven in, held, stance
      ab_z: [[0, {}], [.4, { r: [6, -2], l: [-2, 4], ang: -10, lean: 1, crouch: 3, wide: 4 }], [1, { r: [15, -3], l: [-6, 3], ang: -5, lean: 5, crouch: 3, wide: 6 }], [1.45, { r: [4, 1], l: [-3, 3], ang: 0, lean: -3, crouch: 4, wide: 6 }], [1.6, { r: [-5, 2], l: [8, 1], ang: -20, lean: -5, crouch: 5, wide: 6 }], [1.73, { r: [15, 1], l: [-7, 4], ang: 0, lean: 8, crouch: 4, wide: 7 }], [2.4, { r: [12, 3], l: [-5, 4], ang: 15, lean: 5, crouch: 4, wide: 5 }], [3, {}]],
      // 4: both arms rise slowly over the head, a little hop, and everything comes down as the wind-up ends
      ab_m4: [[0, {}], [.25, { r: [0, 0], l: [2, 0], ang: -60, lean: -1, crouch: 4, wide: 4 }], [.6, { r: [-2, -13], l: [2, -13], ang: -100, lean: -3, crouch: 0, wide: 3, hop: 4 }], [.86, { r: [1, -15], l: [4, -14], ang: -90, lean: -4, crouch: 0, wide: 3, hop: 9 }], [1, { r: [11, 8], l: [6, 8], ang: 70, lean: 7, crouch: 9, wide: 7 }], [1.5, { r: [10, 10], l: [5, 10], ang: 80, lean: 6, crouch: 10, wide: 7 }], [2.45, { r: [7, 6], l: [3, 7], ang: 60, lean: 3, crouch: 5, wide: 5 }], [3, {}]],
    },
    run: { 'cast:ab_z': grip }, cast: () => true, sound: () => true,
    status: { ab_held: { hold: true, max: 2, tick: (W, e, dt, mark) => tugged(W, e, dt, mark, Z.pull), draw: clings },
      ab_dim: { slow: .7, draw: clings }, ab_tug: { slow: .6, tick: tugged, draw: clings }, ab_up: { slow: .5, shape: thrown, draw: clings } },
    attack, hit, world, under, over, reset, leave, style: 'Darkness',
    icons: { fruit_abyss: ['....cc...', '...cc....', '..dddd...', '.dccccdd.', 'dccddccd.', 'dcddddcd.', 'dccddccd.', '.dccccdd.', '..ddddd..'],
      fruit_abyss_z: ['..kkk....', '.kwwwk...', 'kw...wk..', 'kw...wkkk', 'kw...wk.k', '.kwwwk..k', '..kkk..kk', '.......k.', '......kk.'] },
  });
})();
