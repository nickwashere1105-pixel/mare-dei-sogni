// Mare dei Sogni: the awakened C of the Phoenix, Fire Storm (Nick picked "Fire hurricane"): the whole island turns into one spinning storm of fire with a
// blazing column in its eye, draws in and bursts over everything. Loaded before fruit-tori.js, which casts it
'use strict';
(() => {
  const { sin, cos, round, min, max, floor, ceil, hypot, sqrt, atan2, abs, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); }, ease = (v) => 1 - (1 - clamp(v, 0, 1)) ** 3;
  // t counts from the moment it breaks loose · hold = until it bursts · ticks = when the turning fire bites, share = of the damage each time (the burst takes the rest)
  const STORM = { wu: 1.3, act: 3.4, rec: .6, reach: 1200, away: 330, hold: 3, gone: 1.8, view: 2.5, ticks: [.8, 1.35, 1.9, 2.45], share: .1 };
  const LIVE = [], PULLS = [];
  const dawnOf = (W) => { const P = W.place(); return P && P.id === 'dawn' ? P : null; };

  // ---------- the fire itself: painted as it goes, on the game's own pixels ----------
  let NOISE = null;
  function noise() {
    if (NOISE) return NOISE; NOISE = new Float32Array(65536);
    for (const [cell, amp] of [[32, .5], [16, .27], [8, .15], [4, .08]]) { const n = 256 / cell, at = (i, j) => rnd(((i % n) * 61 + (j % n)) * 1.7 + cell * 3.3);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = floor(x / cell), j = floor(y / cell), u = x / cell - i, v = y / cell - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); NOISE[y * 256 + x] += amp * ((at(i, j) * (1 - su) + at(i + 1, j) * su) * (1 - sv) + (at(i, j + 1) * (1 - su) + at(i + 1, j + 1) * su) * sv); } }
    return NOISE;
  }
  // heat to colour: thin blue at the tips, blue, pale blue, gold, white at the hottest
  const STOPS = [[0, 20, 50, 130, 0], [.1, 20, 50, 130, 0], [.18, 24, 62, 160, .5], [.3, 34, 100, 200, .8], [.44, 52, 150, 224, .93], [.57, 120, 206, 240, 1], [.68, 206, 238, 232, 1], [.77, 250, 222, 120, 1], [.88, 255, 186, 70, 1], [.97, 255, 236, 180, 1], [1.2, 255, 255, 238, 1]];
  let LUT = null;
  function lut() {
    if (LUT) return LUT; LUT = new Uint32Array(256);
    for (let i = 0; i < 256; i++) { const v = i / 255 * 1.2; let k = 1; while (STOPS[k][0] < v && k < STOPS.length - 1) k++; const a = STOPS[k - 1], b = STOPS[k], u = clamp((v - a[0]) / (b[0] - a[0] || 1), 0, 1), c = (j) => a[j] + (b[j] - a[j]) * u, q = (j) => min(255, round(c(j) / 12) * 12);
      LUT[i] = ((round(c(4) * 8) / 8 * 255 << 24) | (q(3) << 16) | (q(2) << 8) | q(1)) >>> 0; }
    return LUT;
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => ((v + .5) / 16 - .5) * .06);
  const sheet = () => ({ c: typeof document === 'object' ? document.createElement('canvas') : {}, img: null, pix: null });
  const GROUND = sheet(), COLUMN = sheet();
  // a sheet over the world box (x0, y0)-(x1, y1), one of its pixels = cell world pixels; heat(wx, wy) says how hot each is
  // tick = which twentyfourth of a second is shown: the fire is painted afresh only when that or the view changes
  function paint(ctx, S, x0, y0, x1, y1, cell, heat, tick, alpha = 1) {
    const i0 = floor(x0 / cell), j0 = floor(y0 / cell), w = ceil(x1 / cell) - i0, h = ceil(y1 / cell) - j0; if (w < 1 || h < 1 || w > 2000 || h > 2000) return;
    if (!S.img || S.c.width !== w || S.c.height !== h) { S.c.width = w; S.c.height = h; S.img = S.c.getContext('2d').createImageData(w, h); S.pix = new Uint32Array(S.img.data.buffer); }
    const L = lut(), pix = S.pix, key = `${tick}.${i0}.${j0}.${w}.${h}`;
    if (S.key !== key) { S.key = key; for (let j = 0, n = 0; j < h; j++) { const wy = (j + j0) * cell, row = ((j + j0) & 3) * 4; for (let i = 0; i < w; i++, n++) { const v = heat((i + i0) * cell, wy); pix[n] = v <= .09 ? 0 : L[min(255, max(0, round((v + BAYER[row + ((i + i0) & 3)]) / 1.2 * 255)))]; } }
    S.c.getContext('2d').putImageData(S.img, 0, 0); }
    const sm = ctx.imageSmoothingEnabled, a = ctx.globalAlpha; ctx.imageSmoothingEnabled = false; ctx.globalAlpha = a * alpha; ctx.drawImage(S.c, i0 * cell, j0 * cell, w * cell, h * cell); ctx.globalAlpha = a; ctx.imageSmoothingEnabled = sm;
  }
  const at = (N, x, y) => N[((y & 255) << 8) | (x & 255)];
  let POLAR = { key: '' };
  function polar(f, V, cell, RX, RY) {
    const i0 = floor(V.x / cell), j0 = floor(V.y / cell), w = ceil((V.x + V.w) / cell) - i0, h = ceil((V.y + V.h) / cell) - j0, key = `${i0}.${j0}.${w}.${h}.${cell}.${f.x}.${f.y}.${RX}`;
    if (POLAR.key === key) return POLAR; const n = max(0, w * h), q = new Float32Array(n), a = new Float32Array(n);
    for (let j = 0, k = 0; j < h; j++) { const dy = ((j + j0) * cell - f.y) / RY; for (let i = 0; i < w; i++, k++) { const dx = ((i + i0) * cell - f.x) / RX; q[k] = sqrt(dx * dx + dy * dy); a[k] = atan2(dy, dx); } }
    return (POLAR = { key, q, a, i0, j0, w, cell });
  }
  // the hurricane lying over the island: seven arms turning about the eye. u = seconds past the burst (< 0 before it)
  function ground(ctx, W, f) {
    const N = noise(), V = W.view(), t = f.t, u = t - STORM.hold, big = f.big, RX = 720 * big, RY = 410 * big;
    const grow = ease(t / .9) * 1.12, draw = clamp((t - STORM.hold + .45) / .45, 0, 1), pull = u < 0 ? 1 + 1.3 * draw * draw : 1 / (1 + 1.6 * ease(u / 1.2));
    const hole = u > 0 ? 2.2 * ease((u - .12) / 1.3) : 0, ball = u > 0 && u < 1.1 ? .25 + 2.1 * ease(u / 1.1) : 0, inside = max(0, u - .22) * 2.3, spin = t * 2.3 + draw * draw * 3, T = t * 60;   // inside: the burst opens into a ring of fire
    const cell = max(2, round(V.w / 480 * 2) / 2), P = polar(f, V, cell, RX, RY);
    const heat = (wx, wy) => {
      const k = (round(wy / cell) - P.j0) * P.w + round(wx / cell) - P.i0, q0 = P.q[k]; if (q0 > 1.6 && !ball && u < 0) return 0;
      const a0 = P.a[k], ax = a0 * 40.744, q = q0 * pull + (at(N, ax * 2 + T * .4, q0 * 190 - T) - .5) * .17, a = a0 + (at(N, ax * 3 + 90, q0 * 140 - T * .7) - .5) * .62;
      let s = (a - q * 3.4 - spin) * 1.1141; s -= floor(s); const arm = 1 - abs(s - .5) * 2;
      let v = max(0, (arm - .34) / .66) * clamp((grow - q) / .22, 0, 1) * (1.08 - q * .3);
      const eye = max(0, 1 - q / (.26 + .08 * draw)); if (eye > 0) v = max(v, eye * (1.1 + .5 * eye) * clamp(t * 3, 0, 1));
      const n = at(N, ax * 4 + T * 1.3, q0 * 420 - T * 2.6); v *= .42 + 1.16 * n;
      if (hole) v *= clamp((q0 + (n - .5) * .5 - hole) / .2, 0, 1);
      if (ball) v = max(v, clamp((ball - q0 + (n - .5) * .9) * 2.2, 0, 1) * clamp((q0 - inside + (n - .5) * 1.1) * 2, 0, 1) * (.3 + 1.05 * n + .35 * clamp(1 - (ball - q0) * 1.6, 0, 1)) * clamp((1.1 - u) / .4, 0, 1));
      return v;
    };
    paint(ctx, GROUND, V.x, V.y, V.x + V.w, V.y + V.h, cell, heat, floor(f.t * 24), u > 0 ? 1 - clamp((u - .9) / .8, 0, 1) : .96);
  }
  // the column of fire standing in the eye
  function column(ctx, W, f) {
    const N = noise(), t = f.t, u = t - STORM.hold; if (t < .25 || u > .25) return;
    const V = W.view(), big = f.big, high = 520 * big * ease((t - .25) / .8), T = t * 520, thin = u > 0 ? 1 - u / .25 : 1;
    const heat = (wx, wy) => {
      const h = (f.y - wy) / max(1, high); if (h < -.06 || h > 1.15) return 0;
      const wide = (95 * (1 - clamp(h, 0, 1)) ** 3 + 46 - 22 * clamp((h - .7) / .3, 0, 1)) * big * thin;
      const bend = sin(h * 7 - t * 7) * 24 * big * h + (at(N, wx * .5 / big, (wy + T * .5) * .42 / big) - .5) * (36 + 120 * h) * big;
      const d = abs(wx - f.x - bend) / max(1, wide); if (d > 1.5) return 0;
      const streak = at(N, (wx - f.x) * 1.5 / big + sin(h * 9 - t * 9) * 20, (wy + T) * .55 / big), twist = .14 * sin((wx - f.x) / (wide + 1) * 2.4 + h * 17 - t * 13);
      return clamp(1.3 - d, 0, 1) * (.45 + 1.1 * streak + twist) * clamp((1.12 - h) * 3, 0, 1) * clamp((h + .06) * 9, 0, 1);
    };
    paint(ctx, COLUMN, f.x - 220 * big, f.y - high * 1.15, f.x + 220 * big, f.y + 36 * big, max(2, round(V.w / 480 * 2) / 2), heat, floor(f.t * 24));
  }

  // ---------- its name, as on a Mega card (Nick): "faia sutomu" (Fire Storm), slammed on letter by letter ----------
  const TITLE = { from: .7, gap: .055, out: 2.45, gone: .25, cw: 132, ch: 150, step: 86, rise: 9, n: 8, art: typeof Image === 'function' ? new Image() : {} };
  TITLE.art.src = 'fx/tori-storm-name.png';
  const BUF = typeof document === 'object' ? [document.createElement('canvas'), document.createElement('canvas')] : [{}, {}];
  function title(ctx, W, f) {
    const a = f.t - TITLE.from; if (a < 0 || f.t > TITLE.out + TITLE.gone || !TITLE.art.complete || !TITLE.art.width) return;
    const [buf, one] = BUF, V = W.view(), GW = ceil(V.w / 2), GH = ceil(V.h / 2); if (buf.width !== GW || buf.height !== GH) { buf.width = GW; buf.height = GH; }
    const g = buf.getContext('2d'), out = max(0, (f.t - TITLE.out) / TITLE.gone), fade = 1 - out, m = GW / 800, big = .98, cx = GW / 2, cy = GH * .8, beat = floor(a * 24), R = hypot(GW, GH);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    const tri = (col, A, B, C) => { g.fillStyle = col; g.beginPath(); g.moveTo(A[0], A[1]); g.lineTo(B[0], B[1]); g.lineTo(C[0], C[1]); g.fill(); };
    g.globalAlpha = max(0, (.34 - min(.2, a * .3)) * fade); // rays wheeling out from behind the name
    for (let i = 0; i < 22; i++) { const q = i * .2856 + a * .45, half = .035 + rnd(i * 2.3) * .05; tri(['#fff2c0', '#4d9ac2', '#0d2038', '#f0a838'][i % 4], [cx, cy], [cx + cos(q - half) * R, cy + sin(q - half) * R], [cx + cos(q + half) * R, cy + sin(q + half) * R]); }
    g.globalAlpha = .75 * fade; // speed lines rushing in from the edges, new every beat
    for (let i = 0; i < 40; i++) { const q = rnd(i * 9.7 + beat) * 6.283, r0 = (.32 + rnd(i * 3.1 + beat) * .14) * GW, w = .005 + rnd(i + beat * 2.2) * .007; tri(i % 3 ? '#06182e' : '#ffe9a8', [cx + cos(q) * r0, cy + sin(q) * r0 * .7], [cx + cos(q - w) * R, cy + sin(q - w) * R], [cx + cos(q + w) * R, cy + sin(q + w) * R]); }
    g.globalAlpha = 1;
    const { cw, ch, step, rise, n } = TITLE, L = one.getContext('2d'); if (one.width !== cw || one.height !== ch) { one.width = cw; one.height = ch; }
    for (let i = 0; i < n; i++) {
      const d = a - i * TITLE.gap; if (d < 0) continue;
      const k = min(1, d / .11), size = (1 + (1 - k) * (1 - k) * 2.2) * m * big, jolt = d < .34 ? (.34 - d) * 30 : 1;
      const x = cx + (i - (n - 1) / 2) * step * big * m + round((rnd(beat * 7 + i) - .5) * jolt) * m, y = cy - (i - (n - 1) / 2) * rise * big * m + round((rnd(beat * 11 + i) - .5) * jolt) * m + sin(a * 7 - i * .8) * 3 * m;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, cw, ch); L.drawImage(TITLE.art, i * cw, 0, cw, ch, 0, 0, cw, ch); L.globalCompositeOperation = 'source-atop';
      const sweep = ((a * 1.5) % 1) * 1500 - 200 - i * step; L.fillStyle = 'rgba(255,255,255,.75)'; for (let yy = 0; yy < ch; yy++) { L.fillRect(round(sweep - yy * .6), yy, 16, 1); L.fillRect(round(sweep - yy * .6) + 24, yy, 5, 1); }
      if (d >= .11 && d < .2) { L.fillStyle = '#ffffff'; L.fillRect(0, 0, cw, ch); }
      if (out) { g.globalAlpha = fade; g.drawImage(one, round(x - cw * size / 2), round(y - ch * size / 2 - 90 * out * out * m), round(cw * size), round(ch * size)); g.globalAlpha = 1; }
      else g.drawImage(one, round(x - cw * size / 2), round(y - ch * size / 2), round(cw * size), round(ch * size));
    }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(buf, V.x, V.y, GW * 2, GH * 2); ctx.restore();
  }

  // ---------- what it does ----------
  const heard = (f, W) => hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1200;
  // everybody's machine is told of the cast; only the owner's strikes with it
  function cast(mv, c, mine, W) {
    const P = dawnOf(W), L = window.PLACES, x = P ? P.w * L.TS / 2 : c.x + cos(c.a) * 80, y = P ? P.h * L.TS / 2 : c.y + sin(c.a) * 80;
    const f = { x, y, x0: c.x, y0: c.y, big: P ? 1 : .55, t: 0, mine }; LIVE.push(f);
    if (heard(f, W)) { W.shake(12); W.noise(3.2, .2, 220); W.noise(3, .1, 1400); W.tone(48, 3.2, 'sine', .24, 30); W.tone(110, 3, 'sawtooth', .07, 300); }
    if (mine) PULLS.push({ x, y, x0: c.x, y0: c.y, dawn: !!P, t: 0, n: 0, m: { ...mv } });
  }
  function world(W, dt) {
    for (let i = PULLS.length - 1; i >= 0; i--) {
      const f = PULLS[i]; f.t += dt; const boom = f.t >= STORM.hold, due = boom || f.t >= STORM.ticks[f.n];
      if (!due) continue;
      const share = boom ? 1 - STORM.share * STORM.ticks.length : STORM.share;
      for (const e of W.targets()) {
        if (hypot(e.x - f.x0, e.y - f.y0) - e.r > (f.dawn ? STORM.reach : STORM.away) || !(f.dawn || W.clear(f.x0, f.y0, e.x, e.y))) continue;
        W.damage(e, { ...f.m, m: share, stag: boom ? f.m.stag : 0, knock: boom ? 110 : .1, uid: {}, zs: boom ? 2 : 1 }, atan2(e.y - f.y, e.x - f.x));
      }
      if (boom) PULLS.splice(i, 1); else f.n++;
    }
    for (let i = LIVE.length - 1; i >= 0; i--) {
      const f = LIVE[i], was = f.t; f.t += dt; const near = heard(f, W);
      if (near && f.t < STORM.hold) W.shake(f.t > STORM.hold - .45 ? 5 + round((f.t - STORM.hold + .45) * 30) : 4);
      for (const k of STORM.ticks) if (near && was < k && f.t >= k) { W.noise(.45, .16, 700); W.tone(70, .4, 'sine', .14, -20); }
      if (near && was < STORM.hold && f.t >= STORM.hold) { W.noise(2.2, .42, 80); W.noise(1.1, .3, 900); W.noise(.6, .26, 3600); W.tone(32, 2, 'sine', .4, -12); W.tone(880, 1.2, 'triangle', .1, 660); W.shake(34); if (f.mine) W.freeze(.22); }
      if (f.t > STORM.hold + STORM.gone) LIVE.splice(i, 1);
    }
  }
  const veil = (g, W) => { const V = W.view(); g.fillRect(V.x - 40, V.y - 40, V.w + 80, V.h + 80); };
  function under(g, now, W) {
    for (const f of LIVE) {
      if (!heard(f, W)) continue;
      const was = g.globalAlpha; g.globalAlpha = was * .55 * clamp(f.t / .5, 0, 1) * (1 - clamp((f.t - STORM.hold - .6) / .9, 0, 1)); g.fillStyle = '#041233'; veil(g, W); g.globalAlpha = was;
      if (f.t < STORM.hold) ground(g, W, f);
    }
  }
  function things(add, g, now, W) { for (const f of LIVE) if (heard(f, W)) add(f.y - 6, () => column(g, W, f)); }
  // embers carried round with it, the burst over everything, and the name
  function over(g, now, W) {
    for (const f of LIVE) {
      if (!heard(f, W)) continue;
      const u = f.t - STORM.hold, big = f.big, was = g.globalAlpha;
      if (u >= 0) ground(g, W, f);
      for (let i = 0; i < 260; i++) {
        const v = (f.t * (.35 + .5 * rnd(i)) + rnd(i + 3)) % 1, a = rnd(i + 7) * PI * 2 + f.t * (1.2 + rnd(i + 2)) + v * 1.5, flung = u > 0 ? 1 + 1.7 * ease(u / 1.1) : 1, q = (.08 + .98 * rnd(i + 11)) * flung * ease(f.t / .9);
        const x = f.x + cos(a) * q * 720 * big, y = f.y + sin(a) * q * 410 * big - v * (70 + 170 * rnd(i + 5)) * big, k = sin(v * PI) * (u > 0 ? 1 - clamp((u - .7) / 1, 0, 1) : 1);
        if (k <= .05) continue; g.globalAlpha = was * k; g.fillStyle = ['#fff6d0', '#ffc850', '#9bdcf4', '#4d9ae0'][i % 4]; const s = i % 9 ? 4 : 6; g.fillRect(round((x) / 2) * 2, round(y / 2) * 2, s, s); g.globalAlpha = was * k * .5; g.fillRect(round((x - sin(a) * -8) / 2) * 2, round((y + 6) / 2) * 2, s - 2, s);
      }
      g.globalAlpha = was;
      if (u >= 0 && u < .08) { g.globalAlpha = was * (u < .02 ? .9 : .9 * (1 - (u - .02) / .06)); g.fillStyle = '#f4fbff'; veil(g, W); g.globalAlpha = was; }
      if (u > 0) for (const [late, col, th] of [[0, '#ffffff', 14], [.12, '#ffd86a', 10], [.3, '#4d9ac2', 8]]) { const v = (u - late) / .9; if (v <= 0 || v >= 1) continue; const r = 40 + 1100 * big * (1 - (1 - v) ** 2); g.strokeStyle = col; g.lineWidth = max(2, th * (1 - v)); g.globalAlpha = was * (1 - v); g.beginPath(); g.ellipse(f.x, f.y, r, r * .57, 0, 0, PI * 2); g.stroke(); g.globalAlpha = was; }
      title(g, W, f);
    }
  }
  // all of the island in view
  function zoom(Z, W) {
    const me = W.player; let v = 0; const soft = (k) => k * k * (3 - 2 * k);
    if (me.state === 'attack' && me.move && me.move.clip === 'cast:toristorm' && me.t < me.move.wu) v = soft(clamp(me.t / me.move.wu, 0, 1));
    for (const f of LIVE) if (heard(f, W)) v = max(v, soft(1 - clamp((f.t - STORM.hold - .9) / .7, 0, 1)));
    if (v > 0) Z.v = max(Z.v, round((1 + (STORM.view - 1) * v) * 32) / 32);
  }
  const clear = () => { LIVE.length = 0; PULLS.length = 0; };
  window.TORISTORM = { STORM, LIVE, cast, world, under, things, over, zoom, clear };
})();
