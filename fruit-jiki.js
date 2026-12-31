// Mare dei Sogni: the Jiki Jiki no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-jiki-), through FRUITKIT.add: see docs/fruits/jiki.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Repel), X (Punk Gibson) and C (Damned Punk) and the passive (scrap armour). The passive are not there yet
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, hypot, floor, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: four blows of a gauntlet of scrap. With a weapon: the weapon's own blows with scrap clamped on, and every fourth one is heavier
  const M1 = [
    { m: .8, wu: .11, act: .1, rec: .17, stam: 10, stag: 12, range: 36, arc: 100, knock: 22, lunge: 8 },
    { m: .9, wu: .11, act: .1, rec: .17, stam: 10, stag: 12, range: 36, arc: 100, knock: 22, lunge: 8 },
    { m: 1, wu: .14, act: .1, rec: .22, stam: 11, stag: 16, range: 40, arc: 130, knock: 36, lunge: 9 },
    { m: 1.4, wu: .22, act: .13, rec: .36, stam: 16, stag: 36, range: 50, arc: 110, knock: 110, lunge: 14, fx: 'smash' },
  ];
  const FOURTH = { dmg: 1.35, stag: 1.6, knock: 1.7 };
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p, W) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length; return { cast: 'jikim' + (n + 1), mv: { ...M1[n] } };
  }
  // called while the blow is being prepared: the move is still the game's own copy, so the fourth blow of a weapon can be made heavier here
  function veto(kind, mv, p) {
    if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0 && p.combo % 4 === 3) { mv.jk4 = 1; mv.stag *= FOURTH.stag; mv.knock = (mv.knock || p.wb.prof.knock || 20) * FOURTH.knock; }
    return null;
  }
  // the passive, scrap armour: metal torn off crates, barrels and armed enemies hovers in a ring behind the pirate.
  // Each plate takes a little off what hits and adds a little to Z, X and C; a blow that lands knocks one off
  const ARMOUR = { max: 5, cut: .03, boost: .02, reach: 90, every: 1.2, stay: 25, shed: 3 };
  const METAL = /cutlass|katana|greatsword|daggers|pistol|rifle/, IRONWARE = ['crate', 'barrel', 'stack'];
  const deal = (t, mv, p) => (mv.jk4 ? FOURTH.dmg : 1) * (mv.fruit === 'jiki' ? 1 + ARMOUR.boost * ((p && p.jikiN) | 0) : 1);
  function gain(p, from, W) {
    if ((p.jikiN | 0) >= ARMOUR.max || p.jikiWait > 0) return;
    p.jikiWait = ARMOUR.every; p.jikiIdle = 0; p.jikiN = (p.jikiN | 0) + 1; p.jikiFrom = from;
    W.tone(520, .12, 'triangle', .04, 500); W.noise(.08, .07, 3200);
  }
  function tick(p, dt, W) {
    p.jikiWait = max(0, (p.jikiWait || 0) - dt); if (p.state === 'dead') { p.jikiN = 0; return; }
    if ((p.jikiN | 0) < ARMOUR.max && !p.jikiWait) { const q = W.obstacles().find((o) => IRONWARE.includes(o.kind) && hypot(o.x - p.x, o.y - p.y) < ARMOUR.reach); if (q) gain(p, [q.x, q.y - 8], W); }
    // left alone, the plates drop off one by one
    if (p.jikiN > 0) { p.jikiIdle = (p.jikiIdle || 0) + dt; if (p.jikiIdle > ARMOUR.stay) { p.jikiIdle -= ARMOUR.shed; p.jikiN--; } }
  }
  function hurt(e, dmg, poise, p) {
    const n = p.jikiN | 0; if (!n) return null;
    // a blow that is parried or blocked takes no plate with it
    let a = Math.atan2(e.y - p.y, e.x - p.x) - p.face; a = Math.atan2(sin(a), cos(a));
    if (!((p.parryT > 0 || p.blocking) && Math.abs(a) < 1.2)) { p.jikiN = n - 1; p.jikiWait = ARMOUR.every * 2; } // and it is a moment before another comes
    return { dmg: dmg * (1 - ARMOUR.cut * n), poise };
  }
  const pack = (p) => [p.jikiN | 0, p.awake > 0 ? 1 : 0];
  function hit(t, mv, ang, dmg, W) {
    if (mv.pinned) return t.def && t.def.boss ? undefined : { k: 'jikirotten', time: mv.pinned };
    if (mv.ball) return t.def && t.def.boss ? undefined : { k: 'jikiball', time: mv.ball };
    const look = t.def && t.def.sprite; if (look && METAL.test(look.weapon || '')) gain(W.player, [t.x, t.y - 16], W);
    if (mv.fruit || mv.type !== 'light' || W.player.claw === 0) return;
    const big = mv.jk4 || mv.fx === 'smash';
    W.noise(big ? .2 : .08, big ? .16 : .09, big ? 700 : 2200); W.tone(big ? 130 : 340, big ? .22 : .1, 'square', big ? .07 : .045, big ? -60 : -120); W.tone(big ? 900 : 1500, .09, 'triangle', .03, -300);
    if (big) { W.shake(4); W.freeze(.09); }
  }

  // Z, Repel: metal is dragged in front of the hand, then thrown out in a fan that pushes back. Works with any weapon or none
  const REPEL = { speed: 700, range: 170, half: .45 };
  function repel(p, mv, dt, W) {
    if (p.t >= mv.wu * .1 && !mv.hum) { mv.hum = 1; W.tone(90, .4, 'sawtooth', .04, 240); W.noise(.3, .05, 2600); }
    const t = p.t - mv.wu; if (t < 0) return;
    const front = min(REPEL.range, t * REPEL.speed), x = p.x, y = p.y - 8;
    for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue;
      const dx = e.x - x, dy = e.y - 8 - y, d = hypot(dx, dy); if (d > front + e.r) continue;
      let a = Math.atan2(dy, dx) - p.face; a = Math.atan2(sin(a), cos(a)); if (Math.abs(a) > REPEL.half + Math.atan2(e.r, max(6, d))) continue;
      p.hitSet.add(e); W.damage(e, mv, Math.atan2(dy, dx));
    }
  }
  // X, Punk Gibson: a great arm of scrap comes together off to one side and swipes across in front, over everyone it passes
  const GIB = { reach: 128, half: 22, span: 1.75, back: .25, over: .2, swing: .26, fling: 700 };
  // from the top down, whichever side the pirate looks to
  const side = (face) => (cos(face) >= -.01 ? 1 : -1);
  const smooth = (v) => { const k = clamp(v, 0, 1); return k * k * (3 - 2 * k); };
  // where the arm points, t seconds after the wind-up ends, counted from straight ahead along the swipe: [t, angle].
  // Hauled back slowly, held a breath, whipped across in a fifth of a second, past the end, and settling back
  const KEYS = [[-.5, -1.45], [-.3, -1.6], [-.08, -2.15], [0, -2.2], [.06, -1.55], [.12, .15], [.18, 1.55], [.25, 2.15], [.36, 1.68], [.48, 1.82]];
  function swipe(t) {
    if (t <= KEYS[0][0]) return KEYS[0][1];
    for (let i = 1; i < KEYS.length; i++) if (t <= KEYS[i][0]) { const [t0, a0] = KEYS[i - 1], [t1, a1] = KEYS[i], u = (t - t0) / (t1 - t0); return a0 + (a1 - a0) * u * u * (3 - 2 * u); }
    return KEYS[KEYS.length - 1][1];
  }
  // the forearm comes a moment after the shoulder, the hand a moment after the forearm: that is what makes it bend and whip
  const LAG = [0, .03, .065];
  function joints(t) {
    const a = swipe(t - LAG[0]), b = a + clamp(swipe(t - LAG[1]) - a, -.5, .5), c = b + clamp(swipe(t - LAG[2]) - b, -.55, .55);
    return [a, b, c];
  }
  function gibson(p, mv, dt, W) {
    if (p.t >= .05 && !mv.hum) { mv.hum = 1; W.tone(60, .55, 'sawtooth', .06, 150); W.noise(.4, .06, 1400); }
    const t = p.t - mv.wu; if (t < 0) return;
    const dir = side(p.face), cur = joints(t)[1];
    if (t <= GIB.swing) for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, d = hypot(dx, dy); if (d > GIB.reach + e.r) continue;
      let a = Math.atan2(dy, dx) - p.face; a = Math.atan2(sin(a), cos(a)) * dir;
      const wide = Math.atan2(GIB.half + e.r, max(8, d));
      if (a < -GIB.span - GIB.back - wide || a > cur + wide) continue;
      p.hitSet.add(e); W.damage(e, mv, Math.atan2(dy, dx) + dir * 1.2); W.freeze(.08);
    }
    if (t >= GIB.swing && !mv.swept) {
      mv.swept = 1; const ids = [...p.hitSet].filter((e) => e.alive && !W.strong(e) && e.id != null).map((e) => e.id);
      if (ids.length) W.request('jiki', 'sweep', { ids, dir });
    }
  }
  // only whoever runs the enemies moves them: the weak ones are carried off the way the arm was going
  function net(from, event, data, W) {
    if (event !== 'sweep' || !W.keeps() || !data || !Array.isArray(data.ids)) return;
    const q = from ? W.mates.get(from) : W.player; if (!q || q.fruit !== 'jiki') return;
    const dir = data.dir < 0 ? -1 : 1;
    for (const id of data.ids.slice(0, 8)) {
      const e = W.enemies().find((v) => v.id === id); if (!e || !e.alive || W.strong(e) || !W.movable(e)) continue;
      if (hypot(q.x - e.x, q.y - e.y) > GIB.reach + 80) continue;
      const a = Math.atan2(e.y - q.y, e.x - q.x) + dir * PI / 2;
      e.vx = cos(a) * GIB.fling; e.vy = sin(a) * GIB.fling;
    }
  }
  // C, Damned Punk: every piece of metal around builds one huge blaster, it drinks in a violet light and lets it out as one ray.
  // The ray bites six times while it lasts; all six together are the move's damage
  const BEAM = { len: 420, half: 16, bites: 6 };
  // how far the ray gets before a wall stands in it
  const reachOf = (W, x, y, a) => { let d = 30; while (d < BEAM.len && W.clear(x, y, x + cos(a) * (d + 30), y + sin(a) * (d + 30))) d += 30; return d; };
  function damned(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(50, .8, 'sawtooth', .07, 260); W.noise(.7, .05, 700); }
    if (p.t >= mv.wu * .55 && !mv.whine) { mv.whine = 1; W.tone(300, .4, 'square', .05, 1100); }
    const t = p.t - mv.wu; if (t < 0 || t >= mv.act) return;
    const bite = floor(t / mv.act * BEAM.bites); if (bite < (mv.bit || 0)) return; mv.bit = bite + 1; p.hitSet = new Set();
    const c = cos(p.face), sn = sin(p.face);
    W.shake(5); W.noise(.12, .12, 2400); W.tone(90, .14, 'sawtooth', .08, -20);
    for (const e of W.targets()) {
      const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn, off = Math.abs(dy * c - dx * sn);
      if (along < -e.r || along > BEAM.len + e.r || off > BEAM.half + e.r) continue;
      p.hitSet.add(e); W.damage(e, { ...mv, atk: mv.atk / BEAM.bites, stag: mv.stag / BEAM.bites }, p.face); if (!bite) W.freeze(.1);
    }
  }
  function cast(F, mv, c, mine, W) {
    if (mv.parts === 'jikiassign') { bind(c, mv, mine, W); return true; }
    if (mv.parts === 'jikibull') { charge(c, mv, mine, W); return true; }
    if (mv.parts === 'jikirotten') { summon(c, mv, mine, W); return true; }
    if (mv.parts === 'jikidamned') { if (hypot(c.x - W.player.x, c.y - W.player.y) < 500) { W.noise(.9, .3, 260); W.noise(.3, .2, 3400); W.tone(55, .9, 'sawtooth', .14, -10); W.tone(900, .7, 'square', .07, -600); W.shake(12); } return true; }
    if (mv.parts === 'jikigibson') { if (hypot(c.x - W.player.x, c.y - W.player.y) < 340) { W.noise(.4, .24, 380); W.noise(.14, .14, 3000); W.tone(70, .45, 'square', .12, -30); W.tone(800, .2, 'triangle', .05, -500); W.shake(7); } return true; }
    if (mv.parts !== 'jikirepel') return false;
    if (hypot(c.x - W.player.x, c.y - W.player.y) < 340) { W.noise(.28, .2, 900); W.noise(.12, .12, 3200); W.tone(220, .3, 'square', .09, -170); W.tone(1300, .18, 'triangle', .04, -700); W.shake(5); }
    return true;
  }

  // ================= poses: eight drawings for each blow =================
  // [moment (0-1 wind-up, 1-2 blow, 2-3 back), hands from the shoulders and the body]
  const casts = {
    jikim1: [[0, {}], [.5, { r: [-3, 5], l: [5, 4], lean: -1, crouch: 1, wide: 3 }], [1, { r: [-6, 3], l: [5, 3], lean: -3, crouch: 2, wide: 4 }], [1.3, { r: [8, 2], l: [1, 5], lean: 3, crouch: 1, wide: 5 }], [1.65, { r: [13, 2], l: [-3, 6], lean: 6, wide: 5 }], [2.2, { r: [12, 3], l: [-3, 6], lean: 4, wide: 4 }], [2.6, { r: [5, 6], l: [0, 8], lean: 1, wide: 3 }], [3, {}]],
    jikim2: [[0, {}], [.5, { l: [-3, 5], r: [5, 4], lean: -1, crouch: 1, wide: 3 }], [1, { l: [-6, 3], r: [5, 3], lean: -3, crouch: 2, wide: 4 }], [1.3, { l: [8, 2], r: [1, 5], lean: 4, crouch: 1, wide: 5 }], [1.65, { l: [13, 2], r: [-3, 6], lean: 6, wide: 6 }], [2.2, { l: [12, 3], r: [-3, 6], lean: 4, wide: 5 }], [2.6, { l: [5, 6], r: [0, 8], lean: 1, wide: 3 }], [3, {}]],
    jikim3: [[0, {}], [.5, { r: [-4, 1], l: [4, 5], lean: -2, crouch: 2, wide: 4 }], [1, { r: [-6, -5], l: [5, 4], lean: -4, crouch: 3, wide: 5 }], [1.3, { r: [4, -6], l: [1, 6], lean: 2, crouch: 2, wide: 6 }], [1.65, { r: [13, 0], l: [-4, 6], lean: 7, crouch: 2, wide: 6 }], [2.2, { r: [9, 7], l: [-4, 5], lean: 5, crouch: 3, wide: 5 }], [2.6, { r: [4, 8], l: [-1, 8], lean: 2, crouch: 1, wide: 3 }], [3, {}]],
    jikiz: [[0, {}], [.3, { r: [6, 4], l: [-3, 6], lean: 1, crouch: 2, wide: 4 }], [.65, { r: [11, 1], l: [8, 3], lean: -1, crouch: 3, wide: 5 }], [1, { r: [3, 2], l: [1, 4], lean: -5, crouch: 4, wide: 6 }], [1.3, { r: [13, 1], l: [11, 3], lean: 7, crouch: 2, wide: 7 }], [2, { r: [13, 2], l: [11, 4], lean: 4, crouch: 2, wide: 6 }], [2.5, { r: [8, 5], l: [4, 7], lean: 1, wide: 4 }], [3, {}]],
    jikix: [[0, {}], [.35, { r: [-2, -2], l: [6, 3], lean: -3, crouch: 2, wide: 4 }], [.85, { r: [-7, -8], l: [7, 1], lean: -7, crouch: 4, wide: 8 }], [1, { r: [-8, -8], l: [8, 1], lean: -8, crouch: 5, wide: 8 }], [1.25, { r: [7, -7], l: [2, 4], lean: 2, crouch: 1, wide: 9, hop: 2 }], [1.5, { r: [14, 2], l: [-5, 6], lean: 10, crouch: 3, wide: 10 }], [1.8, { r: [9, 9], l: [-6, 5], lean: 9, crouch: 6, wide: 9 }], [2.3, { r: [5, 10], l: [-4, 7], lean: 6, crouch: 5, wide: 7 }], [2.65, { r: [3, 8], l: [0, 8], lean: 2, crouch: 2, wide: 4 }], [3, {}]],
    jikic: [[0, {}], [.3, { r: [6, 8], l: [-2, 8], lean: 2, crouch: 3, wide: 5 }], [.65, { r: [10, 3], l: [6, 4], lean: -1, crouch: 4, wide: 7 }], [1, { r: [11, 1], l: [7, 2], lean: 2, crouch: 5, wide: 9 }], [1.15, { r: [7, 0], l: [3, 1], lean: -8, crouch: 4, wide: 10 }], [2, { r: [9, 1], l: [5, 2], lean: -5, crouch: 5, wide: 10 }], [2.5, { r: [8, 6], l: [3, 7], lean: -1, crouch: 2, wide: 5 }], [3, {}]],
    jikiassign: [[0, {}], [.35, { r: [6, 4], l: [-3, 6], lean: 1, crouch: 2, wide: 4 }], [.8, { r: [12, -3], l: [-4, 5], lean: -2, crouch: 3, wide: 6 }], [1, { r: [13, -2], l: [-4, 5], lean: 4, crouch: 3, wide: 7 }], [1.5, { r: [14, -1], l: [-4, 6], lean: 6, crouch: 2, wide: 7 }], [2.2, { r: [9, 3], l: [-2, 7], lean: 2, wide: 4 }], [3, {}]],
    jikibull: [[0, {}], [.35, { r: [-2, -2], l: [6, 3], lean: -3, crouch: 2, wide: 4 }], [.85, { r: [-7, -8], l: [7, 1], lean: -7, crouch: 4, wide: 8 }], [1, { r: [-8, -8], l: [8, 1], lean: -8, crouch: 5, wide: 8 }], [1.4, { r: [14, 0], l: [-5, 6], lean: 9, crouch: 3, wide: 10 }], [2.3, { r: [11, 2], l: [-4, 7], lean: 5, crouch: 3, wide: 7 }], [3, {}]],
    jikirotten: [[0, {}], [.3, { r: [0, -6], l: [0, -6], crouch: 6, wide: 8 }], [1, { r: [2, -16], l: [-2, -16], lean: -3, wide: 7 }], [2, { r: [6, -17], l: [-6, -17], lean: -5, wide: 9 }], [3, {}]],
    jikim4: [[0, {}], [.35, { r: [2, 7], l: [2, 7], crouch: 3, lean: 1, wide: 4 }], [.7, { r: [0, -8], l: [0, -8], lean: -3, wide: 4, hop: 2 }], [1, { r: [-2, -11], l: [-2, -11], lean: -5, wide: 5, hop: 5 }], [1.4, { r: [10, -3], l: [9, -3], lean: 3, wide: 6, hop: 3 }], [1.8, { r: [10, 10], l: [8, 10], lean: 8, crouch: 7, wide: 7, hop: 0 }], [2.5, { r: [9, 10], l: [7, 10], lean: 6, crouch: 6, wide: 6 }], [3, {}]],
  };

  // ================= pictures: iron, rust, brass, and the green-blue light of the magnet =================
  const INK = { i: '#8a93a6', I: '#d2dae4', d: '#4e566a', r: '#a8552a', R: '#6e3020', b: '#e8bc48', t: '#3fd8c8', T: '#d4fff6' };
  // the edge of a piece of scrap is a darker shade of the colour it closes, never black: only the pirate is outlined in black (Nick)
  const EDGE = { i: '#424c62', I: '#69758c', d: '#2b3145', r: '#5c2614', R: '#3d160d', b: '#80590f', t: '#146a62', T: '#2f8f86' };
  // a picture made of letters, one letter for each art pixel
  const PICS = new Map();
  function pic(rows, key, flip, turn) {
    const id = key + (flip ? 'f' : '') + (turn || ''); let c = PICS.get(id); if (c) return c;
    let L = rows.map((r) => [...r]); if (flip) L = L.map((r) => r.slice().reverse()); if (turn) { const T = L[0].map((_, x) => L.map((r) => r[x])); L = turn === 'up' ? T.reverse() : T; }
    const h = L.length, w = L[0].length, on = (x, y) => y >= 0 && y < h && x >= 0 && x < w && L[y][x] !== '.';
    c = document.createElement('canvas'); c.width = (w + 2) * 2; c.height = (h + 2) * 2; const g = c.getContext('2d');
    for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) { const near = on(x, y) ? null : [[0, 1], [0, -1], [1, 0], [-1, 0]].find(([a, b]) => on(x + a, y + b)), col = on(x, y) ? INK[L[y][x]] : near ? EDGE[L[y + near[1]][x + near[0]]] : null; if (col) { g.fillStyle = col; g.fillRect((x + 1) * 2, (y + 1) * 2, 2, 2); } }
    PICS.set(id, c); return c;
  }
  const put = (g, c, x, y) => g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2));
  // loose scrap: plate, bolt, cog, pipe, chip, bracket, nut. Every piece is its own, with air between them
  const BITS = [['IIi', 'iri', 'iid'], ['bbb', '.d.', '.d.'], ['.i.i.', 'iIIii', '.id.i', 'iiiid', '.i.d.'], ['IIIIIr', 'ddddrr'], ['ri.', '.rR'], ['Iii', 'i..', 'd..'], ['.II.', 'I..i', 'i..d', '.dd.']];
  const PIPE = 3, bit = (n, up) => { const i = n % BITS.length; return pic(BITS[i], 'b' + i, false, up && i === PIPE ? 'up' : null); };
  // what flies around a fist: [which piece, how far ahead of the hand, how far to the side]. The pipe and the plates are the knuckles
  const FIST = [[0, 12, -7], [6, 13, 8], [2, -1, -13], [3, -8, 9], [4, -12, -5]];
  // both hands together for the fourth blow: more of it, farther apart
  const HEAP = [[2, 14, 0], [0, 11, -15], [0, 11, 15], [3, 26, -7], [6, 26, 9], [5, -1, -20], [1, -2, 20], [3, -10, -11], [4, -11, 11], [4, 33, 2]];
  // the pieces held by the magnet around one point: they tremble by one art pixel, each in its own time, with light running between them
  function cluster(g, list, x, y, fx, fy, now, spread = 1) {
    const step = floor(now / 90), flat = !fy;
    list.forEach(([n, f, side], i) => {
      const j = (step + i * 3) % 6, X = x + fx * f * spread - fy * side * spread + (j === 1 ? 2 : j === 4 ? -2 : 0), Y = y + fy * f * spread + fx * side * spread + (j === 2 ? -2 : j === 5 ? 2 : 0);
      if ((step + i) % 4 === 0) thread(g, X, Y, x, y, step);
      put(g, bit(n, !flat), X, Y);
    });
  }
  const spark = (g, x, y, s) => { g.fillStyle = INK.t; g.fillRect(ev(x) - s, ev(y), s * 2 + 2, 2); g.fillRect(ev(x), ev(y) - s, 2, s * 2 + 2); g.fillStyle = INK.T; g.fillRect(ev(x), ev(y), 2, 2); };
  // the pull of the magnet: a broken line of light from a piece to where it goes
  const thread = (g, x0, y0, x1, y1, phase) => { g.fillStyle = INK.t; for (let j = 0; j < 7; j++) if ((j + phase) % 3 === 0) g.fillRect(ev(x0 + (x1 - x0) * j / 7), ev(y0 + (y1 - y0) * j / 7), 2, 2); };

  // ================= what each pirate is wearing =================
  const MEM = new Map(), STAY = 1500, BUILD = 200, FALL = 420; // ms: how long the scrap stays after the last blow, how long it takes to come together and to fall apart
  // the scraps hover behind the pirate in a slow turning ring: a plate, a cog, a pipe, a bracket, a nut
  const RING = [0, 2, 3, 5, 6], ORBIT = { r: 16, turn: 2600 };
  const WORN = new Map();
  function wearing(p, o, fx, now, me) {
    const n = p.fruit === 'jiki' && p.state !== 'dead' ? (me ? p.jikiN | 0 : (p.fk && p.fk[0]) | 0) : 0;
    let A = WORN.get(p); if (!n && !A) return;
    if (!A) WORN.set(p, A = { n: 0, got: [], off: [], at: [] });
    if (n > A.n) for (let i = A.n; i < n; i++) A.got[i] = { t: now, from: (me && p.jikiFrom) || [p.x + (i % 2 ? 30 : -30), p.y] };
    for (let i = n; i < A.n; i++) { const q = A.at[i] || [p.x, p.y - 26]; A.off.push({ i, t: now, x: q[0], y: q[1], floor: p.y }); }
    A.n = n; A.off = A.off.filter((q) => now - q.t < 450);
    if (!n && !A.off.length) { WORN.delete(p); return; }
    // the middle of the ring: at the pirate's back, whichever way they face
    A.dir = o.dir; A.cx = p.x + (o.dir === 1 ? -12 : o.dir === 3 ? 12 : 0); A.cy = p.y - (o.dir === 0 ? 34 : o.dir === 2 ? 22 : 28) - ((fx && fx.lift) || 0);
    const spin = (now / ORBIT.turn) * PI * 2, bob = sin(now / 420) * 2;
    for (let i = 0; i < n; i++) { const a = spin + (i / n) * PI * 2; A.at[i] = [A.cx + cos(a) * ORBIT.r, A.cy + sin(a) * ORBIT.r + bob]; }
  }
  function plates(g, A, now) {
    for (let i = 0; i < A.n; i++) {
      let [x, y] = A.at[i]; const q = A.got[i], u = q ? clamp((now - q.t) / 320, 0, 1) : 1;
      if (u < 1) { const e = u * u, X = q.from[0] + (x - q.from[0]) * e, Y = q.from[1] + (y - q.from[1]) * e - sin(u * PI) * 14; thread(g, X, Y, x, y, floor(now / 60)); x = X; y = Y; }
      // now and then the light that holds it shows, back toward the pirate
      else if ((floor(now / 110) + i * 4) % 9 === 0) thread(g, x, y, A.cx, A.cy, floor(now / 60));
      put(g, bit(RING[i]), x, y);
      if (u >= 1 && q && now - q.t < 460) spark(g, x, y, 6);
    }
    for (const q of A.off) { const u = (now - q.t) / 450, side = q.i % 2 ? 1 : -1; if (u > .65 && floor(now / 40) % 2) continue; put(g, bit(RING[q.i]), q.x + side * 24 * u, min(q.floor, q.y - 22 * u + 60 * u * u)); }
  }

  // called while the body is being drawn: where the hands are in this very picture. It never draws the body itself
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    wearing(p, o, fx, now, p === W.player);
    const me = p === W.player, on = p.fruit === 'jiki' && (me ? p.claw !== 0 : !!p.claws), blow = on && p.state === 'attack' && p.move && (/^cast:jikim/.test(clip || '') || /^light\d/.test(clip || ''));
    const throwing = p.fruit === 'jiki' && p.state === 'attack' && p.move && (clip === 'cast:jikiz' || clip === 'cast:jikix' || clip === 'cast:jikic');
    let M = MEM.get(p);
    if (p.state === 'dead') { MEM.delete(p); return false; }
    if (throwing) { if (!M || !M.z) MEM.set(p, M = { born: now, last: now, z: {} }); M.last = now; hands(); M.z = { kind: clip.slice(-1), t: p.t, wu: p.move.wu, act: p.move.act, rec: p.move.rec, a: p.face }; return false; }
    // a technique broken off too soon: what had been gathered falls to the ground
    if (M && M.z) { if (M.z.t < M.z.wu + (M.z.kind !== 'z' ? M.z.act + M.z.rec * .5 : 0)) { if (!M.drop) M.drop = now; if (now - M.drop > FALL) MEM.delete(p); } else MEM.delete(p); M = MEM.get(p); if (M && !blow) return false; }
    if (!on) { MEM.delete(p); return false; }
    if (!M && !blow) return false;
    if (!M || (blow && now - M.last > STAY)) MEM.set(p, M = { born: now, last: now });
    if (blow) M.last = now; else if (now - M.last > STAY + FALL) { MEM.delete(p); return false; }
    const { H, at } = hands(); M.blow = blow ? { t: p.t, m: p.move, clip, fourth: p.move.jk4 || (!me && p.move.c > 0 && p.move.c % 4 === 0), a: p.face } : null;
    // along the weapon: from the drawing itself where it says so, otherwise straight out of the hand
    M.tip = null;
    if (!bare(s.weapon)) {
      const cells = window.CHUNK && window.CHUNK.last && window.CHUNK.last.held;
      if (cells && cells.length) { const L = cells.map((c) => [c[0] + 1, c[1] + 1]).map((c) => [c, hypot(c[0] - H.r[0], c[1] - H.r[1])]).sort((a, b) => a[1] - b[1]); M.tip = [.5, .75, .96].map((k) => at(L[min(L.length - 1, floor(L.length * k))][0])); }
      else M.tip = [6, 11, 16].map((d) => [M.r[0] + cos(p.face) * d * S, M.r[1] + sin(p.face) * d * S]);
    }
    return false;
    // where the two hands are in the picture that is about to be drawn
    function hands() {
      const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = (fx && fx.lift) || 0;
      const at = (h) => [p.x + (h[0] - 24) * S * f, p.y + (h[1] - 61) * S - lift];
      M.r = at(H.r); M.l = at(H.l); M.dir = o.dir; M.x = p.x; M.y = p.y; M.S = S; M.kind = s.weapon;
      if (throwing) M.metal = W.obstacles().filter((q) => ['crate', 'barrel', 'stack'].includes(q.kind) && hypot(q.x - p.x, q.y - p.y) < 110).slice(0, 4).map((q) => [q.x, q.y - 8]);
      return { H, at };
    }
  }

  // Repel in pictures. Eight drawings of metal arriving, from the ground and from the crates and barrels around, into a loose turning ball; then the fan goes out, slows, drops and blinks away
  const N = 16;
  function volley(g, M, now) {
    const z = M.z, c = cos(z.a), s = sin(z.a), hx = (M.r[0] + M.l[0]) / 2, hy = (M.r[1] + M.l[1]) / 2, bx = hx + c * 16, by = hy + s * 12;
    const t = z.t - z.wu;
    if (M.drop) { crumble(g, M, [bx, by], clamp((now - M.drop) / FALL, 0, 1), 5, N); return; }
    if (t < 0) {
      const step = floor(clamp(z.t / z.wu, 0, 1) * 8) / 8, turn = floor(z.t * 16) * .7;
      for (let i = 0; i < N; i++) {
        const src = M.metal && M.metal.length && i % 3 === 0 ? M.metal[i % M.metal.length] : null, a0 = rnd(i + 3) * PI * 2, r0 = 30 + 28 * rnd(i + 43);
        const x0 = src ? src[0] + (rnd(i) - .5) * 8 : M.x + cos(a0) * r0, y0 = src ? src[1] : M.y + sin(a0) * r0 * .45 + 2;
        const late = rnd(i + 83) * .4, u = clamp((step - late) / (1 - late - .1), 0, 1), e = u * u;
        // its place in the ball: rings with air between them, turning
        const b = i / N * PI * 4 + turn, rr = i < 6 ? 6 : 13, tx = bx + cos(b) * rr, ty = by + sin(b) * rr * .8;
        if (u <= 0) { if (step > late - .25) { g.fillStyle = INK.t; g.fillRect(ev(x0), ev(y0) - 2 - (floor(z.t * 20 + i) % 2) * 2, 2, 2); g.fillStyle = INK.d; g.fillRect(ev(x0) - 2, ev(y0), 6, 2); } continue; }
        const x = x0 + (tx - x0) * e, y = y0 + (ty - y0) * e - sin(u * PI) * 14;
        if (u < 1) thread(g, x, y, bx, by, floor(step * 8) + i); put(g, bit(i), x, y);
      }
      if (step > .7) spark(g, bx, by, 4 + (floor(z.t * 20) % 2) * 2);
      return;
    }
    // the push itself: two arcs of magnet light
    const d = floor(t / .05);
    if (d < 4) for (let k = 0; k < 2; k++) { const R0 = 14 + d * 16 - k * 9; if (R0 < 6) continue; g.fillStyle = k ? INK.t : INK.T; for (let j = -7; j <= 7; j++) { const b = z.a + j / 7 * REPEL.half * 1.3; g.fillRect(ev(hx + cos(b) * R0), ev(hy + sin(b) * R0), d < 2 ? 4 : 2, d < 2 ? 4 : 2); } }
    const end = z.act + z.rec;
    for (let i = 0; i < N; i++) {
      const b = z.a + ((i + .5) / N * 2 - 1) * REPEL.half * (.85 + .3 * rnd(i + 7)), sp = REPEL.speed * (.7 + .3 * rnd(i + 11)), far = REPEL.range * (.72 + .28 * rnd(i + 13)), r = min(far, 16 + t * sp), landed = max(0, t - (far - 16) / sp);
      const fall = clamp(landed / .12, 0, 1), x = hx + cos(b) * (r + fall * 6), y = hy + sin(b) * r + fall * fall * (M.y - hy);
      if (t > end * .65 && (i + floor(now / 50)) % 2) continue;
      if (fall === 0) { g.fillStyle = i % 2 ? INK.I : INK.t; for (let j = 2; j < 6; j++) g.fillRect(ev(x - cos(b) * j * 4), ev(y - sin(b) * j * 4), 2, 2); }
      put(g, bit(i), x, y);
    }
  }

  // ================= the great arm: one machine made of ship's scrap, each part drawn clean =================
  // [light, middle, shade, edge] of each material: two gunmetals, bright steel, and the glow of the magnet
  const GUN = ['#d3dbe8', '#727c92', '#4d5569', '#1b1f2a'], DARK = ['#8a93a8', '#4b5263', '#333948', '#11141c'], SHINE = ['#ffffff', '#dbe2ee', '#96a1b6', '#2c3242'], GLASS = ['#d4fff6', '#3fd8c8', '#1f9486', '#10584f'];
  // shapes, in the arm's own measure: u = art pixels from the shoulder toward the fist, v = across it (down = positive)
  const box = (u0, u1, v0, v1, r = 2) => ({ b: [u0, u1, v0, v1], in: (u, v) => { if (u < u0 || u > u1 || v < v0 || v > v1) return false; const du = max(u0 + r - u, u - (u1 - r), 0), dv = max(v0 + r - v, v - (v1 - r), 0); return du * du + dv * dv <= r * r + .3; } });
  const disc = (cu, cv, r, hole = 0) => ({ b: [cu - r, cu + r, cv - r, cv + r], in: (u, v) => { const d = hypot(u - cu, v - cv); return d <= r && d >= hole; } });
  const tube = (pts, r) => { const us = pts.map((q) => q[0]), vs = pts.map((q) => q[1]); return { b: [min(...us) - r, max(...us) + r, min(...vs) - r, max(...vs) + r], in: (u, v) => pts.some((q, i) => { if (!i) return false; const o = pts[i - 1], du = q[0] - o[0], dv = q[1] - o[1], k = clamp(((u - o[0]) * du + (v - o[1]) * dv) / (du * du + dv * dv || 1), 0, 1); return hypot(u - o[0] - du * k, v - o[1] - dv * k) <= r; }) }; };
  // any outline with straight sides
  const poly = (pts) => { const us = pts.map((q) => q[0]), vs = pts.map((q) => q[1]); return { b: [min(...us), max(...us), min(...vs), max(...vs)], in: (u, v) => { let odd = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const q = pts[i], o = pts[j]; if ((q[1] > v) !== (o[1] > v) && u < (o[0] - q[0]) * (v - q[1]) / (o[1] - q[1]) + q[0]) odd = !odd; } return odd; } }; };
  // the parts for a wrist L art pixels from the shoulder, from the farthest to the nearest. Each one is [shape, material, details].
  // It has to read as an arm: a shoulder of stacked rings, open pistons, a round elbow, a forearm ringed with collars that widens to the wrist, thick blocky fingers
  function machine(L) {
    const E = max(10, round(L * .37)), P = [], add = (...q) => P.push(q), W = L - E;
    const bolts = (pts, M = SHINE) => pts.map(([u, v]) => [disc(u, v, 1), M]);
    const ribs = (u0, u1, v0, v1, step = 3) => { const r = []; for (let u = u0; u < u1; u += step) r.push([box(u, u + 1.2, v0, v1, 0), DARK]); return r; };
    // behind everything: a saw blade on the forearm, two exhaust stacks, an anchor hung under the elbow
    add({ b: [E - 3, E + 13, -22, -6], in: (u, v) => { const du = u - E - 5, dv = v + 14, d = hypot(du, dv), t = ((Math.atan2(dv, du) / (PI * 2) * 11) % 1 + 1) % 1; return d <= 5.8 + t * 2.6; } }, SHINE, [[disc(E + 5, -14, 4.2), DARK], [disc(E + 5, -14, 1.4), SHINE], ...bolts([[E + 5, -17], [E + 2.4, -12.5], [E + 7.6, -12.5]])], { spin: [E + 5, -14, 26] });
    for (const [u, top] of [[L - 10, -23], [L - 5, -20]]) add(box(u, u + 4, top, -9, 1), GUN, [[box(u - 1, u + 5, top, top + 3, 0), DARK], [box(u - 1, u + 5, top + 5, top + 6.4, 0), SHINE]]);
    add(tube([[E + 1, 7], [E + 1, 19]], 1.6), DARK, null, { hang: [E + 1, 7] });
    add(tube([[E - 6, 15], [E - 3, 19], [E + 1, 20], [E + 5, 19], [E + 8, 15]], 1.8), GUN, null, { hang: [E + 1, 7] });
    // upper arm: two pistons, each a dark sleeve and a bright rod
    for (const v of [-6, 2]) { add(box(1, E * .6, v, v + 4.5, 1), GUN, [[box(E * .6 - 2.4, E * .6, v, v + 4.5, 0), DARK]]); }
    // shoulder: three ring collars stacked
    add(box(-6, -2, -10, 10, 3), GUN, bolts([[-4, -6], [-4, 6]]));
    add(box(-3, 2, -8, 8, 1), DARK, ribs(-2, 2, -8, 8, 2));
    add(box(1, 5, -10, 10, 2), GUN, [[box(2, 3.4, -10, 10, 0), SHINE]]);
    // elbow: a round joint with a steel rim and a ring of bolts
    add(disc(E, 0, 8.5), DARK, [[disc(E, 0, 6.8, 5), SHINE], ...bolts([0, 1, 2, 3, 4, 5].map((i) => [E + cos(i / 6 * PI * 2) * 3.6, sin(i / 6 * PI * 2) * 3.6])), [disc(E, 0, 1.6), GUN]], { spin: [E, 0, 9] });
    // forearm: a heavy barrel with vents, then three collars, each wider than the last
    add(poly([[E + 4, -7], [E + W * .45, -9], [L - 1, -11], [L - 1, 11], [E + W * .45, 9], [E + 4, 7]]), GUN, [...ribs(E + 11, L - 8, 2, 8, 2.6), [box(E + 4, L, -5.5, -4, 0), SHINE]]);
    for (const [u, h, M] of [[E + 5, 9.5, DARK], [E + W * .5, 11, SHINE], [L - 6, 12.5, DARK]]) add(box(u, u + 3.4, -h, h, 1), M, M === DARK ? [[box(u, u + 3.4, -h + 2, -h + 3.6, 0), SHINE]] : bolts([[u + 1.7, -h + 3], [u + 1.7, h - 3]], DARK));
    // an armour plate over the top, bolted, and the small glow of the magnet
    add(poly([[E + 10, -12], [L - 8, -14], [L - 7, -7], [E + 10, -5]]), GUN, [[box(E + 10, L - 7, -12.6, -11, 0), SHINE], ...bolts([[E + 12, -8], [L - 10, -9.5]])]);
    add(disc(E + W * .5 + 6, -.5, 3), SHINE, [[disc(E + W * .5 + 6, -.5, 1.7), GLASS]]);
    // wrist: two thin collars
    add(box(L - 2, L + 1, -12, 12, 1), SHINE); add(box(L + 1, L + 3, -10, 10, 0), DARK);
    // the back of the hand: a thick block with vent slots
    add(box(L + 3, L + 12, -14, 13, 2), GUN, [[box(L + 3, L + 12, -12, -10.4, 0), SHINE], ...ribs(L + 5, L + 10, -7, 5, 2.4), ...bolts([[L + 4.5, 9], [L + 10, 9]])]);
    // four thick fingers of square blocks, a steel pin in each joint, a little apart from each other
    for (const v of [-16, -8.4, -.8, 6.8]) { const f = { finger: [L + 11, v + 3.7] }; add(box(L + 11, L + 17, v, v + 7.4, 1), GUN, [[box(L + 11, L + 17, v + 1.2, v + 2.6, 0), SHINE]], f); add(box(L + 16, L + 22, v + .4, v + 7, 1.5), DARK, [[box(L + 16, L + 22, v + 1.4, v + 2.8, 0), SHINE]], f); add(disc(L + 16.5, v + 3.7, 1.7), SHINE, null, f); }
    // the thumb, two blocks folded across the front
    add(box(L + 3, L + 11, 10, 18, 2), DARK, [[box(L + 3, L + 11, 11.2, 12.8, 0), SHINE]]);
    add(poly([[L + 10, 11], [L + 18, 8], [L + 19, 13], [L + 11, 17]]), GUN, bolts([[L + 11.5, 13.5]]));
    return P;
  }
  // one part painted on pixels of 2 x 2 at this angle: no finished picture is ever turned. Every part has its own edge, a darker shade of what it closes
  const PARTS = new Map(), STEPS = 48;
  function paintPart(L, i, k, flip, of = machine) {
    const id = (of === machine ? '' : 'b') + L + '|' + i + '|' + k + '|' + flip; let q = PARTS.get(id); if (q) return q; if (PARTS.size > 6000) PARTS.clear();
    const [shape, mat, details] = of(L)[i], a = k / STEPS * PI * 2, c = cos(a), sn = sin(a), [u0, u1, v0, v1] = shape.b;
    const corners = [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].map(([u, v]) => [u * c - v * flip * sn, u * sn + v * flip * c]);
    const x0 = floor(min(...corners.map((q) => q[0]))) - 1, y0 = floor(min(...corners.map((q) => q[1]))) - 1, w = Math.ceil(max(...corners.map((q) => q[0]))) - x0 + 2, h = Math.ceil(max(...corners.map((q) => q[1]))) - y0 + 2;
    const cv = document.createElement('canvas'); cv.width = w * 2; cv.height = h * 2; const g = cv.getContext('2d');
    const local = (x, y) => { const X = x0 + x + .5, Y = y0 + y + .5; return [X * c + Y * sn, (-X * sn + Y * c) * flip]; }, inside = (x, y) => shape.in(...local(x, y));
    const tone = (M, sh, u, v) => { const t = (v - sh.b[2]) / (sh.b[3] - sh.b[2] || 1); return t < .2 ? M[0] : t < .66 ? M[1] : M[2]; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (!inside(x, y)) continue;
      const [u, v] = local(x, y); let col = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1) ? mat[3] : tone(mat, shape, u, v);
      if (col !== mat[3] && details) for (const [d, M] of details) if (d.in(u, v)) col = [[1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]].every(([a1, b1]) => d.in(u + a1, v + b1)) || d.b[1] - d.b[0] < 2.5 ? tone(M, d, u, v) : M[3];
      g.fillStyle = col; g.fillRect(x * 2, y * 2, 2, 2);
    }
    q = { cv, x: x0 * 2, y: y0 * 2, mid: [((u0 + u1) / 2 * c - (v0 + v1) / 2 * flip * sn) * 2, ((u0 + u1) / 2 * sn + (v0 + v1) / 2 * flip * c) * 2] }; PARTS.set(id, q); return q;
  }
  const ARMLEN = 34;
  // the angle on screen of the forearm at this moment of the move
  const armAt = (z) => z.a + side(z.a) * joints(z.t - z.wu)[1];
  // where the three joints are at time t: shoulder, elbow, wrist, and a way to find any point of the machine
  function skeleton(z, M, t) {
    const L = ARMLEN, E = max(10, round(L * .37)), dir = side(z.a), A = joints(t).map((q) => z.a + dir * q);
    // the step into it: the shoulder is carried forward while the arm is whipping through
    const lunge = t > 0 ? sin(clamp(t / .3, 0, 1) * PI) * 8 : t > -.3 ? -sin(clamp((t + .3) / .3, 0, 1) * PI / 2) * 5 : 0;
    const R = (a, u, v) => [(u * cos(a) - v * dir * sin(a)) * 2, (u * sin(a) + v * dir * cos(a)) * 2];
    const S = [M.x + cos(A[0]) * 26 + cos(z.a) * lunge, M.y - 22 + sin(A[0]) * 24 + sin(z.a) * lunge];
    const step = R(A[0], E, 0), El = [S[0] + step[0], S[1] + step[1]], fore = R(A[1], L - E, 0), Wr = [El[0] + fore[0], El[1] + fore[1]];
    const base = [[S, A[0], 0], [El, A[1], E], [Wr, A[2], L]];
    const at = (g, u, v) => { const [P, a, u0] = base[g], q = R(a, u - u0, v); return [P[0] + q[0], P[1] + q[1]]; };
    return { L, E, dir, A, S, El, Wr, R, at };
  }
  const angleStep = (a) => ((round(a / (PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
  // one part put on the skeleton: its picture, where it goes and the middle of it
  function placed(K, P, i, t, open) {
    const [shape, , , tag = {}] = P[i], uc = (shape.b[0] + shape.b[1]) / 2, g = uc < K.E - 2 ? 0 : uc < K.L + 2 ? 1 : 2;
    let pu = [0, K.E, K.L][g], pv = 0, a = K.A[g], W = [K.S, K.El, K.Wr][g], flip = K.dir;
    if (tag.spin) { [pu, pv] = tag.spin; W = K.at(1, pu, pv); a += tag.spin[2] * t * K.dir; } // the saw and the elbow turn
    if (tag.hang) { // the anchor hangs from the elbow and swings out behind the swing
      [pu, pv] = tag.hang; W = K.at(1, pu, pv); flip = 1;
      a = clamp((swipe(t - .09) - swipe(t)) * .9, -1.1, 1.1) * K.dir + sin(t * 17) * .12;
    }
    if (tag.finger) { [pu, pv] = tag.finger; W = K.at(2, pu, pv); a += open * ((pv + 1) / 14) * .5 * K.dir; }
    const q = paintPart(K.L, i, angleStep(a), flip), o = K.R(angleStep(a) / STEPS * PI * 2, pu, pv);
    if (flip !== K.dir) { o[0] = (pu * cos(a) - pv * sin(a)) * 2; o[1] = (pu * sin(a) + pv * cos(a)) * 2; }
    const x = ev(W[0] - o[0]), y = ev(W[1] - o[1]);
    return { cv: q.cv, x: x + q.x, y: y + q.y, mid: [x + q.mid[0], y + q.mid[1]], g };
  }
  // a hose or a rod between two points, drawn live so it can hang and swing: its edge first, then the body, then the light on it
  function cable(g, a, b, sag, r, mat, rings) {
    const n = max(6, round(hypot(b[0] - a[0], b[1] - a[1]) / 2)), mx = (a[0] + b[0]) / 2 + sag[0], my = (a[1] + b[1]) / 2 + sag[1], pts = [];
    for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; pts.push([ev(v * v * a[0] + 2 * u * v * mx + u * u * b[0]), ev(v * v * a[1] + 2 * u * v * my + u * u * b[1])]); }
    g.fillStyle = mat[3]; for (const [x, y] of pts) g.fillRect(x - r - 2, y - r - 2, r * 2 + 4, r * 2 + 4);
    g.fillStyle = mat[1]; for (const [x, y] of pts) g.fillRect(x - r, y - r, r * 2, r * 2);
    g.fillStyle = mat[0]; for (const [x, y] of pts) g.fillRect(x - r, y - r, 2, 2);
    if (rings) { g.fillStyle = mat[3]; for (let i = 5; i < n - 3; i += 8) { const dx = pts[i + 1][0] - pts[i - 1][0], dy = pts[i + 1][1] - pts[i - 1][1], l = hypot(dx, dy) || 1; for (let j = -r; j < r; j += 2) g.fillRect(ev(pts[i][0] - dy / l * j), ev(pts[i][1] + dx / l * j), 2, 2); } }
  }
  // the rods that pump as the elbow bends, and the loose hoses
  function lines(g, K, t, back) {
    const lagx = (swipe(t - .08) - swipe(t)) * 16 * K.dir, sway = [-sin(K.A[1]) * lagx, cos(K.A[1]) * lagx];
    if (back) {
      cable(g, K.at(0, -1, -8), K.at(1, K.E + 9, -9), [sway[0] + sin(t * 13) * 2, sway[1] - 16], 4, GUN, true);
      cable(g, K.at(0, 0, 7), K.at(1, K.L - 7, 11), [sway[0] * 1.4, sway[1] * 1.4 + 18 + sin(t * 19) * 3], 2, SHINE);
      const pump = sin(t * 34) * (t > -.3 && t < .35 ? 1.5 : .4);
      for (const v of [-4, 4]) cable(g, K.at(0, K.E * .45 + pump * (v > 0 ? 1 : -1), v), K.at(1, K.E + 6, v * 1.6), [0, 0], 2, SHINE);
    }
  }
  function arm(g, M, now) {
    const z = M.z, t = z.t - z.wu, dir = side(z.a);
    const fall = M.drop ? clamp((now - M.drop) / FALL, 0, 1) : clamp((t - z.act - z.rec * .15) / (z.rec * .75), 0, 1);
    if (fall >= 1) return;
    const K = skeleton(z, M, t), L = K.L, P = machine(L), n = P.length, step = floor(now / 90), a = K.A[1], c = cos(a), sn = sin(a);
    const build = clamp(z.t / (z.wu - .14), 0, 1), f = min(1, fall);
    // open while it is hauled back, clenched hard as it comes through, loose again after
    const open = t < -.12 ? clamp((z.t - z.wu * .4) / .2, 0, 1) : t < .04 ? 1 - clamp((t + .12) / .16, 0, 1) : clamp((t - .3) / .2, 0, 1) * .7;
    const shake = t > -.2 && t < 0 ? 2 : 0;
    // the pull that holds it: from the pirate's hand to the shoulder
    if (!fall && z.t > z.wu * .5) thread(g, M.x + cos(a) * 8, M.y - 22 + sin(a) * 6, K.S[0], K.S[1], step);
    // at the fastest point: the smear along the arc and two faint afterimages
    if (t >= 0 && t < .27 && !M.drop) {
      const head = K.A[2] * dir - z.a * dir, tail = max(-GIB.span - GIB.back, joints(t - .09)[2]);
      for (const [r, col] of [[134, '#ffffff'], [128, INK.I], [116, INK.I], [100, INK.i], [82, INK.d]]) { g.fillStyle = col; for (let q = tail, j = 0; q < head - .15; q += 5 / r, j++) if (j % 14 < 11) { const b = z.a + dir * q, s2 = q > head - .7 ? 4 : 2; g.fillRect(ev(M.x + cos(b) * r), ev(M.y - 22 + sin(b) * r), s2, s2); } }
    }
    const whole = build >= 1 && !M.drop && !f;
    if (whole) lines(g, K, t, true);
    // the order in which the parts click into place: from the shoulder outward
    const rank = P.map((q, i) => [q[0].b[0] + q[0].b[1], i]).sort((x, y) => x[0] - y[0]).reduce((o, q, j) => (o[q[1]] = j, o), []);
    for (let i = 0; i < n; i++) {
      const q = placed(K, P, i, t, open); let { x, y } = q;
      if (build < 1 && !M.drop) {
        const late = rank[i] / n * .6, u = clamp((build - late) / .38, 0, 1); if (u <= 0) continue;
        if (u < 1) {
          // out of the ground, or off a crate or barrel near by
          const [tx, ty] = q.mid, src = M.metal && M.metal.length && i % 3 === 0 ? M.metal[i % M.metal.length] : null, a0 = rnd(i + 5) * PI * 2;
          const x0 = src ? src[0] : M.x + cos(a0) * 46, y0 = src ? src[1] : M.y + sin(a0) * 20 + 4, e = u * u, X = x0 + (tx - x0) * e, Y = y0 + (ty - y0) * e - sin(u * PI) * 14;
          thread(g, X, Y, tx, ty, step + i); x += ev(X - tx); y += ev(Y - ty);
        }
        g.drawImage(q.cv, x, y); if (u >= 1 && build - late < .5) spark(g, q.mid[0], q.mid[1], 4);
        continue;
      }
      if (shake && (i + floor(z.t * 40)) % 3 === 0) x += (i % 2 ? 2 : -2); // the loose pieces rattle while it is held back
      if (f > 0) { x += ev((rnd(i + 9) - .5) * 34 * f); y += ev(f * f * (M.y + sn * L * 2 - q.mid[1]) - sin(f * PI) * 8 * rnd(i)); if (f > .6 && (i + floor(now / 50)) % 2) continue; }
      g.drawImage(q.cv, x, y);
    }
    if (t < 0 || M.drop) { if (!M.drop && t > -.25) for (let j = 0; j < 3; j++) { const [x, y] = K.at(j, [2, K.E, K.L][j], 0); if ((step + j) % 2) spark(g, x, y, 4); } return; }
    // bits shaken loose by the swing fly off the way it was going and drop
    for (let i = 0; i < 9; i++) {
      const born = .05 + i * .022, age = t - born; if (age < 0 || age > .34) continue;
      const Q = skeleton(z, M, born), [x0, y0] = Q.at(2, L + 14 - (i % 4) * 6, 0), b = Q.A[2] + dir * (1.1 + rnd(i) * .7), v = 150 + 130 * rnd(i + 3);
      if (age > .24 && (i + floor(now / 40)) % 2) continue;
      put(g, bit(i), x0 + cos(b) * v * age, y0 + sin(b) * v * age * .7 + 300 * age * age - 60 * age);
    }
    // where it stops: a star at the fist and dust thrown on in the way it was going
    const [hx, hy] = K.at(2, L + 20, 0), d = floor((t - .2) / .05), ca = cos(K.A[2]), sa = sin(K.A[2]);
    if (d >= 0 && d < 5) {
      if (d < 3) spark(g, hx - sa * dir * 14, hy + ca * dir * 14, 16 - d * 4);
      for (let i = 0; i < 14; i++) { const b = K.A[2] + dir * (PI / 2 + (rnd(i) - .5) * 1.6), r = 10 + d * (6 + 6 * rnd(i + 4)), back = 60 * rnd(i + 8); g.fillStyle = i % 2 ? DARK[1] : SHINE[2]; g.fillRect(ev(hx - ca * back + cos(b) * r), ev(hy - sa * back + sin(b) * r * .7), d < 3 ? 4 : 2, d < 3 ? 4 : 2); }
    }
  }

  // ================= Damned Punk: the blaster and the ray =================
  // [white, light, pink-violet, deep violet, edge]: the edge is a darker shade of the light itself
  const RAY = ['#ffffff', '#ffd0fb', '#e457f0', '#9a22c4', '#43085c'], PLASMA = ['#ffffff', '#ffa8f4', '#d535dd', '#4a0a62'];
  // grey metal with a touch of lilac, and the yellow of an old brass wheel
  const PLATE = ['#e6e0ec', '#a9a0b6', '#776e86', '#2d2739'], DEEP = ['#9d94ab', '#655d74', '#474053', '#1d1927'], GOLD = ['#fff0a6', '#d9b63e', '#98761c', '#4a3606'], PIPE2 = ['#f1ecf6', '#bdb3c9', '#857b95', '#2d2739'];
  // the parts of the blaster, u from where the pirate holds it toward the mouth: a thin ringed tail, a riveted engine, a yellow wheel,
  // and at the front a great square head with one round eye of light. `open` lifts the flaps of the head (0-3)
  function blaster(open) {
    const P = [], add = (...q) => P.push(q), bolts = (pts, M = PLATE) => pts.map(([u, v]) => [disc(u, v, 1.1), M]), slots = (u0, u1, v0, v1, step = 3, M = DEEP) => { const r = []; for (let v = v0; v < v1; v += step) r.push([box(u0, u1, v, v + 1.3, 0), M]); return r; };
    // the tail: the grip and a stack of rings
    add(poly([[5, 7], [12, 7], [9, 20], [3, 18]]), DEEP, bolts([[7, 15]]));
    add(box(-2, 6, -6, 6, 2), DEEP, slots(0, 4, -4, 5, 3, PLATE));
    for (const [u, h] of [[5, 9], [9, 11], [13, 9]]) add(box(u, u + 4.4, -h, h, 1.5), u === 9 ? PLATE : DEEP, [[box(u + 1.4, u + 2.8, -h + 2, h - 2, 0), u === 9 ? DEEP : PLASMA]]);
    // a little pressure dome and a horn on top of the engine
    add(disc(27, -15, 7), DEEP, [[disc(27, -15, 4.5), PLATE], [box(26, 28, -22, -8, 0), DEEP]]);
    add(box(15, 25, -19, -15, 1.5), PLATE, slots(16, 17.5, -19, -15, 1, DEEP));
    // the engine: a riveted block
    add(box(16, 44, -14, 14, 3), PLATE, [[box(16, 44, 6, 14, 0), DEEP], ...bolts([[19, -11], [24, -11], [19, 11], [24, 11], [30, 11], [36, 11]], PIPE2), [box(30, 38, -11, -4, 0), DEEP], [box(32, 36, -9.5, -5.5, 0), PLASMA]]);
    add(box(17, 26, -9, 9, 4), DEEP, [[disc(21.5, 0, 3.4), PLATE], [disc(21.5, 0, 1.4), DEEP]]);
    // the yellow wheel behind the head
    add({ b: [34, 52, -21, -3], in: (u, v) => { const du = u - 43, dv = v + 12, d = hypot(du, dv); return d <= 7.6 || (d <= 9.4 && cos(Math.atan2(dv, du) * 12) > .1); } }, GOLD, [[disc(43, -12, 6, 4.8), DEEP], [disc(43, -12, 3), DEEP], [disc(43, -12, 1.2), GOLD], ...bolts([[43, -16.6], [43, -7.4], [38.4, -12], [47.6, -12]], DEEP)], { spin: [43, -12] });
    // the neck of the head
    add(box(43, 51, -17, 17, 1), DEEP, slots(44, 50, -14, 15, 4, PLATE));
    // the great square head: two slabs, then the face that looks down the ray
    add(box(49, 58, -22, 21, 1.5), PLATE, [[box(52, 53.4, -22, 21, 0), DEEP], ...bolts([[50.6, 10], [55.6, 16]], DEEP), [disc(55.5, 8, 2.6), DEEP], [disc(55.5, 8, 1.1), GOLD]]);
    add(box(57, 72, -24, 23, 2), PLATE, [
      // four pointed vents, one over the other, glowing
      ...[0, 1, 2, 3].flatMap((i) => [[poly([[59, -18 + i * 5], [62, -20 + i * 5], [65, -18 + i * 5], [65, -16 + i * 5], [62, -18 + i * 5], [59, -16 + i * 5]]), PLASMA]]),
      [poly([[60, 14], [63.5, 7], [67, 14]]), GOLD], [poly([[62.3, 13], [63.5, 10.5], [64.7, 13]]), DEEP], ...bolts([[60, -22], [60, 20]], DEEP)]);
    // the face, seen a little from the front, with the round eye
    add(poly([[70, -24], [84, -19 - open], [84, 19 + open], [70, 23]]), PLATE, [[{ b: [70, 84, -14, 14], in: (u, v) => hypot((u - 77) / 6.6, v / 14) <= 1 }, DEEP], [{ b: [72, 83, -10, 10], in: (u, v) => hypot((u - 77.8) / 4.8, v / 10) <= 1 }, PLASMA], [{ b: [75, 82, -5, 5], in: (u, v) => hypot((u - 78.6) / 2.8, v / 5) <= 1 }, ['#ffffff', '#ffffff', '#ffffff', '#ffa8f4']], ...bolts([[73, -19], [81, -16], [73, 18], [81, 15]], DEEP)]);
    // the bumper and the grill under the chin
    add(box(58, 74, 20, 30, 1.5), DEEP, [...slots(60, 68, 22, 29, 2.6, PIPE2)]);
    add(box(56, 80, 18, 21.6, 1.5), PLATE, bolts([[59, 19.8], [77, 19.8]], DEEP));
    // flaps on the crown that lift as it fills
    add(box(62, 68, -28 - open * 1.5, -23, 1), DEEP, [[box(63, 67, -26.6 - open * 1.5, -25.2 - open * 1.5, 0), PLASMA]]);
    add(box(51, 56, -27, -21, 2), PIPE2, slots(51, 56, -25.5, -22, 2.4, DEEP));
    return P;
  }
  // worn on the arm, the whole machine is drawn smaller: the shapes themselves are shrunk and painted again, no picture is scaled.
  // A cuff clamps it round the forearm
  const SC = .65, shrink = (sh) => ({ b: sh.b.map((v) => v * SC), in: (u, v) => sh.in(u / SC, v / SC) });
  const worn2 = (open) => [...blaster(open), [box(-6, 0, -10, 10, 3), PLATE, [[box(-4, -2.4, -10, 10, 0), DEEP]]]].map(([sh, mat, details, tag]) => [shrink(sh), mat, details && details.map(([d, m]) => [shrink(d), m]), tag]);
  // where the mouth is, from the arm: art pixels of the full-size design
  const MUZZLE = 83;
  // one picture for the ray, redrawn pixel by pixel each frame: cheap, and clean at every angle
  const RAYCV = typeof document === 'undefined' ? null : document.createElement('canvas'), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const RGB = RAY.map(rgb);
  // from (x, y) along angle a: `len` long and `wide` half wide (screen pixels), at time t
  function ray(g, x, y, a, len, wide, t) {
    const L = len / 2, H = wide / 2, c = cos(a), sn = sin(a), pad = H * 2.3 + 2;
    const xs = [0, c * L], ys = [0, sn * L], x0 = floor(min(...xs) - pad), y0 = floor(min(...ys) - pad), w = Math.ceil(max(...xs) + pad) - x0, h = Math.ceil(max(...ys) + pad) - y0;
    if (w < 2 || h < 2) return;
    RAYCV.width = w; RAYCV.height = h; const q = RAYCV.getContext('2d'), img = q.createImageData(w, h), D = img.data;
    const set = (k, col, al = 255) => { D[k] = col[0]; D[k + 1] = col[1]; D[k + 2] = col[2]; D[k + 3] = al; };
    for (let py = 0; py < h; py++) for (let px = 0; px < w; px++) {
      const X = x0 + px + .5, Y = y0 + py + .5, u = X * c + Y * sn, v = -X * sn + Y * c; if (u < -2 || u > L + H) continue;
      // straight sides: it opens out of the mouth, runs true and ends round
      const swell = H * min(1, .4 + u / 22), r = (u > L - swell ? hypot(u - (L - swell), v) : Math.abs(v)) / swell, k = (py * w + px) * 4;
      if (r < .34) set(k, RGB[0]); else if (r < .56) set(k, RGB[1]); else if (r < .8) set(k, RGB[2]); else if (r < 1) set(k, RGB[3]); else if (r < 1.12) set(k, RGB[4]);
      else if (r < 1.5) set(k, RGB[2], 110); // a smooth glow round it
      // long straight streaks of light running down it, so it is seen to move
      const run = ((u - t * 520 + (v > 0 ? 37 : 0)) % 74 + 74) % 74;
      if (run < 34 && u > 10 && u < L - 10 && Math.abs(Math.abs(v) - swell * .66) < .7) set(k, RGB[run < 22 ? 0 : 1]);
    }
    q.putImageData(img, 0, 0); g.drawImage(RAYCV, ev(x) + x0 * 2, ev(y) + y0 * 2, w * 2, h * 2);
  }
  // a crooked spark of the violet light from one point to another, different every few frames
  function bolt(g, x0, y0, x1, y1, seed, amp) {
    const n = 6; let ax = x0, ay = y0; const L = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
    for (let i = 1; i <= n; i++) {
      const j = i < n ? (rnd(seed + i * 7) - .5) * amp * 2 : 0, bx = x0 + (x1 - x0) * i / n + nx * j, by = y0 + (y1 - y0) * i / n + ny * j, m = max(1, round(hypot(bx - ax, by - ay) / 2));
      for (let k = 0; k <= m; k++) { const X = ev(ax + (bx - ax) * k / m), Y = ev(ay + (by - ay) * k / m); g.fillStyle = RAY[2]; g.fillRect(X, Y, 4, 4); g.fillStyle = RAY[0]; g.fillRect(X, Y, 2, 2); }
      ax = bx; ay = by;
    }
  }
  // pink lightning crawling over the top and under the belly of the blaster, and curls of light smoke coming off it
  function crackle(g, at, step, k) {
    for (let i = 0; i < 3 + floor(k * 8); i++) {
      const s0 = step * 7 + i * 53, top = i % 2 === 0, u = 12 + rnd(s0) * 58, a = at(u, top ? -18 - rnd(s0 + 1) * 8 : 18 + rnd(s0 + 1) * 8), b = at(u - 8 - rnd(s0 + 2) * 16, top ? -30 - rnd(s0 + 3) * 14 : 28 + rnd(s0 + 3) * 12);
      bolt(g, a[0], a[1], b[0], b[1], s0 + 5, 9);
    }
    for (let i = 0; i < 6; i++) {
      const u = (step * .07 + rnd(i + 90)) % 1, [x, y] = at(58 - u * 44, -26), R = ev((3 + 8 * sin(u * PI)) * k), cy = ev(y - u * 30), cx = ev(x + sin(u * 6 + i) * 6);
      if (R < 2) continue;
      g.globalAlpha = .6 * (1 - u * .6); for (const [r, col] of [[R + 2, RAY[2]], [R, RAY[1]]]) { g.fillStyle = col; for (let dy = -r; dy <= r; dy += 2) { const dx = ev(Math.sqrt(max(0, r * r - dy * dy))); g.fillRect(cx - dx, cy + dy, dx * 2, 2); } }
      g.globalAlpha = 1;
    }
  }
  // the ball of light at the mouth
  function orb(g, x, y, r, t) {
    for (const [k, col] of [[1.35, RAY[4]], [1.15, RAY[3]], [.9, RAY[2]], [.62, RAY[1]], [.36, RAY[0]]]) { const R = ev(r * k * (1 + .08 * sin(t * 60 + k * 9))); g.fillStyle = col; for (let dy = -R; dy <= R; dy += 2) { const dx = ev(Math.sqrt(max(0, R * R - dy * dy))); g.fillRect(ev(x) - dx, ev(y) + dy, dx * 2, 2); } }
  }
  function cannon(g, M, now, W) {
    const z = M.z, t = z.t - z.wu, k = angleStep(z.a), a = k / STEPS * PI * 2, c = cos(a), sn = sin(a), dir = side(z.a);
    const fall = M.drop ? clamp((now - M.drop) / FALL, 0, 1) : clamp((t - z.act - z.rec * .3) / (z.rec * .65), 0, 1);
    if (fall >= 1) return;
    const firing = !M.drop && t >= 0 && t < z.act, charge = clamp((z.t - z.wu * .5) / (z.wu * .5), 0, 1), step = floor(now / 45);
    // the kick of the shot throws it back; it trembles while it fills and while it fires
    const kick = t >= 0 ? max(0, 14 - t * 60) + (firing ? 4 : 0) : 0, jx = firing || charge > .6 ? (step % 2) * 2 - 1 : 0, jy = firing || charge > .6 ? (step % 3 === 0 ? 2 : 0) : 0;
    const gx = M.x + c * (10 - kick * .6) + jx, gy = M.y - 18 + sn * (10 - kick * .6) + jy;
    const R = (u, v) => [(u * c - v * dir * sn) * 2 * SC, (u * sn + v * dir * c) * 2 * SC], at = (u, v) => { const o = R(u, v); return [gx + o[0], gy + o[1]]; };
    const open = firing ? 3 : round(charge * 3), P = worn2(open), n = P.length, build = clamp(z.t / (z.wu * .6), 0, 1), [mx, my] = at(MUZZLE, 0);
    // while it fills: the ground shakes loose, stones rise, light runs in from all round
    if (t < 0 && !M.drop) {
      for (let i = 0; i < 16; i++) { const u = (z.t * (1.1 + rnd(i) * .8) + rnd(i + 20)) % 1, a0 = rnd(i + 40) * PI * 2, r0 = 20 + 46 * rnd(i + 60), x = M.x + cos(a0) * r0, y = M.y + sin(a0) * r0 * .45 - u * u * 46 * clamp(z.t / z.wu, 0, 1); g.fillStyle = i % 3 ? DARK[1] : RAY[2]; g.fillRect(ev(x), ev(y), i % 4 ? 2 : 4, i % 4 ? 2 : 4); }
      if (charge > 0) for (let i = 0; i < 22; i++) { const u = (z.t * 2.6 + rnd(i + 5)) % 1, a0 = rnd(i + 7) * PI * 2, r0 = (1 - u) * (40 + 40 * rnd(i)); for (let j = 0; j < 4; j++) { const rr = r0 + j * 4; g.fillStyle = j ? RAY[j < 2 ? 2 : 3] : RAY[1]; g.fillRect(ev(mx + cos(a0) * rr), ev(my + sin(a0) * rr), 2, 2); } }
    }
    const rank = P.map((q, i) => [q[0].b[0] + q[0].b[1], i]).sort((x, y) => x[0] - y[0]).reduce((o, q, j) => (o[q[1]] = j, o), []);
    for (let i = 0; i < n; i++) {
      const [shape, , , tag = {}] = P[i]; let pu = 0, pv = 0, ang = a, W0 = [gx, gy];
      if (tag.spin) { [pu, pv] = tag.spin; W0 = at(pu, pv); ang = a + z.t * z.t * 10 * dir; }
      const q = paintPart(open, i, angleStep(ang), dir, worn2), aa = angleStep(ang) / STEPS * PI * 2;
      const o = [(pu * cos(aa) - pv * dir * sin(aa)) * 2 * SC, (pu * sin(aa) + pv * dir * cos(aa)) * 2 * SC];
      let x = ev(W0[0] - o[0]) + q.x, y = ev(W0[1] - o[1]) + q.y; const mid = [ev(W0[0] - o[0]) + q.mid[0], ev(W0[1] - o[1]) + q.mid[1]];
      if (build < 1 && !M.drop) {
        const late = rank[i] / n * .62, u = clamp((build - late) / .36, 0, 1); if (u <= 0) continue;
        if (u < 1) {
          const src = M.metal && M.metal.length && i % 3 === 0 ? M.metal[i % M.metal.length] : null, a0 = rnd(i + 15) * PI * 2, x0 = src ? src[0] : M.x + cos(a0) * 70, y0 = src ? src[1] : M.y + sin(a0) * 30 + 4, e = u * u, X = x0 + (mid[0] - x0) * e, Y = y0 + (mid[1] - y0) * e - sin(u * PI) * 22;
          thread(g, X, Y, mid[0], mid[1], step + i); x += ev(X - mid[0]); y += ev(Y - mid[1]);
        }
        g.drawImage(q.cv, x, y); if (u >= 1 && build - late < .45) spark(g, mid[0], mid[1], 6); continue;
      }
      if (fall > 0) { x += ev((rnd(i + 9) - .5) * 40 * fall); y += ev(fall * fall * (M.y - mid[1] + 6) - sin(fall * PI) * 10 * rnd(i)); if (fall > .6 && (i + floor(now / 50)) % 2) continue; }
      g.drawImage(q.cv, x, y);
    }
    // the hoses lie over the body and swing: a fat one from the neck down to the tail, a yellow one over the top
    if (fall === 0 && build >= 1 && !M.drop) {
      cable(g, at(47, 8), at(29, 8), [sin(now / 67) * 3, 20 + sin(now / 51) * 2], 5, PIPE2, true);
      cable(g, at(29, 8), at(10, 7), [sin(now / 59) * 2, -8], 3, PIPE2, true);
      cable(g, at(24, -12), at(37, -2), [7 + sin(now / 73) * 2, -13], 2, GOLD, false);
    }
    if (M.drop) return;
    if (t < 0) {
      if (charge > 0) {
        orb(g, mx, my, 3 + charge * charge * 19, z.t);
        for (let i = 0; i < 4 + floor(charge * 6); i++) { const s0 = step * 13 + i * 31, a0 = rnd(s0) * PI * 2, r0 = 24 + 30 * rnd(s0 + 1); bolt(g, mx, my, mx + cos(a0) * r0 * charge, my + sin(a0) * r0 * charge, s0, 7); }
        // the collars light one after another, and the light arcs between the prongs
        for (let i = 0; i < floor(charge * 3.9); i++) { const [x, y] = at(25 + i * 9, -13 - i); spark(g, x, y, 6); }
        if (charge > .3) crackle(g, at, step, charge);
      }
      return;
    }
    const after = t - z.act;
    if (after < .18) {
      const env = after > 0 ? 1 - after / .18 : min(1, .4 + t / .1), len = min(reachOf(W, M.x, M.y, a), 300 + t * 3000), wide = (BEAM.half - 1 + max(0, 6 - t * 40)) * env * (1 + .03 * sin(now / 40));
      // the ray leaves from the mouth and ends where the rule ends
      const near = hypot(mx - M.x, my - (M.y - 18)); if (len > near + 30 && wide > 2) ray(g, mx, my, a, len - near, wide, t);
      orb(g, mx + c * 18, my + sn * 18, (24 + max(0, 24 - t * 140)) * env, z.t); crackle(g, at, step, env);
      // great forks thrown off the mouth, some of them down into the ground
      for (let i = 0; i < 5; i++) { const s0 = step * 23 + i * 61, a0 = a + (i % 2 ? 1 : -1) * (1.3 + rnd(s0) * 1.3), r0 = (46 + 44 * rnd(s0 + 1)) * env, x1 = mx + cos(a0) * r0, y1 = my + sin(a0) * r0; bolt(g, mx, my, x1, y1, s0 + 2, 13); bolt(g, x1, y1, x1 + (rnd(s0 + 3) - .5) * 40, i % 2 ? M.y + 6 : y1 + (rnd(s0 + 4) - .5) * 40, s0 + 5, 8); }
      // the flash and the two rings at the mouth as it goes off
      if (t < .22) { const d = floor(t / .045), R0 = 16 + d * 16; spark(g, mx, my, max(8, 52 - d * 9)); g.fillStyle = d < 2 ? RAY[0] : RAY[1]; for (let i = 0; i < 36; i++) { const b = i / 36 * PI * 2; g.fillRect(ev(mx + cos(b) * R0 * (.55 + .45 * Math.abs(sin(b - a)))), ev(my + sin(b) * R0 * (.55 + .45 * Math.abs(cos(b - a)))), d < 2 ? 4 : 2, d < 2 ? 4 : 2); } }
      // the ground torn up under it, and dust thrown out behind
      for (let i = 0; i < 26; i++) { const u = (t * (1.6 + rnd(i)) + rnd(i + 3)) % 1, along = rnd(i + 11) * (len - 130), sd = i % 2 ? 1 : -1, x = mx + c * along - sn * sd * (wide + u * 30), y = M.y + sn * along + c * sd * (wide * .5 + u * 16) - sin(u * PI) * 20; g.fillStyle = i % 3 === 0 ? RAY[2] : DARK[i % 2]; g.fillRect(ev(x), ev(y), u < .5 ? 4 : 2, u < .5 ? 4 : 2); }
      // where it strikes: a burst on everyone it bites
      for (const e of W.enemies()) { const dx = e.x - M.x, dy = e.y - M.y, along = dx * c + dy * sn, off = Math.abs(dy * c - dx * sn); if (!e.alive || along < 0 || along > len || off > BEAM.half + e.r) continue; spark(g, e.x, e.y - 14, 14 + (step % 3) * 6); }
    } else {
      // spent: the mouth smokes
      for (let i = 0; i < 9; i++) { const u = ((after - .18) * 2.4 + rnd(i)) % 1; if (after > z.rec * .7) break; g.fillStyle = i % 2 ? '#c9c3d6' : '#8d86a0'; const s0 = u < .5 ? 6 : 4; g.fillRect(ev(mx + (rnd(i + 4) - .5) * 30 + c * u * 16), ev(my - u * 34 + (rnd(i + 8) - .5) * 10), s0, s0); }
    }
  }

  // the pieces come out of the ground around the feet and fly to their place: nine drawings
  function gather(g, M, to, k, seed, n) {
    const step = floor(k * 8) / 8;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * PI * 2, r = 18 + 16 * rnd(seed + i + 40), x0 = M.x + cos(a) * r, y0 = M.y + sin(a) * r * .45 + 2, late = rnd(seed + i + 80) * .35, u = clamp((step - late) / (1 - late), 0, 1), e = u * u;
      if (u >= 1) continue;
      const x = x0 + (to[0] - x0) * e, y = y0 + (to[1] - y0) * e - sin(u * PI) * 10;
      if (u <= 0) { g.fillStyle = INK.d; g.fillRect(ev(x0) - 2, ev(y0), 6, 2); g.fillStyle = INK.t; g.fillRect(ev(x0), ev(y0) - 2 - (floor(step * 8) % 2) * 2, 2, 2); continue; }
      thread(g, x, y, to[0], to[1], floor(step * 8)); put(g, bit(i), x, y);
    }
  }
  // the pieces let go and drop: six drawings
  function crumble(g, M, from, k, seed, n) {
    const u = floor(k * 6) / 6;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * PI * 2, v = 6 + 14 * rnd(seed + i + 20), x = from[0] + cos(a) * v * u, floorY = M.y + sin(a) * 6, y = min(floorY, from[1] - 8 * u + (floorY - from[1] + 8) * u * u * 1.4);
      if (u > .66 && (i + floor(k * 24)) % 2) continue; // the last ones blink out
      put(g, bit(i), x, y);
    }
  }
  function worn(g, M, now, W) {
    if (M.z) { ({ x: arm, z: volley, c: cannon })[M.z.kind](g, M, now, W); return; }
    const age = now - M.born, gone = (now - M.last - STAY) / FALL, k = clamp(age / BUILD, 0, 1), B = M.blow, dir = M.dir, hands = bare(M.kind);
    const fx = dir === 1 ? 1 : dir === 3 ? -1 : 0, fy = dir === 0 ? 1 : dir === 2 ? -1 : 0; // where the fist looks
    const smash = B && B.clip === 'cast:jikim4', heavy = B && (smash || B.fourth);
    if (gone > 0) { if (hands) { crumble(g, M, M.r, gone, 3, 7); crumble(g, M, M.l, gone, 9, 4); } else for (let i = 0; i < 3; i++) crumble(g, M, M.tip ? M.tip[i] : M.r, gone, i * 7, 2); return; }
    if (hands) {
      if (k < 1) { gather(g, M, M.r, k, 11, 9); gather(g, M, M.l, k, 57, 6); }
      if (k > .5) {
        if (smash && B.t > B.m.wu * .3 && B.t < B.m.wu + B.m.act + B.m.rec * .5) {
          // the pieces of both hands come together over the head and ahead, and open out as they fall on the enemy
          const mx = (M.r[0] + M.l[0]) / 2, my = (M.r[1] + M.l[1]) / 2, grow = clamp(B.t / B.m.wu, 0, 1), out = B.t > B.m.wu + B.m.act ? 1.25 : 1;
          if (grow < 1) gather(g, M, [mx, my], grow, 91, 10);
          cluster(g, grow < 1 ? HEAP.slice(0, 3 + floor(grow * 7)) : HEAP, mx, my, fx || (fy ? 0 : 1), fy, now, (grow < 1 ? .6 + .3 * grow : 1) * out);
        } else {
          const lead = B && B.clip === 'cast:jikim2' ? 'l' : 'r';
          for (const h of dir === 3 ? ['r', 'l'] : ['l', 'r']) { const [x, y] = M[h]; if (h === lead) cluster(g, FIST, x, y, fx, fy, now); else { put(g, bit(4), x + fx * 5, y + fy * 5); put(g, bit(1), x - fx * 8, y - fy * 8 - 4); } }
        }
      }
    } else if (M.tip) {
      // beside the weapon, not on it: three small pieces on one side and the other, so the blade is seen
      const dx = M.tip[2][0] - M.r[0], dy = M.tip[2][1] - M.r[1], L = hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, step = floor(now / 90);
      for (let i = 0; i < 3; i++) {
        const side = (i % 2 ? -1 : 1) * 12, x = M.tip[i][0] - uy * side, y = M.tip[i][1] + ux * side + ((step + i * 2) % 4 === 0 ? -2 : 0);
        if (k < 1) gather(g, M, [x, y], k, 23 + i * 13, 2); if (k > .4) { if ((step + i) % 3 === 0) thread(g, x, y, M.tip[i][0], M.tip[i][1], step); put(g, bit([4, 1, 4][i]), x, y); }
      }
      // the fourth blow: a loose head of scrap just past the end of the blade
      if (heavy) { const u = clamp(B.t / B.m.wu, 0, 1), x = M.tip[2][0] + ux * 10, y = M.tip[2][1] + uy * 10; if (u < 1) gather(g, M, [x, y], u, 71, 8); if (u > .5) cluster(g, FIST, x - ux * 5, y - uy * 5, ux, uy, now); }
    }
    if (B) blowFx(g, M, B, hands, heavy);
  }
  // what a blow leaves behind: streaks while it travels, a star of light and chips where it ends. A gun spits scrap
  function blowFx(g, M, B, hands, heavy) {
    const t = B.t - B.m.wu; if (t < 0 || t > B.m.act + .14) return;
    const a = B.a, c = cos(a), s = sin(a), d = floor(t / (B.m.act + .14) * 6); // six drawings
    const from = hands ? (B.clip === 'cast:jikim2' ? M.l : B.clip === 'cast:jikim4' ? [(M.r[0] + M.l[0]) / 2, (M.r[1] + M.l[1]) / 2] : M.r) : M.tip ? M.tip[2] : M.r;
    const x = from[0] + c * (heavy ? 14 : 9), y = from[1] + s * (heavy ? 14 : 9);
    const gun = !!B.m.ranged || /pistol|rifle|slingshot/.test(M.kind);
    if (gun) { for (let i = 0; i < (heavy ? 12 : 7); i++) { const b = a + (rnd(i) - .5) * .7, r = 8 + d * (7 + 5 * rnd(i + 5)); if (d < 5 || i % 2) put(g, bit(4), from[0] + cos(b) * r, from[1] + sin(b) * r); } return; }
    if (d < 3) { g.fillStyle = d ? INK.i : INK.I; for (let i = -1; i <= 1; i++) for (let j = 0; j < 8 - d * 2; j++) g.fillRect(ev(from[0] - c * (8 + j * 2) - s * i * 5), ev(from[1] - s * (8 + j * 2) + c * i * 5), 2, 2); }
    if (d >= 1 && d <= 3) spark(g, x, y, (heavy ? 10 : 6) - (d - 1) * 2);
    const n = heavy ? 10 : 5; for (let i = 0; i < n; i++) { const b = a + (rnd(i + 2) - .5) * (heavy ? 3.4 : 2), r = 4 + d * (3 + 3 * rnd(i + 9)) * (heavy ? 1.4 : 1); if (d >= 1 && d < 5) { g.fillStyle = EDGE.i; g.fillRect(ev(x + cos(b) * r) - 2, ev(y + sin(b) * r + d * d * .4) - 2, 6, 6); g.fillStyle = i % 3 ? INK.I : INK.r; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r + d * d * .4), 2, 2); } }
    // the fourth blow breaks the ground: a ring of dust and iron
    if (B.clip === 'cast:jikim4') { const R0 = 8 + d * 5, gy = M.y + s * 26, gx = M.x + c * 26; if (d >= 1) for (let i = 0; i < 16; i++) { const b = i / 16 * PI * 2; g.fillStyle = i % 2 ? INK.d : INK.i; g.fillRect(ev(gx + cos(b) * R0), ev(gy + sin(b) * R0 * .5), d < 4 ? 4 : 2, 2); } }
  }
  function things(add, g, now, W) {
    for (const p of [W.player, ...W.mates.values()]) { const A = WORN.get(p); if (A) add(p.y + (A.dir === 2 ? .6 : -.6), () => plates(g, A, now)); }
    for (const p of [W.player, ...W.mates.values()]) { const M = MEM.get(p); if (M && M.r) add(p.y + (M.dir === 2 ? -.5 : M.z && M.z.kind === 'x' ? (sin(armAt(M.z)) > .2 ? 90 : -.5) : M.z && M.z.kind === 'c' ? (sin(M.z.a) > -.2 ? 90 : -.5) : .5), () => worn(g, M, now, W)); }
  }

  // ================= the Awakening: the form key at full mastery. 20 s awake, then 60 s of rest (as the Ice and the Mochi). New moves on the keys =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (p, me) => (me ? p.awake > 0 : !!(p.fk && p.fk[1]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const max = (window.COMBAT.FRUITS.jiki.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Magnet mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', '#d4fff6', true); W.shake(10); W.noise(1, .22, 1800); W.tone(48, .9, 'sawtooth', .09, 40); W.tone(700, .6, 'square', .04, 900);
    return true;
  }
  function awakeTick(p, dt) { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt); }

  // ---------- Z awakened, Assign (Nick's pick, "Scrap ball"): the enemy is made magnetic and all the metal about flies to them, clamps into one ball round them and crushes ----------
  // range = how far ahead it finds them, else it closes `ahead` in front · r = what the ball takes in · come = the first pieces · shut = the ball is closed · squeeze = it draws in · crush · end · first = its share on closing
  const BALL = { range: 240, ahead: 110, r: 44, come: .3, shut: 1.05, squeeze: 1.85, crush: 2.2, end: 3, first: .3 };
  const BALLS = [];
  const assign = K.move('Assign', 'You make an enemy magnetic. All the metal about flies to them, clamps into one great ball round them and crushes. A boss is never held.', 'jikiassign', 440, [.5, .25, .35], 40, 120, 12, { parts: 'jikiassign', short: 'Assign', icon: 'jiki_repel', knock: 0, radius: 0 });
  function ballAt(c, W) {
    let best = null, near = 1e9; for (const t of W.targets()) { const dx = t.x - c.x, dy = t.y - c.y, d = hypot(dx, dy), off = Math.abs(Math.atan2(sin(Math.atan2(dy, dx) - c.a), cos(Math.atan2(dy, dx) - c.a))); if (d < BALL.range && off < 1.2 && d + off * 60 < near && W.clear(c.x, c.y, t.x, t.y)) { near = d + off * 60; best = t; } }
    return best;
  }
  function use(i, a, W) { const p = W.player; if (a.cast === 'jikiassign' && !(p.fcd[i] > 0) && W.canAct()) { const foe = ballAt({ x: p.x, y: p.y, a: p.face }, W); if (foe) p.face = Math.atan2(foe.y - p.y, foe.x - p.x); } }
  function bind(c, m, mine, W) {
    const foe = ballAt(c, W), q = { x: foe ? foe.x : c.x + cos(c.a) * BALL.ahead, y: foe ? foe.y : c.y + sin(c.a) * BALL.ahead, foe, big: clamp((foe && foe.def && foe.def.scale) || 1, 1, 1.7), t: 0, m, mine, beat: 0, pieces: ballPieces(), keys: [{}, {}] };
    BALLS.push(q);
  }
  const hears = (q, W) => hypot(q.x - W.player.x, q.y - W.player.y) < 420;
  function world(W, dt) {
    bulls(W, dt);
    rottens(W, dt);
    for (let i = BALLS.length - 1; i >= 0; i--) {
      const q = BALLS[i]; q.t += dt; const near = hears(q, W);
      // until it is shut it goes where they go
      if (q.foe && q.foe.alive && q.t < BALL.shut) { q.x = q.foe.x; q.y = q.foe.y; }
      const inside = () => W.targets().filter((t) => hypot(t.x - q.x, (t.y - q.y) * 1.3) <= BALL.r * q.big + (t.r || 7));
      if (q.beat === 0 && q.t >= BALL.come) { q.beat = 1; if (near) { W.noise(.7, .14, 2600); W.tone(90, .8, 'sawtooth', .07, 220); } }
      if (q.beat === 1 && q.t >= BALL.shut) {
        q.beat = 2; if (q.mine) for (const t of inside()) W.damage(t, { ...q.m, m: q.m.m * BALL.first, lunge: 0, uid: {}, ball: BALL.crush - q.t + .1, stag: 30, knock: .1 }, Math.atan2(t.y - q.y, t.x - q.x));
        if (near) { W.shake(7); W.noise(.3, .24, 500); W.noise(.12, .14, 3400); W.tone(70, .35, 'square', .12, -30); }
      }
      if (q.beat === 2 && q.t >= BALL.squeeze) { q.beat = 3; if (near) { W.tone(40, .5, 'sawtooth', .12, 180); W.noise(.4, .12, 1400); W.shake(4); } }
      if (q.beat === 3 && q.t >= BALL.crush) {
        q.beat = 4; if (q.mine) for (const t of inside()) W.damage(t, { ...q.m, m: q.m.m * (1 - BALL.first), lunge: 0, uid: {}, knock: 60 }, Math.atan2(t.y - q.y, t.x - q.x));
        if (near) { W.shake(q.mine ? 14 : 6); W.noise(.8, .3, 160); W.noise(.3, .2, 2800); W.tone(38, .7, 'sine', .28, -18); W.tone(900, .3, 'square', .05, -600); if (q.mine) W.freeze(.12); }
      }
      if (q.t > BALL.end) BALLS.splice(i, 1);
    }
  }
  // ---- heavy scrap with real sides: each piece a few flat faces, turned, lit from the upper left and painted on the art pixels with a dark line round it ----
  const MATS = [['#3a4054', '#5c657c', '#8a93a6', '#d2dae4'], ['#4a2416', '#7a3a20', '#a8552a', '#d68446'], ['#222432', '#343a4c', '#50586e', '#808aa0'], ['#60420e', '#94681a', '#e8bc48', '#ffe896'], ['#968a78', '#c8bca4', '#f0e8d2', '#fffffa'], ['#8a5cf0', '#b48cff', '#e6d4ff', '#ffffff']].map((m) => m.map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))));
  const EDGEC = [24, 22, 38], LIT = [-.449, .299, .838];
  const norm = (v) => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const add3 = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  // a frame along d, rolled
  function axes(d, roll) { const u = norm(d), t = Math.abs(u[2]) < .9 ? [0, 0, 1] : [0, 1, 0], v = norm(cross(t, u)), w = cross(u, v), c = cos(roll), s = sin(roll); return [u, add3([v[0] * c, v[1] * c, v[2] * c], w, s), add3([w[0] * c, w[1] * c, w[2] * c], v, -s)]; }
  // faces: [corners around its own middle, the way it looks, which metal]
  function slab(F, at, [u, v, w], a, b, d, mat) {
    const P = (i, j, k) => add3(add3(add3(at, u, a * i), v, b * j), w, d * k);
    for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) { const pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => { const q = ax === 0 ? [s, x, y] : ax === 1 ? [x, s, y] : [x, y, s]; return P(...q); }), n = [u, v, w][ax]; F.push([pts, [n[0] * s, n[1] * s, n[2] * s], mat]); }
  }
  function cog(F, at, axis, r, th, mat) {
    const [u, v, w] = axes(axis, 0), pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, rr = r * (i % 4 < 2 ? 1.3 : 1); pts.push(add3(add3(at, v, cos(a) * rr), w, sin(a) * rr)); }
    for (const s of [1, -1]) { F.push([pts.map((q) => add3(q, u, s * th / 2)), [u[0] * s, u[1] * s, u[2] * s], mat]); F.push([[0, 1, 2, 3, 4, 5, 6, 7].map((i) => add3(add3(add3(at, u, s * (th / 2 + .8)), v, cos(i / 8 * PI * 2) * r * .36), w, sin(i / 8 * PI * 2) * r * .36)), [u[0] * s, u[1] * s, u[2] * s], 2]); }
    for (let i = 0; i < 16; i++) { const a = pts[i], b = pts[(i + 1) % 16]; F.push([[add3(a, u, th / 2), add3(b, u, th / 2), add3(b, u, -th / 2), add3(a, u, -th / 2)], norm(add3([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], at, -1)), mat]); }
  }
  // a piece of its own, built round nought: girder, plate, cog or bar
  function piece(kind, dir, roll, big, mat) {
    const F = [], [u, v, w] = axes(dir, roll);
    if (kind === 0) { slab(F, [0, 0, 0], [u, v, w], big * 1.25, big * .1, big * .34, mat); for (const k of [-1, 1]) slab(F, add3([0, 0, 0], w, k * big * .36), [u, v, w], big * 1.25, big * .36, big * .09, mat); }
    else if (kind === 1) { slab(F, [0, 0, 0], [u, v, w], big * .9, big * .7, big * .2, mat); for (const k of [-.62, .62]) slab(F, add3(add3([0, 0, 0], u, k * big), w, big * .24), [u, v, w], 1, 1, .7, 2); }
    else if (kind === 2) cog(F, [0, 0, 0], dir, big * .72, big * .34, mat === 2 ? 3 : mat);
    else slab(F, [0, 0, 0], [u, v, w], big * 1.1, big * .24, big * .24, mat);
    return F;
  }
  // the ball: where each piece ends up on it, and where it comes from. Some are left out at the front, so they can be seen inside
  function ballPieces() {
    const L = [], N = 88, mats = [0, 0, 0, 0, 2, 1];
    for (let i = 0; i < N; i++) {
      const z = 1 - 2 * (i + .5) / N, a = i * 2.39996, f = Math.sqrt(1 - z * z), d = [cos(a) * f, sin(a) * f, z];
      if (d[1] > .35 && Math.abs(d[0]) < .45 && z > -.25 && z < .65) continue;
      const tang = norm(cross(d, [rnd(i + 1) - .5, rnd(i + 2) - .5, rnd(i + 3) - .5])), kind = i % 9 === 0 ? 2 : i % 4 === 0 ? 0 : 1, mat = kind === 2 && i % 18 === 0 ? 3 : mats[floor(rnd(i + 4) * mats.length)];
      const F = piece(kind, kind === 2 ? d : tang, kind === 2 ? 0 : Math.atan2(d[1], d[0]), kind === 0 ? 9.5 : kind === 2 ? 9 : 6.5 + rnd(i + 5) * 3.5, mat);
      L.push({ i, d, F, mid: d, late: rnd(i + 6), from: norm([d[0] + (rnd(i + 7) - .5), d[1] + (rnd(i + 8) - .5), max(-.1, d[2] + (rnd(i + 9) - .4))]) });
    }
    return L;
  }
  const SHEETS = new Map();
  // paint some pieces: [faces, where its middle is] each, in art pixels from the ground under the ball
  function scrap(g, key, gx, gy, list) {
    if (!list.length) return;
    const view = (p) => [p[0], p[1] * .6 - p[2] * .85, p[1] * .85 + p[2] * .6], faces = []; let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    list.forEach(([F, at], id) => { for (const [pts, n, mat] of F) { if (n[1] * .85 + n[2] * .6 <= .02) continue; const V = pts.map((p) => view(add3(at, p, 1))); for (const [x, y] of V) { x0 = min(x0, x); y0 = min(y0, y); x1 = max(x1, x); y1 = max(y1, y); } faces.push([V, n, mat, id]); } });
    x0 = floor(x0) - 2; y0 = floor(y0) - 2; const w = Math.ceil(x1) - x0 + 3, h = Math.ceil(y1) - y0 + 3; if (w < 1 || h < 1 || w > 600 || h > 600) return;
    let S = SHEETS.get(key); if (!S) { S = document.createElement('canvas'); SHEETS.set(key, S); } S.width = w; S.height = h;
    const q = S.getContext('2d'), img = q.createImageData(w, h), D = img.data, deep = new Float32Array(w * h).fill(-1e9), who = new Int16Array(w * h).fill(-1), lit = new Uint8Array(w * h);
    for (const [V, n, mat, id] of faces) {
      const lam = n[0] * LIT[0] + n[1] * LIT[1] + n[2] * LIT[2], col = MATS[mat][lam > .55 ? 2 : lam > .05 ? 1 : 0];
      // the depth over the face, from three of its corners
      const [a, b] = [V[0], V[1]]; let c = V[2], det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); for (let k = 3; k < V.length && Math.abs(det) < 2; k++) { c = V[k]; det = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); } if (Math.abs(det) < .01) continue;
      const zx = ((b[2] - a[2]) * (c[1] - a[1]) - (c[2] - a[2]) * (b[1] - a[1])) / det, zy = ((c[2] - a[2]) * (b[0] - a[0]) - (b[2] - a[2]) * (c[0] - a[0])) / det;
      let top = 1e9, bot = -1e9; for (const p of V) { top = min(top, p[1]); bot = max(bot, p[1]); }
      for (let y = max(0, floor(top - y0)); y <= min(h - 1, Math.ceil(bot - y0)); y++) {
        const Y = y0 + y + .5; let l = 1e9, r = -1e9;
        for (let k = 0; k < V.length; k++) { const p = V[k], s = V[(k + 1) % V.length]; if ((p[1] > Y) === (s[1] > Y)) continue; const X = p[0] + (Y - p[1]) / (s[1] - p[1]) * (s[0] - p[0]); l = min(l, X); r = max(r, X); }
        for (let x = max(0, round(l - x0)); x < min(w, round(r - x0)); x++) { const k = y * w + x, z = a[2] + zx * (x0 + x + .5 - a[0]) + zy * (Y - a[1]); if (z <= deep[k]) continue; deep[k] = z; who[k] = id; lit[k] = lam > .55 ? mat + 1 : 0; D[k * 4] = col[0]; D[k * 4 + 1] = col[1]; D[k * 4 + 2] = col[2]; D[k * 4 + 3] = 255; }
      }
    }
    const set = (k, c) => { D[k * 4] = c[0]; D[k * 4 + 1] = c[1]; D[k * 4 + 2] = c[2]; D[k * 4 + 3] = 255; };
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x, around = [k - 1, k + 1, k - w, k + w];
      if (who[k] < 0) { if (around.some((j) => who[j] >= 0)) set(k, EDGEC); continue; }
      if (around.some((j) => who[j] >= 0 && who[j] !== who[k] && deep[j] - deep[k] > 1.5)) set(k, EDGEC);
      else if (lit[k] && who[k - w] !== who[k]) set(k, MATS[lit[k] - 1][3]);
    }
    q.putImageData(img, 0, 0); const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(S, ev(gx) + x0 * 2, ev(gy) + y0 * 2, w * 2, h * 2); g.imageSmoothingEnabled = sm;
  }
  // lightning: a thin white-hot crooked line in a violet glow, with a fork off it
  function arc(g, x0, y0, x1, y1, seed, fork) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 6) return; const n = max(3, round(L / 12)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, P = [[x0, y0]];
    for (let i = 1; i < n; i++) { const u = i / n, j = (rnd(seed + i * 7) - .5) * 20 + (rnd(seed + i * 13) - .5) * 8; P.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]); } P.push([x1, y1]);
    const line = (col, s, off) => { g.fillStyle = col; for (let i = 1; i < P.length; i++) { const m = Math.ceil(hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 2) || 1; for (let k = 0; k <= m; k++) g.fillRect(ev(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / m) - off, ev(P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / m) - off, s, s); } };
    g.globalAlpha = .3; line('#8c6cff', 6, 2); g.globalAlpha = 1; line('#f2ecff', 2, 0);
    if (fork) { const a = P[floor(n / 2)], t = Math.atan2(y1 - y0, x1 - x0) + (rnd(seed + 3) > .5 ? .8 : -.8); arc(g, a[0], a[1], a[0] + cos(t) * L * .3, a[1] + sin(t) * L * .3, seed + 91, false); }
  }
  const HEART = 27; // how high the middle of the ball is, art pixels
  // one ball at this moment, split into what is behind the one inside and what is before them
  function ballNow(q) {
    const t = q.t, R = 23 * q.big, pull = smooth((t - BALL.squeeze) / (BALL.crush - BALL.squeeze)), burst = t - BALL.crush, back = [], front = [], flying = [], trem = pull > 0 && burst < 0 ? (floor(t * 40) % 2) * 2 - 1 : 0;
    for (const P of q.pieces) {
      const from = BALL.come + P.late * (BALL.shut - BALL.come - .34), u = clamp((t - from) / .34, 0, 1); if (u <= 0) continue;
      let at;
      if (burst >= 0) { if (burst > .45 && (P.i + floor(burst * 30)) % 2) continue; const v = 120 + 90 * P.late; at = [P.d[0] * (R + v * burst), P.d[1] * (R + v * burst), max(1, HEART * q.big + P.d[2] * R + (P.d[2] * v + 60) * burst - 260 * burst * burst)]; }
      else {
        const r = R * (1 - .3 * pull) * (1 + .04 * sin(t * 23 + P.i)), home = [P.d[0] * r + trem, P.d[1] * r, HEART * q.big + P.d[2] * r], e = u * u;
        at = u < 1 ? add3(home, P.from, (1 - e) * (90 + 50 * P.late)) : home;
        if (u < 1) at[2] = max(2, at[2]);
      }
      (u < 1 && burst < 0 ? flying : P.d[1] < 0 ? back : front).push([P.F, at, P]);
    }
    return { back, front, flying };
  }
  function ballThings(add, ctx, W) {
    for (const q of BALLS) {
      let B = null; const now = () => B || (B = ballNow(q)), gx = q.x, gy = q.y;
      add(gy - 1, () => scrap(ctx, q.keys[0], gx, gy, now().back), q);
      add(gy + 1, () => {
        const t = q.t, b = now(), step = floor(t * 18), hy = gy - HEART * q.big * 1.7, R = 46 * q.big;
        scrap(ctx, q.keys[1], gx, gy, b.front);
        // the pieces still on their way, each with the air torn behind it
        for (const [F, at, P] of b.flying) {
          const x = gx + at[0] * 2, y = gy + (at[1] * .6 - at[2] * .85) * 2, ex = P.from[0], ey = P.from[1] * .6 - P.from[2] * .85;
          ctx.fillStyle = 'rgba(232,236,255,.7)'; for (let k = 6; k < 26; k += 2) ctx.fillRect(ev(x + ex * k), ev(y + ey * k), 2, 2);
          scrap(ctx, P.F, gx, gy, [[F, at]]);
        }
        // the mark on them: light drawn in from all round
        if (t < BALL.shut) for (let i = 0; i < 5; i++) { const a = i * 1.257 + step * .9, far = R + 26 + 30 * rnd(step + i); arc(ctx, gx + cos(a) * far, hy + sin(a) * far * .7, gx + cos(a) * 8, hy + sin(a) * 8, step * 13 + i, i % 2 === 0); }
        else if (t < BALL.crush) for (let i = 0; i < 4; i++) { const a = i * 1.57 + step * 1.9, a2 = a + 1.1; arc(ctx, gx + cos(a) * R * .8, hy + sin(a) * R * .7, gx + cos(a2) * R * 1.35, hy + sin(a2) * R, step * 29 + i, i < 2); }
        const burst = t - BALL.crush;
        if (burst >= 0 && burst < .5) {
          if (burst < .07) { ctx.fillStyle = 'rgba(242,236,255,.85)'; for (let y = -R; y <= R; y += 2) { const half = ev(Math.sqrt(R * R - y * y)); ctx.fillRect(ev(gx) - half, ev(hy + y * .9), half * 2, 2); } }
          if (burst < .2) for (let i = 0; i < 8; i++) arc(ctx, gx, hy, gx + cos(i * .785 + .3) * (70 + 260 * burst), hy + sin(i * .785 + .3) * (50 + 180 * burst), step * 7 + i, true);
          for (const [late, col] of [[0, '#f2ecff'], [.08, '#8c6cff']]) { const a = burst - late; if (a < 0 || a > .3) continue; const r = 30 + a * 420; ctx.fillStyle = col; for (let k = 0; k < 6.283; k += 3 / r) { if (a > .18 && sin(k * 17) < 0) continue; ctx.fillRect(ev(gx + cos(k) * r), ev(gy + sin(k) * r * .6), a < .16 ? 4 : 2, a < .16 ? 4 : 2); } }
        }
      }, q);
    }
  }
  // on the ground: the shadow of the ball and the cracks it drives into it
  function under(ctx) {
    bullUnder(ctx);
    rottenUnder(ctx);
    for (const q of BALLS) {
      const shut = smooth((q.t - BALL.come) / (BALL.shut - BALL.come)), fade = 1 - smooth((q.t - BALL.crush - .4) / .4), w = 52 * q.big * shut; if (w < 4) continue;
      ctx.fillStyle = `rgba(16,12,34,${.34 * fade * (q.t < BALL.crush ? 1 : .4)})`; for (let y = -w * .42; y <= w * .42; y += 2) { const half = ev(w * Math.sqrt(1 - (y / (w * .43)) ** 2)); if (half > 0) ctx.fillRect(ev(q.x) - half, ev(q.y + y + 4), half * 2, 2); }
      if (q.t < BALL.shut) continue;
      const long = (q.t > BALL.crush ? 1.7 : 1) * q.big; ctx.fillStyle = `rgba(24,30,20,${.85 * fade})`;
      for (let i = 0; i < 9; i++) { let a = i * .698 + rnd(i) * .4, x = q.x + cos(a) * 26 * q.big, y = q.y + sin(a) * 13 * q.big; for (let k = 0; k < 4; k++) { a += (rnd(i * 5 + k) - .5) * 1.1; const nx = x + cos(a) * 11 * long, ny = y + sin(a) * 6 * long; for (let j = 0; j < 6; j++) ctx.fillRect(ev(x + (nx - x) * j / 6), ev(y + (ny - y) * j / 6), k < 2 ? 4 : 2, 2); x = nx; y = ny; } }
    }
  }
  // ---------- X awakened, Punk Corna Dio (Nick's pick, "Scrap bull"): a great bull builds itself out of iron in front of you, paws the ground and charges through everyone in its way ----------
  // built = it is whole · go = it charges · stop = it has run its course and bursts · end · far = how far it runs · wide = half the lane · burst = how far the burst reaches · run / last = shares of its damage
  const BULL = { built: .7, go: 1.05, stop: 1.8, end: 2.45, far: 190, wide: 52, burst: 95, view: 1.35, run: .65, last: .35, size: .86 };
  const BULLS = [];
  const corna = K.move('Punk Corna Dio', 'A great bull builds itself out of iron in front of you and charges, running over everyone in its way, then bursts apart.', 'jikibull', 620, [.4, .3, .5], 46, 150, 16, { parts: 'jikibull', short: 'Corna Dio', icon: 'jiki_arm', knock: 0, radius: 0 });
  // the bull standing at nought, facing along x: [faces, where it sits, which part, how late it arrives]
  let HERD = null;
  const BONE = 4, GLOW = 5;
  function hornOf(a, b, c, w) {
    const mid = [0, 1, 2].map((i) => (a[i] + 2 * b[i] + c[i]) / 4), F = [];
    for (let i = 0; i < 12; i++) { const t = i / 11, j = 1 - t, at = [0, 1, 2].map((k) => j * j * a[k] + 2 * t * j * b[k] + t * t * c[k] - mid[k]), d = [0, 1, 2].map((k) => 2 * j * (b[k] - a[k]) + 2 * t * (c[k] - b[k])), r = w * (1 - t * .85) / 2; slab(F, at, axes(d, .6), Math.max(1.5, hypot(...d) / 11), r, r, BONE); }
    return [F, mid];
  }
  // plates, beams and cogs laid all over an egg shape
  function hide(L, c, rx, ry, rz, n, size, part, seed) {
    for (let i = 0; i < n; i++) {
      const z = 1 - 2 * (i + .5) / n, a = i * 2.39996, f = Math.sqrt(1 - z * z), d = [cos(a) * f, sin(a) * f, z], at = [c[0] + d[0] * rx, c[1] + d[1] * ry, c[2] + d[2] * rz], tang = norm(cross(d, [rnd(seed + i) - .5, rnd(seed + i + 1) - .5, rnd(seed + i + 2) - .5])), mat = [0, 0, 0, 2, 1][floor(rnd(seed + i + 3) * 5)];
      const F = i % 11 === 0 ? piece(2, d, 0, size, i % 22 === 0 ? 3 : 0) : i % 5 === 0 ? piece(0, tang, rnd(seed + i + 4) * 3, size * 1.05, mat) : piece(1, tang, Math.atan2(d[1], d[0]), size * (.8 + rnd(seed + i + 5) * .4), mat);
      L.push({ F, at, part });
    }
  }
  function herd() {
    if (HERD) return HERD; const L = [];
    hide(L, [-18, 0, 38], 33, 15, 19, 110, 7.5, 'body', 10);
    hide(L, [12, 0, 38], 17, 13, 17, 55, 7, 'body', 200);
    hide(L, [31, 2, 27], 13, 11, 13, 52, 5.5, 'head', 300);
    hide(L, [43, 3, 20], 8, 8, 8, 24, 4, 'head', 400);
    for (const [a, b, c] of [[[30, -9, 36], [44, -22, 40], [62, -14, 46]], [[30, 13, 34], [46, 26, 34], [64, 16, 44]]]) { const [F, at] = hornOf(a, b, c, 9); L.push({ F, at, part: 'head' }); }
    // a dark muzzle with a brass ring through it, so the head reads apart from the body
    { const F = []; slab(F, [0, 0, 0], axes([1, 0, -.25], 0), 6, 7.5, 6, 2); L.push({ F, at: [51, 3, 17], part: 'head' }); }
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, F = []; slab(F, [0, 0, 0], axes([0, -sin(a), cos(a)], 0), 2.2, 1.6, 1.6, 3); L.push({ F, at: [57, 3 + cos(a) * 6.5, 10 + sin(a) * 6.5], part: 'head' }); }
    for (let i = 0; i < 6; i++) { const [F, at] = hornOf([-34 + i * 10, 0, 55 - (i < 2) * 4], [-38 + i * 10, 0, 62], [-45 + i * 10, 0, 67], 6); L.push({ F, at, part: 'body' }); }
    // brass bands on the horns, great cogs at shoulder and hip, a core burning through the iron and two smoking pipes
    for (const [at, d] of [[[41, -15.5, 39], [.7, -.7, .1]], [[41, 19.5, 37.5], [.7, .7, .1]]]) { const F = []; slab(F, [0, 0, 0], axes(d, 0), 2.6, 4.8, 4.8, 3); L.push({ F, at, part: 'head' }); }
    for (const [x, y, z, r] of [[9, 16, 41, 5.6], [-33, 17, 37, 5]]) for (const side of [-1, 1]) { const F = []; cog(F, [0, 0, 0], [0, side, 0], r, 4, 3); L.push({ F, at: [x, side * y, z], part: 'body' }); }
    for (const side of [-1, 1]) for (const [x, z, y] of [[-15, 37, 16.5], [-10, 39, 17.5], [-5, 41, 17]]) { const F = []; slab(F, [0, 0, 0], axes([.35, 0, 1], 0), 7, 1.4, 1.2, GLOW); L.push({ F, at: [x, side * y, z], part: 'body' }); }
    for (const side of [-1, 1]) { const d = [-.45, side * .3, .84]; let F = []; slab(F, [0, 0, 0], axes(d, 0), 9, 3, 3, 2); L.push({ F, at: [-2, side * 8, 59], part: 'body' }); F = []; slab(F, [0, 0, 0], axes(d, 0), 2, 4, 4, 3); L.push({ F, at: [-6, side * 10.8, 66.5], part: 'body' }); }
    L.forEach((P, i) => { P.late = rnd(i + 31); P.from = norm([rnd(i + 32) - .5, rnd(i + 33) - .5, rnd(i + 34) * .6]); });
    return HERD = L;
  }
  // a leg of blocks from the hip to the hoof
  function leg(L, hip, foot, thick, seed) {
    const d = [foot[0] - hip[0], foot[1] - hip[1], foot[2] - hip[2]], len = hypot(...d), n = max(3, round(len / (thick * .55)));
    for (let i = 0; i < n; i++) { const u = i / (n - 1), F = []; slab(F, [0, 0, 0], axes(d, (rnd(seed + i) - .5) * .7), thick * .55, thick * (.5 + .08 * (i % 2)) * (1 - u * .15), thick * .5 * (1 - u * .15), i === n - 1 ? 2 : [0, 0, 2, 1][floor(rnd(seed + i + 9) * 4)]); L.push({ F, at: [hip[0] + d[0] * u, hip[1] + d[1] * u, hip[2] + d[2] * u], part: 'leg', late: rnd(seed + i), from: [0, 0, 1] }); }
  }
  function charge(c, m, mine, W) {
    const a = c.a, x = c.x + cos(a) * 52, y = c.y + sin(a) * 40; let far = 40; while (far < BULL.far && W.clear(x, y, x + cos(a) * (far + 30), y + sin(a) * (far + 30))) far += 30;
    BULLS.push({ x0: x, y0: y, x, y, a, turn: Math.atan2(sin(a) / .6, cos(a)), far, d: 0, t: 0, m, mine, got: new Set(), beat: 0, step: 0, keys: {} });
  }
  const bullAt = (q) => { const u = clamp((q.t - BULL.go) / (BULL.stop - BULL.go), 0, 1); return q.far * (u < .35 ? u * u / .35 * .9 : .315 + (u - .35) / .65 * .685); };
  function bulls(W, dt) {
    for (let i = BULLS.length - 1; i >= 0; i--) {
      const q = BULLS[i]; q.t += dt; q.d = bullAt(q); q.x = q.x0 + cos(q.a) * q.d; q.y = q.y0 + sin(q.a) * q.d; const near = hears(q, W);
      if (q.beat === 0 && q.t >= BULL.built) { q.beat = 1; if (near) { W.shake(6); W.noise(.5, .2, 240); W.tone(62, .5, 'sawtooth', .14, -20); } }
      if (q.t >= BULL.go && q.t < BULL.stop) {
        if (q.t >= BULL.go + q.step * .11) { q.step++; if (near) { W.noise(.1, .2, 170); W.tone(48, .12, 'sine', .2, -20); W.shake(q.mine ? 7 : 3); } }
        if (q.mine) for (const t of W.targets()) { if (q.got.has(t)) continue; const dx = t.x - q.x0, dy = t.y - q.y0, along = dx * cos(q.a) + dy * sin(q.a), off = Math.abs(dy * cos(q.a) - dx * sin(q.a)); if (along > -40 && along < q.d + 74 && off < BULL.wide + (t.r || 7)) { q.got.add(t); W.damage(t, { ...q.m, m: q.m.m * BULL.run, lunge: 0, uid: {}, knock: 130 }, q.a + (dy * cos(q.a) - dx * sin(q.a) > 0 ? .6 : -.6)); W.freeze(.05); } }
      }
      if (!q.off && q.t >= BULL.go) { q.off = true; if (near) { W.shake(q.mine ? 10 : 4); W.noise(.4, .28, 900); W.tone(90, .35, 'sawtooth', .18, -50); } }
      if (q.beat === 1 && q.t >= BULL.stop) {
        q.beat = 2; const hx = q.x + cos(q.a) * 66, hy = q.y + sin(q.a) * 40;
        if (q.mine) for (const t of W.targets()) if (hypot(t.x - hx, t.y - hy) <= BULL.burst + (t.r || 7)) W.damage(t, { ...q.m, m: q.m.m * BULL.last, lunge: 0, uid: {}, knock: 100 }, Math.atan2(t.y - hy, t.x - hx));
        if (near) { W.shake(q.mine ? 14 : 6); W.noise(.8, .3, 160); W.noise(.3, .2, 2800); W.tone(36, .7, 'sine', .28, -18); if (q.mine) W.freeze(.1); }
      }
      if (q.t > BULL.end) BULLS.splice(i, 1);
    }
  }
  let wide = 1;
  function zoom(Z, W) {
    const p = W.player, huge = (p.state === 'attack' && p.move && p.move.cast === 'jikirotten' && p.t < p.move.wu) || ROTTENS.some((q) => heardBy(q, W) && q.t < ROT.end - .5), big = BULLS.some((q) => hears(q, W) && q.t < BULL.end - .3);
    const to = huge ? ROT.view : big ? BULL.view : 1; wide += Math.max(-.045, Math.min(.05, to - wide)); Z.v = Math.max(Z.v, Math.round(wide * 32) / 32);
  }
  // a billow of dust: round, curled at the edge, lit from the upper left
  const DUST = [['#4a3a22', '#a8905c', '#d8c48c', '#f4e8c4'], ['#2a2440', '#7c789a', '#b6b0cc', '#eceaf6']];
  function puff(ctx, x, y, r, mat, seed) {
    const C = DUST[mat], disc = (cx, cy, rr, col) => { ctx.fillStyle = col; for (let j = -ev(rr); j <= rr; j += 2) { const half = ev(Math.sqrt(max(0, rr * rr - j * j))); if (half > 0) ctx.fillRect(ev(cx) - half, ev(cy) + j, half * 2, 2); } };
    const lobes = [[0, 0, 1], [-.7, .2, .62], [.72, .15, .6], [.05 + (rnd(seed) - .5) * .5, -.62, .66]];
    for (const [dx, dy, k] of lobes) disc(x + dx * r, y + dy * r, r * k + 2, C[0]);
    for (const [dx, dy, k] of lobes) disc(x + dx * r, y + dy * r, r * k, C[1]);
    for (const [dx, dy, k] of lobes) disc(x + dx * r - r * .14, y + dy * r - r * .18, r * k * .7, C[2]);
    disc(x - r * .28, y - r * .5, r * .3, C[3]);
  }
  // the bull as it is now: every piece turned to the way it runs
  function bullPieces(q) {
    const t = q.t, run = t >= BULL.go && t < BULL.stop, paw = t >= BULL.built && t < BULL.go, burst = t - BULL.stop, L = [], gait = t * 26;
    const bob = run ? Math.abs(sin(gait)) * 5 : sin(t * 7) * 1.2, rear = paw ? sin((t - BULL.built) / (BULL.go - BULL.built) * PI) * 7 : 0, nod = run ? -3 + sin(gait + 1) * 2 : paw ? -rear * .8 : 0;
    const legs = [];
    [[-36, -9, -50, 0], [-28, 10, -30, 1.1], [6, -9, 2, 3.1], [14, 10, 30, 4.2]].forEach(([hx, hy, fx, ph], n) => {
      let foot = [fx, hy, 2];
      if (run) foot = [hx + sin(gait + ph) * 26, hy, 2 + max(0, cos(gait + ph)) * 15];
      else if (paw && n === 3) foot = [fx - 14 + sin(t * 30) * 14, hy, 2 + max(0, cos(t * 30)) * 11];
      leg(legs, [hx, hy, 28 + bob], foot, 9.5, 500 + n * 40);
    });
    const c = cos(q.turn), sn = sin(q.turn), S = BULL.size, rot = (v) => [v[0] * c - v[1] * sn, v[0] * sn + v[1] * c, v[2]];
    for (const P of [...herd(), ...legs]) {
      let at = [P.at[0] * S, P.at[1] * S, (P.at[2] + (P.part === 'leg' ? 0 : bob) + (P.part === 'head' ? nod : 0) + (P.part !== 'leg' && P.at[0] > 0 ? rear : 0)) * S]; at = rot(at);
      let flying = null;
      if (t < BULL.built) { const from = .05 + P.late * (BULL.built - .35), u = clamp((t - from) / .3, 0, 1); if (u <= 0) continue; const off = (1 - u * u) * (80 + 60 * P.late), w = rot(P.from); at = [at[0] + w[0] * off, at[1] + w[1] * off, max(2, at[2] + w[2] * off)]; if (u < 1) flying = w; }
      if (burst >= 0) { if (burst > .4 && (floor(burst * 30) + floor(P.late * 9)) % 2) continue; const v = 130 + 170 * P.late, out = norm([at[0] * .6 + 40 * c, at[1] * .6 + 40 * sn, at[2] - 24]); at = [at[0] + out[0] * v * burst, at[1] + out[1] * v * burst, max(2, at[2] + (out[2] * v + 90) * burst - 330 * burst * burst)]; }
      L.push([P.F.map(([pts, n, mat]) => [pts.map((p) => { const r = rot(p); return [r[0] * S, r[1] * S, r[2] * S]; }), rot(n), mat]), at, flying]);
    }
    return { L, bob, nod, rear, rot, run, paw, burst };
  }
  function bullThings(add, ctx, W) {
    for (const q of BULLS) add(q.y + 2, () => {
      const t = q.t, B = bullPieces(q), step = floor(t * 18), c = cos(q.a), sn = sin(q.a), x = q.x, y = q.y, P = (p) => { const r = B.rot(p); return [x + r[0] * 2 * BULL.size, y + (r[1] * .6 - r[2] * .85) * 2 * BULL.size]; };
      // the air torn behind it
      if (B.run) for (let i = 0; i < 26; i++) { const back = 70 + rnd(step + i) * 110, side = (rnd(i * 3 + 1) - .5) * 80, up = 12 + rnd(i * 5 + 2) * 96, len = 30 + rnd(step * 2 + i) * 70; ctx.fillStyle = i % 3 ? 'rgba(232,236,255,.75)' : 'rgba(170,140,255,.8)'; for (let k = 0; k < len; k += 2) ctx.fillRect(ev(x - c * (back + k) - sn * side), ev(y - sn * (back + k) + c * side * .5 - up), 2, 2); }
      // loose iron circling it: the far half behind, the near half in front
      const orbit = (near_) => { if (t < BULL.built || B.burst >= 0) return; for (let i = 0; i < 18; i++) { const an = t * 4 + i * .349, s_ = sin(an); if ((s_ > 0) !== near_) continue; const ox = x + cos(an) * (115 + rnd(i) * 26), oy = y + s_ * 42 - 30 - rnd(i + 5) * 70 + sin(t * 6 + i) * 5, k = 2 + floor(rnd(i + 9) * 3) * 2; ctx.fillStyle = '#181626'; ctx.fillRect(ev(ox) - k - 2, ev(oy) - k / 2 - 2, k * 2 + 4, k + 4); ctx.fillStyle = i % 3 ? '#8a93a6' : '#a8552a'; ctx.fillRect(ev(ox) - k, ev(oy) - k / 2, k * 2, k); ctx.fillStyle = '#d2dae4'; ctx.fillRect(ev(ox) - k, ev(oy) - k / 2, k, 2); } };
      orbit(false);
      scrap(ctx, q.keys, x, y, B.L);
      orbit(true);
      for (const [, at, w] of B.L) if (w) { const sx = x + at[0] * 2, sy = y + (at[1] * .6 - at[2] * .85) * 2; ctx.fillStyle = 'rgba(232,236,255,.65)'; for (let k = 8; k < 24; k += 2) ctx.fillRect(ev(sx + w[0] * k), ev(sy + (w[1] * .6 - w[2] * .85) * k), 2, 2); }
      if (B.burst < 0 && t >= BULL.built - .15) {
        // its eyes blazing, steam out of its nose, violet fire out of its chimneys and lightning from horn to horn
        const up = (x_, y_, z_) => P([x_, y_, z_ + B.bob + (x_ > 0 ? B.rear : 0) + (x_ > 23 ? B.nod : 0)]);
        for (const side of [-1, 1]) {
          if (B.rot([.6, side, 0])[1] > -.35) { const [ex, ey] = up(44, 3 + side * 9, 28); ctx.fillStyle = '#181626'; ctx.fillRect(ev(ex) - 12, ev(ey) - 6, 24, 12); ctx.fillStyle = '#8c5cff'; ctx.fillRect(ev(ex) - 10, ev(ey) - 4, 20, 8); ctx.fillStyle = '#e6d4ff'; ctx.fillRect(ev(ex) - 6, ev(ey) - 2, 14, 4); ctx.fillStyle = '#ffffff'; ctx.fillRect(ev(ex), ev(ey) - 2, 6, 4); for (let k = 0; k < (B.run ? 26 : 10); k += 2) { ctx.fillStyle = k < 8 ? '#e6d4ff' : '#8c5cff'; ctx.fillRect(ev(ex - c * (k + 6)), ev(ey - sn * (k + 6) - k * .25 + sin(t * 20 + k * .4) * 2), 2, 2); } }
          for (let i = 0; i < 16; i++) { const u = (t * 2.6 + i / 16 + side * .17) % 1, [fx_, fy_] = up(-7 - u * (B.run ? 46 : 12), side * (11.5 + sin(u * 9 + i) * 3), 69 + u * 30), r = ev(3 + sin(u * PI) * 9); if (r < 2) continue; ctx.fillStyle = u < .25 ? '#ffffff' : u < .5 ? '#d4bcff' : u < .75 ? '#8c5cff' : '#3c2c6c'; for (let j = -r / 2; j < r / 2; j += 2) { const half = ev(Math.sqrt(max(0, r * r / 4 - j * j))); if (half > 0) ctx.fillRect(ev(fx_) - half, ev(fy_) + j, half * 2, 2); } }
        }
        const [ax, ay] = up(62, -14, 46), [bx, by] = up(64, 16, 44);
        if (B.run && step % 3 === 0) arc(ctx, ax, ay, bx, by, step * 29 + 5, true);
        for (let i = 0; i < 4; i++) { const [lx, ly] = up(-40 + rnd(step + i) * 70, (rnd(step + i + 7) - .5) * 24, 54); arc(ctx, lx, ly, lx + (rnd(step * 3 + i) - .5) * 90 - c * 30, ly - 20 - rnd(step * 5 + i) * 50, step * 17 + i, i < 2); }
        // the air splitting in front of its horns
        if (B.run) for (let k = 0; k < 3; k++) { const u = (t * 5 + k / 3) % 1, [hx_, hy_] = up(84 - u * 34, 0, 30), R = 24 + u * 58; ctx.fillStyle = u < .4 ? '#ffffff' : '#b48cff'; for (let an = -1.25; an <= 1.25; an += 2.5 / R) { const fwd = cos(an) * R * .34, sd = sin(an) * R, th = u < .7 ? 4 : 2; ctx.fillRect(ev(hx_ + c * fwd - sn * sd), ev(hy_ + sn * fwd + c * sd * .8), th, th); } }
      }
      // the dirt its hooves tear up
      if (B.run || B.paw) for (let i = 0; i < 20; i++) { const u = (t * 3.2 + rnd(i + 60)) % 1, back = (B.run ? 60 + u * 130 : -u * 20), side = (rnd(i + 61) - .5) * (60 + u * 70), r = ev(6 * (1 - u) + 2); const dx = x - c * back - sn * side, dy = y - sn * back + c * side * .6 - sin(u * PI) * (14 + rnd(i + 62) * 26); if (i % 3) puff(ctx, dx, dy, r * .9 + 2, 0, i); else { ctx.fillStyle = '#3c2e1a'; ctx.fillRect(ev(dx) - 4, ev(dy) - 2, 8, 6); ctx.fillStyle = '#8a6c40'; ctx.fillRect(ev(dx) - 2, ev(dy) - 4, 6, 4); } }
      const g = t - BULL.go;
      if (g >= 0 && g < .4) {
        const gx = q.x0, gy = q.y0;
        if (g < .16) for (let i = 0; i < 9; i++) arc(ctx, gx + cos(i * .7) * 20, gy - 40 + sin(i * .7) * 20, gx + cos(i * .7) * (110 + 260 * g), gy - 40 + sin(i * .7) * (70 + 170 * g), step * 11 + i, i % 3 === 0);
        for (const [late, col] of [[0, '#f2ecff'], [.09, '#8c6cff']]) { const a2 = g - late; if (a2 < 0 || a2 > .28) continue; const r = 30 + a2 * 420; ctx.fillStyle = col; for (let k = 0; k < 6.283; k += 3 / r) { if (a2 > .17 && sin(k * 19) < 0) continue; const th = ev(10 - a2 * 26) || 2; ctx.fillRect(ev(gx + cos(k) * r), ev(gy + sin(k) * r * .6), th, th); } }
      }
      const b = B.burst;
      if (b >= 0 && b < .45) {
        const hx = x + c * 66, hy = y + sn * 40 - 30;
        if (b < .07) { ctx.fillStyle = 'rgba(242,236,255,.85)'; for (let j = -110; j <= 110; j += 2) { const half = ev(Math.sqrt(12100 - j * j)); ctx.fillRect(ev(hx) - half, ev(hy + j * .65), half * 2, 2); } }
        if (b < .26) for (let i = 0; i < 14; i++) arc(ctx, hx, hy, hx + cos(i * .449) * (130 + 420 * b), hy + sin(i * .449) * (90 + 290 * b), step * 7 + i, i % 2 === 0);
        // a churning wall of dust rolling out, the far side drawn first
        const roll = [];
        for (let i = 0; i < 46; i++) { const an = rnd(i + 90) * 6.283, u = b / .45, reach = (40 + rnd(i + 91) * 150) * (1 - (1 - u) * (1 - u)), r = (14 + rnd(i + 92) * 18) * (1 - u * u * .85); if (r < 4) continue; roll.push([hy + 30 + sin(an) * reach * .55 - u * 40 * rnd(i + 93), hx + cos(an) * reach, r, i % 3 ? 0 : 1, i]); }
        for (const [dy, dx, r, mat, i] of roll.sort((p, q2) => p[0] - q2[0])) puff(ctx, dx, dy, r, mat, i);
        for (const [late, col] of [[0, '#f2ecff'], [.08, '#8c6cff']]) { const a = b - late; if (a < 0 || a > .3) continue; const r = 40 + a * 460; ctx.fillStyle = col; for (let k = 0; k < 6.283; k += 3 / r) { if (a > .18 && sin(k * 17) < 0) continue; ctx.fillRect(ev(hx + cos(k) * r), ev(hy + 30 + sin(k) * r * .6), 4, 4); } }
      }
    }, q);
  }
  // on the ground: its shadow, and the two ruts it ploughs
  function bullUnder(ctx) {
    for (const q of BULLS) {
      const fade = 1 - smooth((q.t - BULL.stop - .3) / .35), c = cos(q.a), sn = sin(q.a), w = 74 * smooth(q.t / BULL.built);
      if (w > 4 && q.t < BULL.stop) { ctx.fillStyle = 'rgba(16,12,34,.32)'; for (let y = -w * .34; y <= w * .34; y += 2) { const half = ev(w * Math.sqrt(1 - (y / (w * .35)) ** 2)); if (half > 0) ctx.fillRect(ev(q.x) - half, ev(q.y + y), half * 2, 2); } }
      for (const side of [-1, 1]) for (let d = 0; d < q.d; d += 3) { const j = (rnd(floor(d / 9) + side * 7) - .5) * 7, x = q.x0 + c * d - sn * (side * 24 + j), y = q.y0 + sn * d + c * (side * 16 + j * .5); ctx.fillStyle = `rgba(40,26,14,${.8 * fade})`; ctx.fillRect(ev(x) - 4, ev(y) - 2, 10, 6); ctx.fillStyle = `rgba(196,164,104,${.75 * fade})`; ctx.fillRect(ev(x) - 4, ev(y) - 4 + (side > 0 ? 8 : 0), 8, 2); }
    }
  }
  // ---------- C awakened, Punk Rotten (Nick's picture): all the island's iron builds a spiked skull and two spiked wheel fists over it. The fists hammer the island, then both come down at once ----------
  // grab = everyone under it is pinned · up = it is whole and roars · rain = the first punch · n punches, one each `every` · wind = both fists rise · crush = both land · end · first / each = shares of the damage
  const ROT = { reach: 900, view: 2.7, grab: .5, up: 1.6, rain: 2.3, every: .21, n: 12, slam: .16, wind: 4.9, crush: 5.5, burst: 6, end: 7.1, first: .1, each: .04 };
  const ROTTENS = [];
  const heardBy = (q, W) => q.mine || hypot(q.sx - W.player.x, q.sy - W.player.y) < 1000;
  const rotten = K.move('Punk Rotten', 'All the metal of the island builds a spiked skull and two spiked fists over it. They hammer everything below, then come down together.', 'jikirotten', 900, [1.1, .4, .6], 60, 130, 60, { parts: 'jikirotten', short: 'Rotten', icon: 'jiki_beam', knock: 0, radius: 0, jetBlow: 1 });
  const ART = {};
  if (typeof Image !== 'undefined') for (const k of ['parts', 'name']) { ART[k] = new Image(); ART[k].src = 'fx/jiki-rotten-' + k + '.png'; }
  const ready = (k) => ART[k] && ART[k].complete && ART[k].naturalWidth;
  // where every piece of junk sits: [x, y, w, h on the sheet, x, y in the thing it belongs to]
  let JUNKS = null;
  if (typeof fetch === 'function') fetch('fx/jiki-rotten-parts.json').then((r) => r.json()).then((d) => { JUNKS = d; }).catch(() => {});
  const junkReady = () => JUNKS && ready('parts');
  function summon(c, m, mine, W) {
    const q = { x: c.x, y: c.y, sx: c.x, sy: c.y, t: 0, m, mine, got: new Set(), next: 0, lands: [], beat: {}, punches: [] };
    for (let i = 0; i < ROT.n; i++) { const side = i % 2 ? 1 : -1, sd = (c.x * 7 + c.y * 13 + i * 97) % 997; q.punches.push({ side, x: c.x + side * (90 + rnd(sd) * 420), y: c.y - 10 + rnd(sd + 1) * 260, at: ROT.rain + i * ROT.every }); }
    ROTTENS.push(q);
  }
  const inReach = (q, t) => q.got.has(t) || hypot(t.x - q.sx, t.y - q.sy) <= ROT.reach + (t.r || 7);
  const blow = (q, W, t, share, extra) => W.damage(t, { ...q.m, m: q.m.m * share, lunge: 0, uid: {}, ...extra }, Math.atan2(t.y - q.y, t.x - q.x));
  function rottens(W, dt) {
    for (let i = ROTTENS.length - 1; i >= 0; i--) {
      const q = ROTTENS[i]; q.t += dt; const heard = heardBy(q, W);
      const once = (name, at, f) => { if (!q.beat[name] && q.t >= at) { q.beat[name] = true; f(); } };
      if (q.mine && q.t >= ROT.grab && q.t < ROT.grab + .3) for (const t of W.targets()) if (!q.got.has(t) && inReach(q, t)) { q.got.add(t); blow(q, W, t, ROT.first, { pinned: max(.4, ROT.crush - q.t + .15), stag: 20, knock: .1 }); }
      once('call', .1, () => { if (heard) { W.shake(6); W.noise(1.4, .18, 300); W.tone(44, 1.4, 'sawtooth', .1, 90); } });
      once('roar', ROT.up, () => { if (heard) { W.shake(16); W.noise(.9, .3, 140); W.noise(.3, .2, 2400); W.tone(36, 1, 'sine', .3, -12); if (q.mine) W.freeze(.12); } });
      // each punch goes for whoever stands near where it was headed
      while (q.next < q.punches.length && q.t >= q.punches[q.next].at - ROT.slam) { const P = q.punches[q.next++]; let best = null, near = 210; for (const e of W.enemies()) if (e.alive) { const d = hypot(e.x - P.x, e.y - P.y); if (d < near) { near = d; best = e; } } if (best) { P.x = best.x + P.side * 12; P.y = best.y + ((q.next % 3) - 1) * 10; } }
      while (q.lands.length < q.punches.length && q.t >= q.punches[q.lands.length].at) {
        q.lands.push(q.punches[q.lands.length]);
        if (heard) { W.shake(q.mine ? 12 : 4); W.noise(.3, .26, 130); W.noise(.12, .16, 2600); W.tone(40, .28, 'sine', .28, -16); }
        if (q.mine) for (const t of W.targets()) if (inReach(q, t)) blow(q, W, t, ROT.each, { stag: 8, knock: .1 });
      }
      once('wind', ROT.wind, () => { if (heard) { W.shake(8); W.noise(.6, .2, 500); W.tone(60, .6, 'sawtooth', .14, 220); } });
      once('crush', ROT.crush, () => {
        if (q.mine) for (const t of W.targets()) if (inReach(q, t)) blow(q, W, t, 1 - ROT.first - ROT.each * ROT.n, { stag: q.m.stag, knock: 60 });
        if (heard) { W.shake(22); W.noise(1.6, .36, 100); W.noise(.8, .26, 1300); W.noise(.5, .18, 3200); W.tone(30, 1.6, 'sine', .34, -10); W.tone(62, 1, 'sawtooth', .12, -40); if (q.mine) W.freeze(.2); }
      });
      if (q.t > ROT.end) ROTTENS.splice(i, 1);
    }
  }
  // one loose piece of junk on the screen, its own pixels kept
  function junk(ctx, P, x, y, turn) {
    const [sx, sy, w, h] = P;
    ctx.save(); ctx.translate(ev(x + w), ev(y + h)); ctx.rotate(turn); ctx.drawImage(ART.parts, sx, sy, w, h, -w, -h, w * 2, h * 2); ctx.restore();
  }
  // the whole thing is drawn on a sheet of its own, one dot for each pixel of the ground, so it can turn and bend and stay on one grid
  const SHEET = { w: 1000, h: 700, c: null, g: null, x: 0, y: 0 };
  const sheet = () => { if (!SHEET.c) { SHEET.c = document.createElement('canvas'); SHEET.c.width = SHEET.w; SHEET.c.height = SHEET.h; SHEET.g = SHEET.c.getContext('2d'); } return SHEET; };
  const outBack = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
  // how each turning thing has turned by now (radians): the fists' wheels race as they strike, the hoop and cog never stop
  function turned(q, what) {
    const t = q.t, late = max(0, t - ROT.wind);
    if (what === 'ship') return -t * .5 - late * late * 2.5;
    if (what === 'cog') return t * 1.6 + late * late * 5;
    if (what === 'hoop') return -t * 2.2 - late * late * 6;
    const side = what === 'left' ? -1 : 1; let a = t * 2.4 + min(late, ROT.crush - ROT.wind) ** 2 * 26;
    for (const P of q.punches) if (P.side === side) a += 6.283 * smooth((t - P.at + .2) / .42);
    return a * -side;
  }
  // a thing built of junk, standing in a pose: it spirals in out of the air (u 0..1), lives and turns while it stands, and later bursts apart (b, seconds since)
  // O: { group, x, y (where its middle is on the ground's picture), px, py (that middle on its own picture), rot, sx, sy, seed, lag(i, P) -> pose of a piece that trails }
  function built(q, O, u, b) {
    const g = SHEET.g, list = JUNKS[O.group], n = list.length, H = JUNKS.hubs, t = q.t;
    for (let i = 0; i < n; i++) {
      const P = list[i], k = O.seed + i * 13, [sx, sy, w, h, dx, dy, tag] = P, from = i / n * .42 + rnd(k) * .18, p = clamp((u - from) / .4, 0, 1); if (p <= 0) continue;
      const S = O.lag ? O.lag(P) : O, cx = dx + w / 2, cy = dy + h / 2;
      let ox = 0, oy = 0, spin = 0, size = 1;
      // magnetism never holds quite still: a ripple runs through it
      if (p >= 1 && b <= 0) { oy = sin(t * 7 - (cx + cy) * .045) * 1.1; ox = cos(t * 5 - cy * .06) * .7; }
      if (tag === 5) { const r = hypot(cx - O.px, cy - O.py + 8) || 1, push = sin(t * 9 - r * .09 + cx * .03) * 3.5 + (t >= ROT.up && t < ROT.up + .5 ? sin((t - ROT.up) * 2 * PI) * 14 : 0); ox += (cx - O.px) / r * push; oy += (cy - O.py + 8) / r * push; }
      // spiralling in, faster the nearer it gets, a little past its place and back
      if (p < 1) { const e = outBack(p), away = (1 - e) * (210 + rnd(k + 2) * 190), a = Math.atan2(cy - O.py, cx - O.px) + rnd(k + 1) * 2 - 1 + (1 - min(1, e)) * 3.6; ox += cos(a) * away; oy += sin(a) * away * .72; spin = (1 - e) * (5 + rnd(k + 3) * 6) * (i % 2 ? 1 : -1); size = .55 + .45 * min(1, e); }
      if (b > 0) { const s = max(0, b - rnd(k + 4) * .2); if (s > 0) { if (s > .85 && (floor(s * 30) + i) % 2) continue; ox += ((cx - O.px) * 1.7 + (rnd(k + 5) - .5) * 190) * s * (2 - s); oy += (-60 - rnd(k + 6) * 130) * s + 380 * s * s; spin = s * (5 + rnd(k + 7) * 9) * (i % 2 ? 1 : -1); } }
      g.setTransform(1, 0, 0, 1, Math.round((S.x - SHEET.x) / 2), Math.round((S.y - SHEET.y) / 2));
      if (Math.abs(S.rot) > .012) g.rotate(S.rot);
      g.scale(S.sx, S.sy); g.translate(-O.px, -O.py);
      const what = tag === 1 ? O.group : tag === 2 ? 'ship' : tag === 3 ? 'cog' : tag === 4 ? 'hoop' : null;
      if (what) { // turned in its own slanted plane
        const [hx, hy, ax, ay, bx, by] = H[what], th = O.turn[what], c = cos(th), s_ = sin(th), det = ax * by - bx * ay;
        const m00 = ax * c + bx * s_, m10 = ay * c + by * s_, m01 = -ax * s_ + bx * c, m11 = -ay * s_ + by * c;
        g.translate(hx, hy); g.transform((m00 * by - m01 * ay) / det, (m10 * by - m11 * ay) / det, (m01 * ax - m00 * bx) / det, (m11 * ax - m10 * bx) / det, 0, 0); g.translate(-hx, -hy);
      }
      g.translate(Math.round(cx + ox), Math.round(cy + oy)); if (spin) g.rotate(spin); if (size !== 1) g.scale(size, size);
      g.drawImage(ART.parts, sx, sy, w, h, -w / 2, -h / 2, w, h);
      // the clank as it fits into place
      const since = u - from - .4; if (b <= 0 && u < 1 && since >= 0 && since < .035 && i % 3 === 0) { g.fillStyle = '#ffffff'; g.fillRect(-4, 0, 9, 1); g.fillRect(0, -4, 1, 9); }
    }
  }
  // the faint copies behind a swing are the thing as one picture, so a frame draws each in one go
  const WHOLE = {};
  function ghost(O) {
    let W_ = WHOLE[O.group];
    if (!W_) {
      const L = JUNKS[O.group], x = min(...L.map((P) => P[4])), y = min(...L.map((P) => P[5])), c = document.createElement('canvas'); c.width = max(...L.map((P) => P[4] + P[2])) - x; c.height = max(...L.map((P) => P[5] + P[3])) - y;
      const g = c.getContext('2d'); for (const P of L) g.drawImage(ART.parts, P[0], P[1], P[2], P[3], P[4] - x, P[5] - y, P[2], P[3]);
      W_ = WHOLE[O.group] = { c, x, y };
    }
    const g = SHEET.g; g.setTransform(1, 0, 0, 1, Math.round((O.x - SHEET.x) / 2), Math.round((O.y - SHEET.y) / 2)); g.rotate(O.rot); g.scale(O.sx, O.sy); g.drawImage(W_.c, W_.x - O.px, W_.y - O.py);
  }
  // where a fist is, and how it is held, at any moment: it winds back, whips down in a curve, flattens as it lands and springs back
  function fistPose(q, side, t) {
    const rest = [q.x + side * 468 + sin(t * 2.3 + side) * 14, q.y - 130 + sin(t * 4.2 + side * 2) * 20];
    const bez = (a, c, b, k) => [0, 1].map((i) => (1 - k) ** 2 * a[i] + 2 * (1 - k) * k * c[i] + k * k * b[i]);
    const lift = (P) => [q.x + side * 500 + (P.x - q.x) * .12, q.y - 270];
    let at = rest, rot = sin(t * 2.7 + side) * .04, sx = 1, sy = 1, prev = null;
    if (t >= ROT.wind - .12) {
      const high = [q.x + side * 345, q.y - 290], down = [q.x + side * 190, q.y - 145], fall = ROT.crush - .2;
      const last = q.punches.filter((P) => P.side === side).pop(), from = bez([last.x, last.y - 190], [(last.x + rest[0]) / 2, rest[1] - 90], rest, smooth((ROT.wind - .12 - last.at) / .3));
      if (t < fall) { const k = smooth((t - ROT.wind + .12) / .5); at = bez(from, [q.x + side * 560, q.y - 190], high, k); const tremble = clamp((t - ROT.wind - .3) / .2, 0, 1); at[0] += sin(t * 71) * 5 * tremble; at[1] += sin(t * 57 + side) * 4 * tremble; rot = side * .28 * k; sx = 1 + .06 * k; sy = 1 + .06 * k; }
      else if (t < ROT.crush) { const k = ((t - fall) / .2) ** 2.4; at = bez(high, [q.x + side * 330, q.y - 420], down, k); rot = side * (.28 - .5 * k); sx = 1 - .08 * k; sy = 1 + .12 * k; }
      else { const a = t - ROT.crush, j = Math.exp(-a * 8) * cos(a * 30); at = [down[0], down[1] + 34 * j]; rot = -side * .22 * Math.exp(-a * 6); sx = 1 + .28 * j; sy = 1 - .26 * j; }
      return { x: at[0], y: at[1], rot, sx, sy };
    }
    for (const P of q.punches) {
      if (P.side !== side) continue;
      const start = P.at - .24, hit = [P.x, P.y - 190];
      if (t < start) break;
      prev = P;
      if (t < P.at) { // wind back, then whip
        const k = (t - start) / .24, was = q.punches.filter((o) => o.side === side && o.at < P.at).pop();
        const origin = was ? bez([was.x, was.y - 190], [(was.x + rest[0]) / 2, rest[1] - 70], rest, smooth((start - was.at) / .2)) : rest;
        if (k < .46) { const e = smooth(k / .46); at = bez(origin, [origin[0] + side * 70, origin[1] - 20], lift(P), e); rot = side * .26 * e; sx = 1 - .04 * e; sy = 1 + .04 * e; }
        else { const e = ((k - .46) / .54) ** 2.2; at = bez(lift(P), [hit[0] + side * 60, lift(P)[1] - 110], hit, e); rot = side * (.26 - .46 * e); sx = 1 - .12 * e; sy = 1 + .14 * e; }
        return { x: at[0], y: at[1], rot, sx, sy };
      }
    }
    if (prev) { const a = t - prev.at, hit = [prev.x, prev.y - 190], e = smooth((a - .04) / .2), j = Math.exp(-a * 13) * cos(a * 34);
      at = bez(hit, [(hit[0] + rest[0]) / 2, rest[1] - 70], rest, e); at[1] += 26 * j; rot = -side * .2 * Math.exp(-a * 7); sx = 1 + .3 * j; sy = 1 - .26 * j; }
    return { x: at[0], y: at[1], rot, sx, sy };
  }
  const fistAt = (q, side) => { const F = fistPose(q, side, q.t); return { at: [F.x, F.y] }; };
  // the head: it breathes and sways, throws itself about as it roars, nods into every blow, rears up and comes down with the last
  function headPose(q, t) {
    let x = q.x + sin(t * 1.7) * 14, y = q.y - 536 + 336 + sin(t * 3.1) * 13, rot = sin(t * 1.3) * .035, sx = 1 + sin(t * 3.1) * .012, sy = 1 - sin(t * 3.1) * .012;
    const roar = t - ROT.up; if (roar >= 0 && roar < .8) { const j = Math.exp(-roar * 5) * sin(roar * 17); sx += .16 * j; sy += .16 * j; rot += sin(roar * 34) * .06 * Math.exp(-roar * 5); y -= 40 * Math.exp(-roar * 4) * sin(min(1, roar * 3) * PI / 2); }
    for (const P of q.punches) { const a = t - P.at; if (a < -.14 || a > .5) continue; const k = a < 0 ? smooth((a + .14) / .14) : Math.exp(-a * 9) * cos(a * 16); x += P.side * 30 * k; y += 20 * k; rot += P.side * .07 * k; }
    if (t >= ROT.wind) { const up = smooth((t - ROT.wind) / .45) * (1 - clamp((t - ROT.crush + .14) / .14, 0, 1)); y -= 70 * up; sx += .1 * up; sy += .1 * up; }
    const c = t - ROT.crush; if (c >= 0) { const j = Math.exp(-c * 7) * cos(c * 24); y += 70 * j + 20; sx += .22 * j; sy -= .22 * j; }
    return { x, y, rot, sx, sy };
  }
  // on the ground: the shadow of the whole thing, and what each blow leaves
  function rottenUnder(ctx) {
    const oval = (x, y, rx, ry, col) => { ctx.fillStyle = col; for (let j = -ev(ry); j <= ry; j += 2) { const half = ev(rx * Math.sqrt(max(0, 1 - (j / ry) * (j / ry)))); if (half > 0) ctx.fillRect(ev(x) - half, ev(y) + j, half * 2, 2); } };
    const crack = (x, y, R, seed, al) => { for (let i = 0; i < 7; i++) { let a = i / 7 * 6.283 + rnd(seed + i), px = x, py = y; for (let k = 0; k < 5; k++) { a += (rnd(seed + i * 7 + k) - .5) * 1.3; const len = R / 5 * (.7 + rnd(seed + i + k * 3) * .7), nx = px + cos(a) * len, ny = py + sin(a) * len * .6, th = k < 2 ? 4 : 2; for (let d = 0; d <= 1; d += 2 / max(2, hypot(nx - px, ny - py))) { const cx = ev(px + (nx - px) * d), cy = ev(py + (ny - py) * d); ctx.fillStyle = `rgba(24,16,30,${al})`; ctx.fillRect(cx, cy, th, th); if (k < 3) { ctx.fillStyle = `rgba(176,128,255,${al * .9})`; ctx.fillRect(cx, cy + th, th, 2); } } px = nx; py = ny; } } };
    for (const q of ROTTENS) {
      const fade = 1 - smooth((q.t - ROT.end + .6) / .6);
      q.lands.forEach((P, i) => { oval(P.x, P.y, 62, 30, `rgba(30,18,44,${.42 * fade})`); crack(P.x, P.y, 120, i * 41 + 5, .85 * fade); });
      if (q.t >= ROT.crush) { oval(q.x, q.y + 40, 250, 120, `rgba(30,18,44,${.55 * fade})`); crack(q.x, q.y + 40, 560, 777, .9 * fade); }
      if (q.t < ROT.burst) { const k = smooth((q.t - .4) / 1.1) * .34; if (k > .02) { oval(q.x, q.y - 40, 250, 80, `rgba(10,6,24,${k})`); for (const side of [-1, 1]) { const f = fistAt(q, side).at; oval(f[0], f[1] + 225, 160, 56, `rgba(10,6,24,${k})`); } } }
    }
  }
  function rottenOver(ctx, now, W) {
    for (const q of ROTTENS) {
      if (!heardBy(q, W)) continue;
      const t = q.t, x = q.x, y = q.y, step = floor(t * 18), b = t - ROT.burst, u = clamp((t - .25) / (ROT.up - .25), 0, 1), sm = ctx.imageSmoothingEnabled;
      ctx.imageSmoothingEnabled = false;
      const dark = smooth(t / .5) * (1 - smooth((t - ROT.burst - .4) / .6));
      if (dark > 0) { ctx.fillStyle = `rgba(62,6,104,${.6 * dark})`; ctx.fillRect(ev(x) - 1400, ev(y) - 900, 2800, 1800); }
      // violet lightning out of the sky while it gathers and while it strikes
      if (t < ROT.burst) for (let i = 0; i < (t < ROT.up ? 9 : 4); i++) { const ax = x + (rnd(step * 13 + i) - .5) * 1500, ay = y - 460; if (t < ROT.up) arc(ctx, ax, y - 100 + (rnd(step + i * 5) - .3) * 500, x + (rnd(i) - .5) * 200, y - 270, step * 7 + i, i % 2 === 0); else if (rnd(step * 3 + i) < .5) arc(ctx, ax, ay, ax + (rnd(step + i) - .5) * 240, ay + 200 + rnd(step * 5 + i) * 400, step * 11 + i, true); }
      // the iron of the island streaming up to it
      if (t < ROT.up + .1) for (let i = 0; i < 150; i++) {
        const start = rnd(i + 200) * 1.1, k = clamp((t - start) / .5, 0, 1); if (k <= 0 || k >= 1) continue;
        const gx = x + (rnd(i + 201) - .5) * 1300, gy = y + 40 + (rnd(i + 202) - .3) * 560, to = i % 3 === 0 ? [x, y - 270] : [x + (i % 3 === 1 ? -468 : 468), y - 130];
        const px = gx + (to[0] - gx) * k * k, py = gy + (to[1] - gy) * k - sin(k * PI) * 90;
        for (let tail = 3; tail >= 1; tail--) { const kk = max(0, k - tail * .05); ctx.fillStyle = `rgba(170,130,255,${.5 - tail * .12})`; ctx.fillRect(ev(gx + (to[0] - gx) * kk * kk), ev(gy + (to[1] - gy) * kk - sin(kk * PI) * 90), 8, 8); }
        if (junkReady()) { const L = JUNKS[i % 2 ? 'skull' : 'left']; junk(ctx, L[floor(rnd(i + 204) * L.length)], px, py, k * 9 + i); }
      }
      if (junkReady() && b < 1.3) {
        const L = sheet(), gg = L.g; L.x = ev(x - SHEET.w); L.y = ev(y - 930);
        gg.setTransform(1, 0, 0, 1, 0, 0); gg.clearRect(0, 0, L.w, L.h); gg.imageSmoothingEnabled = false;
        const turn = {}; for (const what of ['ship', 'cog', 'hoop', 'left', 'right']) turn[what] = turned(q, what);
        const head = headPose(q, t), bb = max(0, b);
        // loose ends trail the head: the hoop and the mane arrive a moment later
        const behind = { 4: headPose(q, t - .08), 5: headPose(q, t - .045), 2: headPose(q, t - .06) };
        built(q, { group: 'skull', ...head, px: 180, py: 168, seed: 11, turn, lag: (P) => behind[P[6]] || head }, u, bb);
        // the jaw drops as it roars, and chomps as the fists strike
        const open = t < ROT.up ? 0 : t < ROT.rain ? 62 * outBack(clamp((t - ROT.up) / .2, 0, 1)) * (1 - .45 * smooth((t - 2.05) / .25)) + sin(t * 40) * 4 : 20 + (.5 - .5 * cos((t - ROT.rain) * 2 * PI / ROT.every)) * 24 + (t >= ROT.wind ? 30 * (1 - smooth((t - ROT.crush) / .1)) : 0);
        const J = headPose(q, t - .03), down = 193 * J.sy + open * .7, jaw = { x: J.x - sin(J.rot) * down, y: J.y + cos(J.rot) * down, rot: J.rot * 1.6, sx: J.sx, sy: J.sy };
        built(q, { group: 'jaw', ...jaw, px: 42, py: 46, seed: 23, turn }, u, bb);
        for (const side of [-1, 1]) {
          const k = side < 0 ? 'left' : 'right', F = fistPose(q, side, t), was = fistPose(q, side, t - .045), speed = hypot(F.x - was.x, F.y - was.y);
          if (speed > 60) for (const [late, al] of [[.07, .2], [.038, .38]]) { gg.globalAlpha = al; ghost({ group: k, ...fistPose(q, side, t - late), px: 145, py: 145 }); gg.globalAlpha = 1; }
          // the far side of the drum trails the leading knuckles, so the whole fist stretches into the swing and catches up
          const poses = [F, fistPose(q, side, t - .016), fistPose(q, side, t - .032)];
          built(q, { group: k, ...F, px: 145, py: 145, seed: side < 0 ? 41 : 53, turn, lag: (P) => (speed > 25 ? poses[P[6] ? (P[5] < 120 ? 2 : 1) : 0] : F) }, u, bb);
        }
        ctx.drawImage(L.c, L.x, L.y, L.w * 2, L.h * 2);
        // its eyes
        if (t >= ROT.up && b < 0) for (const side of [-1, 1]) {
          const lx = side * 32 * head.sx, ly = 36 * head.sy, ex = ev(head.x + cos(head.rot) * lx - sin(head.rot) * ly), ey = ev(head.y + sin(head.rot) * lx + cos(head.rot) * ly), flare = t < ROT.up + .2 || t >= ROT.wind ? 2 : 1, beat = 1 + .2 * sin(t * 18);
          for (const [r, col] of [[ev(22 * flare * beat), 'rgba(140,90,255,.35)'], [ev(12 * flare * beat), 'rgba(180,140,255,.8)'], [6, '#ffffff']]) { ctx.fillStyle = col; for (let j = -r; j <= r; j += 2) { const half = ev((r - Math.abs(j)) * 1.1); if (half > 0) ctx.fillRect(ex - half, ey + ev(j * .6), half * 2, 2); } }
          arc(ctx, ex, ey, ex + side * (90 + rnd(step + side) * 80), ey - 40 - rnd(step * 3 + side) * 60, step * 19 + side, false);
        }
      }
      // the roar: rings off the skull
      for (const [late, col] of [[0, '#ffffff'], [.1, '#b48cff'], [.22, '#7c4ce0']]) { const a = t - ROT.up - late; if (a < 0 || a > .45) continue; const r = 80 + a * 1500, th = ev(16 - a * 30) || 2; ctx.fillStyle = col; for (let an = 0; an < 6.283; an += 5 / r) { if (a > .3 && sin(an * 23) < 0) continue; ctx.fillRect(ev(x + cos(an) * r), ev(y - 190 + sin(an) * r * .6), th, th); } }
      // where the punches land: a white flash, a burst of blades of light, rings, thrown iron, bolts and a wall of dust
      const disc = (px, py, rx, ry, col) => { ctx.fillStyle = col; for (let j = -ev(ry); j <= ry; j += 2) { const half = ev(rx * Math.sqrt(max(0, 1 - (j / ry) * (j / ry)))); if (half > 0) ctx.fillRect(ev(px) - half, ev(py) + j, half * 2, 2); } };
      const blades = (px, py, n, r0, r1, wd, col, seed) => { ctx.fillStyle = col; for (let k = 0; k < n; k++) { const an = k / n * 6.283 + rnd(seed + k) * .5, len = r1 * (.55 + rnd(seed + k + 40) * .6); for (let d = r0; d < len; d += 4) { const th = ev(wd * (1 - (d - r0) / (len - r0))) || 2; ctx.fillRect(ev(px + cos(an) * d) - th / 2, ev(py + sin(an) * d * .55) - th / 2, th, th); } } };
      q.lands.forEach((P, i) => {
        const a = t - P.at; if (a > .55) return;
        if (a < .08) { ctx.fillStyle = 'rgba(214,190,255,.22)'; ctx.fillRect(ev(x) - 1400, ev(y) - 900, 2800, 1800); }
        if (a < .16) { const k = a / .16; disc(P.x, P.y, 90 + k * 130, 50 + k * 70, `rgba(140,90,255,${.75 * (1 - k)})`); disc(P.x, P.y, 80 * (1 - k) + 20, 46 * (1 - k) + 10, '#ffffff'); blades(P.x, P.y, 16, 30 + k * 90, 230 + k * 120, 16, '#c9a8ff', i * 31); blades(P.x, P.y, 16, 30 + k * 90, 170 + k * 90, 8, '#ffffff', i * 31); }
        for (const [late, col] of [[0, '#ffffff'], [.06, '#c4a0ff'], [.14, '#7c4ce0']]) { const d = a - late; if (d < 0 || d > .28) continue; const r = 60 + d * 900, th = ev(20 - d * 62) || 2; ctx.fillStyle = col; for (let an = 0; an < 6.283; an += 5 / r) { if (d > .18 && sin(an * 17) < 0) continue; ctx.fillRect(ev(P.x + cos(an) * r), ev(P.y + sin(an) * r * .5), th, th); } }
        if (a < .22) for (let k = 0; k < 9; k++) arc(ctx, P.x, P.y - 10, P.x + cos(k * .698 + i) * (170 + 450 * a), P.y - 50 + sin(k * .698 + i) * (110 + 260 * a), step * 5 + k + i, k % 2 === 0);
        const roll = [];
        for (let k = 0; k < 18; k++) { const an = k / 18 * 6.283 + i, grow = min(1, a / .4), reach = 40 + rnd(i * 13 + k) * 150 * (1 - (1 - grow) * (1 - grow)), r = (20 + rnd(i * 7 + k) * 24) * (1 - (a / .55) * (a / .55)); if (r >= 5) roll.push([P.y + 6 + sin(an) * reach * .45 - a * 90 * rnd(k + i), P.x + cos(an) * reach, r, k % 3 ? 1 : 0, k + i]); }
        if (a > .04) for (const [py, px, r, mat, n] of roll.sort((m, o) => m[0] - o[0])) puff(ctx, px, py, r, mat, n);
        for (let k = 0; k < 14; k++) { const an = rnd(i * 17 + k) * 6.283, v = 180 + rnd(i * 19 + k) * 320, px = P.x + cos(an) * v * a, py = P.y + sin(an) * v * a * .45 - (260 + rnd(k + i * 3) * 320) * a + 900 * a * a, w = 8 + floor(rnd(k * 5 + i) * 3) * 4; if (py > P.y + 60) continue; ctx.fillStyle = '#140e26'; ctx.fillRect(ev(px) - 2, ev(py) - 2, w + 4, w + 2); ctx.fillStyle = k % 3 === 0 ? '#c4682e' : k % 5 === 0 ? '#d0a03c' : '#848cb4'; ctx.fillRect(ev(px), ev(py), w, ev(w * .8)); ctx.fillStyle = '#ced4f0'; ctx.fillRect(ev(px), ev(py), w, 2); }
      });
      // both at once
      const c = t - ROT.crush, cx = x, cy = y + 40;
      if (c >= 0 && c < 1) {
        if (c < .09) { ctx.fillStyle = 'rgba(245,240,255,.95)'; ctx.fillRect(ev(x) - 1400, ev(y) - 900, 2800, 1800); }
        else if (c < .3) { ctx.fillStyle = `rgba(190,150,255,${(.3 - c) * 2.6})`; ctx.fillRect(ev(x) - 1400, ev(y) - 900, 2800, 1800); }
        if (c < .3) { const k = c / .3; for (const [rr, col] of [[1, `rgba(140,90,255,${.8 * (1 - k)})`], [.55, '#ffffff']]) { const R = (180 + k * 420) * rr; ctx.fillStyle = col; for (let j = -ev(R * .55); j <= R * .55; j += 2) { const half = ev(R * Math.sqrt(max(0, 1 - (j / (R * .55)) ** 2))); if (half > 0) ctx.fillRect(ev(cx) - half, ev(cy) + j, half * 2, 2); } } ctx.fillStyle = '#ffffff'; for (let i = 0; i < 40; i++) { const an = i / 40 * 6.283 + rnd(i) * .3, len = 500 + rnd(i + 9) * 600; for (let d = 200 + k * 260; d < len; d += 5) { const th = ev(22 * (1 - d / len)) || 2; ctx.fillRect(ev(cx + cos(an) * d), ev(cy + sin(an) * d * .55), th, th); } } }
        if (c < .4) for (let i = 0; i < 18; i++) arc(ctx, cx, cy - 40, cx + cos(i * .349) * (300 + 1100 * c), cy - 40 + sin(i * .349) * (180 + 600 * c), step * 9 + i, i % 2 === 0);
        const roll = [];
        for (let i = 0; i < 90; i++) { const an = rnd(i + 300) * 6.283, k = min(1, c / .8), reach = (80 + rnd(i + 301) * 640) * (1 - (1 - k) * (1 - k)), r = (30 + rnd(i + 302) * 46) * (1 - k * k * .9); if (r < 4) continue; roll.push([cy + sin(an) * reach * .5 - k * 130 * rnd(i + 303), cx + cos(an) * reach, r, i % 3 ? 1 : 0, i]); }
        if (c > .05) for (const [py, px, r, mat, i] of roll.sort((p, o) => p[0] - o[0])) puff(ctx, px, py, r, mat, i);
        for (const [late, col] of [[0, '#ffffff'], [.1, '#c4a0ff'], [.22, '#7c4ce0']]) { const d = c - late; if (d < 0 || d > .5) continue; const r = 100 + d * 1700, th = ev(26 - d * 44) || 2; ctx.fillStyle = col; for (let an = 0; an < 6.283; an += 6 / r) { if (d > .34 && sin(an * 29) < 0) continue; ctx.fillRect(ev(cx + cos(an) * r), ev(cy + sin(an) * r * .55), th, th); } }
      }
      // its name, slammed across the bottom
      const n = t - ROT.up - .05;
      if (ready('name') && n >= 0 && n < 1.7) {
        const big = n < .1 ? 2 + (1 - n / .1) * 2 : 2, w = ART.name.width * big, h = ART.name.height * big, ny = y + 268, shake = n < .35 ? (step % 2 ? 8 : -8) : 0;
        ctx.globalAlpha = n > 1.45 ? max(0, 1 - (n - 1.45) / .25) : 1;
        for (let i = 0; i < 26; i++) { const side = i % 2 ? 1 : -1, len = 60 + rnd(step + i) * 260, from = w / 2 - 40 + rnd(i * 3) * 120; ctx.fillStyle = i % 3 ? '#e2d0ff' : '#a070ff'; ctx.fillRect(ev(x + (side > 0 ? from : -from - len)), ev(ny - h / 2 + rnd(step * 2 + i) * h), ev(len), i % 5 ? 2 : 6); }
        ctx.drawImage(ART.name, ev(x - w / 2 + shake), ev(ny - h / 2), w, h);
        ctx.globalAlpha = 1;
        if (n < .4) for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1; arc(ctx, x + side * w * .46, ny, x + side * (w * .46 + 80 + rnd(step + i) * 150), ny + (rnd(step * 3 + i) - .5) * 190, step * 23 + i, true); }
      }
      ctx.imageSmoothingEnabled = sm;
    }
  }
  // awake: light crawls over the pirate and small iron hangs in the air round their feet
  function awakeThings(add, ctx, W) {
    const t = performance.now() / 1000;
    for (const p of [W.player, ...W.mates.values()]) if (p.fruit === 'jiki' && p.state !== 'dead' && awakeOf(p, p === W.player)) add(p.y + .7, () => {
      const step = floor(t * 12); for (let i = 0; i < 2; i++) { const a = rnd(step + i) * PI * 2; arc(ctx, p.x + cos(a) * 6, p.y - 22 + sin(a) * 12, p.x + cos(a) * 22, p.y - 22 + sin(a) * 26, step * 3 + i, false); }
      for (let i = 0; i < 6; i++) { const a = t * .9 + i * 1.047, x = p.x + cos(a) * 24, y = p.y + sin(a) * 9 - 6 - 6 * sin(t * 3 + i * 2); put(ctx, bit(i), x, y); }
    }, p);
  }

  K.add({
    id: 'jiki',
    fruit: {
      name: 'Jiki Jiki no Mi', type: 'Paramecia', rarity: 'epic', color: '#3fd8c8', dark: '#1d5a66', role: 'Metal and magnetism',
      passive: 'Scrap armour: metal torn from crates, barrels and armed foes hovers behind you, up to 5 pieces. Each takes 3% off what hits you and adds 2% to Z, X and C. A blow knocks one off.', desc: 'A grey-green fruit that nails and coins cling to. Metal comes when you call it.',
      moves: [K.move('Repel', 'You drag the metal around you in front of your hand and throw it all out in a fan. It pushes back whoever it reaches.', 'jikiz', 200, [.4, .25, .35], 22, 60, 7, { parts: 'jikirepel', short: 'Repel', icon: 'jiki_repel', knock: 100, radius: 0 }),
        K.move('Punk Gibson', 'Scrap builds itself into a great arm that swipes across in front of you. It hits everyone it passes over and carries the weak ones off with it.', 'jikix', 300, [.5, .3, .45], 32, 100, 12, { parts: 'jikigibson', short: 'Gibson', icon: 'jiki_arm', knock: 40, radius: 0 }),
        K.move('Damned Punk', 'Every scrap of metal around builds a huge blaster in your hands. It fills with violet light and fires one great ray that burns everything in its line.', 'jikic', 460, [.8, .9, .6], 46, 150, 22, { parts: 'jikidamned', short: 'Damned', icon: 'jiki_beam', knock: 20, radius: 0 })],
    },
    icons: { jiki_beam: ['.........', 'ss.......', 'sSss.....', 'sSsgttttt', 'sSsggggtt', 'sSsgttttt', 'sSss.....', 'ss.......', '.........'], jiki_arm: ['.........', '.....ss..', '..s.sSss.', 'ss.ssssSs', 'sSsgsSsss', 'ss.ssssSs', '..s.sSss.', '.....ss..', '.........'], jiki_repel: ['........s', '.....ss..', '.t......s', 'ss.t.ss..', 'sS..t...s', 'ss.t.ss..', '.t......s', '.....ss..', '........s'], fruit_jiki: ['....ke...', '...k.....', '..ssSss..', '.sSsssSs.', 'sssggsssS', 'ssgsSsgss', 'sSsssssSs', '.ssSssss.', '..sssSs..'] },
    casts, attack, veto, cast, hurt, pack, use, world, under, zoom, gear: wake,
    tick: (p, dt, W) => { awakeTick(p, dt); tick(p, dt, W); },
    status: { jikiball: { hold: true, max: BALL.crush }, jikirotten: { hold: true, max: 6 } }, over: rottenOver,
    hud: (p) => (p.jikiN ? `<span style="color:#3fd8c8">Scrap ${p.jikiN} / ${ARMOUR.max}</span>` : '') + (p.awake > 0 ? `<small class="gh"><b>Awakened ${Math.ceil(p.awake)}s</b></small>` : p.awakeCd > 0 ? `<small class="gh">Awakening in ${Math.ceil(p.awakeCd)}s</small>` : ''), hudKey: (p) => `${p.jikiN | 0}.${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`, run: { 'cast:jikiz': repel, 'cast:jikix': gibson, 'cast:jikic': damned }, net, deal, hit, body, things: (add, ctx, now, W) => { things(add, ctx, now, W); ballThings(add, ctx, W); bullThings(add, ctx, W); awakeThings(add, ctx, W); },
    style: 'Scrap Fist',
    reset: (p) => { p.awake = p.awakeCd = 0; BALLS.length = 0; BULLS.length = 0; ROTTENS.length = 0; MEM.delete(p); WORN.delete(p); p.jikiN = 0; p.jikiWait = 0; }, leave: (W) => { BALLS.length = 0; BULLS.length = 0; ROTTENS.length = 0; MEM.clear(); WORN.clear(); if (W && W.player) W.player.jikiN = 0; },
    _: { MEM, WORN, ARMOUR },
  });
  // all three have their awakened form
  { const F = window.COMBAT.FRUITS.jiki; F.awake = [assign, corna, rotten]; }
})();
