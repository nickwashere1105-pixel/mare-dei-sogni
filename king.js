// Mare dei Sogni — what the air and the ground do around King Kong Gun, the third move of Gear 4 Bounceman. Only pictures: the arm and the poses are in kong.js (it is Kong Gun with a bigger forearm), the numbers in combat-data.js.
// charge() while the arm fills up · flight() while the fist is on its way · blast() when it lands (an EFX of game.js), with two still pictures in black and crimson first · trench() the furrow it leaves in the ground.
// haoshoku() at the end is the Haki of the Supreme King let go with the Haki key: with its own red sky and hollow lightning.
// Everything stands on big pixels: one cell = 2x2.
'use strict';
window.KINGGUN = (() => {
  const { sin, cos, PI, floor, min, max, round, hypot, abs } = Math, TAU = PI * 2, INK = '#10060a', DEEP = '#5e0a1c', RED = '#c01c3c', HOT = '#ff4a66', PALE = '#ffb8c4', WHITE = '#ffffff';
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
  // Lightning as it really looks: a path halved again and again, each half pushed aside by chance, with thinner branches that leave it forward and branch again.
  // A stroke = [points, width, from, to]: only the part of it between from and to (0-1 of its length) is there, so a bolt shoots out and then draws itself in
  function jag(x0, y0, x1, y1, w, seed, t, from, to, out_, depth = 2) {
    const len = hypot(x1 - x0, y1 - y0) || 1; let P = [[x0, y0], [x1, y1]];
    for (let d = 0, push = len * .18; d < 6 && len / (1 << d) > 5; d++, push *= .54) { const Q = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay] = P[i - 1], [bx, by] = P[i], l = hypot(bx - ax, by - ay) || 1, o = (rnd(seed + d * 61 + i * 7.3) - .5) * 2 * push; Q.push([(ax + bx) / 2 - (by - ay) / l * o, (ay + by) / 2 + (bx - ax) / l * o], P[i]); } P = Q; }
    const n = P.length - 1; for (let i = 1; i < n; i++) { const p = P[i]; p[0] += sin(t * 23 + i * 2.3 + seed) * .9; p[1] += sin(t * 19 + i * 3.1 + seed) * .9; } // it never stands quite still
    out_.push([P, w, from, to]); if (!depth || n < 8) return;
    for (let b = 0, many = depth > 1 ? 4 : 2; b < many; b++) { const at = (b + .3 + .6 * rnd(seed + b * 13)) / (many + .5), i = floor(at * n); if (to <= at || from >= at + .25) continue;
      const [px, py] = P[i], a = Math.atan2(y1 - y0, x1 - x0) + (rnd(seed + b * 17) < .5 ? -1 : 1) * (.4 + .7 * rnd(seed + b * 19)), l = len * (1 - at) * (.35 + .35 * rnd(seed + b * 23));
      if (l > 10) jag(px, py, px + cos(a) * l, py + sin(a) * l, w * .5, seed + 211 * (b + 1), t, clamp((from - at) * 3, 0, 1), clamp((to - at) * 2.5, 0, 1), out_, depth - 1); }
  }
  // the strokes cut into cells: [x, y, width] every 2 pixels, thinner and thinner toward the tip
  function cells(S) {
    const C = []; for (const [P, w, from, to] of S) { if (to - from < .01) continue; const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const all = L[L.length - 1];
      for (let d = from * all, i = 1; d <= to * all; d += 2) { while (i < P.length - 1 && L[i] < d) i++; const u = (d - L[i - 1]) / (L[i] - L[i - 1] || 1), taper = clamp((to * all - d) / 24, .3, 1) * clamp((d - from * all) / 20 + (from ? .15 : 1), .15, 1); C.push([P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u, w * (1 - .65 * d / all) * taper]); } }
    return C;
  }
  // from the outside in: dark red, red, orange, and a heart that is white hot. All the outsides first, so bolts that cross melt into one another
  function strike(g, C, layers) { for (const [grow, c] of layers) for (const [x, y, w] of C) { const s = even(w + grow); if (s >= 2) dot(g, x - s / 2, y - s / 2, c, s); } }
  const HAKI_BOLT = [[3, '#7a0606'], [1, '#e0140c'], [-2, '#ff9a2a'], [-4, '#fff4d0']];
  // the soft light around the lightning: the one see-through thing here, because Nick asked for it to look real
  function glow(g, S) { g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = g.lineCap = 'round'; for (const [lw, al] of [[22, .09], [12, .14]]) { g.lineWidth = lw; g.globalAlpha = al; g.strokeStyle = '#ff3008'; g.beginPath(); for (const [P, w, from, to] of S) { if (to - from < .01 || w < 4) continue; const a = floor(from * (P.length - 1)), b = Math.ceil(to * (P.length - 1)); for (let i = a; i <= b; i++) g[i === a ? 'moveTo' : 'lineTo'](P[i][0], P[i][1]); } g.stroke(); } g.restore(); }
  // ----- the Haki of the Supreme King let go (the key of Haki): the world turns red and a dome of will stands in it, crossed by lightning. q = { x, y = the feet, r = the reach of the blow, t, dur }.
  // A true circle, drawn a quarter wider than the reach of the blow (Nick asked for it bigger): the reach itself is game.js's. No fill: who stands inside stays in sight
  function haoshoku(g, q) {
    const { x, y, t } = q, k = out(t / .22), die = clamp((t - q.dur + .6) / .6, 0, 1), R = q.r * 1.25 * k * (1 + .07 * sin(clamp((t - .12) / .3, 0, 1) * PI)); if (R < 4 || die >= 1) return;
    const W = g.canvas.width, H = g.canvas.height, m = g.getTransform(), sx = x + m.e, sy = y + m.f;
    // the red world: comes in fast, breathes, leaves slowly. Darker the farther from him
    const red = clamp(t / .08, 0, 1) * (1 - clamp((t - q.dur + .7) / .7, 0, 1)); if (red > 0) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.globalAlpha = (.86 + .05 * sin(t * 14)) * red; const G = g.createRadialGradient(sx, sy, 30, sx, sy, 420); G.addColorStop(0, '#ff4a38'); G.addColorStop(.45, '#d81c18'); G.addColorStop(1, '#4a0610'); g.fillStyle = G; g.fillRect(0, 0, W, H); g.restore(); }
    // the shock in the air: a ring of the picture itself, pushed outward
    for (const d of [0, .14]) { const u = (t - d) / .45; if (u <= 0 || u >= 1) continue; const r = q.r * (.15 + 1.9 * out(u)), w = 30 * (1 - u) + 4, z = 1 + .09 * (1 - u); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.arc(sx, sy, r + w, 0, TAU); g.arc(sx, sy, r, 0, TAU, true); g.clip(); g.drawImage(g.canvas, sx - sx * z, sy - sy * z, W * z, H * z); g.restore(); }
    g.globalAlpha = 1;
    for (let i = 0; i < 12; i++) { let px = x + cos(i * .52) * 10, py = y + sin(i * .52) * 10; for (let j = 0, n = R * (.13 + .2 * rnd(i)) * (1 - die); j < n; j++) { const b = i * .52 + (rnd(i * 31 + (j >> 2)) - .5) * 1.6; px += cos(b) * 3; py += sin(b) * 3; dot(g, px, py, '#24060a', j < n * .4 ? 4 : 2, 2); } } // cracks under his feet
    // lightning: each one shoots out, holds and draws itself in, out of step with the others
    const S = [], at = (a, l) => [x + cos(a) * R * l, y + sin(a) * R * l];
    for (let i = 0; i < 11; i++) { const life = .34 + .2 * rnd(i + 3), tt = t + rnd(i) * life * (i > 3), gen = floor(tt / life), u = tt / life - gen, s = gen * 131 + i * 29, born = gen * life - (tt - t); if (born > q.dur - .65 || t < .03) continue;
      const head = out(u / .3), tail = clamp((u - .55) / .45, 0, 1) ** 1.6, turn = (u - .5) * .12 * (i % 2 ? 1 : -1);
      if (i < 5) { const a = i * TAU / 5 + (rnd(s) - .5) * 1.4 + turn; jag(x, y - 20, ...at(a, 1), 10, s, t, tail, head, S); }
      else { const a = i * TAU / 6 + (rnd(s) - .5) + turn; jag(...at(a, .92), ...at(a + (rnd(s + 2) - .5) * 1.5, 1.7 + .8 * rnd(s + 4)), 7, s + 7, t, tail, head, S); } }
    if (t > .1 && die < .5) for (let i = 0; i < 5; i++) { const gen = floor(t / .16 + i * .37), s = gen * 97 + i * 43, a = rnd(s) * TAU, b = a + (i % 2 ? 1 : -1) * (.3 + .5 * rnd(s + 1)); jag(...at(a, 1), ...at(b, .93 + .14 * rnd(s + 2)), 5, s + 3, t, 0, clamp((t / .16 + i * .37 - gen) * 2.5, 0, 1), S, 1); }
    // the skin: the same hollow line, round and alive. At the end it opens in gaps that widen until nothing is left
    const rim = [], N = round(R * 3.3); for (let i = 0; i < N; i++) { const a = i / N * TAU, n = .5 + .25 * sin(a * 5 + 1) + .25 * sin(a * 11 - t * 2), left = clamp((n - die * 1.15 + .15) * 5, 0, 1); if (!left) continue; const r = R * (1 + die * .14) + 1.6 * sin(a * 9 + t * 13) + 1.1 * sin(a * 17 - t * 19); rim.push([x + cos(a) * r, y + sin(a) * r, (3 + 2.2 * max(0, sin(a * 3 - t * 9)) + 4 * (1 - k)) * left * (1 - die * .5)]); }
    glow(g, S); const C = rim.concat(cells(S)); strike(g, C, HAKI_BOLT); if (floor(t * 24) % 5 === 0) strike(g, C.filter((c) => c[2] > 6), [[-2, '#fff4d0']]); // now and then the whole bolt flares
    // the first instant: a burst of light on him
    if (t < .18) for (let i = 0; i < 18; i++) stroke(g, x, y - 20, i * TAU / 18 + .2 + t, ((i % 2 ? 34 : 70) + 8) * (1 - t / .18), 8, i % 2 ? '#ffd86a' : WHITE);
    // embers rising and stones lifted off the ground
    for (let i = 0; i < 40; i++) { const go = (t - .06 - .5 * rnd(i + 80)) / (.6 + .5 * rnd(i + 81)); if (go <= 0 || go >= 1) continue; const a = rnd(i + 82) * TAU, d = R * (.1 + .95 * rnd(i + 83)); dot(g, x + cos(a) * d + sin(t * 6 + i) * 5, y + sin(a) * d - go * (30 + 50 * rnd(i + 84)), go < .35 ? '#ffd86a' : go < .7 ? '#ff9a2a' : '#a01008', go < .5 ? 4 : 2); }
    for (let i = 0; i < 18; i++) { const a = rnd(i + 50) * TAU, d = q.r * (.15 + .75 * rnd(i + 51)), go = clamp((t - .05 - .2 * rnd(i + 52)) / 1.3, 0, 1); if (!go || go >= 1) continue; const px = x + cos(a) * d, py = y + sin(a) * d - sin(go * PI) ** .7 * (14 + 34 * rnd(i + 53)), s = go > .85 ? 2 : 4; dot(g, px - 2, py - 2, INK, s + 4); dot(g, px, py, '#a8906c', s, 2); }
  }
  return { charge, flight, blast, trench, haoshoku, rnd, out }; // rnd and out are used by kizaru-fx.js too
})();
