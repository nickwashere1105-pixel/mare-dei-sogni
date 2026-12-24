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
  const JGAT = timed({ from: .44, gap: .062, gap2: .038, dur: .125, dur2: .085, n: 22, pull: 1.58, last: 1.71, on: 1.73, off: 1.83, home: 1.94, both: 1, jet: 1, P: Array.from({ length: 22 }, (_, i) => [[.04, -.34, .28, -.14, .42, -.45, .12, -.24, .35, -.05, .2][i % 11] * (i > 10 ? -1 : 1), 62 + (i * 7) % 13, ((i * 5) % 17) - 5, (i % 2 ? -1 : 1) * (5 + (i * 3) % 9)]) });
  // Gigant Gatling: 9 giant punches, each fist swells while it flies and shrinks coming back; the last one is the biggest
  const GGAT = timed({ from: .6, gap: .185, gap2: .125, dur: .36, dur2: .27, n: 9, pull: 2.0, last: 2.34, on: 2.38, off: 2.52, home: 2.74, giant: [16, 34, 52], hit: 17, endHit: 25, pad: 12, far: 118, max: 84, P: [[.05, 66, 3, 6], [-.38, 62, 10, -12], [.34, 64, -6, 13], [-.14, 70, 12, -8], [.46, 61, 4, 15], [-.48, 63, -5, -14], [.16, 70, 13, 9], [-.28, 65, 2, -11], [.38, 66, 9, 13]] });
  const RHYTHM = { 'cast:gumgatling': GAT, 'cast:jetgatling': JGAT, 'cast:giantgatling': GGAT };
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
  // Jet Bazooka: both arms far behind, then two open palms too fast to see. The feet never move. on = the blow lands; reach = how far, see = how far it looks for somebody
  const JBAZ = { on: .49, off: .6, reach: 116, see: 132 };
  // ================= GEAR 3 =================
  // giants grow less than their body: their fists are already big
  const gs = (S) => 1 + (S - 1) * .45, R3 = { rest: 8, gun: 46 };
  const sideOf = (a) => Math.abs(Math.cos(a)) > .5;
  // the giant fist resting on the ground, behind when seen from the side, beside the body otherwise
  const resting = (a, S, H, n = R3.rest * gs(S), lag = 0) => (n < 11 * S && H && H.hR ? { ...H.hR } : sideOf(a) ? { ...at(a, -(21 * S + lag), n * .46) } : { x: (Math.sign(H.R.x) || 1) * 23 * S, y: 1 + lag * .3, z: n * .46 });
  // how a pirate with a giant arm stands, walks, runs, blocks and gets hit. mode comes from the state, size = 0-1 how much air is in
  function heavy(mode, t, st, H, air = 1) {
    const { S, a } = st, N = R3.rest * gs(S), c = Math.cos(a) < 0 ? -1 : 1, side = sideOf(a), n = lerp(7, N, air), L = { shape: 'fist', size: 5 * S, a }, br = Math.sin(t * 1.9), base = { giant: n, w: n * .6, shape: 'fist', behind: 1 };
    const down = side ? Math.atan2(.55, -c) : PI / 2;
    if (mode === 'walk') { const p = Math.sin(t * 6.2), h = resting(a, S, H, n, 4 + 4 * p); return { R: { ...base, h, a: down, sag: -3 }, L: { ...L, h: { x: side ? c * (7 + 4 * p) * S : H.L.x * 1.5, y: 0, z: H.L.z - 7 * S } }, bend: side ? 5 + p * 1.5 : 2 }; }
    if (mode === 'run') { const p = Math.sin(t * 9.5), h = side ? { x: -c * 11 * S, y: 0, z: (47 + p * 2.5) * S } : { x: (Math.sign(H.R.x) || 1) * 12 * S, y: -2, z: (46 + p * 2.5) * S }; return { R: { ...base, h, a: side ? (c > 0 ? 0 : PI) : a, sag: side ? c * 7 : 5 }, L: { ...L, h: { x: side ? c * (4 + 9 * p) * S : H.L.x * 1.4, y: 0, z: H.L.z - 5 * S } }, bend: side ? 7 : 3 }; }
    if (mode === 'dodge') { const h = side ? { x: -c * 27 * S, y: 0, z: n * .62 } : { x: (Math.sign(H.R.x) || 1) * 20 * S, y: -8 * Math.sign(Math.sin(a)), z: n * .7 }; return { R: { ...base, h, a: side ? (c > 0 ? 0 : PI) : a, sag: c * 5 }, L: { ...L, h: at(a, 10 * S, H.L.z - 6 * S) }, bend: 8 }; }
    if (mode === 'guard') return { R: { ...base, behind: 0, h: { ...at(a, 19 * S, 17 * S + br * .6) }, a, sag: 0 }, L: { ...L, h: at(a, 6 * S, H.L.z - 6 * S) }, bend: -2 };
    if (mode === 'hurt') { const k = Math.min(1, t * 6), w = spring(t, 22, 5); return { R: { ...base, h: { x: -c * (20 + 6 * k) * S, y: 0, z: n * .46 + 16 * k * Math.max(0, w) }, a: down, wave: 3 * w, phase: t * 40 }, L: { ...L, h: { x: -c * 5 * S, y: 0, z: H.L.z } }, bend: -8 * w }; }
    const shift = Math.sin(t * .8); return { R: { ...base, h: resting(a, S, H, n, shift * 1.5), a: down, giant: n + br * .8, sag: -4 }, L: { ...L, h: { x: side ? c * 7 * S : H.L.x * 1.5, y: 0, z: H.L.z - 8 * S + br } }, bend: side ? 3 + shift : shift * 1.5 }; // the weight goes from one foot to the other
  }
  // Elephant Gun
  function elephant(st, H) {
    const { t, wu, act, S, a } = st, d = (st.x && st.x[0]) || 0, ph = (st.x && st.x[1]) || 0, end = wu + act, G = R3.gun * gs(S), N = R3.rest * gs(S), rest = resting(a, S, H), back = at(a, -44 * S, 30 * S), off = { shape: 'fist', size: 5 * S, a }, arm = { shape: 'fist', behind: 0 };
    if (t < wu) { const k = inOut(t / (wu * .55)), hold = clamp((t - wu * .6) / (wu * .4), 0, 1), sh = Math.sin(t * 70) * hold * 1.1, h = mix(rest, back, k), n = lerp(N, G, inOut((t - .1) / (wu * .7))); return { R: { ...arm, behind: 1, h: { ...h, x: h.x - Math.cos(a) * 5 * hold, y: h.y - Math.sin(a) * 4 * hold, z: h.z + Math.sin(k * PI) * 14 + sh }, giant: n, w: n * .52, a: sideOf(a) ? (Math.cos(a) > 0 ? 0 : PI) : a, sag: -4 * k, bulge: hold ? null : (t / wu * 1.5) }, L: { ...off, h: mix(H.hL, at(a, 13 * S, H.L.z + 1), k), shape: k > .5 ? 'palm' : 'fist', size: 6 * S }, bend: -9 * k - 3 * hold }; }
    if (t < end) { const k = clamp(d / 40, 0, 1), home = ph === 2, h = at(a, d + 20 * gs(S), lerp(26 * S, 23, k)), n = home ? lerp(N, G, clamp(d / 90, 0, 1)) : G; h.x += H.R.x * (1 - k); return { R: { ...arm, h, giant: ph === 1 ? n * 1.06 : n, w: n * .5, a, wave: home ? 5 * clamp(d / 70, 0, 1) : ph === 1 ? 2.5 : 0, phase: t * 45, wind: home ? 0 : 1 }, L: { ...off, h: at(a + PI, 9 * S, H.L.z - 4 * S) }, bend: home ? 3 : 11 }; }
    const q = t - end, k = inOut(q / .3), w = spring(q, 17, 4.5); return { R: { ...arm, behind: k > .12 ? 1 : 0, h: { ...mix(at(a, 18 * S, 24 * S), rest, k), z: lerp(24 * S, rest.z, into(q / .3)) + Math.sin(clamp(q / .3, 0, 1) * PI) * 16 }, giant: lerp(N * 1.1, N, k), w: N * .6, a: sideOf(a) ? (Math.cos(a) > 0 ? 0 : PI) : a, sag: w * 3 }, L: { ...off, h: mix(at(a + PI, 9 * S, H.L.z - 4 * S), H.hL, k) }, bend: -9 * w };
  }
  const gigant = (f) => (st, H) => { const F = f(st, H), S = st.S, [n0, n1, n2] = GGAT.giant.map((v) => v * gs(S)), t = st.t, end = t > GGAT.pull, N = R3.rest * gs(S); const swell = (e) => { if (!e) return; const d = Math.hypot(e.h.x, e.h.y); e.giant = t < GGAT.from ? lerp(e === F.R ? N : 8, n0 * 1.35, inOut(t / GGAT.from)) : lerp(n0, n1, clamp(d / 46, 0, 1)); e.w = e.giant * .5; e.behind = d < 19 ? 1 : 0; e.wind = d > 30 ? e.fast : 0; e.fast = 0; }; swell(F.R); swell(F.L); if (F.ghosts) { F.ghosts.length = 1; F.ghosts.forEach((G) => { swell(G.R); swell(G.L); }); }
    if (end) { const k = inOut((t - GGAT.pull) / .22), b = inOut((t - GGAT.off) / .5); if (F.R) { F.R.giant = lerp(lerp(n1, n2, k), N, b); F.R.w = F.R.giant * .5; F.R.behind = t < GGAT.last ? 1 : 0; } if (F.L) { F.L.giant = lerp(n0, 8, k); F.L.w = F.L.giant * .5; if (F.L.giant < 9) F.L.giant = null; } if (t > GGAT.home) { const q = inOut((t - GGAT.home) / .4), rest = resting(st.a, S, H); F.R = { ...F.R, h: { ...mix(at(st.a, 16 * S, 24 * S), rest, q), z: lerp(24 * S, rest.z, q) + Math.sin(q * PI) * 14 }, giant: N, w: N * .6, behind: q > .5 ? 1 : 0, wave: 0, sag: 0 }; } } F.bend = (F.bend || 0) * 1.35; return F; };
  // thumb in the mouth, one deep breath, and the arm swells in three gulps; then it falls to the ground with all its weight
  function gear3On(st, H) {
    const { t, wu, S, a } = st, c = Math.cos(a) < 0 ? -1 : 1, side = sideOf(a), N = R3.rest * gs(S) * 1.12, mouth = 33 * S, k = inOut(t / (wu * .22)), g = clamp((t - wu * .28) / (wu * .72), 0, 1), gulp = clamp((Math.floor(g * 3) + inOut(clamp((g * 3) % 1 * 1.6, 0, 1))) / 3, 0, 1), n = lerp(6 * S, N, t < wu ? gulp : 1), L = { h: side ? { x: -c * 6 * S, y: 0, z: 13 * S } : { x: H.L.x * 1.4, y: 0, z: 14 * S }, shape: 'fist', size: 5 * S, a };
    if (t < wu) { const h = side ? { x: c * (6 * S + n * .5), y: 0, z: mouth - 2 - n * .22 } : { x: (Math.sign(H.R.x) || 1) * n * .12, y: 2, z: mouth - 6 - n * .44 }; return { R: { h: mix(H.hR, h, k), giant: g > 0 ? n : null, size: 6 * S, w: Math.max(4, n * .5), shape: 'fist', a: side ? a : PI / 2, sag: side ? c * (7 + n * .12) : -5, behind: side ? 1 : 0, thumb: g > 0 && side ? 1 : 0, bulge: g > 0 && g < 1 ? (g * 3) % 1 : null }, L: { ...L, h: mix(H.hL, L.h, k) }, bend: -5 * k - 2 * Math.sin(g * PI * 6), puff: g > 0 ? 1 : 0, tall: -Math.round(k) }; }
    const q = t - wu, f = clamp(q / .2, 0, 1), rest = resting(a, S, H), from = side ? { x: c * (7 * S + N * .5), y: 0, z: mouth } : { x: 0, y: 2, z: mouth - N * .4 }, w = spring(q - .2, 20, 6) * (q > .2 ? 1 : 0); return { R: { h: { ...mix(from, rest, inOut(f)), z: lerp(from.z, rest.z, f ** 2) + Math.sin(f * PI) * 26 * S }, giant: lerp(N, R3.rest * gs(S), f), w: N * .5, shape: 'fist', a: side ? Math.atan2(.55, -c) : PI / 2, behind: f > .4 ? 1 : 0, sag: 4 * w }, L: { ...L, h: mix(L.h, H.hL, f) }, bend: 6 * w + 4 * Math.sin(f * PI), tall: Math.round(-2 * w) };
  }
  function gear3Off(st, H) { const { t, S, a } = st, T = st.wu + st.act + st.rec, k = clamp(t / (T * .8), 0, 1), n = lerp(R3.rest * gs(S), 7, inOut(k)), rest = resting(a, S, H, n), fl = (1 - k) * 5; return { R: { h: { ...mix(rest, H.hR, inOut((k - .5) * 2)), x: mix(rest, H.hR, inOut((k - .5) * 2)).x + Math.sin(t * 46) * fl * .6, z: rest.z + Math.abs(Math.sin(t * 33)) * fl }, giant: n > 9 ? n : null, w: Math.max(4, n * .6), size: 6 * S, shape: 'fist', a: PI / 2, behind: 1, wave: fl, phase: t * 60 }, bend: 4 * Math.sin(k * PI) }; }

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

  const MOVES = { 'cast:gumpistol': pistol, 'cast:gumgatling': gatling(GAT), 'cast:gumbazooka': bazooka, 'cast:jetpistol': jetPistol, 'cast:jetgatling': gatling(JGAT), 'cast:jetbazooka': bazooka, 'cast:gear2on': gearOn, 'cast:gear2off': gearOff, 'cast:elephantgun': elephant, 'cast:grizzlymagnum': elephant, 'cast:giantgatling': gigant(gatling(GGAT)), 'cast:gear3on': gear3On, 'cast:gear3off': gear3Off };
  // how big the last blow is when it lands (for the hitbox of giants)
  const frame = (clip, st, H) => MOVES[clip](st, H);
  const flatHome = (S) => ({ R: { x: 0, y: 0, z: 23 * S }, L: { x: 0, y: 0, z: 23 * S }, G: { x: 0, y: 0, z: 12 * S }, hR: { x: 6 * S, y: 0, z: 17 * S }, hL: { x: -6 * S, y: 0, z: 17 * S } });

  // ================= gameplay (only for your own pirate) =================
  // a fist is a round spot at the end of the arm; near enemies are caught by the arm itself
  const touches = (t, p, h, r) => { const l = Math.hypot(h.x, h.y) || 1, k = clamp(((t.x - p.x) * h.x + (t.y - p.y) * h.y) / (l * l), .12, 1); return Math.hypot(t.x - p.x - h.x * k, t.y - p.y - h.y * k) < t.r + r; };
  // where a leap comes down: as near as possible to where he wants to go, but never on a rock
  const landing = (p, g, go, lo, hi) => { const c = Math.cos(p.face), s = Math.sin(p.face), free = (u) => ![[0, 0], [7, 0], [-7, 0], [0, 5], [0, -5]].some(([a, b]) => g.solid(p.x + c * u + a, p.y + s * u + b)); for (let e = 0; e < 90; e += 3) for (const u of [go + e, go - e]) if (u >= lo && u <= hi && free(u)) return u; return clamp(go, 0, hi); };
  function tick(p, m, dt, g) {
    const GAT = RHYTHM[m.clip];
    const S = p.scale || 1; m.hs = m.hs || {}; m.sn = m.sn || {};
    const once = (k, f) => { if (!m.sn[k]) { m.sn[k] = 1; f(); } }, strike = (id, h, r, mm, big, first) => { const set = m.hs[id] = m.hs[id] || new Set(); for (const t of g.targets()) { if (set.has(t) || (first && set.size) || !touches(t, p, h, r)) continue; set.add(t); g.hit(t, { ...m, ...mm }, big ? p.face : Math.atan2(t.y - p.y, t.x - p.x)); if (big !== 2) (GAT && GAT.jet ? (x, y, b) => g.jetStar(b) : GAT && GAT.giant ? (x, y, b) => (b ? g.giantHit(x, y, p.face) : g.giantTap(x, y, p.face)) : g.punch)(t.x - Math.cos(p.face) * 5, t.y - 22, big || 0); } };
    if (m.parts === 'gear') { once('start', () => (m.on === 'gear2' ? g.pump(m.wu) : m.on ? g.breath() : g.sigh(p)));  if (m.on === 'gear3') { for (let i = 0; i < 2; i++) if (p.t > .1 + i * .22) once('gulp' + i, () => g.gulp(i)); if (p.t > m.wu * .8) once('hard', () => g.steel()); } if (p.t >= m.wu) once('now', () => (m.on ? g.gearOn(m.on) : g.gearOff())); return; }
    // Elephant Gun: slow until the ball flies. While he prepares he may still turn, to the enemy in front of him or where you push; the ball goes straight from behind him to that enemy. m.x = see GRAND.gun
    if (m.parts === 'elephant') {
      const B = GRAND.GUN, R = m.rig, c = Math.cos(p.face), s = Math.sin(p.face), x = m.x = m.x || [0, 0, 104 * S, 0], ph = x[0], q = p.t - x[1], next = (k) => { x[0] = k; x[1] = p.t; }, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), to = (t) => Math.atan2(t.y - p.y, t.x - p.x), far = (t) => Math.hypot(t.x - p.x, t.y - p.y), locked = p.lock && p.lock.alive !== false ? p.lock : null;
      const pick = () => { if (locked) return locked; let b = null, bd = 1e9; for (const t of g.targets()) { const d = far(t) - t.r, a = Math.abs(turn(to(t) - p.face)); if (d < R.see && a < .85 && d * (1 + a) < bd) { bd = d * (1 + a); b = t; } } return b; }, aim = (rate) => { const st = g.stick(), v = locked ? to(locked) : st != null ? st : m.tg ? to(m.tg) : null; if (v != null) p.face += clamp(turn(v - p.face), -rate * dt, rate * dt); };
      // how far ahead the ball stops: with its knuckles on the enemy, through small rocks, never through a wall. Toward you a little further, or it would hide the pirate
      const land = () => { const lo = lerp(s > 0 ? 48 : 36, 36, c * c) * S; let d = m.tg ? clamp(far(m.tg) - B.nose * S, lo, B.far * (.5 + .5 * S)) : 104 * S; for (let u = 24; u < d + 20 * S; u += 8) if (g.solid(p.x + c * u, p.y + s * u, 18)) { d = Math.max(lo * .8, u - 20 * S); break; } return d; };
      m.armor = ph < 3 && p.t > B.air[0]; if (m.tg && m.tg.alive === false) m.tg = null;
      if (ph === 0) { if (!(p.t < m.eye)) { m.eye = p.t + .1; m.tg = pick(); } aim(p.t < B.coil ? 5 : 2.6); const rear = lerp(B.rear[1], B.rear[0], c * c) * S; m.ahead = lerp(s > 0 ? -4 : 22, 14, c * c); m.up = s > .4 && p.t > B.raise ? (S - 1) * 105 : 0; // the ball behind him, he and the enemy are all on the screen
        for (let i = 0; i < 2; i++) if (p.t > B.air[i]) once('air' + i, () => { if (!i) g.breath(); g.gulp(i * 2); }); if (p.t > B.raise) once('raise', () => { g.fling(1); g.stretch(.16); }); if (p.t > B.squeeze) once('squeeze', () => g.airUp(B.wrist - B.squeeze)); if (p.t > B.wrist) once('ball', () => g.gulp(4)); if (p.t > B.round - .04) once('round', () => g.heavy(p.x - c * rear, p.y - s * rear + 2));
        if (p.t > B.haki) once('haki', () => g.shine(B.lit - B.haki)); if (p.t > B.lit) once('hard', () => g.steel()); if (p.t > B.coil) once('coil', () => { g.creak(m.wu - B.coil); g.cry('Gomu Gomu no…'); }); if (p.t >= m.wu) { next(1); x[2] = land(); m.up = 0; m.from = -rear; g.fling(9); g.cry('Elephant Gun!', 5); g.dust(p.x - c * 9, p.y, 5); } return; }
      if (ph === 1) { if (q < B.fly * .6) { aim(2.6); x[2] += clamp(land() - x[2], -280 * dt, 280 * dt); } m.ahead = 36; const way = lerp(m.from, x[2], clamp(q / B.fly, 0, 1) ** 2.3); if (way - (m.puff ?? m.from) > 34) { m.puff = way; g.dust(p.x + c * (way - 20 * S), p.y + s * (way - 20 * S), 3, s > .3); } // it stirs up the ground where it passes
        if (q < B.fly) return; next(2); const X = p.x + c * x[2], Y = p.y + s * x[2], set = []; // everybody on its way ahead of him, under it, or in front of its knuckles
        for (const t of g.targets()) { const u = (t.x - X) * c + (t.y - Y) * s, w = Math.abs((t.y - Y) * c - (t.x - X) * s); if (u > Math.min(-R.size * S - t.r * .5, -x[2]) && u < (R.size + 18) * S + t.r && w < (R.size + 2) * S + t.r * .5) set.push(t); } for (const t of set) g.hit(t, m, p.face); x[3] = set.length ? 1 : 0; g.elephantHit(X + c * 10, Y + s * 10, set.length); return; }
      if (ph === 2) { m.ahead = 36; if (q > .34) once('grind', () => g.dust(p.x + c * x[2], p.y + s * x[2], 6, s < -.5)); if (q > B.press) { next(3); g.stretch(.14); g.snap(); } return; }
      m.ahead = 0; if (q > B.home) once('end', () => { m.act = p.t - m.wu; g.clack(); g.sigh(p); }); return;
    }
    // Grizzly Magnum: away from the enemy, both arms full of air, the run, the leap, two fists as one. m.x = see GRAND.grizzly
    if (m.parts === 'grizzly') {
      const B = GRAND.GRIZ, R = m.rig, c = Math.cos(p.face), s = Math.sin(p.face), x = m.x = m.x || [0, 0, B.fly, B.reach, 0], ph = x[0], q = p.t - x[1], next = (k) => { x[0] = k; x[1] = p.t; }, far = (t) => Math.hypot(t.x - p.x, t.y - p.y) - t.r, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a)), aim = (rate) => { const v = m.tg ? Math.atan2(m.tg.y - p.y, m.tg.x - p.x) : g.stick(); if (v != null) p.face += clamp(turn(v - p.face), -rate * dt, rate * dt); };
      if (m.tg && m.tg.alive === false) m.tg = null; m.armor = ph < 4; const K = lerp(.7, 1, c * c), up = s < -.5, REACH = B.reach * lerp(.74, 1, c * c) * (.7 / S + .3); // the screen is wider than high: up and down everything happens in less room
      m.ahead = ph > 3 || (ph === 0 && p.t < B.dip) ? 0 : lerp(s < 0 ? 72 : ph === 2 ? 14 : 42, 40, c * c); // and the camera looks ahead, so that enemy and fists are both seen
      if (ph === 0) { once('look', () => { let bd = 1e9; if (p.lock && p.lock.alive !== false) m.tg = p.lock; else for (const t of g.targets()) { const d = far(t), a = Math.abs(turn(Math.atan2(t.y - p.y, t.x - p.x) - p.face)); if (d < R.see && a < .9 && d * (1 + a) < bd) { bd = d * (1 + a); m.tg = t; } } const more = 40 * (S - 1) + (m.tg && m.tg.state !== 'idle' && m.tg.def && m.tg.def.speed ? 45 : 0); m.back = m.tg ? clamp((R.far + more) * K - far(m.tg), 40, (R.hop + more) * K) : 62; for (let u = 14; u < m.back + 14; u += 7) if (g.solid(p.x - c * u, p.y - s * u)) { m.back = Math.max(0, u - 16); break; } }); // more room from who is already coming, but only as far as the way is free
        if (p.t > B.dip) once('hop', () => { g.dust(p.x + c * 5, p.y, 6); g.fling(2); }); if (p.t < B.dip) aim(9); // he looks at the enemy, then away from him: most of the way in the air, the rest sliding
        const u = (p.t - B.dip) / (B.land - B.dip), v = u > 0 && u < 1 ? m.back * .84 / (B.land - B.dip) * (1.3 - .6 * u) : p.t >= B.land && p.t < B.back ? m.back * .16 / (B.back - B.land) * 2 * (1 - (p.t - B.land) / (B.back - B.land)) : 0; if (v) g.walk(p, -c * v * dt, -s * v * dt);
        for (let i = 0; i < 2; i++) if (p.t > B.breath[i]) once('blow' + i, () => { if (!i) g.breath(); g.gulp(i); }); if (p.t > B.cast) once('cast', () => { g.gulp(2); g.stretch(.3); }); if (p.t > B.land) once('land', () => g.thud(p.x + c * 6, p.y)); if (p.t > B.full) once('full', () => g.gulp(3));
        if (p.t >= m.wu) next(1); return; }
      const d = m.tg ? far(m.tg) : 1e9, leap = R.leap * K, gap = leap + (REACH + B.front) * S;
      if (ph === 1) { p.ghost = true; aim(R.turn); const v = R.speed * K * Math.min(1, .45 + q / .16) * dt, x0 = p.x, y0 = p.y; g.walk(p, c * v, s * v); let w = Math.hypot(p.x - x0, p.y - y0); if (w < v * .8) { m.side = m.side || ((p.y - y0) * c - (p.x - x0) * s < 0 ? -1 : 1); g.walk(p, -s * m.side * v * .9, c * m.side * v * .9); w = Math.hypot(p.x - x0, p.y - y0); } else m.side = 0; // around a rock
        m.ran = (m.ran || 0) + w; m.stuck = w < v * .35 ? (m.stuck || 0) + 1 : 0; once('go', () => g.dust(p.x - c * 8, p.y, 7, up)); m.drag = (m.drag || 0) + w; if (m.drag > 26) { m.drag = 0; const [a, b] = GRAND.pair(p.face); g.dust(p.x - c * 96 * S + a, p.y - s * 78 * S + b, 2, s > .3); g.dust(p.x - c * 96 * S - a, p.y - s * 78 * S - b, 2, s > .3); }
        if (q > .2 && (d <= gap || m.ran > (m.tg ? R.run : 118) * K || m.stuck > 3) || d < (44 + B.front) * S + 34 * K) { next(2); const far1 = Math.max(d - (REACH + B.front) * S, Math.min(44 * K, d - (44 + B.front) * S)); /* little room: a short leap is still a leap */ m.go = m.stuck > 3 ? 0 : m.tg ? landing(p, g, clamp(far1, 0, leap), Math.max(0, far1 - 8), Math.max(0, Math.min(leap * 1.4, d - (26 + B.front) * S))) : landing(p, g, leap * .9, 0, leap * 1.4); x[3] = m.tg ? clamp((d + m.tg.r * .4 - m.go) / S - B.front, 26, REACH) : REACH; for (let u = 20; u < x[3] * S + m.go + 16; u += 10) if (g.solid(p.x + c * u, p.y + s * u, 18)) { m.go = Math.min(m.go, Math.max(0, u - 44)); x[3] = clamp((u - m.go) / S - 14, 22, x[3]); break; }
          // the fists come down over small rocks, not over a wall
          g.dust(p.x - c * 6, p.y, 9, up); g.fling(1); } return; }
      if (ph === 2) { p.ghost = p.vault = true; const u = q / x[2]; if (u < B.pull) aim(R.turn * .5); g.walk(p, c * m.go / x[2] * dt, s * m.go / x[2] * dt); if (u > B.hard[0]) once('hard', () => g.steel()); if (u > .4) once('hard2', () => g.steel()); if (u > B.pull) once('pull', () => { g.stretch(.12); g.snap(); }); if (u > B.pull + .1) once('fling', () => { g.fling(4); g.fling(3); }); if (u < 1) return;
        next(3); p.vault = false; const L = GRAND.pair(p.face), k = x[3] * S, X = p.x + c * k, Y = p.y + s * k, E = [X + c * B.front * .8 * S, Y + s * B.front * .8 * S], near = new Set(), half = Math.abs(L[1] * c - L[0] * s); // everybody under the two fists, between them, or right in front of their knuckles
        for (const t of g.targets()) { const u = (t.x - X) * c + (t.y - Y) * s, w = Math.abs((t.y - Y) * c - (t.x - X) * s); if (u > -R.size * S - t.r && u < (B.front + 12) * S + t.r && w < (half + R.size) * S + t.r * .5) near.add(t); }
        for (const t of near) g.hit(t, m, p.face); for (const t of g.targets()) { const w = Math.hypot(t.x - E[0], (t.y - E[1]) * 1.15); if (!near.has(t) && w < R.wide * S + t.r * .5) g.hit(t, { ...m, m: R.wave * (1 - .35 * w / (R.wide * S)), stag: m.stag * .55, knock: m.knock * .5, st: R.slow }, Math.atan2(t.y - E[1], t.x - E[0])); }
        x[4] = near.size ? 1 : 0; g.grizzlyHit(E[0], E[1], near.size); return; }
      if (ph === 3) { p.ghost = q < B.fall; if (q > B.fall) once('down', () => { g.dust(p.x, p.y, 8); g.stretch(.2); }); if (q > B.hold) { next(4); g.snap(); } return; }
      if (ph === 4 && q > B.home) once('end', () => { m.act = p.t - m.wu; g.clack(); g.sigh(p); }); return;
    }
    if (m.parts === 'jetbazooka') {
      const B = JBAZ; once('pull', () => g.stretch(.42));
      if (p.t < B.on) { let b = null; for (const t of g.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y) - t.r, w = Math.atan2(t.y - p.y, t.x - p.x) - p.face; if (d < B.see && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < .5 && (b == null || d < b)) b = d; } m.x = [Math.round(b == null ? B.reach : Math.max(b, 14)), 0]; } else once('go', () => g.fling(3));
      if (p.t >= B.on && p.t < B.off) { strike('two', at(p.face, m.x[0] + 16, 22), 18, {}, 2); if (m.hs.two.size) { m.x[1] = 1; once('hitfx', () => { g.jetStar(1); g.boomJet(); }); } else once('miss', () => g.jetStar(0)); }
      return;
    }
    if (m.parts === 'pistol') { const jet = m.clip === 'cast:jetpistol'; once('pull', () => g.stretch(jet ? .1 : .24)); if (m.ph === 'out') once('go', () => { g.fling(jet ? 3 : 1); }); BARA.reach(p, m, dt, { ...g, swish() {}, pop() {}, clack: () => g.snap(), impact: (x, y, b) => (jet ? g.jetStar(b) : b ? g.punch(x, y, 1) : g.impact(x, y, 0)) }); if (m.x) m.x[1] = m.ph === 'back' ? 2 : m.ph === 'hit' ? 1 : 0; return; }
    // how far is the enemy in front? the fists will stop there
    const aimAt = (far, near, max) => { let b = max; for (const t of g.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y), w = Math.atan2(t.y - p.y, t.x - p.x) - p.face; if (d < far && Math.abs(Math.atan2(Math.sin(w), Math.cos(w))) < .55) b = Math.min(b, d - t.r); } m.x = [Math.round(clamp(b, near, max))]; };
    if (m.parts === 'gatling') {
      if (p.t < GAT.last) aimAt(GAT.far || 92, 34, GAT.max || 68); if (GAT.giant) { if (m.x[0] > 46) m.x[0] = Math.max(46, m.x[0] - GAT.pad); if (p.t > .12) once('gulpA', () => g.gulp(0, p)); if (p.t > .34) once('gulpB', () => g.gulp(1, p)); if (p.t > GAT.home + .36) once('drop', () => g.thud(p.x - Math.cos(p.face) * 21 * S, p.y)); }
      const H = flatHome(S); once('pull', () => g.stretch(.3)); if (p.lock && p.lock.alive && p.t < GAT.last) { const w = Math.atan2(p.lock.y - p.y, p.lock.x - p.x) - p.face, d = Math.atan2(Math.sin(w), Math.cos(w)); p.face += clamp(d, -1.4 * dt, 1.4 * dt); }
      for (let i = 0; i < GAT.n; i++) { const q = (p.t - GAT.T[i]) / GAT.D[i]; if (q >= 0) once('g' + i, () => { if (GAT.giant) g.fling(5, i); else if (!GAT.jet || i % 2 === 0) g.fling(0, i); }); if (q > (GAT.jet ? .12 : .22) && q < (GAT.jet ? .7 : .56)) strike(i, gatHand(i % 2 ? 'L' : 'R', p.t, p.face, S, H, m.x[0], GAT).h, GAT.hit || 10, { m: 1, stag: m.stag, knock: m.knock }, 0); }
      if (p.t > GAT.pull) once('pull2', () => g.stretch(.12)); if (p.t > GAT.last) once('go2', () => { g.fling(GAT.jet ? 3 : GAT.giant ? 4 : 1); }); if (p.t > GAT.on && p.t < GAT.off) strike('end', at(p.face, Math.max(46, m.x[0] + 8), 22), GAT.endHit || (GAT.both ? 17 : 14), { m: m.rig.last, stag: m.rig.lastStag, knock: m.rig.lastKnock }, 1); if (p.t > GAT.home) once('home', () => g.snap()); return;
    }
    if (m.parts === 'bazooka') {
      if (p.t < BAZ.go) aimAt(96, 40, BAZ.reach); once('pull', () => g.stretch(.46)); if (p.t > BAZ.go) once('go', () => g.fling(2)); if (p.t > BAZ.on - .02 && p.t < BAZ.off) { once('hitfx', () => g.boom(p.x + Math.cos(p.face) * (m.x[0] + 4), p.y + Math.sin(p.face) * (m.x[0] + 4) - 20, p.face)); strike('two', at(p.face, m.x[0] + 14, 22), 17, {}, 2); } if (p.t > BAZ.home) once('home', () => g.snap());
    }
  }
  return { RHYTHM, GAT, JGAT, GGAT, R3, heavy, BAZ, JBAZ, path, limb, hand, foot, frame, idle, snap, spring, tick, MOVES };
})();
