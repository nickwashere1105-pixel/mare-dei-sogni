// Mare dei Sogni — Gear 4: Snakeman. Lean body, hair standing up like a flame, Haki on forearms and shins, a scarf of steam.
// PYTHON is the heart of it: a fist that flies in straight lines, turns at sharp angles toward its target and gets faster at every turn, always tied to the shoulder by the arm.
// fly() moves the fists (only for your own pirate), pack() turns them into numbers, frame() reads those numbers: you and your friends see the same path. Everything to tune is in combat-data.js.
'use strict';
window.SNAKE = (() => {
  const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, inOut = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, mix = (p, q, k) => ({ x: lerp(p.x, q.x, k), y: lerp(p.y, q.y, k), z: lerp(p.z, q.z, k) }), spring = (t, f = 20, d = 6) => (t < 0 ? 0 : Math.cos(t * f) * Math.exp(-t * d));
  const OUT = '#16110d', HK = '#1c151f', turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  // ================= the body =================
  // a lean trunk: wide shoulders, narrow waist, drawn muscles, clothes blown open
  function torso(w, h, view, C, open, hk) {
    open = Math.round(open * 6) / 6; hk = Math.round(hk * 6) / 6;
    return GIANT.kept(`n${w}.${h}.${view}.${C.key}.${open}.${hk}`, () => {
      const c = document.createElement('canvas'); c.width = w + 2; c.height = h + 2; const g = c.getContext('2d'), half = (v) => (view === 'side' ? 1 - .22 * Math.sin(clamp((v - .3) / .6, 0, 1) * PI) - (v < .1 ? .16 : 0) : v < .12 ? .86 : 1 - .3 * open * inOut((v - .25) / .55) - .04 * (1 - open)), on = (x, y) => y >= 0 && y < h && Math.abs((x + .5 - w / 2) / (w / 2)) <= half((y + .5) / h);
      const T = (col, l) => (l > .55 ? C.tone(col, .16) : l > -.45 ? col : C.tone(col, -.2));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!on(x, y)) continue; const v = (y + .5) / h, n = (x + .5 - w / 2) / (w / 2) / half(v), l = -n * .75 - (v - .3) * .8, gap = view === 'back' ? 0 : lerp(.12, .56, open) - v * .06, cloth = view === 'side' ? n < lerp(.9, -.18, open) : Math.abs(n) > gap; let col;
        if (y >= h - 2) col = T(C.belt, l + .3); else if (cloth) { col = T(C.cloth, l); if (C.stripes && y % 4 < 2) col = T(C.stripes, l); if (view === 'back' && Math.abs(x + .5 - w / 2) < .6 && v > .25) col = C.tone(C.cloth, -.28); if (view === 'front' && Math.abs(Math.abs(n) - gap) < 1.6 / w) col = C.tone(C.cloth, -.35); }
        else if (C.band && v > .22 && v < .5) col = T(C.band, l + .2); else col = T(C.skin, l);
        g.fillStyle = col; g.fillRect(x + 1, y + 1, 1, 1);
      }
      if (open > .4 && view !== 'back') { const dk = C.tone(C.skin, -.32), hi = C.tone(C.skin, .24), put = (x, y, c2, a = 1) => { g.fillStyle = c2; g.fillRect(Math.round(x), Math.round(y), a, 1); }, m = (w + 2) / 2, Y = (v) => 1 + v * h;
        if (view === 'front') { if (!C.band) { put(m - 3, Y(.36), dk, 2); put(m + 1, Y(.36), dk, 2); put(m - 3, Y(.18), hi, 2); } for (const v of [.52, .66, .78]) { put(m - 2.4, Y(v), dk, 2); put(m + .6, Y(v), dk, 2); } for (let y = Y(.46); y < Y(.84); y++) put(m - .5, y, dk); }
        else { if (!C.band) put(m + w * .12, Y(.36), dk, 3); for (const v of [.52, .66, .78]) put(m + w * .2, Y(v), dk, 2); } }
      g.fillStyle = OUT; for (let y = -1; y <= h; y++) for (let x = -1; x <= w; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) g.fillRect(x + 1, y + 1, 1, 1);
      return c;
    });
  }
  // hair that stands up like a black flame, in the pirate's own colour. st = { col, light, dark, w, hat, bald }
  function hair(st, k, now, p) {
    return (g, x, y, front, G, ht) => {
      if (st.bald || k < .12) return; const z = G.S, w = st.w * z, top = y - 5 * z, sway = clamp(-(p.vx || 0) * .035, -6, 6), n = front ? (st.hat ? 0 : 4) : 6; if (st.back && front) return;
      g.save(); g.translate(Math.round(x), Math.round(y)); if (ht) g.rotate(ht); g.translate(-Math.round(x), -Math.round(y));
      const L = []; for (let i = 0; i < n; i++) { const u = n > 1 ? i / (n - 1) - .5 : 0, h = (front ? 5 + 2 * Math.sin(i * 2.3 + 1) : 15 - Math.abs(u) * 12 + 2.5 * Math.sin(i * 2.6 + .6)) * z * inOut((k - .1) / .7), bx = x + u * w * (front ? .8 : 1.02), bw = (front ? 3 : 5.6) * z, ph = now / 230 + i * 1.7, R = []; for (let j = 0; j < h; j++) { const q = j / h; R.push([bx + u * 9 * z * q * q + Math.sin(q * 3.6 - ph) * q * 2.6 * z + sway * q * q, top + (front ? 1 : 4) * z - j, Math.max(1, bw * Math.cos(q * PI / 2) ** .8), q]); } L.push(R); }
      for (const R of L) { g.fillStyle = OUT; for (const [cx, y0, ww] of R) g.fillRect(Math.round(cx - ww / 2) - 1, Math.round(y0) - 1, Math.round(ww) + 2, 2); } L.forEach((R, i) => { for (const [cx, y0, ww, q] of R) { const X = Math.round(cx - ww / 2), W = Math.round(ww); g.fillStyle = q > .84 ? st.light : st.col; g.fillRect(X, Math.round(y0), W, 1); if (W > 2) { g.fillStyle = st.dark; g.fillRect(X + W - 1, Math.round(y0), 1, 1); if (q > .2 && q < .7) { g.fillStyle = st.light; g.fillRect(X, Math.round(y0), 1, 1); } } } });
      g.restore();
    };
  }
  // the scarf: two streams of round smoke from the back of the neck, out over the shoulders and up, pulled back by the movement
  function scarf(g, p, z, G, front, k, now, wild = 0) {
    if (k < .3) return; const t = now / 1000, vx = clamp(p.vx || 0, -220, 220), vy = clamp(p.vy || 0, -220, 220), a = clamp((k - .3) / .5, 0, 1), sp = Math.hypot(vx, vy) / 220, B = [];
    if (front) return; // the smoke stays behind the pirate: face, chest and enemies are never covered
    for (const s of [-1, 1]) for (let i = 0; i < 15; i++) { const q = (i + (t * 1.7) % 1) / 15, th = q * 3.4 - .5, out = (3 + 25 * Math.sin(Math.min(1, q * 1.5) * PI / 2) - 13 * q * q * (1 + .4 * Math.sin(t * 1.3 + s))) * (1 - sp * .5), up = (3 + Math.sin(th) * 5 + 27 * q * q) * (1 - sp * .5) * (1 + wild * .3), r = [3.6, 2.6, 4.3, 3][i % 4] * Math.sin((.2 + q * .78) * PI) ** .7 * (1 + .14 * Math.sin(t * 6 + i * 2)) * (1 + wild * .2) * a * G; B.push([p.x + s * out * G + Math.sin(q * 7 - t * 4 + s) * 2 * q * G + (i % 2 ? 1.6 : -1.6) * s * q * G - vx * .2 * q, p.y - z - 4 * G - up * G - vy * .15 * q + (i % 3 - 1) * 1.6 * G, r]); }
    for (let i = B.length - 1; i >= 0; i--) if (B[i][2] < 1) B.splice(i, 1);
    const a0 = g.globalAlpha; g.globalAlpha = a0 * (front ? .85 : .96); for (const [x, y, r] of B) GIANT.stamp(g, r + 1, '#8f9bb8', x, y); for (const [x, y, r] of B) GIANT.stamp(g, r, '#d3dcec', x, y); for (const [x, y, r] of B) if (r > 1.4) GIANT.stamp(g, r * .72, '#ffffff', x - r * .18, y - r * .24); g.globalAlpha = a0;
  }

  // geometry of the body: k = how complete the form is, leg = legs of this pirate, wide = shoulders of this pirate
  function geo(k, S, dir, leg, sgn, wide) {
    const G = S, side = dir === 1 || dir === 3, c = dir === 3 ? -1 : 1, W = lerp(side ? wide * .7 : wide, side ? 9.5 : wide + 4.5, k) * G, H = lerp(12, 15, k) * G, hip = leg + 5 * k * G, sh = hip + H * .84, o = (fx, fz, bx) => (side ? { x: c * fx * G, y: 0, z: hip + fz * G } : { x: bx * G, y: 1, z: hip + fz * G });
    return { k, S, G, side, c, up: dir === 2, sgn: side ? c : sgn, W, H, hip, sh, torso, ra: lerp(1.6, 2.1, k) * G, rf: lerp(1.6, 3.3, k) * G, r0: lerp(1.7, 2.9, k) * G, r1: lerp(1.4, 1.9, k) * G, arm: lerp(12, 17, k) * G, knee: 1.02, boot: .72, coat: .34, fur: 1, n: lerp(5, 9.5, k) * G,
      R: side ? { x: -1.5 * c * k, y: 0, z: sh } : { x: sgn * W * .5, y: 0, z: sh }, L: side ? { x: 2.5 * c * k, y: 0, z: sh } : { x: -sgn * W * .5, y: 0, z: sh },
      hR: o(lerp(1, -9, k), lerp(3, 4, k), sgn * lerp(7, 12.5, k)), hL: o(lerp(-1, 13, k), lerp(3, 9, k), -sgn * lerp(7, 12, k)), fR: side ? { x: -c * lerp(1, 7, k) * G, y: 1, z: 0 } : { x: sgn * lerp(3, 7.5, k) * G, y: 0, z: 0 }, fL: side ? { x: c * lerp(1, 7, k) * G, y: -1, z: 0 } : { x: -sgn * lerp(3, 7.5, k) * G, y: 0, z: 0 } };
  }
  const go = (p, x = 0, z = 0, y = 0) => ({ x: p.x + x, y: p.y + y, z: p.z + z }), base = (g, o = {}) => ({ R: { h: { ...g.hR }, n: g.n }, L: { h: { ...g.hL }, n: g.n }, fR: { ...g.fR }, fL: { ...g.fL }, z: 0, sq: .14, tilt: g.side ? 9 : 3, ...o });
  // light feet, low hips, hands ready. It shifts its weight like a snake about to strike, it never bounces
  const STEP = [[34, 0], [20, 0], [2, 0], [-18, 0], [-34, 3], [-14, 11], [16, 12], [38, 5]];
  function stance(mode, t, st, g) {
    const F = base(g), { G, c, side } = g;
    if (mode === 'walk' || mode === 'run') { const run = mode === 'run', ph = (t / (run ? .3 : .42)) % 1, leg = (q) => { const x = ((q % 1) + 1) % 1 * 8, i = Math.floor(x), u = x - i, a = STEP[i], b = STEP[(i + 1) % 8]; return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; }, A = leg(ph), B = leg(ph + .5), l = (run ? .46 : .27) * G; F.tilt = side ? (run ? 33 : 17) : run ? 13 : 7; F.sq = run ? .26 : .14; F.z = run ? 1.8 * Math.abs(Math.sin(ph * PI * 2)) : .8 * Math.abs(Math.sin(ph * PI * 2));
      if (side) { F.fR = { x: c * A[0] * l, y: 1, z: A[1] * (run ? 1 : .6) }; F.fL = { x: c * B[0] * l, y: -1, z: B[1] * (run ? 1 : .6) }; } else { F.fR = go(g.fR, -g.sgn * 2, A[1] * .7, A[0] * .06); F.fL = go(g.fL, g.sgn * 2, B[1] * .7, B[0] * .06); }
      const w = Math.sin(ph * PI * 2); if (run) { F.R.h = side ? { x: -c * (19 + w) * G, y: 1, z: g.hip + (9 + w) * G } : go(g.hR, g.sgn * 3, 2 + w, g.up ? 0 : -3); F.L.h = side ? { x: -c * (13 - w) * G, y: -1, z: g.hip + (14 - w) * G } : go(g.hL, -g.sgn * 3, 2 - w, g.up ? 0 : -3); } else { F.R.h = go(g.hR, side ? -c * w * 3 * G : 0, Math.abs(w)); F.L.h = go(g.hL, side ? c * w * 3 * G : 0, Math.abs(w)); } return F; }
    if (mode === 'dodge') { const k = clamp(t, 0, 1), l = Math.sin(Math.min(1, k * 1.5) * PI / 2) * (1 - inOut((k - .75) / .25)), b = st.back ? -1 : 1; F.tilt = (side ? 11 + 44 * l * b : 4 + 16 * l); F.sq = .3 + .5 * l; F.fR = side ? { x: -c * b * lerp(8, 19, l) * G, y: 1, z: 1 } : go(g.fR, g.sgn * 3 * l); F.fL = side ? { x: c * b * lerp(7, 9, l) * G, y: -1, z: 0 } : go(g.fL, -g.sgn * 3 * l, 2 * l); F.R.h = side ? { x: -c * b * lerp(7, 21, l) * G, y: 1, z: g.hip + lerp(5, 3, l) } : go(g.hR, g.sgn * 4 * l, -2 * l); F.L.h = side ? { x: -c * b * lerp(-10, 14, l) * G, y: -1, z: g.hip + 9 } : go(g.hL, -g.sgn * 4 * l, -2 * l); return F; }
    if (mode === 'guard') { const h = (d, z, s) => (side ? { x: c * d * G, y: s, z } : { x: s * 4 * G, y: g.up ? -3 : 3, z }); F.sq = .45; F.R.h = h(12, g.sh - 1, side ? 1 : g.sgn); F.L.h = h(15, g.sh + 5, side ? -1 : -g.sgn); return F; }
    if (mode === 'hurt') { const w = spring(t, 17, 6); F.tilt = -17 * Math.max(0, w) + 5; F.sq = .3 + .25 * Math.abs(w); F.R.h = go(g.hR, side ? -c * 5 * w : g.sgn * 4 * w, 7 * Math.abs(w)); F.L.h = go(g.hL, side ? -c * 6 * w : -g.sgn * 4 * w, 5 * Math.abs(w)); return F; }
    if (mode === 'stagger') { F.tilt = side ? 24 : 9; F.sq = .6 + .08 * Math.sin(t * 7); F.R.h = go(g.hR, side ? c * 8 : 0, -4); F.L.h = go(g.hL, 0, -8); return F; }
    if (mode === 'fall') { F.tilt = -10; F.sq = 0; F.R.h = go(g.hR, 0, 8); F.L.h = go(g.hL, 0, 6); return F; }
    const w = Math.sin(t * 2.6), v = Math.sin(t * 5.2 + .6); F.sq = .14 + .05 * v; F.tilt += w * (side ? 2.5 : 1); F.R.h = go(g.hR, side ? c * w * 1.6 * G : g.sgn * w * 1.2, v * 1.1); F.L.h = go(g.hL, side ? -c * w * 1.6 * G : g.sgn * w * 1.2, -v * 1.1); return F;
  }

  // ================= an arm with corners =================
  // o = { n: 'R' | 'L', pts: [[x, y]…] from the first corner to the fist, a, size, hood }. Straight pieces, sharp elbows, thick at the shoulder, thin where it is stretched
  function cord(g, from, o, E) {
    const pts = [from, ...o.pts], L = []; let len = 0; for (let i = 1; i < pts.length; i++) { const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(l); len += l; } if (len < 2) return;
    const thin = lerp(1, .5, clamp((len - 60) / 320, 0, 1)), end = o.size * .3, R = (d) => { const near = Math.max(0, 1 - d / 34), last = Math.max(0, 1 - (len - d) / 30); return Math.max(1.4, lerp(E.rf * .95 * thin, E.ra * 1.5, near ** 2) + (end - E.rf * .5 * thin) * last ** 1.6 * .8 + (o.hood ? o.size * .46 * Math.sin(clamp((len - d) / (o.size * 1.15), 0, 1) * PI) ** .8 : 0)); };
    const pal = E.armed ? ['#7a3cc0', '#241a2c', '#f0dcff', '#150d1c'] : ['#c02744', HK, '#ffffff', '#0f0a10'], skin = Math.min(9 * E.G, len * .3);
    for (const pass of [0, 1, 2, 3]) { let d0 = 0; for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], l = L[i - 1]; if (l < .5) { d0 += l; continue; } const flat = Math.abs(x1 - x0) >= Math.abs(y1 - y0), n = Math.max(1, Math.ceil(flat ? Math.abs(x1 - x0) : Math.abs(y1 - y0))), sl = l / Math.max(1, flat ? Math.abs(x1 - x0) : Math.abs(y1 - y0)); for (let j = 0; j <= n; j++) { const q = j / n, d = d0 + q * l, r = R(d) * Math.min(1.35, sl), x = x0 + (x1 - x0) * q, y = y0 + (y1 - y0) * q, bare = d < skin; let w, off = 0, col;
          if (!pass) { w = r * 2 + 2; col = OUT; } else if (pass === 1) { w = r * 2; col = bare ? E.q.tone(E.q.skin, -.2) : pal[0]; } else if (pass === 2) { w = Math.max(1, r * 2 - (r > 2.6 ? 2.4 : 1.2)); off = -.4; col = bare ? E.q.skin : pal[1]; } else { if (bare || r < 1.8) continue; const s = (d * .021 + (o.id || 0) * .37) % 1; if (s > .56) continue; w = s > .06 && s < .5 ? Math.max(1, r * .5) : 1; off = -r * .3; col = pal[2]; }
          g.fillStyle = col; w = Math.max(1, Math.round(w)); if (flat) g.fillRect(Math.round(x), Math.round(y + off - w / 2), 1, w); else g.fillRect(Math.round(x + off - w / 2), Math.round(y), w, 1); } d0 += l; }
      if (pass < 3) { let d1 = 0; for (let i = 1; i < pts.length - 1; i++) { d1 += L[i - 1]; const r = R(d1) * 1.12; if (d1 > skin) GIANT.stamp(g, Math.max(1.6, pass === 0 ? r + 1.6 : pass === 1 ? r + .5 : r - .8), pass === 0 ? OUT : pal[pass - 1], pts[i][0], pts[i][1]); } } }
    const e = pts[pts.length - 1]; if (o.hood && L[L.length - 1] > o.size * .85) eyes(g, pts[pts.length - 2], e, o, pal); if (o.fast) streaks(g, e, o.a, o.size, L[L.length - 1], E.armed);
    if (o.comp > .05) BOUND.sleeve(g, [e[0] - Math.cos(o.a) * o.size * .2, e[1] - Math.sin(o.a) * o.size * .2], o.a, o.size, o.size * .62, o.comp, E.armed, () => BOUND.hand(g, 0, 0, o.a, E.PAL, o.size)); else BOUND.hand(g, e[0], e[1], o.a, E.PAL, o.size);
  }
  // the marks on the hood of the King Cobra: two rings, like eyes
  function eyes(g, a, b, o, pal) { const d = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(d), s = Math.sin(d), x = b[0] - c * o.size * .64, y = b[1] - s * o.size * .64; for (const u of [-1, 1]) { const X = x - s * u * o.size * .3, Y = y + c * u * o.size * .3; GIANT.stamp(g, o.size * .13 + 1, pal[0], X, Y); GIANT.stamp(g, o.size * .13 - 1, pal[2], X, Y); GIANT.stamp(g, Math.max(1, o.size * .06), '#0f0a10', X, Y); } }
  function streaks(g, e, a, n, room, armed) { const c = Math.cos(a), s = Math.sin(a), t = performance.now() / 24; for (let i = 0; i < 6; i++) { const w = (i - 2.5) * n * .3, st = n * .5 + Math.abs(i - 2.5) * 3, len = Math.min(room, 16 + ((i * 11 + t) % 15)); g.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? (armed ? '#9a50d8' : '#e0405c') : '#2a0a14'; for (let j = 0; j < len; j++) g.fillRect(Math.round(e[0] - c * (st + j) - s * w), Math.round(e[1] - s * (st + j) + c * w), 1, 1); } }

  // ================= the three moves =================
  // st.x = the fists in the air: [how many, then for each: arm (0 R, 1 L), size, flags (1 fast, 2 hood), number of points, x, y, x, y…]
  function unpack(x) { const o = []; if (!x || !x.length) return o; let i = 1; for (let n = 0; n < (x[0] | 0) && i + 3 < x.length; n++) { const f = { n: x[i] ? 'L' : 'R', size: clamp(x[i + 1], 4, 90), fast: x[i + 2] & 1, hood: (x[i + 2] & 2) > 0, id: n, pts: [] }, c = clamp(x[i + 3] | 0, 0, 12); i += 4; for (let j = 0; j < c && i + 1 < x.length; j++, i += 2) f.pts.push([x[i], x[i + 1]]); if (!f.pts.length) continue; const e = f.pts[f.pts.length - 1], b = f.pts[f.pts.length - 2] || [0, -26]; f.a = Math.atan2(e[1] - b[1], e[0] - b[0]); o.push(f); } return o; }
  // the arm beside the body, elbow back, the fist sunk in the forearm
  const cocked = (g, z, back = 0) => (g.side ? { e: { x: -g.c * (19 + back) * g.G, y: 2, z: z - 2 }, h: { x: -g.c * (3 + back) * g.G, y: 2, z } } : { e: { x: g.sgn * 17 * g.G, y: 0, z: z + (g.up ? -7 : 2) }, h: { x: g.sgn * 14 * g.G, y: 1, z: z + (g.up ? 1 : -5) } });
  const planted = (g, F, k) => { F.fR = mix(g.fR, go(g.fR, g.side ? -g.c * 5 * g.G : g.sgn * 3), k); F.fL = mix(g.fL, go(g.fL, g.side ? g.c * 5 * g.G : -g.sgn * 3), k); };
  function flying(st, g, F) { F.polys = unpack(st.x); for (const o of F.polys) F[o.n] = null; return F.polys.length; }
  function culverin(st, g) {
    const { t, wu, act } = st, F = base(g), end = wu + act, C = cocked(g, g.sh - 3); if (t < wu) { const k = inOut(t / (wu * .4)), p = inOut((t - wu * .3) / (wu * .45)), sh = p > .9 ? Math.sin(t * 90) * .6 : 0; planted(g, F, k); F.tilt = (g.side ? 11 : 4) - 15 * k; F.sq = .3 + .28 * p; F.R = { h: go(mix(g.hR, C.h, k), 0, sh), e: mix(mix(g.R, g.hR, .5), C.e, k), n: g.n * (1 + .35 * p), comp: p, cuff: .78, a: g.side ? (g.c > 0 ? 0 : PI) : g.up ? -PI / 2 : PI / 2 }; F.L.h = go(g.hL, g.side ? g.c * 3 * k : 0, 3 * k); F.tense = p * .8; return F; }
    if (t < end) { planted(g, F, 1); F.tilt = g.side ? 26 : 9; F.sq = .5; if (!flying(st, g, F)) F.R = { h: C.h, n: g.n * 1.2, comp: .7, cuff: .76, a: g.side ? (g.c > 0 ? 0 : PI) : PI / 2 }; F.L && (F.L.h = go(g.hL, g.side ? -g.c * 17 * g.G : -g.sgn * 2, -3)); F.power = .5; return F; }
    const q = t - end, k = inOut(q / .22), w = spring(q, 20, 7); planted(g, F, 1 - k); F.tilt += -10 * w; F.R = { h: mix(C.h, g.hR, k), e: k < .5 ? C.e : null, n: lerp(g.n * 1.3, g.n, k), comp: Math.max(0, 1 - q / .2), cuff: .76, a: g.side ? (g.c > 0 ? 0 : PI) : PI / 2 }; return F;
  }
  function mamba(st, g) {
    const { t, wu, act } = st, F = base(g), end = wu + act, C = cocked(g, g.sh - 4), D = g.side ? cocked(g, g.sh + 3, -4) : { e: { ...C.e, x: -C.e.x }, h: { ...C.h, x: -C.h.x } }, ang = g.side ? (g.c > 0 ? 0 : PI) : g.up ? -PI / 2 : PI / 2, both = (k, p, sh = 0) => { F.R = { h: go(mix(g.hR, C.h, k), 0, sh), e: mix(mix(g.R, g.hR, .5), C.e, k), n: g.n * (1 + .2 * p), comp: p, cuff: .78, a: ang }; F.L = { h: go(mix(g.hL, D.h, k), 0, -sh), e: mix(mix(g.L, g.hL, .5), D.e, k), n: g.n * (1 + .2 * p), comp: p, cuff: .78, a: ang }; };
    if (t < wu) { const k = inOut(t / (wu * .45)), p = inOut((t - wu * .3) / (wu * .5)); planted(g, F, k); F.tilt = (g.side ? 11 : 4) + 6 * k; F.sq = .3 + .5 * p; both(k, p, p > .9 ? Math.sin(t * 90) * .7 : 0); F.tense = p; F.power = p * .6; return F; }
    if (t < end) { const u = (t - wu) / act, s = Math.sin(t * lerp(26, 46, u)); planted(g, F, 1); F.tilt = (g.side ? 20 : 8) + s * 4; F.sq = .55 + .1 * s; both(1, .75); flying(st, g, F); F.power = .6 + .6 * u; return F; }
    const q = t - end, k = inOut(q / .4), w = spring(q, 13, 4); planted(g, F, 1 - k); F.tilt = (g.side ? 11 : 4) + 14 * (1 - k) - 5 * w; F.sq = .3 + .35 * (1 - k); both(1 - k, Math.max(0, .9 - q / .3)); if (k > .98) { F.R = { h: { ...g.hR }, n: g.n }; F.L = { h: { ...g.hL }, n: g.n }; } return F;
  }
  function cobra(st, g) {
    const { t, wu, act, rec } = st, F = base(g), end = wu + act, C = cocked(g, g.sh + 2, 8), ang = g.side ? (g.c > 0 ? 0 : PI) : g.up ? -PI / 2 : PI / 2, N = 30 * g.G; if (t < wu) { const k = inOut(t / (wu * .35)), p = inOut((t - wu * .25) / (wu * .55)), sh = p > .7 ? Math.sin(t * 85) * p : 0; planted(g, F, k); F.tilt = (g.side ? 11 : 4) - 27 * k; F.sq = .3 + .45 * p; F.R = { h: go(mix(g.hR, C.h, k), sh * .6, sh), e: mix(mix(g.R, g.hR, .5), C.e, k), n: lerp(g.n, N, p), comp: p, cuff: .6, fat: lerp(1, 1.7, p), a: ang, back: g.up ? 0 : 1 }; F.L.h = go(g.hL, g.side ? g.c * 4 * k : 0, 5 * k); F.tense = p; F.power = 1.2 * p; return F; }
    if (t < end) { planted(g, F, 1); F.tilt = g.side ? 22 : 9; F.sq = .5; if (!flying(st, g, F)) F.R = { h: C.h, n: N * .8, comp: .6, a: ang }; if (F.L) F.L.h = go(g.hL, g.side ? -g.c * 18 * g.G : -g.sgn * 3, -2); F.power = 1.4; return F; }
    const q = t - end, k = inOut(q / (rec * .6)), w = spring(q, 10, 3); planted(g, F, 1 - k); F.tilt = (g.side ? 11 : 4) - 16 * w * (1 - k); F.sq = .3 + .3 * (1 - k); F.R = { h: mix(C.h, g.hR, k), n: lerp(N * .9, g.n, k), comp: 1 - k, cuff: .6, fat: lerp(1.6, 1, k), a: ang }; F.L.h = go(g.hL, 0, -5 * (1 - k)); return F;
  }
  // the transformation: low, both forearms turn black, then the body tightens and the hair rises
  const START = .5, RISE = .46, inflate = (t) => (t < START ? 0 : clamp(inOut((t - START) / RISE) * .97 + .03, 0, 1));
  function prep(st, H) { const { t, S, a } = st, side = Math.abs(Math.cos(a)) > .5, c = Math.cos(a) < 0 ? -1 : 1, k = inOut(t / .2), coat = clamp((t - .14) / .32, 0, 1), sh = coat > 0 && coat < 1 ? Math.sin(t * 80) * .5 : 0; return { R: { h: mix(H.hR, side ? { x: -c * 5 * S, y: 0, z: (17 + sh) * S } : { x: Math.sign(H.R.x || 1) * 11 * S, y: 1, z: (16 + sh) * S }, k), shape: 'fist', size: (5.5 + coat) * S, a, coat }, L: { h: mix(H.hL, side ? { x: c * 9 * S, y: 0, z: (21 - sh) * S } : { x: -Math.sign(H.R.x || 1) * 11 * S, y: 1, z: (16 - sh) * S }, k), shape: 'fist', size: (5.5 + coat) * S, a, coat }, bend: 4 * k, tall: -Math.round(k * 2) }; }
  function change(st, g) { const { t, wu } = st, F = base(g), f = clamp((t - START) / RISE, 0, 1), r = clamp((t - wu) / .3, 0, 1), b = t > wu ? 1 - r : inOut(f); planted(g, F, b); F.sq = .35 + .35 * b; F.tilt = (g.side ? 11 : 4) + 8 * b - 14 * Math.sin(r * PI); F.R.h = go(g.hR, g.side ? -g.c * 9 * b : g.sgn * 6 * b, 6 * b); F.L.h = go(g.hL, g.side ? g.c * 5 * b : -g.sgn * 6 * b, 7 * b); F.hk = clamp(.5 + f, 0, 1); F.power = b; return F; }
  function let_go(st, g) { const F = base(g), k = inOut((st.t - st.wu) / (st.rec * .8)); F.hk = 1 - k; F.tilt = lerp(11, 3, k); F.sq = .4 - .2 * k; F.R.h = go(g.hR, 0, -3); F.L.h = go(g.hL, 0, -4); return F; }
  const MOVES = { 'cast:jetculverin': culverin, 'cast:blackmamba': mamba, 'cast:kingcobra': cobra, 'cast:snakemanon': change, 'cast:snakemanoff': let_go };

  // ================= PYTHON (only for your own pirate) =================
  // the settings of a move, improved a little by the mastery of the form (rank 0-5). The top speed never changes
  function tuned(P, rank) { return { ...P, leg: P.leg * (rank >= 2 ? .92 : 1), predict: P.predict + (rank >= 3 ? .15 : 0), gain: P.gain + (rank >= 4 ? .04 : 0), turns: P.turns + (rank >= 5 && P.mode === 'loop' ? 1 : 0) }; }
  // who to chase: the locked enemy, or the nearest one with some preference for where you look. The dummy only when nobody else is there
  function prey(p, g, range, aim = p.face) { if (p.lock && p.lock.alive !== false && Math.hypot(p.lock.x - p.x, p.lock.y - p.y) < range * 1.1) return [p.lock]; const L = []; for (const t of g.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < range) L.push([d * (1 + .45 * Math.abs(turn(Math.atan2(t.y - p.y, t.x - p.x) - aim))) + (t.kind === 'dummy' ? 1e4 : 0), t]); } const O = L.sort((a, b) => a[0] - b[0]).map((v) => v[1]), E = O.filter((t) => t.kind !== 'dummy'); return E.length ? E : O; }
  function launch(p, P, o) { const G = p.scale || 1, a = o.a, f = { arm: o.arm, P, t: 0, d: 0, seg: 0, n: 0, v: P.v0, a: a + o.side * P.zig * PI / 180, aim: a, side: -o.side, tgt: o.tgt, size: o.size * G, x: p.x + Math.cos(a) * 8 * G, y: p.y + Math.sin(a) * 6 * G, z: 25 * G, tz: 25 * G, pts: [], ph: 'out', way: o.way || null, mul: o.mul || 1, last: o.last, hood: o.hood }; f.len = P.leg * .8; if (f.way) next(f, null, true); if (o.tgt) { f.lx = o.tgt.x; f.ly = o.tgt.y; f.lt = 0; } return f; }
  // choose the next straight line: a corner, a new angle, more speed
  function next(f, g, first) {
    const P = f.P; if (!first) { if (f.n >= P.turns && !(f.way && f.way.length)) { f.ph = 'back'; return; } f.pts.push([f.x, f.y, f.z]); f.n++; f.v = Math.min(P.vmax, f.v * P.gain); f.seg = 0; }
    if (f.way && f.way.length) { const [x, y, z] = f.way.shift(); f.a = Math.atan2(y - f.y, x - f.x); f.len = Math.hypot(x - f.x, y - f.y); f.tz = z; if (g) g.corner(f); return; } if (f.way) f.strike = 1;
    let tx, ty, D; const T = f.tgt && f.tgt.alive !== false ? f.tgt : null; if (T) { const dt = Math.max(.05, f.t - (f.lt || 0)), vx = clamp((T.x - f.lx) / dt, -340, 340), vy = clamp((T.y - f.ly) / dt, -340, 340); f.lx = T.x; f.ly = T.y; f.lt = f.t; D = Math.hypot(T.x - f.x, T.y - f.y); const lead = Math.min(.45, D / f.v) * P.predict; tx = T.x + vx * lead; ty = T.y + vy * lead; if (D > P.reacq) { f.ph = 'back'; return; } } else { tx = f.x + Math.cos(f.aim) * 90; ty = f.y + Math.sin(f.aim) * 90; D = 999; }
    const direct = Math.atan2(ty - f.y, tx - f.x), free = P.turns - f.n, straight = T && ((D < P.close && f.n >= 2) || free <= 1 || f.strike), W = straight ? [0] : [f.side, -f.side, f.side * 1.6, -f.side * 1.6]; let a = direct, len = 0; for (const s of W) { a = direct + s * P.zig * PI / 180; len = straight ? D + 24 : D < P.close ? Math.max(16, D * .55) : clamp(D * .62, P.min, P.leg); if (!g || f.tz > 40) break; let clear = 1; for (let i = 12; i < Math.min(len, D - 8); i += 12) if (g.solid(f.x + Math.cos(a) * i, f.y + Math.sin(a) * i)) { clear = 0; break; } if (clear) break; } // it looks for a way around the rocks
    f.a += clamp(turn(a - f.a), -P.bend * PI / 180, P.bend * PI / 180); f.len = len; f.side = -f.side; f.tz = f.strike || straight ? 23 : 25 + f.side * 7; if (g) g.corner(f);
  }
  function fly(f, dt, p, m, g) {
    f.t += dt; if (f.ph === 'hold') { f.h -= dt; if (f.h <= 0) f.ph = 'back'; return; }
    if (f.ph === 'back') { let L = f.P.back * dt; const o = { x: p.x, y: p.y }; while (L > 0) { const q = f.pts.length ? f.pts[f.pts.length - 1] : [o.x, o.y, 25 * (p.scale || 1)], d = Math.hypot(q[0] - f.x, q[1] - f.y); if (d <= L) { f.x = q[0]; f.y = q[1]; f.z = q[2]; L -= d; if (!f.pts.length) { f.ph = 'done'; return; } f.pts.pop(); } else { f.x += (q[0] - f.x) / d * L; f.y += (q[1] - f.y) / d * L; f.z += (q[2] - f.z) * L / d; L = 0; } } return; }
    if (f.ph !== 'out') return; let L = f.v * dt; while (L > 0 && f.ph === 'out') { const s = Math.min(6, L, Math.max(.5, f.len - f.seg)); L -= s; f.x += Math.cos(f.a) * s; f.y += Math.sin(f.a) * s; f.seg += s; f.d += s; f.z += (f.tz - f.z) * Math.min(1, s / 26);
      if (!f.way || f.strike) { let who = null, bd = 1e9; for (const t of g.targets()) { if (t.evD > 0) continue; const d = Math.hypot(t.x - f.x, t.y - f.y); if (d < t.r + f.size * .5 && d < bd) { bd = d; who = t; } } if (who) { f.ph = 'hold'; f.h = f.P.stop; f.got = who; const fast = f.v / f.P.vmax; g.hit(who, { ...m, ...(f.last || {}), m: f.mul * (.88 + .24 * fast), turns: f.n, fast }, f.a); g.bite(f, m, who); return; } if (f.z < 40 && g.solid(f.x, f.y)) { f.ph = 'hold'; f.h = f.P.stop; g.giantWall(f.x, f.y - f.z, f.a); return; } }
      if (f.seg >= f.len) { next(f, g); if (f.ph === 'back') g.missed(f); } if (f.d >= f.P.dist || f.t >= f.P.life) { f.ph = 'back'; g.missed(f); } }
  }
  function pack(p, L) { const x = [0]; for (const f of L) { if (f.ph === 'done' || x[0] >= 7) continue; const pts = f.pts.slice(-11); x[0]++; x.push(f.arm === 'L' ? 1 : 0, Math.round(f.size), (f.ph === 'out' && f.v > f.P.vmax * .45 ? 1 : 0) + (f.hood ? 2 : 0), pts.length + 1); for (const q of [...pts, [f.x, f.y, f.z]]) x.push(Math.round(q[0] - p.x), Math.round(q[1] - q[2] - p.y)); } return x; }
  function tick(p, m, dt, g) {
    m.sn = m.sn || {}; const once = (k, f) => { if (!m.sn[k]) { m.sn[k] = 1; f(); } }, S = p.scale || 1;
    if (m.parts === 'gear') { if (!m.on) { once('s', () => g.sigh(p)); if (p.t >= m.wu) once('now', () => g.gearOff()); return; } if (p.t > .14) once('coat', () => g.harden()); if (p.t > START) once('up', () => { g.fling(6); g.whiff(p.x, p.y, 20, 9); }); if (p.t > START + .25) once('up2', () => g.whiff(p.x, p.y, 34, 7)); if (p.t >= m.wu) once('now', () => g.gearOn(m.on)); return; }
    const P = m.P = m.P || tuned(m.python, g.rank()), end = m.wu + m.act, F = m.py = m.py || []; once('pull', () => g.stretch(m.wu * .6)); if (p.t > m.wu * .35) once('comp', () => g.squeeze(m.wu * .5, m.parts === 'cobra'));
    if (p.t < m.wu) { if (!m.L || p.t < m.wu * .7) { m.L = prey(p, g, P.range); if (m.L[0]) p.face = Math.atan2(m.L[0].y - p.y, m.L[0].x - p.x); } return; }
    const T = p.t - m.wu, shoot = (o) => { F.push(launch(p, P, { a: p.face, side: 1, ...o })); g.fling(m.parts === 'mamba' ? 8 : 6, F.length); };
    if (m.parts === 'culverin') once('go', () => { m.L = prey(p, g, P.range); if (m.L[0]) p.face = Math.atan2(m.L[0].y - p.y, m.L[0].x - p.x); shoot({ arm: 'R', tgt: m.L[0], side: Math.random() < .5 ? 1 : -1, size: m.rig.size }); g.dust(p.x, p.y, 5); });
    if (m.parts === 'mamba') { const R = m.rig; m.k = m.k || 0; if (m.k < R.n && T >= (m.nx || 0)) { if (m.k % 4 === 0) m.L = prey(p, g, P.range); const L = m.L, t = L.length ? L[m.k % Math.min(3, L.length)] : null, a = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face, fan = [-.95, .75, -.35, 1.15, .2, -1.25, .5, -.7][m.k % 8]; shoot({ arm: m.k % 2 ? 'L' : 'R', tgt: t, a: a + fan * .45, side: fan > 0 ? 1 : -1, size: R.size }); m.k++; m.nx = T + lerp(R.gap, R.gap2, m.k / R.n); } if (m.k >= R.n && !m.fin && T > (m.nx || 0) + .16) { m.fin = 1; const L = prey(p, g, P.range), t = L[0]; if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x); for (const s of [1, -1]) shoot({ arm: s > 0 ? 'R' : 'L', tgt: t, side: s, size: R.size * 1.5, mul: R.last, last: { stag: R.lastStag, knock: R.lastKnock } }); g.fling(7); } }
    if (m.parts === 'cobra') once('go', () => { m.L = prey(p, g, P.range); const t = m.L[0], a = t ? Math.atan2(t.y - p.y, t.x - p.x) : p.face, d = t ? Math.hypot(t.x - p.x, t.y - p.y) : 130, x = Math.cos(a), y = Math.sin(a), s = Math.random() < .5 ? 1 : -1, W = (u, v, z) => [p.x + x * u - y * v * s, p.y + (y * u + x * v * s) * .86, z * S]; p.face = a; m.aim = W(d, 0, 23); // a big angular loop around the prey, above every rock, before it falls on it
      shoot({ arm: 'R', tgt: t || { x: m.aim[0], y: m.aim[1], alive: true, ghost: 1 }, size: m.rig.size, hood: 1, way: [W(Math.max(26, d * .34), -62, 52), W(d + 34, -84, 58), W(d + 84, 10, 54), W(d + 26, 80, 60), W(d - 62, 66, 62), W(d - 30, -30, 66)] }); g.dust(p.x, p.y, 10); });
    for (const f of F) fly(f, dt, p, m, g); m.x = pack(p, F); p.pyLast = { x: m.x, t: performance.now() };
    const busy = F.some((f) => f.ph !== 'done') || (m.parts === 'mamba' && !m.fin); if (busy && p.t < m.wu + P.max) p.t = Math.min(p.t, end - .02); else if (!m.home) { m.home = 1; p.t = Math.max(p.t, end); m.x = [0]; p.pyLast = null; g.snap(); }
  }
  // an attack cut short: what was in the air runs back along its own path in a moment
  function recoil(p, now) { const L = p.pyLast; if (!L) return null; const k = (now - L.t) / 170; if (k < 0 || k >= 1) { p.pyLast = null; return null; } return unpack(L.x).map((o) => { const n = Math.max(1, Math.ceil(o.pts.length * (1 - k))), pts = o.pts.slice(0, n), e = pts[n - 1], b = pts[n - 2] || [0, -26], u = 1 - (o.pts.length * k) % 1; pts[n - 1] = [lerp(b[0], e[0], u), lerp(b[1], e[1], u)]; return { ...o, pts, fast: 0 }; }); }
  return { prey, torso, hair, scarf, geo, stance, cord, tick, prep, inflate, START, MOVES, unpack, recoil, tuned, frame: (clip, st, g) => MOVES[clip](st, g) };
})();
