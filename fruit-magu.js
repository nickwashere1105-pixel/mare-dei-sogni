// Mare dei Sogni: the Magu Magu no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-magu-), through FRUITKIT.add: see docs/fruits/magu.md
// Built one move at a time, each one shown to Nick first. So far: the four hits of M1, the right click, Meigo, Z, Dai Funka (under the earth), X, Inugami Guren, and C, Ryusei Kazan.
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
  const CLIPS = ['magujab', 'maguleft', 'maguupper', 'maguslam', 'magumeigo', 'magufunka', 'maguhound', 'magurain'];
  // C, Ryusei Kazan (Meteor Volcano), as Nick asked for it: a great mass of lava is hurled into the sky and comes back down as a shower of meteors, a giant one last
  const RAIN = { seek: 260, ahead: 130, radius: 110, rise: .5, first: .8, every: .085, count: 22, fall: .46, big: 3.15, bigFall: .7, blast: 34, share: .125, most: 4, final: .5, bigBlast: 105, st: { burn: 14, time: 3 } };
  const SHOWERS = [];
  // X, Inugami Guren (Crimson Hound): the arm becomes a hound of magma that runs them down, clamps its jaws on them, shakes, and goes off
  const HOUND = { seek: 260, ahead: 150, speed: 310, turn: 7, hold: .46, bite: .4, burst: .6, radius: 52, st: { burn: 14, time: 3 } };
  const HOUNDS = [];
  const bitten = { hold: true, max: .55, shape: (e, now) => ({ lift: 6 + (floor(now / 45) % 2) * 4 }) };
  // Z, Dai Funka (Great Eruption), as Nick asked for it: the pirate crouches and touches the earth, it melts, the magma runs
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
      return { cast: 'magumeigo', mv: { ...MEIGO, foe, x: [LUNGE.arm, foe ? foe.x - p.x : cos(p.face) * LUNGE.arm, foe ? foe.y - p.y : sin(p.face) * LUNGE.arm, 0], jetBlow: 1 }, atk: bare ? undefined : max(W.handAtk(1.24), round(p.wb.atk * 1.1)) };
    }
    if (kind !== 'light') return null; // the other blows stay as the weapon has them
    const n = p.combo % 4, bare = p.wb.kind === 'unarmed' || p.wb.kind === 'knuckles', more = bare ? 0 : max(0, p.wb.range - 20), reach = M1[n].range + more;
    const foe = quarry(p, reach, W); if (foe) p.face = atan2(foe.y - p.y, foe.x - p.x);
    // x travels with the pirate, so that a friend draws the arm just as long
    return { cast: CLIPS[n], mv: { ...M1[n], range: reach, x: [foe ? max(24, min(reach, hypot(foe.x - p.x, foe.y - p.y))) : reach - 6], jetBlow: 1 }, atk: bare ? undefined : max(W.handAtk(1.24), round(p.wb.atk * 1.1)) };
  }
  // Z, X and C: turn to the closest of them first
  function use(i, a, W) { const p = W.player; if (i < 3 && !(p.fcd[i] > 0) && W.canAct()) { const foe = quarry(p, [FUNKA.seek, HOUND.seek, RAIN.seek][i], W); if (foe) p.face = atan2(foe.y - p.y, foe.x - p.x); } }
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
  const pack = (p) => (p.maguHole && p.maguHole.t > 0 ? [Math.round(p.maguHole.t * 100) / 100, Math.round(p.maguHole.a * 100) / 100] : 0);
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
  function noise2(x, y) {
    const i = floor(x), j = floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), q = i * 31 + j * 57;
    return (rnd(q) * (1 - u) + rnd(q + 31) * u) * (1 - v) + (rnd(q + 57) * (1 - u) + rnd(q + 88) * u) * v;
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
  // X: the hand is drawn back while it grows into the head of a hound, then thrown, and the arm stays out behind it
  const LEASH = [
    D(.3, -.1, -2, 8, 0, 1, { head: .45 }), D(.6, -.3, -5, 9, 0, .8, { head: .75 }), D(.82, -.4, -6, 9, 0, .6, { head: 1 }), D(1, -.45, -6, 10, 0, .4, { head: 1.15 }),
    D(1.6, .8, 0, 8, 0, .9), D(2.4, .8, 0, 8, 0, .7), D(2.7, .5, 2, 7, 0, .4), D(3.1, .2, 4, 6, 0, .2),
  ];
  // C: both fists full of lava, gathered low, swung up over the head and thrown
  const CAST_UP = [
    D(.3, .3, 8, 7, 0, .9, { two: 1, orb: 6 }), D(.65, .22, -6, 7, -1, .9, { two: 1, orb: 12 }), D(1, .02, -32, 8, -1.5, .6, { two: 1, orb: 19 }), D(1.3, .12, -40, 9, -1.5, 1, { two: 1 }),
    D(2.3, .1, -36, 8, -1.5, .8, { two: 1 }), D(2.6, .2, -18, 7, -1, .5, { two: 1 }), D(2.85, .26, -2, 6, -.4, .35, { two: 1 }), D(3.1, .2, 6, 5, .3, .2),
  ];
  const LIST = { 'cast:magurain': [CAST_UP, 'r'], 'cast:maguhound': [LEASH, 'r'], 'cast:magufunka': [TOUCH, 'r'], 'cast:magumeigo': [HAND, 'r'], 'cast:magujab': [PUNCH, 'r'], 'cast:maguleft': [PUNCH, 'l'], 'cast:maguupper': [UPPER, 'r'], 'cast:maguslam': [SLAM, 'r'] };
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
      if (d.two) { const q = C && C.last ? C.last.l : R.hand.l, [lx, ly] = q ? toScreen(R, q[0], q[1]) : [sx, sy]; arm(ctx, lx, ly, ex - c * 14, ey - s * 8 + 1, a, d.s, t, d.heat); }
      arm(ctx, sx, sy, ex, ey, a, d.s, t, d.heat, d.claw);
      if (d.orb) ball(ctx, ev(p.x + c * d.x * 20), ey - d.orb * .7, d.orb, t, 3, 0, 0, 0, .45);
      if (d.head) hound(ctx, ex + c * 6, ey - 2, face, d.head, .3 + (floor(t * 9) % 2) * .25, t);
      drips(ctx, ex, ey, d.s, t, n);
      if ((hand || clip === 'cast:maguhound' || clip === 'cast:magurain') && u < 1) for (let i = 0; i < 16; i++) { const q = (t * 3 + rnd(i + 2)) % 1, b = rnd(i + 8) * PI * 2, rr = (1 - q) * 40 + 6; ctx.fillStyle = q < .4 ? MAG.red : q < .75 ? MAG.orange : MAG.white; ctx.fillRect(ev(ex + cos(b) * rr), ev(ey + sin(b) * rr * .8), q > .6 ? 4 : 2, q > .6 ? 4 : 2); } // the heat drawn in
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
    if (p.maguCd > 0) p.maguCd -= dt; if (p.maguHole && p.maguHole.t > 0) p.maguHole.t -= dt;
    const m = p.move; if (p.state !== 'attack' || !m || m.clip !== 'cast:magumeigo') return;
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
    if (m.cast === 'maguhound') return loose(c, m, mine_, W);
    if (m.cast === 'magurain') return hurl(c, m, mine_, W);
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
    const near = mine_ || hypot(c.x - W.player.x, c.y - W.player.y) < 420;
    const off = (e) => abs(atan2(sin(atan2(e.y - c.y, e.x - c.x) - c.a), cos(atan2(e.y - c.y, e.x - c.x) - c.a)));
    const reach = W.targets().filter((e) => hypot(e.x - c.x, e.y - c.y) < HOUND.seek + e.r && off(e) < 1.4), foes = reach.filter((e) => e.kind !== 'dummy');
    const lock = mine_ && W.player.lock, e = lock && reach.includes(lock) ? lock : (foes.length ? foes : reach).sort((a, b) => hypot(a.x - c.x, a.y - c.y) + off(a) * 60 - hypot(b.x - c.x, b.y - c.y) - off(b) * 60)[0] || null;
    const x = c.x + cos(c.a) * 26, y = c.y + sin(c.a) * 20;
    HOUNDS.push({ x, y, a: c.a, e, t: 0, far: 0, bite: -1, m, mine: mine_, near, path: [[x, y]], seed: abs(round(c.x * 3 + c.y)) % 97 });
    if (near) { W.noise(.6, .22, 360); W.tone(120, .35, 'sawtooth', .14, -60); W.tone(210, .18, 'square', .09, -120); if (mine_) { W.shake(8); W.freeze(.07); } } // the bark of it
    return true;
  }
  function hounds(W, dt) {
    for (let i = HOUNDS.length - 1; i >= 0; i--) {
      const q = HOUNDS[i]; q.t += dt;
      const gone = () => {
        HOUNDS.splice(i, 1);
        BURSTS.push({ x: q.x, y: q.y - 22, a: q.a, t: 0, kind: 8, seed: q.seed, floor: q.y });
        if (q.near) { W.noise(.9, .27, 280); W.noise(.35, .13, 2600); W.tone(50, .65, 'sine', .25, -28); if (q.mine) { W.shake(12); W.freeze(.11); } }
        if (q.mine) for (const e of W.targets()) if (hypot(e.x - q.x, e.y - q.y) < HOUND.radius + e.r) W.damage(e, { ...q.m, atk: q.m.atk * HOUND.burst, knock: 130, st: HOUND.st }, q.a);
      };
      if (q.bite >= 0) { // jaws shut on them
        if (q.e && q.e.alive) { q.x = q.e.x - cos(q.a) * 26; q.y = q.e.y - sin(q.a) * 18; }
        if ((q.bite += dt) >= HOUND.hold) gone();
        continue;
      }
      if (q.e && q.e.alive) { // it turns after them
        const want = atan2(q.e.y - q.y, q.e.x - q.x), d = atan2(sin(want - q.a), cos(want - q.a)), most = HOUND.turn * dt * (1 + q.t * 2);
        q.a += max(-most, min(most, d));
      }
      const step = HOUND.speed * dt * min(1, .45 + q.t * 3), x = q.x + cos(q.a) * step, y = q.y + sin(q.a) * step;
      if (!W.clear(q.x, q.y, x, y)) { gone(); continue; }
      q.x = x; q.y = y; q.far += step; q.path.push([x, y]); if (q.path.length > 60) q.path.shift();
      if (q.e && q.e.alive && hypot(q.e.x - q.x, q.e.y - q.y) < q.e.r + 28) {
        q.bite = 0;
        if (q.near) { W.noise(.2, .2, 1800); W.tone(95, .25, 'square', .14, -50); if (q.mine) { W.shake(9); W.freeze(.12); } }
        if (q.mine) W.damage(q.e, { ...q.m, atk: q.m.atk * HOUND.bite, knock: 0, st: { k: 'magubite', time: .55 } }, q.a);
        continue;
      }
      if (q.far > (q.e ? HOUND.seek + 80 : HOUND.ahead) || q.t > 1.6) gone();
    }
  }
  // the head of the hound, side on. u = toward the nose, v = up, open = how wide the jaws are (0..1)
  const seg = (u, v, ax, ay, bx, by, r0, r1) => { const dx = bx - ax, dy = by - ay, k = max(0, min(1, ((u - ax) * dx + (v - ay) * dy) / (dx * dx + dy * dy))); return r0 + (r1 - r0) * k - hypot(u - ax - dx * k, v - ay - dy * k); };
  const turned = (x, y, t, hx, hy) => [hx + (x - hx) * cos(t) - (y - hy) * sin(t), hy + (x - hx) * sin(t) + (y - hy) * cos(t)];
  function hound(g, x, y, a, size, open, t) {
    const c = cos(a), s = sin(a), up = c < -.05 ? -1 : 1; // facing left it is mirrored, ears still on top
    const at = (u, v) => [x + c * u * size + s * v * size * up, y + s * u * size - c * v * size * up];
    const hu = 0, hv = -1, top = open * .45, low = -open * .7;
    const inside = (px, py) => {
      const u = ((px - x) * c + (py - y) * s) / size, v = (((px - x) * s - (py - y) * c) * up) / size;
      let d = max(10 - hypot(u + 1, v - 2), seg(u, v, -2, -1, -15, -3, 9, 6)); // skull and neck
      const [a0, b0] = turned(u, v, -top, hu, hv); d = max(d, seg(a0, b0, 2, 4, 21, 4, 6.5, 3.6)); // muzzle
      const [a1, b1] = turned(u, v, -low, hu, hv); d = max(d, seg(a1, b1, 0, -4, 17, -5, 4.5, 2.4)); // lower jaw
      d = max(d, seg(u, v, -3, 8, -15, 19, 4.5, .4), seg(u, v, 3, 9, -3, 21, 4, .4)); // two pointed ears
      d = max(d, seg(u, v, -8, 2, -22, 8, 4, .3), seg(u, v, -9, -5, -23, -8, 4, .3)); // mane flying back
      return d * size + (rnd(floor(px / 4) * 7 + floor(py / 4) * 13 + floor(t * 14)) - .5) * 1.8;
    };
    const R = 34 * size;
    magma(g, [x - R, y - R, x + R, y + R], inside, [-c, -s], t * 3, .45);
    const dot = (u, v, w, h, col) => { const [px, py] = at(u, v); g.fillStyle = col; g.fillRect(ev(px), ev(py), w, h); };
    const tooth = (u, v, len, dir, turn) => { for (let k = 0; k < len; k += 1.5) { const [a0, b0] = turned(u + k * .12, v + dir * k, turn, hu, hv); dot(a0, b0, k < len - 2 ? 4 : 2, 2, k < len - 1.5 ? '#ffffff' : MAG.white); } };
    for (const [u, len] of [[18, 5], [13, 3.5], [9, 2.5]]) { tooth(u, 1, len, -1, top); tooth(u - 2.5, -2, len * .8, 1, low); }
    for (let u = 3; u < 20; u += 1.5) { const [a0, b0] = turned(u, .8, top, hu, hv); dot(a0, b0, 2, 2, MAG.line); const [a1, b1] = turned(u, -2.2, low, hu, hv); dot(a1, b1, 2, 2, MAG.line); }
    dot(3, 7, 6, 4, MAG.line); dot(4, 6.4, 4, 2, '#ffffff'); dot(1, 9, 4, 2, MAG.line); // a hard, white-hot eye under its brow
    const [nx, ny] = turned(23, 5.5, top, hu, hv); dot(nx, ny, 4, 4, MAG.line);
  }
  // the whole beast: its neck winding back the way it came, then the head
  function beast(g, q) {
    const pts = []; let along = 0;
    for (let i = q.path.length - 1; i > 0 && along < 96; i--) { const [ax, ay] = q.path[i], [bx, by] = q.path[i - 1]; pts.push([ax, ay - 22 + sin(along * .11 - q.t * 22) * min(5, along * .12), along]); along += hypot(bx - ax, by - ay); }
    if (pts.length > 2) {
      const xs = pts.map((v) => v[0]), ys = pts.map((v) => v[1]);
      magma(g, [min(...xs) - 20, min(...ys) - 20, max(...xs) + 20, max(...ys) + 20], (px, py) => {
        let d = -9; for (const [x, y, l] of pts) { const r = 13 * (1 - l / 118) - hypot(px - x, py - y); if (r > d) d = r; }
        return d + (rnd(floor(px / 5) * 7 + floor(py / 5) * 13 + floor(q.t * 14)) - .5) * 3;
      }, [-cos(q.a), -sin(q.a)], q.t * 4, .35);
    }
    const bit = q.bite >= 0, shake = bit ? (floor(q.bite * 30) % 2) * 4 - 2 : 0;
    const open = bit ? max(.16, .5 - q.bite * 5) : .55 + .45 * abs(sin(q.t * 13));
    const x = q.x + shake, y = q.y - 22 - (bit ? shake * .5 : abs(sin(q.t * 11)) * 4);
    hound(g, x, y, q.a, 1.85 * min(1, .65 + q.t * 2), open, q.t);
    drips(g, x - cos(q.a) * 10, y, 18, q.t, q.seed);
    if (bit && q.bite < .12) star(g, q.e ? q.e.x : x, y, 36, q.bite);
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
        q.drops.push({ x, y, t: 0, r: 5.5 + rnd(k + q.seed + 5) * 5, seed: (q.seed + k * 11) % 97 });
        if (q.near && k % 3 === 0) W.tone(520 - rnd(k) * 140, .4, 'sawtooth', .025, -380);
      }
      if (!q.big && q.t >= RAIN.big) { q.big = 1; q.drops.push({ x: q.cx, y: q.cy, t: 0, r: 38, seed: q.seed, last: true }); if (q.near) { W.tone(400, .8, 'sawtooth', .07, -340); W.noise(.8, .1, 1200); } }
      for (let j = q.drops.length - 1; j >= 0; j--) {
        const d = q.drops[j]; if ((d.t += dt) < (d.last ? RAIN.bigFall : RAIN.fall)) continue;
        q.drops.splice(j, 1);
        BURSTS.push({ x: d.x, y: d.y, a: -PI / 2, t: 0, kind: d.last ? 10 : 9, seed: d.seed });
        if (q.near) {
          if (d.last) { W.noise(1.4, .34, 220); W.noise(.6, .18, 2600); W.tone(38, 1.2, 'sine', .3, -20); W.tone(90, .5, 'square', .09, -60); if (q.mine) { W.shake(22); W.freeze(.13); } }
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
    const tx = x - dx * long, ty = y - dy * long, pad = r + 8;
    magma(g, [min(x, tx) - pad, min(y, ty) - pad, max(x, tx) + pad, max(y, ty) + pad], (px, py) => {
      let d = r - hypot(px - x, py - y);
      if (long) { const u = (x - px) * dx + (y - py) * dy, v = (py - y) * dx - (px - x) * dy; if (u > 0 && u < long) { const k = u / long; d = max(d, r * .85 * (1 - k) - abs(v + sin(u * .12 - t * 40 + seed) * r * .35 * k) + (rnd(floor(u / 6 - t * 30) * 7 + floor(v / 4) * 13 + seed) - .5) * (3 + k * r * .7)); } }
      return d + (rnd(floor(px / 4) * 3 + floor(py / 4) * 11 + floor(t * 14) + seed) - .5) * 2.4;
    }, long ? [dx, dy] : [0, 1], t * 5 + seed, heat);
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
      const h = 170 * min(1, t / .12) * (1 - max(0, t - .35) / .35), w = 40 * (1 - t / .8);
      if (t < .4) { const R = 30 + t * 210, thin = max(0, t - .1) * 260; magma(g, [B.x - min(R, 150), B.y - min(R, 100) * .8, B.x + min(R, 150), B.y + 14], (px, py) => { if (py > B.y + 10) return -9; const d = hypot(px - B.x, (py - B.y) * 1.5); return min(R - d, d - thin) + (rnd(floor(px / 7) * 5 + floor(py / 7) * 11 + floor(t * 18)) - .5) * 11; }, [0, -1], t * 6, .75 - t); }
      if (h > 8) magma(g, [B.x - w - 16, B.y - h - 16, B.x + w + 16, B.y + 8], (px, py) => { const up = (B.y - py) / h; if (up < -.05 || up > 1.12) return -9; return w * (1.2 - up * .7) + sin(py * .16 + t * 40) * 5 + (rnd(floor(px / 5) * 3 + floor(py / 7) * 7 + floor(t * 20)) - .5) * 7 - abs(px - B.x); }, [0, -1], t * 5, .85);
      for (let i = 0; i < 3; i++) { const u = t - i * .09; if (u > 0 && u < .4) ring(g, B.x, B.y, 20 + u * 380, u < .1 ? MAG.white : u < .2 ? MAG.gold : MAG.red, .45, u > .25 ? 1 : 0); }
    }
    if (t < .22) star(g, B.x, B.y - 20, 130, t);
    blobs(g, B, 46, 320, 260, PI); if (t > .08) blobs(g, { x: B.x, y: B.y, a: B.a, t: t - .08, kind: 2, seed: B.seed + 31 }, 30, 210, 340, PI);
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
    veins(W, dt); hounds(W, dt); showers(W, dt);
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
      if (m.clip === 'cast:magufunka' || m.clip === 'cast:maguhound' || m.clip === 'cast:magurain') continue; // Z, X and C speak for themselves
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
    if (cool < 1) magma(ctx, [B.x - R - 8, B.y - R * .5 - 8, B.x + R + 8, B.y + R * .5 + 8], (x, y) => (1 - hypot((x - B.x) / R, (y - B.y) / (R * .48))) * R * .5 + (rnd(floor(x / 6) * 5 + floor(y / 4) * 11) - .5) * 3.5, [1, 0], t * .4, max(0, .55 - cool));
    ctx.restore();
  }
  function under(ctx) {
    for (const B of BURSTS) {
      if (B.kind === 5) pool(ctx, { x: B.x, y: B.y, t: B.t * .8, seed: B.seed }, .6);
      else if (B.kind === 8) pool(ctx, { x: B.x, y: B.floor, t: B.t, seed: B.seed }, .85);
      else if (B.kind === 9) pool(ctx, { x: B.x, y: B.y, t: B.t + .5, seed: B.seed }, .42);
      else if (B.kind === 10) pool(ctx, { x: B.x, y: B.y, t: B.t * .7, seed: B.seed }, 1.6);
      else if (B.kind === 2) pool(ctx, B); else if (B.kind === 4 && B.t > .05) pool(ctx, { x: B.x + cos(B.a) * 34, y: B.floor + sin(B.a) * 30, t: B.t, seed: B.seed }, .6);
    }
    for (const q of VEINS) { if (q.t < 0) continue; glow(ctx, q); if (q.up >= 0) pool(ctx, { x: q.tx, y: q.ty + 2, t: q.up, seed: q.seed }, .75); }
  }
  // what stands up out of the ground is sorted with the bodies
  function things(add, ctx, now, W) {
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
    for (const q of HOUNDS) beast(ctx, q);
    for (const B of BURSTS) {
      const t = B.t;
      if (t < 0) continue;
      if (B.kind === 3) { swell(ctx, B); continue; }
      if (B.kind === 4) { erupt(ctx, B); continue; }
      if (B.kind >= 9) { crash(ctx, B); continue; }
      if (B.kind === 8) { // the hound goes off
        if (t < .34) { const R = 22 + t * 95, thin = max(0, t - .1) * 150; magma(ctx, [B.x - R - 8, B.y - R - 8, B.x + R + 8, B.y + R + 8], (px, py) => { const d = hypot(px - B.x, py - B.y); return min(R - d, d - thin) + (rnd(floor(px / 6) * 5 + floor(py / 6) * 11 + floor(t * 18)) - .5) * 9; }, [0, -1], t * 6, .75 - t); }
        if (t < .16) star(ctx, B.x, B.y, 70, t);
        if (t < .4) { ring(ctx, B.x, B.floor, 22 + t * 200, t < .12 ? MAG.white : t < .22 ? MAG.gold : MAG.red, .45, t > .2 ? 1 : 0); ring(ctx, B.x, B.floor, 10 + t * 130, t < .25 ? MAG.gold : MAG.orange, .45, 0); }
        blobs(ctx, { x: B.x, y: B.y, a: B.a, seed: B.seed, kind: 8, t: t - .05 }, 32, 260, 190, PI); // a breath later, when they are apart
        for (let i = 0; i < 10; i++) { const k = (t - .15 - i * .02) / .9; if (k <= 0 || k >= 1) continue; const b = rnd(i + B.seed) * PI * 2; smoke(ctx, B.x + cos(b) * 30 * (.5 + k), B.y + sin(b) * 18 - k * 40, 10 * (.5 + k), .42 * (1 - k)); }
        continue;
      }
      if (B.kind === 5) { // the earth melting under the hand
        if (t < .3) { ring(ctx, B.x, B.y, 6 + t * 90, t < .12 ? MAG.gold : MAG.red, .45, t > .18 ? 1 : 0); }
        for (let i = 0; i < 10; i++) { const k = (t * 2.4 + rnd(i + B.seed)) % 1; if (t > 1) break; const bx = B.x + (rnd(i + 3) - .5) * 30, by = B.y + (rnd(i + 9) - .5) * 10; ctx.fillStyle = k < .4 ? MAG.white : k < .7 ? MAG.gold : MAG.red; ctx.fillRect(ev(bx), ev(by - k * 20), k < .3 ? 4 : 2, k < .3 ? 4 : 2); }
        continue;
      }
      if (B.kind === 2) { // the slam: a column of fire, two rings on the ground, a shower of lumps, smoke
        if (t < .5) {
          const h = 90 * min(1, t / .1) * (1 - max(0, t - .2) / .3), w = 20 * (1 - t / .55);
          if (h > 4) magma(ctx, [B.x - w - 14, B.y - h - 14, B.x + w + 14, B.y + 8], (x, y) => { const up = (B.y - y) / h; if (up < -.05 || up > 1.15) return -9; return w * (1.15 - up * .75) + sin(y * .22 + t * 40) * 3 + (rnd(floor(x / 4) * 3 + floor(y / 6) * 7 + floor(t * 20)) - .5) * 4 - abs(x - B.x); }, [0, -1], t * 5, .85);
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
  }

  // ================= the poses under the arm =================
  const r = [0, 1], jab = (arm, other) => { const at = (o, rest) => ({ [arm]: r, [other]: o, ...rest }); return [[0, at([2, 8])], [.7, at([6, 2], { lean: -4, crouch: 2, wide: 4 })], [1, at([5, 2], { lean: -5, crouch: 3, wide: 5 })], [1.3, at([-6, 6], { lean: 6, crouch: 2, wide: 7 })], [2.2, at([-4, 6], { lean: 5, crouch: 1, wide: 6 })], [3, at([2, 8])]]; };
  const upper = [[0, { r, l: [2, 8] }], [.6, { r, l: [6, 3], lean: 0, crouch: 5, wide: 6 }], [1, { r, l: [5, 2], lean: -1, crouch: 7, wide: 7 }], [1.35, { r, l: [-5, 7], lean: 4, wide: 5 }], [2.2, { r, l: [-4, 7], lean: -3, wide: 4 }], [3, { r, l: [2, 8] }]];
  const meigo = [[0, { r, l: [2, 8] }], [.65, { r, l: [8, 2], lean: -6, crouch: 4, wide: 6 }], [1, { r, l: [8, 1], lean: -7, crouch: 5, wide: 7 }], [1.3, { r, l: [-7, 6], lean: 10, crouch: 4, wide: 9 }], [2.45, { r, l: [-7, 6], lean: 9, crouch: 4, wide: 9 }], [3, { r, l: [2, 8] }]];
  const funka = [[0, { r, l: [2, 8] }], [.6, { r, l: [4, 4], lean: 4, crouch: 6, wide: 8 }], [1, { r, l: [-6, 5], lean: 9, crouch: 11, wide: 11 }], [2.4, { r, l: [-7, 4], lean: 9, crouch: 11, wide: 11 }], [3, { r, l: [2, 8] }]];
  const leash = [[0, { r, l: [2, 8] }], [.6, { r, l: [8, 1], lean: -7, crouch: 4, wide: 7 }], [1, { r, l: [8, 0], lean: -9, crouch: 5, wide: 8 }], [1.25, { r, l: [-8, 6], lean: 10, crouch: 4, wide: 9 }], [2.4, { r, l: [-7, 6], lean: 8, crouch: 3, wide: 8 }], [3, { r, l: [2, 8] }]];
  const volley = [[0, { r, l: [2, 8] }], [.6, { r, l: r, crouch: 9, wide: 10, lean: 3 }], [1, { r, l: r, crouch: 6, wide: 9, lean: -4 }], [1.3, { r, l: r, lean: -8, wide: 7 }], [2.5, { r, l: r, lean: -7, wide: 7 }], [3, { r, l: [2, 8] }]];
  const slam = [[0, { r, l: [2, 8] }], [.6, { r, l: [7, 1], lean: -5, crouch: 1, wide: 5 }], [.86, { r, l: [8, 0], lean: -7, wide: 6 }], [1.4, { r, l: [-6, 6], lean: 9, crouch: 7, wide: 8 }], [2.3, { r, l: [-5, 6], lean: 7, crouch: 5, wide: 7 }], [3, { r, l: [2, 8] }]];

  K.add({
    id: 'magu',
    fruit: { name: 'Magu Magu no Mi', type: 'Logia', rarity: 'epic', color: '#ff7a16', dark: '#7a1608', role: 'Heavy damage and burns', passive: 'Magma body: every 10 seconds an ordinary enemy’s blow goes through you. Whoever hits you from close up catches fire.', desc: 'Your body becomes magma: slow, very hot, and everything it touches burns.', off: true,
      moves: [K.move('Dai Funka', 'You touch the earth and it melts. The magma runs under the ground after the three closest enemies and punches up from below them. Slow to wind up.', 'magufunka', 260, [.45, .5, .35], 26, 80, 8, { knock: 0, jetBlow: 1 }),
        K.move('Inugami Guren', 'Your arm becomes a hound of magma. It runs them down, clamps its jaws on them, shakes them and goes off.', 'maguhound', 280, [.45, .2, .45], 32, 100, 13, { knock: 0, jetBlow: 1 }),
        K.move('Ryusei Kazan', 'You hurl a mass of lava into the sky and it comes back down as a shower of meteors over a wide ring, a giant one last.', 'magurain', 500, [.62, .25, .6], 44, 120, 22, { knock: 0, jetBlow: 1 })] },
    status: { magutoss: tossed, magubite: bitten },
    icons: window.PX ? { fruit_magu: window.PX.ICONS.fruit } : {},
    casts: { magujab: jab('r', 'l'), maguleft: jab('l', 'r'), maguupper: upper, maguslam: slam, magumeigo: meigo, magufunka: funka, maguhound: leash, magurain: volley },
    attack, use, cast, sound: () => true, hit, hurt, pack, tick, world, body, under, things, over,
    reset: (p) => { PEND.length = 0; SINGE.length = 0; if (p) { p.maguCd = 0; p.maguHole = null; } }, leave: () => { PEND.length = 0; BURSTS.length = 0; VEINS.length = 0; HOUNDS.length = 0; SHOWERS.length = 0; SINGE.length = 0; },
  });
})();
