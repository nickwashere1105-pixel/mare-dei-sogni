// Mare dei Sogni: the other canon blades (not Zoro's set and not Yoru, which are in swords.js).
// Each one is written here whole: the item, its two moves (F, Y), the body, what strikes and what is seen.
'use strict';
(() => {
  const { sin, cos, round, min, max, floor, hypot, atan2, abs, sqrt, PI } = Math, TAU = PI * 2;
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
          const at = (t) => [arm[0] + (h[0] - arm[0]) * t * 2, arm[1] + (h[1] - arm[1]) * t * 2], was = g.globalAlpha, w = 9 * u;
          g.globalAlpha = was * .55; poly(g, [...edge(arm, [h[0], h[1] - w * 2], tip, 8, 4 * u, f), ...edge(tip, [h[0], h[1] + w * 2], arm, 8, 4 * u, f + 30).slice(1, -1)], H.deep, H.ink); g.globalAlpha = was;
          // strands of black lightning, quicker and quicker
          const n = floor(1 + 4 * u * u), live = rnd(floor(now / (160 - 120 * u)) + 5) < .35 + .65 * u;
          if (live) body(g, [], Array.from({ length: n }, (_, i) => { const k = rnd(i + f) , from = k < .3 ? at(k) : [h[0] + (tip[0] - h[0]) * k, h[1] + (tip[1] - h[1]) * k], a = rnd(i * 7 + f * 3) * TAU, r = (8 + 22 * rnd(i + f)) * u; return fork(from, [from[0] + cos(a) * r, from[1] + sin(a) * r], 4, i * 13 + f); }).flat());
          blade(g, h[0], h[1], tip[0], tip[1], 3, H.red, H.ink, f % 5 === 0 ? H.white : H.hot);
          if (u > .4 && floor(now / 190) % 3 === 0) SWORDS.pix.star(g, tip[0], tip[1], 5 + 5 * u, H.white, .3, H.red);
          for (let i = 0; i < 10; i++) { const k = (rnd(i + 60) + e.t * 1.5) % 1; if (rnd(i + 63) > u) continue; ember(g, h[0] + (tip[0] - h[0]) * rnd(i + 61) + (rnd(i + 62) - .5) * 18, h[1] - 22 * k, 4, k * .9 + .1); }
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
          if (die < 1) {
            const R = (52 + 58 * out(ramp(e.t, 0, .1))) * (1 + die * .2), thin = 1 - die, at = (u, v) => [x + c * u - s * v, hy + s * u + c * v];
            const front = (v) => (1 - (v / R) ** 2) * R * .34, span = Array.from({ length: 25 }, (_, i) => (i / 12 - 1) * R);
            const lens = (wide, back) => [...span.map((v) => at(front(v) - back * (1 - (v / R) ** 2), v)), ...span.slice().reverse().map((v) => at(front(v) - (back + wide) * (1 - (v / R) ** 2), v))];
            // the air squeezed behind it
            if (abs(c) > .5) warp(g, Array.from({ length: 12 }, (_, i) => { const v = (i / 11 - .5) * R * 1.8, [px, py] = at(front(v) - 46, v); return [px - 16, py, 32, 4, (i + f) % 2 ? 4 : -4]; }));
            const bolts = [];
            for (let i = 0; i < 6; i++) { const v = (i / 5 - .5) * 1.84 * R, side = v < 0 ? -1 : 1; bolts.push(...fork(at(front(v) - 14 * thin, v), at(front(v) - (26 + 42 * rnd(i * 5 + f)) * thin, v + side * (8 + 26 * rnd(i + f * 3))), (i % 5 ? 5 : 7) * thin, i * 31 + f * 11)); }
            const was = g.globalAlpha; g.globalAlpha = was * (1 - die * die);
            body(g, [{ red: lens(34 * thin, 0), ink: lens(19 * thin, 5 * thin) }], bolts);
            stroke(g, span.slice(1, 24).map((v) => at(front(v) - 1, v)), 3, H.white);
            g.globalAlpha = was;
          }
          // where it strikes: a white point, then black and red bursting out of it, and a ring
          for (const o of e.on) {
            const d = e.t - o.at; if (d < 0 || d > .6) continue; const ox = o.x, oy = o.y - HIP, k = out(ramp(d, 0, .14)), die2 = ramp(d, .14, .5);
            if (d < .06) SWORDS.pix.star(g, ox, oy, 26, H.white, .2, H.red);
            if (die2 < 1) body(g, [{ red: Array.from({ length: 16 }, (_, i) => { const a = i * TAU / 16, r = (i % 2 ? 7 : 20 + 8 * rnd(i + f)) * k * (1 - die2); return [ox + cos(a) * r, oy + sin(a) * r]; }), ink: Array.from({ length: 10 }, (_, i) => [ox + cos(i * TAU / 10) * 8 * (1 - die2), oy + sin(i * TAU / 10) * 8 * (1 - die2)]) }],
              Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6 + rnd(i + f) * .5, r = (30 + 34 * rnd(i * 3 + 1)) * k; return fork([ox, oy], [ox + cos(a) * r, oy + sin(a) * r * .75], 6 * (1 - die2), i * 17 + f); }).flat());
            const rr = 10 + 44 * out(ramp(d, 0, .35)), rw = 3 * (1 - ramp(d, .1, .4)); if (rw > 1) for (const half of [0, PI]) stroke(g, SWORDS.pix.arc(ox, o.y, rr, rr * .5, 0, half, half + PI), rw, H.red);
            for (let i = 0; i < 7; i++) { const a = i * TAU / 7, t = d, v = 50 + 90 * rnd(i + 620); grit(g, ox + cos(a) * v * t, o.y + sin(a) * v * .5 * t - 130 * t * rnd(i + 621) + 260 * t * t, 5 * (1 - ramp(d, .35, .6))); }
          }
          // the last of the lightning, left hanging along the road
          const q2 = e.t - e.far; if (q2 > 0 && q2 < .55) for (let i = 0; i < 5; i++) { if (rnd(i + floor(now / 70)) < q2 * 1.6) continue; const u = e.d * (.2 + .18 * i), px = e.x + c * u, py = y + s * u + (rnd(i + 70) - .5) * 40; body(g, [], fork([px, py], [px + c * 26, py + (rnd(i + 71) - .5) * 30], 4, i * 41 + floor(now / 70))); }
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
          // one dark crimson mantle round him, slow and heavy, open in the middle so that he stays clear to see
          const m = ramp(e.t, .45, GRY.gry2.wu), shell = (rx, up, down, jag) => Array.from({ length: 33 }, (_, i) => { const a = i * TAU / 32, sn = sin(a), w = 1 + jag * (.09 * sin(i * 2.3 + now / 260) + (i % 2 ? .05 : -.05)); return [q.x + cos(a) * rx * w, q.y - 16 + sn * (sn > 0 ? down : up) * w]; });
          const was = g.globalAlpha; g.globalAlpha = was * .6 * m; poly(g, [...shell(22 + 14 * m, 36 + 22 * m, 22, 1), ...shell(14, 24, 16, 0).reverse()], H.deep, null); g.globalAlpha = was * m; stroke(g, shell(22 + 14 * m, 36 + 22 * m, 22, 1), 2, H.red); g.globalAlpha = was;
          warp(g, Array.from({ length: 10 }, (_, i) => [q.x - 36 + (i % 2) * 44, q.y - 56 + i * 6, 28, 4, (i + f) % 2 ? 2 : -2]).filter((r) => (r[0] < q.x - 20 || r[0] >= q.x + 8)));
          // thin black lightning from the mantle outwards, and from the blade to the floor
          const bolts = [];
          for (let i = 0; i < 1 + floor(5 * v); i++) { const t = floor(now / (70 + 40 * rnd(i))); if (rnd(i + t * 3) > .35 + .6 * v) continue; const a = rnd(i * 7 + t) * TAU, from = [q.x + cos(a) * 20, q.y - 16 + sin(a) * 26], r = (14 + 36 * rnd(i + t)) * v; bolts.push(...fork(from, [from[0] + cos(a) * r, from[1] + sin(a) * r], i % 2 ? 4 : 6, i * 13 + t)); }
          if (rnd(floor(now / 120) + 9) < .5) bolts.push(...fork([q.x + cos(q.face) * 9, q.y - HIP - 14], [q.x + cos(q.face) * 24 + (rnd(f) - .5) * 30, q.y + 4], 5, f * 7));
          if (bolts.length) body(g, [], bolts);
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
          if (die < 1) {
            // the air bent just behind the edge
            warp(g, Array.from({ length: 18 }, (_, i) => { const a = i * TAU / 18 + .1, r = rr - 16; return [x + cos(a) * r - 10, y + sin(a) * r * .5 - 4, 20, 8, i % 2 ? 4 : -4]; }));
            const ringP = (r, a) => [x + cos(a) * r, y + sin(a) * r * .5], was = g.globalAlpha; g.globalAlpha = was * (1 - die);
            const thick = 6 * (1 - die) + 2;
            for (const half of [0, PI]) { const A = Array.from({ length: 25 }, (_, i) => ringP(rr, half + PI * i / 24)); stroke(g, A, thick + 4, H.ink); stroke(g, A, thick, H.red); }
            // black lightning running along the circle
            const bolts = [], n = 16, spin = e.t * 2.4;
            for (let i = 0; i < n; i++) { if (rnd(i + f) < .34 + die * .5) continue; const a = i * TAU / n + spin, a2 = a + TAU / n * 1.1; bolts.push(zig(ringP(rr, a), ringP(rr, a2), 6, i * 19 + f, 4), ...fork(ringP(rr, a), ringP(rr + (rnd(i + f) - .25) * 44, a + .1), 4, i * 23 + f)); }
            if (bolts.length) body(g, [], bolts);
            g.globalAlpha = was;
          }
          // the circle breaks into embers that drift up and go out
          const d2 = e.t - end; if (d2 > 0) for (let i = 0; i < 60; i++) { const a = i * TAU / 60 + rnd(i) * .1, k = d2 / (.4 + .9 * rnd(i + 611)), r = M.radius + 16 + 34 * out(min(1, d2)) * rnd(i + 612); ember(g, x + cos(a) * r, y + sin(a) * r * .5 - 30 * k * rnd(i + 613), i % 3 ? 4 : 6, k); }
          // a few last strands on him, fewer and fewer
          if (e.t < 1.1 && rnd(floor(now / 80)) > ramp(e.t, .1, 1.1)) body(g, [], fork([x, y - HIP - 8], [x + (rnd(f) - .5) * 90, y - HIP - 8 + (rnd(f + 1) - .6) * 60], 5, f * 11));
        },
      },
    },
  });
})();
