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
  // several shapes as ONE body: all the dark rims first, then each colour over all of them, so no line shows where they meet
  function body(g, parts) {
    for (const p of parts) if (p.red) poly(g, p.red, H.red, H.ink);
    for (const p of parts) if (p.red) poly(g, p.red, H.red, null);
    for (const p of parts) if (p.ink) poly(g, p.ink, H.ink, null);
    for (const p of parts) if (p.white) poly(g, p.white, H.white, null);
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
          layered(g, [...edge(h, [mx + nx / L * w, my + ny / L * w], tip, 8, 5 * grow, f), ...edge(tip, [mx - nx / L * w, my - ny / L * w], h, 8, 5 * grow, f + 40).slice(1, -1)], mx, my);
          blade(g, h[0], h[1], h[0] + (tip[0] - h[0]) * .8, h[1] + (tip[1] - h[1]) * .8, 3 + 2 * u, H.white, null, null);
        },
      },
      // the verdict: one slender crescent, held to the blade by one fine thread; then the thin seam it leaves
      ace1: {
        dim(e) { return .66 * (1 - ramp(e.t, e.far + .5, e.far + 1)); },
        flash(e) { return .22 * (1 - ramp(e.t, 0, .07)); },
        ground(g, e) {
          const c = cos(e.a), s = sin(e.a), len = min(e.d, ACE.ace1.speed * e.t) + 40, from = out(ramp(e.t, e.far + .45, e.dur - .05)) * len; if (len - from < 24) return;
          const at = (d) => [e.x + c * (d - 40), e.y - HIP + s * (d - 40)], a = at(from), b = at(len);
          poly(g, ribbon(a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], b, (t) => 7 * sin(PI * t)), H.ink, H.red);
        },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .3), tilt = (c < 0 ? -1 : 1) * .55;
          tint(g, e, '#3a0008', .6 * (1 - ramp(e.t, .14, .46)));
          if (die >= 1) return;
          const R = (70 + 66 * out(ramp(e.t, 0, .14))) * (1 + die * .18), thin = 1 - die, ct = cos(tilt), st = sin(tilt), turn = (u, v) => { const px = c * u - s * v, py = s * u + c * v; return [x + px * ct - py * st, hy + px * st + py * ct]; };
          // the crescent: a long curve, fat only at its middle, needle-fine at both ends
          const arc = (b, back) => turn(cos(b) * R * .5 - back * cos(b / 1.45 * PI / 2), sin(b) * R), span = Array.from({ length: 29 }, (_, i) => (i / 28 * 2 - 1) * 1.45), moon = (wide, in0 = 0) => [...span.map((b) => arc(b, in0)), ...span.slice().reverse().map((b) => arc(b, in0 + wide))];
          // the thread: from the blade that cut to the back of the crescent
          const q = e.q, sword = [q.x + cos(e.a) * 18, q.y - HIP + sin(e.a) * 10], back = arc(0, 16 * thin), mid = [(sword[0] + back[0]) / 2 - s * 10, (sword[1] + back[1]) / 2 + c * 10];
          const was = g.globalAlpha; g.globalAlpha = was * (1 - die * die);
          body(g, [{ red: ribbon(sword, mid, back, (t) => (1 + 9 * t * t) * thin), ink: ribbon(sword, mid, back, (t) => 4 * t * t * thin) }, { red: moon(24 * thin), ink: moon(14 * thin, 5 * thin) }]);
          // the keen edge, one fine white line along the front
          stroke(g, span.slice(2, 27).map((b) => arc(b, 2)), 3, H.white);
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
      // one body from first to last: the Haki leaves the blade, arcs over and breaks where it lands, still held to the sword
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
          const M = ACE.ace2, x = e.x, y = e.y, d = e.t - M.press, q = e.q, c = cos(e.a), s = sin(e.a);
          tint(g, e, '#2a0006', .42 * ramp(d, 0, .05) * (1 - ramp(d, .15, .5)));
          const grow = out(ramp(d, 0, .13)), sink = ramp(d, .2, .6), slim = 1 - ramp(d, .24, .56); if (slim <= .03 && sink >= 1) return;
          // the stream: from the point of the brought-down blade, up and over, onto the spot
          const sword = [q.x + c * 22, q.y - HIP + 9 + s * 12], land = [x, y - 6], over = [(sword[0] + x) / 2, min(sword[1], y) - 40 - hypot(x - sword[0], y - sword[1]) * .65], head = d < 0 ? out(ramp(e.t, 0, M.press)) : 1;
          const stream = (k, root, neck) => ribbon(sword, over, land, (t) => (root + (neck - root) * t * t) * k * slim, head), parts = [];
          if (slim > .03) parts.push({ red: stream(1, 9, 48), ink: stream(.64, 9, 48), white: d < .22 ? stream(.2 * (1 - ramp(d, .1, .34)), 12, 48) : null });
          // the dome it swells into, sitting on the floor
          if (d >= 0 && sink < 1) {
            const f = floor((d < 0 ? 0 : d) / .07), R = M.radius * grow * (1 + .15 * sink) * (1 - ramp(d, .34, .6) * .8), h = M.radius * .86 * grow * (1 - sink),
              // its crown is torn into tongues that leap: the lightning is the dome's own outline
              dome = (k, kh) => Array.from({ length: 41 }, (_, i) => { const a = i * TAU / 40, v = sin(a), m = v < -.05 ? (i % 2 ? .86 : 1.1 + .4 * rnd(i * 3 + f * 17) * (1 - sink)) : 1; return [x + cos(a) * R * k * m, y + v * (v > 0 ? R * .3 : h * m) * kh]; }), core = 1 - ramp(d, .05, .36);
            parts.push({ red: dome(1, 1), ink: dome(.72, .76), white: core > .05 ? dome(.34 * core, .42 * core) : null });
          }
          body(g, parts);
        },
      },
    },
  });
})();
