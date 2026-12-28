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
  ITEMS.add([sword('gryphon', 'Gryphon', 'cutlass', 156, 4.6, { str: 'B', dex: 'A', tec: 'A' }, 'legendary', 'The saber of an Emperor, plain to look at and never drawn lightly. Its name is all the warning anyone gets.', 'Kamusari', 'Haki Draw Cut')]);

  const GRY = {
    // one level swing with all the Haki behind it: a long flat wave that goes far and fast
    gry1: { name: 'Kamusari', tone: [60, 240], m: 3.4, wu: .56, act: .1, rec: .55, stam: 44, stag: 100, knock: 220, cd: 12, range: 310, speed: 720, half: 58, ahead: 150 },
    // from the hip: through them before they see it, and a moment later the line he drew opens
    gry2: { name: 'Haki Draw Cut', tone: [200, 500], m: 3.9, wu: .6, act: .1, rec: .6, stam: 46, stag: 130, knock: 150, cd: 16, dash: 140, half: 28, open: .34, ahead: 110 },
  };
  const along = (S, e, half) => { const dx = e.x - S.x, dy = e.y - S.y, c = cos(S.a), s = sin(S.a), k = max(-4, min(S.d + 26, dx * c + dy * s)); return hypot(dx - c * k, dy - s * k) < half + (e.r || 8); };
  GRY.gry1.tick = (p, mv) => { if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1; SWORDS.fly(p, mv); };
  GRY.gry2.tick = (p, mv, dt, W) => {
    const M = GRY.gry2; if (p.t < mv.wu) return;
    if (!mv.go) {
      const G = mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
      SWORDS.after(M.open, (W2) => { let n = 0; for (const e of W2.targets()) if (along(G, e, M.half)) { W2.damage(e, { ...mv, type: 'skill' }, G.a); n++; } if (n) { W2.freeze(.14); W2.shake(8); } });
    }
    const G = mv.go; if (G.t < 1) { G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12); }
  };
  GRY.gry1.see = (W, q, S) => {
    const M = GRY.gry1, a = S.a, x = q.x + cos(a) * 18, y = q.y + sin(a) * 12, d = split(W, x, y, a, M.range), far = d / M.speed;
    if (S.near) { W.tone(50, .8, 'sawtooth', .2, -28); W.noise(.5, .28, 500); W.noise(.25, .24, 4200); W.shake(8); }
    return { ...S, k: 'gry1', x, y, d, far, dur: far + .7 };
  };
  GRY.gry2.see = (W, q, S) => {
    const M = GRY.gry2, a = S.a, gone = max(0, min(1, (q.t - M.wu) / M.act)), x = q.x - cos(a) * M.dash * gone, y = q.y - sin(a) * M.dash * gone, d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
    if (S.near) { W.noise(.18, .2, 5600); W.tone(1600, .14, 'sawtooth', .06, -1200); W.later(M.open, () => { W.tone(70, .6, 'sawtooth', .18, -34); W.noise(.45, .24, 2600); W.shake(8); }); }
    return { ...S, k: 'gry2', x, y, d, dur: M.open + .75 };
  };

  SWORDS.add({
    moves: GRY, by: { gryphon: ['gry1', 'gry2'] },
    casts: {
      gry1: [[0, {}], [.4, { r: [-6, 3], ang: 188, l: [-1, 5], lean: -3, crouch: 4, wide: 8 }], [1, { r: [-8, 2], ang: 208, l: [3, 4], lean: -6, crouch: 6, wide: 10 }], [1.25, { r: [12, 2], ang: 4, l: [-7, 5], lean: 9, crouch: 5, wide: 11 }], [2.2, { r: [9, -3], ang: -55, l: [-6, 5], lean: 5, crouch: 3, wide: 9 }], [3, {}]],
      gry2: [[0, {}], [.45, { r: [-4, 7], ang: 168, l: [-3, 8], lean: 3, crouch: 4, wide: 7 }], [1, { r: [-6, 7], ang: 178, l: [-4, 8], lean: 7, crouch: 6, wide: 10 }], [1.2, { r: [12, 2], ang: -10, l: [-7, 6], lean: 11, crouch: 4, wide: 11 }], [2.3, { r: [12, -1], ang: -40, l: [-7, 4], lean: 7, crouch: 3, wide: 9 }], [3, {}]],
    },
    draw: {
      // the Haki wakes along the blade: a few short strokes and embers lifting from it
      gry1charge: { dim: (e) => .24 * ramp(e.t, 0, GRY.gry1.wu * .8), over: (g, e, now) => gather(g, e, now, ramp(e.t, 0, GRY.gry1.wu), 1) },
      gry2charge: { dim: (e) => .34 * ramp(e.t, 0, GRY.gry2.wu * .8), over: (g, e, now) => gather(g, e, now, ramp(e.t, 0, GRY.gry2.wu), 2) },
      // Kamusari: a long flat wave of white-hot Haki with a red edge, black lightning growing from its two ends
      gry1: {
        dim(e) { return .26 * (1 - ramp(e.t, e.far + .2, e.far + .6)); },
        flash(e) { return .08 * (1 - ramp(e.t, 0, .07)); },
        over(g, e, now) {
          const M = GRY.gry1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .24), f = floor(now / 70);
          // embers left all along its road
          for (let i = 0; i < 30; i++) { const d = e.d * rnd(i + 300), age = e.t - d / M.speed; if (age < 0) continue; const k = age / (.3 + .4 * rnd(i + 301)), off = (rnd(i + 302) - .5) * 110 * (1 + .4 * min(1, k)); ember(g, e.x + c * d - s * off, y + s * d + c * off - 24 * k, 4, k); }
          if (die >= 1) return;
          const R = (46 + 46 * out(ramp(e.t, 0, .12))) * (1 + die * .25), thin = 1 - die, at = (u, v) => [x + c * u - s * v, hy + s * u + c * v];
          // a shallow bow: nearly straight across, its points swept back
          const front = (v) => (1 - (v / R) ** 2) * R * .26, span = Array.from({ length: 25 }, (_, i) => (i / 12 - 1) * R);
          const lens = (wide, back) => [...span.map((v) => at(front(v) - back * (1 - (v / R) ** 2), v)), ...span.slice().reverse().map((v) => at(front(v) - (back + wide) * (1 - (v / R) ** 2), v))];
          const bolts = [];
          for (const side of [-1, 1]) { bolts.push(...fork(at(front(R * .92 * side), R * .92 * side), at(-46 * thin - 8 * rnd(f + side), side * R * (1.12 + .12 * rnd(f * 3 + side))), 7 * thin, f * 17 + side)); bolts.push(...fork(at(front(R * .5 * side) - 12, R * .5 * side), at(-30 - 26 * rnd(f * 5 + side), side * R * (.55 + .2 * rnd(f + side * 3))), 5 * thin, f * 29 + side)); }
          const was = g.globalAlpha; g.globalAlpha = was * (1 - die * die);
          body(g, [{ red: lens(20 * thin, 0), white: lens(8 * thin, 3 * thin) }], bolts);
          g.globalAlpha = was;
        },
      },
      // the draw cut: one hair of a line, then it opens like an eye, and closes
      gry2: {
        dim(e) { const M = GRY.gry2; return .34 * (1 - ramp(e.t, M.open + .25, M.open + .6)); },
        flash(e) { const d = e.t - GRY.gry2.open; return d >= 0 ? .08 * (1 - ramp(d, 0, .08)) : 0; },
        over(g, e, now) {
          const M = GRY.gry2, c = cos(e.a), s = sin(e.a), y = e.y - HIP, d = e.t - M.open, k = out(ramp(e.t, 0, .08)), len = (e.d + 90) * k, f = floor(now / 70), at = (u, v) => [e.x + c * u - s * v, y + s * u + c * v];
          const open = d < 0 ? 0 : out(ramp(d, 0, .08)) * (1 - ramp(d, .18, .5)), fade = 1 - ramp(d, .45, .7), wide = 2 + 26 * open;
          if (fade <= 0 || len < 20) return;
          const lips = (w) => { const top = [], low = []; for (let i = 0; i <= 24; i++) { const t = i / 24, u = -30 + len * t, h = w * sin(PI * t) ** .8 / 2; top.push(at(u, -h)); low.push(at(u, h)); } return [...top, ...low.reverse()]; };
          const bolts = [];
          if (open > .1) for (let i = 0; i < 6; i++) { const t = .14 + .72 * i / 5, side = i % 2 ? 1 : -1, u = -30 + len * t; bolts.push(...fork(at(u, side * wide * .3), at(u + (rnd(i + f) - .5) * 44, side * (wide * .5 + (18 + 24 * rnd(i * 3 + f)) * open)), 6 * open, i * 13 + f * 7)); }
          const was = g.globalAlpha; g.globalAlpha = was * fade;
          body(g, [{ red: lips(wide + 5), ink: lips(wide * .66), white: lips(d < 0 ? 3 : wide * .14 + 2) }], bolts);
          g.globalAlpha = was;
          if (d >= 0) for (let i = 0; i < 26; i++) { const k2 = d / (.3 + .4 * rnd(i + 410)), t = rnd(i + 411), side = i % 2 ? 1 : -1, v = side * (8 + 60 * rnd(i + 412) * out(min(1, k2))), [px, py] = at(-30 + len * t, v); ember(g, px, py - 18 * k2, 4, k2); }
        },
      },
    },
  });

  // the wind-up of both: short strokes of lightning along the drawn blade, embers lifting from it
  function gather(g, e, now, u, kind) {
    const q = e.q, c = cos(q.face), s = sin(q.face), h = [q.x - c * 4, q.y - HIP - s * 3], tip = [h[0] - c * 30, h[1] - s * 18 - (kind === 1 ? 6 : -4)], f = floor(now / 90);
    body(g, [], Array.from({ length: 1 + floor(3 * u) }, (_, i) => { const k = .2 + .8 * rnd(i + kind * 7), from = [h[0] + (tip[0] - h[0]) * k, h[1] + (tip[1] - h[1]) * k], a = rnd(i * 7 + f * 3) * TAU, r = (10 + 22 * rnd(i + f)) * u; return fork(from, [from[0] + cos(a) * r, from[1] + sin(a) * r], 5, i * 13 + f); }).flat());
    for (let i = 0; i < 10; i++) { const k = (rnd(i + 60) + e.t * 1.3) % 1; if (u > .2) ember(g, h[0] + (tip[0] - h[0]) * rnd(i + 61) + (rnd(i + 62) - .5) * 24, h[1] - 28 * k, 4, k); }
  }
})();
