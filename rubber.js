// Mare dei Sogni — Gomu Gomu no Mi: elastic limbs.
// limb() draws an arm that really stretches from the shoulder to the hand, pixel by pixel, with the pirate's own skin and sleeve.
// frame functions say where each hand is at a given moment: drawing and hitboxes read the same numbers. tick() is the gameplay.
// Every Gear will reuse this file: thickness, fist size, colour coat and curved paths are already parameters (see GEARS in combat-data.js).
'use strict';
window.RUBBER = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k;
  const inOut = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, out = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3, into = (k) => clamp(k, 0, 1) ** 2.4;
  const spring = (t, f = 24, d = 7) => { t = Math.max(0, t); return Math.cos(t * f) * Math.exp(-t * d); }; // 1 → wobbles → 0

  // ================= drawing =================
  // points of a stretched limb: straight, bent (sag) and shaken like a rubber band (wave)
  function path(a, b, o = {}) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, n = Math.min(900, Math.max(2, Math.ceil(len * 1.6 + Math.abs(o.sag || 0)) || 2)), P = []; // never more points than the screen needs
    for (let i = 0; i <= n; i++) { const k = i / n, off = (o.sag || 0) * Math.sin(k * PI) + (o.wave || 0) * Math.sin(k * PI * 4 - (o.phase || 0)) * Math.sin(k * PI); P.push([a[0] + dx * k + nx * off, a[1] + dy * k + ny * off, k]); }
    return P;
  }
  const OUT = '#16110d';
  // q = { w thickness, skin, sleeve, sleeveLen, tones(color, amount), cuff }, from-to = which stretch of the limb to draw (0-1)
  function limb(g, P, q, from = 0, to = 1) {
    const len = P.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0), 0), r = len / 12, sk = q.skin, hi = q.tone(sk, .22), lo = q.tone(sk, -.24), sl = q.sleeve, shi = q.tone(sl, .15), slo = q.tone(sl, -.3), sleeve = Math.min(q.sleeveLen, q.sleeveMax || 7) * q.S / Math.max(1, len);
    const W = (k) => Math.max(2, Math.round(q.w * (q.thick || 1) * (1 - .3 * clamp((r - 1) / 7, 0, 1) * Math.sin(k * PI)) + (k > .9 ? 1 : 0))), box = (x, y, w, c) => { g.fillStyle = c; g.fillRect(Math.round(x - w / 2), Math.round(y - w / 2), w, w); };
    const L = P.filter((p) => p[2] >= from && p[2] <= to); if (!L.length) return;
    for (const p of L) box(p[0], p[1], W(p[2]) + 2, q.out || OUT);
    for (const p of L) box(p[0], p[1], W(p[2]), p[2] < sleeve ? sl : sk);
    // light above, shade below, and creases that move apart as the skin stretches
    for (let i = 0; i < L.length; i++) { const p = L[i], n = L[Math.min(L.length - 1, i + 1)], m = L[Math.max(0, i - 1)], flat = Math.abs(n[0] - m[0]) >= Math.abs(n[1] - m[1]), w = W(p[2]), x = Math.round(p[0] - w / 2), y = Math.round(p[1] - w / 2), s = p[2] < sleeve; g.fillStyle = s ? shi : hi; g.fillRect(x, y, 1, 1); if (flat) { g.fillStyle = s ? slo : lo; g.fillRect(x, y + w - 1, 1, 1); } else { g.fillStyle = s ? slo : lo; g.fillRect(x + w - 1, y, 1, 1); } }
    if (len > 26) for (let c = 1; c < 7; c++) { const p = L.find((v) => v[2] >= sleeve + (1 - sleeve) * c / 7); if (!p || p[2] > to) continue; const w = W(p[2]); g.fillStyle = lo; if (q.flat) g.fillRect(Math.round(p[0]), Math.round(p[1] - w / 2) + 1, 1, w - 1); else g.fillRect(Math.round(p[0] - w / 2) + 1, Math.round(p[1]), w - 1, 1); }
    if (sleeve > 0 && from < sleeve) { const p = L.find((v) => v[2] >= sleeve) || L[0], w = W(p[2]); box(p[0], p[1], w + 1, q.tone(sl, -.18)); }
  }
  // a closed fist or an open palm of any size, seen from the side, from the front or from behind
  function hand(g, x, y, a, q, shape = 'fist', size = 7) {
    const c = Math.cos(a), s = Math.sin(a), sk = q.skin, hi = q.tone(sk, .25), lo = q.tone(sk, -.22), ln = q.tone(sk, -.45), OUT = q.out || '#16110d', n = Math.max(5, Math.round(size)), h = Math.floor(n / 2), side = Math.abs(c) > Math.abs(s) * .8, g0 = c < 0 ? -1 : 1;
    const R = (px, py, w, hh, col) => { g.fillStyle = col; g.fillRect(px, py, w, hh); }, X = Math.round(x), Y = Math.round(y), F = (px, w) => (g0 > 0 ? X + px : X - px - w + 1); // F: mirrored when looking left
    if (shape === 'palm') {
      if (side) { const t = Math.max(1, Math.round(n / 5)); R(F(-h - 1, h + 3), Y - h - 1, h + 3, n + 2, OUT); R(F(-h, h + 1), Y - h, h + 1, n, sk); R(F(-h, h + 1), Y - h, h + 1, 1, hi); R(F(-h, h + 1), Y + n - h - 1, h + 1, 1, lo); for (let i = 0; i < 4; i++) { const yy = Y - h - 1 + Math.round(i * (n + 1) / 4); R(F(1, 3), yy - 1, 3, t + 2, OUT); } for (let i = 0; i < 4; i++) { const yy = Y - h - 1 + Math.round(i * (n + 1) / 4); R(F(1, 2), yy, 2, t, i ? sk : hi); } }
      else { R(X - h - 1, Y - h - 1, n + 2, n + 2, OUT); R(X - h, Y - h, n, n, sk); R(X - h, Y - h, n, 1, hi); for (let i = 1; i < 4; i++) R(X - h + Math.round(i * n / 4), Y - h, 1, Math.ceil(n * .45), ln); R(X - h, Y + n - h - 1, n, 1, lo); if (s > 0) R(X - 1, Y + 1, 3, 1, lo); }
      return;
    }
    const cut = n > 6 ? 1 : 0; R(X - h - 1 + cut, Y - h - 1, n + 2 - cut * 2, n + 2, OUT); R(X - h - 1, Y - h - 1 + cut, n + 2, n + 2 - cut * 2, OUT); R(X - h, Y - h, n, n, sk); R(X - h, Y - h, n, Math.max(1, Math.round(n / 7)), hi); R(X - h, Y + n - h - Math.max(1, Math.round(n / 6)), n, Math.max(1, Math.round(n / 6)), lo);
    if (cut) for (const [px, py] of [[X - h, Y - h], [X - h + n - 1, Y - h], [X - h, Y - h + n - 1], [X - h + n - 1, Y - h + n - 1]]) R(px, py, 1, 1, OUT);
    if (side) { const kx = Math.round(n * .22); for (let i = 1; i < 4; i++) R(F(kx, h - kx + (n % 2)), Y - h + Math.round(i * n / 4), Math.max(1, h - kx + (n % 2)), 1, ln); R(F(kx - 1, 1), Y - h + 1, 1, n - 2, lo); R(F(-1, Math.ceil(n * .4)), Y + Math.round(n * .12), Math.ceil(n * .4), Math.max(1, Math.round(n / 5)), q.tone(sk, .1)); R(F(-1, Math.ceil(n * .4)), Y + Math.round(n * .12) + Math.max(1, Math.round(n / 5)), Math.ceil(n * .4), 1, ln); }
    else if (s > 0) { for (let i = 1; i < 4; i++) R(X - h + Math.round(i * n / 4), Y - 1, 1, h, ln); R(X - h + 1, Y - 1, n - 2, 1, lo); R(X - h + 1, Y + Math.round(n * .22), Math.ceil(n * .5), 1, hi); }
    else for (let i = 1; i < 4; i++) R(X - h + Math.round(i * n / 4), Y - h, 1, Math.ceil(n * .4), ln);
  }

  // the shoe at the end of a stretched leg: seen from the side it shows the sole, from the front the whole sole, from behind the heel
  function foot(g, x, y, a, q, size = 8) {
    const c = Math.cos(a), s = Math.sin(a), n = Math.max(6, Math.round(size)), h = Math.floor(n / 2), sh = q.shoe, hi = q.tone(sh, .28), lo = q.tone(sh, -.35), sole = '#c9b48a', X = Math.round(x), Y = Math.round(y), R = (px, py, w, hh, col) => { g.fillStyle = col; g.fillRect(px, py, w, hh); }, f = c < 0 ? -1 : 1, F = (px, w) => (f > 0 ? X + px : X - px - w + 1);
    if (Math.abs(c) > Math.abs(s) * .8) { const w = Math.ceil(n * .55); R(F(-w - 1, w + 4), Y - h - 2, w + 4, n + 3, '#16110d'); R(F(-w, w), Y - 1, w, h + 1, sh); R(F(-Math.ceil(w / 2), Math.ceil(w / 2)), Y - h - 1, Math.ceil(w / 2), n + 1, sh); R(F(-Math.ceil(w / 2), 1), Y - h - 1, 1, h, hi); R(F(-w, w), Y + h, w, 1, lo); R(F(0, 2), Y - h - 1, 2, n + 1, sole); for (let i = 1; i < n; i += 3) R(F(1, 1), Y - h - 1 + i, 1, 1, lo); }
    else if (s > 0) { R(X - h, Y - h - 1, n + 1, n + 3, '#16110d'); R(X - h + 1, Y - h, n - 1, n + 1, sole); R(X - h + 1, Y - h, n - 1, 1, '#e6d6b0'); for (let i = 2; i < n; i += 2) R(X - h + 2, Y - h + i, n - 3, 1, '#9a8458'); }
    else { R(X - h, Y - h - 1, n + 1, n + 1, '#16110d'); R(X - h + 1, Y - h, n - 1, n - 1, sh); R(X - h + 1, Y - h, n - 1, 1, hi); R(X - h + 1, Y + h - 2, n - 1, 1, lo); }
  }

  // ================= where the hands are =================
  // st = { t, wu, act, rec, a (facing), x (sent online), S }, H = { R, L: shoulders, hR, hL: resting hands } as { x, y, z }
  // answer: { R, L: { h: hand, sag, wave, phase, shape, size, a, fast }, bend: how far the upper body leans like rubber (px, + = forward) }
  const at = (a, d, z, side = 0) => ({ x: Math.cos(a) * d - Math.sin(a) * side, y: Math.sin(a) * d + Math.cos(a) * side * .7, z });
  const mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k) });

  function pistol(st, H) {
    const { t, wu, act, S, a } = st, d = (st.x && st.x[0]) || 0, end = wu + act, guard = { h: mix(H.hL, at(a, 6 * S, H.L.z - 3, 0), .6), shape: 'fist', size: 5 * S, a };
    const back = at(a, -27 * S, H.R.z + 1);
    if (t < wu) { const k = out(t / (wu * .72)), hold = clamp((t - wu * .72) / (wu * .28), 0, 1); return { R: { h: mix(H.hR, { ...back, x: back.x - Math.cos(a) * 3 * hold, y: back.y - Math.sin(a) * 3 * hold }, k), shape: 'fist', size: (5 + 2 * k) * S, a, sag: -3 * Math.sin(k * PI), wave: hold * 1.2, phase: t * 60 }, L: guard, bend: -6 * inOut(t / wu) }; }
    if (t < end) { const home = clamp(d / 30, 0, 1), ph = (st.x && st.x[1]) || 0, coming = ph === 2, h = at(a, d + 11 * S, lerp(H.R.z, 22, home)); h.x += H.R.x * (1 - home); return { R: { h, shape: 'fist', size: 7 * S, a, wave: coming ? 5.5 * clamp(d / 60, 0, 1) : ph === 1 ? 2.4 : 0, phase: t * 55, fast: coming ? 0 : 1 }, L: { ...guard, h: Math.abs(Math.cos(a)) > .5 ? at(a + PI, 7 * S, H.L.z - 5) : { x: H.L.x * 1.25, y: 0, z: H.L.z - 6 * S } }, bend: coming ? 1 : 5 }; }
    const q = t - end, k = inOut(q / .2), w = spring(q, 30, 9); return { R: { h: mix({ ...at(a, 9 * S + w * 9, H.R.z - 2) }, H.hR, k), shape: 'fist', size: 6 * S, a, sag: w * 4 }, L: { ...guard, h: mix({ x: H.L.x * 1.1, y: 0, z: H.L.z - 6 * S }, H.hL, k) }, bend: -5 * w };
  }

  // Gatling: every punch has its own moment, direction, reach, height and curve
  const GAT = { from: .4, gap: .08, dur: .16, n: 12, pull: 1.38, last: 1.56, on: 1.6, off: 1.7, home: 1.84, reach: 88,
    P: [[.02, 66, 2, 5], [-.3, 60, 7, -8], [.26, 63, -4, 9], [-.12, 70, 9, -5], [.4, 58, 3, 12], [-.42, 61, -3, -11], [.1, 69, 11, 7], [-.22, 64, 0, -9], [.33, 62, 8, 10], [-.05, 72, -5, -4], [.18, 65, 5, 8], [-.36, 63, 10, -12]] };
  // T, D = start and length of every punch. Jet Gatling: 22 punches, each a little quicker than the one before, then both fists
  const timed = (G) => { let t = G.from; G.T = []; G.D = []; for (let i = 0; i < G.n; i++) { const k = i / (G.n - 1); G.T.push(t); G.D.push(lerp(G.dur, G.dur2 || G.dur, k)); t += lerp(G.gap, G.gap2 || G.gap, k); } return G; };
  timed(GAT);
  const JGAT = timed({ from: .26, gap: .062, gap2: .038, dur: .125, dur2: .085, n: 22, pull: 1.4, last: 1.53, on: 1.55, off: 1.65, home: 1.76, both: 1, jet: 1, P: Array.from({ length: 22 }, (_, i) => [[.04, -.34, .28, -.14, .42, -.45, .12, -.24, .35, -.05, .2][i % 11] * (i > 10 ? -1 : 1), 62 + (i * 7) % 13, ((i * 5) % 17) - 5, (i % 2 ? -1 : 1) * (5 + (i * 3) % 9)]) });
  const RHYTHM = { 'cast:gumgatling': GAT, 'cast:jetgatling': JGAT };
  const extend = (q) => (q < 0 || q > 1 ? 0 : q < .4 ? out(q / .4) : q < .54 ? 1 : 1 - inOut((q - .54) / .46));
  // aim = distance of the enemy in front: fists stop on it instead of going through
  function gatHand(who, t, a, S, H, aim = 66, GAT = RHYTHM['cast:gumgatling']) { // which punch is this arm throwing now?
    const cocked = at(a, 7 * S, H[who].z - 2, who === 'R' ? 4 * S : -4 * S); let best = null;
    for (let i = who === 'R' ? 0 : 1; i < GAT.n; i += 2) { const q = (t - GAT.T[i]) / GAT.D[i]; if (q >= 0 && q < 1) best = [i, q]; }
    if (!best) return { h: cocked, shape: 'fist', size: 6 * S, a }; const [i, q] = best, [da, r, z, c] = GAT.P[i], e = extend(q); return { h: mix(cocked, at(a + da * clamp(48 / aim, .55, 1.15), (aim + r - 66) * (1 + Math.abs(da) * .1), 22 + z), e), sag: c * Math.sin(e * PI * .5) * (q < .5 ? 1 : -.7), shape: 'fist', size: 7 * S, a: a + da, fast: q < .45 ? 1 : 0, jet: GAT.jet, i };
  }
  const gatling = (G) => (st, H) => {
    const { t, S, a } = st, aim = (st.x && st.x[0]) || 66, end = Math.max(46, aim + 4);
    if (t < G.from) { const k = inOut(t / (G.from * .8)), sh = Math.sin(t * 60) * 1.2 * k; return { R: { h: mix(H.hR, at(a, -7 * S + sh, H.R.z - 1, 5 * S), k), shape: 'fist', size: (5 + k) * S, a }, L: { h: mix(H.hL, at(a, 8 * S - sh, H.L.z - 1, -4 * S), k), shape: 'fist', size: (5 + k) * S, a }, bend: -3 * k }; }
    if (t < G.pull) { const f = { R: gatHand('R', t, a, S, H, aim, G), L: gatHand('L', t, a, S, H, aim, G), bend: G.jet ? 4 + Math.sin(t * 62) * (2 + 3 * (t - G.from) / (G.pull - G.from)) : 3 + Math.sin(t * 39) * 2 }; f.ghosts = (G.jet ? [.022, .044, .066] : [.032, .064]).filter((d) => t - d > G.from).map((d) => ({ R: gatHand('R', t - d, a, S, H, aim, G), L: gatHand('L', t - d, a, S, H, aim, G) })); return f; }
    const twin = (f) => { if (G.both) f.L = { ...f.R, h: { ...f.R.h, x: f.R.h.x + Math.sin(a) * 9 * S, y: f.R.h.y - Math.cos(a) * 5 * S, z: f.R.h.z - 7 * S }, phase: (f.R.phase || 0) + 2 }; if (G.jet) f.R.jet = f.L.jet = 1; return f; };
    const L = { h: at(a, -5 * S, H.L.z - 4, -3 * S), shape: 'fist', size: 6 * S, a }, cock = at(a, -24 * S, H.R.z + 2);
    if (t < G.last) { const k = out((t - G.pull) / (G.last - G.pull - .03)); return twin({ R: { h: mix(at(a, 7 * S, H.R.z), cock, k), shape: 'fist', size: (7 + 2 * k) * S, a, wave: k * 1.2, phase: t * 60 }, L, bend: lerp(3, -7, k) }); }
    if (t < G.home) { const k = t < G.on + .02 ? into((t - G.last) / (G.on + .02 - G.last)) : 1, b = clamp((t - G.off) / (G.home - G.off), 0, 1); return twin({ R: { h: mix(mix(cock, at(a, end, 22), k), at(a, 8 * S, H.R.z), inOut(b)), shape: 'fist', size: 9 * S, a, fast: b || k < .3 ? 0 : 1, wave: b ? 6 * (1 - b) : 0, phase: t * 55 }, L, bend: b ? 2 : lerp(-7, 7, k) }); }
    const q = t - G.home, k = inOut(q / .22), w = spring(q, 28, 9); return { R: { h: mix(at(a, 8 * S + w * 7, H.R.z), H.hR, k), shape: 'fist', size: 6 * S, a, sag: w * 3 }, L: { ...L, h: mix(L.h, H.hL, k) }, bend: -4 * w };
  };

  // Bazooka: both arms far behind, body bent back like a bow, then two palms at once
  const BAZ = { full: .46, go: .66, on: .72, off: .84, home: 1.06, reach: 72 };
  function bazooka(st, H) {
    const { t, S, a } = st, B = BAZ, two = (d, z, w) => ({ R: at(a, d, z, w * S), L: at(a, d, z - 1, -w * S) }), back = two(-50 * S, H.R.z + 4, 4), front = two((st.x && st.x[0]) || B.reach, 22, 5);
    if (t < B.go) { const k = out(t / B.full), sh = t > B.full ? Math.sin(t * 90) * 1.3 : 0, arm = (n) => ({ h: mix(H['h' + n], { ...back[n], z: back[n].z + sh }, k), shape: k > .5 ? 'palm' : 'fist', size: (5 + 3 * k) * S, a: a, sag: (n === 'R' ? -4 : 4) * Math.sin(k * PI), wave: t > B.full ? 1.6 : 0, phase: t * 70 }); return { R: arm('R'), L: arm('L'), bend: -13 * inOut(t / B.full) }; }
    if (t < B.home) { const k = into((t - B.go) / (B.on - B.go)), b = inOut((t - B.off) / (B.home - B.off)), rest = two(9 * S, H.R.z - 2, 3), arm = (n) => ({ h: mix(mix(back[n], front[n], k), rest[n], b), shape: 'palm', size: 9 * S, a, fast: b || k < .3 ? 0 : 1, wave: b ? 7 * (1 - b) * Math.sin(b * PI) * 1.5 : k >= 1 ? 1.5 : 0, phase: t * 50 + (n === 'R' ? 0 : 2) }); return { R: arm('R'), L: arm('L'), bend: b ? lerp(9, 3, b) : lerp(-13, 9, k) }; }
    const q = t - B.home, k = inOut(q / .25), w = spring(q, 24, 7), arm = (n) => ({ h: mix(at(a, 9 * S + w * 8, H[n].z - 3, n === 'R' ? 3 : -3), H['h' + n], k), shape: 'palm', size: 6 * S, a, sag: w * 4 }); return { R: arm('R'), L: arm('L'), bend: -6 * w };
  }

  // ================= GEAR 2 =================
  // Jet Pistol: the arm is squeezed short and thick against the shoulder, then it is simply there
  function jetPistol(st, H) {
    const { t, wu, act, S, a } = st, d = (st.x && st.x[0]) || 0, ph = (st.x && st.x[1]) || 0, end = wu + act, off = { h: { x: H.L.x * (Math.abs(Math.cos(a)) > .5 ? 0 : 1.3) - Math.cos(a) * 9 * S, y: 0, z: H.L.z - 6 * S }, shape: 'fist', size: 5 * S, a };
    if (t < wu) { const k = out(t / (wu * .8)), sh = Math.sin(t * 150) * .8 * k; return { R: { h: mix(H.hR, at(a, -13 * S + sh, H.R.z + 1), k), shape: 'fist', size: (5 + 2 * k) * S, a, thick: 1 + .5 * k, jet: 1 }, L: { ...off, h: mix(H.hL, at(a, 7 * S, H.L.z - 1), k) }, bend: -7 * k }; }
    if (t < end) { const k = clamp(d / 24, 0, 1), back = ph === 2, h = at(a, d + 11 * S, lerp(H.R.z, 22, k)); h.x += H.R.x * (1 - k); return { R: { h, shape: 'fist', size: 8 * S, a, jet: 1, fast: back ? 0 : 1, wave: back ? 4 * clamp(d / 50, 0, 1) : ph === 1 ? 2 : 0, phase: t * 90 }, L: off, bend: back ? 2 : 8 }; }
    const q = t - end, k = inOut(q / .14), w = spring(q, 40, 13); return { R: { h: mix(at(a, 9 * S + w * 7, H.R.z - 2), H.hR, k), shape: 'fist', size: 6 * S, a, sag: w * 3 }, L: { ...off, h: mix(off.h, H.hL, k) }, bend: -4 * w };
  }
  // Jet Stamp: one leg far behind, body low; then the pirate leaves the ground and the leg stretches out sole first
  const STAMP = { back: .3, go: .42, on: .47, off: .6, home: .78, land: .82, reach: 88, leap: 30 };
  function jetStamp(st, H) {
    const { t, S, a } = st, B = STAMP, c = Math.cos(a), side = Math.abs(c) > .5, rest = { x: H.G.x + c * 3, y: 0, z: 2 }, back = at(a, -38 * S, 13 * S), reach = (st.x && st.x[0]) || B.reach, front = at(a, reach, 22 * S);
    const arms = (k, z = 0) => ({ R: { h: mix(H.hR, side ? { x: -c * 13 * S, y: 0, z: H.R.z + 5 * S + z } : { x: H.R.x * 2.3, y: 0, z: H.R.z + 4 * S + z }, k), shape: 'fist', size: 5 * S, a }, L: { h: mix(H.hL, side ? { x: c * 11 * S, y: 0, z: H.L.z - 2 * S + z } : { x: H.L.x * 2.3, y: 0, z: H.L.z + 4 * S + z }, k), shape: 'fist', size: 5 * S, a } });
    if (t < B.go) { const k = out(t / B.back), sh = t > B.back ? Math.sin(t * 120) * 1.2 : 0; return { ...arms(k), leg: { h: mix(rest, { ...back, z: back.z + sh }, k), size: (6 + 2 * k) * S, a, sag: 5 * Math.sin(k * PI), wave: t > B.back ? 1.4 : 0, phase: t * 80, jet: 1 }, bend: 7 * inOut(t / B.back) }; }
    if (t < B.home) { const k = into((t - B.go) / (B.on - B.go)), b = inOut((t - B.off) / (B.home - B.off)); return { ...arms(1, 4), leg: { h: mix(mix(back, front, k), { x: H.G.x + c * 6, y: 0, z: 8 }, b), size: 10 * S, a, jet: 1, fast: b || k < .3 ? 0 : 1, wave: b ? 6 * Math.sin(b * PI) : k >= 1 ? 1.5 : 0, phase: t * 60 }, bend: b ? lerp(-9, 2, b) : lerp(7, -9, k) }; }
    const q = t - B.home, k = inOut(q / .2), w = spring(Math.max(0, t - B.land), 26, 8); return { ...arms(1 - k), leg: q < .12 ? { h: mix({ x: H.G.x + c * 6, y: 0, z: 8 }, rest, q / .12), size: 7 * S, a } : null, bend: 5 * w * (t > B.land ? 1 : 0), tall: t > B.land ? Math.round(-2 * w) : 0 };
  }
  // the transformation: low, one fist on the ground, the whole body pumping like a heart; then it stands up in a wall of steam
  function gearOn(st, H) {
    const { t, wu, S } = st, k = inOut(t / (wu * .4)), c = Math.cos(st.a) < 0 ? -1 : 1, beat = t < wu ? Math.max(0, Math.sin(t / wu * PI * 6)) * k : 0;
    if (t < wu) return { R: { h: mix(H.hR, { x: H.R.x + c * 9 * S, y: 2, z: 3 * S }, k), shape: 'fist', size: (5 + beat * 2) * S, a: PI / 2, thick: 1 + beat * .6 }, L: { h: mix(H.hL, { x: H.L.x - c * 5 * S, y: 0, z: 12 * S }, k), shape: 'fist', size: 5 * S, a: st.a, thick: 1 + beat * .3 }, bend: 5 * k * (Math.abs(Math.cos(st.a)) > .5 ? 1 : .4), tall: -Math.round(beat * 2) };
    const q = t - wu, w = spring(q, 28, 7), j = inOut(q / .3); return { R: { h: mix({ x: H.R.x + 9 * S, y: 0, z: H.R.z - 2 * S }, H.hR, j), shape: 'fist', size: (7 - j) * S, a: st.a }, L: { h: mix({ x: H.L.x - 9 * S, y: 0, z: H.L.z - 2 * S }, H.hL, j), shape: 'fist', size: (7 - j) * S, a: st.a }, bend: -5 * w, tall: Math.round(3 * w) };
  }
  const gearOff = (st) => ({ bend: 6 * Math.sin(clamp(st.t / (st.wu + st.act + st.rec), 0, 1) * PI), tall: -Math.round(2 * Math.sin(clamp(st.t / .4, 0, 1) * PI)) });

  // ---------------- small elastic moments ----------------
  // after standing still a while: a long stretch to the sky, then snap
  function idle(t, S, H) { const T = 6.4, u = t % T; if (u > 1.75) return null; const up = u < .8 ? inOut(u / .8) : u < 1.25 ? 1 : 1 - inOut((u - 1.25) / .1), w = u > 1.35 ? spring(u - 1.35, 30, 8) : 0, top = { x: H.L.x + Math.sin(u * 5) * 3 * up - 2, y: 0, z: H.L.z + 34 * S }; return { L: { h: mix(H.hL, top, up), shape: up > .4 ? 'palm' : 'fist', size: (5 + up) * S, a: -PI / 2, wave: up >= 1 ? 1.5 : 0, phase: u * 30, sag: w * 5 }, bend: 0, tall: Math.round(3 * up - 3 * w) }; }
  // the last thing drawn goes home elastically if an ability is cut short
  function snap(t, last, H) { const k = inOut(t / .16), w = spring(t, 30, 10), o = { bend: -4 * w }; for (const n of ['R', 'L']) if (last[n]) o[n] = { ...last[n], h: mix(last[n].h, H['h' + n], k), wave: 5 * (1 - k), phase: t * 60, fast: 0 }; return o; }

  const MOVES = { 'cast:gumpistol': pistol, 'cast:gumgatling': gatling(GAT), 'cast:gumbazooka': bazooka, 'cast:jetpistol': jetPistol, 'cast:jetgatling': gatling(JGAT), 'cast:jetstamp': jetStamp, 'cast:gear2on': gearOn, 'cast:gear2off': gearOff };
  const frame = (clip, st, H) => MOVES[clip](st, H);
  const flatHome = (S) => ({ R: { x: 0, y: 0, z: 23 * S }, L: { x: 0, y: 0, z: 23 * S }, G: { x: 0, y: 0, z: 12 * S }, hR: { x: 6 * S, y: 0, z: 17 * S }, hL: { x: -6 * S, y: 0, z: 17 * S } });

  // ================= gameplay (only for your own pirate) =================
  // a fist is a round spot at the end of the arm; near enemies are caught by the arm itself
  const touches = (t, p, h, r) => { const l = Math.hypot(h.x, h.y) || 1, k = clamp(((t.x - p.x) * h.x + (t.y - p.y) * h.y) / (l * l), .12, 1); return Math.hypot(t.x - p.x - h.x * k, t.y - p.y - h.y * k) < t.r + r; };
  function tick(p, m, dt, g) {
    const GAT = RHYTHM[m.clip];
    const S = p.scale || 1, st = { t: p.t, wu: m.wu, act: m.act, rec: m.rec, a: p.face, x: m.x, S }; m.hs = m.hs || {}; m.sn = m.sn || {};
    const once = (k, f) => { if (!m.sn[k]) { m.sn[k] = 1; f(); } }, strike = (id, h, r, mm, big, first) => { const set = m.hs[id] = m.hs[id] || new Set(); for (const t of g.targets()) { if (set.has(t) || (first && set.size) || !touches(t, p, h, r)) continue; set.add(t); g.hit(t, { ...m, ...mm }, big ? p.face : Math.atan2(t.y - p.y, t.x - p.x)); if (big !== 2) (GAT && GAT.jet ? g.jetHit : g.punch)(t.x - Math.cos(p.face) * 5, t.y - 22, big || 0); } };
    if (m.parts === 'gear') { once('start', () => (m.on ? g.pump(m.wu) : g.sigh())); if (p.t < m.wu && m.on) g.steam(p, dt, 10 + 50 * p.t / m.wu); if (p.t >= m.wu) once('now', () => (m.on ? g.gearOn(m.on) : g.gearOff())); return; }
    if (m.parts === 'jetstamp') {
      const B = STAMP, c = Math.cos(p.face), s = Math.sin(p.face); once('pull', () => g.stretch(.3)); if (p.t < B.go) { let b = B.reach; for (const t of g.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y) - B.leap, w = Math.atan2(t.y - p.y, t.x - p.x) - p.face; if (d < 108 && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < .5) b = Math.min(b, d - t.r); } m.x = [Math.round(clamp(b, 40, B.reach))]; }
      if (p.t >= B.go) once('go', () => { g.fling(2); g.burst(p.x, p.y, 10 * S, 9, .8); }); if (p.t >= B.go && p.t < B.on + .02) { const v = B.leap / (B.on + .02 - B.go) * dt; g.walk(p, c * v, s * v); }
      if (p.t > B.on && p.t < B.off) { once('hitfx', () => g.jetBoom(p.x + c * (m.x[0] + 4), p.y + s * (m.x[0] + 4) - 20, p.face)); strike('leg', at(p.face, m.x[0] + 12, 22), 14, {}, 2); }
      if (p.t > B.land) once('land', () => { g.land(p.x, p.y); g.burst(p.x, p.y, 4, 8, .7); }); return;
    }
    if (m.parts === 'pistol') { const jet = m.clip === 'cast:jetpistol'; once('pull', () => g.stretch(jet ? .1 : .24)); if (m.ph === 'out') once('go', () => { g.fling(jet ? 3 : 1); if (jet) g.burst(p.x - Math.cos(p.face) * 6, p.y, 24 * S, 6, .7); }); BARA.reach(p, m, dt, { ...g, swish() {}, pop() {}, clack: () => g.snap(), impact: (x, y, b) => (b ? (jet ? g.jetHit(x, y, 1) : g.punch(x, y, 1)) : g.impact(x, y, 0)) }); if (m.x) m.x[1] = m.ph === 'back' ? 2 : m.ph === 'hit' ? 1 : 0; if (jet && m.ph === 'done') once('home', () => g.burst(p.x, p.y, 24 * S, 4, .5)); return; }
    // how far is the enemy in front? the fists will stop there
    const aimAt = (far, near, max) => { let b = max; for (const t of g.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y), w = Math.atan2(t.y - p.y, t.x - p.x) - p.face; if (d < far && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < .55) b = Math.min(b, d - t.r); } m.x = [Math.round(clamp(b, near, max))]; };
    if (m.parts === 'gatling') {
      if (p.t < GAT.last) aimAt(92, 34, 68);
      const H = flatHome(S); once('pull', () => g.stretch(.3)); if (p.lock && p.lock.alive && p.t < GAT.last) { const w = Math.atan2(p.lock.y - p.y, p.lock.x - p.x) - p.face, d = Math.atan2(Math.sin(w), Math.cos(w)); p.face += clamp(d, -1.4 * dt, 1.4 * dt); }
      for (let i = 0; i < GAT.n; i++) { const q = (p.t - GAT.T[i]) / GAT.D[i]; if (q >= 0) once('g' + i, () => { if (!GAT.jet || i % 2 === 0) g.fling(0, i); }); if (q > (GAT.jet ? .12 : .22) && q < (GAT.jet ? .7 : .56)) strike(i, gatHand(i % 2 ? 'L' : 'R', p.t, p.face, S, H, m.x[0], GAT).h, 10, { m: 1, stag: m.stag, knock: m.knock }, 0); }
      if (p.t > GAT.pull) once('pull2', () => g.stretch(.12)); if (p.t > GAT.last) once('go2', () => { g.fling(GAT.jet ? 3 : 1); if (GAT.jet) g.burst(p.x, p.y, 22 * S, 10, .9); }); if (GAT.jet && p.t > GAT.from && p.t < GAT.pull) g.steam(p, dt, 12 + 34 * (p.t - GAT.from)); if (p.t > GAT.on && p.t < GAT.off) strike('end', at(p.face, Math.max(46, m.x[0] + 8), 22), GAT.both ? 17 : 14, { m: m.rig.last, stag: m.rig.lastStag, knock: m.rig.lastKnock }, 1); if (p.t > GAT.home) once('home', () => g.snap()); return;
    }
    if (m.parts === 'bazooka') {
      if (p.t < BAZ.go) aimAt(96, 40, BAZ.reach); once('pull', () => g.stretch(.46)); if (p.t > BAZ.go) once('go', () => g.fling(2)); if (p.t > BAZ.on - .02 && p.t < BAZ.off) { once('hitfx', () => g.boom(p.x + Math.cos(p.face) * (m.x[0] + 4), p.y + Math.sin(p.face) * (m.x[0] + 4) - 20, p.face)); strike('two', at(p.face, m.x[0] + 14, 22), 17, {}, 2); } if (p.t > BAZ.home) once('home', () => g.snap());
    }
  }
  return { GAT, JGAT, BAZ, STAMP, path, limb, hand, foot, frame, idle, snap, spring, tick, MOVES };
})();
