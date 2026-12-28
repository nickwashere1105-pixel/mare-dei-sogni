// Mare dei Sogni: the weapons that are not blades (clubs, staffs, tridents, guns) and their two signature moves (F, Y).
// They come in through SWORDS.add (swords.js), which gives them the keys, the cooldowns, the friends' screens and the drawing tools.
'use strict';
(() => {
  const { sin, cos, min, max, floor, hypot, atan2, abs, PI } = Math, TAU = PI * 2;
  const P = SWORDS.pix, { poly, stroke, arc, ring, blade, star, shards, inward, rnd, ramp, out, HIP } = P;

  // ---------- reach ----------
  // how far a dash carries: up to the first wall or thing that stands
  function reach(W, x, y, a, far) {
    let d = 0;
    while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; }
    return d;
  }
  const close = (e, x, y, r) => hypot(e.x - x, e.y - y) < r + (e.r || 8);
  const loud = (W, near, f) => { if (near) f(); };

  // ================= pictures of power =================
  // blue lightning with a white heart
  const H = { ink: '#050e22', deep: '#1a43a8', hot: '#3296ff', ice: '#9fdcff', white: '#ffffff', stone: '#8a7a6a', dust: '#c8b89a' };
  // a jagged bolt from one point to another, with a fork or two
  function bolt(g, x0, y0, x1, y1, seed, w, col = H.hot, forks = 0) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 4 || w < 1) return;
    const n = max(3, min(11, floor(L / 26))), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, pts = [[x0, y0]];
    for (let i = 1; i < n; i++) { const k = (rnd(seed + i) - .5) * min(44, L * .22); pts.push([x0 + (x1 - x0) * i / n + nx * k, y0 + (y1 - y0) * i / n + ny * k]); }
    pts.push([x1, y1]);
    stroke(g, pts, w + 4, H.ink); stroke(g, pts, w, col); if (w > 3) stroke(g, pts, 2, H.white);
    for (let f = 0; f < forks; f++) { const [px, py] = pts[1 + floor(rnd(seed + f + 31) * (n - 1))], a = atan2(y1 - y0, x1 - x0) + (f % 2 ? 1 : -1) * (.5 + rnd(seed + f + 37)), l = L * (.14 + .2 * rnd(seed + f + 41)); bolt(g, px, py, px + cos(a) * l, py + sin(a) * l, seed + 50 + f * 13, max(2, w * .5), col); }
  }
  // a split in the ground, forking as it goes
  function crack(g, x, y, a, len, seed, w, glow) {
    if (len < 8 || w < 1) return; const pts = [[x, y]]; let px = x, py = y;
    for (let i = 1; i <= 5; i++) { const b = a + (rnd(seed + i) - .5) * 1.1; px += cos(b) * len / 5; py += sin(b) * len / 5 * .6; pts.push([px, py]); }
    stroke(g, pts, w + 3, H.ink); if (glow) stroke(g, pts, max(2, w * .4), glow);
    for (const i of [2, 3]) { const b = a + (i % 2 ? .9 : -.9), [sx, sy] = pts[i]; stroke(g, [[sx, sy], [sx + cos(b) * len * .16, sy + sin(b) * len * .1], [sx + cos(b + .3) * len * .28, sy + sin(b + .3) * len * .17]], max(2, w * .5), H.ink); }
  }
  // stones thrown up, falling back
  function stones(g, x, y, t, n, seed, spread, high) {
    for (let i = 0; i < n; i++) {
      const life = .5 + .4 * rnd(seed + i), k = t / life; if (t < 0 || k >= 1) continue;
      const a = rnd(seed + i + 5) * TAU, R = spread * (.25 + .75 * rnd(seed + i + 9)) * out(k), px = x + cos(a) * R, py = y + sin(a) * R * .55 - high * (.4 + rnd(seed + i + 3)) * 4 * k * (1 - k), z = (3 + 6 * rnd(seed + i + 7)) * (1 - k * .5), turn = a + t * 8;
      poly(g, [0, 1.7, 3.3, 4.8].map((q) => [px + cos(turn + q) * z, py + sin(turn + q) * z]), i % 3 ? H.stone : H.dust, H.ink);
    }
  }
  // lightning running along the spikes, from the hand (x0, y0) to the head (x1, y1) of the club
  function crackle(g, x0, y0, x1, y1, u, seed, now) {
    const f = floor(now / 50);
    for (let i = 0; i < 7; i++) {
      const k = .3 + .7 * rnd(seed + i + f * 7), px = x0 + (x1 - x0) * k, py = y0 + (y1 - y0) * k, a = rnd(seed + i + f * 3) * TAU, R = (8 + 22 * u) * (.4 + rnd(seed + i + f));
      bolt(g, px, py, px + cos(a) * R, py + sin(a) * R * .8, seed + i + f * 11, 2 + 2 * u, i % 3 === 0 ? H.ice : H.hot);
    }
    bolt(g, x0 + (x1 - x0) * .3, y0 + (y1 - y0) * .3, x1, y1, seed + 90 + f, 3 + 2 * u, H.hot);
  }
  // a round shock running over the ground
  function shock(g, x, y, r, w, col) { if (w < 1 || r < 4) return; const pts = arc(x, y, r, r * .5, 0, 0, PI).concat(arc(x, y, r, r * .5, 0, PI, TAU)); stroke(g, pts, w + 4, H.ink); stroke(g, pts, w, col); }
  // a jagged ball of light, its spikes never the same twice
  function burst(g, x, y, r, seed, col, rim, flat = .8) {
    if (r < 4) return; const n = 26;
    poly(g, Array.from({ length: n }, (_, i) => { const a = i * TAU / n, R = r * (i % 2 ? .62 + .12 * rnd(seed + i) : .9 + .45 * rnd(seed + i + 40)); return [x + cos(a) * R, y + sin(a) * R * flat]; }), col, rim);
  }
  // where the club is in the low stance, and behind the body before the run
  const low = (q) => { const c = cos(q.face), s = sin(q.face); return [q.x + c * 9, q.y - HIP + 7 + s * 4, q.x + c * 34, q.y + 2 + s * 18]; };

  // ================= Kaido's club =================
  const HASS = {
    // Raimei Hakke: gone, and already there, the club swinging
    hass1: {
      name: 'Thunder Bagua', m: 3.6, wu: .72, act: .15, rec: .85, stam: 42, stag: 120, knock: 240, cd: 12, dash: 160, half: 30, radius: 66, tone: [70, 420],
      tick(p, mv, dt, W) {
        const M = HASS.hass1; if (p.t < mv.wu) return;
        if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        const G = mv.go; if (G.t >= 1) return;
        G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
        if (G.t < 1) return;
        // whoever was run over, and whoever stands in the swing at the end of the run: once each
        const c = cos(G.a), s = sin(G.a), ex = p.x + c * 26, ey = p.y + s * 26; let n = 0;
        for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = max(0, min(G.d, dx * c + dy * s)); if (close(e, G.x + c * along, G.y + s * along, M.half) || close(e, ex, ey, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } }
        if (n) { W.freeze(.18); W.shake(12); }
      },
      see(W, q, S) {
        const M = HASS.hass1, gone = max(0, min(1, (q.t - M.wu) / M.act)); let { x, y } = S; if (gone > 0) { x -= cos(S.a) * M.dash * gone; y -= sin(S.a) * M.dash * gone; }
        const d = q === W.player ? reach(W, q.x, q.y, S.a, M.dash) : M.dash;
        loud(W, S.near, () => { W.noise(.2, .22, 5200); W.tone(1600, .14, 'sawtooth', .08, -1300); W.later(M.act, () => { W.noise(.8, .4, 900); W.noise(.4, .28, 4200); W.tone(46, 1.1, 'sawtooth', .26, -24); W.shake(22); W.later(.14, () => W.shake(14)); }); });
        return { k: 'hass1', ...S, x, y, d, t: 0, dur: M.act + M.rec + .25 };
      },
    },
    // Kosanze Ragnaraku: the club over the head, and the whole weight of it brought down into the ground
    hass2: {
      name: 'Ragnaraku', m: 5.2, wu: 1.05, act: .1, rec: 1.3, stam: 56, stag: 150, knock: 260, cd: 24, radius: 72, wave: 165, share: .45, pull: .98, tone: [45, 500],
      tick(p, mv, dt, W) {
        const M = HASS.hass2;
        if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * 30, y = p.y + sin(p.face) * 22, under = new Set(); let n = 0;
        for (const e of W.targets()) if (close(e, x, y, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); under.add(e); n++; }
        if (n) { W.freeze(.24); W.shake(14); }
        // the shock runs out over the ground and reaches the ones who stand farther off
        SWORDS.after(.16, (W2) => { for (const e of W2.targets()) if (!under.has(e) && close(e, x, y, M.wave)) W2.damage(e, { ...mv, m: mv.m * M.share, type: 'skill' }, atan2(e.y - y, e.x - x)); });
      },
      see(W, q, S) {
        const M = HASS.hass2, x = q.x + cos(S.a) * 30, y = q.y + sin(S.a) * 22;
        loud(W, S.near, () => { W.tone(34, 1.5, 'sawtooth', .28, -14); W.noise(.9, .4, 420); W.noise(.4, .3, 3200); W.shake(22); W.later(.16, () => { W.noise(1, .3, 1200); W.tone(60, 1, 'square', .14, -35); W.shake(15); }); W.later(.42, () => { W.noise(.6, .2, 2400); W.shake(9); }); W.later(M.pull, () => { W.noise(.25, .22, 700); W.tone(90, .25, 'square', .1, -40); W.shake(5); }); });
        return { k: 'hass2', ...S, x, y, t: 0, dur: M.act + M.rec + .2 };
      },
    },
  };

  // the pirate is not there while running: only the trail of it
  const gone = (p) => p.state === 'attack' && p.move && p.move.clip === 'cast:hass1' && p.t >= HASS.hass1.wu && p.t < HASS.hass1.wu + HASS.hass1.act;
  window.ARMS = { gone };

  // the body: r / l = hands, ang = the club (0 forward, -90 up, 180 behind). Times: 0-1 wind-up, 1-2 the blow, 2-3 after
  const LOW = { r: [9, 7], ang: 28, l: [-8, 6], lean: 9, crouch: 10, wide: 13 }, IN = { r: [12, 9], ang: 46, l: [9, 8], lean: 11, crouch: 9, wide: 12 };
  const CASTS = {
    // the club pulled far behind the body, one hand carries it all the way through, and it ends low
    hass1: [[0, {}], [.35, { r: [-7, 4], ang: 194, l: [5, 4], lean: 2, crouch: 5, wide: 9 }], [.8, { r: [-12, 3], ang: 182, l: [9, 3], lean: 8, crouch: 8, wide: 12 }], [1, { r: [-12, 3], ang: 180, l: [9, 3], lean: 12, crouch: 7, wide: 12 }], [1.7, { r: [-6, 2], ang: 176, l: [6, 4], lean: 13, crouch: 5, wide: 12 }], [2, { r: [13, 2], ang: -6, l: [-8, 5], lean: 10, crouch: 8, wide: 13 }], [2.12, LOW], [2.82, LOW], [3, {}]],
    // the club goes up over the head with both hands, comes down, stays in the ground, and is torn out
    hass2: [[0, {}], [.3, { r: [6, 0], ang: -40, l: [5, 2], lean: 1, crouch: 5, wide: 9 }], [.66, { r: [0, -10], ang: -125, l: [2, -9], lean: -5, crouch: 1, wide: 10 }], [1, { r: [-5, -11], ang: -188, l: [-2, -10], lean: -10, crouch: 2, wide: 10 }], [1.35, IN], [2.6, IN], [2.72, { r: [9, 8], ang: 44, l: [7, 8], lean: -4, crouch: 8, wide: 13 }], [2.86, { r: [7, -4], ang: -52, l: [5, -2], lean: -7, crouch: 2, wide: 10 }], [3, {}]],
  };

  const DRAW = {
    // the world dims and blue lightning starts to run along the spikes
    hass1charge: {
      dim: (e) => .62 * ramp(e.t, 0, HASS.hass1.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, HASS.hass1.wu), c = cos(q.face), s = sin(q.face), hx = q.x - c * 12, hy = q.y - HIP + 3 - s * 8, x = q.x - c * 36, y = q.y - HIP + 3 - s * 24;
        inward(g, x, y, e.t, u, 810, 18, H.hot);
        crackle(g, hx, hy, x, y, u, 820, now);
        for (let i = 0; i < 12; i++) { const k = (rnd(i + 830) + e.t * 1.5) % 1, px = q.x + (rnd(i + 840) - .5) * 80, py = q.y + 8 - k * 40 * u, z = 2 + 3 * rnd(i + 850) * (1 - k); poly(g, [[px - z, py], [px, py - z * 1.3], [px + z, py + 1], [px, py + z * .7]], i % 2 ? H.stone : H.dust, H.ink); }
        if (u > .7) star(g, x, y, 6 + 26 * ramp(u, .7, 1) * (floor(now / 40) % 2 ? 1 : .7), H.white, e.t * 4, H.hot);
      },
    },
    // a blue streak across the ground, a blue-white explosion where it stops, and the club still alive after
    hass1: {
      dim: (e) => .66 * (1 - ramp(e.t, .7, 1.1)),
      ground(g, e) {
        const M = HASS.hass1, c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, M.act)), fade = 1 - ramp(e.t, .75, e.dur), far = e.d * k; if (far < 8 || fade <= 0) return;
        blade(g, e.x - c * 8, e.y - s * 8, e.x + c * (far + 20), e.y + s * (far + 20), 15 * fade, H.ink, H.deep, null);
        const q = e.t - M.act; if (q < 0) return;
        const x = e.x + c * (e.d + 40), y = e.y + s * (e.d + 40);
        for (let i = 0; i < 9; i++) crack(g, x, y, e.a + (i - 4) * .7, (60 + 60 * rnd(i + 920)) * out(ramp(q, 0, .09)) * fade, 930 + i * 11, 9 * fade, i % 2 ? H.hot : H.deep);
      },
      over(g, e, now) {
        const M = HASS.hass1, c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, M.act)), y = e.y - HIP, far = e.d * k, f = floor(now / 45), q = e.t - M.act;
        // the motion trail: thin where it began, wide where the runner is
        const trail = 1 - ramp(e.t, M.act, M.act + .32);
        if (trail > 0 && far > 10) {
          const hx = e.x + c * far, hy = y + s * far;
          for (const [w, col, rim, back] of [[30, H.deep, H.ink, 30], [20, H.hot, null, 16], [11, H.ice, null, 4], [4, H.white, null, -8]]) poly(g, [[e.x - c * back, y - s * back], [hx - c * 26 - s * w * trail, hy - s * 26 + c * w * trail], [hx + c * 16, hy + s * 16], [hx - c * 26 + s * w * trail, hy - s * 26 - c * w * trail]], col, rim);
          for (let i = 0; i < 16; i++) { const off = (rnd(i + 940) - .5) * 66, a0 = rnd(i + 941) * .6, a1 = min(1, a0 + .2 + rnd(i + 942) * .5); blade(g, e.x + c * far * a0 - s * off, y + s * far * a0 + c * off, e.x + c * far * a1 - s * off, y + s * far * a1 + c * off, (2 + 6 * rnd(i + 943)) * trail, i % 3 ? H.hot : H.ice, i % 3 === 2 ? H.ink : null, null); }
          bolt(g, e.x - c * 20, y - s * 20, hx + c * 10, hy + s * 10, 950 + f, 6 * trail, H.ice, 3);
        }
        if (q >= 0) {
          const x = e.x + c * (e.d + 40), ey = y + s * (e.d + 40);
          // the arc of the swing
          const sweep = out(ramp(q, 0, .09)), thin = 1 - ramp(q, .1, .3), ax = e.x + c * (e.d + 6), ay = y + s * (e.d + 6);
          if (thin > 0) for (const [r, w, col, rim] of [[80, 20, H.deep, H.ink], [74, 12, H.hot, null], [69, 5, H.white, null]]) {
            const A = [], B = []; for (let i = 0; i <= 18; i++) { const k2 = i / 18, a = e.a + 2.3 - 4.1 * sweep * k2, t = w * thin * sin(k2 * PI * .85 + .15); A.push([ax + cos(a) * r, ay + sin(a) * r * .72]); B.push([ax + cos(a) * (r - t), ay + sin(a) * (r - t) * .72]); }
            poly(g, [...A, ...B.reverse()], col, rim);
          }
          const live = 1 - ramp(q, .25, .75);
          if (live > 0) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + rnd(i + 980), l = (110 + 110 * rnd(i + 981)) * out(ramp(q, 0, .1)); bolt(g, x, ey, x + cos(a) * l, ey + sin(a) * l * .65, 990 + i * 17 + floor(now / 55), (i % 3 === 0 ? 10 : 5) * live, i % 3 === 1 ? H.ice : H.hot, i % 2 ? 2 : 1); }
          for (const [lag, size, col] of [[0, 150, H.white], [.07, 185, H.ice], [.15, 215, H.hot]]) if (q >= lag) shock(g, x, ey + HIP, 20 + size * out(ramp(q - lag, 0, .4)), 10 * (1 - ramp(q - lag, .05, .4)), col);
          // the explosion
          const grow = out(ramp(q, 0, .12)), die = ramp(q, .24, .52), R = 132 * grow * (1 - die * .55), jit = floor(now / 50);
          if (die < 1) for (const [sz, col, rim, lag] of [[1, H.deep, H.ink, 0], [.78, H.hot, null, 1], [.55, H.ice, null, 2], [.34, H.white, null, 3]]) if (die < 1 - lag * .12) burst(g, x, ey, R * sz * (1 - die * lag * .2), 960 + lag * 90 + jit, col, rim);
          shards(g, x, ey, q, 26, 1000, 300, .65, H.ice, H.ink);
          stones(g, x, ey + HIP, q, 24, 1010, 130, 80);
        }
        // the low stance: lightning still on the weapon
        const P = e.q; if (q > .05 && P.state === 'attack' && P.move && P.move.clip === 'cast:hass1') { const [hx, hy, tx, ty] = low(P); crackle(g, hx, hy, tx, ty, .8 * (1 - ramp(e.t, .7, 1.05)), 1030, now); }
      },
    },
    // the club goes up, the light goes out, and blue lightning spreads over the floor
    hass2charge: {
      dim: (e) => .82 * ramp(e.t, 0, HASS.hass2.wu * .6),
      ground(g, e) {
        const q = e.q, u = ramp(e.t, 0, HASS.hass2.wu), f = floor(e.t * 16);
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + rnd(i + 1100) * .4, l = (60 + 130 * rnd(i + 1101)) * out(ramp(u, rnd(i + 1102) * .25, .95)); if (l < 12) continue; bolt(g, q.x + cos(a) * 14, q.y + sin(a) * 8, q.x + cos(a) * l, q.y + sin(a) * l * .5, 1110 + i * 23 + f, (i % 3 === 0 ? 7 : 4) * (.5 + .5 * u), i % 3 === 1 ? H.ice : H.hot, i % 2 ? 2 : 1); }
      },
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, HASS.hass2.wu), c = cos(q.face), up = ramp(u, .15, .65), hx = q.x - c * 5 * up, hy = q.y - HIP - 11 * up, x = q.x - c * 29 * up, y = q.y - HIP - 9 * up - 4;
        if (u > .3) crackle(g, hx, hy, x, y, ramp(u, .3, 1), 1140, now);
        if (u > .35) for (let i = 0; i < 2; i++) bolt(g, x + (rnd(i + floor(now / 50)) - .5) * 200, y - 240, x, y, 1150 + i * 9 + floor(now / 50), 2 + 4 * ramp(u, .35, 1), H.hot, 2);
        for (let i = 0; i < 14; i++) { const a = rnd(i + 1160) * TAU, R = 40 + 90 * rnd(i + 1161), lift = ((rnd(i + 1162) + e.t * 1.1) % 1) * 46 * u, px = q.x + cos(a) * R, py = q.y + sin(a) * R * .45 - lift, z = 2 + 3 * rnd(i + 1163); poly(g, [[px - z, py], [px, py - z * 1.2], [px + z, py + 1], [px, py + z * .8]], i % 2 ? H.stone : H.dust, H.ink); }
        if (u > .75) star(g, x, y, 10 + 30 * ramp(u, .75, 1) * (floor(now / 45) % 2 ? 1 : .8), H.white, e.t * 5, H.hot);
      },
    },
    // it lands: a pillar of blue lightning out of the ground, rubble thrown to the sky, and the club stays in the hole
    hass2: {
      dim: (e) => .82 * (1 - ramp(e.t, .5, .85)),
      ground(g, e) {
        const fade = 1 - ramp(e.t, 1.2, e.dur), k = out(ramp(e.t, 0, .16)); if (fade <= 0) return;
        const hole = (r, col) => poly(g, Array.from({ length: 14 }, (_, i) => { const a = i * TAU / 14, j = .8 + .35 * rnd(i + 1200); return [e.x + cos(a) * r * j * k, e.y + sin(a) * r * j * k * .5]; }), col, null);
        hole(56 * (.5 + .5 * fade), H.ink); hole(30 * fade, H.deep);
        for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + rnd(i + 1210) * .3; crack(g, e.x + cos(a) * 30 * k, e.y + sin(a) * 15 * k, a, (90 + 90 * rnd(i + 1211)) * out(ramp(e.t, 0, .2)) * (.6 + .4 * fade), 1220 + i * 13, (i % 3 === 0 ? 12 : 8) * fade, i % 2 ? H.hot : H.deep); }
      },
      over(g, e, now) {
        const M = HASS.hass2, t = e.t, x = e.x, y = e.y, f = floor(now / 45), P = e.q;
        // the pillar, shooting up out of the point of impact
        const pill = 1 - ramp(t, .34, .8), rise = out(ramp(t, 0, .1));
        if (pill > 0) {
          const w = 42 * pill * (f % 2 ? 1 : .84), top = y - 460 * rise;
          const column = (ww, col, rim, seed) => { const L = [], R = []; for (let i = 0; i <= 9; i++) { const k = i / 9, py = y + (top - y) * k, j = ww * (i ? .8 + .4 * rnd(seed + i + f) : 1.2); L.push([x - j, py]); R.push([x + j, py]); } poly(g, [...L, ...R.reverse()], col, rim); };
          column(w * 1.5, H.deep, H.ink, 1230); column(w, H.hot, null, 1240); column(w * .55, H.ice, null, 1250); column(w * .24, H.white, null, 1260);
          for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1; bolt(g, x + side * w * .6, y - 20 - 50 * i, x + side * (w + 40 + 60 * rnd(i + f)), y - 60 - 55 * i - 30 * rnd(i + f + 4), 1270 + i * 7 + f, 7 * pill, i % 3 ? H.hot : H.ice, 1); }
          burst(g, x, y - 4, 70 * rise * pill + 6, 1280 + f, H.hot, H.ink, .55); burst(g, x, y - 4, 44 * rise * pill + 4, 1290 + f, H.white, null, .55);
        }
        for (const [lag, size, w, col] of [[0, 165, 14, H.white], [.08, 180, 11, H.ice], [.18, 195, 9, H.hot]]) if (t >= lag) shock(g, x, y, 20 + size * out(ramp(t - lag, 0, .45)), w * (1 - ramp(t - lag, .1, .45)), col);
        const live = 1 - ramp(t, .3, .9);
        if (live > 0) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + rnd(i + 1300), l = (110 + 90 * rnd(i + 1301)) * out(ramp(t, 0, .2)); bolt(g, x, y - 6, x + cos(a) * l, y + sin(a) * l * .55 - 6, 1310 + i * 19 + floor(now / 60), (i % 3 === 0 ? 9 : 5) * live, i % 3 === 1 ? H.ice : H.hot, i % 2 ? 2 : 1); }
        // the ground thrown up
        stones(g, x, y, t, 30, 1320, 180, 130);
        for (let i = 0; i < 18; i++) { const life = .8 + .4 * rnd(i + 1330), k = t / life; if (k >= 1) continue; const px = x + (rnd(i + 1331) - .5) * 260 * out(k), py = y - (150 + 230 * rnd(i + 1332)) * 4 * k * (1 - k) * .6, z = (5 + 9 * rnd(i + 1333)) * (1 - k * .4), turn = t * (5 + 6 * rnd(i + 1334)); poly(g, [0, 1.5, 3.1, 4.6].map((a) => [px + cos(turn + a) * z, py + sin(turn + a) * z]), i % 3 ? H.stone : H.dust, H.ink); }
        // the club in the hole: broken ground heaped round its head, until it is torn out
        const holding = P.state === 'attack' && P.move && P.move.clip === 'cast:hass2';
        if (holding && t < M.pull) {
          const tx = P.x + cos(P.face) * 29, ty = P.y + 8 + sin(P.face) * 16;
          for (let i = 0; i < 9; i++) { const px = tx + (i - 4) * 4.5 + (rnd(i + 1340) - .5) * 5, py = ty + (rnd(i + 1341) - .3) * 7, z = 3 + 4 * rnd(i + 1342) * (1 - abs(i - 4) / 6); poly(g, [[px - z, py + 2], [px - z * .3, py - z], [px + z * .8, py - z * .4], [px + z, py + 2]], i % 2 ? H.stone : H.dust, H.ink); }
          if (t > .45) crackle(g, tx - cos(P.face) * 14, ty - 12, tx, ty - 2, .5 * (1 - ramp(t, .6, M.pull)), 1350, now);
        }
        // torn free: the ground comes away with it
        if (t >= M.pull) { const q = t - M.pull, tx = x, ty = y + 6; stones(g, tx, ty, q, 14, 1360, 60, 56); shock(g, tx, ty, 8 + 50 * out(ramp(q, 0, .25)), 4 * (1 - ramp(q, .05, .25)), H.ice); }
      },
    },
  };

  SWORDS.add({ by: { hassaikai: ['hass1', 'hass2'] }, moves: HASS, casts: CASTS, draw: DRAW });
})();
