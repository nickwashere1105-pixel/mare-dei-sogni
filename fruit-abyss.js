// Mare dei Sogni: the Abyss Abyss Fruit, a darkness of our own that takes things in. Everything of this fruit goes in this file (and in files whose names begin with fruit-abyss-), through FRUITKIT.add: see docs/fruits/abyss.md
// Built one move at a time, each one shown to Nick before the next. So far: the basic attack, four hits.
// 1 = a dark-wrapped blow from above · 2 = the same back the other way · 3 = a shadow lash along the ground that tugs them in · 4 = the ground opens under them and throws up spines of dark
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
  function hit(t, m, ang, dmg, W) {
    if (!m.ab) return;
    // a status replaces the burn of a lit back (Lunarians): keep it, and let the mark last as long as the fire
    const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {}, time = burn ? CFG.burning : CFG.mark;
    const still = t.def && (t.def.figure || t.def.king); // nothing drags or lifts the Admiral or a Sea King
    if (m.ab === 3 && !still) { // v = pixels to drag x 100 + the angle the blow went (0 to 2 pi)
      const d = hypot(t.x - W.player.x, t.y - W.player.y), pull = round(clamp(d - CFG.near, 0, CFG.tug) * (t.def && t.def.weak ? 1 : .5));
      return { k: 'ab_tug', time, v: pull * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...more };
    }
    if (m.ab === 4 && !still) { const d = burn ? CFG.burning : CFG.up; return { k: 'ab_up', time: d, v: d, ...more }; }
    return { k: 'ab_dim', time, v: time, ...more };
  }
  // only the machine that runs the enemies moves them
  function tugged(W, e, dt, mark) {
    const px = Math.floor(mark.v / 100), a = mark.v % 100, left = px - (mark.gone || 0); if (left <= 0 || !W.movable(e)) return;
    const step = min(left, px / CFG.drag * dt), x = e.x - cos(a) * step, y = e.y - sin(a) * step; mark.gone = (mark.gone || 0) + step;
    if (W.walkable(x, y) && W.clear(e.x, e.y, x, y) && !W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + (e.r || 6))) { e.x = x; e.y = y; }
  }
  // thrown up by the spines, lands, settles. Even steps and no turning in the air, so the big pixels stay sharp
  function thrown(e, now, mark) {
    const dur = mark.v * (e.def.weak ? 1 : .55), u = clamp((dur - mark.t) / dur, 0, 1), H = e.def.weak ? 24 : 12;
    if (u < .7) return { lift: round(sin(u / .7 * PI) * H / 2) * 2 };
    return u < .84 ? { sx: 1.3, sy: .7 } : null;
  }

  // ================= drawing: big pixels (2x2), on even places =================
  // black at the heart, edged in deep sea green, never purple (that is gravity's colour)
  const C = { void: '#05070c', deep: '#0f3038', sea: '#1d6e70', pale: '#7fe0c8', white: '#f0fff8', rock: '#8a7a66', rockD: '#4a3e34' };
  const B = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x / 2) * 2, round(y / 2) * 2, w * 2, h * 2); };
  const disc = (g, x, y, r, col) => { for (let j = -r; j <= r; j += 2) { const w = round(sqrt(max(0, r * r - j * j)) / 2) * 2; if (w) B(g, x - w, y + j, w, 1, col); } };
  // many round blots that flow into one body of dark: all the edges first, then all the hearts, so no edge is left inside it
  function ink(g, L) {
    for (const [x, y, r] of L) if (r >= 2) disc(g, x, y, r + 2, r >= 4 ? C.sea : C.deep);
    for (const [x, y, r] of L) if (r >= 4) disc(g, x, y, r, C.deep);
    for (const [x, y, r] of L) if (r >= 3) disc(g, x, y + 1, r - 1, C.void);
  }
  // the points of one stroke, set close enough that it reads as a single body and not a string of beads
  const dense = (P) => { const L = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay, ar] = P[i - 1], [bx, by, br] = P[i], n = max(1, Math.ceil(hypot(bx - ax, by - ay) / 2)); for (let j = 1; j <= n; j++) L.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, round(ar + (br - ar) * j / n)]); } return L; };
  const ring = (g, x, y, rx, ry, col, o = {}) => { const n = o.n || round(rx * 2.4); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + (o.turn || 0); if (o.dash && i % o.dash === 0) continue; B(g, x + cos(a) * rx, y + sin(a) * ry, o.w || 1, 1, col); } };
  const way = (x, y, a, along, across = 0) => [x + cos(a) * along - sin(a) * across, y + (sin(a) * along + cos(a) * across) * .7];
  // a little flame of dark that rises and thins
  const wisp = (g, x, y, t, sd) => ink(g, [[x + sin(t * 9 + sd) * 2, y - t * 18, round(5 * (1 - t))], [x + sin(t * 9 + sd + 1) * 2, y - t * 18 + 5, round(3 * (1 - t))]]);
  // stars of pale light: the only bright thing in it
  const spark = (g, x, y, s) => { B(g, x, y, 1, 1, C.white); if (s > 1) { for (const [dx, dy] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) B(g, x + dx, y + dy, 1, 1, C.pale); } if (s > 2) { for (const [dx, dy] of [[4, 0], [-4, 0], [0, 4], [0, -4]]) B(g, x + dx, y + dy, 1, 1, C.sea); } };

  // the hand: dark runs INTO it while the blow is drawn back
  function gather(g, q) {
    const k = clamp(q.u / .85, 0, 1), c = cos(q.face), s = sin(q.face), hx = q.x - c * 12, hy = q.y - 28 - s * 6;
    for (let i = 0; i < 4; i++) { // four curling streams, each running in along its own spiral
      const u = (q.u * 1.9 + i * .25) % 1, P = []; for (let j = 0; j < 7; j++) { const R = 28 * (1 - u) + j * 3 + 4, a = i * PI / 2 + q.u * 5 - j * .2 + u * 2; P.push([hx + cos(a) * R, hy + sin(a) * R * .7, max(2, round(4 - j * .4))]); }
      ink(g, dense(P));
    }
    ink(g, [[hx, hy, round(3 + 4 * k)]]); spark(g, hx, hy, k > .8 ? 3 : k > .5 ? 2 : 1);
  }
  // a crescent of dark: it rushes to its end, then its tail catches up and breaks into drops
  function crescent(g, q, at) {
    const t = q.u - .82; if (t < 0 || t > 1.35) return; const head = min(1, t / .3), tail = clamp((t - .28) / .8, 0, 1); if (head - tail < .03) return;
    const L = []; for (let i = 0; i <= 26; i++) { const v = i / 26, u = tail + (head - tail) * v, [x, y] = at(u); L.push([x, y, round((2 + 9 * sin(min(1, v * 1.05) * PI * .72)) * (1 - tail * .65))]); }
    ink(g, dense(L));
    for (let i = 2; i <= 24; i += 2) { const v = i / 26, u = tail + (head - tail) * v, [x, y] = at(u), [X, Y] = at(min(1, u + .03)), n = hypot(X - x, Y - y) || 1; if (v > .4) B(g, x + (Y - y) / n * 4, y - (X - x) / n * 4, 1, 1, v > .8 ? C.white : C.pale); } // one bright line inside the edge
    for (let i = 0; i < 7; i++) { const u = tail * rnd(i + 1), [x, y] = at(u), a = (t - .3) * (1 + rnd(i)); if (t > .35 && a < .8) disc(g, x + (rnd(i + 5) - .5) * 14, y + a * 18, max(1, round(3 * (1 - a))), C.void); }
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
    for (let i = 3; i < 32; i += 3) { const [x, y, r] = L[i]; B(g, x, y - r + 2, 1, 1, (i + round(q.u * 14)) % 9 < 3 ? C.white : C.pale); }
  }

  // --- where a blow lands: the dark swallows the light round it, then spits pale sparks ---
  const LAND = [];
  function swallow(g, L) {
    const t = L.t, [x, y] = [L.x, L.y - 24];
    if (t < .14) { const k = t / .14; ink(g, [[x, y, round(8 * sin(k * PI * .9) + 2)]]); for (let i = 0; i < 8; i++) { const a = i * .785 + L.sd, R = 24 * (1 - k) + 10; for (let d = R; d < R + 10; d += 2) B(g, x + cos(a) * d, y + sin(a) * d * .8, 1, 1, d < R + 4 ? C.white : C.pale); } spark(g, x, y, 3); }
    else if (t < .42) { const k = (t - .14) / .28, R = 8 + 24 * (1 - (1 - k) ** 2); for (let i = 0; i < 7; i++) { const a = i * .9 + L.sd, P = [0, 1, 2].map((j) => [x + cos(a) * (R - j * 5), y + sin(a) * (R - j * 5) * .8, max(1, round((4 - j * 1.3) * (1 - k)))]); ink(g, dense(P)); } ring(g, x, y, R, R * .8, k < .5 ? C.pale : C.sea, { dash: 3 }); if (k < .6) for (let i = 0; i < 4; i++) { const a = i * 1.57 + L.sd + .5; spark(g, x + cos(a) * (R + 6), y + sin(a) * (R + 6) * .8, k < .35 ? 2 : 1); } }
  }
  // --- the fourth hit: the ground opens, spines of dark come up through it ---
  const RX = 40, RY = 20, LIFE4 = 1.25;
  const spot = (q) => [q.x + cos(q.face) * 56, q.y + sin(q.face) * 42];
  function maw(g, x, y, grow, t) {
    const rx = RX * grow, ry = RY * grow; if (rx < 3) return;
    for (const [s, col] of [[1.18, C.deep], [1.08, C.sea], [1, C.void]]) for (let j = -round(ry * s); j <= ry * s; j += 2) { const w = round(rx * s * sqrt(max(0, 1 - (j / (ry * s)) ** 2)) / 2) * 2; if (w) B(g, x - w, y + j, w, 1, col); }
    for (let arm = 0; arm < 4; arm++) for (let i = 0; i < 18; i++) { const v = i / 18, a = arm * PI / 2 + v * 3.4 - t * 7; B(g, x + cos(a) * rx * (1 - v), y + sin(a) * ry * (1 - v), v < .4 ? 2 : 1, 1, v < .25 ? C.sea : v < .6 ? C.deep : C.pale); } // it turns, everything going in
  }
  // while the arm is up: it opens under them and loose things run into it
  function open4(g, q) {
    const k = clamp((q.u - .1) / .9, 0, 1); if (!k || q.u >= 1) return; const [x, y] = spot(q);
    maw(g, x, y, k, q.u);
    for (let i = 0; i < 10; i++) { const a = i * .63 + q.u * 3, u = (q.u * 1.8 + rnd(i)) % 1, R = 1.9 - 1.5 * u; B(g, x + cos(a) * RX * R, y + sin(a) * RY * R, u > .5 ? 1 : 2, u > .5 ? 1 : 2, i % 3 ? C.rockD : C.rock); }
  }
  // a blade of dark: flat black with one lit edge, narrowing to a point
  function spine(g, x, y, H, w, lean) {
    const at = (h) => { const v = h / max(1, H); return [x + lean * v * v * H * .5, max(0, round(w * (1 - v)))]; };
    for (let h = 0; h <= H; h += 2) { const [X, r] = at(h); B(g, X - r - 2, y - h, r * 1 + 2, 1, C.sea); B(g, X - 2, y - h, round(r / 2) + 2, 1, C.deep); }
    for (let h = 0; h <= H - 4; h += 2) { const [X, r] = at(h); if (r > 1) B(g, X - r, y - h, r, 1, C.void); }
    for (let h = 4; h < H * .7; h += 2) { const [X, r] = at(h); if (r > 2) B(g, X - r, y - h, 1, 1, h > H * .4 ? C.pale : C.sea); }
    const [tx] = at(H); B(g, tx, y - H - 2, 1, 2, C.pale);
  }
  const SPINES = [[-1, -.1, 30, 6, -.6], [-.6, -.75, 48, 7, -.35], [.05, -1, 62, 8, .05], [.66, -.7, 46, 7, .4], [1.02, -.05, 34, 6, .6], [-.85, .55, 14, 4, -.6], [.88, .5, 16, 4, .6], [.05, 1, 8, 3, 0]];
  function erupt(g, L, front) {
    const t = L.t; if (t > LIFE4) return;
    if (!front) maw(g, L.x, L.y, t < .7 ? 1 : 1 - (t - .7) / (LIFE4 - .7), 1 + t);
    SPINES.forEach(([a, b, H, w, lean], i) => {
      if ((b > 0) !== !!front) return; const due = i * .012, up = clamp((t - due) / .1, 0, 1), down = clamp((t - .42 - due * 3) / .34, 0, 1), h = H * (1 - (1 - up) ** 3) * (1 + .18 * sin(min(1, up) * PI)) * (1 - down * down); if (h < 4) return;
      spine(g, L.x + a * RX * .9, L.y + b * RY * .8, round(h), max(1, round(w * (1 - down * .6))), lean);
    });
    if (!front) return;
    if (t < .09) { spark(g, L.x, L.y - 8, 3); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2; for (let d = 36; d < 56 + 14 * rnd(i); d += 4) B(g, L.x + cos(a) * d, L.y + sin(a) * d * .55, 1, 1, d < 46 ? C.white : C.pale); } }
    if (t < .45) { const k = t / .45, e = 1 - (1 - k) ** 2; ring(g, L.x, L.y, RX * (1 + 1.1 * e), RY * (1 + 1.1 * e), k < .3 ? C.white : k < .6 ? C.pale : C.sea, { w: k < .4 ? 2 : 1, dash: k > .6 ? 2 : 0 }); }
    for (let i = 0; i < 14; i++) { const u = t / (.55 + .2 * rnd(i)); if (u >= 1) continue; const a = i * .449 + L.sd, R = .5 + 1.2 * u, h = sin(u * PI) * (20 + 34 * rnd(i + 2)), x = L.x + cos(a) * RX * R, y = L.y + sin(a) * RY * R - h; if (i % 3) disc(g, x, y, max(1, round(4 * (1 - u))), C.void); else { B(g, x, y, 2, 2, C.rockD); B(g, x, y, 1, 1, C.rock); } }
    if (t > .5 && t < 1.15) for (let i = 0; i < 6; i++) { const u = (t - .5) / .65; wisp(g, L.x + (i - 2.5) * 12, L.y + sin(i * 2) * 8, clamp(u + rnd(i) * .2 - .1, 0, 1), i); }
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
  }
  const paint = (g, fn) => { const P = window.PX.pen(g); fn(P); P.flush(); };
  // below the bodies: the opening in the ground, the spines behind, the lash on the floor
  function under(g, now, W) {
    const L = blows(W); if (!L.length && !LAND.length) return;
    paint(g, (P) => { for (const l of LAND) if (l.n === 4 && l.t >= 0) erupt(P, l, 0); for (const q of L) { if (q.n === 4) open4(P, q); } });
  }
  // above them: what is in the hand, the crescents, the spines in front, the burst where it lands
  function over(g, now, W) {
    const L = blows(W); if (!L.length && !LAND.length) return;
    paint(g, (P) => { for (const q of L) { if (q.u < .85) gather(P, q); if (q.n === 1) over1(P, q); if (q.n === 2) over2(P, q); if (q.n === 3) lash(P, q); } for (const l of LAND) { if (l.t < 0) continue; if (l.n === 4) erupt(P, l, 1); else swallow(P, l); } });
  }
  const reset = () => {}, leave = () => { LAND.length = 0; };

  K.add({
    id: 'abyss',
    fruit: { name: 'Abyss Abyss Fruit', type: 'Logia', rarity: 'legendary', color: '#3fbfa8', dark: '#0f3038', role: 'Darkness', off: true, passive: 'Your blows are wrapped in a dark that takes things in.', desc: 'A black fruit with a hollow in its side that no light comes back out of. It is strangely cold, and your hand wants to stay on it.' },
    casts: {
      // eight drawings each. 1: draw back low, coil, up high, over, contact as the wind-up ends, follow through, held, stance
      ab_m1: [[0, {}], [.3, { r: [-4, 2], l: [4, 4], ang: -60, lean: -2, crouch: 3, wide: 2 }], [.66, { r: [-6, -10], l: [7, 0], ang: -130, lean: -4, crouch: 1, wide: 3, hop: 2 }], [.86, { r: [5, -8], l: [4, 2], ang: -70, lean: 2, crouch: 1, wide: 4 }], [1, { r: [13, 1], l: [-4, 4], ang: 20, lean: 6, crouch: 4, wide: 5 }], [1.35, { r: [8, 9], l: [-6, 3], ang: 75, lean: 6, crouch: 6, wide: 5 }], [2.35, { r: [6, 9], l: [-4, 4], ang: 80, lean: 3, crouch: 4, wide: 4 }], [3, {}]],
      // 2: the backhand. across the body, far round, turn, out as the wind-up ends, through, held high, settle
      ab_m2: [[0, {}], [.3, { r: [-3, 5], l: [4, 4], ang: 140, lean: -2, crouch: 3, wide: 3 }], [.66, { r: [-9, 2], l: [8, 1], ang: 186, lean: -5, crouch: 4, wide: 4 }], [.86, { r: [0, 7], l: [3, 3], ang: 95, lean: 0, crouch: 4, wide: 5 }], [1, { r: [12, 1], l: [-5, 3], ang: 0, lean: 5, crouch: 3, wide: 5 }], [1.35, { r: [11, -6], l: [-7, 3], ang: -50, lean: 6, crouch: 2, wide: 5 }], [2.35, { r: [9, -6], l: [-5, 4], ang: -55, lean: 3, crouch: 2, wide: 4 }], [3, {}]],
      // 3: the lash. sink, hand to the ground, coil, flick, the whole arm out as it flies, haul back, settle
      ab_m3: [[0, {}], [.3, { r: [-3, 7], l: [4, 3], ang: 100, lean: -1, crouch: 5, wide: 4 }], [.66, { r: [-7, 9], l: [8, 1], ang: 120, lean: -3, crouch: 7, wide: 5 }], [.86, { r: [5, 9], l: [2, 3], ang: 40, lean: 4, crouch: 6, wide: 6 }], [1, { r: [15, 4], l: [-6, 3], ang: 5, lean: 8, crouch: 5, wide: 6 }], [1.4, { r: [14, 2], l: [-6, 3], ang: -5, lean: 7, crouch: 4, wide: 6 }], [2.35, { r: [-5, 0], l: [6, 1], ang: -45, lean: -5, crouch: 3, wide: 4 }], [3, {}]],
      // 4: both arms rise slowly over the head, a little hop, and everything comes down as the wind-up ends
      ab_m4: [[0, {}], [.25, { r: [0, 0], l: [2, 0], ang: -60, lean: -1, crouch: 4, wide: 4 }], [.6, { r: [-2, -13], l: [2, -13], ang: -100, lean: -3, crouch: 0, wide: 3, hop: 4 }], [.86, { r: [1, -15], l: [4, -14], ang: -90, lean: -4, crouch: 0, wide: 3, hop: 9 }], [1, { r: [11, 8], l: [6, 8], ang: 70, lean: 7, crouch: 9, wide: 7 }], [1.5, { r: [10, 10], l: [5, 10], ang: 80, lean: 6, crouch: 10, wide: 7 }], [2.45, { r: [7, 6], l: [3, 7], ang: 60, lean: 3, crouch: 5, wide: 5 }], [3, {}]],
    },
    status: { ab_dim: { slow: .7, draw: clings }, ab_tug: { slow: .6, tick: tugged, draw: clings }, ab_up: { slow: .5, shape: thrown, draw: clings } },
    attack, hit, world, under, over, reset, leave, style: 'Darkness',
    icons: { fruit_abyss: ['....cc...', '...cc....', '..dddd...', '.dccccdd.', 'dccddccd.', 'dcddddcd.', 'dccddccd.', '.dccccdd.', '..ddddd..'] },
  });
})();
