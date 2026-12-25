// Mare dei Sogni — how a body of rubber looks (Gomu Gomu no Mi without a Gear), on the same big pixels as everybody else (chunk.js).
// rubber.js says where the hands are, and the blows read the same numbers: nothing here moves a hitbox. This file only adds what the eye enjoys: arms that whip, twist and swell, fists that get long in flight and flat on the blow, a body that bends and springs back.
// Everything is counted in cells of 2x2 pixels from the point between the feet: x to the right, y down.
'use strict';
window.GUMART = (() => {
  const R = Math.round, F = Math.floor, PI = Math.PI, { sin, cos, abs, hypot, min, max } = Math, clamp = (v, a, b) => max(a, min(b, v)), INK = '#08060a';
  const paper = document.createElement('canvas'); paper.width = 128; paper.height = 140; const pc = paper.getContext('2d', { willReadFrequently: true }), PX0 = 40, PY0 = 71; // where the corner of the 48x64 sheet of sprite.js lies: the cells fall on even pixels, the soles on row 66
  const SOLE = 66, MID = 32, ROWS = 70;
  const IRON = { l: '#8a78c0', m: '#3a3052', d: '#221a34', k: '#120c1e' }, FLASH = { l: '#ffffff', m: '#ffffff', d: '#ffffff', k: '#ffffff' };
  const PALE = new Map(), pale = (e, k) => { const n = e.m + k; let q = PALE.get(n); if (!q) { q = {}; for (const c of 'lmdk') q[c] = WEAR.mix(e[c], '#fff6e0', k); PALE.set(n, q); } return q; };

  // ================= the arm =================
  // a = shoulder, b = hand, e.sag = how far the middle hangs aside, e.wave / e.turns / e.roll = a wave that runs along it. All the points are half a cell apart
  function rope(a, b, e) {
    const dx = b[0] - a[0], dy = b[1] - a[1], len = hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len, n = min(400, max(2, Math.ceil((len + abs(e.wave || 0) * (e.turns || 2) * 3) * 2))), P = []; let run = 0, was = null;
    for (let i = 0; i <= n; i++) { const k = i / n, hill = sin(k * PI), off = (e.sag || 0) * hill + (e.wave || 0) * sin(k * PI * 2 * (e.turns || 2) - (e.roll || 0)) * (e.loose ? min(1, k * 4) * min(1, (1 - k) * 3) : hill), x = a[0] + dx * k + nx * off, y = a[1] + dy * k + ny * off; if (was) run += hypot(x - was[0], y - was[1]); P.push(was = [x, y, k, run]); }
    return P;
  }
  // q = { skin, sleeve, long: cells of sleeve }. Two cells thick, three near the shoulder and the fist and where a swelling runs through (e.gulp = 0-1)
  function arm(g, P, q, e, ghost) {
    const all = P[P.length - 1][3], w = (p) => (ghost ? 2 : (p[3] < 2 || (e.gulp != null && abs(p[2] - e.gulp) * all < 3) || (all > 22 && p[3] > all - 4)) ? 3 : 2), box = (x, y, n, c) => { g.fillStyle = c; g.fillRect(R(x - n / 2), R(y - n / 2), n, n); }, L = ghost ? P.slice(P.length >> 1) : P;
    for (const p of L) box(p[0], p[1], w(p) + 2, ghost ? q.skin.d : INK);
    for (let i = 0; i < L.length; i++) { const p = L[i], n = w(p), t = p[3] < q.long && !ghost ? q.sleeve : q.skin, m = L[max(0, i - 1)], z = L[min(L.length - 1, i + 1)], flat = abs(z[0] - m[0]) >= abs(z[1] - m[1]), x = R(p[0] - n / 2), y = R(p[1] - n / 2), fold = !ghost && all > 10 && F(p[3] + (e.twist || 0)) % 6 === 0;
      g.fillStyle = t.m; g.fillRect(x, y, n, n); g.fillStyle = fold ? t.m : t.l; g.fillRect(x, y, 1, 1); g.fillStyle = fold ? t.k : t.d; if (flat) g.fillRect(x, y + n - 1, 1, 1); else g.fillRect(x + n - 1, y, 1, 1); }
  }
  // ================= the hands =================
  // a closed fist, w cells along the blow and h across. Seen from the side the knuckles look forward; toward you they are a row; from behind there is only the back of the hand
  function fist(g, x, y, a, t, w, h, line = INK) {
    const c = cos(a), s = sin(a), side = abs(c) > .5, f = c < 0 ? -1 : 1; if (!side) [w, h] = [h, w]; w = max(3, R(w)); h = max(3, R(h)); const X = R(x - w / 2), Y = R(y - h / 2), B = (i, j, n, m, k) => { g.fillStyle = k; g.fillRect(X + (f < 0 && side ? w - i - n : i), Y + j, n, m); };
    const cut = min(w, h) > 5 ? 1 : 0; B(cut, -1, w - cut * 2, h + 2, line); B(-1, cut, w + 2, h - cut * 2, line); if (cut) B(0, 0, w, h, line); B(cut, 0, w - cut * 2, h, t.m); B(0, cut, w, h - cut * 2, t.m); B(cut, 0, w - cut * 2, 1, t.l); if (h > 6) B(0, 1, w, 1, t.l); B(cut, h - 1, w - cut * 2, 1, t.d); if (h > 6) B(0, h - 2, w, 1, t.d); if (w < 4 || h < 4) return;
    if (side) { B(0, 1, 1, h - 2, t.l); for (let j = 2; j < h - 1; j += 2) B(w - 2, j, 2, 1, t.d); B(w - 3, 1, 1, h - 2, t.d); if (h > 5) { B(1, R(h * .55), F(w * .4), 1, t.l); B(1, R(h * .55) + 1, F(w * .4), 1, t.k); } }
    else if (s > 0) { for (let i = 2; i < w - 1; i += 2) B(i, 1, 1, R(h * .45), t.d); B(1, R(h * .5), w - 2, 1, t.k); B(1, R(h * .5) + 1, R(w * .6), 1, t.l); }
    else for (let i = 2; i < w - 1; i += 2) B(i, 0, 1, max(1, F(h * .3)), t.d);
  }
  // an open hand: h cells across, fingers toward the blow. flat = how far it is pressed against somebody
  function palm(g, x, y, a, t, h, flat, line = INK) {
    const c = cos(a), s = sin(a), f = c < 0 ? -1 : 1; h = max(4, R(h) + (flat ? 2 : 0));
    if (abs(c) > .5) { const w = flat ? 2 : 3, X = R(x - 1), Y = R(y - h / 2), B = (i, j, n, m, k) => { g.fillStyle = k; g.fillRect(f > 0 ? X + i : X + 1 - i - n, Y + j, n, m); }; B(-1, -1, w + 2, h + 2, line); B(0, 0, w, h, t.m); B(0, 0, w, 1, t.l); B(0, h - 1, w, 1, t.d); B(0, 1, 1, h - 2, t.l); for (let j = 0; j < h; j += 2) { B(w, j - 1, flat ? 2 : 3, 3, line); } for (let j = 0; j < h; j += 2) B(w, j, flat ? 1 : 2, 1, j ? t.m : t.l); }
    else { const w = h, X = R(x - w / 2), Y = R(y - h / 2), B = (i, j, n, m, k) => { g.fillStyle = k; g.fillRect(X + i, Y + j, n, m); }, n = R(h * .5); for (let i = 0; i < w; i += 2) B(i - 1, -1 - (i && i < w - 2 ? 1 : 0), 3, n + 2, line); B(-1, n - 1, w + 2, h - n + 2, line); for (let i = 0; i < w; i += 2) { const u = i && i < w - 2 ? 1 : 0; B(i, -u, 1, n + u, s > 0 ? t.l : t.m); } B(0, n - 1, w, h - n + 1, t.m); B(0, h - 1, w, 1, t.d); if (s > 0) B(R(w / 2) - 1, n + 1, 2, 1, t.d); else B(0, n - 1, w, 1, t.l); }
  }
  // air left behind by something fast: whole cells, never see-through
  function wind(g, x, y, a, w, n, seed) { const c = cos(a), s = sin(a); for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * w / max(1, n - 1), l0 = 5 + ((i * 5 + seed) % 7), l = 5 + ((i * 3 + seed) % 6); g.fillStyle = i % 3 === 1 ? '#fce8a0' : '#fffff0'; for (let j = 0; j < l; j++) g.fillRect(R(x - c * (l0 + j) - s * o), R(y - s * (l0 + j) + c * o), 1, 1); } }
  // the blow lands: rings of cells squeezed along the arm, and splinters
  function clap(g, x, y, a, k, r) { const c = cos(a), s = sin(a), R0 = r * (.45 + k * .75); g.fillStyle = k < .5 ? '#fffff0' : '#fce8a0'; const n = R(R0 * 5); for (let i = 0; i < n; i++) { const b = i / n * PI * 2, u = cos(b) * R0 * .32, v = sin(b) * R0; if (k > .55 && i % 5 > 2) continue; g.fillRect(R(x + c * u - s * v), R(y + s * u + c * v), 1, 1); } for (let i = 0; i < 7; i++) { const b = a + (i - 3) * .42, l = r * .8 + k * 7 + (i % 2) * 3; g.fillStyle = i % 2 ? '#f8b040' : '#fffff0'; for (let j = 0; j < 4 - k * 3; j++) g.fillRect(R(x + cos(b) * (l + j)), R(y + sin(b) * (l + j)), 1, 1); } }

  // the same blow where it lands, in the island: a sharp star for an instant, then rings that run on along the arm. big = the Bazooka
  function burst(ctx, x, y, a, k, r, big) {
    const g = ctx, c = cos(a), s = sin(a), n = F(k * (big ? 9 : 5)); g.save(); g.translate(R(x / 2) * 2, R(y / 2) * 2); g.scale(2, 2); g.globalAlpha = 1; const dot = (u, v, w, q) => { g.fillStyle = q; g.fillRect(R(u - w / 2), R(v - w / 2), w, w); };
    if (n < 2) for (const [grow, q] of [[1.5, INK], [.6, '#f8b040'], [0, '#fffff0']]) for (let i = 0; i < 8; i++) { const b = a + i * PI / 4, l = r * (i % 2 ? .45 : .8) * (n ? .7 : 1) * (i === 0 ? 1.3 : 1) + grow; for (let d = 0; d <= l; d += .5) dot(cos(b) * d, sin(b) * d, max(1, R((1 - d / l) * r * .32 + (grow > 1 ? 2 : grow ? 1 : 0))), q); }
    for (let i = 0; i < (big ? 3 : 1); i++) { const d = n * (big ? 3.4 : 2) - i * 5, R1 = r * (big ? .5 : .55) + d * (big ? .5 : .7); if (d <= 0 || n > 3 + i * 2 + (big ? 2 : 0)) continue; const m = R(R1 * 6); for (let j = 0; j < m; j++) { const b = j / m * PI * 2, u = d + cos(b) * R1 * .3, v = sin(b) * R1; if (n > 3 && j % 6 > 3) continue; dot(c * u - s * v, s * u + c * v, 1, i % 2 ? '#fce8a0' : '#fffff0'); } }
    const N = big ? 13 : 7; for (let i = 0; i < N; i++) { const b = a + (i - (N - 1) / 2) * (big ? .2 : .4), l = r * .75 + n * (big ? 3.2 : 2) + (i * 5 % 3) * 2, z = max(0, (big ? 5 : 3) - n * .7); for (let j = 0; j < z; j++) dot(cos(b) * (l + j), sin(b) * (l + j), 1, ['#fffff0', '#fce8a0', '#f8b040'][i % 3]); }
    if (big) for (let i = 0; i < 8; i++) { const d = 3 + n * 2.6 + i % 3 * 2, w = max(0, 4 - F(n / 2)); if (w) { const X = (i - 3.5) * 2.6 - c * d * .6, Y = 11 - n * .4 - i % 2; dot(X, Y, w, '#efe0bc'); g.fillStyle = '#c8b084'; g.fillRect(R(X - w / 2), R(Y + w / 2) - 1, w, 1); } }
    g.restore();
  }

  // ================= what rubber does with the hands that rubber.js gives =================
  const kick = (t, f, d) => (t < 0 ? 0 : cos(t * f) * Math.exp(-t * d)); // 1, and it dies trembling
  function feel(clip, st, A) {
    const { t, wu, act } = st, end = wu + act, Z = { ...A, tall: (A.tall || 0) / 2, R: A.R && { ...A.R }, L: A.L && { ...A.L } }, r = Z.R, l = Z.L;
    const tense = (e, k, g) => { e.wave = 0; e.sag = (e.sag || 0) / 2 + (k > .85 ? sin(t * 85) * .6 : 0); e.twist = t * 46; e.gulp = (t * g) % 1; }, pull = (e, k) => { e.h = { ...e.h, x: e.h.x - cos(st.a) * k, y: e.h.y - sin(st.a) * k * .8 }; }, whip = (e, amp, turns, seed = 0) => { e.sag = 0; e.wave = amp; e.turns = turns; e.roll = t * 34 + seed; e.loose = 1; };
    if (clip === 'cast:gumpistol') {
      const ph = (st.x && st.x[1]) || 0, d = (st.x && st.x[0]) || 0;
      if (t < wu) { const k = clamp(t / (wu * .72), 0, 1); tense(r, k, 3.2); pull(r, 26 * k * k + (k >= 1 ? 8 * (t - wu * .72) / (wu * .28) : 0)); r.w = 1 + .25 * k; Z.bend = A.bend * 1.7; Z.tall = 2 * sin(k * PI) + k; Z.head = -1.5 * k; }
      else if (t < end && ph === 0) { r.w = 1.45; r.h2 = .82; r.wind = 1; r.wave = r.sag = 0; Z.bend = 10; Z.tall = -1; Z.head = -2; Z.smear = [13, 23]; }
      else if (t < end && ph === 1) { r.w = .55; r.h2 = 1.4; whip(r, 2.2, 3); Z.bend = 11; Z.head = 1; Z.clap = 1; }
      else if (t < end) { whip(r, 4.2 * clamp(d / 60, .25, 1), 2.6); r.w = 1.15; r.h2 = .9; Z.bend = -3; Z.tall = 1; Z.head = 1; }
      else { const w = kick(t - end, 26, 8); r.sag = (r.sag || 0) / 2 + w * 3; r.w = 1 - w * .3; r.h2 = 1 + w * .3; Z.bend = -9 * w; Z.tall = R(-2 * w); Z.head = 3 * w; }
    } else if (clip === 'cast:gumgatling') {
      const G = RUBBER.GAT, n = F(t * 24) % 2;
      if (t < G.from) { const k = clamp(t / G.from, 0, 1), v = t * (14 + 30 * k); for (const [e, o] of [[r, 0], [l, PI]]) { e.h = { ...e.h, x: e.h.x + cos(v + o) * 9 * k, z: e.h.z + sin(v + o) * 11 * k }; e.gulp = (t * 5) % 1; } Z.bend = A.bend * 2; Z.tall = -k; }
      else if (t < G.pull) { for (const e of [r, l]) { e.sag = (e.sag || 0) * .85; if (e.fast) { e.w = 1.3; e.h2 = .85; } } Z.bend = 4 + n * 5; Z.tall = n ? -1 : 0; Z.head = n ? -1.5 : 0; Z.fan = 1; }
      else if (t < G.last) { const k = (t - G.pull) / (G.last - G.pull); tense(r, k, 5); pull(r, 30 * k); r.w = r.h2 = 1 + .35 * k; Z.bend = A.bend * 1.8; Z.tall = 2 * k; Z.head = -2 * k; }
      else if (t < G.home) { if (t < G.on + .02) { r.w = 1.5; r.h2 = .9; r.wind = 1; Z.smear = [15, 26]; Z.head = -2; Z.bend = 11; r.wave = 0; } else if (t < G.off) { r.w = .6; r.h2 = 1.5; whip(r, 2, 3); Z.clap = 1.35; Z.bend = 12; Z.head = 1; } else { whip(r, 4.5 * clamp(1 - (t - G.off) / (G.home - G.off), .2, 1), 2.6); Z.bend = -3; } }
      else { const w = kick(t - G.home, 26, 8); r.sag = w * 3; Z.bend = -8 * w; Z.tall = R(-2 * w); Z.head = 3 * w; }
    } else if (clip === 'cast:gumbazooka') {
      const G = RUBBER.BAZ;
      if (t < G.go) { const k = clamp(t / G.full, 0, 1); for (const [e, o] of [[r, 0], [l, PI]]) { e.sag = 0; e.wave = 2.6 * k; e.turns = 1.5; e.roll = -k * 5 + o + (k >= 1 ? sin(t * 85) * .25 : 0); e.twist = t * 50; e.gulp = (t * 3 + o / 9) % 1; e.h2 = 1 + .2 * k; pull(e, 24 * k * k); } Z.bend = A.bend * 1.55; Z.tall = 3 * k; Z.head = -3 * k; }
      else if (t < G.off) { const fly = t < G.on; for (const [e, o] of [[r, 0], [l, 2]]) { e.wave = e.sag = 0; if (fly) e.wind = 1; else { e.pressed = 1; whip(e, 1.6, 3, o); } } Z.bend = 13; Z.tall = -2; Z.head = fly ? -3 : 2; if (fly) Z.smear = [12, 22]; else Z.clap = 2; }
      else if (t < G.home) { const k = clamp((t - G.off) / (G.home - G.off), 0, 1); whip(r, 4.4 * (1 - k * .7), 2.4); whip(l, 4.4 * (1 - k * .7), 2.4, PI); Z.bend = 4 - 8 * k; Z.tall = 1; Z.head = 1; }
      else { const w = kick(t - G.home, 24, 7); for (const e of [r, l]) e.sag = w * 3; Z.bend = -10 * w; Z.tall = R(-2 * w); Z.head = 3 * w; }
    } else if (clip === 'snap') { for (const e of [r, l]) if (e) { e.wave = (e.wave || 0) * .7; e.turns = 2.4; e.roll = t * 34; e.loose = 1; } Z.bend = (A.bend || 0) * 1.6; Z.head = -(A.bend || 0) * .4; }
    else for (const e of [r, l]) if (e) { e.wave = (e.wave || 0) / 2; e.sag = (e.sag || 0) / 2; e.roll = e.phase; } // the long stretch of somebody who waits, and the trembling after a blow
    return Z;
  }

  // ================= the pirate =================
  // K = { over(fn): paints above everybody, ghostHand(who, back in time) for the Gatling }. The answer is what rubber.js gave, so that a move cut short can fly home from there
  function draw(ctx, p, s, make, o, fx, K) {
    const S = p.scale || 1, dir = o.dir, side = dir === 1 || dir === 3, up = dir === 2, X0 = R(p.x / 2) * 2, Y0 = R(p.y / 2) * 2, ca = cos(p.face), sa = sin(p.face);
    const M = {}; PX.paint(s, { ...o, meet: M, pull: { R: 1, L: 1 } }); if (!M.R) return null; const f = dir === 3 ? -1 : 1, G = (q) => [(q[0] - 12) * S * f, (q[1] - 30) * S], J = { R: G(M.R), L: G(M.L), hR: G(M.hR), hL: G(M.hL) }, H = {}; for (const n in J) H[n] = { x: J[n][0] * 2, y: 0, z: -J[n][1] * 2 }; H.G = { x: 0, y: 0, z: (30 - M.hip) * 2 * S };
    const A = make(H); if (!A) return null; const Z = feel(K.clip, K.st, A), pull = {}; for (const n of ['R', 'L']) if (Z[n]) pull[n] = 1;
    // the body, with the arms that are not stretched
    const B = PX.paint(s, { ...o, pull }); pc.clearRect(0, 0, 128, 140); PX.place(pc, B, { x: PX0, y: PY0 }); if (fx.tint) { pc.globalCompositeOperation = 'source-atop'; pc.fillStyle = fx.tint; pc.fillRect(0, 0, 128, 140); pc.globalCompositeOperation = 'source-over'; }
    const g1 = (j) => SOLE + (j - 30) * S, neck = R(g1(M.top)), hip = max(neck + 3, R(g1(M.hip))), n0 = hip - neck, bend = (Z.bend || 0) / 2, n1 = max(3, n0 + R((Z.tall || 0) - (side ? 0 : bend * .45 * sa))), lift = n1 - n0;
    const lean = (h) => R(bend * clamp(h / 13, 0, 1.25) ** 1.4 * (side ? ca : ca * .5)), bob = R((Z.head || 0) * (side ? ca : ca * .5)); // h = cells above the hips
    const row = (from, to, dx, n = 1) => ctx.drawImage(paper, 0, from * 2, 128, n * 2, X0 - 64 + dx * 2, Y0 + (to - SOLE) * 2, 128, n * 2);
    const body = () => { ctx.save(); if (fx.alpha != null) ctx.globalAlpha = fx.alpha; ctx.imageSmoothingEnabled = false; row(hip, hip, 0, ROWS - hip); for (let j = 0; j < n1; j++) row(neck + min(n0 - 1, F((j + .5) * n0 / n1)), hip - n1 + j, lean(n1 - j)); const dx = lean(n1 + 1); for (let j = 0; j < neck; j++) row(j, j - lift, dx + R(bob * clamp((neck - j) / 6, 0, 1))); ctx.restore(); };
    // the arms
    const skin = p.flash > 0 ? FLASH : p.haki > 0 ? IRON : M.skin, tone = { skin, sleeve: p.flash > 0 ? FLASH : M.sleeve, long: M.long * S }, hand = p.haki > 0 || p.flash > 0 ? skin : M.glove || skin;
    const root = (n) => { const h = hip - (SOLE + J[n][1]) + lift; return [J[n][0] + lean(h), J[n][1] - lift]; }, reach = (e) => hypot(e.h.x, e.h.y), far = (e) => reach(e) > 16 || e.h.z > 60, tip = (e) => [e.h.x / 2, (e.h.y - e.h.z) / 2];
    const front = (e) => far(e) && !up && e.h.x * ca + e.h.y * sa > 0, BIG = (e) => { const z = (e.size || 5) / S, t = z < 5.6 ? 4 : z < 6.6 ? 5 : z < 7.5 ? 7 : 8; return (3 + (t - 3) * clamp(reach(e) / 26 / S, 0, 1)) * S; };
    const on = (g, fn) => { g.save(); if (fx.alpha != null) g.globalAlpha = fx.alpha; g.translate(X0, Y0); g.scale(2, 2); fn(g); g.restore(); };
    const limb = (n, e, g) => on(g, () => { const E = tip(e), P = rope(root(n), E, e), z = BIG(e);
      arm(g, P, tone, e); if (e.wind) wind(g, E[0], E[1], e.a, z + 5, 7, F(K.st.t * 60)); if (Z.smear && e.wind) for (const [i, d] of Z.smear.entries()) if (reach(e) / 2 > d + 5) { const t = pale(hand, .3 + i * .28), x = E[0] - cos(e.a) * d, y = E[1] - sin(e.a) * d; if (e.shape === 'palm') palm(g, x, y, e.a, t, z - i, 0, t.d); else fist(g, x, y, e.a, t, z * (.75 - i * .2), z * (.85 - i * .2), t.d); }
      if (e.shape === 'palm') palm(g, E[0], E[1], e.a, hand, z * (e.h2 || 1), e.pressed); else fist(g, E[0], E[1], e.a, hand, z * (e.w || 1), z * (e.h2 || 1)); });
    const list = ['L', 'R'].filter((n) => Z[n]);
    // the Gatling: the blows of a moment ago are still in the air
    if (Z.fan && A.ghosts) [...A.ghosts].reverse().forEach((Q, i) => { for (const n of ['L', 'R']) { const e = Q[n]; if (!e || !far(e)) continue; const t = pale(skin, i ? .3 : .55), g = up ? ctx : K.over(); on(g, () => { const E = tip(e), P = rope(root(n), E, { sag: (e.sag || 0) * .9 }); arm(g, P, { skin: t, sleeve: t, long: 0 }, {}, 1); fist(g, E[0], E[1], e.a, pale(hand, i ? .25 : .5), BIG(e) * 1.1, BIG(e) * .85, t.d); }); } });
    for (const n of list) { const e = Z[n]; if (up || (!front(e) && (far(e) || (n === 'L' && side)))) limb(n, e, ctx); }
    body();
    for (const n of list) { const e = Z[n]; if (up) continue; if (front(e)) limb(n, e, K.over()); else if (!far(e) && !(n === 'L' && side)) limb(n, e, ctx); }
    if (Z.clap) { const E = tip(Z.R), T = Z.L && Z.L.shape === 'palm' && Z.R.shape === 'palm' ? tip(Z.L) : E, k = K.since(1); if (k < 1) { const g = up ? ctx : K.over(); on(g, () => clap(g, (E[0] + T[0]) / 2 + ca * 3, (E[1] + T[1]) / 2 + sa * 3, p.face, k, 7 * Z.clap)); } } else K.since(0);
    return A;
  }
  return { draw, burst, rope, arm, fist, palm, feel };
})();
