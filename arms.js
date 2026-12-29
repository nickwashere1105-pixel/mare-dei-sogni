// Mare dei Sogni: the weapons that are not blades (clubs, staffs, tridents, guns) and their two signature moves (F, Y).
// They come in through SWORDS.add (swords.js), which gives them the keys, the cooldowns, the friends' screens and the drawing tools.
'use strict';
(() => {
  const { sin, cos, min, max, floor, ceil, round, hypot, atan2, abs, PI } = Math, TAU = PI * 2;
  const { poly, stroke, blade, rnd, ramp, out, HIP } = SWORDS.pix;

  // ---------- reach ----------
  // how far a dash carries: up to the first wall or thing that stands
  function reach(W, x, y, a, far) {
    let d = 0;
    while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; }
    return d;
  }
  const round2 = (v) => Math.round(v / 2) * 2;
  const close = (e, x, y, r) => hypot(e.x - x, e.y - y) < r + (e.r || 8);
  const loud = (W, near, f) => { if (near) f(); };

  // ================= pictures of power =================
  // Nick's rule: one effect is ONE body. Every part of it is a shape in a list, and the list is painted layer by layer
  // (one black line round the whole of it, then deep blue, blue, ice, white), so the parts melt into each other.
  const H = { ink: '#050e22', deep: '#1a43a8', hot: '#3296ff', ice: '#9fdcff', white: '#ffffff', stone: '#8a7a6a', dust: '#c8b89a' };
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
  // who Raimei Hakke runs into first: the nearest one standing in its lane, and how far the charge goes before it gets there
  function first(W, x, y, a, far, half) {
    const c = cos(a), s = sin(a), d = reach(W, x, y, a, far); let foe = null, at = d;
    for (const e of W.targets()) { const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (along < -6 || off > half + (e.r || 8) || along > d + 34) continue; const stop = max(0, along - 24); if (!foe || stop < at) { foe = e; at = min(d, stop); } }
    return { foe, d: at };
  }
  // the ground the sweep of the White Snake covers: all round the front, and the lane it rushes out along
  const swept = (S, e, M) => { const dx = e.x - S.x, dy = e.y - S.y, d = hypot(dx, dy), turn = abs(atan2(sin(atan2(dy, dx) - S.a), cos(atan2(dy, dx) - S.a))); return d < M.wide + (e.r || 8) && turn < M.arc; };
  const lane = (S, e, M) => { const c = cos(S.a), s = sin(S.a), along = (e.x - S.x) * c + (e.y - S.y) * s; return along > 0 && along < M.far + (e.r || 8) && abs((e.y - S.y) * c - (e.x - S.x) * s) < M.half + (e.r || 8); };
  const TAKE = {
    // Raimei Hakke: a charge, and one blow of the whole club into the first one in the way
    take1: {
      name: 'Raimei Hakke', m: 4.8, wu: .55, act: .18, rec: .85, miss: .45, stam: 46, stag: 170, knock: 340, cd: 13, dash: 170, half: 22, tone: [70, 420],
      tick(p, mv, dt, W) {
        const M = TAKE.take1; if (p.t < mv.wu) return;
        if (!mv.go) { const F = first(W, p.x, p.y, p.face, M.dash, M.half); mv.go = { x: p.x, y: p.y, a: p.face, d: F.d, foe: F.foe, t: 0 }; }
        const G = mv.go; if (G.t >= 1) return;
        G.t = min(1, G.t + dt / mv.act); const k = G.t * G.t; p.x = G.x + cos(G.a) * G.d * k; p.y = G.y + sin(G.a) * G.d * k;
        if (G.t < 1) return;
        const e = G.foe;
        if (e && W.targets().includes(e) && close(e, p.x + cos(G.a) * 24, p.y + sin(G.a) * 24, 30)) { W.damage(e, { ...mv, type: 'skill' }, G.a); W.freeze(.22); W.shake(16); }
        else mv.rec += M.miss; // swung at nothing: open for longer
      },
      see(W, q, S) {
        const M = TAKE.take1, x = q.x, y = q.y, F = first(W, x, y, S.a, M.dash, M.half), hit = !!F.foe;
        loud(W, S.near, () => { W.noise(.2, .22, 1400); W.tone(150, .2, 'sawtooth', .12, 260); W.later(M.act, () => { if (!hit) { W.noise(.25, .25, 900); return; } W.noise(.7, .42, 700); W.noise(.35, .3, 4800); W.tone(42, 1, 'sawtooth', .28, -20); W.tone(1300, .18, 'square', .1, -900); W.shake(20); W.later(.1, () => W.shake(10)); }); });
        return { k: 'take1', ...S, x, y, d: F.d, hit, t: 0, dur: M.act + .8 };
      },
    },
    // Shinsoku Hakujaku: one level sweep of the club, and a white serpent rushes out of it
    take2: {
      name: 'Shinsoku Hakujaku', m: 4, wu: .6, act: .28, rec: 1, stam: 60, stag: 140, knock: 300, cd: 22, wide: 125, arc: 1.9, far: 255, half: 34, tone: [200, 700],
      tick(p, mv, dt, W) {
        const M = TAKE.take2;
        if (p.t < mv.wu + mv.act * .6 || mv.loosed) return; mv.loosed = 1;
        const S = { x: p.x, y: p.y, a: p.face }, hit = new Set();
        const strike = (V, inside) => { let n = 0; for (const e of V.targets()) { if (hit.has(e) || !inside(S, e, M)) continue; hit.add(e); const boss = e.def && (e.def.boss || e.def.chief); V.damage(e, { ...mv, type: 'skill', ...(boss ? {} : { st: { slow: .5, time: 2 } }) }, atan2(e.y - S.y, e.x - S.x)); n++; } if (n) { V.freeze(.14); V.shake(12); } };
        strike(W, swept);
        SWORDS.after(.14, (V) => { if (p.state !== 'dead') strike(V, lane); });
      },
      see(W, q, S) {
        const M = TAKE.take2, at = { x: q.x, y: q.y, a: S.a }, foes = W.targets().filter((e) => swept(at, e, M) || lane(at, e, M));
        loud(W, S.near, () => { W.noise(.5, .3, 2400); W.tone(320, .5, 'sawtooth', .14, 500); W.later(M.act * .6, () => { W.noise(.8, .4, 800); W.tone(48, .9, 'sawtooth', .24, -22); W.shake(15); }); W.later(M.act + .3, () => { W.noise(.45, .22, 6800); W.tone(2100, .3, 'sine', .07, -900); }); });
        return { k: 'take2', ...S, x: q.x, y: q.y, foes, t: 0, dur: 1.5 };
      },
    },
  };

  // the pirate is not there while running: only the trail of it
  const DASH = { 'cast:hass1': HASS.hass1 };
  const gone = (p) => { const M = p.state === 'attack' && p.move && DASH[p.move.clip]; return !!M && p.t >= M.wu && p.t < M.wu + M.act; };
  // the pictures left behind by the charge of Raimei Hakke, and the black coating on Takeru while its moves run
  const rush = (p) => !!(p.state === 'attack' && p.move && p.move.clip === 'cast:take1' && p.t >= p.move.wu && p.t < p.move.wu + p.move.act);
  WEAR.LOOKS.takeru_haki = { ...WEAR.LOOKS.takeru, id: 'takeru_haki', blade: '#17141f', hi: '#a8dcff', lo: '#07060a', stud: '#57546e' };
  function dress(p, s) { if (!s.wear || p.state !== 'attack' || !p.move || !/^cast:take/.test(p.move.clip) || p.t < .1 || p.t > p.move.wu + p.move.act + p.move.rec * .6) return; s.wear = s.wear.map((id) => (id === 'takeru' ? 'takeru_haki' : id)); }
  window.ARMS = { gone, rush, dress };

  // the body: r / l = hands, ang = the club (0 forward, -90 up, 180 behind). Times: 0-1 wind-up, 1-2 the blow, 2-3 after
  const LOW = { r: [9, 7], ang: 28, l: [-8, 6], lean: 9, crouch: 10, wide: 13 }, IN = { r: [12, 9], ang: 46, l: [9, 8], lean: 11, crouch: 9, wide: 12 };
  const CASTS = {
    // the club pulled far behind the body, one hand carries it all the way through, and it ends low
    hass1: [[0, {}], [.35, { r: [-7, 4], ang: 194, l: [5, 4], lean: 2, crouch: 5, wide: 9 }], [.8, { r: [-12, 3], ang: 182, l: [9, 3], lean: 8, crouch: 8, wide: 12 }], [1, { r: [-12, 3], ang: 180, l: [9, 3], lean: 12, crouch: 7, wide: 12 }], [1.7, { r: [-6, 2], ang: 176, l: [6, 4], lean: 13, crouch: 5, wide: 12 }], [2, { r: [13, 2], ang: -6, l: [-8, 5], lean: 10, crouch: 8, wide: 13 }], [2.12, LOW], [2.82, LOW], [3, {}]],
    // the club goes up over the head with both hands, comes down, stays in the ground, and is torn out
    hass2: [[0, {}], [.3, { r: [6, 0], ang: -40, l: [5, 2], lean: 1, crouch: 5, wide: 9 }], [.66, { r: [0, -10], ang: -125, l: [2, -9], lean: -5, crouch: 1, wide: 10 }], [1, { r: [-5, -11], ang: -188, l: [-2, -10], lean: -10, crouch: 2, wide: 10 }], [1.35, IN], [2.6, IN], [2.72, { r: [9, 8], ang: 44, l: [7, 8], lean: -4, crouch: 8, wide: 13 }], [2.86, { r: [7, -4], ang: -52, l: [5, -2], lean: -7, crouch: 2, wide: 10 }], [3, {}]],
  };

  // Raimei Hakke: the club drawn back low behind, carried up as the charge goes, brought down across in front
  CASTS.take1 = [[0, {}], [.6, { r: [-9, 5], ang: 152, l: [-4, 6], lean: 3, crouch: 9, wide: 13 }], [1, { r: [-11, 5], ang: 148, l: [-6, 6], lean: 5, crouch: 11, wide: 14 }], [1.6, { r: [-6, -9], ang: -122, l: [-3, -8], lean: 6, crouch: 5, wide: 13 }], [2, { r: [13, 6], ang: 32, l: [10, 5], lean: 13, crouch: 10, wide: 15 }], [2.6, { r: [12, 8], ang: 42, l: [9, 7], lean: 11, crouch: 9, wide: 14 }], [3, {}]];
  // Shinsoku Hakujaku: wound right back, then one level sweep from behind to the front
  CASTS.take2 = [[0, {}], [.55, { r: [-9, 2], ang: 190, l: [-4, 3], lean: -2, crouch: 7, wide: 13 }], [1, { r: [-11, 2], ang: 198, l: [-6, 3], lean: -4, crouch: 9, wide: 14 }], [1.5, { r: [3, 7], ang: 90, l: [1, 6], lean: 6, crouch: 9, wide: 14 }], [2, { r: [13, 0], ang: -4, l: [9, 1], lean: 11, crouch: 8, wide: 14 }], [2.55, { r: [6, -3], ang: -55, l: [3, -2], lean: 6, crouch: 6, wide: 13 }], [3, {}]];

  // ---------- Conqueror's Haki: black lightning with a crimson skin ----------
  const K = { ink: '#a01234', deep: '#0c0308', hot: '#16050a', ice: '#4a0c1a', white: '#eaf7ff' };
  const SNAKE = { ink: '#153452', deep: '#62a8d8', hot: '#a8dcf6', ice: '#e4f7ff', white: '#ffffff' };
  const RED = '#c0183c', BLACK = '#0c0308';
  function zap(g, pts, w = 3, heart = false) { stroke(g, pts, w + 3, '#640a1c'); stroke(g, pts, w + 1, BLACK); if (heart) stroke(g, pts.slice(0, 1 + floor(pts.length * .6)), 2, RED); }
  const jag = (x0, y0, x1, y1, seed, amp = 9, n = 6) => { const L = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L; return Array.from({ length: n + 1 }, (_, i) => { const k = (i && i < n ? rnd(seed + i) - .5 : 0) * amp * 2; return [x0 + (x1 - x0) * i / n + nx * k, y0 + (y1 - y0) * i / n + ny * k]; }); };
  const dot = (g, x, y, z, col) => poly(g, [[x - z, y], [x, y - z], [x + z, y], [x, y + z]], col, null);
  // where the hand and the head of the club are at this very moment, from the keys of the cast
  function club(q, keys) {
    const mv = q.move, T = q.t < mv.wu ? q.t / mv.wu : q.t < mv.wu + mv.act ? 1 + (q.t - mv.wu) / mv.act : min(3, 2 + (q.t - mv.wu - mv.act) / mv.rec), i = max(1, keys.findIndex((k) => k[0] >= T)), [t0, A] = keys[i - 1], [t1, B] = keys[i], m = ramp(T, t0, t1), r0 = A.r || [4, 8], r1 = B.r || [4, 8], a0 = A.ang ?? 20, a1 = B.ang ?? 20;
    const c = cos(q.face) < -.2 ? -1 : 1, an = (a0 + (a1 - a0) * m) * PI / 180, hx = q.x + c * (r0[0] + (r1[0] - r0[0]) * m), hy = q.y - HIP + r0[1] + (r1[1] - r0[1]) * m, dx = c * cos(an), dy = sin(an);
    return { hx, hy, tx: hx + dx * 26, ty: hy + dy * 26, dx, dy, c };
  }
  // how far off the ground the keys of the cast have him, at this moment
  const hopOf = (q, keys) => { const mv = q.move, T = q.t < mv.wu ? q.t / mv.wu : q.t < mv.wu + mv.act ? 1 + (q.t - mv.wu) / mv.act : min(3, 2 + (q.t - mv.wu - mv.act) / mv.rec), i = max(1, keys.findIndex((k) => k[0] >= T)), [t0, A] = keys[i - 1], [t1, B] = keys[i]; return (A.hop || 0) + ((B.hop || 0) - (A.hop || 0)) * ramp(T, t0, t1); };
  const casting = (q, id) => q.state === 'attack' && q.move && q.move.clip === 'cast:' + id;
  // the lightning that lives on the club: from the studs towards the hands, and now and then a spark past its outline
  function haki(g, C, u, now) {
    if (u <= .05) return; const f = floor(now / 65), { hx, hy, tx, ty, dx, dy } = C;
    for (let i = 0; i < 3; i++) zap(g, jag(tx - dy * (rnd(3000 + i + f) - .5) * 9, ty + dx * (rnd(3000 + i + f) - .5) * 9, hx + dx * 6 * i, hy + dy * 6 * i, 3010 + i * 11 + f, 6 * u), i ? 1 : 3, i === 0);
    const n = floor(1 + 3 * u); for (let i = 0; i < n; i++) { const at = .5 + .5 * rnd(3040 + i + f), px = hx + (tx - hx) * at, py = hy + (ty - hy) * at, an = rnd(3050 + i + f * 3) * TAU, R = (9 + 17 * rnd(3060 + i + f)) * u; zap(g, jag(px, py, px + cos(an) * R, py + sin(an) * R, 3070 + i + f * 7, 5, 4), 1); }
  }
  // cold motes thrown off the head of the club
  const motes = (g, x, y, u, t, seed, n = 14, far = 26) => { for (let i = 0; i < n; i++) { const k = (rnd(seed + i) + t * 2.2) % 1, a = rnd(seed + i + 20) * TAU, R = 6 + far * k; if (rnd(seed + i + 40) < u) dot(g, x + cos(a) * R, y + sin(a) * R * .8 - 5 * k, 3.4 * (1 - k) + .8, i % 3 ? '#d4f2ff' : '#ffffff'); } };
  const crack = (g, x, y, a, l, w, seed) => poly(g, band(x, y, x + cos(a) * l, y + sin(a) * l * .5, (i) => w * (1 - i) + .4, seed, l * .22, 7, .2), H.ink, null);
  // a ring of pressed air, lying as flat as asked
  function hoop(g, x, y, rx, ry, w, col) { if (w < .8 || rx < 4) return; const pts = Array.from({ length: 33 }, (_, i) => [x + cos(i * TAU / 32) * rx, y + sin(i * TAU / 32) * ry]); stroke(g, pts, w + 3, '#2a5a80'); stroke(g, pts, w, col); }
  const spark = (x, y, R, seed, n = 8) => Array.from({ length: n * 2 }, (_, i) => { const a = i * PI / n + rnd(seed) , r = i % 2 ? R * .28 : R * (.6 + .5 * rnd(seed + i)); return [x + cos(a) * r, y + sin(a) * r * .85]; });

  // ---------- energy in the world's own big pixels, the way of the Seiryu dragon's effects (energy.js) ----------
  const { field, blob, paint } = ENERGY;
  const HAKI = ENERGY.palette(['#0b0206', '#3a0614', '#8c0f2c', '#e0344e', '#bfe6ff', '#ffffff']), ICE = ENERGY.palette(['#123a66', '#2572b8', '#4fb0ee', '#9fdcfa', '#dcf4ff', '#ffffff']), DUST = ENERGY.palette(['#3a2c20', '#5c4836', '#8a7256', '#b49c78', '#d4c29c', '#e8dcc0']);
  const page = (g, x, y, bg, ray, cam, seed) => ENERGY.burst(g, x, y, bg, ray, cam[0], cam[1], seed);

  // ---------- the White Serpent ----------
  // the way it goes: round from behind the club, past the side nearest to us, out to the front, and straight on
  function course(e) {
    const g = cos(e.a) >= -.2 ? 1 : -1, P = [[2.9, 34], [2.6, 56], [1.55, 90], [.6, 100], [-.1, 128], [-.12, 185], [0, 250], [0, 280]].map(([an, r]) => [e.x + cos(e.a + g * an) * r, e.y + sin(e.a + g * an) * r * .66]);
    return (u) => { const n = P.length - 3, k = min(n - .001, max(0, u * n)), i = floor(k), t = k - i; return [0, 1].map((d) => { const a = P[i][d], b = P[i + 1][d], c = P[i + 2][d], f = P[i + 3][d]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - f) * t * t + (3 * b - a - 3 * c + f) * t * t * t); }); };
  }
  // its head in profile, always the right way up. u forward, v down; k thins it for the layers of body()
  function head(x, y, dx, dy, size, gape) {
    const f = dx >= 0 ? 1 : -1, at = (u, v) => [x + (dx * u - dy * v * f) * size, y + (dy * u + dx * v * f) * size];
    const upper = [[-12, -9], [0, -16], [11, -15], [25, -12], [39, -7], [45, -2], [40, 1], [26, 0], [12, 0], [6, 4], [-12, 9]], lower = [[4, 2], [16, 6 + gape * .5], [31, 8 + gape], [34, 12 + gape], [21, 13 + gape], [6, 13], [-10, 9]], crest = [[4, -12], [-8, -21], [-30, -25], [-14, -14], [-33, -9], [-12, -6], [-26, 4], [-6, 2]];
    return { at, shapes: (k) => [crest, lower, upper].map((Q, j) => { const [mu, mv] = [[-12, -10], [16, 9 + gape * .5], [12, -5]][j], z = .35 + .65 * k; return Q.map(([u, v]) => at(mu + (u - mu) * z, mv + (v - mv) * z)); }) };
  }

  const F_LIGHT = { ink: '#1a4a7a', deep: '#4aa8ee', hot: '#a8dcff', ice: '#e8f8ff', white: '#ffffff' };
  // how far along its course the head and the tail of the serpent are
  const serpent = (t) => { const M = TAKE.take2; return { head: t < M.act ? .68 * ramp(t, 0, M.act) ** 1.4 : .68 + .32 * out(ramp(t, M.act, M.act + .26)), tail: .62 * ramp(t, M.act * .7, M.act + .5) }; };

  const DRAW = {
    // weight going back: cold gathers, black lightning crawls up the club, the ground gives under the feet
    take1charge: {
      dim: (e) => .3 * ramp(e.t, 0, TAKE.take1.wu * .8),
      ground(g, e) { const q = e.q, u = ramp(e.t, .08, TAKE.take1.wu); for (let i = 0; i < 6; i++) crack(g, q.x, q.y + 2, i * TAU / 6 + .5, 30 * out(u) * (.6 + rnd(3100 + i)), 3, 3110 + i * 9); },
      over(g, e, now) {
        const q = e.q; if (!casting(q, 'take1')) return; const C = club(q, CASTS.take1), u = ramp(e.t, 0, TAKE.take1.wu);
        if (u > .12 && field(e.cam, C.tx - 90, C.ty - 90, C.tx + 90, C.ty + 90, e.t)) {
          const R = 6 + 15 * u; blob(C.tx, C.ty, R * 1.5, R * 1.3, .3 * u + .12, 1.5); blob(C.tx, C.ty, R, R * .9, .55 * u + .1, 1.1);
          for (let i = 0; i < 9; i++) { const k = 1 - (rnd(3210 + i) + e.t * 2.4) % 1, a = rnd(3220 + i) * TAU, d = R + 34 * k; blob(C.tx + cos(a) * d, C.ty + sin(a) * d * .8, 4 + 6 * (1 - k), 4 + 6 * (1 - k), (.25 + .5 * (1 - k)) * u, .9); }
          for (let i = 1; i < 4; i++) blob(C.tx + (C.hx - C.tx) * i / 4, C.ty + (C.hy - C.ty) * i / 4, 9 - i, 8 - i, .5 * u, 1.3);
          paint(g, HAKI);
        }
        motes(g, C.tx, C.ty, u, e.t, 3200); haki(g, C, u, now);
        const r = 30 - 14 * ((e.t * 3) % 1); if (u > .3) for (const side of [0, PI]) stroke(g, Array.from({ length: 7 }, (_, i) => { const a = side + floor(now / 90) * .7 + i * .2; return [C.tx + cos(a) * r, C.ty + sin(a) * r * .8]; }), 2, '#bfe6ff');
      },
    },
    // the charge, the diagonal swing with its black trail, and where it lands: flash, black lightning, rings, broken ground
    take1: {
      dim: (e) => .4 * (1 - ramp(e.t, .5, .9)),
      ground(g, e) {
        const M = TAKE.take1, t = e.t - M.act; if (!e.hit || t < 0) return; const fade = 1 - ramp(e.t, .75, e.dur), c = cos(e.a), s = sin(e.a), x = e.x + c * (e.d + 28), y = e.y + s * (e.d + 28), grow = out(ramp(t, 0, .1));
        poly(g, pool(x, y + 2, 34 * grow * fade, 15 * grow * fade), H.ink, null);
        for (let i = 0; i < 9; i++) crack(g, x, y + 2, i * TAU / 9 + rnd(3300 + i), (50 + 48 * rnd(3310 + i)) * grow * fade, 5 * fade, 3320 + i * 9);
        for (let i = 0; i < 12; i++) { const a = i * TAU / 12, R = 22 + 56 * out(ramp(t, 0, .35)), z = (11 + 4 * rnd(3330 + i)) * (1 - ramp(t, .15, .55)); if (z > 1) poly(g, pool(x + cos(a) * R, y + 3 + sin(a) * R * .5, z * 1.4, z * .8), H.dust, null); }
      },
      over(g, e, now) {
        const M = TAKE.take1, c = cos(e.a), s = sin(e.a), t = e.t, q = t - M.act, P = e.q, f = floor(now / 55);
        // the trail of the swing: black and red fire torn off the head of the club, gone almost at once
        const sw = out(ramp(t, M.act * .5, M.act + .03)), gone = ramp(t, M.act + .02, M.act + .2);
        if (sw > 0 && gone < 1 && casting(P, 'take1')) {
          const side = cos(P.face) < -.2 ? -1 : 1, ox = P.x + side * 4, oy = P.y - HIP - 2, from = -2.25 + 2.9 * gone, to = -2.25 + 2.9 * sw;
          if (field(e.cam, ox - 90, oy - 90, ox + 90, oy + 90, t)) { for (let i = 0; i <= 22; i++) { const u = i / 22, an = from + (to - from) * u, R = 40, r = 3 + 15 * u ** 1.3, x = ox + side * cos(an) * R, y = oy + sin(an) * R; blob(x, y, r * 1.2, r, .34 + .2 * u, 1); if (u > .45) blob(x + side * cos(an) * r * .5, y + sin(an) * r * .5, r * .35, r * .35, .5 + .55 * u, .6); } paint(g, HAKI); }
        }
        if (casting(P, 'take1')) haki(g, club(P, CASTS.take1), 1 - ramp(t, .4, .75), now);
        if (!e.hit || q < 0) return;
        const x = e.x + c * (e.d + 28), y = e.y + s * (e.d + 28) - HIP + 4, gy = y + HIP, grow = out(ramp(q, 0, .12)), die = ramp(q, .18, .62);
        // dust rolls out over the ground, under the blast
        const roll = ramp(q, 0, .5); if (roll < 1 && field(e.cam, x - 190, gy - 100, x + 190, gy + 100, t)) { const R = 30 + 120 * out(roll); for (let i = 0; i < 30; i++) { const a = i * TAU / 30 + rnd(3480 + i) * .2, r = (17 + 9 * rnd(3490 + i)) * (1 - roll * .55); blob(x + cos(a) * R, gy + sin(a) * R * .46, r, r * .62, .62 - .45 * roll, 1.2 + roll * 1.6); } paint(g, DUST); }
        // the blast: a boiling ball of Haki with a white-blue heart, throwing lumps of itself out, tearing into holes as it dies
        if (die < 1 && field(e.cam, x - 210, y - 180, x + 210, y + 180, t)) {
          const k = 1 - die, torn = 1 + 2.4 * die, R = 66 * grow;
          for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + rnd(3400 + i) * .4, d = R * (.7 + .6 * rnd(3410 + i)) * (1 + die * .5), r = R * (.34 + .22 * rnd(3420 + i)) * (1 - die * .4); blob(x + cos(a) * d, y + sin(a) * d * .78, r, r * .86, .17 + .2 * k, torn); blob(x + cos(a) * d * .55, y + sin(a) * d * .45, r, r * .85, .4 + .25 * k, torn * .8); }
          blob(x, y, R * 1.05, R * .86, .55 * k + .12, torn); blob(x, y, R * .66, R * .55, .82 * k + .05, torn * .7); blob(x, y, R * .36, R * .31, 1.15 * k, .7);
          paint(g, HAKI);
        }
        // the shock running out, a ring of the same stuff
        const run = ramp(q, .02, .36); if (run > 0 && run < 1 && field(e.cam, x - 200, gy - 100, x + 200, gy + 100, t)) { const R = 40 + 140 * out(run); for (let i = 0; i < 120; i++) { const a = i * TAU / 120; blob(x + cos(a) * R, gy + sin(a) * R * .46, 9, 6, (.86 - .55 * run), 1); } paint(g, ICE); }
        // black lightning out of the heart of it
        const bolts = 1 - ramp(q, .22, .55); if (bolts > 0) for (let i = 0; i < 7; i++) { const an = e.a + i * TAU / 7 + rnd(3430 + i) * .5, R = (80 + 80 * rnd(3440 + i)) * out(ramp(q, 0, .1)), pts = jag(x, y, x + cos(an) * R, y + sin(an) * R * .8, 3450 + i * 13 + f, 14); zap(g, pts, max(1, 7 * bolts), i % 2 === 0); zap(g, jag(pts[3][0], pts[3][1], pts[3][0] + cos(an + .8) * R * .35, pts[3][1] + sin(an + .8) * R * .3, 3440 + i + f, 6, 4), 2); }
        const heart = (1 - ramp(q, .1, .42)) * (.6 + .4 * grow); if (heart > .05 && field(e.cam, x - 90, y - 80, x + 90, y + 80, t)) { const R = 34 * heart; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd(3465 + i); blob(x + cos(a) * R * .8, y + sin(a) * R * .65, R * .55, R * .48, .62, 1.3); } blob(x, y, R * 1.25, R * 1.05, .8, 1); blob(x, y, R * .8, R * .68, 1.15, .7); paint(g, ICE); }
        stones(g, x, gy, q, 16, 3470, 92, 60);
        // the instant of the blow: black page, white page
        if (!e.calm) { if (q < .03) page(g, x, y, '#10030a', '#cfeeff', e.cam, 7); else if (q < .055) page(g, x, y, '#eef8ff', '#3a0614', e.cam, 19); }
      },
    },
    // the club wound back: frost and ice on the studs, black lightning, mist at the feet
    take2charge: {
      dim: (e) => .35 * ramp(e.t, 0, TAKE.take2.wu * .8),
      over(g, e, now) {
        const q = e.q; if (!casting(q, 'take2')) return; const C = club(q, CASTS.take2), u = ramp(e.t, 0, TAKE.take2.wu), { hx, hy, tx, ty, dx, dy } = C;
        if (u > .15) body(g, (k) => [0, 1, 2, 3, 4].map((i) => { const at = .45 + i * .15, px = hx + (tx - hx) * at, py = hy + (ty - hy) * at, side = i % 2 ? 1 : -1, l = (7 + 8 * rnd(3500 + i)) * ramp(u, .15 + i * .08, .8); return horn(px, py, px - dy * side * l * .5, py + dx * side * l * .5, px - dy * side * l + dx * l * .5, py + dx * side * l + dy * l * .5, 3.5 * k); }), SNAKE);
        for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + e.t * 5, at = .4 + .7 * rnd(3510 + i), R = 12 + 7 * rnd(3520 + i); if (rnd(3530 + i) < u) dot(g, hx + (tx - hx) * at + cos(a) * R, hy + (ty - hy) * at + sin(a) * R * .5, 3, i % 2 ? '#e4f7ff' : '#8fd0f4'); }
        haki(g, C, u, now);
        g.save(); g.globalAlpha *= .3 * u; for (let i = 0; i < 6; i++) { const k = (rnd(3540 + i) + e.t * .9) % 1, side = i % 2 ? 1 : -1; poly(g, pool(q.x + side * (8 + 30 * k), q.y + 2 - 8 * k, 13 * (1 - k * .5), 6 * (1 - k * .5)), '#d4f2ff', null); } g.restore();
      },
    },
    // the serpent: it grows out of the sweep, rushes on ahead, breaks into ice
    take2: {
      dim: (e) => .45 * (1 - ramp(e.t, .7, 1.2)),
      ground(g, e) {
        const at = course(e), M = TAKE.take2, t = e.t, fade = 1 - ramp(t, 1, e.dur), lead = serpent(t).head;
        g.save(); g.globalAlpha *= .5 * fade;
        for (let i = 1; i <= 22; i++) { const u = i / 22; if (u > lead) break; const [x, y] = at(u); poly(g, pool(x, y + 3, 11 + 8 * rnd(3600 + i), 5 + 3 * rnd(3600 + i)), '#cfeeff', null); }
        g.restore();
        const spikes = (x, y, seed, z) => { if (z > .1) body(g, (k) => [-1, 0, 1].map((i) => { const h = (8 + 8 * rnd(seed + i + 1)) * z * (i ? .7 : 1); return [[x + i * 6 - 3 * k, y], [x + i * 8, y - h * (.4 + .6 * k)], [x + i * 6 + 3 * k, y]]; }), SNAKE); };
        for (let i = 2; i <= 22; i += 3) { const u = i / 22; if (u > lead) break; const [x, y] = at(u); spikes(x, y + 6, 3620 + i, out(ramp(lead, u, u + .1)) * fade); }
        if (t > M.act * .6) for (const [n, o] of e.foes.entries()) { if (o.alive === false) continue; g.save(); g.globalAlpha *= .7 * fade; poly(g, pool(o.x, o.y + 2, 17, 7), '#d8f4ff', null); g.restore(); spikes(o.x, o.y + 6, 3650 + n * 5, fade * out(ramp(t, M.act * .6, M.act + .15))); }
      },
      over(g, e, now) {
        const M = TAKE.take2, at = course(e), t = e.t, f = floor(now / 60), P = e.q, lift = 16, S = serpent(t), pos = (u) => { const [x, y] = at(u); return [x, y - lift - 4 * sin(u * 9 - t * 16)]; };
        const solid = 1 - ramp(t, M.act + .3, M.act + .5);
        if (casting(P, 'take2')) haki(g, club(P, CASTS.take2), 1 - ramp(t, .25, .6), now);
        // the shock of the sweep running out across the front
        const shock = ramp(t, M.act * .6, M.act + .28); if (shock > 0 && shock < 1 && field(e.cam, e.x - 200, e.y - 130, e.x + 200, e.y + 120, t)) { const R = 55 + 120 * out(shock); for (let i = 0; i <= 80; i++) { const u = i / 80, an = e.a - 1.8 + 3.6 * u, r = (2 + 8 * sin(u * PI)) * (1 - shock * .6); blob(e.x + cos(an) * R, e.y - 8 + sin(an) * R * .55, r, r * .75, .7 - .45 * shock, 1); } paint(g, ICE); }
        const [hx, hy] = pos(S.head), [bx, by] = pos(S.head - .025), L = hypot(hx - bx, hy - by) || 1, dx = (hx - bx) / L, dy = (hy - by) / L, size = 1.5 * (.45 + .55 * out(ramp(t, .02, M.act))), gape = 7 + 9 * ramp(t, M.act * .5, M.act + .1), H0 = head(hx, hy, dx, dy, size, gape);
        const N = 56, spine = Array.from({ length: N + 1 }, (_, i) => pos(S.tail + max(0, S.head - .012 - S.tail) * i / N)), width = (m) => (3 + 20 * min(1, m * 1.5) ** .9) * (1 + .16 * sin(m * 40 - t * 22));
        const side = (i) => { const [x1, y1] = spine[max(0, i - 1)], [x2, y2] = spine[min(N, i + 1)], l = hypot(x2 - x1, y2 - y1) || 1; return [-(y2 - y1) / l, (x2 - x1) / l]; };
        const torn = 1 - solid, on = solid > 0 && S.head > S.tail + .02;
        if (on) {
          const xs = [...spine.map((v) => v[0]), hx], ys = [...spine.map((v) => v[1]), hy];
          if (field(e.cam, min(...xs) - 90, min(...ys) - 90, max(...xs) + 90, max(...ys) + 90, t)) {
            const wob = .55 + 2.6 * torn, hot = 1 - .5 * torn;
            // a line of lumps from one point of the head to another, in its own space
            const limb = (A, B, ra, rb, heat, w = wob) => { const n = Math.ceil(hypot(B[0] - A[0], B[1] - A[1]) / 3) + 1; for (let i = 0; i <= n; i++) { const u = i / n, [x, y] = H0.at(A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u), r = (ra + (rb - ra) * u) * size; blob(x, y, r, r, heat * hot, w); } };
            // the body: a skin of blue, a pale inside, a white line down the middle, frost flames off its back
            for (let i = 0; i <= N; i++) { const m = i / N, [x, y] = spine[i], [nx, ny] = side(i), w = width(m) * (1 - .5 * torn); blob(x, y, w, w, .5 * hot, wob); blob(x, y, w * .7, w * .7, .7 * hot, wob * .7); blob(x, y, w * .36, w * .36, 1.02 * hot, .5);
              if (i % 5 === 2 && i < N - 4) { const up = ny > 0 ? -1 : 1, [px, py] = spine[max(0, i - 5)], lick = .8 + .5 * rnd(3660 + i + f); for (let j = 1; j <= 5; j++) { const v = j / 5; blob(x + nx * up * (w * .5 + w * lick * v) + (px - x) * v * v, y + ny * up * (w * .5 + w * lick * v) + (py - y) * v * v, w * .36 * (1 - v) + 2, w * .36 * (1 - v) + 2, (.62 - .3 * v) * hot, .8); } } }
            // the head: neck, long upper jaw, lower jaw dropped open, a mane swept back
            limb([-10, 0], [10, -6], 15, 13, .55); limb([10, -7], [42, -3], 12, 5, .55); limb([-8, 6], [32, 12 + gape], 9, 4, .55);
            limb([-8, -2], [12, -7], 10, 9, .8); limb([12, -7], [38, -4], 8, 3, .8); limb([4, 8], [30, 11 + gape], 5, 2, .8);
            limb([-6, 0], [20, -7], 5, 3, 1.05, .5);
            for (const [a, b] of [[[0, -12], [-34, -28]], [[-6, -8], [-44, -10]], [[-8, 6], [-36, 14]]]) { limb(a, b, 8, 2, .55, wob + .5); limb(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 4, 2, .85); }
            paint(g, ICE);
          }
          // black lightning jumping through it and out of it
          for (let i = 0; i < 4; i++) { const j = 6 + floor(rnd(3740 + i + f) * (N - 10)), [x0, y0] = spine[j], [nx, ny] = side(j), v = i % 2 ? 1 : -1, l = 24 + 26 * rnd(3750 + i + f); zap(g, jag(x0, y0, x0 + nx * v * l, y0 + ny * v * l, 3760 + i * 7 + f, 8, 4), 2, i < 2); }
          // the eye and the fangs
          const [ex, ey] = H0.at(14, -7); dot(g, ex, ey, 7 * solid, '#0c2438'); dot(g, ex, ey, 5 * solid, '#38b8ff'); dot(g, ex + 1, ey - 1, 1.8, '#ffffff');
          for (const u of [28, 37]) { poly(g, [H0.at(u - 3, 0), H0.at(u, 8), H0.at(u + 2, 0)], '#ffffff', '#153452'); poly(g, [H0.at(u - 6, 12 + gape * .85), H0.at(u - 4, 5 + gape * .7), H0.at(u - 1, 12 + gape * .9)], '#ffffff', '#153452'); }
        }
        // where it struck: a white-blue flash with black lightning, once on each
        const q = t - M.act * .6; if (q > 0 && q < .34) for (const [n, o] of e.foes.entries()) { const r = out(ramp(q, 0, .08)) * (1 - ramp(q, .08, .34)), x = o.x, y = o.y - HIP; for (let i = 0; i < 4; i++) { const an = i * TAU / 4 + rnd(3800 + n + i), R = 44 * out(ramp(q, 0, .1)) * (1 - ramp(q, .15, .34)); if (R > 6) zap(g, jag(x, y, x + cos(an) * R, y + sin(an) * R * .8, 3810 + n * 9 + i + f, 8, 4), 2); } if (r > .05 && field(e.cam, x - 50, y - 50, x + 50, y + 50, t)) { blob(x, y, 19 * r, 16 * r, .55, 1.7); blob(x, y, 11 * r, 10 * r, .95, 1); paint(g, ICE); } body(g, (k) => [spark(x, y, 22 * r * k, 3820 + n, 6)], F_LIGHT); }
        // broken: the head bursts forward into ice, the body crumbles where it lay, the pieces fall
        const b = t - (M.act + .34); if (b > 0) {
          for (let i = 0; i < 46; i++) { const lead = i < 18, u = lead ? 1 - .04 * rnd(3900 + i) : .2 + .75 * rnd(3900 + i), [x0, y0] = pos(u), [x1, y1] = pos(min(1, u + .03)), l = hypot(x1 - x0, y1 - y0) || 1, life = .35 + .3 * rnd(3910 + i), k = b / life; if (k >= 1) continue; const go = (lead ? 75 : 16) * out(k), an = rnd(3920 + i) * TAU, x = x0 + (x1 - x0) / l * (lead ? go : 0) + cos(an) * (lead ? go * .6 : go), y = y0 + (y1 - y0) / l * (lead ? go : 0) + sin(an) * go * .6 + 30 * k * k, z = (lead ? 9 : 6) * (1 - k); poly(g, [[x - z * .5, y], [x, y - z], [x + z * .5, y], [x, y + z]], i % 3 ? '#d4f2ff' : '#8fd0f4', k < .6 ? '#153452' : null); }
          g.save(); g.globalAlpha *= .28 * (1 - ramp(b, .1, .6)); for (let i = 0; i < 9; i++) { const [x, y] = pos(.2 + .09 * i); poly(g, pool(x, y - 10 * b, 16 + 20 * b, 9 + 9 * b), '#d4f2ff', null); } g.restore();
          if (b < .18) zap(g, jag(...pos(.55), ...pos(1), 3950 + f, 22, 9), 2, true);
        }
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

  // ================= Loki's hammer =================
  const RAG = {
    // Thorheim: the hammer raised slowly over the shoulder and brought down; a crown of purple Haki lightning bursts out of the blow
    thor: {
      name: 'Thorheim', m: 5.6, wu: 1.15, act: .14, rec: 1.45, stam: 70, stag: 210, knock: 260, cd: 30, radius: 80, wave: 172, share: .55, tone: [38, 260],
      tick(p, mv, dt, W) {
        const M = RAG.thor; if (p.t < mv.wu + mv.act || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * 46, y = p.y + 8 + sin(p.face) * 30, hit = new Set();
        // ordinary enemies are stunned, captains only slowed, bosses never held
        const shock = (e) => (e.def && e.def.boss ? {} : { st: e.def && e.def.chief ? { slow: .5, time: 2 } : { stun: 1.4 } });
        const strike = (V, r, share, stag) => { let n = 0; for (const e of V.targets()) if (!hit.has(e) && close(e, x, y, r)) { hit.add(e); V.damage(e, { ...mv, m: mv.m * share, stag: mv.stag * stag, type: 'skill', ...shock(e) }, atan2(e.y - y, e.x - x)); n++; } return n; };
        if (strike(W, M.radius, 1, 1)) { W.freeze(.2); W.shake(16); }
        SWORDS.after(.2, (V) => { if (p.state !== 'dead') strike(V, M.wave, M.share, .7); });
      },
      see(W, q, S) {
        const M = RAG.thor, x = q.x + cos(S.a) * 46, y = q.y + 8 + sin(S.a) * 30;
        loud(W, S.near, () => { for (let i = 0; i < 5; i++) W.later(i * .2, () => { W.noise(.07, .1 + i * .04, 5200); W.tone(900 + i * 240, .08, 'sawtooth', .05, -600); }); W.later(M.act, () => { W.noise(1.1, .45, 600); W.noise(.5, .4, 5200); W.tone(34, 1.5, 'sawtooth', .3, -16); W.tone(2100, .35, 'square', .1, -1600); W.shake(24); W.later(.18, () => { W.noise(.5, .3, 3000); W.shake(12); }); for (let i = 0; i < 4; i++) W.later(.45 + i * .22, () => W.noise(.06, .14 - i * .025, 6000)); }); });
        return { k: 'thor', ...S, x: q.x, y: q.y, cx: x, cy: y, t: 0, dur: M.act + 2.1 };
      },
    },
  };
  // the hammer goes up slowly, leans him back, and comes down with the knees
  const DOWN = { r: [12, 9], ang: 52, l: [9, 8], lean: 12, crouch: 11, wide: 15 };
  CASTS.thor = [[0, {}], [.3, { r: [7, 2], ang: -38, l: [5, 3], lean: 0, crouch: 5, wide: 12 }], [.72, { r: [0, -9], ang: -118, l: [2, -8], lean: -6, crouch: 3, wide: 14 }], [1, { r: [-6, -10], ang: -168, l: [-3, -9], lean: -11, crouch: 3, wide: 15 }], [1.95, DOWN], [2.55, DOWN], [2.82, { r: [7, 0], ang: -30, l: [5, 1], lean: -3, crouch: 5, wide: 12 }], [3, {}]];

  // ---------- purple Haki lightning ----------
  const PUR = ENERGY.palette(['#1c0636', '#3d0f70', '#6a1fb8', '#9b45ee', '#d3a0ff', '#ffffff']);
  // one bolt, the way lightning breaks: the line is halved again and again, each new point pushed a little aside
  function fork(x0, y0, x1, y1, seed, rough = .2) {
    let P = [[x0, y0], [x1, y1]], k = 0;
    for (let off = hypot(x1 - x0, y1 - y0) * rough; off > 1.6 && P.length < 40; off *= .52) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], L = hypot(bx - ax, by - ay) || 1, d = (rnd(seed + ++k * 3.7) - .5) * 2 * off; Q.push([(ax + bx) / 2 - (by - ay) / L * d, (ay + by) / 2 + (bx - ax) / L * d], P[i]); } P = Q; }
    return P;
  }
  // a bolt with a few fine branches leaving it, each going on the way the bolt was going
  function tree(list, x0, y0, x1, y1, seed, w, forks = 2) {
    if (w < .5 || hypot(x1 - x0, y1 - y0) < 6) return; const P = fork(x0, y0, x1, y1, seed); list.push([P, w]);
    for (let f = 0; f < forks; f++) { const i = floor(P.length * (.2 + .55 * (f + rnd(seed + f * 7)) / forks)), [bx, by] = P[i], a = atan2(y1 - by, x1 - bx) + (rnd(seed + f * 11) < .5 ? -1 : 1) * (.45 + .4 * rnd(seed + f * 13)), L = hypot(x1 - x0, y1 - y0) * (.18 + .2 * rnd(seed + f * 5)); list.push([fork(bx, by, bx + cos(a) * L, by + sin(a) * L, seed + 90 + f * 17, .26), w * .42]); }
  }
  // thin white-violet channels with a faint violet light round them, finer towards the point
  function lightning(g, list, [glow, body, core] = ['#6d1fd0', '#9b45ee', '#f1e0ff']) {
    for (const [extra, col, alpha, k] of [[7, glow, .22, 1], [3, body, .6, 1], [0, core, 1, .6]]) {
      g.save(); g.globalAlpha *= alpha;
      for (const [P, w] of list) for (let i = 0; i < P.length - 1; i++) { const t = 1 - i / (P.length - 1) * .75; stroke(g, [P[i], P[i + 1]], Math.max(1, Math.round(w * t * k + extra * min(1, w / 3))), col); }
      g.restore();
    }
  }
  // the pirate is never covered
  const around = (g, p, cam, f) => { g.save(); g.beginPath(); g.rect(cam[0] - 40, cam[1] - 40, 1400, 900); g.rect(p.x - 13, p.y - 42, 28, 45); g.clip('evenodd'); f(); g.restore(); };
  // the middle of the head of the hammer
  const headOf = (q) => { const C = club(q, CASTS.thor); return [C.hx + C.dx * 22, C.hy + C.dy * 22]; };
  // how far each bolt of the crown reaches from the blow, how thick it is at the root
  const CROWN = [[-128, -78, 4], [-52, -142, 4], [16, -186, 6], [86, -118, 4], [146, -52, 3.5]];

  // the Haki wakes: threads of it over the ground from his feet, bolts growing out of the head of the hammer
  DRAW.thorcharge = {
    dim: (e) => .4 * ramp(e.t, 0, RAG.thor.wu * .85),
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, RAG.thor.wu); if (u < .08) return;
      if (field(e.cam, q.x - 100, q.y - 60, q.x + 100, q.y + 60, e.t)) { blob(q.x, q.y + 3, 34 * out(u), 16 * out(u), .3, 1.6); paint(g, PUR); }
      const L = [], f = floor(e.t * 8); for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + .9 + rnd(f + i) * .9, R = (28 + 34 * rnd(6100 + f + i)) * out(ramp(u, .2 + .2 * i, 1)); if (R > 12) tree(L, q.x + cos(a) * 12, q.y + 3 + sin(a) * 6, q.x + cos(a) * R, q.y + 3 + sin(a) * R * .52, f * 13 + i * 31, 1.6, 1); }
      lightning(g, L);
    },
    over(g, e, now) {
      const q = e.q, u = ramp(e.t, 0, RAG.thor.wu); if (!casting(q, 'thor') || u < .15) return;
      const [hx, hy] = headOf(q), L = [], f = floor(e.t * 10);
      // a few fine arcs off the head of the hammer, more as it goes up
      for (let i = 0; i < 4; i++) { if (rnd(f * 3 + i) > .25 + .7 * u) continue; const a = i * TAU / 4 + rnd(f * 5 + i) * 1.4, l = 8 + 22 * rnd(6200 + f + i) * u; tree(L, hx + cos(a) * 12, hy + sin(a) * 10, hx + cos(a) * (13 + l), hy + sin(a) * (11 + l), f * 17 + i * 23, 1 + 1.4 * u, 1); }
      around(g, q, e.cam, () => lightning(g, L));
    },
  };
  DRAW.thor = {
    dim: (e) => .42 * (1 - ramp(e.t, 1, 1.7)),
    ground(g, e) {
      const M = RAG.thor, q = e.t - M.act, x = e.cx, y = e.cy; if (q < 0) return; const fade = 1 - ramp(e.t, e.dur - .5, e.dur), spread = out(ramp(q, 0, .4)), hot = 1 - ramp(q, .3, 1.3);
      g.save(); g.globalAlpha *= fade;
      if (hot > 0 && field(e.cam, x - 190, y - 110, x + 190, y + 110, q)) { blob(x, y, 84 * spread * hot, 42 * spread * hot, .32, 1.4); blob(x, y, 40 * spread * hot, 21 * spread * hot, .48, 1.1); g.save(); g.globalAlpha *= .45; paint(g, PUR); g.restore(); }
      poly(g, ball(x, y + 2, 26 * out(ramp(q, 0, .08)), 4300, .46), '#1d0d30', null); poly(g, ball(x, y + 3, 15 * out(ramp(q, 0, .08)), 4301, .42), '#2b0d4a', null);
      for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + .3; let p = [x, y + 2]; const P = [p]; for (let j = 1; j <= 4; j++) { const an = a + (rnd(4310 + i * 7 + j) - .5) * .4, R = 24 * j * spread; p = [x + cos(an) * R, y + 2 + sin(an) * R * .52]; P.push(p); } stroke(g, P, 2, '#1d0d30'); if (q < .9) stroke(g, P.slice(0, 3), 1, q < .45 ? '#b46cff' : '#5c1fa0'); }
      g.restore();
    },
    over(g, e, now) {
      const M = RAG.thor, t = e.t, q = t - M.act, x = e.cx, y = e.cy, P = e.q;
      // the trail of the head of the hammer on its way down
      const gone = ramp(t, M.act, M.act + .2);
      if (gone < 1 && casting(P, 'thor')) { const side = cos(P.face) < -.2 ? -1 : 1, ox = P.x + side * 3, oy = P.y - HIP - 2, from = -2.4 + 3.4 * gone, to = -2.4 + 3.4 * out(ramp(t, 0, M.act)); if (to > from + .1 && field(e.cam, ox - 90, oy - 90, ox + 90, oy + 90, t)) { for (let i = 0; i <= 24; i++) { const u = i / 24, a = from + (to - from) * u, r = 2 + 8 * u ** 1.3, bx = ox + side * cos(a) * 40, by = oy + sin(a) * 40; blob(bx, by, r * 1.2, r, .4 + .25 * u, .9); if (u > .4) blob(bx, by, r * .5, r * .45, .7 + .45 * u, .5); } paint(g, PUR); } }
      if (q < 0) return;
      // it strikes, goes almost dark, strikes again along new paths, then dies away
      const L = [], again = q > .2, f = floor(q * 12);
      const life = q < .14 ? 1 : q < .2 ? .35 : q < .42 ? .9 : 1 - ramp(q, .42, 1);
      const reach = out(ramp(q, 0, .07));
      if (life > 0) for (const [n, [dx, dy, w]] of CROWN.entries()) { const s = (again ? 911 : 17) + n * 37 + (q > .42 ? f * 19 : 0); tree(L, x, y, x + dx * reach, y + dy * reach, s, w * (.35 + .65 * life), q < .6 ? 3 : 1); }
      // a few fine threads running out over the ground
      const run = out(ramp(q, .04, .45)), thin = 1 - ramp(q, .4, .95);
      if (run > 0 && thin > 0) for (let i = 0; i < 4; i++) { const a = i * TAU / 4 + .5 + (rnd(6300 + i) - .5) * .7, R = 40 + (105 + 40 * rnd(6310 + i)) * run; tree(L, x, y, x + cos(a) * R, y + sin(a) * R * .54, (again ? 500 : 41) + i * 53, 2.6 * thin, 1); }
      // now and then one last spark on the ground
      if (q > .8 && q < 1.6) for (let i = 0; i < 3; i++) { const s = floor(q * 8) * 31 + i * 71; if (rnd(s) < .55) continue; const a = rnd(s + 2) * TAU, R = 24 + 80 * rnd(s + 3), bx = x + cos(a) * R, by = y + sin(a) * R * .53; tree(L, bx, by, bx + (rnd(s + 4) - .5) * 36, by - 6 - 16 * rnd(s + 5), s, 1.6, 0); }
      // and a fine arc or two on the head of the hammer until he draws it back
      if (q < 1.2 && casting(P, 'thor')) { const [hx, hy] = headOf(P); for (let i = 0; i < 2; i++) { const s = floor(q * 10) * 11 + i * 17, a = rnd(s) * TAU; tree(L, hx + cos(a) * 10, hy + sin(a) * 9, hx + cos(a) * 26, hy + sin(a) * 22, s, 1.4, 0); } }
      around(g, P, e.cam, () => {
        lightning(g, L);
        const core = 1 - ramp(q, .06, .4); if (core > 0 && field(e.cam, x - 70, y - 50, x + 70, y + 50, t)) { blob(x, y - 2, 17 * core, 11 * core, .55, 1.1); blob(x, y - 2, 8 * core, 6 * core, 1.1, .5); paint(g, PUR); }
      });
      // the instant the hammer touches the ground, the whole air lights violet
      if (!e.calm && q < .07) { g.fillStyle = `rgba(190,140,255,${.16 * (1 - q / .07)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  // Ragna Izuchi: the hammer swung level, and one long bolt thrown off it straight ahead
  RAG.izuchi = {
    name: 'Ragna Izuchi', m: 4.4, wu: .9, act: .12, rec: 1.1, stam: 60, stag: 160, knock: 300, cd: 20, far: 430, half: 54, tone: [52, 420],
    tick(p, mv, dt, W) {
      const M = RAG.izuchi; if (p.t < mv.wu + mv.act || mv.loosed) return; mv.loosed = 1;
      const S = { x: p.x, y: p.y, a: p.face }, far = reach(W, p.x, p.y, p.face, M.far); let n = 0;
      for (const e of W.targets()) if (lane(S, e, { far, half: M.half })) { W.damage(e, { ...mv, type: 'skill', ...(e.def && e.def.boss ? {} : { st: e.def && e.def.chief ? { slow: .6, time: 1.5 } : { stun: 1 } }) }, p.face); n++; }
      if (n) { W.freeze(.18); W.shake(14); }
    },
    see(W, q, S) {
      const M = RAG.izuchi;
      loud(W, S.near, () => { for (let i = 0; i < 4; i++) W.later(i * .15, () => W.noise(.06, .1 + i * .04, 5600)); W.later(M.wu * .45, () => { W.noise(.4, .3, 5200); W.tone(70, .4, 'sawtooth', .18, -30); W.shake(7); }); W.later(M.act, () => { W.noise(.7, .46, 4800); W.noise(1.3, .36, 600); W.tone(2400, .4, 'square', .11, -1900); W.tone(38, 1.4, 'sawtooth', .3, -16); W.shake(20); W.later(.18, () => { W.noise(.45, .34, 3600); W.shake(13); }); }); });
      return { k: 'izuchi', ...S, d: reach(W, q.x, q.y, S.a, M.far), t: 0, dur: M.act + 1.35 };
    },
  };
  CASTS.izuchi = [[0, {}], [.6, { r: [-9, 1], ang: 188, l: [-4, 2], lean: -5, crouch: 7, wide: 13 }], [1, { r: [-11, 0], ang: 196, l: [-6, 2], lean: -7, crouch: 8, wide: 14 }], [1.6, { r: [13, 0], ang: -2, l: [8, 1], lean: 10, crouch: 8, wide: 14 }], [2.5, { r: [13, 1], ang: 6, l: [8, 2], lean: 9, crouch: 8, wide: 14 }], [3, {}]];
  DRAW.izuchicharge = {
    dim: (e) => .46 * ramp(e.t, 0, RAG.izuchi.wu * .8),
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, RAG.izuchi.wu); if (u < .45) return;
      if (field(e.cam, q.x - 90, q.y - 50, q.x + 90, q.y + 50, e.t)) { blob(q.x, q.y + 3, 46, 22, .34, 1.6); g.save(); g.globalAlpha *= .7; paint(g, PUR); g.restore(); }
      const L = [], f = floor(e.t * 10); for (let i = 0; i < 5; i++) { const a = i * TAU / 5 + .5 + rnd(f + i) * .8, R = 34 + 46 * rnd(7100 + f + i); tree(L, q.x + cos(a) * 12, q.y + 3 + sin(a) * 6, q.x + cos(a) * R, q.y + 3 + sin(a) * R * .52, f * 13 + i * 31, 2, 1); }
      lightning(g, L);
    },
    over(g, e, now) {
      const q = e.q, u = ramp(e.t, 0, RAG.izuchi.wu); if (!casting(q, 'izuchi') || u < .12) return;
      const C = club(q, CASTS.izuchi), hx = C.hx + C.dx * 22, hy = C.hy + C.dy * 22, L = [], f = floor(e.t * 12);
      // the sky answers: a bolt comes down into the head of the hammer, again and again until he swings
      if (u > .45 && (u < .6 || rnd(f) > .25)) tree(L, hx + (rnd(f + 3) - .5) * 90, hy - 300, hx, hy, f * 29, u < .6 ? 9 : 5 + 2 * rnd(f + 1), 4);
      for (let i = 0; i < 6; i++) { if (rnd(f * 3 + i) > .3 + .65 * u) continue; const a = i * TAU / 6 + rnd(f * 5 + i) * 1.1, l = 10 + 36 * rnd(7200 + f + i) * u; tree(L, hx + cos(a) * 11, hy + sin(a) * 9, hx + cos(a) * (12 + l), hy + sin(a) * (10 + l), f * 17 + i * 23, 1 + 2 * u, 1); }
      around(g, q, e.cam, () => {
        lightning(g, L);
        if (field(e.cam, hx - 40, hy - 40, hx + 40, hy + 40, e.t)) { blob(hx, hy, 6 + 8 * u, 5 + 6 * u, .34 + .2 * u, 1.3); g.save(); g.globalAlpha *= .55; paint(g, PUR); g.restore(); }
      });
      if (!e.calm && u > .45 && u < .52) { g.fillStyle = 'rgba(190,140,255,.14)'; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };
  DRAW.izuchi = {
    dim: (e) => .5 * (1 - ramp(e.t, .8, 1.35)),
    ground(g, e) {
      const q = e.t - RAG.izuchi.act; if (q < 0) return; const c = cos(e.a), s = sin(e.a), k = 1 - ramp(q, .5, 1.2); if (k <= 0) return;
      const d = e.d * out(ramp(q, 0, .1)), L = [], f = floor(q * 11);
      // the ground under it is lit, and threads crawl away from the path
      if (field(e.cam, min(e.x, e.x + c * d) - 60, min(e.y, e.y + s * d) - 60, max(e.x, e.x + c * d) + 60, max(e.y, e.y + s * d) + 60, e.t)) { for (let i = 0; i <= 14; i++) { const at = 30 + (d - 30) * i / 14; if (at > 0) blob(e.x + c * at, e.y + 5 + s * at, 30 * k, 15 * k, .34, 1.4); } g.save(); g.globalAlpha *= .6 * k; paint(g, PUR); g.restore(); }
      for (let i = 0; i < 8; i++) { const at = d * (.14 + .11 * i), side = i % 2 ? 1 : -1, bx = e.x + c * at, by = e.y + 5 + s * at, l = (26 + 34 * rnd(7400 + f + i)) * k; if (rnd(f * 5 + i) > .35) tree(L, bx, by, bx - s * side * l + c * l * .6, by + (c * side * l + s * l * .6) * .6, f * 37 + i * 41, 2 * k, 1); }
      lightning(g, L);
    },
    over(g, e, now) {
      const M = RAG.izuchi, q = e.t - M.act, P = e.q; if (q < 0) return;
      const c = cos(e.a), s = sin(e.a), sx = e.x + c * 30, sy = e.y - 16 + s * 22, d = max(30, e.d * out(ramp(q, 0, .08))), ex = e.x + c * d, ey = e.y - 12 + s * d;
      // one huge trunk: it strikes, goes almost dark, strikes twice more, then breaks up
      const L = [], f = floor(q * 14), strikeNo = q < .2 ? 0 : q < .42 ? 1 : 2, life = q < .15 ? 1 : q < .2 ? .35 : q < .37 ? .95 : q < .42 ? .35 : q < .62 ? .85 : 1 - ramp(q, .62, 1.05);
      const seed = 29 + strikeNo * 704 + (q > .62 ? f * 19 : 0), at = (u, off) => [sx + (ex - sx) * u - s * off, sy + (ey - sy) * u + c * off];
      if (life > 0) {
        tree(L, sx, sy, ex, ey, seed, 15 * (.3 + .7 * life), q < .65 ? 4 : 2);
        for (const [i, side] of [-1, 1].entries()) { const [mx, my] = at(.3 + .1 * i, side * 24), [tx, ty] = at(.86 + .1 * i, side * (58 + 16 * rnd(seed + i))); tree(L, sx, sy, mx, my, seed + 61 * (i + 1), 5 * life, 1); tree(L, mx, my, tx, ty, seed + 133 * (i + 1), 4 * life, 2); }
        // where it ends it bursts
        if (d > e.d * .95) for (let i = 0; i < 6; i++) { const a = e.a + (i - 2.5) * .55, l = 40 + 50 * rnd(seed + 7 + i); tree(L, ex, ey, ex + cos(a) * l, ey + sin(a) * l, seed + 300 + i * 29, 3.4 * life, 1); }
        // and one more out of the sky into the far end
        if (strikeNo === 1) tree(L, ex - 30, ey - 300, ex, ey, seed + 5, 8 * life, 3);
      }
      if (q > .7 && q < 1.2) for (let i = 0; i < 5; i++) { const k = floor(q * 10) * 31 + i * 71; if (rnd(k) < .4) continue; const u = .15 + .8 * rnd(k + 1), bx = e.x + c * e.d * u, by = e.y + s * e.d * u; tree(L, bx, by, bx + (rnd(k + 2) - .5) * 44, by - 10 - 22 * rnd(k + 3), k, 2, 0); }
      around(g, P, e.cam, () => {
        lightning(g, L);
        const core = 1 - ramp(q, .08, .65);
        if (core > 0) for (const [x, y, R] of [[sx, sy, 24], [ex, ey, d > e.d * .95 ? 20 : 0]]) if (R && field(e.cam, x - 70, y - 50, x + 70, y + 50, e.t)) { blob(x, y, R * core, R * .72 * core, .6, 1.2); blob(x, y, R * .5 * core, R * .4 * core, 1.15, .5); paint(g, PUR); }
      });
      if (!e.calm && q < .07) { g.fillStyle = `rgba(190,140,255,${.22 * (1 - q / .07)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  // ================= Nami's weather =================
  const CLIMA = {
    // Thunder Lance Tempo: a storm cloud gathers over her, and a lance of lightning comes down out of it on every enemy near
    lance: {
      name: 'Thunder Lance Tempo', m: 3.4, wu: .9, act: .12, rec: .75, stam: 40, stag: 130, knock: 240, cd: 12, far: 210, seek: 240, most: 5, burst: 46, tone: [120, 500],
      tick(p, mv, dt, W) {
        const M = CLIMA.lance; if (p.t < mv.wu + mv.act || mv.loosed) return; mv.loosed = 1;
        const hit = new Set(); let n = 0;
        // one lance for each of the nearest, and whoever stands right beside them; with nobody near, one lance straight ahead
        for (const [x, y] of marks(W, p, p.face)) for (const e of W.targets()) if (!hit.has(e) && close(e, x, y, M.burst)) { hit.add(e); W.damage(e, { ...mv, type: 'skill', ...(e.def && e.def.boss ? {} : { st: e.def && e.def.chief ? { slow: .6, time: 1.5 } : { stun: 1 } }) }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) { W.freeze(.14); W.shake(11); }
      },
      see(W, q, S) {
        const M = CLIMA.lance;
        loud(W, S.near, () => { W.noise(M.wu, .1, 300); for (let i = 0; i < 3; i++) W.later(.3 + i * .18, () => W.noise(.06, .1 + i * .05, 5600)); W.later(M.act, () => { W.noise(.5, .45, 5200); W.noise(1, .34, 500); W.tone(2600, .3, 'square', .1, -2000); W.tone(52, 1, 'sawtooth', .26, -24); W.shake(14); }); });
        return { k: 'lance', ...S, T: marks(W, q, S.a), t: 0, dur: M.act + 1.1 };
      },
    },
  };
  // where the lances are to come down
  function marks(W, p, a) {
    const M = CLIMA.lance, near = W.targets().filter((e) => hypot(e.x - p.x, e.y - p.y) < M.seek && W.clear(p.x, p.y, e.x, e.y)).sort((u, v) => hypot(u.x - p.x, u.y - p.y) - hypot(v.x - p.x, v.y - p.y)).slice(0, M.most);
    if (near.length) return near.map((e) => [e.x, e.y]);
    const far = reach(W, p.x, p.y, a, M.far); return [[p.x + cos(a) * far, p.y + sin(a) * far]];
  }
  // the staff goes up to feed the cloud, then points at what it is to hit
  CASTS.lance = [[0, {}], [.4, { r: [4, -8], ang: -80, l: [2, -4], lean: -3, crouch: 3, wide: 11 }], [1, { r: [2, -10], ang: -96, l: [0, -6], lean: -6, crouch: 4, wide: 12 }], [1.5, { r: [12, 2], ang: 8, l: [7, 3], lean: 8, crouch: 7, wide: 13 }], [2.4, { r: [12, 2], ang: 10, l: [7, 3], lean: 8, crouch: 7, wide: 13 }], [3, {}]];
  const GOLD = ENERGY.palette(['#3a2404', '#7a5208', '#c8900f', '#ffc81e', '#ffe680', '#ffffff']), CLOUD = ENERGY.palette(['#12141f', '#1e2233', '#2d3348', '#434a63', '#636b85', '#8d94ac']);
  // the same lightning in Nami's yellow
  const gold = (g, list) => lightning(g, list, ['#e09a00', '#ffc81e', '#fffbe0']);
  function cloud(cam, g, x, y, r, t) { if (r > 3 && field(cam, x - r * 2.4, y - r * 1.8, x + r * 2.4, y + r * 1.8, t)) { blob(x, y, r * 1.5, r * .85, .8, 1.2); blob(x - r, y + 3, r, r * .7, .6, 1.1); blob(x + r, y + 2, r, r * .65, .6, 1.1); blob(x + 2, y - r * .45, r * .9, r * .7, .7, 1); paint(g, CLOUD); } }
  const above = (x, y) => [x, y - 112];
  DRAW.lancecharge = {
    dim: (e) => .36 * ramp(e.t, 0, CLIMA.lance.wu * .8),
    over(g, e, now) {
      const q = e.q, u = ramp(e.t, 0, CLIMA.lance.wu); if (!casting(q, 'lance') || u < .06) return;
      const [cx, cy] = above(q.x, q.y), C = club(q, CASTS.lance), tx = C.hx + C.dx * 24, ty = C.hy + C.dy * 24, L = [], f = floor(e.t * 11);
      // threads from the staff up into the cloud, and the cloud flickering inside
      if (u > .15 && u < .85) tree(L, tx, ty, cx + (rnd(f) - .5) * 30, cy + 8, f * 29, 1.8, 1);
      if (u > .5 && rnd(f + 5) > .4) { const bx = cx + (rnd(f + 1) - .5) * 60, by = cy + 6; tree(L, bx, by, bx + (rnd(f + 2) - .5) * 50, by + 14 + 18 * rnd(f + 3), f * 41, 2, 1); }
      around(g, q, e.cam, () => gold(g, L));
      cloud(e.cam, g, cx, cy, 36 * out(u), e.t);
      if (u > .5 && rnd(f + 9) > .55 && field(e.cam, cx - 40, cy - 30, cx + 40, cy + 30, e.t)) { blob(cx + (rnd(f) - .5) * 36, cy + 4, 12, 7, .5, 1.2); g.save(); g.globalAlpha *= .7; paint(g, GOLD); g.restore(); }
    },
  };
  DRAW.lance = {
    dim: (e) => .42 * (1 - ramp(e.t, .55, 1.15)),
    over(g, e, now) {
      const M = CLIMA.lance, q = e.t - M.act, P = e.q, [cx, cy] = above(e.x, e.y);
      if (q >= 0) {
        // each strikes, goes almost dark, strikes again, then breaks up
        const L = [], heads = [], f = floor(q * 14), again = q > .2, life = q < .15 ? 1 : q < .2 ? .35 : q < .4 ? .9 : 1 - ramp(q, .4, .75), k = out(ramp(q, 0, .06)), many = e.T.length;
        for (const [n, [mx, my]] of e.T.entries()) {
          const ex = mx, ey = my - 10, a = atan2(ey - cy, ex - cx), sx = cx + cos(a) * 16, sy = cy + 10, tx = sx + (ex - sx) * k, ty = sy + (ey - sy) * k, seed = (again ? 911 : 31) + n * 137 + (q > .4 ? f * 19 : 0), dir = atan2(ty - sy, tx - sx);
          const side = (w, d) => [tx + cos(dir) * d - sin(dir) * w, ty + sin(dir) * d + cos(dir) * w];
          if (life > 0) {
            const spine = fork(sx, sy, tx, ty, seed, .05); L.push([spine, (many > 1 ? 9 : 12) * (.35 + .65 * life)]);
            for (let i = 0; i < (many > 2 ? 3 : 5); i++) { const at = spine[floor((spine.length - 1) * (.16 + .16 * i))], an = dir + (i % 2 ? 1 : -1) * (.7 + .4 * rnd(seed + i)), l = (16 + 20 * rnd(seed + i + 3)) * k; L.push([fork(at[0], at[1], at[0] + cos(an) * l, at[1] + sin(an) * l, seed + 40 + i, .28), 1.8 * life]); }
            // where it lands it bursts along the ground
            if (k >= 1) for (let i = 0; i < 5; i++) { const an = i * TAU / 5 + .4 + rnd(seed + i + 9) * .5, l = 20 + 28 * rnd(seed + i + 11); tree(L, ex, ey + 8, ex + cos(an) * l, ey + 8 + sin(an) * l * .55, seed + 300 + i * 29, 2.4 * life, 1); }
          }
          if (q > .6 && q < 1) for (let i = 0; i < 2; i++) { const r = floor(q * 10) * 31 + i * 71 + n * 13; if (rnd(r) < .4) continue; const bx = ex + (rnd(r + 1) - .5) * 70, by = ey + 8 + (rnd(r + 2) - .5) * 30; tree(L, bx, by, bx + (rnd(r + 3) - .5) * 30, by - 8 - 14 * rnd(r + 4), r, 1.6, 0); }
          if (life > .5) heads.push({ ex, ey, pts: [side(0, 24), side(10, 0), side(3, 3), side(0, -13), side(-3, 3), side(-10, 0)] }); else heads.push({ ex, ey });
        }
        around(g, P, e.cam, () => {
          gold(g, L);
          const core = 1 - ramp(q, .06, .45);
          for (const { ex, ey, pts } of heads) { if (pts) poly(g, pts, '#fffbe0', '#c8900f'); if (core > 0 && k >= 1 && field(e.cam, ex - 60, ey - 40, ex + 60, ey + 50, e.t)) { blob(ex, ey + 4, 22 * core, 15 * core, .6, 1.2); blob(ex, ey + 4, 11 * core, 8 * core, 1.15, .5); paint(g, GOLD); } }
        });
        if (!e.calm && q < .07) { g.fillStyle = `rgba(255,236,150,${.2 * (1 - q / .07)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
      }
      // the cloud empties itself and comes apart
      const gone = ramp(q, .3, .95); g.save(); g.globalAlpha *= 1 - gone; cloud(e.cam, g, cx, cy, 36 * (1 - .4 * gone), e.t); g.restore();
    },
  };

  // Thunderbolt Tempo: a great storm cloud over her drops a ring of bolts all round, and the ground between them arcs
  const RING = { rx: 150, ry: 82, n: 10 };
  const ringAt = (x, y, i) => { const a = i * TAU / RING.n + .2; return [x + cos(a) * RING.rx, y + sin(a) * RING.ry]; };
  CLIMA.ring = {
    name: 'Thunderbolt Tempo', m: 4.6, wu: 1.1, act: .14, rec: 1.05, stam: 60, stag: 200, knock: 280, cd: 26, inner: .5, outer: 1.25, tone: [80, 520],
    tick(p, mv, dt, W) {
      const M = CLIMA.ring; if (p.t < mv.wu + mv.act || mv.loosed) return; mv.loosed = 1;
      let n = 0;
      // whoever stands on the ring or close to it; the middle is left alone
      for (const e of W.targets()) { const d = hypot((e.x - p.x) / RING.rx, (e.y - p.y) / RING.ry), pad = (e.r || 8) / RING.ry; if (d < M.inner - pad || d > M.outer + pad) continue; W.damage(e, { ...mv, type: 'skill', ...(e.def && e.def.boss ? {} : { st: e.def && e.def.chief ? { slow: .5, time: 2 } : { stun: 1.3 } }) }, atan2(e.y - p.y, e.x - p.x)); n++; }
      if (n) { W.freeze(.18); W.shake(15); }
    },
    see(W, q, S) {
      const M = CLIMA.ring;
      loud(W, S.near, () => { W.noise(M.wu, .14, 260); for (let i = 0; i < 5; i++) W.later(.2 + i * .17, () => W.noise(.06, .08 + i * .04, 5600)); W.later(M.act, () => { W.noise(.6, .48, 5200); W.noise(1.5, .4, 420); W.tone(2500, .4, 'square', .11, -2000); W.tone(36, 1.5, 'sawtooth', .3, -14); W.shake(22); W.later(.2, () => { W.noise(.45, .36, 4200); W.shake(14); }); }); });
      return { k: 'ring', ...S, t: 0, dur: M.act + 1.4 };
    },
  };
  CASTS.ring = [[0, {}], [.45, { r: [3, -9], ang: -86, l: [1, -5], lean: -3, crouch: 3, wide: 12 }], [1, { r: [1, -11], ang: -94, l: [-1, -7], lean: -7, crouch: 4, wide: 14 }], [1.6, { r: [11, 7], ang: 66, l: [7, 6], lean: 9, crouch: 9, wide: 15 }], [2.45, { r: [11, 7], ang: 66, l: [7, 6], lean: 9, crouch: 9, wide: 15 }], [3, {}]];
  const storm = (x, y) => [x, y - 138];
  DRAW.ringcharge = {
    dim: (e) => .48 * ramp(e.t, 0, CLIMA.ring.wu * .8),
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, CLIMA.ring.wu); if (u < .4) return; const L = [], f = floor(e.t * 10);
      // where they will fall, the ground already crackles
      for (let i = 0; i < RING.n; i++) { if (rnd(f * 7 + i) > (u - .4) * 1.4) continue; const [x, y] = ringAt(q.x, q.y, i); tree(L, x, y, x + (rnd(f + i) - .5) * 34, y - 6 - 12 * rnd(f + i + 3), f * 13 + i * 31, 1.4, 0); }
      gold(g, L);
    },
    over(g, e, now) {
      const q = e.q, u = ramp(e.t, 0, CLIMA.ring.wu); if (!casting(q, 'ring') || u < .06) return;
      const [cx, cy] = storm(q.x, q.y), C = club(q, CASTS.ring), tx = C.hx + C.dx * 24, ty = C.hy + C.dy * 24, L = [], f = floor(e.t * 11);
      if (u > .12 && u < .9) tree(L, tx, ty, cx + (rnd(f) - .5) * 50, cy + 12, f * 29, 2.2, 2);
      if (u > .4) for (let i = 0; i < 3; i++) { if (rnd(f * 5 + i) < .45) continue; const bx = cx + (rnd(f + i) - .5) * 130, by = cy + 10; tree(L, bx, by, bx + (rnd(f + i + 2) - .5) * 60, by + 14 + 24 * rnd(f + i + 3), f * 41 + i * 7, 2.2, 1); }
      around(g, q, e.cam, () => gold(g, L));
      cloud(e.cam, g, cx, cy, 62 * out(u), e.t);
      if (u > .45 && rnd(f + 9) > .4 && field(e.cam, cx - 80, cy - 40, cx + 80, cy + 40, e.t)) { blob(cx + (rnd(f) - .5) * 100, cy + 6, 20, 11, .5, 1.3); g.save(); g.globalAlpha *= .7; paint(g, GOLD); g.restore(); }
    },
  };
  DRAW.ring = {
    dim: (e) => .54 * (1 - ramp(e.t, .75, 1.4)),
    ground(g, e) {
      const q = e.t - CLIMA.ring.act; if (q < 0) return; const fade = 1 - ramp(e.t, e.dur - .5, e.dur);
      g.save(); g.globalAlpha *= fade; for (let i = 0; i < RING.n; i++) { const [x, y] = ringAt(e.x, e.y, i); poly(g, ball(x, y + 2, 12 * out(ramp(q, 0, .1)), 8000 + i, .45), '#241804', null); } g.restore();
    },
    over(g, e, now) {
      const M = CLIMA.ring, q = e.t - M.act, P = e.q, [cx, cy] = storm(e.x, e.y);
      if (q >= 0) {
        // they strike, go almost dark, strike again, then break up
        const L = [], f = floor(q * 14), again = q > .22, life = q < .17 ? 1 : q < .22 ? .35 : q < .46 ? .9 : 1 - ramp(q, .46, .85), k = out(ramp(q, 0, .07)), feet = [];
        for (let i = 0; i < RING.n; i++) {
          const [x, y] = ringAt(e.x, e.y, i), sx = cx + cos(i * TAU / RING.n + .2) * 46, sy = cy + 12 + sin(i * TAU / RING.n + .2) * 8, seed = (again ? 911 : 31) + i * 137 + (q > .46 ? f * 19 : 0); feet.push([x, y]);
          if (life > 0) { tree(L, sx, sy, sx + (x - sx) * k, sy + (y - sy) * k, seed, 8 * (.35 + .65 * life), q < .65 ? 2 : 0); if (k >= 1) for (let j = 0; j < 3; j++) { const an = j * TAU / 3 + rnd(seed + j) * 2, l = 16 + 24 * rnd(seed + j + 5); tree(L, x, y, x + cos(an) * l, y + sin(an) * l * .55, seed + 300 + j * 29, 2.2 * life, 0); } }
        }
        // then the current runs from one to the next, all the way round
        const run = ramp(q, .08, .3), hold = 1 - ramp(q, .65, 1.05);
        if (run > 0 && hold > 0) for (let i = 0; i < RING.n; i++) { if (i / RING.n > run) continue; const a = feet[i], b = feet[(i + 1) % RING.n]; L.push([fork(a[0], a[1], b[0], b[1], floor(q * 11) * 31 + i * 7, .18), 4.4 * hold]); }
        around(g, P, e.cam, () => {
          gold(g, L);
          const core = 1 - ramp(q, .08, .6);
          if (core > 0 && k >= 1) for (const [x, y] of feet) if (field(e.cam, x - 40, y - 30, x + 40, y + 30, e.t)) { blob(x, y, 17 * core, 11 * core, .6, 1.2); blob(x, y, 9 * core, 6 * core, 1.15, .5); paint(g, GOLD); }
        });
        if (!e.calm && q < .08) { g.fillStyle = `rgba(255,236,150,${.28 * (1 - q / .08)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
      }
      const gone = ramp(q, .45, 1.2); g.save(); g.globalAlpha *= 1 - gone; cloud(e.cam, g, cx, cy, 62 * (1 - .35 * gone), e.t); g.restore();
    },
  };


  // ================= Usopp's seeds =================
  // Devil: a seed for every enemy near; where it lands a man-eating plant shoots up beside them and bites (arms-plant.js paints it)
  const DEVIL = { tall: 40, fly: .34, stay: 1.5, gone: .5 };
  const KABUTO = {
    devil: {
      name: 'Devil', m: 2.4, wu: .6, act: .72, rec: .4, stam: 40, stag: 120, knock: 0, cd: 14, far: 150, seek: 240, most: 5, burst: 34, tone: [200, 300],
      tick(p, mv, dt, W) {
        const M = KABUTO.devil; if (p.t < mv.wu + mv.act || mv.loosed) return; mv.loosed = 1;
        const hit = new Set(); let n = 0;
        for (const [x, y] of mv.seeds || beds(W, p, p.face)) for (const e of W.targets()) if (!hit.has(e) && close(e, x, y, M.burst)) { hit.add(e); W.damage(e, { ...mv, type: 'skill', ...(e.def && e.def.boss ? {} : { st: e.def && e.def.chief ? { slow: .6, time: 1.5 } : { stun: 1.2 } }) }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) { W.freeze(.1); W.shake(8); }
      },
      see(W, q, S) {
        const M = KABUTO.devil, T = beds(W, q, S.a); if (q.move) q.move.seeds = T; // the bite comes down where the plant came up
        loud(W, S.near, () => { W.noise(.12, .25, 2400); W.tone(420, .18, 'triangle', .14, -200); W.later(DEVIL.fly, () => { W.noise(.45, .3, 700); W.tone(90, .5, 'sawtooth', .16, 60); }); W.later(M.act, () => { W.noise(.14, .45, 1500); W.tone(70, .35, 'square', .18, -30); W.shake(7); }); });
        return { k: 'devil', ...S, T, t: 0, dur: M.act + DEVIL.stay + DEVIL.gone };
      },
    },
  };
  // where the seeds come down
  function beds(W, p, a) {
    const M = KABUTO.devil, near = W.targets().filter((e) => hypot(e.x - p.x, e.y - p.y) < M.seek && W.clear(p.x, p.y, e.x, e.y)).sort((u, v) => hypot(u.x - p.x, u.y - p.y) - hypot(v.x - p.x, v.y - p.y)).slice(0, M.most);
    if (near.length) return near.map((e) => [e.x, e.y]);
    const far = reach(W, p.x, p.y, a, M.far); return [[p.x + cos(a) * far, p.y + sin(a) * far]];
  }
  // the fork is held out, the seed drawn back to the cheek and let go
  const AIM = { r: [12, -3], ang: -90, l: [6, -3], lean: 3, crouch: 4, wide: 12 };
  CASTS.devil = [[0, {}], [.35, { r: [11, -3], ang: -90, l: [5, -3], lean: 1, crouch: 3, wide: 11 }], [.85, { r: [12, -3], ang: -90, l: [-6, -3], lean: -4, crouch: 5, wide: 13 }], [1, AIM], [2.5, AIM], [3, {}]];
  const seedAt = (g, x, y, r) => { poly(g, ball(x, y, r, 41, 1), '#4a2c14', '#140a04'); g.fillStyle = '#b4dc6c'; g.fillRect(x - 1, y - r - 2, 4, 2); };
  DRAW.devilcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, KABUTO.devil.wu); if (!casting(q, 'devil') || u < .2 || q.t >= q.move.wu) return;
      const C = club(q, CASTS.devil); seedAt(g, round2(C.hx - C.c * (2 + 16 * ramp(u, .35, .9))), round2(C.hy - 8), 3 + 2 * u);
      motes(g, C.hx, C.hy - 8, u * .5, e.t, 610, 7, 14);
    },
  };
  // one plant through its life: it shoots up, opens, snaps shut on whoever is there, chews and sinks back
  function sprout(g, p, P, i, over) {
    const [x, y] = P.T[i], t = P.t - DEVIL.fly - i * .03, snap = P.act - DEVIL.fly - i * .03, sink = ramp(P.t, P.dur - DEVIL.gone, P.dur); if (t < 0) return;
    const lunge = t > snap - .09 && t < snap + .28; if (lunge !== over) return;
    const side = x >= P.x ? 1 : -1, grow = out(ramp(t, 0, .26)) * (1 - .6 * sink), H = max(12, Math.round(DEVIL.tall * grow / 4) * 4 + 2);
    const gape = t < snap - .09 ? .8 + .3 * ramp(t, .18, snap - .1) : t < snap ? .4 : lunge ? 0 : t < snap + .75 ? .4 + .5 * (floor((t - snap) * 6) % 2) : .9;
    const reachIn = lunge ? 12 : 0, bx = x + side * (20 - reachIn), by = y + (over ? 3 : -3);
    g.save(); g.globalAlpha *= 1 - sink * sink; PLANTS.put(g, bx, by, PLANTS.plant(H, -side, Math.round(gape * 10) / 10, 3 + i * 7)); g.restore();
  }
  const clods = (g, x, y, t, seed) => { const k = ramp(t, 0, .45); if (k <= 0 || k >= 1) return; for (let i = 0; i < 9; i++) { const a = -PI + (i + rnd(seed + i)) * PI / 9, l = 8 + 22 * rnd(seed + i + 9); g.fillStyle = ['#362012', '#6e4a28', '#8c6438'][i % 3]; g.fillRect(round2(x + cos(a) * l * out(k)), round2(y + sin(a) * l * out(k) + 26 * k * k), 4, 4); } };
  DRAW.devil = {
    dim: (e) => .2 * (1 - ramp(e.t, e.dur - .7, e.dur)),
    ground(g, e) {
      const P = { ...e, act: KABUTO.devil.act };
      for (const i of e.T.map((_, n) => n).sort((a, b) => e.T[a][1] - e.T[b][1])) sprout(g, e.q, P, i, false);
    },
    over(g, e) {
      const M = KABUTO.devil, P = { ...e, act: M.act }, C = [e.x + (cos(e.a) < -.2 ? -14 : 14), e.y - 34];
      around(g, e.q, e.cam, () => {
        for (const i of e.T.map((_, n) => n).sort((a, b) => e.T[a][1] - e.T[b][1])) sprout(g, e.q, P, i, true);
        for (const [i, [x, y]] of e.T.entries()) {
          if (e.t < DEVIL.fly) { // the seeds fly in an arc, one to each
            for (let n = 0; n < 4; n++) { const k = max(0, ramp(e.t, 0, DEVIL.fly) - n * .05), sx = round2(C[0] + (x - C[0]) * k), sy = round2(C[1] + (y - C[1]) * k - sin(k * PI) * 46); if (n) { g.fillStyle = `rgba(180,220,108,${.7 - n * .18})`; g.fillRect(sx - 1, sy - 1, 4, 4); } else seedAt(g, sx, sy, 5); }
          }
          clods(g, x, y, e.t - DEVIL.fly - i * .03, 70 + i * 13);
        }
      });
    },
  };

  // Firebird Star: the seed leaves the fork as a great bird of fire that goes straight through everything in its road (arms-bird.js paints it)
  const BIRDF = { size: .56, lead: 115, fade: .65, burnt: 2.1 };
  const birdAt = (t) => { const M = KABUTO.firebird, k = ramp(t, 0, M.act); return BIRDF.lead + M.far * (.55 * k + .45 * out(k)) + 20 * ramp(t, M.act, M.act + BIRDF.fade); };
  KABUTO.firebird = {
    name: 'Firebird Star', m: 4.4, wu: 1, act: .9, rec: .45, stam: 60, stag: 220, knock: 260, cd: 24, far: 110, half: 56, tone: [90, 500],
    tick(p, mv, dt, W) {
      const M = KABUTO.firebird; if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), hit = new Set(), blow = { ...mv, type: 'skill' };
      // it burns each one once, as the bird reaches them
      for (let i = 1; i <= 14; i++) SWORDS.after(M.act * i / 14, (W) => {
        const head = birdAt(M.act * i / 14) + 80; let n = 0;
        for (const e of W.targets()) { const dx = e.x - x, dy = e.y - y, along = dx * c + dy * s; if (hit.has(e) || along < -10 || along > head || abs(dy * c - dx * s) > M.half + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; hit.add(e); W.damage(e, { ...blow, st: { burn: 12, time: 3 } }, a); n++; }
        if (n) { W.freeze(.08); W.shake(10); }
      });
    },
    see(W, q, S) {
      const M = KABUTO.firebird;
      loud(W, S.near, () => { W.noise(M.act + .5, .45, 800); W.noise(.3, .3, 3200); W.tone(1500, .5, 'sawtooth', .1, -900); W.tone(70, 1.1, 'sawtooth', .24, 30); W.shake(13); W.later(M.act, () => { W.noise(.7, .4, 500); W.tone(48, .8, 'square', .16, -20); W.shake(14); }); });
      const C = club(q, CASTS.firebird);
      const c = cos(S.a), sn = sin(S.a), along = (e) => (e.x - q.x) * c + (e.y - q.y) * sn;
      // whoever stands in its road: a pillar of flame goes up under each as the bird reaches them
      const T = W.targets().filter((e) => along(e) > 0 && along(e) < birdAt(M.act) + 80 && abs((e.y - q.y) * c - (e.x - q.x) * sn) < M.half + (e.r || 8) && W.clear(q.x, q.y, e.x, e.y)).slice(0, 6).map((e) => [e.x, e.y, along(e)]);
      return { k: 'firebird', ...S, T, sx: C.hx + C.dx * 14, sy: C.hy - 8, t: 0, dur: M.act + BIRDF.burnt };
    },
  };
  CASTS.firebird = [[0, {}], [.3, { r: [11, -3], ang: -90, l: [3, -3], lean: 1, crouch: 4, wide: 12 }], [.9, { r: [12, -3], ang: -90, l: [-8, -3], lean: -6, crouch: 7, wide: 15 }], [1, AIM], [2.5, AIM], [3, {}]];
  // which way the flames are pulled: back the way it came, and up
  const pull = (c, s) => { const x = -c * .95, y = -s * .95 - .31, l = hypot(x, y); return [x / l, y / l]; };
  DRAW.firebirdcharge = {
    dim: (e) => .35 * ramp(e.t, 0, KABUTO.firebird.wu),
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, KABUTO.firebird.wu); if (!casting(q, 'firebird') || q.t >= q.move.wu) return;
      const C = club(q, CASTS.firebird), x = C.hx - C.c * (2 + 18 * ramp(u, .3, .9)), y = C.hy - 8, fx = C.hx + C.dx * 14;
      // a flame gathering in the pouch, licking up, joined to the fork
      PLUMES.fire(g, e.cam, [x - 70, y - 110, x + 70, y + 30], e.t, [-C.c * .25, -.97], 6 + 30 * u, (m) => {
        PLUMES.line(m, [x, y, (x + fx) / 2, y, fx, y], 3, .7);
        m.beginPath(); m.arc(x, y, 3 + 9 * u, 0, TAU); m.fillStyle = PLUMES.grey(.7 + .3 * u); m.fill();
      });
    },
  };
  // a ring thrown out over the ground: one unbroken band, white inside, red at its rim
  function shock(g, x, y, k, R) {
    if (k <= 0 || k >= 1) return; const r = R * out(k), w = 26 * (1 - k) + 5; g.save(); g.globalAlpha *= 1 - k * k;
    for (const [d, col] of [[0, '#b02408'], [w * .3, '#ff8214'], [w * .62, '#ffe05c']]) { g.fillStyle = col; const a = r - d, b = a - w * .4, n = ceil(a); for (let j = -ceil(a * .5); j <= a * .5; j += 2) { const v = j / (a * .5), u = j / (b * .5), o = a * Math.sqrt(max(0, 1 - v * v)), i = abs(u) < 1 ? b * Math.sqrt(1 - u * u) : 0; if (i > 0) { g.fillRect(round2(x - o), round2(y + j), max(2, round2(o - i)), 2); g.fillRect(round2(x + i), round2(y + j), max(2, round2(o - i)), 2); } else g.fillRect(round2(x - o), round2(y + j), round2(o * 2), 2); } }
    g.restore();
  }
  const oval = (g, x, y, rx, ry, col) => { g.fillStyle = col; for (let j = -round2(ry); j <= ry; j += 2) { const o = rx * Math.sqrt(max(0, 1 - (j / ry) ** 2)); g.fillRect(round2(x - o), round2(y + j), round2(o * 2), 2); } };
  DRAW.firebird = {
    dim: (e) => .42 * (1 - ramp(e.t, KABUTO.firebird.act, KABUTO.firebird.act + BIRDF.fade)),
    // the road it leaves burning, and a pillar under everyone it goes through: one fire along the ground
    ground(g, e) {
      const M = KABUTO.firebird, t = e.t, c = cos(e.a), s = sin(e.a), head = birdAt(min(t, M.act)) + 30, die = ramp(t, M.act + 1, e.dur), on = (d) => [e.x + c * d, e.y + 4 + s * d];
      const A = on(34), B = on(max(36, head));
      g.save(); g.globalAlpha *= 1 - ramp(t, e.dur - .5, e.dur);
      for (let d = 40; d < head; d += 8) { const [x, y] = on(d); oval(g, x, y + 2, 16 + 7 * rnd(d), 7 + 3 * rnd(d + 1), 'rgba(28,10,4,.5)'); }
      // the light it throws on the ground as it passes over
      if (t < M.act + .3) { const [x, y] = on(birdAt(t)); oval(g, x, y, 130, 52, 'rgba(255,130,30,.13)'); oval(g, x, y, 80, 32, 'rgba(255,170,60,.16)'); }
      const m0 = g.getTransform(), cam = [-m0.e / m0.a, -m0.f / m0.d];
      PLUMES.fire(g, cam, [min(A[0], B[0]) - 70, min(A[1], B[1]) - 150, max(A[0], B[0]) + 70, max(A[1], B[1]) + 40], t, [0, -1], 22, (m) => {
        m.globalCompositeOperation = 'lighten';
        PLUMES.line(m, [A[0], A[1], (A[0] + B[0]) / 2, (A[1] + B[1]) / 2, B[0], B[1]], 9 * (1 - .6 * die), .62 * (1 - die));
        for (const [x, y, d] of e.T) {
          const since = t - M.act * ramp(d - 60, 0, birdAt(M.act) - 60), up = out(ramp(since, 0, .16)) * (1 - ramp(since, 1.05, 1.6)); if (since < 0 || up <= .02) continue;
          const H = 150 * up, W = 30 * up + 5;
          PLUMES.blade(m, [x - W, y + 6, x - W * .35, y - H * .4, x, y - H, x + W * .35, y - H * .4, x + W, y + 6, x, y + 14, x - W, y + 6], .78);
          PLUMES.line(m, [x, y + 4, x - 3, y - H * .3, x, y - H * .62], W * .55, 1);
        }
      });
      g.restore();
      shock(g, e.x, e.y + 2, ramp(t, 0, .34), 74);
      for (const [x, y, d] of e.T) shock(g, x, y + 4, ramp(t - M.act * ramp(d - 60, 0, birdAt(M.act) - 60), 0, .36), 62);
      const [hx, hy] = on(birdAt(M.act) + 10); shock(g, hx, hy, ramp(t, M.act + .08, M.act + .55), 150);
    },
    over(g, e) {
      const M = KABUTO.firebird, t = e.t, c = cos(e.a), s = sin(e.a), d = birdAt(t), x = e.x + c * d, y = e.y - 30 + s * d, end = ramp(t, M.act, M.act + BIRDF.fade), grow = out(ramp(t, 0, .18));
      const size = .25 + (BIRDF.size - .25) * grow, beat = sin(t * 17), flap = .78 + .3 * beat, body = t < M.act + .14 ? 1 : 0, bx = x - c * 30 * size, by = y - s * 30 * size;
      if (t >= M.act + BIRDF.fade) return;
      g.save(); g.globalAlpha *= 1 - ramp(t, M.act + BIRDF.fade * .45, M.act + BIRDF.fade);
      // one fire: the trail from the fork, the bird and, at the end, the blaze it breaks into
      PLUMES.fire(g, e.cam, [e.cam[0], e.cam[1], e.cam[0] + 660, e.cam[1] + 380], t, pull(c, s), 30, (m) => {
        m.globalCompositeOperation = 'lighten';
        const from = ramp(t, M.act * .7, M.act + BIRDF.fade), k = (v) => [e.sx + (bx - e.sx) * v, e.sy + (by - e.sy) * v];
        for (let i = 0; i < 12; i++) { const v0 = from + (1 - from) * i / 12, v1 = from + (1 - from) * (i + 1) / 12, A = k(v0), B = k(v1); PLUMES.line(m, [...A, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + sin(i * 1.7 - t * 20) * 3, ...B], 6 + 14 * v1, .62 + .3 * v1); }
        if (body) PLUMES.bird(m, x, y, e.a, size, flap, t);
        if (end > 0) {
          const hx = x, hy = y, R = 40 + 60 * out(end), heat = 1 - .25 * end;
          m.beginPath(); for (let i = 0; i <= 36; i++) { const an = i * TAU / 36, l = R * (i % 2 ? .45 : .75 + .5 * rnd(660 + i)); m.lineTo(hx + cos(an) * l, hy + sin(an) * l * .7); }
          m.fillStyle = PLUMES.grey(.8 * heat); m.fill();
          m.beginPath(); m.arc(hx, hy, R * .36, 0, TAU); m.fillStyle = PLUMES.grey(1.05 * heat); m.fill();
        }
      }, [e.q.x - c * 5, e.q.y - 18, 13, 24, c, s]);
      if (body) PLUMES.eye(g, x, y, e.a, size);
      g.restore();
      // the whole screen lights up as it leaves the fork and as it breaks
      const lit = max(.3 * (1 - ramp(t, 0, .14)), t > M.act + .06 ? .34 * (1 - ramp(t, M.act + .06, M.act + .24)) : 0);
      if (lit > 0 && !e.calm) { g.fillStyle = `rgba(255,190,90,${lit})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  // ---------- Mogura, Katakuri's trident ----------
  // Triple Jab: three quick short stabs, a little high, a little low, then straight and hardest
  const POLE = {
    jabs: {
      name: 'Triple Jab', m: .9, wu: .26, act: .46, rec: .3, stam: 24, stag: 40, knock: 40, cd: 6, far: 96, gap: .15, turn: [-.28, .28, 0], tone: [380, 700],
      tick(p, mv, dt, W) {
        const M = POLE.jabs; if (p.t < mv.wu) return;
        if (mv.n === undefined) mv.n = 0;
        while (mv.n < 3 && p.t >= mv.wu + .05 + mv.n * M.gap) {
          const k = mv.n++, a = p.face + M.turn[k], c = cos(a), s = sin(a), far = M.far + (k === 2 ? 18 : 0); let hit = 0;
          for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > far + r || abs(dy * c - dx * s) > 12 + along * .16 + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill', stag: k === 2 ? 90 : mv.stag, knock: k === 2 ? 210 : mv.knock }, a); hit++; }
          if (hit) { W.freeze(k === 2 ? .09 : .035); W.shake(k === 2 ? 7 : 3); }
        }
      },
      see(W, q, S) {
        const M = POLE.jabs;
        loud(W, S.near, () => { for (let k = 0; k < 3; k++) W.later(.05 + k * M.gap, () => { W.noise(.09, .2 + k * .06, 4800 - k * 700); W.tone(900 - k * 130, .08, 'sawtooth', .08, -500); }); W.later(.05 + 2 * M.gap, () => W.tone(70, .35, 'sawtooth', .18, -30)); });
        return { k: 'jabs', ...S, t: 0, dur: .75 };
      },
    },
    // Spiral Drill: she goes through the line behind Mogura, the whole trident spinning
    drill: {
      name: 'Spiral Drill', m: 3.3, wu: .55, act: .34, rec: .5, stam: 40, stag: 120, knock: 260, cd: 12, dash: 130, ahead: 120, half: 30, tone: [90, 520],
      tick(p, mv, dt, W) {
        const M = POLE.drill; if (p.t < mv.wu) return;
        if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0, hit: new Set() };
        const G = mv.go; if (G.t >= 1) return;
        G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
        // everyone the drill has reached so far, once each
        const c = cos(G.a), s = sin(G.a), front = G.d * G.t + M.ahead * min(1, G.t * 2); let n = 0;
        for (const e of W.targets()) { if (G.hit.has(e)) continue; const dx = e.x - G.x, dy = e.y - G.y, along = dx * c + dy * s, r = e.r || 8; if (along < -8 || along > front + r || abs(dy * c - dx * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; G.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, G.a); n++; }
        if (n) { W.freeze(.1); W.shake(10); }
      },
      see(W, q, S) {
        const M = POLE.drill;
        loud(W, S.near, () => { W.noise(M.act + .25, .3, 2600); for (let i = 0; i < 5; i++) W.later(i * .07, () => W.tone(240 + i * 90, .12, 'sawtooth', .09, 160)); W.later(M.act, () => { W.noise(.45, .36, 900); W.tone(54, .7, 'sawtooth', .22, -24); W.shake(12); }); });
        return { k: 'drill', ...S, t: 0, dur: M.act + .42 };
      },
    },
  };
  const JAB = (x, ang, l, lean) => ({ r: [x, -1], ang, l: [l, 0], lean, crouch: 8, wide: 15 });
  CASTS.jabs = [[0, {}], [.8, JAB(-5, 0, -9, -3)], [1, JAB(-7, 0, -10, -4)], [1.11, JAB(14, -12, 6, 9)], [1.28, JAB(1, 0, -6, 2)], [1.44, JAB(14, 12, 6, 9)], [1.61, JAB(1, 0, -6, 2)], [1.77, JAB(17, 0, 8, 12)], [2.45, JAB(16, 0, 7, 10)], [3, {}]];
  CASTS.drill = [[0, {}], [.45, JAB(-4, 0, -8, -3)], [1, JAB(-9, 0, -11, -6)], [1.22, JAB(17, 0, 9, 13)], [2.5, JAB(16, 0, 8, 12)], [3, {}]];
  const VIOLET = ENERGY.palette(['#4a2a78', '#7a50b8', '#a888e0', '#d4c4f8', '#f0eaff', '#ffffff']);
  // one pointed body of force from (x, y) along a: len long, h thick at its fattest
  function stab(x, y, a, len, h, heat) { for (let d = 0; d <= len; d += 3) { const u = d / len, r = h * (u < .7 ? (u / .7) ** 1.4 : (max(0, 1 - u) / .3) ** .8); if (r >= 2) blob(x + cos(a) * d, y + sin(a) * d, max(3, r), max(3, r), heat * (.3 + .75 * min(1, u * 1.3)), .5); } }
  const gripOf = (q) => { const C = club(q, CASTS.jabs); return [C.hx, C.hy]; };
  // one picture of force for all three jabs, painted twice: whole under the pirate, so Mogura lies on top of it,
  // and again over everything but only past the prongs, so the points run across whoever is stabbed
  const camOf = (g) => { const m = g.getTransform(); return [-m.e / m.a, -m.f / m.d]; };
  function force(g, e, cam) {
    const M = POLE.jabs, q = e.q, [hx, hy] = casting(q, 'jabs') ? gripOf(q) : [q.x, q.y - HIP], live = [];
    for (let k = 0; k < 3; k++) { const t = e.t - .05 - k * M.gap + .04; if (t < 0) continue; const grow = out(ramp(t, 0, .07)), fade = 1 - ramp(e.t, .46 + k * .04, .68 + k * .03); if (fade > .03) live.push({ a: e.a + M.turn[k], len: (k === 2 ? M.far + 16 : M.far - 14) * grow, fade, k }); }
    if (!live.length || !field(cam, hx - 160, hy - 130, hx + 160, hy + 130, e.t)) return;
    for (const S of live) stab(hx, hy, S.a, S.len, (S.k === 2 ? 15 : 12) * S.fade, .45 + .6 * S.fade);
    paint(g, VIOLET);
  }
  DRAW.jabscharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, POLE.jabs.wu); if (!casting(q, 'jabs') || u < .3) return;
      const [hx, hy] = gripOf(q), x = hx + cos(q.face) * 46, y = hy + sin(q.face) * 46;
      if (field(camOf(g), x - 30, y - 30, x + 30, y + 30, e.t)) { blob(x, y, 20 * u, 9 * u, .95, .6); paint(g, VIOLET); }
    },
  };
  DRAW.jabs = {
    ground(g, e) { force(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q, [hx, hy] = casting(q, 'jabs') ? gripOf(q) : [q.x, q.y - HIP], c = cos(e.a), s = sin(e.a), x = hx + c * 54, y = hy + s * 54;
      // the half of the world past the prongs
      g.save(); g.beginPath(); g.moveTo(x - s * 400, y + c * 400); g.lineTo(x - s * 400 + c * 600, y + c * 400 + s * 600); g.lineTo(x + s * 400 + c * 600, y - c * 400 + s * 600); g.lineTo(x + s * 400, y - c * 400); g.closePath(); g.clip();
      force(g, e, e.cam); g.restore();
    },
  };

  // the drill: a pointed core from the hands, len long and fat thick, with two coils of force wound round it
  function auger(g, cam, x, y, a, len, fat, spin, t) {
    const c = cos(a), s = sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    if (len < 16 || fat < .08 || !field(cam, x - len - 60, y - len - 60, x + len + 60, y + len + 60, t)) return;
    for (let u = 8; u <= len; u += 3) { const k = (u - 8) / (len - 8), r = fat * (k < .72 ? 6 + 20 * k / .72 : 26 * (max(0, 1 - k) / .28) ** .9); if (r > 2) { const [px, py] = at(u, 0); blob(px, py, r * .7, r * .7, .3 + .4 * k, .45); } }
    for (const ph of [0, PI]) { const pts = []; for (let u = 6; u <= len - 4; u += 5) { const k = (u - 6) / (len - 10), [px, py] = at(u, sin(u * .075 - spin + ph) * 32 * fat * sin(PI * min(1, k * .95 + .05))); pts.push([px, py, (2 + 4.5 * k) * min(1, fat + .25)]); } ENERGY.arc(pts, 1.05); }
    paint(g, VIOLET);
  }
  // painted whole under the pirate, so Mogura itself lies on top of the drill, and again over everything only past the prongs
  function beyond(g, hx, hy, a, paintIt) {
    const c = cos(a), s = sin(a), x = hx + c * 60, y = hy + s * 60;
    g.save(); g.beginPath(); g.moveTo(x - s * 400, y + c * 400); g.lineTo(x - s * 400 + c * 600, y + c * 400 + s * 600); g.lineTo(x + s * 400 + c * 600, y - c * 400 + s * 600); g.lineTo(x + s * 400, y - c * 400); g.closePath(); g.clip(); paintIt(); g.restore();
  }
  function winding(g, e, cam, front) {
    const q = e.q, u = ramp(e.t, 0, POLE.drill.wu); if (!casting(q, 'drill') || u < .2) return;
    const C = club(q, CASTS.drill), paintIt = () => auger(g, cam, C.hx, C.hy, q.face, 70 + 34 * u, .5 * u, e.t * 34, e.t);
    if (front) beyond(g, C.hx, C.hy, q.face, paintIt); else paintIt();
  }
  function drilling(g, e, cam, front) {
    const M = POLE.drill, q = e.q, [hx, hy] = casting(q, 'drill') ? handsOf(q) : [q.x, q.y - HIP];
    const grow = out(ramp(e.t, 0, M.act * .6)), gone = ramp(e.t, M.act + .08, e.dur), slide = 46 * out(gone);
    // it winds itself out thin, running on a little past where she stops
    const paintIt = () => auger(g, cam, hx + cos(e.a) * slide, hy + sin(e.a) * slide, e.a, (90 + 96 * grow) * (1 - .25 * gone), 1 - gone, e.t * 34, e.t);
    if (front) beyond(g, hx, hy, e.a, paintIt); else paintIt();
  }
  const handsOf = (q) => { const C = club(q, CASTS.drill); return [C.hx, C.hy]; };
  DRAW.drillcharge = { ground(g, e) { winding(g, e, camOf(g), false); }, over(g, e) { winding(g, e, e.cam, true); } };
  DRAW.drill = { ground(g, e) { drilling(g, e, camOf(g), false); }, over(g, e) { drilling(g, e, e.cam, true); } };

  // ---------- Smoker's jitte ----------
  // Seastone Thrust: one quick stab, the sea opening in rings past its Seastone end
  const JITTE = {
    seastone: {
      name: 'Seastone Thrust', m: 2.7, wu: .32, act: .14, rec: .42, stam: 30, stag: 90, knock: 200, cd: 8, far: 140, half: 20, tone: [180, 300],
      tick(p, mv, dt, W) {
        const M = JITTE.seastone; if (p.t < mv.wu + .04 || mv.loosed) return; mv.loosed = 1;
        const c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > M.far + r || abs(dy * c - dx * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.08); W.shake(6); }
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.1, .24, 4200); W.tone(700, .12, 'sawtooth', .08, -420); W.later(.05, () => { W.noise(.5, .24, 900); W.tone(130, .4, 'sine', .18, -60); }); });
        return { k: 'seastone', ...S, t: 0, dur: .62 };
      },
    },
    // Tidal Swing: one two-handed turn of the jitte, the sea following its end all the way round
    tidal: {
      name: 'Tidal Swing', m: 3.2, wu: .5, act: .36, rec: .46, stam: 40, stag: 130, knock: 280, cd: 12, rx: 128, ry: 92, turn: TAU * .95, tone: [90, 340],
      tick(p, mv, dt, W) {
        const M = JITTE.tidal; if (p.t < mv.wu) return;
        if (!mv.hit) mv.hit = new Set();
        const side = cos(p.face) < -.2 ? -1 : 1, gone = out(ramp(p.t - mv.wu, 0, M.act)) * M.turn; let n = 0;
        // each one inside the circle, once, when the swing comes round to them (the turn ends on the way she faces)
        for (const e of W.targets()) {
          if (mv.hit.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8; if (hypot(dx / (M.rx + r), dy / (M.ry + r)) > 1 || !W.clear(p.x, p.y, e.x, e.y)) continue;
          const from = ((side * (atan2(dy, dx) - p.face) + M.turn) % TAU + TAU) % TAU; if (from > gone && gone < M.turn * .99) continue;
          mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(dy, dx)); n++;
        }
        if (n) { W.freeze(.06); W.shake(8); }
      },
      see(W, q, S) {
        const M = JITTE.tidal;
        loud(W, S.near, () => { W.noise(M.act + .2, .3, 1300); W.tone(200, M.act, 'sawtooth', .09, 260); W.later(M.act, () => { W.noise(.7, .34, 700); W.tone(60, .7, 'sine', .22, -26); W.shake(10); }); });
        return { k: 'tidal', ...S, t: 0, dur: M.act + .5 };
      },
    },
  };
  CASTS.seastone = [[0, {}], [.8, JAB(-6, 0, -9, -4)], [1, JAB(-8, 0, -10, -5)], [1.3, JAB(17, 0, 8, 12)], [2.5, JAB(16, 0, 7, 10)], [3, {}]];
  CASTS.seastone.bare = true;   // the thrust is its own picture: no swing trail from the game over it
  const SEA = ENERGY.palette(['#0c3a52', '#14707e', '#22a8a4', '#6fe0cc', '#cffaf0', '#ffffff']);
  // a ring of water standing across the line of the thrust at (x, y), rx deep and ry tall
  function ring3(x, y, a, rx, ry, r, heat) { const c = cos(a), s = sin(a); for (let i = 0; i < 64; i++) { const t = i / 64 * TAU, u = cos(t) * rx, v = sin(t) * ry; blob(x + c * u - s * v, y + s * u + c * v, r, r, heat, .45); } }
  function seaThrust(g, e, cam, front) {
    const q = e.q, P = casting(q, 'seastone'), C = P ? club(q, CASTS.seastone) : null, [hx, hy] = C ? [C.hx, C.hy] : [q.x, q.y - HIP], a = e.a, c = cos(a), s = sin(a);
    const grow = out(ramp(e.t, 0, .08)), thin = 1 - ramp(e.t, .2, .46);
    const paintIt = () => {
      if (!field(cam, hx - 160, hy - 160, hx + 160, hy + 160, e.t)) return;
      if (thin > .1) for (let d = 0; d <= 96 * grow; d += 3) { const u = d / 96, r = thin * (u < .65 ? 3 + 9 * u / .65 : 12 * (max(0, 1 - u) / .35) ** .8); if (r > 2) blob(hx + c * (18 + d), hy + s * (18 + d), r, r, .6 + .45 * u, .4); }
      // the rings open one after another, each wider than the last, then run thin
      for (const [i, d, rx, ry, w, heat] of [[0, 52, 9, 24, 4.5, .95], [1, 74, 11, 36, 4, .75], [2, 96, 10, 46, 3.6, .58]]) { const t = e.t - .03 - i * .055; if (t <= 0) continue; const k = out(ramp(t, 0, .2)), gone = ramp(t, .2, .42); if (gone < 1) ring3(hx + c * (d + 10 * gone), hy + s * (d + 10 * gone), a, rx * (.5 + .5 * k), ry * (.3 + .7 * k + .15 * gone), w * (1 - .55 * gone), heat * (1 - .4 * gone)); }
      paint(g, SEA);
    };
    if (front) beyond(g, hx, hy, a, paintIt); else paintIt();
  }
  DRAW.seastonecharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, JITTE.seastone.wu); if (!casting(q, 'seastone') || u < .3) return;
      const C = club(q, CASTS.seastone), x = C.hx + cos(q.face) * 50, y = C.hy + sin(q.face) * 50;
      if (field(camOf(g), x - 40, y - 40, x + 40, y + 40, e.t)) { ring3(x, y, q.face, 7 * u, 18 * (1.3 - u), 3 * u, .85); paint(g, SEA); }
    },
  };
  DRAW.seastone = { ground(g, e) { seaThrust(g, e, camOf(g), false); }, over(g, e) { seaThrust(g, e, e.cam, true); } };

  CASTS.tidal = [[0, {}], [.6, JAB(-9, 185, -6, -5)], [1, JAB(-11, 196, -8, -7)], [1.35, JAB(0, -90, -2, 0)], [1.75, JAB(16, -4, 8, 11)], [2.5, JAB(14, 30, 6, 9)], [3, {}]];
  CASTS.tidal.bare = true;
  DRAW.tidalcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, JITTE.tidal.wu); if (!casting(q, 'tidal') || u < .25) return;
      const C = club(q, CASTS.tidal), x = C.hx + C.dx * 46, y = C.hy + C.dy * 46;
      if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 9 + 9 * u, 6 + 6 * u, .6 + .4 * u, 1.1); paint(g, SEA); }
    },
  };
  DRAW.tidal = {
    over(g, e) {
      const M = JITTE.tidal, q = e.q, side = cos(e.a) < -.2 ? -1 : 1, x = q.x, y = q.y - 4;
      const head = out(ramp(e.t, 0, M.act)), tail = out(ramp(e.t, M.act * .7, e.dur)), gone = ramp(e.t, M.act + .12, e.dur), grow = 1 + .14 * gone;
      if (head - tail < .02 || !field(e.cam, x - 200, y - 150, x + 200, y + 150, e.t)) return;
      const N = 100;
      for (let i = 0; i <= N; i++) {
        const u = i / N, at = tail + (head - tail) * u, a = e.a - side * M.turn * (1 - at), r = (2 + 20 * u ** 1.3) * (1 - .6 * gone), X = x + cos(a) * 104 * grow, Y = y + sin(a) * 60 * grow;
        blob(X, Y, max(3, r), max(2.5, r * .75), (.35 + .7 * u) * (1 - .35 * gone), .65);
        if (i % 9 === 4 && u > .25 && gone < .7) ENERGY.arc([[X, Y, 5 * u + 2], [X + cos(a) * 24 * u + side * sin(a) * -12, Y + sin(a) * 18 * u - 14 * u, 1.5]], .9);
      }
      paint(g, SEA);
    },
  };

  // ---------- Alvida's iron mace ----------
  // Iron Swing: one wide swing from over the back shoulder down across everything in front
  const MACE = {
    ironswing: {
      name: 'Iron Swing', m: 2.8, wu: .42, act: .18, rec: .5, stam: 32, stag: 120, knock: 250, cd: 8, radius: 108, from: -2.1, turn: 3.6, tone: [80, 260],
      tick(p, mv, dt, W) {
        const M = MACE.ironswing; if (p.t < mv.wu) return;
        if (!mv.hit) mv.hit = new Set();
        const side = cos(p.face) < -.2 ? -1 : 1, gone = out(ramp(p.t - mv.wu, 0, M.act)) * M.turn; let n = 0;
        // each one in front, once, as the head of the mace comes past them
        for (const e of W.targets()) {
          if (mv.hit.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8; if (hypot(dx, dy) > M.radius + r || !W.clear(p.x, p.y, e.x, e.y)) continue;
          let at = side * (atan2(dy, dx) - p.face); at = atan2(sin(at), cos(at)) - M.from; if (at < -.25 || at > M.turn + .25 || (at > gone && gone < M.turn * .99)) continue;
          mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(dy, dx)); n++;
        }
        if (n) { W.freeze(.1); W.shake(10); }
      },
      see(W, q, S) {
        const M = MACE.ironswing;
        loud(W, S.near, () => { W.noise(M.act + .12, .28, 1600); W.tone(160, M.act, 'sawtooth', .1, 220); W.later(M.act * .6, () => { W.noise(.3, .3, 800); W.tone(58, .45, 'square', .16, -22); }); });
        return { k: 'ironswing', ...S, t: 0, dur: M.act + .34 };
      },
    },
    // Iron Twister: she spins with the mace held out and a pink twister climbs round her, striking twice
    twister: {
      name: 'Iron Twister', m: 1.9, wu: .46, act: .6, rec: .42, stam: 46, stag: 80, knock: 40, cd: 13, rx: 138, ry: 96, at: [.1, .42], tone: [70, 300],
      tick(p, mv, dt, W) {
        const M = MACE.twister; if (p.t < mv.wu) return;
        if (mv.n === undefined) mv.n = 0;
        while (mv.n < 2 && p.t >= mv.wu + M.at[mv.n]) {
          const last = mv.n++ === 1; let n = 0;
          for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8; if (hypot(dx / (M.rx + r), dy / (M.ry + r)) > 1 || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill', stag: last ? 130 : mv.stag, knock: last ? 300 : mv.knock }, atan2(dy, dx)); n++; }
          if (n) { W.freeze(last ? .1 : .04); W.shake(last ? 11 : 5); }
        }
      },
      see(W, q, S) {
        const M = MACE.twister;
        loud(W, S.near, () => { W.noise(M.act + .3, .3, 1100); for (let i = 0; i < 4; i++) W.later(i * .15, () => W.tone(120 + i * 60, .16, 'sawtooth', .1, 120)); W.later(M.at[1], () => { W.noise(.4, .34, 700); W.tone(55, .6, 'square', .18, -22); }); });
        return { k: 'twister', ...S, t: 0, dur: M.act + .36 };
      },
    },
  };
  CASTS.ironswing = [[0, {}], [.6, JAB(-6, -150, -4, -5)], [1, JAB(-8, -165, -6, -8)], [1.45, JAB(8, -60, 2, 2)], [1.9, JAB(15, 45, 8, 12)], [2.5, JAB(14, 55, 7, 10)], [3, {}]];
  CASTS.ironswing.bare = true;
  const ROSE = ENERGY.palette(['#5a1434', '#b0306a', '#f06aa0', '#ffb0d0', '#ffe4f0', '#ffffff']);
  DRAW.ironswing = {
    over(g, e) {
      const M = MACE.ironswing, q = e.q, side = cos(e.a) < -.2 ? -1 : 1, x = q.x + side * 6, y = q.y - 10;
      const head = out(ramp(e.t, 0, M.act)), tail = out(ramp(e.t, M.act * .65, e.dur)), gone = ramp(e.t, M.act + .1, e.dur);
      if (head - tail < .02 || !field(e.cam, x - 150, y - 130, x + 150, y + 130, e.t)) return;
      for (let i = 0; i <= 80; i++) {
        const u = i / 80, a = e.a + side * (M.from + M.turn * (tail + (head - tail) * u)), r = (2 + 22 * u ** 1.2) * (1 - .55 * gone), rx = 82 + 8 * gone, ry = 66 + 8 * gone;
        blob(x + cos(a) * rx, y + sin(a) * ry, max(3, r), max(2.5, r * .8), (.35 + .75 * u) * (1 - .3 * gone), .5);
        blob(x + cos(a) * (rx - r * .7), y + sin(a) * (ry - r * .6), max(2.5, r * .45), max(2.5, r * .4), .3 + .4 * u, .3);
      }
      paint(g, ROSE);
    },
  };

  CASTS.twister = [[0, {}], [.7, JAB(-9, 180, -7, -5)], [1, JAB(-9, 180, -7, -6)], [1.25, JAB(14, 360, -4, 6)], [1.5, JAB(-9, 540, 8, -4)], [1.75, JAB(14, 720, -4, 6)], [2, JAB(-9, 900, 8, -4)], [2.4, JAB(13, 1080, 6, 8)], [3, {}]];
  CASTS.twister.bare = true;
  // one unbroken spiral, turning, from her feet to above her head
  function twist(g, e, cam) {
    const M = MACE.twister, q = e.q, x = q.x, y = q.y, up = out(ramp(e.t, 0, M.act * .6)), gone = ramp(e.t, M.act, e.dur);
    if (gone >= 1 || !field(cam, x - 190, y - 170, x + 190, y + 80, e.t)) return;
    for (let i = 0; i <= 420; i++) {
      const u = i / 420; if (u > up) break;
      const a = u * TAU * 3 - e.t * 17, rx = (52 + 82 * u) * (1 + .16 * gone), r = (3 + 11 * sin(PI * min(1, u * .9 + .06))) * (1 - .75 * gone);
      blob(x + cos(a) * rx, y - 4 - 84 * u - 18 * gone + sin(a) * rx * .3, max(3, r), max(2.5, r * .75), (.55 + .5 * (sin(a) * .5 + .5)) * (1 - .35 * gone), .45);
    }
    paint(g, ROSE);
  }
  // painted whole under everyone, and again over everything but her own shape, so it passes behind her without breaking
  DRAW.twister = {
    ground(g, e) { twist(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q; g.save(); g.beginPath(); g.rect(e.cam[0] - 40, e.cam[1] - 40, 720, 440); g.ellipse(q.x, q.y - 17, 15, 24, 0, 0, TAU); g.clip('evenodd'); twist(g, e, e.cam); g.restore();
    },
  };

  // ---------- Enel's golden staff ----------
  // Golden Bolt: one bolt out of the staff's end, forking as it goes
  const NONO = {
    goldbolt: {
      name: 'Golden Bolt', m: 3.0, wu: .42, act: .12, rec: .45, stam: 34, stag: 100, knock: 160, cd: 9, far: 280, half: 22, tone: [160, 700],
      tick(p, mv, dt, W) {
        const M = NONO.goldbolt; if (p.t < mv.wu + .05 || mv.loosed) return; mv.loosed = 1;
        const c = cos(p.face), s = sin(p.face); let n = 0;
        // the bolt and its forks: a road that widens as it goes
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > M.far + r || abs(dy * c - dx * s) > M.half + along * .12 + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.09); W.shake(8); }
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.06, .2, 5600); W.later(.05, () => { W.noise(.35, .4, 5200); W.noise(.7, .26, 600); W.tone(2400, .25, 'square', .09, -1900); W.tone(60, .6, 'sawtooth', .2, -24); }); });
        return { k: 'goldbolt', ...S, t: 0, dur: .7 };
      },
    },
    // Sky Judgment: the staff goes up, and a pillar of lightning comes down ahead
    goldsky: {
      name: 'Sky Judgment', m: 4.6, wu: .7, act: .2, rec: .55, stam: 46, stag: 140, knock: 220, cd: 16, far: 160, radius: 92, half: 34, tone: [120, 500],
      tick(p, mv, dt, W) {
        const M = NONO.goldsky; if (p.t < mv.wu + .06 || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * M.far, y = p.y + sin(p.face) * M.far; let n = 0;
        // the pillar and the splash of it on the ground
        for (const e of W.targets()) if (close(e, x, y, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; }
        W.freeze(n ? .12 : .05); W.shake(12);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.08, .3, 5600); W.later(.05, () => { W.noise(.6, .5, 3800); W.noise(1.1, .34, 420); W.tone(1800, .3, 'square', .1, -1500); W.tone(52, 1.0, 'sawtooth', .26, -20); }); });
        const M = NONO.goldsky; return { k: 'goldsky', ...S, x: q.x + cos(S.a) * M.far, y: q.y + sin(S.a) * M.far, t: 0, dur: 1.05 };
      },
    },
  };
  CASTS.goldbolt = [[0, {}], [.75, JAB(-5, -18, -8, -4)], [1, JAB(-7, -22, -9, -5)], [1.3, JAB(16, 0, 8, 11)], [2.5, JAB(15, 0, 7, 10)], [3, {}]];
  CASTS.goldbolt.bare = true;
  // up over his head, held there while the sky gathers, then brought down on the word
  CASTS.goldsky = [[0, {}], [.3, JAB(2, -80, 4, -2)], [1, JAB(1, -90, 7, -5)], [1.25, JAB(10, 18, 8, 10)], [2.5, JAB(9, 16, 7, 9)], [3, {}]];
  CASTS.goldsky.bare = true;
  // the end of the staff in the hand
  const goldTip = (q, a, id = 'goldbolt') => { if (!casting(q, id)) return [q.x + cos(a) * 40, q.y - HIP + sin(a) * 40]; const C = club(q, CASTS[id]); return [C.hx + C.dx * 25, C.hy + C.dy * 25]; };
  const goldSpark = (g, cam, x, y, r, t) => { if (r > 1.5 && field(cam, x - r * 3, y - r * 3, x + r * 3, y + r * 3, t)) { blob(x, y, r, r, 1.2, .7); paint(g, GOLD); } };
  DRAW.goldboltcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, NONO.goldbolt.wu); if (!casting(q, 'goldbolt') || u < .25) return;
      const [x, y] = goldTip(q, q.face), L = [], f = floor(e.t * 12);
      for (let i = 0; i < 2; i++) { const a = rnd(f * 7 + i) * TAU; tree(L, x, y, x + cos(a) * (8 + 16 * u), y + sin(a) * (8 + 16 * u), f * 31 + i, 1.6, 1); }
      around(g, q, e.cam, () => { gold(g, L); goldSpark(g, e.cam, x, y, 3 + 5 * u, e.t); });
    },
  };
  DRAW.goldbolt = {
    over(g, e) {
      const M = NONO.goldbolt, q = e.q, [x, y] = goldTip(q, e.a), k = out(ramp(e.t, 0, .07)), f = floor(e.t * 14);
      // it strikes, goes almost dark, strikes again, then breaks up
      const again = e.t > .22, life = e.t < .17 ? 1 : e.t < .22 ? .35 : e.t < .42 ? .9 : 1 - ramp(e.t, .42, .68); if (life <= 0) return;
      const seed = (again ? 911 : 5) + (e.t > .42 ? f * 19 : 0), L = [];
      tree(L, x, y, x + cos(e.a) * M.far * k, y + sin(e.a) * M.far * k, seed, 7 * (.35 + .65 * life), 4);
      around(g, q, e.cam, () => { gold(g, L); goldSpark(g, e.cam, x, y, 10 * life, e.t); });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(255,236,150,${.14 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  DRAW.goldskycharge = {
    over(g, e) {
      const q = e.q, wu = NONO.goldsky.wu, u = ramp(e.t, 0, wu); if (!casting(q, 'goldsky') || u < .25) return;
      const [x, y] = goldTip(q, q.face, 'goldsky'), L = [], f = floor(e.t * 12);
      for (let i = 0; i < 3; i++) { const a = rnd(f * 7 + i) * TAU; tree(L, x, y, x + cos(a) * (8 + 18 * u), y + sin(a) * (8 + 18 * u), f * 31 + i, 1.6, 1); }
      // just before the blow one thread leaps from the staff into the sky to call it down
      if (u > .72) tree(L, x, y, x + cos(q.face) * 46, y - 230 * out(ramp(u, .72, .92)), f * 53, 3, 2);
      around(g, q, e.cam, () => { gold(g, L); goldSpark(g, e.cam, x, y, 4 + 7 * u, e.t); });
    },
  };
  // one pillar: thick heat from above the screen into a pool, and its own lightning torn out of it
  DRAW.goldsky = {
    dim: (e) => .3 * (1 - ramp(e.t, .45, .9)),
    over(g, e) {
      const { x, y } = e, f = floor(e.t * 14), fall = ramp(e.t, 0, .06), grow = out(ramp(e.t, .04, .12)), die = ramp(e.t, .34, .8), life = 1 - ramp(e.t, .6, 1.0); if (life <= 0) return;
      const top = y - 240, low = top + (y - top) * fall, W = 24 * grow * (1 - die), L = [];
      around(g, e.q, e.cam, () => {
        if (W > 2 && field(e.cam, x - 110, top - 10, x + 110, y + 50, e.t)) {
          for (let h = top; h <= low; h += 4) blob(x + 5 * sin(h * .05 - e.t * 30), h, W * (.85 + .3 * rnd(floor(h / 14) + f * 9)), 9, .95, .9);
          if (fall >= 1) blob(x, y, 66 * grow * (1 - die * .6), 28 * grow * (1 - die * .6), 1.15 * (1 - die * .5), 1);
          paint(g, GOLD);
        }
        const seed = e.t < .34 ? 41 : 41 + f * 19, w = 7 * life;
        tree(L, x, top, x, low, seed, w, 4); if (die < .7) { tree(L, x - 16 * grow, top, x - 8, low, seed + 41, w * .6, 3); tree(L, x + 16 * grow, top, x + 8, low, seed + 82, w * .6, 3); }
        if (fall >= 1) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, r = (50 + 54 * out(ramp(e.t, .06, .3))); tree(L, x, y, x + cos(a) * r, y + sin(a) * r * .45, seed + i * 23, 4 * life, 2); }
        gold(g, L);
      });
      if (!e.calm && e.t < .1) { g.fillStyle = `rgba(255,236,150,${.26 * (1 - e.t / .1)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  // ---------- Sabo's pipe ----------
  // Pipe Storm: thrusts too fast to count, fanned out in front of him
  const PIPE = {
    pipestorm: {
      name: 'Pipe Storm', m: .5, wu: .28, act: .62, rec: .32, stam: 28, stag: 22, knock: 25, cd: 8, far: 140, hits: 7, gap: .085, tone: [420, 800],
      tick(p, mv, dt, W) {
        const M = PIPE.pipestorm; if (p.t < mv.wu) return;
        if (mv.n === undefined) mv.n = 0;
        while (mv.n < M.hits && p.t >= mv.wu + .03 + mv.n * M.gap) {
          const k = mv.n++, last = k === M.hits - 1, c = cos(p.face), s = sin(p.face); let hit = 0;
          for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > M.far + r || abs(dy * c - dx * s) > 14 + along * .36 + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill', m: last ? mv.m * 2 : mv.m, stag: last ? 80 : mv.stag, knock: last ? 210 : mv.knock }, p.face); hit++; }
          if (hit) { W.freeze(last ? .09 : .02); W.shake(last ? 7 : 2); }
        }
      },
      see(W, q, S) {
        const M = PIPE.pipestorm;
        loud(W, S.near, () => { for (let k = 0; k < M.hits; k++) W.later(.03 + k * M.gap, () => { W.noise(.07, .18 + k * .02, 5200 - k * 300); W.tone(1100 - k * 60, .06, 'sawtooth', .06, -600); }); W.later(.03 + (M.hits - 1) * M.gap, () => W.tone(80, .3, 'sawtooth', .16, -30)); });
        return { k: 'pipestorm', ...S, t: 0, dur: .98 };
      },
    },
    // Gale Crescent: one full swing, and the wind of it flies on ahead
    pipegale: {
      name: 'Gale Crescent', m: 3.2, wu: .42, act: .34, rec: .4, stam: 36, stag: 110, knock: 240, cd: 11, far: 270, half: 90, tone: [260, 900],
      tick(p, mv, dt, W) {
        const M = PIPE.pipegale; if (p.t < mv.wu) return;
        if (!mv.hit) { mv.hit = new Set(); mv.d = reach(W, p.x, p.y, p.face, M.far); }
        if (mv.done) return;
        const u = ramp(p.t, mv.wu, mv.wu + M.act), front = galeFront(mv.d, u), c = cos(p.face), s = sin(p.face); let n = 0; if (u >= 1) mv.done = 1;
        for (const e of W.targets()) { if (mv.hit.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > front + r || abs(dy * c - dx * s) > 24 + M.half * min(1, along / 190) + r || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.07); W.shake(8); }
      },
      see(W, q, S) {
        const M = PIPE.pipegale;
        loud(W, S.near, () => { W.noise(.5, .42, 2400); W.noise(.3, .2, 5200); W.tone(520, .4, 'sawtooth', .09, -380); W.tone(70, .5, 'sawtooth', .16, -26); });
        return { k: 'pipegale', ...S, d: reach(W, q.x, q.y, S.a, M.far), t: 0, dur: M.act + .42 };
      },
    },
  };
  // ---------- Kumadori's ringed staff ----------
  // Spiral Thrust: one long piercing thrust with two coils twisting round it
  const KUMA = {
    kspiral: {
      name: 'Spiral Thrust', m: 3.1, wu: .4, act: .2, rec: .42, stam: 32, stag: 110, knock: 220, cd: 9, far: 220, half: 22, tone: [500, 1200],
      tick(p, mv, dt, W) {
        const M = KUMA.kspiral; if (p.t < mv.wu + .04 || mv.loosed) return; mv.loosed = 1;
        const c = cos(p.face), s = sin(p.face), d = reach(W, p.x, p.y, p.face, M.far); let n = 0;
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > d + r || abs(dy * c - dx * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.1); W.shake(8); }
      },
      see(W, q, S) {
        // the rings chime as it goes
        loud(W, S.near, () => { W.noise(.2, .34, 3600); W.tone(1760, .5, 'triangle', .1, -60); W.later(.07, () => W.tone(2350, .45, 'triangle', .07, -80)); W.tone(80, .4, 'sawtooth', .16, -34); });
        const M = KUMA.kspiral; return { k: 'kspiral', ...S, d: reach(W, q.x, q.y, S.a, M.far), t: 0, dur: M.act + .42 };
      },
    },
    // Chime Waves: the rings are shaken once and the sound rolls out in golden waves, one after another
    kchime: {
      name: 'Chime Waves', m: 2.8, wu: .46, act: .5, rec: .34, stam: 36, stag: 150, knock: 230, cd: 13, far: 210, arc: 1.15, tone: [700, 1500],
      tick(p, mv, dt, W) {
        const M = KUMA.kchime; if (p.t < mv.wu) return;
        if (!mv.hit) mv.hit = new Set();
        if (mv.done) return;
        const u = ramp(p.t, mv.wu, mv.wu + M.act), front = chimeFront(u), c = cos(p.face), s = sin(p.face); let n = 0; if (u >= 1) mv.done = 1;
        // the leading wave is a half ring, flattened as the ground is
        for (const e of W.targets()) { if (mv.hit.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, side = (dy * c - dx * s) / .62, r = e.r || 8; if (along < -6 || hypot(along, side) > front + r || abs(atan2(side, max(0, along))) > M.arc || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(dy, dx)); n++; }
        if (n) { W.freeze(.06); W.shake(7); }
      },
      see(W, q, S) {
        const M = KUMA.kchime;
        loud(W, S.near, () => { for (let k = 0; k < 4; k++) W.later(k * .09, () => { W.tone(1560 + k * 220, .55, 'triangle', .1 - k * .012, -70); W.noise(.16, .2, 3000 - k * 300); }); W.tone(90, .5, 'sawtooth', .14, -36); });
        return { k: 'kchime', ...S, t: 0, dur: M.act + .42 };
      },
    },
  };
  // ---------- Vergo's bamboo, black with Haki ----------
  // Demon Sweep: the whole pole swung round him, from behind one shoulder to the far side
  const ONI = {
    onisweep: {
      name: 'Demon Sweep', m: 3.3, wu: .44, act: .22, rec: .46, stam: 36, stag: 140, knock: 260, cd: 10, wide: 134, from: -2.5, to: 1.4, tone: [120, 500],
      tick(p, mv, dt, W) {
        const M = ONI.onisweep; if (p.t < mv.wu) return;
        if (!mv.hit) mv.hit = new Set();
        if (mv.done) return;
        const u = ramp(p.t, mv.wu, mv.wu + M.act), front = M.from + (M.to - M.from) * out(u); let n = 0; if (u >= 1) mv.done = 1;
        // the sweep takes each one as it passes them
        for (const e of W.targets()) { if (mv.hit.has(e)) continue; const dx = e.x - p.x, dy = (e.y - p.y) / .7, d = hypot(dx, dy), r = e.r || 8, rel = atan2(sin(atan2(dy, dx) - p.face), cos(atan2(dy, dx) - p.face)); if (d > M.wide + r || (d > r + 12 && (rel < M.from || rel > front)) || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) { W.freeze(.08); W.shake(9); }
      },
      see(W, q, S) {
        const M = ONI.onisweep;
        loud(W, S.near, () => { W.noise(.35, .5, 1500); W.noise(.12, .3, 4200); W.tone(140, .45, 'sawtooth', .2, -80); W.tone(55, .6, 'square', .12, -18); });
        return { k: 'onisweep', ...S, t: 0, dur: M.act + .42 };
      },
    },
    // Crushing Blow: the pole comes down from overhead with everything behind it
    onicrush: {
      name: 'Crushing Blow', m: 4.6, wu: .62, act: .14, rec: .58, stam: 46, stag: 220, knock: 270, cd: 15, far: 96, radius: 104, tone: [90, 400],
      tick(p, mv, dt, W) {
        const M = ONI.onicrush; if (p.t < mv.wu + .08 || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * M.far, y = p.y + sin(p.face) * M.far; let n = 0;
        for (const e of W.targets()) if (close(e, x, y, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; }
        W.freeze(n ? .14 : .06); W.shake(14);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.16, .3, 1800); W.later(.08, () => { W.noise(.5, .55, 900); W.noise(.9, .34, 320); W.tone(120, .5, 'square', .16, -70); W.tone(46, 1.0, 'sawtooth', .28, -16); }); });
        const M = ONI.onicrush; return { k: 'onicrush', ...S, x: q.x + cos(S.a) * M.far, y: q.y + sin(S.a) * M.far, t: 0, dur: 1.0 };
      },
    },
  };
  // ---------- Don Krieg's Great War Spear ----------
  // Blast Wheel: the spear swung right round him, leaving a ring of fire that goes off as it closes
  const KRIEG = {
    blastwheel: {
      name: 'Blast Wheel', m: 3.1, wu: .42, act: .34, rec: .42, stam: 38, stag: 130, knock: 240, cd: 11, wide: 118, tone: [110, 420],
      tick(p, mv, dt, W) {
        const M = KRIEG.blastwheel; if (p.t < mv.wu) return;
        if (!mv.hit) mv.hit = new Set();
        if (mv.done) return;
        const u = ramp(p.t, mv.wu, mv.wu + M.act), from = p.face + PI; let n = 0; if (u >= 1) mv.done = 1;
        // each one goes up as the head of the fire reaches them
        for (const e of W.targets()) { if (mv.hit.has(e)) continue; const dx = e.x - p.x, dy = (e.y - p.y) / .6, d = hypot(dx, dy), r = e.r || 8, turn = ((atan2(dy, dx) - from) % TAU + TAU) % TAU; if (d > M.wide + r || (d > r + 14 && u < 1 && turn > TAU * u) || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) { W.freeze(.07); W.shake(9); }
      },
      see(W, q, S) {
        const M = KRIEG.blastwheel;
        loud(W, S.near, () => { W.noise(.4, .34, 1600); for (let k = 0; k < 6; k++) W.later(.05 + k * M.act / 6, () => { W.noise(.28, .32, 700 - k * 40); W.tone(130 - k * 8, .25, 'sawtooth', .13, -70); }); });
        return { k: 'blastwheel', ...S, t: 0, dur: M.act + .62 };
      },
    },
    // Point-Blank: one thrust, and the charge in the head goes off in the first thing it meets
    pointblank: {
      name: 'Point-Blank Blast', m: 4.7, wu: .6, act: .14, rec: .6, stam: 46, stag: 210, knock: 320, cd: 15, far: 140, half: 20, radius: 74, tone: [70, 420],
      tick(p, mv, dt, W) {
        const M = KRIEG.pointblank; if (p.t < mv.wu + .08 || mv.loosed) return; mv.loosed = 1;
        const d = strikes(W, p.x, p.y, p.face, M), x = p.x + cos(p.face) * d, y = p.y + sin(p.face) * d; let n = 0;
        for (const e of W.targets()) if (close(e, x, y, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, e.x === x && e.y === y ? p.face : atan2(e.y - y, e.x - x)); n++; }
        W.freeze(n ? .15 : .06); W.shake(15);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.1, .24, 3200); W.later(.08, () => { W.noise(.7, .6, 620); W.noise(.3, .4, 3800); W.noise(1.2, .26, 260); W.tone(110, .6, 'square', .18, -70); W.tone(40, 1.1, 'sawtooth', .28, -14); }); });
        return { k: 'pointblank', ...S, x: q.x, y: q.y, d: strikes(W, q.x, q.y, S.a, KRIEG.pointblank), t: 0, dur: 1.1 };
      },
    },
  };
  // where the point of the spear goes off: in the first one in its way, or at the end of the thrust
  const strikes = (W, x, y, a, M) => { const F = first(W, x, y, a, M.far, M.half); return F.foe ? min(M.far, max(40, F.d + 24)) : F.d; };
  // ---------- Fukaboshi's golden trident ----------
  // Maelstrom: the trident spun overhead drags a whirlpool up all round him
  const FUKA = {
    maelstrom: {
      name: 'Maelstrom', m: 3.0, wu: .44, act: .4, rec: .42, stam: 38, stag: 120, knock: 90, cd: 11, wide: 130, tone: [200, 700],
      tick(p, mv, dt, W) {
        const M = FUKA.maelstrom; if (p.t < mv.wu) return;
        if (!mv.hit) mv.hit = new Set();
        if (mv.done) return;
        const u = ramp(p.t, mv.wu, mv.wu + M.act), R = whirlReach(u); let n = 0; if (u >= 1) mv.done = 1;
        // the water takes each one as it opens out to them
        for (const e of W.targets()) { if (mv.hit.has(e) || hypot(e.x - p.x, (e.y - p.y) / .6) > R + (e.r || 8) || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) { W.freeze(.06); W.shake(7); }
      },
      see(W, q, S) {
        const M = FUKA.maelstrom;
        loud(W, S.near, () => { W.noise(.8, .46, 900); W.noise(.4, .2, 2600); W.later(.12, () => W.noise(.6, .3, 600)); W.tone(75, .7, 'sawtooth', .14, -28); W.tone(420, .5, 'sine', .1, -250); });
        return { k: 'maelstrom', ...S, t: 0, dur: M.act + .55 };
      },
    },
    // Sea Fall: the trident points, and the sea comes down on the spot
    seafall: {
      name: 'Sea Fall', m: 4.5, wu: .66, act: .2, rec: .52, stam: 46, stag: 180, knock: 260, cd: 15, far: 130, radius: 104, tone: [90, 500],
      tick(p, mv, dt, W) {
        const M = FUKA.seafall; if (p.t < mv.wu + .1 || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * M.far, y = p.y + sin(p.face) * M.far; let n = 0;
        for (const e of W.targets()) if (close(e, x, y, M.radius)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; }
        W.freeze(n ? .12 : .05); W.shake(13);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.2, .2, 3000); W.later(.1, () => { W.noise(1.0, .56, 1100); W.noise(.5, .3, 3200); W.noise(1.3, .3, 320); W.tone(70, .9, 'sawtooth', .22, -26); }); });
        const M = FUKA.seafall; return { k: 'seafall', ...S, x: q.x + cos(S.a) * M.far, y: q.y + sin(S.a) * M.far, t: 0, dur: 1.1 };
      },
    },
  };
  // how far out the whirlpool has opened, u of the way through
  const whirlReach = (u) => 34 + 96 * (1 - (1 - u) * (1 - u));
  // ---------- Benn Beckman's rifle ----------
  // Piercing Shot: one aimed ball that goes through everything in its line
  const BECK = {
    longshot: {
      name: 'Piercing Shot', m: 3.2, wu: .5, act: .1, rec: .5, stam: 32, stag: 110, knock: 200, cd: 9, far: 320, half: 18, tone: [900, 2400],
      tick(p, mv, dt, W) {
        const M = BECK.longshot; if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
        const c = cos(p.face), s = sin(p.face), d = reach(W, p.x, p.y, p.face, M.far); let n = 0;
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > d + r || abs(dy * c - dx * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        W.freeze(n ? .1 : .03); W.shake(9);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.09, .55, 5200); W.noise(.45, .34, 900); W.tone(200, .18, 'square', .2, -150); W.tone(60, .5, 'sawtooth', .2, -24); });
        return { k: 'longshot', ...S, d: reach(W, q.x, q.y, S.a, BECK.longshot.far), t: 0, dur: .48 };
      },
    },
    // Scatter Volley: five shots from one pull of the trigger, fanned across the front
    volley: {
      name: 'Scatter Volley', m: 2.8, wu: .4, act: .1, rec: .48, stam: 36, stag: 130, knock: 240, cd: 11, far: 230, half: 15, fan: [-.4, -.2, 0, .2, .4], tone: [700, 2000],
      tick(p, mv, dt, W) {
        const M = BECK.volley; if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1; let n = 0;
        const lines = M.fan.map((turn) => { const a = p.face + turn; return [cos(a), sin(a), reach(W, p.x, p.y, a, M.far - abs(turn) * 90)]; });
        // one blow each, however many of the balls find them
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8; if (!lines.some(([c, s, d]) => { const along = dx * c + dy * s; return along > -6 && along < d + r && abs(dy * c - dx * s) < M.half + r; }) || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(dy, dx)); n++; }
        W.freeze(n ? .09 : .03); W.shake(10);
      },
      see(W, q, S) {
        const M = BECK.volley;
        loud(W, S.near, () => { W.noise(.12, .55, 4200); W.noise(.55, .42, 700); W.tone(180, .22, 'square', .22, -140); W.tone(52, .6, 'sawtooth', .22, -20); });
        return { k: 'volley', ...S, d: M.fan.map((turn) => reach(W, q.x, q.y, S.a + turn, M.far - abs(turn) * 90)), t: 0, dur: .5 };
      },
    },
  };
  // ---------- Izo's pistols ----------
  // Ricochet: one ball that leaps from each enemy to the next
  const IZO = {
    ricochet: {
      name: 'Ricochet', m: 1.7, wu: .34, act: .2, rec: .36, stam: 28, stag: 70, knock: 120, cd: 8, far: 260, half: 24, leap: 170, most: 4, tone: [800, 2200],
      tick(p, mv, dt, W) {
        // a hair after the wind-up, so the picture of it has found the same road first
        const M = IZO.ricochet; if (p.t < mv.wu + .05 || mv.loosed) return; mv.loosed = 1;
        const road = bounce(W, p.x, p.y, p.face); let n = 0;
        for (let i = 1; i < road.pts.length; i++) { const e = road.hit[i - 1]; if (!e) continue; const [ax, ay] = road.pts[i - 1]; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - ay, e.x - ax)); n++; }
        if (n) { W.freeze(.08); W.shake(6); }
      },
      see(W, q, S) {
        const pts = bounce(W, q.x, q.y, S.a).pts;
        loud(W, S.near, () => { for (let k = 0; k < pts.length - 1; k++) W.later(k * .06, () => { W.noise(.08, .34 - k * .05, 5200); W.tone(1400 + k * 320, .14, 'square', .08, -600); }); W.tone(80, .25, 'sawtooth', .14, -40); });
        return { k: 'ricochet', ...S, pts, t: 0, dur: .7 };
      },
    },
  };
  // Weaving Shots: both pistols at once, two streams twisting round each other into the first one in the line
  IZO.weave = {
    name: 'Weaving Shots', m: 3.2, wu: .42, act: .24, rec: .44, stam: 34, stag: 120, knock: 260, cd: 12, far: 240, half: 16, tone: [650, 2000],
    tick(p, mv, dt, W) {
      const M = IZO.weave; if (p.t < mv.wu + .12 || mv.loosed) return; mv.loosed = 1;
      const { foe } = first(W, p.x, p.y, p.face, M.far, M.half);
      if (foe) { W.damage(foe, { ...mv, type: 'skill' }, p.face); W.freeze(.1); W.shake(8); }
    },
    see(W, q, S) {
      const M = IZO.weave, { foe, d } = first(W, q.x, q.y, S.a, M.far, M.half);
      const end = foe ? [foe.x, foe.y] : [q.x + cos(S.a) * d, q.y + sin(S.a) * d];
      loud(W, S.near, () => { for (let k = 0; k < 4; k++) W.later(k * .03, () => W.noise(.07, .3, k & 1 ? 4200 : 5600)); W.tone(900, .22, 'square', .09, 500); W.later(.12, () => { W.noise(.2, .4, 1800); W.tone(90, .3, 'sawtooth', .16, -50); }); });
      return { k: 'weave', ...S, end, t: 0, dur: .72 };
    },
  };
  // the road of the ball: the first one in its line, then from each to the nearest not yet struck
  function bounce(W, x, y, a) {
    const M = IZO.ricochet, c = cos(a), s = sin(a), pts = [[x, y]], hit = [], d = reach(W, x, y, a, M.far);
    let next = null, at = d;
    for (const e of W.targets()) { const along = (e.x - x) * c + (e.y - y) * s; if (along < -6 || along > at + (e.r || 8) || abs((e.y - y) * c - (e.x - x) * s) > M.half + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; next = e; at = along; }
    if (!next) return { pts: [[x, y], [x + c * d, y + s * d]], hit: [] };
    while (next && hit.length < M.most) {
      pts.push([next.x, next.y]); hit.push(next); const from = next; next = null; let best = M.leap;
      for (const e of W.targets()) { const far = hypot(e.x - from.x, e.y - from.y); if (!hit.includes(e) && far < best && W.clear(from.x, from.y, e.x, e.y)) { best = far; next = e; } }
    }
    return { pts, hit };
  }
  // ---------- Mr. 4's bat ----------
  // Punk Knock: a whole flight of bombs batted at once, fanned out, all going off together
  const BAT = {
    punkknock: {
      name: 'Punk Knock', m: 2.7, wu: .46, act: .24, rec: .46, stam: 34, stag: 130, knock: 280, cd: 11, radius: 36, tone: [70, 240],
      // where each bomb is sent: forward and to the side
      spread: [[166, -52], [191, -6], [171, 44], [130, -18], [136, 27]],
      tick(p, mv, dt, W) {
        const M = BAT.punkknock; if (p.t < mv.wu + .17 || mv.loosed) return; mv.loosed = 1;
        const ends = bombs(W, p.x, p.y, p.face); let n = 0;
        for (const e of W.targets()) { const b = ends.find(([x, y]) => close(e, x, y, M.radius)); if (!b) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - b[1], e.x - b[0]) || p.face); n++; }
        if (n) W.freeze(.1); W.shake(n ? 10 : 6);
      },
      see(W, q, S) {
        const ends = bombs(W, q.x, q.y, S.a);
        loud(W, S.near, () => { W.tone(180, .16, 'square', .2, -90); W.noise(.08, .45, 2600); ends.forEach((v, k) => W.later(.17 + k * .025, () => { W.noise(.28, .34, 900 + k * 120); W.tone(80 + k * 9, .3, 'sawtooth', .12, -45); })); });
        return { k: 'punkknock', ...S, ends, t: 0, dur: .8 };
      },
    },
  };
  // Cleanup Charge: a rush behind the bat, and a swing with all four tons at the end of it
  BAT.cleanup = {
    name: 'Cleanup Charge', m: 3.3, wu: .42, act: .36, rec: .46, stam: 40, stag: 160, knock: 320, cd: 12, far: 140, half: 22, dash: .2, ahead: 30, radius: 54, tone: [60, 300],
    tick(p, mv, dt, W) {
      const M = BAT.cleanup; if (p.t < mv.wu) return;
      if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: first(W, p.x, p.y, p.face, M.far, M.half).d, t: 0 };
      const G = mv.go; if (G.done) return;
      G.t += dt; const u = min(1, G.t / M.dash); p.x = G.x + cos(G.a) * G.d * u; p.y = G.y + sin(G.a) * G.d * u; p.invuln = max(p.invuln, .12);
      if (u < 1) return; G.done = 1;
      // everyone the swing reaches in front of where it stops, and whoever was brushed on the way
      const c = cos(G.a), s = sin(G.a), cx = p.x + c * M.ahead, cy = p.y + s * M.ahead; let n = 0;
      for (const e of W.targets()) {
        const along = (e.x - G.x) * c + (e.y - G.y) * s, side = (e.y - G.y) * c - (e.x - G.x) * s, lane = along > 0 && along < G.d && abs(side) < M.half + (e.r || 8);
        if ((!close(e, cx, cy, M.radius) && !lane) || !W.clear(p.x, p.y, e.x, e.y)) continue;
        W.damage(e, { ...mv, type: 'skill' }, lane ? G.a + (side < 0 ? -1.3 : 1.3) : G.a); n++;
      }
      if (n) W.freeze(.14); W.shake(n ? 13 : 7);
    },
    see(W, q, S) {
      const M = BAT.cleanup, d = first(W, q.x, q.y, S.a, M.far, M.half).d;
      loud(W, S.near, () => { W.noise(M.dash, .3, 2400); W.tone(220, .2, 'sawtooth', .12, 260); W.later(M.dash, () => { W.noise(.45, .5, 700); W.tone(58, .6, 'sawtooth', .24, -28); }); });
      return { k: 'cleanup', ...S, d, t: 0, dur: .82 };
    },
  };
  // where the five go off: each at the first one in its way, or as far as it was sent
  function bombs(W, x, y, a) {
    return BAT.punkknock.spread.map(([f, s]) => {
      const to = a + atan2(s, f), { foe, d } = first(W, x, y, to, hypot(f, s), 8);
      return foe ? [foe.x, foe.y] : [x + cos(to) * d, y + sin(to) * d];
    });
  }
  // ---------- Kalifa's thorn whip ----------
  // Thorn Whirl: the lash swung right round, opening out in a widening coil of thorns
  const WHIP = {
    whirl: {
      name: 'Thorn Whirl', m: 2.3, wu: .38, act: .32, rec: .42, stam: 30, stag: 100, knock: 230, cd: 9, inner: 18, grow: 72, open: .24, tone: [500, 1600],
      tick(p, mv, dt, W) {
        const M = WHIP.whirl; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        // each one once, as the coil opens past them (the ground it covers is a little flat, like the coil)
        const reached = M.inner + M.grow * min(1, (p.t - mv.wu) / M.open) + 10; let n = 0;
        for (const e of W.targets()) { const dx = e.x - p.x, dy = (e.y - p.y) / .78; if (mv.hit.has(e) || hypot(dx, dy) > reached + (e.r || 8) || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) { W.freeze(.07); W.shake(7); }
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.26, .3, 3200); W.tone(300, .26, 'sawtooth', .08, 900); W.later(WHIP.whirl.open, () => { W.noise(.06, .55, 6000); W.tone(1800, .09, 'square', .14, -1200); }); });
        return { k: 'whirl', ...S, t: 0, dur: .74 };
      },
    },
  };
  // Thorn Cage: three lashes at once, spreading wide and snapping shut on one spot
  WHIP.cage = {
    name: 'Thorn Cage', m: 2.9, wu: .44, act: .24, rec: .46, stam: 36, stag: 130, knock: 260, cd: 12, far: 188, wide: 62, burst: 34, open: .16, tone: [400, 1400],
    tick(p, mv, dt, W) {
      const M = WHIP.cage; if (p.t < mv.wu + M.open * .8 || mv.loosed) return; mv.loosed = 1;
      const L = reach(W, p.x, p.y, p.face, M.far), c = cos(p.face), s = sin(p.face); let n = 0;
      // everyone between the two outer lashes, and whoever stands where they close
      for (const e of W.targets()) {
        const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, side = abs(dy * c - dx * s), r = e.r || 8;
        const inside = along > 0 && along < L && side < M.wide * sin(PI * along / max(1, L)) + 8 + r;
        if ((!inside && !close(e, p.x + c * L, p.y + s * L, M.burst)) || !W.clear(p.x, p.y, e.x, e.y)) continue;
        W.damage(e, { ...mv, type: 'skill' }, p.face); n++;
      }
      if (n) { W.freeze(.1); W.shake(9); }
    },
    see(W, q, S) {
      const d = reach(W, q.x, q.y, S.a, WHIP.cage.far);
      loud(W, S.near, () => { W.noise(.18, .34, 3400); W.tone(280, .2, 'sawtooth', .09, 700); W.later(WHIP.cage.open, () => { for (let k = 0; k < 3; k++) W.later(k * .02, () => W.noise(.06, .5, 5200 + k * 600)); W.tone(1500, .12, 'square', .14, -1100); W.tone(70, .3, 'sawtooth', .16, -30); }); });
      return { k: 'cage', ...S, d, t: 0, dur: .76 };
    },
  };
  // ---------- Sadi's red whip ----------
  // Red Storm: so many strokes so fast that five lashes seem to fly from one hand at once
  const SADI = {
    flurry: {
      name: 'Red Storm', m: 2.5, wu: .4, act: .3, rec: .44, stam: 32, stag: 100, knock: 220, cd: 10, wide: 14, tip: 28, open: .15, tone: [700, 2400],
      // where each lash cracks: forward and to the side, and which way it bellies on the way
      spread: [[172, -66, -30], [208, -30, 30], [190, 4, -30], [212, 34, 30], [162, 62, -30]],
      tick(p, mv, dt, W) {
        const M = SADI.flurry; if (p.t < mv.wu + M.open * .8 || mv.loosed) return; mv.loosed = 1;
        const roads = redStorm(W, p.x, p.y, p.face); let n = 0;
        for (const e of W.targets()) {
          const touched = roads.some((road) => close(e, ...road(1), M.tip) || [.15, .25, .35, .45, .55, .65, .75, .85, .95].some((t) => close(e, ...road(t), M.wide)));
          if (!touched || !W.clear(p.x, p.y, e.x, e.y)) continue;
          W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++;
        }
        if (n) { W.freeze(.09); W.shake(8); }
      },
      see(W, q, S) {
        const M = SADI.flurry, far = M.spread.map(([f, sd]) => { const a = S.a + atan2(sd, f - 22); return min(1, reach(W, q.x, q.y, a, hypot(f, sd)) / hypot(f, sd)); });
        loud(W, S.near, () => { for (let k = 0; k < 5; k++) W.later(k * .03, () => { W.noise(.09, .3, 3000 + k * 500); W.later(M.open, () => { W.noise(.05, .45, 6000); W.tone(1500 + k * 180, .08, 'square', .1, -1000); }); }); });
        return { k: 'flurry', ...S, far, t: 0, dur: .78 };
      },
    },
  };
  // Red Viper: one long stroke that rears like a snake and bites
  SADI.viper = {
    name: 'Red Viper', m: 3.2, wu: .46, act: .26, rec: .46, stam: 36, stag: 140, knock: 290, cd: 12, far: 170, half: 20, bite: 38, open: .18, tone: [300, 1500],
    tick(p, mv, dt, W) {
      const M = SADI.viper; if (p.t < mv.wu + M.open * .9 || mv.loosed) return; mv.loosed = 1;
      const L = reach(W, p.x, p.y, p.face, M.far), c = cos(p.face), s = sin(p.face); let n = 0;
      // everyone along the body of the snake, and whoever its jaws close on
      for (const e of W.targets()) {
        const along = (e.x - p.x) * c + (e.y - p.y) * s, side = abs((e.y - p.y) * c - (e.x - p.x) * s);
        if ((!(along > 0 && along < L && side < M.half + (e.r || 8)) && !close(e, p.x + c * L, p.y + s * L, M.bite)) || !W.clear(p.x, p.y, e.x, e.y)) continue;
        W.damage(e, { ...mv, type: 'skill' }, p.face); n++;
      }
      if (n) { W.freeze(.12); W.shake(11); }
    },
    see(W, q, S) {
      const d = reach(W, q.x, q.y, S.a, SADI.viper.far);
      loud(W, S.near, () => { W.noise(.3, .3, 5200); W.tone(220, .2, 'sawtooth', .1, 500); W.later(SADI.viper.open, () => { W.noise(.07, .55, 6200); W.tone(1200, .12, 'square', .15, -900); W.tone(66, .35, 'sawtooth', .18, -30); }); });
      return { k: 'viper', ...S, d, t: 0, dur: .8 };
    },
  };
  // the path of lash number k on the ground, from the hand (t = 0) to its crack (t = 1), for someone at (x, y) facing a
  function lashRoad(x, y, a, k, far = 1) {
    const [f, sd, belly] = SADI.flurry.spread[k], c = cos(a), s = sin(a);
    return (t) => { const along = 22 + (f - 22) * far * t, side = sd * far * t + sin(t * PI) * belly * far; return [x + c * along - s * side, y + s * along + c * side]; };
  }
  function redStorm(W, x, y, a) { return SADI.flurry.spread.map(([f, sd], k) => lashRoad(x, y, a, k, min(1, reach(W, x, y, a + atan2(sd, f - 22), hypot(f, sd)) / hypot(f, sd)))); }
  // ---------- Fullbody's iron knuckles ----------
  // Iron Quake: the iron fist driven into the ground, which bursts all round
  const FIST = {
    quake: {
      name: 'Iron Quake', m: 2.8, wu: .4, act: .18, rec: .46, stam: 30, stag: 140, knock: 270, cd: 9, ahead: 14, radius: 90, tone: [60, 200],
      tick(p, mv, dt, W) {
        const M = FIST.quake; if (p.t < mv.wu + .03 || mv.loosed) return; mv.loosed = 1;
        const x = p.x + cos(p.face) * M.ahead, y = p.y + sin(p.face) * M.ahead; let n = 0;
        for (const e of W.targets()) { if (hypot(e.x - x, (e.y - y) / .62) > M.radius + (e.r || 8) || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; }
        if (n) W.freeze(.11); W.shake(n ? 12 : 8);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.4, .5, 600); W.tone(56, .55, 'sawtooth', .24, -26); W.tone(900, .08, 'square', .12, -500); W.later(.1, () => W.noise(.3, .3, 1500)); });
        return { k: 'quake', ...S, t: 0, dur: .72 };
      },
    },
  };
  // Shockwave Cannon: the force of the blow fired off the knuckles, ringing wider as it goes
  FIST.cannon = {
    name: 'Shockwave Cannon', m: 3.2, wu: .46, act: .22, rec: .48, stam: 38, stag: 150, knock: 320, cd: 12, far: 195, half: 16, spread: 28, burst: 34, open: .12, tone: [70, 260],
    tick(p, mv, dt, W) {
      const M = FIST.cannon; if (p.t < mv.wu + M.open * .7 || mv.loosed) return; mv.loosed = 1;
      const L = reach(W, p.x, p.y, p.face, M.far), c = cos(p.face), s = sin(p.face); let n = 0;
      // the lane widens with the rings, and whoever stands where it bursts
      for (const e of W.targets()) {
        const along = (e.x - p.x) * c + (e.y - p.y) * s, side = abs((e.y - p.y) * c - (e.x - p.x) * s);
        if ((!(along > 0 && along < L && side < M.half + M.spread * along / max(1, L) + (e.r || 8)) && !close(e, p.x + c * L, p.y + s * L, M.burst)) || !W.clear(p.x, p.y, e.x, e.y)) continue;
        W.damage(e, { ...mv, type: 'skill' }, p.face); n++;
      }
      if (n) W.freeze(.12); W.shake(n ? 12 : 8);
    },
    see(W, q, S) {
      const d = reach(W, q.x, q.y, S.a, FIST.cannon.far);
      loud(W, S.near, () => { W.noise(.45, .5, 800); W.tone(70, .5, 'sawtooth', .24, -34); W.tone(520, .2, 'square', .13, -360); for (let k = 0; k < 3; k++) W.later(.04 + k * .045, () => W.tone(300 - k * 60, .16, 'square', .09, -120)); });
      return { k: 'cannon', ...S, d, t: 0, dur: .74 };
    },
  };
  // ---------- Gan Fall's lance ----------
  // Sky Whirlwind: a thrust with the wind wound round it, boring straight through everything in the line
  const LANCE = {
    gale: {
      name: 'Sky Whirlwind', m: 2.8, wu: .42, act: .26, rec: .42, stam: 32, stag: 110, knock: 250, cd: 9, far: 215, half: 30, open: .18, tone: [200, 1100],
      tick(p, mv, dt, W) {
        const M = LANCE.gale; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const L = reach(W, p.x, p.y, p.face, M.far), front = L * min(1, (p.t - mv.wu) / M.open), c = cos(p.face), s = sin(p.face); let n = 0;
        // each one once, as the point gets to them
        for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, r = e.r || 8; if (mv.hit.has(e) || along < -4 || along > front + r + 8 || abs((e.y - p.y) * c - (e.x - p.x) * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.08); W.shake(8); }
      },
      see(W, q, S) {
        const d = reach(W, q.x, q.y, S.a, LANCE.gale.far);
        loud(W, S.near, () => { W.noise(.45, .34, 2000); W.tone(260, .4, 'sawtooth', .11, 620); W.tone(110, .35, 'sawtooth', .14, -50); });
        return { k: 'gale', ...S, d, t: 0, dur: .74 };
      },
    },
  };
  // Sky Knight's Dive: the lance called down out of the sky onto one spot
  LANCE.dive = {
    name: "Sky Knight's Dive", m: 3.4, wu: .5, act: .3, rec: .5, stam: 40, stag: 170, knock: 340, cd: 13, far: 180, near: 76, short: 130, half: 34, radius: 68, fall: .2, tone: [80, 300],
    tick(p, mv, dt, W) {
      const M = LANCE.dive; if (p.t < mv.wu) return;
      if (!mv.spot) mv.spot = dived(W, p.x, p.y, p.face);
      if (p.t < mv.wu + M.fall || mv.landed) return; mv.landed = 1;
      const [x, y] = mv.spot; let n = 0;
      for (const e of W.targets()) { if (hypot(e.x - x, (e.y - y) / .7) > M.radius + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x) || p.face); n++; }
      if (n) W.freeze(.13); W.shake(n ? 13 : 9);
    },
    see(W, q, S) {
      const spot = dived(W, q.x, q.y, S.a);
      loud(W, S.near, () => { W.noise(.25, .3, 4200); W.tone(1400, LANCE.dive.fall, 'sawtooth', .08, -1000); W.later(LANCE.dive.fall, () => { W.noise(.5, .5, 700); W.tone(52, .6, 'sawtooth', .24, -24); W.tone(700, .15, 'square', .12, -450); }); });
      return { k: 'dive', ...S, spot, t: 0, dur: .9 };
    },
  };
  // where the dive comes down: on the first one ahead, or a fair way off
  function dived(W, x, y, a) {
    // (it is called down at a distance: whoever is right beside the knight is passed over)
    const M = LANCE.dive, c = cos(a), sn = sin(a); let foe = null, at = reach(W, x, y, a, M.far) + 34;
    for (const e of W.targets()) { const along = (e.x - x) * c + (e.y - y) * sn; if (along < M.near || along > at || abs((e.y - y) * c - (e.x - x) * sn) > M.half + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; foe = e; at = along; }
    if (foe) return [foe.x, foe.y];
    const d = reach(W, x, y, a, M.short); return [x + cos(a) * d, y + sin(a) * d];
  }
  const TONFA = {
    // Man-Demon Whirl: both balls whirled round him on their tonfas, each coming past twice
    whirlballs: {
      name: 'Man-Demon Whirl', m: 1.4, wu: .4, act: .6, rec: .4, stam: 34, stag: 80, knock: 60, cd: 9, rx: 104, ry: 76, at: [.14, .42], tone: [90, 260],
      tick(p, mv, dt, W) {
        const M = TONFA.whirlballs; if (p.t < mv.wu) return;
        if (mv.n === undefined) mv.n = 0;
        while (mv.n < 2 && p.t >= mv.wu + M.at[mv.n]) {
          const last = mv.n++ === 1; let n = 0;
          for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8; if (hypot(dx / (M.rx + r), dy / (M.ry + r)) > 1 || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill', stag: last ? 120 : mv.stag, knock: last ? 260 : mv.knock }, atan2(dy, dx)); n++; }
          if (n) { W.freeze(last ? .09 : .04); W.shake(last ? 10 : 5); }
        }
      },
      see(W, q, S) {
        const M = TONFA.whirlballs;
        loud(W, S.near, () => { W.noise(M.act + .2, .28, 900); for (let i = 0; i < 4; i++) W.later(i * .15, () => { W.noise(.12, .26, 500); W.tone(90, .14, 'sawtooth', .13, -30); }); });
        return { k: 'whirlballs', ...S, t: 0, dur: M.act + .3 };
      },
    },
  };
  // Man-Demon Smash: both balls lifted high and brought down together on one spot
  TONFA.demonsmash = {
    name: 'Man-Demon Smash', m: 3.3, wu: .56, act: .24, rec: .55, stam: 40, stag: 170, knock: 340, cd: 12, far: 96, radius: 72, fall: .1, tone: [70, 280],
    tick(p, mv, dt, W) {
      const M = TONFA.demonsmash; if (p.t < mv.wu + M.fall || mv.landed) return; mv.landed = 1;
      const d = reach(W, p.x, p.y, p.face, M.far), x = p.x + cos(p.face) * d, y = p.y + sin(p.face) * d; let n = 0;
      for (const e of W.targets()) { if (hypot(e.x - x, (e.y - y) / .7) > M.radius + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x) || p.face); n++; }
      if (n) W.freeze(.13); W.shake(n ? 13 : 8);
    },
    see(W, q, S) {
      const M = TONFA.demonsmash, d = reach(W, q.x, q.y, S.a, M.far);
      loud(W, S.near, () => { W.noise(.2, .28, 1600); W.later(M.fall, () => { W.noise(.45, .5, 650); W.tone(55, .55, 'sawtooth', .24, -25); W.tone(420, .12, 'square', .12, -300); }); });
      return { k: 'demonsmash', ...S, d, t: 0, dur: .72 };
    },
  };
  // where Wyper's shell goes off: on the first enemy far enough out along the line, or at the end of its flight
  function burstAt(W, x, y, a, M = BAZ.burstshell) {
    const c = cos(a), s = sin(a); let d = reach(W, x, y, a, M.far);
    for (const e of W.targets()) { const dx = e.x - x, dy = e.y - y, along = dx * c + dy * s; if (along < M.near || along >= d || abs(dy * c - dx * s) > M.half + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; d = along; }
    return d;
  }
  const BAZ = {
    burstshell: {
      name: 'Burn Shell', m: 3.1, wu: .5, act: .18, rec: .55, stam: 36, stag: 140, knock: 300, cd: 10, far: 230, near: 80, half: 20, radius: 64, fly: .13, tone: [90, 700],
      tick(p, mv, dt, W) {
        const M = BAZ.burstshell; if (p.t < mv.wu) return;
        if (mv.d === undefined) mv.d = burstAt(W, p.x, p.y, p.face);
        if (p.t < mv.wu + M.fly || mv.burst) return; mv.burst = 1;
        const x = p.x + cos(p.face) * mv.d, y = p.y + sin(p.face) * mv.d; let n = 0;
        for (const e of W.targets()) { if (hypot(e.x - x, e.y - y) > M.radius + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x) || p.face); n++; }
        if (n) W.freeze(.12); W.shake(n ? 13 : 9);
      },
      see(W, q, S) {
        const M = BAZ.burstshell, d = burstAt(W, q.x, q.y, S.a);
        loud(W, S.near, () => { W.noise(.1, .5, 2600); W.tone(150, .2, 'square', .2, -100); W.later(M.fly, () => { W.noise(.6, .55, 600); W.tone(50, .65, 'sawtooth', .24, -22); }); });
        return { k: 'burstshell', ...S, d, t: 0, dur: .7 };
      },
    },
  };
  // three shells at once, fanned out, each going off like the one
  BAZ.tripleshell = {
    name: 'Triple Shell', m: 2.8, wu: .6, act: .2, rec: .6, stam: 44, stag: 150, knock: 300, cd: 13, far: 175, near: 80, half: 18, radius: 46, fly: .13, spread: .42, tone: [80, 800],
    tick(p, mv, dt, W) {
      const M = BAZ.tripleshell; if (p.t < mv.wu) return;
      if (!mv.d) mv.d = [-1, 0, 1].map((j) => burstAt(W, p.x, p.y, p.face + j * M.spread, M));
      if (p.t < mv.wu + M.fly || mv.burst) return; mv.burst = 1;
      const at = mv.d.map((d, i) => { const a = p.face + (i - 1) * M.spread; return [p.x + cos(a) * d, p.y + sin(a) * d]; }); let n = 0;
      // one caught between two bursts is hurt once
      for (const e of W.targets()) { const hit = at.find(([x, y]) => hypot(e.x - x, e.y - y) <= M.radius + (e.r || 8) && W.clear(x, y, e.x, e.y)); if (!hit) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - hit[1], e.x - hit[0]) || p.face); n++; }
      if (n) W.freeze(.12); W.shake(n ? 14 : 10);
    },
    see(W, q, S) {
      const M = BAZ.tripleshell, d = [-1, 0, 1].map((j) => burstAt(W, q.x, q.y, S.a + j * M.spread, M));
      loud(W, S.near, () => { W.noise(.14, .55, 2600); W.tone(130, .25, 'square', .22, -90); W.later(M.fly, () => { for (let i = 0; i < 3; i++) W.later(i * .05, () => { W.noise(.5, .42, 600 + i * 200); W.tone(50 + i * 8, .55, 'sawtooth', .18, -22); }); }); });
      return { k: 'tripleshell', ...S, d, t: 0, dur: .7 };
    },
  };
  const AUGUR = {
    // Perfect Shot: one needle of light down a very long, very narrow line, through everyone on it
    snipe: {
      name: 'Perfect Shot', m: 3.4, wu: .7, act: .1, rec: .5, stam: 36, stag: 130, knock: 220, cd: 11, far: 420, half: 10, tone: [1400, 3200],
      tick(p, mv, dt, W) {
        const M = AUGUR.snipe; if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
        const c = cos(p.face), s = sin(p.face), d = reach(W, p.x, p.y, p.face, M.far); let n = 0;
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * s, r = e.r || 8; if (along < -6 || along > d + r || abs(dy * c - dx * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        W.freeze(n ? .12 : .03); W.shake(10);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.07, .6, 6800); W.noise(.55, .28, 1400); W.tone(900, .22, 'square', .16, -760); W.tone(70, .45, 'sawtooth', .18, -26); });
        return { k: 'snipe', ...S, d: reach(W, q.x, q.y, S.a, AUGUR.snipe.far), t: 0, dur: .55 };
      },
    },
  };
  // everyone within reach of (x, y), in the order one bullet would visit them: always on to the nearest not yet struck
  function round200(W, x, y) {
    const left = W.targets(true).filter((e) => hypot(e.x - x, e.y - y) <= AUGUR.thousand.radius + (e.r || 8)), path = [];
    for (let px = x, py = y; left.length;) { let b = 0; for (let i = 1; i < left.length; i++) if (hypot(left[i].x - px, left[i].y - py) < hypot(left[b].x - px, left[b].y - py)) b = i; const [e] = left.splice(b, 1); path.push(e); px = e.x; py = e.y; }
    return path;
  }
  // the whole flight takes under a second however many it has to visit
  const legTime = (n) => min(.09, .8 / max(1, n));
  // Thousand-Mile Shot: one bullet that does not stop until it has found everyone within 200 m (20 units to the metre)
  AUGUR.thousand = {
    name: 'Thousand-Mile Shot', m: 2.8, wu: .9, act: .3, rec: .6, stam: 60, stag: 130, knock: 200, cd: 25, radius: 4000, tone: [500, 3400],
    tick(p, mv, dt, W) {
      if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const path = round200(W, p.x, p.y), step = legTime(path.length); W.shake(11);
      path.forEach((e, i) => {
        const [fx, fy] = i ? [path[i - 1].x, path[i - 1].y] : [p.x, p.y], a = atan2(e.y - fy, e.x - fx);
        SWORDS.after(i * step, (V) => { if (p.state === 'dead' || !V.targets(true).includes(e)) return; V.damage(e, { ...mv, type: 'skill' }, a); V.freeze(.03); V.shake(4); });
      });
    },
    see(W, q, S) {
      const pts = round200(W, q.x, q.y).map((e) => [e.x, e.y - HIP]), step = legTime(pts.length);
      loud(W, S.near, () => { W.noise(.08, .65, 7000); W.noise(.8, .25, 1400); W.tone(700, .3, 'square', .16, -600); W.tone(60, .7, 'sawtooth', .2, -24); pts.forEach((v, i) => W.later(i * step, () => W.tone(1600 + (i % 6) * 180, .08, 'square', .07, -700))); });
      return { k: 'thousand', ...S, pts, step, t: 0, dur: pts.length * step + .6 };
    },
  };
  // which way round a sweep goes: over the top and down, whichever side is faced
  const swung = (a) => (cos(a) < -.2 ? -1 : 1);
  const SHURA = {
    // Heat Sweep: the red-hot lance swung right across the front, the flame it leaves burning what it passes
    heatsweep: {
      name: 'Heat Sweep', m: 2.7, wu: .45, act: .24, rec: .45, stam: 34, stag: 120, knock: 240, cd: 9, rx: 116, ry: 82, span: 1.5, open: .18, tone: [160, 500],
      tick(p, mv, dt, W) {
        const M = SHURA.heatsweep; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const dir = swung(p.face), at = -M.span + 2 * M.span * min(1, (p.t - mv.wu) / M.open); let n = 0;
        // each one once, as the flame comes round to them
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8, off = dir * atan2(sin(atan2(dy, dx) - p.face), cos(atan2(dy, dx) - p.face)); if (mv.hit.has(e) || hypot(dx / (M.rx + r), dy / (M.ry + r)) > 1 || abs(off) > M.span + .15 || off > at + .15 || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, atan2(dy, dx)); n++; }
        if (n) { W.freeze(.08); W.shake(8); }
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.55, .38, 1300); W.tone(180, .35, 'sawtooth', .14, 260); W.tone(70, .45, 'sawtooth', .16, -30); });
        return { k: 'heatsweep', ...S, t: 0, dur: .72 };
      },
    },
  };
  // Burning Pierce: the heated point driven home, one long lance of fire that burns through everyone in line
  SHURA.heatpierce = {
    name: 'Burning Pierce', m: 3.4, wu: .55, act: .22, rec: .5, stam: 40, stag: 150, knock: 300, cd: 12, far: 240, half: 24, open: .14, tone: [120, 900],
    tick(p, mv, dt, W) {
      const M = SHURA.heatpierce; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
      const L = reach(W, p.x, p.y, p.face, M.far), front = L * min(1, (p.t - mv.wu) / M.open), c = cos(p.face), s = sin(p.face); let n = 0;
      for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, r = e.r || 8; if (mv.hit.has(e) || along < -4 || along > front + r + 8 || abs((e.y - p.y) * c - (e.x - p.x) * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
      if (n) { W.freeze(.1); W.shake(10); }
    },
    see(W, q, S) {
      const d = reach(W, q.x, q.y, S.a, SHURA.heatpierce.far);
      loud(W, S.near, () => { W.noise(.6, .42, 1100); W.tone(150, .4, 'sawtooth', .16, 500); W.tone(60, .55, 'sawtooth', .2, -24); W.tone(900, .15, 'square', .1, -500); });
      return { k: 'heatpierce', ...S, d, t: 0, dur: .74 };
    },
  };
  // the three points' paths: the middle one straight and long, the outer two shorter, splaying away
  const PRONGS = [[0, 1], [-1, .82], [1, .82]], prong = (side, u) => side * 52 * Math.sin(u * PI * .5);
  const NEPTUNE = {
    // Sea King's Thrust: three great golden points driven out of the trident together
    kingthrust: {
      name: "Sea King's Thrust", m: 3.2, wu: .5, act: .22, rec: .48, stam: 38, stag: 140, knock: 300, cd: 10, far: 250, half: 20, open: .14, tone: [130, 1000],
      tick(p, mv, dt, W) {
        const M = NEPTUNE.kingthrust; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const L = reach(W, p.x, p.y, p.face, M.far), go = min(1, (p.t - mv.wu) / M.open), c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) {
          if (mv.hit.has(e)) continue; const along = (e.x - p.x) * c + (e.y - p.y) * s, off = (e.y - p.y) * c - (e.x - p.x) * s, r = e.r || 8;
          if (!PRONGS.some(([side, len]) => { const end = L * len, u = min(1, max(0, along / end)); return along > -4 && along < end * go + r + 8 && abs(off - prong(side, u)) < M.half + r; }) || !W.clear(p.x, p.y, e.x, e.y)) continue;
          mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++;
        }
        if (n) { W.freeze(.1); W.shake(10); }
      },
      see(W, q, S) {
        const d = reach(W, q.x, q.y, S.a, NEPTUNE.kingthrust.far);
        loud(W, S.near, () => { W.noise(.45, .36, 1600); W.tone(220, .35, 'sawtooth', .13, 520); W.tone(65, .55, 'sawtooth', .2, -26); W.tone(1300, .2, 'square', .08, -600); });
        return { k: 'kingthrust', ...S, d, t: 0, dur: .7 };
      },
    },
  };
  // Abyss Whirlpool: the sea drawn up round the king, dragging everyone in three pulls towards the middle
  NEPTUNE.abyss = {
    name: 'Abyss Whirlpool', m: .85, wu: .5, act: .8, rec: .45, stam: 44, stag: 90, knock: 120, cd: 13, rx: 134, ry: 84, at: [.08, .34, .6], tone: [80, 300],
    tick(p, mv, dt, W) {
      const M = NEPTUNE.abyss; if (p.t < mv.wu) return;
      if (mv.n === undefined) mv.n = 0;
      while (mv.n < 3 && p.t >= mv.wu + M.at[mv.n]) {
        mv.n++; let n = 0;
        // the knock points inward; whoever is already at his feet is not shoved through him
        for (const e of W.targets()) { const dx = e.x - p.x, dy = e.y - p.y, r = e.r || 8; if (hypot(dx / (M.rx + r), dy / (M.ry + r)) > 1 || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill', knock: hypot(dx, dy) > 46 ? mv.knock : 0 }, atan2(-dy, -dx)); n++; }
        if (n) { W.freeze(.04); W.shake(6); }
      }
    },
    see(W, q, S) {
      const M = NEPTUNE.abyss;
      loud(W, S.near, () => { W.noise(M.act + .4, .34, 800); W.tone(70, M.act, 'sawtooth', .14, 60); for (let i = 0; i < 3; i++) W.later(M.at[i], () => { W.noise(.25, .3, 1800); W.tone(180 - i * 30, .25, 'sine', .14, -90); }); });
      return { k: 'abyss', ...S, t: 0, dur: M.act + .35 };
    },
  };
  // where the leap ends: just short of the first one ahead, or as far as it carries
  function leapTo(W, x, y, a) {
    const M = DOSUN.leapsmash, c = cos(a), sn = sin(a); let at = reach(W, x, y, a, M.leap);
    for (const e of W.targets()) { const along = (e.x - x) * c + (e.y - y) * sn; if (along < 0 || along > at + M.ahead || abs((e.y - y) * c - (e.x - x) * sn) > 34 + (e.r || 8) || !W.clear(x, y, e.x, e.y)) continue; at = max(0, along - M.ahead); }
    return at;
  }
  const DOSUN = {
    // T Shot: the head swung flat and hard, a blunt shockwave punched out ahead that widens as it goes
    tshot: {
      name: 'T Shot', m: 3.3, wu: .55, act: .22, rec: .5, stam: 40, stag: 190, knock: 380, cd: 10, far: 250, near: 30, wide: 62, open: .15, tone: [70, 260],
      tick(p, mv, dt, W) {
        const M = DOSUN.tshot; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const L = reach(W, p.x, p.y, p.face, M.far), front = L * min(1, (p.t - mv.wu) / M.open), c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, r = e.r || 8; if (mv.hit.has(e) || along < -4 || along > front + r + 8 || abs((e.y - p.y) * c - (e.x - p.x) * s) > M.near + (M.wide - M.near) * min(1, max(0, along) / L) + r || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.13); W.shake(12); }
      },
      see(W, q, S) {
        const d = reach(W, q.x, q.y, S.a, DOSUN.tshot.far);
        loud(W, S.near, () => { W.noise(.5, .5, 600); W.tone(55, .55, 'sawtooth', .24, -22); W.tone(240, .18, 'square', .14, -170); });
        return { k: 'tshot', ...S, d, t: 0, dur: .7 };
      },
    },
    // Leaping Smash: up with the hammer over his head, and down on the spot with all of it
    leapsmash: {
      name: 'Leaping Smash', m: 3.9, wu: .5, act: .42, rec: .6, stam: 46, stag: 220, knock: 420, cd: 14, leap: 170, ahead: 30, radius: 100, tone: [60, 200],
      tick(p, mv, dt, W) {
        const M = DOSUN.leapsmash; if (p.t < mv.wu) return;
        if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: leapTo(W, p.x, p.y, p.face), t: 0 };
        const G = mv.go; if (G.t >= 1) return;
        G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
        if (G.t < 1) return;
        const x = p.x + cos(G.a) * M.ahead, y = p.y + sin(G.a) * M.ahead;
        for (const e of W.targets()) { if (hypot(e.x - x, (e.y - y) / .7) > M.radius + (e.r || 8) || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x) || G.a); }
        W.freeze(.16); W.shake(15);
      },
      see(W, q, S) {
        const M = DOSUN.leapsmash, d = leapTo(W, q.x, q.y, S.a), spot = [q.x + cos(S.a) * (d + M.ahead), q.y + sin(S.a) * (d + M.ahead)];
        loud(W, S.near, () => { W.noise(.25, .25, 3000); W.tone(180, M.act, 'square', .09, 260); W.later(M.act, () => { W.noise(.6, .6, 500); W.tone(46, .7, 'sawtooth', .26, -20); W.tone(200, .2, 'square', .14, -150); }); });
        return { k: 'leapsmash', ...S, spot, t: 0, dur: 1.15 };
      },
    },
  };
  const KALGARA = {
    // Serpent Slayer: one great thrust, and round it a coil of force as thick as the snake it killed
    serpent: {
      name: 'Serpent Slayer', m: 3.2, wu: .55, act: .25, rec: .5, stam: 38, stag: 150, knock: 260, cd: 10, far: 260, half: 38, open: .16, tone: [90, 520],
      tick(p, mv, dt, W) {
        const M = KALGARA.serpent; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const front = reach(W, p.x, p.y, p.face, M.far) * min(1, (p.t - mv.wu) / M.open), c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, r = e.r || 8; if (mv.hit.has(e) || along < -4 || along > front + r + 8 || abs((e.y - p.y) * c - (e.x - p.x) * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.1); W.shake(9); }
      },
      see(W, q, S) {
        const d = reach(W, q.x, q.y, S.a, KALGARA.serpent.far);
        loud(W, S.near, () => { W.noise(.3, .3, 2600); W.tone(120, .4, 'sawtooth', .16, 420); W.tone(900, .25, 'square', .08, -600); });
        return { k: 'serpent', ...S, d, t: 0, dur: .8 };
      },
    },
    // Twin Fangs: the spear torn up from the ground, and torn up again, each time a great blade of force standing ahead
    twinfang: {
      name: 'Twin Fangs', m: 2, wu: .5, act: .45, rec: .55, stam: 44, stag: 110, knock: 230, cd: 14, far: 215, half: 92, at: [.12, .34], tone: [80, 380],
      tick(p, mv, dt, W) {
        const M = KALGARA.twinfang; if (p.t < mv.wu) return; const i = mv.n || 0; if (i >= M.at.length || p.t < mv.wu + M.at[i]) return; mv.n = i + 1;
        const c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, r = e.r || 8; if (along < -4 || along > M.far + r || abs((e.y - p.y) * c - (e.x - p.x) * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) W.freeze(.09); W.shake(i ? 11 : 8);
      },
      see(W, q, S) {
        const M = KALGARA.twinfang;
        loud(W, S.near, () => { for (const [i, t] of M.at.entries()) W.later(t - .08, () => { W.noise(.3, .35, 2200 - i * 500); W.tone(140 - i * 40, .35, 'sawtooth', .18, 380); }); });
        return { k: 'twinfang', ...S, t: 0, dur: 1.05 };
      },
    },
  };
  const BURN = {
    // Burn Slash: the dial opened wide and the flame brought over in one great arc, wide enough to fell a tree
    burnarc: {
      name: 'Burn Slash', m: 3.1, wu: .55, act: .24, rec: .5, stam: 36, stag: 130, knock: 240, cd: 10, far: 165, half: 100, at: .1, tone: [70, 300],
      tick(p, mv, dt, W) {
        const M = BURN.burnarc; if (mv.hit || p.t < mv.wu + M.at) return; mv.hit = 1;
        const c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, off = (e.y - p.y) * c - (e.x - p.x) * s, r = e.r || 8; if (along < -4 || hypot(along / (M.far + r), off / (M.half + r)) > 1 || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) W.freeze(.11); W.shake(9);
      },
      see(W, q, S) {
        loud(W, S.near, () => { W.noise(.55, .4, 1300); W.tone(90, .45, 'sawtooth', .18, 200); });
        return { k: 'burnarc', ...S, t: 0, dur: .85 };
      },
    },
    // Burning Whirlwind: the blade spun round him until the flame stands up in a whirlwind
    burnwhirl: {
      name: 'Burning Whirlwind', m: 1.5, wu: .5, act: .75, rec: .45, stam: 46, stag: 90, knock: 150, cd: 14, rx: 132, ry: 82, at: [.08, .32, .56], tone: [80, 340],
      tick(p, mv, dt, W) {
        const M = BURN.burnwhirl; if (p.t < mv.wu) return; const i = mv.n || 0; if (i >= M.at.length || p.t < mv.wu + M.at[i]) return; mv.n = i + 1; let n = 0;
        for (const e of W.targets()) { const r = e.r || 8; if (hypot((e.x - p.x) / (M.rx + r), (e.y - p.y) / (M.ry + r)) > 1 || !W.clear(p.x, p.y, e.x, e.y)) continue; W.damage(e, { ...mv, knock: i < 2 ? 0 : mv.knock, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; }
        if (n) W.freeze(.05); W.shake(i < 2 ? 6 : 10);
      },
      see(W, q, S) {
        const M = BURN.burnwhirl;
        loud(W, S.near, () => { for (const [i, t] of M.at.entries()) W.later(t, () => { W.noise(.35, .32, 1100 + i * 300); W.tone(80 + i * 40, .3, 'sawtooth', .14, 160); }); });
        return { k: 'burnwhirl', ...S, t: 0, dur: 1.2 };
      },
    },
  };
  const HODY = {
    // Triple Torrent: one thrust, and the sea shot out of each of the three prongs
    torrent: {
      name: 'Triple Torrent', m: 3.1, wu: .5, act: .24, rec: .5, stam: 36, stag: 130, knock: 250, cd: 10, far: 260, half: 17, open: .15, lanes: [[-.2, .82], [0, 1], [.2, .82]], tone: [200, 600],
      tick(p, mv, dt, W) {
        const M = HODY.torrent; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const k = min(1, (p.t - mv.wu) / M.open), far = M.far; let n = 0;
        for (const e of W.targets()) {
          if (mv.hit.has(e) || !W.clear(p.x, p.y, e.x, e.y)) continue; const r = e.r || 8;
          if (!M.lanes.some(([da, l]) => { const c = cos(p.face + da), s = sin(p.face + da), along = (e.x - p.x) * c + (e.y - p.y) * s; return along > -4 && along < reach(W, p.x, p.y, p.face + da, far * l) * k + r + 8 && abs((e.y - p.y) * c - (e.x - p.x) * s) <= M.half + r; })) continue;
          mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++;
        }
        if (n) { W.freeze(.1); W.shake(9); }
      },
      see(W, q, S) {
        const M = HODY.torrent, d = M.lanes.map(([da, l]) => reach(W, q.x, q.y, S.a + da, M.far * l));
        loud(W, S.near, () => { W.noise(.45, .4, 1800); W.tone(240, .3, 'sine', .16, 500); });
        return { k: 'torrent', ...S, d, t: 0, dur: .85 };
      },
    },
    // Shark Wave: the trident driven forward low, and a wave with a shark's back runs out along the ground
    sharkwave: {
      name: 'Shark Wave', m: 3.8, wu: .6, act: .45, rec: .55, stam: 46, stag: 200, knock: 380, cd: 14, far: 250, half: 48, run: .42, tone: [70, 240],
      tick(p, mv, dt, W) {
        const M = HODY.sharkwave; if (p.t < mv.wu) return; if (!mv.hit) mv.hit = new Set();
        const front = 30 + max(0, reach(W, p.x, p.y, p.face, M.far) - 30) * min(1, (p.t - mv.wu) / M.run), c = cos(p.face), s = sin(p.face); let n = 0;
        for (const e of W.targets()) { const along = (e.x - p.x) * c + (e.y - p.y) * s, r = e.r || 8; if (mv.hit.has(e) || along < -4 || along > front + r + 14 || abs((e.y - p.y) * c - (e.x - p.x) * s) > M.half + r || !W.clear(p.x, p.y, e.x, e.y)) continue; mv.hit.add(e); W.damage(e, { ...mv, type: 'skill' }, p.face); n++; }
        if (n) { W.freeze(.11); W.shake(11); }
      },
      see(W, q, S) {
        const M = HODY.sharkwave, d = reach(W, q.x, q.y, S.a, M.far);
        loud(W, S.near, () => { W.noise(.7, .5, 800); W.tone(60, .6, 'sawtooth', .2, -20); W.later(M.run, () => W.noise(.5, .4, 1600)); });
        return { k: 'sharkwave', ...S, d, t: 0, dur: 1.15 };
      },
    },
  };
  // how far the first wave has rolled, u of the way through
  const chimeFront = (u) => 30 + 180 * (1 - (1 - u) * (1 - u));
  // how far the leading edge of the crescent has flown, u of the way through the flight
  const galeFront = (d, u) => 40 + (d - 40) * (1 - (1 - u) * (1 - u));
  // the arms pump in and out, a little high and a little low, then one hardest thrust
  CASTS.pipestorm = [[0, {}], [.8, JAB(-6, 0, -9, -3)], [1, JAB(-7, 0, -10, -4)], ...Array.from({ length: 12 }, (_, i) => [1.04 + i * .076, i % 2 ? JAB(1, 0, -5, 3) : JAB(14, [-13, 9, -4, 13, -9, 4][i / 2], 6, 9)]), [1.97, JAB(18, 0, 9, 13)], [2.5, JAB(16, 0, 8, 11)], [3, {}]];
  CASTS.pipestorm.bare = true;
  // drawn far back over the shoulder, then swung right through
  CASTS.pipegale = [[0, {}], [.6, JAB(-6, -130, -6, -6)], [1, JAB(-7, -165, -8, -7)], [1.45, JAB(12, -10, 8, 10)], [2, JAB(8, 55, 6, 9)], [2.55, JAB(7, 50, 5, 7)], [3, {}]];
  CASTS.pipegale.bare = true;
  CASTS.kspiral = [[0, {}], [.75, JAB(-5, 0, -9, -3)], [1, JAB(-9, 0, -11, -6)], [1.2, JAB(17, 0, 9, 13)], [2.5, JAB(16, 0, 8, 12)], [3, {}]];
  CASTS.kspiral.bare = true;
  // lifted high, the rings shaken, then brought down level
  CASTS.kchime = [[0, {}], [.5, JAB(-2, -75, 2, -3)], [.7, JAB(-2, -92, 3, -4)], [.85, JAB(-2, -68, 3, -4)], [1, JAB(-3, -90, 4, -5)], [1.2, JAB(14, 0, 8, 11)], [2.5, JAB(13, 0, 7, 9)], [3, {}]];
  CASTS.kchime.bare = true;
  // wound far back behind the shoulder, then dragged the whole way round
  CASTS.onisweep = [[0, {}], [.6, JAB(-4, -135, -5, -6)], [1, JAB(-6, -160, -7, -8)], [1.3, JAB(12, -30, 8, 8)], [1.6, JAB(12, 40, 8, 11)], [2, JAB(7, 80, 6, 10)], [2.55, JAB(6, 70, 5, 8)], [3, {}]];
  CASTS.onisweep.bare = true;
  // drawn back, then swung the whole way round
  CASTS.blastwheel = [[0, {}], [.7, JAB(-3, -150, -5, -6)], [1, JAB(-4, -180, -6, -7)], [1.25, JAB(10, -90, 7, 4)], [1.5, JAB(14, 0, 8, 9)], [1.75, JAB(10, 90, 7, 8)], [2.1, JAB(4, 180, 2, 2)], [2.5, JAB(6, 160, 3, 3)], [3, {}]];
  CASTS.blastwheel.bare = true;
  CASTS.pointblank = [[0, {}], [.5, JAB(-6, 0, -9, -4)], [1, JAB(-10, 0, -12, -7)], [1.25, JAB(18, 0, 10, 14)], [1.7, JAB(12, 0, 4, 2)], [2.5, JAB(9, 5, -2, -3)], [3, {}]];
  CASTS.pointblank.bare = true;
  // raised over his head and spun twice round
  CASTS.maelstrom = [[0, {}], [.6, JAB(0, -90, 4, -3)], [1, JAB(0, -90, 5, -4)], [1.2, JAB(2, 0, 6, -2)], [1.4, JAB(0, 90, 5, 0)], [1.6, JAB(-2, 180, 5, -2)], [1.8, JAB(0, 270, 6, -3)], [2.05, JAB(10, 360, 7, 8)], [2.5, JAB(9, 370, 6, 7)], [3, {}]];
  CASTS.maelstrom.bare = true;
  CASTS.seafall = [[0, {}], [.4, JAB(0, -90, 4, -3)], [1, JAB(-2, -100, 7, -5)], [1.25, JAB(13, 14, 8, 11)], [2.5, JAB(12, 12, 7, 9)], [3, {}]];
  CASTS.seafall.bare = true;
  // brought to the shoulder, held, and kicked back by the shot
  CASTS.longshot = [[0, {}], [.4, JAB(6, 0, 6, -1)], [1, JAB(6, 0, 6, -2)], [1.12, JAB(-2, -8, 1, -7)], [2.4, JAB(3, -4, 4, -3)], [3, {}]];
  CASTS.longshot.bare = true;
  CASTS.volley = [[0, {}], [.6, JAB(1, 14, 2, 3)], [1, JAB(3, 0, 5, -1)], [1.12, JAB(-5, -20, -1, -9)], [2.3, JAB(1, -8, 3, -4)], [3, {}]];
  CASTS.volley.bare = true;
  CASTS.punkknock = [[0, {}], [.6, JAB(-6, -150, -4, -5)], [1, JAB(-8, -170, -6, -8)], [1.25, JAB(14, 0, 8, 10)], [1.7, JAB(8, 75, 5, 6)], [2.5, JAB(7, 80, 4, 5)], [3, {}]];
  CASTS.punkknock.bare = true;
  CASTS.cleanup = [[0, {}], [.6, JAB(-6, -150, -4, -3)], [1, JAB(-8, -170, -6, 4)], [1.5, JAB(-6, -175, -4, 12)], [1.75, JAB(16, 0, 9, 12)], [1.95, JAB(9, 80, 6, 8)], [2.5, JAB(8, 85, 5, 6)], [3, {}]];
  CASTS.cleanup.bare = true;
  CASTS.whirl = [[0, {}], [.7, JAB(-3, -160, -5, -5)], [1, JAB(-4, -190, -6, -6)], [1.2, JAB(10, -90, 6, 3)], [1.45, JAB(14, 0, 8, 8)], [1.7, JAB(10, 90, 7, 6)], [2, JAB(6, 180, 3, 2)], [2.5, JAB(8, 150, 4, 3)], [3, {}]];
  CASTS.whirl.bare = true;
  CASTS.cage = [[0, {}], [.6, JAB(-6, -150, -5, -5)], [1, JAB(-8, -172, -6, -8)], [1.3, JAB(14, -25, 8, 10)], [1.6, JAB(16, 5, 9, 12)], [2.5, JAB(10, 40, 6, 7)], [3, {}]];
  CASTS.cage.bare = true;
  CASTS.flurry = [[0, {}], [.6, JAB(-6, -150, -5, -5)], [1, JAB(-8, -172, -6, -8)], [1.2, JAB(14, -50, 8, 9)], [1.35, JAB(-2, -140, 0, 0)], [1.5, JAB(16, 30, 9, 12)], [1.65, JAB(-2, -120, 0, 0)], [1.8, JAB(16, -10, 9, 12)], [2.5, JAB(10, 40, 6, 7)], [3, {}]];
  CASTS.flurry.bare = true;
  CASTS.viper = [[0, {}], [.6, JAB(-7, -140, -6, -6)], [1, JAB(-10, -175, -7, -10)], [1.35, JAB(18, 0, 10, 14)], [1.8, JAB(14, 0, 8, 10)], [2.5, JAB(9, 30, 4, 5)], [3, {}]];
  CASTS.viper.bare = true;
  CASTS.quake = [[0, {}], [.65, JAB(-2, -110, -4, -7)], [1, JAB(-3, -120, -5, -9)], [1.2, JAB(13, 70, 7, 11)], [2.4, JAB(12, 68, 6, 10)], [3, {}]];
  CASTS.quake.bare = true;
  CASTS.cannon = [[0, {}], [.65, JAB(-6, -15, -5, -6)], [1, JAB(-10, -10, -7, -9)], [1.15, JAB(20, 0, 8, 13)], [2.3, JAB(17, 0, 6, 10)], [3, {}]];
  CASTS.cannon.bare = true;
  CASTS.gale = [[0, {}], [.65, JAB(-7, -6, -6, -5)], [1, JAB(-11, 0, -9, -8)], [1.3, JAB(19, 0, 9, 13)], [2.4, JAB(16, 0, 7, 10)], [3, {}]];
  CASTS.gale.bare = true;
  CASTS.dive = [[0, {}], [.55, JAB(-3, -100, -4, -6)], [1, JAB(-2, -92, -3, -9)], [1.3, JAB(-1, -95, -2, -9)], [1.65, JAB(15, 40, 8, 12)], [2.45, JAB(13, 38, 6, 10)], [3, {}]];
  CASTS.dive.bare = true;
  CASTS.whirlballs = [[0, {}], [.7, JAB(-9, 180, -7, -5)], [1, JAB(-9, 180, -7, -6)], [1.25, JAB(14, 360, -4, 6)], [1.5, JAB(-9, 540, 8, -4)], [1.75, JAB(14, 720, -4, 6)], [2, JAB(-9, 900, 8, -4)], [2.4, JAB(13, 1080, 6, 8)], [3, {}]];
  CASTS.whirlballs.bare = true;
  CASTS.demonsmash = [[0, {}], [.7, JAB(-6, -100, -6, -6)], [1, JAB(-7, -122, -8, -8)], [1.35, JAB(13, 32, 8, 11)], [2.4, JAB(11, 30, 6, 9)], [3, {}]];
  CASTS.demonsmash.bare = true;
  CASTS.burstshell = [[0, {}], [.4, JAB(5, 0, 5, -1)], [1, JAB(5, 0, 5, -2)], [1.2, JAB(-5, -14, -2, -10)], [2.4, JAB(2, -6, 3, -5)], [3, {}]];
  CASTS.burstshell.bare = true;
  CASTS.tripleshell = [[0, {}], [.4, JAB(5, 0, 5, -1)], [1, JAB(4, 0, 5, -3)], [1.2, JAB(-8, -20, -4, -12)], [2.4, JAB(1, -8, 3, -6)], [3, {}]];
  CASTS.tripleshell.bare = true;
  CASTS.snipe = [[0, {}], [.3, JAB(6, 0, 6, -1)], [1, JAB(6, 0, 6, -2)], [1.12, JAB(-3, -10, 1, -8)], [2.4, JAB(3, -4, 4, -3)], [3, {}]];
  CASTS.snipe.bare = true;
  CASTS.thousand = [[0, {}], [.3, JAB(6, 0, 6, -1)], [1, JAB(5, 0, 6, -3)], [1.2, JAB(-7, -16, -3, -11)], [2.4, JAB(2, -6, 3, -5)], [3, {}]];
  CASTS.thousand.bare = true;
  CASTS.heatsweep = [[0, {}], [.7, JAB(-6, -105, -6, -5)], [1, JAB(-7, -118, -7, -6)], [1.4, JAB(14, -5, 8, 9)], [1.8, JAB(7, 78, 6, 10)], [2.4, JAB(6, 70, 5, 8)], [3, {}]];
  CASTS.heatsweep.bare = true;
  CASTS.heatpierce = [[0, {}], [.65, JAB(-8, -4, -7, -6)], [1, JAB(-12, 0, -10, -9)], [1.3, JAB(20, 0, 10, 14)], [2.4, JAB(17, 0, 8, 11)], [3, {}]];
  CASTS.heatpierce.bare = true;
  CASTS.kingthrust = [[0, {}], [.65, JAB(-8, -4, -7, -6)], [1, JAB(-12, 0, -10, -9)], [1.3, JAB(20, 0, 10, 14)], [2.4, JAB(17, 0, 8, 11)], [3, {}]];
  CASTS.kingthrust.bare = true;
  CASTS.abyss = [[0, {}], [.7, JAB(-6, -100, -6, -5)], [1, JAB(-6, -100, -6, -6)], [1.25, JAB(14, 360, -4, 6)], [1.5, JAB(-9, 540, 8, -4)], [1.75, JAB(14, 720, -4, 6)], [2, JAB(-9, 900, 8, -4)], [2.4, JAB(13, 1080, 6, 8)], [3, {}]];
  CASTS.abyss.bare = true;
  CASTS.tshot = [[0, {}], [.7, JAB(-9, 185, -6, -5)], [1, JAB(-11, 196, -8, -7)], [1.3, JAB(17, -4, 9, 12)], [2.4, JAB(14, 22, 6, 9)], [3, {}]];
  CASTS.tshot.bare = true;
  const HOIST = (x, ang, hop) => ({ r: [x, -5], ang, l: [x - 2, -4], lean: -3, hop, crouch: 2, wide: 8 });
  CASTS.leapsmash = [[0, {}], [.6, { r: [-6, 3], ang: 190, l: [-4, 4], lean: -2, crouch: 11, wide: 14 }], [1, { r: [-7, 2], ang: 205, l: [-5, 3], lean: -4, crouch: 13, wide: 15 }], [1.35, HOIST(-2, -110, 26)], [1.65, HOIST(0, -95, 34)], [1.86, HOIST(8, -40, 20)], [2, JAB(14, 45, 9, 13)], [2.6, JAB(12, 42, 7, 11)], [3, {}]];
  CASTS.leapsmash.bare = true;
  CASTS.serpent = [[0, {}], [.7, JAB(-8, 0, -10, -5)], [1, JAB(-10, 0, -11, -7)], [1.25, JAB(17, 0, 9, 13)], [2.45, JAB(15, 0, 8, 11)], [3, {}]];
  CASTS.serpent.bare = true;
  const SWUNGLOW = { r: [-4, 6], ang: 125, l: [-1, 6], lean: 2, crouch: 11, wide: 15 }, SWUNGHIGH = { r: [10, -4], ang: -68, l: [5, 0], lean: 5, crouch: 4, wide: 13 };
  CASTS.twinfang = [[0, {}], [.65, SWUNGLOW], [1, { ...SWUNGLOW, ang: 132, crouch: 13 }], [1.3, SWUNGHIGH], [1.55, SWUNGLOW], [1.82, SWUNGHIGH], [2.5, { ...SWUNGHIGH, ang: -60 }], [3, {}]];
  CASTS.twinfang.bare = true;
  const UPBACK = { r: [-3, -5], ang: -135, l: [-1, -2], lean: -3, crouch: 7, wide: 14 }, THROUGH = { r: [12, 2], ang: 40, l: [6, 3], lean: 10, crouch: 10, wide: 15 };
  CASTS.burnarc = [[0, {}], [.7, UPBACK], [1, { ...UPBACK, ang: -148, crouch: 9 }], [1.45, THROUGH], [2.45, { ...THROUGH, ang: 46 }], [3, {}]];
  CASTS.burnarc.bare = true;
  const WHIRLED = (ang) => ({ r: [4, -6], ang, l: [1, -4], lean: 0, crouch: 7, wide: 15 });
  CASTS.burnwhirl = [[0, {}], [.7, WHIRLED(-150)], [1, WHIRLED(-160)], [1.17, WHIRLED(0)], [1.33, WHIRLED(180)], [1.5, WHIRLED(360)], [1.67, WHIRLED(540)], [1.83, WHIRLED(720)], [2, WHIRLED(900)], [2.5, { r: [9, 1], ang: 920, l: [4, 3], lean: 2, crouch: 8, wide: 15 }], [3, {}]];
  CASTS.burnwhirl.bare = true;
  CASTS.torrent = [[0, {}], [.7, JAB(-8, 0, -10, -5)], [1, JAB(-10, 0, -11, -7)], [1.3, JAB(17, 0, 9, 13)], [2.45, JAB(15, 0, 8, 11)], [3, {}]];
  CASTS.torrent.bare = true;
  CASTS.sharkwave = [[0, {}], [.7, { r: [-8, 0], ang: 20, l: [-9, 1], lean: -5, crouch: 11, wide: 15 }], [1, { r: [-10, 0], ang: 24, l: [-10, 1], lean: -7, crouch: 13, wide: 16 }], [1.3, JAB(16, 18, 9, 13)], [2.5, JAB(15, 16, 8, 11)], [3, {}]];
  CASTS.sharkwave.bare = true;
  CASTS.ricochet = [[0, {}], [.5, JAB(5, 0, 6, -1)], [1, JAB(8, 0, 7, -1)], [1.15, JAB(1, -22, 0, -6)], [2.4, JAB(5, -6, 4, -2)], [3, {}]];
  CASTS.ricochet.bare = true;
  CASTS.weave = [[0, {}], [.6, JAB(3, 0, 3, -2)], [1, JAB(6, 0, 6, -1)], [1.2, JAB(8, 0, 8, -1)], [1.6, JAB(3, -14, 1, -5)], [2.4, JAB(5, -6, 4, -2)], [3, {}]];
  CASTS.weave.bare = true;
  CASTS.onicrush = [[0, {}], [.35, JAB(0, -95, 3, -4)], [1, JAB(-3, -120, 6, -8)], [1.3, JAB(13, 35, 8, 13)], [2.5, JAB(12, 32, 7, 12)], [3, {}]];
  CASTS.onicrush.bare = true;
  const GALE = ENERGY.palette(['#24405c', '#44709a', '#74a4c8', '#b0d8ee', '#e4f6ff', '#ffffff']);
  // one thrust of the storm: a stab that never thins to nothing at the root, so every one stays joined to the knot
  function jab(x, y, a, len, h, heat) { for (let d = 0; d <= len; d += 3) { const u = d / len, r = max(min(4.5, h), h * (u < .7 ? (u / .7) ** 1.4 : (max(0, 1 - u) / .3) ** .8)); if (r >= 2 && (u < .96 || r < 5)) blob(x + cos(a) * d, y + sin(a) * d, max(3, r), max(3, r), heat * (.45 + .6 * min(1, u * 1.6)), .5); } }
  // one fan of force, every thrust rooted in the same knot at his hands
  function gale(g, e, cam) {
    const M = PIPE.pipestorm, q = e.q, [hx, hy] = casting(q, 'pipestorm') ? (({ hx, hy }) => [hx, hy])(club(q, CASTS.pipestorm)) : [q.x, q.y - HIP];
    const rx = hx + cos(e.a) * 22, ry = hy + sin(e.a) * 22;
    const grow = out(ramp(e.t, 0, .08)), end = .03 + (M.hits - 1) * M.gap, fade = 1 - ramp(e.t, end + .1, e.dur), big = ramp(e.t, end - .02, end + .04), f = floor(e.t * 24);
    if (fade <= .03 || !field(cam, hx - 190, hy - 160, hx + 190, hy + 160, e.t)) return;
    for (let i = 0; i < 9; i++) { const a = e.a + (i - 4) * .09 * (1 - .5 * big) + (rnd(f * 13 + i) - .5) * .07, len = (78 + 62 * rnd(f * 7 + i * 3)) * grow * (.55 + .45 * fade); jab(rx, ry, a, len, 7 * fade, .45 + .6 * fade); }
    if (big > 0) jab(rx, ry, e.a, (M.far + 12) * out(big), 17 * fade, .5 + .65 * fade);
    blob(rx + cos(e.a) * 4, ry + sin(e.a) * 4, 10 * fade, 11 * fade, 1.05, .8); paint(g, GALE);
  }
  DRAW.pipestormcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, PIPE.pipestorm.wu); if (!casting(q, 'pipestorm') || u < .3) return;
      const C = club(q, CASTS.pipestorm), x = C.hx + cos(q.face) * 30, y = C.hy + sin(q.face) * 30;
      if (field(camOf(g), x - 40, y - 30, x + 40, y + 30, e.t)) { blob(x, y, 24 * u, 10 * u, .95, .6); paint(g, GALE); }
    },
  };
  // whole under the pirate so the pipe lies on top of it, and again over everything only past the end of the pipe
  DRAW.pipestorm = {
    ground(g, e) { gale(g, e, camOf(g)); },
    over(g, e) { const q = e.q, C = casting(q, 'pipestorm') ? club(q, CASTS.pipestorm) : { hx: q.x, hy: q.y - HIP }; beyond(g, C.hx, C.hy, e.a, () => gale(g, e, e.cam)); },
  };

  DRAW.pipegalecharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, PIPE.pipegale.wu); if (!casting(q, 'pipegale') || u < .3) return;
      // the air is drawn in round the pipe as he winds up
      const C = club(q, CASTS.pipegale), x = C.hx + C.dx * 14, y = C.hy + C.dy * 14;
      if (field(camOf(g), x - 50, y - 50, x + 50, y + 50, e.t)) { for (let i = 0; i <= 60; i++) { const t = i / 60, a = e.t * 22 + t * 4.6, r = 10 + 22 * t * u; blob(x + cos(a) * r, y + sin(a) * r * .7, 1.5 + 4 * (1 - t) * u, 1.5 + 4 * (1 - t) * u, .55 + .4 * (1 - t), .6); } paint(g, GALE); }
    },
  };
  // one crescent of wind, tied back to the swing by three streaks of the same air
  function crescent(g, e, cam) {
    const M = PIPE.pipegale, q = e.q, c = cos(e.a), s = sin(e.a), [hx, hy] = casting(q, 'pipegale') ? (({ hx, hy }) => [hx, hy])(club(q, CASTS.pipegale)) : [q.x, q.y - HIP];
    const u = ramp(e.t, 0, M.act), front = galeFront(e.d, u), k = .45 + .55 * min(1, u * 1.4), fade = 1 - ramp(e.t, M.act + .04, e.dur), x0 = e.x, y0 = e.y - HIP;
    if (fade <= .03 || !field(cam, min(x0, x0 + c * e.d) - 130, min(y0, y0 + s * e.d) - 130, max(x0, x0 + c * e.d) + 130, max(y0, y0 + s * e.d) + 130, e.t)) return;
    const at = (along, side) => [x0 + c * along - s * side, y0 + s * along + c * side];
    for (let i = 0; i <= 90; i++) { const a = -1.45 + 2.9 * i / 90, r = max(0, sin(i / 90 * PI)), h = (3 + 16 * r) * k * fade; const [x, y] = at(front - 90 * k + cos(a) * 90 * k, sin(a) * 90 * k); if (h >= 1.6) blob(x, y, h, h, (.4 + .75 * r) * (.5 + .5 * fade), .8); }
    const sx = hx + c * 22, sy = hy + s * 22;
    // the streaks let go of the pipe and follow the crescent in
    const tail = out(ramp(e.t, .2, M.act + .3));
    for (const [side, w] of [[-34, 6], [0, 9], [34, 6]]) { const [bx, by] = at(front - (side ? 24 : 6) * k, side * k); for (let i = 0; i <= 56; i++) { const t = tail + (1 - tail) * i / 56, r = max(2.5, (w * t + 2) * fade * (1 - .4 * tail)); blob(sx + (bx - sx) * t, sy + (by - sy) * t, r, r * .8, (.5 + .35 * t) * fade, .7); } }
    paint(g, GALE);
  }
  DRAW.pipegale = {
    ground(g, e) { crescent(g, e, camOf(g)); },
    over(g, e) { const q = e.q; around(g, q, e.cam, () => beyond(g, q.x, q.y - HIP, e.a, () => crescent(g, e, e.cam))); },
  };

  const BLOSSOM = ENERGY.palette(['#3a0a30', '#7a1c64', '#c0409c', '#f078c8', '#ffc4ec', '#ffffff']);
  // the thrust and its two coils, len long from the rings of the staff; the coils never leave the core at either end
  function spiral(g, cam, x, y, a, len, fat, turn, t) {
    const c = cos(a), s = sin(a), at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    if (len < 14 || fat < .06 || !field(cam, x - len - 50, y - len - 50, x + len + 50, y + len + 50, t)) return;
    for (let d = 0; d <= len; d += 3) { const u = d / len, r = max(3, 15 * (u < .7 ? (u / .7) ** .8 : (max(0, 1 - u) / .3))) * fat; if (r >= 1.8) { const [px, py] = at(d, 0); blob(px, py, r, r, .5 + .7 * u, .6); } }
    for (const ph of [0, PI]) for (let d = 0; d <= len; d += 3) { const u = d / len, [px, py] = at(d, sin(d * .075 - turn + ph) * 30 * sin(u * PI) * min(1, fat + .3)), r = 4.5 * min(1, fat + .2); blob(px, py, r, r, .75, .7); }
    paint(g, BLOSSOM);
  }
  const ringsOf = (q, id, a) => { const C = casting(q, id) ? club(q, CASTS[id]) : { hx: q.x, hy: q.y - HIP }; return [C.hx + cos(a) * 24, C.hy + sin(a) * 24]; };
  DRAW.kspiralcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, KUMA.kspiral.wu); if (!casting(q, 'kspiral') || u < .25) return;
      // the power winds in round the rings
      const [x, y] = ringsOf(q, 'kspiral', q.face);
      if (field(camOf(g), x - 40, y - 40, x + 40, y + 40, e.t)) { for (let i = 0; i <= 50; i++) { const t = i / 50, a = e.t * 24 + t * 7, r = 4 + 20 * t; blob(x + cos(a) * r, y + sin(a) * r * .7, 1.5 + 3 * (1 - t) * u, 1.5 + 3 * (1 - t) * u, .5 + .45 * (1 - t), .6); } paint(g, BLOSSOM); }
    },
  };
  function thrusting(g, e, cam) {
    const M = KUMA.kspiral, [x, y] = ringsOf(e.q, 'kspiral', e.a), grow = out(ramp(e.t, 0, .09)), gone = ramp(e.t, M.act + .05, e.dur), slide = 50 * out(gone);
    // it runs on a little as it thins away
    spiral(g, cam, x + cos(e.a) * slide, y + sin(e.a) * slide, e.a, max(0, e.d - 24) * grow, 1 - gone, e.t * 30, e.t);
  }
  // whole under the pirate so the staff lies on top of it, and again over everything only past the rings
  DRAW.kspiral = {
    ground(g, e) { thrusting(g, e, camOf(g)); },
    over(g, e) { const q = e.q; around(g, q, e.cam, () => beyond(g, q.x, q.y - HIP, e.a, () => thrusting(g, e, e.cam))); },
  };

  const BELL = ENERGY.palette(['#4a2a04', '#8a5a0c', '#d09a1c', '#ffcc3c', '#ffeaa0', '#ffffff']);
  DRAW.kchimecharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, KUMA.kchime.wu); if (!casting(q, 'kchime') || u < .25) return;
      // small rings of sound ripple off the shaken staff
      const C = club(q, CASTS.kchime), x = C.hx + C.dx * 24, y = C.hy + C.dy * 24;
      if (field(camOf(g), x - 50, y - 40, x + 50, y + 40, e.t)) { for (let n = 0; n < 2; n++) { const v = (e.t * 4 + n * .5) % 1, R = 8 + 30 * v; for (let i = 0; i <= 50; i++) { const a = i / 50 * TAU, r = max(1.6, 3.4 * (1 - v) * u + 1); blob(x + cos(a) * R, y + sin(a) * R * .7, r, r, .55 + .35 * (1 - v), .7); } } paint(g, BELL); }
    },
  };
  // four waves, one inside the next, strung on the beam of sound that leaves the rings
  function chime(g, e, cam) {
    const M = KUMA.kchime, c = cos(e.a), s = sin(e.a), [hx, hy] = ringsOf(e.q, 'kchime', e.a), x0 = e.x + c * 16, y0 = e.y - HIP + s * 16;
    const fade = 1 - ramp(e.t, M.act + .06, e.dur); if (fade <= .03 || !field(cam, x0 - 250, y0 - 220, x0 + 250, y0 + 220, e.t)) return;
    let lead = 0;
    for (let n = 0; n < 4; n++) {
      const t = e.t - n * .09; if (t < 0) continue; const R = chimeFront(ramp(t, 0, M.act)) - 6 * n, th = (13 - n * 2) * fade * min(1, t / .07 + .3); lead = max(lead, R);
      for (let i = 0; i <= 80; i++) { const v = i / 80, an = -M.arc + 2 * M.arc * v, k = sin(v * PI), r = th * (.3 + .7 * k); if (r >= 1.6) { const u = cos(an) * R, w = sin(an) * R * .62; blob(x0 + c * u - s * w, y0 + s * u + c * w, r, r, (.45 + .65 * k) * (.55 + .45 * fade), .8); } }
    }
    // the beam lets go of the staff and follows the waves out
    const tail = out(ramp(e.t, .25, M.act + .3)), bx = x0 + c * (lead - 4), by = y0 + s * (lead - 4);
    for (let i = 0; i <= 60; i++) { const v = tail + (1 - tail) * i / 60, r = max(2.4, 6.5 * (1 - .5 * v) * fade); blob(hx + (bx - hx) * v, hy + (by - hy) * v, r, r * .85, .85 * fade, .7); }
    paint(g, BELL);
  }
  DRAW.kchime = {
    ground(g, e) { chime(g, e, camOf(g)); },
    over(g, e) { const q = e.q; around(g, q, e.cam, () => beyond(g, q.x, q.y - HIP, e.a, () => chime(g, e, e.cam))); },
  };

  const DEMON = ENERGY.palette(['#05010a', '#170a26', '#34145a', '#6a2cae', '#b884f0', '#f4e4ff']);
  const demonBolts = (g, L) => lightning(g, L, ['#3c0c70', '#8a3cd0', '#0c0414']);
  DRAW.onisweepcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, ONI.onisweep.wu); if (!casting(q, 'onisweep') || u < .2) return;
      // the Haki runs up the pole and boils off it
      const C = club(q, CASTS.onisweep);
      if (field(camOf(g), C.hx - 60, C.hy - 60, C.hx + 60, C.hy + 60, e.t)) { for (let d = -12; d <= 44; d += 4) { const r = (3 + 5 * u) * (.7 + .5 * rnd(floor(e.t * 16) + d)); blob(C.hx + C.dx * d, C.hy + C.dy * d - 2, r, r, .5 + .3 * u, 1); } paint(g, DEMON); }
    },
  };
  // one black crescent: the head of it runs round with the pole and the tail is eaten up behind
  function demon(g, e, cam) {
    const M = ONI.onisweep, q = e.q, cx = e.x + cos(e.a) * 12, cy = e.y - 10 + sin(e.a) * 8, head = out(ramp(e.t, 0, M.act)), tail = ramp(e.t, M.act * .7, M.act + .4), fade = 1 - ramp(e.t, M.act + .12, e.dur);
    if (fade <= .03 || head - tail < .03 || !field(cam, cx - 190, cy - 150, cx + 190, cy + 150, e.t)) return;
    const at = (v, R) => { const a = e.a + M.from + (M.to - M.from) * v; return [cx + cos(a) * R, cy + sin(a) * R * .7]; }, L = [];
    for (let i = 0; i <= 120; i++) { const v = tail + (head - tail) * i / 120, k = i / 120, th = (3 + 23 * sin(PI * min(1, k * .86 + .02))) * (.45 + .55 * fade); const [x, y] = at(v, 112); blob(x, y, th, th, (.35 + .75 * k) * (.55 + .45 * fade), .8); }
    paint(g, DEMON);
    const f = floor(e.t * 16);
    for (let i = 0; i < 6; i++) { const v = tail + (head - tail) * (.12 + i * .16), [x, y] = at(v, 114), [x1, y1] = at(v + .06, 140 + 24 * rnd(f * 7 + i)); tree(L, x, y, x1, y1, f * 31 + i * 17, 3 * fade, 2); }
    demonBolts(g, L);
  }
  DRAW.onisweep = {
    ground(g, e) { demon(g, e, camOf(g)); },
    over(g, e) { around(g, e.q, e.cam, () => demon(g, e, e.cam)); },
  };

  DRAW.onicrushcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, wu = ONI.onicrush.wu, u = ramp(e.t, 0, wu); if (!casting(q, 'onicrush') || u < .15) return;
      // the Haki boils off the raised pole
      const C = club(q, CASTS.onicrush), f = floor(e.t * 16);
      if (field(camOf(g), C.hx - 70, C.hy - 80, C.hx + 70, C.hy + 60, e.t)) { for (let d = -12; d <= 46; d += 4) { const r = (3 + 8 * u) * (.7 + .5 * rnd(f + d)); blob(C.hx + C.dx * d, C.hy + C.dy * d - 3 * u, r, r, .45 + .45 * u, 1); } paint(g, DEMON); }
    },
  };
  // the weight of the blow: a column that falls, thickening as it comes, into one burst on the ground
  DRAW.onicrush = {
    dim: (e) => .32 * (1 - ramp(e.t, .45, .9)),
    over(g, e) {
      const { x, y } = e, f = floor(e.t * 14), fall = ramp(e.t, 0, .08), grow = out(ramp(e.t, .05, .14)), die = ramp(e.t, .36, .82), life = 1 - ramp(e.t, .55, .96); if (life <= 0) return;
      const top = y - 210, low = top + (y - top) * fall, L = [];
      around(g, e.q, e.cam, () => {
        if (life > .05 && field(e.cam, x - 140, top - 10, x + 140, y + 70, e.t)) {
          for (let h = top; h <= low; h += 3) { const u = (h - top) / 210, r = (3 + 32 * u ** 1.6) * (1 - die); if (r > 1.6) blob(x, h, r, 8, .3 + .7 * u, .8); }
          if (fall >= 1) {
            blob(x, y, 68 * grow * (1 - die * .55), 29 * grow * (1 - die * .55), 1.15 * (1 - die * .45), 1);
            const R = 40 + 76 * out(ramp(e.t, .08, .4)); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = max(1.6, 6.5 * life); blob(x + cos(a) * R, y + sin(a) * R * .45, r, r * .7, .75 * life, .7); }
          }
          paint(g, DEMON);
        }
        if (fall >= 1) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + .2, r = 56 + 58 * out(ramp(e.t, .08, .34)); tree(L, x, y, x + cos(a) * r, y + sin(a) * r * .46, (e.t < .36 ? 23 : 23 + f * 19) + i * 23, 4 * life, 2); }
        demonBolts(g, L);
      });
      if (!e.calm && e.t >= .08 && e.t < .17) { g.fillStyle = `rgba(190,140,255,${.24 * (1 - (e.t - .08) / .09)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  const BLAST = ENERGY.palette(['#2a0a04', '#7a1c08', '#c84a0c', '#ff8a1c', '#ffd040', '#fff8d0']);
  // one explosion: a ball with tongues torn out of it
  function boom(x, y, R, n, seed, heat) {
    if (R < 3) return; blob(x, y, R, R * .8, 1.25 * heat, 1);
    for (let i = 0; i < n; i++) { const a = i / n * TAU + seed, l = R * (1.25 + .55 * ((i * 7 + seed * 3) % 3) / 3); for (let d = .4; d <= 1; d += .1) blob(x + cos(a) * l * d, y + sin(a) * l * d * .8, R * .34 * (1.1 - d) + 1.5, R * .3 * (1.1 - d) + 1.5, (1.05 - .5 * d) * heat, .7); }
  }
  // the ring the spear head burns, and the six charges along it
  function wheel(g, e, cam) {
    const M = KRIEG.blastwheel, cx = e.x + cos(e.a) * 4, cy = e.y - 8, u = ramp(e.t, 0, M.act), after = ramp(e.t, M.act, e.dur), fade = 1 - ramp(e.t, M.act + .25, e.dur);
    if (fade <= .03 || !field(cam, cx - 190, cy - 140, cx + 190, cy + 140, e.t)) return;
    const from = e.a + PI, spread = 1 + .14 * out(after), at = (a) => [cx + cos(a) * 96 * spread, cy + sin(a) * 56 * spread], f = floor(e.t * 18);
    for (let i = 0; i <= 130 * u; i++) { const a = from + i / 130 * TAU, k = u < 1 ? .45 + .55 * (i / 130) / u : 1, [x, y] = at(a), w = (10 + 4 * sin(a * 8 + f)) * k * fade; if (w > 1.6) blob(x, y, w, w * .8, (.5 + .45 * k) * (.55 + .45 * fade), .8); }
    for (let i = 0; i < 6; i++) {
      const at0 = (i + .5) / 6, t = e.t - at0 * M.act; if (t < 0) continue;
      const [x, y] = at(from + at0 * TAU), R = (12 + 16 * out(ramp(t, 0, .1))) * (1 - ramp(t, .2, .55)); boom(x, y - 4 * ramp(t, 0, .4), R, 7, i, 1 - .35 * ramp(t, .12, .5));
    }
    if (u < 1) { const [x, y] = at(from + u * TAU); boom(x, y, 17, 6, f, 1); }
    paint(g, BLAST);
  }
  DRAW.blastwheelcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, KRIEG.blastwheel.wu); if (!casting(q, 'blastwheel') || u < .25) return;
      // the charge in the head catches light
      const C = club(q, CASTS.blastwheel), x = C.hx + C.dx * 30, y = C.hy + C.dy * 30;
      if (field(camOf(g), x - 40, y - 40, x + 40, y + 40, e.t)) { boom(x, y, 5 + 9 * u, 6, floor(e.t * 14), .9); paint(g, BLAST); }
    },
  };
  DRAW.blastwheel = {
    ground(g, e) { wheel(g, e, camOf(g)); },
    over(g, e) {
      around(g, e.q, e.cam, () => wheel(g, e, e.cam));
      if (!e.calm && e.t < .07) { g.fillStyle = `rgba(255,190,90,${.16 * (1 - e.t / .07)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  DRAW.pointblankcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, KRIEG.pointblank.wu); if (!casting(q, 'pointblank') || u < .2) return;
      // the charge hisses and swells before the thrust
      const C = club(q, CASTS.pointblank), x = C.hx + C.dx * 30, y = C.hy + C.dy * 30;
      if (field(camOf(g), x - 50, y - 50, x + 50, y + 50, e.t)) { boom(x, y, 4 + 14 * u, 8, floor(e.t * 16), .75 + .25 * u); paint(g, BLAST); }
    },
  };
  // the thrust leaves a tongue of fire behind it and ends in one great explosion that rolls up and burns out
  function bursting(g, e, cam) {
    const c = cos(e.a), s = sin(e.a), x0 = e.x + c * 34, y0 = e.y - HIP + s * 34, far = max(8, e.d - 34), t = e.t - .08; if (t < 0) return;
    const grow = out(ramp(t, 0, .1)), die = ramp(t, .34, .9), bx = x0 + c * far, by = y0 + s * far - 16 * ramp(t, .1, .8), R = 54 * grow * (1 - die);
    if (die >= .98 || !field(cam, min(x0, bx) - 130, min(y0, by) - 130, max(x0, bx) + 130, max(y0, by) + 130, e.t)) return;
    const tail = out(ramp(t, .12, .4)), lead = far * out(ramp(t, 0, .06));
    for (let d = far * tail; d <= lead; d += 3) { const u = d / far, r = (2 + 12 * u) * (1 - die); if (r > 1.6) blob(x0 + c * d, y0 + s * d, r, r * .75, .45 + .6 * u, .7); }
    if (lead >= far) {
      boom(bx, by, R, 13, floor(t * 12) * .7 + .3, 1 - .4 * die);
      // smaller bursts break out of the sides of it a beat later
      for (let i = 0; i < 4; i++) { const v = t - .08 - i * .045; if (v < 0) continue; const a = e.a + [-1.3, 1.25, -.35, .45][i], l = 46 + 18 * ramp(v, 0, .4); boom(bx + cos(a) * l, by + sin(a) * l * .8, 22 * out(ramp(v, 0, .08)) * (1 - ramp(v, .16, .5)), 8, i * 2, 1); }
    }
    paint(g, BLAST);
  }
  DRAW.pointblank = {
    dim: (e) => .25 * (1 - ramp(e.t, .4, .9)),
    ground(g, e) { bursting(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q; around(g, q, e.cam, () => beyond(g, e.x, e.y - HIP, e.a, () => bursting(g, e, e.cam)));
      if (!e.calm && e.t >= .08 && e.t < .17) { g.fillStyle = `rgba(255,210,120,${.28 * (1 - (e.t - .08) / .09)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  const DEEP = ENERGY.palette(['#061c3a', '#0c4274', '#1478b4', '#34b4dc', '#a0ecf4', '#ffffff']);
  // three arms of water wound round an inner ring, turning, opening out as they go and thinning away
  function whirl(g, e, cam) {
    const M = FUKA.maelstrom, cx = e.x, cy = e.y - 4, u = ramp(e.t, 0, M.act), R = whirlReach(u), after = ramp(e.t, M.act, e.dur), fade = 1 - ramp(e.t, M.act + .15, e.dur), spin = e.t * 11, wide = 1 + .1 * out(after);
    if (fade <= .03 || !field(cam, cx - 180, cy - 130, cx + 180, cy + 130, e.t)) return;
    for (let arm = 0; arm < 3; arm++) for (let i = 0; i <= 90; i++) {
      const d = i / 90, a = arm / 3 * TAU + d * 3.6 - spin, r = (30 + (R - 30) * d) * wide, w = (15 - 10 * d) * fade * min(1, e.t / .08 + .3);
      if (w > 1.5) blob(cx + cos(a) * r, cy + sin(a) * r * .55, w, w * .8, (1.1 - .55 * d) * (.55 + .45 * fade), .8);
    }
    for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = 58 * min(1, R / 60) * wide, w = (6 + 2.5 * sin(a * 3 + spin * 2)) * fade; if (w > 1.5) blob(cx + cos(a) * r, cy + sin(a) * r * .55, w * 1.3, w, .85 * (.55 + .45 * fade), .8); }
    paint(g, DEEP);
    // spray thrown off the rim
    g.fillStyle = '#c8f4fa'; for (let i = 0; i < 22; i++) { const v = (e.t * 2.2 + rnd(9100 + i)) % 1, a = rnd(9200 + i) * TAU - spin * .5, r = (R * .75 + 40 * v) * wide, x = cx + cos(a) * r, y = cy + sin(a) * r * .55 - 26 * sin(v * PI); if (v < fade && e.t > .1) g.fillRect(2 * floor(x / 2), 2 * floor(y / 2), v < .5 ? 4 : 2, v < .5 ? 4 : 2); }
  }
  DRAW.maelstromcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, u = ramp(e.t, 0, FUKA.maelstrom.wu); if (!casting(q, 'maelstrom') || u < .2) return;
      // water is drawn in to his feet
      const x = q.x, y = q.y - 4;
      if (field(camOf(g), x - 80, y - 60, x + 80, y + 60, e.t)) { for (let arm = 0; arm < 3; arm++) for (let i = 0; i <= 30; i++) { const d = i / 30, a = arm / 3 * TAU + d * 3 - e.t * 14, r = 18 + 44 * d * (1.3 - .5 * u), w = (2 + 5 * (1 - d)) * u; if (w > 1.5) blob(x + cos(a) * r, y + sin(a) * r * .55, w, w * .8, .5 + .5 * (1 - d), .7); } paint(g, DEEP); }
    },
  };
  DRAW.maelstrom = {
    ground(g, e) { whirl(g, e, camOf(g)); },
    over(g, e) {
      // the near half of the water passes in front of anyone standing in it, never over him
      around(g, e.q, e.cam, () => { g.beginPath(); g.rect(e.cam[0] - 40, e.y - 2, 1400, 900); g.clip(); whirl(g, e, e.cam); });
    },
  };

  DRAW.seafallcharge = {
    over() {},
    ground(g, e) {
      const q = e.q, wu = FUKA.seafall.wu, u = ramp(e.t, 0, wu); if (!casting(q, 'seafall') || u < .2) return;
      // a thread of water climbs from the prongs into the sky, and the ground ahead darkens with it
      const C = club(q, CASTS.seafall), x = C.hx + C.dx * 34, y = C.hy + C.dy * 34, up = out(ramp(u, .55, .95)), M = FUKA.seafall, tx = q.x + cos(q.face) * M.far, ty = q.y + sin(q.face) * M.far;
      if (field(camOf(g), min(x, tx) - 90, y - 240, max(x, tx) + 90, max(y, ty) + 60, e.t)) {
        for (let i = 0; i <= 40; i++) { const a = e.t * 20 + i * .32, r = 3 + 15 * i / 40; blob(x + cos(a) * r, y + sin(a) * r * .7, 1.5 + 3.5 * (1 - i / 40) * u, 1.5 + 3.5 * (1 - i / 40) * u, .55 + .4 * (1 - i / 40), .6); }
        for (let h = 0; h <= 220 * up; h += 4) blob(x + 5 * sin(h * .09 - e.t * 26), y - h, 4.5, 6, .7, .8);
        for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; blob(tx + cos(a) * 62 * u, ty + sin(a) * 28 * u, 4 * u, 3 * u, .55 * u, .7); }
        paint(g, DEEP);
      }
    },
  };
  // the sea comes down: a column from above into a pool, a ring running out, and arcs of spray thrown off it
  function falling(g, e, cam) {
      const { x, y } = e, fall = ramp(e.t, 0, .1), grow = out(ramp(e.t, .08, .18)), die = ramp(e.t, .46, .95), life = 1 - ramp(e.t, .7, 1.1); if (life <= 0) return;
      const top = y - 240, low = top + (y - top) * fall, head = top + (y - top) * ramp(e.t, .4, .7);
        if (field(cam, x - 150, top - 10, x + 150, y + 75, e.t)) {
          // the column drains from the top down once it has landed
          for (let h = max(top, head); h <= low; h += 3) blob(x + 7 * sin(h * .05 - e.t * 30), h, (22 + 7 * sin(h * .11 - e.t * 40)) * (1 - .6 * die), 8, .8, .9);
          if (fall >= 1) {
            blob(x, y, 66 * grow * (1 - die * .5), 26 * grow * (1 - die * .5), 1.15 * (1 - die * .5), 1);
            const R = 40 + 72 * out(ramp(e.t, .1, .5)); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, r = 7.5 * life; if (r > 1.6) blob(x + cos(a) * R, y + sin(a) * R * .43, r, r * .7, .85 * life, .8); }
            const fly = out(ramp(e.t, .1, .42)), tail = ramp(e.t, .35, .75);
            for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; for (let v = tail; v <= fly; v += .05) { const r = (7 * (1 - v) + 2) * life; if (r > 1.6) blob(x + cos(a) * (28 + 80 * v), y + sin(a) * (13 + 34 * v) - 46 * sin(v * PI), r, r, .95 * life, .8); } }
          }
          paint(g, DEEP);
        }
        g.fillStyle = '#e8fcff'; if (fall >= 1) for (let i = 0; i < 30; i++) { const v = ramp(e.t, .1, .6 + .3 * rnd(9400 + i)), a = rnd(9500 + i) * TAU, r = 30 + 110 * v, px = x + cos(a) * r, py = y + sin(a) * r * .45 - (30 + 50 * rnd(9600 + i)) * sin(v * PI); if (v < 1) g.fillRect(2 * floor(px / 2), 2 * floor(py / 2), v < .5 ? 4 : 2, v < .5 ? 4 : 2); }
  }
  // painted whole under him, so the trident lies on top of it, and again over everything only past the prongs
  DRAW.seafall = {
    dim: (e) => .26 * (1 - ramp(e.t, .5, 1.0)),
    ground(g, e) { if (e.t < 1.1) falling(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q, x = e.x - cos(e.a) * FUKA.seafall.far, y = e.y - sin(e.a) * FUKA.seafall.far;
      around(g, q, e.cam, () => beyond(g, x, y - HIP, e.a, () => falling(g, e, e.cam)));
      if (!e.calm && e.t >= .1 && e.t < .19) { g.fillStyle = `rgba(190,240,255,${.22 * (1 - (e.t - .1) / .09)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  const POWDER = ENERGY.palette(['#3a1c04', '#8a480c', '#d8881c', '#ffc040', '#ffeaa8', '#ffffff']);
  const muzzle = (q, id, a) => { const C = casting(q, id) ? club(q, CASTS[id]) : { hx: q.x, hy: q.y - HIP }; return [C.hx + cos(a) * 26, C.hy + sin(a) * 26]; };
  // one streak of burning powder, thin at the root and pointed at the end
  function streak(x, y, a, from, len, w, heat) { for (let d = from; d <= len; d += 3) { const u = (d - from) / max(1, len - from), r = max(1.6, w * (u < .85 ? .25 + .75 * u : (1 - u) / .15)); blob(x + cos(a) * d, y + sin(a) * d, r, r * .8, (.45 + .65 * u) * heat, .6); } }
  DRAW.longshotcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BECK.longshot.wu); if (!casting(q, 'longshot') || u < .35) return;
      // a glint gathers at the muzzle
      const [x, y] = muzzle(q, 'longshot', q.face), r = 2 + 6 * u * (.8 + .2 * sin(e.t * 40));
      around(g, q, e.cam, () => { if (field(e.cam, x - 30, y - 30, x + 30, y + 30, e.t)) { blob(x, y, r, r, 1.15, .7); streak(x, y, -PI / 2, 0, r * 2.4, 2.5, 1); streak(x, y, PI / 2, 0, r * 2.4, 2.5, 1); paint(g, POWDER); } });
    },
  };
  // the shot: a flash at the muzzle, a lance of fire down the line, and rings of air torn open where it passed
  DRAW.longshot = {
    over(g, e) {
      const [mx, my] = muzzle(e.q, 'longshot', e.a), c = cos(e.a), s = sin(e.a), far = max(10, e.d - 30), lead = far * out(ramp(e.t, 0, .06)), gone = ramp(e.t, .1, .42), fade = 1 - ramp(e.t, .25, .45); if (e.t > .45) return;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(mx, mx + c * far) - 80, min(my, my + s * far) - 80, max(mx, mx + c * far) + 80, max(my, my + s * far) + 80, e.t)) return;
        const flash = 17 * (1 - ramp(e.t, .04, .24));
        if (flash > 2) { blob(mx + c * 6, my + s * 6, flash, flash * .8, 1.2, .8); for (const a of [-1.2, -.6, .6, 1.2]) streak(mx + c * 4, my + s * 4, e.a + a, 0, flash * 2.2, flash * .3, 1); }
        streak(mx, my, e.a, 0, lead, 13 * (1 - .72 * gone), .65 + .35 * fade); // the lance stays whole while the rings hang on it
        for (let n = 0; n < 3; n++) {
          const at = 50 + n * (far - 70) / 2.6, t = e.t - .06 * (at / far); if (at > lead || t < 0) continue;
          const R = (18 - n * 3) + 24 * out(ramp(t, 0, .25)), w = 4.5 * (1 - ramp(t, .1, .36)); if (w < 1.6) continue;
          for (let i = 0; i <= 44; i++) { const a = i / 44 * TAU, u = cos(a) * R * .34, v = sin(a) * R; blob(mx + c * at + c * u - s * v, my + s * at + s * u + c * v, w, w, .8, .7); }
        }
        paint(g, POWDER);
      });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(255,224,150,${.18 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  DRAW.volleycharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BECK.volley.wu); if (!casting(q, 'volley') || u < .4) return;
      const [x, y] = muzzle(q, 'volley', q.face), r = 2 + 7 * u * (.8 + .2 * sin(e.t * 46));
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, r, r, 1.15, .7); for (const a of [-.9, 0, .9]) streak(x, y, q.face + a, 0, r * 2.2, 2.4, 1); paint(g, POWDER); } });
    },
  };
  DRAW.volley = {
    over(g, e) {
      const M = BECK.volley, [mx, my] = muzzle(e.q, 'volley', e.a), grow = out(ramp(e.t, 0, .07)), gone = ramp(e.t, .12, .46); if (e.t > .48) return;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, mx - 260, my - 190, mx + 260, my + 190, e.t)) return;
        const flash = 20 * (1 - ramp(e.t, .05, .3));
        if (flash > 2) { blob(mx + cos(e.a) * 7, my + sin(e.a) * 7, flash, flash * .8, 1.2, .8); for (const a of [-1.3, -.8, .8, 1.3]) streak(mx, my, e.a + a, 0, flash * 2.3, flash * .3, 1); }
        for (let i = 0; i < 5; i++) streak(mx, my, e.a + M.fan[i], 0, max(10, e.d[i] - 28) * grow, 8.5 * (1 - .75 * gone), 1 - .35 * gone);
        paint(g, POWDER);
      });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(255,224,150,${.2 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };

  const IZORED = ENERGY.palette(['#3a0818', '#8a1c34', '#d03c58', '#ff7080', '#ffc0c8', '#ffffff']);
  DRAW.ricochetcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, IZO.ricochet.wu); if (!casting(q, 'ricochet') || u < .4) return;
      const [x, y] = muzzle(q, 'ricochet', q.face), r = 2 + 4.5 * u * (.8 + .2 * sin(e.t * 46));
      around(g, q, e.cam, () => { if (field(e.cam, x - 26, y - 26, x + 26, y + 26, e.t)) { blob(x, y, r, r, 1.15, .7); streak(x, y, q.face - PI / 2, 0, r * 2.4, 2, 1); streak(x, y, q.face + PI / 2, 0, r * 2.4, 2, 1); paint(g, IZORED); } });
    },
  };
  // the trail of the ball, one unbroken line from the muzzle round every one it struck, a star at each turn
  DRAW.ricochet = {
    over(g, e) {
      const [mx, my] = muzzle(e.q, 'ricochet', e.a), road = [[mx, my], ...e.pts.slice(1).map(([x, y]) => [x, y - HIP])], gone = ramp(e.t, .3, .68), STEP = .06; if (gone >= .98) return;
      const xs = road.map((v) => v[0]), ys = road.map((v) => v[1]);
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(...xs) - 60, min(...ys) - 60, max(...xs) + 60, max(...ys) + 60, e.t)) return;
        for (let i = 1; i < road.length; i++) {
          const u = ramp(e.t, (i - 1) * STEP, i * STEP); if (u <= 0) break;
          const [ax, ay] = road[i - 1], [bx, by] = road[i], len = hypot(bx - ax, by - ay), w = 5.5 * (1 - .7 * gone);
          for (let d = 0; d <= len * u; d += 3) blob(ax + (bx - ax) * d / max(1, len), ay + (by - ay) * d / max(1, len), w, w * .9, .85 * (1 - .4 * gone), .6);
          if (u < 1) { blob(ax + (bx - ax) * u, ay + (by - ay) * u, 9, 8, 1.2, .8); continue; }
          const t = e.t - i * STEP, r = 14 * (1 - ramp(t, .08, .42)); if (r > 2) { blob(bx, by, r, r * .9, 1.2, .8); for (let j = 0; j < 6; j++) streak(bx, by, j / 6 * TAU + i, 0, r * 2.1, r * .34, 1); }
        }
        const flash = 14 * (1 - ramp(e.t, .04, .24)); if (flash > 2) { blob(mx, my, flash, flash * .8, 1.2, .8); for (const a of [-1.2, -.6, .6, 1.2]) streak(mx, my, e.a + a, 0, flash * 2.2, flash * .3, 1); }
        paint(g, IZORED);
      });
    },
  };

  DRAW.weavecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, IZO.weave.wu); if (!casting(q, 'weave') || u < .25) return;
      const [x, y] = muzzle(q, 'weave', q.face), r = 2.5 + 3 * u, turn = e.t * 16 + u * u * 14, wide = 15 * (1 - u) + 3;
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) return;
        // two sparks circling each other, closing in on the muzzles
        for (const ph of [0, PI]) for (let k = 0; k < 7; k++) { const a = turn + ph - k * .3, w = r * (1 - k / 9); blob(x + cos(a) * wide, y + sin(a) * wide, w, w, 1.15 - k * .09, .7); }
        blob(x, y, r * u, r * u, 1.2, .8); paint(g, IZORED);
      });
    },
  };
  // two streams out of the muzzles, twisting round one another to one point, where they burst together
  DRAW.weave = {
    over(g, e) {
      const [mx, my] = muzzle(e.q, 'weave', e.a), ex = e.end[0], ey = e.end[1] - HIP, L = max(1, hypot(ex - mx, ey - my)), cx = (ex - mx) / L, cy = (ey - my) / L;
      const go = ramp(e.t, 0, .13), gone = ramp(e.t, .34, .68); if (gone >= .98) return;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(mx, ex) - 70, min(my, ey) - 70, max(mx, ex) + 70, max(my, ey) + 70, e.t)) return;
        for (const ph of [0, PI]) for (let d = L * gone * .5; d <= L * go; d += 3) {
          const u = d / L, side = sin(u * 9 + ph - e.t * 14) * 22 * sin(u * PI) * (1 - .5 * gone), w = (3 + 4 * u) * (1 - .65 * gone);
          blob(mx + cx * d - cy * side, my + cy * d + cx * side, w, w * .9, (.6 + .45 * u) * (1 - .35 * gone), .6);
        }
        const flash = 14 * (1 - ramp(e.t, .06, .3)); if (flash > 2) { blob(mx, my, flash, flash * .8, 1.2, .8); for (const a of [-1.2, -.6, .6, 1.2]) streak(mx, my, e.a + a, 0, flash * 2.2, flash * .3, 1); }
        if (go < 1) blob(mx + cx * L * go, my + cy * L * go, 10, 9, 1.2, .8);
        else { const r = 24 * ramp(e.t, .1, .2) * (1 - gone); if (r > 2) { blob(ex, ey, r, r * .9, 1.25, 1); const out = 1 + ramp(e.t, .13, .45); for (let j = 0; j < 8; j++) streak(ex, ey, j / 8 * TAU, 0, r * 1.5 * out, r * .28, 1); } }
        paint(g, IZORED);
      });
    },
  };

  DRAW.punkknockcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BAT.punkknock.wu); if (!casting(q, 'punkknock') || u < .25) return;
      // the bombs tossed up in front, waiting for the bat
      const x = q.x + cos(q.face) * 24, y = q.y - HIP + sin(q.face) * 24;
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 34, y - 40, x + 34, y + 30, e.t)) return;
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + e.t * 9, d = 14 * (1 - u * .75), r = 2 + 3.5 * u; blob(x + cos(a) * d, y + sin(a) * d * .7 - 8 * sin(u * PI), r, r, .75 + .45 * u, .6); }
        paint(g, BLAST);
      });
    },
  };
  // five roads of fire off the bat, each with a bomb at its head, all bursting into one cloud of blasts
  DRAW.punkknock = {
    over(g, e) {
      const [mx, my] = muzzle(e.q, 'punkknock', e.a), ends = e.ends.map(([x, y]) => [x, y - HIP]), go = ramp(e.t, 0, .17), gone = ramp(e.t, .38, .76); if (gone >= .98) return;
      const xs = [mx, ...ends.map((v) => v[0])], ys = [my, ...ends.map((v) => v[1])];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(...xs) - 90, min(...ys) - 90, max(...xs) + 90, max(...ys) + 90, e.t)) return;
        ends.forEach(([ex, ey], k) => {
          const L = max(1, hypot(ex - mx, ey - my));
          for (let d = L * gone * .8; d <= L * go; d += 3) { const u = d / L, w = (1.8 + 4.5 * u) * (1 - .6 * gone); blob(mx + (ex - mx) * u, my + (ey - my) * u, w, w, (.45 + .55 * u) * (1 - .4 * gone), .6); }
          const t = e.t - .17 - k * .025;
          if (t < 0) { blob(mx + (ex - mx) * go, my + (ey - my) * go, 8, 8, 1.2, .8); return; }
          const r = (k < 3 ? 25 : 18) * ramp(t, 0, .07) * (1 - ramp(t, .2, .52)); if (r <= 2) return;
          const open = 1 + ramp(t, .04, .34); blob(ex, ey, r, r * .85, 1.25, 1);
          for (let j = 0; j < 8; j++) streak(ex, ey, j / 8 * TAU + k, 0, r * (1.5 + (j % 2) * .4) * open, r * .28, 1);
        });
        const flash = 18 * (1 - ramp(e.t, .06, .3)); if (flash > 2) { blob(mx, my, flash, flash * .8, 1.25, .9); for (const a of [-1.2, -.6, .6, 1.2]) streak(mx, my, e.a + a, 0, flash * 2.2, flash * .3, 1); }
        paint(g, BLAST);
      });
    },
  };

  DRAW.cleanupcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BAT.cleanup.wu); if (!casting(q, 'cleanup') || u < .2) return;
      // heat gathering on the head of the bat, held back behind
      const x = q.x - cos(q.face) * 26, y = q.y - HIP - sin(q.face) * 26, r = 3 + 7 * u * (.85 + .15 * sin(e.t * 40));
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) return;
        blob(x, y, r, r * .85, .7 + .55 * u, .9);
        for (let j = 0; j < 5; j++) streak(x, y, q.face + PI + (j - 2) * .45, 0, r * (2 + (j % 2) * .6) * u, r * .3, .95);
        paint(g, BLAST);
      });
    },
  };
  // one body of fire: the road of the rush, the crescent of the swing at its end, and the burst off the crescent
  DRAW.cleanup = {
    over(g, e) {
      const M = BAT.cleanup, c = cos(e.a), s = sin(e.a), y0 = e.y - HIP, u = ramp(e.t, 0, M.dash), sw = ramp(e.t, M.dash - .08, M.dash - .005), gone = ramp(e.t, .42, .8); if (gone >= .98) return;
      const at = (f, side = 0) => [e.x + c * f - s * side, y0 + s * f + c * side], [ox, oy] = at(e.d + 4);
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(e.x, ox) - 120, min(y0, oy) - 120, max(e.x, ox) + 120, max(y0, oy) + 120, e.t)) return;
        const front = e.d * u + 14 + 48 * sw;
        for (let f = 6 + front * gone; f <= front; f += 3) { const v = f / max(1, front), w = (2 + 13 * v * v) * (1 - .7 * gone), [x, y] = at(f); blob(x, y, w, w * .75, (.35 + .7 * v) * (1 - .35 * gone), .6); }
        if (sw > 0) {
          const R = 48 + 10 * ramp(e.t, M.dash + .09, .6);
          for (let a = -1.6 * sw; a <= 1.6 * sw; a += .03) { const v = (a + 1.6) / 3.2, w = (3 + 10 * sin(v * PI)) * (1 - .65 * gone), t = e.a + a; blob(ox + cos(t) * R, oy + sin(t) * R, w, w, (.55 + .6 * sin(v * PI)) * (1 - .3 * gone), .7); }
        }
        const t = e.t - M.dash + .04, r = t < 0 ? 0 : 30 * ramp(t, 0, .06) * (1 - ramp(t, .18, .46));
        if (r > 2) {
          const [bx, by] = at(e.d + 52), open = 1 + ramp(t, .03, .3); blob(bx, by, r, r * .85, 1.25, 1);
          for (let j = 0; j < 11; j++) streak(bx, by, e.a + j / 11 * TAU, 0, r * (1.7 + (j % 2) * .5) * open, r * .28, 1);
        }
        paint(g, BLAST);
      });
    },
  };

  const LASH = ENERGY.palette(['#000000', '#0e0b14', '#1c1826', '#3a3348', '#8a80a0', '#f0ecff']);
  // one black thorned lash along path(t), t from a to b: thick at the root, a thorn every so often, one side then the other
  function lash(path, a, b, w0, w1) {
    let last = path(a), run = 0, side = 1;
    for (let t = a; t <= b; t += .004) {
      const [x, y] = path(t), w = w0 + (w1 - w0) * t; blob(x, y, w * 1.25, w * 1.25, .6 + .3 * t, .6);
      run += hypot(x - last[0], y - last[1]);
      if (run > 22) { run = 0; side = -side; const to = atan2(y - last[1], x - last[0]) + side * 1.25, len = w * 4.6; for (let d = 0; d <= len; d += 2) { const u = d / len, r = max(1.2, w * 1.05 * (1 - u)); blob(x + cos(to) * d, y + sin(to) * d, r, r, .75 + .4 * u, .5); } }
      last = [x, y];
    }
  }
  DRAW.whirlcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, WHIP.whirl.wu); if (!casting(q, 'whirl') || u < .2) return;
      // the lash drawn back and coiling behind, ready
      const x = q.x - cos(q.face) * 20, y = q.y - HIP - sin(q.face) * 20, r = 6 + 14 * u, turn = e.t * 12;
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 40, y - 40, x + 40, y + 40, e.t)) return;
        lash((t) => [x + cos(turn + t * 5.5) * r * (.35 + .65 * t), y + sin(turn + t * 5.5) * r * (.35 + .65 * t) * .75], 0, u, 3, 1.6);
        paint(g, LASH);
      });
    },
  };
  DRAW.whirl = {
    over(g, e) {
      const M = WHIP.whirl, go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .4, .72); if (gone >= .98) return;
      const cx = e.x, cy = e.y - HIP, TURNS = TAU * 1.55;
      const path = (t) => { const a = e.a - 2.4 + t * TURNS + gone * 1.6, r = 5 + (M.inner + M.grow + 3) * t ** .85 + 14 * gone; return [cx + cos(a) * r, cy + sin(a) * r * .72]; };
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, cx - 150, cy - 130, cx + 150, cy + 130, e.t)) return;
        lash(path, 0, max(.02, go * (1 - gone)), 6.5 * (1 - .55 * gone), 3.8 * (1 - .55 * gone));
        // the crack at the tip as the coil is fully open
        const t = e.t - M.open + .03, r = t < 0 ? 0 : 15 * ramp(t, 0, .05) * (1 - ramp(t, .1, .3));
        if (r > 2) { const [x, y] = path(1); blob(x, y, r, r * .9, 1.25, 1); for (let j = 0; j < 8; j++) streak(x, y, j / 8 * TAU, 0, r * 2.6, r * .4, 1); }
        paint(g, LASH);
      });
    },
  };

  DRAW.cagecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, WHIP.cage.wu); if (!casting(q, 'cage') || u < .2) return;
      // three ends of the lash writhing behind, drawn back
      const x = q.x - cos(q.face) * 16, y = q.y - HIP - sin(q.face) * 16, back = q.face + PI;
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 56, y - 56, x + 56, y + 56, e.t)) return;
        for (const s of [-1, 0, 1]) lash((t) => { const d = 30 * t * u, a = back + s * .6, o = sin(t * 7 + e.t * 18 + s * 2) * 5 * t; return [x + cos(a) * d - sin(a) * o, y + sin(a) * d + cos(a) * o]; }, 0, 1, 3, 1.4);
        paint(g, LASH);
      });
    },
  };
  DRAW.cage = {
    over(g, e) {
      const M = WHIP.cage, go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .46, .74); if (gone >= .98) return;
      const c = cos(e.a), sn = sin(e.a), y0 = e.y - HIP, L = max(40, e.d), thin = 1 - .55 * gone;
      const at = (s) => (t) => { const along = 18 + (L - 18) * t, side = (s * M.wide * (L / M.far) * (1 + .12 * gone) + sin(t * 9 + s * 2 - e.t * 22) * 7 * (1 - ramp(e.t, .12, .3))) * sin(t * PI); return [e.x + c * along - sn * side, y0 + sn * along + c * side]; };
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 260, y0 - 240, e.x + 260, y0 + 240, e.t)) return;
        for (const s of [-1, 0, 1]) lash(at(s), 0, max(.02, go * (1 - gone)), 5.8 * thin, 3.6 * thin);
        const [mx, my] = at(0)(0), flash = 12 * (1 - ramp(e.t, .05, .26)); if (flash > 2) blob(mx, my, flash, flash * .85, 1.2, .8);
        const t = e.t - M.open + .03, r = t < 0 ? 0 : 24 * ramp(t, 0, .05) * (1 - ramp(t, .14, .4));
        if (r > 2) { const [x, y] = at(0)(1), far = 1 + ramp(t, .02, .26); blob(x, y, r, r * .9, 1.25, 1); for (let j = 0; j < 9; j++) streak(x, y, e.a + j / 9 * TAU, 0, r * (2 + (j % 2) * .5) * far, r * .3, 1); }
        paint(g, LASH);
      });
    },
  };

  const SADIRED = ENERGY.palette(['#2a0206', '#70080e', '#b81c24', '#ee4438', '#ff9a78', '#fff0dc']);
  // one smooth lash along path(t) from the hand as far as t = b
  function cord(path, b, w0, w1) { for (let t = 0; t <= b; t += .004) { const [x, y] = path(t), w = (w0 + (w1 - w0) * t) * 1.25; blob(x, y - HIP, w, w, .6 + .35 * t, .6); } }
  DRAW.flurrycharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, SADI.flurry.wu); if (!casting(q, 'flurry') || u < .2) return;
      // the lash whipping about behind, faster and faster
      const x = q.x - cos(q.face) * 16, y = q.y - sin(q.face) * 16, back = q.face + PI, beat = e.t * (14 + 26 * u);
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 60, y - HIP - 60, x + 60, y - HIP + 60, e.t)) return;
        for (const s of [-1, 1]) cord((t) => { const d = 38 * t * u, a = back + s * .45, o = sin(t * 8 - beat + s) * 9 * t; return [x + cos(a) * d - sin(a) * o, y + sin(a) * d + cos(a) * o]; }, 1, 3.2, 1.4);
        paint(g, SADIRED);
      });
    },
  };
  DRAW.flurry = {
    over(g, e) {
      const M = SADI.flurry, gone = ramp(e.t, .48, .76); if (gone >= .98) return;
      const x = e.x, y = e.y - HIP;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, x - 280, y - 270, x + 280, y + 270, e.t)) return;
        M.spread.forEach((v, k) => {
          const start = [2, 0, 4, 1, 3].indexOf(k) * .025, go = out(ramp(e.t - start, 0, M.open)), b = go * (1 - gone); if (b <= .02) return;
          const road = lashRoad(e.x, e.y, e.a, k, e.far[k]), wave = (t) => { const [px, py] = road(t), o = sin(t * 11 - e.t * 26 + k) * 9 * sin(t * PI) * (1 - ramp(e.t, .14, .34)); return [px - sin(e.a) * o, py + cos(e.a) * o]; };
          cord(wave, b, 3, 4.6 * (1 - .4 * gone));
          const t = e.t - start - M.open + .02, r = t < 0 ? 0 : 13 * ramp(t, 0, .04) * (1 - ramp(t, .1, .32));
          if (r > 2) { const [px, py] = wave(1); blob(px, py - HIP, r, r * .9, 1.25, 1); for (let j = 0; j < 7; j++) streak(px, py - HIP, j / 7 * TAU + k, 0, r * 2.4, r * .4, 1); }
        });
        const [mx, my] = lashRoad(e.x, e.y, e.a, 2)(0), flash = 14 * (1 - ramp(e.t, .08, .4)); if (flash > 2) blob(mx, my - HIP, flash, flash * .85, 1.2, .8);
        paint(g, SADIRED);
      });
    },
  };

  DRAW.vipercharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, SADI.viper.wu); if (!casting(q, 'viper') || u < .2) return;
      // the viper coiling behind, its head up
      const x = q.x - cos(q.face) * 22, y = q.y - sin(q.face) * 22, turn = e.t * 9;
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 50, y - HIP - 60, x + 50, y - HIP + 40, e.t)) return;
        const path = (t) => { const a = turn + t * 8, r = 16 * (1 - .5 * t); return [x + cos(a) * r, y + sin(a) * r * .45 - 24 * t * u]; };
        cord(path, u, 3.5, 3.5); const [hx, hy] = path(u); blob(hx, hy - HIP, 6 * u, 5 * u, 1, .8); blob(hx + cos(q.face) * 3, hy - HIP - 1, 2, 2, 1.3, 1);
        paint(g, SADIRED);
      });
    },
  };
  DRAW.viper = {
    over(g, e) {
      const M = SADI.viper, go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .46, .78); if (gone >= .98) return;
      const c = cos(e.a), sn = sin(e.a), L = max(50, e.d), b = max(.06, go * (1 - gone));
      // the body weaves; the head is its tip, so it never comes away from the hand
      const path = (t) => { const along = 20 + (L - 20) * t, side = sin(t * 9 - e.t * 14 * (1 - ramp(e.t, .1, .4))) * 24 * sin(min(1, t * 1.4) * PI * .5) * (1 - .6 * t); return [e.x + c * along - sn * side, e.y + sn * along + c * side]; };
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 280, e.y - HIP - 270, e.x + 280, e.y - HIP + 270, e.t)) return;
        cord(path, b, 4, 7.5 * (1 - .35 * gone));
        const [x, y0] = path(b), y = y0 - HIP, k = 1 - .45 * gone, gape = (.62 - .48 * ramp(e.t, M.open - .02, M.open + .05) + .3 * ramp(e.t, .34, .46)) * (1 - gone);
        // head and the two jaws, opening along the way it strikes
        blob(x + c * 4, y + sn * 4, 15 * k, 13 * k, .95, .8);
        for (const s of [-1, 1]) { const a = e.a + s * gape; for (let d = 6; d <= 42; d += 3) { const u = (d - 6) / 36, w = (9 * (1 - u) + 2) * k; blob(x + cos(a) * d * k, y + sin(a) * d * k, w, w, .8 + .2 * u, .6); }
          const fx = x + cos(a) * 32 * k, fy = y + sin(a) * 32 * k; streak(fx, fy, e.a - s * 1.15, 0, 15 * k, 3.2 * k, 1.1); }
        blob(x - sn * -7 * k + c * 6, y + c * -7 * k + sn * 6, 3.5 * k, 3 * k, 1.35, 1);
        const t = e.t - M.open, r = t < 0 ? 0 : 20 * ramp(t, 0, .04) * (1 - ramp(t, .08, .3));
        if (r > 2) { const bx = x + c * 36, by = y + sn * 36, far = 1 + ramp(t, .02, .2); blob(bx, by, r, r * .9, 1.25, 1); for (let j = 0; j < 9; j++) streak(bx, by, e.a + j / 9 * TAU, 0, r * 2.2 * far, r * .3, 1); }
        paint(g, SADIRED);
      });
    },
  };

  const IRONBLUE = ENERGY.palette(['#141a2a', '#2c3a58', '#52689a', '#8aa4d4', '#d0e2ff', '#ffffff']);
  DRAW.quakecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, FIST.quake.wu); if (!casting(q, 'quake') || u < .2) return;
      // force gathering round the raised fist
      const x = q.x - cos(q.face) * 4, y = q.y - HIP - 18, r = 3 + 8 * u * (.85 + .15 * sin(e.t * 42));
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 40, y - 40, x + 40, y + 40, e.t)) return;
        blob(x, y, r, r * .85, .7 + .55 * u, .9);
        for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + e.t * 3, d = 26 * (1 - u) + r; streak(x + cos(a) * d, y + sin(a) * d, a + PI, 0, 9 * u, 2.4 * u, 1); }
        paint(g, IRONBLUE);
      });
    },
  };
  // rings racing out over the ground from where the fist lands, held together by the cracks that run through them
  DRAW.quake = {
    over() {},
    ground(g, e) {
      const M = FIST.quake, go = out(ramp(e.t, 0, .2)), gone = ramp(e.t, .34, .7); if (gone >= .98) return;
      const cx = e.x + cos(e.a) * M.ahead, cy = e.y + sin(e.a) * M.ahead + 2, R = 18 + (M.radius - 6) * go, thin = 1 - .65 * gone;
      const cam = camOf(g);
        if (!field(cam, cx - 150, cy - 130, cx + 150, cy + 90, e.t)) return;
        for (const [r, w] of [[R, 6], [R * .56, 4]]) for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; blob(cx + cos(a) * r, cy + sin(a) * r * .5, w * thin, w * .8 * thin, .85 * (1 - .35 * gone), .7); }
        for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, to = atan2(sin(a) * .5, cos(a)), len = hypot(cos(a), sin(a) * .5) * (R + 8 + (i % 2) * 18); for (let d = 0; d <= len; d += 3) { const u = d / max(1, len), w = max(2.8, 8 * thin * (1 - u * .75)); blob(cx + cos(to) * d, cy + sin(to) * d, w, w * .75, (1.15 - .45 * u) * (1 - .35 * gone), .6); } }
        const r = 28 * (1 - ramp(e.t, .14, .46)); if (r > 2) { blob(cx, cy, r, r * .55, 1.3, 1); for (let j = -3; j <= 3; j++) streak(cx + j * 6, cy, -PI / 2 + j * .2, 0, (58 - abs(j) * 9) * out(ramp(e.t, 0, .08)), 8 * r / 28, 1); }
        paint(g, IRONBLUE);
    },
  };

  DRAW.cannoncharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, FIST.cannon.wu); if (!casting(q, 'cannon') || u < .2) return;
      // rings drawing in to the fist
      const x = q.x - cos(q.face) * 14, y = q.y - HIP - sin(q.face) * 14, r = 3 + 8 * u * (.85 + .15 * sin(e.t * 44));
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 46, y - 46, x + 46, y + 46, e.t)) return;
        blob(x, y, r, r * .85, .7 + .55 * u, .9);
        for (let j = 0; j < 8; j++) { const a = j / 8 * TAU - e.t * 4, d = 30 * (1 - u) + r + 3; streak(x + cos(a) * d, y + sin(a) * d, a + PI, 0, 11 * u, 2.6 * u, 1); }
        paint(g, IRONBLUE);
      });
    },
  };
  DRAW.cannon = {
    over(g, e) {
      const M = FIST.cannon, go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .36, .72); if (gone >= .98) return;
      const c = cos(e.a), s = sin(e.a), y0 = e.y - HIP, L = max(50, e.d), thin = 1 - .7 * gone, F = 18 + (L - 18) * go;
      const at = (f, side = 0) => [e.x + c * f - s * side, y0 + s * f + c * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 300, y0 - 300, e.x + 300, y0 + 300, e.t)) return;
        for (let f = 18; f <= F; f += 3) { const u = f / L, w = (5 + 13 * u) * thin, [x, y] = at(f); blob(x, y, w, w * .8, (.5 + .55 * u) * (1 - .35 * gone), .6); }
        // three rings, each opening as the front goes through it
        [[.26, 25], [.54, 40], [.82, 56]].forEach(([v, r], k) => {
          if (F < L * v || gone > .5) return; const open = out(ramp(e.t, v * M.open, v * M.open + .12)), R = r * (.45 + .55 * open + .3 * gone), w = (3.5 + k) * (1 - .8 * gone);
          for (let i = 0; i < 90; i++) { const a = i / 90 * TAU, [x, y] = at(L * v + cos(a) * R * .34, sin(a) * R); blob(x, y, w, w, .9 * (1 - .3 * gone), .7); }
        });
        const [mx, my] = at(34), flash = 15 * (1 - ramp(e.t, .1, .42)); if (flash > 2) blob(mx, my, flash, flash * .85, 1.25, 1);
        const t = e.t - M.open + .02, r = t < 0 ? 0 : 28 * ramp(t, 0, .05) * (1 - ramp(t, .14, .46));
        if (r > 2) { const [x, y] = at(L), far = 1 + ramp(t, .02, .28); blob(x, y, r, r * .92, 1.3, 1); for (let i = 0; i < 11; i++) streak(x, y, e.a - 2 + i * .4, 0, (60 - abs(i - 5) * 3) * far * r / 28, 8 * r / 28, 1); }
        paint(g, IRONBLUE);
      });
    },
  };

  const SKYGOLD = ENERGY.palette(['#3a2606', '#8a5c10', '#d89a20', '#ffd24a', '#fff0b0', '#ffffff']);
  DRAW.galecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, LANCE.gale.wu); if (!casting(q, 'gale') || u < .2) return;
      // wind winding up round the point
      const x = q.x + cos(q.face) * 24, y = q.y - HIP + sin(q.face) * 24, turn = e.t * (10 + 18 * u);
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 46, y - 46, x + 46, y + 46, e.t)) return;
        for (let i = 0; i < 90; i++) { const d = i / 90, a = turn + d * TAU * 1.7, r = 6 + 24 * (1 - d) * (1 - .4 * u), w = (1.2 + 3 * d) * u; blob(x + cos(a) * r, y + sin(a) * r * .65, w, w, .55 + .55 * d, .6); }
        blob(x, y, 7 * u, 6 * u, 1.2, .8); paint(g, SKYGOLD);
      });
    },
  };
  DRAW.gale = {
    over(g, e) {
      const M = LANCE.gale, go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .4, .72); if (gone >= .98) return;
      const c = cos(e.a), s = sin(e.a), y0 = e.y - HIP, L = max(50, e.d), F = 16 + (L - 16) * go, thin = 1 - .65 * gone;
      const at = (f, side) => [e.x + c * f - s * side, y0 + s * f + c * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 290, y0 - 290, e.x + 290, y0 + 290, e.t)) return;
        // the straight thrust at the heart of it
        for (let f = 16; f <= F; f += 3) { const u = f / F, w = (4 + 7 * sin(min(1, u * 1.1) * PI * .7)) * thin, [x, y] = at(f, 0); blob(x, y, w, w, .6 + .55 * u, .6); }
        // and the whirlwind wound round it, one ribbon from the hand to the point, turning as it goes
        for (let d = 0; d <= 1; d += .0016) {
          const f = 16 + (F - 16) * d, a = d * TAU * 5 - e.t * 34, r = (6 + 40 * (1 - d) * (.3 + .7 * min(1, d * 5))) * (1 + .35 * gone), deep = (cos(a) + 1) / 2, w = (2 + 3.5 * deep) * thin, [x, y] = at(f + cos(a) * r * .3, sin(a) * r);
          blob(x, y, w, w, (.55 + .5 * deep) * (1 - .3 * gone), .6);
        }
        const t = e.t - M.open + .03, r = t < 0 ? 0 : 20 * ramp(t, 0, .05) * (1 - ramp(t, .1, .36));
        if (r > 2) { const [x, y] = at(F, 0); blob(x, y, r, r * .9, 1.25, 1); for (let i = -3; i <= 3; i++) streak(x, y, e.a + i * .42, 0, (44 - abs(i) * 6) * r / 20, 6 * r / 20, 1); }
        paint(g, SKYGOLD);
      });
    },
  };

  // a point of light thick as h, from (x0, y0) down to (x1, y1), sharp at the far end
  function shaft(x0, y0, x1, y1, h, heat) { const n = Math.ceil(hypot(x1 - x0, y1 - y0) / 2); for (let i = 0; i <= n; i++) { const d = i / max(1, n), r = max(1.8, h * sin(min(1, d * 1.15) * PI * .62) * (d > .74 ? (1 - d) / .26 : 1)); blob(x0 + (x1 - x0) * d, y0 + (y1 - y0) * d, r, r * .85, heat * (.55 + .65 * d), .6); } }
  DRAW.divecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, LANCE.dive.wu); if (!casting(q, 'dive') || u < .2) return;
      // light running up the raised lance
      const x = q.x - cos(q.face) * 2, y = q.y - HIP - 26, r = 3 + 8 * u * (.85 + .15 * sin(e.t * 40));
      around(g, q, e.cam, () => {
        if (!field(e.cam, x - 40, y - 60, x + 40, y + 40, e.t)) return;
        blob(x, y, r, r, .7 + .55 * u, .9);
        streak(x, y, -PI / 2, 0, 34 * u, 4 * u, 1.05); for (const a of [0, PI]) streak(x, y, a, 0, 18 * u, 3 * u, 1);
        paint(g, SKYGOLD);
      });
    },
  };
  DRAW.dive = {
    ground(g, e) {
      const M = LANCE.dive, t = e.t - M.fall, gone = ramp(t, .2, .62); if (t < 0 || gone >= .98) return;
      const [x, y] = e.spot, R = 14 + (M.radius - 12) * out(ramp(t, 0, .2)), thin = 1 - .7 * gone, cam = camOf(g);
      if (!field(cam, x - 140, y - 100, x + 140, y + 100, e.t)) return;
      for (let i = 0; i < 120; i++) { const a = i / 120 * TAU; blob(x + cos(a) * R, y + sin(a) * R * .55, 6 * thin, 4.8 * thin, .85 * (1 - .35 * gone), .7); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + .2, to = atan2(sin(a) * .55, cos(a)), len = hypot(cos(a), sin(a) * .55) * (R + 6); for (let d = 0; d <= len; d += 3) { const u = d / max(1, len), w = max(2.6, 8 * thin * (1 - u * .7)); blob(x + cos(to) * d, y + sin(to) * d, w, w * .75, (1.1 - .45 * u) * (1 - .35 * gone), .6); } }
      paint(g, SKYGOLD);
    },
    over(g, e) {
      const M = LANCE.dive, down = ramp(e.t, 0, M.fall), t = e.t - M.fall, gone = ramp(t, .18, .5); if (gone >= .98) return;
      const [x, y] = e.spot, side = cos(e.a) < 0 ? 1 : -1, sx = x + side * 90, sy = y - 200;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, x - 190, y - 250, x + 190, y + 60, e.t)) return;
        // the lance of light: falling, then draining down into where it struck
        const hx = sx + (x - sx) * down * down, hy = sy + (y - sy) * down * down, tail = t < 0 ? max(0, down - .75) : gone, ax = sx + (x - sx) * tail, ay = sy + (y - sy) * tail;
        shaft(ax, ay, hx, hy, 24 * (1 - .6 * gone), 1 - .3 * gone);
        const r = t < 0 ? 0 : 34 * (1 - ramp(t, .1, .48));
        if (r > 2) { blob(x, y, r, r * .6, 1.3, 1); const up = out(ramp(t, 0, .09)); for (let i = 0; i < 9; i++) streak(x, y, PI + i / 8 * PI, 0, (62 - abs(i - 4) * 4) * up * (.4 + .6 * r / 34), 8 * r / 34, 1); }
        paint(g, SKYGOLD);
      });
    },
  };

  const DEMONFIRE = ENERGY.palette(['#0c0806', '#3a1004', '#8a2408', '#e0500c', '#ffb040', '#fff4d0']);
  // two balls of force opposite each other, each dragging its tail round, so head meets tail in one turning ring
  function whirl2(g, e, cam) {
    const M = TONFA.whirlballs, q = e.q, x = q.x, y = q.y - 12, up = out(ramp(e.t, 0, .16)), gone = ramp(e.t, M.act - .04, e.dur);
    if (gone >= 1 || !field(cam, x - 130, y - 110, x + 130, y + 110, e.t)) return;
    const head = -1.2 + TAU * 1.7 * ramp(e.t, 0, e.dur), k = (.35 + .65 * up) * (1 - .7 * gone), thin = 1 - .75 * gone;
    for (const side of [0, PI]) {
      const at = (u) => { const a = head + side - (1 - u) * 4.3 * up, f = (.86 + .14 * u) * k; return [x + cos(a) * 84 * f, y + sin(a) * 58 * f]; };
      for (let u = 0; u <= 1; u += .005) { const r = (4 + 10.5 * u * u) * thin, [bx, by] = at(u); blob(bx, by, max(1.5, r), max(1.5, r * .85), (.62 + .58 * u) * (1 - .3 * gone), .65); }
      const [hx, hy] = at(1); blob(hx, hy, 19 * thin, 17 * thin, 1.2 * (1 - .3 * gone), 1);
    }
    paint(g, DEMONFIRE);
  }
  DRAW.whirlballscharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, TONFA.whirlballs.wu); if (!casting(q, 'whirlballs') || u < .25) return;
      const C = club(q, CASTS.whirlballs), x = C.hx + C.dx * 14, y = C.hy + C.dy * 14;
      if (field(e.cam, x - 26, y - 26, x + 26, y + 26, e.t)) { blob(x, y, 5 + 7 * u, 5 + 6 * u, .6 + .5 * u, 1.1); paint(g, DEMONFIRE); }
    },
  };
  DRAW.whirlballs = {
    ground(g, e) { whirl2(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q; g.save(); g.beginPath(); g.rect(e.cam[0] - 40, e.cam[1] - 40, 720, 440); g.ellipse(q.x, q.y - 17, 15, 24, 0, 0, TAU); g.clip('evenodd'); whirl2(g, e, e.cam); g.restore();
    },
  };
  // the two balls' paths from overhead down into one spot, the burst there and the ring it throws out along the ground
  function smash2(g, e, cam) {
    const M = TONFA.demonsmash, c = cos(e.a), sn = sin(e.a), d = max(24, e.d), x = e.x, y = e.y - 4, tx = x + c * d, ty = y + sn * d, gone = ramp(e.t, .36, e.dur);
    if (gone >= .98 || !field(cam, x - 210, y - 210, x + 210, y + 150, e.t)) return;
    const head = -1.95 + 1.93 * out(ramp(e.t, 0, M.fall)), tail = -1.95 + 1.9 * ramp(e.t, .2, .56), thin = 1 - .7 * gone;
    for (const s of [0, 1]) {
      const rx = d - 8, ry = 108 - s * 30;
      const at = (a) => { const f = 8 + Math.cos(a) * rx; return [x + c * f, y + sn * f + Math.sin(a) * ry]; };
      for (let a = tail; a < head; a += .012) { const u = (a + 1.95) / 1.93, r = (2 + (15 - s * 5) * u * u) * thin, [bx, by] = at(a); blob(bx, by, max(1.5, r), max(1.5, r), (.5 + .7 * u) * (1 - .3 * gone), .7); }
      if (e.t < M.fall) { const [bx, by] = at(head); blob(bx, by, 17 - s * 4, 17 - s * 4, 1.2, 1); }
    }
    const t = e.t - M.fall;
    if (t >= 0) {
      const R = M.radius * out(ramp(t, 0, .2)), r = 32 * ramp(t, 0, .05) * (1 - ramp(t, .12, .46));
      if (R > 6) for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; blob(tx + Math.cos(a) * R, ty + Math.sin(a) * R * .38, max(1.5, 5.5 * thin), max(1.5, 4.5 * thin), .8 * (1 - .4 * gone), .7); }
      if (r > 3) { blob(tx, ty, r, r * .85, 1.25, 1); for (let i = 0; i < 11; i++) streak(tx, ty, i / 11 * TAU + .3, 0, r * (2.2 + (i % 2) * .7), r * .32, 1); }
    }
    paint(g, DEMONFIRE);
  }
  DRAW.demonsmashcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, TONFA.demonsmash.wu); if (!casting(q, 'demonsmash') || u < .25) return;
      const C = club(q, CASTS.demonsmash), x = C.hx + C.dx * 14, y = C.hy + C.dy * 14;
      if (field(e.cam, x - 30, y - 30, x + 30, y + 30, e.t)) { blob(x, y, 6 + 9 * u, 6 + 8 * u, .6 + .55 * u, 1.1); paint(g, DEMONFIRE); }
    },
  };
  DRAW.demonsmash = {
    ground(g, e) { smash2(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q; g.save(); g.beginPath(); g.rect(e.cam[0] - 40, e.cam[1] - 40, 720, 440); g.ellipse(q.x, q.y - 17, 15, 24, 0, 0, TAU); g.clip('evenodd'); smash2(g, e, e.cam); g.restore();
    },
  };
  DRAW.burstshellcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BAZ.burstshell.wu); if (!casting(q, 'burstshell') || u < .35) return;
      const [x, y] = muzzle(q, 'burstshell', q.face), r = 2 + 7 * u * (.8 + .2 * sin(e.t * 40));
      around(g, q, e.cam, () => { if (field(e.cam, x - 24, y - 24, x + 24, y + 24, e.t)) { blob(x, y, r, r, 1.15, .7); paint(g, DEMONFIRE); } });
    },
  };
  // one shell and its burning tail run out in one stroke and swell into the burst where it lands
  function shell(e, mx, my, a, d, M, size) {
    const ex = e.x + cos(a) * d, ey = e.y - HIP + sin(a) * d, gone = ramp(e.t, .32, e.dur), go = ramp(e.t, 0, M.fly), from = ramp(e.t, .36, .6), L = hypot(ex - mx, ey - my), an = atan2(ey - my, ex - mx), t = e.t - M.fly;
    // the tail is drawn up into the burst
    for (let u = from; u <= go; u += 2.5 / max(20, L)) { const k = (u - from) / max(.05, go - from), r = max(2.5, (4.5 + 6.5 * k * k) * (1 - .6 * from) * (.4 + .6 * size)); blob(mx + cos(an) * L * u, my + sin(an) * L * u, r, r, .75 + .45 * k, .65); }
    if (t < 0) { blob(mx + cos(an) * L * go, my + sin(an) * L * go, 12 * size, 11 * size, 1.25, 1); return; }
    const r = 42 * size * out(ramp(t, 0, .1)) * (1 - .75 * gone) + 2, spike = out(ramp(t, 0, .12)) * (1 - gone), n = size < 1 ? 9 : 13;
    blob(ex, ey, r, r * .9, 1.3 * (1 - .35 * gone), 1);
    if (spike > .05) for (let i = 0; i < n; i++) streak(ex, ey, i / n * TAU + .2, 0, (66 + (i % 3) * 14) * size * spike * (1 + .25 * gone), 13 * size * spike, 1);
  }
  function shells(g, e, id, ds, size) {
    const M = BAZ[id], [mx, my] = muzzle(e.q, id, e.a), t = e.t - M.fly, R = Math.max(...ds) + 120; if (ramp(e.t, .32, e.dur) >= .98) return;
    around(g, e.q, e.cam, () => {
      if (!field(e.cam, e.x - R, e.y - HIP - R, e.x + R, e.y - HIP + R, e.t)) return;
      ds.forEach((d, i) => shell(e, mx, my, e.a + (i - (ds.length - 1) / 2) * (M.spread || 0), d, M, size));
      paint(g, DEMONFIRE);
    });
    if (!e.calm && t >= 0 && t < .06) { g.fillStyle = `rgba(255,224,150,${.18 * (1 - t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
  }
  DRAW.burstshell = { over(g, e) { shells(g, e, 'burstshell', [e.d], 1); } };
  DRAW.tripleshell = { over(g, e) { shells(g, e, 'tripleshell', e.d, .56); } };
  DRAW.tripleshellcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BAZ.tripleshell.wu); if (!casting(q, 'tripleshell') || u < .3) return;
      const [x, y] = muzzle(q, 'tripleshell', q.face), r = 2 + 10 * u * (.8 + .2 * sin(e.t * 40));
      around(g, q, e.cam, () => { if (field(e.cam, x - 30, y - 30, x + 30, y + 30, e.t)) { blob(x, y, r, r, 1.15, .7); paint(g, DEMONFIRE); } });
    },
  };
  const VOIDSHOT = ENERGY.palette(['#0a0614', '#2a1450', '#5c2ca8', '#9c6cec', '#dcc8ff', '#ffffff']);
  DRAW.snipecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, AUGUR.snipe.wu); if (!casting(q, 'snipe') || u < .25) return;
      // one point of light drawn in tight at the muzzle as they take aim
      const [x, y] = muzzle(q, 'snipe', q.face), r = 2 + 6 * u * (.85 + .15 * sin(e.t * 30)), L = 26 * (1 - u) + 8;
      around(g, q, e.cam, () => { if (field(e.cam, x - 40, y - 40, x + 40, y + 40, e.t)) { blob(x, y, r, r, 1.15, .7); for (let i = 0; i < 4; i++) streak(x, y, i * PI / 2, 0, L, 2.5, 1); paint(g, VOIDSHOT); } });
    },
  };
  // the shot is there all at once, the air torn into rings along it; it thins to nothing from the muzzle outward
  DRAW.snipe = {
    over(g, e) {
      const [mx, my] = muzzle(e.q, 'snipe', e.a), c = cos(e.a), s = sin(e.a), far = max(20, e.d - 26), lead = far * out(ramp(e.t, 0, .05)), gone = ramp(e.t, .2, e.dur); if (gone >= .98) return;
      const ex = mx + c * lead, ey = my + s * lead;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(mx, mx + c * far) - 60, min(my, my + s * far) - 60, max(mx, mx + c * far) + 60, max(my, my + s * far) + 60, e.t)) return;
        for (let d = 0; d <= lead; d += 2.5) { const u = d / far, r = max(1.6, (2.6 + 4.6 * u) * (1 - .7 * gone)); blob(mx + c * d, my + s * d, r, r, (.66 + .55 * u) * (1 - .25 * gone), .65); }
        for (let n = 0; n < 4; n++) {
          const at = 50 + n * (far - 90) / 3, t = e.t - .05 * n; if (at > lead || t < 0) continue;
          const R = (22 - n * 3) + 16 * out(ramp(t, 0, .25)), w = 3.6 * (1 - ramp(t, .16, .4)); if (w < 1.5) continue;
          for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU, u = cos(a) * R * .34, v = sin(a) * R; blob(mx + c * at + c * u - s * v, my + s * at + s * u + c * v, w, w, .85, .7); }
        }
        const m = 14 * (1 - ramp(e.t, .08, .3)), h = 17 * ramp(e.t, .02, .08) * (1 - ramp(e.t, .16, .42));
        if (m > 2) blob(mx + c * 4, my + s * 4, m, m * .85, 1.2, .8);
        if (h > 2) { blob(ex, ey, h, h * .9, 1.3, 1); for (const a of [-PI / 2, PI / 2, 0, -.6, .6]) streak(ex, ey, e.a + a, 0, h * 2.8, h * .42, 1); }
        paint(g, VOIDSHOT);
      });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(200,170,255,${.2 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };
  DRAW.thousandcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, AUGUR.thousand.wu); if (!casting(q, 'thousand') || u < .15) return;
      // the light is drawn in to the muzzle from all round, and a sighting ring closes on it
      const [x, y] = muzzle(q, 'thousand', q.face), r = 2 + 9 * u * (.85 + .15 * sin(e.t * 34)), R = 34 * (1 - u) + 12;
      around(g, q, e.cam, () => { if (field(e.cam, x - 60, y - 60, x + 60, y + 60, e.t)) { blob(x, y, r, r, 1.2, .7); for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU; blob(x + cos(a) * R, y + sin(a) * R, 2, 2, .85, .7); } for (let i = 0; i < 4; i++) streak(x, y, i * PI / 2, R - 6, R + 12 * u, 2.5, 1); paint(g, VOIDSHOT); } });
    },
  };
  // one unbroken line from the muzzle through every one of them, drawn as fast as the bullet goes, then taken up from behind
  DRAW.thousand = {
    over(g, e) {
      const [mx, my] = muzzle(e.q, 'thousand', e.a), flown = e.pts.length * e.step, gone = ramp(e.t, flown + .2, e.dur); if (gone >= .98) return;
      const pts = [[mx, my], ...(e.pts.length ? e.pts : [[mx + cos(e.a) * 420, my + sin(e.a) * 420]])], legs = pts.length - 1, at = e.pts.length ? min(legs, e.t / e.step + .4) : min(1, e.t / .08), tail = legs * gone;
      const [cx, cy] = e.cam, seen = (x, y, m) => x > cx - m && x < cx + 640 + m && y > cy - m && y < cy + 360 + m;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, cx - 8, cy - 8, cx + 648, cy + 368, e.t)) return;
        for (let k = floor(tail); k < at && k < legs; k++) {
          const [ax, ay] = pts[k], [bx, by] = pts[k + 1], L = hypot(bx - ax, by - ay) || 1;
          for (let d = max(0, tail - k) * L, end = min(1, at - k) * L; d <= end; d += 2.5) { const x = ax + (bx - ax) * d / L, y = ay + (by - ay) * d / L; if (!seen(x, y, 12)) continue; const r = max(1.8, (2.8 + 2.7 * d / L) * (1 - .6 * gone)); blob(x, y, r, r, .8 + .4 * d / L, .65); }
        }
        // the bullet itself
        if (at < legs) { const k = floor(at), f = at - k, [ax, ay] = pts[k], [bx, by] = pts[k + 1]; blob(ax + (bx - ax) * f, ay + (by - ay) * f, 9, 9, 1.3, 1); }
        e.pts.forEach(([x, y], i) => {
          const t = e.t - i * e.step; if (t < 0 || i + 1 < tail || !seen(x, y, 60)) return;
          const h = 15 * ramp(t, 0, .05) * (1 - ramp(t, .12, .45)), R = 30 * out(ramp(t, 0, .2)), w = 3.2 * (1 - gone);
          if (h > 2) { blob(x, y, h, h * .9, 1.3, 1); for (const a of [-PI / 2, PI / 2, 0, PI]) streak(x, y, a, 0, h * 2.3, h * .4, 1); }
          if (w > 1.5) for (let j = 0; j <= 80; j++) { const a = j / 80 * TAU; blob(x + cos(a) * R, y + 15 + sin(a) * R * .37, w, w * .9, .85, .7); }
        });
        const m = 13 * (1 - ramp(e.t, .1, .35)); if (m > 2) blob(mx + cos(e.a) * 4, my + sin(e.a) * 4, m, m * .85, 1.2, .8);
        paint(g, VOIDSHOT);
      });
      if (!e.calm && e.t < .07) { g.fillStyle = `rgba(200,170,255,${.24 * (1 - e.t / .07)})`; g.fillRect(cx - 20, cy - 20, 1300, 800); }
    },
  };
  DRAW.heatsweepcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, SHURA.heatsweep.wu); if (!casting(q, 'heatsweep') || u < .2) return;
      // the head of the lance comes up to heat
      const C = club(q, CASTS.heatsweep), x = C.hx + C.dx * 26, y = C.hy + C.dy * 26;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 5 + 9 * u, 5 + 8 * u, .55 + .6 * u, 1.1); for (let i = 0; i < 3; i++) streak(x, y, -PI / 2 + (i - 1) * .5, 0, 10 + 18 * u * (.7 + .3 * sin(e.t * 22 + i * 2)), 5 * u + 1, .9); paint(g, DEMONFIRE); } });
    },
  };
  // one crescent of flame laid down behind the swing and burning on, then taken up from its tail
  function sweep2(g, e, cam) {
    const M = SHURA.heatsweep, q = e.q, x = q.x + cos(e.a) * 6, y = q.y - 12, dir = swung(e.a), head = -M.span + 2 * M.span * out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .34, e.dur), tail = -M.span + 2 * M.span * gone * gone;
    if (gone >= .98 || !field(cam, x - 180, y - 150, x + 180, y + 150, e.t)) return;
    for (let off = tail; off <= head; off += .009) {
      const u = (off + M.span) / (2 * M.span), a = e.a + dir * off, r = (3 + 17 * Math.pow(u, .8)) * (1 - .6 * gone), bx = x + cos(a) * (M.rx - 10), by = y + sin(a) * (M.ry - 10);
      blob(bx, by, max(1.8, r), max(1.8, r), (.6 + .65 * u) * (1 - .3 * gone), .65);
    }
    for (let i = 1; i <= 9; i++) { const off = -M.span + i * M.span / 4.7; if (off < tail || off > head) continue; const u = (off + M.span) / (2 * M.span), a = e.a + dir * off; streak(x + cos(a) * (M.rx - 10), y + sin(a) * (M.ry - 10), a, 0, (20 + 28 * u) * (1 + .5 * ramp(e.t, M.open, .5)) * (1 - gone), (4 + 6 * u) * (1 - .6 * gone), 1); }
    paint(g, DEMONFIRE);
  }
  DRAW.heatsweep = {
    ground(g, e) { sweep2(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q; g.save(); g.beginPath(); g.rect(e.cam[0] - 40, e.cam[1] - 40, 720, 440); g.ellipse(q.x, q.y - 17, 15, 24, 0, 0, TAU); g.clip('evenodd'); sweep2(g, e, e.cam); g.restore();
    },
  };
  DRAW.heatpiercecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, SHURA.heatpierce.wu); if (!casting(q, 'heatpierce') || u < .2) return;
      // the lance heats from the guard to the point
      const C = club(q, CASTS.heatpierce);
      around(g, q, e.cam, () => { if (field(e.cam, C.hx - 60, C.hy - 60, C.hx + 60, C.hy + 60, e.t)) { for (let d = 8; d <= 8 + 26 * u; d += 3) { const r = 1.8 + 3.5 * u * (d / 34); blob(C.hx + C.dx * d, C.hy + C.dy * d, r, r, .55 + .55 * u, 1); } blob(C.hx + C.dx * (10 + 24 * u), C.hy + C.dy * (10 + 24 * u), 4 + 7 * u, 4 + 6 * u, .7 + .5 * u, 1.1); paint(g, DEMONFIRE); } });
    },
  };
  DRAW.heatpierce = {
    over(g, e) {
      const M = SHURA.heatpierce, [mx, my] = muzzle(e.q, 'heatpierce', e.a), c = cos(e.a), s = sin(e.a), far = max(20, e.d - 26), go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .4, e.dur); if (gone >= .98) return;
      const L = far * go * (1 - gone * gone), thin = 1 - .65 * gone, at = (f, side) => [mx + c * f - s * side, my + s * f + c * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(mx, mx + c * far) - 80, min(my, my + s * far) - 80, max(mx, mx + c * far) + 80, max(my, my + s * far) + 80, e.t)) return;
        for (let f = 0; f <= L; f += 2.5) { const u = f / far, r = (6 + 12 * sin(u * PI * .78)) * thin, [x, y] = at(f, sin(u * 26 - e.t * 30) * 3 * min(1, u * 5)); blob(x, y, max(2.4, r), max(2.2, r * .8), (.82 + .43 * u) * (1 - .25 * gone), .6); }
        for (const side of [-1, 1]) for (let f = 0; f <= L * .76; f += 2.5) { const u = f / (far * .76), r = (2.2 + 4.8 * u) * thin, [x, y] = at(f, side * (34 * u * u + 3)); blob(x, y, max(1.8, r), max(1.6, r * .8), (.6 + .55 * u) * (1 - .25 * gone), .65); }
        if (go > .9 && gone < .5) { const [x, y] = at(L - 4, 0); for (let i = -3; i <= 3; i++) streak(x, y, e.a + i * .4, 0, (52 - abs(i) * 8) * (1 - gone), 9 * thin, 1); }
        paint(g, DEMONFIRE);
      });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(255,200,120,${.18 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };
  const ROYAL = ENERGY.palette(['#2a1c06', '#6a4a0c', '#b88414', '#f0c030', '#ffe680', '#ffffff']);
  DRAW.kingthrustcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, NEPTUNE.kingthrust.wu); if (!casting(q, 'kingthrust') || u < .25) return;
      // gold gathers on the three points
      const C = club(q, CASTS.kingthrust), x = C.hx + C.dx * 30, y = C.hy + C.dy * 30;
      around(g, q, e.cam, () => { if (field(e.cam, x - 40, y - 40, x + 40, y + 40, e.t)) { blob(x, y, 4 + 10 * u, 4 + 9 * u, .6 + .6 * u, 1); for (let i = -1; i <= 1; i++) streak(x, y, q.face + i * .55, 0, 10 + 18 * u * (.8 + .2 * sin(e.t * 30 + i)), 3 + 3 * u, 1); paint(g, ROYAL); } });
    },
  };
  DRAW.kingthrust = {
    over(g, e) {
      const M = NEPTUNE.kingthrust, [mx, my] = muzzle(e.q, 'kingthrust', e.a), c = cos(e.a), s = sin(e.a), far = max(20, e.d - 26), go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .38, e.dur); if (gone >= .98) return;
      const thin = 1 - .65 * gone;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, min(mx, mx + c * far) - 90, min(my, my + s * far) - 90, max(mx, mx + c * far) + 90, max(my, my + s * far) + 90, e.t)) return;
        for (const [side, len] of PRONGS) {
          const end = far * len, L = end * go * (1 - gone * gone);
          for (let f = 0; f <= L; f += 2.5) { const u = f / end, o = prong(side, u), r = (4 + 10 * sin(u * PI * .86)) * thin; blob(mx + c * f - s * o, my + s * f + c * o, max(2.2, r), max(2, r * .75), (.75 + .5 * u) * (1 - .22 * gone), .6); }
        }
        const m = 15 * (1 - ramp(e.t, .2, .5)); if (m > 2) blob(mx + c * 2, my + s * 2, m, m * .85, 1.2, .9);
        paint(g, ROYAL);
      });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(255,224,120,${.18 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };
  const ABYSSAL = ENERGY.palette(['#06182c', '#0c3a6a', '#1468a8', '#2ca4d8', '#9ce4f4', '#ffffff']);
  // one spiral of water from the spout over his head out to the rim, turning, and drawn in as it dies
  function maelstrom2(g, e, cam) {
    const M = NEPTUNE.abyss, q = e.q, x = q.x, y = q.y + 4, up = out(ramp(e.t, 0, .2)), gone = ramp(e.t, M.act, e.dur);
    if (gone >= .98 || !field(cam, x - 160, y - 150, x + 160, y + 80, e.t)) return;
    for (let i = 0; i <= 900; i++) {
      const u = i / 900; if (u > up) break;
      const a = u * TAU * 3.2 - e.t * 13, R = (30 + 88 * u) * (1 - .55 * gone), r = (3 + 9 * sin(PI * min(1, u * .92 + .04))) * (1 - .65 * gone);
      blob(x + cos(a) * R, y - 66 * (1 - u) * (1 - u) + sin(a) * R * .48, max(2, r), max(1.8, r * .75), (.62 + .55 * (1 - u * .4)) * (1 - .3 * gone), .65);
    }
    paint(g, ABYSSAL);
  }
  DRAW.abysscharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, NEPTUNE.abyss.wu); if (!casting(q, 'abyss') || u < .25) return;
      const C = club(q, CASTS.abyss), x = C.hx + C.dx * 30, y = C.hy + C.dy * 30;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 4 + 10 * u, 4 + 9 * u, .6 + .5 * u, 1); paint(g, ABYSSAL); } });
    },
  };
  DRAW.abyss = {
    ground(g, e) { maelstrom2(g, e, camOf(g)); },
    over(g, e) {
      const q = e.q; g.save(); g.beginPath(); g.rect(e.cam[0] - 40, e.cam[1] - 40, 720, 440); g.ellipse(q.x, q.y - 17, 15, 24, 0, 0, TAU); g.clip('evenodd'); maelstrom2(g, e, e.cam); g.restore();
    },
  };
  const QUARRY = ENERGY.palette(['#141018', '#34303c', '#6a6472', '#a49caa', '#d8d2dc', '#ffffff']);
  DRAW.tshotcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, DOSUN.tshot.wu); if (!casting(q, 'tshot') || u < .3) return;
      const C = club(q, CASTS.tshot), x = C.hx + C.dx * 34, y = C.hy + C.dy * 34;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 4 + 10 * u, 4 + 9 * u, .55 + .55 * u, 1.1); paint(g, QUARRY); } });
    },
  };
  // one blunt shaft of force with the air broken into three bows across it, a burst at its heart
  DRAW.tshot = {
    over(g, e) {
      const M = DOSUN.tshot, c = cos(e.a), s = sin(e.a), far = max(40, e.d), go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .36, e.dur); if (gone >= .98) return;
      const y0 = e.y - HIP, L = far * go, thin = 1 - .65 * gone, k = far / 250, at = (f, side) => [e.x + c * f - s * side, y0 + s * f + c * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 320, y0 - 320, e.x + 320, y0 + 320, e.t)) return;
        for (let f = 30; f <= L; f += 2.5) { const u = (f - 30) / max(1, far - 30), r = (6 + 8 * u) * thin, [x, y] = at(f, 0); blob(x, y, r, r, (.62 + .55 * u) * (1 - .25 * gone), .65); }
        for (let j = 0; j < 3; j++) {
          const X = (112 + j * 47) * k, R = (34 + j * 16) * (.6 + .4 * out(ramp(e.t, j * .03, .25 + j * .03))) * (1 + .18 * gone); if (X > L) continue;
          for (let a = -1.35; a <= 1.35; a += .014) { const r = max(1.8, (2 + (9 - j * 2) * Math.cos(a * 1.1)) * thin), [x, y] = at(X + Math.cos(a) * R * .55 - R * .12, sin(a) * R); blob(x, y, r, r, (1.2 - .18 * j) * (1 - .25 * gone), .7); }
        }
        const t = e.t - M.open * .5, h = 20 * ramp(t, 0, .05) * (1 - ramp(t, .14, .4));
        if (h > 3) { const [x, y] = at(min(L, 165 * k), 0); blob(x, y, h, h * .9, 1.25, 1); for (let i = 0; i < 9; i++) streak(x, y, i / 9 * TAU + .3, 0, h * (2 + (i % 2) * .6), h * .32, 1); }
        paint(g, QUARRY);
      });
      if (!e.calm && e.t < .06) { g.fillStyle = `rgba(255,255,255,${.2 * (1 - e.t / .06)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };
  DRAW.leapsmashcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, DOSUN.leapsmash.wu); if (!casting(q, 'leapsmash') || u < .3) return;
      const C = club(q, CASTS.leapsmash), x = C.hx + C.dx * 30, y = C.hy + C.dy * 30;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 4 + 11 * u, 4 + 10 * u, .55 + .55 * u, 1.1); paint(g, QUARRY); } });
    },
  };
  // the arc of the blow drawn through the air, running down into one dome of force and the ring under it
  DRAW.leapsmash = {
    ground(g, e) {
      const M = DOSUN.leapsmash, t = e.t - M.act, gone = ramp(t, .25, .7); if (t < 0 || gone >= .98) return;
      const [x, y] = e.spot, k = .4 + .6 * out(ramp(t, 0, .2)) + .12 * gone, thin = 1 - .7 * gone, cam = camOf(g);
      if (!field(cam, x - 170, y - 90, x + 170, y + 90, e.t)) return;
      for (let i = 0; i < 180; i++) { const a = i / 180 * TAU; blob(x + cos(a) * 100 * k, y + sin(a) * 52 * k, 7 * thin, 5.5 * thin, .9 * (1 - .3 * gone), .7); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + .25; for (let d = 0; d <= 1; d += .03) { const w = max(2.4, 8 * thin * (1 - d * .75)); blob(x + cos(a) * 100 * k * d, y + sin(a) * 52 * k * d, w, w * .75, (1.05 - .45 * d) * (1 - .3 * gone), .6); } }
      paint(g, QUARRY);
    },
    over(g, e) {
      const M = DOSUN.leapsmash, t = e.t - M.act, gone = ramp(t, .22, .65); if (gone >= .98) return;
      const [x, y] = e.spot, down = ramp(e.t, 0, M.act), thin = 1 - .65 * gone;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, x - 260, y - 230, x + 260, y + 80, e.t)) return;
        // the path of the head itself, taken down as he goes, and on into the spot where it lands
        const q = e.q, P = e.pts || (e.pts = []);
        if (t < 0 && e.t > .04 && casting(q, 'leapsmash')) { const C = club(q, CASTS.leapsmash); P.push([C.hx + C.dx * 24, C.hy + C.dy * 24 - hopOf(q, CASTS.leapsmash)]); }
        if (t >= 0 && !e.fell) { e.fell = 1; P.push([x, y]); }
        const skip = t < 0 ? max(0, P.length - 1) * max(0, down - .75) : (P.length - 1) * out(ramp(t, .05, .4));
        for (let i = floor(skip); i < P.length - 1; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], n = Math.ceil(hypot(bx - ax, by - ay) / 3) + 1; for (let j = 0; j <= n; j++) { const u = (i + j / n) / (P.length - 1), r = max(1.8, (2 + (t < 0 ? 6 : 6 + 10 * ramp(t, 0, .08)) * u * u) * thin); blob(ax + (bx - ax) * j / n, ay + (by - ay) * j / n, r, r, (.5 + .7 * u) * (1 - .25 * gone), .65); } }
        if (t >= 0) {
          const k = .35 + .65 * out(ramp(t, 0, .18)) + .14 * gone;
          for (let a = PI; a <= PI * 2; a += .008) blob(x + cos(a) * 94 * k, y + sin(a) * 78 * k, 7.5 * thin, 7.5 * thin, .95 * (1 - .3 * gone), .7);
          const h = 36 * (1 - ramp(t, .14, .5));
          if (h > 3) { blob(x, y, h, h * .65, 1.3, 1); for (let i = 0; i < 11; i++) streak(x, y, PI + i / 10 * PI, 0, (86 - (i % 2) * 24) * out(ramp(t, 0, .1)) * (.35 + .65 * h / 36), 11 * h / 36, 1); }
        }
        paint(g, QUARRY);
      });
      if (!e.calm && t >= 0 && t < .07) { g.fillStyle = `rgba(255,255,255,${.28 * (1 - t / .07)})`; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 1300, 800); }
    },
  };
  const SHANDORA = ENERGY.palette(['#1c0c08', '#5a2410', '#a85428', '#e09850', '#ffdca0', '#ffffff']);
  DRAW.serpentcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, KALGARA.serpent.wu); if (!casting(q, 'serpent') || u < .25) return;
      const C = club(q, CASTS.serpent), x = C.hx + C.dx * 22, y = C.hy + C.dy * 22;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 4 + 8 * u, 4 + 7 * u, .55 + .55 * u, 1.1); paint(g, SHANDORA); } });
    },
  };
  // the thrust, the coil turning round it and the great point at its head, all one body; it runs out and then follows its own point away
  DRAW.serpent = {
    over(g, e) {
      const M = KALGARA.serpent, c = cos(e.a), s = sin(e.a), far = max(70, e.d), go = out(ramp(e.t, 0, M.open)), gone = ramp(e.t, .4, e.dur); if (gone >= .98) return;
      const y0 = e.y - HIP, thin = 1 - .55 * gone, head = 26 + (far - 70) * go, tail = 20 + (head - 20) * gone * .85, turn = e.t * 16, at = (f, side) => [e.x + c * f - s * side, y0 + s * f + c * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 340, y0 - 340, e.x + 340, y0 + 340, e.t)) return;
        const L = max(1, far - 70);
        for (let f = tail; f <= head; f += 2.5) { const u = min(1, (f - 26) / L), r = max(1.8, (3 + 9 * max(0, u)) * thin), [x, y] = at(f, 0); blob(x, y, r, r, (.6 + .55 * max(0, u)) * (1 - .25 * gone), .65); }
        for (let f = max(tail, 40); f <= head; f += .7) { const u = min(1, (f - 40) / max(1, far - 84)), a = u * PI * 6 - turn * (1 - u), front = cos(a) > 0, r = max(1.8, (2.5 + 5 * u) * (front ? 1.15 : .75) * thin), [x, y] = at(f, sin(a) * (12 + 24 * u) * (1 + .25 * gone)); blob(x, y, r, r, (.6 + .4 * u) * (front ? 1.1 : .8) * (1 - .25 * gone), .7); }
        const h = 23 * thin * (.5 + .5 * go);
        for (let d = 0; d <= 56; d += 2.5) { const r = max(1.8, h * (1 - d / 56)), [x, y] = at(head + d, 0); blob(x, y, r, r, (1.05 + .25 * (1 - d / 56)) * (1 - .25 * gone), .7); }
        paint(g, SHANDORA);
      });
    },
  };
  DRAW.twinfangcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, KALGARA.twinfang.wu); if (!casting(q, 'twinfang') || u < .25) return;
      const C = club(q, CASTS.twinfang), x = C.hx + C.dx * 22, y = C.hy + C.dy * 22;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 4 + 9 * u, 4 + 8 * u, .55 + .55 * u, 1.1); paint(g, SHANDORA); } });
    },
  };
  // two blades ripped upward one after the other, both rooted in the sweep of the spear along the ground
  DRAW.twinfang = {
    over(g, e) {
      const M = KALGARA.twinfang, c = cos(e.a), s = sin(e.a), side = c < -.001 ? -1 : 1, y0 = e.y - HIP, gone = ramp(e.t, .6, e.dur); if (gone >= .98) return;
      const thin = 1 - .7 * gone, drift = 16 * out(ramp(e.t, .1, e.dur)), at = (lx, ly) => [e.x + c * lx - s * ly * side, y0 + s * lx + c * ly * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 290, y0 - 290, e.x + 290, y0 + 290, e.t)) return;
        const run = out(ramp(e.t, 0, M.at[0])), from = ramp(e.t, .3, .75);
        for (let u = from; u <= run && from < .98; u += .005) { const r = max(1.8, (2 + 8 * u) * thin), [x, y] = at(22 + u * 150, 8 + sin(u * PI) * 52); blob(x, y, r, r * .9, (.55 + .4 * u) * (1 - .3 * gone), .65); }
        for (const [i, [cx, sc]] of [[76, 1], [138, .78]].entries()) {
          const up = out(ramp(e.t, M.at[i] - .1, M.at[i] + .04)); if (up <= 0) continue;
          for (let u = 0; u <= up; u += .003) { const a = 1.25 - u * 2.7, r = max(1.8, (1.8 + 22 * sc * Math.pow(sin(u * PI * .92), 1.3)) * thin), [x, y] = at(cx + drift + cos(a) * 92 * sc, -18 + sin(a) * 92 * sc); blob(x, y, r, r, (.5 + .75 * sin(u * PI * .85)) * (1 - .3 * gone), .65); }
        }
        paint(g, SHANDORA);
      });
    },
  };
  const BLAZE = ENERGY.palette(['#1a0806', '#5a1404', '#b83408', '#f87818', '#ffd048', '#fffae0']);
  DRAW.burnarccharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BURN.burnarc.wu); if (!casting(q, 'burnarc') || u < .2) return;
      const C = club(q, CASTS.burnarc), x = C.hx + C.dx * 22, y = C.hy + C.dy * 22;
      around(g, q, e.cam, () => { if (!field(e.cam, x - 50, y - 60, x + 50, y + 50, e.t)) return; for (let d = 0; d <= 26 * u; d += 2) { const k = d / (26 * u + .01), r = max(1.7, (3 + 8 * u) * (1 - k)); blob(x + C.dx * d * .5 + sin(k * 7 - e.t * 30) * 3 * k, y + C.dy * d * .5 - d * .6, r, r, 1.1 - .35 * k, .65); } paint(g, BLAZE); });
    },
  };
  // one arc of flame coming over, thin where it began and heavy at its head, tongues tearing off its back, and its root still in the dial
  DRAW.burnarc = {
    over(g, e) {
      const c = cos(e.a), s = sin(e.a), side = c < -.001 ? -1 : 1, y0 = e.y - HIP, gone = ramp(e.t, .45, e.dur); if (gone >= .9) return;
      const thin = 1 - .85 * gone, grow = 1 + .08 * out(ramp(e.t, .15, e.dur)), at = (lx, ly) => [e.x + c * lx - s * ly * side, y0 + s * lx + c * ly * side];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 290, y0 - 290, e.x + 290, y0 + 290, e.t)) return;
        const A0 = -2.1, A1 = 1, head = A0 + (A1 - A0) * out(ramp(e.t, 0, .17)), from = A0 + (A1 - A0) * ramp(e.t, .3, .85) * .5;
        const pos = (a) => [6 + cos(a) * 148 * grow, sin(a) * 92 * grow];
        let n = 0;
        for (let a = from; a <= head && from < A1 - .03; a += .01, n++) {
          const u = (a - A0) / (A1 - A0), r = max(1.8, (2 + 21 * u * u) * thin), [lx, ly] = pos(a), [x, y] = at(lx, ly);
          blob(x, y, r, r, (.5 + .8 * u) * (1 - .3 * gone), .65);
          if (n % 24 === 0 && u > .2) { const dir = a - 1.1, len = (24 + 30 * u) * (.8 + .25 * sin(e.t * 31 + a * 9)) * thin; for (let d = 0; d <= len; d += 2.5) { const k = d / max(1, len), w = max(1.7, r * .75 * (1 - k)), [fx, fy] = at(lx + cos(dir) * d + sin(k * 7 + a * 9 - e.t * 24) * 4 * k, ly + sin(dir) * d - k * k * 10); blob(fx, fy, w, w * .9, (1 - .35 * k) * (1 - .3 * gone), .65); } }
        }
        // the root: from the spear out to where the blade is now
        if (gone < .9) { const [hx, hy] = pos(head), k = ramp(e.t, .2, .5); for (let d = k; d <= 1; d += .007) { const [x, y] = at(32 + (hx - 32) * d, hy * d), r = max(1.8, (3 + 15 * d) * thin); blob(x, y, r, r * .85, (.7 + .6 * d) * (1 - .3 * gone), .65); } }
        paint(g, BLAZE);
      });
    },
  };
  DRAW.burnwhirlcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, BURN.burnwhirl.wu); if (!casting(q, 'burnwhirl') || u < .2) return;
      const C = club(q, CASTS.burnwhirl), x = C.hx + C.dx * 22, y = C.hy + C.dy * 22;
      around(g, q, e.cam, () => { if (field(e.cam, x - 40, y - 40, x + 40, y + 40, e.t)) { blob(x, y, 4 + 10 * u, 4 + 9 * u, .55 + .6 * u, 1.1); paint(g, BLAZE); } });
    },
  };
  // the whirlwind: one ribbon of flame winding up and out round him. Its far side is painted under him and its near side over him
  function whirlfire(g, e, cam, near) {
    const x0 = e.q.x, y0 = e.q.y + 2, hi = out(ramp(e.t, 0, .3)), lo = ramp(e.t, .7, e.dur) * .9, gone = ramp(e.t, .78, e.dur), thin = 1 - .75 * gone, grow = .9 + .1 * hi + .12 * gone, turn = e.t * 15;
    if (gone >= .95 || !field(cam, x0 - 190, y0 - 210, x0 + 190, y0 + 90, e.t)) return;
    for (let i = 0; i <= 2400; i++) {
      const u = i / 2400; if (u < lo || u > hi) continue;
      const a = u * PI * 7.2 - turn, side = sin(a); if (near ? side < -.12 : side > .12) continue;
      const rx = (30 + 92 * u) * grow, x = x0 + cos(a) * rx, y = y0 + side * rx * .34 - u * 122, r = max(1.8, (2.5 + 12 * u) * (side > 0 ? 1.15 : .75) * min(1, (hi - u) * 9 + .15) * thin), heat = (.6 + .5 * u) * (side > 0 ? 1.1 : .82) * (1 - .3 * gone);
      blob(x, y, r, r * .85, heat, .65);
      if (i % 150 === 0 && u > .15) { const dir = -PI / 2 + cos(a) * .9, len = (20 + 26 * u) * (.8 + .25 * sin(e.t * 33 + i)) * thin; for (let d = 0; d <= len; d += 2.5) { const k = d / max(1, len), w = max(1.7, r * .7 * (1 - k)); blob(x + cos(dir) * d + sin(k * 7 + i - e.t * 24) * 4 * k, y + sin(dir) * d - k * k * 10, w, w * .85, heat * (1 - .3 * k), .65); } }
    }
    paint(g, BLAZE);
  }
  DRAW.burnwhirl = {
    ground(g, e) { whirlfire(g, e, camOf(g), false); },
    over(g, e) { whirlfire(g, e, e.cam, true); },
  };
  const SEAWATER = ENERGY.palette(['#06101e', '#0e2a4a', '#1c5a8a', '#38a0c4', '#a8e8f0', '#ffffff']);
  DRAW.torrentcharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, HODY.torrent.wu); if (!casting(q, 'torrent') || u < .25) return;
      const C = club(q, CASTS.torrent), x = C.hx + C.dx * 28, y = C.hy + C.dy * 28;
      around(g, q, e.cam, () => { if (field(e.cam, x - 34, y - 34, x + 34, y + 34, e.t)) { blob(x, y, 4 + 9 * u, 4 + 8 * u, .55 + .55 * u, 1.1); paint(g, SEAWATER); } });
    },
  };
  // three jets from one crown of water; they run out rippling, then are drawn back into it
  DRAW.torrent = {
    over(g, e) {
      const M = HODY.torrent, c = cos(e.a), s = sin(e.a), go = out(ramp(e.t, 0, M.open)), back = ramp(e.t, .45, e.dur), gone = ramp(e.t, .55, e.dur); if (gone >= .95) return;
      const y0 = e.y - HIP, hx = e.x + c * 30, hy = y0 + s * 30, thin = 1 - .65 * gone;
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 330, y0 - 330, e.x + 330, y0 + 330, e.t)) return;
        for (const [i, [da, l]] of M.lanes.entries()) {
          const ca = cos(e.a + da), sa = sin(e.a + da), len = max(20, e.d[i] - 28) * go * (1 - .85 * back);
          for (let d = 0; d <= len; d += 2.5) { const u = d / max(1, len), r = max(1.8, (4 + 8 * u) * (u < .8 ? 1 : (1 - u) / .2) * thin), w = sin(d * .085 - e.t * 34 + i * 2) * 3 * u; blob(hx + ca * d - sa * w, hy + sa * d + ca * w, r, r * .9, (.55 + .65 * u) * (1 - .25 * gone), .65); }
        }
        for (let v = -1; v <= 1; v += .04) blob(hx - s * v * 26 * go, hy + c * v * 26 * go, max(1.8, 6 * thin), max(1.8, 6 * thin), .9 * (1 - .3 * gone), .7);
        blob(hx + c * 3, hy + s * 3, 15 * thin, 13 * thin, 1.2 * (1 - .3 * gone), 1);
        paint(g, SEAWATER);
      });
    },
  };
  DRAW.sharkwavecharge = {
    over(g, e) {
      const q = e.q, u = ramp(e.t, 0, HODY.sharkwave.wu); if (!casting(q, 'sharkwave') || u < .2) return;
      const C = club(q, CASTS.sharkwave), x = C.hx + C.dx * 28, y = C.hy + C.dy * 28;
      around(g, q, e.cam, () => { if (field(e.cam, x - 40, y - 40, x + 40, y + 40, e.t)) { blob(x, y, 4 + 12 * u, 4 + 11 * u, .55 + .6 * u, 1.1); paint(g, SEAWATER); } });
    },
  };
  // the wake along the ground, and at its head the back and fin of a shark standing up out of it, all one water
  DRAW.sharkwave = {
    over(g, e) {
      const M = HODY.sharkwave, c = cos(e.a), s = sin(e.a), far = max(60, e.d), go = ramp(e.t, 0, M.run), gone = ramp(e.t, .65, e.dur); if (gone >= .96) return;
      const y0 = e.y + 10, F = 30 + (far - 30) * go + 14 * gone, k = (.4 + .6 * out(ramp(e.t, 0, .25))) * (1 - .75 * gone), thin = 1 - .65 * gone, at = (f, up) => [e.x + c * f, y0 + s * f - up];
      around(g, e.q, e.cam, () => {
        if (!field(e.cam, e.x - 340, y0 - 340, e.x + 340, y0 + 340, e.t)) return;
        const start = 28 + max(0, F - 70) * gone * .85;
        for (let f = start; f <= F; f += 2.5) { const u = (f - 28) / max(1, F - 28), r = max(1.8, (4 + 17 * u) * thin), [x, y] = at(f, -sin(u * 22 - e.t * 26) * 4 * u); blob(x, y, r, r * .75, (.55 + .55 * u) * (1 - .2 * gone), .65); }
        for (let v = 0; v <= 1; v += .004) { const back = min(F - 28, 74 * v * v * k), up = 118 * k * sin(v * PI / 2) * v + 8, r = max(1.8, 33 * (1 - v * .93) * k), [x, y] = at(F - back, up); blob(x, y, r, r, (1.1 - .25 * v) * (1 - .2 * gone), .65); const [x2, y2] = at(F - back - 22 * (1 - v) * k, up - 20 * (1 - v) * k); blob(x2, y2, r * .9, r * .9, .8 * (1 - .2 * gone), .65); }
        for (let v = 0; v <= 1; v += .005) { const a = v * PI, [x, y] = at(F + 18 * k - v * 5 + sin(a) * 14 * k, v * 50 * k); blob(x, y, max(1.7, 14 * (1 - v) * k), max(1.7, 12 * (1 - v) * k), .95 * (1 - .2 * gone), .65); }
        paint(g, SEAWATER);
      });
    },
  };
  SWORDS.add({ by: { hodytrident: ['torrent', 'sharkwave'], burnblade: ['burnarc', 'burnwhirl'], kalgaraspear: ['serpent', 'twinfang'], dosunhammer: ['tshot', 'leapsmash'], neptunetrident: ['kingthrust', 'abyss'], heatjavelin: ['heatsweep', 'heatpierce'], senriku: ['snipe', 'thousand'], burnbazooka: ['burstshell', 'tripleshell'], gintonfa: ['whirlballs', 'demonsmash'], hassaikai: ['hass1', 'hass2'], takeru: ['take1', 'take2'], ragnir: ['thor', 'izuchi'], climatact: ['lance', 'ring'], kurokabuto: ['devil', 'firebird'], mogura: ['jabs', 'drill'], jitte: ['seastone', 'tidal'], alvidamace: ['ironswing', 'twister'], nonosama: ['goldbolt', 'goldsky'], sabopipe: ['pipestorm', 'pipegale'], kumadoristaff: ['kspiral', 'kchime'], onitake: ['onisweep', 'onicrush'], daisenso: ['blastwheel', 'pointblank'], fukaboshi: ['maelstrom', 'seafall'], beckman: ['longshot', 'volley'], izopistol: ['ricochet', 'weave'], mr4bat: ['punkknock', 'cleanup'], kalifawhip: ['whirl', 'cage'], sadiwhip: ['flurry', 'viper'], ironfist: ['quake', 'cannon'], ganfalllance: ['gale', 'dive'] }, moves: { ...HASS, ...TAKE, ...RAG, ...CLIMA, ...KABUTO, ...POLE, ...JITTE, ...MACE, ...NONO, ...PIPE, ...KUMA, ...ONI, ...KRIEG, ...FUKA, ...BECK, ...IZO, ...BAT, ...WHIP, ...SADI, ...FIST, ...LANCE, ...TONFA, ...BAZ, ...AUGUR, ...SHURA, ...NEPTUNE, ...DOSUN, ...KALGARA, ...BURN, ...HODY }, casts: CASTS, draw: DRAW });
})();
