// Mare dei Sogni: the Ya Ya no Mi, an arrow fruit of our own (ya = arrow). Everything of this fruit goes in this file, through FRUITKIT.add: see docs/fruits/ya.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Snare Shaft), X (Turnabout), C (Thousand Fletchings) and the passives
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
    dart: { speed: 620, range: 160, half: 9, leg: 26, kick: .85, len: 26, fat: 1, pierce: false },
    bolt: { speed: 700, range: 220, half: 16, leg: 42, kick: .6, len: 56, fat: 2, pierce: true },
    loose: { speed: 660, range: 190, half: 11, leg: 34, kick: .7, len: 36, fat: 1.4, pierce: true },
    snare: { speed: 720, range: 230, half: 12, leg: 36, kick: .8, pierce: false },
  };
  // Z, Snare Shaft: an arrow that winds round whoever it reaches and squeezes three times. Shares of the move's damage; times in seconds for ordinary and strong enemies
  const SNARE = { first: .43, each: .19, weak: { hold: 1.6, at: [.4, .8, 1.2] }, strong: { hold: .9, at: [.22, .45, .7] } };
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
  // the darts of the two hands start a little to either side
  const side = (clip) => (clip === 'cast:yam2' ? -5 : clip === 'cast:yam4' ? 0 : 5);
  // an arrow does not fly straight: it leaves to one side, and at every corner turns toward the nearest enemy still ahead of it
  const TURN = 1.3, wrap = (a) => atan2(sin(a), cos(a));
  function prey(A, W) {
    let T = null, best = A.left + 40;
    for (const e of W.targets()) { const d = hypot(e.x - A.x, e.y - A.y); if (!A.hit.has(e) && d < best && abs(wrap(atan2(e.y - A.y, e.x - A.x) - A.home)) < 1.5) { best = d; T = e; } }
    return T;
  }
  function loose(p, kind, a, mv, W, clip, ghost) {
    const S = SHOT[kind], c = cos(a), s = sin(a), o = side(clip), way = clip === 'cast:yam2' ? -1 : 1;
    const A = { p, mv, W, kind, home: a, a, x: p.x + c * 14 - s * o, y: p.y + s * 10 + c * o * .6, left: S.range, gone: 0, hit: new Set(), ghost, born: performance.now() };
    const T = prey(A, W), near = T ? min(1, hypot(T.x - p.x, T.y - p.y) / 90) : 1;
    A.a = a + way * S.kick * near; A.leg = S.leg * (.4 + .6 * near); A.way = way; A.T = [[A.x, A.y]]; ARROWS.push(A); return A;
  }
  // a corner: toward the enemy if there is one, otherwise back and forth about the way it was sent
  function corner(A, W) {
    const S = SHOT[A.kind], T = prey(A, W); A.T.push([A.x, A.y]); A.way = -A.way; A.leg = S.leg;
    const want = T ? atan2(T.y - A.y, T.x - A.x) : A.home + A.way * S.kick * .6;
    A.a += clamp(wrap(want - A.a), -TURN, TURN);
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
    awakeTick(p, dt); if (p.yaBent > 0) p.yaBent = max(0, p.yaBent - dt);
    if (p.state !== 'attack' || !mv) return;
    if (mv.ya4 && !mv.loosed && p.t >= mv.wu) { mv.loosed = 1; loose(p, 'loose', aim(p, SHOT.loose.range, W), { ...mv, atk: mv.atk * LOOSE, knock: 60 }, W, mv.clip, false); twang(W, 'loose'); }
    // the thick shaft of the third blow is heard as it snaps out
    if (mv.clip === 'cast:yam3' && !mv.snap && p.t >= mv.wu) { mv.snap = 1; W.tone(130, .16, 'square', .07, -70); W.noise(.12, .08, 1100); }
  }
  function snare(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(300, mv.wu, 'sine', .05, 500); W.noise(mv.wu, .04, 3600); }
    if (p.t < mv.wu || mv.loosed) return;
    mv.loosed = 1; p.face = aim(p, SHOT.snare.range, W); loose(p, 'snare', p.face, mv, W, mv.clip, false); twang(W, 'bolt');
  }
  const SNARES = [];
  // the arrow has arrived: it stays on them and winds round
  function wind(A, e, W) {
    const strong = !!e.def && !e.def.weak, K = strong ? SNARE.strong : SNARE.weak, q = { p: A.p, e, mv: A.mv, ghost: A.ghost, T: A.T.slice(), a: A.a, hold: K.hold, at: K.at, n: 0, t: 0, t0: performance.now() };
    SNARES.push(q);
    if (A.ghost || A.p.state === 'dead') return;
    W.damage(e, { ...A.mv, atk: A.mv.atk * SNARE.first, knock: 0, ya: 'wind' }, A.a); W.freeze(.08); W.shake(4); W.noise(.3, .14, 2600); W.tone(200, .25, 'triangle', .1, -90);
  }
  function squeeze(q, W) {
    q.n++; q.beat = performance.now();
    if (q.ghost || !q.e.alive || q.p.state === 'dead') return;
    W.damage(q.e, { ...q.mv, atk: q.mv.atk * SNARE.each, knock: 0, stag: 4 }, q.a); const last = q.n === q.at.length;
    W.tone(last ? 90 : 150, .18, 'square', .09, -60); W.noise(.14, .12, last ? 900 : 1700); W.shake(last ? 7 : 3); W.freeze(last ? .1 : .04);
  }
  // X, Turnabout: a giant arrow swings round to the front and drives forward, shoving. While it stands, whatever comes from the front is turned away
  const TURNA = { from: 30, to: 130, half: 36, rise: .14, guard: .12, far: 70, back: .5 };
  // how far ahead its tip is, t seconds after it starts to drive
  const front = (t) => TURNA.from + (TURNA.to - TURNA.from) * (1 - (1 - clamp(t / TURNA.rise, 0, 1)) ** 2);
  const wrapped = (a) => atan2(sin(a), cos(a));
  function turnabout(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; p.hitSet = new Set(); W.tone(170, mv.wu, 'sine', .08, 380); W.noise(mv.wu, .07, 2400); }
    const t = p.t - mv.wu; if (t < 0 || t > mv.act) return;
    if (!mv.gone) { mv.gone = 1; W.tone(85, .4, 'square', .14, -45); W.noise(.35, .18, 800); W.tone(600, .18, 'triangle', .07, -350); W.shake(9); W.freeze(.07); }
    const f = front(t), c = cos(p.face), sn = sin(p.face);
    for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn, off = abs(dy * c - dx * sn);
      if (along < -e.r || along > f + e.r || off > TURNA.half + e.r) continue;
      p.hitSet.add(e); W.damage(e, mv, p.face); W.freeze(.08);
    }
  }
  const CLASHES = [], BENDS = [];
  // passives. Bent Flight: now and then something shot at you from far off bends away. Marked Prey: whoever your snare is wound round takes more from your next arrow
  const BENT = { cd: 8, far: 80 }, PREY = 1.15;
  function bent(e, p, W) {
    if (p.yaBent > 0 || p.invuln > 0 || p.state === 'dead' || !e || !Number.isFinite(e.x) || hypot(e.x - p.x, e.y - p.y) < BENT.far) return undefined;
    p.yaBent = BENT.cd; p.yaN = ((p.yaN | 0) + 1) % 1000; p.yaA = atan2(e.y - p.y, e.x - p.x); BENDS.push({ p, a: atan2(e.y - p.y, e.x - p.x), t0: performance.now() });
    W.floater(p.x, p.y - 62, 'BENT AWAY', '#ffffff', true); W.tone(800, .16, 'triangle', .06, 500); W.noise(.16, .1, 3400); return 'dodged';
  }
  const arrowBlow = (mv) => mv.parts !== 'yasnare' && (mv.ya4 || mv.fruit === 'ya' || /^cast:yam/.test(mv.clip || ''));
  function deal(t, mv) {
    if (!arrowBlow(mv)) return 1;
    const q = SNARES.find((S) => S.e === t && !S.spent); if (!q) return 1;
    q.spent = performance.now(); return PREY;
  }
  function hurt(e, dmg, poise, p, W) {
    const mv = p.move; if (p.state !== 'attack' || !mv || mv.parts !== 'yaturn' || p.t < TURNA.guard || p.t > mv.wu + mv.act || !e || !Number.isFinite(e.x)) return bent(e, p, W);
    const to = atan2(e.y - p.y, e.x - p.x); if (abs(wrapped(to - p.face)) > 1.2) return bent(e, p, W); // from the side or behind it gets through
    CLASHES.push({ x: p.x + cos(p.face) * 40, y: p.y + sin(p.face) * 30 - 18, t0: performance.now() });
    W.floater(p.x, p.y - 62, 'TURNED BACK', '#ffffff', true); W.tone(1000, .14, 'square', .08, 450); W.noise(.1, .12, 3600);
    // from far off it was a shot: it goes back where it came from, as an arrow
    if (hypot(e.x - p.x, e.y - p.y) > TURNA.far) loose(p, 'loose', to, { ...mv, atk: mv.atk * TURNA.back, knock: 40, stag: 20 }, W, mv.clip, false);
    p.invuln = max(p.invuln, .15); return 'dodged';
  }
  // C, Thousand Fletchings: arrows leave the feet for the sky, marks show where they will fall, a rain comes down and one great arrow lands last
  // seconds after they are loosed; shares of the move's damage (four volleys and the great one come to all of it)
  const RAIN = { reach: 230, ahead: 130, r: 92, volleys: [.75, .95, 1.15, 1.35], each: .125, great: 1.85, last: .5, end: 3 };
  const inRain = (R, e) => hypot(e.x - R.x, (e.y - R.y) / .75) < RAIN.r + e.r;
  function place(p, W) {
    let T = p.lock && p.lock.alive !== false && hypot(p.lock.x - p.x, p.lock.y - p.y) < RAIN.reach ? p.lock : null, best = RAIN.reach;
    if (!T) for (const e of W.targets()) { const d = hypot(e.x - p.x, e.y - p.y); if (d < best && abs(wrapped(atan2(e.y - p.y, e.x - p.x) - p.face)) < .9) { best = d; T = e; } }
    if (T) return [T.x, T.y];
    let d = RAIN.ahead; while (d > 20 && !W.clear(p.x, p.y, p.x + cos(p.face) * d, p.y + sin(p.face) * d)) d -= 10;
    return [p.x + cos(p.face) * d, p.y + sin(p.face) * d];
  }
  const RAINS = [];
  // where, when, how big, from what side and with what bend each small one comes: different at every cast, the same for friends (it grows from where it falls)
  function scatter(seed) {
    let i = 0; const r = () => rnd(seed + 13.7 * ++i);
    return Array.from({ length: 30 }, (_, n) => {
      const b = r() * PI * 2, d = Math.sqrt(r()) * RAIN.r, big = r() < .18;
      return { dx: cos(b) * d, dy: sin(b) * d * .72, at: .56 + r() * .96, kind: big ? 'heavy' : r() < .5 ? 'fall' : 'thin', lean: (r() - .5) * 190, kink: (r() - .5) * (r() < .65 ? 120 : 0), seed: seed + n * 7 };
    });
  }
  const pour = (p, mv, x, y, ghost) => RAINS.push({ p, mv, x, y, ghost, t: 0, n: 0, t0: performance.now(), px: p.x, py: p.y, drops: scatter(round(x) * 3 + round(y) * 7) });
  function fletch(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(220, mv.wu, 'sine', .08, 700); W.noise(mv.wu, .06, 3000); }
    if (p.t < mv.wu || mv.loosed) return;
    mv.loosed = 1; const [x, y] = place(p, W); p.yaX = round(x); p.yaY = round(y); pour(p, mv, x, y, false);
    twang(W, 'bolt'); W.tone(900, .35, 'sine', .06, 900); W.noise(.45, .14, 4200);
  }
  function storm(W, dt) {
    for (let i = RAINS.length - 1; i >= 0; i--) {
      const R = RAINS[i]; R.t += dt;
      const mine = !R.ghost && R.p.state !== 'dead', strike = (share, stag, knock) => { if (mine) for (const e of W.targets()) if (inRain(R, e)) W.damage(e, { ...R.mv, atk: R.mv.atk * share, stag, knock }, atan2(e.y - R.y, e.x - R.x)); };
      while (R.n < RAIN.volleys.length && R.t >= RAIN.volleys[R.n]) { R.n++; strike(RAIN.each, 12, 0); W.noise(.16, .14, 1500 + 300 * R.n); W.tone(180 - R.n * 12, .12, 'square', .07, -70); for (let k = 1; k < 4; k++) W.later(k * .045, () => { W.noise(.07, .09, 2200 + 900 * rnd(R.n * 5 + k)); W.tone(220 + 200 * rnd(R.n + k * 3), .05, 'square', .04, -120); }); W.shake(6); }
      if (R.n === RAIN.volleys.length && R.t >= RAIN.great) { R.n++; strike(RAIN.last, 110, 120); W.noise(.8, .3, 420); W.tone(52, .9, 'sine', .25, -20); W.tone(110, .4, 'square', .12, -60); W.tone(1400, .3, 'sawtooth', .05, -1100); W.later(.09, () => { W.noise(.6, .2, 2400); W.shake(12); }); W.later(.22, () => { W.noise(.7, .16, 240); W.tone(40, .7, 'sine', .18, -10); }); W.shake(20); W.freeze(.22); }
      if (R.t > RAIN.end) RAINS.splice(i, 1);
    }
  }
  // the hold it leaves (FRUITKIT shortens it for the strong and turns it into lost posture on the Admiral)
  const hit = (t, mv) => (mv.ya === 'wind' ? { k: 'ya_snare', time: SNARE.weak.hold } : mv.ya === 'net' ? { k: 'ya_net', time: mv.yaT, v: mv.yaV } : undefined);
  // a burst where an arrow ends, and (stuck) the arrow left standing for a moment
  const end = (A, how, x, y) => { BURSTS.push({ p: A.p, T: A.T.slice(), ex: A.x, ey: A.y, x, y, a: A.a, kind: A.kind, how, t0: performance.now(), seed: floor(A.born) % 89 }); };
  function world(W, dt) {
    storm(W, dt);
    for (let i = SNARES.length - 1; i >= 0; i--) {
      const q = SNARES[i]; q.t += dt;
      while (q.n < q.at.length && q.t >= q.at[q.n]) squeeze(q, W);
      if (q.t >= q.hold || !q.e.alive || q.p.state === 'dead') { BURSTS.push({ p: q.p, q, kind: 'snare', how: 'free', x: q.e.x, y: q.e.y, t0: performance.now(), seed: i * 17 + 5 }); SNARES.splice(i, 1); }
    }
    for (let i = ARROWS.length - 1; i >= 0; i--) {
      const A = ARROWS[i], S = SHOT[A.kind]; let move = min(S.speed * dt, A.left), done = false;
      while (move > 0 && !done) {
        if (A.leg <= 0) corner(A, W);
        const c = cos(A.a), s = sin(A.a), d = min(6, move), x = A.x + c * d, y = A.y + s * d; move -= d; A.leg -= d;
        if (!W.clear(A.x, A.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r)) { end(A, 'stick', A.x, A.y); done = true; break; }
        A.x = x; A.y = y; A.left -= d; A.gone += d;
        for (const e of W.targets()) {
          if (A.hit.has(e) || hypot(e.x - A.x, e.y - A.y) > S.half + e.r) continue;
          A.hit.add(e); if (A.kind === 'snare') { wind(A, e, W); done = true; break; }
          end(A, 'hit', e.x - c * e.r * .5, e.y - s * e.r * .5);
          if (!A.ghost && A.p.state !== 'dead') { W.damage(e, A.mv, A.a); W.freeze(A.kind === 'dart' ? .035 : .09); if (A.kind === 'bolt') { W.shake(8); W.tone(90, .25, 'square', .12, -50); W.noise(.2, .14, 700); } }
          if (!S.pierce) { done = true; break; }
          A.leg = 0; // through: round the next corner toward whoever is left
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
    // the arm sends it out, then closes and hauls back
    yaz: [[0, {}], [.6, { r: [-5, 2], l: [4, 5], lean: -4, crouch: 3, wide: 6 }], [1, { r: [12, 0], l: [-3, 5], lean: 5, crouch: 2, wide: 7 }], [1.7, { r: [12, 0], l: [-3, 5], lean: 4, crouch: 2, wide: 7 }], [2.1, { r: [2, -2], l: [-5, 4], lean: -5, crouch: 4, wide: 8 }], [2.6, { r: [2, -1], l: [-4, 4], lean: -4, crouch: 3, wide: 7 }], [3, {}]],
    // both palms drive it round and forward
    yax: [[0, {}], [.5, { r: [-4, 6], l: [-4, 6], lean: -4, crouch: 5, wide: 8 }], [.95, { r: [-6, 2], l: [-6, 3], lean: -6, crouch: 6, wide: 9 }], [1.2, { r: [12, 1], l: [11, 4], lean: 8, crouch: 3, wide: 9 }], [2.2, { r: [11, 1], l: [10, 4], lean: 6, crouch: 3, wide: 8 }], [3, {}]],
    // both arms thrown to the sky, then brought down on the mark
    yac: [[0, {}], [.55, { r: [1, 6], l: [1, 6], lean: -2, crouch: 6, wide: 8 }], [1, { r: [2, -11], l: [0, -11], lean: -4, crouch: 1, wide: 7 }], [1.6, { r: [3, -11], l: [1, -11], lean: -4, crouch: 1, wide: 7 }], [2, { r: [12, 4], l: [10, 5], lean: 7, crouch: 5, wide: 9 }], [2.6, { r: [10, 4], l: [8, 5], lean: 4, crouch: 3, wide: 7 }], [3, {}]],
    // an archer with no bow: one arm held out, the other drawn back to the cheek
    yam4: [[0, {}], [.3, { l: [11, 0], r: [8, 0], lean: 0, crouch: 2, wide: 6 }], [.75, { l: [12, -1], r: [-3, -1], lean: -3, crouch: 4, wide: 8 }], [1, { l: [12, -1], r: [-6, -1], lean: -4, crouch: 4, wide: 8 }], [1.15, { l: [11, 0], r: [-9, -2], lean: -8, crouch: 3, wide: 9 }], [2.2, { l: [10, 1], r: [-8, 0], lean: -5, crouch: 3, wide: 8 }], [3, {}]],
  };

  // ================= pictures: white paper =================
  // flat arrows of white paper: a long rectangle out of the ground at the pirate's feet, a triangle at its end. Outlined in a darker shade of their own colour
  const C = { edge: '#5d668a', white: '#ffffff', paper: '#eef0f6', fold: '#c3cade', deep: '#9aa4c2' };
  const dot = (g, x, y, w, col) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, w); };
  const ring = (g, x, y, r, a, col, gap) => { const c = cos(a), s = sin(a), n = max(10, round(r * 1.4)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && i % gap === 0) continue; const b = i / n * PI * 2, u = cos(b) * r * .4, v = sin(b) * r; g.fillRect(ev(x + u * c - v * s), ev(y + u * s + v * c), 2, 2); } };
  // a scrap of paper turning as it falls: flat, edge on, flat
  function scrap(g, x, y, k, big) {
    const q = ((k % 4) + 4) % 4, w = big ? 6 : 4, W2 = q === 1 || q === 3 ? 2 : w, H = q === 2 || q === 0 ? 2 : w;
    g.fillStyle = C.edge; g.fillRect(ev(x) + 2, ev(y) + 2, W2, H); g.fillStyle = q === 0 ? C.white : q === 2 ? C.fold : C.paper; g.fillRect(ev(x), ev(y), W2, H);
  }
  // cells of 2 x 2 whose middle lies inside the outline P, then a rim of the darker colour round them
  function fill(g, P, col, rim) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y] of P) { x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); }
    x0 = floor(x0 / 2) - 1; y0 = floor(y0 / 2) - 1; const w = ceil(x1 / 2) + 2 - x0, h = ceil(y1 / 2) + 2 - y0, M = new Uint8Array(w * h);
    for (let j = 0; j < h; j++) {
      const y = (y0 + j) * 2 + 1, X = [];
      for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; if ((ay > y) !== (by > y)) X.push(ax + (bx - ax) * (y - ay) / (by - ay)); }
      X.sort((a, b) => a - b);
      for (let k = 0; k + 1 < X.length; k += 2) for (let i = max(0, round(X[k] / 2) - x0); i < min(w, round(X[k + 1] / 2) - x0); i++) M[j * w + i] = 1;
    }
    for (let j = 0; j < h; j++) for (let i = 0, from = 0, was = null; i <= w; i++) { // runs of one colour, not single cells
      const k = j * w + i, c = i === w ? null : M[k] ? col : rim && ((i && M[k - 1]) || (i < w - 1 && M[k + 1]) || (j && M[k - w]) || (j < h - 1 && M[k + w])) ? rim : null;
      if (c !== was) { if (was) { g.fillStyle = was; g.fillRect((x0 + from) * 2, (y0 + j) * 2, (i - from) * 2, 2); } was = c; from = i; }
    }
  }
  // one arrow: a long flat band of one width along the points P (it turns sharply at each), ending in a triangle. wide = the band, hw and hl = the triangle
  function paper(g, P, wide, hw, hl) {
    const Q = [P[0]]; for (const q of P.slice(1)) if (hypot(q[0] - Q[Q.length - 1][0], q[1] - Q[Q.length - 1][1]) > 3) Q.push(q);
    let L = 0; for (let i = 1; i < Q.length; i++) L += hypot(Q[i][0] - Q[i - 1][0], Q[i][1] - Q[i - 1][1]);
    if (L < 4) return;
    const tip = Q[Q.length - 1], H = min(hl, L), W2 = hw * min(1, L / hl) / 2, w = min(wide, W2 * 2) / 2;
    const B = cutAt(Q, L - H), neck = B[B.length - 1], u = atan2(tip[1] - neck[1], tip[0] - neck[0]), nx = -sin(u), ny = cos(u);
    // each side of the band, with a sharp point at every turn
    const left = [], right = [];
    for (let i = 0; i < B.length; i++) {
      const d = (a, b) => { const l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
      const m = i ? d(B[i - 1], B[i]) : d(B[0], B[1] || tip), n = i < B.length - 1 ? d(B[i], B[i + 1]) : [nx, ny];
      const k = w / max(.5, 1 + m[0] * n[0] + m[1] * n[1]), ox = (m[0] + n[0]) * k, oy = (m[1] + n[1]) * k;
      left.push([B[i][0] + ox, B[i][1] + oy]); right.push([B[i][0] - ox, B[i][1] - oy]);
    }
    fill(g, [...left, [neck[0] + nx * W2, neck[1] + ny * W2], tip, [neck[0] - nx * W2, neck[1] - ny * W2], ...right.reverse()], C.white, C.edge);
    // the side turned from the light, along every length
    right.reverse();
    for (let i = 0; i + 1 < B.length; i++) { const low = right[i][1] + right[i + 1][1] > left[i][1] + left[i + 1][1] ? right : left; fill(g, [B[i], B[i + 1], low[i + 1], low[i]], C.paper); }
    const k = ny >= 0 ? 1 : -1; fill(g, [neck, [tip[0] - cos(u) * 3, tip[1] - sin(u) * 3], [neck[0] + nx * k * (W2 - 2), neck[1] + ny * k * (W2 - 2)]], C.fold);
  }
  // the first len of the way along P
  function cutAt(P, len) {
    const Q = [P[0]];
    for (let i = 1; i < P.length; i++) {
      const [ax, ay] = P[i - 1], [bx, by] = P[i], l = hypot(bx - ax, by - ay);
      if (l >= len) { const t = l ? max(0, len) / l : 0; Q.push([ax + (bx - ax) * t, ay + (by - ay) * t]); break; }
      Q.push(P[i]); len -= l;
    }
    return Q;
  }
  const lengthOf = (P) => { let L = 0; for (let i = 1; i < P.length; i++) L += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return L; };
  // where the paper comes out of the ground: a torn ring round the feet
  function base(g, x, y, now, k, big) {
    const R = (big ? 18 : 12) * min(1, k * 2.2), step = floor(now / 55);
    g.fillStyle = C.edge; for (let i = 0; i < 24; i++) { if ((i + step) % 6 === 0) continue; const b = i / 24 * PI * 2; g.fillRect(ev(x + cos(b) * R), ev(y + sin(b) * R * .42), 4, 2); }
  }

  const HIGH = 14; // how high above the ground a point flies
  // for each kind: how wide the rectangle is, and how wide and long the triangle
  const LOOK = { dart: [6, 16, 14], bolt: [14, 36, 30], loose: [8, 22, 20], shaft: [12, 30, 26], snare: [9, 24, 22], turn: [22, 72, 46], fall: [6, 18, 14], thin: [4, 12, 10], heavy: [11, 32, 24], great: [38, 112, 84] };
  // the whole way of an arrow: up from the feet of p, round its corners, to the tip
  function way(p, T, x, y, a, kind) {
    const head = LOOK[kind][2] * .6;
    return [[p.x, p.y - 2], ...T.map(([X, Y]) => [X, Y - HIGH]), [x + cos(a) * head, y - HIGH + sin(a) * head]];
  }
  function tail(g, A, now) { paper(g, way(A.p, A.T, A.x, A.y, A.a, A.kind), ...LOOK[A.kind]); base(g, A.p.x, A.p.y, now, 1, A.kind === 'bolt'); }
  // ---------- the coil ----------
  // one turn of paper round a body: the half behind it (back) or the half before it. k = how far it has wound
  function turn(g, x, y, rx, back, k) {
    if (k <= 0) return;
    const A = [], B = [], n = 9, from = back ? PI : 0;
    for (let i = 0; i <= n; i++) { const b = from + PI * min(1, k) * i / n, X = x + cos(b) * rx, Y = y + sin(b) * rx * .34 + cos(b) * 3; A.push([X, Y - 2]); B.push([X, Y + 2]); }
    fill(g, [...A, ...B.reverse()], back ? C.fold : C.white, C.edge);
  }
  function coil(g, q, now, back) {
    const e = q.e, age = (now - q.t0) / 1000, beat = q.beat ? (now - q.beat) / 1000 : 9, tight = beat < .14 ? 4 : beat < .22 ? -2 : 0, rx = (e.r || 10) + 8 - tight;
    for (let i = 0; i < 3; i++) turn(g, e.x, e.y - 8 - i * 10, rx - i, back, (age - i * .05) / .09);
    if (back) return;
    // the end of the arrow stands out over the top turn
    if (age > .17) paper(g, [[e.x + rx - 4, e.y - 28], [e.x + rx + 4, e.y - 36], [e.x + rx - 2, e.y - 48]], ...LOOK.snare);
    if (beat < .2) { const f = floor(beat / .04), big = q.n === q.at.length;
      for (let i = 0; i < (big ? 12 : 7); i++) { const b = i / (big ? 12 : 7) * PI * 2 + q.n, d = rx + 2 + f * (big ? 7 : 4); for (let j = 0; j < (big ? 10 : 6); j += 2) dot(g, e.x + cos(b) * (d + j), e.y - 18 + sin(b) * (d + j) * .8, 2, C.white); scrap(g, e.x + cos(b + .4) * d, e.y - 18 + sin(b + .4) * d, i + f); } }
  }
  // the band still joining the feet to the coil
  const band = (p, T, x, y) => [[p.x, p.y - 2], ...T.slice(1).map(([X, Y]) => [X, Y - HIGH]), [x, y]];
  const tether = (g, q) => paper(g, band(q.p, q.T, q.e.x - cos(q.a) * q.e.r, q.e.y - 16), LOOK.snare[0] - 2, LOOK.snare[0] - 2, 4);
  // let go: the turns fly apart and the band is drawn back into the ground
  function freed(g, b, now) {
    const q = b.q, age = now - b.t0, u = age / 1000;
    if (age < 200) { const P = band(q.p, q.T, b.x, b.y - 16); paper(g, cutAt(P, lengthOf(P) * (1 - age / 200)), LOOK.snare[0] - 2, LOOK.snare[0] - 2, 4); }
    for (let i = 0; i < 18; i++) { const a = rnd(i + b.seed) * PI * 2, v = 60 + 90 * rnd(i + 3), d = v * u * (1 - u * .8); scrap(g, b.x + cos(a) * (12 + d), b.y - 28 + (i % 3) * 10 + sin(a) * d * .6 + u * u * 80, i + floor(age / 60), i % 3 === 0); }
  }

  function flight(g, A, now) {
    const c = cos(A.a), s = sin(A.a), x = A.x, y = A.y - HIGH, step = floor(now / 40);
    for (let i = 0; i < (A.kind === 'bolt' ? 9 : 4); i++) { const d = 8 + rnd(i + step) * min(A.gone, 60), o = (rnd(i + step + 7) - .5) * (A.kind === 'bolt' ? 30 : 16); scrap(g, x - c * d - s * o, y - s * d + c * o, i + step, A.kind === 'bolt' && i % 3 === 0); }
    if (A.kind === 'bolt') ring(g, x + c * 8, y + s * 8, 20 + (step % 2) * 3, A.a, C.white, 3);
  }
  // the end of a flight: the paper bursts into scraps and the strip is pulled back down into the ground
  function burst(g, q, now) {
    if (q.how === 'free') return freed(g, q, now);
    const age = now - q.t0, f = floor(age / 45), L = LOOK[q.kind], big = q.kind === 'bolt', x = q.x, y = q.y - HIGH;
    // the arrow is drawn back down into the ground
    if (age < 200 && !(q.how === 'hit' && SHOT[q.kind].pierce)) { const P = way(q.p, q.T, q.ex, q.ey, q.a, q.kind); paper(g, cutAt(P, lengthOf(P) * (1 - age / 200)), ...L); }
    if (q.how === 'hit') {
      if (f < 4) for (let i = 0; i < (big ? 8 : 5); i++) { const b = i / (big ? 8 : 5) * PI * 2 + q.a + .3, R = (big ? 40 : 22) * (.7 + f * .2); for (let d = 4 + f * 6; d < R; d += 2) dot(g, x + cos(b) * d, y + sin(b) * d, d < R * .55 && f < 2 ? 4 : 2, d < R * .6 ? C.white : C.fold); }
      if (f < 6) ring(g, x, y, (big ? 14 : 8) + f * (big ? 7 : 4), q.a, C.white, f > 2 ? 3 : 0);
    }
    for (let i = 0; i < (big ? 18 : 8) && age < 500; i++) { const b = q.a + (rnd(i + q.seed) - .5) * (q.how === 'hit' ? 2.8 : 6), t = age / 1000, v = (50 + 110 * rnd(i + q.seed + 3)) * (big ? 1.4 : 1), d = v * t * (1 - t * .8); scrap(g, x + cos(b) * d + sin(t * 18 + i) * 4, y + sin(b) * d + t * t * 90, i + floor(age / 60), big && i % 3 === 0); }
  }
  // before it is loosed: the arrow pushes straight up out of the ground, then lays itself over to the front
  function sprout(g, G, now) {
    const { m, p, a } = G, u = clamp(p.t / m.wu, 0, 1), L = LOOK[m.shot], big = m.shot === 'bolt', c = cos(a), s = sin(a);
    const front = atan2(s * 8 - HIGH + 2, c * 20), turn = atan2(sin(front + PI / 2), cos(front + PI / 2)), k = clamp((u - .45) / .5, 0, 1), d = -PI / 2 + turn * k * k * (3 - 2 * k);
    const len = (big ? 52 : 34) * min(1, u * 2) * (1 - .25 * k);
    // it keeps a corner: straight up first, then over
    const up = len * .5, P = [[p.x, p.y - 2], [p.x - c * 8 * k, p.y - 2 - up], [p.x - c * 8 * k + cos(d) * (len - up), p.y - 2 - up + sin(d) * (len - up)]];
    base(g, p.x, p.y, now, u, big); paper(g, P, ...L);
    for (let n = 0; n < (big ? 10 : 4); n++) { const q = (now / 260 + rnd(n)) % 1; scrap(g, p.x + (rnd(n + 9) - .5) * (big ? 52 : 34), p.y - q * (big ? 46 : 28), floor(now / 70) + n); }
  }
  // the thick arrow of the third blow: it shoots out of the ground to its full length, holds, and draws back down
  function thrust(g, G, now) {
    const { m, p, a } = G, t = p.t - m.wu, c = cos(a), s = sin(a), L = LOOK.shaft; if (t < -m.wu || t > m.act + m.rec * .7) return;
    const back = clamp((t - m.act) / (m.rec * .7), 0, 1), far = (t < 0 ? 8 + 14 * (1 + t / m.wu) : [44, 62, 68, 64][min(3, floor(t / .025))]) * (1 - back * back);
    const x = p.x + c * far, y = p.y + s * far * .8 - HIGH + back * 10;
    base(g, p.x, p.y, now, clamp(1 + t / m.wu, 0, 1) * (1 - back), true);
    paper(g, [[p.x, p.y - 2], [p.x + c * far * .2 - s * 18, p.y + s * far * .2 + c * 12 - HIGH], [p.x + c * far * .55 - s * 4, p.y + s * far * .5 - HIGH], [x, y]], ...L);
    if (t < 0) return;
    const f = floor(t / .04); if (f < 5) { ring(g, x - c * 8, y - s * 8, 10 + f * 5, a, C.white, f > 2 ? 3 : 0); for (let i = 0; i < 8; i++) { const b = a + (i - 3.5) * .5, d = 8 + f * 7; scrap(g, x + cos(b) * d, y + sin(b) * d, i + f); } }
  }

  // ---------- Turnabout ----------
  const TURNS = new Map();
  // the giant arrow: out of the ground, wide round one side, and about to face the way the pirate faces
  function giant(g, G, now) {
    const { p, m, a } = G, c = cos(a), s = sin(a), t = p.t - m.wu, rise = clamp(p.t / m.wu, 0, 1), back = clamp((t - m.act) / m.rec, 0, 1);
    const at = (u, v, h) => [p.x + c * u - s * v, p.y + s * u * .8 + c * v * .6 - h];
    const tip = t < 0 ? TURNA.from : front(t) + (t > .2 ? sin(now / 60) * 2 : 0);
    const P = [[p.x, p.y - 2], at(-20, 20, 6), at(-6, 40, HIGH), at(22, 34, HIGH + 4), at(26, 0, HIGH), at(26 + max(20, tip - 26) + 14, 0, HIGH)];
    const shown = back ? lengthOf(P) * (1 - back) : lengthOf(P) * min(1, rise * 1.15);
    base(g, p.x, p.y, now, rise * (1 - back), true); paper(g, cutAt(P, shown), ...LOOK.turn);
    if (rise < 1 || t < 0) for (let n = 0; n < 10; n++) { const q = (now / 240 + rnd(n)) % 1; scrap(g, p.x + (rnd(n + 9) - .5) * 60, p.y - q * 50, floor(now / 70) + n); }
    if (t >= 0 && t < .3) {
      const f = floor(t / .045), [x, y] = at(tip + 14, 0, HIGH);
      for (const o of [-34, -24, 24, 34]) for (let d = 8 + f * 6; d < 60; d += 2) dot(g, x - c * (d + 30) - s * o, y - s * (d + 30) + c * o, 2, C.white);
      ring(g, x, y, 24 + f * 9, a, C.white, f > 3 ? 3 : 0); ring(g, x - c * 16, y - s * 16, 18 + f * 7, a, C.fold, 3);
      for (let i = 0; i < 14; i++) { const b = a + (i - 6.5) * .22, d = 10 + f * (7 + 4 * rnd(i)); scrap(g, x + cos(b) * d, y + sin(b) * d, i + f, i % 4 === 0); }
    }
  }
  function clash(g, q, now) {
    const f = floor((now - q.t0) / 40); if (f > 6) return;
    for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2 + .4, R = (i % 2 ? 18 : 30) * (.7 + f * .2); for (let d = 4 + f * 5; d < R; d += 2) dot(g, q.x + cos(b) * d, q.y + sin(b) * d, f < 2 ? 4 : 2, C.white); }
    ring(g, q.x, q.y, 10 + f * 7, 0, C.fold, f > 2 ? 3 : 0);
  }
  // ---------- Thousand Fletchings ----------
  // a flat arrow drawn on the ground, pointing the way a: where one is going to land
  function mark(g, x, y, a, len, col, rim) {
    const c = cos(a), s = sin(a), at = (u, v) => [x + c * u - s * v, y + (s * u + c * v) * .62], h = len / 2, w = len * .14, W2 = len * .34;
    fill(g, [at(-h, -w), at(0, -w), at(0, -W2), at(h, 0), at(0, W2), at(0, w), at(-h, w)], col, rim);
  }
  // the ground shows the path before anything falls
  function marks(g, R, now) {
    const t = R.t, k = clamp(t / .5, 0, 1), fade = t > RAIN.great + .5; if (fade) return;
    const n = 36, step = floor(now / 70);
    for (let i = 0; i < n; i++) { if ((i + step) % 3 === 0 || i / n > k) continue; const b = i / n * PI * 2; g.fillStyle = C.white; g.fillRect(ev(R.x + cos(b) * RAIN.r), ev(R.y + sin(b) * RAIN.r * .72), 4, 2); }
    for (let i = 0; i < 8; i++) { if (i / 8 > k) continue; const b = i / 8 * PI * 2, d = RAIN.r * (.78 - .12 * ((t * 2.4) % 1)); mark(g, R.x + cos(b) * d, R.y + sin(b) * d * .72, atan2(-sin(b) * .72, -cos(b)), 22, (floor(now / 110) + i) % 4 ? C.paper : C.white, C.edge); }
    // the great one's own mark, growing
    if (t > 1.3 && t < RAIN.great) mark(g, R.x, R.y, -PI / 2, 30 + 40 * (t - 1.3) / (RAIN.great - 1.3), floor(now / 60) % 2 ? C.white : C.fold, C.edge);
  }
  // the arrows that climb from the feet into the sky
  function climb(g, R, now) {
    for (let i = 0; i < 11; i++) {
      const u = (R.t - i * .03 - rnd(R.x + i) * .1) / .34; if (u <= 0 || u >= 1) continue;
      const side = (i - 5) * 11 + (rnd(R.y + i * 5) - .5) * 40, tipY = R.py - 20 - 260 * u * u - 26 * min(1, u * 3), tailY = R.py - 20 - 260 * max(0, u - .35) ** 2 * 2;
      paper(g, [[R.px + side * .2, u < .35 ? R.py - 2 : tailY], [R.px + side, min(R.py - 24, tipY + 46)], [R.px + side * 1.25, tipY]], ...LOOK.fall);
    }
  }
  // a jagged bolt of light between two points
  function zig(g, x0, y0, x1, y1, jag, seed, col) {
    const n = max(3, round(hypot(x1 - x0, y1 - y0) / 14)); let px = x0, py = y0;
    for (let i = 1; i <= n; i++) { const t = i / n, x = x0 + (x1 - x0) * t + (i < n ? (rnd(seed + i) - .5) * jag : 0), y = y0 + (y1 - y0) * t + (i < n ? (rnd(seed + i * 3 + 1) - .5) * jag : 0), m = max(1, round(hypot(x - px, y - py) / 2));
      for (let j = 0; j <= m; j++) { const X = px + (x - px) * j / m, Y = py + (y - py) * j / m; dot(g, X + 2, Y + 2, 2, C.deep); dot(g, X, Y, 2, col); }
      px = x; py = y; }
  }
  // the ground split open, fading after a moment
  function cracks(g, x, y, n, len, seed, col) {
    for (let i = 0; i < n; i++) { let a = i / n * PI * 2 + rnd(i + seed) * .9, X = x, Y = y; const L = len * (.45 + rnd(i + seed + 3));
      for (let d = 0; d < L; d += 2) { if (d % 8 === 0) a += (rnd(d + i * 7 + seed) - .5) * 1.3; X += cos(a) * 2; Y += sin(a) * 1.3; dot(g, X, Y, d < L * .4 ? 4 : 2, col); } }
  }
  const flatRing = (g, x, y, r, col, w, gap) => { const n = max(16, round(r * 1.4)); for (let i = 0; i < n; i++) { if (gap && i % gap === 0) continue; const b = i / n * PI * 2; dot(g, x + cos(b) * r, y + sin(b) * r * .62, w, col); } };
  function drop1(g, R, d, now) {
    const x = R.x + d.dx, y = R.y + d.dy, t = R.t - d.at, L = LOOK[d.kind], heavy = d.kind === 'heavy', fall = heavy ? .22 : .16, long = heavy ? 74 : 44;
    // the way down: from high to one side, often with one sharp turn
    const sx = x - d.lean, sy = y - 270, mx = x - d.lean * .35 + d.kink, my = y - 105;
    const along = (u) => (u < .6 ? [sx + (mx - sx) * u / .6, sy + (my - sy) * u / .6] : [mx + (x - mx) * (u - .6) / .4, my + (y - my) * (u - .6) / .4]);
    if (t < 0) {
      if (t < -fall) return; const u = 1 + t / fall, tip = along(u), P = [along(max(0, u - .45))]; if (u > .6 && u - .45 < .6) P.push([mx, my]); P.push(tip);
      paper(g, P, ...L);
      const [bx, by] = along(max(0, u - .62)); zig(g, bx, by, P[0][0], P[0][1], 10, d.seed + floor(now / 45), C.white); return;
    }
    const [ax, ay] = along(.84), away = hypot(ax - x, ay - y) || 1, ex = x + (ax - x) / away * long, ey = y + (ay - y) / away * long;
    if (t < .3) paper(g, [[ex + (t < .1 ? sin(t * 90) * 4 : 0), ey], [x, y - 3]], ...L);
    else if (t < .55) for (let k = 0; k < (heavy ? 9 : 5); k++) scrap(g, x + (ex - x) * rnd(d.seed + k) + sin(t * 20 + k) * 6, y + (ey - y) * rnd(d.seed + k) + (t - .3) * 90, d.seed + k + floor(now / 55), heavy && k % 3 === 0);
    if (t < .24) {
      const f = floor(t / .04);
      flatRing(g, x, y, 7 + f * (heavy ? 11 : 6), f < 3 ? C.white : C.fold, f < 2 ? 4 : 2, f > 2 ? 3 : 0);
      for (let k = 0; k < (heavy ? 9 : 5); k++) { const b = PI + rnd(d.seed + k * 3) * PI, near = 5 + f * (heavy ? 9 : 5); for (let q = near; q < near + 14 - f * 2; q += 2) dot(g, x + cos(b) * q, y + sin(b) * q, f < 2 ? 4 : 2, C.white); scrap(g, x + cos(b) * (near + 16), y + sin(b) * (near + 16) + f * f, k + f + floor(d.seed)); }
      if (heavy && f < 4) for (let k = 0; k < 3; k++) zig(g, x, y - 4, x + (rnd(d.seed + k) - .5) * 90, y - 20 - rnd(d.seed + k + 9) * 40, 16, d.seed + k + floor(now / 45), C.white);
    }
  }
  function great(g, R, now) {
    const t = R.t - RAIN.great, L = LOOK.great, step = floor(now / 45);
    // it is called down: light crawls in from the rim to the middle
    if (t < 0 && t > -.55) for (let i = 0; i < 6; i++) { const b = i / 6 * PI * 2 + R.t * 3; zig(g, R.x + cos(b) * RAIN.r, R.y + sin(b) * RAIN.r * .72, R.x, R.y, 22, i * 31 + step, i % 2 ? C.white : C.fold); }
    if (t < -.24) return;
    if (t < 0) { const u = 1 + t / .24, ty = R.y - 270 * (1 - u * u); paper(g, [[R.x, ty - 190], [R.x, ty]], ...L); for (const o of [-84, -66, -50, 50, 66, 84]) for (let d = 60; d < 220; d += 2) dot(g, R.x + o, ty - d - abs(o), abs(o) > 70 ? 2 : 4, C.white); for (const o of [-1, 1]) zig(g, R.x + o * 46, ty - 190, R.x + o * 30, ty, 26, o * 7 + step, C.white); return; }
    const sink = clamp((t - .65) / .4, 0, 1);
    // a column of light where it struck
    if (t < .5) { const w = 70 * (1 - t / .5) * (step % 2 ? 1 : .8); for (const [m, col] of [[1, C.fold], [.6, C.paper], [.28, C.white]]) { g.fillStyle = col; for (let j = 0; j < 300; j += 6) { const half = ev(w * m / 2 * (1 + .25 * sin(j / 19 - t * 46))); if (half < 2) continue; g.fillRect(ev(R.x - half), ev(R.y - j), half * 2, m === 1 ? 2 : 6); } } }
    if (sink < 1) paper(g, [[R.x, R.y - 170 + 150 * sink - (t < .14 ? sin(t * 110) * 5 : 0)], [R.x, R.y - 2]], L[0] * (1 - sink * .7), L[1] * (1 - sink), L[2] * (1 - sink * .6));
    // smaller arrows burst out of the blow in every direction, bending as they go
    if (t < .55) for (let i = 0; i < 9; i++) { const b = i / 9 * PI * 2 + rnd(R.x + i) * .8, v = 1 - (1 - min(1, t / .4)) ** 2, far = (90 + 70 * rnd(i + R.y)) * v, mid = far * .5, k = (rnd(i + 5) - .5) * 46, tail = clamp((t - .25) / .3, 0, 1);
      const P = [[R.x + cos(b) * far * tail * .9, R.y - 10 + sin(b) * far * tail * .65], [R.x + cos(b) * mid - sin(b) * k, R.y - 10 + sin(b) * mid * .72 + cos(b) * k * .72], [R.x + cos(b) * far, R.y - 10 + sin(b) * far * .72]];
      if (tail < .5) paper(g, P, ...LOOK.fall); else paper(g, P.slice(1), ...LOOK.thin); }
    const f = floor(t / .045);
    for (const [late, col, w] of [[0, C.white, 6], [.07, C.fold, 4], [.16, C.white, 4], [.3, C.fold, 2]]) { const u = (t - late) / .45; if (u <= 0 || u >= 1) continue; flatRing(g, R.x, R.y, 20 + RAIN.r * 1.9 * (1 - (1 - u) ** 3), col, u < .5 ? w : 2, u > .55 ? 3 : 0); }
    if (f < 7) for (let i = 0; i < 24; i++) { const b = i / 24 * PI * 2 + rnd(i) * .2, near = 30 + f * 20; for (let d = near; d < near + 80 - f * 9; d += 2) dot(g, R.x + cos(b) * d, R.y - 8 + sin(b) * d * .72, f < 3 ? 4 : 2, C.white); }
    if (f < 8) for (let i = 0; i < 7; i++) { const b = i / 7 * PI * 2 + rnd(i + step), r = 60 + f * 14; zig(g, R.x, R.y - 16, R.x + cos(b) * r, R.y - 16 + sin(b) * r * .72, 24, i * 17 + step, C.white); }
    // the shreds whirl up and drift down
    for (let i = 0; i < 90 && t < 1.1; i++) { const b = rnd(i + 8) * PI * 2 + t * (3 + 3 * rnd(i)), d = (20 + 160 * rnd(i + 21)) * (1 - (1 - min(1, t / .5)) ** 2), up = (40 + 140 * rnd(i + 3)) * sin(min(1, t / 1.1) * PI); if (t > .8 && (i + step) % 2) continue; scrap(g, R.x + cos(b) * d, R.y - 8 + sin(b) * d * .6 - up, i + step, i % 5 === 0); }
  }
  // what lies on the ground: the world dims, the marks, the cracks
  function ground(g, R, now, W) {
    const t = R.t, dim = .34 * clamp(t / .3, 0, 1) * (1 - clamp((t - RAIN.great - .5) / .5, 0, 1));
    if (dim > 0 && hypot(R.x - W.player.x, R.y - W.player.y) < 420) { const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * dim; g.fillStyle = '#1b2036'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was; }
    marks(g, R, now);
    for (const d of R.drops) { const u = t - d.at; if (u >= 0 && u < .7) cracks(g, R.x + d.dx, R.y + d.dy, d.kind === 'heavy' ? 7 : 4, d.kind === 'heavy' ? 22 : 11, d.seed, u < .12 ? C.white : C.edge); }
    const u = t - RAIN.great; if (u >= 0 && u < 1.1) cracks(g, R.x, R.y, 14, RAIN.r * .9, round(R.x) % 97, u < .15 ? C.white : u < .8 ? C.edge : C.deep);
  }
  // the instant of the great one: the whole screen blinks white
  function blink(g, W) {
    for (const R of RAINS) { const t = R.t - RAIN.great; if (t < 0 || t > .16 || hypot(R.x - W.player.x, R.y - W.player.y) >= 420) continue; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * .5 * (1 - t / .16); g.fillStyle = C.white; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was; }
  }
  // Bent Flight: a strip of paper whips up from the feet, meets what is coming and folds it off to one side
  function bendAway(g, q, now) {
    const age = now - q.t0, p = q.p, c = cos(q.a), s = sin(q.a), u = clamp(age / 90, 0, 1), back = clamp((age - 160) / 180, 0, 1);
    const P = [[p.x, p.y - 2], [p.x + c * 14 - s * 22, p.y - 14], [p.x + c * 30 - s * 4, p.y + s * 20 - 34], [p.x + c * 24 + s * 26, p.y + s * 16 - 46]];
    paper(g, cutAt(P, lengthOf(P) * u * (1 - back)), ...LOOK.fall);
    if (age < 220) { const x = p.x + c * 30, y = p.y + s * 20 - 30, f = floor(age / 40); ring(g, x, y, 8 + f * 6, q.a, C.white, f > 2 ? 3 : 0); for (let i = 0; i < 9; i++) scrap(g, x + cos(i * 2.4) * (6 + f * 6), y + sin(i * 2.4) * (6 + f * 5) + f * f, i + f); }
  }
  // Marked Prey: a little arrow hangs over the bound one until it is spent
  function prey_(g, q, now) {
    const e = q.e, y = e.y - 62 + (floor(now / 180) % 2) * 2;
    if (!q.spent) paper(g, [[e.x, y - 14], [e.x, y]], 4, 12, 9);
    else if (now - q.spent < 240) { const f = floor((now - q.spent) / 40); ring(g, e.x, y - 6, 6 + f * 5, PI / 2, C.white, f > 2 ? 3 : 0); for (let i = 0; i < 8; i++) scrap(g, e.x + cos(i / 8 * PI * 2) * (5 + f * 6), y - 6 + sin(i / 8 * PI * 2) * (5 + f * 6), i + f); }
  }
  const SPROUTS = new Map(), SEEN = new WeakMap();
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    // a friend's Bent Flight, told by the count they send
    if (p !== W.player && p.fk && p.fk.length > 3) { if (p.yaSeen !== undefined && p.fk[2] !== p.yaSeen) BENDS.push({ p, a: p.fk[3] / 100, t0: now }); p.yaSeen = p.fk[2]; }
    const me = p === W.player, on = p.fruit === 'ya' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (!on || p.state !== 'attack' || !m) return false;
    if (clip === 'cast:yax') { TURNS.set(p, { p, m: { ...m, wu: m.wu || .35, act: m.act || .5, rec: m.rec || .35 }, a: p.face, seen: now }); return false; }
    if (clip === 'cast:yac') { // a friend's rain is only a picture, where their machine says it falls
      const was = SEEN.get(p); if (!me && p.t >= m.wu && p.fk && (p.fk[0] || p.fk[1]) && (!was || was.m !== m)) { pour(p, m, p.fk[0], p.fk[1], true); SEEN.set(p, { m, t: p.t }); } return false; }
    const z = clip === 'cast:yaz', own = z || /^cast:yam/.test(clip || ''), fourth = !own && /^light\d/.test(clip || '') && (m.ya4 || (!me && m.c > 0 && m.c % 4 === 0));
    if (!own && !fourth) return false;
    // a friend's arrows: our own picture of them, loosed when theirs would be
    if (!me && (fourth || (own && clip !== 'cast:yam3')) && p.t >= m.wu) { const was = SEEN.get(p); if (!was || was.m !== m || p.t < was.t - .1) loose(p, z ? 'snare' : fourth ? 'loose' : M1[+clip.slice(8) - 1].shot, p.face, m, W, clip, true); SEEN.set(p, { m, t: p.t }); }
    if (!own) return false;
    const n = z ? 0 : +clip.slice(8), mv = z ? { wu: .3, act: .2, rec: .35, shot: 'snare' } : M1[n - 1];
    SPROUTS.set(p, { p, m: { ...m, wu: m.wu || mv.wu, act: m.act || mv.act, rec: m.rec || mv.rec, shot: mv.shot }, n, a: p.face, seen: now });
    return false;
  }
  // the strips are behind the pirate, their points in front
  function things(add, g, now, W) {
    for (const [p, G] of SPROUTS) {
      if (p.state !== 'attack' || now - G.seen > 200 || p.t < 0) { SPROUTS.delete(p); continue; }
      const z = p.y + (sin(G.a) > -.3 ? -1 : 1);
      if (G.n === 3) add(z, () => thrust(g, G, now)); else if (p.t < G.m.wu) add(z, () => sprout(g, G, now));
    }
    for (const [p, G] of TURNS) { if (p.state !== 'attack' || now - G.seen > 200) { TURNS.delete(p); continue; } add(p.y - 1, () => giant(g, G, now)); }
    for (let i = CLASHES.length - 1; i >= 0; i--) if (now - CLASHES[i].t0 > 300 || now < CLASHES[i].t0) CLASHES.splice(i, 1);
    for (const q of CLASHES) add(q.y + 200, () => clash(g, q, now));
    for (const R of RAINS) { add(R.py + 1, () => climb(g, R, now)); for (const d of R.drops) add(R.y + d.dy, () => drop1(g, R, d, now)); add(R.y + 6, () => great(g, R, now)); }
    for (const q of SNARES) { add(q.p.y - 1, () => tether(g, q)); add(q.e.y - 1, () => coil(g, q, now, true)); add(q.e.y + 2, () => coil(g, q, now, false)); add(q.e.y + 40, () => prey_(g, q, now)); }
    for (let i = BENDS.length - 1; i >= 0; i--) if (now - BENDS[i].t0 > 340 || now < BENDS[i].t0) BENDS.splice(i, 1);
    for (const q of BENDS) add(q.p.y + 30, () => bendAway(g, q, now));
    for (const A of ARROWS) { add(A.p.y - 1, () => tail(g, A, now)); add(A.y + 8, () => flight(g, A, now)); }
    for (let i = BURSTS.length - 1; i >= 0; i--) if (now - BURSTS[i].t0 > 500 || now < BURSTS[i].t0) BURSTS.splice(i, 1);
    for (const q of BURSTS) add(q.y + 40, () => burst(g, q, now));
  }
  const drop = (L, p) => { for (let i = L.length - 1; i >= 0; i--) if (L[i].p === p) L.splice(i, 1); };

  // ================= the Awakening: at full mastery, the G key. 20 s awake, then 60 s of rest. New moves built one at a time: Z, Arrow Network, so far =================
  const AWAKE = { time: 20, cd: 60 };
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const top = (window.COMBAT.FRUITS.ya.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < top ? `Awakening: needs Arrow mastery ${top} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', C.white, true); W.shake(10); W.noise(1, .18, 2600); W.tone(70, .7, 'sine', .16, -16); [587, 880, 1174, 1760].forEach((f, i) => W.tone(f, .3, 'triangle', .05, 120, i * .07));
    return true;
  }
  function awakeTick(p, dt) { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt); }
  // Z awakened, Arrow Network (Nick: a network of arrows throughout the battlefield, controlling the movement and direction of anyone caught on them)
  // Three rings of arrows round where you stand, joined by more: whoever touches one is carried the way it points, round and round, and cut while it lasts
  // rings = radius of each · flat = squashed onto the ground · catchAt: share of the move's damage when first caught, then each pulse
  const NET = { rings: [62, 128, 196], flat: .7, grow: .55, life: 5, speed: 96, near: 12, pulse: .9, first: 1, again: .45 };
  // the arrows, the same for everybody: from their middle they are [x0, y0, x1, y1, when it starts to grow]
  const EDGES = (() => {
    const L = [], at = (k, i) => { const a = i * PI / 4 + (k % 2) * PI / 8; return [cos(a) * NET.rings[k], sin(a) * NET.rings[k] * NET.flat]; }, add = (a, b, born) => L.push([a[0], a[1], b[0], b[1], born]);
    for (let i = 0; i < 8; i += 2) add([0, 0], at(0, i), 0); // out from your feet
    for (let k = 0; k < 3; k++) for (let i = 0; i < 8; i++) add(at(k, k === 1 ? i + 1 : i), at(k, k === 1 ? i : i + 1), .1 + k * .17 + i * .012); // the rings: the middle one runs against the others
    for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i += 2) { add(at(k, i), at(k + 1, i), .2 + k * .17); add(at(k + 1, i + 1), at(k, i + 1), .25 + k * .17); } // and the ways between them, out and in by turns
    return L;
  })();
  const grown = (e, t) => clamp((t - e[4]) / (NET.grow * .5), 0, 1);
  // the arrow a body at (x, y) is on: the nearest, but one it has not nearly finished
  function onNet(x, y, cx, cy, reach, t) {
    let best = null, score = 1e9;
    for (const e of EDGES) {
      if (grown(e, t) < 1) continue;
      const ax = cx + e[0], ay = cy + e[1], dx = e[2] - e[0], dy = e[3] - e[1], len = hypot(dx, dy), u = clamp(((x - ax) * dx + (y - ay) * dy) / (len * len), 0, 1), d = hypot(x - ax - dx * u, y - ay - dy * u);
      if (d > reach) continue; const v = d + (u > .86 ? 30 : 0); if (v < score) { score = v; best = { x: ax + dx * u, y: ay + dy * u, ux: dx / len, uy: dy / len }; }
    }
    return best;
  }
  // caught: carried the way the arrows run. Run by whoever runs the enemies, so it works for a guest's net too. v = where the middle is
  // (a status's number is held within a million on its way from a guest: the middle lies on steps of 8, and each way takes three figures)
  const pack2 = (x, y) => x / 8 * 1000 + y / 8;
  function carried(W, e, dt, m) {
    const cx = floor(m.v / 1000) * 8, cy = (m.v % 1000) * 8, q = onNet(e.x, e.y, cx, cy, 60, 9); if (!q) return;
    const sp = NET.speed * (W.strong(e) ? .45 : 1) * dt, k = min(1, dt * 7); e.face = atan2(q.uy, q.ux);
    W.walk(e, q.ux * sp + (q.x - e.x) * k, q.uy * sp + (q.y - e.y) * k);
  }
  const NETS = [];
  const netting = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:yanet';
  function spread(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(240, mv.wu, 'sine', .08, 600); W.noise(mv.wu, .06, 3200); }
    if (p.t < mv.wu || mv.loosed) return;
    mv.loosed = 1; drop(NETS, p); NETS.push({ p, mv, x: round(p.x / 8) * 8, y: round(p.y / 8) * 8, t: 0, held: new Map() });
    twang(W, 'bolt'); W.noise(.55, .2, 3600); W.tone(90, .5, 'square', .1, -40); W.tone(700, .4, 'sine', .07, 900); W.shake(9); W.freeze(.08);
    for (let k = 1; k <= 5; k++) W.later(k * .09, () => { W.noise(.06, .1, 2600 + k * 400); W.tone(300 + k * 90, .07, 'triangle', .05, 200); });
  }
  function netTick(W, dt) {
    for (let i = NETS.length - 1; i >= 0; i--) {
      const N = NETS[i]; N.t += dt;
      if (N.t >= NET.life || N.p.state === 'dead') { NETS.splice(i, 1); continue; }
      for (const e of W.targets()) {
        let h = N.held.get(e);
        if (!onNet(e.x, e.y, N.x, N.y, NET.near + e.r, N.t) || (h && N.t < h.next)) continue;
        if (!h) N.held.set(e, (h = { next: 0 }));
        const share = h.next ? NET.again : NET.first; h.next = N.t + NET.pulse;
        W.damage(e, { ...N.mv, atk: N.mv.atk * share, knock: 0, stag: share === NET.first ? N.mv.stag : 5, ya: 'net', yaT: NET.life - N.t, yaV: pack2(N.x, N.y) }, atan2(e.y - N.y, e.x - N.x));
        W.noise(.09, .1, 2400); W.tone(share === NET.first ? 200 : 320, .1, 'square', .06, -100); if (share === NET.first) { W.shake(3); W.freeze(.04); }
      }
    }
  }
  // the net of any pirate on this screen: your own from its state, a friend's from what travels with them
  function netOf(q, W, now) {
    if (q === W.player) { const N = NETS.find((n) => n.p === q); return N ? { x: N.x, y: N.y, t: N.t } : null; }
    const f = q.fk; if (q.fruit !== 'ya' || !Array.isArray(f) || f.length < 7 || f[6] < 0) return null; if (q.yaNk !== f) { q.yaNk = f; q.yaNat = now; }
    const t = f[6] + min(.3, (now - q.yaNat) / 1000); return t < NET.life ? { x: floor(f[5] / 1000) * 8, y: (f[5] % 1000) * 8, t } : null;
  }
  const pirates = (W) => [W.player, ...[...W.crew()].map((c) => c[1]).filter((q) => q !== W.player && q.fruit === 'ya')];
  // on the ground, under everybody: each arrow shoots along its way, folds run along it to show which way it carries, and at the end they are drawn back in
  function netDraw(g, N, now) {
    const back = clamp((N.t - (NET.life - .45)) / .45, 0, 1);
    for (let n = 0; n < EDGES.length; n++) {
      const e = EDGES[n], k = grown(e, N.t); if (k <= 0 || back >= 1) continue;
      const ax = N.x + e[0], ay = N.y + e[1], dx = e[2] - e[0], dy = e[3] - e[1], len = hypot(dx, dy), ux = dx / len, uy = dy / len;
      const from = back * (len - 8), to = max(from + 6, (len - 5) * k);
      paper(g, [[ax + ux * from, ay + uy * from], [ax + ux * to, ay + uy * to]], 5, 15, 13);
      if (k < 1) { for (let j = 0; j < 3; j++) scrap(g, ax + ux * to + (rnd(n * 7 + j) - .5) * 20, ay + uy * to + (rnd(n * 9 + j) - .5) * 14 - 4, floor(now / 60) + j); continue; }
      for (let j = 0; j < 2; j++) { const u = ((now / 420 + j / 2 + n * .17) % 1) * (len - 22); if (u < from) continue; const x = ax + ux * u, y = ay + uy * u; fill(g, [[x + ux * 6, y + uy * 6], [x - uy * 4, y + ux * 4], [x + uy * 4, y - ux * 4]], C.deep); }
    }
    base(g, N.x, N.y, now, 1, true);
    if (N.t < .25) for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2, r = 40 + N.t * 800; fill(g, [[N.x + cos(a) * r, N.y + sin(a) * r * NET.flat], [N.x + cos(a) * (r + 22), N.y + sin(a) * (r + 22) * NET.flat], [N.x + cos(a + .05) * r, N.y + sin(a + .05) * r * NET.flat]], C.white); }
  }
  // awake: scraps of paper circle your feet
  function stir(g, q, now) { for (let i = 0; i < 9; i++) { const a = now / 520 + i * .698, r = 18 + (i % 3) * 4, up = ((now / 900 + i / 9) % 1) * 30; scrap(g, q.x + cos(a) * r, q.y + sin(a) * r * .45 - up, floor(now / 90) + i); } }
  function awakeUnder(g, now, W) { for (const q of pirates(W)) { if (q.state !== 'dead' && (q === W.player ? q.awake > 0 : !!(q.fk && q.fk[4]))) stir(g, q, now); const N = netOf(q, W, now); if (N) netDraw(g, N, now); if (giantOf(q)) { q.move.jetBlow = 1; giantUnder(g, q); } if (netting(q)) { q.move.jetBlow = 1; if (q.t < q.move.wu) base(g, q.x, q.y, now, q.t / q.move.wu, true); } } }

  const network = K.move('Arrow Network', 'A network of paper arrows shoots out all round you. Whoever touches one is carried the way it points and cut while it lasts. Captains are carried less; the greatest only lose balance.', 'yanet', 90, [.45, .3, .4], 40, 30, 14, { parts: 'yanet', short: 'Network', icon: 'ya_snare', knock: 0, radius: 0 });
  // X awakened, Giant Arrow Limbs (Nick: "covers the arms and legs with multiple layers of enormous arrow constructs, unleashes a relentless combination of punches, kicks, piercing strikes and projectile launches")
  // the combination: seconds after the wind-up, what, which side, share of the move's damage. A blow reaches its end HIT seconds after it starts
  const COMBO = [[0, 'punch', 1, 1], [.22, 'punch', -1, 1], [.44, 'punch', 1, 1], [.68, 'kick', 1, 1.6], [1.02, 'drill', 1, 2.1], [1.5, 'punch', -1, .44], [1.59, 'punch', 1, .44], [1.68, 'punch', -1, .44], [1.77, 'punch', 1, .44], [1.86, 'punch', -1, .44], [1.95, 'punch', 1, .44], [2.2, 'launch', 1, 2.8]];
  const HIT = { punch: .07, kick: .14, drill: .1, launch: .16 }, LONG = { punch: .22, kick: .34, drill: .46, launch: .5 };
  const REACH = { punch: 104, kick: 100, drill: 176, launch: 270 };
  const giantOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:yagiant';
  function limbs(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(130, mv.wu, 'sawtooth', .07, 240); W.noise(mv.wu, .08, 1800); }
    const t = p.t - mv.wu; if (t < 0) return;
    mv.n = mv.n || 0; mv.done = mv.done || 0;
    while (mv.n < COMBO.length && t >= COMBO[mv.n][0]) { const [, kind] = COMBO[mv.n++]; p.face = aim(p, REACH[kind], W); if (kind !== 'launch') W.walk(p, cos(p.face) * 6, sin(p.face) * 6); }
    while (mv.done < mv.n && t >= COMBO[mv.done][0] + HIT[COMBO[mv.done][1]]) {
      const [, kind, , share] = COMBO[mv.done++], c = cos(p.face), sn = sin(p.face), far = REACH[kind];
      const struck = W.targets().filter((e) => {
        const dx = e.x - p.x, dy = e.y - p.y, d = hypot(dx, dy), off = abs(wrapped(atan2(dy, dx) - p.face));
        if (kind === 'kick') return d < far + e.r && off < 1.7;
        if (kind === 'launch') return d < far + e.r && off < .75;
        const along = dx * c + dy * sn, side = abs(dy * c - dx * sn); return along > -e.r && along < far + e.r && side < (kind === 'drill' ? 22 : 26) + e.r;
      });
      // the drill bites three times
      for (let k = 0; k < (kind === 'drill' ? 3 : 1); k++) {
        const blow = () => { for (const e of struck) if (e.alive !== false) W.damage(e, { ...mv, atk: mv.atk * share / (kind === 'drill' ? 3 : 1), stag: round(mv.stag * min(2, share)), knock: kind === 'kick' || kind === 'launch' ? 160 : kind === 'drill' ? 20 : 12 }, atan2(e.y - p.y, e.x - p.x)); };
        if (k) W.later(k * .1, blow); else blow();
      }
      if (struck.length) { W.freeze(kind === 'punch' ? (share < 1 ? .02 : .06) : kind === 'launch' ? .2 : .09); }
      W.shake(kind === 'punch' ? (share < 1 ? 4 : 7) : kind === 'launch' ? 24 : 12);
    }
  }
  // the noise of it, for everybody who is near
  function limbSound(W) {
    for (const q of pirates(W)) {
      if (!giantOf(q) || hypot(q.x - W.player.x, q.y - W.player.y) > 420) continue;
      const m = q.move, t = q.t - m.wu; if (t < 0) continue;
      while ((m.heard || 0) < COMBO.length && t >= COMBO[m.heard || 0][0]) {
        const [, kind] = COMBO[m.heard || 0]; m.heard = (m.heard || 0) + 1;
        if (kind === 'punch') { W.noise(.12, .18, 900); W.tone(110, .12, 'square', .1, -60); W.tone(520, .08, 'triangle', .05, -300); }
        else if (kind === 'kick') { W.noise(.3, .18, 600); W.tone(70, .3, 'sine', .2, -30); W.shake(5); }
        else if (kind === 'drill') { W.tone(300, .45, 'sawtooth', .08, 900); W.noise(.45, .12, 3800); }
        else { W.noise(.7, .28, 3000); W.tone(60, .9, 'sine', .24, -20); W.tone(90, .5, 'square', .14, -50); W.tone(1500, .35, 'triangle', .07, -1100); W.later(.1, () => W.noise(.9, .22, 260)); }
      }
    }
  }
  // ---- the armour (Nick: cooler gauntlets and boots that fit the character; after his pictures: black coiled constructs, white arrow points) ----
  // Nick picked "layered arrow armour": arrow plates laid over one another. Models are pieces in art pixels, lit from the top left
  // and painted pixel by pixel onto the same 2 x 2 grid as the pirate; each angle and size is painted once and kept
  const A = { out: '#0b0d18', black: '#20243a', mid: '#3a4266', shine: '#8f9ac8', white: '#ffffff', paper: '#dfe3f2' };
  const TONES = ['#0b0d18', '#161a2c', '#262c48', '#46527e', '#8f9ac8', '#dfe3f2', '#ffffff'];
  const cyl = (x0, x1, r0, r1, o = {}) => ({ cyl: true, x0, x1, r0, r1, cy: 0, ...o });
  const plate = (pts, tone, o = {}) => ({ pts, tone, ...o });
  // an arrow plate: its back at u, its point at u + l, h to each side
  const chevron = (u, l, h) => plate([[u, -h], [u + l * .6, -h - 1], [u + l, 0], [u + l * .6, h + 1], [u, h], [u + l * .42, 0]], 2, { rim: 6, hi: 3 });
  const MODELS = {
    // the gauntlet: u from the elbow (0) to the arrow points over the knuckles (53)
    gauntlet: [plate([[6, -7], [-12, -22], [12, -9]], 5, { rim: 0 }), plate([[10, -8], [-4, -24], [18, -10]], 6, { rim: 0 }), plate([[6, 7], [-12, 22], [12, 9]], 4, { rim: 0 }),
      cyl(0, 26, 6, 9), chevron(0, 15, 8), chevron(7, 17, 10), chevron(15, 20, 12), cyl(27, 39, 11, 11.5, { round: 3 }),
      plate([[36, -12], [49, -8.5], [37, -5]], 6, { rim: 0 }), plate([[38, -5], [53, 0], [38, 5]], 6, { rim: 0 }), plate([[37, 5], [49, 8.5], [36, 12]], 5, { rim: 0 }),
      plate([[27, -5], [33, -5], [33, -9], [40, 0], [33, 9], [33, 5], [27, 5]], 4, { rim: 0, hi: 5 })],
    // the boot: (0, 0) is the sole under the ankle, u up the leg, the toes toward -v
    boot: [plate([[24, 8], [46, 22], [30, 3]], 6, { rim: 0 }), plate([[16, 8], [35, 23], [22, 3]], 5, { rim: 0 }), cyl(8, 36, 8.5, 10),
      plate([[37, -12], [29, -12], [22, 0], [29, 12], [37, 12], [32, 0]], 2, { rim: 6, hi: 3 }), plate([[28, -11], [20, -11], [13, 0], [20, 11], [28, 11], [23, 0]], 2, { rim: 6, hi: 3 }),
      cyl(-17, 9, 7, 9, { v: true, cy: 7, round: 3 }), plate([[-1, -13], [15, -13], [7, -34]], 6, { rim: 0 }), plate([[0, -6], [16, -6], [14, -13], [8, -10], [2, -13]], 2, { rim: 6, hi: 3 }), plate([[-2, -16], [1.5, -16], [1.5, 9], [-2, 9]], 6, { rim: 0 })],
    link: [chevron(0, 14, 9)],
    // for the bombardment: an arrow of the sky, its point at 236, and a small one, its point at 48
    great: [plate([[6, -5], [-22, -30], [30, -30], [54, -5]], 6, { rim: 0 }), plate([[6, 5], [-22, 30], [30, 30], [54, 5]], 4, { rim: 0 }), plate([[34, -5], [8, -24], [56, -24], [80, -5]], 2, { rim: 6 }), plate([[34, 5], [8, 24], [56, 24], [80, 5]], 2, { rim: 6 }),
      cyl(0, 170, 9, 10), chevron(64, 22, 11), chevron(90, 26, 13), chevron(118, 30, 15),
      plate([[150, -42], [236, 0], [150, 42], [170, 12], [164, 12], [164, -12], [170, -12]], 2, { rim: 6, hi: 3 }), plate([[174, -22], [220, 0], [174, 0]], 4, { rim: 0 }), plate([[174, 22], [220, 0], [174, 0]], 1, { rim: 0 })],
    dart: [plate([[0, -2], [-6, -8], [6, -8], [12, -2]], 6, { rim: 0 }), plate([[0, 2], [-6, 8], [6, 8], [12, 2]], 4, { rim: 0 }), cyl(0, 34, 2.4, 2.4), plate([[30, -8], [48, 0], [30, 8], [34, 2], [34, -2]], 2, { rim: 6 })],
    arrowW: [plate([[0, -2], [9, -2], [9, -5.5], [19, 0], [9, 5.5], [9, 2], [0, 2]], 6, { rim: 0 })],
    arrowB: [plate([[0, -2], [9, -2], [9, -5.5], [19, 0], [9, 5.5], [9, 2], [0, 2]], 2, { rim: 6 })],
  };
  // every arrow that flies is white paper like the basic ones (Nick), outlined in a darker shade of its own colour; the armour stays black
  const PALE = ['#5d668a', '#9aa4c2', '#c3cade', '#dce1ef', '#eef0f6', '#ffffff', '#ffffff'], FLIES = ['great', 'dart', 'arrowW', 'arrowB'];
  const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const rimDist = (x, y, p) => { let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const ax = p[j][0], ay = p[j][1], dx = p[i][0] - ax, dy = p[i][1] - ay, t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1); d = min(d, hypot(x - ax - dx * t, y - ay - dy * t)); } return d; };
  const SPR = new Map();
  function paintModel(name, ang, k) {
    const M = MODELS[name], c = cos(ang), sn = sin(ang), fl = c < -.05 ? -1 : 1, px = new Map();
    let x0 = 0, x1 = 0, y0 = 0, y1 = 0;
    for (const p of M) { let pts = p.pts; if (!pts) { const r = max(p.r0, p.r1), a = [p.x0, p.x1], b = [p.cy - r, p.cy + r]; pts = a.flatMap((u) => b.map((v) => (p.v ? [v, u] : [u, v]))); }
      for (const [u, v] of pts) { const x = (u * c - v * fl * sn) * k, y = (u * sn + v * fl * c) * k; x0 = min(x0, x); x1 = max(x1, x); y0 = min(y0, y); y1 = max(y1, y); } }
    x0 = Math.floor(x0) - 2; y0 = Math.floor(y0) - 2; x1 = Math.ceil(x1) + 2; y1 = Math.ceil(y1) + 2;
    const lit = (nx, ny, nz) => max(0, -.45 * (nx * c - ny * fl * sn) - .68 * (nx * sn + ny * fl * c) + .58 * nz);
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const u = (i * c + j * sn) / k, v = (-i * sn + j * c) / k * fl;
      for (let n = 0; n < M.length; n++) { const p = M[n]; let tone;
        if (p.cyl) { const a = p.v ? v : u, b = p.v ? u : v; if (a < p.x0 || a > p.x1) continue; let r = p.r0 + (p.r1 - p.r0) * (a - p.x0) / (p.x1 - p.x0); const rd = p.round ?? 1.6, e = min(a - p.x0, p.x1 - a); if (e < rd) r -= (rd - e) * .7; const d = (b - p.cy) / r; if (abs(d) > 1) continue;
          const nz = Math.sqrt(1 - d * d), na = e < rd ? (a - p.x0 < rd ? -.6 : .6) * (1 - e / rd) : 0, l = p.v ? lit(d, na, nz) : lit(na, d, nz); tone = l > .93 ? 5 : l > .74 ? 4 : l > .52 ? 3 : l > .25 ? 2 : 1; }
        else { if (!inside(u, v, p.pts)) continue; tone = p.tone; if (p.rim != null && rimDist(u, v, p.pts) < max(1.3, .8 / k)) tone = p.rim; else if (p.hi != null && lit(0, v > 0 ? .7 : -.7, .7) > .6) tone = p.hi; }
        px.set(i + ',' + j, [n, tone, i, j]);
      }
    }
    const cv = document.createElement('canvas'); cv.width = x1 - x0 + 1; cv.height = y1 - y0 + 1; const g = cv.getContext('2d');
    const tones = FLIES.includes(name) ? PALE : TONES, dot = (i, j, t) => { g.fillStyle = tones[t]; g.fillRect(i - x0, j - y0, 1, 1); };
    for (const [, , i, j] of px.values()) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!px.has((i + a) + ',' + (j + b))) dot(i + a, j + b, 0);
    for (const [n, tone, i, j] of px.values()) { const up = px.get(i + ',' + (j - 1)), side = px.get((i - 1) + ',' + j); dot(i, j, (up && up[0] > n) || (side && side[0] > n) ? 0 : tone); }
    return { cv, x0, y0 };
  }
  // one model with its own (0, 0) at (x, y), turned by ang; k = art pixels for each of the model's units
  function model(g, name, x, y, ang, k) {
    const q = round(ang / (PI / 24)), size = max(2, round(k * 12)), key = name + ((q % 48) + 48) % 48 + ':' + size;
    let S = SPR.get(key); if (!S) { if (SPR.size > 600) SPR.clear(); SPR.set(key, S = paintModel(name, q * PI / 24, size / 12)); }
    const smooth = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(S.cv, ev(x) + S.x0 * 2, ev(y) + S.y0 * 2, S.cv.width * 2, S.cv.height * 2); g.imageSmoothingEnabled = smooth;
  }
  // worn, at rest, they are drawn pixel by pixel at the pirate's own size (facing right): k edge, b black, m lit, w white
  const WORN = {
    gauntlet: ['w.kkkk..', '.wkbbbk.', 'kkwbbwbk', 'kbbwbbwk', 'kkwbbwbk', '.wkbbbk.', 'w..kk...'],
    boot: ['.kkkk..', 'kwwwwk.', '.kbbk..', 'wkbbk..', '.kwwkk.', '.kbbbwk', '.kkkkkk'],
  };
  const INK = { k: A.out, b: A.black, m: A.mid, w: A.white };
  // (x, y) = the middle of the picture; dir -1 = facing left
  function worn(g, M, x, y, dir) { const w = M[0].length, x0 = ev(x - w), y0 = ev(y - M.length); M.forEach((row, j) => { for (let i = 0; i < w; i++) { const col = INK[row[dir > 0 ? i : w - 1 - i]]; if (col) { g.fillStyle = col; g.fillRect(x0 + i * 2, y0 + j * 2, 2, 2); } } }); }
  // the gauntlet with the middle of its fist at (x, y)
  const fist = (g, x, y, ang, k) => model(g, 'gauntlet', x - cos(ang) * 66 * k, y - sin(ang) * 66 * k, ang, k);
  // the limb that carries it out from the body: arrow plates one after another, growing as they go, each pointing on
  function coilArm(g, ax, ay, bx, by, k) {
    const d = hypot(bx - ax, by - ay); if (d < 6) return; const ang = atan2(by - ay, bx - ax), n = max(1, Math.ceil(d / (13 * k + 4)));
    for (let i = 0; i < n; i++) model(g, 'link', ax + (bx - ax) * i / n, ay + (by - ay) * i / n, ang, k * (.55 + .45 * (i + 1) / n));
  }
  // arrows thrown out of a blow, all round it
  function arrowBurst(g, x, y, u, size, seed) {
    if (u < 0 || u >= 1) return; const n = size >= 40 ? 12 : size >= 24 ? 9 : 5;
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + rnd(seed + i) * .5, d = size * (.7 + ease(u) * (1.3 + rnd(seed + i * 3))); model(g, i % 2 ? 'arrowB' : 'arrowW', x + cos(a) * d, y + sin(a) * d * .75, atan2(sin(a) * .75, cos(a)), min(1.1, size / 44) * (1 - u * .6)); }
  }
  // ---- the effects ----
  const star = (g, x, y, r, n, turn, col, rim, inner = .34) => { const P = []; for (let i = 0; i < n * 2; i++) { const a = turn + i * PI / n, q = i % 2 ? r * inner : r * (.7 + .5 * rnd(i * 3.1 + turn * 7)); P.push([x + cos(a) * q, y + sin(a) * q * .85]); } fill(g, P, col, rim); };
  const wave = (g, x, y, r, col, w, flat = .7) => { g.fillStyle = col; const n = max(24, round(r * .9)); for (let i = 0; i < n; i++) { if (w < 4 && i % 7 === 0) continue; const a = i / n * PI * 2; g.fillRect(ev(x + cos(a) * r), ev(y + sin(a) * r * flat), w, w); } };
  // a blow lands: a jagged star in black and white, a ring, splinters of paper thrown out. u goes 0..1
  function impact(g, x, y, u, size, ang, seed) {
    if (u < 0 || u >= 1) return;
    if (u < .45) { const r = size * (1.15 - u * .7); star(g, x, y, r * 1.25, 10, seed + u, A.out, null); star(g, x, y, r, 10, seed + u, A.white, A.out); star(g, x, y, r * .45, 7, seed - u, A.black, null, .5); }
    wave(g, x, y, size * (.6 + u * 1.9), A.white, u < .5 ? 4 : 2); if (u > .2) wave(g, x, y, size * (.3 + u * 1.4), A.black, 2);
    for (let i = 0; i < 16; i++) { const a = ang + (rnd(seed + i) - .5) * 3.6, d = size * (.5 + u * (1.4 + rnd(seed + i * 5) * 1.6)), l = size * .5 * (1 - u); paper(g, [[x + cos(a) * d, y + sin(a) * d * .8], [x + cos(a) * (d + l + 5), y + sin(a) * (d + l + 5) * .8]], 3, 8 * (1 - u) + 3, 7); }
    if (size >= 17) arrowBurst(g, x, y, u, size, seed);
  }
  function speedLines(g, x, y, ang, len, spread, n, seed, dim = A.out) {
    const c = cos(ang), sn = sin(ang);
    for (let i = 0; i < n; i++) { const o = (rnd(seed + i * 1.7) - .5) * spread, back = 8 + rnd(seed + i * 4.3) * len * .5, l = len * (.25 + rnd(seed + i * 8.9) * .6); g.fillStyle = i % 3 ? A.white : dim; for (let d = 0; d < l; d += 2) g.fillRect(ev(x - c * (back + d) - sn * o), ev(y - sn * (back + d) + c * o), 2, 2); }
  }
  // the ground splits where a heavy blow lands
  function splits(g, x, y, r, u, seed) {
    if (u < 0 || u >= 1) return; g.save(); g.globalAlpha = u > .7 ? (1 - u) / .3 : 1;
    for (let i = 0; i < 7; i++) { let a = i / 7 * PI * 2 + rnd(seed + i), px = x, py = y; const P = [[px, py]]; for (let k = 0; k < 4; k++) { a += (rnd(seed + i * 9 + k) - .5) * 1.1; px += cos(a) * r / 4; py += sin(a) * r / 4 * .6; P.push([px, py]); }
      for (let k = 1; k < P.length; k++) { const n = max(1, round(hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]) / 2)), w = k < 3 ? 4 : 2; for (let t = 0; t <= n; t++) { g.fillStyle = A.out; g.fillRect(ev(P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t / n), ev(P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t / n), w, w); } } }
    g.restore();
  }
  const LAUNCH = COMBO[COMBO.length - 1];
  const ease = (u) => 1 - (1 - clamp(u, 0, 1)) ** 3;
  // where a blow ends
  const endOf = (q, b) => { const [t0, kind, side] = b, c = cos(q.face), sn = sin(q.face), far = kind === 'drill' ? 146 : kind === 'punch' ? (b[3] < 1 ? 80 + rnd(t0 * 31) * 34 : 104) : kind === 'kick' ? 62 : 112, o = kind === 'punch' ? side * (b[3] < 1 ? 8 + rnd(t0 * 17) * 22 : 7) : 0; return [q.x + c * far - sn * o, q.y - 18 + sn * far * .8 + c * o * .8]; };
  function giantUnder(g, q) {
    const m = q.move, t = q.t - m.wu;
    for (const b of COMBO) { if (b[3] < 1) continue; const u = (t - b[0] - HIT[b[1]]) / 1.1; if (u < 0 || u >= 1) continue; const [x, y] = b[1] === 'kick' ? [q.x + cos(q.face) * 40, q.y] : endOf(q, b); splits(g, x, y + 18, b[1] === 'launch' ? 90 : 34 + b[3] * 8, u, b[0] * 100 + 3); if (u < .35) wave(g, x, y + 18, 20 + u * (b[1] === 'launch' ? 420 : 150), A.white, 2, .45); }
  }
  function giantLimbs(add, g, q, now) {
    const m = q.move, t = q.t - m.wu, grow = ease(q.t / (m.wu * .9)), a = q.face, c = cos(a), sn = sin(a), face = c >= -.05 ? 1 : -1;
    const fade = clamp((t - m.act - m.rec * .3) / (m.rec * .7), 0, 1); if (fade >= 1) return;
    let live = null; for (const b of COMBO) if (t >= b[0] - .02 && t < b[0] + LONG[b[1]]) live = b;
    const size = (.35 + .65 * grow) * (1 - fade * .7);
    for (const side of [1, -1]) { // side 1 = the near hand and foot, -1 = the far ones
      const near = side > 0, shx = q.x + face * (near ? -2 : 4) - sn * 3 * side, shy = q.y - 24 + (near ? 1 : -2);
      // at rest the fist is worn on the hand, hanging a little forward
      const rest = [q.x + face * (near ? 7 : -8), q.y - (near ? 17 : 19)], down = face > 0 ? .6 : PI - .6;
      let fx = rest[0], fy = rest[1], ang = down, k = .3 * size, out = 0, drill = false, ghosts = null;
      const mine = live && (live[1] === 'launch' || (live[1] !== 'kick' && live[2] === side));
      if (mine) {
        const [t0, kind] = live, d = t - t0, hitAt = HIT[kind], [ex, ey] = endOf(q, live), peak = kind === 'punch' ? (live[3] < 1 ? .75 : 1) : kind === 'drill' ? .95 : 1.35;
        const where = (dd) => { const u = dd < hitAt ? ease(dd / hitAt) : dd < LONG[kind] * .7 ? 1 : 1 - ease((dd - LONG[kind] * .7) / (LONG[kind] * .3)); const back = dd < hitAt * .35 ? -10 : 0, ox = kind === 'launch' ? -sn * 15 * side : 0, oy = kind === 'launch' ? c * 11 * side : 0; return [rest[0] + (ex + ox - rest[0]) * u + c * back, rest[1] + (ey + oy - rest[1]) * u + sn * back, u]; };
        [fx, fy, out] = where(d); ang = down + wrapped(a - down) * min(1, out * 2.5); k = (.3 + (peak - .3) * out) * size; drill = kind === 'drill';
        if (d < hitAt + .05) ghosts = [where(max(0, d - .045)), where(max(0, d - .025))];
      }
      const front = near ? sn > -.75 : sn < -.75;
      add(q.y + (front ? 4 : -4), () => {
        if (out > .08) { const ex = fx - cos(ang) * 60 * k, ey = fy - sin(ang) * 60 * k; if ((ex - shx) * cos(ang) + (ey - shy) * sin(ang) > 0) coilArm(g, shx, shy, ex, ey, k * .9); }
        if (ghosts) { g.save(); ghosts.forEach(([gx, gy], i) => { g.globalAlpha = .22 + i * .2; fist(g, gx, gy, ang, k * (.8 + i * .1)); }); g.restore(); speedLines(g, fx, fy, ang, 110, 60 * k, 14, floor(now / 35) + side); }
        if (drill) { // the fist spins inside a cone of turning paper
          const tip = 66 * k; for (let i = 0; i < 3; i++) { const P = []; for (let j = 0; j <= 16; j++) { const u = j / 16, w = u * PI * 3 + now / 30 + i * 2.09, r = 28 * k * (1 - u * .85); P.push([fx + c * (u * tip - 8) - sn * sin(w) * r, fy + sn * (u * tip - 8) + c * sin(w) * r]); } paper(g, P, 4, 10, 9); }
          for (let i = 0; i < 4; i++) { const u = ((now / 160 + i / 4) % 1), r = 8 + u * 26; for (let j = 0; j < 20; j++) { const w = j / 20 * PI * 2; g.fillStyle = i % 2 ? A.white : A.shine; g.fillRect(ev(fx + c * (20 - u * 70) - sn * sin(w) * r + c * cos(w) * r * .3), ev(fy + sn * (20 - u * 70) + c * sin(w) * r + sn * cos(w) * r * .3), 2, 2); } }
        }
        if (out > .06) fist(g, fx, fy, ang + (drill ? sin(now / 25) * .12 : 0), k); else if (grow > .5 && fade < .5) worn(g, WORN.gauntlet, fx, fy, face);
      });
    }
    // boots, worn on the feet; the near one does the kicking
    for (const side of [1, -1]) {
      const near = side > 0; let fx = q.x + face * (near ? -3 : 6), fy = q.y - (near ? 6 : 8), k = 0, kick = false;
      if (live && live[1] === 'kick' && live[2] === side) {
        const d = t - live[0], u = ease(d / (HIT.kick * 1.7)), w = a - face * 2 + face * 3.1 * u, far = 16 + 46 * sin(clamp(d / LONG.kick, 0, 1) * PI); kick = true;
        fx = q.x + cos(w) * far; fy = q.y - 14 + sin(w) * far * .7; k = (.3 + .8 * sin(clamp(d / LONG.kick, 0, 1) * PI)) * size;
      }
      add(q.y + (kick ? 8 : near ? 2 : -2), () => {
        if (kick) { const d = t - live[0], u = ease(d / (HIT.kick * 1.7)), w1 = a - face * 2 + face * 3.1 * u, w0 = a - face * 2 + face * 3.1 * max(0, u - .55);
          if (d < LONG.kick * .8) { const P = [], Q = []; for (let i = 0; i <= 14; i++) { const w = w0 + (w1 - w0) * i / 14, thick = 26 * sin(i / 14 * PI * .9); P.push([q.x + cos(w) * 84, q.y - 14 + sin(w) * 58]); Q.push([q.x + cos(w) * (84 - thick), q.y - 14 + sin(w) * (58 - thick * .7)]); } fill(g, [...P, ...Q.reverse()], A.white, A.out); wave(g, q.x, q.y, 40 + u * 56, A.white, 2, .45); }
          } // the leg, the boot on the end of it, its own (0, 0) under the foot
        if (kick) { const hx = q.x, hy = q.y - 13, up = atan2(hy - fy, hx - fx), sx = fx - cos(up) * 16 * k, sy = fy - sin(up) * 16 * k, bx = sx + cos(up) * 66 * k, by = sy + sin(up) * 66 * k;
          if ((bx - hx) * -cos(up) + (by - hy) * -sin(up) > 0) coilArm(g, hx, hy, bx, by, k * .9);
          model(g, 'boot', sx, sy, up, k); }
        else if (grow > .5 && fade < .5) worn(g, WORN.boot, fx, fy, face);
      });
    }
    // every blow that has landed, each with its burst; the small quick ones bring a crowd of fists with them
    add(q.y + 70, () => {
      for (const b of COMBO) { const d = t - b[0] - HIT[b[1]]; if (d < 0 || d > .3 || b[1] === 'launch') continue; const [x, y] = endOf(q, b); impact(g, x + c * 16, y + sn * 12, d / .24, b[1] === 'kick' ? 34 : b[1] === 'drill' ? 30 : b[3] < 1 ? 17 : 28, a, floor(b[0] * 97)); if (b[1] === 'drill') for (const l of [.08, .16]) impact(g, x + c * 34, y + sn * 26, (d - l) / .22, 24, a, floor(l * 911)); }
      if (t > 1.48 && t < 2.08) for (let i = 0; i < 7; i++) { const s0 = floor(now / 55) * 13 + i * 7, far = 34 + rnd(s0) * 66, o = (rnd(s0 + 1) - .5) * 68, x = q.x + c * (far + 14) - sn * o, y = q.y - 20 + sn * far * .8 + c * o * .7; g.save(); g.globalAlpha = .4 + rnd(s0 + 2) * .4; speedLines(g, x, y, a, 40, 10, 4, s0); fist(g, x, y, a + (rnd(s0 + 3) - .5) * .3, .35 + rnd(s0 + 4) * .25); g.restore(); if (i < 3) impact(g, x + c * 14, y + sn * 10, rnd(s0 + 5), 12, a, s0); }
      // the end: both fists as one, the burst, and five great arrows out of it
      const u = (t - LAUNCH[0] - HIT.launch) / .34;
      if (u >= 0 && u < 1.5) {
        const [x, y] = endOf(q, LAUNCH);
        for (let i = -2; i <= 2; i++) { const w = a + i * .27, head = 30 + min(1.1, u) * 300, tail = 20 + max(0, u - .3) * 290; if (head - tail < 30) continue; const P = [[x + cos(w) * tail, y + sin(w) * tail * .8], [x + cos(w) * head, y + sin(w) * head * .8]]; paper(g, P, i ? 9 : 16, i ? 28 : 46, i ? 24 : 38); speedLines(g, P[1][0], P[1][1], w, 60, 26, 7, floor(now / 40) + i); }
        impact(g, x, y, u / .9, 66, a, 411); impact(g, x + c * 30, y + sn * 22, (u - .2) / .8, 40, a, 77);
        if (u < .9) { wave(g, x, y, 40 + u * 240, A.white, 6); wave(g, x, y, 20 + u * 170, A.black, 4); }
      }
      // while it gathers, black and white paper flies in to the hands and feet
      if (grow < .8) for (let i = 0; i < 30; i++) { const w = i * 2.4 + now / 300, r = 90 * (1 - grow) + 6, tx = q.x + (i % 4 < 2 ? face * 8 : 0), ty = q.y - (i % 4 < 2 ? 14 : 2); paper(g, [[tx + cos(w) * (r + 12), ty + sin(w) * (r + 12) * .7], [tx + cos(w) * r, ty + sin(w) * r * .7]], 3, 8, 7); }
    });
    // the armour closes: the burst goes off behind the pirate, never over them
    if (q.t > m.wu * .85 && t < .2) add(q.y - 8, () => impact(g, q.x, q.y - 16, (q.t - m.wu * .85) / .3, 34, -PI / 2, 5));
  }
  // the whole screen for the last blow, as on a printed page: dark, with lines rushing in to where it lands, then a white flash
  function impactFrame(g, q, W) {
    const m = q.move, d = q.t - m.wu - LAUNCH[0] - HIT.launch; if (d < -.03 || d > .3 || hypot(q.x - W.player.x, q.y - W.player.y) > 420) return;
    const V = W.view(), [x, y] = endOf(q, LAUNCH), far = hypot(V.w, V.h);
    g.save();
    if (d < .12) { g.globalAlpha = .72; g.fillStyle = A.out; g.fillRect(V.x, V.y, V.w, V.h); g.globalAlpha = 1; const seed = d < .06 ? 1 : 9;
      for (let i = 0; i < 46; i++) { const a = rnd(seed + i * 2.7) * PI * 2, r = 70 + rnd(seed + i * 5.1) * 90, w = .006 + rnd(seed + i) * .016; fill(g, [[x + cos(a) * r, y + sin(a) * r * .8], [x + cos(a - w) * far, y + sin(a - w) * far], [x + cos(a + w) * far, y + sin(a + w) * far]], A.white); }
      star(g, x, y, 84, 14, seed, A.white, A.out); star(g, x, y, 40, 9, seed + 1, A.out, null, .5);
    } else { g.globalAlpha = max(0, .7 * (1 - (d - .12) / .18)); g.fillStyle = A.white; g.fillRect(V.x, V.y, V.w, V.h); }
    g.restore();
  }
  // ---- C awakened, Arrow Armageddon (Nick: "creates gigantic arrows across the sky above an entire island and rains them down with tremendous
  // force. The bombardment destroys settlements, pierces mountains and devastates the island before a colossal final arrow strikes its centre") ----
  // t = seconds after the wind-up. Five waves hurt everybody in reach while the great arrows fall, then the colossal one strikes
  const SKY = { reach: 900, away: 430, view: 3.2, first: 1.25, gap: .085, fall: .2, final: 4.5, life: 6.6, hits: [[1.45, 90, 20], [1.95, 90, 20], [2.45, 90, 20], [2.95, 90, 20], [3.45, 90, 20], [4.5, 300, 60]] };
  const armageddon = K.move('Arrow Armageddon', 'Great arrows fill the sky over the whole island and fall on everybody, five waves of them, and then one colossal arrow strikes its middle. You are free to fight meanwhile. Bosses only lose balance.', 'yasky', 90, [1.2, .4, .6], 60, 20, 60, { short: 'Armageddon', parts: 'yasky', icon: 'ya_rain', knock: 1, pierce: .5 });
  const onDawn = (W) => { const P = W.place(); return !!P && P.id === 'dawn'; };
  // where the great arrows come down, from the middle of it all: the same for everybody
  const DROPS = Array.from({ length: 28 }, (_, i) => { const d = Math.sqrt((i + .6) / 28), a = i * 2.4; return { x: cos(a) * d * 500, y: sin(a) * d * 300, i, at: 0, k: .4 + rnd(i * 3.7) * .2 }; });
  DROPS.map((d) => d).sort((a, b) => rnd(a.i * 9.1) - rnd(b.i * 9.1)).forEach((d, n) => { d.at = SKY.first + n * SKY.gap; });
  const DIR = PI / 2 - .3, DX = cos(DIR), DY = sin(DIR);
  const skying = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:yasky';
  function summon(p, m, dt, W) {
    if (!m.hum) { m.hum = 1; W.tone(70, m.wu, 'sawtooth', .09, 260); W.noise(m.wu, .1, 2400); }
    if (m.done || p.t < m.wu) return; m.done = 1; p.yaSky = { x: round(p.x), y: round(p.y), t: p.t - m.wu, n: 0, m };
  }
  function skyTick(p, dt, W) {
    const s = p.yaSky; if (!s) return; s.t += dt;
    while (s.n < SKY.hits.length && s.t >= SKY.hits[s.n][0]) {
      const [, dmg, stag] = SKY.hits[s.n]; s.n++; const b = { ...s.m, dmg, stag, atk: W.abilityDamage(window.COMBAT.FRUITS.ya, { dmg }), knock: s.n === SKY.hits.length ? 220 : 1 }, dawn = onDawn(W);
      for (const t of W.targets()) if (t.alive !== false && hypot(t.x - s.x, t.y - s.y) - t.r <= (dawn ? SKY.reach : SKY.away) && (dawn || W.clear(s.x, s.y, t.x, t.y))) W.damage(t, b, atan2(t.y - s.y, t.x - s.x));
    }
    if (s.t >= SKY.life) p.yaSky = null;
  }
  function skyOf(q, W, now) {
    if (skying(q) && q.t < q.move.wu) return { x: q.x, y: q.y, t: q.t - q.move.wu };
    if (q === W.player) return q.yaSky || null;
    const f = q.fk; if (q.fruit !== 'ya' || !Array.isArray(f) || f.length < 8 || f[7] < 0) { q.yaFrom = null; return null; } if (q.yaSk !== f) { q.yaSk = f; q.yaSat = now; }
    if (!q.yaFrom) q.yaFrom = { x: q.x, y: q.y }; // where they stood when their sky was first seen
    const t = f[7] + min(.3, (now - q.yaSat) / 1000); return t < SKY.life ? { x: q.yaFrom.x, y: q.yaFrom.y, t } : null;
  }
  const skies = (W, now) => pirates(W).map((q) => skyOf(q, W, now)).filter(Boolean);
  // on Dawn Island it all lies over the island's middle, wherever you stand on it
  const heart = (s, W) => { const P = W.place(); return onDawn(W) ? [P.w * window.PLACES.TS / 2, P.h * window.PLACES.TS / 2] : [s.x, s.y]; };
  const scale = (W) => (onDawn(W) ? 1 : .5);
  const fadeOf = (t) => clamp((t - (SKY.life - .8)) / .8, 0, 1);
  const oval = (g, x, y, rx, ry, col) => { g.fillStyle = col; for (let j = -ry; j <= ry; j += 2) { const w = rx * Math.sqrt(max(0, 1 - (j / ry) ** 2)); g.fillRect(ev(x - w), ev(y + j), ev(w * 2), 2); } };
  function crater(g, x, y, r, seed) { oval(g, x, y, r * 1.25, r * .62, '#c9a86a'); oval(g, x, y + 2, r, r * .5, '#4a3a2c'); oval(g, x, y + 4, r * .62, r * .3, A.out); for (let i = 0; i < 9; i++) { const a = rnd(seed + i) * PI * 2, d = r * (1.1 + rnd(seed + i * 3) * .6); g.fillStyle = A.out; g.fillRect(ev(x + cos(a) * d) - 2, ev(y + sin(a) * d * .55) - 2, 8, 6); g.fillStyle = i % 2 ? '#8f8a80' : '#c9a86a'; g.fillRect(ev(x + cos(a) * d), ev(y + sin(a) * d * .55), 4, 2); } }
  // on the ground: the shadow of what is coming, then what it leaves behind
  function skyUnder(g, now, W) {
    for (const s of skies(W, now)) {
      const t = s.t, [cx, cy] = heart(s, W), k = scale(W), V = W.view(), dim = clamp((t + 1.2) / .6, 0, 1) * (1 - fadeOf(t));
      g.fillStyle = `rgba(11,13,24,${(.32 * dim).toFixed(3)})`; g.fillRect(V.x, V.y, V.w, V.h); // the ground darkens, so the white arrows stand out
      g.save(); g.globalAlpha = 1 - fadeOf(t);
      for (const d of DROPS) { const x = cx + d.x * k, y = cy + d.y * k, u = t - d.at;
        if (u < -.6 || (u > 0 && t < 0)) continue;
        if (u < 0) { oval(g, x, y, (14 + 30 * (1 + u / .6)) * d.k * k * 1.6, (7 + 15 * (1 + u / .6)) * d.k * k * 1.6, 'rgba(11,13,24,.45)'); wave(g, x, y, 34 * k, A.white, 2, .5); }
        else { crater(g, x, y, 34 * d.k * 1.5 * k, d.i * 31); splits(g, x, y, 90 * d.k * k, min(.6, u * .5), d.i * 57); }
      }
      const c = t - SKY.final;
      if (c > -1.1 && c < 0) { const u = 1 + c / 1.1; oval(g, cx, cy, 40 + u * 190 * k, 20 + u * 100 * k, 'rgba(11,13,24,.5)'); wave(g, cx, cy, (330 - u * 200) * k, A.white, 4, .55); }
      if (c >= 0) { const grow = min(1, c / .35);
        crater(g, cx, cy, 190 * k * grow, 7);
        for (let i = 0; i < 12; i++) { let a = i / 12 * PI * 2 + rnd(i * 3.3), x = cx, y = cy; const len = (330 + rnd(i * 7) * 250) * k * grow; for (let d = 0; d < len; d += 14) { a += (rnd(i * 41 + d) - .5) * .6; const nx = x + cos(a) * 14, ny = y + sin(a) * 9, w = d < len * .4 ? 8 : d < len * .75 ? 4 : 2; for (let q = 0; q <= 7; q++) { const qx = ev(x + (nx - x) * q / 7), qy = ev(y + (ny - y) * q / 7); g.fillStyle = A.shine; g.fillRect(qx, qy + w, w, 2); g.fillStyle = A.out; g.fillRect(qx, qy, w, w); } x = nx; y = ny; } } }
      g.restore();
    }
  }
  // one great arrow with its point at (x, y), the ground at line: what is below the ground is inside it
  function planted(g, name, len, x, y, ang, k, line) {
    g.save(); if (line != null) { g.beginPath(); g.rect(x - 700, line - 1400, 1400, 1400); g.clip(); }
    model(g, name, x - cos(ang) * len * k * 2, y - sin(ang) * len * k * 2, ang, k); g.restore();
  }
  // what stands on the island and falls into it, sorted with everybody
  function skyThings(add, g, now, W) {
    for (const s of skies(W, now)) {
      const t = s.t, [cx, cy] = heart(s, W), k = scale(W), alpha = 1 - fadeOf(t);
      for (const d of DROPS) { const x = cx + d.x * k, y = cy + d.y * k; if (t >= d.at && t < SKY.final + .08) add(y, () => { g.globalAlpha = alpha; planted(g, 'great', 236, x + DX * 34, y + DY * 34, DIR, d.k * k, y + 4); g.globalAlpha = 1; }); }
      if (t >= SKY.final) add(cy + 6, () => { g.globalAlpha = alpha; planted(g, 'great', 236, cx + 36, cy + 90 * k, PI / 2 - .16, 1.9 * k, cy + 26 * k); g.globalAlpha = 1; });
    }
  }
  const burstOfEarth = (g, x, y, u, r, seed) => { if (u < 0 || u >= 1) return; for (let i = 0; i < 18; i++) { const a = rnd(seed + i) * PI * 2, d = r * (.3 + ease(u) * (.6 + rnd(seed + i * 3))), h = sin(u * PI) * r * (.4 + rnd(seed + i * 7)), qx = ev(x + cos(a) * d), qy = ev(y + sin(a) * d * .55 - h), z = 4 + 2 * floor(rnd(seed + i * 5) * 3) * (1 - u > .4 ? 1 : 0); g.fillStyle = A.out; g.fillRect(qx - 2, qy - 2, z + 4, z + 4); g.fillStyle = ['#6d8f43', '#c9a86a', '#8f8a80'][i % 3]; g.fillRect(qx, qy, z, z); }
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + rnd(seed), d = r * (.4 + u * .9), q = r * .34 * (1 - u * .6); g.save(); g.globalAlpha *= .75 * (1 - u); oval(g, x + cos(a) * d, y + sin(a) * d * .5 - u * 18, q, q * .7, '#e8dcc0'); g.restore(); } };
  // the sky: over everybody
  function skyOver(g, now, W) {
    for (const s of skies(W, now)) {
      const t = s.t, [cx, cy] = heart(s, W), k = scale(W), V = W.view();
      // the wind-up: arrows climb out of the ground round the pirate into the sky
      if (t < .2) for (let i = 0; i < 40; i++) { const u = ((t + 1.2) * 1.7 + rnd(i)) % 1; if (t + 1.2 < rnd(i * 5) * .5) continue; const x = s.x + (rnd(i * 3) - .5) * 150, y = s.y + (rnd(i * 7) - .5) * 50 - u * u * 620; model(g, 'dart', x, y + 48, -PI / 2, .7 + rnd(i * 9) * .5); for (let d = 0; d < 60 * u; d += 2) { g.fillStyle = d < 24 ? A.white : '#c3cade'; g.fillRect(ev(x), ev(y + 52 + d), 2, 2); } }
      // the small rain, everywhere at once
      if (t > SKY.first - .2 && t < SKY.final - .5) for (let i = 0; i < 110; i++) {
        const per = .5, at = t - i / 110 * per; const cyc = floor(at / per), a = at - cyc * per, sd = i * 61 + cyc * 977;
        const an = rnd(sd) * PI * 2, d = Math.sqrt(rnd(sd + 1)), x = cx + cos(an) * d * 560 * k, y = cy + sin(an) * d * 340 * k;
        if (a < .2) { const u = 1 - a / .2, hx = x - DX * 380 * u, hy = y - DY * 380 * u; for (let q = 0; q < 70; q += 2) { g.fillStyle = q < 30 ? A.white : '#c3cade'; g.fillRect(ev(hx - DX * (q + 60)), ev(hy - DY * (q + 60)), 2, 2); } planted(g, 'dart', 48, hx, hy, DIR, .7); }
        else if (a < .34) { const u = (a - .2) / .14; wave(g, x, y, 6 + u * 24, A.white, 2, .55); planted(g, 'dart', 48, x + DX * 14, y + DY * 14, DIR, .7, y); }
      }
      // the great ones: hanging in the sky, then falling one after another
      for (const d of DROPS) {
        const x = cx + d.x * k, y = cy + d.y * k, u = t - d.at, born = .05 + d.i * .03;
        if (u < -SKY.fall) { if (t < born) continue; const a = t - born, hang = 330, bob = sin(now / 260 + d.i) * 6, hx = x - DX * hang, hy = y - DY * hang + bob;
          planted(g, 'great', 236, hx, hy, DIR, d.k * k * (.3 + .7 * ease(a / .25)));
          if (a < .22) { star(g, hx - DX * 130 * d.k, hy - DY * 130 * d.k, 70 * d.k * (1 - a / .22), 8, d.i, A.white, A.out); }
        } else if (u < 0) { const q = -u / SKY.fall, hx = x - DX * 330 * q, hy = y - DY * 330 * q; speedLines(g, hx - DX * 200 * d.k, hy - DY * 200 * d.k, DIR, 200, 90 * d.k, 14, d.i * 13, '#c3cade'); planted(g, 'great', 236, hx, hy, DIR, d.k * k); }
        else if (u < .55) { if (u < .14) { star(g, x, y, 120 * d.k * k * (1 - u * 3), 11, d.i, A.out, null); star(g, x, y, 96 * d.k * k * (1 - u * 3), 11, d.i, A.white, A.out); }
          if (u < .4) { wave(g, x, y, (30 + u * 320) * d.k * k * 1.4, A.white, 4, .55); wave(g, x, y, (10 + u * 220) * d.k * k, A.black, 2, .55); }
          burstOfEarth(g, x, y, u / .55, 110 * d.k * k, d.i * 71); }
      }
      // the colossal one
      const c = t - SKY.final;
      if (c > -.95 && c < 0) { const q = c > -.25 ? -c / .25 * .55 : .55 + (-.25 - c) * .4, x = cx + 36 - cos(PI / 2 - .16) * 620 * q, y = cy + 90 * k - sin(PI / 2 - .16) * 620 * q;
        speedLines(g, x, y - 380 * k, PI / 2 - .16, 420, 320 * k, c > -.25 ? 60 : 24, floor(now / 45), '#c3cade'); planted(g, 'great', 236, x, y, PI / 2 - .16, 1.9 * k);
        if (c < -.25) for (let i = 0; i < 3; i++) wave(g, x - 30, y - (200 + i * 110) * k, (90 + i * 24 + sin(now / 90 + i) * 8) * k, i % 2 ? A.shine : A.white, 4, .3); }
      if (c >= 0 && c < 1.4) {
        for (let i = 0; i < 3; i++) { const u = (c - i * .14) / .8; if (u > 0 && u < 1) { wave(g, cx, cy, (80 + ease(u) * 700) * k, A.white, u < .5 ? 8 : 4, .6); wave(g, cx, cy, (50 + ease(u) * 640) * k, A.black, 4, .6); } }
        // its blast breaks every other arrow off the island: it is left standing alone
        for (const d of DROPS) burstOfEarth(g, cx + d.x * k, cy + d.y * k, (c - .08) / .7, 70 * k, d.i * 19);
        burstOfEarth(g, cx, cy, c / 1.1, 420 * k, 991); burstOfEarth(g, cx, cy, (c - .1) / 1.2, 260 * k, 313);
        if (c < .9) arrowBurst(g, cx, cy, c / .9, 150 * k, 5);
        // the blow itself, printed over the whole screen: dark, lines rushing in, then white
        if (c < .16) { const far = hypot(V.w, V.h), seed = c < .08 ? 1 : 9; g.fillStyle = 'rgba(11,13,24,.7)'; g.fillRect(V.x, V.y, V.w, V.h);
          for (let i = 0; i < 46; i++) { const a = rnd(seed + i * 2.7) * PI * 2, r = 150 + rnd(seed + i * 5.1) * 180, w = .006 + rnd(seed + i) * .016; fill(g, [[cx + cos(a) * r, cy + sin(a) * r * .7], [cx + cos(a - w) * far, cy + sin(a - w) * far], [cx + cos(a + w) * far, cy + sin(a + w) * far]], A.white); }
          star(g, cx, cy, 220 * k, 16, seed, A.white, A.out); star(g, cx, cy, 100 * k, 10, seed + 1, A.out, null, .5); }
        else if (c < .5) { g.fillStyle = `rgba(255,255,255,${(.75 * (1 - (c - .16) / .34)).toFixed(3)})`; g.fillRect(V.x, V.y, V.w, V.h); }
      }
    }
  }
  // the noise and the shake of it, for whoever is near enough
  function skySound(W) {
    const now = performance.now();
    for (const q of pirates(W)) {
      const s = skyOf(q, W, now); if (!s) { q.yaHeard = null; continue; }
      const was = q.yaHeard == null ? -9 : q.yaHeard, t = s.t, mine = q === W.player; q.yaHeard = t; if (hypot(s.x - W.player.x, s.y - W.player.y) > 1000) continue;
      if (was < 0 && t >= 0) { [392, 523, 784].forEach((f, j) => W.tone(f, .6, 'square', .05, 60, j * .1)); W.noise(.8, .16, 4600); W.shake(8); }
      for (const d of DROPS) if (was < d.at && t >= d.at) { W.noise(.22, .12, 600 + rnd(d.i) * 500); W.tone(60 + rnd(d.i * 3) * 30, .22, 'sine', .14, -20); W.shake(6); }
      if (was < SKY.final - .95 && t >= SKY.final - .95) { W.tone(1800, .95, 'sawtooth', .07, -1650); W.noise(.95, .08, 3000); }
      if (was < SKY.final && t >= SKY.final) { W.shake(30); W.noise(1.6, .34, 700); W.noise(.8, .24, 5000); [80, 55, 36].forEach((f, j) => W.tone(f, 1.2, 'sawtooth', .12, -14, j * .09)); if (mine) W.freeze(.16); }
    }
  }
  // the camera pulls back over the whole island, and comes home again
  let wide = 1;
  function skyZoom(Z, W) {
    const now = performance.now(), me = W.player, big = skies(W, now).some((s) => s.t < SKY.life - .7 && hypot(s.x - me.x, s.y - me.y) < 1000);
    wide += max(wide > 1.2 ? -.04 : -.012, min(big ? .075 : 0, (big ? SKY.view : 1) - wide)); Z.v = max(Z.v, round(wide * 32) / 32);
  }
  // the name, as it slams on the screen: アローアルマゲドン
  const TITLE = { from: -.35, gap: .05, out: 1.45, gone: .5, cw: 132, ch: 150, step: 84, rise: 7, n: 9, art: typeof Image === 'function' ? new Image() : {} };
  TITLE.art.src = 'fx/ya-armageddon.png';
  let titleBuf = null, letterBuf = null;
  function title(ctx, W) {
    const now = performance.now(), s = skies(W, now).find((o) => o.t >= TITLE.from && o.t < TITLE.out + TITLE.gone && hypot(o.x - W.player.x, o.y - W.player.y) < 1000);
    if (!s || !TITLE.art.complete || !TITLE.art.width) return;
    if (!titleBuf) { titleBuf = document.createElement('canvas'); letterBuf = document.createElement('canvas'); }
    const V = W.view(), GW = ceil(V.w / 2), GH = ceil(V.h / 2); if (titleBuf.width !== GW || titleBuf.height !== GH) { titleBuf.width = GW; titleBuf.height = GH; }
    const g = titleBuf.getContext('2d'), a = s.t - TITLE.from, out = max(0, (s.t - TITLE.out) / TITLE.gone), m = GW / 800, cx = GW / 2, cy = GH * .77, beat = floor(a * 24), { cw, ch, step, rise, n } = TITLE;
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    // a black band with torn edges and white arrows racing along it
    const open = ease(a / .15), tilt = (x) => cy - (x / GW - .5) * rise * n * m; g.globalAlpha = .8 * (1 - out);
    for (let x = 0; x < GW * open; x += 2) { const h = (64 + rnd(floor(x / 14) * 3 + beat) * 14) * m; g.fillStyle = A.out; g.fillRect(x, floor((tilt(x) - h) / 2) * 2, 2, floor(h) * 2); }
    g.globalAlpha = 1 - out;
    for (let i = 0; i < 14; i++) { const x = ((rnd(i) + a * (1.1 + rnd(i * 3))) % 1.3 - .15) * GW, off = (i % 2 ? 1 : -1) * (54 + rnd(i * 7) * 24) * m, len = (40 + rnd(i * 5) * 60) * m, y = tilt(x) + off; if (x > GW * open) continue; g.fillStyle = i % 3 ? A.white : A.shine; for (let q = 0; q < len; q += 2) g.fillRect(floor((x - q) / 2) * 2, floor((tilt(x - q) + off) / 2) * 2, 2, 2); for (let q = 0; q < 10; q += 2) g.fillRect(floor((x - q) / 2) * 2, floor((y - q * .6) / 2) * 2, 2, floor(q * .6) * 2 + 2); }
    g.globalAlpha = 1;
    const L = letterBuf.getContext('2d'); if (letterBuf.width !== cw) { letterBuf.width = cw; letterBuf.height = ch; }
    for (let i = 0; i < n; i++) {
      const d = a - i * TITLE.gap; if (d < 0) continue;
      const k = min(1, d / .11), size = (1 + (1 - k) * (1 - k) * 2.2) * m * .9, jolt = d < .34 ? (.34 - d) * 30 : 1;
      const x = cx + (i - (n - 1) / 2) * step * m + round((rnd(beat * 7 + i) - .5) * jolt) * m, y = cy - (i - (n - 1) / 2) * rise * m + round((rnd(beat * 11 + i) - .5) * jolt) * m + sin(a * 7 - i * .8) * 3 * m;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, cw, ch); L.drawImage(TITLE.art, i * cw, 0, cw, ch, 0, 0, cw, ch); L.globalCompositeOperation = 'source-atop';
      const shine = ((a * 1.4) % 1) * 1600 - 200 - i * step; L.fillStyle = 'rgba(255,255,255,.75)'; for (let yy = 0; yy < ch; yy++) L.fillRect(round(shine - yy * .6), yy, 16, 1);
      if (d >= .11 && d < .2) { L.fillStyle = A.white; L.fillRect(0, 0, cw, ch); }
      g.globalAlpha = 1 - out; g.drawImage(letterBuf, round(x - cw * size / 2 + out * out * 500 * m), round(y - ch * size / 2 - out * out * 60 * m), round(cw * size), round(ch * size)); g.globalAlpha = 1;
    }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(titleBuf, V.x, V.y, GW * 2, GH * 2); ctx.restore();
  }
  function limbThings(add, g, now, W) { things(add, g, now, W); skyThings(add, g, now, W); for (const q of pirates(W)) if (giantOf(q)) { giantLimbs(add, g, q, now); add(q.y + 2000, () => impactFrame(g, q, W)); } }

  const limbsMove = K.move('Giant Arrow Limbs', 'Layer on layer of paper arrows covers your arms and legs: punches, a kick, a drilling strike, a rain of blows and then great arrows loosed from your fists.', 'yagiant', 50, [.45, 2.5, .45], 55, 14, 18, { parts: 'yagiant', short: 'Limbs', icon: 'ya_turn', knock: 0, radius: 0 });
  K.add({
    id: 'ya',
    fruit: {
      name: 'Ya Ya no Mi', type: 'Paramecia', rarity: 'epic', special: 1.1, color: '#eef0f6', dark: '#5d668a', role: 'Arrows and control',
      moves: [K.move('Snare Shaft', 'A paper arrow leaves the ground at your feet, winds round the enemy it reaches, holds them and squeezes three times.', 'yaz', 210, [.3, .2, .35], 22, 60, 7, { parts: 'yasnare', short: 'Snare', icon: 'ya_snare', knock: 0, radius: 0 }),
        K.move('Turnabout', 'A giant paper arrow swings round in front of you and drives forward, shoving everyone back. What strikes at you from the front while it stands is turned away.', 'yax', 180, [.35, .5, .35], 30, 90, 12, { parts: 'yaturn', short: 'Turn', icon: 'ya_turn', knock: 220, radius: 0 }),
        K.move('Thousand Fletchings', 'Paper arrows climb from your feet into the sky. Marks show where they will come down: a rain of them, then one great arrow in the middle.', 'yac', 440, [.65, .4, .6], 45, 150, 22, { parts: 'yarain', short: 'Rain', icon: 'ya_rain', knock: 0, radius: 0 })],
      passive: 'Bent Flight: once every 8 seconds, something shot at you from far off bends away. Marked Prey: whoever your Snare Shaft holds takes 15% more from your next arrow.', desc: 'A paper-white fruit whose stem ends in a point. Arrows of paper rise from under whoever eats it.',
    },
    icons: { ya_rain: ['s...s...s', 's...s...s', 's...s...s', 'sss.s.sss', '.s.sss.s.', '....s....', '.........', '.sssssss.', 's.......s'], ya_turn: ['.........', '..ssss...', '.s....s..', '.s.....s.', '.s....s..', '.s..sss..', '...ss....', '..sss....', '...ss....'], ya_snare: ['.........', '..sssss..', '.......s.', '..sssss..', '.s.......', '..sssss..', '.......s.', '.ssssss..', '.s.......'], fruit_ya: ['....k....', '...kkk...', '....k....', '..ccccc..', '.cc.c.cc.', 'cccc.cccc', 'cc.ccc.cc', '.ccccccc.', '..ccccc..'] },
    casts, attack, veto, tick: (p, dt, W) => { tick(p, dt, W); skyTick(p, dt, W); }, zoom: skyZoom, fine: (ctx, now, W) => title(ctx, W), run: { 'cast:yam1': shot, 'cast:yam2': shot, 'cast:yam4': shot, 'cast:yaz': snare, 'cast:yax': turnabout, 'cast:yac': fletch, 'cast:yanet': spread, 'cast:yagiant': limbs, 'cast:yasky': summon }, deal, gear: wake, under: (g, now, W) => { for (const R of RAINS) ground(g, R, now, W); awakeUnder(g, now, W); skyUnder(g, now, W); }, over: (g, now, W) => { blink(g, W); skyOver(g, now, W); }, pack: (p) => { const N = NETS.find((n) => n.p === p), out = [p.yaX | 0, p.yaY | 0, p.yaN | 0, round((p.yaA || 0) * 100), p.awake > 0 ? 1 : 0]; const S = p.yaSky; if (N || S) out.push(N ? N.x / 8 * 1000 + N.y / 8 : 0, N ? round(N.t * 100) / 100 : -1); if (S) out.push(round(S.t * 100) / 100); return out; } /* a friend is sent eight numbers at most */, world: (W, dt) => { world(W, dt); netTick(W, dt); limbSound(W); skySound(W); },
    hud: (p, F, W) => { const top = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < top && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : `<kbd>${W.input.name(W.input.binds.gear.kb)}</kbd> Awakening`}</small>`; }, hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`, hit, hurt, cast: (F, mv) => mv.parts === 'yasnare' || mv.parts === 'yaturn' || mv.parts === 'yarain' || mv.parts === 'yasky', sound: () => true, status: { ya_net: { max: 6, boss: .5, tick: carried }, ya_snare: { hold: true, max: 2 } }, body, things: limbThings, style: 'Arrow Arms',
    reset: (p) => { p.yaSky = null; wide = 1; drop(ARROWS, p); drop(BURSTS, p); drop(SNARES, p); drop(RAINS, p); drop(BENDS, p); p.yaBent = 0; SPROUTS.delete(p); TURNS.delete(p); drop(NETS, p); p.awake = p.awakeCd = 0; }, leave: () => { NETS.length = 0; BENDS.length = 0; RAINS.length = 0; TURNS.clear(); CLASHES.length = 0; SNARES.length = 0; ARROWS.length = 0; BURSTS.length = 0; SPROUTS.clear(); },
    _: { RAINS, SNARES, ARROWS, BURSTS, SPROUTS, NETS },
  });
  const usual = window.COMBAT.FRUITS.ya.moves;
  window.COMBAT.FRUITS.ya.awake = [network, limbsMove, armageddon]; // after add: it makes the fruit anew
  casts.yanet = casts.yac;
  // both arms to the sky, then down
  casts.yasky = [[0, {}], [.5, { r: [2, -11], l: [-2, -11], lean: -3, crouch: 5, wide: 8 }], [1, { r: [3, -13], l: [-1, -13], lean: -7, crouch: 0, wide: 9, hop: 4 }], [2, { r: [12, 2], l: [10, 4], lean: 8, crouch: 5, wide: 10 }], [2.6, { r: [8, 3], l: [6, 4], lean: 3, crouch: 3, wide: 7 }], [3, {}]];
  // fists held out, punching by turns while the blows go on
  casts.yagiant = [[0, {}], [.6, { r: [-6, 4], l: [-4, 4], lean: -3, crouch: 5, wide: 8 }], [1, { r: [12, 0], l: [-5, 4], lean: 5, crouch: 3, wide: 8 }], [1.09, { r: [-5, 4], l: [12, 0], lean: 5, crouch: 3, wide: 8 }], [1.18, { r: [12, 0], l: [-5, 4], lean: 5, crouch: 3, wide: 8 }], [1.3, { r: [4, 2], l: [-6, 2], lean: -5, crouch: 2, wide: 9, hop: 3 }], [1.42, { r: [12, 2], l: [-6, 4], lean: 8, crouch: 3, wide: 9 }], [1.62, { r: [-5, 4], l: [12, 0], lean: 5, crouch: 4, wide: 8 }], [1.7, { r: [12, 0], l: [-5, 4], lean: 5, crouch: 4, wide: 8 }], [1.78, { r: [-5, 4], l: [12, 0], lean: 5, crouch: 4, wide: 8 }], [1.86, { r: [-6, 3], l: [-6, 3], lean: -6, crouch: 6, wide: 9 }], [1.92, { r: [12, 1], l: [11, 3], lean: 8, crouch: 3, wide: 9 }], [2.6, { r: [9, 2], l: [8, 4], lean: 3, crouch: 2, wide: 6 }], [3, {}]];
})();
