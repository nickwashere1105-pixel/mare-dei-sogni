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
    mura2: { name: "World's Collapse", m: 3.4, wu: 1.9, act: .2, rec: 1.5, stam: 85, stag: 140, knock: 220, cd: 50, radius: 180, ahead: 90, tone: [34, 22],
      // when after the blow, how far it reaches, and its share of the blow's harm, poise and throw
      stages: [{ at: 0, r: 180, m: 1, stag: 1, knock: 1, freeze: .2, shake: 22 }, { at: .4, r: 320, m: .45, stag: .45, knock: .4, freeze: .05, shake: 15 }, { at: .75, r: 440, m: .45, stag: .45, knock: .4, freeze: .05, shake: 15 }, { at: 1.3, r: 560, m: .9, stag: .9, knock: 1.5, freeze: .18, shake: 24 }] },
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
  // the field cut into great plates round the blow, neighbours sharing their corners and their broken edges
  const RAD = [58, 118, 192, 276, 372, 476, 590], K = 13, FLAT = .62;
  function plates(x, y) {
    const corner = (j, i) => { const n = (j * K + ((i % K) + K) % K), a = (i + (j % 2) * .5 + (rnd(n + 900) - .5) * .7) / K * TAU, r = RAD[j] * (1 + (rnd(n + 901) - .5) * .26); return [x + cos(a) * r, y + sin(a) * r * FLAT]; };
    // the break between two corners is never straight, and is the same seen from both sides
    const mid = (p, q, seed) => { const k = (rnd(seed) - .5) * .34; return [(p[0] + q[0]) / 2 - (q[1] - p[1]) * k, (p[1] + q[1]) / 2 + (q[0] - p[0]) * k]; };
    const out_ = [];
    for (let j = 0; j + 1 < RAD.length; j++) for (let i = 0; i < K; i++) { const a = corner(j, i), b = corner(j + 1, i), c = corner(j + 1, i + 1), d = corner(j, i + 1), id = j * K + i, left = j * K + (i % K), right = j * K + ((i + 1) % K);
      out_.push({ Q: [a, mid(a, b, left + 1200), b, mid(b, c, id + 1500 + K), c, mid(d, c, right + 1200), d, mid(a, d, id + 1500)], n: id, j, r: (RAD[j] + RAD[j + 1]) / 2 }); }
    return out_;
  }
  // one plate as it now lies: its torn sides going down into the dark, and on top the very ground that was there
  function plate(g, P, mx, my, up, thick, tx, ty, lit) {
    const cx = P.Q.reduce((v, p) => v + p[0], 0) / 8, cy = P.Q.reduce((v, p) => v + p[1], 0) / 8;
    const Q = P.Q.map(([u, v]) => [u + mx, v + my - up - ((u - cx) * tx + (v - cy) * ty)]);
    for (let i = 0; i < 8; i++) { const a = Q[i], b = Q[(i + 1) % 8]; let nx = b[1] - a[1], ny = a[0] - b[0]; const out2 = (a[0] + b[0]) / 2 - (cx + mx), oy2 = (a[1] + b[1]) / 2 - (cy + my - up); if (nx * out2 + ny * oy2 < 0) { nx = -nx; ny = -ny; } if (ny <= 0) continue;
      const side = nx / (hypot(nx, ny) || 1), rock = side > .45 ? '#8a6e4c' : side < -.45 ? '#3f2e1e' : '#614a31';
      poly(g, [a, b, [b[0], b[1] + thick], [a[0], a[1] + thick]], rock, '#1c0f08');
      if (thick > 16) stroke(g, [[a[0], a[1] + thick * .5], [b[0], b[1] + thick * (.45 + .2 * rnd(P.n + i))]], 2, side < -.45 ? '#2a1d12' : '#4a3723'); }
    blit(g, Q, -round(mx / 2) * 2, round(up / 2) * 2 - round(my / 2) * 2, lit);
    stroke(g, [...Q, Q[0]], 2, '#2a1a0c');
  }
  // copy the ground (as snapped) into a shape, from dx, dy away; lit > 0 paler, < 0 in shadow
  function blit(g, P, dx, dy, lit) {
    const m = g.getTransform(), Q = P.map(([x, y]) => [x + m.e, y + m.f]); let lo = 1e9, hi = -1e9; for (const q of Q) { lo = min(lo, q[1]); hi = max(hi, q[1]); }
    lo = max(0, floor(lo / 2) * 2); hi = min(g.canvas.height, hi); if (hi <= lo) return;
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = lit > 0 ? '#fff4cc' : '#0c1a06'; const was = g.globalAlpha, W = g.canvas.width;
    for (let r = lo; r < hi; r += 2) { const X = []; for (let i = 0; i < Q.length; i++) { const [x0, y0] = Q[i], [x1, y1] = Q[(i + 1) % Q.length]; if ((y0 <= r + 1) !== (y1 <= r + 1)) X.push(x0 + (x1 - x0) * (r + 1 - y0) / (y1 - y0)); } X.sort((u, v) => u - v);
      for (let i = 0; i + 1 < X.length; i += 2) { const l = max(0, round(X[i] / 2) * 2), w = min(W, round(X[i + 1] / 2) * 2) - l; if (w <= 0) continue; g.globalAlpha = was; g.drawImage(SNAP, max(0, min(W - w, l + dx)), max(0, min(g.canvas.height - 2, r + dy)), w, 2, l, r, w, 2); if (lit) { g.globalAlpha = was * abs(lit); g.fillRect(l, r, w, 2); } } }
    g.restore();
  }
  // how far the breaking has got, t seconds after the blow
  const broke = (t) => { let reach = 0, was = 0; for (const s of MOVES.mura2.stages) { if (t < s.at) break; reach = was + (s.r - was) * out(ramp(t, s.at, s.at + .24)); was = s.r; } return reach; };
  function collapse(g, e) {
    const t = e.t, x = e.x, y = e.y, reach = broke(t), heal = ramp(t, e.dur - 1.1, e.dur); if (reach < 30) return;
    snap(g);
    const when = (P) => { const b = MOVES.mura2.stages.find((s) => s.r >= P.r - 40) || MOVES.mura2.stages[3]; return b.at + .22 * min(1, P.r / b.r); };
    const L = plates(x, y).filter((P) => P.r - 40 < reach && t >= when(P));
    // the dark under the world, with light running deep in it
    const was = g.globalAlpha; g.globalAlpha = was * (1 - heal);
    for (const P of L) poly(g, P.Q, '#0d0805', '#0d0805');
    const hole = rough(oval(x, y, RAD[0] * 1.1, RAD[0] * 1.1 * FLAT, 16), 14, 2); poly(g, hole, '#0d0805', '#3a2616');
    const fire = 1 - ramp(t, 1.5, 2.6);
    if (fire > 0) { g.globalAlpha = was * fire; for (const P of L) if (P.n % 2 === 0) { stroke(g, P.Q.slice(0, 5), 6, '#3f78c8'); stroke(g, P.Q.slice(0, 5), 2, '#ffffff'); }
    }
    g.globalAlpha = was;
    // the plates, the far ones first
    const order = L.map((P) => { const cx = P.Q.reduce((v, p) => v + p[0], 0) / 8, cy = P.Q.reduce((v, p) => v + p[1], 0) / 8; return { P, cx, cy }; }).sort((a, b) => a.cy - b.cy);
    for (const { P, cx, cy } of order) {
      const born = MOVES.mura2.stages.find((s) => s.r >= P.r - 40) || MOVES.mura2.stages[3], age = t - when(P);
      const d = hypot(cx - x, (cy - y) / FLAT) || 1, ux = (cx - x) / d, uy = (cy - y) / d, n = P.n;
      // thrown high, comes down hard, and lies broken; every later stage jolts it again
      const jump = sin(min(1, age / .75) * PI) * (26 + 44 * rnd(n + 50)) * (P.j < 2 ? 1.2 : 1), rest = 4 + 20 * rnd(n + 51) * (rnd(n + 52) < .3 ? 1.9 : 1);
      let jolt = 0; for (const s of MOVES.mura2.stages) { const q = t - s.at; if (q > 0 && q < .3 && s.at > born.at) jolt = sin(q / .3 * PI) * 14 * rnd(n + 53); }
      const open = out(min(1, age / .18)) * (1 - heal), up = (jump + rest * min(1, age / .3) + jolt) * (1 - heal), gap = (3 + 13 * rnd(n + 54) + 8 * max(0, 1 - P.j / 3)) * open;
      const tx = (rnd(n + 55) - .5) * .34 * open - ux * .12 * open, ty = (rnd(n + 56) - .5) * .3 * open - uy * .1 * open;
      g.globalAlpha = was * (1 - heal * heal);
      plate(g, P, ux * gap, uy * gap * FLAT, up, (12 + 16 * rnd(n + 57)) * open + up * .5, tx, ty, (tx * .9 - ty * .5) * .7);
    }
    g.globalAlpha = was;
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
      dim: (e) => .36 * (1 - ramp(e.t, 2, 3.4)),
      flash: (e) => max(.8 * (1 - ramp(e.t, 0, .16)), e.t > MOVES.mura2.stages[3].at ? .4 * (1 - ramp(e.t, 1.3, 1.45)) : 0),
      // the ground: it breaks into great plates stage by stage, far out past the screen
      ground(g, e) { collapse(g, e); },
      over(g, e) {
        const M = MOVES.mura2, t = e.t, x = e.x, y = e.y, S = M.stages, fade = 0;
        // great banks of dust bursting up along the edge of each break
        const D = []; S.forEach((s, k) => { const age = t - s.at - .1; if (age < 0 || age > 1.9) return; const n = 12 + k * 5; for (let i = 0; i < n; i++) { const a = i / n * TAU + k * 1.3 + (rnd(i + k * 40) - .5) * .2, rr = s.r * (.9 + .24 * out(min(1, age / .9))) * (.93 + .16 * rnd(i + k * 41)), size = (10 + 22 * out(min(1, age / .45)) * (.55 + .7 * rnd(i + k * 50))) * (1 - ramp(age, .7, 1.9)); if (size > 5) D.push([x + cos(a) * rr, y + sin(a) * rr * FLAT - 26 * age, size]); } });
        if (t > S[3].at) { const age = t - S[3].at; for (let i = 0; i < 22; i++) D.push([x - 390 + i * 37, y + 180 - 30 * rnd(i) - 40 * out(min(1, age / .7)), (60 + 36 * rnd(i + 9)) * (1 - ramp(age, .9, 2.4)) + 2]); }
        billow(g, D, t, .68);
        // boulders torn loose by each rupture
        for (const shade of [true, false]) S.forEach((s, k) => { const age = t - s.at; if (age < 0 || age > 1.7) return; for (let i = 0; i < 22; i++) { const n = i + k * 90, a = rnd(n) * TAU, d = s.r * (.2 + .7 * rnd(n + 1)), v = 40 + 90 * rnd(n + 2); stone(g, x + cos(a) * d, y + sin(a) * d * FLAT, cos(a) * v, sin(a) * v * FLAT, 190 + 230 * rnd(n + 3), age, (3 + (k === 3 ? 12 : 8) * rnd(n + 4) ** 2) * (1 - ramp(age, 1.35, 1.7)), n * 3 + 1, shade); } });
        // the circles of pressure
        S.forEach((s, k) => { const age = t - s.at, life = k === 3 ? .8 : .45; if (age < 0 || age > life) return; const r = s.r * (k === 3 ? .5 + .75 * out(age / life) : out(age / life)); if (!e.calm && k % 3 === 0) { snap(g); const n = 24; for (let i = 0; i < n; i++) { const a0 = i / n * TAU, a1 = (i + 1) / n * TAU, at = (a, rr) => [x + cos(a) * rr, y + sin(a) * rr * .6]; pane(g, [at(a0, r), at(a1, r), at(a1, r * .84), at(a0, r * .84)], round(cos((a0 + a1) / 2) * 5) * 2, round(sin((a0 + a1) / 2) * 3) * 2, .2 * (1 - age / life)); } }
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
    return { ...S, k: 'mura2', t: 0, x: q.x + cos(S.a) * 34, y: q.y + sin(S.a) * 24, dur: 4.6 };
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

// Durandal, Cavendish's saber. Blue Bird (F): a dash that leaves one long blue trail with the cut at its end.
// Round Table (Y): a whirl that climbs round the swordsman. Both looks picked by Nick.
(() => {
  const { cos, sin, min, max, abs, hypot, atan2, PI } = Math, TAU = PI * 2;
  const { poly, stroke, ramp, out, HIP } = SWORDS.pix;
  ITEMS.add([{ id: 'durandal', name: 'Durandal', cat: 'weapon', base: 'cutlass', kind: 'cutlass', cls: 'Sword', dmg: 154, speed: 'Fast', stam: 18, weight: 4.2, scale: { str: 'C', dex: 'A', tec: 'B' }, rarity: 'legendary',
    desc: 'The saber of Cavendish, captain of the Beautiful Pirates. Light, golden-hilted and very quick.', upgrade: 0, skill: { name: 'Blue Bird' }, skill2: 'Round Table' }]);

  const MOVES = {
    dur1: { name: 'Blue Bird', m: 3, wu: .34, act: .16, rec: .5, stam: 32, stag: 70, knock: 120, cd: 8, dash: 200, half: 30, tone: [240, 620] },
    // three cuts as the whirl climbs; the last one throws
    dur2: { name: 'Round Table', m: 1.7, wu: .55, act: .7, rec: .6, stam: 52, stag: 55, knock: 220, cd: 18, radius: 108, gap: .24, tone: [110, 480] },
  };

  // how far the dash carries: up to the first wall or thing that stands
  const reach = (W, x, y, a, far) => { let d = 0; while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; } return d; };
  const onPath = (S, e) => { const dx = e.x - S.x, dy = e.y - S.y, c = cos(S.a), s = sin(S.a), along = max(-4, min(S.d + 34, dx * c + dy * s)); return hypot(dx - c * along, dy - s * along) < MOVES.dur1.half + (e.r || 8); };

  MOVES.dur1.tick = (p, mv, dt, W) => {
    const M = MOVES.dur1; if (p.t < mv.wu) return;
    if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
    const G = mv.go; if (G.t >= 1) return;
    G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
    if (G.t < 1) return;
    let n = 0; for (const e of W.targets()) if (onPath(G, e)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; }
    if (n) { W.freeze(.12); W.shake(9); }
  };
  MOVES.dur2.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const M = MOVES.dur2, x = p.x, y = p.y;
    for (let k = 0; k < 3; k++) SWORDS.after(.08 + k * M.gap, (W) => {
      if (p.state === 'dead') return; let n = 0;
      for (const e of W.targets()) if (hypot(e.x - x, e.y - y) < M.radius + (e.r || 8) && W.clear(x, y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill', knock: k < 2 ? 30 : M.knock }, atan2(e.y - y, e.x - x)); n++; }
      if (n) { W.freeze(k < 2 ? .05 : .14); W.shake(k < 2 ? 5 : 11); }
    });
  };

  // ================= pictures =================
  const BLUE = ENERGY.palette(['#081a3a', '#123a86', '#2a6ad8', '#6cb4ff', '#c4e8ff', '#ffffff']);
  const open = (g, x0, y0, x1, y1, t) => { const m = g.getTransform(); return ENERGY.field([-m.e, -m.f], x0, y0, x1, y1, t); };
  // one ribbon of light along a bent path, u from `from` to `to`, hottest at its head, with a white core
  function ribbon(g, path, from, to, w0, w1, t) {
    if (to - from < .02) return; let len = 0, was = path(from); for (let i = 1; i <= 24; i++) { const q = path(from + (to - from) * i / 24); len += hypot(q[0] - was[0], q[1] - was[1]); was = q; }
    const N = max(30, Math.ceil(len / 4)), P = []; for (let i = 0; i <= N; i++) { const u = from + (to - from) * i / N; P.push([...path(u), i / N]); }
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y); }
    const pad = max(w0, w1) * 3; if (!open(g, x0 - pad, y0 - pad, x1 + pad, y1 + pad, t)) return;
    for (const [x, y, k] of P) { const w = w0 + (w1 - w0) * k; if (w < 1) continue; ENERGY.blob(x, y, w * 2.2, w * 1.7, .34 + .22 * k, 1.6); ENERGY.blob(x, y, w * 1.45, w * 1.2, .55 + .35 * k, .8); if (k > .4) ENERGY.blob(x, y, w * .85, w * .7, .7 + .4 * k, .3); }
    ENERGY.paint(g, BLUE);
    const core = P.filter((q) => q[2] > .55).filter((q, i) => i % 3 === 0); if (core.length > 1 && w1 > 6) stroke(g, core, 2, '#ffffff');
  }

  const bird = {
    dur1charge: { over(g, e) { const q = e.q, k = ramp(e.t, 0, MOVES.dur1.wu), bx = q.x - cos(q.face) * 14, by = q.y - HIP + 2 - sin(q.face) * 10;
      if (open(g, bx - 30, by - 30, bx + 30, by + 30, e.t)) { ENERGY.blob(bx, by, 4 + 9 * k, 3 + 7 * k, .5 + .5 * k, 1); ENERGY.paint(g, BLUE); } } },
    dur1: {
      dim: (e) => .34 * (1 - ramp(e.t, .45, .85)),
      over(g, e) {
        const M = MOVES.dur1, t = e.t, head = out(ramp(t, 0, M.act)), tail = ramp(t, .34, .82), thin = 1 - ramp(t, .4, .86), c = cos(e.a), s = sin(e.a), flip = c < 0 ? -1 : 1;
        const at = (along, side) => [e.x + c * along - s * side * flip, e.y - HIP + 4 + s * along + c * side * flip];
        const path = (u) => at((e.d + 24) * u, -30 * sin(u * PI * 1.5) * (1 - u * .5) * min(1, e.d / 120));
        ribbon(g, path, tail * .96, head, 2, 15 * thin, t);
        // the cut at the end of it
        const k = t - M.act * .8; if (k < 0 || k > .42) return; const open_ = out(ramp(k, 0, .08)), fade = 1 - ramp(k, .18, .42), A = [], B = [];
        for (let i = 0; i <= 30; i++) { const u = i / 30, th = (u - .5) * 2.6 * open_, w = sin(u * PI) * 16 * fade;
          A.push(at(e.d - 6 + cos(th) * 36, sin(th) * 62)); B.push(at(e.d - 6 + cos(th) * (36 - w), sin(th) * (62 - w))); }
        if (fade > .3) poly(g, [...A, ...B.reverse()], '#ffffff', '#123a86');
      },
    },
    dur2charge: { dim: (e) => .2 * ramp(e.t, 0, MOVES.dur2.wu), over(g, e) { const q = e.q, k = ramp(e.t, 0, MOVES.dur2.wu);
      ribbon(g, (u) => [q.x + cos(u * TAU * .7 + e.t * 9) * 34, q.y - 4 + sin(u * TAU * .7 + e.t * 9) * 14], 1 - k, 1, 1, 6 * k, e.t); } },
    dur2: {
      dim: (e) => .2 + .16 * ramp(e.t, 0, .15) - .36 * ramp(e.t, .8, 1.2),
      over(g, e) {
        // one spiral: it starts wide round the feet and climbs, narrowing, then lets go from below
        const t = e.t, M = MOVES.dur2, head = out(ramp(t, 0, M.gap * 3 + .1)) * .7 + ramp(t, 0, M.gap * 3 + .1) * .3, tail = ramp(t, .6, 1.2), thin = 1 - ramp(t, .85, 1.22), spin = t * 5;
        const path = (u) => { const a = u * TAU * 2.75 + spin, r = M.radius + 6 - 56 * u; return [e.x + cos(a) * r, e.y + 4 - 100 * u + sin(a) * r * .42]; };
        ribbon(g, path, tail, max(tail, head), 3, 14 * thin, t);
      },
    },
  };

  const see = (W, q, S, k, extra) => ({ ...S, k, t: 0, ...extra });
  MOVES.dur1.see = (W, q, S) => {
    const M = MOVES.dur1, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(S.a) * M.dash * gone, y = q.y - sin(S.a) * M.dash * gone;
    if (S.near) { W.noise(.22, .22, 5200); W.tone(1700, .2, 'sine', .09, -900); W.shake(4); W.later(M.act, () => { W.noise(.3, .22, 3800); W.tone(95, .4, 'sawtooth', .11, -40); W.shake(8); }); }
    return see(W, q, S, 'dur1', { x, y, d: q === W.player ? reach(W, q.x, q.y, S.a, M.dash) : M.dash, dur: .9 });
  };
  MOVES.dur2.see = (W, q, S) => {
    const M = MOVES.dur2;
    if (S.near) for (let k = 0; k < 3; k++) W.later(.01 + k * M.gap, () => { W.noise(.28, .22, 2400 + k * 900); W.tone(330 + k * 130, .3, 'sawtooth', .08, 260); W.shake(k < 2 ? 4 : 9); });
    return see(W, q, S, 'dur2', { x: q.x, y: q.y, dur: 1.24 });
  };

  SWORDS.add({
    moves: MOVES, by: { durandal: ['dur1', 'dur2'] },
    casts: {
      // the blade drawn back low, then carried out ahead through the dash and held there a moment
      dur1: [[0, {}], [.5, { r: [-5, 5], ang: 170, l: [2, 3], lean: -2, crouch: 4, wide: 8 }], [1, { r: [-7, 4], ang: 186, l: [3, 3], lean: 2, crouch: 6, wide: 10 }], [1.3, { r: [13, 2], ang: -4, l: [-6, 5], lean: 11, crouch: 4, wide: 11 }], [2.2, { r: [12, 0], ang: -40, l: [-6, 4], lean: 7, crouch: 3, wide: 9 }], [3, {}]],
      // low, then three turns of the arm on the way up
      dur2: [[0, {}], [.7, { r: [-5, 6], ang: 180, l: [2, 4], crouch: 6, wide: 10 }], [1, { r: [-6, 6], ang: 190, l: [3, 4], crouch: 7, wide: 11 }], [1.17, { r: [11, 3], ang: 20, l: [-4, 4], crouch: 5, wide: 10 }], [1.33, { r: [-8, 1], ang: -180, l: [4, 4], crouch: 4, wide: 9 }], [1.5, { r: [11, 0], ang: -360, l: [-4, 3], crouch: 3, wide: 9 }], [1.67, { r: [-8, -3], ang: -540, l: [4, 2], crouch: 2, wide: 8 }], [1.85, { r: [6, -10], ang: -640, l: [-2, 2], crouch: 0, wide: 8 }], [2.4, { r: [6, -10], ang: -645, l: [-2, 2], wide: 7 }], [3, { r: [6, 3], ang: -700, l: [0, 5] }]],
    },
    draw: bird,
  });
})();

// Napoleon, Big Mom's sword. Ikoku (F): a cannon blast of force straight ahead, a ring at its front.
// Maser Saber (Y): the blade grown into lightning, swept half round. Both looks picked by Nick.
(() => {
  const { cos, sin, min, max, floor, hypot, atan2, PI } = Math, TAU = PI * 2;
  const { stroke, ramp, out, HIP } = SWORDS.pix;
  ITEMS.add([{ id: 'napoleon', name: 'Napoleon', cat: 'weapon', base: 'cutlass', kind: 'cutlass', cls: 'Sword', dmg: 174, speed: 'Slow', stam: 26, weight: 8.5, scale: { str: 'S', dex: 'D' }, rarity: 'legendary',
    desc: "The living bicorne of Big Mom, which turns into a great sword in her hand.", upgrade: 0, skill: { name: 'Ikoku' }, skill2: 'Maser Saber' }]);

  const MOVES = {
    nap1: { name: 'Ikoku', m: 4.2, wu: .8, act: .14, rec: .75, stam: 48, stag: 120, knock: 270, cd: 13, range: 420, speed: 1100, half: 44, ahead: 150, tone: [44, 60] },
    nap2: { name: 'Maser Saber', m: 5, wu: 1, act: .34, rec: .8, stam: 66, stag: 150, knock: 240, cd: 26, range: 200, spread: 1.95, sweep: .3, ahead: 80, tone: [180, 900] },
  };
  // where the blade points, k of the way through the sweep; it goes over the top first, whichever way the pirate faces
  const bladeAt = (a, k) => a + (cos(a) < 0 ? -1 : 1) * MOVES.nap2.spread * (2 * k - 1);
  MOVES.nap2.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const M = MOVES.nap2, x = p.x, y = p.y, a = p.face, side = cos(a) < 0 ? -1 : 1, struck = new Set();
    for (let k = 1; k <= 8; k++) SWORDS.after(M.sweep * k / 8, (W) => {
      if (p.state === 'dead') return; let n = 0;
      for (const e of W.targets()) { if (struck.has(e)) continue; const dx = e.x - x, dy = (e.y - y) / .65, d = hypot(dx, dy); if (d > M.range + (e.r || 8)) continue;
        const off = atan2(sin(atan2(dy, dx) - a), cos(atan2(dy, dx) - a)) * side; if (d > 30 && (off < -M.spread - .15 || off > -M.spread + 2 * M.spread * k / 8 + .15)) continue;
        if (!W.clear(x, y, e.x, e.y)) continue; struck.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; }
      if (n) { W.freeze(.1); W.shake(11); }
    });
  };
  const clearTo = (W, x, y, a, far) => { let d = 0; while (d < far) { const n = min(far, d + 8); if (!W.clear(x, y, x + cos(a) * n, y + sin(a) * n)) break; d = n; } return d; };
  MOVES.nap1.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const M = MOVES.nap1, x = p.x, y = p.y, a = p.face, struck = new Set();
    for (let k = 0; k <= 9; k++) SWORDS.after(k * .045, (W) => {
      if (p.state === 'dead') return; const d = min(clearTo(W, x, y, a, M.range), k * .045 * M.speed + 60); let n = 0;
      for (const e of W.targets()) { if (struck.has(e)) continue; const dx = e.x - x, dy = e.y - y, along = max(0, min(d, dx * cos(a) + dy * sin(a))); if (hypot(dx - cos(a) * along, dy - sin(a) * along) < M.half + (e.r || 8)) { struck.add(e); W.damage(e, { ...mv, type: 'skill' }, a); n++; } }
      if (n) { W.freeze(.12); W.shake(11); }
    });
  };

  const PINK = ENERGY.palette(['#2a0624', '#6a1050', '#b8246e', '#f0568c', '#ffb4c8', '#ffffff']);
  const open = (g, x0, y0, x1, y1, t) => { const m = g.getTransform(); return ENERGY.field([-m.e, -m.f], x0, y0, x1, y1, t); };
  const heat = (x, y, w, k) => { ENERGY.blob(x, y, w * 1.9, w * 1.6, .34 + .22 * k, 1.6); ENERGY.blob(x, y, w * 1.3, w * 1.1, .55 + .35 * k, .8); ENERGY.blob(x, y, w * .75, w * .62, .72 + .35 * k, .3); };

  const GOLD = ENERGY.palette(['#2a1404', '#7a3a06', '#c87808', '#f4c020', '#ffee90', '#ffffff']);
  const noise = (i) => { const v = Math.sin(i * 91.7) * 43758.5; return v - Math.floor(v); };
  // a bolt from a to b that keeps both ends, re-forked many times a second
  function bolt(g, x0, y0, x1, y1, seed, w, amp) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 8) return; const n = max(3, Math.round(L / 18)), P = [];
    for (let i = 0; i <= n; i++) { const u = i / n, j = i && i < n ? (noise(seed + i) - .5) * amp : 0; P.push([x0 + (x1 - x0) * u - (y1 - y0) / L * j, y0 + (y1 - y0) * u + (x1 - x0) / L * j]); }
    stroke(g, P, w + 2, '#a85c06'); stroke(g, P, w, '#ffffff');
  }
  // the hand, and a point `far` along the blade's direction, lying on the ground's slant
  const hand = (x, y) => [x, y - HIP + 2], tip = (x, y, a, far) => [x + cos(a) * far, y - HIP + 2 + sin(a) * far * .65];
  // the blade of lightning itself, from the hand out
  function saber(g, x, y, a, far, w, t) {
    const [x0, y0] = hand(x, y), [x1, y1] = tip(x, y, a, far), pad = w * 3 + 10;
    if (open(g, min(x0, x1) - pad, min(y0, y1) - pad, max(x0, x1) + pad, max(y0, y1) + pad, t)) { const N = max(8, Math.ceil(far / 5)); for (let i = 0; i <= N; i++) { const u = i / N, [px, py] = tip(x, y, a, far * u); heat(px, py, max(1, w * (.35 + .65 * min(1, u * 2.5)) * (u > .85 ? (1 - u) / .15 * .7 + .3 : 1)), .5 + .5 * u); } ENERGY.paint(g, GOLD); }
    const seed = Math.floor(t * 18) * 13; stroke(g, [[x0, y0], tip(x, y, a, far * .9)], max(2, Math.round(w / 5) * 2), '#ffffff');
    bolt(g, x0, y0, x1, y1, seed, 2, w * 2.2); bolt(g, x0, y0, ...tip(x, y, a, far * .7), seed + 40, 2, w * 1.6);
  }

  const cannon = {
    // lightning runs up the blade until it is many times its length
    nap2charge: {
      dim: (e) => .34 * ramp(e.t, 0, MOVES.nap2.wu),
      over(g, e) { const M = MOVES.nap2, q = e.q, k = ramp(e.t, 0, M.wu); saber(g, q.x, q.y, bladeAt(q.face, 0), 30 + (M.range - 30) * out(ramp(e.t, M.wu * .25, M.wu)), 5 + 11 * k, e.t); },
    },
    nap2: {
      dim: (e) => .36 * (1 - ramp(e.t, .55, 1.05)),
      flash: (e) => (e.calm ? 0 : .4 * (1 - ramp(e.t, 0, .1))),
      over(g, e) {
        const M = MOVES.nap2, t = e.t, head = out(ramp(t, 0, M.sweep)), tail = ramp(t, M.sweep * .7, .85), fade = 1 - ramp(t, .5, .95);
        // the wake it leaves, one with the blade at its head
        if (head - tail > .02) { const N = 110, P = []; for (let i = 0; i <= N; i++) { const k = tail + (head - tail) * i / N; P.push(tip(e.x, e.y, bladeAt(e.a, k), M.range - 18)); }
          let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [px, py] of P) { x0 = min(x0, px); y0 = min(y0, py); x1 = max(x1, px); y1 = max(y1, py); }
          if (open(g, x0 - 80, y0 - 80, x1 + 80, y1 + 80, t)) { P.forEach(([px, py], i) => { const k = i / N, w = (3 + 23 * k) * (.35 + .65 * fade); heat(px, py, w, k); }); ENERGY.paint(g, GOLD); }
          if (fade > .2) stroke(g, P.slice(floor(N * .4)).filter((q, i) => i % 4 === 0), max(2, Math.round(4 * fade) * 2), '#ffffff'); }
        if (fade > .15) saber(g, e.x, e.y, bladeAt(e.a, head), M.range * (t < .5 ? 1 : fade), 16 * fade, t);
      },
    },
    // the force gathering on the blade, drawn in from all round
    nap1charge: {
      dim: (e) => .3 * ramp(e.t, 0, MOVES.nap1.wu),
      over(g, e) {
        const q = e.q, k = ramp(e.t, 0, MOVES.nap1.wu), x = q.x + cos(q.face) * 14, y = q.y - HIP + 2 + sin(q.face) * 10, r = 5 + 17 * k;
        if (open(g, x - 70, y - 70, x + 70, y + 70, e.t)) { heat(x, y, r, k); ENERGY.paint(g, PINK); }
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .3, u = (e.t * 2.4 + i * .37) % 1, far = 62 * (1 - u) + r, near_ = max(r, far - 18 * k); stroke(g, [[x + cos(a) * far, y + sin(a) * far * .8], [x + cos(a) * near_, y + sin(a) * near_ * .8]], 2, '#ffb4c8'); }
      },
    },
    nap1: {
      dim: (e) => .36 * (1 - ramp(e.t, .55, 1)),
      flash: (e) => (e.calm ? 0 : .5 * (1 - ramp(e.t, 0, .12))),
      over(g, e) {
        const M = MOVES.nap1, t = e.t, d = min(e.d, t * M.speed + 40), tail = out(ramp(t, .5, .95)) * d, thin = (1 - ramp(t, .55, 1)) * (.75 + .25 * out(ramp(t, 0, .1))), c = cos(e.a), s = sin(e.a);
        if (thin <= .04) return;
        const at = (along, side) => [e.x + c * along - s * side, e.y - HIP + 2 + s * along + c * side];
        const P = [at(tail, 0), at(d, 0)], pad = 120, x0 = min(P[0][0], P[1][0]) - pad, x1 = max(P[0][0], P[1][0]) + pad, y0 = min(P[0][1], P[1][1]) - pad, y1 = max(P[0][1], P[1][1]) + pad;
        if (!open(g, x0, y0, x1, y1, t)) return;
        for (let l = tail; l <= d; l += 5) { const k = d > tail ? (l - tail) / (d - tail) : 1, w = (9 + 25 * min(1, (l - tail) / 150)) * thin; heat(...at(l, 0), w, .4 + .6 * k); }
        // the ring at its front, one with the beam
        const R = (30 + 34 * out(ramp(t, 0, .35))) * (.6 + .4 * thin);
        for (let i = 0; i < 70; i++) { const b = i / 70 * TAU, [px, py] = at(d - 8 + cos(b) * R * .24, sin(b) * R); heat(px, py, 8.5 * thin, .8); }
        ENERGY.paint(g, PINK);
        const w = max(2, Math.round(7 * thin) * 2); stroke(g, [at(tail + 14, 0), at(d, 0)], w, '#ffffff');
      },
    },
  };

  MOVES.nap1.see = (W, q, S) => {
    const M = MOVES.nap1;
    if (S.near) { W.noise(.3, .3, 5200); W.tone(48, 1, 'sine', .32, -22); W.tone(900, .5, 'sawtooth', .09, -700); W.noise(.9, .3, 800); W.shake(12); W.later(.2, () => W.shake(7)); }
    return { ...S, k: 'nap1', t: 0, d: clearTo(W, q.x, q.y, S.a, M.range), dur: 1.05 };
  };

  MOVES.nap2.see = (W, q, S) => {
    if (S.near) { W.noise(.25, .3, 6500); W.tone(1500, .35, 'sawtooth', .12, -1200); W.tone(55, 1, 'square', .2, -28); W.noise(.8, .3, 900); W.shake(13); W.later(.15, () => { W.noise(.4, .24, 3200); W.shake(8); }); }
    return { ...S, k: 'nap2', t: 0, dur: 1.05 };
  };

  SWORDS.add({
    moves: MOVES, by: { napoleon: ['nap1', 'nap2'] },
    casts: {
      // both hands, the great blade drawn right back, then driven forward and held against the blast
      // swung back over the shoulder, then round the front in one go
      nap2: [[0, {}], [.4, { r: [-3, -4], ang: -140, l: [0, -3], lean: -4, crouch: 3, wide: 10 }], [1, { r: [-6, -7], ang: -150, l: [-2, -6], lean: -7, crouch: 3, wide: 12 }], [1.35, { r: [6, -6], ang: -70, l: [3, -4], lean: 2, crouch: 4, wide: 12 }], [1.65, { r: [13, 3], ang: 25, l: [8, 4], lean: 11, crouch: 7, wide: 13 }], [2, { r: [8, 7], ang: 80, l: [4, 6], lean: 11, crouch: 7, wide: 13 }], [2.6, { r: [8, 7], ang: 82, l: [4, 6], lean: 10, crouch: 6, wide: 12 }], [3, { r: [6, 3], ang: 20, l: [0, 5] }]],
      nap1: [[0, {}], [.4, { r: [-4, 2], ang: 160, l: [0, 3], lean: -3, crouch: 4, wide: 10 }], [1, { r: [-8, 1], ang: 188, l: [-2, 2], lean: -6, crouch: 6, wide: 12 }], [1.2, { r: [13, 1], ang: 0, l: [8, 3], lean: 10, crouch: 6, wide: 13 }], [2.3, { r: [12, 1], ang: -4, l: [7, 3], lean: 7, crouch: 5, wide: 12 }], [3, { r: [6, 3], ang: 20, l: [0, 5] }]],
    },
    draw: cannon,
  });
})();

// Shigure, Tashigi's sword. Kiri Shigure (F): a fan of seven thin cuts, like a passing rain.
// Rain Guard (Y): a curtain of falling cuts in front that throws back whoever comes. Both looks picked by Nick.
(() => {
  const { cos, sin, min, max, floor, ceil, hypot, atan2, PI } = Math;
  const { stroke, ramp, out, HIP } = SWORDS.pix;
  ITEMS.add([{ id: 'shigure', name: 'Shigure', cat: 'weapon', base: 'katana', kind: 'katana', cls: 'Sword', dmg: 146, speed: 'Fast', stam: 17, weight: 3.6, scale: { str: 'C', dex: 'A', tec: 'B' }, rarity: 'epic',
    desc: "Tashigi's sword, one of the Great Grade blades. Its name means a passing autumn rain.", upgrade: 0, skill: { name: 'Kiri Shigure' }, skill2: 'Rain Guard' }]);

  const MOVES = {
    kiri1: { name: 'Kiri Shigure', m: 2.7, wu: .34, act: .3, rec: .42, stam: 30, stag: 55, knock: 90, cd: 7, range: 190, spread: .62, ahead: 70, tone: [520, 900] },
    rain2: { name: 'Rain Guard', m: .9, wu: .42, act: .2, rec: .4, stam: 44, stag: 50, knock: 210, cd: 16, radius: 105, spread: 1.25, pulse: .45, ahead: 50, tone: [300, 700] },
  };
  const inFan = (S, e) => { const dx = e.x - S.x, dy = e.y - S.y, d = hypot(dx, dy), off = atan2(sin(atan2(dy, dx) - S.a), cos(atan2(dy, dx) - S.a)); return d < MOVES.kiri1.range + (e.r || 8) && (d < 26 || Math.abs(off) < MOVES.kiri1.spread + (e.r || 8) / max(d, 1)); };
  // two quick showers: the second takes the harm that is left
  MOVES.kiri1.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const S = { x: p.x, y: p.y, a: p.face };
    for (let k = 0; k < 2; k++) SWORDS.after(.06 + k * .16, (W) => {
      if (p.state === 'dead') return; let n = 0;
      for (const e of W.targets()) if (inFan(S, e) && W.clear(S.x, S.y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill', m: mv.m * .5, stag: mv.stag * .5, knock: k ? mv.knock : 20 }, atan2(e.y - S.y, e.x - S.x)); n++; }
      if (n) { W.freeze(.05); W.shake(k ? 7 : 4); }
    });
  };

  // the curtain stands where it was raised and beats three times, throwing back whoever is at it
  MOVES.rain2.tick = (p, mv) => {
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const M = MOVES.rain2, x = p.x, y = p.y, a = p.face;
    for (let k = 0; k < 3; k++) SWORDS.after(.08 + k * M.pulse, (W) => {
      if (p.state === 'dead') return; let n = 0;
      for (const e of W.targets()) { const dx = e.x - x, dy = e.y - y, d = hypot(dx, dy), off = atan2(sin(atan2(dy, dx) - a), cos(atan2(dy, dx) - a));
        if (d < M.radius + 24 + (e.r || 8) && (d < 26 || Math.abs(off) < M.spread + (e.r || 8) / max(d, 1)) && W.clear(x, y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill' }, atan2(dy, dx)); n++; } }
      if (n) { W.freeze(.05); W.shake(5); }
    });
  };

  const MIST = ENERGY.palette(['#0c2030', '#1c5068', '#3c8ca0', '#78c8d0', '#c8f0f0', '#ffffff']);
  const open = (g, x0, y0, x1, y1, t) => { const m = g.getTransform(); return ENERGY.field([-m.e, -m.f], x0, y0, x1, y1, t); };
  const noise = (i) => { const v = sin(i * 91.7) * 43758.5; return v - floor(v); };

  const rain = {
    rain2charge: { dim: (e) => .22 * ramp(e.t, 0, MOVES.rain2.wu), over(g, e) { const q = e.q, k = ramp(e.t, 0, MOVES.rain2.wu), x = q.x + cos(q.face) * 8, y = q.y - HIP - 20 * k;
      if (open(g, x - 30, y - 40, x + 30, y + 40, e.t)) { for (let i = 0; i < 6; i++) ENERGY.blob(x, y + i * 5 * k, 3 + 6 * k, 3 + 5 * k, .9 - i * .08, .8); ENERGY.paint(g, MIST); } } },
    rain2: {
      dim: (e) => .26 * (1 - ramp(e.t, 1.05, 1.45)),
      over(g, e) {
        const M = MOVES.rain2, t = e.t, fade = 1 - ramp(t, 1.1, 1.45), rise = out(ramp(t, 0, .16)); if (fade < .05) return;
        const base = (u) => { const a = e.a - M.spread + 2 * M.spread * u; return [e.x + cos(a) * M.radius, e.y + 4 + sin(a) * M.radius * .62]; };
        const H = 96, N = 13, drops = [];
        for (let i = 0; i < N; i++) { const [bx, by] = base(i / (N - 1)); drops.push({ x: bx, y: by, at: (t * 2.4 + noise(i + 7)) % 1, h: H * (.8 + .25 * noise(i + 2)) * rise }); }
        drops.sort((p, q) => p.y - q.y);
        const xs = drops.map((d) => d.x), ys = drops.map((d) => d.y), x0 = min(...xs) - 30, x1 = max(...xs) + 30, y0 = min(...ys) - H - 30, y1 = max(...ys) + 30;
        if (!open(g, x0, y0, x1, y1, t)) return;
        // the foot of the curtain joins every fall of it
        for (let i = 0; i <= 60; i++) { const [px, py] = base(i / 60), w = 7 * fade * (t % M.pulse < .1 ? 1.5 : 1); ENERGY.blob(px, py, w * 1.8, w * 1.2, .5, 1.4); ENERGY.blob(px, py, w, w * .7, .8 * fade, .5); }
        for (const d of drops) for (let v = 0; v <= 1; v += .06) { const py = d.y - d.h * (1 - v), near = max(0, 1 - Math.abs(v - d.at) * 3.2), w = (1.6 + 4.6 * near + 1.4 * v) * (.4 + .6 * fade); ENERGY.blob(d.x, py, w * 1.7, w * 2.2, .3 + .2 * v, 1.2); ENERGY.blob(d.x, py, w * .9, w * 1.7, .45 + .5 * near, .4); }
        ENERGY.paint(g, MIST);
        if (fade > .3) for (const d of drops) { const low = d.y - d.h * (1 - d.at), high = max(d.y - d.h, low - 26); if (low - high > 6) stroke(g, [[d.x, high], [d.x, low]], 2, '#ffffff'); }
      },
    },
    kiri1charge: { over(g, e) { const q = e.q, k = ramp(e.t, 0, MOVES.kiri1.wu), x = q.x + cos(q.face) * 12, y = q.y - HIP + 2 + sin(q.face) * 9;
      if (open(g, x - 30, y - 30, x + 30, y + 30, e.t)) { ENERGY.blob(x, y, 4 + 8 * k, 3 + 6 * k, .5 + .5 * k, 1); ENERGY.paint(g, MIST); } } },
    kiri1: {
      dim: (e) => .3 * (1 - ramp(e.t, .4, .75)),
      over(g, e) {
        const M = MOVES.kiri1, t = e.t, x = e.x + cos(e.a) * 16, y = e.y - HIP + 2 + sin(e.a) * 12;
        // seven cuts out of one hand, one after another, each bowed a little
        const cuts = [];
        for (let i = 0; i < 7; i++) {
          const born = [3, 0, 5, 1, 6, 2, 4][i] * .03, age = t - born; if (age < 0) continue;
          const a = e.a - M.spread + 2 * M.spread * i / 6, len = (M.range - 30) * (.8 + .3 * noise(i + 3)), head = out(ramp(age, 0, .12)), tail = ramp(age, .2, .5); if (head - tail < .03) continue;
          const bend = (i % 2 ? .11 : -.11), x1 = x + cos(a) * len, y1 = y + sin(a) * len * .85, mx = (x + x1) / 2 - (y1 - y) * bend, my = (y + y1) / 2 + (x1 - x) * bend;
          const at = (u) => [(1 - u) * (1 - u) * x + 2 * u * (1 - u) * mx + u * u * x1, (1 - u) * (1 - u) * y + 2 * u * (1 - u) * my + u * u * y1];
          cuts.push({ at, head, tail, fade: 1 - ramp(age, .24, .5) });
        }
        if (!cuts.length) return;
        const pad = M.range + 30;
        if (open(g, x - pad, y - pad, x + pad, y + pad, t)) {
          for (const c of cuts) { const N = ceil(46 * (c.head - c.tail)); for (let i = 0; i <= N; i++) { const u = c.tail + (c.head - c.tail) * i / max(1, N), [px, py] = c.at(u), w = (1.5 + 8 * sin(PI * min(.96, u))) * (.4 + .6 * c.fade); ENERGY.blob(px, py, w * 2, w * 1.6, .32 + .2 * u, 1.3); ENERGY.blob(px, py, w * 1.15, w, .6 + .35 * u, .5); } }
          ENERGY.paint(g, MIST);
        }
        for (const c of cuts) if (c.fade > .25) { const from = c.tail + (c.head - c.tail) * .35; stroke(g, Array.from({ length: 12 }, (_, i) => c.at(from + (c.head - from) * i / 11)), c.fade > .6 ? 4 : 2, '#ffffff'); }
      },
    },
  };

  MOVES.kiri1.see = (W, q, S) => {
    if (S.near) { for (let i = 0; i < 7; i++) W.later(.001 + i * .03, () => { W.noise(.09, .16, 5200 + i * 300); W.tone(1400 + i * 120, .08, 'sine', .05, -700); }); W.shake(5); W.later(.22, () => W.shake(6)); }
    return { ...S, k: 'kiri1', t: 0, x: q.x, y: q.y, dur: .75 };
  };

  MOVES.rain2.see = (W, q, S) => {
    const M = MOVES.rain2;
    if (S.near) { W.noise(1.4, .14, 3200); for (let k = 0; k < 3; k++) W.later(.01 + k * M.pulse, () => { W.noise(.2, .2, 4200); W.tone(900 - k * 90, .2, 'sine', .07, -500); W.shake(4); }); }
    return { ...S, k: 'rain2', t: 0, x: q.x, y: q.y, dur: 1.45 };
  };

  SWORDS.add({
    moves: MOVES, by: { shigure: ['kiri1', 'rain2'] },
    casts: {
      // the blade raised upright before her, then brought down and held level as a bar
      rain2: [[0, {}], [.6, { r: [2, -8], ang: -92, l: [0, -6], lean: -2, crouch: 2, wide: 9 }], [1, { r: [4, -10], ang: -95, l: [1, -8], lean: -3, crouch: 3, wide: 10 }], [1.3, { r: [11, 2], ang: 70, l: [6, 0], lean: 6, crouch: 6, wide: 11 }], [2.4, { r: [11, 2], ang: 72, l: [6, 0], lean: 5, crouch: 6, wide: 11 }], [3, {}]],
      // drawn low at the hip, then flicked out and across many times over
      kiri1: [[0, {}], [.5, { r: [-4, 7], ang: 165, l: [-2, 8], lean: 3, crouch: 4, wide: 8 }], [1, { r: [-6, 6], ang: 180, l: [-3, 8], lean: 6, crouch: 5, wide: 10 }], [1.14, { r: [12, -4], ang: -55, l: [-5, 5], lean: 9, crouch: 4, wide: 11 }], [1.28, { r: [13, 6], ang: 45, l: [-5, 5], lean: 9, crouch: 4, wide: 11 }], [1.42, { r: [13, -2], ang: -35, l: [-5, 5], lean: 10, crouch: 4, wide: 11 }], [1.56, { r: [13, 4], ang: 30, l: [-5, 5], lean: 9, crouch: 4, wide: 11 }], [1.75, { r: [12, 1], ang: -10, l: [-5, 5], lean: 8, crouch: 4, wide: 10 }], [2.3, { r: [12, 2], ang: 10, l: [-4, 6], lean: 6, crouch: 3, wide: 9 }], [3, {}]],
    },
    draw: rain,
  });
})();
