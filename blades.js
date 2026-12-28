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
    if (S.near) { W.tone(46, 1, 'sawtooth', .22, -24); W.noise(.7, .3, 380); W.noise(.3, .3, 3600); W.tone(1000, .35, 'sawtooth', .09, -860); W.shake(15); W.later(.5, () => W.noise(.9, .07, 5200)); }
    return { ...S, k: 'ace1', x, y, d, far, dur: far + 1.15 };
  };
  ACE.ace2.see = (W, q, S) => {
    const [x, y] = mark(W, q.x, q.y, S.a);
    if (S.near) { W.tone(26, .25, 'sine', .2, -8); W.later(ACE.ace2.press, () => { W.tone(34, 1.4, 'sawtooth', .26, -14); W.noise(1.2, .32, 220); W.noise(.3, .3, 3800); W.tone(90, .9, 'square', .16, -55); W.shake(18); }); W.later(.5, () => { W.noise(.8, .2, 700); W.shake(9); }); }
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
        dim: (e) => .55 * ramp(e.t, 0, ACE.ace1.wu * .8),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace1.wu), c = cos(q.face), s = sin(q.face), h = [q.x - c * 4, q.y - HIP - s * 3], f = floor(now / 90), grow = out(ramp(u, .1, .9));
          if (grow < .15) return;
          const tip = [h[0] - c * 52 * grow, h[1] - s * 30 * grow - 38 * grow], mx = (h[0] + tip[0]) / 2, my = (h[1] + tip[1]) / 2, w = 15 * grow, nx = -(tip[1] - h[1]), ny = tip[0] - h[0], L = hypot(nx, ny) || 1;
          body(g, [], Array.from({ length: 1 + floor(3 * u) }, (_, i) => { const k = .2 + .8 * rnd(i + 3), from = [h[0] + (tip[0] - h[0]) * k, h[1] + (tip[1] - h[1]) * k], a = rnd(i * 7 + f * 3) * TAU, r = (14 + 34 * rnd(i + f)) * grow; return fork(from, [from[0] + cos(a) * r, from[1] + sin(a) * r], 5 + 3 * u, i * 13 + f); }).flat());
          layered(g, [...edge(h, [mx + nx / L * w, my + ny / L * w], tip, 8, 5 * grow, f), ...edge(tip, [mx - nx / L * w, my - ny / L * w], h, 8, 5 * grow, f + 40).slice(1, -1)], mx, my);
          for (let i = 0; i < 16; i++) { const k = (rnd(i + 60) + e.t * 1.4) % 1, m = rnd(i + 61); ember(g, h[0] + (tip[0] - h[0]) * m + (rnd(i + 62) - .5) * 22, h[1] + (tip[1] - h[1]) * m - 30 * k, 6 * grow, k); }
          blade(g, h[0], h[1], h[0] + (tip[0] - h[0]) * .8, h[1] + (tip[1] - h[1]) * .8, 3 + 2 * u, H.white, null, null);
        },
      },
      // the verdict: one slender crescent, alive with its own lightning; where it dies, that lightning hangs in the air
      ace1: {
        dim(e) { return .66 * (1 - ramp(e.t, e.far + .55, e.far + 1.05)); },
        flash(e) { return .22 * (1 - ramp(e.t, 0, .07)); },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .22), tilt = (c < 0 ? -1 : 1) * .55, f = floor(now / 70);
          tint(g, e, '#3a0008', .6 * (1 - ramp(e.t, .14, .46)));
          const R = (70 + 66 * out(ramp(e.t, 0, .14))) * (1 + die * .12), ct = cos(tilt), st = sin(tilt), turn = (u, v) => { const px = c * u - s * v, py = s * u + c * v; return [x + px * ct - py * st, hy + px * st + py * ct]; };
          const arc = (b, back) => turn(cos(b) * R * .5 - back * cos(b / 1.45 * PI / 2), sin(b) * R), span = Array.from({ length: 29 }, (_, i) => (i / 28 * 2 - 1) * 1.45);
          if (die < 1) {
            const thin = 1 - die, moon = (wide, in0 = 0) => [...span.map((b) => arc(b, in0)), ...span.slice().reverse().map((b) => arc(b, in0 + wide))];
            // lightning tearing off its back and its two points
            const bolts = [];
            for (let i = 0; i < 6; i++) { const b = (i / 5 * 2 - 1) * 1.1, from = arc(b, 14 * thin), far = (34 + 70 * rnd(i * 5 + f * 3)) * thin, to = turn(cos(b) * R * .5 - far * (1 + .3 * rnd(i + f)), sin(b) * R + sin(b) * far * .7 + (rnd(i + f * 7) - .5) * 34); bolts.push(...fork(from, to, (i % 3 === 1 ? 12 : 8) * thin, i * 31 + f * 11)); }
            for (const side of [-1, 1]) bolts.push(...fork(arc(side * 1.36, 4), turn(cos(1.45) * R * .5 - 74 * thin, side * R * 1.3), 9 * thin, f * 13 + side));
            const was = g.globalAlpha; g.globalAlpha = was * (1 - die * die);
            body(g, [{ red: moon(26 * thin), ink: moon(15 * thin, 5 * thin) }], bolts);
            stroke(g, span.slice(2, 27).map((b) => arc(b, 2)), 3, H.white);
            g.globalAlpha = was;
          }
          // embers shed all along the way the cut has flown: they drift back, rise and go out
          for (let i = 0; i < 56; i++) {
            const along = e.d * rnd(i + 700), age = e.t - along / M.speed; if (age < 0) continue;
            const k = age / (.35 + .5 * rnd(i + 701)), off = (rnd(i + 702) - .5) * 2, slide = 1 - (1 - min(1, k)) ** 2;
            ember(g, e.x + c * (along - 26 * slide) - s * off * (30 + 100 * (1 - abs(off) * .4)) * (.6 + .5 * slide), y + s * (along - 26 * slide) + c * off * (30 + 100 * (1 - abs(off) * .4)) * (.6 + .5 * slide) - 26 * slide, i % 7 ? 4 : 8, k);
          }
          // what stays: a single great fork of black lightning in the shape of the cut, still, eaten away from both ends
          const q = e.t - e.far - .08; if (q < 0) return;
          const gnaw = floor(ramp(q, .38, .82) * 7), path = Array.from({ length: 15 }, (_, i) => arc((i / 14 * 2 - 1) * 1.4, i % 2 ? 22 : -4)), hang = [];
          for (let i = gnaw; i < 14 - gnaw; i++) hang.push({ P: [path[i], path[i + 1]], w: 16 * sin(PI * (i + .5) / 14) + 3 });
          for (let i = 2 + gnaw; i < 13 - gnaw; i += 4) { const b = (i / 14 * 2 - 1) * 1.4, r = 22 + 40 * rnd(i + 970), side = i % 4 === 1 ? 1 : -1; hang.push(...fork(path[i], turn(cos(b) * R * .5 + side * r, sin(b) * R + (rnd(i + 971) - .5) * 50), 7, i * 23)); }
          if (hang.length) body(g, [], hang);
        },
      },
      // silence: the light drains and a single spear of Haki stands up from the raised blade
      ace2charge: {
        dim: (e) => .82 * ramp(e.t, 0, ACE.ace2.wu * .45),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace2.wu), x = q.x + cos(q.face) * 2, y = q.y - HIP - 14, h = 150 * out(ramp(u, .3, .95)); if (h < 8) return;
          const w = 9 + 11 * ramp(u, .5, 1), tip = [x, y - h];
          body(g, [], Array.from({ length: floor(4 * ramp(u, .55, 1)) }, (_, i) => { const k = .15 + .75 * rnd(i + 41), side = i % 2 ? 1 : -1, from = [x, y - h * k], f = floor(now / 110), r = 24 + 40 * rnd(i * 3 + f); return fork(from, [x + side * r, from[1] - 30 * rnd(i + f) + 8], 6, i * 17 + f); }).flat());
          // embers that rose with it and then stopped dead: nothing moves in the silence
          for (let i = 0; i < 26; i++) { if (u < .15 + .55 * rnd(i + 80)) continue; ember(g, x + (rnd(i + 81) - .5) * 190, y + 34 - rnd(i + 82) * 150, i % 4 ? 5 : 8, i % 3 ? .4 : .1); }
          layered(g, [...edge([x, y + 8], [x + w * 2, y - h * .3], tip, 8, 5, 11), ...edge(tip, [x - w * 2, y - h * .3], [x, y + 8], 8, 5, 31).slice(1, -1)], x, y - h * .35);
          blade(g, x, y + 4, x, y - h * .82, 4, H.white, null, null);
        },
      },
      // nothing touches them: the floor cracks, the Haki bursts up out of the spot itself and runs out in one ring
      ace2: {
        dim(e) { return .84 * (1 - ramp(e.t, 1.05, 1.5)); },
        flash(e) { const d = e.t - ACE.ace2.press; return d >= 0 ? .2 * (1 - ramp(d, 0, .09)) : 0; },
        // the floor under it: one disc with a torn edge, that opens into one ring and runs outwards
        ground(g, e) {
          const M = ACE.ace2, d = e.t - M.press; if (d < 0) return;
          const R = M.radius * 1.25 * out(ramp(d, 0, .14)) + 240 * out(ramp(d, .16, .85)), thick = 34 * (1 - ramp(d, .3, .85)), open = ramp(d, .24, .42);
          if (thick < 2) return;
          if (open <= 0) poly(g, Array.from({ length: 40 }, (_, i) => { const a = i * TAU / 40, k = i % 2 ? 1 : 1.2; return [e.x + cos(a) * R * k, e.y + sin(a) * R * .5 * k]; }), H.ink, H.red);
        },
        over(g, e, now) {
          const M = ACE.ace2, x = e.x, y = e.y, d = e.t - M.press, f = floor(now / 70);
          tint(g, e, '#2a0006', .42 * ramp(d, 0, .05) * (1 - ramp(d, .15, .5)));
          // embers: drawn in before it breaks, thrown out after, then left rising
          if (d < 0) for (let i = 0; i < 24; i++) { const k = ramp(e.t, 0, M.press), a = i * TAU / 24 + rnd(i) * .2, R = (150 + 60 * rnd(i + 90)) * (1 - k * k) + 14; ember(g, x + cos(a) * R, y + sin(a) * R * .5, 7, .3); }
          else for (let i = 0; i < 80; i++) { const k = d / (.5 + .7 * rnd(i + 91)), a = i * TAU / 80 + rnd(i + 92) * .3, far = (70 + 200 * rnd(i + 93)) * out(ramp(d, 0, .35)), up = (30 + 120 * rnd(i + 94)) * out(min(1, k)); ember(g, x + cos(a) * far, y + sin(a) * far * .5 - up, i % 7 ? 4 : 8, k); }
          if (d < 0) {
            // the weight gathering on the spot: a small black heart with lightning crawling out of it over the floor
            const k = ramp(e.t, 0, M.press), r = 10 + 22 * k;
            body(g, [{ red: Array.from({ length: 20 }, (_, i) => { const a = i * TAU / 20, m = i % 2 ? .7 : 1.25; return [x + cos(a) * r * m, y + sin(a) * r * .5 * m]; }), ink: Array.from({ length: 16 }, (_, i) => [x + cos(i * TAU / 16) * r * .6, y + sin(i * TAU / 16) * r * .3]) }],
              Array.from({ length: 6 }, (_, i) => { const a = i * TAU / 6 + rnd(i + f) * .4, far = (50 + 70 * rnd(i + 1)) * k; return fork([x, y], [x + cos(a) * far, y + sin(a) * far * .5], 8, i * 19 + f * 5); }).flat());
            return;
          }
          const grow = out(ramp(d, 0, .13)), sink = ramp(d, .24, .68), live = 1 - ramp(d, .34, .64);
          if (d > .85) return;
          const R = M.radius * grow * (1 + .15 * sink) * (1 - ramp(d, .4, .8) * .7), h = M.radius * 1.05 * grow * (1 - sink);
          // its crown is torn into tongues that leap
          const dome = (k, kh) => Array.from({ length: 41 }, (_, i) => { const a = i * TAU / 40, v = sin(a), m = v < -.05 ? (i % 2 ? .86 : 1.1 + .42 * rnd(i * 3 + f * 17) * (1 - sink)) : 1; return [x + cos(a) * R * k * m, y + v * (v > 0 ? R * .3 : h * m) * kh]; }), core = 1 - ramp(d, .05, .36);
          // lightning all round it, the tallest straight up
          const bolts = [];
          for (let i = 0; i < 9; i++) {
            const up = i < 5, a = up ? -PI * (.1 + .8 * i / 4) : PI * [.02, .3, .7, .98][i - 5], far = ((up ? 150 : 180) + 100 * rnd(i * 5 + f)) * out(ramp(d, 0, .14)) * (1 - sink * .35);
            bolts.push(...fork([x + cos(a) * R * .5, y + sin(a) * (up ? h * .5 : R * .15)], [x + cos(a) * far, y + sin(a) * far * (up ? .95 : .42)], (i % 2 ? 11 : 17) * max(0, live), i * 29 + f * 7));
          }
          const parts = R > 12 && sink < 1 ? [{ red: dome(1, 1), ink: dome(.72, .76), white: core > .05 ? dome(.36 * core, .46 * core) : null }] : [];
          body(g, parts, bolts);
          // the ring as it runs: one clean band
          const ringR = M.radius * 1.25 + 240 * out(ramp(d, .16, .85)), w = 8 * (1 - ramp(d, .4, .82));
          const run = e.t >= 0 ? ramp(d, .24, .42) : 0;
          if (run > 0 && w > 1) for (const [col, t] of [[H.red, w * 2.6], [H.ink, w * 1.1]]) for (const half of [0, PI]) stroke(g, SWORDS.pix.arc(x, y, ringR, ringR * .5, 0, half, half + PI), t, col);
        },
      },
    },
  });
})();
