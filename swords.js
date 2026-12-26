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
    wado1: { name: 'Shishi Sonson', m: 3, wu: .34, act: .12, rec: .55, stam: 30, stag: 70, knock: 120, cd: 7, dash: 132, half: 24, click: .45 },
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
    if (!S || S.id !== id || q.t < S.t - .12) { S = { id, t: q.t, out: false }; SEEN.set(q, S); FX.push({ k: id + 'charge', q, t: q.t, S, near: isNear(W, q), calm: W.calm() }); near(W, q, () => { W.tone(id === 'wado1' ? 190 : 150, MOVES[id].wu, 'sine', .08, id === 'wado1' ? 500 : 240); W.noise(MOVES[id].wu, .05, 2800); }); }
    S.t = q.t; if (S.out || q.t < MOVES[id].wu) return;
    S.out = true; const M = MOVES[id], a = q.face, seen = { near: isNear(W, q), calm: W.calm() };
    if (id === 'wado1') {
      // from where the pirate stood: whoever is already on the way is taken back to the start
      const gone = clamp((q.t - M.wu) / M.act, 0, 1); let x = q.x, y = q.y; if (gone > 0) { x -= cos(a) * M.dash * gone; y -= sin(a) * M.dash * gone; }
      const d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      FX.push({ k: 'wado1', x, y, a, d, t: 0, at: M.click, dur: M.click + .66, q, ...seen });
      near(W, q, () => { W.noise(.22, .2, 5200); W.tone(1500, .16, 'sawtooth', .07, -1100); W.shake(4); });
    } else {
      const far = M.range / M.speed;
      FX.push({ k: 'wado2', x: q.x + cos(a) * 16, y: q.y + sin(a) * 12, a, t: 0, far, dur: far + .72, seed: floor(q.x) % 97, ...seen });
      near(W, q, () => { W.noise(.45, .22, 2400); W.tone(620, .4, 'sawtooth', .07, -420); W.tone(70, .4, 'square', .12, -30); W.shake(8); W.later(far + .08, () => { W.noise(.35, .24, 3600); W.tone(110, .4, 'sawtooth', .13, -60); W.shake(7); }); });
    }
  }
  const isNear = (W, q) => hypot(q.x - W.player.x, q.y - W.player.y) < 340, near = (W, q, f) => { if (isNear(W, q)) f(); };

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
      if (e.k === 'wado1' && was < e.at && e.t >= e.at) {
        e.on = W.enemies().filter((n) => n.alive !== false && onPath(e, n)).map((n) => ({ x: n.x, y: n.y }));
        near(W, e.q, () => { W.tone(2400, .05, 'square', .09, -900); W.tone(95, .55, 'sawtooth', .14, -45); W.later(.05, () => { W.noise(.45, e.on.length ? .26 : .12, 3200); W.noise(.6, .13, 420); W.shake(9); }); });
      }
      if (e.t >= e.dur) FX.splice(i, 1);
    }
  }

  // ---------- what the swords look like: hard-edged blades of light and air. The game turns every shape into big pixels afterwards ----------
  const C = { ink: '#0a0e1c', rim: '#2c4a86', deep: '#5c9ee8', ice: '#a8e4ff', white: '#ffffff', gold: '#ffe27a' };
  const TAU = PI * 2, ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out = (k) => 1 - (1 - k) ** 3;
  function poly(g, P, col, rim, rw = 4) {
    g.beginPath(); g.moveTo(P[0][0], P[0][1]); for (let i = 1; i < P.length; i++) g.lineTo(P[i][0], P[i][1]); g.closePath();
    if (rim) { g.lineJoin = 'bevel'; g.lineWidth = rw; g.strokeStyle = rim; g.stroke(); } g.fillStyle = col; g.fill();
  }
  // a needle of light: sharp at both ends, fat a little past the middle, a white heart in it
  function blade(g, x0, y0, x1, y1, w, col = C.ice, rim = C.rim, core = C.white) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 4 || w < .8) return; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, mx = x0 + (x1 - x0) * .56, my = y0 + (y1 - y0) * .56;
    const shape = (h, a, b) => [[x0 + (mx - x0) * a, y0 + (my - y0) * a], [mx + nx * h, my + ny * h], [x1 + (mx - x1) * b, y1 + (my - y1) * b], [mx - nx * h, my - ny * h]];
    poly(g, shape(w / 2, 0, 0), col, rim); if (core && w > 3) poly(g, shape(w / 4.2, .12, .12), core);
  }
  const cut = (g, x, y, a, len, w, col, rim, core) => blade(g, x - cos(a) * len / 2, y - sin(a) * len / 2, x + cos(a) * len / 2, y + sin(a) * len / 2, w, col, rim, core);
  // a crescent whose back faces the way a: r = half its height, thick = how fat in the middle, sweep = how far round it goes
  function crescent(g, x, y, a, r, thick, col, rim, sweep = 1.45, flat = .8) {
    const n = 16, A = [], B = [], c = cos(a), s = sin(a);
    for (let i = 0; i <= n; i++) { const b = (i / n * 2 - 1) * sweep, u = cos(b) * r * flat, v = sin(b) * r, k = cos(b / sweep * PI / 2); A.push([x + c * u - s * v, y + s * u + c * v]); B.push([x + c * (u - thick * k) - s * v, y + s * (u - thick * k) + c * v]); }
    poly(g, [...A, ...B.reverse()], col, rim);
  }
  function star(g, x, y, r, col = C.white, turn = 0) { const P = []; for (let i = 0; i < 8; i++) { const a = turn + i * PI / 4, R = i % 2 ? r * .16 : i % 4 ? r * .55 : r; P.push([x + cos(a) * R, y + sin(a) * R]); } poly(g, P, col, C.rim, 2); }
  // a ring of dashes opening on the ground
  function ring(g, x, y, r, w, col, turn = 0) { if (w < .8) return; g.lineWidth = w; g.strokeStyle = col; for (let i = 0; i < 14; i++) { g.beginPath(); g.ellipse(x, y, r, r * .45, 0, turn + i * TAU / 14, turn + i * TAU / 14 + .3); g.stroke(); } }
  // pieces of the world coming off, t seconds after the break
  function shards(g, x, y, t, n, seed, speed, life) {
    if (t < 0 || t > life) return; const left = 1 - t / life;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * TAU, v = speed * (.35 + rnd(seed + i + 40)), px = x + cos(a) * v * out(min(1, t / life)) * life, py = y + sin(a) * v * .6 * out(min(1, t / life)) * life + 150 * t * t - 60 * t, z = (3 + 7 * rnd(seed + i + 80)) * left, turn = a + t * (6 + 9 * rnd(seed + i + 9));
      poly(g, [[px + cos(turn) * z * 1.7, py + sin(turn) * z * 1.7], [px + cos(turn + 2.4) * z, py + sin(turn + 2.4) * z], [px + cos(turn - 2.4) * z * .7, py + sin(turn - 2.4) * z * .7]], i % 3 ? C.ice : C.white, C.rim, 2);
    }
  }
  // needles rushing into a point while power gathers
  function inward(g, x, y, t, u, seed, n = 28) {
    for (let i = 0; i < n; i++) { const k = (rnd(seed + i) + t * (2.6 + rnd(seed + i + 3) * 2)) % 1, a = rnd(seed + i + 7) * TAU, R = 150 * (1 - k) + 16, len = 16 + 46 * k * u; blade(g, x + cos(a) * (R + len), y + sin(a) * (R + len) * .65, x + cos(a) * R, y + sin(a) * R * .65, 1 + 5 * k * u, C.ice, null); }
  }

  const HIP = 16; // how high the hands are above the feet
  const DRAW = {
    // low over the sheath: the light goes out of the world, everything rushes to the hilt, a gleam grows on the guard
    wado1charge: {
      dim: (e) => .6 * ramp(e.t, 0, MOVES.wado1.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.wado1.wu), c = cos(q.face), s = sin(q.face), hx = q.x - c * 4, hy = q.y - HIP + 2 - s * 3;
        inward(g, hx, hy, e.t, u, 3);
        ring(g, q.x, q.y, 58 - 36 * u, 2 + 2 * u, C.ice, e.t * 5); ring(g, q.x, q.y, 90 - 60 * u, 2, C.deep, -e.t * 3);
        // white light standing up from the ground round the swordsman
        for (let i = 0; i < 16; i++) { const k = (rnd(i + 60) + e.t * 2.2) % 1, x = q.x + (rnd(i + 70) - .5) * 44, y = q.y + 4 - k * 34; blade(g, x, y + 6, x, y - 8 - 22 * u * (1 - k), 4 * (1 - k) + 1, i % 3 ? C.ice : C.white, null); }
        blade(g, hx - c * 2, hy - s, hx - c * 24, hy - s * 15 + 8, 6, C.white, C.rim);
        if (u > .4) { const r = 5 + 34 * ramp(u, .4, 1) * (floor(now / 40) % 2 ? 1 : .75); star(g, hx + c * 5, hy - 1, r, C.white, .1); if (u > .75) { star(g, hx + c * 5, hy - 1, r * .45, C.gold, .1); cut(g, hx + c * 5, hy - 1, 0, 90 * ramp(u, .75, 1), 3, C.white, null); } }
      },
    },
    // one line through the world, a held breath, and then all of it opens at once
    wado1: {
      dim(e) { return e.t < .12 ? .45 : e.t < e.at ? .5 + .22 * ramp(e.t, .12, .24) : .72 * (1 - ramp(e.t, e.at + .22, e.at + .55)); },
      flash(e) { const d = e.t - e.at; return max(.8 * (1 - ramp(e.t, 0, .1)), d >= .06 ? .85 * (1 - ramp(d, .06, .2)) : 0); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, .1)), fade = 1 - ramp(e.t, e.at + .3, e.dur);
        blade(g, e.x - c * 10, e.y - s * 10, e.x + c * (e.d * k + 30), e.y + s * (e.d * k + 30), 9 * fade, C.ink, C.ice, null);
      },
      over(g, e, now) {
        const c = cos(e.a), s = sin(e.a), y = e.y - HIP, t = e.t, d = t - e.at, ex = e.x + c * e.d, ey = y + s * e.d, mx = e.x + c * e.d * .6, my = y + s * e.d * .6;
        if (d < 0) {
          // the pass, and the line it leaves across the whole view
          const k = out(ramp(t, 0, .07)), far = -240 + (e.d + 600) * k, w = t < .12 ? 1 : .5 + .14 * (floor(now / 60) % 2);
          blade(g, e.x - c * 250, y - s * 250, e.x + c * far, y + s * far, 15 * w, C.white, C.ink, null);
          if (t < .2) { blade(g, e.x - c * 40, y - s * 40, ex + c * 50 * k, ey + s * 50 * k, 34 * (1 - ramp(t, .04, .2)), C.ice, C.rim); }
          for (let i = 0; i < 18; i++) { const off = (i - 8.5) * 6 + (rnd(i) - .5) * 8, from = rnd(i + 2) * .5 + t * 2, len = (.7 - t * 2.4) * (.5 + rnd(i + 5)); if (len > .04) blade(g, e.x + c * e.d * from - s * off, y + s * e.d * from + c * off, e.x + c * e.d * (from + len) - s * off, y + s * e.d * (from + len) + c * off, 3 + 4 * rnd(i + 8), i % 3 ? C.ice : C.white, null); }
          // the breath held: motes hang along the cut, and the hilt catches the light
          if (t > .14) { for (let i = 0; i < 26; i++) { const f = rnd(i + 30) * 1.5 - .25, off = (rnd(i + 31) - .5) * 46, up = (t - .14) * (10 + 18 * rnd(i + 32)); cut(g, e.x + c * e.d * f - s * off, y + s * e.d * f + c * off - up, -PI / 2, 5 + 7 * rnd(i + 33), 2, C.white, null); } }
          if (t > e.at - .12) star(g, ex - c * 6, ey, 26 * ramp(t, e.at - .12, e.at), C.gold, .2);
          return;
        }
        // where the cuts are: round everyone who was passed, and down the whole line
        const at = (e.on || []).map((n) => [n.x, n.y - HIP]), hubs = at.length ? [...at, [mx, my]] : [[mx, my], [ex, ey]];
        if (d < .06 && !e.calm) {
          g.fillStyle = C.ink; g.fillRect(e.cam[0] - 60, e.cam[1] - 60, 1500, 900);
          for (let i = 0; i < 16; i++) { const [hx, hy] = hubs[i % hubs.length], wide = i < 4; cut(g, hx + (wide ? 0 : (rnd(i + 21) - .5) * 420), hy + (wide ? 0 : (rnd(i + 22) - .5) * 220), e.a + (i % 2 ? 1 : -1) * (.35 + 1.1 * rnd(i + 3)), wide ? 900 : 200 + 420 * rnd(i + 4), wide ? 16 + 20 * rnd(i) : 2 + 6 * rnd(i), i % 5 === 4 ? C.ice : C.white, null); }
          return;
        }
        const q = d - .06;
        // the storm: long thin cuts opening one over another
        for (let i = 0; i < 58; i++) {
          const born = .17 * rnd(i + 100), life = ramp(q, born, born + .3); if (q < born || life >= 1) continue;
          const [hx, hy] = hubs[i % hubs.length], a = rnd(i + 101) * PI, len = (120 + 340 * rnd(i + 102)) * out(ramp(q, born, born + .05)), big = i % 9 === 0;
          cut(g, hx + (rnd(i + 103) - .5) * (i % 3 ? 90 : 320), hy + (rnd(i + 104) - .5) * (i % 3 ? 60 : 160), a, len, (big ? 24 : 4 + 6 * rnd(i + 105)) * (1 - life), big ? C.deep : i % 4 === 1 ? C.ice : C.white, big || i % 3 === 0 ? C.rim : null, C.white);
        }
        // the great line bursts open, and a cross on everyone
        blade(g, e.x - c * 260, y - s * 260, e.x + c * (e.d + 320), y + s * (e.d + 320), 46 * (1 - ramp(q, .02, .26)), C.ice, C.rim);
        for (const [hx, hy] of at) {
          const k = out(ramp(q, 0, .06)), w = 22 * (1 - ramp(q, .16, .4));
          for (const b of [e.a + .8, e.a - .85]) cut(g, hx, hy, b, 150 * k, w, C.white, C.ink, null);
          if (q < .14) star(g, hx, hy, 14 + 300 * q, C.white, .4);
          ring(g, hx, hy + HIP, 12 + 90 * out(ramp(q, 0, .35)), 5 * (1 - ramp(q, .05, .35)), C.white, q * 4);
        }
        for (let i = 0; i < hubs.length; i++) shards(g, hubs[i][0], hubs[i][1], q, 14, 200 + i * 31, 210, .5);
      },
    },
    // the air is wound tight round the blade
    wado2charge: {
      dim: (e) => .5 * ramp(e.t, 0, MOVES.wado2.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.wado2.wu), c = cos(q.face), s = sin(q.face), x = q.x - c * 10, y = q.y - HIP - 6 - s * 8;
        inward(g, x, y, e.t, u, 50, 22);
        for (let i = 0; i < 9; i++) { const b = e.t * (11 + i * 1.7) * (i % 2 ? 1 : -.8) + i * 2.4; crescent(g, x, y, b, (10 + i * 5) * (.45 + .75 * u), 2 + 5 * u * (1 - i / 12), i % 3 === 0 ? C.white : i % 3 === 1 ? C.ice : C.deep, i < 3 ? C.rim : null, .85, 1); }
        ring(g, q.x, q.y, 22 + 26 * u, 3, C.ice, e.t * 7);
        for (let i = 0; i < 14; i++) { const k = (rnd(i + 20) + e.t * 1.8) % 1, px = q.x + (rnd(i + 30) - .5) * 76, py = q.y + 6 - k * 40 * u, z = 2 + 4 * rnd(i + 31) * (1 - k); poly(g, [[px - z, py], [px, py - z * 1.3], [px + z, py + 1], [px, py + z * .6]], i % 2 ? '#8a7a5a' : '#c8b890', C.ink, 2); }
        if (u > .6) { const r = 6 + 26 * ramp(u, .6, 1) * (floor(now / 40) % 2 ? 1 : .7); star(g, x, y, r, C.white, e.t * 4); }
      },
    },
    // thirty-six pounds of it: one hard crescent, a storm riding behind it, the ground split under it, and the whole path bursting after
    wado2: {
      dim(e) { return .5 * (1 - ramp(e.t, e.far + .18, e.far + .5)); },
      flash(e) { return max(.75 * (1 - ramp(e.t, 0, .1)), e.t >= e.far + .08 ? .6 * (1 - ramp(e.t, e.far + .08, e.far + .2)) : 0); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), gone = MOVES.wado2.speed * min(e.t, e.far); if (gone < 8) return; const fade = 1 - ramp(e.t, e.far + .35, e.dur);
        blade(g, e.x, e.y, e.x + c * gone, e.y + s * gone, 15 * fade, C.ink, C.ice, null);
        for (let i = 1; i * 24 < gone; i++) { const px = e.x + c * i * 24, py = e.y + s * i * 24, side = i % 2 ? 1 : -1, len = (12 + 18 * rnd(i + e.seed)) * fade; blade(g, px, py, px - c * len * .5 - s * side * len, py - s * len * .5 + c * side * len * .6, 6 * fade, C.ink, C.ice, null); }
      },
      over(g, e, now) {
        const M = MOVES.wado2, c = cos(e.a), s = sin(e.a), t = min(e.t, e.far), gone = M.speed * t, y = e.y - HIP, x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .14), f = floor(now / 45);
        // the release
        if (e.t < .24) { const k = out(ramp(e.t, 0, .1)); crescent(g, e.x - c * 8, y - s * 8, e.a, 40 + 70 * k, 34 * (1 - ramp(e.t, .06, .24)), C.white, C.rim, 2, .85); ring(g, e.x - c * 14, e.y, 16 + 100 * out(ramp(e.t, 0, .24)), 7 * (1 - ramp(e.t, .05, .24)), C.white, e.t * 6); }
        if (die < 1) {
          const R = (42 + 44 * ramp(t, 0, .18)) * (1 + die * .5), fat = 36 * (1 - die), jit = (k) => rnd(k + f * 7) - .5;
          // torn air streaming back off it, never the same twice
          for (let i = 0; i < 22; i++) { const off = (rnd(i + 40) - .5) * R * 2, lead = sqrt(max(0, 1 - (off / R) ** 2)) * R * .5, len = min(gone, 30 + 190 * rnd(i + f * 3 + 41)) * (1 - die), px = x + c * (lead - 12) - s * off, py = hy + s * (lead - 12) + c * off; blade(g, px - c * len - s * jit(i) * 22, py - s * len + c * jit(i) * 22, px, py, 3 + 9 * rnd(i + f + 42) * (1 - abs(off) / R), i % 4 === 0 ? C.deep : i % 4 === 1 ? C.white : C.ice, i % 4 ? null : C.rim); }
          // two ragged echoes, each tipped its own way
          for (const [back, size, tip, col] of [[50, .86, .3, C.deep], [26, .94, -.22, C.ice]]) if (gone > back) crescent(g, x - c * back, hy - s * back, e.a + tip + jit(back) * .2, R * size, fat * .42, col, C.rim, 1.3, .72);
          // the storm riding with it
          for (let i = 0; i < 20; i++) { const back = rnd(i + f * 3) * min(gone, 130), off = (rnd(i + f * 3 + 7) - .5) * R * 2.3; cut(g, x - c * back - s * off, hy - s * back + c * off, rnd(i + f + 11) * PI, (30 + 70 * rnd(i + f + 5)) * (1 - die), 2 + 4 * rnd(i + 17), i % 3 ? C.white : C.ice, i % 4 ? null : C.rim); }
          crescent(g, x, hy, e.a, R * 1.1, fat * 1.3, C.deep, C.ink, 1.55);
          crescent(g, x + c * 4, hy + s * 4, e.a, R * 1.02, fat * .95, C.ice, null, 1.5);
          crescent(g, x + c * 7, hy + s * 7, e.a, R * .9, fat * .6, C.white, null, 1.42);
          if (!die) for (const side of [-1, 1]) star(g, x - c * R * .02 - s * side * R * 1.05, hy - s * R * .02 + c * side * R * 1.05, 12 + 8 * (f % 2), C.white, f);
        }
        // and then the whole way it came opens
        const q = e.t - e.far - .08;
        if (q >= 0) {
          for (let i = 0; i < 30; i++) {
            const born = .09 * rnd(i + 300), life = ramp(q, born, born + .26); if (q < born || life >= 1) continue;
            const along = gone * (.15 + .9 * rnd(i + 301)), off = (rnd(i + 302) - .5) * 40, big = i % 8 === 0;
            cut(g, e.x + c * along - s * off, y + s * along + c * off, e.a + (i % 2 ? 1 : -1) * (.6 + .9 * rnd(i + 303)), (70 + 130 * rnd(i + 304)) * out(ramp(q, born, born + .05)), (big ? 20 : 4 + 5 * rnd(i + 305)) * (1 - life), big ? C.deep : i % 3 ? C.white : C.ice, big || i % 3 === 0 ? C.rim : null);
          }
          ring(g, x, hy + HIP, 14 + 110 * out(ramp(q, 0, .3)), 6 * (1 - ramp(q, .05, .3)), C.white, q * 4);
          for (let i = 0; i < 4; i++) { const along = gone * (.25 + .25 * i); shards(g, e.x + c * along, y + s * along, q, 9, 400 + i * 17, 170, .42); }
        }
        // stones torn up as it goes over them
        for (let i = 0; i < 16; i++) { const at = i / 16 * M.range; if (at > gone) break; const age = e.t - at / M.speed; if (age > .4) continue; const side = i % 2 ? 1 : -1, off = side * (8 + 90 * age), px = e.x + c * at - s * off, py = e.y + s * at + c * off - 130 * age + 300 * age * age, z = 6 * (1 - age / .4); poly(g, [[px - z, py], [px - z * .2, py - z], [px + z, py - z * .2], [px + z * .3, py + z * .8]], i % 3 ? '#c8b890' : '#8a7a5a', C.ink, 2); }
      },
    },
  };

  function under(g) { for (const e of FX) if (DRAW[e.k].ground) DRAW[e.k].ground(g, e); }
  function over(g, now, W) {
    if (!FX.length) return; const [cx, cy] = W.camera(), was = g.globalAlpha; let dim = 0, flash = 0;
    for (const e of FX) { if (!e.near) continue; const D = DRAW[e.k]; if (D.dim) dim = max(dim, D.dim(e)); if (D.flash && !e.calm) flash = max(flash, D.flash(e)); e.cam = [cx, cy]; }
    const wash = (col, a) => { if (a <= .01) return; g.globalAlpha = was * a; g.fillStyle = col; g.fillRect(cx - 60, cy - 60, 1500, 900); g.globalAlpha = was; };
    wash(C.ink, dim);
    g.save(); for (const e of FX) { e.cam = e.cam || [cx, cy]; DRAW[e.k].over(g, e, now); } g.restore();
    wash('#eaf8ff', flash);
  }

  return { MOVES, CASTS, of, idOf, move, veto, used, tick, world, under, over };
})();
