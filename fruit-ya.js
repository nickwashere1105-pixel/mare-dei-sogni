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
  // where it leaves the body: the right hand is a little to one side, the left to the other
  const side = (clip) => (clip === 'cast:yam2' ? -5 : clip === 'cast:yam4' ? 0 : 5);
  function loose(p, kind, a, mv, W, clip, ghost) {
    const S = SHOT[kind], c = cos(a), s = sin(a), o = side(clip);
    const A = { p, mv, W, kind, a, x: p.x + c * 14 - s * o, y: p.y + s * 10 + c * o * .6, left: S.range, gone: 0, hit: new Set(), ghost, born: performance.now() };
    A.x0 = A.x; A.y0 = A.y; ARROWS.push(A); return A;
  }
  function twang(W, kind) {
    if (kind === 'bolt') { W.tone(150, .3, 'sawtooth', .09, -90); W.tone(520, .12, 'triangle', .07, -300); W.noise(.28, .12, 1800); }
    else { W.tone(380, .1, 'triangle', .07, -240); W.noise(.1, .06, 3200); }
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
  const end = (A, how, x, y) => { BURSTS.push({ x, y, a: A.a, kind: A.kind, how, t0: performance.now(), seed: floor(A.born) % 89 }); };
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

  // ================= pictures: teal shafts, gold heads, broad pale feathers =================
  // outlined in a darker shade of their own colour (black is for bodies)
  const C = { edge: '#0b3b46', dark: '#14707a', mid: '#23b3a8', lite: '#9ff2dc', gold: '#ffc63d', goldD: '#a86a10', goldL: '#fff0a8', feather: '#e8fff6', featherD: '#7fd8c6', white: '#ffffff' };
  const STEPS = 48, CACHE = new Map();
  const angleStep = (a) => ((round(a / (PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
  // the arrow lying toward +x, tip at (len/2, 0). u = along, v = across. Returns the colour there, or null
  function shade(u, v, len, fat) {
    const h = len / 2, av = abs(v), headL = min(len * .42, 9 + fat * 5), headW = 3.5 + fat * 3, shaft = 1.1 + fat * .9;
    if (u > h || u < -h) return null;
    if (u > h - headL) { // the head: a broad leaf with a bright ridge
      const k = (h - u) / headL, w = headW * (k < .75 ? k / .75 : 1 - (k - .75) * 1.6);
      if (av <= w) return av < 1 ? C.goldL : v < 0 ? C.gold : C.goldD;
    }
    const fl = min(len * .36, 8 + fat * 5), back = u + h; // the feathers, swept back and notched
    if (back < fl) {
      const w = shaft + (3 + fat * 2.6) * min(1, (fl - back) / (fl * .45));
      if (av <= w && back > (av - shaft) * .55) return av <= shaft ? C.dark : (floor((back + av) / 3) % 2 ? C.feather : C.featherD);
    }
    if (u > h - headL * .5) return null;
    if (u > h - headL - 4 && u <= h - headL && av <= shaft + 1) return C.gold; // a band where head meets shaft
    if (av <= shaft) return v < -shaft * .3 ? C.lite : v < shaft * .4 ? C.mid : C.dark;
    return null;
  }
  // one picture for this length, thickness and direction (painted so, never a finished picture turned round)
  function arrowPic(len, fat, step) {
    const key = len + ':' + fat + ':' + step; let c = CACHE.get(key); if (c) return c;
    const a = step / STEPS * PI * 2, ca = cos(a), sa = sin(a), n = ceil((len / 2 + 8) / 2), w = n * 2 + 1;
    const at = (i, j) => { const X = (i - n) * 2, Y = (j - n) * 2; return shade(X * ca + Y * sa, -X * sa + Y * ca, len, fat); };
    c = document.createElement('canvas'); c.width = c.height = w * 2; const g = c.getContext('2d');
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      let col = at(i, j);
      if (!col) { if (at(i + 1, j) || at(i - 1, j) || at(i, j + 1) || at(i, j - 1)) col = C.edge; else continue; }
      g.fillStyle = col; g.fillRect(i * 2, j * 2, 2, 2);
    }
    if (CACHE.size > 600) CACHE.clear(); CACHE.set(key, c); return c;
  }
  const arrow = (g, x, y, len, fat, a) => { const c = arrowPic(max(8, round(len / 2) * 2), fat, angleStep(a)); g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2)); };
  const dot = (g, x, y, w, col) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, w); };
  const streak = (g, x, y, a, from, to, w, col) => { g.fillStyle = col; for (let d = from; d < to; d += 2) g.fillRect(ev(x + cos(a) * d), ev(y + sin(a) * d), w, w); };
  const ring = (g, x, y, r, a, col, gap) => { const c = cos(a), s = sin(a), n = max(10, round(r * 1.4)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && i % gap === 0) continue; const b = i / n * PI * 2, u = cos(b) * r * .4, v = sin(b) * r; g.fillRect(ev(x + u * c - v * s), ev(y + u * s + v * c), 2, 2); } };
  function star(g, x, y, f, R, n, turn) {
    if (f > 3) return;
    for (let i = 0; i < n; i++) { const b = i / n * PI * 2 + turn, L = R * (i % 2 ? .6 : 1) * (.7 + f * .2), near = 2 + f * R * .22; for (let d = near; d < L; d += 2) dot(g, x + cos(b) * d, y + sin(b) * d, d < L * .5 && f < 2 ? 4 : 2, d < L * .55 ? C.white : C.goldL); }
  }

  const HIGH = 24; // how high above the ground an arrow flies
  function flight(g, A, now) {
    const S = SHOT[A.kind], x = A.x, y = A.y - HIGH, big = A.kind === 'bolt', back = min(A.gone, big ? 90 : 46), c = cos(A.a), s = sin(A.a), step = floor(now / 40);
    // the light it drags behind: three threads, the middle one longest
    for (const [o, k, col, w] of [[0, 1, C.lite, big ? 4 : 2], [big ? 8 : 5, .6, C.mid, 2], [big ? -8 : -5, .6, C.mid, 2]]) streak(g, x - s * o, y + c * o, A.a + PI, S.len * .4, S.len * .4 + back * k, w, col);
    if (big) {
      streak(g, x - s * 3, y + c * 3, A.a + PI, S.len * .3, S.len * .3 + back * .8, 2, C.gold);
      for (let i = 0; i < 2; i++) { const d = 26 + ((step * 14 + i * 34) % 68); if (d < A.gone) ring(g, x - c * d, y - s * d, 10 + d * .22, A.a, d < 40 ? C.white : C.lite, 4); }
      ring(g, x + c * (S.len * .35), y + s * (S.len * .35), 17 + (step % 2) * 2, A.a, C.lite, 3);
    }
    for (let i = 0; i < (big ? 12 : 5); i++) { const d = rnd(i + step) * back, o = (rnd(i + step + 7) - .5) * (big ? 26 : 12); dot(g, x - c * d - s * o, y - s * d + c * o, 2, i % 2 ? C.goldL : C.feather); }
    arrow(g, x, y, S.len, S.fat, A.a);
    dot(g, x + c * S.len * .5, y + s * S.len * .5, 2, C.white);
  }
  function burst(g, q, now) {
    const age = now - q.t0, f = floor(age / 45), big = q.kind === 'bolt', x = q.x, y = q.y - HIGH, c = cos(q.a), s = sin(q.a);
    if (q.how === 'hit') {
      star(g, x, y, f, big ? 40 : 20, big ? 10 : 6, q.a + .3);
      if (f < 6) ring(g, x, y, (big ? 14 : 8) + f * (big ? 7 : 4), q.a, f < 3 ? C.white : C.lite, f > 2 ? 3 : 0);
      if (big && f >= 1 && f < 7) ring(g, x + c * 14, y + s * 14, 8 + f * 8, q.a, f < 4 ? C.goldL : C.gold, f > 3 ? 3 : 0);
      // splinters and feathers thrown on past the blow
      for (let i = 0; i < (big ? 18 : 8) && f < 8; i++) { const b = q.a + (rnd(i + q.seed) - .5) * 2.6, r = 6 + f * (3 + 5 * rnd(i + q.seed + 3)) * (big ? 1.4 : 1), w = f < 4 && i % 3 === 0 ? 4 : 2; dot(g, x + cos(b) * r + 2, y + sin(b) * r + f * f * .25 + 2, w, C.edge); dot(g, x + cos(b) * r, y + sin(b) * r + f * f * .25, w, [C.gold, C.mid, C.feather][i % 3]); }
      return;
    }
    // the end of its flight: it dips, stands quivering a moment, and comes apart into motes
    if (age < 260) { const S = SHOT[q.kind], wob = age < 180 ? sin(age / 14) * .1 * (1 - age / 180) : 0; if (age < 200 || floor(age / 30) % 2) arrow(g, x, y + min(12, age / 6), S.len, S.fat, q.a + wob + (c >= 0 ? 1 : -1) * min(.5, age / 260)); }
    else for (let i = 0; i < (big ? 20 : 10) && age < 500; i++) { const u = (age - 260) / 240, b = rnd(i + q.seed) * PI * 2, d = (rnd(i + q.seed + 5) - .5) * SHOT[q.kind].len; dot(g, x + c * d + cos(b) * u * 14, y + 14 + s * d + sin(b) * u * 8 - u * 18 * rnd(i), 2, i % 2 ? C.lite : C.goldL); }
  }
  // the arrow coming out of the palm before it is loosed: a bud of light, then the head, then the whole length
  function sprout(g, G, now) {
    const { m, p, x, y, a } = G, S = SHOT[m.shot], u = clamp(p.t / m.wu, 0, 1), c = cos(a), s = sin(a), big = m.shot === 'bolt', step = floor(now / 45);
    const len = S.len * (.3 + .7 * min(1, u * 1.35)), out = len * .5 - 4;
    for (let i = 0; i < (big ? 12 : 5); i++) { const b = rnd(i + 3) * PI * 2, q = (now / 180 + rnd(i)) % 1, d = (big ? 30 : 16) * (1 - q); dot(g, x + cos(b) * d, y + sin(b) * d, q > .5 && big ? 4 : 2, i % 2 ? C.lite : C.goldL); }
    if (u > .15) arrow(g, x + c * out, y + s * out, len, S.fat, a);
    if (u < .5) star(g, x, y, 1, big ? 18 : 11, 4, step * .4);
    if (big) { ring(g, x + c * 6, y + s * 6, 20 * (1 - u) + 8, a, C.lite, 3); if (u > .7) { star(g, x + c * (out + len * .5), y + s * (out + len * .5), step % 2, 14, 4, PI / 4); ring(g, x, y, 14 + (step % 2) * 3, a, C.goldL, 4); } }
  }
  // the thick shaft of the third blow: it shoots out of the fist to its full length, holds, and draws back in
  function thrust(g, G, now) {
    const { m, p, x, y, a } = G, t = p.t - m.wu, c = cos(a), s = sin(a); if (t < -.05 || t > m.act + m.rec * .6) return;
    const back = clamp((t - m.act) / (m.rec * .6), 0, 1), len = t < 0 ? 16 : ([30, 46, 50, 48][min(3, floor(t / .025))]) * (1 - back * back * .8);
    arrow(g, x + c * (len * .5 - 4), y + s * (len * .5 - 4), len, 2.4, a);
    const f = floor(t / .04); if (t < 0) return;
    const tx = x + c * (len - 4), ty = y + s * (len - 4);
    star(g, tx, ty, f, 26, 7, a);
    if (f < 5) { ring(g, tx - c * 6, ty - s * 6, 10 + f * 5, a, f < 2 ? C.white : C.lite, f > 2 ? 3 : 0); for (const o of [-10, -5, 5, 10]) streak(g, x - s * o, y + c * o, a, f * 7, len * .5 + f * 7, 2, abs(o) > 6 ? C.mid : C.lite); }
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
    const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = (fx && fx.lift) || 0;
    const h = n === 2 || n === 4 ? H.l : H.r;
    SPROUTS.set(p, { p, m: { ...m, wu: m.wu || mv.wu, act: m.act || mv.act, rec: m.rec || mv.rec, shot: mv.shot }, n, x: p.x + (h[0] - 24) * S * f, y: p.y + (h[1] - 61) * S - lift, a: p.face, seen: now, floor: p.y });
    return false;
  }
  function things(add, g, now, W) {
    for (const [p, G] of SPROUTS) {
      if (p.state !== 'attack' || now - G.seen > 200 || p.t < 0) { SPROUTS.delete(p); continue; }
      const z = G.floor + (sin(G.a) > -.3 ? 40 : -1);
      if (G.n === 3) add(z, () => thrust(g, G, now)); else if (p.t < G.m.wu) add(z, () => sprout(g, G, now));
      else if (p.t < G.m.wu + .2) { const f = floor((p.t - G.m.wu) / .045), big = G.n === 4; add(z, () => { star(g, G.x + cos(G.a) * 8, G.y + sin(G.a) * 8, f, big ? 30 : 16, big ? 8 : 5, G.a); if (f < 4) ring(g, G.x + cos(G.a) * 6, G.y + sin(G.a) * 6, (big ? 12 : 6) + f * (big ? 8 : 4), G.a, f < 2 ? C.white : C.lite, f > 1 ? 3 : 0); }); }
    }
    for (const A of ARROWS) add(A.y + 8, () => flight(g, A, now));
    for (let i = BURSTS.length - 1; i >= 0; i--) if (now - BURSTS[i].t0 > 520 || now < BURSTS[i].t0) BURSTS.splice(i, 1);
    for (const q of BURSTS) add(q.y + 40, () => burst(g, q, now));
  }
  const drop = (L, p) => { for (let i = L.length - 1; i >= 0; i--) if (L[i].p === p) L.splice(i, 1); };

  K.add({
    id: 'ya',
    fruit: {
      name: 'Ya Ya no Mi', type: 'Paramecia', rarity: 'epic', color: '#23b3a8', dark: '#0b3b46', role: 'Arrows and control', off: true,
      moves: [],
      passive: '', desc: 'A teal fruit whose stem ends in a point. Arrows grow out of whoever eats it.',
    },
    icons: { fruit_ya: ['....k....', '...kkk...', '....k....', '..ccccc..', '.cc.c.cc.', 'cccc.cccc', 'cc.ccc.cc', '.ccccccc.', '..ccccc..'] },
    casts, attack, veto, tick, run: { 'cast:yam1': shot, 'cast:yam2': shot, 'cast:yam4': shot }, world, body, things, style: 'Arrow Arms',
    reset: (p) => { drop(ARROWS, p); SPROUTS.delete(p); }, leave: () => { ARROWS.length = 0; BURSTS.length = 0; SPROUTS.clear(); },
    _: { ARROWS, BURSTS, SPROUTS },
  });
})();
