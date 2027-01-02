// Mare dei Sogni — what the air and the ground do around King Kong Gun, the third move of Gear 4 Bounceman. Only pictures: the arm and the poses are in kong.js (it is Kong Gun with a bigger forearm), the numbers in combat-data.js.
// charge() while the arm fills up · flight() while the fist is on its way · blast() when it lands (an EFX of game.js), with two still pictures in black and crimson first · trench() the furrow it leaves in the ground.
// haoshoku() at the end is the Haki of the Supreme King let go with the Haki key: same crimson, same lightning.
// Everything stands on big pixels: one cell = 2x2.
'use strict';
window.KINGGUN = (() => {
  const { sin, cos, PI, floor, min, max, round, hypot, abs, sqrt } = Math, TAU = PI * 2, INK = '#10060a', DEEP = '#5e0a1c', RED = '#c01c3c', HOT = '#ff4a66', PALE = '#ffb8c4', WHITE = '#ffffff';
  const clamp = (v, a, b) => max(a, min(b, v)), even = (v) => round(v / 2) * 2, rnd = (i) => { const q = sin((i + 1) * 57.31) * 43758.5; return q - floor(q); }, out = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3;
  const dot = (g, x, y, c, w = 2, h = w) => { g.fillStyle = c; g.fillRect(even(x), even(y), w, h); };
  // a straight stroke of cells, w cells wide, thinner toward its end
  function stroke(g, x, y, a, l, w, c) { const n = max(1, round(l / 2)); for (let i = 0; i < n; i++) { const s = max(2, even(w * (1 - i / n))); dot(g, x + cos(a) * i * 2 - s / 2, y + sin(a) * i * 2 - s / 2, c, s); } }
  // an ellipse of cells on the ground
  function hoop(g, x, y, rx, ry, w, c) { const n = max(10, round(rx * 2.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU; dot(g, x + cos(a) * rx - w / 2, y + sin(a) * ry - w / 2, c, w); } }
  // lightning: a broken road, dark outside, white in the heart. C = its three colours (Haki: black, crimson, white)
  function bolt(g, x, y, a, l, seed, w = 6, C = [INK, RED, WHITE]) { const P = [[x, y]]; let b = a; for (let d = 0, i = 0; d < l; d += 9, i++) { b = a + (rnd(seed + i * 3.7) - .5) * 2; const q = P[P.length - 1]; P.push([q[0] + cos(b) * 9, q[1] + sin(b) * 9]); } for (const [s, c] of [[w, C[0]], [w - 2, C[1]], [2, C[2]]]) { if (s < 2) continue; for (let i = 1; i < P.length; i++) for (let k = 0; k < 5; k++) { const u = k / 5; dot(g, P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u - s / 2, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u - s / 2, c, s); } } }
  // a star of flat colours, one inside the other. long = how much further it reaches toward a
  function star(g, x, y, r, a, turn, long, tones, points = 17) { const reach = r * (1 + long) * 1.25; JETBODY.hard(g, x, y, reach, (q) => tones.forEach(([f, c]) => { q.fillStyle = c; q.beginPath(); for (let i = 0; i < points * 2; i++) { const b = i * PI / points + turn, t = 1 + long * max(0, cos(b - a)) ** 3, l = r * f * t * (i % 2 ? .52 : .82 + .3 * rnd(i + turn * 10)); q[i ? 'lineTo' : 'moveTo'](x + cos(b) * l, y + sin(b) * l * .9); } q.fill(); })); }

  // ----- the arm fills up. u = 0-1 of the wind-up, hx, hy = the fist, front = over the body or behind it -----
  function charge(g, x, y, hx, hy, u, now, front) {
    const fill = .58, f = clamp(u / fill, 0, 1), late = clamp((u - .6) / .4, 0, 1), beat = (f * 4) % 1;
    if (!front) { // the ground: every breath pulls a ring in, the earth breaks under his feet, stones come off it
      if (f < 1) for (const k of [beat, beat - .34]) if (k > 0) hoop(g, x, y, 96 * (1 - k) + 22, (96 * (1 - k) + 22) * .36, k > .6 ? 4 : 2, k > .5 ? WHITE : PALE);
      if (u > .3) { const l = clamp((u - .3) / .5, 0, 1); for (let i = 0; i < 9; i++) { const a = i * .698 + .2; let px = x + cos(a) * 14, py = y + sin(a) * 6, b = a; for (let j = 0; j < (8 + rnd(i) * 14) * l; j++) { b = a + (rnd(i * 9 + (j >> 2)) - .5) * 1.5; px += cos(b) * 3; py += sin(b) * 1.5; dot(g, px, py, j < 5 ? '#2a1c14' : '#4a3826', j < 5 ? 4 : 2, 2); } } }
      for (let i = 0; i < 16; i++) { const go = (u - .38 - rnd(i) * .25) * 2.2; if (go <= 0) continue; const s = 2 + 2 * floor(rnd(i + 40) * 3), px = x + (rnd(i + 9) - .5) * 150, py = y + (rnd(i + 70) - .5) * 34 - out(go) * (26 + 44 * rnd(i + 5)) - sin(now / 110 + i) * 2; dot(g, px - 2, py - 2, INK, s + 4); dot(g, px, py, '#6e5a44', s); dot(g, px, py, '#a8906c', s, 2); }
      return; }
    // the air: long streaks that turn as they fall into the fist, whiter and faster the closer it is to going off
    for (let i = 0; i < 22; i++) { const k = (now / (late ? 230 : 380) + rnd(i)) % 1, a = i * 2.399 + k * 1.3, r = 34 + (1 - k) * 92, l = 8 + 16 * k; if (f < .05) break; for (let j = 0; j < l; j += 2) { const b = a - j * .012, q = r + j; dot(g, hx + cos(b) * q, hy + sin(b) * q * .86, i % 3 ? WHITE : HOT, j < 6 && k > .4 ? 4 : 2, 2); } }
    if (late > 0) { const tick = floor(now / 60); for (let i = 0; i < 2 + round(4 * late); i++) { const s = tick * 7 + i * 13, a = rnd(s) * TAU; bolt(g, hx + cos(a) * 26, hy + sin(a) * 26, a + (rnd(s + 2) - .5), 26 + 40 * late * rnd(s + 1), s, i % 2 ? 4 : 6); } }
    if (late > .45) for (let i = 0; i < 2; i++) { const k = ((late - .45) / .55 * 2.5 + i * .5) % 1; if (k > .7) continue; JETBODY.hard(g, hx, hy, 100, (q) => { q.lineWidth = 6 * k + 1; q.strokeStyle = i ? HOT : WHITE; q.beginPath(); q.arc(hx, hy, 84 * (1 - k) + 8, 0, TAU); q.stroke(); }); } // the last moment: everything closes on the fist
  }

  // ----- the fist is on its way. x, y = the shoulder, d = how far it is: rings of broken air stay behind it, on the road -----
  function flight(g, x, y, a, d, n) {
    const c = cos(a), s = sin(a); for (let i = 1; i < 5; i++) { const at = 64 + i * 22; if (d < at) break; const age = (d - at) / 90, r = n * (.42 + .4 * out(age)), w = max(2, 7 - age * 5); JETBODY.hard(g, x + c * at, y + s * at, n * 1.2, (q) => { q.save(); q.translate(x + c * at, y + s * at); q.rotate(a); for (const [k, col] of [[w + 4, INK], [w, i % 2 ? WHITE : HOT]]) { q.lineWidth = k; q.strokeStyle = col; q.beginPath(); q.ellipse(0, 0, r * .3, r, 0, 0, TAU); q.stroke(); } q.restore(); }); }
    for (let i = 0; i < 15; i++) { const v = (i - 7) * n * .085, l = 26 + rnd(i + floor(performance.now() / 40)) * 60; stroke(g, x + c * (d - 14) - s * v, y + s * (d - 14) + c * v, a + PI, min(d + 26, l), i % 4 ? 2 : 4, i % 3 === 0 ? WHITE : i % 3 === 1 ? HOT : DEEP); }
  }

  // ----- it lands. q = { x, y, a, t, dur } in the middle of the blow. -----
  const STILL = 75; // milliseconds of each of the two still pictures
  function stills(g, q, C = ['#ffe4e6', '#ff4a5c', RED]) {
    const age = performance.now() - q.t0, n = age < STILL ? 0 : age < STILL * 2 ? 1 : -1; if (n < 0 || !q.still) return; const cv = g.canvas, m = g.getTransform(), px = q.x + m.e, py = q.y + m.f; if (px < -60 || py < -60 || px > cv.width + 60 || py > cv.height + 60) return;
    const z = n ? 1.04 : 1.1; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.imageSmoothingEnabled = false; g.filter = n ? 'grayscale(1) contrast(3.4)' : 'grayscale(1) contrast(4) invert(1)'; g.drawImage(cv, px - px * z, py - py * z, cv.width * z, cv.height * z); g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = n ? C[1] : C[0]; g.fillRect(0, 0, cv.width, cv.height); g.restore();
    for (let i = 0; i < 60; i++) { const b = i * TAU / 60 + rnd(i + n * 50) * .1, from = 96 + rnd(i * 3 + n) * 90, w = 4 + rnd(i) * 6; for (let d = from; d < 460; d += 4) { const s = even(min(12, 2 + (d - from) / 90 * w)); dot(g, q.x + cos(q.a) * 30 + cos(b) * d, q.y + sin(q.a) * 30 + sin(b) * d, n ? (i % 3 ? INK : WHITE) : i % 3 ? INK : C[2], s); } }
  }
  const TONES = [[1.14, INK], [1, DEEP], [.86, RED], [.66, HOT], [.46, WHITE]];
  function blast(g, q) {
    g.globalAlpha = 1; stills(g, q); const t = q.t, { x, y, a } = q, c = cos(a), s = sin(a);
    // the ring on the ground, twice
    for (const [d, r1] of [[0, 150], [.1, 108]]) { const k = (t - d) / .5; if (k > .06 && k < 1) { const r = r1 * out(k), w = k < .4 ? 6 : k < .7 ? 4 : 2; hoop(g, x, y + 22, r + 2, r * .42 + 2, w + 2, INK); hoop(g, x, y + 22, r, r * .42, w, d ? HOT : WHITE); } }
    // the pressure goes on through whoever was hit: walls of air, one after the other, wider and wider
    for (let i = 0; i < 5; i++) { const k = (t - .04 - i * .06) / .5; if (k <= 0 || k >= 1) continue; const e = out(k), d = 20 + (150 - i * 14) * e, r = 24 + (66 - i * 7) * e, w = max(2, 11 * (1 - k)), X = x + c * d, Y = y + s * d; JETBODY.hard(g, X, Y, r + 18, (p) => { p.save(); p.translate(X, Y); p.rotate(a); for (const [v, col] of [[w + 4, INK], [w, i % 2 ? HOT : WHITE]]) { p.lineWidth = v; p.strokeStyle = col; p.beginPath(); p.ellipse(0, 0, r * .34, r, 0, -PI * .62, PI * .62); p.stroke(); } p.restore(); }); }
    // the blow itself: seven drawings of a star that bursts forward and closes
    const still = q.still && performance.now() - q.t0 < STILL * 2, n = floor(t / .05), fx = x + c * 46, fy = y + s * 46; // in front of the knuckles, so the fist is always seen
    if (still) star(g, fx, fy, 46, a, .4, 1.1, TONES.slice(1)); else if (n < 7) star(g, fx, fy, 104 * [.7, 1.12, 1.2, 1.04, .8, .52, .28][n], a, n * .21, .8, n < 5 ? TONES : TONES.slice(2));
    // smaller ones run along the road
    for (let i = 0; i < 4; i++) { const k = floor((t - .16 - i * .075) / .05); if (k < 0 || k > 4) continue; const d = 62 + i * 34, v = (i % 2 ? 1 : -1) * 16; star(g, x + c * d - s * v, y + s * d + c * v, [22, 38, 34, 24, 12][k], a, i + k * .3, .3, TONES.slice(k > 2 ? 1 : 0), 10); }
    // strokes that fly out, long in the direction of the blow
    if (t < .5) for (let i = 0; i < 46; i++) { const b = a + (rnd(i) - .5) * (i < 26 ? 1.3 : TAU), e = out(t / .5), l0 = 60 + e * (i < 26 ? 210 : 120) * (.6 + .6 * rnd(i + 8)), l = (18 + 40 * rnd(i + 3)) * (1 - t * 2); stroke(g, x + cos(b) * l0, y + sin(b) * l0 * .9, b, l, i % 4 ? 4 : 6, i % 3 === 0 ? INK : i % 3 === 1 ? WHITE : HOT); }
    // Haki keeps crackling where it hit
    if (t > .1 && t < .95) { const w = floor(t / .055), k = 1 - (t - .1) / .85; for (let i = 0; i < round(8 * k); i++) { const v = w * 11 + i * 17, b = rnd(v) * TAU, r = 20 + 60 * rnd(v + 1); bolt(g, x + cos(b) * r + c * 30, y + sin(b) * r * .7 + s * 30, b, 24 + 52 * k * rnd(v + 2), v, i % 2 ? 4 : 6); } }
  }
  // the furrow in the ground: z = { x, y, a, t, dur }
  function trench(g, z) { const k = out(z.t / .22), end = clamp((z.dur - z.t) / .6, 0, 1), L = 170 * k, c = cos(z.a), s = sin(z.a); g.globalAlpha = end; for (const [grow, col] of [[4, '#6e5a3a'], [0, '#3c3020'], [-6, '#241a12']]) for (let d = -14; d < L; d += 2) { const w = (17 * (1 - d / 190) + 5 * sin(d * .31) * rnd(floor(d / 10))) + grow; if (w < 2) continue; const X = z.x + c * d, Y = z.y + s * d * .9; g.fillStyle = col; g.fillRect(even(X - (abs(s) > .7 ? w : 2)), even(Y - (abs(s) > .7 ? 1 : w * .5)), abs(s) > .7 ? even(w * 2) : 4, abs(s) > .7 ? 2 : even(w)); }
    for (let i = 0; i < 14; i++) { const d = 10 + i * 12, v = i % 2 ? 1 : -1; if (d > L) break; let X = z.x + c * d - s * v * 9, Y = z.y + s * d * .9 + c * v * 7, b = z.a + v * (.8 + rnd(i) * .6); for (let j = 0; j < 6 + 9 * rnd(i + 4); j++) { X += cos(b) * 3; Y += sin(b) * 2; b += (rnd(i * 7 + j) - .5) * .9; dot(g, X, Y, '#3c3020', j < 4 ? 4 : 2, 2); } } }
  // real lightning: a path halved again and again, each half pushed aside, that forks and thins out toward its tips. Returns the strokes [points, width]
  function arc(x0, y0, x1, y1, w, seed, forks = 2, out_ = []) {
    let P = [[x0, y0], [x1, y1]]; const len = hypot(x1 - x0, y1 - y0);
    for (let d = 0, push = len * .2; d < 5; d++, push *= .55) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], l = hypot(bx - ax, by - ay) || 1, o = (rnd(seed + d * 41 + i * 7.3) - .5) * 2 * push; Q.push([(ax + bx) / 2 - (by - ay) / l * o, (ay + by) / 2 + (bx - ax) / l * o], P[i]); } P = Q; }
    out_.push([P, w]);
    for (let i = 0; i < forks; i++) { const at = 5 + floor(rnd(seed + i * 13 + 3) * 20), [px, py] = P[at], a = Math.atan2(y1 - y0, x1 - x0) + (rnd(seed + i * 17) < .5 ? -1 : 1) * (.45 + .6 * rnd(seed + i * 19)), l = len * (1 - at / P.length) * (.35 + .3 * rnd(seed + i * 23)); arc(px, py, px + cos(a) * l, py + sin(a) * l, w * .55, seed + 101 * (i + 1), forks - 1, out_); }
    return out_;
  }
  // all the rims first, then all the hearts, so a fork grows out of its trunk without a seam. C = [outer, rim, heart]
  function strike(g, S, C) {
    for (const [grow, c] of [[4, C[0]], [2, C[1]], [0, C[2]]]) for (const [P, w] of S) for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], s = max(2, even(w * (1 - .8 * i / P.length))) + grow, n = max(1, floor(max(abs(bx - ax), abs(by - ay)) / 2)); for (let k = 0; k < n; k++) dot(g, ax + (bx - ax) * k / n - s / 2, ay + (by - ay) * k / n - s / 2, c, s); }
  }
  // ----- the Haki of the Supreme King let go (the key of Haki): a dome of will with black lightning. q = { x, y = the feet, r = the reach of the blow, t, dur }.
  // A true circle, drawn a quarter wider than the reach of the blow (Nick asked for it bigger): the reach itself is game.js's. No fill: who stands inside stays in sight
  function haoshoku(g, q) {
    const { x, y, t } = q, k = out(t / .12), die = clamp((t - .75) / (q.dur - .75), 0, 1), R = q.r * 1.25 * k, tick = floor(t / .07); if (R < 4 || die >= 1) return;
    g.globalAlpha = .5 * (1 - clamp((t - .5) / .6, 0, 1)); if (g.globalAlpha > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0c0210'; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); } g.globalAlpha = 1; // the world goes dark under him
    // cracks in the ground, running out from his feet
    for (let i = 0; i < 10; i++) { let px = x + cos(i * .63) * 10, py = y + sin(i * .63) * 10, b = i * .63; for (let j = 0, n = R * (.14 + .18 * rnd(i)) * (1 - die); j < n; j++) { b = i * .63 + (rnd(i * 31 + (j >> 2)) - .5) * 1.6; px += cos(b) * 3; py += sin(b) * 3; dot(g, px, py, '#24140f', j < n * .4 ? 4 : 2, 2); } }
    // the body of the dome: rows of cells that thin out toward the middle, so it reads round and nobody inside is hidden
    if (k > .3) for (let j = -even(R); j <= R; j += 4) { const v = j / R, half = R * sqrt(max(0, 1 - v * v)); for (let i = -even(half); i <= half; i += 4) { const e = hypot(i / R, v), deep = v < 0 ? .7 : .84; if (e < deep || e > .96) continue; const odd = ((i + j) / 4) & 1; if (e < (deep + .96) / 2 && (odd || ((i / 4) & 1)) || odd && die > .2 || rnd(floor((i + 400) / 24) * 37 + floor((j + 400) / 24)) < die * 1.3) continue; dot(g, x + i, y + j, e > .9 ? RED : DEEP); } }
    for (const [lon, tone] of [[-.85, RED], [.25, DEEP], [.95, DEEP]]) for (let i = 0; i < R * .9; i++) { const lat = i / (R * .9) * PI / 2; if (((i + tick * 2) % 9) > 5 || rnd(i >> 3) < die * 1.4) continue; dot(g, x + R * sin(lon) * cos(lat), y - R * sin(lat) + R * .34 * cos(lon) * cos(lat), tone, 4, 2); }
    // the skin, drawn cell by cell: thick at the sides and on top, thin where it meets the ground in front. At the end it breaks into pieces that thin out
    const N = max(24, round(R * 3.4));
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU, up = sin(a) < 0, c = cos(a), s = sin(a), piece = floor(i / N * 22); if (rnd(piece + 7) < die * 1.15 - .1) continue;
      const w = even((up ? 16 : 9) * (1 - die * .8) * (.75 + .5 * rnd(i >> 3) + (t < .14 ? .8 : 0))), push = 1 + die * .1 * rnd(piece);
      for (const [d, col, sz] of [[0, INK, 6], [4, DEEP, 6], [8, RED, 4], [12, HOT, 2], [16, DEEP, 2]]) { if (d > w) break; if (d >= 12 && (i + tick) % 3) continue; dot(g, x + c * (R * push - d) - sz / 2, y + s * (R * push - d) - sz / 2, col, sz); }
      if (up && a > PI * 1.08 && a < PI * 1.42 && (i + tick) % 4) dot(g, x + c * (R * push - 5), y + s * (R * push - 5), PALE); // the light from the upper left
    }
    // pressure running from him to the skin
    for (let i = 0; i < 26; i++) { const a = rnd(i + tick * 3) * TAU, from = .45 + .35 * rnd(i + tick), l = R * .16 * (1 - die); stroke(g, x + cos(a) * R * from, y + sin(a) * R * from, a, l, i % 3 ? 2 : 4, i % 4 ? DEEP : HOT); }
    // black lightning with a red rim (one in three white-hot): from him to the skin, crawling over it, and jumping off it. A new one every 70 ms
    if (t < 1.05) { const fade = 1 - die * .5, at = (a, m) => [x + cos(a) * R * m, y + sin(a) * R * m], C = (i) => (i % 3 === 2 ? [RED, HOT, WHITE] : [DEEP, HOT, INK]);
      for (let i = 0; i < 5; i++) { const s = tick * 13 + i * 29, a = i * TAU / 5 + tick * .9 + rnd(s) * .9; strike(g, arc(x, y - 20, ...at(a, .97), 10 * fade, s), C(i)); }
      for (let i = 0; i < 4; i++) { const s = tick * 17 + i * 41, a = rnd(s) * TAU, b = a + (rnd(s + 1) < .5 ? -1 : 1) * (.5 + .4 * rnd(s + 2)); strike(g, arc(...at(a, .98), ...at(b, .98), 6 * fade, s + 5, 1), C(i + 1)); }
      for (let i = 0; i < 3; i++) { const s = tick * 23 + i * 53, a = rnd(s) * TAU; strike(g, arc(...at(a, 1), ...at(a + (rnd(s + 1) - .5) * .7, 1.16 + .14 * rnd(s + 2)), 4, s + 7, 1), C(i)); } }
    // the first instant: a white burst on him
    if (t < .14) for (let i = 0; i < 16; i++) stroke(g, x, y - 20, i * TAU / 16 + .2, (i % 2 ? 34 : 66) * (1 - t / .14) + 8, 8, i % 2 ? HOT : WHITE);
    // stones lifted off the ground
    for (let i = 0; i < 18; i++) { const a = rnd(i + 50) * TAU, d = q.r * (.15 + .75 * rnd(i + 51)), go = clamp((t - .05 - .2 * rnd(i + 52)) / .9, 0, 1); if (!go || die > .6) continue; const px = x + cos(a) * d, py = y + sin(a) * d - out(go) * (14 + 30 * rnd(i + 53)); dot(g, px - 2, py - 2, INK, 8); dot(g, px, py, '#a8906c', 4, 2); }
  }
  return { charge, flight, blast, trench, haoshoku, rnd, out }; // rnd and out are used by kizaru-fx.js too
})();
