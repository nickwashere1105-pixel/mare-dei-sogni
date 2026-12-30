// Mare dei Sogni — the moves a weapon family earns by mastery (families.js). They are sword moves like the named ones (SWORDS.add), so every screen sees them.
// katfin, katana mastery rank 3: finish the combo and press heavy. A dash straight through along one long thin cut (Nick's pick, "Straight dash line").
// It deals what the katana's heavy blow deals: mastery adds no damage.
'use strict';
(() => {
  const { min, max, cos, sin, hypot } = Math;
  // dash = px the pirate goes · from / to = where the line starts and ends, from where the dash began · half = how wide it cuts
  const M = { name: 'Line Cut', m: 2.1, wu: 0.26, act: 0.12, rec: 0.42, stam: 28, stag: 38, knock: 26, cd: 0, dash: 44, from: -14, to: 84, half: 11, tone: [420, 700] };
  const P = window.SWORDS.pix;
  const bez = (p0, p1, p2, p3) => (t) => [0, 1].map((j) => (1 - t) ** 3 * p0[j] + 3 * (1 - t) ** 2 * t * p1[j] + 3 * (1 - t) * t * t * p2[j] + t ** 3 * p3[j]);
  // how far one can go before a wall or a thing that stands
  function room(W, x, y, a, far) {
    let d = 0;
    while (d < far) { const n = min(far, d + 4), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < (o.r || 6) + 5)) break; d = n; }
    return d;
  }
  M.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, M.dash), t: 0 };
      const end = max(G.d, 0) + (M.to - M.dash), c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < M.from || along > end + (e.r || 8) || off > M.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.08); W.shake(6); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, 0.1);
  };
  // once, on every screen, as the blade goes: the line stays where the dash began
  M.see = (W, q, at) => {
    // whoever is already some way along is taken back to where it began
    const gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(at.a) * M.dash * gone, y = q.y - sin(at.a) * M.dash * gone;
    W.noise(0.16, at.near ? 0.2 : 0.06, 6000); W.tone(1900, 0.18, 'sawtooth', at.near ? 0.07 : 0.02, -1300);
    return { k: 'katfin', x, y, a: at.a, dur: 0.34 };
  };
  const draw = {
    over(g, e) {
      // it shoots out, holds, and thins away: one blade-shaped line, dark edge, red body, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.07), w = k < 0.45 ? 1 : max(0, 1 - (k - 0.45) / 0.55), c = cos(e.a), s = sin(e.a), y = e.y - 14;
      const x0 = e.x + c * M.from, y0 = y + s * M.from, L = (M.to - M.from) * out, x1 = x0 + c * L, y1 = y0 + s * L;
      P.blade(g, x0, y0, x1, y1, 11 * w, '#e83a4a', '#7a1628', '#ffffff');
    },
  };

  // two swords mastery rank 3: the Cross Cut (Nick's pick, "Big cross cut"). A step in, and both blades cross in one large X just ahead.
  // reach = how far ahead its middle is · size = half the width of the X · radius = what it catches round the middle
  const X = { name: 'Cross Cut', m: 2.1, wu: 0.24, act: 0.1, rec: 0.44, stam: 30, stag: 38, knock: 30, cd: 0, dash: 18, reach: 26, size: 31, radius: 30, tone: [380, 760] };
  X.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, X.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a), mx = G.x + c * (G.d + X.reach), my = G.y + s * (G.d + X.reach);
      let n = 0;
      for (const e of W.targets()) {
        // inside the X, or standing between the pirate and it
        const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along);
        if (!(hypot(e.x - mx, e.y - my) < X.radius + (e.r || 8) || (along >= 0 && along <= G.d + X.reach && off <= 14 + (e.r || 8))) || !W.clear(G.x, G.y, e.x, e.y)) continue;
        W.damage(e, { ...mv }, G.a); n++;
      }
      if (n) { W.freeze(0.08); W.shake(7); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  X.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - X.wu) / X.act)), d = room(W, q.x - cos(at.a) * X.dash * gone, q.y - sin(at.a) * X.dash * gone, at.a, X.dash);
    const x = q.x + cos(at.a) * (d * (1 - gone) + X.reach), y = q.y + sin(at.a) * (d * (1 - gone) + X.reach);
    W.noise(0.12, at.near ? 0.2 : 0.06, 6500); W.later(0.04, () => W.noise(0.14, at.near ? 0.18 : 0.05, 5200)); W.tone(1600, 0.2, 'sawtooth', at.near ? 0.07 : 0.02, -1100);
    return { k: 'kat2fin', x, y, dur: 0.36 };
  };
  const cross = {
    over(g, e) {
      // both strokes shoot from the top to the bottom, hold, and thin away: dark edge, blue body, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.07), w = k < 0.45 ? 1 : max(0, 1 - (k - 0.45) / 0.55), x = e.x, y = e.y - 14, r = X.size;
      const ends = [-1, 1].map((s) => [x + s * r, y - r, x + s * r - 2 * s * r * out, y - r + 2 * r * out]);
      // each layer of both strokes before the next, so the two read as one shape
      for (const [th, col, cut] of [[14, '#1c346e', 0], [9, '#4e96e8', 0.05], [3, '#ffffff', 0.16]]) for (const [x0, y0, x1, y1] of ends) P.blade(g, x0 + (x1 - x0) * cut, y0 + (y1 - y0) * cut, x1 - (x1 - x0) * cut, y1 - (y1 - y0) * cut, th * w, col, col, null);
    },
  };
  // three swords mastery rank 3: the Triple Wheel (Nick's pick, "Three-blade wheel"). A short step and a wheel of three blades turns on the spot just ahead.
  // reach = how far ahead its middle is · radius = how far the blades go round it
  const T = { name: 'Triple Wheel', m: 2.1, wu: 0.3, act: 0.14, rec: 0.48, stam: 32, stag: 44, knock: 34, cd: 0, dash: 10, reach: 28, radius: 44, tone: [300, 620] };
  T.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, T.dash), t: 0 };
      const mx = G.x + cos(G.a) * (G.d + T.reach), my = G.y + sin(G.a) * (G.d + T.reach);
      let n = 0;
      for (const e of W.targets()) { if (hypot(e.x - mx, e.y - my) >= T.radius + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, hypot(e.x - G.x, e.y - G.y) > 4 ? Math.atan2(e.y - G.y, e.x - G.x) : G.a); n++; }
      if (n) { W.freeze(0.09); W.shake(8); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  T.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - T.wu) / T.act)), d = room(W, q.x - cos(at.a) * T.dash * gone, q.y - sin(at.a) * T.dash * gone, at.a, T.dash);
    const x = q.x + cos(at.a) * (d * (1 - gone) + T.reach), y = q.y + sin(at.a) * (d * (1 - gone) + T.reach);
    for (let i = 0; i < 3; i++) W.later(i * 0.05, () => W.noise(0.12, at.near ? 0.18 : 0.05, 6200 - i * 700));
    W.tone(900, 0.3, 'sawtooth', at.near ? 0.07 : 0.02, -600);
    return { k: 'kat3fin', x, y, turn: cos(at.a) < 0 ? -1 : 1, dur: 0.46 };
  };
  const wheel = {
    over(g, e) {
      // three curved blades grow from one middle, turning, then thin away: dark edge, green body, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.09), w = k < 0.5 ? 1 : max(0, 1 - (k - 0.5) / 0.5), x = e.x, y = e.y - 14, spin = e.t * 7;
      for (const [th, col, cut] of [[17, '#104a34', 0], [11, '#2eba70', 0.03], [4, '#ffffff', 0.08]]) for (let b = 0; b < 3; b++) {
        const L = [], R = [], n = 14;
        const at = (t) => { const a = -Math.PI / 2 + b * Math.PI * 2 / 3 + (spin + t * 2.62) * e.turn, r = (T.radius + 2) * out * t; return [x + cos(a) * r, y + sin(a) * r * 0.85]; };
        for (let i = 0; i <= n; i++) {
          const u = i / n, t = cut + (1 - 2 * cut) * u, [px, py] = at(t), [ax, ay] = at(max(0, t - 0.02)), [bx, by] = at(min(1, t + 0.02)), tl = hypot(bx - ax, by - ay) || 1;
          const h = th * w * (1 - u) ** 0.55 * min(1, 0.35 + u * 3) / 2;
          L.push([px - (by - ay) / tl * h, py + (bx - ax) / tl * h]); R.push([px + (by - ay) / tl * h, py - (bx - ax) / tl * h]);
        }
        if (w > 0.1) P.poly(g, [...L, ...R.reverse()], col, col);
      }
    },
  };
  // great swords mastery rank 3: the Half Moon (Nick's pick, "Falling half moon"). One huge cut from overhead down to the ground just ahead.
  // reach = how far ahead its middle is · size = how big the arc is · radius = what it catches round the middle
  const H = { name: 'Half Moon', m: 2.1, wu: 0.55, act: 0.16, rec: 0.6, stam: 36, stag: 70, knock: 46, cd: 0, dash: 8, reach: 24, size: 46, radius: 42, armor: true, tone: [200, 420] };
  H.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, H.dash), t: 0 };
      const mx = G.x + cos(G.a) * (G.d + H.reach), my = G.y + sin(G.a) * (G.d + H.reach);
      let n = 0;
      for (const e of W.targets()) { if (hypot(e.x - mx, e.y - my) >= H.radius + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      W.shake(n ? 10 : 5); if (n) W.freeze(0.1);
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  H.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - H.wu) / H.act)), d = room(W, q.x - cos(at.a) * H.dash * gone, q.y - sin(at.a) * H.dash * gone, at.a, H.dash);
    const x = q.x + cos(at.a) * (d * (1 - gone) + H.reach), y = q.y + sin(at.a) * (d * (1 - gone) + H.reach);
    W.noise(0.25, at.near ? 0.24 : 0.07, 2400); W.tone(90, 0.45, 'sawtooth', at.near ? 0.12 : 0.03, -50); W.later(0.07, () => W.noise(0.3, at.near ? 0.2 : 0.06, 500));
    return { k: 'gbfin', x, y, side: cos(at.a) < 0 ? -1 : 1, dur: 0.5 };
  };
  const moon = {
    over(g, e) {
      // it falls from overhead to the ground, holds, then thins away from its tail: dark edge, orange body, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.11), w = k < 0.48 ? 1 : max(0, 1 - (k - 0.48) / 0.52), x = e.x, y = e.y - 18;
      if (w <= 0.1) return;
      for (const [th, col, cut] of [[21, '#7a3a0c', 0], [14, '#f09624', 0.04], [5, '#fff8dc', 0.14]]) {
        const L = [], R = [], n = 24;
        const at = (t) => { const a = (-140 + 185 * out * t) * Math.PI / 180; return [x + cos(a) * H.size * e.side, y + sin(a) * H.size * 0.9]; };
        for (let i = 0; i <= n; i++) {
          const u = i / n, t = cut + (1 - 2 * cut) * u, [px, py] = at(t), [ax, ay] = at(max(0, t - 0.02)), [bx, by] = at(min(1, t + 0.02)), tl = hypot(bx - ax, by - ay) || 1;
          const h = th * w * Math.sin(Math.PI * min(0.93, u * 0.93 + 0.02)) ** 0.8 / 2;
          L.push([px - (by - ay) / tl * h, py + (bx - ax) / tl * h]); R.push([px + (by - ay) / tl * h, py - (bx - ax) / tl * h]);
        }
        P.poly(g, [...L, ...R.reverse()], col, col);
      }
    },
  };
  // clubs and hammers mastery rank 3: the Ground Crack (Nick's pick, "Cracked ground"). The weapon comes down and the ground splits in a star under whoever is ahead.
  // reach = how far ahead the middle of the star is · radius = how far the cracks run
  const C = { name: 'Ground Crack', m: 2.1, wu: 0.55, act: 0.14, rec: 0.6, stam: 36, stag: 70, knock: 40, cd: 0, dash: 6, reach: 30, radius: 48, armor: true, tone: [150, 300] };
  C.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, C.dash), t: 0 };
      const mx = G.x + cos(G.a) * (G.d + C.reach), my = G.y + sin(G.a) * (G.d + C.reach);
      let n = 0;
      // the crack lies on the ground: wider than it is deep
      for (const e of W.targets()) { if (hypot(e.x - mx, (e.y - my) / 0.7) >= C.radius + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, hypot(e.x - mx, e.y - my) > 4 ? Math.atan2(e.y - my, e.x - mx) : G.a); n++; }
      W.shake(n ? 11 : 7); if (n) W.freeze(0.1);
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  C.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - C.wu) / C.act)), d = room(W, q.x - cos(at.a) * C.dash * gone, q.y - sin(at.a) * C.dash * gone, at.a, C.dash);
    const x = q.x + cos(at.a) * (d * (1 - gone) + C.reach), y = q.y + sin(at.a) * (d * (1 - gone) + C.reach);
    W.noise(0.3, at.near ? 0.26 : 0.08, 900); W.tone(62, 0.6, 'sine', at.near ? 0.24 : 0.06, -30); W.later(0.08, () => W.noise(0.35, at.near ? 0.18 : 0.05, 2600));
    return { k: 'clubfin', x, y, dur: 0.9 };
  };
  const crack = {
    over() {},
    ground(g, e) {
      // one seven-pointed star of cracks, running out from the middle, holding, then closing up: dark edge, violet, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.1), w = k < 0.55 ? 1 : max(0, 1 - (k - 0.55) / 0.45);
      if (w <= 0.1) return;
      for (const [R, r, col] of [[52, 13, '#341e6e'], [44, 9, '#8c64e8'], [34, 4, '#f5eeff']]) {
        const pts = [];
        for (let i = 0; i < 14; i++) { const a = -Math.PI / 2 + Math.PI * i / 7, d = i % 2 ? r * w : R * out * (0.5 + 0.5 * w); pts.push([e.x + cos(a) * d, e.y + sin(a) * d * 0.55]); }
        P.poly(g, pts, col, col);
      }
    },
  };
  // spears mastery rank 3: the Great Point (Nick's pick, "Giant spearhead"). A lunge that drives one huge spearhead of light forward.
  // from / to = where the spearhead starts and ends ahead of the pirate after the lunge · half = how wide it cuts
  const S = { name: 'Great Point', m: 2.1, wu: 0.4, act: 0.12, rec: 0.5, stam: 30, stag: 48, knock: 40, cd: 0, dash: 16, from: 4, to: 96, half: 16, tone: [340, 700] };
  S.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, S.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < -4 || along > G.d + S.to + (e.r || 8) || off > S.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.08); W.shake(7); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  S.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - S.wu) / S.act)), d = room(W, q.x - cos(at.a) * S.dash * gone, q.y - sin(at.a) * S.dash * gone, at.a, S.dash);
    const x = q.x + cos(at.a) * d * (1 - gone), y = q.y + sin(at.a) * d * (1 - gone);
    W.noise(0.18, at.near ? 0.22 : 0.06, 4200); W.tone(1200, 0.25, 'sawtooth', at.near ? 0.08 : 0.02, -900);
    return { k: 'spearfin', x, y, a: at.a, dur: 0.42 };
  };
  const spearhead = {
    over(g, e) {
      // one spearhead with its shaft of light: it drives out, holds, and narrows away
      const k = e.t / e.dur, out = min(1, e.t / 0.08), w = k < 0.5 ? 1 : max(0, 1 - (k - 0.5) / 0.5), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      const tail = S.from, span = (S.to - S.from) * out;
      P.blade(g, ...pt(-18, 0), ...pt(tail + span * 0.3, 0), 6 * w, '#34b2d2', '#0c4a60', null);
      for (const [a0, a1, th, col] of [[0, 1, 38, '#0c4a60'], [0.04, 0.93, 28, '#34b2d2'], [0.18, 0.8, 9, '#ecfdff']]) {
        const top = [], bot = [], n = 24;
        for (let i = 0; i <= n; i++) {
          const t = i / n, along = tail + span * (a0 + (a1 - a0) * t), h = th * w / 2 * (t < 0.35 ? (t / 0.35) ** 1.6 : (1 - (t - 0.35) / 0.65) ** 1.35);
          top.push(pt(along, -h)); bot.push(pt(along, h));
        }
        P.poly(g, [...top, ...bot.reverse()], col, col);
      }
    },
  };
  // staffs mastery rank 3: the Long Reach (Nick's pick, "Stretching rod"). The staff stretches far ahead in a ridged rod of light with a splintered head.
  // to = how far ahead it reaches · half = how wide it hits
  const R = { name: 'Long Reach', m: 2.1, wu: 0.34, act: 0.12, rec: 0.46, stam: 28, stag: 50, knock: 56, cd: 0, dash: 8, to: 112, half: 12, tone: [260, 560] };
  R.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, R.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < -4 || along > G.d + R.to + (e.r || 8) || off > R.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.08); W.shake(7); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  R.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - R.wu) / R.act)), d = room(W, q.x - cos(at.a) * R.dash * gone, q.y - sin(at.a) * R.dash * gone, at.a, R.dash);
    const x = q.x + cos(at.a) * d * (1 - gone), y = q.y + sin(at.a) * d * (1 - gone);
    W.noise(0.14, at.near ? 0.2 : 0.06, 3000); W.tone(500, 0.22, 'square', at.near ? 0.07 : 0.02, 700); W.later(0.06, () => W.noise(0.2, at.near ? 0.16 : 0.05, 900));
    return { k: 'stafffin', x, y, a: at.a, dur: 0.46 };
  };
  const rod = {
    over(g, e) {
      // one ridged rod shoots out, its head bursting into splinters, holds, and thins away: dark edge, gold, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.09), w = k < 0.5 ? 1 : max(0, 1 - (k - 0.5) / 0.5), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const L = 8 + (R.to - 8) * out, pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      for (const [K, col] of [[1, '#5c3a0a'], [0.68, '#d6a024'], [0.28, '#fff4c4']]) {
        const top = [[8, -5]], bot = [[8, 5]];
        for (let x = 18; x < L - 22; x += 10) { const h = (5 + (x - 8) / 20) ; top.push([x, -h], [x + 2, -h - 3]); bot.push([x, h], [x + 2, h + 3]); }
        for (const [dx, h] of [[-22, 18], [-18, 8], [-2, 12], [-10, 2]]) { top.push([L + dx, -h]); bot.push([L + dx, h]); }
        top.push([L + 4, 0]);
        P.poly(g, [...top, ...bot.reverse()].map(([x, h]) => pt(x, h * K * w)), col, col);
      }
    },
  };
  // cutlasses mastery rank 3: the Rising Hook (Nick's pick, "Rising hook"). A sweep from the ground up past the head that ends in a curled, barbed hook.
  // reach = how far ahead its middle is · radius = what it catches round the middle
  const U = { name: 'Rising Hook', m: 2.1, wu: 0.34, act: 0.14, rec: 0.46, stam: 28, stag: 42, knock: 44, cd: 0, dash: 14, reach: 34, radius: 40, tone: [420, 780] };
  U.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, U.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a), mx = G.x + c * (G.d + U.reach), my = G.y + s * (G.d + U.reach);
      let n = 0;
      for (const e of W.targets()) {
        const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along);
        if (!(hypot(e.x - mx, e.y - my) < U.radius + (e.r || 8) || (along >= 0 && along <= G.d + U.reach && off <= 14 + (e.r || 8))) || !W.clear(G.x, G.y, e.x, e.y)) continue;
        W.damage(e, { ...mv }, G.a); n++;
      }
      if (n) { W.freeze(0.08); W.shake(7); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  U.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - U.wu) / U.act)), d = room(W, q.x - cos(at.a) * U.dash * gone, q.y - sin(at.a) * U.dash * gone, at.a, U.dash);
    // the sketch was drawn from the pirate's side: the curve keeps upright and turns with left and right, and leans along the aim
    const x = q.x + cos(at.a) * d * (1 - gone), y = q.y + sin(at.a) * d * (1 - gone);
    W.noise(0.16, at.near ? 0.22 : 0.06, 5200); W.tone(700, 0.26, 'sawtooth', at.near ? 0.07 : 0.02, 900); W.later(0.09, () => W.tone(1900, 0.1, 'square', at.near ? 0.05 : 0.015, -600));
    return { k: 'cutfin', x, y, side: cos(at.a) < 0 ? -1 : 1, lean: sin(at.a) * U.reach, dur: 0.5 };
  };
  // from where the pirate stands (x ahead, y from the chest): the sweep, the curl at its end, and the barb on its back
  const HOOK = [
    [bez([-4, 26], [70, 30], [100, -16], [64, -38]), 18, (t) => min(1, 0.08 + t * 1.5) * (1 - 0.35 * t), 0, 0.7],
    [bez([64, -38], [50, -44], [40, -34], [44, -20]), 12, (t) => 1 - t * 0.92, 0.7, 1],
    [bez([83, -12], [74, -8], [68, 0], [67, 10]), 9, (t) => 1 - t, 0.5, 0.75],
  ];
  const hook = {
    over(g, e) {
      // it runs up from the ground, curls over, holds, and thins away: dark edge, sea green, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.13), w = k < 0.52 ? 1 : max(0, 1 - (k - 0.52) / 0.48);
      if (w <= 0.1) return;
      for (const [K, col] of [[1.15, '#0e3446'], [0.82, '#228c92'], [0.12, '#e2fff6']]) for (const [f, th, wf, a, b] of HOOK) {
        const far = min(1, (out - a) / (b - a)); if (far <= 0) continue;
        const L = [], R = [], n = 22;
        const at = (t) => { const [px, py] = f(t); return [e.x + px * e.side, e.y - 14 + py + e.lean * min(1, max(0, px) / 64)]; };
        for (let i = 0; i <= n; i++) {
          const t = i / n * far, [px, py] = at(t), [ax, ay] = at(max(0, t - 0.02)), [bx, by] = at(min(1, t + 0.02)), tl = hypot(bx - ax, by - ay) || 1;
          const h = K * th * w * wf(t) / 2;
          L.push([px - (by - ay) / tl * h, py + (bx - ax) / tl * h]); R.push([px + (by - ay) / tl * h, py - (bx - ax) / tl * h]);
        }
        // piece by piece: a curl drawn as one outline would fill itself in
        for (let i = 0; i < n; i++) P.poly(g, [L[i], L[i + 1], R[i + 1], R[i]], col, col);
      }
    },
  };
  // twin weapons mastery rank 3: the Darting Cut (Nick's pick, "Darting slashes"). One unbroken stroke: in, back and in again through whoever is ahead.
  // to = how far ahead it reaches · half = how wide it cuts
  const D = { name: 'Darting Cut', m: 2.1, wu: 0.2, act: 0.14, rec: 0.34, stam: 22, stag: 28, knock: 18, cd: 0, dash: 22, to: 82, half: 20, tone: [700, 1100] };
  D.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, D.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < -8 || along > G.d + D.to + (e.r || 8) || off > D.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.07); W.shake(5); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  D.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - D.wu) / D.act)), d = room(W, q.x - cos(at.a) * D.dash * gone, q.y - sin(at.a) * D.dash * gone, at.a, D.dash);
    const x = q.x + cos(at.a) * d * (1 - gone), y = q.y + sin(at.a) * d * (1 - gone);
    for (let i = 0; i < 3; i++) W.later(i * 0.055, () => W.noise(0.07, at.near ? 0.17 : 0.05, 6800 + i * 500));
    W.tone(1400, 0.16, 'sawtooth', at.near ? 0.05 : 0.015, 900);
    return { k: 'twinfin', x, y, side: cos(at.a) < 0 ? -1 : 1, lean: sin(at.a) * D.to, dur: 0.46 };
  };
  // a stroke drawn along a path, piece by piece, so a path that crosses itself does not fill in
  function ribbon(g, at, width, col, far, n, rim = col) {
    const L = [], R = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n * far, [px, py] = at(t), [ax, ay] = at(max(0, t - 0.01)), [bx, by] = at(min(1, t + 0.01)), tl = hypot(bx - ax, by - ay) || 1, h = width(t) / 2;
      L.push([px - (by - ay) / tl * h, py + (bx - ax) / tl * h]); R.push([px + (by - ay) / tl * h, py - (bx - ax) / tl * h]);
    }
    for (let i = 0; i < n; i++) P.poly(g, [L[i], L[i + 1], R[i + 1], R[i]], col, rim);
  }
  // the three legs of the stroke (x ahead of the pirate, y from the chest)
  const ZIG = [bez([-8, 18], [20, 14], [48, -8], [72, -26]), bez([72, -26], [52, -8], [24, -10], [10, -16]), bez([10, -16], [30, -6], [64, 12], [90, 14])];
  const dart = {
    over(g, e) {
      // it darts out in one go, holds, and thins away: dark edge, rose, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.16), w = k < 0.52 ? 1 : max(0, 1 - (k - 0.52) / 0.48);
      if (w <= 0.1) return;
      const at = (t) => { const i = min(2, Math.floor(t * 3)), [px, py] = ZIG[i](t * 3 - i); return [e.x + px * e.side, e.y - 14 + py + e.lean * max(0, px) / D.to]; };
      for (const [K, col] of [[1, '#56103e'], [0.7, '#d64296'], [0.14, '#ffe6f4']]) ribbon(g, at, (t) => K * 11 * w * min(1, 0.15 + t * 3) * min(1, 0.15 + (1 - t) * 3), col, out, 60);
    },
  };
  // knuckles mastery rank 3: the Comet Blow (Nick's pick, "Comet blow"). One very heavy punch that bursts ahead as a head of force with a torn tail.
  // to = how far ahead it reaches · half = how wide it hits
  const K = { name: 'Comet Blow', m: 2.1, wu: 0.34, act: 0.1, rec: 0.46, stam: 24, stag: 44, knock: 60, cd: 0, dash: 18, to: 86, half: 18, tone: [160, 380] };
  K.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, K.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < -4 || along > G.d + K.to + (e.r || 8) || off > K.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.11); W.shake(10); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  K.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - K.wu) / K.act)), d = room(W, q.x - cos(at.a) * K.dash * gone, q.y - sin(at.a) * K.dash * gone, at.a, K.dash);
    const x = q.x + cos(at.a) * d * (1 - gone), y = q.y + sin(at.a) * d * (1 - gone);
    W.noise(0.24, at.near ? 0.26 : 0.08, 1400); W.tone(80, 0.45, 'sine', at.near ? 0.22 : 0.06, -40); W.later(0.05, () => W.noise(0.18, at.near ? 0.14 : 0.04, 4200));
    return { k: 'fistfin', x, y, a: at.a, dur: 0.46 };
  };
  // the comet as drawn in the sketch: how far ahead, and how far to the side
  const COMET = [[80, 0], [74, -10], [64, -15], [52, -13], [42, -19], [38, -9], [20, -16], [26, -5], [-4, -6], [18, 1], [2, 10], [28, 6], [24, 17], [42, 9], [52, 14], [64, 15], [74, 10]];
  const comet = {
    over(g, e) {
      // it bursts out, its tail flickering, holds, and collapses into its head: dark edge, orange, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.08), w = k < 0.5 ? 1 : max(0, 1 - (k - 0.5) / 0.5), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const flick = Math.floor(e.t * 24) % 2, pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      for (const [size, col] of [[1.12, '#6e1e0a'], [0.9, '#ec6822'], [0.46, '#fff0ce']]) {
        P.poly(g, COMET.map(([x, h]) => {
          const tail = x < 40 ? 1 + (flick ? 0.12 : -0.06) : 1, along = 60 + (x - 60) * size * tail * (x < 60 ? w : 1);
          return pt(along * out, h * size * w);
        }), col, col);
      }
    },
  };
  // pistols mastery rank 3: the Spiral Shot (Nick's pick, "Spiral shot"). One great bullet with a spiral of force winding after it, through everyone in its way.
  // to = how far it flies · half = how wide it hits · reload = how long the pistol needs afterwards
  const B = { name: 'Spiral Shot', m: 2.1, wu: 0.26, act: 0.08, rec: 0.42, stam: 16, stag: 30, knock: 40, cd: 0, to: 140, half: 13, reload: 1, tone: [500, 900] };
  // how far a shot gets before something solid
  function flight(W, x, y, a, far) { let d = 0; while (d < far) { const n = min(far, d + 6); if (!W.clear(x, y, x + cos(a) * n, y + sin(a) * n)) break; d = n; } return d; }
  // a gun's finisher: once, everyone along its way, and then it must be loaded again
  const shot = (B) => (p, mv, dt, W) => {
    if (p.t < mv.wu || mv.go) return;
    mv.go = true;
    const c = cos(p.face), s = sin(p.face), far = flight(W, p.x, p.y, p.face, B.to);
    let n = 0;
    for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < -4 || along > far + (e.r || 8) || off > B.half + (e.r || 8) || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv }, p.face); n++; }
    p.reload = max(p.reload || 0, B.reload);
    if (n) { W.freeze(0.07); W.shake(7); } else W.shake(3);
  };
  B.tick = shot(B);
  B.see = (W, q, at) => {
    W.noise(0.12, at.near ? 0.3 : 0.09, 5200); W.tone(95, 0.35, 'square', at.near ? 0.16 : 0.05, -50); W.tone(1100, 0.3, 'sawtooth', at.near ? 0.05 : 0.015, -700);
    return { k: 'pistolfin', x: q.x, y: q.y, a: at.a, far: flight(W, q.x, q.y, at.a, B.to), dur: 0.5 };
  };
  // the bullet's head as drawn in the sketch, round its own middle
  const HEAD = [[-26, -13], [-10, -14], [4, -12], [14, -7], [21, 0], [14, 7], [4, 12], [-10, 14], [-26, 13], [-16, 8], [-24, 4], [-12, 0], [-24, -4], [-16, -8]];
  const spiral = {
    over(g, e) {
      // the head flies out and the spiral winds after it; then both thin away: dark edge, amber, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.12), w = k < 0.5 ? 1 : max(0, 1 - (k - 0.5) / 0.5), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      const nose = max(62, (e.far + 4) * out), tail = 10, turns = (nose - tail) / 30;
      for (const [K, head, inner, col] of [[1.1, 1.16, 0, '#782a08'], [0.72, 0.9, 0, '#f8a824'], [0.24, 0.44, 4, '#fff8d6']]) {
        ribbon(g, (t) => pt(tail + (nose - 22 - tail) * t, sin(t * Math.PI * 2 * turns - e.t * 26) * (5 + 11 * t)), (t) => K * 8 * w * min(1, 0.2 + t), col, 1, 60, null);
        ribbon(g, (t) => pt(-6 + (nose - 8 + 6) * t, 0), (t) => K * 7 * w * min(1, 0.2 + t * 1.4), col, 1, 40, null);
        P.poly(g, HEAD.map(([x, h]) => pt(nose - 21 * head + inner + x * head, h * head * w)), col, null);
      }
    },
  };
  // rifles mastery rank 3: the Rail Beam (Nick's pick, "Rail beam"). One straight beam that punches through, with a torn flare at the barrel and where it lands.
  const R2 = { name: 'Rail Beam', m: 2.1, wu: 0.34, act: 0.08, rec: 0.5, stam: 18, stag: 34, knock: 36, cd: 0, to: 140, half: 11, reload: 1.7, tone: [800, 1500] };
  R2.tick = shot(R2);
  R2.see = (W, q, at) => {
    const far = flight(W, q.x, q.y, at.a, R2.to);
    // the second flare sits on the first one the beam goes through
    let hit = far;
    for (const e of W.enemies()) { if (e.alive === false) continue; const dx = e.x - q.x, dy = e.y - q.y, along = dx * cos(at.a) + dy * sin(at.a), off = hypot(dx - cos(at.a) * along, dy - sin(at.a) * along); if (along > 16 && along < hit && off <= R2.half + (e.r || 8)) hit = along; }
    W.noise(0.1, at.near ? 0.32 : 0.1, 7000); W.tone(2400, 0.28, 'sawtooth', at.near ? 0.09 : 0.03, -2000); W.tone(70, 0.4, 'sine', at.near ? 0.18 : 0.05, -30);
    return { k: 'riflefin', x: q.x, y: q.y, a: at.a, far, hit, dur: 0.44 };
  };
  // the flare as drawn in the sketch: along the beam, and to the side as a share of its height
  const FLARE = [[0, -1], [5, -0.45], [14, -0.62], [9, -0.2], [17, 0], [9, 0.2], [14, 0.62], [5, 0.45], [0, 1], [-2, 0]];
  const beam = {
    over(g, e) {
      // the beam is there at once, holds, and thins to nothing: dark edge, blue, white heart
      const k = e.t / e.dur, w = k < 0.4 ? 1 : max(0, 1 - (k - 0.4) / 0.6), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      const far = max(24, e.far * min(1, e.t / 0.05));
      for (const [K, col] of [[1, '#10285c'], [0.68, '#409ce8'], [0.24, '#e8faff']]) {
        ribbon(g, (t) => pt(10 + (far - 10) * t, 0), (t) => K * 10 * w * min(1, 0.3 + t * 1.6), col, 1, 30, null);
        for (const [x, h] of [[12, 24], [e.hit - 6, 19]]) P.poly(g, FLARE.map(([dx, dh]) => pt(x + dx * K, dh * h * K * w)), col, null);
      }
    },
  };
  // slingshot mastery rank 3: the Fire Bird (Nick's pick, "Fire bird"). A burning shot shaped like a bird flies out and through everyone in its way.
  const F = { name: 'Fire Bird', m: 2.1, wu: 0.3, act: 0.08, rec: 0.42, stam: 14, stag: 24, knock: 26, cd: 0, to: 140, half: 18, reload: 0.4, tone: [600, 1000] };
  F.tick = shot(F);
  F.see = (W, q, at) => {
    W.noise(0.22, at.near ? 0.24 : 0.08, 1800); W.tone(520, 0.32, 'sawtooth', at.near ? 0.09 : 0.03, 700); W.later(0.1, () => W.noise(0.2, at.near ? 0.16 : 0.05, 3600));
    return { k: 'slingfin', x: q.x, y: q.y, a: at.a, far: flight(W, q.x, q.y, at.a, F.to), dur: 0.52 };
  };
  // the bird as drawn in the sketch, measured back from its beak: the body, then the long and the short feathers of one side
  const BIRD = [
    [bez([-82, 0], [-56, 0], [-28, 0], [0, 0]), 15, (t) => Math.sin(Math.PI * min(0.92, 0.1 + t * 0.86)) ** 0.7, 0],
    [bez([-22, 0], [-34, 24], [-58, 36], [-84, 22]), 16, (t) => 1 - t * 0.92, 1],
    [bez([-40, 18], [-52, 22], [-66, 16], [-72, 8]), 8, (t) => 1 - t * 0.92, 1],
  ];
  const bird = {
    over(g, e) {
      // it flies out, wings spreading, and burns away: dark edge, orange, pale heart
      const k = e.t / e.dur, out = min(1, e.t / 0.16), w = k < 0.55 ? 1 : max(0, 1 - (k - 0.55) / 0.45), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const nose = 40 + (max(40, e.far) - 40) * out, wings = (0.5 + 0.5 * out) * (1 + 0.07 * (Math.floor(e.t * 20) % 2));
      const pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      for (const [K, col] of [[1, '#7e2608'], [0.68, '#f4801c'], [0.26, '#ffefbe']]) for (const [f, th, wf, winged] of BIRD) for (const sg of winged ? [-1, 1] : [1]) {
        ribbon(g, (t) => { const [x, y] = f(t); return pt(max(6 - nose, x) + nose, y * sg * (winged ? wings : 1)); }, (t) => K * th * w * wf(t), col, 1, 22, null);
      }
    },
  };
  // bare hands mastery rank 3: the Thunder Palm (Nick's pick, "Thunder palm"). A step in, and an open palm bursts into thin forked lightning.
  // to = how far ahead the lightning reaches · spread = how fast it widens as it goes
  const Z = { name: 'Thunder Palm', m: 2.1, wu: 0.32, act: 0.1, rec: 0.44, stam: 24, stag: 36, knock: 34, cd: 0, dash: 14, to: 90, spread: 0.4, tone: [900, 200] };
  Z.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: room(W, p.x, p.y, p.face, Z.dash), t: 0 };
      const c = cos(G.a), s = sin(G.a);
      let n = 0;
      for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along); if (along < -4 || along > G.d + Z.to + (e.r || 8) || off > 10 + max(0, along) * Z.spread + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue; W.damage(e, { ...mv }, G.a); n++; }
      if (n) { W.freeze(0.09); W.shake(8); }
    }
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t;
  };
  Z.see = (W, q, at) => {
    const gone = max(0, min(1, (q.t - Z.wu) / Z.act)), d = room(W, q.x - cos(at.a) * Z.dash * gone, q.y - sin(at.a) * Z.dash * gone, at.a, Z.dash);
    const x = q.x + cos(at.a) * d * (1 - gone), y = q.y + sin(at.a) * d * (1 - gone);
    W.noise(0.08, at.near ? 0.32 : 0.1, 7500); W.later(0.04, () => W.noise(0.3, at.near ? 0.22 : 0.07, 2400)); W.tone(1400, 0.16, 'sawtooth', at.near ? 0.08 : 0.025, -1200); W.later(0.06, () => W.tone(60, 0.4, 'sine', at.near ? 0.18 : 0.05, -20));
    return { k: 'palmfin', x, y, a: at.a, seed: 1 + Math.floor((x + y) * 7) % 997, dur: 0.5 };
  };
  // the five bolts as drawn in the sketch: where each ends (ahead of the palm, to the side), how thick it is and how many forks it throws
  const BOLTS = [[86, -6, 3.2, 3], [68, -36, 2.4, 2], [72, 32, 2.4, 2], [38, -26, 1.6, 1], [42, 26, 1.6, 1]];
  // a crooked channel from one point to another: halved again and again, each new corner knocked aside
  function channel(a, b, jag, roll) {
    let pts = [a, b];
    for (let k = 0; k < 4; k++, jag *= 0.55) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = hypot(x1 - x0, y1 - y0) || 1, o = (roll() * 2 - 1) * jag;
        next.push([(x0 + x1) / 2 - (y1 - y0) / l * o, (y0 + y1) / 2 + (x1 - x0) / l * o], pts[i]);
      }
      pts = next;
    }
    return pts;
  }
  const palm = {
    over(g, e) {
      // it cracks out, jumps to a new shape many times over, and thins away: blue glow, pale blue, white heart
      const k = e.t / e.dur, out = min(1, e.t / 0.06), w = k < 0.55 ? 1 : max(0, 1 - (k - 0.55) / 0.45), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      let n = (e.seed + Math.floor(e.t * 18) * 131) * 17;
      const roll = () => P.rnd(n++);
      const pt = (along, side) => [e.x + c * (along + 8) - s * side, e.y - 14 + s * (along + 8) + c * side];
      const bolts = [];
      for (const [bx, by, bw, forks] of BOLTS) {
        const m = channel([0, 0], [bx * out, by * out], 9, roll), ang = Math.atan2(by, bx); bolts.push([m, bw]);
        for (let f = 0; f < forks; f++) {
          const [x, y] = m[3 + Math.floor(roll() * (m.length - 7))], a = ang + (roll() < 0.5 ? -1 : 1) * (0.5 + 0.45 * roll()), l = (14 + 14 * roll()) * out;
          bolts.push([channel([x, y], [x + cos(a) * l, y + sin(a) * l], 5, roll), bw * 0.55]);
        }
      }
      // one layer of every bolt before the next, so that it reads as one burst. Each is a line one pixel of the art wide, drawn
      // again one pixel to the side: the thick half of a big bolt gets a blue glow round it, the rest a dark edge below
      const lay = (col, offs) => {
        for (const [m, bw] of bolts) {
          const half = Math.floor(m.length / 2);
          for (const [list, thick] of bw > 2 && w > 0.5 ? [[m.slice(0, half + 1), true], [m.slice(half), false]] : [[m, false]]) {
            for (const [ox, oy] of offs(thick)) for (let i = 0; i < list.length - 1; i += 4) P.stroke(g, list.slice(i, i + 5).map(([x, y]) => { const [px, py] = pt(x, y); return [px + ox, py + oy]; }), 2, col);
          }
        }
      };
      lay('#3446aa', (thick) => (thick ? [[0, 2], [0, -2], [2, 0], [-2, 0], [2, 2], [-2, 2]] : [[0, 2]]));
      lay('#78aaff', (thick) => (thick ? [[0, -2], [-2, 0]] : []));
      lay('#f6faff', () => [[0, 0]]);
      // the light in the palm
      for (const [r, col] of [[7, '#78aaff'], [3.5, '#f6faff']]) P.poly(g, Array.from({ length: 10 }, (_, i) => pt(cos(i * Math.PI / 5) * r * w, sin(i * Math.PI / 5) * r * 0.8 * w)), col, null);
    },
  };
  // katana mastery rank 5: the Storm of Cuts (Nick's pick, "Storm of cuts"). Heavy again after the Line Cut: many thin cuts cross through everything round one spot.
  // reach = how far off it can pick an enemy to open on, in any direction (the Line Cut leaves them behind you) · radius = what it catches
  const Y = { name: 'Storm of Cuts', m: 2.1, wu: 0.22, act: 0.32, rec: 0.44, stam: 28, stag: 38, knock: 30, cd: 0, reach: 90, radius: 52, tone: [520, 900] };
  // the spot: the enemy nearest, leaning to the one you face; with nobody near, just ahead
  function spot(x, y, a, list) {
    let best = null, low = 1e9;
    for (const e of list) { const d = hypot(e.x - x, e.y - y); if (e.alive === false || d > Y.reach) continue; const v = d - 30 * cos(Math.atan2(e.y - y, e.x - x) - a); if (v < low) { low = v; best = e; } }
    return best ? [best.x, best.y] : [x + cos(a) * 40, y + sin(a) * 40];
  }
  Y.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu || mv.go) return;
    mv.go = true;
    const [x, y] = spot(p.x, p.y, p.face, W.targets().filter((e) => W.clear(p.x, p.y, e.x, e.y)));
    let n = 0;
    for (const e of W.targets()) { if (hypot(e.x - x, e.y - y) > Y.radius + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; W.damage(e, { ...mv }, Math.atan2(e.y - p.y, e.x - p.x)); n++; }
    if (n) { W.freeze(0.1); W.shake(9); } else W.shake(3);
  };
  Y.see = (W, q, at) => {
    const [x, y] = spot(q.x, q.y, at.a, W.enemies().filter((e) => e.alive !== false && W.clear(q.x, q.y, e.x, e.y)));
    for (let i = 0; i < 8; i++) W.later(i * 0.032, () => { W.noise(0.06, at.near ? 0.16 : 0.05, 5200 + (i % 3) * 900); });
    W.tone(1700, 0.3, 'sawtooth', at.near ? 0.06 : 0.02, -1200); W.later(0.28, () => W.noise(0.22, at.near ? 0.24 : 0.07, 2600));
    return { k: 'katmaster', x, y, dur: 0.62 };
  };
  // the cuts as drawn in the sketch, each from one end to the other, round the middle
  const STORM = [[-70, -10, 66, 9], [50, 40, -48, -34], [-28, -56, 30, 52], [10, 60, -4, -58], [46, -44, -40, 38], [68, -22, -66, 26], [72, 8, -70, -2], [-36, -46, 40, 50]];
  const storm = {
    over(g, e) {
      // one after another they flash across, all stand a moment, then thin away together: dark edge, rose red, white heart
      const k = e.t / e.dur, w = k < 0.66 ? 1 : max(0, 1 - (k - 0.66) / 0.34);
      if (w <= 0.1) return;
      const cuts = [];
      STORM.forEach(([x0, y0, x1, y1], i) => {
        const out = min(1, (e.t - i * 0.032) / 0.05); if (out <= 0) return;
        const a = [e.x + x0, e.y - 14 + y0 * 0.8];
        cuts.push([a, [a[0] + (x1 - x0) * out, a[1] + (y1 - y0) * 0.8 * out]]);
      });
      // each layer of every cut before the next, so that they read as one storm
      for (const [wide, col] of [[9, '#600e2c'], [4.8, '#e83a6e']]) for (const [[x0, y0], [x1, y1]] of cuts) {
        const l = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / l * wide * w / 2, ny = (x1 - x0) / l * wide * w / 2, mx = x0 + (x1 - x0) * 0.55, my = y0 + (y1 - y0) * 0.55;
        P.poly(g, [[x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx, my - ny]], col, null);
      }
      if (w > 0.5) for (const [[x0, y0], [x1, y1]] of cuts) P.stroke(g, [[x0 + (x1 - x0) * 0.3, y0 + (y1 - y0) * 0.3], [x0 + (x1 - x0) * 0.72, y0 + (y1 - y0) * 0.72]], 2, '#ffe8f0');
    },
  };
  // two swords mastery rank 5: the Crossing Waves (Nick's pick, "Crossing waves"). Heavy again after the Cross Cut: two flying slashes leave together and cross as they go.
  // to = how far they fly · half = how wide they cut · fly = seconds they take to get there
  const V = { name: 'Crossing Waves', m: 2.1, wu: 0.26, act: 0.3, rec: 0.4, stam: 30, stag: 40, knock: 34, cd: 0, to: 170, half: 34, fly: 0.3, tone: [420, 800] };
  V.tick = (p, mv, dt, W) => {
    if (p.t < mv.wu) return;
    const G = mv.go || (mv.go = { x: p.x, y: p.y, a: p.face, far: flight(W, p.x, p.y, p.face, V.to), hit: new Set() });
    // each is cut as the waves get to them, once
    const front = 30 + G.far * min(1, (p.t - mv.wu) / V.fly), c = cos(G.a), s = sin(G.a);
    let n = 0;
    for (const e of W.targets()) {
      const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, off = hypot(dx - c * along, dy - s * along);
      if (G.hit.has(e) || along < -4 || along > min(front, G.far) + (e.r || 8) || off > V.half + (e.r || 8) || !W.clear(G.x, G.y, e.x, e.y)) continue;
      G.hit.add(e); W.damage(e, { ...mv }, G.a); n++;
    }
    if (n) { W.freeze(0.07); W.shake(8); }
  };
  V.see = (W, q, at) => {
    W.noise(0.18, at.near ? 0.24 : 0.08, 4600); W.later(0.05, () => W.noise(0.2, at.near ? 0.2 : 0.06, 3200)); W.tone(1200, 0.4, 'sawtooth', at.near ? 0.08 : 0.025, -900); W.tone(75, 0.35, 'sine', at.near ? 0.16 : 0.05, -30);
    return { k: 'kat2master', x: q.x, y: q.y, a: at.a, far: flight(W, q.x, q.y, at.a, V.to), dur: 0.56 };
  };
  const waves = {
    over(g, e) {
      // they fly out, opening from almost one into a wide cross, then thin away: dark edge, violet, white heart
      const k = e.t / e.dur, out = min(1, e.t / V.fly), w = k < 0.62 ? 1 : max(0, 1 - (k - 0.62) / 0.38), c = cos(e.a), s = sin(e.a);
      if (w <= 0.1) return;
      const d = 24 + max(20, e.far - 24) * out, size = 0.6 + 0.4 * out, tip = 0.15 + 0.45 * out;
      const pt = (along, side) => [e.x + c * along - s * side, e.y - 14 + s * along + c * side];
      for (const [K, col] of [[1, '#5a146e'], [0.62, '#c450e6'], [0.2, '#ffe8ff']]) for (const th of [-tip, tip]) {
        ribbon(g, (t) => {
          const b = (t * 2 - 1) * 1.5, u = (cos(b) * 48 - 28) * size, v = sin(b) * 68 * size;
          return pt(d + u * cos(th) - v * sin(th), u * sin(th) + v * cos(th));
        }, (t) => K * 22 * w * size * sin(Math.PI * (0.03 + t * 0.94)) ** 0.8, col, 1, 30, null);
      }
    },
  };
  window.SWORDS.add({ by: {}, moves: { katfin: M, kat2fin: X, kat3fin: T, gbfin: H, clubfin: C, spearfin: S, stafffin: R, cutfin: U, twinfin: D, fistfin: K, pistolfin: B, riflefin: R2, slingfin: F, palmfin: Z, katmaster: Y, kat2master: V }, casts: { kat2master: [[0, {}], [0.6, { r: [-6, -6], ang: -140, l: [6, -6], angL: -40, lean: -5, crouch: 5, wide: 10 }], [1, { r: [-7, -7], ang: -150, l: [7, -7], angL: -30, lean: -6, crouch: 6, wide: 11 }], [1.25, { r: [12, 5], ang: 40, l: [8, 5], angL: 140, lean: 10, crouch: 7, wide: 13 }], [2.4, { r: [11, 7], ang: 50, l: [7, 7], angL: 130, lean: 8, crouch: 6, wide: 12 }], [3, {}]], katmaster: [[0, {}], [0.8, { r: [-6, -6], ang: -150, l: [-2, 2], lean: -3, crouch: 5, wide: 10 }], [1, { r: [-7, -7], ang: -160, l: [-3, 2], lean: -4, crouch: 6, wide: 11 }], [1.2, { r: [12, 4], ang: 35, l: [-5, 4], lean: 8, crouch: 5, wide: 12 }], [1.4, { r: [11, -7], ang: -55, l: [-5, 4], lean: 5, crouch: 4, wide: 12 }], [1.6, { r: [-3, 3], ang: 170, l: [6, 2], lean: 7, crouch: 6, wide: 12 }], [1.8, { r: [12, -4], ang: -25, l: [-6, 4], lean: 9, crouch: 5, wide: 12 }], [2.4, { r: [11, 5], ang: 45, l: [-5, 5], lean: 7, crouch: 5, wide: 11 }], [3, {}]], palmfin: [[0, {}], [0.8, { r: [-8, -1], l: [6, -1], lean: -5, crouch: 4, wide: 10 }], [1, { r: [-9, -1], l: [7, -1], lean: -6, crouch: 5, wide: 11 }], [1.2, { r: [14, -2], l: [-5, 4], lean: 9, crouch: 5, wide: 13 }], [2.4, { r: [13, -2], l: [-4, 5], lean: 7, crouch: 4, wide: 12 }], [3, {}]], slingfin: [[0, {}], [0.8, { r: [-3, -2], ang: 0, l: [13, -3], lean: -4, crouch: 4, wide: 10 }], [1, { r: [-6, -2], ang: 0, l: [13, -3], lean: -5, crouch: 5, wide: 11 }], [1.2, { r: [10, 1], ang: 0, l: [12, -2], lean: 6, crouch: 4, wide: 11 }], [2.4, { r: [8, 2], ang: 0, l: [11, -1], lean: 4, crouch: 3, wide: 10 }], [3, {}]], riflefin: [[0, {}], [0.8, { r: [9, -2], ang: 0, l: [13, -1], lean: 3, crouch: 6, wide: 11 }], [1, { r: [9, -2], ang: 0, l: [13, -1], lean: 4, crouch: 7, wide: 12 }], [1.2, { r: [4, -4], ang: -16, l: [8, -4], lean: -6, crouch: 6, wide: 12 }], [2.4, { r: [7, -3], ang: -7, l: [11, -2], lean: -2, crouch: 5, wide: 11 }], [3, {}]], pistolfin: [[0, {}], [0.8, { r: [11, -2], ang: 0, l: [8, 0], lean: 2, crouch: 3, wide: 9 }], [1, { r: [12, -2], ang: 0, l: [9, 0], lean: 3, crouch: 4, wide: 10 }], [1.2, { r: [7, -5], ang: -30, l: [5, -1], lean: -6, crouch: 3, wide: 11 }], [2.4, { r: [9, -3], ang: -12, l: [6, 0], lean: -3, crouch: 3, wide: 10 }], [3, {}]], fistfin: [[0, {}], [0.8, { r: [-9, 2], l: [5, 1], lean: -6, crouch: 5, wide: 10 }], [1, { r: [-10, 2], l: [6, 0], lean: -7, crouch: 6, wide: 11 }], [1.2, { r: [14, 0], l: [-6, 4], lean: 11, crouch: 5, wide: 13 }], [2.4, { r: [13, 1], l: [-5, 5], lean: 9, crouch: 4, wide: 12 }], [3, {}]], twinfin: [[0, {}], [0.8, { r: [-6, 4], ang: 160, l: [-5, 5], angL: 170, lean: 4, crouch: 6, wide: 9 }], [1, { r: [-7, 4], ang: 165, l: [-6, 5], angL: 175, lean: 5, crouch: 7, wide: 10 }], [1.2, { r: [12, -4], ang: -30, l: [2, 4], angL: 130, lean: 10, crouch: 6, wide: 12 }], [1.6, { r: [3, 3], ang: 120, l: [12, -1], angL: -10, lean: 9, crouch: 6, wide: 12 }], [2.4, { r: [12, 3], ang: 20, l: [8, 5], angL: 40, lean: 8, crouch: 5, wide: 11 }], [3, {}]], cutfin: [[0, {}], [0.8, { r: [-4, 8], ang: 130, l: [-3, 6], lean: 5, crouch: 7, wide: 9 }], [1, { r: [-5, 9], ang: 140, l: [-4, 6], lean: 6, crouch: 8, wide: 10 }], [1.25, { r: [10, -8], ang: -65, l: [-6, 4], lean: -2, crouch: 1, wide: 10 }], [2.4, { r: [7, -10], ang: -100, l: [-6, 5], lean: -3, crouch: 1, wide: 9 }], [3, {}]], stafffin: [[0, {}], [0.8, { r: [-8, -1], ang: -12, l: [0, 1], lean: -4, crouch: 3, wide: 9 }], [1, { r: [-10, -1], ang: -8, l: [-1, 1], lean: -5, crouch: 4, wide: 10 }], [1.2, { r: [13, 0], ang: 0, l: [9, 1], lean: 10, crouch: 5, wide: 12 }], [2.4, { r: [12, 1], ang: 0, l: [8, 2], lean: 8, crouch: 4, wide: 11 }], [3, {}]], spearfin: [[0, {}], [0.8, { r: [-9, 1], ang: 0, l: [1, 3], lean: -5, crouch: 4, wide: 10 }], [1, { r: [-10, 1], ang: 0, l: [0, 3], lean: -6, crouch: 5, wide: 11 }], [1.2, { r: [13, 0], ang: 0, l: [8, 1], lean: 11, crouch: 5, wide: 13 }], [2.4, { r: [12, 1], ang: 2, l: [7, 2], lean: 9, crouch: 4, wide: 12 }], [3, {}]], clubfin: [[0, {}], [0.8, { r: [-3, -9], ang: -100, l: [1, -8], lean: -4, crouch: 3, wide: 8 }], [1, { r: [-4, -9], ang: -115, l: [0, -9], lean: -6, crouch: 4, wide: 9 }], [1.25, { r: [9, 8], ang: 72, l: [6, 8], lean: 10, crouch: 9, wide: 12 }], [2.4, { r: [8, 8], ang: 80, l: [5, 8], lean: 9, crouch: 8, wide: 11 }], [3, {}]], gbfin: [[0, {}], [0.8, { r: [-4, -9], ang: -120, l: [-1, -8], lean: -5, crouch: 4, wide: 8 }], [1, { r: [-5, -9], ang: -135, l: [-2, -8], lean: -6, crouch: 5, wide: 9 }], [1.25, { r: [11, 6], ang: 50, l: [7, 7], lean: 10, crouch: 8, wide: 11 }], [2.4, { r: [10, 7], ang: 62, l: [6, 8], lean: 9, crouch: 7, wide: 10 }], [3, {}]], kat3fin: [[0, {}], [0.7, { r: [-7, -2], ang: -170, l: [-2, -7], angL: -100, lean: -4, crouch: 5, wide: 8 }], [1, { r: [-8, -2], ang: -175, l: [-3, -8], angL: -95, lean: -5, crouch: 6, wide: 9 }], [1.2, { r: [12, 2], ang: 15, l: [9, 4], angL: 75, lean: 9, crouch: 5, wide: 11 }], [2.3, { r: [11, 4], ang: 30, l: [8, 6], angL: 95, lean: 7, crouch: 5, wide: 10 }], [3, {}]], kat2fin: [[0, {}], [0.6, { r: [-3, -8], ang: -55, l: [3, -8], angL: -125, lean: -2, crouch: 3 }], [1, { r: [-4, -9], ang: -50, l: [4, -9], angL: -130, lean: -3, crouch: 4 }], [1.2, { r: [10, 6], ang: 45, l: [8, 6], angL: 135, lean: 8, crouch: 6, wide: 10 }], [2.3, { r: [9, 7], ang: 48, l: [7, 7], angL: 132, lean: 6, crouch: 5, wide: 9 }], [3, {}]], katfin: [[0, {}], [0.6, { r: [-7, 5], ang: 176, l: [-3, 7], lean: 6, crouch: 6, wide: 9 }], [1, { r: [-8, 5], ang: 180, l: [-4, 7], lean: 7, crouch: 7, wide: 10 }], [1.2, { r: [12, 3], ang: 4, l: [-6, 5], lean: 8, crouch: 4, wide: 11 }], [2.3, { r: [11, 2], ang: -12, l: [-6, 6], lean: 6, crouch: 4, wide: 10 }], [3, {}]] }, draw: { katfin: draw, kat2fin: cross, kat3fin: wheel, gbfin: moon, clubfin: crack, spearfin: spearhead, stafffin: rod, cutfin: hook, twinfin: dart, fistfin: comet, pistolfin: spiral, riflefin: beam, slingfin: bird, palmfin: palm, katmaster: storm, kat2master: waves } });
})();
