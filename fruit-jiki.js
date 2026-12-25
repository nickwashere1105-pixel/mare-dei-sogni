// Mare dei Sogni: the Jiki Jiki no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-jiki-), through FRUITKIT.add: see docs/fruits/jiki.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Repel) and X (Scrap Colossus). C and the passive are not there yet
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
  // X, Scrap Colossus: a great arm of loose scrap comes together, punches, and on the way back drags the weak ones in
  const GIB = { reach: 105, half: 22, out: .12, yank: .2, pull: 120 };
  function gibson(p, mv, dt, W) {
    if (p.t >= .05 && !mv.hum) { mv.hum = 1; W.tone(60, .55, 'sawtooth', .06, 150); W.noise(.4, .06, 1400); }
    const t = p.t - mv.wu; if (t < 0) return;
    const c = cos(p.face), sn = sin(p.face), front = GIB.reach * min(1, t / GIB.out);
    if (t <= GIB.yank) for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn, off = Math.abs(dy * c - dx * sn);
      if (along < -e.r || along > front + e.r || off > GIB.half + e.r) continue;
      p.hitSet.add(e); W.damage(e, mv, p.face); W.freeze(.08);
    }
    if (t >= GIB.yank && !mv.yanked) {
      mv.yanked = 1; const ids = [...p.hitSet].filter((e) => e.alive && !W.strong(e) && e.id != null).map((e) => e.id);
      if (ids.length) { W.request('jiki', 'yank', { ids }); W.tone(500, .22, 'triangle', .05, -380); W.noise(.16, .08, 2600); }
    }
  }
  // only whoever runs the enemies moves them: weak ones only, never past the pirate who pulls
  function net(from, event, data, W) {
    if (event !== 'yank' || !W.keeps() || !data || !Array.isArray(data.ids)) return;
    const q = from ? W.mates.get(from) : W.player; if (!q || q.fruit !== 'jiki') return;
    for (const id of data.ids.slice(0, 8)) {
      const e = W.enemies().find((v) => v.id === id); if (!e || !e.alive || W.strong(e) || !W.movable(e)) continue;
      const d = hypot(q.x - e.x, q.y - e.y); if (d < 30 || d > GIB.reach + 60) continue;
      const v = min(GIB.pull * 3, (d - 24) / .09); e.vx = (q.x - e.x) / d * v; e.vy = (q.y - e.y) / d * v;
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
    jikix: [[0, {}], [.4, { r: [-4, 3], l: [5, 4], lean: -2, crouch: 2, wide: 4 }], [1, { r: [-7, 1], l: [6, 2], lean: -5, crouch: 4, wide: 7 }], [1.3, { r: [13, 1], l: [-4, 6], lean: 8, crouch: 3, wide: 8 }], [1.6, { r: [13, 1], l: [-4, 6], lean: 6, crouch: 3, wide: 7 }], [2, { r: [4, 4], l: [-2, 6], lean: -4, crouch: 4, wide: 7 }], [2.6, { r: [3, 7], l: [0, 8], lean: -1, crouch: 1, wide: 3 }], [3, {}]],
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

  // the big pieces, only for the great arm: armour plate, great cog, thick pipe, girder, drum, hook
  const BIG = [
    ['.IIIIIi.', 'IiiiiiId', 'IirIIiid', 'iiiiiiid', 'iibiibid', '.ddddrd.'],
    ['...ii....', '.i.iI.i..', '.iIIIIi..', '.IIiiiid.', 'iIi..iiid', 'iIi..iiid', '.Iiiiidd.', '.iiiddd..', '.d.id.d..'],
    ['.IIIIIIIIi.', 'bIiiiiiiiib', 'bIiiiriiiib', 'biiiiiiiiib', '.dddddddd..'],
    ['rrrrrrrrrrrr', '..rR..rR..R.', '..R.rR..rR..', 'rrrrrrrrrrrR'],
    ['.IIIIi.', 'bbbbbbb', 'IiiiiiR', 'Iiriiid', 'bbbbbbb', '.ddddd.'],
    ['..IIii..', '.Ii..id.', '.Ii..id.', '.....id.', '....iid.', '..iidd..'],
  ];
  const big = (n, up) => { const i = n % BIG.length; return pic(BIG[i], 'B' + i, false, up && (i === 2 || i === 3) ? 'up' : null); };
  // where each piece of the arm belongs: [big or small, which, how far along the arm (0 shoulder - 1 wrist), to the side, past the wrist]. The last ones make the fist, with four knuckles in front
  const ARM = [
    [1, 0, .04, 0, 0], [0, 2, .14, -9, 0], [0, 4, .14, 9, 0], [1, 2, .26, -2, 0], [1, 3, .46, 3, 0], [0, 1, .42, -10, 0], [1, 4, .66, -2, 0], [0, 3, .6, 10, 0], [1, 2, .84, 3, 0], [0, 0, .82, -10, 0],
    [1, 1, 1, 0, 4], [1, 0, 1, -13, 11], [1, 4, 1, 12, 10], [1, 0, 1, 0, 18], [0, 0, 1, -19, 24], [0, 0, 1, -7, 29], [0, 0, 1, 6, 29], [0, 0, 1, 18, 23], [1, 5, 1, 19, 2],
  ];
  function arm(g, M, now) {
    const z = M.z, c = cos(z.a), sn = sin(z.a), flat = Math.abs(c) >= Math.abs(sn), t = z.t - z.wu;
    const fall = M.drop ? clamp((now - M.drop) / FALL, 0, 1) : clamp((t - z.act - z.rec * .15) / (z.rec * .75), 0, 1);
    if (fall >= 1) return;
    // how far the wrist is from the shoulder: drawn back while it is built, shot out, held, then hauled in
    const L = t < 0 ? 18 : t < GIB.out ? 18 + (GIB.reach - 36) * min(1, floor(t / GIB.out * 4 + 1) / 4) : t < GIB.yank ? GIB.reach - 18 : max(34, GIB.reach - 18 - floor((t - GIB.yank) / .03) * 14);
    const bx = M.x + (t < 0 ? -c * 10 : c * 6) - sn * 4, by = M.y - 24 + (t < 0 ? -sn * 7 : sn * 4);
    const build = floor(clamp(z.t / z.wu, 0, 1) * 8) / 8, f = floor(Math.min(1, fall) * 6) / 6, step = floor(now / 90);
    // what is behind goes down first
    const order = ARM.map((q, i) => { const d = q[2] * L + q[4]; return { q, i, x: bx + c * d - sn * q[3] * .9, y: by + sn * d * .9 + c * q[3] * .9 }; }).sort((a, b) => a.y - b.y || a.i - b.i);
    for (const { q, i, x: tx, y: ty } of order) {
      let x = tx + ((step + i) % 5 === 0 ? 2 : 0), y = ty + ((step + i * 2) % 5 === 0 ? -2 : 0);
      const picture = () => (q[0] ? big(q[1], !flat) : bit(q[1], !flat));
      if (t < 0) {
        // from the ground around, and from the crates and barrels near by: the arm fills from the shoulder outward
        const late = i / ARM.length * .55, u = clamp((build - late) / .4, 0, 1);
        const src = M.metal && M.metal.length && i % 3 === 0 ? M.metal[i % M.metal.length] : null, a0 = rnd(i + 5) * PI * 2, r0 = 34 + 30 * rnd(i + 45);
        const x0 = src ? src[0] : M.x + cos(a0) * r0, y0 = src ? src[1] : M.y + sin(a0) * r0 * .45 + 2;
        if (u <= 0) { if (build > late - .3) { g.fillStyle = INK.d; g.fillRect(ev(x0) - 2, ev(y0), 6, 2); g.fillStyle = INK.t; g.fillRect(ev(x0), ev(y0) - 2 - ((step + i) % 2) * 2, 2, 2); } continue; }
        if (u < 1) { const e = u * u; const X = x0 + (x - x0) * e, Y = y0 + (y - y0) * e - sin(u * PI) * 16; thread(g, X, Y, x, y, step + i); x = X; y = Y; }
        put(g, picture(), x, y); if (u >= 1 && build - late < .52) spark(g, x, y, 4);
        continue;
      }
      if (f > 0) { const floorY = M.y + sn * (q[2] * L) + (rnd(i) - .5) * 14; x += (rnd(i + 9) - .5) * 26 * f; y = min(max(floorY, y), y + (floorY - y) * f * f * 1.3); if (f > .6 && (i + floor(now / 50)) % 2) continue; }
      put(g, picture(), x, y);
    }
    if (t < 0 || M.drop) return;
    const hx = bx + c * (L + 16), hy = by + sn * (L + 16) * .9, d = floor(t / .045);
    // streaks behind the fist as it goes, a star and a ring of dust where it arrives, lines of pull on the way back
    if (d < 4) { g.fillStyle = d < 2 ? INK.I : INK.i; for (let k = -2; k <= 2; k++) for (let j = 0; j < 12 - d * 2; j++) g.fillRect(ev(bx + c * (L - 20 - j * 4) - sn * k * 11), ev(by + sn * (L - 20 - j * 4) + c * k * 11), 2, 2); }
    if (t >= GIB.out * .7 && t < GIB.yank + .05) { spark(g, hx + c * 14, hy + sn * 14, 16 - (d % 3) * 4); const R0 = 10 + d * 6; for (let i = 0; i < 20; i++) { const b = i / 20 * PI * 2; g.fillStyle = i % 2 ? INK.d : INK.i; g.fillRect(ev(hx + cos(b) * R0), ev(M.y + sn * L + sin(b) * R0 * .5), 4, 4); } }
    if (t >= GIB.yank && t < z.act + .08) for (let k = -1; k <= 1; k++) thread(g, hx - sn * k * 20, hy + c * k * 20, bx, by, step + k + 3);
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
    for (const p of [W.player, ...W.mates.values()]) { const M = MEM.get(p); if (M && M.r) add(p.y + (M.dir === 2 ? -.5 : M.dir === 0 && M.z && M.z.kind === 'x' ? 70 : .5), () => worn(g, M, now)); }
  }

  K.add({
    id: 'jiki',
    fruit: {
      name: 'Jiki Jiki no Mi', type: 'Paramecia', rarity: 'epic', color: '#3fd8c8', dark: '#1d5a66', role: 'Metal and magnetism', off: true,
      passive: 'Magnetism: scrap answers to your hands and to whatever you hold.', desc: 'A grey-green fruit that nails and coins cling to. Metal comes when you call it.',
      moves: [K.move('Repel', 'You drag the metal around you in front of your hand and throw it all out in a fan. It pushes back whoever it reaches.', 'jikiz', 200, [.4, .25, .35], 22, 60, 7, { parts: 'jikirepel', short: 'Repel', icon: 'jiki_repel', knock: 100, radius: 0 }),
        K.move('Scrap Colossus', 'Scrap builds itself into a great arm that punches far ahead. As it comes back it drags the weak enemies it reached toward you.', 'jikix', 300, [.5, .3, .45], 32, 100, 12, { parts: 'jikigibson', short: 'Colossus', icon: 'jiki_arm', knock: 40, radius: 0 })],
    },
    icons: { jiki_arm: ['.........', '.....ss..', '..s.sSss.', 'ss.ssssSs', 'sSsgsSsss', 'ss.ssssSs', '..s.sSss.', '.....ss..', '.........'], jiki_repel: ['........s', '.....ss..', '.t......s', 'ss.t.ss..', 'sS..t...s', 'ss.t.ss..', '.t......s', '.....ss..', '........s'], fruit_jiki: ['....ke...', '...k.....', '..ssSss..', '.sSsssSs.', 'sssggsssS', 'ssgsSsgss', 'sSsssssSs', '.ssSssss.', '..sssSs..'] },
    casts, attack, veto, cast, run: { 'cast:jikiz': repel, 'cast:jikix': gibson }, net, deal, hit, body, things,
    style: 'Scrap Fist',
    reset: (p) => { MEM.delete(p); }, leave: () => { MEM.clear(); },
    _: { MEM },
  });
})();
