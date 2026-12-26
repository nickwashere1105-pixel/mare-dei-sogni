// Mare dei Sogni: the Ya Ya no Mi, an arrow fruit of our own (ya = arrow). Everything of this fruit goes in this file, through FRUITKIT.add: see docs/fruits/ya.md
// Built one move at a time, each one shown before the next. Done: the basic attacks
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: a dart from each palm, a thick shaft driven out point-blank, then a great bolt. With a weapon: its own blows, and every fourth one looses an arrow
  const M1 = [
    { m: .8, wu: .13, act: .08, rec: .17, stam: 10, stag: 10, knock: 30, parts: 'yashot', shot: 'dart' },
    { m: .85, wu: .13, act: .08, rec: .17, stam: 10, stag: 10, knock: 30, parts: 'yashot', shot: 'dart' },
    { m: 1, wu: .15, act: .1, rec: .22, stam: 11, stag: 18, range: 50, arc: 70, knock: 90, lunge: 9 },
    { m: 1.35, wu: .28, act: .1, rec: .36, stam: 16, stag: 32, knock: 140, parts: 'yashot', shot: 'bolt', fx: 'smash' },
  ];
  // how each arrow flies: speed, how far, half width of what it hits, length and thickness of the picture, does it go through
  const SHOT = {
    dart: { speed: 620, range: 130, half: 9, len: 26, fat: 1, pierce: false },
    bolt: { speed: 700, range: 190, half: 16, len: 56, fat: 2, pierce: true },
    loose: { speed: 660, range: 160, half: 11, len: 36, fat: 1.4, pierce: true },
  };
  const LOOSE = .6; // the arrow of a weapon's fourth blow: this share of the blow
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length; return { cast: 'yam' + (n + 1), mv: { ...M1[n] } };
  }
  function veto(kind, mv, p) { if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0 && p.combo % 4 === 3) mv.ya4 = 1; return null; }

  // every arrow in the air. A friend's arrows are only pictures: their own machine does their harm
  const ARROWS = [], BURSTS = [];
  // the way it will go: the way the pirate faces, bent a little toward an enemy that is nearly there
  function aim(p, range, W) {
    let a = p.face, best = .3;
    for (const e of W.targets()) { const d = hypot(e.x - p.x, e.y - p.y), to = atan2(e.y - p.y, e.x - p.x), off = abs(atan2(sin(to - p.face), cos(to - p.face))); if ((e === p.lock || off < best) && d < range + e.r && off < .8) { best = e === p.lock ? 0 : off; a = to; } }
    return a;
  }
  // the strips of the two hands swing round opposite sides
  const side = (clip) => (clip === 'cast:yam2' ? -5 : clip === 'cast:yam4' ? 0 : 5);
  function loose(p, kind, a, mv, W, clip, ghost) {
    const S = SHOT[kind], c = cos(a), s = sin(a), o = side(clip), bend = clip === 'cast:yam2' ? -18 : 18;
    const A = { p, mv, W, kind, a, bend, x: p.x + c * 14 - s * o, y: p.y + s * 10 + c * o * .6, left: S.range, gone: 0, hit: new Set(), ghost, born: performance.now() };
    A.x0 = A.x; A.y0 = A.y; ARROWS.push(A); return A;
  }
  function twang(W, kind) {
    if (kind === 'bolt') { W.tone(150, .3, 'sawtooth', .09, -90); W.tone(520, .12, 'triangle', .07, -300); W.noise(.28, .12, 1800); }
    else { W.tone(380, .1, 'triangle', .04, -240); W.noise(.14, .1, 4200); }
  }
  function shot(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(mv.shot === 'bolt' ? 260 : 700, mv.wu, 'sine', .03, mv.shot === 'bolt' ? 420 : 300); }
    if (p.t < mv.wu || mv.loosed) return;
    mv.loosed = 1; const S = SHOT[mv.shot]; p.face = aim(p, S.range, W); loose(p, mv.shot, p.face, mv, W, mv.clip, false); twang(W, mv.shot);
    if (mv.shot === 'bolt') { W.shake(5); }
  }
  function tick(p, dt, W) {
    const mv = p.move;
    if (p.state !== 'attack' || !mv) return;
    if (mv.ya4 && !mv.loosed && p.t >= mv.wu) { mv.loosed = 1; loose(p, 'loose', aim(p, SHOT.loose.range, W), { ...mv, atk: mv.atk * LOOSE, knock: 60 }, W, mv.clip, false); twang(W, 'loose'); }
    // the thick shaft of the third blow is heard as it snaps out
    if (mv.clip === 'cast:yam3' && !mv.snap && p.t >= mv.wu) { mv.snap = 1; W.tone(130, .16, 'square', .07, -70); W.noise(.12, .08, 1100); }
  }
  // a burst where an arrow ends, and (stuck) the arrow left standing for a moment
  const end = (A, how, x, y) => { BURSTS.push({ p: A.p, bend: A.bend, x, y, a: A.a, kind: A.kind, how, t0: performance.now(), seed: floor(A.born) % 89 }); };
  function world(W, dt) {
    for (let i = ARROWS.length - 1; i >= 0; i--) {
      const A = ARROWS[i], S = SHOT[A.kind], c = cos(A.a), s = sin(A.a); let move = min(S.speed * dt, A.left), done = false;
      while (move > 0 && !done) {
        const d = min(6, move), x = A.x + c * d, y = A.y + s * d; move -= d;
        if (!W.clear(A.x, A.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r)) { end(A, 'stick', A.x, A.y); done = true; break; }
        A.x = x; A.y = y; A.left -= d; A.gone += d;
        for (const e of W.targets()) {
          if (A.hit.has(e) || hypot(e.x - A.x, e.y - A.y) > S.half + e.r) continue;
          A.hit.add(e); end(A, 'hit', e.x - c * e.r * .5, e.y - s * e.r * .5);
          if (!A.ghost && A.p.state !== 'dead') { W.damage(e, A.mv, A.a); W.freeze(A.kind === 'dart' ? .035 : .09); if (A.kind === 'bolt') { W.shake(8); W.tone(90, .25, 'square', .12, -50); W.noise(.2, .14, 700); } }
          if (!S.pierce) { done = true; break; }
        }
      }
      if (!done && A.left <= 0) { end(A, 'stick', A.x, A.y); done = true; }
      if (done) ARROWS.splice(i, 1);
    }
  }

  // ---------- the body ----------
  const palm = (a, b, y) => [[0, {}], [.55, { [a]: [-4, y + 1], [b]: [5, 4], lean: -2, crouch: 1, wide: 3 }], [1, { [a]: [12, y], [b]: [-4, 5], lean: 4, crouch: 2, wide: 5 }], [1.5, { [a]: [11, y - 1], [b]: [-4, 5], lean: 2, crouch: 2, wide: 5 }], [2.3, { [a]: [8, y], [b]: [0, 5], lean: 1, crouch: 1, wide: 3 }], [3, {}]];
  const casts = {
    yam1: palm('r', 'l', 1),
    yam2: palm('l', 'r', 1),
    // the whole shoulder goes in behind the shaft
    yam3: [[0, {}], [.6, { r: [-6, 3], l: [6, 3], lean: -5, crouch: 4, wide: 6 }], [1, { r: [12, 3], l: [-6, 5], lean: 8, crouch: 3, wide: 8 }], [1.8, { r: [12, 3], l: [-6, 5], lean: 6, crouch: 3, wide: 7 }], [2.4, { r: [6, 4], l: [-2, 5], lean: 2, crouch: 2, wide: 4 }], [3, {}]],
    // an archer with no bow: one arm held out, the other drawn back to the cheek
    yam4: [[0, {}], [.3, { l: [11, 0], r: [8, 0], lean: 0, crouch: 2, wide: 6 }], [.75, { l: [12, -1], r: [-3, -1], lean: -3, crouch: 4, wide: 8 }], [1, { l: [12, -1], r: [-6, -1], lean: -4, crouch: 4, wide: 8 }], [1.15, { l: [11, 0], r: [-9, -2], lean: -8, crouch: 3, wide: 9 }], [2.2, { l: [10, 1], r: [-8, 0], lean: -5, crouch: 3, wide: 8 }], [3, {}]],
  };

  // ================= pictures: white paper =================
  // strips of folded paper that rise from the ground at the pirate's feet and end in a flat point. Outlined in a darker shade of their own colour
  const C = { edge: '#5d668a', white: '#ffffff', paper: '#eef0f6', fold: '#c3cade', deep: '#9aa4c2' };
  const dot = (g, x, y, w, col) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, w); };
  const ring = (g, x, y, r, a, col, gap) => { const c = cos(a), s = sin(a), n = max(10, round(r * 1.4)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && i % gap === 0) continue; const b = i / n * PI * 2, u = cos(b) * r * .4, v = sin(b) * r; g.fillRect(ev(x + u * c - v * s), ev(y + u * s + v * c), 2, 2); } };
  // a scrap of paper turning as it falls: flat, edge on, flat
  function scrap(g, x, y, k, big) {
    const q = ((k % 4) + 4) % 4, w = big ? 6 : 4, W2 = q === 1 || q === 3 ? 2 : w, H = q === 2 || q === 0 ? 2 : w;
    g.fillStyle = C.edge; g.fillRect(ev(x) + 2, ev(y) + 2, W2, H); g.fillStyle = q === 0 ? C.white : q === 2 ? C.fold : C.paper; g.fillRect(ev(x), ev(y), W2, H);
  }
  // the way of a strip: out of the ground, round behind, and on to where its point is. A few straight lengths with sharp folds, never a smooth tube
  function path(bx, by, hx, hy, a, bend, wave, n) {
    const c = cos(a), s = sin(a), x1 = bx - c * 20 - s * bend, y1 = by - 2 - s * 10 + c * bend * .5, x2 = hx - c * 34, y2 = hy - s * 34 + bend * .9, P = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, m = 1 - t, x = m * m * m * bx + 3 * m * m * t * x1 + 3 * m * t * t * x2 + t * t * t * hx, y = m * m * m * by + 3 * m * m * t * y1 + 3 * m * t * t * y2 + t * t * t * hy;
      const w = i === 0 || i === n ? 0 : (i % 2 ? 1 : -1) * wave; P.push([x - s * w, y + c * w]);
    }
    return P;
  }
  // the strip itself, from one share of its way to another. Each length shows the other face of the paper
  function ribbon(g, P, w0, w1, from = 0, to = 1) {
    const n = P.length - 1;
    for (const pass of [0, 1]) for (let i = floor(from * n); i < ceil(to * n); i++) {
      const [ax, ay] = P[i], [bx, by] = P[i + 1], L = max(1, ceil(hypot(bx - ax, by - ay) / 2));
      for (let j = 0; j <= L; j++) {
        const t = (i + j / L) / n; if (t < from || t > to) continue;
        const w = max(2, ev(w0 + (w1 - w0) * t)), x = ax + (bx - ax) * j / L, y = ay + (by - ay) * j / L;
        if (!pass) { g.fillStyle = C.edge; g.fillRect(ev(x - w / 2) - 2, ev(y - w / 2) - 2, w + 4, w + 4); continue; }
        g.fillStyle = i % 2 ? C.paper : C.white; g.fillRect(ev(x - w / 2), ev(y - w / 2), w, w);
        if (w > 3) { g.fillStyle = i % 2 ? C.deep : C.fold; g.fillRect(ev(x - w / 2), ev(y + w / 2) - 2, w, 2); }
      }
    }
  }
  // the point: a flat paper head with two barbs and a crease down the middle
  const STEPS = 48, CACHE = new Map();
  const angleStep = (a) => ((round(a / (PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
  function shade(u, v, len) {
    const h = len / 2, av = abs(v); if (u > h || u < -h) return null;
    const w = (h - u) * .52; if (av > w || u + h < (len * .34 - av) * .9) return null; // the notch at the back
    return av < 1 ? C.deep : v < 0 ? (av > w - 2.5 ? C.paper : C.white) : C.fold;
  }
  function headPic(len, step) {
    const key = len + ':' + step; let c = CACHE.get(key); if (c) return c;
    const a = step / STEPS * PI * 2, ca = cos(a), sa = sin(a), n = ceil((len / 2 + 8) / 2), w = n * 2 + 1;
    const at = (i, j) => { const X = (i - n) * 2, Y = (j - n) * 2; return shade(X * ca + Y * sa, -X * sa + Y * ca, len); };
    c = document.createElement('canvas'); c.width = c.height = w * 2; const g = c.getContext('2d');
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      let col = at(i, j);
      if (!col) { if (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) col = C.edge; else continue; }
      g.fillStyle = col; g.fillRect(i * 2, j * 2, 2, 2);
    }
    if (CACHE.size > 400) CACHE.clear(); CACHE.set(key, c); return c;
  }
  // its tip lands len / 2 ahead of x, y
  const head = (g, x, y, len, a) => { const c = headPic(max(10, round(len / 2) * 2), angleStep(a)); g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2)); };
  // where the paper comes out of the ground: a torn ring and short points standing up round the feet
  function base(g, x, y, now, k, big) {
    const R = (big ? 18 : 12) * min(1, k * 2.2), step = floor(now / 55);
    g.fillStyle = C.edge; for (let i = 0; i < 24; i++) { if ((i + step) % 6 === 0) continue; const b = i / 24 * PI * 2; g.fillRect(ev(x + cos(b) * R), ev(y + sin(b) * R * .42), 4, 2); }
    for (let i = 0; i < (big ? 9 : 5); i++) {
      const b = i / (big ? 9 : 5) * PI * 2 + .6, X = x + cos(b) * R, Y = y + sin(b) * R * .42, h = (big ? 12 : 8) * min(1, k * 1.8) * (.6 + .4 * rnd(i + step));
      for (let j = 0; j < h; j += 2) { const w = max(2, ev((1 - j / h) * (big ? 6 : 4))); g.fillStyle = C.edge; g.fillRect(ev(X - w / 2) - 2, ev(Y - j) - 2, w + 4, 4); g.fillStyle = j < h * .5 ? C.fold : C.white; g.fillRect(ev(X - w / 2), ev(Y - j), w, 2); }
    }
  }

  const HIGH = 24; // how high above the ground an arrow flies
  // how wide the strip is at the ground and at the point, and how hard it is folded
  const LOOK = { dart: { w0: 6, w1: 4, wave: 3, head: 18 }, bolt: { w0: 10, w1: 8, wave: 6, head: 40 }, loose: { w0: 8, w1: 6, wave: 4, head: 26 }, shaft: { w0: 10, w1: 10, wave: 5, head: 34 } };
  const bendOf = (clip) => (clip === 'cast:yam2' ? -18 : 18);
  // the whole strip for a point standing at x, y (on the ground) high h
  const strip = (p, x, y, a, bend, wave, now) => path(p.x, p.y - 1, x - cos(a) * 6, y - sin(a) * 6, a, bend, wave + sin(now / 45) * 1.5, 8);
  function tail(g, A, now) { const L = LOOK[A.kind]; ribbon(g, strip(A.p, A.x, A.y - HIGH, A.a, A.bend, L.wave, now), L.w0, L.w1); base(g, A.p.x, A.p.y, now, 1, A.kind === 'bolt'); }
  function flight(g, A, now) {
    const L = LOOK[A.kind], c = cos(A.a), s = sin(A.a), x = A.x, y = A.y - HIGH, step = floor(now / 40);
    head(g, x, y, L.head, A.a);
    for (let i = 0; i < (A.kind === 'bolt' ? 9 : 4); i++) { const d = 8 + rnd(i + step) * min(A.gone, 60), o = (rnd(i + step + 7) - .5) * (A.kind === 'bolt' ? 30 : 16); scrap(g, x - c * d - s * o, y - s * d + c * o, i + step, A.kind === 'bolt' && i % 3 === 0); }
    if (A.kind === 'bolt') ring(g, x + c * 8, y + s * 8, 20 + (step % 2) * 3, A.a, C.white, 3);
  }
  // the end of a flight: the paper bursts into scraps and the strip is pulled back down into the ground
  function burst(g, q, now) {
    const age = now - q.t0, f = floor(age / 45), L = LOOK[q.kind], big = q.kind === 'bolt', x = q.x, y = q.y - HIGH;
    if (age < 200) { const left = 1 - age / 200; ribbon(g, strip(q.p, q.x, y, q.a, q.bend, L.wave * left, now), L.w0 * (.4 + .6 * left), L.w1 * left + 2, 0, left); }
    if (q.how === 'stick' && age < 120) head(g, x, y, L.head * (1 - age / 200), q.a);
    if (q.how === 'hit') {
      if (f < 4) for (let i = 0; i < (big ? 8 : 5); i++) { const b = i / (big ? 8 : 5) * PI * 2 + q.a + .3, R = (big ? 40 : 22) * (.7 + f * .2); for (let d = 4 + f * 6; d < R; d += 2) dot(g, x + cos(b) * d, y + sin(b) * d, d < R * .55 && f < 2 ? 4 : 2, d < R * .6 ? C.white : C.fold); }
      if (f < 6) ring(g, x, y, (big ? 14 : 8) + f * (big ? 7 : 4), q.a, C.white, f > 2 ? 3 : 0);
    }
    for (let i = 0; i < (big ? 18 : 8) && age < 500; i++) { const b = q.a + (rnd(i + q.seed) - .5) * (q.how === 'hit' ? 2.8 : 6), t = age / 1000, v = (50 + 110 * rnd(i + q.seed + 3)) * (big ? 1.4 : 1), d = v * t * (1 - t * .8); scrap(g, x + cos(b) * d + sin(t * 18 + i) * 4, y + sin(b) * d + t * t * 90, i + floor(age / 60), big && i % 3 === 0); }
  }
  // before it is loosed: the paper breaks out of the ground, climbs round the pirate and its point swings to the front
  function sprout(g, G, now) {
    const { m, p, a } = G, u = clamp(p.t / m.wu, 0, 1), L = LOOK[m.shot], big = m.shot === 'bolt', c = cos(a), s = sin(a);
    const P = path(p.x, p.y - 1, p.x + c * 10, p.y + s * 8 - HIGH, a, G.bend * 1.6, L.wave, 8), k = min(1, u * 1.2), i = min(P.length - 2, floor(k * 8)), j = k * 8 - i;
    base(g, p.x, p.y, now, u, big); ribbon(g, P, L.w0, L.w1, 0, k);
    const [ax, ay] = P[i], [bx, by] = P[i + 1];
    if (u > .12) head(g, ax + (bx - ax) * j, ay + (by - ay) * j, L.head * (.5 + .5 * u), u > .85 ? a : atan2(by - ay, bx - ax));
    for (let n = 0; n < (big ? 10 : 4); n++) { const q = (now / 260 + rnd(n)) % 1; scrap(g, p.x + (rnd(n + 9) - .5) * (big ? 52 : 34), p.y - q * (big ? 46 : 28), floor(now / 70) + n); }
  }
  // the thick arrow of the third blow: it whips out of the ground to its full length, holds, and draws back down
  function thrust(g, G, now) {
    const { m, p, a } = G, t = p.t - m.wu, c = cos(a), s = sin(a), L = LOOK.shaft; if (t < -m.wu || t > m.act + m.rec * .7) return;
    const back = clamp((t - m.act) / (m.rec * .7), 0, 1), reach = (t < 0 ? 8 + 10 * (1 + t / m.wu) : [36, 52, 58, 54][min(3, floor(t / .025))]) * (1 - back * back);
    const x = p.x + c * reach, y = p.y + s * reach * .8 - HIGH + back * 16;
    base(g, p.x, p.y, now, clamp(1 + t / m.wu, 0, 1) * (1 - back), true);
    const P = strip(p, x, y, a, 22, t < 0 ? 2 : L.wave * (1 - back), now); ribbon(g, P, L.w0, L.w1, 0, t < 0 ? clamp(1 + t / m.wu, 0, 1) : 1);
    if (t < 0) return;
    head(g, x, y, L.head, a);
    const f = floor(t / .04); if (f < 5) { const tx = x + c * L.head * .5, ty = y + s * L.head * .5; ring(g, tx - c * 6, ty - s * 6, 10 + f * 5, a, C.white, f > 2 ? 3 : 0); for (let i = 0; i < 8; i++) { const b = a + (i - 3.5) * .5, d = 8 + f * 7; scrap(g, tx + cos(b) * d, ty + sin(b) * d, i + f); } }
  }

  const SPROUTS = new Map(), SEEN = new WeakMap();
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'ya' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (!on || p.state !== 'attack' || !m) return false;
    const own = /^cast:yam/.test(clip || ''), fourth = !own && /^light\d/.test(clip || '') && (m.ya4 || (!me && m.c > 0 && m.c % 4 === 0));
    if (!own && !fourth) return false;
    // a friend's arrows: our own picture of them, loosed when theirs would be
    if (!me && (fourth || (own && clip !== 'cast:yam3')) && p.t >= m.wu) { const was = SEEN.get(p); if (!was || was.m !== m || p.t < was.t - .1) loose(p, fourth ? 'loose' : M1[+clip.slice(8) - 1].shot, p.face, m, W, clip, true); SEEN.set(p, { m, t: p.t }); }
    if (!own) return false;
    const n = +clip.slice(8), mv = M1[n - 1];
    SPROUTS.set(p, { p, m: { ...m, wu: m.wu || mv.wu, act: m.act || mv.act, rec: m.rec || mv.rec, shot: mv.shot }, n, bend: bendOf(clip), a: p.face, seen: now });
    return false;
  }
  // the strips are behind the pirate, their points in front
  function things(add, g, now, W) {
    for (const [p, G] of SPROUTS) {
      if (p.state !== 'attack' || now - G.seen > 200 || p.t < 0) { SPROUTS.delete(p); continue; }
      const z = p.y + (sin(G.a) > -.3 ? -1 : 1);
      if (G.n === 3) add(z, () => thrust(g, G, now)); else if (p.t < G.m.wu) add(z, () => sprout(g, G, now));
    }
    for (const A of ARROWS) { add(A.p.y - 1, () => tail(g, A, now)); add(A.y + 8, () => flight(g, A, now)); }
    for (let i = BURSTS.length - 1; i >= 0; i--) if (now - BURSTS[i].t0 > 500 || now < BURSTS[i].t0) BURSTS.splice(i, 1);
    for (const q of BURSTS) add(q.y + 40, () => burst(g, q, now));
  }
  const drop = (L, p) => { for (let i = L.length - 1; i >= 0; i--) if (L[i].p === p) L.splice(i, 1); };

  K.add({
    id: 'ya',
    fruit: {
      name: 'Ya Ya no Mi', type: 'Paramecia', rarity: 'epic', color: '#eef0f6', dark: '#5d668a', role: 'Arrows and control', off: true,
      moves: [],
      passive: '', desc: 'A paper-white fruit whose stem ends in a point. Arrows of paper rise from under whoever eats it.',
    },
    icons: { fruit_ya: ['....k....', '...kkk...', '....k....', '..ccccc..', '.cc.c.cc.', 'cccc.cccc', 'cc.ccc.cc', '.ccccccc.', '..ccccc..'] },
    casts, attack, veto, tick, run: { 'cast:yam1': shot, 'cast:yam2': shot, 'cast:yam4': shot }, world, body, things, style: 'Arrow Arms',
    reset: (p) => { drop(ARROWS, p); drop(BURSTS, p); SPROUTS.delete(p); }, leave: () => { ARROWS.length = 0; BURSTS.length = 0; SPROUTS.clear(); },
    _: { ARROWS, BURSTS, SPROUTS },
  });
})();
