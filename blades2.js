// Mare dei Sogni: more of the canon blades, apart from blades.js (another thread's) and swords.js.
// Murakumogiri, Whitebeard's naginata, with Nick's two moves: Quakebreaker (F) and World's Collapse (Y).
// Nick's looks: a great wave of bent air (F), and the ground breaking all round one crater (Y).
'use strict';
(() => {
  const { cos, sin, min, max, abs, floor, round, hypot, atan2, sqrt, PI } = Math, TAU = PI * 2;
  const { poly, stroke, star, ramp, out, rnd, HIP } = SWORDS.pix;
  ITEMS.add([{ id: 'murakumogiri', name: 'Murakumogiri', cat: 'weapon', base: 'spear', kind: 'spear', cls: 'Spear', dmg: 170, speed: 'Slow', stam: 27, weight: 9.5, scale: { str: 'S', dex: 'C' }, rarity: 'legendary',
    desc: 'The naginata of Whitebeard, one of the 12 Supreme Grade blades. It was made for arms that could shake the sea.', upgrade: 0, skill: { name: 'Quakebreaker' }, skill2: "World's Collapse" }]);

  const MOVES = {
    // a heavy horizontal swing; a broad front of broken air that carries far
    mura1: { name: 'Quakebreaker', m: 3.6, wu: .72, act: .14, rec: .75, stam: 48, stag: 130, knock: 280, cd: 12, range: 390, speed: 640, spread: .8, freeze: .14, shake: 11, ahead: 130, tone: [52, 30] },
    // the ultimate: the blow into the ground, the ground breaking outward in two waves, and the last ring
    mura2: { name: "World's Collapse", m: 3.4, wu: 1.9, act: .2, rec: 1.5, stam: 85, stag: 140, knock: 220, cd: 50, radius: 110, ahead: 90, tone: [34, 22],
      // when after the blow, how far it reaches, and its share of the blow's harm, poise and throw
      stages: [{ at: 0, r: 110, m: 1, stag: 1, knock: 1, freeze: .2, shake: 16 }, { at: .4, r: 185, m: .45, stag: .45, knock: .4, freeze: .05, shake: 9 }, { at: .75, r: 255, m: .45, stag: .45, knock: .4, freeze: .05, shake: 9 }, { at: 1.3, r: 330, m: .9, stag: .9, knock: 1.5, freeze: .14, shake: 16 }] },
  };

  // how far the front has got, t seconds after the swing
  const front = (t) => min(MOVES.mura1.range, 70 + MOVES.mura1.speed * t);
  const inFan = (S, e) => { const dx = e.x - S.x, dy = e.y - S.y, d = hypot(dx, dy), off = atan2(sin(atan2(dy, dx) - S.a), cos(atan2(dy, dx) - S.a)); return d < (e.r || 8) + 40 || abs(off) < MOVES.mura1.spread + (e.r || 8) / max(d, 1); };
  MOVES.mura1.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const M = MOVES.mura1, S = { x: p.x, y: p.y, a: p.face }, struck = new Set();
    for (let k = 0; k <= 11; k++) SWORDS.after(k * .05, (W) => {
      if (p.state === 'dead') return; let n = 0;
      for (const e of W.targets()) if (!struck.has(e) && hypot(e.x - S.x, e.y - S.y) <= front(k * .05) + (e.r || 8) && inFan(S, e) && W.clear(S.x, S.y, e.x, e.y)) { struck.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - S.y, e.x - S.x)); n++; }
      if (n) { W.freeze(M.freeze); W.shake(M.shake); }
    });
  };
  MOVES.mura2.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const M = MOVES.mura2, x = p.x + cos(p.face) * 34, y = p.y + sin(p.face) * 24;
    for (const S of M.stages) SWORDS.after(S.at, (W) => {
      if (p.state === 'dead') return;
      for (const e of W.targets()) if (hypot(e.x - x, e.y - y) < S.r + (e.r || 8)) W.damage(e, { ...mv, type: 'skill', m: M.m * S.m, stag: M.stag * S.stag, knock: M.knock * S.knock }, atan2(e.y - y, e.x - x));
      W.freeze(S.freeze); W.shake(S.shake);
    });
  };

  // ================= pictures, on the pirate's own pixel grid =================
  const DUST = ENERGY.palette(['#4a3a26', '#6e5638', '#8a7050', '#a08660', '#c9b48c', '#e0cda8']);
  const flare = (g, x0, y0, x1, y1, t) => { const m = g.getTransform(); return ENERGY.field([-m.e, -m.f], x0, y0, x1, y1, t); };
  const dust = (g, list, t) => { if (!list.length) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, r] of list) { x0 = min(x0, x - r * 2); y0 = min(y0, y - r * 2); x1 = max(x1, x + r * 2); y1 = max(y1, y + r * 2); } if (!flare(g, x0, y0, x1, y1, t)) return; for (const [x, y, r, h] of list) ENERGY.blob(x, y, r, r * .65, h, 1.6); ENERGY.paint(g, DUST); };
  // the picture as it stands, for seeing through broken air
  let SNAP = null;
  const snap = (g) => { const c = g.canvas; SNAP = SNAP || document.createElement('canvas'); if (SNAP.width !== c.width || SNAP.height !== c.height) { SNAP.width = c.width; SNAP.height = c.height; } const s = SNAP.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, c.width, c.height); s.drawImage(c, 0, 0); };
  // a pane of broken air: what lies behind it is seen shoved aside and paled (snap first)
  function pane(g, P, dx, dy, a, bend = true) {
    const m = g.getTransform(), Q = P.map(([x, y]) => [x + m.e, y + m.f]); let lo = 1e9, hi = -1e9; for (const q of Q) { lo = min(lo, q[1]); hi = max(hi, q[1]); }
    lo = max(0, floor(lo / 2) * 2); hi = min(g.canvas.height, hi);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#c8e4ff'; const was = g.globalAlpha;
    for (let r = lo; r < hi; r += 2) { const X = []; for (let i = 0; i < Q.length; i++) { const [x0, y0] = Q[i], [x1, y1] = Q[(i + 1) % Q.length]; if ((y0 <= r + 1) !== (y1 <= r + 1)) X.push(x0 + (x1 - x0) * (r + 1 - y0) / (y1 - y0)); } X.sort((u, v) => u - v);
      for (let i = 0; i + 1 < X.length; i += 2) { const l = max(0, round(X[i] / 2) * 2), w = min(g.canvas.width, round(X[i + 1] / 2) * 2) - l; if (w <= 0) continue; if (bend) { g.globalAlpha = was; g.drawImage(SNAP, l + dx, r + dy, w, 2, l, r, w, 2); } g.globalAlpha = was * a; g.fillRect(l, r, w, 2); } }
    g.restore();
  }
  // a white break in the air, with a blue shadow one pixel off it
  const line = (g, pts, w = 2) => { stroke(g, pts.map(([u, v]) => [u + 2, v + 2]), w, '#3a5a8c'); stroke(g, pts, w, '#ffffff'); };
  // a crack running out from a point and forking; `grown` 0..1 of its length is there
  function crack(g, x0, y0, a, len, seed, w, forks, grown = 1) {
    if (grown <= .05) return; const pts = [[x0, y0]], n = 5; let px = x0, py = y0, b = a;
    for (let i = 0; i < n && i < grown * n; i++) { b = a + (rnd(seed + i) - .5) * 1.3; const step = len / n * min(1, grown * n - i); px += cos(b) * step; py += sin(b) * step; pts.push([px, py]); if (forks && (i === 1 || i === 3)) crack(g, px, py, a + (i === 1 ? .9 : -.8), len * .42, seed + 17 * i, 2, forks - 1, ramp(grown, (i + 1) / n, 1)); }
    line(g, pts.slice(0, 3), w); if (pts.length > 3) line(g, pts.slice(2), 2);
  }
  // an outline with a broken edge
  function rough(pts, amp, seed) { const R = []; for (let i = 0; i < pts.length; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], L = hypot(x1 - x0, y1 - y0) || 1, n = max(1, round(L / 20)); for (let j = 0; j < n; j++) { const u = j / n, k = (j % 2 ? 1 : -.5) * amp * (.3 + rnd(seed + i * 13 + j)); R.push([x0 + (x1 - x0) * u - (y1 - y0) / L * k, y0 + (y1 - y0) * u + (x1 - x0) / L * k]); } } return R; }
  const chip = (g, x, y, z, turn, bend) => { if (z < 2) return; const Q = [0, 1, 2].map((i) => [x + cos(turn + i * 2.3) * z * (i ? 1 : 1.8), y + sin(turn + i * 2.3) * z * (i ? 1 : 1.8)]); pane(g, Q, 5, -3, .42, bend); line(g, [...Q, Q[0]]); };
  const oval = (x, y, rx, ry, n = 40) => Array.from({ length: n }, (_, i) => [x + cos(i / n * TAU) * rx, y + sin(i / n * TAU) * ry]);
  // a split in the earth: dark, jagged, fat where it starts, and white running in it while it is fresh
  function fissure(g, x, y, a, len, w, seed, glow, flat = .6) {
    if (len < 12 || w < .6) return; const n = max(3, round(len / 30)), A = [], B = [], M = [];
    for (let i = 0; i <= n; i++) { const r = min(len, i * 30), j = i && i < n ? (rnd(seed + i) - .5) * 24 : 0, qx = x + cos(a) * r - sin(a) * j, qy = y + (sin(a) * r + cos(a) * j) * flat, h = w * (1 - r / (len + 30)) + 1; A.push([qx - sin(a) * h, qy + cos(a) * h * flat]); B.push([qx + sin(a) * h, qy - cos(a) * h * flat]); M.push([qx, qy]); }
    poly(g, [...A, ...B.reverse()], '#1c0f08', '#6e5638'); if (glow) stroke(g, M.slice(0, max(2, floor(n * .7))), 2, '#dff0ff');
  }
  // a slab of the field heaved up and tipped
  function slab(g, x, y, z, lean, grass) {
    if (z < 3) return; const top = [[x - z, y - z * .35 - lean], [x - z * .2, y - z * .8], [x + z, y - z * .3 + lean], [x + z * .15, y + z * .25]], low = top.map(([u, v]) => [u, v + z * .6]);
    poly(g, [top[0], top[3], low[3], low[0]], '#4a3a26', '#1c0f08'); poly(g, [top[3], top[2], low[2], low[3]], '#6e5638', '#1c0f08'); poly(g, top, grass ? '#5fae4e' : '#8a7050', '#1c0f08');
  }
  const rings = (g, x, y, t, col, n = 3) => { for (let i = 0; i < n; i++) { const k = (t * 1.6 + i / n) % 1, r = 12 + 46 * (1 - k); stroke(g, SWORDS.pix.arc(x, y, r, r * .7, 0, 0, PI), 2, col); stroke(g, SWORDS.pix.arc(x, y, r, r * .7, 0, PI, TAU), 2, col); } };

  // ---------- Quakebreaker ----------
  // bend what lies behind, one big pixel at a time: f(x, y) gives [shift x, shift y, paleness] or null (snap first)
  function warp(g, x0, y0, x1, y1, f, bend = true) {
    const m = g.getTransform(), W = g.canvas.width, H = g.canvas.height;
    x0 = max(0, floor((x0 + m.e) / 2) * 2); y0 = max(0, floor((y0 + m.f) / 2) * 2); x1 = min(W, x1 + m.e); y1 = min(H, y1 + m.f);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#d6eaff'; const was = g.globalAlpha;
    for (let r = y0; r < y1; r += 2) { let at = 0, sx = 0, sy = 0, p = -1;
      const flush = (to) => { if (p < 0) return; const w = to - at; if (bend && (sx || sy)) { g.globalAlpha = was; g.drawImage(SNAP, max(0, min(W - w, at + sx)), max(0, min(H - 2, r + sy)), w, 2, at, r, w, 2); } if (p > 0) { g.globalAlpha = was * p; g.fillRect(at, r, w, 2); } };
      for (let c = x0; c < x1; c += 2) { const v = f(c + 1 - m.e, r + 1 - m.f), nx = v ? round(v[0] / 2) * 2 : 0, ny = v ? round(v[1] / 2) * 2 : 0, np = v ? round(v[2] * 25) / 25 : -1;
        if (nx !== sx || ny !== sy || np !== p) { flush(c); at = c; sx = nx; sy = ny; p = np; } }
      flush(x1); }
    g.restore();
  }
  // ----- a shock wave as air really carries one: the world swims behind it, it has a hard bright lip, vapour and dust -----
  const EARTH = ENERGY.palette(['#4e4030', '#5c4b37', '#6a5740', '#776248', '#836d50', '#8f7858']), SUNLIT = ENERGY.palette(['#8f7858', '#a38d68', '#b8a37e', '#cab795', '#dac9a9', '#e9dcc0']);
  const VAPOUR = ENERGY.palette(['#aac6e4', '#bdd5ee', '#d0e3f6', '#e0eefb', '#eef7ff', '#ffffff']);
  const noise = (v) => { const i = floor(v), f = v - i; return rnd(i) + (rnd(i + 1) - rnd(i)) * f; };
  function wave(g, x, y, a, A, r, power, t, calm) {
    if (r < 20 || power <= 0) return; const thick = 70 * min(1, r / 140), wake = 190 * min(1, r / 200);
    if (!calm) snap(g);
    const pts = []; for (let i = 0; i <= 12; i++) { const b = a - A + 2 * A * i / 12; for (const rr of [r + 4, max(0, r - wake)]) pts.push([x + cos(b) * rr, y + sin(b) * rr]); }
    warp(g, min(...pts.map((p) => p[0])) - 6, min(...pts.map((p) => p[1])) - 6, max(...pts.map((p) => p[0])) + 6, max(...pts.map((p) => p[1])) + 6, (px, py) => {
      const dx = px - x, dy = py - y, d = hypot(dx, dy); if (d > r || d < r - wake) return null; const off = atan2(sin(atan2(dy, dx) - a), cos(atan2(dy, dx) - a)); if (abs(off) > A) return null;
      const side = cos(off / A * PI / 2) ** .7, w = thick * side + 2, u = (d - (r - w)) / w;
      if (u >= 0) { const k = sin(u * PI * .9) * 40 * power * side; return [-dx / d * k, -dy / d * k, (.04 + .44 * u ** 4) * power]; }
      // behind the front the air is still boiling
      const v = (d - (r - wake)) / (wake - w), k = v * v * 7 * power * side; if (k < 1) return null; return [sin(d * .13 - t * 34 + off * 9) * k, cos(d * .09 + t * 27 + off * 13) * k, 0]; }, !calm);
    // the lip: bright, uneven, a cold fringe outside it and a warm one within
    const was = g.globalAlpha, N = 40, at = (b, rr) => [x + cos(b) * rr, y + sin(b) * rr];
    const lip = (rr, col, w, al, seed) => { for (let i = 0; i < N; i++) { const b0 = a - A + 2 * A * i / N, b1 = a - A + 2 * A * (i + 1) / N, side = cos((i + .5 - N / 2) / N * PI), k = al * power * min(1, side * 1.6) * (.45 + .75 * noise(i * .4 + seed + t * 9)); if (k < .06) continue; g.globalAlpha = was * min(1, k); stroke(g, [at(b0, rr), at(b1, rr)], side > .75 ? w : 2, col); } };
    lip(r + 4, '#7fb8ff', 2, .8, 3); lip(r, '#ffffff', 4, 1.25, 11); lip(r - 4, '#fff0d8', 2, .7, 27); lip(r - thick * .62, '#e8f4ff', 2, .55, 41); lip(r - thick * 1.5, '#e8f4ff', 2, .25, 57);
    g.globalAlpha = was;
  }
  // dust with a body to it: a shaded underside, and the tops caught by the sun. list = [x, y, radius]
  function billow(g, list, t, a = 1) {
    if (!list.length) return; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, r] of list) { x0 = min(x0, x - r * 2); y0 = min(y0, y - r * 2); x1 = max(x1, x + r * 2); y1 = max(y1, y + r * 2); }
    const was = g.globalAlpha; g.globalAlpha = was * a;
    if (flare(g, x0, y0, x1, y1, t * .25)) { for (const [x, y, r] of list) ENERGY.blob(x, y, r * 1.1, r * .8, .8, 1.9); ENERGY.paint(g, EARTH); }
    if (flare(g, x0, y0, x1, y1, t * .25 + 7)) { for (const [x, y, r] of list) ENERGY.blob(x - r * .12, y - r * .28, r * .8, r * .42, .6, 2.2); ENERGY.paint(g, SUNLIT); }
    g.globalAlpha = was;
  }
  // a stone torn out of the ground: it spins, falls, hops once, and its shadow keeps to the floor
  function stone(g, x, y, vx, vy, up, age, z, seed, shade) {
    const G = 520, t1 = 2 * up / G, hop = age > t1, ta = hop ? age - t1 : age, u = hop ? up * .35 : up, h = max(0, u * ta - G / 2 * ta * ta), run = min(age, t1 * 1.35), X = x + vx * run, Y = y + vy * run;
    if (shade) { if (h > 3) poly(g, oval(X, Y + 3, z * .9, z * .45, 8), 'rgba(20,30,10,.35)', null); return; }
    const spin = seed + min(run, t1) * (9 + 7 * rnd(seed)), Q = [0, 1, 2, 3, 4].map((i) => { const b = spin + i / 5 * TAU, k = z * (.65 + .6 * rnd(seed + i + 2)); return [X + cos(b) * k, Y - h + sin(b) * k * .85]; });
    poly(g, Q, seed % 2 ? '#7d6a50' : '#8a7a62', '#2a2018'); if (z > 3) poly(g, [Q[3], Q[4], Q[0], [X, Y - h]], '#b7a583', null);
  }
  // a fine break in the air: one pixel of white and one of shadow
  function hair(g, x0, y0, a, len, seed, forks) {
    if (len < 8) return; const pts = [[x0, y0]]; let px = x0, py = y0, b = a;
    for (let i = 0; i < 5; i++) { b = a + (rnd(seed + i) - .5) * 1.5; px += cos(b) * len / 5; py += sin(b) * len / 5; pts.push([px, py]); if (forks && (i === 1 || i === 2)) hair(g, px, py, a + (i === 1 ? .85 : -.75), len * .45, seed + 13 * i, forks - 1); }
    stroke(g, pts.map(([u, v]) => [u + 2, v + 2]), 2, '#41679c'); stroke(g, pts, 2, '#f4fbff');
  }
  const bladeAt = (q, u) => { const f = cos(q.face) < 0 ? -1 : 1; return [q.x - f * (26 + 10 * u), q.y - HIP + 2]; };
  const gathering = {
    mura1charge: {
      dim: (e) => .18 * ramp(e.t, 0, .5),
      ground(g, e) { const q = e.q, u = ramp(e.t, .1, MOVES.mura1.wu); for (let i = 0; i < 7; i++) fissure(g, q.x, q.y + 6, i / 7 * TAU + .4, 46 * out(u) * (.6 + rnd(i)), 3, i * 19, false, .5); },
      over(g, e) {
        const q = e.q, u = ramp(e.t, 0, MOVES.mura1.wu), [bx, by] = bladeAt(q, u);
        for (let i = 0; i < 26; i++) { const x = q.x + (rnd(i + 5) - .5) * 130, y = q.y + 8 + (rnd(i + 6) - .5) * 50 - (i % 3 ? 0 : 6 * u); g.fillStyle = i % 2 ? '#8a7050' : '#c9b48c'; g.fillRect(round((x + (floor(e.t * 30 + i) % 2 ? 2 : -2)) / 2) * 2, round(y / 2) * 2, 2, 2); }
        if (u < .25) return; const k = out(ramp(u, .25, 1));
        if (!e.calm) snap(g); pane(g, rough(oval(bx, by, 34 * k, 30 * k, 16), 5, 3 + floor(e.t * 8)), 5, -3, .16, !e.calm);
        rings(g, bx, by, e.t, '#c8e4ff');
        for (let i = 0; i < 6; i++) crack(g, bx, by, i / 6 * TAU + .5, (30 + 26 * rnd(i)) * k, i * 31, 2, 1);
        for (let i = 0; i < 5; i++) chip(g, bx + cos(i * 1.7) * 44 * k, by + sin(i * 2.3) * 34 * k, 4 * k, i + e.t * 2, !e.calm);
      },
    },
    mura1: {
      dim: (e) => .3 * (1 - ramp(e.t, .7, 1.3)),
      flash: (e) => .3 * (1 - ramp(e.t, 0, .1)),
      ground(g, e) {
        const M = MOVES.mura1, t = e.t, r = front(t), fade = 1 - ramp(t, e.dur - .9, e.dur), A = M.spread;
        // the earth split under its path: a dark depth, and the far lip catching the light
        for (let i = 0; i < 5; i++) { const a = e.a + (i - 2) * A * .36, len = r * (.7 + .3 * rnd(i + 2)) - (i === 2 ? 0 : 36), w = (i === 2 ? 8 : 4) * fade; fissure(g, e.x + cos(e.a) * 18, e.y + 9, a, len, w + 1, i * 37, false, 1); fissure(g, e.x + cos(e.a) * 18, e.y + 6, a, len, w, i * 37, t < .35, 1); }
        // grass laid flat by the wind of it
        const was = g.globalAlpha;
        for (let i = 0; i < 70; i++) { const a = e.a + (rnd(i + 500) - .5) * 2 * A, d = 40 + rnd(i + 501) * (M.range - 40), age = t - (d - 70) / M.speed; if (age < 0 || age > 1.1) continue; const x = e.x + cos(a) * d, y = e.y + sin(a) * d + 6, len = 6 + 14 * rnd(i + 502); g.globalAlpha = was * .7 * (1 - age / 1.1); stroke(g, [[x, y], [x + cos(a) * len, y + sin(a) * len]], 2, i % 3 ? '#d6f0a8' : '#3f7a3a'); }
        g.globalAlpha = was;
      },
      over(g, e) {
        const M = MOVES.mura1, t = e.t, r = front(t), y = e.y - HIP * .5, x = e.x + cos(e.a) * 40, arrive = (M.range - 70) / M.speed, A = M.spread, die = ramp(t, arrive, arrive + .5), R = r + 90 * die, wx = e.x - cos(e.a) * 10, wy = y - sin(e.a) * 10;
        const born = (d) => t - (d - 70) / M.speed;
        // stones thrown up as the front passes, their shadows first
        const rocks = (shade) => { for (let i = 0; i < 46; i++) { const a = e.a + (rnd(i + 60) - .5) * 2 * A, d = 40 + rnd(i + 61) * (M.range - 40), age = born(d); if (age < 0 || age > 1.3) continue; const v = 50 + 110 * rnd(i + 64); stone(g, e.x + cos(a) * d, e.y + sin(a) * d + 8, cos(a) * v, sin(a) * v * .7, 90 + 150 * rnd(i + 62), age, (2 + 5 * rnd(i + 63) ** 2) * (1 - ramp(age, 1, 1.3)), i * 7 + 1, shade); } };
        rocks(true);
        // the wall of dust that rises along its foot and rolls on after it
        const back = [], fore = [];
        for (let j = 0; j < 4; j++) for (let i = 0; i <= 22; i++) { const n = j * 23 + i, a = e.a + (i / 22 - .5 + (rnd(n + 40) - .5) * .05) * 1.8 * A, d = 70 + (j + .25 * rnd(n + 41)) * (M.range - 80) / 3.6, age = born(d); if (age < 0 || age > 1.3 || (i < 1 || i > 21) && j % 2) continue;
          const roll = 34 * out(min(1, age / .8)), size = (10 + (8 + 2 * j) * out(min(1, age / .4)) * (.6 + .6 * rnd(n + 43))) * (1 - ramp(age, .5, 1.3)); if (size < 4) continue;
          const px = e.x + cos(a) * (d + roll - 14), py = e.y + sin(a) * (d + roll - 14) + 10 - 16 * age; (py < e.y ? back : fore).push([px, py, size]); }
        billow(g, back, t, .82); billow(g, fore, t, .82);
        rocks(false);
        if (die < 1) {
          wave(g, wx, wy, e.a, A * 1.1, R, 1 - die, t, e.calm);
          // vapour wrung out of the air just behind the lip
          if (!e.calm && R > 80 && flare(g, wx - R - 30, wy - R - 30, wx + R + 30, wy + R + 30, t)) { for (let i = 0; i < 46; i++) { const b = e.a + (rnd(i + 700) - .5) * 1.9 * A, rr = R - 16 - 44 * rnd(i + 701), size = (7 + 13 * rnd(i + 702)) * (1 - die); ENERGY.blob(wx + cos(b) * rr, wy + sin(b) * rr, size * (.8 + abs(sin(b))), size * (.8 + abs(cos(b))), .28 + .42 * rnd(i + 703), 1.9); } const was = g.globalAlpha; g.globalAlpha = was * .5 * (1 - die); ENERGY.paint(g, VAPOUR); g.globalAlpha = was; }
          // air dragged along with it
          const was = g.globalAlpha;
          for (let i = 0; i < 34; i++) { const b = e.a + (rnd(i + 800) - .5) * 2 * A, len = 16 + 40 * rnd(i + 801), rr = R - 30 - 110 * ((rnd(i + 802) + t * 2.4) % 1); if (rr - len < 30) continue; g.globalAlpha = was * .55 * (1 - die); stroke(g, [[wx + cos(b) * (rr - len), wy + sin(b) * (rr - len)], [wx + cos(b) * rr, wy + sin(b) * rr]], 2, '#eaf6ff'); }
          g.globalAlpha = was * (1 - die);
          // the air giving way along the lip
          for (let i = 0; i < 6; i++) { const b = e.a + (i - 2.5) * A * .38 + (rnd(i + floor(t * 16)) - .5) * .12, px = wx + cos(b) * (R - 2), py = wy + sin(b) * (R - 2), len = (34 + 34 * rnd(i + floor(t * 16))) * min(1, R / 150); hair(g, px, py, b + PI + (rnd(i) - .5), len, i * 61 + floor(t * 16) * 3, 1); hair(g, px, py, b + (rnd(i + 1) - .5), len * .5, i * 67 + 9 + floor(t * 16), 0); }
          g.globalAlpha = was;
        }
        // the path of the blade itself, a smear through the air that is gone in a blink
        if (t < .22) { const was = g.globalAlpha, k = ramp(t, 0, .22); g.globalAlpha = was * (1 - k); SWORDS.pix.crescent(g, e.x + cos(e.a) * 14, y - 4, e.a, 52 + 14 * k, 20 * (1 - k) + 3, '#ffffff', '#9ac4f0', 1.9, .85); g.globalAlpha = was; }
        if (t < .12) star(g, x, y, 34, '#ffffff', .4, '#9ac4f0');
        // on whoever it reaches: the air bulges round them, bursts, and the ground answers
        for (const n of e.on) { const q = t - n.at; if (q < 0 || q > .7) continue; const nx = n.x, ny = n.y - HIP, k = ramp(q, 0, .35), R2 = 14 + 52 * out(k), was = g.globalAlpha;
          if (q < .35) { if (!e.calm) { snap(g); warp(g, nx - R2, ny - R2 * .8, nx + R2, ny + R2 * .8, (px, py) => { const dx = px - nx, dy = (py - ny) / .8, d = hypot(dx, dy) || 1, u = (d - R2 * .35) / (R2 * .65); if (u < 0 || u > 1) return null; const s = sin(u * PI) * 20 * (1 - k); return [-dx / d * s, -dy / d * s * .8, .34 * u * u * u * (1 - k)]; }); }
            g.globalAlpha = was * (1 - k); stroke(g, [...oval(nx, ny, R2, R2 * .8, 24), [nx + R2, ny]], 2, '#ffffff');
            for (let i = 0; i < 11; i++) { const b = i / 11 * TAU + rnd(i), r0 = R2 * .5, r1 = R2 * (1.1 + .7 * rnd(i + 2)); stroke(g, [[nx + cos(b) * r0, ny + sin(b) * r0 * .8], [nx + cos(b) * r1, ny + sin(b) * r1 * .8]], 2, '#ffffff'); } g.globalAlpha = was; }
          if (q < .2) { for (let i = 0; i < 3; i++) hair(g, nx, ny, rnd(i + 4) * TAU, 30 + 20 * rnd(i), i * 71 + 5, 1); if (q < .09) star(g, nx, ny, 28, '#ffffff', .3, '#9ac4f0'); }
          billow(g, [-1, 1].flatMap((s) => [[nx + s * (12 + 40 * out(q / .7)), n.y + 6 - 8 * q, 15 * (1 - q / .7) + 3], [nx + s * (4 + 20 * out(q / .7)), n.y + 8, 12 * (1 - q / .7) + 2]]), t, .9);
          for (let i = 0; i < 8; i++) stone(g, nx, n.y + 6, (rnd(i + n.x) - .5) * 190, (rnd(i + n.y) - .5) * 80, 110 + 90 * rnd(i + 5), q, 2 + 3 * rnd(i + 9), i * 3 + 1, false); }
      },
    },

    // ---------- World's Collapse ----------
    mura2charge: {
      dim: (e) => .4 * ramp(e.t, 0, MOVES.mura2.wu * .8),
      ground(g, e) { const q = e.q, u = ramp(e.t, .6, MOVES.mura2.wu), r = out(u); for (let i = 0; i < 10; i++) fissure(g, q.x, q.y + 6, i / 10 * TAU + .2, 90 * r * (.6 + rnd(i + 8)), 4, i * 29, u > .7, .55);
        // the blow is coming: how far its first break will reach
        if (u > .2) { const cx = q.x + cos(q.face) * 34, cy = q.y + sin(q.face) * 24, R = MOVES.mura2.radius; for (let i = 0; i < 24; i += 2) stroke(g, SWORDS.pix.arc(cx, cy, R, R * .6, 0, i / 24 * TAU + e.t, (i + 1) / 24 * TAU + e.t), 2, '#dff0ff'); } },
      over(g, e) {
        const q = e.q, u = ramp(e.t, 0, MOVES.mura2.wu), f = cos(q.face) < 0 ? -1 : 1, up = ramp(u, .15, .7), bx = q.x - f * (28 * up), by = q.y - HIP - 6 - 52 * up;
        // the ground shivers and dust comes down
        for (let i = 0; i < 46; i++) { const x = q.x + (rnd(i + 5) - .5) * 440, y = q.y + (rnd(i + 6) - .5) * 220; g.fillStyle = i % 2 ? '#8a7050' : '#c9b48c'; g.fillRect(round((x + (floor(e.t * 34 + i) % 2 ? 2 : -2) * u) / 2) * 2, round((y - (i % 5 ? 0 : 14 * u * abs(sin(e.t * 7 + i)))) / 2) * 2, i % 7 ? 2 : 4, i % 7 ? 2 : 4); }
        for (let i = 0; i < 26; i++) { const k = (rnd(i + 70) + e.t * .7) % 1; if (rnd(i + 71) > u) continue; g.fillStyle = '#c9b48c'; g.fillRect(round((q.x + (rnd(i + 72) - .5) * 480) / 2) * 2, round((q.y - 190 + 190 * k) / 2) * 2, 2, 4); }
        if (u < .3) return; const k = out(ramp(u, .3, 1));
        if (!e.calm) snap(g); pane(g, rough(oval(bx, by, 62 * k, 54 * k, 18), 8, 3 + floor(e.t * 8)), 7, -5, .18, !e.calm);
        rings(g, bx, by, e.t * 1.3, '#c8e4ff', 4);
      },
    },
    mura2: {
      dim: (e) => .4 * (1 - ramp(e.t, 1.8, 3)),
      flash: (e) => max(.8 * (1 - ramp(e.t, 0, .16)), e.t > MOVES.mura2.stages[3].at ? .4 * (1 - ramp(e.t, 1.3, 1.45)) : 0),
      // the ground: crater, fissures that race outward stage by stage, slabs that rise and fall back
      ground(g, e) {
        const M = MOVES.mura2, t = e.t, x = e.x, y = e.y, fade = 1 - ramp(t, e.dur - .9, e.dur), S = M.stages;
        let reach = 0, was = 0; for (const s of S) { if (t < s.at) break; reach = was + (s.r - was) * out(ramp(t, s.at, s.at + .2)); was = s.r; }
        for (let i = 0; i < 12; i++) fissure(g, x, y, i / 12 * TAU + .2, reach * (.82 + .25 * rnd(i)), 10 * fade, i * 23, t < 2);
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, len = reach * (.82 + .25 * rnd(i)); for (const [f, turn, k] of [[.38, .55, 1], [.66, -.5, 2], [.86, .7, 3]]) { const d = len * f; if (d < 30 || rnd(i * 5 + k) < .2) continue; fissure(g, x + cos(a) * d, y + sin(a) * d * .6, a + turn * (i % 2 ? 1 : -1), min(70, len - d + 24), 4 * fade, i * 31 + k, false); } }
        // white light runs outwards through the cracks as each stage breaks
        S.forEach((s, k) => { const age = t - s.at; if (age < 0 || age > .45) return; const head = s.r * out(age / .45); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + .2, d0 = max(0, head - 50), d1 = min(head, reach * (.82 + .25 * rnd(i))); if (d1 <= d0) continue; const n = max(3, round(reach * (.82 + .25 * rnd(i)) / 30)), at = (d) => { const j = min(n - 1, floor(d / 30)), u = d / 30 - j, off = (m) => (m && m < n ? (rnd(i * 23 + m) - .5) * 24 : 0), o = off(j) * (1 - u) + off(j + 1) * u; return [x + cos(a) * d - sin(a) * o, y + (sin(a) * d + cos(a) * o) * .6]; }; stroke(g, [at(d0), at((d0 + d1) / 2), at(d1)], 4, '#ffffff'); } });
        // cross cracks between them, each stage adding its own
        S.slice(0, 3).forEach((s, k) => { if (t < s.at + .12) return; const R = s.r * .8, grown = ramp(t, s.at + .12, s.at + .34); for (let i = k; i < 12; i += 2) { const a0 = i / 12 * TAU + .2, a1 = a0 + TAU / 12 * grown; stroke(g, [[x + cos(a0) * R, y + sin(a0) * R * .6], [x + cos((a0 + a1) / 2) * R * 1.12, y + sin((a0 + a1) / 2) * R * .66], [x + cos(a1) * R, y + sin(a1) * R * .6]], fade > .5 ? 4 : 2, '#1c0f08'); } });
        poly(g, rough(oval(x, y, 48 * fade + 4, 29 * fade + 2, 16), 9, 2), '#1c0f08', '#a08660');
        const L = [];
        [[0, 6, 76], [1, 8, 146], [2, 10, 226]].forEach(([k, n, r]) => { const age = t - S[k].at - .05; if (age < 0) return; const rise = out(min(1, age / .22)), fall = ramp(t, 1.9 + k * .12, 2.3 + k * .12);
          for (let i = 0; i < n; i++) { const a = i / n * TAU + .45 + k * .3, rr = r + 24 * (rnd(i + k * 20) - .5), z = (15 + 13 * rnd(i + k * 31)) * rise * fade; L.push([x + cos(a) * rr, y + sin(a) * rr * .6 - (6 + 34 * rnd(i + k * 7)) * rise * (1 - fall * fall), z, (rnd(i + k * 13) - .5) * 14 * (1 - fall), i % 3 !== 0]); } });
        L.sort((u, v) => u[1] - v[1]).forEach((s) => slab(g, ...s));
      },
      over(g, e) {
        const M = MOVES.mura2, t = e.t, x = e.x, y = e.y, S = M.stages, fade = 1 - ramp(t, 1.8, 2.5);
        // the cloud along the floor, thicker with every stage
        const D = []; S.forEach((s, k) => { const age = t - s.at; if (age < 0 || age > 2.4) return; const n = 8 + k * 3; for (let i = 0; i < n; i++) { const a = i / n * TAU + k, rr = s.r * (.95 + .3 * out(min(1, age / .8))), size = (10 + 18 * out(min(1, age / .5)) * (.5 + rnd(i + k * 50))) * (1 - ramp(age, .7, 1.8)); if (size > 4) D.push([x + cos(a) * rr, y + sin(a) * rr * .6 - 14 * age, size, .44 - .12 * age]); } });
        if (t > S[3].at) { const age = t - S[3].at; for (let i = 0; i < 26; i++) D.push([x - 380 + i * 30, y + 170 - 26 * rnd(i) - 20 * out(min(1, age / .6)), (50 + 30 * rnd(i + 9)) * (1 - ramp(age, .8, 2)) + 2, .46]); }
        dust(g, D, t);
        // rocks thrown out of each rupture
        S.forEach((s, k) => { const age = t - s.at; if (age < 0 || age > 1.1) return; for (let i = 0; i < 34; i++) { const a = rnd(i + k * 90) * TAU, d = s.r * (.3 + .7 * rnd(i + k * 91)) + 70 * age, px = x + cos(a) * d, py = y + sin(a) * d * .6 - (170 + 140 * rnd(i + k * 92)) * age + 300 * age * age, z = 2 + (k === 3 ? 8 : 5) * rnd(i + k * 93); g.fillStyle = i % 3 ? '#6e5638' : i % 2 ? '#c9b48c' : '#4a3a26'; g.fillRect(round(px / 2) * 2, round(py / 2) * 2, round(z / 2) * 2, round(z / 2) * 2); } });
        // the circles of pressure
        S.forEach((s, k) => { const age = t - s.at, life = k === 3 ? .7 : .4; if (age < 0 || age > life) return; const r = s.r * (k === 3 ? .5 + .75 * out(age / life) : out(age / life)); if (!e.calm && k % 3 === 0) { snap(g); const n = 24; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, at = (a, rr) => [x + cos(a) * rr, y + sin(a) * rr * .6]; pane(g, [at(a0, r), at(a1, r), at(a1, r * .84), at(a0, r * .84)], round(cos((a0 + a1) / 2) * 5) * 2, round(sin((a0 + a1) / 2) * 3) * 2, .2 * (1 - age / life)); } }
          line(g, [...oval(x, y, r, r * .6, 48), [x + r, y]], age < life * .5 ? 4 : 2); });
        if (t < .14) poly(g, rough(oval(x, y - 8, 30, 18, 12), 15, 4), '#ffffff', '#3a5a8c');
      },
    },
  };

  MOVES.mura1.see = (W, q, S) => {
    const M = MOVES.mura1, at = { x: q.x, y: q.y, a: S.a };
    const on = W.enemies().filter((n) => n.alive !== false && hypot(n.x - q.x, n.y - q.y) <= M.range + 8 && inFan(at, n)).map((n) => ({ x: n.x, y: n.y, at: max(0, hypot(n.x - q.x, n.y - q.y) - 70) / M.speed }));
    if (S.near) { W.noise(.2, .3, 5200); W.tone(60, 1, 'sine', .3, -30); W.noise(.9, .3, 700); W.shake(10); for (const d of [.22, .45, .7]) W.later(d, () => { W.noise(.3, .16, 300); W.shake(5); }); }
    return { ...S, ...at, k: 'mura1', t: 0, on, dur: 2 };
  };
  MOVES.mura2.see = (W, q, S) => {
    if (S.near) { const boom = [[0, 14, 40], [.4, 8, 55], [.75, 9, 50], [1.3, 16, 34]]; for (const [at, sh, hz] of boom) W.later(at + .001, () => { W.tone(hz, 1.3, 'sine', .32, -16); W.noise(1, .3, at ? 500 : 2400); W.shake(sh); }); W.noise(.25, .3, 6000); }
    return { ...S, k: 'mura2', t: 0, x: q.x + cos(S.a) * 34, y: q.y + sin(S.a) * 24, dur: 3.8 };
  };

  SWORDS.add({
    moves: MOVES, by: { murakumogiri: ['mura1', 'mura2'] },
    casts: {
      // both hands, a wide stance, the long blade level behind him, then round in one pull of the hips
      mura1: [[0, {}], [.45, { r: [-6, 3], ang: 180, l: [0, 5], lean: -2, crouch: 4, wide: 10 }], [1, { r: [-9, 2], ang: 206, l: [-1, 4], lean: -5, crouch: 5, wide: 12 }], [1.12, { r: [4, 5], ang: 90, l: [-3, 5], lean: 3, crouch: 5, wide: 12 }], [1.28, { r: [13, 2], ang: -2, l: [2, 4], lean: 10, crouch: 4, wide: 12 }], [1.7, { r: [8, -3], ang: -48, l: [1, 2], lean: 7, crouch: 3, wide: 11 }], [2, { r: [6, 3], ang: 20, l: [0, 5], crouch: 1, wide: 7 }]],
      // weight to the back foot, slowly up over the head, and down into the ground
      mura2: [[0, {}], [.3, { r: [-2, 4], ang: 150, l: [1, 5], lean: -3, crouch: 4, wide: 10 }], [.75, { r: [0, -9], ang: -100, l: [1, -8], lean: -4, crouch: 2, wide: 11 }], [1, { r: [-3, -11], ang: -142, l: [-1, -10], lean: -7, crouch: 2, wide: 12 }], [1.1, { r: [13, 8], ang: 54, l: [8, 6], lean: 13, crouch: 9, wide: 13 }], [2, { r: [13, 9], ang: 58, l: [8, 7], lean: 12, crouch: 9, wide: 13 }], [2.6, { r: [7, 3], ang: -60, l: [1, 4], crouch: 1, wide: 7 }]],
    },
    draw: gathering,
  });
})();
