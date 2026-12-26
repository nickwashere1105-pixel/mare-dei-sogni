// Mare dei Sogni: Uma Uma no Mi, Model: Bakotsu (Nusjuro's skeleton horse). Everything of this fruit goes in this file (and in files whose names begin with fruit-bakotsu-), through FRUITKIT.add: see docs/fruits/bakotsu.md
// Built one move at a time, each one shown before the next. Done: the basic attacks
'use strict';
(() => {
  const K = window.FRUITKIT, { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, sqrt, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const ev = (v) => round(v / 2) * 2; // the world is drawn on pixels of 2 x 2
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };

  // ================= rules =================
  // bare hands: two hoof blows, a rearing stamp and a hand cut that freezes. With a weapon: the weapon's own blows, trailing cold; every fourth one freezes
  const M1 = [
    { m: .85, wu: .12, act: .1, rec: .17, stam: 10, stag: 12, range: 46, arc: 90, knock: 40, lunge: 9 },
    { m: .85, wu: .12, act: .1, rec: .17, stam: 10, stag: 12, range: 46, arc: 90, knock: 40, lunge: 9 },
    { m: 1.15, wu: .22, act: .12, rec: .28, stam: 13, stag: 30, range: 56, arc: 110, knock: 110, lunge: 12, fx: 'smash' },
    { m: 1.25, wu: .2, act: .12, rec: .36, stam: 15, stag: 22, range: 58, arc: 120, knock: 20, lunge: 14 },
  ];
  const CHILL = 1.3, FREEZE = .9;
  const bare = (kind) => kind === 'unarmed' || kind === 'knuckles';
  function attack(kind, p) {
    if (kind !== 'light' || !bare(p.wb.kind)) return null; // a weapon keeps its own blows
    const n = p.combo % M1.length; return { cast: 'bakom' + (n + 1), mv: { ...M1[n], bk: n + 1 } };
  }
  // a weapon's blow is marked while it is prepared: the move is still the game's own copy
  function veto(kind, mv, p) {
    if (kind === 'light' && !bare(p.wb.kind) && p.claw !== 0) mv.bk = (p.combo % 4) + 1;
    return null;
  }
  function hit(t, mv, ang, dmg, W) {
    if (mv.fruit || mv.type !== 'light' || !mv.bk || W.player.claw === 0) return;
    const b = mv.bk;
    if (b === 4) { W.tone(1500, .22, 'triangle', .07, -900); W.noise(.3, .09, 5200); W.tone(90, .4, 'sine', .13, -30); W.freeze(.11); W.shake(4); }
    else if (b === 3) { W.tone(62, .36, 'sine', .2, -24); W.noise(.3, .15, 420); W.tone(210, .1, 'square', .07, -130); W.freeze(.09); W.shake(7); }
    else { W.tone(b === 1 ? 150 : 176, .11, 'square', .08, -90); W.noise(.08, .09, 900); W.tone(720, .08, 'triangle', .04, -300); W.freeze(.04); W.shake(2); }
    if (MARKS.length < 40) MARKS.push({ t, a: ang, b, t0: performance.now() });
    return b === 4 ? { k: 'bako_freeze', time: FREEZE } : { k: 'bako_chill', time: CHILL };
  }

  // ================= the body: the gestures that call the hooves =================
  const casts = {
    bakom1: [[0, {}], [.5, { r: [-4, 3], l: [5, 4], lean: -3, crouch: 2, wide: 3 }], [1, { r: [-7, 2], l: [6, 3], lean: -5, crouch: 3, wide: 4 }], [1.3, { r: [13, 3], l: [-3, 6], lean: 7, crouch: 2, wide: 6 }], [2.2, { r: [12, 3], l: [-3, 6], lean: 5, crouch: 2, wide: 5 }], [3, {}]],
    bakom2: [[0, {}], [.5, { l: [-4, 3], r: [5, 4], lean: -3, crouch: 2, wide: 3 }], [1, { l: [-7, 2], r: [6, 3], lean: -5, crouch: 3, wide: 4 }], [1.3, { l: [13, 3], r: [-3, 6], lean: 7, crouch: 2, wide: 6 }], [2.2, { l: [12, 3], r: [-3, 6], lean: 5, crouch: 2, wide: 5 }], [3, {}]],
    // up like a rearing horse, then both hands come down
    bakom3: [[0, {}], [.45, { r: [2, -3], l: [1, -2], lean: -3, crouch: 4, wide: 4 }], [1, { r: [3, -10], l: [2, -9], lean: -6, hop: 9, wide: 3 }], [1.3, { r: [8, 10], l: [7, 10], lean: 8, crouch: 6, wide: 6, hop: 0 }], [2.3, { r: [8, 10], l: [7, 10], lean: 7, crouch: 5, wide: 6 }], [3, {}]],
    // the hand, flat as a blade, from behind the far shoulder across everything
    bakom4: [[0, {}], [.55, { r: [-3, -2], l: [5, 5], lean: -2, crouch: 2, wide: 4 }], [1, { r: [-8, -5], l: [6, 4], lean: -5, crouch: 4, wide: 6 }], [1.25, { r: [13, 1], l: [-4, 6], lean: 8, crouch: 4, wide: 8 }], [1.6, { r: [8, 8], l: [-6, 5], lean: 7, crouch: 4, wide: 8 }], [2.4, { r: [7, 9], l: [-5, 5], lean: 5, crouch: 3, wide: 7 }], [3, {}]],
  };

  // ================= pictures =================
  // old bone, outlined in its own dark brown; the flames of the dead; grey-white frost. No blue and no crystals: that is the ice fruit's
  const BONE = { o: '#4a3a4e', d: '#a8998c', m: '#dccfb4', l: '#fff8e6' };
  const FIRE = ['#ffffff', '#e6fff0', '#a4f0cc', '#55c2a4', '#2a7a78'];
  const FROST = ['#ffffff', '#e4eae8', '#b4bfc0', '#7d8a90'];
  const EARTH = ['#e8d3a0', '#b08a58', '#6e5034'];
  const dot = (g, x, y, w, col, h = w) => { g.fillStyle = col; g.fillRect(ev(x), ev(y), w, h); };
  // a disc of whole pixels
  function disc(g, x, y, r, col) { g.fillStyle = col; for (let j = -r; j <= r; j += 2) { const w = sqrt(max(0, r * r - j * j)) + 1; g.fillRect(ev(x - w), ev(y + j), max(2, ev(w * 2)), 2); } }
  // a bar of constant or changing thickness
  function bar(g, x0, y0, x1, y1, r0, r1, col) { const n = max(1, ceil(hypot(x1 - x0, y1 - y0) / 2)); for (let i = 0; i <= n; i++) { const u = i / n; disc(g, x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r0 + (r1 - r0) * u, col); } }
  // one bone: a thin shaft that flares into a double knuckle at each end, with a dark groove along it
  function bone(g, x0, y0, x1, y1, r, pass) {
    const d = max(1, hypot(x1 - x0, y1 - y0)), ux = (x1 - x0) / d, uy = (y1 - y0) / d, nx = -uy * (r + .2), ny = ux * (r + .2), ends = [[x0 + ux * 2, y0 + uy * 2], [x1 - ux * 2, y1 - uy * 2]];
    const knuckles = (grow, col, dx = 0, dy = 0) => { for (const [x, y] of ends) for (const k of [-1, 1]) disc(g, x + nx * k + dx, y + ny * k + dy, r + grow, col); };
    if (pass === 0) { bar(g, x0, y0, x1, y1, r + 2, r + 2, BONE.o); knuckles(2, BONE.o); return; }
    bar(g, x0, y0, x1, y1, r, r, BONE.d); bar(g, x0, y0 - 1, x1, y1 - 1, max(1, r - 1), max(1, r - 1), BONE.m); knuckles(0, BONE.d); knuckles(-1, BONE.m, 0, -1);
    for (let t = d * .28; t < d * .74; t += 2) dot(g, x0 + ux * t, y0 + uy * t + 1, 2, BONE.d);
    for (const [x, y] of ends) { dot(g, x + nx - 2, y + ny - 2, 2, BONE.l); dot(g, x - 1, y - 1, 2, BONE.o); }
  }
  // the hoof: a wedge of dark horn cut flat at the front, pointing along a
  function hoof(g, x, y, a, size) {
    const c = cos(a), s = sin(a), at = (f, u) => [x + c * f - s * u, y + s * f + c * u];
    const wedge = (grow, col) => { for (let f = -grow; f <= size + grow; f += 2) { const h = size * .26 + size * .3 * clamp(f / size, 0, 1) + grow; const [x0, y0] = at(f, -h), [x1, y1] = at(f, h); bar(g, x0, y0, x1, y1, 1, 1, col); } };
    wedge(2, BONE.o); wedge(0, '#6b5866');
    for (let u = -size * .5; u <= size * .5; u += 2) { const [X, Y] = at(size - 2, u); dot(g, X, Y, 2, FIRE[1]); }
    for (let f = 2; f < size - 2; f += 2) { const [X, Y] = at(f, -size * .3); dot(g, X, Y, 2, '#a08c96'); }
  }
  // tongues of ghost flame: born at a place, they lick upward and thin away
  function flames(g, x, y, n, spread, h, now, seed, fade = 1) {
    for (let i = 0; i < n; i++) {
      const q = (now / (240 + 90 * rnd(i + seed)) + rnd(i + seed + 5)) % 1; if (q > fade) continue;
      const X = x + (rnd(i + seed + 2) - .5) * spread + sin(q * 7 + i) * 3, Y = y - q * h * (.6 + .6 * rnd(i + seed + 9)), w = q < .3 ? 6 : q < .65 ? 4 : 2;
      dot(g, X - w / 2, Y, w, FIRE[q < .18 ? 1 : q < .45 ? 2 : q < .72 ? 3 : 4]); if (w > 4) dot(g, X - 1, Y + 1, 2, FIRE[0]);
    }
  }
  // a whole foreleg of bone: shoulder, knee bent upward, shin and hoof. reach 0..1 = from folded to thrust out
  function foreleg(g, x, y, a, reach, len, lift, now, seed, big = 1) {
    const c = cos(a), s = sin(a), tx = x + c * len * reach, ty = y + s * len * reach * .8;
    const L = len * .56, dx = tx - x, dy = ty - y, d = max(1, hypot(dx, dy)), h = sqrt(max(0, L * L - d * d / 4)) * lift;
    let nx = -dy / d, ny = dx / d; if (ny > 0) { nx = -nx; ny = -ny; } if (abs(dx) < 2) { nx = -.9; ny = -.4; }
    const kx = x + dx / 2 + nx * h, ky = y + dy / 2 + ny * h, r = 1, ha = atan2(ty - ky, tx - kx);
    flames(g, x, y + 4, ceil(7 * big), 16 * big, 24 * big, now, seed); flames(g, kx, ky + 2, ceil(6 * big), 12 * big, 20 * big, now, seed + 11);
    const cx = tx - cos(ha) * 6, cy = ty - sin(ha) * 6; // where the short pastern begins
    for (const pass of [0, 1]) { bone(g, x, y, kx, ky, r + (big > 1 ? 2 : 1), pass); bone(g, kx, ky, cx, cy, r + (big > 1 ? 1 : 0), pass); }
    hoof(g, cx + cos(ha) * 4, cy + sin(ha) * 4, ha, ev(10 * big));
    flames(g, tx - cos(ha) * 4, ty - 2, ceil(5 * big), 10 * big, 18 * big, now, seed + 23);
  }
  // the skull of the horse, seen from the side, looking right. . empty, o outline, d shade, m bone, l light, k hole, g ghost light
  const SKULL = [
    '....oo..................',
    '...olmo.oo..............',
    '...omlooldo.............',
    '....ommmmmdoo...........',
    '...ollllmmmmmoo.........',
    '..ollmmmmmmmmmmoo.......',
    '..odddddddmmmmmmmoo.....',
    '.olmkkkkddddmmmmmmmoo...',
    '.olmmkggkkmmmmmmmmmmmo..',
    '.ommmmkkkmmmmmmmmmmkkmo.',
    '.odmmmmmmmmdddmmmmmkkmo.',
    '..oddmmmmddooodddmmmmdo.',
    '..odddmmddo....ooddmddo.',
    '...odddddmo......ooooo..',
    '....ooddmmmoo...........',
    '......oommmmmololololo..',
    '.......ooddmmmmlklklklo.',
    '.........ooddddddddddo..',
    '...........oooooooooo...',
  ];
  const HUE = { o: BONE.o, d: BONE.d, m: BONE.m, l: BONE.l, k: '#241a2c', g: '#c8ffe4' }, SKULLS = new Map();
  function skull(g, x, y, px, flip) {
    const key = px + ':' + flip; let c = SKULLS.get(key);
    if (!c) { c = document.createElement('canvas'); c.width = 24 * px; c.height = SKULL.length * px; const q = c.getContext('2d'); SKULL.forEach((row, j) => [...row].forEach((ch, i) => { if (HUE[ch]) { q.fillStyle = HUE[ch]; q.fillRect((flip ? 23 - i : i) * px, j * px, px, px); } })); SKULLS.set(key, c); }
    g.drawImage(c, ev(x - c.width / 2), ev(y - c.height / 2));
  }
  // a horseshoe of light where a hoof lands: a ring with its back open, leaning with the blow
  function shoe(g, x, y, r, a, col, w = 2) { const n = max(10, round(r)); for (let i = 0; i <= n; i++) { const b = a - 2.25 + i / n * 4.5, u = cos(b - a) * r * .55, v = sin(b - a) * r; dot(g, x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a), w, col); } }
  // splinters thrown from a blow
  function spray(g, x, y, f, n, r0, step, seed, cols, a = 0, fan = PI) { for (let i = 0; i < n; i++) { const b = a + (rnd(i + seed) - .5) * 2 * fan, r = r0 + f * step * (.5 + rnd(i + seed + 7)), w = f < 3 && i % 3 === 0 ? 4 : 2, X = x + cos(b) * r, Y = y + sin(b) * r * .8 + f * f * .3; dot(g, X + 2, Y + 2, w, cols[cols.length - 1]); dot(g, X, Y, w, cols[i % (cols.length - 1)]); } }
  // a ring lying on the ground, broken into arcs
  function flat(g, x, y, r, col, gap, turn) { const n = max(12, round(r * 1.5)); g.fillStyle = col; for (let i = 0; i < n; i++) { if (gap && (i + turn) % gap === 0) continue; const b = i / n * PI * 2; g.fillRect(ev(x + cos(b) * r), ev(y + sin(b) * r * .45), r < 30 ? 2 : 4, 2); } }
  // the ground split, with frost and ghost fire in the splits
  function cracks(g, x, y, k, n, len, seed, hot) {
    for (let i = 0; i < n; i++) { let a = i / n * PI * 2 + rnd(i + seed) * .7, X = x, Y = y; const L = len * (.5 + rnd(i + seed + 3)) * min(1, k * 4);
      for (let d = 0; d < L; d += 2) { if (d % 8 === 0) a += (rnd(d + i * 7 + seed) - .5) * 1.1; X += cos(a) * 2; Y += sin(a); dot(g, X, Y + 2, 2, FROST[1]); dot(g, X, Y, d < L * .5 ? 4 : 2, hot && d < L * .6 ? FIRE[3] : EARTH[2], 2); } }
  }

  // ---------- the blows ----------
  const BLOWS = [], MARKS = [], STEP = 40;
  // one and two: a foreleg of bone bursts out past the striking hand. Eight drawings: out, out, hit, held, held, draws back, fading, gone
  function kick(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 7) return;
    const c = cos(q.a), s = sin(q.a), reach = [.42, .78, 1.06, 1, .98, .72, .45, .2][f], x = q.x - c * 14, y = q.y + 6 - s * 10;
    const tx = x + c * 54, ty = y + s * 43;
    if (f < 3) for (let i = -2; i <= 2; i++) { const off = i * 6, L = 34 - abs(i) * 8 + f * 6; for (let j = 0; j < L; j += 2) dot(g, x + c * (j - 8) - s * off, y + s * (j - 8) + c * off, 2, j > L - 12 ? FIRE[1] : FIRE[3]); }
    if (f < 6) foreleg(g, x, y, q.a, reach, 52, f < 2 ? 1 : .7, now, q.seed, 1);
    else flames(g, x + c * 52 * reach, y + s * 40 * reach, 10, 30, 22, now, q.seed, f === 6 ? .7 : .35);
    if (f >= 2 && f <= 6) { const n = f - 2; shoe(g, tx + c * (12 + n * 4), ty + s * (12 + n * 3), 12 + n * 6, q.a, n < 2 ? FIRE[0] : FIRE[2], n < 2 ? 4 : 2); if (n < 3) shoe(g, tx + c * (6 + n * 3), ty + s * (6 + n * 2), 7 + n * 4, q.a, FIRE[1]); spray(g, tx + c * 14, ty + s * 10, n, 12, 6, 7, q.seed + 3, [FROST[0], FROST[1], BONE.l, FROST[3]], q.a, 1.5); }
  }
  // the neck: a curve of vertebrae, each smaller than the one below, each with its spur
  function neck(g, x0, y0, x1, y1, side) {
    const mx = x0 + side * 20, my = (y0 + y1) / 2 - 6;
    for (let i = 0; i <= 4; i++) { const u = i / 4, v = 1 - u, X = v * v * x0 + 2 * v * u * mx + u * u * x1, Y = v * v * y0 + 2 * v * u * my + u * u * y1, r = 4 - floor(i / 2); bar(g, X, Y, X + side * (r + 6), Y - 4, 3, 1, BONE.o); disc(g, X, Y, r + 2, BONE.o); bar(g, X, Y, X + side * (r + 5), Y - 4, 1, 1, BONE.d); disc(g, X, Y, r, BONE.d); disc(g, X - 1, Y - 1, r - 2, BONE.m); dot(g, X - 2, Y - r + 2, 2, BONE.l); }
  }
  // three: the dead horse rears over the pirate and stamps with both legs. Ten drawings
  function stamp(g, q, now, front) {
    const f = floor((now - q.t0) / STEP); if (f > 13) return;
    const c = cos(q.a), s = sin(q.a), flip = c < -.2, ix = q.px + c * 46, iy = q.py + s * 36;
    if (!front) { // behind the pirate: the head rears up, then drives down
      if (f < 8) { const up = [0, 6, 4, -12, -14, -12, -8, -4][f], fx = [-22, -20, -16, -4, -2, -2, -4, -6][f], x = q.px + (flip ? -fx : fx) + c * 6, y = q.py - 72 - up; flames(g, x - (flip ? -14 : 14), y + 22, 22, 46, 44, now, q.seed + 40, f < 6 ? 1 : .5); if (f < 7 || f % 2) neck(g, q.px + (flip ? 8 : -8), q.py - 24, x + (flip ? 16 : -16), y + 6, flip ? 1 : -1); if (f < 7 || f % 2) skull(g, x, y, 2, flip); }
      if (f >= 2) { cracks(g, ix, iy, (f - 1) / 6, 11, 40, q.seed, f < 8); }
      return;
    }
    for (const side of [-1, 1]) {
      const sx = q.px - s * side * 13 + c * 2, sy = q.py - 36 + c * side * 6, ox = ix - s * side * 14, oy = iy + c * side * 10;
      if (f < 2) { const dx = (flip ? -1 : 1) * (30 + side * 7), dy = -12 + side * 14 - f * 4; foreleg(g, sx + side * 4, sy, atan2(dy / .8, dx), 1, hypot(dx, dy / .8), .9, now, q.seed + side, 1.15); } // pawing the air, one higher than the other
      else if (f < 8) { const a = atan2((oy - sy) / .8, ox - sx), d = hypot(ox - sx, (oy - sy) / .8); foreleg(g, sx, sy, a, f === 2 ? .72 : 1, d, f === 2 ? 1 : .45, now, q.seed + side, 1.15); }
      else flames(g, ox, oy, 14, 26, 36, now, q.seed + side * 7, 1 - (f - 7) / 7);
      if (f >= 3 && f <= 9) { const n = f - 3; flat(g, ox, oy + 2, 8 + n * 4, n < 3 ? FIRE[0] : FIRE[3], n > 2 ? 3 : 0, f); }
    }
    if (f >= 3 && f <= 11) { const n = f - 3; flat(g, ix, iy + 4, 18 + n * 11, n < 2 ? FROST[0] : n < 5 ? FROST[1] : FROST[2], n > 3 ? 3 : 0, f); if (n < 6) flat(g, ix, iy + 4, 10 + n * 9, FIRE[n < 3 ? 2 : 3], 4, f); spray(g, ix, iy - 4, n, 22, 12, 8, q.seed + 8, [BONE.l, FROST[1], EARTH[1], EARTH[2]], -PI / 2, 1.7); }
    if (f >= 3 && f <= 8) for (let i = 0; i < 9; i++) { const u = i / 8 - .5, h = (34 - abs(u) * 40) * (1 - (f - 3) / 6); for (let j = 0; j < h; j += 2) dot(g, ix + u * 56, iy - j, j < h * .4 ? 4 : 2, j < h * .35 ? FIRE[0] : j < h * .7 ? FIRE[2] : FIRE[3]); }
  }
  // the sweep of a cold edge: a crescent from one side to the other, white heart, ghost fire on the outside. u = how far it has gone, w = how thick
  function crescent(g, x, y, a, r, u0, u1, w, now) {
    const n = 34;
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * i / n, b = a - 1.9 + 3.6 * u, th = max(2, w * sin(PI * clamp((i + 2) / (n + 3), 0, 1)) * (.35 + .65 * i / n));
      for (let d = -th; d <= 3; d += 2) { const R = r + d, col = d > 0 ? FIRE[3] : d > -th * .25 ? FIRE[0] : d > -th * .55 ? FIRE[1] : d > -th * .8 ? FIRE[2] : FIRE[3]; dot(g, x + cos(b) * R, y + sin(b) * R * .62, 3, col); }
      if (i % 4 === floor(now / 50) % 4) { const R = r + 8 + rnd(i) * 8; dot(g, x + cos(b) * R, y + sin(b) * R * .62 - rnd(i + 4) * 8, 2, i % 8 < 4 ? FIRE[2] : FROST[1]); }
    }
  }
  // four: the hand cuts, and the cold comes after it. Eight drawings and a lingering line
  function slash(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 12) return;
    const c = cos(q.a), s = sin(q.a), x = q.px + c * 8, y = q.py - 24 + s * 8, flip = c < -.2;
    const mir = (u0, u1, r, w) => crescent(g, x, y, q.a, r, flip ? 1 - u1 : u0, flip ? 1 - u0 : u1, w, now);
    if (f < 6) mir([0, 0, .06, .2, .4, .62][f], [.42, .8, 1, 1, 1, 1][f], [42, 46, 50, 52, 54, 55][f], [12, 20, 18, 12, 8, 4][f]);
    if (f >= 1 && f < 4) mir(.1, f === 1 ? .7 : .95, 32 + f * 3, 4);
    // the line the edge leaves in the air: still for a moment, then it breaks into frost
    if (f >= 3) { const n = 22; for (let i = 0; i <= n; i++) { const b = q.a - 1.7 + 3.4 * i / n, R = 50 + (f - 3) * 1.5, X = x + cos(b) * R, Y = y + sin(b) * R * .62; if (f < 6) { dot(g, X, Y, 2, FROST[0]); continue; } if ((i + f) % 3 === 0 || rnd(i + 2) * 12 < f - 4) continue; dot(g, X, Y + (f - 6) * (1 + rnd(i) * 3), rnd(i + 7) > .6 ? 4 : 2, FROST[1 + i % 3]); } }
    if (f >= 2 && f <= 8) for (let i = 0; i < 5; i++) { const b = q.a - 1.2 + i * .6, R = 58 + (f - 2) * 3; flames(g, x + cos(b) * R, y + sin(b) * R * .62, 3, 10, 22, now, q.seed + i, f < 6 ? 1 : .5); }
  }
  // a weapon keeps its own swing: the cold follows it
  function trailing(g, q, now) {
    const f = floor((now - q.t0) / STEP); if (f > 6) return;
    const c = cos(q.a), s = sin(q.a), x = q.px + c * 10, y = q.py - 24 + s * 8, big = q.b === 4, back = (q.b % 2 === 0) !== (c < -.2), r = (big ? 46 : 36) + f * 2;
    const u0 = [0, .05, .2, .38, .55, .7, .82][f], u1 = [.55, .9, 1, 1, 1, 1, 1][f];
    crescent(g, x, y, q.a, r, back ? 1 - u1 : u0, back ? 1 - u0 : u1, (big ? 13 : 8) * (1 - f / 9), now);
    if (f >= 1) flames(g, x + c * r, y + s * r * .62, big ? 12 : 7, 28, 24, now, q.seed, 1 - f / 8);
  }
  // what a blow leaves on whoever it lands on
  function struck(g, M, now) {
    const f = floor((now - M.t0) / STEP); if (f > 7) return;
    const x = M.t.x, y = M.t.y - 20;
    if (M.b === 4) { // the cut shows a beat after the hand has passed
      if (f < 2) return;
      const n = f - 2, a = -.55, c = cos(a), s = sin(a), L = [34, 46, 46, 40, 30, 18][min(5, n)];
      for (let d = -L; d <= L; d += 2) { const th = max(2, ev((n < 2 ? 8 : 4) * (1 - abs(d) / (L + 2)))); dot(g, x + c * d, y + s * d - th / 2 + 2, 2, FIRE[3], th); if (n < 3) dot(g, x + c * d, y + s * d - th / 2 + 2, 2, FIRE[0], max(2, th - 4)); }
      if (n < 4) spray(g, x, y, n, 14, 8, 8, 5 + floor(M.t0) % 40, [FROST[0], FROST[1], FIRE[2], FROST[3]]);
      return;
    }
    if (f < 3) { const r = [8, 14, 18][f]; for (let i = 0; i < 8; i++) { const b = i / 8 * PI * 2 + .39; for (let d = r * .5; d < r * (i % 2 ? 1 : 1.5); d += 2) dot(g, x + cos(b) * d, y + sin(b) * d, f === 0 ? 4 : 2, f < 2 ? FROST[0] : FROST[2]); } }
  }

  // ---------- frost on the body ----------
  // chilled: grey-white frost creeping up from the feet, a few pale embers. frozen: it covers them, held still, with ghost fire at their feet
  function chilled(g, e, now, m) {
    const k = clamp(m.t / .4, 0, 1), r = e.r || 10, seed = floor(e.r * 7) + 3;
    for (let i = 0; i < 16 * k; i++) { const X = e.x + (rnd(i + seed) - .5) * r * 1.8, Y = e.y - rnd(i + seed + 20) * 26; dot(g, X, Y, i % 3 ? 2 : 4, FROST[i % 3], 2); }
    flames(g, e.x, e.y - 2, 5, r * 2, 20, now, seed, k);
  }
  function frozen(g, e, now, m) {
    const r = e.r || 10, H = 44, u = clamp((FREEZE - m.t) / .18, 0, 1), top = H * u, was = g.globalAlpha;
    // a crust of frost round the feet, and a thin broken rim that climbs over them: they stay easy to see
    for (let j = 0; j < top * .3; j += 2) { const w = (r + 5) * (1 - j / (H * .42)) + rnd(j + floor(e.r)) * 4; dot(g, e.x - w, e.y - j, ev(w * 2) || 2, j % 4 ? FROST[1] : FROST[2], 2); dot(g, e.x - w - 2, e.y - j, 2, FROST[3]); dot(g, e.x + w, e.y - j, 2, FROST[3]); }
    for (let j = ev(H * .3); j < top; j += 2) { const w = r + 1 + rnd(j) * 3; if (rnd(j + 40) < .7) dot(g, e.x - w, e.y - j, 2, FROST[j % 3]); if (rnd(j + 80) < .7) dot(g, e.x + w, e.y - j, 2, FROST[(j + 1) % 3]); }
    for (let i = 0; i < 7; i++) { const X = e.x + (rnd(i + 3) - .5) * r * 1.6, Y = e.y - rnd(i + 17) * top; dot(g, X, Y, 2, FROST[0]); if (floor(now / 90 + i) % 4 === 0) { dot(g, X - 2, Y, 6, FROST[0], 2); dot(g, X, Y - 2, 2, FROST[0], 6); } }
    flat(g, e.x, e.y + 2, r + 8, FROST[1], 3, 0); flames(g, e.x, e.y, 12, r * 2.6, 30, now, floor(e.r) + 9, clamp(m.t / .3, 0, 1));
  }

  // ================= where the hands are, and when a blow lets go =================
  const SEEN = new WeakMap(); // pirate -> the blow last answered
  function body(ctx, p, s, o, fx, clip, now, S, W) {
    const me = p === W.player, on = p.fruit === 'bakotsu' && (me ? p.claw !== 0 : !!p.claws), m = p.move;
    if (!on || p.state !== 'attack' || !m || !(/^cast:bakom/.test(clip || '') || /^light\d/.test(clip || ''))) return false;
    if (p.t < m.wu || p.t > m.wu + m.act + m.rec * .5) return false;
    const last = SEEN.get(p); if (last && last.m === m && p.t >= last.t) { last.t = p.t; return false; }
    SEEN.set(p, { m, t: p.t });
    const weapon = !/^cast:bakom/.test(clip), b = weapon ? (m.bk || ((m.c | 0) % 4) + 1) : +clip.slice(-1);
    const R = window.PX.paint(s, o), H = (window.CHUNK && window.CHUNK.last) || R.hand, f = o.dir === 3 ? -1 : 1, lift = (fx && fx.lift) || 0;
    const at = (h) => [p.x + (h[0] - 24) * S * f, p.y + (h[1] - 61) * S - lift];
    const [hx, hy] = at(b === 2 ? H.l : H.r), q = { b, weapon, x: hx, y: hy, px: p.x, py: p.y, a: p.face, t0: now, seed: floor(now) % 97 };
    BLOWS.push(q);
    if (me) { if (weapon) { W.noise(.12, .035, 4600); W.tone(1250, .1, 'triangle', .02, -700); } else if (b === 3) { W.tone(430, .3, 'sawtooth', .045, 380); W.noise(.3, .06, 2000); } else if (b === 4) { W.noise(.18, .08, 3800); W.tone(900, .2, 'triangle', .05, -600); } else W.noise(.1, .06, 1500); }
    return false;
  }
  function things(add, g, now) {
    for (let i = BLOWS.length - 1; i >= 0; i--) if (now - BLOWS[i].t0 > 600 || now < BLOWS[i].t0) BLOWS.splice(i, 1);
    for (let i = MARKS.length - 1; i >= 0; i--) if (now - MARKS[i].t0 > 320 || now < MARKS[i].t0) MARKS.splice(i, 1);
    for (const q of BLOWS) {
      const over = q.py + (sin(q.a) > -.3 ? 64 : -1);
      if (q.weapon) add(over, () => trailing(g, q, now));
      else if (q.b === 3) { add(q.py - 1, () => stamp(g, q, now, false)); add(over, () => stamp(g, q, now, true)); }
      else if (q.b === 4) add(over, () => slash(g, q, now));
      else add(over, () => kick(g, q, now));
    }
    for (const M of MARKS) add(M.t.y + 66, () => struck(g, M, now));
  }
  const clear = () => { BLOWS.length = 0; MARKS.length = 0; };

  K.add({
    id: 'bakotsu',
    fruit: {
      name: 'Uma Uma no Mi, Model: Bakotsu', type: 'Mythical Zoan', rarity: 'legendary', color: '#e6dcc2', dark: '#4a3a4e', role: 'Speed and a killing cold', off: true,
      moves: [], passive: 'The cold of the dead horse follows your blows, and the fourth one freezes.', desc: 'A pale, ridged fruit as cold as a grave. It smells of old ash.',
    },
    icons: { fruit_bakotsu: ['....ke...', '...k.....', '..ccccc..', '.cc.c.cc.', 'c.cc.cc.c', 'cccccccc.', 'cc.....cc', '.c.....c.', '..ccccc..'] },
    status: { bako_chill: { max: CHILL, draw: chilled }, bako_freeze: { hold: true, max: FREEZE, tint: 'rgba(214,224,226,.55)', draw: frozen } },
    casts, attack, veto, hit, body, things, reset: clear, leave: clear,
    style: 'Grave Hooves',
    _: { BLOWS, MARKS, skull, foreleg },
  });
})();
