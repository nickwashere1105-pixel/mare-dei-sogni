// Mare dei Sogni: the weapons that are not blades (clubs, staffs, tridents, guns) and their two signature moves (F, Y).
// They come in through SWORDS.add (swords.js), which gives them the keys, the cooldowns, the friends' screens and the drawing tools.
'use strict';
(() => {
  const { sin, cos, min, max, floor, hypot, atan2, abs, PI } = Math, TAU = PI * 2;
  const { poly, stroke, blade, rnd, ramp, out, HIP } = SWORDS.pix;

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
  // Nick's rule: one effect is ONE body. Every part of it is a shape in a list, and the list is painted layer by layer
  // (one black line round the whole of it, then deep blue, blue, ice, white), so the parts melt into each other.
  const H = { ink: '#050e22', deep: '#1a43a8', hot: '#3296ff', ice: '#9fdcff', white: '#ffffff', stone: '#8a7a6a', dust: '#c8b89a' };
  // Takeru's light: cold white and pale sea green
  const F = { ink: '#0b1f2a', deep: '#2f7f92', hot: '#72d0d4', ice: '#d4fbf6', white: '#ffffff' };
  // shapes(k) = the polygons of the body, k of their full thickness
  function body(g, shapes, P = H) {
    for (const Q of shapes(1)) poly(g, Q, P.ink, P.ink);
    for (const [k, col] of [[1, P.deep], [.7, P.hot], [.44, P.ice], [.2, P.white]]) for (const Q of shapes(k)) poly(g, Q, col, null);
  }
  // a jagged band from one point to another. width(i from 0 to 1) = half its thickness there; kink = how far its spine wanders
  function band(x0, y0, x1, y1, width, seed, kink = 0, n = 10, edge = .5) {
    const L = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, A = [], B = [];
    for (let i = 0; i <= n; i++) {
      const k = i / n, off = i && i < n ? (rnd(seed + i) - .5) * kink : 0, w = width(k), px = x0 + (x1 - x0) * k + nx * off, py = y0 + (y1 - y0) * k + ny * off, ja = 1 + (rnd(seed + i + 40) - .5) * edge, jb = 1 + (rnd(seed + i + 80) - .5) * edge;
      A.push([px + nx * w * ja, py + ny * w * ja]); B.push([px - nx * w * jb, py - ny * w * jb]);
    }
    return [...A, ...B.reverse()];
  }
  // a tongue of lightning growing out of the body: thick at the root, sharp at the end
  const tongue = (x0, y0, x1, y1, w, seed) => band(x0, y0, x1, y1, (i) => w * (1 - i) + .5, seed, min(30, hypot(x1 - x0, y1 - y0) * .3), 6, .2);
  // a ball with a ragged rim, all one piece
  function ball(x, y, r, seed, flat = .8, n = 24) { return Array.from({ length: n }, (_, i) => { const a = i * TAU / n, R = r * (i % 2 ? .7 + .12 * rnd(seed + i) : .95 + .5 * rnd(seed + i + 40)); return [x + cos(a) * R, y + sin(a) * R * flat]; }); }
  // the lightning wrapped round the club, from the hand (x0, y0) to its head (x1, y1)
  function wrapped(g, x0, y0, x1, y1, u, now) {
    if (u <= .02) return; const f = floor(now / 55), dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    body(g, (k) => {
      const out = [band(x0 + dx * .15, y0 + dy * .15, x1 + dx * .25, y1 + dy * .25, (i) => (2 + 11 * u * sin(i * PI * .85 + .25)) * k, 2000 + f, 5, 9, .9)];
      for (let i = 0; i < 5; i++) { const at = .4 + .65 * rnd(2010 + i + f), px = x0 + dx * at, py = y0 + dy * at, side = i % 2 ? 1 : -1, l = (10 + 22 * u) * (.5 + rnd(2020 + i + f)); out.push(tongue(px, py, px + nx * side * l + dx / L * l * .5, py + ny * side * l + dy / L * l * .5, (2 + 4 * u) * k, 2030 + i * 7 + f)); }
      return out;
    });
  }
  // stones thrown up, falling back
  function stones(g, x, y, t, n, seed, spread, high) {
    for (let i = 0; i < n; i++) {
      const life = .5 + .4 * rnd(seed + i), k = t / life; if (t < 0 || k >= 1) continue;
      const a = rnd(seed + i + 5) * TAU, R = spread * (.25 + .75 * rnd(seed + i + 9)) * out(k), px = x + cos(a) * R, py = y + sin(a) * R * .55 - high * (.4 + rnd(seed + i + 3)) * 4 * k * (1 - k), z = (3 + 6 * rnd(seed + i + 7)) * (1 - k * .5), turn = a + t * 8;
      poly(g, [0, 1.7, 3.3, 4.8].map((q) => [px + cos(turn + q) * z, py + sin(turn + q) * z]), i % 3 ? H.stone : H.dust, H.ink);
    }
  }
  // a living tongue of energy from (x, y) the way (dx, dy): waves run along it towards the point
  function plume(x, y, dx, dy, len, w, t, seed) {
    const L = hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux, A = [], B = [], n = 16;
    for (let i = 0; i <= n; i++) {
      const k = i / n, wid = w * (1 - k) ** .8 * (.45 + .55 * min(1, k * 4)) * (1 + .28 * sin(k * 17 - t * 24 + seed * 1.7) * min(1, k * 2)), sway = sin(k * 8 - t * 17 + seed) * w * .55 * k, px = x + ux * len * k + nx * sway, py = y + uy * len * k + ny * sway;
      A.push([px + nx * wid, py + ny * wid]); B.push([px - nx * wid, py - ny * wid]);
    }
    return [...A, ...B.reverse()];
  }
  // a curved horn, thick at the root, sharp at the end
  function horn(x0, y0, mx, my, x1, y1, w) {
    const A = [], B = [], n = 10;
    for (let i = 0; i <= n; i++) { const k = i / n, m = 1 - k, px = m * m * x0 + 2 * m * k * mx + k * k * x1, py = m * m * y0 + 2 * m * k * my + k * k * y1, tx = m * (mx - x0) + k * (x1 - mx), ty = m * (my - y0) + k * (y1 - my), L = hypot(tx, ty) || 1, wid = w * m ** .75 + .4; A.push([px - ty / L * wid, py + tx / L * wid]); B.push([px + ty / L * wid, py - tx / L * wid]); }
    return [...A, ...B.reverse()];
  }
  // the aura that stands up from the ground round him, behind his body: one pool, the flames growing out of it
  const aura = (x, y, u, t, high, k) => { const out = [pool(x, y + 2, (12 + 30 * u) * k, (4 + 10 * u) * k, t)]; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .3, px = x + cos(a) * (8 + 20 * u), py = y + 2 + sin(a) * (3 + 7 * u), beat = (rnd(2600 + i) + t * 1.9) % 1; out.push(plume(px, py, cos(a) * .22, -1, high * u * (.55 + .45 * rnd(2610 + i)) * (.8 + .35 * sin(beat * PI)), (5 + 6 * u) * k, t, i * 2.3)); } return out; };
  // where the club is in the low stance
  const low = (q) => { const c = cos(q.face), s = sin(q.face); return [q.x + c * 9, q.y - HIP + 7 + s * 4, q.x + c * 34, q.y + 2 + s * 18]; };
  // a fine thread of lightning, one or two pixels thick, from the body outwards
  function thread(g, x0, y0, x1, y1, seed, w = 3) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 6) return; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, pts = [[x0, y0]], n = max(3, floor(L / 14));
    for (let i = 1; i < n; i++) { const k = (rnd(seed + i) - .5) * min(14, L * .14); pts.push([x0 + (x1 - x0) * i / n + nx * k, y0 + (y1 - y0) * i / n + ny * k]); }
    pts.push([x1, y1]); stroke(g, pts, w, H.hot); stroke(g, pts.slice(0, floor(n * .6) + 1), 2, H.ice);
  }
  // threads lying over the floor, all of them grown out of one middle: from = where they leave it, len = how far they get
  const threads = (g, x, y, from, len, seed, n = 9) => { for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(seed + i) * .5, l = len * (.5 + .5 * rnd(seed + i + 9)); if (l <= from + 6) continue; thread(g, x + cos(a) * from, y + sin(a) * from * .45, x + cos(a) * l, y + sin(a) * l * .48, seed + i * 17); } };
  // a smooth flat pool of light
  const pool = (x, y, rx, ry, t = 0) => Array.from({ length: 28 }, (_, i) => { const a = i * TAU / 28, k = 1 + .05 * sin(a * 5 - t * 14); return [x + cos(a) * rx * k, y + sin(a) * ry * k]; });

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

  // ================= Yamato's club =================
  // how far something flies before a wall takes it
  const open = (W, x, y, a, far) => { let d = 0; while (d < far && W.clear(x, y, x + cos(a) * (d + 8), y + sin(a) * (d + 8))) d += 8; return min(far, d); };
  const TAKE = {
    // Narikabura: the club swung through the air, and what it pushes flies on like a whistling arrow, through everyone
    take1: {
      name: 'Narikabura', m: 3, wu: .6, act: .1, rec: .55, stam: 30, stag: 80, knock: 210, cd: 9, speed: 540, half: 24, range: 300, tone: [220, 700],
      tick(p, mv, dt, W) { if (p.t >= mv.wu && !mv.loosed) { mv.loosed = 1; SWORDS.fly(p, mv); } },
      see(W, q, S) {
        const M = TAKE.take1, x = q.x + cos(S.a) * 16, y = q.y + sin(S.a) * 12, d = open(W, x, y, S.a, M.range);
        loud(W, S.near, () => { W.noise(.18, .3, 2600); W.tone(1900, .5, 'sine', .14, -900); W.tone(120, .35, 'sawtooth', .18, -70); W.shake(9); });
        return { k: 'take1', ...S, x, y, d, t: 0, dur: d / M.speed + .22 };
      },
    },
    // Shinsoku Hakujaku: a winding white streak, faster than the eye, that ends behind everyone it passed
    take2: {
      name: 'White Snake Dash', m: 3.8, wu: .5, act: .24, rec: .7, stam: 48, stag: 110, knock: 200, cd: 18, dash: 200, half: 40, sway: 26, tone: [300, 800],
      tick(p, mv, dt, W) {
        const M = TAKE.take2; if (p.t < mv.wu) return;
        if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0, hit: new Set() };
        const G = mv.go; if (G.t >= 1) return;
        G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
        const c = cos(G.a), s = sin(G.a);
        for (const e of W.targets()) { if (G.hit.has(e)) continue; const along = max(0, min(G.d * G.t, (e.x - G.x) * c + (e.y - G.y) * s)); if (!close(e, G.x + c * along, G.y + s * along, M.half)) continue; G.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, G.a); W.freeze(.06); W.shake(6); }
      },
      see(W, q, S) {
        const M = TAKE.take2, gone = max(0, min(1, (q.t - M.wu) / M.act)); let { x, y } = S; if (gone > 0) { x -= cos(S.a) * M.dash * gone; y -= sin(S.a) * M.dash * gone; }
        const d = q === W.player ? reach(W, q.x, q.y, S.a, M.dash) : M.dash;
        loud(W, S.near, () => { W.noise(.3, .24, 6400); W.tone(700, .28, 'sine', .14, 900); W.later(M.act, () => { W.noise(.35, .3, 1800); W.tone(90, .5, 'sawtooth', .18, -50); W.shake(11); }); });
        return { k: 'take2', ...S, x, y, d, t: 0, dur: M.act + .55 };
      },
    },
  };

  // the pirate is not there while running: only the trail of it
  const DASH = { 'cast:hass1': HASS.hass1, 'cast:take2': TAKE.take2 };
  const gone = (p) => { const M = p.state === 'attack' && p.move && DASH[p.move.clip]; return !!M && p.t >= M.wu && p.t < M.wu + M.act; };
  window.ARMS = { gone };

  // the body: r / l = hands, ang = the club (0 forward, -90 up, 180 behind). Times: 0-1 wind-up, 1-2 the blow, 2-3 after
  const LOW = { r: [9, 7], ang: 28, l: [-8, 6], lean: 9, crouch: 10, wide: 13 }, IN = { r: [12, 9], ang: 46, l: [9, 8], lean: 11, crouch: 9, wide: 12 };
  const CASTS = {
    // the club pulled far behind the body, one hand carries it all the way through, and it ends low
    hass1: [[0, {}], [.35, { r: [-7, 4], ang: 194, l: [5, 4], lean: 2, crouch: 5, wide: 9 }], [.8, { r: [-12, 3], ang: 182, l: [9, 3], lean: 8, crouch: 8, wide: 12 }], [1, { r: [-12, 3], ang: 180, l: [9, 3], lean: 12, crouch: 7, wide: 12 }], [1.7, { r: [-6, 2], ang: 176, l: [6, 4], lean: 13, crouch: 5, wide: 12 }], [2, { r: [13, 2], ang: -6, l: [-8, 5], lean: 10, crouch: 8, wide: 13 }], [2.12, LOW], [2.82, LOW], [3, {}]],
    // the club goes up over the head with both hands, comes down, stays in the ground, and is torn out
    hass2: [[0, {}], [.3, { r: [6, 0], ang: -40, l: [5, 2], lean: 1, crouch: 5, wide: 9 }], [.66, { r: [0, -10], ang: -125, l: [2, -9], lean: -5, crouch: 1, wide: 10 }], [1, { r: [-5, -11], ang: -188, l: [-2, -10], lean: -10, crouch: 2, wide: 10 }], [1.35, IN], [2.6, IN], [2.72, { r: [9, 8], ang: 44, l: [7, 8], lean: -4, crouch: 8, wide: 13 }], [2.86, { r: [7, -4], ang: -52, l: [5, -2], lean: -7, crouch: 2, wide: 10 }], [3, {}]],
  };

  // Narikabura: a flick of the whole club from over the shoulder through to the front
  CASTS.take1 = [[0, {}], [.45, { r: [-6, -4], ang: 214, l: [6, 2], lean: -3, crouch: 4, wide: 10 }], [1, { r: [-9, -5], ang: 224, l: [8, 1], lean: -5, crouch: 6, wide: 12 }], [1.6, { r: [13, 1], ang: -4, l: [-7, 5], lean: 9, crouch: 8, wide: 13 }], [2.55, { r: [9, 8], ang: 34, l: [-8, 6], lean: 8, crouch: 7, wide: 12 }], [3, {}]];
  // the dash: coiled low, gone, and standing at the far end with the club swung out
  CASTS.take2 = [[0, {}], [.5, { r: [-9, 6], ang: 170, l: [6, 6], lean: 9, crouch: 11, wide: 13 }], [1, { r: [-11, 6], ang: 176, l: [8, 6], lean: 13, crouch: 12, wide: 14 }], [2, { r: [12, 2], ang: -10, l: [-8, 5], lean: 10, crouch: 8, wide: 13 }], [2.7, { r: [10, -4], ang: -48, l: [-7, 5], lean: 5, crouch: 6, wide: 12 }], [3, {}]];

  // the frost that gathers round the head of the club while it is drawn back
  function frost(g, e, M, ang, now) {
    const q = e.q, u = ramp(e.t, 0, M.wu), c = cos(q.face) < -.2 ? -1 : 1, a = ang * PI / 180, x = q.x + c * (-9 + cos(a) * 24), y = q.y - HIP - 4 + sin(a) * 24, f = floor(now / 60);
    g.save(); g.globalAlpha *= .35; body(g, (k) => aura(q.x, q.y, u, e.t, 34, k), F); g.restore();
    if (u > .25) body(g, (k) => [ball(x, y, 11 * u * k, 3000 + f, .85, 16), ...[0, 1, 2, 3].map((i) => plume(x, y, cos(i * TAU / 4 + e.t * 7), sin(i * TAU / 4 + e.t * 7), (10 + 12 * u) * u, 3.5 * u * k, e.t, i))], F);
  }

  const DRAW = {
    take1charge: {
      dim: (e) => .3 * ramp(e.t, 0, TAKE.take1.wu * .8),
      over(g, e, now) { frost(g, e, TAKE.take1, 224, now); },
    },
    // one arrow of pressed air: a swept head, the tail streaming out of its notch
    take1: {
      dim: (e) => .3 * (1 - ramp(e.t, e.dur - .25, e.dur)),
      over(g, e, now) {
        const M = TAKE.take1, c = cos(e.a), s = sin(e.a), far = min(e.d, M.speed * e.t), die = ramp(e.t, e.d / M.speed, e.dur), thin = 1 - die, x = e.x + c * (far + 10), y = e.y - HIP + s * (far + 10), t = e.t;
        if (thin <= .03) return;
        const grow = out(ramp(t, 0, .09)), w = 26 * grow * (1 + .5 * die) * thin, at = (u, v) => [x + c * u - s * v, y + s * u + c * v], len = min(far + 16, 110);
        body(g, (k) => [
          [at(20 * k, 0), at(4, -w * .45 * k), at(-20 * grow, -w * k - 2), at(-8, -w * .3 * k), at(-12, 0), at(-8, w * .3 * k), at(-20 * grow, w * k + 2), at(4, w * .45 * k)],
          plume(...at(2, 0), -c, -s, len, 10 * thin * k, t, 1),
          ...[-1, 1].map((v) => plume(...at(-6 * grow, v * w * .42), -c, -s, len * .6, 7 * thin * k, t, 2 + v)),
        ], F);
      },
    },
    take2charge: {
      dim: (e) => .35 * ramp(e.t, 0, TAKE.take2.wu * .8),
      over(g, e, now) { frost(g, e, TAKE.take2, 176, now); },
    },
    // one winding ribbon from where he stood to where he stands; its tail runs after its head
    take2: {
      dim: (e) => .35 * (1 - ramp(e.t, .45, e.dur)),
      over(g, e, now) {
        const M = TAKE.take2, c = cos(e.a), s = sin(e.a), t = e.t, head = ramp(t, 0, M.act), tail = ramp(t, M.act * .7, e.dur - .05), die = ramp(t, M.act + .2, e.dur);
        if (tail >= head || die >= 1) return;
        const at = (u) => { const v = sin(u * PI * 3) * M.sway * min(1, (1 - u) * 4, u * 6); return [e.x + c * e.d * u - s * v, e.y - HIP + s * e.d * u + c * v]; };
        const ribbon = (k) => { const A = [], B = [], n = 34; for (let i = 0; i <= n; i++) { const m = i / n, u = tail + (head - tail) * m, [x, y] = at(u), [x2, y2] = at(u + .012), [x1, y1] = at(u - .012), L = hypot(x2 - x1, y2 - y1) || 1, w = (2 + 11 * m ** 1.3 * (m > .93 ? 1 - (m - .93) * 9 : 1)) * (1 - die * .7) * k; A.push([x - (y2 - y1) / L * w, y + (x2 - x1) / L * w]); B.push([x + (y2 - y1) / L * w, y - (x2 - x1) / L * w]); } return Array.from({ length: 11 }, (_, j) => [...A.slice(j * 3, j * 3 + 5), ...B.slice(j * 3, j * 3 + 5).reverse()]); }; // in pieces: poly() reads one long thin winding shape as a needle and joins its tips
        const [hx, hy] = at(head), q = t - M.act;
        body(g, (k) => {
          const list = ribbon(k);
          // the blow at the end of the run breaks out of the head of the ribbon
          if (q > 0 && q < .3) { const r = out(ramp(q, 0, .12)), thin = 1 - ramp(q, .1, .3); list.push(ball(hx, hy, 16 * r * thin * k, 3100, .85, 16)); for (let i = 0; i < 6; i++) { const an = e.a + (i - 2.5) * .62; list.push(plume(hx, hy, cos(an), sin(an), (26 + 30 * rnd(3110 + i)) * r * thin, 9 * (.4 + .6 * thin) * k, t, i)); } }
          return list;
        }, F);
      },
    },
    // the world dims and blue lightning wraps the spikes, more and more of it
    hass1charge: {
      dim: (e) => .4 * ramp(e.t, 0, HASS.hass1.wu * .8),
      over(g, e, now) {
        const u0 = ramp(e.t, 0, HASS.hass1.wu); if (u0 > .12) { g.save(); g.globalAlpha *= .35; body(g, (k) => aura(e.q.x, e.q.y, u0, e.t, 40, k)); g.restore(); }
        const q = e.q, u = ramp(e.t, 0, HASS.hass1.wu), c = cos(q.face), s = sin(q.face);
        wrapped(g, q.x - c * 12, q.y - HIP + 3 - s * 8, q.x - c * 36, q.y - HIP + 3 - s * 24, u, now);
      },
    },
    // one comet: the trail of the run streams out behind, the swing breaks forward out of its head in a wave of blue fire
    hass1: {
      dim: (e) => .4 * (1 - ramp(e.t, .7, 1.1)),
      ground(g, e) {
        const M = HASS.hass1, c = cos(e.a), s = sin(e.a), far = e.d * out(ramp(e.t, 0, M.act)), fade = 1 - ramp(e.t, .7, e.dur), q = e.t - M.act; if (far < 8 || fade <= 0) return;
        // the burnt road and the hole at its end are one mark
        poly(g, band(e.x, e.y, e.x + c * (far + 30), e.y + s * (far + 30), (i) => (2 + 9 * i) * fade, 2100, 4, 10, .5), H.ink, null);
        if (q > 0) poly(g, ball(e.x + c * (e.d + 36), e.y + s * (e.d + 36), 62 * out(ramp(q, 0, .1)) * fade, 2110, .45), H.ink, null);
      },
      over(g, e, now) {
        const M = HASS.hass1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, far = e.d * out(ramp(e.t, 0, M.act)), f = floor(now / 50), q = e.t - M.act, t = e.t;
        const bx = e.x + c * (e.d + 30), by = y + s * (e.d + 30), die = ramp(e.t, M.act + .3, M.act + .66);
        if (die < 1 && far > 10) {
          const hx = q < 0 ? e.x + c * (far + 14) : bx, hy = q < 0 ? y + s * (far + 14) : by, tail = out(ramp(q, .08, .46)), tx = e.x - c * 26 + (hx - e.x + c * 26) * tail, ty = y - s * 26 + (hy - y + s * 26) * tail;
          const grow = out(ramp(q, 0, .14)), R = q < 0 ? 0 : max(20, 44 * grow) * (1 - die), thin = 1 - die;
          body(g, (k) => {
            const list = [band(tx, ty, hx, hy, (i) => (3 + 17 * i * i + 2 * sin(i * 17 - t * 40)) * thin * k, 2120 + f, 5, 16, .4)];
            // streamers torn off the back of the run
            for (let i = 0; i < 4; i++) { const at = .3 + .65 * (i / 6), side = i % 2 ? 1 : -1, px = tx + (hx - tx) * at, py = ty + (hy - ty) * at, l = (30 + 40 * rnd(2640 + i)) * at; list.push(plume(px, py, -c - s * side * .34, -s + c * side * .34, l, (3 + 4 * at) * thin * k, t, i * 1.9)); }
            if (q < 0) list.push(ball(hx, hy, 19 * k, 2130 + f));
            else {
              list.push(ball(bx, by, R * k, 2140 + f));
              // the blow goes on through: a lance of force ahead of him and fire bursting to both sides
              list.push(plume(bx - c * 14, by - s * 14, c, s, 40 + 110 * grow, 24 * thin * k, t, 3));
              for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, an = e.a + side * (.42 + .66 * floor(i / 2) + .16 * rnd(2150 + i)), l = (32 + 46 * rnd(2160 + i)) * (1.25 - .13 * floor(i / 2)) * grow; list.push(plume(bx, by, cos(an), sin(an) * .8, l + 14, (15 - floor(i / 2) * 2) * thin * k, t, i * 2.7)); }
            }
            return list;
          });
          if (q >= 0) for (let i = 0; i < 2; i++) { const an = e.a + (rnd(2660 + i + f) - .5) * 4.6, l = (90 + 100 * rnd(2670 + i + f)) * grow * thin; thread(g, bx + cos(an) * R * .6, by + sin(an) * R * .45, bx + cos(an) * (R * .6 + l), by + sin(an) * (R * .45 + l * .7), 2680 + i * 9 + f, 3); }
        }
        // the low stance: the lightning that is left clings to the club
        const P = e.q; if (q > .2 && P.state === 'attack' && P.move && P.move.clip === 'cast:hass1') { const [hx, hy, tx, ty] = low(P); wrapped(g, hx, hy, tx, ty, .75 * (1 - ramp(e.t, .75, 1.05)), now); }
      },
    },
    // the light goes out; a pool of blue light gathers at his feet, fine threads run out of it, the club takes a charge
    hass2charge: {
      dim: (e) => .6 * ramp(e.t, 0, HASS.hass2.wu * .6),
      ground(g, e) {
        const q = e.q, u = ramp(e.t, 0, HASS.hass2.wu), f = floor(e.t * 14);
        threads(g, q.x, q.y + 2, 10 + 18 * u, 140 * out(u), 2200 + f);

      },
      over(g, e, now) {
        const au = ramp(e.t, 0, HASS.hass2.wu); if (au > .1) { g.save(); g.globalAlpha *= .35; body(g, (k) => aura(e.q.x, e.q.y, au, e.t, 58, k)); g.restore(); }
        // where the club is at this very moment (the hands and the angle of its cast)
        const q = e.q, u = ramp(e.t, 0, HASS.hass2.wu), c = cos(q.face) < -.2 ? -1 : 1, K = [[0, 4, 8, 20], [.3, 6, 0, -40], [.66, 0, -10, -125], [1, -5, -11, -188]], i = max(1, K.findIndex((k) => k[0] >= u)), [t0, x0, y0, a0] = K[i - 1], [t1, x1, y1, a1] = K[i], m = ramp(u, t0, t1), an0 = (a0 + (a1 - a0) * m) * PI / 180;
        const hx = q.x + c * (x0 + (x1 - x0) * m), hy = q.y - HIP + y0 + (y1 - y0) * m, x = hx + c * cos(an0) * 24, y = hy + sin(an0) * 24;
        // only fine threads crawl round the head of the club
        const k = ramp(u, .3, 1), f = floor(now / 60); if (k > 0) for (let i = 0; i < 4; i++) { const at = .55 + .45 * rnd(2250 + i + f), px = hx + (x - hx) * at, py = hy + (y - hy) * at, an = rnd(2260 + i + f * 3) * TAU, R = 7 + 13 * k; thread(g, px, py, px + cos(an) * R, py + sin(an) * R * .8, 2270 + i + f * 7, 2); }
      },
    },
    // it lands: one smooth pillar of blue light, sweeping down into a pool on the ground, fine threads running off it
    hass2: {
      dim: (e) => .6 * (1 - ramp(e.t, .55, .9)),
      ground(g, e) {
        const fade = 1 - ramp(e.t, 1.2, e.dur), k = out(ramp(e.t, 0, .16)); if (fade <= 0) return;
        poly(g, pool(e.x, e.y, 58 * k * (.5 + .5 * fade), 26 * k * (.5 + .5 * fade)), H.ink, null);
        for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + rnd(2310 + i) * .4, l = (100 + 50 * rnd(2320 + i)) * out(ramp(e.t, 0, .2)); poly(g, tongue(e.x, e.y, e.x + cos(a) * l, e.y + sin(a) * l * .5, 5 * fade, 2330 + i * 7), H.ink, null); }
      },
      over(g, e, now) {
        const M = HASS.hass2, t = e.t, x = e.x, y = e.y, f = floor(now / 70), P = e.q;
        const rise = out(ramp(t, 0, .12)), die = ramp(t, .5, 1.0), pill = 1 - die;
        if (pill > 0) {
          const w = 19 * pill, top = y - 470 * rise, spread = out(ramp(t, 0, .38)), crown = out(ramp(t, .02, .2)) * (1 - ramp(t, .34, .8));
          threads(g, x, y, 60 * pill, (60 + 80 * spread) * (1 - ramp(t, .55, 1)), 2350 + f, 7);
          body(g, (k) => {
            const list = [
              // the column: its sides wave upwards and curve out where it leaves the ground
              band(x, y + 3, x, top, (i) => w * k * (1 + 2.1 * (1 - min(1, i * 5)) ** 3 + .16 * sin(i * 24 - t * 30) + .08 * sin(i * 57 - t * 47)), 2340, 0, 36, 0),
              pool(x, y + 2, (22 + 62 * spread) * pill * k, (8 + 18 * spread) * pill * k, t),
            ];
            // fire peeling off its sides and climbing with it
            for (let i = 0; i < 5; i++) { const at = (rnd(2700 + i) + t * 1.7) % 1, side = i % 2 ? 1 : -1; list.push(plume(x + side * w * .5, y - 26 - at * 300 * rise, side * (.55 - .3 * at), -1, (30 + 28 * rnd(2710 + i)) * pill * (1 - at * .4), (5 + 3 * rnd(2720 + i)) * pill * k, t, i * 2.1)); }
            // the crown: the ground's light thrown up all round in curved blades
            if (crown > .03) for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + .22, rx = (20 + 52 * spread) * pill, px = x + cos(a) * rx, py = y + 2 + sin(a) * rx * .3, h = (20 + 24 * rnd(2730 + i)) * crown * pill; list.push(horn(px, py, px + cos(a) * 9 * pill, py - h * .9, px + cos(a) * (16 + 14 * rnd(2740 + i)) * (.5 + .5 * crown) * pill, py - h * .82 + sin(a) * 14, (7 + 3 * rnd(2750 + i)) * crown * pill * k)); }
            return list;
          });
          // the light racing up inside it
          for (let i = 0; i < 7; i++) { const at = (rnd(2360 + i) + t * 3) % 1, px = x + (rnd(2370 + i) - .5) * w * .9, py = y - at * (y - top); blade(g, px, py + 26, px, py - 46, 4 * pill, H.white, null, null); }
        }
        // the ground it throws into the air
        for (let i = 0; i < 16; i++) { const life = .75 + .4 * rnd(2400 + i), k = t / life; if (k >= 1) continue; const side = rnd(2410 + i) - .5, px = x + (side * 90 + (side < 0 ? -40 : 40)) * (.4 + 2.2 * out(k)), py = y - (130 + 190 * rnd(2420 + i)) * 4 * k * (1 - k) * .6 + 20 * k, z = (4 + 6 * rnd(2430 + i)) * (1 - k * .35), turn = t * (5 + 6 * rnd(2440 + i)); poly(g, [0, 1.5, 3.1, 4.6].map((a) => [px + cos(turn + a) * z, py + sin(turn + a) * z]), i % 3 ? H.stone : H.dust, H.ink); }
        // the club in the hole, the last of the light round its head, until it is torn out
        const holding = P.state === 'attack' && P.move && P.move.clip === 'cast:hass2';
        if (holding && t > .6 && t < M.pull) {
          const tx = P.x + cos(P.face) * 29, ty = P.y + 8 + sin(P.face) * 16, u = 1 - ramp(t, .75, M.pull + .1);
          threads(g, tx, ty, 8, 34 * u, 2450 + f, 6);
          body(g, (k) => [pool(tx, ty, 16 * u * k, 6 * u * k, t)]);
        }
        // torn free: stones come away with it
        if (t >= M.pull) { const q = t - M.pull; stones(g, x, y + 6, q, 12, 2460, 56, 52); }
      },
    },
  };

  SWORDS.add({ by: { hassaikai: ['hass1', 'hass2'], takeru: ['take1', 'take2'] }, moves: { ...HASS, ...TAKE }, casts: CASTS, draw: DRAW });
})();
