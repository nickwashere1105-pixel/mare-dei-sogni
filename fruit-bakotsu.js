// Mare dei Sogni: Uma Uma no Mi, Model: Bakotsu (Nusjuro's skeleton horse). Everything of this fruit goes in this file (and in files whose names begin with fruit-bakotsu-), through FRUITKIT.add: see docs/fruits/bakotsu.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Grave Cut), X (Bone Gallop) and C (Underworld Stampede)
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, sqrt, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: two cold blows, a two-handed ground slam and a hand cut that freezes. With a weapon: the weapon's own blows, trailing cold; every fourth one freezes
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
  const PASS = { dist: 230, half: 42, back: .3, click: .66 }; // `back` = how long the arm is held out, `click` = when the hand is home again, both after the charge
  function pass(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.ran = 0; mv.caught = new Set(); W.tone(55, mv.wu, 'sawtooth', .06, 60); W.noise(.12, .07, 6000); W.tone(2000, .04, 'square', .04, -400); }
    if (p.t < mv.wu) { const e = pick(p, W); if (e && p.t < mv.wu - .12) p.face = atan2(e.y - p.y, e.x - p.x); return; }
    const t = p.t - mv.wu;
    if (mv.done) return;
    if (mv.rode) { // the hand comes home, and only the click lets the cuts open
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

  // ---------- X on horseback, Six Riders ----------
  // the rider becomes six, they ring the spot, cross it again and again, faster each time, and at the end everything cut there opens together
  // `split` = fanning out, `run` = one crossing, `hold` = the stillness before it all opens. Each charge follows the last sooner than the one before
  const SIX = { radius: 300, squash: .62, split: .18, crossings: 24, run: .07, titan: .32, hold: .18, giant: 3, turn: .5 };
  const LAUNCH = []; for (let i = 0, t = SIX.split, gap = .065; i < SIX.crossings; i++) { LAUNCH.push(t); t += gap; gap = max(.016, gap * .86); }
  const TITAN = LAUNCH[SIX.crossings - 1] + SIX.run; // when the giant sets off
  const sixAct = +(TITAN + SIX.titan + SIX.hold).toFixed(3);
  const inRing = (cx, cy, e) => hypot(e.x - cx, (e.y - cy) / .75) < SIX.radius + e.r;
  function sixfold(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.step = -1; W.tone(48, mv.wu + .1, 'sawtooth', .09, 160); W.noise(mv.wu, .08, 600); }
    if (p.t < mv.wu) {
      // the spot: whoever is aimed at, or the ground ahead. Sent to friends so their riders ring the same place
      if (p.t < mv.wu - .12) { const e = pick(p, W); if (e) p.face = atan2(e.y - p.y, e.x - p.x); mv.cx = e ? e.x : p.x + cos(p.face) * 150; mv.cy = e ? e.y : p.y + sin(p.face) * 150; }
      p.bkX = round(mv.cx != null ? mv.cx : p.x + cos(p.face) * 150); p.bkY = round(mv.cy != null ? mv.cy : p.y + sin(p.face) * 150); p.invuln = max(p.invuln, .1); return;
    }
    if (mv.done) return;
    p.invuln = max(p.invuln, .1); p.ghost = true; p.bkRun = 1;
    const t = p.t - mv.wu; let step = -1; while (step < SIX.crossings - 1 && t >= LAUNCH[step + 1]) step++;
    if (mv.step < 0 && !mv.out) { mv.out = 1; W.noise(.3, .2, 3000); W.tone(900, SIX.split, 'sawtooth', .06, -600); W.shake(8); }
    while (mv.step < step) { mv.step++; const n = mv.step; W.noise(.08, .15, 2800 + n * 220); W.tone(500 + n * 90, .08, 'square', .06, -320); if (!(n % 3)) W.tone(2400 + n * 110, .09, 'triangle', .06, -900); W.shake(5 + n * .45); if (!(n % 8)) W.freeze(.03); }
    if (t > TITAN && !mv.titan) { mv.titan = 1; W.noise(SIX.titan + .1, .3, 700); W.tone(38, .6, 'sine', .3, -12); W.tone(1800, SIX.titan, 'sawtooth', .08, -1500); W.shake(16); W.freeze(.07); }
    if (t > TITAN && t < TITAN + SIX.titan) W.shake(9);
    if (t > sixAct - SIX.hold + .03 && !mv.hush) { mv.hush = 1; W.tone(2600, SIX.hold, 'sine', .03, -1900); W.freeze(.08); }
    if (t >= sixAct) {
      mv.done = 1; solid(p);
      for (const e of W.targets()) if (inRing(p.bkX, p.bkY, e) && W.clear(p.x, p.y, e.x, e.y)) W.damage(e, mv, atan2(e.y - p.bkY, e.x - p.bkX));
      W.noise(.8, .3, 3400); W.noise(.35, .22, 7000); W.tone(46, 1, 'sine', .3, -16); W.tone(1400, .45, 'triangle', .1, -1100); W.tone(2400, .6, 'sawtooth', .05, -2100); W.noise(1, .14, 380); W.shake(20); W.freeze(.22);
    }
  }

  // ---------- C on horseback, World Split ----------
  // one leap, a stillness at the top, one swing, and the world comes apart along it. It closes as the hooves land, then a storm of cuts, and they all open together
  const SPLIT = { rise: .26, hang: .36, apart: .46, fall: .13, storm: .85, still: .16, cuts: 56, high: 54, ahead: 150, wide: 340, deep: 210, tilt: -.34 };
  const SWING = SPLIT.rise + SPLIT.hang, LAND = SWING + SPLIT.apart + SPLIT.fall, splitAct = +(LAND + SPLIT.storm + SPLIT.still).toFixed(3);
  const stormAt = (k) => LAND + SPLIT.storm * sqrt(k / SPLIT.cuts); // each cut comes sooner than the last
  const onScreen = (x, y, e) => abs(e.x - x) < SPLIT.wide + e.r && abs(e.y - y) < SPLIT.deep + e.r;
  function sunderRun(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.ran = 0; W.tone(40, mv.wu + .1, 'sawtooth', .1, 120); W.noise(mv.wu, .09, 500); }
    if (p.t < mv.wu) { if (p.t < mv.wu - .12) { const e = pick(p, W); if (e) p.face = atan2(e.y - p.y, e.x - p.x); } p.invuln = max(p.invuln, .1); return; }
    if (mv.done) return;
    p.invuln = max(p.invuln, .1); p.ghost = true; p.bkRun = 1;
    const t = p.t - mv.wu;
    if (!mv.off) { mv.off = 1; W.noise(.35, .24, 2200); W.tone(90, .4, 'sine', .25, -40); W.tone(300, SPLIT.rise, 'sawtooth', .07, 900); W.shake(10); }
    // the ground covered in the air: over the first and last parts of the leap
    const want = SPLIT.ahead * (t < SPLIT.rise ? .7 * t / SPLIT.rise : t < SPLIT.rise + SPLIT.hang + SPLIT.apart ? .7 : .7 + .3 * min(1, (t - LAND + SPLIT.fall) / SPLIT.fall));
    const c = cos(p.face), sn = sin(p.face); let left = want - mv.ran;
    while (left > .01 && !mv.stop) {
      const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
      if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || (SPLIT.ahead - mv.ran - d < 24 && W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r))) { mv.stop = 1; break; }
      p.x = x; p.y = y; mv.ran += d;
    }
    if (t > SPLIT.rise && !mv.still) { mv.still = 1; W.tone(2900, SPLIT.hang, 'sine', .03, -2100); W.tone(60, SPLIT.hang, 'sine', .08, -30); }
    if (t > SWING && !mv.swung) { mv.swung = 1; W.noise(.3, .3, 7000); W.tone(3400, .3, 'sawtooth', .09, -2900); W.noise(1.1, .2, 320); W.tone(44, 1, 'sine', .3, -14); W.freeze(.24); W.shake(22); }
    if (t >= LAND && !mv.landed) { mv.landed = 1; mv.cut = 0; W.noise(.4, .25, 900); W.tone(50, .5, 'sine', .28, -18); W.shake(16); }
    while (mv.landed && mv.cut < SPLIT.cuts && t >= stormAt(mv.cut)) { const n = mv.cut++; if (n % 2 === 0) { W.noise(.05, .13, 3500 + n * 90); W.tone(700 + n * 34, .05, 'square', .045, -420); } if (n % 7 === 0) W.tone(2600 + n * 20, .1, 'triangle', .06, -1200); W.shake(4 + n / 7); }
    if (t >= LAND + SPLIT.storm && !mv.hush) { mv.hush = 1; W.tone(2600, SPLIT.still, 'sine', .035, -1900); W.freeze(.12); }
    if (t >= splitAct) {
      mv.done = 1; solid(p);
      for (const e of W.targets()) if (onScreen(p.x, p.y, e) && W.clear(p.x, p.y, e.x, e.y)) W.damage(e, mv, p.face);
      W.noise(.8, .32, 3400); W.noise(.3, .24, 7000); W.tone(36, 1.1, 'sine', .34, -12); W.tone(1500, .4, 'triangle', .1, -1200); W.shake(24); W.freeze(.2);
    }
  }

  // ================= the awakening (G again while you are the horse, at full mastery): new moves on the same keys =================
  const AWAKE = { time: 20, cd: 60 };
  const maxMastery = () => (window.COMBAT.FRUITS.bakotsu.mast || window.COMBAT.MASTERY).xp.length;
  function wake(p, W) {
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 74, 'AWAKENING', '#e6fff0', true); W.shake(12); W.noise(1.1, .22, 900); W.tone(48, 1.1, 'sawtooth', .17, 60); [196, 262, 392].forEach((f, i) => W.tone(f, .4, 'square', .035, 160, i * .08));
  }
  const unwake = (p) => { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; };
  const awakeTick = (p, dt) => { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) unwake(p); } else p.awakeCd = max(0, (p.awakeCd || 0) - dt); };

  // ---------- Z awakened, Storm of Cuts ----------
  // one flash straight through, and behind the rider the cuts open one after another, ever faster; then one great slash along the whole way and they all take at once.
  // dist = the charge, half = how wide the storm reaches, dash = seconds charging, end = when the great slash falls (after the charge starts), life = all gone
  const CUTSTORM = { dist: 300, half: 90, dash: .22, end: 1.2, life: 1.75, cuts: 56 };
  const STORMS = [];
  function storm(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; mv.ran = 0; W.tone(60, mv.wu, 'sawtooth', .09, 200); W.noise(mv.wu, .09, 2400); W.tone(2200, .05, 'square', .05, -500); }
    if (p.t < mv.wu) { const e = pick(p, W); if (e && p.t < mv.wu - .12) p.face = atan2(e.y - p.y, e.x - p.x); p.invuln = max(p.invuln, .08); return; }
    if (mv.done) return;
    const t = p.t - mv.wu, c = cos(p.face), sn = sin(p.face);
    if (!mv.off) { mv.off = 1; mv.x0 = p.x; mv.y0 = p.y; mv.ang = p.face; mv.k = 0; W.tone(3200, .3, 'sawtooth', .08, -2400); W.noise(.3, .28, 7000); W.tone(55, .5, 'sine', .27, -24); W.freeze(.08); W.shake(14); }
    p.invuln = max(p.invuln, .08);
    if (!mv.rode) {
      p.ghost = true; p.bkRun = 1; let left = min(CUTSTORM.dist, CUTSTORM.dist * t / CUTSTORM.dash) - mv.ran;
      while (left > .01 && !mv.stop) {
        const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
        if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r)) { mv.stop = 1; break; }
        p.x = x; p.y = y; mv.ran += d;
      }
      if (t >= CUTSTORM.dash || mv.stop) { mv.rode = 1; solid(p); }
    }
    // the cuts, heard: each sooner than the last
    while (mv.k < 22 && t >= .15 + .9 * sqrt(mv.k / 22)) { const n = mv.k++; W.noise(.05, .11, 3600 + n * 180); W.tone(800 + n * 70, .05, 'square', .045, -450); if (n % 6 === 0) W.tone(2600 + n * 40, .09, 'triangle', .06, -1200); W.shake(3 + n / 4); }
    if (t >= CUTSTORM.end) {
      mv.done = 1;
      // everyone within reach of the line he took
      const L = max(mv.ran, 1);
      for (const e of W.targets()) { const dx = e.x - mv.x0, dy = e.y - mv.y0, along = dx * c + dy * sn; if (along > -50 - e.r && along < L + 80 + e.r && abs(dy * c - dx * sn) < CUTSTORM.half + e.r && W.clear(mv.x0, mv.y0, e.x, e.y)) W.damage(e, mv, mv.ang); }
      W.noise(.8, .32, 3400); W.noise(.3, .24, 7000); W.tone(40, 1, 'sine', .33, -14); W.tone(1500, .4, 'triangle', .1, -1200); W.shake(24); W.freeze(.18);
    }
  }
  // the ghost fire of the awakened horse: real fire on the game's own pixel grid. A hot bed at the foot, torn by noise that climbs through it,
  // so tongues lick up, pinch off and die; five shades from a white heart to a dark green edge, and embers carried off above
  const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), p = hash(i, j), q = hash(i + 1, j), r = hash(i, j + 1), t = hash(i + 1, j + 1); return p + (q - p) * a + (r - p) * b + (p - q - r + t) * a * b; };
  const HEAT = [.16, .3, .52, .78, 1.02]; // where each shade begins, from the edge (FIRE[4]) to the heart (FIRE[0])
  // x, y = the middle of its foot; k = the way the horse faces; half = half its width; high = how tall; lean = how far the flames stream back
  function blaze(g, x, y, k, half, high, lean, now, seed) {
    const t = now / 1000, X = ev(x), Y = ev(y), reach = ev(half + high * lean), was = g.globalAlpha;
    for (let h = -6; h <= high * 1.25; h += 2) {
      const up = max(0, h) / high; let run = -1, from = 0;
      const out = (dx) => { if (run < 0) return; g.globalAlpha = was * (run === 0 ? .8 : run === 1 ? .92 : 1); g.fillStyle = FIRE[4 - run]; g.fillRect(X + from, Y - h, dx - from, 2); };
      for (let dx = -half - 8 - (k > 0 ? reach - half : 0); dx <= half + 8 + (k < 0 ? reach - half : 0); dx += 2) {
        // where this pixel's fire was born: flames stream back as they climb, and wander
        const sway = (noise(dx * .045 + seed, h * .05 - t * 2.2) - .5) * 22 * up, sx = dx + k * max(0, h) * lean + sway, wide = half * (1 - up * .45);
        let v = 1.12 - (sx / wide) * (sx / wide) - up * .9; if (h < 0) v += h * .12;
        const n = noise(sx * .13 + seed, h * .05 - t * 4) * .66 + noise(sx * .27, h * .12 - t * 7.5) * .34;
        v = v * .9 + (n - .5) * (1.25 + up * 2.2);
        let c = -1; for (let i = 0; i < HEAT.length && v > HEAT[i]; i++) c = i;
        if (c !== run) { out(dx); run = c; from = dx; }
      }
      out(half + 10 + (k < 0 ? reach - half : 0));
    }
    g.globalAlpha = was;
    for (let i = 0; i < 16; i++) { const u = (t * (.7 + rnd(i + seed) * .8) + rnd(i + seed + 3)) % 1, ex = x + (rnd(i + seed + 7) - .5) * half * 2 - k * u * u * high * (lean + .3) + sin(u * 9 + i) * 5, ey = y - 6 - u * high * 1.5; dot(g, ex, ey, u < .35 ? 4 : 2, FIRE[u < .35 ? 1 : u < .7 ? 2 : 3], u < .2 ? 4 : 2); }
  }
  // the picture of it, mine or a friend's: from where the rider stood to as far as he has been
  function stormSeen(p, m, now, W) {
    let S = STORMS.find((q) => q.m === m);
    if (!S) { if (p.t > m.wu + .12 || STORMS.length > 7) return; S = { p, m, x0: p.x, y0: p.y, x1: p.x, y1: p.y, t: p.t - m.wu, at: now, seed: (round(p.x) * 7 + round(p.y) * 3) % 997 }; STORMS.push(S); }
    S.t = p.t - m.wu; S.at = now;
    if (S.t < 0) { S.x0 = S.x1 = p.x; S.y0 = S.y1 = p.y; } else if (S.t < CUTSTORM.dash + .2) { S.x1 = p.x; S.y1 = p.y; }
  }
  const stormTime = (S, now) => S.t + (now - S.at) / 1000;
  const lerp = (a, b, u) => a + (b - a) * u;
  // the storm's cuts are the same ones the Horse's own moves make: straight blades that flash across and leave a hairline hanging, light one by one in the silence, and then all part at once
  function stormCuts(S, c, sn, len) {
    if (S.cuts && abs(S.len - len) < 2) return S.cuts;
    const r = (i) => rnd(i + S.seed), L = [];
    for (let i = 0; i < CUTSTORM.cuts; i++) {
      const along = i % 7 === 0 ? len * .5 + (r(i) - .5) * 60 : r(i * 3) * (len + 60) - 20, side = (r(i * 5 + 1) - .5) * 2 * CUTSTORM.half * (i % 7 === 0 ? .4 : 1);
      const x = S.x0 + c * along - sn * side * .7, y = S.y0 + sn * along + c * side * .7 - 26;
      const big = i % 7 === 0, b = (r(i * 11) - .5) * (big ? 1.7 : 2.6) + (i % 2 ? .45 : -.45), half = big ? 190 + r(i * 13) * 130 : 46 + r(i * 13) * 96, way = i % 3 ? 1 : -1;
      L.push([x - cos(b) * half * way, y - sin(b) * half * way * .75, x + cos(b) * half * way, y + sin(b) * half * way * .75]);
    }
    S.len = len; return (S.cuts = L);
  }
  const stormBorn = (i) => .12 + .86 * sqrt(i / CUTSTORM.cuts); // each cut sooner than the last
  function storming(g, now, W) {
    for (let n = STORMS.length - 1; n >= 0; n--) {
      const S = STORMS[n], t = stormTime(S, now), E = CUTSTORM.end;
      if (t > CUTSTORM.life || (S.p.state === 'dead')) { STORMS.splice(n, 1); continue; }
      if (t < -.01 || hypot(S.x0 - W.player.x, S.y0 - W.player.y) > 900) continue;
      const a = S.m.ang != null ? S.m.ang : atan2(S.y1 - S.y0, S.x1 - S.x0 || .01), c = cos(a), sn = sin(a), len = max(120, hypot(S.x1 - S.x0, S.y1 - S.y0)), r = (i) => rnd(i + S.seed);
      // the flash of the charge itself
      if (t < .4) { const k = t / .4; blade(g, S.x0 - c * 60, S.y0 - sn * 60 - 26, S.x1 + c * 30, S.y1 + sn * 30 - 26, 34 * (1 - k), .75); burst(g, S.x0, S.y0 - 20, 15, 8 + k * 70, 64 * (1 - k), 11 * (1 - k), 5, FIRE[0]); }
      if (S.boom) { // the two black and white frames, then everything parts
        const fl = (now - S.boom) / 1000, [cx, cy] = W.camera();
        if (fl < .11) {
          const black = fl < .06, col = black ? '#ffffff' : BONE.o; g.fillStyle = black ? '#120c18' : '#f1f7f4'; g.fillRect(cx - 40, cy - 40, 720, 440);
          S.all.forEach(([x0, y0, x1, y1], i) => { const dx = x1 - x0, dy = y1 - y0; const great = i === S.all.length - 1; if (great || i % 3 === 0 || i % 7 === 0) needle(g, x0 - dx * .2, y0 - dy * .2, x1 + dx * .2, y1 + dy * .2, great ? 30 : i % 7 === 0 ? 12 : 4, col); });
        } else if (!S.opened) {
          S.opened = 1; const all = S.all, main = [all[all.length - 1], all[0], all[7]];
          BOOMS.push({ x: (S.x0 + S.x1) / 2, y: (S.y0 + S.y1) / 2, segs: all, main, t0: now });
        }
        continue;
      }
      const cuts = stormCuts(S, c, sn, len), hush = t - (E - .2);
      cuts.forEach(([x0, y0, x1, y1], i) => {
        const k = (t - stormBorn(i)) / .05; if (k < 0) return;
        const wide = (i % 7 === 0 ? 34 : 17 + r(i * 5) * 16), dx = x1 - x0, dy = y1 - y0;
        if (k < 3) { const grow = clamp(k, .15, 1); blade(g, x0, y0, x0 + dx * grow, y0 + dy * grow, wide * (1 - clamp((k - 1) / 2, 0, 1) * .7), .6); }
        else {
          hair(g, x0, y0, x1, y1);
          const lit = hush / .2 * CUTSTORM.cuts - i; if (lit > 0) blade(g, x0, y0, x1, y1, max(5, 18 - lit * .5));
          const u = (now / (260 + r(i + 9) * 240) + r(i)) % 1; if (u < .7) needle(g, x0 + dx * u, y0 + dy * u, x0 + dx * (u + .25), y0 + dy * (u + .25), 8, FIRE[0]);
        }
        if (k >= .5 && k < 5) { burst(g, x1, y1, 9, 6 + k * 9, 30 * (1 - k / 5), 7 * (1 - k / 6), i + 5, k < 2.5 ? FIRE[0] : FIRE[2]); const L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L; for (const side of [-1, 1]) { const off = side * (14 + r(i + side + 3) * 26); needle(g, x0 + nx * off + dx * .2 * k / 3, y0 + ny * off + dy * .2 * k / 3, x0 + nx * off + dx * (.5 + .2 * k / 3), y0 + ny * off + dy * (.5 + .2 * k / 3), 4, FIRE[side < 0 ? 0 : 1], .85); } }
      });
      // speed torn in from beside the whole storm
      for (let i = 0; i < 26 && t > .1; i++) { const u = (t * (2.2 + r(i) * 1.6) + r(i + 40)) % 1, along = r(i * 2 + 80) * len, side = (r(i + 90) - .5) * 2 * (CUTSTORM.half + 40), x = S.x0 + c * (along - 120 + u * 240) - sn * side * .7, y = S.y0 + sn * (along - 120 + u * 240) + c * side * .7 - 20, l = 26 + r(i + 7) * 50; needle(g, x - c * l, y - sn * l, x, y, 4, FIRE[i % 3 ? 1 : 0], .85); }
      if (t >= E) { // the last and greatest, right across the screen
        const mx = (S.x0 + S.x1) / 2, my = (S.y0 + S.y1) / 2 - 26, great = [mx - c * 420 + sn * 150, my - sn * 420 - c * 150, mx + c * 420 - sn * 150, my + sn * 420 + c * 150];
        S.all = cuts.concat([great]); S.boom = now; blade(g, ...great, 60, .55);
      }
    }
  }
  // the sky goes dark for the storm
  function gloom(g, now, W) {
    let a = 0; for (const S of STORMS) { if (hypot(S.x0 - W.player.x, S.y0 - W.player.y) > 700) continue; const t = stormTime(S, now); a = max(a, .72 * clamp((t + .3) / .3, 0, 1) * clamp((CUTSTORM.life - t) / .4, 0, 1)); }
    for (const S of ISLES) { if (!near4(S, W)) continue; const t = isleTime(S, now); a = max(a, (t > ISLE.lit ? .82 : .72) * clamp((t + .6) / .5, 0, 1) * clamp((ISLE.life - t) / .6, 0, 1)); }
    for (const S of QUAKES) { if (hypot(S.x - W.player.x, S.y - W.player.y) > 700) continue; const t = quakeTime(S, now); a = max(a, .66 * clamp((t + .4) / .4, 0, 1) * clamp((QUAKE.life - t) / .5, 0, 1)); }
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#0c1420'; const V = W.view(); g.fillRect(V.x - 40, V.y - 40, V.w + 80, V.h + 80); g.globalAlpha = was;
    isleGround(g, now, W);
  }

  // ---------- X awakened, Hoof Quake ----------
  // the horse rears and comes down: the ground splits outward, ghost fire erupts along the splits, a second stamp, and then it all goes up at once.
  // reach = how far the splits run (squashed to the ground's angle), stamp = the second blow, end = the great eruption (after the first blow), life = all gone
  const QUAKE = { big: 1.25, reach: 275, squash: .58, run: .34, stamp: .55, end: 1.15, life: 2.3, splits: 11, first: .2 };
  const QUAKES = [];
  const inQuake = (x, y, e) => hypot(e.x - x, (e.y - y) / (QUAKE.squash + .14)) < QUAKE.reach + e.r;
  function quake(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(46, mv.wu + .1, 'sawtooth', .1, 90); W.noise(mv.wu, .08, 500); }
    p.invuln = max(p.invuln, .08);
    if (p.t < mv.wu) return;
    const t = p.t - mv.wu;
    const caught = () => W.targets().filter((e) => inQuake(mv.qx, mv.qy, e) && W.clear(mv.qx, mv.qy, e.x, e.y));
    const strike = (e, share) => W.damage(e, { ...mv, atk: Math.round((mv.atk || 0) * share), m: 1, stag: share > .5 ? mv.stag : 0, knock: share > .5 ? mv.knock : 0 }, atan2(e.y - mv.qy, e.x - mv.qx));
    if (!mv.off) { mv.off = 1; mv.qx = p.x; mv.qy = p.y; mv.got = new Set(); W.noise(.7, .32, 300); W.tone(42, .9, 'sine', .34, -16); W.tone(120, .3, 'square', .08, -80); W.freeze(.1); W.shake(22); }
    // each enemy takes a first bite as the split reaches them
    if (!mv.done) for (const e of caught()) if (!mv.got.has(e) && t >= QUAKE.run * min(1, hypot(e.x - mv.qx, (e.y - mv.qy) / QUAKE.squash) / QUAKE.reach)) { mv.got.add(e); strike(e, QUAKE.first); }
    if (t >= QUAKE.stamp && !mv.again) { mv.again = 1; W.noise(.6, .3, 420); W.tone(38, .8, 'sine', .32, -14); W.tone(1600, .2, 'triangle', .07, -900); W.freeze(.08); W.shake(20); }
    if (t >= QUAKE.end && !mv.done) {
      mv.done = 1; for (const e of caught()) strike(e, 1 - QUAKE.first);
      W.noise(1, .34, 3000); W.noise(.8, .24, 260); W.tone(34, 1.2, 'sine', .36, -10); W.tone(1400, .4, 'triangle', .1, -1100); W.shake(26); W.freeze(.18);
    }
  }
  // the splits: jagged paths from the hooves, and the places along them where fire comes up
  function quakeMap(S) {
    const r = (i) => rnd(i + S.seed), paths = [], vents = [];
    for (let i = 0; i < QUAKE.splits; i++) {
      let a = (i + r(i) * .5) / QUAKE.splits * PI * 2; const L = QUAKE.reach * (.72 + .3 * r(i + 20)), pts = [[S.x, S.y]]; let x = S.x, y = S.y;
      for (let j = 1; j <= 6; j++) { const b = a + (r(i * 9 + j) - .5) * 1.1; x += cos(b) * L / 6; y += sin(b) * L / 6 * QUAKE.squash; pts.push([x, y]); }
      paths.push(pts);
      for (const j of i % 2 ? [3, 6] : [2, 4, 6]) if (!(j === 6 && i % 3 === 0)) vents.push({ x: pts[j][0], y: pts[j][1], at: QUAKE.run * j / 6, big: .7 + .5 * r(i * 7 + j), seed: i * 11 + j });
    }
    return { paths, vents };
  }
  function quakeSeen(p, m, now) {
    let S = QUAKES.find((q) => q.m === m);
    if (!S) { if (p.t > m.wu + .2 || QUAKES.length > 7) return; S = { p, m, x: p.x, y: p.y, t: p.t - m.wu, at: now, seed: (round(p.x) * 5 + round(p.y) * 11) % 991 }; Object.assign(S, quakeMap(S)); QUAKES.push(S); }
    S.t = p.t - m.wu; S.at = now;
  }
  const quakeTime = (S, now) => S.t + (now - S.at) / 1000;
  // how high the horse is off the ground: reared before each of the two blows
  const rear = (t, wu) => { const up = (u) => u <= 0 || u >= 1 ? 0 : u < .75 ? sin(u / .75 * PI / 2) : 1 - ((u - .75) / .25) ** 2; return max(20 * up(t / wu), 14 * up((t - wu - .2) / (QUAKE.stamp - .2))); };
  // on the ground: the splits and the rings, under everyone's feet
  function quakeGround(g, now, W) {
    for (let n = QUAKES.length - 1; n >= 0; n--) {
      const S = QUAKES[n], t = quakeTime(S, now);
      if (t > QUAKE.life || S.p.state === 'dead') { QUAKES.splice(n, 1); continue; }
      if (t < 0 || hypot(S.x - W.player.x, S.y - W.player.y) > 900) continue;
      const was = g.globalAlpha, fade = clamp((QUAKE.life - t) / .5, 0, 1), grow = min(1, t / QUAKE.run), hot = t >= QUAKE.end - .2; g.globalAlpha = was * fade;
      for (const pts of S.paths) {
        const legs = grow * (pts.length - 1);
        const each = (fn) => { for (let j = 0; j < legs && j < pts.length - 1; j++) { const [ax, ay] = pts[j], [bx, by] = pts[j + 1], u = min(1, legs - j); fn(ax, ay, lerp(ax, bx, u), lerp(ay, by, u), 1 - j / 7.5); } };
        each((x0, y0, x1, y1, w) => needle(g, x0 - (x1 - x0) * .2, y0 - (y1 - y0) * .2, x1 + (x1 - x0) * .2, y1 + (y1 - y0) * .2, 30 * w + 8, '#120c18'));
        each((x0, y0, x1, y1, w) => needle(g, x0 - (x1 - x0) * .2, y0 - (y1 - y0) * .2, x1 + (x1 - x0) * .2, y1 + (y1 - y0) * .2, 20 * w + 3, FIRE[4]));
        each((x0, y0, x1, y1, w) => needle(g, x0 - (x1 - x0) * .2, y0 - (y1 - y0) * .2, x1 + (x1 - x0) * .2, y1 + (y1 - y0) * .2, (hot ? 15 : 10) * w, FIRE[hot ? 0 : 1]));
      }
      g.globalAlpha = was;
      for (const [born, much] of [[0, 1], [.1, .7], [QUAKE.stamp, 1.15], [QUAKE.end, 1.4]]) { const u = (t - born) / .45; if (u > 0 && u < 1) { const R = 20 + QUAKE.reach * much * sqrt(u); flat(g, S.x, S.y, R, u < .35 ? FIRE[0] : FIRE[2], 0, 0); flat(g, S.x, S.y, R - 5, FIRE[1], 3, floor(u * 20)); flat(g, S.x, S.y, R - 11, FIRE[3], 4, floor(u * 14)); } }
    }
  }
  // standing up out of the ground: the fire, each tongue in its place among the pirates and enemies
  function quakeThings(add, g, now) {
    for (const S of QUAKES) {
      const t = quakeTime(S, now); if (t < 0) continue;
      const surge = t < QUAKE.end ? 0 : max(0, 1 - (t - QUAKE.end) / .7), die = clamp((QUAKE.life - t) / .7, 0, 1), beat = t >= QUAKE.stamp ? max(0, 1 - (t - QUAKE.stamp) / .35) : 0;
      for (const v of S.vents) {
        const age = t - v.at; if (age < 0) continue;
        const high = QUAKE.big * (26 + 30 * v.big) * min(1, age / .12) * (1 + max(0, 1 - age / .3) * .9 + beat * .7 + surge * 2) * die; if (high < 6) continue;
        add(v.y + 2, () => blaze(g, v.x, v.y + 2, 1, (9 + 5 * v.big + surge * 6) * QUAKE.big, high, .1, now, v.seed + S.seed));
      }
      const mid = QUAKE.big * (56 * max(0, 1 - t / .5) + 40 + beat * 50 + surge * 130) * die;
      if (mid > 8) add(S.y - 6, () => blaze(g, S.x, S.y + 2, 1, (26 + surge * 22) * QUAKE.big, mid, 0, now, S.seed + 3));
      // blades of light thrown up with each blow
      for (const [born, n, len] of [[0, 15, 82], [QUAKE.stamp, 17, 102], [QUAKE.end, 23, 162]]) { const u = (t - born) / .28; if (u > 0 && u < 1) add(S.y + 60, () => { burst(g, S.x, S.y - 10, n, 25 + u * 188, len * (1 - u), 16 * (1 - u) + 2, n, FIRE[4]); burst(g, S.x, S.y - 10, n, 27 + u * 188, len * .9 * (1 - u), 9 * (1 - u) + 1, n, u < .5 ? FIRE[0] : FIRE[2]); }); }
    }
  }
  // over everything: the flash of the first blow, and at the end the black and white frames and the cuts that part the screen
  function quakeOver(g, now, W) {
    for (const S of QUAKES) {
      const t = quakeTime(S, now); if (t < 0 || hypot(S.x - W.player.x, S.y - W.player.y) > 700) continue;
      const [cx, cy] = W.camera(), wash = (col) => { g.fillStyle = col; g.fillRect(cx - 40, cy - 40, 720, 440); };
      if (t < .07) wash('rgba(230,255,240,.6)');
      if (t >= QUAKE.end && !S.opened) {
        if (!S.boom) S.boom = now; const fl = (now - S.boom) / 1000;
        if (fl < .11) {
          const black = fl < .06, col = black ? '#ffffff' : BONE.o; wash(black ? '#120c18' : '#f1f7f4');
          for (const pts of S.paths) for (let j = 0; j < pts.length - 1; j++) needle(g, ...pts[j], ...pts[j + 1], 12 * (1 - j / 7), col);
          for (let i = 0; i < 40; i++) { const a = (i + rnd(i)) / 40 * PI * 2, R = 40 + rnd(i + 7) * 80, L = 120 + rnd(i + 3) * 320; needle(g, S.x + cos(a) * R, S.y + sin(a) * R * .7, S.x + cos(a) * (R + L), S.y + sin(a) * (R + L) * .7, 6, col, .3); }
        } else {
          S.opened = 1; const segs = [];
          for (let i = 0; i < 9; i++) { const a = i / 9 * PI + rnd(i + S.seed) * .3, L = 325 + rnd(i + 5) * 150, ox = (rnd(i + 11) - .5) * 90, oy = (rnd(i + 13) - .5) * 50 - 20; segs.push([S.x + ox - cos(a) * L, S.y + oy - sin(a) * L * .7, S.x + ox + cos(a) * L, S.y + oy + sin(a) * L * .7]); }
          BOOMS.push({ x: S.x, y: S.y, segs, main: [segs[0], segs[3], segs[6]], t0: now });
        }
      }
    }
  }

  // ---------- C awakened, Thousand Cuts: the whole island ----------
  // the horse comes down, ghost fire starts up all over, and cuts open across the island, ever faster; a silence while they light one by one,
  // then two cuts from shore to shore, the black and white frames, and everything parts. born = when the cuts start and for how long, lit = the silence, end = the two great cuts
  const ISLE = { cuts: 150, open: [.2, .44, .64, .8], from: .84, over: 1.12, lit: 2.0, end: 2.35, life: 3.3, rx: 580, ry: 350, spread: .95, first: .25, reach: 1400, away: 300, view: 2.5 };
  const ISLES = [];
  const isleName = typeof Image === 'function' ? new Image() : {}; isleName.src = 'fx/bako-name.png';
  const reaches = (W, S, e) => hypot(e.x - S.x, e.y - S.y) - (e.r || 8) <= (S.dawn ? ISLE.reach : ISLE.away) && (S.dawn || W.clear(S.x, S.y, e.x, e.y));
  // where its middle is: the island's on Dawn Island, else a little way ahead
  const isleSpot = (p, a) => { const P = window.__bkW.place(), dawn = !!P && P.id === 'dawn', TS = window.PLACES.TS; return { dawn, size: dawn ? 1 : .45, cx: ev(dawn ? P.w * TS / 2 : p.x + cos(a) * 130), cy: ev(dawn ? P.h * TS / 2 : p.y + sin(a) * 70) }; };
  function isle(p, mv, dt, W) {
    window.__bkW = W;
    if (!mv.hum) { mv.hum = 1; W.tone(40, mv.wu + .1, 'sawtooth', .13, 120); W.noise(mv.wu, .11, 500); }
    p.invuln = max(p.invuln, .1);
    if (p.t < mv.wu) return;
    const t = p.t - mv.wu;
    const strike = (e, share) => W.damage(e, { ...mv, atk: Math.round((mv.atk || 0) * share), m: 1, stag: share > .5 ? mv.stag : 0, knock: share > .5 ? mv.knock : 0 }, atan2(e.y - p.y, e.x - p.x));
    if (!mv.off) { mv.off = 1; mv.k = 0; mv.got = new Set(); mv.S = { x: p.x, y: p.y, ...isleSpot(p, p.face) }; W.noise(.9, .34, 300); W.tone(38, 1.1, 'sine', .36, -14); W.freeze(.1); W.shake(24); }
    const S = mv.S;
    // the first bite, as the cuts reach each one
    if (!mv.done) for (const e of W.targets()) if (!mv.got.has(e) && reaches(W, S, e) && t >= .3 + .9 * min(1, hypot(e.x - S.x, e.y - S.y) / 1100)) { mv.got.add(e); strike(e, ISLE.first); }
    while ((mv.o || 0) < 4 && t >= ISLE.open[mv.o || 0]) { mv.o = (mv.o || 0) + 1; W.noise(.3, .28, 2600); W.tone(70, .3, 'sine', .28, -30); W.tone(1900, .22, 'triangle', .08, -1400); W.shake(20); W.freeze(.07); }
    while (mv.k < 40 && t >= ISLE.from + ISLE.over * sqrt(mv.k / 40)) { const n = mv.k++; W.noise(.05, .11, 3400 + n * 110); W.tone(700 + n * 45, .05, 'square', .045, -420); if (n % 8 === 0) W.tone(2500 + n * 30, .11, 'triangle', .06, -1200); W.shake(4 + n / 5); }
    if (t >= ISLE.lit && !mv.hush) { mv.hush = 1; W.tone(2600, ISLE.end - ISLE.lit, 'sine', .04, -1900); W.freeze(.12); }
    if (t >= ISLE.end && !mv.done) {
      mv.done = 1; for (const e of W.targets()) if (mv.got.has(e) || reaches(W, S, e)) strike(e, 1 - ISLE.first);
      W.noise(1.2, .36, 3200); W.noise(1, .28, 240); W.tone(30, 1.5, 'sine', .4, -8); W.tone(1500, .5, 'triangle', .11, -1200); W.shake(30); W.freeze(.22);
    }
  }
  function isleMap(S) {
    const r = (i) => rnd(i + S.seed), cuts = [], vents = [], RX = ISLE.rx * S.size, RY = ISLE.ry * S.size;
    // [from x, y, to x, y, how big, how far it bows, when]: four giant slashes one at a time, then the storm
    ISLE.open.forEach((born, n) => { const b = [-.55, .5, -.12, 1.15][n], ox = S.cx + [-90, 110, 20, -30][n] * S.size, oy = S.cy + [-40, 30, 110, -10][n] * S.size, L = RX * [1.05, 1.1, 1.15, .75][n], way = n % 2 ? -1 : 1; cuts.push([ox - cos(b) * L * way, oy - sin(b) * L * way, ox + cos(b) * L * way, oy + sin(b) * L * way, 2, 0, born]); });
    for (let i = 0; i < ISLE.cuts; i++) {
      const big = i % 8 === 0 ? 1 : 0, a = r(i * 3) * PI * 2, d = r(i * 5 + 1) ** .55 * ISLE.spread, x = S.cx + cos(a) * RX * d, y = S.cy + sin(a) * RY * d;
      const b = (r(i * 7) - .5) * (big ? 2.2 : 2.8), half = (big ? 170 + r(i * 11) * 180 : 34 + r(i * 11) * 80) * (.55 + .45 * S.size), way = i % 2 ? 1 : -1;
      cuts.push([x - cos(b) * half * way, y - sin(b) * half * way, x + cos(b) * half * way, y + sin(b) * half * way, big, 0, ISLE.from + ISLE.over * sqrt(i / ISLE.cuts)]);
    }
    for (let i = 0; i < 30; i++) { const a = (i * 2.4) % (PI * 2), d = sqrt((i + .5) / 30) * .92; vents.push({ x: ev(S.cx + cos(a) * RX * d), y: ev(S.cy + sin(a) * RY * d), at: .15 + 1.3 * d, kind: i % 5, big: .7 + r(i * 13) * .6 }); }
    const great = [[S.cx - RX * 1.25, S.cy + RY * .95, S.cx + RX * 1.25, S.cy - RY * .95], [S.cx - RX * 1.15, S.cy - RY * .9, S.cx + RX * 1.15, S.cy + RY * .9]];
    great.forEach((q) => q.push(2, 0));
    return { cuts, vents, great };
  }
  function isleSeen(p, m, now, W) {
    window.__bkW = W;
    let S = ISLES.find((q) => q.m === m);
    if (!S) { if (p.t > m.wu + .3 || ISLES.length > 3) return; const a = p === W.player ? p.face : p.face || 0; S = { p, m, x: p.x, y: p.y, ...isleSpot(p, a), t: p.t - m.wu, at: now, seed: (round(p.x) * 3 + round(p.y) * 13) % 983 }; Object.assign(S, isleMap(S)); ISLES.push(S); }
    S.t = p.t - m.wu; S.at = now;
  }
  const isleTime = (S, now) => S.t + (now - S.at) / 1000;
  const near4 = (S, W) => hypot(S.x - W.player.x, S.y - W.player.y) < 1500;
  // the flames: five different ones are burnt each frame, off to the side, and stood all over the island
  const FLAMES = [];
  function burnt(now) {
    for (let k = 0; k < 5; k++) {
      let c = FLAMES[k]; if (!c) { c = FLAMES[k] = document.createElement('canvas'); c.width = 96; c.height = 190; c.g = c.getContext('2d'); }
      c.g.clearRect(0, 0, c.width, c.height); blaze(c.g, 48, 176, 1, 24 + k * 2, 130 + (k % 3) * 8, .08, now, 100 + k * 17);
    }
  }
  function isleThings(add, g, now, W) {
    let burning = false;
    for (const S of ISLES) {
      const t = isleTime(S, now); if (t < 0) continue;
      const surge = t < ISLE.end ? 0 : max(0, 1 - (t - ISLE.end) / .6), die = clamp((ISLE.life - t) / .7, 0, 1);
      for (const v of S.vents) {
        const age = t - v.at; if (age < 0) continue;
        const k = v.big * min(1, age / .18) * (1 + surge * .7) * die * (.5 + .5 * S.size) * (t < ISLE.end ? .6 : 1); if (k < .15) continue;
        if (!burning) { burnt(now); burning = true; }
        add(v.y + 4, () => { const c = FLAMES[v.kind], w = ev(c.width * k), h = ev(c.height * k), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, v.x - w / 2, v.y + 4 - ev(176 * k), w, h); g.imageSmoothingEnabled = sm; });
      }
      const mid = (90 * max(0, 1 - t / .6) + 60 + surge * 120) * die;
      if (mid > 8) add(S.y - 6, () => blaze(g, S.x, S.y + 2, 1, 30 + surge * 20, mid, 0, now, S.seed + 5));
    }
  }
  // a slash from u0 to u1 of its sweep: dark edge, the fruit's teal, and a white heart riding the outer edge
  const RIM = '#0a1c22';
  function sickle(g, c, u0, u1, w, edge, col) {
    const [x0, y0, x1, y1, , bow] = c, dx = x1 - x0, dy = y1 - y0, L = hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, sg = bow < 0 ? -1 : 1, n = w > 20 ? 16 : 10;
    if (u1 - u0 < .04 || w < 2) return;
    const shape = (grow, thick, shift) => { const out = [], inn = []; for (let i = 0; i <= n; i++) { const q = i / n, u = u0 + (u1 - u0) * q, h = 4 * u * (1 - u) * bow, t = thick * sin(PI * min(1, q ** 2.1)) ** 1.1, o = h + sg * (t * .5 + grow + shift * w), m = h - sg * (t * .5 + grow - shift * w); out.push([x0 + dx * u + nx * o, y0 + dy * u + ny * o]); inn.push([x0 + dx * u + nx * m, y0 + dy * u + ny * m]); } return out.concat(inn.reverse()); };
    if (col) { poly(g, shape(0, w, 0), col); return; }
    if (edge) poly(g, shape(3, w, 0), RIM);
    poly(g, shape(0, w, 0), FIRE[3]); poly(g, shape(0, w * .66, .12), FIRE[2]); poly(g, shape(0, w * .32, .27), FIRE[0]);
  }
  const along = (c, u) => { const dx = c[2] - c[0], dy = c[3] - c[1], L = hypot(dx, dy) || 1, h = 4 * u * (1 - u) * c[5]; return [c[0] + dx * u - dy / L * h, c[1] + dy * u + dx / L * h]; };
  // the glint at the edge's leading point
  function glint(g, x, y, r) { for (const [a, l] of [[0, 1], [PI / 2, .7], [PI / 4, .35], [-PI / 4, .35]]) needle(g, x - cos(a) * r * l, y - sin(a) * r * l, x + cos(a) * r * l, y + sin(a) * r * l, max(4, r * .16), FIRE[0]); }
  // white-hot lightning crawling along a cut, a new path every other frame, with forks leaning off it
  function crawl(g, c, u0, u1, seed, amp) {
    const [x0, y0, x1, y1] = c, L = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, n = max(3, round(L * (u1 - u0) / 26));
    let px = 0, py = 0;
    for (let j = 0; j <= n; j++) {
      const u = u0 + (u1 - u0) * j / n, z = (rnd(seed + j * 3) - .5) * 2 * amp * (j && j < n ? 1 : 0), x = x0 + (x1 - x0) * u + nx * z, y = y0 + (y1 - y0) * u + ny * z;
      if (j) { needle(g, px - 1, py - 1, x + 1, y + 1, 8, FIRE[3]); needle(g, px, py, x, y, 3, FIRE[0]); }
      if (j % 4 === 2) { const side = rnd(seed + j) < .5 ? -1 : 1, f = amp * (1.4 + rnd(seed + j * 7) * 1.6), mx = x + nx * side * f * .6 + (x1 - x0) / L * f * .5, my = y + ny * side * f * .6 + (y1 - y0) / L * f * .5; needle(g, x, y, mx, my, 5, FIRE[2]); needle(g, mx, my, mx + nx * side * f * .4 + (x1 - x0) / L * f * .7, my + ny * side * f * .4 + (y1 - y0) / L * f * .7, 3, FIRE[1]); }
      px = x; py = y;
    }
  }
  // the air itself parts where a great cut passed: a black slit with burning lips that yawns and shuts
  function tear(g, c, k, w) {
    const open = k < 3 ? k / 3 : max(0, 1 - (k - 3) / 9); if (open <= 0) return;
    const [x0, y0, x1, y1] = c, mid = [x0 + (x1 - x0) * .08, y0 + (y1 - y0) * .08, x0 + (x1 - x0) * .92, y0 + (y1 - y0) * .92];
    needle(g, x0, y0, x1, y1, w * open + 10, FIRE[2]); needle(g, x0, y0, x1, y1, w * open + 4, FIRE[0]); needle(g, ...mid, w * open * .72, '#03080a');
  }
  // sparks flung off both sides of a cut as it lands
  function sparks(g, c, k, n, speed, seed) {
    const [x0, y0, x1, y1] = c, L = hypot(x1 - x0, y1 - y0) || 1, tx = (x1 - x0) / L, ty = (y1 - y0) / L, die = 1 - k / 9; if (die <= 0) return;
    for (let j = 0; j < n; j++) {
      const u = rnd(seed + j * 5), side = j % 2 ? 1 : -1, v = speed * (.3 + rnd(seed + j)) * (1 - 1 / (1 + k * .8)), dx = -ty * side + tx * .9, dy = tx * side + ty * .9;
      const x = x0 + (x1 - x0) * u + dx * v, y = y0 + (y1 - y0) * u + dy * v + k * k * .8, l = 16 * die;
      needle(g, x - dx * l, y - dy * l, x + dx * l * .3, y + dy * l * .3, 4 + 3 * die, j % 3 ? FIRE[0] : FIRE[2], .75);
    }
  }
  // the great slashes leave the ground open beneath them, still burning
  function isleGround(g, now, W) {
    for (const S of ISLES) {
      const t = isleTime(S, now); if (t < 0 || t > ISLE.life || !near4(S, W)) continue;
      const die = clamp((ISLE.life - t) / .6, 0, 1), RX = ISLE.rx * S.size, RY = ISLE.ry * S.size;
      S.cuts.forEach((c, i) => {
        const [x0, y0, x1, y1, big, , born] = c; if (!big || t < born + .05) return;
        // only the part of the cut over land
        const inside = (u) => { const [x, y] = [x0 + (x1 - x0) * u, y0 + (y1 - y0) * u + 26]; return hypot((x - S.cx) / RX, (y - S.cy) / RY) < .98; };
        let a = 0, b = 1; while (a < 1 && !inside(a)) a += .05; while (b > a && !inside(b)) b -= .05;
        const run = min(1, (t - born) / .12); b = a + (b - a) * run; if (b - a < .08) return;
        const X0 = x0 + (x1 - x0) * a, Y0 = y0 + (y1 - y0) * a + 26, X1 = x0 + (x1 - x0) * b, Y1 = y0 + (y1 - y0) * b + 26, w = (big > 1 ? 30 : 16) * die, throb = (floor(t * 14 + i) & 1) * 2;
        // a jagged crevice: black lips, teal fire deep inside, crumbs along it
        const L = hypot(X1 - X0, Y1 - Y0), n = max(3, round(L / 34)), nx = -(Y1 - Y0) / L, ny = (X1 - X0) / L, spine = [];
        for (let j = 0; j <= n; j++) { const u = j / n, z = j && j < n ? (rnd(i * 41 + j + S.seed) - .5) * 30 : 0; spine.push([X0 + (X1 - X0) * u + nx * z, Y0 + (Y1 - Y0) * u + ny * z, sin(PI * u) ** .6 * (.6 + .8 * rnd(i * 17 + j))]); }
        for (const [thick, col, dy] of [[w * 1.5 + 4, '#2a2016', -2], [w * 1.3, '#04090b', 0], [w * .55 + throb, FIRE[4], 3], [w * .22, FIRE[2], 4]]) poly(g, spine.map(([x, y, k]) => [x, y + dy - thick * k / 2]).concat(spine.map(([x, y, k]) => [x, y + dy + thick * k / 2]).reverse()), col);
        for (let j = 1; j < n; j++) { const [x, y] = spine[j], side = rnd(j + i) < .5 ? -1 : 1, d = w * (.9 + rnd(j * 3 + i)); dot(g, x + nx * side * d, y + ny * side * d, 6, '#04090b'); dot(g, x + nx * side * d, y + ny * side * d - 2, 4, '#4a3c28'); }
      });
    }
  }
  function isleOver(g, now, W) {
    for (let n = ISLES.length - 1; n >= 0; n--) {
      const S = ISLES[n], t = isleTime(S, now);
      if (t > ISLE.life || S.p.state === 'dead') { ISLES.splice(n, 1); continue; }
      if (t < 0 || !near4(S, W)) continue;
      const V = W.view(), wash = (col) => { g.fillStyle = col; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); }, r = (i) => rnd(i + S.seed);
      if (t < .08) wash('rgba(230,255,240,.7)');
      const E = ISLE.end;
      if (t >= E && !S.boom) S.boom = now;
      const fl = S.boom ? (now - S.boom) / 1000 : -1;
      if (fl >= 0 && fl < .12) { // black with white cuts, then white with black ones
        const black = fl < .065, col = black ? '#ffffff' : BONE.o; wash(black ? '#120c18' : '#f1f7f4');
        for (let i = 0; i < S.cuts.length; i += 2) { const c = S.cuts[i]; sickle(g, c, 0, 1, c[4] ? 30 : 8, false, col); }
        for (const q of S.great) sickle(g, q, 0, 1, 130, false, col);
        continue;
      }
      if (fl >= 0) { // everything parts down the middle, the halves drawing away, and splinters fly
        if (!S.opened) { S.opened = 1; BOOMS.push({ x: W.player.x, y: max(S.cy, W.player.y) + 120, segs: [], main: [S.great[0].slice(0, 4), S.great[1].slice(0, 4), S.cuts[0].slice(0, 4)], t0: now }); }
        const k = fl - .12, f = k / (ISLE.life - E - .12);
        if (f < 1) {
          const gap = f * f * 60 + k * 40;
          for (let i = 0; i < S.cuts.length; i += f > .4 ? 3 : 2) {
            const c = S.cuts[i], [x0, y0, x1, y1, big] = c, L = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L, w = (big ? 30 : 10) * (1 - f);
            if (w < 2) continue;
            for (const side of [-1, 1]) sickle(g, [x0 + nx * side * gap, y0 + ny * side * gap, x1 + nx * side * gap, y1 + ny * side * gap, big, c[5]], f * .35, 1 - f * .35, w, false, side < 0 ? FIRE[0] : FIRE[2]);
          }
          if (k < .4) for (const q of S.great) sickle(g, q, k, 1, 120 * (1 - k / .4), true);
          for (let i = 0; i < 90; i++) { const a = r(i) * PI * 2, d = r(i + 7), x = S.cx + cos(a) * ISLE.rx * S.size * d, y = S.cy + sin(a) * ISLE.ry * S.size * d, b = r(i + 3) * PI * 2, v = 60 + r(i + 5) * 300, X = x + cos(b) * v * k, Y = y + sin(b) * v * k * .7 + k * k * 140, l = 18 * (1 - f); if (l > 3) needle(g, X - cos(b) * l, Y - sin(b) * l, X + cos(b) * l, Y + sin(b) * l, 6 * (1 - f) + 2, i % 3 ? FIRE[0] : FIRE[2]); }
        }
      } else {
        const hush = (t - ISLE.lit) / (E - ISLE.lit);
        // what has already been cut hangs there as a thin line, under whatever is cutting now
        for (const c of S.cuts) { const k = (t - c[6]) / .06; if (k < 4) continue; if (c[4]) sickle(g, c, 0, 1, c[4] > 1 ? 14 : 8, true); else if (k < 11) sickle(g, c, (k - 4) / 14, 1, 7, false, FIRE[2]); else sickle(g, c, .12, .88, 3, false, FIRE[1]); }
        // the tears lie under the blades
        for (const c of S.cuts) { const k = (t - c[6]) / .06; if (c[4] && k >= 1.5 && k < 14) tear(g, c, k - 1.5, c[4] > 1 ? 46 : 24); }
        const step = floor(now / 66);
        S.cuts.forEach((c, i) => {
          const [x0, y0, x1, y1, big, , born] = c, k = (t - born) / .06; if (k < 0 || k >= 12) return;
          if (k < 4) {
            const wide = big > 1 ? 96 : big ? 60 : 24, head = clamp(k / 1.2 + .15, 0, 1), tail = clamp((k - 2) / 2.4, 0, .75);
            sickle(g, c, tail, head, wide * (1 - clamp((k - 2) / 2, 0, 1) * .6), big > 0);
            const [hx, hy] = along(c, head); if (big && k < 2.2) glint(g, hx, hy, big > 1 ? 100 : 56);
          }
          if (big && k >= .5) {
            const fade = 1 - k / 12;
            if (k < 9) crawl(g, c, .06, .94, i * 97 + step * 13 + S.seed, (big > 1 ? 30 : 18) * fade + 4);
            sparks(g, c, k - .5, big > 1 ? 44 : 18, big > 1 ? 130 : 80, i * 31 + S.seed);
          } else if (!big && k >= 1 && k < 6 && i % 3 === 0) sparks(g, c, k - 1, 6, 56, i * 31 + S.seed);
          if (big > 1) {
            if (k < .8) wash('rgba(230,255,240,.28)');
            // the blow at its middle: a cross of light and hard rays thrown wide
            if (k >= .8 && k < 5) { const [mx, my] = along(c, .5), f = (k - .8) / 4.2; glint(g, mx, my, 190 * (1 - f) + 20); for (let j = 0; j < 14; j++) { const a = j / 14 * PI * 2 + r(i + j) * .4, d = 40 + f * 190, l = 90 * (1 - f) * (.4 + r(j + i * 3)); needle(g, mx + cos(a) * d, my + sin(a) * d * .7, mx + cos(a) * (d + l), my + sin(a) * (d + l) * .7, 9 * (1 - f) + 2, j % 3 ? FIRE[0] : FIRE[2]); } }
          }
        });
        // light racing down the lines that are still hanging
        S.cuts.forEach((c, i) => { if ((t - c[6]) / .06 < 12 || (!c[4] && i % 3)) return; const u = (now / (260 + rnd(i) * 240) + rnd(i + 5)) % 1; if (u > .75) return; const [ax, ay] = along(c, u), [bx, by] = along(c, u + .25); needle(g, ax, ay, bx, by, c[4] ? 14 : 8, FIRE[0], .8); });
        // the silence: one after another they go white
        if (hush > 0) S.cuts.forEach((c, i) => { const lit = hush * S.cuts.length * 1.15 - i; if (lit <= 0) return; sickle(g, c, 0, 1, c[4] ? (lit < 20 ? 34 : 20) : (lit < 20 ? 14 : 8), c[4] > 0); if (lit < 9) { const [x, y] = along(c, .5); glint(g, x, y, c[4] ? 44 : 22); } if (c[4] && lit > 4) crawl(g, c, .08, .92, i * 97 + floor(now / 66) * 13, 12); });
      }
      // the name, huge, under the island
      const a = t - .45; if (isleName.width && a > 0 && a < 1.5) {
        const k = V.w / 1600 < .7 ? .5 : 1, z = k * (1 + 1.2 * max(0, 1 - a / .14)), j = a < .3 ? (floor(t * 30) & 1) * 4 : 0, x = V.x + V.w / 2 + j, y = V.y + V.h * .8, was = g.globalAlpha, sm = g.imageSmoothingEnabled;
        g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, (1.5 - a) / .25);
        for (const fr of [floor(t * 12) % 2, 2]) g.drawImage(isleName, 0, fr * 200, 800, 200, ev(x - 800 * z), ev(y - 200 * z), ev(1600 * z), ev(400 * z));
        g.globalAlpha = was; g.imageSmoothingEnabled = sm;
      }
    }
  }
  // the camera draws back over the whole island
  let widened = 1;
  function zoom(Z, W) {
    const p = W.player, casting = p.state === 'attack' && p.move && p.move.clip === 'cast:bakowc', big = casting || ISLES.some((S) => S.dawn && near4(S, W) && isleTime(S, performance.now()) < ISLE.life - .6);
    widened += max(-.04, min(.05, (big ? ISLE.view : 1) - widened)); Z.v = max(Z.v, round(widened * 32) / 32);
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
    awakeTick(p, dt);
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
    // up, then both hands come down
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
    // coiled low, both arms flung wide as he comes apart, and gathered again when it is over
    bakohx: [[0, {}], [.55, { r: [-2, 6], l: [1, 6], lean: 4, wide: 4 }], [1, { r: [-5, 7], l: [-2, 7], lean: 7, wide: 4 }], [1.2, { r: [13, 0], l: [-12, 0], lean: 2, wide: 4 }], [2, { r: [12, 1], l: [-11, 1], lean: 2, wide: 4 }], [2.35, { r: [8, 6], l: [-7, 6], lean: 4, wide: 4 }], [3, {}]],
    // coiled, the arm thrown up and held there, one stroke down and across, held until the hooves land
    // as the drawn stroke, but the arm held out until the great slash has fallen
    bakowz: [[0, {}], [.4, { r: [-2, 7], l: [-3, 6], lean: 5, wide: 4 }], [1, { r: [-4, 7], l: [-4, 6], lean: 7, wide: 4 }], [1.12, { r: [13, 2], l: [-7, 5], lean: 9, wide: 5 }], [1.9, { r: [13, 3], l: [-7, 5], lean: 7, wide: 5 }], [1.96, { r: [6, 10], l: [-5, 6], lean: 8, wide: 5 }], [2.6, { r: [0, 6], l: [-3, 6], lean: 2, wide: 3 }], [3, {}]],
    // rears, both arms up, comes down with everything; up again for the second stamp
    bakowx: [[0, {}], [.7, { r: [1, -9], l: [-1, -9], lean: -6, wide: 4 }], [1, { r: [2, -10], l: [0, -10], lean: -7, wide: 4 }], [1.04, { r: [11, 8], l: [-9, 8], lean: 9, crouch: 5, wide: 8 }], [1.24, { r: [3, -8], l: [-2, -8], lean: -5, wide: 5 }], [1.39, { r: [11, 9], l: [-9, 9], lean: 9, crouch: 6, wide: 8 }], [1.75, { r: [12, -3], l: [-11, -3], lean: -2, wide: 7 }], [2.3, { r: [9, 5], l: [-8, 5], lean: 3, wide: 5 }], [3, {}]],
    // rears for a long time, comes down, and stays with both arms thrown wide while the island is cut
    bakowc: [[0, {}], [.6, { r: [1, -10], l: [-1, -10], lean: -7, wide: 4 }], [1, { r: [2, -11], l: [0, -11], lean: -8, wide: 4 }], [1.03, { r: [13, 9], l: [-9, 9], lean: 10, crouch: 6, wide: 9 }], [1.25, { r: [13, -2], l: [-12, -2], lean: -3, wide: 8 }], [1.9, { r: [13, -3], l: [-12, -3], lean: -4, wide: 8 }], [1.93, { r: [13, 7], l: [-9, 6], lean: 8, crouch: 4, wide: 8 }], [2.5, { r: [8, 7], l: [-6, 6], lean: 4, wide: 4 }], [3, {}]],
    bakohc: [[0, {}], [.55, { r: [-3, 7], l: [1, 7], lean: 6, wide: 5 }], [1, { r: [-5, 8], l: [0, 8], lean: 8, wide: 5 }], [1.09, { r: [-2, -11], l: [-4, 5], lean: -4, wide: 4 }], [1.28, { r: [-4, -12], l: [-5, 5], lean: -6, wide: 4 }], [1.3, { r: [13, 7], l: [-9, 2], lean: 10, wide: 5 }], [1.53, { r: [12, 8], l: [-9, 3], lean: 9, wide: 5 }],
      // then both hands, faster than they can be followed
      [1.58, { r: [13, -6], l: [-8, 6], lean: 7, wide: 6 }], [1.63, { r: [-8, 6], l: [13, 5], lean: 8, wide: 6 }], [1.68, { r: [13, 6], l: [-6, -8], lean: 6, wide: 6 }], [1.73, { r: [-7, -8], l: [13, -3], lean: 7, wide: 6 }], [1.77, { r: [13, 0], l: [-8, 7], lean: 9, wide: 6 }], [1.81, { r: [-8, 0], l: [13, 4], lean: 8, wide: 6 }], [1.85, { r: [13, -7], l: [-7, 4], lean: 7, wide: 6 }], [1.89, { r: [-7, 6], l: [13, -4], lean: 8, wide: 6 }], [1.93, { r: [13, 6], l: [-9, -2], lean: 10, wide: 7 }], [2.4, { r: [8, 8], l: [-6, 6], lean: 4, wide: 4 }], [3, {}]],
    bakom4: [[0, {}], [.55, { r: [-3, -2], l: [5, 5], lean: -2, crouch: 2, wide: 4 }], [1, { r: [-8, -5], l: [6, 4], lean: -5, crouch: 4, wide: 6 }], [1.25, { r: [13, 1], l: [-4, 6], lean: 8, crouch: 4, wide: 8 }], [1.6, { r: [8, 8], l: [-6, 5], lean: 7, crouch: 4, wide: 8 }], [2.4, { r: [7, 9], l: [-5, 5], lean: 5, crouch: 3, wide: 7 }], [3, {}]],
  };

  // ================= pictures =================
  // old bone, outlined in its own dark brown; the flames of the dead; grey-white frost. No blue and no crystals: that is the ice fruit's
  const BONE = { o: '#4a3a4e', d: '#a8998c', m: '#dccfb4', l: '#fff8e6' };
  const FIRE = ['#ffffff', '#e6fff0', '#a4f0cc', '#55c2a4', '#2a7a78'];
  const FROST = ['#ffffff', '#e4eae8', '#b4bfc0', '#7d8a90'];
  const EARTH = ['#e8d3a0', '#b08a58', '#6e5034'];
  const dot = (g, x, y, w, col, h = w) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, h); };
  // a disc of whole pixels
  function disc(g, x, y, r, col) { g.fillStyle = col; for (let j = -r; j <= r; j += 2) { const w = sqrt(max(0, r * r - j * j)) + 1; g.fillRect(ev(x - w), ev(y + j), max(2, ev(w * 2)), 2); } }
  // a bar of constant or changing thickness
  function bar(g, x0, y0, x1, y1, r0, r1, col) { const n = max(1, ceil(hypot(x1 - x0, y1 - y0) / 2)); for (let i = 0; i <= n; i++) { const u = i / n; disc(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r0 + (r1 - r0) * u, col); } }
  // the far side of the body is drawn in older, darker bone
  const FAR = { o: '#3a2c40', d: '#77687a', m: '#9d8f92', l: '#c2b6b0' };
  // tongues of ghost flame: born at a place, they lick upward and thin away
  function flames(g, x, y, n, spread, h, now, seed, fade = 1) {
    for (let i = 0; i < n; i++) {
      const q = (now / (240 + 90 * rnd(i + seed)) + rnd(i + seed + 5)) % 1; if (q > fade) continue;
      const X = x + (rnd(i + seed + 2) - .5) * spread + sin(q * 7 + i) * 3, Y = y - q * h * (.6 + .6 * rnd(i + seed + 9)), w = q < .3 ? 6 : q < .65 ? 4 : 2;
      dot(g, X - w / 2, Y, w, FIRE[q < .18 ? 1 : q < .45 ? 2 : q < .72 ? 3 : 4]); if (w > 4) dot(g, X - 1, Y + 1, 2, FIRE[0]);
    }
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
  function kick(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 7) return;
    const c = cos(q.a), s = sin(q.a), x = q.x - c * 14, y = q.y + 6 - s * 10, tx = x + c * 54, ty = y + s * 43;
    if (f < 3) for (let i = -2; i <= 2; i++) { const off = i * 6, L = 34 - abs(i) * 8 + f * 8; needle(g, x - c * 8 - s * off, y - s * 8 + c * off, x + c * L - s * off * .4, y + s * L + c * off * .4, 5 - abs(i), i ? FIRE[2] : FIRE[0], .8); }
    if (f >= 2 && f <= 6) { const n = f - 2; if (n < 3) { burst(g, tx, ty, 9, 3 + n * 9, 22 - n * 6, 7 - n * 2, q.seed, FIRE[3]); burst(g, tx, ty, 9, 4 + n * 9, 18 - n * 5, 4 - n, q.seed, n ? FIRE[2] : FIRE[0]); } spray(g, tx, ty, n, 12, 6, 7, q.seed + 3, [FROST[0], FROST[1], BONE.l, FROST[3]], q.a, 1.5); }
    if (f >= 4) flames(g, tx, ty + 4, 8, 24, 18, now, q.seed, (8 - f) / 5);
  }
  // three: both hands come down and the ground answers
  function stamp(g, q, now, front) {
    const f = floor((now - q.t0) / STEP); if (f > 13) return;
    const c = cos(q.a), s = sin(q.a), ix = q.px + c * 46, iy = q.py + s * 36;
    if (!front) { if (f >= 2) cracks(g, ix, iy, (f - 1) / 6, 11, 40, q.seed, f < 8); return; }
    if (f >= 3 && f <= 11) { const n = f - 3; flat(g, ix, iy + 4, 18 + n * 11, n < 2 ? FROST[0] : n < 5 ? FROST[1] : FROST[2], n > 3 ? 3 : 0, f); if (n < 6) flat(g, ix, iy + 4, 10 + n * 9, FIRE[n < 3 ? 2 : 3], 4, f); spray(g, ix, iy - 4, n, 22, 12, 8, q.seed + 8, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.7); }
    if (f >= 3 && f <= 8) for (let i = 0; i < 9; i++) { const u = i / 8 - .5, h = (44 - abs(u) * 50) * (1 - (f - 3) / 6); if (h > 2) needle(g, ix + u * 56, iy, ix + u * 66, iy - h, 6, i % 2 ? FIRE[2] : FIRE[0], .2); }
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
    reapThings(add, g, now); rideThings(add, g, now); chargeThings(add, g, now); sixThings(add, g, now); splitThings(add, g, now);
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
    for (const [p, R] of SPLITS) { const t = p.t - R.m.wu; if (t < R.m.act && hypot(R.x - W.player.x, R.y - W.player.y) < 700) a = max(a, (t > SPLIT.rise ? .7 : .45) * clamp((now - R.t0) / 300, 0, 1)); }
    for (const [p, R] of SIXES) { const t = p.t - R.m.wu; if (t < R.m.act && hypot(R.cx - W.player.x, R.cy - W.player.y) < 700) a = max(a, (t > R.m.act - SIX.hold ? .74 : .55) * clamp((now - R.t0) / 300, 0, 1)); }
    if (a <= 0) return; const was = g.globalAlpha, V = W.view(); g.globalAlpha = was * a; g.fillStyle = '#10121e'; g.fillRect(V.x - 40, V.y - 40, V.w + 80, V.h + 80); g.globalAlpha = was;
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
    // (only a jump across the map doesn't count: a charge is very fast, so its legs gallop at their quickest rather than stop)
    const moving = d > .4 && d < 320; q.run = v > 400 && moving ? 1 : q.run + ((moving ? 1 : 0) - q.run) * .3; if (moving) q.ph = (q.ph + min(d / 80, dt * 6)) % 1;
    // the same second as the speed itself, then a faint print and a line of torn air every few steps
    if (q.go >= PACE.after && now - q.step > 150 && HOOVES.length < 40) { q.step = now; q.n++; HOOVES.push({ x: p.x, y: p.y, a, t0: now, side: q.n % 2 ? 1 : -1 }); }
    return q;
  }
  function hooves(g, q, now) {
    const k = (now - q.t0) / 340; if (k >= 1) return;
    // faint on purpose: a small print and one thin line of torn air
    const c = cos(q.a), s = sin(q.a), x = q.x - s * q.side * 6, y = q.y + c * q.side * 6, was = g.globalAlpha;
    g.globalAlpha = was * .65 * (1 - k * .6);
    shoe(g, x, y, 6, q.a, FIRE[2]);
    const o = q.side * 7, h = 14 + rnd(q.t0 % 97) * 16, x1 = q.x - c * 12 - s * o, y1 = q.y - h - s * 12 + c * o, l = 30 * (1 - k);
    needle(g, x1 - c * l, y1 - s * l, x1, y1, 3, FIRE[1], .8);
    g.globalAlpha = was;
  }
  function snap(g, q, now) { const k = (now - q.t0) / 280; if (k < 0 || k >= 1) return; burst(g, q.t.x, q.t.y - 22, 9, 10 + k * 30, 46 * (1 - k), 13 * (1 - k), q.seed, FIRE[4]); burst(g, q.t.x, q.t.y - 22, 9, 12 + k * 30, 40 * (1 - k), 7 * (1 - k), q.seed, k < .5 ? FIRE[0] : FIRE[2]); }

  // ---------- Passing Slash in pictures ----------
  const CHARGES = new Map(), WAKE = [];
  const DRAWS = [];
  // no sword of its own: the rider's hand does it. What shows is the click at the hip that lets the cuts open
  function click(g, p, m, k, waist) {
    const u = (p.t - m.wu - m.act - PASS.click) / .18; if (u >= 0 && u < 1) burst(g, p.x + k * (HYB.ahead + 3), waist - 3, 8, 4 + u * 16, 24 * (1 - u), 6 * (1 - u), 7, FIRE[0]);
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

  // ---------- Six Riders in pictures ----------
  const SIXES = new Map(), NOVAS = [];
  // crossing i runs from one side of the ring to the other, a little off the middle; the starts walk round the ring so no two follow the same line
  function road6(R, i) {
    const a = i < 6 ? (i % 2 ? i + 2 : i) * PI / 3 + .26 : i * 2.39996 + .26, side = i < 6 || i % 2 ? 1 : -1, at = (b) => [R.cx + cos(b) * SIX.radius, R.cy + sin(b) * SIX.radius * SIX.squash];
    return [at(a), at(a + PI - SIX.turn * side)];
  }
  function sixing(p, m, s, o, now, W) {
    let R = SIXES.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) SIXES.set(p, R = { m, t0: now - p.t * 1000, cut: new Set(), boom: null });
    const me = p === W.player;
    R.t = p.t; R.seen = now; R.x = p.x; R.y = p.y; R.s = { ...s }; R.o = { ...o };
    R.cx = me ? p.bkX | 0 : (p.fk && p.fk[1]) | 0; R.cy = me ? p.bkY | 0 : (p.fk && p.fk[2]) | 0;
    if (p.t < m.wu) return false;
    const t = p.t - m.wu, t1 = now + max(0, m.act - t) * 1000;
    // whoever a road has passed wears a hair of white until everything opens
    if (t < m.act) for (const e of W.enemies()) {
      if (!e.alive || R.cut.has(e) || t < LAUNCH[min(SIX.crossings - 1, R.cut.size)] + SIX.run * .5 || !inRing(R.cx, R.cy, e)) continue;
      R.cut.add(e); CUTS.push({ e, x: e.x, y: e.y, t0: now, t1, seed: floor(now + e.x) % 89, ang: CUTA + (R.cut.size % 2 ? 0 : 1.24), size: .85, p, m });
    }
    if (t >= m.act && !R.boom) {
      const segs = []; for (let i = 0; i < SIX.crossings; i++) { const [[ax, ay], [bx, by]] = road6(R, i), dx = (bx - ax) * .22, dy = (by - ay) * .22; segs.push([ax - dx, ay - dy - 30, bx + dx, by + dy - 30]); }
      BOOMS.push(R.boom = { x: R.cx, y: R.cy, segs, main: [segs[0], segs[2], segs[4]], t0: now });
      NOVAS.push({ x: R.cx, y: R.cy, t0: now });
    }
    return t < m.act;
  }
  function rider(g, R, x, y, dx, i, now, go, tint, alpha) {
    const k = dx < 0 ? -1 : 1;
    mounted(g, R.s, { ...R.o, dir: k > 0 ? 1 : 3 }, x, y, k, (now / 190 + i * .17) % 1, go, now, tint, alpha);
  }
  function sixThings(add, g, now) {
    for (const [p, R] of SIXES) {
      if (p.state !== 'attack' || p.move !== R.m || now - R.seen > 200) { SIXES.delete(p); continue; }
      const t = p.t - R.m.wu, h = HYB.back + 4;
      if (t < 0) { // drawn in: needles closing on the rider, and the spot marked out on the ground
        const u = clamp(p.t / R.m.wu, 0, 1);
        add(R.y - 3, () => { for (let i = 0; i < 3; i++) { const q = (u * 2.2 + i / 3) % 1; burst(g, R.x, R.y - 20, 14, 80 * (1 - q) + 8, 30, 5, i * 7, q > .5 ? FIRE[0] : FIRE[2]); } });
        add(R.cy - 200, () => { flat(g, R.cx, R.cy, SIX.radius * u, FIRE[3], 3, floor(now / 60)); cracks(g, R.cx, R.cy, u * .4, 7, 50, 5, true); });
        continue;
      }
      if (t >= R.m.act) { // the six fly home into one
        const u = (t - R.m.act) / .2; if (u < 1) for (let i = 0; i < 6; i++) { const [, [bx, by]] = road6(R, i), e = u * u, x = bx + (R.x - bx) * e, y = by + (R.y - by) * e; add(y, () => rider(g, R, x, y, R.x - bx, i, now, 1, FIRE[i % 2 ? 1 : 2], .7 * (1 - u))); }
        continue;
      }
      // the ground under it: the ring, and streaks tearing round it
      add(R.cy - 200, () => {
        flat(g, R.cx, R.cy, SIX.radius, FIRE[2], 3, floor(now / 30)); flat(g, R.cx, R.cy, SIX.radius * .93, FIRE[4], 5, floor(now / 45));
        const spin = now / 90, fast = clamp((t - SIX.split) / .4, 0, 1);
        for (let j = 0; j < 46; j++) { const b = spin * (1 + (j % 3) * .25) + j * 2.39996, r = SIX.radius * (.72 + rnd(j) * .5), len = .25 + fast * .5 * rnd(j + 4); needle(g, R.cx + cos(b) * r, R.cy + sin(b) * r * SIX.squash, R.cx + cos(b + len) * r, R.cy + sin(b + len) * r * SIX.squash, 3 + fast * 3, FIRE[j % 3], .85); }
        cracks(g, R.cx, R.cy, .4 + fast * .8, 17, 170, 5, true);
      });
      const still = t >= TITAN;
      // the last cut: all six as one, three times the size, straight across the whole screen
      const tu = (t - TITAN) / SIX.titan;
      if (tu >= 0) {
        const k = cos(p.face) < 0 ? -1 : 1, ground = R.cy + 50, x0 = R.cx - k * 520, x = R.cx - k * 520 + k * 1040 * clamp(tu, 0, 1), up = 34 * SIX.giant;
        const big = (gx, tint, alpha) => { g.save(); g.translate(gx, ground); g.scale(SIX.giant, SIX.giant); g.translate(-gx, -ground); rider(g, R, gx, ground, k, 0, now, 1, tint, alpha); g.restore(); };
        add(ground + 260, () => {
          const w = tu < 1 ? 74 : 74 * (1 - clamp((t - TITAN - SIX.titan) / SIX.hold, 0, 1) * .8);
          blade(g, x0 - k * 60, ground - up, x + k * 70, ground - up, w, .75);
          if (tu >= 1) return;
          for (let j = 0; j < 26; j++) { const off = (rnd(j * 5) - .5) * 250, len = 120 + rnd(j) * 220, lx = x - k * (40 + rnd(j + floor(now / 30)) * 260); needle(g, lx - k * len, ground - up + off, lx, ground - up + off, 7, j % 3 ? FIRE[0] : FIRE[1], .85); }
          for (let j = 3; j >= 1; j--) big(x - k * j * 100, FIRE[min(4, j + 1)], .6 - j * .12);
          big(x); burst(g, x + k * 90, ground - up, 15, 12, 74, 14, floor(now / 30), FIRE[0]);
          for (const side of [-1, 1]) spray(g, x - k * 60, ground + side * 8, floor(now / 40) % 5, 20, 10, 12, floor(now / 40), [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.6);
        });
      }
      let done = 0;
      for (let i = 0; i < SIX.crossings; i++) {
        const [[ax, ay], [bx, by]] = road6(R, i), L = hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / L, uy = (by - ay) / L, k = (t - LAUNCH[i]) / SIX.run;
        if (t < SIX.split) { // fanning out from the one
          if (i > 5) break;
          const u = 1 - (1 - t / SIX.split) ** 3, x = R.x + (ax - R.x) * u, y = R.y + (ay - R.y) * u;
          add(y - 1, () => { needle(g, R.x, R.y - h, x, y - h, 9 * (1 - u) + 3, FIRE[1], .85); for (let j = 2; j >= 1; j--) rider(g, R, x - (ax - R.x) * .16 * j * (1 - u), y - (ay - R.y) * .16 * j * (1 - u), ax - R.x, i, now, 1, FIRE[j + 1], .6 - j * .15); rider(g, R, x, y, ax - R.x, i, now, 1); });
          continue;
        }
        if (k < 0) { if (i < 6) add(ay, () => { rider(g, R, ax, ay, bx - ax, i, now, 0); burst(g, ax, ay - h, 8, 10 + rnd(i + floor(now / 40)) * 8, 16, 4, i + floor(now / 40), FIRE[0]); }); continue; }
        done++;
        const v = clamp(k, 0, 1), x = ax + (bx - ax) * v, y = ay + (by - ay) * v, age = t - LAUNCH[i];
        // the edge's road: wide as it is made, then a hard hairline that flickers until it all opens
        add(R.cy - 150, () => { if (age < .14) blade(g, ax, ay - h, x, y - h, 24 * (1 - clamp((age - .06) / .08, 0, 1) * .7), .7); else if (still || (floor(now / 45) + i) % 4) hair(g, ax, ay - h, bx, by - h); else blade(g, ax, ay - h, bx, by - h, 9, .5); });
        if (k < 1) add(y, () => {
          for (let j = 4; j >= 1; j--) { const w = v - j * .14; if (w > 0) rider(g, R, ax + (bx - ax) * w, ay + (by - ay) * w, bx - ax, i, now, 1, FIRE[min(4, j)], .8 - j * .14); }
          rider(g, R, x, y, bx - ax, i, now, 1);
          for (let j = 0; j < 7; j++) { const off = (rnd(i * 7 + j) - .5) * 80, len = 60 + rnd(j + i) * 130; needle(g, x - ux * len - uy * off, y - h - uy * len + ux * off, x - uy * off, y - h + ux * off, 4, j % 2 ? FIRE[0] : FIRE[1], .85); }
          burst(g, x + ux * 22, y - h + uy * 22, 7, 4, 16, 6, i + floor(now / 30), FIRE[0]); // the bow of air in front
        });
        else if (still && i >= SIX.crossings - 6) add(by, () => rider(g, R, bx, by, bx - ax, i, now, 0));
        // leaving: a ring snaps out and the ground is thrown up. Arriving: sparks
        if (age < .18) add(ay + 2, () => { const q = age / .18; flat(g, ax, ay, 8 + q * 42, q < .4 ? FIRE[0] : FIRE[2], q > .5 ? 3 : 0, i); burst(g, ax, ay - 14, 11, 8 + q * 30, 34 * (1 - q), 8 * (1 - q), i + 3, q < .4 ? FIRE[0] : FIRE[2]); spray(g, ax, ay - 4, floor(q * 7), 10, 6, 7, i + 2, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.6); });
        if (k >= .9 && age < .22) add(by + 2, () => { const q = (age - SIX.run) / .16; burst(g, bx, by - h, 9, 4 + q * 34, 28 * (1 - q), 7 * (1 - q), i + 9, q < .4 ? FIRE[0] : FIRE[2]); });
      }
      // where the roads meet: a knot of crackling light that grows with every one
      if (done) add(R.cy - 140, () => {
        const grow = done / SIX.crossings, seed = floor(now / 40), r = 16 + grow * 50;
        burst(g, R.cx, R.cy - h, 13, r * .2, r, 7 + grow * 6, seed, FIRE[2]); burst(g, R.cx, R.cy - h, 9, 2, r * .7, 5 + grow * 4, seed + 50, FIRE[0]);
        for (let j = 0; j < 4 + grow * 6; j++) { let px = R.cx, py = R.cy - h; const b = rnd(seed + j * 3) * PI * 2; for (let n = 1; n <= 4; n++) { const d = n * (10 + grow * 20), qx = R.cx + cos(b) * d + (rnd(seed + j * 7 + n) - .5) * 30, qy = R.cy - h + sin(b) * d * SIX.squash + (rnd(seed + j + n * 5) - .5) * 24; needle(g, px, py, qx, qy, 4, j % 2 ? FIRE[0] : FIRE[1]); px = qx; py = qy; } }
      });
    }
    for (let i = NOVAS.length - 1; i >= 0; i--) if (now - NOVAS[i].t0 > 700 || now < NOVAS[i].t0) NOVAS.splice(i, 1);
    for (const q of NOVAS) add(q.y + 420, () => nova(g, q, now));
  }
  // the end of it: a pillar stands up where the roads met, rings run out, and splinters are thrown past the edge of the screen
  function nova(g, q, now) {
    const k = (now - q.t0 - 110) / 560; if (k < 0 || k >= 1) return;
    const thin = 1 - k, up = 380 * min(1, k * 6);
    for (const [w, col] of [[150, FIRE[3]], [104, FIRE[2]], [62, FIRE[1]], [28, FIRE[0]]]) needle(g, q.x, q.y + 14, q.x, q.y - up, w * thin * thin, col, .12);
    for (let i = 0; i < 3; i++) { const u = k * 1.5 - i * .14; if (u > 0 && u < 1) { flat(g, q.x, q.y, 24 + u * 470, u < .3 ? FIRE[0] : u < .6 ? FIRE[2] : FIRE[3], u > .6 ? 3 : 0, i); flat(g, q.x, q.y, 16 + u * 440, FIRE[4], 4, i + 2); } }
    for (let i = 0; i < 60; i++) { const b = rnd(i + 3) * PI * 2, d = 20 + k * (340 + 320 * rnd(i + 9)), l = (30 + 80 * rnd(i)) * thin; needle(g, q.x + cos(b) * d, q.y - 30 + sin(b) * d * .7, q.x + cos(b) * (d + l), q.y - 30 + sin(b) * (d + l) * .7, 7 * thin + 1, i % 3 ? FIRE[0] : FIRE[2], .7); }
  }
  // over the whole screen while they ride: everything rushing in at the middle of it, and two white blinks as it speeds up
  function rush(g, now, W) {
    for (const [p, R] of SPLITS) {
      const t = p.t - R.m.wu; if (t < LAND || t >= LAND + SPLIT.storm || hypot(R.x - W.player.x, R.y - W.player.y) > 560) continue;
      const [cx, cy] = W.camera(), mx = cx + 320, my = cy + 180, seed = floor(now / 35), fast = (t - LAND) / SPLIT.storm;
      for (let i = 0; i < 20 + fast * 40; i++) { const b = rnd(seed * 3 + i) * PI * 2, near = 270 - fast * 130 * rnd(seed + i * 5); needle(g, mx + cos(b) * 390, my + sin(b) * 234, mx + cos(b) * near, my + sin(b) * near * .6, 3 + 4 * rnd(i + seed), i % 4 ? FIRE[0] : FIRE[2], .2); }
      for (const n of [18, 34, 46]) if (t >= stormAt(n) && t < stormAt(n) + .03) { const was = g.globalAlpha; g.globalAlpha = was * .55; g.fillStyle = '#f1f7f4'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was; }
    }
    for (const [p, R] of SIXES) {
      const t = p.t - R.m.wu; if (t < SIX.split || t >= TITAN + SIX.titan || hypot(R.cx - W.player.x, R.cy - W.player.y) > 560) continue;
      const [cx, cy] = W.camera(), mx = cx + 320, my = cy + 180, seed = floor(now / 35), fast = clamp((t - SIX.split) / .35, 0, 1);
      for (let i = 0; i < 46; i++) { const b = rnd(seed * 3 + i) * PI * 2, far = 390, near = 250 - fast * 90 * rnd(seed + i * 5); needle(g, mx + cos(b) * far, my + sin(b) * far * .6, mx + cos(b) * near, my + sin(b) * near * .6, 3 + 4 * rnd(i + seed), i % 4 ? FIRE[0] : FIRE[2], .2); }
      for (const n of [8, 16]) if (t >= LAUNCH[n] && t < LAUNCH[n] + .035) { const was = g.globalAlpha; g.globalAlpha = was * .6; g.fillStyle = '#f1f7f4'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was; }
    }
  }

  // ---------- World Split in pictures ----------
  const SPLITS = new Map();
  const ease = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;
  // how high the horse is, and how far the world stands open, at t seconds after the leap
  const height = (t) => (t < 0 ? 0 : t < SPLIT.rise ? SPLIT.high * ease(t / SPLIT.rise) : t < LAND - SPLIT.fall ? SPLIT.high + sin((t - SPLIT.rise) * 3) * 4 : SPLIT.high * (1 - clamp((t - LAND + SPLIT.fall) / SPLIT.fall, 0, 1) ** 2));
  const gape = (t) => (t < SWING || t >= LAND ? 0 : t < LAND - SPLIT.fall ? 9 * ease((t - SWING) / .09) + 3 * (t - SWING) / SPLIT.apart : 12 * (1 - clamp((t - LAND + SPLIT.fall) / SPLIT.fall, 0, 1) ** 3));
  // the storm's cuts: the same on every screen, from their number and where the rider came down
  function stormCut(R, k) { const x = R.x + (rnd(k * 3 + 1) - .5) * 540, y = R.y - 20 + (rnd(k * 5 + 2) - .5) * 270, a = rnd(k * 7 + 3) * PI, L = 70 + rnd(k * 11 + 4) * 230; return [x - cos(a) * L, y - sin(a) * L, x + cos(a) * L, y + sin(a) * L]; }
  function sundering(p, m, s, o, now, W) {
    let R = SPLITS.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) SPLITS.set(p, R = { m, t0: now - p.t * 1000, x0: p.x, y0: p.y, a: p.face, cut: new Set(), ghosts: [], landed: 0 });
    R.t = p.t; R.seen = now; R.x = p.x; R.y = p.y; R.s = { ...s }; R.o = { ...o };
    if (p.t < m.wu) { R.x0 = p.x; R.y0 = p.y; R.a = p.face; return false; }
    const t = p.t - m.wu;
    // where the world will part: a little ahead of where the leap began, the same on every screen
    R.cx = R.x0 + cos(R.a) * SPLIT.ahead; R.cy = R.y0 + sin(R.a) * SPLIT.ahead - 20; R.ang = cos(R.a) < 0 ? -SPLIT.tilt : SPLIT.tilt;
    if (t >= SWING && t < m.act) for (const e of W.enemies()) {
      if (!e.alive || R.cut.has(e) || !onScreen(p.x, p.y, e)) continue;
      R.cut.add(e); CUTS.push({ e, x: e.x, y: e.y, t0: now, t1: now + (m.act - t) * 1000, seed: floor(now + e.x) % 89, ang: R.ang + (R.cut.size % 2 ? PI / 2 : -.6), size: .85, p, m });
    }
    if (t >= m.act && !R.boom) {
      const segs = []; for (let k = 0; k < SPLIT.cuts; k++) segs.push(stormCut(R, k));
      const main = []; for (const q of segs) { const a = atan2(q[3] - q[1], q[2] - q[0]); if (main.every((o) => abs(sin(a - atan2(o[3] - o[1], o[2] - o[0]))) > .6)) main.push(q); if (main.length > 2) break; }
      BOOMS.push(R.boom = { x: p.x, y: p.y, segs, main, t0: now }); NOVAS.push({ x: p.x, y: p.y, t0: now - 110 });
    }
    return t < m.act;
  }
  function splitRider(g, R, x, y, now, tint, alpha, t) {
    const k = cos(R.a) < 0 ? -1 : 1, still = t > SPLIT.rise && t < LAND - SPLIT.fall, down = t >= LAND;
    mounted(g, R.s, { ...R.o, dir: k > 0 ? 1 : 3 }, x, y, k, still || down ? .18 : (now / 200) % 1, down ? 0 : 1, now, tint, alpha);
  }
  function splitThings(add, g, now) {
    for (const [p, R] of SPLITS) {
      if (p.state !== 'attack' || p.move !== R.m || now - R.seen > 200) { SPLITS.delete(p); continue; }
      const t = p.t - R.m.wu;
      if (t < 0) { // gathering: the ground breaks under him and its pieces lift
        const u = clamp(p.t / R.m.wu, 0, 1);
        add(R.y - 3, () => { cracks(g, R.x, R.y, u * .9, 15, 90, 9, true); flat(g, R.x, R.y, 90 * (1 - (u * 3) % 1) + 8, FIRE[2], 3, floor(now / 50)); });
        add(R.y + 3, () => { for (let i = 0; i < 26; i++) { const q = (u * 2.2 + rnd(i)) % 1, x = R.x + (rnd(i + 3) - .5) * 130, y = R.y + (rnd(i + 5) - .5) * 40 - q * q * 90; dot(g, x, y, q < .5 ? 4 : 2, i % 3 ? EARTH[1] : FIRE[1]); needle(g, x, y + 16, x, y, 3, FIRE[2], .8); } burst(g, R.x, R.y - 24, 14, 84 * (1 - (u * 2.6) % 1) + 8, 30, 5, floor(u * 8), FIRE[0]); });
        continue;
      }
      if (t >= R.m.act) continue;
      const h = height(t), x = p.x, y = p.y;
      add(y - 2, () => { const w = 30 - h * .1; for (let j = -w * .4; j <= w * .4; j += 2) { const half = w * sqrt(max(0, 1 - (j / (w * .4)) ** 2)); dot(g, x - half, y + j, ev(half * 2), 'rgba(18,12,24,.45)', 2); } });
      if (t < .3) add(R.y0 - 1, () => { const q = t / .3; for (let i = 0; i < 2; i++) flat(g, R.x0, R.y0, 14 + q * (130 - i * 40), q < .4 ? FIRE[0] : FIRE[2], q > .5 ? 3 : 0, i); spray(g, R.x0, R.y0 - 4, floor(q * 7), 30, 10, 11, 7, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.6); burst(g, R.x0, R.y0, 17, 14 + q * 70, 60 * (1 - q), 12 * (1 - q), 4, FIRE[0]); });
      if (t >= LAND) { // down, and the storm
        if (t - LAND < .26) add(R.y - 1, () => { const q = (t - LAND) / .26; for (let i = 0; i < 2; i++) flat(g, x, y, 16 + q * (210 - i * 60), q < .4 ? FIRE[0] : FIRE[2], q > .5 ? 3 : 0, i); burst(g, x, y, 17, 14 + q * 90, 60 * (1 - q), 12 * (1 - q), 8, FIRE[0]); spray(g, x, y - 4, floor(q * 7), 30, 10, 12, 3, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.6); });
        add(y + 320, () => {
          for (let k = 0; k < SPLIT.cuts; k++) {
            const age = t - stormAt(k); if (age < 0) break;
            const [x0, y0, x1, y1] = stormCut(R, k), grow = clamp(age / .035, 0, 1), flip = k % 2, ax = flip ? x1 : x0, ay = flip ? y1 : y0, bx = flip ? x0 : x1, by = flip ? y0 : y1;
            if (age < .13) { blade(g, ax, ay, ax + (bx - ax) * grow, ay + (by - ay) * grow, 30 * (1 - clamp((age - .05) / .08, 0, 1) * .65), .65); burst(g, (x0 + x1) / 2, (y0 + y1) / 2, 9, 6 + age * 320, 30 * (1 - age / .13), 7 * (1 - age / .14), k, age < .06 ? FIRE[0] : FIRE[2]); }
            else hair(g, x0, y0, x1, y1);
          }
        });
      }
      add(y + 300, () => {
        if (t < SPLIT.rise || (t > LAND - SPLIT.fall && t < LAND)) { // torn air above or below, and the shapes left behind
          const up = t < SPLIT.rise ? 1 : -1;
          for (let j = 0; j < 12; j++) { const dx = (rnd(j * 3) - .5) * 90, len = 50 + rnd(j + floor(now / 40)) * 110; needle(g, x + dx, y - h + up * (len + 10), x + dx, y - h + up * 4, 5, j % 2 ? FIRE[0] : FIRE[1], .85); }
          for (let j = 3; j >= 1; j--) splitRider(g, R, x - cos(R.a) * j * 9, y - height(t - j * .045), now, FIRE[min(4, j + 1)], .65 - j * .14, t);
        }
        if (t > SPLIT.rise && t < SWING) { // the stillness: light drawn into the raised hand, and a hair line finds its way across the world
          const u = (t - SPLIT.rise) / SPLIT.hang;
          burst(g, x, y - h - 40, 16, 10 + 90 * (1 - (u * 3) % 1), 34, 5, floor(u * 12), FIRE[u > .6 ? 0 : 2]);
          const c = cos(R.ang), sn = sin(R.ang), L = 460 * ease((u - .35) / .5); if (L > 4) hair(g, R.cx - c * L, R.cy - sn * L, R.cx + c * L, R.cy + sn * L);
        }
        splitRider(g, R, x, y - h, now, undefined, undefined, t);
      });
    }
  }
  // the world itself, cut in two: both halves of the picture draw apart and slide along the cut, and there is nothing behind it but the dead's fire
  function sunder(g, now, W) {
    for (const [p, R] of SPLITS) {
      const t = p.t - R.m.wu; if (t >= SWING && !R.swung) R.swung = now;
      // the parting goes by the clock, so it flies open even while the blow holds everything still
      const gap = t >= SWING && t < LAND - SPLIT.fall ? 9 * ease((now - R.swung) / 120) + 3 * (t - SWING) / SPLIT.apart : gape(t); if (gap < 1 || hypot(R.cx - W.player.x, R.cy - W.player.y) > 700) continue;
      const m = g.getTransform(), C = g.canvas; if (!SHEET) SHEET = document.createElement('canvas');
      if (SHEET.width !== C.width || SHEET.height !== C.height) { SHEET.width = C.width; SHEET.height = C.height; }
      const S = SHEET.getContext('2d'); S.clearRect(0, 0, C.width, C.height); S.drawImage(C, 0, 0);
      const c = cos(R.ang), sn = sin(R.ang), nx = -sn, ny = c, [cx, cy] = W.camera(), seed = floor(now / 40);
      g.fillStyle = '#0a0812'; g.fillRect(cx - 40, cy - 40, 720, 440);
      // inside the gap: nothing but one clean line of light
      needle(g, R.cx - c * 520, R.cy - sn * 520, R.cx + c * 520, R.cy + sn * 520, gap * .5, FIRE[2]); needle(g, R.cx - c * 460, R.cy - sn * 460, R.cx + c * 460, R.cy + sn * 460, gap * .22, FIRE[0]);
      const scale = m.a, slide = min(1, gap / 10) * 14;
      const px = m.a * R.cx + m.c * R.cy + m.e, py = m.b * R.cx + m.d * R.cy + m.f, far = 3 * (C.width + C.height);
      for (const side of [-1, 1]) {
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
        g.translate(round((nx * gap + c * slide) * side * scale), round((ny * gap + sn * slide) * side * scale));
        g.beginPath(); g.moveTo(px - c * far, py - sn * far); g.lineTo(px + c * far, py + sn * far); g.lineTo(px + c * far + nx * side * far, py + sn * far + ny * side * far); g.lineTo(px - c * far + nx * side * far, py - sn * far + ny * side * far); g.closePath(); g.clip();
        g.drawImage(SHEET, 0, 0); g.restore();
        // a clean bright edge on each half
        const ex = R.cx + (nx * gap + c * slide) * side, ey = R.cy + (ny * gap + sn * slide) * side;
        needle(g, ex - c * 560, ey - sn * 560, ex + c * 560, ey + sn * 560, 3, FIRE[0]);
      }
      // the swing itself, one arc the size of the screen, over both halves
      const q = (now - R.swung) / 300;
      if (q < 1) {
        const k = cos(R.a) < 0 ? -1 : 1, thin = 1 - clamp((q - .45) / .55, 0, 1), to = min(1, .35 + q * 4), x = R.x, cy2 = R.y - height(t) - 20;
        for (const [Rr, T, col] of [[190, 24, FIRE[2]], [187, 12, FIRE[0]]]) {
          const out = [], inn = [];
          for (let i = 0; i <= 22; i++) { const u = i / 22 * to, b = -2.3 + u * 3.6, w = T * thin * sin(PI * clamp(i / 22, .02, .98)); out.push([x + k * cos(b) * Rr, cy2 + sin(b) * Rr * .8]); inn.push([x + k * cos(b) * (Rr - w), cy2 + sin(b) * (Rr - w) * .8]); }
          poly(g, out.concat(inn.reverse()), col);
        }
      }
      // the first instant of it is bare white
      if (now - R.swung < 60) { const was = g.globalAlpha; g.globalAlpha = was * .7; g.fillStyle = '#f1f7f4'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was; }
    }
  }

  // ---------- G, the half-horse: the pirate from the waist up on the bones of the dead horse ----------
  const HYB = { speed: 1.3, jump: 230, fall: 620, back: 34, waist: 11, ahead: 13, cool: .5 };
  // feet of the horse at (x, y), looking to the side `k`; `ph` = where it is in its stride, `go` = 0 standing, 1 running
  function steed(g, x, y, k, ph, go, now, tint) {
    const col = tint ? { o: tint, d: tint, m: tint, l: tint } : BONE, far = tint ? col : FAR, B = HYB.back;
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
    // four ribs with clear gaps between them, then the backbone over them
    for (let i = 0; i < 4; i++) {
      const [rx, ry] = spine(.2 + i * .18), len = 15 - abs(i - 1.5) * 2, at = (u) => [rx + k * (sin(u * PI) * 4 - u * 3), ry + u * len];
      let [ax, ay] = at(0); const pts = [[ax, ay]]; for (let j = 1; j <= 4; j++) pts.push(at(j / 4));
      for (const [r, c] of [[2, col.o], [1, col.m]]) for (let j = 0; j < 4; j++) bar(g, ...pts[j], ...pts[j + 1], r, r, c);
    }
    for (let i = 0; i <= 8; i++) { const [vx, vy] = spine(i / 8); knob(vx, vy, col); }
    for (const [hx, r] of [[-25, 6], [11, 5]]) { disc(g, X(hx), top + 4, r, col.o); disc(g, X(hx), top + 4, r - 2, col.m); disc(g, X(hx) + 1, top + 5, 1, col.o); }
    leg(-27, .5, col); leg(10, 0, col);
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
    burst(g, x, y, 9, 4 + k * 60, 26 * (1 - k), 6 * (1 - k), 11, '#dd2f28');
  }
  // on horseback Z, X and C are the swordsman's: the same three keys, other moves
  let ON_FOOT = null, MOUNTED = null;
  function saddle(p) { const M = window.COMBAT.FRUITS.bakotsu.moves; M[0] = p.bkH ? MOUNTED[0] : ON_FOOT[0]; M[1] = p.bkH ? MOUNTED[1] : ON_FOOT[1]; M[2] = p.bkH ? MOUNTED[2] : ON_FOOT[2]; }
  function gear(p, W) {
    if (p.state !== 'move' || p.z > .5 || performance.now() - (p.bkHT || 0) < HYB.cool * 1000) return true;
    // G: two legs, then the horse; G again wakes it (full mastery, and rested), and G once more goes back to two legs
    if (p.bkH && !(p.awake > 0) && !(p.awakeCd > 0) && W.mastery() >= maxMastery()) { p.bkHT = performance.now(); wake(p, W); return true; }
    if (p.awake > 0) unwake(p);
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
    if (!(me ? p.awake > 0 : p.fk && p.fk[5])) q.woke = 0;
    if (h !== q.h) { q.h = h; if (SHIFTS.length < 8) SHIFTS.push({ p, t0: now }); }
    const seat = h && p.state !== 'dead' && !p.swim ? { k: q.k, ph: q.ph, go: q.run < .02 ? 0 : min(1, q.run), now } : null;
    if (p.state === 'attack' && p.move && clip === 'cast:bakowz') stormSeen(p, p.move, now, W);
    const quaking = p.state === 'attack' && p.move && clip === 'cast:bakowx'; if (quaking) quakeSeen(p, p.move, now);
    const isling = p.state === 'attack' && p.move && clip === 'cast:bakowc'; if (isling) isleSeen(p, p.move, now, W);
    if (blows(ctx, p, s, seat ? { ...o, dir: seat.k > 0 ? 1 : 3, bkH: seat } : o, fx, clip, now, S, W, seat)) return true;
    if (!seat) return false;
    const y = p.y - ((fx && fx.lift) || 0) - (quaking ? ev(rear(p.t, p.move.wu)) : isling ? ev(rear(p.t * QUAKE.stamp / p.move.wu < QUAKE.stamp ? p.t * .55 : 9, .55) * 1.4) : 0), awake = me ? p.awake > 0 : !!(p.fk && p.fk[5]);
    if (awake) { // awakened: ghost fire pours off the horse
      // it bursts up as he wakes, then burns steadily; at a run it lies back
      if (!q.woke) q.woke = now; const flare = max(0, 1 - (now - q.woke) / 800);
      blaze(ctx, p.x - seat.k * 4, y - 2, seat.k, 42 + flare * 18, 96 + flare * 70, .3 + seat.go * .9, now, 3);
      if (seat.go > 0) mounted(ctx, s, { ...o, dir: seat.k > 0 ? 1 : 3 }, p.x - seat.k * 22, y, seat.k, seat.ph, seat.go, now, FIRE[3], .4);
    }
    mounted(ctx, s, { ...o, dir: seat.k > 0 ? 1 : 3 }, p.x, y, seat.k, seat.ph, seat.go, now);
    if (awake) blaze(ctx, p.x + seat.k * 4, y + 4, seat.k, 28, 12, .2 + seat.go * .8, now, 41); // and round the hooves, in front
    if (clip === 'cast:bakohz' && p.state === 'attack' && p.move) click(ctx, p, p.move, seat.k, y - HYB.back - seat.go * abs(sin(seat.ph * PI * 2)) * 3 + 1);
    return true;
  }
  function blows(ctx, p, s, o, fx, clip, now, S, W, seat) {
    const me = p === W.player, on = p.fruit === 'bakotsu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakoz') { grave(p, m, s, o, fx, now, me, W); return false; }
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakoc') return reaping(p, m, s, o, now, W);
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakox') { ride(p, m, s, o, fx, now, me, W); return false; }
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakohz') { charging(p, m, s, o, now, W); return false; }
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakohx') return sixing(p, m, s, o, now, W);
    if (p.fruit === 'bakotsu' && p.state === 'attack' && m && clip === 'cast:bakohc') return sundering(p, m, s, o, now, W);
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
  function things(add, g, now, W) {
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
    quakeThings(add, g, now);
    isleThings(add, g, now, W);
    for (const q of SHIFTS) add(q.p.y + 90, () => shift(g, q, now));
    for (let i = HOOVES.length - 1; i >= 0; i--) if (now - HOOVES[i].t0 > 360 || now < HOOVES[i].t0) HOOVES.splice(i, 1);
    for (const q of HOOVES) add(q.y - 1, () => hooves(g, q, now));
    for (let i = SNAPS.length - 1; i >= 0; i--) if (now - SNAPS[i].t0 > 300 || now < SNAPS[i].t0) SNAPS.splice(i, 1);
    for (const q of SNAPS) add(q.t.y + 140, () => snap(g, q, now));
    graveThings(add, g, now);
  }
  const clear = () => { BLOWS.length = 0; MARKS.length = 0; PENDING.length = 0; RUNS.clear(); TRAILS.length = 0; RIDES.clear(); PATHS.length = 0; REAPS.clear(); BOOMS.length = 0; CHARGES.clear(); WAKE.length = 0; DRAWS.length = 0; SNAPS.length = 0; HOOVES.length = 0; SHIFTS.length = 0; CUTS.length = 0; STORMS.length = 0; QUAKES.length = 0; ISLES.length = 0; SIXES.clear(); SPLITS.clear(); NOVAS.length = 0; };
  const reset = (p) => { p.awake = p.awakeCd = 0; solid(p); if (p.bkH || p.bkZv != null) { p.bkH = 0; p.bkZv = null; p.z = p.zv = 0; saddle(p); } RUNS.delete(p); RIDES.delete(p); REAPS.delete(p); for (let i = PENDING.length - 1; i >= 0; i--) if (PENDING[i].p === p) PENDING.splice(i, 1); };

  K.add({
    hudKey: (p) => `${p.bkH | 0}.${ceil(p.awake || 0)}.${ceil(p.awakeCd || 0)}`,
    hud: (p, F, W) => (W.mastery() < maxMastery() && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${ceil(p.awakeCd)}s` : p.bkH ? 'Form key: Awakening' : 'Form key twice: Awakening'}</small>`),
    id: 'bakotsu',
    fruit: {
      name: 'Uma Uma no Mi, Model: Bakotsu', type: 'Mythical Zoan', rarity: 'legendary', color: '#e6dcc2', dark: '#4a3a4e', role: 'Speed and a killing cold',
      moves: [K.move('Grave Cut', 'You go past one enemy faster than it can see, with the speed of the dead horse. A beat later the cut opens and the cold stops them where they stand.', 'bakoz', 230, [.34, .16, .42], 24, 70, 8, { parts: 'bakocut', short: 'Grave Cut', icon: 'bako_cut', knock: 30, radius: 0 }),
        K.move('Bone Gallop', 'You gallop from one enemy to the next, cutting each as you pass. Nothing seems to happen. Then every cut opens at once and the cold takes them all.', 'bakox', 260, [.4, .11, .5], 32, 100, 13, { parts: 'bakogallop', short: 'Gallop', icon: 'bako_gallop', knock: 30, radius: 0 }),
        K.move('Thousand Graves', 'You flash across the whole ground ahead, cutting. Then you are back, the blade goes home, and at the click every cut opens at once and freezes.', 'bakoc', 480, [.6, +(REAP.dashes * REAP.dash + REAP.wind).toFixed(2), .7], 46, 140, 22, { parts: 'bakoreap', short: 'Graves', icon: 'bako_graves', knock: 90, radius: 0 })], passive: 'After a second of running you move 15% faster. Enemies your cold has frozen take 15% more damage. The fourth blow of a combo freezes. G: the lower half of you becomes the dead horse, faster, with a higher leap.', desc: 'A pale, ridged fruit as cold as a grave. It smells of old ash.',
    },
    icons: { bako_graves: ['.......ss', '.s....sSs', '..s..sSs.', '...ssSs..', '...sSs...', '..sSsss..', '.sSs...s.', 'sSs......', 'ss.......'], bako_gallop: ['.ss......', 's..s.....', 's..s.....', '....ss...', '...s..s..', '...s..s..', '......ss.', '.....s..s', '.....s..s'], bako_cut: ['........s', '.......ss', '......sS.', '.....sSs.', 's...sSs..', '.s.sSs...', '..sSs....', '.sSs.s...', 'ss....s..'], fruit_bakotsu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    status: { bako_chill: { max: CHILL, draw: chilled }, bako_freeze: { hold: true, max: FREEZE, tint: 'rgba(214,224,226,.55)', draw: (g, e, now, m) => frozen(g, e, now, m, FREEZE) }, bako_grave: { hold: true, max: CUT.hold, tint: 'rgba(214,224,226,.55)', draw: (g, e, now, m) => frozen(g, e, now, m, CUT.hold) } },
    zoom, casts, attack, veto, hit, deal, stat, gear, dodge, air, body, things, cast, tick, world, run: { 'cast:bakoz': cut, 'cast:bakox': gait, 'cast:bakoc': reap, 'cast:bakohz': pass, 'cast:bakohx': sixfold, 'cast:bakohc': sunderRun, 'cast:bakowz': storm, 'cast:bakowx': quake, 'cast:bakowc': isle }, pack: (p) => [p.bkN | 0, p.bkX | 0, p.bkY | 0, p.bkS | 0, p.bkH | 0, p.awake > 0 ? 1 : 0], under: (g, now, W) => { dim(g, now, W); night(g, now, W); gloom(g, now, W); quakeGround(g, now, W); }, over: (g, now, W) => { sunder(g, now, W); rush(g, now, W); drawFlash(g, now, W); impact(g, now, W); shatter(g, now, W); storming(g, now, W); quakeOver(g, now, W); isleOver(g, now, W); }, reset, leave: clear,
    style: 'Grave Hooves',
    _: { BLOWS, MARKS, PENDING, CUTS, TRAILS, BOOMS, REAP, PACE, HOOVES, SNAPS, HYB, PASS, SIX, SPLIT },
  });
  ON_FOOT = window.COMBAT.FRUITS.bakotsu.moves.slice();
  MOUNTED = [K.move('Passing Slash', 'One drawn stroke as you flash straight through. As your hand comes home it clicks, every cut along the way opens and the cold stops them.', 'bakohz', 230, [.55, .26, .85], 24, 70, 8, { parts: 'bakocut', short: 'Iai Pass', icon: 'bako_cut', knock: 30, radius: 0 }),
    K.move('Six Riders', 'You come apart into six riders who ring your enemy and cross through one after another. Then the ground holds still, and everything cut there opens at once.', 'bakohx', 260, [.4, sixAct, .45], 32, 100, 13, { parts: 'bakogallop', short: 'Six Riders', icon: 'bako_gallop', knock: 60, radius: 0 }),
    K.move('World Split', 'The horse leaps and one stroke parts the world. As the hooves land a storm of cuts fills the screen, and they all open at once.', 'bakohc', 480, [.55, splitAct, .55], 46, 140, 22, { parts: 'bakoreap', short: 'World Split', icon: 'bako_graves', knock: 90, radius: 0 })];
  // awakened: the same three keys. Z, X and C are all their own
  window.COMBAT.FRUITS.bakotsu.awake = [K.move('Storm of Cuts', 'You flash straight through. Behind you cut after cut opens, faster and faster, then one great slash along the whole way and they all take at once.', 'bakowz', 420, [.45, 1.3, .45], 32, 140, 14, { parts: 'bakocut', short: 'Cut Storm', icon: 'bako_cut', knock: 60, radius: 0 }),
    K.move('Hoof Quake', 'The horse rears and stamps. The ground splits all around you, ghost fire erupts along the splits, and after a second stamp it all goes up at once.', 'bakowx', 460, [.55, 1.4, .4], 38, 150, 16, { parts: 'bakogallop', short: 'Quake', icon: 'bako_gallop', knock: 80, radius: 0 }),
    K.move('Thousand Cuts', 'The horse comes down and the whole island is cut, faster and faster. A silence, two cuts from shore to shore, and everything parts at once.', 'bakowc', 780, [1, 2.6, .6], 60, 150, 60, { parts: 'bakoreap', short: '1000 Cuts', icon: 'bako_graves', knock: 60, radius: 0 })];
})();
