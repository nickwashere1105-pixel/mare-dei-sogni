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
  function trunk(g, x, y, W, H, view, C, open, T, c, fem, sway = 0) {
    const side = view === 'side', w = Math.max(side ? 4 : 5, R(W / 2)), h = Math.max(5, R(H / 2)), hw = w / 2, S = CHUNK.flesh(C.skin), K = CHUNK.ramp(C.cloth), B = CHUNK.ramp(C.belt), Z = C.band && CHUNK.ramp(C.band), M = C.mark, st = C.stripes, ts = side ? Math.sin(T) * c : 0, tc = side ? Math.cos(T) : 1, X = x / 2, Y = y / 2, sq = side ? 1 : 1 - .3 * Math.abs(Math.sin(T)), rad = h + w;
    const half = (v) => hw * (side ? (v < .1 ? .82 : 1 - .2 * open * Math.sin(clamp((v - .25) / .7, 0, 1) * PI)) : v > .86 && fem ? .92 : 1 - (fem ? .36 : .28) * open * clamp((v - .3) / .3, 0, 1));
    sheet(g, x, y, 1, () => { for (let j = F(Y - rad); j <= Y + rad; j++) for (let i = F(X - rad); i <= X + rad; i++) { const up = (Y - j - .5) / sq, px = i + .5 - X - R(sway / 2 * clamp(up / h, 0, 1)), dx = (px * tc - up * ts) * (side ? c : 1), dz = px * ts + up * tc; if (dz < 0 || dz >= h) continue; const v = 1 - dz / h, row = h - 1 - F(dz), m = half(v); if (Math.abs(dx) > m) continue; const n = dx / m, dark = side ? n < -.45 : n > .5, lit = v < .3 && n < .35 && n > -.7;
      let a; if (row === h - 1) { a = !side && Math.abs(dx) < .8 || side && n > .4 ? B.l : dark ? B.d : B.m; put(i, j, a); continue; }
      const gap = lerp(.1, .62, open), cloth = !C.bare && (view === 'back' || (side ? n < lerp(.8, -.1, open) : Math.abs(n) > gap));
      if (cloth) { const L = st && row % 2 ? CHUNK.ramp(st) : K; a = dark ? L.d : lit ? L.l : L.m; if (view === 'back' && Math.abs(dx) < .6 && v > .2) a = L.d; if (M && (view === 'back' ? row === 0 || row === h - 2 : side ? n > lerp(.8, -.1, open) - 2 / w : Math.abs(n) < gap + 2 / w)) a = M; }
      else if (Z && v > .16 && v < .48) a = dark ? Z.d : lit ? Z.l : Z.m;
      else { a = dark ? S.d : lit ? S.l : S.m; if (open > .4) { if (view === 'back') { if (Math.abs(dx) < .6 && v > .15) a = S.d; } else if (side) { if (row === 2 && n > -.1 && !Z) a = S.d; else if (row > 2 && row % 2 === 0 && n > .1) a = S.d; } else if (!Z && row === 2 && Math.abs(dx) >= .5) a = S.d; else if (row > 2 && (Math.abs(dx) < .6 || (row % 2 === 0 && Math.abs(dx) < 1.8))) a = S.d; } }
      put(i, j, a); } });
  }

  // ---------- legs: trousers to the knee, a white cuff, Haki shins, boots. D = a, knee, foot (pixels), LY = clothes of chunk.js ----------
  function leg(g, a, kn, f, o) {
    const { LY, view, c, hk, far, armed, k, t = 0 } = o, H = iron(armed), B = LY.boot, b = far ? [B.d, B.k] : [B.m, B.d], an = [f[0], f[1] - 3], cut = lerp(1.1, .5, hk), pan = (v) => LY.pan(clamp(v, 0, .95), far ? 'far' : 'near'), tl = Math.max(2, LY.LW), K = kn || [(a[0] + an[0]) / 2, (a[1] + an[1]) / 2];
    const wide = (v) => (v < .42 ? Math.max(tl, R(lerp(2, 3, k))) : v < cut ? tl : 2), col = (v, q, w) => { if (v < cut) { const p = pan(v); return q === w - 1 ? p[1] : p[0]; } return q ? (far ? H.b : H.m) : far ? H.d : H.l; };
    sheet(g, f[0], f[1], 1, () => { piece(a, K, 0, .5, wide, col); piece(K, an, .5, 1, wide, col); if (hk > .4) { const X = R(K[0] / 2 - 2), Y = R(K[1] / 2); for (let i = 0; i < 4; i++) { put(X + i, Y, i === 3 || far ? '#a8b2c8' : '#ffffff'); put(X + i, Y + 1, i % 2 || far ? '#8e98b0' : '#d6dbe6'); } }
      const x = f[0] / 2, y = F(f[1] / 2) - 1; if (view === 'side' && t < -.8) { for (let e = 0; e < 3; e++) for (const d of [0, 1]) put(R(x - 1) + d, y - 1 + e - 1, b[d]); } /* on the toe */ else if (view === 'side') { for (let e = -1; e < 3; e++) { const i = c > 0 ? R(x) + e : R(x) - 1 - e; put(i, y, e === 2 ? b[1] : b[0]); if (e < 1) put(i, y - 1, e ? b[1] : b[0]); } } else for (let e = 0; e < 3; e++) for (const d of [0, 1]) put(R(x - 1.5) + e, y - d, e === 2 ? b[1] : b[0]); });
  }

  // ---------- arms: bare shoulder, black forearm. comp = how deep the fist is sunk in it, mouth = how wide the arm opens for it ----------
  function arm0(g, a, el, b, o) {
    const { skin, armed, hk, comp = 0, mouth = 0, fat = 1, far, k = 1 } = o, S = CHUNK.flesh(skin), H = iron(armed), coat = lerp(1.1, .3, hk), M = mouth * 1.05, wide = (v) => { let w = v < .16 ? 2 + k : v < .42 ? 2 : lerp(2, 2 + k, clamp((v - .42) / .2, 0, 1)) * (v > .42 ? lerp(1, fat, clamp((v - .42) / .3, 0, 1)) : 1); if (comp && v > .4) w = lerp(w, M, comp * ((v - .4) / .6) ** 1.3); return w; };
    const E = el || [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], col = (v, q, w, lying) => { const tear = coat + (q % 2 ? .07 : -.03); if (v < tear) return q === w - 1 && w > 1 ? (far ? S.k : S.d) : far ? S.d : q ? S.m : S.l; void lying; return black(H, v, q, w, v > .62 && v < .74); };
    sheet(g, a[0], a[1], 2, () => { piece(a, E, 0, .5, wide, col); piece(E, b, .5, 1, wide, col); });
  }
  // the fist at rest: five cells, two knuckles that shine. Bigger ones come from bman.js
  const FIST = [' lll ', 'lgmml', 'mdmdm', 'bdbdb', ' ddd '], FISTS = [' lll ', 'lmmmg', 'mbbdm', 'dbbbg', ' ddd '], SMALL = ['ll ', 'lmm', ' dd'];
  function fist(g, x, y, a, n, armed, skinned) {
    if (n >= 14) { const A = BMAN.fist(n, a, armed, 0); g.drawImage(A, R((x - A.width / 2) / 2) * 2, R((y - A.height / 2) / 2) * 2); return; } const co = Math.cos(a), sd = Math.abs(co) > .5, f = co < -.01 ? -1 : 1, small = n < 7, z = small ? 3 : 5, P = small ? SMALL : sd ? FISTS : FIST, T = skinned ? { l: skinned.l, g: skinned.l, m: skinned.m, b: skinned.m, d: skinned.d, h: skinned.d } : iron(armed), X = R(x / 2 - z / 2), Y = R(y / 2 - z / 2);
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
  // the open hand that takes aim: from its edge, or its back with the fingers up
  const PALMS = [' l ', 'll ', 'lml', 'lmd', ' d '], PALM = ['l l l', 'lmlml', 'lmmmm', 'dmmmd', ' ddd '];
  function palm(g, x, y, side, armed) { const P = side ? PALMS : PALM, T = iron(armed), X = R(x / 2 - P[0].length / 2), Y = R(y / 2 - 3); sheet(g, x, y, 2, () => P.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] !== ' ') put(X + i, Y + j, T[r[i]]); })); }
  // ---------- the whole body in a pose of Gear 2 (jet.js): standing, walking, running, braking, dashing ----------
  // g = a paper of 96x84 pixels, the ground between the feet is at 48, 72. n = number of the drawing, for the flame of the hair. s.snake: 1, or 2 with Haki over the arms
  const LONG = ['long', 'wavy', 'ponytail', 'braids', 'wild', 'curly', 'twintail'], WING = { seraphim: ['#2a2630', '#4a4454', '#17141c', 34], lunarian: ['#1c1a22', '#3c3846', '#100e14', 34], cloud: ['#f4f0e6', '#d4ccbc', '#a8a090', 22] };
  const joint = (a, b, l, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d0 = Math.hypot(dx, dy) || .01, d = clamp(d0, 1, 2 * l - .1), h = Math.sqrt(Math.max(0, l * l - d * d / 4)), ux = dx / d0, uy = dy / d0; return [a[0] + ux * d / 2 - uy * h * s, a[1] + uy * d / 2 + ux * h * s]; };
  function pose(paper, s, P, n) {
    const g = JETBODY.cells(PX.pen(paper)), view = P.view, side = view === 'side', up = view === 'back', dir = side ? (s.nr ? 3 : 1) : up ? 2 : 0, armed = s.snake > 1, s0 = { ...s, gear: null, hatOff: true }, LY = {}, K = PX.parts(s0, { dir, pose: 'idle', t: 0 }, 0).look, lk = s.look, fem = s.gender === 'fem', C = BOUND.suit(K, lk, fem, lk.clothHex || CC.LOOK.clothColor[lk.clothColor] || '#2f4a7a');
    PX.paint({ ...s0, weapon: 'unarmed' }, { dir, pose: 'idle', t: 0, layer: LY, pull: { R: 1, L: 1 }, wings: false, rear: 1, fierce: true });
    const at = (p) => [48 + p[0], 72 - p[1]], wide = { slim: 7, avg: 9, broad: 11, heavy: 11 }[s.body] || 9, W = side ? 9.5 : wide + 4.5, dx = P.chest[0] - P.hip[0], dy = P.chest[1] - P.hip[1], long = Math.hypot(dx, dy) * 1.36, T = side ? Math.atan2(dx, dy) : 0, H = side ? long : Math.max(9, dy * 1.36), hip = at(P.hip), top = side ? [hip[0] + Math.sin(T) * H * .84, hip[1] - Math.cos(T) * H * .84] : [hip[0] + dx, hip[1] - H * .84], old = at(P.chest), more = [top[0] - old[0], top[1] - old[1]];
    // shoulders, then hands and elbows: the same gesture with longer arms
    const m = up ? -1 : 1, SH = side ? { R: [top[0] - 1.5, top[1]], L: [top[0] + 2, top[1]] } : { R: [top[0] - m * W * .5, top[1]], L: [top[0] + m * W * .5, top[1]] }, far = (q, r) => { const a = [old[0] + (side ? 0 : (r === 'R' ? -1 : 1) * m * 5.4), old[1] + 1.4], p = at(q); return [SH[r][0] + (p[0] - a[0]) * 1.2, SH[r][1] + (p[1] - a[1]) * 1.2]; };
    const arm = (r) => { const a = SH[r], b = far(P[r], r), away = side ? -1 : a[0] < top[0] ? 1 : -1, e = P['E' + r] ? far(P['E' + r], r) : joint(a, b, 8.5, away * (P['e' + r] || 1)), st = Math.atan2(b[1] - e[1], b[0] - e[0]); arm0(g, a, e, b, { skin: K.skin, armed, hk: 1, far: side && r === 'L' }); if (P['f' + r] === 'palm' || P['f' + r] === 'open') palm(g, b[0], b[1], side, armed); else fist(g, b[0], b[1], st, 9.5, armed); };
    const limb = (near) => { const f = at(near ? P.A : P.B), K0 = near ? P.KA : P.KB, a = [hip[0] + (side ? (near ? -1 : 1.4) : (near ? -1 : 1) * m * W * .2), hip[1] - 1], kn = K0 ? at(K0) : side ? joint(a, [f[0], f[1] - 3], 9.2, -((near ? P.kA : P.kB) ?? 1)) : [(a[0] + f[0]) / 2 + (near ? -1 : 1) * m * 1.4, (a[1] + f[1] - 3) / 2]; leg(g, a, kn, f, { LY, view, c: 1, hk: 1, far: side && !near, armed, k: 1, t: (near ? P.ta : P.tb) || 0 }); };
    const hx = at(P.head)[0] + more[0], hy = at(P.head)[1] + more[1] + 1, nod = side ? P.nod || T * .3 : 0, piece = (L, y0) => L && JETBODY.lay(g, L, LY.cx, y0, hx, hy, { a: nod }), mid = [(hip[0] + top[0]) / 2, (hip[1] + top[1]) / 2], rest = (L) => L && JETBODY.lay(g, L, LY.cx, (LY.ty + LY.hipJ) / 2, mid[0], mid[1], { a: side ? R(T / (PI / 12)) * PI / 12 * .7 : 0 });
    const wings = () => { const w = WING[s.race]; if (w) for (const q of side ? [-1] : [-1, 1]) BOUND.feathers(g, top[0] + (side ? -W * .3 : q * W * .2), top[1], q, w, 1, n * 120, side ? .82 : 1, 0); }, O = K.O, near = side ? (s.nr ? 'w' : 'o') : null, hat = () => { if (O && O.head) WEARART.hatOnBack(g, O, top[0] - (side ? W * .42 : 0), top[1] + (up ? 5 : 4), { side, c: 1, near, t: 0 }); };
    const white = s.race === 'lunarian' || s.race === 'seraphim', st = { col: white ? '#f2f0ea' : CC.LOOK.hairColor[lk.hairColor] || '#2a2a2a', w: 10 };
    const head = () => { if (!LONG.includes(lk.hair)) piece(LY.mane, LY.ty - 2.5); if (lk.hair !== 'bald') hair(g, hx, hy, false, st, 1, n * 95 + 1, 1, nod, (P.wind || 0) * (side ? 32 : 6)); piece(LY.head, LY.ty - 2.5); };
    const body = () => trunk(g, hip[0], hip[1], W, H, view, C, 1, T, 1, fem, side ? 0 : dx), hung = () => { if (O) WEARART.hang(g, O, { big: true, hands: 1, side, back: up, near, c: 1, neck: [top[0] + (side ? 2 : 0), top[1] - 1], one: [lerp(hip[0], top[0], .83) + (side ? W * .3 : 0), lerp(hip[1], top[1], .83)], two: [lerp(hip[0], top[0], .55) + (side ? W * .3 : 0), lerp(hip[1], top[1], .55)], belt: [hip[0], hip[1] - 1.5], half: W * .34, out: W * .36, shoulder: [top[0] - (side ? W * .1 : 0), top[1] - 2] }); };
    if (!up) { wings(); rest(LY.back); hat(); }
    if (side) { arm('L'); limb(false); limb(true); body(); hung(); head(); arm('R'); }
    else if (up) { if (!P.armsOver) { arm('L'); arm('R'); } limb(false); limb(true); body(); wings(); rest(LY.back); rest(LY.rear); hat(); hung(); head(); if (P.armsOver) { arm('L'); arm('R'); } }
    else { limb(false); limb(true); body(); hung(); head(); arm('L'); arm('R'); }
    g.flush();
  }
  // Jet Culverin: black shadows of the fist follow it along the last line, each one with more holes
  function ghosts(g, P, L, n, a, armed) { const e = P[P.length - 1], b = P[P.length - 2] || e, l = L[L.length - 1] || 1, H = iron(armed), r = n / 4; for (let i = 3; i > 0; i--) { const d = Math.min(l, i * n * .95), X = (e[0] + (b[0] - e[0]) * d / l) / 2, Y = (e[1] + (b[1] - e[1]) * d / l) / 2; sheet(g, X * 2, Y * 2, 0, () => { for (let y = F(Y - r); y <= Y + r; y++) for (let x = F(X - r); x <= X + r; x++) if ((x + .5 - X) ** 2 + (y + .5 - Y) ** 2 <= r * r && (x + y) % (i > 1 ? 2 : 3) && !(i > 2 && y % 2)) put(x, y, i > 1 ? H.h : H.l); }); } }
  // ---------- King Cobra ----------
  // what must lie over everybody (the arm around an enemy) waits here until all the bodies are painted
  const OVER = [], over = (g) => { for (const f of OVER.splice(0)) f(g); };
  // the whole arm of the loop: P = points, o = see body() in snake.js. The arm near the giant fist swells with it
  function cobra(g, P, o, E, now) {
    const H = iron(E.armed), S = CHUNK.flesh(E.q.skin), L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); const len = L[L.length - 1], z = P[P.length - 1], b = P[P.length - 2], a = o.a ?? Math.atan2(z[1] - b[1], z[0] - b[0]), n = o.size, c = Math.cos(a), s = Math.sin(a), bare = Math.min(18 * E.G, len * .3), run = F(now / 30), big = n > 30 ? n : 0;
    const wide = (d) => 3 + clamp(d / 120, 0, 1) + (big ? Math.max(0, 1 - (len - d) / (big * 1.5)) ** 1.4 * big * .3 : 0), col = (d, q, w) => { if (d < bare + (q % 2 ? 3 : -2)) return q === w - 1 ? S.d : q ? S.m : S.l; const t = (((F(d / 4) - run * 2) % 26) + 26) % 26; return t < 5 && q < w - 1 ? (q ? H.h : H.g) : black(H, d, q, w); }; // light runs along it to the fist
    const knot = (p, d) => { const m = R(wide(d)) + 2, X = R(p[0] / 2 - m / 2), Y = R(p[1] / 2 - m / 2); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) if (x % (m - 1) || y % (m - 1)) put(X + x, Y + y, x + y < 3 ? H.g : !y || !x ? H.h : y === m - 1 || x === m - 1 ? H.d : H.m); };
    if (o.dim > 0) { g.fillStyle = `rgba(22,4,16,${(Math.min(1, o.dim * 1.6) * .34).toFixed(2)})`; g.fillRect(-900, -700, 1800, 1400); } // the world goes dark around the arm
    // every line has its own black edge, so each one visibly passes over those before it; then the corners, which shine
    for (let i = 1; i < P.length; i++) if (L[i] - L[i - 1] > .3) sheet(g, z[0], z[1], 2, () => { piece(P[i - 1], P[i], L[i - 1], L[i], wide, col); if (i > 1 && L[i - 1] > bare) knot(P[i - 1], L[i - 1]); });
    for (const [x, y, t, i] of o.lit || []) { const r = (.8 + i * .09) * (1 - t / .14); star(g, x, y, i * .7 + .4, r * 1.5); if (i > 3) bolts(g, x, y, 6, 14 + i * 3, 3, i * 5 + run); }
    if (o.fast) trail(g, P.slice(-3).map((p, i) => [p[0] + (i % 2 ? 6 : -6), p[1] + 6]), .1);
    if (o.fast === 1) { ghosts(g, P, L.slice(1).map((v, i) => v - L[i]), n, a, E.armed); streaks(g, z, a, n, 40, E.armed); }
    if (o.fast === 2) { sheet(g, z[0], z[1], 0, () => { for (let i = 0; i < 17; i++) { const w = (i - 8) * n * .075, st = n * (.1 + .05 * Math.abs(i - 8)), l = n * 1.1 + ((i * 37 + run * 11) % 40), p = [z[0] - c * st - s * w, z[1] - s * st + c * w]; piece(p, [p[0] - c * l, p[1] - s * l], 0, 1, () => (i % 4 ? 1 : 2), (v) => (v > .7 && F(v * 30) % 2 ? null : i % 3 ? (i % 3 === 1 ? '#e0405c' : INK) : '#ffffff')); } }); }
    if (o.grow > 0) sheet(g, z[0], z[1], 0, () => { for (let i = 0; i < 14; i++) { const t = (o.grow * 2.4 + i * .37) % 1, q = i * 2.4, r = n * .5 + 34 * (1 - t), p = [z[0] + Math.cos(q) * r, z[1] + Math.sin(q) * r]; piece(p, [p[0] + Math.cos(q) * 12, p[1] + Math.sin(q) * 12], 0, 1, () => 1, () => (i % 2 ? '#ff5c74' : '#ffffff')); } }); // it draws everything in while it grows
    if (o.giant && o.storm) bolts(g, z[0], z[1], n * .42, n * .5 + 26, 7, run, 1);
    if (n < 14) fist(g, z[0], z[1], a, n, E.armed); else { const A = BMAN.fist(n, a, E.armed, 0); g.drawImage(A, R((z[0] - A.width / 2) / 2) * 2, R((z[1] - A.height / 2) / 2) * 2); }
    if (o.giant && o.storm) bolts(g, z[0], z[1], n * .1, n * .5, 3, run + 3);
    if (o.fast === 2) sheet(g, z[0], z[1], 0, () => { for (const [r, w] of [[.72, 2], [.92, 1]]) for (let i = -9; i <= 9; i++) { const q = a + i * .13, X = z[0] + Math.cos(q) * n * r, Y = z[1] + Math.sin(q) * n * r; for (let e = 0; e < w; e++) put(F(X / 2) + e, F(Y / 2), r < .8 ? '#ffffff' : '#ff7488'); put(F((X - s * 2) / 2), F((Y + c * 2) / 2), r < .8 ? '#ffffff' : '#ff7488'); } }); // the air pressed in front of it
  }
  // Haki that jumps like lightning, from r0 to r1 around a point; other bolts at every moment (seed). dark = with a black edge
  function bolts(g, x, y, r0, r1, n, seed, dark = 0) { const rnd = (i) => { const v = Math.sin((seed * 7 + i) * 91.7) * 43758.5; return v - F(v); }; sheet(g, x, y, dark ? 2 : 0, () => { for (let i = 0; i < n; i++) { const b = i * PI * 2 / n + rnd(i) * 1.6; let p = [x + Math.cos(b) * r0, y + Math.sin(b) * r0]; for (let j = 1; j < 5; j++) { const l = lerp(r0, r1 * (.7 + rnd(i + 30) * .6), j / 4), c = b + (j % 2 ? 1 : -1) * (.12 + rnd(i * 5 + j) * .3), q = [x + Math.cos(c) * l, y + Math.sin(c) * l]; piece(p, q, 0, 1, () => (j < 3 && dark ? 2 : 1), (v, k) => (k ? '#c02744' : i % 3 ? '#ff5c74' : '#ffffff')); p = q; } } }); }
  // the giant fist lands: the blow of Jet Culverin many times bigger, Haki that jumps like black lightning, a ring along the ground. x, y = the ground
  function crush(g, x, y, a, k) {
    const n = F(k * 24), Y = y - 20;
    if (n < 2) { g.fillStyle = n ? '#5e0c20' : '#0c0409'; g.fillRect(x - 900, y - 700, 1800, 1400); for (let i = 0; i < 40; i++) { const b = i * PI / 20 + Math.sin(i * 12.9) * .07, r = 74 + (i * 37) % 46, w = .012 + ((i * 7) % 5) * .007; g.fillStyle = i % 4 ? '#ffffff' : '#e0405c'; g.beginPath(); g.moveTo(x + Math.cos(b) * r, Y + Math.sin(b) * r * .8); g.lineTo(x + Math.cos(b - w) * 640, Y + Math.sin(b - w) * 640); g.lineTo(x + Math.cos(b + w) * 640, Y + Math.sin(b + w) * 640); g.fill(); } g.fillStyle = '#c02744'; g.beginPath(); g.arc(x - Math.cos(a) * 14, Y - Math.sin(a) * 14, 80, 0, 7); g.fill(); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - Math.cos(a) * 14, Y - Math.sin(a) * 14, 70, 0, 7); g.fill(); const A = BMAN.fist(92, a, false, 0); g.drawImage(A, R((x - Math.cos(a) * 38 - A.width / 2) / 2) * 2, R((Y - Math.sin(a) * 38 - A.height / 2) / 2) * 2); jet(g, x + Math.cos(a) * 26, Y + Math.sin(a) * 26, a, n / 24, 46); return; } // one still picture at the moment of the blow: black, with white lines that all point at it
    if (n > 2 && n < 17) for (const e of [0, 34]) { const d = (n - 2) * 11 + 14 - e; if (d < 14) continue; for (const [w, c] of [[8 - n * .3, INK], [4.6 - n * .2, e ? '#e0405c' : '#ffffff']]) { g.strokeStyle = c; g.lineWidth = Math.max(1.6, w); g.beginPath(); g.ellipse(x, y, d, d * .42, 0, 0, 7); g.stroke(); } }
    if (k < .72) jet(g, x, Y, a, k / .72, 70);
    if (n > 0 && n < 15) for (let i = 0; i < 9; i++) { const b = i * .698 + .3 + F(n / 3) * .5, p = [[x + Math.cos(b) * 20, Y + Math.sin(b) * 14]]; for (let j = 1; j < 5; j++) { const l = 20 + j * (14 + (i * 5) % 8) * Math.min(1, n / 4), h = (j % 2 ? 1 : -1) * 9; p.push([x + Math.cos(b) * l - Math.sin(b) * h, Y + Math.sin(b) * l * .8 + Math.cos(b) * h]); } for (const [w, c] of [[5, i % 3 ? INK : '#c02744'], [1.8, i % 3 ? '#e0405c' : '#ffffff']]) { if (n > 10 && w > 2) continue; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); p.forEach((q, j) => g[j ? 'lineTo' : 'moveTo'](q[0], q[1])); g.stroke(); } }
  }
  // ---------- Black Mamba ----------
  // where an arm has just been: its whole path as a sharp crimson line, first whole, then it breaks up. k = 0-1
  function trail(g, P, k) { const n = F(k * 6); sheet(g, P[0][0], P[0][1], 0, () => { let d = 0; for (let i = 1; i < P.length; i++) { const l = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); piece(P[i - 1], P[i], d, d + l, () => (n < 2 ? 2 : 1), (v, q) => (n < 2 ? (q ? '#8a1830' : n ? '#ff5c74' : '#ffd6dc') : (F(v / 2) + n) % (n < 4 ? 5 : 4) < (n < 4 ? 4 : 2) ? (n < 4 ? '#d8405c' : '#8a1830') : null)); d += l; } }); }
  // the light of a blow of the rain, over everybody: a star and a few sharp splinters that leave on the other side. t = seconds
  function rain(g, x, y, a, t) { const n = F(t * 60); if (n < 7) star(g, x, y, a, [.6, 1, .85, .7, .5, .4, .3][n]); if (n > 1 && n < 12) sheet(g, x, y, 0, () => { for (let i = 0; i < 5; i++) { const b = a + (i - 2) * .36, l = 12 + n * (3 + i % 3), w = Math.max(0, 12 - n), p = [x + Math.cos(b) * l, y + Math.sin(b) * l]; if (w) piece(p, [p[0] + Math.cos(b) * w, p[1] + Math.sin(b) * w], 0, 1, () => 1, () => (i % 2 ? '#e0405c' : '#ffffff')); } }); }
  // a small white light with four points where a fist lands
  function star(g, x, y, a, k) { sheet(g, x, y, 0, () => { for (let i = 0; i < 8; i++) { const b = a + i * PI / 4, l = (i % 2 ? 7 : 13) * k; for (let j = 0; j < l; j++) { const X = x / 2 + Math.cos(b) * j, Y = y / 2 + Math.sin(b) * j, w = j < l * .4 ? 1 : 0; for (let e = 0; e <= w; e++) put(F(X) + e, F(Y), j > l * .7 ? '#ff7488' : '#ffffff'); } } }); }
  // too fast to be seen: only the lines of his colours are left between where he was and where he is. v = the whole step, k = how much of it is done
  function rush(g, x, y, v, k, look, now) { const C = [look.boot, look.pants, look.pants, RED.l, look.skin, look.skin, RED.h, look.hair, look.hair, look.hair, '#ffffff'], d = Math.hypot(v[0], v[1]) || 1, c = v[0] / d, s = v[1] / d; C.forEach((q, i) => { const h = 3 + i * 4, l0 = ((i * 7) % 5) * 3, l = d * clamp(k * 1.3, .3, 1) + 14 - ((i * 11) % 13), u = Math.abs(s) > .7 ? ((i * 5) % 11 - 5) * 2.4 : 0; g.fillStyle = q; for (let j = 0; j < l; j += 2) if (j < l * .6 || (F(j / 2) + i) % 3) g.fillRect(x + u - c * (l0 + j), y - h - s * (l0 + j), 2, 2); }); }
  // the blow of Jet Culverin: a white cross of light, a star of black iron, a ring torn along the blow and the lines that come out on the other side
  function jet(g, x, y, a, k, r) {
    const n = F(k * 11), c = Math.cos(a), s = Math.sin(a), star = (R0, q, m, col, t = 0) => { g.fillStyle = col; g.beginPath(); for (let i = 0; i < m * 2; i++) { const b = a + t + i * PI / m, l = R0 * (i % 2 ? q : 1 - .3 * ((i * 7) % 5) / 5); g[i ? 'lineTo' : 'moveTo'](x + Math.cos(b) * l, y + Math.sin(b) * l * .92); } g.fill(); }, ray = (b, l0, l1, w, col) => { const C = Math.cos(b), S = Math.sin(b); g.fillStyle = col; g.beginPath(); g.moveTo(x + C * l0 - S * w, y + S * l0 + C * w); g.lineTo(x + C * l1, y + S * l1); g.lineTo(x + C * l0 + S * w, y + S * l0 - C * w); g.fill(); };
    if (n < 6) { const R0 = r * [1.1, 1.5, 1.35, 1.1, .8, .5][n]; star(R0 * 1.18, .46, 9, INK, .2); star(R0, .46, 9, '#a81c38', .2); star(R0 * .72, .42, 9, '#ff93a4', .2); star(R0 * .5, .5, 9, '#ffffff', .2); }
    if (n < 4) for (const [b, l] of [[0, 3.6], [PI, 1.9], [PI / 2, 1.9], [-PI / 2, 1.9]]) ray(a + b, 0, r * l * (1 - n * .16), 5 - n, '#ffffff');
    if (n > 0 && n < 9) for (let i = 0; i < 2; i++) { const d = r * (.5 + n * .42) - i * 13; if (d < 0) continue; g.save(); g.translate(x + c * d, y + s * d); g.rotate(a); for (const [w, q] of [[4 - n * .3 + 3, INK], [4 - n * .3, i ? '#e0405c' : '#ffffff']]) { g.strokeStyle = q; g.lineWidth = Math.max(1.6, w); g.beginPath(); g.ellipse(0, 0, 5 + n * 1.2, r * .6 + n * 4.2, 0, 0, 7); g.stroke(); } g.restore(); }
    for (let i = 0; i < 13; i++) { const b = a + (i - 6) * .1, l = r * (.9 + n * .5) + (i * 17) % 23, w = r * (1.5 - n * .13); if (w > 2) ray(b, l, l + w, 1.8, i % 3 === 1 ? '#e0405c' : i % 3 ? '#ffffff' : '#2a0a14'); }
    for (let i = 0; i < 9; i++) { const b = i * 2.4 + a, l = r * .7 + n * (6 + i % 4 * 2), z = Math.max(0, 6 - n * .6); g.fillStyle = INK; g.fillRect(x + Math.cos(b) * l - z / 2 - 2, y + Math.sin(b) * l - z / 2 - 2, z + 4, z + 4); g.fillStyle = i % 2 ? '#a83450' : '#2a1c26'; g.fillRect(x + Math.cos(b) * l - z / 2, y + Math.sin(b) * l - z / 2, z, z); } }
  // speed behind a fast fist: long thin strokes of light
  function streaks(g, e, a, n, room, armed, now) { const c = Math.cos(a), s = Math.sin(a), H = iron(armed), t = F(now / 30); for (let i = 0; i < 5; i++) { const w = (i - 2) * n * .34, st = n * .55 + Math.abs(i - 2) * 4, len = Math.min(room, 14 + (i * 13 + t * 7) % 22); g.fillStyle = i % 2 ? H.h : '#ffffff'; for (let j = 0; j < len; j += 2) g.fillRect(e[0] - c * (st + j) - s * w, e[1] - s * (st + j) + c * w, 2, 2); } }
  return { trunk, leg, arm: arm0, fist, palm, pose, OVER, over, cobra, crush, trail, rain, ghosts, rush, jet, bolts, hair, steam, cord, streaks, iron };
})();
