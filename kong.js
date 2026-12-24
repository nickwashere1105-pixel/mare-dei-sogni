// Mare dei Sogni — Gomu Gomu no Kong Gun, the first move of Gear 4 Bounceman.
// The forearm swells and the fist goes back inside it, edge after edge; he flies at the enemy, plants his feet and the fist shoots out.
// Here: the drawings (forearm, upper, pulled, fist), the poses (POSE), the gameplay (tick) and the blast. The body itself is drawn by bound.js with b4art.js. Numbers to tune are in combat-data.js (rig) and in T.
'use strict';
window.KONG = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, E2 = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, rnd = (i, v = 0) => { const q = Math.sin((i + 1) * 57.3 + v * 91.7) * 43758.5; return q - Math.floor(q); };
  const KEEP = new PX.Shelf(300), BINS = 64, bin = (a) => ((Math.round(a / PI * BINS / 2) % BINS) + BINS) % BINS, rad = (i) => i * 2 * PI / BINS, five = (G) => Math.round(G * 20) / 20;
  let H = null; const colours = (armed) => { H = B4.pick(armed ? B4.VIOLET : B4.HAKI); };
  const oval = (x, y, rx, ry, a0 = 0, a1 = 2 * PI, n = 14) => Array.from({ length: n }, (_, i) => { const t = a0 + (a1 - a0) * i / (a1 - a0 > 6 ? n : n - 1); return [x + Math.cos(t) * rx, y + Math.sin(t) * ry]; });
  // a sheet for something drawn pointing to the right and then turned to the angle i. The light always comes from the top left of the screen: where needed the drawing is turned over
  const turned = (i, r, G) => { const a = rad(i), c = Math.cos(a), s = Math.sin(a), f = -.45 * s + .89 * c < 0 ? -1 : 1, q = new B4.Sheet(-r, -r, r, r, G); q.warp = ([x, y]) => [x * c - y * f * s, x * s + y * f * c]; return q; };
  // how much of the round end of the forearm is seen: an oval from the side, almost a circle when it points at us, nothing when it points away
  const mouthOf = (i) => { const s = Math.sin(rad(i)); return s < -.38 ? { away: 1, asp: .2 } : { away: 0, asp: lerp(.44, .68, clamp(s, 0, 1)) }; };

  // ================= the drawings =================
  // how long the forearm is: w = how much it has swollen (0-1). Pointing at us or away it looks shorter
  const longOf = (i, w) => (24 + 9 * w) * (1 - .24 * Math.abs(Math.sin(rad(i)))), STEP = 3.4;
  // a spark on the polished black: white, with a red glow around it
  const glint = (s, x, y, a, b) => s.fill(H[5], oval(x, y, a + 1.1, b + .9, 0, 2 * PI, 10)).fill(H[6], oval(x, y, a, b, 0, 2 * PI, 10));
  // the forearm, black and smooth, with crimson lines. The fist goes back inside it: k = how deep (0 = it is out). The end folds inwards in steps, one edge behind the other, and the front of the fist closes the hole. 0, 0 = the elbow
  function forearm(i, w, k, G, armed) {
    G = five(G); w = Math.round(w * 20) / 20; k = Math.round(k * 10) / 10; const key = ['a', i, w, k, G, armed ? 1 : 0].join('|'); let c = KEEP.get(key); if (c) return c; colours(armed);
    const { away, asp } = mouthOf(i), L = longOf(i, w), r1 = 8.4 + 1.6 * w, r2 = 10.4 + 5 * w, r3 = lerp(7.8, 14, w), n = k < .1 ? 0 : k < .5 ? 1 : k < .85 ? 2 : 3, e = n ? r3 * asp : 1.5, s = turned(i, L + 26, G);
    const A = [[-7, 0], [-6, -r1 * .7], [-1, -r1], [L * .18, -r2 * .9], [L * .42, -r2], [L * .7, -lerp(r2, r3, .5)], [L - 1, -r3], [L + e * .74, -r3 * .7], [L + e, 0], [L + e * .74, r3 * .7], [L - 1, r3], [L * .7, lerp(r2, r3, .6) * .98], [L * .4, r2 * .92], [L * .14, r1 * .98], [-1, r1 * .92], [-6, r1 * .6]];
    const edge = (x, r, a0, a1, q) => oval(x, 0, r * asp, r, a0, a1, q), step = (j) => { const x = L + STEP * j, r = r3 - 2.5 * j; return [x, r, [[x - STEP - 2, -r], ...edge(x, r, -PI / 2, PI / 2, 9), [x - STEP - 2, r]]]; };
    if (away) for (let j = n - 1; j > 0; j--) { const [x, r, P] = step(j); s.body(P, H[0]).streak(H[4], 1.2, edge(x - .6, r - .6, -PI * .46, PI * .46, 9)); }
    s.body(A, H[0]);
    // the muscle: a dark red sheen and the lines of the arm
    s.streak(H[1], r2 * .9, [[0, -r1 * .3], [L * .4, -r2 * .42], [L - 3, -r3 * .4]], .4).streak(H[2], r2 * .5, [[1, -r1 * .46], [L * .4, -r2 * .56], [L - 4, -r3 * .52]], .4).streak(H[3], r2 * .2, [[3, -r1 * .6], [L * .4, -r2 * .7], [L - 6, -r3 * .62]], .4);
    s.streak(H[4], 1.7, [[-2, r1 * .1], [L * .2, r2 * .34], [L * .5, r2 * .36], [L * .78, r3 * .04]], .5).streak(H[1], 3, [[1, r1 * .6], [L * .4, r2 * .62], [L - 5, r3 * .6]]).rim(H[4], 3, 6, A).rim(H[4], 10, 14, A); glint(s, L * .36, -r2 * .64, 3.4, 1.3);
    if (n && !away) {
      for (let j = 0; j < n; j++) { const [x, r, P] = step(j); if (j) s.body(P, H[0]); s.streak(H[4], 1.5, edge(x, r - .5, 0, 2 * PI, 22), .5).streak(H[4], 1.2, [...edge(x, r - .5, PI * .3, PI * 1.7, 14)], .5); if (j) s.streak(H[4], 1, [[x - STEP, r - .6], [x, r - .6]]); }
      const [x, r] = step(n - 1), hr = r - 2.2, he = hr * asp; s.fill(H[0], oval(x, 0, he, hr));
      if (n === 3) { s.fill(H[1], oval(x + he * .1, 0, he * .8, hr * .84)); for (const y of [-.44, 0, .44]) s.streak(H[3], 1, [[x + he * .1, y * hr], [x + he * .72 * Math.sqrt(1 - y * y), y * hr]]); s.streak(H[4], 1, oval(x + he * .1, 0, he * .84, hr * .88, PI * .55, PI * 1.45, 9), .5); glint(s, x - he * .1, -hr * .5, .9, 1.1); glint(s, x + he * .3, hr * .62, .7, .9); } // the front of the fist, at the level of the last edge
      for (let j = 0; j < n; j++) { const [x2, q] = step(j), t = -PI * .66; glint(s, x2 + Math.cos(t) * q * asp, Math.sin(t) * (q - .6), 1.5 - j * .2, .9); } } // the sparks stand in a row across the edges
    else if (n) s.streak(H[4], 1.4, edge(L - .8, r3 - .6, -PI * .46, PI * .46, 9)), glint(s, L - 2, -r3 * .6, 1.4, .9);
    s.line(H[0]); c = s.canvas(); KEEP.set(key, c); return c;
  }
  // the fist, pointing where it is thrown. R = its size, 0, 0 = its middle
  function fist(i, R, G, armed) {
    G = five(G); R = Math.round(R); const key = ['f', i, R, G, armed ? 1 : 0].join('|'); let c = KEEP.get(key); if (c) return c; colours(armed); const { away } = mouthOf(i), z = R / 17, s = turned(i, R * 1.5 + 6, G), w0 = s.warp; s.warp = ([x, y]) => w0([x * z, y * z]); s.G = G;
    const A = [[-17, -7.4], [-13, -11.4], [-7, -15], [1, -17], [9, -16.8], [15, -14], [18.4, -8], [19.6, 0], [18.6, 8], [15, 13.8], [8.6, 16.6], [0, 16.8], [-7, 15], [-13, 11.6], [-17, 7.4], [-18, 0]]; s.body(A, H[0]);
    if (away) { s.fill(H[2], [[-13, -9], [-4, -13.6], [6, -13.4], [8, -4], [7, 7], [-2, 10], [-13, 6]]).fill(H[3], [[-11, -8], [-3, -12.4], [5, -11.8], [5, -4], [-2, 0], [-11, -1]]).streak(H[4], 2, [[-11, -9], [-3, -13.2], [6, -13.2]]).streak(H[5], 1.2, [[-6, -12.4], [2, -14]]); for (const y of [-7.4, 0, 7.2]) s.streak(H[1], 1.1, [[-4, y * .7], [3, y * .9], [9.6, y]]); for (const [x, y, k] of [[11.4, -10.4, 2], [13.6, -3.4, 1], [13.6, 4, 1], [11.2, 10.8, 0]]) B4.plate(s, x, y, 3.6, 3, 0, k); }
    else { s.fill(H[2], [[-14, -8], [-7, -13], [0, -14.4], [1, -6], [-1, 3], [-8, 5], [-14.4, 4]]).fill(H[3], [[-12.6, -7.4], [-6, -12], [-1.4, -12.6], [-1.6, -6], [-6, -2], [-12.6, -1]]).streak(H[4], 1.8, [[-12.6, -8.4], [-6.4, -13], [0, -14.6]]).streak(H[5], 1.2, [[-9, -11.4], [-4, -13.8]]); s.dot(...s.at(-6, -13), H[6]);
      for (const [x, y, k] of [[4.6, -12.4, 1], [5.8, -4.6, 1], [5.8, 3.2, 0], [4.8, 10.6, 0]]) B4.plate(s, x, y, 3.6, 3.2, 0, k); for (const [x, y, k] of [[12.8, -11, 2], [14.8, -3.8, 2], [14.8, 3.8, 1], [12.6, 11, 1]]) B4.plate(s, x, y, 3.7, 3.4, 0, k); B4.plate(s, -5, 9.8, 6.4, 3.4, -.24, 2); }
    s.rim(H[4], 9, 13, A).rim(H[5], 10, 12, A); s.line(H[0]); c = s.canvas(); KEEP.set(key, c); return c;
  }
  // the upper arm: from the shoulder (0, 0) to the elbow, d long
  function upper(i, d, G, armed) { G = five(G); d = Math.round(d); const key = ['u', i, d, G, armed ? 1 : 0].join('|'); let c = KEEP.get(key); if (c) return c; colours(armed); const s = turned(i, d + 16, G), A = [[-10.6, 0], [-9.4, -6], [-5, -10.4], [2, -12], [9, -11], [Math.max(12, d * .66), -9.4], [d, -8.6], [d + 5, -5.6], [d + 7, 0], [d + 5, 5.4], [d, 8], [Math.max(12, d * .66), 8.8], [8, 10], [1, 10.6], [-6, 8.4], [-9.8, 4.6]]; s.body(A, H[0]);
    s.fill(H[1], [[-8.6, -2], [-6, -8], [1, -10.4], [8, -8.6], [10, -3], [4, 1.4], [-4, 2.4]]).fill(H[2], [[-7.6, -3], [-5, -7.8], [1, -9.8], [7, -8], [6, -4], [-1, -1.6]]).streak(H[3], 2.6, [[-6.4, -4.4], [-1, -8.4], [6, -8]]).streak(H[4], 1.4, [[-8, 3], [-1, 4.6], [6, 2.6], [10, -3]]).streak(H[2], 3, [[8, -1], [d * .7, -2.6], [d + 2, -1]]).rim(H[4], 1, 4, A).rim(H[3], 9, 13, A); glint(s, -.6, -8.6, 2.6, 1.1); s.line(H[0]); c = s.canvas(); KEEP.set(key, c); return c; }
  // the arm that shoots out of the forearm, smooth and pulled tight: d long, thinner the longer it is
  function pulled(i, d, G, armed) { G = five(G); d = Math.round(d / 2) * 2; const key = ['p', i, d, G, armed ? 1 : 0].join('|'); let c = KEEP.get(key); if (c) return c; colours(armed); const s = turned(i, d + 12, G), z = clamp(1.12 - d / 260, .8, 1.05), m = Math.min(8, d * .2), A = [[-4, -8.4 * z], [m, -7 * z], [d * .5, -6 * z], [d - m, -6.6 * z], [d + 3, -8 * z], [d + 3, 8 * z], [d - m, 6.6 * z], [d * .5, 6 * z], [m, 7 * z], [-4, 8.4 * z]]; s.body(A, H[0]).streak(H[1], 6 * z, [[-2, -2.6], [d * .5, -2.2], [d + 1, -2.6]]).streak(H[2], 3.4 * z, [[-1, -3.4], [d * .5, -2.8], [d, -3.4]]).streak(H[3], 1.5, [[2, -4.2 * z], [d * .5, -3.6 * z], [d - 2, -4.2 * z]]).streak(H[4], 1.3, [[0, 3 * z], [d * .5, 2.4 * z], [d, 3 * z]]).rim(H[4], 1, 3, A).rim(H[3], 6, 8, A); if (d > 12) glint(s, d * .34, -4 * z, Math.min(5, d * .1), .7); s.line(H[0]); c = s.canvas(); KEEP.set(key, c); return c; }
  // the other arm, thrown back while he flies and when he fires. 0, 0 = the shoulder, it points to the left; a = how much it is turned
  function swept(a, G, armed) { G = five(G); a = Math.round(a * 20) / 20; const key = ['w', a, G, armed ? 1 : 0].join('|'); let c = KEEP.get(key); if (c) return c; colours(armed); const s = new B4.Sheet(-52, -52, 52, 52, G).spin(a), A = [[6, -6], [1, -9.6], [-7, -10], [-14, -7.4], [-20, -6.6], [-27, -8], [-33, -6.6], [-37, -8.6], [-43, -9], [-48.4, -6], [-50.4, 0], [-48.6, 6], [-43.6, 9], [-37, 7.6], [-32, 6], [-25, 7], [-18, 6], [-11, 8], [-3, 8.4], [5, 6]]; s.body(A, H[0]).fill(H[2], [[4, -5], [-1, -8], [-8, -8.4], [-13, -5], [-9, -1], [-1, 0], [4, -1]]).fill(H[3], [[3, -5.6], [-2, -8], [-8, -7.6], [-9, -4], [-2, -3]]).streak(H[4], 2, [[3, -6.6], [-3, -8.8], [-10, -8]]).streak(H[5], 1.2, [[0, -8], [-6, -9]]).streak(H[2], 5, [[-14, -2.6], [-23, -3.6], [-33, -2.4]], .45).streak(H[3], 2.6, [[-15, -4], [-24, -5], [-32, -3.6]], .45).streak(H[4], 1.3, [[-17, -5], [-25, -6.2], [-31, -4.8]], .45).streak(H[2], 2.6, [[-8, 4.6], [-20, 3], [-31, 3.6]]); s.dot(...s.at(-23, -6), H[6]);
    s.fill(H[2], [[-38, -6.6], [-43, -7.4], [-45, -2], [-43, 4], [-38, 5]]).streak(H[4], 1.4, [[-37.4, -7], [-42, -7.8], [-46, -5.6]]); for (const [x, y, k] of [[-46.4, -4.4, 1], [-48, .4, 2], [-46.4, 5, 0]]) B4.plate(s, x, y, 2.6, 2.4, 0, k); s.rim(H[4], 14, 18, A); s.line(H[0]); c = s.canvas(); KEEP.set(key, c); return c; }

  // ================= the poses =================
  // seconds. fuse = he plants his feet, shot = the arm goes out, hold = it stays there, home = it comes back like a spring, rest = then he bounces again
  const T = { wu: .66, fuse: .06, shot: .05, hold: .17, home: .3, rest: .3, reach: 98 };
  // one picture: belt = its height, lean = the body in degrees, legs = a name of B4 or 'jets', E = the elbow from the belt (x ahead, y down) seen from the side / F from the front / B from behind, w = how swollen the forearm is, k = how deep the fist is, other = the other arm
  const LOAD = [
    [0, { belt: 27, lean: -2, E: [-36, -18], F: [-30, -30], B: [30, -28], w: 0, k: 0 }],
    [.06, { belt: 21, lean: -8, E: [-42, -20], F: [-34, -29], B: [34, -27], w: .1, k: 0 }], // the arm is drawn back, he goes down on his legs
    [.14, { belt: 20, lean: -10, E: [-44, -20], F: [-35, -29], B: [35, -27], w: .55, k: 0 }], // the forearm swells
    [.22, { belt: 21, lean: -9, E: [-43, -20], F: [-34, -28], B: [34, -27], w: .8, k: .3 }], // the fist goes in, one edge after the other
    [.29, { belt: 20, lean: -9, E: [-42, -20], F: [-34, -28], B: [34, -27], w: .95, k: .7 }],
    [.36, { belt: 18, lean: -12, E: [-44, -18], F: [-34, -26], B: [34, -26], w: 1.1, k: 1 }], // all the way: everything gives a little
    [.42, { belt: 20, lean: -9, E: [-41, -19], F: [-33, -27], B: [33, -26], w: 1, k: 1 }],
    [.48, { belt: 19, lean: -11, E: [-42, -18], F: [-33, -27], B: [33, -26], w: 1.05, k: 1, tense: 1 }]];
  const FLY = { belt: 31, lean: 36, E: [-34, -20], F: [-31, -30], B: [31, -32], w: 1, k: 1, legs: 'jets', other: 'aim' }, FUSE = { belt: 20, lean: 2, E: [-38, -19], F: [-33, -28], B: [33, -27], w: 1.15, k: 1, legs: 'lunge', other: 'swept' }, SHOT = { belt: 20, lean: 17, E: [-20, -23], F: [-29, -28], B: [29, -28], w: .9, k: 1, legs: 'lunge', other: 'swept' }, BACK = { belt: 20, lean: 8, E: [-28, -22], F: [-31, -28], B: [31, -28], w: .7, k: 0, legs: 'lunge' };
  // st.x = [phase, when it began, how far the fist is, it has hit]: 0 he loads, 1 he flies, 2 the fuse, 3 the shot, 4 the arm comes home, 5 he rests
  function frame(st, g) {
    const { t, a } = st, x = st.x && st.x.length > 2 ? st.x : [0, 0, 0, 0], ph = x[0] | 0, q = Math.max(0, t - x[1]), side = g.side, F = BOUND.fists(g); if (ph === 5) { const R = BOUND.stance('idle', q, { ...st, rest: q }, g); R.restT = q; return R; }
    let P; if (ph === 0) { let n = 0; while (n < LOAD.length - 1 && t >= LOAD[n + 1][0]) n++; P = { legs: 'brace', other: 'aim', ...LOAD[n][1] }; if (P.tense) { const s = Math.floor(t * 28) % 2 ? .8 : -.8; P.E = [P.E[0] + s, P.E[1]]; P.F = [P.F[0] + s, P.F[1]]; P.B = [P.B[0] + s, P.B[1]]; F.tense = 1; } }
    else if (ph === 1) { P = { ...FLY }; const u = clamp(q / .07, 0, 1); if (u < 1) { P.lean = u < .5 ? 14 : 28; P.belt = u < .5 ? 25 : 29; } P.pic = 6 + Math.floor(q / .05) % 3; P.q = q; }
    else if (ph === 2) P = { ...FUSE }; else if (ph === 3) { P = { ...SHOT, out: x[2] }; const j = q > T.shot ? 5 * Math.exp(-(q - T.shot) * 16) * Math.cos((q - T.shot) * 60) : 0; P.E = [P.E[0] - j, P.E[1]]; P.B = [P.B[0], P.B[1] + j]; P.F = [P.F[0], P.F[1] - j]; }
    else { const u = clamp(q / T.home, 0, 1), w = Math.exp(-q * 9) * Math.sin(q * 46); P = { ...BACK, out: u < .45 ? x[2] * (1 - E2(u / .45)) : 0, w: lerp(.8, .12, E2((u - .4) / .5)) + .1 * w, k: 0, lean: 8 - 8 * u - 4 * w, belt: 20 + 4 * u }; P.E = [P.E[0] - 4 * w, P.E[1]]; if (u > .7) P.legs = 'brace'; P.other = u < .4 ? 'swept' : 'aim'; }
    P.legs = P.legs === 'lunge' && !side ? 'stamp' : P.legs; P.a = a; F.kong = P; F.rise = P.belt * g.G - g.hip; F.tilt = side ? P.lean : P.lean * .5; F.sq = 0; return F; }

  // ================= the picture =================
  // o = what bound.js knows: b (canvas, 0, 0 = the feet), G, W, H, hip, Z, side, c, up, a, armed, LC. layer: 'under' the trunk, 'over' it, 'far' = the arm that has been fired, over the enemies
  function paint(layer, P, o) {
    const { b, G, W, H: high, hip, Z, side, c, up, armed, LC } = o, th = side ? P.lean * PI / 180 : 0, C = Math.cos(th), S = Math.sin(th), Y0 = -Math.round(hip + Z), R = Math.round, put = (A, x, y) => b.drawImage(A.c, R(x) + A.x, R(y) + A.y), on = (dx, dz) => [dx * C + dz * S, Y0 + dx * S - dz * C], mirror = side && c < 0; b.save(); if (mirror) b.scale(-1, 1); // from the side everything is drawn looking to the right
    const E0 = side ? P.E : up ? P.B : P.F, E = [E0[0] * G, Y0 + E0[1] * G], a = side ? Math.atan2(Math.sin(P.a), Math.abs(Math.cos(P.a))) : P.a, out = P.out || 0, goal = [Math.cos(a) * Math.max(out, 80 * G), Math.sin(a) * Math.max(out, 80 * G) - 27 * G], i = bin(P.legs === 'jets' || P.out == null ? a - (side ? .05 : 0) : Math.atan2(goal[1] - E[1], goal[0] - E[0])), d = rad(i), dc = Math.cos(d), ds = Math.sin(d), L = longOf(i, P.w) * G, M = [E[0] + dc * L, E[1] + ds * L], sh = side ? on(-W * .4, high * .77) : [(up ? 1 : -1) * W * .4, Y0 - high * .77];
    const gunArm = () => { const dx = E[0] - sh[0], dy = E[1] - sh[1]; put(upper(bin(Math.atan2(dy, dx)), Math.hypot(dx, dy) / G, G, armed), sh[0], sh[1]); const s = P.k < .1 ? 6 : P.k < .5 ? 5 : 3, n = [E[0] + dc * (L + s * G), E[1] + ds * (L + s * G)]; put(forearm(i, P.w, out ? .7 : P.k, G, armed), E[0], E[1]); if (!out && P.k < .85) put(fist(i, P.k < .1 ? 15 : P.k < .5 ? 13.4 : 11, G, armed), n[0], n[1]); };
    if (layer === 'far') { if (out) { const l = Math.max(0, Math.hypot(out * Math.cos(a) - M[0], out * Math.sin(a) - 27 * G - M[1]) - 9 * G), n = [M[0] + dc * (l + 8 * G), M[1] + ds * (l + 8 * G)]; if (l > 5 * G) put(pulled(i, l / G, G, armed), M[0], M[1]); put(fist(i, P.fat || 21, G, armed), n[0], n[1]); } }
    else if (layer === 'under') { if (P.legs === 'jets') lines(b, a, P.q, o.now, G, hip + Z + high * .35);
      if (P.legs === 'jets') { const f = P.pic || 6, sp = side ? R(th * 25) / 25 : 0, K = B4.KICK[f]; if (side || up) K.legs.forEach(([x, y], n) => { const X = x * G, Y = (y + 1) * G, [px, py] = [X * Math.cos(sp) - Y * Math.sin(sp), X * Math.sin(sp) + Y * Math.cos(sp)]; put(B4.jet(K.jets[n], G, 0, sp), px, Y0 + py); }); else for (const [n, x] of [[0, -10], [1, 10]]) put(B4.jet(K.jets[n], G, 0, PI + x * .012), x * G, Y0 - 24 * G); // toward us: the jets are seen behind his shoulders
        for (const A of B4.shorts(f, G, LC, sp)) put(A, 0, Y0 + (side || up ? 0 : -5 * G)); }
      else for (const A of B4.legs(P.legs, side ? 'side' : 'front', G, LC, armed)) put(A, 0, Y0);
      if (P.legs !== 'jets' && o.tails) put(B4.tails(P.out ? 5 : 0, up ? 'back' : 'front', G, LC), 0, Y0);
      if (side) { const s2 = on(W * .36, high * .75); if (P.other === 'swept') put(swept(-.12 - th * .35, G, armed), s2[0] - 3 * G, s2[1]); else put(B4.arm('reach', 0, G, armed), P.legs === 'jets' ? s2[0] - W * .4 : 0, P.legs === 'jets' ? s2[1] + high * .8 : Y0); } else if (up) { gunArm(); if (out) paint('far', P, { ...o }); } }
    else { if (!side) { if (P.other === 'swept') put(B4.hang(up ? 'back' : 'front', 3, G, armed, !up, 0, -1), (up ? -1 : 1) * W * .44, Y0 - high * .77); else put(B4.arm(up ? 'reachBack' : 'punch', 0, G, armed), 0, Y0); } if (!up) gunArm(); }
    b.restore(); }

  // ================= the blast =================
  // k = 0-1. ground = what is painted under everybody. hit = somebody has been hit
  const STAR = ['#16060b', '#a01830', '#ff8c9c', '#ffffff'];
  function blast(g, x, y, a, k, hit, z = 1) {
    const c = Math.cos(a), s = Math.sin(a), n = Math.floor(k * 13), R = Math.round, ov = (cx, cy, rx, ry, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.ellipse(R(cx), R(cy), Math.max(1, rx), Math.max(1, ry), a, 0, 7); g.stroke(); };
    // the flash: a star stretched along the shot, four pictures
    if (n < 4) { const r = (hit ? 44 : 30) * z * [.72, 1.12, .84, .46][n], m = 13; STAR.forEach((col, j) => { const f = [1.1, 1, .76, .5][j]; g.fillStyle = col; g.beginPath(); for (let i = 0; i < m * 2; i++) { const b = i * PI / m + n * .4, long = 1 + .75 * Math.max(0, Math.cos(b)) ** 3, l = r * f * long * (i % 2 ? .46 : .8 + .34 * rnd(i, n)), u = Math.cos(b) * l, v = Math.sin(b) * l * .86; g[i ? 'lineTo' : 'moveTo'](R(x + (u + 20 * z) * c - v * s), R(y + (u + 20 * z) * s + v * c)); } g.fill(); }); }
    // rings of pressed air that leave forward, one after the other, wider and thinner
    for (let i = 0; i < (hit ? 4 : 3); i++) { const u = clamp((k - .04 - i * .08) / .62, 0, 1); if (u <= 0 || u >= 1) continue; const e = 1 - (1 - u) ** 3, d = (22 + (hit ? 92 : 56) * e * (1 - i * .15)) * z, r = (12 + 30 * e * (1 - i * .1)) * z, w = Math.max(1, (5 - i * .6) * (1 - u) * z); ov(x + c * d, y + s * d, r * .3, r, w + 2, 'rgba(22,6,11,' + (.8 * (1 - u)).toFixed(2) + ')'); ov(x + c * d, y + s * d, r * .3, r, w, i % 2 ? '#ff5a72' : '#ffffff'); }
    // sharp lines of air inside a narrow cone
    if (k < .5) for (let i = 0; i < (hit ? 26 : 14); i++) { const b = (rnd(i, 1) - .5) * .62, l0 = (18 + 150 * k * (1.2 + rnd(i, 2))) * z, l = (30 + 34 * rnd(i, 3)) * (1 - k * 2) * z, cb = Math.cos(a + b), sb = Math.sin(a + b); g.fillStyle = i % 3 ? '#ffffff' : '#ff5a72'; for (let j = 0; j < l; j++) g.fillRect(R(x + cb * (l0 + j)), R(y + sb * (l0 + j)), i % 4 ? 1 : 2, i % 4 ? 1 : 2); } }
  // the push of the start, on the ground behind him: a ring that opens
  function launch(g, x, y, a, q, G) { const k = q / .32; if (k < 0 || k >= 1) return; const e = 1 - (1 - k) ** 3, R = Math.round; g.lineWidth = Math.max(1, 4 * (1 - k)); g.strokeStyle = 'rgba(255,255,255,' + (.95 * (1 - k * .6)).toFixed(2) + ')'; g.beginPath(); g.ellipse(R(x), R(y), (14 + 44 * e) * G, (6 + 17 * e) * G, 0, 0, 7); g.stroke(); }
  // white and crimson lines he leaves behind him while he flies
  function lines(g, a, q, now, G, h) { const c = Math.cos(a), s = Math.sin(a), n = 15, R = Math.round; for (let i = 0; i < n; i++) { const u = ((now / 130 + rnd(i, 1) * 3) % 1), w = (rnd(i, 2) - .5) * 58 * G, l0 = (14 + 74 * u) * G, len = (26 + 38 * rnd(i, 3)) * (1 - u) * G * Math.min(1, q / .08); g.fillStyle = i % 3 ? '#ffffff' : '#ff4a66'; for (let j = 0; j < len; j++) g.fillRect(R(-c * (l0 + j) - s * w), R(-s * (l0 + j) + c * w * .8 - h), 1, i % 5 ? 1 : 2); } }

  // ================= gameplay (only for your own pirate) =================
  // rig: see = how far he looks for an enemy, speed and dist = the flight, fire = how close he must be to shoot, size = the fist, blast and share = what the air behind the fist still does
  function tick(p, m, dt, g) {
    const R = m.rig, G = BOUND.gs(p.scale || 1), x = m.x = m.x && m.x.length > 2 ? m.x : [0, 0, 0, 0], ph = x[0], q = p.t - x[1], next = (k) => { x[0] = k; x[1] = p.t; }, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), to = (t) => Math.atan2(t.y - p.y, t.x - p.x), far = (t) => Math.hypot(t.x - p.x, t.y - p.y), locked = p.lock && p.lock.alive !== false ? p.lock : null; m.sn = m.sn || {}; const once = (k, f) => { if (!m.sn[k]) { m.sn[k] = 1; f(); } };
    const pick = () => { if (locked) return locked; let b = null, bd = 1e9; for (const t of g.targets()) { const d = far(t) - t.r, a = Math.abs(turn(to(t) - p.face)); if (d < R.see && a < .8 && d * (1 + a) < bd) { bd = d * (1 + a); b = t; } } return b; }, aim = (rate) => { const st = g.stick ? g.stick() : null, v = locked ? to(locked) : m.tg ? to(m.tg) : st; if (v != null) p.face += clamp(turn(v - p.face), -rate * dt, rate * dt); }; if (m.tg && m.tg.alive === false) m.tg = null;
    if (ph === 0) { if (!(p.t < m.eye)) { m.eye = p.t + .1; m.tg = pick(); } aim(7); m.ahead = 26; once('pull', () => { g.stretch(.12); g.cry('Gomu Gomu no…'); }); if (p.t > .13) once('a1', () => { g.breath(); g.gulp(0); }); if (p.t > .27) once('a2', () => { g.gulp(2); }); if (p.t > .36) once('in', () => g.squeeze(.16)); if (p.t > .43) once('lock', () => { g.steel(); g.clack(); }); if (p.t < m.wu) return; next(1); m.gone = 0; g.takeoff(p.x, p.y, p.face); return; }
    const c = Math.cos(p.face), s = Math.sin(p.face), ahead = (t) => { const X = t.x - p.x, Y = t.y - p.y; return [X * c + Y * s, Math.abs(Y * c - X * s)]; };
    if (ph === 1) { p.ghost = true; m.ahead = 44; aim(2.6); const v = R.speed * Math.min(1, .45 + q / .1) * dt, x0 = p.x, y0 = p.y; let d = 1e9; for (const t of g.targets()) { const [u, w] = ahead(t); if (u > -4 && w < t.r + R.size * G * .8) d = Math.min(d, u - t.r); } const go = Math.min(v, Math.max(0, d - R.fire * G * .55)); if (go > 0) g.walk(p, c * go, s * go); const w = Math.hypot(p.x - x0, p.y - y0); m.gone += w; if (d <= R.fire * G || m.gone >= R.dist || (go > 1 && w < go * .35)) { next(2); m.slide = d < 1e8 ? 0 : R.speed * .3; g.brake(p.x, p.y); } return; }
    if (ph === 2) { m.ahead = 44; if (m.slide) { g.walk(p, c * m.slide * dt, s * m.slide * dt); m.slide *= .8; } if (q < T.fuse) return; next(3); let d = T.reach * G; for (const t of g.targets()) { const [u, w] = ahead(t); if (u > 0 && w < t.r + R.size * G) d = Math.min(d, Math.max(46 * G, u + 4 * G)); } for (let u = 20; u < d; u += 6) if (g.solid(p.x + c * u, p.y + s * u, 6)) { d = Math.max(40 * G, u); m.wall = 1; break; } m.to = d; x[2] = d * .45; g.cannon(); g.cry('Kong Gun!', 5); return; }
    if (ph === 3) { m.ahead = 40; if (q < T.shot) { x[2] = m.to * lerp(.45, 1, clamp(q / T.shot, 0, 1)); return; } if (!m.boom) { m.boom = 1; x[2] = m.to; const set = []; for (const t of g.targets()) { const [u, w] = ahead(t); if (u > -t.r - 6 && u < m.to + R.size * G * 1.3 + t.r && w < R.size * G + t.r * .6) set.push(t); } for (const t of set) g.hit(t, m, p.face); x[3] = set.length ? 1 : 0;
        if (set.length) for (const t of g.targets()) { const [u, w] = ahead(t); if (!set.includes(t) && u > 0 && u < m.to + R.blast * G && w < (R.size + (u - m.to * .5) * .3) * G + t.r * .5) g.hit(t, { ...m, m: R.share, stag: m.stag * .4, knock: m.knock * .6 }, p.face); } // the air goes on through them
        g.cannonHit(p.x + c * m.to, p.y + s * m.to, set.length ? 1 : 0, m.wall); } if (q > T.shot + T.hold) { next(4); g.stretch(.1); } return; }
    if (ph === 4) { m.ahead = 16; if (q > T.home * .42) once('home', () => { g.snap(); g.clack(); }); if (q > T.home) { next(5); m.ahead = 0; m.act = p.t - m.wu; g.bounce(p.x, p.y, 0); } } }

  return { forearm, fist, upper, pulled, swept, frame, paint, blast, launch, lines, tick, T, bin, rad, longOf };
})();
