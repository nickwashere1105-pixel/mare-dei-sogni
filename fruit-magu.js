// Mare dei Sogni: the Magu Magu no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-magu-), through FRUITKIT.add: see docs/fruits/magu.md
// Built one move at a time, each one shown to Nick first. So far: the four hits of M1, the right click, Meigo, Z, Chitei Funka (under the earth), X, Dai Funka, and C, Ryusei Kazan.
  // Passives: magma body (every 10 s an ordinary enemy's blow goes through) and heat (whoever hits you from close up catches fire). Original drawings on the player's own pirate.
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, PI } = Math;
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // two heavy magma punches, a rising uppercut, then the fist swells and comes down. Slow for an M1, and everything they touch burns
  const M1 = [
    { m: .85, wu: .16, act: .1, rec: .24, stam: 10, stag: 12, range: 48, arc: 80, knock: 40, lunge: 9, st: { burn: 6, time: 2 } },
    { m: .95, wu: .16, act: .1, rec: .24, stam: 11, stag: 14, range: 48, arc: 80, knock: 40, lunge: 9, st: { burn: 6, time: 2 } },
    { m: 1.1, wu: .2, act: .11, rec: .28, stam: 13, stag: 20, range: 50, arc: 100, knock: 70, lunge: 10, st: { burn: 7, time: 2 } },
    { m: 1.6, wu: .36, act: .13, rec: .46, stam: 18, stag: 38, range: 72, arc: 100, knock: 160, lunge: 12, st: { burn: 10, time: 3 } },
  ];
  const CLIPS = ['magujab', 'maguleft', 'maguupper', 'maguslam', 'magumeigo', 'magufunka', 'maguimpact', 'magurain', 'magusplit', 'maguvolcano', 'magudaikazan'];
  // C, Ryusei Kazan (Meteor Volcano), as Nick asked for it: a great mass of lava is hurled into the sky and comes back down as a shower of meteors, a giant one last
  const RAIN = { seek: 260, ahead: 130, radius: 250, rise: .5, first: .8, every: .042, count: 56, fall: .46, big: 3.15, bigFall: .7, blast: 54, share: .125, most: 4, final: .5, bigBlast: 220, st: { burn: 14, time: 3 } };
  const SHOWERS = [];
  // X, Dai Funka (Nick's name for it), in place of the hound: a dash, one punch, and the mountain goes off out of their back
  const BLOW = { dash: 640, far: 130, idle: 80, short: 24, seek: 190, len: 200, half: 40, fan: .34, st: { burn: 14, time: 3 } };
  const BLOWS = [];
  // Z, Chitei Funka (underground eruption), as Nick asked for it: the pirate crouches and touches the earth, it melts, the magma runs
  // under the ground after the closest enemies, and a great fist of it punches up from below each of them
  const FUNKA = { seek: 230, most: 3, ahead: 120, speed: 330, warn: .16, hit: 34, size: 17, st: { burn: 14, time: 3, k: 'magutoss' } };
  const VEINS = [];
  // thrown up off their feet by the fist (strong ones stay down)
  const tossed = { max: .55, boss: 0, shape: (e, now, m) => ({ lift: ev(sin(min(1, max(0, 1 - m.t / .55)) * PI) * 46) }) };

  // the right click, Meigo (Dark Hound): the hand turns to magma, the pirate lunges, sinks it into them, and a moment later it goes off inside
  const MEIGO = { m: .7, wu: .34, act: .16, rec: .5, stam: 24, stag: 20, range: 42, arc: 70, knock: 10, lunge: 0, st: { burn: 8, time: 2 } };
  const BURST = { m: 1.7, stag: 55, knock: 190, wait: .3, r: 34, st: { burn: 12, time: 3 } };
  const LUNGE = { far: 64, speed: 460, short: 26, arm: 34 };
  const PEND = []; // hands that are still inside somebody
  const mine = (clip) => !!clip && CLIPS.includes(clip.slice(5));

  // who the punch is after: the locked one if the arm gets there, else the nearest it can reach on the side you are facing
  function quarry(p, reach, W) {
    const gets = (t) => hypot(t.x - p.x, t.y - p.y) <= reach + t.r, list = W.targets(); if (p.lock && list.includes(p.lock) && gets(p.lock)) return p.lock;
    let best = null, near = 1e9; for (const t of list) { const off = abs(atan2(sin(atan2(t.y - p.y, t.x - p.x) - p.face), cos(atan2(t.y - p.y, t.x - p.x) - p.face))), d = hypot(t.x - p.x, t.y - p.y); if (gets(t) && off < 1.75 && d + off * 16 < near) { near = d + off * 16; best = t; } }
    return best;
  }
  function attack(kind, p, W) {
    if (kind === 'heavy') {
      const bare = p.wb.kind === 'unarmed' || p.wb.kind === 'knuckles', foe = quarry(p, LUNGE.far + LUNGE.arm, W); if (foe) p.face = atan2(foe.y - p.y, foe.x - p.x);
      // x = arm length, where they are from the pirate, and whether the hand went in: it travels with the pirate, so a friend sees the same
      return { cast: 'magumeigo', mv: { ...MEIGO, foe, x: [LUNGE.arm, foe ? foe.x - p.x : cos(p.face) * LUNGE.arm, foe ? foe.y - p.y : sin(p.face) * LUNGE.arm, 0], jetBlow: 1 }, atk: bare ? undefined : max(W.handAtk(1.24), round(p.wb.old * 1.1)) };
    }
    if (kind !== 'light') return null; // the other blows stay as the weapon has them
    const n = p.combo % 4, bare = p.wb.kind === 'unarmed' || p.wb.kind === 'knuckles', more = bare ? 0 : max(0, p.wb.range - 20), reach = M1[n].range + more;
    const foe = quarry(p, reach, W); if (foe) p.face = atan2(foe.y - p.y, foe.x - p.x);
    // x travels with the pirate, so that a friend draws the arm just as long
    return { cast: CLIPS[n], mv: { ...M1[n], range: reach, x: [foe ? max(24, min(reach, hypot(foe.x - p.x, foe.y - p.y))) : reach - 6], jetBlow: 1 }, atk: bare ? undefined : max(W.handAtk(1.24), round(p.wb.old * 1.1)) };
  }
  // Z, X and C: turn to the closest of them first
  function use(i, a, W) { const p = W.player; if (i < 3 && !(p.fcd[i] > 0) && W.canAct()) { const foe = quarry(p, [i === 0 && p.awake > 0 ? 250 : FUNKA.seek, p.awake > 0 ? ERUPT.seek : BLOW.seek, RAIN.seek][i], W); if (foe) p.face = atan2(foe.y - p.y, foe.x - p.x); } }
  function hit(t, mv, ang, dmg, W) {
    if (mv.meigoBurst || mv.heat) return;
    const p = W.player, clip = p.move && p.move.clip; if (!mv.kit || !mine(clip)) return;
    if (clip === 'cast:magumeigo') { // it went in: it goes off a moment from now
      if (!p.move.x[3]) { p.move.x[1] = t.x - p.x; p.move.x[2] = t.y - p.y; p.move.x[3] = 1; PEND.push({ t: BURST.wait, e: t, a: ang, mv: { ...BURST, type: 'heavy', kit: 1, atk: mv.atk, jetBlow: 1, meigoBurst: 1 } }); }
      W.freeze(.1); W.noise(.25, .12, 1600); W.tone(90, .3, 'sine', .14, -40); return;
    }
    const big = mv.lunge === M1[3].lunge && mv.stag >= M1[3].stag; W.freeze(big ? .12 : .06);
    W.noise(.18, big ? .14 : .09, 3200); W.tone(big ? 70 : 130, big ? .3 : .16, 'sine', big ? .16 : .1, -50);
  }

  // ================= the Awakening: the form key at full mastery. 20 s awake, then 60 s of rest (as the Ice). New moves on the keys, built one at a time: Z so far =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (q, me) => (q === me ? q.awake > 0 : !!(q.fk && q.fk[2]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const top = (window.COMBAT.FRUITS.magu.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < top ? `Awakening: needs Magma mastery ${top} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', MAG.gold, true); W.shake(12); W.freeze(.08); W.noise(1.2, .26, 240); W.tone(40, 1, 'sine', .24, -12); [110, 165, 220].forEach((f, i) => W.tone(f, .5, 'sawtooth', .05, 120, i * .09));
    BURSTS.push({ x: p.x, y: p.y, a: -PI / 2, t: 0, kind: 2, seed: 23 });
    return true;
  }
  function waking(p, dt) { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt); }

  // ---------- Z awakened, Splitting Earth (the look Nick picked): the fist goes into the ground, it splits ahead, and lava bursts up along the crack ----------
  // len = how far it splits · run = seconds the split takes to get there · half = how far to each side it takes · big = when the great one goes up · blast = how wide · path / burst = shares of its damage
  const SPLIT = { wu: .62, act: .3, rec: .55, len: 262, run: .66, half: 36, big: 1.02, blast: 86, path: .55, burst: .55, sink: 2.15, end: 3.3, st: { burn: 14, time: 3, k: 'magutoss' } };
  // where the geysers stand along it, how big (0 to 2), and a little to one side
  const SPOUTS = [[58, 0, -8], [116, 1, 9], [180, 1, -7], [SPLIT.len, 2, 0]];
  const SPLITS = [];
  const headAt = (t) => { const k = min(1, max(0, t / SPLIT.run)); return SPLIT.len * k * (1.5 - .5 * k); };
  const born = (i) => (i === SPOUTS.length - 1 ? SPLIT.big : SPLIT.run * (1.5 - Math.sqrt(2.25 - 2 * SPOUTS[i][0] / SPLIT.len)) + .02);
  const spot = (q, along, side) => ({ x: q.x + cos(q.a) * along - sin(q.a) * side, y: q.y + sin(q.a) * along + cos(q.a) * side });
  // a jagged line from the fist: every point of it is [along, across]
  const jag = (seed, from, to, step, wide) => { const L = [[from, 0]]; for (let d = from + step, i = 0; d < to; d += step, i++) L.push([d, (rnd(seed + i * 3.7) - .5) * wide + (i % 2 ? 2 : -2)]); L.push([to, 0]); return L; };
  function split(c, m, mine_, W) {
    const near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 460, seed = abs(round(c.x * 3 + c.y)) % 97;
    const q = { x: c.x + cos(c.a) * 12, y: c.y + sin(c.a) * 8 + 1, a: c.a, t: 0, m, mine: mine_, near, seed, got: new Set(), said: 0, boomed: 0 };
    q.line = jag(seed, 0, SPLIT.len + 14, 11, 12);
    q.side = []; for (let i = 0; i < 12; i++) { const at = 18 + i * 19 + rnd(seed + i) * 8, s = i % 2 ? 1 : -1, L = 16 + rnd(seed + i * 5) * 26; let along = at, across = 0; const pts = [[at, 0]]; for (let k = 1; k <= 4; k++) { along += 3 + rnd(seed + i + k * 7) * 7; across += s * L / 4 * (.5 + rnd(seed + i * 9 + k)); pts.push([along, across]); } q.side.push(pts); }
    SPLITS.push(q);
    if (near) { W.noise(.6, .3, 160); W.noise(.35, .16, 2600); W.tone(52, .7, 'sine', .28, -22); W.tone(140, .3, 'sawtooth', .1, -90); if (mine_) { W.shake(12); W.freeze(.07); } }
    return true;
  }
  function splits(W, dt) {
    for (let i = SPLITS.length - 1; i >= 0; i--) {
      const q = SPLITS[i], was = q.t; q.t += dt; if (q.t > SPLIT.end) { SPLITS.splice(i, 1); continue; }
      // each geyser is heard as it goes up
      for (let k = 0; k < SPOUTS.length - 1; k++) if (was < born(k) && q.t >= born(k) && q.near) { W.noise(.3, .15, 500 + k * 130); W.tone(66 + k * 9, .25, 'sine', .15, -28); if (q.mine) W.shake(7 + k); }
      if (!q.boomed && q.t >= SPLIT.big) { q.boomed = 1; const e = spot(q, SPLIT.len, 0);
        if (q.near) { W.noise(1.4, .34, 220); W.noise(.6, .18, 2400); W.tone(36, 1.2, 'sine', .32, -18); W.tone(88, .5, 'square', .09, -55); if (q.mine) { W.shake(24); W.freeze(.13); } }
        if (q.mine && W.player.state !== 'dead') for (const t of W.targets()) if (hypot(t.x - e.x, t.y - e.y) < SPLIT.blast + t.r) W.damage(t, { ...q.m, m: SPLIT.burst, knock: 150, st: SPLIT.st }, atan2(t.y - e.y, t.x - e.x));
      }
      if (!q.mine || W.player.state === 'dead' || q.t > SPLIT.run + .1) continue;
      const head = headAt(q.t);
      for (const t of W.targets()) {
        const along = (t.x - q.x) * cos(q.a) + (t.y - q.y) * sin(q.a), across = (t.y - q.y) * cos(q.a) - (t.x - q.x) * sin(q.a);
        if (!q.got.has(t) && along > -t.r && along < head + t.r && abs(across) < SPLIT.half + t.r) { q.got.add(t); W.damage(t, { ...q.m, m: SPLIT.path, knock: 20, st: SPLIT.st }, q.a); }
      }
    }
  }
  // painted ahead of time by tools/make_fissure.py: geysers (rows 0-2), broken slabs (3), smoke (4)
  const pic = () => (typeof Image === 'function' ? new Image() : {}); // the check_*.js tools load this file without a browser
  const FIS = pic(); FIS.src = 'fx/magu-fissure.png';
  const FW = 96, FH = 128;
  function cel(g, col, row, x, y, flip, rows = FH) {
    if (!FIS.width || rows < 1) return; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.save(); g.translate(ev(x), ev(y)); if (flip) g.scale(-1, 1);
    const foot = row === 3 ? 14 : 0; // a slab comes up out of the ground: only what is above it is drawn
    if (rows < FH) g.drawImage(FIS, col * FW, row * FH + (112 + foot - rows), FW, rows, -96, -rows * 2 + foot * 2, FW * 2, rows * 2);
    else g.drawImage(FIS, col * FW, row * FH, FW, FH, -96, -224, FW * 2, FH * 2);
    g.restore(); g.imageSmoothingEnabled = sm;
  }
  function splitThings(add, g) {
    for (const q of SPLITS) {
      SPOUTS.forEach(([along, size, side], i) => {
        const age = q.t - born(i), end = size === 2 ? SPLIT.sink + .2 : born(i) + .58; // one after another down the crack, so each is seen on its own if (age < 0) return;
        const p = spot(q, along, side), col = age < .16 ? floor(age / .04) : q.t < end ? 4 + floor(age * 11 + i * 3) % 10 : 14 + floor((q.t - end) / .1);
        if (col < 18) add(p.y + 2, () => cel(g, col, size, p.x, p.y, (i + q.seed) % 2), q);
        for (let k = 0; k < (size === 2 ? 4 : 2); k++) { const u = (age - .18 - k * .16) / 1.05; if (u > 0 && u < 1) { const sx = p.x + (rnd(i * 7 + k + q.seed) - .5) * 40 * (.4 + u), sy = p.y - [30, 46, 66][size] - u * 44 - k * 6; add(p.y - 12, () => cel(g, floor(u * 6), 4, sx, sy + 20, k % 2), q); } }
      });
      for (let i = 0; i < 4; i++) { // a few, well clear of the river, so that it is seen
        const along = [40, 112, 168, 228][i] + rnd(q.seed + i * 3) * 12, side = [-38, 40, -46, 44][i] + rnd(q.seed + i) * 8, age = q.t - SPLIT.run * along / SPLIT.len * .85;
        if (age < 0) continue;
        const up = min(1, age / .11), down = max(0, (q.t - SPLIT.sink - .1 - i * .05) / .5), hop = age < .3 ? sin(min(1, age / .3) * PI) * 6 : 0, rows = round(24 * up * (1 - down));
        if (rows < 2) continue;
        const p = spot(q, along, side), kind = (i + q.seed) % 2 * 2, flip = p.x > spot(q, along, 0).x;
        add(p.y, () => cel(g, kind, 3, p.x, p.y - ev(hop), flip, rows), q);
      }
    }
  }
  // ---- the ground of it: a river of lava in the split, spilling into a lake at every fountain. Worked out dot by dot on the world's own pixels (2 x 2): ----
  // a ragged bank of black rock, molten in the middle, plates of crust drifting on it that close over as it cools
  const PLATE = 96, SEAM = new Float32Array(PLATE * PLATE), WHICH = new Float32Array(PLATE * PLATE); // plates of crust, a pattern that repeats
  { const N = 12, size = PLATE / N, at = (i, j) => { const k = ((j + N) % N) * N + ((i + N) % N); return [(i + .1 + .8 * rnd(k + 400)) * size, (j + .1 + .8 * rnd(k + 900)) * size, k]; };
    for (let y = 0; y < PLATE; y++) for (let x = 0; x < PLATE; x++) { const ci = floor(x / size), cj = floor(y / size); let a = 1e9, b = 1e9, id = 0; for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const [px, py, k] = at(ci + di, cj + dj), d = hypot(px - x, py - y); if (d < a) { b = a; a = d; id = k; } else if (d < b) b = d; } SEAM[y * PLATE + x] = b - a; WHICH[y * PLATE + x] = rnd(id + 77); } }
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const LAVA = ['#3a0804', '#6e1004', '#b01e04', '#e23e04', '#fa6c08', '#ff9c16', '#ffcc3a', '#fff0a0', '#fffde0'].map(hex), BASALT = ['#140708', '#26100e', '#42201a', '#6a3626'].map(hex), BANK = hex('#2c120c'), LIP = hex('#7a4a34'), EDGE = hex('#160506');
  const SOIL = ['#1c0c09', '#2e170e', '#442616', '#5e3a1e'].map(hex);
  // the cracks the volcanoes tear open: rays round every foot, and from one to the next. Laid out once; each dot says when the crack reaches it
  function cracks(q, x0, y0, W, H) {
    const v = new Float32Array(W * H).fill(-9), when = new Float32Array(W * H).fill(99), burnt = new Float32Array(W * H);
    const seg = (ax, ay, bx, by, wa, wb, ta, tb) => { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, m = max(wa, wb) + 4;
      for (let j = max(0, floor(min(ay, by) - y0 - m)); j < min(H, max(ay, by) - y0 + m); j++) for (let i = max(0, floor(min(ax, bx) - x0 - m)); i < min(W, max(ax, bx) - x0 + m); i++) {
        const x = x0 + i + .5, y = y0 + j + .5, u = max(0, min(1, ((x - ax) * dx + (y - ay) * dy) / L)), k = wa + (wb - wa) * u - hypot(x - ax - dx * u, y - ay - dy * u) + (noise2(x / 2.6, y / 2.2) - .5) * 1.6, n = j * W + i;
        if (k > -2.2) { if (k > v[n]) v[n] = k; const tt = ta + (tb - ta) * u; if (tt < when[n]) when[n] = tt; } } };
    const run = (ax, ay, bx, by, wa, wb, ta, tb, s) => { const n = max(2, round(hypot(bx - ax, by - ay) / 13)); let px = ax, py = ay;
      for (let i = 1; i <= n; i++) { const k = i / n, off = i === n ? 0 : (rnd(s + i * 7) - .5) * 14, l = hypot(bx - ax, by - ay) || 1, nx = ax + (bx - ax) * k - (by - ay) / l * off, ny = ay + (by - ay) * k + (bx - ax) / l * off * .62;
        seg(px, py, nx, ny, wa + (wb - wa) * (i - 1) / n, wa + (wb - wa) * k, ta + (tb - ta) * (i - 1) / n, ta + (tb - ta) * k);
        if (i < n && rnd(s + i * 13) < .45) { const a = atan2(ny - py, nx - px) + (rnd(s + i) < .5 ? -1 : 1) * (.7 + rnd(s + i * 3)); seg(nx, ny, nx + cos(a) * 14, ny + sin(a) * 9, wa * .5, 0, ta + (tb - ta) * k, ta + (tb - ta) * k + .1); }
        px = nx; py = ny; } };
    q.cones.forEach((c, i) => {
      const cx = c.x / 2, cy = c.y / 2;
      for (let k = 0; k < 9; k++) { const s = q.seed + i * 41 + k * 5, a = k / 9 * PI * 2 + rnd(s) * .5, l = 46 + rnd(s + 1) * 38; run(cx + cos(a) * 28, cy + sin(a) * 17, cx + cos(a) * l, cy + sin(a) * l * .6, 3.6, .3, c.at + .05, c.at + .45, s); }
      run(q.x / 2, q.y / 2 + 4, cx, cy, 3.4, 2.6, max(0, c.at - .05), c.at + .12, q.seed + i * 97);
      const o = q.cones.filter((d, j) => j > i).sort((a, b) => hypot(a.x - c.x, a.y - c.y) - hypot(b.x - c.x, b.y - c.y))[0]; if (o) run(cx, cy, o.x / 2, o.y / 2, 2.6, 2.2, c.at + .15, c.at + .5, q.seed + i * 61);
      for (let j = max(0, floor(cy - y0 - 40)); j < min(H, cy - y0 + 40); j++) for (let x = max(0, floor(cx - x0 - 62)); x < min(W, cx - x0 + 62); x++) { const d = hypot((x0 + x - cx) / 50, (y0 + j - cy) / 30) + (noise2((x0 + x) / 7, (y0 + j) / 5) - .5) * .6, n = j * W + x; if (1.15 - d > burnt[n]) burnt[n] = min(1, (1.15 - d) * 2.2); }
    });
    return { v, when, burnt };
  }
  function ground(q) {
    const step = floor(q.t * 20); if (q.pic && q.pic.step === step) return q.pic;
    const t = step / 20, co = cos(q.a || 0), si = sin(q.a || 0), ox = q.x / 2, oy = q.y / 2, len = SPLIT.len / 2, head = q.pools ? -99 : headAt(t) / 2, sink = q.sink || SPLIT.sink; // everything here in dots of the world
    const lakes = q.pools ? q.pools(t) : SPOUTS.map(([along, size, side], i) => { const age = t - born(i), p = spot(q, along, side); return age > -.05 ? [p.x / 2, p.y / 2, [12, 15, 30][size] * min(1, (age + .05) / (size === 2 ? .35 : .22))] : null; }).filter(Boolean);
    // where the spatter has landed
    for (let i = 0; i < (q.pools ? 0 : 34); i++) { const from = i % SPOUTS.length, age = t - born(from) - .3 - rnd(i * 3 + q.seed) * .5; if (age < 0) continue; const [along, size, side] = SPOUTS[from], p = spot(q, along, side), b = rnd(i * 7 + q.seed) * PI * 2, r = [13, 17, 34][size] + rnd(i + 5) * 14; lakes.push([p.x / 2 + cos(b) * r, p.y / 2 + sin(b) * r * .62, (1.2 + rnd(i + 2) * 2) * min(1, age / .08)]); }
    if (!q.box) { const e = spot(q, SPLIT.len + 20, 0); q.box = [floor(min(q.x, e.x) / 2) - 48, floor(min(q.y, e.y) / 2) - 36, floor(max(q.x, e.x) / 2) + 48, floor(max(q.y, e.y) / 2) + 36]; }
    const [x0, y0, x1, y1] = q.box, W = x1 - x0, H = y1 - y0;
    if (!q.pic) { const c = document.createElement('canvas'); c.width = W; c.height = H; q.pic = { c, g: c.getContext('2d'), x: x0 * 2, y: y0 * 2 }; }
    const img = q.pic.g.createImageData(W, H), d = img.data;
    const jagAt = (al) => { const L = q.line; if (al <= 0) return 0; for (let i = 1; i < L.length; i++) if (al * 2 <= L[i][0]) { const [a0, c0] = L[i - 1], [a1, c1] = L[i]; return (c0 + (c1 - c0) * (al * 2 - a0) / (a1 - a0 || 1)) / 2; } return 0; };
    const cold = min(1, max(0, (t - sink) / .85)), flowX = -co * t * 9, flowY = -si * t * 9 - t * 2;
    // how deep a dot lies in the lava (under 0: dry ground, that many dots away from it)
    const F = new Float32Array(W * H);
    if (q.cones && !q.crack) q.crack = cracks(q, x0, y0, W, H);
    const C = q.crack;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const x = x0 + i + .5, y = y0 + j + .5, rough = (noise2(x / 5.5, y / 4.5) - .5) * 5 + (noise2(x / 2.2 + 9, y / 2.2) - .5) * 2;
      const al = (x - ox) * co + (y - oy) * si, ac = (y - oy) * co - (x - ox) * si; let v = -9;
      if (al > -3 && al < head + 4 && al < len + 8) { const k = max(0, al) / len, wide = (3.5 + 8.5 * k) * min(1, .35 + t * 2.4) * min(1, (head - al + 3) / 14) * (al > len ? max(0, 1 - (al - len) / 8) : 1); v = wide - abs(ac - jagAt(al)); }
      // thin cracks running off the sides of it
      for (const b of q.side || []) { if (b[0][0] / 2 > head || abs(al - (b[0][0] + b[b.length - 1][0]) / 4) > 14) continue; for (let n = 1; n < b.length; n++) { const a0 = b[n - 1][0] / 2, c0 = b[n - 1][1] / 2, da = b[n][0] / 2 - a0, dc = b[n][1] / 2 - c0, u = max(0, min(1, ((al - a0) * da + (ac - c0) * dc) / (da * da + dc * dc || 1))); v = max(v, 1.7 - (n - 1 + u) * .42 - hypot(al - a0 - da * u, ac - c0 - dc * u)); } }
      for (const [cx, cy, r] of lakes) { if (abs(x - cx) > r + 6 || abs(y - cy) > r * .62 + 6) continue; v = max(v, (r - hypot(x - cx, (y - cy) / .62)) * (r > 5 ? .75 : 1)); }
      v += v > -6 ? rough * min(1, max(.25, (v + 4) / 5)) : 0;
      if (C && t >= C.when[j * W + i]) v = max(v, C.v[j * W + i] - cold * .5);
      F[j * W + i] = v;
    }
    const set = (p, c, a = 255) => { d[p] = c[0]; d[p + 1] = c[1]; d[p + 2] = c[2]; d[p + 3] = a; };
    for (let j = 1; j < H - 1; j++) for (let i = 1; i < W - 1; i++) {
      const n = j * W + i, v = F[n], p = n * 4, x = x0 + i, y = y0 + j, dith = ((i & 1) * 2 + (j & 1) * 3) % 4 / 4;
      if (v <= -2.2 && C && C.burnt[n] * max(0, min(1, (t - .2) / .25)) > .14 + dith * .16) { const s = noise2(x / 3.1, y / 2.3) + (dith - .4) * .3, lit = v > -5 && cold < .8; set(p, lit && dith < .5 ? [150, 56, 14] : SOIL[max(0, min(3, floor(s * 4)))]); continue; } // burnt, torn earth
      if (v <= -2.2) { if (v > -7 && cold < 1 && (1 - (-v - 2.2) / 5) * (1 - cold) > dith + .15) set(p, [255, 100, 12], 90); continue; } // its light on the grass
      if (v <= 0) { set(p, v > -.9 ? (F[n + W] > 0 ? LIP : BANK) : BANK, v > -1.6 || dith < .5 ? 255 : 0); if (F[n - 1] <= -2.2 && v < -1.2) set(p, EDGE, 200); continue; } // the broken bank
      if (F[n - W] <= 0 || (v < 2.6 && F[n - W * 2] <= 0)) { set(p, F[n - W] <= 0 ? EDGE : BASALT[1]); continue; } // the far wall: the lava lies down inside the ground
      const fx = x + flowX + (noise2(x / 9, y / 9 + t) - .5) * 7, fy = y * 1.5 + flowY * 1.5 + (noise2(x / 9 + 5, y / 9 - t) - .5) * 7, k = (((floor(fy) % PLATE) + PLATE) % PLATE) * PLATE + (((floor(fx) % PLATE) + PLATE) % PLATE);
      const near = v < 3 ? (3 - v) * .14 : 0, crust = .2 + near + cold * 1.1;
      if (WHICH[k] < crust && SEAM[k] > 1.5 - cold * .9) { // a plate
        const up = SEAM[(k - PLATE + PLATE * PLATE) % (PLATE * PLATE)], lit = up <= 1.5 - cold * .9; set(p, BASALT[lit ? (cold > .7 ? 2 : 3) : WHICH[k] * 7 % 1 > .6 ? 2 : 1]); continue;
      }
      const slow = noise2(fx / 13 + 3, fy / 11) - .5, shore = v < 1.6 ? -.2 : 0;
      let heat = .34 + min(v, 7) * .055 + slow * .75 + shore - cold * .75 + (dith - .4) * .06;
      if (SEAM[k] < 1.4 && WHICH[k] < crust + .25) heat += .16; // the light squeezed out between two plates
      set(p, LAVA[max(0, min(8, floor(heat * 8)))]);
    }
    // bubbles that swell on it and burst
    for (let i = 0; i < 14 && cold < .5; i++) { const u = (t * (1.1 + rnd(i) * .8) + rnd(i + 31)) % 1, turn = floor(t * (1.1 + rnd(i) * .8) + rnd(i + 31)), home = lakes[(i + turn) % max(1, min(lakes.length, 5))]; if (!home) continue;
      const bx = round(home[0] + (rnd(i * 5 + turn) - .5) * home[2] * 1.3) - x0, by = round(home[1] + (rnd(i * 9 + turn) - .5) * home[2] * .6) - y0, r = u < .75 ? 1 + round(u * 2.6) : 2 + round((u - .75) * 8);
      for (let a = 0; a < 16; a++) { if (u >= .75 && a % 2) continue; const px = bx + round(cos(a / 16 * PI * 2) * r), py = by + round(sin(a / 16 * PI * 2) * r * .7), n = py * W + px; if (px > 0 && py > 0 && px < W && py < H && F[n] > 1.5) set(n * 4, LAVA[sin(a / 16 * PI * 2) < -.3 ? 8 : sin(a / 16 * PI * 2) > .5 ? 1 : 6]); } }
    q.pic.g.putImageData(img, 0, 0); q.pic.step = step; return q.pic;
  }
  function splitUnder(g) {
    for (const q of SPLITS) {
      const pic = ground(q), was = g.globalAlpha, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = was * (1 - max(0, (q.t - SPLIT.end + .5) / .5));
      g.drawImage(pic.c, pic.x, pic.y, pic.c.width * 2, pic.c.height * 2); g.globalAlpha = was; g.imageSmoothingEnabled = sm;
    }
  }
  // lumps of lava thrown out of the fountains, tumbling down again
  function bombs(g, q) {
    for (let i = 0; i < 14; i++) {
      const from = i % SPOUTS.length, [along, size, side] = SPOUTS[from], age = q.t - born(from) - rnd(i + q.seed) * .5, air = .55 + rnd(i + 3) * .4;
      if (age < 0 || age > air) continue;
      const p = spot(q, along, side), b = rnd(i * 5 + q.seed) * PI * 2, far = [34, 46, 90][size] * (.4 + rnd(i + 7)), high = [60, 80, 130][size] * (.5 + rnd(i + 11)), k = age / air;
      cel(g, (size === 2 && i % 2 ? 0 : 4) + floor(age * 11 + i) % 4, 5, p.x + cos(b) * far * k, p.y + sin(b) * far * .6 * k + 40 - 4 * high * k * (1 - k) - [18, 26, 40][size] * (1 - k), i % 2);
    }
  }
  function splitOver(g, q, W) {
    if (!q.near) return; const e = spot(q, SPLIT.len, 0), u = q.t - SPLIT.big;
    gloom(g, { t: u + .07, near: true }, W);
    if (u >= 0 && u < .07) { const [cx, cy] = W.camera(), first = u < .035; g.fillStyle = first ? 'rgba(12,0,0,.82)' : 'rgba(255,110,20,.6)'; g.fillRect(ev(cx) - 40, ev(cy) - 40, 1360, 800);
      for (let i = 0; i < 30; i++) { const b = i / 30 * PI * 2 + rnd(i) * .2, r = 40 + rnd(i + 5) * 60; g.fillStyle = first ? '#fff' : '#1a0303'; for (let d = r; d < 620; d += 2) { const w = 2 + floor((d - r) / 100) * 2; g.fillRect(ev(e.x + cos(b) * d) - w / 2, ev(e.y - 30 + sin(b) * d) - w / 2, w, w); } }
      cel(g, first ? 3 : 6, 2, e.x, e.y, false); } // the great one stands out of the flash
    if (u >= .07 && u < .24) star(g, e.x, e.y - 40, 120, u);
    bombs(g, q);
    // cinders rising off the whole length of it
    const n = max(0, min(1, q.t / .3, (SPLIT.end - q.t) / .6));
    for (let i = 0; i < 70 * n; i++) { const k = (q.t * (.7 + rnd(i + 3) * .8) + rnd(i)) % 1, p = spot(q, rnd(i + 9) * headAt(q.t), (rnd(i + 17) - .5) * 40); g.fillStyle = k < .3 ? MAG.white : k < .6 ? MAG.gold : MAG.red; g.fillRect(ev(p.x + sin(q.t * 7 + i) * 3), ev(p.y - k * 70), 2, k < .4 ? 4 : 2); }
  }
  // ---------- X awakened, Volcanic Eruptions (as Nick described it): volcanoes push up out of the ground and blast magma into the sky, which rains back down ----------
  // seek = how far off enemies are looked for · blow = when the first goes off, gap = between one and the next · bombs = lumps each throws · rise / burst / rain = shares of its damage
  const ERUPT = { wu: .6, act: .3, rec: .5, seek: 300, count: 5, up: .4, blow: .62, gap: .13, pour: 1.25, bombs: 10, sink: 2.75, end: 3.8, foot: 44, blast: 62, hit: 34, rise: .3, burst: .4, rain: .1, most: 3, st: { burn: 14, time: 3 } };
  const FIELDS = [];
  // where they come up: under the closest enemies (a little behind each, so that it is seen), then spread ahead
  function sites(c, W) {
    const L = [], far = (x, y) => L.every(([a, b]) => hypot(a - x, (b - y) * 1.5) > 180);
    const reach = W.targets().filter((e) => hypot(e.x - c.x, e.y - c.y) < ERUPT.seek + e.r), foes = reach.filter((e) => e.kind !== 'dummy');
    for (const e of (foes.length ? foes : reach).sort((a, b) => hypot(a.x - c.x, a.y - c.y) - hypot(b.x - c.x, b.y - c.y))) if (L.length < ERUPT.count && far(e.x, e.y - 20)) L.push([round(e.x), round(e.y - 20)]);
    for (const [along, side] of [[110, -130], [120, 140], [300, -10], [-90, -150], [-100, 150], [290, 180], [290, -200], [-220, 0], [440, 90], [440, -110]]) { const x = c.x + cos(c.a) * along - sin(c.a) * side, y = c.y + sin(c.a) * along + cos(c.a) * side - 8; if (L.length < ERUPT.count && far(x, y)) L.push([round(x), round(y)]); }
    return L;
  }
  function erupt5(c, m, mine_, W) {
    if (mine_ || !c.l || !c.l.length) c.l = sites(c, W); // the caster says where they are, so that a friend sees the same ones
    if (!c.l.length) return true;
    const near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 500, seed = abs(round(c.x * 3 + c.y)) % 97;
    const q = { x: c.x, y: c.y, t: 0, m, mine: mine_, near, seed, sink: ERUPT.sink, said: 0, rose: new Set(), burst: new Set(), rained: new Map(), down: [] };
    q.cones = c.l.map(([x, y], i) => ({ x, y, at: i * .07, blow: ERUPT.blow + i * ERUPT.gap, size: 1, flip: i % 2, up: 0, gone: 0 }));
    q.rocks = []; q.cones.forEach((v, i) => { for (let k = 0; k < ERUPT.bombs; k++) { const r = rnd(seed + i * 31 + k * 7), b = rnd(seed + i * 13 + k * 3 + 5) * PI * 2, d = 40 + r * 120; q.rocks.push({ from: v, at: v.blow + .04 + k * .085, air: .95 + rnd(i + k * 5) * .4, x: v.x + cos(b) * d, y: v.y + 16 + sin(b) * d * .6, high: 170 + rnd(k * 9 + i) * 210, big: k % 3 === 0, down: 0 }); } });
    // whoever no cone came up under gets the falling magma aimed at them
    around(W, c.x, c.y, ERUPT.seek).filter((e) => q.cones.every((v) => hypot(v.x - e.x, v.y + 14 - e.y) > ERUPT.blast)).slice(0, 6).forEach((e, i) => { const x = e.x, y = e.y; const v = q.cones.reduce((a, b) => hypot(b.x - x, b.y - y) < hypot(a.x - x, a.y - y) ? b : a); for (let k = 0; k < ERUPT.most; k++) q.rocks.push({ from: v, at: v.blow + .1 + i * .04 + k * .22, air: 1, x: x + (k - 1) * 14, y: y + (k % 2) * 10, high: 220 + k * 50, big: k === 0, down: 0 }); });
    // lava round every foot, and a splash of it wherever a lump comes down
    q.pools = (t) => [...q.cones.map((v) => [v.x / 2, (v.y + 6) / 2, 34 * min(1, max(0, (t - v.at) / .5))]), ...q.rocks.filter((r) => t > r.at + r.air).map((r) => [r.x / 2, r.y / 2, (r.big ? 8 : 5) * min(1, (t - r.at - r.air) / .12)])].filter((p) => p[2] > .5);
    const xs = q.cones.map((v) => v.x), ys = q.cones.map((v) => v.y); q.box = [floor(min(q.x, ...xs) / 2) - 90, floor(min(q.y, ...ys) / 2) - 58, floor(max(q.x, ...xs) / 2) + 90, floor(max(q.y, ...ys) / 2) + 62];
    FIELDS.push(q);
    if (near) { W.noise(1.3, .34, 130); W.tone(34, 1.2, 'sine', .3, 14); W.tone(70, .8, 'sawtooth', .08, 60); if (mine_) { W.shake(16); W.freeze(.08); } }
    return true;
  }
  const around = (W, x, y, r) => W.targets().filter((e) => hypot(e.x - x, e.y - y) < r + e.r);
  function fields(W, dt) {
    for (let i = FIELDS.length - 1; i >= 0; i--) {
      const q = FIELDS[i]; q.t += dt; if (q.t > ERUPT.end) { FIELDS.splice(i, 1); continue; }
      const own = q.mine && W.player.state !== 'dead';
      for (const [n, v] of q.cones.entries()) {
        if (!v.up && q.t >= v.at + .1) { v.up = 1; if (q.near) W.noise(.3, .14, 200); // the ground throws them off their feet as it comes up
          if (own) for (const e of around(W, v.x, v.y + 14, ERUPT.foot)) if (!q.rose.has(e)) { q.rose.add(e); W.damage(e, { ...q.m, m: ERUPT.rise, knock: 40, st: { ...ERUPT.st, k: 'magutoss' } }, atan2(e.y - v.y, e.x - v.x)); } }
        if (!v.gone && q.t >= v.blow) { v.gone = 1;
          if (q.near) { W.noise(1, .3, 240 + n * 60); W.noise(.5, .15, 2600); W.tone(40 + n * 5, .9, 'sine', .3, -18); W.tone(110, .3, 'square', .07, -70); if (q.mine) { W.shake(n ? 13 : 24); if (!n) W.freeze(.14); } }
          if (own) for (const e of around(W, v.x, v.y + 14, ERUPT.blast)) if (!q.burst.has(e)) { q.burst.add(e); W.damage(e, { ...q.m, m: ERUPT.burst, knock: 110, st: ERUPT.st }, atan2(e.y - v.y, e.x - v.x)); } }
      }
      for (const r of q.rocks) if (!r.down && q.t >= r.at + r.air) { r.down = 1; if (q.near && r.big) { W.noise(.18, .09, 600 + rnd(r.x) * 400); W.tone(80, .14, 'sine', .08, -30); if (q.mine) W.shake(4); }
        if (own) for (const e of around(W, r.x, r.y, ERUPT.hit)) { const had = q.rained.get(e) || 0; if (had >= ERUPT.most) continue; q.rained.set(e, had + 1); W.damage(e, { ...q.m, m: ERUPT.rain, stag: q.m.stag * .15, knock: 0, st: ERUPT.st }, atan2(e.y - r.y, e.x - r.x)); } }
    }
  }
  const PEAK = 80; // how high the crater stands over the middle of the cone
  // the cone: it pushes up, pours, goes cold and sinks back into the ground
  function cone(g, q, v) {
    if (!FIS.width) return; const age = q.t - v.at; if (age < 0) return;
    const col = age < .36 ? floor(age / .06) : q.t < ERUPT.sink ? 6 + floor(age * 10) % 6 : q.t < ERUPT.sink + .3 ? 12 : 13;
    const drop = round(max(0, (q.t - ERUPT.sink - .3) / (ERUPT.end - ERUPT.sink - .3)) * 62), shake = q.t < v.blow && age > .3 ? (floor(q.t * 30) % 2) * 2 : 0;
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.save(); g.translate(ev(v.x + shake), ev(v.y + 12)); if (v.flip) g.scale(-1, 1);
    const was = g.globalAlpha; g.globalAlpha = was * min(1, (ERUPT.end - q.t) / .35);
    g.drawImage(FIS, col * FW, 6 * FH, FW, FH - drop, -96, -224 + drop * 2, FW * 2, (FH - drop) * 2);
    g.globalAlpha = was; g.restore(); g.imageSmoothingEnabled = sm;
  }
  // what goes up out of its crater: the column of magma, and the ash over it
  function blast(g, q, v) {
    const age = q.t - v.blow; if (age < 0 || age > ERUPT.pour) return;
    const col = age < .16 ? floor(age / .04) : age < ERUPT.pour - .4 ? 4 + floor(age * 12) % 10 : 14 + min(3, floor((age - ERUPT.pour + .4) / .1));
    // one column on another, up into the sky, no wider than the crater so that the cone stands clear under it
    if (age > .08) cel(g, 4 + floor(age * 14 + 5) % 10, 1, v.x + sin(q.t * 9) * 4, v.y - PEAK - 74 * min(1, (age - .08) / .14), !v.flip);
    cel(g, col, 1, v.x, v.y + 10 - PEAK, v.flip);
    if (age < .3) cel(g, col, 2, v.x, v.y + 12 - PEAK, v.flip);
  }
  // plates of earth heaved up on end round the foot of each, their turf still on their backs
  const HEAVE = [[.1, 1.05], [.32, 1.12], [.68, 1.1], [.9, 1.04], [1.12, 1], [1.88, 1]];
  function heaved(add, g, q, v, n) {
    const age = q.t - v.at - .05; if (age < 0) return;
    const up = min(1, age / .16), down = max(0, (q.t - ERUPT.sink - .45) / .5), hop = age < .3 ? sin(min(1, age / .3) * PI) * 10 : 0;
    HEAVE.forEach(([a, far], i) => { const rows = round((17 + rnd(n * 7 + i) * 12) * up * (1 - down)); if (rows < 3) return;
      const x = v.x + cos(a * PI) * 70 * far, y = v.y + sin(a * PI) * 36 * far + (rnd(n + i * 3) - .5) * 6; add(y, () => cel(g, (i + n) % 4, 3, x, y - ev(hop), x > v.x, rows), q); });
  }
  // a ring of dust thrown out along the ground: low, pale, and thinning to nothing as it goes
  // puffs of dust and steam, each drawn once (by size, colour, and whether it is thinning) and then stamped
  const PUFFS = new Map();
  function puff(key, w, h, paint) { let c = PUFFS.get(key); if (!c) { c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')); PUFFS.set(key, c); } return c; }
  function dust(add, g, q, x, y, age, T, R, n) {
    if (age < 0 || age > T) return; const k = age / T, r = R * (.35 + .65 * (1 - (1 - k) * (1 - k)));
    for (let i = 0; i < n * 2; i++) { const a = i / n * PI + rnd(i + floor(x)) * .3, px = x + cos(a) * r, py = y + sin(a) * r * .55, w = max(2, ev((1 - k) * (12 + rnd(i + 4) * 8))), thin = k > .45;
      add(py, () => { const c = puff(`d${w},${i % 6},${thin}`, w * 2 + 4, w * 2 + 4, (p) => { for (let j = -w; j <= w; j += 2) { const h = Math.sqrt(max(0, w * w - j * j)) * (.55 + .2 * sin(j * .5 + i % 6)); for (let u = -h; u <= h * .3; u += 2) { if (thin && ((j / 2 + u / 2) & 1)) continue; p.fillStyle = u < -h * .45 ? '#f0d8a8' : u < 0 ? '#c8a070' : '#8a6444'; p.fillRect(ev(j) + w + 2, ev(u) + w + 2, 2, 2); } } }); g.drawImage(c, ev(px) - w - 2, ev(py) - w - 2); }, q); }
  }
  function fieldThings(add, g) {
    for (const q of FIELDS) {
      for (const [n, v] of q.cones.entries()) {
        add(v.y, () => cone(g, q, v), q); add(v.y + 1, () => blast(g, q, v), q);
        heaved(add, g, q, v, n);
        dust(add, g, q, v.x, v.y + 8, q.t - v.at, .55, 130, 9); // it bursts out of the ground
        dust(add, g, q, v.x, v.y + 4, q.t - v.blow, .6, 175, 12); // and the eruption's shock along it
        for (let k = 0; k < 6; k++) { const u = (q.t - v.blow - .1 - k * .17) / 1.3; if (u <= 0 || u >= 1) continue; const x = v.x + (rnd(k * 7 + v.x) - .5) * 80 * (.25 + u) + u * u * 70, y = v.y - PEAK - 84 - u * 230; add(v.y - 2 + k * .01, () => cel(g, min(7, floor(u * 8)), 4, x, y + 40, k % 2), q); } // the ash, high over it, so the cone and its fire are clear
      }
    }
  }
  function fieldUnder(g) {
    for (const q of FIELDS) { const pic = ground(q), was = g.globalAlpha, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, (ERUPT.end - q.t) / .5); g.drawImage(pic.c, pic.x, pic.y, pic.c.width * 2, pic.c.height * 2); g.globalAlpha = was; g.imageSmoothingEnabled = sm; }
  }
  // where a lump of it is: up out of the crater, high over everything, and down
  const flight = (r, u) => [r.from.x + (r.x - r.from.x) * u, r.from.y + (r.y - r.from.y) * u - (PEAK * (1 - u) + 4 * r.high * u * (1 - u))];
  // light round a crater: rings of dots, thinning outwards
  let GLOW = null;
  function craterLight() {
    if (GLOW) return GLOW; const N = 64, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d');
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = hypot(i - N / 2 + .5, j - N / 2 + .5) / (N / 2), k = 1 - d + ((i & 1) * 2 + (j & 1) * 3) % 4 / 22 - .1; if (k <= 0) continue; x.fillStyle = k > .55 ? 'rgba(255,150,40,.34)' : k > .3 ? 'rgba(240,90,12,.24)' : 'rgba(200,44,4,.15)'; x.fillRect(i, j, 1, 1); }
    return (GLOW = c);
  }
  // volcanic lightning: a thin crooked white-hot channel, forks leaving it at a slant
  function skyBolt(g, ax, ay, bx, by, seed) {
    const L = hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, pts = [[ax, ay]], n = max(4, round(L / 16));
    for (let i = 1; i < n; i++) { const o = (rnd(seed + i * 5) - .5) * 26; pts.push([ax + (bx - ax) * i / n + nx * o, ay + (by - ay) * i / n + ny * o]); }
    pts.push([bx, by]);
    const line = (x0, y0, x1, y1, col, w) => { const d = max(abs(x1 - x0), abs(y1 - y0)) / 2; g.fillStyle = col; for (let i = 0; i <= d; i++) g.fillRect(ev(x0 + (x1 - x0) * i / d) - floor(w / 4) * 2, ev(y0 + (y1 - y0) * i / d), w, w > 2 ? 2 : w); };
    for (const [col, w] of [['rgba(190,120,255,.35)', 10], ['#e8c8ff', 4], ['#ffffff', 2]]) for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; line(x0, y0, x1, y1, col, w);
      if (i % 3 === 1 && w < 10) { const a = atan2(by - ay, bx - ax) + (rnd(seed + i) < .5 ? -.9 : .9), l = 20 + rnd(seed + i * 2) * 36, mx = x1 + cos(a) * l * .5 + 5, my = y1 + sin(a) * l * .5; line(x1, y1, mx, my, col, max(2, w - 2)); line(mx, my, x1 + cos(a) * l, y1 + sin(a) * l, col, 2); }
    }
  }
  function fieldOver(g, q, W) {
    if (!q.near) return; const u = q.t - ERUPT.blow, first = q.cones[0];
    const held = max(0, min(1, q.t / .5, (ERUPT.end - q.t) / .7));
    if (held > 0) { const [cx, cy] = W.camera(); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${255 - round(held * 38)},${255 - round(held * 84)},${255 - round(held * 92)})`; g.fillRect(ev(cx) - 200, ev(cy) - 200, 2200, 1400); g.restore(); }
    // light out of every crater
    g.save(); g.globalCompositeOperation = 'lighter'; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    for (const [n, v] of q.cones.entries()) { const age = q.t - v.at; if (age < .2) continue; const hot = q.t >= v.blow && q.t < v.blow + ERUPT.pour; g.globalAlpha = held * (hot ? .5 + .14 * (floor(q.t * 12 + n) % 2) : .25); const r = hot ? 96 : 60; g.drawImage(craterLight(), ev(v.x - r), ev(v.y - PEAK - r), r * 2, r * 2); }
    g.restore(); g.imageSmoothingEnabled = sm;
    // rocks torn out of the ground as each comes up
    for (const [n, v] of q.cones.entries()) { const age = q.t - v.at; if (age < 0 || age > .85) continue; const k = age / .85;
      for (let i = 0; i < 16; i++) { const a = rnd(n * 19 + i) * PI * 2, far = 60 + rnd(i + 2) * 90, high = 50 + rnd(i + n) * 110, x = v.x + cos(a) * (40 + far * k), y = v.y + sin(a) * (20 + far * k * .5) - 4 * high * k * (1 - k), w = i % 4 ? 6 : 10;
        g.fillStyle = '#1c0c09'; g.fillRect(ev(x) - 2, ev(y) - 2, w + 4, w + 2); g.fillStyle = i % 3 ? '#5e3a1e' : '#4a7a2c'; g.fillRect(ev(x), ev(y), w, w - 2); g.fillStyle = '#8a6038'; g.fillRect(ev(x), ev(y), w - 2, 2); } }
    // lightning in the ash
    const beat = floor(q.t / .07);
    for (const [n, v] of q.cones.entries()) { const a = q.t - v.blow - .2; if (a < 0 || a > 1.5 || rnd(beat * 7 + n * 13 + q.seed) > .42) continue;
      const x = v.x + (rnd(beat + n) - .5) * 70, y = v.y - PEAK - 130 - rnd(beat + n * 3) * 70, o = q.cones[(n + 1) % q.cones.length], across = rnd(beat * 3 + n) < .4 && o !== v;
      skyBolt(g, x, y, across ? o.x : v.x + (rnd(beat * 5 + n) - .5) * 60, across ? o.y - PEAK - 120 : v.y - PEAK - 14, beat * 31 + n); }
    if (u >= 0 && u < .07) { const [cx, cy] = W.camera(), a = u < .035; g.fillStyle = a ? 'rgba(12,0,0,.82)' : 'rgba(255,110,20,.6)'; g.fillRect(ev(cx) - 40, ev(cy) - 40, 1360, 800);
      for (let i = 0; i < 30; i++) { const b = i / 30 * PI * 2 + rnd(i) * .2, r = 50 + rnd(i + 5) * 60; g.fillStyle = a ? '#fff' : '#1a0303'; for (let d = r; d < 640; d += 2) { const w = 2 + floor((d - r) / 100) * 2; g.fillRect(ev(first.x + cos(b) * d) - w / 2, ev(first.y - PEAK + sin(b) * d) - w / 2, w, w); } }
      for (const v of q.cones) { cone(g, q, v); cel(g, a ? 3 : 6, 2, v.x, v.y + 14 - PEAK, v.flip); } }
    for (const v of q.cones) { const a = q.t - v.blow; if (a >= .07 && a < .22) star(g, v.x, v.y - PEAK - 10, 90, a); }
    // the lumps in the air, each with its tail of fire
    for (const r of q.rocks) {
      const k = (q.t - r.at) / r.air; if (k < 0 || k >= 1) { const after = q.t - r.at - r.air; if (after >= 0 && after < .4) { cel(g, after < .1 ? 2 : 14 + min(3, floor((after - .1) / .075)), r.big ? 1 : 0, r.x, r.y + 2, r.big); if (r.big && after < .14) star(g, r.x, r.y - 14, 44, after + .07); } continue; }
      for (let j = 7; j > 0; j--) { const b = k - j * .022; if (b < 0) continue; const [x, y] = flight(r, b); g.fillStyle = j < 3 ? MAG.gold : j < 5 ? MAG.orange : MAG.deep; const w = j < 3 ? 6 : j < 5 ? 4 : 2; g.fillRect(ev(x + sin(j * 2.3 + q.t * 30) * 2), ev(y), w, w); }
      const [x, y] = flight(r, k); cel(g, (r.big ? 0 : 4) + floor(q.t * 12 + r.x) % 4, 5, x, y + 40, r.x < r.from.x);
    }
    const n = max(0, min(1, q.t / .3, (ERUPT.end - q.t) / .7));
    for (let i = 0; i < 90 * n; i++) { const v = q.cones[i % q.cones.length], k = (q.t * (.5 + rnd(i + 3) * .7) + rnd(i)) % 1; g.fillStyle = k < .3 ? MAG.white : k < .6 ? MAG.gold : MAG.red; g.fillRect(ev(v.x + (rnd(i + 17) - .5) * 130 + sin(q.t * 6 + i) * 4), ev(v.y + 20 - k * 190), 2, k < .4 ? 4 : 2); }
  }

  // ---------- C awakened, Daikazan (as Nick described it): the whole island erupts from beneath. It splits, a mountain of fire and vents burst out of it, magma covers
  // its face and swallows what stands on it, new black rock is left where the sea was ----------
  // reach = how far it takes on Dawn Island (all of it) · away = elsewhere · rise = the mountain breaks out · flood → full = the magma covers the land · cool = it goes black
  const CAT = { wu: 1.1, act: .4, rec: .7, reach: 960, away: 430, rise: .85, flood: 1.15, full: 2.5, cool: 4.5, end: 6.8, view: 2.5, sink: 50, quake: .15, blow: .45, burn: .1, burns: [1.9, 2.7, 3.5, 4.3], st: { burn: 14, time: 3 } };
  const ISLES = [], MOUNT = pic(), NAME = pic();
  MOUNT.src = window.ASSET ? window.ASSET('fx/magu-mountain.png') : 'fx/magu-mountain.png'; NAME.src = window.ASSET ? window.ASSET('fx/magu-daikazan.png') : 'fx/magu-daikazan.png';
  // the vents round the mountain, from the middle, in shares of the island's half width and half height
  const VENTS = [[-.66, -.3], [.62, -.42], [-.34, -.66], [.3, .62], [-.7, .32], [.72, .24], [-.18, .66], [.14, -.72]];
  function cataclysm(c, m, mine_, W) {
    const P = W.place(), L = window.PLACES, dawn = !!P && P.id === 'dawn', x = dawn ? P.w * L.TS / 2 : c.x, y = dawn ? P.h * L.TS / 2 : c.y - 30, near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 1000;
    const q = { x: round(x / 2) * 2, y: round(y / 2) * 2, x0: c.x, y0: c.y, dawn, m, mine: mine_, near, t: 0, hit: new Set(), rx: dawn ? 620 : 380, ry: dawn ? 380 : 240, size: dawn ? 1.04 : .62, beat: -1, seed: abs(round(c.x + c.y * 3)) % 89, frames: [] };
    q.mx = q.x + (q.x0 <= q.x ? 1 : -1) * max(0, 330 * q.size - abs(q.x - q.x0));
    q.vents = VENTS.map(([u, v], i) => ({ x: round(q.x + u * q.rx), y: round(q.y + v * q.ry), at: CAT.rise + .12 + i * .11 }));
    q.rocks = []; for (let i = 0; i < 54; i++) { const a = rnd(q.seed + i * 3) * PI * 2, d = Math.sqrt(rnd(q.seed + i * 7 + 1)); q.rocks.push({ at: CAT.rise + .15 + i * .055, air: 1.1 + rnd(i + 2) * .5, x: q.x + cos(a) * d * q.rx, y: q.y + sin(a) * d * q.ry, high: 260 + rnd(i * 5) * 320, big: i % 3 === 0 }); }
    ISLES.push(q);
    if (near) { W.shake(14); W.noise(1.6, .34, 110); W.tone(30, 1.6, 'sine', .32, 10); W.tone(62, 1.1, 'sawtooth', .08, 50); }
    return true;
  }
  // the face of the island under it, painted once: 0 and 1 = molten, at two moments of its flow; 2 = gone cold, new black land
  function face(q, W, f) {
    const gw = q.dawn ? 820 : 520, gh = q.dawn ? 500 : 320, X = q.x - gw, Y = q.y - gh;
    if (!q.shore) { // how far every dot lies from dry land (0 = on it)
      const P = W.place(), L = window.PLACES, D = new Float32Array(gw * gh);
      for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) { const wx = X + i * 2, wy = Y + j * 2; D[j * gw + i] = L.cell(P, wx, wy) >= 0 && !L.tile(P, wx, wy).water ? 0 : 999; }
      for (let j = 1; j < gh - 1; j++) for (let i = 1; i < gw - 1; i++) { const n = j * gw + i; D[n] = min(D[n], D[n - 1] + 1, D[n - gw] + 1, D[n - gw - 1] + 1.4, D[n - gw + 1] + 1.4); }
      for (let j = gh - 2; j > 0; j--) for (let i = gw - 2; i > 0; i--) { const n = j * gw + i; D[n] = min(D[n], D[n + 1] + 1, D[n + gw] + 1, D[n + gw + 1] + 1.4, D[n + gw - 1] + 1.4); }
      q.shore = D;
      // the island broken apart: great winding chasms from the mountain out into the sea
      const R = new Float32Array(gw * gh).fill(-9);
      for (let k = 0; k < 9; k++) { const a = k / 9 * PI * 2 + rnd(q.seed + k) * .5; let px = gw / 2, py = gh / 2; const reach = hypot(cos(a) * q.rx, sin(a) * q.ry) / 2 * 1.3, n = 14;
        for (let s = 1; s <= n; s++) { const off = (rnd(q.seed + k * 31 + s) - .5) * 34, nx = gw / 2 + cos(a) * reach * s / n - sin(a) * off, ny = gh / 2 + sin(a) * reach * s / n + cos(a) * off * .6, w = 6 * (1 - s / n) + 1.5;
          for (let j = max(0, floor(min(py, ny) - w - 5)); j < min(gh, max(py, ny) + w + 5); j++) for (let i = max(0, floor(min(px, nx) - w - 5)); i < min(gw, max(px, nx) + w + 5); i++) { const dx = nx - px, dy = ny - py, u = max(0, min(1, ((i - px) * dx + (j - py) * dy) / (dx * dx + dy * dy || 1))), v = w - hypot(i - px - dx * u, j - py - dy * u), at = j * gw + i; if (v > R[at]) R[at] = v; }
          px = nx; py = ny; } }
      q.rift = R;
    }
    const c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d'), img = g.createImageData(gw, gh), d = img.data, cold = f === 2, flow = f * 7;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const n = j * gw + i, D = q.shore[n], p = n * 4; if (D > 46) continue;
      const wx = i + (noise2(i / 9, j / 9) - .5) * 9, wy = j + (noise2(i / 9 + 40, j / 9) - .5) * 9, edge = 9 + noise2(wx / 26, wy / 20) * 30 - 8, rift = q.rift[n] + (noise2(i / 3, j / 3) - .5) * 4, dith = ((i & 1) * 2 + (j & 1) * 3) % 4 / 4;
      if (D > edge && !(rift > 0 && D < 44)) { if (D < edge + 4 && dith < .6) { d[p] = 255; d[p + 1] = 130; d[p + 2] = 30; d[p + 3] = cold ? 90 : 170; } continue; } // where it meets the sea
      const k = (((floor(wy * 1.3 + flow) % PLATE) + PLATE) % PLATE) * PLATE + (((floor(wx + flow) % PLATE) + PLATE) % PLATE), sea = D > 0;
      let col;
      const crust = sea ? .9 : cold ? .97 : .5 + (noise2(wx / 40, wy / 30) - .5) * .9;
      if (rift > 0) col = LAVA[max(0, min(8, floor((cold ? .3 : .5) * 8 + rift * (cold ? .4 : .35) + (noise2(wx / 6 + flow, wy / 4) - .5) * 3 + dith - .5)))];
      else if (rift > -3) col = dith < .5 ? BASALT[3] : BASALT[1]; // the broken lips of a chasm
      else if (sea && D > edge - 3) col = dith < .5 ? BASALT[0] : BASALT[1];
      else if (WHICH[k] < crust && SEAM[k] > (cold ? .9 : 1.7)) { const up = SEAM[(k - PLATE + PLATE * PLATE) % (PLATE * PLATE)], hill = noise2(wx / 14, wy / 10); col = BASALT[up <= (cold ? .9 : 1.7) ? 3 : hill > .66 ? 2 : hill < .3 ? 0 : 1]; }
      else if (cold) col = SEAM[k] < .8 && noise2(wx / 30, wy / 30) > .45 ? LAVA[max(2, min(5, floor(2 + noise2(wx / 9, wy / 9) * 4)))] : BASALT[1];
      else { const slow = noise2(wx / 22 + 3 + f, wy / 17) - .5, fine = noise2((wx + flow) / 7, wy / 5) - .5; col = LAVA[max(0, min(8, floor((.5 + slow * .9 + fine * .34 + (SEAM[k] < 1.4 ? .14 : 0) + (dith - .4) * .07) * 8)))]; }
      d[p] = col[0]; d[p + 1] = col[1]; d[p + 2] = col[2]; d[p + 3] = 255;
    }
    g.putImageData(img, 0, 0); return { img: c, x: X, y: Y };
  }
  function cataclysms(W, dt) {
    for (let n = ISLES.length - 1; n >= 0; n--) {
      const q = ISLES[n]; q.t += dt; if (q.t > CAT.end) { ISLES.splice(n, 1); continue; }
      if (q.near) for (let f = 0; f < 3; f++) if (!q.frames[f] && q.t > [.05, .35, .65][f]) { q.frames[f] = face(q, W, f); break; }
      // what it does to whoever stands on it: the quake, the eruption, then the burning ground
      if (q.mine && W.player.state !== 'dead') {
        const all = () => W.targets().filter((e) => hypot(e.x - q.x0, e.y - q.y0) - e.r <= (q.dawn ? CAT.reach : CAT.away) && (q.dawn || W.clear(q.x0, q.y0, e.x, e.y)));
        const strike = (share, knock) => { for (const e of all()) W.damage(e, { ...q.m, m: share, lunge: 0, stag: q.m.stag * share, knock, uid: {}, st: { ...CAT.st, k: 'magutoss' } }, atan2(e.y - q.y, e.x - q.x)); };
        if (!q.quaked && q.t >= .25) { q.quaked = 1; strike(CAT.quake, 0); }
        if (!q.blown && q.t >= CAT.rise + .1) { q.blown = 1; strike(CAT.blow, 60); }
        const due = CAT.burns.filter((at) => q.t >= at).length; if (due > (q.burned || 0)) { q.burned = due; strike(CAT.burn, 0); }
      }
      const beat = floor(q.t * 2.5); if (q.near && beat !== q.beat && q.t < CAT.cool) { q.beat = beat; W.shake(q.t < CAT.rise ? 6 + q.t * 10 : max(5, 18 - (q.t - CAT.rise) * 4)); W.noise(.45, .14, 90 + rnd(beat) * 260); W.tone(34 + rnd(beat + 5) * 26, .5, 'sine', .16, -14); }
      if (q.near && !q.boomed && q.t >= CAT.rise) { q.boomed = 1; if (q.mine) W.freeze(.2); W.noise(1.8, .36, 200); W.noise(.8, .2, 2400); W.tone(28, 1.8, 'sine', .36, -10); W.tone(96, .5, 'square', .08, -60); }
    }
  }
  const smooth01 = (k) => { const u = max(0, min(1, k)); return u * u * (3 - 2 * u); };
  // ---- the magma over the island, put together once a picture (at 20 a second) and then only cut into rows: the part it has reached, out of the mountain and
  // every vent, with a rock left under whoever of the crew stands there. `low` = the same, with the foot of the mountain left clear, for what is laid over things
  const faceNow = (q) => { const hot = q.frames[floor(q.t * 3.5) % 2] || q.frames[0]; return [hot, q.frames[2], smooth01((q.t - CAT.cool) / .8)]; };
  function compose(q, W) {
    const [hot, cold, k] = faceNow(q); if (!hot) return null;
    const step = floor(q.t * 20); if (q.full && q.full.step === step) return q.full;
    const w = hot.img.width, h = hot.img.height, mk = () => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, g: c.getContext('2d') }; };
    if (!q.full) { q.full = mk(); q.low = mk(); q.full.x = hot.x; q.full.y = hot.y; }
    const g = q.full.g; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, h);
    if (k < 1) { g.globalAlpha = 1; g.drawImage(hot.img, 0, 0); }
    if (cold && k > 0) { g.globalAlpha = k; g.drawImage(cold.img, 0, 0); g.globalAlpha = 1; }
    const X = (x) => (x - hot.x) / 2, Y = (y) => (y - hot.y) / 2;
    if (q.t < CAT.full + .8) { g.globalCompositeOperation = 'destination-in'; g.beginPath();
      for (const [n, v] of [{ x: q.mx, y: q.y, at: CAT.flood - .2 }, ...q.vents].entries()) { const u = smooth01((q.t - v.at - .1) / (CAT.full - CAT.flood)), R = u * (n ? 420 : 720) * q.size; if (R < 2) continue;
        for (let i = 0; i <= 40; i++) { const a = i / 40 * PI * 2, r = R * (1 + (rnd((i % 40) * 3 + n * 17) - .5) * .3), x = X(v.x + cos(a) * r), y = Y(v.y + sin(a) * r * .66); if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); }
      g.fill(); }
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
    for (const [, p] of W.crew()) if (p.state !== 'dead') { g.beginPath(); g.ellipse(X(p.x), Y(p.y - 10), 17, 15, 0, 0, PI * 2); g.fill(); }
    const l = q.low.g; l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, w, h); l.drawImage(q.full.c, 0, 0);
    if (q.t >= CAT.rise) { l.globalCompositeOperation = 'destination-out'; l.beginPath(); l.ellipse(X(q.mx), Y(q.y - 40 * q.size), 131 * q.size, 75 * q.size, 0, 0, PI * 2); l.fill(); }
    q.full.step = step; return q.full;
  }
  // rows of it, onto the picture: only the part that the camera can see
  function rows(g, q, W, src, sy, sh) {
    const F = q.full, V = W.view(), [cx] = W.camera(), sx = max(0, floor((cx - F.x) / 2) - 2), sw = min(F.c.width - sx, ceil(V.w / 2) + 4); sh = min(sh, F.c.height - sy); if (sw <= 0 || sh <= 0) return;
    g.drawImage(src, sx, sy, sw, sh, F.x + sx * 2, F.y + sy * 2, sw * 2, sh * 2);
  }
  // the ground splitting, from under the pirate out to every shore
  function rends(g, q) {
    const k = min(1, q.t / CAT.rise); if (q.t > CAT.full) return;
    for (let n = 0; n < 16; n++) { const a = n / 16 * PI * 2 + rnd(q.seed + n) * .3, far = (n % 2 ? .75 : 1.15) * hypot(cos(a) * q.rx, sin(a) * q.ry), steps = 22; let px = n % 3 ? q.x : q.x0, py = n % 3 ? q.y : q.y0;
      for (let s = 1; s <= steps * k; s++) { const off = (rnd(q.seed + n * 29 + s) - .5) * 34, nx = (n % 3 ? q.x : q.x0) + cos(a) * far * s / steps - sin(a) * off, ny = (n % 3 ? q.y : q.y0) + sin(a) * far * s / steps * 1 + cos(a) * off * .6, w = max(2, ev(12 * (1 - s / steps) * min(1, q.t * 2.5) + 2)), L = hypot(nx - px, ny - py) / 3;
        for (let i = 0; i < L; i++) { const x = ev(px + (nx - px) * i / L), y = ev(py + (ny - py) * i / L); g.fillStyle = '#1c0705'; g.fillRect(x - w / 2 - 2, y - w / 2, w + 4, w + 2); g.fillStyle = s > steps * k - 3 ? '#fff0a0' : floor(q.t * 14 + s) % 3 ? '#fa6c08' : '#ff9c16'; g.fillRect(x - w / 2, y - w / 2, w, max(2, w - 2)); }
        px = nx; py = ny; } }
  }
  function isleUnder(g, W) {
    for (const q of ISLES) { if (!q.near) continue; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; rends(g, q);
      if (q.t > CAT.flood - .3 && compose(q, W)) { const was = g.globalAlpha; g.globalAlpha = was * min(1, (CAT.end - q.t) / .7); rows(g, q, W, q.full.c, 0, q.full.c.height); g.globalAlpha = was; }
      g.imageSmoothingEnabled = sm; }
  }
  // the mountain: it shoulders up out of the middle, pours, goes black and stays
  function mountain(g, q, W) {
    const age = q.t - CAT.rise; if (age < 0 || !MOUNT.width) return;
    const col = age < .48 ? floor(age / .08) : q.t < CAT.cool ? 6 + floor(age * 9) % 6 : q.t < CAT.cool + .7 ? 12 : 13, s = q.size, drop = age < .5 ? round((1 - age / .5) * 40) : 0;
    const x = q.mx + (age < .7 ? (floor(q.t * 30) % 2) * 4 - 2 : 0), y = q.y + 40 * s, was = g.globalAlpha, sm = g.imageSmoothingEnabled, hides = [...W.crew()].some(([, p]) => abs(p.x - q.mx) < 250 * s && p.y < y && p.y > y - 300 * s);
    g.globalAlpha = was * min(1, (CAT.end - q.t) / .7) * (hides ? .86 : 1); g.imageSmoothingEnabled = false;
    g.drawImage(MOUNT, (col % 4) * 384, floor(col / 4) * 288, 384, 288 - drop, ev(x - 384 * s), ev(y - 214 * 2 * s + 40 + drop * 2 * s), ev(768 * s), ev((288 - drop) * 2 * s));
    g.globalAlpha = was; g.imageSmoothingEnabled = sm;
  }
  const crater = (q) => ({ x: q.mx, y: q.y - 290 * q.size });
  function vent(g, q, v, i) {
    const age = q.t - v.at; if (age < 0 || !FIS.width) return;
    const col = age < .36 ? floor(age / .06) : q.t < CAT.cool ? 6 + floor(age * 10) % 6 : q.t < CAT.cool + .6 ? 12 : 13, was = g.globalAlpha, sm = g.imageSmoothingEnabled;
    g.globalAlpha = was * min(1, (CAT.end - q.t) / .7); g.imageSmoothingEnabled = false; g.save(); g.translate(ev(v.x), ev(v.y + 12)); if (i % 2) g.scale(-1, 1); g.drawImage(FIS, col * FW, 6 * FH, FW, FH, -96, -224, FW * 2, FH * 2); g.restore(); g.globalAlpha = was; g.imageSmoothingEnabled = sm;
    const a = age - .25; if (a > 0 && q.t < CAT.cool - .2) { cel(g, a < .16 ? floor(a / .04) : 4 + floor(a * 13 + i * 3) % 10, 1, v.x, v.y + 14 - PEAK, i % 2); if (a > .2) cel(g, 4 + floor(a * 12 + i) % 10, 0, v.x, v.y - PEAK - 62, !(i % 2)); }
  }
  function isleThings(add, g, W) {
    for (const q of ISLES) {
      if (!q.near) continue; const s = q.size, peak = crater(q);
      // the magma over whatever stands on the island, strip by strip so that each thing sinks into it from its foot up
      const deep = CAT.sink * smooth01((q.t - CAT.flood - .2) / 1.3);
      if (deep > 2 && q.full) { const F = q.full, [, cy] = W.camera(), V = W.view(), from = max(0, floor((cy - F.y - 120) / 14) * 7), to = min(F.c.height, ceil((cy + V.h - F.y + 40) / 2));
        for (let r = from; r < to; r += 7) add(F.y + (r + 7) * 2 + deep, () => { const sm = g.imageSmoothingEnabled, was = g.globalAlpha; g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, (CAT.end - q.t) / .7); rows(g, q, W, q.low.c, r, 7); g.globalAlpha = was; g.imageSmoothingEnabled = sm; }, q); }
      add(q.y + 40 * s, () => mountain(g, q, W), q);
      q.vents.forEach((v, i) => add(v.y, () => vent(g, q, v, i), q));
      // the column: many fountains in one, standing on the crater
      const a = q.t - CAT.rise - .15;
      if (a > 0 && q.t < CAT.cool) add(q.y + 41 * s, () => { const die = min(1, (CAT.cool - q.t) / .4), up = min(1, a / .3);
        for (const [dx, dy, size, flip] of [[0, -190, 2, 1], [-34, -100, 2, 0], [34, -110, 2, 1], [0, -40, 2, 0], [-52, 8, 1, 1], [52, 4, 1, 0], [0, 16, 2, 1]]) if (die > .5 || dy > -100) cel(g, a < .16 ? floor(a / .04) : die < .4 ? 15 : 4 + floor(a * 13 + dx + dy) % 10, size, peak.x + dx * s + sin(q.t * 8 + dy) * 4, peak.y + 20 + dy * up * s, flip); }, q);
      // the ash, mushrooming out over the whole island
      for (let i = 0; i < 30; i++) { const u = (q.t - CAT.rise - .4 - i * .1) / 2.2; if (u <= 0 || u >= 1) continue; const dir = i % 2 ? 1 : -1, x = peak.x + dir * (20 + rnd(i * 7) * 60 + u * u * (240 + rnd(i) * 260)) * s, y = peak.y - (150 + 130 * min(1, u * 2.2) + rnd(i + 3) * 60) * s; add(q.y + 42 * s + i * .01, () => { cel(g, min(7, floor(u * 8)), 4, x, y + 60, dir < 0); cel(g, min(7, floor(u * 8)), 4, x - dir * 40, y + 80, dir > 0); }, q); }
      dust(add, g, q, q.mx, q.y + 30, q.t - CAT.rise, .9, 640 * s, 24);
      // what stood on the island burns: fires and black smoke all over it
      for (let i = 0; i < 26; i++) { const a = rnd(q.seed + i * 11) * PI * 2, d = .2 + .72 * Math.sqrt(rnd(q.seed + i * 5 + 2)), x = q.x + cos(a) * d * q.rx, y = q.y + sin(a) * d * q.ry, age = q.t - CAT.flood - .1 - d * .9; if (age < 0 || q.t > CAT.cool + .5) continue;
        add(y + CAT.sink + 2, () => { cel(g, age < .16 ? floor(age / .04) : 4 + floor(age * 12 + i) % 10, 0, x, y + 10, i % 2); const u = (age * .8 + rnd(i)) % 1; if (i % 2) cel(g, min(7, floor(u * 5)), 4, x + u * 22, y - 30 - u * 90, i % 4 < 2); }, q); }
      // steam where the magma runs into the sea
      if (q.t > CAT.full - .4) for (let i = 0; i < 22; i++) { const an = i / 22 * PI * 2 + rnd(i) * .2, u = (q.t * .6 + rnd(i + 9)) % 1, x = q.x + cos(an) * q.rx * 1.04, y = q.y + sin(an) * q.ry * 1.06; add(y, () => steam(g, x + u * 14, y - u * 46, (9 + u * 15) * min(1, (CAT.end - q.t) / .8), u), q); }
    }
  }
  function steam(g, x, y, w, u) {
    w = round(w / 3) * 3; if (w < 3) return; const thin = u > .5, S = w * 4 + 8;
    const c = puff(`s${w},${thin}`, S, S, (p) => { for (const [ox, oy, k] of [[0, 0, 1], [-.8, .35, .7], [.8, .3, .75], [.15, -.55, .65]]) { const r = w * k, cx = S / 2 + ox * w, cy = S / 2 + oy * w;
      for (let j = -r; j <= r; j += 2) { const h = Math.sqrt(max(0, r * r - j * j)); for (let v = -h; v <= h; v += 2) { if (thin && ((floor(j / 2) + floor(v / 2)) & 1)) continue; p.fillStyle = v < -h * .35 ? '#fffaf0' : v < h * .35 ? '#e4d6cc' : '#b89a94'; p.fillRect(ev(cx + j), ev(cy + v), 2, 2); } } } });
    g.drawImage(c, ev(x - S / 2), ev(y - S / 2));
  }
  const aloft = (q, r, u) => { const p = crater(q); return [p.x + (r.x - p.x) * u, p.y + (r.y - p.y) * u - 4 * r.high * q.size * u * (1 - u)]; };
  function isleOver(g, W) {
    for (const q of ISLES) {
      if (!q.near) continue; const [cx, cy] = W.camera(), V = W.view(), s = q.size, peak = crater(q), held = smooth01(q.t / .5) * smooth01((CAT.end - q.t) / 1);
      const over = (fill) => { g.fillStyle = fill; g.fillRect(ev(cx) - 600, ev(cy) - 400, 3200, 2000); };
      g.save(); g.globalCompositeOperation = 'multiply'; over(`rgb(${255 - round(held * 34)},${255 - round(held * 92)},${255 - round(held * 104)})`); g.restore();
      // the light of it
      const hot = smooth01((q.t - CAT.rise) / .2) * smooth01((CAT.cool + .4 - q.t) / .8);
      if (hot > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = hot * (.5 + .12 * (floor(q.t * 12) % 2)); const r = 420 * s; g.drawImage(craterLight(), ev(peak.x - r), ev(peak.y - r - 60), r * 2, r * 2); g.restore(); g.imageSmoothingEnabled = sm; }
      // magma thrown over everything
      for (const r of q.rocks) {
        const k = (q.t - r.at) / r.air; if (k < 0 || q.t > CAT.cool + .6) continue;
        if (k >= 1) { const after = q.t - r.at - r.air; if (after < .4) { cel(g, after < .1 ? 2 : 14 + min(3, floor((after - .1) / .075)), r.big ? 1 : 0, r.x, r.y + 2, r.big); if (r.big && after < .14) star(g, r.x, r.y - 14, 56, after + .07); } continue; }
        for (let j = 8; j > 0; j--) { const b = k - j * .02; if (b < 0) continue; const [x, y] = aloft(q, r, b), w = j < 3 ? 8 : j < 6 ? 6 : 4; g.fillStyle = j < 3 ? MAG.gold : j < 6 ? MAG.orange : MAG.deep; g.fillRect(ev(x + sin(j * 2.3 + q.t * 30) * 3), ev(y), w, w); }
        const [x, y] = aloft(q, r, k); cel(g, (r.big ? 0 : 4) + floor(q.t * 12 + r.x) % 4, 5, x, y + 40, r.x < peak.x);
      }
      const beat = floor(q.t / .08);
      for (let n = 0; n < 3; n++) { if (q.t < CAT.rise + .5 || q.t > CAT.cool || rnd(beat * 7 + n * 13 + q.seed) > .45) continue; const x = peak.x + (rnd(beat + n) - .5) * 620 * s, y = peak.y - (260 + rnd(beat + n * 3) * 80) * s; skyBolt(g, x, y, x + (rnd(beat * 3 + n) - .5) * 260, y + (90 + rnd(beat + n * 7) * 170) * s, beat * 31 + n); }
      for (let i = 0; i < 160 * held; i++) { const k = (q.t * (.3 + rnd(i + 3) * .5) + rnd(i)) % 1; g.fillStyle = k < .3 ? MAG.white : k < .6 ? MAG.gold : MAG.red; g.fillRect(ev(q.x + (rnd(i + 17) - .5) * q.rx * 2.2 + sin(q.t * 5 + i) * 6), ev(q.y + q.ry - rnd(i + 41) * q.ry * 1.6 - k * 260), 4, k < .4 ? 6 : 4); }
      // the moment it breaks out: black, then fire
      const u = q.t - CAT.rise;
      if (u >= 0 && u < .14) { const first = u < .07; over(first ? 'rgba(12,0,0,.9)' : 'rgba(255,96,12,.7)');
        for (let i = 0; i < 46; i++) { const b = i / 46 * PI * 2 + rnd(i) * .2, r = (120 + rnd(i + 5) * 160) * s; g.fillStyle = first ? '#fff' : '#1a0303'; for (let d = r; d < 1300; d += 4) { const w = 4 + floor((d - r) / 160) * 4; g.fillRect(ev(q.x + cos(b) * d) - w / 2, ev(q.y - 100 + sin(b) * d) - w / 2, w, w); } }
        mountain(g, q, W); star(g, peak.x, peak.y, 260 * s, u + .07); }
      // its name, slammed across the screen
      const t = q.t - .3;
      if (t >= 0 && t < 2.3 && NAME.width) { const px = V.w / 640, big = 1 + 1.6 * max(0, 1 - t / .14), w = NAME.width * px * big, h = NAME.height * px * big, x = V.x + V.w / 2, y = V.y + V.h - 80 * px, shake = t < .4 ? (floor(t * 30) % 2) * 4 * px : 0, was = g.globalAlpha, sm = g.imageSmoothingEnabled;
        g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, t / .08, (2.3 - t) / .3); g.drawImage(NAME, ev(x - w / 2 + shake), ev(y - h / 2), ev(w), ev(h)); g.globalAlpha = was; g.imageSmoothingEnabled = sm; }
    }
  }

  // being awake: the ground cracks and glows under you and the magma licks up behind your back
  function auraUnder(g, q, now) {
    const t = now / 1000;
    for (let i = 0; i < 8; i++) { let a = i / 8 * PI * 2 + rnd(i) * .5, x = q.x, y = q.y; const L = 16 + rnd(i + 4) * 14 + sin(t * 5 + i) * 3; for (let d = 0; d < L; d += 2) { if (d % 8 === 0) a += (rnd(d + i * 7) - .5) * 1.2; x += cos(a) * 2; y += sin(a); g.fillStyle = MAG.line; g.fillRect(ev(x), ev(y), 2, 4); g.fillStyle = d < L * .35 ? MAG.gold : d < L * .7 ? MAG.orange : MAG.red; g.fillRect(ev(x), ev(y), 2, 2); } }
  }
  function auraBack(g, q, now) {
    const t = now / 1000;
    for (const [dx, h, k] of [[-13, 17, 0], [13, 21, 1]]) column(g, q.x + dx, q.y - 4, h + sin(t * 9 + k * 2) * 5, 3, t + k, k * 13);
  }
  function auraOver(g, q, now) {
    const t = now / 1000;
    for (let i = 0; i < 14; i++) { const k = (t * (.6 + rnd(i + 2) * .6) + rnd(i)) % 1; g.fillStyle = k < .35 ? MAG.white : k < .65 ? MAG.gold : MAG.red; g.fillRect(ev(q.x + (rnd(i + 8) - .5) * 40 + sin(t * 4 + i) * 3), ev(q.y - 4 - k * 58), 2, k < .4 ? 4 : 2); }
  }
  const awakeCrew = (W) => [W.player, ...W.mates.values()].filter((p) => p.fruit === 'magu' && !p.away && p.state !== 'dead' && awakeOf(p, W.player));

  // ================= passives =================
  const BODY = { every: 10, show: .55, near: 56 }, HEAT = { m: 1, atk: 4, stag: 0, knock: 0, type: 'skill', fruit: 'magu', heat: 1, st: { burn: 9, time: 2.5 } }, SINGE = [];
  function hurt(e, dmg, poise, p, W) {
    if (e && e.alive && e.def && hypot(e.x - p.x, e.y - p.y) < BODY.near + (e.r || 0)) SINGE.push({ e, a: atan2(e.y - p.y, e.x - p.x), t: 0 });
    // captains and bosses still land theirs, and a guard or a parry is left to do its own work
    if (p.maguCd > 0 || p.blocking || p.parryT > 0 || !(e && e.def && e.def.weak)) return undefined;
    p.maguCd = BODY.every; p.maguHole = { t: BODY.show, a: atan2(e.y - p.y, e.x - p.x) }; p.invuln = max(p.invuln, .3);
    W.noise(.35, .18, 900); W.tone(120, .3, 'sine', .16, -70); W.floater(p.x, p.y - 64, 'magma body', MAG.orange);
    return 'none';
  }
  // what a friend is told: the hole in the body while there is one, and a third number while awake
  const pack = (p) => { const h = p.maguHole && p.maguHole.t > 0 ? p.maguHole : null, q = h ? [Math.round(h.t * 100) / 100, Math.round(h.a * 100) / 100] : [0, 0]; return p.awake > 0 ? [...q, 1] : h ? q : 0; };
  const holeOf = (p, W) => (p === W.player ? p.maguHole : p.fruit === 'magu' && p.fk && { t: p.fk[0], a: p.fk[1] });
  // the pirate turned to magma for a moment, the blow going through a hole in them and out of their back
  function molten(g, p, h) {
    const age = BODY.show - h.t, k = min(1, age / .06, h.t / .2); if (!(k > 0)) return;
    const x = ev(p.x), y = ev(p.y - (p.z || 0)), c = cos(h.a), sn = sin(h.a), hole = 7 * min(1, age / .08, h.t / .25);
    const cap = (px, py, ax, ay, bx, by, r) => { const dx = bx - ax, dy = by - ay, u = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1))); return r - hypot(px - ax - dx * u, py - ay - dy * u); };
    magma(g, [x - 22, y - 52, x + 22, y + 6], (px, py) => {
      const wob = sin(py * .4 + age * 30) * 1.6 * (1 - k * .5), qx = px - x + wob, qy = py - y;
      let d = max(10 * k - hypot(qx, qy + 33), cap(qx, qy, 0, -24, 0, -13, 8 * k));
      for (const s of [-1, 1]) d = max(d, cap(qx, qy, s * 4, -12, s * 5, -1, 4 * k), cap(qx, qy, s * 9, -23, s * 11, -13, 3.4 * k));
      return min(d, hypot(qx, qy + 20) - hole);
    }, [0, 1], age * 5, .45);
    if (age < .12) star(g, x - c * 9, y - 20 - sn * 9, 22, age);
    ring(g, x, y, 10 + age * 70, age < .15 ? MAG.gold : MAG.red, .45, age > .25 ? 1 : 0);
    if (age < .3) ring(g, x, y - 20, 8 + age * 90, age < .1 ? MAG.white : MAG.orange, 1, age > .15 ? 1 : 0);
    blobs(g, { x: x - c * 8, y: y - 20 - sn * 8, a: atan2(-sn, -c), t: age, kind: 0, seed: 7 }, 16, 170, 110, .9);
  }

  // ================= pictures: magma =================
  const MAG = { line: '#2e0703', deep: '#7a1608', crust: '#b32a0a', red: '#e8480c', orange: '#ff8416', gold: '#ffc42e', white: '#fff2b0' };
  // smooth noise, for magma that flows: slow dark rafts of crust on a bright body
  const LATTICE = Float32Array.from({ length: 4096 }, (_, i) => rnd(i)); // worked out once: the picture asks for it at every dot
  function noise2(x, y) {
    const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), l = i & 63, r = (i + 1) & 63, t = (j & 63) << 6, d = ((j + 1) & 63) << 6;
    return (LATTICE[t | l] * (1 - u) + LATTICE[t | r] * u) * (1 - v) + (LATTICE[d | l] * (1 - u) + LATTICE[d | r] * u) * v;
  }
  // a shape that many meteors, pools and columns share is painted once and kept: painted anew for each, the big shower was too slow
  const KEPT = new Map();
  function kept(g, key, x, y, box, draw) {
    let c = KEPT.get(key);
    if (!c) { if (KEPT.size > 900) KEPT.clear(); c = document.createElement('canvas'); c.width = ev(box[2] - box[0]) + 4; c.height = ev(box[3] - box[1]) + 4; const q = c.getContext('2d'); q.translate(-ev(box[0]), -ev(box[1])); draw(q); KEPT.set(key, c); }
    g.drawImage(c, ev(x) + ev(box[0]), ev(y) + ev(box[1]));
  }
  // any solid shape of magma: inside(x, y) says how deep a point is (0 at the edge, under 0 outside). flow = [dir x, dir y], heat 0..1 = how molten
  function magma(g, box, inside, flow, t, heat) {
    const [x0, y0, x1, y1] = box.map(ev), W = ((x1 - x0) >> 1) + 1, H = ((y1 - y0) >> 1) + 1; if (W < 2 || H < 2 || W > 160 || H > 160) return;
    const d = new Float32Array((W + 4) * (H + 4)), at = (i, j) => d[(j + 2) * (W + 4) + i + 2];
    for (let j = -2; j < H + 2; j++) for (let i = -2; i < W + 2; i++) d[(j + 2) * (W + 4) + i + 2] = inside(x0 + i * 2 + 1, y0 + j * 2 + 1);
    const [fx, fy] = flow;
    for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) {
      const v = at(i, j), X = x0 + i * 2, Y = y0 + j * 2;
      if (v <= 0) {
        if (at(i - 1, j) > 0 || at(i + 1, j) > 0 || at(i, j - 1) > 0 || at(i, j + 1) > 0) { g.fillStyle = MAG.line; g.fillRect(X, Y, 2, 2); }
        else if (v > -7 && (i + j) % 2 === 0) { g.fillStyle = 'rgba(255,110,20,.38)'; g.fillRect(X, Y, 2, 2); } // the glow of it on the air
        continue;
      }
      const x = X - x0 - W, y = Y - y0 - H, u = x * fx + y * fy - t * 30, w = y * fx - x * fy;
      const warp = noise2(u / 13 + 7, w / 13) * 9;
      const n = noise2((u + warp) / 11, (w - warp) / 8) * .7 + noise2((u - warp) / 5 + 9, w / 5) * .3; // high = a raft of crust
      const hot = n - min(v, 9) * .018 - heat * .2; // the depth of the shape shines through
      let c = hot < .1 ? MAG.white : hot < .22 ? MAG.gold : hot < .36 ? MAG.orange : hot < .45 ? MAG.red : hot < .52 ? MAG.crust : MAG.deep;
      const top = at(i, j - 1) <= 0 || at(i, j - 2) <= 0, low = at(i, j + 1) <= 0 || at(i, j + 2) <= 0;
      if (top && (c === MAG.deep || c === MAG.crust)) c = MAG.red; if (low && c !== MAG.deep) c = c === MAG.white || c === MAG.gold ? MAG.orange : MAG.crust;
      g.fillStyle = c; g.fillRect(X, Y, 2, 2);
    }
  }
  // how deep a point is inside a fist of half size s. u = along the way the knuckles point, v = across
  function knuckles(u, v, s, claw) {
    let fist = (1 - (abs(u / (s * .92)) ** 3 + abs(v / s) ** 3) ** (1 / 3)) * s;
    if (claw) { // an open hand, fingers hooked like the jaws of a hound
      fist = s * .6 - hypot(u + s * .2, v);
      for (const [v0, v1, u1] of [[-.4, -1.05, 1], [-.14, -.4, 1.4], [.14, .34, 1.45], [.4, 1.02, .95], [.5, .9, .1]]) {
        const k = max(0, min(1, (u / s + .1) / (u1 + .1))), bow = sin(k * PI) * v1 * .28; // where along the finger
        const du = u - (-.1 + (u1 + .1) * k) * s, dv = v - (v0 + (v1 - v0) * k * claw + bow) * s;
        fist = max(fist, s * (.23 - .15 * k) - hypot(du, dv));
      }
    } else {
      for (let i = -1; i <= 1; i++) fist = max(fist, s * .4 - hypot(u - s * .72, v - i * s * .56)); // three knuckles
      fist = max(fist, s * .36 - hypot(u - s * .1, v - s * .92)); // the thumb
    }
    return fist;
  }
  // the arm from the shoulder to the swollen fist. S, F = shoulder and middle of the fist, a = the way the knuckles point, s = half size of the fist
  function arm(g, sx, sy, fx, fy, a, s, t, heat, claw) {
    const c = cos(a), n = sin(a), bx = fx - c * s * .55, by = fy - n * s * .55, L = hypot(bx - sx, by - sy) || 1, ux = (bx - sx) / L, uy = (by - sy) / L;
    const r0 = 4.5, r1 = max(5, s * .62), beat = floor(t * 14);
    const inside = (x, y) => {
      const dx = x - sx, dy = y - sy, along = max(0, min(L, dx * ux + dy * uy)), k = along / L;
      const tube = r0 + (r1 - r0) * k * k + sin(along * .55 - t * 20) * 1.1 - hypot(dx - ux * along, dy - uy * along);
      const fist = knuckles((x - fx) * c + (y - fy) * n, (y - fy) * c - (x - fx) * n, s, claw);
      const lick = (rnd(floor(x / 4) * 7 + floor(y / 4) * 13 + beat) - .5) * 1.8; // the edge never sits still
      return max(tube, fist) + lick;
    };
    const m = s * 1.5 + 8;
    magma(g, [min(sx - 10, fx - m), min(sy - 10, fy - m), max(sx + 10, fx + m), max(sy + 10, fy + m)], inside, [ux, uy], t, heat);
    // the knuckle grooves
    if (s >= 9 && !claw) for (const i of [-.3, .3]) for (let u = s * .45; u < s * 1.02; u += 2) { g.fillStyle = MAG.line; g.fillRect(ev(fx + c * u - n * s * i), ev(fy + n * u + c * s * i), 2, 2); }
  }
  // drops falling off it, sparks going up, a little smoke
  function drips(g, fx, fy, s, t, seed) {
    for (let i = 0; i < 6; i++) { const q = (t * 2.2 + rnd(i + seed)) % 1, x = fx + (rnd(i + seed + 3) - .5) * s * 1.6, y = fy + s * .6 + q * q * 22; g.fillStyle = MAG.line; g.fillRect(ev(x) - 2, ev(y), 6, q < .6 ? 4 : 2); g.fillStyle = q < .4 ? MAG.gold : MAG.orange; g.fillRect(ev(x), ev(y), 2, q < .6 ? 4 : 2); }
    for (let i = 0; i < 9; i++) { const q = (t * 1.7 + rnd(i + seed + 11)) % 1, x = fx + (rnd(i + seed + 17) - .5) * s * 2.4 + sin(t * 9 + i) * 2, y = fy - s * .4 - q * 30; g.fillStyle = q < .35 ? MAG.white : q < .7 ? MAG.gold : MAG.red; g.fillRect(ev(x), ev(y), 2, q < .3 ? 4 : 2); }
  }
  function smoke(g, x, y, r, a) {
    g.fillStyle = `rgba(48,34,38,${a})`; const R = ev(r);
    for (let j = -R; j < R; j += 2) { const w = ev(Math.sqrt(max(0, R * R - (j + 1) * (j + 1)))); if (w) g.fillRect(ev(x) - w, ev(y) + j, w * 2, 2); }
  }

  // ================= the four hits =================
  // eight drawings each. until = the moment (0 wind-up 1 active 2 recovery 3) · x = how far out the fist is, share of the reach · y = up (-) or down from the shoulder · s = half size of the fist · tilt = turn of the knuckles · heat
  const D = (until, x, y, s, tilt, heat, more) => ({ until, x, y, s, tilt, heat, ...more });
  const PUNCH = [
    D(.35, -.1, 1, 7, 0, .9), D(.68, -.24, 1, 10, 0, .75), D(1, -.3, 0, 12, 0, .55), D(1.3, .75, 0, 15, 0, .5, { trail: 1 }),
    D(1.75, 1, 0, 16, 0, .75), D(2.2, .92, 1, 13, 0, .5), D(2.6, .55, 3, 9, 0, .35), D(3.1, .2, 4, 6, 0, .2),
  ];
  const UPPER = [
    D(.35, -.1, 9, 8, .5, .9), D(.68, -.26, 14, 11, .8, .7), D(1, -.18, 17, 14, .55, .5), D(1.3, .7, 2, 17, -.35, .55, { trail: 1 }),
    D(1.75, .86, -20, 18, -1.05, .8), D(2.2, .7, -28, 15, -1.3, .5), D(2.6, .42, -14, 10, -.8, .35), D(3.1, .16, 0, 6, -.2, .2),
  ];
  const SLAM = [
    D(.3, -.2, -12, 10, -1.6, 1), D(.58, -.34, -30, 17, -1.9, .85), D(.86, -.2, -40, 23, -1.7, .6), D(1, .18, -46, 25, -1, .5, { trail: 1 }),
    D(1.4, .86, 8, 27, 1.25, .9), D(2.1, .86, 10, 25, 1.35, .55), D(2.6, .72, 8, 17, 1, .35), D(3.1, .25, 5, 8, .3, .2),
  ];
  // the right click: the hand opens and cocks far back, shoots in, stays inside while it swells, comes out
  const HAND = [
    D(.3, -.05, 0, 9, 0, .95, { claw: .5 }), D(.65, -.3, -2, 13, -.2, .7, { claw: .9 }), D(1, -.4, -3, 15, -.2, .45, { claw: 1 }), D(1.35, .62, 0, 15, 0, .6, { claw: .9, trail: 1 }),
    D(1.7, 1, 0, 15, 0, .9, { claw: .5 }), D(2.45, 1, 0, 14, 0, 1, { claw: .3 }), D(2.75, .65, 3, 10, 0, .4, { claw: .6 }), D(3.1, .2, 4, 6, 0, .2),
  ];
  // Z: the hand goes molten, comes down on the earth and stays there while the magma runs off
  const TOUCH = [
    D(.3, .2, -8, 7, -.5, .9), D(.6, .28, -10, 9, -.2, 1), D(.85, .36, 10, 7, 1.3, .9), D(1, .42, 21, 6, 1.5, .8),
    D(1.5, .42, 22, 7, 1.55, 1), D(2.4, .42, 22, 7, 1.55, .9), D(2.7, .32, 14, 6, 1.3, .5), D(3.1, .2, 6, 6, .4, .2),
  ];
  // X: the fist swells behind them, then one straight punch with the whole body
  const KAZAN = [
    D(.3, -.14, -1, 13, 0, .9, { build: .25 }), D(.62, -.34, -4, 23, 0, .75, { build: .55, haki: 1 }), D(.86, -.5, -7, 32, 0, .55, { build: .8, haki: 1 }), D(1, -.56, -8, 38, 0, .4, { build: 1, haki: 1 }),
    D(1.5, .5, -6, 36, 0, .7, { trail: 1, haki: 1 }), D(2.45, .9, -5, 34, 0, .9, { haki: 1 }), D(2.75, .55, 0, 18, 0, .45, { haki: 1 }), D(3.1, .2, 4, 6, 0, .2),
  ];
  // C: both fists full of lava, gathered low, swung up over the head and thrown
  const CAST_UP = [
    D(.3, .3, 8, 7, 0, .9, { two: 1, orb: 6 }), D(.65, .22, -6, 7, -1, .9, { two: 1, orb: 12 }), D(1, .02, -32, 8, -1.5, .6, { two: 1, orb: 19 }), D(1.3, .12, -40, 9, -1.5, 1, { two: 1 }),
    D(2.3, .1, -36, 8, -1.5, .8, { two: 1 }), D(2.6, .2, -18, 7, -1, .5, { two: 1 }), D(2.85, .26, -2, 6, -.4, .35, { two: 1 }), D(3.1, .2, 6, 5, .3, .2),
  ];
  // awakened Z: the fist is raised high and swells, then goes into the ground up to the wrist
  const RAISE = [
    D(.3, -.05, -20, 10, -1.5, 1), D(.6, -.16, -36, 17, -1.7, .85), D(.88, -.08, -46, 23, -1.6, .6), D(1, .18, -38, 24, -.6, .5, { trail: 1 }),
    D(1.4, .42, 20, 21, 1.5, 1), D(2.3, .42, 21, 20, 1.5, .85), D(2.7, .34, 13, 13, 1.2, .5), D(3.1, .2, 6, 6, .4, .2),
  ];
  const LIST = { 'cast:magusplit': [RAISE, 'r'], 'cast:maguvolcano': [CAST_UP, 'r'], 'cast:magudaikazan': [RAISE, 'r'], 'cast:magurain': [CAST_UP, 'r'], 'cast:maguimpact': [KAZAN, 'r'], 'cast:magufunka': [TOUCH, 'r'], 'cast:magumeigo': [HAND, 'r'], 'cast:magujab': [PUNCH, 'r'], 'cast:maguleft': [PUNCH, 'l'], 'cast:maguupper': [UPPER, 'r'], 'cast:maguslam': [SLAM, 'r'] };
  const moment = (p, m) => (p.t < m.wu ? p.t / m.wu : p.t < m.wu + m.act ? 1 + (p.t - m.wu) / m.act : min(3, 2 + (p.t - m.wu - m.act) / m.rec));

  // what is held goes to the end of the fist, pointed the way of the blow. cells = [x, y, colour], hx, hy = the hand they were painted in
  function carried(g, cells, hx, hy, ex, ey, a) {
    if (!cells.length) return;
    let far = 0, base = 0; const at = new Map();
    for (const [x, y, col] of cells) { const dx = x + 1 - hx, dy = y + 1 - hy, d = hypot(dx, dy); if (d > far) { far = d; base = atan2(dy, dx); } at.set(round(dx / 2) * 4096 + round(dy / 2), col); }
    const turn = a - base, c = cos(turn), s = sin(turn), R = ceil(far / 2) + 1, out = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = i * 2, y = j * 2, col = at.get(round((x * c + y * s) / 2) * 4096 + round((y * c - x * s) / 2)); if (col) out.push([ev(ex + x - 1), ev(ey + y - 1), col]); }
    g.fillStyle = '#08060a'; for (const [x, y] of out) { g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); }
    for (const [x, y, col] of out) { g.fillStyle = col; g.fillRect(x, y, 2, 2); }
  }
  const emptyHanded = (s) => { const w = s.look && s.look.wear; return { ...s, weapon: 'unarmed', stow: null, look: w ? { ...s.look, wear: w.map((v, i) => (i < 3 ? 0 : v)) } : s.look }; };

  const TIPS = new WeakMap(); // where each pirate's fist was last drawn: the burst of the blow starts there
  function body(ctx, p, look, o, fx, clip, now, S, W) {
    const m = p.move; if (p.state !== 'attack' || !m || !mine(clip) || p.swim || p.gear) return false;
    m.jetBlow = 1; // no drawn swoosh of the weapon over this arm, for a friend either
    const [list, side] = LIST[clip], u = moment(p, m), k = list.findIndex((q) => u < q.until), n = k < 0 ? list.length - 1 : k, d = list[n];
    const hand = clip === 'cast:magumeigo', x = m.x || [];
    // the hand goes where they are
    const reach = hand ? (x[3] ? max(16, min(46, hypot(x[1], x[2]) - 12)) : LUNGE.arm) : x[0] || 46, face = p.face, c = cos(face), s = sin(face), X = ev(p.x), Y = ev(p.y), C = window.CHUNK;
    const holds = look.weapon !== 'unarmed' && look.weapon !== 'knuckles', pulled = { ...o, pull: list === CAST_UP ? { R: 1, L: 1 } : { [side.toUpperCase()]: 1 } }; // pull = chunk.js leaves this arm out: it is drawn here
    const toScreen = (R, x, y) => [X + ((R.flip ? 48 - x : x) - 24) * R.big, Y + (y - 61) * R.big];
    let held = [], grip = null;
    if (holds && C) { const R = window.PX.paint(look, pulled), L = C.last; if (L) { const dual = /katana2|katana3|daggers/.test(look.weapon), near = (q) => !dual || !L.l || hypot(q[0] - L.r[0], q[1] - L.r[1]) <= hypot(q[0] - L.l[0], q[1] - L.l[1]) + 2; grip = toScreen(R, L.r[0], L.r[1]); held = L.held.filter(near).map(([x, y, col]) => { const [hx, hy] = toScreen(R, R.flip ? x + 2 : x, y); return [hx, hy, col]; }); } }
    const R = window.PX.paint(holds ? emptyHanded(look) : look, pulled), sh = C && C.last ? C.last[side] : R.hand[side], [sx, sy] = toScreen(R, sh[0], sh[1]);
    const ex = sx + c * d.x * reach, ey = sy + s * d.x * reach * .9 + d.y;
    // the knuckles lead: tilt turns them down toward the ground (+) or up to the sky (-), whichever side the pirate faces
    const a = atan2(s * cos(d.tilt) + sin(d.tilt), c * cos(d.tilt));
    TIPS.set(p, { x: ex + cos(a) * d.s, y: ey + sin(a) * d.s, a });
    const behind = ey < sy - 14 && s < .3 ? d.x < 0 : s < -.3;
    const t = now / 1000;
    const pirate = () => { if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 }); };
    const limb = () => {
      const was = ctx.globalAlpha; if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
      if (d.trail) { const q = list[n - 1], qx = sx + c * q.x * reach, qy = sy + s * q.x * reach * .9 + q.y; // fire left along the way it came
        for (let i = 0; i < 40; i++) { const v = rnd(i + 3), side_ = (rnd(i + 41) - .5) * d.s * 1.8, x = qx + (ex - qx) * v + side_ * -sin(a), y = qy + (ey - qy) * v + side_ * cos(a); for (let j = 0; j < 5 - (i % 3); j++) { ctx.fillStyle = [MAG.white, MAG.gold, MAG.orange, MAG.red, MAG.deep][j]; ctx.fillRect(ev(x - cos(a) * j * 4), ev(y - sin(a) * j * 4), 2 + (j < 2 ? 2 : 0), 2); } } }
      if (d.build) charge(ctx, X, Y, ex, ey, d.build, t);
      if (d.two) { const q = C && C.last ? C.last.l : R.hand.l, [lx, ly] = q ? toScreen(R, q[0], q[1]) : [sx, sy]; arm(ctx, lx, ly, ex - c * 14, ey - s * 8 + 1, a, d.s, t, d.heat); }
      arm(ctx, sx, sy, ex, ey, a, d.s, t, d.heat, d.claw);
      if (d.haki) { haki(ctx, ex, ey, a, d.s, t); for (let i = 0; i < 4; i++) spite(ctx, ex, ey, rnd(i + floor(t * 12)) * PI * 2, d.s * .7, d.s * 1.2 + 16, i * 9, floor(t * 24)); }
      if (d.orb) ball(ctx, ev(p.x + c * d.x * 20), ey - d.orb * .7, d.orb, t, 3, 0, 0, 0, .45);
      drips(ctx, ex, ey, d.s, t, n);
      if ((hand || clip === 'cast:magurain' || clip === 'cast:maguvolcano' || clip === 'cast:magudaikazan') && u < 1) for (let i = 0; i < 16; i++) { const q = (t * 3 + rnd(i + 2)) % 1, b = rnd(i + 8) * PI * 2, rr = (1 - q) * 40 + 6; ctx.fillStyle = q < .4 ? MAG.red : q < .75 ? MAG.orange : MAG.white; ctx.fillRect(ev(ex + cos(b) * rr), ev(ey + sin(b) * rr * .8), q > .6 ? 4 : 2, q > .6 ? 4 : 2); } // the heat drawn in
      if (holds && grip) carried(ctx, held, grip[0], grip[1], ex + cos(a) * d.s, ey + sin(a) * d.s, a);
      ctx.globalAlpha = was;
    };
    if (behind) { limb(); pirate(); } else { pirate(); limb(); }
    return true;
  }

  // ================= what a blow leaves: the burst, and after the slam a pool of magma on the ground =================
  const BURSTS = [], SEEN = new WeakMap();
  // the lunge: up to them, never through a wall
  function tick(p, dt, W) {
    waking(p, dt); if (p.maguCd > 0) p.maguCd -= dt; if (p.maguHole && p.maguHole.t > 0) p.maguHole.t -= dt;
    const m = p.move; if (p.state !== 'attack' || !m) return;
    if (m.clip === 'cast:maguimpact') {
      const q = BLOWS.find((b) => b.mine && b.boom < 0); if (!q) return;
      const step = min(BLOW.dash * dt, q.dist - (m.gone || 0)), x = p.x + cos(p.face) * step, y = p.y + sin(p.face) * step;
      p.invuln = max(p.invuln, .05);
      if (step > 0 && W.walkable(x, y) && W.clear(p.x, p.y, x, y)) { p.x = x; p.y = y; m.gone = (m.gone || 0) + step; }
      return;
    }
    if (m.clip !== 'cast:magumeigo') return;
    if (m.foe && m.foe.alive && !m.x[3]) { m.x[1] = m.foe.x - p.x; m.x[2] = m.foe.y - p.y; }
    if (p.t < m.wu - .03 || p.t > m.wu + m.act || m.x[3]) return;
    const c = cos(p.face), s = sin(p.face); let step = min(LUNGE.speed * dt, LUNGE.far - (m.gone || 0));
    if (m.foe) step = min(step, max(0, (m.foe.x - p.x) * c + (m.foe.y - p.y) * s - LUNGE.short));
    const x = p.x + c * step, y = p.y + s * step;
    if (step > 0 && W.walkable(x, y) && W.clear(p.x, p.y, x, y)) { p.x = x; p.y = y; m.gone = (m.gone || 0) + step; }
  }
  // inside them: the light builds, and then it goes off and out of their back
  function inside(W, p, m) {
    const x = p.x + m.x[1], y = p.y + m.x[2] - 22;
    BURSTS.push({ x, y, a: atan2(m.x[2], m.x[1]), t: 0, kind: 3, seed: abs(round(x * 7 + y * 3)) % 97, floor: p.y + m.x[2] });
    BURSTS.push({ x, y, a: atan2(m.x[2], m.x[1]), t: -BURST.wait, kind: 4, seed: abs(round(x * 5 + y)) % 97, floor: p.y + m.x[2], near: p === W.player || hypot(x - W.player.x, y - W.player.y) < 340, own: p === W.player });
  }
  // ---------- Z ----------
  function cast(F, m, c, mine_, W) {
    if (m.cast === 'maguimpact') return loose(c, m, mine_, W);
    if (m.cast === 'magurain') return hurl(c, m, mine_, W);
    if (m.cast === 'magusplit') return split(c, m, mine_, W);
    if (m.cast === 'maguvolcano') return erupt5(c, m, mine_, W);
    if (m.cast === 'magudaikazan') return cataclysm(c, m, mine_, W);
    if (m.cast !== 'magufunka') return false;
    const near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 420, x = c.x + cos(c.a) * 17, y = c.y + sin(c.a) * 10 + 1;
    const reach = W.targets().filter((e) => hypot(e.x - c.x, e.y - c.y) < FUNKA.seek + e.r), foes = reach.filter((e) => e.kind !== 'dummy'); // a training dummy only when there is nobody else
    const list = (foes.length ? foes : reach).sort((a, b) => hypot(a.x - c.x, a.y - c.y) - hypot(b.x - c.x, b.y - c.y)).slice(0, FUNKA.most);
    const hit = new Set();
    // one seam of magma for each of them; with nobody about, one runs straight ahead
    for (const [i, e] of (list.length ? list : [null]).entries())
      VEINS.push({ x, y, e, tx: e ? e.x : c.x + cos(c.a) * FUNKA.ahead, ty: e ? e.y : c.y + sin(c.a) * FUNKA.ahead, path: [[x, y]], t: -i * .06, warn: -1, up: -1, dead: 0, m, mine: mine_, near, hit, seed: abs(round(c.x * 3 + c.y + i * 37)) % 97 });
    BURSTS.push({ x, y, a: c.a, t: 0, kind: 5, seed: abs(round(x + y)) % 97 });
    if (near) { W.noise(.9, .2, 200); W.tone(44, .9, 'sawtooth', .16, 12); W.noise(.3, .1, 2400); if (mine_) { W.shake(7); W.freeze(.05); } }
    return true;
  }
  // ---------- X ----------
  function loose(c, m, mine_, W) {
    const near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 460, co = cos(c.a), si = sin(c.a);
    // whoever stands most nearly in front, within a dash
    let T = null, best = 1e9;
    for (const e of W.targets()) { const along = (e.x - c.x) * co + (e.y - c.y) * si, off = abs((e.y - c.y) * co - (e.x - c.x) * si); if (along < -e.r || along > BLOW.far + BLOW.short + e.r || off > 30 + e.r) continue; const v = along + off + (e.kind === 'dummy' ? 500 : 0); if (v < best) { best = v; T = e; } }
    const dist = T ? max(0, min(BLOW.far, (T.x - c.x) * co + (T.y - c.y) * si - BLOW.short)) : BLOW.idle;
    BLOWS.push({ x: c.x, y: c.y, a: c.a, t: 0, dist, T: max(.05, dist / BLOW.dash), m, mine: mine_, near, boom: -1, seed: abs(round(c.x * 3 + c.y)) % 97 });
    if (mine_ && W.player.move) W.player.move.x = [40]; // how far out the fist goes
    if (near) { W.noise(.3, .2, 1400); W.tone(180, .2, 'sawtooth', .12, 260); }
    return true;
  }
  function blows(W, dt) {
    for (let i = BLOWS.length - 1; i >= 0; i--) {
      const q = BLOWS[i], co = cos(q.a), si = sin(q.a); q.t += dt;
      if (q.boom >= 0) {
        const was = q.boom; if ((q.boom += dt) > 2.2) BLOWS.splice(i, 1);
        if (q.near) { // each geyser thumps, and the volcano at the end booms
          for (let k = 0; k < 4; k++) { const at = .39 + k * .09; if (was < at && q.boom >= at) { W.noise(.25, .14, 500 + k * 120); W.tone(70 + k * 8, .22, 'sine', .14, -30); if (q.mine) W.shake(7); } }
          if (was < .79 && q.boom >= .79) { W.noise(1.2, .34, 240); W.tone(36, 1, 'sine', .3, -16); if (q.mine) W.shake(18); }
        }
        continue;
      }
      if (q.t < q.T) continue;
      const p = q.mine ? W.player : null; if (p && p.state === 'dead') { BLOWS.splice(i, 1); continue; }
      q.boom = 0; q.sx = q.x; q.sy = q.y; q.x = p ? p.x : q.x + co * q.dist; q.y = p ? p.y : q.y + si * q.dist;
      q.hx = q.x + co * 24; q.hy = q.y + si * 24; // where the fist lands
      if (q.near) { W.noise(1.3, .36, 260); W.noise(.5, .2, 3000); W.tone(40, 1.1, 'sine', .32, -18); W.tone(150, .4, 'square', .11, -110); W.tone(900, .25, 'sawtooth', .06, -700); if (q.mine) { W.shake(20); W.freeze(.08); } }
      if (q.mine) for (const e of W.targets()) {
        const along = (e.x - q.hx) * co + (e.y - q.hy) * si, off = abs((e.y - q.hy) * co - (e.x - q.hx) * si);
        if (along < -26 - e.r || along > BLOW.len + e.r || off > BLOW.half + max(0, along) * BLOW.fan + e.r) continue;
        W.damage(e, { ...q.m, knock: 240, st: BLOW.st }, q.a);
      }
    }
  }
  // jagged black and red sparks
  function bolt(g, x, y, a, from, to, seed, beat) {
    let px = x + cos(a) * from, py = y + sin(a) * from * .8;
    for (let k = 1; k <= 5; k++) {
      const r = from + (to - from) * k / 5, o = (rnd(seed + k * 7 + beat) - .5) * 24, nx = x + cos(a) * r - sin(a) * o, ny = y + (sin(a) * r + cos(a) * o) * .8, n = ceil(hypot(nx - px, ny - py) / 2);
      for (let j = 0; j <= n; j++) { const X = ev(px + (nx - px) * j / n), Y = ev(py + (ny - py) * j / n); g.fillStyle = k < 4 ? '#2e0703' : MAG.deep; g.fillRect(X, Y + 2, 2, 2); g.fillStyle = k < 2 ? MAG.white : k < 4 ? MAG.gold : MAG.red; g.fillRect(X, Y, 2, 2); }
      px = nx; py = ny;
    }
  }
  // while it charges: the light drawn in to the fist, the ground breaking underfoot
  function charge(g, x, y, fx, fy, k, t) {
    for (let i = 0; i < 26; i++) { const q = (t * 2.6 + rnd(i)) % 1, b = rnd(i + 30) * PI * 2, r = (1 - q) * 70 + 8, L = 4 + q * 12; g.fillStyle = q < .5 ? MAG.red : q < .8 ? MAG.orange : MAG.white; for (let d = 0; d < L; d += 2) g.fillRect(ev(fx + cos(b) * (r + d)), ev(fy + sin(b) * (r + d) * .8), 2, 2); }
    ring(g, x, y, 34 * (1 - (t * 3) % 1) + 8, MAG.red, .45, 1); ring(g, x, y, 14 + k * 30, MAG.gold, .45, 0);
    for (let i = 0; i < 12; i++) { const q = (t * 1.1 + rnd(i + 70)) % 1, rx = x + (rnd(i + 71) - .5) * 90, ry = y + (rnd(i + 72) - .5) * 24 - q * 70 * k, r = 2 + rnd(i + 73) * 4 * (1 - q); g.fillStyle = MAG.line; g.fillRect(ev(rx - r), ev(ry - r), ev(r * 2) + 2, ev(r * 2) + 2); g.fillStyle = q < .5 ? MAG.orange : MAG.crust; g.fillRect(ev(rx - r) + 2, ev(ry - r) + 2, ev(r * 2) - 2, ev(r * 2) - 2); }
    for (const [dx, i] of [[-24, 0], [22, 1], [-10, 2], [12, 3]]) column(g, x + dx, y + (i % 2 ? 3 : -3), (18 + 34 * k) * (.6 + .4 * sin(t * 17 + i * 2)) * min(1, k * 2), 4 + k * 3, t, i * 9);
    for (let i = 0; i < 6; i++) bolt(g, x, y, i / 6 * PI * 2 + .4, 16, 22 + k * 24, i * 11, floor(t * 14));
    if (k > .55) for (let i = 0; i < 2; i++) bolt(g, fx, fy, rnd(i + floor(t * 12)) * PI * 2, 24, 44, i * 5, floor(t * 20));
  }
  // a column of lava standing up out of the ground
  function column(g, x, y, h, w, t, seed) {
    if (h < 6 || w < 2) return;
    magma(g, [x - w - 14, y - h - 14, x + w + 14, y + 8], (px, py) => { const up = (y - py) / h; if (up < -.05 || up > 1.12) return -9; return w * (1.2 - up * .7) + sin(py * .17 - t * 30 + seed) * w * .14 + (rnd(floor(px / 5) * 3 + floor(py / 7) * 7 + floor(t * 18) + seed) - .5) * 7 - abs(px - x); }, [0, -1], t * 5 + seed, .8);
  }
  // after the fist has gone through: the crack it left goes off, one geyser after another, and a volcano at the far end
  function after(g, q) {
    const u = q.boom - .07, co = cos(q.a), si = sin(q.a);
    for (let i = 0; i < 4; i++) {
      const v = u - .32 - i * .09; if (v <= 0 || v > .5) continue;
      const x = q.hx + co * (26 + i * 44), y = q.hy + si * (26 + i * 44), h = (56 + i * 14) * min(1, v / .08) * (1 - max(0, v - .22) / .28);
      column(g, x, y, h, 11 + i * 2, v, q.seed + i);
      if (v < .1) star(g, x, y - 6, 30, v);
      if (v < .25) ring(g, x, y, 8 + v * 170, v < .09 ? MAG.gold : MAG.red, .45, v > .16 ? 1 : 0);
      blobs(g, { x, y: y - h * .7, a: -PI / 2, t: v - .04, kind: 2, seed: q.seed + i * 5 }, 8, 120, 200, PI);
    }
    const v = u - .72; if (v <= 0 || v > 1) return;
    const x = q.hx + co * BLOW.len, y = q.hy + si * BLOW.len, rise = min(1, v / .14), fade = 1 - max(0, v - .4) / .6, h = 150 * rise * fade;
    column(g, x, y, h, 34 * fade, v, q.seed);
    if (v < .12) star(g, x, y - 20, 110, v);
    for (let i = 0; i < 3; i++) { const w = v - i * .08; if (w > 0 && w < .35) ring(g, x, y, 24 + w * 330, w < .1 ? MAG.white : w < .2 ? MAG.gold : MAG.red, .45, w > .22 ? 1 : 0); }
    for (let i = 0; i < 9; i++) { const k = (v - .25 - i * .03) / .7; if (k <= 0 || k >= 1) continue; smoke(g, x + (rnd(i + q.seed) - .5) * 90 * (.4 + k), y - 40 - k * 80 - rnd(i) * 30, 13 * (.6 + k), .4 * (1 - k)); }
  }
  // armament on the fist: black and hard, the magma still showing through its cracks
  function haki(g, x, y, a, s, t) {
    if (s < 8) return; const c = cos(a), n = sin(a), S = max(8, round(s / 4) * 4) * .84, f = floor(t * 10) % 4, dx = round(c * 8) / 8, dy = round(n * 8) / 8, R = S * 1.5 + 4, box = [-R, -R, R, R];
    kept(g, `h${S},${dx},${dy},${f}`, x, y, box, (q) => {
      for (let j = ev(-R); j < R; j += 2) for (let i = ev(-R); i < R; i += 2) {
        const u = (i + 1) * dx + (j + 1) * dy, v = (j + 1) * dx - (i + 1) * dy, d = knuckles(u, v, S); if (d <= 0) continue;
        const crack = abs(noise2(u / 9 - f * .5, v / 9 + 3) - .5), groove = u > S * .42 && (abs(v - S * .3) < 1.5 || abs(v + S * .3) < 1.5);
        q.fillStyle = groove || d < 2.2 ? '#050003' : crack < .022 ? MAG.gold : crack < .055 ? MAG.red : v < -S * .45 && d > 3 ? '#4a2440' : d > S * .45 ? '#120610' : '#24101e';
        q.fillRect(i, j, 2, 2);
      }
    });
  }
  // the crimson lightning of it
  function spite(g, x, y, a, from, to, seed, beat) {
    let px = x + cos(a) * from, py = y + sin(a) * from;
    for (let k = 1; k <= 6; k++) {
      const r = from + (to - from) * k / 6, o = (rnd(seed + k * 7 + beat) - .5) * 26, nx = x + cos(a) * r - sin(a) * o, ny = y + sin(a) * r + cos(a) * o, n = ceil(hypot(nx - px, ny - py) / 2);
      for (let j = 0; j <= n; j++) { const X = ev(px + (nx - px) * j / n), Y = ev(py + (ny - py) * j / n); g.fillStyle = '#12000a'; g.fillRect(X, Y - 2, 2, 6); g.fillStyle = k < 3 && j % 3 === 0 ? '#ffd0d8' : '#ff1c3c'; g.fillRect(X, Y, 2, 2); }
      px = nx; py = ny;
    }
  }
  // the sky goes red and dark around the blast, so that the fire of it stands out
  function gloom(g, q, W) {
    const t = q.boom, a = t < .07 ? 0 : min(1, (t - .07) / .06, max(0, (1.5 - t) / .4)); if (a <= 0 || !q.near) return; const [cx, cy] = W.camera();
    g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${255 - round(a * 96)},${255 - round(a * 172)},${255 - round(a * 160)})`; g.fillRect(ev(cx) - 40, ev(cy) - 40, 1360, 800); g.restore();
  }
  // the view draws back for it, so that the whole of the blast is seen
  function zoom(Z, W) {
    let v = 1; for (const q of ISLES) if (q.near && q.dawn) v = max(v, 1 + (CAT.view - 1) * smooth01(q.t / .7) * smooth01((CAT.end - q.t) / .9)); for (const q of FIELDS) if (q.near) { const k = max(0, min(1, (q.t - .05) / .45, (3.6 - q.t) / .5)); v = max(v, 1 + .9 * k * k * (3 - 2 * k)); } for (const q of SPLITS) if (q.near) { const k = max(0, min(1, (q.t - .1) / .4, (2.9 - q.t) / .5)); v = max(v, 1 + .28 * k * k * (3 - 2 * k)); } for (const q of BLOWS) if (q.near && q.boom >= 0) { const k = max(0, min(1, (q.boom - .05) / .16, (1.9 - q.boom) / .5)); v = max(v, 1 + .4 * k * k * (3 - 2 * k)); }
    Z.v = max(Z.v, round(v * 32) / 32);
  }
  // the blow itself, drawn over everything
  function smash(g, q, W) {
    const t = q.boom, co = cos(q.a), si = sin(q.a);
    if (t < 0) { // the dash: a comet of magma behind the pirate
      if (q.mine || q.near) { const p = q.mine ? W.player : { x: q.x + co * q.dist * min(1, q.t / q.T), y: q.y + si * q.dist * min(1, q.t / q.T) }; ball(g, p.x, p.y - 22, 11, q.t, q.seed, co, si, min(110, q.t * BLOW.dash), .5); }
      return;
    }
    const hx = q.hx, hy = q.hy - 22;
    if (t < .07 && q.near) { // two frames of impact: everything black and white, then everything fire
      const [cx, cy] = W.camera(), first = t < .035;
      g.fillStyle = first ? 'rgba(12,0,0,.9)' : 'rgba(255,96,12,.82)'; g.fillRect(ev(cx) - 40, ev(cy) - 40, 1360, 800);
      for (let i = 0; i < 34; i++) { const b = i / 34 * PI * 2 + rnd(i) * .2, r = 36 + rnd(i + 5) * 60; g.fillStyle = first ? '#fff' : '#1a0303'; for (let d = r; d < 640; d += 2) { const w = 2 + floor((d - r) / 90) * 2; g.fillRect(ev(hx + cos(b) * d) - w / 2, ev(hy + sin(b) * d) - w / 2, w, w); } }
      star(g, hx, hy, 74, t);
      return;
    }
    const u = t - .07;
    if (u < .62) { // the eruption out of their back: a cone of magma, then torn apart from the inside
      const L = BLOW.len * min(1, .3 + u / .11), thin = max(0, u - .2) * 150, die = max(0, u - .2) * 55;
      const ex = hx + co * L, ey = hy + si * L, px_ = abs(co) * 26 + abs(si) * 92, py_ = abs(si) * 26 + abs(co) * 92;
      magma(g, [min(hx, ex) - px_, min(hy, ey) - py_, max(hx, ex) + px_, max(hy, ey) + py_], (px, py) => {
        const along = (px - hx) * co + (py - hy) * si, off = (py - hy) * co - (px - hx) * si; if (along < -18 || along > L + 16) return -9;
        const k = max(0, along) / L, w = 20 + k * 64 + sin(along * .09 - u * 34) * 8;
        const d = min(w - abs(off), L + 12 - along - abs(off) * .5, along + 18) + (rnd(floor((along - u * 420) / 9) * 7 + floor(off / 7) * 13 + q.seed) - .5) * (7 + k * 12) - die;
        return min(d, hypot(off * 1.5, max(0, along - L * .75)) - thin + (rnd(floor(px / 8) * 3 + floor(py / 8) * 5) - .5) * 10);
      }, [co, si], u * 9 + q.seed, max(.1, .9 - u * 1.4));
    }
    // a fist of magma three men tall at the head of it
    if (u < .46) { const k = u / .46, F = 40 + 150 * min(1, u / .18); arm(g, hx + co * max(0, F - 80), hy + si * max(0, F - 80), hx + co * F, hy + si * F, q.a, 56 * min(1, .6 + u * 4) * (1 - max(0, k - .75) * 2), u * 3, .8 - k * .5);
      const S = 56 * min(1, .6 + u * 4) * (1 - max(0, k - .75) * 2), X = hx + co * F, Y = hy + si * F; haki(g, X, Y, q.a, S, u);
      for (let i = 0; i < 6; i++) spite(g, X, Y, i / 6 * PI * 2 + rnd(i + floor(u * 20)), S * .7, S * 1.25 + rnd(i + 3 + floor(u * 20)) * 30, i * 17 + q.seed, floor(u * 30)); }
    // hoops of fire blown off along the way
    for (let i = 0; i < 4; i++) { const v = u - i * .035; if (v <= 0 || v > .3) continue; const d = 14 + i * 46, x = hx + co * d, y = hy + si * d, r = (24 + i * 10) * (.5 + v * 3.4), n = round(r * 1.8); g.fillStyle = v < .08 ? MAG.white : v < .16 ? MAG.gold : MAG.red; for (let k = 0; k < n; k++) { if (v > .2 && k % 3 === 0) continue; const b = k / n * PI * 2, a0 = cos(b) * r * .34, a1 = sin(b) * r; g.fillRect(ev(x + co * a0 - si * a1), ev(y + si * a0 + co * a1), 4, 4); } }
    if (u < .14) star(g, hx, hy, 96, u);
    if (u < .3) for (let i = 0; i < 7; i++) bolt(g, hx, hy, q.a + (i - 3) * .85, 22 + u * 150, 62 + u * 190 + rnd(i + q.seed) * 40, i * 13 + q.seed, floor(u * 24));
    blobs(g, { x: hx + co * 40, y: hy + si * 40, a: q.a, t: u - .04, kind: 0, seed: q.seed }, 44, 420, 190, 1);
    for (let i = 0; i < 16; i++) { const k = (u - .18 - i * .02) / 1.1; if (k <= 0 || k >= 1) continue; const d = 12 + i * 11; smoke(g, hx + co * d + (rnd(i + q.seed) - .5) * 40, hy + si * d - k * 46 + (rnd(i + 9) - .5) * 24, 10 * (.6 + k), .42 * (1 - k)); }
  }
  // the ground split and molten along the way it went
  function scar(g, q) {
    if (q.boom < .08) return; const t = q.boom - .08, co = cos(q.a), si = sin(q.a), grow = min(1, t / .1), cold = min(1, max(0, (t - 1) / .7));
    g.save(); g.globalAlpha *= 1 - max(0, (t - 1.6) / .4);
    for (let i = 0; i < 9; i++) { let a = i / 9 * PI * 2 + rnd(i + q.seed) * .5, x = q.hx, y = q.hy; const L = (40 + rnd(i + 4 + q.seed) * 70) * (cos(a - q.a) > .5 ? 1.7 : 1) * grow;
      for (let d = 0; d < L; d += 2) { if (d % 14 === 0) a += (rnd(d + i * 7 + q.seed) - .5) * 1.2; x += cos(a) * 2; y += sin(a) * 1.3; const w = d < L * .35 ? 4 : 2; g.fillStyle = MAG.line; g.fillRect(ev(x), ev(y), w, w + 2); if (w > 2) { g.fillStyle = cold > .5 || d > L * .55 ? MAG.deep : d < L * .25 && t < .6 ? MAG.gold : MAG.red; g.fillRect(ev(x), ev(y) + 2, 4, 2); } } }
    g.restore();
    for (let i = 4; i >= 0; i--) pool(g, { x: q.hx + co * (12 + i * 36), y: q.hy + si * (12 + i * 36), t: max(0, t - i * .03) + .1, seed: q.seed + i * 7 }, .75 + i * .11);
  }
  // ---------- C ----------
  function hurl(c, m, mine_, W) {
    const near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 460;
    const reach = W.targets().filter((e) => hypot(e.x - c.x, e.y - c.y) < RAIN.seek + e.r), foes = reach.filter((e) => e.kind !== 'dummy');
    const lock = mine_ && W.player.lock, T = lock && reach.includes(lock) ? lock : (foes.length ? foes : reach).sort((a, b) => hypot(a.x - c.x, a.y - c.y) - hypot(b.x - c.x, b.y - c.y))[0] || null;
    const cx = T ? T.x : c.x + cos(c.a) * RAIN.ahead, cy = T ? T.y : c.y + sin(c.a) * RAIN.ahead, seed = abs(round(c.x * 3 + c.y)) % 97;
    SHOWERS.push({ x: c.x, y: c.y, cx, cy, t: 0, n: 0, big: 0, drops: [], m, mine: mine_, near, seed, side: cos(c.a) < 0 ? -1 : 1, count: new Map() });
    if (near) { W.noise(.8, .24, 500); W.tone(80, .7, 'sawtooth', .15, 260); W.tone(55, .4, 'sine', .22, -20); if (mine_) { W.shake(9); W.freeze(.08); } }
    return true;
  }
  function showers(W, dt) {
    for (let i = SHOWERS.length - 1; i >= 0; i--) {
      const q = SHOWERS[i]; q.t += dt;
      // the small ones, one after another: every third looks for somebody inside the ring
      while (q.n < RAIN.count && q.t >= RAIN.first + q.n * RAIN.every) {
        const k = q.n++, b = rnd(k * 7 + q.seed) * PI * 2, r = Math.sqrt(rnd(k * 13 + q.seed + 3)) * RAIN.radius;
        let x = q.cx + cos(b) * r, y = q.cy + sin(b) * r * .75;
        if (k % 3 === 0) { const L = W.targets().filter((e) => hypot(e.x - q.cx, e.y - q.cy) < RAIN.radius + e.r); if (L.length) { const e = L[(k / 3) % L.length]; x = e.x; y = e.y; } }
        q.drops.push({ x, y, t: 0, r: k % 9 === 4 ? 26 : 10 + rnd(k + q.seed + 5) * 11, seed: (q.seed + k * 11) % 97 });
        if (q.near && k % 3 === 0) W.tone(520 - rnd(k) * 140, .4, 'sawtooth', .025, -380);
      }
      if (!q.big && q.t >= RAIN.big) { q.big = 1; q.drops.push({ x: q.cx, y: q.cy, t: 0, r: 68, seed: q.seed, last: true }); if (q.near) { W.tone(400, .8, 'sawtooth', .07, -340); W.noise(.8, .1, 1200); } }
      for (let j = q.drops.length - 1; j >= 0; j--) {
        const d = q.drops[j]; if ((d.t += dt) < (d.last ? RAIN.bigFall : RAIN.fall)) continue;
        q.drops.splice(j, 1);
        BURSTS.push({ x: d.x, y: d.y, a: -PI / 2, t: 0, kind: d.last ? 10 : 9, seed: d.seed });
        if (d.last) for (let k = 0; k < 14; k++) { const b = k / (k < 6 ? 6 : 8) * PI * 2 + (k < 6 ? .3 : 0), r = k < 6 ? 110 : 195; BURSTS.push({ x: d.x + cos(b) * r, y: d.y + sin(b) * r * .65, a: -PI / 2, t: k < 6 ? -.18 : -.38, kind: 2, seed: (d.seed + k * 13) % 97 }); }
        if (q.near) {
          if (d.last) { W.noise(1.4, .34, 220); W.noise(.6, .18, 2600); W.tone(38, 1.2, 'sine', .3, -20); W.tone(90, .5, 'square', .09, -60); if (q.mine) { W.shake(34); W.freeze(.14); } }
          else { W.noise(.28, .13, 420 + rnd(d.seed) * 500); W.tone(70 + rnd(d.seed + 1) * 40, .22, 'sine', .11, -30); if (q.mine) W.shake(6); }
        }
        if (q.mine && W.player.state !== 'dead') for (const e of W.targets()) {
          if (hypot(e.x - d.x, e.y - d.y) > (d.last ? RAIN.bigBlast : RAIN.blast) + e.r) continue;
          const had = q.count.get(e) || 0; if (!d.last && had >= RAIN.most) continue; q.count.set(e, had + 1);
          const k = d.last ? RAIN.final : RAIN.share;
          W.damage(e, { ...q.m, atk: q.m.atk * k, stag: q.m.stag * k, knock: d.last ? 160 : 0, st: RAIN.st }, atan2(e.y - d.y, e.x - d.x));
        }
      }
      if (q.big && !q.drops.length && q.t > RAIN.big + RAIN.bigFall + .5) SHOWERS.splice(i, 1);
    }
  }
  // a ball of lava, dark rafts turning on it
  function ball(g, x, y, r, t, seed, dx = 0, dy = 0, long = 0, heat = .35) {
    r = max(2, ev(r)); long = round(long / 16) * 16; dx = round(dx * 10) / 10; dy = round(dy * 10) / 10; heat = round(heat * 10) / 10;
    const f = floor(t * 14) % 6, v = seed % 3, tx = -dx * long, ty = -dy * long, pad = r + 8, box = [min(0, tx) - pad, min(0, ty) - pad, max(0, tx) + pad, max(0, ty) + pad];
    kept(g, `b${r},${long},${dx},${dy},${heat},${f},${v}`, x, y, box, (q) => magma(q, box, (px, py) => {
      let d = r - hypot(px, py);
      if (long) { const u = -px * dx - py * dy, w = py * dx - px * dy; if (u > 0 && u < long) { const k = u / long; d = max(d, r * .85 * (1 - k) - abs(w + sin(u * .12 - f * 2.9 + v) * r * .35 * k) + (rnd(floor(u / 6 - f * 2.1) * 7 + floor(w / 4) * 13 + v) - .5) * (3 + k * r * .7)); } }
      return d + (rnd(floor(px / 4) * 3 + floor(py / 4) * 11 + f + v * 17) - .5) * 2.4;
    }, long ? [dx, dy] : [0, 1], f * .36 + v, heat));
  }
  // the sky turning red while it lasts
  function dusk(g, W) {
    let a = 0; for (const q of SHOWERS) if (q.near) a = max(a, min(1, q.t / .6, max(0, (RAIN.big + RAIN.bigFall + .5 - q.t) / .5)));
    if (a <= 0) return; const [cx, cy] = W.camera(); g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = `rgb(${255 - round(a * 132)},${255 - round(a * 182)},${255 - round(a * 140)})`; g.fillRect(ev(cx) - 40, ev(cy) - 40, 760, 480); g.restore(); // the sky goes dark
    g.fillStyle = `rgba(255,120,30,${a})`; const t = performance.now() / 1000; // cinders drifting down through it
    for (let i = 0; i < 46; i++) { const x = cx + ((rnd(i) * 700 + sin(t * 2 + i) * 9) % 660), y = cy + ((rnd(i + 90) * 400 + t * (30 + rnd(i + 7) * 40)) % 380); g.fillRect(ev(x), ev(y), i % 5 ? 2 : 4, i % 5 ? 2 : 4); }
  }
  function sky(g, q) {
    // the mass going up
    if (q.t < RAIN.rise) { const k = q.t / RAIN.rise, y = q.y - 70 - k * k * 330, r = 20 * (1 - k * .3); ball(g, q.x, y, r, q.t, q.seed, 0, -1, min(90, 20 + k * 200), .55); if (q.t < .14) star(g, q.x, q.y - 64, 44, q.t); if (q.t < .3) ring(g, q.x, q.y, 12 + q.t * 200, q.t < .12 ? MAG.white : MAG.orange, .45, q.t > .2 ? 1 : 0); }
    // it bursts up there, out of sight but for its light
    if (q.t > RAIN.rise && q.t < RAIN.rise + .25) { const k = (q.t - RAIN.rise) / .25; g.fillStyle = `rgba(255,120,20,${round((1 - k) * .5 * 32) / 32})`; g.fillRect(ev(q.cx) - 380, ev(q.cy) - 280, 760, 520); }
    for (const d of q.drops) {
      const T = d.last ? RAIN.bigFall : RAIN.fall, k = d.t / T, high = d.last ? 300 : 250, lean = d.last ? 90 : 100;
      // where it will land: the ground darkens and a ring closes on it
      const R = (d.last ? RAIN.bigBlast * .8 : d.r * 2.6); ring(g, d.x, d.y, R * (1.5 - k * .5), k > .6 ? MAG.gold : MAG.red, .45, floor(d.t * 20) % 2); if (d.last) ring(g, d.x, d.y, R * k, MAG.orange, .45, 0);
      const e = k ** 1.5, x = d.x - q.side * lean * (1 - e), y = d.y - high * (1 - e) - d.r * .6, L = hypot(lean, high);
      ball(g, x, y, d.r, d.t, d.seed, q.side * lean / L, high / L, d.last ? 170 : 30 + d.r * 3, d.last ? .3 : .25);
      for (let i = 0; i < (d.last ? 24 : 5); i++) { const v = (d.t * 3 + rnd(i + d.seed)) % 1, back = v * (d.last ? 170 : 70), off = (rnd(i + d.seed + 9) - .5) * d.r * 2.6; g.fillStyle = v < .3 ? MAG.white : v < .6 ? MAG.gold : MAG.red; g.fillRect(ev(x - q.side * lean / L * back + off), ev(y - high / L * back), v < .5 ? 4 : 2, v < .5 ? 4 : 2); }
    }
  }
  // where a meteor strikes
  function crash(g, B) {
    const t = B.t, big = B.kind === 10;
    if (!big) {
      if (t < .1) star(g, B.x, B.y - 6, 28, t);
      if (t < .24) { ring(g, B.x, B.y, 8 + t * 150, t < .08 ? MAG.white : t < .16 ? MAG.gold : MAG.red, .45, t > .15 ? 1 : 0); const h = 34 * min(1, t / .06) * (1 - max(0, t - .1) / .14), w = 9 * (1 - t / .3); if (h > 6) magma(g, [B.x - w - 12, B.y - h - 12, B.x + w + 12, B.y + 8], (px, py) => { const up = (B.y - py) / h; if (up < -.05 || up > 1.1) return -9; return w * (1.2 - up * .8) - abs(px - B.x) + (rnd(floor(px / 4) * 3 + floor(py / 6) * 7 + floor(t * 20)) - .5) * 4; }, [0, -1], t * 6, .7); }
      blobs(g, { x: B.x, y: B.y, a: -PI / 2, t: t - .02, kind: 2, seed: B.seed }, 9, 120, 160, PI);
      for (let i = 0; i < 3; i++) { const k = (t - .1 - i * .04) / .7; if (k > 0 && k < 1) smoke(g, B.x + (rnd(i + B.seed) - .5) * 20, B.y - k * 30, 6 * (.6 + k), .38 * (1 - k)); }
      return;
    }
    if (t < .7) { // the giant one: a pillar of fire, a dome of it spreading, ring after ring
      const h = 260 * min(1, t / .12) * (1 - max(0, t - .35) / .35), w = 62 * (1 - t / .8);
      if (t < .4) { const R = 40 + t * 320, thin = max(0, t - .1) * 390; magma(g, [B.x - min(R, 156), B.y - min(R, 156) * .7, B.x + min(R, 156), B.y + 14], (px, py) => { if (py > B.y + 10) return -9; const d = hypot(px - B.x, (py - B.y) * 1.5); return min(R - d, d - thin) + (rnd(floor(px / 7) * 5 + floor(py / 7) * 11 + floor(t * 18)) - .5) * 11; }, [0, -1], t * 6, .75 - t); }
      if (h > 8) magma(g, [B.x - w - 16, B.y - h - 16, B.x + w + 16, B.y + 8], (px, py) => { const up = (B.y - py) / h; if (up < -.05 || up > 1.12) return -9; return w * (1.2 - up * .7) + sin(py * .16 + t * 40) * 5 + (rnd(floor(px / 5) * 3 + floor(py / 7) * 7 + floor(t * 20)) - .5) * 7 - abs(px - B.x); }, [0, -1], t * 5, .85);
      for (let i = 0; i < 3; i++) { const u = t - i * .09; if (u > 0 && u < .4) ring(g, B.x, B.y, 30 + u * 560, u < .1 ? MAG.white : u < .2 ? MAG.gold : MAG.red, .45, u > .25 ? 1 : 0); }
    }
    if (t < .22) star(g, B.x, B.y - 30, 190, t);
    blobs(g, B, 70, 450, 340, PI); if (t > .08) blobs(g, { x: B.x, y: B.y, a: B.a, t: t - .08, kind: 2, seed: B.seed + 31 }, 46, 300, 440, PI);
    for (let i = 0; i < 16; i++) { const k = (t - .2 - i * .025) / 1.3; if (k <= 0 || k >= 1) continue; const b = rnd(i + B.seed) * PI * 2; smoke(g, B.x + cos(b) * 70 * (.4 + k), B.y + sin(b) * 30 - k * 70, 14 * (.5 + k), .42 * (1 - k)); }
  }
  function veins(W, dt) {
    for (let i = VEINS.length - 1; i >= 0; i--) {
      const q = VEINS[i]; q.t += dt; if (q.t < 0) continue;
      if (q.up >= 0) { q.up += dt; if (q.up > 1.7) VEINS.splice(i, 1); continue; }
      if (q.warn >= 0) { // the ground swells under them, then the fist
        if ((q.warn += dt) < FUNKA.warn) continue; q.up = 0;
        if (q.near) { W.noise(.7, .24, 320); W.noise(.3, .12, 2800); W.tone(55, .5, 'sine', .22, -28); W.tone(130, .2, 'square', .06, 120); if (q.mine) { W.shake(11); W.freeze(.09); } }
        if (q.mine) for (const e of W.targets()) if (!q.hit.has(e) && hypot(e.x - q.tx, e.y - q.ty) < FUNKA.hit + e.r) { q.hit.add(e); W.damage(e, { ...q.m, st: FUNKA.st }, atan2(e.y - q.y, e.x - q.x)); }
        continue;
      }
      if (q.e && q.e.alive) { q.tx = q.e.x; q.ty = q.e.y; }
      const [hx, hy] = q.path[q.path.length - 1], d = hypot(q.tx - hx, q.ty - hy), step = FUNKA.speed * dt;
      if (d <= step + 2 || q.t > 1.3) { q.path.push([q.tx, q.ty]); q.warn = 0; if (q.near) W.tone(70, .2, 'sawtooth', .1, 90); continue; }
      const a = atan2(q.ty - hy, q.tx - hx) + sin(q.t * 23 + q.seed) * .75 * min(1, d / 60); // it snakes its way there
      q.path.push([hx + cos(a) * step, hy + sin(a) * step]);
    }
  }
  // under the earth nothing is seen: the ground only lights up a little where the magma is passing, and more under their feet
  function glow(g, q) {
    const fade = q.up >= 0 ? 1 - q.up / .35 : 1; if (fade <= 0) return;
    const cells = new Map();
    // one light for every patch of ground, the strongest that reaches it
    const light = (x, y, R, k) => { for (let j = -R * .6; j <= R * .6; j += 4) for (let i = -R; i <= R; i += 4) { const d = hypot(i / R, j / (R * .6)); if (d > 1) continue; const X = round((x + i) / 4), Y = round((y + j) / 4), key = X * 8192 + Y, v = k * (d < .5 ? 1 : .5); if (!(cells.get(key)?.[2] >= v)) cells.set(key, [X * 4, Y * 4, v]); } };
    let along = 0; // from the head of it backwards: the light dies away behind
    for (let i = q.path.length - 1; i > 0 && along < 110; i--) {
      const [ax, ay] = q.path[i], [bx, by] = q.path[i - 1], L = hypot(bx - ax, by - ay);
      for (let d = 0; d < L; d += 6) { const k = 1 - (along + d) / 110; if (k > 0) light(ax + (bx - ax) * d / L, ay + (by - ay) * d / L, 7 + 8 * k, k); }
      along += L;
    }
    const [hx, hy] = q.path[q.path.length - 1], warn = q.warn >= 0 ? min(1, q.warn / FUNKA.warn) : 0;
    light(hx, hy, 17 + warn * 14, 1 + warn * .5);
    const beat = .9 + .1 * sin(q.t * 30);
    const was = g.globalCompositeOperation; g.globalCompositeOperation = 'lighter'; // light added to the ground, so that its grass and stones still show
    for (const [x, y, v] of cells.values()) { g.fillStyle = `rgba(255,${v > .75 ? 70 : 40},0,${round(min(.55, v * .4 * beat) * fade * 16) / 16})`; g.fillRect(x, y, 4, 4); }
    g.globalCompositeOperation = was;
  }
  // the fist out of the ground: it shoots up, stands a moment and sinks back
  function punch(g, q) {
    const t = q.up, x = q.tx, y = q.ty + 2, S = FUNKA.size;
    if (t < .58) {
      const k = t < .07 ? t / .07 : t < .34 ? 1 + .12 * sin(min(1, (t - .07) / .14) * PI) : max(0, 1 - (t - .34) / .24), H = 58 * k, fy = y - H;
      if (H > 3) magma(g, [x - S * 1.8 - 8, fy - S * 1.6 - 8, x + S * 1.8 + 8, y + 8], (px, py) => {
        if (py > y + 3) return -9;
        const rise = max(0, min(1, (y - py) / max(1, H))), col = py >= fy ? S * (.95 - .42 * min(1, rise * 1.6)) + sin(py * .25 + t * 45) * 1.6 - abs(px - x) : -9;
        return max(col, knuckles(fy - py, px - x, S)) + (rnd(floor(px / 4) * 7 + floor(py / 4) * 13 + floor(t * 14)) - .5) * 1.8;
      }, [0, -1], t * 5, t < .2 ? .7 : .4);
      if (H > S) for (const i of [-.3, .3]) for (let u = S * .45; u < S * 1.02; u += 2) { g.fillStyle = MAG.line; g.fillRect(ev(x - S * i), ev(fy - u), 2, 2); }
      if (H > 20) drips(g, x, fy, S, t + q.seed, q.seed);
    }
    if (t < .14) star(g, x, y - 16, 40, t);
    if (t < .35) { ring(g, x, y, 14 + t * 170, t < .1 ? MAG.white : t < .2 ? MAG.gold : MAG.red, .45, t > .2 ? 1 : 0); ring(g, x, y, 6 + t * 110, t < .22 ? MAG.gold : MAG.orange, .45, 0); }
    blobs(g, { x, y: y - 6, a: -PI / 2, t, kind: 2, seed: q.seed }, 22, 150, 230, PI);
    for (let i = 0; i < 7; i++) { const k = (t - .25 - i * .03) / .9; if (k <= 0 || k >= 1) continue; const b = rnd(i + q.seed) * PI * 2; smoke(g, x + cos(b) * 20 * (.5 + k), y + sin(b) * 9 - k * 38, 8 * (.5 + k), .4 * (1 - k)); }
  }
  function world(W, dt) {
    veins(W, dt); blows(W, dt); showers(W, dt); splits(W, dt); fields(W, dt); cataclysms(W, dt);
    for (const q of SINGE.splice(0)) if (q.e.alive && W.player.state !== 'dead') { W.damage(q.e, HEAT, q.a); BURSTS.push({ x: q.e.x, y: q.e.y - 20, a: q.a, t: 0, kind: 1, seed: 11 }); W.noise(.2, .1, 2600); }
    for (let i = PEND.length - 1; i >= 0; i--) {
      const q = PEND[i]; if ((q.t -= dt) > 0) continue; PEND.splice(i, 1);
      if (W.player.state === 'dead') continue;
      if (q.e.alive) W.damage(q.e, q.mv, q.a);
      for (const e of W.targets()) if (e !== q.e && hypot(e.x - (q.e.x + cos(q.a) * 30), e.y - (q.e.y + sin(q.a) * 30)) < BURST.r + e.r) W.damage(e, q.mv, q.a);
    }
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move; if (!m || !mine(m.clip)) { SEEN.delete(p); continue; }
      let q = SEEN.get(p); if (!q || q.m !== m || p.t < q.t - .1) SEEN.set(p, q = { m, t: p.t, said: 0, done: 0 }); q.t = p.t;
      const own = p === W.player, near = own || hypot(p.x - W.player.x, p.y - W.player.y) < 340, big = m.clip === 'cast:maguslam';
      if (!q.said) { q.said = 1; if (near) { W.noise(m.wu + .1, .05, 260); W.tone(big ? 48 : 64, m.wu + .15, 'sawtooth', big ? .08 : .05, 30); } }
      if (m.clip === 'cast:magumeigo') { if (!q.done && m.x && m.x[3]) { q.done = 1; inside(W, p, m); } continue; }
      if (m.clip === 'cast:magufunka' || m.clip === 'cast:maguimpact' || m.clip === 'cast:magurain' || m.clip === 'cast:magusplit' || m.clip === 'cast:maguvolcano' || m.clip === 'cast:magudaikazan') continue; // Z, X and C speak for themselves
      if (q.done || p.t < m.wu + m.act * (big ? .45 : .35)) continue; q.done = 1;
      const tip = TIPS.get(p), reach = (m.x && m.x[0]) || 46, c = cos(p.face), s = sin(p.face);
      const x = big ? p.x + c * reach * .9 : tip ? tip.x : p.x + c * reach, y = big ? p.y + s * reach * .8 + 2 : tip ? tip.y : p.y - 24 + s * reach;
      BURSTS.push({ x, y, a: tip ? tip.a : p.face, t: 0, kind: big ? 2 : m.clip === 'cast:maguupper' ? 1 : 0, seed: (x * 7 + y * 3) % 97 });
      if (near) { W.noise(big ? .9 : .3, big ? .24 : .12, big ? 240 : 700); W.tone(big ? 44 : 95, big ? .7 : .25, 'sine', big ? .24 : .13, -30); W.noise(big ? .5 : .16, big ? .12 : .07, 3600); if (own) W.shake(big ? 14 : m.clip === 'cast:maguupper' ? 6 : 3); }
    }
    for (let i = BURSTS.length - 1; i >= 0; i--) {
      const B = BURSTS[i], was = B.t; B.t += dt;
      if (B.kind === 5 || B.kind >= 8) { if (B.t > (B.kind === 9 ? 1.2 : B.kind === 10 ? 2.6 : 1.7)) BURSTS.splice(i, 1); continue; }
      if (B.kind === 4 && was < 0 && B.t >= 0 && B.near) { W.noise(.8, .26, 320); W.noise(.4, .14, 3000); W.tone(52, .6, 'sine', .24, -30); W.tone(150, .25, 'square', .07, -90); if (B.own) { W.shake(12); W.freeze(.14); } }
      if (B.t > (B.kind === 2 || B.kind === 4 ? 2 : B.kind === 3 ? BURST.wait : .6)) BURSTS.splice(i, 1);
    }
  }
  // lumps of magma thrown out, that fall
  function blobs(g, B, n, speed, up, spread) {
    const t = B.t; if (t > .55 || t < .035) return; // not yet apart
    for (let i = 0; i < n; i++) {
      const a = spread >= PI ? rnd(i + B.seed) * PI * 2 : B.a + (rnd(i + B.seed) - .5) * spread * 2, v = speed * (.35 + .65 * rnd(i + B.seed + 5)), h = up * (.4 + rnd(i + B.seed + 9));
      const x = B.x + cos(a) * v * t, y = B.y + sin(a) * v * t * (B.kind === 2 ? .5 : .8) - h * t + 320 * t * t, w = t > .4 ? 2 : i % 3 ? 4 : 6;
      g.fillStyle = MAG.line; g.fillRect(ev(x) - 2, ev(y), w + 4, w); g.fillRect(ev(x), ev(y) - 2, w, w + 4);
      g.fillStyle = t < .15 ? MAG.gold : t < .35 ? MAG.orange : MAG.red; g.fillRect(ev(x), ev(y), w, w);
      if (w > 4 && t < .2) { g.fillStyle = MAG.white; g.fillRect(ev(x), ev(y), 2, 2); }
    }
  }
  function ring(g, x, y, r, col, squash, gap) { const n = max(16, round(r * 1.6)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + gap) % 4 === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r * squash), r > 30 ? 4 : 2, 2); } }
  function star(g, x, y, r, t) {
    for (let i = 0; i < 9; i++) { const b = i / 9 * PI * 2 + .3, L = r * (i % 2 ? 1 : .62); for (let d = r * .2 + t * 120; d < L + t * 120; d += 2) { const w = d < L * .55 ? 4 : 2; g.fillStyle = d < L * .4 ? MAG.white : d < L * .75 ? MAG.gold : MAG.orange; g.fillRect(ev(x + cos(b) * d), ev(y + sin(b) * d), w, w); } }
    if (t < .06) for (const [k, col] of [[.46, MAG.orange], [.36, MAG.gold], [.24, MAG.white]]) { const R = ev(r * k); g.fillStyle = col; for (let j = -R; j < R; j += 2) { const w = ev(Math.sqrt(max(0, R * R - (j + 1) * (j + 1))) + (rnd(j + k * 90) - .5) * 7); if (w > 0) g.fillRect(ev(x) - w, ev(y) + j, w * 2, 2); } } // a ragged hot heart
  }
  // the ground after the slam: a pool that cools, and burning cracks running out of it
  function pool(ctx, B, size = 1) {
    const t = B.t, grow = min(1, t / .12), cool = max(0, min(1, (t - .9) / 1)), R = 40 * size * grow * (1 - cool * .25);
    ctx.save(); ctx.globalAlpha *= 1 - max(0, (t - 1.5) / .5);
    for (let i = 0; i < (size < 1 ? 0 : 11); i++) { let a = i / 11 * PI * 2 + rnd(i + B.seed) * .5, x = B.x + cos(a) * R * .7, y = B.y + sin(a) * R * .35; const L = (8 + rnd(i + 4) * 20) * grow;
      for (let d = 0; d < L; d += 2) { if (d % 8 === 0) a += (rnd(d + i * 7) - .5) * 1.1; x += cos(a) * 2; y += sin(a) * 1; ctx.fillStyle = MAG.line; ctx.fillRect(ev(x), ev(y), 2, 4); ctx.fillStyle = cool > .5 || d > L * .7 ? MAG.deep : d < L * .3 && t < .5 ? MAG.gold : MAG.orange; ctx.fillRect(ev(x), ev(y), 2, 2); } }
    if (cool < 1 && R > 3) {
      const r = max(4, round(R / 6) * 6), heat = round(max(0, .55 - cool) * 5) / 5, f = floor(t * 3) % 3, v = B.seed % 3;
      kept(ctx, `p${r},${heat},${f},${v}`, B.x, B.y, [-r - 8, -r * .5 - 8, r + 8, r * .5 + 8], (q) => magma(q, [-r - 8, -r * .5 - 8, r + 8, r * .5 + 8], (x, y) => (1 - hypot(x / r, y / (r * .48))) * r * .5 + (rnd(floor(x / 6) * 5 + floor(y / 4) * 11 + v * 31) - .5) * 3.5, [1, 0], f * .15 + v, heat));
    }
    ctx.restore();
  }
  function under(ctx, now, W) {
    for (const p of awakeCrew(W)) auraUnder(ctx, p, now);
    splitUnder(ctx);
    fieldUnder(ctx);
    isleUnder(ctx, W);
    for (const q of BLOWS) if (q.boom >= 0) scar(ctx, q);
    for (const B of BURSTS) {
      if (B.t < 0) continue;
      if (B.kind === 5) pool(ctx, { x: B.x, y: B.y, t: B.t * .8, seed: B.seed }, .6);
      else if (B.kind === 9) pool(ctx, { x: B.x, y: B.y, t: B.t + .5, seed: B.seed }, .85);
      else if (B.kind === 10) pool(ctx, { x: B.x, y: B.y, t: B.t * .7, seed: B.seed }, 3.6);
      else if (B.kind === 2) pool(ctx, B); else if (B.kind === 4 && B.t > .05) pool(ctx, { x: B.x + cos(B.a) * 34, y: B.floor + sin(B.a) * 30, t: B.t, seed: B.seed }, .6);
    }
    for (const q of VEINS) { if (q.t < 0) continue; glow(ctx, q); if (q.up >= 0) pool(ctx, { x: q.tx, y: q.ty + 2, t: q.up, seed: q.seed }, .75); }
  }
  // what stands up out of the ground is sorted with the bodies
  function things(add, ctx, now, W) {
    splitThings(add, ctx);
    fieldThings(add, ctx);
    isleThings(add, ctx, W);
    for (const p of awakeCrew(W)) add(p.y - 2, () => auraBack(ctx, p, now), p);
    for (const q of VEINS) if (q.up >= 0) add(q.ty - 1, () => punch(ctx, q));
    for (const p of [W.player, ...W.mates.values()]) { const h = holeOf(p, W); if (h && h.t > 0 && !p.away && (p === W.player ? p.fruit === 'magu' : true)) add(p.y + 1, () => molten(ctx, p, h)); }
  } // behind whoever it throws, so that they are seen on top of it
  // the light that grows inside them: a white heart, seams of it breaking through
  function swell(g, B) {
    const k = B.t / BURST.wait, beat = floor(B.t * 24) % 2, R = 4 + k * 11 + beat * 2;
    magma(g, [B.x - R - 8, B.y - R - 8, B.x + R + 8, B.y + R + 8], (x, y) => R - hypot(x - B.x, y - B.y) + (rnd(floor(x / 4) * 5 + floor(y / 4) * 11 + floor(B.t * 16)) - .5) * 4, [0, -1], B.t * 3, .7 + k * .3);
    for (let i = 0; i < 9; i++) { if (rnd(i + floor(B.t * 16)) > k + .1) continue; let b = i / 9 * PI * 2 + rnd(i + B.seed), x = B.x + cos(b) * R, y = B.y + sin(b) * R; for (let d = 0; d < 6 + k * 16; d += 2) { b += (rnd(d + i * 7 + floor(B.t * 16)) - .5) * .9; x += cos(b) * 2; y += sin(b) * 2; g.fillStyle = d < 6 ? MAG.white : MAG.gold; g.fillRect(ev(x), ev(y), 2, 2); } }
  }
  // out of their back: a jet of magma that widens as it goes, rings across it, lumps and smoke
  function erupt(g, B) {
    const t = B.t, c = cos(B.a), s = sin(B.a);
    if (t < .42) {
      const len = 100 * min(1, t / .09), from = len * max(0, t - .16) / .26, wide = 30 * (1 - max(0, t - .18) / .3);
      const x1 = B.x + c * len, y1 = B.y + s * len, pad = wide + 10;
      if (len - from > 6 && wide > 3) magma(g, [min(B.x, x1) - pad, min(B.y, y1) - pad, max(B.x, x1) + pad, max(B.y, y1) + pad], (x, y) => {
        const u = (x - B.x) * c + (y - B.y) * s, v = (y - B.y) * c - (x - B.x) * s; if (u < from - 6 || u > len + 8) return -9;
        const k = u / 100, w = wide * (.28 + .72 * k) * min(1, (u - from + 8) / 24, (len + 8 - u) / 14);
        return w - abs(v + sin(u * .11 - t * 60) * 3) + (rnd(floor(u / 6 - t * 40) * 7 + floor(v / 4) * 13) - .5) * 7;
      }, [c, s], t * 9, .8 - t);
      for (let i = 0; i < 3; i++) { const d = 18 + i * 28 + t * 70, r = (12 + i * 8) + t * 60; if (d > len + 20) continue; g.fillStyle = t < .12 ? MAG.white : t < .25 ? MAG.gold : MAG.red; for (let j = 0; j < r * 2; j++) { if (j % 7 > 4) continue; const b = j / (r * 2) * PI * 2, u = cos(b) * r * .35, v = sin(b) * r; g.fillRect(ev(B.x + c * (d + u) - s * v), ev(B.y + s * (d + u) + c * v), 2, 2); } }
    }
    if (t < .18) star(g, B.x, B.y, 52, t);
    blobs(g, B, 24, 260, 110, .7);
    for (let i = 0; i < 8; i++) { const q = (t - .12 - i * .025) / .9; if (q <= 0 || q >= 1) continue; const d = 14 + i * 11; smoke(g, B.x + c * d + (rnd(i + B.seed) - .5) * 24, B.y + s * d - q * 34, 7 * (.6 + q), .4 * (1 - q)); }
  }
  function over(ctx, now, W) {
    dusk(ctx, W);
    const me = W.player, mm = me.move; if (me.state === 'attack' && mm && mm.clip === 'cast:maguimpact' && me.t < mm.wu + .1) { const [cx, cy] = W.camera(), k = min(1, me.t / mm.wu); ctx.fillStyle = `rgba(20,0,4,${round(k * .42 * 32) / 32})`; ctx.fillRect(ev(cx) - 40, ev(cy) - 40, 1360, 800); }
        for (const B of BURSTS) {
      const t = B.t;
      if (t < 0) continue;
      if (B.kind === 3) { swell(ctx, B); continue; }
      if (B.kind === 4) { erupt(ctx, B); continue; }
      if (B.kind >= 9) { crash(ctx, B); continue; }
      if (B.kind === 5) { // the earth melting under the hand
        if (t < .3) { ring(ctx, B.x, B.y, 6 + t * 90, t < .12 ? MAG.gold : MAG.red, .45, t > .18 ? 1 : 0); }
        for (let i = 0; i < 10; i++) { const k = (t * 2.4 + rnd(i + B.seed)) % 1; if (t > 1) break; const bx = B.x + (rnd(i + 3) - .5) * 30, by = B.y + (rnd(i + 9) - .5) * 10; ctx.fillStyle = k < .4 ? MAG.white : k < .7 ? MAG.gold : MAG.red; ctx.fillRect(ev(bx), ev(by - k * 20), k < .3 ? 4 : 2, k < .3 ? 4 : 2); }
        continue;
      }
      if (B.kind === 2) { // the slam: a column of fire, two rings on the ground, a shower of lumps, smoke
        if (t < .5) {
          const h = 90 * min(1, t / .1) * (1 - max(0, t - .2) / .3), w = 20 * (1 - t / .55);
          if (h > 4) { const H = max(8, round(h / 10) * 10), Wd = max(4, round(w / 4) * 4), f = floor(t * 14) % 4, box = [-Wd - 14, -H - 14, Wd + 14, 8];
            kept(ctx, `c${H},${Wd},${f}`, B.x, B.y, box, (g) => magma(g, box, (x, y) => { const up = -y / H; if (up < -.05 || up > 1.15) return -9; return Wd * (1.15 - up * .75) + sin(y * .22 + f * 2.9) * 3 + (rnd(floor(x / 4) * 3 + floor(y / 6) * 7 + f) - .5) * 5 - abs(x); }, [0, -1], f * .4, .65)); }
          ring(ctx, B.x, B.y, 16 + t * 190, t < .2 ? MAG.gold : MAG.red, .45, t > .25 ? 1 : 0); ring(ctx, B.x, B.y, 6 + t * 130, t < .25 ? MAG.white : MAG.orange, .45, 0);
        }
        if (t < .18) star(ctx, B.x, B.y - 10, 46, t);
        blobs(ctx, B, 30, 210, 190, PI);
      } else {
        if (t < .14) star(ctx, B.x, B.y, B.kind ? 30 : 24, t);
        if (t < .28) ring(ctx, B.x + cos(B.a) * 4, B.y + sin(B.a) * 4, 10 + t * 120, t < .1 ? MAG.white : t < .18 ? MAG.gold : MAG.red, 1, t > .14 ? 1 : 0);
        blobs(ctx, B, B.kind ? 18 : 13, B.kind ? 170 : 150, B.kind ? 150 : 70, B.kind ? 1.2 : 1);
      }
      for (let i = 0; i < (B.kind === 2 ? 9 : 3); i++) { const born = .1 + i * .02, q = (t - born) / (B.kind === 2 ? 1.2 : .45); if (q <= 0 || q >= 1) continue; const a = rnd(i + B.seed + 20) * PI * 2, r = B.kind === 2 ? 30 : 9; smoke(ctx, B.x + cos(a) * r * (.5 + q), B.y + sin(a) * r * .4 - q * (B.kind === 2 ? 44 : 20), (B.kind === 2 ? 9 : 5) * (.5 + q), .42 * (1 - q)); }
    }
    for (const q of SHOWERS) sky(ctx, q);
    for (const q of SPLITS) splitOver(ctx, q, W);
    for (const q of FIELDS) fieldOver(ctx, q, W);
    isleOver(ctx, W);
    for (const p of awakeCrew(W)) auraOver(ctx, p, now);
    for (const q of BLOWS) { if (q.boom >= 0) { gloom(ctx, q, W); after(ctx, q); } smash(ctx, q, W); }
  }

  // ================= the poses under the arm =================
  const r = [0, 1], jab = (arm, other) => { const at = (o, rest) => ({ [arm]: r, [other]: o, ...rest }); return [[0, at([2, 8])], [.7, at([6, 2], { lean: -4, crouch: 2, wide: 4 })], [1, at([5, 2], { lean: -5, crouch: 3, wide: 5 })], [1.3, at([-6, 6], { lean: 6, crouch: 2, wide: 7 })], [2.2, at([-4, 6], { lean: 5, crouch: 1, wide: 6 })], [3, at([2, 8])]]; };
  const upper = [[0, { r, l: [2, 8] }], [.6, { r, l: [6, 3], lean: 0, crouch: 5, wide: 6 }], [1, { r, l: [5, 2], lean: -1, crouch: 7, wide: 7 }], [1.35, { r, l: [-5, 7], lean: 4, wide: 5 }], [2.2, { r, l: [-4, 7], lean: -3, wide: 4 }], [3, { r, l: [2, 8] }]];
  const meigo = [[0, { r, l: [2, 8] }], [.65, { r, l: [8, 2], lean: -6, crouch: 4, wide: 6 }], [1, { r, l: [8, 1], lean: -7, crouch: 5, wide: 7 }], [1.3, { r, l: [-7, 6], lean: 10, crouch: 4, wide: 9 }], [2.45, { r, l: [-7, 6], lean: 9, crouch: 4, wide: 9 }], [3, { r, l: [2, 8] }]];
  const funka = [[0, { r, l: [2, 8] }], [.6, { r, l: [4, 4], lean: 4, crouch: 6, wide: 8 }], [1, { r, l: [-6, 5], lean: 9, crouch: 11, wide: 11 }], [2.4, { r, l: [-7, 4], lean: 9, crouch: 11, wide: 11 }], [3, { r, l: [2, 8] }]];
  const punch_ = [[0, { r, l: [2, 8] }], [.6, { r, l: [8, 1], lean: -8, crouch: 6, wide: 8 }], [1, { r, l: [8, 0], lean: -10, crouch: 7, wide: 9 }], [1.2, { r, l: [-8, 6], lean: 11, crouch: 4, wide: 10 }], [2.4, { r, l: [-7, 6], lean: 10, crouch: 4, wide: 9 }], [3, { r, l: [2, 8] }]];
  const volley = [[0, { r, l: [2, 8] }], [.6, { r, l: r, crouch: 9, wide: 10, lean: 3 }], [1, { r, l: r, crouch: 6, wide: 9, lean: -4 }], [1.3, { r, l: r, lean: -8, wide: 7 }], [2.5, { r, l: r, lean: -7, wide: 7 }], [3, { r, l: [2, 8] }]];
  const slam = [[0, { r, l: [2, 8] }], [.6, { r, l: [7, 1], lean: -5, crouch: 1, wide: 5 }], [.86, { r, l: [8, 0], lean: -7, wide: 6 }], [1.4, { r, l: [-6, 6], lean: 9, crouch: 7, wide: 8 }], [2.3, { r, l: [-5, 6], lean: 7, crouch: 5, wide: 7 }], [3, { r, l: [2, 8] }]];

  const funkaMove = K.move('Chitei Funka', 'You touch the earth and it melts. The magma runs under the ground after the three closest enemies and punches up from below them. Slow to wind up.', 'magufunka', 260, [.45, .5, .35], 26, 80, 8, { knock: 0, jetBlow: 1 });
  const daiMove = K.move('Dai Funka', 'You dash in and land one punch, and a volcano goes off out of their back: a huge cone of magma that sweeps everyone behind them.', 'maguimpact', 280, [.5, .24, .5], 32, 100, 13, { knock: 0, jetBlow: 1 });
  const ryuseiMove = K.move('Ryusei Kazan', 'You hurl a mass of lava into the sky and it comes back down as a shower of meteors over a wide ring, a giant one last.', 'magurain', 500, [.62, .25, .6], 44, 120, 22, { knock: 0, jetBlow: 1 });
  const splitMove = K.move('Splitting Earth', 'You drive your fist into the ground. It splits open ahead of you and lava bursts up all along the crack, a great geyser last.', 'magusplit', 420, [SPLIT.wu, SPLIT.act, SPLIT.rec], 40, 120, 12, { knock: 0, jetBlow: 1 });

  const eruptMove = K.move('Volcanic Eruptions', 'Volcanoes push up out of the ground under your enemies and blast magma into the sky, which rains back down on them.', 'maguvolcano', 460, [ERUPT.wu, ERUPT.act, ERUPT.rec], 42, 130, 16, { knock: 0, jetBlow: 1 });

  const islandMove = K.move('Daikazan', 'The whole island erupts from beneath: magma covers its face, swallows what stands on it and leaves it reshaped.', 'magudaikazan', 750, [CAT.wu, CAT.act, CAT.rec], 60, 130, 60, { knock: 0, jetBlow: 1 });

  K.add({
    id: 'magu',
    fruit: { name: 'Magu Magu no Mi', type: 'Logia', rarity: 'epic', color: '#ff7a16', dark: '#7a1608', role: 'Heavy damage and burns', passive: 'Magma body: every 10 seconds an ordinary enemy’s blow goes through you. Whoever hits you from close up catches fire.', desc: 'Your body becomes magma: slow, very hot, and everything it touches burns.',
      moves: [funkaMove, daiMove, ryuseiMove], awake: [splitMove, eruptMove, islandMove] },
    status: { magutoss: tossed },
    icons: window.PX ? { fruit_magu: window.PX.ICONS.fruit } : {},
    casts: { magudaikazan: volley, maguvolcano: volley, magusplit: [[0, { r, l: [2, 8] }], [.6, { r, l: [6, 0], lean: -6, crouch: 1, wide: 5 }], [.88, { r, l: [7, -2], lean: -9, hop: 6, wide: 6 }], [1.4, { r, l: [-7, 5], lean: 10, crouch: 11, wide: 11 }], [2.3, { r, l: [-7, 5], lean: 9, crouch: 10, wide: 11 }], [3, { r, l: [2, 8] }]], magujab: jab('r', 'l'), maguleft: jab('l', 'r'), maguupper: upper, maguslam: slam, magumeigo: meigo, magufunka: funka, maguimpact: punch_, magurain: volley },
    attack, use, cast, sound: () => true, zoom, hit, hurt, pack, tick, world, body, under, things, over, gear: wake,
    hud: (p, F, W) => { const top = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < top && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${ceil(p.awake || 0)}.${ceil(p.awakeCd || 0)}`,
    reset: (p) => { PEND.length = 0; SINGE.length = 0; SPLITS.length = 0; FIELDS.length = 0; ISLES.length = 0; if (p) { p.maguCd = 0; p.maguHole = null; p.awake = p.awakeCd = 0; } }, leave: () => { PEND.length = 0; BURSTS.length = 0; VEINS.length = 0; BLOWS.length = 0; SHOWERS.length = 0; SINGE.length = 0; SPLITS.length = 0; FIELDS.length = 0; ISLES.length = 0; },
  });
})();
