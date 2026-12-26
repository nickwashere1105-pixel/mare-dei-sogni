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
  // C: `dashes` flashes over an ellipse `area` wide, its middle `ahead` of the pirate, then `wind` of silence while the blade goes home, and everything opens
  const REAP = { ahead: 210, area: 300, dashes: 26, dash: .052, wind: .65 };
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
    if (mv.parts === 'bakocut' || mv.parts === 'bakogallop' || mv.parts === 'bakoreap') return { k: 'bako_grave', time: CUT.hold };
    if (mv.fruit || mv.type !== 'light' || !mv.bk || W.player.claw === 0) return;
    const b = mv.bk;
    if (b === 4) { W.tone(1500, .22, 'triangle', .07, -900); W.noise(.3, .09, 5200); W.tone(90, .4, 'sine', .13, -30); W.freeze(.11); W.shake(4); }
    else if (b === 3) { W.tone(62, .36, 'sine', .2, -24); W.noise(.3, .15, 420); W.tone(210, .1, 'square', .07, -130); W.freeze(.09); W.shake(7); }
    else { W.tone(b === 1 ? 150 : 176, .11, 'square', .08, -90); W.noise(.08, .09, 900); W.tone(720, .08, 'triangle', .04, -300); W.freeze(.04); W.shake(2); }
    if (MARKS.length < 40) MARKS.push({ t, a: ang, b, t0: performance.now() });
    return b === 4 ? { k: 'bako_freeze', time: FREEZE } : { k: 'bako_chill', time: CHILL };
  }

  // ---------- Z, Grave Cut ----------
  const PENDING = [], SNAPS = [], HOOVES = [], PACES = new WeakMap();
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
  // ---------- Z on horseback, Passing Slash ----------
  // a charge straight through, the blade held out: everyone within `half` of the line is cut, and every cut opens together
  const PASS = { dist: 230, half: 42, back: .3, click: .66, len: 50 }; // `back` = how long the blade is held out, `click` = when it is home again, both after the charge
  function pass(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.ran = 0; mv.caught = new Set(); W.tone(55, mv.wu, 'sawtooth', .06, 60); W.noise(.12, .07, 6000); W.tone(2000, .04, 'square', .04, -400); }
    if (p.t < mv.wu) { const e = pick(p, W); if (e && p.t < mv.wu - .12) p.face = atan2(e.y - p.y, e.x - p.x); return; }
    const t = p.t - mv.wu;
    if (mv.done) return;
    if (mv.rode) { // the blade goes home, and only its click lets the cuts open
      if (!mv.noto && t > mv.act + PASS.back) { mv.noto = 1; W.noise(PASS.click - PASS.back, .05, 6500); W.tone(900, PASS.click - PASS.back, 'sine', .02, 700); }
      if (t >= mv.act + PASS.click) { mv.done = 1; W.tone(2400, .05, 'square', .11, -500); W.tone(3600, .12, 'triangle', .08, -150); W.freeze(.14); W.shake(4); }
      return;
    }
    if (!mv.off) { mv.off = 1; W.tone(3200, .26, 'sawtooth', .07, -2300); W.noise(.22, .24, 7000); W.tone(1700, .5, 'triangle', .06, 500); W.tone(60, .45, 'sine', .24, -26); W.freeze(.09); W.shake(12); }
    p.invuln = max(p.invuln, .08); p.ghost = true; p.bkRun = 1;
    const c = cos(p.face), sn = sin(p.face); let left = min(PASS.dist, PASS.dist * t / mv.act) - mv.ran;
    while (left > .01 && !mv.stop) {
      const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
      if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r)) { mv.stop = 1; break; }
      p.x = x; p.y = y; mv.ran += d; reach(); // at every step of the way, so a fast charge skips nobody
    }
    reach();
    function reach() {
      for (const e of W.targets()) {
        if (mv.caught.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn;
        if (along > -24 && along < 30 + e.r && abs(dy * c - dx * sn) < PASS.half + e.r && W.clear(p.x, p.y, e.x, e.y)) { mv.caught.add(e); PENDING.push({ p, mv, e, t: .02, a: p.face, tick: 0, wait: true }); W.freeze(.04); }
      }
    }
    if (t >= mv.act || mv.stop) { mv.rode = 1; solid(p); W.noise(.3, .1, 900); W.shake(4); }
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
  // is (x, y) inside the ground of the flashing cuts / already passed by the slash, `gone` px out
  const inArea = (ox, oy, a, x, y, r) => hypot(x - ox - cos(a) * REAP.ahead, (y - oy - sin(a) * REAP.ahead) / .7) < REAP.area + r;
  const flashEnd = REAP.dashes * REAP.dash;
  function reap(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.step = 0; mv.caught = new Set(); p.bkS = 1 + floor(Math.random() * 997); W.tone(58, mv.wu, 'sawtooth', .08, 120); W.noise(mv.wu, .08, 500); }
    if (p.t < mv.wu) { if (p.lock && p.lock.alive !== false) p.face = atan2(p.lock.y - p.y, p.lock.x - p.x); p.invuln = max(p.invuln, .1); return; }
    if (mv.boom) return;
    const t = p.t - mv.wu;
    p.invuln = max(p.invuln, .1); p.ghost = true; p.bkRun = 1;
    if (mv.step < REAP.dashes && t > mv.step * REAP.dash) { mv.step++; W.noise(.06, .13, 3200 + mv.step * 90); W.tone(880 + mv.step * 30, .05, 'square', .04, -500); W.shake(mv.step % 3 ? 4 : 7); }
    // back where he started: the blade slides home, nothing moves, and the guard clicks
    if (t > flashEnd && !mv.draw) { mv.draw = 1; W.tone(2600, REAP.wind * .7, 'sine', .025, -1900); W.noise(REAP.wind * .7, .04, 6000); }
    if (t > mv.act - .12 && !mv.click) { mv.click = 1; W.tone(2100, .05, 'square', .09, -300); W.tone(3100, .09, 'triangle', .06, -100); W.freeze(.16); }
    for (const e of W.targets()) {
      if (mv.caught.has(e) || !W.clear(p.x, p.y, e.x, e.y)) continue;
      if (inArea(p.x, p.y, p.face, e.x, e.y, e.r)) mv.caught.add(e);
    }
    // and now every cut there is opens together
    if (p.t >= mv.wu + mv.act) {
      mv.boom = 1; solid(p);
      for (const e of mv.caught) if (e.alive !== false) W.damage(e, mv, p.face);
      W.noise(.8, .3, 3400); W.noise(.35, .22, 7000); W.tone(46, 1, 'sine', .3, -16); W.tone(1400, .45, 'triangle', .1, -1100); W.tone(2400, .6, 'sawtooth', .05, -2100); W.noise(1, .14, 380); W.shake(20); W.freeze(.26);
    }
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
  // passive: a second of running and the horse takes over, 15% faster until you stop
  const PACE = { after: 1, speed: 1.15, cold: 1.15, moving: 40 };
  function tick(p, dt) {
    if (p.bkRun && !(p.state === 'attack' && p.move && cast(null, p.move))) solid(p); // a flight broken off some other way
    saddle(p); // whatever changed the form, the three keys follow it
    p.bkGo = p.state === 'move' && hypot(p.vx, p.vy) > PACE.moving ? (p.bkGo || 0) + dt : 0;
  }
  const stat = (k, p) => (k !== 'speed' ? 1 : (p.bkH ? HYB.speed : 1) * (p.bkGo >= PACE.after ? PACE.speed : 1));
  // passive: what the cold holds still takes 15% more
  function deal(t) {
    const M = t.marks; if (!M || !(M.bako_freeze || M.bako_grave)) return 1;
    const now = performance.now(); if (!SNAPS.some((q) => q.t === t && now - q.t0 < 120) && SNAPS.length < 20) SNAPS.push({ t, t0: now, seed: floor(now) % 61 });
    return PACE.cold;
  }
  const cast = (F, mv) => ['bakocut', 'bakogallop', 'bakoreap'].includes(mv.parts);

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
    // low and coiled, gone, back on one knee with the blade sliding home, a long stillness, and only then upright
    bakoc: [[0, {}], [.5, { r: [-3, 6], l: [1, 6], lean: 3, crouch: 5, wide: 7 }], [1, { r: [-6, 6], l: [-1, 6], lean: 7, crouch: 8, wide: 9 }], [1.68, { r: [-6, 6], l: [-1, 6], lean: 7, crouch: 8, wide: 9 }], [1.74, { r: [9, 2], l: [-6, 5], lean: 6, crouch: 8, wide: 10 }], [1.95, { r: [-3, 7], l: [-6, 6], lean: 5, crouch: 9, wide: 10 }], [2.5, { r: [-4, 7], l: [-6, 6], lean: 4, crouch: 9, wide: 10 }], [3, {}]],
    // both hands to the hip and very still, one motion out to the far side, held, then slowly home
    bakohz: [[0, {}], [.4, { r: [-2, 7], l: [-3, 6], lean: 5, wide: 4 }], [1, { r: [-4, 7], l: [-4, 6], lean: 7, wide: 4 }], [1.25, { r: [13, 2], l: [-7, 5], lean: 9, wide: 4 }], [2.1, { r: [12, 4], l: [-6, 5], lean: 6, wide: 4 }], [2.35, { r: [10, 5], l: [-4, 6], lean: 4, wide: 3 }], [2.7, { r: [0, 6], l: [-3, 6], lean: 2, wide: 3 }], [3, {}]],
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
    stood(g, G.s, G.o, G.x, G.y, age < 110 ? FIRE[1] : age < 220 ? FIRE[3] : FIRE[4], .85 * (1 - age / 340));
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
      if (q.p || q.sharp) { needle(g, x - cc * 420, y - cs * 420, x + cc * 420, y + cs * 420, 18, col); continue; }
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
    reapThings(add, g, now); rideThings(add, g, now); chargeThings(add, g, now);
    for (let i = CUTS.length - 1; i >= 0; i--) if (now - CUTS[i].t1 > 850 || now < CUTS[i].t0) CUTS.splice(i, 1);
    for (const q of CUTS) {
      if (now < q.t1) { q.x = q.e.x; q.y = q.e.y; add(q.y + 70, () => q.p || q.sharp ? held(g, q) : waiting(g, q, now)); }
      else add(q.y + 90, () => q.p || q.sharp ? split(g, q, (now - q.t1) / 1000) : open(g, q, (now - q.t1) / 1000, now));
    }
  }

  // ---------- Thousand Graves in pictures ----------
  const REAPS = new Map(), BOOMS = [];
  // the places the pirate flashes between: the same on every screen, from nothing but where they stood and which way they faced
  // picked afresh for every cast from one number, which a friend is sent: each place is the farthest of a few thrown down at random, so he never goes the same way twice
  function route2(R, seed) {
    if (R.seed === seed && R.pts) return; R.seed = seed; R.pts = [[R.x, R.y]];
    const cx = R.x + cos(R.a) * REAP.ahead, cy = R.y + sin(R.a) * REAP.ahead;
    for (let i = 1; i < REAP.dashes; i++) {
      const [px, py] = R.pts[i - 1]; let pick = null, far = -1;
      for (let k = 0; k < 3; k++) { const n = seed * 7.31 + i * 13 + k * 101, a = rnd(n) * PI * 2, d = REAP.area * (.25 + .75 * sqrt(rnd(n + 3))), x = cx + cos(a) * d, y = cy + sin(a) * d * .65, l = hypot(x - px, y - py); if (l > far) { far = l; pick = [x, y]; } }
      R.pts.push(pick);
    }
    R.pts.push([R.x, R.y]);
  }
  // most runs break once on the way, off to one side or the other: [from, bend, to]
  function run(R, i) {
    const [ax, ay] = R.pts[i], [bx, by] = R.pts[i + 1], n = R.seed * 3.7 + i * 17, L = hypot(bx - ax, by - ay) || 1;
    const off = rnd(n) < .3 ? 0 : (rnd(n + 1) < .5 ? -1 : 1) * (26 + rnd(n + 2) * 64), at = .3 + rnd(n + 4) * .4;
    return [[ax, ay], [ax + (bx - ax) * at - (by - ay) / L * off, ay + (by - ay) * at + (bx - ax) / L * off], [bx, by]];
  }
  // a shape filled row by row on the world's 2 x 2 pixels: hard edges, nothing soft
  function poly(g, pts, col) {
    let lo = Infinity, hi = -Infinity; for (const [, y] of pts) { lo = min(lo, y); hi = max(hi, y); }
    g.fillStyle = col;
    for (let y = ev(lo); y <= hi; y += 2) {
      const xs = [], Y = y + 1;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > Y !== by > Y) xs.push(ax + (bx - ax) * (Y - ay) / (by - ay)); }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) { const a = ev(xs[i]), b = ev(xs[i + 1]); g.fillRect(a, y, max(2, b - a), 2); }
    }
  }
  // two points and a belly: a needle. `at` = where along it the belly is
  function needle(g, x0, y0, x1, y1, w, col, at = .5) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 4 || w < 1) return;
    const nx = -(y1 - y0) / L * w / 2, ny = (x1 - x0) / L * w / 2, mx = x0 + (x1 - x0) * at, my = y0 + (y1 - y0) * at;
    poly(g, [[x0, y0], [mx + nx, my + ny], [x1, y1], [mx - nx, my - ny]], col);
  }
  // a blade of light: a dark rim, a pale body, a white heart, all running out to points
  function blade(g, x0, y0, x1, y1, w, at = .5) {
    const dx = x1 - x0, dy = y1 - y0;
    needle(g, x0 - dx * .05, y0 - dy * .05, x1 + dx * .05, y1 + dy * .05, w + 4, FIRE[4], at);
    needle(g, x0, y0, x1, y1, w * .66, FIRE[2], at);
    needle(g, x0 + dx * .06, y0 + dy * .06, x1 - dx * .06, y1 - dy * .06, w * .3, FIRE[0], at);
  }
  // a hairline that is one unbroken stroke
  function hair(g, x0, y0, x1, y1) { needle(g, x0, y0 + 2, x1, y1 + 2, 4, BONE.o); needle(g, x0, y0, x1, y1, 4, FIRE[0]); }
  // needles thrown out from a point, drawing away from it as they go
  function burst(g, x, y, n, r, len, w, seed, col) { for (let i = 0; i < n; i++) { const b = (i + rnd(i + seed) * .6) / n * PI * 2, l = len * (.5 + rnd(i + seed + 9)); needle(g, x + cos(b) * r, y + sin(b) * r * .6, x + cos(b) * (r + l), y + sin(b) * (r + l) * .6, w, col, .3); } }
  function figure(g, R, x, y, tint, alpha) { stood(g, R.s, R.o, x, y, tint, alpha); }
  // the cut a run leaves: two strokes with a sharp turn between, longer at both ends than the step that made it
  function strokes(R, i) {
    const [[ax, ay], [mx, my], [bx, by]] = run(R, i);
    return [[ax - (mx - ax) * .16, ay - (my - ay) * .16 - 26, mx, my - 26], [mx, my - 26, bx + (bx - mx) * .16, by + (by - my) * .16 - 26]];
  }
  // the flashes themselves, and the cuts they leave hanging in the air
  function flurry(g, R, now) {
    const t = R.t - R.m.wu; if (t < 0) return;
    for (let i = 0; i < REAP.dashes; i++) {
      const k = (t - i * REAP.dash) / REAP.dash; if (k < 0) break;
      const [[ax, ay], [mx, my], [bx, by]] = run(R, i), dx = bx - mx, dy = by - my, wide = 16 + rnd(R.seed + i * 5) * 18;
      const legs = strokes(R, i);
      legs.forEach(([x0, y0, x1, y1], n) => {
        const grow = clamp(k * 3 - n, 0, 1); if (!grow) return;
        if (k < 3) blade(g, x0, y0, x0 + (x1 - x0) * grow, y0 + (y1 - y0) * grow, wide * (1 - clamp((k - 1) / 2, 0, 1) * .75), n ? .35 : .65);
        else { hair(g, x0, y0, x1, y1); const lit = (t - flashEnd) / (REAP.wind * .7) * REAP.dashes - i; if (lit > 0 && lit < 3) blade(g, x0, y0, x1, y1, 16 - lit * 4); const u = (now / (300 + rnd(i + n * 9) * 260) + rnd(i + n)) % 1; if (u < .7) needle(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, x0 + (x1 - x0) * (u + .25), y0 + (y1 - y0) * (u + .25), 8, FIRE[0]); }
      });
      // he was there: a figure still standing where he turned, the ground splitting under it
      if (k >= 1 && k < 6 && i < REAP.dashes - 1) figure(g, R, bx, by, FIRE[k < 3 ? 1 : 2], .75 * (1 - k / 6));
      if (k >= .5 && k < 4) burst(g, bx, by, 9, 8 + k * 10, 24 * (1 - k / 4), 6 * (1 - k / 5), i + 5, k < 2 ? FIRE[0] : FIRE[2]);
      // streaks beside the run, torn off by the speed of it
      if (k < 2) { const L = hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; for (let j = 0; j < 4; j++) { const off = (rnd(i * 7 + j) - .5) * 64, at = rnd(i + j * 13) * L, len = (60 + rnd(j + i) * 100) * (1 - k / 2); needle(g, mx + ux * (at - len) - uy * off, my - 26 + uy * (at - len) + ux * off, mx + ux * at - uy * off, my - 26 + uy * at + ux * off, 4, j % 2 ? FIRE[0] : FIRE[1], .85); } }
      if (k < 1) for (let j = 4; j >= 0; j--) { const u = clamp(k * 1.5 - j * .13, 0, 1), [fx0, fy0, fx1, fy1, v] = u < .5 ? [ax, ay, mx, my, u * 2] : [mx, my, bx, by, u * 2 - 1]; figure(g, R, fx0 + (fx1 - fx0) * v, fy0 + (fy1 - fy0) * v, j ? FIRE[min(4, j)] : null, [1, .65, .48, .32, .2][j]); }
    }
  }
  // C's cut on an enemy: a hard stroke that waits, then splits wide
  function held(g, q) { const x = q.e.x, y = q.e.y - 22, cc = cos(q.ang), cs = sin(q.ang); hair(g, x - cc * 34, y - cs * 34, x + cc * 34, y + cs * 34); }
  function split(g, q, k) {
    const f = floor(k / .045), x = q.x, y = q.y - 22, cc = cos(q.ang), cs = sin(q.ang); if (f > 13) return;
    const L = [70, 120, 135, 140, 140, 136, 128, 116, 100, 84, 66, 48, 30, 16][f], w = [14, 36, 30, 24, 20, 17, 14, 12, 10, 8, 7, 6, 4, 3][f];
    if (f < 9) burst(g, q.x, q.y - 18, 14, 14 + f * 12, 48 * (1 - f / 10), 8 * (1 - f / 11), q.seed, f < 3 ? FIRE[0] : FIRE[2]);
    blade(g, x - cc * L, y - cs * L, x + cc * L, y + cs * L, w);
    if (f >= 1 && f < 10) { const top = [0, 70, 120, 140, 140, 130, 110, 86, 60, 34][f]; blade(g, q.x, q.y + 6, q.x, q.y - top, 22 * (1 - f / 11), .25); for (const side of [-1, 1]) needle(g, q.x + side * 8, q.y + 4, q.x + side * (22 + f * 3), q.y - top * .55, 8 * (1 - f / 11), FIRE[0], .25); }
  }
  // the opening: every hanging cut flares at once, narrows, and throws splinters off both sides
  function boom(g, b, now) {
    b.segs.forEach(([x0, y0, x1, y1], i) => {
      // one cut after the other, in the order he made them: a crackle, not a single blot
      const k = (now - b.t0) / 1000 - floor(i / 2) * .016, f = floor(k / .045); if (k < 0 || f > 9) { if (k < 0) hair(g, x0, y0, x1, y1); return; }
      const w = [34, 24, 17, 12, 9, 7, 5, 4, 3, 2][f] * (.55 + .45 * rnd(i + 3)), L = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, gap = f * f * .22;
      // and it parts down the middle, the two halves drawing away from each other
      if (f < 2) blade(g, x0, y0, x1, y1, w); else for (const side of [-1, 1]) needle(g, x0 + nx * side * gap, y0 + ny * side * gap, x1 + nx * side * gap, y1 + ny * side * gap, w * .7, side < 0 ? FIRE[0] : FIRE[2]);
      for (let j = 0; j < 2; j++) {
        const u = .15 + .7 * rnd(i * 5 + j), side = j % 2 ? 1 : -1, d = 8 + k * (170 + 220 * rnd(i + j * 11)), l = (26 - k * 40) * (.5 + rnd(j + i)), x = x0 + (x1 - x0) * u + nx * side * d, y = y0 + (y1 - y0) * u + ny * side * d + k * k * 160;
        if (l > 6) needle(g, x, y, x + nx * side * l + (x1 - x0) / L * l * .4, y + ny * side * l + (y1 - y0) / L * l * .4, 7, j ? FIRE[0] : FIRE[2], .35);
      }
    });
  }
  // the world itself is in pieces along the three longest cuts: each side slides along its cut and settles back
  let SHEET = null;
  function shatter(g, now, W) {
    for (const b of BOOMS) {
      const k = (now - b.t0 - 110) / 1000; if (k < 0 || k > .5 || hypot(b.x - W.player.x, b.y - W.player.y) > 700) continue;
      const m = g.getTransform(), C = g.canvas; if (!SHEET) SHEET = document.createElement('canvas');
      if (SHEET.width !== C.width || SHEET.height !== C.height) { SHEET.width = C.width; SHEET.height = C.height; }
      const S = SHEET.getContext('2d'), amp = (k < .22 ? 1 : 1 - (k - .22) / .28) * 24 * hypot(m.a, m.b), far = 4 * (C.width + C.height);
      b.main.forEach(([x0, y0, x1, y1], i) => {
        const px = m.a * x0 + m.c * y0 + m.e, py = m.b * x0 + m.d * y0 + m.f, qx = m.a * x1 + m.c * y1 + m.e, qy = m.b * x1 + m.d * y1 + m.f, L = hypot(qx - px, qy - py) || 1, ux = (qx - px) / L, uy = (qy - py) / L, side = i % 2 ? 1 : -1, off = round(amp * (1 - i * .2));
        S.clearRect(0, 0, C.width, C.height); S.drawImage(C, 0, 0);
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.moveTo(px - ux * far, py - uy * far); g.lineTo(px + ux * far, py + uy * far); g.lineTo(px + ux * far - uy * far * side, py + uy * far + ux * far * side); g.lineTo(px - ux * far - uy * far * side, py - uy * far + ux * far * side); g.closePath(); g.clip();
        g.fillStyle = '#120c18'; g.fillRect(0, 0, C.width, C.height); g.drawImage(SHEET, round(ux * off * side), round(uy * off * side)); g.restore();
      });
    }
  }
  // the sky goes dark while it lasts, darkest in the silence
  function night(g, now, W) {
    let a = 0; for (const [p, R] of REAPS) if (hypot(R.x - W.player.x, R.y - W.player.y) < 700) a = max(a, (p.t - R.m.wu > flashEnd ? .66 : .5) * clamp((now - R.t0) / 300, 0, 1) * (p.t < R.m.wu + R.m.act ? 1 : 0));
    for (const b of BOOMS) if (hypot(b.x - W.player.x, b.y - W.player.y) < 760) a = max(a, .66 * (1 - clamp((now - b.t0 - 150) / 600, 0, 1)));
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#10121e'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
  }
  // follows a pirate through the move, mine or a friend's. true = the pirate is away, and is not to be drawn where they stand
  function reaping(p, m, s, o, now, W) {
    let R = REAPS.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) REAPS.set(p, R = { m, t0: now - p.t * 1000, x: p.x, y: p.y, a: p.face, road: null, cut: new Set() });
    R.t = p.t; R.seen = now; R.a = p.face; R.s = { ...s }; R.o = { ...o };
    if (p.t < m.wu) { R.x = p.x; R.y = p.y; R.pts = null; return false; }
    route2(R, (p === W.player ? p.bkS : p.fk && p.fk[3]) | 0);
    const t = p.t - m.wu, t1 = now + max(0, m.act - t) * 1000;
    // whoever it catches gets a hair of white across them until everything opens
    if (t < m.act) for (const e of W.enemies()) {
      if (!e.alive || R.cut.has(e)) continue;
      if (!(inArea(R.x, R.y, R.a, e.x, e.y, e.r) && t > flashEnd * .2)) continue;
      R.cut.add(e); CUTS.push({ e, x: e.x, y: e.y, t0: now, t1, seed: floor(now + e.x) % 89, ang: CUTA + (R.cut.size % 2 ? 0 : 1.24), size: .85, p, m });
    }
    if (t >= m.act && !R.boom && R.pts) {
      const segs = []; for (let i = 0; i < REAP.dashes; i++) segs.push(...strokes(R, i));
      const long = (q) => hypot(q[2] - q[0], q[3] - q[1]), main = [];
      for (const q of [...segs].sort((a, b) => long(b) - long(a))) { const a = atan2(q[3] - q[1], q[2] - q[0]); if (main.every((o) => abs(sin(a - atan2(o[3] - o[1], o[2] - o[0]))) > .5)) main.push(q); if (main.length > 2) break; }
      BOOMS.push(R.boom = { x: R.x, y: R.y, segs, main, t0: now });
    }
    return t < flashEnd;
  }
  function reapThings(add, g, now) {
    for (const [p, R] of REAPS) {
      if (p.state !== 'attack' || p.move !== R.m || now - R.seen > 200) { REAPS.delete(p); continue; }
      if (p.t < R.m.wu) { add(R.y - 3, () => { const u = p.t / R.m.wu; for (let i = 0; i < 3; i++) { const q = (u * 2 + i / 3) % 1; burst(g, R.x, R.y, 14, 90 * (1 - q) + 6, 26, 5, i * 7, q > .5 ? FIRE[0] : FIRE[2]); } }); continue; }
      if (R.pts && !R.boom) add(R.y + 120, () => flurry(g, R, now));
    }
    for (let i = BOOMS.length - 1; i >= 0; i--) if (now - BOOMS[i].t0 > 900 || now < BOOMS[i].t0) BOOMS.splice(i, 1);
    for (const b of BOOMS) add(b.y + 400, () => boom(g, b, now));
    // broken off before the end: those cuts never open
    for (let i = CUTS.length - 1; i >= 0; i--) { const q = CUTS[i]; if (q.p && now < q.t1 - 60 && (q.p.state !== 'attack' || q.p.move !== q.m)) CUTS.splice(i, 1); }
  }

  // ---------- the passives in pictures ----------
  // running: read from where the pirate has been, so a friend's screen needs nothing sent to it
  function pace(p, now) {
    let q = PACES.get(p); if (!q) PACES.set(p, q = { x: p.x, y: p.y, t: now, go: 0, step: 0, n: 0, ph: 0, run: 0, k: cos(p.face) < 0 ? -1 : 1, h: 0 });
    if (abs(cos(p.face)) > .3) q.k = cos(p.face) < 0 ? -1 : 1;
    const dt = (now - q.t) / 1000; if (dt < .03) return q;
    const d = hypot(p.x - q.x, p.y - q.y), v = d / dt, a = atan2(p.y - q.y, p.x - q.x);
    q.go = p.state === 'move' && v > PACE.moving && v < 600 && dt < .25 ? q.go + dt : 0; q.x = p.x; q.y = p.y; q.t = now;
    const moving = d > .4 && v < 900; q.run += ((moving ? 1 : 0) - q.run) * .3; if (moving) q.ph = (q.ph + d / 80) % 1;
    // the same second as the speed itself, then a hoofprint and torn air every few steps
    if (q.go >= PACE.after && now - q.step > 95 && HOOVES.length < 40) { q.step = now; q.n++; HOOVES.push({ x: p.x, y: p.y, a, t0: now, side: q.n % 2 ? 1 : -1 }); }
    return q;
  }
  function hooves(g, q, now) {
    const k = (now - q.t0) / 340; if (k >= 1) return;
    const c = cos(q.a), s = sin(q.a), x = q.x - s * q.side * 6, y = q.y + c * q.side * 6;
    // hard shapes with a dark rim, so they read on pale sand as well as on grass
    shoe(g, x, y + 2, 9, q.a, FIRE[4], 4); shoe(g, x, y, 9, q.a, k < .35 ? FIRE[0] : k < .65 ? FIRE[2] : FIRE[3]);
    if (k < .65) for (let i = 0; i < 4; i++) { const h = 6 + i * 11 + rnd(i + q.t0 % 97) * 6, o = (rnd(i * 3 + q.t0 % 89) - .5) * 18, l = (44 + i * 8) * (1 - k), x1 = q.x - c * 9 - s * o, y1 = q.y - h - s * 9 + c * o; needle(g, x1 - c * l, y1 - s * l, x1, y1, 8 * (1 - k), FIRE[4], .8); needle(g, x1 - c * l * .85, y1 - s * l * .85, x1, y1, 4 * (1 - k) + 1, i % 2 ? FIRE[0] : FIRE[2], .8); }
    if (k < .6) { const up = 22 * (1 - k); needle(g, x, y + 2, x - c * 12, y - up - s * 12, 10 * (1 - k), FIRE[4], .3); needle(g, x, y, x - c * 9, y - up * .8 - s * 9, 6 * (1 - k), FIRE[1], .3); }
  }
  function snap(g, q, now) { const k = (now - q.t0) / 280; if (k < 0 || k >= 1) return; burst(g, q.t.x, q.t.y - 22, 9, 10 + k * 30, 46 * (1 - k), 13 * (1 - k), q.seed, FIRE[4]); burst(g, q.t.x, q.t.y - 22, 9, 12 + k * 30, 40 * (1 - k), 7 * (1 - k), q.seed, k < .5 ? FIRE[0] : FIRE[2]); }

  // ---------- Passing Slash in pictures ----------
  const CHARGES = new Map(), WAKE = [];
  const DRAWS = [];
  // the sheath at the hip: black lacquer, a red cord, running back and a little down
  function saya(g, x, y, k) {
    const ex = x - k * 46, ey = y + 13;
    needle(g, x + k * 2, y - 1, ex - k * 4, ey + 1, 9, '#171018', .25); needle(g, x, y - 2, ex, ey - 1, 3, '#5a4a62', .3);
    for (let i = 0; i < 3; i++) dot(g, x - k * (9 + i * 3) - 1, y + 1 + i, 2, HAIR[1], 6);
  }
  // the katana, its guard at (x, y), the blade going out at `a`: `len` of it shows, the rest is in the sheath
  function katana(g, x, y, a, len, shine) {
    const ux = cos(a), uy = sin(a), nx = -uy, ny = ux, hx = x - ux * 15, hy = y - uy * 15;
    bar(g, x, y, hx, hy, 3, 2, '#171018'); for (let i = 1; i <= 3; i++) dot(g, x - ux * i * 4 - 1, y - uy * i * 4 - 1, 2, '#efe6d0');
    if (len > 3) {
      // a long single edge with a slight curve, thick at the spine, running to a slanted point
      const spineSide = [], edge = [], n = 8; for (let i = 0; i <= n; i++) { const u = i / n, bend = -sin(u * PI / 2) * u * len * .11, w = 3.4 * (1 - u * u * u); spineSide.push([x + ux * len * u + nx * (bend - w), y + uy * len * u + ny * (bend - w)]); edge.push([x + ux * len * u + nx * (bend + w), y + uy * len * u + ny * (bend + w)]); }
      const whole = spineSide.concat(edge.reverse());
      poly(g, whole.map(([px, py]) => [px, py + 2]), '#171018'); poly(g, whole.map(([px, py]) => [px, py - 2]), '#171018'); poly(g, whole, shine ? '#ffffff' : '#dfe6ee');
      for (let i = 1; i < n; i++) { const u = i / n, bend = -sin(u * PI / 2) * u * len * .11; dot(g, x + ux * len * u + nx * bend, y + uy * len * u + ny * bend, 2, shine ? FIRE[2] : '#8d98a8'); }
    }
    disc(g, x, y, 4, '#171018'); disc(g, x, y, 3, '#d8b04a'); dot(g, x - 2, y - 2, 2, '#fff1b0');
  }
  // where the blade is, through the whole of the move
  function iai(g, p, m, k, hand, waist, now) {
    const mx = p.x + k * (HYB.ahead + 3), my = waist - 3, side = (deg) => (k > 0 ? deg : 180 - deg) * PI / 180, home = side(-17);
    const t = p.t - m.wu, mix = (a, b, u) => a + (b - a) * clamp(u, 0, 1);
    saya(g, mx, my, k);
    if (t < 0) { // the thumb pushes the guard: a finger's breadth of steel, and a glint
      const u = p.t / m.wu, out = u > .72 ? 7 : 0;
      katana(g, mx + k * (2 + out), my - out * .2, home, out, true);
      if (out) { const L = 12 * sin(PI * clamp((u - .72) / .28, 0, 1)); needle(g, mx - L, my, mx + L, my, 4, FIRE[0]); needle(g, mx, my - L * .8, mx, my + L * .8, 4, FIRE[0]); }
    } else if (t < m.act + PASS.back) { // out: swung from under, to held wide
      const u = t / (m.act * .5), e = 1 - (1 - clamp(u, 0, 1)) ** 3;
      katana(g, hand[0], hand[1], side(mix(150, -12, e)), PASS.len * min(1, .4 + u), t < m.act || floor(now / 60) % 6 === 0);
    } else if (t < m.act + PASS.click) { // back in: the guard travels to the mouth of the sheath
      const u = (t - m.act - PASS.back) / (PASS.click - PASS.back), turn = clamp(u * 2.4, 0, 1), slide = clamp((u - .42) / .58, 0, 1);
      const L = PASS.len * (1 - slide), gx = mix(hand[0], mx + k * (2 + L * .95), turn), gy = mix(hand[1], my - L * .3, turn), a = side(mix(-12, 163, turn));
      katana(g, gx, gy, a, slide > 0 ? hypot(gx - mx, gy - my) : PASS.len, false);
    } else {
      katana(g, mx + k * 2, my, home, 0, false);
      const u = (t - m.act - PASS.click) / .18; if (u < 1) burst(g, mx, my, 8, 4 + u * 16, 24 * (1 - u), 6 * (1 - u), 7, FIRE[0]);
    }
  }
  // the draw itself: one enormous flat arc of steel light round the rider, gone almost before it is seen
  function arc(g, q, now) {
    const k = (now - q.t0) / 260; if (k >= 1) return;
    const sweepTo = min(1, k * 3.4), thin = 1 - clamp((k - .35) / .65, 0, 1), a = atan2(sin(q.a), cos(q.a)), turn = cos(q.a) < 0 ? -1 : 1, n = 20;
    for (const [R, T, col] of [[136, 58, FIRE[4]], [132, 48, FIRE[3]], [128, 36, FIRE[2]], [124, 22, FIRE[1]], [121, 12, FIRE[0]]]) {
      const out = [], inn = [];
      for (let i = 0; i <= n; i++) { const u = i / n * sweepTo, b = a + turn * (2.7 - u * 4), w = T * thin * sin(PI * clamp(i / n, .02, .98)); out.push([q.x + cos(b) * R, q.y + sin(b) * R * .52]); inn.push([q.x + cos(b) * (R - w), q.y + sin(b) * (R - w) * .52]); }
      poly(g, out.concat(inn.reverse()), col);
    }
    for (let i = 0; i < 12; i++) { const b = a + turn * (2.4 - i * .32), r = 140 + rnd(i + q.seed) * 20 + k * 70, L = 34 * (1 - k); if (i / 12 < sweepTo) needle(g, q.x + cos(b) * r, q.y + sin(b) * r * .52, q.x + cos(b - turn * .2) * (r + L), q.y + sin(b - turn * .2) * (r + L) * .52, 5 * (1 - k), i % 3 ? FIRE[0] : FIRE[2], .3); }
  }
  // two frames as the steel leaves the sheath: black, and one white line
  function drawFlash(g, now, W) {
    for (const q of DRAWS) {
      const age = now - q.t0; if (age < 0 || age > 70 || hypot(q.x - W.player.x, q.y - W.player.y) > 420) continue;
      const [cx, cy] = W.camera(), was = g.globalAlpha; g.globalAlpha = was * .82; g.fillStyle = '#120c18'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
      needle(g, q.x - cos(q.a) * 420, q.y - sin(q.a) * 420, q.x + cos(q.a) * 420, q.y + sin(q.a) * 420, 12, '#ffffff');
    }
  }
  // what is left along the way: the line of the edge itself, hard and long, thinning out
  function streakCut(g, q, now) {
    const k = (now - q.t0) / 900; if (k >= 1) return; const h = HYB.back + 8, w = 14 * (1 - clamp((k - .25) / .75, 0, 1));
    if (hypot(q.tx - q.x, q.ty - q.y) < 12) return;
    blade(g, q.x, q.y - h, q.tx + cos(q.a) * 36, q.ty - h + sin(q.a) * 36, w, .7);
    for (let i = 0; i < 7; i++) { const u = (i + .5) / 7, side = i % 2 ? 1 : -1, L = (22 + rnd(i + q.seed) * 30) * (1 - k), d = 14 + k * 46, x = q.x + (q.tx - q.x) * u - sin(q.a) * side * d, y = q.y - h + (q.ty - q.y) * u + cos(q.a) * side * d; needle(g, x, y, x + cos(q.a) * L, y + sin(q.a) * L, 5 * (1 - k), i % 3 ? FIRE[0] : FIRE[2], .7); }
  }
  // follows a rider through the charge, mine or a friend's
  function charging(p, m, s, o, now, W) {
    let R = CHARGES.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) CHARGES.set(p, R = { m, t0: now - p.t * 1000, x: p.x, y: p.y, lx: p.x, ly: p.y, q: null, cut: new Set(), ghost: 0, seed: floor(now) % 79 });
    R.t = p.t; R.seen = now; R.s = { ...s }; R.o = { ...o };
    if (p.t < m.wu) { R.x = R.lx = p.x; R.y = R.ly = p.y; return; }
    if (!R.q) { WAKE.push(R.q = { x: R.x, y: R.y, tx: p.x, ty: p.y, a: p.face, t0: now, seed: R.seed, ghosts: [] }); DRAWS.push({ x: R.x, y: R.y - HYB.back - 8, a: p.face, t0: now, seed: R.seed }); }
    const q = R.q, running = p.t < m.wu + m.act + .03;
    if (!running) return;
    q.tx = p.x; q.ty = p.y; q.t0 = now;
    if (!R.ghost || hypot(p.x - R.lx, p.y - R.ly) > 34) { R.ghost = 1; R.lx = p.x; R.ly = p.y; q.ghosts.push({ x: p.x, y: p.y, s: R.s, o: R.o, t0: now }); }
    const c = cos(p.face), sn = sin(p.face), t1 = now + max(0, m.wu + m.act + PASS.click - p.t) * 1000;
    for (const e of W.enemies()) {
      if (!e.alive || R.cut.has(e)) continue; const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn;
      if (along > -24 && along < 30 + e.r && abs(dy * c - dx * sn) < PASS.half + e.r) { R.cut.add(e); CUTS.push({ e, x: e.x, y: e.y, t0: now, t1, seed: floor(now + e.x) % 89, ang: CUTA + (R.cut.size % 2 ? 0 : 1.24), size: .85, sharp: 1 }); }
    }
  }
  function chargeThings(add, g, now) {
    for (const [p, R] of CHARGES) {
      if (p.state !== 'attack' || p.move !== R.m || now - R.seen > 200) { CHARGES.delete(p); continue; }
      const k = cos(p.face) < 0 ? -1 : 1;
      if (p.t < R.m.wu) { const u = p.t / R.m.wu; add(p.y - 3, () => { for (let i = 0; i < 3; i++) { const v = (u * 2.4 + i / 3) % 1; burst(g, p.x, p.y, 14, 76 * (1 - v) + 8, 30, 4, i * 7, v > .5 ? FIRE[0] : FIRE[2]); } }); }
    }
    for (let i = DRAWS.length - 1; i >= 0; i--) if (now - DRAWS[i].t0 > 300 || now < DRAWS[i].t0) DRAWS.splice(i, 1);
    for (const q of DRAWS) add(q.y + 90, () => arc(g, q, now));
    for (let i = WAKE.length - 1; i >= 0; i--) if (now - WAKE[i].t0 > 950 || now < WAKE[i].t0 - 50) WAKE.splice(i, 1);
    for (const q of WAKE) {
      add(min(q.y, q.ty) - 3, () => streakCut(g, q, now)); // behind the rider
      for (const G of q.ghosts) add(G.y - 1, () => { const age = now - G.t0; if (age >= 0 && age < 300) stood(g, G.s, G.o, G.x, G.y, age < 100 ? FIRE[1] : age < 200 ? FIRE[3] : FIRE[4], .7 * (1 - age / 300)); });
    }
  }

  // ---------- G, the half-horse: the pirate from the waist up on the bones of the dead horse ----------
  const HYB = { speed: 1.3, jump: 230, fall: 620, back: 34, waist: 11, ahead: 13, cool: .5 };
  const HAIR = ['#ff7a52', '#dd2f28', '#8e1422', '#4a0a18'];
  // feet of the horse at (x, y), looking to the side `k`; `ph` = where it is in its stride, `go` = 0 standing, 1 running
  function steed(g, x, y, k, ph, go, now, tint) {
    const col = tint ? { o: tint, d: tint, m: tint, l: tint } : BONE, far = tint ? col : FAR, hair = tint ? [tint, tint, tint, tint] : HAIR, B = HYB.back;
    const X = (dx) => x + k * dx, bob = go * abs(sin(ph * PI * 2)) * 3, top = y - B - bob;
    const spine = (u) => [X(-30 + u * 46), top + 3 - sin(u * PI) * 3 - u * 2];
    // a clean bone: a dark rim round a narrow light core, so the ground shows between the bones
    const stick = (x0, y0, x1, y1, c) => { bar(g, x0, y0, x1, y1, 2, 2, c.o); bar(g, x0, y0, x1, y1, 1, 1, c.m); };
    const knob = (x0, y0, c) => { disc(g, x0, y0, 3, c.o); disc(g, x0, y0, 2, c.m); dot(g, x0 - 2, y0 - 2, 2, c.l); };
    // every leg is the same two bones and every joint bends the same way, back; a foot in the air swings forward, a foot down pushes back
    const L1 = 15, L2 = 16;
    const leg = (hx, off, c) => {
      const q = (ph + off) % 1, a = q * PI * 2, lift = go * max(0, sin(a)) * 8, dx = -cos(a) * 12 * go, sx = X(hx), sy = top + 6, fy = y - 2 - lift;
      let vx = dx, vy = fy - sy, d = hypot(vx, vy); const reach = L1 + L2 - .5; if (d > reach) { vx *= reach / d; vy *= reach / d; d = reach; }
      const b = atan2(vy, vx) + Math.acos(clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1)), mx = sx + k * cos(b) * L1, my = sy + sin(b) * L1, fx = sx + k * vx, fyy = sy + vy;
      stick(sx, sy, mx, my, c); stick(mx, my, fx, fyy - 2, c); knob(mx, my, c);
      poly(g, [[fx - k * 3, fyy - 4], [fx + k * 2, fyy - 4], [fx + k * 6, fyy + 2], [fx - k * 3, fyy + 2]], c.o); dot(g, fx - 2, fyy - 3, 4, c.d, 2);
    };
    // a trot: the near fore and the far hind go together, then the other two
    leg(12, .5, far); leg(-24, 0, far);
    // the tail: one smooth fall of red hair that swings slowly, lifting behind as the horse gets going
    const sway = sin(now / 520), flow = (x0, y0, x1, y1, w, droop, c) => {
      const up = [], down = [];
      for (let i = 0; i <= 10; i++) { const u = i / 10, cx = x0 + (x1 - x0) * u, cy = y0 + (y1 - y0) * u + sin(u * PI) * droop + sin(u * 3.2 - now / 420) * 1.6 * u, h = w * (1 - u * u) * .5 + .5; up.push([cx, cy - h]); down.push([cx, cy + h]); }
      poly(g, up.concat(down.reverse()), c);
    };
    const tx = X(-45 - go * 12), ty = top + 24 - go * 16 + sway * 2;
    flow(X(-30), top + 4, tx, ty + 2, 11, -6, hair[3]); flow(X(-30), top + 3, tx + k * 2, ty, 8, -6, hair[2]); flow(X(-30), top + 2, tx + k * 6, ty - 2, 4, -6, hair[1]);
    // four ribs with clear gaps between them, then the backbone over them
    for (let i = 0; i < 4; i++) {
      const [rx, ry] = spine(.2 + i * .18), len = 15 - abs(i - 1.5) * 2, at = (u) => [rx + k * (sin(u * PI) * 4 - u * 3), ry + u * len];
      let [ax, ay] = at(0); const pts = [[ax, ay]]; for (let j = 1; j <= 4; j++) pts.push(at(j / 4));
      for (const [r, c] of [[2, col.o], [1, col.m]]) for (let j = 0; j < 4; j++) bar(g, ...pts[j], ...pts[j + 1], r, r, c);
    }
    for (let i = 0; i <= 8; i++) { const [vx, vy] = spine(i / 8); knob(vx, vy, col); }
    for (const [hx, r] of [[-25, 6], [11, 5]]) { disc(g, X(hx), top + 4, r, col.o); disc(g, X(hx), top + 4, r - 2, col.m); disc(g, X(hx) + 1, top + 5, 1, col.o); }
    leg(-27, .5, col); leg(10, 0, col);
    // the mane: lying along the back from the waist, one long wave, streaming a little further at speed
    const [wx, wy] = spine(.94), [rx, ry] = spine(.08), mx = rx - k * (6 + go * 12), my = ry - 7 + go * 2 + sway;
    flow(wx, wy - 3, mx, my, 12, -5, hair[3]); flow(wx, wy - 4, mx + k * 2, my - 1, 9, -5, hair[2]); flow(wx, wy - 5, mx + k * 7, my - 2, 5, -5, hair[1]); flow(wx, wy - 6, mx + k * 20, my - 1, 2, -4, hair[0]);
  }
  // horse and rider. false = this pirate's picture can't be drawn in two, so leave them as they are
  function mounted(g, s, o, x, y, k, ph, go, now, tint, alpha) {
    const R = window.PX.paint(s, { ...o, bkH: 0 }), big = R.big || 1, was = g.globalAlpha;
    if (alpha != null) g.globalAlpha = was * alpha;
    steed(g, x, y, k, ph, go, now, tint);
    const waist = y - HYB.back - go * abs(sin(ph * PI * 2)) * 3 + 1, rx = x + k * HYB.ahead;
    g.save(); g.beginPath(); g.rect(rx - 60, waist - 110, 120, 110); g.clip();
    if (big !== 1) { g.translate(rx, waist); g.scale(big, big); g.translate(-rx, -waist); }
    window.PX.stand(g, big === 1 ? R : { ...R, big: 1 }, rx, waist + HYB.waist, tint);
    g.restore();
    // the join: a ring of bone at the waist
    if (!tint) { for (let i = -3; i <= 3; i++) { dot(g, rx + i * 3 - 2, waist - 2 + abs(i), 4, BONE.o, 6); dot(g, rx + i * 3 - 2, waist - 2 + abs(i), 2, i < 0 ? BONE.m : BONE.d, 4); } }
    g.globalAlpha = was;
  }
  // any picture of a pirate the fruit throws (the pictures left behind by Z, X and C): on horseback if they were
  function stood(g, s, o, x, y, tint, alpha) {
    if (o.bkH) return mounted(g, s, o, x, y, o.bkH.k, o.bkH.ph, o.bkH.go, o.bkH.now, tint, alpha);
    window.PX.stand(g, window.PX.paint(s, o), x, y, tint, alpha);
  }
  const SHIFTS = [];
  function shift(g, q, now) {
    const k = (now - q.t0) / 420, x = q.p.x, y = q.p.y - 22 - (q.p.z || 0); if (k < 0 || k >= 1) return;
    burst(g, x, y, 14, 6 + k * 46, 40 * (1 - k), 10 * (1 - k), 3, FIRE[4]); burst(g, x, y, 14, 8 + k * 46, 34 * (1 - k), 6 * (1 - k), 3, k < .5 ? FIRE[0] : FIRE[2]);
    burst(g, x, y, 9, 4 + k * 60, 26 * (1 - k), 6 * (1 - k), 11, HAIR[1]);
  }
  // on horseback Z, X and C are the swordsman's: the same three keys, other moves
  let ON_FOOT = null, MOUNTED = null;
  function saddle(p) { const M = window.COMBAT.FRUITS.bakotsu.moves; M[0] = p.bkH ? MOUNTED[0] : ON_FOOT[0]; }
  function gear(p, W) {
    if (p.state !== 'move' || p.z > .5 || performance.now() - (p.bkHT || 0) < HYB.cool * 1000) return true;
    p.bkH = p.bkH ? 0 : 1; p.bkHT = performance.now(); saddle(p);
    W.noise(.35, .18, 900); W.tone(p.bkH ? 140 : 320, .3, 'sawtooth', .08, p.bkH ? 260 : -200); W.shake(7);
    W.floater(p.x, p.y - 66, p.bkH ? 'Bakotsu: half horse' : 'Back on two legs', '#e6dcc2');
    return true;
  }
  // the higher leap: a dodge on horseback is taken in the air
  function dodge(p) { if (p.bkH && !(p.z > 0)) p.bkZv = HYB.jump; return false; }
  function air(p, dt, W) {
    if (p.bkZv == null) return false;
    p.bkZv -= HYB.fall * dt; p.z = max(0, (p.z || 0) + p.bkZv * dt); p.zv = p.bkZv;
    if (p.z <= 0 && p.bkZv < 0) { p.z = p.zv = 0; p.bkZv = null; W.noise(.12, .12, 400); W.shake(3); }
    return true;
  }

  // ================= where the hands are, and when a blow lets go =================
  const SEEN = new WeakMap(); // pirate -> the blow last answered
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    if (p.fruit !== 'bakotsu') return blows(ctx, p, s, o, fx, clip, now, S, W, null);
    const me = p === W.player, h = me ? p.bkH | 0 : (p.fk && p.fk[4]) | 0, q = pace(p, now);
    if (h !== q.h) { q.h = h; if (SHIFTS.length < 8) SHIFTS.push({ p, t0: now }); }
    const seat = h && p.state !== 'dead' && !p.swim ? { k: q.k, ph: q.ph, go: q.run < .02 ? 0 : min(1, q.run), now } : null;
    const draw = seat && clip === 'cast:bakohz' && p.state === 'attack' && p.move; if (draw) s = { ...s, weapon: 'unarmed', stow: null };
    if (blows(ctx, p, s, seat ? { ...o, dir: seat.k > 0 ? 1 : 3, bkH: seat } : o, fx, clip, now, S, W, seat)) return true;
    if (!seat) return false;
    const y = p.y - ((fx && fx.lift) || 0);
    mounted(ctx, s, { ...o, dir: seat.k > 0 ? 1 : 3 }, p.x, y, seat.k, seat.ph, seat.go, now);
    if (draw) { // the hand of the rider just painted
      const h = ((window.CHUNK && window.CHUNK.last) || { r: [30, 34] }).r, waist = y - HYB.back - seat.go * abs(sin(seat.ph * PI * 2)) * 3 + 1;
      iai(ctx, p, p.move, seat.k, [p.x + seat.k * (HYB.ahead + h[0] - 24), waist + HYB.waist + h[1] - 61], waist, now);
    }
    return true;
  }
  function blows(ctx, p, s, o, fx, clip, now, S, W, seat) {
    const me = p === W.player, on = p.fruit === 'bakotsu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakoz') { grave(p, m, s, o, fx, now, me, W); return false; }
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakoc') return reaping(p, m, s, o, now, W);
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakox') { ride(p, m, s, o, fx, now, me, W); return false; }
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakohz') { charging(p, m, s, o, now, W); return false; }
    if (!on || p.state !== 'attack' || !m || !(/^cast:bakom/.test(clip || '') || /^light\d/.test(clip || ''))) return false;
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return false;
    const last = SEEN.get(p); if (last && last.m === m && p.t >= last.t) { last.t = p.t; return false; }
    SEEN.set(p, { m, t: p.t });
    const weapon = !/^cast:bakom/.test(clip), b = weapon ? (m.bk || ((m.c | 0) % 4) + 1) : +clip.slice(-1);
    const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = ((fx && fx.lift) || 0) + (seat ? HYB.back - HYB.waist : 0);
    const at = (h) => [p.x + (seat ? HYB.ahead * seat.k : 0) + (h[0] - 24) * S * f, p.y + (h[1] - 61) * S - lift];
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
    for (let i = SHIFTS.length - 1; i >= 0; i--) if (now - SHIFTS[i].t0 > 440 || now < SHIFTS[i].t0) SHIFTS.splice(i, 1);
    for (const q of SHIFTS) add(q.p.y + 90, () => shift(g, q, now));
    for (let i = HOOVES.length - 1; i >= 0; i--) if (now - HOOVES[i].t0 > 360 || now < HOOVES[i].t0) HOOVES.splice(i, 1);
    for (const q of HOOVES) add(q.y - 1, () => hooves(g, q, now));
    for (let i = SNAPS.length - 1; i >= 0; i--) if (now - SNAPS[i].t0 > 300 || now < SNAPS[i].t0) SNAPS.splice(i, 1);
    for (const q of SNAPS) add(q.t.y + 140, () => snap(g, q, now));
    graveThings(add, g, now);
  }
  const clear = () => { BLOWS.length = 0; MARKS.length = 0; PENDING.length = 0; RUNS.clear(); TRAILS.length = 0; RIDES.clear(); PATHS.length = 0; REAPS.clear(); BOOMS.length = 0; CHARGES.clear(); WAKE.length = 0; DRAWS.length = 0; SNAPS.length = 0; HOOVES.length = 0; SHIFTS.length = 0; CUTS.length = 0; };
  const reset = (p) => { solid(p); if (p.bkH || p.bkZv != null) { p.bkH = 0; p.bkZv = null; p.z = p.zv = 0; saddle(p); } RUNS.delete(p); RIDES.delete(p); REAPS.delete(p); for (let i = PENDING.length - 1; i >= 0; i--) if (PENDING[i].p === p) PENDING.splice(i, 1); };

  K.add({
    hudKey: (p) => p.bkH | 0,
    id: 'bakotsu',
    fruit: {
      name: 'Uma Uma no Mi, Model: Bakotsu', type: 'Mythical Zoan', rarity: 'legendary', color: '#e6dcc2', dark: '#4a3a4e', role: 'Speed and a killing cold', off: true,
      moves: [K.move('Grave Cut', 'You go past one enemy faster than it can see, with the speed of the dead horse. A beat later the cut opens and the cold stops them where they stand.', 'bakoz', 230, [.34, .16, .42], 24, 70, 8, { parts: 'bakocut', short: 'Grave Cut', icon: 'bako_cut', knock: 30, radius: 0 }),
        K.move('Bone Gallop', 'You gallop from one enemy to the next, cutting each as you pass. Nothing seems to happen. Then every cut opens at once and the cold takes them all.', 'bakox', 260, [.4, .11, .5], 32, 100, 13, { parts: 'bakogallop', short: 'Gallop', icon: 'bako_gallop', knock: 30, radius: 0 }),
        K.move('Thousand Graves', 'You flash across the whole ground ahead, cutting. Then you are back, the blade goes home, and at the click every cut opens at once and freezes.', 'bakoc', 480, [.6, +(REAP.dashes * REAP.dash + REAP.wind).toFixed(2), .7], 46, 140, 22, { parts: 'bakoreap', short: 'Graves', icon: 'bako_graves', knock: 90, radius: 0 })], passive: 'After a second of running you move 15% faster. Enemies your cold has frozen take 15% more damage. The fourth blow of a combo freezes. G: the lower half of you becomes the dead horse, faster, with a higher leap.', desc: 'A pale, ridged fruit as cold as a grave. It smells of old ash.',
    },
    icons: { bako_graves: ['.......ss', '.s....sSs', '..s..sSs.', '...ssSs..', '...sSs...', '..sSsss..', '.sSs...s.', 'sSs......', 'ss.......'], bako_gallop: ['.ss......', 's..s.....', 's..s.....', '....ss...', '...s..s..', '...s..s..', '......ss.', '.....s..s', '.....s..s'], bako_cut: ['........s', '.......ss', '......sS.', '.....sSs.', 's...sSs..', '.s.sSs...', '..sSs....', '.sSs.s...', 'ss....s..'], fruit_bakotsu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    status: { bako_chill: { max: CHILL, draw: chilled }, bako_freeze: { hold: true, max: FREEZE, tint: 'rgba(214,224,226,.55)', draw: (g, e, now, m) => frozen(g, e, now, m, FREEZE) }, bako_grave: { hold: true, max: CUT.hold, tint: 'rgba(214,224,226,.55)', draw: (g, e, now, m) => frozen(g, e, now, m, CUT.hold) } },
    casts, attack, veto, hit, deal, stat, gear, dodge, air, body, things, cast, tick, world, run: { 'cast:bakoz': cut, 'cast:bakox': gait, 'cast:bakoc': reap, 'cast:bakohz': pass }, pack: (p) => [p.bkN | 0, p.bkX | 0, p.bkY | 0, p.bkS | 0, p.bkH | 0], under: (g, now, W) => { dim(g, now, W); night(g, now, W); }, over: (g, now, W) => { drawFlash(g, now, W); impact(g, now, W); shatter(g, now, W); }, reset, leave: clear,
    style: 'Grave Hooves',
    _: { BLOWS, MARKS, PENDING, CUTS, TRAILS, BOOMS, REAP, PACE, HOOVES, SNAPS, HYB, PASS },
  });
  ON_FOOT = window.COMBAT.FRUITS.bakotsu.moves.slice();
  MOUNTED = [K.move('Passing Slash', 'Your katana leaves its sheath once as you flash straight through. As it clicks home, every cut along the way opens and the cold stops them.', 'bakohz', 230, [.55, .26, .85], 24, 70, 8, { parts: 'bakocut', short: 'Iai Pass', icon: 'bako_cut', knock: 30, radius: 0 })];
})();
