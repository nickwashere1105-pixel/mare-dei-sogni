// Mare dei Sogni: the Mochi Mochi no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-mochi-), through FRUITKIT.add: see docs/fruits/mochi.md
// Built one move at a time, each one shown to Nick first. So far: the four hits of M1 (a jab, a hook, a heavy cross and a slam from above) Z, Yaki Mochi, and X, Sticky Mochi. Original drawings on the player's own pirate.
'use strict';
(() => {
  const K = window.FRUITKIT, CLIP = 'cast:mochijab';
  const mine = (clip) => clip === CLIP || clip === 'cast:mochihookl' || clip === 'cast:mochihookr' || clip === 'cast:mochicross' || clip === 'cast:mochidrop' || clip === 'cast:mochiyaki';
  // ---------- numbers ----------
  const JAB = { wu: .14, act: .1, rec: .22, m: .85, stag: 8, stam: 10, knock: 14, lunge: 10, arc: 44 };
  // the hook: shorter than the jab. The arm swings out to one side (sweep) and curves in on whoever you are after; arc = what it can catch on the way
  const HOOK = { wu: .16, act: .12, rec: .24, m: .95, stag: 12, stam: 11, knock: 20, lunge: 10, arc: 150, sweep: 1, jetBlow: 1 }, HOOK_REACH = 46;
  // the heavy cross: the longest wind-up, one straight blow from the other shoulder that lands on whoever you are after and throws them back
  const CROSS = { wu: .24, act: .12, rec: .32, m: 1.3, stag: 22, stam: 14, knock: 46, lunge: 16, arc: 44, jetBlow: 1 }, CROSS_MORE = 8;
  // the slam, last of the four: no arm goes out. A big lump of hardened mochi falls on them from above
  const DROP = { wu: .34, act: .12, rec: .4, m: 1.7, stag: 32, stam: 18, knock: 30, lunge: 8, arc: 70, jetBlow: 1 }, DROP_MORE = 4;
  // Z, Yaki Mochi: the forearm turns to liquid mochi; thrown, it sets hard under Haki into a row of blocks with a fist at the end, a long way through everybody on the line
  const YAKI = 180;
  // X, Sticky Mochi: a lump thrown at them (or ahead). Where it lands it hits, holds who is there for a moment and stays as a patch that slows
  const STICKY = { fly: .3, far: 150, ahead: 100, r: 44, ry: .62, stay: 5, hold: 1.6, slow: .5, strong: .72 };
  const PATCHES = []; // what lies or flies in the world, the friends' too
  const inPatch = (q, t) => ((t.x - q.x) / (STICKY.r + t.r * .5)) ** 2 + ((t.y - q.y) / (STICKY.r * STICKY.ry + t.r * .5)) ** 2 < 1;
  const REACH = 56, GUN_REACH = 100, HAND = 20; // how far the bare fist goes · a gun fires from the end of the arm · the range of empty hands
  const bare = (w) => w === 'unarmed' || w === 'knuckles';

  // ---------- rules ----------
  function attack(kind, p, W) {
    if (kind !== 'light') return null; // the other blows are still to be shown: they stay as the weapon has them
    const w = p.wb.kind, more = bare(w) ? 0 : Math.max(0, p.wb.range - HAND), atk = bare(w) ? undefined : Math.max(W.handAtk(1.24), Math.round(p.wb.atk * 1.1));
    // x travels with the pirate, so that a friend draws the arm just as long. The hook swings the arm that holds the weapon; empty-handed it is the other one
    // its x also says where it is going, seen from the pirate: the enemy it is after, or straight ahead with nobody in reach
    const hand = p.combo % 4;
    if (hand === 1) {
      const reach = HOOK_REACH + more, foe = quarry(p, reach, W); if (foe) p.face = Math.atan2(foe.y - p.y, foe.x - p.x);
      const x = foe ? [reach, foe.x - p.x, foe.y - p.y] : [reach, Math.cos(p.face) * reach, Math.sin(p.face) * reach];
      return { cast: bare(w) ? 'mochihookl' : 'mochihookr', mv: { ...HOOK, range: reach, x, foe }, atk };
    }
    if (hand === 3) {
      const reach = p.wb.prof.ranged ? GUN_REACH : REACH + DROP_MORE + more, foe = quarry(p, reach, W); if (foe) p.face = Math.atan2(foe.y - p.y, foe.x - p.x);
      return { cast: 'mochidrop', mv: { ...DROP, arc: p.wb.prof.ranged ? 30 : DROP.arc, range: reach, x: foe ? [reach, foe.x - p.x, foe.y - p.y] : [reach], foe }, atk };
    }
    if (hand === 2) {
      const reach = p.wb.prof.ranged ? GUN_REACH : REACH + CROSS_MORE + more, foe = quarry(p, reach, W); if (foe) p.face = Math.atan2(foe.y - p.y, foe.x - p.x);
      return { cast: 'mochicross', mv: { ...CROSS, arc: p.wb.prof.ranged ? 26 : CROSS.arc, range: reach, x: foe ? [reach, foe.x - p.x, foe.y - p.y] : [reach], foe }, atk };
    }
    const gun = !!p.wb.prof.ranged, reach = gun ? GUN_REACH : REACH + more;
    return { cast: 'mochijab', mv: { ...JAB, arc: gun ? 26 : JAB.arc, range: reach, x: [reach] }, atk };
  }

  // Z goes down the line to the locked enemy, or to the nearest one on the side you are facing
  function use(i, a, W) { const p = W.player; if (i < 2 && !(p.fcd[i] > 0) && W.canAct()) { const foe = quarry(p, i ? STICKY.far : YAKI, W); if (foe) p.face = Math.atan2(foe.y - p.y, foe.x - p.x); } }
  // who the hook, the cross and the drop are after: the locked one if the arm gets there, else the nearest it can reach on the side you are facing
  function quarry(p, reach, W) {
    const gets = (t) => Math.hypot(t.x - p.x, t.y - p.y) <= reach + t.r, list = W.targets(); if (p.lock && list.includes(p.lock) && gets(p.lock)) return p.lock;
    let best = null, near = 1e9; for (const t of list) { const off = Math.abs(Math.atan2(Math.sin(Math.atan2(t.y - p.y, t.x - p.x) - p.face), Math.cos(Math.atan2(t.y - p.y, t.x - p.x) - p.face))), d = Math.hypot(t.x - p.x, t.y - p.y); if (gets(t) && off < 1.75 && d + off * 16 < near) { near = d + off * 16; best = t; } }
    return best;
  }
  // while the arm is out it stays on them, though they move and you step in (x goes to the friends too)
  function tick(p) { const m = p.move; if (p.state === 'attack' && m && m.foe && m.foe.alive && p.t < m.wu + m.act) { m.x[1] = m.foe.x - p.x; m.x[2] = m.foe.y - p.y; } }

  // the moment the lump leaves the hand, here and on a friend's screen. Where it is going travels in tx, ty
  function cast(F, m, c, mine, W) {
    if (m.cast !== 'mochisticky') return false;
    if (mine) {
      const p = W.player, foe = quarry(p, STICKY.far, W); let x = foe ? foe.x : c.x + Math.cos(c.a) * STICKY.ahead, y = foe ? foe.y : c.y + Math.sin(c.a) * STICKY.ahead;
      for (let i = 0; i < 12 && !W.walkable(x, y); i++) { x += (c.x - x) * .2; y += (c.y - y) * .2; } // not into the sea, not into a wall
      c.tx = Math.round(x); c.ty = Math.round(y);
    }
    PATCHES.push({ x: c.tx, y: c.ty, fx: c.x, fy: c.y, t: 0, m, mine, down: false });
    if (Math.hypot(c.x - W.player.x, c.y - W.player.y) < 340) { W.noise(.1, .07, 700); W.tone(170, .14, 'sine', .08, 90); }
    return true;
  }
  // every step: the lump lands; its owner deals the blow, whoever runs the enemies keeps them slow while they stand in it
  function patches(W, dt) {
    for (let i = PATCHES.length - 1; i >= 0; i--) {
      const q = PATCHES[i]; q.t += dt; if (q.t < STICKY.fly) continue;
      if (!q.down) {
        q.down = true;
        if (Math.hypot(q.x - W.player.x, q.y - W.player.y) < 340) { W.noise(.3, .13, 260); W.tone(66, .3, 'sine', .15, -28); W.shake(q.mine ? 4 : 2); }
        if (q.mine) for (const t of W.targets()) if (inPatch(q, t)) W.damage(t, q.m, Math.atan2(t.y - q.y, t.x - q.x));
      }
      if (q.t > STICKY.fly + STICKY.stay) { PATCHES.splice(i, 1); continue; }
      if (W.keeps()) for (const e of W.enemies()) if (e.alive && inPatch(q, e) && !(e.def && e.def.figure)) (e.marks || (e.marks = {}))[W.strong(e) ? 'mochidrag' : 'mochislow'] = { t: .12, v: 0, by: 0 }; // a status of its own, not slowT: that one paints them the blue of ice
    }
  }
  const reset = (p) => { for (let i = PATCHES.length - 1; i >= 0; i--) if (PATCHES[i].mine) PATCHES.splice(i, 1); };
  const leave = () => { PATCHES.length = 0; };

  // ---------- sounds: a low thud and a wet squelch, never a twang ----------
  function world(W, dt) {
    patches(W, dt);
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move; if (!m || !mine(m.clip) || p.t < m.wu) { p.mochiSaid = 0; continue; }
      if (p.mochiSaid) continue; p.mochiSaid = 1; if (p !== W.player && Math.hypot(p.x - W.player.x, p.y - W.player.y) > 340) continue;
      if (m.clip === 'cast:mochiyaki') { W.noise(.5, .17, 210); W.noise(.18, .1, 2200); W.tone(46, .45, 'sawtooth', .12, -18); if (p === W.player) W.shake(6); }
      else if (m.clip === 'cast:mochidrop') { W.noise(.32, .12, 190); W.tone(52, .34, 'sine', .17, -22); if (p === W.player) W.shake(4); }
      else if (m.clip === 'cast:mochicross') { W.noise(.2, .1, 240); W.tone(72, .24, 'sine', .14, -34); }
      else if (m.clip === CLIP) { W.noise(.09, .08, 380); W.tone(118, .13, 'sine', .1, -62); } else { W.noise(.15, .08, 290); W.tone(96, .17, 'sine', .11, -48); } // the hook is heavier and drags longer
    }
  }
  const hit = (t, m, a, d, W) => { if (m.cast === 'mochisticky') return { k: 'mochistuck', time: STICKY.hold }; if (m.clip === 'cast:mochidrop') W.freeze(.1); if (m.clip === 'cast:mochiyaki') W.freeze(.13); if (mine(m.clip)) { W.noise(.1, .09, 520); W.tone(78, .1, 'sine', .12, -30); } };

  // ---------- drawing ----------
  const INK = '#08060a', TONE = ['#fffdf4', '#f3e8d2', '#cdb6c2', '#9c7f98'], CRUST = ['#f4c878', '#d99a48', '#a4642e']; // cream that turns violet in the shade · the toasted crust where it has set hard
  // the eight drawings. until = the moment (0 wind-up 1 active 2 recovery 3) · at = how far out the fist is, in shares of the reach (below 0: drawn back, in pixels) · root, neck = half width of the arm · fist = its size · flat = squashed against what it hit · sag · crust 0-2
  const DRAWINGS = [
    { until: .4, at: .14, root: 6, neck: 6, fist: 6, sag: 0, crust: 0 },
    { until: .65, back: 6, root: 7, neck: 7, fist: 8, sag: 0, crust: 1 },
    { until: .85, back: 10, root: 8, neck: 8, fist: 9, sag: 0, crust: 2 },
    { until: 1, at: .55, root: 7, neck: 3.5, fist: 7, sag: 2, crust: 2, long: 1.3 },
    { until: 1.55, at: 1, root: 7, neck: 3, fist: 9, sag: 3, crust: 2, flat: .7, burst: 1 },
    { until: 2.15, at: .96, root: 7, neck: 3, fist: 8, sag: 9, crust: 2, strands: 1 },
    { until: 2.6, at: .55, root: 7, neck: 4.5, fist: 7, sag: 7, crust: 1, strands: 2 },
    { until: 3.1, at: .18, root: 5, neck: 5, fist: 5, sag: 2, crust: 0 },
  ];
  // the eight drawings of the cross. The fist grows and sets hard far behind, then lands big and stays dented in them before the mochi lets go
  const CROSSES = [
    { until: .35, back: 8, root: 7, neck: 5, fist: 7, sag: 0, crust: 0 },
    { until: .62, back: 19, root: 8, neck: 5, fist: 9, sag: 1, crust: 1 },
    { until: 1, back: 26, root: 8, neck: 5, fist: 11, sag: 2, crust: 2 },
    { until: 1.2, at: .8, root: 8, neck: 3.5, fist: 10, sag: 1, crust: 2, long: 1.4, trail: 1 },
    { until: 1.65, at: 1.03, root: 8, neck: 3.5, fist: 12, sag: 1, crust: 2, flat: .6, burst: 1, heavy: 1 },
    { until: 2.3, at: 1, root: 8, neck: 3.5, fist: 11, sag: 5, crust: 2, flat: .72, burst: 1, heavy: 1, strands: 1 },
    { until: 2.7, at: .6, root: 8, neck: 4, fist: 9, sag: 11, crust: 1, strands: 2 },
    { until: 3.1, at: .2, root: 6, neck: 5, fist: 6, sag: 4, crust: 0, strands: 1 },
  ];
  // the eight drawings of the slam. z = how high the lump is over the ground they stand on · rx, ry = half its width and height · splat = the dough on the ground
  const DROPS = [
    { until: .3, z: 56, rx: 11, ry: 11 },
    { until: .58, z: 60, rx: 20, ry: 19 },
    { until: .84, z: 62, rx: 28, ry: 26 },
    { until: 1, z: 30, rx: 24, ry: 31, drops: 1 },
    { until: 1.6, z: 0, rx: 37, ry: 21, splat: 44, burst: 1 },
    { until: 2.3, z: 0, rx: 41, ry: 15, splat: 50, burst: 1, crack: 1 },
    { until: 2.7, z: 0, rx: 40, ry: 10, splat: 48, crack: 1 },
    { until: 3.1, z: 0, rx: 27, ry: 5, splat: 38 },
  ];
  // the eight drawings of Yaki Mochi. size = half the size of what is at the end · back = drawn back (pixels) · at = how far out, in shares of the reach · liquid = still soft; without it, set hard under Haki
  const YAKIS = [
    { until: .28, size: 10, back: 8, liquid: 1 },
    { until: .55, size: 19, back: 28, liquid: 1 },
    { until: .78, size: 21, back: 30, liquid: 1 },
    { until: 1, size: 17, back: 36, liquid: 1, press: 1 },
    { until: 1.5, size: 18, at: 1, blast: 1 },
    { until: 2.15, size: 18, at: 1, blast: 1 },
    { until: 2.55, size: 14, at: .55 },
    { until: 3.1, size: 10, at: .16, liquid: 1 },
  ];
  const even = (v) => Math.round(v / 2) * 2;
  // the arm and the fist, as cells of 2x2: what they cover, then three tones by where the light falls, then the black line of a body
  function mochiArm(g, sx, sy, ex, ey, bx, by, a, D) { // from the shoulder s to the fist e, bent once toward b; a = the way the fist points
    const c = Math.cos(a), s = Math.sin(a), cells = new Map(), key = (i, j) => i * 4096 + j;
    const put = (x, y, kind) => { const k = key(x, y); if (!cells.has(k) || kind > cells.get(k)[2]) cells.set(k, [x, y, kind]); };
    const disc = (cx, cy, r, kind) => { for (let j = Math.floor((cy - r) / 2); j <= Math.ceil((cy + r) / 2); j++) for (let i = Math.floor((cx - r) / 2); i <= Math.ceil((cx + r) / 2); i++) if (Math.hypot(i * 2 + 1 - cx, j * 2 + 1 - cy) <= r) put(i, j, kind); };
    const len = Math.hypot(ex - sx, ey - sy), n = Math.max(2, Math.ceil(len / 2)), along = (t) => [(1 - t) * (1 - t) * sx + 2 * t * (1 - t) * bx + t * t * ex, (1 - t) * (1 - t) * sy + 2 * t * (1 - t) * (by + D.sag * 2) + t * t * ey];
    for (let q = 0; q <= n; q++) { const t = q / n, r = t < .5 ? D.root + (D.neck - D.root) * Math.min(1, t * 2.6) : D.neck + (D.fist * .55 - D.neck) * Math.max(0, t - .65) / .35, soft = Math.sin(t * len * .23 + 1.1) * Math.min(1.4, len / 30), [x, y] = along(t); disc(x, y, Math.max(2.5, r + soft), 1); } // the dough is never of one thickness
    disc(sx, sy + 1, D.root * .9, 1);
    // what has not let go yet hangs under it: a thread with a drop at its end
    if (D.strands) for (const [t, fall] of [[.36, 8], [.64, 14]]) { const [x, y0] = along(t), y = y0 + D.neck - 1, drop = D.strands === 2 ? fall + 6 : fall * .7; for (let d = 0; d <= drop; d += 2) disc(x, y + d, 1.5, 1); disc(x + 1, y + drop + 2, 3.2, 1); }
    const long = D.long || D.flat || 1, wide = D.flat ? 1.3 : 1, rx = D.fist * long, ry = D.fist * wide / (D.long ? 1.1 : 1), R = Math.ceil(Math.max(rx, ry)) + 2;
    for (let j = Math.floor((ey - R) / 2); j <= Math.ceil((ey + R) / 2); j++) for (let i = Math.floor((ex - R) / 2); i <= Math.ceil((ex + R) / 2); i++) {
      const dx = i * 2 + 1 - ex, dy = j * 2 + 1 - ey, u = dx * c + dy * s, v = dy * c - dx * s;
      if ((u / rx) ** 2 + (v / ry) ** 2 > 1) continue;
      put(i, j, D.crust === 2 && u > -rx * .05 ? 3 : D.crust === 1 && u > rx * .45 ? 3 : 2);
    }
    // three soft knuckles at the front
    if (D.fist > 5) for (const side of [-1, 0, 1]) disc(ex + c * rx * .72 - s * side * ry * .62, ey + s * rx * .72 + c * side * ry * .62, D.fist * .36, D.crust ? 3 : 2);
    const has = (i, j) => cells.has(key(i, j));
    g.fillStyle = INK; for (const [i, j] of cells.values()) for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!has(i + di, j + dj)) g.fillRect((i + di) * 2, (j + dj) * 2, 2, 2);
    for (const [i, j, kind] of cells.values()) {
      const top = !has(i, j - 1), low = !has(i, j + 1), under = !has(i, j + 2);
      let col = top ? TONE[0] : low ? TONE[2] : under && kind > 1 ? TONE[2] : TONE[1];
      if (kind === 3) col = top ? CRUST[0] : low ? CRUST[2] : (i * 3 + j * 5) % 11 === 0 ? CRUST[0] : (i + j * 3) % 7 === 0 ? CRUST[2] : CRUST[1];
      g.fillStyle = col; g.fillRect(i * 2, j * 2, 2, 2);
    }
  }
  // a small lump of mochi that has left the body: its edge is in its own colour, not the black of a limb
  const lump = (g, x, y, big) => { x = even(x); y = even(y); const w = big ? 6 : 4; g.fillStyle = TONE[3]; g.fillRect(x - 2, y, w + 4, w - 2); g.fillRect(x, y - 2, w, w + 2); g.fillStyle = TONE[1]; g.fillRect(x, y, w, w - 2); g.fillStyle = TONE[0]; g.fillRect(x, y, 2, 2); g.fillStyle = TONE[2]; g.fillRect(x + w - 2, y + w - 4, 2, 2); };
  // what flies off when it lands: lumps of dough, flattened where they stick
  function extras(g, ex, ey, a, D, k) {
    if (!D.burst) return;
    const out = D.fist + 4 + k * 9;
    for (const [turn, far, big] of [[-1.25, 1, 1], [-.6, 1.3, 0], [.7, 1.2, 1], [1.35, .9, 0], ...(D.heavy ? [[-2, 1.1, 1], [2.05, 1.2, 1], [-.2, 1.5, 0], [.25, 1.7, 0]] : [])]) lump(g, ex + Math.cos(a + turn) * out * far, ey + Math.sin(a + turn) * out * far, big);
  }
  // the dough that splashes out flat on the ground under the drop: it has left the arm, so its edge is its own colour
  function splat(g, x, y, r, flat = .45, rim = TONE[3]) {
    const ry = r * flat, inside = (i, j) => { const dx = i * 2 + 1 - x, dy = j * 2 + 1 - y, a = Math.atan2(dy / ry, dx / r), w = 1 + Math.sin(a * 7) * .16; return (dx / r) ** 2 + (dy / ry) ** 2 <= w * w; };
    for (let j = Math.floor((y - ry * 1.3) / 2); j <= Math.ceil((y + ry * 1.3) / 2); j++) for (let i = Math.floor((x - r * 1.3) / 2); i <= Math.ceil((x + r * 1.3) / 2); i++) {
      if (!inside(i, j)) continue;
      g.fillStyle = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1) ? rim : !inside(i, j + 2) ? TONE[2] : TONE[1]; g.fillRect(i * 2, j * 2, 2, 2);
    }
  }
  // the lump: something the fruit makes, so its edge is in its own colour. Round on top, flat underneath once it lands, the underside toasted hard
  function boulder(g, x, y, D) { // x, y = the ground under it
    const { rx, ry } = D, cy = y - D.z - ry * .8, low = D.splat ? .7 : 1;
    const inside = (i, j) => { const dx = i * 2 + 1 - x, dy = j * 2 + 1 - cy, a = Math.atan2(dy / ry, dx / rx), w = 1 + Math.sin(a * 5 + 1) * .06 + Math.sin(a * 9) * .03; return dy <= ry * low && (dx / rx) ** 2 + (dy / ry) ** 2 <= w * w; };
    for (let j = Math.floor((cy - ry * 1.2) / 2); j <= Math.ceil((cy + ry * 1.2) / 2); j++) for (let i = Math.floor((x - rx * 1.2) / 2); i <= Math.ceil((x + rx * 1.2) / 2); i++) {
      if (!inside(i, j)) continue;
      const dx = (i * 2 + 1 - x) / rx, dy = (j * 2 + 1 - cy) / ry, edge = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1), toast = dy > .12 + Math.sin(dx * 9) * .1;
      let col = dy < -.55 && dx < .15 && dx > -.65 ? TONE[0] : dx > .62 || dy > 0 ? TONE[2] : TONE[1];
      if (toast) col = (i * 3 + j * 5) % 11 === 0 ? CRUST[0] : (i + j * 3) % 7 === 0 ? CRUST[2] : CRUST[1];
      if (edge) col = toast ? CRUST[2] : TONE[3];
      g.fillStyle = col; g.fillRect(i * 2, j * 2, 2, 2);
    }
    // it splits where it hit
    if (D.crack) for (const [at, lean] of [[-.45, -1], [.1, 1], [.55, 1]]) for (let k = 0; k < ry * .9; k += 2) { g.fillStyle = TONE[3]; g.fillRect(even(x + at * rx + lean * (k % 6 < 3 ? k * .3 : k * .6)), even(cy - ry * .75 + k), 2, 2); }
  }
  // the slam: nothing of it hangs on the pirate, so it is all drawn over everybody
  function slamDown(ctx, gx, gy, D, k, alpha) {
    const g = window.PX.pen(ctx), was = ctx.globalAlpha; if (alpha != null) ctx.globalAlpha = alpha;
    if (D.splat) splat(g, even(gx), even(gy), D.splat);
    boulder(g, gx, gy, D);
    if (D.drops) for (const [dx, up, big] of [[-13, 24, 1], [11, 31, 0], [2, 40, 1]]) lump(g, gx + dx, gy - D.z - D.ry - up, big); // what trails behind it as it falls
    if (D.burst) for (const [side, far, rise, big] of [[-1, 1.05, 16, 1], [-1, 1.35, 4, 0], [-1, .8, 26, 0], [1, 1.1, 14, 1], [1, 1.4, 2, 0], [1, .75, 28, 1]]) lump(g, gx + side * D.splat * (far + k * .25), gy - rise - k * 8, big);
    g.flush(); ctx.globalAlpha = was;
  }
  // ---------- the light of a special move: gold and white, in even pixels, over everybody ----------
  const GLOW = ['#ffffff', '#ffe27a', '#ffb02a'];
  const dot = (g, x, y, col, big) => { g.fillStyle = col; g.fillRect(even(x), even(y), big ? 4 : 2, big ? 4 : 2); };
  const twinkle = (g, x, y, r) => { for (let d = 2; d <= r; d += 2) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(g, x + dx * d, y + dy * d, d > r / 2 ? GLOW[1] : GLOW[0]); dot(g, x, y, GLOW[0]); };
  // a line of pixels out from a point, thick near its root
  const ray = (g, x, y, a, from, to) => { for (let d = from; d <= to; d += 2) { const k = (d - from) / (to - from); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, GLOW[k < .35 ? 0 : k < .7 ? 1 : 2], k < .4); } };
  // ---------- Yaki Mochi: liquid while it loads; thrown, it sets into blocks of Haki with a fist at the end ----------
  const HAKI = ['#8d7ab0', '#2a2036', '#140e1c']; // lit top · face · shade
  // a shape on the screen: the cells that inside() picks, a black line round them (it is the pirate's own body)
  function slab(g, x0, y0, x1, y1, inside, shade) {
    const I = Math.floor(x0 / 2) - 1, J = Math.floor(y0 / 2) - 1, K1 = Math.ceil(x1 / 2) + 1, L = Math.ceil(y1 / 2) + 1, has = (i, j) => inside(i * 2 + 1, j * 2 + 1);
    for (let j = J; j <= L; j++) for (let i = I; i <= K1; i++) {
      if (has(i, j)) { g.fillStyle = shade(i * 2 + 1, j * 2 + 1, i, j); g.fillRect(i * 2, j * 2, 2, 2); }
      else if (has(i - 1, j) || has(i + 1, j) || has(i, j - 1) || has(i, j + 1)) { g.fillStyle = INK; g.fillRect(i * 2, j * 2, 2, 2); }
    }
  }
  // one block, seen a little from above and from the side: a face, a top and a flank, with heat in a seam
  function block(g, x, y, r) {
    x = even(x); y = even(y); const d = even(r * .55);
    const front = (px, py) => Math.abs(px - x) <= r && Math.abs(py - y) <= r;
    const top = (px, py) => { const k = y - r - py; return k > 0 && k <= d && px - x >= -r + k && px - x <= r + k; };
    const flank = (px, py) => { const k = px - x - r; return k > 0 && k <= d && py - y >= -r - k && py - y <= r - k; };
    slab(g, x - r - 2, y - r - d - 2, x + r + d + 2, y + r + 2, (px, py) => front(px, py) || top(px, py) || flank(px, py), (px, py) => {
      if (!front(px, py)) return top(px, py) ? HAKI[0] : HAKI[2];
      const dx = px - x, dy = py - y; if (dy < -r + 2) return '#c9b8e8'; if (dx < -r + 2) return HAKI[0]; return dy > r - 4 ? HAKI[2] : HAKI[1];
    });
    g.fillStyle = '#ff7a1a'; g.fillRect(even(x - r * .5), even(y + r * .45), even(r * .5), 2); g.fillRect(even(x), even(y + r * .45) - 2, even(r * .35), 2);
  }
  // the arm once it has set: blocks one after another from the shoulder to the hand, the further ones painted first
  function blocks(g, sx, sy, ex, ey, r) {
    const len = Math.hypot(ex - sx, ey - sy), n = Math.max(1, Math.ceil(len / (r * 1.75))), list = [];
    for (let i = 0; i < n; i++) { const t = (i + .5) / n; list.push([sx + (ex - sx) * t, sy + (ey - sy) * t]); }
    list.sort((p, q) => p[1] - q[1] || q[0] - p[0]); for (const [x, y] of list) block(g, x, y, r);
  }
  // the hand at the end: an ordinary clenched fist, wrist, four fingers and a thumb across them, black with Haki
  function hand(g, x, y, a, r) {
    const c = Math.cos(a), s = Math.sin(a), up = c >= 0 ? 1 : -1, at = (px, py) => [((px - x) * c + (py - y) * s) / r, ((py - y) * c - (px - x) * s) * up / r]; // u to the front, v below 0 to the sky
    const palm = (u, v) => Math.abs(u) <= .9 && Math.abs(v) <= .95 && !(Math.abs(u) > .6 && Math.abs(v) > .68);
    const knuckle = (u, v) => [-.68, -.23, .23, .68].some((k) => Math.hypot(u - .9, v - k) <= .26);
    const thumb = (u, v) => ((u - .28) / .58) ** 2 + ((v - .62) / .34) ** 2 <= 1;
    const all = (u, v) => palm(u, v) || knuckle(u, v) || thumb(u, v) || (u >= -1.45 && u <= -.85 && Math.abs(v) <= .62);
    slab(g, x - r * 1.9, y - r * 1.9, x + r * 1.9, y + r * 1.9, (px, py) => all(...at(px, py)), (px, py) => {
      const [u, v] = at(px, py), px1 = 2.2 / r;
      if (thumb(u, v)) return !thumb(u, v - px1) ? '#c9b8e8' : !thumb(u - px1, v) || !thumb(u + px1, v) || !thumb(u, v + px1) ? INK : HAKI[1];
      if (u > .2 && [-.45, 0, .45].some((k) => Math.abs(v - k) < px1 * .6)) return INK; // between the fingers
      if (u > .12 && u < .12 + px1) return HAKI[0];
      if (!all(u, v - px1 * 1.5)) return '#c9b8e8';
      return v < -.45 ? HAKI[0] : v > .45 ? HAKI[2] : HAKI[1];
    });
  }
  // the mochi while it is liquid: a heavy slopping mass on the end of a sagging rope of itself, running and dripping to the ground
  function liquid(g, sx, sy, ex, ey, r, t, floor) {
    const blobs = [[ex, ey, r * .78]];
    for (let i = 0; i < 6; i++) { const b = i * 1.05 + t * 7 * (i % 2 ? 1 : -.7), far = r * (.5 + .22 * Math.sin(t * 11 + i * 2)); blobs.push([ex + Math.cos(b) * far, ey + Math.sin(b) * far * .72, r * (.34 + .1 * Math.sin(t * 9 + i))]); }
    for (let i = 0; i <= 8; i++) { const k = i / 8; blobs.push([sx + (ex - sx) * k, sy + (ey - sy) * k + Math.sin(k * Math.PI) * (5 + 3 * Math.sin(t * 13 + i)), 5 + (i % 2) + k * 3]); }
    // what runs off it: threads stretching down, each with a drop at its end
    for (const [dx, long, phase] of [[-.55, 20, 0], [.1, 28, .4], [.6, 16, .7]]) { const k = (t * 1.6 + phase) % 1, x = ex + dx * r, y0 = ey + r * .45, y = Math.min(floor, y0 + k * long); for (let yy = y0; yy <= y; yy += 2) blobs.push([x, yy, 1.8]); blobs.push([x, y + 2, 3.6]); }
    splat(g, even(ex), even(floor), r * (.7 + .25 * Math.sin(t * 8)), .4);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const [x, y, q] of blobs) { x0 = Math.min(x0, x - q); y0 = Math.min(y0, y - q); x1 = Math.max(x1, x + q); y1 = Math.max(y1, y + q); }
    const inside = (px, py) => blobs.some(([x, y, q]) => (px - x) ** 2 + (py - y) ** 2 <= q * q);
    slab(g, x0, y0, x1, y1, inside, (px, py) => (!inside(px, py - 3) ? TONE[0] : !inside(px, py + 3) ? TONE[2] : !inside(px, py + 6) ? TONE[2] : TONE[1]));
    // wet: shine that slides round it, and a swirl inside
    for (let i = 0; i < 14; i++) { const b = t * 9 + i * .22, q = r * (.25 + i * .028); g.fillStyle = i < 5 ? TONE[0] : TONE[2]; g.fillRect(even(ex + Math.cos(b) * q), even(ey + Math.sin(b) * q * .7), 4, 2); }
    g.fillStyle = '#ffffff'; g.fillRect(even(ex - r * .45), even(ey - r * .45), 6, 2); g.fillRect(even(ex - r * .55), even(ey - r * .3), 2, 4);
    for (let i = 0; i < 6; i++) { const k = (t * 2 + i / 6) % 1, b = i * 1.9; lump(g, ex + Math.cos(b) * r * (.9 + k), ey + Math.sin(b) * r * (.6 + k * .5) + k * k * 14, i % 3 === 0); }
  }
  // Haki crackles: a short jagged stroke, black with a red edge
  function bolt(g, x, y, a, len, seed) {
    let px = x, py = y; for (let n = 1; n <= 4; n++) { const off = ((seed * 7 + n * 13) % 5 - 2) * 3, qx = x + Math.cos(a) * len * n / 4 - Math.sin(a) * off, qy = y + Math.sin(a) * len * n / 4 + Math.cos(a) * off;
      for (let k = 0; k <= 1; k += .2) { const bx = even(px + (qx - px) * k), by = even(py + (qy - py) * k); g.fillStyle = '#d01c3c'; g.fillRect(bx - 2, by, 6, 2); g.fillStyle = INK; g.fillRect(bx, by, 2, 2); } px = qx; py = qy; }
  }
  // over everybody: the press before the shot, then the grill-fire burst where the fist lands, and embers
  function yakiLight(g, sx, sy, ex, ey, a, D, u) {
    const beat = Math.floor(u * 16);
    if (u < 1) {
      if (!D.press) return; // about to be thrown: the Haki takes hold
      for (let i = 0; i < 3; i++) bolt(g, ex, ey, i * 2.1 + beat * .9, D.size + 14, beat + i);
      if (u > .9) twinkle(g, ex - D.size * .5, ey - D.size * .5, 12);
      return;
    }
    if (u > 2.4) return;
    const t = u - 1, c = Math.cos(a), s = Math.sin(a), len = Math.hypot(ex - sx, ey - sy), x = ex + c * (D.size + 10), y = ey + s * (D.size + 10); // just past the knuckles, so that the hand stays in sight
    if (t < 1.1) for (let i = 0; i < 4; i++) bolt(g, sx + c * len * ((i * .27 + t * .4) % 1), sy + s * len * ((i * .27 + t * .4) % 1), a + (i % 2 ? 1.5 : -1.5) + ((beat + i) % 3 - 1) * .4, 16 + (i % 3) * 5, beat + i * 3);
    // speed torn off both sides
    if (t < .6) for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, off = side * (14 + (i * 7) % 14), from = (i * 41 + t * 300) % Math.max(24, len); ray(g, sx + c * from - s * off, sy + s * from + c * off, a, 0, 24); }
    if (D.blast) {
      // the burst: a white heart, two rings of fire running out, long spikes, blocks and smoke thrown off
      const k = Math.min(1, t / 1.1);
      if (t < .2) { const r = 9 + t * 40; for (let j = -r; j <= r; j += 2) { const w = Math.sqrt(r * r - j * j); g.fillStyle = Math.abs(j) < r * .45 ? GLOW[0] : GLOW[1]; g.fillRect(even(x + c * 8 - w), even(y + s * 8 + j), even(w * 2), 2); } }
      for (const [start, col, big] of [[0, '#ffb02a', 1], [.18, '#ff5a1a', 1], [.36, '#d01c3c', 0]]) { const q = t - start; if (q < 0 || q > .7) continue; const r = 16 + q * 70; for (let b = 0; b < 6.28; b += 3 / r) { if (q > .4 && Math.sin(b * 11) < 0) continue; dot(g, x + Math.cos(b) * r, y + Math.sin(b) * r, q < .15 ? GLOW[0] : col, big && q < .45); } }
      if (t < .55) for (let i = 0; i < 12; i++) ray(g, x, y, a + i * .524, 18 + t * 70, 18 + t * 70 + (i % 2 ? 16 : 32) * (1 - t));
      for (let i = 0; i < 9; i++) { const b = i * .7 + .2, r = 12 + k * (34 + (i % 3) * 12), px = even(x + Math.cos(b) * r), py = even(y + Math.sin(b) * r * .8 - Math.sin(k * Math.PI) * 14), z = i % 3 ? 4 : 6; if (k < 1) { g.fillStyle = INK; g.fillRect(px - 2, py - 2, z + 4, z + 4); g.fillStyle = i % 2 ? TONE[1] : '#2a2036'; g.fillRect(px, py, z, z); g.fillStyle = i % 2 ? TONE[0] : '#8d7ab0'; g.fillRect(px, py, z, 2); } }
      for (let i = 0; i < 7; i++) lump(g, x + Math.cos(i * 2.4) * (10 + k * 30), y - k * 26 + Math.sin(i * 2.4) * (8 + k * 14), i % 2);
    }
    for (let i = 0; i < 10; i++) { const q = (t * 1.3 + i * .1) % 1; dot(g, x + Math.cos(i * 1.9) * (8 + q * 40), y + Math.sin(i * 1.9) * 14 - q * 34, i % 2 ? '#ff7a1a' : '#ffe27a', i % 3 === 0); }
    for (let i = 0; i < 4; i++) if ((beat + i) % 3 === 0) twinkle(g, x + Math.cos(i * 1.7) * 30, y + Math.sin(i * 1.7) * 26, 8);
  }
  // the patch on the ground, under everybody: a wide skin of dough, toasted heaps in it, bubbles that swell and burst, a shine that runs over it
  function under(ctx) {
    if (!PATCHES.length) return; const g = window.PX.pen(ctx);
    for (const q of PATCHES) {
      if (!q.down) continue; const age = q.t - STICKY.fly, grow = Math.min(1, .45 + age * 4), end = Math.min(1, (STICKY.stay - age) / .6), r = STICKY.r * grow * (.4 + .6 * end);
      splat(g, even(q.x), even(q.y), r * 1.06, STICKY.ry, CRUST[2]);
      for (const [dx, dy, size] of [[-.45, -.14, .34], [.4, .18, .4], [.12, -.34, .24], [-.18, .34, .28]]) splat(g, even(q.x + dx * r), even(q.y + dy * r), r * size, .55, CRUST[1]);
      for (const [dx, dy] of [[-.52, -.2], [.36, .08], [.05, -.4], [-.22, .3], [.62, .22]]) { g.fillStyle = CRUST[1]; g.fillRect(even(q.x + dx * r), even(q.y + dy * r), 4, 2); g.fillStyle = CRUST[0]; g.fillRect(even(q.x + dx * r), even(q.y + dy * r) - 2, 2, 2); }
      for (let i = 0; i < 4; i++) { const k = (age * .9 + i * .29) % 1, x = q.x + Math.cos(i * 2.3) * r * .55, y = q.y + Math.sin(i * 2.3) * r * STICKY.ry * .55; if (end < 1) continue; if (k < .8) boulder(g, even(x), even(y), { rx: 3 + k * 7, ry: 3 + k * 5, z: -2, splat: 1 }); else twinkle(g, x, y - 6, 4 + (k - .8) * 20); }
      if (end >= 1) { const k = (age * .7) % 1; for (let i = -3; i <= 3; i++) dot(g, q.x + (k * 1.4 - .7) * r + i * 3, q.y - i * 2, GLOW[0]); }
    }
    g.flush();
  }
  // the lump in the air and the burst where it comes down, over everybody
  function flights(ctx) {
    if (!PATCHES.length) return; const g = window.PX.pen(ctx);
    for (const q of PATCHES) {
      if (!q.down) {
        const k = Math.min(1, q.t / STICKY.fly), at = (j) => [q.fx + (q.x - q.fx) * j, q.fy + (q.y - q.fy) * j, 26 * (1 - j) + Math.sin(j * Math.PI) * 46];
        for (let n = 4; n > 0; n--) { const [x, y, z] = at(Math.max(0, k - n * .09)); lump(g, x, y - z - 8, n < 3); if (n % 2) twinkle(g, x + n * 4, y - z - 14, 6); }
        const [x, y, z] = at(k), turn = Math.sin(q.t * 40) * 2; boulder(g, even(x), even(y), { rx: 18 + turn, ry: 18 - turn, z, splat: 0 });
        continue;
      }
      const t = q.t - STICKY.fly; if (t > .5) continue;
      for (let i = 0; i < 12; i++) { const b = i * .524, far = STICKY.r * (.6 + t * 2.2) * (i % 2 ? 1 : .8); lump(g, q.x + Math.cos(b) * far, q.y + Math.sin(b) * far * STICKY.ry - Math.sin(Math.min(1, t * 2.4) * Math.PI) * (i % 2 ? 22 : 36), i % 3 === 0); }
      const rr = STICKY.r * (.5 + t * 2.4); for (let b = 0; b < 6.28; b += .07) { if (t > .3 && Math.sin(b * 9) < 0) continue; dot(g, q.x + Math.cos(b) * rr, q.y + Math.sin(b) * rr * STICKY.ry, GLOW[t < .2 ? 0 : 1], t < .25); }
      if (t < .26) for (let i = 0; i < 9; i++) ray(g, q.x, q.y - 8, -Math.PI + i * Math.PI / 8, 12 + t * 80, 12 + t * 80 + (i % 2 ? 22 : 38));
      for (let i = 0; i < 6; i++) if ((Math.floor(t * 20) + i) % 3) twinkle(g, q.x + Math.cos(i * 1.7) * (24 + t * 70), q.y - 14 + Math.sin(i * 1.7) * (16 + t * 40), i % 2 ? 6 : 10);
    }
    g.flush();
  }
  // who it holds has a heap of it round their feet and threads up their legs
  const stuck = { hold: true, max: 2, draw(ctx, e, now) { const g = window.PX.pen(ctx), x = even(e.x), y = even(e.y); boulder(g, x, y + 4, { rx: 13, ry: 7, z: -2, splat: 1 }); for (const [dx, up] of [[-8, 11], [8, 8]]) { for (let d = 0; d <= up; d += 2) { const px = even(x + dx * (1 - d / up * .4)); g.fillStyle = TONE[3]; g.fillRect(px - 2, y - d, 2, 2); g.fillStyle = TONE[1]; g.fillRect(px, y - d, 2, 2); } lump(g, x + dx * .6, y - up - 2, 0); } if (Math.floor(now / 160) % 3 === 0) twinkle(g, x + 11, y - 10, 6); g.flush(); } };
  // what is over everybody this frame: body() leaves it here and over() draws them
  const ON_TOP = [];
  const over = (ctx) => { for (const draw of ON_TOP) draw(); ON_TOP.length = 0; flights(ctx); };
  // what is held, carried to the end of the arm and pointed the way of the blow. cells = [x, y, colour] on the screen, hx, hy = the hand they were painted in
  function carried(g, cells, hx, hy, ex, ey, a) {
    if (!cells.length) return 0;
    let far = 0, base = 0; const at = new Map();
    for (const [x, y, col] of cells) { const dx = x + 1 - hx, dy = y + 1 - hy, d = Math.hypot(dx, dy); if (d > far) { far = d; base = Math.atan2(dy, dx); } at.set(Math.round(dx / 2) * 4096 + Math.round(dy / 2), col); }
    const turn = a - base, c = Math.cos(turn), s = Math.sin(turn), R = Math.ceil(far / 2) + 1, out = [];
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const x = i * 2, y = j * 2, col = at.get(Math.round((x * c + y * s) / 2) * 4096 + Math.round((y * c - x * s) / 2)); if (col) out.push([even(ex + x - 1), even(ey + y - 1), col]); }
    // out here it crosses pale dough: it gets the black line of the arm that carries it
    g.fillStyle = INK; for (const [x, y] of out) { g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); }
    for (const [x, y, col] of out) { g.fillStyle = col; g.fillRect(x, y, 2, 2); }
    return far;
  }
  // without the small bodies of chunk.js: a plain blade, shaft or barrel
  function plain(g, kind, gun, ex, ey, a) {
    const c = Math.cos(a), s = Math.sin(a), n = gun ? 7 : kind === 'staff' || kind === 'spear' || kind === 'greatsword' ? 14 : kind === 'daggers' ? 5 : 10;
    g.fillStyle = INK; for (let i = 0; i < n; i++) { const x = even(ex + c * i * 2), y = even(ey + s * i * 2); g.fillRect(x - 2, y, 6, 2); g.fillRect(x, y - 2, 2, 6); }
    for (let i = 0; i < n; i++) { g.fillStyle = gun ? '#4a4652' : kind === 'staff' ? '#8a5a32' : i < 2 ? '#d4a838' : '#dfe5ee'; g.fillRect(even(ex + c * i * 2), even(ey + s * i * 2), 2, 2); }
    return n * 2;
  }
  // the same pirate with nothing to hold: the weapons (the first three things worn) are not slung on the back either, they are out at the end of the arm
  function emptyHanded(s) { const w = s.look && s.look.wear; return { ...s, weapon: 'unarmed', stow: null, look: w ? { ...s.look, wear: w.map((v, i) => (i < 3 ? 0 : v)) } : s.look }; }
  // the eight drawings of the hook. off = how far to the side of the target the fist is (radians, below 0: the side it starts from) · at = how far out, in shares of the way to the target
  // it is on the target from the first drawing of the blow: the sweep of game.js catches them early and the game stops on that drawing
  const SWINGS = [
    { until: .4, off: -1.3, at: .45, root: 6, neck: 6, fist: 6, sag: 0, crust: 0 },
    { until: .7, off: -1.75, at: .55, root: 7, neck: 6, fist: 8, sag: 1, crust: 1 },
    { until: 1, off: -2, at: .65, root: 8, neck: 6, fist: 9, sag: 1, crust: 2 },
    { until: 1.25, off: -.22, at: 1.03, root: 7, neck: 3.5, fist: 8, sag: 1, crust: 2, long: 1.2, trail: 1 },
    { until: 1.6, off: 0, at: 1, root: 7, neck: 3.5, fist: 9, sag: 1, crust: 2, flat: .7, burst: 1 },
    { until: 2.15, off: .08, at: .98, root: 7, neck: 3.5, fist: 9, sag: 3, crust: 2, flat: .8, burst: 1 },
    { until: 2.55, off: -.15, at: .72, root: 7, neck: 3.5, fist: 8, sag: 8, crust: 1, strands: 2 },
    { until: 3.1, off: -.4, at: .34, root: 5, neck: 5, fist: 5, sag: 3, crust: 0, strands: 1 },
  ];
  function body(ctx, p, look, o, fx, clip, now, S, W) {
    const m = p.move; if (p.state !== 'attack' || !m || !mine(clip) || p.swim || p.gear) return false;
    m.jetBlow = 1; // no drawn swoosh of the weapon over this arm, for a friend either (trail() in game.js)
    const drop = clip === 'cast:mochidrop', cross = clip === 'cast:mochicross', thrust = clip === 'cast:mochiyaki', hook = clip === 'cast:mochihookl' || clip === 'cast:mochihookr', side = clip === 'cast:mochihookl' ? 'l' : 'r', list = thrust ? YAKIS : drop ? DROPS : cross ? CROSSES : hook ? SWINGS : DRAWINGS;
    const u = p.t < m.wu ? p.t / m.wu : p.t < m.wu + m.act ? 1 + (p.t - m.wu) / m.act : Math.min(3, 2 + (p.t - m.wu - m.act) / m.rec), n = list.findIndex((d) => u < d.until), D = list[n < 0 ? list.length - 1 : n];
    if (drop) {
      const x = m.x || [], far = (m.x && m.x[0]) || REACH, gx = p.x + (x[1] ?? Math.cos(p.face) * far * .85), gy = p.y + (x[2] ?? Math.sin(p.face) * far * .85) + 2;
      ON_TOP.push(() => slamDown(ctx, gx, gy, D, Math.min(1, Math.max(0, u - 1) * 1.5), fx.alpha)); return false;
    }
    const reach = (m.x && m.x[0]) || REACH, gun = !hook && !!(p.wb.prof && p.wb.prof.ranged), holds = !bare(look.weapon), face = p.face;
    const X = even(p.x), Y = even(p.y), C = window.CHUNK, pulled = { ...o, pull: { [side.toUpperCase()]: 1 } }; // pull = chunk.js leaves this arm out: it is drawn here
    const toScreen = (R, x, y) => [X + ((R.flip ? 48 - x : x) - 24) * R.big, Y + (y - 61) * R.big];
    // the weapon is read off a first painting, then the pirate is painted with empty hands
    let held = [], grip = null;
    if (holds && C) { const R = window.PX.paint(look, pulled), L = C.last; if (L) { const dual = /katana2|katana3|daggers/.test(look.weapon), near = (q) => !dual || !L.l || Math.hypot(q[0] - L.r[0], q[1] - L.r[1]) <= Math.hypot(q[0] - L.l[0], q[1] - L.l[1]) + 2; grip = toScreen(R, L.r[0], L.r[1]); held = L.held.filter(near).map(([x, y, col]) => { const [sx, sy] = toScreen(R, R.flip ? x + 2 : x, y); return [sx, sy, col]; }); } }
    const R = window.PX.paint(holds ? emptyHanded(look) : look, pulled), shoulder = C && C.last ? C.last[side] : R.hand[side], [sx, sy] = toScreen(R, shoulder[0], shoulder[1]);
    // where the fist is, where the arm bends and which way the fist points
    let ex, ey, bx, by, a;
    if (hook) {
      const x = m.x || [], tx = X + (x[1] ?? Math.cos(face) * reach), ty = Y + (x[2] ?? Math.sin(face) * reach) - 18; // the chest of who is there
      const sign = HOOK.sweep * (Math.cos(face) < -.1 ? -1 : 1), to = Math.atan2(ty - sy, tx - sx), far = Math.max(18, Math.hypot(tx - sx, ty - sy)), at = to + sign * D.off, len = D.at * far;
      a = to + sign * (D.off * .4 + (D.until > 1 ? 1.15 : .4)); // at the end of the way the knuckles come in from the side
      ex = sx + Math.cos(at) * len - Math.cos(a) * D.fist * .6; ey = sy + Math.sin(at) * len - Math.sin(a) * D.fist * .6;
      bx = sx + Math.cos(at - sign * .8) * len * .85; by = sy + Math.sin(at - sign * .8) * len * .85; // the elbow goes out wide and trails behind the fist
    } else if (thrust) {
      a = face; const len = D.back ? -D.back : D.at * (reach - D.size); ex = sx + Math.cos(a) * len; ey = sy + Math.sin(a) * len - (D.back ? D.back * .5 : 0);
      bx = (sx + ex) / 2; by = (sy + ey) / 2;
    } else {
      const x = m.x || [], aimed = x[1] != null, tx = X + x[1] - sx, ty = Y + x[2] - 18 - sy; // the cross goes to the chest of who is there
      a = aimed ? Math.atan2(ty, tx) : face;
      const len = D.back ? -D.back : D.at * (aimed ? Math.max(18, Math.hypot(tx, ty) - D.fist * .8) : reach); ex = sx + Math.cos(a) * len; ey = sy + Math.sin(a) * len * .9; bx = (sx + ex) / 2; by = (sy + ey) / 2;
      if (cross && D.back) { ey -= D.back * .35; by -= D.back * .5; } // cocked high behind the shoulder, so that it is seen
    }
    const behind = ey < sy - 14 || (!hook && Math.sin(a) < -.3) || ((cross || thrust) && D.back && Math.sin(a) < .3); // a blow toward the far side is behind the body
    const pirate = () => { if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 }); };
    const arm = () => {
      const g = window.PX.pen(ctx), was = ctx.globalAlpha; if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
      if (thrust && D.liquid) liquid(g, sx, sy, ex, ey, D.size, p.t, p.y - 2); else if (thrust) { blocks(g, sx, sy, ex - Math.cos(a) * D.size, ey - Math.sin(a) * D.size, D.at > .5 ? 10 : 8); hand(g, ex, ey, a, D.size); } else mochiArm(g, sx, sy, ex, ey, bx, by, a, D);
      let tip = thrust ? D.size : D.fist;
      if (holds) { const front = thrust ? D.size + 2 : D.fist * (D.long || D.flat || 1), hx = ex + Math.cos(a) * front, hy = ey + Math.sin(a) * front; tip = held.length ? carried(g, held, grip[0], grip[1], hx, hy, a) : plain(g, look.weapon, gun, hx, hy, a); }
      if (!thrust) extras(g, ex, ey, a, D, Math.min(1, Math.max(0, u - 1) * 2));
      if (D.trail) { const back = a + Math.PI; for (const [turn, far, big] of [[.15, 1.5, 1], [-.3, 2.3, 0]]) lump(g, ex + Math.cos(back + turn) * D.fist * far, ey + Math.sin(back + turn) * D.fist * far, big); } // crumbs left along the sweep
      if (gun && !thrust && D.burst) { const c = Math.cos(a), s = Math.sin(a), len = Math.hypot(ex - sx, ey - sy); for (let d = tip + 6; d < reach - len; d += 4) { g.fillStyle = d < tip + 18 ? '#fff4b0' : '#ffb02a'; g.fillRect(even(ex + c * d), even(ey + s * d), 2, 2); if (d < tip + 16) { g.fillRect(even(ex + c * d - s * 4), even(ey + s * d + c * 4), 2, 2); g.fillRect(even(ex + c * d + s * 4), even(ey + s * d - c * 4), 2, 2); } } }
      g.flush(); ctx.globalAlpha = was;
    };
    if (thrust) ON_TOP.push(() => { const g = window.PX.pen(ctx), was = ctx.globalAlpha; if (fx.alpha != null) ctx.globalAlpha = fx.alpha; yakiLight(g, sx, sy, ex, ey, a, D, u); if (!D.liquid) hand(g, ex, ey, a, D.size); g.flush(); ctx.globalAlpha = was; });
    if (behind) { arm(); pirate(); } else { pirate(); arm(); }
    return true;
  }

  // the pose of the body under the arm: it winds back, throws the shoulder forward and comes home. The hand of the striking arm stays at its shoulder, where the mochi begins
  const r = [0, 1], jab = [[0, { r, l: [2, 8] }], [.7, { r, l: [6, 2], lean: -3, crouch: 2, wide: 3 }], [1, { r, l: [5, 2], lean: 0, crouch: 1, wide: 4 }], [1.3, { r, l: [-5, 6], lean: 4, crouch: 1, wide: 5 }], [2.2, { r, l: [-3, 6], lean: 3, wide: 4 }], [3, { r, l: [2, 8] }]];

  // the hook turns the whole body into it: it sinks and leans back, then throws the other side forward
  const swing = (arm, other, o0, o1) => { const at = (o, rest) => ({ [arm]: r, [other]: o, ...rest }); return [[0, at(o0)], [.7, at(o0, { lean: -3, crouch: 3, wide: 5 })], [1, at(o0, { lean: -2, crouch: 3, wide: 6 })], [1.5, at(o1, { lean: 4, crouch: 2, wide: 6 })], [2.3, at(o1, { lean: 5, crouch: 2, wide: 5 })], [3, at(o0)]]; };

  // the cross: the whole weight goes back, then over the front leg
  const back = { r, l: [6, 2] }, through = { r, l: [-6, 6] }, straight = [[0, { r, l: [2, 8] }], [.6, { ...back, lean: -5, crouch: 3, wide: 5 }], [1, { ...back, lean: -5, crouch: 3, wide: 6 }], [1.3, { ...through, lean: 7, crouch: 3, wide: 7 }], [2.3, { ...through, lean: 6, crouch: 2, wide: 6 }], [3, { r, l: [2, 8] }]];

  // the slam: both arms up with whatever they hold, then down hard as the lump lands
  const up = { r: [3, -9], l: [-3, -9], ang: -100, angL: -80 }, down = { r: [7, 9], l: [2, 9], ang: 55, angL: 75 }, slam = [[0, { r, l: [2, 8] }], [.58, { ...up, lean: -3, wide: 4 }], [.86, { ...up, lean: -4, wide: 4 }], [1.3, { ...down, lean: 7, crouch: 6, wide: 7 }], [2.3, { ...down, lean: 6, crouch: 5, wide: 6 }], [3, { r, l: [2, 8] }]];

  // Z: the arm is loaded far back while it swells, the body sinks over it, then everything goes behind the shot
  const loaded = { r, l: [7, 2] }, fired = { r, l: [-7, 6] }, shot = [[0, { r, l: [2, 8] }], [.55, { ...loaded, lean: -4, crouch: 3, wide: 6 }], [1, { ...loaded, lean: -6, crouch: 4, wide: 7 }], [1.3, { ...fired, lean: 8, crouch: 3, wide: 8 }], [2.15, { ...fired, lean: 7, crouch: 3, wide: 7 }], [3, { r, l: [2, 8] }]];

  // X: an overhand throw
  const throwPose = [[0, { r: [3, 6], l: [2, 8] }], [.7, { r: [-6, -6], l: [6, 1], ang: -120, lean: -4, crouch: 2, wide: 4 }], [1, { r: [-7, -7], l: [6, 1], ang: -130, lean: -5, crouch: 2, wide: 5 }], [1.4, { r: [10, 2], l: [-5, 6], ang: 20, lean: 6, crouch: 4, wide: 7 }], [2.3, { r: [8, 6], l: [-4, 6], ang: 40, lean: 5, crouch: 3, wide: 6 }], [3, { r: [3, 6], l: [2, 8] }]];

  K.add({
    id: 'mochi',
    fruit: { name: 'Mochi Mochi no Mi', type: 'Paramecia', rarity: 'epic', color: '#f3e8d2', dark: '#a4642e', role: 'Reach and hold', passive: '', desc: 'Your body becomes mochi: it stretches, sticks and sets hard.', off: true,
      moves: [K.move('Yaki Mochi', 'Your forearm turns to liquid mochi. Thrown, it sets hard under Haki into blocks with a fist at the end and goes a long way through everybody on the line. The wind-up can be punished.', 'mochiyaki', 260, [.42, .14, .42], 26, 80, 8, { range: YAKI, arc: 18, knock: 110, lunge: 6, x: [YAKI], jetBlow: 1 }),
        K.move('Sticky Mochi', 'Throw a heavy lump of mochi. It hits where it lands, holds who is there for a moment and stays on the ground, slowing everybody who walks in it.', 'mochisticky', 120, [.32, .12, .34], 30, 60, 12, { knock: 0, jetBlow: 1 })] },
    icons: window.PX ? { fruit_mochi: window.PX.ICONS.fruit } : {},
    status: { mochistuck: stuck, mochislow: { slow: STICKY.slow }, mochidrag: { slow: STICKY.strong } }, // the second two: who walks in the patch, ordinary and strong
    casts: { mochijab: jab, mochihookl: swing('l', 'r', [5, 3], [-5, 6]), mochihookr: swing('r', 'l', [5, 3], [-4, 6]), mochicross: straight, mochidrop: slam, mochiyaki: shot, mochisticky: throwPose },
    attack, use, cast, tick, world, hit, body, under, over, reset, leave,
  });
})();
