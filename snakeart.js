// Mare dei Sogni — the body of Gear 4 Snakeman on big pixels (one cell = 2x2 pixels).
// snake.js decides every pose, moment and flight; bound.js puts the parts in order; here each part becomes whole cells: trunk, arms, fists, legs, flame hair, scarf of steam, and the arm with corners of Python.
'use strict';
window.SNAKEART = (() => {
  const PI = Math.PI, R = Math.round, F = Math.floor, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, INK = '#08060a';
  // Haki: light edge, black, the crimson light from below, the spark
  const RED = { l: '#a83450', m: '#2a1c26', b: '#150c14', d: '#5e1226', h: '#d8405c', g: '#ffd6dc' }, VIOLET = { l: '#8a4cc8', m: '#2c2038', b: '#150d1c', d: '#3c1a58', h: '#a864e8', g: '#f0dcff' }, iron = (armed) => (armed ? VIOLET : RED);

  // ---------- the paper: cells are laid here, then they go to the screen with their black line ----------
  // line: 0 none, 1 at the sides (like everybody), 2 all around (what lies over the body)
  const N = 512, page = new Array(N * N); let ox = 0, oy = 0, x0, y0, x1, y1;
  const put = (i, j, c) => { i -= ox; j -= oy; if (i < 1 || j < 1 || i >= N - 1 || j >= N - 1) return; page[j * N + i] = c; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; };
  function sheet(g, x, y, line, fn) {
    ox = F(x / 2) - N / 2; oy = F(y / 2) - N / 2; x0 = y0 = N; x1 = y1 = -1; fn(); if (x1 < 0) return; const run = (i, j, n, c) => { g.fillStyle = c; g.fillRect((i + ox) * 2, (j + oy) * 2, n * 2, 2); };
    for (let j = y0 - 1; j <= y1 + 1; j++) { let c0 = null, s = 0; for (let i = x0 - 1; i <= x1 + 2; i++) { const k = j * N + i; let c = i > x1 + 1 ? null : page[k] || null; if (!c && line && i <= x1 + 1 && (page[k - 1] || page[k + 1] || (line > 1 && (page[k - N] || page[k + N])))) c = line === 3 ? '#8494b4' : INK; if (c !== c0) { if (c0) run(s, j, i - s, c0); c0 = c; s = i; } } }
    for (let j = y0; j <= y1; j++) page.fill(undefined, j * N + x0, j * N + x1 + 1);
  }
  // a straight piece from a to b (pixels): wide(v) = cells across, col(v, q, w, lying) = colour of cell q of w, from the lit side to the dark one
  function piece(a, b, v0, v1, wide, col) { const ax = a[0] / 2, ay = a[1] / 2, dx = b[0] / 2 - ax, dy = b[1] / 2 - ay, lying = Math.abs(dx) > Math.abs(dy), n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)))); for (let e = 0; e <= n; e++) { const k = e / n, v = lerp(v0, v1, k), x = ax + dx * k, y = ay + dy * k, w = Math.max(1, R(wide(v))), p = R((lying ? y : x) - w / 2); for (let q = 0; q < w; q++) { const c = col(v, q, w, lying); if (c) lying ? put(F(x), p + q, c) : put(p + q, F(y), c); } } }
  const black = (H, v, q, w, sp) => (q === 0 && w > 1 ? (sp ? H.g : H.l) : q === w - 1 && w > 2 ? H.d : w > 4 && q === 1 ? H.m : w > 6 && q === w - 2 ? H.b : w > 3 ? H.b : H.m);

  // ---------- trunk: wide shoulders, narrow waist, muscles, the clothes blown open ----------
  // x, y = the middle of the belt, T = lean (radians), open 0-1
  function trunk(g, x, y, W, H, view, C, open, T, c, fem) {
    const side = view === 'side', w = Math.max(side ? 4 : 5, R(W / 2)), h = Math.max(5, R(H / 2)), hw = w / 2, S = CHUNK.flesh(C.skin), K = CHUNK.ramp(C.cloth), B = CHUNK.ramp(C.belt), Z = C.band && CHUNK.ramp(C.band), M = C.mark, st = C.stripes, ts = side ? Math.sin(T) * c : 0, tc = side ? Math.cos(T) : 1, X = x / 2, Y = y / 2, sq = side ? 1 : 1 - .3 * Math.abs(Math.sin(T)), rad = h + w;
    const half = (v) => hw * (side ? (v < .1 ? .82 : 1 - .2 * open * Math.sin(clamp((v - .25) / .7, 0, 1) * PI)) : v > .86 && fem ? .92 : 1 - (fem ? .36 : .28) * open * clamp((v - .3) / .3, 0, 1));
    sheet(g, x, y, 1, () => { for (let j = F(Y - rad); j <= Y + rad; j++) for (let i = F(X - rad); i <= X + rad; i++) { const px = i + .5 - X, up = (Y - j - .5) / sq, dx = (px * tc - up * ts) * (side ? c : 1), dz = px * ts + up * tc; if (dz < 0 || dz >= h) continue; const v = 1 - dz / h, row = h - 1 - F(dz), m = half(v); if (Math.abs(dx) > m) continue; const n = dx / m, dark = side ? n < -.45 : n > .5, lit = v < .3 && n < .35 && n > -.7;
      let a; if (row === h - 1) { a = !side && Math.abs(dx) < .8 || side && n > .4 ? B.l : dark ? B.d : B.m; put(i, j, a); continue; }
      const gap = lerp(.1, .62, open), cloth = !C.bare && (view === 'back' || (side ? n < lerp(.8, -.1, open) : Math.abs(n) > gap));
      if (cloth) { const L = st && row % 2 ? CHUNK.ramp(st) : K; a = dark ? L.d : lit ? L.l : L.m; if (view === 'back' && Math.abs(dx) < .6 && v > .2) a = L.d; if (M && (view === 'back' ? row === 0 || row === h - 2 : side ? n > lerp(.8, -.1, open) - 2 / w : Math.abs(n) < gap + 2 / w)) a = M; }
      else if (Z && v > .16 && v < .48) a = dark ? Z.d : lit ? Z.l : Z.m;
      else { a = dark ? S.d : lit ? S.l : S.m; if (open > .4) { if (view === 'back') { if (Math.abs(dx) < .6 && v > .15) a = S.d; } else if (side) { if (row === 2 && n > -.1 && !Z) a = S.d; else if (row > 2 && row % 2 === 0 && n > .1) a = S.d; } else if (!Z && row === 2 && Math.abs(dx) >= .5) a = S.d; else if (row > 2 && (Math.abs(dx) < .6 || (row % 2 === 0 && Math.abs(dx) < 1.8))) a = S.d; } }
      put(i, j, a); } });
  }

  // ---------- legs: trousers to the knee, a white cuff, Haki shins, boots. D = a, knee, foot (pixels), LY = clothes of chunk.js ----------
  function leg(g, a, kn, f, o) {
    const { LY, view, c, hk, far, armed, k } = o, H = iron(armed), B = LY.boot, b = far ? [B.d, B.k] : [B.m, B.d], an = [f[0], f[1] - 3], cut = lerp(1.1, .5, hk), pan = (v) => LY.pan(clamp(v, 0, .95), far ? 'far' : 'near'), tl = Math.max(2, LY.LW), K = kn || [(a[0] + an[0]) / 2, (a[1] + an[1]) / 2];
    const wide = (v) => (v < .42 ? Math.max(tl, R(lerp(2, 3, k))) : v < cut ? tl : 2), col = (v, q, w) => { if (v < cut) { const p = pan(v); return q === w - 1 ? p[1] : p[0]; } return q ? (far ? H.b : H.m) : far ? H.d : H.l; };
    sheet(g, f[0], f[1], 1, () => { piece(a, K, 0, .5, wide, col); piece(K, an, .5, 1, wide, col); if (hk > .4) { const X = R(K[0] / 2 - 2), Y = R(K[1] / 2); for (let i = 0; i < 4; i++) { put(X + i, Y, i === 3 || far ? '#a8b2c8' : '#ffffff'); put(X + i, Y + 1, i % 2 || far ? '#8e98b0' : '#d6dbe6'); } }
      const x = f[0] / 2, y = F(f[1] / 2) - 1; if (view === 'side') { for (let e = -1; e < 3; e++) { const i = c > 0 ? R(x) + e : R(x) - 1 - e; put(i, y, e === 2 ? b[1] : b[0]); if (e < 1) put(i, y - 1, e ? b[1] : b[0]); } } else for (let e = 0; e < 3; e++) for (const d of [0, 1]) put(R(x - 1.5) + e, y - d, e === 2 ? b[1] : b[0]); });
  }

  // ---------- arms: bare shoulder, black forearm. comp = how deep the fist is sunk in it, mouth = how wide the arm opens for it ----------
  function arm(g, a, el, b, o) {
    const { skin, armed, hk, comp = 0, mouth = 0, fat = 1, far, k = 1 } = o, S = CHUNK.flesh(skin), H = iron(armed), coat = lerp(1.1, .3, hk), M = mouth * 1.05, wide = (v) => { let w = v < .16 ? 2 + k : v < .42 ? 2 : lerp(2, 2 + k, clamp((v - .42) / .2, 0, 1)) * (v > .42 ? lerp(1, fat, clamp((v - .42) / .3, 0, 1)) : 1); if (comp && v > .4) w = lerp(w, M, comp * ((v - .4) / .6) ** 1.3); return w; };
    const E = el || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], col = (v, q, w, lying) => { const tear = coat + (q % 2 ? .07 : -.03); if (v < tear) return q === w - 1 && w > 1 ? (far ? S.k : S.d) : far ? S.d : q ? S.m : S.l; void lying; return black(H, v, q, w, v > .62 && v < .74); };
    sheet(g, a[0], a[1], 2, () => { piece(a, E, 0, .5, wide, col); piece(E, b, .5, 1, wide, col); });
  }
  // the fist at rest: five cells, two knuckles that shine. Bigger ones come from bman.js
  const FIST = [' lll ', 'lgmml', 'mdmdm', 'bdbdb', ' ddd '], FISTS = [' lll ', 'lmmmg', 'mbbdm', 'dbbbg', ' ddd '], SMALL = ['ll ', 'lmm', ' dd'];
  function fist(g, x, y, a, n, armed, skinned) {
    if (n >= 14) { const A = BMAN.fist(n, a, armed, 0); g.drawImage(A, x - A.width / 2, y - A.height / 2); return; } const co = Math.cos(a), sd = Math.abs(co) > .5, f = co < -.01 ? -1 : 1, small = n < 7, z = small ? 3 : 5, P = small ? SMALL : sd ? FISTS : FIST, T = skinned ? { l: skinned.l, g: skinned.l, m: skinned.m, b: skinned.m, d: skinned.d, h: skinned.d } : iron(armed), X = R(x / 2 - z / 2), Y = R(y / 2 - z / 2);
    sheet(g, x, y, 2, () => { for (let j = 0; j < z; j++) for (let i = 0; i < z; i++) { const q = P[j][f < 0 ? z - 1 - i : i]; if (q !== ' ') put(X + i, Y + j, T[q]); } });
  }

  // ---------- the hair: a flame of five tongues, eight drawings that follow each other ----------
  // x, y = the middle of the head, front = the short tongues over the forehead
  function hair(g, x, y, front, st, k, now, z, tilt, vx) {
    const w = st.w * z / 2, T = CHUNK.ramp(st.col), ph = F(now / 95) % 8 / 8 * PI * 2, n = front ? 0 : 5, grow = clamp((k - .1) / .7, 0, 1), sway = clamp(-vx * .02, -4, 4), X = x / 2 + tilt * 2, Y = y / 2;
    sheet(g, x, y, front ? 1 : 2, () => { for (const i of front ? [0, 1, 2] : [0, 4, 1, 3, 2]) { if (i >= n) continue; const u = n > 1 ? i / (n - 1) - .5 : 0, h = R((front ? 2.6 - Math.abs(u) * 2 : [6, 8.5, 10.5, 8, 5.5][i] + Math.sin(ph + i * 2.1) * .9) * z * grow), bw = (front ? 1.6 : 3.4) * z, bx = X + u * w * (front ? 1.3 : 1.7), top = Y - 3.5 * z;
      for (let j = 0; j < h; j++) { const q = j / h, m = Math.max(1, R(bw * (1 - q * q * .9))), cx = bx + u * 5 * z * q * q + Math.sin(q * 3.4 - ph + i) * q * 1.3 + (sway + tilt * h) * q * q, l = R(cx - m / 2); for (let e = 0; e < m; e++) put(l + e, R(top) - j, q > .78 ? T.l : m > 2 && e === m - 1 ? T.d : m > 1 && e === 0 && q > .2 ? T.l : T.m); } } });
  }

  // ---------- the scarf of steam: two streams of round puffs. B = [x, y, radius] in pixels ----------
  function steam(g, x, y, B) { sheet(g, x, y, 0, () => { for (const [d, dx, dy, c] of [[1.1, 0, 0, '#8c9cbc'], [.35, 0, 0, '#cfd9ea'], [-.35, -.3, -.4, '#ffffff']]) for (const [bx, by, r0] of B) { const r = r0 / 2 + d; if (r < .7) continue; const X = bx / 2 + dx, Y = by / 2 + dy, r2 = r * r; for (let j = F(Y - r); j <= Y + r; j++) for (let i = F(X - r); i <= X + r; i++) if ((i + .5 - X) ** 2 + (j + .5 - Y) ** 2 <= r2) put(i, j, c); } }); }

  // ---------- Python: the arm with corners. P = the points in pixels, L = lengths, len = all of it, E = the body ----------
  function cord(g, P, L, len, o, E, now) {
    const H = iron(E.armed), S = CHUNK.flesh(E.q.skin), n = o.size / 2, thin = lerp(3.4, 2.4, clamp((len - 60) / 320, 0, 1)), bare = Math.min(18 * E.G, len * .3), run = F(now / 45);
    const wide = (d) => { const last = Math.max(0, 1 - (len - d) / (o.size * 1.5)); let w = lerp(thin, 3.4, Math.max(0, 1 - d / 34)) + last ** 1.5 * n * .34; if (o.hood) w += n * 1.05 * Math.sin(clamp((len - d) / (o.size * 1.25), 0, 1) * PI) ** .8; return w; };
    const col = (d, q, w) => { if (d < bare + (q % 2 ? 3 : -2)) return q === w - 1 ? S.d : q ? S.m : S.l; if (w > 7) { const a = Math.abs((q + .5) / w * 2 - 1), rib = F(d / 4) % 3 === 0; return q === 0 || q === w - 1 ? H.h : a > .8 ? H.d : a < .5 && rib ? H.d : a < .5 ? H.m : H.b; } return black(H, d, q, w, (F(d / 4) + run) % 9 < 2); };
    sheet(g, P[P.length - 1][0], P[P.length - 1][1], 2, () => { let d = 0; for (let i = 1; i < P.length; i++) { if (L[i - 1] > .5) piece(P[i - 1], P[i], d, d + L[i - 1], wide, col); d += L[i - 1];
      if (i < P.length - 1 && d > bare) { const m = Math.max(3, R(wide(d)) + 1), X = R(P[i][0] / 2 - m / 2), Y = R(P[i][1] / 2 - m / 2); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) if (m < 4 || (x % (m - 1) || y % (m - 1))) put(X + x, Y + y, x + y < 2 ? H.g : !y || !x ? H.h : y === m - 1 || x === m - 1 ? H.d : H.m); } } // the elbows shine
      if (o.hood && L[L.length - 1] > o.size * .85) { const b = P[P.length - 1], a = P[P.length - 2], t = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(t), s = Math.sin(t), r = Math.max(2, n * .2); for (const u of [-1, 1]) { const X = (b[0] - c * o.size * .72 - s * u * o.size * .27) / 2, Y = (b[1] - s * o.size * .72 + c * u * o.size * .27) / 2; for (const [q, k] of [[r, H.h], [r - 1, H.g], [r * .45, INK]]) for (let j = F(Y - q); j <= Y + q; j++) for (let i = F(X - q); i <= X + q; i++) if ((i + .5 - X) ** 2 + (j + .5 - Y) ** 2 <= q * q) put(i, j, k); } } }); // the two eyes of the cobra
  }
  // speed behind a fast fist: long thin strokes of light
  function streaks(g, e, a, n, room, armed, now) { const c = Math.cos(a), s = Math.sin(a), H = iron(armed), t = F(now / 30); for (let i = 0; i < 5; i++) { const w = (i - 2) * n * .34, st = n * .55 + Math.abs(i - 2) * 4, len = Math.min(room, 14 + (i * 13 + t * 7) % 22); g.fillStyle = i % 2 ? H.h : '#ffffff'; for (let j = 0; j < len; j += 2) g.fillRect(e[0] - c * (st + j) - s * w, e[1] - s * (st + j) + c * w, 2, 2); } }
  return { trunk, leg, arm, fist, hair, steam, cord, streaks, iron };
})();
