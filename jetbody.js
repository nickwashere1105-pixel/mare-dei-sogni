// Mare dei Sogni — the body of Gear 2 on big pixels. jet.js decides every pose (points in pixels from the ground between the feet, x ahead, y up) and every moment; here one pose becomes one whole drawing.
// Head, hair, clothes and what is worn come from chunk.js in pieces, so it is always your own pirate; arms, legs, fists and the flush of the skin are painted here. One cell = 2x2 pixels, the paper is 48x42 cells, like the 96x84 of jet.js.
'use strict';
window.JETBODY = (() => {
  const W = 48, H = 42, CX = 24, GY = 36, N = W * H, R = Math.round, F = Math.floor, PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, k) => a + (b - a) * k, { mix } = WEAR;
  // the blood under the skin: light, body, shade, line. heat 0-1 = the heartbeat, flush 0-1 = how far the Gear is on
  const HOT = { l: '#ff9c78', m: '#f0684c', d: '#b8343c', k: '#701830' }, WARM = new Map();
  function red(c, heat, flush = 1) { const h = R(clamp(heat, 0, 1) * 4) / 4, f = R(clamp(flush, 0, 1) * 4) / 4, key = c + h + '|' + f; let q = WARM.get(key); if (!q) { const a = CHUNK.flesh(c), k = lerp(.5, .95, h) * f; q = {}; for (const n of ['l', 'm', 'd', 'k']) q[n] = mix(a[n], HOT[n], k); if (WARM.size > 200) WARM.clear(); WARM.set(key, q); } return q; }
  const GLOW = '#ffe6dc', INK = '#08060a';
  let page = null; const put = (i, j, c) => { if (c && i >= 0 && j >= 0 && i < W && j < H) page[j * W + i] = c; };
  const X = (x) => CX + x / 2, Y = (y) => GY - y / 2, at = (p) => [X(p[0]), Y(p[1])];
  // knee and elbow: the third point of a limb with two bones
  const joint = (a, b, l, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d0 = Math.hypot(dx, dy) || .01, d = clamp(d0, 1, 2 * l - .05), h = Math.sqrt(Math.max(0, l * l - d * d / 4)), ux = dx / d0, uy = dy / d0; return [a[0] + ux * d / 2 - uy * h * s, a[1] + uy * d / 2 + ux * h * s]; };

  // s = the pirate, P = the pose of jet.js
  function paint(g, s, P) {
    const view = P.view, side = view === 'side', back = view === 'back', heat = P.heat || 0, skinHex = CHUNK.skinOf(s), skin = red(skinHex, heat, P.flush ?? 1), LY = {}, dir = side ? (s.nr ? 3 : 1) : back ? 2 : 0;
    const bow = P.bow && !side; // seen from above: only hair
    PX.paint({ ...s, gear: null, weapon: 'unarmed' }, { dir, pose: 'idle', t: 0, layer: LY, pull: { R: 1, L: 1 }, flesh: skin });
    let crown = null; if (bow && !back) { crown = {}; PX.paint({ ...s, gear: null, weapon: 'unarmed' }, { dir: 2, pose: 'idle', t: 0, layer: crown, pull: { R: 1, L: 1 }, flesh: skin }); }
    const out = page = new Array(N), { AW, wideS } = LY, src = (L, i, j) => (i < -15 || j < -11 || i >= 39 || j >= 38 ? null : L[(j + 11) * 54 + i + 15]), all = (L, f) => { for (let n = 0; n < L.length; n++) if (L[n]) f(n % 54 - 15, F(n / 54) - 11, L[n]); };
    const hip = at(P.hip), top = at(P.chest), lean = top[0] - hip[0], tall = hip[1] - top[1], hl = Math.hypot(lean, tall) || 1, flat = Math.abs(lean) > tall * 1.15, u = [lean / hl, -tall / hl], wind = P.wind || 0, gloss = P.gloss == null ? null : Y(P.gloss);
    // a layer is laid over what is there; edge = where it covers something of another piece it closes with a dark line of its own
    const lay = (f, edge) => { const was = page, q = page = new Array(N); f(); page = was; for (let n = 0; n < N; n++) if (q[n]) was[n] = q[n]; if (edge) for (let n = W; n < N - W; n++) if (!q[n] && was[n] && was[n] !== INK && (q[n - W] || (side ? q[n + 1] : 0))) was[n] = edge; };
    // a limb of cells: w thick, tone(v) = [light, dark]
    const limb = (a, b, w, tone, v0 = 0, v1 = 1) => { const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) * 2)), lying = Math.abs(dx) > Math.abs(dy); for (let e = 0; e <= n; e++) { const k = e / n, x = a[0] + dx * k, y = a[1] + dy * k, q = tone(lerp(v0, v1, k)), shiny = gloss != null && q[2] && Math.abs(y - gloss) < 1.1; if (lying) { const j = R(y - w / 2); for (let z = 0; z < w; z++) put(F(x), j + z, z === w - 1 && w > 1 ? q[1] : shiny ? GLOW : q[0]); } else { const i = R(x - w / 2); for (let z = 0; z < w; z++) put(i + z, F(y), z === w - 1 && w > 1 ? q[1] : shiny && !z ? GLOW : q[0]); } } };

    // ----- legs -----
    const legW = LY.LW, boot = LY.boot, foot = (a, far, t) => { const b = far ? [boot.d, boot.k] : [boot.m, boot.d], [x, y] = a; if (side) { if (t < -.8) { const i = R(x - 1); for (let e = 0; e < 3; e++) { put(i, R(y) - 2 + e, b[0]); put(i + 1, R(y) - 2 + e, b[1]); } } /* standing on the toe */ else { const i = R(x - 1), j = Math.min(H - 1, F(y - .3)); for (let e = 0; e < 4; e++) put(i + e, j - (t > .3 && e > 1 ? 1 : 0), e === 3 ? b[1] : b[0]); for (let e = 0; e < 2; e++) put(i + e, j - 1, b[e]); } } else { const i = R(x - 1.5), j = Math.min(H - 1, F(y - .3)); for (let e = 0; e < 3; e++) { put(i + e, j, e === 2 ? b[1] : b[0]); put(i + e, j - 1, e === 2 ? b[1] : b[0]); } } };
    const leg = (near, A, K, t, k0) => { const sg = (back ? 1 : -1) * (near ? 1 : -1), far = side && !near, h = [hip[0] + (side ? (near ? -.3 : .5) : sg * (LY.LW > 2 ? 1.9 : 1.5)), hip[1] - .2], f = at(A), an = [f[0], f[1] - 1.2], kn = K ? at(K) : side ? joint(h, an, 4.5, -(k0 ?? 1)) : [lerp(h[0], an[0], .5) + sg * .5, lerp(h[1], an[1], .5)], pan = (v) => LY.pan(clamp(v, 0, .99), far ? 'far' : near || side ? 'near' : 'dim');
      if (P.pump != null) { pump(kn, an, h, far, pan, t); return; } limb(h, kn, legW, pan, 0, .5); limb(kn, an, 2, pan, .5, .96); foot(f, far, t || 0); };
    // the shin as a pump: pressed down it folds into thick rolls of rubber, one on the other, wider below
    const pump = (kn, an, h, far, pan, t) => { const c = clamp(P.pump, -.4, 1.1), up = Math.max(0, c), a = far ? [skin.d, skin.d, skin.k] : [skin.l, skin.m, skin.d]; limb(h, kn, Math.max(3, legW), pan, 0, .3); foot([an[0], an[1] + 1.2], far, 0); const y0 = R(kn[1]), y1 = R(an[1]), n = Math.max(1, y1 - y0); for (let j = 0; j <= n; j++) { const v = j / n, x = lerp(kn[0], an[0], v), roll = up > .3 ? j % 2 : 0, w = Math.max(2, R(2 + up * (1 + v * 2.6) - (roll ? 1.2 * up : 0) - (c < 0 && v > .2 && v < .8 ? .6 : 0))), i = R(x - w / 2); for (let e = 0; e < w; e++) put(i + e, y0 + j, up > .3 && !roll && e === 1 && !far ? GLOW : roll && w > 2 ? a[2] : e === w - 1 ? a[2] : e ? a[1] : a[0]); } limb([kn[0] - 1, kn[1]], [kn[0] + 1, kn[1]], 1, () => LY.pan(.3, far ? 'far' : 'dim')); void t; };

    // ----- trunk ----- rows slide with the lean, so the pattern of the clothes stays whole; almost lying down it turns
    const n0 = LY.torN, sx = (i) => i + .5 - LY.cx, trunk = () => { const L = LY.trunk; if (flat) { for (let j = F(Math.min(top[1], hip[1])) - 5; j <= Math.max(top[1], hip[1]) + 5; j++) for (let i = F(Math.min(top[0], hip[0])) - 5; i <= Math.max(top[0], hip[0]) + 5; i++) { const dx = i + .5 - hip[0], dy = j + .5 - hip[1], v = (dx * u[0] + dy * u[1]) / hl, q = dx * -u[1] + dy * u[0]; if (v < -.05 || v > 1.05) continue; put(i, j, src(L, F(q + LY.cx), LY.hipJ - 1 - clamp(F(v * n0), 0, n0 - 1))); } }
      else { const y0 = R(top[1]), y1 = Math.max(y0 + 3, R(hip[1])), n = y1 - y0; for (let j = 0; j < n; j++) { const v = (j + .5) / n, x = R(lerp(top[0], hip[0], v) - LY.cx), r = LY.ty + clamp(F(v * n0), 0, n0 - 1); for (let i = -10; i < 34; i++) { const c = src(L, i, r); if (c) put(i + x, y0 + j, c); } } }
      // below the belt and above the neck: tails, skirts, straps
      all(L, (i, j, c) => { if (j >= LY.hipJ) { const d = j - LY.hipJ; put(i + R(hip[0] - LY.cx - (side ? wind : wind * .3) * .16 * d), R(hip[1]) + d, c); } else if (j < LY.ty) put(i + R(top[0] - LY.cx), j - LY.ty + R(top[1]), c); }); };
    const stiff = (L) => all(L, (i, j, c) => { const v = clamp((LY.hipJ - j) / n0, 0, 1), d = Math.max(0, j - LY.ty); put(i + R(lerp(hip[0], top[0], v) - LY.cx - (side ? wind * .12 * d : 0)), j - LY.hipJ + R(v > .5 ? top[1] + n0 : hip[1]), c); });

    // ----- arms -----
    const spread = (p) => { const [x, y] = at(p); return side ? (x > X(P.head[0]) + 3 && Math.abs(y - Y(P.head[1])) < 5.5 ? [x + 2.4, y + 1.4] : [x, y]) /* the big head of a small body: a hand held in front of the face stays free of it */ : [x + Math.sign(x - CX) * clamp((Math.abs(x - CX) - 1.5) * .8, 0, wideS - 2.7), y]; }, chestAt = (v, q) => [lerp(hip[0], top[0], v) - u[1] * q, lerp(hip[1], top[1], v) + u[0] * q];
    const tw = (P.tw || 0) * 1.2, SR = side ? chestAt(.84, -tw - .3) : [top[0] + (back ? 1 : -1) * wideS, top[1] + 1], SL = side ? chestAt(.84, tw + .5) : [top[0] - (back ? 1 : -1) * wideS, top[1] + 1];
    const hand = (e, h, kind, big, far) => { const a = far ? [skin.d, skin.d, skin.k, skin.k] : [skin.l, skin.m, skin.d, skin.k], dx = h[0] - e[0], dy = h[1] - e[1], n = Math.hypot(dx, dy) || 1, ux = dx / n, uy = dy / n;
      if (kind === 'none') return; if (kind === 'fist') { const z = big > 1.3 ? 4 : 3, i = R(h[0] + ux * .4 - z / 2), j = R(h[1] + uy * .4 - z / 2); for (let y = 0; y < z; y++) for (let x = 0; x < z; x++) { if (z > 3 && (x === 0 || x === 3) && (y === 0 || y === 3)) continue; put(i + x, j + y, y === z - 1 || x === z - 1 ? a[2] : x + y === 0 || (z > 3 && y === 0) ? a[0] : y ? a[1] : a[0]); } if (z > 3) { put(i + 1, j + 2, a[2]); put(i + 2, j + 1, a[2]); } else if (!far) put(i + 1, j + 1, a[2]); return; }
      if (kind === 'open' || (kind === 'palm' && side && !far)) { const i = R(h[0] - 1), j = R(h[1] - 1); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) put(i + x, j + y, y && x ? a[2] : a[0]); for (const q of [-.7, 0, .7]) { const c = Math.cos(q), z = Math.sin(q), d = [ux * c - uy * z, uy * c + ux * z]; put(F(h[0] + d[0] * 2), F(h[1] + d[1] * 2), q > 0 ? a[1] : a[0]); if (!q) put(F(h[0] + d[0] * 2.9), F(h[1] + d[1] * 2.9), a[1]); } return; }
      if (side) { const i = R(h[0]), j = R(h[1]); for (let y = -3; y < 2; y++) for (let x = 0; x < 2; x++) if (y > -3 || x) put(i + x, j + y, y === 1 ? skin.d : x ? skin.m : skin.l); put(i - 1, j - 1, skin.l); put(i - 1, j, skin.d); put(i + 1, j - 1, skin.d); return; } // the open hand that takes aim, seen from its edge
      const i = R(h[0] - 2), j = R(h[1] - 1), m = h[0] < CX ? 1 : -1; for (let y = 0; y < 3; y++) for (let x = 0; x < 4; x++) put(i + x, j + y, y === 2 || x === 3 ? a[1] : a[0]); for (let x = 0; x < 4; x += 1) if (x !== 0 || m > 0) { put(i + x, j - 1, x % 2 ? a[2] : a[0]); if (x % 2 === 0) put(i + x, j - 2, a[0]); } put(m > 0 ? i + 4 : i - 1, j + 1, a[0]); };
    const arm = (right, far) => { const which = right ? 'R' : 'L'; if (P.hide && (P.hide === 'both' || right)) return; const a = right ? SR : SL, h = spread(P[which]), el0 = P['E' + which], away = side ? -1 : a[0] < top[0] ? 1 : -1, e = el0 ? spread(el0) : joint(a, h, 3.5, away * (P['e' + which] || 1)), w = Math.max(1, side && far && AW > 1 ? 1 : AW), len = Math.hypot(e[0] - a[0], e[1] - a[1]) + Math.hypot(h[0] - e[0], h[1] - e[1]), t0 = LY.tone(right, far, Math.min(9, len)), bare = far ? skin.d : skin.l, tone = (v) => { const q = t0(v); return q[0] === bare ? [q[0], q[1], 1] : q; };
      if (P.torn && (!P.tornArm || P.tornArm === which)) { // too fast to be seen: after the shoulder the arm is torn into streaks
        const o = side ? (far || P.tornArm ? 1 : -.6) : a[0] < top[0] ? -1 : 1, b = [a[0] + o * 1.6, a[1] - .4]; limb(a, b, 2, tone, 0, .3); for (let i = 0; i < 3; i++) { const l = 2 + (i * 3 + P.torn * 5) % 4, y = R(b[1] - 1 + i * 1.2); for (let d = 0; d < l; d++) if ((d + i) % 3 < 2) put(F(b[0] + o * (1 + d)), y, d > 1 ? skin.m : i === 1 ? GLOW : skin.l); } return; }
      limb(a, e, w, tone, 0, .5); limb(e, h, w + (P.reach && right && !far ? 1 : 0), tone, .5, 1); hand(e, h, P['f' + which] || 'fist', (right ? P.fistK : P.fistL) || 1, far); };

    // ----- head -----
    const nod = P.nod || 0, hd = [X(P.head[0]), Y(P.head[1]) - .6], far0 = Math.hypot(P.head[0] - P.chest[0], P.head[1] - P.chest[1]) > 10.5, headAt = (L, Q) => { const c = [Q.cx, Q.ty - 4], ox = hd[0], oy = hd[1]; if (side && Math.abs(nod) > .12) { const co = Math.cos(nod), si = Math.sin(nod); for (let j = F(oy) - 13; j < oy + 14; j++) for (let i = F(ox) - 13; i < ox + 14; i++) { const dx = i + .5 - ox, dy = j + .5 - oy; put(i, j, src(L, F(dx * co + dy * si + c[0]), F(-dx * si + dy * co + c[1]))); } } else { const a = R(ox - c[0]), b = R(oy - c[1]); all(L, (i, j, k) => put(i + a, j + b, k)); } };
    const neck = () => { if (!far0) return; const b = [top[0], top[1] + .5], e = hd, dx = e[0] - b[0], dy = e[1] - b[1], bend = side ? 2.2 : 0; let was = b; for (let i = 1; i <= 8; i++) { const k = i / 8, p = [b[0] + dx * k, b[1] + dy * k - Math.sin(k * PI) * bend]; limb(was, p, 2, () => [skin.l, skin.d, 1]); was = p; } };

    // ----- from the back to the front -----
    const legs = () => { if (P.ghost) for (const G of P.ghost) { const was = page; page = new Array(N); leg(0, G.B, null, G.tb); leg(1, G.A, null, G.ta); const q = page; page = was; for (let n = 0; n < N; n++) if (q[n] && (n + F(n / W)) % 2) page[n] = q[n]; } if (side) { leg(0, P.B, P.KB, P.tb, P.kB); } else { lay(() => leg(0, P.B, P.KB, 0)); lay(() => leg(1, P.A, P.KA, 0)); } }, dark = skin.k;
    stiff(LY.back); headAt(LY.mane, LY);
    if (side) { lay(() => arm(false, true)); legs(); lay(trunk); lay(() => leg(1, P.A, P.KA, P.ta, P.kA), LY.pan(.3, 'far')[1]); lay(neck); lay(() => headAt(LY.head, LY)); lay(() => arm(true, false), dark); }
    else { const arms = () => { lay(() => arm(false, false), dark); lay(() => arm(true, false), dark); }, head = () => { lay(neck); lay(() => headAt((crown || LY).head, crown || LY)); }; if (back ? !P.armsOver : P.armsUnder) arms(); if (bow && back) head(); legs(); if (far0 && back && P.head[1] < P.chest[1]) { lay(trunk); head(); } else { if (far0) head(); lay(trunk); if (!(bow && back) && !far0) head(); } if (back ? P.armsOver : !P.armsUnder) arms(); }

    // ----- the black line of everybody who lives: at the sides and in the gaps -----
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const n = j * W + i; let c = out[n]; if (!c && ((i && out[n - 1]) || (i < W - 1 && out[n + 1])) && !(j && j < H - 1 && out[n + W] && !out[n - W] && out[n - 1] && out[n + 1])) c = INK; if (c) { g.fillStyle = c; g.fillRect(i * 2, j * 2, 2, 2); } }
  }

  // ---------- a pen that only knows big pixels ----------
  // steam, stars, rings and dust are thrown by jet.js pixel by pixel; through this pen each one becomes a whole cell, solid, in its place on the grid. Pictures are laid on the grid too
  const even = (v) => R(v / 2) * 2, SCALED = new WeakMap();
  const fit = (c, w, h) => { let L = SCALED.get(c); if (!L) SCALED.set(c, L = {}); const k = w + 'x' + h; if (L[k]) return L[k]; const a = document.createElement('canvas'), q = L[k] = document.createElement('canvas'); a.width = w / 2; a.height = h / 2; q.width = w; q.height = h; for (const [x, y] of [[a, c], [q, a]]) { const e = x.getContext('2d'); e.imageSmoothingEnabled = false; e.drawImage(y, 0, 0, x.width, x.height); } return q; }; // a giant: more cells, not bigger ones
  class Cells {
    constructor(g) { this.g = g; this.a = 1; }
    set fillStyle(c) { this.g.fillStyle = c; } get fillStyle() { return this.g.fillStyle; }
    set globalAlpha(v) { this.a = v; this.g.globalAlpha = v < .5 ? v : 1; } get globalAlpha() { return this.a; }
    set globalCompositeOperation(v) { this.g.globalCompositeOperation = v; } set imageSmoothingEnabled(v) { this.g.imageSmoothingEnabled = v; }
    save() { this.g.save(); } restore() { this.g.restore(); this.a = 1; } translate(x, y) { this.g.translate(even(x), even(y)); } scale(x, y) { this.g.scale(x, y); }
    fillRect(x, y, w, h) { const X = Math.floor(x / 2) * 2, Y = Math.floor(y / 2) * 2; this.g.fillRect(X, Y, Math.max(2, even(w)), Math.max(2, even(h))); }
    drawImage(c, x, y, w = c.width, h = c.height) { const w2 = even(w), h2 = even(h); this.g.drawImage(w2 === c.width ? c : fit(c, w2, h2), even(x), even(y), w2, h2); }
  }
  return { paint, red, cells: (g) => new Cells(g), on: true };
})();
