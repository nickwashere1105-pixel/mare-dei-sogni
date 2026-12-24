// Mare dei Sogni — Bara Bara no Mi: how a pirate comes apart and back together.
// `frame` says where every body part is at a given moment (used by drawing AND by hitboxes, so they cannot disagree); `tick` is the gameplay.
// Positions are on the ground (x, y) plus a height z. Everything follows from the time of the move: no part can get lost.
'use strict';
window.BARA = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const inOut = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, out = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3, into = (k) => clamp(k, 0, 1) ** 2.2;
  const ALL = ['head', 'neck', 'torso', 'armR', 'armL', 'handR', 'handL', 'legR', 'legL', 'footR', 'footL'];
  const cutAll = Object.fromEntries(ALL.map((n) => [n, 1]));
  // rough place of every part, for hitboxes (drawing passes the exact ones)
  const HOME = { head: [0, 34], neck: [0, 28], torso: [0, 22], armR: [5, 23], armL: [-5, 23], handR: [6, 17], handL: [-6, 17], legR: [2, 8], legL: [-2, 8], footR: [3, 1], footL: [-3, 1] };
  const homes = (S) => Object.fromEntries(ALL.map((n) => [n, { x: HOME[n][0] * S, y: 0, z: HOME[n][1] * S }]));

  // ---------------- Escape: the whole body scatters ----------------
  // way = where each part goes [x, y on the ground, up, spin]; d = own delay leaving and coming back; lag = how much it trails behind the dash
  const WAY = {
    head: { way: [3, -2, 17, 0], d: 0, back: .13, lag: -4, hz: 9 }, neck: { way: [-5, 2, 9, 180], d: .02, back: .1, lag: 9, hz: 14 }, torso: { way: [0, 1, 4, 0], d: .015, back: .02, lag: 2, hz: 7 },
    armR: { way: [20, -4, 6, 75], d: 0, back: .07, lag: 6, hz: 11 }, handR: { way: [31, 3, 3, 0], d: .025, back: .1, lag: 11, hz: 13 }, armL: { way: [-21, 2, 9, -75], d: .01, back: .08, lag: 7, hz: 10 }, handL: { way: [-32, -3, 0, 0], d: .035, back: .12, lag: 13, hz: 12 },
    legR: { way: [11, 7, 3, -30], d: .02, back: .03, lag: 9, hz: 8 }, legL: { way: [-12, 3, 5, 30], d: .03, back: .05, lag: 10, hz: 9 }, footR: { way: [21, 12, 2, 0], d: .035, back: .06, lag: 15, hz: 12 }, footL: { way: [-23, 9, 1, 0], d: .045, back: .09, lag: 16, hz: 11 },
  };
  const APART = 0.12, CLOSE = 0.19;
  function scatter(H, A, t, S, ang, speed, i0 = 0) { // A(part) = 0 together, 1 fully apart
    const o = {}; let i = i0;
    for (const n of ALL) { const q = WAY[n], a = A(n, q), w = Math.sin(t * q.hz + i * 1.7) * 2.6 * a, l = speed * q.lag * a, tw = a * 0.5 * Math.sin(t * 5 + i); i++;
      const [vx, vy] = [q.way[0] * Math.cos(tw * .5) - q.way[1] * Math.sin(tw * .5), q.way[1] + q.way[0] * Math.sin(tw * .5) * .4];
      o[n] = { x: H[n].x + (vx * a - Math.cos(ang) * l) * S, y: H[n].y + (vy * a - Math.sin(ang) * l) * S, z: Math.max(1, H[n].z + (q.way[2] * a + w) * S), r: q.way[3] * a }; }
    return o;
  }
  function escape(st, H) {
    const { t, wu, act, S } = st, end = wu + act - 0.1, ang = (st.x && st.x[0]) || 0, sp = clamp(Math.sin(clamp((t - wu) / act, 0, 1) * PI) * 1.2, 0, 1);
    return scatter(H, (n, q) => { const back = clamp((t - end - q.back) / CLOSE, 0, 1), a = out((t - q.d) / APART) * (1 - inOut(back)); return a - (back > 0.7 && back < 1 ? Math.sin((back - 0.7) / 0.3 * PI) * 0.07 : 0); }, t, S, ang, sp);
  }

  // ---------------- Punch: one arm leaves from the shoulder ----------------
  function punch(st, H) {
    const { t, wu, act, S, a } = st, o = { ...H }, c = Math.cos(a), s = Math.sin(a), d = (st.x && st.x[0]) || 0, end = wu + act;
    if (t < wu) { const k = inOut((t / wu - 0.5) / 0.5); for (const n of ['armR', 'handR']) o[n] = { ...H[n], x: H[n].x - c * 6 * k * S + (Math.abs(c) < .5 ? 3 * k : 0), y: H[n].y - s * 5 * k * S, z: H[n].z + 3 * k * S }; return o; }
    if (t < end) { const k = clamp(d / 34, 0, 1), side = H.armR.x * (1 - k); o.handR = null; o.armR = { img: 'arm', x: side + c * (d + 13 * S), y: s * (d + 13 * S), z: lerp(H.armR.z, 22, k), r: a * 180 / PI, trail: 1, a }; return o; }
    const k = (t - end) / 0.16, b = k < 1 ? Math.cos(k * PI * 1.5) * (1 - k) * 5 : 0; for (const n of ['armR', 'handR']) o[n] = { ...H[n], x: H[n].x + c * b * S, y: H[n].y + s * b * S }; return o;
  }

  // ---------------- Festival: every part attacks by itself ----------------
  // seconds from the start. on/off = active frames; r = size of the hitbox
  const FEST = { pop: 0.12, gather: 1.36, slam: 1.6, hit: 1.7, stay: 1.84, home: 2.16,
    strikes: [{ parts: ['armR'], from: .58, on: .66, off: .8, m: .9, r: 11, stag: 24, knock: 24 }, { parts: ['armL'], from: .8, on: .88, off: 1.02, m: .9, r: 11, stag: 24, knock: 24 }, { parts: ['legR', 'legL'], from: 1.0, on: 1.06, off: 1.36, m: .8, r: 13, stag: 26, knock: 10, sweep: 1 }, { from: 1.6, on: 1.68, off: 1.78, m: 1.7, r: 40, stag: 110, knock: 95, last: 1 }] };
  const SLOT = { armR: 0.4, armL: 3.5, legR: 1.5, legL: 4.7, head: 2.5 };
  function fest(st, H) {
    const { t, S, x } = st, o = { ...H }, P = x && x.length >= 6 ? [[x[0], x[1]], [x[2], x[3]], [x[4], x[5]]] : null, F = FEST, R = [28 * S, 17 * S];
    const float = (n, i) => { const th = SLOT[n] + t * 1.5; return n === 'head' ? { x: Math.sin(t * 2.3) * 9 * S, y: 0, z: (45 + Math.sin(t * 6) * 3) * S, r: 0 } : { x: Math.cos(th) * R[0], y: Math.sin(th) * R[1], z: (n[0] === 'a' ? 27 : 13) * S + Math.sin(t * 6 + i * 2) * 3, r: n[0] === 'a' ? 90 + Math.sin(t * 4 + i) * 28 : 90 + Math.sin(t * 5 + i) * 22 }; };
    const angTo = (p, q) => Math.atan2(q[1] - p.y, q[0] - p.x) * 180 / PI;
    const near = (a, b) => a + ((((b - a) % 360) + 540) % 360) - 180, mix = (p, q, k) => ({ ...p, x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k), r: lerp(p.r || 0, near(p.r || 0, q.r || 0), k) });
    ['armR', 'armL', 'legR', 'legL', 'head'].forEach((n, i) => {
      const img = n[0] === 'a' ? 'arm' : n[0] === 'l' ? 'leg' : null, limb = !!img, gap = Math.round(3 * clamp((t - .2) * 6, 0, 1));
      const h = limb ? { ...H[n[0] === 'a' ? 'hand' + n[3] : 'foot' + n[3]], r: 90 } : { ...H[n], r: 0 };
      let q = mix(h, float(n, i), out((t - F.pop - i * .045) / .3)); if (P) {
        const C = P[2], K = F.strikes;
        for (const [j, who] of [[0, 'armR'], [1, 'armL']]) if (n === who && t >= K[j].from) { const T = P[j], fl = float(n, i), r = angTo(fl, T), back = K[j].on - .02, w = clamp((t - K[j].from) / (back - K[j].from), 0, 1), hitAt = { x: T[0], y: T[1], z: 22, r }, pull = { x: fl.x - Math.cos(r * PI / 180) * 9, y: fl.y - Math.sin(r * PI / 180) * 7, z: fl.z, r };
          q = t < back ? mix(fl, pull, inOut(w)) : mix(pull, hitAt, into((t - back) / .09)); q.trail = t > back && t < K[j].off ? 1 : 0; q.a = r * PI / 180; if (t > K[j].off + .02) q = mix(hitAt, fl, inOut((t - K[j].off) / .22)); }
        if (limb && img === 'leg' && t >= K[2].from) { const c2 = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2], g = n === 'legR' ? 0 : PI, k = (t - K[2].on) / (K[2].off - K[2].on), th = g + inOut(k) * PI * 2.2, rr = 25 + 6 * Math.sin(clamp(k, 0, 1) * PI), ring = { x: c2[0] + Math.cos(th) * rr, y: c2[1] + Math.sin(th) * rr * .8, z: 14, r: th * 180 / PI + 25 }; q = mix(float(n, i), ring, inOut((t - K[2].from) / .08)); if (k > 0 && k < 1) { q.trail = 1; q.near = 1; q.a = th + PI / 2; } }
        if (t >= F.gather) { const th = i * 1.257 + .5, up = { x: C[0] + Math.cos(th) * 34, y: C[1] + Math.sin(th) * 24, z: 44 + (n === 'head' ? 12 : 0), r: limb ? angTo({ x: C[0] + Math.cos(th) * 34, y: C[1] + Math.sin(th) * 24 }, C) + 20 : 0 }, down = { x: C[0] + Math.cos(th) * 5, y: C[1] + Math.sin(th) * 4, z: n === 'head' ? 30 : 16 + i * 2, r: up.r };
          q = t < F.slam ? { ...mix(q, up, inOut((t - F.gather) / .18)), trail: 0 } : t < F.hit ? { ...mix(up, down, into((t - F.slam) / .08)), trail: 1, up: 1, a: PI / 2 } : { ...down, x: down.x + Math.cos(th) * 7 * out((t - F.hit) / .12), y: down.y + Math.sin(th) * 5 * out((t - F.hit) / .12) }; }
      }
      if (t > F.stay) { const k = inOut((t - F.stay - i * .022) / (F.home - F.stay - .1)); q = mix({ ...q, trail: 0 }, h, k); }
      if (limb && t < F.home && t > F.pop) { o[n] = { ...q, img, gap: t > F.stay ? Math.round(gap * (1 - (t - F.stay) / .3)) : gap }; o[(n[0] === 'a' ? 'hand' : 'foot') + n[3]] = null; } else if (!limb) o[n] = q;
    });
    const k = inOut((t - .1) / .2) * (1 - inOut((t - F.stay - .1) / .2)); o.torso = { ...H.torso, z: H.torso.z + (3 + Math.sin(t * 7) * 1.5) * k * S }; o.neck = { ...H.neck, z: H.neck.z + (6 + Math.sin(t * 9) * 2) * k * S, r: 0 };
    return o;
  }

  // ---------------- small moments: idle, run, pain, death ----------------
  function idle(t, S) { // every few seconds a part gets bored and leaves for a moment
    const T = 5.6, k = (t % T) / 1.9, n = Math.floor(t / T) % 3; if (k > 1) return null; const u = Math.sin(k * PI) ** .6;
    if (n === 0) return { cut: { head: 1, neck: 1 }, items: (H) => ({ ...H, neck: { ...H.neck, z: H.neck.z + 3 * u * S }, head: { ...H.head, x: H.head.x + Math.sin(k * PI * 2) * 5 * S, z: H.head.z + (11 + Math.sin(k * 14)) * u * S } }) };
    if (n === 1) return { cut: { handR: 1, handL: 1 }, items: (H) => ({ ...H, handR: { ...H.handR, x: H.handR.x + (6 * u + Math.sin(k * 12) * 3 * u) * S, z: H.handR.z + (9 + Math.cos(k * 12) * 4) * u * S }, handL: { ...H.handL, x: H.handL.x - (6 * u + Math.sin(k * 12) * 3 * u) * S, z: H.handL.z + (9 - Math.cos(k * 12) * 4) * u * S } }) };
    return { cut: { legR: 1, legL: 1 }, items: (H) => { const o = { ...H }; for (const p of ['torso', 'neck', 'head', 'armR', 'armL', 'handR', 'handL']) o[p] = { ...H[p], z: H[p].z + (6 + Math.sin(k * 16)) * u * S }; return o; } };
  }
  const run = (t, S) => ({ cut: { head: 1, neck: 1 }, items: (H) => ({ ...H, head: { ...H.head, z: H.head.z + (3.4 + Math.sin(t * 13) * 1.4) * S }, neck: { ...H.neck, z: H.neck.z + 1 } }) }); // the head bounces a little above the neck
  const hurt = (t, S, a) => (t > .3 ? null : { cut: cutAll, items: (H) => scatter(H, () => Math.sin(clamp(t / .3, 0, 1) * PI) * .34, t, S, a + PI, 0) });
  const FALL = { head: [15, 3], neck: [6, 5], torso: [0, 0], armR: [13, -5], armL: [-14, 4], handR: [23, 2], handL: [-23, -2], legR: [8, 7], legL: [-8, 6], footR: [16, 9], footL: [-16, 10] };
  const dead = (t, S) => ({ cut: cutAll, items: (H) => { const o = {}; ALL.forEach((n, i) => { const k = clamp((t - i * .025) / .42, 0, 1), b = k >= 1 ? Math.abs(Math.sin((t - .42) * 9)) * Math.max(0, 5 - (t - .42) * 9) : 0; o[n] = { x: lerp(H[n].x, FALL[n][0] * S, out(k)), y: FALL[n][1] * S * out(k), z: lerp(H[n].z, n === 'head' ? 5 : n === 'torso' ? 6 : 3, k * k) + b, r: (n === 'torso' ? 0 : n === 'head' ? 75 : (i % 2 ? 90 : -90)) * out(k) }; }); return o; } });

  const MOVES = { 'cast:barapunch': [punch, { armR: 1 }], 'cast:baraescape': [escape, cutAll], 'cast:barafest': [fest, cutAll] };
  // what is detached right now for this pirate (null = one whole body)
  function view(p, clip, S) {
    if (p.state === 'attack' && MOVES[clip]) { const [f, cut] = MOVES[clip], m = p.move, st = { t: p.t, wu: m.wu, act: m.act, rec: m.rec, a: p.face, x: m.x, S }; const whole = (clip === 'cast:barapunch' && (p.t < m.wu * .5 || p.t > m.wu + m.act + .16)) || (clip === 'cast:baraescape' && p.t > m.wu + m.act + .24) || (clip === 'cast:barafest' && (p.t < FEST.pop || p.t > FEST.home + .05)); return whole ? null : { cut: clip === 'cast:barapunch' && p.t < m.wu + m.act ? cut : cut, items: (H) => f(st, H) }; }
    if (p.fruit !== 'bara') return null;
    if (p.state === 'dead') return dead(p.t, S); if (p.state === 'hurt' || p.state === 'stagger') return hurt(p.t, S, p.face);
    return null;
  }
  const at = (p, m, S) => MOVES[m.clip][0]({ t: p.t, wu: m.wu, act: m.act, rec: m.rec, a: p.face, x: m.x, S }, homes(S));

  // ---------------- gameplay (only for your own pirate) ----------------
  // a limb that goes out, meets the first enemy or a wall, and comes back (also the Gomu Gomu no Pistol)
  function reach(p, m, dt, g) {
    const S = p.scale || 1, B = m.rig;
      if (p.t < m.wu) { if (!m.p1 && p.t > m.wu * .5) { m.p1 = 1; g.pop(p.x, p.y, 24 * S); } return; }
      if (m.ph === 'done') return; if (!m.ph) { m.ph = 'out'; m.x = [0]; g.swish(); }
      const c = Math.cos(p.face), s = Math.sin(p.face);
      if (m.ph === 'out') {
        // a fast fist makes forty pixels between two pictures: what counts is the whole way it has made, not only the point where it is now. The first time that way begins at the body: nobody is too close to be hit
        const lead = B.lead ? B.lead * (1 + (S - 1) * .45) : 13 * S, start = m.x[0] + lead, from = m.gone ? start : 0; m.gone = 1; m.x[0] += B.speed * dt * (1 - 0.55 * m.x[0] / B.dist); let r = m.x[0] + lead, who = null, bd = 1e9, wall = false;
        for (const t of g.targets()) { const X = t.x - p.x, Y = t.y - p.y, u = clamp(X * c + Y * s, from, r), d = Math.hypot(X, Y); if (Math.hypot(X - c * u, Y - s * u) < t.r + B.size && d < bd) { bd = d; who = t; } }
        const near = who ? (who.x - p.x) * c + (who.y - p.y) * s : 1e9, free = Math.min(r - 6, near - (who ? who.r : 0)); for (let u = start + 12; u < free; u += 12) if (g.solid(p.x + c * u, p.y + s * u)) { wall = true; who = null; r = u; break; }
        if (who && Math.hypot(who.x - p.x - c * r, who.y - p.y - s * r) >= who.r + B.size) r = clamp(near, from, r); // it would have gone past: it stops on them
        m.x[0] = Math.min(m.x[0], Math.max(0, r - lead)); const hx = p.x + c * r, hy = p.y + s * r;
        if (who) { if (B.wide) for (const t of g.targets()) if (t !== who && Math.hypot(t.x - hx, t.y - hy) < t.r + B.wide) g.hit(t, m, p.face); g.hit(who, m, p.face); g.impact(hx, hy - 22, 1); m.ph = 'hit'; m.h = B.stop; } else if (wall || g.solid(hx, hy)) { g.impact(hx, hy - 18, 0); m.ph = 'hit'; m.h = B.stop; } else if (m.x[0] >= B.dist) m.ph = 'back';
      } else if (m.ph === 'hit') { m.h -= dt; if (m.h <= 0) m.ph = 'back'; }
      else { m.x[0] -= B.back * dt; if (m.x[0] <= 0) { m.x[0] = 0; m.ph = 'done'; p.t = m.wu + m.act; g.clack(); } }
      if (m.ph !== 'done') p.t = Math.min(p.t, m.wu + m.act - 0.02); return; // the move ends when the arm is home
  }
  // g = { targets, hit(t, m, ang), solid(x, y), walk(p, dx, dy), dir(), pop(x, y, z), clack(), impact(x, y, big), swish() }
  function tick(p, m, dt, g) {
    const S = p.scale || 1, B = m.rig;
    if (m.parts === 'punch') return reach(p, m, dt, g);
    if (m.parts === 'escape') {
      if (!m.p1) { m.p1 = 1; m.x = [g.dir()]; g.pop(p.x, p.y, 24 * S); g.pop(p.x, p.y, 10 * S); }
      p.ghost = p.t < m.wu + m.act; const k = (p.t - m.wu) / m.act; if (k > 0 && k < 1) { const v = (B.dist / m.act) * 1.571 * Math.sin(k * PI) * dt; g.walk(p, Math.cos(m.x[0]) * v, Math.sin(m.x[0]) * v); }
      if (!m.p2 && p.t > m.wu + m.act + .12) { m.p2 = 1; g.clack(); } return;
    }
    if (m.parts === 'festival') {
      const K = FEST.strikes; if (!m.p1 && p.t > FEST.pop) { m.p1 = 1; for (const z of [8, 20, 34]) g.pop(p.x, p.y, z * S); }
      const choose = (list) => { const q = list[0], w = list[1] || q, ahead = [p.x + Math.cos(p.face) * 55, p.y + Math.sin(p.face) * 55], a = q ? [q.x, q.y] : ahead, b = w ? [w.x, w.y] : ahead; m.w = [...a, ...b, ...a]; };
      if (!m.w && p.t >= m.wu - .02) { const c = g.targets().map((t) => ({ t, d: Math.hypot(t.x - p.x, t.y - p.y), a: Math.abs(Math.atan2(Math.sin(Math.atan2(t.y - p.y, t.x - p.x) - p.face), Math.cos(Math.atan2(t.y - p.y, t.x - p.x) - p.face))) })).filter((q) => q.d < B.range && (q.a < B.cone || q.d < 30)).sort((q, w) => (q.t === p.lock ? -999 : q.d) - (w.t === p.lock ? -999 : w.d)); choose(c.map((q) => q.t)); }
      if (m.w && !m.g && p.t >= FEST.gather) { m.g = 1; let b = null, bd = 42; for (const t of g.targets()) { const d = Math.hypot(t.x - m.w[0], t.y - m.w[1]); if (d < bd) { bd = d; b = t; } } if (b) { m.w[4] = b.x; m.w[5] = b.y; } } // the last blow follows a small step, not a roll
      if (m.w) m.x = m.w.map((v, i) => Math.round(v - (i % 2 ? p.y : p.x)));
      m.armor = p.t < FEST.hit + .05; m.hs = m.hs || K.map(() => new Set()); m.sn = m.sn || {}; if (!m.x) return;
      const pos = at(p, m, S);
      K.forEach((q, i) => {
        if (p.t < q.from) return; if (!m.sn[i]) { m.sn[i] = 1; g.swish(); } if (p.t < q.on || p.t > q.off) return;
        const spots = q.last ? [{ x: m.x[4], y: m.x[5] }] : q.parts.map((n) => pos[n]).filter(Boolean); if (q.last && !m.boom) { m.boom = 1; g.impact(p.x + m.x[4], p.y + m.x[5] - 16, 2); }
        for (const h of spots) for (const t of g.targets()) { if (m.hs[i].has(t) || Math.hypot(t.x - p.x - h.x, t.y - p.y - h.y) > t.r + q.r) continue; m.hs[i].add(t); g.hit(t, { ...m, m: q.m, stag: q.stag, knock: q.knock }, q.last || q.sweep ? Math.atan2(t.y - p.y - m.x[5], t.x - p.x - m.x[4]) || p.face : Math.atan2(t.y - p.y, t.x - p.x)); if (!q.last) g.impact(t.x, t.y - 22, 1); }
      });
      if (!m.p2 && p.t > FEST.home - .1) { m.p2 = 1; g.clack(); }
    }
  }
  return { ALL, FEST, reach, view, idle, run, tick, at, scatter, cutAll, lerp, inOut };
})();
