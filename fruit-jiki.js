// Mare dei Sogni: the Jiki Jiki no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-jiki-), through FRUITKIT.add: see docs/fruits/jiki.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Repel) and X (Punk Gibson). C and the passive are not there yet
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
  const deal = (t, mv) => (mv.jk4 ? FOURTH.dmg : 1);
  function hit(t, mv, ang, dmg, W) {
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
  function cast(F, mv, c, mine, W) {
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
  // called while the body is being drawn: where the hands are in this very picture. It never draws the body itself
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'jiki' && (me ? p.claw !== 0 : !!p.claws), blow = on && p.state === 'attack' && p.move && (/^cast:jikim/.test(clip || '') || /^light\d/.test(clip || ''));
    const throwing = p.fruit === 'jiki' && p.state === 'attack' && p.move && (clip === 'cast:jikiz' || clip === 'cast:jikix');
    let M = MEM.get(p);
    if (p.state === 'dead') { MEM.delete(p); return false; }
    if (throwing) { if (!M || !M.z) MEM.set(p, M = { born: now, last: now, z: {} }); M.last = now; hands(); M.z = { kind: clip.slice(-1), t: p.t, wu: p.move.wu, act: p.move.act, rec: p.move.rec, a: p.face }; return false; }
    // a technique broken off too soon: what had been gathered falls to the ground
    if (M && M.z) { if (M.z.t < M.z.wu + (M.z.kind === 'x' ? M.z.act + M.z.rec * .5 : 0)) { if (!M.drop) M.drop = now; if (now - M.drop > FALL) MEM.delete(p); } else MEM.delete(p); M = MEM.get(p); if (M && !blow) return false; }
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
  function paintPart(L, i, k, flip) {
    const id = L + '|' + i + '|' + k + '|' + flip; let q = PARTS.get(id); if (q) return q; if (PARTS.size > 6000) PARTS.clear();
    const [shape, mat, details] = machine(L)[i], a = k / STEPS * PI * 2, c = cos(a), sn = sin(a), [u0, u1, v0, v1] = shape.b;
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
    if (rings) { g.fillStyle = mat[3]; for (let i = 4; i < n - 1; i += 5) g.fillRect(pts[i][0] - r, pts[i][1] - r, r * 2, r * 2); }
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
  function worn(g, M, now) {
    if (M.z) { (M.z.kind === 'x' ? arm : volley)(g, M, now); return; }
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
    for (const p of [W.player, ...W.mates.values()]) { const M = MEM.get(p); if (M && M.r) add(p.y + (M.dir === 2 ? -.5 : M.z && M.z.kind === 'x' && sin(armAt(M.z)) > .2 ? 90 : M.z && M.z.kind === 'x' ? -.5 : .5), () => worn(g, M, now)); }
  }

  K.add({
    id: 'jiki',
    fruit: {
      name: 'Jiki Jiki no Mi', type: 'Paramecia', rarity: 'epic', color: '#3fd8c8', dark: '#1d5a66', role: 'Metal and magnetism', off: true,
      passive: 'Magnetism: scrap answers to your hands and to whatever you hold.', desc: 'A grey-green fruit that nails and coins cling to. Metal comes when you call it.',
      moves: [K.move('Repel', 'You drag the metal around you in front of your hand and throw it all out in a fan. It pushes back whoever it reaches.', 'jikiz', 200, [.4, .25, .35], 22, 60, 7, { parts: 'jikirepel', short: 'Repel', icon: 'jiki_repel', knock: 100, radius: 0 }),
        K.move('Punk Gibson', 'Scrap builds itself into a great arm that swipes across in front of you. It hits everyone it passes over and carries the weak ones off with it.', 'jikix', 300, [.5, .3, .45], 32, 100, 12, { parts: 'jikigibson', short: 'Gibson', icon: 'jiki_arm', knock: 40, radius: 0 })],
    },
    icons: { jiki_arm: ['.........', '.....ss..', '..s.sSss.', 'ss.ssssSs', 'sSsgsSsss', 'ss.ssssSs', '..s.sSss.', '.....ss..', '.........'], jiki_repel: ['........s', '.....ss..', '.t......s', 'ss.t.ss..', 'sS..t...s', 'ss.t.ss..', '.t......s', '.....ss..', '........s'], fruit_jiki: ['....ke...', '...k.....', '..ssSss..', '.sSsssSs.', 'sssggsssS', 'ssgsSsgss', 'sSsssssSs', '.ssSssss.', '..sssSs..'] },
    casts, attack, veto, cast, run: { 'cast:jikiz': repel, 'cast:jikix': gibson }, net, deal, hit, body, things,
    style: 'Scrap Fist',
    reset: (p) => { MEM.delete(p); }, leave: () => { MEM.clear(); },
    _: { MEM },
  });
})();
