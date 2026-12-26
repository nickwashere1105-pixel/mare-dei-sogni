// Mare dei Sogni: the Ito Ito no Mi (String-String). Everything of this fruit goes in this file (and in files whose names begin with fruit-ito-), through FRUITKIT.add: see docs/fruits/ito.md
// Built one move at a time, each one shown to Nick first. So far: the basic attack and Z, Bullet Thread. Original drawings on the player's own pirate.
//
// The basic attack: strings from the fingers, with whatever you hold or nothing. Two slashes, a cross, and the claw of five strings.
// The technique key puts the plain weapon back.
'use strict';
(() => {
  const { PI, sin, cos, atan2, hypot, floor, round, min, max } = Math;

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
  const bullet = window.FRUITKIT.move('Bullet Thread', 'A bullet of wound thread from your fingertip, with whatever you hold. Whoever it hits is yanked to your feet. Captains are dragged only part of the way; the greatest do not move, but lose balance.', 'itobullet', 190, [.3, .18, .34], 20, 50, 6, { parts: 'itobullet', icon: 'ito_bullet', knock: 1 });
  const great = (t) => !!(t.def && (t.def.boss || t.def.figure));
  // the one it goes for: who you are locked on, otherwise the nearest enemy in front; a crate or a barrel only when there is nobody
  const aim = (p, list) => { let best = null, bd = 1e9; for (const t of list) { if (t.alive === false) continue; const dx = t.x - p.x, dy = t.y - p.y, d = hypot(dx, dy); if (d > BULLET.range + t.r) continue; let a = atan2(dy, dx) - p.face; a = atan2(sin(a), cos(a)); if (Math.abs(a) > BULLET.half + atan2(t.r, max(6, d))) continue; const v = t === p.lock ? 0 : d + (t.def ? 0 : 1000); if (v < bd) { bd = v; best = t; } } return best; };
  function use(i, a, W) { const p = W.player; if (i === 0 && !(p.fcd[0] > 0) && W.canAct()) { const t = aim(p, W.targets()); if (t) p.face = atan2(t.y - p.y, t.x - p.x); } return false; }
  function shoot(p, m, dt, W) {
    if (p.t >= m.wu && !m.aimed) { m.aimed = 1; m.at = aim(p, W.targets()); if (m.at) p.face = atan2(m.at.y - p.y, m.at.x - p.x); }
    if (m.done || p.t < m.wu + BULLET.fly) return; m.done = 1; if (m.at && m.at.alive) W.damage(m.at, m, atan2(m.at.y - p.y, m.at.x - p.x));
  }
  // the yank is a status, so that whoever runs the enemies moves them, for a guest too. v = how far (thousands) and which way (degrees)
  function hit(t, m, ang, dmg, W) {
    if (m.parts !== 'itobullet' || !t.def || great(t)) return null;
    const p = W.player, d = max(0, min(BULLET.pull, hypot(t.x - p.x, t.y - p.y) - BULLET.stop)) * (W.strong(t) ? BULLET.strong : 1); if (d < 4) return null;
    return { k: 'ito_yank', time: BULLET.time, v: round(d) * 1000 + (round((ang + PI) * 180 / PI) + 720) % 360 };
  }
  const yank = (W, e, dt, mark) => { const sp = floor(mark.v / 1000) / BULLET.time * min(dt, BULLET.time), a = (mark.v % 1000) * PI / 180; W.walk(e, cos(a) * sp, sin(a) * sp); };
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
    // Bullet Thread: a finger drawn like a gun, held while the thread winds, then the arm jerks back hard to yank
    itobullet: [[0, {}], [.3, { r: [6, -1], ang: -4, angL: 14, l: [1, 5], lean: 0, crouch: 1, wide: 3 }], [.7, { r: [9, -3], ang: -2, angL: 16, l: [4, 1], lean: -2, crouch: 2, wide: 4 }], [1, { r: [10, -3], ang: 0, angL: 18, l: [5, 0], lean: -3, crouch: 3, wide: 5 }],
      [1.45, { r: [13, -2], ang: 0, angL: 18, l: [-3, 4], lean: 3, crouch: 3, wide: 6 }], [2, { r: [13, -2], ang: 0, angL: 18, l: [-4, 4], lean: 3, crouch: 3, wide: 6 }], [2.5, { r: [-6, 2], ang: -160, angL: -142, l: [6, 3], lean: -6, crouch: 4, wide: 7 }], [3, {}]],
  };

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
  // the bullet thread. It winds into a glowing ball at the fingertip, flies as a drill with two threads twisting round it, bursts into rings that bind, then the line snaps taut and drags them in
  function shot(g, q, now, W) {
    const m = q.move, t = q.t, a = q.face, ux = cos(a), uy = sin(a), nx = -uy, ny = ux, hx = q.x + ux * 14, hy = q.y - 19 - (q.z || 0) + uy * 9;
    if (t < m.wu) {
      const k = t / m.wu, i = floor(k * 4), R = [3, 4, 6, 8][i];
      for (let j = 0; j < 4; j++) for (let u = 0; u < 1; u += .06) { const b = u * 5 + j * PI / 2 + k * 9, r = R + (1 - u) * (30 - k * 14); if (u < k * 1.6) dot(g, hx + cos(b) * r, hy + sin(b) * r * .8, u > .7 ? C.white : u > .4 ? C.pale : C.pink); } // threads wound out of the air
      for (let y = -R; y <= R; y += 2) for (let x = -R; x <= R; x += 2) if (x * x + y * y <= R * R) dot(g, hx + x, hy + y, x * x + y * y < R * R * .3 ? C.white : ((x + y + floor(now / 40) * 2) & 4) ? C.pale : C.pink);
      if (i >= 2) star(g, hx, hy, 10 + i * 2); return;
    }
    if (m.seen === undefined) m.seen = m.at !== undefined ? m.at : aim(q, W.enemies());
    const to = m.seen, ex = to ? to.x : q.x + ux * BULLET.range, ey = to ? to.y - 18 - (to.z || 0) : q.y - 19 + uy * BULLET.range, len = hypot(ex - hx, ey - hy) || 1, dx = (ex - hx) / len, dy = (ey - hy) / len, after = t - m.wu;
    if (after < BULLET.fly) { // in flight: a bright drill and two threads twisting round the line
      const head = len * min(1, after / BULLET.fly + .25);
      for (let d = 0; d < head; d += 2) { const w = sin(d * .28 - now / 22) * 6 * min(1, d / 30); dot(g, hx + dx * d - dy * w, hy + dy * d + dx * w, C.pink); dot(g, hx + dx * d + dy * w, hy + dy * d - dx * w, C.rose); dot(g, hx + dx * d, hy + dy * d, C.white, 2, 2); }
      for (let d = 0; d < 26; d += 2) for (let o = -6; o <= 6; o += 2) if (Math.abs(o) <= 6 * (1 - d / 26)) dot(g, hx + dx * (head - d) - dy * o, hy + dy * (head - d) + dx * o, Math.abs(o) < 3 ? C.white : C.pink);
      star(g, hx, hy, 14); return;
    }
    const k = (after - BULLET.fly) / (m.act + m.rec - BULLET.fly), i = min(7, floor(k * 8));
    // the line: taut at first and trembling, then it breaks up
    for (let d = 0; d < len; d += 2) { if (i >= 5 && floor(d / 6) % (i - 3)) continue; const w = i < 4 ? sin(d * .5 + now / 18) * (3 - i * .6) * sin(d / len * PI) : sin(d * .12) * (i - 3) * 3 * sin(d / len * PI); const x = hx + dx * d - dy * w, y = hy + dy * d + dx * w; dot(g, x, y, i >= 6 ? C.rose : C.white); if (i < 3) dot(g, x, y + 2, C.pink); }
    if (!to) return;
    if (i < 2) { // the burst where it lands
      for (let j = 0; j < 10; j++) { const b = j * PI / 5 + .3, r0 = 6 + i * 10, r1 = r0 + (j % 2 ? 14 : 24) - i * 6; line(g, ex + cos(b) * r0, ey + sin(b) * r0 * .8, ex + cos(b) * r1, ey + sin(b) * r1 * .8, j % 2 ? C.pink : C.white); }
      star(g, ex, ey, 16 - i * 4);
    }
    if (i < 6) for (let j = 0; j < 3; j++) { const r = 11 + (i < 2 ? (2 - i) * 7 : 0), yy = ey - 6 + j * 8; for (let b = 0; b < 2 * PI; b += .22) { if (i >= 4 && sin(b * 4 + j) > .2) continue; dot(g, ex + cos(b) * r, yy + sin(b) * r * .34, sin(b) > 0 ? C.white : C.rose); } } // the thread winds round them
    if (i >= 1 && i <= 5) for (let j = 0; j < 7; j++) { const d = 8 + j * 8 + i * 3; dot(g, ex + dx * d * .8 + nx * ((j % 3) - 1) * 7, to.y + dy * d * .6 - (j % 2) * 3, j % 2 ? C.pale : '#c8b890', 4, 2); } // what is torn up as they are dragged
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

  function under(g, now, W) { for (const q of crewOf(W)) if (cutOf(q) >= 0 || shotOf(q)) q.move.jetBlow = 1; } // also for friends, before they are drawn
  function over(g, now, W) {
    for (const q of crewOf(W)) {
      if (shotOf(q)) { shot(g, q, now, W); continue; }
      const n = cutOf(q); if (n < 0) continue; const m = q.move, i = drawing(m, q.t); if (i < 0) continue;
      if (n === 3) claw(g, q, i); else if (n === 2) cross(g, q, i); else slash(g, q, n, i);
      if (q.t >= m.wu + m.act * .4) { if (!m.itoHit) m.itoHit = struck(W, q, n); const k = (q.t - m.wu - m.act * .4) / (m.act * .6 + m.rec); for (const e of m.itoHit) seam(g, e, n, k); }
    }
  }
  // the whistle of the thread, once for each blow, for whoever is near enough to hear it
  function world(W) {
    for (const q of crewOf(W)) {
      if (shotOf(q)) { const m = q.move; if (!m.itoHeard && q.t >= m.wu) { m.itoHeard = 1; if (hypot(q.x - W.player.x, q.y - W.player.y) <= 340) { W.noise(.1, .1, 6000); W.tone(2400, .12, 'sine', .06, -1600); W.tone(160, .2, 'sine', .1, -60); } } if (!m.itoYank && q.t >= m.wu + BULLET.fly + .04) { m.itoYank = 1; if (hypot(q.x - W.player.x, q.y - W.player.y) <= 340) { W.tone(700, .22, 'triangle', .06, 900); W.noise(.18, .08, 900, .02); if (q === W.player) W.shake(3); } } continue; }
      const n = cutOf(q); if (n < 0 || q.move.itoHeard || q.t < q.move.wu) continue; q.move.itoHeard = 1;
      if (hypot(q.x - W.player.x, q.y - W.player.y) > 340) continue;
      W.noise(.07, .07, 5200); W.tone([1500, 1750, 2000, 900][n], n === 3 ? .3 : .12, 'sine', .05, n === 3 ? -500 : -700);
      if (n >= 2) { W.tone(2600, .16, 'triangle', .025, -1400, .02); W.noise(.14, .06, 2600); }
      if (n === 3) { W.noise(.3, .12, 420); W.tone(80, .35, 'sine', .14, -26, .02); if (q === W.player) W.shake(4); }
    }
  }

  window.FRUITKIT.add({
    id: 'ito', style: 'String cuts',
    fruit: { name: 'Ito Ito no Mi', type: 'Paramecia', rarity: 'legendary', color: '#f0609c', dark: '#a8366c', role: 'Precision and combos', passive: 'Strings from your fingers: they cut, pull and bind.', desc: 'A pale fruit wound in fine threads that will not come off. They say whoever eats it can pull anything like a puppet on its strings.', moves: [bullet], off: true }, // off = not found in chests until it is finished
    casts, attack, use, hit, under, over, world, sound: () => true, cast: () => true, run: { 'cast:itobullet': shoot },
    status: { ito_yank: { max: BULLET.time, boss: 1, tick: yank } },
    icons: { ito_bullet: ['......kk.', '.....kwwk', '....kpwwk', '...kpwpk.', '..kp.kk..', '.kp......', 'kp.......', 'p........', '.........'] },
  });
})();
