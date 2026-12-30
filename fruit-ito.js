// Mare dei Sogni: the Ito Ito no Mi (String-String). Everything of this fruit goes in this file (and in files whose names begin with fruit-ito-), through FRUITKIT.add: see docs/fruits/ito.md
// Built one move at a time, each one shown to Nick first. So far: the basic attack, Z, Bullet Thread, X, Parasite, C, Birdcage, G, Sky Path, and the passive. Original drawings on the player's own pirate.
//
// The basic attack: strings from the fingers, with whatever you hold or nothing. Two slashes, a cross, and the claw of five strings.
// The technique key puts the plain weapon back.
'use strict';
(() => {
  const { PI, sin, cos, atan2, hypot, floor, round, min, max , abs} = Math;

  // ================= rules =================
  // m adds up to 4.2 (budget of the fruit standard: 3.5-4.6) · range = how far the strings reach (a katana reaches 32)
  const CUTS = [
    { wu: .1, act: .09, rec: .2, m: .8, stam: 9, stag: 8, lunge: 7, range: 58, arc: 100, sweep: 1, knock: 8 },
    { wu: .1, act: .09, rec: .2, m: .85, stam: 9, stag: 8, lunge: 7, range: 58, arc: 100, sweep: -1, knock: 8 },
    { wu: .14, act: .1, rec: .24, m: 1, stam: 11, stag: 14, lunge: 10, range: 62, arc: 110, sweep: 0, knock: 16 },
    { wu: .24, act: .12, rec: .38, m: 1.55, stam: 18, stag: 30, lunge: 16, range: 74, arc: 110, sweep: 0, knock: 40, last: 1 },
  ];
  function attack(kind, p) {
    if (kind !== 'light') return null;
    const n = p.combo % CUTS.length;
    return { cast: 'itocut' + (n + 1), mv: { ...CUTS[n], jetBlow: 1 } }; // jetBlow: no common weapon trail, the strings are their own picture
  }
  // Z, Bullet Thread: a bullet of wound thread from the fingertip. Whoever it hits is yanked to you. The greatest are not moved: they lose balance
  const BULLET = { range: 180, half: .5, fly: .08, pull: 120, stop: 30, strong: .55, time: .22 };
  const bullet = window.FRUITKIT.move('Bullet Thread', 'A bullet of wound thread from your fingertip, with whatever you hold. Whoever it hits is yanked to your feet. Captains are dragged only part of the way; the greatest do not move, but lose balance.', 'itobullet', 190, [.3, .18, .46], 20, 50, 6, { parts: 'itobullet', icon: 'ito_bullet', knock: 1 });
  const great = (t) => !!(t.def && (t.def.boss || t.def.figure));
  // the one it goes for: who you are locked on, otherwise the nearest enemy in front; a crate or a barrel only when there is nobody
  const aim = (p, list) => { let best = null, bd = 1e9; for (const t of list) { if (t.alive === false) continue; const dx = t.x - p.x, dy = t.y - p.y, d = hypot(dx, dy); if (d > BULLET.range + t.r) continue; let a = atan2(dy, dx) - p.face; a = atan2(sin(a), cos(a)); if (Math.abs(a) > BULLET.half + atan2(t.r, max(6, d))) continue; const v = t === p.lock ? 0 : d + (t.def ? 0 : 1000); if (v < bd) { bd = v; best = t; } } return best; };
  function use(i, a, W) { const p = W.player; if (i === 0 && !(p.fcd[0] > 0) && W.canAct()) { const t = aim(p, W.targets()); if (t) p.face = atan2(t.y - p.y, t.x - p.x); } return false; }
  function shoot(p, m, dt, W) {
    if (p.t >= m.wu && !m.aimed) { m.aimed = 1; m.at = aim(p, W.targets()); if (m.at) p.face = atan2(m.at.y - p.y, m.at.x - p.x); }
    if (m.done || p.t < m.wu + BULLET.fly) return; m.done = 1; if (m.at && m.at.alive) W.damage(m.at, m, atan2(m.at.y - p.y, m.at.x - p.x));
  }
  // the yank is a status, so that whoever runs the enemies moves them, for a guest too. v = how far (thousands) and which way (degrees)
  const pullTo = (t, x, y, far, W) => {
    const d = max(0, min(far, hypot(t.x - x, t.y - y))) * (W.strong(t) ? BULLET.strong : 1); if (d < 4) return null;
    return { k: 'ito_yank', time: BULLET.time, v: round(d) * 1000 + (round(atan2(y - t.y, x - t.x) * 180 / PI) + 360) % 360 };
  };
  function hit(t, m, ang, dmg, W) {
    if (!t.def) return null;
    if (m.parts === 'itopara' && !m.snap) return { k: 'ito_para', time: PARA.hold };
    if (great(t)) return null; const p = W.player;
    if (m.parts === 'itocage') { const c = m.cage, d = hypot(t.x - c.x, t.y - c.y); return d > c.r * .6 + 6 ? pullTo(t, c.x, c.y, min(CAGE.pull, d - c.r * .6), W) : null; } // the bars come in and take them along
    if (m.parts === 'itopara') { const [x, y] = m.mid, d = hypot(t.x - x, t.y - y); return d > PARA.gap ? pullTo(t, x, y, min(PARA.pull, d - PARA.gap), W) : null; }
    if (m.parts === 'itobullet') { const d = hypot(t.x - p.x, t.y - p.y); return d > BULLET.stop ? pullTo(t, p.x, p.y, min(BULLET.pull, d - BULLET.stop), W) : null; }
    return null;
  }
  const yank = (W, e, dt, mark) => { const sp = floor(mark.v / 1000) / BULLET.time * min(dt, BULLET.time), a = (mark.v % 1000) * PI / 180; W.walk(e, cos(a) * sp, sin(a) * sp); };
  // X, Parasite: strings seize everybody in front and hang them up like puppets. Then your hands close and dashes them all into each other
  const PARA = { range: 150, half: 1.15, hold: 1.6, snap: .45, grab: 60, crush: 130, pull: 120, gap: 14 };
  const parasite = window.FRUITKIT.move('Parasite', 'Strings seize everybody in front of you, with whatever you hold, and hang them up like puppets. Then you close your hand and dash them into each other. Captains shake it off sooner; the greatest only lose balance.', 'itopara', PARA.grab, [.35, .6, .35], 32, 40, 12, { parts: 'itopara', icon: 'ito_para', knock: 1 });
  const caught = (p, list) => list.filter((t) => { if (t.alive === false) return false; const dx = t.x - p.x, dy = t.y - p.y, d = hypot(dx, dy); if (d > PARA.range + t.r) return false; let a = atan2(dy, dx) - p.face; a = atan2(sin(a), cos(a)); return Math.abs(a) <= PARA.half + atan2(t.r, max(6, d)); });
  const middle = (L) => [L.reduce((a, t) => a + t.x, 0) / L.length, L.reduce((a, t) => a + t.y, 0) / L.length];
  function seize(p, m, dt, W) {
    if (p.t < m.wu) return;
    if (!m.seized) { m.seized = caught(p, W.targets()); for (const t of m.seized) W.damage(t, m, atan2(t.y - p.y, t.x - p.x)); }
    if (m.done || p.t < m.wu + PARA.snap) return; m.done = 1; const L = m.seized.filter((t) => t.alive !== false); if (!L.length) return;
    const crush = blow(W, m, PARA.crush, { stag: 40, snap: 1, mid: middle(L) }); for (const t of L) W.damage(t, crush, atan2(crush.mid[1] - t.y, crush.mid[0] - t.x));
  }
  const paraOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itopara';
  // a later blow of the same technique, with its own strength (the move carries the strength already worked out, so it is worked out again)
  const blow = (W, m, dmg, x) => ({ ...m, ...x, dmg, atk: W.abilityDamage(window.COMBAT.FRUITS.ito, { dmg }) });

  // C, Birdcage: a cage of strings comes down, shrinks, and cuts everybody inside, again and again. It stands by itself once it has landed
  // slices: when (seconds after it lands), damage, stagger. The last one is the crush
  const CAGE = { r0: 560, r1: 80, life: 3.2, flat: .62, pull: 120, after: .8, slices: [[0, 70, 30], [.4, 30, 8], [.8, 30, 8], [1.2, 30, 8], [1.6, 30, 8], [2, 30, 8], [2.4, 30, 8], [2.8, 30, 8], [3.2, 180, 50]] };
  const birdcage = window.FRUITKIT.move('Birdcage', 'Your grand technique: a cage of strings as wide as the island drops round you, with whatever you hold. It shrinks, drags everybody inside towards you and slices them again and again, and you are free to fight meanwhile.', 'itocage', 70, [.8, .25, .35], 48, 30, 24, { parts: 'itocage', icon: 'ito_cage', knock: 1 });
  const cageR = (t) => { const k = max(0, min(1, t / CAGE.life)); return CAGE.r0 - (CAGE.r0 - CAGE.r1) * k * k * (3 - 2 * k); };
  const within = (c, t, r) => hypot(t.x - c.x, (t.y - c.y) / CAGE.flat) <= r + t.r;
  const spotOf = (p) => [p.x, p.y]; // you stand in the middle of it
  function drop(p, m, dt, W) { if (m.done || p.t < m.wu) return; m.done = 1; const [x, y] = m.spot || spotOf(p); p.itoCage = { x, y, t: 0, n: 0, m, caught: new Set() }; } // nobody who was once inside gets out: the next slice takes them again and drags them back
  function cageTick(p, dt, W) {
    if (p.itoG > 0) p.itoG = max(0, p.itoG - dt);
    if (p.itoT > 0 && (p.itoT -= dt) <= 0) { p.itoLink = 0; p.itoLast = null; } // too long without a blow: the chain comes apart
    const c = p.itoCage; if (!c) return; c.t += dt;
    while (c.n < CAGE.slices.length && c.t >= CAGE.slices[c.n][0]) {
      const [at, dmg, stag] = CAGE.slices[c.n], last = c.n === CAGE.slices.length - 1, r = cageR(at); c.n++;
      const slice = blow(W, c.m, dmg, { stag, cage: { x: c.x, y: c.y, r: last ? 0 : r } });
      for (const t of W.targets()) if (t.alive !== false && (c.caught.has(t) || within(c, t, r + 4))) { c.caught.add(t); W.damage(t, slice, atan2(c.y - t.y, c.x - t.x)); }
    }
    if (c.t >= CAGE.life + CAGE.after) p.itoCage = null;
  }
  // the passive: blows that follow one another are tied together. Every technique or swing that lands adds a thread (one, however many it hits), and each thread makes the next hurt more
  const CHAIN = { per: .03, max: 5, time: 3 };
  function deal(t, m, p, W) {
    if (!t.def) return 1; const n = p.itoLink || 0, v = 1 + CHAIN.per * n;
    if (p.itoLast !== m) { p.itoLast = m; if (n < CHAIN.max) { p.itoLink = n + 1; W.floater(p.x, p.y - 66, p.itoLink === CHAIN.max ? 'CHAIN MAX!' : `CHAIN ${p.itoLink}`, p.itoLink === CHAIN.max ? '#ffffff' : '#ffa8cc', p.itoLink === CHAIN.max); if (p.itoLink === CHAIN.max) { W.tone(1400, .3, 'triangle', .06, 900); W.spark(p.x, p.y - 22, '#ffa8cc', 18, 90); } else W.tone(700 + p.itoLink * 140, .09, 'sine', .05, 200); } }
    p.itoT = CHAIN.time; return v;
  }
  const chainOf = (q, W) => (q === W.player ? q.itoLink || 0 : q.fruit === 'ito' && Array.isArray(q.fk) ? max(0, min(CHAIN.max, floor(q.fk[3] || 0))) : 0);
  // one loop of thread round you for each link, turning; at the full chain they shine and throw off light
  function chain(g, q, n, now, front) {
    const x = q.x, y = q.y - (q.z || 0), full = n >= CHAIN.max;
    for (let i = 0; i < n; i++) {
      const h = 3 + i * 4, rx = 17 + (i % 2) * 3, tilt = sin(now / 420 + i * 1.9) * 4, spin = now / (full ? 150 : 260) * (i % 2 ? -1 : 1) + i * 1.3;
      for (let b = 0; b < 2 * PI; b += .09) { if ((sin(b) > 0) !== front) continue; const lag = ((b - spin) % (2 * PI) + 2 * PI) % (2 * PI); if (!full && lag > 4.2) continue; const X = x + cos(b) * rx, Y = y - h + sin(b) * 5 + cos(b) * tilt * .6; dot(g, X, Y, lag < .5 ? C.white : front ? (full ? C.pale : C.pink) : C.rose); if (front && full) dot(g, X, Y + 2, C.rose); }
      const b = spin; if ((sin(b) > 0) === front) star(g, x + cos(b) * rx, y - h + sin(b) * 5 + cos(b) * tilt * .6, full ? 5 : 3);
    }
    if (full && front) for (let j = 0; j < 6; j++) { const k = (now / 600 + j / 6) % 1; dot(g, x + cos(j * 2.4) * 16, y - 4 - k * 46, k < .5 ? C.white : C.pink, 2, 4); }
  }

  // ================= the Awakening: at full mastery, hold the G key. 20 s awake, then 60 s of rest. Z, Spider's Nest, X, God Thread, and C, Flap Thread. A tap of the key is Sky Path as ever =================
  const AWAKE = { time: 20, cd: 60, hold: .6 };
  const full = () => (window.COMBAT.FRUITS.ito.mast || window.COMBAT.MASTERY).xp.length;
  // the key was pressed: where an awakening is possible, wait and see whether it is held (Sky Path then goes off when the key is let go)
  function key(p, W) { if (W.mastery() < full() || p.awake > 0 || p.awakeCd > 0) return gear(p, W); p.itoKey = 1e-6; return true; }
  function awakeTick(p, dt, W) {
    if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt);
    if (!p.itoKey) return;
    if (p.state === 'dead') { p.itoKey = 0; return; }
    if (!W.input.down('gear')) { p.itoKey = 0; gear(p, W); return; }
    if ((p.itoKey += dt) < AWAKE.hold) return; p.itoKey = 0; p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', C.pale, true); W.shake(10); W.noise(.8, .16, 3200); W.tone(70, .8, 'sine', .18, -14); [523, 784, 1046, 1568].forEach((f, i) => W.tone(f, .35, 'triangle', .05, 240, i * .07));
  }
  // Z awakened, Spider's Nest: thin threads shoot out to anchors all round a patch of ground, snap tight across it and slice everything inside, three times
  // far = how far ahead its middle is · radius of the patch · cuts: seconds after the blow, damage, stagger
  const WEB = { far: 112, radius: 100, flat: .64, cuts: [[0, 110, 30], [.18, 110, 30], [.42, 200, 70]] };
  const spiders = window.FRUITKIT.move('Spider\'s Nest', 'Thin threads shoot out round a patch of ground ahead of you, snap tight across it and slice everything inside, three times. Bosses only lose balance.', 'itoweb', WEB.cuts[0][1], [.4, .3, .5], 40, WEB.cuts[0][2], 12, { short: 'Spider\'s Nest', parts: 'itoweb', icon: 'ito_cage', knock: 1, pierce: .3 });
  const webAt = (q) => [q.x + cos(q.face) * WEB.far, q.y + sin(q.face) * WEB.far];
  const webbed = (t, x, y) => hypot(t.x - x, (t.y - y) / WEB.flat) <= WEB.radius + t.r;
  function slice(p, m, dt, W) {
    if (p.t < m.wu) return; if (!m.at) m.at = webAt(p); const [x, y] = m.at;
    while ((m.n || 0) < WEB.cuts.length && p.t - m.wu >= WEB.cuts[m.n || 0][0]) { const [, dmg, stag] = WEB.cuts[m.n || 0]; m.n = (m.n || 0) + 1; const cut = blow(W, m, dmg, { stag }); if (m.n > 1 && p.itoLast) p.itoLast = cut; /* one link of the chain for the whole nest */ for (const t of W.targets()) if (t.alive !== false && webbed(t, x, y)) W.damage(t, cut, atan2(t.y - p.y, t.x - p.x)); }
  }
  const webOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itoweb';

  // X awakened, God Thread: sixteen lines fan up out of your back and spear down on everybody ahead of you, and the third blow drives them home
  // far, half = how far and how wide ahead it finds them · stabs: seconds after the wind-up, damage, stagger
  const GOD = { far: 230, half: .9, n: 16, dive: .16, stabs: [[.16, 150, 40], [.26, 150, 40], [.42, 220, 80]] };
  const god = window.FRUITKIT.move('God Thread', 'Sixteen threads fan up out of your back and spear down on everybody ahead of you, three times over. Bosses only lose balance.', 'itogod', GOD.stabs[0][1], [.5, .45, .5], 48, GOD.stabs[0][2], 16, { short: 'God Thread', parts: 'itogod', icon: 'ito_bullet', knock: 1, pierce: .4 });
  const speared = (q, list) => list.filter((t) => { if (t.alive === false) return false; const dx = t.x - q.x, dy = t.y - q.y, d = hypot(dx, dy); if (d > GOD.far + t.r) return false; let a = atan2(dy, dx) - q.face; a = atan2(sin(a), cos(a)); return Math.abs(a) <= GOD.half + atan2(t.r, max(6, d)); });
  function stab(p, m, dt, W) {
    if (p.t < m.wu) return; if (!m.on) m.on = speared(p, W.targets());
    while ((m.n || 0) < GOD.stabs.length && p.t - m.wu >= GOD.stabs[m.n || 0][0]) { const [, dmg, stag] = GOD.stabs[m.n || 0]; m.n = (m.n || 0) + 1; const blowN = blow(W, m, dmg, { stag }); if (m.n > 1 && p.itoLast) p.itoLast = blowN; /* one link of the chain for all sixteen */ for (const t of m.on) if (t.alive !== false) W.damage(t, blowN, atan2(t.y - p.y, t.x - p.x)); }
  }
  const godOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itogod';

  // C awakened, Flap Thread: two wings of thread rise off your back over the whole island, lines rain from them on everything, and at the end both wings plunge
  // reach = how far it strikes (Dawn Island: all of it, elsewhere a wide ring, walls stop it) · hits: seconds after the release, damage, stagger. The last is the plunge
  const FLAP = { reach: 960, away: 430, view: 3.4, plunge: 2.5, life: 3.5, hits: [[.3, 70, 20], [.6, 70, 20], [.9, 70, 20], [1.2, 70, 20], [1.5, 70, 20], [1.8, 70, 20], [2.1, 70, 20], [2.5, 260, 60]] };
  const flap = window.FRUITKIT.move('Flap Thread', 'Two wings of thread rise over the whole island and lines rain from them on everybody in sight, seven times over, then both wings plunge. You are free to fight meanwhile. Bosses only lose balance.', 'itoflap', FLAP.hits[0][1], [1.2, .4, .6], 60, FLAP.hits[0][2], 60, { short: 'Flap Thread', parts: 'itoflap', icon: 'ito_cage', knock: 1, pierce: .5 });
  const flapping = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itoflap';
  const onDawn = (W) => { const P = W.place(); return !!P && P.id === 'dawn'; };
  function loose(p, m, dt, W) { if (m.done || p.t < m.wu) return; m.done = 1; p.itoStorm = { x: p.x, y: p.y, t: p.t - m.wu, n: 0, m }; }
  function stormTick(p, dt, W) {
    const s = p.itoStorm; if (!s) return; s.t += dt;
    while (s.n < FLAP.hits.length && s.t >= FLAP.hits[s.n][0]) {
      const [, dmg, stag] = FLAP.hits[s.n]; s.n++; const b = blow(W, s.m, dmg, { stag });
      if (s.link && p.itoLast) p.itoLast = b; // one link of the chain for the whole storm
      const dawn = onDawn(W); for (const t of W.targets()) if (t.alive !== false && hypot(t.x - s.x, t.y - s.y) - t.r <= (dawn ? FLAP.reach : FLAP.away) && (dawn || W.clear(s.x, s.y, t.x, t.y))) { s.link = 1; W.damage(t, b, atan2(t.y - s.y, t.x - s.x)); }
    }
    if (s.t >= FLAP.life) p.itoStorm = null;
  }
  // the storm of any pirate on this screen, from the wind-up (t below 0) to the last thread: your own from its state, a friend's from what travels with them
  function stormOf(q, W, now) {
    if (flapping(q) && q.t < q.move.wu) return { x: q.x, y: q.y, t: q.t - q.move.wu, wu: q.move.wu };
    if (q === W.player) return q.itoStorm ? { x: q.itoStorm.x, y: q.itoStorm.y, t: q.itoStorm.t, wu: q.itoStorm.m.wu } : null;
    const f = q.fk; if (q.fruit !== 'ito' || !Array.isArray(f) || f.length < 8 || f[7] < 0) return null; if (q.itoSk !== f) { q.itoSk = f; q.itoSat = now; }
    const t = f[7] + min(.3, (now - q.itoSat) / 1000); return t < FLAP.life ? { x: f[5], y: f[6], t, wu: flap.wu } : null;
  }
  // thousands of pixels a frame: the threads are written into one picture of the view and laid down once. Threads always on top of their shadows
  let SHEET = null;
  function sheet2() {
    if (SHEET) return SHEET;
    const c = document.createElement('canvas'), g = c.getContext('2d'); let im = null, px = null, x0 = 0, y0 = 0, w = 1, h = 1;
    const ink = (hex) => { const v = parseInt(hex.slice(1), 16); return (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0; };
    const S = {
      ink: { dark: ink(C.dark), rose: ink(C.rose), pink: ink(C.pink), pale: ink(C.pale), white: ink(C.white) },
      open(V) { x0 = floor(V.x / 2) * 2; y0 = floor(V.y / 2) * 2; w = Math.ceil(V.w / 2) + 2; h = Math.ceil(V.h / 2) + 2; if (c.width < w || c.height < h) { c.width = max(c.width, w); c.height = max(c.height, h); im = null; } if (!im) { im = g.createImageData(c.width, c.height); px = new Uint32Array(im.data.buffer); } px.fill(0); },
      dot(x, y, col) { const i = (x - x0) >> 1, j = (y - y0) >> 1; if (i >= 0 && j >= 0 && i < w && j < h) px[j * c.width + i] = col; },
      line(ax, ay, bx, by, col, under = true) {
        let X = (ax - x0) / 2, Y = (ay - y0) / 2; const dx = (bx - ax) / 2, dy = (by - ay) / 2, n = max(1, Math.ceil(max(abs(dx), abs(dy))));
        if ((X < 0 && X + dx < 0) || (Y < 0 && Y + dy < 0) || (X > w && X + dx > w) || (Y > h && Y + dy > h)) return;
        for (let k = 0; k <= n; k++) { const i = floor(X + dx * k / n), j = floor(Y + dy * k / n); if (i < 0 || j < 0 || i >= w || j >= h) continue; const o = j * c.width + i; px[o] = col; if (under && j + 1 < h && (i + j) % 3 && !px[o + c.width]) px[o + c.width] = S.ink.dark; }
      },
      glint(x, y, r) { for (let k = -r; k <= r; k += 2) { const col = abs(k) < r * .6 ? S.ink.white : S.ink.pale; S.dot(x + k, y, col); S.dot(x, y + k, col); } for (const i of [-2, 2]) for (const j of [-2, 2]) S.dot(x + i, y + j, S.ink.pale); },
      put(out) { g.putImageData(im, 0, 0); const s0 = out.imageSmoothingEnabled; out.imageSmoothingEnabled = false; out.drawImage(c, 0, 0, w, h, x0, y0, w * 2, h * 2); out.imageSmoothingEnabled = s0; },
    };
    return (SHEET = S);
  }
  const sm = (k) => { k = max(0, min(1, k)); return k * k * (3 - 2 * k); };
  function storm(g, q, s, W) {
    const V = W.view(), S = sheet2(), K = S.ink, t = s.t, size = onDawn(W) ? 1 : .55, fade = sm((t - 2.85) / (FLAP.life - 2.85)), tone = [K.white, K.pale, K.pink];
    const grow = sm((t + s.wu) / (s.wu * .92)), dive = sm((t - FLAP.plunge + .28) / .28), rx = 640 * size, ry = 392 * size;
    const root = [s.x, s.y - 26];
    // on Dawn Island the wings and the rain lie over the island's middle, wherever you stand on it
    const P0 = W.place(), mx = onDawn(W) ? P0.w * window.PLACES.TS / 2 : s.x, my = onDawn(W) ? P0.h * window.PLACES.TS / 2 : s.y;
    g.fillStyle = `rgba(30,4,22,${(.3 * sm((t + s.wu) / .5) * (1 - fade)).toFixed(3)})`; g.fillRect(V.x, V.y, V.w, V.h);
    S.open(V);
    const bit = (i) => fade > 0 && rnd(i) < fade;
    // the wings: forty-six threads, up out of your back, out over the island and down at their ends; at the end they all drive into the ground
    for (let k = 0; k < 46; k++) {
      const side = k % 2 ? 1 : -1, i = k >> 1, beat = sin(t * 7 - i * .22) * (1 - dive);
      const tip0 = [mx + side * (170 + i * 24 + rnd(k * 3.3) * 30) * size, my + (-470 + (i - 11) * (i - 11) * 1.15 + beat * 34) * size], land = [mx + side * (30 + i * 24 + rnd(k * 7.1) * 40) * size, my + (rnd(k * 5.3) - .5) * ry * 1.5];
      const tip = [tip0[0] + (land[0] - tip0[0]) * dive, tip0[1] + (land[1] - tip0[1]) * dive];
      const P = [root, [mx + side * (20 + i * 8) * size, my - (330 + i * 7 + beat * 20) * size], [mx + side * (110 + i * 19) * size, my - (560 - i * 8 + beat * 40) * size], tip];
      const u1 = max(0, min(1, grow * 1.25 - i * .009)); if (u1 <= 0) continue; let a = root; const N = 30;
      for (let j = 1; j <= N; j++) { const b = curveAt(P, u1 * j / N); if (!bit(k * 41 + j)) { const up = fade * fade * 80 * rnd(k + j * 3); S.line(a[0], a[1] - up, b[0], b[1] - up, fade > .25 ? K.pink : tone[k % 3]); } a = b; }
      if (!fade && (dive <= 0 || dive >= 1)) S.glint(a[0], a[1], 6);
    }
    // the rain: line after line falls out of the wings and stands a moment in the ground
    if (t > .05 && t < FLAP.plunge) {
      const n = floor(360 * size), per = .46;
      for (let i = 0; i < n; i++) {
        const at = t - i / n * per - .05; if (at < 0) continue; const cyc = floor(at / per), a = at - cyc * per, sd = i * 61 + cyc * 977;
        const an = rnd(sd) * 6.283, d = Math.sqrt(rnd(sd + 1)) * .98, x = mx + cos(an) * rx * d, y = my + sin(an) * ry * d, H = 240 + rnd(sd + 2) * 220, lean = .28, col = tone[sd % 3];
        if (a < .17) { const k = a / .17, k0 = max(0, k - .55); S.line(x - H * lean * (1 - k0), y - H * (1 - k0), x - H * lean * (1 - k), y - H * (1 - k), col); }
        else { const k = (a - .17) / (per - .17), len = 64 * (1 - k); S.line(x - len * lean, y - len, x, y, col); if (k < .45) { S.glint(x, y, 8 - floor(k * 8)); const r = 8 + k * 46; for (let j = 0; j < 4; j++) { const b = j * 1.57 + sd; S.line(x + cos(b) * r * .6, y + sin(b) * r * .3, x + cos(b) * r, y + sin(b) * r * .55, K.pink, false); } } }
      }
    }
    // threads left standing in the island
    const left = min(1, max(0, (t - .2) / 2)) * floor(150 * size);
    for (let i = 0; i < left; i++) { if (bit(i * 7)) continue; const an = rnd(i * 13 + 2) * 6.283, d = Math.sqrt(rnd(i * 13 + 3)), x = mx + cos(an) * rx * d, y = my + sin(an) * ry * d; S.line(x - 6 - rnd(i) * 6, y - 22 - rnd(i + 5) * 20, x, y, i % 2 ? K.pink : K.rose, false); }
    // each time it strikes, a ring runs out; the plunge: three rings, great crosses where the wings went in, torn thread thrown up
    for (let n = 0; n < FLAP.hits.length - 1; n++) { const a = t - FLAP.hits[n][0]; if (a < 0 || a > .22) continue; ringOf(S, mx, my, rx * sm(a / .22), ry * sm(a / .22), K.pale, 3); }
    const p = t - FLAP.plunge;
    if (p >= 0) {
      for (let j = 0; j < 3; j++) { const a = p - j * .11; if (a > 0 && a < .5) ringOf(S, mx, my, rx * 1.35 * sm(a / .5), ry * 1.35 * sm(a / .5), [K.white, K.pale, K.pink][j], a < .25 ? 1 : 3); }
      if (p < .55) for (let k = 0; k < 46; k += 2) { const side = (k >> 1) % 2 ? 1 : -1, i = k >> 1, x = mx + side * (30 + i * 24 + rnd(k * 7.1) * 40) * size, y = my + (rnd(k * 5.3) - .5) * ry * 1.5, r = floor(46 * (1 - p / .55)); S.line(x - r, y, x + r, y, K.white); S.line(x, y - r * 2.4, x, y + r * .5, K.white); S.line(x - r * .6, y - r * .6, x + r * .6, y + r * .4, K.pink, false); S.line(x + r * .6, y - r * .6, x - r * .6, y + r * .4, K.pink, false); }
      for (let i = 0; i < 420 * size; i++) { const an = rnd(i * 17) * 6.283, d = Math.sqrt(rnd(i * 17 + 1)), v = 150 + rnd(i * 17 + 2) * 330, x = mx + cos(an) * (rx * d + p * 90), y = my + sin(an) * (ry * d + p * 50) - v * p + 260 * p * p; if (!bit(i * 3)) S.line(x, y, x + cos(an) * 6, y - 8 + rnd(i) * 10, tone[i % 3], false); }
    }
    if (!fade) S.glint(root[0], root[1], 14 + floor(sin(t * 30) * 4));
    S.put(g);
    const white = p >= 0 && p < .16 ? .85 * (1 - p / .16) : t >= 0 && t < .1 ? .45 * (1 - t / .1) : 0; if (white > 0) { g.fillStyle = `rgba(255,240,248,${white.toFixed(3)})`; g.fillRect(V.x, V.y, V.w, V.h); }
  }
  function ringOf(S, x, y, rx, ry, col, gap) { let a = null; for (let i = 0; i <= 120; i++) { const t = i / 120 * 6.283, w = 1 + (rnd(i % 120) - .5) * .04, b = [x + cos(t) * rx * w, y + sin(t) * ry * w]; if (a && i % gap === 0) S.line(a[0], a[1], b[0], b[1], col); a = b; } }

  // the name, huge: フラップスレッド, slammed on letter by letter (painted by tools/make_ito_letters.js); at the end a thread cuts it in two
  const TITLE = { from: .3, gap: .05, out: 1.9, gone: .5, cw: 132, ch: 150, step: 90, rise: 8, n: 8, art: typeof Image === 'function' ? new Image() : {} };
  TITLE.art.src = 'fx/ito-flap.png';
  let titleBuf = null, letterBuf = null;
  function title(ctx, W) {
    const now = performance.now(); let s = null; for (const q of crewOf(W)) { const o = stormOf(q, W, now); if (o && o.t >= TITLE.from && o.t < TITLE.out + TITLE.gone && hypot(o.x - W.player.x, o.y - W.player.y) < 1000) { s = o; break; } }
    if (!s || !TITLE.art.complete || !TITLE.art.width) return;
    if (!titleBuf) { titleBuf = document.createElement('canvas'); letterBuf = document.createElement('canvas'); }
    const V = W.view(), GW = Math.ceil(V.w / 2), GH = Math.ceil(V.h / 2); if (titleBuf.width !== GW || titleBuf.height !== GH) { titleBuf.width = GW; titleBuf.height = GH; }
    const g = titleBuf.getContext('2d'), a = s.t - TITLE.from, out = max(0, (s.t - TITLE.out) / TITLE.gone), fade = 1 - out, m = GW / 800, big = .9, cx = GW / 2, cy = GH * .78, beat = floor(a * 24);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    const poly = (col, P) => { g.fillStyle = col; g.beginPath(); for (const [x, y] of P) g.lineTo(floor(x / 2) * 2, floor(y / 2) * 2); g.fill(); };
    g.globalAlpha = .7 * fade; const open = sm(a / .12), top = [], bot = [];
    for (let i = 0; i <= 40; i++) { const x = i / 40 * GW, y = cy - (i / 40 - .5) * TITLE.rise * TITLE.n * big * m; top.push([x, y - (60 + rnd(i * 33 + beat) * 16) * m * open]); bot.push([x, y + (60 + rnd(i * 57 + beat) * 16) * m * open]); }
    poly('#2a0618', [...top, ...bot.reverse()]);
    // taut threads humming along the band
    g.globalAlpha = fade; for (const [off, col] of [[-78, C.pale], [-68, C.rose], [68, C.rose], [78, C.pale]]) for (let x = 0; x < GW * open; x += 2) { const y = cy - (x / GW - .5) * TITLE.rise * TITLE.n * big * m + off * m + sin(x * .05 + a * 40) * 1.5; g.fillStyle = col; g.fillRect(x, floor(y / 2) * 2, 2, 2); }
    g.globalAlpha = 1;
    const { cw, ch, step, rise, n } = TITLE, L = letterBuf.getContext('2d'); if (letterBuf.width !== cw) { letterBuf.width = cw; letterBuf.height = ch; }
    for (let i = 0; i < n; i++) {
      const d = a - i * TITLE.gap; if (d < 0) continue;
      const k = min(1, d / .11), size = (1 + (1 - k) * (1 - k) * 2.2) * m * big, jolt = d < .34 ? (.34 - d) * 30 : 1;
      const x = cx + (i - (n - 1) / 2) * step * big * m + round((rnd(beat * 7 + i) - .5) * jolt) * m, y = cy - (i - (n - 1) / 2) * rise * big * m + round((rnd(beat * 11 + i) - .5) * jolt) * m + sin(a * 7 - i * .8) * 3 * m;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, cw, ch); L.drawImage(TITLE.art, i * cw, 0, cw, ch, 0, 0, cw, ch); L.globalCompositeOperation = 'source-atop';
      const shine = ((a * 1.4) % 1) * 1600 - 200 - i * step; L.fillStyle = 'rgba(255,255,255,.75)'; for (let yy = 0; yy < ch; yy++) { L.fillRect(round(shine - yy * .6), yy, 16, 1); L.fillRect(round(shine - yy * .6) + 24, yy, 5, 1); }
      if (d >= .11 && d < .2) { L.fillStyle = C.white; L.fillRect(0, 0, cw, ch); }
      if (!out) g.drawImage(letterBuf, round(x - cw * size / 2), round(y - ch * size / 2), round(cw * size), round(ch * size));
      else for (const half of [0, 1]) { g.globalAlpha = fade; const dir = half ? 1 : -1; g.drawImage(letterBuf, 0, half * ch / 2, cw, ch / 2, round(x - cw * size / 2 + dir * sm(out) * 160 * m), round(y - ch * size / 2 + half * ch / 2 * size + dir * sm(out) * 36 * m), round(cw * size), round(ch / 2 * size)); g.globalAlpha = 1; }
    }
    if (out > 0 && out < .5) { g.globalAlpha = 1 - out * 2; poly(C.white, [[0, cy + 34 * m], [GW, cy - 34 * m - 3], [GW, cy - 34 * m + 3], [0, cy + 34 * m + 6]]); g.globalAlpha = 1; }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(titleBuf, V.x, V.y, GW * 2, GH * 2); ctx.restore();
  }
  // the noise and the shake of it, for whoever is near enough
  function stormSound(q, W, now) {
    const s = stormOf(q, W, now); if (!s) { q.itoHeardAt = null; return; }
    const was = q.itoHeardAt == null ? -9 : q.itoHeardAt, t = s.t, mine = q === W.player; q.itoHeardAt = t; if (hypot(s.x - W.player.x, s.y - W.player.y) > 1000) return;
    if (was === -9 && t < 0) { W.tone(90, s.wu, 'sine', .16, 220); W.tone(500, s.wu, 'triangle', .06, 1600); W.noise(s.wu, .09, 4200); }
    if (was < 0 && t >= 0) { W.noise(.9, .24, 5600); W.tone(2600, .4, 'triangle', .08, -2000); W.tone(60, 1, 'sine', .2, -22); W.shake(12); if (mine) W.freeze(.08); }
    if (t > 0 && t < FLAP.plunge && floor(t * 11) > floor(max(0, was) * 11)) { W.noise(.09, .06, 6200); W.tone(1400 + rnd(floor(t * 11)) * 900, .09, 'sine', .035, -900); }
    for (let n = 0; n < FLAP.hits.length - 1; n++) if (was < FLAP.hits[n][0] && t >= FLAP.hits[n][0]) { W.noise(.2, .12, 700); W.tone(70, .2, 'sine', .14, -20); W.shake(5); }
    if (was < TITLE.from && t >= TITLE.from) [523, 784, 1046, 1568].forEach((f, j) => W.tone(f, .5, 'sine', .05, 80, j * .07));
    if (was < FLAP.plunge && t >= FLAP.plunge) { W.shake(24); W.noise(1.3, .3, 800); W.noise(.7, .24, 5600); [88, 60, 42].forEach((f, j) => W.tone(f, .9, 'sawtooth', .1, -18, j * .08)); W.tone(3000, .5, 'triangle', .07, -2700); if (mine) W.freeze(.14); }
  }

  function reset(p) { p.itoStorm = null; p.awake = p.awakeCd = p.itoKey = 0; p.itoLink = 0; p.itoT = 0; p.itoLast = null; p.itoCage = null; p.itoG = 0; if (p.itoAir) { p.itoAir = false; p.ghost = false; p.z = 0; } }
  function zoom(Z, W) {
    const now = performance.now(), me = W.player; let v = 1;
    for (const q of crewOf(W)) {
      let k = 0; const c = cageOf(q, W, now);
      if (c) k = hypot(me.x - c.x, (me.y - c.y) / CAGE.flat) < CAGE.r0 + 160 ? min(1, max(0, (CAGE.life + CAGE.after - c.t) / .35)) : 0;
      else if (cagingOf(q) && hypot(me.x - q.x, me.y - q.y) < CAGE.r0) k = min(1, q.t / (q.move.wu * .6));
      v = max(v, 1 + k * k * (3 - 2 * k));
    }
    Z.v = max(Z.v, round(v * 16) / 16);
    let big = false; for (const q of crewOf(W)) { const s = stormOf(q, W, now); if (s && s.t < FLAP.plunge + .5 && hypot(s.x - me.x, s.y - me.y) < 1000) big = true; }
    wide += max(wide > 1.2 ? -.04 : -.012, min(big ? .075 : 0, (big ? FLAP.view : 1) - wide)); Z.v = max(Z.v, round(wide * 32) / 32);
  }
  let wide = 1;
  // the cage of any pirate on this screen: your own from its state, a friend's from what travels with them
  function cageOf(q, W, now) {
    if (q === W.player) return q.itoCage || null;
    const f = q.fk; if (q.fruit !== 'ito' || !Array.isArray(f) || f.length < 3 || f[2] < 0) return null; if (q.itoFk !== f) { q.itoFk = f; q.itoAt = now; }
    const t = f[2] + min(.3, (now - q.itoAt) / 1000); return t < CAGE.life + CAGE.after ? { x: f[0], y: f[1], t } : null;
  }
  const cagingOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itocage';

  // G, Sky Path: strings catch a cloud, you swing over everybody's heads, and dive. It costs stamina and waits a while before the next time
  const SKY = { far: 210, seek: 260, high: 90, cd: 8, stam: 25, dmg: 140, radius: 52, stag: 40, wu: .22, act: .75, rec: .3 };
  const skyOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itosky';
  function gear(p, W) {
    if (p.state !== 'move' || p.z > 1) return true;
    if (p.itoG > 0) { W.floater(p.x, p.y - 54, `Sky Path: ${Math.ceil(p.itoG)}s`, '#aaa'); return true; }
    if (p.swim) { W.floater(p.x, p.y - 40, 'Not while swimming', '#aaa'); return true; }
    if (!W.canAct()) { W.floater(p.x, p.y - 50, 'No stamina', '#d88a3a'); return true; }
    const v = W.input.move(); if (v && v.mag && !p.lock) p.face = atan2(v.y, v.x);
    const a = { name: 'Sky Path', wu: SKY.wu, act: SKY.act, rec: SKY.rec, stam: 0, stag: SKY.stag, lunge: 0, m: 1, none: false, knock: 1, fruit: 'ito', parts: 'itosky' };
    if (W.startMove('gear', { ...a, atk: W.abilityDamage(window.COMBAT.FRUITS.ito, { dmg: SKY.dmg }), clip: 'cast:itosky' })) { p.itoG = SKY.cd; W.spend(SKY.stam); W.cry('Sky Path!'); }
    return true;
  }
  // where you come down: on the one you are after, otherwise straight ahead
  const landing = (p, W) => { const t = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < SKY.seek ? p.lock : null; if (t) { p.face = atan2(t.y - p.y, t.x - p.x); return [t.x - cos(p.face) * (t.r + 8), t.y - sin(p.face) * (t.r + 8)]; } return [p.x + cos(p.face) * SKY.far, p.y + sin(p.face) * SKY.far]; };
  const along = (u) => (u < .72 ? .74 * (1 - cos(u / .72 * PI)) / 2 : .74 + .26 * (u - .72) / .28); // the swing, then the dive
  const height = (u) => SKY.high * (u < .72 ? sin(min(1, u / .5) * PI / 2) : 1 - ((u - .72) / .28) ** 2);
  function swing(p, m, dt, W) {
    if (p.t < m.wu) return;
    if (!m.from) { m.from = [p.x, p.y]; m.to = landing(p, W); m.done01 = 0; }
    const u = min(1, (p.t - m.wu) / m.act), k = along(u);
    if (!m.done) {
      p.z = max(.1, height(u)); p.zv = 0; p.ghost = p.z > 10; p.itoAir = true; p.invuln = max(p.invuln || 0, .1); // over their heads, out of their reach
      const d = k - m.done01; m.done01 = k; W.walk(p, (m.to[0] - m.from[0]) * d, (m.to[1] - m.from[1]) * d); // water and walls still stop you
    }
    if (u >= 1 && !m.done) { m.done = 1; p.z = 0; p.ghost = false; p.itoAir = false; for (const t of W.targets()) if (t.alive !== false && hypot(t.x - p.x, t.y - p.y) <= SKY.radius + t.r) W.damage(t, m, atan2(t.y - p.y, t.x - p.x)); }
  }
  // the body is drawn as high as you are (returning nothing: the game still draws it, lifted)
  function body(g, p, s, o, fx) { if (p.z > .5 && skyOf(p)) fx.lift = p.z; }
  // your height is yours while you swing; if something breaks the swing off, you drop
  function air(p, dt, W) { if (!p.itoAir) return false; if (!skyOf(p)) { p.z = max(0, p.z - 420 * dt); if (!(p.z > 0)) { p.itoAir = false; p.ghost = false; } } return true; }

  const shotOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:itobullet';

  const cutOf = (q) => (q.state === 'attack' && q.move && /^cast:itocut[1-4]$/.test(q.move.clip) ? +q.move.clip.slice(-1) - 1 : -1);
  const crewOf = (W) => W.crew().map((c) => c[1]).filter((q) => !q.away);

  // ================= the body =================
  // eight drawings for each: guard, back, high, over, strike, through, settle, guard. Moments: 1 = end of the wind-up, 2 = end of the blow
  const casts = {
    itocut1: [[0, {}], [.45, { r: [-3, 1], ang: -148, angL: -130, l: [-2, 8], lean: -2, crouch: 1, wide: 2 }], [.85, { r: [-7, -3], ang: -166, angL: -148, l: [3, 6], lean: -3, crouch: 2, wide: 3 }], [1, { r: [-8, -4], ang: -174, angL: -156, l: [3, 5], lean: -3, crouch: 2, wide: 3 }],
      [1.35, { r: [10, -2], ang: -30, angL: -12, l: [-4, 6], lean: 3, crouch: 2, wide: 5 }], [2, { r: [11, 7], ang: 55, angL: 73, l: [-6, 5], lean: 5, crouch: 3, wide: 6 }], [2.5, { r: [8, 9], ang: 78, angL: 96, l: [-5, 6], lean: 4, crouch: 3, wide: 5 }], [3, {}]],
    itocut2: [[0, {}], [.45, { r: [5, 9], ang: 105, angL: 123, l: [-4, 6], lean: 3, crouch: 3, wide: 4 }], [.85, { r: [-1, 9], ang: 148, angL: 166, l: [2, 6], lean: 1, crouch: 4, wide: 4 }], [1, { r: [-3, 8], ang: 162, angL: 180, l: [3, 5], lean: 0, crouch: 4, wide: 4 }],
      [1.35, { r: [11, 3], ang: 18, angL: 36, l: [-3, 6], lean: 3, crouch: 2, wide: 5 }], [2, { r: [11, -5], ang: -55, angL: -37, l: [-6, 6], lean: 2, crouch: 1, wide: 5 }], [2.5, { r: [7, -7], ang: -95, angL: -77, l: [-4, 7], lean: 0, crouch: 1, wide: 4 }], [3, {}]],
    // the cross: both arms open wide, then cross in front
    itocut3: [[0, {}], [.45, { r: [-5, -2], ang: -150, angL: -30, l: [6, -2], lean: -2, crouch: 2, wide: 3 }], [.85, { r: [-8, -5], ang: -160, angL: -20, l: [8, -5], lean: -3, crouch: 3, wide: 4 }], [1, { r: [-9, -6], ang: -165, angL: -15, l: [9, -6], lean: -3, crouch: 3, wide: 4 }],
      [1.3, { r: [9, 3], ang: 30, angL: 150, l: [-6, 3], lean: 4, crouch: 3, wide: 6 }], [2, { r: [11, 7], ang: 45, angL: 135, l: [-8, 6], lean: 6, crouch: 4, wide: 7 }], [2.5, { r: [8, 8], ang: 70, angL: 110, l: [-6, 7], lean: 4, crouch: 3, wide: 5 }], [3, {}]],
    // the claw: the hand goes high above the head, hangs there, and rakes down to the ground
    itocut4: [[0, {}], [.45, { r: [0, -8], ang: -100, angL: -82, l: [3, 2], lean: -2, crouch: 1, wide: 3 }], [.85, { r: [-4, -11], ang: -140, angL: -122, l: [6, -1], lean: -5, crouch: 1, wide: 4, hop: 4 }], [1, { r: [-6, -11], ang: -160, angL: -142, l: [7, -2], lean: -6, crouch: 1, wide: 4, hop: 7 }],
      [1.3, { r: [10, -4], ang: -35, angL: -17, l: [-4, 4], lean: 4, crouch: 2, wide: 6, hop: 2 }], [2, { r: [11, 10], ang: 52, angL: 70, l: [-8, 6], lean: 8, crouch: 7, wide: 8 }], [2.5, { r: [10, 10], ang: 60, angL: 78, l: [-7, 6], lean: 7, crouch: 6, wide: 7 }], [3, {}]],
    // Parasite: both hands thrust out with the fingers spread, worked up and down like a puppeteer's, then clenched and torn downwards
    itopara: [[0, {}], [.45, { r: [-4, 2], ang: -150, angL: -30, l: [3, 3], lean: -3, crouch: 3, wide: 5 }], [1, { r: [11, -4], ang: -18, angL: 4, l: [7, 0], lean: 3, crouch: 2, wide: 5 }],
      [1.25, { r: [9, -11], ang: -55, angL: -37, l: [3, -6], lean: -2, crouch: 1, wide: 4 }], [1.5, { r: [11, -2], ang: -5, angL: 13, l: [5, -10], lean: 3, crouch: 3, wide: 6 }], [1.72, { r: [8, -12], ang: -70, angL: -52, l: [2, -9], lean: -4, crouch: 1, wide: 5, hop: 3 }], [2, { r: [9, 9], ang: 70, angL: 88, l: [-5, 6], lean: 6, crouch: 6, wide: 8 }], [2.55, { r: [8, 9], ang: 75, angL: 93, l: [-4, 6], lean: 5, crouch: 5, wide: 7 }], [3, {}]],
    // Birdcage: the arm throws a knot of thread into the sky, both arms come down with the cage, and the fist closes
    itocage: [[0, {}], [.4, { r: [-6, 6], ang: 120, angL: 138, l: [4, 4], lean: 2, crouch: 5, wide: 6 }], [.7, { r: [2, -12], ang: -92, angL: -74, l: [-2, -2], lean: -5, crouch: 1, wide: 4, hop: 3 }], [.9, { r: [1, -13], ang: -95, angL: -77, l: [3, -12], lean: -6, crouch: 1, wide: 4, hop: 7 }],
      [1, { r: [10, 6], ang: 50, angL: 68, l: [-7, 5], lean: 6, crouch: 7, wide: 9 }], [2, { r: [11, 2], ang: 10, angL: 28, l: [7, 1], lean: 4, crouch: 5, wide: 8 }], [2.5, { r: [6, -2], ang: -40, angL: -22, l: [1, 3], lean: 1, crouch: 3, wide: 6 }], [3, {}]],
    // Sky Path: both arms throw up and catch, the body hangs long under them, then one arm leads the dive
    itosky: [[0, {}], [.5, { r: [2, -12], ang: -95, angL: -80, l: [4, -10], lean: -3, crouch: 6, wide: 6 }], [1, { r: [3, -13], ang: -92, angL: -88, l: [-1, -13], lean: -4, crouch: 1, wide: 3, hop: 3 }],
      [1.35, { r: [6, -11], ang: -70, angL: -70, l: [2, -12], lean: 5, crouch: 3, wide: 8 }], [1.7, { r: [7, -10], ang: -60, angL: -60, l: [4, -11], lean: 7, crouch: 2, wide: 9 }], [2, { r: [11, 9], ang: 55, angL: 73, l: [-8, -4], lean: 8, crouch: 4, wide: 7 }], [2.4, { r: [9, 10], ang: 70, angL: 88, l: [-7, 6], lean: 6, crouch: 8, wide: 9 }], [3, {}]],
    // Bullet Thread: a finger drawn like a gun, held while the thread winds, then the arm jerks back hard to yank
    itobullet: [[0, {}], [.3, { r: [6, -1], ang: -4, angL: 14, l: [1, 5], lean: 0, crouch: 1, wide: 3 }], [.7, { r: [9, -3], ang: -2, angL: 16, l: [4, 1], lean: -2, crouch: 2, wide: 4 }], [1, { r: [10, -3], ang: 0, angL: 18, l: [5, 0], lean: -3, crouch: 3, wide: 5 }],
      [1.45, { r: [13, -2], ang: 0, angL: 18, l: [-3, 4], lean: 3, crouch: 3, wide: 6 }], [2, { r: [13, -2], ang: 0, angL: 18, l: [-4, 4], lean: 3, crouch: 3, wide: 6 }], [2.5, { r: [-6, 2], ang: -160, angL: -142, l: [6, 3], lean: -6, crouch: 4, wide: 7 }], [3, {}]],
  };

  casts.itoweb = casts.itopara;
  casts.itogod = casts.itocage;
  casts.itoflap = casts.itocage;

  // ================= pictures =================
  const C = { dark: '#a8366c', rose: '#f0609c', pink: '#ffa8cc', pale: '#ffe0ee', white: '#ffffff' };
  // one art pixel is 2 x 2 on the picture, always on even places
  const dot = (g, x, y, c, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(floor(x / 2) * 2, floor(y / 2) * 2, w, h); };
  const line = (g, x0, y0, x1, y1, c) => { const n = max(1, round(max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2)); for (let i = 0; i <= n; i++) dot(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  const star = (g, x, y, r) => { line(g, x - r, y, x + r, y, C.pale); line(g, x, y - r, x, y + r, C.pale); dot(g, x, y, C.white); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dot(g, x + a * 2, y + b * 2, C.pink); };
  // eight drawings, on the clock of the move: two before the blow, two while it hits, four while it goes away
  const drawing = (m, t) => (t < m.wu * .5 ? -1 : t < m.wu * .75 ? 0 : t < m.wu ? 1 : t < m.wu + m.act * .5 ? 2 : t < m.wu + m.act ? 3 : min(7, 4 + floor((t - m.wu - m.act) / m.rec * 4)));
  const FLAT = .74, way = (q) => round(q.face / (PI / 8)) * (PI / 8);
  const hub = (q) => [q.x, q.y - 16 - (q.z || 0)];
  const hand = (q, side = 1) => { const a = way(q); return [q.x + cos(a) * 9 - sin(a) * 4 * side, q.y - 17 - (q.z || 0) + sin(a) * 6 + cos(a) * 3 * side]; };
  // one string: from the hand to a tip, bent by a point that lags behind, so that it whips. look: 0 taut and bright · 1 breaking into dashes · 2 into points
  function string(g, x0, y0, cx, cy, x1, y1, look, tone = C.white) {
    const n = max(8, round((hypot(cx - x0, cy - y0) + hypot(x1 - cx, y1 - cy)) / 2));
    for (let i = 0; i <= n; i++) {
      if (look === 1 && i % 7 > 3) continue; if (look === 2 && i % 9 > 1) continue;
      const u = i / n, v = 1 - u, x = v * v * x0 + 2 * u * v * cx + u * u * x1, y = v * v * y0 + 2 * u * v * cy + u * u * y1;
      if (!look) dot(g, x, y + 2, i % 2 ? C.rose : C.dark); // the thread has an underside
      dot(g, x, y, look === 2 ? C.pink : i % 11 === 5 ? C.pink : tone);
    }
  }
  // the two slashes: five strings fan from the fingers and sweep across in a whip, each a little behind the one before. Arcs of pink stay in the air where the tips have been
  function slash(g, q, n, i) {
    const [cx, cy] = hub(q), [hx, hy] = hand(q), a0 = way(q), range = CUTS[n].range, half = CUTS[n].arc * PI / 360 + .15, turn = CUTS[n].sweep * (cos(q.face) < -.1 ? -1 : 1);
    const at = (u, r) => { const a = a0 + (u * 2 - 1) * half * turn; return [cx + cos(a) * r, cy + sin(a) * r * FLAT]; };
    if (i < 2) { // the threads come out of the fingertips
      for (let k = 0; k < 5; k++) { const [tx, ty] = at(-.1 + k * .03, (i ? 26 : 12) + k * 3); string(g, hx, hy, (hx + tx) / 2, (hy + ty) / 2 + 4, tx, ty, 0, C.pale); if (i) dot(g, tx, ty, C.white); }
      star(g, hx, hy, i ? 6 : 4); return;
    }
    const head = [0, 0, .62, 1, 1.08, 1.1, 1.1, 1.1][i], look = [0, 0, 0, 0, 0, 0, 1, 2][i];
    // the arcs in the air
    for (const k of [1, 4]) {
      const r = range * (.6 + k * .1);
      for (let u = max(0, head - [0, 0, .62, .8, .6, .42, .28, .15][i]); u <= min(1, head); u += .022) { const [x, y] = at(u, r); if (i >= 6 && (round(u * 45) % 4) > 1) continue; dot(g, x, y, i >= 5 ? C.rose : k % 2 ? C.pink : C.pale); }
    }
    // the strings themselves: the tip runs ahead, the middle of the thread lags
    if (i < 7) for (let k = 0; k < 5; k++) {
      const u = max(0, min(1, head - k * .085)), r = range * (.6 + k * .1), lag = max(0, u - .28 + (i >= 4 ? .14 : 0));
      const [tx, ty] = at(u, r), [mx, my] = at(lag, r * .62); string(g, hx, hy, mx, my, tx, ty, look);
      if (i === 2 || i === 3) star(g, tx, ty, k === 4 ? 6 : 4);
    }
  }
  // the third: two sheaves of taut strings, one from each side, cross in front and leave a great X cut into the air
  function cross(g, q, i) {
    const [cx, cy] = hub(q), a = way(q), range = CUTS[2].range;
    const mx = cx + cos(a) * range * .62, my = cy + sin(a) * range * .62 * FLAT;
    if (i < 2) { for (const side of [-1, 1]) { const [hx, hy] = hand(q, side); star(g, hx, hy, i ? 7 : 4); for (let k = 0; k < 3; k++) { const x = hx - cos(a) * (8 + k * 6) - sin(a) * side * (14 + i * 10 + k * 5), y = hy - 10 - i * 8 - k * 7 + cos(a) * side * 4; string(g, hx, hy, (hx + x) / 2, (hy + y) / 2 - 6, x, y, 0, C.pale); } } return; }
    const go = [0, 0, .6, 1, 1, 1, 1, 1][i], look = [0, 0, 0, 0, 0, 1, 1, 2][i], open = [0, 0, 0, 0, 2, 4, 7, 9][i];
    for (const side of [-1, 1]) {
      const [hx, hy] = hand(q, side), d = side * PI / 4, ux = cos(d), uy = sin(d), nx = -uy, ny = ux;
      for (let k = 0; k < 3; k++) {
        const off = (k - 1) * 6 + (k - 1) * open, L = 36 - Math.abs(k - 1) * 8;
        const x0 = mx + nx * off - ux * L, y0 = my + ny * off - uy * L, x1 = x0 + ux * 2 * L * go, y1 = y0 + uy * 2 * L * go;
        if (i < 5) string(g, hx, hy, (hx + x1) / 2, (hy + y1) / 2 - side * 10, x1, y1, i === 4 ? 1 : 0, C.pale);
        line(g, x0, y0, x1, y1, i >= 6 ? C.rose : k === 1 ? C.white : C.pink); if (k === 1 && i < 6) line(g, x0, y0 + 2, x1, y1 + 2, C.dark);
        if (i === 2 || (i === 3 && k === 1)) star(g, x1, y1, 6);
      }
    }
    if (i === 3 || i === 4) star(g, mx, my, i === 3 ? 18 : 10);
  }
  // the fourth: five great strings. They rise over the head, hang, and rake down in front, five curved claws that stay in the ground
  function claw(g, q, i) {
    const a = way(q), range = CUTS[3].range, z = q.z || 0, [hx, hy] = hand(q);
    const G = (d, s) => [q.x + cos(a) * d - sin(a) * s, q.y - 2 + sin(a) * d * FLAT + cos(a) * s * FLAT]; // on the ground
    const lanes = [-28, -14, 0, 14, 28];
    if (i < 2) {
      lanes.forEach((s, k) => { const tx = q.x - cos(a) * (10 + i * 8) + (k - 2) * (9 + i * 4), ty = q.y - 56 - z - i * 16 + Math.abs(k - 2) * 5; string(g, hx, hy, (hx + tx) / 2 + (k - 2) * 8, ty + 20, tx, ty, 0, C.pale); star(g, tx, ty, i ? 6 : 3); });
      return;
    }
    lanes.forEach((s, k) => {
      const spread = 1 + (i >= 3 ? .12 : 0), reach = range - Math.abs(k - 2) * 6, [tx, ty] = G(i === 2 ? reach * .65 : reach, s * spread);
      const [mx, my] = G(reach * (i === 2 ? .25 : .5), s * .7); const lift = [0, 0, 50, 30, 16, 8, 4, 2][i];
      if (i < 6) string(g, hx, hy, mx, my - lift, tx, ty - (i === 2 ? 26 : 0), i >= 5 ? 1 : 0);
      if (i >= 3) { // the gash it leaves
        for (let u = 0; u <= 1; u += .025) { if (i === 6 && round(u * 40) % 5 > 2) continue; if (i === 7 && round(u * 40) % 6 > 0) continue; const [x, y] = G(8 + (reach + 4 - 8) * u, s * spread * (.35 + .65 * sin(u * PI / 2))); const th = sin(u * PI); dot(g, x, y, i >= 5 ? C.rose : C.white); if (th > .45 && i < 6) dot(g, x, y + 2, C.dark); if (th > .75 && i < 5) dot(g, x, y - 2, C.pink); }
        if (i === 3) star(g, tx, ty, 9);
        if (i === 3 || i === 4) for (let j = 0; j < 4; j++) { const d = (i - 2) * 6 + j * 3; dot(g, tx + cos(j * 1.7 + k) * d, ty - d * .8 + j * 2, j % 2 ? C.pink : C.white, 2, i === 3 ? 4 : 2); } // chips of the ground
      }
    });
    if (i === 3) for (let t = 0; t < 2 * PI; t += .09) { const [x, y] = G(range * .6, 0); dot(g, x + cos(t) * 40, y + sin(t) * 40 * .5, round(t * 11) % 3 ? C.pale : C.pink); } // the blow shakes the ground
  }
  // the bullet thread, in even pixels. A web of thread opens on the ground while a great ball winds itself; it leaves as a drill inside rings of torn air,
  // bursts into a web behind whoever it hits, drags them in along a taut line and slams them down at your feet
  const ring = (g, x, y, rx, ry, c, gap = 0, turn = 0) => { const n = max(14, round((rx + ry) * 1.7)); for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * 2 * PI; dot(g, x + cos(b) * rx, y + sin(b) * ry, c); } };
  // a ring seen nearly edge on, standing across the line of flight
  const hoop = (g, x, y, a, r, c, thin = .32) => { const tc = cos(a), ts = sin(a), n = max(16, round(r * 4)); for (let i = 0; i < n; i++) { const b = i / n * 2 * PI, u = cos(b) * r * thin, v = sin(b) * r; dot(g, x + u * tc - v * ts, y + u * ts + v * tc, c, u > 0 ? 4 : 2, 2); } };
  // a spider's web: spokes and sagging rings. flat = how far it lies down
  function web(g, x, y, r, flat, turn, c, c2, broken) {
    const N = 10, at = (k, rr) => { const b = k / N * 2 * PI + turn; return [x + cos(b) * rr, y + sin(b) * rr * flat]; };
    for (let k = 0; k < N; k++) { if (broken && k % 3 === 0) continue; line(g, x, y, ...at(k, r), c); }
    for (const [f, col] of [[.38, c], [.66, c2], [.94, c]]) for (let k = 0; k < N; k++) { if (broken && (k + round(f * 7)) % 2) continue; const [x0, y0] = at(k, r * f), [x1, y1] = at(k + 1, r * f), [mx, my] = at(k + .5, r * f * .82); line(g, x0, y0, mx, my, col); line(g, mx, my, x1, y1, col); }
  }
  const afterOf = (q) => q.t - q.move.wu;
  // where it is going, the same on every screen
  function path(g, q, W) {
    const m = q.move, a = q.face, ux = cos(a), uy = sin(a), hx = q.x + ux * 14, hy = q.y - 19 - (q.z || 0) + uy * 9;
    if (m.seen === undefined) m.seen = m.at !== undefined ? m.at : aim(q, W.enemies());
    const to = m.seen, ex = to ? to.x : q.x + ux * BULLET.range, ey = to ? to.y - 18 - (to.z || 0) : q.y - 19 + uy * BULLET.range, len = hypot(ex - hx, ey - hy) || 1;
    return { m, a, ux, uy, hx, hy, to, ex, ey, len, dx: (ex - hx) / len, dy: (ey - hy) / len };
  }
  // what lies on the ground, under everybody
  function floorShot(g, q, now, W) {
    const m = q.move, t = q.t, turn = now / 500;
    if (t < m.wu + .06) { const k = min(1, t / m.wu); web(g, q.x, q.y - 2, 12 + k * 40, .46, turn, C.rose, C.pink, false); ring(g, q.x, q.y - 2, 16 + k * 44, (16 + k * 44) * .46, C.pale, 3, floor(now / 60)); return; }
    if (afterOf(q) < BULLET.fly) return;
    const P = path(g, q, W), to = P.to; if (!to) return; const after = afterOf(q) - BULLET.fly;
    if (after < BULLET.time + .05) { if (m.from === undefined) m.from = [to.x, to.y]; for (let d = 0; d < 1; d += .04) { const x = m.from[0] + (to.x - m.from[0]) * d, y = m.from[1] + (to.y - m.from[1]) * d; dot(g, x, y, '#8a7a58', 4, 2); dot(g, x, y + 6, '#8a7a58'); } return; } // the scrape of the drag
    const k = (after - BULLET.time - .05) / .3; if (k >= 1 || great(to)) return; // the slam
    ring(g, to.x, to.y, 10 + k * 40, (10 + k * 40) * .46, k < .4 ? C.white : C.pink, k > .5 ? 2 : 0); ring(g, to.x, to.y, 6 + k * 28, (6 + k * 28) * .46, C.rose, 3);
    for (let j = 0; j < 9; j++) { const b = j * 2 * PI / 9 + .2, r0 = 8, r1 = 18 + (j % 3) * 9; let x = to.x + cos(b) * r0, y = to.y + sin(b) * r0 * .46; for (let d = r0; d < r1 * min(1, k * 3); d += 4) { const nx = to.x + cos(b + (d % 8 ? .12 : -.12)) * (d + 4), ny = to.y + sin(b + (d % 8 ? .12 : -.12)) * (d + 4) * .46; if (k < .8 || j % 2) line(g, x, y, nx, ny, '#5a4a38'); x = nx; y = ny; } }
  }
  function shot(g, q, now, W) {
    const m = q.move, t = q.t, a = q.face, ux = cos(a), uy = sin(a), hx = q.x + ux * 14, hy = q.y - 19 - (q.z || 0) + uy * 9;
    if (t < m.wu) {
      const k = t / m.wu, i = floor(k * 4), R = [4, 7, 9, 13][i];
      for (let j = 0; j < 8; j++) { const b = j * PI / 4 + now / 300, far = 70 - k * 30; for (let u = 0; u < 1; u += .035) { const h = (u + k * 2 + j * .13) % 1, r = R + (1 - h) * far, bb = b + h * 2.6; dot(g, hx + cos(bb) * r, hy + sin(bb) * r * .8, h > .75 ? C.white : h > .45 ? C.pale : h > .2 ? C.pink : C.rose, h > .75 ? 4 : 2, 2); } } // thread torn in from all round
      for (let y = -R - 2; y <= R + 2; y += 2) for (let x = -R - 2; x <= R + 2; x += 2) { const d = x * x + y * y; if (d > (R + 2) * (R + 2)) continue; dot(g, hx + x, hy + y, d > R * R ? C.dark : d < R * R * .25 ? C.white : ((x + y + floor(now / 30) * 2) & 4) ? C.pale : (x - y + floor(now / 45) * 2) & 4 ? C.pink : C.rose); }
      if (i >= 1) { hoop(g, hx, hy, now / 90, R + 7, C.white, .34); hoop(g, hx, hy, -now / 70 + 1.3, R + 11, C.pink, .28); }
      if (i >= 2) { star(g, hx, hy, 14 + i * 5); for (let j = 0; j < 5; j++) { let x = hx, y = hy, b = j * 1.26 + floor(now / 60) * 2.1; for (let d = 0; d < 4; d++) { const nx = hx + cos(b + (d % 2 ? .35 : -.35)) * (R + 6 + d * 7), ny = hy + sin(b + (d % 2 ? .35 : -.35)) * (R + 6 + d * 7) * .8; line(g, x, y, nx, ny, d < 2 ? C.white : C.pink); x = nx; y = ny; } } }
      return;
    }
    const P = path(g, q, W), { to, ex, ey, len, dx, dy } = P, nx = -dy, ny = dx, after = t - m.wu, fa = atan2(dy, dx);
    if (after < BULLET.fly + .03) { // the drill
      const head = len * min(1, after / BULLET.fly + .2), tail = max(0, head - 120);
      for (let d = tail; d < head; d += 2) { const u = (d - tail) / max(1, head - tail); for (let j = 0; j < 3; j++) { const w = sin(d * .2 - now / 18 + j * 2.1) * 14 * u; dot(g, P.hx + dx * d + nx * w, P.hy + dy * d + ny * w, [C.white, C.pink, C.rose][j], 4, 2); } }
      for (let d = 0; d < 46; d += 2) { const half = d < 14 ? d * 1.1 : 15 * (1 - (d - 14) / 32); for (let o = -half; o <= half; o += 2) { const e = Math.abs(o) / (half || 1); dot(g, P.hx + dx * (head - d) + nx * o, P.hy + dy * (head - d) + ny * o, e > .8 ? C.dark : e > .5 ? (((d + floor(now / 20) * 4) & 8) ? C.rose : C.pink) : e > .2 ? C.pale : C.white); } }
      star(g, P.hx + dx * head, P.hy + dy * head, 18);
    }
    if (after < .22) { const k = after / .22; hoop(g, P.hx, P.hy, fa, 10 + k * 30, k < .5 ? C.white : C.pink, .3); hoop(g, P.hx - dx * 8, P.hy - dy * 8, fa, 6 + k * 18, C.rose, .3); for (let j = 0; j < 7; j++) { const o = (j - 3) * 7, L = 30 - Math.abs(j - 3) * 4; line(g, P.hx - dx * (14 + k * 30) + nx * o, P.hy - dy * (14 + k * 30) + ny * o, P.hx - dx * (14 + k * 30 + L * (1 - k)) + nx * o, P.hy - dy * (14 + k * 30 + L * (1 - k)) + ny * o, j % 2 ? C.pale : C.white); } } // the kick of the shot
    for (let j = 0; j < 3; j++) { const at = 40 + j * (len - 40) / 3, age = after - BULLET.fly * (j / 3); if (age > 0 && age < .26 && at < len) hoop(g, P.hx + dx * at, P.hy + dy * at, fa, 8 + age * 90, age < .12 ? C.white : C.pink); } // torn air left along the way
    if (after < BULLET.fly) return;
    const s = after - BULLET.fly, k = s / (m.act + m.rec - BULLET.fly);
    // the line: thick and taut while it drags, with beads of light running back to you; then it breaks up
    for (let d = 0; d < len; d += 2) {
      const drag = s < BULLET.time + .05; if (!drag && floor(d / 6) % max(2, round(k * 6))) continue;
      const w = drag ? sin(d * .5 + now / 14) * 2 * sin(d / len * PI) : sin(d * .12) * k * 12 * sin(d / len * PI), x = P.hx + dx * d + nx * w, y = P.hy + dy * d + ny * w;
      if (drag) { dot(g, x, y - 2, C.pink); dot(g, x, y + 2, C.dark); } dot(g, x, y, drag && ((d + floor(now / 16) * 4) % 24 < 6) ? C.pale : C.white);
    }
    if (!to) return;
    if (s < BULLET.time + .05) for (let j = 0; j < 4; j++) { const d = len * (1 - ((s * 5 + j / 4) % 1)); for (const side of [-1, 1]) line(g, P.hx + dx * d, P.hy + dy * d, P.hx + dx * (d + 10) + nx * 9 * side, P.hy + dy * (d + 10) + ny * 9 * side, j % 2 ? C.pink : C.white); } // arrows of air, pointing home
    const hy0 = to.y - 18 - (to.z || 0);
    if (s < .34) { // the web that catches them
      if (m.hitAt === undefined) m.hitAt = [ex, ey]; const [wx, wy] = m.hitAt, r = min(46, 14 + s * 300);
      web(g, wx, wy, r, 1, .3, s < .12 ? C.white : C.pink, s < .2 ? C.pale : C.rose, s > .2);
      if (s < .1) { for (let y = -14; y <= 14; y += 2) for (let x = -14; x <= 14; x += 2) if (x * x + y * y < 190) dot(g, wx + x, wy + y, x * x + y * y < 90 ? C.white : C.pale); }
      if (s < .18) for (let j = 0; j < 14; j++) { const b = j * PI / 7 + .2, r0 = 16 + s * 160, r1 = r0 + (j % 2 ? 14 : 30) * (1 - s * 4); line(g, wx + cos(b) * r0, wy + sin(b) * r0, wx + cos(b) * r1, wy + sin(b) * r1, j % 2 ? C.pink : C.white); }
    }
    if (s < BULLET.time + .2) for (let j = 0; j < 4; j++) { const yy = hy0 - 12 + j * 8, r = 12 + (s < .08 ? (.08 - s) * 130 : 0); for (let b = 0; b < 2 * PI; b += .2) { if (s > BULLET.time && sin(b * 5 + j) > 0) continue; dot(g, to.x + cos(b) * r, yy + sin(b) * r * .34, sin(b) > 0 ? C.white : C.rose); } } // wound round and round
    if (s > .02 && s < BULLET.time + .1) for (let j = 0; j < 12; j++) { const d = 6 + j * 6; const x = to.x + dx * d + nx * ((j % 3) - 1) * 8, y = to.y - (j % 4) * 4 + ((j % 3) - 1) * 2; const c = j % 2 ? '#c8b890' : '#e8dcc0'; dot(g, x, y, c, 6, 4); dot(g, x + 2, y - 2, c, 2, 2); } // dust thrown up behind them
    const slam = (s - BULLET.time - .05) / .3; if (slam >= 0 && slam < 1 && !great(to)) { if (slam < .4) star(g, to.x, to.y - 6, 30 - slam * 40); for (let j = 0; j < 8; j++) { const b = -PI * (j + .5) / 8, d = 14 + slam * 34; dot(g, to.x + cos(b) * d, to.y + sin(b) * d * .9 + slam * slam * 30, j % 2 ? '#8a7a58' : C.pink, 4, 4); line(g, to.x + cos(b) * (d - 8), hy0 + sin(b) * (d - 8), to.x + cos(b) * d, hy0 + sin(b) * d, C.white); } }
  }
  // on whoever the strings go through: thin clean lines across the body, that part and close
  function seam(g, e, n, k) {
    const x = e.x, y = e.y - 16 - (e.z || 0), i = min(7, floor(k * 8)), lines = n === 3 ? 5 : n === 2 ? 4 : 3, len = [8, 20, 26, 28, 24, 18, 12, 6][i], off = [0, 0, 1, 2, 3, 2, 1, 0][i];
    for (let j = 0; j < lines; j++) {
      const tilt = n === 3 ? 1.15 : n === 2 ? (j % 2 ? .75 : -.75) : n ? .45 : -.45, c = cos(tilt), s = sin(tilt), d = (j - (lines - 1) / 2) * (n === 2 ? 3 : 6) + off * (j % 2 ? 1 : -1);
      line(g, x - c * len / 2 - s * d, y - s * len / 2 + c * d, x + c * len / 2 - s * d, y + s * len / 2 + c * d, i < 4 ? C.white : i < 6 ? C.pink : C.rose);
    }
    if (i >= 1 && i <= 3) for (let j = 0; j < 6; j++) { const a = j * 1.05 + n, r = 7 + i * 6; dot(g, x + cos(a) * r, y + sin(a) * r * .8, j % 2 ? C.pink : C.white); }
  }
  // who the strings go through, worked out on every screen from what is on it
  function struck(W, q, n) {
    const M = CUTS[n], full = M.arc * PI / 360; return W.enemies().filter((e) => { if (!e.alive) return false; const dx = e.x - q.x, dy = e.y - q.y, d = hypot(dx, dy); if (d > M.range + e.r) return false; let a = atan2(dy, dx) - q.face; a = atan2(sin(a), cos(a)); return Math.abs(a) <= full + atan2(e.r, max(6, d)); });
  }

  // Spider's Nest in pictures: lines one art pixel thin, white, with a broken shadow of the fruit's own colour under them
  const hair = (g, x0, y0, x1, y1, tone = C.white, from = 0, to = 1) => { const n = max(1, round(max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2)); for (let i = floor(n * from); i <= n * to; i++) { const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n; if (i % 2) dot(g, x, y + 2, C.dark); dot(g, x, y, tone); } };
  const rnd = (n) => { const v = sin(n * 127.1 + 31.7) * 43758.5453; return v - floor(v); };
  // the chords of the nest: from one anchor to another across the patch, some ends on the ground and some held up in the air
  function chords(x, y, sd) {
    const L = []; for (let i = 0; i < 18; i++) { const a = i * 2.39996 + rnd(sd + i) * .5, b = a + PI + (rnd(sd + i * 3) - .5) * 1.5, r = WEB.radius * (1.02 + .28 * rnd(sd + i * 5)), end = (v, k) => [x + cos(v) * r, y + sin(v) * r * WEB.flat - (rnd(sd + i * 7 + k) < .45 ? 14 + 34 * rnd(sd + i * 11 + k) : 0)]; L.push([...end(a, 1), ...end(b, 2)]); }
    return L;
  }
  function nest(g, q) {
    const m = q.move, t = q.t, after = t - m.wu, [x, y] = m.at || webAt(q), [hx, hy] = hand(q), L = m.lines || (m.lines = chords(x, y, floor(q.x) % 997 + floor(q.y) % 89));
    if (after < 0) { // threads fly from the fingers to their anchors
      const k = max(0, t / m.wu); L.forEach(([ax, ay], i) => { const u = min(1, max(0, (k - i * .022) / .5)); if (u <= 0) return; if (u < 1) { hair(g, hx, hy, ax, ay, C.pale, max(0, u - .45), u); star(g, hx + (ax - hx) * u, hy + (ay - hy) * u, 3); } else { if (i % 3 === 0 && k < .85) hair(g, hx, hy, ax, ay, C.pink); star(g, ax, ay, 3); } });
      return;
    }
    const gone = (after - .55) / .25; if (gone >= 1) return;
    L.forEach(([ax, ay, bx, by], i) => {
      const born = (i % 3) * .18 * (i < 9 ? 1 : .9) + (i % 6) * .008, a = after - born; if (a < 0) { star(g, ax, ay, 3); return; }
      if (gone > 0) { for (let s = 0; s < 6; s++) { if (rnd(i * 7 + s) < gone) continue; const u0 = s / 6, u1 = u0 + .1, drop = gone * gone * (16 + 20 * rnd(i + s * 3)); hair(g, ax + (bx - ax) * u0, ay + (by - ay) * u0 + drop, ax + (bx - ax) * u1, ay + (by - ay) * u1 + drop, C.pink); } return; }
      const u = min(1, a / .06), tw = a < .14 ? sin(a * 90) * 4 * (1 - a / .14) : 0; // it snaps tight and quivers
      if (u < 1) hair(g, ax, ay, ax + (bx - ax) * u, ay + (by - ay) * u); else { const mx = (ax + bx) / 2, my = (ay + by) / 2 + tw; hair(g, ax, ay, mx, my); hair(g, mx, my, bx, by); if (a < .09) { hair(g, ax, ay - 2, mx, my - 2, C.pale); hair(g, mx, my - 2, bx, by - 2, C.pale); star(g, mx + (bx - ax) * .2 * (rnd(i) - .5), my + (by - ay) * .2 * (rnd(i + 1) - .5), 7); } }
      star(g, ax, ay, 3); star(g, bx, by, 3);
    });
    for (const [at] of WEB.cuts) { const a = after - at; if (a < 0 || a > .12) continue; for (let j = 0; j < 9; j++) { const b = rnd(at * 90 + j) * 6.283, r = rnd(at * 50 + j * 3) * WEB.radius * .85, cx = x + cos(b) * r, cy = y + sin(b) * r * WEB.flat - 12, tl = rnd(j + at) * PI, l = 10 + 16 * (1 - a / .12); hair(g, cx - cos(tl) * l, cy - sin(tl) * l * .6, cx + cos(tl) * l, cy + sin(tl) * l * .6); star(g, cx, cy, 3); } }
  }
  // God Thread in pictures. Each line is one curve from your back, high into the air and down to its mark: it grows up and hangs, then dives
  const curveAt = (P, u) => { const v = 1 - u; return [v * v * v * P[0][0] + 3 * v * v * u * P[1][0] + 3 * v * u * u * P[2][0] + u * u * u * P[3][0], v * v * v * P[0][1] + 3 * v * v * u * P[1][1] + 3 * v * u * u * P[2][1] + u * u * u * P[3][1]]; };
  function wings(g, q, W) {
    const m = q.move, t = q.t, after = t - m.wu, c = cos(q.face), sn = sin(q.face), root = [q.x - c * 6, q.y - 24 - (q.z || 0) - sn * 4];
    if (!m.marks && after >= -.04) m.marks = speared(q, W.enemies()).map((e) => [e, e.x, e.y]);
    const marks = m.marks && m.marks.length ? m.marks.map(([e, x, y]) => (e.alive ? [e.x, e.y - (e.z || 0)] : [x, y])) : [[q.x + c * 120, q.y + sn * 120 + 12]];
    const gone = (after - .62) / .3; if (gone >= 1) return;
    for (let k = 0; k < GOD.n; k++) {
      const side = k < 8 ? -1 : 1, i = k % 8, mk = marks[k % marks.length], tip = [mk[0] + (rnd(k * 3.1) - .5) * 16, mk[1] - 8 + rnd(k * 5.7) * 12];
      // two wings: one swept back and high, one over your head, both bending forward in the end
      const p1 = side < 0 ? [root[0] - c * (44 + i * 18) - sn * (i - 4) * 16, root[1] - 132 + i * 6 - sn * (40 + i * 10)] : [root[0] - c * (28 - i * 17) + sn * (i - 4) * 16, root[1] - 168 + i * 11];
      const p2 = [tip[0] - c * (44 + i * 11) * (side < 0 ? 1.4 : .5) + (rnd(k) - .5) * 24, tip[1] - 76 - i * 12];
      const P = [root, p1, p2, tip], born = k * .012, grow = min(1, max(0, (t - born) / (m.wu * .72))), dive = max(0, min(1, (after - (k % 5) * .014) / GOD.dive));
      const sway = dive ? 0 : sin(t * 14 + k) * 3 * grow; P[1] = [p1[0] + sway, p1[1] + sway * .5];
      const u = .52 * grow + .48 * dive * dive; if (u <= 0) continue;
      let a = root; const N = 26; for (let j = 1; j <= N; j++) { const v = curveAt(P, u * j / N); if (gone > 0 && rnd(k * 31 + j) < gone) { a = v; continue; } const up = gone > 0 ? gone * gone * 26 * rnd(k + j) : 0; hair(g, a[0], a[1] - up, v[0], v[1] - up, gone > 0 ? C.pink : k % 2 ? C.pale : C.white); a = v; }
      if (gone <= 0) { if (dive < 1) star(g, a[0], a[1], dive > 0 ? 6 : 3); else if (after < GOD.dive + .5) star(g, tip[0], tip[1], 3); }
    }
    if (gone <= 0) { star(g, root[0], root[1], 5); for (const [at] of GOD.stabs) { const a = after - at; if (a < 0 || a > .1) continue; for (const mk of marks) { const x = mk[0], y = mk[1] - 8; star(g, x, y, 11); for (let j = 0; j < 7; j++) { const b = j * .9 + at * 20, r0 = 6 + a * 160, r1 = r0 + 14 * (1 - a * 8); hair(g, x + cos(b) * r0, y + sin(b) * r0 * .7, x + cos(b) * r1, y + sin(b) * r1 * .7); } } } }
  }
  // awake: fine threads stir out of the ground round your feet
  const awakeSeen = (q, me) => q.fruit === 'ito' && (q === me ? q.awake > 0 : Array.isArray(q.fk) && !!q.fk[4]); // p.awake is every fruit's: ask for the fruit first, also for yourself
  function stir(g, q, now) {
    const t = now / 1000; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + t * .5, r = 22 + 12 * rnd(i), x = q.x + cos(a) * r, y = q.y + sin(a) * r * .5, up = 14 + 22 * (.5 + .5 * sin(t * 3 + i * 2.1)), lean = sin(t * 2 + i) * 8; hair(g, q.x + cos(a) * 7, q.y + sin(a) * 3.5, x, y, C.pink); hair(g, x, y, x + lean, y - up, C.pale); dot(g, x + lean, y - up, C.white); }
  }

  // Parasite in pictures. A great web opens over the ground in front, three strings rise from your hands into a knot, and from the knot one runs to everybody
  const grip = (p, m, W) => (m.seen || (m.seen = caught(p, W.enemies())));
  const paraSpot = (q, L) => (L.length ? middle(L) : [q.x + cos(q.face) * 80, q.y + sin(q.face) * 80]);
  function paraFloor(g, q, now, W) {
    const m = q.move, t = q.t, grow = min(1, t / m.wu), after = t - m.wu, turn = now / 700;
    const x = q.x + cos(q.face) * 74, y = q.y + sin(q.face) * 74;
    if (after < PARA.snap) { web(g, x, y, 14 + grow * 70, .46, turn, C.rose, C.pink, false); ring(g, x, y, 20 + grow * 74, (20 + grow * 74) * .46, C.pale, 4, floor(now / 60)); return; }
    const L = grip(q, m, W), s = after - PARA.snap, [cx, cy] = m.spot || (m.spot = paraSpot(q, L));
    if (s < .4) { const k = s / .4; web(g, x, y, 84 + k * 20, .46, turn, C.rose, C.pink, true); ring(g, cx, cy, 10 + k * 66, (10 + k * 66) * .46, k < .35 ? C.white : C.pink, k > .5 ? 2 : 0); ring(g, cx, cy, 6 + k * 44, (6 + k * 44) * .46, C.rose, 3);
      for (let j = 0; j < 11; j++) { const b = j * 2 * PI / 11; let px = cx, py = cy; for (let d = 6; d < (26 + (j % 3) * 14) * min(1, k * 4); d += 5) { const nx = cx + cos(b + (d % 2 ? .13 : -.13)) * d, ny = cy + sin(b + (d % 2 ? .13 : -.13)) * d * .46; if (k < .75 || j % 2) line(g, px, py, nx, ny, '#5a4a38'); px = nx; py = ny; } } }
  }
  function puppets(g, q, now, W) {
    const m = q.move, t = q.t, after = t - m.wu, L = grip(q, m, W), fx = cos(q.face), fy = sin(q.face);
    const hands = [-1, 1].map((side) => [q.x + fx * 13 - fy * 5 * side, q.y - 22 - (q.z || 0) + fy * 8 + fx * 4 * side]);
    const [sx, sy] = m.spot || paraSpot(q, L), grow = min(1, t / m.wu), s = after - PARA.snap;
    // three strings go up from your hands into one knot, and from the knot one goes to each of them
    const kx = q.x + (sx - q.x) * .5, ky = min(q.y, sy) - 90 + sin(now / 140) * 2 + (s > 0 && s < .1 ? 14 : 0), up = min(1, t / (m.wu * .7));
    const roots = [hands[0], [(hands[0][0] + hands[1][0]) / 2 + fx * 3, (hands[0][1] + hands[1][1]) / 2 - 3], hands[1]];
    const bead = (x0, y0, mx, my, x1, y1, u) => { const v = 1 - u; star(g, v * v * x0 + 2 * u * v * mx + u * u * x1, v * v * y0 + 2 * u * v * my + u * u * y1, 3); };
    if (s <= .2) roots.forEach(([hx, hy], j) => {
      const x = hx + (kx - hx) * up, y = hy + (ky - hy) * up, mx = (hx + x) / 2 + (j - 1) * 30 * up + sin(now / 60 + j * 2) * 2, my = (hy + y) / 2 + (j - 1) * 6, look = s > .06 ? 2 : 0;
      string(g, hx, hy, mx, my, x, y, look, C.white); if (up < 1) star(g, x, y, 4); else if (s <= 0) bead(hx, hy, mx, my, x, y, (now / 300 + j / 3) % 1);
    });
    if (up >= 1 && s <= .1) { // the knot: thread wound round itself, with two loose ends
      const r = after >= 0 && after < .12 ? 10 : 8;
      for (let y = -r; y <= r; y += 2) for (let x = -r; x <= r; x += 2) { const d = x * x + y * y; if (d > r * r + 2) continue; const band = (x + y * 2 + 40) % 8 < 2 || (x * 2 - y + 40) % 10 < 2; dot(g, kx + x, ky + y, d > (r - 2) * (r - 2) ? C.dark : band ? C.rose : d < 12 ? C.white : C.pale); }
      for (const side of [-1, 1]) string(g, kx + side * r, ky, kx + side * (r + 7), ky - 8 + sin(now / 110 + side) * 3, kx + side * (r + 10), ky + 4, 0, C.pale);
      if (after >= -.08 && after < .14) star(g, kx, ky, 22 - Math.abs(after) * 80);
    }
    if (after < 0) return;
    L.forEach((e, n) => { // from the knot to the little cross over each of their heads
      if (e.alive === false || s > .2) return; const top = e.y - 34 - (e.z || 0) - (FK_lift(e, now) || 0), x = e.x + round(sin(now / 190 + e.x) * 3), y = top - 24, go = min(1, after / .08);
      const tx = kx + (x - kx) * go, ty = ky + (y - ky) * go, mx = (kx + tx) / 2 + sin(now / 50 + n) * 4, my = (ky + ty) / 2 - 8; string(g, kx, ky, mx, my, tx, ty, s > .06 ? 2 : 0, C.white);
      if (s <= 0) bead(kx, ky, mx, my, tx, ty, (now / 260 + n * .21) % 1);
      if (after < .16) { const r = 8 + after * 190; hoop(g, e.x, e.y - 18, PI / 2, r, C.white, .4); star(g, e.x, e.y - 18, 20 - after * 90); }
    });
    if (s >= 0 && s < .3) { // your hands close: they are dashed together
      const [cx, cy0] = [sx, sy - 18]; if (s < .1) { for (let y = -22; y <= 22; y += 2) for (let x = -22; x <= 22; x += 2) if (x * x + y * y < 440) dot(g, cx + x, cy0 + y, x * x + y * y < 200 ? C.white : C.pale); }
      for (let j = 0; j < 16; j++) { const b = j * PI / 8 + .1, r0 = 14 + s * 210, r1 = r0 + (j % 2 ? 16 : 40) * (1 - s * 3); line(g, cx + cos(b) * r0, cy0 + sin(b) * r0 * .8, cx + cos(b) * r1, cy0 + sin(b) * r1 * .8, j % 2 ? C.pink : C.white); }
      if (s > .03) for (const [a, c] of [[.7, C.white], [-.7, C.pink], [.12, C.pale]]) { const len = min(56, s * 420), c0 = cos(a) * len, s0 = sin(a) * len; if (s < .22) { line(g, cx - c0, cy0 - s0, cx + c0, cy0 + s0, c); line(g, cx - c0, cy0 - s0 + 2, cx + c0, cy0 + s0 + 2, C.dark); } }
    }
  }
  const FK_lift = (e, now) => window.FRUITKIT.shapeOf(e, now)?.lift;
  // a puppet: jerked up and down in the air, wound at the waist, strings from a little cross of wood over its head
  const hung = (e, now, mark) => ({ lift: 2 * round((8 + sin(now / 85 + e.x * .07) * 5) * min(1, mark.t * 4) / 2) });
  function dangle(g, e, now, mark) {
    const lift = hung(e, now, mark).lift, x = e.x, y = e.y - 18 - (e.z || 0) - lift, top = y - 40, sway = round(sin(now / 190 + e.x) * 3);
    const look = mark.t < .25 ? 2 : 0;
    for (const [dx, dy, cx] of [[0, -14, 0], [-11, 2, -14], [11, 2, 14]]) string(g, x + sway + cx * .7, top, x + (sway + cx) / 2, (top + y + dy) / 2 + 4, x + dx, y + dy, look, C.pale);
    if (!look) { line(g, x + sway - 11, top - 4, x + sway + 11, top + 4, C.dark); line(g, x + sway - 11, top - 6, x + sway + 11, top + 2, C.pink); line(g, x + sway - 11, top + 4, x + sway + 11, top - 4, C.rose); star(g, x + sway, top, 4); }
    for (let j = 0; j < 2; j++) for (let b = 0; b < 2 * PI; b += .22) dot(g, x + cos(b) * 12, y - 2 + j * 8 + sin(b) * 4, sin(b) > 0 ? C.white : C.rose);
  }

  // Birdcage in pictures: the grand one. The world goes dark, a knot is thrown high into the sky, thick bars of thread slam down round a whole field one after another,
  // great blades cross it again and again, and it ends as a pillar of light and two cuts across the whole screen. Far bars behind the bodies, near ones in front
  const topOf = (r) => 40 + r * .46;
  function knot(g, x, y, r) { for (let j = -r; j <= r; j += 2) for (let i = -r; i <= r; i += 2) { const d = i * i + j * j; if (d > r * r + 2) continue; const band = (i + j * 2 + 400) % 10 < 3 || (i * 2 - j + 400) % 12 < 2; dot(g, x + i, y + j, d > (r - 2) * (r - 2) ? C.dark : band ? C.rose : d < r * r * .25 ? C.white : C.pale); } }
  // thousands of small squares, gathered by colour and filled in one go each (one at a time they were slow on a cage this size). On big squares of 4
  const ORDER = [C.dark, C.rose, C.pink, C.pale, C.white];
  const batch = () => { const L = new Map(ORDER.map((c) => [c, []])); return { dot: (x, y, c, w = 4, h = 4) => L.get(c).push(floor(x / 2) * 2, floor(y / 2) * 2, w, h), fill: (g) => { for (const [c, a] of L) { if (!a.length) continue; g.fillStyle = c; g.beginPath(); for (let i = 0; i < a.length; i += 4) g.rect(a[i], a[i + 1], a[i + 2], a[i + 3]); g.fill(); } } }; };
  // a great blade of light from one end to the other: pointed at both ends, white inside, pink round it, a dark edge underneath
  function blade(g, x0, y0, x1, y1, w) {
    const len = hypot(x1 - x0, y1 - y0) || 1, ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux;
    const B = batch(); for (let d = 0; d <= len; d += 4) { const half = w * 2 * sin(d / len * PI); for (let o = -half - 4; o <= half + 2; o += 4) { const e = Math.abs(o) / (half || 1); B.dot(x0 + ux * d + nx * o, y0 + uy * d + ny * o, o < -half ? C.dark : e < .35 ? C.white : e < .65 ? C.pale : C.rose); } } B.fill(g);
  }
  const veil = (g, x, y, c) => { g.fillStyle = c; g.fillRect(floor(x - 1100), floor(y - 800), 2200, 1600); };
  // the bars. down(k) = how far bar k has come down from the top
  function dome(g, x, y, r, down, turn, front, now) {
    const N = 40, H = topOf(r), flat = CAGE.flat, apex = [x, y - H], B = batch(), tips = [];
    for (let k = 0; k < N; k++) {
      const b = k / N * 2 * PI + turn; if ((sin(b) > .05) !== front) continue; const part = down(k); if (part <= 0) continue;
      const fx = x + cos(b) * r, fy = y + sin(b) * r * flat, cx = x + cos(b) * r * 1.14, cy = y - H * .98 + sin(b) * r * flat, n = max(16, round((H + r) / 3.6)), bead = floor(now / 22 + k * 11) % 34;
      let px = apex[0], py = apex[1];
      for (let i = 0; i <= n * part; i++) {
        const u = i / n, v = 1 - u; px = v * v * apex[0] + 2 * u * v * cx + u * u * fx; py = v * v * apex[1] + 2 * u * v * cy + u * u * fy;
        const lit = (i + 34 - bead) % 34 < 5;
        if (front) { B.dot(px - 4, py, C.rose, 4, 4); B.dot(px + 4, py, C.dark, 2, 4); B.dot(px, py, lit ? C.pink : C.white, 4, 4); if (lit) { B.dot(px - 8, py, C.pale, 4, 4); B.dot(px + 6, py, C.pale, 4, 4); } }
        else { B.dot(px, py, lit ? C.pale : C.rose, 4, 4); B.dot(px + 4, py, C.dark, 2, 4); }
      }
      if (part < 1) tips.push([px, py, 7]); else if (front) tips.push([fx, fy, 4]);
    }
    if (down(N - 1) >= 1) for (const [h, rr] of [[.01, 1.02], [.28, 1.05], [.55, .9], [.8, .6]]) { const n = max(24, round(r * rr * 1.7)); for (let i = 0; i < n; i++) { const b = i / n * 2 * PI; if ((sin(b) > .05) !== front) continue; const X = x + cos(b) * r * rr, Y = y - H * h + sin(b) * r * rr * flat; B.dot(X, Y, front ? C.white : C.rose, 4, 4); B.dot(X, Y + 4, front ? C.rose : C.dark, 4, 2); } }
    B.fill(g); for (const [a, b, n] of tips) star(g, a, b, n);
  }
  // the throw, while the arm is raised
  function throwUp(g, q, now, W, front) {
    const m = q.move, k = q.t / m.wu, [x, y] = m.spot || (m.spot = spotOf(q)), R = CAGE.r0, H = topOf(R), flat = CAGE.flat;
    const fall = (i) => max(0, min(1, (k - .46 - i * 7 % 40 / 40 * .4) / .13));
    if (!front) {
      veil(g, x, y, `rgba(34,6,32,${(.48 * min(1, k * 2.2)).toFixed(2)})`); // the light goes out of the day
      const a = min(1, k * 1.5); web(g, x, y, R * a, flat, now / 900, C.rose, C.dark, false); ring(g, x, y, R * a, R * a * flat, C.white, 3, floor(now / 45)); ring(g, x, y, R * a * .7, R * a * .7 * flat, C.pink, 4, floor(now / 60));
      web(g, q.x, q.y - 2, 26 + k * 40, .46, -now / 300, C.pink, C.rose, false);
      if (k > .46) dome(g, x, y, R, fall, 0, false, now);
      return;
    }
    const hx = q.x, hy = q.y - 36 - (q.z || 0), u = max(0, min(1, (k - .16) / .3)), bx = hx + (x - hx) * u + sin(u * PI) * 70, by = hy + (y - H - hy) * u;
    for (let j = 0; j < 14; j++) { const b = j * PI / 7 + now / 190; for (let s = 0; s < 1; s += .05) { const h = (s + k * 1.6 + j * .09) % 1, r = 8 + (1 - h) * (110 - k * 40), bb = b + h * 2.4; dot(g, hx + cos(bb) * r, hy + sin(bb) * r * .7, h > .75 ? C.white : h > .4 ? C.pink : C.rose, h > .75 ? 4 : 2, 2); } } // every thread is drawn in to the hand
    if (u < 1) { knot(g, bx, by, 6 + round(min(1, k / .46) * 4) * 2); star(g, bx, by, 12 + k * 30); if (u > 0) for (let j = -1; j <= 1; j++) string(g, hx, hy, (hx + bx) / 2 + j * 22, (hy + by) / 2 + sin(now / 35 + j * 2) * 9, bx, by, 0, C.white); }
    else {
      dome(g, x, y, R, fall, 0, true, now); knot(g, x, y - H, 18);
      const f = k - .46; if (f < .16) { star(g, x, y - H, 80 - f * 300); ring(g, x, y - H, 18 + f * 300, 18 + f * 300, C.white, f > .08 ? 2 : 0); }
      for (let i = 0; i < 40; i++) { if (fall(i) < 1) continue; const since = k - (.59 + i * 7 % 40 / 40 * .4); if (since < 0 || since > .1) continue; const b = i / 40 * 2 * PI, fx = x + cos(b) * R, fy = y + sin(b) * R * flat; for (let j = 0; j < 6; j++) { const c = -PI * (j + .5) / 6, d = 6 + since * 190; dot(g, fx + cos(c) * d, fy + sin(c) * d * .8, j % 2 ? '#8a7a58' : C.pale, 4, 4); } } // each bar digs in
    }
    for (let j = 0; j < 3; j++) { const off = (j - 1) * 5; string(g, hx, hy, hx + off * 4 + sin(now / 50 + j) * 4, hy - 90, hx + off * 9, hy - 200 * min(1, k * 2), 0, C.pale); }
  }
  // the cage once it has landed
  function cageShot(g, c, now, front) {
    const { x, y, t } = c, over = t - CAGE.life, flat = CAGE.flat, r = over < 0 ? cageR(t) : CAGE.r1 * max(0, 1 - over / .1), turn = t * t * .22, H = topOf(r), last = CAGE.slices.length - 1;
    const dim = .48 * (over < .25 ? 1 : max(0, 1 - (over - .25) / .5));
    if (!front) {
      veil(g, x, y, `rgba(34,6,32,${dim.toFixed(2)})`);
      for (let n = 0; n < last; n++) { if (t < CAGE.slices[n][0]) break; const R = cageR(CAGE.slices[n][0]); for (let j = 0; j < 2; j++) { const a = n * 2.4 + j * 1.7 + .3, len = R * .85, ox = cos(n * 4.1 + j * 2) * R * .25, oy = sin(n * 3.3 + j) * R * .12; if (over > .4 && (n + j) % 2) continue; const x0 = x + ox - cos(a) * len, y0 = y + oy - sin(a) * len * flat, x1 = x + ox + cos(a) * len, y1 = y + oy + sin(a) * len * flat; line(g, x0, y0, x1, y1, '#3a2a20'); line(g, x0, y0 + 2, x1, y1 + 2, '#5a4a38'); } } // the ground is cut to pieces
      if (over < .1) { web(g, x, y, r, flat, turn, C.rose, C.pink, false); ring(g, x, y, r + 6, (r + 6) * flat, C.white, 4, floor(now / 30)); ring(g, x, y, r + 14, (r + 14) * flat, C.rose, 3, -floor(now / 45)); }
    }
    if (over < .1) {
      dome(g, x, y, r, () => 1, turn, front, now);
      for (const [h, step, spin, col] of front ? [[14, 9, -turn * 1.6, C.pink], [46, 11, turn * 2.1, C.pale]] : []) for (let k = 0; k < 13; k += 2) { const a = k / 13 * 2 * PI + spin, b = (k + step) / 13 * 2 * PI + spin; line(g, x + cos(a) * r, y - h + sin(a) * r * flat, x + cos(b) * r, y - h + sin(b) * r * flat, col); } // razor wire strung across, turning
      if (front) { knot(g, x, y - H, 18); star(g, x, y - H, 22 + sin(now / 60) * 8); for (let j = -1; j <= 1; j++) string(g, x + j * 8, y - H - 14, x + j * 30 + sin(now / 130 + j) * 8, y - H - 90, x + j * 80, y - H - 320, 0, C.pale); }
    }
    if (!front) return;
    if (t < .35) { for (let w = 0; w < 3; w++) { const s = t - w * .07; if (s < 0 || s > .22) continue; const R = CAGE.r0 + s * 900; ring(g, x, y, R, R * flat, s < .09 ? C.white : C.pink, s > .12 ? 2 : 0); ring(g, x, y, R - 6, (R - 6) * flat, C.rose, 2); } for (let j = 0; j < 30; j++) { const b = j * PI / 15, d = CAGE.r0 + 4 + t * 150; dot(g, x + cos(b) * d, y + sin(b) * d * flat - sin(min(1, t * 3) * PI) * (20 + j % 3 * 10), j % 2 ? '#8a7a58' : '#c8b890', 6, 6); } }
    for (let n = 0; n < last; n++) { // the blades
      const s = t - CAGE.slices[n][0]; if (s < 0 || s > .24) continue; const R = cageR(CAGE.slices[n][0]);
      for (let j = 0; j < (n ? 4 : 6); j++) {
        const a = n * 1.9 + j * .83 + (j % 2 ? 1.25 : 0), ox = cos(n * 3 + j * 2.2) * R * .3, oy = -34 + sin(n + j * 1.7) * 30, len = R * 1.05 * min(1, s * 11 + .25), c0 = cos(a) * len, s0 = sin(a) * len * .62;
        const late = s - j * .016; if (late < 0) continue;
        if (late < .12) blade(g, x + ox - c0, y + oy - s0, x + ox + c0, y + oy + s0, late < .06 ? 7 : 4);
        else for (let u = -1; u <= 1; u += .045) dot(g, x + ox + c0 * u, y + oy + s0 * u, Math.abs(u) < .5 ? C.pale : C.pink);
        if (late < .05) { star(g, x + ox + c0, y + oy + s0, 10); star(g, x + ox - c0, y + oy - s0, 10); }
      }
    }
    if (over >= 0 && over < .8) { // the end
      const cy = y - 30, w = 120 * max(0, 1 - over / .55) * min(1, over * 18);
      if (w > 1) for (let j = -w; j <= w; j += 2) { const e = Math.abs(j) / w; g.fillStyle = e < .4 ? C.white : e < .65 ? C.pale : e < .85 ? C.pink : C.rose; g.fillRect(floor((x + j) / 2) * 2, floor(y / 2) * 2 - 800, 2, 800 + round(cos(j / w * PI / 2) * w * .5)); } // a pillar of light
      for (let j = 0; j < 4; j++) for (let s = 0; s < 1; s += .02) { const a = s * 13 + j * PI / 2 - over * 16, rr = w + 12 + j * 3; if (over < .55 && sin(a) > -.3) dot(g, x + cos(a) * rr, y - s * 260 + sin(a) * rr * .3, j % 2 ? C.pink : C.white, 4, 2); } // threads winding up it
      for (let j = 0; j < 30; j++) { const b = j * 2 * PI / 30 + .07, r0 = 50 + over * 900, r1 = r0 + (j % 2 ? 90 : 240) * max(0, 1 - over * 1.6); line(g, x + cos(b) * r0, cy + sin(b) * r0 * .7, x + cos(b) * r1, cy + sin(b) * r1 * .7, j % 3 ? C.white : C.pink); }
      if (over > .1 && over < .5) { const len = min(1, (over - .1) * 9), thick = 26 * max(0, 1 - (over - .2) / .3); if (thick > 1) { blade(g, x - 660 * len, cy - 380 * len, x + 660 * len, cy + 380 * len, min(26, thick)); if (over > .15) blade(g, x + 660 * len, cy - 380 * len, x - 660 * len, cy + 380 * len, min(26, thick)); } }
      for (let w2 = 0; w2 < 3; w2++) { const s = over - w2 * .09; if (s < 0 || s > .4) continue; const R = 24 + s * 1500; ring(g, x, y, R, R * flat, s < .15 ? C.white : C.pink, s > .22 ? 2 : 0); ring(g, x, y, R - 8, (R - 8) * flat, C.rose, 3); }
      for (let j = 0; j < 20; j++) { const b = j * 1.3, d = 26 + over * (300 + (j % 4) * 150), up = sin(min(1, over * 1.4) * PI) * (40 + j % 5 * 14); dot(g, x + cos(b) * d, y + sin(b) * d * flat - up, j % 2 ? '#8a7a58' : '#c8b890', 8, 6); }
      for (let j = 0; j < 70; j++) { const X = x + ((j * 197) % 1120) - 560, Y = y - 420 + ((j * 53) % 150) + over * over * 340 + over * 60; if (over > .25) string(g, X, Y, X + 6, Y + 8, X + sin(now / 90 + j) * 6, Y + 18, over > .6 ? 2 : 1, C.pale); } // thread raining down
    }
  }

  // Sky Path in pictures: a cloud gathers where the strings bite, the strings stay taut as you swing, pink thread streams behind, and you land in a burst of web
  function cloud(g, x, y, k) {
    const puffs = [[-22, 3, 11], [-8, -5, 16], [10, -3, 14], [23, 4, 10], [2, 6, 13]];
    for (const [edge, c] of [[2, C.rose], [0, C.pale], [-4, C.white]]) for (const [dx, dy, r0] of puffs) { const r = (r0 + edge) * k; for (let j = -r; j <= r; j += 2) { const w = Math.sqrt(max(0, r * r - j * j)); if (w > 0) { g.fillStyle = c; g.fillRect(floor((x + dx * k - w) / 2) * 2, floor((y + dy * k + j - (edge < 0 ? 2 : 0)) / 2) * 2, round(w) * 2, 2); } } }
  }
  function skyShot(g, q, now, W) {
    const m = q.move, t = q.t, z = q.z || 0, a = q.face, hx = q.x + cos(a) * 5, hy = q.y - 30 - z;
    const from = m.seenFrom || (m.seenFrom = [q.x, q.y]), ax = from[0] + cos(a) * SKY.far * .5, ay = from[1] + sin(a) * SKY.far * .5 - SKY.high - 70;
    const u = max(0, min(1, (t - m.wu) / m.act)), gone = t - m.wu - m.act;
    if (t < m.wu) { const k = t / m.wu; for (const s of [-1, 1]) { const x = hx + (ax + s * 12 - hx) * k, y = hy + (ay - hy) * k; string(g, hx + s * 3, hy, (hx + x) / 2 + s * 14, (hy + y) / 2, x, y, 0, C.white); star(g, x, y, 6); } if (k > .4) cloud(g, ax, ay, (k - .4) / .6); return; }
    if (gone < .2) cloud(g, ax, ay + (gone > 0 ? -gone * 60 : sin(u * PI) * 5), gone > 0 ? 1 - gone * 4 : 1);
    if (gone < 0 && u < .76) { // the two strings you hang from, taut, with light running down them
      for (const s of [-1, 1]) { const x1 = hx + s * 4, mx = (ax + s * 12 + x1) / 2, my = (ay + hy) / 2; string(g, ax + s * 12, ay + 6, mx, my, x1, hy, 0, C.white); const v = (now / 260 + (s > 0 ? .5 : 0)) % 1; star(g, ax + s * 12 + (x1 - ax - s * 12) * v, ay + 6 + (hy - ay - 6) * v, 4); }
    }
    if (gone < .15) { // the thread that streams out behind
      m.trail = m.trail || []; if (gone < 0) m.trail.push([q.x, q.y - 16 - z, now]);
      while (m.trail.length && now - m.trail[0][2] > 260) m.trail.shift();
      for (let i = 1; i < m.trail.length; i++) { const [x0, y0] = m.trail[i - 1], [x1, y1] = m.trail[i]; for (const [off, c] of [[-9, C.rose], [0, C.white], [9, C.pink]]) { const w = off * (1 - i / m.trail.length); line(g, x0 - sin(a) * off + 0, y0 + off + w, x1 - sin(a) * off, y1 + off + w, c); } }
      if (u > .72 && gone < 0) for (let j = 0; j < 7; j++) { const o = (j - 3) * 6, bx = q.x + cos(a) * 14, by = q.y - z + 6; line(g, bx - sin(a) * o * .4, by + cos(a) * o * .4, bx - cos(a) * 34 - sin(a) * o, by - 44 - Math.abs(j - 3) * -5, j % 2 ? C.pale : C.white); } // the dive cuts the air
    }
    if (gone >= 0 && gone < .3) { // the landing
      const s = gone; if (!m.at) m.at = [q.x, q.y]; const [x, y] = m.at;
      web(g, x, y, min(SKY.radius + 14, 16 + s * 420), .5, .2, s < .12 ? C.white : C.pink, s < .18 ? C.pale : C.rose, s > .18);
      ring(g, x, y, 14 + s * 220, (14 + s * 220) * .5, s < .1 ? C.white : C.pink, s > .16 ? 2 : 0); if (s < .1) star(g, x, y - 10, 34 - s * 200);
      if (s < .2) for (let j = 0; j < 9; j++) { const b = j * 2 * PI / 9 + .2, fx = x + cos(b) * (SKY.radius - 6), fy = y + sin(b) * (SKY.radius - 6) * .5, drop = min(1, s * 14); line(g, fx, fy - 130, fx, fy - 130 + 130 * drop, j % 2 ? C.white : C.pink); line(g, fx + 2, fy - 130, fx + 2, fy - 130 + 130 * drop, C.rose); if (drop >= 1) star(g, fx, fy, 7); } // nine threads stab down round you
      if (s > .03 && s < .16) for (const [bx, by] of [[1, .55], [1, -.55]]) { const len = 30 + s * 500; line(g, x - bx * len, y - 12 - by * len, x + bx * len, y - 12 + by * len, C.white); line(g, x - bx * len, y - 10 - by * len, x + bx * len, y - 10 + by * len, C.rose); } // and two cuts cross
      for (let j = 0; j < 12; j++) { const b = -PI * (j + .5) / 12, d = 12 + s * 150; dot(g, x + cos(b) * d, y + sin(b) * d * .8 + s * s * 260, j % 2 ? '#8a7a58' : C.pale, 4, 4); }
    }
  }

  function under(g, now, W) {
    for (const q of crewOf(W)) { if (awakeSeen(q, W.player) && q.state !== 'dead') stir(g, q, now); if (webOf(q) || godOf(q) || flapping(q)) q.move.jetBlow = 1; }
    for (const q of crewOf(W)) { const links = chainOf(q, W); if (links) chain(g, q, links, now, false); if (skyOf(q)) q.move.jetBlow = 1; const c = cageOf(q, W, now); if (c) cageShot(g, c, now, false); if (cagingOf(q)) { q.move.jetBlow = 1; if (q.t < q.move.wu) throwUp(g, q, now, W, false); } }
    for (const q of crewOf(W)) { if (cutOf(q) >= 0 || shotOf(q) || paraOf(q)) q.move.jetBlow = 1; if (shotOf(q)) floorShot(g, q, now, W); if (paraOf(q)) paraFloor(g, q, now, W); } } // also for friends, before they are drawn
  function over(g, now, W) {
    for (const q of crewOf(W)) {
      const links = chainOf(q, W); if (links) chain(g, q, links, now, true);
      const c = cageOf(q, W, now); if (c) cageShot(g, c, now, true);
      if (cagingOf(q)) { if (q.t < q.move.wu) throwUp(g, q, now, W, true); continue; }
      if (skyOf(q)) { skyShot(g, q, now, W); continue; }
      if (shotOf(q)) { shot(g, q, now, W); continue; }
      if (paraOf(q)) { puppets(g, q, now, W); continue; }
      if (webOf(q)) { nest(g, q); continue; }
      if (godOf(q)) { wings(g, q, W); continue; }
      if (flapping(q)) continue;
      const n = cutOf(q); if (n < 0) continue; const m = q.move, i = drawing(m, q.t); if (i < 0) continue;
      if (n === 3) claw(g, q, i); else if (n === 2) cross(g, q, i); else slash(g, q, n, i);
      if (q.t >= m.wu + m.act * .4) { if (!m.itoHit) m.itoHit = struck(W, q, n); const k = (q.t - m.wu - m.act * .4) / (m.act * .6 + m.rec); for (const e of m.itoHit) seam(g, e, n, k); }
    }
  }
  // the storm lies over everything else
  function storms(g, now, W) { for (const q of crewOf(W)) { const s = stormOf(q, W, now); if (s) storm(g, q, s, W); } }
  // the whistle of the thread, once for each blow, for whoever is near enough to hear it
  function world(W) {
    const now = performance.now();
    for (const q of crewOf(W)) {
      stormSound(q, W, now); if (flapping(q)) continue;
      const c = cageOf(q, W, now);
      if (c) { // a clang for every slice, a boom for the crush
        const n = CAGE.slices.filter((v) => c.t >= v[0]).length, was = q.itoN || 0, near = hypot(c.x - W.player.x, c.y - W.player.y) <= 340, mine = q === W.player; q.itoN = n;
        if (n > was && near) {
          if (n === 1) { W.noise(.6, .24, 260); W.tone(55, .7, 'sine', .24, -22); W.tone(1900, .5, 'triangle', .06, -900); if (mine) { W.shake(12); W.freeze(.1); } }
          else if (n < CAGE.slices.length) { W.noise(.12, .14, 5400); W.tone(1100 + n * 190, .16, 'sine', .07, -900); W.tone(90, .15, 'sine', .1, -30); if (mine) W.shake(4); }
          else { W.noise(.9, .28, 420); W.tone(45, 1, 'sine', .28, -18); W.tone(2800, .4, 'sine', .09, -2400); W.tone(880, .7, 'triangle', .05, 700, .08); if (mine) { W.shake(16); W.freeze(.22); } }
        }
      } else q.itoN = 0;
      if (cagingOf(q)) { const m = q.move, near = hypot(q.x - W.player.x, q.y - W.player.y) <= 340; if (!m.itoHum) { m.itoHum = 1; if (near) { W.tone(110, .8, 'triangle', .09, 900); W.noise(.7, .07, 2600); } } const k = q.t / m.wu, bars = floor(max(0, k - .55) * 14); if (near && bars > (m.itoBars || 0)) { m.itoBars = bars; W.noise(.06, .1, 1800); W.tone(130 - bars * 6, .1, 'sine', .12, -40); if (q === W.player) W.shake(3); } continue; }
      if (skyOf(q)) {
        const m = q.move, near = hypot(q.x - W.player.x, q.y - W.player.y) <= 340, mine = q === W.player;
        if (!m.itoHum) { m.itoHum = 1; if (near) { W.tone(500, .22, 'triangle', .07, 1500); W.noise(.12, .07, 5000); } }
        if (!m.itoHeard && q.t >= m.wu) { m.itoHeard = 1; if (near) { W.noise(.6, .07, 1800); W.tone(260, .5, 'sine', .06, 500); } }
        if (!m.itoSlam && q.t >= m.wu + m.act) { m.itoSlam = 1; if (near) { W.noise(.3, .18, 320); W.tone(70, .4, 'sine', .18, -28); W.tone(2000, .18, 'sine', .06, -1600); if (mine) { W.shake(7); W.freeze(.07); } } }
        continue;
      }
      if (paraOf(q)) {
        const m = q.move, near = hypot(q.x - W.player.x, q.y - W.player.y) <= 340, mine = q === W.player;
        if (!m.itoHum) { m.itoHum = 1; if (near) { W.tone(180, .35, 'triangle', .07, 900); W.noise(.35, .05, 2600); } }
        if (!m.itoHeard && q.t >= m.wu) { m.itoHeard = 1; if (near) { for (let k = 0; k < 5; k++) W.tone([660, 784, 988, 1175, 1480][k], .22, 'triangle', .045, 60, k * .045); W.noise(.18, .1, 4800); if (mine) W.shake(3); } }
        if (!m.itoSlam && q.t >= m.wu + PARA.snap) { m.itoSlam = 1; if (near) { W.noise(.35, .18, 320); W.tone(60, .45, 'sine', .2, -24); W.tone(2400, .2, 'sine', .07, -2000); if (mine && m.seized && m.seized.length) { W.shake(7); W.freeze(.1); } } }
        continue;
      }
      if (godOf(q)) {
        const m = q.move, near = hypot(q.x - W.player.x, q.y - W.player.y) <= 340, mine = q === W.player;
        if (!m.itoHum) { m.itoHum = 1; if (near) { W.tone(400, m.wu, 'sine', .06, 1600); W.noise(.4, .06, 5000); } }
        if (!m.itoHeard && q.t >= m.wu) { m.itoHeard = 1; if (near) { W.noise(.25, .12, 6800); W.tone(2400, .2, 'triangle', .06, -1800); } }
        GOD.stabs.forEach(([at], i) => { if ((m.itoCut || 0) === i && q.t >= m.wu + at) { m.itoCut = i + 1; if (near) { W.noise(.14, .15, 3600); W.tone(1500 - i * 200, .12, 'sine', .09, -1100); W.tone(90, .2, 'sine', .14, -30); if (i === 2) { W.noise(.35, .18, 360); W.tone(55, .5, 'sine', .2, -20); } if (mine) W.shake(i === 2 ? 8 : 4); if (mine && i === 2 && m.on && m.on.length) W.freeze(.09); } } });
        continue;
      }
      if (webOf(q)) {
        const m = q.move, near = hypot(q.x - W.player.x, q.y - W.player.y) <= 340, mine = q === W.player;
        if (!m.itoHum) { m.itoHum = 1; if (near) { W.tone(900, .35, 'sine', .05, 1400); W.noise(.35, .05, 6000); } }
        WEB.cuts.forEach(([at], i) => { if ((m.itoCut || 0) === i && q.t >= m.wu + at) { m.itoCut = i + 1; if (near) { W.noise(.12, .12, 6400); W.tone(2600 - i * 300, .14, 'sine', .08, -1900); W.tone(1300 + i * 200, .1, 'triangle', .05, 600); if (i === 2) { W.noise(.3, .14, 500); W.tone(70, .4, 'sine', .16, -28); } if (mine) W.shake(i === 2 ? 7 : 3); if (mine && i === 0) W.freeze(.06); } } });
        continue;
      }
      if (shotOf(q)) {
        const m = q.move, near = hypot(q.x - W.player.x, q.y - W.player.y) <= 340, mine = q === W.player;
        if (!m.itoHum) { m.itoHum = 1; if (near) { W.tone(300, .3, 'triangle', .05, 1500); W.noise(.3, .05, 3000); } }
        if (!m.itoHeard && q.t >= m.wu) { m.itoHeard = 1; if (near) { W.noise(.16, .16, 5000); W.tone(2400, .16, 'sine', .08, -1900); W.tone(90, .3, 'sine', .16, -40); if (mine) W.shake(4); } }
        if (!m.itoYank && q.t >= m.wu + BULLET.fly) { m.itoYank = 1; if (near) { W.noise(.2, .14, 1500); W.tone(600, .24, 'triangle', .08, 1100); if (mine && m.at) { W.shake(5); W.freeze(.09); } } }
        if (!m.itoSlam && q.t >= m.wu + BULLET.fly + BULLET.time + .05) { m.itoSlam = 1; if (near && m.at && m.at.def && !great(m.at)) { W.noise(.3, .16, 300); W.tone(70, .4, 'sine', .18, -28); if (mine) W.shake(6); } }
        continue;
      }
      const n = cutOf(q); if (n < 0 || q.move.itoHeard || q.t < q.move.wu) continue; q.move.itoHeard = 1;
      if (hypot(q.x - W.player.x, q.y - W.player.y) > 340) continue;
      W.noise(.07, .07, 5200); W.tone([1500, 1750, 2000, 900][n], n === 3 ? .3 : .12, 'sine', .05, n === 3 ? -500 : -700);
      if (n >= 2) { W.tone(2600, .16, 'triangle', .025, -1400, .02); W.noise(.14, .06, 2600); }
      if (n === 3) { W.noise(.3, .12, 420); W.tone(80, .35, 'sine', .14, -26, .02); if (q === W.player) W.shake(4); }
    }
  }

  window.FRUITKIT.add({
    id: 'ito', style: 'String cuts',
    fruit: { name: 'Ito Ito no Mi', type: 'Paramecia', rarity: 'legendary', color: '#f0609c', dark: '#a8366c', role: 'Precision and combos', passive: 'Chain: every blow that lands makes the next 3% stronger, up to 15%. It comes apart after 3 seconds without one.', desc: 'A pale fruit wound in fine threads that will not come off. They say whoever eats it can pull anything like a puppet on its strings.', moves: [bullet, parasite, birdcage] },
    casts, attack, use, hit, under, over: (g, now, W) => { over(g, now, W); storms(g, now, W); }, world, fine: (ctx, now, W) => title(ctx, W), sound: () => true, cast: () => true, run: { 'cast:itoflap': loose, 'cast:itogod': stab, 'cast:itoweb': slice, 'cast:itobullet': shoot, 'cast:itopara': seize, 'cast:itocage': drop, 'cast:itosky': swing },
    tick: (p, dt, W) => { awakeTick(p, dt, W); cageTick(p, dt, W); stormTick(p, dt, W); }, zoom, reset, gear: key, air, body,
    hud: (p, F, W) => `<div style="font-size:15px;opacity:${p.itoG > 0 ? .55 : 1}"><kbd>${W.input.name(W.input.binds.gear.kb)}</kbd> Sky Path ${p.itoG > 0 ? Math.ceil(p.itoG) + 's' : ''}${W.mastery() < full() && !(p.awake > 0) ? '' : p.awake > 0 ? ` · <b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? ` · Awakening in ${Math.ceil(p.awakeCd)}s` : ' · hold: Awakening'}${p.itoLink ? ` · Chain +${Math.round(p.itoLink * CHAIN.per * 100)}%` : ''}</div>`, hudKey: (p) => `${Math.ceil(p.itoG || 0)}.${p.itoLink || 0}.${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    sheet: (F, W) => (F.id !== 'ito' ? '' : `<div class="fr"><kbd>${W.input.name(W.input.binds.gear.kb)}</kbd><div><b>Sky Path</b><small>${W.abilityDamage(F, { dmg: SKY.dmg })} damage · ${SKY.stam} stamina · ${SKY.cd}s cooldown</small><p>Strings catch a cloud: you swing over your enemies, out of their reach, and dive on them.</p></div></div>`), leave: (W) => reset(W.player), deal,
    pack: (p) => { const c = p.itoCage, st = p.itoStorm, a = p.awake > 0 ? 1 : 0; if (!c && !st && !p.itoLink && !a) return 0; const out = c ? [Math.round(c.x), Math.round(c.y), Math.round(c.t * 100) / 100, p.itoLink || 0, a] : [0, 0, -1, p.itoLink || 0, a]; if (st) out.push(Math.round(st.x), Math.round(st.y), Math.round(st.t * 100) / 100); return out; },
    status: { ito_yank: { max: BULLET.time, boss: 1, tick: yank }, ito_para: { hold: true, max: PARA.hold, shape: hung, draw: dangle } },
    icons: { ito_cage: ['....k....', '..kkwkk..', '.kwkwkwk.', 'kwkpwpkwk', 'kwkpwpkwk', 'kkkkkkkkk', 'kwkpwpkwk', 'kwkpwpkwk', 'kkkkkkkkk'], ito_para: ['..kpppk..', '.kpwwwpk.', '.kpppppk.', '.kpkpkpk.', '..w.w.w..', '..w.w.w..', '.kkkwkkk.', '..k...k..', '.k.....k.'], ito_bullet: ['......kk.', '.....kwwk', '....kpwwk', '...kpwpk.', '..kp.kk..', '.kp......', 'kp.......', 'p........', '.........'] },
  });
  window.COMBAT.FRUITS.ito.awake = [spiders, god, flap]; // after add: it makes the fruit anew
})();
