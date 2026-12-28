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
  // Conqueror's Haki round Kaido's club: black lightning with a violet edge and a white heart
  const H = { ink: '#0b0614', deep: '#4a1c86', hot: '#b44cf0', pink: '#ff5aa0', white: '#fdf0ff', stone: '#8a7a6a', dust: '#c8b89a' };
  // a jagged bolt from one point to another, with a fork or two
  function bolt(g, x0, y0, x1, y1, seed, w, col = H.hot, forks = 0) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 4 || w < 1) return;
    const n = max(3, min(11, floor(L / 26))), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, pts = [[x0, y0]];
    for (let i = 1; i < n; i++) { const k = (rnd(seed + i) - .5) * min(44, L * .22); pts.push([x0 + (x1 - x0) * i / n + nx * k, y0 + (y1 - y0) * i / n + ny * k]); }
    pts.push([x1, y1]);
    stroke(g, pts, w + 4, H.ink); stroke(g, pts, w, col); if (w > 3) stroke(g, pts, 2, H.white);
    for (let f = 0; f < forks; f++) { const [px, py] = pts[1 + floor(rnd(seed + f + 31) * (n - 1))], a = atan2(y1 - y0, x1 - x0) + (f % 2 ? 1 : -1) * (.5 + rnd(seed + f + 37)), l = L * (.14 + .2 * rnd(seed + f + 41)); bolt(g, px, py, px + cos(a) * l, py + sin(a) * l, seed + 50 + f * 13, max(2, w * .5), col); }
  }
  // the eight sides of the eight trigrams, lying on the ground
  function octagon(g, x, y, r, w, col, turn = 0, flat = .5) { if (w < 1 || r < 4) return; const pts = []; for (let i = 0; i <= 8; i++) { const a = turn + i * PI / 4; pts.push([x + cos(a) * r, y + sin(a) * r * flat]); } stroke(g, pts, w + 4, H.ink); stroke(g, pts, w, col); }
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
  // lightning crawling over the head of the club while the Haki gathers
  function sparks(g, x, y, t, u, seed, now) { const f = floor(now / 50); for (let i = 0; i < 5; i++) { const a = rnd(seed + i + f * 7) * TAU, R = (14 + 34 * u) * (.5 + rnd(seed + i + f)); bolt(g, x, y, x + cos(a) * R, y + sin(a) * R * .75, seed + i + f * 11, 2 + 2 * u, i % 3 === 0 ? H.pink : H.hot); } }

  // ================= Kaido's club =================
  const HASS = {
    // Raimei Hakke: gone, and already there, the club swinging
    hass1: {
      name: 'Thunder Bagua', m: 3.6, wu: .62, act: .12, rec: .62, stam: 42, stag: 120, knock: 240, cd: 12, dash: 150, half: 30, radius: 66, tone: [70, 420],
      tick(p, mv, dt, W) {
        const M = HASS.hass1; if (p.t < mv.wu) return;
        if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        const G = mv.go; if (G.t >= 1) return;
        G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
        if (G.t < 1) return;
        // whoever was run over, and whoever stands in the swing at the end of the run: once each
        const c = cos(G.a), s = sin(G.a), ex = p.x + c * 26, ey = p.y + s * 26; let n = 0;
        for (const e of W.targets()) { const dx = e.x - G.x, dy = e.y - G.y, along = max(0, min(G.d, dx * c + dy * s)); if (close(e, G.x + c * along, G.y + s * along, M.half) || close(e, ex, ey, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } }
        if (n) { W.freeze(.18); W.shake(9); }
      },
      see(W, q, S) {
        const M = HASS.hass1, gone = max(0, min(1, (q.t - M.wu) / M.act)); let { x, y } = S; if (gone > 0) { x -= cos(S.a) * M.dash * gone; y -= sin(S.a) * M.dash * gone; }
        const d = q === W.player ? reach(W, q.x, q.y, S.a, M.dash) : M.dash;
        loud(W, S.near, () => { W.noise(.2, .22, 5200); W.tone(1600, .14, 'sawtooth', .08, -1300); W.later(M.act, () => { W.noise(.55, .34, 900); W.noise(.3, .24, 4200); W.tone(52, .8, 'sawtooth', .22, -30); W.shake(15); }); });
        return { k: 'hass1', ...S, x, y, d, t: 0, dur: 1.35 };
      },
    },
    // Kosanze Ragnaraku: up, both hands, and the whole weight of it brought down
    hass2: {
      name: 'Ragnaraku', m: 5.2, wu: 1.02, act: .1, rec: .75, stam: 56, stag: 150, knock: 260, cd: 24, leap: 80, radius: 72, wave: 165, share: .45, tone: [45, 500],
      tick(p, mv, dt, W) {
        const M = HASS.hass2;
        if (!mv.go && p.t >= .3) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.leap), t: 0 };
        const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / (mv.wu - .3)); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .1); }
        if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * 30, y = p.y + sin(p.face) * 22, under = new Set(); let n = 0;
        for (const e of W.targets()) if (close(e, x, y, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); under.add(e); n++; }
        if (n) { W.freeze(.24); W.shake(12); }
        // the shock runs out over the ground and reaches the ones who stand farther off
        SWORDS.after(.16, (W2) => { for (const e of W2.targets()) if (!under.has(e) && close(e, x, y, M.wave)) W2.damage(e, { ...mv, m: mv.m * M.share, type: 'skill' }, atan2(e.y - y, e.x - x)); });
      },
      see(W, q, S) {
        const x = q.x + cos(S.a) * 30, y = q.y + sin(S.a) * 22;
        loud(W, S.near, () => { W.tone(38, 1.3, 'sawtooth', .26, -18); W.noise(.8, .38, 420); W.noise(.35, .28, 3200); W.shake(18); W.later(.16, () => { W.noise(.9, .3, 1200); W.tone(60, .9, 'square', .14, -35); W.shake(12); }); W.later(.42, () => { W.noise(.6, .2, 2400); W.shake(7); }); });
        return { k: 'hass2', ...S, x, y, t: 0, dur: 1.9 };
      },
    },
  };

  // the body: r / l = hands, ang = the club (0 forward, -90 up, 180 behind). Times: 0-1 wind-up, 1-2 the blow, 2-3 after
  const CASTS = {
    // the club trails far behind, the body drops low, then one hand carries it all the way through
    hass1: [[0, {}], [.3, { r: [-4, 4], ang: 196, l: [4, 4], lean: 1, crouch: 4, wide: 8 }], [.85, { r: [-9, 3], ang: 184, l: [8, 3], lean: 7, crouch: 7, wide: 11 }], [1, { r: [-9, 3], ang: 180, l: [8, 3], lean: 11, crouch: 6, wide: 11 }], [1.5, { r: [-6, 2], ang: 176, l: [6, 4], lean: 12, crouch: 4, wide: 11 }], [1.95, { r: [13, 1], ang: -8, l: [-8, 5], lean: 9, crouch: 5, wide: 12 }], [2.25, { r: [8, -6], ang: -96, l: [-7, 6], lean: 2, crouch: 4, wide: 11 }], [2.6, { r: [4, -5], ang: -120, l: [-3, 7], lean: 0, crouch: 2, wide: 7 }], [3, {}]],
    // gathers low, leaps, hangs with the club over the head, and comes down with it
    hass2: [[0, {}], [.22, { r: [4, 7], ang: 40, l: [2, 7], lean: 5, crouch: 8, wide: 9 }], [.5, { r: [2, -8], ang: -104, l: [4, -7], lean: -2, wide: 6, hop: 30 }], [.82, { r: [-4, -11], ang: -176, l: [-1, -10], lean: -9, wide: 6, hop: 48 }], [.95, { r: [-5, -11], ang: -190, l: [-2, -10], lean: -10, wide: 6, hop: 46 }], [1.12, { r: [12, 7], ang: 38, l: [9, 6], lean: 12, crouch: 9, wide: 12, hop: 0 }], [2.35, { r: [12, 9], ang: 46, l: [9, 8], lean: 10, crouch: 8, wide: 12 }], [3, {}]],
  };

  const DRAW = {
    // the world dims, violet light runs into the head of the club and black lightning starts to crawl over it
    hass1charge: {
      dim: (e) => .6 * ramp(e.t, 0, HASS.hass1.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, HASS.hass1.wu), c = cos(q.face), s = sin(q.face), x = q.x - c * 30, y = q.y - HIP + 3 - s * 22;
        inward(g, x, y, e.t, u, 810, 24, H.hot);
        octagon(g, q.x, q.y, 80 - 50 * u, 2 + 2 * u, H.hot, e.t * 3); octagon(g, q.x, q.y, 130 - 88 * u, 2, H.deep, -e.t * 4);
        sparks(g, x, y, e.t, u, 820, now);
        // the air over him turns: stones lift off the ground
        for (let i = 0; i < 14; i++) { const k = (rnd(i + 830) + e.t * 1.5) % 1, px = q.x + (rnd(i + 840) - .5) * 90, py = q.y + 8 - k * 46 * u, z = 2 + 3 * rnd(i + 850) * (1 - k); poly(g, [[px - z, py], [px, py - z * 1.3], [px + z, py + 1], [px, py + z * .7]], i % 2 ? H.stone : H.dust, H.ink); }
        if (u > .6) { const r = 8 + 30 * ramp(u, .6, 1) * (floor(now / 40) % 2 ? 1 : .7); star(g, x, y, r, H.white, e.t * 4, H.hot); }
      },
    },
    // a thunderbolt along the ground, then the clap where it stops
    hass1: {
      dim: (e) => .62 * (1 - ramp(e.t, .6, 1.1)),
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, HASS.hass1.act)), fade = 1 - ramp(e.t, .8, e.dur), far = e.d * k; if (far < 8) return;
        blade(g, e.x - c * 8, e.y - s * 8, e.x + c * (far + 20), e.y + s * (far + 20), 16 * fade, H.ink, H.deep, null);
        for (let i = 1; i * 22 < far; i++) { const px = e.x + c * i * 22, py = e.y + s * i * 22; crack(g, px, py, e.a + (i % 2 ? 1 : -1) * (1.2 + rnd(i + 900) * .5), (18 + 26 * rnd(i + 901)) * fade, 910 + i * 7, 5 * fade, null); }
        const q = e.t - HASS.hass1.act; if (q < 0) return;
        const x = e.x + c * (e.d + 22), y = e.y + s * (e.d + 22);
        for (let i = 0; i < 7; i++) crack(g, x, y, e.a + (i - 3) * .62, (60 + 50 * rnd(i + 920)) * out(ramp(q, 0, .09)) * fade, 930 + i * 11, 8 * fade, i % 2 ? H.hot : H.deep);
      },
      over(g, e, now) {
        const M = HASS.hass1, c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, M.act)), y = e.y - HIP, far = e.d * k, hx = e.x + c * far, hy = y + s * far, f = floor(now / 45), q = e.t - M.act;
        // the run: the air torn into streaks, and the bolt of it
        const trail = 1 - ramp(e.t, .14, .42);
        if (trail > 0) {
          for (let i = 0; i < 18; i++) { const off = (rnd(i + 940) - .5) * 58, a0 = rnd(i + 941) * .55, a1 = min(1, a0 + .25 + rnd(i + 942) * .5); blade(g, e.x + c * far * a0 - s * off, y + s * far * a0 + c * off, e.x + c * far * a1 - s * off, y + s * far * a1 + c * off, (3 + 7 * rnd(i + 943)) * trail, i % 3 === 0 ? H.white : i % 3 === 1 ? H.hot : H.deep, i % 3 === 2 ? H.ink : null, null); }
          bolt(g, e.x - c * 24, y - s * 24, hx + c * 14, hy + s * 14, 950 + f, 10 * trail, H.hot, 4);
          bolt(g, e.x - c * 12, y - s * 12 + 10, hx, hy + 6, 970 + f, 5 * trail, H.pink, 2);
        }
        if (q < 0) return;
        // the swing: a huge arc round the front of him
        const x = e.x + c * (e.d + 18), ay = y + s * (e.d + 18), sweep = out(ramp(q, 0, .1)), thin = 1 - ramp(q, .14, .42), R = 70 + 16 * sweep;
        if (thin > 0) for (const [r, w, col, rim] of [[R * 1.08, 20, H.deep, H.ink], [R, 12, H.hot, null], [R * .93, 5, H.white, null]]) {
          const A = [], B = []; for (let i = 0; i <= 18; i++) { const k2 = i / 18, a = e.a + 2.3 - 4.1 * sweep * k2, t = w * thin * sin(k2 * PI * .85 + .15); A.push([x - c * 14 + cos(a) * r, ay - s * 14 + sin(a) * r * .72]); B.push([x - c * 14 + cos(a) * (r - t), ay - s * 14 + sin(a) * (r - t) * .72]); }
          poly(g, [...A, ...B.reverse()], col, rim);
        }
        // the clap of thunder where it lands
        const hitx = x + c * 26, hity = ay + s * 26;
        if (q < .16) { star(g, hitx, hity, 30 + 400 * q, H.white, .3, H.hot); star(g, hitx, hity, 18 + 200 * q, H.white, -.5, H.pink); }
        const live = 1 - ramp(q, .18, .6);
        if (live > 0) for (let i = 0; i < 9; i++) { const a = e.a + (rnd(i + 980) - .5) * 4.4, l = (70 + 130 * rnd(i + 981)) * out(ramp(q, 0, .08)); bolt(g, hitx, hity, hitx + cos(a) * l, hity + sin(a) * l * .7, 990 + i * 17 + floor(now / 55), (i % 3 === 0 ? 9 : 5) * live, i % 4 === 0 ? H.pink : H.hot, i % 2 ? 2 : 0); }
        for (const [lag, size, col] of [[0, 140, H.white], [.07, 175, H.hot], [.15, 200, H.deep]]) if (q >= lag) octagon(g, hitx - c * 6, hity + HIP, 18 + size * out(ramp(q - lag, 0, .4)), 9 * (1 - ramp(q - lag, .05, .4)), col, .39);
        shards(g, hitx, hity, q, 22, 1000, 260, .55, H.hot, H.ink);
        stones(g, hitx, hity + HIP, q, 20, 1010, 110, 60);
        // the Haki left in the air
        if (q > .2 && q < .85) for (let i = 0; i < 5; i++) { const px = e.x + c * e.d * rnd(i + f + 1020) + (rnd(i + f + 1021) - .5) * 70, py = y + s * e.d * rnd(i + f + 1020) + (rnd(i + f + 1022) - .5) * 40; bolt(g, px, py, px + (rnd(i + f + 1023) - .5) * 46, py + (rnd(i + f + 1024) - .5) * 34, 1030 + i + f, 3 * (1 - ramp(q, .5, .85)), H.hot); }
      },
    },
    // high over the ground with a storm gathering on the club
    hass2charge: {
      dim: (e) => .74 * ramp(e.t, 0, HASS.hass2.wu * .55),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, HASS.hass2.wu), c = cos(q.face), rise = ramp(u, .2, .75), x = q.x - c * 24 * rise, y = q.y - HIP - 30 - 48 * rise, f = floor(now / 50);
        octagon(g, q.x, q.y, 130 - 70 * u, 3 + 3 * u, H.hot, e.t * 2.4); octagon(g, q.x, q.y, 180 - 120 * u, 2, H.deep, -e.t * 3); octagon(g, q.x, q.y, 70 - 36 * u, 2, H.pink, e.t * 5);
        inward(g, x, y, e.t, u, 1100, 32, H.hot);
        sparks(g, x, y, e.t, u, 1110, now);
        if (u > .3) {
          // black sky coming down to the iron
          const k = ramp(u, .3, .9);
          for (let i = 0; i < 3; i++) bolt(g, x + (rnd(i + f) - .5) * 260, y - 260, x, y, 1120 + i * 9 + f, (3 + 6 * k) * (f % 3 ? 1 : .6), i ? H.hot : H.pink, 2);
          for (let i = 0; i < 8; i++) { const a = e.t * (7 + i) * (i % 2 ? 1 : -1) + i, r = (20 + i * 5) * (.4 + k); stroke(g, arc(x, y, r, r * .55, i * .4, a, a + 1.7), i < 3 ? 6 : 3, i < 3 ? H.ink : i % 2 ? H.deep : H.hot); }
          for (let i = 0; i < 16; i++) { const a = rnd(i + 1130) * TAU, R = 50 + 90 * rnd(i + 1131), up = ((rnd(i + 1132) + e.t * 1.2) % 1) * 60 * k, px = q.x + cos(a) * R, py = q.y + sin(a) * R * .45 - up, z = 2 + 4 * rnd(i + 1133); poly(g, [[px - z, py], [px, py - z * 1.2], [px + z, py + 1], [px, py + z * .8]], i % 2 ? H.stone : H.dust, H.ink); }
        }
        if (u > .7) star(g, x, y, 14 + 40 * ramp(u, .7, 1) * (f % 2 ? 1 : .8), H.white, e.t * 5, H.hot);
      },
    },
    // it lands: the sky comes down with it, the ground breaks, and the shock goes out in rings
    hass2: {
      dim: (e) => .76 * (1 - ramp(e.t, 1, 1.6)),
      ground(g, e) {
        const fade = 1 - ramp(e.t, 1.25, e.dur), k = out(ramp(e.t, 0, .16)); if (fade <= 0) return;
        const hole = (r, col) => poly(g, Array.from({ length: 14 }, (_, i) => { const a = i * TAU / 14, j = .8 + .35 * rnd(i + 1200); return [e.x + cos(a) * r * j * k, e.y + sin(a) * r * j * k * .5]; }), col, null);
        hole(56 * (.5 + .5 * fade), H.ink); hole(30 * fade, H.deep);
        for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + rnd(i + 1210) * .3; crack(g, e.x + cos(a) * 30 * k, e.y + sin(a) * 15 * k, a, (90 + 90 * rnd(i + 1211)) * out(ramp(e.t, 0, .2)) * (.6 + .4 * fade), 1220 + i * 13, (i % 3 === 0 ? 12 : 8) * fade, i % 2 ? H.hot : H.pink); }
      },
      over(g, e, now) {
        const t = e.t, x = e.x, y = e.y, f = floor(now / 45);
        // the pillar from the sky
        const pill = 1 - ramp(t, .14, .55);
        if (pill > 0) {
          const w = 46 * pill * (f % 2 ? 1 : .82);
          for (const [ww, col, rim] of [[w * 1.7, H.deep, H.ink], [w, H.hot, null], [w * .42, H.white, null]]) poly(g, [[x - ww * .7, y - 380], [x + ww * .7, y - 380], [x + ww * .5, y - 40], [x + ww, y], [x - ww, y], [x - ww * .5, y - 40]], col, rim);
          for (let i = 0; i < 5; i++) bolt(g, x + (rnd(i + f * 3) - .5) * 170, y - 320, x + (rnd(i + f) - .5) * 30, y - 8, 1240 + i * 7 + f, 7 * pill, i % 2 ? H.hot : H.pink, 2);
        }
        if (t < .18) star(g, x, y - 8, 60 + 500 * t, H.white, .2, H.hot);
        // the rings of the eight trigrams
        for (const [lag, size, w, col] of [[0, 165, 14, H.white], [.08, 180, 11, H.hot], [.18, 195, 9, H.pink], [.3, 150, 7, H.deep]]) if (t >= lag) octagon(g, x, y, 20 + size * out(ramp(t - lag, 0, .45)), w * (1 - ramp(t - lag, .1, .45)), col, .39 + lag);
        // bolts crawling out along the ground
        const live = 1 - ramp(t, .3, .95);
        if (live > 0) for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + rnd(i + 1250), l = (110 + 90 * rnd(i + 1251)) * out(ramp(t, 0, .2)); bolt(g, x, y - 6, x + cos(a) * l, y + sin(a) * l * .55 - 6, 1260 + i * 19 + floor(now / 60), (i % 3 === 0 ? 10 : 5) * live, i % 3 === 1 ? H.pink : H.hot, i % 2 ? 2 : 1); }
        // a wall of dust and black wind standing up at the edge of it
        if (t > .1 && t < .8) { const R = 30 + 150 * out(ramp(t, .1, .55)), h = 46 * (1 - ramp(t, .25, .8)); for (let i = 0; i < 26; i++) { const a = i * TAU / 26 + rnd(i + 1270) * .2, px = x + cos(a) * R, py = y + sin(a) * R * .5, hh = h * (.5 + rnd(i + 1271)); blade(g, px, py + 6, px + cos(a) * 14, py - hh, 11 * (1 - ramp(t, .3, .8)), i % 3 === 0 ? H.deep : H.dust, H.ink, null); } }
        stones(g, x, y, t, 34, 1280, 170, 110);
        shards(g, x, y - 10, t, 28, 1300, 340, .7, H.hot, H.ink);
        // and again, smaller: the ground gives a second time
        if (t > .42 && t < .9) { const q = t - .42; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + .4, px = x + cos(a) * 110, py = y + sin(a) * 55; bolt(g, px + (rnd(i + 1310) - .5) * 30, py - 150 * (1 - ramp(q, 0, .3)) - 30, px, py, 1320 + i + f, 7 * (1 - ramp(q, .1, .4)), H.hot, 1); if (q < .2) star(g, px, py, 10 + 90 * q, H.white, i, H.hot); stones(g, px, py, q, 5, 1330 + i * 7, 34, 34); } }
      },
    },
  };

  SWORDS.add({ by: { hassaikai: ['hass1', 'hass2'] }, moves: HASS, casts: CASTS, draw: DRAW });
})();
