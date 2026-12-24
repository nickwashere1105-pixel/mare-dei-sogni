// Mare dei Sogni — Gomu Gomu no Kong Organ, the second move of Gear 4 Bounceman.
// Both fists go back into the forearms, then he fires Kong Guns without a pause over a wide front. He is so fast that two more pairs of arms are seen: three on one side and three on the other, like the pipes of an organ. At the end all six fire together.
// The arms are the drawings of kong.js. Here: where the six of them are (HOLD, FIRE), when each one fires (T, ORDER), the picture and the gameplay. Numbers to tune are in combat-data.js (rig) and in T.
'use strict';
window.ORGAN = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, E2 = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, rnd = (i, v = 0) => { const q = Math.sin((i + 1) * 57.3 + v * 91.7) * 43758.5; return q - Math.floor(q); };
  // seconds: gap = between one shot and the next, shots = how many; out, hold, back = one shot; unfold = the other arms appear; gather = all fists go in again; shot, stay = the last volley; home, rest = the arms come back. reach = how far the fists go
  const T = { wu: .6, gap: .052, shots: 24, out: .045, hold: .04, back: .11, unfold: .14, gather: .18, shot: .05, stay: .2, home: .3, rest: .3, reach: 108 };
  // the arms: 0-2 on the left of where he aims, 3-5 on the right. rank 0 = his own arm, 1 and 2 = the afterimages. ORDER = who fires after whom, START, END = how far from the middle each lane begins and ends
  const rank = (j) => j % 3, hand = (j) => (j < 3 ? -1 : 1), ORDER = [0, 4, 2, 3, 1, 5], TURN = [0, 1, 2, 3, 4, 5].map((j) => ORDER.indexOf(j)), END = [9, 37, 64], START = [6, 28, 52];
  // the elbows from the belt (x ahead or outwards, y down). near = the arm on our side when he is seen from the side, far = the one behind the chest, wide = from the front and from behind
  const HOLD = { near: [-41, -20], far: [-7, -31], wide: [33, -28] }, FIRE = { near: [[-25, -18], [-28, -4], [-32, 10]], far: [[1, -32], [-5, -45], [-11, -58]], wide: [[28, -27], [45, -35], [61, -29]] };
  const LOAD = [[0, { belt: 27, lean: -2, w: 0, k: 0, d: 5 }], [.06, { belt: 21, lean: -7, w: .1, k: 0, d: 0 }], [.13, { belt: 20, lean: -9, w: .55, k: 0, d: -2 }], [.2, { belt: 21, lean: -8, w: .8, k: .3, d: -1 }], [.27, { belt: 20, lean: -8, w: .95, k: .7, d: 0 }], [.34, { belt: 18, lean: -11, w: 1.1, k: 1, d: -2 }], [.4, { belt: 20, lean: -8, w: 1, k: 1, d: 1 }], [.46, { belt: 19, lean: -10, w: 1.05, k: 1, d: 0, tense: 1 }]];

  // ================= the poses =================
  // st.x = [phase, when it began, six times how far, six times how much to the side, who has hit (one bit each)]: 0 he loads, 1 he fires, 2 all fists go in, 3 all together, 4 the arms come home, 5 he rests
  const full = (x) => x && x.length > 14;
  // arm j at the time q of the rapid fire: e = how far out (0-1), t = seconds since it has left, -1 = not yet
  const shotAt = (j, q) => { const K = Math.min(T.shots - 1, Math.floor(q / T.gap)), k = K - ((K % 6) - TURN[j] + 6) % 6; if (k < 0) return { e: 0, t: -1 }; const t = q - k * T.gap; return { t, k, e: t < T.out ? 1 - (1 - t / T.out) ** 2 : t < T.out + T.hold ? 1 : 1 - E2((t - T.out - T.hold) / T.back) }; };
  function frame(st, g) {
    const { t, a } = st, x = full(st.x) ? st.x : [0, 0], ph = x[0] | 0, q = Math.max(0, t - x[1]), side = g.side, F = BOUND.fists(g); if (ph === 5) { const R = BOUND.stance('idle', q, { ...st, rest: q }, g); R.restT = q; return R; }
    let P; if (ph === 0) { let n = 0; while (n < LOAD.length - 1 && t >= LOAD[n + 1][0]) n++; P = { legs: 'brace', ...LOAD[n][1], show: 0, fire: 0 }; if (P.tense) { P.d += Math.floor(t * 28) % 2 ? .8 : -.8; F.tense = 1; } }
    else { P = { legs: side ? 'lunge' : 'stamp', belt: 20, lean: 9, w: .85, k: 1, d: 0, show: 1, fire: 1 };
      if (ph === 1) { P.fire = E2(q / .07); P.show = clamp(q / T.unfold, 0, 1); P.lean = 9 + (Math.floor(q / T.gap) % 2 ? 1.2 : -1.2); P.belt = 20 - (Math.floor(q / T.gap / 3) % 2); }
      if (ph === 2) { const u = q / T.gather; P.d = -7 * E2(u * 1.6); P.w = lerp(.85, 1.1, E2(u)); P.lean = lerp(9, -4, E2(u * 1.4)); F.tense = 1; }
      if (ph === 3) { const j = q > T.shot ? 5 * Math.exp(-(q - T.shot) * 16) * Math.cos((q - T.shot) * 60) : 0; P.lean = 16; P.d = -j; P.w = .9; }
      if (ph === 4) { const u = clamp(q / T.home, 0, 1), w = Math.exp(-q * 9) * Math.sin(q * 46); P.show = 1 - E2((u - .3) / .4); P.fire = 1 - E2((u - .4) / .5); P.lean = 8 - 8 * u - 3 * w; P.belt = 20 + 4 * u; P.w = lerp(.85, .12, E2((u - .4) / .5)) + .08 * w; if (u > .45) { P.k = 0; P.grow = E2((u - .45) / .4); } if (u > .7) P.legs = 'brace'; } }
    P.arms = [0, 1, 2, 3, 4, 5].map((j) => { const u = x[2 + j] || T.reach * g.G, v = x[8 + j] || hand(j) * END[rank(j)] * g.G, hit = ((x[14] | 0) >> j) & 1; if (ph === 1) return { u, v, hit, ...shotAt(j, q) }; return { u, v, hit, t: q, e: ph === 3 ? clamp(q / T.shot, 0, 1) : ph === 4 ? 1 - E2(q / .13) : 0 }; });
    P.volley = ph === 1; P.out = P.arms.some((A) => A.e > .02 || (ph === 1 && A.t >= 0)) ? 1 : 0; P.a = a; P.by = ORGAN; F.kong = P; F.rise = P.belt * g.G - g.hip; F.tilt = side ? P.lean : P.lean * .5; F.sq = 0; return F; }

  // ================= the picture =================
  // a small star where a fist lands
  const star = (g, x, y, r, n) => { for (const [f, col] of [[1.16, '#16060b'], [1, '#a01830'], [.72, '#ff8c9c'], [.46, '#ffffff']]) { g.fillStyle = col; g.beginPath(); for (let i = 0; i < 18; i++) { const b = i * PI / 9 + n, l = r * f * (i % 2 ? .48 : .85 + .3 * rnd(i, n)); g[i ? 'lineTo' : 'moveTo'](Math.round(x + Math.cos(b) * l), Math.round(y + Math.sin(b) * l * .88)); } g.fill(); } };
  // the same layers as KONG.paint: 'under' the trunk, 'over' it, 'far' = what has been fired, over the enemies
  function paint(layer, P, o) {
    const { b, G, W, H: high, hip, Z, side, c, up, armed, LC } = o, K = KONG, th = side ? P.lean * PI / 180 : 0, C = Math.cos(th), S = Math.sin(th), Y0 = -Math.round(hip + Z), R = Math.round, put = (A, x, y) => b.drawImage(A.c, R(x) + A.x, R(y) + A.y), on = (dx, dz) => [dx * C + dz * S, Y0 + dx * S - dz * C], mirror = side && c < 0, a = side ? Math.atan2(Math.sin(P.a), Math.abs(Math.cos(P.a))) : P.a, ca = Math.cos(a), sa = Math.sin(a), a0 = b.globalAlpha; b.save(); if (mirror) b.scale(-1, 1);
    // where arm j is: its shoulder, elbow, direction, the mouth of the forearm and how far the fist can go. sg = on which side of the picture
    const geo = (j) => { const A = P.arms[j], r = rank(j), sg = mirror ? -hand(j) : hand(j), nearer = sg > 0, v = mirror ? -A.v : A.v; // seen from the front his left is on the right of the screen
      const X = side ? 1 : up ? sg : -sg, hold = side ? (nearer ? HOLD.near : HOLD.far) : [HOLD.wide[0] * X, HOLD.wide[1]], F = side ? (nearer ? FIRE.near : FIRE.far) : FIRE.wide, own = side ? F[0] : [F[0][0] * X, F[0][1]], at = side ? F[r] : [F[r][0] * X, F[r][1]], q = P.fire, z = P.show, d = P.d;
      const e0 = [lerp(hold[0], own[0], q), lerp(hold[1], own[1], q)], e = [lerp(e0[0], at[0], r ? z : 1), lerp(e0[1], at[1], r ? z : 1)]; if (!r) { e[0] = e0[0]; e[1] = e0[1]; }
      const E = [(e[0] + ca * d) * G, Y0 + (e[1] + sa * d * .7) * G], goal = [A.u * ca - v * sa, A.u * sa + v * ca - 27 * G], rest = [80 * G * ca + E[0] * .5, 80 * G * sa + E[1]], i = K.bin(Math.atan2(lerp(rest[1], goal[1], q) - E[1], lerp(rest[0], goal[0], q) - E[0])), n = K.rad(i), dc = Math.cos(n), ds = Math.sin(n), L = K.longOf(i, P.w) * G, M = [E[0] + dc * L, E[1] + ds * L], sh = side ? on(nearer ? -W * .4 : W * .3, high * .77) : [X * W * .4, Y0 - high * .77];
      return { A, r, j, E, i, dc, ds, L, M, sh, nearer, l: Math.max(4 * G, Math.hypot(goal[0] - M[0], goal[1] - M[1]) - 5 * G) }; };
    const L6 = [2, 5, 1, 4, 0, 3].map(geo).filter((q) => !q.r || P.show > .05), veil = (q) => (q.r ? P.show * (.74 + .08 * q.A.e) : 1), tint = (q) => (armed ? 1 : 0) + (q.r ? 2 : 0);
    // the arm up to the mouth of the forearm
    const arm = (q) => { const { E, i, sh, A } = q, dx = E[0] - sh[0], dy = E[1] - sh[1], out = A.e > .02; b.globalAlpha = a0 * veil(q); put(K.upper(K.bin(Math.atan2(dy, dx)), Math.hypot(dx, dy) / G, G, tint(q)), sh[0], sh[1]); put(K.forearm(i, P.w, out ? .7 : P.k, G, tint(q)), E[0], E[1]); if (!out && P.k < .85) { const s = (P.k < .1 ? 6 : P.k < .5 ? 5 : 3) * G; put(K.fist(i, P.grow != null ? lerp(10, 15, P.grow) : P.k < .1 ? 15 : P.k < .5 ? 13.4 : 11, G, armed), E[0] + q.dc * (q.L + s), E[1] + q.ds * (q.L + s)); } b.globalAlpha = a0; };
    // what comes out of it, k = how far, and the trace it leaves in the air for a moment
    const shoot = (q, k, alpha, ghost) => { const { M, dc, ds, i, l } = q, d = l * k, z = ghost ? 2 + (armed ? 1 : 0) : tint(q); b.globalAlpha = a0 * alpha; if (d > 3 * G) put(K.pulled(i, R(d / G / 6) * 6, G, z), M[0], M[1]); put(K.head(i, G, z), M[0] + dc * (d + 6 * G), M[1] + ds * (d + 6 * G)); b.globalAlpha = a0; };
    const fired = (q) => { const { A } = q, t = A.t; if (P.volley && t > T.out + T.hold && t < .27) shoot(q, 1, .38 * (1 - (t - T.out - T.hold) / (.27 - T.out - T.hold)) * (q.r ? P.show : 1), 1); if (A.e > .02) shoot(q, A.e, q.r ? P.show * .84 : 1); if (P.volley && A.hit && t > T.out * .7 && t < .13) { const d = q.l + 21 * G; star(b, q.M[0] + q.dc * d, q.M[1] + q.ds * d, (15 - 60 * (t - T.out)) * G, A.k || 0); } };
    if (layer === 'under') { for (const A of B4.legs(P.legs, side ? 'side' : 'front', G, LC, armed)) put(A, 0, Y0); if (o.tails) put(B4.tails(P.fire ? 5 : 0, up ? 'back' : 'front', G, LC), 0, Y0); for (const q of L6) if (up || (side && !q.nearer)) arm(q); if (up) for (const q of L6) fired(q); }
    else if (layer === 'over') { if (!up) for (const q of L6) if (!side || q.nearer) arm(q); }
    else for (const q of L6) fired(q);
    b.restore(); }

  // ================= gameplay (only for your own pirate) =================
  // rig: see = how far he looks for an enemy, size = a fist, last, lastStag, lastKnock = the volley of all six (times the damage of one shot)
  function tick(p, m, dt, g) {
    const R = m.rig, G = BOUND.gs(p.scale || 1), x = m.x = full(m.x) ? m.x : Array(15).fill(0), ph = x[0], q = p.t - x[1], next = (k) => { x[0] = k; x[1] = p.t; }, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), to = (t) => Math.atan2(t.y - p.y, t.x - p.x), locked = p.lock && p.lock.alive !== false ? p.lock : null; m.sn = m.sn || {}; const once = (k, f) => { if (!m.sn[k]) { m.sn[k] = 1; f(); } };
    const pick = () => { if (locked) return locked; let b = null, bd = 1e9; for (const t of g.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y) - t.r, a = Math.abs(turn(to(t) - p.face)); if (d < R.see && a < .9 && d * (1 + a) < bd) { bd = d * (1 + a); b = t; } } return b; }, aim = (rate) => { const st = g.stick ? g.stick() : null, v = locked ? to(locked) : ph === 0 && m.tg ? to(m.tg) : st; if (v != null) p.face += clamp(turn(v - p.face), -rate * dt, rate * dt); }; if (m.tg && m.tg.alive === false) m.tg = null;
    if (ph === 0) { if (!(p.t < m.eye)) { m.eye = p.t + .1; m.tg = pick(); } aim(7); m.ahead = 26; once('pull', () => { g.stretch(.12); g.cry('Gomu Gomu no…'); }); if (p.t > .13) once('a1', () => { g.breath(); g.gulp(0); }); if (p.t > .2) once('in', () => g.squeeze(.18)); if (p.t > .34) once('lock', () => { g.steel(); g.clack(); }); if (p.t < m.wu) return; next(1); m.k = 0; m.fly = []; g.fling(9); g.cry('Kong Organ!', 5); }
    aim(1.7); const c = Math.cos(p.face), s = Math.sin(p.face), rel = (t) => { const X = t.x - p.x, Y = t.y - p.y; return [X * c + Y * s, Y * c - X * s]; }, spot = (u, v) => [p.x + c * u - s * v, p.y + s * u + c * v], far = T.reach * G; m.ahead = 42;
    // where arm j sends its fist: at the enemy nearest to its lane, or straight on. Rocks stop it
    const send = (j, k, all) => { const Z = hand(j) * END[rank(j)] * G, lane = (u) => hand(j) * lerp(START[rank(j)], END[rank(j)], clamp(u / far, 0, 1)) * G; let b = null, bd = 20 * G; for (const t of g.targets()) { const [u, v] = rel(t); if (u < -4 || u > far + 10 * G + t.r) continue; const d = Math.max(0, Math.abs(v - lane(u)) - t.r * .5) + (t === m.was ? 10 : 0); if (d < bd) { bd = d; b = t; } } m.was = b; let [u, v] = b ? rel(b) : [far * (.92 + .1 * rnd(k, 1)), Z + (rnd(k, 2) - .5) * 12 * G]; if (b) { u = clamp(u, 44 * G, far); v += (rnd(k, 3) - .5) * 9; } if (all) v = lane(u); for (let w = 24; w < u; w += 8) { const [X, Y] = spot(w, v * w / u); if (g.solid(X, Y, 6)) { u = Math.max(40 * G, w); v = v * w / u; break; } } x[2 + j] = Math.round(u); x[8 + j] = Math.round(v) || 1; };
    if (x[0] === 1) { const q1 = p.t - x[1]; while (m.k < T.shots && q1 >= m.k * T.gap) { const j = ORDER[m.k % 6]; send(j, m.k); x[14] &= ~(1 << j); m.fly.push([j, x[1] + m.k * T.gap + T.out]); m.k++; }
      while (m.fly.length && p.t >= m.fly[0][1]) { const j = m.fly.shift()[0], U = x[2 + j], V = x[8 + j], u0 = 14 * G, v0 = hand(j) * START[rank(j)] * G, L2 = (U - u0) ** 2 + (V - v0) ** 2; let n = 0; for (const t of g.targets()) { const [u, v] = rel(t), k = clamp(((u - u0) * (U - u0) + (v - v0) * (V - v0)) / L2, 0, 1); if (Math.hypot(u - lerp(u0, U, k), v - lerp(v0, V, k)) >= R.size * G + t.r) continue; /* along the whole arm: who is very close is hit too */ g.hit(t, { ...m, breaks: 0 }, p.face); n++; } if (n) x[14] |= 1 << j; g.pipe(j, n); }
      if (q1 > T.shots * T.gap + .06) { next(2); g.squeeze(.14); } return; }
    if (ph === 2) { if (q < T.gather) return; for (let j = 0; j < 6; j++) send(j, 90 + j, 1); next(3); g.cannon(); return; }
    if (ph === 3) { if (q >= T.shot && !m.boom) { m.boom = 1; let n = 0; for (const t of g.targets()) { const [u, v] = rel(t); if (u > -t.r - 4 && u < far + 26 * G + t.r && Math.abs(v) < (30 * G + .44 * Math.max(0, u)) + t.r * .5) { g.hit(t, { ...m, m: R.last, stag: R.lastStag, knock: R.lastKnock }, p.face); n++; } } x[14] = n ? 63 : 0; g.organHit([0, 1, 2, 3, 4, 5].map((j) => spot(x[2 + j], x[8 + j])), n); } if (q > T.shot + T.stay) { next(4); g.stretch(.1); } return; }
    if (ph === 4) { m.ahead = 16; if (q > T.home * .42) once('home', () => { g.snap(); g.clack(); }); if (q > T.home) { next(5); m.ahead = 0; m.act = p.t - m.wu; g.bounce(p.x, p.y, 0); } } }

  return { frame, paint, tick, T, END };
})();
