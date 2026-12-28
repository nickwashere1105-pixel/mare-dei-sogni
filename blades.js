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
          const tip = [h[0] - c * 52 * grow, h[1] - s * 30 * grow - 38 * grow], mx = (h[0] + tip[0]) / 2, my = (h[1] + tip[1]) / 2, w = 26 * grow, nx = -(tip[1] - h[1]), ny = tip[0] - h[0], L = hypot(nx, ny) || 1;
          layered(g, [...edge(h, [mx + nx / L * w, my + ny / L * w], tip, 8, 9 * grow, f), ...edge(tip, [mx - nx / L * w, my - ny / L * w], h, 8, 9 * grow, f + 40).slice(1, -1)], mx, my);
          blade(g, h[0], h[1], h[0] + (tip[0] - h[0]) * .8, h[1] + (tip[1] - h[1]) * .8, 3 + 2 * u, H.white, null, null);
        },
      },
      // the verdict: one shape, a great slanted crescent that pours back to where the cut began; then the one dark seam it left
      ace1: {
        dim(e) { return .66 * (1 - ramp(e.t, e.far + .5, e.far + 1)); },
        flash(e) { return .3 * (1 - ramp(e.t, 0, .07)); },
        // the seam: a single line of black lightning along the whole cut, taken back from its start
        ground(g, e) {
          const c = cos(e.a), s = sin(e.a), y = e.y - HIP, len = min(e.d, ACE.ace1.speed * e.t) + 40, from = out(ramp(e.t, e.far + .5, e.dur - .05)) * len; if (len - from < 24) return;
          const n = max(3, floor(len / 34)), mid = [], A = [], B = [];
          for (let i = 0; i <= n; i++) { const d = len * i / n - 40, k = i && i < n ? (i % 2 ? 1 : -1) * (9 + 9 * rnd(i + 970)) : 0; if (d + 40 >= from) mid.push([e.x + c * d - s * k, y + s * d + c * k]); }
          if (mid.length < 2) return;
          mid.forEach(([x, py], i) => { const h = 9 * sin(PI * (i + .5) / mid.length); A.push([x - s * h, py + c * h]); B.push([x + s * h, py - c * h]); });
          poly(g, [...A, ...B.reverse()], H.ink, H.red);
        },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .3), tilt = (c < 0 ? -1 : 1) * .55;
          tint(g, e, '#3a0008', .6 * (1 - ramp(e.t, .14, .46)));
          if (die >= 1) return;
          const R = (62 + 62 * out(ramp(e.t, 0, .14))) * (1 + die * .2), ct = cos(tilt), st = sin(tilt), turn = (u, v) => { const px = c * u - s * v, py = s * u + c * v; return [x + px * ct - py * st, hy + px * st + py * ct]; };
          const front = Array.from({ length: 25 }, (_, i) => { const b = (i / 24 * 2 - 1) * 1.45; return turn(cos(b) * R * .62, sin(b) * R); });
          const len = min(gone + 70, 270) * (1 - die * .8), tail = [x - c * len, hy - s * len], f = floor(now / 90), in1 = turn(R * .5, R * .3), in2 = turn(R * .5, -R * .3);
          const shape = [...front, ...edge(front[24], in1, tail, 10, 13, f).slice(1), ...edge(tail, in2, front[0], 10, 13, f + 20).slice(1, -1)], heart = turn(R * .56, 0), was = g.globalAlpha;
          g.globalAlpha = was * (1 - die);
          layered(g, shape, heart[0], heart[1]);
          // the edge of the blade inside it, white
          stroke(g, front.slice(3, 22).map(([px, py]) => [px - c * 3, py - s * 3]), 5, H.white);
          g.globalAlpha = was;
        },
      },
      // silence: the light drains and a single spear of Haki stands up from the raised blade
      ace2charge: {
        dim: (e) => .82 * ramp(e.t, 0, ACE.ace2.wu * .45),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace2.wu), x = q.x + cos(q.face) * 2, y = q.y - HIP - 14, h = 150 * out(ramp(u, .3, .95)); if (h < 8) return;
          const w = 9 + 11 * ramp(u, .5, 1), tip = [x, y - h];
          layered(g, [...edge([x, y + 8], [x + w * 2, y - h * .3], tip, 8, 5, 11), ...edge(tip, [x - w * 2, y - h * .3], [x, y + 8], 8, 5, 31).slice(1, -1)], x, y - h * .35);
          blade(g, x, y + 4, x, y - h * .82, 4, H.white, null, null);
        },
      },
      // one body from first to last: a column falls, swells into a dome where it lands, and sinks into the wave that leaves it
      ace2: {
        dim(e) { return .84 * (1 - ramp(e.t, 1.05, 1.5)); },
        flash(e) { const d = e.t - ACE.ace2.press; return d >= 0 ? .14 * (1 - ramp(d, 0, .09)) : 0; },
        // the floor under it: one disc with a torn edge, that opens into one ring and runs outwards
        ground(g, e) {
          const M = ACE.ace2, d = e.t - M.press; if (d < 0) return;
          const R = M.radius * 1.25 * out(ramp(d, 0, .14)) + 240 * out(ramp(d, .16, .85)), thick = 34 * (1 - ramp(d, .3, .85)), open = ramp(d, .24, .42);
          if (thick < 2) return;
          if (open <= 0) return poly(g, Array.from({ length: 40 }, (_, i) => { const a = i * TAU / 40, k = i % 2 ? 1 : 1.2; return [e.x + cos(a) * R * k, e.y + sin(a) * R * .5 * k]; }), H.ink, H.red);
          for (const [dr, w, col] of [[0, thick, H.red], [-thick * .2, thick * .4, H.ink]]) for (const half of [0, PI]) stroke(g, SWORDS.pix.arc(e.x, e.y, R + dr, (R + dr) * .5, 0, half, half + PI), w, col);
        },
        over(g, e, now) {
          const M = ACE.ace2, x = e.x, d = e.t - M.press, fall = ramp(e.t, 0, M.press), y = e.y;
          tint(g, e, '#2a0006', .42 * ramp(d, 0, .05) * (1 - ramp(d, .15, .5)));
          const grow = out(ramp(d, 0, .13)), sink = ramp(d, .18, .55), slim = 1 - ramp(d, .22, .68); if (slim <= .03 && sink >= 1) return;
          // its outline: how wide it is at every height
          const low = y - 330 * (1 - fall * fall), neck = max(3, 30 * (.35 + .65 * fall) * slim), R = max(neck, M.radius * grow * (1 + sink * .2)), dh = M.radius * .85 * grow * (1 - sink), top = y - 470;
          const side = [[neck * .5, top]];
          for (let i = 0; i <= 14; i++) { const k = 1 - i / 14, w = neck + (R - neck) * sqrt(max(0, 1 - k * k)); side.push([w, low - dh * k - (i ? 0 : 6)]); }
          const base = Array.from({ length: 13 }, (_, i) => { const a = i * PI / 12; return [x + cos(a) * R, low + sin(a) * R * max(.3 * grow, 1.8 * (1 - grow))]; });
          const shape = [...side.map(([w, py]) => [x + w, py]), ...base.slice(1, -1), ...side.slice().reverse().map(([w, py]) => [x - w, py])];
          poly(g, shape, H.red, H.ink);
          poly(g, shape.map(([px, py]) => [x + (px - x) * .68, low + (py - low) * .82]), H.ink, null);
          const core = (1 - ramp(d, .06, .4));
          if (core > .05) poly(g, shape.map(([px, py]) => [x + (px - x) * .34 * core, low + (py - low) * (d < 0 ? .96 : .5 * core + .1)]), H.white, null);
        },
      },
    },
  });
})();
