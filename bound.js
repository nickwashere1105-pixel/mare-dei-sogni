// Mare dei Sogni — Gear 4: Bounceman. A new body, not the small one enlarged: chest and belly like a balloon, arms and shins hardened with Haki.
// torso() paints the trunk pixel by pixel, limb() the armoured arms, draw() puts everything together around the pirate's own head, hair, wings and tail.
// stance() and MOVES say where every part is (drawing and hitboxes read the same numbers), tick() is the gameplay. Numbers to tune are in combat-data.js.
'use strict';
window.BOUND = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, inOut = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, out = (k) => 1 - (1 - clamp(k, 0, 1)) ** 3, into = (k) => clamp(k, 0, 1) ** 2.4;
  const spring = (t, f = 20, d = 6) => (t < 0 ? 0 : Math.cos(t * f) * Math.exp(-t * d)), mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k) }), at = (a, d, z, s = 0) => ({ x: Math.cos(a) * d - Math.sin(a) * s, y: Math.sin(a) * d + Math.cos(a) * s * .7, z });
  const OUT = '#16110d', HK = '#1c151f', RED = '#a81c38', HOT = '#e0405c', GLEAM = '#ffdce2', gs = (S) => 1 + (S - 1) * .8;
  // the tones of Haki: black with crimson light on every edge
  const htone = (c, a) => (a > .39 ? '#ff93a4' : a > .3 ? '#c4364f' : a > .1 ? '#43303d' : a > -.3 ? '#110b12' : a > -.4 ? '#3a0d1a' : a > -.5 ? '#4a1020' : '#94193a'), HAND = { skin: HK, tone: htone };

  // ================= the trunk =================
  // open = how far the clothes have been pushed aside (0-1), hk = how much Haki covers the shoulders (0-1)
  const half = (v) => { const d = v < .46 ? (.46 - v) / .62 : (v - .46) / .74; return Math.sqrt(Math.max(0, 1 - d ** 2.3)); };
  function torso(w, h, view, C, open, hk) {
    open = Math.round(open * 6) / 6; hk = Math.round(hk * 6) / 6;
    return GIANT.kept(`b${w}.${h}.${view}.${C.key}.${open}.${hk}`, () => {
      const c = document.createElement('canvas'), W = w + 2, H = h + 2; c.width = W; c.height = H; const g = c.getContext('2d'), on = (x, y) => { const v = (y + .5) / h, u = (x + .5 - w / 2) / (w / 2), f = half(v); return y >= 0 && y < h && (view === 'side' ? u > -f * .86 && u < f : Math.abs(u) < f); };
      const T = (col, l) => (l > .5 ? C.tone(col, .16) : l > -.3 ? col : l > -.68 ? C.tone(col, -.18) : C.tone(col, -.34)), big = w > 19;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!on(x, y)) continue; const v = (y + .5) / h, u = (x + .5 - w / 2) / (w / 2), f = half(v), n = u / f, m = view === 'side' ? Math.abs(n - .05) : Math.abs(n), l = -(n * .42) - (v - .4) * 1.75, saw = Math.abs(((n * 3.1 + 9.25) % 1) - .5) * 2, saw2 = Math.abs(((n * 7.3 + 9.1) % 1) - .5) * 2;
        const cloth = v > lerp(0, .2, open) && (view === 'back' ? true : view === 'side' ? n < lerp(.75, -.36, open) - (v > .8 ? .1 : 0) : m > lerp(.14, .74, open) + (v - .5) * .1), edge = (view === 'side' ? .02 + .2 * (1 - m) : lerp(.05, .5, m ** 1.5)) * hk, line = edge * (.72 + saw * .75) + saw2 * .05 * hk; let col;
        if (v > .925) col = T(C.belt, l + .5);
        else if (cloth) { col = T(C.cloth, l); if (big && view === 'back' && Math.abs(x - w / 2 + .5) < 1 && v > .3) col = C.tone(C.cloth, -.3); if (big && C.stripes && y % 4 < 2) col = T(C.stripes, l); }
        else if (v < line) col = v > line - .045 ? RED : v > line - .08 ? '#4a1020' : l > .72 ? '#6a4552' : l > .3 ? '#352733' : HK;
        else if (C.band && v > .24 && v < .53) col = T(C.band, l + .2);
        else col = T(C.skin, l);
        g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1);
      }
      // muscles: chest, belly, the line in the middle
      if (big && view !== 'back') { const X = (u) => Math.round((u + 1) * w / 2) + 1, Y = (v) => Math.round(v * h) + 1, dk = C.tone(C.band || C.skin, -.32), sd = C.tone(C.skin, -.3), put = (u, v, c, a = 1) => { g.fillStyle = c; if (on(X(u) - 1, Y(v) - 1)) g.fillRect(X(u), Y(v), a, 1); };
        if (view === 'front') { for (const s of [-1, 1]) for (let i = 0; i <= 16; i++) { const a = i / 16 * PI; put(s * (.31 + Math.cos(a) * .27), .37 + Math.sin(a) * .115, dk); } for (let v = .3; v < .86; v += .5 / h) if (!(C.band && v < .54)) put(-.02, v, sd); for (const v of [.6, .7, .8]) for (let i = 2; i < w * .15; i++) { put(-i / (w / 2), v - i * .002, sd); put(i / (w / 2), v - i * .002, sd); } }
        else { for (let i = 0; i <= 14; i++) { const a = i / 14 * PI; put(.5 + Math.cos(a) * .32, .38 + Math.sin(a) * .11, dk); } for (const v of [.6, .7, .8]) for (let i = 0; i < w * .13; i++) put(.62 + i / (w / 2), v + i * .003, sd); } }
      g.fillStyle = OUT; for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
      return c;
    });
  }

  // ================= arms and legs =================
  // from shoulder a to hand b through the elbow e: a rubber curve, never a broken stick
  function bend(a, b, e, o = {}) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) + (e ? 12 : 0), n = clamp(Math.ceil(L * 1.3), 6, 500), q = e ? [2 * e[0] - (a[0] + b[0]) / 2, 2 * e[1] - (a[1] + b[1]) / 2] : null, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, P = []; for (let i = 0; i <= n; i++) { const k = i / n, j = 1 - k, w = (o.wave || 0) * Math.sin(k * PI * 4 - (o.phase || 0)) * Math.sin(k * PI); P.push(q ? [j * j * a[0] + 2 * j * k * q[0] + k * k * b[0] - dy / l * w, j * j * a[1] + 2 * j * k * q[1] + k * k * b[1] + dx / l * w, k] : [a[0] + dx * k - dy / l * w, a[1] + dy * k + dx / l * w, k]); } return P; }
  // r(k) = thickness along the limb, c0 = where the Haki begins (0 = everywhere, 1 = nowhere)
  function limb(g, P, r, q, c0 = 0) {
    const [cR, cD, cK, cH, cL, cG] = q.armed ? ['#4a2070', '#150d1c', '#241a2c', '#4a3860', '#9a50d8', '#f0dcff'] : ['#7a1830', '#110b12', HK, '#43303d', HOT, GLEAM];
    const L = [], st = Math.max(1, Math.floor(P.length / 70)), S = GIANT.stamp, h = (k) => k >= c0; for (let i = 0; i < P.length; i += st) L.push(P[i]); L.push(P[P.length - 1]);
    for (const p of L) S(g, r(p[2]) + 1, OUT, p[0], p[1]); for (const p of L) S(g, r(p[2]), h(p[2]) ? cR : q.tone(q.skin, -.36), p[0], p[1]);
    for (const p of L) { const v = r(p[2]); if (v > 2) S(g, v * .9, h(p[2]) ? cD : q.tone(q.skin, -.17), p[0] - v * .05, p[1] - v * .12); } for (const p of L) { const v = r(p[2]); S(g, v * .72, h(p[2]) ? cK : q.skin, p[0] - v * .12, p[1] - v * .22); } for (const p of L) { const v = r(p[2]); if (v > 3) S(g, v * .3, h(p[2]) ? cH : q.tone(q.skin, .2), p[0] - v * .24, p[1] - v * .5); }
    if (c0 > 0 && c0 < 1) for (const [o, len] of [[-.55, .2], [.05, .28], [.6, .15]]) for (const p of L) { if (p[2] > c0 + .02 || p[2] < c0 - len) continue; const v = r(p[2]), w = v * .3 * (1 - (c0 - p[2]) / len), i = L.indexOf(p), n = L[Math.min(L.length - 1, i + 1)], m = L[Math.max(0, i - 1)], d = Math.hypot(n[0] - m[0], n[1] - m[1]) || 1; S(g, w + .6, cR, p[0] - (n[1] - m[1]) / d * v * o, p[1] + (n[0] - m[0]) / d * v * o); S(g, w, cK, p[0] - (n[1] - m[1]) / d * v * o, p[1] + (n[0] - m[0]) / d * v * o); }
    // light running along the hardened skin: a crimson line and white gleams
    for (const p of L) { const v = r(p[2]); if (!h(p[2]) || v < 2.4) continue; const x = Math.round(p[0] - v * .1), y = Math.round(p[1]); g.fillStyle = cL; if (p[2] < .94) g.fillRect(x, Math.round(y + v * .42), 1, 1); if ((p[2] > c0 + .1 && p[2] < c0 + .26) || (p[2] > .66 && p[2] < .82)) { g.fillStyle = cG; g.fillRect(x, Math.round(y - v * .62), 1, v > 6 ? 2 : 1); } }
  }
  const boot = (g, x, y, f, q, z, view) => { const w = Math.round((view === 'side' ? 9 : 7) * z), h = Math.round(4 * z), X = Math.round(x - (view === 'side' ? (f > 0 ? w * .36 : w * .64) : w / 2)), Y = Math.round(y - h); g.fillStyle = OUT; g.fillRect(X - 1, Y - 1, w + 2, h + 2); g.fillStyle = q.shoe; g.fillRect(X, Y, w, h); g.fillStyle = q.tone(q.shoe, .28); g.fillRect(X + 1, Y, w - 2, 1); g.fillStyle = q.tone(q.shoe, -.4); g.fillRect(X, Y + h - 1, w, 1); };

  // ================= where everything is =================
  // a body at rest: k = how inflated (0-1), leg = length of the legs. Heights are z, x is to the right on the screen
  function geo(k, S, dir, leg, sgn = 1) {
    const G = gs(S), side = dir === 1 || dir === 3, c = dir === 3 ? -1 : 1, W = lerp(side ? 9 : 11, side ? 29 : 34, k) * G, H = lerp(13, 28, k) * G, hip = leg + 5 * k * G, sh = hip + H * .8;
    const R = side ? { x: -3 * c * k, y: 0, z: sh } : { x: sgn * W * .44, y: 0, z: sh }, L = side ? { x: 4 * c * k, y: 0, z: sh } : { x: -sgn * W * .44, y: 0, z: sh };
    const hR = side ? { x: c * lerp(2, 5, k) * G, y: 1, z: hip + lerp(3, 3, k) } : { x: sgn * lerp(8, 24, k) * G, y: 1, z: hip + lerp(2, 5, k) }, hL = side ? { x: c * lerp(-1, 17, k) * G, y: -1, z: hip + lerp(3, 8, k) } : { x: -sgn * lerp(8, 24, k) * G, y: 1, z: hip + lerp(2, 5, k) };
    const fR = side ? { x: -c * lerp(1, 7, k) * G, y: 1, z: 0 } : { x: sgn * lerp(3, 9, k) * G, y: 0, z: 0 }, fL = side ? { x: c * lerp(1, 7, k) * G, y: -1, z: 0 } : { x: -sgn * lerp(3, 9, k) * G, y: 0, z: 0 };
    return { k, S, G, side, c, up: dir === 2, sgn: side ? c : sgn, W, H, hip, sh, R, L, hR, hL, fR, fL, n: lerp(5, 18, k) * G };
  }
  const go = (p, x = 0, z = 0, y = 0) => ({ x: p.x + x, y: p.y + y, z: p.z + z });
  const fists = (g, o = {}) => ({ R: { h: { ...g.hR }, n: g.n }, L: { h: { ...g.hL }, n: g.n }, fR: { ...g.fR }, fL: { ...g.fL }, z: 0, sq: 0, tilt: 0, ...o });
  // one bounce of the balloon: ph 0-1, up = height. The knees fold when it touches the ground
  const BEAT = .62, hopOf = (ph, up) => { const e = Math.min(ph, 1 - ph), t = 1 - clamp(e / .17, 0, 1); return { z: Math.max(0, 4 * ph * (1 - ph) - .18) * up * 1.2, sq: t ? t * t * .95 : -.3 * Math.sin((ph - .17) / .66 * PI) }; };
  // standing, moving, flying, guarding: mode comes from the state. v = vertical speed, a = facing
  function stance(mode, t, st, g) {
    const { v = 0, land = 9 } = st, G = g.G, c = g.c, side = g.side, F = fists(g);
    if (mode === 'walk' || mode === 'run') {
      const run = mode === 'run', per = run ? .5 : .46, ph = (t / per) % 1, n = Math.floor(t / per) % 2 ? 1 : -1, b = hopOf(ph, run ? 11 : 7), arc = Math.sin(ph * PI), w = Math.cos(ph * PI) * n, l = run ? 1.35 : 1; Object.assign(F, b); F.tilt = side ? (run ? 13 : 7) : (run ? 8 : 4);
      const step = side ? 9 * l : 0; F.fR = go(g.fR, side ? c * (7 * G + step * w * G) - 0 : 0, arc * (n > 0 ? 6 : 2) * l, side ? 0 : w * 2); F.fL = go(g.fL, side ? c * (-7 * G - step * w * G) : 0, arc * (n > 0 ? 2 : 6) * l, side ? 0 : -w * 2);
      F.R.h = go(g.hR, side ? -c * w * 8 * G : g.sgn * 2 * arc, -b.sq * 5 + arc * 3); F.L.h = go(g.hL, side ? c * w * 7 * G : -g.sgn * 2 * arc, -b.sq * 5 + arc * 3); return F;
    }
    if (mode === 'fly') { // jet flight: the legs fold and kick the air, the body stretches forward behind the head
      const fold = clamp(-v / 120, 0, 1), kick = clamp(v / 130, 0, 1), s = Math.sin(t * 30) * .8; F.tilt = side ? 48 - 10 * fold : 26; F.sq = fold * .55 - kick * .4;
      if (side) { const fx = -c * (10 + 15 * kick - 4 * fold) * G, fz = 6 - 3 * kick + 6 * fold; F.fR = { x: fx, y: 1, z: fz + s }; F.fL = { x: fx + c * (6 - 9 * kick) * G, y: -1, z: fz + 3 - s }; F.R.h = { x: -c * (13 + 9 * kick) * G, y: 1, z: g.hip + 9 + s }; F.L.h = { x: -c * (4 + 9 * kick) * G, y: -1, z: g.hip + 19 - s }; }
      else { const u = g.up ? -1 : 1, fz = g.up ? 0 : 6 + 5 * kick; F.fR = { x: g.sgn * (6 - 2 * kick) * G, y: 0, z: fz + fold * 6 }; F.fL = { x: -g.sgn * (6 - 2 * kick) * G, y: 0, z: fz + 2 + fold * 6 }; F.R.h = go(g.hR, g.sgn * (2 + 2 * kick), u > 0 ? 9 : -3); F.L.h = go(g.hL, -g.sgn * (2 + 2 * kick), u > 0 ? 9 : -3); F.back = u > 0; } return F;
    }
    if (mode === 'fall') { F.tilt = side ? -8 : 0; F.sq = -.35; const s = Math.sin(t * 22) * 1.5; F.fR = go(g.fR, side ? -c * 1 : 0, 2 + s); F.fL = go(g.fL, side ? c * 2 : 0, 4 - s); F.R.h = go(g.hR, side ? -c * 14 * G : g.sgn * 3, 16 + s); F.L.h = go(g.hL, side ? c * 4 * G : -g.sgn * 3, 14 - s); return F; }
    if (mode === 'dodge') { // a ball that rebounds
      const k = clamp(t, 0, 1), curl = Math.sin(clamp(k * 1.15, 0, 1) * PI), b = k < .14 ? 1 - k / .14 : k > .84 ? (k - .84) / .16 : 0; F.z = 17 * Math.sin(k * PI); F.sq = b ? b * .9 : .25 * curl; F.tilt = (side ? 26 : 12) * curl * (st.back ? -1 : 1);
      F.fR = go(g.fR, side ? c * 9 * curl : -g.sgn * 3 * curl, 10 * curl); F.fL = go(g.fL, side ? c * 5 * curl : g.sgn * 3 * curl, 12 * curl); F.R.h = mix(g.hR, side ? { x: c * 15 * G, y: 1, z: g.hip + 8 } : { x: g.sgn * 11 * G, y: 3, z: g.hip + 9 }, curl); F.L.h = mix(g.hL, side ? { x: c * 17 * G, y: -1, z: g.hip + 14 } : { x: -g.sgn * 11 * G, y: 3, z: g.hip + 9 }, curl); return F; }
    if (mode === 'guard') { const b = Math.sin(t * 7) * .6; F.sq = .3 + b * .06; F.tilt = 6; const h = (d, z, s) => (side ? { x: c * d * G, y: s, z } : { x: s * 7 * G, y: g.up ? -4 : 4, z }); F.R.h = h(19, g.sh - 6 + b, side ? 1 : g.sgn); F.L.h = h(23, g.sh + 3 + b, side ? -1 : -g.sgn); F.R.n = F.L.n = g.n * 1.08; return F; }
    if (mode === 'hurt') { const w = spring(t, 19, 5.5); F.sq = .75 * w; F.tilt = -15 * Math.max(0, spring(t, 6, 4)) - 3; F.R.h = go(g.hR, side ? -c * 7 * w : g.sgn * 5 * w, 9 * Math.abs(w)); F.L.h = go(g.hL, side ? -c * 4 * w : -g.sgn * 5 * w, 11 * Math.abs(w)); return F; }
    if (mode === 'stagger') { F.sq = .45 + .12 * Math.sin(t * 6); F.tilt = 13; F.R.h = go(g.hR, side ? c * 6 : 0, -5); F.L.h = go(g.hL, side ? c * 3 : 0, -7); return F; }
    // idle: it never stops bouncing
    const b = hopOf((t / BEAT) % 1, 5), l = hopOf((t / BEAT + .9) % 1, 5), w = land < .5 ? spring(land, 17, 7) : 0; Object.assign(F, b); if (w) { F.z *= 1 - Math.abs(w); F.sq = lerp(F.sq, 1, Math.max(0, w)); } F.fR = go(g.fR, 0, 0); F.fL = go(g.fL, 0, 0); F.toe = F.z > 1 ? 1 : 0; F.R.h = go(g.hR, side ? c * l.sq * 1.5 : g.sgn * l.sq * 2, l.z * .5 - l.sq * 3 - b.z * .3); F.L.h = go(g.hL, side ? c * l.sq * 1.5 : -g.sgn * l.sq * 2, l.z * .5 - l.sq * 3 - b.z * .3); return F;
  }

  // ----- Kong Gun: the fist goes INTO the forearm, the forearm swells like a spring under a weight, and then it lets go -----
  const KONG = { n: 32, lead: 17 };
  const wide = (g, F, k) => { F.fR = mix(g.fR, go(g.fR, g.side ? -g.c * 4 * g.G : g.sgn * 3, 0), k); F.fL = mix(g.fL, go(g.fL, g.side ? g.c * 3 * g.G : -g.sgn * 3, 0), k); };
  // the arm folded beside the body: elbow far behind, forearm pointing at the enemy
  const cocked = (g, a, el, fi, z) => (g.side ? { e: { x: -g.c * el * g.G, y: 2, z: z - 3 }, h: { x: -g.c * fi * g.G, y: 2, z } } : g.up ? { e: { x: g.sgn * 27 * g.G, y: 0, z: z - 9 }, h: { x: g.sgn * 23 * g.G, y: 1, z: z - 2 } } : { e: { x: g.sgn * 27 * g.G, y: 0, z: z - 1 }, h: { x: g.sgn * 22 * g.G, y: 2, z: z - 8 } });
  function kong(st, g) {
    const { t, wu, act, a } = st, d = (st.x && st.x[0]) || 0, ph = (st.x && st.x[1]) || 0, end = wu + act, F = fists(g), C = cocked(g, a, 27, 2, g.sh - 5), aim = g.side ? { x: g.c * 21 * g.G, y: -1, z: g.sh - 1 } : go(g.hL, g.sgn * 6, 8);
    if (t < wu) { const k = inOut(t / (wu * .42)), p = inOut((t - wu * .38) / (wu * .42)), sh = p >= .9 ? Math.sin(t * 75) * .9 : 0; wide(g, F, k); F.tilt = -9 * k; F.sq = .25 * k + .35 * p; F.R = { h: go(mix(g.hR, C.h, k), 0, sh), e: mix(mix(g.R, g.hR, .5), C.e, k), n: g.n * (1 + .3 * p), comp: p, a, tense: p }; F.L = { h: mix(g.hL, aim, k), n: g.n * .95 }; return F; }
    if (t < end) { const h = at(a, d + KONG.lead * g.G, lerp(g.sh - 4, 24, clamp(d / 40, 0, 1))), b = ph === 2, pop = clamp(d / 46, 0, 1); wide(g, F, 1); F.tilt = b ? 4 : 17; F.sq = b ? 0 : -.35; F.R = { h, n: lerp(g.n * 1.2, KONG.n * g.G, pop) * (ph === 1 ? 1.07 : 1), a, wave: b ? 4 * clamp(d / 60, 0, 1) : ph === 1 ? 2 : 0, phase: t * 45, wind: b ? 0 : 1, fat: 1.12 }; F.L = { h: g.side ? { x: -g.c * 13 * g.G, y: -1, z: g.sh - 9 } : go(g.hL, -g.sgn * 3, 6), n: g.n }; return F; }
    const q = t - end, k = inOut(q / .32), w = spring(q, 17, 5); F.tilt = -10 * w; F.sq = .55 * w; wide(g, F, 1 - k); F.R = { h: mix(at(a, 20 * g.G, g.sh - 6), g.hR, k), n: lerp(25, g.n, k), a, comp: .85 * Math.max(0, 1 - q / .3) }; // coming home it sinks into the arm once more
     F.L = { h: go(g.hL, 0, 5 * w), n: g.n }; return F;
  }
  // ----- Rhino Schneider: both legs fold against the belly, then the whole body leaves like an arrow, soles first -----
  // st.x = [moment the flight ended, 0 while it lasts]
  function rhino(st, g) {
    const { t, wu, act, a } = st, F = fists(g), c = g.c, G = g.G, stop = (st.x && st.x[0]) || 0, end = wu + act, s = g.side;
    const legs = (d, z, gap = 4) => { if (s) { F.fR = { x: c * d * G, y: 1, z }; F.fL = { x: c * (d - 2) * G, y: -1, z: z + gap }; } else { const u = Math.sin(a) < 0 ? -1 : 1; F.fR = { x: g.sgn * 6 * G, y: u * d * G, z }; F.fL = { x: -g.sgn * 6 * G, y: u * d * G, z: z + 1 }; } };
    if (t < wu) { const k = inOut(t / (wu * .5)), p = inOut((t - wu * .45) / (wu * .4)), sh = p >= .95 ? Math.sin(t * 70) * .8 : 0; F.sq = .8 * k * (1 - p) + .35 * p; F.tilt = lerp(8 * k, s ? -34 : -12, p); F.z = 13 * p + sh; F.fR = mix(g.fR, s ? { x: c * 13 * G, y: 1, z: g.hip - 4 } : { x: g.sgn * 8 * G, y: 0, z: g.hip - 5 }, p); F.fL = mix(g.fL, s ? { x: c * 14 * G, y: -1, z: g.hip + 2 } : { x: -g.sgn * 8 * G, y: 0, z: g.hip - 5 }, p); F.legComp = p; F.tense = p; F.R.h = mix(g.hR, s ? { x: -c * 15 * G, y: 1, z: g.hip + 14 } : go(g.hR, g.sgn * 4, 9), k); F.L.h = mix(g.hL, s ? { x: -c * 6 * G, y: -1, z: g.hip + 22 } : go(g.hL, -g.sgn * 4, 9), k); return F; }
    if (t < end) { const k = clamp((t - wu) / .1, 0, 1), hit = stop > 0; F.z = 13 + 4 * Math.sin(clamp((t - wu) / act, 0, 1) * PI); F.tilt = s ? -62 : -26; F.sq = hit ? .35 : -.4; legs(lerp(13, 35, out(k)) - (hit ? 5 * spring(t - stop, 26, 8) : 0), g.hip - 2); F.sole = 1; F.wind = hit ? 0 : 1; F.legComp = Math.max(0, 1 - (t - wu) / .07); F.R.h = s ? { x: -c * 25 * G, y: 1, z: g.hip + 8 } : go(g.hR, g.sgn * 3, 12); F.L.h = s ? { x: -c * 17 * G, y: -1, z: g.hip + 17 } : go(g.hL, -g.sgn * 3, 12); return F; }
    const q = t - end, f = clamp(q / .16, 0, 1); F.legComp = q < .16 ? .9 * Math.sin(f * PI) : 0; const w = q > .16 ? spring(q - .16, 15, 5) : 0, k = inOut((q - .3) / .3); F.z = 13 * (1 - f * f); F.tilt = q < .16 ? lerp(s ? -50 : -20, 14, f) : 14 * (1 - k) + 6 * w; F.sq = q < .16 ? 0 : Math.max(0, w) * 1.1 + .35 * (1 - k); F.fR = mix({ x: s ? c * 18 * G : g.fR.x, y: 1, z: 9 }, go(g.fR, s ? -c * 3 : 0), f); F.fL = mix({ x: s ? c * 20 * G : g.fL.x, y: -1, z: 9 }, go(g.fL, s ? c * 4 : 0), f); F.R.h = go(g.hR, s ? -c * 9 * (1 - k) : g.sgn * 4 * (1 - k), 4 * (1 - k)); F.L.h = go(g.hL, 0, -9 * (1 - k)); return F;
  }
  // ----- King Kong Gun: one arm takes in all the air it can hold, sinks into itself, and is let go -----
  const KING = { n: 62, lead: 31, fill: .58 };
  function king(st, g) {
    const { t, wu, act, rec, a } = st, d = (st.x && st.x[0]) || 0, ph = (st.x && st.x[1]) || 0, end = wu + act, F = fists(g), N = KING.n * g.G, over = g.side ? { x: -g.c * 17 * g.G, y: 1, z: g.sh + 28 * g.G } : { x: g.sgn * 27 * g.G, y: 0, z: g.sh + 22 * g.G }, back = g.side ? { x: -g.c * 29 * g.G, y: 1, z: g.sh + 7 } : { x: g.sgn * 34 * g.G, y: 0, z: g.sh + 4 }, aim = g.side ? { x: g.c * 22 * g.G, y: -1, z: g.sh + 1 } : go(g.hL, g.sgn * 7, 9);
    if (t < wu) { const u = t / wu, k = inOut(u / .3), f = clamp(u / KING.fill, 0, 1), gulp = clamp((Math.floor(f * 4) + inOut(clamp((f * 4) % 1 * 1.7, 0, 1))) / 4, 0, 1), p = inOut((u - .64) / .22), sh = u > .6 ? Math.sin(t * 80) * lerp(.4, 1.6, p) : 0, n = lerp(g.n, N, gulp); wide(g, F, k); F.tilt = lerp(-6 * k, -17, p); F.sq = .18 * k + .4 * p + .1 * Math.sin(f * 4 * PI * 2) * (f < 1 ? 1 : 0); F.R = { h: go(mix(mix(g.hR, over, k), back, p), sh, sh * .5), n: n * (1 - .06 * p), comp: p, cuff: .58, a: g.side ? a : PI / 2, behind: g.side ? 1 : 0, back: g.up ? 0 : 1, fat: lerp(1, 2.05, gulp), tense: p, bulge: f < 1 ? (f * 4) % 1 : null, king: gulp }; F.L = { h: mix(g.hL, aim, k), n: g.n }; F.power = u; return F; }
    if (t < end) { const b = ph === 2, h = at(a, d + KING.lead * g.G, lerp(g.sh, N * .42, clamp(d / 60, 0, 1))); wide(g, F, 1); F.tilt = b ? 2 : 22; F.sq = b ? .1 : -.4; F.R = { h, n: ph === 1 ? N * 1.08 : N, a, wave: b ? 7 * clamp(d / 70, 0, 1) : ph === 1 ? 4 : 0, phase: t * 38, wind: b ? 0 : 1, fat: 1.9, king: 1 }; F.L = { h: g.side ? { x: -g.c * 15 * g.G, y: -1, z: g.sh - 8 } : go(g.hL, -g.sgn * 4, 7), n: g.n }; return F; }
    const q = t - end, k = clamp(q / (rec * .62), 0, 1), e = inOut(k), w = spring(q, 11, 3.2), rest = g.side ? { x: g.c * 26 * g.G, y: 2, z: 0 } : { x: g.sgn * 25 * g.G, y: 3, z: 0 }, n = lerp(N * .92, g.n, e); F.tilt = 15 * (1 - e) - 6 * w; F.sq = .45 * (1 - e) + .3 * w; wide(g, F, 1 - e); F.R = { h: mix({ ...rest, z: n * .5 }, g.hR, into(k)), n, a: g.side ? a : PI / 2, fat: lerp(1.9, 1, e), wave: 4 * (1 - e), phase: t * 40, king: 1 - e }; F.L = { h: go(g.hL, g.side ? g.c * 5 * (1 - e) : 0, -6 * (1 - e)), n: g.n }; F.out = 1 - e; return F;
  }
  // ----- the transformation. Before START the normal pirate is drawn (prep), then the body fills up in three breaths -----
  const START = .56, SWELL = .78;
  const inflate = (t, m) => { const f = clamp((t - START) / SWELL, 0, 1); return t < START ? 0 : clamp((Math.floor(f * 3) + inOut(clamp((f * 3) % 1 * 1.5, 0, 1))) / 3 + .05 * Math.sin(f * PI * 6), .05, 1); };
  function prep(st, H) { const { t, S, a } = st, side = Math.abs(Math.cos(a)) > .5, c = Math.cos(a) < 0 ? -1 : 1, k = inOut(t / .2), coat = clamp((t - .16) / .34, 0, 1), sh = coat > 0 && coat < 1 ? Math.sin(t * 70) * .6 : 0; return { R: { h: mix(H.hR, side ? { x: c * 7 * S, y: 0, z: 30 * S + sh } : { x: Math.sign(H.R.x || 1) * -2 * S, y: 2, z: 28 * S + sh }, k), shape: 'fist', size: (6 + coat) * S, a, sag: side ? c * 7 : 4, coat }, L: { h: mix(H.hL, side ? { x: -c * 4 * S, y: 0, z: 15 * S } : { x: H.L.x * 1.5, y: 0, z: 14 * S }, k), shape: 'fist', size: 5 * S, a }, bend: -4 * k, tall: -Math.round(k * 2) }; }
  function change(st, g) {
    const { t, wu } = st, F = fists(g), f = clamp((t - START) / SWELL, 0, 1), blow = f < 1 ? Math.sin(f * PI * 6) : 0, r = clamp((t - wu) / .22, 0, 1), b = t > wu ? hopOf(clamp((t - wu) / .5, 0, 1), 15) : { z: 0, sq: 0 }; wide(g, F, .8); F.sq = t < wu ? .3 + .18 * blow : b.sq; F.z = b.z; F.tilt = t < wu ? -5 + 7 * f : -8 * Math.sin(r * PI);
    const mouth = g.side ? { x: g.c * lerp(9, 19, g.k) * g.G, y: 2, z: g.sh + 7 - 6 * g.k } : { x: g.sgn * 5 * g.G, y: 5, z: g.sh + 3 - 8 * g.k }, k = t < wu ? 1 - inOut((f - .72) / .28) : 0, roar = t > wu - .1 ? Math.sin(clamp((t - wu + .1) / .5, 0, 1) * PI) : 0; F.R.h = mix(go(g.hR, g.side ? -g.c * 13 * roar : g.sgn * 6 * roar, 15 * roar), mouth, k); F.L.h = go(g.hL, g.side ? g.c * 5 * roar : -g.sgn * 6 * roar, 15 * roar + 2 * blow); F.hk = clamp(.35 + f * .75, 0, 1); F.puff = f > 0 && f < .75 ? 1 : 0; return F;
  }
  function let_go(st, g) { const T = st.wu + st.act + st.rec, F = fists(g), s = Math.sin(st.t * 42) * (1 - st.t / T); F.sq = .25 + .15 * s; F.tilt = 6; F.R.h = go(g.hR, s * 2, -3); F.L.h = go(g.hL, -s * 2, -3); F.hk = 1 - inOut((st.t - st.wu) / (st.rec * .8)); return F; }
  const MOVES = { 'cast:konggun': kong, 'cast:rhino': rhino, 'cast:kingkong': king, 'cast:bouncemanon': change, 'cast:bouncemanoff': let_go };

  // ================= drawing =================
  const BW = 380, BH = 330, BX = 190, BY = 270; let buf = null, bx = null;
  // smoke ribbons that circle around shoulders and head; back and front half are drawn separately
  function ribbons(g, p, z, G, front, k, now, wild = 0) {
    if (k < .5) return; const t = now / 1000, vx = clamp(p.vx || 0, -170, 170), vy = clamp(p.vy || 0, -170, 170), a0 = g.globalAlpha;
    for (let i = 0; i < 4; i++) { // two low ones cross in front of the belly, two high ones stay behind the head
      if (front && i) continue; if (!i && wild > 1) continue; const w0 = t * (1.7 + wild * 1.8) * (i % 2 ? -1 : 1) + i * 2.3, len = 46, rx = [27, 31, 24, 29][i] * G, ry = [8, 6, 9, 7][i] * G, zz = z + [-17, -9, 5, 15][i] * G + Math.sin(t * 1.3 + i) * 3, dirn = i % 2 ? -1 : 1, pt = [];
      for (let j = 0; j < len; j++) { const q = j / len, a = w0 - q * 2.7 * dirn, s = Math.sin(a), curl = q * q * 9; if (!i && (s > 0) !== front) continue; const th = Math.sin((.08 + q * .92) * PI) * (2.4 + (i % 2) * .6) * (1 - q * .35); if (th < 1.1) continue; pt.push([p.x + Math.cos(a) * rx * (1 + q * .15) - vx * .12 * q, p.y + (i ? -Math.abs(s) : s) * ry - vy * .12 * q - zz - q * 8 + Math.sin(q * 9 - t * 6 + i) * (1 + q * 2.6) - Math.sin(q * 4) * curl * .3, th]); }
      g.globalAlpha = a0 * (front ? .6 : .9); for (const [d, c] of [[1, '#93a2c0'], [0, '#dfe7f3']]) { g.fillStyle = c; for (const [x, y, th] of pt) { const n = Math.round(th) + d; g.fillRect(Math.round(x - n / 2), Math.round(y - n / 2) + d, n, n); } } g.fillStyle = '#ffffff'; for (const [x, y, th] of pt) { const n = Math.max(1, Math.round(th) - 1); g.fillRect(Math.round(x - n / 2), Math.round(y - th / 2), n, Math.max(1, n - 1)); } } g.globalAlpha = a0;
  }
  // Q = parts of the normal pirate (head, hair, wings, tail, weapon), F = frame. top(fn) draws over the enemies
  function draw(E) {
    const { top, p, Q, F, g, now, armed } = E, ctx = PX.pen(E.ctx), { k, S, G, side, c, up } = g, by = {}; for (const q of Q.list) by[q.n] = q; if (!buf) { buf = document.createElement('canvas'); buf.width = BW; buf.height = BH; bx = buf.getContext('2d'); }
    const K = Q.look, lk = E.look, tone = PX.shade, f = Q.flip ? -1 : 1, sq = F.sq || 0, W = Math.max(7, Math.round(g.W * (1 + .13 * sq))), H = Math.max(8, Math.round(g.H * (1 - .15 * sq))), hip = g.hip * (1 - .36 * Math.max(0, sq)) + (sq < 0 ? -sq * 2 : 0), Z = F.z || 0, T = (F.tilt || 0) * PI / 180, tc = Math.cos(T), ts = Math.sin(T), u = up ? -1 : 1;
    // a point of the trunk: dx sideways, dz above the hips
    const on = (dx, dz) => (side ? { x: dx * tc + dz * ts * c, y: 0, z: hip + dz * tc - dx * ts * c } : { x: dx, y: ts * dz * .5 * u, z: hip + dz * (1 - .3 * Math.abs(ts)) }), scr = (q) => [q.x, q.y - q.z - Z];
    const fem = E.gender === 'fem', cloth = K.sleeve, hk = F.hk ?? 1, C = { key: `${K.skin}${cloth}${K.pants}${fem ? 1 : 0}${lk.clothes}`, skin: K.skin, cloth: lk.clothes === 'shirt' ? '#e8e4d8' : cloth, stripes: lk.clothes === 'shirt' ? E.stripe : null, belt: lk.trimHex || '#c8a030', band: fem ? (lk.clothes === 'vest' || lk.clothes === 'shirt' ? '#e8e4d8' : tone(cloth, .12)) : null, tone }, q = { skin: K.skin, tone, shoe: K.shoe, armed };
    const b = PX.pen(bx); b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, BW, BH); b.translate(BX, BY); b.imageSmoothingEnabled = false;
    const sR = on(g.R.x, g.R.z - g.hip), sL = on(g.L.x, g.L.z - g.hip), SH = { R: sR, L: sL }, ra = g.ra || lerp(2, 5.4, k) * G, rf = g.rf || lerp(2, 7.2, k) * G, PAL = { skin: armed ? '#241a2c' : HK, tone: armed ? atone : htone };
    const part = (n, pos, extra = 0) => { const P = by[n]; if (!P) return; const A = (by[n.replace('B', '')] || P).at, [x, y] = scr(pos); b.save(); b.translate(Math.round(x), Math.round(y)); if (extra) b.rotate(extra); b.scale(f, 1); b.drawImage(P.c, Math.round(-A[0] * S), Math.round(-A[1] * S), 48 * S, 64 * S); b.restore(); };
    const arm = (n, d, e) => { const a0 = scr(SH[n]), b0 = [e.h.x, e.h.y - e.h.z - Z], far = Math.hypot(b0[0] - a0[0], b0[1] - a0[1]), l = g.arm || 24 * G, comp = e.comp || 0, dirn = e.a != null ? e.a : side ? (c > 0 ? 0 : PI) : up ? -PI / 2 : PI / 2, fat = e.fat || 1; let el = null;
      if (e.e) el = [e.e.x, e.e.y - e.e.z - Z]; else if (far < l) { const m = Math.sqrt(Math.max(0, l * l - far * far)) / 2, nx = -(b0[1] - a0[1]) / (far || 1), ny = (b0[0] - a0[0]) / (far || 1), w = side ? (nx * c > 0 ? -1 : 1) : (nx * (a0[0] < 0 ? -1 : 1) > 0 ? 1 : -1); el = [(a0[0] + b0[0]) / 2 + nx * m * w, (a0[1] + b0[1]) / 2 + ny * m * w]; }
      const size = e.n, mouth = size * (e.cuff || .64), sink = comp > .04 && size > 7, end = sink ? [b0[0] - Math.cos(dirn) * size * .2, b0[1] - Math.sin(dirn) * size * .2] : b0, P = bend(a0, end, el, e), rw = Math.min(size * .36, rf * .86 * fat), rr = (v) => { let r = v < .45 ? lerp(ra * 1.12, ra * fat, v / .45) : lerp(ra * fat, lerp(rw, mouth * 1.12, comp), (v - .45) / .55) + (rf * fat - ra * fat) * Math.sin((v - .45) / .55 * PI) * (.95 - comp * .3); if (e.bulge != null) r += size * .1 * Math.exp(-(((v - .25 - e.bulge * .7) / .13) ** 2)); return Math.max(1.5, r * (far > 60 ? 1 - .16 * Math.sin(v * PI) : 1)); }, E0 = P[P.length - 1];
      if (e.wind) gale(d, E0, dirn, size, e.king, far); const w = E.weapon && by['hand' + n]; if (w && !comp) { d.save(); d.translate(Math.round(E0[0]), Math.round(E0[1])); d.scale(f, 1); d.drawImage(w.c, Math.round(-w.at[0] * S), Math.round(-w.at[1] * S), 48 * S, 64 * S); d.restore(); }
      if (sink && up && Math.sin(dirn) < -.5) sleeve(d, end, dirn, size, mouth, comp, armed, () => hand(d, 0, 0, dirn, PAL, size)); limb(d, P, rr, q, lerp(1, armed ? .02 : g.coat ?? .2, hk));
      if (sink) { if (!(up && Math.sin(dirn) < -.5)) sleeve(d, end, dirn, size, mouth, comp, armed, () => hand(d, 0, 0, dirn, PAL, size)); } else if (size > 7) hand(d, E0[0], E0[1], dirn, PAL, size); else RUBBER.hand(d, E0[0], E0[1], dirn, { ...q, ...(hk > .2 ? HAND : {}) }, 'fist', size); };
    // ground: legs behind the trunk
    const legs = (n) => { const ft = F['f' + n], j = on(side ? (n === 'R' ? -4 : 4) * c * k * G * .8 : (n === 'R' ? g.sgn : -g.sgn) * W * .2, 1), A = scr(j), foot = [ft.x, ft.y - ft.z - (Z > 0 && F.toe ? Math.max(0, Z - 3) : Z)], l = (g.hip * (g.knee || 1.04) + (F.sole ? 14 : 0)), D = Math.hypot(foot[0] - A[0], foot[1] - A[1]), m = Math.sqrt(Math.max(0, l * l - D * D)) / 2, dx = (foot[1] - A[1]) / (D || 1), dy = -(foot[0] - A[0]) / (D || 1), w = side ? (dx * c > 0 ? 1 : -1) : (dx * (A[0] < 0 ? -1 : 1) > 0 ? 1 : -1), kn = D < l ? [(A[0] + foot[0]) / 2 + dx * m * w, (A[1] + foot[1]) / 2 + dy * m * w] : null, lc = F.legComp || 0, ang = side ? (c > 0 ? 0 : PI) : u * PI / 2, P = bend(A, [foot[0], foot[1] - (F.sole || lc ? 0 : 3 * k)], kn), r0 = g.r0 || lerp(1.8, 5.2, k) * G, r1 = g.r1 || lerp(1.6, 3.3, k) * G, cut = lerp(.99, .5, hk);
      limb(b, P, (v) => (v < .5 ? lerp(r0, r0 * .92, v * 2) : lerp(r1 * 1.35, lerp(r1, r1 * 2.5, lc), (v - .5) * 2)), { skin: K.pants, tone, armed }, cut); const e = P.find((v) => v[2] >= .5); if (e && k > .4) { const w = Math.round(r0 * .95), x = Math.round(e[0]), y = Math.round(e[1]); b.fillStyle = OUT; b.fillRect(x - w - 1, y - 2, w * 2 + 3, 5); b.fillStyle = g.fur ? '#d6dbe6' : tone(K.pants, .3); b.fillRect(x - w, y - 1, w * 2 + 1, 3); b.fillStyle = g.fur ? '#ffffff' : tone(K.pants, .55); for (let i = -w; i < w; i += 2) b.fillRect(x + i, y - 1, 1, 2); }
      if (lc > .04) sleeve(b, foot, ang, 13 * G, 9.6 * G, lc, armed, () => RUBBER.foot(b, 0, 0, ang, { shoe: K.shoe, tone }, 12 * G)); else if (F.sole) { const [x, y] = [foot[0], foot[1]]; if (F.wind) gale(b, [x, y], ang, 13 * G, 0, 30); RUBBER.foot(b, x, y, ang, { shoe: K.shoe, tone }, 12 * G); } else boot(b, foot[0], foot[1] + 1, c, { shoe: K.shoe, tone }, (g.boot || lerp(.8, 1, k)) * G, side ? 'side' : 'front'); };
    const inFront = (e) => e && !up && !e.behind && !e.back && Math.hypot(e.h.x, e.h.y) > 40 && e.a != null, back = (e) => e.behind || (up && (e.a != null)) || F.back;
    const wing = { seraphim: ['#2a2630', '#4a4454', '#17141c', 34], lunarian: ['#1c1a22', '#3c3846', '#100e14', 34], cloud: ['#f4f0e6', '#d4ccbc', '#a8a090', 22] }[E.race], wings = () => { if (!wing) return; const [x, y] = scr(on(side ? -W * .3 * c : 0, H * .86)); for (const sg of side ? [-c] : [-1, 1]) feathers(b, x + (side ? 0 : sg * W * .2), y, sg, wing, G * (.4 + .6 * k), now, (side ? .82 : 1), clamp(-(p.zv || 0) / 110, -1, 1)); }; if (!up) wings();
    if (F.R && back(F.R)) arm('R', b, F.R); if (side || up || F.back) { if (F.L && !inFront(F.L)) arm('L', b, F.L); if (up && F.R && !back(F.R)) arm('R', b, F.R); } else if (F.R && F.R.back && !back(F.R)) arm('R', b, F.R);
    const neck = on(side ? 3 * c * k * G : 0, H * .985), mid = on(0, H * .56), ht = side ? T * c * .4 : 0, hh = 5 * S, headAt = { x: neck.x + Math.sin(ht) * hh, y: neck.y + (side ? 0 : 1 * k), z: neck.z + Math.cos(ht) * hh - 1.5 * k };
    const hair = (front) => { if (E.hair) { const [x, y] = scr(headAt); E.hair(b, x, y, front, g, ht); } };
    if (!up) part('torsoB', mid, side ? Math.round(T * c / (PI / 12)) * PI / 12 * .7 : 0); if (!E.hair || !E.hairUp) part('headB', headAt, ht); hair(false); const legsFirst = !(side && F.tilt < -25) && !(F.sole && !up); if (legsFirst) { legs('L'); legs('R'); }
    { const V = side ? 'side' : up ? 'back' : 'front', art = (g.torso || torso)(W, H, V, C, k < .15 ? 0 : clamp(k * 1.15 - .1, 0, 1), hk * k), m = on(0, H * .5), [x, y] = scr(m); b.save(); b.translate(Math.round(x), Math.round(y)); const r = side ? Math.round(T * c / (PI / 24)) * PI / 24 : 0; if (r) b.rotate(r); if (side && c < 0) b.scale(-1, 1); const v = side ? 1 : 1 - .16 * Math.abs(ts); b.drawImage(art, -Math.round(art.width / 2), -Math.round(art.height * v / 2), art.width, Math.round(art.height * v)); b.restore(); }
    if (!legsFirst) { legs('L'); legs('R'); } if (up) { wings(); part('torsoB', mid); part('backT', mid); }
    part('head', headAt, ht); hair(true);
    if (!side && !up) { if (F.L && !inFront(F.L) && !F.back) arm('L', b, F.L); } if (F.R && !back(F.R) && !up && !inFront(F.R) && !(!side && F.R.back)) arm('R', b, F.R);
    if (E.tint) { b.setTransform(1, 0, 0, 1, 0, 0); b.globalCompositeOperation = 'source-atop'; b.fillStyle = E.tint; b.fillRect(0, 0, BW, BH); b.globalCompositeOperation = 'source-over'; }
    b.flush(); const X = Math.round(p.x), Y = Math.round(p.y), zz = hip + H * .75 + Z; const smoke = E.steam || ribbons; smoke(ctx, p, zz, G, false, k * (F.hk ?? 1), now, F.power || 0, g); if (E.alpha != null) ctx.globalAlpha = E.alpha; ctx.drawImage(buf, X - BX, Y - BY); ctx.globalAlpha = 1; smoke(ctx, p, zz, G, true, k * (F.hk ?? 1), now, F.power || 0, g);
    for (const n of ['L', 'R']) if (inFront(F[n])) top((d) => { d.save(); d.translate(X, Y); arm(n, d, F[n]); d.restore(); });
    if (F.polys) top((d) => { d.save(); d.translate(X, Y); for (const o of F.polys) SNAKE.cord(d, scr(SH[o.n]), o, { ra, rf, G, q, PAL, armed, S }); d.restore(); });
    if (F.tense > .3) strain(ctx, X, Y - zz + 6, F.tense, now, F.power ? 1 : 0); ctx.flush();
  }
  // wings of the Lunarians, the Seraphim and the people of the sky, grown with the body: long feathers in two rows, outlined, beating with the flight
  function feathers(g, x, y, sg, [c0, c1, c2, n0], z, now, w, beat) { const n = Math.round(n0 * z * w), fl = Math.sin(now / 300) * .8 + beat * 2.4, A = []; for (let i = 0; i < n; i++) { const k = i / n, top = -Math.sin(k * 2.1) * 17 * z * (n0 > 30 ? 1 : .7) - k * fl * 3, len = (7 + Math.sin(k * PI * .92) * 17) * z * (n0 > 30 ? 1 : .65) * (i % 5 === 4 ? .84 : 1) + (i % 5) * .5; A.push([Math.round(x + sg * i), Math.round(y + top), Math.max(2, Math.round(len))]); } g.fillStyle = OUT; for (const [X, Y, l] of A) g.fillRect(X - 1, Y - 1, 3, l + 2); A.forEach(([X, Y, l], i) => { g.fillStyle = i % 5 === 4 ? c2 : c0; g.fillRect(X, Y, 1, l); g.fillStyle = i % 5 === 4 ? c0 : c1; g.fillRect(X, Y, 1, Math.max(1, Math.round(l * .16))); g.fillStyle = c2; g.fillRect(X, Y + Math.round(l * .46), 1, 1); if (i % 5 < 2) { g.fillStyle = c1; g.fillRect(X, Y + Math.round(l * .6), 1, Math.round(l * .22)); } }); }
  const atone = (c, a) => (a > .39 ? '#e6b8ff' : a > .3 ? '#7a44b8' : a > .1 ? '#4a3860' : a > -.3 ? '#150d1c' : a > -.4 ? '#2e1444' : a > -.5 ? '#3c1a58' : '#6a32a0'); // with Armament on, the light turns violet
  // THE COMPRESSION, for fists and feet: the limb opens like a wide mouth, crimson rings pile up around it, and what was at the end sinks inside.
  // at = centre of the opening, a = where it points, n = size of the fist, w = half width of the opening, k = how deep it is (0-1), inner() draws the fist at 0, 0
  function sleeve(g, at, a, n, w, k, armed, inner) {
    const ca = Math.cos(a), sa = Math.sin(a), side = Math.abs(ca) > .5, flat = side ? .44 : .8, [edge, hot, dark, body, shine] = armed ? ['#7a3cc0', '#b478f0', '#0e0814', '#241a2c', '#f0dcff'] : ['#a81c38', '#e0405c', '#0b070c', HK, GLEAM], X = at[0], Y = at[1], N = n > 40 ? 5 : n > 16 ? 4 : 3;
    // a disc seen at an angle: solid rows of pixels, so its border is always closed
    const disc = (d, r, col) => { const ax = Math.max(1, side ? r * flat : r), ay = Math.max(1, side ? r : r * flat), cx = X + ca * d, cy = Y + sa * d, m = Math.round(ay); g.fillStyle = col; for (let y = -m; y <= m; y++) { const h = ax * Math.sqrt(Math.max(0, 1 - (y / (m + .35)) ** 2)), x0 = Math.round(cx - h), x1 = Math.round(cx + h); g.fillRect(x0, Math.round(cy) + y, x1 - x0 + 1, 1); } };
    // from the widest ring, far behind, to the one that holds the fist
    const gap = Math.max(2.2, n * .115) * lerp(.55, 1, k), R = (i) => w * lerp(.74, .8, k) + i * Math.max(1.9, w * .13) * lerp(.35, 1, k), th = n > 40 ? 2 : 1;
    for (let i = N; i >= 0; i--) { const d = -i * gap, q = R(i); disc(d, q + 1, OUT); disc(d, q, i % 2 ? edge : hot); disc(d - ca * .6, q - th, body); const X0 = X + ca * d, Y0 = Y + sa * d, ax = side ? q * flat : q, ay = side ? q : q * flat; g.fillStyle = shine; if (i === 0 || i === N) for (let t = -2.35; t < -1.9; t += .16) g.fillRect(Math.round(X0 + Math.cos(t) * ax * .84), Math.round(Y0 + Math.sin(t) * ay * .84), 1, 1); }
    const r0 = R(0) - th - 1; disc(0, r0, edge); disc(0, r0 - 1, dark);
    // the fist sits inside: only what is in front of the hole can be seen
    g.save(); g.beginPath(); const L = n * 1.7, bx = -r0 * flat * .3; if (side) g.rect(Math.round(ca > 0 ? X + bx : X - bx - L), Math.round(Y - L), Math.round(L), Math.round(L * 2)); else if (sa > 0) g.rect(Math.round(X - L), Math.round(Y - L), Math.round(L * 2), Math.round(L * 2)); else g.rect(Math.round(X - L), Math.round(Y - L - n * .05), Math.round(L * 2), Math.round(L)); g.clip(); const o = n * lerp(.42, side ? .06 : 0, k); g.translate(Math.round(X + ca * o), Math.round(Y + sa * o)); if (!side) { const z = lerp(1, .86, k); g.scale(z, z); } inner(); g.restore();
  }
  // a hardened hand of any size: small ones are drawn simpler, so they stay clean
  function hand(g, x, y, a, P, n) {
    if (n >= 14) return GIANT.hand(g, x, y, a, P, n); const ca = Math.cos(a), sa = Math.sin(a), side = Math.abs(ca) > .5, f = ca < 0 ? -1 : 1, h = Math.max(3, Math.round(n * .46)), X = Math.round(x), Y = Math.round(y), v = P.skin !== HK, [rim, body, lite, line, shine] = v ? ['#7a3cc0', '#241a2c', '#4a3860', '#9a50d8', '#f0dcff'] : ['#94193a', HK, '#4a3542', '#7a1830', GLEAM];
    const w = side ? h + 1 : h, row = (k, e, col) => { g.fillStyle = col; for (let q = Math.ceil(-h - e); q <= h + e; q++) { const i = Math.floor(h + e - Math.abs(q)), c = i <= 0 ? 2 : i === 1 ? 1 : 0, m = Math.floor(w + e) - c; g.fillRect(X - m + k, Y + Math.round(q), m * 2 + 1, 1); } }; row(0, 1, OUT); row(0, 0, rim); row(0, -.5, body);
    g.fillStyle = lite; g.fillRect(X - w + 3, Y - h + 1, w * 2 - 5, 1); g.fillStyle = line; if (side) { for (let i = 1; i < 4; i++) g.fillRect(f > 0 ? X + 1 : X - w + 1, Y - h + Math.round(i * h / 2), w - 1, 1); g.fillStyle = shine; g.fillRect(X + f * (w - 1), Y - h + 2, 1, 1); g.fillRect(X + f * (w - 1), Y + 1, 1, 1); } else { for (let i = -1; i < 2; i++) g.fillRect(X + i * Math.max(2, Math.round(w * .55)), Y - h + 1, 1, sa > 0 ? h : h - 1); g.fillStyle = shine; g.fillRect(X - w + 2, Y - h + 2, 1, 1); g.fillRect(X + 1, Y - h + 2, 1, 1); }
  }
  // tension: short strokes running toward the body, and black-red sparks for the biggest blow
  function strain(g, x, y, k, now, big) { for (let i = 0; i < (big ? 14 : 8); i++) { const a = i * 2.399 + Math.floor(now / 90) * .7, l = (big ? 46 : 32) - ((now / 7 + i * 13) % 17), n = big ? 6 : 4; g.fillStyle = i % 3 ? '#ffffff' : HOT; for (let j = 0; j < n; j++) g.fillRect(Math.round(x + Math.cos(a) * (l + j)), Math.round(y + Math.sin(a) * (l + j) * .85), 1, 1); } if (big && k > .7) for (let i = 0; i < 3; i++) { let px = x + Math.cos(i * 2 + now / 130 | 0) * 30, py = y - 20 + i * 14; g.fillStyle = i % 2 ? '#2a0a14' : HOT; for (let j = 0; j < 9; j++) { g.fillRect(Math.round(px), Math.round(py), 2, 1); px += ((j * 7 + i + (now / 60 | 0)) % 3 - 1) * 3; py += 2; } } }
  // the wake of a hardened fist: black core, crimson and white lines
  function gale(g, E, a, n, king, room) { const c = Math.cos(a), z = Math.sin(a), t = performance.now() / 30, m = king ? 11 : 7; for (let i = 0; i < m; i++) { const w = (i - (m - 1) / 2) * n * (king ? .11 : .16), s = n * .4 + Math.abs(i - (m - 1) / 2) * 2, len = Math.min(room, (king ? 52 : 34) - Math.abs(i - (m - 1) / 2) * 4 + (i * 7 + t) % 9); g.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? HOT : '#3a0d1a'; for (let j = 0; j < len; j++) g.fillRect(Math.round(E[0] - c * (s + j) - z * w), Math.round(E[1] - z * (s + j) + c * w), 1, j < len * .5 && king ? 2 : 1); } }

  // ================= gameplay (only for your own pirate) =================
  function tick(p, m, dt, g) {
    const S = p.scale || 1, G = gs(S), c = Math.cos(p.face), s = Math.sin(p.face); m.sn = m.sn || {}; const once = (k, f) => { if (!m.sn[k]) { m.sn[k] = 1; f(); } };
    if (m.parts === 'gear') { if (!m.on) { once('s', () => g.sigh(p)); if (p.t >= m.wu) once('now', () => g.gearOff()); return; } once('s', () => g.breath()); if (p.t > .16) once('coat', () => g.harden()); for (let i = 0; i < 3; i++) if (p.t > START + SWELL * i / 3) once('g' + i, () => { g.gulp(i, p); g.whiff(p.x, p.y, 16 + i * 10, 5 + i * 3); }); if (p.t >= m.wu) once('now', () => g.gearOn(m.on)); if (p.t > m.wu + .44) once('land', () => g.bounce(p.x, p.y, 1)); return; }
    if (m.parts === 'kong' || m.parts === 'king') { const K = m.parts === 'king';
      once('pull', () => (K ? g.breath() : g.stretch(.3))); if (K) for (let i = 0; i < 4; i++) if (p.t > m.wu * KING.fill * i / 4) once('g' + i, () => { g.gulp(i, p); g.whiff(p.x - c * 14, p.y, 40, 4); }); if (p.t > m.wu * (K ? .64 : .38)) once('comp', () => g.squeeze(K ? .45 : .25, K)); if (m.ph === 'out') once('go', () => { g.fling(K ? 7 : 6); g.dust(p.x - c * 10, p.y, K ? 12 : 7); g.whiff(p.x - c * 8, p.y, 30 * G, K ? 12 : 6); g.walk(p, -c * (K ? 6 : 3), -s * (K ? 6 : 3)); });
      BARA.reach(p, m, dt, { ...g, swish() {}, pop() {}, clack: () => g.snap(), impact: (x, y, b) => { if (!K) return b ? g.kongHit(x, y, p.face) : g.giantWall(x, y, p.face); g.kingHit(x, y, p.face); const R = m.rig.wave * G; for (const t of g.targets()) if (!(p.hitSet && p.hitSet.has(t)) && Math.hypot(t.x - x, t.y - y - 22) < R + t.r) g.hit(t, { ...m, m: m.rig.share, stag: m.stag * .4, knock: m.knock * .5 }, Math.atan2(t.y - y - 22, t.x - x)); }, hit: (t, mm, a) => { p.hitSet && p.hitSet.add(t); g.hit(t, mm, a); } });
      if (m.x) m.x[1] = m.ph === 'back' ? 2 : m.ph === 'hit' ? 1 : 0; if (p.t > m.wu + m.act + (K ? .12 : .2)) once('drop', () => (K ? (g.thud(p.x + c * 24 * G, p.y), g.sigh(p)) : g.bounce(p.x, p.y, 0))); return; }
    if (m.parts === 'rhino') { const B = m.rig, end = m.wu + m.act; m.x = m.x || [0]; m.act0 = m.act0 || m.act; once('pull', () => g.stretch(.35)); if (p.t > m.wu * .45) once('comp', () => g.squeeze(.25)); if (p.t < m.wu) return;
      once('go', () => { g.fling(6); g.dust(p.x, p.y, 9); g.whiff(p.x - c * 10, p.y, 16, 9); }); p.ghost = true; const stop = (wall) => { m.x[0] = p.t; m.act = p.t - m.wu + .13; if (wall) g.giantWall(p.x + c * 26 * G, p.y + s * 26 * G - 18, p.face); };
      if (p.t < end && !m.x[0]) { const v = B.dist / m.act0 * dt * (1.35 - .7 * (p.t - m.wu) / m.act0), x0 = p.x, y0 = p.y; g.walk(p, c * v, s * v); m.go = (m.go || 0) + Math.hypot(p.x - x0, p.y - y0); const hx = p.x + c * 24 * G, hy = p.y + s * 24 * G; let big = 0;
        for (const t of g.targets()) if (!p.hitSet.has(t) && Math.hypot(t.x - hx, t.y - hy) < t.r + B.size * G) { p.hitSet.add(t); g.hit(t, m, p.face); g.kongHit(t.x - c * 6, t.y - 20, p.face); if (!t.def || !t.def.weak) big = 1; } // light enemies are swept away, heavy ones stop you
        if (big) stop(0); else if (Math.hypot(p.x - x0, p.y - y0) < v * .35 || g.solid(hx, hy)) stop(1); }
      if (p.t > m.wu + m.act + .15) once('land', () => g.bounce(p.x, p.y, 1)); }
  }
  // height, bounces in the air and landings. p.z = height, p.zv = vertical speed, p.airN = rebounds left
  function air(p, dt, on, B, g) {
    if (p.airN == null) p.airN = B.bounces; p.landT = (p.landT ?? 9) + dt; if (!(p.z > 0) && !(p.zv > 0)) { p.z = p.zv = 0; p.fall = false; if (p.landT > B.refill && p.airN < B.bounces) p.airN = B.bounces; return; }
    p.zv -= B.gravity * dt; p.z += p.zv * dt; if (p.z > 0) return; p.z = p.zv = 0; p.fall = false; p.landT = 0; if (on) g.bounce(p.x, p.y, 1);
  }
  return { sleeve, hand, atone, feathers, hopOf, bufs: () => [buf, BX, BY], HAND, torso, limb, bend, geo, stance, draw, tick, air, prep, inflate, START, MOVES, KONG, KING, BEAT, gs, frame: (clip, st, g) => MOVES[clip](st, g) };
})();
