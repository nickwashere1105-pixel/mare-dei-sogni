// Mare dei Sogni: the named swords and their two signature moves (F = the first, Y = the second).
// Rules and pictures are apart. The owner's machine does the harm (tick); everybody draws from what every pirate is doing (watch),
// so a friend sees the same move without any message of its own: the clip 'cast:<move>' and its clock already travel.
'use strict';
window.SWORDS = (() => {
  const { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, sqrt, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); }, ev = (v) => round(v / 2) * 2;
  const wrap = (a) => atan2(sin(a), cos(a));

  // ================= rules =================
  // m = share of the sword's attack · cd = seconds before it can be used again
  const MOVES = {
    // Ittoryu Iai: Shishi Sonson. The blade is sheathed, the pirate passes through, and the cuts open when the hilt clicks home
    wado1: { name: 'Shishi Sonson', m: 3, wu: .34, act: .12, rec: .55, stam: 30, stag: 70, knock: 120, cd: 7, dash: 132, half: 24, click: .3 },
    // Sanjuroku Pound Ho: a cut that flies
    wado2: { name: '36 Pound Phoenix', m: 2.5, wu: .42, act: .1, rec: .44, stam: 32, stag: 55, knock: 160, cd: 9, range: 250, speed: 460, half: 34 },
  };
  const BY = { wado: ['wado1', 'wado2'] };
  const of = (id) => BY[id] || null;
  const idOf = (clip) => (clip && clip.startsWith('cast:') && MOVES[clip.slice(5)] ? clip.slice(5) : null);

  // the body: r / l = hands, ang = the blade (0 forward, -90 up, 180 behind)
  const CASTS = {
    wado1: [[0, {}], [.45, { r: [-4, 7], ang: 168, l: [-3, 8], lean: 3, crouch: 4, wide: 6 }], [1, { r: [-6, 7], ang: 178, l: [-4, 8], lean: 7, crouch: 6, wide: 9 }], [1.2, { r: [12, 3], ang: 4, l: [-7, 6], lean: 10, crouch: 4, wide: 10 }], [2, { r: [12, 0], ang: -38, l: [-7, 4], lean: 8, crouch: 4, wide: 9 }], [2.3, { r: [6, 5], ang: 95, l: [-3, 7], lean: 3, crouch: 4, wide: 7 }], [2.55, { r: [-3, 7], ang: 172, l: [-3, 8], lean: 2, crouch: 3, wide: 6 }], [3, {}]],
    wado2: [[0, {}], [.4, { r: [-5, 2], ang: 196, l: [-2, 4], lean: -3, crouch: 3, wide: 6 }], [1, { r: [-7, -1], ang: 222, l: [2, 3], lean: -6, crouch: 5, wide: 8 }], [1.3, { r: [5, 3], ang: 60, l: [-4, 5], lean: 3, crouch: 4, wide: 9 }], [1.7, { r: [12, 1], ang: -12, l: [-6, 5], lean: 8, crouch: 3, wide: 9 }], [2.2, { r: [8, -5], ang: -82, l: [-5, 5], lean: 4, crouch: 2, wide: 7 }], [2.6, { r: [8, -3], ang: -70, l: [-3, 6], lean: 2, crouch: 1, wide: 5 }], [3, {}]],
  };
  if (window.ANIMS) Object.assign(window.ANIMS.CASTS, CASTS);

  // may it start? a text says why not
  const veto = (p, id) => { const left = (p.wcd && p.wcd[id]) || 0; return left > 0 ? `${MOVES[id].name}: ${ceil(left)}s` : null; };
  // what game.js needs to start it
  const move = (p, id) => { const M = MOVES[id]; return { m: M.m, wu: M.wu, act: M.act, rec: M.rec, stam: M.stam, stag: M.stag, knock: M.knock, lunge: 0, parts: 'sword', id, atk: p.wb.atk }; };
  const used = (p, id) => { (p.wcd || (p.wcd = {}))[id] = MOVES[id].cd; };

  // how far the draw-cut carries: up to the first wall or thing that stands
  function reach(W, x, y, a, far) {
    let d = 0;
    while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; }
    return d;
  }
  const onPath = (S, e) => { const dx = e.x - S.x, dy = e.y - S.y, c = cos(S.a), s = sin(S.a), along = clamp(dx * c + dy * s, -4, S.d + 26); return hypot(dx - c * along, dy - s * along) < MOVES.wado1.half + (e.r || 8); };
  const FLYING = [], CUTS = []; // flying slashes and draw-cuts that will harm (the owner's only)

  // ---------- every step of the move, on the owner's machine ----------
  function tick(p, mv, dt, W) {
    const M = MOVES[mv.id];
    if (mv.id === 'wado1') {
      if (p.t < mv.wu) return;
      if (!mv.go) { mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 }; CUTS.push({ p, mv, ...mv.go, at: M.click }); }
      const G = mv.go; if (G.t >= 1) return;
      G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
      return;
    }
    if (p.t >= mv.wu && !mv.loosed) { mv.loosed = 1; FLYING.push({ p, mv, x: p.x + cos(p.face) * 16, y: p.y + sin(p.face) * 12, a: p.face, left: M.range, hit: new Set() }); }
  }
  function harm(W, dt) {
    for (let i = CUTS.length - 1; i >= 0; i--) {
      const C = CUTS[i]; C.at -= dt; if (C.at > 0) continue; CUTS.splice(i, 1);
      if (C.p.state === 'dead') continue;
      let n = 0; for (const e of W.targets()) if (onPath(C, e)) { W.damage(e, { ...C.mv, type: 'skill' }, C.a); n++; }
      if (n) { W.freeze(.14); W.shake(8); }
    }
    for (let i = FLYING.length - 1; i >= 0; i--) {
      const F = FLYING[i], M = MOVES.wado2, d = min(M.speed * dt, F.left), x = F.x + cos(F.a) * d, y = F.y + sin(F.a) * d;
      if (F.p.state === 'dead' || !W.clear(F.x, F.y, x, y)) { FLYING.splice(i, 1); continue; }
      F.x = x; F.y = y; F.left -= d;
      // wide across the way it flies, shallow along it
      for (const e of W.targets()) { if (F.hit.has(e)) continue; const dx = e.x - F.x, dy = e.y - F.y, along = dx * cos(F.a) + dy * sin(F.a), off = abs(dy * cos(F.a) - dx * sin(F.a)); if (abs(along) > 14 + (e.r || 8) || off > M.half + (e.r || 8)) continue; F.hit.add(e); W.damage(e, { ...F.mv, type: 'skill' }, F.a); W.freeze(.07); W.shake(5); }
      if (F.left <= 0) FLYING.splice(i, 1);
    }
  }

  // ================= what everybody sees and hears =================
  const FX = [], SEEN = new WeakMap();
  let place = null;
  function watch(W, q) {
    const id = q.state === 'attack' && q.move ? idOf(q.move.clip) : null;
    if (!id) { SEEN.delete(q); return; }
    let S = SEEN.get(q);
    if (!S || S.id !== id || q.t < S.t - .12) { S = { id, t: q.t, out: false }; SEEN.set(q, S); FX.push({ k: id + 'charge', q, t: q.t, dur: MOVES[id].wu, S }); near(W, q, () => { W.tone(id === 'wado1' ? 190 : 150, MOVES[id].wu, 'sine', .08, id === 'wado1' ? 500 : 240); W.noise(MOVES[id].wu, .05, 2800); }); }
    S.t = q.t; if (S.out || q.t < MOVES[id].wu) return;
    S.out = true; const M = MOVES[id], a = q.face;
    if (id === 'wado1') {
      // from where the pirate stood: whoever is already on the way is taken back to the start
      const gone = clamp((q.t - M.wu) / M.act, 0, 1); let x = q.x, y = q.y; if (gone > 0) { x -= cos(a) * M.dash * gone; y -= sin(a) * M.dash * gone; }
      const d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      FX.push({ k: 'wado1cut', x, y, a, d, t: 0, dur: .62 }, { k: 'wado1click', x, y, a, d, t: 0, dur: M.click + .42, at: M.click, q });
      near(W, q, () => { W.noise(.22, .2, 5200); W.tone(1500, .16, 'sawtooth', .07, -1100); W.tone(95, .55, 'sawtooth', .13, -45); W.noise(.5, .13, 420); W.shake(5); });
    } else {
      FX.push({ k: 'wado2swing', q, t: 0, dur: .3, a }, { k: 'wado2fly', x: q.x + cos(a) * 16, y: q.y + sin(a) * 12, a, t: 0, dur: M.range / M.speed + .22, seed: floor(q.x) % 97 });
      near(W, q, () => { W.noise(.45, .22, 2400); W.tone(620, .4, 'sawtooth', .07, -420); W.tone(70, .4, 'square', .12, -30); W.shake(7); });
    }
  }
  const near = (W, q, f) => { if (hypot(q.x - W.player.x, q.y - W.player.y) < 340) f(); };

  function world(W, dt) {
    const P = W.player;
    if (W.place().id !== place) { place = W.place().id; FX.length = FLYING.length = CUTS.length = 0; }
    if (P.wcd) for (const k in P.wcd) P.wcd[k] = max(0, P.wcd[k] - dt);
    harm(W, dt);
    watch(W, P); for (const q of W.mates.values()) if (q.seen) watch(W, q);
    for (let i = FX.length - 1; i >= 0; i--) {
      const e = FX[i];
      if (/charge$/.test(e.k)) { if (!idOf(e.q.move && e.q.move.clip) || e.q.state !== 'attack' || SEEN.get(e.q) !== e.S || e.S.out) FX.splice(i, 1); else e.t = e.q.t; continue; }
      const was = e.t; e.t += dt;
      // the hilt comes home: a click, and the cuts open on whoever was passed
      if (e.k === 'wado1click' && was < e.at && e.t >= e.at) {
        e.on = W.enemies().filter((n) => n.alive !== false && onPath(e, n)).map((n) => ({ x: n.x, y: n.y }));
        near(W, e.q, () => { W.tone(2400, .05, 'square', .09, -900); W.later(.05, () => { W.noise(.3, e.on.length ? .24 : .08, 3200); if (e.on.length) { W.tone(120, .35, 'sawtooth', .14, -70); } }); });
      }
      if (e.t >= e.dur) FX.splice(i, 1);
    }
  }

  // ---------- brushes: the world is drawn on pixels of 2 x 2 ----------
  const C = { rim: '#3d5c8c', deep: '#7fb4e8', pale: '#c8ecff', white: '#ffffff', gold: '#f0c850' };
  function fill(g, P, col, rim) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    x0 = floor(x0 / 2) - 1; y0 = floor(y0 / 2) - 1; const w = ceil(x1 / 2) + 2 - x0, h = ceil(y1 / 2) + 2 - y0; if (w > 400 || h > 400) return; const M = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) {
      const y = (y0 + j) * 2 + 1, X = [];
      for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; if ((ay > y) !== (by > y)) X.push(ax + (bx - ax) * (y - ay) / (by - ay)); }
      X.sort((a, b) => a - b);
      for (let k = 0; k + 1 < X.length; k += 2) for (let i = max(0, round(X[k] / 2) - x0); i < min(w, round(X[k + 1] / 2) - x0); i++) M[j * w + i] = 1;
    }
    for (let j = 0; j < h; j++) for (let i = 0, from = 0, was = null; i <= w; i++) {
      const k = j * w + i, c = i === w ? null : M[k] ? col : rim && ((i && M[k - 1]) || (i < w - 1 && M[k + 1]) || (j && M[k - w]) || (j < h - 1 && M[k + w])) ? rim : null;
      if (c !== was) { if (was) { g.fillStyle = was; g.fillRect((x0 + from) * 2, (y0 + j) * 2, (i - from) * 2, 2); } was = c; from = i; }
    }
  }
  const dot = (g, x, y, s, col) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), s, s); };
  const line = (g, x0, y0, x1, y1, s, col) => { const n = max(1, ceil(hypot(x1 - x0, y1 - y0) / 2)); g.fillStyle = col; for (let i = 0; i <= n; i++) g.fillRect(ev(x0 + (x1 - x0) * i / n), ev(y0 + (y1 - y0) * i / n), s, s); };
  // a blade of light: thin at both ends, widest in the middle
  function sliver(g, x0, y0, x1, y1, w, col, rim) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 3 || w < 1) return; const nx = -(y1 - y0) / L * w / 2, ny = (x1 - x0) / L * w / 2, mx = x0 + (x1 - x0) * .62, my = y0 + (y1 - y0) * .62;
    fill(g, [[x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx, my - ny]], col, rim);
  }
  // a crescent whose back faces the way a: r = half its height, thick = how fat in the middle, sweep = how far round it goes
  function crescent(g, x, y, a, r, thick, col, rim, sweep = 1.25, flat = .55) {
    const n = 14, outer = [], inner = [], c = cos(a), s = sin(a);
    for (let i = 0; i <= n; i++) { const b = (i / n * 2 - 1) * sweep, u = cos(b) * r * flat, v = sin(b) * r, k = cos(b / sweep * PI / 2); outer.push([x + c * u - s * v, y + s * u + c * v]); inner.push([x + c * (u - thick * k) - s * v, y + s * (u - thick * k) + c * v]); }
    fill(g, [...outer, ...inner.reverse()], col, rim);
  }
  function star(g, x, y, r, col) { for (let d = 0; d <= r; d += 2) { const s = d < r * .4 ? 4 : 2; dot(g, x + d, y, s, col); dot(g, x - d, y, s, col); dot(g, x, y + d, s, col); dot(g, x, y - d, s, col); } }

  // the lion that runs with the draw-cut: a mane of torn wind, a heavy muzzle, the jaws open in a roar. Looks right; (x, y) = its middle
  function lion(g, x, y, left, z, seed, now) {
    const m = left ? -1 : 1, P = (L) => L.map(([u, v]) => [x + u * m * z, y + v * z]), beat = floor(now / 60) % 2;
    // two rings of mane, the tufts longer the further back they are
    const mane = (R, tuft, cx, turn) => { const L = []; for (let i = 0; i < 26; i++) { const b = i / 26 * PI * 2 + turn, back = max(0, -cos(b)), tip = i % 2 === 0; const r = tip ? R + tuft * (.35 + back * 1.3 + rnd(i + seed + beat) * .25) : R * .86; L.push([cx + cos(b) * r - (tip ? back * tuft * .8 : 0), sin(b) * r * .94]); } return P(L); };
    fill(g, mane(21, 9, -9, .06), C.deep, C.rim);
    fill(g, mane(16, 7, -5, .19), C.pale, C.deep);
    // the ear, behind the brow
    fill(g, P([[-9, -11], [-11, -18], [-7, -23], [-1, -23], [3, -18], [3, -13]]), C.pale, C.rim); fill(g, P([[-6, -14], [-7, -18], [-4, -20], [-1, -18], [-1, -14]]), C.deep);
    // inside the mouth, then the lower jaw and the head above it
    fill(g, P([[2, 3], [27, 1], [23, 20], [6, 14]]), '#24365c');
    fill(g, P([[1, 8], [8, 13], [22, 18], [25, 22], [18, 26], [6, 22], [-2, 14]]), C.white, C.rim);
    fill(g, P([[-8, -12], [1, -17], [12, -17], [18, -12], [27, -12], [31, -8], [31, 2], [28, 5], [20, 4], [10, 3], [2, 8], [-7, 7], [-10, -3]]), C.white, C.rim);
    fill(g, P([[4, 21], [14, 24], [9, 30], [6, 26], [0, 29], [0, 22]]), C.pale, C.deep);
    // whisker spots and fangs
    for (const [u, v] of [[24, -2], [21, 0], [26, 1]]) dot(g, x + m * u * z - 1, y + v * z, 2, C.deep);
    for (const [u, v, d] of [[24, 3, 9], [15, 3, 5], [20, 19, -8], [12, 16, -4]]) fill(g, P([[u - 3, v], [u + 3, v], [u + .5, v + d]]), C.white, C.deep);
    // nose, the line of the muzzle, a brow drawn down over a gold eye
    fill(g, P([[24, -13], [33, -10], [32, -6], [28, -4], [25, -8]]), '#24365c');
    fill(g, P([[18, -8], [22, -2], [29, 2], [28, 3], [20, -1], [16, -7]]), C.pale);
    fill(g, P([[4, -9], [13, -8], [12, -4], [6, -4]]), C.gold, '#24365c');
    fill(g, P([[1, -15], [6, -15], [17, -7], [15, -5], [3, -10]]), '#24365c');
    dot(g, x + m * 10 * z - 1, y - 7 * z, 2, '#24365c');
  }

  const HIP = 16; // how high the hands are above the feet
  const DRAW = {
    // low over the sheath: wind drawn in from all round, the white scabbard at the hip, a glint that grows on the hilt
    wado1charge(g, e, now) {
      const q = e.q, u = clamp(e.t / MOVES.wado1.wu, 0, 1), c = cos(q.face), s = sin(q.face), hx = q.x - c * 4, hy = q.y - HIP + 2 - s * 3;
      line(g, hx - c * 2, hy - s + 2, hx - c * 22, hy - s * 14 + 8, 4, C.rim); line(g, hx - c * 2, hy - s, hx - c * 21, hy - s * 13 + 6, 2, C.white);
      for (let i = 0; i < 18; i++) { const k = (rnd(i) + e.t * 3.2) % 1, b = rnd(i + 5) * PI * 2, R = 62 * (1 - k) + 10, x = q.x + cos(b) * R, y = q.y - 8 + sin(b) * R * .55; line(g, x, y, x + cos(b) * 14 * k, y + sin(b) * 8 * k, 2, k > .6 ? C.white : C.deep); }
      for (let i = 0; i < 26; i++) { const b = i / 26 * PI * 2 + e.t * 4; if (i % 3) dot(g, q.x + cos(b) * (30 - 12 * u), q.y + sin(b) * (12 - 5 * u), 2, C.pale); }
      if (u > .45) { const r = 4 + (u - .45) * 30 + (floor(now / 45) % 2) * 2; star(g, hx + c * 4, hy - 1, r, C.white); if (u > .8) star(g, hx + c * 4, hy - 1, r * .45, C.gold); }
    },
    // the pass: one great white line, and the lion that goes with it
    wado1cut(g, e, now) {
      const c = cos(e.a), s = sin(e.a), u = e.t / e.dur, grow = clamp(e.t / .09, 0, 1), far = e.d * grow + 18, y = e.y - HIP;
      const thin = 1 - clamp((e.t - .18) / .42, 0, 1);
      sliver(g, e.x - c * 14, y - s * 14, e.x + c * far, y + s * far, 18 * thin, C.white, C.rim);
      for (let i = 0; i < 9 && e.t < .4; i++) { const off = (i - 4) * 7 + (rnd(i) - .5) * 5, from = rnd(i + 2) * .45 + e.t * .9, to = min(1.1, from + .42 * (1 - u)); if (from < to) line(g, e.x + c * e.d * from - s * off, y + s * e.d * from + c * off, e.x + c * e.d * to - s * off, y + s * e.d * to + c * off, 2, i % 3 ? C.pale : C.white); }
      if (e.t < .46) {
        const k = clamp(e.t / .2, 0, 1), at = (.12 + .95 * (1 - (1 - k) ** 3)) * max(e.d, 60), z = (.7 + .65 * clamp(e.t / .1, 0, 1)) * (1 + clamp((e.t - .3) / .16, 0, 1) * .35), lx = e.x + c * at, ly = y + s * at - 10;
        g.save(); g.globalAlpha = 1 - clamp((e.t - .28) / .18, 0, 1);
        lion(g, lx, ly, c < -.15, z, 3, now); g.restore();
      }
      for (let i = 0; i < 12; i++) { const f = rnd(i + 9), x = e.x + c * e.d * f + (rnd(i) - .5) * 16, yy = e.y + s * e.d * f - e.t * (20 + 40 * rnd(i + 3)); if (e.t > f * .08 && u < .8) dot(g, x, yy, rnd(i + 4) > .5 ? 4 : 2, C.pale); }
    },
    // the hilt clicks home: a spark at the hip, then every cut opens at once
    wado1click(g, e, now) {
      const d = e.t - e.at; if (d < 0) return; const c = cos(e.a), s = sin(e.a);
      if (d < .14) star(g, e.x + c * e.d - c * 6, e.y + s * e.d - HIP, 16 - d * 80, C.gold);
      if (d < .05) return;
      const t = d - .05, w = 12 * (1 - clamp((t - .1) / .26, 0, 1)), k = clamp(t / .05, 0, 1);
      for (const n of e.on || []) {
        const x = n.x, y = n.y - HIP, R = 40;
        for (const [b, lag] of [[e.a + .85, 0], [e.a - .95, .04]]) { if (t < lag) continue; const l = R * clamp((t - lag) / .05, 0, 1); sliver(g, x - cos(b) * l, y - sin(b) * l, x + cos(b) * l, y + sin(b) * l, w, C.white, C.rim); }
        if (t < .12) star(g, x, y, 10 + t * 180, C.white);
        for (let i = 0; i < 10; i++) { const b = rnd(i + 2) * PI * 2, v = 14 + (60 + 70 * rnd(i)) * t * (1 - t); if (t < .34) line(g, x + cos(b) * v, y + sin(b) * v, x + cos(b) * (v + 6 * k), y + sin(b) * (v + 6 * k), 2, i % 2 ? C.pale : C.white); }
      }
    },
    // the air turns round the blade before it goes
    wado2charge(g, e, now) {
      const q = e.q, u = clamp(e.t / MOVES.wado2.wu, 0, 1), c = cos(q.face), s = sin(q.face), x = q.x - c * 10, y = q.y - HIP - 6 - s * 8;
      for (let i = 0; i < 4; i++) { const b = e.t * (9 + i * 2) + i * PI / 2; crescent(g, x, y, b, 10 + i * 5 * u + 6 * u, 3 + u * 3, i % 2 ? C.pale : C.white, i < 2 ? C.rim : null, .9, 1); }
      for (let i = 0; i < 14; i++) { const k = (rnd(i) + e.t * 2.4) % 1, b = rnd(i + 5) * PI * 2, R = 56 * (1 - k) + 8; line(g, x + cos(b) * R, y + sin(b) * R * .7, x + cos(b + .25) * (R - 9), y + sin(b + .25) * (R - 9) * .7, 2, C.pale); }
      for (let i = 0; i < 8; i++) { const k = (rnd(i + 20) + e.t * 2) % 1; dot(g, q.x + (rnd(i + 30) - .5) * 46, q.y - k * 26, 2, C.pale); }
      if (u > .7) star(g, x, y, 6 + (floor(now / 45) % 2) * 4, C.white);
    },
    // the sweep of the arm
    wado2swing(g, e) {
      const q = e.q, u = e.t / e.dur, k = 1 - clamp((u - .35) / .65, 0, 1);
      crescent(g, q.x + cos(e.a) * 8, q.y - HIP + sin(e.a) * 6, e.a, 24 + 30 * min(1, u * 3), 20 * k, C.white, C.rim, 1.9, .85);
    },
    // thirty-six pounds of it, flying: a bright crescent with the wings of a bird of wind behind
    wado2fly(g, e, now) {
      const M = MOVES.wado2, c = cos(e.a), s = sin(e.a), far = M.range / M.speed, t = min(e.t, far), gone = M.speed * t, x = e.x + c * gone, y = e.y - HIP + s * gone, die = clamp((e.t - far) / .22, 0, 1);
      const R = (28 + 22 * clamp(t / .14, 0, 1)) * (1 + die * .35), fat = 17 * (1 - die);
      const beat = floor(now / 70) % 2;
      // wings: three long feathers to each side, swept back
      if (die < .6) for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const root = R * (.3 + i * .24), l = (46 - i * 9 + beat * 6) * min(1, gone / 70) * (1 - die), x0 = x - c * (6 + i * 5) - s * root * side, y0 = y - s * (6 + i * 5) + c * root * side;
        sliver(g, x0 - c * l - s * side * (10 + i * 5 + beat * 4), y0 - s * l + c * side * (10 + i * 5 + beat * 4), x0, y0, 8 - i, i ? C.pale : C.white, C.rim);
      }
      for (let i = 2; i >= 1; i--) if (gone > i * 26) crescent(g, x - c * i * 22, y - s * i * 22, e.a, R * (1 - i * .18), fat * (.55 - i * .12), C.deep, null, 1.3, .8);
      crescent(g, x, y, e.a, R, fat, C.pale, C.rim, 1.45, .8);
      crescent(g, x + c * 2, y + s * 2, e.a, R * .86, fat * .6, C.white, null, 1.4, .8);
      for (let i = 0; i < 20; i++) { const back = rnd(i + e.seed) * min(gone, 110), off = (rnd(i + e.seed + 7) - .5) * R * 2.1, f = floor(now / 60 + i) % 2; line(g, x - c * back - s * off, y - s * back + c * off, x - c * (back + 8) - s * off, y - s * (back + 8) + c * off, f ? 4 : 2, f ? C.white : C.pale); }
      // what it tears up off the ground
      for (let i = 0; i < 12; i++) { const at = i / 12 * M.range; if (at > gone) break; const age = t - at / M.speed; if (age > .3) continue; const off = (i % 2 ? 1 : -1) * (6 + 60 * age); dot(g, e.x + c * at - s * off, e.y + s * at + c * off - 30 * age, age < .12 ? 4 : 2, C.pale); }
    },
  };
  const over = (g, now) => { for (const e of FX) DRAW[e.k](g, e, now); };

  return { MOVES, CASTS, of, idOf, move, veto, used, tick, world, over };
})();
