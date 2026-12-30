// Mare dei Sogni: the Nikyu Nikyu no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-nikyu-), through FRUITKIT.add: see docs/fruits/nikyu.md
// Built one move at a time, each one shown before the next. Done: the basic attacks, Z (Repel), X (Paw Launch) and C (Ursus Shock) and the passive (a longer dodge)
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: three palm strikes and a double palm that throws back. With a weapon: the weapon's own blows, and every fourth one lets out a paw of air
  const M1 = [
    { m: .8, wu: .11, act: .1, rec: .17, stam: 10, stag: 12, range: 40, arc: 90, knock: 40, lunge: 8 },
    { m: .9, wu: .11, act: .1, rec: .17, stam: 10, stag: 12, range: 40, arc: 90, knock: 40, lunge: 8 },
    { m: 1, wu: .14, act: .1, rec: .22, stam: 11, stag: 16, range: 44, arc: 100, knock: 60, lunge: 9 },
    { m: 1.3, wu: .24, act: .13, rec: .38, stam: 16, stag: 34, range: 64, arc: 90, knock: 140, lunge: 12, fx: 'smash' },
  ];
  const FOURTH = { dmg: 1.3, stag: 1.6, knock: 2 };
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length; return { cast: 'nikyum' + (n + 1), mv: { ...M1[n] } };
  }
  // called while the blow is being prepared: the move is still the game's own copy, so the fourth blow of a weapon can be made heavier here
  function veto(kind, mv, p) {
    if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0 && p.combo % 4 === 3) { mv.nk4 = 1; mv.stag *= FOURTH.stag; mv.knock = (mv.knock || p.wb.prof.knock || 20) * FOURTH.knock; }
    return null;
  }
  const deal = (t, mv) => (mv.nk4 ? FOURTH.dmg : 1);
  function hit(t, mv, ang, dmg, W) {
    if (mv.fruit || mv.type !== 'light' || W.player.claw === 0) return;
    const big = mv.nk4 || mv.fx === 'smash';
    W.tone(big ? 110 : 190, big ? .28 : .14, 'sine', big ? .16 : .1, big ? -60 : -90); W.noise(big ? .24 : .09, big ? .12 : .06, big ? 600 : 1400); W.tone(big ? 620 : 880, .12, 'sine', .035, 260);
    if (big) { W.shake(5); W.freeze(.09); }
  }

  // Z, Repel: a palm held up. Whatever strikes it meanwhile is thrown back as a greater paw of air; if nothing does, the palm lets a paw fly ahead
  const REPEL = { open: .08, speed: 700, range: 170, half: 24, great: { range: 220, half: 36, dmg: 1.4, knock: 1.4 } };
  function repel(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(240, .35, 'sine', .07, 420); W.noise(.3, .04, 2600); }
    const t = p.t - mv.wu - mv.act; if (t < 0) return;
    if (!mv.gone) { mv.gone = 1; p.hitSet = new Set(); W.tone(mv.caught ? 80 : 130, .4, 'sine', .18, -50); W.noise(.3, .16, 700); W.tone(700, .2, 'sine', .05, 500); W.shake(mv.caught ? 8 : 5); }
    const G = mv.caught ? REPEL.great : null, range = G ? G.range : REPEL.range, half = G ? G.half : REPEL.half, front = min(range, t * REPEL.speed), c = cos(p.face), sn = sin(p.face);
    for (const e of W.targets()) {
      if (p.hitSet.has(e)) continue;
      const dx = e.x - p.x, dy = e.y - p.y, along = dx * c + dy * sn, off = abs(dy * c - dx * sn);
      if (along < -e.r || along > front + e.r || off > half + e.r) continue;
      p.hitSet.add(e); W.damage(e, G ? { ...mv, atk: mv.atk * G.dmg, knock: mv.knock * G.knock } : mv, p.face); W.freeze(G ? .12 : .08);
    }
  }
  // a blow that lands on the raised palm: it does nothing, and goes straight back
  function hurt(e, dmg, poise, p, W) {
    const mv = p.move; if (p.state !== 'attack' || !mv || mv.parts !== 'nikyurepel' || mv.caught || p.t < REPEL.open || p.t > mv.wu + mv.act) return undefined;
    mv.caught = 1; p.nkC = ((p.nkC | 0) + 1) % 1000; if (e && Number.isFinite(e.x)) p.face = atan2(e.y - p.y, e.x - p.x);
    p.t = max(p.t, mv.wu + mv.act - .06); p.invuln = max(p.invuln, .3); // the answer comes at once
    W.floater(p.x, p.y - 62, 'REPELLED', AIR.b, true); W.tone(1100, .18, 'square', .09, 500); W.noise(.1, .14, 3400); W.freeze(.12);
    return 'dodged';
  }
  // X, Paw Launch: the pirate pushes themself off with their own paws and crosses the ground like a shot, through whoever stands in the way
  const DASH = { dist: 200, half: 22, land: 42 };
  function launch(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; p.hitSet = new Set(); mv.ran = 0; W.tone(110, .35, 'sine', .08, 500); W.noise(.3, .04, 1800); }
    const t = p.t - mv.wu; if (t < 0) return;
    if (!mv.off) { mv.off = 1; W.tone(90, .45, 'sine', .2, -40); W.noise(.4, .18, 900); W.tone(620, .25, 'sawtooth', .04, 900); W.shake(11); W.freeze(.07); }
    const c = cos(p.face), sn = sin(p.face), strike = (e) => { if (!p.hitSet.has(e)) { p.hitSet.add(e); W.damage(e, mv, p.face); W.freeze(.06); } };
    if (mv.ran < DASH.dist && !mv.stop) {
      p.invuln = max(p.invuln, .08); // nobody catches them in flight
      p.ghost = true; p.nkFly = 1; // nor do bodies stand in the way
      let left = min(DASH.dist * min(1, t / mv.act) - mv.ran, DASH.dist - mv.ran);
      while (left > 0 && !mv.stop) {
        const d = min(6, left), x = p.x + c * d, y = p.y + sn * d; left -= d;
        if (!W.walkable(x, y) || !W.clear(p.x, p.y, x, y) || W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + p.r)) { mv.stop = 1; break; }
        p.x = x; p.y = y; mv.ran += d;
        for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < DASH.half + e.r) strike(e);
      }
    }
    // arriving: the air that was carried along bursts around them
    if (!mv.landed && (t >= mv.act || mv.stop)) { mv.landed = 1; down(p); W.tone(70, .35, 'sine', .15, -30); W.noise(.4, .2, 500); W.tone(400, .2, 'square', .06, -250); W.shake(10); W.freeze(.08); for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < DASH.land + e.r) strike(e); }
  }
  // C, Ursus Shock: a small paw of air leaves the palm, floats slowly to the enemy and blows up
  const URSUS = { reach: 220, ahead: 130, radius: 130, drift: 1.15, fuse: 1.35 };
  const BOMBS = [];
  // where the pearl goes: the locked enemy, else the nearest one in front, else straight ahead; never through a wall
  function aim(p, W) {
    let T = p.lock && p.lock.alive !== false && hypot(p.lock.x - p.x, p.lock.y - p.y) < URSUS.reach ? p.lock : null, best = URSUS.reach;
    if (!T) for (const e of W.targets()) { const d = hypot(e.x - p.x, e.y - p.y), off = atan2(sin(atan2(e.y - p.y, e.x - p.x) - p.face), cos(atan2(e.y - p.y, e.x - p.x) - p.face)); if (d < best && abs(off) < .8) { best = d; T = e; } }
    if (T) return [T.x, T.y, T];
    let d = URSUS.ahead; while (d > 20 && !W.clear(p.x, p.y, p.x + cos(p.face) * d, p.y + sin(p.face) * d)) d -= 10;
    return [p.x + cos(p.face) * d, p.y + sin(p.face) * d, null];
  }
  function shock(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; p.nkX = 0; p.nkY = 0; W.tone(520, mv.wu, 'sine', .07, 240); }
    if (p.t < mv.wu || mv.loosed) return;
    mv.loosed = 1; const [x, y, e] = aim(p, W); p.nkX = Math.round(x); p.nkY = Math.round(y);
    W.tone(880, .12, 'sine', .08, -200); BOMBS.push({ p, mv, x, y, e, t: URSUS.fuse, pip: 0 });
  }
  // the paw goes on by itself, whatever the pirate does next
  function world(W, dt) {
    worldTick(dt, W);
    for (let i = BOMBS.length - 1; i >= 0; i--) {
      const B = BOMBS[i]; B.t -= dt;
      if (B.blown) { // the small blasts that follow the great one, to be heard and felt
        const k = -B.t; if (k > .2 + B.blown * .14) { W.noise(.25, .14, 500 + 200 * B.blown); W.tone(120 - B.blown * 14, .3, 'square', .06, -60); W.shake(11 - B.blown * 2); B.blown++; }
        if (B.blown > 3) BOMBS.splice(i, 1); continue;
      }
      if (B.e && B.e.alive !== false && B.t > URSUS.fuse - URSUS.drift) { B.x = B.e.x; B.y = B.e.y; B.p.nkX = Math.round(B.x); B.p.nkY = Math.round(B.y); }
      B.pip -= dt; if (B.pip <= 0 && B.t > 0) { B.pip = B.t > .35 ? .22 : .07; W.tone(B.t > .35 ? 700 : 1300, .05, 'sine', .05, 100); }
      if (B.t > 0) continue;
      if (B.p !== W.player || B.p.state === 'dead') { BOMBS.splice(i, 1); continue; }
      B.blown = 1;
      W.noise(1.1, .34, 260); W.tone(42, 1.3, 'sine', .28, -18); W.tone(90, .7, 'square', .12, -50); W.noise(.35, .2, 2600); W.shake(20); W.freeze(.22);
      for (const e of W.targets()) if (hypot(e.x - B.x, e.y - B.y) < URSUS.radius + e.r) W.damage(e, B.mv, atan2(e.y - B.y, e.x - B.x));
    }
  }
  // ================= awakened: the form key. Z becomes the Palm Storm (the look Nick picked) =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (q, me) => (q === me ? q.awake > 0 : !!(q.fk && q.fk[3]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const top = (window.COMBAT.FRUITS.nikyu.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < top ? `Awakening: needs Paw mastery ${top} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', AIR.b, true); W.shake(12); W.freeze(.08); W.noise(1.1, .24, 500); W.tone(70, .9, 'sine', .22, -20); [330, 440, 660].forEach((f, i) => W.tone(f, .4, 'sine', .06, 260, i * .08));
    return true;
  }
  // count = paws let fly · every = seconds between two · speed, range = how fast and far · most = how often one enemy can be struck · hit / last = share of the move's damage for each, and for the great one that ends it
  const STORM = { count: 32, every: .034, speed: 600, range: 300, spread: .5, side: 26, most: 9, hit: .1, last: .45, lastAt: 1.2, lastSize: 104 };
  // where each paw of a storm is at its age: worked out from its number, so that a friend sees the very same storm
  function palmAt(S, i, t) {
    const great = i === STORM.count, born = great ? STORM.lastAt : i * STORM.every, age = t - born; if (age < 0) return null;
    const u = great ? 0 : ((i * .618 + S.seed * .07) % 1) * 2 - 1, a = S.a + u * STORM.spread + (great ? 0 : (rnd(i + S.seed * 3) - .5) * .08), c = cos(a), sn = sin(a);
    const size = great ? STORM.lastSize : [28, 36, 44, 28, 36, 56, 36, 28][(i * 5 + S.seed) % 8], speed = great ? 520 : STORM.speed * (.85 + .3 * rnd(i * 3 + 1)), range = great ? STORM.range : STORM.range * (.72 + .28 * rnd(i * 11 + 2));
    const d = 22 + speed * age, side = great ? 0 : (rnd(i * 13 + 5) - .5) * STORM.side * 2;
    return { x: S.x + c * min(d, range) - sn * side, y: S.y + sn * min(d, range) + c * side, a, size, great, over: d > range ? (d - range) / speed : -1, age, d: min(d, range) };
  }
  function storm(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(130, .5, 'sine', .12, 500); W.noise(.45, .07, 2200); }
    const t = p.t - mv.wu; if (t < 0) return;
    if (!mv.S) { mv.S = { x: p.x, y: p.y, a: p.face, seed: (p.nkC | 0) % 29 }; mv.done = []; mv.struck = new Map(); mv.beat = -1; W.shake(9); W.freeze(.06); }
    p.face = mv.S.a; // the storm goes where it was aimed
    const beat = floor(t / .09); if (beat !== mv.beat && t < STORM.count * STORM.every) { mv.beat = beat; W.noise(.1, .12, 700 + rnd(beat) * 900); W.tone(150 + rnd(beat + 3) * 90, .1, 'sine', .12, -60); W.shake(6); }
    if (!mv.boom && t >= STORM.lastAt) { mv.boom = 1; W.tone(55, .8, 'sine', .3, -20); W.noise(.7, .3, 300); W.shake(18); W.freeze(.14); }
    for (let i = 0; i <= STORM.count; i++) {
      const q = palmAt(mv.S, i, t); if (!q || q.over > .05) continue;
      const hitset = mv.done[i] || (mv.done[i] = new Set());
      for (const e of W.targets()) {
        if (hitset.has(e) || hypot(e.x - q.x, e.y - q.y) > q.size * .5 + e.r || !W.clear(mv.S.x, mv.S.y, e.x, e.y)) continue;
        hitset.add(e); const n = mv.struck.get(e) || 0; if (!q.great && n >= STORM.most) continue; mv.struck.set(e, n + 1);
        W.damage(e, { ...mv, atk: mv.atk * (q.great ? STORM.last : STORM.hit), stag: mv.stag * (q.great ? .6 : .08), knock: q.great ? 220 : 14 }, q.a);
      }
    }
  }

  // ---- the storm in pictures: each paw one drawing, pressed air with its torn tail, painted once for its size, direction and moment of boiling ----
  const PALMS = new Map();
  const RGB = { plum: [96, 32, 78], rose: [196, 86, 150], pink: [247, 168, 204], pale: [255, 218, 238], snow: [255, 250, 253] };
  const hsh = (x, y) => rnd(x * 57.3 + y * 131.7);
  // (the lattice is kept in a table: the big drawings ask for millions of these)
  let LAT = null;
  const soft = (x, y) => {
    if (!LAT) { LAT = new Float32Array(65536); for (let k = 0; k < 65536; k++) LAT[k] = hsh(k & 255, k >> 8); }
    const i = floor(x), j = floor(y), u = x - i, v = y - j, i0 = i & 255, i1 = (i + 1) & 255, j0 = (j & 255) << 8, j1 = ((j + 1) & 255) << 8, a = LAT[j0 | i0], b = LAT[j0 | i1], c = LAT[j1 | i0], d = LAT[j1 | i1], su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return a + (b - a) * su + (c - a) * sv + (a - b - c + d) * su * sv;
  };
  function palmArt(size, step, boil) {
    const key = size + ':' + step + ':' + boil; let c = PALMS.get(key); if (c) return c;
    const ang = step / STEPS * PI * 2, ca = cos(ang), sa = sin(ang), R = size / 4, n = ceil(R * 4.2) + 6, w = n * 2; // in big pixels
    c = document.createElement('canvas'); c.width = c.height = w; const g = c.getContext('2d'), im = g.createImageData(w, w), d = im.data;
    const pad = new Int8Array(w * w).fill(-1), val = new Float32Array(w * w), stream = new Float32Array(w * w);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const wx = i - n + (soft(i / 5, j / 5 + boil * 7) - .5) * R * .16, wy = (j - n + (soft(i / 5 + 31, j / 5 + boil * 7) - .5) * R * .16) / .88, u = (wx * ca + wy * sa) / R, v = (-wx * sa + wy * ca) / R, at = j * w + i;
      for (let k = 0; k < PADS.length; k++) { const P = PADS[k]; let du = (u - P[0] * 1.05) / (P[2] * 1.04); const dv = (v - P[1]) / (P[3] * 1.06); if (!k) du += .35 * dv * dv - .1; const q = du * du + dv * dv; if (q < 1) { pad[at] = k; val[at] = q; break; } }
      // streams of torn air behind: seven of them, each tapering to nothing
      if (u < .2) for (let s = 0; s < 7; s++) { const lane = (s / 6 - .5) * 1.7 + (rnd(s * 3 + boil) - .5) * .2, start = -.35 + abs(lane) * -.2, len = 1.1 + 1.7 * rnd(s * 5 + boil * 11 + 2), k = (start - u) / len; if (k < 0 || k > 1) continue;
        const off = abs(v - lane * (1 - k * .25) - sin(k * 6 + s + boil * 2.1) * .07 * k), wide = .15 * (1 - k) + .015; if (off < wide) stream[at] = max(stream[at], (1 - off / wide) * (1 - k * .7)); }
    }
    const put = (at, col, a) => { const o = at * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a; };
    for (let j = 1; j < w - 1; j++) for (let i = 1; i < w - 1; i++) {
      const at = j * w + i, k = pad[at], dith = ((i & 1) * 2 + (j & 1) * 3) % 4 / 4;
      if (k >= 0) {
        const edge = pad[at - 1] !== k || pad[at + 1] !== k || pad[at - w] !== k || pad[at + w] !== k, q = val[at], front = (i - n) * ca + (j - n) * sa > -R * .2;
        const P = PADS[k], lx = (i - n) - (P[0] * ca - P[1] * sa) * R, ly = (j - n) - (P[0] * sa + P[1] * ca) * R * .88;
        const th = atan2(ly, lx), rr = Math.sqrt(q), curl = sin(th * 2 + rr * 8 + k + boil * 2) > .84 && rr > .25 && rr < .86;
        const gx = lx / (P[3] * R) + .38, gy = ly / (P[3] * R) + .45;
        if (edge) put(at, front ? RGB.snow : RGB.pink, 255);
        else if (gx * gx * 2 + gy * gy * 6 < .5 && dith > .1) put(at, RGB.snow, 235);
        else if (curl) put(at, RGB.snow, 220);
        else if (q + (dith - .5) * .12 > .78) put(at, RGB.rose, 245);
        else if (q + (dith - .5) * .12 > .5) put(at, RGB.pink, 230);
        else put(at, RGB.pale, q > .25 ? 175 : 125); // the heart of it is thin: the ground shows through
      } else if (pad[at - 1] >= 0 || pad[at + 1] >= 0 || pad[at - w] >= 0 || pad[at + w] >= 0) put(at, RGB.plum, 235);
      else if (stream[at] > 0) { const v = stream[at]; if (v > .62) put(at, RGB.snow, 240); else if (v > .3) put(at, RGB.pink, 215); else if (dith < .6) put(at, RGB.rose, 170); }
    }
    g.putImageData(im, 0, 0); if (PALMS.size > 700) PALMS.clear(); PALMS.set(key, c); return c;
  }
  function palmStamp(g, x, y, size, a, boil) { const c = palmArt(size, angleStep(a), boil), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(c, ev(x - c.width), ev(y - c.height), c.width * 2, c.height * 2); g.imageSmoothingEnabled = sm; }
  // rounded lumps of dust, drawn once a size and stamped
  const DUSTS = new Map();
  function dustPuff(g, x, y, r, thin, v) {
    r = max(6, round(r / 4) * 4); const key = r + ':' + (thin ? 1 : 0) + ':' + v; let c = DUSTS.get(key);
    if (!c) { c = document.createElement('canvas'); const S = c.width = c.height = r * 3 + 8, p = c.getContext('2d');
      for (const [ox, oy, k] of [[0, -.1, .8], [-.62, .22, .55], [.64, .2, .6], [.1 + v * .1, -.62, .46], [-.34, -.42, .42]]) { const R = r * k, cx = S / 2 + ox * r, cy = S / 2 + oy * r;
        for (let j = -R; j <= R; j += 2) { const h = Math.sqrt(max(0, R * R - j * j)); for (let u = -h; u <= h; u += 2) { if (thin && ((floor(j / 2) + floor(u / 2)) & 1)) continue; const edge = u > h - 3 || u < -h + 1 || abs(j) > R - 2; p.fillStyle = edge && u > 0 ? '#6e4a34' : u < -h * .35 ? '#eed6ac' : u < h * .35 ? '#c8a680' : '#96704e'; p.fillRect(ev(cx + j), ev(cy + u), 2, 2); } } }
      DUSTS.set(key, c); }
    g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2));
  }
  // the ground ploughed up under the storm: a raw trench, opening out, painted once and uncovered as the front goes by
  function trench(S) {
    if (S.cut) return S.cut;
    const L = (STORM.range + 30) / 2, half = 40, c = cos(S.a), sn = sin(S.a), n = ceil(L + half) + 4, cv = document.createElement('canvas'); cv.width = cv.height = n * 2;
    const g = cv.getContext('2d'), im = g.createImageData(n * 2, n * 2), d = im.data, F = new Float32Array(n * n * 4).fill(-9);
    for (let j = 0; j < n * 2; j++) for (let i = 0; i < n * 2; i++) {
      const x = i - n + .5, y = j - n + .5, al = x * c + y * sn, ac = y * c - x * sn; if (al < 4 || al > L) continue;
      const k = al / L, wide = (3 + 19 * Math.sqrt(k)) * min(1, (L - al) / 18) * min(1, al / 14);
      F[j * n * 2 + i] = wide - abs(ac + (soft(al / 14, S.seed) - .5) * 9) + (soft(i / 4, j / 3) - .5) * 7 + (soft(i / 1.7, j / 1.7) - .5) * 3;
    }
    const put = (at, col, a = 255) => { const o = at * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a; };
    for (let j = 2; j < n * 2 - 2; j++) for (let i = 1; i < n * 2 - 1; i++) {
      const at = j * n * 2 + i, v = F[at], w = n * 2;
      if (v > 0) { if (F[at - w] <= 0 || F[at - w * 2] <= 0) put(at, [34, 16, 10]); else put(at, soft(i / 3, j / 2.4) > .58 ? [94, 60, 32] : soft(i / 2, j / 2) < .34 ? [44, 24, 14] : [66, 40, 22]); }
      else if (v > -2.4) put(at, F[at - w] > 0 || F[at - w * 2] > 0 ? [150, 110, 64] : [112, 78, 44]);
      else if (v > -5 && ((i + j) & 1)) put(at, [70, 52, 26], 150);
    }
    g.putImageData(im, 0, 0); return (S.cut = { c: cv, x: S.x - n * 2, y: S.y - n * 2 });
  }
  // a broken lump of turf, tumbling: grass on whichever side is up
  const CLODS = [['...gg.g..', '.gggggggg', 'gggGgggg.', 'Gsgsssgsd', '.sssssddd', '.ssdsddd.', '..ssddd..', '...sd.d..', '....d....'],
    ['....ggg.g....', '..gggggggggg.', '.gggggGggggggg', 'ggGgggggGgggg', 'Gsgssgsssgssdd', '.ssssssssdsddd', '.sspssssddddd.', '..sssssdddpd..', '..ssdsdddddd..', '...sdddd.dd...', '....dd.d......', '.....d........']];
  function clod(g, x, y, k, turn) {
    const R = CLODS[k], h = R.length, w = R[0].length, t = [0, 0, 1, 0, 0, 3][turn % 6], // mostly grass up, rocking over now and then
      at = (i, j) => { if (i < 0 || j < 0) return '.'; const [a, b] = t === 0 ? [i, j] : t === 1 ? [j, h - 1 - i] : t === 2 ? [w - 1 - i, h - 1 - j] : [w - 1 - j, i]; return (R[b] && R[b][a]) || '.'; }, W = t & 1 ? h : w, H = t & 1 ? w : h;
    for (const edge of [1, 0]) for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const c = at(i, j); if (c === '.') continue; g.fillStyle = edge ? '#22100a' : c === 'g' ? '#78a842' : c === 'G' ? '#4c7a2c' : c === 'p' ? '#a88a60' : c === 's' ? '#6e4a28' : '#46290f'; const X = ev(x) + i * 2, Y = ev(y) + j * 2; if (edge) g.fillRect(X - 2, Y - 2, 6, 6); else g.fillRect(X, Y, 2, 2); }
  }
  const STORMS = [], CASTING = new WeakMap(), LIFT = 24;
  function gather(p, m, now, me) {
    let G = CASTING.get(p); if (!G || G.m !== m || p.t < G.t - .1) CASTING.set(p, G = { m, t: p.t, q: null });
    G.t = p.t;
    if (p.t >= m.wu && !G.q) STORMS.push(G.q = { p, x: p.x, y: p.y, a: p.face, t0: now - (p.t - m.wu) * 1000, seed: (me ? p.nkC | 0 : (p.fk && p.fk[0]) | 0) % 29 });
  }
  const stormAge = (q, now) => (now - q.t0) / 1000;
  // a broken crescent of shock, thick in the middle, gone at its ends
  function crescent(g, x, y, a, rx, ry, w, col, seed) {
    for (let i = -22; i <= 22; i++) { const b = i / 22 * 1.25, k = 1 - abs(i) / 23, u = cos(b) * rx, v = sin(b) * ry, X = x + cos(a) * u - sin(a) * v, Y = y + sin(a) * u + cos(a) * v, s = max(2, ev(w * k)); if (rnd(seed + floor((i + 22) / 3)) < .18) continue;
      g.fillStyle = RGB_HEX.rose; g.fillRect(ev(X) - s / 2 + 2, ev(Y) - s / 2 + 2, s, s); g.fillStyle = col; g.fillRect(ev(X) - s / 2, ev(Y) - s / 2, s, s); }
  }
  const RGB_HEX = { rose: '#c45696' };
  function stormUnder(g, now, W) {
    for (const q of STORMS) {
      const t = stormAge(q, now); if (t > 2.6) continue;
      const T = trench(q), front = min(STORM.range + 30, 40 + t * 420), was = g.globalAlpha, sm = g.imageSmoothingEnabled;
      g.save(); g.beginPath(); g.arc(q.x, q.y, front, 0, PI * 2); g.clip(); g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, (2.6 - t) / .6); g.drawImage(T.c, T.x, T.y, T.c.width * 2, T.c.height * 2); g.restore(); g.imageSmoothingEnabled = sm; g.globalAlpha = was;
    }
  }
  function stormThings(add, g, now, W) {
    for (let n = STORMS.length - 1; n >= 0; n--) {
      const q = STORMS[n], t = stormAge(q, now); if (t > 2.6 || t < -.2) { STORMS.splice(n, 1); continue; }
      const c = cos(q.a), sn = sin(q.a), boil = floor(now / 70) % 3;
      for (let i = 0; i <= STORM.count; i++) {
        const P = palmAt(q, i, t); if (!P || P.over > .34) continue;
        add(P.y + 4, () => {
          if (P.over < 0) { const grow = min(1, .45 + P.age / .09), size = max(16, ev(P.size * grow / 4) * 4); palmStamp(g, P.x, P.y - LIFT, size, P.a, (boil + i) % 3); }
          else { // it bursts: the print swells and comes apart, rings and dust
            const k = P.over / .34, was = g.globalAlpha; g.globalAlpha = was * (1 - k) * .9; if (k < .45) palmStamp(g, P.x, P.y - LIFT, ev(P.size * (1.15 + k) / 4) * 4, P.a, (boil + i) % 3); g.globalAlpha = was;
            crescent(g, P.x, P.y - LIFT, P.a, P.size * (.25 + k * .9), P.size * (.4 + k * .9), P.great ? 12 : 6, k < .4 ? AIR.w : AIR.b, i);
            if (P.great) for (let s = 0; s < 4; s++) crescent(g, P.x, P.y - LIFT, s * PI / 2 + .5, 40 + k * 130, 40 + k * 130, 10, k < .5 ? AIR.w : AIR.b, s);
          }
        });
        if (P.over >= 0 && (i % 3 === 0 || P.great)) add(P.y + 14, () => { const k = P.over / .34; if (k <= 1) dustPuff(g, P.x + c * k * 14, P.y + 6 - k * 10, P.size * (.28 + k * .2), k > .55, i % 2); }, q);
      }
      // dust boiling up along both lips of the trench
      for (let i = 0; i < 12; i++) { const d = 40 + i * 24, at = d / 560, age = t - at; if (age < 0 || age > 1) continue; const side = (i % 2 ? 1 : -1) * (18 + 40 * d / STORM.range + age * 26), x = q.x + c * d - sn * side, y = q.y + sn * d + c * side; add(y, () => dustPuff(g, x, y - age * 16, 8 + 12 * Math.sqrt(age) + d * .02, age > .6, i % 2), q); }
      // clods of turf thrown out
      for (let i = 0; i < 30; i++) { const d = 30 + rnd(i + q.seed) * STORM.range, age = t - d / 600 - rnd(i * 3) * .1; if (age < 0 || age > .7) continue; const side = (i % 2 ? 1 : -1) * (8 + age * (60 + rnd(i * 7) * 120)), x = q.x + c * d - sn * side, y = q.y + sn * d + c * side, h = 190 * age - 300 * age * age, w = i % 5 ? 6 : 10;
        add(y, () => clod(g, x, y - h, i % 5 ? 0 : 1, floor(age * 14 + i)), q); }
      // the air slammed out in front of the hands, over and over
      if (t < STORM.count * STORM.every + .1) for (let k = 0; k < 3; k++) { const u = (t * 7 + k / 3) % 1; add(q.y + 40, () => crescent(g, q.x + c * (20 + u * 30), q.y - LIFT + sn * (20 + u * 30), q.a, 8 + u * 14, 14 + u * 36, 6 * (1 - u) + 2, u < .5 ? AIR.w : AIR.b, k + floor(t * 7)), q); }
    }
  }
  function stormOver(g, now, W) {
    for (const q of STORMS) {
      const t = stormAge(q, now), u = t - STORM.lastAt; if (hypot(q.x - W.player.x, q.y - W.player.y) > 640) continue;
      const [cx, cy] = W.camera(), V = W.view(), fill = (col) => { g.fillStyle = col; g.fillRect(ev(cx) - 40, ev(cy) - 40, V.w + 80, V.h + 80); };
      if (t >= 0 && t < .07) fill('rgba(255,225,238,.5)');
      if (u >= 0 && u < .1) { const first = u < .05; fill(first ? 'rgba(38,8,34,.86)' : 'rgba(255,240,248,.7)'); // the great one leaves the hands: two hard frames
        const c = cos(q.a), sn = sin(q.a); needles(g, q.x + c * 40, q.y - LIFT + sn * 40, first ? '#fff' : '#5a1c4c');
        palmStamp(g, q.x + c * 80, q.y - LIFT + sn * 80, STORM.lastSize, q.a, 0); }
    }
  }
  // being awake: rings of air pushing off the ground, motes lifting
  function auraThings(add, g, now, W) {
    for (const [, q] of W.crew()) if (q.fruit === 'nikyu' && q.state !== 'dead' && awakeOf(q, W.player)) {
      add(q.y - 1, () => { for (let k = 0; k < 2; k++) { const u = (now / 700 + k / 2) % 1; flat(g, q.x, q.y + 2, 10 + u * 26, u < .5 ? AIR.w : AIR.b, 3, k + floor(now / 90)); } });
      add(q.y + 1, () => { for (let i = 0; i < 12; i++) { const u = (now / 900 + rnd(i)) % 1, x = q.x + (rnd(i * 3 + 1) - .5) * 34 + sin(now / 200 + i) * 3, y = q.y - u * 52; dot(g, x, y, i % 3 ? 2 : 4, u < .4 ? AIR.w : AIR.b); } });
    }
  }

  // ================= awakened X, Sky Stamp (the look Nick picked): off a pad into the sky, and down again as a paw as wide as a field =================
  // dist = how far ahead it can come down · up, hang, land = seconds of the flight · high = how far up · r = how wide it strikes
  const STAMP = { dist: 190, up: .22, hang: .34, land: .5, high: 150, r: 115, size: 170, life: 3 };
  const rise = (t) => (t < STAMP.up ? STAMP.high * (1 - (1 - t / STAMP.up) ** 2) : t < STAMP.hang ? STAMP.high + sin((t - STAMP.up) / (STAMP.hang - STAMP.up) * PI) * 8 : t < STAMP.land ? STAMP.high * (1 - ((t - STAMP.hang) / (STAMP.land - STAMP.hang)) ** 2) : 0);
  function stampDown(p, mv, dt, W) {
    if (!mv.hum) { mv.hum = 1; W.tone(100, .35, 'sine', .1, 400); }
    const t = p.t - mv.wu; if (t < 0) return;
    if (!mv.to) { // where it comes down: on the one aimed at, if near enough, and never past anything solid
      const c = cos(p.face), sn = sin(p.face), aimed = p.lock && hypot(p.lock.x - p.x, p.lock.y - p.y), want = aimed ? min(aimed, STAMP.dist) : STAMP.dist * .8;
      let x = p.x, y = p.y;
      for (let d = 6; d <= want; d += 6) { const nx = p.x + c * d, ny = p.y + sn * d; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + p.r)) break; x = nx; y = ny; }
      mv.from = [p.x, p.y]; mv.to = [x, y]; W.tone(90, .4, 'sine', .2, 160); W.noise(.4, .2, 900); W.shake(9); W.freeze(.05);
    }
    if (mv.landed) return;
    const k = min(1, t / STAMP.hang), e = k * k * (3 - 2 * k);
    p.x = mv.from[0] + (mv.to[0] - mv.from[0]) * e; p.y = mv.from[1] + (mv.to[1] - mv.from[1]) * e;
    p.z = rise(t); p.invuln = max(p.invuln, .12); p.ghost = true; p.nkUp = 1;
    if (t >= STAMP.land) {
      mv.landed = 1; ground(p);
      W.tone(45, .9, 'sine', .32, -18); W.noise(.8, .32, 260); W.tone(300, .25, 'square', .07, -260); W.shake(18); W.freeze(.14);
      for (const e of W.targets()) if (hypot(e.x - p.x, e.y - p.y) < STAMP.r + e.r && W.clear(p.x, p.y, e.x, e.y)) W.damage(e, mv, atan2(e.y - p.y, e.x - p.x));
    }
  }
  const ground = (p) => { if (p.nkUp) { p.nkUp = 0; p.z = 0; p.ghost = false; } };

  // ---- the stamp in pictures ----
  const DROPS = [], LEAPS = new WeakMap();
  function leap(p, m, now) {
    let G = LEAPS.get(p); if (!G || G.m !== m || p.t < G.t - .1) LEAPS.set(p, G = { m, t: p.t, off: null, q: null });
    G.t = p.t; const t = p.t - m.wu; if (t < 0) return;
    if (!G.off) DROPS.push(G.off = { p, x: p.x, y: p.y, a: p.face, t0: now - t * 1000, kick: 1 });
    if (t >= STAMP.land && !G.q) DROPS.push(G.q = { p, x: p.x, y: p.y, a: p.face, t0: now - (t - STAMP.land) * 1000, seed: floor(p.x + p.y) % 31 });
  }
  // the print stamped into the ground, painted once
  function crater(q, size = STAMP.size) {
    if (q.cut) return q.cut;
    const R = size / 4, n = ceil(R * 2.3), w = n * 2, c = cos(q.a), sn = sin(q.a), cv = document.createElement('canvas'); cv.width = cv.height = w;
    const g = cv.getContext('2d'), im = g.createImageData(w, w), d = im.data, F = new Float32Array(w * w).fill(-9);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const x = i - n + .5 + (soft(i / 6, j / 6) - .5) * 5 + (soft(i / 2, j / 2) - .5) * 2, y = (j - n + .5) / .68 + (soft(i / 6 + 40, j / 6) - .5) * 5, u = (x * c + y * sn) / R, v = (-x * sn + y * c) / R;
      for (let k = 0; k < PADS.length; k++) { const P = PADS[k]; let du = (u - P[0] * 1.1) / (P[2] * 1.08); const dv = (v - P[1] * 1.08) / (P[3] * 1.1); if (!k) du += .35 * dv * dv - .1; const r = du * du + dv * dv; if (r < 1) F[j * w + i] = 1 - r; }
    }
    const put = (at, col, a = 255) => { const o = at * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a; };
    const out = (at, k) => F[at - k] <= 0 && F[at - k] !== undefined;
    for (let j = 4; j < w - 4; j++) for (let i = 4; i < w - 4; i++) {
      const at = j * w + i, v = F[at];
      if (v > 0) {
        if (out(at, w) || out(at, w * 2) || out(at, w * 3)) put(at, [34, 16, 10]); // the far wall, in shadow
        else if (out(at, -w) || out(at, -w * 2)) put(at, [132, 92, 52]); // the near lip catches the light
        else if (v > .16 && v < .3 && soft(i / 5, j / 4) > .45) put(at, [196, 86, 150]); // the pad's own air still in the ground
        else put(at, soft(i / 3, j / 2.4) > .58 ? [94, 60, 32] : soft(i / 2, j / 2) < .34 ? [46, 26, 14] : [66, 40, 22]);
      } else {
        let near = 99; for (let k = 1; k <= 4 && near === 99; k++) if (F[at - k] > 0 || F[at + k] > 0 || F[at - w * k] > 0 || F[at + w * k] > 0) near = k;
        if (near <= 2) put(at, near === 1 ? [150, 112, 66] : [110, 76, 42]); else if (near <= 4 && ((i + j) & 1)) put(at, [70, 52, 26], 170);
      }
    }
    g.putImageData(im, 0, 0);
    // cracks running out of it
    for (let s = 0; s < 13; s++) { let a = s / 13 * PI * 2 + rnd(s + q.seed) * .4, x = n + cos(a) * R * .95, y = n + sin(a) * R * .68; const len = R * (.35 + rnd(s * 3) * .8);
      for (let k = 0; k < len; k++) { if (k % 5 === 0) a += (rnd(k + s * 9) - .5) * 1.1; x += cos(a); y += sin(a) * .68; const thick = k < len * .45 ? 2 : 1; g.fillStyle = '#221006'; g.fillRect(round(x), round(y), thick, thick); g.fillStyle = '#96704a'; g.fillRect(round(x), round(y) + thick, thick, 1); } }
    return (q.cut = { c: cv, x: q.x - w, y: q.y - w });
  }
  // a column of torn air from the sky, thick where the fall ends
  function column(g, x, y0, y1, wide, now, fade) {
    if (y1 - y0 < 4 || wide < 1) return;
    for (let y = y0; y < y1; y += 2) {
      const k = (y - y0) / (y1 - y0), wob = soft(y / 14, floor(now / 45)), w = wide * min(1, k * 1.6) * (.7 + .6 * wob) * (k > .92 ? 1 - (k - .92) * 6 : 1), X = x + (soft(y / 22 + 9, floor(now / 60)) - .5) * 5;
      if (w < 1) continue; const band = (col, f, a) => { g.globalAlpha = a * fade; g.fillStyle = col; const h = max(1, ev(w * f)); g.fillRect(ev(X) - h, ev(y), h * 2, 2); };
      band('#c45696', 1.35, .55); band(AIR.b, 1, .85); band(AIR.a, .66, .95); band(AIR.w, .34, 1);
    }
    g.globalAlpha = 1;
  }
  // a ring of shock along the ground, broken in places
  function shockRing(g, x, y, r, w, col, seed) { for (let s = 0; s < 5; s++) crescent(g, x, y, s / 5 * PI * 2 + seed, r, r * .6, w, col, seed + s * 7); }
  function stampUnder(g, now, W) {
    for (const q of DROPS) {
      if (q.kick) continue; const t = (now - q.t0) / 1000; if (t < 0 || t > STAMP.life) continue;
      const C = crater(q), was = g.globalAlpha, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, (STAMP.life - t) / .6); g.drawImage(C.c, C.x, C.y, C.c.width * 2, C.c.height * 2); g.globalAlpha = was; g.imageSmoothingEnabled = sm;
    }
  }
  function stampThings(add, g, now, W) {
    for (let n = DROPS.length - 1; n >= 0; n--) {
      const q = DROPS[n], t = (now - q.t0) / 1000; if (t > STAMP.life || t < -.2) { DROPS.splice(n, 1); continue; }
      if (q.kick) { // leaving the ground: the pad that threw them, and the air they ride down on
        if (t < .45) add(q.y - 2, () => { const k = t / .45; if (k < .4) stamp(g, q.x, q.y, ev(34 + k * 60), 0); shockRing(g, q.x, q.y, 14 + k * 60, 7 * (1 - k) + 2, k < .5 ? AIR.w : AIR.b, 1); for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; dustPuff(g, q.x + cos(a) * (16 + k * 34), q.y + sin(a) * (9 + k * 20) - k * 8, 8 + k * 6, k > .5, i % 2); } });
        const p = q.p, z = rise(t);
        if (t < STAMP.up) add(p.y + 30, () => column(g, p.x, p.y - z - 10, p.y - z * .2, 8, now, 1 - t / STAMP.up * .5));
        else if (t >= STAMP.hang && t < STAMP.land) add(p.y + 60, () => { column(g, p.x, p.y - STAMP.high - 110, p.y - z - 14, 14, now, 1); palmStamp(g, p.x, p.y - z - 46, 56, PI / 2, floor(now / 60) % 3); });
        continue;
      }
      // it comes down
      if (t < .5) add(q.y - 1, () => { const k = t / .5; column(g, q.x, q.y - 270 + k * 200, q.y - 6, 22 * (1 - k), now, 1 - k * .5); });
      if (t < .34) add(q.y + 46, () => { const k = t / .34; for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + rnd(i) * .2, r0 = 14 + k * 60 + rnd(i + 3) * 12, len = (26 + rnd(i + 5) * 46) * (1 - k * .5), C = cos(a), S = sin(a) * .62; for (let d = 0; d < len; d += 2) { const w = max(2, ev(9 * (1 - k) * sin(PI * (d / len * .85 + .08)))); g.fillStyle = i % 3 ? AIR.w : AIR.b; g.fillRect(ev(q.x + C * (r0 + d)) - w / 2, ev(q.y + S * (r0 + d)) - w / 2, w, w); } } });
      for (let k = 0; k < 3; k++) { const u = (t - k * .1) / .6; if (u > 0 && u < 1) add(q.y - 3, () => shockRing(g, q.x, q.y, 40 + u * (130 - k * 14), (11 - k * 3) * (1 - u) + 2, u < .45 ? AIR.w : u < .75 ? AIR.a : AIR.b, k * 2 + q.seed)); }
      // the wall of dust rolling outward
      if (t < 1.2) for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + rnd(i + q.seed) * .2, r = 60 + 80 * (1 - (1 - min(1, t / .9)) ** 2) + rnd(i * 3) * 16, x = q.x + cos(a) * r, y = q.y + sin(a) * r * .6; add(y, () => dustPuff(g, x, y - t * 14, 10 + 10 * Math.sqrt(min(1, t)) + rnd(i * 7) * 5, t > .7, i % 2), q); }
      for (let i = 0; i < 16; i++) { const age = t - rnd(i * 5) * .08; if (age < 0 || age > .9) continue; const a = rnd(i + q.seed) * PI * 2, r = 30 + age * (90 + rnd(i * 7) * 130), x = q.x + cos(a) * r, y = q.y + sin(a) * r * .6, h = (190 + rnd(i) * 120) * age - 380 * age * age; if (h > -3) add(y, () => clod(g, x, y - h, i % 4 ? 0 : 1, floor(age * 14 + i)), q); }
      // motes of pressed air lifting out of the print
      add(q.y + 50, () => { if (t > 2) return; for (let i = 0; i < 26; i++) { const u = (t * 1.1 + rnd(i)) % 1; if (t < .1) return; dot(g, q.x + (rnd(i * 3) - .5) * 150 + sin(t * 5 + i) * 4, q.y + (rnd(i * 9) - .5) * 80 - u * 46, i % 4 ? 2 : 4, u < .4 ? AIR.w : AIR.b); } });
    }
  }
  function stampOver(g, now, W) {
    for (const q of DROPS) {
      const t = (now - q.t0) / 1000; if (q.kick || t < 0 || t > .1 || hypot(q.x - W.player.x, q.y - W.player.y) > 640) continue;
      const [cx, cy] = W.camera(), V = W.view(), first = t < .05;
      g.fillStyle = first ? 'rgba(38,8,34,.82)' : 'rgba(255,240,248,.66)'; g.fillRect(ev(cx) - 40, ev(cy) - 40, V.w + 80, V.h + 80);
      needles(g, q.x, q.y, first ? '#fff' : '#5a1c4c');
    }
  }
  function needles(g, x, y, col) { g.fillStyle = col; for (let i = 0; i < 46; i++) { const b = i / 46 * PI * 2 + rnd(i) * .12, r0 = 70 + rnd(i + 4) * 80, len = 140 + rnd(i + 9) * 300, wide = 4 + rnd(i + 2) * 7, C = cos(b), S = sin(b); for (let d = 0; d < len; d += 3) { const w = max(2, ev(wide * sin(PI * min(1, d / len * .8 + .1)) * (d / len))); g.fillRect(ev(x + C * (r0 + d)) - w / 2, ev(y + S * (r0 + d) * .8) - w / 2, w, w); } } }

  // ================= awakened C, Giant Ursus Shock (the look Nick picked): a paw of pressed air as big as the island, and then it lets go =================
  // grow = how long it gathers · squeeze = when it draws in · blow = when it bursts · swallow = how long the screen is taken · reach, away = how far it strikes on Dawn Island and elsewhere · share = of the move's damage, the burst and each shock after it
  const BIG = { grow: 1.9, squeeze: 2, blow: 2.4, swallow: .42, end: 6.6, view: 2.5, reach: 960, away: 430, share: .7, after: [2.85, 3.3, 3.75], small: .1 };
  const WORLDS = [], NAME = typeof Image === 'function' ? new Image() : {}; // the check_*.js tools load this file without a browser
  NAME.src = window.ASSET ? window.ASSET('fx/nikyu-ursus.png') : 'fx/nikyu-ursus.png';
  const smooth = (k) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
  function openWorld(c, m, mine, W) {
    const P = W.place(), L = window.PLACES, dawn = !!P && P.id === 'dawn', x = dawn ? P.w * L.TS / 2 : c.x, y = dawn ? P.h * L.TS / 2 : c.y - 30;
    const q = { x: round(x / 2) * 2, y: round(y / 2) * 2, x0: c.x, y0: c.y, dawn, m, mine, near: mine || hypot(c.x - W.player.x, c.y - W.player.y) < 1000, t: 0, rx: dawn ? 640 : 390, ry: dawn ? 400 : 250, R: dawn ? 208 : 130, beat: -1, done: 0, seed: abs(round(c.x + c.y * 3)) % 89 };
    WORLDS.push(q); if (q.near) churn();
    if (q.near) { W.tone(55, 2.2, 'sine', .22, 70); W.noise(1.8, .1, 1600); }
  }
  function ursusBig(p, mv, dt, W) {
    if (!mv.made) { mv.made = 1; openWorld(p, mv, true, W); }
    if (p.t < BIG.blow + .3) p.invuln = max(p.invuln, .12); // nothing reaches the one holding the sea's air
  }
  const SENT = new WeakMap(); // a friend's: seen in their pose, shown here (their own game does the harm)
  function theirs(p, m, W) { const G = SENT.get(p); if (G && G.m === m && p.t >= G.t - .1) { G.t = p.t; return; } SENT.set(p, { m, t: p.t }); openWorld(p, m, false, W); const q = WORLDS[WORLDS.length - 1]; q.t = p.t; }
  function worldTick(dt, W) {
    for (let n = WORLDS.length - 1; n >= 0; n--) {
      const q = WORLDS[n]; q.t += dt; if (q.t > BIG.end) { WORLDS.splice(n, 1); continue; }
      if (q.mine && W.player.state !== 'dead') {
        const strike = (share, knock) => { for (const e of W.targets()) if (hypot(e.x - q.x0, e.y - q.y0) - e.r <= (q.dawn ? BIG.reach : BIG.away) && (q.dawn || W.clear(q.x0, q.y0, e.x, e.y))) W.damage(e, { ...q.m, m: share, lunge: 0, stag: q.m.stag * share, knock, uid: {} }, atan2(e.y - q.y, e.x - q.x)); };
        if (!q.blown && q.t >= BIG.blow + .05) { q.blown = 1; strike(BIG.share, q.m.knock); }
        const due = BIG.after.filter((at) => q.t >= at).length; if (due > q.done) { q.done = due; strike(BIG.small, 40); }
      }
      if (!q.near) continue;
      if (!q.cut && q.t > 1.2) q.cut = crater({ x: q.x, y: q.y, a: -PI / 2, seed: q.seed % 31 }, q.dawn ? 600 : 380);
      const beat = floor(q.t * 4);
      if (beat !== q.beat && q.t < BIG.squeeze) { q.beat = beat; W.shake(3 + q.t * 4); W.noise(.3, .05 + q.t * .05, 400 + beat * 120); W.tone(60 + beat * 14, .3, 'sine', .1, 40); }
      if (!q.hush && q.t >= BIG.squeeze) { q.hush = 1; W.tone(880, .4, 'sine', .1, -760); }
      if (!q.boomed && q.t >= BIG.blow) { q.boomed = 1; if (q.mine) { W.freeze(.22); W.shake(30); } W.noise(2.2, .38, 220); W.noise(1, .22, 2600); W.tone(30, 2, 'sine', .38, -12); W.tone(110, .5, 'square', .09, -70); }
      const a = BIG.after.filter((at) => q.t >= at).length; if (a !== (q.heard || 0)) { q.heard = a; if (q.mine) W.shake(14 - a * 2); W.noise(.6, .2, 300); W.tone(44, .5, 'sine', .2, -16); }
    }
  }
  // the dome: one drawing, a skin of pressed air with its curls going round and the paw standing in it
  const DOMES = new Map();
  function domeArt(R, boil) {
    const key = R + ':' + boil; let c = DOMES.get(key); if (c) return c;
    const n = ceil(R * 1.06) + 4, w = n * 2; c = document.createElement('canvas'); c.width = c.height = w;
    const g = c.getContext('2d'), im = g.createImageData(w, w), d = im.data, pad = new Uint8Array(w * w);
    const put = (at, col, a) => { const o = at * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = a; };
    const wob = (x, y) => (soft(x / 13, y / 13 + boil * 9) - .5) * R * .045 + (soft(x / 4.5, y / 4.5 + boil * 5) - .5) * R * .02;
    // the paw: pads of denser air inside it
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { if (abs(i - n) > R * .75 || abs(j - n) > R * .8) continue; const u = (i - n + wob(i, j)) / (R * .6), v = (j - n + wob(j, i) - R * .02) / (R * .6); // toes up
      for (let k = 0; k < PADS.length; k++) { const P = PADS[k], fx = -v, fy = u; let du = (fx - P[0] * 1.02) / P[2]; const dv = (fy - P[1] * 1.02) / P[3]; if (!k) du += .35 * dv * dv - .1; if (du * du + dv * dv < 1) { pad[j * w + i] = k + 1; break; } } }
    for (let j = 1; j < w - 1; j++) for (let i = 1; i < w - 1; i++) {
      const rough = (i - n) * (i - n) + (j - n) * (j - n) * 1.18; if (rough > R * R * 1.3 + 200) continue;
      const at = j * w + i, x = i - n + wob(i + 77, j), y = (j - n + wob(i, j + 77)) / .92, r = Math.sqrt(x * x + y * y) / R, dith = ((i & 1) * 2 + (j & 1) * 3) % 4 / 4;
      if (r >= 1) { if (r < 1 + 3.5 / R) put(at, RGB.plum, 235); continue; }
      const th = atan2(y, x), k = max(0, (r - .42) / .58) + (dith - .5) * .12;
      let col = k > .9 ? RGB.rose : k > .62 ? RGB.pink : RGB.pink, a = k > .9 ? 245 : k > .66 ? 214 : k > .34 ? 150 : 92;
      if (k <= .34) col = RGB.pale;
      const curl = sin(th * 3 + r * 15 - boil * PI / 2 + (soft(i / 9, j / 9) - .5) * 2.4);
      if (curl > .9 && r > .46 && r < .94) { col = RGB.snow; a = 235; } else if (curl > .74 && r > .46 && r < .94) { col = RGB.rose; a = 180; }
      const P = pad[at];
      if (P) { const edge = pad[at - 1] !== P || pad[at + 1] !== P || pad[at - w] !== P || pad[at + w] !== P || pad[at - 2] !== P || pad[at - w * 2] !== P; col = edge ? RGB.snow : soft(i / 7 + boil * 3, j / 7) > .62 ? RGB.pale : RGB.pink; a = edge ? 255 : 222; }
      else if (pad[at - 2] || pad[at + 2] || pad[at - w * 2] || pad[at + w * 2]) { col = RGB.rose; a = 235; }
      if (r > 1 - 4 / R) { col = RGB.snow; a = 255; }
      const lx = x / R + .42, ly = y / R + .55; if (lx * lx * 3 + ly * ly * 9 < .22 && dith > .1) { col = RGB.snow; a = 225; } // the light on it
      put(at, col, a);
    }
    g.putImageData(im, 0, 0); if (DOMES.size > 60) DOMES.clear(); DOMES.set(key, c); return c;
  }
  // how big it stands at a moment, in art pixels, and how high its middle is
  function domeAt(q) {
    const t = q.t; if (t < .15 || t >= BIG.blow) return null;
    let k = .08 + .92 * smooth((t - .15) / (BIG.grow - .15)); if (t > BIG.squeeze) k *= 1 - .16 * smooth((t - BIG.squeeze) / .3);
    const R = max(16, round(q.R * k / 16) * 16);
    return { R, y: q.y - 40 - 90 * (1 - smooth((t - 1) / .9)) };
  }
  // cloud of pressed air filling the sky: painted once, then slid over itself so that it churns
  let CHURN = null;
  function churn() {
    if (CHURN) return CHURN;
    const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), im = g.createImageData(N, N), d = im.data;
    const wrap = (x, y, s) => { const m = N / s, i = floor(x / s), j = floor(y / s), u = x / s - i, v = y / s - j, h = (a, b) => { soft(0, 0); return LAT[((((b % m) + m) % m) << 8) | ((((a % m) + m) % m + s) & 255)]; }, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); return (h(i, j) * (1 - su) + h(i + 1, j) * su) * (1 - sv) + (h(i, j + 1) * (1 - su) + h(i + 1, j + 1) * su) * sv; };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const wx = i + (wrap(i, j, 32) - .5) * 46, wy = j + (wrap(j + 90, i, 32) - .5) * 46, v = wrap(wx, wy, 128) * .3 + wrap(wx, wy, 32) * .42 + wrap(wx, wy, 16) * .18 + wrap(i, j, 4) * .1, dith = ((i & 1) * 2 + (j & 1) * 3) % 4 / 4 - .4, k = v + dith * .06;
      const col = k > .72 ? RGB.snow : k > .6 ? RGB.pale : k > .44 ? RGB.pink : k > .32 ? RGB.rose : [150, 50, 116], o = (j * N + i) * 4; d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); return (CHURN = c);
  }
  // a ring of shock wide enough for the sea, broken and uneven
  function wave(g, x, y, r, w, col, seed) {
    const n = max(40, round(r / 2));
    for (let i = 0; i < n; i++) { const b = i / n * PI * 2, k = soft(i / 7 + seed, r / 90); if (k < .3) continue; const s = max(2, ev(w * (k - .2) * 1.6)), X = ev(x + cos(b) * (r + (soft(i / 3, seed) - .5) * 16)), Y = ev(y + sin(b) * (r + (soft(i / 3, seed) - .5) * 16) * .64);
      g.fillStyle = RGB_HEX.rose; g.fillRect(X - s / 2 + 2, Y - s / 2 + 2, s, s); g.fillStyle = col; g.fillRect(X - s / 2, Y - s / 2, s, s); }
  }
  // the island left pressed into a paw
  function worldUnder(g, now, W) {
    for (const q of WORLDS) {
      if (!q.near) continue; const u = q.t - BIG.blow;
      if (u >= .1) { const C = q.cut || crater({ x: q.x, y: q.y, a: -PI / 2, seed: q.seed % 31 }, q.dawn ? 600 : 380); q.cut = C; const was = g.globalAlpha, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.globalAlpha = was * min(1, (BIG.end - q.t) / 1); g.drawImage(C.c, C.x, C.y, C.c.width * 2, C.c.height * 2); g.globalAlpha = was; g.imageSmoothingEnabled = sm; }
      else if (q.t > .5 && u < 0) { const a = domeAt(q); if (a) { const was = g.globalAlpha, rx = a.R * 2.1; g.globalAlpha = was * .28; g.fillStyle = '#3a0e2e'; for (let j = -rx * .6; j <= rx * .6; j += 4) { const half = rx * Math.sqrt(max(0, 1 - (j / (rx * .6)) ** 2)); g.fillRect(ev(q.x - half), ev(q.y + 20 + j), ev(half * 2), 4); } g.globalAlpha = was; } } // its shadow
    }
  }
  function worldThings(add, g, now, W) {
    for (const q of WORLDS) {
      if (!q.near) continue; const t = q.t, u = t - BIG.blow, a = domeAt(q);
      // gathering: the air of the whole sea rushes in to it, and dust creeps along the ground after it
      if (t < BIG.blow) {
        add(q.y + q.ry + 200, () => { const cy = a ? a.y : q.y - 130; for (let i = 0; i < 70; i++) { const b = rnd(i) * PI * 2, k = 1 - (t * (.9 + rnd(i + 2) * .7) + rnd(i + 5)) % 1, inner = (a ? a.R * 2 : 30) + 10, r = inner + k * q.rx * .9, len = 26 + 60 * k, C = cos(b), S = sin(b) * .66; for (let d = 0; d < len; d += 4) { const w = max(2, ev(7 * sin(PI * (d / len * .86 + .07)))); g.fillStyle = i % 3 ? AIR.w : AIR.b; g.fillRect(ev(q.x + C * (r + d)) - w / 2, ev(cy + S * (r + d)) - w / 2, w, w); } } });
        if (t > .8) for (let i = 0; i < 30; i++) { const b = i / 30 * PI * 2 + rnd(i) * .2, k = (t * .8 + rnd(i + 7)) % 1, x = q.x + cos(b) * q.rx * (1.04 - k * .2), y = q.y + sin(b) * q.ry * (1.04 - k * .2); add(y, () => dustPuff(g, x, y - k * 12, 10 + 12 * k, k > .55, i % 2), q); }
      }
      if (a) add(q.y + q.ry + 240, () => {
        const shake = t > BIG.squeeze ? (floor(now / 30) % 2 ? 4 : -4) : 0, c = domeArt(a.R, a.R < q.R - 24 ? 0 : floor(now / 140) % 2), sm = g.imageSmoothingEnabled, was = g.globalAlpha;
        g.imageSmoothingEnabled = false; g.drawImage(c, ev(q.x - c.width + shake), ev(a.y - c.height), c.width * 2, c.height * 2); g.imageSmoothingEnabled = sm; g.globalAlpha = was;
        // wind wrapped round it
        for (let k = 0; k < 3; k++) { const s = now / 400 + k * 2.1; for (let e = 0; e < 2.2; e += .035) { const r = a.R * 2 * (1.08 + k * .09), w = max(2, ev(8 * sin(PI * e / 2.2))); g.fillStyle = e > 1.6 ? AIR.w : k % 2 ? AIR.a : AIR.b; g.fillRect(ev(q.x + cos(s + e) * r), ev(a.y + sin(s + e) * r * (.42 + k * .12)), w, w); } }
      });
      if (u < .1) continue;
      // after the burst: waves out over the sea, a wall of dust, the island's turf in the air
      add(q.y - q.ry - 40, () => { for (let k = 0; k < 4; k++) { const v = (u - k * .45) / 1.5; if (v > 0 && v < 1) wave(g, q.x, q.y, 120 + v * q.rx * 1.25, (18 - k * 3) * (1 - v) + 3, v < .5 ? AIR.w : v < .75 ? AIR.a : AIR.b, k * 5 + q.seed); } });
      if (u < 2.6) for (let i = 0; i < 46; i++) { const b = i / 46 * PI * 2 + rnd(i + q.seed) * .15, k = .4 + .58 * (1 - (1 - min(1, u / 1.4)) ** 2), x = q.x + cos(b) * q.rx * k, y = q.y + sin(b) * q.ry * k; add(y, () => dustPuff(g, x, y - u * 16, 22 + 16 * Math.sqrt(min(1, u)) + rnd(i * 7) * 8, u > 1.5, i % 2), q); }
      for (let i = 0; i < 80; i++) { const age = u - rnd(i * 5) * .3; if (age < 0 || age > 2) continue; const b = rnd(i + q.seed) * PI * 2, r = 60 + rnd(i * 3) * q.rx * .5 + age * (100 + rnd(i * 7) * 220), x = q.x + cos(b) * r, y = q.y + sin(b) * r * .62, h = (260 + rnd(i) * 300) * age - 260 * age * age; if (h > -3) add(y, () => clod(g, x, y - h, i % 3 ? 1 : 0, floor(age * 12 + i)), q); }
      add(q.y + q.ry + 100, () => { if (u > 3.2) return; for (let i = 0; i < 120; i++) { const v = (u * .7 + rnd(i)) % 1; dot(g, q.x + (rnd(i * 3) - .5) * q.rx * 2 + sin(u * 4 + i) * 6, q.y + (rnd(i * 9) - .5) * q.ry * 1.8 - v * 90, i % 4 ? 2 : 4, v < .4 ? AIR.w : AIR.b); } });
    }
  }
  function worldOver(g, now, W) {
    for (const q of WORLDS) {
      if (!q.near) continue; const u = q.t - BIG.blow, V = W.view(), [cx, cy] = W.camera(), X = V.x != null ? V.x : cx, Y = V.y != null ? V.y : cy;
      const all = (col) => { g.fillStyle = col; g.fillRect(ev(X) - 40, ev(Y) - 40, V.w + 80, V.h + 80); };
      if (u >= 0 && u < .08) { all('rgba(38,8,34,.9)'); needles2(g, q.x, q.y - 40, '#fff', V.w / 640); }
      else if (u >= .08 && u < .15) { all('rgba(255,244,250,.9)'); needles2(g, q.x, q.y - 40, '#5a1c4c', V.w / 640); }
      else if (u >= .15 && u < BIG.swallow + .75) {
        // the whole sky is pink air, churning; then it is torn open from the middle and flung away
        const c = churn(), S = 1024, open = smooth((u - BIG.swallow) / .7), sm = g.imageSmoothingEnabled, was = g.globalAlpha; g.save();
        if (open > 0) { g.beginPath(); g.rect(X - 60, Y - 60, V.w + 120, V.h + 120); const R = open * hypot(V.w, V.h) * .66;
          for (let i = 0; i <= 90; i++) { const b = i / 90 * PI * 2, r = R * (.78 + .44 * soft(i % 90 / 4, q.seed)) , px = ev(q.x + cos(b) * r), py = ev(q.y - 40 + sin(b) * r * .72); i ? g.lineTo(px, py) : g.moveTo(px, py); } g.clip('evenodd'); }
        g.imageSmoothingEnabled = false; g.globalAlpha = was * (u > BIG.swallow ? 1 - open * .35 : 1);
        for (const [sx, sy, a] of [[1, .35, 1], [-.7, -.5, .5]]) { g.globalAlpha *= a; const ox = ((u * 500 * sx) % S + S) % S, oy = ((u * 500 * sy) % S + S) % S; for (let x = ev(X) - 40 - ox; x < X + V.w + 40; x += S) for (let y = ev(Y) - 40 - oy; y < Y + V.h + 40; y += S) g.drawImage(c, ev(x), ev(y), S, S); }
        g.globalAlpha = was; g.imageSmoothingEnabled = sm; g.restore();
        needles2(g, q.x, q.y - 40, u < .3 ? '#fff' : AIR.a, V.w / 640, 1 + (u - .15) * 2.4);
      }
      const n = q.t - .45;
      if (n >= 0 && n < 3.2 && NAME.width) { const px = V.w / 640 * .72, big = 1 + 1.3 * max(0, 1 - n / .14), w = NAME.width * px * big, h = NAME.height * px * big, x = X + V.w / 2, y = Y + 92 * px, shake = n < .4 || (u >= 0 && u < .5) ? (floor(q.t * 30) % 2 ? 4 : -4) * px : 0, was = g.globalAlpha, sm = g.imageSmoothingEnabled;
        g.imageSmoothingEnabled = false; g.globalAlpha = was * max(0, min(1, n / .08, (3.2 - n) / .3)); g.drawImage(NAME, ev(x - w / 2 + shake), ev(y - h / 2), ev(w), ev(h)); g.globalAlpha = was; g.imageSmoothingEnabled = sm; }
    }
  }
  // needles rushing out, sized to the view, the whole bundle pushed outward by `out`
  function needles2(g, x, y, col, px, out = 1) { g.fillStyle = col; for (let i = 0; i < 64; i++) { const b = i / 64 * PI * 2 + rnd(i) * .1, r0 = (90 + rnd(i + 4) * 90) * px * out, len = (90 + rnd(i + 9) * 240) * px, wide = (3 + rnd(i + 2) * 6) * px, C = cos(b), S = sin(b) * .75; for (let d = 0; d < len; d += 4 * px) { const w = max(2, ev(wide * sin(PI * min(1, d / len * .8 + .1)) * (d / len))); g.fillRect(ev(x + C * (r0 + d)) - w / 2, ev(y + S * (r0 + d)) - w / 2, w, w); } } }
  // the view draws back over the whole island
  function zoom(Z, W) {
    let v = 1; for (const q of WORLDS) if (q.near && q.dawn) v = max(v, 1 + (BIG.view - 1) * smooth(q.t / .9) * smooth((BIG.end - q.t) / .9));
    Z.v = max(Z.v, round(v * 32) / 32);
  }

  const PASSIVE = { dodge: 1.15 };
  const down = (p) => { if (p.nkFly) { p.nkFly = 0; p.ghost = false; } };
  // a flight broken off some other way must not leave the pirate passing through bodies
  function tick(p, dt) {
    if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt);
    if (p.nkUp && !(p.state === 'attack' && p.move && p.move.parts === 'nikyustamp')) ground(p);
    if (p.nkFly && !(p.state === 'attack' && p.move && p.move.parts === 'nikyulaunch')) down(p);
    // passive: the pads push off the ground itself, so a dodge goes further (once for each dodge)
    if (p.state === 'dodge' && p.nkStep !== p.dodgeDist) p.nkStep = p.dodgeDist *= PASSIVE.dodge;
  }
  function cast(F, mv) { return mv.parts === 'nikyuworld' || mv.parts === 'nikyustamp' || mv.parts === 'nikyustorm' || mv.parts === 'nikyurepel' || mv.parts === 'nikyulaunch' || mv.parts === 'nikyushock'; }

  // the body: a palm drawn back, then pushed out flat
  const out = (a, b, x, y, lean) => ({ [a]: [x, y], [b]: [1, 5], lean, crouch: 2, wide: 5 });
  const palm = (a, b, x, y) => [[0, {}], [.55, { [a]: [-2, y + 2], [b]: [5, 4], lean: -1, crouch: 1, wide: 3 }], [1, { [a]: [-6, y], [b]: [6, 3], lean: -4, crouch: 3, wide: 4 }], [1.25, out(a, b, x, y, 5)], [2.2, out(a, b, x - 1, y, 4)], [3, {}]];
  const casts = {
    nikyum1: palm('r', 'l', 12, 3),
    nikyum2: palm('l', 'r', 12, 3),
    nikyum3: palm('r', 'l', 12, 0),
    nikyuz: [[0, {}], [.55, { r: [1, 5], l: [4, 5], lean: -2, crouch: 2, wide: 4 }], [1, { r: [10, -1], l: [-3, 6], lean: -2, crouch: 3, wide: 6 }], [1.85, { r: [9, -1], l: [-4, 6], lean: -4, crouch: 4, wide: 6 }], [2.1, { r: [13, 2], l: [-6, 5], lean: 7, crouch: 3, wide: 8 }], [2.7, { r: [12, 2], l: [-5, 5], lean: 5, crouch: 2, wide: 7 }], [3, {}]],
    nikyuzz: [[0, {}], [.6, { r: [-4, 2], l: [-4, 6], lean: -3, crouch: 3, wide: 6 }], ...Array.from({ length: 12 }, (_, i) => [1 + i / 12, i % 2 ? { r: [12, 0], l: [-2, 5], lean: 5, crouch: 3, wide: 7 } : { r: [-2, 4], l: [12, 2], lean: 4, crouch: 3, wide: 7 }]), [2, { r: [13, 1], l: [12, 4], lean: 7, crouch: 4, wide: 7 }], [2.5, { r: [11, 2], l: [10, 5], lean: 4, crouch: 2, wide: 5 }], [3, {}]],
    nikyuxx: [[0, {}], [.7, { r: [-3, 8], l: [-5, 9], lean: 4, crouch: 5, wide: 6 }], [1, { r: [-4, 9], l: [-6, 10], lean: 5, crouch: 6, wide: 7 }], [1.1, { r: [2, -11], l: [-2, -10], lean: -2, crouch: 0, wide: 2 }], [1.45, { r: [4, -12], l: [-4, -11], lean: -3, crouch: 2, wide: 4 }], [1.55, { r: [7, 6], l: [3, 8], lean: 6, crouch: 1, wide: 3 }], [1.63, { r: [9, 10], l: [5, 11], lean: 8, crouch: 7, wide: 9 }], [2.4, { r: [8, 9], l: [4, 10], lean: 6, crouch: 5, wide: 8 }], [3, {}]],
    nikyucc: [[0, {}], [.4, { r: [-4, 4], l: [-6, 5], lean: -2, crouch: 4, wide: 6 }], [1, { r: [5, -12], l: [-5, -12], lean: -4, crouch: 1, wide: 6 }], [1.45, { r: [6, -13], l: [-4, -13], lean: -4, crouch: 2, wide: 7 }], [1.66, { r: [2, -8], l: [-1, -8], lean: -2, crouch: 4, wide: 7 }], [1.74, { r: [13, 2], l: [11, 5], lean: 8, crouch: 5, wide: 9 }], [2.6, { r: [12, 3], l: [10, 6], lean: 6, crouch: 4, wide: 8 }], [3, {}]],
    nikyux: [[0, {}], [.5, { r: [-6, 5], l: [-6, 6], lean: -3, crouch: 4, wide: 6 }], [1, { r: [-8, 3], l: [-8, 5], lean: -6, crouch: 6, wide: 8 }], [1.1, { r: [-9, 0], l: [-9, 2], lean: 9, crouch: 3, wide: 6 }], [1.95, { r: [-9, 1], l: [-9, 3], lean: 8, crouch: 3, wide: 6 }], [2.25, { r: [6, 3], l: [-6, 5], lean: -5, crouch: 6, wide: 10 }], [3, {}]],
    nikyuc: [[0, {}], [.7, { r: [10, -2], lean: 1, crouch: 1, wide: 5 }], [1.3, { r: [12, -2], lean: 3, crouch: 2, wide: 6 }], [2.4, { r: [11, -1], lean: 2, crouch: 1, wide: 5 }], [3, {}]],
    nikyum4: [[0, {}], [.5, { r: [-3, 4], l: [-3, 6], lean: -3, crouch: 3, wide: 5 }], [1, { r: [-6, 2], l: [-6, 5], lean: -6, crouch: 4, wide: 7 }], [1.2, { r: [12, 2], l: [11, 5], lean: 7, crouch: 3, wide: 7 }], [2.4, { r: [11, 2], l: [10, 5], lean: 5, crouch: 2, wide: 6 }], [3, {}]],
  };

  // ================= pictures: paws of pressed air =================
  // pale rose air with a darker edge of its own colour
  const AIR = { w: '#ffffff', a: '#ffe1ee', b: '#f7a8cc', d: '#b9598f' };
  // the same colours as numbers, for painting a whole picture at once
  const INK = Object.fromEntries(Object.entries(AIR).map(([k, h]) => [k, (0xff000000 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0]));
  // a paw print, always upright: one broad pad below, three toes above it. Drawn here lying toward +x, then stood up: [x, y, radius along, radius across]
  const PADS = [[-.24, 0, .46, .62], [.42, -.56, .26, .23], [.62, 0, .28, .25], [.42, .56, .26, .23]];
  const UP = -PI / 2;
  const STEPS = 32, CACHE = new Map();
  // one picture of it, painted for this size and this direction (never a finished picture turned round)
  function paw(size, step, hollow) {
    const key = size + ':' + step + ':' + (hollow ? 1 : 0); let c = CACHE.get(key); if (c) return c;
    const a = step / STEPS * PI * 2, ca = cos(a), sa = sin(a), n = ceil(size / 2 * 1.15) + 2, w = n * 2 + 1;
    const inside = (cx, cy) => { const x = (cx * ca + cy * sa) / (size / 2), y = (-cx * sa + cy * ca) / (size / 2); for (let k = 0; k < PADS.length; k++) { const P = PADS[k], u = (x - P[0]) / P[2], v = (y - P[1]) / P[3], q = u * u + v * v; if (q <= 1) return Math.sqrt(q); } return 9; };
    c = document.createElement('canvas'); c.width = c.height = w * 2; const g = c.getContext('2d');
    // every big pixel is asked about once, and the picture is put down in one go: a big paw painted square by square made Ursus Shock stutter
    const m = w + 2, Q = new Float32Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) Q[j * m + i] = inside((i - 1 - n) * 2, (j - 1 - n) * 2);
    const im = g.createImageData(w * 2, w * 2), px = new Uint32Array(im.data.buffer);
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const at = (j + 1) * m + i + 1, q = Q[at]; let col;
      if (q > 1) { if (!(Q[at + 1] <= 1 || Q[at - 1] <= 1 || Q[at + m] <= 1 || Q[at - m] <= 1)) continue; col = INK.d; } else { if (hollow && q < .55) continue; col = q > .74 ? INK.b : q > .38 ? INK.a : INK.w; }
      const o = j * 2 * w * 2 + i * 2; px[o] = px[o + 1] = px[o + w * 2] = px[o + w * 2 + 1] = col;
    }
    g.putImageData(im, 0, 0);
    if (CACHE.size > 500) CACHE.clear(); CACHE.set(key, c); return c;
  }
  const angleStep = (a) => ((round(a / (PI * 2) * STEPS) % STEPS) + STEPS) % STEPS;
  const stamp = (g, x, y, size, a, hollow) => { const c = paw(size, angleStep(a), hollow); g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2)); };
  // a ring of pushed air, seen leaning: broken into arcs
  function ring(g, x, y, r, a, col) {
    const c = cos(a), s = sin(a), n = max(10, round(r));
    g.fillStyle = col; for (let i = 0; i < n; i++) { if (i % 5 === 4) continue; const b = i / n * PI * 2, u = cos(b) * r * .42, v = sin(b) * r; g.fillRect(ev(x + u * c - v * s), ev(y + u * s + v * c), 2, 2); }
  }

  // one strike of air from a hand: born at the contact, flies a little way, swells, breaks into puffs. About eight drawings
  const BURSTS = [], LIFE = 340, DRAW = 40;
  function burst(g, q, now) {
    const f = floor((now - q.t0) / DRAW), c = cos(q.a), s = sin(q.a), big = q.big;
    const size = (big ? [20, 36, 48, 56, 60, 62, 62, 62] : [10, 18, 24, 28, 30, 30, 30, 30])[min(7, f)], far = (big ? [2, 10, 20, 28, 34, 38, 41, 43] : [0, 6, 12, 17, 21, 23, 25, 26])[min(7, f)];
    const x = q.x + c * far, y = q.y + s * far;
    if (f < 6) stamp(g, x, y, size, UP, f >= 4);
    if (f <= 1) { g.fillStyle = AIR.w; for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2, r = (big ? 16 : 9) + f * 5; g.fillRect(ev(q.x + cos(b) * r), ev(q.y + sin(b) * r), 2, 2); g.fillRect(ev(q.x + cos(b) * (r - 3)), ev(q.y + sin(b) * (r - 3)), 2, 2); } }
    if (f >= 1 && f <= 6) ring(g, q.x + c * (far * .4), q.y + s * (far * .4), size * .55 + f * (big ? 4 : 2), q.a, f < 4 ? AIR.a : AIR.b);
    if (big && f >= 2 && f <= 7) ring(g, x + c * 8, y + s * 8, size * .4 + f * 4, q.a, f < 5 ? AIR.w : AIR.b);
    // streaks of air left behind
    if (f < 5) { g.fillStyle = f < 2 ? AIR.w : AIR.a; for (let i = -2; i <= 2; i++) { if (!big && (i === -2 || i === 2)) continue; const off = i * size * .2, L = (big ? 7 : 4) - abs(i), back = size * .55 + f * 2; for (let j = 0; j < L; j++) g.fillRect(ev(x - c * (back + j * 2) - s * off), ev(y - s * (back + j * 2) + c * off), 2, 2); } }
    // puffs thrown off to the sides
    if (f >= 3) for (let i = 0; i < (big ? 14 : 7); i++) { const b = q.a + (rnd(i + q.seed) - .5) * 3.2, r = size * .4 + (f - 3) * (3 + 4 * rnd(i + q.seed + 9)), w = f < 5 && i % 3 === 0 ? 4 : 2; g.fillStyle = AIR.d; g.fillRect(ev(x + cos(b) * r) + 2, ev(y + sin(b) * r) + 2, w, w); g.fillStyle = i % 2 ? AIR.a : AIR.b; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r), w, w); }
  }
  
  // ---------- Repel in pictures ----------
  const motes = (g, x, y, n, r, col, k) => { g.fillStyle = col; for (let i = 0; i < n; i++) { const b = rnd(i + 5) * PI * 2, u = (k * (.8 + rnd(i)) + rnd(i + 31)) % 1, d = r * (1 - u); g.fillRect(ev(x + cos(b) * d), ev(y + sin(b) * d * .8), u > .5 ? 4 : 2, u > .5 ? 4 : 2); } };
  const circle = (g, x, y, r, col, gap, turn) => { const n = max(12, round(r * 1.6)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r), 2, 2); } };
  // the raised palm: a great paw stands up in front of it, breathing, while the air is drawn in around it
  function guard(g, q, now) {
    const age = now - q.t0, k = floor(age / DRAW), pulse = k % 4 < 2 ? 0 : 2;
    const size = [12, 22, 32, 44, 40][min(4, k)] + (k > 4 ? pulse * 2 : 0);
    circle(g, q.x, q.y, size * .72 + 3, AIR.b, 5, k); circle(g, q.x, q.y, size * .72 + 9 - (k % 3) * 3, AIR.a, 3, k);
    motes(g, q.x, q.y, 16, 46, AIR.d, age / 240); motes(g, q.x + 1, q.y, 12, 38, AIR.w, age / 200);
    stamp(g, q.x, q.y, size, UP, true); stamp(g, q.x, q.y, size * .5, UP, false);
    if (k % 5 === 0) { g.fillStyle = AIR.w; for (let i = 3; i < 10; i++) { const d = size * .4 + i * 2; g.fillRect(ev(q.x - d), ev(q.y - d), 2, 2); g.fillRect(ev(q.x + d), ev(q.y - d), 2, 2); } }
  }
  // the flash of a blow turned away: a star and two rings that rush outward
  function clash(g, q, now) {
    const f = floor((now - q.t0) / 35); if (f > 7) return;
    if (f < 4) { const L = 18 + f * 9; for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2, long = i % 2 ? .6 : 1; for (let d = 6 + f * 5; d < L * long; d += 2) { g.fillStyle = d > L * long - 8 ? AIR.b : AIR.w; g.fillRect(ev(q.x + cos(b) * d), ev(q.y + sin(b) * d), f < 2 ? 4 : 2, f < 2 ? 4 : 2); } } }
    circle(g, q.x, q.y, 10 + f * 9, f < 4 ? AIR.w : AIR.b, f > 3 ? 3 : 0, f); circle(g, q.x, q.y, 6 + f * 7, AIR.a, 4, f);
  }
  // the paw let fly: it grows as it goes, leaves rings and fainter paws behind, and bursts where it ends
  function flight(g, q, now) {
    const t = (now - q.t0) / 1000, range = q.great ? REPEL.great.range : REPEL.range, end = range / REPEL.speed, c = cos(q.a), s = sin(q.a), big = q.great ? 84 : 58;
    const front = min(range, t * REPEL.speed), x = q.x + c * front, y = q.y + s * front, size = round(big * (.55 + .45 * min(1, front / 90)) / 2) * 2;
    // rings left standing in the air along the way
    for (let d = 30, i = 0; d < front; d += 36, i++) { const old = t - d / REPEL.speed; if (old > .2) continue; ring(g, q.x + c * d, q.y + s * d, (q.great ? 22 : 15) + old * 130, q.a, old < .07 ? AIR.w : old < .13 ? AIR.a : AIR.b); }
    if (t < end + .06) {
      // the air torn open behind it
      for (let i = -3; i <= 3; i++) { const off = i * size * .15, L = min(front, 80 - abs(i) * 14 + rnd(i + floor(now / 50)) * 24); g.fillStyle = i % 2 ? AIR.a : AIR.w; for (let j = size * .45; j < size * .45 + L; j += 2) if ((floor(j / 2) + i + floor(now / 40)) % 6) g.fillRect(ev(x - c * j - s * off), ev(y - s * j + c * off), 2, 2); }
      for (const [back, k] of [[64, .42], [36, .66]]) if (front > back) stamp(g, x - c * back, y - s * back, round(size * k / 2) * 2, UP, true);
      stamp(g, x, y, size, UP, false);
      circle(g, x, y, size * .68 + (floor(now / 40) % 2) * 3, AIR.a, 3, floor(now / 40));
    } else {
      const f = floor((t - end - .06) / .045); if (f > 6) return;
      if (f < 4) stamp(g, x, y, size + f * 8, UP, true);
      circle(g, x, y, size * .7 + f * 10, f < 3 ? AIR.w : AIR.b, f > 2 ? 3 : 0, f);
      for (let i = 0; i < (q.great ? 30 : 18); i++) { const b = rnd(i + 3) * PI * 2, r = size * .4 + f * (5 + 6 * rnd(i + 17)), w = f < 3 && i % 3 === 0 ? 4 : 2; g.fillStyle = AIR.d; g.fillRect(ev(x + cos(b) * r) + 2, ev(y + sin(b) * r) + 2, w, w); g.fillStyle = i % 2 ? AIR.a : AIR.b; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r), w, w); }
    }
  }
  const GUARDS = new Map(), SHOTS = [], CLASHES = [];
  function stance(p, m, o, now, me) {
    let G = GUARDS.get(p);
    if (!G || G.m !== m || p.t < G.t - .1) GUARDS.set(p, G = { m, t0: now, fk: me ? p.nkC | 0 : (p.fk && p.fk[0]) | 0, great: false, shot: false, x: 0, y: 0 });
    G.t = p.t; G.seen = now; G.o = o;
    const c = cos(p.face), s = sin(p.face); G.x = p.x + c * 24; G.y = p.y - 24 + s * 18;
    const n = me ? p.nkC | 0 : (p.fk && p.fk[0]) | 0;
    if (n !== G.fk) { G.fk = n; G.great = true; CLASHES.push({ x: G.x, y: G.y, t0: now }); }
    if (!G.shot && p.t >= m.wu + m.act) { G.shot = true; SHOTS.push({ p, x: p.x + c * 18, y: p.y - 24 + s * 12, a: p.face, great: G.great, t0: now, floor: p.y }); }
  }

  // ---------- Paw Launch in pictures ----------
  const RUSHES = new Map(), TRAILS = [];
  // a ring lying on the ground, broken into arcs
  function flat(g, x, y, r, col, gap, turn) { const n = max(12, round(r * 1.5)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r * .45), r < 30 ? 2 : 4, 2); } }
  const puffs = (g, x, y, f, n, seed, up) => { for (let i = 0; i < n; i++) { const b = rnd(i + seed) * PI * 2, r = 8 + f * (4 + 5 * rnd(i + seed + 7)), w = f < 3 ? 4 : 2; const X = ev(x + cos(b) * r), Y = ev(y + sin(b) * r * .45 - (up ? f * 2 * rnd(i + 2) : 0)); g.fillStyle = AIR.d; g.fillRect(X + 2, Y + 2, w, w); g.fillStyle = i % 3 ? AIR.a : AIR.w; g.fillRect(X, Y, w, w); } };
  const EARTH = ['#e8d3a0', '#b08a58', '#6e5034'];
  const dot = (g, x, y, w, col) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, w); };
  // the ground broken open: jagged lines running out from one point
  function cracks(g, x, y, k, n, len, seed) {
    for (let i = 0; i < n; i++) { let a = i / n * PI * 2 + rnd(i + seed) * .7, X = x, Y = y; const L = len * (.5 + rnd(i + seed + 3)) * min(1, k * 5);
      for (let d = 0; d < L; d += 2) { if (d % 8 === 0) a += (rnd(d + i * 7 + seed) - .5) * 1.1; X += cos(a) * 2; Y += sin(a) * 1; if (k > .7 && (d + i) % 6 < 2) continue; dot(g, X, Y + 2, 2, EARTH[0]); dot(g, X, Y, d < L * .5 ? 4 : 2, EARTH[2]); } }
  }
  // lumps of earth thrown up, that fall back
  function rocks(g, x, y, age, n, seed, r0 = 0) {
    const t = age / 1000; if (t > .6) return;
    for (let i = 0; i < n; i++) { const b = rnd(i + seed) * PI * 2, v = 40 + 110 * rnd(i + seed + 11), up = 120 + 130 * rnd(i + seed + 23), h = up * t - 420 * t * t; if (h < 0) continue; const d = v * t + r0 * (.5 + rnd(i + seed + 31)), X = x + cos(b) * d, Y = y + sin(b) * d * .45 - h, w = i % 3 ? 4 : 6; dot(g, X - 2, Y - 2, w + 4, EARTH[2]); dot(g, X, Y, w, EARTH[1]); dot(g, X, Y, 2, EARTH[0]); }
  }
  // long points of light flung out of a blow
  function rays(g, x, y, f, n, r0, len, seed) {
    for (let i = 0; i < n; i++) { const b = i / n * PI * 2 + rnd(i + seed) * .4, near = r0 + f * 13, far = near + len * (.4 + rnd(i + seed + 5)) * (1 - f / 7); for (let d = near; d < far; d += 2) { const u = (d - near) / (far - near || 1); dot(g, x + cos(b) * d, y + sin(b) * d * .8, u < .5 && f < 3 ? 4 : 2, u < .55 ? AIR.w : AIR.b); } }
  }
  // getting ready: rings of air crash inward, the ground cracks, and a great paw is squeezed small and white behind the pirate's back
  function wind(g, R, now) {
    const age = now - R.t0, k = floor(age / DRAW), u = clamp(age / ((R.m.wu || .38) * 1000), 0, 1), x = R.x - cos(R.a) * 26, y = R.y - 22 - sin(R.a) * 18;
    const size = u < .72 ? [20, 40, 58, 72, 80, 84, 84][min(6, k)] : [70, 52, 38, 28][min(3, floor((u - .72) / .07))];
    cracks(g, R.x, R.y, u * .6, 9, 34, 3);
    for (let i = 0; i < 3; i++) { const q = (age / 210 + i / 3) % 1; circle(g, x, y, 82 * (1 - q) + 12, q > .6 ? AIR.w : AIR.b, q > .6 ? 0 : 4, k); flat(g, R.x, R.y, 62 * (1 - q) + 8, q > .5 ? AIR.a : AIR.b, 3, k + i); }
    motes(g, x, y, 36, 88, AIR.d, age / 170); motes(g, x, y, 24, 70, AIR.w, age / 140); motes(g, x + 3, y, 14, 60, AIR.b, age / 120);
    stamp(g, x, y, size, UP, false);
    // the air catching light as it is crushed
    if (u > .45) for (let i = 0; i < 7; i++) { let b = rnd(i + floor(now / 60) * 5) * PI * 2, d = size * .45, X = x + cos(b) * d, Y = y + sin(b) * d; for (let n = 0; n < 4; n++) { b += (rnd(n + i + floor(now / 60)) - .5) * 1.8; for (let m = 0; m < 4; m++) { X += cos(b) * 2; Y += sin(b) * 2; dot(g, X, Y, 2, n < 2 ? AIR.w : AIR.b); } } }
    if (u > .86) rays(g, x, y, 1, 14, size * .3, 30, 9);
    for (let i = 0; i < 12; i++) { const q = (age / 300 + rnd(i + 2)) % 1, b = rnd(i + 8) * PI * 2, r = 30 - q * 14; dot(g, R.x + cos(b) * r, R.y + sin(b) * r * .4 - q * 34, i % 3 ? 2 : 4, i % 2 ? EARTH[1] : AIR.a); }
  }
  // the air the pirate drags behind: a comet's tail, edge outward to a white heart, eaten away from where it started
  function tail(g, q, age, ran, now) {
    const c = cos(q.a), s = sin(q.a), from = ran * clamp((age - 260) / 400, 0, 1), y0 = q.y - 22, fade = 1 - clamp((age - 340) / 320, 0, 1);
    if (ran - from < 4 || fade <= 0) return;
    for (const [k, col] of [[1.25, AIR.d], [1, AIR.b], [.66, AIR.a], [.32, AIR.w]]) {
      g.fillStyle = col;
      for (let j = from; j < ran; j += 2) { const u = (j - from) / (ran - from), h = (4 + 22 * u ** .6) * k * fade * (1 + .22 * sin(j / 9 - now / 40)); for (let o = -h; o <= h; o += 2) g.fillRect(ev(q.x + c * j - s * o), ev(y0 + s * j + c * o), 3, 3); }
    }
    // two threads of air wound round it
    for (const side of [0, PI]) for (let j = from; j < ran; j += 4) { const o = sin(j / 15 - now / 55 + side) * 30 * fade; dot(g, q.x + c * j - s * o, y0 + s * j + c * o, o > 0 ? 4 : 2, side ? AIR.w : AIR.b); }
    // splinters of speed far out to the sides
    for (let i = 0; i < 18; i++) { const o = (i % 2 ? 1 : -1) * (24 + rnd(i + q.seed) * 26), a0 = from + rnd(i + q.seed + 4) * max(1, ran - from), L = 14 + rnd(i + q.seed + 8) * 30; for (let j = a0; j < min(ran, a0 + L * fade); j += 2) dot(g, q.x + c * j - s * o, y0 + s * j + c * o, 2, i % 3 ? AIR.w : AIR.a); }
  }
  // the wall of pushed air in front of the pirate while they fly
  function bow(g, q, now) {
    const x = q.tx, y = q.ty - 22, step = floor(now / 35);
    for (const [r, w, col, span] of [[20, 4, AIR.w, 1.5], [28, 4, AIR.a, 1.35], [36, 2, AIR.b, 1.15]]) for (let i = -16; i <= 16; i++) { const b = i / 16 * span, d = r - abs(b) * 5 + (step % 2) * 2; if (abs(i) > 12 && (i + step) % 2) continue; dot(g, x + cos(q.a + b) * d, y + sin(q.a + b) * d, w, col); }
  }
  // left behind: the takeoff, the tail, the furrow in the ground
  function trail(g, q, now) {
    const age = now - q.t0, f = floor(age / 45), c = cos(q.a), s = sin(q.a), ran = hypot(q.tx - q.x, q.ty - q.y);
    cracks(g, q.x, q.y, .1 + age / 1300, 11, 46, q.seed);
    for (let d = 16; d < ran; d += 12) { if (age > 500 + d * 2) continue; const o = (rnd(d + q.seed) - .5) * 14, X = q.x + c * d - s * o, Y = q.y + s * d + c * o * .5; dot(g, X, Y, 6, EARTH[2]); dot(g, X, Y - 2, 4, EARTH[1]); if (age < 320) { const h = 6 + rnd(d) * 14 + age * .04; dot(g, X - s * 10, Y - h * .5, 4, AIR.a); dot(g, X + s * 10, Y - h, 2, EARTH[0]); } }
    if (f < 11) { const x = q.x - c * 26, y = q.y - 22 - s * 18; if (f < 6) stamp(g, x, y, 76 + f * 16, UP, f > 1); circle(g, x, y, 30 + f * 15, f < 3 ? AIR.w : AIR.b, f > 3 ? 3 : 0, f); circle(g, x, y, 22 + f * 12, AIR.a, 4, f); if (f < 7) { ring(g, x + c * f * 9, y + s * f * 9, 36 + f * 10, q.a, f < 3 ? AIR.w : AIR.b); rays(g, x, y, f, 18, 26, 56, q.seed + 2); } puffs(g, q.x, q.y, f, 22, q.seed, true); flat(g, q.x, q.y, 18 + f * 12, f < 4 ? AIR.w : AIR.b, f > 3 ? 3 : 0, f); }
    rocks(g, q.x, q.y, age, 14, q.seed);
    if (age < 420) for (let d = 36, i = 0; d < ran; d += 40, i++) ring(g, q.x + c * d, q.y - 22 + s * d, 24 + age * .11 - i, q.a, age < 140 ? AIR.w : age < 280 ? AIR.a : AIR.b);
    if (q.t1 === 1e12) bow(g, q, now);
  }
  // the pirate as they were a moment ago, fading away
  function ghost(g, G, now) {
    const age = now - G.t0; if (age > 300) return;
    const R = window.PX.paint(G.s, G.o); window.PX.stand(g, R, G.x, G.y, age < 100 ? AIR.w : age < 200 ? AIR.b : AIR.d, .85 * (1 - age / 300));
  }
  // a paw stamped on whoever was flown through: it sits a moment, then goes off
  function mark(g, M, now) {
    const age = now - M.t0, x = M.e.x, y = M.e.y - 20;
    if (age < 190) { stamp(g, x, y, [18, 30, 24, 24][min(3, floor(age / DRAW))], UP, false); circle(g, x, y, 30 - age / 12, AIR.w, 3, floor(age / DRAW)); return; }
    const f = floor((age - 190) / 45); if (f > 6) return;
    if (f < 4) stamp(g, x, y, 34 + f * 10, UP, f > 0);
    rays(g, x, y, f, 12, 10, 36, floor(M.t0) % 31); circle(g, x, y, 14 + f * 9, f < 3 ? AIR.w : AIR.b, f > 2 ? 3 : 0, f);
  }
  // the landing: the air carried along comes down all at once
  function arrive(g, q, now) {
    const age = now - q.t1, f = floor(age / 45); if (f < 0 || age > 900) return;
    cracks(g, q.tx, q.ty, .1 + age / 1100, 13, 52, q.seed + 17);
    if (f <= 9) {
      if (f < 7) stamp(g, q.tx, q.ty - 24, 62 + f * 18, UP, true);
      for (const [k, col] of [[1, f < 4 ? AIR.w : AIR.b], [.72, AIR.a], [.46, AIR.b]]) flat(g, q.tx, q.ty, (18 + f * 12) * k, col, f > 4 ? 3 : 0, f);
      if (f < 6) { circle(g, q.tx, q.ty - 20, 18 + f * 11, f < 3 ? AIR.w : AIR.b, f > 2 ? 4 : 0, f); rays(g, q.tx, q.ty - 20, f, 20, 22, 60, q.seed + 40); }
      puffs(g, q.tx, q.ty, f, 26, q.seed + 31, true);
    }
    rocks(g, q.tx, q.ty, age, 18, q.seed + 50);
  }
  // the whole screen blinks at the takeoff and at the landing
  function flash(g, now, W) {
    let a = 0; for (const q of TRAILS) { if (hypot(q.tx - W.player.x, q.ty - W.player.y) > 420) continue; if (now - q.t0 < 90) a = max(a, .4 * (1 - (now - q.t0) / 90)); if (now >= q.t1 && now - q.t1 < 70) a = max(a, .28 * (1 - (now - q.t1) / 70)); }
    for (const q of PEARLS) { const d = now - q.t0 - URSUS.fuse * 1000; if (d >= 130 && d < 320 && hypot(q.tx - W.player.x, q.ty - W.player.y) < 420) a = max(a, .7 * (1 - (d - 130) / 190)); }
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#ffe9f4'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
  }
  function rush(p, m, s, o, fx, now) {
    let R = RUSHES.get(p);
    if (!R || R.m !== m || p.t < R.t - .1) RUSHES.set(p, R = { m, t0: now, a: p.face, x: p.x, y: p.y, q: null, last: null });
    R.t = p.t; R.seen = now; R.a = p.face;
    if (p.t < m.wu) { R.x = p.x; R.y = p.y; return; }
    if (!R.q) TRAILS.push(R.q = { p, x: R.x, y: R.y, tx: p.x, ty: p.y, a: R.a, t0: now, t1: 1e12, seed: floor(now) % 89, ghosts: [], marks: [], done: new Set() });
    const q = R.q;
    if (p.t < m.wu + m.act + .05) {
      q.tx = p.x; q.ty = p.y;
      if (!R.last || hypot(p.x - R.last.x, p.y - R.last.y) > 24) q.ghosts.push(R.last = { x: p.x, y: p.y - ((fx && fx.lift) || 0), s: { ...s }, o: { ...o }, t0: now });
    } else if (q.t1 === 1e12) q.t1 = now;
  }
  // whoever stands on the path gets a paw stamped on them
  function stampMarks(q, now, W) {
    if (now - q.t0 > 420) return;
    const c = cos(q.a), s = sin(q.a), ran = hypot(q.tx - q.x, q.ty - q.y);
    for (const e of W.enemies()) { if (!e.alive || q.done.has(e)) continue; const dx = e.x - q.x, dy = e.y - q.y, along = dx * c + dy * s; if (along < -e.r || along > ran + e.r || abs(dy * c - dx * s) > DASH.half + e.r + 4) continue; q.done.add(e); q.marks.push({ e, t0: now }); }
  }

  // ---------- Ursus Shock in pictures ----------
  const SHOCKS = new Map(), PEARLS = [];
  // a ball of pressed air: a faint body, a hard rim, a shine high on one side and streaks running round it
  function sphere(g, x, y, r, now, faint) {
    const was = g.globalAlpha; g.globalAlpha = was * faint; g.fillStyle = AIR.a;
    for (let j = -r; j <= r; j += 2) { const w = Math.sqrt(max(0, r * r - j * j)); g.fillRect(ev(x - w), ev(y + j), ev(w * 2), 2); }
    g.globalAlpha = was;
    circle(g, x, y, r + 2, AIR.d, 0, 0); circle(g, x, y, r, AIR.b, 0, 0); if (r > 14) circle(g, x, y, r - 3, AIR.a, 6, floor(now / 40));
    for (let i = 0; i < 10; i++) { const a = -2.5 + i * .09; dot(g, x + cos(a) * r * .76, y + sin(a) * r * .76, i > 2 && i < 8 && r > 20 ? 4 : 2, AIR.w); }
    for (let k = 0; k < 5; k++) { const a0 = now / (150 + k * 30) * (k % 2 ? 1 : -1) + k * 1.3, rr = r * (.5 + .13 * k) + 4, tilt = k * .7; for (let i = 0; i < 16; i++) { const a = a0 + i * .08, u = cos(a) * rr, v = sin(a) * rr * .38; dot(g, x + u * cos(tilt) - v * sin(tilt), y + u * sin(tilt) + v * cos(tilt), i > 10 ? 4 : 2, i > 10 ? AIR.w : AIR.b); } }
  }
  // the small paw: born on the palm, then bobbing slowly over to the enemy with a soft halo
  function charge(g, q, now) {
    const u = clamp((now - q.t0) / 1000 / q.m.wu, 0, 1), x = q.x + cos(q.a) * 30, y = q.y - 30 + sin(q.a) * 20, step = floor(now / 70);
    const size = round((6 + 20 * u) / 2) * 2;
    motes(g, x, y, 8, 34, AIR.w, u * 2); circle(g, x, y, 26 - 12 * u, AIR.b, 4, step);
    stamp(g, x, y, size, UP, false);
  }
  const where = (q, k) => { const u = clamp(k / URSUS.drift, 0, 1), e = u * u * (3 - 2 * u) * .5 + u * .5, x0 = q.x + cos(q.a) * 30, y0 = q.y - 30 + sin(q.a) * 20; return [x0 + (q.tx - x0) * e, y0 + (q.ty - 28 - y0) * e + sin(k * 7) * 4 * (1 - u)]; };
  function pearl(g, q, k, now) {
    const [x, y] = where(q, k), step = floor(now / 70), last = k > URSUS.drift;
    flat(g, x, y + 30, 9, AIR.d, 3, step);
    for (let i = 1; i < 7; i++) { if (k - i * .09 < 0) break; const [a, b] = where(q, k - i * .09); dot(g, a, b + (i % 2) * 4 - 2, i < 3 ? 4 : 2, i % 2 ? AIR.w : AIR.b); }
    circle(g, x, y, 17 + (step % 3) * 2, AIR.b, 4, step);
    stamp(g, x, y, last ? [24, 18, 14, 30][floor(now / 50) % 4] : 26 + (step % 2) * 2, UP, false);
    // the breath before it goes: everything is drawn into the paw
    if (last) { motes(g, x, y, 20, 90, AIR.w, (k - URSUS.drift) * 5); for (let i = 0; i < 2; i++) { const u = ((k - URSUS.drift) * 5 + i / 2) % 1; circle(g, x, y, 80 * (1 - u) + 12, AIR.w, 0, 0); } }
  }
  // a jagged bolt running out from the middle
  function bolt(g, x, y, a, r0, r1, seed, col) {
    let X = x + cos(a) * r0, Y = y + sin(a) * r0 * .75;
    for (let d = r0, n = 0; d < r1; d += 10, n++) { const t = a + (rnd(seed + n) - .5) * 2; for (let m = 0; m < 5; m++) { X += (cos(a) + cos(t)) * 1.1; Y += (sin(a) + sin(t)) * .8; dot(g, X, Y, d < r0 + (r1 - r0) * .6 ? 4 : 2, col); dot(g, X + 2, Y + 2, 2, AIR.b); } }
  }
  // the ground takes the shape of the paw
  function print(g, x, y, size, step) {
    for (const [px, py, rx, ry] of PADS) { const cx = x + py * size, cy = y - px * size * .55, a = rx * size * .95, b = ry * size * .55; g.fillStyle = step % 2 ? EARTH[2] : '#5a3f2c';
      for (let j = -b; j <= b; j += 2) { const w = a * Math.sqrt(max(0, 1 - (j * j) / (b * b || 1))); g.fillRect(ev(cx - w), ev(cy + j), ev(w * 2), 2); } }
  }
  const SMALL = [[-96, -14, .14], [88, 22, .2], [-30, 56, .28], [46, -52, .34], [-78, 40, .42], [104, -30, .46], [6, 70, .52], [-52, -58, .58]];
  // the burst: all of it at once, then smaller ones going off all round
  function boom(g, q, k, now) {
    const f = floor(k / .05), x = q.tx, y = q.ty - 28, R = URSUS.radius, step = floor(now / 45);
    if (k > .25) { const was = g.globalAlpha; g.globalAlpha = was * .6 * (1 - clamp((k - 1.1) / .6, 0, 1)); print(g, q.tx, q.ty + 8, 74, 0); g.globalAlpha = was; }
    cracks(g, q.tx, q.ty, .1 + k / 1.6, 13, R * .95, q.seed);
    for (const [late, col] of [[0, AIR.w], [.05, AIR.a], [.11, AIR.b], [.2, AIR.w], [.32, AIR.b], [.5, AIR.a]]) { const u = (k - late) / .65; if (u > 0 && u < 1) { const rr = 24 + (R * 2.3 - 24) * (1 - (1 - u) ** 3); flat(g, q.tx, q.ty, rr, col, u > .6 ? 3 : 0, f); flat(g, q.tx, q.ty, rr - 5, col, u > .35 ? 4 : 0, f); flat(g, q.tx, q.ty, rr - 10, col, u > .2 ? 5 : 2, f); } }
    if (f < 16) { const rr = [46, 98, 134, 152, 162, 170, 176, 180, 184, 188, 190, 192, 194, 196, 198, 200][f]; if (f < 10) sphere(g, x, y, rr, now, [.95, .8, .62, .5, .4, .3, .22, .15, .1, .06][f]); else circle(g, x, y, rr, AIR.b, 3, f); if (f < 11) stamp(g, x, y, [100, 210, 270, 290, 300, 306, 310, 312, 314, 316, 318][f], UP, f > 2); }
    if (f < 6) rays(g, x, y, f, 44, 60, 190, q.seed + 3);
    if (f < 7) { circle(g, x, y, 46 + f * 16, AIR.w, 0, 0); circle(g, x, y, 40 + f * 16, AIR.w, 0, 0); }
    if (k < .55 && !(f > 5 && step % 3 === 0)) for (let i = 0; i < 9; i++) bolt(g, x, y, i / 9 * PI * 2 + rnd(i + step) * .6, 30 + f * 10, 90 + f * 20 + 40 * rnd(i + step + 5), i * 31 + step * 7, i % 2 ? AIR.w : '#fff3a8');
    // a pillar of air thrown straight up
    if (k > .16 && k < 1) { const w = 96 * (1 - (k - .16) / .84) * (step % 2 ? 1 : .86), top = 320 * min(1, (k - .16) * 8), was = g.globalAlpha; for (const [m, col, al] of [[1, AIR.b, .5], [.68, AIR.a, .75], [.34, AIR.w, 1]]) { g.globalAlpha = was * al; g.fillStyle = col; for (let j = 0; j < top; j += 4) { const half = w * m / 2 * (1 + .25 * sin(j / 17 - k * 40)); g.fillRect(ev(x - half), ev(y - j), ev(half * 2), 4); } } g.globalAlpha = was; for (let i = 0; i < 26; i++) dot(g, x + (rnd(i + 3) - .5) * w * 2.4, y - ((rnd(i + 9) * 300 + k * 700) % 300), i % 3 ? 2 : 4, AIR.w); }
    // smaller blasts, one after another
    SMALL.forEach(([dx, dy, late], i) => { const t = k - late; if (t < 0 || t > .5) return; const n = floor(t / .05), X = x + dx, Y = y + dy;
      if (n < 6) { sphere(g, X, Y, [18, 34, 44, 50, 54, 56][n], now, [.9, .65, .45, .3, .2, .1][n]); circle(g, X, Y, [8, 18, 26, 32, 36, 38][n], AIR.w, 0, 0); }
      if (n < 4) rays(g, X, Y, n, 14, 14, 56, q.seed + i);
      circle(g, X, Y, 14 + 70 * (1 - (1 - t / .5) ** 2), t < .2 ? AIR.w : AIR.b, t > .25 ? 3 : 0, n);
      puffs(g, X, Y + 14, n, 14, q.seed + i * 9, true); });
    // splinters of air thrown far
    for (let i = 0; i < 14; i++) { const u = (k - .06) / .8; if (u <= 0 || u >= 1) continue; const a = i / 14 * PI * 2 + .3, d = 50 + (170 + 40 * (i % 2)) * (1 - (1 - u) ** 2), X = x + cos(a) * d, Y = y + sin(a) * d * .7; for (let n = 0; n < (u < .6 ? 9 : 5); n++) dot(g, X - cos(a) * n * 5, Y - sin(a) * n * 3.5, n < 4 ? 4 : 2, n < 4 ? AIR.w : AIR.b); }
    if (f < 18) puffs(g, q.tx, q.ty, f, 70, q.seed + 5, true);
    if (k > .12) rocks(g, q.tx, q.ty, k * 1000, 34, q.seed + 21, 60);
    if (k > .3) rocks(g, q.tx, q.ty, (k - .3) * 1000, 18, q.seed + 57, 90);
    // what is left of the air, sinking
    if (k > .5 && k < 1.7) for (let i = 0; i < 70; i++) { const a = rnd(i + 2) * PI * 2, d = rnd(i + 50) * R * 1.3, Y = y + sin(a) * d * .6 - 50 + (k - .5) * (30 + 40 * rnd(i)); if (k > 1.2 && (i + floor(now / 60)) % 2) continue; dot(g, q.tx + cos(a) * d, min(q.ty + sin(a) * d * .4, Y), i % 4 ? 2 : 4, i % 3 ? AIR.a : AIR.b); }
  }
  // the two frames of the blow itself: the world black with the paw white, then the other way round
  function impact(g, now, W) {
    for (const q of PEARLS) { const d = now - q.t0 - URSUS.fuse * 1000; if (d < 0 || d >= 130 || hypot(q.tx - W.player.x, q.ty - W.player.y) >= 420) continue;
      const [cx, cy] = W.camera(), x = q.tx, y = q.ty - 28, black = d < 70, was = g.globalAlpha; g.globalAlpha = was * .92; g.fillStyle = black ? '#120614' : '#fff4fa'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
      const col = black ? '#ffffff' : '#4a1c48';
      for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2 + rnd(i) * .1; for (let r = 70 + rnd(i + 4) * 50; r < 420; r += 4) dot(g, x + cos(a) * r, y + sin(a) * r, r > 200 ? 4 : 2, col); }
      for (const [px, py, rx, ry] of PADS) { g.fillStyle = col; const X = x + py * 120, Y = y - px * 120; for (let j = -rx * 120; j <= rx * 120; j += 2) { const w = ry * 120 * Math.sqrt(max(0, 1 - (j / (rx * 120)) ** 2)); g.fillRect(ev(X - w), ev(Y + j), ev(w * 2), 2); } }
    }
  }
  function ursus(p, m, now, me) {
    let G = SHOCKS.get(p);
    if (!G || G.m !== m || p.t < G.t - .1) SHOCKS.set(p, G = { m, t0: now - p.t * 1000, a: p.face, x: p.x, y: p.y, q: null });
    G.t = p.t; G.seen = now; G.a = p.face;
    if (p.t >= m.wu && !G.q) { const tx = me ? p.nkX : p.fk && p.fk[1], ty = me ? p.nkY : p.fk && p.fk[2]; if (tx || ty) PEARLS.push(G.q = { p, me, x: p.x, y: p.y, a: p.face, tx, ty, t0: now, seed: floor(now) % 83 }); }
  }
  // the world darkens while the paw holds its breath
  function dim(g, now, W) {
    let a = 0;
    for (const q of PEARLS) { const k = (now - q.t0) / 1000; if (hypot(q.tx - W.player.x, q.ty - W.player.y) >= 420) continue; a = max(a, k < URSUS.fuse ? .42 * clamp((k - URSUS.drift + .2) / .3, 0, 1) : .42 * (1 - clamp((k - URSUS.fuse - .5) / .6, 0, 1))); }
    if (a <= 0) return; const was = g.globalAlpha, [cx, cy] = W.camera(); g.globalAlpha = was * a; g.fillStyle = '#1a0a1c'; g.fillRect(cx - 40, cy - 40, 720, 440); g.globalAlpha = was;
  }

  // ================= the body: where the hands are, and when a blow lets go =================
  const SEEN = new WeakMap(); // pirate -> the blow last answered
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'nikyu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyuz') { stance(p, m, o, now, me); return false; }
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyuzz') { gather(p, m, now, me); return false; }
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyuxx') { leap(p, m, now); if (fx) fx.lift = (fx.lift || 0) + (p.z || 0); return false; }
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyucc') { if (!me) theirs(p, m, W); return false; }
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyux') { rush(p, m, s, o, fx, now); return false; }
    if (p.fruit === 'nikyu' && p.state === 'attack' && m && clip === 'cast:nikyuc') { ursus(p, m, now, me); return false; }
    if (!on || p.state !== 'attack' || !m || !(/^cast:nikyum/.test(clip || '') || /^light\d/.test(clip || ''))) return false;
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return false;
    const weapon = !/^cast:nikyum/.test(clip), big = weapon ? m.nk4 || (!me && m.c > 0 && m.c % 4 === 0) : clip === 'cast:nikyum4';
    if (weapon && !big) return false;
    const id = SEEN.get(p); if (id && id.m === m && p.t >= id.t) { id.t = p.t; return false; }
    SEEN.set(p, { m, t: p.t });
    const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = (fx && fx.lift) || 0;
    const at = (h) => [p.x + (h[0] - 24) * S * f, p.y + (h[1] - 61) * S - lift];
    const r = at(H.r), l = at(H.l), from = clip === 'cast:nikyum2' ? l : clip === 'cast:nikyum4' ? [(r[0] + l[0]) / 2, (r[1] + l[1]) / 2] : r;
    BURSTS.push({ p, x: from[0] + cos(p.face) * (big ? 14 : 8), y: from[1] + sin(p.face) * (big ? 10 : 6), a: p.face, big: !!big, t0: now, floor: p.y, seed: floor(now) % 97 });
    return false;
  }
  function things(add, g, now, W) {
    stormThings(add, g, now, W); stampThings(add, g, now, W); worldThings(add, g, now, W); auraThings(add, g, now, W);
    // the paw follows its enemy while it floats (a friend's comes over the network)
    for (const q of PEARLS) { if ((now - q.t0) / 1000 > URSUS.drift) continue; const tx = q.me ? q.p.nkX : q.p.fk && q.p.fk[1], ty = q.me ? q.p.nkY : q.p.fk && q.p.fk[2]; if (tx || ty) { q.tx = tx; q.ty = ty; } }
    for (const [p, G] of SHOCKS) { if (p.state !== 'attack' || now - G.seen > 200) { SHOCKS.delete(p); continue; } if (!G.q) add(p.y + (sin(G.a) > -.3 ? 50 : -1), () => charge(g, G, now)); }
    for (let i = PEARLS.length - 1; i >= 0; i--) { const k = (now - PEARLS[i].t0) / 1000; if (k > URSUS.fuse + 1.8 || k < 0) PEARLS.splice(i, 1); }
    for (const q of PEARLS) { const k = (now - q.t0) / 1000; if (k < URSUS.fuse) add(q.ty + 60, () => pearl(g, q, k, now)); else add(q.ty + 90, () => boom(g, q, k - URSUS.fuse, now)); }
    for (let i = BURSTS.length - 1; i >= 0; i--) if (now - BURSTS[i].t0 > LIFE || now < BURSTS[i].t0) BURSTS.splice(i, 1);
    for (const q of BURSTS) add(q.floor + (sin(q.a) > -.3 ? 64 : -1), () => burst(g, q, now));
    // the palm's guard lasts while the gesture does
    for (const [p, G] of GUARDS) { if (p.state !== 'attack' || now - G.seen > 200) { GUARDS.delete(p); continue; } if (!G.shot) add(p.y + (sin(p.face) > -.3 ? 40 : -1), () => guard(g, G, now)); }
    for (let i = SHOTS.length - 1; i >= 0; i--) if (now - SHOTS[i].t0 > 700 || now < SHOTS[i].t0) SHOTS.splice(i, 1);
    for (const q of SHOTS) add(q.floor + (sin(q.a) > -.3 ? 90 : -1), () => flight(g, q, now));
    for (let i = CLASHES.length - 1; i >= 0; i--) if (now - CLASHES[i].t0 > 300 || now < CLASHES[i].t0) CLASHES.splice(i, 1);
    for (const q of CLASHES) add(q.y + 200, () => clash(g, q, now));
    for (const [p, R] of RUSHES) { if (p.state !== 'attack' || now - R.seen > 200) { if (R.q && R.q.t1 === 1e12) R.q.t1 = now; RUSHES.delete(p); continue; } if (!R.q) add(R.y - 1, () => wind(g, R, now)); }
    for (let i = TRAILS.length - 1; i >= 0; i--) if (now - TRAILS[i].t0 > 1500 || now < TRAILS[i].t0) TRAILS.splice(i, 1);
    for (const q of TRAILS) { stampMarks(q, now, W); for (const M of q.marks) add(M.e.y + 60, () => mark(g, M, now)); add(min(q.y, q.ty) - 6, () => trail(g, q, now)); add(max(q.y, q.ty) + 4, () => tail(g, q, now - q.t0, hypot(q.tx - q.x, q.ty - q.y), now)); for (const G of q.ghosts) add(G.y - 1, () => ghost(g, G, now)); add(q.ty - 2, () => arrive(g, q, now)); }
  }

  const stampMove = K.move('Sky Stamp', 'You kick off a pad of air into the sky and come down as a paw as wide as a field. Everyone round where you land is struck.', 'nikyuxx', 520, [.35, .8, .45], 40, 160, 14, { parts: 'nikyustamp', short: 'Stamp', icon: 'nikyu_launch', knock: 220, radius: 0 });
  const worldMove = K.move('Giant Ursus Shock', 'You gather the air of the whole sea into one paw as big as the island, press it small, and let it go.', 'nikyucc', 900, [.5, 2.6, .6], 60, 240, 26, { parts: 'nikyuworld', short: 'Ursus', icon: 'nikyu_shock', knock: 260, radius: 0 });
  const repelMove = K.move('Repel', 'You raise a palm. A blow that meets it does nothing to you and goes back as a great paw of air. If nothing meets it, a paw of air flies ahead.', 'nikyuz', 190, [.2, .45, .4], 22, 60, 7, { parts: 'nikyurepel', short: 'Repel', icon: 'nikyu_repel', knock: 100, radius: 0 });
  const launchMove = K.move('Paw Launch', 'You push yourself off with your own paws and shoot forward through whoever is in the way, bursting the air where you arrive. Nothing can touch you in flight.', 'nikyux', 240, [.4, .28, .4], 30, 90, 11, { parts: 'nikyulaunch', short: 'Launch', icon: 'nikyu_launch', knock: 110, radius: 0 });
  const shockMove = K.move('Ursus Shock', 'A small paw of air leaves your palm and floats slowly to the enemy. Then it blows up over everything around.', 'nikyuc', 460, [.5, .2, .6], 45, 140, 20, { parts: 'nikyushock', short: 'Ursus', icon: 'nikyu_shock', knock: 140, radius: 0 });
  const stormMove = K.move('Palm Storm', 'Both palms strike the air faster than the eye: a storm of great paws tears forward, then one greater than all of them.', 'nikyuzz', 420, [.4, 1.35, .35], 36, 100, 10, { parts: 'nikyustorm', short: 'Storm', icon: 'nikyu_repel', knock: 14, radius: 0 });

  K.add({
    id: 'nikyu',
    fruit: {
      name: 'Nikyu Nikyu no Mi', type: 'Paramecia', rarity: 'epic', color: '#f7a8cc', dark: '#8a3a68', role: 'Repulsion and mobility',
      moves: [repelMove, launchMove, shockMove], awake: [stormMove, stampMove, worldMove],
      passive: 'Paw pads push off the ground itself: your dodge goes 15% further.', desc: 'A rose-coloured fruit that nothing seems able to rest on.',
    },
    icons: { nikyu_shock: ['s...s...s', '.s..s..s.', '..sssss..', '..sSSSs..', 'sssSSSsss', '..sSSSs..', '..sssss..', '.s..s..s.', 's...s...s'], nikyu_launch: ['.........', '.ss......', 's.s..sss.', '....sSSSs', 'ssssSSSSs', '....sSSSs', 's.s..sss.', '.ss......', '.........'], nikyu_repel: ['.ss.s.ss.', 'ss.sss.ss', '.........', '..sssss..', '.sSSSSSs.', 'sSSSSSSSs', 'sSSSSSSSs', '.sSSSSSs.', '..sssss..'], fruit_nikyu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    casts, zoom, attack, veto, deal, hit, hurt, cast, tick, over: (g, now, W) => { worldOver(g, now, W); stampOver(g, now, W); stormOver(g, now, W); impact(g, now, W); flash(g, now, W); }, under: (g, now, W) => { dim(g, now, W); worldUnder(g, now, W); stormUnder(g, now, W); stampUnder(g, now, W); }, run: { 'cast:nikyuzz': storm, 'cast:nikyuxx': stampDown, 'cast:nikyucc': ursusBig, 'cast:nikyuz': repel, 'cast:nikyux': launch, 'cast:nikyuc': shock }, world, pack: (p) => (p.awake > 0 ? [p.nkC | 0, p.nkX | 0, p.nkY | 0, 1] : [p.nkC | 0, p.nkX | 0, p.nkY | 0]), gear: wake,
    hud: (p, F, W) => { const top = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < top && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${ceil(p.awake || 0)}.${ceil(p.awakeCd || 0)}`, body, things,
    style: 'Paw Strikes',
    reset: (p) => { down(p); ground(p); DROPS.length = 0; STORMS.length = 0; WORLDS.length = 0; if (p) p.awake = p.awakeCd = 0; GUARDS.delete(p); RUSHES.delete(p); SHOCKS.delete(p); for (const L of [BOMBS, PEARLS]) for (let i = L.length - 1; i >= 0; i--) if (L[i].p === p) L.splice(i, 1); for (const L of [BURSTS, SHOTS, TRAILS]) for (let i = L.length - 1; i >= 0; i--) if (L[i].p === p) L.splice(i, 1); }, leave: () => { DROPS.length = 0; STORMS.length = 0; WORLDS.length = 0; SHOCKS.clear(); PEARLS.length = 0; BOMBS.length = 0; GUARDS.clear(); RUSHES.clear(); TRAILS.length = 0; BURSTS.length = 0; SHOTS.length = 0; CLASHES.length = 0; },
    _: { BURSTS, SHOTS, GUARDS, CLASHES, TRAILS, BOMBS, PEARLS },
  });
})();
