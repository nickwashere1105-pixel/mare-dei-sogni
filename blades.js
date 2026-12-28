// Mare dei Sogni: the other canon blades (not Zoro's set and not Yoru, which are in swords.js).
// Each one is written here whole: the item, its two moves (F, Y), the body, what strikes and what is seen.
'use strict';
(() => {
  const { sin, cos, round, min, max, floor, hypot, atan2, abs, PI } = Math, TAU = PI * 2;
  const { poly, blade, cut, crescent, star, ring, shards, inward, stroke, ramp, out, rnd, HIP } = SWORDS.pix;
  // how far a lunge or a blast gets: up to the first wall (a lunge also stops at things that stand)
  function split(W, x, y, a, far) { let d = 0; while (d < far) { const n = min(far, d + 6); if (!W.clear(x, y, x + cos(a) * n, y + sin(a) * n)) break; d = n; } return d; }
  function reach(W, x, y, a, far) { let d = 0; while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; } return d; }
  const sword = (id, name, kind, dmg, weight, scale, rarity, desc, f, y) => ({ id, name, cat: 'weapon', base: kind, kind, cls: 'Sword', dmg, speed: 'Fast', stam: 19, weight, scale, rarity, desc, upgrade: 0, skill: { name: f }, skill2: y });

  // ================= Ace, the sword of Gol D. Roger =================
  ITEMS.add([sword('ace', 'Ace', 'cutlass', 158, 4.8, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'One of the 12 Supreme Grade swords. The King of the Pirates swung it, and the air around it still remembers.', 'King\'s Verdict', 'Sovereign\'s Ruin')]);

  // Haki: black lightning with a red edge
  const H = { ink: '#0c0206', deep: '#5a0416', red: '#e8142e', hot: '#ff6a5a', white: '#fff4ee' };
  // one clean zigzag, fat where it starts and sharp where it ends: a single black shape with a red edge
  function zap(g, x0, y0, x1, y1, seed, w, n = 4) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 10 || w < 2) return; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, A = [], B = [], M = [];
    for (let i = 0; i <= n; i++) {
      const k = i && i < n ? (i % 2 ? 1 : -1) * L * (.07 + .07 * rnd(seed + i)) : 0, px = x0 + (x1 - x0) * i / n + nx * k, py = y0 + (y1 - y0) * i / n + ny * k, h = w / 2 * (1 - i / n);
      A.push([px + nx * h, py + ny * h]); B.push([px - nx * h, py - ny * h]); M.push([px, py]);
    }
    poly(g, [...A, ...B.slice(0, n).reverse()], H.ink, H.red); if (w >= 9) stroke(g, M.slice(0, n), 2, H.white);
  }
  // a crescent thrown on a slant: the diagonal of the cut stays in it
  function slant(g, x, y, a, r, thick, col, rim, tilt) {
    const n = 30, A = [], B = [], c = cos(a), s = sin(a), ct = cos(tilt), st = sin(tilt), turn = (u, v) => { const px = c * u - s * v, py = s * u + c * v; return [x + px * ct - py * st, y + px * st + py * ct]; };
    for (let i = 0; i <= n; i++) { const b = (i / n * 2 - 1) * 1.45, u = cos(b) * r * .6, v = sin(b) * r, k = cos(b / 1.45 * PI / 2); A.push(turn(u, v)); B.push(turn(u - thick * k, v)); }
    poly(g, [...A, ...B.reverse()], col, rim);
  }
  // the dome of an explosion: smooth over the top, flat along the floor
  function dome(g, x, y, rx, ry, col, rim) { if (rx < 6 || ry < 4) return; poly(g, Array.from({ length: 33 }, (_, i) => { const a = i * TAU / 32; return [x + cos(a) * rx, y + sin(a) * ry * (sin(a) > 0 ? .45 : 1)]; }), col, rim); }
  // a whole ring on the floor
  function hoop(g, x, y, r, w, col) { if (w < 1.5 || r < 8) return; stroke(g, SWORDS.pix.arc(x, y, r, r * .5, 0, 0, PI), w, col); stroke(g, SWORDS.pix.arc(x, y, r, r * .5, 0, PI, TAU), w, col); }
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
    // ---------- the pictures: few shapes, each one whole and sharp, placed evenly ----------
    draw: {
      // three threads of lightning climb the drawn blade, and one glint at its point
      ace1charge: {
        dim: (e) => .55 * ramp(e.t, 0, ACE.ace1.wu * .8),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace1.wu), c = cos(q.face), s = sin(q.face), hx = q.x - c * 6, hy = q.y - HIP - s * 4, f = floor(now / 90);
          const grow = out(ramp(u, .1, .85)), tx = hx - c * 34 * grow, ty = hy - s * 20 * grow - 24 * grow;
          if (grow > .2) for (let i = 0; i < 3; i++) { const lift = (i - 1) * 13; zap(g, hx, hy, tx - s * lift * grow - c * (i === 1 ? 16 : 0), ty + c * lift * grow - (i === 1 ? 12 : 0), f * 3 + i * 17, 5 + 4 * u, 4); }
          if (u > .8) { const k = ramp(u, .8, 1); star(g, tx, ty, 8 + 20 * k, H.white, .4 + k * .4, H.red); }
        },
      },
      // the step is one white line; the verdict is one great crescent with two echoes of itself behind it
      ace1: {
        dim(e) { return .66 * (1 - ramp(e.t, e.far + .5, e.far + 1)); },
        flash(e) { return .3 * (1 - ramp(e.t, 0, .07)); },
        ground(g, e) {
          const c = cos(e.a), s = sin(e.a), gone = min(e.d, ACE.ace1.speed * e.t), fade = 1 - ramp(e.t, e.far + .55, e.dur); if (gone < 8) return;
          blade(g, e.x - c * 50, e.y - s * 50, e.x + c * (gone + 40), e.y + s * (gone + 40), 14 * fade, H.ink, H.red, null);
          if (e.t < .3) hoop(g, e.x - c * 34, e.y, 14 + 100 * out(ramp(e.t, 0, .3)), 6 * (1 - ramp(e.t, .08, .3)), H.white);
        },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .26), tilt = (c < 0 ? -1 : 1) * .55;
          tint(g, e, '#3a0008', .6 * (1 - ramp(e.t, .14, .46)));
          // the cut of the step, right across the view
          if (e.t < .18) { const w = 1 - ramp(e.t, .05, .18); blade(g, e.x - c * 330 + s * 190, y - s * 330 - c * 190, e.x + c * 330 - s * 190, y + s * 330 + c * 190, 12 * w, H.white, H.red, null); }
          if (die < .75) {
            const R = (64 + 66 * out(ramp(e.t, 0, .14))) * (1 + die * .25), thin = 1 - die / .9;
            // five straight lines of speed, evenly apart
            for (let i = -2; i <= 2; i++) { const off = i * R * .3, len = min(gone + 40, 170 - 26 * abs(i)) * thin, back = R * (.1 + .16 * abs(i)), px = x - s * off - c * back, py = hy + c * off - s * back; blade(g, px - c * len, py - s * len, px, py, (i ? 5 : 9) * thin, i % 2 ? H.ink : H.red, i % 2 ? H.red : null, null); }
            // the echoes, then the blade of Haki itself: red edge, black body, a white line along the front
            for (const [back, size, w] of [[84, .62, 13], [44, .82, 22]]) if (gone > back) slant(g, x - c * back, hy - s * back, e.a, R * size, w * thin, H.deep, H.red, tilt);
            slant(g, x + c * 8, hy + s * 8, e.a, R * 1.14, 48 * thin, H.red, H.ink, tilt);
            slant(g, x + c * 7, hy + s * 7, e.a, R * 1.06, 34 * thin, H.ink, null, tilt);
            slant(g, x + c * 11, hy + s * 11, e.a, R * 1.05, 6 * thin, H.white, null, tilt);
          }
          // what hangs in the air after it: seven strokes of lightning in a row, gone one after another
          const q = e.t - e.far - .14;
          if (q >= 0) for (let i = 0; i < 7; i++) {
            const end = .5 + i * .06; if (q > end || (q > end - .08 && floor(now / 40) % 2)) continue;
            const k = .06 + .15 * i, side = i % 2 ? 1 : -1, px = e.x + c * e.d * k - s * side * 22, py = y + s * e.d * k + c * side * 22, b = e.a + side * 1.05, l = 30 + 9 * (3 - abs(i - 3));
            zap(g, px - cos(b) * l * .6, py - sin(b) * l * .6, px + cos(b) * l, py + sin(b) * l, i * 23 + 7, 8, 4);
          }
          if (e.t > e.far && e.t < e.far + .3) shards(g, x, hy, e.t - e.far, 9, 980, 200, .3, H.red, H.ink);
        },
      },
      // silence: the light drains, sparks stand still in two rings, the blade stands in its own dark
      ace2charge: {
        dim: (e) => .82 * ramp(e.t, 0, ACE.ace2.wu * .45),
        over(g, e) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace2.wu), x = q.x + cos(q.face) * 2, y = q.y - HIP - 22;
          for (const [n, R, from] of [[10, 74, .1], [16, 138, .35]]) for (let i = 0; i < n; i++) { if (u < from + .3 * i / n) continue; const a = i * TAU / n, px = q.x + cos(a) * R, py = q.y - 18 + sin(a) * R * .5, z = i % 2 ? 3 : 5; poly(g, [[px - z * .6, py], [px, py - z], [px + z * .6, py], [px, py + z]], i % 2 ? H.red : H.white, H.ink); }
          if (u > .35) { const h = 120 * out(ramp(u, .35, .8)); blade(g, x, y + 12, x, y - h, 10 + 4 * ramp(u, .6, 1), H.ink, H.red, null); if (u > .6) blade(g, x, y + 4, x, y - h * .8, 3, H.white, null, null); }
          if (u > .75) star(g, x, y - 4, 8 + 20 * ramp(u, .75, 1), H.white, 0, H.red);
        },
      },
      // the weight comes down as a cage of even lines, breaks into one dome and one pillar, and leaves as two rings
      ace2: {
        dim(e) { return .84 * (1 - ramp(e.t, 1.05, 1.5)); },
        flash(e) { const d = e.t - ACE.ace2.press; return d >= 0 ? .14 * (1 - ramp(d, 0, .09)) : 0; },
        ground(g, e) {
          const M = ACE.ace2, k = out(ramp(e.t, 0, M.press)), d = e.t - M.press, fade = 1 - ramp(e.t, 1.1, e.dur);
          dome(g, e.x, e.y, M.radius * k * fade, M.radius * .5 * k * fade, H.ink, H.deep);
          if (d < 0) return;
          for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + .13, R = (i % 2 ? 126 : 184) * out(ramp(d, 0, .14)); blade(g, e.x, e.y, e.x + cos(a) * R, e.y + sin(a) * R * .5, 14 * fade, H.ink, H.red, null); }
        },
        over(g, e, now) {
          const M = ACE.ace2, x = e.x, y = e.y - HIP, d = e.t - M.press, f = floor(now / 90);
          tint(g, e, '#2a0006', .42 * ramp(d, 0, .05) * (1 - ramp(d, .15, .5)));
          if (d < 0) {
            // nothing touches them: the air itself comes down on the spot
            const k = out(ramp(e.t, 0, M.press));
            for (let i = 0; i < 12; i++) { const a = i * TAU / 12, px = x + cos(a) * M.radius, py = e.y + sin(a) * M.radius * .5, low = py - 250 * (1 - k); blade(g, px, low - 150, px, low, 5, H.red, H.ink, null); }
            hoop(g, x, e.y, M.radius * (2.1 - 1.1 * k), 5, H.white); hoop(g, x, e.y, M.radius * (1.6 - .6 * k), 4, H.red);
            return;
          }
          // the pressure wave along the floor
          for (const [born, w] of [[.1, 14], [.3, 8]]) { const age = d - born; if (age < 0 || age > .72) continue; const R = 60 + 250 * out(ramp(age, 0, .72)), t = w * (1 - ramp(age, .2, .72)); hoop(g, x, e.y, R, t + 5, H.red); hoop(g, x, e.y, R - 3, t * .5, born < .2 ? H.white : H.ink); }
          // the pillar: straight up, narrowing until it is gone
          const up = out(ramp(d, 0, .1)), slim = 1 - ramp(d, .2, .72);
          if (slim > .03) { const H0 = 420 * up, w = 46 * slim; for (const [k, col, rim] of [[1, H.red, H.ink], [.66, H.ink, null], [.24, H.white, null]]) poly(g, [[x - w * k, e.y], [x - w * k * .55, e.y - H0 * .55], [x, e.y - H0 * (k === 1 ? 1 : .94)], [x + w * k * .55, e.y - H0 * .55], [x + w * k, e.y]], col, rim); }
          // ten strokes of lightning, long and short by turns
          const gone = ramp(d, .2, .55);
          if (gone < 1) for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + .31, far = (i % 2 ? 130 : 200) * out(ramp(d, 0, .12)), from = 24 + far * gone * .7; zap(g, x + cos(a) * from, y + sin(a) * from * .6, x + cos(a) * far, y + sin(a) * far * .6, i * 17 + f * 3, (i % 2 ? 9 : 14) * (1 - gone), 4); }
          // the dome
          const grow = out(ramp(d, 0, .13)), die = ramp(d, .18, .5), R = M.radius * grow * (1 + die * .25);
          if (die < 1) { dome(g, x, e.y - 6, R * (1 - die * .35), R * .78 * (1 - die), H.ink, H.red); dome(g, x, e.y - 6, R * .72 * (1 - die), R * .56 * (1 - die), H.red, null); dome(g, x, e.y - 6, R * .42 * (1 - ramp(d, .05, .3)), R * .34 * (1 - ramp(d, .05, .3)), H.white, null); }
          shards(g, x, y, d - .02, 12, 1140, 320, .6, H.red, H.ink);
        },
      },
    },
  });
})();
