// Mare dei Sogni: the Mochi Mochi no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-mochi-), through FRUITKIT.add: see docs/fruits/mochi.md
// Built one move at a time, each one shown to Nick first. So far: the four hits of M1 (a jab, a hook, a heavy cross and a slam from above) Z, Yaki Mochi, and X, Yanagi Mochi, a barrage of both arms, and C, Zan Giri Mochi, a spinning rush and a spiked arm slam. Original drawings on the player's own pirate.
'use strict';
(() => {
  const K = window.FRUITKIT, CLIP = 'cast:mochijab';
  const mine = (clip) => clip === CLIP || clip === 'cast:mochihookl' || clip === 'cast:mochihookr' || clip === 'cast:mochicross' || clip === 'cast:mochidrop' || clip === 'cast:mochiyaki' || clip === 'cast:mochiyanagi' || clip === 'cast:mochizangiri';
  // ---------- numbers ----------
  const JAB = { wu: .14, act: .1, rec: .22, m: .85, stag: 8, stam: 10, knock: 14, lunge: 10, arc: 44 };
  // the hook: shorter than the jab. The arm swings out to one side (sweep) and curves in on whoever you are after; arc = what it can catch on the way
  const HOOK = { wu: .16, act: .12, rec: .24, m: .95, stag: 12, stam: 11, knock: 20, lunge: 10, arc: 150, sweep: 1, jetBlow: 1 }, HOOK_REACH = 46;
  // the heavy cross: the longest wind-up, one straight blow from the other shoulder that lands on whoever you are after and throws them back
  const CROSS = { wu: .24, act: .12, rec: .32, m: 1.3, stag: 22, stam: 14, knock: 46, lunge: 16, arc: 44, jetBlow: 1 }, CROSS_MORE = 8;
  // the slam, last of the four: no arm goes out. A big lump of hardened mochi falls on them from above
  const DROP = { wu: .34, act: .12, rec: .4, m: 1.7, stag: 32, stam: 18, knock: 30, lunge: 8, arc: 70, jetBlow: 1 }, DROP_MORE = 4;
  // Z, Yaki Mochi: the forearm turns to liquid mochi; thrown, it sets hard under Haki into one long block with a fist at the end, a long way through everybody on the line
  const YAKI = 180;
  // X, Yanagi Mochi: both forearms turn to liquid mochi, then, set hard under Haki, punch like a Gatling all over a fan in front, and both fists together to finish.
  // (Nick: the arm of Yaki Mochi, twice.) hits = when the blows count (seconds after the barrage starts): two during the rain, the third as both fists land, heavier, knocking ordinary enemies down
  const YANAGI = { hits: [.2, .56, 1.02], r: 135, half: .82, near: 14, last: 1.8, stag: [16, 16, 46], knock: [6, 6, 60], down: 1.3 };
  // the rain: two arms taking turns, and where each punch goes: how far out to its own arm's side (share of half) and share of r
  const KICKS = [[.5, .8], [.45, .96], [.9, .66], [.8, .78], [.08, 1], [.65, .94], [.32, .7], [.28, .86], [.82, .9], [.94, .68], [.16, .97], [.6, .88], [.46, .76]].map(([off, far], i) => ({ off, far, side: i % 2 ? -1 : 1, at: .02 + i * .06 }));
  const OUT = .05, HELD = .03, TURN = .12; // one arm: whips out, stays a moment, comes part of the way back while it swings to its next aim
  // the offset of a punch in the fan: facing left the arms' sides are mirrored, as their donuts are
  const aim = (q, k) => (Math.cos(q.a) < -.3 ? -1 : 1) * k.side * k.off;
  const BIG = { rise: .8, go: .93, at: YANAGI.hits[2], held: .2, far: .82 }; // the finish: both arms drawn back, thrown, and both fists land
  // C, Zan Giri Mochi (as Katakuri does it): the whole body turns into a mochi donut, spins up and rolls at them, then comes apart into the pirate again
  // with the forearm huge, spiked and black with Haki, and all the spin goes into one blow from above. Times are seconds after the wind-up
  const BUZZ = { rush: .42, far: 170, short: 68, speed: 420, roll: 28, lift: .56, slam: .68, out: 82, r: 72, first: .55, main: 1.7 };
  const BUZZES = []; // the ones going on, the friends' too
  // passive, body reshaping (Katakuri lets blows go through a hole in himself): every `every` seconds the next blow that would land does `take` of its harm
  const SOFT = { every: 8, take: .5, show: .7 };
  const STOMPS = []; // the stomping going on, the friends' too
  const inFan = (q, t) => { const dx = t.x - q.x, dy = t.y - q.y, d = Math.hypot(dx, dy), off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - q.a), Math.cos(Math.atan2(dy, dx) - q.a))); return d <= YANAGI.r + t.r && (d <= YANAGI.near + t.r || off <= YANAGI.half + Math.asin(Math.min(1, t.r / d))); };
  const footAt = (q, off, far) => { const a = q.a + off * YANAGI.half; return [q.x + Math.cos(a) * far * YANAGI.r, q.y + Math.sin(a) * far * YANAGI.r, a]; };
  const REACH = 56, GUN_REACH = 100, HAND = 20; // how far the bare fist goes · a gun fires from the end of the arm · the range of empty hands
  const bare = (w) => w === 'unarmed' || w === 'knuckles';

  // ---------- rules ----------
  function attack(kind, p, W) {
    if (kind !== 'light') return null; // the other blows are still to be shown: they stay as the weapon has them
    const w = p.wb.kind, more = bare(w) ? 0 : Math.max(0, p.wb.range - HAND), atk = bare(w) ? undefined : Math.max(W.handAtk(1.24), Math.round(p.wb.old * 1.1));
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
  function use(i, a, W) { const p = W.player; if (i < 3 && !(p.fcd[i] > 0) && W.canAct()) { const foe = quarry(p, [a.cast === 'mochinagare' ? SEA.reach : YAKI, a.cast === 'mochiginchaku' ? RING.range : YANAGI.r, BUZZ.far + BUZZ.out][i], W); if (foe) p.face = Math.atan2(foe.y - p.y, foe.x - p.x); } }
  // who the hook, the cross and the drop are after: the locked one if the arm gets there, else the nearest it can reach on the side you are facing
  function quarry(p, reach, W) {
    const gets = (t) => Math.hypot(t.x - p.x, t.y - p.y) <= reach + t.r, list = W.targets(); if (p.lock && list.includes(p.lock) && gets(p.lock)) return p.lock;
    let best = null, near = 1e9; for (const t of list) { const off = Math.abs(Math.atan2(Math.sin(Math.atan2(t.y - p.y, t.x - p.x) - p.face), Math.cos(Math.atan2(t.y - p.y, t.x - p.x) - p.face))), d = Math.hypot(t.x - p.x, t.y - p.y); if (gets(t) && off < 1.75 && d + off * 16 < near) { near = d + off * 16; best = t; } }
    return best;
  }
  // while the arm is out it stays on them, though they move and you step in (x goes to the friends too)
  // a blocked or parried blow leaves it for later
  function hurt(e, dmg, poise, p, W) {
    if (p.mochiCd > 0 || p.blocking || p.parryT > 0) return undefined;
    p.mochiCd = SOFT.every; p.mochiHole = { t: SOFT.show, a: Math.atan2(e.y - p.y, e.x - p.x) };
    W.noise(.22, .14, 320); W.tone(150, .22, 'sine', .14, -90); W.floater(p.x, p.y - 64, 'mochi', TONE[1]);
    return { dmg: dmg * SOFT.take, poise: poise * SOFT.take };
  }
  const pack = (p) => { const h = p.mochiHole && p.mochiHole.t > 0 ? p.mochiHole : null; return [h ? Math.round(h.t * 100) / 100 : 0, h ? Math.round(h.a * 100) / 100 : 0, p.awake > 0 ? 1 : 0]; };
  // the hole that opens where the blow comes: the ground seen through the pirate, the mochi pushed out round it, and the blow going on out the other side
  const holeOf = (p, W) => (p === W.player ? p.mochiHole : p.fruit === 'mochi' && p.fk && { t: p.fk[0], a: p.fk[1] });
  const open = (h) => (h && h.t > 0 ? Math.max(0, Math.min(1, (SOFT.show - h.t) / .08, h.t / .18)) : 0);
  const SEEN = new Map(); // what lies behind each pirate with a hole, taken before the pirates are drawn
  function behind(ctx, W) {
    SEEN.clear();
    for (const p of [W.player, ...W.mates.values()]) {
      if (!(open(holeOf(p, W)) > .05) || p.swim || p.away) continue;
      const c = document.createElement('canvas'), m = ctx.getTransform(), x = even(p.x), y = even(p.y - 24); c.width = 24; c.height = 24;
      const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(ctx.canvas, m.a * (x - 12) + m.e, m.d * (y - 12) + m.f, m.a * 24, m.d * 24, 0, 0, 24, 24);
      SEEN.set(p, { c, x, y });
    }
  }
  function holes(ctx, W) {
    for (const p of [W.player, ...W.mates.values()]) {
      const h = holeOf(p, W), k = open(h), seen = SEEN.get(p); if (!(k > .05) || !seen) continue;
      const g = window.PX.pen(ctx), c = Math.cos(h.a), s = Math.sin(h.a), x = seen.x, y = seen.y, age = SOFT.show - h.t, wob = 1 + .14 * Math.sin(age * 34) * Math.exp(-age * 6);
      const rx = 7 * k * wob, ry = 8 * k / wob, cell = (i, j, col) => { g.fillStyle = col; g.fillRect(x + i, y + j, 2, 2); };
      // rim from the outside in: the dark line of mochi, its lit and shaded flesh, a dark lip, then the ground behind
      for (let j = -14; j < 14; j += 2) for (let i = -14; i < 14; i += 2) {
        const u = i + 1, v = j + 1, out = Math.hypot(u / (rx + 6), v / (ry + 6)), lip = Math.hypot(u / (rx + 1), v / (ry + 1)), in_ = Math.hypot(u / rx, v / ry);
        if (out > 1) continue;
        if (in_ <= 1) { g.flush(); ctx.drawImage(seen.c, i + 12, j + 12, 2, 2, x + i, y + j, 2, 2); }
        else if (lip <= 1) cell(i, j, TONE[3]);
        else if (Math.hypot(u / (rx + 4), v / (ry + 4)) > 1) cell(i, j, TONE[3]);
        else cell(i, j, v < -ry * .4 ? TONE[0] : v > ry * .4 ? TONE[2] : TONE[1]);
      }
      if (age < .22) for (let d = 34 - age * 340; d > -10 - age * 340; d -= 2) { if (Math.abs(d) > 46) continue; g.fillStyle = Math.abs(d) < 10 ? '#ffffff' : GLOW[1]; g.fillRect(even(x + c * d), even(y + s * d), 2, 2); }
      for (let i = 0; i < 6; i++) { const b = h.a + Math.PI + (i - 2.5) * .32, far = 14 + age * (90 + (i % 3) * 30); if (age < .35) lump(g, x + Math.cos(b) * far, y + Math.sin(b) * far + age * age * 90, i % 3 === 0); }
      g.flush();
    }
  }
  function tick(p, dt, W) { const m = p.move; awakeTick(p, dt); if (p.mochiCd > 0) p.mochiCd -= dt; if (p.mochiHole) p.mochiHole.t -= dt; rush(p, m, dt, W); if (p.state === 'attack' && m && m.foe && m.foe.alive && p.t < m.wu + m.act) { m.x[1] = m.foe.x - p.x; m.x[2] = m.foe.y - p.y; } }

  const smooth = (v) => { const k = Math.max(0, Math.min(1, v)); return k * k * (3 - 2 * k); };
  // the donut rolls at them: it goes through bodies, stops short of the one it is after and never through a wall
  function rush(p, m, dt, W) {
    if (p.state !== 'attack' || !m || m.cast !== 'mochizangiri') return;
    const T = p.t - m.wu; if (T < 0) return;
    const free = (x, y) => { const q = W.settle(x, y, 6); return !!q && Math.hypot(q.x - x, q.y - y) < 2; };
    // it rolls over barrels and signs, but has to come apart on open ground: if it stopped inside one, back to the last open spot
    if (T > BUZZ.rush) { if (!m.landed) { m.landed = 1; if (m.open && !free(p.x, p.y)) [p.x, p.y] = m.open; } return; }
    p.ghost = true; p.invuln = Math.max(p.invuln || 0, .05); if (!m.open) m.open = [p.x, p.y];
    const c = Math.cos(p.face), s = Math.sin(p.face), foe = p.lock && W.targets().includes(p.lock) ? p.lock : quarry(p, BUZZ.far + BUZZ.out, W);
    let step = BUZZ.speed * dt * smooth(.2 + T / .11) * (.3 + .7 * smooth((BUZZ.far - (m.gone || 0)) / 50)); if (foe) step = Math.min(step, Math.max(0, (foe.x - p.x) * c + (foe.y - p.y) * s - BUZZ.short) * Math.min(1, dt * 16));
    step = Math.min(step, BUZZ.far - (m.gone || 0)); if (!(step > 0)) return;
    const x = p.x + c * step, y = p.y + s * step;
    if (W.walkable(x, y) && W.walkable(x + c * 6, y + s * 6) && W.clear(p.x, p.y, x, y)) { p.x = x; p.y = y; m.gone = (m.gone || 0) + step; if (free(x, y)) m.open = [x, y]; }
  }
  // the moment the leg splits, here and on a friend's screen
  function cast(F, m, c, mine, W) {
    if (m.cast === 'mochiburial') { bury(c, m, mine, W); return true; }
    if (m.cast === 'mochiginchaku') { const [x, y] = ringAt(c, W); RINGS.push({ x, y, t: 0, m, mine, punch: 0, hit: 0, lands: [], keys: Array.from({ length: 10 }, () => ({})) }); if (Math.hypot(x - W.player.x, y - W.player.y) < 420) { W.noise(.6, .18, 320); W.tone(80, .5, 'sine', .16, 120); W.shake(5); } return true; }
    if (m.cast === 'mochinagare') { SEAS.push({ x: c.x, y: c.y, a: c.a, g: Math.atan2(Math.sin(c.a) / SEA.flat, Math.cos(c.a)), t: 0, m, mine, got: new Set(), sd: (c.s % 628) / 100 }); if (Math.hypot(c.x - W.player.x, c.y - W.player.y) < 420) { W.noise(1, .22, 240); W.noise(.5, .12, 700); W.tone(58, .8, 'sine', .18, 40); W.shake(7); } return true; }
    if (m.cast === 'mochizangiri') { BUZZES.push({ x: c.x, y: c.y, a: c.a, t: 0, m, mine, done: 0, met: new Set(), whirr: 0, trail: [] }); if (Math.hypot(c.x - W.player.x, c.y - W.player.y) < 340) { W.noise(.45, .12, 500); W.tone(70, .5, 'sawtooth', .1, 190); } return true; }
    if (m.cast !== 'mochiyanagi') return false;
    STOMPS.push({ x: c.x, y: c.y, a: c.a, t: 0, m, mine, hit: 0, kick: 0 });
    if (Math.hypot(c.x - W.player.x, c.y - W.player.y) < 340) { W.noise(.16, .1, 900); W.tone(120, .2, 'sawtooth', .08, -70); }
    return true;
  }
  // every step: each stomp lands on everybody in the fan. A blow that knocks the pirate out of the move ends the stomping
  function stomps(W, dt) {
    for (let i = STOMPS.length - 1; i >= 0; i--) {
      const q = STOMPS[i], p = W.player, still = !q.mine || (p.state === 'attack' && p.move && p.move.cast === 'mochiyanagi');
      q.t = q.mine && still ? Math.max(q.t, p.t - p.move.wu) : q.t + dt;
      const near = Math.hypot(q.x - p.x, q.y - p.y) < 340;
      while (still && q.kick < KICKS.length && q.t >= KICKS[q.kick].at + OUT) { q.kick++; if (near) { W.noise(.07, .06, 220 + (q.kick % 3) * 60); W.tone(64 + (q.kick % 4) * 9, .1, 'sine', .1, -30); W.shake(q.mine ? 3 : 1); } }
      while (q.hit < 3 && q.t >= YANAGI.hits[q.hit]) {
        const n = q.hit++, last = n === 2; if (!still) { STOMPS.splice(i, 1); break; }
        if (last && near) { W.noise(.45, .2, 160); W.tone(42, .5, 'sine', .22, -18); W.shake(q.mine ? 10 : 4); }
        if (q.mine) for (const t of W.targets()) if (inFan(q, t)) W.damage(t, { ...q.m, m: q.m.m * (last ? YANAGI.last : 1), stag: YANAGI.stag[n], knock: YANAGI.knock[n], down: last }, Math.atan2(t.y - q.y, t.x - q.x));
      }
      if (q.t > BIG.at + .55) STOMPS.splice(i, 1);
    }
  }
  // the rush hits whoever it rolls over, once; the slam hits all round where the fist lands. A blow that knocks the pirate out of the move ends it
  function buzzes(W, dt) {
    for (let i = BUZZES.length - 1; i >= 0; i--) {
      const q = BUZZES[i], p = W.player, still = !q.mine || (p.state === 'attack' && p.move && p.move.cast === 'mochizangiri');
      q.t = q.mine && still ? Math.max(q.t, p.t - p.move.wu) : q.t + dt;
      let who = q.mine ? p : null; if (!q.mine) for (const f of W.mates.values()) if (f.move === q.m) who = f;
      if (who && q.t <= BUZZ.rush + .05) { q.x = who.x; q.y = who.y; q.a = who.face; const L = q.trail[q.trail.length - 1]; if (!L || Math.hypot(L[0] - q.x, L[1] - q.y) > 3) q.trail.push([q.x, q.y, q.t]); }
      const near = Math.hypot(q.x - p.x, q.y - p.y) < 340;
      if (q.t < BUZZ.rush) {
        if (near && q.t >= q.whirr) { q.whirr = q.t + .09; W.noise(.08, .08, 600); }
        if (q.mine && still) for (const t of W.targets()) if (!q.met.has(t) && Math.hypot(t.x - q.x, t.y - q.y) <= BUZZ.roll + t.r) { q.met.add(t); W.damage(t, { ...q.m, m: q.m.m * BUZZ.first, stag: 18, knock: 6, down: false }, Math.atan2(t.y - q.y, t.x - q.x)); }
      }
      if (!q.done && q.t >= BUZZ.slam) {
        if (!still) { BUZZES.splice(i, 1); continue; }
        q.done = 1; q.ix = q.x + Math.cos(q.a) * BUZZ.out; q.iy = q.y + Math.sin(q.a) * BUZZ.out;
        if (near) { W.noise(.6, .24, 130); W.noise(.2, .12, 1800); W.tone(38, .6, 'sine', .26, -18); W.shake(q.mine ? 12 : 5); }
        if (q.mine) for (const t of W.targets()) if (Math.hypot(t.x - q.ix, t.y - q.iy) <= BUZZ.r + t.r) W.damage(t, { ...q.m, m: q.m.m * BUZZ.main, stag: 55, knock: 110, down: true }, Math.atan2(t.y - q.y, t.x - q.x));
      }
      if (!still && !q.done) BUZZES.splice(i, 1); else if (q.t > BUZZ.slam + .7) BUZZES.splice(i, 1);
    }
  }
  // ================= the Awakening: the form key at full mastery. 20 s awake, then 60 s of rest (as the Ice). New moves on the keys =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (p, me) => (p === me ? p.awake > 0 : !!(p.fk && p.fk[2]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const max = (window.COMBAT.FRUITS.mochi.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Mochi mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', '#fffdf4', true); W.shake(10); W.noise(1, .22, 200); W.tone(52, .8, 'sine', .18, -14); W.tone(110, .5, 'sawtooth', .06, 70);
    return true;
  }
  function awakeTick(p, dt) { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = Math.max(0, (p.awakeCd || 0) - dt); }

  // ---------- Z awakened, Nagare Mochi (Nick's pick, "Sticky sea"): the ground turns to mochi and flows out, ropes of it wind up whoever it reaches and hold them, then squeeze ----------
  // reach = how far it flows · run = seconds it takes · near, wide = half its width at the pirate and at its far end · hold = how long they are wound · catch / squeeze = shares of its damage
  const SEA = { reach: 220, run: .6, near: 20, wide: 92, hold: 2.2, catch: .25, squeeze: .75, gone: .7, flat: .6 };
  const SEAS = [], SPLATS = [];
  const nagare = K.move('Nagare Mochi', 'The ground turns to mochi and flows out in front of you. Ropes of it wind up whoever it reaches and hold them fast, then squeeze. Captains break out sooner; a boss is never held.', 'mochinagare', 420, [.7, .3, .45], 40, 120, 12, { short: 'Nagare Mochi', knock: 0, jetBlow: 1 });
  const frontOf = (q) => SEA.reach * smooth(Math.min(1, q.t / SEA.run) * .85 + .15 * Math.min(1, q.t / .1));
  // where something lies on the sea: u = ahead, v = to the side, on the ground
  const onSea = (q, x, y) => { const dx = x - q.x, dy = (y - q.y) / SEA.flat, c = Math.cos(q.g), s = Math.sin(q.g); return [dx * c + dy * s, dy * c - dx * s]; };
  const inSea = (q, t, front) => { const [u, v] = onSea(q, t.x, t.y), k = Math.max(0, Math.min(1, u / SEA.reach)); return u > -10 && u < front + 24 && Math.abs(v) < SEA.near + (SEA.wide - SEA.near) * k + (t.r || 7); };
  const blow = (W, q, t, share, more) => W.damage(t, { ...q.m, m: q.m.m * share, lunge: 0, uid: {}, ...more }, Math.atan2(t.y - q.y, t.x - q.x));
  function seas(W, dt) {
    for (let i = SPLATS.length - 1; i >= 0; i--) if ((SPLATS[i].t += dt) > .5) SPLATS.splice(i, 1);
    for (let i = SEAS.length - 1; i >= 0; i--) {
      const q = SEAS[i]; q.t += dt; const front = frontOf(q), end = SEA.run + SEA.hold, near = Math.hypot(q.x - W.player.x, q.y - W.player.y) < 420;
      if (q.mine && q.t < end - .2) for (const t of W.targets()) if (!q.got.has(t) && inSea(q, t, front) && W.clear(q.x, q.y, t.x, t.y)) { q.got.add(t); blow(W, q, t, SEA.catch, { sea: Math.max(.4, end - q.t), knock: .1 }); if (near) { W.noise(.22, .14, 300); W.tone(92, .24, 'sine', .14, -40); } }
      if (!q.done && q.t >= end) {
        q.done = 1;
        for (const t of W.targets()) if (inSea(q, t, front)) { SPLATS.push({ x: t.x, y: t.y, t: 0 }); if (q.mine) blow(W, q, t, SEA.squeeze, { knock: 26 }); }
        if (near) { W.noise(.6, .24, 140); W.noise(.25, .12, 900); W.tone(44, .6, 'sine', .24, -16); W.shake(q.mine ? 11 : 4); if (q.mine) W.freeze(.08); }
      }
      if (q.t > end + SEA.gone) SEAS.splice(i, 1);
    }
  }
  // ---------- X awakened, Mochi Ginchaku (Nick's pick, "Ring of fists"): five donuts of mochi open in a half ring round whoever is there and Haki fists hammer in from all of them, then all five at once ----------
  // range = how far ahead it can find them, else it opens `ahead` in front · r = what the fists cover · rise, rain, wind, slam, end = seconds · hits = when the rain counts · each / last = shares of its damage
  const RING = { range: 210, ahead: 110, r: 80, rise: .42, rain: .5, every: .085, wind: 1.95, slam: 2.25, end: 2.9, hits: [.65, 1, 1.35, 1.7], each: .12, last: .52 };
  // where the donuts hang, from the middle of the ring: across, how high, and how far back on the ground
  const HANG = [[-122, 62, -6], [-86, 100, -30], [0, 112, -44], [86, 100, -30], [122, 58, -4]];
  const RINGS = [];
  const ginchaku = K.move('Mochi Ginchaku', 'Five donuts of mochi open round your enemies and fists hardened with Haki hammer in from all of them, then all five at once. The last blow knocks ordinary enemies down.', 'mochiginchaku', 560, [.55, .25, .35], 46, 30, 16, { short: 'Mochi Ginchaku', knock: 0, jetBlow: 1 });
  function ringAt(c, W) {
    let best = null, near = 1e9; for (const t of W.targets()) { const dx = t.x - c.x, dy = t.y - c.y, d = Math.hypot(dx, dy), off = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - c.a), Math.cos(Math.atan2(dy, dx) - c.a))); if (d < RING.range && off < 1.2 && d + off * 60 < near && W.clear(c.x, c.y, t.x, t.y)) { near = d + off * 60; best = t; } }
    if (best) return [best.x, best.y];
    let d = 0; while (d < RING.ahead && W.clear(c.x, c.y, c.x + Math.cos(c.a) * (d + 10), c.y + Math.sin(c.a) * (d + 10))) d += 10; return [c.x + Math.cos(c.a) * d, c.y + Math.sin(c.a) * d];
  }
  const under_ = (q, t) => Math.hypot(t.x - q.x, (t.y - q.y) / .75) <= RING.r + (t.r || 7);
  // the punches of the rain: which donut, when, and where in the ring (it goes for whoever stands there)
  const PUNCHES = Array.from({ length: 15 }, (_, i) => ({ n: [2, 0, 3, 1, 4][i % 5], at: RING.rain + i * RING.every, dx: ((i * 37) % 11 - 5) * 9, dy: ((i * 23) % 7 - 3) * 8 }));
  function rings(W, dt) {
    for (let i = RINGS.length - 1; i >= 0; i--) {
      const q = RINGS[i]; q.t += dt; const near = Math.hypot(q.x - W.player.x, q.y - W.player.y) < 420;
      while (q.punch < PUNCHES.length && q.t >= PUNCHES[q.punch].at + .07) {
        const k = PUNCHES[q.punch++], there = W.enemies().filter((e) => e.alive && under_(q, e)), e = there[(q.punch * 7) % (there.length || 1)];
        q.lands.push({ i: q.punch - 1, x: e ? e.x + ((q.punch % 3) - 1) * 6 : q.x + k.dx, y: e ? e.y : q.y + k.dy, t: q.t });
        if (near) { W.noise(.07, .08, 260 + (q.punch % 3) * 70); W.tone(62 + (q.punch % 4) * 10, .1, 'sine', .12, -30); W.shake(q.mine ? 3 : 1); }
      }
      while (q.hit < RING.hits.length && q.t >= RING.hits[q.hit]) { q.hit++; if (q.mine) for (const t of W.targets()) if (under_(q, t)) W.damage(t, { ...q.m, m: q.m.m * RING.each, lunge: 0, uid: {}, ring: 1, stag: 14, knock: 3 }, Math.atan2(t.y - q.y, t.x - q.x)); }
      if (!q.done && q.t >= RING.slam) {
        q.done = 1;
        if (q.mine) for (const t of W.targets()) if (under_(q, t)) W.damage(t, { ...q.m, m: q.m.m * RING.last, lunge: 0, uid: {}, ring: 1, down: true, stag: 60, knock: 40 }, Math.atan2(t.y - q.y, t.x - q.x));
        if (near) { W.noise(.7, .28, 130); W.noise(.25, .14, 1600); W.tone(38, .7, 'sine', .28, -18); W.shake(q.mine ? 14 : 5); if (q.mine) W.freeze(.12); }
      }
      if (q.t > RING.end) RINGS.splice(i, 1);
    }
  }
  // ---- round mochi in the air: balls laid one on another, the nearest showing; haki turns a ball black and shining ----
  const HK = [[201, 184, 232], [120, 106, 160], [62, 52, 92], [34, 26, 50], [16, 12, 24]];
  function solid(key, x0, y0, x1, y1) {
    x0 = even(x0) - 4; y0 = even(y0) - 4; const w = Math.ceil((x1 - x0) / 2) + 4, h = Math.ceil((y1 - y0) / 2) + 4, depth = new Float32Array(w * h).fill(-1e9), N = new Float32Array(w * h * 2), H = new Float32Array(w * h);
    return {
      x: x0, y: y0,
      ball(px, py, z, r, haki = 0) { const x = (px - x0) / 2, y = (py - y0) / 2; r /= 2; for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(h - 1, Math.ceil(y + r)); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, Math.ceil(x + r)); i++) { const dx = i + .5 - x, dy = j + .5 - y, q = r * r - dx * dx - dy * dy; if (q <= 0) continue; const zz = z / 2 + Math.sqrt(q), k = j * w + i; if (zz > depth[k]) { depth[k] = zz; N[k * 2] = dx / r; N[k * 2 + 1] = dy / r; H[k] = haki; } } },
      paint(ctx) {
        const S = sheet(key, w, h), d = S.img.data;
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const k = j * w + i, z = depth[k]; if (z < -1e8) continue;
          const a = i < w - 1 ? depth[k + 1] : -1e9, b = i > 0 ? depth[k - 1] : -1e9, c1 = j < h - 1 ? depth[k + w] : -1e9, c2 = j > 0 ? depth[k - w] : -1e9;
          const nx = N[k * 2], ny = N[k * 2 + 1], lam = nx * LIGHT[0] + ny * LIGHT[1] + Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny)) * LIGHT[2], black = H[k] + BAY[(j & 3) * 4 + (i & 3)] * .35 > .5, edge = a < -1e8 || b < -1e8 || c1 < -1e8 || c2 < -1e8, crease = a - z > 4 || b - z > 4 || c1 - z > 4 || c2 - z > 4;
          if (black) { const c = HK[edge ? 4 : lam > .96 ? 0 : crease || lam > .8 ? 1 : lam > .45 ? 2 : lam > .2 ? 3 : 4], n = k * 4; d[n] = c[0]; d[n + 1] = c[1]; d[n + 2] = c[2]; d[n + 3] = 255; } else ink(d, k, edge ? 5 : crease ? 4 : toneOf(lam, i, j));
        }
        paste(ctx, S, x0, y0);
      },
    };
  }
  // one donut: k = how far open it is, turn = -1..1 how it looks toward the middle
  function ringDonut(ctx, key, x, y, k, turn, t) {
    const R = 24 * k, r = 9.5 * k, S = solid(key, x - R - r - 4, y - R - r - 4, x + R + r + 4, y + R + r + 4), wide = 1 - .22 * Math.abs(turn);
    for (let n = 0; n < 44; n++) { const a = n / 44 * 6.283, swell = 1 + .09 * Math.sin(a * 3 + t * 7); S.ball(x + Math.cos(a) * R * wide, y + Math.sin(a) * R + Math.cos(a) * turn * 5 * k, Math.cos(a) * turn * -10, r * swell); }
    S.paint(ctx);
  }
  // the arm out of a donut: from its hole (s) to the fist (e), bowed by (bx, by); white at the donut, black with Haki toward the fist
  function ringArm(ctx, key, sx, sy, bx, by, ex, ey, thick) {
    const S = solid(key, Math.min(sx, bx, ex) - 20, Math.min(sy, by, ey) - 20, Math.max(sx, bx, ex) + 20, Math.max(sy, by, ey) + 20), n = Math.max(8, Math.ceil(Math.hypot(ex - sx, ey - sy) / 3));
    for (let i = 0; i <= n; i++) { const t = i / n, j = 1 - t; S.ball(j * j * sx + 2 * j * t * bx + t * t * ex, j * j * sy + 2 * j * t * by + t * t * ey, t * 20, thick * (.82 + .5 * t * t), Math.min(1, Math.max(0, (t - .08) * 2.4))); }
    S.paint(ctx);
  }
  // where a donut is now, and its fist: [x, y] of the donut, [x, y] of the fist, how far out, how it bows
  function reachOf(q, n) {
    const [dx, up, back] = HANG[n], open = smooth((q.t - n * .045) / RING.rise) * (1 - smooth((q.t - RING.slam - .3) / (RING.end - RING.slam - .3))), bob = Math.sin(q.t * 6 + n * 1.7) * 3;
    const hx = q.x + dx * (.55 + .45 * open), hy = q.y + back - up * open + bob, ux = (q.x - hx) / Math.hypot(q.x - hx, q.y - 14 - hy), uy = (q.y - 14 - hy) / Math.hypot(q.x - hx, q.y - 14 - hy);
    let fx = hx + ux * 26 * open, fy = hy + uy * 26 * open, out = 0;
    if (q.t < RING.wind) for (const L of q.lands) { const k = PUNCHES[L.i]; if (k.n !== n) continue; const age = q.t - L.t, d = age < .05 ? 1 : 1 - smooth((age - .05) / .22); if (d > out) { out = d; fx += (L.x - fx) * d; fy += (L.y - 16 - fy) * d; } }
    const next = PUNCHES.find((k, i) => i >= q.punch && k.n === n && q.t >= k.at - .02); // already on its way
    if (next && q.t < RING.wind) { const d = Math.min(1, (q.t - next.at + .02) / .09); if (d > out) { out = d; fx += (q.x + next.dx - fx) * d; fy += (q.y + next.dy - 16 - fy) * d; } }
    if (q.t >= RING.wind) {
      const wind = smooth((q.t - RING.wind) / .18), go = q.t < RING.slam - .1 ? 0 : Math.min(1, (q.t - RING.slam + .1) / .1), home = smooth((q.t - RING.slam - .16) / .34), tx = q.x + (n - 2) * 13, ty = q.y - 14 - (n === 2 ? 14 : n % 2 ? 6 : 0);
      fx -= ux * 14 * wind * (1 - go); fy -= uy * 14 * wind * (1 - go); const d = go * go * (1 - home); fx += (tx - fx) * d; fy += (ty - fy) * d; out = Math.max(out, d);
    }
    return { hx, hy, fx, fy, open, out, bow: (n - 2) * -14 * out };
  }
  function ringThings(add, ctx, W) {
    for (const q of RINGS) {
      for (let n = 0; n < 5; n++) {
        const G = reachOf(q, n); if (G.open < .08) continue;
        add(q.y + HANG[n][2], () => ringDonut(ctx, q.keys[n], G.hx, G.hy, G.open, (2 - n) / 2, q.t + n), q);
        add(G.out > .5 ? G.fy + 22 : q.y + HANG[n][2] + .5, () => {
          if (G.open < .5) return;
          const bx = (G.hx + G.fx) / 2 + G.bow, by = (G.hy + G.fy) / 2 - 12 * G.out, a = Math.atan2(G.fy - by, G.fx - bx), r = 13 + 3 * G.out;
          ringArm(ctx, q.keys[n + 5], G.hx, G.hy, bx, by, G.fx - Math.cos(a) * r, G.fy - Math.sin(a) * r, 15 * G.open);
          const g = window.PX.pen(ctx); hand(g, G.fx, G.fy, a, r); g.flush();
        }, q);
      }
      // where the fists land: a ring, crumbs and spikes; at the last, the great burst
      add(q.y + 40, () => {
        const g = window.PX.pen(ctx);
        for (const L of q.lands) { const age = q.t - L.t; if (age < 0 || age > .16) continue; const x = L.x, y = L.y - 16, r = 10 + age * 110; for (let b = 0; b < 6.28; b += 2.6 / r) { if (age > .1 && Math.sin(b * 9) < 0) continue; dot(g, x + Math.cos(b) * r, y + Math.sin(b) * r * .8, age < .05 ? GLOW[0] : GLOW[1], age < .06); } for (let n = 0; n < 6; n++) ray(g, x, y, n * 1.047 + L.i, 12 + age * 90, 20 + age * 110); lump(g, x + Math.cos(L.i * 2.1) * r, y + Math.sin(L.i * 2.1) * r, L.i % 2); }
        const t = q.t - RING.slam; if (q.done && t < .45) {
          const x = q.x, y = q.y - 20;
          if (t < .1) for (let n = 0; n < 18; n++) ray(g, x, y, n * .349, 18, (n % 2 ? 70 : 130) + t * 300);
          for (const [far, late] of [[1, 0], [.65, .07]]) { const rr = 24 + Math.max(0, t - late) * 300 * far; if (t > late && t < .34) for (let b = 0; b < 6.28; b += 2.4 / rr) { if (t > .22 && Math.sin(b * 13) < 0) continue; dot(g, x + Math.cos(b) * rr, y + Math.sin(b) * rr * .6, t < .1 ? GLOW[0] : '#ff5a1a', t < .22); } }
          for (let n = 0; n < 16; n++) { const b = n * .3927 + .2, d = 22 + t * (170 + (n % 3) * 60); lump(g, x + Math.cos(b) * d, y + Math.sin(b) * d * .6 - Math.sin(Math.min(1, t / .45) * Math.PI) * (16 + (n % 4) * 9) + t * t * 90, n % 3 !== 2); }
          if (t < .3) { for (let n = 0; n < 6; n++) spark(g, even(x + Math.cos(n * 1.05) * 34), even(y + Math.sin(n * 1.05) * 20), n * 1.05 + Math.floor(t * 20), 46, n + Math.floor(t * 20)); for (let n = 0; n < 4; n++) twinkle(g, x + Math.cos(n * 1.6) * rrr(t), y + Math.sin(n * 1.6) * rrr(t) * .5, 12); }
        }
        g.flush();
      }, q);
    }
  }
  const rrr = (t) => 30 + t * 160;
  // under the ring: the ground is mochi, with the shadow of each donut on it
  function ringUnder(ctx, q) {
    const up = smooth(q.t / RING.rise), gone = smooth((q.t - RING.slam - .3) / (RING.end - RING.slam - .3)), k = up * (1 - gone); if (k < .05) return;
    ground(ctx, q, q.x, q.y, q.x - 126, q.y - 70, q.x + 126, q.y + 70, (x, y) => {
      const gy = y / SEA.flat, d = Math.hypot(x * .9, gy), a = Math.atan2(gy, x), inside = (RING.r + 16 + 8 * Math.sin(a * 5 + 1) + 5 * Math.sin(a * 9 - q.t * 4)) * k - d; if (inside < 0) return -1;
      const edge = Math.min(1, inside / 14); let z = 1 + 3.4 * Math.sqrt(edge) + edge * 2.2 * Math.max(0, Math.sin(d * .2 - q.t * 9)) ** 3;
      for (const L of q.lands) { const age = q.t - L.t; if (age > 0 && age < .35) { const r = Math.hypot(x - (L.x - q.x), (y - (L.y - q.y)) / SEA.flat); z += 6 * (1 - age / .35) * Math.exp(-((r - 6 - age * 110) ** 2) / 40); } }
      const t = q.t - RING.slam; if (t > 0) z += 9 * Math.exp(-t * 7) * Math.exp(-((d - 10 - t * 260) ** 2) / 120);
      return z;
    });
    for (let n = 0; n < 5; n++) { const x = q.x + HANG[n][0] * (.55 + .45 * k), y = q.y + HANG[n][2] + 8; ctx.fillStyle = 'rgba(20,14,36,.22)'; for (let j = -8; j <= 8; j += 2) { const w = even(24 * k * Math.sqrt(1 - (j / 10) ** 2)); ctx.fillRect(even(x) - w, even(y) + j, w * 2, 2); } }
  }
  // ---------- C awakened, Island Burial (Nick: "a bunch of arms like the previous move but be gigant and fast as fuck and continuously hit the island",
  // then "i dont want the island to tun into mochi, just the arms and make the arms smaller and make them more") ----------
  // reach = how far it takes on Dawn Island (the whole of it) · away = elsewhere · open = the donuts open · grab = everyone there is caught · rain = the first fist ·
  // every = one more lands · wind = all arms are hauled back · crush = all land together · end · ticks = when the barrage hurts · first, each = shares on catching and per tick · view = how far the view draws back
  const BURY = { reach: 960, away: 430, open: .2, grab: .4, rain: .9, every: .028, wind: 5.1, crush: 5.75, end: 7, ticks: [1.3, 1.7, 2.1, 2.5, 2.9, 3.3, 3.7, 4.1, 4.5, 4.9], first: .1, each: .05, view: 2.5 };
  // the eighteen donuts: across and how high above the middle of the island, at its full size
  const SKY = [[-490, 270], [-350, 325], [-210, 290], [-70, 340], [70, 300], [210, 340], [350, 290], [490, 320], [-420, 180], [-270, 215], [-120, 185], [120, 215], [270, 180], [420, 215], [-570, 110], [570, 120], [-590, -20], [590, -10]];
  const BURIALS = [];
  const burial = K.move('Island Burial', 'Donuts open all over the sky and a crowd of great Haki fists hammers the whole island without stopping, then all of them land at once.', 'mochiburial', 900, [1.1, .4, .6], 60, 130, 60, { short: 'Island Burial', knock: 0, jetBlow: 1 });
  const hears = (q, W) => q.mine || Math.hypot(q.sx - W.player.x, q.sy - W.player.y) < 1000;
  function bury(c, m, mine, W) {
    const dawn = W.place().id === 'dawn', q = { sx: c.x, sy: c.y, x: dawn ? 720 : c.x + Math.cos(c.a) * 110, y: dawn ? 490 : c.y + Math.sin(c.a) * 110, rx: dawn ? 590 : 410, ry: dawn ? 385 : 270, dawn, reach: dawn ? BURY.reach : BURY.away, t: 0, m, mine, got: new Set(), done: false, beat: 0 };
    // every fist that will fall: which arm, when, and where (each arm keeps to its own side)
    const k = q.rx / 590, N = SKY.length; q.warmed = 0; q.punches = []; q.lands = []; q.next = 0; q.tick = 0;
    for (let i = 0, at = BURY.rain; at < BURY.wind - .1; i++, at += BURY.every) {
      const n = (i * 7) % N, dx = SKY[n][0] * .7 * k + (((i * 53) % 29) / 29 - .5) * 340 * k, dy = (((i * 31) % 37) / 37 - .46) * 1.6 * q.ry, edge = Math.max(1, Math.hypot(dx / (q.rx * .9), dy / (q.ry * .86)));
      let x = q.x + dx / edge, y = q.y + dy / edge; if (Math.hypot(x - q.sx, y - q.sy) < 80) x = q.sx + (dx < 0 ? -90 : 90);
      q.punches.push({ n, at, x, y, big: i % 9 === 8 });
    }
    for (let n = 0; n < N; n++) { const r = Math.sqrt((n + .5) / N) * .84, a = n * 2.39996; let x = q.x + Math.cos(a) * r * q.rx, y = q.y + 16 + Math.sin(a) * r * q.ry; if (Math.hypot(x - q.sx, y - q.sy) < 80) x += 110; q.punches.push({ n, at: BURY.crush, x, y, last: true }); }
    BURIALS.push(q);
    if (hears(q, W)) { W.noise(1, .2, 600); W.tone(36, 1.8, 'sine', .24, 14); W.tone(90, 1.2, 'sawtooth', .06, 60); W.shake(9); }
  }
  function burials(W, dt) {
    for (let i = BURIALS.length - 1; i >= 0; i--) {
      const q = BURIALS[i]; q.t += dt; const heard = hears(q, W);
      // the fire is worked out a drawing or two at a time before it is needed, so that nothing stutters when it goes off
      if (heard) for (let n = 0; n < 2 && q.warmed < WARM.length; n++) { boom(...WARM[q.warmed]); q.warmed++; }
      if (q.mine && q.t >= BURY.grab && q.t < BURY.grab + .3) { for (const t of W.targets()) if (!q.got.has(t) && Math.hypot(t.x - q.sx, t.y - q.sy) <= q.reach + (t.r || 7)) { q.got.add(t); W.damage(t, { ...q.m, m: q.m.m * BURY.first, lunge: 0, uid: {}, buried: Math.max(.4, BURY.crush - q.t + .15), stag: 20, knock: .1 }, Math.atan2(t.y - q.y, t.x - q.x)); } }
      // the fists: each lands where an enemy stands, if one is near the place it was going
      while (q.next < q.punches.length && !q.punches[q.next].last && q.t >= q.punches[q.next].at - .11) {
        const P = q.punches[q.next++]; let best = null, near = 190; for (const e of W.enemies()) if (e.alive) { const d = Math.hypot(e.x - P.x, e.y - P.y); if (d < near) { near = d; best = e; } }
        if (best) { P.x = best.x + ((q.next % 3) - 1) * 14; P.y = best.y + ((q.next % 5) - 2) * 6; }
      }
      while (q.lands.length < q.next && q.t >= q.punches[q.lands.length].at) {
        const i = q.lands.length, P = q.punches[i]; q.lands.push({ i, x: P.x, y: P.y, t: P.at, big: P.big, last: P.last });
        if (heard) { W.shake(q.mine ? (P.big ? 13 : 8) : 3); if (P.big) { W.noise(.4, .26, 110); W.tone(34, .4, 'sine', .26, -14); W.noise(.14, .14, 2600); } if (i % 3 === 0) { W.noise(.12, .14, 180 + (i % 5) * 70); W.tone(52 + (i % 4) * 11, .12, 'sine', .18, -24); } }
      }
      while (q.tick < BURY.ticks.length && q.t >= BURY.ticks[q.tick]) { q.tick++; if (q.mine) for (const t of W.targets()) if (q.got.has(t) || Math.hypot(t.x - q.sx, t.y - q.sy) <= q.reach + (t.r || 7)) W.damage(t, { ...q.m, m: q.m.m * BURY.each, lunge: 0, uid: {}, stag: 8, knock: .1 }, Math.atan2(t.y - q.y, t.x - q.x)); }
      for (const [at, k] of [[BURY.open, 6], [BURY.rain, 8], [BURY.wind, 8], [BURY.wind + .25, 9]]) if (q.t >= at && !(q.beat >= at)) { q.beat = at; if (heard) { W.shake(k); W.noise(.5, .18, 150 + k * 20); W.tone(34 + k * 4, .45, 'sine', .18, at >= BURY.wind ? 40 : -14); } }
      if (!q.done && q.t >= BURY.crush) {
        q.done = true;
        if (q.mine) for (const t of W.targets()) if (q.got.has(t) || Math.hypot(t.x - q.sx, t.y - q.sy) <= q.reach + (t.r || 7)) W.damage(t, { ...q.m, m: q.m.m * (1 - BURY.first - BURY.each * BURY.ticks.length), lunge: 0, uid: {}, stag: q.m.stag, knock: 60 }, Math.atan2(t.y - q.y, t.x - q.x));
        if (heard) { W.shake(20); W.noise(1.4, .34, 100); W.noise(.8, .24, 1200); W.noise(.5, .16, 3200); W.tone(30, 1.6, 'sine', .32, -10); W.tone(62, 1, 'sawtooth', .1, -40); if (q.mine) W.freeze(.18); }
      }
      if (q.t > BURY.end) BURIALS.splice(i, 1);
    }
  }
  // ---- what a fist leaves behind: the ground split open and glowing, cooling over a couple of seconds ----
  function burialUnder(ctx, W) {
    for (const q of BURIALS) {
      if (!hears(q, W)) continue;
      for (const L of q.lands) {
        const age = q.t - L.t; if (age < 0 || age > 2.4) continue; const big = L.big ? 1.7 : 1, fade = 1 - smooth((age - 1.6) / .8), hot = 1 - smooth(age / 1.3);
        for (const [w, a] of [[46, .22], [32, .3], [18, .34]]) { ctx.fillStyle = `rgba(24,14,10,${a * fade})`; const R = w * big; for (let y = -R * .55; y <= R * .55; y += 2) { const half = even(R * Math.sqrt(1 - (y / (R * .56)) ** 2) + ((y * 7 + L.i * 13) & 7)); ctx.fillRect(even(L.x) - half, even(L.y + y), half * 2, 2); } }
        const cracks = []; for (let c = 0; c < 8; c++) { let a = c * .785 + L.i, x = L.x + Math.cos(a) * 8, y = L.y + Math.sin(a) * 5; const pts = [[x, y]]; for (let k = 0; k < 4; k++) { a += (((L.i * 7 + c * 5 + k * 3) % 9) - 4) * .2; const far = (9 + ((c * 5 + L.i) % 4) * 3) * big; x += Math.cos(a) * far; y += Math.sin(a) * far * .6; pts.push([x, y]); } cracks.push(pts); }
        const draw = (col, wide, upto) => { ctx.fillStyle = col; for (const pts of cracks) for (let k = 1; k <= upto; k++) { const [ax, ay] = pts[k - 1], [bx, by] = pts[k], n = Math.ceil(Math.hypot(bx - ax, by - ay) / 2), w = Math.max(2, even(wide - k)); for (let j = 0; j < n; j++) ctx.fillRect(even(ax + (bx - ax) * j / n) - (w >> 1), even(ay + (by - ay) * j / n), w, 2); } };
        draw(`rgba(18,8,12,${.9 * fade})`, 8, 4);
        if (hot > 0) { draw(`rgba(255,74,30,${hot})`, 6, 3); if (age < .6) draw(`rgba(255,226,122,${1 - age / .6})`, 4, 2); }
      }
    }
  }
  // ---- fire that churns: a lumpy cloud worked out pixel by pixel from noise, white at its heart, gold, then the red and black of Haki, breaking up as it dies ----
  const FIRE = ['#ffffff', '#ffe27a', '#ff8a2a', '#d01c3c', '#6a1038', '#1c0a18'].map((h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const BOOMS = new Map();
  const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };
  const value = (x, y) => { const i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy); return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v; };
  // R = its radius in art pixels, f = which of its ten drawings, kind = which of its shapes
  function boom(R, f, kind) {
    const id = R + ':' + f + ':' + kind; let c = BOOMS.get(id); if (c) return c; if (BOOMS.size > 200) BOOMS.clear();
    const k = f / 9, grow = 1 - (1 - Math.min(1, k * 1.5 + .12)) ** 2.4, w = R * 2 + 6, h = Math.ceil(R * 2.1) + 6, cx = w / 2, cy = h - 3 - R * .78;
    c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h), D = img.data, tone = new Int8Array(w * h).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const lift = k * R * .35, dx = (x - cx) / (R * grow), up = y - cy + lift, dy = up / (R * grow * (up < 0 ? 1.05 : .72)), r = Math.sqrt(dx * dx + dy * dy); if (r > 1.35) continue;
      const n = value(dx * 3.1 + kind * 9.7, dy * 3.1 - k * 3.2) * .65 + value(dx * 7.3 - kind * 4.1, dy * 7.3 - k * 6) * .35, edge = .72 + .56 * n; if (r > edge) continue;
      const bay = BAY[(y & 3) * 4 + (x & 3)];
      if (k > .5 && n + bay * .35 < (k - .5) * 1.5) continue; // it breaks into rags
      const heat = (1 - r / edge) * 1.15 + (n - .5) * 1.1 + .62 - k * 1.35 + bay * .1;
      tone[y * w + x] = heat > 1 ? 0 : heat > .72 ? 1 : heat > .46 ? 2 : heat > .22 ? 3 : heat > -.02 ? 4 : 5;
    }
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let t = tone[i];
      if (t < 0) { if ((x > 0 && tone[i - 1] >= 0) || (x < w - 1 && tone[i + 1] >= 0) || (y > 0 && tone[i - w] >= 0) || (y < h - 1 && tone[i + w] >= 0)) t = 5; else continue; }
      const C = FIRE[t]; D[i * 4] = C[0]; D[i * 4 + 1] = C[1]; D[i * 4 + 2] = C[2]; D[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0); c.ox = cx; c.oy = cy; BOOMS.set(id, c); return c;
  }
  const putBoom = (ctx, x, y, R, age, life, kind) => { if (age < 0 || age >= life) return; const c = boom(R, Math.min(9, Math.floor(age / life * 10)), kind), sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(c, even(x) - c.ox * 2, even(y) - c.oy * 2, c.width * 2, c.height * 2); ctx.imageSmoothingEnabled = sm; };
  // every drawing of fire the island move uses: [size, which drawing, which shape]
  const WARM = []; for (const [R, kinds] of [[32, [0, 1, 2]], [76, [0, 1, 2]], [62, [0, 1, 2]], [84, [0, 1, 2]], [210, [1]]]) for (const k of kinds) for (let f = 0; f < 10; f++) WARM.push([R, f, k]);
  // broken rock: a few jagged pieces, lit on one side
  const ROCKS = [];
  function rock(ctx, x, y, n) {
    if (!ROCKS.length) for (let v = 0; v < 6; v++) { const r = 3 + v, c = document.createElement('canvas'); c.width = c.height = (r * 2 + 4) * 2; const g = c.getContext('2d'), at = (i, j) => { const a = Math.atan2(j - r - 2, i - r - 2), edge = r * (.65 + .55 * hash(v, Math.floor((a + 3.15) * 1.6))); return Math.hypot(i - r - 2, j - r - 2) <= edge; };
      for (let j = 0; j < r * 2 + 4; j++) for (let i = 0; i < r * 2 + 4; i++) { const inside = at(i, j); if (!inside && !(at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) continue; const lit = (i - r - 2) + (j - r - 2) * 1.4; g.fillStyle = !inside ? '#1c100c' : lit < -r * .55 ? '#d8b884' : lit < r * .35 ? '#8a6a48' : '#4e3626'; g.fillRect(i * 2, j * 2, 2, 2); } ROCKS.push(c); }
    const c = ROCKS[n % ROCKS.length]; ctx.drawImage(c, even(x - c.width / 2), even(y - c.height / 2));
  }
  // Haki lightning: a thin crooked black channel in a red glow (or white-hot in violet), forking
  function zap(g, x0, y0, x1, y1, seed, white, fork) {
    const L = Math.hypot(x1 - x0, y1 - y0); if (L < 8) return; const n = Math.max(3, Math.round(L / 16)), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, P = [[x0, y0]];
    for (let i = 1; i < n; i++) { const u = i / n, j = (hash(seed, i) - .5) * 30 + (hash(i, seed) - .5) * 12; P.push([x0 + (x1 - x0) * u + nx * j, y0 + (y1 - y0) * u + ny * j]); } P.push([x1, y1]);
    const line = (col, size, off) => { g.fillStyle = col; for (let i = 1; i < P.length; i++) { const m = Math.ceil(Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) / 2) || 1, s = Math.max(2, even(size * (1 - (i - 1) / P.length * .6))); for (let k = 0; k <= m; k++) g.fillRect(even(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / m) - off, even(P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / m) - off, s, s); } };
    line(white ? 'rgba(150,100,255,.5)' : 'rgba(224,35,74,.6)', 8, 2); line(white ? '#ffffff' : '#10040a', 4, 0);
    if (fork) { const a = P[Math.floor(n * .55)], t = Math.atan2(y1 - y0, x1 - x0) + (hash(seed, 77) > .5 ? .75 : -.75); zap(g, a[0], a[1], a[0] + Math.cos(t) * L * .38, a[1] + Math.sin(t) * L * .38, seed + 31, white, false); }
  }
  // a shock wave that bends what is on screen: the ring of picture it is passing over is shown a little too big
  let bendBuf = null;
  function bend(ctx, x, y, r, wide, k) {
    if (r < 8 || k <= 0) return; const src = ctx.canvas, M = ctx.getTransform(), sx = M.a * x + M.c * y + M.e, sy = M.b * x + M.d * y + M.f, R = (r + wide) * M.a;
    const x0 = Math.max(0, Math.floor(sx - R)), y0 = Math.max(0, Math.floor(sy - R * .62)), x1 = Math.min(src.width, Math.ceil(sx + R)), y1 = Math.min(src.height, Math.ceil(sy + R * .62)); if (x1 - x0 < 4 || y1 - y0 < 4) return;
    if (!bendBuf) bendBuf = document.createElement('canvas'); bendBuf.width = x1 - x0; bendBuf.height = y1 - y0; bendBuf.getContext('2d').drawImage(src, x0, y0, x1 - x0, y1 - y0, 0, 0, x1 - x0, y1 - y0);
    const z = 1 + .09 * k; ctx.save(); ctx.beginPath(); ctx.ellipse(x, y, r + wide, (r + wide) * .62, 0, 0, 6.2832); ctx.ellipse(x, y, Math.max(1, r - wide), Math.max(1, r - wide) * .62, 0, 0, 6.2832, true); ctx.clip();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.imageSmoothingEnabled = false; ctx.drawImage(bendBuf, sx + (x0 - sx) * z, sy + (y0 - sy) * z, (x1 - x0) * z, (y1 - y0) * z); ctx.restore();
  }
  const ringOf = (g, x, y, r, col, big, gaps) => { for (let b = 0; b < 6.283; b += 2.6 / Math.max(10, r)) { if (gaps && Math.sin(b * 17) < gaps - 1) continue; dot(g, x + Math.cos(b) * r, y + Math.sin(b) * r * .62, col, big); } };
  // one fist coming down: fire, a pillar of light, rings, rock and lightning thrown out of it
  function impact(ctx, g, q, L) {
    const age = q.t - L.t; if (age < 0 || age > .75) return; const big = L.big, k = L.i;
    if (age < .34) { const r = (big ? 40 : 22) + age * (big ? 620 : 340); ringOf(g, L.x, L.y, r, age < .09 ? GLOW[0] : GLOW[1], age < .2, age > .18 ? 1 : 0); if (age > .04) ringOf(g, L.x, L.y, r * .74, age < .16 ? '#ff8a2a' : '#d01c3c', age < .12, age > .14 ? 1 : 0); g.flush(); }
    // the pillar that shoots up out of it
    if (age < .2) { const tall = (big ? 420 : 170) * Math.min(1, age / .05), w = (big ? 46 : 22) * (1 - age / .2); for (const [f, col] of [[1, 'rgba(208,28,60,.7)'], [.68, '#ff8a2a'], [.4, '#ffe27a'], [.18, '#ffffff']]) { ctx.fillStyle = col; for (let y = 0; y < tall; y += 4) { const half = even(w * f * (1 - y / tall * .75) + ((y / 4 + k + Math.floor(age * 40)) % 3) * 2); if (half > 0) ctx.fillRect(even(L.x) - half, even(L.y - y) - 4, half * 2, 4); } } }
    putBoom(ctx, L.x, L.y, big ? 76 : 32, age, big ? .75 : .46, k % 3);
    if (age < .07) { for (let m = 0; m < (big ? 18 : 11); m++) ray(g, L.x, L.y - 10, m * 6.283 / (big ? 18 : 11) + k, 30 + age * 500, (big ? 190 : 92) + (m % 3) * 30 + age * 500); g.flush(); }
    for (let m = 0; m < (big ? 14 : 5); m++) { const b = m * 2.4 + k, v = (big ? 120 : 70) + ((m * 37 + k * 11) % 90), u = Math.min(age, .7), h = (big ? 380 : 240) + (m % 3) * 70; const up = h * u - 420 * u * u; if (up < -6) continue; rock(ctx, L.x + Math.cos(b) * v * u * 2, L.y + Math.sin(b) * v * u * 1.2 - up, big ? m + k : (m + k) % 4); }
    if (age < .22 && (big || k % 3 === 0)) for (let m = 0; m < (big ? 6 : 2); m++) { const a = m * 6.283 / (big ? 6 : 2) + k * 1.7, far = (big ? 190 : 96) + hash(k, m) * 60; zap(g, L.x, L.y - 8, L.x + Math.cos(a) * far, L.y - 8 + Math.sin(a) * far * .62, k * 7 + m + Math.floor(q.t * 24), false, true); }
    g.flush();
  }

  // ---- the giant arms: a donut in the sky, the arm out of it, a fist as big as a house, black with Haki ----
  const STAMPS = new Map();
  function stamp(ctx, id, half, x, y, draw) {
    let c = STAMPS.get(id); if (!c) { if (STAMPS.size > 160) STAMPS.clear(); c = document.createElement('canvas'); c.width = c.height = half * 2; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; draw(g, half); STAMPS.set(id, c); }
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(c, even(x) - half, even(y) - half); ctx.imageSmoothingEnabled = sm;
  }
  function giantDonut(ctx, x, y, open, t) {
    const k = Math.round(open * 8) / 8, turn = Math.floor(t * 12) % 8; if (k <= 0) return; // it comes round to itself in eight drawings
    stamp(ctx, 'o' + k + ':' + turn, 56, x, y, (g, m) => ringOfMochi(g, m, m, k, turn / 8 * 2.0944));
  }
  function ringOfMochi(ctx, x, y, open, t) {
    const R = 32 * open, r = 16 * open, key = STAMPS, S = solid(key, x - R - r * 1.2, y - R - r * 1.2, x + R + r * 1.2, y + R + r * 1.2);
    for (let n = 0; n < 40; n++) { const a = n / 40 * 6.283, swell = 1 + .11 * Math.sin(a * 3 - t * 3); S.ball(x + Math.cos(a) * R, y + Math.sin(a) * R * .8, Math.sin(a) * 14, r * swell); }
    S.paint(ctx);
  }
  function giantArm(ctx, key, sx, sy, ex, ey, thick, trail) {
    const len = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / len, uy = (ey - sy) / len, vx = -uy, vy = ux, R = thick * 1.25, m = R * 2.2;
    const bx = (sx + ex) / 2 + vx * len * .1 * (sx < ex ? -1 : 1), by = (sy + ey) / 2 + vy * len * .1 * (sx < ex ? -1 : 1);
    const S = solid(key, Math.min(sx, bx, ex) - m, Math.min(sy, by, ey) - m, Math.max(sx, bx, ex) + m, Math.max(sy, by, ey) + m), fx = ex - ux * R * .8, fy = ey - uy * R * .8, n = Math.max(6, Math.ceil(len / (thick * .22)));
    for (let i = 0; i <= n; i++) { const t = i / n, j = 1 - t; S.ball(j * j * sx + 2 * j * t * bx + t * t * fx, j * j * sy + 2 * j * t * by + t * t * fy, t * 30, thick * (.7 + .34 * t * t), Math.min(1, Math.max(0, (t - .16) * 2.2))); }
    // two faint ones behind it while it is moving fast
    if (trail > .1) { S.paint(ctx); const c = CANVAS.get(key), keep = ctx.globalAlpha, sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; for (const [far, al] of [[1, .3]]) { ctx.globalAlpha = keep * al * trail; ctx.drawImage(c, even(S.x - ux * far * thick * 1.1 + vx * far * 10), even(S.y - uy * far * thick * 1.1 + vy * far * 10), c.width * 2, c.height * 2); } ctx.globalAlpha = keep; ctx.imageSmoothingEnabled = sm; }
    S.paint(ctx);
    const turn = Math.round(Math.atan2(ey - by, ex - bx) / .1309), size = Math.round(R / 4) * 4; // one of 48 ways round
    stamp(ctx, 'f' + turn + ':' + size, Math.ceil(size * 1.6 / 2) * 2 + 8, ex, ey, (g, m) => giantFist(g, STAMPS, m, m, turn * .1309, size));
  }
  // the fist on the end of it: the back of the hand, four fat fingers curled over its front, the thumb across them. Each is rounded and lit
  // on its own and painted one after another, so the dark line round each shows where one ends and the next begins
  function giantFist(ctx, key, x, y, a, R) {
    const ux = Math.cos(a), uy = Math.sin(a), up = ux >= 0 ? 1 : -1, vx = -uy * up, vy = ux * up, parts = key.fist || (key.fist = Array.from({ length: 6 }, () => ({})));
    const P = (u, v) => [x + (ux * u + vx * v) * R, y + (uy * u + vy * v) * R];
    // a limb: [u, v, thickness] from end to end
    const limb = (n, pts) => {
      let ax = 1e9, ay = 1e9, bx = -1e9, by = -1e9; for (const [u, v, r] of pts) { const [px, py] = P(u, v); ax = Math.min(ax, px - r * R); ay = Math.min(ay, py - r * R); bx = Math.max(bx, px + r * R); by = Math.max(by, py + r * R); }
      const S = solid(parts[n], ax, ay, bx, by);
      for (let i = 1; i < pts.length; i++) { const [u0, v0, r0] = pts[i - 1], [u1, v1, r1] = pts[i], many = Math.max(2, Math.ceil(Math.hypot(u1 - u0, v1 - v0) / .07)); for (let k = 0; k <= many; k++) { const t = k / many, [px, py] = P(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t); S.ball(px, py, 0, (r0 + (r1 - r0) * t) * R, 1); } }
      S.paint(ctx);
    };
    limb(0, [[-1.15, 0, .66], [-.55, 0, .86], [-.2, 0, .8]]);
    for (const [n, v, long] of [[1, -.66, -.06], [4, .66, -.1], [2, -.23, .06], [3, .23, .04]]) limb(n, [[-.3, v * .92, .25], [.34 + long, v, .28], [.6 + long, v * .98, .25], [.66 + long, v * .94, .17]]);
    limb(5, [[-.85, .78, .33], [-.35, .86, .3], [.12, .52, .25], [.3, .2, .2]]);
  }
  // where arm n is now: its donut, its fist, how open, how fast it is going
  function giantAt(q, n) {
    const k = q.rx / 590, open = smooth((q.t - BURY.open - ((n * 5) % 7) * .05) / .4) * (1 - smooth((q.t - BURY.crush - .5) / .4)), hx = q.x + SKY[n][0] * k + Math.sin(q.t * 5 + n * 2) * 5, hy = q.y - SKY[n][1] * k + Math.sin(q.t * 7 + n) * 6;
    const ix = hx + (q.x - hx) * .16, iy = hy + (q.y - hy) * .16; let fx = ix, fy = iy, speed = 0;
    if (q.t < BURY.wind) {
      let P = null; for (const p of q.punches) { if (p.last || p.at - .11 > q.t) break; if (p.n === n) P = p; }
      if (P) { const a = q.t - P.at, go = a < 0 ? (1 + a / .11) ** 2 : a < .09 ? 1 : 1 - smooth((a - .09) / .22); fx += (P.x - fx) * go; fy += (P.y - fy) * go; speed = a < .02 ? 1 : a < .09 ? .5 : go * .7; }
    } else {
      const P = q.punches.find((p) => p.last && p.n === n), back = smooth((q.t - BURY.wind) / .3), go = Math.max(0, Math.min(1, (q.t - BURY.crush + .13) / .13)) ** 2, shake = go ? 0 : Math.sin(q.t * 80 + n) * 5 * back;
      fx = ix + (hx - ix) * .5 * back + shake; fy = iy - 34 * back; fx += (P.x - fx) * go; fy += (P.y - fy) * go; speed = go > 0 && q.t < BURY.crush ? 1 : 0;
    }
    return { hx, hy, fx, fy, open, speed };
  }
  function barrage(ctx, q) {
    if (q.t < BURY.open || q.t > BURY.crush + 1) return;
    const N = SKY.length, arms = []; for (let n = 0; n < N; n++) { const A = giantAt(q, n); if (A.open > .06) arms.push([n, A]); }
    if (!q.keys) q.keys = Array.from({ length: N * 2 }, () => ({}));
    const g = window.PX.pen(ctx);
    // the sky goes dark over the island, so that every blow lights it up
    const dusk = Math.min(1, (q.t - BURY.open) / .5) * (1 - smooth((q.t - BURY.crush - .6) / .5));
    ctx.fillStyle = `rgba(26,6,34,${.46 * dusk})`; ctx.fillRect(q.x - 1700, q.y - 1100, 3400, 2200);
    // shadows of the fists on the mochi
    for (const [, A] of arms) { const w = 16 + 14 * A.speed; ctx.fillStyle = 'rgba(24,12,44,.22)'; for (let y = -w * .5; y <= w * .5; y += 2) { const half = even(w * Math.sqrt(1 - (y / (w * .52)) ** 2)); if (half > 0) ctx.fillRect(even(A.fx) - half, even(A.fy + 28 + y), half * 2, 2); } }
    for (const [n, A] of arms) giantDonut(ctx, A.hx, A.hy, A.open, q.t + n);
    // where each one has just landed, under the arms still coming
    for (const L of q.lands) if (!L.last) impact(ctx, g, q, L);
    g.flush();
    arms.sort((a, b) => a[1].fy - b[1].fy);
    for (const [n, A] of arms) if (A.open > .5) giantArm(ctx, q.keys[n + N], A.hx, A.hy, A.fx, A.fy, 25 * A.open, A.speed);
    // black and red lightning off the fists, faint
    const beat = Math.floor(q.t * 18); for (const [n, A] of arms) if ((n + beat) % 3 === 0 && (A.speed > .3 || q.t > BURY.wind)) spark(g, even(A.fx), even(A.fy), n * .9 + beat * 1.7, 44, beat + n);
    g.flush();
  }
  // where it lands: stills of black and white, rays, rings over the whole island, everything thrown up
  function crash(ctx, q) {
    const t = q.t - BURY.crush; if (t < -.35) return; const x = q.x, y = q.y - 20, all = () => [x - 1700, y - 1100, 3400, 2200];
    const g = window.PX.pen(ctx), step = Math.floor(q.t * 24);
    // the breath before it: everything goes black but the fists' own lightning
    if (t < 0) { ctx.fillStyle = `rgba(10,2,16,${.5 * smooth((t + .35) / .2)})`; ctx.fillRect(...all()); for (let n = 0; n < 9; n++) { const a = n * .698 + step; zap(g, x + Math.cos(a) * 640, y + Math.sin(a) * 420, x + Math.cos(a) * 190, y + Math.sin(a) * 130, step * 5 + n, false, n % 2 === 0); } g.flush(); return; }
    // the screen is swallowed: a red wash, then the fire of all of them at once over the whole island
    if (t < 1.1) { ctx.fillStyle = `rgba(120,8,36,${.55 * (1 - smooth((t - .2) / .9))})`; ctx.fillRect(...all()); }
    for (const L of q.lands) if (L.last) { const late = (Math.hypot(L.x - x, L.y - y) / 1900); putBoom(ctx, L.x, L.y, 62, t - late, .85, L.i % 3); }
    putBoom(ctx, x, y + 40, 210, t - .08, 1.15, 1);
    for (let n = 0; n < 8; n++) { const a = n * .785 + .3; putBoom(ctx, x + Math.cos(a) * 380, y + Math.sin(a) * 235, 84, t - .2 - (n % 3) * .06, .8, n % 3); }
    for (const [late, speed, col] of [[0, 1150, '#ffffff'], [.07, 980, '#ffe27a'], [.15, 820, '#ff8a2a'], [.24, 700, '#d01c3c'], [.4, 620, '#1c0a18']]) { const a = t - late, r = 50 + a * speed; if (a < 0 || a > .8) continue; ringOf(g, x, y, r, col, true, a > .45 ? 1 : 0); ringOf(g, x, y, r - 6, col, true, a > .3 ? 1 : 0); }
    g.flush();
    if (t < .7) for (let n = 0; n < 14; n++) { const a = n * .449 + (step % 3) * .2, far = 300 + t * 900 + hash(n, step) * 200; zap(g, x + Math.cos(a) * 40, y + Math.sin(a) * 26, x + Math.cos(a) * far, y + Math.sin(a) * far * .62, step * 11 + n, n % 2 === 0, true); }
    for (let n = 0; n < 90; n++) { const a = n * 2.39996, v = 130 + ((n * 53) % 97) * 4.6, px = x + Math.cos(a) * v * t * 1.3, py = y + Math.sin(a) * v * t * .75 - (110 + (n * 31) % 160) * t * 2.4 + 330 * t * t; if (t < 1.25) rock(ctx, px, py, n); }
    g.flush();
    for (const [late, k] of [[.05, 1], [.22, .7]]) { const a = t - late; if (a > 0 && a < .55) bend(ctx, x, y, 60 + a * 1000, 46, k * (1 - a / .55)); }
    // the stills of the moment itself: white, black, and red with the light bursting out of it
    if (t < .24) {
      const f = Math.floor(t / .06);
      ctx.fillStyle = ['rgba(255,255,255,.96)', 'rgba(8,2,14,.92)', 'rgba(255,255,255,.75)', 'rgba(208,28,60,.45)'][f]; ctx.fillRect(...all());
      const col = f === 1 ? '#ffffff' : '#10040a';
      for (let n = 0; n < 56; n++) { const a = n * .1122 + hash(n, f) * .06, from = 90 + hash(f, n) * 200; g.fillStyle = col; for (let d = from; d < 1100; d += 3) { const w = 2 + even((d - from) / 90); g.fillRect(even(x + Math.cos(a) * d) - (w >> 1), even(y + Math.sin(a) * d * .7) - (w >> 1), w, w); } }
      for (let n = 0; n < 7; n++) { const a = n * .898 + f; zap(g, x, y, x + Math.cos(a) * 520, y + Math.sin(a) * 330, f * 13 + n, f === 1, true); }
      g.flush();
    }
  }
  const burialOver = (ctx, W) => { for (const q of BURIALS) if (hears(q, W)) { barrage(ctx, q); crash(ctx, q); title(ctx, q, W); } };
  // the name, slammed on letter by letter like a Mega card (its pictures: fx/mochi-burial.png)
  const TITLE = { from: .5, out: 3.4, gone: .4, gap: .07, cw: 132, ch: 150, step: 100, n: 7 };
  const titleArt = typeof Image === 'function' ? new Image() : {}; titleArt.src = 'fx/mochi-burial.png'; // the check_*.js tools load this file without a browser
  let titleBuf = null;
  function title(ctx, q, W) {
    const a = q.t - TITLE.from, out = Math.max(0, (q.t - TITLE.out) / TITLE.gone); if (a < 0 || out >= 1 || !titleArt.complete || !titleArt.width) return;
    const V = W.view(), GW = Math.ceil(V.w / 2), GH = Math.ceil(V.h / 2); if (!titleBuf) titleBuf = document.createElement('canvas'); if (titleBuf.width !== GW || titleBuf.height !== GH) { titleBuf.width = GW; titleBuf.height = GH; }
    const g = titleBuf.getContext('2d'), m = GW / 800 * .94, cx = GW / 2, cy = GH * .83, beat = Math.floor(a * 24), R = Math.hypot(GW, GH);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    const wedge = (col, t, half, from) => { g.fillStyle = col; g.beginPath(); g.moveTo(cx + Math.cos(t) * from, cy + Math.sin(t) * from * .5); g.lineTo(cx + Math.cos(t - half) * R, cy + Math.sin(t - half) * R); g.lineTo(cx + Math.cos(t + half) * R, cy + Math.sin(t + half) * R); g.fill(); };
    g.globalAlpha = Math.max(0, .26 - a * .2) * (1 - out); for (let i = 0; i < 22; i++) wedge(['#fffdf4', '#f4c878', '#7a2a9c', '#f3e8d2'][i % 4], i * .2856 + a * .45, .035 + ((i * 7) % 5) * .011, 0);
    g.globalAlpha = .8 * (1 - out) * (a < 1.2 ? 1 : .4); for (let i = 0; i < 36; i++) wedge(i % 3 ? '#fffdf4' : '#f4c878', ((i * 97 + beat * 61) % 628) / 100, .006 + (i % 4) * .002, GW * (.34 + ((i * 13 + beat) % 10) / 70));
    g.globalAlpha = 1 - out;
    for (let i = 0; i < TITLE.n; i++) {
      const b = a - i * TITLE.gap; if (b < 0) continue;
      const land = Math.min(1, b / .12), size = (1 + 2.2 * (1 - land) ** 2) * m * (1 + .5 * out), shake = b < .3 ? Math.sin(b * 90) * 5 * (.3 - b) / .3 : 0, x = cx + (i - (TITLE.n - 1) / 2) * TITLE.step * m, y = cy - (i - 3) * 7 * m + shake - out * 30;
      g.drawImage(titleArt, i * TITLE.cw, 0, TITLE.cw, TITLE.ch, Math.round(x - TITLE.cw * size / 2), Math.round(y - TITLE.ch * size / 2), Math.round(TITLE.cw * size), Math.round(TITLE.ch * size));
    }
    const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(titleBuf, V.x, V.y, GW * 2, GH * 2); ctx.imageSmoothingEnabled = sm;
  }
  // the view draws back over the whole island
  let wideB = 1;
  function zoom(Z, W) {
    const p = W.player, casting = p.state === 'attack' && p.move && p.move.cast === 'mochiburial' && p.t < p.move.wu, big = casting || BURIALS.some((q) => hears(q, W) && q.t < BURY.end - .6);
    wideB += Math.max(-.04, Math.min(.045, (big ? BURY.view : 1) - wideB)); Z.v = Math.max(Z.v, Math.round(wideB * 32) / 32);
  }
  // ---- mochi painted as it moves: a height for every art pixel (2 x 2), lit from the upper left, in the fruit's own tones, edged in its own violet ----
  const RGB = [[255, 253, 244], [243, 232, 210], [219, 201, 196], [188, 163, 180], [156, 127, 152], [112, 80, 112]];
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16 - .5);
  const CANVAS = new Map();
  function sheet(key, w, h) { let c = CANVAS.get(key); if (!c) { c = document.createElement('canvas'); CANVAS.set(key, c); } if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const g = c.getContext('2d'); return { c, g, img: g.createImageData(w, h) }; }
  const ink = (d, k, col) => { const n = k * 4, C = RGB[col]; d[n] = C[0]; d[n + 1] = C[1]; d[n + 2] = C[2]; d[n + 3] = 255; };
  const toneOf = (lam, x, y) => { const v = lam + BAY[(y & 3) * 4 + (x & 3)] * .05; return lam > .965 ? 0 : v > .82 ? 0 : v > .53 ? 1 : v > .4 ? 2 : v > .27 ? 3 : 4; };
  function paste(ctx, S, x, y) { S.g.putImageData(S.img, 0, 0); const sm = ctx.imageSmoothingEnabled; ctx.imageSmoothingEnabled = false; ctx.drawImage(S.c, x, y, S.c.width * 2, S.c.height * 2); ctx.imageSmoothingEnabled = sm; }
  const LIGHT = [-.5, -.62, .6];
  // a sheet of mochi on the ground. field(x, y) = how far inside (canvas px from the pirate's feet; above 0: outside) and the height there
  function ground(ctx, key, ox, oy, x0, y0, x1, y1, field) {
    x0 = even(x0) - 4; y0 = even(y0) - 4; const w = Math.ceil((x1 - x0) / 2) + 4, h = Math.ceil((y1 - y0) / 2) + 4, S = sheet(key, w, h), d = S.img.data, H = new Float32Array(w * h).fill(-1);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) H[j * w + i] = field(x0 + i * 2 + 1 - ox, y0 + j * 2 + 1 - oy);
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) {
      const k = j * w + i, z = H[k];
      if (z < 0) { if (j > 2 && H[k - w * 2] >= 0) { d[k * 4] = 20; d[k * 4 + 1] = 14; d[k * 4 + 2] = 36; d[k * 4 + 3] = 70; } continue; } // the shadow of its thick edge
      const l = Math.max(0, H[k - 1]), r = Math.max(0, H[k + 1]), u = Math.max(0, H[k - w]), dn = Math.max(0, H[k + w]), nx = (l - r) * .42, ny = (u - dn) * .42, n = Math.hypot(nx, ny, 1);
      ink(d, k, H[k - 1] < 0 || H[k + 1] < 0 || H[k - w] < 0 || H[k + w] < 0 ? 5 : toneOf((nx * LIGHT[0] + ny * LIGHT[1] + LIGHT[2]) / n, i, j));
    }
    paste(ctx, S, x0, y0);
  }
  function seaUnder(ctx, q, W) {
    const front = frontOf(q), end = SEA.run + SEA.hold, leaving = smooth((q.t - end) / SEA.gone), c = Math.cos(q.g), s = Math.sin(q.g);
    const stuck = W.enemies().filter((e) => e.alive && e.marks && e.marks.mochiwrap && inSea(q, e, front)).map((e) => [e.x - q.x, e.y - q.y, (e.def && e.def.scale) || 1]);
    const thrown = Math.exp(-Math.max(0, q.t - end) * 9) * (q.t >= end ? 1 : 0);
    let ax = -40, ay = -30, bx = 40, by = 30; // the box it needs
    for (const [u, v] of [[front, SEA.wide], [front, -SEA.wide]]) { const x = u * c - v * s, y = (u * s + v * c) * SEA.flat; ax = Math.min(ax, x - 52); bx = Math.max(bx, x + 52); ay = Math.min(ay, y - 36); by = Math.max(by, y + 36); }
    ground(ctx, q, q.x, q.y, q.x + ax, q.y + ay, q.x + bx, q.y + by, (x, y) => {
      const gy = y / SEA.flat, u = x * c + gy * s, v = gy * c - x * s, a = Math.max(0, Math.min(front, u)), k = a / SEA.reach;
      const wide = SEA.near + (SEA.wide - SEA.near) * k * (front > 40 ? 1 : front / 40) + 5 * Math.sin(a * .09 + q.sd) * (v > 0 ? 1 : -.7) + 4 * Math.sin(a * .21 + v * .05 - q.t * 5);
      const inside = wide * (1 - leaving) - Math.hypot((u - a) * (u > front ? 2.6 : 1), v) - leaving * 6 - leaving * 9 * Math.max(0, Math.sin(x * .13) * Math.sin(gy * .11 + q.sd));
      if (inside < 0) return -1;
      const edge = Math.min(1, inside / 14), far = Math.hypot(u, v * .8);
      let z = 1 + 3.6 * Math.sqrt(edge) + edge * (2.4 * Math.max(0, Math.sin(far * .2 - q.t * 10 + Math.sin(Math.atan2(v, u + 1) * 7) * .9)) ** 3 * (.45 + .55 * Math.exp(-q.t * .6)) + .7 * Math.sin(v * .09 + Math.sin(u * .05 + q.t * 2) * 2.4));
      const head = front - u; if (q.t < SEA.run + .2 && head < 34) z += 7 * edge * Math.sin(Math.max(0, head) / 34 * Math.PI) * (1 - smooth((q.t - SEA.run) / .2)); // the swell at its head
      for (const [ex, ey, big] of stuck) { const d = Math.hypot(x - ex, (y - ey) / SEA.flat) / big; if (d < 46) { const swirl = Math.atan2(y - ey, x - ex); z += 6 * Math.exp(-((d - 9) ** 2) / 70) + 3 * Math.exp(-((d - 27 - swirl * 2.2 - 2 * Math.sin(q.t * 6)) ** 2) / 26); } }
      if (thrown > .02) z += 8 * thrown * Math.abs(Math.sin(far * .12 - q.t * 26)) * edge;
      return z * (1 - leaving * .7);
    });
  }
  // the ropes round one enemy: balls of mochi along a spiral, painted as one tube. Returns it split into what is behind the body and what is before it
  function wrap(e, age, left) {
    const big = (e.def && e.def.scale) || 1, w = Math.ceil(26 * big) * 2 + 4, h = Math.ceil(34 * big), cx = w / 2, cy = h - 9 * big, depth = new Float32Array(w * h).fill(-1e9), NX = new Float32Array(w * h), NY = new Float32Array(w * h);
    const grow = smooth(age / .5), tight = 1 - smooth(left / .3), sway = Math.sin(age * 9) * .12;
    const ball = (x, y, z, r) => { for (let j = Math.max(0, Math.floor(y - r)); j <= Math.min(h - 1, Math.ceil(y + r)); j++) for (let i = Math.max(0, Math.floor(x - r)); i <= Math.min(w - 1, Math.ceil(x + r)); i++) { const dx = i + .5 - x, dy = j + .5 - y, q = r * r - dx * dx - dy * dy; if (q <= 0) continue; const zz = z + Math.sqrt(q), k = j * w + i; if (zz > depth[k]) { depth[k] = zz; NX[k] = dx / r; NY[k] = dy / r; } } };
    for (const [from, turns, low, top, thick] of [[0, 1.6, 0, 14, 3.9], [2.6, 1.25, 1, 9, 3.2], [4.4, .8, 0, 3, 3.6]]) for (let n = 0; n <= 90; n++) {
      const t = n / 90; if (t > grow) break;
      const a = from + t * turns * 6.283 + sway, R = (11 - 4 * t - 1.6 * tight + (1 - grow) * 5 + (t > .9 ? (t - .9) * 45 : 0)) * big, r = (thick - 2.3 * t * t + tight * .6) * big * Math.min(1, .5 + (grow - t) * 3);
      ball(cx + Math.cos(a) * R, cy - (1 + low + top * t) * big + Math.sin(a) * R * .45, Math.sin(a) * R, Math.max(.8, r));
    }
    const back = sheet(e, w, h), front = sheet(e.mochiFront || (e.mochiFront = {}), w, h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const k = j * w + i, z = depth[k]; if (z < -1e8) continue; const d = (z < 0 ? back : front).img.data;
      const out = (di, dj) => { const x = i + di, y = j + dj; return x < 0 || y < 0 || x >= w || y >= h || depth[y * w + x] < -1e8; }, step = (di, dj) => !out(di, dj) && depth[(j + dj) * w + i + di] - z > 4;
      const nx = NX[k], ny = NY[k], nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      ink(d, k, out(1, 0) || out(-1, 0) || out(0, 1) || out(0, -1) ? 5 : step(1, 0) || step(-1, 0) || step(0, 1) || step(0, -1) ? 4 : toneOf(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2], i, j));
    }
    return { back, front, x: even(e.x) - w, y: even(e.y) - even(cy * 2) };
  }
  function seaThings(add, ctx, W) {
    const now = performance.now();
    for (const e of W.enemies()) {
      const M = e.alive && e.marks && e.marks.mochiwrap; if (!M) { e.mochiBorn = 0; continue; }
      if (!e.mochiBorn) e.mochiBorn = now;
      let R = null; const made = () => R || (R = wrap(e, (now - e.mochiBorn) / 1000, M.t));
      add(e.y - 1, () => { const q = made(); paste(ctx, q.back, q.x, q.y); }, e);
      add(e.y + 1, () => { const q = made(); paste(ctx, q.front, q.x, q.y); }, e);
    }
    // the squeeze bursts: lumps fly from where each one stood
    for (const q of SPLATS) add(q.y + 14, () => { const g = window.PX.pen(ctx), t = q.t; for (let n = 0; n < 14; n++) { const a = n * .449 + .2, far = 10 + t * (90 + (n % 3) * 40); lump(g, q.x + Math.cos(a) * far, q.y - 18 + Math.sin(a) * far * .6 - Math.sin(Math.min(1, t * 2) * Math.PI) * (10 + (n % 4) * 5) + t * t * 60, n % 3 !== 1); } if (t < .12) for (let n = 0; n < 12; n++) ray(g, q.x, q.y - 16, n * .5236, 14, 28 + (n % 2) * 16 + t * 120); g.flush(); }, q);
  }
  // being awake: the ground is soft under the pirate
  function awakeUnder(ctx, now, W) {
    for (const [, p] of W.crew()) {
      if (p.fruit !== 'mochi' || p.state === 'dead' || p.swim || !awakeOf(p, W.player)) continue;
      const t = now / 1000;
      ground(ctx, p, even(p.x), even(p.y), p.x - 40, p.y - 24, p.x + 40, p.y + 24, (x, y) => { const d = Math.hypot(x, y / SEA.flat), a = Math.atan2(y, x), inside = 22 + 4 * Math.sin(a * 5 + t * 2.4) + 2 * Math.sin(a * 9 - t * 3) - d; return inside < 0 ? -1 : Math.min(1, inside / 9) * (3.4 + 1.8 * Math.sin(d * .34 - t * 7)); });
    }
  }
  const reset = (p) => { p.awake = p.awakeCd = 0; SEAS.length = 0; SPLATS.length = 0; RINGS.length = 0; BURIALS.length = 0; wideB = 1; p.mochiCd = 0; p.mochiHole = null; for (let i = BUZZES.length - 1; i >= 0; i--) if (BUZZES[i].mine) BUZZES.splice(i, 1); for (let i = STOMPS.length - 1; i >= 0; i--) if (STOMPS[i].mine) STOMPS.splice(i, 1); };
  const leave = () => { SEAS.length = 0; SPLATS.length = 0; RINGS.length = 0; BURIALS.length = 0; STOMPS.length = 0; BUZZES.length = 0; };

  // ---------- sounds: a low thud and a wet squelch, never a twang ----------
  function world(W, dt) {
    stomps(W, dt); buzzes(W, dt); seas(W, dt); rings(W, dt); burials(W, dt);
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move; if (!m || !mine(m.clip) || p.t < m.wu) { p.mochiSaid = 0; continue; }
      if (p.mochiSaid || m.clip === 'cast:mochiyanagi' || m.clip === 'cast:mochizangiri') continue; p.mochiSaid = 1; if (p !== W.player && Math.hypot(p.x - W.player.x, p.y - W.player.y) > 340) continue;
      if (m.clip === 'cast:mochiyaki') { W.noise(.5, .17, 210); W.noise(.18, .1, 2200); W.tone(46, .45, 'sawtooth', .12, -18); if (p === W.player) W.shake(6); }
      else if (m.clip === 'cast:mochidrop') { W.noise(.32, .12, 190); W.tone(52, .34, 'sine', .17, -22); if (p === W.player) W.shake(4); }
      else if (m.clip === 'cast:mochicross') { W.noise(.2, .1, 240); W.tone(72, .24, 'sine', .14, -34); }
      else if (m.clip === CLIP) { W.noise(.09, .08, 380); W.tone(118, .13, 'sine', .1, -62); } else { W.noise(.15, .08, 290); W.tone(96, .17, 'sine', .11, -48); } // the hook is heavier and drags longer
    }
  }
  const hit = (t, m, a, d, W) => { if (m.buried) return t.def && t.def.boss ? undefined : { k: 'mochiburied', time: m.buried }; if (m.ring) return m.down ? { k: 'mochidown', time: YANAGI.down } : undefined; if (m.sea) return t.def && t.def.boss ? undefined : { k: 'mochiwrap', time: m.sea }; if (m.cast === 'mochiyanagi' || m.cast === 'mochizangiri') { if (m.down) W.freeze(m.cast === 'mochizangiri' ? .06 : .1); // no freeze in the rain: it would make the barrage stutter
    return m.down ? { k: 'mochidown', time: YANAGI.down } : undefined; } if (m.clip === 'cast:mochidrop') W.freeze(.1); if (m.clip === 'cast:mochiyaki') W.freeze(.13); if (mine(m.clip)) { W.noise(.1, .09, 520); W.tone(78, .1, 'sine', .12, -30); } };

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
    { until: 1.5, size: 12, at: 1, blast: 1 },
    { until: 2.15, size: 12, at: 1, blast: 1 },
    { until: 2.55, size: 10, at: .55 },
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
  let GHOST = false; // set while an afterimage is painted: no black line round it
  const PALE = new Map(), pale = (col) => { let q = PALE.get(col); if (!q) PALE.set(col, q = '#' + [1, 3, 5].map((i) => Math.round(parseInt(col.slice(i, i + 2), 16) * .62 + [196, 170, 248][i >> 1] * .38).toString(16).padStart(2, '0')).join('')); return q; }; // an afterimage's colour: washed out, but the shading stays
  function slab(g, x0, y0, x1, y1, inside, shade) {
    const I = Math.floor(x0 / 2) - 1, J = Math.floor(y0 / 2) - 1, K1 = Math.ceil(x1 / 2) + 1, L = Math.ceil(y1 / 2) + 1, has = (i, j) => inside(i * 2 + 1, j * 2 + 1);
    for (let j = J; j <= L; j++) for (let i = I; i <= K1; i++) {
      if (has(i, j)) { const col = shade(i * 2 + 1, j * 2 + 1, i, j); g.fillStyle = GHOST ? pale(col) : col; g.fillRect(i * 2, j * 2, 2, 2); }
      else if (!GHOST && (has(i - 1, j) || has(i + 1, j) || has(i, j - 1) || has(i, j + 1))) { g.fillStyle = INK; g.fillRect(i * 2, j * 2, 2, 2); }
    }
  }
  // the arm is mochi where it leaves the shoulder and turns into Haki on the way to the hand: top, hard edge, side and underside, in five steps from one to the other
  const FADE = (() => {
    const from = [TONE[0], '#ffffff', TONE[1], TONE[2]], to = [HAKI[0], '#c9b8e8', HAKI[1], HAKI[2]], mix = (a, b, k) => '#' + [1, 3, 5].map((n) => Math.round(parseInt(a.slice(n, n + 2), 16) * (1 - k) + parseInt(b.slice(n, n + 2), 16) * k).toString(16).padStart(2, '0')).join('');
    return [0, .25, .5, .75, 1].map((k) => from.map((c, i) => mix(c, to[i], k)));
  })();
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // the step of the fade at a share of the way along the arm, the seams between steps broken up cell by cell (i, j)
  const fade = (share, i, j) => Math.max(0, Math.min(4, Math.floor((share - .1) / .55 * 4 + (BAYER[(i & 3) + (j & 3) * 4] + .5) / 16)));
  // the arm once it has set: ONE square block stretched from the shoulder to the hand, with its top lit and its underside in shade
  function stretched(g, sx, sy, ex, ey, r) {
    const dx = ex - sx, dy = ey - sy, len = Math.hypot(dx, dy) || 1, c = dx / len, s = dy / len, up = c >= 0 ? 1 : -1, d = even(r * .7);
    const at = (px, py) => [(px - sx) * c + (py - sy) * s, ((py - sy) * c - (px - sx) * s) * up]; // u along the arm, v below 0 to the sky
    // the near end is the block's face; behind it, the long top edge and the far end stand d pixels back (up, or aside when it points up or down)
    const flat = Math.abs(c) >= Math.abs(s), inside = (px, py) => { const [u, v] = at(px, py); return u >= -2 && u <= len && v >= -r - d && v <= r; };
    slab(g, Math.min(sx, ex) - r - d, Math.min(sy, ey) - r - d, Math.max(sx, ex) + r + d, Math.max(sy, ey) + r + d, inside, (px, py) => {
      const [u, v] = at(px, py), P = FADE[fade(u / len, px >> 1, py >> 1)];
      if (v < -r) return !inside(px, py - 4) && flat ? P[1] : P[0]; // the top face
      if (v < -r + 2) return P[1]; // the hard edge between the top and the side
      if (u > len - 3) return P[3];
      return v > r * .45 ? P[3] : P[2];
    });
    // heat in one long seam
    g.fillStyle = '#ff7a1a'; for (let u = Math.max(14, len * .55); u < len - 10; u += 14) g.fillRect(even(sx + c * u + s * up * -r * .5), even(sy + s * u + c * up * r * .5), 6, 2);
  }
  // the same arm while it whips: the one block bent along a curve (bx, by pulls it), the heat in its seam running toward the hand
  function whip(g, sx, sy, bx, by, ex, ey, r, t) {
    const N = 9, P = [], up = ex >= sx ? 1 : -1, d = even(r * .7);
    for (let i = 0; i <= N; i++) { const k = i / N, j = 1 - k; P.push([j * j * sx + 2 * j * k * bx + k * k * ex, j * j * sy + 2 * j * k * by + k * k * ey]); }
    const segs = []; let len = 0; for (let i = 0; i < N; i++) { const [x, y] = P[i], dx = P[i + 1][0] - x, dy = P[i + 1][1] - y, n = Math.hypot(dx, dy) || .01; segs.push([x, y, dx / n, dy / n, n, len]); len += n; }
    const reach = r + d, I = Math.floor((Math.min(sx, bx, ex) - reach) / 2) - 1, J = Math.floor((Math.min(sy, by, ey) - reach) / 2) - 1, W = Math.ceil((Math.max(sx, bx, ex) + reach) / 2) + 2 - I, H = Math.ceil((Math.max(sy, by, ey) + reach) / 2) + 2 - J;
    // only the cells beside a piece of the curve are looked at: each keeps how far along (u) and how far off (v, below 0 to the sky) it is
    const best = new Float32Array(W * H).fill(1e9), U = new Float32Array(W * H), V = new Float32Array(W * H);
    segs.forEach(([x, y, cx, cy, n, from], i) => {
      const x0 = Math.floor((Math.min(x, x + cx * n) - reach) / 2) - I, x1 = Math.ceil((Math.max(x, x + cx * n) + reach) / 2) - I, y0 = Math.floor((Math.min(y, y + cy * n) - reach) / 2) - J, y1 = Math.ceil((Math.max(y, y + cy * n) + reach) / 2) - J;
      for (let j = Math.max(0, y0); j <= Math.min(H - 1, y1); j++) for (let c = Math.max(0, x0); c <= Math.min(W - 1, x1); c++) {
        const px = (c + I) * 2 + 1 - x, py = (j + J) * 2 + 1 - y, a = px * cx + py * cy; if ((i === 0 && a < -2) || (i === N - 1 && a > n)) continue;
        const q = Math.max(0, Math.min(n, a)), ox = px - cx * q, oy = py - cy * q, dist = ox * ox + oy * oy, k = j * W + c;
        if (dist < best[k]) { best[k] = dist; U[k] = from + q; V[k] = ((py * cx - px * cy) < 0 ? -1 : 1) * up * Math.sqrt(dist); }
      }
    });
    const has = (c, j) => { if (c < 0 || j < 0 || c >= W || j >= H) return false; const k = j * W + c; return best[k] < 1e9 && V[k] >= -r - d && V[k] <= r; };
    for (let j = 0; j < H; j++) for (let c = 0; c < W; c++) {
      let col = null;
      if (has(c, j)) {
        const k = j * W + c, v = V[k], P = FADE[fade(U[k] / len, c + I, j + J)];
        col = v < -r ? (v < -r - d + 2 ? P[1] : P[0]) : v < -r + 2 ? P[1] : v > r * .45 ? P[3] : P[2];
        if (Math.abs(v + r * .4) < 1.3 && ((U[k] - t * 260) % 18 + 18) % 18 < 7 && U[k] > len * .55 && U[k] < len - 6) col = '#ff7a1a';
      } else if (!GHOST && (has(c - 1, j) || has(c + 1, j) || has(c, j - 1) || has(c, j + 1))) col = INK;
      if (col) { g.fillStyle = GHOST ? pale(col) : col; g.fillRect((c + I) * 2, (j + J) * 2, 2, 2); }
    }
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
  // a faint Haki spark: one thin jagged line, black with a red edge, much finer than bolt()
  function spark(g, x, y, a, len, seed) {
    let px = x, py = y; for (let n = 1; n <= 5; n++) { const off = n === 5 ? 0 : (n % 2 ? 1 : -1) * (4 + (seed + n * 3) % 5), qx = x + Math.cos(a) * len * n / 5 - Math.sin(a) * off, qy = y + Math.sin(a) * len * n / 5 + Math.cos(a) * off, m = Math.ceil(Math.max(Math.abs(qx - px), Math.abs(qy - py)) / 2) || 1;
      for (let k = 0; k <= m; k++) { const bx = even(px + (qx - px) * k / m), by = even(py + (qy - py) * k / m); g.fillStyle = '#e0234a'; g.fillRect(bx, by - 2, 2, 2); g.fillStyle = INK; g.fillRect(bx, by, 2, 2); } px = qx; py = qy; }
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
  // where every fist stops, and when: the rain, then both together
  const CHEST = 18; // how high above the ground the fists fly
  const landings = (q) => KICKS.slice(0, q.kick).map((k, i) => ({ i, at: k.at + OUT, p: footAt(q, aim(q, k), k.far), big: false })).concat(q.hit > 2 ? [-1, 1].map((n) => ({ i: KICKS.length + n, at: BIG.at, p: footAt(q, n * (Math.cos(q.a) < -.3 ? -.2 : .2), BIG.far), big: true })) : []);
  // the ground splits under the last two, under everybody
  function under(ctx, now, W) {
    burialUnder(ctx, W);
    awakeUnder(ctx, now, W); for (const q of SEAS) seaUnder(ctx, q, W); for (const q of RINGS) ringUnder(ctx, q);
    behind(ctx, W);
    if (!STOMPS.length && !BUZZES.length) return; const g = window.PX.pen(ctx);
    for (const q of BUZZES) {
      for (const [x, y, at] of q.trail) { const age = q.t - at; if (age > .45) continue; for (let n = -1; n <= 1; n += 2) { g.fillStyle = age < .15 ? '#f0e2c4' : '#c9b08a'; g.fillRect(even(x + n * (6 + age * 30)), even(y - age * 14), 6 - Math.floor(age * 9), 4); } } // dust left by the rush
      const age = q.t - BUZZ.slam; if (!q.done || age < 0 || age > .65) continue; // the crater
      splat(g, even(q.ix), even(q.iy), 52 * (1 - Math.max(0, age - .4) * 2.5), .5, '#6a4a2e'); splat(g, even(q.ix), even(q.iy), 34 * (1 - Math.max(0, age - .4) * 3), .5, '#4a3020');
      for (let n = 0; n < 11; n++) { const b = n * .571 + .3, far = 76 + (n % 3) * 18; for (let d = 40; d < far; d += 2) { g.fillStyle = '#3a2418'; g.fillRect(even(q.ix + Math.cos(b) * d + ((d >> 3) % 2 ? 3 : -1)), even(q.iy + Math.sin(b) * d * .52), d < 60 ? 4 : 2, 2); } }
    }
    for (const q of STOMPS) for (const L of landings(q)) {
      const age = q.t - L.at; if (!L.big || age < 0 || age > .5) continue;
      const [x, y] = L.p, r = 34;
      splat(g, even(x), even(y), r * (1 - Math.max(0, age - .3) * 2.5), .45, '#7a5a3a');
      for (let c = 0; c < 7; c++) { const b = c * .9 + L.i, far = r * (1.15 + (c % 2) * .4); for (let d = r * .6; d < far; d += 2) { g.fillStyle = '#4a3020'; g.fillRect(even(x + Math.cos(b) * d + ((d >> 2) % 2 ? 2 : 0)), even(y + Math.sin(b) * d * .45), 2, 2); } }
    }
    g.flush();
  }
  // the shock of each fist, over everybody: a ring, crumbs, short spikes; at the finish a wave, red Haki and long spikes
  function shocks(ctx) {
    if (!STOMPS.length) return; const g = window.PX.pen(ctx);
    for (const q of STOMPS) for (const L of landings(q)) {
      const t = q.t - L.at, big = L.big; if (t < 0 || t > (big ? .42 : .14)) continue;
      const a = L.p[2], x = L.p[0] + Math.cos(a) * 8, y = L.p[1] - CHEST + Math.sin(a) * 8, r = (big ? 26 : 12) + t * (big ? 150 : 90); // just past the knuckles, so that the fist stays in sight
      for (let b = 0; b < 6.28; b += 2.6 / r) { if (t > (big ? .24 : .09) && Math.sin(b * 9) < 0) continue; dot(g, x + Math.cos(b) * r, y + Math.sin(b) * r * .8, t < .06 ? GLOW[0] : big ? '#ff5a1a' : GLOW[1], t < (big ? .2 : .05)); }
      for (let c = 0; c < (big ? 9 : 2); c++) { const b = big ? c * .7 + L.i : a + (c ? .9 : -.9), far = 8 + t * (big ? 130 : 80); lump(g, x + Math.cos(b) * far, y + Math.sin(b) * far * .8, c % 3 === 0); }
      if (t < (big ? .16 : .07)) for (let c = 0; c < (big ? 11 : 5); c++) ray(g, x, y, a + (c - (big ? 5 : 2)) * (big ? .34 : .45), (big ? 24 : 12) + t * 90, (big ? 24 : 12) + t * 90 + (big ? (c % 2 ? 24 : 46) : 9));
      if (big && t < .32) { for (let c = 0; c < 4; c++) bolt(g, x + Math.cos(c * 1.6) * 20, y + Math.sin(c * 1.6) * 16, c * 1.6 + Math.floor(t * 20), 30, c + L.i + Math.floor(t * 20)); for (let c = 0; c < 2; c++) twinkle(g, x - 20 + c * 40, y - 24 + c * 14, 12); }
    }
    g.flush();
  }
  // a donut of mochi floating in the air: nearly facing us, a little turned the way a, so that its hole is plain to see. near = only the side behind the hole, which goes over the arm that comes out
  function donut(g, x, y, a, k, near) {
    const c = Math.cos(a), s = Math.sin(a), rx = 20 * k, ry = 26 * k, R = Math.ceil(Math.max(rx, ry) / 2) + 2;
    const at = (i, j) => { const dx = i * 2 + 1 - x, dy = j * 2 + 1 - y, u = dx * c + dy * s, v = dy * c - dx * s; return [u, v, Math.hypot(u / rx, v / ry)]; };
    const inside = (i, j) => { const [u, , r] = at(i, j); return !(near && u > -2) && r <= 1 && r > .42; };
    for (let j = Math.floor(y / 2) - R; j <= Math.floor(y / 2) + R; j++) for (let i = Math.floor(x / 2) - R; i <= Math.floor(x / 2) + R; i++) {
      if (!inside(i, j)) continue;
      const [, , r] = at(i, j), dx = i * 2 + 1 - x, dy = j * 2 + 1 - y, out = (ii, jj) => { const q = at(ii, jj)[2]; return q > 1 || q <= .42; }, edge = out(i - 1, j) || out(i + 1, j) || out(i, j - 1) || out(i, j + 1);
      const toast = r > .58 + Math.sin(Math.atan2(dy, dx) * 7) * .05 && r < .84; // the ring of it that has been over the fire
      let col = r > .86 && dy < -ry * .3 ? TONE[0] : dy > ry * .45 || r < .54 && dy < 0 ? TONE[2] : TONE[1];
      if (toast) col = (i * 3 + j * 5) % 11 === 0 ? CRUST[0] : (i + j * 3) % 7 === 0 ? CRUST[2] : CRUST[1];
      if (edge) col = TONE[3];
      g.fillStyle = col; g.fillRect(i * 2, j * 2, 2, 2);
    }
  }
  // Yanagi Mochi: loading, two donuts of mochi open behind the pirate, high up, and liquid mochi wells out of them. Then the rain of punches out of their holes, then both at once
  function yanagi(ctx, p, look, o, fx) {
    const m = p.move, X = even(p.x), Y = even(p.y), face = p.face, c = Math.cos(face), sn = Math.sin(face), C = window.CHUNK;
    const R = window.PX.paint(look, o);
    // the two donuts: 1 the right arm's, -1 the left one's. To the sides when the blows go up or down the screen, one above the other when they go across
    const sh = {}; for (const side of [1, -1]) sh[side] = [even(X - c * 30 - sn * side * 42), even(Y - 58 - sn * 16 + Math.abs(c) * side * 24)];
    const pirate = () => { if (!window.PX.stand(ctx, R, X, Y, fx.tint, fx.alpha)) window.PX.place(ctx, R, { x: X - 24, y: Y - 61 }); };
    const T = p.t - m.wu, gone = BIG.at + BIG.held, back = Math.max(0, Math.min(1, (T - gone) / Math.max(.05, m.act + m.rec - gone)));
    const q = { x: p.x, y: p.y, a: face };
    // where a fist is when it is d of the way to (share of half, share of r)
    const to = (side, off, far, d) => { const [sx, sy] = sh[side], [x, y] = footAt(q, off, far); return [sx + (x - sn * side * 6 - sx) * d, sy + (y - CHEST + c * side * 6 - sy) * d]; };
    // one arm: a block of Haki from the shoulder to the fist, size = half the fist
    // part: 'block' = the arm, 'fist' = the hand and what it holds; without one, both
    // bend = how far the middle of the arm is thrown to the side, sag = how far it hangs
    const arm = (g, side, ex, ey, size, r, fly, part, bend = 0, sag = 0) => {
      const [sx, sy] = sh[side], way = Math.atan2(ey - sy, ex - sx), bx = (sx + ex) / 2 - Math.sin(way) * bend, by = (sy + ey) / 2 + Math.cos(way) * bend + sag, a = Math.atan2(ey - by, ex - bx);
      if (part !== 'fist') whip(g, sx, sy, bx, by, ex - Math.cos(a) * size, ey - Math.sin(a) * size, r, p.t);
      if (part === 'block') return;
      hand(g, ex, ey, a, size);
      if (fly) { const d = Math.hypot(ex - sx, ey - sy) || 1, ux = (ex - sx) / d, uy = (ey - sy) / d; for (const n of [-1, 1]) for (let k = 14; k < 40; k += 2) { g.fillStyle = k < 22 ? GLOW[0] : GLOW[1]; g.fillRect(even(ex - ux * k - uy * n * (size + 3)), even(ey - uy * k + ux * n * (size + 3)), 2, 2); } } // torn air beside one that is on its way
    };
    const SIZE = 11, THICK = 5; // both arms and both fists, the same from the first punch to the last
    // an afterimage: the whole arm, washed out, see-through and with no black line, so that only the two real arms read as solid
    const after = (g, faint, paint) => { const was = g.globalAlpha; g.globalAlpha = was * faint; GHOST = true; paint(); GHOST = false; g.globalAlpha = was; };
    const arms = () => {
      const g = window.PX.pen(ctx), was = ctx.globalAlpha; if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
      const open = Math.max(0, T < 0 ? Math.min(1, p.t / (m.wu * .6)) : 1 - Math.max(0, back - .6) / .4) * (1 + Math.sin(p.t * 26) * .04), turn = Math.atan2(sn, c);
      for (const side of [-1, 1]) if (open > .1) donut(g, sh[side][0], sh[side][1], turn, .85 * open);
      if (T < 0 || back > .7) { // soft: it wells out of the holes
        const k = T < 0 ? Math.min(1, p.t / m.wu) : 1 - back;
        for (const side of [-1, 1]) {
          const [sx, sy] = sh[side], ex = sx + c * 12 * k, ey = sy + sn * 10 * k;
          if (k > .15) liquid(g, sx, sy, ex, ey, 3 + 9 * k, p.t + side, p.y - 2);
          if (T < 0 && k > .68) { for (let i = 0; i < 2; i++) bolt(g, ex, ey, i * 3 + side + p.t * 16, 22, Math.floor(p.t * 16) + i); twinkle(g, ex - 6, ey - 8, 10); }
        }
      } else if (T < BIG.rise) {
        const list = [], ghosts = [];
        for (const side of [-1, 1]) {
          const mine = KICKS.filter((k) => k.side === side), n = mine.filter((k) => k.at <= T).length - 1, k = mine[Math.max(0, n)], next = mine[n + 1], u = n < 0 ? -1 : T - k.at, curl = side * (n % 2 ? 22 : 12);
          let d = .3, off = aim(q, k), far = k.far, bend = 0, sag = 0, fly = false;
          if (u >= 0 && u < OUT) { const x = u / OUT; d = .3 + .7 * (1 - (1 - x) ** 3); bend = curl * (1 - x); fly = x < .8; }
          else if (u >= OUT && u < OUT + HELD) { d = 1 + Math.sin((u - OUT) / HELD * Math.PI) * .03; }
          else if (u >= OUT + HELD) { const x = Math.min(1, (u - OUT - HELD) / (TURN - OUT - HELD)); d = 1 - .7 * x * x; bend = -curl * .7 * Math.sin(x * Math.PI); sag = 10 * Math.sin(x * Math.PI); if (next) { off += (aim(q, next) - off) * x; far += (next.far - far) * x; } }
          const [ex, ey] = to(side, off, far, d); list.push({ side, ex, ey, bend, sag, fly });
          // where this arm has just been, the newest the strongest, and close behind it while it moves
          for (let back = 1; back <= 3; back++) { const i = n - back + (u < OUT ? 0 : 1), old = mine[i]; if (!old || T - old.at > .42 || (old === k && u < OUT + HELD)) continue; const [gx, gy] = to(side, aim(q, old), old.far, .99 - back * .04); ghosts.push({ side, ex: gx, ey: gy, a: .86 - back * .13, bend: side * (i % 2 ? 14 : -10) }); }
          if (u >= 0 && u < TURN) for (const [turn, faint] of [[.34, .55], [.17, .72]]) { const [gx, gy] = to(side, off - side * turn, far, Math.min(1, d) - turn * .3); ghosts.push({ side, ex: gx, ey: gy, a: faint, bend: bend + side * turn * 30 }); }
        }
        ghosts.sort((u, v) => u.a - v.a); for (const G of ghosts) after(g, G.a, () => arm(g, G.side, G.ex, G.ey, SIZE, THICK, false, null, G.bend));
        list.sort((u, v) => u.ey - v.ey); for (const L of list) arm(g, L.side, L.ex, L.ey, SIZE, THICK, L.fly, null, L.bend, L.sag); // the far one first
        // Haki crackle, only just there: now and then a thin black and red spark jumps off a fist or along an arm
        const beat = Math.floor(p.t * 14), was = g.globalAlpha; g.globalAlpha = was * .7;
        list.forEach((L, i) => {
          const [sx, sy] = sh[L.side], way = Math.atan2(L.ey - sy, L.ex - sx), j = beat + i * 2;
          if (j % 3 === 0) spark(g, L.ex, L.ey, way + (j % 2 ? 1.9 : -1.9) + (j % 5 - 2) * .3, 34, j);
          else if (j % 3 === 1) { const at = .55 + (j % 4) * .1; spark(g, sx + (L.ex - sx) * at, sy + (L.ey - sy) * at, way + (j % 2 ? 1.1 : -1.1), 30, j + 3); }
        });
        g.globalAlpha = was;
      } else { // the finish: both cocked far back, then both at once
        for (const side of sn < 0 ? [1, -1] : [-1, 1]) {
          const [sx, sy] = sh[side];
          if (T < BIG.go) { const k = Math.min(1, (T - BIG.rise) / (BIG.go - BIG.rise)), e = Math.sin(k * Math.PI / 2), ex = sx + c * (10 + 8 * e), ey = sy + sn * (8 + 8 * e); arm(g, side, ex, ey, SIZE, THICK, false, null, side * 6 * Math.sin(k * Math.PI)); for (let i = 0; i < 2; i++) bolt(g, ex, ey, i * 3 + side + p.t * 16, 30, Math.floor(p.t * 16) + i); }
          else {
            const x = Math.min(1, (T - BIG.go) / (BIG.at - BIG.go)), late = Math.max(0, T - BIG.at), d = (x * x + Math.sin(late * 40) * .05 * Math.exp(-late * 14)) * (1 - back * back), [ex, ey] = to(side, side * (c < -.3 ? -.2 : .2), BIG.far, .15 + .85 * d);
            if (T < BIG.at + .05) for (const [lag, faint] of [[.45, .55], [.22, .75]]) if (d > lag) { const [gx, gy] = to(side, side * (c < -.3 ? -.2 : .2), BIG.far, .15 + .85 * (d - lag)); after(g, faint, () => arm(g, side, gx, gy, SIZE, THICK, false)); }
            arm(g, side, ex, ey, SIZE, THICK, T < BIG.at, null, side * (30 * (1 - x) ** .7 + Math.sin(late * 45) * 10 * Math.exp(-late * 12)), back * 18);
          }
        }
      }
      for (const side of [-1, 1]) if (open > .1) donut(g, sh[side][0], sh[side][1], turn, .85 * open, true);
      g.flush(); ctx.globalAlpha = was;
    };
    pirate(); ON_TOP.push(arms);
    return true;
  }
  // thrown down by the third stomp: they go over onto their back and lie there, dust round them
  const downed = { hold: true, max: YANAGI.down, boss: 0, shape: (e, now, mark) => ({ rot: Math.min(1, (YANAGI.down - mark.t) / .12) * 1.5708 }), draw(ctx, e, now, mark) { const g = window.PX.pen(ctx); if (mark.t > YANAGI.down - .3) for (let i = 0; i < 6; i++) lump(g, e.x + Math.cos(i * 1.1) * (10 + (YANAGI.down - mark.t) * 50), e.y + Math.sin(i * 1.1) * 6, i % 2); else twinkle(g, e.x - 10 + (Math.floor(now / 120) % 3) * 10, e.y - 20, 6); g.flush(); } };
  // the donut the pirate has become, standing on its edge and spinning: thick, toasted, with three creases that go round with it
  function wheel(g, x, y, R, turn) {
    const I = Math.floor((x - R) / 2) - 1, J = Math.floor((y - R) / 2) - 1, N = Math.ceil(R) + 3;
    const has = (i, j) => { const r = Math.hypot(i * 2 + 1 - x, j * 2 + 1 - y) / R; return r <= 1 && r > .36; };
    for (let j = J; j < J + N; j++) for (let i = I; i < I + N; i++) {
      if (!has(i, j)) continue;
      const dx = i * 2 + 1 - x, dy = j * 2 + 1 - y, r = Math.hypot(dx, dy) / R, a = Math.atan2(dy, dx), crease = (((a - turn) / 2.0944 - r * 1.1) % 1 + 1) % 1;
      const toast = r > .56 + Math.sin((a - turn) * 7) * .04 && r < .82;
      let col = dy < -R * .25 && r > .84 ? TONE[0] : dy > R * .45 || (r < .48 && dy < 0) ? TONE[2] : TONE[1];
      if (toast) col = dy > R * .4 ? CRUST[2] : CRUST[1];
      if (crease < .13) col = toast ? CRUST[2] : TONE[2]; else if (crease < .2 && !toast) col = TONE[0];
      if (!has(i - 1, j) || !has(i + 1, j) || !has(i, j - 1) || !has(i, j + 1)) col = TONE[3];
      g.fillStyle = col; g.fillRect(i * 2, j * 2, 2, 2);
    }
  }
  // a spike of hardened mochi: from (x, y) out along a
  function thorn(g, x, y, a, len, half) {
    const c = Math.cos(a), s = Math.sin(a);
    slab(g, x - len - half, y - len - half, x + len + half, y + len + half, (px, py) => { const u = (px - x) * c + (py - y) * s, v = (py - y) * c - (px - x) * s; return u >= -2 && u <= len && Math.abs(v) <= half * (1 - u / len) + .8; },
      (px, py) => { const u = (px - x) * c + (py - y) * s, v = (py - y) * c - (px - x) * s; return u > len * .65 ? HAKI[0] : v < 0 ? HAKI[1] : HAKI[2]; });
  }
  // the arm of the blow: thin mochi at the shoulder swelling into a huge forearm black with Haki, spikes standing out of it and a great fist.
  // (bx, by) pulls it into a curve, so that it whips and never stands like a post
  function buzzArm(g, sx, sy, ex, ey, size, t, bx = (sx + ex) / 2, by = (sy + ey) / 2) {
    const a = Math.atan2(ey - by, ex - bx), tx = ex - Math.cos(a) * size * .9, ty = ey - Math.sin(a) * size * .9, big = size * .85, up = Math.cos(a) >= 0 ? 1 : -1, N = 12, P = [], D = [];
    for (let i = 0; i <= N; i++) { const k = i / N, j = 1 - k; P.push([j * j * sx + 2 * j * k * bx + k * k * tx, j * j * sy + 2 * j * k * by + k * k * ty]); D.push(i ? D[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) : 0); }
    const len = Math.max(8, D[N]), wide = (u) => 5 + (big - 5) * Math.sin(Math.min(1, Math.max(0, u / len - .1) / .7) * Math.PI / 2);
    const at = (d) => { let i = 1; while (i < N && D[i] < d) i++; const [x0, y0] = P[i - 1], [x1, y1] = P[i], n = D[i] - D[i - 1] || 1, k = clamp01((d - D[i - 1]) / n); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, Math.atan2(y1 - y0, x1 - x0)]; };
    for (const [f, k] of [[.55, -1], [.55, 1], [.86, -1], [.86, 1]]) { const [x, y, d] = at(len * f), w = wide(len * f) - 3; thorn(g, x - Math.sin(d) * k * w, y + Math.cos(d) * k * w, d + k * 1.2, size * .9, size * .32); }
    let memo = null; const near = (px, py) => { // how far along the arm (u) and how far off its middle (v, below 0 to the sky)
      if (memo && memo.px === px && memo.py === py) return memo;
      let best = 1e9, u = 0, v = 0; for (let i = 0; i < N; i++) { const [x, y] = P[i], dx = P[i + 1][0] - x, dy = P[i + 1][1] - y, n = D[i + 1] - D[i] || 1, q = Math.max(0, Math.min(n, ((px - x) * dx + (py - y) * dy) / n)), ox = px - x - dx * q / n, oy = py - y - dy * q / n, d = ox * ox + oy * oy; if (d < best) { best = d; u = D[i] + q; v = Math.sqrt(d) * (dx * oy - dy * ox < 0 ? -1 : 1) * up; } }
      return (memo = { px, py, u, v, d: Math.sqrt(best) });
    };
    const xs = P.map((q) => q[0]), ys = P.map((q) => q[1]);
    slab(g, Math.min(...xs) - big - 2, Math.min(...ys) - big - 2, Math.max(...xs) + big + 2, Math.max(...ys) + big + 2, (px, py) => { const q = near(px, py); return q.d <= wide(q.u); }, (px, py) => {
      const { u, v } = near(px, py), w = wide(u), F = FADE[fade(u / len * 1.25, Math.floor(px / 2), Math.floor(py / 2))];
      if (v < -w * .25 && v > -w * .5 && u > len * .35 && ((u - t * 260) % 26 + 26) % 26 < 12) return '#c9b8e8'; // the shine running down it
      return v < -w * .55 ? F[1] : v > w * .45 ? F[3] : F[2];
    });
    hand(g, ex, ey, a, size);
    for (const k of [-.65, 0, .65]) thorn(g, ex + Math.cos(a + k) * size * .85, ey + Math.sin(a + k) * size * .85, a + k, size * .7, size * .22);
  }
  // Zan Giri Mochi on the pirate: dough, donut, rush, and out of it the arm that falls on them
  function zangiri(ctx, p, look, o, fx) {
    const m = p.move, T = p.t - m.wu, X = even(p.x), Y = even(p.y), a = p.face, c = Math.cos(a), s = Math.sin(a), left = c < 0 ? -1 : 1;
    const start = () => { const g = window.PX.pen(ctx), was = g.globalAlpha; if (fx.alpha != null) g.globalAlpha = fx.alpha; return [g, () => { g.flush(); g.globalAlpha = was; }]; };
    const ghost = (g, faint, paint) => { const was = g.globalAlpha; g.globalAlpha = was * faint; paint(); g.globalAlpha = was; };
    const R = window.PX.paint(look, o), whole = fx.alpha == null ? 1 : fx.alpha;
    // the pirate, part gone over to dough: paler as it goes, then see-through
    const dough = (Q, pale, faint) => { if (faint <= .02) return; const tint = pale > .02 ? `rgba(243,232,210,${pale.toFixed(2)})` : fx.tint; if (!window.PX.stand(ctx, Q, X, Y, tint, whole * faint)) { const was = ctx.globalAlpha; ctx.globalAlpha = whole * faint; window.PX.place(ctx, Q, { x: X - 24, y: Y - 61 }); ctx.globalAlpha = was; } };
    // one spin from first to last: it winds up from still and never jumps
    const turn = (p.t < m.wu ? 19 * p.t * p.t / m.wu : 19 * m.wu + 38 * T) * left;
    if (T < 0) { // the body pales and softens, the dough swirls up round it and closes into the donut
      const k = Math.min(1, p.t / m.wu), round = smooth((k - .3) / .7);
      dough(R, smooth(k / .5), 1 - smooth((k - .38) / .35));
      const [g, end] = start();
      const wet = smooth(k / .18) * (1 - smooth((k - .62) / .38));
      if (wet > 0) ghost(g, wet, () => { for (let i = 0; i < 4; i++) { const b = i * 1.57 + turn * .8 + k * 4, far = 18 * (1 - round * .5); liquid(g, X, Y - 20 - 6 * round, X + Math.cos(b) * far, Y - 14 - 12 * k + Math.sin(b) * far * .6, 3 + 10 * Math.sin(Math.min(1, k * 1.2) * Math.PI), p.t + i, p.y - 2); } });
      if (round > 0) ghost(g, smooth(round * 2.2), () => wheel(g, X, even(Y - 20 - 8 * round), 9 + 27 * round + Math.sin(round * Math.PI) * 5, turn));
      if (k > .6) { ghost(g, .55 * smooth((k - .6) / .3), () => { for (let i = 0; i < 2; i++) spark(g, X, Y - 28, i * 3.1 + p.t * 16, 44, Math.floor(p.t * 16) + i); }); if (k > .82) twinkle(g, X + 22, Y - 48, 12); }
      end(); return true;
    }
    if (T < BUZZ.rush) { // the rush: the donut, what is left of where it was, torn air
      const q = BUZZES.find((b) => b.m === m), from = q && q.trail[0], back = from ? Math.min(Math.hypot(q.x - from[0], q.y - from[1]), 90) : 0, [g, end] = start(), going = smooth(T / .12) * (1 - smooth((T - BUZZ.rush + .1) / .1)), hop = Math.abs(Math.sin(T * 24)) * 4 * going;
      if (back > 6) for (const [k, faint] of [[1, .22], [.66, .4], [.33, .62]]) ghost(g, faint * (.3 + .7 * going), () => wheel(g, even(X - c * back * k * (.3 + .7 * going)), even(Y - 28 - s * back * k * (.3 + .7 * going)), 34, turn - k * 1.6));
      wheel(g, X, even(Y - 28 - hop), 36, turn);
      for (let n = 0; n < 3; n++) { const a0 = turn * .7 + n * 2.09; for (let b = 0; b < 1; b += .05) { g.fillStyle = b < .4 ? GLOW[0] : TONE[2]; g.fillRect(even(X + Math.cos(a0 - b * left) * 43), even(Y - 28 - hop + Math.sin(a0 - b * left) * 43), 2, 2); } } // the spin
      ghost(g, going, () => { for (let n = 0; n < 7; n++) { const off = (n - 3) * 11, d = 40 + (n * 29 + Math.floor(p.t * 30) * 17) % 38; for (let k = 0; k < 24 * going; k += 2) { g.fillStyle = k < 10 ? GLOW[0] : TONE[2]; g.fillRect(even(X - c * (d + k) - s * off), even(Y - 28 - s * (d + k) + c * off), 2, 2); } } }); // speed lines
      ghost(g, .55 * going, () => spark(g, even(X - c * 38), even(Y - 28 - s * 38), a + Math.PI + (Math.floor(p.t * 12) % 2 ? .6 : -.6), 36, Math.floor(p.t * 16)));
      end(); return true;
    }
    // out of the donut: the arm goes up and back, hangs, falls
    const C = window.CHUNK, pulled = window.PX.paint(look, { ...o, pull: { L: 1 } }), sh = C && C.last ? C.last.l : pulled.hand.l;
    const sx = X + ((pulled.flip ? 48 - sh[0] : sh[0]) - 24) * pulled.big, sy = Y + (sh[1] - 61) * pulled.big;
    const born = smooth((T - BUZZ.rush) / .12), me = () => dough(pulled, 1 - born, born); // the pirate comes back out of the dough
    const down = [X + c * BUZZ.out, Y + s * BUZZ.out - 12];
    // the swing, in the upright plane of the blow: [time, angle (0 = ahead, a quarter turn = straight up), how long the arm is]. It never stops between them
    const SWING = [[BUZZ.rush, -.5, 16], [.49, 1.15, 50], [.555, 2.25, 78], [.61, 2.0, 96], [.648, .95, 106], [BUZZ.slam, -.25, BUZZ.out]];
    const spot = (t) => {
      let i = 0; while (i < SWING.length - 2 && t > SWING[i + 1][0]) i++;
      const u = clamp01((t - SWING[i][0]) / (SWING[i + 1][0] - SWING[i][0])), P = (n) => SWING[Math.max(0, Math.min(SWING.length - 1, n))];
      const spline = (j) => { const a0 = P(i - 1)[j], a1 = P(i)[j], a2 = P(i + 1)[j], a3 = P(i + 2)[j]; return .5 * (2 * a1 + (a2 - a0) * u + (2 * a0 - 5 * a1 + 4 * a2 - a3) * u * u + (3 * a1 - a0 - 3 * a2 + a3) * u * u * u); };
      const th = spline(1), far = spline(2), x = sx + c * Math.cos(th) * far, y = sy + s * Math.cos(th) * far * .7 - Math.sin(th) * far, k = clamp01((t - .648) / (BUZZ.slam - .648)); // the last bit homes on where it lands
      return [x + (down[0] - x) * k * k, y + (down[1] - y) * k * k];
    };
    // the bulge of the arm: its middle lags behind the fist
    const bend = (t, x, y) => { const [ox, oy] = spot(Math.max(BUZZ.rush, t - .045)); return [2 * (sx + (ox - sx) * .55) - (sx + x) / 2, 2 * (sy + (oy - sy) * .55) - (sy + y) / 2]; };
    const open = clamp01((T - BUZZ.rush) / .1), after = T - BUZZ.slam, soft = smooth((after - .2) / (m.act + m.rec - BUZZ.slam - .2));
    const wob = after < 0 ? 0 : Math.exp(-after * 9), size = after < 0 ? 10 + 12 * open : 22 * (1 + .28 * wob * Math.cos(after * 38)) * (1 - soft * .6);
    const arm = () => {
      const [g, end] = start();
      if (after < 0) {
        // the air it sweeps through, and itself a moment ago
        for (let lag = .006; lag < .085; lag += .004) { if (T - lag < BUZZ.rush) break; const [x, y] = spot(T - lag); g.fillStyle = lag < .03 ? GLOW[0] : '#cdbcf2'; const w = lag < .03 ? 6 : lag < .06 ? 4 : 2; g.fillRect(even(x) - w / 2, even(y) - w / 2, w, w); }
        for (const [lag, faint] of [[.052, .22], [.026, .42]]) if (T - lag > BUZZ.rush) { const [x, y] = spot(T - lag); ghost(g, faint, () => { GHOST = true; buzzArm(g, sx, sy, x, y, size, p.t, ...bend(T - lag, x, y)); GHOST = false; }); }
        const [x, y] = spot(T);
        buzzArm(g, sx, sy, x, y, size, p.t, ...bend(T, x, y));
        ghost(g, .6, () => { for (let i = 0; i < 2; i++) spark(g, even(x + Math.cos(i * 3.1 + Math.floor(p.t * 14)) * size), even(y + Math.sin(i * 3.1 + Math.floor(p.t * 14)) * size), i * 3.1 + Math.floor(p.t * 14), 28, Math.floor(p.t * 14) + i); });
      } else {
        // it lands, bounces, ripples and only then slumps back into dough
        const hop = 22 * Math.exp(-after * 8) * Math.abs(Math.sin(after * 21)), home = smooth((soft - .25) / .75), ex = down[0] + (sx - down[0]) * home, ey = down[1] - hop + (sy - down[1]) * home, ripple = 34 * Math.exp(-after * 7) * Math.cos(after * 30);
        const firm = 1 - smooth((soft - .2) / .45);
        if (soft > .15) ghost(g, smooth((soft - .15) / .2) * (1 - smooth((soft - .85) / .15)), () => liquid(g, sx, sy, ex, ey, size * (1.1 - soft * .5), p.t, p.y - 2));
        if (firm > .02) ghost(g, firm, () => buzzArm(g, sx, sy, ex, ey, size, p.t, (sx + ex) / 2, (sy + ey) / 2 - ripple - 46 * Math.exp(-after * 16) + soft * 30));
      }
      end();
    };
    // the unwinding: the donut spins down into the shoulder, crumbs of it swirl away
    const crumbs = () => { const t = T - BUZZ.rush; if (t > .2) return; const [g, end] = start(), k = smooth(t / .15), wx = X + (sx - X) * k, wy = Y - 28 + (sy - Y + 28) * k;
      if (k < 1) ghost(g, 1 - k, () => wheel(g, even(wx), even(wy), 36 - 26 * k, turn));
      ghost(g, 1 - smooth(t / .2), () => { for (let i = 0; i < 10; i++) { const b = i * .63 + t * 9 * left, far = 34 + t * 120; lump(g, X + Math.cos(b) * far, Y - 28 + Math.sin(b) * far, i % 3 === 0); } }); end(); };
    const behind = s < -.3 || T < .57; // cocked back or thrown to the far side, it is behind the body
    if (behind) { arm(); me(); } else { me(); ON_TOP.push(arm); }
    ON_TOP.push(crumbs);
    return true;
  }
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  // where the fist lands: a flash, a wave over the ground, lumps of the ground thrown up, red Haki
  function bursts(ctx) {
    if (!BUZZES.length) return; const g = window.PX.pen(ctx);
    for (const q of BUZZES) {
      const t = q.t - BUZZ.slam; if (!q.done || t < 0 || t > .5) continue;
      const x = q.ix, y = q.iy - 8, r = 24 + t * 260;
      if (t < .09) for (let n = 0; n < 16; n++) ray(g, x, y, n * .3927, 14, (n % 2 ? 56 : 96) + t * 200);
      for (const [far, late] of [[1, 0], [.62, .05]]) { const rr = 24 + Math.max(0, t - late) * 260 * far; if (t > late && t < .3) for (let b = 0; b < 6.28; b += 2.4 / rr) { if (t > .2 && Math.sin(b * 13) < 0) continue; dot(g, x + Math.cos(b) * rr, y + Math.sin(b) * rr * .52, t < .08 ? GLOW[0] : '#ff5a1a', t < .2); } }
      for (let n = 0; n < 16; n++) { const b = n * .3927 + .2, d = 20 + t * (150 + (n % 3) * 60), h = Math.sin(Math.min(1, t / .5) * Math.PI) * (26 + (n % 4) * 11); lump(g, x + Math.cos(b) * d, y + Math.sin(b) * d * .52 - h, n % 3 === 0); }
      if (t < .26) { const was = g.globalAlpha; g.globalAlpha = was * .75; for (let n = 0; n < 6; n++) { const b = n * 1.05 + Math.floor(t * 20); spark(g, even(x + Math.cos(b) * 30), even(y + Math.sin(b) * 16), b, 40 + (n % 3) * 12, n + Math.floor(t * 20)); } g.globalAlpha = was; }
      if (t < .2) for (let n = 0; n < 5; n++) twinkle(g, x + Math.cos(n * 1.26) * r * .7, y + Math.sin(n * 1.26) * r * .36 - 16, 12);
    }
    g.flush();
  }
  // what is over everybody this frame: body() leaves it here and over() draws them
  const ON_TOP = [];
  const over = (ctx, now, W) => { for (const draw of ON_TOP) draw(); ON_TOP.length = 0; shocks(ctx); bursts(ctx); holes(ctx, W); burialOver(ctx, W); };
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
    if (clip === 'cast:mochiyanagi') return yanagi(ctx, p, look, o, fx);
    if (clip === 'cast:mochizangiri') return zangiri(ctx, p, look, o, fx);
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
      if (thrust && D.liquid) liquid(g, sx, sy, ex, ey, D.size, p.t, p.y - 2); else if (thrust) { stretched(g, sx, sy, ex - Math.cos(a) * D.size, ey - Math.sin(a) * D.size, D.at > .5 ? 7 : 6); hand(g, ex, ey, a, D.size); } else mochiArm(g, sx, sy, ex, ey, bx, by, a, D);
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

  // X: the pirate punches, one arm and the other, at the donuts' pace; back for the finish and everything into it
  const one = { r: [9, 0], l: [1, 4], wide: 5, crouch: 2 }, two = { r: [1, 4], l: [9, 0], wide: 5, crouch: 2 }, cock = { r: [-2, 2], l: [-2, 2], wide: 6, crouch: 3 }, shove = { r: [10, 0], l: [9, 1], wide: 8, crouch: 4 }, stomper = [[0, { r: [3, 6], l: [2, 8] }], [.7, { ...cock, lean: -3 }], [1, { ...cock, lean: -4 }],
    ...Array.from({ length: 10 }, (_, i) => [1.05 + i * .065, { ...(i % 2 ? two : one), lean: i % 2 ? 2 : 4 }]),
    [1.72, { ...cock, lean: -7 }], [1.78, { ...cock, lean: -8 }], [1.87, { ...shove, lean: 8 }], [2.3, { ...shove, lean: 7 }], [3, { r: [3, 6], l: [2, 8] }]];

  // C: low while it softens; out of the donut the arm goes up, then the whole body goes down behind it
  const high = { r: [3, 6], l: [-2, -9], angL: -100, lean: -5, wide: 6, crouch: 2 }, smash = { r: [2, 7], l: [9, 8], angL: 60, lean: 8, wide: 8, crouch: 6 }, buzz = [[0, { r: [3, 6], l: [2, 8] }], [.6, { r: [3, 6], l: [2, 8], crouch: 5, wide: 6 }], [1.42, { r: [3, 6], l: [6, 2], crouch: 4 }], [1.49, { ...high, lean: -3 }], [1.56, { ...high, lean: -7 }], [1.61, { ...high, lean: -2 }], [1.66, smash], [1.74, { ...smash, lean: 9, crouch: 7 }], [1.84, { ...smash, lean: 5, crouch: 4 }], [2.4, { ...smash, lean: 6, crouch: 5 }], [3, { r: [3, 6], l: [2, 8] }]];

  // Z awakened: down low, the palm to the ground, then pushed forward with the flow
  const palm = { r: [6, 9], l: [-3, 5], lean: 5, crouch: 7, wide: 9 }, pour = [[0, { r, l: [2, 8] }], [.65, { r: [2, -6], l: [-3, 4], lean: -4, crouch: 2, wide: 6 }], [1, palm], [1.4, { ...palm, r: [9, 9], lean: 7, crouch: 8 }], [2.4, { ...palm, r: [8, 9] }], [3, { r, l: [2, 8] }]];

  // X awakened: the arms go up as the donuts open, then both are thrown forward and held there
  const call = { r: [3, -9], l: [-4, -8], ang: -95, angL: -85, lean: -4, wide: 6, crouch: 2 }, order = { r: [10, -1], l: [8, 1], lean: 6, wide: 8, crouch: 4 }, summon = [[0, { r, l: [2, 8] }], [.7, call], [1, { ...call, lean: -5 }], [1.4, order], [2.4, { ...order, lean: 5 }], [3, { r, l: [2, 8] }]];

  // C awakened: both arms raised high and held while the island answers, then driven into the ground
  const lifted = { r: [2, -10], l: [-3, -10], ang: -92, angL: -88, lean: -5, wide: 8, crouch: 1 }, driven = { r: [8, 9], l: [3, 9], lean: 8, wide: 10, crouch: 8 }, entomb = [[0, { r, l: [2, 8] }], [.4, lifted], [.85, { ...lifted, lean: -7 }], [1.15, driven], [2.3, { ...driven, lean: 7 }], [3, { r, l: [2, 8] }]];

  K.add({
    id: 'mochi',
    fruit: { name: 'Mochi Mochi no Mi', type: 'Paramecia', rarity: 'epic', color: '#f3e8d2', dark: '#a4642e', role: 'Reach and hold', passive: 'Body reshaping: every 8 s a hole opens where a blow is coming, and that blow does half damage.', desc: 'Your body becomes mochi: it stretches, sticks and sets hard.',
      moves: [K.move('Yaki Mochi', 'Your forearm turns to liquid mochi. Thrown, it sets hard under Haki into one long block with a fist at the end and goes a long way through everybody on the line. The wind-up can be punished.', 'mochiyaki', 260, [.42, .14, .42], 26, 80, 8, { range: YAKI, arc: 18, knock: 110, lunge: 6, x: [YAKI], jetBlow: 1 }),
        K.move('Yanagi Mochi', 'Two donuts of mochi open behind you and your fists, set hard under Haki, punch out of them like a Gatling all over a fan in front of you, then both fists together. Three blows count; the last is the heaviest and knocks ordinary enemies down.', 'mochiyanagi', 90, [.45, 1.2, .35], 32, 16, 12, { knock: 0, jetBlow: 1 }),
        K.move('Zan Giri Mochi', 'Your whole body turns into a mochi donut, spins up and rolls at them. Out of it your forearm comes down huge, spiked and black with Haki, and breaks the ground. It goes through whoever is in the way; the blow from above knocks ordinary enemies down.', 'mochizangiri', 160, [.45, 1.05, .4], 40, 20, 16, { knock: 0, jetBlow: 1 })] },
    gear: wake,
    hud: (p, F, W) => { const max = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < max && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    things: (add, ctx, now, W) => { seaThings(add, ctx, W); ringThings(add, ctx, W); },
    icons: window.PX ? { fruit_mochi: window.PX.ICONS.fruit } : {},
    status: { mochiburied: { hold: true, max: 6 }, mochidown: downed, mochiwrap: { hold: true, max: SEA.run + SEA.hold } }, // flat on their back after the third stomp; strong enemies are never thrown down
    casts: { mochijab: jab, mochihookl: swing('l', 'r', [5, 3], [-5, 6]), mochihookr: swing('r', 'l', [5, 3], [-4, 6]), mochicross: straight, mochidrop: slam, mochiyaki: shot, mochiyanagi: stomper, mochizangiri: buzz, mochinagare: pour, mochiginchaku: summon, mochiburial: entomb },
    zoom, attack, use, cast, tick, world, hit, hurt, pack, body, under, over, reset, leave,
  });
  window.COMBAT.FRUITS.mochi.awake = [nagare, ginchaku, burial];
})();
