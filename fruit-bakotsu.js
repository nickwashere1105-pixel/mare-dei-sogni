// Mare dei Sogni: Uma Uma no Mi, Model: Bakotsu (Nusjuro's skeleton horse). Everything of this fruit goes in this file (and in files whose names begin with fruit-bakotsu-), through FRUITKIT.add: see docs/fruits/bakotsu.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Grave Cut), X (Bone Gallop) and C (Underworld Stampede)
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, sqrt, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: two hoof blows, a rearing stamp and a hand cut that freezes. With a weapon: the weapon's own blows, trailing cold; every fourth one freezes
  const M1 = [
    { m: .85, wu: .12, act: .1, rec: .17, stam: 10, stag: 12, range: 46, arc: 90, knock: 40, lunge: 9 },
    { m: .85, wu: .12, act: .1, rec: .17, stam: 10, stag: 12, range: 46, arc: 90, knock: 40, lunge: 9 },
    { m: 1.15, wu: .22, act: .12, rec: .28, stam: 13, stag: 30, range: 56, arc: 110, knock: 110, lunge: 12, fx: 'smash' },
    { m: 1.25, wu: .2, act: .12, rec: .36, stam: 15, stag: 22, range: 58, arc: 120, knock: 20, lunge: 14 },
  ];
  const CHILL = 1.3, FREEZE = .9;
  // Z, Grave Cut: a flash past one enemy. reach = how far it looks for one, past = how far behind it the pirate stops, free = the run with nobody there, beat = the silence before the cut opens, hold = how long it freezes
  const CUT = { reach: 180, past: 46, free: 140, width: 26, beat: .42, hold: 1.6 };
  // X, Bone Gallop: from one enemy to the next, then every cut opens together. reach = how far from where the pirate starts, most = how many, leg = seconds for each, beat = the silence after the last
  const GAL = { reach: 200, most: 6, past: 30, leg: .11, free: 160, beat: .46, width: 24 };
  // C, Underworld Stampede: the pirate becomes the dead horse and tramples straight ahead. dist = the road, half = half its width
  const STA = { dist: 290, half: 44 };
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length; return { cast: 'bakom' + (n + 1), mv: { ...M1[n], bk: n + 1 } };
  }
  // a weapon's blow is marked while it is prepared: the move is still the game's own copy
  function veto(kind, mv, p) {
    if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0) mv.bk = (p.combo % 4) + 1;
    return null;
  }
  function hit(t, mv, ang, dmg, W) {
    if (mv.parts === 'bakocut' || mv.parts === 'bakogallop' || mv.parts === 'bakostampede') return { k: 'bako_grave', time: CUT.hold };
    if (mv.fruit || mv.type !== 'light' || !mv.bk || W.player.claw === 0) return;
    const b = mv.bk;
    if (b === 4) { W.tone(1500, .22, 'triangle', .07, -900); W.noise(.3, .09, 5200); W.tone(90, .4, 'sine', .13, -30); W.freeze(.11); W.shake(4); }
    else if (b === 3) { W.tone(62, .36, 'sine', .2, -24); W.noise(.3, .15, 420); W.tone(210, .1, 'square', .07, -130); W.freeze(.09); W.shake(7); }
    else { W.tone(b === 1 ? 150 : 176, .11, 'square', .08, -90); W.noise(.08, .09, 900); W.tone(720, .08, 'triangle', .04, -300); W.freeze(.04); W.shake(2); }
    if (MARKS.length < 40) MARKS.push({ t, a: ang, b, t0: performance.now() });
    return b === 4 ? { k: 'bako_freeze', time: FREEZE } : { k: 'bako_chill', time: CHILL };
  }

  // ---------- Z, Grave Cut ----------
  const PENDING = [];
  // the locked enemy, else the nearest one in front
  function pick(p, W) {
    if (p.lock && p.lock.alive !== false && hypot(p.lock.x - p.x, p.lock.y - p.y) < CUT.reach && W.clear(p.x, p.y, p.lock.x, p.lock.y)) return p.lock;
    let T = null, best = CUT.reach;
    for (const e of W.targets()) { const d = hypot(e.x - p.x, e.y - p.y), a = atan2(e.y - p.y, e.x - p.x) - p.face; if (d < best && abs(atan2(sin(a), cos(a))) < .9) { best = d; T = e; } }
    return T;
  }
  const solid = (p) => { if (p.bkRun) { p.bkRun = 0; p.ghost = false; } };
  function cut(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; p.bkN = p.bkN | 0; W.tone(95, mv.wu + .1, 'sawtooth', .05, 260); W.noise(.3, .045, 1100); }
    if (p.t < mv.wu - .12) { const e = pick(p, W); if (e) p.face = atan2(e.y - p.y, e.x - p.x); }
    const t = p.t - mv.wu; if (t < 0) return;
    if (!mv.off) { // they are gone
      mv.off = 1; const e = pick(p, W); mv.e = e; if (e) p.face = atan2(e.y - p.y, e.x - p.x);
      mv.dist = e ? min(CUT.reach + CUT.past, hypot(e.x - p.x, e.y - p.y) + CUT.past) : CUT.free; mv.ran = 0;
      W.noise(.35, .16, 2600); W.tone(70, .4, 'sine', .2, -30); W.tone(880, .16, 'sawtooth', .045, -600); W.shake(7);
    }
    if (mv.ran >= mv.dist || mv.stop) { if (!mv.done) { mv.done = 1; solid(p); W.noise(.1, .08, 4800); W.tone(2100, .12, 'triangle', .05, -300); } return; }
    p.invuln = max(p.invuln, .08); p.ghost = true; p.bkRun = 1;
    const c = cos(p.face), sn = sin(p.face); let left = min(mv.dist * min(1, t / mv.act), mv.dist) - mv.ran;
    while (left > 0 && !mv.stop) {
      const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
      if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r)) { mv.stop = 1; break; }
      p.x = x; p.y = y; mv.ran += d;
    }
    const e = mv.e;
    if (e && !mv.marked && e.alive !== false && hypot(e.x - p.x, e.y - p.y) < CUT.width + e.r + (mv.stop || mv.ran >= mv.dist - .5 ? CUT.past : 0)) {
      mv.marked = 1; PENDING.push({ p, mv, e, t: CUT.beat, a: p.face, tick: 0 }); p.bkN = (p.bkN + 1) % 1000; p.bkX = round(e.x); p.bkY = round(e.y); W.freeze(.05);
    }
  }
  // ---------- X, Bone Gallop ----------
  // who is visited, in order: always the nearest one not yet cut
  function route(p, W) {
    const left = W.targets().filter((e) => hypot(e.x - p.x, e.y - p.y) < GAL.reach), L = []; let x = p.x, y = p.y;
    while (left.length && L.length < GAL.most) { left.sort((a, b) => hypot(a.x - x, a.y - y) - hypot(b.x - x, b.y - y)); const e = left.shift(); if (!W.clear(x, y, e.x, e.y)) continue; L.push(e); x = e.x; y = e.y; }
    return L;
  }
  function gait(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; p.bkN = p.bkN | 0; W.tone(80, mv.wu + .1, 'sawtooth', .05, 180); mv.clop = 0; }
    if (p.t < mv.wu) { const k = floor(p.t / .09); if (k > mv.clop && k < 4) { mv.clop = k; W.tone(k % 2 ? 210 : 160, .05, 'square', .07, -80); W.noise(.04, .06, 1200); W.shake(2); } return; }
    if (!mv.list) {
      mv.list = route(p, W); mv.i = -1; mv.act = max(1, mv.list.length) * GAL.leg; // the move lasts as long as the road
      W.noise(.45, .16, 2400); W.tone(62, .5, 'sine', .2, -26); W.shake(8);
    }
    const t = p.t - mv.wu, n = max(1, mv.list.length), i = min(n - 1, floor(t / GAL.leg));
    if (mv.done) return;
    while (mv.i < i) { // a new leg of the road (finish the one before first)
      if (mv.i >= 0) stride(p, mv, 1, W);
      mv.i++; const e = mv.list[mv.i]; mv.e = e && e.alive !== false ? e : null; mv.marked = 0;
      if (mv.e) p.face = atan2(mv.e.y - p.y, mv.e.x - p.x);
      mv.dist = mv.e ? hypot(mv.e.x - p.x, mv.e.y - p.y) + GAL.past : e ? 0 : GAL.free; mv.ran = 0; mv.stop = 0;
      W.tone(mv.i % 2 ? 240 : 190, .06, 'square', .08, -110); W.noise(.09, .1, 2000 + mv.i * 250); W.shake(4);
    }
    if (t >= n * GAL.leg) { stride(p, mv, 1, W); mv.done = 1; solid(p); W.tone(2100, .14, 'triangle', .05, -300); return; }
    stride(p, mv, (t - mv.i * GAL.leg) / (GAL.leg * .8), W);
  }
  // runs the leg as far as its share u, and cuts whoever it was for
  function stride(p, mv, u, W) {
    p.invuln = max(p.invuln, .12); p.ghost = true; p.bkRun = 1;
    const c = cos(p.face), sn = sin(p.face); let left = min(mv.dist * u, mv.dist) - mv.ran;
    while (left > .01 && !mv.stop) {
      const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
      // small things in the way are leapt over, as long as the leg does not end inside one
      if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || (mv.dist - mv.ran - d < 24 && W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r))) { mv.stop = 1; break; }
      p.x = x; p.y = y; mv.ran += d;
    }
    const e = mv.e;
    if (e && !mv.marked && e.alive !== false && hypot(e.x - p.x, e.y - p.y) < GAL.width + e.r + (mv.stop || mv.ran >= mv.dist - .5 ? GAL.past * 2 : 0) && W.clear(p.x, p.y, e.x, e.y)) {
      mv.marked = 1; PENDING.push({ p, mv, e, t: GAL.beat, a: p.face, tick: 0, wait: true }); p.bkN = (p.bkN + 1) % 1000; p.bkX = round(e.x); p.bkY = round(e.y); W.freeze(.035);
    }
  }
  // ---------- C, Underworld Stampede ----------
  function stampede(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.ran = 0; mv.step = 0; p.hitSet = new Set(); W.tone(58, mv.wu, 'sawtooth', .08, 90); W.noise(mv.wu, .07, 500); }
    if (p.t < mv.wu) {
      if (p.t > mv.wu * .35) p.invuln = max(p.invuln, .1); // the bones are already round them
      else { const a = p.face; if (p.lock && p.lock.alive !== false) p.face = atan2(p.lock.y - p.y, p.lock.x - p.x); else p.face = a; }
      if (!mv.roar && p.t > mv.wu - .28) { mv.roar = 1; W.tone(520, .42, 'sawtooth', .08, -360); W.tone(330, .42, 'square', .06, -220); W.noise(.45, .2, 1500); W.shake(12); }
      return;
    }
    const t = p.t - mv.wu;
    if (mv.done) return;
    p.invuln = max(p.invuln, .1); p.ghost = true; p.bkRun = 1;
    if (t > mv.step * .112) { mv.step++; W.tone(mv.step % 2 ? 66 : 84, .16, 'sine', .22, -30); W.noise(.12, .16, 500); W.shake(9); }
    const c = cos(p.face), sn = sin(p.face); let left = min(STA.dist * min(1, t / mv.act), STA.dist) - mv.ran;
    while (left > .01 && !mv.stop) {
      const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
      if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || (STA.dist - mv.ran - d < 24 && W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r))) { mv.stop = 1; break; }
      p.x = x; p.y = y; mv.ran += d;
    }
    // everybody under the hooves, or alongside the ribs, once
    for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn;
      if (along > -30 && along < 56 + e.r && abs(dy * c - dx * sn) < STA.half + e.r && W.clear(p.x, p.y, e.x, e.y)) { p.hitSet.add(e); W.damage(e, mv, p.face); W.noise(.2, .18, 2800); W.tone(110, .3, 'square', .11, -70); W.freeze(.08); W.shake(12); }
    }
    if (t >= mv.act || mv.stop && t > .2) { mv.done = 1; solid(p); W.noise(.6, .2, 900); W.tone(48, .6, 'sine', .22, -18); W.tone(1400, .3, 'triangle', .07, -1000); W.shake(14); W.freeze(.08); }
  }
  // the cut opens a beat after the pirate has gone by, whatever they do meanwhile
  function world(W, dt) {
    let loud = false;
    for (let i = PENDING.length - 1; i >= 0; i--) {
      const q = PENDING[i];
      if (q.wait) { if (q.p.state === 'attack' && q.p.move === q.mv && !q.mv.done) continue; q.wait = false; } // the gallop's cuts all wait for its end
      q.t -= dt; q.tick -= dt;
      if (q.p !== W.player || q.p.state === 'dead' || q.e.alive === false) { PENDING.splice(i, 1); continue; }
      q.p.bkX = round(q.e.x); q.p.bkY = round(q.e.y);
      if (q.t > 0) { if (q.tick <= 0) { q.tick = .13; W.tone(1900 - q.t * 1400, .04, 'square', .03, 0); } continue; }
      PENDING.splice(i, 1); W.damage(q.e, q.mv, q.a);
      if (loud) continue; loud = true;
      W.noise(.55, .24, 3400); W.tone(52, .8, 'sine', .26, -20); W.tone(1400, .35, 'triangle', .09, -1100); W.noise(.8, .1, 380); W.shake(15); W.freeze(.18);
    }
  }
  function tick(p) { if (p.bkRun && !(p.state === 'attack' && p.move && cast(null, p.move))) solid(p); } // a flight broken off some other way
  const cast = (F, mv) => ['bakocut', 'bakogallop', 'bakostampede'].includes(mv.parts);

  // ================= the body: the gestures that call the hooves =================
  const casts = {
    bakom1: [[0, {}], [.5, { r: [-4, 3], l: [5, 4], lean: -3, crouch: 2, wide: 3 }], [1, { r: [-7, 2], l: [6, 3], lean: -5, crouch: 3, wide: 4 }], [1.3, { r: [13, 3], l: [-3, 6], lean: 7, crouch: 2, wide: 6 }], [2.2, { r: [12, 3], l: [-3, 6], lean: 5, crouch: 2, wide: 5 }], [3, {}]],
    bakom2: [[0, {}], [.5, { l: [-4, 3], r: [5, 4], lean: -3, crouch: 2, wide: 3 }], [1, { l: [-7, 2], r: [6, 3], lean: -5, crouch: 3, wide: 4 }], [1.3, { l: [13, 3], r: [-3, 6], lean: 7, crouch: 2, wide: 6 }], [2.2, { l: [12, 3], r: [-3, 6], lean: 5, crouch: 2, wide: 5 }], [3, {}]],
    // up like a rearing horse, then both hands come down
    bakom3: [[0, {}], [.45, { r: [2, -3], l: [1, -2], lean: -3, crouch: 4, wide: 4 }], [1, { r: [3, -10], l: [2, -9], lean: -6, hop: 9, wide: 3 }], [1.3, { r: [8, 10], l: [7, 10], lean: 8, crouch: 6, wide: 6, hop: 0 }], [2.3, { r: [8, 10], l: [7, 10], lean: 7, crouch: 5, wide: 6 }], [3, {}]],
    // the hand, flat as a blade, from behind the far shoulder across everything
    // low, the hand at the hip as on a hilt, gone, the arm thrown wide, and only then slowly upright
    bakoz: [[0, {}], [.5, { r: [-3, 6], l: [1, 6], lean: 3, crouch: 4, wide: 6 }], [1, { r: [-6, 6], l: [-1, 6], lean: 6, crouch: 7, wide: 9 }], [1.15, { r: [12, 2], l: [-8, 4], lean: 10, crouch: 5, wide: 10 }], [2.1, { r: [13, 3], l: [-8, 5], lean: 8, crouch: 5, wide: 10 }], [2.6, { r: [8, 9], l: [-5, 6], lean: 3, crouch: 3, wide: 7 }], [3, {}]],
    // rears like the horse, drops, then an arm thrown out on every stride
    bakox: [[0, {}], [.45, { r: [2, -7], l: [0, -6], lean: -5, hop: 7, wide: 3 }], [1, { r: [-7, 6], l: [-8, 6], lean: 8, crouch: 7, wide: 9 }], [1.17, { r: [13, 2], l: [-8, 4], lean: 10, crouch: 4, wide: 9 }], [1.34, { r: [-8, 4], l: [13, 2], lean: 10, crouch: 4, wide: 9 }], [1.5, { r: [13, 1], l: [-8, 4], lean: 10, crouch: 4, wide: 9 }], [1.67, { r: [-8, 4], l: [13, 1], lean: 10, crouch: 4, wide: 9 }], [1.84, { r: [13, 2], l: [-8, 4], lean: 10, crouch: 4, wide: 9 }], [2.1, { r: [13, 3], l: [-8, 5], lean: 7, crouch: 5, wide: 10 }], [2.6, { r: [8, 9], l: [-5, 6], lean: 2, crouch: 3, wide: 7 }], [3, {}]],
    // arms flung wide as the bones close round them; hidden inside the horse after that; a knee on the ground when it breaks up
    bakoc: [[0, {}], [.5, { r: [6, -4], l: [-6, -3], lean: -4, hop: 4, wide: 8 }], [1, { r: [8, -8], l: [-8, -8], lean: -5, hop: 9, wide: 8 }], [2, { r: [8, 4], l: [-8, 4], lean: 6, wide: 8 }], [2.6, { r: [7, 10], l: [-5, 9], lean: 5, crouch: 7, wide: 9 }], [3, {}]],
    bakom4: [[0, {}], [.55, { r: [-3, -2], l: [5, 5], lean: -2, crouch: 2, wide: 4 }], [1, { r: [-8, -5], l: [6, 4], lean: -5, crouch: 4, wide: 6 }], [1.25, { r: [13, 1], l: [-4, 6], lean: 8, crouch: 4, wide: 8 }], [1.6, { r: [8, 8], l: [-6, 5], lean: 7, crouch: 4, wide: 8 }], [2.4, { r: [7, 9], l: [-5, 5], lean: 5, crouch: 3, wide: 7 }], [3, {}]],
  };

  // ================= pictures =================
  // old bone, outlined in its own dark brown; the flames of the dead; grey-white frost. No blue and no crystals: that is the ice fruit's
  const BONE = { o: '#4a3a4e', d: '#a8998c', m: '#dccfb4', l: '#fff8e6' }, PAL = BONE;
  const FIRE = ['#ffffff', '#e6fff0', '#a4f0cc', '#55c2a4', '#2a7a78'];
  const FROST = ['#ffffff', '#e4eae8', '#b4bfc0', '#7d8a90'];
  const EARTH = ['#e8d3a0', '#b08a58', '#6e5034'];
  const dot = (g, x, y, w, col, h = w) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, h); };
  // a disc of whole pixels
  function disc(g, x, y, r, col) { g.fillStyle = col; for (let j = -r; j <= r; j += 2) { const w = sqrt(max(0, r * r - j * j)) + 1; g.fillRect(ev(x - w), ev(y + j), max(2, ev(w * 2)), 2); } }
  // a bar of constant or changing thickness
  function bar(g, x0, y0, x1, y1, r0, r1, col) { const n = max(1, ceil(hypot(x1 - x0, y1 - y0) / 2)); for (let i = 0; i <= n; i++) { const u = i / n; disc(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r0 + (r1 - r0) * u, col); } }
  // one bone: a thin shaft that flares into a double knuckle at each end, with a dark groove along it
  function bone(g, x0, y0, x1, y1, r, pass, BONE = PAL) {
    const d = max(1, hypot(x1 - x0, y1 - y0)), ux = (x1 - x0) / d, uy = (y1 - y0) / d, nx = -uy * (r + .2), ny = ux * (r + .2), ends = [[x0 + ux * 2, y0 + uy * 2], [x1 - ux * 2, y1 - uy * 2]];
    const knuckles = (grow, col, dx = 0, dy = 0) => { for (const [x, y] of ends) for (const k of [-1, 1]) disc(g, x + nx * k + dx, y + ny * k + dy, r + grow, col); };
    if (pass === 0) { bar(g, x0, y0, x1, y1, r + 2, r + 2, BONE.o); knuckles(2, BONE.o); return; }
    bar(g, x0, y0, x1, y1, r, r, BONE.d); bar(g, x0, y0 - 1, x1, y1 - 1, max(1, r - 1), max(1, r - 1), BONE.m); knuckles(0, BONE.d); knuckles(-1, BONE.m, 0, -1);
    for (let t = d * .28; t < d * .74; t += 2) dot(g, x0 + ux * t, y0 + uy * t + 1, 2, BONE.d);
    for (const [x, y] of ends) { dot(g, x + nx - 2, y + ny - 2, 2, BONE.l); dot(g, x - 1, y - 1, 2, BONE.o); }
  }
  // the far side of the body is drawn in older, darker bone
  const FAR = { o: '#3a2c40', d: '#77687a', m: '#9d8f92', l: '#c2b6b0' };
  // the hoof: a wedge of dark horn cut flat at the front, pointing along a
  function hoof(g, x, y, a, size) {
    const c = cos(a), s = sin(a), at = (f, u) => [x + c * f - s * u, y + s * f + c * u];
    const wedge = (grow, col) => { for (let f = -grow; f <= size + grow; f += 2) { const h = size * .26 + size * .3 * clamp(f / size, 0, 1) + grow; const [x0, y0] = at(f, -h), [x1, y1] = at(f, h); bar(g, x0, y0, x1, y1, 1, 1, col); } };
    wedge(2, BONE.o); wedge(0, '#6b5866');
    for (let u = -size * .5; u <= size * .5; u += 2) { const [X, Y] = at(size - 2, u); dot(g, X, Y, 2, FIRE[1]); }
    for (let f = 2; f < size - 2; f += 2) { const [X, Y] = at(f, -size * .3); dot(g, X, Y, 2, '#a08c96'); }
  }
  // tongues of ghost flame: born at a place, they lick upward and thin away
  function flames(g, x, y, n, spread, h, now, seed, fade = 1) {
    for (let i = 0; i < n; i++) {
      const q = (now / (240 + 90 * rnd(i + seed)) + rnd(i + seed + 5)) % 1; if (q > fade) continue;
      const X = x + (rnd(i + seed + 2) - .5) * spread + sin(q * 7 + i) * 3, Y = y - q * h * (.6 + .6 * rnd(i + seed + 9)), w = q < .3 ? 6 : q < .65 ? 4 : 2;
      dot(g, X - w / 2, Y, w, FIRE[q < .18 ? 1 : q < .45 ? 2 : q < .72 ? 3 : 4]); if (w > 4) dot(g, X - 1, Y + 1, 2, FIRE[0]);
    }
  }
  // a whole foreleg of bone: shoulder, knee bent upward, shin and hoof. reach 0..1 = from folded to thrust out
  function foreleg(g, x, y, a, reach, len, lift, now, seed, big = 1) {
    const c = cos(a), s = sin(a), tx = x + c * len * reach, ty = y + s * len * reach * .8;
    const L = len * .56, dx = tx - x, dy = ty - y, d = max(1, hypot(dx, dy)), h = sqrt(max(0, L * L - d * d / 4)) * lift;
    let nx = -dy / d, ny = dx / d; if (ny > 0) { nx = -nx; ny = -ny; } if (abs(dx) < 2) { nx = -.9; ny = -.4; }
    const kx = x + dx / 2 + nx * h, ky = y + dy / 2 + ny * h, r = 1, ha = atan2(ty - ky, tx - kx);
    flames(g, x, y + 4, ceil(7 * big), 16 * big, 24 * big, now, seed); flames(g, kx, ky + 2, ceil(6 * big), 12 * big, 20 * big, now, seed + 11);
    const cx = tx - cos(ha) * 6, cy = ty - sin(ha) * 6; // where the short pastern begins
    for (const pass of [0, 1]) { bone(g, x, y, kx, ky, r + (big > 1 ? 2 : 1), pass); bone(g, kx, ky, cx, cy, r + (big > 1 ? 1 : 0), pass); }
    hoof(g, cx + cos(ha) * 4, cy + sin(ha) * 4, ha, ev(10 * big));
    flames(g, tx - cos(ha) * 4, ty - 2, ceil(5 * big), 10 * big, 18 * big, now, seed + 23);
  }
  // the skull of the horse, seen from the side, looking right. . empty, o outline, d shade, m bone, l light, k hole, g ghost light
  const SKULL = [
    '....oo..................',
    '...olmo.oo..............',
    '...omlooldo.............',
    '....ommmmmdoo...........',
    '...ollllmmmmmoo.........',
    '..ollmmmmmmmmmmoo.......',
    '..odddddddmmmmmmmoo.....',
    '.olmkkkkddddmmmmmmmoo...',
    '.olmmkggkkmmmmmmmmmmmo..',
    '.ommmmkkkmmmmmmmmmmkkmo.',
    '.odmmmmmmmmdddmmmmmkkmo.',
    '..oddmmmmddooodddmmmmdo.',
    '..odddmmddo....ooddmddo.',
    '...odddddmo......ooooo..',
    '....ooddmmmoo...........',
    '......oommmmmololololo..',
    '.......ooddmmmmlklklklo.',
    '.........ooddddddddddo..',
    '...........oooooooooo...',
  ];
  const HUE = { o: BONE.o, d: BONE.d, m: BONE.m, l: BONE.l, k: '#241a2c', g: '#c8ffe4' }, SKULLS = new Map();
  function skull(g, x, y, px, flip) {
    const key = px + ':' + flip; let c = SKULLS.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = 24 * px; c.height = SKULL.length * px; const q = c.getContext('2d'); SKULL.forEach((row, j) => [...row].forEach((ch, i) => { if (HUE[ch]) { q.fillStyle = HUE[ch]; q.fillRect((flip ? 23 - i : i) * px, j * px, px, px); } })); SKULLS.set(key, c); }
    g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2));
  }
  // a horseshoe of light where a hoof lands: a ring with its back open, leaning with the blow
  function shoe(g, x, y, r, a, col, w = 2) { const n = max(10, round(r)); for (let i = 0; i <= n; i++) { const b = a - 2.25 + i / n * 4.5, u = cos(b - a) * r * .55, v = sin(b - a) * r; dot(g, x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), w, col); } }
  // splinters thrown from a blow
  function spray(g, x, y, f, n, r0, step, seed, cols, a = 0, fan = PI) { for (let i = 0; i < n; i++) { const b = a + (rnd(i + seed) - .5) * 2 * fan, r = r0 + f * step * (.5 + rnd(i + seed + 7)), w = f < 3 && i % 3 === 0 ? 4 : 2, X = x + cos(b) * r, Y = y + sin(b) * r * .8 + f * f * .3; dot(g, X + 2, Y + 2, w, cols[cols.length - 1]); dot(g, X, Y, w, cols[i % (cols.length - 1)]); } }
  // a ring lying on the ground, broken into arcs
  function flat(g, x, y, r, col, gap, turn) { const n = max(12, round(r * 1.5)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r * .45), r < 30 ? 2 : 4, 2); } }
  // the ground split, with frost and ghost fire in the splits
  function cracks(g, x, y, k, n, len, seed, hot) {
    for (let i = 0; i < n; i++) { let a = i / n * PI * 2 + rnd(i + seed) * .7, X = x, Y = y; const L = len * (.5 + rnd(i + seed + 3)) * min(1, k * 4);
      for (let d = 0; d < L; d += 2) { if (d % 8 === 0) a += (rnd(d + i * 7 + seed) - .5) * 1.1; X += cos(a) * 2; Y += sin(a); dot(g, X, Y + 2, 2, FROST[1]); dot(g, X, Y, d < L * .5 ? 4 : 2, hot && d < L * .6 ? FIRE[3] : EARTH[2], 2); } }
  }

  // ---------- the blows ----------
  const BLOWS = [], MARKS = [], STEP = 40;
  // one and two: a foreleg of bone bursts out past the striking hand. Eight drawings: out, out, hit, held, held, draws back, fading, gone
  function kick(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 7) return;
    const c = cos(q.a), s = sin(q.a), reach = [.42, .78, 1.06, 1, .98, .72, .45, .2][f], x = q.x - c * 14, y = q.y + 6 - s * 10;
    const tx = x + c * 54, ty = y + s * 43;
    if (f < 3) for (let i = -2; i <= 2; i++) { const off = i * 6, L = 34 - abs(i) * 8 + f * 6; for (let j = 0; j < L; j += 2) dot(g, x + c * (j - 8) - s * off, y + s * (j - 8) + c * off, 2, j > L - 12 ? FIRE[1] : FIRE[3]); }
    if (f < 6) foreleg(g, x, y, q.a, reach, 52, f < 2 ? 1 : .7, now, q.seed, 1);
    else flames(g, x + c * 52 * reach, y + s * 40 * reach, 10, 30, 22, now, q.seed, f === 6 ? .7 : .35);
    if (f >= 2 && f <= 6) { const n = f - 2; shoe(g, tx + c * (12 + n * 4), ty + s * (12 + n * 3), 12 + n * 6, q.a, n < 2 ? FIRE[0] : FIRE[2], n < 2 ? 4 : 2); if (n < 3) shoe(g, tx + c * (6 + n * 3), ty + s * (6 + n * 2), 7 + n * 4, q.a, FIRE[1]); spray(g, tx + c * 14, ty + s * 10, n, 12, 6, 7, q.seed + 3, [FROST[0], FROST[1], BONE.l, FROST[3]], q.a, 1.5); }
  }
  // the neck: a curve of vertebrae, each smaller than the one below, each with its spur
  function neck(g, x0, y0, x1, y1, side) {
    const mx = x0 + side * 20, my = (y0 + y1) / 2 - 6;
    for (let i = 0; i <= 4; i++) { const u = i / 4, v = 1 - u, X = v * v * x0 + 2 * v * u * mx + u * u * x1, Y = v * v * y0 + 2 * v * u * my + u * u * y1, r = 4 - floor(i / 2); bar(g, X, Y, X + side * (r + 6), Y - 4, 3, 1, BONE.o); disc(g, X, Y, r + 2, BONE.o); bar(g, X, Y, X + side * (r + 5), Y - 4, 1, 1, BONE.d); disc(g, X, Y, r, BONE.d); disc(g, X - 1, Y - 1, r - 2, BONE.m); dot(g, X - 2, Y - r + 2, 2, BONE.l); }
  }
  // three: the dead horse rears over the pirate and stamps with both legs. Ten drawings
  function stamp(g, q, now, front) {
    const f = floor((now - q.t0) / STEP); if (f > 13) return;
    const c = cos(q.a), s = sin(q.a), flip = c < -.2, ix = q.px + c * 46, iy = q.py + s * 36;
    if (!front) { // behind the pirate: the head rears up, then drives down
      if (f < 8) { const up = [0, 6, 4, -12, -14, -12, -8, -4][f], fx = [-22, -20, -16, -4, -2, -2, -4, -6][f], x = q.px + (flip ? -fx : fx) + c * 6, y = q.py - 72 - up; flames(g, x - (flip ? -14 : 14), y + 22, 22, 46, 44, now, q.seed + 40, f < 6 ? 1 : .5); if (f < 7 || f % 2) neck(g, q.px + (flip ? 8 : -8), q.py - 24, x + (flip ? 16 : -16), y + 6, flip ? 1 : -1); if (f < 7 || f % 2) skull(g, x, y, 2, flip); }
      if (f >= 2) { cracks(g, ix, iy, (f - 1) / 6, 11, 40, q.seed, f < 8); }
      return;
    }
    for (const side of [-1, 1]) {
      const sx = q.px - s * side * 13 + c * 2, sy = q.py - 36 + c * side * 6, ox = ix - s * side * 14, oy = iy + c * side * 10;
      if (f < 2) { const dx = (flip ? -1 : 1) * (30 + side * 7), dy = -12 + side * 14 - f * 4; foreleg(g, sx + side * 4, sy, atan2(dy / .8, dx), 1, hypot(dx, dy / .8), .9, now, q.seed + side, 1.15); } // pawing the air, one higher than the other
      else if (f < 8) { const a = atan2((oy - sy) / .8, ox - sx), d = hypot(ox - sx, (oy - sy) / .8); foreleg(g, sx, sy, a, f === 2 ? .72 : 1, d, f === 2 ? 1 : .45, now, q.seed + side, 1.15); }
      else flames(g, ox, oy, 14, 26, 36, now, q.seed + side * 7, 1 - (f - 7) / 7);
      if (f >= 3 && f <= 9) { const n = f - 3; flat(g, ox, oy + 2, 8 + n * 4, n < 3 ? FIRE[0] : FIRE[3], n > 2 ? 3 : 0, f); }
    }
    if (f >= 3 && f <= 11) { const n = f - 3; flat(g, ix, iy + 4, 18 + n * 11, n < 2 ? FROST[0] : n < 5 ? FROST[1] : FROST[2], n > 3 ? 3 : 0, f); if (n < 6) flat(g, ix, iy + 4, 10 + n * 9, FIRE[n < 3 ? 2 : 3], 4, f); spray(g, ix, iy - 4, n, 22, 12, 8, q.seed + 8, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.7); }
    if (f >= 3 && f <= 8) for (let i = 0; i < 9; i++) { const u = i / 8 - .5, h = (34 - abs(u) * 40) * (1 - (f - 3) / 6); for (let j = 0; j < h; j += 2) dot(g, ix + u * 56, iy - j, j < h * .4 ? 4 : 2, j < h * .35 ? FIRE[0] : j < h * .7 ? FIRE[2] : FIRE[3]); }
  }
  // the sweep of a cold edge: a crescent from one side to the other, white heart, ghost fire on the outside. u = how far it has gone, w = how thick
  function crescent(g, x, y, a, r, u0, u1, w, now) {
    const n = 34;
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * i / n, b = a - 1.9 + 3.6 * u, th = max(2, w * sin(PI * clamp((i + 2) / (n + 3), 0, 1)) * (.35 + .65 * i / n));
      for (let d = -th; d <= 3; d += 2) { const R = r + d, col = d > 0 ? FIRE[3] : d > -th * .25 ? FIRE[0] : d > -th * .55 ? FIRE[1] : d > -th * .8 ? FIRE[2] : FIRE[3]; dot(g, x + cos(b) * R, y + sin(b) * R * .62, 3, col); }
      if (i % 4 === floor(now / 50) % 4) { const R = r + 8 + rnd(i) * 8; dot(g, x + cos(b) * R, y + sin(b) * R * .62 - rnd(i + 4) * 8, 2, i % 8 < 4 ? FIRE[2] : FROST[1]); }
    }
  }
  // four: the hand cuts, and the cold comes after it. Eight drawings and a lingering line
  function slash(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 12) return;
    const c = cos(q.a), s = sin(q.a), x = q.px + c * 8, y = q.py - 24 + s * 8, flip = c < -.2;
    const mir = (u0, u1, r, w) => crescent(g, x, y, q.a, r, flip ? 1 - u1 : u0, flip ? 1 - u0 : u1, w, now);
    if (f < 6) mir([0, 0, .06, .2, .4, .62][f], [.42, .8, 1, 1, 1, 1][f], [42, 46, 50, 52, 54, 55][f], [12, 20, 18, 12, 8, 4][f]);
    if (f >= 1 && f < 4) mir(.1, f === 1 ? .7 : .95, 32 + f * 3, 4);
    // the line the edge leaves in the air: still for a moment, then it breaks into frost
    if (f >= 3) { const n = 22; for (let i = 0; i <= n; i++) { const b = q.a - 1.7 + 3.4 * i / n, R = 50 + (f - 3) * 1.5, X = x + cos(b) * R, Y = y + sin(b) * R * .62; if (f < 6) { dot(g, X, Y, 2, FROST[0]); continue; } if ((i + f) % 3 === 0 || rnd(i + 2) * 12 < f - 4) continue; dot(g, X, Y + (f - 6) * (1 + rnd(i) * 3), rnd(i + 7) > .6 ? 4 : 2, FROST[1 + i % 3]); } }
    if (f >= 2 && f <= 8) for (let i = 0; i < 5; i++) { const b = q.a - 1.2 + i * .6, R = 58 + (f - 2) * 3; flames(g, x + cos(b) * R, y + sin(b) * R * .62, 3, 10, 22, now, q.seed + i, f < 6 ? 1 : .5); }
  }
  // a weapon keeps its own swing: the cold follows it
  function trailing(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 6) return;
    const c = cos(q.a), s = sin(q.a), x = q.px + c * 10, y = q.py - 24 + s * 8, big = q.b === 4, back = (q.b % 2 === 0) !== (c < -.2), r = (big ? 46 : 36) + f * 2;
    const u0 = [0, .05, .2, .38, .55, .7, .82][f], u1 = [.55, .9, 1, 1, 1, 1, 1][f];
    crescent(g, x, y, q.a, r, back ? 1 - u1 : u0, back ? 1 - u0 : u1, (big ? 13 : 8) * (1 - f / 9), now);
    if (f >= 1) flames(g, x + c * r, y + s * r * .62, big ? 12 : 7, 28, 24, now, q.seed, 1 - f / 8);
  }
  // what a blow leaves on whoever it lands on
  function struck(g, M, now) {
    const f = floor((now - M.t0) / STEP); if (f > 7) return;
    const x = M.t.x, y = M.t.y - 20;
    if (M.b === 4) { // the cut shows a beat after the hand has passed
      if (f < 2) return;
      const n = f - 2, a = -.55, c = cos(a), s = sin(a), L = [34, 46, 46, 40, 30, 18][min(5, n)];
      for (let d = -L; d <= L; d += 2) { const th = max(2, ev((n < 2 ? 8 : 4) * (1 - abs(d) / (L + 2)))); dot(g, x + c * d, y + s * d - th / 2 + 2, 2, FIRE[3], th); if (n < 3) dot(g, x + c * d, y + s * d - th / 2 + 2, 2, FIRE[0], max(2, th - 4)); }
      if (n < 4) spray(g, x, y, n, 14, 8, 8, 5 + floor(M.t0) % 40, [FROST[0], FROST[1], FIRE[2], FROST[3]]);
      return;
    }
    if (f < 3) { const r = [8, 14, 18][f]; for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2 + .39; for (let d = r * .5; d < r * (i % 2 ? 1 : 1.5); d += 2) dot(g, x + cos(b) * d, y + sin(b) * d, f === 0 ? 4 : 2, f < 2 ? FROST[0] : FROST[2]); } }
  }

  // ---------- frost on the body ----------
  // chilled: grey-white frost creeping up from the feet, a few pale embers. frozen: it covers them, held still, with ghost fire at their feet
  function chilled(g, e, now, m) {
    const k = clamp(m.t / .4, 0, 1), r = e.r || 10, seed = floor(e.r * 7) + 3;
    for (let i = 0; i < 16 * k; i++) { const X = e.x + (rnd(i + seed) - .5) * r * 1.8, Y = e.y - rnd(i + seed + 20) * 26; dot(g, X, Y, i % 3 ? 2 : 4, FROST[i % 3], 2); }
    flames(g, e.x, e.y - 2, 5, r * 2, 20, now, seed, k);
  }
  function frozen(g, e, now, m, dur) {
    const r = e.r || 10, H = 44, u = clamp((dur - m.t) / .18, 0, 1), top = H * u, was = g.globalAlpha;
    // a crust of frost round the feet, and a thin broken rim that climbs over them: they stay easy to see
    for (let j = 0; j < top * .3; j += 2) { const w = (r + 5) * (1 - j / (H * .42)) + rnd(j + floor(e.r)) * 4; dot(g, e.x - w, e.y - j, ev(w * 2) || 2, j % 4 ? FROST[1] : FROST[2], 2); dot(g, e.x - w - 2, e.y - j, 2, FROST[3]); dot(g, e.x + w, e.y - j, 2, FROST[3]); }
    for (let j = ev(H * .3); j < top; j += 2) { const w = r + 1 + rnd(j) * 3; if (rnd(j + 40) < .7) dot(g, e.x - w, e.y - j, 2, FROST[j % 3]); if (rnd(j + 80) < .7) dot(g, e.x + w, e.y - j, 2, FROST[(j + 1) % 3]); }
    for (let i = 0; i < 7; i++) { const X = e.x + (rnd(i + 3) - .5) * r * 1.6, Y = e.y - rnd(i + 17) * top; dot(g, X, Y, 2, FROST[0]); if (floor(now / 90 + i) % 4 === 0) { dot(g, X - 2, Y, 6, FROST[0], 2); dot(g, X, Y - 2, 2, FROST[0], 6); } }
    flat(g, e.x, e.y + 2, r + 8, FROST[1], 3, 0); flames(g, e.x, e.y, 12, r * 2.6, 30, now, floor(e.r) + 9, clamp(m.t / .3, 0, 1));
  }

  // ---------- Grave Cut in pictures ----------
  const RUNS = new Map(), TRAILS = [], CUTS = [];
  // the ground answers: a ring of frost and pale fire closes round the feet
  function gather(g, R, now, front) {
    const age = now - R.t0, u = clamp(age / ((R.m.wu || .34) * 1000), 0, 1), f = floor(age / STEP), c = cos(R.a), s = sin(R.a), flip = c < -.2;
    if (!front) {
      cracks(g, R.x, R.y, u * .5, 9, 30, 13, true);
      for (let i = 0; i < 3; i++) { const q = (age / 190 + i / 3) % 1; flat(g, R.x, R.y, 58 * (1 - q) + 6, q > .6 ? FIRE[1] : q > .3 ? FIRE[2] : FROST[2], q > .6 ? 0 : 4, f + i); }
      return;
    }
    // embers drawn in from all round
    for (let i = 0; i < 26; i++) { const q = (age / 260 + rnd(i + 2)) % 1, b = rnd(i + 9) * PI * 2, d = 62 * (1 - q), X = R.x + cos(b) * d, Y = R.y - 16 + sin(b) * d * .6; dot(g, X, Y, q > .5 ? 4 : 2, FIRE[q > .7 ? 0 : q > .35 ? 2 : 3]); dot(g, X + cos(b) * 4, Y + sin(b) * 3, 2, FIRE[3]); }
    flames(g, R.x - c * 6, R.y, 14, 30, 20 + 26 * u, now, 17);
    // the glint on the edge just before they go
    if (u > .7) { const k = (u - .7) / .3, x = R.x + c * 10, y = R.y - 26 + s * 8, L = 4 + 16 * sin(PI * k); for (let d = -L; d <= L; d += 2) { dot(g, x + d, y, 2, FIRE[0]); dot(g, x, y + d * .6, 2, FIRE[0]); } dot(g, x - 2, y - 2, 6, FIRE[0]); }
  }
  // what stays behind: the road burning, a long mane of fire, the shapes of the pirate a moment ago
  function road(g, q, now) {
    const age = now - q.t0, c = cos(q.a), s = sin(q.a), ran = hypot(q.tx - q.x, q.ty - q.y), fade = 1 - clamp((age - 500) / 600, 0, 1);
    for (let d = 8, i = 0; d < ran; d += 20, i++) { const side = i % 2 ? 7 : -7, x = q.x + c * d - s * side, y = q.y + s * d + c * side; shoe(g, x, y, 7, q.a, FROST[age < 500 ? 1 : 2]); if (age < 800) flames(g, x, y, 4, 8, 22 * fade, now, i + q.seed, fade); }
    if (age < 340) { const f = floor(age / 45); flat(g, q.x, q.y, 12 + f * 9, f < 3 ? FIRE[0] : FIRE[3], f > 3 ? 3 : 0, f); spray(g, q.x, q.y - 6, f, 20, 8, 7, q.seed, [BONE.l, FROST[1], EARTH[1], EARTH[2]], q.a + PI, 1.2); }
  }
  function mane(g, q, now) {
    const age = now - q.t0, fade = 1 - clamp((age - 180) / 380, 0, 1); if (fade <= 0) return;
    const c = cos(q.a), s = sin(q.a), ran = hypot(q.tx - q.x, q.ty - q.y), y0 = q.y - 26;
    for (const [k, col] of [[1, FIRE[4]], [.72, FIRE[3]], [.46, FIRE[2]], [.2, FIRE[0]]]) { g.fillStyle = col; for (let j = 0; j < ran; j += 2) { const u = j / max(1, ran), h = (1 + 15 * u ** .8) * k * fade * (1 + .35 * sin(j / 7 - now / 38)); for (let o = -h; o <= h; o += 2) g.fillRect(ev(q.x + c * j - s * o), ev(y0 + s * j + c * o), 3, 3); } }
    for (let i = 0; i < 22; i++) { const o = (i % 2 ? 1 : -1) * (14 + rnd(i + q.seed) * 24), a0 = rnd(i + q.seed + 4) * ran, L = (12 + rnd(i + q.seed + 8) * 34) * fade; for (let j = a0; j < min(ran, a0 + L); j += 2) dot(g, q.x + c * j - s * o, y0 + s * j + c * o, 2, i % 3 ? FROST[0] : FIRE[2]); }
  }
  function ghost(g, G, now) {
    const age = now - G.t0; if (age > 340) return;
    const R = window.PX.paint(G.s, G.o); window.PX.stand(g, R, G.x, G.y, age < 110 ? FIRE[1] : age < 220 ? FIRE[3] : FIRE[4], .85 * (1 - age / 340));
  }
  // the silence: a hair of white lies across the enemy and frost starts to come out of it
  function waiting(g, q, now) {
    const age = now - q.t0, u = clamp(age / max(1, min(q.t1, q.t0 + 900) - q.t0), 0, 1), x = q.e.x, y = q.e.y - 22, cc = cos(q.ang), cs = sin(q.ang), L = 10 + 26 * min(1, u * 3);
    for (let d = -L; d <= L; d += 2) { dot(g, x + cc * d, y + cs * d + 2, 2, BONE.o); dot(g, x + cc * d, y + cs * d, 2, u > .7 && floor(now / 40) % 2 ? FIRE[2] : FIRE[0]); }
    for (let i = 0; i < 16 * u; i++) { const d = (rnd(i + 3) - .5) * L * 1.8, off = (i % 2 ? 1 : -1) * (3 + rnd(i) * 9) * u; dot(g, x + cc * d - cs * off, y + cs * d + cc * off, rnd(i + 8) > .6 ? 4 : 2, FROST[i % 3]); }
    flat(g, q.e.x, q.e.y + 2, 40 * (1 - u) + 10, FIRE[2], 3, floor(age / 60));
  }
  const CUTA = -.62;
  // and it opens
  function open(g, q, k, now) {
    const f = floor(k / .045), x = q.x, y = q.y - 22, cc = cos(q.ang), cs = sin(q.ang), S = q.size;
    cracks(g, q.x, q.y, .15 + k * 2.5, S < 1 ? 8 : 13, 58 * S, q.seed, k < .6);
    if (f < 16) { // the great line, from far off one side to far off the other
      const L = S * [90, 170, 190, 196, 200, 200, 196, 186, 170, 150, 126, 100, 76, 52, 30, 14][f], W0 = [8, 26, 22, 18, 14, 11, 9, 8, 7, 6, 5, 4, 3, 2, 2, 2][f];
      for (let d = -L; d <= L; d += 2) { const th = ev(W0 * S * (1 - abs(d) / (L + 4))) || 2, X = x + cc * d, Y = y + cs * d; dot(g, X, Y - th / 2 - 2, 2, FIRE[3], th + 4); dot(g, X, Y - th / 2, 2, f < 8 ? FIRE[0] : FIRE[2], th); if (f > 1 && (d + f * 6) % 14 === 0) flames(g, X, Y, 2, 8, 24, now, abs(d) + q.seed, 1 - f / 18); }
    }
    for (const side of [-1, 1]) if (f >= 1 && f < 8) crescent(g, x + side * cs * 6, y - side * cc * 6, q.ang + side * PI / 2, (24 + f * 12) * S, .1, .9, 14 - f * 1.6, now);
    if (f < 9) { flat(g, q.x, q.y + 2, (16 + f * 15) * S, f < 3 ? FROST[0] : FROST[1], f > 4 ? 3 : 0, f); flat(g, q.x, q.y + 2, (10 + f * 11) * S, FIRE[f < 4 ? 2 : 3], 4, f); spray(g, x, y, f, round(46 * S), 12, 13 * S, q.seed + 1, [FROST[0], FIRE[1], BONE.l, FROST[1], FROST[3]]); }
    // a column of the fire of the dead, going up
    if (k > .06 && k < .8) { const w = 46 * S * (1 - (k - .06) / .74), top = 120 * S * min(1, (k - .06) * 7); for (const [m, col] of [[1, FIRE[4]], [.7, FIRE[3]], [.45, FIRE[2]], [.18, FIRE[0]]]) for (let j = 0; j < top; j += 4) { const half = w * m / 2 * (1 + .4 * sin(j / 11 - k * 34)) * (1 - j / 150); if (m === 1 && (j / 4 + floor(now / 40)) % 3 === 0) continue; dot(g, q.x - half, q.y - j, ev(half * 2) || 2, col, 4); } flames(g, q.x, q.y, round(30 * S), 60 * S, 100 * S, now, q.seed + 9, 1 - k); }
  }
  // two frames of the cut itself: all black with a white stroke, then the other way round
  function impact(g, now, W) {
    const L = CUTS.filter((q) => now - q.t1 >= 0 && now - q.t1 < 110 && hypot(q.x - W.player.x, q.y - W.player.y) < 420); if (!L.length) return;
    const [cx, cy] = W.camera(), black = now - L[0].t1 < 60, was = g.globalAlpha, col = black ? '#ffffff' : BONE.o;
    g.globalAlpha = was * .92; g.fillStyle = black ? '#120c18' : '#f1f7f4'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
    for (const q of L) {
      const x = q.x, y = q.y - 22, cc = cos(q.ang), cs = sin(q.ang), S = q.size;
      for (let t = -420 * S; t <= 420 * S; t += 2) { const th = ev(16 * S * (1 - abs(t) / (440 * S))) || 2; dot(g, x + cc * t, y + cs * t - th / 2, 3, col, th); }
      for (let i = 0; i < 30 * S; i++) { const b = q.ang + (i % 2 ? PI : 0) + (rnd(i) - .5) * .9; for (let r = 40 + rnd(i + 4) * 70; r < 300 * S; r += 4) dot(g, x + cos(b) * r, y + sin(b) * r + (rnd(i + 2) - .5) * 30, 2, col); }
    }
  }
  // the world holds its breath
  function dim(g, now, W) {
    let a = 0;
    for (const q of CUTS) { if (hypot(q.x - W.player.x, q.y - W.player.y) > 420) continue; const k = (now - q.t0) / 1000; a = max(a, now < q.t1 ? .4 * clamp(k / .12, 0, 1) : .4 * (1 - clamp((now - q.t1) / 500, 0, 1))); }
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#10121e'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
  }
  // follows a pirate through the move, mine or a friend's: the gathering, the run, the mark on whoever was passed
  function grave(p, m, s, o, fx, now, me, W) {
    let R = RUNS.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) RUNS.set(p, R = { m, t0: now - p.t * 1000, x: p.x, y: p.y, a: p.face, q: null, last: null, n: me ? p.bkN | 0 : (p.fk && p.fk[0]) | 0 });
    R.t = p.t; R.seen = now; R.a = p.face;
    const n = me ? p.bkN | 0 : (p.fk && p.fk[0]) | 0;
    if (n !== R.n) { // somebody was passed: the cut will open where they stand
      R.n = n; const x = me ? p.bkX : p.fk[1], y = me ? p.bkY : p.fk[2];
      let e = null, best = 40; for (const q of W.enemies()) { const d = hypot(q.x - x, q.y - y); if (q.alive && d < best) { best = d; e = q; } }
      CUTS.push({ e: e || { x, y }, x, y, t0: now, t1: now + CUT.beat * 1000, seed: floor(now) % 89, ang: CUTA, size: 1 });
    }
    if (p.t < m.wu) { R.x = p.x; R.y = p.y; return; }
    if (!R.q) TRAILS.push(R.q = { p, x: R.x, y: R.y, tx: p.x, ty: p.y, a: R.a, t0: now, t1: 0, seed: floor(now) % 89, ghosts: [] });
    const q = R.q;
    if (p.t < m.wu + m.act + .04) {
      q.tx = p.x; q.ty = p.y;
      if (!R.last || hypot(p.x - R.last.x, p.y - R.last.y) > 22) q.ghosts.push(R.last = { x: p.x, y: p.y - ((fx && fx.lift) || 0), s: { ...s }, o: { ...o }, t0: now });
    } else if (!q.t1) q.t1 = now;
  }
  // ---------- Bone Gallop in pictures ----------
  const RIDES = new Map(), PATHS = [];
  // hoofbeats before the start: prints stamp themselves into a circle one after another, fire standing in each
  function muster(g, R, now) {
    const age = now - R.t0, n = min(10, floor(age / 34));
    for (let i = 0; i < n; i++) { const b = i / 10 * PI * 2 + .3, x = R.x + cos(b) * 40, y = R.y + sin(b) * 18, old = age - i * 34; shoe(g, x, y, 7, b + PI / 2, old < 70 ? FIRE[0] : FROST[1], old < 70 ? 4 : 2); flames(g, x, y, 4, 8, 26, now, i * 3); if (old < 140) flat(g, x, y, 4 + old / 9, old < 70 ? FIRE[1] : FIRE[3], 0, 0); }
    cracks(g, R.x, R.y, min(.6, age / 600), 11, 36, 29, true);
    for (let i = 0; i < 3; i++) { const q = (age / 180 + i / 3) % 1; flat(g, R.x, R.y, 66 * (1 - q) + 6, q > .6 ? FIRE[1] : q > .3 ? FIRE[2] : FROST[2], q > .6 ? 0 : 4, i); }
    for (let i = 0; i < 20; i++) { const q = (age / 240 + rnd(i + 2)) % 1, x = R.x + (rnd(i) - .5) * 60; dot(g, x, R.y - q * 62, q < .5 ? 4 : 2, FIRE[q < .3 ? 1 : q < .65 ? 2 : 3]); }
  }
  // the road behind, leg by leg: hoofprints two and two, and the streak of fire that fades from the oldest end
  function track(g, q, now) {
    for (let k = 1; k < q.pts.length; k++) {
      const [x0, y0, t0] = q.pts[k - 1], [x1, y1] = q.pts[k], age = now - t0, len = hypot(x1 - x0, y1 - y0); if (len < 1 || age > 900) continue;
      const a = atan2(y1 - y0, x1 - x0), c = cos(a), s = sin(a), fade = 1 - clamp((age - 420) / 480, 0, 1);
      for (let d = 0; d < len; d += 2) { const m = floor((q.pts[k - 1][3] + d) / 20), at = (q.pts[k - 1][3] + d) % 20; if (at >= 2) continue; const side = m % 2 ? 7 : -7, x = x0 + c * d - s * side, y = y0 + s * d + c * side; shoe(g, x, y, 7, a, FROST[age < 420 ? 1 : 2]); if (age < 700) flames(g, x, y, 3, 8, 20 * fade, now, m, fade); }
    }
  }
  function streak(g, q, now) {
    for (let k = 1; k < q.pts.length; k++) {
      const [x0, y0, t0] = q.pts[k - 1], [x1, y1] = q.pts[k], age = now - t0, len = hypot(x1 - x0, y1 - y0), fade = 1 - clamp((age - 160) / 340, 0, 1); if (len < 1 || fade <= 0) continue;
      for (const [w, col] of [[7, FIRE[3]], [4, FIRE[2]], [1, FIRE[0]]]) bar(g, x0, y0 - 24, x1, y1 - 24, max(1, w * fade * .25), max(1, w * fade), col);
      const c = (x1 - x0) / len, s = (y1 - y0) / len;
      for (let i = 0; i < len / 14; i++) { const d = rnd(i + k * 7) * len, o = (i % 2 ? 1 : -1) * (12 + rnd(i + k) * 16) * fade; for (let j = 0; j < 14 * fade; j += 2) dot(g, x0 + c * (d + j) - s * o, y0 - 24 + s * (d + j) + c * o, 2, i % 3 ? FROST[0] : FIRE[2]); }
    }
    // where the road turns, the ground is kicked up
    for (const [x, y, t] of q.turns) { const f = floor((now - t) / 45); if (f < 0 || f > 7) continue; flat(g, x, y, 8 + f * 7, f < 3 ? FIRE[0] : FIRE[3], f > 3 ? 3 : 0, f); spray(g, x, y - 4, f, 14, 6, 6, floor(t) % 50, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.6); }
  }
  // follows the gallop, mine or a friend's
  function ride(p, m, s, o, fx, now, me, W) {
    let R = RIDES.get(p); const n = me ? p.bkN | 0 : (p.fk && p.fk[0]) | 0;
    if (!R || R.m !== m || p.t < R.t - .1) RIDES.set(p, R = { m, t0: now - p.t * 1000, x: p.x, y: p.y, a: p.face, q: null, last: null, n, cuts: [] });
    R.t = p.t; R.seen = now;
    if (n !== R.n) {
      R.n = n; const x = me ? p.bkX : p.fk[1], y = me ? p.bkY : p.fk[2];
      let e = null, best = 40; for (const q of W.enemies()) { const d = hypot(q.x - x, q.y - y); if (q.alive && d < best) { best = d; e = q; } }
      const C = { e: e || { x, y }, x, y, t0: now, t1: 1e12, seed: floor(now) % 89, ang: [-.62, .55, -.2, .95, -1.1, .15][R.cuts.length % 6], size: .5 }; R.cuts.push(C); CUTS.push(C);
    }
    if (p.t < m.wu) { R.x = p.x; R.y = p.y; return; }
    if (!R.q) PATHS.push(R.q = { p, pts: [[R.x, R.y, now, 0]], turns: [[R.x, R.y, now]], ghosts: [], t0: now, a: p.face });
    const q = R.q, end = q.pts[q.pts.length - 1], d = hypot(p.x - end[0], p.y - end[1]);
    if (d > 1) {
      if (abs(atan2(sin(p.face - q.a), cos(p.face - q.a))) > .4) { q.turns.push([end[0], end[1], now]); q.a = p.face; }
      q.pts.push([p.x, p.y, now, end[3] + d]);
      if (!R.last || hypot(p.x - R.last.x, p.y - R.last.y) > 26) q.ghosts.push(R.last = { x: p.x, y: p.y - ((fx && fx.lift) || 0), s: { ...s }, o: { ...o }, t0: now });
    }
    if (p.t >= m.wu + m.act) open_(R, now);
  }
  // the road has ended: every cut gets the same moment
  const open_ = (R, now) => { for (const C of R.cuts) if (C.t1 === 1e12) C.t1 = now + GAL.beat * 1000; };
  function rideThings(add, g, now) {
    for (const [p, R] of RIDES) { if (p.state !== 'attack' || now - R.seen > 200) { open_(R, now); RIDES.delete(p); continue; } if (!R.q) add(R.y - 2, () => muster(g, R, now)); }
    for (let i = PATHS.length - 1; i >= 0; i--) if (now - PATHS[i].t0 > 1700 || now < PATHS[i].t0) PATHS.splice(i, 1);
    for (const q of PATHS) { const low = min(...q.pts.map((a) => a[1])); add(low - 8, () => track(g, q, now)); add(low - 3, () => streak(g, q, now)); for (const G of q.ghosts) add(G.y - 1, () => ghost(g, G, now)); }
  }
  function graveThings(add, g, now) {
    for (const [p, R] of RUNS) { if (p.state !== 'attack' || now - R.seen > 200) { RUNS.delete(p); continue; } if (!R.q) { add(R.y - 2, () => gather(g, R, now, false)); add(R.y + 2, () => gather(g, R, now, true)); } }
    for (let i = TRAILS.length - 1; i >= 0; i--) if (now - TRAILS[i].t0 > 1200 || now < TRAILS[i].t0) TRAILS.splice(i, 1);
    for (const q of TRAILS) {
      add(min(q.y, q.ty) - 8, () => road(g, q, now)); add(max(q.y, q.ty) - 3, () => mane(g, q, now)); for (const G of q.ghosts) add(G.y - 1, () => ghost(g, G, now));
      if (q.t1 && now - q.t1 < 220) add(q.ty + 1, () => { const d = now - q.t1; flames(g, q.tx + cos(q.a) * (20 + d / 5), q.ty - 18, 40, 70 + d / 3, 56, now, q.seed + 5, 1 - d / 240); });
    }
    rideThings(add, g, now); herdThings(add, g, now);
    for (let i = CUTS.length - 1; i >= 0; i--) if (now - CUTS[i].t1 > 850 || now < CUTS[i].t0) CUTS.splice(i, 1);
    for (const q of CUTS) {
      if (now < q.t1) { q.x = q.e.x; q.y = q.e.y; add(q.y + 70, () => waiting(g, q, now)); }
      else add(q.y + 90, () => open(g, q, (now - q.t1) / 1000, now));
    }
  }

  // ---------- the whole horse ----------
  // every drawing of it is painted once, looking right, its feet at (OX, OY). POSE: [fore near, fore far, hind near, hind far] hoof places from their own hip, body lift, head
  const HW = 230, HH = 180, OX = 100, OY = 164, HORSES = new Map();
  const GALLOP = [
    { f: [[30, -6], [16, -16]], h: [[-30, 0], [-18, -4]], up: 2, head: [0, 0] },
    { f: [[18, 0], [28, -12]], h: [[-18, -10], [-28, -2]], up: 0, head: [2, 3] },
    { f: [[2, 0], [20, 0]], h: [[0, -22], [-14, -14]], up: -3, head: [3, 6] },
    { f: [[-14, -8], [4, 0]], h: [[18, -18], [4, -20]], up: -1, head: [2, 4] },
    { f: [[-8, -24], [-12, -12]], h: [[24, -2], [18, -12]], up: 4, head: [0, 0] },
    { f: [[8, -30], [-4, -26]], h: [[10, 0], [22, 0]], up: 8, head: [-2, -3] },
    { f: [[26, -26], [12, -30]], h: [[-10, 0], [6, 0]], up: 8, head: [-2, -4] },
    { f: [[34, -16], [22, -22]], h: [[-24, 0], [-8, 0]], up: 5, head: [-1, -2] },
  ];
  const REAR = [ // rearing: the front half climbs, the hind legs stay planted
    { f: [[18, -20], [6, -10]], h: [[0, 0], [10, 0]], up: 0, tip: 10, head: [-6, -6] },
    { f: [[26, -26], [20, -4]], h: [[4, 0], [14, 0]], up: 0, tip: 26, head: [-14, -10] },
    { f: [[30, -6], [18, -24]], h: [[6, 0], [16, 0]], up: 0, tip: 32, head: [-16, -10] },
  ];
  // a leg of two bones: the knee bends forward (+1), the hock of a hind leg backward (-1)
  function limb(g, hx, hy, tx, ty, bend, col) {
    const L1 = 34, L2 = 32; let dx = tx - hx, dy = ty - hy, d = max(8, hypot(dx, dy)); if (d > L1 + L2 - 1) { dx *= (L1 + L2 - 1) / d; dy *= (L1 + L2 - 1) / d; d = L1 + L2 - 1; }
    const a = atan2(dy, dx), b = Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), k = a - b * bend, kx = hx + cos(k) * L1, ky = hy + sin(k) * L1, ex = hx + dx, ey = hy + dy;
    const s = atan2(ey - ky, ex - kx), cx = ex - cos(s) * 8, cy = ey - sin(s) * 8;
    for (const pass of [0, 1]) { bone(g, hx, hy, kx, ky, 3, pass, col); bone(g, kx, ky, cx, cy, 2, pass, col); }
    hoof(g, cx, cy, ty > -4 ? PI / 2 : s, 10);
  }
  // one curved rib, thinner toward its end
  function rib(g, x0, y0, len, back, col) {
    const at = (u) => [x0 + sin(u * PI) * len * .24 - u * back, y0 + u * len];
    for (const [grow, c] of [[2, col.o], [0, col.m]]) { let [ax, ay] = at(0); for (let i = 1; i <= 7; i++) { const [bx, by] = at(i / 7); bar(g, ax, ay, bx, by, 2 - (i > 5) + grow, 2 - (i > 4) + grow, c); ax = bx; ay = by; } }
  }
  const vertebra = (g, x, y, r, col, spur) => { bar(g, x, y, x - 3, y - spur, 3, 1, col.o); disc(g, x, y, r + 2, col.o); bar(g, x, y, x - 3, y - spur, 1, 1, col.d); disc(g, x, y, r, col.d); disc(g, x - 1, y - 1, max(1, r - 2), col.m); dot(g, x - 2, y - r + 2, 2, col.l); };
  function paintHorse(g, P) {
    const tip = P.tip || 0, hip = [OX - 34, OY - 58 - P.up], sh = [OX + 24, OY - 60 - P.up - tip];
    const spine = (u) => [hip[0] + (sh[0] - hip[0]) * u, hip[1] + (sh[1] - hip[1]) * u - sin(u * PI) * 7 - 4];
    const feet = (base, leg) => [base[0] + leg[0], leg[1] === 0 ? OY - 2 : OY - 2 + leg[1] - (base === sh ? tip * 1.4 : 0)];
    // far legs and far ribs first
    limb(g, sh[0] - 6, sh[1] + 2, ...feet(sh, P.f[1]), 1, FAR); limb(g, hip[0] + 8, hip[1] + 2, ...feet(hip, P.h[1]), -1, FAR);
    for (let i = 0; i < 5; i++) { const [x, y] = spine(.34 + i * .14); rib(g, x + 7, y + 4, 28 - abs(i - 2) * 3, 10, FAR); }
    // the tail: smaller and smaller, streaming behind
    for (let i = 7; i >= 0; i--) { const u = i / 7; vertebra(g, hip[0] - 6 - u * 38, hip[1] - 4 + u * u * 26 - sin(u * PI) * 10 - (P.up > 4 ? u * 8 : 0), 5 - floor(i / 2), BONE, 6 - i / 2); }
    // the near ribs and the back bone
    for (let i = 0; i < 6; i++) { const [x, y] = spine(.24 + i * .135); rib(g, x, y + 4, 34 - abs(i - 3) * 3, 14, BONE); }
    for (let i = 0; i <= 10; i++) { const [x, y] = spine(i / 10); vertebra(g, x, y, 4, BONE, i > 6 ? 11 - (i - 8) : 7); }
    // hips and shoulder blade
    for (const [x, y, rx] of [[hip[0], hip[1] - 1, 10], [sh[0] - 2, sh[1] - 2, 8]]) { disc(g, x, y, rx + 2, BONE.o); disc(g, x, y, rx, BONE.d); disc(g, x - 2, y - 2, rx - 3, BONE.m); disc(g, x + 1, y + 2, 3, BONE.o); dot(g, x - 6, y - rx + 3, 4, BONE.l); }
    // near legs
    limb(g, hip[0], hip[1] + 4, ...feet(hip, P.h[0]), -1, BONE); limb(g, sh[0] + 2, sh[1] + 4, ...feet(sh, P.f[0]), 1, BONE);
    // the neck and the head
    const head = [sh[0] + 42 + P.head[0], sh[1] - 36 + P.head[1]];
    for (let i = 0; i <= 6; i++) { const u = i / 6, v = 1 - u, mx = sh[0] + 8, my = head[1] - 2, x = v * v * (sh[0] + 6) + 2 * v * u * mx + u * u * (head[0] - 24), y = v * v * (sh[1] - 6) + 2 * v * u * my + u * u * (head[1] + 2); vertebra(g, x, y, 6 - floor(i / 3), BONE, 9 - i / 2); }
    skull(g, head[0], head[1] + 8, 3, false);
  }
  function horse(name, i, flip) {
    const key = name + i + (flip ? '<' : '>'); let c = HORSES.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = HW; c.height = HH; const g = c.getContext('2d');
    if (flip) { g.translate(HW, 0); g.scale(-1, 1); g.drawImage(horse(name, i, false), 0, 0); } else paintHorse(g, (name === 'rear' ? REAR : GALLOP)[i]);
    HORSES.set(key, c); return c;
  }
  // where things are on it, from its feet (looking right): the fire is live, it is not part of the painted drawing
  const MANE = [[22, -72], [30, -86], [40, -98], [54, -108], [10, -70], [46, -100]];
  function drawHorse(g, x, y, a, name, i, now, shown = 1, front = true) {
    const flip = cos(a) < -.2, k = flip ? -1 : 1, P = (name === 'rear' ? REAR : GALLOP)[i], tip = P.tip || 0, X = (dx) => x + k * dx;
    const img = horse(name, i, flip), left = ev(x - (flip ? HW - OX : OX)), top = ev(y - OY), cut = round(HH * (1 - shown) / 2) * 2;
    // the cloud of fire round its neck and the fire inside its ribs, behind the bones
    // a rolling cloud of pale fire trailing back from the neck: dark outside, white at its heart, a new shape every few frames
    if (shown >= .7) for (const [shrink, col] of [[0, FIRE[4]], [3, FIRE[3]], [6, FIRE[2]], [10, FIRE[1]]]) MANE.forEach(([dx, dy], n) => { for (let j = 0; j < 3; j++) { const q = (now / 260 + j / 3 + rnd(n)) % 1, r = round((15 - j) * (1 - q * .6)) - shrink; if (r > 1) disc(g, X(dx - 10 - q * 34), y + dy - P.up - tip * .8 + 4 - q * 16 + sin(q * 6 + n) * 5, r, col); } });
    MANE.forEach(([dx, dy], n) => { if (shown < .7) return; flames(g, X(dx - 8), y + dy - P.up - tip * .8 + 12, 12, 24, 40, now, n * 13 + 3); });
    flames(g, X(-4), y - 30 - P.up, 16, 34, 30, now, 57, shown);
    flames(g, X(-78), y - 30 - P.up, 10, 14, 34, now, 91, shown);
    if (cut < HH) g.drawImage(img, 0, cut, HW, HH - cut, left, top + cut, HW, HH - cut);
    if (shown < 1) for (let j = 0; j < 24; j++) dot(g, X(-70 + j * 7), top + cut + rnd(j + floor(now / 40)) * 8 - 4, 4, FIRE[j % 3]);
    // fire at the hooves, the light of the eye, and embers coming off the bones
    for (const [dx, leg] of [[24, P.f[0]], [-34, P.h[0]]]) flames(g, X(dx + leg[0]), y + min(0, leg[1]) - 2, 8, 14, 20, now, 71 + dx, shown);
    for (let j = 0; j < 26; j++) { const q = (now / 420 + rnd(j + 5)) % 1; dot(g, X(-60 + rnd(j) * 130 - q * 34), y - 20 - rnd(j + 9) * 80 - q * 26, q < .4 ? 4 : 2, FIRE[q < .3 ? 1 : q < .65 ? 2 : 3]); }
  }

  // ---------- the stampede in pictures ----------
  const HERDS = new Map(), WAKES = [];
  const HIDE = .3; // seconds into the wind-up at which the pirate is gone inside the bones
  function herd(ctx, p, m, now, me) {
    let R = HERDS.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) HERDS.set(p, R = { m, t0: now - p.t * 1000, x: p.x, y: p.y, q: null, broke: false });
    R.t = p.t; R.seen = now; R.a = p.face;
    if (p.t < HIDE) return false;
    if (p.t < m.wu) { // rises out of the ground from the hooves up, then rears and screams
      const u = (p.t - HIDE) / (m.wu - HIDE), rear = u > .5;
      if (rear) drawHorse(ctx, p.x, p.y, p.face, 'rear', min(2, floor((u - .5) / .14)), now); else drawHorse(ctx, p.x, p.y, p.face, 'rear', 0, now, min(1, u / .46));
      return true;
    }
    if (!R.q) WAKES.push(R.q = { x: p.x, y: p.y, tx: p.x, ty: p.y, a: p.face, t0: now, t1: 0, seed: floor(now) % 83 });
    const q = R.q, running = p.t < m.wu + m.act + .02;
    if (running) { q.tx = p.x; q.ty = p.y; }
    const after = p.t - m.wu - m.act;
    if (after < .12) { drawHorse(ctx, p.x, p.y, p.face, 'run', running ? floor((p.t - m.wu) / .056) % 8 : 7, now); return true; }
    if (!q.t1) { q.t1 = now; q.tx = p.x; q.ty = p.y; }
    return false; // the horse has come apart (see wake) and the pirate is themself again
  }
  // the burning, frozen road
  function road2(g, q, now) {
    const age = now - q.t0, c = cos(q.a), s = sin(q.a), ran = hypot(q.tx - q.x, q.ty - q.y), fade = 1 - clamp((age - 1500) / 900, 0, 1);
    for (let d = -10, i = 0; d < ran; d += 6, i++) { const w = STA.half * (.55 + .45 * rnd(i + q.seed)) * fade; for (const side of [-1, 1]) { const x = q.x + c * d - s * w * side, y = q.y + s * d + c * w * side * .7; dot(g, x, y, i % 3 ? 4 : 6, FROST[i % 2 ? 1 : 2], 2); if (i % 3 === 0) dot(g, x - s * side * 6, y + c * side * 4, 2, FROST[0]); } }
    for (let d = 14, i = 0; d < ran; d += 26, i++) { const side = i % 2 ? 18 : -18, x = q.x + c * d - s * side, y = q.y + s * d + c * side * .7; shoe(g, x, y, 11, q.a, age < 900 ? FROST[0] : FROST[2], 4); if (age < 1900) { flames(g, x, y, 9, 16, 40 * fade, now, i + q.seed, fade); } if (i % 2 === 0) cracks(g, x, y, .5, 6, 20, i + q.seed, age < 700); }
  }
  // trampled air and earth at the chest of the horse
  function bowWave(g, q, now) {
    if (q.t1) return; const c = cos(q.a), s = sin(q.a), x = q.tx + c * 58, y = q.ty + s * 40, f = floor(now / 40);
    for (const [r, col, w] of [[44, FIRE[0], 4], [54, FIRE[2], 2], [64, FROST[1], 2]]) for (let i = -12; i <= 12; i++) { if ((i + f) % 5 === 0) continue; const b = q.a + i / 12 * 1.15, d = r - abs(i) * 1.4; dot(g, q.tx + c * 16 + cos(b) * d, q.ty - 30 + s * 12 + sin(b) * d * .9, w, col); }
    spray(g, x, q.ty - 4, f % 6, 18, 6, 8, f % 17, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.5); flat(g, x, q.ty + 2, 14 + (f % 4) * 9, FROST[1], 3, f);
  }
  // the end: it comes apart, bones thrown forward, and a pillar of cold fire
  function wake(g, q, now) {
    if (!q.t1) return; const k = (now - q.t1) / 1000; if (k > 1) return; const f = floor(k / .045), x = q.tx + cos(q.a) * 16, y = q.ty;
    if (k < .7) for (let i = 0; i < 22; i++) {
      const b = q.a + (rnd(i + q.seed) - .5) * 3.6, v = 80 + 180 * rnd(i + 11), up = 90 + 200 * rnd(i + 23), h = up * k - 420 * k * k + 20 + rnd(i) * 70; if (h < 0) { flames(g, x + cos(b) * v * k, y + sin(b) * v * k * .6, 3, 8, 16, now, i, 1 - k); continue; }
      const X = x + cos(b) * v * k, Y = y + sin(b) * v * k * .6 - h, r = rnd(i + 3) * 6 + k * 11, L = 5 + rnd(i + 8) * 8; for (const pass of [0, 1]) bone(g, X - cos(r) * L, Y - sin(r) * L, X + cos(r) * L, Y + sin(r) * L, 1, pass);
    }
    if (f < 9) { flat(g, x, y, 20 + f * 18, f < 3 ? FIRE[0] : FROST[1], f > 4 ? 3 : 0, f); flat(g, x, y, 12 + f * 13, FIRE[f < 4 ? 2 : 3], 4, f); spray(g, x, y - 26, f, 40, 14, 13, q.seed + 4, [FROST[0], FIRE[1], BONE.l, FIRE[3]]); }
    if (k < .6) { const w = 60 * (1 - k / .6), top = 140 * min(1, k * 9); for (const [m, col] of [[1, FIRE[3]], [.6, FIRE[2]], [.25, FIRE[0]]]) for (let j = 0; j < top; j += 4) { const half = w * m / 2 * (1 + .35 * sin(j / 12 - k * 36)) * (1 - j / 180); dot(g, x - half, y - j, ev(half * 2) || 2, col, 4); } }
    if (k < .45) skull(g, x + cos(q.a) * (46 + k * 130), y - 80 - 60 * k + 300 * k * k, 3, cos(q.a) < -.2);
    flames(g, x, y, 30, 90, 90, now, q.seed + 2, 1 - k);
  }
  // getting ready: everything round the pirate goes cold, and bones come flying in from all sides
  function summon(g, R, now) {
    const age = now - R.t0, u = clamp(age / ((R.m.wu || .75) * 1000), 0, 1), f = floor(age / STEP);
    cracks(g, R.x, R.y, u, 13, 80, 41, true);
    for (let i = 0; i < 3; i++) { const q = (age / 200 + i / 3) % 1; flat(g, R.x, R.y, 100 * (1 - q) + 8, q > .6 ? FIRE[1] : q > .3 ? FIRE[2] : FROST[2], q > .6 ? 0 : 4, f + i); }
    if (u < .66) {
      for (let i = 0; i < 20; i++) { const late = rnd(i + 2) * .3, k = clamp((u - late) / .34, 0, 1); if (k <= 0 || k >= 1) continue; const b = i / 20 * PI * 2 + rnd(i) * .5, d = 130 * (1 - k * k), X = R.x + cos(b) * d, Y = R.y - 34 + sin(b) * d * .7, r = b + k * 9, L = 5 + rnd(i + 8) * 7; for (const pass of [0, 1]) bone(g, X - cos(r) * L, Y - sin(r) * L, X + cos(r) * L, Y + sin(r) * L, 1, pass); dot(g, X + cos(b) * 12, Y + sin(b) * 8, 4, FIRE[2]); dot(g, X + cos(b) * 20, Y + sin(b) * 14, 2, FIRE[3]); }
      flames(g, R.x, R.y, 30, 40, 100 * u + 20, now, 23);
    } else { const k = (u - .66) / .34; for (const late of [0, .25, .5]) { const v = k - late; if (v > 0) { flat(g, R.x, R.y, 20 + v * 190, v < .25 ? FIRE[0] : FIRE[2], v > .4 ? 3 : 0, f); flat(g, R.x, R.y, 12 + v * 170, FROST[1], 4, f); } } spray(g, R.x, R.y - 6, f % 8, 30, 20, 11, 3, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.8); }
  }
  // the sky goes dark while it is here
  function night(g, now, W) {
    let a = 0; for (const [, R] of HERDS) if (hypot(R.x - W.player.x, R.y - W.player.y) < 420) a = max(a, .46 * clamp((now - R.t0) / 300, 0, 1));
    for (const q of WAKES) if (hypot(q.tx - W.player.x, q.ty - W.player.y) < 460) a = max(a, .46 * (q.t1 ? 1 - clamp((now - q.t1) / 500, 0, 1) : 1));
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#10121e'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
  }
  function herdThings(add, g, now) {
    for (const [p, R] of HERDS) { if (p.state !== 'attack' || p.move !== R.m || now - R.seen > 200) { if (R.q && !R.q.t1) R.q.t1 = now; HERDS.delete(p); continue; } if (!R.q) add(R.y - 3, () => summon(g, R, now)); }
    for (let i = WAKES.length - 1; i >= 0; i--) if (now - WAKES[i].t0 > 2600 || now < WAKES[i].t0) WAKES.splice(i, 1);
    for (const q of WAKES) { add(min(q.y, q.ty) - 60, () => road2(g, q, now)); add(q.ty + 4, () => bowWave(g, q, now)); add(q.ty + 6, () => wake(g, q, now)); }
  }

  // ================= where the hands are, and when a blow lets go =================
  const SEEN = new WeakMap(); // pirate -> the blow last answered
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'bakotsu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakoz') { grave(p, m, s, o, fx, now, me, W); return false; }
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakoc') return herd(ctx, p, m, now, me);
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakox') { ride(p, m, s, o, fx, now, me, W); return false; }
    if (!on || p.state !== 'attack' || !m || !(/^cast:bakom/.test(clip || '') || /^light\d/.test(clip || ''))) return false;
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return false;
    const last = SEEN.get(p); if (last && last.m === m && p.t >= last.t) { last.t = p.t; return false; }
    SEEN.set(p, { m, t: p.t });
    const weapon = !/^cast:bakom/.test(clip), b = weapon ? (m.bk || ((m.c | 0) % 4) + 1) : +clip.slice(-1);
    const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = (fx && fx.lift) || 0;
    const at = (h) => [p.x + (h[0] - 24) * S * f, p.y + (h[1] - 61) * S - lift];
    const [hx, hy] = at(b === 2 ? H.l : H.r), q = { b, weapon, x: hx, y: hy, px: p.x, py: p.y, a: p.face, t0: now, seed: floor(now) % 97 };
    BLOWS.push(q);
    if (me) { if (weapon) { W.noise(.12, .035, 4600); W.tone(1250, .1, 'triangle', .02, -700); } else if (b === 3) { W.tone(430, .3, 'sawtooth', .045, 380); W.noise(.3, .06, 2000); } else if (b === 4) { W.noise(.18, .08, 3800); W.tone(900, .2, 'triangle', .05, -600); } else W.noise(.1, .06, 1500); }
    return false;
  }
  function things(add, g, now) {
    for (let i = BLOWS.length - 1; i >= 0; i--) if (now - BLOWS[i].t0 > 600 || now < BLOWS[i].t0) BLOWS.splice(i, 1);
    for (let i = MARKS.length - 1; i >= 0; i--) if (now - MARKS[i].t0 > 320 || now < MARKS[i].t0) MARKS.splice(i, 1);
    for (const q of BLOWS) {
      const over = q.py + (sin(q.a) > -.3 ? 64 : -1);
      if (q.weapon) add(over, () => trailing(g, q, now));
      else if (q.b === 3) { add(q.py - 1, () => stamp(g, q, now, false)); add(over, () => stamp(g, q, now, true)); }
      else if (q.b === 4) add(over, () => slash(g, q, now));
      else add(over, () => kick(g, q, now));
    }
    for (const M of MARKS) add(M.t.y + 66, () => struck(g, M, now));
    graveThings(add, g, now);
  }
  const clear = () => { BLOWS.length = 0; MARKS.length = 0; PENDING.length = 0; RUNS.clear(); TRAILS.length = 0; RIDES.clear(); PATHS.length = 0; HERDS.clear(); WAKES.length = 0; CUTS.length = 0; };
  const reset = (p) => { solid(p); RUNS.delete(p); RIDES.delete(p); HERDS.delete(p); for (let i = PENDING.length - 1; i >= 0; i--) if (PENDING[i].p === p) PENDING.splice(i, 1); };

  K.add({
    id: 'bakotsu',
    fruit: {
      name: 'Uma Uma no Mi, Model: Bakotsu', type: 'Mythical Zoan', rarity: 'legendary', color: '#e6dcc2', dark: '#4a3a4e', role: 'Speed and a killing cold', off: true,
      moves: [K.move('Grave Cut', 'You go past one enemy faster than it can see, with the speed of the dead horse. A beat later the cut opens and the cold stops them where they stand.', 'bakoz', 230, [.34, .16, .42], 24, 70, 8, { parts: 'bakocut', short: 'Grave Cut', icon: 'bako_cut', knock: 30, radius: 0 }),
        K.move('Bone Gallop', 'You gallop from one enemy to the next, cutting each as you pass. Nothing seems to happen. Then every cut opens at once and the cold takes them all.', 'bakox', 260, [.4, .11, .5], 32, 100, 13, { parts: 'bakogallop', short: 'Gallop', icon: 'bako_gallop', knock: 30, radius: 0 }),
        K.move('Underworld Stampede', 'Bones fly to you from everywhere and you are the dead horse. It rears, screams, and tramples everything in a wide straight road, leaving it frozen.', 'bakoc', 480, [.75, .9, .7], 46, 140, 22, { parts: 'bakostampede', short: 'Stampede', icon: 'bako_stampede', knock: 160, radius: 0 })], passive: 'The cold of the dead horse follows your blows, and the fourth one freezes.', desc: 'A pale, ridged fruit as cold as a grave. It smells of old ash.',
    },
    icons: { bako_stampede: ['....ss...', '...sSSs..', '..sSsSSs.', '..sSSSSSs', '.sSSs.sSs', '.sSSs..s.', 'sSSs.....', 'sSSs.....', 'sSs......'], bako_gallop: ['.ss......', 's..s.....', 's..s.....', '....ss...', '...s..s..', '...s..s..', '......ss.', '.....s..s', '.....s..s'], bako_cut: ['........s', '.......ss', '......sS.', '.....sSs.', 's...sSs..', '.s.sSs...', '..sSs....', '.sSs.s...', 'ss....s..'], fruit_bakotsu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    status: { bako_chill: { max: CHILL, draw: chilled }, bako_freeze: { hold: true, max: FREEZE, tint: 'rgba(214,224,226,.55)', draw: (g, e, now, m) => frozen(g, e, now, m, FREEZE) }, bako_grave: { hold: true, max: CUT.hold, tint: 'rgba(214,224,226,.55)', draw: (g, e, now, m) => frozen(g, e, now, m, CUT.hold) } },
    casts, attack, veto, hit, body, things, cast, tick, world, run: { 'cast:bakoz': cut, 'cast:bakox': gait, 'cast:bakoc': stampede }, pack: (p) => [p.bkN | 0, p.bkX | 0, p.bkY | 0], under: (g, now, W) => { dim(g, now, W); night(g, now, W); }, over: (g, now, W) => impact(g, now, W), reset, leave: clear,
    style: 'Grave Hooves',
    _: { BLOWS, MARKS, PENDING, CUTS, TRAILS, horse },
  });
})();
