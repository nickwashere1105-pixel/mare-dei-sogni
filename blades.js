// Mare dei Sogni: the other canon blades (not Zoro's set and not Yoru, which are in swords.js).
// Each one is written here whole: the item, its two moves (F, Y), the body, what strikes and what is seen.
'use strict';
(() => {
  const { sin, cos, sign, round, min, max, floor, hypot, atan2, abs, sqrt, PI } = Math, TAU = PI * 2;
  const { poly, blade, stroke, ramp, out, rnd, HIP } = SWORDS.pix;
  // how far a lunge or a blast gets: up to the first wall (a lunge also stops at things that stand)
  function split(W, x, y, a, far) { let d = 0; while (d < far) { const n = min(far, d + 6); if (!W.clear(x, y, x + cos(a) * n, y + sin(a) * n)) break; d = n; } return d; }
  function reach(W, x, y, a, far) { let d = 0; while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; } return d; }
  const sword = (id, name, kind, dmg, weight, scale, rarity, desc, f, y) => ({ id, name, cat: 'weapon', base: kind, kind, cls: 'Sword', dmg, speed: 'Fast', stam: 19, weight, scale, rarity, desc, upgrade: 0, skill: { name: f }, skill2: y });

  // ================= Ace, the sword of Gol D. Roger =================
  ITEMS.add([sword('ace', 'Ace', 'cutlass', 158, 4.8, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'One of the 12 Supreme Grade swords. The King of the Pirates swung it, and the air around it still remembers.', 'King\'s Verdict', 'Sovereign\'s Ruin')]);

  // Haki: black lightning with a red edge
  const H = { ink: '#0c0206', deep: '#5a0416', red: '#e8142e', hot: '#ff6a5a', white: '#fff4ee' };
  // A rule of Nick's: an effect is ONE connected shape, clean. Nothing loose flying beside it, nothing stuck on.
  // the colours of Haki, laid one inside the other: every layer is the same silhouette drawn in towards one point
  function layered(g, P, fx, fy) {
    const inside = (k) => P.map(([x, y]) => [fx + (x - fx) * k, fy + (y - fy) * k]);
    poly(g, P, H.red, H.ink); poly(g, inside(.74), H.ink, null);
  }
  // a serrated edge from a to b, bowed through c: the lightning is in the outline itself, not beside it
  const edge = (a, c, b, n, amp, seed) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t, x = u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], y = u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], L = hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = i && i < n ? (i % 2 ? 1 : -.35) * amp * (.5 + rnd(seed + i)) * sin(PI * t) : 0; return [x - (b[1] - a[1]) / L * k, y + (b[0] - a[0]) / L * k];
  });
  // points along a bowed line a-c-b, and the ribbon round them, w(t) wide
  const bow = (a, c, b, t) => { const u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; };
  function ribbon(a, c, b, w, upto = 1, n = 22) {
    const A = [], B = [];
    for (let i = 0; i <= n; i++) { const t = upto * i / n, [x, y] = bow(a, c, b, t), [px, py] = bow(a, c, b, max(0, t - .02)), [qx, qy] = bow(a, c, b, min(1, t + .02)), L = hypot(qx - px, qy - py) || 1, h = w(t) / 2, nx = -(qy - py) / L * h, ny = (qx - px) / L * h; A.push([x + nx, y + ny]); B.push([x - nx, y - ny]); }
    return [...A, ...B.reverse()];
  }
  // a stroke of lightning from a to b, w thick at its root and fine at its end, with a fork: always rooted inside a shape
  function zig(a, b, w, seed, n = 5) {
    const L = hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
    const P = Array.from({ length: n + 1 }, (_, i) => { const k = i && i < n ? (i % 2 ? 1 : -1) * L * (.05 + .07 * rnd(seed + i)) : 0; return [a[0] + (b[0] - a[0]) * i / n + nx * k, a[1] + (b[1] - a[1]) * i / n + ny * k]; });
    return { P, w };
  }
  function fork(a, b, w, seed) {
    const main = zig(a, b, w, seed), m = main.P[2], side = rnd(seed + 9) < .5 ? -1 : 1, dx = b[0] - a[0], dy = b[1] - a[1];
    return w < 14 ? [main] : [main, zig(m, [m[0] + dx * .34 - dy * .3 * side, m[1] + dy * .34 + dx * .3 * side], w * .6, seed + 21, 3)];
  }
  // shapes and lightning painted as ONE body: all the dark rims first, then each colour over all of it, so no line shows where they meet
  function body(g, shapes, bolts = []) {
    const lines = (col, thick, min = 0) => { for (const { P, w } of bolts) for (let i = 0; i + 1 < P.length; i++) { const at = w * (1 - i / P.length); if (at >= min) stroke(g, [P[i], P[i + 1]], thick(at), col); } };
    lines(H.ink, (w) => w + 4);
    for (const p of shapes) if (p.red) poly(g, p.red, H.red, H.ink);
    lines(H.red, (w) => w);
    for (const p of shapes) if (p.red) poly(g, p.red, H.red, null);
    lines(H.ink, (w) => w * .58, 5);
    for (const p of shapes) if (p.ink) poly(g, p.ink, H.ink, null);
    for (const p of shapes) if (p.white) poly(g, p.white, H.white, null);
  }
  // an ember: one square of pixels, white when it is born, then red, smaller as it dies (k = 0..1 of its life)
  function ember(g, x, y, size, k) {
    const z = (size * (1 - k * k)) / 2; if (k < 0 || k >= 1 || z < .8) return;
    poly(g, [[x - z, y - z], [x + z, y - z], [x + z, y + z], [x - z, y + z]], k < .09 ? H.white : k < .7 ? H.red : H.deep, z > 2 ? H.ink : null);
  }
  const tint = (g, e, col, a) => { if (a <= .01 || !e.cam) return; const was = g.globalAlpha; g.globalAlpha = was * a; g.fillStyle = col; g.fillRect(e.cam[0] - 60, e.cam[1] - 60, 1500, 900); g.globalAlpha = was; };

  const ACE = {
    // the blade drawn slowly back, one step, one diagonal cut: a red-black crescent goes through whoever stands there
    ace1: { name: 'King\'s Verdict', tone: [40, 90], m: 3.6, wu: .86, act: .14, rec: .66, stam: 44, stag: 110, knock: 230, cd: 12, step: 62, range: 190, speed: 640, half: 52, ahead: 140 },
    // held upright in silence, then brought down: the blade touches nobody, the will does. hush = no sound while it is raised
    ace2: { name: 'Sovereign\'s Ruin', tone: [30, 0], hush: true, m: 4.6, wu: 1.05, act: .14, rec: .85, stam: 54, stag: 160, knock: 90, fling: 430, cd: 22, radius: 100, seek: 240, short: 130, press: .2, ahead: 130 },
  };
  // where the weight comes down: on the nearest enemy in front, or on the floor ahead. Every screen works it out alike
  function mark(W, x, y, a) {
    const M = ACE.ace2; let best = null, near = M.seek;
    for (const n of W.enemies()) { if (n.alive === false) continue; const d = hypot(n.x - x, n.y - y), off = abs(atan2(sin(atan2(n.y - y, n.x - x) - a), cos(atan2(n.y - y, n.x - x) - a))); if (d < near && off < .7 && W.clear(x, y, n.x, n.y)) { near = d; best = n; } }
    if (best) return [best.x, best.y];
    const d = split(W, x, y, a, M.short); return [x + cos(a) * d, y + sin(a) * d];
  }

  // ---------- what harms, on the owner's machine ----------
  ACE.ace1.tick = (p, mv, dt, W) => {
    const M = ACE.ace1;
    // the step: sudden, just as the blade comes through
    if (!mv.go && p.t >= mv.wu - .1) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.step), t: 0 };
    const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / .14); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .1); }
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1; SWORDS.fly(p, mv);
  };
  ACE.ace2.tick = (p, mv, dt, W) => {
    const M = ACE.ace2;
    // nothing drifts while it is raised: what is in the air hangs where it is
    if (p.t < mv.wu) { for (const o of W.particles || []) { o.vx = 0; o.vy = -120 * dt; o.t = max(0, o.t - dt); } return; }
    if (mv.loosed) return; mv.loosed = 1;
    const [x, y] = mark(W, p.x, p.y, p.face);
    SWORDS.after(M.press, (W2) => {
      let n = 0;
      // the small ones are thrown off their feet, the great ones only rocked
      for (const e of W2.targets()) if (hypot(e.x - x, e.y - y) < M.radius + (e.r || 8)) { W2.damage(e, { ...mv, type: 'skill', knock: !e.def || e.def.weak ? M.fling : M.knock }, atan2(e.y - y, e.x - x)); n++; }
      if (n) { W2.freeze(.2); W2.shake(16); }
    });
  };
  // ---------- what everybody hears, and what is put on the screen ----------
  ACE.ace1.see = (W, q, S) => {
    const M = ACE.ace1, a = S.a, x = q.x + cos(a) * 30, y = q.y + sin(a) * 20, d = split(W, x, y, a, M.range), far = d / M.speed;
    if (S.near) { W.tone(46, 1, 'sawtooth', .22, -24); W.noise(.7, .3, 380); W.noise(.3, .3, 3600); W.tone(1000, .35, 'sawtooth', .09, -860); W.shake(8); W.later(.5, () => W.noise(.9, .07, 5200)); }
    return { ...S, k: 'ace1', x, y, d, far, dur: far + 1.15 };
  };
  ACE.ace2.see = (W, q, S) => {
    const [x, y] = mark(W, q.x, q.y, S.a);
    if (S.near) { W.tone(26, .25, 'sine', .2, -8); W.later(ACE.ace2.press, () => { W.tone(34, 1.4, 'sawtooth', .26, -14); W.noise(1.2, .32, 220); W.noise(.3, .3, 3800); W.tone(90, .9, 'square', .16, -55); W.shake(10); }); W.later(.5, () => { W.noise(.8, .2, 700); W.shake(5); }); }
    return { ...S, k: 'ace2', x, y, dur: 1.55 };
  };

  SWORDS.add({
    moves: ACE, by: { ace: ['ace1', 'ace2'] },
    casts: {
      ace1: [[0, {}], [.3, { r: [-2, 6], ang: 165, l: [-2, 7], lean: -1, crouch: 3, wide: 6 }], [.75, { r: [-6, 1], ang: 205, l: [1, 4], lean: -5, crouch: 5, wide: 8 }], [1, { r: [-8, -5], ang: 232, l: [3, 3], lean: -7, crouch: 6, wide: 9 }], [1.2, { r: [12, 6], ang: 34, l: [-8, 4], lean: 12, crouch: 6, wide: 13 }], [2.3, { r: [11, 8], ang: 46, l: [-7, 4], lean: 9, crouch: 5, wide: 12 }], [3, {}]],
      ace2: [[0, {}], [.4, { r: [4, -6], ang: -90, l: [2, -5], crouch: 2, wide: 6 }], [.65, { r: [2, -11], ang: -90, l: [0, -10], lean: -1, wide: 6 }], [1, { r: [2, -11], ang: -90, l: [0, -10], lean: -1, wide: 6 }], [1.15, { r: [12, 7], ang: 46, l: [9, 6], lean: 11, crouch: 8, wide: 12 }], [2.45, { r: [11, 9], ang: 56, l: [8, 8], lean: 10, crouch: 8, wide: 12 }], [3, {}]],
    },
    // ---------- the pictures: each one whole ----------
    draw: {
      // the Haki climbs the drawn blade: one jagged flame of it, from the hand to past the point
      ace1charge: {
        dim: (e) => .25 * ramp(e.t, 0, ACE.ace1.wu * .8),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace1.wu), c = cos(q.face), s = sin(q.face), h = [q.x - c * 4, q.y - HIP - s * 3], f = floor(now / 90), grow = out(ramp(u, .1, .9));
          if (grow < .15) return;
          const tip = [h[0] - c * 52 * grow, h[1] - s * 30 * grow - 38 * grow], mx = (h[0] + tip[0]) / 2, my = (h[1] + tip[1]) / 2, w = 15 * grow, nx = -(tip[1] - h[1]), ny = tip[0] - h[0], L = hypot(nx, ny) || 1;
          body(g, [], Array.from({ length: 1 + floor(2 * u) }, (_, i) => { const k = .2 + .8 * rnd(i + 3), from = [h[0] + (tip[0] - h[0]) * k, h[1] + (tip[1] - h[1]) * k], a = rnd(i * 7 + f * 3) * TAU, r = (14 + 34 * rnd(i + f)) * grow; return fork(from, [from[0] + cos(a) * r, from[1] + sin(a) * r], 5 + 3 * u, i * 13 + f); }).flat());
          layered(g, [...edge(h, [mx + nx / L * w, my + ny / L * w], tip, 8, 5 * grow, f), ...edge(tip, [mx - nx / L * w, my - ny / L * w], h, 8, 5 * grow, f + 40).slice(1, -1)], mx, my);
          for (let i = 0; i < 9; i++) { const k = (rnd(i + 60) + e.t * 1.4) % 1, m = rnd(i + 61); ember(g, h[0] + (tip[0] - h[0]) * m + (rnd(i + 62) - .5) * 22, h[1] + (tip[1] - h[1]) * m - 30 * k, 6 * grow, k); }
          blade(g, h[0], h[1], h[0] + (tip[0] - h[0]) * .8, h[1] + (tip[1] - h[1]) * .8, 3 + 2 * u, H.white, null, null);
        },
      },
      // the verdict: one slender crescent, alive with its own lightning; where it dies, that lightning hangs in the air
      ace1: {
        dim(e) { return .3 * (1 - ramp(e.t, e.far + .55, e.far + 1.05)); },
        flash(e) { return .08 * (1 - ramp(e.t, 0, .07)); },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .22), tilt = (c < 0 ? -1 : 1) * .55, f = floor(now / 70);
          tint(g, e, '#3a0008', .22 * (1 - ramp(e.t, .14, .46)));
          const R = (56 + 50 * out(ramp(e.t, 0, .14))) * (1 + die * .12), ct = cos(tilt), st = sin(tilt), turn = (u, v) => { const px = c * u - s * v, py = s * u + c * v; return [x + px * ct - py * st, hy + px * st + py * ct]; };
          const arc = (b, back) => turn(cos(b) * R * .5 - back * cos(b / 1.45 * PI / 2), sin(b) * R), span = Array.from({ length: 29 }, (_, i) => (i / 28 * 2 - 1) * 1.45);
          if (die < 1) {
            const thin = 1 - die, moon = (wide, in0 = 0) => [...span.map((b) => arc(b, in0)), ...span.slice().reverse().map((b) => arc(b, in0 + wide))];
            // lightning tearing off its back and its two points
            const bolts = [];
            for (let i = 0; i < 4; i++) { const b = (i / 3 * 2 - 1), from = arc(b, 14 * thin), far = (18 + 34 * rnd(i * 5 + f * 3)) * thin, to = turn(cos(b) * R * .5 - far * (1 + .3 * rnd(i + f)), sin(b) * R + sin(b) * far * .7 + (rnd(i + f * 7) - .5) * 34); bolts.push(...fork(from, to, (i % 3 === 1 ? 8 : 5) * thin, i * 31 + f * 11)); }
            for (const side of [-1, 1]) bolts.push(...fork(arc(side * 1.36, 4), turn(cos(1.45) * R * .5 - 38 * thin, side * R * 1.15), 6 * thin, f * 13 + side));
            const was = g.globalAlpha; g.globalAlpha = was * (1 - die * die);
            body(g, [{ red: moon(17 * thin), ink: moon(9 * thin, 4 * thin) }], bolts);
            stroke(g, span.slice(2, 27).map((b) => arc(b, 2)), 3, H.white);
            g.globalAlpha = was;
          }
          // embers shed all along the way the cut has flown: they drift back, rise and go out
          for (let i = 0; i < 28; i++) {
            const along = e.d * rnd(i + 700), age = e.t - along / M.speed; if (age < 0) continue;
            const k = age / (.35 + .5 * rnd(i + 701)), off = (rnd(i + 702) - .5) * 2, slide = 1 - (1 - min(1, k)) ** 2;
            ember(g, e.x + c * (along - 26 * slide) - s * off * (30 + 100 * (1 - abs(off) * .4)) * (.6 + .5 * slide), y + s * (along - 26 * slide) + c * off * (30 + 100 * (1 - abs(off) * .4)) * (.6 + .5 * slide) - 26 * slide, 4, k);
          }
          // what stays: a single great fork of black lightning in the shape of the cut, still, eaten away from both ends
          const q = e.t - e.far - .08; if (q < 0) return;
          const gnaw = floor(ramp(q, .38, .82) * 7), path = Array.from({ length: 15 }, (_, i) => arc((i / 14 * 2 - 1) * 1.4, i % 2 ? 22 : -4)), hang = [];
          for (let i = gnaw; i < 14 - gnaw; i++) hang.push({ P: [path[i], path[i + 1]], w: 7 * sin(PI * (i + .5) / 14) + 2 });
          for (let i = 2 + gnaw; i < 13 - gnaw; i += 4) { const b = (i / 14 * 2 - 1) * 1.4, r = 14 + 22 * rnd(i + 970), side = i % 4 === 1 ? 1 : -1; hang.push(...fork(path[i], turn(cos(b) * R * .5 + side * r, sin(b) * R + (rnd(i + 971) - .5) * 50), 4, i * 23)); }
          if (hang.length) body(g, [], hang);
        },
      },
      // silence: the light drains and a single spear of Haki stands up from the raised blade
      ace2charge: {
        dim: (e) => .5 * ramp(e.t, 0, ACE.ace2.wu * .45),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace2.wu), x = q.x + cos(q.face) * 2, y = q.y - HIP - 14, h = 105 * out(ramp(u, .3, .95)); if (h < 8) return;
          const w = 6 + 8 * ramp(u, .5, 1), tip = [x, y - h];
          body(g, [], Array.from({ length: floor(3 * ramp(u, .55, 1)) }, (_, i) => { const k = .15 + .75 * rnd(i + 41), side = i % 2 ? 1 : -1, from = [x, y - h * k], f = floor(now / 110), r = 24 + 40 * rnd(i * 3 + f); return fork(from, [x + side * r, from[1] - 30 * rnd(i + f) + 8], 6, i * 17 + f); }).flat());
          // embers that rose with it and then stopped dead: nothing moves in the silence
          for (let i = 0; i < 14; i++) { if (u < .15 + .55 * rnd(i + 80)) continue; ember(g, x + (rnd(i + 81) - .5) * 190, y + 34 - rnd(i + 82) * 150, 4, i % 3 ? .4 : .1); }
          layered(g, [...edge([x, y + 8], [x + w * 2, y - h * .3], tip, 8, 5, 11), ...edge(tip, [x - w * 2, y - h * .3], [x, y + 8], 8, 5, 31).slice(1, -1)], x, y - h * .35);
          blade(g, x, y + 4, x, y - h * .82, 4, H.white, null, null);
        },
      },
      // nothing touches them: the floor cracks, the Haki bursts up out of the spot itself and runs out in one ring
      ace2: {
        dim(e) { return .48 * (1 - ramp(e.t, 1.05, 1.5)); },
        flash(e) { const d = e.t - ACE.ace2.press; return d >= 0 ? .07 * (1 - ramp(d, 0, .09)) : 0; },
        // the floor under it: one disc with a torn edge, that opens into one ring and runs outwards
        ground(g, e) {
          const M = ACE.ace2, d = e.t - M.press; if (d < 0) return;
          const R = M.radius * out(ramp(d, 0, .14)) + 240 * out(ramp(d, .16, .85)), thick = 34 * (1 - ramp(d, .3, .85)), open = ramp(d, .24, .42);
          if (thick < 2) return;
          if (open <= 0) poly(g, Array.from({ length: 40 }, (_, i) => { const a = i * TAU / 40, k = i % 2 ? 1 : 1.2; return [e.x + cos(a) * R * k, e.y + sin(a) * R * .5 * k]; }), H.ink, H.red);
        },
        over(g, e, now) {
          const M = ACE.ace2, x = e.x, y = e.y, d = e.t - M.press, f = floor(now / 70);
          tint(g, e, '#2a0006', .16 * ramp(d, 0, .05) * (1 - ramp(d, .15, .5)));
          // embers: drawn in before it breaks, thrown out after, then left rising
          if (d < 0) for (let i = 0; i < 14; i++) { const k = ramp(e.t, 0, M.press), a = i * TAU / 14 + rnd(i) * .2, R = (150 + 60 * rnd(i + 90)) * (1 - k * k) + 14; ember(g, x + cos(a) * R, y + sin(a) * R * .5, 5, .3); }
          else for (let i = 0; i < 34; i++) { const k = d / (.5 + .7 * rnd(i + 91)), a = i * TAU / 34 + rnd(i + 92) * .3, far = (70 + 200 * rnd(i + 93)) * out(ramp(d, 0, .35)), up = (30 + 120 * rnd(i + 94)) * out(min(1, k)); ember(g, x + cos(a) * far, y + sin(a) * far * .5 - up, 4, k); }
          if (d < 0) {
            // the weight gathering on the spot: a small black heart with lightning crawling out of it over the floor
            const k = ramp(e.t, 0, M.press), r = 10 + 22 * k;
            body(g, [{ red: Array.from({ length: 20 }, (_, i) => { const a = i * TAU / 20, m = i % 2 ? .7 : 1.25; return [x + cos(a) * r * m, y + sin(a) * r * .5 * m]; }), ink: Array.from({ length: 16 }, (_, i) => [x + cos(i * TAU / 16) * r * .6, y + sin(i * TAU / 16) * r * .3]) }],
              Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6 + rnd(i + f) * .4, far = (50 + 70 * rnd(i + 1)) * k; return fork([x, y], [x + cos(a) * far, y + sin(a) * far * .5], 8, i * 19 + f * 5); }).flat());
            return;
          }
          const grow = out(ramp(d, 0, .13)), sink = ramp(d, .24, .68), live = 1 - ramp(d, .34, .64);
          if (d > .85) return;
          const R = M.radius * .82 * grow * (1 + .15 * sink) * (1 - ramp(d, .4, .8) * .7), h = M.radius * .66 * grow * (1 - sink);
          // its crown is torn into tongues that leap
          const dome = (k, kh) => Array.from({ length: 41 }, (_, i) => { const a = i * TAU / 40, v = sin(a), m = v < -.05 ? (i % 2 ? .86 : 1.08 + .24 * rnd(i * 3 + f * 17) * (1 - sink)) : 1; return [x + cos(a) * R * k * m, y + v * (v > 0 ? R * .3 : h * m) * kh]; }), core = 1 - ramp(d, .05, .36);
          // lightning all round it, the tallest straight up
          const bolts = [];
          for (let i = 0; i < 6; i++) {
            const up = i < 3, a = up ? -PI * (.18 + .32 * i) : PI * [.03, .5, .97][i - 3], far = ((up ? 100 : 130) + 45 * rnd(i * 5 + f)) * out(ramp(d, 0, .14)) * (1 - sink * .35);
            bolts.push(...fork([x + cos(a) * R * .5, y + sin(a) * (up ? h * .5 : R * .15)], [x + cos(a) * far, y + sin(a) * far * (up ? .95 : .42)], (i % 2 ? 7 : 9) * max(0, live), i * 29 + f * 7));
          }
          const parts = R > 12 && sink < 1 ? [{ red: dome(1, 1), ink: dome(.72, .76), white: core > .05 ? dome(.36 * core, .46 * core) : null }] : [];
          body(g, parts, bolts);
          // the ring as it runs: one clean band
          const ringR = M.radius + 190 * out(ramp(d, .16, .85)), w = 4 * (1 - ramp(d, .4, .82));
          const run = e.t >= 0 ? ramp(d, .24, .42) : 0;
          if (run > 0 && w > 1) for (const [col, t] of [[H.red, w * 2.6], [H.ink, w * 1.1]]) for (const half of [0, PI]) stroke(g, SWORDS.pix.arc(x, y, ringR, ringR * .5, 0, half, half + PI), t, col);
        },
      },
    },
  });
  // ================= Gryphon, the sword of Red-Haired Shanks =================
  // Nick's own two moves: Divine Departure (F), one compressed cut that flies, and Emperor's Presence (Y), pure Conqueror's Haki
  ITEMS.add([sword('gryphon', 'Gryphon', 'cutlass', 156, 4.6, { str: 'B', dex: 'A', tec: 'A' }, 'legendary', 'The saber of an Emperor, plain to look at and never drawn lightly. Its name is all the warning anyone gets.', 'Divine Departure', 'Emperor\'s Presence')]);

  const GRY = {
    // lowered beside the body, one short step, one level slash: the crescent does the rest
    gry1: {
      name: 'Divine Departure', tone: [44, 30], m: 4, wu: .9, act: .08, rec: .7, stam: 46, stag: 120, knock: 300, cd: 14, step: 30, range: 380, speed: 820, half: 62, ahead: 170,
      // the rumble under the preparation and the crackle that gets quicker
      prelude(W) { W.tone(34, .9, 'sine', .12, 12); for (const t of [.2, .4, .56, .68, .76, .83]) W.later(t, () => W.noise(.05, .07 + t * .08, 5200)); },
    },
    // no cut at all: the will goes out in a circle. Little damage, much weight: it is for bringing people to their knees
    gry2: {
      name: 'Emperor\'s Presence', tone: [28, 0], hush: true, m: 1.2, wu: 1.6, act: .12, rec: .9, stam: 58, stag: 200, knock: 70, cd: 26, radius: 210, speed: 520, ahead: 40,
      prelude(W) { W.later(.35, () => W.tone(26, 1.3, 'sine', .17, 10)); for (const t of [.75, .98, 1.16, 1.3, 1.42, 1.52]) W.later(t, () => W.noise(.06, .05 + t * .07, 4600)); },
    },
  };
  // how each kind of enemy bears it
  const rank = (e) => { const d = e.def || {}; return d.boss || d.chief || d.figure || d.king ? 'boss' : d.weak && (e.maxHp || d.hp) < 1000 ? 'weak' : e.kind === 'brute' || e.kind === 'tumbler' ? 'elite' : 'common'; };
  const BEAR = { weak: { k: 'gr_fell', time: 2.6 }, common: { k: 'gr_buckle', time: 2.2 }, elite: { k: 'gr_reel', time: 1.1 }, boss: { k: 'gr_awe', time: .9, king: 1 } };
  const pale = 'rgba(225,215,225,.4)', gone = (m) => m.v - m.t;
  window.FRUITKIT.status({
    // they freeze, their eyes go blank, and they go down
    gr_fell: { hold: true, boss: 1, max: 4, shape: (e, now, m) => { const t = gone(m), k = min(1, max(0, t - .3) / .28), up = max(0, 1 - m.t / .4); return { rot: (cos(e.face) > 0 ? -1 : 1) * PI / 2 * k * k * (1 - up), ...(t < .3 ? { tint: pale } : {}) }; } },
    // the knees give, and they fight to stay on their feet
    gr_buckle: { hold: true, boss: 1, max: 4, shape: (e, now, m) => { const k = min(1, gone(m) / .2) * min(1, m.t / .4); return { sy: 1 - .2 * k - .04 * k * sin(now / 90), sx: 1 + .1 * k, rot: sin(now / 75 + e.id) * .14 * k }; } },
    gr_reel: { hold: true, boss: 1, max: 4, shape: (e, now, m) => { const k = min(1, m.t / .3); return { rot: sin(now / 34 + e.id) * .09 * k, sy: 1 - .08 * k }; } },
    // a captain only shivers: never held
    gr_awe: { boss: 1, max: 2, shape: (e, now, m) => ({ rot: sin(now / 30) * .07 * min(1, m.t / .4) }) },
  });

  GRY.gry1.tick = (p, mv, dt, W) => {
    const M = GRY.gry1;
    if (!mv.go && p.t >= mv.wu - .08) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.step), t: 0 };
    const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / .1); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .1); }
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1; SWORDS.fly(p, mv);
  };
  GRY.gry2.tick = (p, mv, dt, W) => {
    const M = GRY.gry2; if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const x = p.x, y = p.y;
    // each one is reached when the wave gets there
    for (const e of W.targets()) {
      const d = hypot(e.x - x, e.y - y); if (d > M.radius + (e.r || 8)) continue;
      SWORDS.after(d / M.speed, (W2) => {
        if (p.state === 'dead' || e.alive === false) return;
        const kind = rank(e), a = atan2(e.y - y, e.x - x), near = 1 - min(1, d / M.radius), knock = { weak: 40 + 160 * near, common: 90, elite: 220, boss: 40 }[kind];
        W2.damage(e, { ...mv, type: 'skill', knock, st: { ...BEAR[kind] } }, a);
        // the weak do not get up: a moment after they drop, they are out
        if (kind === 'weak') SWORDS.after(.62, (W3) => { if (e.alive !== false) W3.damage(e, { ...mv, type: 'skill', knock: 0, stag: 0 }, a); });
      });
    }
    W.freeze(.09);
  };

  // ---------- what everybody hears, and what is put on the screen ----------
  GRY.gry1.see = (W, q, S) => {
    const M = GRY.gry1, a = S.a, x = q.x + cos(a) * 18, y = q.y + sin(a) * 12, d = split(W, x, y, a, M.range), far = d / M.speed;
    // who stands in its road, and when it gets to them
    const on = W.enemies().filter((n) => { if (n.alive === false) return false; const u = (n.x - x) * cos(a) + (n.y - y) * sin(a), v = (n.y - y) * cos(a) - (n.x - x) * sin(a); return u > -10 && u < d + 10 && abs(v) < M.half + 8; })
      .map((n) => ({ x: n.x, y: n.y, at: max(0, (n.x - x) * cos(a) + (n.y - y) * sin(a)) / M.speed }));
    if (S.near) {
      W.tone(40, 1, 'sawtooth', .24, -22); W.noise(.12, .34, 6000); W.noise(.7, .26, 420); W.tone(1500, .2, 'sawtooth', .07, -1300); W.shake(9);
      W.later(far * .5, () => W.shake(6));
      for (const o of on) W.later(o.at, () => { W.tone(52, .5, 'square', .2, -26); W.noise(.3, .28, 1400); W.shake(11); });
    }
    return { ...S, k: 'gry1', x, y, d, far, on, dur: far + 2.4 };
  };
  GRY.gry2.see = (W, q, S) => {
    const M = GRY.gry2;
    if (S.near) { W.tone(30, 1.6, 'sine', .34, -14); W.noise(.09, .4, 7000); W.noise(1.3, .3, 260); W.later(.06, () => { W.noise(.2, .26, 2400); W.tone(70, .8, 'sawtooth', .14, -46); }); W.shake(14); W.later(.25, () => W.shake(6)); }
    const weak = W.enemies().filter((n) => n.alive !== false && rank(n) === 'weak' && hypot(n.x - q.x, n.y - q.y) < M.radius).map((n) => ({ e: n, at: hypot(n.x - q.x, n.y - q.y) / M.speed }));
    return { ...S, k: 'gry2', x: q.x, y: q.y, weak, dur: 2.3 };
  };

  // ---------- shared pieces of these two ----------
  // the air itself pushed two pixels aside, row by row: what was already drawn, moved
  function warp(g, inside) {
    const m = g.getTransform(), c = g.canvas; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (const [wx, wy, ww, wh, dx] of inside) {
      const x = round((m.a * wx + m.e) / 2) * 2, y = round((m.d * wy + m.f) / 2) * 2, w = round(ww * m.a / 2) * 2, h = round(wh * m.d / 2) * 2;
      if (x < 0 || y < 0 || w < 2 || h < 2 || x + w > c.width || y + h > c.height) continue;
      g.drawImage(c, x, y, w, h, x + dx, y, w, h);
    }
    g.restore();
  }
  const E = ENERGY;
  // Haki: a black heart in a crimson body with a ragged dark fringe · the same, white-hot, for edges and lightning
  const VOID = E.palette(['#3a0410', '#8a0a1e', '#e8142e', '#5a0416', '#1c0208', '#0c0206']);
  const HOT = E.palette(['#0c0206', '#5a0416', '#c40f26', '#ff4a48', '#ffc0b0', '#fff8f4']);
  // lightning as black as the Haki: a thick body in VOID, then a thin crimson vein through the middle of it
  function lightning(g, cam, T, paths, heat = 1) {
    if (!paths.length) return; const all = paths.flat(), x0 = min(...all.map((q) => q[0])) - 24, y0 = min(...all.map((q) => q[1])) - 24, x1 = max(...all.map((q) => q[0])) + 24, y1 = max(...all.map((q) => q[1])) + 24;
    if (!E.field(cam, x0, y0, x1, y1, T)) return; for (const p of paths) E.arc(p, heat); E.paint(g, VOID);
    // the black of it, tapering along the way, and in every other one a hair of crimson light
    paths.forEach((p, n) => { for (let i = 0; i + 1 < p.length; i++) stroke(g, [p[i], p[i + 1]], max(2, p[i][2] * 1.5), H.ink); if (n % 2 === 0) stroke(g, p.slice(1, -1), 1, H.hot); });
  }
  // the shape of the flying cut: a great bow, thick in the middle, fine at its two points. u = forward, v = across
  function cres(at, R, thick, T, heat, die) {
    for (let i = 0; i <= 34; i++) {
      const q = i / 34 * 2 - 1, k = 1 - q * q, u = k * R * .36, v = q * R, r = 2.5 + thick * k ** .8, [x, y] = at(u - r * .4, v);
      E.blob(x, y, r, r, heat, .9 + 2 * die);
      // tongues torn backwards off it
      if (i % 3 === 1) { const len = (16 + 30 * rnd(i + floor(T * 14))) * (.4 + k) * (1 - die); for (let j = 1; j <= 4; j++) { const a = j / 4, [bx, by] = at(u - r * .7 - len * a, v * (1 + .12 * a)); E.blob(bx, by, r * (.85 - .55 * a) + 2, r * (.7 - .45 * a) + 2, heat * (.66 - .2 * a), 1); } }
    }
  }
  // a split in the floor from a to b, crooked
  const crack = (g, a, b, w, seed, col = H.ink) => { const z = zig(a, b, w, seed, 4); for (let i = 0; i < 4; i++) stroke(g, [z.P[i], z.P[i + 1]], w * (1 - i / 5), col); };
  // a bit of the floor: a small square stone
  const grit = (g, x, y, z, col = '#6a5a4a') => { if (z >= 1.4) poly(g, [[x - z / 2, y - z / 2], [x + z / 2, y - z / 2], [x + z / 2, y + z / 2], [x - z / 2, y + z / 2]], col, null); };

  SWORDS.add({
    moves: GRY, by: { gryphon: ['gry1', 'gry2'] },
    casts: {
      // lowered at the side, angled back, leaning in; then the hips, shoulder and arm come round in one level cut and settle back
      gry1: [[0, {}], [.35, { r: [-3, 7], ang: 152, l: [-2, 6], lean: 1, crouch: 2, wide: 7 }], [.85, { r: [-6, 6], ang: 163, l: [1, 5], lean: 4, crouch: 5, wide: 10 }], [1, { r: [-8, 3], ang: 188, l: [3, 4], lean: 1, crouch: 6, wide: 11 }], [1.12, { r: [13, 0], ang: -2, l: [-7, 4], lean: 10, crouch: 5, wide: 13 }], [1.45, { r: [10, -2], ang: -38, l: [-8, 5], lean: 8, crouch: 4, wide: 12 }], [2.5, { r: [9, -2], ang: -34, l: [-6, 5], lean: 4, crouch: 2, wide: 9 }], [3, {}]],
      // utterly still, the point to the floor; raised slowly; a little higher, and released
      gry2: [[0, {}], [.3, { r: [6, 5], ang: 80, l: [-3, 7], lean: 2, wide: 5 }], [.62, { r: [6, 5], ang: 80, l: [-3, 7], lean: 2, wide: 5 }], [.92, { r: [8, -5], ang: -68, l: [-4, 6], wide: 6 }], [1, { r: [7, -7], ang: -74, l: [-4, 6], lean: -1, wide: 7 }], [1.1, { r: [6, -11], ang: -86, l: [-7, 4], lean: -3, crouch: 2, wide: 10 }], [2.3, { r: [6, -10], ang: -84, l: [-6, 5], lean: -1, crouch: 1, wide: 9 }], [2.7, { r: [6, 5], ang: 80, l: [-3, 7], wide: 6 }], [3, {}]],
    },
    draw: {
      // the pressure gathers in the lowered blade and the arm: grit drifts in, the floor splits a little
      gry1charge: {
        dim: (e) => .3 * ramp(e.t, 0, GRY.gry1.wu * .8),
        ground(g, e) {
          const q = e.q, u = ramp(e.t, .2, GRY.gry1.wu);
          if (u > 0) for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd(i) * .6, r = (16 + 22 * rnd(i + 2)) * out(u); crack(g, [q.x, q.y + 2], [q.x + cos(a) * r, q.y + 2 + sin(a) * r * .45], 2, i * 7); }
          for (let i = 0; i < 10; i++) { const k = (rnd(i + 30) + e.t * (.5 + .5 * rnd(i + 31))) % 1; if (rnd(i + 32) > e.t * 2) continue; const a = rnd(i + 33) * TAU, r = (90 - 70 * k) * (.5 + .6 * rnd(i + 34)); grit(g, q.x + cos(a) * r, q.y + sin(a) * r * .5 - 6 * k * k, 2 + 3 * sin(PI * k)); }
        },
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, GRY.gry1.wu), c = cos(q.face), s = sin(q.face), f = floor(now / 80), arm = [q.x + c * 2, q.y - HIP - 5], h = [q.x - c * 7, q.y - HIP + 4 - s * 4], tip = [h[0] - c * 30, h[1] - s * 16 + 9];
          if (u < .12) return;
          // the dark-red air round the blade: it shivers
          warp(g, Array.from({ length: 5 }, (_, i) => [min(h[0], tip[0]) - 6, h[1] - 10 + i * 5, abs(tip[0] - h[0]) + 12, 3, (i + f) % 2 ? 2 : -2]));
          const at = (t) => (t < .35 ? [arm[0] + (h[0] - arm[0]) * t / .35, arm[1] + (h[1] - arm[1]) * t / .35] : [h[0] + (tip[0] - h[0]) * (t - .35) / .65, h[1] + (tip[1] - h[1]) * (t - .35) / .65]), T = now / 1000;
          // one body of Haki round the arm and the blade, boiling, thicker and thicker
          if (E.field(e.cam, q.x - 90, q.y - 100, q.x + 90, q.y + 30, T)) {
            for (let i = 0; i <= 12; i++) { const t = i / 12, [x, y] = at(t), r = (4 + 9 * sin(PI * (.1 + .85 * t))) * u; E.blob(x, y - 2, r * 1.3, r * 1.2, .5 * u + .12, 1.5); E.blob(x, y - 1, r * .7, r * .7, .84, 1); }
            for (let i = 0; i < 9; i++) { const k = (rnd(i + 60) + e.t * 1.7) % 1, [x, y] = at(.2 + .8 * rnd(i + 61)); E.blob(x + (rnd(i + 62) - .5) * 14, y - 30 * k * u, 5 * (1 - k) + 2, 8 * (1 - k) + 2, (.66 - .4 * k) * u, 1.4); }
            E.paint(g, VOID);
          }
          // lightning crawling in from the air and out of the blade, quicker and quicker
          const paths = [];
          for (let i = 0; i < floor(1 + 4 * u * u); i++) { const t = floor(now / (150 - 100 * u) + i * .4); if (rnd(t + i * 9) > .4 + .6 * u) continue; const from = at(rnd(i + t)), a = rnd(i * 7 + t * 3) * TAU, r = (18 + 44 * rnd(i + t)) * u; paths.push(E.bolt(from, [from[0] + cos(a) * r, from[1] + sin(a) * r * .8], T, i * .37, 7, 1 + 2.4 * u, .6)); }
          lightning(g, e.cam, T, paths);
          blade(g, h[0], h[1], tip[0], tip[1], 3, H.red, H.ink, f % 5 === 0 ? H.white : H.hot);
          if (u > .4 && floor(now / 190) % 3 === 0) SWORDS.pix.star(g, tip[0], tip[1], 6 + 7 * u, H.white, .3, H.red);
        },
      },
      // Divine Departure: a great flat crescent, black at its heart, crimson round it, a hair of white on the edge
      gry1: {
        dim(e) { return .34 * (1 - ramp(e.t, e.far + .2, e.far + .8)); },
        flash(e) { return .13 * (1 - ramp(e.t, 0, .08)); },
        // the line it cuts into the floor, which stays a while, and the craters where it struck
        ground(g, e) {
          const M = GRY.gry1, c = cos(e.a), s = sin(e.a), run = min(e.d, M.speed * e.t), fade = 1 - ramp(e.t, e.dur - .7, e.dur); if (fade <= 0 || run < 12) return;
          const was = g.globalAlpha; g.globalAlpha = was * fade;
          const n = max(2, floor(run / 18)), path = Array.from({ length: n + 1 }, (_, i) => { const u = run * i / n, v = i && i < n ? (rnd(i + 5) - .5) * 4 : 0; return [e.x + c * u - s * v, e.y + 2 + s * u + c * v]; });
          for (let i = 0; i < n; i++) stroke(g, [path[i], path[i + 1]], 2 + 3 * sin(PI * (i + .5) / n), H.ink);
          if (e.t < e.far + .5) stroke(g, path, 1, H.red);
          for (const o of e.on) if (e.t >= o.at) for (let i = 0; i < 7; i++) { const a = i * TAU / 7 + rnd(i + o.x) * .5, r = 14 + 14 * rnd(i + o.y); crack(g, [o.x, o.y], [o.x + cos(a) * r, o.y + sin(a) * r * .5], 3, i * 11); }
          g.globalAlpha = was;
        },
        over(g, e, now) {
          const M = GRY.gry1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, run = min(e.d, M.speed * e.t), x = e.x + c * run, hy = y + s * run, die = ramp(e.t, e.far, e.far + .2), f = floor(now / 60);
          // dust drawn in to its road, then thrown off it
          for (let i = 0; i < 24; i++) { const u = e.d * rnd(i + 300), age = e.t - u / M.speed; if (age < -.12) continue; const side = i % 2 ? 1 : -1, k = max(0, age) / (.4 + .5 * rnd(i + 301)); if (k >= 1) continue; const v = side * (age < 0 ? 20 + 300 * -age : 20 + 90 * rnd(i + 302) * out(k)), lift = age < 0 ? 0 : 30 * sin(PI * k); grit(g, e.x + c * u - s * v, e.y + s * u + c * v * .6 - lift, 6 * (1 - k) + 1); }
          const T = now / 1000;
          if (die < 1) {
            const R = (54 + 62 * out(ramp(e.t, 0, .1))) * (1 + die * .25), thin = 1 - die, at = (u, v) => [x + c * u - s * v, hy + s * u + c * v];
            const front = (v) => (1 - (v / R) ** 2) * R * .36;
            // the air squeezed behind it
            if (abs(c) > .5) warp(g, Array.from({ length: 12 }, (_, i) => { const v = (i / 11 - .5) * R * 1.8, [px, py] = at(front(v) - 70, v); return [px - 16, py, 32, 4, (i + f) % 2 ? 4 : -4]; }));
            // its wake: the road it came along still boiling, coming apart
            const tail = min(run, 190);
            if (tail > 20 && E.field(e.cam, min(x, x - c * tail) - 130, min(hy, hy - s * tail) - 130, max(x, x - c * tail) + 130, max(hy, hy - s * tail) + 130, T)) {
              for (let i = 0; i < 26; i++) { const k = (i + .5) / 26, u = -tail * k - 8, v = (rnd(i * 3 + 1) - .5) * R * .9 * (1 - k * .6), [px, py] = at(u, v); E.blob(px, py, 40 * (1 - k) + 8, 13 * (1 - k) + 4, (.6 - .4 * k) * thin, .9 + k); }
              E.paint(g, VOID);
            }
            // the crescent itself: black at the heart, crimson round it, its edge torn
            if (E.field(e.cam, x - R - 90, hy - R - 90, x + R + 90, hy + R + 90, T)) { cres(at, R, 21 * thin, T, 1.05 * thin + .1, die); E.paint(g, VOID); }
            const moon = (o) => Array.from({ length: 21 }, (_, i) => { const q = i / 10 - 1, k = 1 - q * q, [px, py] = at(k * R * .36 - o * k, q * R * .93); return [px, py]; });
            if (thin > .25) poly(g, [...moon(3), ...moon(3 + 27 * thin).reverse()], H.ink, H.deep);
            // the cutting edge: thin and white-hot
            const edgeP = Array.from({ length: 21 }, (_, i) => { const q = i / 10 - 1, k = 1 - q * q, [px, py] = at(k * R * .36 + 1, q * R); return [px, py, (.8 + 3.4 * k) * thin]; });
            if (thin > .25 && E.field(e.cam, x - R - 20, hy - R - 20, x + R + 60, hy + R + 20, T)) { E.arc(edgeP, thin); E.paint(g, HOT); }
            // lightning branching off its back and off its two points
            const paths = [];
            for (let i = 0; i < 7; i++) { const q = i / 3 - 1, v = q * R * .94, side = v < 0 ? -1 : 1, from = at(front(v) - 16, v), far = (34 + 52 * rnd(i * 5 + f)) * thin; paths.push(E.bolt(from, at(front(v) - 16 - far, v + side * (10 + 30 * rnd(i + f * 3)) * abs(q)), T, i * .29, 9, 3.2 * thin, .5)); }
            lightning(g, e.cam, T, paths, thin);
          }
          // where it strikes: the page of the blow, then the Haki bursting out of the point
          e.on.forEach((o, n) => {
            const d = e.t - o.at; if (d < 0 || d > .75) return; const ox = o.x, oy = o.y - HIP, k = 1 - ramp(d, .16, .7), grow = out(ramp(d, 0, .12)), torn = 1.1 + 2.2 * (1 - k);
            if (k > .15 && E.field(e.cam, ox - 110, oy - 100, ox + 110, oy + 90, T)) {
              const r = 46 * grow; E.blob(ox, oy, r * k + 4, r * .82 * k + 4, .5 * k + .1, torn); E.blob(ox, oy - 3, r * .66 * k, r * .54 * k, .9 * k + .1, torn + .3); E.blob(ox, oy - 2, r * .38 * k, r * .34 * k, 1.3 * k, .8); E.paint(g, VOID);
              if (d < .2 && E.field(e.cam, ox - 80, oy - 80, ox + 80, oy + 80, T)) { E.blob(ox, oy, 26 * (1 - d * 4), 22 * (1 - d * 4), 1.15, 1.2); for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + rnd(i + n), far = (44 + 30 * rnd(i + n * 3)) * grow; E.arc(E.bolt([ox, oy], [ox + cos(a) * far, oy + sin(a) * far * .7], T, i * .41, 9, 4 * (1 - d * 4), .8), 1); } E.paint(g, HOT); }
              lightning(g, e.cam, T, Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6 + .5 + rnd(i + f) * .3, far = (50 + 46 * rnd(i * 3 + n)) * grow; return E.bolt([ox, oy], [ox + cos(a) * far, oy + sin(a) * far * .72], T, i * .53, 10, 4 * k, .5); }), k);
            }
            const rr = 16 + 70 * out(ramp(d, 0, .35)), rw = 1 - ramp(d, .12, .42);
            if (rw > .1 && E.field(e.cam, ox - rr - 16, o.y - rr * .5 - 16, ox + rr + 16, o.y + rr * .5 + 16, T)) { for (let i = 0; i < 46; i++) { const a = i * TAU / 46; E.blob(ox + cos(a) * rr, o.y + sin(a) * rr * .5, 6 * rw + 2, 4 * rw + 2, .5 * rw + .2, 1); } E.paint(g, VOID); }
            for (let i = 0; i < 9; i++) { const a = i * TAU / 9, t = d, v = 60 + 100 * rnd(i + 620); grit(g, ox + cos(a) * v * t, o.y + sin(a) * v * .5 * t - 150 * t * rnd(i + 621) + 280 * t * t, 6 * (1 - ramp(d, .4, .7))); }
          });
          // the last of the lightning, left hanging along the road
          const q2 = e.t - e.far; if (q2 > 0 && q2 < .55) lightning(g, e.cam, T, [0, 1, 2, 3, 4].filter((i) => rnd(i + floor(now / 70)) > q2 * 1.6).map((i) => { const u = e.d * (.2 + .18 * i), px = e.x + c * u, py = y + s * u + (rnd(i + 70) - .5) * 44; return E.bolt([px, py], [px + c * 34, py + (rnd(i + 71) - .5) * 40], T, i * .3, 8, 2.6 * (1 - q2), .4); }), 1 - q2);
          // the instant the first one is struck: black page, white page
          const hit = e.on.length ? min(...e.on.map((o) => o.at)) : -1, pg = e.t - hit; if (hit >= 0 && pg >= 0 && pg < .09) { const o = e.on.find((v) => v.at === hit); if (pg < .045) E.burst(g, o.x, o.y - HIP, '#1a0208', '#e8142e', e.cam[0], e.cam[1], 7); else E.burst(g, o.x, o.y - HIP, '#fff4ee', '#0c0206', e.cam[0], e.cam[1], 19); }
        },
      },
      // utter stillness: the colour drains, grit floats up, and slowly the Haki gathers round him
      gry2charge: {
        dim: (e) => .36 * ramp(e.t, .1, GRY.gry2.wu * .7),
        grey: (e) => .65 * ramp(e.t, .1, GRY.gry2.wu * .6),
        // the cracks under him
        ground(g, e) {
          const q = e.q, u = ramp(e.t, .45, GRY.gry2.wu); if (u <= 0) return;
          for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + rnd(i) * .5, r = (18 + 40 * rnd(i + 2)) * out(u); crack(g, [q.x, q.y + 2], [q.x + cos(a) * r, q.y + 2 + sin(a) * r * .5], 3, i * 7); }
        },
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, GRY.gry2.wu), f = floor(now / 90);
          // grit and embers rising by themselves
          for (let i = 0; i < 12; i++) { const k = (rnd(i + 30) + e.t * .45) % 1; if (rnd(i + 31) > u * 1.4) continue; const x = q.x + (rnd(i + 32) - .5) * 130; if (i % 3) grit(g, x, q.y + (rnd(i + 33) - .5) * 44 - 60 * k, 4 * (1 - k) + 1); else ember(g, x, q.y - 70 * k, 4, k); }
          const v = ramp(e.t, .6, GRY.gry2.wu); if (v <= 0) return;
          // the Haki stands round him: tongues of black and crimson, slow and heavy, open in the middle so that he stays clear to see
          const m = ramp(e.t, .45, GRY.gry2.wu), T = now / 1000, cy = q.y - 18;
          if (E.field(e.cam, q.x - 120, q.y - 140, q.x + 120, q.y + 40, T * .45)) {
            for (let i = 0; i < 30; i++) { const a = i * TAU / 30, sn = sin(a), rx = 17 + 17 * m, ry = sn > 0 ? 18 : 30 + 20 * m, x = q.x + cos(a) * rx, y = cy + sn * ry, r = 4 + 7 * m; E.blob(x, y, r, r * 1.2, .34 + .34 * m, 1.3); if (i % 3 === 0 && sn < .5) E.blob(x, y - 4, r * .7, r * 1.3, 1.2 * m, 1); if (sn < .3) { const k = (rnd(i) + e.t * .55) % 1; E.blob(x + cos(a) * 12 * k, y - 44 * k * m, r * (1 - k) + 2, r * 1.7 * (1 - k) + 2, (.66 - .44 * k) * m, 1.5); } }
            E.paint(g, VOID);
          }
          // black lightning thrown out of it, and from the blade down into the floor
          const paths = [];
          for (let i = 0; i < 1 + floor(6 * v); i++) { const t = floor(now / (90 + 60 * rnd(i)) + i * .3); if (rnd(i + t * 3) > .35 + .6 * v) continue; const a = rnd(i * 7 + t) * TAU, from = [q.x + cos(a) * (18 + 14 * m), cy + sin(a) * 30], r = (26 + 66 * rnd(i + t)) * v; paths.push(E.bolt(from, [from[0] + cos(a) * r, from[1] + sin(a) * r * .7], T, i * .41, 9, 1 + 2.6 * v, .5)); }
          if (rnd(floor(now / 130) + 9) < .6) paths.push(E.bolt([q.x + cos(q.face) * 9, q.y - HIP - 16], [q.x + cos(q.face) * 34 + (rnd(f) - .5) * 40, q.y + 6], T, .7, 8, 3.4 * v, 1));
          lightning(g, e.cam, T, paths);
          // the last breath before it goes: everything drawn into him
          const last = ramp(e.t, GRY.gry2.wu - .34, GRY.gry2.wu);
          if (last > 0) lightning(g, e.cam, T, Array.from({ length: 8 }, (_, i) => { const a = i * TAU / 8 + T * 1.9, d = 170 * (1 - last) + 24; return E.bolt([q.x + cos(a) * d, cy + sin(a) * d * .6], [q.x + cos(a) * 14, cy + sin(a) * 12], T, i * .37, 11, .6, 1.6 + 3 * last); }));
        },
      },
      // the release: one circle from where he stands, outwards in every direction
      gry2: {
        dim(e) { return .36 * (1 - ramp(e.t, .7, 1.6)); },
        grey: (e) => .65 * (1 - ramp(e.t, .5, 1.3)),
        flash(e) { return .15 * (1 - ramp(e.t, 0, .09)); },
        ground(g, e) {
          const M = GRY.gry2, R = min(M.radius, M.speed * e.t), fade = 1 - ramp(e.t, 1.3, 2.2); if (R < 6 || fade <= 0) return;
          const was = g.globalAlpha; g.globalAlpha = was * fade;
          // cracks spreading behind the wave
          for (let i = 0; i < 11; i++) { const a = i * TAU / 11 + rnd(i) * .4, r = min(R, 46 + 60 * rnd(i + 2)); crack(g, [e.x, e.y + 2], [e.x + cos(a) * r, e.y + 2 + sin(a) * r * .5], 3, i * 7); }
          g.globalAlpha = was;
        },
        over(g, e, now) {
          const M = GRY.gry2, x = e.x, y = e.y, f = floor(now / 60), R = M.speed * e.t, end = M.radius / M.speed, die = ramp(e.t, end - .06, end + .22), rr = min(M.radius + 16, R);
          // what they held falls from their hands
          for (const w of e.weak) {
            const d = e.t - w.at; if (d < .08) continue; w.e.bare = performance.now() + 120;
            const k = ramp(d, .08, .4), side = w.e.x < x ? -1 : 1, px = w.e.x + side * (10 + 10 * k), py = w.e.y - HIP + HIP * k * k + 2, a = -1.2 + side * 3.2 * k;
            if (d < 1.9) blade(g, px - cos(a) * 9, py - sin(a) * 9, px + cos(a) * 9, py + sin(a) * 9, 4, '#c8d0d8', H.ink, H.white);
          }
          // dust thrown out ahead of the wave, settling behind it
          for (let i = 0; i < 40; i++) { const a = rnd(i + 500) * TAU, r0 = 14 + 170 * rnd(i + 501), age = e.t - r0 / M.speed; if (age < 0) continue; const k = age / (.5 + .9 * rnd(i + 502)); if (k >= 1) continue; const r = r0 + (40 + 70 * rnd(i + 503)) * out(k); grit(g, x + cos(a) * r, y + sin(a) * r * .5 - (14 + 26 * rnd(i + 504)) * sin(PI * min(1, k * 1.3)), 6 * (1 - k) + 1, i % 4 ? '#8a7a68' : '#b8a890'); }
          const T = now / 1000, ringP = (r, a) => [x + cos(a) * r, y + sin(a) * r * .5];
          // where he stands: the Haki goes up in one great burst and comes apart
          const k0 = 1 - ramp(e.t, .16, .75);
          if (k0 > .15 && E.field(e.cam, x - 150, y - 170, x + 150, y + 90, T)) {
            const grow = out(ramp(e.t, 0, .14)), torn = 1.1 + 2.2 * (1 - k0); E.blob(x, y - 18, 84 * grow * k0, 70 * grow * k0, .56 * k0 + .08, torn); E.blob(x, y - 24, 52 * grow * k0, 46 * grow * k0, .92 * k0 + .08, torn + .3); E.blob(x, y - 22, 30 * grow * k0, 30 * grow * k0, 1.3 * k0, .9); E.paint(g, VOID);
            if (e.t < .24 && E.field(e.cam, x - 90, y - 110, x + 90, y + 50, T)) { E.blob(x, y - 20, 40 * (1 - e.t * 4), 36 * (1 - e.t * 4), 1.15, 1.2); E.paint(g, HOT); }
          }
          if (die < 1) {
            // the air bent just behind the edge
            warp(g, Array.from({ length: 18 }, (_, i) => { const a = i * TAU / 18 + .1, r = rr - 34; return [x + cos(a) * r - 10, y + sin(a) * r * .5 - 4, 20, 8, i % 2 ? 4 : -4]; }));
            // the wave: one wall of Haki standing on the floor, torn along its crest, running out every way
            const n = floor(min(110, 24 + rr * .42)), thin = 1 - die;
            if (E.field(e.cam, x - rr - 40, y - rr * .5 - 90, x + rr + 40, y + rr * .5 + 30, T)) {
              for (let i = 0; i < n; i++) { const a = i * TAU / n, [px, py] = ringP(rr, a), tall = (10 + 30 * rnd(i + floor(T * 16) % 5 * 7)) * thin * (1 - .5 * min(1, e.t / end)); E.blob(px, py - tall * .5, 8 + rr * .012, tall * .8 + 4, .62 * thin + .1, 1.6 + die); E.blob(px, py, 12 + rr * .016, 7, 1.0 * thin + .05, .9 + die * 2); const [ix, iy] = ringP(rr - 18, a); E.blob(ix, iy, 11, 5, .34 * thin, 1.5); }
              E.paint(g, VOID);
            }
            for (const half of [0, PI]) { const A = Array.from({ length: 33 }, (_, i) => ringP(rr + (i % 2 ? 3 : -3) * rnd(i + floor(T * 14)), half + PI * i / 32)); stroke(g, A, 3 + 5 * thin, H.ink); stroke(g, A.map(([ax, ay]) => [ax, ay + 3]), 1, H.hot); }
            // black lightning running round the circle, and branching out ahead of it
            const paths = [], spin = e.t * 2.4;
            for (let i = 0; i < 11; i++) { if (rnd(i + floor(now / 90)) < .24 + die * .6) continue; const a = i * TAU / 11 + spin, p0 = ringP(rr, a), p1 = ringP(rr + 4, a + .3); paths.push(E.bolt(p0, p1, T, i * .29, 10, 2.6 * thin, 1)); paths.push(E.bolt(p1, ringP(rr + 24 + 34 * rnd(i + f), a + .42), T, i * .53, 7, 2 * thin, .4)); }
            lightning(g, e.cam, T, paths, thin);
          }
          // the circle breaks into embers that drift up and go out
          const d2 = e.t - end; if (d2 > 0) for (let i = 0; i < 60; i++) { const a = i * TAU / 60 + rnd(i) * .1, k = d2 / (.4 + .9 * rnd(i + 611)), r = M.radius + 16 + 34 * out(min(1, d2)) * rnd(i + 612); ember(g, x + cos(a) * r, y + sin(a) * r * .5 - 30 * k * rnd(i + 613), i % 3 ? 4 : 6, k); }
          if (e.t < .09) { if (e.t < .045) E.burst(g, x, y - HIP, '#1a0208', '#e8142e', e.cam[0], e.cam[1], 7); else E.burst(g, x, y - HIP, '#fff4ee', '#0c0206', e.cam[0], e.cam[1], 19); }
          // a few last strands on him, fewer and fewer
          if (e.t < 1.1 && rnd(floor(now / 80)) > ramp(e.t, .1, 1.1)) lightning(g, e.cam, now / 1000, [E.bolt([x, y - HIP - 8], [x + (rnd(f) - .5) * 100, y - HIP - 8 + (rnd(f + 1) - .6) * 70], now / 1000, .2, 8, 3, .5)]);
        },
      },
    },
  });

  // ================= Kikoku, Trafalgar Law's nodachi =================
  // Nick's own two moves and picks. Spatial Dissection (F): one cut that parts the whole ROOM. Shambles Execution (Y): around the target in the blink of an eye
  ITEMS.add([sword('kikoku', 'Kikoku', 'katana', 152, 4.4, { str: 'C', dex: 'A', tec: 'A' }, 'legendary', 'A nodachi nearly as tall as the surgeon who carries it, black in its scabbard with white marks. They say it is cursed.', 'Spatial Dissection', 'Shambles Execution')]);
  {
    const E = ENERGY, BLUE = E.palette(['#0a1650', '#1a3fb4', '#2a78e8', '#5ec0ff', '#bdeaff', '#ffffff']);
    const CUT = .36, AT = { gone: 0, back: .14, a: .26, b: .36, leave: .56, front: .7, last: .92, hit: 1.05 };
    const MOVE = {
      kiko1: { name: 'Spatial Dissection', tone: [300, 500], hush: true, m: 4.4, wu: 1, act: .1, rec: .85, stam: 48, stag: 160, knock: 40, cd: 14, range: 190, room: 150, ahead: 110,
        prelude(W, q, S) { S.mark = mark(W, q.x, q.y, q.face, 190); W.tone(110, 1.1, 'sine', .12, 60); W.tone(220, 1.1, 'sine', .05, 120); } },
      kiko2: { name: 'Shambles Execution', tone: [300, 500], hush: true, m: 3.2, cross: .9, wu: .75, act: 1.15, rec: .6, stam: 60, stag: 150, knock: 260, cd: 22, range: 210, room: 150, ahead: 80,
        prelude(W, q, S) { S.mark = mark(W, q.x, q.y, q.face, 210); W.tone(90, .8, 'sine', .14, 90); W.tone(182, .8, 'sine', .06, 180); } },
    };
    // the one chosen: the nearest enemy in front, or the floor ahead. { e, x, y }
    function mark(W, x, y, a, range) {
      let best = null, near = range;
      for (const n of W.enemies()) { if (n.alive === false) continue; const d = hypot(n.x - x, n.y - y), off = abs(atan2(sin(atan2(n.y - y, n.x - x) - a), cos(atan2(n.y - y, n.x - x) - a))); if (d < near && off < .8 && W.clear(x, y, n.x, n.y)) { near = d; best = n; } }
      if (best) return { e: best, x: best.x, y: best.y };
      const d = split(W, x, y, a, range * .6); return { e: null, x: x + cos(a) * d, y: y + sin(a) * d };
    }
    const strike = (W, e, mv, m, stag, knock, a) => { const t = e && W.targets().find((v) => v === e); if (t) W.damage(t, { ...mv, type: 'skill', m, stag, knock }, a); return !!t; };

    MOVE.kiko1.tick = (p, mv, dt, W) => {
      const M = MOVE.kiko1;
      if (!mv.mark) mv.mark = mark(W, p.x, p.y, p.face, M.range);
      if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const T = mv.mark, e = T.e, a = p.face;
      SWORDS.after(.1, (W2) => { if (p.state === 'dead') return; if (strike(W2, e, mv, M.m, M.stag, M.knock, a)) { W2.freeze(.18); W2.shake(9); } });
    };
    MOVE.kiko2.tick = (p, mv, dt, W) => {
      const M = MOVE.kiko2;
      if (!mv.mark) mv.mark = mark(W, p.x, p.y, p.face, M.range);
      if (p.t < mv.wu - .3) return;
      p.invuln = max(p.invuln, .15);
      const T = mv.mark, t = p.t - mv.wu; if (t < 0) return;
      if (T.e && T.e.alive !== false) { T.x = T.e.x; T.y = T.e.y; }
      if (mv.from == null) mv.from = atan2(T.y - p.y, T.x - p.x);
      // behind the target, then back on this side of it: never into a wall
      const step = (a, far) => { const d = reach(W, T.x, T.y, a, far); p.x = T.x + cos(a) * d; p.y = T.y + sin(a) * d; p.face = a + PI; p.vx = p.vy = 0; };
      const due = (k) => { mv.done = mv.done || {}; if (t < AT[k] || mv.done[k]) return false; mv.done[k] = 1; return true; };
      if (due('back')) step(mv.from, 48);
      if (due('a')) strike(W, T.e, mv, M.cross, 30, 0, p.face);
      if (due('b') && strike(W, T.e, mv, M.cross, 30, 0, p.face)) W.freeze(.06);
      if (due('front')) step(mv.from + PI, 46);
      if (due('hit') && strike(W, T.e, mv, M.m, M.stag, M.knock, p.face)) { W.freeze(.2); W.shake(13); }
    };

    MOVE.kiko1.see = (W, q, S) => {
      const M = MOVE.kiko1, T = (S.S && S.S.mark) || mark(W, q.x, q.y, S.a, M.range), x = (q.x + T.x) / 2, y = (q.y + T.y) / 2;
      if (S.near) { W.noise(.1, .3, 7000); W.tone(2200, .25, 'sine', .08, -1400); W.tone(60, .7, 'sine', .28, -30); W.shake(7); W.later(CUT, () => { W.tone(1400, .2, 'square', .05, -700); W.noise(.2, .2, 3000); }); W.later(.95, () => W.tone(200, .4, 'sine', .08, 200)); }
      return { ...S, k: 'kiko1', x, y, tx: T.x, ty: T.y, ang: (cos(S.a) < 0 ? 1 : -1) * .22, mine: q === W.player, dur: 1.55 };
    };
    MOVE.kiko2.see = (W, q, S) => {
      const T = (S.S && S.S.mark) || mark(W, q.x, q.y, S.a, MOVE.kiko2.range), a = atan2(T.y - q.y, T.x - q.x);
      if (S.near) {
        for (const [at, f] of [[AT.gone, 900], [AT.leave, 1100]]) W.later(at, () => { W.tone(f, .14, 'sine', .1, -700); W.noise(.08, .14, 5200); });
        for (const at of [AT.a, AT.b, AT.last]) W.later(at, () => { W.noise(.12, .26, 6400); W.tone(1700, .12, 'sawtooth', .05, -1200); });
        W.later(AT.hit, () => { W.tone(50, .9, 'sine', .34, -26); W.noise(.5, .3, 1600); W.shake(12); });
      }
      return { ...S, k: 'kiko2', x: T.x, y: T.y, e: T.e, from: a, sx: q.x, sy: q.y, mine: q === W.player, dur: 2.1 };
    };

    // ---------- shared pieces ----------
    const oval = (x, y, R, n = 72) => Array.from({ length: n + 1 }, (_, i) => [x + cos(i / n * TAU) * R, y + sin(i / n * TAU) * R * .6]);
    // the ROOM: a cold tint, two thin circles and the marks round them, and the lines of a grid laid over the floor
    function roomOf(g, x, y, R, al, grid) {
      if (R < 8 || al <= .01) return; const was = g.globalAlpha;
      g.globalAlpha = was * .13 * al; poly(g, oval(x, y, R, 48), '#2a78e8', null);
      g.globalAlpha = was * al; stroke(g, oval(x, y, R), 2, '#8fd8ff'); g.globalAlpha = was * al * .5; stroke(g, oval(x, y, R * .94), 2, '#2a78e8');
      g.globalAlpha = was * al; for (let i = 0; i < 24; i++) { const a = i * PI / 12, k = i % 3 ? 1.04 : 1.07; stroke(g, [[x + cos(a) * R, y + sin(a) * R * .6], [x + cos(a) * R * k, y + sin(a) * R * .6 * k]], 2, '#8fd8ff'); }
      if (grid > .01) { g.globalAlpha = was * al * grid; for (let i = -4; i <= 4; i++) { const u = i / 5, h = sqrt(1 - u * u); stroke(g, [[x + u * R, y - h * R * .6], [x + u * R, y + h * R * .6]], 2, '#5ec0ff'); stroke(g, [[x - h * R, y + u * R * .6], [x + h * R, y + u * R * .6]], 2, '#5ec0ff'); } }
      g.globalAlpha = was;
    }
    // a cut in space: a thin white blade with a little of the big-pixel light round it
    function seam(g, cam, x, y, a, len, w, T, al = 1) {
      if (len < 12 || al <= .01) return; const c = cos(a), s = sin(a), was = g.globalAlpha; g.globalAlpha = was * al;
      if (E.field(cam, x - abs(c) * len / 2 - 20, y - abs(s) * len / 2 - 20, x + abs(c) * len / 2 + 20, y + abs(s) * len / 2 + 20, T)) { for (let i = 0; i <= 28; i++) { const u = (i / 28 - .5) * len, k = 1 - abs(u) / (len * .52); E.blob(x + c * u, y + s * u, 2 + w * k, 2 + w * k, .3 + .25 * k, .7); } E.paint(g, BLUE); }
      blade(g, x - c * len / 2, y - s * len / 2, x + c * len / 2, y + s * len / 2, 3, '#bdeaff', '#2a78e8', '#ffffff'); g.globalAlpha = was;
    }
    let SNAP = null;
    // everything inside the ROOM, the two sides of a straight line moved apart along it
    function sunder(g, x, y, R, cx, cy, a, slide, gap) {
      const cv = g.canvas; if (!SNAP || SNAP.width !== cv.width || SNAP.height !== cv.height) { SNAP = document.createElement('canvas'); SNAP.width = cv.width; SNAP.height = cv.height; }
      const k = SNAP.getContext('2d'); k.clearRect(0, 0, cv.width, cv.height); k.drawImage(cv, 0, 0);
      const dx = cos(a), dy = sin(a), L = 600, m = g.getTransform();
      for (const side of [1, -1]) {
        const nx = -dy * side, ny = dx * side; g.save();
        g.beginPath(); g.ellipse(x, y, R - 3, (R - 3) * .6, 0, 0, TAU); g.clip();
        g.beginPath(); g.moveTo(cx - dx * L, cy - dy * L); g.lineTo(cx + dx * L, cy + dy * L); g.lineTo(cx + dx * L + nx * L, cy + dy * L + ny * L); g.lineTo(cx - dx * L + nx * L, cy - dy * L + ny * L); g.closePath(); g.clip();
        g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.fillStyle = '#0a1650'; g.fillRect(0, 0, cv.width, cv.height);
        g.drawImage(SNAP, round((dx * slide * side + nx * gap) * m.a / 2) * 2, round((dy * slide * side + ny * gap) * m.d / 2) * 2); g.restore();
      }
    }
    const motes = (g, x, y, a, len, wide, t, life, n, seed) => { const k = t / life; if (k < 0 || k >= 1) return; for (let i = 0; i < n; i++) { const u = (rnd(seed + i) - .5) * len, v = (rnd(seed + i + 7) - .5) * wide * (1 + 2 * out(k)), z = (rnd(seed + i + 13) < .3 ? 4 : 2), X = x + cos(a) * u - sin(a) * v, Y = y + sin(a) * u + cos(a) * v - 20 * k * rnd(seed + i + 3); if (rnd(seed + i + 19) > k) poly(g, [[X, Y], [X + z, Y], [X + z, Y + z], [X, Y + z]], i % 3 ? '#5ec0ff' : '#ffffff', null); } };
    // a body taken apart into pixels that are drawn into one point, or come back out of it (k: 0 = whole, 1 = gone)
    function shambles(g, x, y, k, t) {
      if (k < 0 || k > 1) return;
      for (let i = 0; i < 46; i++) { const u = (rnd(i + 3) - .5) * 20, v = -rnd(i + 9) * 38 - 2, j = min(1, k * (1 + .6 * rnd(i + 5))), X = x + u * (1 - j), Y = y - 18 + (v + 18) * (1 - j), z = j < .5 ? 4 : 2; if (j < 1) poly(g, [[X, Y], [X + z, Y], [X + z, Y + z], [X, Y + z]], i % 4 ? '#5ec0ff' : '#ffffff', i % 4 ? '#1a3fb4' : null); }
      const r = 6 + 20 * (1 - k); stroke(g, oval(x, y, r, 24), 2, '#8fd8ff'); stroke(g, Array.from({ length: 25 }, (_, i) => [x + cos(i * TAU / 24) * r * .5, y - 18 + sin(i * TAU / 24) * r * .5]), 2, '#bdeaff');
    }
    const bars = (g, e, k) => { if (!e.mine || k <= .02) return; const h = round(26 * k / 2) * 2; g.fillStyle = '#05030a'; g.fillRect(e.cam[0] - 20, e.cam[1] - 20, 680, h + 20); g.fillRect(e.cam[0] - 20, e.cam[1] + 360 - h, 680, h + 20); };

    SWORDS.add({
      moves: MOVE, by: { kikoku: ['kiko1', 'kiko2'] },
      casts: {
        // relaxed, the long blade at his side and the free hand raised; then one diagonal cut from high to low
        kiko1: [[0, {}], [.3, { r: [-4, 7], ang: 160, l: [9, -3], wide: 6 }], [.8, { r: [-4, 6], ang: 162, l: [12, -5], lean: 1, wide: 7 }], [1, { r: [-5, -6], ang: 228, l: [8, -2], lean: -3, crouch: 3, wide: 9 }], [1.2, { r: [12, 7], ang: 40, l: [-7, 4], lean: 10, crouch: 5, wide: 12 }], [2.3, { r: [11, 8], ang: 48, l: [-6, 4], lean: 7, crouch: 4, wide: 11 }], [3, {}]],
        // hand up; appear ready, cross-cut; appear again, the long level finisher; stand with the blade held out to one side
        kiko2: [[0, {}], [.4, { r: [-3, 7], ang: 150, l: [10, -5], wide: 6 }], [1, { r: [-4, 7], ang: 154, l: [12, -6], wide: 7 }], [1.14, { r: [-4, -7], ang: 225, l: [6, 0], lean: -2, crouch: 4, wide: 9 }], [1.24, { r: [12, 6], ang: 38, l: [-6, 4], lean: 9, crouch: 5, wide: 11 }], [1.33, { r: [11, -5], ang: -48, l: [-6, 4], lean: 7, crouch: 4, wide: 11 }], [1.6, { r: [-7, 2], ang: 190, l: [3, 3], lean: -5, crouch: 6, wide: 11 }], [1.76, { r: [-8, 2], ang: 205, l: [4, 3], lean: -7, crouch: 6, wide: 12 }], [1.84, { r: [13, 1], ang: 0, l: [-8, 4], lean: 11, crouch: 4, wide: 13 }], [2.5, { r: [11, 4], ang: 20, l: [-5, 6], lean: 3, crouch: 2, wide: 9 }], [3, {}]],
      },
      draw: {
        // the ROOM spreads from him, and the one chosen is taken into it
        kiko1charge: {
          dim: (e) => .16 * ramp(e.t, 0, .5),
          over(g, e, now) {
            const q = e.q, M = MOVE.kiko1, u = ramp(e.t, 0, M.wu), c = cos(q.face), s = sin(q.face), T = e.S.mark || { x: q.x + c * 110, y: q.y + s * 110 }, x = (q.x + T.x) / 2, y = (q.y + T.y) / 2, k = out(ramp(u, 0, .5));
            roomOf(g, q.x + (x - q.x) * k, q.y + (y - q.y) * k, M.room * k, 1, .34 * ramp(u, .35, .6));
            const hx = q.x + c * 14, hy = q.y - HIP - 4 + s * 6, hr = 5 + 2 * sin(now / 90);
            stroke(g, Array.from({ length: 17 }, (_, i) => [hx + cos(i * PI / 8) * hr, hy + sin(i * PI / 8) * hr]), 2, '#bdeaff');
            motes(g, q.x - c * 16, q.y - HIP, q.face + PI, 40, 18, (e.t * 1.6) % 1, 1, 10, 40);
            const aim = ramp(u, .45, .75); if (aim <= 0) return;
            const ex = T.x, ey = T.y - 18;
            g.globalAlpha = .75; stroke(g, [[hx, hy], [hx + (ex - hx) * aim, hy + (ey - hy) * aim]], 2, '#8fd8ff');
            if (aim >= 1) { g.globalAlpha = .9; stroke(g, oval(T.x, T.y, 22 - 5 * ramp(u, .75, 1), 32), 2, '#8fd8ff'); g.globalAlpha = .45; for (let i = 0; i < 3; i++) { const a = i * PI / 3 + e.t * .8, r = 34 - 10 * ramp(u, .75, 1); stroke(g, [[ex - cos(a) * r, ey - sin(a) * r * .7], [ex + cos(a) * r, ey + sin(a) * r * .7]], 2, '#bdeaff'); } }
            g.globalAlpha = 1;
          },
        },
        // one cut, and the whole space inside the ROOM comes apart along it; then it is put back
        kiko1: {
          dim: (e) => .16 * (1 - ramp(e.t, 1, 1.5)),
          flash: (e) => { const d = e.t - CUT; return .12 * (1 - ramp(e.t, 0, .07)) + (d >= 0 ? .1 * (1 - ramp(d, 0, .08)) : 0); },
          over(g, e, now) {
            const M = MOVE.kiko1, T = now / 1000, R = M.room * (1 - out(ramp(e.t, 1.15, 1.55))), al = 1 - ramp(e.t, 1.35, 1.55);
            const open = out(ramp(e.t, .06, .16)) * (1 - ramp(e.t, .75, 1.0)), ex = e.tx, ey = e.ty - 18;
            if (open > .05) sunder(g, e.x, e.y, M.room, ex, ey, e.ang, 20 * open, 9 * open);
            roomOf(g, e.x, e.y, R, al, .34 * (1 - ramp(e.t, .9, 1.2)));
            const k = out(ramp(e.t, 0, .07)), gone = 1 - ramp(e.t, .75, 1.1);
            // the long line across the whole of the ROOM, and the short one through the one chosen
            const mid = (e.x - ex) * cos(e.ang) + (e.y - 18 - ey) * sin(e.ang);
            seam(g, e.cam, ex + cos(e.ang) * mid, ey + sin(e.ang) * mid, e.ang, M.room * 2.25 * k, 5, T, gone);
            seam(g, e.cam, ex, ey, e.ang + 1.35, 60 * k, 2, T, gone);
            // the second pulse, a moment later, runs through the one chosen
            const d = e.t - CUT; if (d >= 0 && d < .4) { g.globalAlpha = 1 - ramp(d, .1, .4); stroke(g, oval(e.tx, e.ty, 10 + 50 * out(ramp(d, 0, .3)), 32), 2, '#bdeaff'); g.globalAlpha = 1; seam(g, e.cam, ex, ey, e.ang, 90 * (1 - ramp(d, 0, .35)), 7, T); }
            motes(g, ex, ey, e.ang, M.room * 1.6, 16, e.t - .08, 1.1, 34, 300);
          },
        },
        // the ROOM, the hand, the circle under the target
        kiko2charge: {
          dim: (e) => .2 * ramp(e.t, 0, .45),
          over(g, e, now) {
            const q = e.q, M = MOVE.kiko2, u = ramp(e.t, 0, M.wu), c = cos(q.face), s = sin(q.face), T = e.S.mark || { x: q.x + c * 120, y: q.y + s * 120 }, k = out(ramp(u, 0, .55));
            roomOf(g, q.x + (T.x - q.x) * k, q.y + (T.y - q.y) * k, M.room * k, 1, .2 * ramp(u, .4, .8));
            const hx = q.x + c * 14, hy = q.y - HIP - 5 + s * 6;
            stroke(g, Array.from({ length: 17 }, (_, i) => [hx + cos(i * PI / 8) * 6, hy + sin(i * PI / 8) * 6]), 2, '#bdeaff');
            const w = ramp(u, .45, 1); if (w > 0) { stroke(g, oval(T.x, T.y, 30 - 10 * w, 32), 2, '#8fd8ff'); stroke(g, oval(T.x, T.y, 16 - 6 * w, 24), 2, '#2a78e8'); }
          },
        },
        // gone, behind, cross-cut, gone, in front, one long level cut; the three cuts hang there, then the space bursts
        kiko2: {
          dim: (e) => .2 * (1 - ramp(e.t, 1.7, 2.05)),
          flash: (e) => { const d = e.t - AT.hit; return d >= 0 ? .2 * (1 - ramp(d, 0, .1)) : 0; },
          over(g, e, now) {
            const M = MOVE.kiko2, T = now / 1000, t = e.t; if (e.e && e.e.alive !== false && t < AT.hit) { e.x = e.e.x; e.y = e.e.y; }
            const x = e.x, y = e.y, ex = x, ey = y - 18, back = [x + cos(e.from) * 48, y + sin(e.from) * 48], front = [x - cos(e.from) * 46, y - sin(e.from) * 46];
            // while he is between two places, nobody sees him
            if (t < AT.back || (t >= AT.leave && t < AT.front)) e.q.unseen = performance.now() + 40;
            const R = M.room * (1 - out(ramp(t, 1.65, 2.05)));
            roomOf(g, x, y, R, 1 - ramp(t, 1.85, 2.05), .2 * (1 - ramp(t, 1.2, 1.6)) + .4 * (1 - ramp(abs(t - AT.hit), 0, .12)));
            shambles(g, e.sx, e.sy, ramp(t, AT.gone, AT.back), t); if (t < AT.back) shambles(g, back[0], back[1], 1 - ramp(t, .04, AT.back), t);
            if (t >= AT.back && t < AT.back + .1) shambles(g, back[0], back[1], .5 - 5 * (t - AT.back), t);
            if (t >= AT.leave && t < AT.front) { shambles(g, back[0], back[1], ramp(t, AT.leave, AT.front - .02), t); shambles(g, front[0], front[1], 1 - ramp(t, AT.leave + .04, AT.front), t); }
            // the three cuts, each left hanging where it was made
            const die = 1 - ramp(t, 1.3, 1.6), big = 1 + .5 * (1 - ramp(abs(t - AT.hit), 0, .12)), tilt = cos(e.from) < 0 ? -1 : 1;
            for (const [at, a, len] of [[AT.a, .75, 118], [AT.b, -.75, 124], [AT.last, -.05, 244]]) { const d = t - at; if (d >= 0) seam(g, e.cam, ex, ey, a * tilt, len * out(ramp(d, 0, .06)), (at === AT.last ? 5 : 3) * big, T, die); }
            bars(g, e, ramp(t, 0, .12) * (1 - ramp(t, 1.55, 1.85)));
            const d = t - AT.hit; if (d < 0) return;
            // space gives way round the target: a circle of bent air, straight lines meeting, the floor pushed out along it
            if (d < .3) warp(g, Array.from({ length: 14 }, (_, i) => { const a = i * TAU / 14, r = 14 + 90 * out(ramp(d, 0, .3)); return [x + cos(a) * r - 9, ey + sin(a) * r * .6 - 4, 18, 8, i % 2 ? 4 : -4]; }));
            const rr = 12 + 120 * out(ramp(d, 0, .4)), rw = 1 - ramp(d, .12, .45);
            if (rw > .05) { if (E.field(e.cam, x - rr - 20, y - rr * .6 - 20, x + rr + 20, y + rr * .6 + 20, T)) { for (let i = 0; i < 60; i++) { const a = i * TAU / 60; E.blob(x + cos(a) * rr, y + sin(a) * rr * .6, 3 + 7 * rw, 3 + 5 * rw, .28 + .45 * rw, 1); } E.paint(g, BLUE); } stroke(g, oval(x, y, rr), 2, '#bdeaff'); }
            g.globalAlpha = 1 - ramp(d, .1, .35); for (let i = 0; i < 4; i++) { const a = i * PI / 4 + .4, r = 30 + 60 * out(ramp(d, 0, .2)); stroke(g, [[ex - cos(a) * r, ey - sin(a) * r], [ex + cos(a) * r, ey + sin(a) * r]], 2, '#8fd8ff'); } g.globalAlpha = 1;
            if (d < .07) SWORDS.pix.star(g, ex, ey, 24, '#ffffff', .25, '#5ec0ff');
            motes(g, ex, ey, 0, 90 + 200 * out(ramp(d, 0, .4)), 60, d, .9, 44, 500);
          },
        },
      },
    });
  }

  // ================= Yubashiri, the sword Zoro lost at Enies Lobby =================
  ITEMS.add([sword('yubashiri', 'Yubashiri', 'katana', 118, 2.6, { str: 'D', dex: 'A', tec: 'B' }, 'rare', 'A light, keen blade, given away by a man who had never seen it in better hands. It rusted to nothing in one touch, holding its owner\'s line to the end.', 'Snow Run', 'Last Stand')]);
  {
    const E = ENERGY, SNOW = E.palette(['#16294a', '#2f5288', '#5e8cc4', '#a6ccee', '#e2f2ff', '#ffffff']), PALE = '#e2f2ff', BLUE = '#2f5288';
    const MOVE = {
      snow1: { name: 'Snow Run', tone: [700, 500], m: 2.8, wu: .45, act: .14, rec: .5, stam: 28, stag: 60, knock: 120, cd: 7, dash: 180, half: 28, ahead: 130 },
      snow2: { name: 'Last Stand', tone: [200, 300], m: 4.2, wu: .8, act: .14, rec: .8, stam: 44, stag: 150, knock: 280, cd: 14, reach: 112, arc: 1.5, ahead: 80 },
    };
    const along = (R, e, half) => { const dx = e.x - R.x, dy = e.y - R.y, c = cos(R.a), s = sin(R.a), k = max(-4, min(R.d + 30, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
    // inside the half moon: near enough, on the side he faces, and no wall between
    const moon = (W, R, e, M) => { const dx = e.x - R.x, dy = e.y - R.y, d = hypot(dx, dy), off = atan2(dy, dx) - R.a; return d < M.reach + (e.r || 8) && (d < 26 || abs(atan2(sin(off), cos(off))) < M.arc) && W.clear(R.x, R.y, e.x, e.y); };
    MOVE.snow1.tick = (p, mv, dt, W) => {
      const M = MOVE.snow1; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        let n = 0; for (const e of W.targets()) if (along(G, e, M.half)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W.freeze(.12); W.shake(6); }
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12); }
    };
    MOVE.snow1.see = (W, q, S) => {
      const M = MOVE.snow1, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.dash * gone, y = q.y - sin(a) * M.dash * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      if (S.near) { W.noise(.45, .2, 5200); W.tone(2100, .12, 'triangle', .1, -900); W.tone(120, .3, 'sine', .16, -50); W.shake(4); }
      return { ...S, k: 'snow1', x, y, d, dur: 1.15 };
    };
    MOVE.snow2.tick = (p, mv, dt, W) => {
      const M = MOVE.snow2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const R = { x: p.x, y: p.y, a: p.face }; let n = 0; for (const e of W.targets()) if (moon(W, R, e, M)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; } if (n) { W.freeze(.18); W.shake(10); }
    };
    MOVE.snow2.see = (W, q, S) => {
      if (S.near) { W.noise(.4, .3, 3000); W.tone(1500, .25, 'sawtooth', .07, -1100); W.tone(62, .55, 'sine', .26, -28); W.tone(784, .8, 'triangle', .09, -200); W.shake(7); }
      return { ...S, k: 'snow2', x: q.x, y: q.y, dur: 1.05 };
    };
    // square flakes, drifting down
    const flake = (g, x, y, z, col = '#ffffff') => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    // one half moon round (ox, oy): soul and blade are the same curve, sharp at both ends
    const halfMoon = (g, e, T, ox, oy, a, r, a0, a1, w, die, trail) => {
      const at = (ang, rr = r) => [ox + cos(a + ang) * rr, oy + sin(a + ang) * rr];
      if (E.field(e.cam, ox - r - 40, oy - r - 40, ox + r + 40, oy + r + 40, T)) {
        for (let i = 0; i <= 44; i++) { const k = i / 44, ang = a0 + (a1 - a0) * k, t = sin(PI * k), [px, py] = at(ang); E.blob(px, py, 3 + w * t * (1 - die * .5), 3 + w * t * (1 - die * .5), .8 - .4 * die, .9 + 1.8 * die);
          if (trail > 0) for (let j = 1; j <= 3; j++) { const [qx, qy] = at(ang - .06 * j, r - j * 13); E.blob(qx, qy, (7 - j) * t * trail + 2, (7 - j) * t * trail + 2, .55 - .1 * j, 1.4 + die); } }
        E.paint(g, SNOW);
      }
      const bw = w * .85 * (1 - die); if (bw < 1) return;
      const P = []; for (let i = 0; i <= 22; i++) { const k = i / 22; P.push(at(a0 + (a1 - a0) * k, r + 2 + bw * .5 * sin(PI * k))); } for (let i = 22; i >= 0; i--) { const k = i / 22; P.push(at(a0 + (a1 - a0) * k, r + 2 - bw * .5 * sin(PI * k))); }
      poly(g, P, PALE, BLUE); stroke(g, Array.from({ length: 23 }, (_, i) => at(a0 + (a1 - a0) * i / 22, r + 2)), bw > 7 ? 4 : 2, '#ffffff');
    };
    SWORDS.add({
      moves: MOVE, by: { yubashiri: ['snow1', 'snow2'] },
      casts: {
        // low over the sheath, then gone behind the drawn blade
        snow1: [[0, {}], [.5, { r: [-3, 7], ang: 168, l: [-2, 8], lean: 4, crouch: 5, wide: 9 }], [1, { r: [-6, 7], ang: 176, l: [-4, 8], lean: 8, crouch: 7, wide: 12 }], [1.15, { r: [14, 1], ang: -4, l: [-8, 4], lean: 13, crouch: 5, wide: 13 }], [2.3, { r: [13, 2], ang: 6, l: [-7, 5], lean: 9, crouch: 4, wide: 11 }], [3, {}]],
        // both hands, high behind the head, and down across everything in front
        snow2: [[0, {}], [.5, { r: [-4, -8], ang: -125, l: [-1, -6], lean: -6, wide: 9 }], [1, { r: [-6, -10], ang: -145, l: [-3, -8], lean: -9, crouch: 3, wide: 11 }], [1.18, { r: [13, 3], ang: 42, l: [8, 3], lean: 12, crouch: 6, wide: 13 }], [2.4, { r: [10, 5], ang: 58, l: [6, 5], lean: 7, crouch: 4, wide: 11 }], [3, {}]],
      },
      draw: {
        snow1charge: {
          dim: (e) => .28 * ramp(e.t, 0, MOVE.snow1.wu),
          // snow gathers at the sheath
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.snow1.wu), c = cos(q.face), x = q.x - c * 8, y = q.y - HIP + 6;
            if (E.field(e.cam, x - 50, y - 40, x + 50, y + 30, now / 1000)) { for (let i = 0; i < 10; i++) { const k = (rnd(i + 3) + e.t * 1.6) % 1; E.blob(x + (rnd(i + 4) - .5) * 44 * (1 - k), y + 8 - 14 * k, (6 - 3 * k) * u + 1, (6 - 3 * k) * u + 1, .7 - .35 * k, 1); } E.paint(g, SNOW); }
            if (u > .65) SWORDS.pix.star(g, x + c * 6, y - 2, 5 + 8 * ramp(u, .65, 1), '#ffffff', .2, BLUE);
          },
        },
        // the blade held high, cold light running up it
        snow2charge: {
          dim: (e) => .38 * ramp(e.t, 0, MOVE.snow2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.snow2.wu), c = cos(q.face), x = q.x - c * 8, y = q.y - HIP - 14;
            if (E.field(e.cam, x - 70, y - 70, x + 70, y + 60, now / 1000)) { for (let i = 0; i < 16; i++) { const k = (rnd(i + 30) + e.t * 1.5) % 1, a = rnd(i + 31) * TAU, r = 52 * (1 - k) * (.5 + u * .5); E.blob(x + cos(a) * r, y + sin(a) * r * .8, 2 + 4 * k * u, 2 + 4 * k * u, .45 + .4 * k, .8); } E.blob(x, y, 9 * u + 2, 9 * u + 2, .4 + .6 * u, 1.3); E.paint(g, SNOW); }
            if (u > .75) SWORDS.pix.star(g, x - c * 8, y - 10, 5 + 10 * ramp(u, .75, 1), '#ffffff', .1, BLUE);
          },
        },
        // the snow plume: a long cut, and the snow thrown up all along behind him
        snow1: {
          dim: (e) => .3 * (1 - ramp(e.t, .4, 1)),
          flash: (e) => .1 * (1 - ramp(e.t, 0, .08)),
          over(g, e, now) {
            const c = cos(e.a), s = sin(e.a), T = now / 1000, run = (e.d + 30) * out(ramp(e.t, 0, MOVE.snow1.act)), die = ramp(e.t, .45, 1.05), at = (u, up = 0) => [e.x + c * u, e.y + s * u - up];
            const [ax, ay] = at(0), [bx, by] = at(run);
            if (die < 1 && run > 12 && E.field(e.cam, min(ax, bx) - 40, min(ay, by) - 90, max(ax, bx) + 40, max(ay, by) + 24, T)) {
              for (let i = 0; i <= 60; i++) { const k = i / 60, u = run * k; if (k < die * .7) continue;
                // the plume rises just after he has gone by, highest in the middle, then falls back
                const age = e.t - MOVE.snow1.act * k, rise = out(ramp(age, 0, .2)) * (1 - ramp(age, .35, .95)), h = 5 + 40 * sin(PI * k) * (.55 + .85 * rnd(i)) * rise, [px, py] = at(u);
                E.blob(px, py - 2 - h * .4, 6, h * .6 + 2, .34 + .28 * k - .2 * die, 1.4 + die); E.blob(px, py - HIP + 2, 7, (3 + 4 * k) * (1 - die) + 1, .95 - .5 * die, .6); }
              E.paint(g, SNOW);
            }
            const w = 8 * (1 - ramp(e.t, .25, .7)); if (w >= 1 && run > 12) { const [x0, y0] = at(run * ramp(e.t, .2, .7) * .8, HIP - 2), [x1, y1] = at(run + 16, HIP - 2); blade(g, x0, y0, x1, y1, w, PALE, BLUE, '#ffffff'); }
            if (e.t < .3) SWORDS.pix.star(g, bx, by - HIP + 2, 15 * (1 - ramp(e.t, .1, .3)) + 3, '#ffffff', .2, BLUE);
            for (let i = 0; i < 46; i++) { const k = rnd(i + 5), age = e.t - MOVE.snow1.act * k - .04; if (age < 0 || age > .5 + .5 * rnd(i + 6)) continue; const [px, py] = at((e.d + 30) * k); flake(g, px + (rnd(i + 7) - .5) * 34 * (age + .3), py - 14 - 36 * rnd(i + 8) * sin(PI * k) - 30 * out(ramp(age, 0, .25)) + 46 * age * age, rnd(i + 9) < .3 ? 4 : 2); }
          },
        },
        // the huge half moon: one cleave, everything in front of him
        snow2: {
          dim: (e) => .4 * (1 - ramp(e.t, .35, .95)),
          flash: (e) => .14 * (1 - ramp(e.t, 0, .1)),
          over(g, e, now) {
            const M = MOVE.snow2, T = now / 1000, k = out(ramp(e.t, 0, M.act)), die = ramp(e.t, .4, .95), fly = 14 * out(ramp(e.t, M.act, .7)), c = cos(e.a), s = sin(e.a);
            // mirrored when he faces left, so that it still comes down from above
            const flip = c < -.01 ? -1 : 1, a0 = -1.5 * flip, a1 = a0 + 3 * flip * k, ox = e.x + c * (8 + fly), oy = e.y - HIP + s * (8 + fly);
            if (die < 1 && k > .05) halfMoon(g, e, T, ox, oy, e.a, M.reach - 22 + 10 * die, a0, a1, 17, die, 1 - ramp(e.t, .2, .6));
            if (e.t < .12) SWORDS.pix.star(g, e.x + c * 70, e.y - HIP + s * 70, 30 * (1 - e.t * 6), '#ffffff', .25, BLUE);
            for (let i = 0; i < 56; i++) { const age = e.t - M.act * rnd(i + 11); if (age < 0 || age > .45 + .45 * rnd(i + 12)) continue; const ang = e.a + (rnd(i + 13) - .5) * 2.9, r = M.reach - 24 + 70 * out(ramp(age, 0, .4)) * rnd(i + 14); flake(g, e.x + cos(ang) * r, e.y - HIP + sin(ang) * r + 40 * age * age, rnd(i + 15) < .3 ? 4 : 2, i % 4 ? '#ffffff' : '#a6ccee'); }
          },
        },
      },
    });
  }

  // ================= Shodai Kitetsu, the first and worst of the cursed Kitetsu (Saint Nusjuro's) =================
  ITEMS.add([sword('shodaikitetsu', 'Shodai Kitetsu', 'katana', 152, 3.4, { str: 'C', dex: 'A', tec: 'A' }, 'legendary', 'One of the 12 Supreme Grade swords, and the oldest of the cursed Kitetsu. It is cold to hold, and colder to be near.', 'Frost Cut', 'Ghost Charge')]);
  {
    const E = ENERGY, ICE = E.palette(['#0c0a2c', '#24346c', '#3a86b4', '#72d6dc', '#caf8f2', '#ffffff']), PALE = '#caf8f2', DK = '#24346c';
    const MOVE = {
      frost1: { name: 'Frost Cut', tone: [900, 600], m: 2.6, wu: .42, act: .16, rec: .5, stam: 26, stag: 70, knock: 90, cd: 6, reach: 150, half: 34, ahead: 110 },
      frost2: { name: 'Ghost Charge', tone: [160, 420], m: 4.4, wu: .7, act: .22, rec: .7, stam: 42, stag: 130, knock: 260, cd: 14, dash: 200, half: 32, ahead: 150 },
    };
    const along = (R, e, half) => { const dx = e.x - R.x, dy = e.y - R.y, c = cos(R.a), s = sin(R.a), k = max(-4, min(R.d + 24, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
    const bits = (g, x, y, i, z = rnd(i * 7) < .3 ? 4 : 2) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], i % 3 ? '#ffffff' : '#72d6dc', null);
    MOVE.frost1.tick = (p, mv, dt, W) => {
      const M = MOVE.frost1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const G = { x: p.x, y: p.y, a: p.face, d: split(W, p.x, p.y, p.face, M.reach) };
      let n = 0; for (const e of W.targets()) if (along(G, e, M.half)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W.freeze(.14); W.shake(6); }
    };
    MOVE.frost1.see = (W, q, S) => {
      const d = split(W, q.x, q.y, S.a, MOVE.frost1.reach);
      if (S.near) { W.noise(.22, .2, 7200); W.tone(2600, .18, 'triangle', .09, -1200); W.tone(1760, .5, 'sine', .05, 300); W.tone(100, .3, 'sine', .16, -40); W.shake(4); }
      return { ...S, k: 'frost1', x: q.x, y: q.y, d, dur: .95 };
    };
    MOVE.frost2.tick = (p, mv, dt, W) => {
      const M = MOVE.frost2; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        let n = 0; for (const e of W.targets()) if (along(G, e, M.half)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W.freeze(.18); W.shake(9); }
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .15); }
    };
    MOVE.frost2.see = (W, q, S) => {
      const M = MOVE.frost2, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.dash * gone, y = q.y - sin(a) * M.dash * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      if (S.near) { W.noise(.6, .26, 2200); W.tone(220, .7, 'sawtooth', .09, 260); W.tone(58, .6, 'sine', .26, -24); W.tone(1480, .6, 'triangle', .06, -500); W.shake(8); }
      return { ...S, k: 'frost2', x, y, d, dur: 1.05 };
    };
    SWORDS.add({
      moves: MOVE, by: { shodaikitetsu: ['frost1', 'frost2'] },
      casts: {
        // drawn back low across the body, then one level sweep
        frost1: [[0, {}], [.5, { r: [-4, 4], ang: 160, l: [-2, 7], lean: -2, crouch: 3, wide: 8 }], [1, { r: [-7, 3], ang: 170, l: [-4, 7], lean: -4, crouch: 4, wide: 10 }], [1.2, { r: [14, 1], ang: -20, l: [-8, 4], lean: 10, crouch: 3, wide: 12 }], [2.3, { r: [10, -3], ang: -55, l: [-6, 5], lean: 5, wide: 9 }], [3, {}]],
        // the point drawn back by the head, then all of him behind it
        frost2: [[0, {}], [.5, { r: [-5, -2], ang: 4, l: [8, -1], lean: -4, crouch: 5, wide: 10 }], [1, { r: [-8, -3], ang: 2, l: [10, -3], lean: -7, crouch: 8, wide: 13 }], [1.2, { r: [15, 0], ang: 0, l: [-9, 3], lean: 14, crouch: 6, wide: 15 }], [2.3, { r: [14, 1], ang: 4, l: [-8, 4], lean: 10, crouch: 4, wide: 12 }], [3, {}]],
      },
      draw: {
        frost1charge: {
          dim: (e) => .32 * ramp(e.t, 0, MOVE.frost1.wu),
          // cold breathing off the blade
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.frost1.wu), c = cos(q.face), x = q.x - c * 10, y = q.y - HIP + 2;
            if (E.field(e.cam, x - 50, y - 50, x + 50, y + 30, now / 1000)) { for (let i = 0; i < 11; i++) { const k = (rnd(i + 3) + e.t * 1.3) % 1; E.blob(x - c * 20 * rnd(i + 4) + (rnd(i) - .5) * 14, y + 8 - 24 * k, (7 - 4 * k) * u + 1, (9 - 5 * k) * u + 1, .6 - .4 * k, 1.3); } E.paint(g, ICE); }
            if (u > .65) SWORDS.pix.star(g, x - c * 8, y - 1, 5 + 8 * ramp(u, .65, 1), '#ffffff', .2, DK);
          },
        },
        // the ghost fire gathers round him
        frost2charge: {
          dim: (e) => .42 * ramp(e.t, 0, MOVE.frost2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.frost2.wu), x = q.x, y = q.y;
            if (E.field(e.cam, x - 60, y - 100, x + 60, y + 24, now / 1000)) { for (let i = 0; i < 22; i++) { const k = (rnd(i + 30) + e.t * 1.4) % 1, sx = (rnd(i + 31) - .5) * 52; E.blob(x + sx * (1 - k * .5), y + 4 - 62 * k * u, (9 - 6 * k) * u + 1, (15 - 9 * k) * u + 1, .66 - .4 * k, 1.5); } E.paint(g, ICE); }
            if (u > .75) SWORDS.pix.star(g, x - cos(q.face) * 8, y - HIP - 3, 5 + 10 * ramp(u, .75, 1), '#ffffff', .1, DK);
          },
        },
        // the frozen crescent: it flies out and leaves its frost hanging behind it
        frost1: {
          dim: (e) => .34 * (1 - ramp(e.t, .35, .9)),
          flash: (e) => .1 * (1 - ramp(e.t, 0, .08)),
          over(g, e, now) {
            const T = now / 1000, k = out(ramp(e.t, 0, .24)), die = ramp(e.t, .4, .9), run = 26 + (e.d - 26) * k, c = cos(e.a), s = sin(e.a); if (die >= 1) return;
            const ox = e.x + c * (run - 40), oy = e.y - HIP + s * (run - 40), at = (a, r) => [ox + cos(e.a + a) * r, oy + sin(e.a + a) * r], R = 48 * (1 - .15 * die);
            if (E.field(e.cam, ox - 150, oy - 150, ox + 150, oy + 150, T)) {
              const tail = 11 * min(1, run / 90);
              for (let i = 0; i <= 34; i++) { const q = i / 34, a = -1.25 + 2.5 * q, t = sin(PI * q); E.blob(...at(a, R), 4 + 10 * t * (1 - die), 4 + 10 * t * (1 - die), .85 - .45 * die, .8 + 2 * die); for (let j = 1; j <= 7; j++) E.blob(...at(a, R - j * tail), 10 - j, 7 - j * .6, (.62 - .06 * j) * (t * .5 + .5) * (1 - die * .3), 1.6 + die); }
              E.paint(g, ICE);
            }
            const w = 10 * (1 - die); if (w >= 1) { blade(g, ...at(-1.25, R), ...at(0, R + 4), w, PALE, DK, '#ffffff'); blade(g, ...at(0, R + 4), ...at(1.25, R), w, PALE, DK, '#ffffff'); }
            for (let i = 0; i < 40; i++) { const u = rnd(i + 5), age = e.t - .24 * u; if (age < 0 || age > .35 + .45 * rnd(i + 6)) continue; const far = 20 + (e.d - 20) * u, side = (rnd(i + 7) - .5) * 80; bits(g, e.x + c * far - s * side, e.y - HIP + s * far + c * side + 30 * age * age, i); }
          },
        },
        // the ghost comet: he charges wrapped in cold fire
        frost2: {
          dim: (e) => .42 * (1 - ramp(e.t, .4, 1)),
          flash: (e) => .12 * (1 - ramp(e.t, 0, .1)),
          over(g, e, now) {
            const M = MOVE.frost2, T = now / 1000, k = ramp(e.t, 0, M.act), die = ramp(e.t, .4, 1), c = cos(e.a), s = sin(e.a); if (die >= 1) return;
            const head = e.d * k + 34 * out(ramp(e.t, 0, .1)), tail = -20 + (head - 40) * die * .8, at = (u, side = 0) => [e.x + c * u - s * side, e.y - HIP + s * u + c * side];
            const [ax, ay] = at(tail), [bx, by] = at(head);
            if (E.field(e.cam, min(ax, bx) - 80, min(ay, by) - 80, max(ax, bx) + 80, max(ay, by) + 80, T)) {
              for (let i = 0; i <= 50; i++) { const q = i / 50, u = tail + (head - tail) * q, r = (3 + 31 * q * q) * (1 - die * .55), [px, py] = at(u, sin(q * 13 - e.t * 14) * 6 * (1 - q));
                E.blob(px, py, r * 1.15, r * .9, .38 + .45 * q - .2 * die, 1.6 + die); if (q > .62) E.blob(px, py, r * .6, r * .45, 1.12 - .6 * die, 1);
                // tongues streaming back off both flanks
                if (i % 4 === 0) { const d = i % 8 ? 1 : -1; for (let j = 1; j <= 7; j++) E.blob(...at(u - j * 6, d * (r * .55 + j * 3)), (12 - j * 1.3) * (1 - die * .5), (9 - j * .9) * (1 - die * .5), .56 - j * .035, .8 + die); } }
              E.paint(g, ICE);
            }
            const w = 8 * (1 - ramp(e.t, .25, .65)); if (w >= 1) blade(g, ...at(head - 46), ...at(head + 14), w, PALE, DK, '#ffffff');
            if (e.t > M.act && e.t < .45) SWORDS.pix.star(g, ...at(head + 14), 18 * (1 - ramp(e.t, M.act, .45)) + 3, '#ffffff', .2, '#3a86b4');
            for (let i = 0; i < 44; i++) { const u = rnd(i + 11), age = e.t - M.act * u; if (age < 0 || age > .4 + .5 * rnd(i + 12)) continue; const [px, py] = at(e.d * u, (rnd(i + 13) - .5) * 70); bits(g, px, py - 26 * age * rnd(i + 14), i); }
          },
        },
      },
    });
  }

  // ================= Nidai Kitetsu, the second cursed Kitetsu (Kozuki Sukiyaki's) =================
  ITEMS.add([sword('nidaikitetsu', 'Nidai Kitetsu', 'katana', 138, 3.3, { str: 'C', dex: 'A', tec: 'B' }, 'epic', 'A Great Grade cursed sword, pale purple along the edge with a hamon like blue flame. Its owners are said to die badly.', 'Blue Flame', 'Old Curse')]);
  {
    const E = ENERGY, FIRE = E.palette(['#12062e', '#2a1a7a', '#2c48d8', '#4a9cff', '#b8e8ff', '#ffffff']), CURSE = E.palette(['#0e0318', '#2c0a4a', '#5a1c92', '#8c3cd0', '#c89cff', '#f4e8ff']), PALE = '#eadcff', DK = '#2a1a7a';
    const MOVE = {
      nidai1: { name: 'Blue Flame', tone: [500, 800], m: 2.8, wu: .45, act: .15, rec: .55, stam: 28, stag: 70, knock: 80, cd: 7, reach: 170, pillar: 38, ahead: 110 },
      nidai2: { name: 'Old Curse', tone: [140, 300], m: 4, wu: .75, act: .2, rec: .75, stam: 44, stag: 140, knock: 240, cd: 14, reach: 140, half: 34, ahead: 80 },
    };
    // where the pillar rises: under the nearest enemy he is facing, or at a sword's throw ahead
    const aim = (W, x, y, a) => {
      let best = null, near = MOVE.nidai1.reach;
      for (const n of W.enemies()) { if (n.alive === false) continue; const d = hypot(n.x - x, n.y - y), off = abs(atan2(sin(atan2(n.y - y, n.x - x) - a), cos(atan2(n.y - y, n.x - x) - a))); if (d < near && off < .7 && W.clear(x, y, n.x, n.y)) { near = d; best = n; } }
      if (best) return [best.x, best.y]; const d = split(W, x, y, a, 110); return [x + cos(a) * d, y + sin(a) * d];
    };
    // the straight road the curse strikes down
    const along = (R, e, half) => { const dx = e.x - R.x, dy = e.y - R.y, c = cos(R.a), s = sin(R.a), k = max(-4, min(R.d, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
    MOVE.nidai1.tick = (p, mv, dt, W) => {
      const M = MOVE.nidai1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const [x, y] = aim(W, p.x, p.y, p.face); let n = 0;
      for (const e of W.targets()) if (hypot(e.x - x, e.y - y) < M.pillar + (e.r || 8) && W.clear(x, y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill' }, p.face); n++; } if (n) { W.freeze(.13); W.shake(6); }
    };
    MOVE.nidai1.see = (W, q, S) => {
      const [tx, ty] = aim(W, q.x, q.y, S.a);
      if (S.near) { W.noise(.5, .24, 1600); W.tone(2000, .1, 'triangle', .09, -700); W.tone(180, .6, 'sawtooth', .07, 220); W.tone(80, .4, 'sine', .2, -30); W.shake(5); }
      return { ...S, k: 'nidai1', x: q.x, y: q.y, tx, ty, dur: 1.1 };
    };
    MOVE.nidai2.tick = (p, mv, dt, W) => {
      const M = MOVE.nidai2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      // it comes down a moment after it is loosed
      const G = { x: p.x, y: p.y, a: p.face, d: split(W, p.x, p.y, p.face, M.reach) };
      SWORDS.after(M.act, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (along(G, e, M.half)) { W2.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W2.freeze(.17); W2.shake(10); } });
    };
    MOVE.nidai2.see = (W, q, S) => {
      if (S.near) { W.noise(.7, .3, 1100); W.tone(110, .9, 'sawtooth', .1, -50); W.tone(55, .7, 'sine', .28, -22); W.tone(622, .8, 'triangle', .07, -260); W.shake(8); }
      const d = split(W, q.x, q.y, S.a, MOVE.nidai2.reach);
      if (S.near) W.later(MOVE.nidai2.act, () => { W.noise(.4, .26, 3000); W.tone(1200, .2, 'square', .08, -800); });
      return { ...S, k: 'nidai2', x: q.x, y: q.y, d, dur: 1.25 };
    };
    const bits = (g, x, y, i, col, z = rnd(i * 7) < .3 ? 4 : 2) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], i % 3 ? '#ffffff' : col, null);
    SWORDS.add({
      moves: MOVE, by: { nidaikitetsu: ['nidai1', 'nidai2'] },
      casts: {
        // blade low, then one slanting cut upward
        nidai1: [[0, {}], [.5, { r: [-2, 8], ang: 135, l: [-3, 6], lean: 3, crouch: 4, wide: 8 }], [1, { r: [-4, 9], ang: 145, l: [-4, 6], lean: 5, crouch: 6, wide: 11 }], [1.2, { r: [13, -4], ang: -48, l: [-8, 4], lean: 9, crouch: 2, wide: 11 }], [2.3, { r: [9, -6], ang: -70, l: [-6, 5], lean: 3, wide: 8 }], [3, {}]],
        // the blade raised point down before him, then driven into the ground
        nidai2: [[0, {}], [.5, { r: [6, -6], ang: 92, l: [6, -5], lean: -2, wide: 8 }], [1, { r: [7, -9], ang: 90, l: [7, -8], lean: -4, wide: 9 }], [1.18, { r: [8, 6], ang: 90, l: [8, 5], lean: 8, crouch: 9, wide: 13 }], [2.4, { r: [8, 6], ang: 90, l: [8, 5], lean: 6, crouch: 8, wide: 12 }], [3, {}]],
      },
      draw: {
        nidai1charge: {
          dim: (e) => .32 * ramp(e.t, 0, MOVE.nidai1.wu),
          // blue flame wakes along the low blade
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.nidai1.wu), c = cos(q.face), x = q.x - c * 12, y = q.y - HIP + 9;
            if (E.field(e.cam, x - 50, y - 60, x + 50, y + 26, now / 1000)) { for (let i = 0; i < 12; i++) { const k = (rnd(i + 3) + e.t * 1.7) % 1; E.blob(x - c * 22 * rnd(i + 4) + c * 8, y + 4 - 26 * k, (7 - 4 * k) * u + 1, (10 - 5 * k) * u + 1, .66 - .4 * k, 1.5); } E.paint(g, FIRE); }
            if (u > .65) SWORDS.pix.star(g, x - c * 8, y + 2, 5 + 8 * ramp(u, .65, 1), '#ffffff', .2, DK);
          },
        },
        // the curse gathers round him
        nidai2charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.nidai2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.nidai2.wu), c = cos(q.face), x = q.x - c * 14, y = q.y;
            if (E.field(e.cam, x - 70, y - 140, x + 70, y + 30, now / 1000)) { for (let i = 0; i < 26; i++) { const k = (rnd(i + 9) + e.t * 1.4) % 1; E.blob(x + (rnd(i) - .5) * 40 * (1 - k * .5), y + 3 - 44 * k * u, (10 - 6 * k) * u + 1, (16 - 9 * k) * u + 1, .62 - .34 * k, 1.6); } E.blob(x, y + 2, 20 * u + 2, 9 * u + 2, .5 + .3 * u, 1.4); E.paint(g, CURSE); }
            if (u > .75) SWORDS.pix.star(g, q.x + c * 8, q.y - HIP - 9, 5 + 10 * ramp(u, .75, 1), '#ffffff', .1, '#5a1c92');
          },
        },
        // one cut, and a pillar of blue fire erupts under the one who is cut
        nidai1: {
          dim: (e) => .36 * (1 - ramp(e.t, .6, 1.05)),
          flash: (e) => .11 * (1 - ramp(e.t, 0, .08)),
          over(g, e, now) {
            const T = now / 1000, x = e.tx, y = e.ty, rise = out(ramp(e.t, 0, .18)), die = ramp(e.t, .6, 1.05), line = 1 - ramp(e.t, .08, .3);
            if (line > 0) { g.globalAlpha = line; stroke(g, [[e.x + cos(e.a) * 12, e.y - HIP], [x, y - HIP]], 2, PALE); g.globalAlpha = 1; }
            if (die < 1) {
              const H = 104 * rise;
              if (E.field(e.cam, x - 70, y - 150, x + 70, y + 30, T)) {
                for (let i = 0; i <= 30; i++) { const k = i / 30, h = H * k + 40 * die * k, r = (4 + 19 * (1 - k) + 4 * rnd(i + floor(T * 12))) * (1 - die * .75); E.blob(x + sin(k * 10 - e.t * 14) * 6 * k, y + 2 - h, r, r * 1.3, .52 + .4 * (1 - k) - .3 * die, 1.7 + die); }
                E.blob(x, y + 2, 36 * rise * (1 - die) + 2, 13 * rise * (1 - die) + 2, .82, 1.1); E.paint(g, FIRE);
              }
              const w = 8 * (1 - ramp(e.t, .2, .55)); if (w >= 1) blade(g, x - 38, y + 6, x + 36, y - 42, w, PALE, DK, '#ffffff');
            }
            if (e.t < .12) SWORDS.pix.star(g, x, y - HIP, 26 * (1 - e.t * 7), '#ffffff', .2, '#4a9cff');
            for (let i = 0; i < 38; i++) { const age = e.t - .3 * rnd(i + 5); if (age < 0 || age > .4 + .45 * rnd(i + 6)) continue; bits(g, x + (rnd(i + 7) - .5) * (30 + 50 * age), y - 8 - 40 * rnd(i + 8) - 110 * age, i, '#4a9cff'); }
          },
        },
        // the curse goes straight down the line of the cut, one body of dark fire from his blade to where it lands
        nidai2: {
          dim: (e) => .48 * (1 - ramp(e.t, .7, 1.2)),
          flash: (e) => { const d = e.t - MOVE.nidai2.act; return d >= 0 ? .13 * (1 - ramp(d, 0, .1)) : 0; },
          over(g, e, now) {
            const M = MOVE.nidai2, T = now / 1000, c = cos(e.a), s = sin(e.a), reachOut = out(ramp(e.t, 0, M.act)), die = ramp(e.t, .65, 1.2), d = max(30, e.d - 14);
            // `u` ahead of him, at the height of the blade, `side` across the line
            const at = (u, side = 0) => [e.x + c * u - s * side, e.y - HIP + s * u + c * side];
            const tip = at(d);
            if (die < 1) {
              if (E.field(e.cam, e.x - d - 70, e.y - d - 90, e.x + d + 70, e.y + d + 60, T)) {
                const N = round(40 * reachOut);
                for (let i = 0; i <= N; i++) { const k = i / 40, [px, py] = at(6 + (d - 6) * k, sin(k * 11 - e.t * 14) * 4 * sin(PI * k)); const r = (8 + 9 * k + 3 * sin(PI * k)) * (1 - die * .7); E.blob(px, py, r * 1.15, r, .56 + .3 * k - .2 * die, 1.6 + die);
                  // flames licking off it, as they did off the arch
                  if (i % 3 === 1) { const h = (12 + 14 * rnd(i + floor(T * 12))) * (1 - die * .5); E.blob(px - c * 5, py - h * .55, r * .45, h * .6, .54 - .3 * die, 1.5); } }
                if (reachOut >= 1) { E.blob(...tip, 24 * (1 - die * .7), 21 * (1 - die * .7), .95 - .3 * die, 1.6 + die); E.blob(...tip, 10 * (1 - die) + 2, 10 * (1 - die) + 2, 1.2, 1); }
                E.paint(g, CURSE);
              }
              const w = 7 * (1 - ramp(e.t, .35, .7)); if (w >= 1 && reachOut > .5) blade(g, ...at(8), ...at(14 + (d + 2) * reachOut), w, PALE, '#2c0a4a', '#ffffff');
            }
            const hit = e.t - M.act;
            if (hit >= 0 && hit < .12) SWORDS.pix.star(g, ...tip, 34 * (1 - hit * 6), '#ffffff', .2, '#8c3cd0');
            for (let i = 0; i < 56; i++) { const age = e.t - M.act * rnd(i + 11); if (age < 0 || age > .45 + .45 * rnd(i + 12)) continue; const [px, py] = at((d + 14) * rnd(i + 13), (rnd(i + 14) - .5) * 40); bits(g, px, py - 50 * age, i, '#c89cff'); }
          },
        },
      },
    });
  }

  // ================= Raiu, the long sword of Shiryu of the Rain =================
  ITEMS.add([sword('raiu', 'Raiu', 'katana', 144, 4.2, { str: 'B', dex: 'A', tec: 'B' }, 'epic', 'A very long nodachi with a red flower at the root of the blade. Its owner can cut a room full of men before the first knows he is there.', 'Unseen Cut', 'Downpour')]);
  {
    const E = ENERGY, STORM = E.palette(['#04050c', '#121a34', '#2a3a62', '#52749e', '#a8cce4', '#ffffff']), RED = E.palette(['#0e0106', '#3a040e', '#7c0a1c', '#cc1a2c', '#ff7462', '#fff0e8']), PALE = '#eef4ff', INK = '#121a34';
    const MOVE = {
      raiu1: { name: 'Unseen Cut', tone: [300, 200], hush: true, m: 3, wu: .42, act: .1, rec: .55, stam: 30, stag: 70, knock: 90, cd: 8, dash: 190, half: 28, click: .16, ahead: 130 },
      // the storm comes round him three times, one and a half each
      raiu2: { name: 'Downpour', tone: [180, 500], m: 1.5, wu: .7, act: .15, rec: .6, stam: 45, stag: 55, knock: 12, cd: 15, area: 108, beats: [.2, .45, .7], ahead: 0 },
    };
    // the storm lies round him on an oval of ground
    const RY = .58;
    const along = (R, e, half) => { const dx = e.x - R.x, dy = e.y - R.y, c = cos(R.a), s = sin(R.a), k = max(-4, min(R.d + 24, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
    MOVE.raiu1.tick = (p, mv, dt, W) => {
      const M = MOVE.raiu1; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        SWORDS.after(M.click, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (along(G, e, M.half)) { W2.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W2.freeze(.14); W2.shake(7); } });
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .15); }
    };
    MOVE.raiu1.see = (W, q, S) => {
      const M = MOVE.raiu1, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.dash * gone, y = q.y - sin(a) * M.dash * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      const on = W.enemies().filter((n) => n.alive !== false && along({ x, y, a, d }, n, M.half)).map((n) => ({ n, x: n.x, y: n.y }));
      if (S.near) { W.noise(.18, .1, 900); W.later(M.click, () => { W.noise(.2, on.length ? .3 : .1, 5200); W.tone(2400, .09, 'sawtooth', .08, -1600); W.tone(75, .35, 'sine', .22, -30); if (on.length) W.shake(5); }); }
      return { ...S, k: 'raiu1', x, y, d, on, q, dur: 1.05 };
    };
    MOVE.raiu2.tick = (p, mv, dt, W) => {
      const M = MOVE.raiu2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      for (const at of M.beats) SWORDS.after(at, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - p.x, (e.y - p.y) / RY) < M.area + (e.r || 8) && W2.clear(p.x, p.y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; } if (n) { W2.freeze(.05); W2.shake(5); } });
    };
    MOVE.raiu2.see = (W, q, S) => {
      const M = MOVE.raiu2;
      if (S.near) { W.noise(1.2, .22, 1800); W.tone(60, 1, 'sine', .22, -20); for (const at of M.beats) W.later(at, () => { W.noise(.2, .24, 4600); W.tone(1400, .12, 'triangle', .07, -900); }); W.shake(6); }
      return { ...S, k: 'raiu2', x: q.x, y: q.y, q, dur: 1.4 };
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    SWORDS.add({
      moves: MOVE, by: { raiu: ['raiu1', 'raiu2'] },
      casts: {
        // the long blade held low behind him; then he is past, and it is out to the side
        raiu1: [[0, {}], [.5, { r: [-4, 6], ang: 165, l: [-2, 8], lean: 4, crouch: 4, wide: 8 }], [1, { r: [-7, 6], ang: 176, l: [-4, 8], lean: 8, crouch: 6, wide: 11 }], [1.2, { r: [13, 0], ang: -10, l: [-8, 4], lean: 11, crouch: 4, wide: 12 }], [2.3, { r: [11, 5], ang: 30, l: [-6, 6], lean: 4, wide: 8 }], [3, {}]],
        // one hand raising it straight to the sky, then pointing
        raiu2: [[0, {}], [.5, { r: [3, -8], ang: -92, l: [-4, 7], lean: -3, wide: 8 }], [1, { r: [3, -11], ang: -90, l: [-5, 7], lean: -5, wide: 10 }], [1.2, { r: [13, -2], ang: -12, l: [-7, 5], lean: 7, crouch: 3, wide: 11 }], [2.4, { r: [12, 0], ang: -6, l: [-6, 6], lean: 4, wide: 9 }], [3, {}]],
      },
      draw: {
        // the dark takes him
        raiu1charge: {
          dim: (e) => .42 * ramp(e.t, 0, MOVE.raiu1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.raiu1.wu), x = q.x, y = q.y;
            if (u > .55) q.unseen = performance.now() + 40;
            if (E.field(e.cam, x - 50, y - 70, x + 50, y + 24, now / 1000)) { for (let i = 0; i < 16; i++) { const k = (rnd(i + 9) + e.t * 1.5) % 1; E.blob(x + (rnd(i) - .5) * 30, y + 2 - 36 * k, (9 - 5 * k) * u + 1, (12 - 7 * k) * u + 1, .5 - .2 * k, 1.8); } E.paint(g, STORM); }
          },
        },
        raiu2charge: {
          dim: (e) => .46 * ramp(e.t, 0, MOVE.raiu2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.raiu2.wu), c = cos(q.face), x = q.x + c * 3, y = q.y - HIP - 30;
            if (E.field(e.cam, x - 60, y - 60, x + 60, y + 40, now / 1000)) { for (let i = 0; i < 12; i++) { const k = (rnd(i + 30) + e.t * 1.4) % 1, a = rnd(i + 31) * TAU, r = 46 * (1 - k) * (.5 + u * .5); E.blob(x + cos(a) * r, y + sin(a) * r * .6, 3 + 5 * k * u, 2 + 4 * k * u, .36 + .3 * k, 1.2); } E.blob(x, y, 12 * u + 2, 7 * u + 2, .5 + .3 * u, 1.6); E.paint(g, STORM); }
            if (u > .75) SWORDS.pix.star(g, x, y, 5 + 10 * ramp(u, .75, 1), '#ffffff', .1, '#2a3a62');
          },
        },
        // shadow and cross: a smear of dark where he went, then the red X on each one
        raiu1: {
          dim: (e) => .42 * (1 - ramp(e.t, .55, 1)),
          flash: (e) => { const d = e.t - MOVE.raiu1.click; return d >= 0 ? .12 * (1 - ramp(d, 0, .08)) : 0; },
          over(g, e, now) {
            const M = MOVE.raiu1, T = now / 1000, c = cos(e.a), s = sin(e.a), run = e.d * out(ramp(e.t, 0, M.act)), fade = ramp(e.t, .3, .85), d = e.t - M.click;
            if (e.t < .2 && e.q) e.q.unseen = performance.now() + 40;
            if (fade < 1 && run > 8) {
              const x1 = e.x + c * run, y1 = e.y + s * run;
              if (E.field(e.cam, min(e.x, x1) - 30, min(e.y, y1) - 40, max(e.x, x1) + 30, max(e.y, y1) + 20, T)) { for (let i = 0; i <= 44; i++) { const k = i / 44; if (k < fade * .9) continue; const w = sin(k * 9 - e.t * 10) * 5; E.blob(e.x + c * run * k - s * w, e.y - HIP + 6 + s * run * k + c * w, 8, (3 + 11 * k) * (1 - fade) + 1, .3 + .25 * k, 1.8 + fade); } E.paint(g, STORM); }
            }
            if (d < 0) return;
            const marks = e.on.length ? e.on : [{ x: e.x + c * e.d * .7, y: e.y + s * e.d * .7 }];
            for (const o of marks) {
              if (o.n && o.n.alive !== false) { o.x = o.n.x; o.y = o.n.y; }
              const x = o.x, y = o.y - 18, k = out(ramp(d, 0, .06)), die = ramp(d, .28, .65); if (die >= 1) continue;
              if (E.field(e.cam, x - 40, y - 40, x + 40, y + 40, T)) { E.blob(x, y, 18 * k * (1 - die) + 2, 18 * k * (1 - die) + 2, 1 - .4 * die, 1.4 + 2 * die); E.paint(g, RED); }
              // the X is one body: four points and four notches between them, never two blades laid across each other
              const w = 8.5 * (1 - die);
              if (w >= 1) {
                const tips = [[-44, -36], [44, -36], [44, 34], [-44, 34]], notch = [[0, -1.25], [1.45, 0], [0, 1.25], [-1.45, 0]];
                const star = (len, thick) => tips.flatMap(([tx, ty], i) => [[x + tx * len * k, y + ty * len * k], [x + notch[(i) % 4][0] * thick, y + notch[(i) % 4][1] * thick]]);
                poly(g, star(1, w), '#ff7462', '#3a040e'); poly(g, star(.86, w * .46), '#ffffff', null);
              }
              if (d < .09) SWORDS.pix.star(g, x, y, 24 * (1 - d * 7), '#ffffff', .1, '#cc1a2c');
              // sparks thrown off the four points, and embers that hang and rise
              for (let i = 0; i < 24; i++) { const life = .22 + .25 * rnd(i + 60); if (d > life) continue; const m = i % 4, tx = m === 1 || m === 2 ? 1 : -1, ty = m < 2 ? -1 : 1, far = 34 + 90 * d * (1 + rnd(i + 61)); dot(g, x + tx * far + (rnd(i + 62) - .5) * 18, y + ty * far * .8 + (rnd(i + 63) - .5) * 18, i % 3 ? '#ff7462' : '#ffffff', d < life * .5 ? 4 : 2); }
              for (let i = 0; i < 22; i++) { const age = d - .2 * rnd(i + 70); if (age < 0 || age > .35 + .35 * rnd(i + 71)) continue; dot(g, x + (rnd(i + 72) - .5) * 76 + sin(age * 9 + i) * 4, y + (rnd(i + 73) - .5) * 52 - 46 * age, i % 3 ? '#cc1a2c' : '#52749e', rnd(i + 74) < .35 ? 4 : 2); }
              for (let i = 0; i < 44; i++) { const life = .3 + .35 * rnd(i + 40); if (d > life) continue; const a = rnd(i + 41) * TAU, v = 50 + 130 * rnd(i + 42); dot(g, x + cos(a) * v * d + c * 60 * d, y + sin(a) * v * d * .8 + 190 * d * d, i % 4 ? '#c4101c' : '#7a0810', rnd(i + 43) < .3 ? 4 : 2); }
            }
          },
        },
        // the turning storm: one spiral of storm water winding out round him, a blade riding at its head
        raiu2: {
          dim: (e) => .46 * (1 - ramp(e.t, .95, 1.4)),
          flash: (e) => { let f = 0; for (const at of MOVE.raiu2.beats) { const d = e.t - at; if (d >= 0) f = max(f, .08 * (1 - ramp(d, 0, .08))); } return f; },
          over(g, e, now) {
            const M = MOVE.raiu2, T = now / 1000, die = ramp(e.t, .85, 1.4); if (die >= 1) return;
            if (e.q && e.q.x !== undefined && e.t < .2) { e.x = e.q.x; e.y = e.q.y; }
            const grow = out(ramp(e.t, 0, .6)), spin = e.t * 9 + e.a, x = e.x, y = e.y - 4;
            // k runs from the heart of the spiral to its head
            const TURN = 8.2, at = (k) => { const a = spin - (1 - k) * TURN, r = (20 + (M.area - 16) * k) * (.45 + .55 * grow) + 14 * die; return [x + cos(a) * r, y + sin(a) * r * RY]; };
            if (E.field(e.cam, x - M.area - 50, y - M.area, x + M.area + 50, y + M.area, T)) {
              for (let i = 0; i <= 96; i++) { const k = i / 96, [px, py] = at(k), r = (4 + 12 * k) * (1 - die * .7); E.blob(px, py, r, r * .85, .34 + .5 * k - .25 * die, 1.4 + 2 * die);
                // spray standing off the outer arm
                if (i % 5 === 2 && k > .4) { const h = (10 + 18 * rnd(i + floor(T * 12))) * k * (1 - die); E.blob(px, py - h * .5, r * .45, h * .6 + 1, .46 - .2 * die, 1.5); } }
              E.paint(g, STORM);
            }
            g.globalAlpha = 1 - die; stroke(g, Array.from({ length: 73 }, (_, i) => at(i / 72)), 2, PALE); g.globalAlpha = 1;
            const w = 11 * (1 - die); if (w >= 1) blade(g, ...at(.87), ...at(1.04), w, PALE, INK, '#ffffff');
            if (e.t < .12) SWORDS.pix.star(g, x + cos(e.a) * 12, y - HIP, 24 * (1 - e.t * 7), '#ffffff', .1, '#2a3a62');
            for (let i = 0; i < 54; i++) { const age = e.t - .85 * rnd(i + 11); if (age < 0 || age > .25 + .3 * rnd(i + 12)) continue; const a = rnd(i + 13) * TAU + age * 5, r = (30 + M.area * .8 * rnd(i + 14)) * (.6 + .4 * grow) + 70 * age; dot(g, x + cos(a) * r, y + sin(a) * r * RY - 8 - 40 * age + 120 * age * age, i % 3 ? '#a8cce4' : '#ffffff', rnd(i + 15) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= Kazemachi, the sword of the Dark King, Silvers Rayleigh =================
  ITEMS.add([sword('kazemachi', 'Kazemachi', 'katana', 146, 3.4, { str: 'B', dex: 'A', tec: 'A' }, 'epic', 'The blade of the Roger Pirates\' first mate. It waits, quietly, until the wind is right.', 'Waiting Wind', 'Dark King')]);
  {
    const E = ENERGY, WIND = E.palette(['#161c26', '#3c4c60', '#718a9e', '#b4cad6', '#eaf6f8', '#ffffff']), KING = E.palette(['#05060a', '#141824', '#343c4e', '#76839a', '#c4cfde', '#ffffff']), PALE = '#eef8fa', INK = '#1a2230', SILVER = '#e4ecf8', BLACK = '#08040c';
    const MOVE = {
      wind1: { name: 'Waiting Wind', tone: [900, 500], hush: true, m: 2.8, wu: .6, act: .14, rec: .55, stam: 30, stag: 70, knock: 200, cd: 7, reach: 200, half: 30, ahead: 130 },
      wind2: { name: 'Dark King', tone: [90, 200], m: 4.6, wu: .85, act: .15, rec: .85, stam: 48, stag: 170, knock: 300, cd: 16, dome: 114, ahead: 0 },
    };
    const along = (R, e, half) => { const dx = e.x - R.x, dy = e.y - R.y, c = cos(R.a), s = sin(R.a), k = max(-4, min(R.d, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
    // the dome stands on an oval of ground
    const RY = .62;
    MOVE.wind1.tick = (p, mv, dt, W) => {
      const M = MOVE.wind1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const G = { x: p.x, y: p.y, a: p.face, d: split(W, p.x, p.y, p.face, M.reach) };
      let n = 0; for (const e of W.targets()) if (along(G, e, M.half)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W.freeze(.12); W.shake(6); }
    };
    MOVE.wind1.see = (W, q, S) => {
      const d = split(W, q.x, q.y, S.a, MOVE.wind1.reach);
      if (S.near) { W.noise(.55, .28, 1400); W.tone(1500, .2, 'triangle', .08, -900); W.tone(95, .35, 'sine', .18, -40); W.shake(4); }
      return { ...S, k: 'wind1', x: q.x, y: q.y, d, dur: .9 };
    };
    MOVE.wind2.tick = (p, mv, dt, W) => {
      const M = MOVE.wind2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      let n = 0; for (const e of W.targets()) if (hypot(e.x - p.x, (e.y - p.y) / RY) < M.dome + (e.r || 8) && W.clear(p.x, p.y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; } if (n) { W.freeze(.2); W.shake(12); }
    };
    MOVE.wind2.see = (W, q, S) => {
      if (S.near) { W.noise(.6, .34, 900); W.tone(48, .9, 'sine', .32, -18); W.tone(130, .5, 'sawtooth', .1, -70); W.tone(1900, .15, 'square', .06, -1300); W.shake(10); }
      return { ...S, k: 'wind2', x: q.x, y: q.y, dur: 1.25 };
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    // black lightning with a silver heart
    const zap = (g, x0, y0, x1, y1, seed) => { const P = [[x0, y0]]; for (let i = 1; i < 6; i++) { const k = i / 6; P.push([x0 + (x1 - x0) * k + (rnd(i + seed) - .5) * 22, y0 + (y1 - y0) * k + (rnd(i + seed + 9) - .5) * 22]); } P.push([x1, y1]); stroke(g, P, 4, BLACK); stroke(g, P, 2, SILVER); };
    SWORDS.add({
      moves: MOVE, by: { kazemachi: ['wind1', 'wind2'] },
      casts: {
        // he only stands and waits, the point low; then one thrust
        wind1: [[0, {}], [.5, { r: [-1, 8], ang: 70, l: [-2, 8], wide: 7 }], [1, { r: [-7, 3], ang: 2, l: [6, 2], lean: -4, crouch: 4, wide: 10 }], [1.2, { r: [15, 0], ang: 0, l: [-9, 4], lean: 12, crouch: 4, wide: 13 }], [2.3, { r: [14, 1], ang: 2, l: [-8, 5], lean: 8, wide: 10 }], [3, {}]],
        // the blade raised in both hands, then its point driven into the ground
        wind2: [[0, {}], [.5, { r: [4, -8], ang: 92, l: [4, -7], lean: -3, wide: 9 }], [1, { r: [5, -12], ang: 90, l: [5, -11], lean: -6, wide: 11 }], [1.18, { r: [8, 6], ang: 90, l: [8, 5], lean: 8, crouch: 9, wide: 14 }], [2.4, { r: [8, 6], ang: 90, l: [8, 5], lean: 6, crouch: 8, wide: 13 }], [3, {}]],
      },
      draw: {
        // the air comes to him
        wind1charge: {
          dim: (e) => .36 * ramp(e.t, 0, MOVE.wind1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.wind1.wu), x = q.x, y = q.y - HIP;
            if (E.field(e.cam, x - 80, y - 50, x + 80, y + 40, now / 1000)) { for (let i = 0; i < 18; i++) { const k = (rnd(i + 5) + e.t * 1.3) % 1, a = rnd(i + 6) * TAU + e.t * 6 + k * 3, r = 58 * (1 - k) + 8; E.blob(x + cos(a) * r, y + 6 + sin(a) * r * .5, 3 + 5 * k * u, 2 + 3 * k * u, .34 + .4 * k, 1.3); } E.paint(g, WIND); }
            if (u > .75) SWORDS.pix.star(g, x + cos(q.face) * 14, y, 5 + 8 * ramp(u, .75, 1), '#ffffff', .1, '#3c4c60');
          },
        },
        // black and silver gathering on the raised blade
        wind2charge: {
          dim: (e) => .52 * ramp(e.t, 0, MOVE.wind2.wu * .8),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.wind2.wu), c = cos(q.face), x = q.x - c * 9, y = q.y - HIP - 16, T = now / 1000;
            if (E.field(e.cam, x - 90, y - 90, x + 90, y + 80, T)) { for (let i = 0; i < 24; i++) { const k = (rnd(i + 30) + e.t * 1.5) % 1, a = rnd(i + 31) * TAU, r = 66 * (1 - k) * (.5 + u * .5); E.blob(x + cos(a) * r, y + sin(a) * r * .8, 2 + 6 * k * u, 2 + 6 * k * u, .36 + .3 * k, 1.3); } E.blob(x, y, 14 * u + 2, 14 * u + 2, .5 + .55 * u, 1.6); E.paint(g, KING); }
            if (u > .45) for (let i = 0; i < 3; i++) { const a = rnd(i + floor(T * 14)) * TAU, r = 20 + 30 * u; zap(g, x, y, x + cos(a) * r, y + sin(a) * r, i + floor(T * 14)); }
            if (u > .8) SWORDS.pix.star(g, x - c * 8, y - 10, 6 + 12 * ramp(u, .8, 1), '#ffffff', .1, '#c4cfde');
          },
        },
        // the wind lance: one gust driven straight out, thickest at its head
        wind1: {
          dim: (e) => .36 * (1 - ramp(e.t, .35, .85)),
          flash: (e) => .1 * (1 - ramp(e.t, 0, .08)),
          over(g, e, now) {
            const M = MOVE.wind1, T = now / 1000, c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, M.act)), die = ramp(e.t, .35, .85); if (die >= 1) return;
            const head = 16 + (e.d - 16) * k, tail = 12 + (head - 40) * die * .8, at = (u, side = 0) => [e.x + c * u - s * side, e.y - HIP + s * u + c * side];
            const [ax, ay] = at(tail), [bx, by] = at(head);
            if (head - tail > 12 && E.field(e.cam, min(ax, bx) - 40, min(ay, by) - 40, max(ax, bx) + 40, max(ay, by) + 40, T)) {
              for (let i = 0; i <= 50; i++) { const q = i / 50, [px, py] = at(tail + (head - tail) * q, sin(q * 16 - e.t * 26) * 4 * (1 - die)); const r = (4 + 20 * q * q) * (1 - die * .6); E.blob(px, py, 5 + 8 * q, r, .4 + .45 * q - .2 * die, 1.5 + die); }
              E.paint(g, WIND);
            }
            g.globalAlpha = 1 - die; for (const m of [-1, 0, 1]) stroke(g, Array.from({ length: 25 }, (_, i) => { const q = i / 24; return at(tail + 4 + (head - tail - 4) * q, m * 24 * q * (1 - die * .3) + sin(q * 9 + m - e.t * 18) * 3); }), 2, '#ffffff'); g.globalAlpha = 1;
            const w = 8 * (1 - ramp(e.t, .2, .55)); if (w >= 1) blade(g, ...at(tail), ...at(head + 16), w, PALE, INK, '#ffffff');
            if (e.t < .3) SWORDS.pix.star(g, ...at(head + 16), 16 * (1 - ramp(e.t, .1, .3)) + 3, '#ffffff', .2, '#3c4c60');
            for (let i = 0; i < 50; i++) { const u = rnd(i + 5), age = e.t - M.act * u; if (age < 0 || age > .3 + .4 * rnd(i + 6)) continue; const [px, py] = at(20 + (e.d - 10) * u + 60 * age, (rnd(i + 7) - .5) * (30 + 110 * age)); dot(g, px, py - 10 * age, i % 3 ? '#b4cad6' : '#ffffff', rnd(i + 8) < .3 ? 4 : 2); }
          },
        },
        // the Haki dome: the King's will bursts out of him on every side, lightning running from him to its skin
        wind2: {
          dim: (e) => .55 * (1 - ramp(e.t, .6, 1.2)),
          flash: (e) => .18 * (1 - ramp(e.t, 0, .12)),
          over(g, e, now) {
            const M = MOVE.wind2, T = now / 1000, k = out(ramp(e.t, 0, M.act + .07)), die = ramp(e.t, .65, 1.2), x = e.x, y = e.y + 4, R = 20 + (M.dome - 24) * k + 12 * die, H = R * .86;
            const cap = (a, m = 1) => [x + cos(a) * R * m, y + sin(a) * H * m], foot = (a) => [x + cos(a) * R, y + sin(a) * R * RY];
            if (die < 1) {
              if (E.field(e.cam, x - R - 40, y - H - 40, x + R + 40, y + R * RY + 30, T)) {
                for (let i = 0; i <= 64; i++) { const a = PI + i * PI / 64; E.blob(...cap(a), 9 * (1 - die * .6), 9 * (1 - die * .6), .74 - .28 * die, 1.6 + die); E.blob(...cap(a, .82), 13 * (1 - die * .7), 13 * (1 - die * .7), .4 - .1 * die, 1.8); }
                for (let i = 0; i < 64; i++) { const a = i * TAU / 64; E.blob(...foot(a), 8 * (1 - die * .6), 5 * (1 - die * .5), .68 - .28 * die, 1.2 + die); }
                E.blob(x, y - 6, 22 * (1 - die) + 2, 14 * (1 - die) + 2, .9 - .3 * die, 1.5); E.paint(g, KING);
              }
              g.globalAlpha = 1 - die; stroke(g, Array.from({ length: 41 }, (_, i) => cap(PI + i * PI / 40, 1.04)), 2, SILVER); g.globalAlpha = 1;
              // every bolt starts at him and ends on the dome
              if (e.t < .8) { const f = floor(T * 14); for (let i = 0; i < 6; i++) { const front = i % 3 === 2, a = front ? rnd(i + f) * PI : PI + (i + rnd(i + f + 4)) * PI / 6, [px, py] = front ? foot(a) : cap(a); zap(g, x, y - HIP, px, py, i + f); } }
            }
            if (e.t < .12) SWORDS.pix.star(g, x + cos(e.a) * 8, y - 8, 44 * (1 - e.t * 6), '#ffffff', .25, '#c4cfde');
            const rr = M.dome * (.3 + 1.25 * out(ramp(e.t, 0, .45))); if (e.t < .5) { g.globalAlpha = 1 - ramp(e.t, .15, .5); stroke(g, Array.from({ length: 49 }, (_, i) => [x + cos(i * TAU / 48) * rr, y + sin(i * TAU / 48) * rr * RY]), 2, SILVER); g.globalAlpha = 1; }
            for (let i = 0; i < 70; i++) { const age = e.t - .4 * rnd(i + 11); if (age < 0 || age > .45 + .5 * rnd(i + 12)) continue; const a = rnd(i + 13) * TAU, r = R * (.75 + .45 * rnd(i + 14)); dot(g, x + cos(a) * r, y + sin(a) * r * RY - 10 - 80 * age * rnd(i + 15), i % 3 ? '#c4cfde' : '#ffffff', rnd(i + 16) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= Yamabiko and Kamakiri, the two axes of Scopper Gaban =================
  ITEMS.add([sword('gabanaxes', 'Yamabiko and Kamakiri', 'daggers', 150, 5.2, { str: 'A', dex: 'B', tec: 'B' }, 'legendary', 'The two war axes of the Roger Pirates\' third man, one in each hand: the echo and the mantis.', 'Mantis Chop', 'Echo')]);

  {
    const E = ENERGY, MANTIS = E.palette(['#081204', '#1a340a', '#346414', '#66a824', '#c0ec66', '#ffffff']), ECHO = E.palette(['#140804', '#3c1a08', '#76360e', '#c4661a', '#ffc258', '#fff8e0']), PALE = '#f0ffd8', DK = '#1a340a';
    const MOVE = {
      mantis1: { name: 'Mantis Chop', tone: [300, 500], m: 3, wu: .45, act: .12, rec: .55, stam: 30, stag: 90, knock: 60, cd: 7, lunge: 46, reach: 44, half: 66, ahead: 70 },
      // the blow lands once and comes back twice: three rings, a little more than one and a half each
      mantis2: { name: 'Echo', tone: [110, 260], m: 1.7, wu: .8, act: .14, rec: .75, stam: 48, stag: 70, knock: 16, cd: 15, rings: [44, 84, 124], beats: [0, .28, .56], ahead: 0 },
    };
    const RY = .55;
    // where both axes come down, and the ground that shakes round it
    const bite = (R, e, M) => { const x = R.x + cos(R.a) * M.reach, y = R.y + sin(R.a) * M.reach; return hypot(e.x - x, (e.y - y) * 1.3) < M.half + (e.r || 8) || hypot(e.x - R.x, e.y - R.y) < 24; };
    MOVE.mantis1.tick = (p, mv, dt, W) => {
      const M = MOVE.mantis1; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.lunge), t: 0 };
        SWORDS.after(M.act, (W2) => { if (p.state === 'dead') return; const R = { x: G.x + cos(G.a) * G.d, y: G.y + sin(G.a) * G.d, a: G.a }; let n = 0; for (const e of W2.targets()) if (bite(R, e, M) && W2.clear(R.x, R.y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W2.freeze(.14); W2.shake(8); } });
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; }
    };
    MOVE.mantis1.see = (W, q, S) => {
      const M = MOVE.mantis1, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.lunge * gone, y = q.y - sin(a) * M.lunge * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.lunge) : M.lunge;
      if (S.near) { W.noise(.16, .2, 3600); W.later(M.act, () => { W.noise(.2, .3, 1800); W.tone(1600, .1, 'square', .08, -900); W.tone(80, .35, 'sine', .24, -34); W.shake(5); }); }
      return { ...S, k: 'mantis1', x: x + cos(a) * d, y: y + sin(a) * d, dur: .95 };
    };
    MOVE.mantis2.tick = (p, mv, dt, W) => {
      const M = MOVE.mantis2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y;
      // each ring takes whoever stands inside it as it passes
      M.beats.forEach((at, i) => { const hit = (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - x, (e.y - y) / RY) < M.rings[i] + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(.07); W2.shake(6 + i * 2); } }; if (at) SWORDS.after(at, hit); else hit(W); });
    };
    MOVE.mantis2.see = (W, q, S) => {
      const M = MOVE.mantis2;
      if (S.near) M.beats.forEach((at, i) => { const ring = () => { W.noise(.45, .3 - i * .07, 700); W.tone(70, .5, 'sine', .28 - i * .06, -26); W.tone(520, .35, 'triangle', .1 - i * .025, -180); W.shake(9 - i * 2); }; if (at) W.later(at, ring); else ring(); });
      return { ...S, k: 'mantis2', x: q.x, y: q.y, dur: 1.55 };
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    // a torn-off bit of ground: a stepped lump, never a plain square
    const chip = (g, x, y, z, ink, col) => { dot(g, x - 2, y, ink, z + 2); dot(g, x + 2, y - 2, ink, z + 2); dot(g, x, y, col, z - 2); dot(g, x + 2, y - 2, col, z - 2); };
    SWORDS.add({
      moves: MOVE, by: { gabanaxes: ['mantis1', 'mantis2'] },
      casts: {
        // both raised over his head, then both brought down together
        mantis1: [[0, {}], [.5, { r: [2, -10], ang: -80, l: [-3, -10], lean: -4, wide: 10 }], [1, { r: [0, -13], ang: -105, l: [-6, -12], lean: -8, crouch: 2, wide: 12 }], [1.16, { r: [13, 6], ang: 50, l: [9, 6], lean: 12, crouch: 8, wide: 13 }], [2.3, { r: [12, 7], ang: 58, l: [8, 7], lean: 8, crouch: 7, wide: 12 }], [3, {}]],
        // both high over his head, then both into the ground
        mantis2: [[0, {}], [.5, { r: [2, -10], ang: -80, l: [-3, -10], lean: -4, wide: 10 }], [1, { r: [0, -13], ang: -105, l: [-6, -12], lean: -8, crouch: 2, wide: 12 }], [1.16, { r: [11, 8], ang: 72, l: [6, 8], lean: 11, crouch: 10, wide: 15 }], [2.4, { r: [10, 8], ang: 76, l: [6, 8], lean: 8, crouch: 9, wide: 14 }], [3, {}]],
      },
      draw: {
        mantis1charge: {
          dim: (e) => .32 * ramp(e.t, 0, MOVE.mantis1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.mantis1.wu), x = q.x, y = q.y - HIP - 22;
            if (E.field(e.cam, x - 60, y - 40, x + 60, y + 40, now / 1000)) { for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const k = (rnd(i + 5 + m) + e.t * 1.6) % 1; E.blob(x + m * 22 + (rnd(i + m) - .5) * 12, y + 8 - 24 * k, (6 - 3 * k) * u + 1, (9 - 5 * k) * u + 1, .62 - .38 * k, 1.4); } E.paint(g, MANTIS); }
            if (u > .7) for (const m of [-1, 1]) SWORDS.pix.star(g, x + m * 22, y - 4, 4 + 7 * ramp(u, .7, 1), '#ffffff', .2, DK);
          },
        },
        mantis2charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.mantis2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.mantis2.wu), x = q.x, y = q.y - HIP - 24;
            if (E.field(e.cam, x - 80, y - 60, x + 80, y + 70, now / 1000)) { for (let i = 0; i < 22; i++) { const k = (rnd(i + 30) + e.t * 1.4) % 1, a = rnd(i + 31) * TAU, r = 58 * (1 - k) * (.5 + u * .5); E.blob(x + cos(a) * r, y + sin(a) * r * .7, 2 + 5 * k * u, 2 + 5 * k * u, .42 + .38 * k, 1); } E.blob(x, y, 12 * u + 2, 9 * u + 2, .45 + .55 * u, 1.4); E.paint(g, ECHO); }
            if (u > .75) SWORDS.pix.star(g, x, y, 6 + 11 * ramp(u, .75, 1), '#ffffff', .1, '#76360e');
          },
        },
        // the great wedge: both axes come down as one blade of light, the ground splits ahead and is flung up in two wings
        mantis1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .6, 1)),
          over(g, e, now) {
            const M = MOVE.mantis1, T = now / 1000, c = cos(e.a), s = sin(e.a), x = e.x + c * M.reach, y = e.y + s * M.reach + 4, fall = ramp(e.t, 0, M.act), d = e.t - M.act, die = ramp(e.t, .45, .95);
            if (die >= 1) return;
            if (d >= 0 && d < .07) { g.globalAlpha = .85; E.burst(g, x, y - 8, '#0a1c04', '#c0ec66', e.cam[0], e.cam[1], 7); g.globalAlpha = 1; }
            const foot = y - 130 * (1 - fall * fall), top = foot - 190, thin = 1 - die;
            if (E.field(e.cam, x - 190, y - 260, x + 190, y + 90, T)) {
              // the wedge: widest near its head, a point where it bites
              for (let i = 0; i <= 44; i++) { const k = i / 44, w = (34 * min(1, k * 5) * (1 - k * k * k) + 4) * thin, Y = top + (foot - top) * k; E.blob(x, Y, w * 1.18 + 2, 9, .52, 1 + 1.6 * die); E.blob(x, Y, w * .86 + 2, 9, .78 - .2 * die, .8 + die); E.blob(x, Y, w * .46 + 2, 9, 1.15 - .5 * die, .3); }
              for (const m of [-1, 1]) E.arc(E.bolt([x + m * 30 * thin, top + 30], [x, foot], T, m + 3, 17 * thin, 5 * thin, 2), 1 - .4 * die);
              if (d >= 0) {
                const go = out(ramp(d, 0, .16));
                // the ground split ahead of the blow, with two branches off it
                for (const [turn, len, r] of [[0, 120, 10], [.62, 78, 6], [-.62, 78, 6]]) { const L = len * go; E.arc(E.bolt([x, y], [x + cos(e.a + turn) * L, y + sin(e.a + turn) * L * .7], 0, turn * 5 + 2, 9, r * thin + 1, 2), 1.05 - .4 * die); }
                // two wings thrown up from the bite, one body with the wedge
                for (const m of [-1, 1]) for (let i = 0; i <= 34; i++) { const q = i / 34 * go, X = x + m * 128 * q, Y = y - 70 * sin(q * PI * .62) * (.4 + .6 * q) - 16 * die * q, r = (22 * (1 - q) + 3) * thin; E.blob(X, Y, r * 1.5 + 2, r * 1.25 + 2, .55 - .1 * die, 1.5 + die); E.blob(X, Y, r * .8 + 2, r * .65 + 2, .86 - .35 * die - .2 * q, .7 + die); }
                E.blob(x, y - 6, 40 * thin * (1 - ramp(d, 0, .3) * .5) + 2, 22 * thin + 2, 1.2 - .7 * ramp(d, .05, .4), 1);
              }
              E.paint(g, MANTIS);
            }
            if (d < 0) return;
            if (d >= .07 && d < .16) SWORDS.pix.star(g, x, y - 8, 46 * (1 - (d - .07) * 8), '#ffffff', .2, '#346414');
            // clods of earth and green sparks
            for (let i = 0; i < 26; i++) { const life = .35 + .35 * rnd(i + 50); if (d > life) continue; const vx = (rnd(i + 51) - .5) * 300, vy = 110 + 150 * rnd(i + 52), X = x + vx * d, Y = y - vy * d + 330 * d * d, z = rnd(i + 53) < .3 ? 6 : 4; chip(g, X, Y, z, '#1c1206', i % 2 ? '#7a5a30' : '#a07c46'); }
            for (let i = 0; i < 60; i++) { const life = .25 + .45 * rnd(i + 40); if (d > life) continue; const vx = (rnd(i + 41) - .5) * 380, vy = 40 + 240 * rnd(i + 42); dot(g, x + vx * d, y - vy * d + 250 * d * d, i % 3 ? '#c0ec66' : '#ffffff', rnd(i + 43) < .3 ? 4 : 2); }
          },
        },
        // the ground echo: the blow, and the same wall of force coming back twice more, each one wider
        mantis2: {
          dim: (e) => .6 * ramp(e.t, 0, .06) * (1 - ramp(e.t, 1.1, 1.55)),
          flash: (e) => { let f = 0; MOVE.mantis2.beats.forEach((at, i) => { const d = e.t - at; if (i && d >= 0) f = max(f, .09 * (1 - ramp(d, 0, .08))); }); return f; },
          over(g, e, now) {
            const M = MOVE.mantis2, T = now / 1000, x = e.x, y = e.y + 6, done = ramp(e.t, 1.05, 1.55); if (done >= 1) return;
            if (e.t < .07) { g.globalAlpha = .85; E.burst(g, x, y, '#1c0a02', '#ffc258', e.cam[0], e.cam[1], 23); g.globalAlpha = 1; }
            const R0 = M.rings[2], at3 = (a, R) => [x + cos(a) * R, y + sin(a) * R * RY];
            if (E.field(e.cam, x - R0 - 40, y - R0 * RY - 170, x + R0 + 40, y + R0 * RY + 40, T)) {
              // the cracks: from where the axes went in, out as far as the ring has got
              let far = 0; M.beats.forEach((at, i) => { const d = e.t - at; if (d >= 0) far = max(far, M.rings[i] * (.3 + .7 * out(ramp(d, 0, .18)))); });
              for (let j = 0; j < 7; j++) { const a = j * TAU / 7 + .35; E.arc(E.bolt([x, y], at3(a, far * (.85 + .2 * rnd(j))), 0, j + 4, 10, 8 * (1 - done) + 1, 2), 1 - .25 * ramp(e.t, .5, 1.1) - .3 * done); }
              M.beats.forEach((at, i) => {
                const d = e.t - at; if (d < 0) return;
                const R = M.rings[i] * (.2 + .8 * out(ramp(d, 0, .18))), die = ramp(d, .3, .85); if (die >= 1) return;
                for (let j = 0; j < 90; j++) {
                  const a = j * TAU / 90, [X, Y] = at3(a, R), peak = rnd(floor(j / 3) * 7 + i * 31), h = (10 + 40 * peak * peak) * (1.25 - i * .15) * (1 - die) * min(1, .4 + d * 6);
                  E.blob(X, Y - h * .45, 9 * (1 - die * .4), h * .62 + 2, .55 - .25 * die, 1.3 + die);
                  E.blob(X, Y - h * .2, 7 * (1 - die * .5), h * .3 + 2, .82 - .5 * die, .8 + die);
                  E.blob(X, Y, 7, 5, 1.2 - 1.3 * ramp(d, 0, .55), .4);
                }
              });
              // the heart: a column thrown straight up, that falls back into the ground
              const up = out(ramp(e.t, 0, .14)) * (1 - ramp(e.t, .35, .95));
              if (up > .03) for (let i = 0; i <= 24; i++) { const k = i / 24, Y = y - 150 * up * k, w = (26 * (1 - k * .85)) * up + 2; E.blob(x, Y, w * 1.5 + 2, 10, .55, 1.6); E.blob(x, Y, w + 2, 10, .82 - .2 * k, .9); E.blob(x, Y, w * .4 + 2, 10, 1.18 - .5 * k, .3); }
              E.paint(g, ECHO);
            }
            // rocks torn loose as each ring passes, and embers
            for (let i = 0; i < 36; i++) { const b = i % 3, age = e.t - M.beats[b], life = .4 + .25 * rnd(i + 12); if (age < 0 || age > life) continue; const [X, Y0] = at3(rnd(i + 13) * TAU, M.rings[b] * (.7 + .35 * rnd(i + 14))), Y = Y0 - (120 + 110 * rnd(i + 15)) * age + 330 * age * age, z = rnd(i + 16) < .3 ? 6 : 4; chip(g, X, Y, z, '#140804', i % 2 ? '#6e5a4a' : '#9a8070'); }
            for (let i = 0; i < 90; i++) { const b = i % 3, age = e.t - M.beats[b]; if (age < 0 || age > .35 + .4 * rnd(i + 22)) continue; const [X, Y] = at3(rnd(i + 23) * TAU, M.rings[b] * (.5 + .6 * rnd(i + 24))); dot(g, X, Y - (70 + 120 * rnd(i + 25)) * age + 160 * age * age, i % 4 ? '#ffc258' : '#fff8e0', rnd(i + 26) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= Oto and Kogarashi, the two swords of Shiki the Golden Lion =================
  ITEMS.add([sword('shikiswords', 'Oto and Kogarashi', 'daggers', 152, 4.8, { str: 'B', dex: 'A', tec: 'B' }, 'legendary', 'The pair of blades of Shiki the Golden Lion, one in each hand.', 'Slash Wave', 'Shishi Senjindani')]);

  {
    const E = ENERGY, GOLD = E.palette(['#1a1004', '#4a2c06', '#8a5a0a', '#d89a18', '#ffdc58', '#fffbe0']), INK = '#4a2c06', HOT = '#fffbe0';
    const MOVE = {
      shiki1: { name: 'Slash Wave', tone: [420, 900], m: 2.9, wu: .42, act: .14, rec: .5, stam: 30, stag: 70, knock: 40, cd: 7, far: 210, fly: .42, wide: 40, ahead: 120 },
      // many small cuts while the dome closes, one great one as it bursts
      shiki2: { name: 'Shishi Senjindani', tone: [160, 700], m: .5, wu: .8, act: .14, rec: .9, stam: 50, stag: 20, knock: 0, cd: 16, far: 90, r: 74, cuts: 7, gap: .11, last: 2, ahead: 90, hush: 1 },
    };
    const RY = .78;
    MOVE.shiki1.tick = (p, mv, dt, W) => {
      const M = MOVE.shiki1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = reach(W, x, y, a, M.far), done = new Set();
      // the wave takes each one once, as its front gets to them
      const step = (W2, i) => { if (p.state === 'dead') return; const at = 16 + (d - 16) * i / 10; let n = 0; for (const e of W2.targets()) { if (done.has(e)) continue; const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (along > -8 && along < at + 18 && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { done.add(e); W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.09); W2.shake(6); } };
      step(W, 0); for (let i = 1; i <= 10; i++) SWORDS.after(M.fly * i / 10, (W2) => step(W2, i));
    };
    MOVE.shiki1.see = (W, q, S) => {
      const M = MOVE.shiki1, d = reach(W, q.x, q.y, S.a, M.far);
      if (S.near) { W.noise(.3, .3, 2600); W.tone(1300, .25, 'sawtooth', .09, -800); W.tone(90, .35, 'sine', .22, -30); W.shake(5); }
      return { ...S, k: 'shiki1', x: q.x, y: q.y, d, dur: M.fly + .35 };
    };
    MOVE.shiki2.tick = (p, mv, dt, W) => {
      const M = MOVE.shiki2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const d = reach(W, p.x, p.y, p.face, M.far), x = p.x + cos(p.face) * d, y = p.y + sin(p.face) * d;
      const hit = (W2, m, last) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - x, (e.y - y) / RY) < M.r + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, m, stag: last ? 120 : mv.stag, knock: last ? 70 : 0, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(last ? .14 : .02); W2.shake(last ? 10 : 2); } };
      hit(W, mv.m, false); for (let i = 1; i < M.cuts; i++) SWORDS.after(M.gap * i, (W2) => hit(W2, mv.m, false)); SWORDS.after(M.gap * M.cuts + .16, (W2) => hit(W2, M.last, true));
    };
    MOVE.shiki2.see = (W, q, S) => {
      const M = MOVE.shiki2, d = reach(W, q.x, q.y, S.a, M.far), end = M.gap * M.cuts + .16;
      if (S.near) { for (let i = 0; i < M.cuts; i++) { const cut = () => { W.noise(.09, .2, 3800 + i * 200); W.tone(900 + i * 130, .08, 'square', .05, -500); W.shake(2); }; if (i) W.later(M.gap * i, cut); else cut(); } W.later(end, () => { W.noise(.5, .35, 1200); W.tone(70, .55, 'sine', .3, -28); W.shake(10); }); }
      return { ...S, k: 'shiki2', x: q.x + cos(S.a) * d, y: q.y + sin(S.a) * d, dur: end + .55 };
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    const body = (f, w, h, n = 34, upto = 1) => { for (let i = 0; i <= n; i++) { const k = i / n * upto, t = sin(PI * i / n), [X, Y] = f(k); E.blob(X, Y, 3 + w * t, 3 + w * t, h, 1.1); } };
    // the bright blade inside a cut: one filled sliver, thick in the middle
    const sliver = (g, f, w, col = HOT, upto = 1) => { const m = 18, L = [], R = []; for (let i = 1; i < m; i++) { const u = i / m * upto, [X, Y] = f(u), [X0, Y0] = f(u - .03), [X1, Y1] = f(u + .03), d = hypot(X1 - X0, Y1 - Y0) || 1, nx = -(Y1 - Y0) / d, ny = (X1 - X0) / d, h = w * .5 * sin(PI * i / m) + 1; L.push([X + nx * h, Y + ny * h]); R.unshift([X - nx * h, Y - ny * h]); } poly(g, [f(0), ...L, f(upto), ...R], col, null); };
    SWORDS.add({
      moves: MOVE, by: { shikiswords: ['shiki1', 'shiki2'] },
      casts: {
        // arms crossed at the chest, then both swung out at once
        shiki1: [[0, {}], [.5, { r: [-3, -2], ang: 210, l: [5, -1], lean: -2, wide: 8 }], [1, { r: [-5, -4], ang: 228, l: [7, -3], lean: -5, crouch: 4, wide: 11 }], [1.2, { r: [14, 3], ang: 34, l: [-8, -4], lean: 11, crouch: 5, wide: 13 }], [2.3, { r: [12, 4], ang: 46, l: [-7, -2], lean: 7, crouch: 4, wide: 11 }], [3, {}]],
        // both swords raised and held, then flicked down
        shiki2: [[0, {}], [.5, { r: [4, -9], ang: -62, l: [-7, -8], lean: -3, wide: 10 }], [1, { r: [6, -12], ang: -78, l: [-9, -11], lean: -6, crouch: 2, wide: 12 }], [1.15, { r: [15, 0], ang: 12, l: [8, 3], lean: 9, crouch: 5, wide: 13 }], [2.5, { r: [13, 2], ang: 24, l: [7, 4], lean: 6, crouch: 4, wide: 11 }], [3, {}]],
      },
      draw: {
        shiki1charge: {
          dim: (e) => .4 * ramp(e.t, 0, MOVE.shiki1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.shiki1.wu), x = q.x, y = q.y - HIP - 4;
            if (E.field(e.cam, x - 70, y - 50, x + 70, y + 50, now / 1000)) { for (let i = 0; i < 20; i++) { const k = (rnd(i + 60) + e.t * 1.8) % 1, a = rnd(i + 61) * TAU, r = 48 * (1 - k); E.blob(x + cos(a) * r, y + sin(a) * r * .7, 2 + 6 * k * u, 2 + 5 * k * u, .4 + .4 * k, 1); } E.blob(x, y, 11 * u + 2, 9 * u + 2, .4 + .6 * u, 1.5); E.paint(g, GOLD); }
            if (u > .7) SWORDS.pix.star(g, x, y, 6 + 12 * ramp(u, .7, 1), '#ffffff', .8, INK);
          },
        },
        shiki2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.shiki2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.shiki2.wu), x = q.x, y = q.y - HIP;
            if (E.field(e.cam, x - 80, y - 110, x + 80, y + 50, now / 1000)) { for (let i = 0; i < 30; i++) { const k = (rnd(i + 70) + e.t * 1.5) % 1, m = i % 2 ? 1 : -1; E.blob(x + m * (10 + 26 * (1 - k)) + (rnd(i + 71) - .5) * 12, y + 14 - 70 * k, (7 - 3 * k) * u + 1, (12 - 6 * k) * u + 1, .68 - .4 * k, 1.4); } for (const m of [-1, 1]) E.arc(E.bolt([x, y + 12], [x + m * 24, y - 30 - 14 * u], now / 1000, m + 2, 9, 4 * u + 1, 1), u); E.paint(g, GOLD); }
            if (u > .75) for (const m of [-1, 1]) SWORDS.pix.star(g, x + m * 16, y - 30, 4 + 10 * ramp(u, .75, 1), '#ffffff', .2, INK);
          },
        },
        // two great cuts crossed into one X, flying
        shiki1: {
          dim: (e) => .4 * (1 - ramp(e.t, MOVE.shiki1.fly, MOVE.shiki1.fly + .3)),
          over(g, e, now) {
            const M = MOVE.shiki1, T = now / 1000, c = cos(e.a), s = sin(e.a), far = 16 + (e.d - 16) * ramp(e.t, 0, M.fly), die = ramp(e.t, M.fly, M.fly + .32), grow = .55 + .45 * out(ramp(e.t, 0, .1));
            if (die >= 1) return;
            const at = (u, v) => [e.x + c * u - s * v, e.y - HIP + s * u + c * v], w = 50 * grow;
            const A = curve(at(far - 44, -w), at(far + 36, 0), at(far + 30, w)), B = curve(at(far - 44, w), at(far + 36, 0), at(far + 30, -w)), [hx, hy] = at(far + 12, 0);
            if (e.t < .06) { g.globalAlpha = .8; E.burst(g, ...at(20, 0), '#1c1002', '#ffdc58', e.cam[0], e.cam[1], 41); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(e.x, hx) - 90, Math.min(e.y, hy) - 100, Math.max(e.x, hx) + 90, Math.max(e.y, hy) + 80, T)) {
              // the torn air behind it, back to the swords
              for (let i = 0; i <= 26; i++) { const k = i / 26, [X, Y] = at(14 + (far - 14) * k, 0); E.blob(X, Y, (10 + 40 * k * k) * (1 - die), (10 + 40 * k * k) * (1 - die), .3 + .12 * k - .1 * die, 1.8); }
              for (const v of [-1, 1]) E.arc(E.bolt(at(Math.max(10, far - 110), v * 10), at(far + 6, v * w * .6), T, v + 5, 10, 1, 5 * (1 - die) + 1), .95 - .3 * die);
              body(A, 24 * (1 - die * .7), .7 - .25 * die); body(B, 24 * (1 - die * .7), .7 - .25 * die); E.blob(hx, hy, 24 * (1 - die) + 2, 24 * (1 - die) + 2, 1.15 - .5 * die, 1.4 + die); E.paint(g, GOLD);
            }
            if (die < .8) { sliver(g, A, 15 * (1 - die)); sliver(g, B, 15 * (1 - die)); }
            for (let i = 0; i < 50; i++) { const born = rnd(i + 80) * M.fly, age = e.t - born; if (age < 0 || age > .3) continue; const [X, Y] = at(16 + (e.d - 16) * born / M.fly, (rnd(i + 81) - .5) * 90); dot(g, X - c * 30 * age, Y - s * 30 * age - 40 * age, i % 3 ? '#ffdc58' : '#ffffff', rnd(i + 82) < .3 ? 4 : 2); }
          },
        },
        // a thousand cuts: they weave a closed ball round them one after another, then it all bursts
        shiki2: {
          dim: (e) => { const end = MOVE.shiki2.gap * MOVE.shiki2.cuts + .16; return .66 * ramp(e.t, 0, .08) * (1 - ramp(e.t, end + .2, end + .55)); },
          flash: (e) => { const M = MOVE.shiki2, i = floor(e.t / M.gap), d = e.t - i * M.gap; return i < M.cuts ? .07 * (1 - ramp(d, 0, .05)) : 0; },
          over(g, e, now) {
            const M = MOVE.shiki2, T = now / 1000, x = e.x, y = e.y - 10, R = M.r, end = M.gap * M.cuts + .16, d = e.t - end, die = ramp(d, .05, .5); if (die >= 1) return;
            const at = (a, q = 1) => [x + cos(a) * R * q, y + sin(a) * R * RY * q];
            const cuts = []; for (let i = 0; i < M.cuts * 3; i++) { const born = i * M.gap / 3; if (e.t < born) break; const a = i * 2.399, sweep = 2.2 + rnd(i) * .8, grow = d > 0 ? 1 + .35 * out(die) : 1; cuts.push({ f: curve(at(a, grow), at(a + sweep / 2, (.15 + .9 * rnd(i + 4)) * grow), at(a + sweep, grow)), age: e.t - born, k: out(ramp(e.t - born, 0, .09)) }); }
            if (d >= 0 && d < .07) { g.globalAlpha = .85; E.burst(g, x, y, '#1c1002', '#ffdc58', e.cam[0], e.cam[1], 57); g.globalAlpha = 1; }
            const shut = ramp(e.t, 0, M.gap * M.cuts);
            if (E.field(e.cam, x - R * 2, y - R * 2, x + R * 2, y + R * 2, T)) {
              if (die < .75) for (let i = 0; i <= 96; i++) { const a = i * TAU / 96 + e.t * 3, grow = d > 0 ? 1 + .85 * out(die) : 1; if (i / 96 > ramp(e.t, 0, .3)) continue; E.blob(...at(a, grow), 13 * (1 - die) + 3, 13 * (1 - die) + 3, .5 + .1 * shut + .3 * die, 1.3); }
              if (die < .3) for (const u of cuts) body(u.f, 10 * (1 - die), .72 - .2 * ramp(u.age, .2, .6), 24, u.k);
              if (die < .5) E.blob(x, y, (8 + 22 * shut) * (1 - die) + 2, (6 + 18 * shut) * (1 - die) + 2, .9 + .25 * shut - .5 * die, 1.4);
              if (d >= 0 && die < .5) { E.blob(x, y, R * 1.3 * out(ramp(d, 0, .12)) * (1 - die) + 2, R * out(ramp(d, 0, .12)) * (1 - die) + 2, 1.2 - .8 * ramp(d, 0, .3), 1.2); for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + .2; E.arc(E.bolt([x, y], at(a, 1.6 * out(ramp(d, 0, .15))), T, j + 8, 9, 9 * (1 - die) + 1, 2), 1); } }
              E.paint(g, GOLD);
            }
            for (const u of cuts) { const w = (u.age < .1 ? 8 : max(2, 5 - u.age * 7)) * (1 - die * 2.5); if (w >= 1) sliver(g, u.f, w, u.age < .1 ? '#ffffff' : u.age < .3 ? HOT : '#ffdc58', u.k); }
            if (d < 0) return;
            if (d >= .07 && d < .18) SWORDS.pix.star(g, x, y, 60 * (1 - (d - .07) * 7), '#ffffff', .4, INK);
            for (let i = 0; i < 110; i++) { const life = .25 + .35 * rnd(i + 90); if (d > life) continue; const a = rnd(i + 91) * TAU, v = 90 + 260 * rnd(i + 92), [X, Y] = [x + cos(a) * (20 + v * d), y + sin(a) * (20 + v * d) * RY + 160 * d * d]; dot(g, X, Y, i % 3 ? '#ffdc58' : '#ffffff', rnd(i + 93) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= the twin swords of Vista, Flower Sword =================
  ITEMS.add([sword('vistaswords', 'Twin Swords of Vista', 'daggers', 148, 4.6, { str: 'B', dex: 'A', tec: 'A' }, 'legendary', 'The two long blades of the Whitebeard Pirates\' fifth commander, the swordsman of flowers.', 'Flower Cut', 'Rose Storm')]);

  {
    const E = ENERGY, ROSE = E.palette(['#16030a', '#4a0a1c', '#8a1230', '#d42a4a', '#ff8a9a', '#fff0f2']), INK = '#4a0a1c', HOT = '#fff0f2';
    const MOVE = {
      // one blade and then the other, so two hits that land almost as one
      vista1: { name: 'Flower Cut', tone: [520, 1100], m: 1.5, wu: .36, act: .12, rec: .48, stam: 28, stag: 45, knock: 26, cd: 7, lunge: 40, reach: 40, half: 48, ahead: 70 },
      vista2: { name: 'Rose Storm', tone: [220, 640], m: .55, wu: .75, act: .14, rec: .85, stam: 50, stag: 22, knock: 0, cd: 16, far: 84, r: 70, cuts: 6, gap: .13, last: 1.8, ahead: 84, hush: 1 },
    };
    const RY = .7;
    MOVE.vista1.tick = (p, mv, dt, W) => {
      const M = MOVE.vista1; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.lunge), t: 0 };
        const hit = (W2, last) => { if (p.state === 'dead') return; const x = G.x + cos(G.a) * (G.d + M.reach), y = G.y + sin(G.a) * (G.d + M.reach); let n = 0; for (const e of W2.targets()) if (hypot(e.x - x, e.y - y) < M.half + (e.r || 8) && W2.clear(G.x, G.y, e.x, e.y)) { W2.damage(e, { ...mv, knock: last ? mv.knock : 6, type: 'skill' }, G.a); n++; } if (n) { W2.freeze(last ? .12 : .05); W2.shake(last ? 7 : 4); } };
        SWORDS.after(M.act, (W2) => hit(W2, false)); SWORDS.after(M.act + .1, (W2) => hit(W2, true));
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; }
    };
    MOVE.vista1.see = (W, q, S) => {
      const M = MOVE.vista1, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.lunge * gone, y = q.y - sin(a) * M.lunge * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.lunge) : M.lunge;
      if (S.near) for (const at of [M.act, M.act + .1]) W.later(at, () => { W.noise(.14, .26, 3400); W.tone(1500, .1, 'square', .07, -900); W.tone(95, .25, 'sine', .18, -34); W.shake(4); });
      return { ...S, k: 'vista1', x: x + cos(a) * (d + M.reach), y: y + sin(a) * (d + M.reach), dur: .95 };
    };
    MOVE.vista2.tick = (p, mv, dt, W) => {
      const M = MOVE.vista2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const d = reach(W, p.x, p.y, p.face, M.far), x = p.x + cos(p.face) * d, y = p.y + sin(p.face) * d;
      const hit = (W2, m, last) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - x, (e.y - y) / RY) < M.r + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, m, stag: last ? 110 : mv.stag, knock: last ? 70 : 0, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(last ? .13 : .02); W2.shake(last ? 9 : 2); } };
      hit(W, mv.m, false); for (let i = 1; i < M.cuts; i++) SWORDS.after(M.gap * i, (W2) => hit(W2, mv.m, false)); SWORDS.after(M.gap * M.cuts + .14, (W2) => hit(W2, M.last, true));
    };
    MOVE.vista2.see = (W, q, S) => {
      const M = MOVE.vista2, d = reach(W, q.x, q.y, S.a, M.far), end = M.gap * M.cuts + .14;
      if (S.near) { for (let i = 0; i < M.cuts; i++) { const cut = () => { W.noise(.16, .18, 2200 + i * 300); W.tone(700 + i * 110, .1, 'triangle', .06, -300); W.shake(2); }; if (i) W.later(M.gap * i, cut); else cut(); } W.later(end, () => { W.noise(.5, .32, 1400); W.tone(75, .5, 'sine', .28, -28); W.shake(9); }); }
      return { ...S, k: 'vista2', x: q.x + cos(S.a) * d, y: q.y + sin(S.a) * d, d, dur: end + .6 };
    };
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    const body = (f, w, h, n = 34, upto = 1) => { for (let i = 0; i <= n; i++) { const t = sin(PI * i / n), [X, Y] = f(i / n * upto); E.blob(X, Y, 3 + w * t, 3 + w * t, h, 1.1); } };
    const sliver = (g, f, w, col = HOT, upto = 1) => { const m = 18, L = [], R = []; for (let i = 1; i < m; i++) { const u = i / m * upto, [X, Y] = f(u), [X0, Y0] = f(u - .03), [X1, Y1] = f(u + .03), d = hypot(X1 - X0, Y1 - Y0) || 1, nx = -(Y1 - Y0) / d, ny = (X1 - X0) / d, h = w * .5 * sin(PI * i / m) + 1; L.push([X + nx * h, Y + ny * h]); R.unshift([X - nx * h, Y - ny * h]); } poly(g, [f(0), ...L, f(upto), ...R], col, null); };
    // a rose petal, turning as it goes
    const petal = (g, X, Y, a, z, i) => { const c = cos(a), q = sin(a); poly(g, [[X - c * z, Y - q * z], [X - q * z * .6, Y + c * z * .6], [X + c * z, Y + q * z], [X + q * z * .6, Y - c * z * .6]], ['#d42a4a', '#ff8a9a', '#8a1230'][i % 3], z > 5 ? INK : null); };
    // one rose: cups of petals laid over one another, from the dark outer ones to the bright heart
    const rose = (g, X, Y, R, turn) => {
      const cup = (r, a0, half, col, line) => { const P = [[X + cos(a0) * r * .15, Y + sin(a0) * r * .15]]; for (let i = 0; i <= 8; i++) { const a = a0 - half + 2 * half * i / 8, rr = r * (1 - .13 * ((i - 4) / 4) ** 2 - (i === 4 ? .09 : 0)); P.push([X + cos(a) * rr, Y + sin(a) * rr]); } poly(g, P, col, INK); stroke(g, P.slice(2, 9), R > 30 ? 4 : 2, line); };
      for (const [n, r, half, col, line, off] of [[5, 1.05, .85, '#8a1230', '#d42a4a', 0], [5, .78, .85, '#b81c3e', '#ff8a9a', .63], [4, .55, .98, '#d42a4a', '#ffc0c8', .2], [3, .34, 1.25, '#ff8a9a', '#fff0f2', 1.1]]) for (let j = 0; j < n; j++) cup(R * r, turn + off + j * TAU / n, half, col, line);
      poly(g, Array.from({ length: 10 }, (_, i) => [X + cos(i * TAU / 10) * R * .13, Y + sin(i * TAU / 10) * R * .13]), '#8a1230', INK);
      stroke(g, Array.from({ length: 14 }, (_, i) => { const a = turn + i * .48, r = R * .13 * (i / 14); return [X + cos(a) * r, Y + sin(a) * r]; }), 2, '#fff0f2');
    };
    SWORDS.add({
      moves: MOVE, by: { vistaswords: ['vista1', 'vista2'] },
      casts: {
        // one sword high on each side, then crossed through
        vista1: [[0, {}], [.5, { r: [2, -8], ang: -55, l: [-9, -7], lean: -3, wide: 10 }], [1, { r: [1, -10], ang: -72, l: [-11, -9], lean: -5, crouch: 3, wide: 12 }], [1.2, { r: [13, 6], ang: 58, l: [9, -1], lean: 11, crouch: 6, wide: 13 }], [2.3, { r: [11, 7], ang: 70, l: [8, 1], lean: 7, crouch: 5, wide: 11 }], [3, {}]],
        vista2: [[0, {}], [.5, { r: [6, -6], ang: -30, l: [-9, -5], lean: -2, wide: 10 }], [1, { r: [-4, -11], ang: 250, l: [8, -10], lean: -5, crouch: 3, wide: 12 }], [1.15, { r: [15, -1], ang: 6, l: [-9, 1], lean: 9, crouch: 6, wide: 14 }], [2.5, { r: [13, 1], ang: 18, l: [-8, 2], lean: 6, crouch: 5, wide: 12 }], [3, {}]],
      },
      draw: {
        vista1charge: {
          dim: (e) => .4 * ramp(e.t, 0, MOVE.vista1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.vista1.wu), x = q.x, y = q.y - HIP - 14;
            if (E.field(e.cam, x - 60, y - 50, x + 60, y + 50, now / 1000)) { for (const m of [-1, 1]) for (let i = 0; i < 7; i++) { const k = (rnd(i + 5 + m) + e.t * 1.6) % 1; E.blob(x + m * 20 + (rnd(i + m) - .5) * 12, y + 8 - 24 * k, (6 - 3 * k) * u + 1, (9 - 5 * k) * u + 1, .66 - .38 * k, 1.4); } E.paint(g, ROSE); }
            for (let i = 0; i < 12; i++) { const k = (rnd(i + 3) + e.t * 1.3) % 1, a = rnd(i + 4) * TAU + e.t * 4, r = 36 * (1 - k); petal(g, x + cos(a) * r, y + 8 + sin(a) * r * .6, a * 2, 3 + 3 * u, i); }
          },
        },
        vista2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.vista2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.vista2.wu), x = q.x, y = q.y - HIP;
            if (E.field(e.cam, x - 80, y - 90, x + 80, y + 50, now / 1000)) { for (let i = 0; i <= 50; i++) { const k = i / 50, a = k * 11 - e.t * 9, r = 34 - 14 * k; if (k > u) continue; E.blob(x + cos(a) * r, y + 14 - 58 * k + sin(a) * r * .32, 3 + 7 * sin(PI * k), 3 + 6 * sin(PI * k), .55 + .4 * k, 1.1); } E.paint(g, ROSE); }
            for (let i = 0; i < 28; i++) { const k = (rnd(i + 30) + e.t * .9) % 1, a = rnd(i + 31) * TAU - e.t * 8, r = 20 + 34 * rnd(i + 32); petal(g, x + cos(a) * r, y + 16 - 64 * k + sin(a) * r * .35, a, (2 + 4 * rnd(i + 33)) * u + 1, i); }
          },
        },
        // two long cuts crossed on them, and the petals they leave
        vista1: {
          dim: (e) => .45 * (1 - ramp(e.t, .5, .95)),
          over(g, e, now) {
            const M = MOVE.vista1, T = now / 1000, c = cos(e.a), s = sin(e.a), x = e.x, y = e.y - HIP + 2, die = ramp(e.t, .45, .9), d = e.t - M.act - .1; if (die >= 1) return;
            const at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
            const A = curve(at(-52, -58), at(10, -5), at(54, 56)), B = curve(at(-52, 58), at(10, 5), at(54, -56)), ka = out(ramp(e.t, M.act - .1, M.act)), kb = out(ramp(e.t, M.act, M.act + .1));
            if (d >= 0 && d < .06) { g.globalAlpha = .82; E.burst(g, x, y, '#1a040a', '#ff8a9a', e.cam[0], e.cam[1], 71); g.globalAlpha = 1; }
            if (E.field(e.cam, x - 120, y - 120, x + 120, y + 120, T)) {
              if (ka > 0) body(A, 22 * (1 - die * .7), .72 - .25 * die, 36, ka); if (kb > 0) body(B, 22 * (1 - die * .7), .72 - .25 * die, 36, kb);
              if (d >= 0 && die < .5) { E.blob(x, y, 30 * (1 - die) + 2, 30 * (1 - die) + 2, 1.15 - .6 * die, 1.4 + die); for (const m of [-1, 1]) E.arc(E.bolt(A(.5 - m * .4), B(.5 + m * .4), T, m + 6, 11, 4, 4), .8); }
              E.paint(g, ROSE);
            }
            if (die < .7) { if (ka > 0) sliver(g, A, 15 * (1 - die), HOT, ka); if (kb > 0) sliver(g, B, 15 * (1 - die), HOT, kb); }
            if (d < 0) return;
            if (d >= .06 && d < .15) SWORDS.pix.star(g, x, y, 34 * (1 - (d - .06) * 8), '#ffffff', .8, INK);
            for (let i = 0; i < 64; i++) { const life = .35 + .4 * rnd(i + 40); if (d > life) continue; const a = rnd(i + 41) * TAU, v = 60 + 150 * rnd(i + 42), dr = (1 - Math.exp(-d * 5)) / 5; petal(g, x + cos(a) * v * dr * 1.6 + sin(d * 12 + i) * 5 * d, y + sin(a) * v * dr + 70 * d * d, a + d * (6 + 8 * rnd(i + 43)), (rnd(i + 44) < .25 ? 7 : 4) * (1 - d / life * .5), i); }
          },
        },
        // thorned vines race out from the root to where they stand, a great rose opens on each end, and all of it bursts
        vista2: {
          dim: (e) => { const end = MOVE.vista2.gap * MOVE.vista2.cuts + .14; return .62 * ramp(e.t, 0, .08) * (1 - ramp(e.t, end + .2, end + .6)); },
          over(g, e, now) {
            const M = MOVE.vista2, T = now / 1000, x = e.x, y = e.y + 4, c = cos(e.a), s = sin(e.a), end = M.gap * M.cuts + .14, d = e.t - end, die = ramp(d, .05, .55); if (die >= 1) return;
            const root = [x - c * max(0, e.d - 16), y - s * max(0, e.d - 16)];
            // the three ends: far side, near side and straight on, with the middle rose the last and the largest
            const TIPS = [[-34, -52, 24, .1], [56, -10, 23, .22], [-6, 46, 24, .34], [10, -4, 30, .5]].map(([dx, dy, R, born], i) => ({ X: x + dx, Y: y + dy - 8, R, born, i }));
            const vines = TIPS.slice(0, 3).map(({ X, Y, born, i }) => { const mx = (root[0] + X) / 2 + (i - 1) * -s * 58, my = (root[1] + Y + 8) / 2 + (i - 1) * c * 58 - (i === 1 ? 30 : 0); return { f: curve(root, [mx, my], [X, Y]), k: out(ramp(e.t, 0, born + .12)), i }; });
            // where the vine is at u, pushed into a wave so it twists like a briar
            const briar = (v) => (u) => { const [X, Y] = v.f(u), [X1, Y1] = v.f(min(1, u + .03)), [X0, Y0] = v.f(max(0, u - .03)), l = hypot(X1 - X0, Y1 - Y0) || 1, w = sin(u * 13 + v.i * 2 + T * 3) * 9 * sin(PI * u); return [X - (Y1 - Y0) / l * w, Y + (X1 - X0) / l * w]; };
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, x, y - 12, '#1a040a', '#ff8a9a', e.cam[0], e.cam[1], 83); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(root[0], x - 120), Math.min(root[1], y - 130), Math.max(root[0], x + 120), Math.max(root[1], y + 100), T)) {
              if (die < .5) for (const v of vines) { const f = briar(v); for (let i = 0; i <= 44; i++) { const u = i / 44 * v.k, [X, Y] = f(u), r = (11 - 4 * u) * (1 - die); E.blob(X, Y, r + 3, r + 3, .42, 1.1); } E.blob(...f(v.k), 18 * (1 - die) + 2, 18 * (1 - die) + 2, 1.1, 1.3); }
              for (const t of TIPS) { const k = out(ramp(e.t, t.born, t.born + .2)); if (k > 0 && die < .5) E.blob(t.X, t.Y, t.R * 1.35 * k * (1 - die), t.R * 1.2 * k * (1 - die), .5, 1.2); }
              if (die < .45) E.blob(...root, 30, 18, .95, 1.4);
              if (d >= 0 && die < .5) E.blob(x, y - 14, 110 * out(ramp(d, 0, .12)) * (1 - die) + 2, 84 * out(ramp(d, 0, .12)) * (1 - die) + 2, 1.2 - .9 * ramp(d, 0, .3), 1.3);
              E.paint(g, ROSE);
            }
            // the bright edge of each vine and its thorns, little blades that flash in turn
            if (die < .4) for (const v of vines) { const f = briar(v), part = (a, b2) => Array.from({ length: 9 }, (_, i) => f((a + (b2 - a) * i / 8) * v.k));
              // a thick stem at the root, thinner to the rose
              for (const [a, b2, w] of [[0, .4, 12], [.38, .72, 10], [.7, 1, 8]]) stroke(g, part(a, b2), w, INK); for (const [a, b2, w] of [[0, .4, 8], [.38, .72, 6], [.7, 1, 4]]) stroke(g, part(a, b2), w, '#d42a4a'); stroke(g, part(0, 1), 2, '#ffc0c8');
              for (let j = 1; j < 9; j++) { const u = j / 9; if (u > v.k) break; const [X, Y] = f(u), [X1, Y1] = f(u + .02), l = hypot(X1 - X, Y1 - Y) || 1, tx = (X1 - X) / l, ty = (Y1 - Y) / l, m = j % 2 ? 1 : -1, lit = (j + v.i + floor(e.t / M.gap)) % 3 === 0, L = lit ? 20 : 15; poly(g, [[X - tx * 4, Y - ty * 4], [X + (-ty * m + tx * .7) * L, Y + (tx * m + ty * .7) * L], [X + tx * 5, Y + ty * 5]], lit ? '#ffffff' : '#ff8a9a', INK); } }
            // the roses, opening petal over petal
            for (const t of TIPS) { const k = out(ramp(e.t, t.born, t.born + .2)); if (k <= 0 || die >= .35) continue; rose(g, t.X, t.Y, t.R * (.3 + .7 * k) * (1 + .2 * ramp(d, -.1, .1)), (1 - k) * 2.4 + t.i + e.t * .5); }
            for (let i = 0; i < 46; i++) { const t = TIPS[i % 4], age = e.t - t.born - rnd(i + 50) * .4; if (age < 0 || age > .5 || d >= 0) continue; const a = rnd(i + 51) * TAU, v = 24 + 50 * rnd(i + 52); petal(g, t.X + cos(a) * (t.R * .7 + v * age), t.Y + sin(a) * (t.R * .7 + v * age) * .7 + 40 * age * age, a + age * 9, rnd(i + 53) < .25 ? 7 : 4, i); }
            if (d < 0) return;
            if (d >= .07 && d < .17) SWORDS.pix.star(g, x, y - 14, 52 * (1 - (d - .07) * 8), '#ffffff', .4, INK);
            for (let i = 0; i < 160; i++) { const t = TIPS[i % 4], life = .3 + .25 * rnd(i + 110); if (d > life) continue; const a = rnd(i + 111) * TAU, v = 80 + 240 * rnd(i + 112), dr = (1 - Math.exp(-d * 4)) / 4; petal(g, t.X + cos(a) * (t.R * .5 + v * dr * 1.7), t.Y + sin(a) * (t.R * .4 + v * dr) + 130 * d * d, a + d * 10, (rnd(i + 114) < .25 ? 7 : 4) * (1 - d / life * .5), i); }
          },
        },
      },
    });
  }

  // ================= Kessui, Hannyabal's naginata with a blade on each end =================
  ITEMS.add([sword('kessui', 'Kessui', 'spear', 154, 5.6, { str: 'A', dex: 'B', tec: 'B' }, 'legendary', 'The double naginata of Impel Down\'s vice warden. Its name means blood sucker.', 'Hell Charge', 'Inferno Hell Wheel')]);

  {
    const E = ENERGY, FIRE = E.palette(['#1a0402', '#4a0e04', '#9a2408', '#e8641a', '#ffc23c', '#fff6d0']), INK = '#4a0e04', HOT = '#fff6d0';
    const MOVE = {
      kessui1: { name: 'Hell Charge', tone: [180, 620], m: 2.9, wu: .46, act: .24, rec: .55, stam: 32, stag: 80, knock: 70, cd: 8, far: 150, wide: 30, ahead: 90 },
      // one great wheel rolls away from him, grinding what it passes (three bites at most each), and bursts where it stops
      kessui2: { name: 'Inferno Hell Wheel', tone: [120, 480], m: 1.15, wu: .7, act: .14, rec: .8, stam: 50, stag: 26, knock: 4, cd: 16, far: 190, roll: .9, r: 48, steps: 9, last: 2.6, blast: 72, ahead: 110 },
    };
    const RY = .75;
    MOVE.kessui1.tick = (p, mv, dt, W) => {
      const M = MOVE.kessui1; if (p.t < mv.wu) return;
      if (!mv.go) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.far), t: 0, done: new Set() };
      const G = mv.go; if (G.t >= 1) return;
      G.t = min(1, G.t + dt / mv.act); const c = cos(G.a), s = sin(G.a); p.x = G.x + c * G.d * G.t; p.y = G.y + s * G.d * G.t;
      // the point runs ahead of him, and takes each one once
      const tip = G.d * G.t + 34; let n = 0; for (const e of W.targets()) { if (G.done.has(e)) continue; const along = (e.x - G.x) * c + (e.y - G.y) * s, off = abs((e.y - G.y) * c - (e.x - G.x) * s); if (along > -10 && along < tip + (e.r || 8) && off < M.wide + (e.r || 8) && W.clear(G.x, G.y, e.x, e.y)) { G.done.add(e); W.damage(e, { ...mv, type: 'skill' }, G.a + ((e.y - G.y) * c - (e.x - G.x) * s < 0 ? -1.35 : 1.35)); n++; } } if (n) { W.freeze(.1); W.shake(7); }
    };
    MOVE.kessui1.see = (W, q, S) => {
      const M = MOVE.kessui1, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.far * gone, y = q.y - sin(a) * M.far * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.far) : M.far;
      if (S.near) { W.noise(.45, .32, 900); W.tone(520, .3, 'sawtooth', .1, -320); W.tone(80, .4, 'sine', .24, -30); W.shake(5); W.later(M.act, () => { W.noise(.35, .3, 1600); W.tone(65, .45, 'sine', .26, -24); W.shake(8); }); }
      return { ...S, k: 'kessui1', x, y, d, dur: M.act + .55 };
    };
    MOVE.kessui2.tick = (p, mv, dt, W) => {
      const M = MOVE.kessui2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), d = reach(W, x, y, p.face, M.far), bites = new Map();
      const hit = (W2, at, r, m, last) => { if (p.state === 'dead') return; const X = x + c * at, Y = y + s * at; let n = 0; for (const e of W2.targets()) if (hypot(e.x - X, (e.y - Y) / RY) < r + (e.r || 8) && (last || (bites.get(e) || 0) < 3) && W2.clear(x, y, e.x, e.y)) { bites.set(e, (bites.get(e) || 0) + 1); W2.damage(e, { ...mv, m, stag: last ? 110 : mv.stag, knock: last ? 80 : mv.knock, type: 'skill' }, atan2(e.y - Y, e.x - X)); n++; } if (n) { W2.freeze(last ? .13 : .02); W2.shake(last ? 9 : 2); } };
      const at = (i) => 22 + max(0, d - 22) * i / M.steps;
      hit(W, at(0), M.r, mv.m, false); for (let i = 1; i <= M.steps; i++) SWORDS.after(M.roll * i / M.steps, (W2) => hit(W2, at(i), M.r, mv.m, false)); SWORDS.after(M.roll + .1, (W2) => hit(W2, d, M.blast, M.last, true));
    };
    MOVE.kessui2.see = (W, q, S) => {
      const M = MOVE.kessui2, d = reach(W, q.x, q.y, S.a, M.far), end = M.roll + .1;
      if (S.near) { for (let i = 0; i < 7; i++) { const turn = () => { W.noise(.2, .2, 600 + i * 90); W.tone(120 + i * 18, .16, 'sawtooth', .07, 80); W.shake(3); }; if (i) W.later(M.roll * i / 7, turn); else turn(); } W.later(end, () => { W.noise(.55, .35, 1100); W.tone(62, .6, 'sine', .3, -22); W.shake(10); }); }
      return { ...S, k: 'kessui2', x: q.x, y: q.y, d, dur: end + .6 };
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const sliver = (g, f, w, col = HOT) => { const m = 18, L = [], R = []; for (let i = 1; i < m; i++) { const u = i / m, [X, Y] = f(u), [X0, Y0] = f(u - .03), [X1, Y1] = f(u + .03), d = hypot(X1 - X0, Y1 - Y0) || 1, nx = -(Y1 - Y0) / d, ny = (X1 - X0) / d, h = w * .5 * sin(PI * u) + 1; L.push([X + nx * h, Y + ny * h]); R.unshift([X - nx * h, Y - ny * h]); } poly(g, [f(0), ...L, f(1), ...R], col, null); };
    SWORDS.add({
      moves: MOVE, by: { kessui: ['kessui1', 'kessui2'] },
      casts: {
        // drawn back over the hip, then thrown out straight at full stretch
        kessui1: [[0, {}], [.5, { r: [-7, 0], ang: 4, l: [-2, 2], lean: -3, crouch: 4, wide: 10 }], [1, { r: [-11, 0], ang: 0, l: [-4, 2], lean: -6, crouch: 7, wide: 13 }], [1.2, { r: [16, -1], ang: 0, l: [6, 1], lean: 14, crouch: 6, wide: 14 }], [2.4, { r: [14, 0], ang: 4, l: [5, 2], lean: 9, crouch: 5, wide: 12 }], [3, {}]],
        // held level in front and spun
        kessui2: [[0, {}], [.5, { r: [4, -6], ang: -40, l: [-6, -4], wide: 11 }], [1, { r: [6, -8], ang: -90, l: [-8, -6], crouch: 3, wide: 13 }], [1.3, { r: [10, -2], ang: 180, l: [-10, -2], crouch: 5, wide: 14 }], [1.8, { r: [10, -2], ang: 720, l: [-10, -2], crouch: 5, wide: 14 }], [2.5, { r: [10, -2], ang: 1080, l: [-10, -2], crouch: 4, wide: 12 }], [3, {}]],
      },
      draw: {
        kessui1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.kessui1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.kessui1.wu), x = q.x, y = q.y - HIP, c = cos(q.face), s = sin(q.face); // a charge has no direction of its own: it looks where the pirate looks
            if (E.field(e.cam, x - 80, y - 70, x + 80, y + 50, now / 1000)) { for (let i = 0; i < 22; i++) { const k = (rnd(i + 20) + e.t * 1.8) % 1, a = rnd(i + 21) * TAU, r = 52 * (1 - k); E.blob(x - c * 12 + cos(a) * r, y - s * 12 + sin(a) * r * .7, 2 + 7 * k * u, 2 + 6 * k * u, .4 + .42 * k, 1.2); } E.blob(x - c * 14, y - s * 14, 13 * u + 2, 12 * u + 2, .5 + .6 * u, 1.6); E.paint(g, FIRE); }
            if (u > .72) SWORDS.pix.star(g, x + c * 16, y + s * 16, 5 + 12 * ramp(u, .72, 1), '#ffffff', .3, INK);
          },
        },
        kessui2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.kessui2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.kessui2.wu), x = q.x, y = q.y - HIP - 4;
            if (E.field(e.cam, x - 90, y - 70, x + 90, y + 60, now / 1000)) { for (let i = 0; i <= 44; i++) { const k = i / 44; if (k > u) break; const a = k * 10 + e.t * 12, r = 26 + 14 * k; E.blob(x + cos(a) * r, y + sin(a) * r * .7, 3 + 8 * k, 3 + 7 * k, .5 + .45 * k, 1.3); } E.paint(g, FIRE); }
          },
        },
        // the burning lance: one long blade of fire, its point ahead of him and its tail where he started
        kessui1: {
          dim: (e) => .55 * (1 - ramp(e.t, MOVE.kessui1.act + .2, MOVE.kessui1.act + .5)),
          over(g, e, now) {
            const M = MOVE.kessui1, T = now / 1000, c = cos(e.a), s = sin(e.a), go = ramp(e.t, 0, M.act), tip = e.d * go + 40, d = e.t - M.act, die = ramp(d, .1, .5); if (die >= 1) return;
            const at = (u, v) => [e.x + c * u - s * v, e.y - HIP + s * u + c * v], tail = max(-12, tip - 190) + (tip + 12) * .55 * die;
            if (d >= 0 && d < .07) { g.globalAlpha = .82; E.burst(g, ...at(tip - 14, 0), '#1c0602', '#ffc23c', e.cam[0], e.cam[1], 91); g.globalAlpha = 1; }
            const [mx, my] = at(tip / 2, 0), R = tip / 2 + 90;
            if (E.field(e.cam, mx - R, my - R, mx + R, my + R, T)) {
              for (let i = 0; i <= 48; i++) { const k = i / 48, u = tail + (tip - tail) * k, w = (8 + 36 * sin(PI * min(1, k * .8)) * (1 - k * k * k)) * (1 - die * .8) + 3, [X, Y] = at(u, 0); E.blob(X, Y, w * 1.3, w * 1.3, .42 + .2 * k - .12 * die, 1.8); E.blob(X, Y, w * .7, w * .7, .72 + .2 * k - .3 * die, 1); E.blob(X, Y, w * .28 + 2, w * .28 + 2, 1.16 - .5 * die, .35); }
              for (const v of [-1, 1]) E.arc(E.bolt(at(tail, v * 26), at(tip - 8, v * 4), T, v + 4, 12, 2, 6 * (1 - die) + 1), 1 - .35 * die);
              if (d >= 0 && die < .5) { const [hx, hy] = at(tip - 10, 0); E.blob(hx, hy, 46 * out(ramp(d, 0, .12)) * (1 - die) + 2, 40 * out(ramp(d, 0, .12)) * (1 - die) + 2, 1.15 - .8 * ramp(d, 0, .3), 1.4); for (let j = 0; j < 6; j++) { const a = e.a + (j - 2.5) * .55; E.arc(E.bolt([hx, hy], [hx + cos(a) * 66, hy + sin(a) * 60], T, j + 3, 8, 8 * (1 - die) + 1, 2), 1); } }
              E.paint(g, FIRE);
            }
            if (die < .6) sliver(g, (u) => at(tail + 18 + (tip - tail - 12) * u, 0), 18 * (1 - die));
            for (let i = 0; i < 80; i++) { const born = rnd(i + 30) * M.act, age = e.t - born; if (age < 0 || age > .3 + .4 * rnd(i + 31)) continue; const [X, Y] = at(e.d * born / M.act + 20, (rnd(i + 32) - .5) * 60); dot(g, X - c * 50 * age + (rnd(i + 33) - .5) * 60 * age, Y - s * 50 * age - 90 * age, i % 3 ? '#ffc23c' : '#fff6d0', rnd(i + 34) < .3 ? 4 : 2); }
          },
        },
        // one huge wheel of fire rolling away, the road burning behind it
        kessui2: {
          dim: (e) => { const end = MOVE.kessui2.roll + .1; return .6 * ramp(e.t, 0, .08) * (1 - ramp(e.t, end + .25, end + .6)); },
          over(g, e, now) {
            const M = MOVE.kessui2, T = now / 1000, c = cos(e.a), s = sin(e.a), end = M.roll + .1, d = e.t - end, die = ramp(d, .05, .55); if (die >= 1) return;
            const go = ramp(e.t, 0, M.roll), at = 22 + max(0, e.d - 22) * go, grow = out(ramp(e.t, 0, .16));
            const gy = e.y + 6, X = e.x + c * at, R = 50 * grow * (1 + .6 * out(die)), Y = gy + s * at - R * .8, wide = .4 + .5 * abs(c), spin = e.t * 14 * (c < 0 ? -1 : 1);
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y, '#1c0602', '#ffc23c', e.cam[0], e.cam[1], 97); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(e.x, X) - 130, Math.min(gy, Y) - 160, Math.max(e.x, X) + 130, Math.max(gy, Y) + 120, T)) {
              // the road: flames standing where it has rolled, dying from the back
              for (let i = 0; i <= 44; i++) { const k = i / 44, u = 8 + (at - 8) * k, born = M.roll * max(0, u - 22) / Math.max(1, e.d - 22), age = e.t - born, live = 1 - ramp(age, .25, .95); if (live <= 0) continue; const h = (26 + 40 * k) * (.45 + .9 * rnd(i + floor(T * 11))) * live, fx = e.x + c * u, fy = gy + s * u; E.blob(fx, fy - h * .42, 11, h * .62 + 2, .5 + .25 * k, 1.5); E.blob(fx, fy - h * .15, 9, h * .3 + 2, .8 * live + .1, .9); E.blob(fx, fy, 11, 9 * live + 2, .95 * live + .1, .5); }
              if (die < .65) for (let i = 0; i <= 64; i++) { const a = i * TAU / 64; E.blob(X + cos(a) * R * wide, Y + sin(a) * R, R * .27 * (1 - die) + 3, R * .27 * (1 - die) + 3, .68, 1.5); }
              if (die < .55) for (let j = 0; j < 7; j++) { const a0 = j * TAU / 7 + spin; for (let i = 0; i <= 10; i++) { const u = i / 10, a = a0 - (c < 0 ? -1 : 1) * u * 1.1, r = R * (1 + .65 * u); E.blob(X + cos(a) * r * wide, Y + sin(a) * r, R * .3 * (1 - u) * (1 - die) + 3, R * .3 * (1 - u) * (1 - die) + 3, .86 - .44 * u, 1.2); } }
              if (die < .4) E.blob(X, Y, R * .7 * wide, R * .7, .46, 1.5);
              if (d >= 0 && die < .5) { E.blob(X, Y + 10, 110 * out(ramp(d, 0, .13)) * (1 - die) + 2, 90 * out(ramp(d, 0, .13)) * (1 - die) + 2, 1.18 - .9 * ramp(d, 0, .3), 1.4); for (let j = 0; j < 8; j++) { const a = j * TAU / 8 + .2; E.arc(E.bolt([X, Y], [X + cos(a) * 110 * out(ramp(d, 0, .16)), Y + sin(a) * 90 * out(ramp(d, 0, .16))], T, j + 7, 9, 10 * (1 - die) + 1, 2), 1); } }
              E.paint(g, FIRE);
            }
            if (die < .45) {
              for (let j = 0; j < 3; j++) { const a0 = j * TAU / 3 + spin; sliver(g, (u) => { const a = a0 + (c < 0 ? -1 : 1) * u * 1.9; return [X + cos(a) * R * wide, Y + sin(a) * R]; }, R * .26 * (1 - die * 2)); }
              // the naginata turning at its heart
              const a = spin * 1.2, p1 = [X - cos(a) * R * .8 * wide, Y - sin(a) * R * .8], p2 = [X + cos(a) * R * .8 * wide, Y + sin(a) * R * .8]; stroke(g, [p1, p2], 8, INK); stroke(g, [p1, p2], 4, '#8a3a2a'); for (const [q0, q1] of [[p1, p2], [p2, p1]]) sliver(g, (u) => [q0[0] + (q1[0] - q0[0]) * u * .34, q0[1] + (q1[1] - q0[1]) * u * .34], 9 * (1 - die * 2), '#ffffff');
            }
            for (let i = 0; i < 120; i++) { if (d < 0) { const born = rnd(i + 40) * e.t, age = e.t - born; if (age > .4) continue; const u = 22 + max(0, e.d - 22) * ramp(born, 0, M.roll); dot(g, e.x + c * u + (rnd(i + 41) - .5) * 60 - c * 40 * age, gy + s * u - 10 - rnd(i + 42) * 50 - 80 * age + 150 * age * age, i % 3 ? '#ffc23c' : '#fff6d0', rnd(i + 43) < .3 ? 4 : 2); } else { const life = .25 + .3 * rnd(i + 44); if (d > life) continue; const a = rnd(i + 45) * TAU, v = 100 + 260 * rnd(i + 46); dot(g, X + cos(a) * (30 + v * d), Y + sin(a) * (30 + v * d) + 150 * d * d, i % 3 ? '#ffc23c' : '#fff6d0', rnd(i + 47) < .3 ? 4 : 2); } }
          },
        },
      },
    });
  }

  // ================= the Punishers, the sickle gauntlets of Killer =================
  ITEMS.add([sword('punishers', 'Punishers', 'daggers', 150, 4.4, { str: 'C', dex: 'A', tec: 'B' }, 'legendary', 'The spinning sickles strapped to both arms of the Massacre Soldier.', 'Beheading Claw', 'Scyther Sonic')]);

  {
    const E = ENERGY, SONIC = E.palette(['#04121a', '#0a3044', '#14607a', '#2aa8c0', '#90f0ff', '#f4ffff']), INK = '#0a3044', HOT = '#f4ffff';
    const MOVE = {
      // both sickle wheels leave his fists side by side and saw through whoever is in the lane, two bites each at most
      punish1: { name: 'Beheading Claw', tone: [300, 900], m: 1.45, wu: .4, act: .12, rec: .6, stam: 32, stag: 45, knock: 40, cd: 8, far: 170, fly: .36, steps: 6, lane: 26, r: 27, ahead: 90 },
      // the blades ring, the sound breaks out on whoever it reaches and ricochets on to the next, each bounce weaker
      punish2: { name: 'Scyther Sonic', tone: [700, 1800], m: 3.8, wu: .8, act: .14, rec: .85, stam: 52, stag: 130, knock: 200, cd: 18, far: 210, seek: 240, radius: 50, hop: 190, bounces: 3, gap: .14, fade: .75, ahead: 130 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const sliver = (g, f, w, col = HOT) => { const m = 16, L = [], R = []; for (let i = 1; i < m; i++) { const u = i / m, [X, Y] = f(u), [X0, Y0] = f(u - .03), [X1, Y1] = f(u + .03), d = hypot(X1 - X0, Y1 - Y0) || 1, nx = -(Y1 - Y0) / d, ny = (X1 - X0) / d, h = w * .5 * sin(PI * u) + 1; L.push([X + nx * h, Y + ny * h]); R.unshift([X - nx * h, Y - ny * h]); } poly(g, [f(0), ...L, f(1), ...R], col, null); };
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    // where the sound breaks out: on the nearest enemy in front, or ahead as far as it carries. Every screen works it out alike
    function mark(W, x, y, a) {
      const M = MOVE.punish2; let best = null, near = M.seek;
      for (const n of W.enemies()) { if (n.alive === false) continue; const d = hypot(n.x - x, n.y - y), off = abs(atan2(sin(atan2(n.y - y, n.x - x) - a), cos(atan2(n.y - y, n.x - x) - a))); if (d < near && off < .6 && W.clear(x, y, n.x, n.y)) { near = d; best = n; } }
      if (best) return [best.x, best.y];
      const d = split(W, x, y, a, M.far * .7); return [x + cos(a) * d, y + sin(a) * d];
    }
    MOVE.punish1.tick = (p, mv, dt, W) => {
      const M = MOVE.punish1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), d = split(W, x, y, p.face, M.far), bites = new Map();
      const hit = (W2, at) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (abs(along - at) < M.r + (e.r || 8) && off < M.lane + M.r + (e.r || 8) && (bites.get(e) || 0) < 2 && W2.clear(x, y, e.x, e.y)) { bites.set(e, (bites.get(e) || 0) + 1); W2.damage(e, { ...mv, type: 'skill' }, atan2(s, c)); n++; } } if (n) { W2.freeze(.05); W2.shake(5); } };
      hit(W, 20); for (let i = 1; i <= M.steps; i++) SWORDS.after(M.fly * i / M.steps, (W2) => hit(W2, 20 + max(0, d - 20) * i / M.steps));
    };
    MOVE.punish1.see = (W, q, S) => {
      const M = MOVE.punish1, d = split(W, q.x, q.y, S.a, M.far);
      if (S.near) { W.noise(.4, .3, 2400); W.tone(340, .45, 'sawtooth', .09, 620); W.shake(4); for (let i = 1; i < 5; i++) W.later(M.fly * i / 4, () => { W.noise(.09, .24, 3200); W.tone(900 - i * 60, .09, 'square', .05, -300); }); }
      return { ...S, k: 'punish1', x: q.x, y: q.y, d, dur: M.fly + .4 };
    };
    // where it breaks out, then each place it bounces to: the nearest enemy not yet struck, with a clear line from the last
    function path(W, x, y, a) {
      const M = MOVE.punish2, P = [mark(W, x, y, a)], near = (n, q) => hypot(n.x - q[0], n.y - q[1]);
      while (P.length <= M.bounces) {
        const last = P[P.length - 1]; let best = null, d = M.hop;
        for (const n of W.enemies()) if (n.alive !== false && near(n, last) < d && P.every((q) => near(n, q) >= M.radius) && W.clear(last[0], last[1], n.x, n.y)) { d = near(n, last); best = n; }
        if (!best) break; P.push([best.x, best.y]);
      }
      return P;
    }
    MOVE.punish2.tick = (p, mv, dt, W) => {
      const M = MOVE.punish2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const P = path(W, p.x, p.y, p.face), struck = new Set();
      P.forEach(([X, Y], i) => SWORDS.after(.14 + i * M.gap, (W2) => { if (p.state === 'dead') return; const k = Math.pow(M.fade, i), from = i ? P[i - 1] : [p.x, p.y]; let n = 0; for (const e of W2.targets()) if (!struck.has(e) && hypot(e.x - X, e.y - Y) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, m: mv.m * k, stag: mv.stag * k, type: 'skill' }, atan2(e.y - from[1], e.x - from[0])); n++; } if (n) { W2.freeze(i ? .05 : .12); W2.shake(i ? 5 : 9); } }));
    };
    MOVE.punish2.see = (W, q, S) => {
      const M = MOVE.punish2, P = path(W, q.x, q.y, S.a);
      if (S.near) { W.tone(1500, .2, 'sine', .14, 500); W.noise(.12, .14, 5200); P.forEach((_, i) => W.later(.14 + i * M.gap, () => { W.noise(i ? .2 : .45, i ? .22 : .34, 3400 + 500 * i); W.tone(2100 + 260 * i, i ? .18 : .4, 'square', .08, -1500); if (!i) W.tone(70, .5, 'sine', .26, -24); W.shake(i ? 5 : 9); })); }
      return { ...S, k: 'punish2', x: q.x, y: q.y, P, dur: .14 + (P.length - 1) * M.gap + .6 };
    };
    // one sickle wheel: a ring of sound with three hooked blades round it
    const wheel = (g, X, Y, R, spin, die) => { for (let j = 0; j < 3; j++) { const a = j * TAU / 3 + spin; sliver(g, curve([X + cos(a) * 6, Y + sin(a) * 6], [X + cos(a + .5) * R * 1.25, Y + sin(a + .5) * R * 1.25], [X + cos(a + 1.7) * R * 1.1, Y + sin(a + 1.7) * R * 1.1]), R * .34 * (1 - die)); } };
    SWORDS.add({
      moves: MOVE, by: { punishers: ['punish1', 'punish2'] },
      casts: {
        // both fists drawn back, then thrust out together and held while the wheels fly
        punish1: [[0, {}], [.5, { r: [-8, 2], ang: 150, l: [-6, 2], lean: -4, crouch: 5, wide: 11 }], [1, { r: [-11, 0], ang: 160, l: [-9, 0], lean: -6, crouch: 7, wide: 13 }], [1.2, { r: [15, -2], ang: -20, l: [13, 2], lean: 13, crouch: 6, wide: 14 }], [2.4, { r: [13, -1], ang: 0, l: [11, 2], lean: 9, crouch: 5, wide: 12 }], [3, {}]],
        // blades raised and crossed to set them ringing, then swept down
        punish2: [[0, {}], [.5, { r: [2, -8], ang: -70, l: [1, -7], crouch: 3, wide: 11 }], [1, { r: [-2, -12], ang: -100, l: [-3, -11], lean: -4, crouch: 4, wide: 12 }], [1.2, { r: [12, -4], ang: 20, l: [10, -4], lean: 10, crouch: 7, wide: 14 }], [2.4, { r: [11, -2], ang: 30, l: [9, -2], lean: 8, crouch: 6, wide: 12 }], [3, {}]],
      },
      draw: {
        punish1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.punish1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.punish1.wu), x = q.x, y = q.y - HIP, c = cos(q.face), s = sin(q.face), hx = x - c * 14, hy = y - s * 14;
            if (E.field(e.cam, hx - 50, hy - 50, hx + 50, hy + 50, now / 1000)) { for (let i = 0; i <= 30; i++) { const a = i * TAU / 30; E.blob(hx + cos(a) * 22 * u, hy + sin(a) * 22 * u, 3 + 4 * u, 3 + 4 * u, .5 + .3 * u, 1.3); } E.paint(g, SONIC); }
            if (u > .3) wheel(g, hx, hy, 24 * u, e.t * 26, 0);
          },
        },
        punish2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.punish2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.punish2.wu), x = q.x, y = q.y - HIP - 14;
            if (E.field(e.cam, x - 70, y - 60, x + 70, y + 60, now / 1000)) { for (let r = 0; r < 3; r++) { const k = (e.t * 2.4 + r / 3) % 1, R = 46 * (1 - k) + 6; for (let i = 0; i <= 36; i++) { const a = i * TAU / 36; E.blob(x + cos(a) * R, y + sin(a) * R * .75, 2 + 3 * k * u, 2 + 3 * k * u, .38 + .45 * k * u, 1.1); } } E.blob(x, y, 6 + 10 * u, 6 + 10 * u, .5 + .6 * u, 1.5); E.paint(g, SONIC); }
            if (u > .7) SWORDS.pix.star(g, x, y, 5 + 11 * ramp(u, .7, 1), '#ffffff', .3, INK);
          },
        },
        // the twin saws: two wheels side by side, joined to his fists by the wake they cut
        punish1: {
          dim: (e) => .5 * (1 - ramp(e.t, MOVE.punish1.fly + .1, MOVE.punish1.fly + .4)),
          over(g, e, now) {
            const M = MOVE.punish1, T = now / 1000, c = cos(e.a), s = sin(e.a), go = out(ramp(e.t, 0, M.fly)), d = e.t - M.fly, die = ramp(d, .06, .4); if (die >= 1) return;
            const at = (u, v) => [e.x + c * u - s * v, e.y - HIP + s * u + c * v], u = 20 + max(0, e.d - 20) * go, R = 27 * (.5 + .5 * ramp(e.t, 0, .1)) * (1 - die * .5), V = M.lane * ramp(e.t, 0, .12);
            const [mx, my] = at(u / 2, 0), B = u / 2 + 90;
            if (E.field(e.cam, mx - B, my - B, mx + B, my + B, T)) {
              const tail = 8 + u * die * .9;
              for (let i = 0; i <= 34; i++) { const k = i / 34, v = tail + (u - tail) * k, [X, Y] = at(v, 0); E.blob(X, Y, 7 + 4 * k, (8 + 30 * k * k) * (1 - die) + 3, .34 + .14 * k - .1 * die, 1.7); }
              for (const side of [-1, 1]) { const [X, Y] = at(u, side * V); for (let i = 0; i <= 32; i++) { const a = i * TAU / 32; E.blob(X + cos(a) * R, Y + sin(a) * R, R * .3 * (1 - die) + 3, R * .3 * (1 - die) + 3, .6, 1.4); } E.blob(X, Y, R, R, .42 - .1 * die, 1.3); E.arc(E.bolt(at(tail, side * 5), [X, Y], T, side + 4, 9, 2, 6 * (1 - die) + 1), .9 - .35 * die); }
              E.paint(g, SONIC);
            }
            if (die < .7) for (const side of [-1, 1]) wheel(g, ...at(u, side * V), R, side * e.t * 30, die);
            for (let i = 0; i < 50; i++) { const born = rnd(i + 60) * M.fly, age = e.t - born; if (age < 0 || age > .2 + .25 * rnd(i + 61)) continue; const [X, Y] = at(20 + max(0, e.d - 20) * out(born / M.fly), (rnd(i + 62) < .5 ? -1 : 1) * (M.lane + 20 * rnd(i + 63))); dot(g, X + (rnd(i + 64) - .5) * 90 * age - c * 40 * age, Y + (rnd(i + 65) - .5) * 90 * age, i % 3 ? '#90f0ff' : '#ffffff', rnd(i + 66) < .3 ? 4 : 2); }
          },
        },
        // the ricochet: one thread of sound from his blades through every place it bounces, shattering at each
        punish2: {
          dim: (e) => .65 * ramp(e.t, 0, .08) * (1 - ramp(e.t, e.dur - .35, e.dur)),
          over(g, e, now) {
            const M = MOVE.punish2, T = now / 1000, P = [[e.x, e.y - HIP], ...e.P.map(([x, y]) => [x, y - HIP])], n = e.P.length, gone = ramp(e.t, e.dur - .4, e.dur - .05); if (gone >= 1) return;
            const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]), at = (i) => .14 + i * M.gap;
            const d0 = e.t - at(0);
            if (d0 >= 0 && d0 < .08) { g.globalAlpha = .86; E.burst(g, ...P[1], '#04121a', '#90f0ff', e.cam[0], e.cam[1], 103); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(...xs) - 100, Math.min(...ys) - 100, Math.max(...xs) + 100, Math.max(...ys) + 100, T)) {
              // the thread: it runs out to each place in turn
              for (let j = 0; j < n; j++) {
                const k = ramp(e.t, j ? at(j - 1) : 0, at(j)); if (k <= 0 || gone >= .6) break; const [ax, ay] = P[j], [bx, by] = P[j + 1], L = hypot(bx - ax, by - ay), m = Math.ceil(L / 8) + 1;
                for (let i = 0; i <= m; i++) { const u = k * i / m, w = (4 + 5 * abs(sin(u * L / 11 + e.t * 40))) * (1 - gone) + 1; E.blob(ax + (bx - ax) * u, ay + (by - ay) * u, w + 2, w + 2, .6, 1.2 * (1 - gone)); }
                if (gone < .6) E.arc(E.bolt([ax, ay], [ax + (bx - ax) * k, ay + (by - ay) * k], T, j + 31, 9, 7, 6 * (1 - gone) + 1), .96);
              }
              e.P.forEach((_, i) => {
                const d = e.t - at(i), die = ramp(d, .2, .5); if (d < 0 || die >= 1) return;
                const [X, Y] = P[i + 1], open = out(ramp(d, 0, .12)), R0 = M.radius * (i ? .85 : 1.2);
                for (let r = 1; r <= 3 && die < .7; r++) { const R = R0 * r / 3 * open * (1 + .25 * die); for (let j = 0; j <= 40; j++) { const a = j * TAU / 40, q = R * (1 + (j % 4 < 2 ? .16 : -.1)); E.blob(X + cos(a) * q, Y + sin(a) * q * .85, (8 - r) * (1 - die) + 2, (8 - r) * (1 - die) + 2, .94 - .13 * r, .9 * (1 - die)); } }
                for (let j = 0; j < 7 && die < .35; j++) { const a = j * TAU / 7 + i; E.arc(E.bolt([X, Y], [X + cos(a) * (R0 + 8) * open, Y + sin(a) * R0 * .9 * open], T, j + 9 + i * 8, 9, 8 * (1 - die) + 1, 2), .98); }
                E.blob(X, Y, R0 * .34 * open * (1 - die) + 2, R0 * .3 * open * (1 - die) + 2, 1.16 - .3 * die, 1.2 * (1 - die));
              });
              E.paint(g, SONIC);
            }
            e.P.forEach((_, i) => {
              const d = e.t - at(i); if (d < 0) return; const [X, Y] = P[i + 1];
              if (d < .28) SWORDS.pix.star(g, X, Y, (i ? 17 : 26) * (1 - ramp(d, .2, .28)), '#ffffff', .3, INK);
              for (let j = 0; j < (i ? 24 : 50); j++) { const life = .2 + .3 * rnd(j + i * 80 + 70); if (d > life) continue; const a = rnd(j + i * 80 + 71) * TAU, v = 100 + 220 * rnd(j + i * 80 + 72); dot(g, X + cos(a) * (14 + v * d), Y + sin(a) * (14 + v * d) * .85, j % 3 ? '#90f0ff' : '#ffffff', rnd(j + 73) < .3 ? 4 : 2); }
            });
          },
        },
      },
    });
  }

  // ================= Pretzel, Cracker's great sword =================
  ITEMS.add([sword('pretzel', 'Pretzel', 'greatsword', 164, 7.2, { str: 'A', dex: 'C', tec: 'B' }, 'legendary', 'The huge double-edged sword of Sweet Commander Charlotte Cracker, its guard shaped like a biscuit.', 'Roll Pretzel', 'Pretzel Thrust')]);

  {
    const E = ENERGY, BIS = E.palette(['#1c0c04', '#4a220a', '#9a5418', '#e09432', '#ffd878', '#fff8e4']), HOT = '#fff8e4';
    const MOVE = {
      // the blade rolls ahead of him and draws one pretzel there: everyone inside it is cut twice, going and coming
      pretzel1: { name: 'Roll Pretzel', tone: [110, 380], m: 1.6, wu: .5, act: .3, rec: .6, stam: 36, stag: 60, knock: 50, cd: 9, reach: 62, radius: 76, ahead: 100 },
      // one heavy thrust: what the point reaches cracks like a biscuit, and the crack takes whoever stands close
      pretzel2: { name: 'Pretzel Thrust', tone: [80, 260], m: 4.2, wu: .85, act: .14, rec: .95, stam: 54, stag: 170, knock: 300, cd: 18, far: 105, wide: 24, radius: 64, ahead: 110 },
    };
    // the knot, one line: from the lower left across to the right loop, round the whole bottom, up the left loop and across again
    const KNOT = (() => {
      const B = (a, b, c, d) => Array.from({ length: 18 }, (_, i) => { const k = i / 18, u = 1 - k; return [0, 1].map((j) => u * u * u * a[j] + 3 * u * u * k * b[j] + 3 * u * k * k * c[j] + k * k * k * d[j]); });
      return [...B([-26, 44], [0, 14], [2, -20], [22, -38]), ...B([22, -38], [52, -66], [84, -24], [62, 14]), ...B([62, 14], [40, 60], [-40, 60], [-62, 14]), ...B([-62, 14], [-84, -24], [-52, -66], [-22, -38]), ...B([-22, -38], [-2, -20], [0, 14], [26, 44]), [26, 44]];
    })();
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    MOVE.pretzel1.tick = (p, mv, dt, W) => {
      const M = MOVE.pretzel1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, d = split(W, x, y, p.face, M.reach), X = x + cos(p.face) * d, Y = y + sin(p.face) * d;
      for (const t of [.08, .26]) SWORDS.after(t, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - X, (e.y - Y) / .85) < M.radius + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(.09); W2.shake(7); } });
    };
    MOVE.pretzel1.see = (W, q, S) => {
      const M = MOVE.pretzel1;
      if (S.near) { W.noise(.35, .3, 1500); W.tone(160, .34, 'sawtooth', .1, 260); for (const t of [.08, .26]) W.later(t, () => { W.noise(.2, .3, 2400); W.tone(520, .16, 'square', .07, -300); W.shake(5); }); }
      return { ...S, k: 'pretzel1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.reach), dur: .8 };
    };
    // where the point stops: on the first one in its way, else at full stretch
    function point(W, x, y, a) {
      const M = MOVE.pretzel2, c = cos(a), s = sin(a); let d = split(W, x, y, a, M.far);
      for (const n of W.enemies()) { if (n.alive === false) continue; const along = (n.x - x) * c + (n.y - y) * s; if (along > 0 && along < d && abs((n.y - y) * c - (n.x - x) * s) < M.wide + 8 && W.clear(x, y, n.x, n.y)) d = along; }
      return [x + c * d, y + s * d];
    }
    MOVE.pretzel2.tick = (p, mv, dt, W) => {
      const M = MOVE.pretzel2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), [X, Y] = point(W, x, y, p.face), d = hypot(X - x, Y - y);
      SWORDS.after(.07, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((along > -8 && along < d + (e.r || 8) && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) || (hypot(e.x - X, e.y - Y) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y))) { W2.damage(e, { ...mv, type: 'skill' }, atan2(s, c)); n++; } } if (n) { W2.freeze(.15); W2.shake(10); } });
    };
    MOVE.pretzel2.see = (W, q, S) => {
      const [X, Y] = point(W, q.x, q.y, S.a);
      if (S.near) { W.noise(.2, .28, 1200); W.tone(220, .14, 'sawtooth', .12, -100); W.later(.07, () => { W.noise(.5, .36, 1900); W.tone(58, .55, 'sine', .3, -20); W.tone(300, .12, 'square', .1, -200); W.shake(10); for (let i = 1; i < 4; i++) W.later(.06 * i, () => W.noise(.06, .2, 3000 + i * 500)); }); }
      return { ...S, k: 'pretzel2', x: q.x, y: q.y, tx: X, ty: Y, dur: .85 };
    };
    SWORDS.add({
      moves: MOVE, by: { pretzel: ['pretzel1', 'pretzel2'] },
      casts: {
        // the great sword hauled back over the shoulder, then rolled round in one turn of the wrists
        pretzel1: [[0, {}], [.5, { r: [-5, -6], ang: -130, l: [-4, -5], lean: -4, crouch: 4, wide: 11 }], [1, { r: [-8, -9], ang: -160, l: [-7, -8], lean: -7, crouch: 6, wide: 13 }], [1.3, { r: [13, -3], ang: -20, l: [10, -2], lean: 11, crouch: 7, wide: 14 }], [1.9, { r: [11, 3], ang: 150, l: [8, 3], lean: 9, crouch: 6, wide: 14 }], [2.4, { r: [13, 0], ang: 20, l: [9, 0], lean: 8, crouch: 5, wide: 12 }], [3, {}]],
        // both hands draw it back level at the hip, then the whole body goes in behind the point
        pretzel2: [[0, {}], [.5, { r: [-6, 0], ang: 2, l: [-5, 1], lean: -4, crouch: 5, wide: 11 }], [1, { r: [-13, 0], ang: 0, l: [-11, 1], lean: -8, crouch: 8, wide: 14 }], [1.2, { r: [18, -1], ang: 0, l: [15, 0], lean: 16, crouch: 7, wide: 16 }], [2.4, { r: [17, 0], ang: 2, l: [14, 1], lean: 13, crouch: 6, wide: 14 }], [3, {}]],
      },
      draw: {
        pretzel1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.pretzel1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.pretzel1.wu), x = q.x - cos(q.face) * 14, y = q.y - HIP - 14;
            if (E.field(e.cam, x - 70, y - 60, x + 70, y + 60, now / 1000)) { for (let i = 0; i < 26; i++) { const k = (rnd(i + 80) + e.t * 2) % 1, a = rnd(i + 81) * TAU, r = 46 * (1 - k); E.blob(x + cos(a) * r, y + sin(a) * r * .75, 2 + 6 * k * u, 2 + 6 * k * u, .4 + .42 * k, 1.2); } E.blob(x, y, 5 + 11 * u, 5 + 11 * u, .5 + .6 * u, 1.5); E.paint(g, BIS); }
          },
        },
        pretzel2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.pretzel2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.pretzel2.wu), c = cos(q.face), s = sin(q.face), x = q.x, y = q.y - HIP;
            if (E.field(e.cam, x - 80, y - 70, x + 80, y + 60, now / 1000)) { for (let i = 0; i <= 20; i++) { const v = -16 + 40 * i / 20, w = (3 + 7 * sin(PI * i / 20)) * u + 2; E.blob(x + c * v, y + s * v, w, w, .42 + .5 * u, 1.3); } for (let i = 0; i < 18; i++) { const k = (rnd(i + 130) + e.t * 2.2) % 1, a = rnd(i + 131) * TAU, r = 44 * (1 - k); E.blob(x + c * 8 + cos(a) * r, y + s * 8 + sin(a) * r * .75, 2 + 5 * k * u, 2 + 5 * k * u, .4 + .4 * k, 1.2); } E.paint(g, BIS); }
            if (u > .7) SWORDS.pix.star(g, x + c * 30, y + s * 30, 5 + 12 * ramp(u, .7, 1), '#ffffff', .3, '#4a220a');
          },
        },
        // the thrust and the crack: a round biscuit of light breaks open at the point, one body with the blade that made it
        pretzel2: {
          dim: (e) => .65 * ramp(e.t, 0, .06) * (1 - ramp(e.t, .5, .85)),
          over(g, e, now) {
            const M = MOVE.pretzel2, T = now / 1000, x = e.x, y = e.y - HIP, X = e.tx, Y = e.ty - HIP, a = e.a, c = cos(a), s = sin(a), L = hypot(X - x, Y - y), go = ramp(e.t, 0, .07), d = e.t - .07, die = ramp(d, .24, .55); if (die >= 1) return;
            const at = (u, v) => [x + c * u - s * v, y + s * u + c * v];
            if (d >= 0 && d < .08) { g.globalAlpha = .86; E.burst(g, X, Y, '#1c0c04', '#ffd878', e.cam[0], e.cam[1], 113); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(x, X) - 120, Math.min(y, Y) - 120, Math.max(x, X) + 120, Math.max(y, Y) + 120, T)) {
              if (die < .5) for (let i = 0; i <= 24; i++) { const k = i / 24, w = (6 + 9 * k) * (1 - die * 2) + 1, [bx, by] = at(12 + (L * go - 12) * k, 0); E.blob(bx, by, w + 2, w + 2, .66, 1.2); }
              if (d >= 0) {
                const open = out(ramp(d, 0, .1)), R = M.radius * open * (1 + .2 * die);
                // the crust: a scalloped round rim
                if (die < .7) for (let i = 0; i <= 64; i++) { const t = i * TAU / 64, q = R * (1 + .11 * cos(t * 12)); E.blob(X + cos(t) * q * .9, Y + sin(t) * q * .9, 10 * (1 - die) + 2, 10 * (1 - die) + 2, .66, .9 * (1 - die)); }
                for (let j = 0; j < 7 && die < .4; j++) { const t = j * TAU / 7 + .3; E.arc(E.bolt([X, Y], [X + cos(t) * R * .92, Y + sin(t) * R * .92], 0, j + 17, 9, 10 * (1 - die) + 1, 2), 1); }
                E.blob(X, Y, 24 * open * (1 - die) + 2, 24 * open * (1 - die) + 2, 1.16 - .3 * die, 1.2 * (1 - die));
              }
              E.paint(g, BIS);
            }
            if (die < .4) { const k = 1 - die * 2.5, w = 8 * k, tip = L * go + 4; poly(g, [at(14, -w * .6), at(tip - w * 2.4, -w), at(tip, 0), at(tip - w * 2.4, w), at(14, w * .6)], HOT, '#4a220a'); }
            if (d >= 0 && die < .4) SWORDS.pix.star(g, X, Y, 24 * (1 - die * 2), '#ffffff', .3, '#4a220a');
            // the pieces of crust that fly off
            if (d >= 0) for (let i = 0; i < 70; i++) { const life = .2 + .35 * rnd(i + 140); if (d > life) continue; const t = rnd(i + 141) * TAU, v = 90 + 230 * rnd(i + 142); dot(g, X + cos(t) * (30 + v * d), Y + sin(t) * (30 + v * d) + 220 * d * d, i % 3 ? '#e09432' : '#ffd878', rnd(i + 143) < .35 ? 6 : rnd(i + 143) < .7 ? 4 : 2); }
          },
        },
        // one huge pretzel of light, drawn as fast as the blade can go
        pretzel1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .5, .8)),
          over(g, e, now) {
            const M = MOVE.pretzel1, T = now / 1000, X = e.x + cos(e.a) * e.d, Y = e.y + sin(e.a) * e.d - HIP, go = ramp(e.t, 0, M.act - .04), d = e.t - .26, die = ramp(d, .14, .5); if (die >= 1) return;
            const grow = 1.04 + .16 * out(die), n = max(2, round((KNOT.length - 1) * go) + 1), P = KNOT.slice(0, n).map(([x, y]) => [X + x * grow, Y + y * grow]), head = P[P.length - 1];
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y, '#1c0c04', '#ffd878', e.cam[0], e.cam[1], 109); g.globalAlpha = 1; }
            if (E.field(e.cam, X - 130, Y - 110, X + 130, Y + 110, T)) {
              // the thread from his blade to where the drawing starts
              if (go < .6) for (let i = 0; i <= 14; i++) { const k = i / 14; E.blob(e.x + (P[0][0] - e.x) * k, e.y - HIP + (P[0][1] - e.y + HIP) * k, 9, 9, .55, 1.2); }
              if (die < .5) for (const [x, y] of P) { E.blob(x, y, 15 * (1 - die) + 2, 15 * (1 - die) + 2, .6, 1.1); E.blob(x, y, 8 * (1 - die) + 1, 8 * (1 - die) + 1, .95, .5); }
              if (go < 1) E.blob(...head, 20, 20, 1.15, 1.3);
              E.paint(g, BIS);
            }
            if (die < .5 && P.length > 1) stroke(g, P, max(2, round(6 * (1 - die * 1.6))), HOT);
            if (go < 1) SWORDS.pix.star(g, ...head, 13, '#ffffff', .3, '#4a220a');
            if (d >= 0 && d < .2) SWORDS.pix.star(g, X, Y, 24 * (1 - ramp(d, .1, .2)), '#ffffff', .3, '#4a220a');
            // crumbs
            for (let i = 0; i < 80; i++) { const born = i < 40 ? rnd(i + 90) * M.act : .26, age = e.t - born; if (age < 0 || age > .2 + .3 * rnd(i + 91)) continue; const [kx, ky] = KNOT[Math.floor(rnd(i + 92) * KNOT.length)], a = atan2(ky, kx), v = 40 + 150 * rnd(i + 93); dot(g, X + kx * grow + cos(a) * v * age, Y + ky * grow + sin(a) * v * age + 140 * age * age, i % 3 ? '#ffd878' : '#e09432', rnd(i + 94) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= King's sword =================
  ITEMS.add([sword('kingsword', 'King\'s Sword', 'katana', 160, 4.9, { str: 'B', dex: 'B', tec: 'B' }, 'legendary', 'The notched sword of King the Conflagration, gold at the guard, its edge a comb that catches blades.', 'Karyudon', 'Omori Karyudon')]);

  {
    const E = ENERGY, FIRE = E.palette(['#1a0402', '#4a0e04', '#9a2408', '#e8641a', '#ffc23c', '#fff6d0']), INK = '#4a0e04', HOT = '#fff6d0';
    const MOVE = {
      // a winding torrent of fire runs out from the blade and burns each one in its way once
      karyu1: { name: 'Karyudon', tone: [150, 520], m: 2.6, wu: .5, act: .14, rec: .65, stam: 36, stag: 85, knock: 140, cd: 9, far: 180, fly: .3, steps: 6, wide: 30, ahead: 100 },
      // he leaps, draws two circles of fire one inside the other in the air, loops burst out of them, and dragon-headed streams pour down on everyone in front
      karyu2: { name: 'Omori Karyudon', tone: [60, 340], m: 4.2, wu: 1.6, act: .2, rec: 1.25, stam: 66, stag: 180, knock: 240, cd: 26, seek: 300, short: 175, radius: 62, fall: .3, gap: .09, streams: 8, up: 54, ahead: 130 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    // Karyudon's torrent: a point u along the way, v to the side
    const wind = (u) => sin(u / 26) * 18 * min(1, u / 50);
    MOVE.karyu1.tick = (p, mv, dt, W) => {
      const M = MOVE.karyu1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), d = split(W, x, y, p.face, M.far), struck = new Set();
      const hit = (W2, at) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { if (struck.has(e)) continue; const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (along > -8 && along < at + (e.r || 8) && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, p.face); n++; } } if (n) { W2.freeze(.08); W2.shake(6); } };
      for (let i = 1; i <= M.steps; i++) SWORDS.after(M.fly * i / M.steps, (W2) => hit(W2, d * i / M.steps + 14));
    };
    MOVE.karyu1.see = (W, q, S) => {
      const M = MOVE.karyu1;
      if (S.near) { W.noise(.6, .36, 800); W.tone(95, .5, 'sawtooth', .13, 120); W.shake(6); W.later(M.fly, () => { W.noise(.4, .3, 1500); W.tone(64, .45, 'sine', .24, -22); W.shake(6); }); }
      return { ...S, k: 'karyu1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: .85 };
    };
    // where the streams come down: the nearest enemies in front first, the rest fanned over the ground ahead. Every screen works it out alike
    function marks(W, x, y, a) {
      const M = MOVE.karyu2, P = W.enemies().filter((n) => n.alive !== false && hypot(n.x - x, n.y - y) < M.seek && abs(atan2(sin(atan2(n.y - y, n.x - x) - a), cos(atan2(n.y - y, n.x - x) - a))) < 1.3 && W.clear(x, y, n.x, n.y)).sort((m, n) => hypot(m.x - x, m.y - y) - hypot(n.x - x, n.y - y)).slice(0, M.streams).map((n) => [n.x, n.y]);
      for (const [turn, far] of [[0, 1], [-.55, 1.1], [.55, 1.1], [-1.05, .85], [1.05, .85], [-.25, .65], [.25, .65], [0, 1.45]]) { if (P.length >= M.streams) break; const d = split(W, x, y, a + turn, M.short * far); P.push([x + cos(a + turn) * d, y + sin(a + turn) * d]); }
      return P;
    }
    MOVE.karyu2.tick = (p, mv, dt, W) => {
      const M = MOVE.karyu2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const struck = new Set(), x = p.x, y = p.y;
      marks(W, x, y, p.face).forEach(([X, Y], i) => SWORDS.after(M.fall + i * M.gap, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (!struck.has(e) && hypot(e.x - X, e.y - Y) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(.09); W2.shake(9); } else W2.shake(4); }));
    };
    MOVE.karyu2.see = (W, q, S) => {
      const M = MOVE.karyu2, P = marks(W, q.x, q.y, S.a);
      if (S.near) { W.noise(.8, .34, 700); W.tone(70, .8, 'sawtooth', .12, 90); W.shake(9); P.forEach((_, i) => W.later(M.fall + i * M.gap, () => { W.noise(.4, .34, 1000 + 160 * i); W.tone(58 + 6 * i, .45, 'sine', .28, -20); W.shake(8); })); }
      return { ...S, k: 'karyu2', x: q.x, y: q.y, P, dur: M.fall + (M.streams - 1) * M.gap + .8 };
    };
    // the rings above him: offset from their middle, radii, tilt, turning speed
    const RINGS = [[-118, -6, 80, 50, .5, 3.6], [8, -44, 118, 46, -.3, -3], [120, -10, 76, 62, .8, 3.3], [-10, 16, 178, 40, .06, -2.6], [50, -36, 58, 76, -.8, 4], [-60, -26, 64, 70, .9, -3.8], [20, 24, 140, 56, -.22, 2.4]];
    // the two circles of flame, one inside the other, drawn as far round as k1 and k2, turning against each other
    function twin(g, e, x, y, k1, k2, fade, T) {
      if (fade >= .6 || k1 <= 0) return; const lines = [], thin = 1 - fade, C = [[50, k1, 4.2, 11], [96, k2, -3, 15]];
      if (E.field(e.cam, x - 140, y - 140, x + 140, y + 140, T)) {
        for (const [R, k, turn, n] of C) { if (k <= 0) continue; const a0 = -PI / 2 + e.t * turn, way = sign(turn), P = [], m = 80;
          for (let j = 0; j <= m * k; j++) { const a = a0 + way * j / m * TAU, X = x + cos(a) * R, Y = y + sin(a) * R; P.push([X, Y]); E.blob(X, Y, 12 * thin, 12 * thin, .5, 1.6 * thin); E.blob(X, Y, 8 * thin + 1, 8 * thin + 1, .75, 1 * thin); E.blob(X, Y, 4 * thin + 1, 4 * thin + 1, 1.05, .4); }
          for (let j = 0; j < n; j++) { if (j / n > k) continue; const a = a0 + way * j / n * TAU; for (let i = 1; i <= 4; i++) { const b = a - way * i * .07, r = R + i * 6; E.blob(x + cos(b) * r, y + sin(b) * r, (9 - i * 1.7) * thin, (9 - i * 1.7) * thin, .72 - .07 * i, 1.3); } }
          lines.push(P); }
        E.paint(g, FIRE);
      }
      if (fade < .4) for (const P of lines) if (P.length > 1) stroke(g, P, 4, HOT);
    }
    const onRing = (x, y, [ox, oy, rx, ry, tilt], a, k = 1) => { const u = cos(a) * rx * k, v = sin(a) * ry * k; return [x + ox * k + u * cos(tilt) - v * sin(tilt), y + oy * k + u * sin(tilt) + v * cos(tilt)]; };
    function rings(g, e, x, y, u, fade, T) {
      const lines = [];
      if (E.field(e.cam, x - 260, y - 150, x + 260, y + 130, T)) {
        RINGS.forEach((R, i) => { const k = ramp(u, i * .08, i * .08 + .5); if (k <= 0 || fade >= .45) return; const P = []; for (let j = 0; j <= 56; j++) { const a = e.t * R[5] + i * 2 + j / 56 * TAU * k; P.push(onRing(x, y, R, a, .6 + .4 * out(k))); }
          // the loops stay out of the inner circle, so that he is seen in it
          let run = []; for (const [X, Y] of P) { if (hypot(X - x, Y - y - 14) < 46) { if (run.length > 1) lines.push(run); run = []; continue; } run.push([X, Y]); E.blob(X, Y, 8 * (1 - fade) + 1, 8 * (1 - fade) + 1, .62, 1.3 * (1 - fade)); E.blob(X, Y, 4 * (1 - fade) + 1, 4 * (1 - fade) + 1, .9, .6); } if (run.length > 1) lines.push(run); });
        E.paint(g, FIRE);
      }
      if (fade < .5) for (const P of lines) stroke(g, P, 2, HOT);
    }
    // a dragon's head of molten fire at (hx, hy), looking along a, H big
    function head(g, hx, hy, a, H) {
      const flip = cos(a) < 0 ? -1 : 1, at = (u, v) => [hx + cos(a) * u * H - sin(a) * v * H * flip, hy + sin(a) * u * H + cos(a) * v * H * flip], shape = (P, col, ink) => poly(g, P.map(([u, v]) => at(u, v)), col, ink);
      shape([[-.2, -.6], [-1.5, -1.35], [-.75, -.5], [-1.7, -.55], [-.45, -.15]], '#e8641a', INK);
      shape([[-.5, -.55], [.2, -.75], [.55, -.5], [1.35, -.42], [1.6, -.2], [1.15, -.02], [.45, .02], [-.1, .2]], '#e8641a', INK);
      shape([[-.2, .2], [.45, .28], [1.25, .55], [1, .82], [.25, .72], [-.45, .45]], '#e8641a', INK);
      shape([[-.45, -.5], [.2, -.68], [.55, -.45], [1.3, -.38], [1.5, -.24], [.8, -.2], [.2, -.3]], '#ffc23c', null);
      shape([[-.1, .26], [.45, .34], [1.15, .58], [.5, .55]], '#ffc23c', null);
      shape([[.45, .02], [1.15, -.02], [1, .2], [.85, .05], [.7, .24], [.55, .04]], HOT, null);
      shape([[.6, .3], [.75, .14], [.9, .42]], HOT, null);
      shape([[.15, -.45], [.55, -.38], [.3, -.24]], '#ffffff', INK);
    }
    SWORDS.add({
      moves: MOVE, by: { kingsword: ['karyu1', 'karyu2'] },
      casts: {
        // drawn back across the body, then cut level so the fire runs off the tip
        karyu1: [[0, {}], [.5, { r: [-6, -2], ang: 170, l: [-4, 0], lean: -4, crouch: 4, wide: 11 }], [1, { r: [-9, -3], ang: 190, l: [-7, -1], lean: -6, crouch: 6, wide: 13 }], [1.25, { r: [14, -2], ang: -10, l: [8, 0], lean: 11, crouch: 6, wide: 14 }], [2.4, { r: [13, 0], ang: 10, l: [7, 1], lean: 8, crouch: 5, wide: 12 }], [3, {}]],
        // held straight up over his head and turned, then brought down at them
        karyu2: [[0, {}], [.18, { r: [-4, 4], ang: 130, l: [-3, 6], crouch: 9, wide: 12 }], [.3, { r: [8, -8], ang: -30, l: [-8, -4], hop: 36, wide: 8 }], [.45, { r: [0, -14], ang: -90, l: [-9, -6], hop: 54, wide: 9 }], [.6, { r: [-11, -2], ang: 180, l: [7, -6], hop: 56, wide: 9 }], [.75, { r: [0, 6], ang: 90, l: [8, -4], hop: 54, wide: 9 }], [1, { r: [1, -15], ang: -96, l: [-9, -8], hop: 56, lean: -5, wide: 12 }], [1.3, { r: [13, -4], ang: 25, l: [6, -3], hop: 52, lean: 12, wide: 13 }], [2.25, { r: [12, -1], ang: 35, l: [5, -1], hop: 44, lean: 9, wide: 12 }], [2.65, { r: [9, 2], ang: 40, l: [4, 2], lean: 6, crouch: 9, wide: 14 }], [3, {}]],
      },
      draw: {
        karyu1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.karyu1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.karyu1.wu), x = q.x - cos(q.face) * 14, y = q.y - HIP;
            if (E.field(e.cam, x - 70, y - 70, x + 70, y + 60, now / 1000)) { for (let i = 0; i < 24; i++) { const k = (rnd(i + 150) + e.t * 2) % 1, a = rnd(i + 151) * TAU, r = 46 * (1 - k); E.blob(x + cos(a) * r, y + sin(a) * r * .75 - 14 * k, 2 + 7 * k * u, 2 + 7 * k * u, .4 + .42 * k, 1.3); } E.blob(x, y, 5 + 11 * u, 5 + 11 * u, .5 + .6 * u, 1.6); E.paint(g, FIRE); }
          },
        },
        karyu2charge: {
          dim: (e) => .45 * ramp(e.t, 0, .5),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.karyu2.wu), x = q.x, y = q.y - HIP - MOVE.karyu2.up;
            if (u > .68) rings(g, e, x, y - 14, ramp(u, .68, 1), 0, now / 1000);
            twin(g, e, x, y, ramp(u, .27, .55), ramp(u, .45, .76), 0, now / 1000);
          },
        },
        // one torrent, thick and ragged, white down its middle, no head and no body
        karyu1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .5, .85)),
          over(g, e, now) {
            const M = MOVE.karyu1, T = now / 1000, c = cos(e.a), s = sin(e.a), go = out(ramp(e.t, 0, M.fly)), d = e.t - M.fly, die = ramp(d, .12, .52); if (die >= 1) return;
            const at = (u, v) => [e.x + c * u - s * v, e.y - HIP + s * u + c * v], far = e.d + 20, n = 56, core = [];
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, ...at(far - 20, wind(far - 20)), '#1c0602', '#ffc23c', e.cam[0], e.cam[1], 127); g.globalAlpha = 1; }
            const [mx, my] = at(far / 2, 0), B = far / 2 + 90;
            if (E.field(e.cam, mx - B, my - B, mx + B, my + B, T)) {
              for (let i = 0; i <= n; i++) {
                const k = i / n, u = 12 + (far * go - 12) * k; if (k < die * .9) continue; const q = u / far, r = (5 + 24 * min(1, q * 1.3)) * (1 - die * .6), [X, Y] = at(u, wind(u)); core.push([X, Y]);
                E.blob(X, Y, r * 1.3, r * 1.3, .46, 1.9 * (1 - die)); E.blob(X, Y, r * .8, r * .8, .68, 1.1 * (1 - die)); E.blob(X, Y, r * .34, r * .34, 1.05, .45);
                if (i % 3 === 0 && die < .5) for (let j = 1; j <= 3; j++) { const side = rnd(i + 160) < .5 ? -1 : 1, [tx, ty] = at(u - r * j * .45, wind(u) + side * r * (.6 + j * .3)); E.blob(tx, ty, r * .5 * (1 - j * .2), r * .5 * (1 - j * .2), .64 - .05 * j, 1.4); }
              }
              E.paint(g, FIRE);
            }
            if (die < .5 && core.length > 1) stroke(g, core, max(2, round(8 * (1 - die * 2))), HOT);
            for (let i = 0; i < 80; i++) { const born = rnd(i + 170) * M.fly, age = e.t - born; if (age < 0 || age > .25 + .35 * rnd(i + 171)) continue; const u = far * born / M.fly, [X, Y] = at(u, wind(u) + (rnd(i + 172) - .5) * 56); dot(g, X + (rnd(i + 173) - .5) * 60 * age, Y - 90 * age, i % 3 ? '#ffc23c' : '#fff6d0', rnd(i + 174) < .3 ? 4 : 2); }
          },
        },
        // the rings turn above; out of them the streams pour down, each with a molten head, and burst where they strike
        karyu2: {
          dim: (e) => .45 * (1 - ramp(e.t, e.dur - .35, e.dur)),
          over(g, e, now) {
            const M = MOVE.karyu2, T = now / 1000, x = e.x, y = e.y - HIP - M.up, last = M.fall + (M.streams - 1) * M.gap, gone = ramp(e.t, e.dur - .4, e.dur - .05); if (gone >= 1) return;
            const first = e.t - M.fall; if (first >= 0 && first < .08) { g.globalAlpha = .86; E.burst(g, e.P[0][0], e.P[0][1] - HIP, '#1c0602', '#ffc23c', e.cam[0], e.cam[1], 131); g.globalAlpha = 1; }
            const out2 = ramp(e.t, last, e.dur - .1); rings(g, e, x, y - 14, 1, out2, T); twin(g, e, x, y, 1, 1, out2, T);
            const heads = [];
            e.P.forEach(([px, py], i) => {
              const hit = M.fall + i * M.gap, go = ramp(e.t, max(0, hit - M.fall), hit) ** 1.5, d = e.t - hit, die = ramp(d, .14, .36); if (go <= 0 || die >= .7) return;
              const tx = px, ty = py - HIP, ang = -PI / 2 + (i % 2 ? 1 : -1) * (.25 + .28 * i), sx = x + cos(ang) * 96, sy = y + sin(ang) * 96, side = i % 2 ? 1 : -1;
              const path = (k) => { const v = 1 - k; return [v * v * v * sx + 3 * v * v * k * (sx + side * 90) + 3 * v * k * k * (tx - side * 50) + k * k * k * tx, v * v * v * sy + 3 * v * v * k * (sy - 30) + 3 * v * k * k * (ty - 120) + k * k * k * ty]; };
              const core = [], from = die;
              if (E.field(e.cam, Math.min(sx, tx) - 120, Math.min(sy, ty) - 140, Math.max(sx, tx) + 120, Math.max(sy, ty) + 90, T + i)) {
                for (let j = 0; j <= 44; j++) { const k = from + (go - from) * j / 44, r = (5 + 13 * k) * (1 - die) + 1, [X, Y] = path(k); core.push([X, Y]); E.blob(X, Y, r * 1.25, r * 1.25, .52, 1.4 * (1 - die)); E.blob(X, Y, r * .75, r * .75, .8, .8 * (1 - die)); }
                if (d >= 0) { const open = out(ramp(d, 0, .12)), R = M.radius * open * (1 - die * .7); E.blob(tx, ty + 8, R * 1.25, R * .8, .62, 1.8 * (1 - die)); E.blob(tx, ty, R * .7, R * .6, .95, 1.2 * (1 - die)); E.blob(tx, ty, R * .34, R * .3, 1.18, .8 * (1 - die)); if (die < .35) for (let j = 0; j < 5; j++) { const a = -PI * (j + .5) / 5; E.arc(E.bolt([tx, ty], [tx + cos(a) * R * 1.5, ty + sin(a) * R * 1.7], T, j + i * 9, 9, 8 * (1 - die) + 1, 2), .98); } }
                E.paint(g, FIRE);
              }
              if (die < .5 && core.length > 1) stroke(g, core, 3, HOT);
              if (d < .06) { const [hx, hy] = path(go), [bx, by] = path(max(0, go - .05)); heads.push([hx, hy, atan2(hy - by, hx - bx)]); }
              if (d >= 0) for (let j = 0; j < 30; j++) { const life = .2 + .3 * rnd(j + i * 40 + 180); if (d > life) continue; const a = -rnd(j + i * 40 + 181) * PI, v = 90 + 200 * rnd(j + i * 40 + 182); dot(g, tx + cos(a) * (16 + v * d), ty + sin(a) * (16 + v * d) + 260 * d * d, j % 3 ? '#ffc23c' : '#fff6d0', rnd(j + 183) < .3 ? 4 : 2); }
            });
            for (const h of heads) head(g, ...h, 36);
          },
        },
      },
    });
  }

  // ================= Smoothie's claymore =================
  ITEMS.add([sword('smoothiesword', 'Smoothie\'s Sword', 'greatsword', 162, 6.6, { str: 'A', dex: 'C', tec: 'B' }, 'legendary', 'The long claymore of Sweet Commander Charlotte Smoothie, the Minister of Juice.', 'Juice Slash', 'Giant Wring')]);

  {
    const E = ENERGY, JUICE = E.palette(['#1a0410', '#4a0a2c', '#96164e', '#e0386c', '#ff9a7a', '#fff0d8']), INK = '#4a0a2c', HOT = '#fff0d8';
    const MOVE = {
      // a crescent of juice flies off the blade, joined to it by its own wake, and cuts each one it crosses
      smooth1: { name: 'Juice Slash', tone: [130, 420], m: 2.9, wu: .48, act: .14, rec: .65, stam: 34, stag: 80, knock: 130, cd: 8, far: 175, fly: .3, steps: 6, wide: 66, ahead: 100 },
      // the juice she has wrung out swells the claymore into a giant's blade, and it comes down from overhead
      smooth2: { name: 'Giant Wring', tone: [70, 240], m: 4.2, wu: 1, act: .16, rec: 1, stam: 56, stag: 170, knock: 260, cd: 18, far: 160, wide: 34, radius: 68, ahead: 120 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    // a body of juice along f, w(k) thick: smooth and glossy, beads hanging off its edge
    function liquid(f, w, n, seed, T, thin = 1) {
      for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; E.blob(X, Y, r * 1.2, r * 1.2, .5, .7 * thin); E.blob(X, Y, r * .82, r * .82, .68, .5); E.blob(X, Y, r * .3, r * .3, 1.08, .25);
        if (i % 6 === 2 && k > .1 && k < .95) { const a = rnd(i + seed) * TAU + T * 2, d = r * (1.3 + .7 * rnd(i * 5 + seed)); E.blob(X + cos(a) * d, Y + sin(a) * d, r * .34 + 2, r * .42 + 2, .68, .3); } }
    }
    const streak = (g, f, w) => { if (w >= 2) stroke(g, Array.from({ length: 30 }, (_, i) => f(.08 + .84 * i / 29)), round(w), HOT); };
    const drops = (g, X, Y, d, n, seed, spread) => { for (let i = 0; i < n; i++) { const life = .22 + .34 * rnd(i + seed); if (d > life) continue; const a = rnd(i + seed + 1) * TAU, v = 80 + 210 * rnd(i + seed + 2); dot(g, X + cos(a) * (spread + v * d), Y + sin(a) * (spread * .7 + v * d) + 280 * d * d, i % 3 ? '#e0386c' : '#ff9a7a', rnd(i + seed + 3) < .3 ? 6 : 4); } };
    MOVE.smooth1.tick = (p, mv, dt, W) => {
      const M = MOVE.smooth1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), a = p.face, d = split(W, x, y, a, M.far), struck = new Set();
      const hit = (W2, at) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { if (struck.has(e)) continue; const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (along > -8 && along < at + (e.r || 8) && off < (along > 40 ? M.wide : 26) + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.09); W2.shake(6); } };
      for (let i = 1; i <= M.steps; i++) SWORDS.after(M.fly * i / M.steps, (W2) => hit(W2, d * i / M.steps + 12));
    };
    MOVE.smooth1.see = (W, q, S) => {
      const M = MOVE.smooth1;
      if (S.near) { W.noise(.4, .32, 1100); W.tone(240, .3, 'sine', .14, 380); W.shake(5); W.later(M.fly, () => { W.noise(.45, .26, 700); W.tone(180, .25, 'sine', .14, -120); W.shake(4); }); }
      return { ...S, k: 'smooth1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: .85 };
    };
    MOVE.smooth2.tick = (p, mv, dt, W) => {
      const M = MOVE.smooth2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), d = split(W, x, y, p.face, M.far), X = x + c * d, Y = y + s * d;
      SWORDS.after(.16, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((along > -8 && along < d && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) || (hypot(e.x - X, (e.y - Y) / .8) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y))) { W2.damage(e, { ...mv, type: 'skill' }, p.face); n++; } } if (n) W2.freeze(.16); W2.shake(12); });
    };
    MOVE.smooth2.see = (W, q, S) => {
      const M = MOVE.smooth2;
      if (S.near) { W.noise(.3, .3, 500); W.tone(300, .18, 'sawtooth', .1, -220); W.later(.16, () => { W.noise(.7, .42, 800); W.tone(52, .7, 'sine', .34, -18); W.tone(140, .3, 'sine', .16, -90); W.shake(12); }); }
      return { ...S, k: 'smooth2', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.1 };
    };
    SWORDS.add({
      moves: MOVE, by: { smoothiesword: ['smooth1', 'smooth2'] },
      casts: {
        // the claymore wound back low, then one level sweep with the whole body
        smooth1: [[0, {}], [.5, { r: [-6, 1], ang: 165, l: [-5, 2], lean: -4, crouch: 5, wide: 11 }], [1, { r: [-9, 0], ang: 190, l: [-8, 1], lean: -7, crouch: 7, wide: 13 }], [1.25, { r: [14, -2], ang: -15, l: [11, -1], lean: 12, crouch: 6, wide: 14 }], [2.4, { r: [12, -1], ang: -30, l: [9, 0], lean: 8, crouch: 5, wide: 12 }], [3, {}]],
        // raised in both hands straight overhead, held while it swells, and brought all the way down
        smooth2: [[0, {}], [.3, { r: [3, -12], ang: -90, l: [1, -11], crouch: 3, wide: 11 }], [1, { r: [-4, -15], ang: -112, l: [-6, -14], lean: -8, crouch: 2, wide: 14 }], [1.25, { r: [14, 2], ang: 35, l: [11, 2], lean: 15, crouch: 10, wide: 16 }], [2.4, { r: [13, 3], ang: 40, l: [10, 3], lean: 12, crouch: 9, wide: 15 }], [3, {}]],
      },
      draw: {
        smooth1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.smooth1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.smooth1.wu), x = q.x - cos(q.face) * 16, y = q.y - HIP;
            if (E.field(e.cam, x - 70, y - 60, x + 70, y + 60, now / 1000)) { for (let i = 0; i < 20; i++) { const k = (rnd(i + 190) + e.t * 1.8) % 1, a = rnd(i + 191) * TAU, r = 46 * (1 - k); E.blob(x + cos(a) * r, y + sin(a) * r * .75, 2 + 6 * k * u, 3 + 6 * k * u, .5 + .3 * k, .4); } E.blob(x, y, 5 + 12 * u, 5 + 12 * u, .55 + .55 * u, .9); E.paint(g, JUICE); }
          },
        },
        smooth2charge: {
          dim: (e) => .6 * ramp(e.t, 0, MOVE.smooth2.wu),
          over(g, e, now) {
            const q = e.q, T = now / 1000, u = ramp(e.t, 0, MOVE.smooth2.wu), x = q.x - cos(q.face) * 6, y = q.y - HIP - 14, H = 24 + 112 * out(ramp(u, .15, .9)), B = (k) => [x - cos(q.face) * 14 * k * k + sin(k * 7 + e.t * 9) * 2, y - H * k];
            if (E.field(e.cam, x - 90, y - 180, x + 90, y + 60, T)) { liquid(B, (k) => (4 + 17 * sin(PI * min(1, k * .8 + .1))) * (.35 + .65 * u), 50, 5, T); for (let i = 0; i < 22; i++) { const k = (rnd(i + 195) + e.t * 1.5) % 1, a = rnd(i + 196) * TAU, r = 58 * (1 - k); E.blob(x + cos(a) * r, y - H * .5 + sin(a) * r, 2 + 5 * k * u, 3 + 5 * k * u, .55 + .3 * k, .4); } E.paint(g, JUICE); }
            streak(g, B, 7 * u);
          },
        },
        // the thrown crescent
        smooth1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .5, .85)),
          over(g, e, now) {
            const M = MOVE.smooth1, T = now / 1000, c = cos(e.a), s = sin(e.a), go = out(ramp(e.t, 0, M.fly)), d = e.t - M.fly, die = ramp(d, .1, .42); if (die >= 1) return;
            const at = (u, v) => [e.x + c * u - s * v, e.y - HIP + s * u + c * v], u = 30 + (e.d - 16) * go, open = .5 + .5 * go;
            const C = curve(at(u - 46, -M.wide * open), at(u + 56, 0), at(u - 46, M.wide * open)), W0 = curve(at(12 + (u - 12) * die, 0), at((u + 12) / 2, 0), at(u + 4, 0)), cw = (k) => 3 + 19 * sin(PI * k);
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, ...at(u, 0), '#1a0410', '#ff9a7a', e.cam[0], e.cam[1], 137); g.globalAlpha = 1; }
            const [mx, my] = at(u / 2, 0), B = u / 2 + 120;
            if (E.field(e.cam, mx - B, my - B, mx + B, my + B, T)) { liquid(W0, (k) => 3 + 8 * k, 36, 3, T, 1 - die); liquid(C, cw, 64, 9, T, 1 - die * .85); E.paint(g, JUICE); }
            if (die < .55) streak(g, C, 6 * (1 - die * 1.7));
            if (d >= 0) drops(g, ...at(u, 0), d, 70, 200, 20);
          },
        },
        // the giant's cut: one huge blade of juice from over her head down into the ground, and the splash it makes
        smooth2: {
          dim: (e) => .65 * (1 - ramp(e.t, .7, 1.1)),
          over(g, e, now) {
            const M = MOVE.smooth2, T = now / 1000, x = e.x, y = e.y - HIP - 14, X = e.x + cos(e.a) * (e.d + 14), Y = e.y + sin(e.a) * (e.d + 14), go = ramp(e.t, 0, .16) ** 1.6, d = e.t - .16, die = ramp(d, .2, .72); if (die >= 1) return;
            const C = curve([x - cos(e.a) * 16, y - 140], [X, min(y, Y) - 150], [X, Y]), part = (k) => C(k * go), w = (k) => 4 + 40 * sin(PI * min(1, k * go * .85 + .06));
            if (d >= 0 && d < .08) { g.globalAlpha = .86; E.burst(g, X, Y - 16, '#1a0410', '#ff9a7a', e.cam[0], e.cam[1], 139); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(x, X) - 160, Math.min(y, Y) - 200, Math.max(x, X) + 160, Math.max(y, Y) + 110, T)) {
              liquid(part, w, 80, 7, T, 1 - die);
              if (d >= 0) {
                const open = out(ramp(d, 0, .16)), R = M.radius * open;
                E.blob(X, Y, R * 1.45 * (1 - die * .5) + 2, R * .55 * (1 - die) + 2, .68, .9);
                E.blob(X, Y - 6, R * .8 * (1 - die) + 2, R * .5 * (1 - die) + 2, 1.08, .6);
                // the splash thrown up in a crown
                for (let j = 0; j < 11; j++) { const a = -PI * (j + .5) / 11, L = (50 + 46 * rnd(j + 40)) * open, z = 1 - die; for (let i = 1; i <= 8; i++) { const k = i / 8; E.blob(X + cos(a) * L * k * 1.25, Y + sin(a) * L * k + 70 * die * k, (11 - 7 * k) * z, (13 - 8 * k) * z, .72, .5); } E.blob(X + cos(a) * L * 1.5, Y + sin(a) * L * 1.2 + 110 * die, 8 * z, 10 * z, .8, .3); }
              }
              E.paint(g, JUICE);
            }
            if (die < .45) streak(g, part, 12 * (1 - die * 2));
            if (d >= 0 && die < .3) SWORDS.pix.star(g, X, Y - 6, 28 * (1 - die * 3), '#ffffff', .3, INK);
            if (d >= 0) drops(g, X, Y - 10, d, 120, 240, 34);
          },
        },
      },
    });
  }

  // ================= Bamboo, T-Bone's sword =================
  ITEMS.add([sword('bamboo', 'Bamboo', 'greatsword', 156, 5.8, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'The long bastard sword of Vice Admiral T-Bone, the Ship Cutter. It cuts in straight lines and right angles.', 'Bone Soir', 'Bone Odori')]);

  {
    const E = ENERGY, BONE = E.palette(['#04140a', '#0c3620', '#1c6a3c', '#4ab86a', '#b8f4b0', '#fbfff4']), INK = '#0c3620', HOT = '#fbfff4';
    const MOVE = {
      // three squares are cut out of the air one inside the other, closing on the spot: the middle is cut three times
      bamboo1: { name: 'Bone Soir', tone: [300, 700], m: 1.15, wu: .55, act: .14, rec: .7, stam: 36, stag: 40, knock: 20, cd: 10, far: 90, seek: 190, sizes: [72, 48, 26], gap: .13, ahead: 100 },
      // one flying cut that only goes straight and turns at right angles, through whatever stands on its way
      bamboo2: { name: 'Bone Odori', tone: [200, 900], m: 4.2, wu: .85, act: .14, rec: .9, stam: 52, stag: 150, knock: 220, cd: 17, far: 236, fly: .42, wide: 30, ahead: 140 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    // the flying cut's way, ahead of him (u) and to the side (v)
    const WAY = [[14, 0], [56, 0], [56, -62], [118, -62], [118, 54], [180, 54], [180, 0], [236, 0]];
    const way = (x, y, a, d) => { const k = d / MOVE.bamboo2.far, c = cos(a), s = sin(a); return WAY.map(([u, v]) => [x + c * u * k - s * v * k, y + s * u * k + c * v * k]); };
    // the path as far as k (0..1) of its whole length
    function upto(P, k) {
      const L = P.slice(1).map((q, i) => hypot(q[0] - P[i][0], q[1] - P[i][1])); let left = L.reduce((m, n) => m + n, 0) * k; const out = [P[0]];
      for (let i = 0; i < L.length && left > 0; i++) { const t = min(1, left / (L[i] || 1)); out.push([P[i][0] + (P[i + 1][0] - P[i][0]) * t, P[i][1] + (P[i + 1][1] - P[i][1]) * t]); left -= L[i]; }
      return out;
    }
    // a thin body of light round a path, and the hard white edge of the cut down its middle
    function glow(P, w) { for (let j = 0; j + 1 < P.length; j++) { const [a, b] = P[j], [c, d] = P[j + 1], m = Math.ceil(hypot(c - a, d - b) / 6) || 1; for (let i = 0; i <= m; i++) { const k = i / m; E.blob(a + (c - a) * k, b + (d - b) * k, w, w, .6, .7); E.blob(a + (c - a) * k, b + (d - b) * k, w * .5, w * .5, .95, .3); } } }
    function edge(g, P, w) { if (w < 2) return; for (let j = 0; j + 1 < P.length; j++) { const [a, b] = P[j], [c, d] = P[j + 1], L = hypot(c - a, d - b) || 1, ux = (c - a) / L, uy = (d - b) / L, h = w / 2; poly(g, [[a - ux * h - uy * h, b - uy * h + ux * h], [c + ux * h - uy * h, d + uy * h + ux * h], [c + ux * h + uy * h, d + uy * h - ux * h], [a - ux * h + uy * h, b - uy * h - ux * h]], HOT, null); } }
    // where the squares close: on the nearest enemy in front, or ahead. Every screen works it out alike
    function mark(W, x, y, a) {
      const M = MOVE.bamboo1; let best = null, near = M.seek;
      for (const n of W.enemies()) { if (n.alive === false) continue; const d = hypot(n.x - x, n.y - y), off = abs(atan2(sin(atan2(n.y - y, n.x - x) - a), cos(atan2(n.y - y, n.x - x) - a))); if (d < near && off < .7 && W.clear(x, y, n.x, n.y)) { near = d; best = n; } }
      if (best) return [best.x, best.y];
      const d = split(W, x, y, a, M.far); return [x + cos(a) * d, y + sin(a) * d];
    }
    MOVE.bamboo1.tick = (p, mv, dt, W) => {
      const M = MOVE.bamboo1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const [X, Y] = mark(W, p.x, p.y, p.face);
      M.sizes.forEach((R, i) => SWORDS.after(.08 + i * M.gap, (W2) => { if (p.state === 'dead') return; const last = i === M.sizes.length - 1; let n = 0; for (const e of W2.targets()) if (abs(e.x - X) < R + (e.r || 8) && abs(e.y - Y) < R * .8 + (e.r || 8) && W2.clear(X, Y, e.x, e.y)) { W2.damage(e, { ...mv, stag: last ? 90 : mv.stag, knock: last ? 120 : mv.knock, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; } if (n) { W2.freeze(last ? .12 : .05); W2.shake(last ? 9 : 4); } }));
    };
    MOVE.bamboo1.see = (W, q, S) => {
      const M = MOVE.bamboo1, [X, Y] = mark(W, q.x, q.y, S.a);
      if (S.near) M.sizes.forEach((_, i) => W.later(.08 + i * M.gap, () => { W.noise(.16, .3, 3200 + 900 * i); W.tone(900 + 300 * i, .14, 'square', .08, -500); W.shake(4 + 2 * i); if (i === 2) W.tone(70, .4, 'sine', .24, -24); }));
      return { ...S, k: 'bamboo1', x: q.x, y: q.y, tx: X, ty: Y, dur: .9 };
    };
    MOVE.bamboo2.tick = (p, mv, dt, W) => {
      const M = MOVE.bamboo2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, P = way(x, y, p.face, split(W, x, y, p.face, M.far)), struck = new Set(), steps = 10;
      for (let i = 1; i <= steps; i++) SWORDS.after(M.fly * i / steps, (W2) => { if (p.state === 'dead') return; const Q = upto(P, i / steps); let n = 0; for (const e of W2.targets()) { if (struck.has(e)) continue; const near = Q.slice(1).some((b, j) => { const a = Q[j], dx = b[0] - a[0], dy = b[1] - a[1], k = max(0, min(1, ((e.x - a[0]) * dx + (e.y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return hypot(e.x - a[0] - dx * k, e.y - a[1] - dy * k) < M.wide + (e.r || 8); }); if (near && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, p.face); n++; } } if (n) { W2.freeze(.1); W2.shake(8); } });
    };
    MOVE.bamboo2.see = (W, q, S) => {
      const M = MOVE.bamboo2;
      if (S.near) { W.noise(.45, .3, 2600); for (let i = 0; i < 7; i++) W.later(M.fly * i / 7, () => { W.tone(500 + 130 * i, .08, 'square', .07, 200); W.noise(.07, .2, 4200); W.shake(3); }); W.later(M.fly, () => { W.noise(.45, .34, 1800); W.tone(62, .5, 'sine', .28, -20); W.shake(9); }); }
      return { ...S, k: 'bamboo2', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: M.fly + .55 };
    };
    SWORDS.add({
      moves: MOVE, by: { bamboo: ['bamboo1', 'bamboo2'] },
      casts: {
        // the blade held upright before him, then three straight strokes, each at a right angle to the last
        bamboo1: [[0, {}], [.6, { r: [4, -10], ang: -90, l: [2, -8], crouch: 3, wide: 10 }], [1, { r: [-4, -12], ang: -90, l: [-6, -10], lean: -4, crouch: 5, wide: 12 }], [1.3, { r: [12, -10], ang: 0, l: [8, -8], lean: 6, wide: 13 }], [1.7, { r: [12, 4], ang: 90, l: [8, 4], lean: 9, crouch: 7, wide: 14 }], [2.1, { r: [-4, 4], ang: 180, l: [-6, 4], crouch: 6, wide: 13 }], [2.6, { r: [8, -2], ang: 0, l: [5, -1], crouch: 4, wide: 11 }], [3, {}]],
        // drawn back level beside his head, then shot out straight
        bamboo2: [[0, {}], [.6, { r: [-7, -6], ang: 0, l: [-3, -5], lean: -4, crouch: 5, wide: 11 }], [1, { r: [-11, -6], ang: 0, l: [-6, -5], lean: -8, crouch: 7, wide: 14 }], [1.2, { r: [17, -3], ang: 0, l: [13, -2], lean: 14, crouch: 8, wide: 16 }], [2.4, { r: [15, -2], ang: 0, l: [11, -1], lean: 11, crouch: 6, wide: 14 }], [3, {}]],
      },
      draw: {
        bamboo1charge: {
          dim: (e) => .5 * ramp(e.t, 0, MOVE.bamboo1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.bamboo1.wu), x = q.x, y = q.y - HIP - 16, R = 34 * (1 - u) + 12, P = [[x - R, y - R], [x + R, y - R], [x + R, y + R], [x - R, y + R], [x - R, y - R]];
            if (E.field(e.cam, x - 70, y - 70, x + 70, y + 70, now / 1000)) { glow(upto(P, u), 4 + 3 * u); E.paint(g, BONE); }
            edge(g, upto(P, u), 2);
            if (u > .75) SWORDS.pix.star(g, x, y, 5 + 11 * ramp(u, .75, 1), '#ffffff', .3, INK);
          },
        },
        bamboo2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.bamboo2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.bamboo2.wu), c = cos(q.face), s = sin(q.face), x = q.x, y = q.y - HIP - 6, P = [[x - c * 16, y - s * 16], [x + c * (-16 + 52 * u), y + s * (-16 + 52 * u)]];
            if (E.field(e.cam, x - 80, y - 70, x + 80, y + 60, now / 1000)) { glow(P, 4 + 7 * u); for (let i = 0; i < 16; i++) { const k = (rnd(i + 210) + e.t * 2) % 1, a = floor(rnd(i + 211) * 4) * PI / 2, r = 44 * (1 - k); E.blob(x + cos(a) * r + (rnd(i + 212) - .5) * 30, y + sin(a) * r, 2 + 5 * k * u, 2 + 5 * k * u, .5 + .3 * k, .4); } E.paint(g, BONE); }
            edge(g, P, 3);
          },
        },
        // the squares
        bamboo1: {
          dim: (e) => .6 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .55, .9)),
          over(g, e, now) {
            const M = MOVE.bamboo1, T = now / 1000, X = e.tx, Y = e.ty - HIP + 8, d = e.t - .08 - 2 * M.gap, die = ramp(d, .18, .5); if (die >= 1) return;
            const paths = M.sizes.map((R, i) => { const k = ramp(e.t, i * M.gap, i * M.gap + .1), z = R * (1 + .12 * die); return k <= 0 ? null : upto([[X - z, Y - z * .8], [X + z, Y - z * .8], [X + z, Y + z * .8], [X - z, Y + z * .8], [X - z, Y - z * .8]], k); }).filter(Boolean);
            const lead = [[e.x, e.y - HIP], [e.x, Y], [X - M.sizes[0], Y]];
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y, '#04140a', '#b8f4b0', e.cam[0], e.cam[1], 149); g.globalAlpha = 1; }
            if (die < .6 && E.field(e.cam, Math.min(e.x, X) - 110, Math.min(e.y, Y) - 110, Math.max(e.x, X) + 110, Math.max(e.y, Y) + 100, T)) {
              paths.forEach((P, i) => glow(P, (9 - i) * (1 - die) + 1)); if (e.t < .2) glow(lead, 5);
              if (d >= 0) E.blob(X, Y, 30 * (1 - die) * out(ramp(d, 0, .08)) + 2, 26 * (1 - die) * out(ramp(d, 0, .08)) + 2, 1.1, .7);
              E.paint(g, BONE);
            }
            for (const P of paths) edge(g, P, round(5 * (1 - die))); if (e.t < .2) edge(g, lead, 3);
            if (d >= 0 && die < .4) SWORDS.pix.star(g, X, Y, 26 * (1 - die * 2), '#ffffff', .3, INK);
            if (d >= 0) for (let i = 0; i < 60; i++) { const life = .2 + .3 * rnd(i + 250); if (d > life) continue; const side = floor(rnd(i + 251) * 4) * PI / 2, v = 90 + 180 * rnd(i + 252), w = (rnd(i + 253) - .5) * 120; dot(g, X + cos(side) * (60 + v * d) - sin(side) * w, Y + sin(side) * (48 + v * d) + cos(side) * w * .8, i % 3 ? '#b8f4b0' : '#ffffff', rnd(i + 254) < .3 ? 4 : 2); }
          },
        },
        // the flying cut, drawn as far as it has flown, its point at the head of it
        bamboo2: {
          dim: (e) => .65 * ramp(e.t, 0, .06) * (1 - ramp(e.t, e.dur - .3, e.dur)),
          over(g, e, now) {
            const M = MOVE.bamboo2, T = now / 1000, go = ramp(e.t, 0, M.fly), d = e.t - M.fly, die = ramp(d, .12, .5); if (die >= 1) return;
            const full = way(e.x, e.y - HIP, e.a, e.d), P = upto(full, go), head = P[P.length - 1];
            const xs = full.map((q) => q[0]), ys = full.map((q) => q[1]);
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, ...head, '#04140a', '#b8f4b0', e.cam[0], e.cam[1], 151); g.globalAlpha = 1; }
            if (die < .6 && E.field(e.cam, Math.min(...xs) - 60, Math.min(...ys) - 60, Math.max(...xs) + 60, Math.max(...ys) + 60, T)) { glow(P, 13 * (1 - die) + 1); if (go >= 1) E.blob(...head, 30 * (1 - die) + 2, 30 * (1 - die) + 2, 1.05, .8); E.paint(g, BONE); }
            edge(g, P, round(6 * (1 - die)));
            for (let i = 0; i < 80; i++) { const born = rnd(i + 260) * M.fly, age = e.t - born; if (age < 0 || age > .2 + .3 * rnd(i + 261)) continue; const Q = upto(full, born / M.fly), [X, Y] = Q[Q.length - 1], a = floor(rnd(i + 262) * 4) * PI / 2, v = 60 + 130 * rnd(i + 263); dot(g, X + cos(a) * v * age, Y + sin(a) * v * age, i % 3 ? '#b8f4b0' : '#ffffff', rnd(i + 264) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= Soto Muso, Kawamatsu's sword =================
  ITEMS.add([sword('sotomuso', 'Soto Muso', 'katana', 155, 4.6, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'The sword of Kawamatsu the Kappa, one of the Nine Red Scabbards. A single swing blows men back.', 'Yorikiri', 'Amano-gawa')]);

  {
    const E = ENERGY, WATER = E.palette(['#040e22', '#0a2a5a', '#14569a', '#2a96d8', '#8ce0f8', '#f4fdff']), INK = '#0a2a5a', HOT = '#f4fdff';
    const MOVE = {
      // a great wave curls up out of the cut and throws whoever it breaks on
      soto1: { name: 'Yorikiri', tone: [100, 340], m: 2.9, wu: .52, act: .14, rec: .7, stam: 36, stag: 110, knock: 340, cd: 9, far: 105, wide: 34, radius: 66, ahead: 100 },
      // he leaps and cuts down: the river spreads out flat from under him in a circle, taking everyone as it reaches them
      soto2: { name: 'Amano-gawa', tone: [160, 600], m: 3.8, wu: .9, act: .14, rec: .9, stam: 54, stag: 140, knock: 230, cd: 19, radius: 160, flat: .6, steps: 6, spread: .34, ahead: 130 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    function water(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.4 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .3, r * .3, 1.05, .4); } }
    const edge = (g, f, w) => { if (w >= 2) stroke(g, Array.from({ length: 40 }, (_, i) => f(.06 + .88 * i / 39)), round(w), HOT); };
    const spray = (g, X, Y, d, n, seed, rx, up) => { for (let i = 0; i < n; i++) { const life = .2 + .36 * rnd(i + seed); if (d > life) continue; const a = -PI * rnd(i + seed + 1), v = 70 + 200 * rnd(i + seed + 2); dot(g, X + cos(a) * (rx * rnd(i + seed + 3) + v * d), Y + sin(a) * (up + v * d) + 300 * d * d, i % 3 ? '#8ce0f8' : '#ffffff', rnd(i + seed + 4) < .3 ? 4 : 2); } };
    MOVE.soto1.tick = (p, mv, dt, W) => {
      const M = MOVE.soto1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, c = cos(p.face), s = sin(p.face), d = split(W, x, y, p.face, M.far), X = x + c * d, Y = y + s * d;
      SWORDS.after(.14, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const along = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((along > -8 && along < d && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) || (hypot(e.x - X, (e.y - Y) / .8) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y))) { W2.damage(e, { ...mv, type: 'skill' }, p.face); n++; } } if (n) { W2.freeze(.12); W2.shake(9); } });
    };
    MOVE.soto1.see = (W, q, S) => {
      const M = MOVE.soto1;
      if (S.near) { W.noise(.6, .36, 500); W.tone(120, .4, 'sine', .14, 120); W.later(.14, () => { W.noise(.55, .38, 1000); W.tone(60, .5, 'sine', .28, -20); W.shake(8); }); }
      return { ...S, k: 'soto1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1 };
    };
    MOVE.soto2.tick = (p, mv, dt, W) => {
      const M = MOVE.soto2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, struck = new Set();
      for (let i = 1; i <= M.steps; i++) SWORDS.after(.08 + M.spread * (i - 1) / M.steps, (W2) => { if (p.state === 'dead') return; const R = M.radius * i / M.steps; let n = 0; for (const e of W2.targets()) if (!struck.has(e) && hypot(e.x - x, (e.y - y) / M.flat) < R + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(.1); W2.shake(8); } });
    };
    MOVE.soto2.see = (W, q, S) => {
      const M = MOVE.soto2;
      if (S.near) { W.noise(.3, .28, 3000); W.tone(700, .2, 'sine', .12, -500); W.later(.08, () => { W.noise(.8, .4, 900); W.tone(56, .7, 'sine', .32, -18); W.shake(11); }); W.later(.08 + M.spread / 2, () => W.noise(.5, .26, 1600)); }
      return { ...S, k: 'soto2', x: q.x, y: q.y, dur: 1.15 };
    };
    SWORDS.add({
      moves: MOVE, by: { sotomuso: ['soto1', 'soto2'] },
      casts: {
        // drawn low behind the hip and heaved through with the shoulder, like forcing a man out of the ring
        soto1: [[0, {}], [.5, { r: [-6, 3], ang: 155, l: [-4, 4], lean: -3, crouch: 8, wide: 13 }], [1, { r: [-9, 5], ang: 140, l: [-7, 6], lean: -5, crouch: 10, wide: 15 }], [1.3, { r: [15, -5], ang: -45, l: [11, -2], lean: 14, crouch: 6, wide: 15 }], [2.4, { r: [13, -6], ang: -60, l: [9, -3], lean: 10, crouch: 5, wide: 13 }], [3, {}]],
        // a leap with the blade held back, one cut on the way down, and the landing
        soto2: [[0, {}], [.2, { r: [-5, 3], ang: 160, l: [-3, 4], crouch: 9, wide: 12 }], [.55, { r: [-9, -6], ang: 180, l: [8, -4], hop: 40, lean: -5, wide: 8 }], [1, { r: [-10, -10], ang: 200, l: [9, -3], hop: 54, lean: -7, wide: 8 }], [1.3, { r: [13, 3], ang: 30, l: [-8, -2], hop: 6, lean: 13, crouch: 10, wide: 16 }], [2.4, { r: [12, 4], ang: 35, l: [-7, -1], lean: 10, crouch: 9, wide: 15 }], [3, {}]],
      },
      draw: {
        soto1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.soto1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.soto1.wu), x = q.x - cos(q.face) * 14, y = q.y - HIP + 6;
            if (E.field(e.cam, x - 80, y - 60, x + 80, y + 50, now / 1000)) { for (let i = 0; i <= 30; i++) { const k = i / 30; if (k > u) break; const a = k * 9 + e.t * 10, r = 10 + 30 * k; E.blob(x + cos(a) * r, y + sin(a) * r * .4, 3 + 5 * k, 3 + 5 * k, .5 + .35 * k, 1); } E.blob(x, y, 6 + 10 * u, 5 + 8 * u, .55 + .5 * u, 1.2); E.paint(g, WATER); }
          },
        },
        soto2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.soto2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.soto2.wu), c = cos(q.face), x = q.x, y = q.y - HIP - 46 * ramp(u, .2, .9);
            const tail = curve([x - c * 8, y], [x - c * 60, y - 26], [x - c * (30 + 60 * u), y + 24]);
            if (E.field(e.cam, x - 130, y - 90, x + 130, q.y + 50, now / 1000)) { water(tail, (k) => (3 + 12 * sin(PI * k)) * u, 40); if (u > .15) water(curve([q.x, q.y + 6], [q.x + 10, q.y - 20], [x, y + 10]), (k) => 2 + 5 * (1 - k), 22, 1 - ramp(u, .5, 1)); E.paint(g, WATER); }
            edge(g, tail, 4 * u);
            if (u > .75) SWORDS.pix.star(g, x - c * 12, y - 4, 5 + 11 * ramp(u, .75, 1), '#ffffff', .3, INK);
          },
        },
        // the wave that forces them out: it runs from the blade, rears up and curls over
        soto1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .65, 1)),
          over(g, e, now) {
            const M = MOVE.soto1, T = now / 1000, c = cos(e.a), s = sin(e.a), go = out(ramp(e.t, 0, .2)), d = e.t - .14, die = ramp(d, .24, .66); if (die >= 1) return;
            const side = c < -.01 ? -1 : 1, X = e.x + c * (e.d + 14), Y = e.y + s * (e.d + 14);
            const W0 = (k) => { const a = PI * .95 - k * PI * 1.55 * go; return [X + side * cos(a) * 58 * (1 + .25 * die), Y - 12 - sin(a) * 66 * (1 - die * .7)]; };
            const root = curve([e.x, e.y - HIP + 10], [(e.x + X) / 2, (e.y + Y) / 2 + 34], W0(0));
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y - 30, '#040e22', '#8ce0f8', e.cam[0], e.cam[1], 157); g.globalAlpha = 1; }
            if (E.field(e.cam, Math.min(e.x, X) - 130, Math.min(e.y, Y) - 140, Math.max(e.x, X) + 130, Math.max(e.y, Y) + 90, T)) {
              water(root, (k) => 5 + 16 * k, 40, 1 - die); water(W0, (k) => 6 + 24 * (1 - k) * (.4 + k * 1.4), 70, 1 - die * .85);
              E.blob(X, Y + 26, (30 + 90 * out(ramp(d, 0, .2))) * (1 - die * .6), 24 * (1 - die) + 2, .68, 1.3);
              E.paint(g, WATER);
            }
            if (die < .5) edge(g, W0, 7 * (1 - die * 1.8));
            if (d >= 0) spray(g, X + side * 20, Y - 20, d, 110, 270, 50, 30);
          },
        },
        // the river of heaven: flat rings of water running out from under him
        soto2: {
          dim: (e) => .6 * ramp(e.t, 0, .06) * (1 - ramp(e.t, .75, 1.15)),
          over(g, e, now) {
            const M = MOVE.soto2, T = now / 1000, X = e.x, Y = e.y + 10, d = e.t - .08, die = ramp(d, .36, .8); if (die >= 1) return;
            const open = out(ramp(d, 0, M.spread)), rings = [[M.radius, 15, 0], [M.radius * .57, 9, .08], [M.radius * .27, 7, .16]];
            const at = (R) => (k) => [X + cos(k * TAU) * R, Y + sin(k * TAU) * R * M.flat * .8];
            const fall = (k) => [X, e.y - HIP - 76 + k * (76 + HIP + 8)];
            if (d >= 0 && d < .07) { g.globalAlpha = .86; E.burst(g, X, Y, '#040e22', '#8ce0f8', e.cam[0], e.cam[1], 163); g.globalAlpha = 1; }
            if (E.field(e.cam, X - M.radius - 60, Y - 170, X + M.radius + 60, Y + M.radius * M.flat + 50, T)) {
              if (e.t < .3) water(fall, (k) => 3 + 15 * k, 30, 1 - ramp(e.t, .1, .3));
              if (d >= 0) { for (const [R, w, late] of rings) { const o = out(ramp(d, late, late + M.spread)); if (o <= 0) continue; water(at(R * o * (1 + .12 * die)), () => w, 90, 1 - die); }
                E.blob(X, Y, 46 * (1 - ramp(d, .1, .45)) + 2, 22 * (1 - ramp(d, .1, .45)) + 2, 1.1, .9); }
              E.paint(g, WATER);
            }
            if (d >= 0 && die < .45) for (const [R, , late] of rings) { const o = out(ramp(d, late, late + M.spread)); if (o > 0) stroke(g, Array.from({ length: 61 }, (_, i) => at(R * o * (1 + .12 * die))(i / 60)), max(2, round(3 * (1 - die * 2))), HOT); }
            if (d >= 0) for (let i = 0; i < 110; i++) { const life = .2 + .36 * rnd(i + 290); if (d > life) continue; const a = rnd(i + 291) * TAU, R = M.radius * open * (.8 + .3 * rnd(i + 292)); dot(g, X + cos(a) * (R + 40 * d), Y + sin(a) * (R + 40 * d) * M.flat * .8 - (60 + 110 * rnd(i + 293)) * d + 300 * d * d, i % 3 ? '#8ce0f8' : '#ffffff', rnd(i + 294) < .3 ? 4 : 2); }
          },
        },
      },
    });
  }

  // ================= Shirauo, Amande's nodachi =================
  ITEMS.add([sword('shirauo', 'Shirauo', 'katana', 158, 5.0, { str: 'C', dex: 'A', tec: 'A' }, 'legendary', 'The long nodachi of Charlotte Amande, Big Mom\'s third daughter. A white icefish guards the grip, and it cuts as slowly or as cleanly as she pleases.', 'Slow Ballad', 'Slow Waltz')]);

  {
    const E = ENERGY, ICE = E.palette(['#0c1020', '#2a2a5a', '#565a9a', '#96a8d8', '#dce8fa', '#ffffff']), INK = '#2a2a5a', HOT = '#ffffff';
    const MOVE = {
      // one long unhurried cut, thin as a thread; a moment later it opens where it was aimed
      shira1: { name: 'Slow Ballad', tone: [520, 260], m: 3, wu: .62, act: .12, rec: .75, stam: 36, stag: 95, knock: 120, cd: 9, far: 190, past: 46, wide: 22, radius: 48, hold: .34, ahead: 140 },
      // three turning beats, each one pushing the ring farther out
      shira2: { name: 'Slow Waltz', tone: [440, 660], m: 1.5, wu: .6, act: .9, rec: .6, stam: 54, stag: 45, knock: 30, cd: 18, beats: [0, .34, .68], rings: [74, 108, 146], ahead: 110 },
    };
    const RY = .52;
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    function silk(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; if (r < .6) continue; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.3 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .35, r * .35, 1.05, .45); } }
    const line = (g, f, a, b, w) => { if (w >= 1 && b > a) stroke(g, Array.from({ length: 40 }, (_, i) => f(a + (b - a) * i / 39)), max(2, round(w)), HOT); };
    const motes = (g, f, d, n, seed) => { for (let i = 0; i < n; i++) { const life = .25 + .4 * rnd(i + seed); if (d > life) continue; const [X, Y] = f(rnd(i + seed + 1)), a = TAU * rnd(i + seed + 2), v = 16 + 70 * rnd(i + seed + 3); dot(g, X + cos(a) * v * d, Y + sin(a) * v * d * .7 + 40 * d * d, i % 3 ? '#dce8fa' : '#ffffff', rnd(i + seed + 4) < .25 ? 4 : 2); } };
    const along = (x, y, a, d, past) => [x + cos(a) * (d + past), y + sin(a) * (d + past)];
    MOVE.shira1.tick = (p, mv, dt, W) => {
      const M = MOVE.shira1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far), [X, Y] = along(x, y, a, d, 0), [EX, EY] = along(x, y, a, d, M.past);
      SWORDS.after(M.hold, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((u > -8 && u < d + M.past && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) || (hypot(e.x - X, e.y - Y) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y))) { W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.15); W2.shake(8); } });
    };
    MOVE.shira1.see = (W, q, S) => {
      const M = MOVE.shira1;
      if (S.near) { W.tone(1500, .4, 'sine', .1, -300); W.noise(.12, .2, 5000); W.later(M.hold, () => { W.noise(.4, .34, 2600); W.tone(90, .4, 'sine', .24, -30); W.shake(6); }); }
      return { ...S, k: 'shira1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.05 };
    };
    MOVE.shira2.tick = (p, mv, dt, W) => {
      const M = MOVE.shira2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y;
      M.beats.forEach((at, i) => { const last = i === M.beats.length - 1; const hit = (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - x, (e.y - y) / RY) < M.rings[i] * 1.1 + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill', stag: last ? 110 : mv.stag, knock: last ? 180 : mv.knock }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(last ? .14 : .05); W2.shake(last ? 10 : 4); } }; if (at) SWORDS.after(at, hit); else hit(W); });
    };
    MOVE.shira2.see = (W, q, S) => {
      const M = MOVE.shira2;
      if (S.near) M.beats.forEach((at, i) => W.later(at, () => { W.tone([660, 784, 988][i], .3, 'sine', .14, -60); W.noise(.3, .24 + i * .06, 3200 - i * 500); W.shake(3 + i * 3); }));
      return { ...S, k: 'shira2', x: q.x, y: q.y, dur: 1.45 };
    };
    SWORDS.add({
      moves: MOVE, by: { shirauo: ['shira1', 'shira2'] },
      casts: {
        // the long blade taken slowly back over the shoulder, one level stroke, and held there
        shira1: [[0, {}], [.55, { r: [-4, -5], ang: 190, l: [5, -2], lean: -3, crouch: 3, wide: 10 }], [1, { r: [-6, -5], ang: 200, l: [7, -2], lean: -4, crouch: 4, wide: 11 }], [1.25, { r: [15, -2], ang: -5, l: [-6, 2], lean: 9, crouch: 6, wide: 14 }], [2.6, { r: [15, -2], ang: -8, l: [-6, 2], lean: 7, crouch: 5, wide: 13 }], [3, {}]],
        // a slow turn on each beat
        shira2: [[0, {}], [.7, { r: [-7, 0], ang: 180, l: [6, -3], crouch: 6, wide: 12 }], [1, { r: [-8, 0], ang: 175, l: [7, -3], crouch: 7, wide: 12 }], [1.18, { r: [14, -1], ang: 0, l: [-7, -2], lean: 6, wide: 13 }], [1.45, { r: [-2, -12], ang: -95, l: [4, 1], hop: 4, wide: 8 }], [1.65, { r: [-13, -1], ang: -180, l: [8, -3], lean: -5, wide: 13 }], [1.85, { r: [0, 8], ang: 90, l: [-4, -6], crouch: 5, wide: 9 }], [2, { r: [15, -3], ang: -20, l: [-10, -4], lean: 9, crouch: 8, wide: 16 }], [2.6, { r: [14, -3], ang: -25, l: [-9, -4], lean: 7, crouch: 7, wide: 15 }], [3, {}]],
      },
      draw: {
        shira1charge: {
          dim: (e) => .5 * ramp(e.t, 0, MOVE.shira1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.shira1.wu), c = cos(q.face), x = q.x, y = q.y - HIP - 4;
            const f = curve([x - c * 6, y], [x - c * 26, y - 8], [x - c * (18 + 34 * u), y - 12 - 8 * u]);
            if (E.field(e.cam, x - 90, y - 60, x + 90, y + 30, now / 1000)) { silk(f, (k) => 1 + 4 * sin(PI * k) * u, 40); E.paint(g, ICE); }
            line(g, f, 0, u, 3);
            if (u > .7) SWORDS.pix.star(g, f(1)[0], f(1)[1], 4 + 9 * ramp(u, .7, 1), '#ffffff', .3, INK);
          },
        },
        shira2charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.shira2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.shira2.wu), X = q.x, Y = q.y + 8;
            const f = (k) => { const a = k * TAU * u + e.t * 5; return [X + cos(a) * 30, Y + sin(a) * 30 * RY]; };
            if (E.field(e.cam, X - 60, Y - 40, X + 60, Y + 40, now / 1000)) { silk(f, (k) => 1 + 4 * k, 60); E.paint(g, ICE); }
            line(g, f, .5, 1, 2);
          },
        },
        // the silver thread, and the cross where it opens
        shira1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .7, 1.05)),
          over(g, e, now) {
            const M = MOVE.shira1, T = now / 1000, c = cos(e.a), s = sin(e.a), reach = e.d + M.past, x0 = e.x + c * 14, y0 = e.y - HIP + 4 + s * 14, x1 = e.x + c * reach, y1 = e.y - HIP + 4 + s * reach, go = out(ramp(e.t, 0, .1)), d = e.t - M.hold, die = ramp(d, .22, .66); if (die >= 1) return;
            const thread = curve([x0, y0], [(x0 + x1) / 2 - s * 7, (y0 + y1) / 2 + c * 7], [x1, y1]), tail = ramp(die, 0, 1) * .8;
            const X = e.x + c * e.d, Y = e.y - HIP + 4 + s * e.d, open = out(ramp(d, 0, .07)), H = 58 * open * (1 - die * .3);
            const cross = curve([X + s * H + c * 2, Y - c * H], [X + c * 14, Y + s * 14], [X - s * H + c * 2, Y + c * H]);
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y, '#0c1020', '#96a8d8', e.cam[0], e.cam[1], 171); g.globalAlpha = 1; }
            const swell = d >= 0 ? 1 + 1.4 * (1 - ramp(d, 0, .3)) : 1;
            if (E.field(e.cam, min(x0, x1) - 80, min(y0, y1) - 90, max(x0, x1) + 80, max(y0, y1) + 90, T)) {
              silk(thread, (k) => k < tail || k > go ? 0 : (1 + 3.2 * sin(PI * k)) * swell, 110, 1 - die * .6);
              if (d >= 0) { silk(cross, (k) => 1 + 10 * sin(PI * k), 60, 1 - die); E.blob(X, Y, 22 * (1 - ramp(d, 0, .3)) + 2, 22 * (1 - ramp(d, 0, .3)) + 2, 1.15, .8 * (1 - die)); }
              E.paint(g, ICE);
            }
            line(g, thread, tail, go, 3 * (1 - die));
            if (d >= 0 && die < .7) { line(g, cross, .04, .96, 5 * (1 - die)); SWORDS.pix.star(g, X, Y, 24 * (1 - die), '#ffffff', .3, INK); motes(g, thread, d, 46, 310); motes(g, cross, d, 34, 330); }
          },
        },
        // one ring with three corners that steps outward on every beat
        shira2: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, 1.1, 1.45)),
          over(g, e, now) {
            const M = MOVE.shira2, T = now / 1000, X = e.x, Y = e.y + 8, die = ramp(e.t, .98, 1.4); if (die >= 1) return;
            let i = 0; while (i < M.beats.length - 1 && e.t >= M.beats[i + 1]) i++;
            const d = e.t - M.beats[i], step = out(ramp(d, 0, .13)), from = i ? M.rings[i - 1] : 20, R = (from + (M.rings[i] - from) * step) * (1 + .1 * die);
            const turn = -PI / 2 + e.t * 1.5 + (i - 1 + step) * TAU / 6;
            const f = (k) => { const a = k * TAU + turn, r = R * (1 + .15 * cos((a - turn) * 3)); return [X + cos(a) * r, Y + sin(a) * r * RY]; };
            if (i === M.beats.length - 1 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y - 8, '#0c1020', '#96a8d8', e.cam[0], e.cam[1], 173); g.globalAlpha = 1; }
            const pulse = 1 - ramp(d, 0, .28), wide = 6 + i * 2.5 + 4 * pulse;
            if (E.field(e.cam, X - 210, Y - 130, X + 210, Y + 130, T)) { silk(f, (k) => 2 + wide * (.5 + .5 * cos(k * TAU * 3)), 200, 1 - die); E.paint(g, ICE); }
            if (die < .6) { line(g, (k) => f(k), 0, .5, 3 * (1 - die)); line(g, (k) => f(k), .5, 1, 3 * (1 - die)); for (let n = 0; n < 3; n++) { const [a, b] = f(n / 3); SWORDS.pix.star(g, a, b, (8 + i * 3 + 7 * pulse) * (1 - die), '#ffffff', .3, INK); } }
            motes(g, f, d, 54 + i * 20, 350 + i * 40);
          },
        },
      },
    });
  }

  // ================= Funkfreed, the sword that ate the elephant fruit =================
  ITEMS.add([sword('funkfreed', 'Funkfreed', 'cutlass', 156, 5.6, { str: 'A', dex: 'C', tec: 'B' }, 'legendary', 'Spandam\'s sword, which ate the Zou Zou fruit. Two tusks guard the grip and a tail swings from the pommel. It would much rather be an elephant.', 'Trunk Slash', 'Stampede')]);

  {
    const E = ENERGY, HIDE = E.palette(['#121418', '#3a3e46', '#6a707c', '#a4aab6', '#dde1e8', '#ffffff']), INK = '#23262c', HOT = '#ffffff';
    const MOVE = {
      // the blade stretches into a trunk that lashes out and curls round whatever is at the end of it
      funk1: { name: 'Trunk Slash', tone: [180, 90], m: 2.9, wu: .46, act: .14, rec: .66, stam: 36, stag: 105, knock: 250, cd: 9, far: 115, wide: 24, radius: 46, ahead: 100 },
      // the whole elephant's weight in one rush straight ahead, tusks first; it takes each one as the front reaches them
      funk2: { name: 'Stampede', tone: [70, 55], m: 3.9, wu: .85, act: .3, rec: .85, stam: 54, stag: 145, knock: 380, cd: 19, far: 215, wide: 44, run: .36, ahead: 170 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    function hide(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; if (r < .6) continue; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.3 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .3, r * .3, 1.05, .4); } }
    const line = (g, f, a, b, w) => { if (w >= 1 && b > a) stroke(g, Array.from({ length: 46 }, (_, i) => f(a + (b - a) * i / 45)), max(2, round(w)), HOT); };
    const dust = (g, X, Y, d, n, seed, rx, up) => { for (let i = 0; i < n; i++) { const life = .22 + .4 * rnd(i + seed); if (d < 0 || d > life) continue; const a = -PI * rnd(i + seed + 1), v = 50 + 170 * rnd(i + seed + 2); dot(g, X + cos(a) * (rx * rnd(i + seed + 3) + v * d), Y + sin(a) * (up + v * d) + 320 * d * d, ['#8a7a5a', '#c8b484', '#efe0b4'][i % 3], rnd(i + seed + 4) < .3 ? 4 : 2); } };
    MOVE.funk1.tick = (p, mv, dt, W) => {
      const M = MOVE.funk1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far), X = x + c * d, Y = y + s * d;
      SWORDS.after(.12, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((u > -8 && u < d && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) || (hypot(e.x - X, (e.y - Y) / .85) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y))) { W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.13); W2.shake(9); } });
    };
    MOVE.funk1.see = (W, q, S) => {
      const M = MOVE.funk1;
      if (S.near) { W.noise(.3, .26, 800); W.tone(330, .35, 'sawtooth', .08, 220); W.later(.12, () => { W.noise(.45, .38, 700); W.tone(70, .45, 'sine', .28, -24); W.shake(7); }); }
      return { ...S, k: 'funk1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: .95 };
    };
    MOVE.funk2.tick = (p, mv, dt, W) => {
      const M = MOVE.funk2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far), struck = new Set();
      for (let i = 1; i <= 8; i++) SWORDS.after(M.run * (i - 1) / 8 + .03, (W2) => { if (p.state === 'dead') return; const at = d * i / 8 + 30; let n = 0; for (const e of W2.targets()) { if (struck.has(e)) continue; const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (u > -14 && u < at + (e.r || 8) && off < M.wide * (.55 + .45 * min(1, u / d)) + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.09); W2.shake(8); } });
    };
    MOVE.funk2.see = (W, q, S) => {
      const M = MOVE.funk2;
      if (S.near) { W.tone(392, .6, 'sawtooth', .12, 260); W.noise(.8, .4, 500); W.tone(52, .8, 'sine', .3, -14); for (let i = 0; i < 5; i++) W.later(i * M.run / 5, () => { W.noise(.16, .3, 300 + i * 80); W.shake(5 + i); }); }
      return { ...S, k: 'funk2', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.15 };
    };
    SWORDS.add({
      moves: MOVE, by: { funkfreed: ['funk1', 'funk2'] },
      casts: {
        // slung off the shoulder and thrown forward like a whip
        funk1: [[0, {}], [.55, { r: [-4, -7], ang: -160, l: [3, -2], lean: -4, crouch: 3, wide: 10 }], [1, { r: [-6, -8], ang: -170, l: [6, -2], lean: -6, crouch: 5, wide: 11 }], [1.3, { r: [15, -1], ang: 5, l: [-7, 2], lean: 12, crouch: 7, wide: 15 }], [2.4, { r: [14, 1], ang: 15, l: [-6, 2], lean: 9, crouch: 6, wide: 14 }], [3, {}]],
        // both hands drawn back, then the point driven out ahead
        funk2: [[0, {}], [.6, { r: [-9, 0], ang: 0, l: [-2, 2], lean: -5, crouch: 10, wide: 15 }], [1, { r: [-11, 1], ang: 0, l: [-4, 2], lean: -7, crouch: 12, wide: 16 }], [1.25, { r: [16, -1], ang: 0, l: [12, 2], lean: 15, crouch: 8, wide: 18 }], [2.5, { r: [15, -1], ang: 0, l: [11, 2], lean: 12, crouch: 8, wide: 17 }], [3, {}]],
      },
      draw: {
        funk1charge: {
          dim: (e) => .45 * ramp(e.t, 0, MOVE.funk1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.funk1.wu), c = cos(q.face), x = q.x, y = q.y - HIP - 8;
            const f = curve([x - c * 8, y - 4], [x - c * 44, y - 30 * u], [x - c * (16 + 24 * u), y + 12]);
            if (E.field(e.cam, x - 90, y - 60, x + 90, y + 40, now / 1000)) { hide(f, (k) => (2 + 7 * (1 - k)) * u, 44); E.paint(g, HIDE); }
            line(g, f, 0, u * .9, 3);
          },
        },
        funk2charge: {
          dim: (e) => .6 * ramp(e.t, 0, MOVE.funk2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.funk2.wu), c = cos(q.face), s = sin(q.face), x = q.x, y = q.y - HIP + 6;
            if (E.field(e.cam, x - 80, y - 60, x + 80, y + 50, now / 1000)) { E.blob(x - c * 10, y - s * 10, 8 + 24 * u, 6 + 18 * u, .5 + .5 * u, 1.3); E.blob(x - c * 10, y - s * 10, 6 + 8 * u, 5 + 6 * u, 1, .6 * u); E.paint(g, HIDE); }
            dust(g, x, q.y + 8, (e.t % .4), 26, 400, 30, 4);
            if (u > .7) SWORDS.pix.star(g, x + c * 12, y + s * 8, 5 + 11 * ramp(u, .7, 1), '#ffffff', .3, INK);
          },
        },
        // the trunk: thick at the blade, lashing out and curling over at the tip
        funk1: {
          dim: (e) => .55 * ramp(e.t, 0, .08) * (1 - ramp(e.t, .6, .95)),
          over(g, e, now) {
            const M = MOVE.funk1, T = now / 1000, c = cos(e.a), s = sin(e.a), side = c < -.01 ? -1 : 1, go = out(ramp(e.t, 0, .16)), d = e.t - .12, die = ramp(d, .22, .6); if (die >= 1) return;
            const x0 = e.x + c * 14, y0 = e.y - HIP + 6 + s * 14, X = e.x + c * e.d, Y = e.y - HIP + s * e.d;
            // the run out bows upward, then the end curls a turn and a half back on itself
            const f = (k) => { if (k < .66) { const q = k / .66, lift = sin(q * PI) * 34 + sin(q * PI) * 8 * sin(e.t * 22); return [x0 + (X - x0) * q, y0 + (Y - y0) * q - lift]; } const t = (k - .66) / .34, a = PI * .5 - t * PI * 1.7, r = 25 * (1 - t * .25); return [X + side * cos(a) * r, Y - 25 + sin(a) * r]; };
            if (d >= 0 && d < .07) { g.globalAlpha = .84; E.burst(g, X, Y - 16, '#121418', '#a4aab6', e.cam[0], e.cam[1], 181); g.globalAlpha = 1; }
            if (E.field(e.cam, min(x0, X) - 90, min(y0, Y) - 110, max(x0, X) + 90, max(y0, Y) + 80, T)) {
              hide(f, (k) => k > go ? 0 : 5 + 13 * (1 - k), 120, 1 - die);
              if (d >= 0) E.blob(X + side * 8, Y - 18, 30 * (1 - ramp(d, 0, .25)) + 2, 30 * (1 - ramp(d, 0, .25)) + 2, 1.1, .9 * (1 - die));
              E.paint(g, HIDE);
            }
            line(g, f, ramp(die, 0, 1) * .8, go * .99, 5 * (1 - die * 1.3));
            if (d >= 0 && d < .2) SWORDS.pix.star(g, X + side * 6, Y - 18, 24 * (1 - d * 5), '#ffffff', .3, INK);
            dust(g, X, Y + HIP, d, 80, 420, 34, 16);
          },
        },
        // the wedge: it grows from him to the far end, two tusks riding its front
        funk2: {
          dim: (e) => .6 * ramp(e.t, 0, .06) * (1 - ramp(e.t, .8, 1.15)),
          over(g, e, now) {
            const M = MOVE.funk2, T = now / 1000, c = cos(e.a), s = sin(e.a), go = out(ramp(e.t, 0, M.run)), d = e.t - M.run, die = ramp(d, .24, .7); if (die >= 1) return;
            const x0 = e.x - c * 18, y0 = e.y - HIP + 12 - s * 18, len = 30 + (e.d + 24) * go, X = e.x + c * len, Y = e.y - HIP + 12 + s * len;
            const spine = (k) => [x0 + (X - x0) * k, y0 + (Y - y0) * k], nx = -s, ny = c, up = ny > .01 ? -1 : 1;
            const tusk = (off, l, z) => { const bx = X - c * 14 + nx * off, by = Y - s * 14 + ny * off; return curve([bx, by], [bx + c * l, by + s * l], [bx + c * l * 1.12, by + s * l * 1.12 - 40 * z]); };
            if (e.t < .07) { g.globalAlpha = .84; E.burst(g, e.x + c * 20, e.y - HIP, '#121418', '#a4aab6', e.cam[0], e.cam[1], 183); g.globalAlpha = 1; }
            if (E.field(e.cam, min(x0, X) - 130, min(y0, Y) - 120, max(x0, X) + 130, max(y0, Y) + 120, T)) {
              hide(spine, (k) => (3 + (M.wide - 10) * Math.pow(k, 1.2)) * (k < die * .8 ? 0 : 1), 90, 1 - die * .85);
              for (const [off, l, z] of [[26, 58, 1], [-22, 48, .8]]) hide(tusk(off, l, z), (k) => (2 + 11 * (1 - k)) * z, 44, 1 - die);
              E.paint(g, HIDE);
            }
            line(g, spine, .04 + die * .8, .97, 8 * (1 - die * 1.3));
            if (die < .5) for (const [off, l, z] of [[26, 58, 1], [-22, 48, .8]]) line(g, tusk(off, l, z), 0, .94, 4 * (1 - die * 2));
            for (let i = 1; i <= 7; i++) { const k = i / 7; if (k > go) continue; const [a, b] = spine(k); dust(g, a, b + 18, e.t - M.run * k * .7, 26, 440 + i * 31, 40 * k + 8, 10); }
          },
        },
      },
    });
  }

  // ================= Tsuji Shibai, Kanjuro's brush =================
  ITEMS.add([sword('tsujishibai', 'Tsuji Shibai', 'katana', 148, 5.2, { str: 'C', dex: 'B', tec: 'A' }, 'legendary', 'The giant brush of Kurozumi Kanjuro, gripped like a sword. What it paints does not stay on the page.', 'Ink Cut', 'Ink Rain')]);

  {
    const E = ENERGY, INKP = E.palette(['#2a2a3a', '#14141c', '#101018', '#1c1c28', '#34344a', '#5a5a7a']), PAPER = '#e8dcc0', CREAM = '#f4f0e4', BK = '#14141c';
    const MOVE = {
      // one stroke: out from the brush and round whoever stands there, and the circle shuts on them
      ink1: { name: 'Ink Cut', tone: [140, 220], m: 3, wu: .5, act: .14, rec: .68, stam: 36, stag: 110, knock: 160, cd: 9, far: 92, wide: 24, radius: 70, paint: .24, ahead: 100 },
      // one great cut that flings ink everywhere, and then every drop that lands cuts again
      ink2: { name: 'Ink Rain', tone: [90, 300], m: 1.6, wu: .8, act: .2, rec: .95, stam: 54, stag: 70, knock: 40, cd: 19, reach: 120, ahead: 110, area: 172, again: 1.2, waves: [.6, .84], drops: 18 },
    };
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    const oval = (g, X, Y, rx, ry, col, edge = null) => { if (rx < 1 || ry < 1) return; poly(g, Array.from({ length: 20 }, (_, i) => [round((X + cos(i * TAU / 20) * rx) / 2) * 2, round((Y + sin(i * TAU / 20) * ry) / 2) * 2]), col, edge); };
    const splat = (g, X, Y, z, col = BK) => { if (z >= 1) oval(g, X, Y, z, z, col); };
    // wet ink: a soft dark bleed round a solid body, with the bristle lines showing where the brush ran dry
    function stroke2(g, e, f, w, to, T, dry = true) {
      if (to <= 0) return;
      const pts = Array.from({ length: 76 }, (_, i) => f(to * i / 75));
      const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      if (E.field(e.cam, min(...xs) - 50, min(...ys) - 50, max(...xs) + 50, max(...ys) + 50, T)) { pts.forEach(([X, Y], i) => { const r = w(to * i / 75); if (r >= 1) E.blob(X, Y, r * 1.22, r * 1.22, .6, 1.4); }); E.paint(g, INKP); }
      pts.forEach(([X, Y], i) => { const r = w(to * i / 75) * .8; oval(g, X, Y, r, r, BK); });
      if (dry) for (const o of [-.45, .1, .5]) { const line = []; for (let i = 0; i < 30; i++) { const k = .5 + .48 * i / 29; if (k > to) break; const [X, Y] = f(k), [X2, Y2] = f(min(1, k + .02)), dx = X2 - X, dy = Y2 - Y, l = hypot(dx, dy) || 1, r = w(k) * 1.1; if (r > 2) line.push([X - dy / l * o * r, Y + dx / l * o * r]); } if (line.length > 1) stroke(g, line, 2, o === .1 ? CREAM : '#8a8aa8'); }
    }
    const spill = (g, X, Y, d, n, seed, rx, ry) => { for (let i = 0; i < n; i++) { const life = .25 + .45 * rnd(i + seed); if (d < 0 || d > life) continue; const a = rnd(i + seed + 1) * TAU, v = 40 + 150 * rnd(i + seed + 2), z = rnd(i + seed + 4); splat(g, X + cos(a) * (rx * (.6 + .5 * rnd(i + seed + 3)) + v * d), Y + sin(a) * (ry * (.6 + .5 * rnd(i + seed + 5)) + v * d * .6) + 190 * d * d, (z < .12 ? 5 : z < .45 ? 3 : 2) * (1 - d / life * .5)); } };
    // the ground turns to paper; drawn under everyone, before the camera is handed to effects, so it is laid round the caster
    const paper = (g, e, a) => { if (a <= 0 || !e.near) return; const o = e.q || e, was = g.globalAlpha; g.globalAlpha = was * a; g.fillStyle = PAPER; g.fillRect(o.x - 1100, o.y - 700, 2200, 1400); g.globalAlpha = was; };
    // where the drops land, spread evenly over the ground round the cut; the same on every screen
    const RY = .72, drops = (x, y, a) => { const M = MOVE.ink2, X = x + cos(a) * 70, Y = y + sin(a) * 70; return Array.from({ length: M.drops }, (_, i) => { const t = i * 2.39996 + a, r = M.area * .94 * Math.sqrt((i + .6) / M.drops); return [X + cos(t) * r, Y + sin(t) * r * RY, rnd(i + 700) * PI]; }); };
    MOVE.ink1.tick = (p, mv, dt, W) => {
      const M = MOVE.ink1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far), X = x + c * d, Y = y + s * d;
      SWORDS.after(M.paint, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((u > -8 && u < d && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) || (hypot(e.x - X, (e.y - Y) / .87) < M.radius + (e.r || 8) && W2.clear(X, Y, e.x, e.y))) { W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.14); W2.shake(9); } });
    };
    MOVE.ink1.see = (W, q, S) => {
      const M = MOVE.ink1;
      if (S.near) { W.noise(.28, .3, 1800); W.later(M.paint, () => { W.noise(.4, .36, 500); W.tone(80, .45, 'sine', .28, -24); W.shake(7); }); }
      return { ...S, k: 'ink1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.15 };
    };
    MOVE.ink2.tick = (p, mv, dt, W) => {
      const M = MOVE.ink2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), X = x + c * 70, Y = y + s * 70;
      let n = 0; for (const e of W.targets()) { const u = (e.x - x) * c + (e.y - y) * s; if (u > -14 && hypot(e.x - x, e.y - y) < M.reach + (e.r || 8) && W.clear(x, y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W.freeze(.1); W.shake(8); }
      M.waves.forEach((at, i) => SWORDS.after(at, (W2) => { if (p.state === 'dead') return; const last = i === M.waves.length - 1; let k = 0; for (const e of W2.targets()) if (hypot(e.x - X, (e.y - Y) / RY) < M.area + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, m: M.again, type: 'skill', stag: last ? 110 : 30, knock: last ? 150 : 0 }, atan2(e.y - Y, e.x - X)); k++; } if (k) { W2.freeze(last ? .14 : .08); W2.shake(last ? 10 : 7); } }));
    };
    MOVE.ink2.see = (W, q, S) => {
      const M = MOVE.ink2;
      if (S.near) { W.noise(.4, .36, 900); W.tone(130, .4, 'sawtooth', .12, -40); W.shake(7); W.later(.14, () => W.noise(.3, .24, 2600)); M.waves.forEach((at, i) => W.later(at, () => { for (let k = 0; k < 4; k++) W.later(k * .03, () => W.noise(.12, .28, 3400 - k * 450)); W.tone(70 - i * 10, .4, 'sine', .28, -20); W.shake(8 + i * 3); })); }
      return { ...S, k: 'ink2', x: q.x, y: q.y, dur: 1.45 };
    };
    SWORDS.add({
      moves: MOVE, by: { tsujishibai: ['ink1', 'ink2'] },
      casts: {
        // the brush lifted high, then swept down and round in one go
        ink1: [[0, {}], [.55, { r: [-2, -11], ang: -100, l: [6, -2], lean: -3, crouch: 3, wide: 11 }], [1, { r: [-4, -12], ang: -120, l: [7, -2], lean: -5, crouch: 4, wide: 12 }], [1.25, { r: [13, -6], ang: -40, l: [-6, 1], lean: 9, crouch: 6, wide: 14 }], [1.5, { r: [14, 4], ang: 50, l: [-7, 2], lean: 11, crouch: 8, wide: 15 }], [2.4, { r: [12, 5], ang: 60, l: [-6, 2], lean: 8, crouch: 7, wide: 14 }], [3, {}]],
        // the loaded brush drawn far back and slung clean across, so that it throws its ink
        ink2: [[0, {}], [.6, { r: [-9, -6], ang: -160, l: [7, -2], lean: -6, crouch: 7, wide: 14 }], [1, { r: [-11, -7], ang: -175, l: [9, -2], lean: -8, crouch: 9, wide: 15 }], [1.2, { r: [15, -3], ang: -15, l: [-8, 0], lean: 12, crouch: 8, wide: 17 }], [1.5, { r: [8, 7], ang: 80, l: [-9, 0], lean: 9, crouch: 9, wide: 16 }], [2.5, { r: [7, 7], ang: 85, l: [-8, 0], lean: 7, crouch: 8, wide: 15 }], [3, {}]],
      },
      draw: {
        ink1charge: {
          ground(g, e) { paper(g, e, .42 * ramp(e.t, 0, MOVE.ink1.wu)); },
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.ink1.wu), c = cos(q.face), x = q.x - c * 6, y = q.y - HIP - 20;
            for (let i = 0; i < 16; i++) { const k = (rnd(i + 500) + e.t * 1.6) % 1, a = rnd(i + 501) * TAU, r = 34 * (1 - k); splat(g, x + cos(a) * r, y + sin(a) * r * .8, (1.5 + 3 * rnd(i + 502)) * u); }
            splat(g, x, y, 3 + 6 * u);
          },
        },
        ink2charge: {
          ground(g, e) { paper(g, e, .55 * ramp(e.t, 0, MOVE.ink2.wu)); },
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.ink2.wu), c = cos(q.face), x = q.x - c * 16, y = q.y - HIP - 14;
            for (let i = 0; i < 30; i++) { const k = (rnd(i + 500) + e.t * 1.8) % 1, a = rnd(i + 501) * TAU, r = 58 * (1 - k); splat(g, x + cos(a) * r, y + sin(a) * r * .8, (1.5 + 4 * rnd(i + 502)) * u); }
            splat(g, x, y, 4 + 11 * u);
          },
        },
        // the painted circle
        ink1: {
          ground(g, e) { paper(g, e, .42 * (1 - ramp(e.t, .7, 1.15))); },
          over(g, e, now) {
            const M = MOVE.ink1, T = now / 1000, c = cos(e.a), s = sin(e.a), side = c < -.01 ? -1 : 1, go = out(ramp(e.t, 0, M.paint)), d = e.t - M.paint, die = ramp(d, .34, .9); if (die >= 1) return;
            const X = e.x + c * e.d, Y = e.y - HIP + 6 + s * e.d, thin = 1 - die;
            const lead = curve([e.x + c * 14, e.y - HIP + 8 + s * 14], [(e.x + X) / 2 - s * side * 30, (e.y - HIP + Y) / 2 + c * side * 30], [X - side * 40, Y + 40]);
            const ring = (k) => { const a = (side > 0 ? PI * .75 : PI * .25) + side * k * PI * 1.82; return [X + cos(a) * 60, Y + sin(a) * 52]; };
            if (d >= 0 && d < .08) { g.globalAlpha = .82; E.burst(g, X, Y, BK, PAPER, e.cam[0], e.cam[1], 191); g.globalAlpha = 1; }
            stroke2(g, e, lead, (k) => (2 + 6 * k) * thin, min(1, go * 3), T, false);
            stroke2(g, e, ring, (k) => (2 + 16 * (1 - k * .82)) * thin, max(0, (go * 1.5 - .5)), T);
            for (let i = 0; i < 26; i++) { const k = rnd(i + 510); if (k > go) continue; const [a, b] = ring(k); splat(g, a + (rnd(i + 511) - .5) * 52, b + (rnd(i + 512) - .5) * 44, (1.5 + 4 * rnd(i + 513) * rnd(i + 514)) * thin); }
            if (d >= 0) spill(g, X, Y, d, 70, 520, 56, 48);
          },
        },
        // the great cut, the ink it flings, and the cut that comes out of every drop
        ink2: {
          ground(g, e) { paper(g, e, .55 * (1 - ramp(e.t, 1.05, 1.45))); },
          over(g, e, now) {
            const M = MOVE.ink2, T = now / 1000, c = cos(e.a), s = sin(e.a), side = c < -.01 ? -1 : 1, x = e.x, y = e.y - HIP + 6, P = drops(e.x, e.y, e.a);
            const at = (u, v) => [x + c * u + s * side * v, y + s * u - c * side * v];
            // the first cut: a heavy crescent swung across the front
            const go = out(ramp(e.t, 0, .12)), die = ramp(e.t, .2, .5);
            if (die < 1) stroke2(g, e, curve(at(8, 92), at(178, 8), at(14, -86)), (k) => (2 + 20 * sin(PI * min(1, k * .9 + .05))) * (1 - die), go, T);
            if (e.t < .07) { g.globalAlpha = .82; E.burst(g, ...at(70, 0), BK, PAPER, e.cam[0], e.cam[1], 193); g.globalAlpha = 1; }
            // the drops: flung out in arcs, then lying where they fell until they cut
            const when = (i) => M.waves[i % M.waves.length] - .06 + (i >> 1) * .011;
            P.forEach(([X, Y], i) => {
              const fly = ramp(e.t, .03, .26 + .1 * rnd(i + 710)), born = when(i); if (e.t < .03 || e.t > born + .05) return;
              const [sx, sy] = at(60 + 40 * rnd(i + 711), (rnd(i + 712) - .5) * 120), k = out(fly), hx = sx + (X - sx) * k, hy = sy + (Y - sy) * k - sin(PI * k) * (26 + 40 * rnd(i + 713));
              const z = 4 + 4 * rnd(i + 714) + (fly >= 1 ? 2 + 4 * ramp(e.t, born - .14, born) : 0);
              if (fly < 1) for (let t = 1; t < 4; t++) { const q = out(max(0, fly - t * .06)); splat(g, sx + (X - sx) * q, sy + (Y - sy) * q - sin(PI * q) * (26 + 40 * rnd(i + 713)), z - t * 1.5); }
              oval(g, hx, hy, z * (fly >= 1 ? 1.3 : 1), z * (fly >= 1 ? .8 : 1), BK);
              if (fly >= 1) for (let t = 0; t < 4; t++) { const a = rnd(i * 4 + t + 715) * TAU; splat(g, X + cos(a) * z * 2, Y + sin(a) * z * 1.2, 1.5 + rnd(i * 4 + t + 716) * 2); }
            });
            // and each one cuts: a long tapered stroke straight through where it lay
            const slashes = P.map(([X, Y, a], i) => { const d = e.t - when(i); if (d < 0 || d > .42) return null; const L = 62 * out(ramp(d, 0, .06)), w = 9 * (1 - ramp(d, .14, .42)), dx = cos(a), dy = sin(a); return w < .8 ? null : { X, Y, dx, dy, L, w, d, i }; }).filter(Boolean);
            const first = M.waves[M.waves.length - 1] - .06;
            if (e.t >= first && e.t < first + .07) { g.globalAlpha = .7; E.burst(g, ...at(70, 0), BK, PAPER, e.cam[0], e.cam[1], 195); g.globalAlpha = 1; }
            if (slashes.length && E.field(e.cam, x - 290, y - 210, x + 290, y + 210, T)) {
              for (const q of slashes) for (let k = -4; k <= 4; k++) { const r = q.w * (1 - abs(k) / 5); E.blob(q.X + q.dx * q.L * k / 4, q.Y + q.dy * q.L * k / 4, r * 1.3, r * 1.3, .6, 1.3); }
              E.paint(g, INKP);
            }
            for (const q of slashes) {
              const pt = (u, v) => [q.X + q.dx * q.L * u - q.dy * v, q.Y + q.dy * q.L * u + q.dx * v];
              poly(g, [pt(-1.15, 0), pt(-.3, q.w), pt(.25, q.w * .8), pt(1.15, 0), pt(.3, -q.w * .8), pt(-.25, -q.w)], BK, null);
              if (q.d < .2) stroke(g, [pt(-.9, 0), pt(0, 1), pt(.9, 0)], q.d < .09 ? 3 : 2, CREAM);
              for (let t = 0; t < 4; t++) { const u = (rnd(q.i * 5 + t + 720) - .5) * 2, v = (rnd(q.i * 5 + t + 721) - .5) * 2, [a, b] = pt(u + v * q.d, v * (14 + 90 * q.d)); splat(g, a, b + 120 * q.d * q.d, (2 + 2 * rnd(q.i * 5 + t + 722)) * (1 - ramp(q.d, .2, .42))); }
            }
          },
        },
      },
    });
  }

  // ================= Kogatana, the knife Mihawk wears round their neck =================
  ITEMS.add([sword('kogatana', 'Kogatana', 'cutlass', 138, 1.4, { str: 'E', dex: 'S', tec: 'A' }, 'legendary', 'The little cross-shaped knife Dracule Mihawk wears on a chain. It once stopped three swords at a single point.', 'Little Blade', 'Hawk\'s Point')]);

  {
    const E = ENERGY, HAWK = E.palette(['#04140e', '#0a3a28', '#14704a', '#2ab070', '#a8f0c8', '#ffffff']), INK = '#0a3a28', HOT = '#ffffff';
    const MOVE = {
      // one quick thrust to one exact point
      koga1: { name: 'Little Blade', tone: [900, 500], m: 2.8, wu: .34, act: .1, rec: .55, stam: 32, stag: 110, knock: 90, cd: 8, far: 66, wide: 20, radius: 36, ahead: 70 },
      // the whole body behind the little knife: one line that goes through everything in front of it, a long way
      koga2: { name: "Hawk's Point", tone: [700, 1100], m: 3.8, wu: .85, act: .14, rec: .8, stam: 54, stag: 135, knock: 200, cd: 18, far: 300, wide: 24, run: .16, ahead: 200 },
    };
    const RINGS = [[.3, 48], [.56, 37], [.82, 26]];
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const between = (a, b) => (k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    function beam(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; if (r < .6) continue; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.3 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .35, r * .35, 1.05, .45); } }
    const line = (g, f, a, b, w) => { if (w >= 1 && b > a) stroke(g, Array.from({ length: 40 }, (_, i) => f(a + (b - a) * i / 39)), max(2, round(w)), HOT); };
    const motes = (g, f, d, n, seed) => { for (let i = 0; i < n; i++) { const life = .2 + .4 * rnd(i + seed); if (d < 0 || d > life) continue; const [X, Y] = f(rnd(i + seed + 1)), a = TAU * rnd(i + seed + 2), v = 20 + 90 * rnd(i + seed + 3); dot(g, X + cos(a) * v * d, Y + sin(a) * v * d + 60 * d * d, i % 3 ? '#a8f0c8' : '#ffffff', rnd(i + seed + 4) < .25 ? 4 : 2); } };
    const aim = (p, W, far, f) => { const a = p.face; f(p.x, p.y, cos(a), sin(a), a, split(W, p.x, p.y, a, far)); };
    MOVE.koga1.tick = (p, mv, dt, W) => {
      const M = MOVE.koga1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      aim(p, W, M.far, (x, y, c, s, a, d) => { const X = x + c * d, Y = y + s * d; let n = 0; for (const e of W.targets()) { const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if ((u > -8 && u < d && off < M.wide + (e.r || 8) && W.clear(x, y, e.x, e.y)) || (hypot(e.x - X, e.y - Y) < M.radius + (e.r || 8) && W.clear(X, Y, e.x, e.y))) { W.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W.freeze(.14); W.shake(6); } });
    };
    MOVE.koga1.see = (W, q, S) => {
      const M = MOVE.koga1;
      if (S.near) { W.tone(1900, .18, 'sine', .14, -900); W.noise(.14, .3, 4200); W.tone(95, .3, 'sine', .22, -30); }
      return { ...S, k: 'koga1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: .75 };
    };
    MOVE.koga2.tick = (p, mv, dt, W) => {
      const M = MOVE.koga2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      aim(p, W, M.far, (x, y, c, s, a, d) => { const struck = new Set(); for (let i = 1; i <= 6; i++) SWORDS.after(M.run * (i - 1) / 6 + .02, (W2) => { if (p.state === 'dead') return; const at = d * i / 6 + 20; let n = 0; for (const e of W2.targets()) { if (struck.has(e)) continue; const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (u > -10 && u < at + (e.r || 8) && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.09); W2.shake(8); } }); });
    };
    MOVE.koga2.see = (W, q, S) => {
      const M = MOVE.koga2;
      if (S.near) { W.tone(1400, .5, 'sine', .16, 500); W.noise(.6, .36, 3600); W.tone(70, .6, 'sine', .3, -22); W.later(M.run, () => W.shake(8)); }
      return { ...S, k: 'koga2', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.05 };
    };
    SWORDS.add({
      moves: MOVE, by: { kogatana: ['koga1', 'koga2'] },
      casts: {
        // hardly any wind-up: the elbow drawn in and the point put where they want it
        koga1: [[0, {}], [.6, { r: [-1, -2], ang: 0, l: [-4, 3], lean: -2, crouch: 3, wide: 9 }], [1, { r: [-3, -2], ang: 0, l: [-5, 3], lean: -3, crouch: 4, wide: 10 }], [1.2, { r: [15, -2], ang: 0, l: [-7, 2], lean: 9, crouch: 6, wide: 14 }], [2.4, { r: [14, -2], ang: 0, l: [-6, 2], lean: 7, crouch: 5, wide: 13 }], [3, {}]],
        koga2: [[0, {}], [.6, { r: [-8, -3], ang: 0, l: [8, -3], lean: -6, crouch: 9, wide: 15 }], [1, { r: [-11, -3], ang: 0, l: [10, -3], lean: -8, crouch: 11, wide: 16 }], [1.2, { r: [17, -2], ang: 0, l: [-10, 0], lean: 16, crouch: 9, wide: 19 }], [2.6, { r: [16, -2], ang: 0, l: [-9, 0], lean: 13, crouch: 8, wide: 18 }], [3, {}]],
      },
      draw: {
        koga1charge: {
          dim: (e) => .4 * ramp(e.t, 0, MOVE.koga1.wu),
          over(g, e) {
            const q = e.q, u = ramp(e.t, 0, MOVE.koga1.wu), c = cos(q.face), s = sin(q.face);
            SWORDS.pix.star(g, q.x + c * 8, q.y - HIP - 4 + s * 8, 3 + 10 * u, '#ffffff', .3, INK);
          },
        },
        koga2charge: {
          dim: (e) => .6 * ramp(e.t, 0, MOVE.koga2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.koga2.wu), x = q.x - cos(q.face) * 8, y = q.y - HIP - 4 - sin(q.face) * 8;
            if (E.field(e.cam, x - 80, y - 70, x + 80, y + 70, now / 1000)) { for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + e.t, k = (rnd(i + 600) + e.t * 1.8) % 1, r = 56 * (1 - k); beam(between([x + cos(a) * r, y + sin(a) * r], [x + cos(a) * r * .55, y + sin(a) * r * .55]), () => 1 + 3 * k * u, 8); } E.blob(x, y, 4 + 9 * u, 4 + 9 * u, .6 + .5 * u, 1.2); E.paint(g, HAWK); }
            SWORDS.pix.star(g, x, y, 4 + 14 * u * (.85 + .15 * sin(e.t * 30)), '#ffffff', .3, INK);
          },
        },
        // the needle, and the small cross where the point lands
        koga1: {
          dim: (e) => .5 * ramp(e.t, 0, .04) * (1 - ramp(e.t, .45, .75)),
          over(g, e, now) {
            const c = cos(e.a), s = sin(e.a), die = ramp(e.t, .26, .66); if (die >= 1) return;
            const go = out(ramp(e.t, 0, .06)), y = e.y - HIP + 4, a = [e.x + c * 14, y + s * 14], X = e.x + c * e.d, Y = y + s * e.d, H = 34 * out(ramp(e.t, .02, .09)) * (1 - die * .3);
            const needle = between(a, [X + c * 24, Y + s * 24]), up = between([X + s * H, Y - c * H], [X - s * H, Y + c * H]);
            if (e.t < .07) { g.globalAlpha = .84; E.burst(g, X, Y, '#04140e', '#2ab070', e.cam[0], e.cam[1], 197); g.globalAlpha = 1; }
            if (E.field(e.cam, min(a[0], X) - 60, min(a[1], Y) - 60, max(a[0], X) + 60, max(a[1], Y) + 60, now / 1000)) {
              beam(needle, (k) => k > go ? 0 : 1 + 7 * sin(PI * min(1, k * .8)), 50, 1 - die);
              beam(up, (k) => 1 + 6 * sin(PI * k), 36, 1 - die);
              E.blob(X, Y, 16 * (1 - ramp(e.t, 0, .25)) + 2, 16 * (1 - ramp(e.t, 0, .25)) + 2, 1.15, .8 * (1 - die));
              E.paint(g, HAWK);
            }
            if (die < .7) { line(g, needle, die * .7, go * .97, 3 * (1 - die)); line(g, up, .04, .96, 3 * (1 - die)); SWORDS.pix.star(g, X, Y, 20 * (1 - die), '#ffffff', .3, INK); }
            motes(g, needle, e.t - .06, 26, 610); motes(g, up, e.t - .06, 26, 630);
          },
        },
        // one point of light that goes through the whole field, ringing the air where it passes
        koga2: {
          dim: (e) => .6 * ramp(e.t, 0, .05) * (1 - ramp(e.t, .7, 1.05)),
          over(g, e, now) {
            const M = MOVE.koga2, c = cos(e.a), s = sin(e.a), die = ramp(e.t, .46, 1); if (die >= 1) return;
            const go = out(ramp(e.t, 0, M.run)), y = e.y - HIP + 4, a = [e.x + c * 14, y + s * 14], b = [e.x + c * (e.d + 30), y + s * (e.d + 30)], spine = between(a, b), [hx, hy] = spine(go), nx = -s, ny = c;
            const rings = RINGS.filter(([at]) => go >= at).map(([at, r]) => { const age = e.t - M.run * at * .6, R = r * out(ramp(age, 0, .16)) * (1 + .35 * die), [X, Y] = spine(at); return (k) => [X + nx * sin(k * TAU) * R + c * cos(k * TAU) * R * .32, Y + ny * sin(k * TAU) * R + s * cos(k * TAU) * R * .32]; });
            if (e.t < .08) { g.globalAlpha = .84; E.burst(g, e.x + c * 30, y + s * 30, '#04140e', '#2ab070', e.cam[0], e.cam[1], 199); g.globalAlpha = 1; }
            if (E.field(e.cam, min(a[0], b[0]) - 90, min(a[1], b[1]) - 90, max(a[0], b[0]) + 90, max(a[1], b[1]) + 90, now / 1000)) {
              beam(spine, (k) => k > go ? 0 : 2 + 9 * sin(PI * min(1, k * .85 + .05)), 110, 1 - die);
              for (const f of rings) beam(f, () => 4.5, 60, 1 - die);
              E.paint(g, HAWK);
            }
            line(g, spine, die * .8, go, 6 * (1 - die));
            if (die < .7) for (const f of rings) line(g, f, 0, 1, 3 * (1 - die));
            if (die < .8) SWORDS.pix.star(g, hx, hy, 26 * (1 - die), '#ffffff', .3, INK);
            motes(g, spine, e.t - M.run, 110, 650);
          },
        },
      },
    });
  }

  // ================= Eclipse, the sword of Rocks D. Xebec =================
  ITEMS.add([sword('eclipse', 'Eclipse', 'cutlass', 166, 5.8, { str: 'S', dex: 'C', tec: 'B' }, 'legendary', 'The great saber of Rocks D. Xebec, who wanted to be king of the world. It was last seen at God Valley.', 'Rift Slash', 'Pandemonium')]);

  {
    const E = ENERGY, DOOM = E.palette(['#14040a', '#4a0414', '#9a0c26', '#e8142e', '#ff8a5a', '#fff4ee']), INK = '#14040a', HOT = '#fff4ee', BK = '#0c0206', RED = '#e8142e';
    const MOVE = {
      // a great black cut thrown from the saber, that goes on across the field
      ecli1: { name: 'Rift Slash', tone: [110, 420], m: 3.1, wu: .55, act: .14, rec: .72, stam: 38, stag: 115, knock: 260, cd: 10, far: 250, wide: 58, run: .34, ahead: 160 },
      // one two-handed blow into the ground: it splits every way at once, and a moment later everything under it comes up
      ecli2: { name: 'Pandemonium', tone: [55, 300], m: 2, wu: 1, act: .2, rec: .95, stam: 58, stag: 90, knock: 30, cd: 22, area: 182, then: 2.4, erupt: .4, ahead: 40 },
    };
    const RY = .56, RIFTS = [[0, 196], [2.3, 150], [3.7, 162], [5.45, 176]];
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    const oval = (g, X, Y, rx, ry, col) => { if (rx < 1 || ry < 1) return; poly(g, Array.from({ length: 18 }, (_, i) => [round((X + cos(i * TAU / 18) * rx) / 2) * 2, round((Y + sin(i * TAU / 18) * ry) / 2) * 2]), col, null); };
    function corona(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k); if (r < .8) continue; E.blob(X, Y, r * 1.3, r * 1.3, .55 * thin, 1.3 * thin); E.blob(X, Y, r * .85, r * .85, .75 * thin, .9 * thin); } }
    const core = (g, f, w, n) => { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * .66; oval(g, X, Y, r, r, BK); } };
    const bolt = (g, a, b, seed, amp, thick = 1) => { const P = Array.from({ length: 9 }, (_, i) => { const k = i / 8, j = i && i < 8 ? amp : 0; return [a[0] + (b[0] - a[0]) * k + (rnd(i + seed) - .5) * j, a[1] + (b[1] - a[1]) * k + (rnd(i * 3 + seed) - .5) * j]; }); stroke(g, P, 6 * thick, BK); stroke(g, P, 2, RED); };
    const embers = (g, X, Y, d, n, seed, rx, ry, up) => { for (let i = 0; i < n; i++) { const life = .3 + .5 * rnd(i + seed); if (d < 0 || d > life) continue; const a = rnd(i + seed + 1) * TAU, v = 30 + 150 * rnd(i + seed + 2); dot(g, X + cos(a) * (rx * rnd(i + seed + 3) + v * d), Y + sin(a) * (ry * rnd(i + seed + 3) + v * d * .5) - up * d * (1 + rnd(i + seed + 5)) + 120 * d * d, i % 3 ? RED : HOT, rnd(i + seed + 4) < .25 ? 4 : 2); } };
    MOVE.ecli1.tick = (p, mv, dt, W) => {
      const M = MOVE.ecli1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far), struck = new Set();
      for (let i = 1; i <= 8; i++) SWORDS.after(M.run * (i - 1) / 8 + .02, (W2) => { if (p.state === 'dead') return; const at = d * i / 8 + 20; let n = 0; for (const e of W2.targets()) { if (struck.has(e)) continue; const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (u > -12 && u < at + (e.r || 8) && off < M.wide * min(1, .4 + u / 90) + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.1); W2.shake(8); } });
    };
    MOVE.ecli1.see = (W, q, S) => {
      const M = MOVE.ecli1;
      if (S.near) { W.noise(.6, .4, 1100); W.tone(90, .7, 'sawtooth', .16, 260); W.tone(48, .7, 'sine', .3, -12); W.shake(8); }
      return { ...S, k: 'ecli1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.05 };
    };
    MOVE.ecli2.tick = (p, mv, dt, W) => {
      const M = MOVE.ecli2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y;
      const hit = (W2, m, last) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - x, (e.y - y) / RY) < M.area + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, m, type: 'skill', stag: last ? 150 : mv.stag, knock: last ? 260 : mv.knock }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(last ? .18 : .1); W2.shake(last ? 14 : 9); } };
      hit(W, M.m, false); SWORDS.after(M.erupt, (W2) => hit(W2, M.then, true));
    };
    MOVE.ecli2.see = (W, q, S) => {
      const M = MOVE.ecli2;
      if (S.near) { W.noise(.5, .42, 500); W.tone(60, .6, 'sine', .34, -26); W.shake(12); W.later(M.erupt, () => { W.noise(.9, .5, 900); W.tone(40, 1, 'sine', .36, -14); W.tone(120, .7, 'sawtooth', .14, 320); W.shake(16); }); }
      return { ...S, k: 'ecli2', x: q.x, y: q.y, dur: 1.6 };
    };
    SWORDS.add({
      moves: MOVE, by: { eclipse: ['ecli1', 'ecli2'] },
      casts: {
        ecli1: [[0, {}], [.55, { r: [-8, -5], ang: -170, l: [6, -2], lean: -5, crouch: 6, wide: 13 }], [1, { r: [-10, -7], ang: -160, l: [8, -2], lean: -8, crouch: 8, wide: 14 }], [1.22, { r: [16, -2], ang: 10, l: [-8, 1], lean: 13, crouch: 8, wide: 17 }], [2.4, { r: [13, 4], ang: 55, l: [-7, 2], lean: 10, crouch: 8, wide: 15 }], [3, {}]],
        // both hands on the hilt, high overhead, and brought down into the ground
        ecli2: [[0, {}], [.55, { r: [1, -12], ang: -100, l: [8, -8], lean: -4, crouch: 4, wide: 13 }], [1, { r: [-4, -13], ang: -130, l: [5, -10], lean: -9, hop: 12, wide: 12 }], [1.18, { r: [12, 4], ang: 75, l: [8, 5], lean: 15, crouch: 13, wide: 19 }], [2.6, { r: [12, 5], ang: 80, l: [8, 6], lean: 13, crouch: 12, wide: 18 }], [3, {}]],
      },
      draw: {
        // the light goes out round the blade: one black sun swelling, with everything drawn into it
        ecli1charge: {
          dim: (e) => .6 * ramp(e.t, 0, MOVE.ecli1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.ecli1.wu), c = cos(q.face), x = q.x - c * 12, y = q.y - HIP - 10, R = 4 + 14 * u;
            if (E.field(e.cam, x - 90, y - 90, x + 90, y + 90, now / 1000)) { for (let a = 0; a < 5; a++) for (let i = 0; i <= 16; i++) { const k = i / 16, t = a * TAU / 5 + k * 2.6 + e.t * 7, r = R + (1 - k) * 46 * u; E.blob(x + cos(t) * r, y + sin(t) * r, 2 + 8 * k * u, 2 + 8 * k * u, .5 + .3 * k, 1.2); } E.blob(x, y, R * 1.7, R * 1.7, .85, 1.2); E.paint(g, DOOM); }
            oval(g, x, y, R, R, BK);
            stroke(g, Array.from({ length: 24 }, (_, i) => { const t = -1.3 + e.t * 9 + i * 2.6 / 23; return [x + cos(t) * R, y + sin(t) * R]; }), 3, HOT);
          },
        },
        ecli2charge: {
          dim: (e) => .72 * ramp(e.t, 0, MOVE.ecli2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.ecli2.wu), c = cos(q.face), x = q.x - c * 8, y = q.y - HIP - 46, R = 5 + 24 * u, fy = q.y + 8;
            // the fire climbs from under them into the raised blade and swells into the eclipse
            if (E.field(e.cam, x - 120, y - 90, x + 120, fy + 50, now / 1000)) {
              for (const side of [-1, 1]) for (let i = 0; i <= 26; i++) { const k = i / 26, X = q.x + side * sin(PI * k) * 34 * (1 - k * .4) + sin(k * 9 - e.t * 14) * 4, Y = fy + (y - fy) * k; if (k < u * 1.3) E.blob(X, Y, (3 + 9 * (1 - k)) * u + 2, (4 + 10 * (1 - k)) * u + 2, .55 + .25 * k, 1.2); }
              E.blob(q.x, fy, 18 + 66 * u, 7 + 18 * u, .55 + .3 * u, 1.3); E.blob(x, y, R * 1.6, R * 1.6, .85, 1.2); E.paint(g, DOOM);
            }
            oval(g, x, y, R, R, BK);
            stroke(g, Array.from({ length: 28 }, (_, i) => { const t = .3 + e.t * 7 + i * 3 / 27; return [x + cos(t) * R, y + sin(t) * R]; }), 3, HOT);
          },
        },
        // one comet of a cut: the black runs unbroken from the blade out into both horns of the crescent
        ecli1: {
          dim: (e) => .66 * ramp(e.t, 0, .05) * (1 - ramp(e.t, .75, 1.05)),
          over(g, e, now) {
            const M = MOVE.ecli1, c = cos(e.a), s = sin(e.a), side = c < -.01 ? -1 : 1, go = out(ramp(e.t, 0, M.run)), die = ramp(e.t, .5, 1); if (die >= 1) return;
            const x0 = e.x, y0 = e.y - HIP + 6, u = 34 + (e.d - 6) * go, z = .5 + .62 * go, thin = 1 - die;
            const at = (f, v) => [x0 + c * f + s * side * v, y0 + s * f - c * side * v];
            const start = 8 + (u - 8) * die * .85;
            // the outline, as (along, across): the front of the crescent, then each inner edge running back into one tail
            const front = curve([u - 46 * z, 80 * z], [u + 62 * z, 0], [u - 46 * z, -76 * z]);
            const inner = (sg, tip) => curve(tip, [u - 10 * z, sg * 38 * z], [u - 12 * z, sg * 3 * thin]);
            const up = inner(1, front(0)), down = inner(-1, front(1)), N = 22;
            const wave = (f, v) => v + sin(f / 17 - e.t * 26) * 4 * min(1, (u - f) / 60) * (f < u ? 1 : 0);
            const P = (f, v) => at(f, wave(f, v));
            const edge = [...Array.from({ length: N + 1 }, (_, i) => front(i / N)), ...Array.from({ length: N }, (_, i) => down((i + 1) / N)), [start, 0], ...Array.from({ length: N }, (_, i) => up(1 - i / N))];
            if (e.t < .08) { g.globalAlpha = .82; E.burst(g, ...at(40, 0), INK, RED, e.cam[0], e.cam[1], 211); g.globalAlpha = 1; }
            const [hx, hy] = at(u, 0);
            if (E.field(e.cam, min(x0, hx) - 170, min(y0, hy) - 170, max(x0, hx) + 170, max(y0, hy) + 170, now / 1000)) {
              // the fire round it, one body: along the whole outline, filling it, and streaming off the back
              edge.forEach(([f, v], i) => { const [X, Y] = P(f, v), lick = 1 + .45 * sin(i * 1.7 - e.t * 30), r = (2 + 3 * z) * lick * thin; if (r > 1) E.blob(X - c * 3, Y - s * 3, r * 1.3, r * 1.3, .62, 1.3 * thin); });
              for (let i = 0; i <= 30; i++) { const k = i / 30, f = start + (u + 10 * z - start) * k, r = (2 + 6 * z * k * k) * thin; const [X, Y] = P(f, 0); E.blob(X, Y, r * 1.25, r * 1.1, .8, 1.1 * thin); }
              E.paint(g, DOOM);
            }
            if (die < .9) poly(g, edge.map(([f, v]) => P(f, v)), BK, null);
            // red veins that flow from the grip, through the tail, out to the two horns
            if (die < .6) for (const [sg, k] of [[0, .5]]) {
              const tip = sg ? front(.5 - sg * .42) : [u + 8 * z, 0];
              stroke(g, Array.from({ length: 24 }, (_, i) => { const t = i / 23, f = start + (tip[0] - start) * t, v = tip[1] * t * t * t; return P(f, v + sin(t * 9 - e.t * 34 + sg * 2) * 3 * sin(PI * t)); }), 2, k > 0 ? '#ff8a5a' : RED);
            }
            // the white-hot edge, unbroken from horn to horn
            if (die < .7) { stroke(g, Array.from({ length: 40 }, (_, i) => { const [f, v] = front(.01 + .98 * i / 39); return P(f - 1, v); }), max(2, round(3 * thin)), HOT); for (const [f, lo, hi] of [[up, 0, .4], [down, 0, .4]]) stroke(g, Array.from({ length: 16 }, (_, i) => P(...f(lo + (hi - lo) * i / 15))), 2, '#ff8a5a'); }
            embers(g, hx, hy, e.t - .1, 90, 820, 60, 80, 30); embers(g, ...at(u * .55, 0), e.t - .2, 40, 870, 50, 20, 20);
          },
        },
        // one wound in the ground: the rifts are a single black star, the fire stands along every arm of it, and it all runs up into the eclipse
        ecli2: {
          dim: (e) => .55 * ramp(e.t, 0, .04) * (1 - ramp(e.t, 1.2, 1.6)),
          over(g, e, now) {
            const M = MOVE.ecli2, T = now / 1000, X = e.x, Y = e.y + 8, base = cos(e.a) < -.01 ? PI : 0, open = out(ramp(e.t, 0, .18)), d = e.t - M.erupt, die = ramp(e.t, 1.02, 1.55); if (die >= 1) return;
            const thin = 1 - die, up = d < 0 ? 0 : out(ramp(d, 0, .16)) * (1 - die);
            if (e.t < .08) { g.globalAlpha = .6; E.burst(g, X, Y, INK, RED, e.cam[0], e.cam[1], 213); g.globalAlpha = 1; }
                        const pt = (a, L, k) => { const jag = sin(k * 19 + a * 7) * 7 * sin(PI * k); return [X + cos(a + base) * L * k * open - sin(a + base) * jag, Y + (sin(a + base) * L * k * open + cos(a + base) * jag) * RY]; };
            const wide = (k) => (13 * (1 - k) + 2) * thin * (1 + .2 * up);
            const flame = (a, k) => (36 * Math.pow(1 - k * .72, 1.4)) * up * (.62 + .38 * abs(sin(k * 15 + a * 3 - e.t * 13)));
            const R = 17 * up, sy = Y - 66 * up;
            // the glow and the fire, all one field
            if (E.field(e.cam, X - M.area - 90, Y - 210, X + M.area + 90, Y + M.area * RY + 60, T)) {
              for (const [a, L] of RIFTS) for (let i = 0; i <= 30; i++) { const k = i / 30, [x, y] = pt(a, L, k), w = wide(k), h = flame(a, k); E.blob(x, y, w * 1.25, w * .75 + 2, .66, 1.3 * thin);
                for (let n = 1; n <= 5; n++) { const v = n / 5; if (h * v < 4) continue; const r = (w * .75 + 3) * (1 - v * .7); E.blob(x + sin(v * 6 - e.t * 15 + i) * 5 * v, y - h * v, r, r * 1.5, .84 - .3 * v, 1.1 * thin); } }
              if (up > 0) { for (let i = 0; i <= 18; i++) { const k = i / 18, r = 11 - 6 * sin(PI * k) + 1; E.blob(X + sin(k * 7 - e.t * 16) * 4, Y - (Y - sy) * k, r * thin + 1, r * thin + 3, .86, 1.2 * thin); } E.blob(X, sy, R * 1.75, R * 1.75, .86, 1.25 * thin); }
              E.blob(X, Y, 30 * thin + 2, 16 * thin + 2, .95, 1.2 * thin);
              E.paint(g, DOOM);
            }
            // the black: one star cut into the ground, with black fire standing on each arm
            const arms = RIFTS.slice().sort((p, q) => sin(p[0] + base) - sin(q[0] + base));
            const outline = (a, L, sg) => Array.from({ length: 15 }, (_, i) => { const k = i / 14, [x, y] = pt(a, L, k); return [x - sin(a + base) * sg * wide(k) * .62, y + cos(a + base) * sg * wide(k) * .62 * RY]; });
            if (die < .9) for (const [a, L] of arms) {
              poly(g, [...outline(a, L, 1), ...outline(a, L, -1).reverse()], BK, null);
              if (up > 0) poly(g, [pt(a, L, 0), ...Array.from({ length: 29 }, (_, i) => { const k = (i + .5) / 30, [x, y] = pt(a, L, k); return [x, y - flame(a, k) * (i % 3 === 0 ? .78 : i % 3 === 1 ? .5 : .28)]; }), pt(a, L, 1)], BK, null);
            }
            oval(g, X, Y, 19 * thin, 10 * thin, BK);
            if (up > 0) { const col = Array.from({ length: 13 }, (_, i) => { const k = i / 12; return [X + sin(k * 7 - e.t * 16) * 4, Y - (Y - sy) * k, (6 - 4 * sin(PI * k)) * thin]; }); poly(g, [...col.map(([x, y, w]) => [x - w, y]), ...col.slice().reverse().map(([x, y, w]) => [x + w, y])], BK, null); oval(g, X, sy, R, R, BK); }
            // the white-hot seams run from the heart out along every arm, and on up the column to the rim of the eclipse
            if (die < .6) {
              for (const [a, L] of arms) stroke(g, Array.from({ length: 20 }, (_, i) => pt(a, L, i / 19 * .92)), max(2, round(2 * thin)), '#ff8a5a');
              for (const [a, L] of arms) stroke(g, Array.from({ length: 12 }, (_, i) => pt(a, L, i / 11 * .42)), max(2, round(2 * thin)), HOT);
              if (up > .2) { stroke(g, Array.from({ length: 16 }, (_, i) => { const k = i / 15; return [X + sin(k * 7 - e.t * 16) * 4, Y - (Y - sy - R) * k]; }), 3, HOT); stroke(g, Array.from({ length: 40 }, (_, i) => { const t = e.t * 5 + i * 4.6 / 39; return [X + cos(t) * R, sy + sin(t) * R]; }), max(2, round(3 * thin)), HOT); }
            }
            embers(g, X, Y, e.t - .05, 90, 840, 150, 70, 60); embers(g, X, Y, d, 170, 860, M.area * .9, M.area * RY * .9, 140);
            // embers that keep lifting off every rift, and flakes of ash turning over as they rise
            for (let i = 0; i < 220; i++) { const born = .1 + .9 * rnd(i + 1100), age = e.t - born, life = .35 + .35 * rnd(i + 1101); if (age < 0 || age > life) continue; const [a, L] = RIFTS[i % RIFTS.length], [x, y] = pt(a, L, rnd(i + 1102)), sway = sin(age * 11 + i) * 7, px = x + sway + (rnd(i + 1103) - .5) * 30 * age, py = y - age * (50 + 110 * rnd(i + 1104)), z = age < life * .5 && i % 5 === 0 ? 4 : 2; if (i % 4 === 0) { dot(g, px, py, BK, 4); dot(g, px + (sin(age * 20 + i) > 0 ? 4 : -2), py - 2, '#4a0414', 2); } else dot(g, px, py, age < life * .35 ? HOT : i % 3 ? '#ff8a5a' : RED, z); }
          },
        },
      },
    });
  }

  // ================= Cerberus, Shamrock's saber =================
  ITEMS.add([sword('cerberus', 'Cerberus', 'cutlass', 164, 5.2, { str: 'B', dex: 'A', tec: 'A' }, 'legendary', 'The black saber of Figarland Shamrock, trailing a red ribbon. The sword itself carries the fruit of the three-headed hound.', 'Triple Fang', 'Hellhound')]);

  {
    const E = ENERGY, FLAME = E.palette(['#d8a8ff', '#7c3ce8', '#3c18b0', '#1e0a6c', '#341498', '#a66cff']), INK = '#0c0430', HOT = '#f0dcff';
    const MOVE = {
      // one swing, three edges: they go out one behind the other like the fangs of three mouths
      cerb1: { name: 'Triple Fang', tone: [300, 900], m: 1.1, wu: .42, act: .2, rec: .68, stam: 38, stag: 40, knock: 30, cd: 9, far: 105, wide: 46, gap: .1, ahead: 100 },
      // the hound in the sword comes out: three necks from the blade, three mouths shut together
      cerb2: { name: 'Hellhound', tone: [80, 70], m: 4.1, wu: .9, act: .2, rec: .9, stam: 56, stag: 145, knock: 260, cd: 21, far: 165, side: 74, back: 50, radius: 52, neck: 26, bite: .3, ahead: 130 },
    };
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const oval = (g, X, Y, rx, ry, col) => { if (rx < 1 || ry < 1) return; poly(g, Array.from({ length: 14 }, (_, i) => [round((X + cos(i * TAU / 14) * rx) / 2) * 2, round((Y + sin(i * TAU / 14) * ry) / 2) * 2]), col, null); };
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    // purple fire: a dark body with a glowing violet rim, and curled tongues standing up off it
    function lick(X, Y, H, r, phase, thin = 1) { if (r * thin < 1 || H < 4) return; for (let n = 0; n <= 9; n++) { const v = n / 9, curl = sin(v * 4.6 + phase) * H * .3 * v, q = r * (1 - v * .82) * thin; E.blob(X + curl, Y - H * v + abs(curl) * .25 * v, q * 1.15, q * 1.15, .6 + .2 * (1 - v), 1.2 * thin); } }
    function gild(f, w, n, thin = 1, t = 0, every = 0, tall = 0) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; if (r < .6) continue; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.3 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .3, r * .3, .9, .4); if (every && i % every === 0) lick(X, Y, tall * (.6 + .4 * sin(i * 2.3 + t * 9)) * min(1, r / 6), r * .8, i * 1.3 - t * 11, thin); } }
    const line = (g, f, a, b, w) => { if (w >= 1 && b > a) stroke(g, Array.from({ length: 34 }, (_, i) => f(a + (b - a) * i / 33)), max(2, round(w)), HOT); };
    const motes = (g, X, Y, d, n, seed, rx, ry) => { for (let i = 0; i < n; i++) { const life = .25 + .4 * rnd(i + seed); if (d < 0 || d > life) continue; const a = rnd(i + seed + 1) * TAU, v = 30 + 150 * rnd(i + seed + 2); dot(g, X + cos(a) * (rx * rnd(i + seed + 3) + v * d), Y + sin(a) * (ry * rnd(i + seed + 3) + v * d) + 90 * d * d, i % 3 ? '#b478ff' : '#f0dcff', rnd(i + seed + 4) < .25 ? 4 : 2); } };
    // the hound is one drawing: a single sprite with a single outline, painted on the character's own pixel grid (shown at 2x)
    const SPR = {}, K = .58;
    function hound(gape) {
      const key = round(gape * 20); if (SPR[key]) return SPR[key];
      const W = round(270 * K), H = round(196 * K), px = new Array(W * H).fill(null);
      const put = (x, y, col, inside) => { x = round(x); y = round(y); if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; if (inside && !px[y * W + x]) return; px[y * W + x] = col; };
      const fill = (raw, col, inside) => { const pts = raw.map(([x, y]) => [x * K, y * K]), ys = pts.map((p) => p[1]); for (let y = floor(min(...ys)); y <= max(...ys); y++) { const xs = []; for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length], v = y + .5; if ((y1 <= v) !== (y2 <= v)) xs.push(x1 + (x2 - x1) * (v - y1) / (y2 - y1)); } xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) for (let x = round(xs[i]); x < round(xs[i + 1]); x++) put(x, y, col, inside); } };
      const disc = (ax, ay, ar, col, inside) => { const cx = ax * K, cy = ay * K, r = round(ar * K); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) put(cx + x, cy + y, col, inside); };
      const FUR = '#8c1e22', DEEP = '#54101a', LIT = '#ac2c28', NIGHT = '#120a14', BLACK = '#241018', TONGUE = '#a46ae0', TDARK = '#6c3aa8', IVORY = '#f6efd8', GUM = '#2e0716', STEEL = '#e4e8f2', IRON = '#8a8ea4';
      const q = (a, c, b, k) => { const u = 1 - k; return [u * u * a[0] + 2 * u * k * c[0] + k * k * b[0], u * u * a[1] + 2 * u * k * c[1] + k * k * b[1]]; };
      // a shaggy edge: points along a path, every other one thrown outwards
      const shag = (cx, cy, rx, ry, n, col, inside, seed) => fill(Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * PI * 2, m = i % 2 ? 1.3 + .25 * rnd(i + seed) : .9; return [cx + cos(a) * rx * m + 3 * rnd(i + seed + 40), cy + sin(a) * ry * m]; }), col, inside);
      // [skull, way it faces, tilt, size]: one to the left, one reared up in the middle, one to the right
      const HEADS = [[124, 48, 1, -.52, 1.4, .1], [84, 104, -1, .2, 1.46, -.12], [188, 116, 1, -.08, 1.5, .02]];
      // one mass: a broad chest seen from the front, and three thick necks out of it
      fill([[80, 195], [72, 166], [64, 138], [78, 112], [110, 98], [166, 98], [196, 114], [208, 140], [196, 166], [190, 195]], FUR);
      const NECKS = [[[134, 150], [108, 92], [116, 60]], [[126, 154], [96, 100], [92, 112]], [[146, 154], [176, 102], [180, 114]]];
      for (const [a, c, b] of NECKS) for (let i = 0; i <= 30; i++) { const [x, y] = q(a, c, b, i / 30); disc(x, y, 31 - 9 * i / 30, FUR); }
      for (const [x, y, rx, ry] of [[108, 80, 19, 30], [92, 120, 24, 19], [180, 122, 24, 19], [136, 146, 56, 34]]) shag(x, y, rx, ry, 9, FUR, false, x);
      // tufts breaking the outline down both sides of the chest
      for (const [x, y, d] of [[66, 134, -1], [70, 150, -1], [74, 166, -1], [78, 182, -1], [207, 134, 1], [202, 150, 1], [197, 166, 1], [193, 182, 1]]) fill([[x - d * 8, y - 11], [x + d * 11, y + 5], [x - d * 8, y + 7]], FUR);
      // large dark patches and a few lit ones, ragged like a coat
      for (const [x, y, rx, ry, col] of [[104, 92, 10, 20, DEEP], [156, 90, 11, 22, DEEP], [96, 146, 18, 14, DEEP], [178, 150, 17, 15, DEEP], [136, 118, 17, 28, DEEP], [118, 152, 13, 18, '#3a0a14'], [160, 146, 12, 20, '#3a0a14'], [112, 98, 9, 14, '#3a0a14'], [112, 180, 13, 20, DEEP], [162, 182, 12, 18, DEEP], [80, 126, 11, 8, LIT], [137, 160, 16, 18, LIT], [192, 130, 11, 8, LIT]]) shag(x, y, rx, ry, 6, col, true, x + y);
      for (let i = 0; i < 300; i++) { const x = 66 + rnd(i) * 140, y = 62 + rnd(i + 700) * 132; if (!px[round(y * K) * W + round(x * K)]) continue; const col = i % 3 ? DEEP : LIT, dx = (x - 137) / 140; for (let n = 0; n < 3; n++) put(x * K + dx * n, y * K + n, col, true); }
      // the heads, the middle one behind the two at its sides
      HEADS.forEach(([hx, hy, f, tilt, s, wide], hi) => {
        const T = (x, y) => [hx + f * (x * cos(tilt) - y * sin(tilt)) * s, hy + (x * sin(tilt) + y * cos(tilt)) * s], P = (pts, col, inside) => fill(pts.map(([x, y]) => T(x, y)), col, inside);
        const G1 = max(.05, gape + wide * min(1, gape * 2)), J = (x, y) => [-2 + (x * cos(G1) - y * sin(G1)), 3 + (x * sin(G1) + y * cos(G1))];
        P([[-22, 0], [-4, 20], [20, 30], [4, 36], [-18, 24]], DEEP, true);
        shag(...T(-18, 6), 17 * s, 19 * s, 8, FUR, false, hi * 7 + 3); shag(...T(-22, 12), 9 * s, 11 * s, 6, DEEP, true, hi * 5);
        // collar: a thick black band round the neck with long steel spikes
        const band = [[-19, -19], [-26, -8], [-28, 4], [-26, 17], [-18, 27], [-7, 33]];
        for (const [w, col] of [[5.5, NIGHT], [4, '#262232'], [1, '#55506a']]) for (let i = 0; i < band.length - 1; i++) { const [x1, y1] = band[i], [x2, y2] = band[i + 1]; P([[x1 + w, y1], [x1 - w, y1], [x2 - w, y2], [x2 + w, y2]], col); }
        for (const [x, y, dx, dy] of [[-26, -9, -12, -5], [-30, 5, -13, 1], [-26, 19, -11, 8], [-15, 31, -5, 12]]) { P([[x - dy * .3, y + dx * .3], [x + dx, y + dy], [x + dy * .3, y - dx * .3]], STEEL); P([[x, y], [x + dx, y + dy], [x + dy * .3, y - dx * .3]], IRON); disc(...T(x + 1, y), 2.4 * s, IRON); }
        // ears
        P([[-12, -8], [-16, -29], [0, -12]], NIGHT); P([[-10, -11], [-13, -23], [-3, -13]], DEEP); P([[-1, -12], [3, -25], [9, -9]], BLACK);
        // the mouth, wide open
        P([[-6, 0], [34, 1], J(38, 0), J(0, 0)], GUM);
        // lower jaw: black, a purple gum line, a row of big teeth, a ragged beard under it
        P([J(-8, -4), J(8, -1), J(34, -1), J(40, 3), J(34, 10), J(14, 14), J(-6, 11)], BLACK);
        P([J(-2, -2), J(36, -2), J(39, 1), J(-2, 1)], TDARK);
        P([J(-7, 7), J(10, 12), J(20, 11), J(14, 19), J(9, 14), J(4, 21), J(1, 14), J(-6, 18), J(-10, 7)], NIGHT);
        for (const [x, w, t] of [[8, 2.4, 6], [15, 2.4, 5], [22, 2.6, 6], [28, 2.2, 5], [35, 3.2, 12]]) P([J(x - w, -1), J(x + 1, -1 - t), J(x + w, -1)], IVORY);
        // the big tongue, its own shape in each mouth: curled, lolling long, lashing forward
        const tongue = [[[3, -3], [10, -9], [19, -10], [26, -7], [29, 1], [28, 8], [24, 11], [20, 8], [21, 2], [16, -1], [6, 1]], [[3, -3], [14, -8], [25, -7], [31, 0], [32, 10], [30, 19], [25, 21], [23, 15], [24, 6], [18, 0], [6, 1]], [[3, -3], [12, -9], [24, -8], [35, -9], [44, -6], [45, 0], [40, 1], [37, -3], [28, 0], [18, -1], [6, 1]]][hi];
        P(tongue.map(([x, y]) => J(x, y)), TONGUE); P(tongue.slice(1, 6).map(([x, y]) => J(x - 2, y + 2)), TDARK);
        for (const x of [9, 17, 29]) P([J(x - 2, 1), J(x + 1, -5), J(x + 2, 1)], IVORY);
        // skull in red, then the black muzzle and eye patch over it
        P([[-17, -6], [-9, -15], [3, -17], [12, -12], [21, -13], [33, -10], [40, -6], [39, 0], [33, 3], [6, 3], [0, 10], [-10, 14], [-19, 4]], FUR);
        P([[-14, -8], [-7, -12], [1, -12], [-3, -7]], LIT);
        fill([T(-19, -4), T(-9, 0), T(-12, 4), T(-2, 3), T(-8, 10), T(-18, 12), T(-26, 6), T(-21, 3), T(-28, -2)], FUR); fill([T(-20, 4), T(-10, 5), T(-14, 9), T(-22, 9)], DEEP, true);
        for (const [x, y] of [[-15, 9], [-9, 12], [-3, 9]]) P([[x - 4, y - 4], [x - 6, y + 8], [x + 3, y - 1]], FUR);
        P([[-3, -11], [8, -14], [13, -11], [22, -12], [33, -10], [40, -6], [39, 0], [33, 3], [12, 3], [8, -1], [2, 1], [-6, -3]], BLACK);
        P([[34, -10], [40, -7], [41, -2], [36, -3]], '#b86a70'); P([[36, -7], [38, -7], [38, -5], [36, -5]], NIGHT);
        P([[14, -9], [31, -9], [36, -7], [30, -6], [14, -6]], '#5a2a3e'); P([[18, -11], [31, -10], [31, -9], [18, -9]], '#8a4a58'); P([[6, -1], [16, -3], [28, -2], [14, 1]], '#3c1c2a'); P([[-2, -12], [8, -13], [12, -11], [2, -10]], '#4a2234');
        for (const [x, y] of [[20, -2], [24, -3], [28, -2]]) P([[x, y], [x + 1.5, y], [x + 1.5, y + 1.5], [x, y + 1.5]], '#8a4a58');
        // gum line and upper teeth
        P([[0, 1], [35, 2], [34, 4.5], [1, 3]], TDARK);
        for (const [x, w, h] of [[9, 2.4, 6], [15, 2.4, 6], [21, 2.4, 5], [27, 2.4, 6], [34, 3.2, 13]]) P([[x - w, 3], [x - .5, h + 3], [x + w, 3]], IVORY);
        // the eye in its purple ring under a heavy brow
        P([[-1, -8], [10, -7], [9, -2], [0, -3]], TDARK); P([[1, -7], [8, -6], [7, -3], [2, -4]], '#ffd23a'); { const [ex, ey] = T(5, -5); put(ex * K, ey * K, NIGHT); }
        P([[-6, -12], [11, -8], [11, -6], [-5, -8]], NIGHT);
      });
      // one outline, round the whole animal
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const o = cv.getContext('2d');
      const at = (x, y) => x >= 0 && y >= 0 && x < W && y < H && px[y * W + x];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const col = px[y * W + x] || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? NIGHT : null); if (col) { o.fillStyle = col; o.fillRect(x, y, 1, 1); } }
      return (SPR[key] = cv);
    }
    // where the three mouths are: one straight ahead, one to either side and a little behind it
    const mouths = (x, y, a, d) => [-1, 1, 0].map((k) => { const M = MOVE.cerb2, u = k ? max(30, d - M.back) : d; return [x + cos(a) * u - sin(a) * k * M.side, y + sin(a) * u + cos(a) * k * M.side, k]; });
    // smoke behind the hound: a near-black body with a thin bright purple rim
    const PLUME = E.palette(['#9a5cf0', '#150a42', '#0c0530', '#090422', '#120838', '#1c0c52']);
    MOVE.cerb1.tick = (p, mv, dt, W) => {
      const M = MOVE.cerb1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far);
      const hit = (W2, i) => { if (p.state === 'dead') return; const last = i === 2; let n = 0; for (const e of W2.targets()) { const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (u > -12 && u < d + 26 + (e.r || 8) && off < M.wide * min(1, .5 + u / 110) + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill', stag: last ? 90 : mv.stag, knock: last ? 180 : mv.knock }, a); n++; } } if (n) { W2.freeze(last ? .1 : .04); W2.shake(last ? 8 : 4); } };
      for (let i = 0; i < 3; i++) SWORDS.after(.06 + M.gap * i, (W2) => hit(W2, i));
    };
    MOVE.cerb1.see = (W, q, S) => {
      const M = MOVE.cerb1;
      if (S.near) for (let i = 0; i < 3; i++) W.later(.04 + M.gap * i, () => { W.noise(.18, .3, 3000 - i * 500); W.tone(700 - i * 110, .2, 'sawtooth', .07, -300); W.shake(3 + i * 2); });
      return { ...S, k: 'cerb1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: .9 };
    };
    MOVE.cerb2.tick = (p, mv, dt, W) => {
      const M = MOVE.cerb2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, P = mouths(x, y, a, split(W, x, y, a, M.far));
      SWORDS.after(M.bite, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const near = P.some(([X, Y]) => { if (hypot(e.x - X, e.y - Y) < M.radius + (e.r || 8)) return true; const dx = X - x, dy = Y - y, k = max(0, min(1, ((e.x - x) * dx + (e.y - y) * dy) / (dx * dx + dy * dy || 1))); return k > .05 && hypot(e.x - x - dx * k, e.y - y - dy * k) < M.neck + (e.r || 8); }); if (near && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } } if (n) { W2.freeze(.17); W2.shake(13); } });
    };
    MOVE.cerb2.see = (W, q, S) => {
      const M = MOVE.cerb2;
      if (S.near) { for (let i = 0; i < 3; i++) W.later(i * .06, () => W.tone(110 - i * 22, .6, 'sawtooth', .13, -34)); W.noise(.5, .3, 500); W.later(M.bite, () => { W.noise(.4, .5, 1500); W.tone(52, .7, 'sine', .34, -22); W.shake(12); }); }
      return { ...S, k: 'cerb2', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.3 };
    };
    SWORDS.add({
      moves: MOVE, by: { cerberus: ['cerb1', 'cerb2'] },
      casts: {
        cerb1: [[0, {}], [.55, { r: [-5, -8], ang: -150, l: [5, -2], lean: -4, crouch: 4, wide: 11 }], [1, { r: [-7, -9], ang: -160, l: [7, -2], lean: -6, crouch: 6, wide: 12 }], [1.3, { r: [15, -1], ang: 5, l: [-7, 2], lean: 11, crouch: 7, wide: 15 }], [1.6, { r: [10, 6], ang: 70, l: [-7, 2], lean: 9, crouch: 8, wide: 15 }], [2.4, { r: [9, 6], ang: 75, l: [-6, 2], lean: 7, crouch: 7, wide: 14 }], [3, {}]],
        // the saber drawn back by the hip and driven out ahead, point first
        cerb2: [[0, {}], [.6, { r: [-8, 2], ang: 0, l: [7, -4], lean: -6, crouch: 9, wide: 15 }], [1, { r: [-11, 2], ang: 0, l: [9, -5], lean: -8, crouch: 11, wide: 16 }], [1.2, { r: [16, -3], ang: -4, l: [-9, 0], lean: 14, crouch: 9, wide: 18 }], [2.6, { r: [15, -3], ang: -8, l: [-8, 0], lean: 12, crouch: 8, wide: 17 }], [3, {}]],
      },
      draw: {
        cerb1charge: {
          dim: (e) => .5 * ramp(e.t, 0, MOVE.cerb1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.cerb1.wu), c = cos(q.face), x = q.x, y = q.y - HIP - 14;
            if (E.field(e.cam, x - 90, y - 70, x + 90, y + 50, now / 1000)) { for (let i = 0; i < 3; i++) gild(curve([x - c * (6 + i * 9), y - 18 + i * 6], [x - c * (38 + i * 6), y - 4 + i * 4], [x - c * (16 + i * 9), y + 24 - i * 2]), (k) => 6 * sin(PI * k) * ramp(u, i * .2, i * .2 + .5), 36, 1, e.t, 9, 22); E.paint(g, FLAME); }
            if (u > .7) SWORDS.pix.star(g, x - c * 8, y - 14, 5 + 10 * ramp(u, .7, 1), '#ffffff', .3, INK);
          },
        },
        cerb2charge: {
          dim: (e) => .65 * ramp(e.t, 0, MOVE.cerb2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.cerb2.wu), c = cos(q.face), x = q.x - c * 14, y = q.y - HIP + 4;
            const tips = [0, 1, 2].map((i) => { const a = -PI / 2 + (i - 1) * .9; return [x + cos(a) * 62 * u + sin(e.t * 9 + i) * 6, y + sin(a) * 62 * u]; });
            if (E.field(e.cam, x - 110, y - 120, x + 110, y + 60, now / 1000)) { tips.forEach(([X, Y], i) => gild(curve([x, y], [x + (X - x) * .2 + sin(e.t * 7 + i * 2) * 18, y + (Y - y) * .6], [X, Y]), (k) => (3 + 13 * k) * u, 34, 1, e.t, 8, 26)); E.blob(x, y, 10 + 24 * u, 8 + 18 * u, .55 + .4 * u, 1.3); E.paint(g, FLAME); }
            if (u > .45) for (const [X, Y] of tips) for (const k of [-6, 6]) { poly(g, [[X + k - 4, Y - 3], [X + k + 4, Y - 1], [X + k - 1, Y + 3]], '#ffd23a', '#120a14'); }
          },
        },
        // the three edges, one behind another
        cerb1: {
          dim: (e) => .55 * ramp(e.t, 0, .05) * (1 - ramp(e.t, .55, .9)),
          over(g, e, now) {
            const M = MOVE.cerb1, c = cos(e.a), s = sin(e.a), side = c < -.01 ? -1 : 1, x = e.x, y = e.y - HIP + 6, reach = e.d;
            const at = (f, v) => [x + c * f + s * side * v, y + s * f - c * side * v];
            if (e.t >= .26 && e.t < .33) { g.globalAlpha = .82; E.burst(g, ...at(reach, 0), INK, '#7c3ce8', e.cam[0], e.cam[1], 221); g.globalAlpha = 1; }
            const cuts = [0, 1, 2].map((i) => { const d = e.t - M.gap * i; if (d < 0) return null; const die = ramp(d, .24, .6); if (die >= 1) return null; const go = out(ramp(d, 0, .16)), u = 24 + (reach - 6 - i * 14) * go, v = (i - 1) * 24, H = (48 + i * 9) * (.5 + .5 * go); return { f: curve(at(u - 34, v + H), at(u + 46, v), at(u - 34, v - H)), tail: curve(at(14, v * .2), at(u * .5, v), at(u + 4, v)), die, d, i, tip: at(u + 4, v) }; }).filter(Boolean);
            if (cuts.length && E.field(e.cam, x - 210, y - 200, x + 210, y + 200, now / 1000)) { for (const q of cuts) { gild(q.f, (k) => (2 + 13 * sin(PI * k)) * (1 - q.die), 56, 1, e.t, 5, 30); gild(q.tail, (k) => (2 + 6 * k) * (1 - q.die) * (k < q.die * 2 ? 0 : 1), 30, 1, e.t, 4, 20); } E.paint(g, FLAME); }
            for (const q of cuts) { line(g, q.f, .05, .95, (3 + q.i) * (1 - q.die)); motes(g, ...q.tip, q.d - .05, 30, 900 + q.i * 50, 20, 40); }
          },
        },
        // the hound leaps out of the blade on a wave of purple fire, rising out of it, and its three mouths shut together
        cerb2: {
          dim: (e) => .66 * ramp(e.t, 0, .05) * (1 - ramp(e.t, .9, 1.3)),
          over(g, e, now) {
            const M = MOVE.cerb2, c = cos(e.a), sn = sin(e.a), side = c < -.01 ? -1 : 1, die = ramp(e.t, .78, 1.25); if (die >= 1) return;
            const thin = 1 - die, go = out(ramp(e.t, 0, M.bite * .85)), d = e.t - M.bite, snap = ramp(e.t, M.bite - .06, M.bite);
            const gape = .85 - .75 * snap + .75 * ramp(e.t, M.bite + .2, M.bite + .4), x0 = e.x + c * 16, y0 = e.y + sn * 16, lunge = max(20, e.d);
            const X = x0 + (e.x + c * lunge - x0) * go, G = y0 + (e.y + sn * lunge - y0) * go + 22, Q = 2 * .58;
            // a point of the drawing (in its own 270 x 196 sheet) out in the world
            const P = (x, y) => [X + side * (x - 137) * Q, G + (y - 195) * Q];
            if (e.t < .07) { g.globalAlpha = .82; E.burst(g, x0, y0 - HIP, INK, '#7c3ce8', e.cam[0], e.cam[1], 223); g.globalAlpha = 1; }
            if (d >= 0 && d < .08) { g.globalAlpha = .86; E.burst(g, X, G - 90, INK, '#d8a8ff', e.cam[0], e.cam[1], 225); g.globalAlpha = 1; }
            const box = () => E.field(e.cam, min(x0, X) - 250, min(y0, G) - 300, max(x0, X) + 250, max(y0, G) + 90, now / 1000);
            // a billow of smoke: puffs swelling up a bending path from behind the body, ending in a fat curl
            const plume = (bx, by, mx, my, tx, ty, turn, r, ph) => {
              const stem = curve([bx, by], [mx, my], [tx, ty]), rise = min(1, go * 1.2);
              gild((k) => { const [x, y] = stem(k * rise); return [x + sin(k * 9 - e.t * 9 + ph) * 12 * k, y + cos(k * 7 - e.t * 8 + ph) * 6 * k]; }, (k) => r * (1 - k * .5) * (1 + .45 * sin(k * 19 - e.t * 11 + ph)) * thin, 46);
              if (rise > .9) gild((k) => { const a = -PI / 2 + turn * k * 5 + sin(e.t * 6 + ph) * .3, R = 26 * (1 - k * .7); return [tx + turn * 6 + cos(a) * R * turn * turn, ty + 22 + sin(a) * R]; }, (k) => (r * .55 * (1 - k) + 2) * thin, 34);
            };
            if (box()) {
              for (const sg of [-1, 1]) {
                plume(X + sg * 40, G - 30, X + sg * 200, G - 40, X + sg * 170, G - 150 - 10 * sg, -sg, 19, sg);
                plume(X + sg * 30, G - 80, X + sg * 130, G - 140, X + sg * 85, G - 212 + 12 * sg, -sg, 17, sg * 3);
                plume(X + sg * 70, G - 4, X + sg * 180, G + 14, X + sg * 190, G - 56, sg, 13, sg * 5);
              }
              E.blob(X, G - 90 * go, 74 * go * thin + 2, 70 * go * thin + 2, .62, 1.3);
              E.paint(g, PLUME);
            }
            if (box()) {
              gild((k) => [x0 + (X - x0) * k, y0 + 6 + (G - y0 - 6) * k + sin(k * 9 - e.t * 12) * 5], (k) => (5 + 9 * k) * thin, 60, 1, e.t, 4, 34);
              E.paint(g, FLAME);
            }
            // the one drawing, coming up out of the flames
            const img = hound(gape), rows = max(1, round(img.height * min(1, go * 1.15))), jit = d < 0 ? round(sin(e.t * 40)) * 2 : 0;
            g.save(); g.imageSmoothingEnabled = false; g.globalAlpha = thin; g.translate(round(X / 2) * 2 + jit, round(G / 2) * 2); g.scale(side, 1); g.drawImage(img, 0, 0, img.width, rows, -round(137 * Q / 2) * 2, 4 - rows * 2, img.width * 2, rows * 2); g.restore();
            // in front: fire licking up over the bottom of the chest, and the flames it goes out in
            if (box()) {
              gild((k) => [X - 108 + 216 * k, G + 4 + sin(k * 11 - e.t * 13) * 4], (k) => (4 + 8 * sin(PI * k)) * go * (1 - die * .6), 44, 1, e.t, 4, 30 + 70 * die);
              E.paint(g, FLAME);
            }
            if (d >= 0) {
              for (const [x, y] of [[178, 14], [232, 108], [40, 106]]) if (d < .24) SWORDS.pix.star(g, ...P(x, y), 22 * (1 - d * 4), '#ffffff', .3, INK);
              motes(g, X, G - 80, d, 80, 940, 200, 130);
            }
          },
        },
      },
    });
  }

  // ================= King Harald's broadsword =================
  ITEMS.add([sword('haraldsword', 'Harald\'s Sword', 'greatsword', 168, 6.4, { str: 'S', dex: 'D', tec: 'B' }, 'legendary', 'The massive broadsword of King Harald of Elbaf, who fought with his Haki poured along the steel.', 'King\'s Sweep', 'Fall of Elbaf')]);

  {
    const E = ENERGY, { sqrt } = Math, KING = E.palette(['#05040c', '#16123a', '#34307a', '#6a7ae0', '#bcd8ff', '#ffffff']), INK = '#05040c', HOT = '#ffffff', BK = '#08060e', PALE = '#bcd8ff';
    const MOVE = {
      // a giant's swing: one very wide, heavy arc from one side of him to the other
      hara1: { name: "King's Sweep", tone: [130, 240], m: 3.2, wu: .62, act: .14, rec: .76, stam: 40, stag: 130, knock: 300, cd: 10, reach: 126, half: 1.95, run: .2, ahead: 70 },
      // the king's Haki let go: it bursts out of him on every side and stands as a dome
      hara2: { name: 'Fall of Elbaf', tone: [60, 180], m: 4.2, wu: .95, act: .2, rec: .9, stam: 58, stag: 160, knock: 330, cd: 22, area: 168, grow: .24, ahead: 0 },
    };
    const RY = .56, HIGH = .8;
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    function royal(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; if (r < .6) continue; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.3 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .3, r * .3, 1.05, .4); } }
    // black lightning with a pale edge, always rooted in the shape it crawls along
    const bolt = (g, a, b, seed, amp, thick = 1) => { const P = Array.from({ length: 9 }, (_, i) => { const k = i / 8, j = i && i < 8 ? amp : 0; return [a[0] + (b[0] - a[0]) * k + (rnd(i + seed) - .5) * j, a[1] + (b[1] - a[1]) * k + (rnd(i * 3 + seed) - .5) * j]; }); stroke(g, P, max(3, round(7 * thick)), PALE); stroke(g, P, max(2, round(4 * thick)), BK); };
    const motes = (g, X, Y, d, n, seed, rx, ry, up = 0) => { for (let i = 0; i < n; i++) { const life = .3 + .45 * rnd(i + seed); if (d < 0 || d > life) continue; const a = rnd(i + seed + 1) * TAU, v = 30 + 170 * rnd(i + seed + 2), r = .7 + .3 * rnd(i + seed + 3); dot(g, X + cos(a) * (rx * r + v * d), Y + sin(a) * (ry * r + v * d * .6) - up * d + 90 * d * d, i % 3 ? PALE : HOT, rnd(i + seed + 4) < .25 ? 4 : 2); } };
    MOVE.hara1.tick = (p, mv, dt, W) => {
      const M = MOVE.hara1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face;
      SWORDS.after(M.run * .6, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const dist = hypot(e.x - x, e.y - y); let off = atan2(e.y - y, e.x - x) - a; off = abs(atan2(sin(off), cos(off))); if (dist < M.reach + (e.r || 8) && (off < M.half || dist < 30) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } } if (n) { W2.freeze(.15); W2.shake(11); } });
    };
    MOVE.hara1.see = (W, q, S) => {
      const M = MOVE.hara1;
      if (S.near) { W.noise(.55, .44, 800); W.tone(70, .6, 'sine', .32, -26); W.tone(150, .4, 'sawtooth', .12, -60); W.later(M.run * .6, () => W.shake(9)); }
      return { ...S, k: 'hara1', x: q.x, y: q.y, dur: 1.05 };
    };
    MOVE.hara2.tick = (p, mv, dt, W) => {
      const M = MOVE.hara2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, struck = new Set();
      for (let i = 1; i <= 4; i++) SWORDS.after(M.grow * (i - 1) / 4 + .02, (W2) => { if (p.state === 'dead') return; const R = M.area * i / 4; let n = 0; for (const e of W2.targets()) if (!struck.has(e) && hypot(e.x - x, (e.y - y) / RY) < R + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { struck.add(e); W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; } if (n) { W2.freeze(.12); W2.shake(12); } });
    };
    MOVE.hara2.see = (W, q, S) => {
      const M = MOVE.hara2;
      if (S.near) { W.noise(1, .5, 600); W.tone(44, 1.1, 'sine', .38, -16); W.tone(90, .9, 'sawtooth', .16, 240); W.shake(15); W.later(M.grow, () => { W.noise(.6, .34, 2200); W.shake(10); }); W.later(.5, () => W.shake(6)); }
      return { ...S, k: 'hara2', x: q.x, y: q.y, dur: 1.55 };
    };
    SWORDS.add({
      moves: MOVE, by: { haraldsword: ['hara1', 'hara2'] },
      casts: {
        // the broadsword wound far round behind and swung through flat with the whole body
        hara1: [[0, {}], [.55, { r: [-8, -3], ang: -175, l: [-2, -2], lean: -5, crouch: 7, wide: 15 }], [1, { r: [-11, -3], ang: -195, l: [-4, -2], lean: -8, crouch: 9, wide: 16 }], [1.2, { r: [15, -2], ang: -10, l: [8, 0], lean: 12, crouch: 9, wide: 18 }], [1.45, { r: [4, 6], ang: 130, l: [1, 5], lean: 6, crouch: 9, wide: 17 }], [2.4, { r: [3, 6], ang: 145, l: [0, 5], lean: 4, crouch: 8, wide: 16 }], [3, {}]],
        // raised to the sky, then planted in the ground at the feet
        hara2: [[0, {}], [.55, { r: [2, -12], ang: -90, l: [-6, 2], lean: -2, crouch: 3, wide: 13 }], [1, { r: [0, -13], ang: -90, l: [-10, -6], lean: -5, hop: 8, wide: 13 }], [1.18, { r: [8, 5], ang: 90, l: [4, 4], lean: 6, crouch: 13, wide: 19 }], [2.6, { r: [8, 5], ang: 90, l: [4, 4], lean: 4, crouch: 11, wide: 18 }], [3, {}]],
      },
      draw: {
        hara1charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.hara1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.hara1.wu), c = cos(q.face), x = q.x - c * 16, y = q.y - HIP - 6;
            const f = (k) => { const a = q.face + PI + (k - .5) * 2.6 * u; return [q.x + cos(a) * 34, q.y - HIP + sin(a) * 24]; };
            if (E.field(e.cam, q.x - 80, q.y - 80, q.x + 80, q.y + 50, now / 1000)) { royal(f, (k) => (2 + 11 * sin(PI * k)) * u, 40); E.paint(g, KING); }
            if (u > .35) for (let i = 0; i < 3; i++) bolt(g, f(.5), f(i * .45 + .05), floor(e.t * 18) + i * 9, 18, .6 * u);
          },
        },
        hara2charge: {
          dim: (e) => .72 * ramp(e.t, 0, MOVE.hara2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.hara2.wu), x = q.x, y = q.y - HIP - 30, fy = q.y + 6;
            if (E.field(e.cam, x - 100, y - 90, x + 100, fy + 50, now / 1000)) {
              for (let a = 0; a < 6; a++) for (let i = 0; i <= 14; i++) { const k = i / 14, t = a * TAU / 6 + k * 2 + e.t * 5, r = (1 - k) * 80 * u + 6; E.blob(x + cos(t) * r, fy + sin(t) * r * RY - (fy - y) * k * k, 2 + 9 * k * u, 2 + 9 * k * u, .5 + .35 * k, 1.2); }
              E.blob(x, y, 6 + 18 * u, 6 + 18 * u, .7 + .4 * u, 1.2); E.paint(g, KING);
            }
            const t = floor(e.t * 16); if (u > .3) for (let i = 0; i < 4; i++) { const a = i * 1.57 + t * 2.3; bolt(g, [x, y], [x + cos(a) * 46 * u, y + sin(a) * 40 * u], i * 7 + t, 20, .7); }
          },
        },
        // one smear of will from the blade: thick and bright at the cutting edge, thinning back into the sword in his hands
        hara1: {
          dim: (e) => .6 * ramp(e.t, 0, .05) * (1 - ramp(e.t, .65, 1.05)),
          over(g, e, now) {
            const M = MOVE.hara1, go = out(ramp(e.t, 0, M.run)), die = ramp(e.t, .42, .98); if (die >= 1) return;
            const side = cos(e.a) < -.01 ? -1 : 1, x = e.x, y = e.y - HIP + 8, thin = 1 - die, R = (M.reach - 22) * (1 + .1 * die);
            const at = (k, r) => { const a = e.a + side * (-M.half + 2 * M.half * k); return [x + cos(a) * r, y + sin(a) * r * .72]; };
            const lo = die * .7, span = max(0, go - lo), swell = (k) => sin(PI * min(1, k * .9 + .05));
            if (e.t < .08) { g.globalAlpha = .82; E.burst(g, ...at(.5, R * .6), INK, '#6a7ae0', e.cam[0], e.cam[1], 231); g.globalAlpha = 1; }
            if (span > .02 && E.field(e.cam, x - 220, y - 180, x + 220, y + 180, now / 1000)) {
              // the whole swept fan is one field: heat rises from the hand out to the edge
              for (let j = 0; j <= 11; j++) { const t = j / 11, n = 14 + j * 7; for (let i = 0; i <= n; i++) { const k = i / n, lead = .25 + .75 * k, depth = (26 + 62 * swell(k)) * thin, r = R - depth * (1 - t), [X, Y] = at(lo + span * k, r), q = (3 + 11 * t * swell(k)) * thin * (.45 + .55 * lead); if (q > 1) E.blob(X, Y, q, q, .34 + .62 * t * t * lead, 1.15 * thin); } }
              // the edge itself, and tongues torn off it backwards along the swing
              royal((k) => at(lo + span * k, R), (k) => (3 + 15 * swell(k)) * thin, 90);
              for (let i = 1; i < 12; i++) { const k = i / 12, L = (18 + 26 * abs(sin(i * 2.3 + e.t * 17))) * thin * swell(k); royal((t) => at(lo + span * max(0, k - t * .09), R + L * t), (t) => (8 * (1 - t) + 1) * swell(k) * thin, 9); }
              // and the neck of it running back into the blade
              royal((t) => at(lo + span * (1 - t * .12), 14 + (R - 14) * t), (t) => (3 + 9 * t) * thin, 24);
              E.paint(g, KING);
            }
            if (die < .7 && span > .05) stroke(g, Array.from({ length: 48 }, (_, i) => at(lo + span * (.04 + .92 * i / 47), R + 2)), max(2, round(7 * thin)), HOT);
            // one black vein of haki running inside the cut, from the hand out along its whole length
            const t = floor(e.t * 20); if (die < .55 && span > .15) stroke(g, Array.from({ length: 17 }, (_, i) => at(lo + span * (.1 + .8 * i / 16), R - (14 + 16 * swell(i / 16)) * thin + (i % 16 ? (rnd(t * 5 + i) - .5) * 16 : 0))), max(2, round(4 * thin)), BK);
            for (let i = 0; i < 3; i++) motes(g, ...at(.2 + .3 * i, R), e.t - .08 - .03 * i, 30, 960 + i * 40, 12, 12);
          },
        },
        // the king's will let go: a column out of the sword opens into a crown, pours down as a dome and runs home along the ground, all one body
        hara2: {
          dim: (e) => .78 * ramp(e.t, 0, .04) * (1 - ramp(e.t, 1.15, 1.55)),
          over(g, e, now) {
            const M = MOVE.hara2, X = e.x, Y = e.y + 6, grow = out(ramp(e.t, 0, M.grow)), die = ramp(e.t, .98, 1.5); if (die >= 1) return;
            const thin = 1 - die, R = M.area * grow * (1 + .2 * die) * (1 + .02 * sin(e.t * 22)), rx = R, ry = R * RY, H = R * HIGH;
            const ring = (k) => [X + cos(k * TAU) * rx, Y + sin(k * TAU) * ry];
            const shell = (a, v) => [X + cos(a) * rx * cos(v * PI / 2), Y + sin(a) * ry * cos(v * PI / 2) - H * sin(v * PI / 2)];
            const crown = (k) => [X + cos(PI + k * PI) * rx, Y + sin(PI + k * PI) * H];
            const outline = () => [...Array.from({ length: 33 }, (_, i) => crown(i / 32)), ...Array.from({ length: 31 }, (_, i) => ring((i + 1) / 64))];
            if (e.t < .09) { g.globalAlpha = .88; E.burst(g, X, Y - 20, INK, '#6a7ae0', e.cam[0], e.cam[1], 233); g.globalAlpha = 1; }
            if (e.t >= M.grow && e.t < M.grow + .09) { g.globalAlpha = .85; E.burst(g, X, Y - H * .5, INK, PALE, e.cam[0], e.cam[1], 235); g.globalAlpha = 1; }
            if (grow < .05) return;
            g.globalAlpha = .5 * thin; poly(g, outline(), '#16123a', null); g.globalAlpha = 1;
            if (E.field(e.cam, X - M.area * 1.45, Y - M.area * HIGH * 1.3 - 70, X + M.area * 1.45, Y + M.area * RY * 1.4 + 50, now / 1000)) {
              // the skin of the dome and the ring it stands on
              royal(crown, (k) => 7 + 7 * sin(PI * k), 110, thin);
              royal(ring, (k) => 7 + 5 * max(0, sin(k * TAU)), 130, thin);
              // the column out of the sword up to the crown
              royal((t) => [X + sin(t * 9 - e.t * 20) * 5 * sin(PI * t), Y - 8 - (H - 8) * t], (t) => (9 + 15 * (1 - t) * (1 - t) + 10 * t * t * t) * (.75 + .25 * grow), 46, thin);
              // five rivers of it: from the crown down the skin to the ring, and along the ground back to his feet, turning as they go
              for (let n = 0; n < 5; n++) {
                const a = n * TAU / 5 + e.t * 2.2;
                royal((t) => shell(a + t * .9, 1 - t), (t) => 3 + 6 * sin(PI * t) * (.75 + .25 * sin(t * 14 - e.t * 24)) + 4 * t, 42, thin);
                royal((t) => { const b = a + .9 + t * 1.5; return [X + cos(b) * rx * (1 - t), Y + sin(b) * ry * (1 - t)]; }, (t) => 2 + 7 * (1 - t) + 3 * t * t, 40, thin);
              }
              // fire standing up off the skin, every tongue rooted in it
              for (let i = 0; i < 22; i++) { const k = (i + .5) / 22, [a, b] = crown(k), L = (20 + 30 * abs(sin(i * 2.7 + e.t * 11))) * thin * grow, nx = (a - X) / max(1, rx); for (let n = 0; n <= 7; n++) { const v = n / 7; E.blob(a + nx * L * v * .45 + sin(e.t * 13 + i + v * 3) * 4 * v, b - L * v * .8, 9 * (1 - v * .75) * thin, 11 * (1 - v * .75) * thin, .75 - .22 * v, 1.2 * thin); } }
              E.paint(g, KING);
            }
            if (die < .72) stroke(g, [...Array.from({ length: 33 }, (_, i) => crown(i / 32)), ...Array.from({ length: 33 }, (_, i) => ring(i / 64))], max(2, round(5 * thin)), HOT);
            // the black core of the haki, running up inside the column from the sword to the crown
            const t = floor(e.t * 17);
            if (die < .6 && grow > .5) stroke(g, Array.from({ length: 10 }, (_, i) => { const v = i / 9; return [X + sin(v * 9 - e.t * 20) * 5 * sin(PI * v) + (i && i < 9 ? (rnd(t * 9 + i) - .5) * 12 : 0), Y - 12 - (H - 18) * v]; }), max(2, round(6 * thin)), BK);
            // embers carried up off the whole of it, and the burst when it breaks
            for (let i = 0; i < 170; i++) { const born = rnd(i + 1500) * .9, age = e.t - born, life = .3 + .35 * rnd(i + 1501); if (age < 0 || age > life) continue; const a = rnd(i + 1502) * TAU, v = rnd(i + 1503) * .9, [x, y] = shell(a, v); dot(g, x + sin(age * 12 + i) * 4, y - age * (50 + 110 * rnd(i + 1504)), i % 4 ? PALE : HOT, i % 6 === 0 ? 4 : 2); }
            motes(g, X, Y - H * .4, e.t - .98, 150, 1700, M.area, M.area * .6, 30);
          },
        },
      },
    });
  }

  // ================= Garling's saber: unnamed in the story; a long saber, white from the hilt to the sheath, with a knuckle bow =================
  ITEMS.add([sword('garlingsword', 'Garling\'s Sword', 'cutlass', 165, 5.3, { str: 'B', dex: 'S', tec: 'A' }, 'legendary', 'The white saber of Figarland Garling, supreme commander of the Knights of God. It took the head of the king of God Valley.', 'Champion\'s Cut', 'God Valley Verdict')]);

  {
    const E = ENERGY, { sqrt } = Math, HOLY = E.palette(['#0a0c22', '#3a2a52', '#a8803a', '#f0d070', '#fff4c8', '#ffffff']), INK = '#0a0c22', HOT = '#ffffff';
    const MOVE = {
      // the champion's stroke: one cut that starts low behind him and finishes high over the enemy
      garl1: { name: "Champion's Cut", tone: [420, 1100], m: 3.1, wu: .55, act: .14, rec: .7, stam: 40, stag: 110, knock: 220, cd: 9, far: 150, wide: 44, run: .16, ahead: 110 },
      // the verdict: a pillar of light comes down out of the sky on the condemned, and the ground answers
      garl2: { name: 'God Valley Verdict', tone: [90, 330], m: 4.2, wu: .95, act: .2, rec: .95, stam: 58, stag: 165, knock: 320, cd: 22, far: 170, area: 112, fall: .2, ahead: 150 },
    };
    const RY = .5;
    const dot = (g, x, y, col, z) => poly(g, [[x, y], [x + z, y], [x + z, y + z], [x, y + z]], col, null);
    const curve = (p0, c, p1) => (k) => { const u = 1 - k; return [u * u * p0[0] + 2 * u * k * c[0] + k * k * p1[0], u * u * p0[1] + 2 * u * k * c[1] + k * k * p1[1]]; };
    function holy(f, w, n, thin = 1) { for (let i = 0; i <= n; i++) { const k = i / n, [X, Y] = f(k), r = w(k) * thin; if (r < .6) continue; E.blob(X, Y, r * 1.25, r * 1.25, .5, 1.3 * thin); E.blob(X, Y, r * .8, r * .8, .7, .9 * thin); E.blob(X, Y, r * .3, r * .3, 1.05, .4); } }
    const motes = (g, X, Y, d, n, seed, rx, ry, up = 0) => { for (let i = 0; i < n; i++) { const life = .3 + .45 * rnd(i + seed); if (d < 0 || d > life) continue; const a = rnd(i + seed + 1) * TAU, v = 30 + 150 * rnd(i + seed + 2), r = .7 + .3 * rnd(i + seed + 3); dot(g, X + cos(a) * (rx * r + v * d), Y + sin(a) * (ry * r + v * d * .6) - up * d, i % 3 ? '#f0d070' : HOT, rnd(i + seed + 4) < .25 ? 4 : 2); } };
    MOVE.garl1.tick = (p, mv, dt, W) => {
      const M = MOVE.garl1; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, c = cos(a), s = sin(a), d = split(W, x, y, a, M.far);
      SWORDS.after(M.run * .6, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) { const u = (e.x - x) * c + (e.y - y) * s, off = abs((e.y - y) * c - (e.x - x) * s); if (u > -12 && u < d + 20 + (e.r || 8) && off < M.wide + (e.r || 8) && W2.clear(x, y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, a); n++; } } if (n) { W2.freeze(.14); W2.shake(9); } });
    };
    MOVE.garl1.see = (W, q, S) => {
      const M = MOVE.garl1;
      if (S.near) { W.noise(.3, .36, 3200); W.tone(980, .35, 'triangle', .09, 500); W.later(M.run * .6, () => W.shake(7)); }
      return { ...S, k: 'garl1', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: .95 };
    };
    // the verdict falls a fixed way ahead of him (short of a wall)
    MOVE.garl2.tick = (p, mv, dt, W) => {
      const M = MOVE.garl2; if (p.t < mv.wu || mv.go) return; mv.go = true;
      const x = p.x, y = p.y, a = p.face, d = split(W, x, y, a, M.far), X = x + cos(a) * d, Y = y + sin(a) * d;
      SWORDS.after(M.fall, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (hypot(e.x - X, (e.y - Y) / .8) < M.area + (e.r || 8) && W2.clear(X, Y, e.x, e.y)) { W2.damage(e, { ...mv, type: 'skill' }, atan2(e.y - Y, e.x - X)); n++; } if (n) { W2.freeze(.18); W2.shake(14); } });
    };
    MOVE.garl2.see = (W, q, S) => {
      const M = MOVE.garl2;
      if (S.near) { W.tone(1400, .3, 'triangle', .1, -900); W.later(M.fall, () => { W.noise(.6, .5, 900); W.tone(55, .8, 'sine', .34, -22); W.tone(660, .7, 'triangle', .08, 200); W.shake(13); }); }
      return { ...S, k: 'garl2', x: q.x, y: q.y, d: split(W, q.x, q.y, S.a, M.far), dur: 1.4 };
    };
    SWORDS.add({
      moves: MOVE, by: { garlingsword: ['garl1', 'garl2'] },
      casts: {
        garl1: [[0, {}], [.6, { r: [-7, 6], ang: 150, l: [6, -1], lean: -5, crouch: 7, wide: 13 }], [1, { r: [-9, 7], ang: 160, l: [7, -2], lean: -6, crouch: 9, wide: 14 }], [1.3, { r: [13, -8], ang: -55, l: [-8, 1], lean: 10, crouch: 4, wide: 15 }], [1.8, { r: [9, -14], ang: -80, l: [-8, 2], lean: 6, crouch: 3, wide: 14 }], [2.5, { r: [8, -12], ang: -75, l: [-6, 2], lean: 4, crouch: 3, wide: 13 }], [3, {}]],
        garl2: [[0, {}], [.6, { r: [2, -16], ang: -90, l: [0, -14], lean: -3, crouch: 3, wide: 11 }], [1, { r: [1, -19], ang: -92, l: [-1, -17], lean: -5, crouch: 2, wide: 11 }], [1.2, { r: [13, 3], ang: 62, l: [8, 3], lean: 12, crouch: 10, wide: 16 }], [2.6, { r: [12, 4], ang: 66, l: [7, 4], lean: 10, crouch: 9, wide: 15 }], [3, {}]],
      },
      draw: {
        garl1charge: {
          dim: (e) => .55 * ramp(e.t, 0, MOVE.garl1.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.garl1.wu), c = cos(q.face) < -.01 ? -1 : 1, x = q.x - c * 12, y = q.y - HIP + 6;
            if (E.field(e.cam, x - 90, y - 70, x + 90, y + 60, now / 1000)) { holy(curve([x, y], [x - c * 30, y + 22], [x - c * (20 + 34 * u), y - 30 * u]), (k) => (2 + 8 * sin(PI * k * .8)) * u, 40); E.blob(x, y, 4 + 10 * u, 4 + 10 * u, .7 + .3 * u, 1.2); E.paint(g, HOLY); }
            if (u > .7) SWORDS.pix.star(g, x, y, 5 + 9 * ramp(u, .7, 1), HOT, .3, INK);
          },
        },
        garl2charge: {
          dim: (e) => .72 * ramp(e.t, 0, MOVE.garl2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.garl2.wu), x = q.x, y = q.y - HIP - 24;
            if (E.field(e.cam, x - 90, y - 240, x + 90, y + 70, now / 1000)) {
              // light runs up off the raised blade into the sky
              holy((t) => [x + sin(t * 11 - e.t * 18) * 3 * sin(PI * t), y - 200 * u * t], (t) => (3 + 9 * (1 - t)) * u, 70);
              holy((t) => { const a = t * TAU; return [x + cos(a) * (46 - 20 * u), q.y + 4 + sin(a) * (22 - 9 * u)]; }, () => 5 * u, 60);
              for (let n = 0; n < 4; n++) { const a = n * TAU / 4 + e.t * 3; holy(curve([x + cos(a) * (46 - 20 * u), q.y + 4 + sin(a) * (22 - 9 * u)], [x + cos(a) * 34, y + 14], [x, y]), (t) => (2 + 4 * t) * u, 30); }
              E.paint(g, HOLY);
            }
            if (u > .5) SWORDS.pix.star(g, x, y, 6 + 10 * ramp(u, .5, 1), HOT, .3, INK);
          },
        },
        // one rising sweep: out of the blade, under the enemy, up and over
        garl1: {
          dim: (e) => .62 * ramp(e.t, 0, .05) * (1 - ramp(e.t, .6, .95)),
          over(g, e, now) {
            const M = MOVE.garl1, go = out(ramp(e.t, 0, M.run)), die = ramp(e.t, .4, .92); if (die >= 1) return;
            const c = cos(e.a), s = sin(e.a), x = e.x + c * 6, y = e.y - HIP + 10, d = max(40, e.d), thin = 1 - die;
            // along the facing, and h up the screen: it dips below him and climbs past the far end
            const at = (f, h) => [x + c * f, y + s * f - h];
            const path = (k) => { const u = 1 - k; return at(u * u * 4 + 2 * u * k * d * 1.22 + k * k * (d + 6), u * u * -30 + 2 * u * k * -48 + k * k * 98); };
            const lo = die * .8, span = max(0, go - lo), P = (k) => path(lo + span * k), swell = (k) => sin(PI * min(1, k * .92 + .04));
            if (e.t < .08) { g.globalAlpha = .82; E.burst(g, ...at(d * .6, 4), INK, '#f0d070', e.cam[0], e.cam[1], 241); g.globalAlpha = 1; }
            if (span > .02 && E.field(e.cam, x - 240, y - 260, x + 240, y + 240, now / 1000)) {
              holy(P, (k) => (2 + 19 * swell(k)) * thin, 100);
              // tongues of light torn back off the outer side, and the neck of it into the blade
              for (let i = 2; i < 12; i++) { const k = i / 12, [a, b] = P(k), [a2, b2] = P(min(1, k + .03)), L = hypot(a2 - a, b2 - b) || 1, tx = (a2 - a) / L, ty = (b2 - b) / L, len = (20 + 22 * abs(sin(i * 2.1 + e.t * 19))) * thin * swell(k); holy((t) => [a - tx * len * t + ty * len * .55 * t, b - ty * len * t - tx * len * .55 * t], (t) => (7 * (1 - t) + 1) * swell(k), 9, thin); }
              holy(curve([x, y - 4], at(10, -26), P(.12)), (k) => (3 + 5 * k) * thin, 24);
              E.paint(g, HOLY);
            }
            if (die < .7 && span > .06) stroke(g, Array.from({ length: 50 }, (_, i) => P(.05 + .9 * i / 49)), max(2, round(7 * thin)), HOT);
            if (go > .9 && die < .5) SWORDS.pix.star(g, ...path(1), 16 * thin, HOT, .3, INK);
            for (let i = 0; i < 3; i++) motes(g, ...path(.35 + .3 * i), e.t - .06 - .03 * i, 34, 990 + i * 40, 14, 14);
          },
        },
        // judgement from the sky: one pillar of light, its ring and the seams in the ground all one piece
        garl2: {
          dim: (e) => .76 * ramp(e.t, 0, .04) * (1 - ramp(e.t, 1.05, 1.4)),
          over(g, e, now) {
            const M = MOVE.garl2, X = e.x + cos(e.a) * e.d, Y = e.y + sin(e.a) * e.d + 6, die = ramp(e.t, .9, 1.38); if (die >= 1) return;
            const thin = 1 - die, fall = ramp(e.t, 0, M.fall), hit = e.t - M.fall, grow = out(ramp(hit, 0, .2)), H = 460, wide = (hit < 0 ? 9 : 9 + 25 * out(ramp(hit, 0, .1)) - 8 * ramp(hit, .2, .6)) * thin;
            const tip = Y - 300 * (1 - fall * fall), R = M.area * grow * (1 + .2 * die);
            const ring = (k) => [X + cos(k * TAU) * R, Y + sin(k * TAU) * R * RY];
            if (hit >= 0 && hit < .09) { g.globalAlpha = .86; E.burst(g, X, Y - 20, INK, '#f0d070', e.cam[0], e.cam[1], 243); g.globalAlpha = 1; }
            if (E.field(e.cam, X - M.area * 1.5, Y - 420, X + M.area * 1.5, Y + M.area + 40, now / 1000)) {
              // the beam: it drops out of the sky, swells as it lands and then thins away
              holy((t) => [X + sin(t * 23 - e.t * 40) * 2, tip - H * t], (t) => wide * (1 + .12 * sin(t * 31 - e.t * 34)) * (t < .04 ? .7 : 1), 150);
              if (hit >= 0) {
                // the ring the blow drives out, tied to the sword by eight seams of light in the ground
                holy(ring, (k) => 6 + 5 * max(0, sin(k * TAU)), 130, thin);
                for (let n = 0; n < 8; n++) { const a = n * TAU / 8 + .25; holy((t) => [X + cos(a) * R * t + sin(t * 9 + n) * 5 * sin(PI * t), Y + sin(a) * R * RY * t], (t) => 2 + 9 * (1 - t), 30, thin); }
                // light standing up off the ring
                for (let i = 0; i < 24; i++) { const [a, b] = ring((i + .5) / 24), L = (22 + 34 * abs(sin(i * 2.7 + e.t * 11))) * thin * grow; holy((t) => [a + sin(e.t * 13 + i + t * 3) * 3 * t, b - L * t], (t) => 7 * (1 - t * .8), 8, thin); }
                E.blob(X, Y, (40 * thin + 4), (22 * thin + 3), 1.1, 1.2 * thin);
              }
              E.paint(g, HOLY);
            }
            if (die < .7) { const w = wide * .5; poly(g, [[X - w, tip - H], [X + w, tip - H], [X + w, tip - 6], [X, tip], [X - w, tip - 6]], '#fff4c8', null); poly(g, [[X - w * .5, tip - H], [X + w * .5, tip - H], [X + w * .5, tip - 8], [X - w * .5, tip - 8]], HOT, null); if (hit >= 0) stroke(g, Array.from({ length: 65 }, (_, i) => ring(i / 64)), max(2, round(4 * thin)), HOT); }
            if (hit >= 0) { if (hit < .24) SWORDS.pix.star(g, X, Y, 36 * (1 - hit * 3.5), HOT, .3, INK); motes(g, X, Y, hit, 110, 1900, M.area * .8, M.area * .4, 60); for (let i = 0; i < 90; i++) { const born = M.fall + rnd(i + 2100) * .7, age = e.t - born, life = .3 + .4 * rnd(i + 2101); if (age < 0 || age > life) continue; const a = rnd(i + 2102) * TAU, r = sqrt(rnd(i + 2103)); dot(g, X + cos(a) * R * r, Y + sin(a) * R * RY * r - age * (60 + 120 * rnd(i + 2104)), i % 3 ? '#f0d070' : HOT, i % 5 === 0 ? 4 : 2); } }
          },
        },
      },
    });
  }

  // ================= Soul Solid, Brook's cane sword =================
  // Nick's pick for Yahazu Giri (F): the silent notch. He is already past, the blade goes home, and only then does the cut open
  ITEMS.add([sword('soulsolid', 'Soul Solid', 'katana', 134, 3.2, { str: 'D', dex: 'A', tec: 'A' }, 'legendary', 'A blade hidden in a cane, forged again with the cold of the underworld in it. Its owner hums while he cuts.', 'Yahazu Giri', 'Gavotte Bond en Avant')]);
  {
    // whoever stands within `half` of the straight road of a pass
    const along = (R, e, half) => { const dx = e.x - R.x, dy = e.y - R.y, c = cos(R.a), s = sin(R.a), k = max(-4, min(R.d + 26, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
    const E = ENERGY, SOUL = E.palette(['#03201e', '#0a5a54', '#18a890', '#5ee8c0', '#c8ffe8', '#ffffff']), PALE = '#c8ffe8', TEAL = '#0a5a54';
    const MOVE = {
      soul1: { name: 'Yahazu Giri', tone: [500, 200], hush: true, m: 3.2, wu: .55, act: .12, rec: .75, stam: 30, stag: 80, knock: 110, cd: 8, dash: 150, half: 26, click: .5, ahead: 110,
        prelude(W) { [587, 698, 659].forEach((f, i) => W.later(i * .17, () => W.tone(f, .16, 'triangle', .07))); } },
      // Nick's pick: the needle of light. A leap forward behind the point, straight through
      soul2: { name: 'Gavotte Bond en Avant', tone: [300, 700], m: 3.8, wu: .62, act: .12, rec: .6, stam: 40, stag: 120, knock: 240, cd: 13, dash: 170, reach: 46, half: 24, ahead: 130 },
    };
    MOVE.soul2.tick = (p, mv, dt, W) => {
      const M = MOVE.soul2; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        // the point runs ahead of him by the length of the light, but not through a wall
        const far = { ...G, d: G.d + split(W, G.x + cos(G.a) * G.d, G.y + sin(G.a) * G.d, G.a, M.reach) };
        let n = 0; for (const e of W.targets()) if (along(far, e, M.half)) { W.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W.freeze(.15); W.shake(9); }
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12); }
    };
    MOVE.soul2.see = (W, q, S) => {
      const M = MOVE.soul2, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.dash * gone, y = q.y - sin(a) * M.dash * gone, run = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      const d = run + split(W, x + cos(a) * run, y + sin(a) * run, a, M.reach);
      if (S.near) { W.noise(.2, .28, 6800); W.tone(1900, .3, 'sawtooth', .07, -1400); W.tone(70, .45, 'sine', .24, -34); W.tone(1318, .6, 'triangle', .08); W.shake(7); }
      return { ...S, k: 'soul2', x, y, d, dur: .85 };
    };
    MOVE.soul1.tick = (p, mv, dt, W) => {
      const M = MOVE.soul1; if (p.t < mv.wu) return;
      if (!mv.go) {
        const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
        SWORDS.after(M.click, (W2) => { if (p.state === 'dead') return; let n = 0; for (const e of W2.targets()) if (along(G, e, M.half)) { W2.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W2.freeze(.16); W2.shake(7); } });
      }
      const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12); }
    };
    MOVE.soul1.see = (W, q, S) => {
      const M = MOVE.soul1, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.dash * gone, y = q.y - sin(a) * M.dash * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      // who was passed: the notch opens on each of them
      const on = W.enemies().filter((n) => n.alive !== false && along({ x, y, a, d }, n, M.half));
      if (S.near) { W.noise(.14, .16, 5600); W.later(M.click, () => { W.tone(2400, .05, 'square', .09, -900); W.later(.03, () => { W.noise(.3, on.length ? .26 : .08, 3400); W.tone(880, .7, 'triangle', .1, -300); W.tone(92, .4, 'sine', .2, -40); if (on.length) W.shake(6); }); }); }
      return { ...S, k: 'soul1', x, y, d, on: on.map((n) => ({ n, x: n.x, y: n.y })), dur: M.click + 1.2 };
    };
    SWORDS.add({
      moves: MOVE, by: { soulsolid: ['soul1', 'soul2'] },
      casts: {
        // low over the cane, humming; gone; upright, back turned to them, and the blade slides home
        // drawn back level beside the hip, then the whole body behind the point
        soul2: [[0, {}], [.5, { r: [-5, 2], ang: 2, l: [8, -1], lean: -3, crouch: 5, wide: 9 }], [1, { r: [-8, 2], ang: 0, l: [10, -3], lean: -6, crouch: 7, wide: 12 }], [1.15, { r: [15, 0], ang: 0, l: [-9, 3], lean: 13, crouch: 5, wide: 14 }], [2.3, { r: [14, 0], ang: 2, l: [-8, 4], lean: 10, crouch: 4, wide: 12 }], [3, {}]],
        soul1: [[0, {}], [.5, { r: [-3, 7], ang: 172, l: [-2, 8], lean: 3, crouch: 4, wide: 7 }], [1, { r: [-6, 7], ang: 180, l: [-4, 8], lean: 8, crouch: 6, wide: 10 }], [1.2, { r: [12, 2], ang: -6, l: [-7, 6], lean: 10, crouch: 4, wide: 11 }], [1.9, { r: [9, 2], ang: 20, l: [-5, 7], lean: 2, wide: 7 }], [2.6, { r: [2, 6], ang: 156, l: [-2, 7], wide: 5 }], [3, {}]],
      },
      draw: {
        soul1charge: {
          dim: (e) => .3 * ramp(e.t, 0, MOVE.soul1.wu),
          // a breath of cold round the cane
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.soul1.wu), c = cos(q.face), x = q.x - c * 8, y = q.y - HIP + 4;
            if (E.field(e.cam, x - 40, y - 50, x + 40, y + 24, now / 1000)) { for (let i = 0; i < 9; i++) { const k = (rnd(i + 8) + e.t * 1.2) % 1; E.blob(x + (rnd(i) - .5) * 26, y + 8 - 30 * k, (7 - 5 * k) * u + 1, (11 - 7 * k) * u + 1, .62 - .4 * k, 1.2); } E.paint(g, SOUL); }
            if (u > .65) SWORDS.pix.star(g, x + c * 6, y - 2, 5 + 8 * ramp(u, .65, 1), '#ffffff', .2, TEAL);
          },
        },
        // the light gathers on the point, drawn back
        soul2charge: {
          dim: (e) => .32 * ramp(e.t, 0, MOVE.soul2.wu),
          over(g, e, now) {
            const q = e.q, u = ramp(e.t, 0, MOVE.soul2.wu), c = cos(q.face), s = sin(q.face), x = q.x + c * 16, y = q.y - HIP + s * 10, T = now / 1000;
            if (E.field(e.cam, x - 70, y - 60, x + 70, y + 60, T)) { for (let i = 0; i < 14; i++) { const k = (rnd(i + 30) + e.t * 1.8) % 1, a = rnd(i + 31) * TAU, r = 46 * (1 - k) * (.5 + u * .5); E.blob(x + cos(a) * r, y + sin(a) * r * .7, 2 + 4 * k * u, 2 + 4 * k * u, .5 + .4 * k, .8); } E.blob(x, y, 11 * u + 2, 9 * u + 2, .5 + .6 * u, 1.1); E.paint(g, SOUL); }
            blade(g, x - c * 22, y - s * 14, x + c * 14 * u, y + s * 9 * u, 3, PALE, TEAL, '#ffffff');
            if (u > .7) SWORDS.pix.star(g, x + c * 14, y + s * 9, 5 + 9 * ramp(u, .7, 1), '#ffffff', .1, TEAL);
          },
        },
        // one long needle of soul light, sharp at the point, gone as quickly as it came
        soul2: {
          dim: (e) => .32 * (1 - ramp(e.t, .25, .75)),
          flash: (e) => .11 * (1 - ramp(e.t, 0, .08)),
          over(g, e, now) {
            const c = cos(e.a), s = sin(e.a), y = e.y - HIP, T = now / 1000, k = out(ramp(e.t, 0, MOVE.soul2.act)), die = ramp(e.t, .3, .7), len = (e.d + 14) * k, tail = -20 + (len + 20) * die * .75;
            if (die >= 1 || len - tail < 16) return;
            const at = (u) => [e.x + c * u, y + s * u], [ax, ay] = at(tail), [bx, by] = at(len);
            if (E.field(e.cam, min(ax, bx) - 30, min(ay, by) - 30, max(ax, bx) + 30, max(ay, by) + 30, T)) { for (let i = 0; i <= 44; i++) { const q = i / 44, [px, py] = at(tail + (len - tail) * q), r = (2 + 10 * sin(PI * min(1, q * .8 + .05))) * (1 - die * .7); E.blob(px, py, r * 1.4, r, .6, 1 + 1.5 * die); E.blob(px, py, r, r * .5, .95 - .4 * die, .6); } E.paint(g, SOUL); }
            blade(g, ax, ay, bx, by, 9 * (1 - die), PALE, TEAL, '#ffffff');
            if (e.t < .35) SWORDS.pix.star(g, bx, by, 14 * (1 - ramp(e.t, .1, .35)) + 3, '#ffffff', .2, '#18a890');
          },
        },
        soul1: {
          dim: (e) => .3 * (1 - ramp(e.t, MOVE.soul1.click + .25, MOVE.soul1.click + .7)),
          flash: (e) => { const d = e.t - MOVE.soul1.click; return d >= 0 ? .1 * (1 - ramp(d, 0, .08)) : 0; },
          over(g, e, now) {
            const M = MOVE.soul1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, T = now / 1000;
            // the one thin line of where he went
            const run = e.d * out(ramp(e.t, 0, M.act)), line = 1 - ramp(e.t, M.click + .1, M.click + .45);
            if (line > 0 && run > 10) { g.globalAlpha = line; stroke(g, [[e.x, y], [e.x + c * run, y + s * run]], 2, PALE); g.globalAlpha = 1; }
            const d = e.t - M.click; if (d < 0) return;
            for (const o of e.on) {
              if (o.n.alive !== false) { o.x = o.n.x; o.y = o.n.y; }
              const x = o.x, oy = o.y - 18, k = out(ramp(d, 0, .07)), die = ramp(d, .34, .7); if (d >= 1.2) continue;
              // one V: two arms out of one root, thick there and sharp at both ends, with cold soul fire all along it
              const len = 1 - .25 * die, root = [x, oy + 12], tip = (side, m = 1) => [x + side * 42 * k * len * m, oy + 12 - 54 * k * len * m];
              if (E.field(e.cam, x - 90, oy - 90, x + 90, oy + 46, T)) {
                for (const side of [-1, 1]) { const [tx, ty] = tip(side); for (let i = 0; i <= 14; i++) { const q = i / 14, px = root[0] + (tx - root[0]) * q, py = root[1] + (ty - root[1]) * q, r = (11 - 8 * q) * (1 - die * .7); E.blob(px, py, r * 1.25, r * 1.25, .62 - .2 * die, 1.2 + 1.8 * die);
                  // flames standing off the arms
                  if (i % 3 === 1) { const h = (14 + 16 * rnd(i + side + floor(T * 14))) * k * (1 - die * .5); E.blob(px + side * 2, py - h * .45, r * .7, h * .6, .56 - .3 * die, 1.4); } } }
                E.blob(root[0], root[1] - 2, 17 * k * (1 - die) + 2, 14 * k * (1 - die) + 2, 1.15 - .6 * die, 1.2 + 2 * die); E.paint(g, SOUL);
              }
              const w = 1 - die, V = [tip(-1, 1.12), [x, oy - 1 - 3 * (1 - w)], tip(1, 1.12), [x + 8 * w, oy + 7], [x, oy + 12 + 8 * w], [x - 8 * w, oy + 7]];
              if (w > .12) { poly(g, V, PALE, TEAL); poly(g, V.map(([px, py]) => [x + (px - x) * .8, oy + 6 + (py - oy - 6) * .8]), '#ffffff', null); }
              // the instant it opens: a white star at the root and a ring along the floor
              if (d < .12) SWORDS.pix.star(g, x, oy + 8, 26 * (1 - d * 4), '#ffffff', .1, TEAL);
              const rr = 10 + 42 * out(ramp(d, 0, .3)); g.globalAlpha = 1 - ramp(d, .1, .35);
              if (d < .35) stroke(g, Array.from({ length: 33 }, (_, i) => [x + cos(i * TAU / 32) * rr, o.y + sin(i * TAU / 32) * rr * .5]), 2, '#5ee8c0');
              g.globalAlpha = 1;
              // blood: a spray of drops thrown on past the cut, falling, lying a moment on the ground
              for (let i = 0; i < 34; i++) {
                const t = d - .02 * rnd(i + 40); if (t < 0) continue;
                const up = 40 + 150 * rnd(i + 41), vx = (c * (30 + 120 * rnd(i + 42)) + (rnd(i + 43) - .5) * 90), vy = s * (30 + 120 * rnd(i + 42)) + (rnd(i + 44) - .5) * 40;
                const h0 = o.y - oy - 6 * rnd(i + 45), land = (up + sqrt(up * up + 1200 * h0)) / 600, tt = min(t, land), px = x + vx * tt, py = oy + vy * tt - up * tt + 300 * tt * tt;
                if (t > land + .45) continue; const z = t > land ? 2 : rnd(i + 46) < .35 ? 4 : 2, col = i % 3 ? '#c4101c' : '#7a0810';
                poly(g, [[px, py], [px + (t > land ? 4 : z), py], [px + (t > land ? 4 : z), py + z], [px, py + z]], col, null);
              }
              for (let i = 0; i < 12; i++) { const j = d / (.4 + .4 * rnd(i + 21)); if (j >= 1) continue; const z = j < .5 ? 4 : 2, X = x + (rnd(i + 22) - .5) * 60, Y = oy - 6 - 36 * j - 20 * rnd(i + 23); poly(g, [[X, Y], [X + z, Y], [X + z, Y + z], [X, Y + z]], i % 3 ? '#5ee8c0' : '#ffffff', null); }
            }
          },
        },
      },
    });
  }
})();
