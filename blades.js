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
  function bolt(g, x0, y0, x1, y1, seed, w, jag = .2) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 6 || w < .8) return; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, n = max(3, min(9, round(L / 26))), P = [[x0, y0]];
    for (let i = 1; i < n; i++) { const k = (rnd(seed + i * 7.3) - .5) * L * jag * sin(PI * i / n) * 1.6; P.push([x0 + (x1 - x0) * i / n + nx * k, y0 + (y1 - y0) * i / n + ny * k]); }
    P.push([x1, y1]); stroke(g, P, w * 1.4 + 4, H.red); stroke(g, P, w * 1.4, H.ink); if (w >= 6) stroke(g, P, 2, H.white);
    // a fork off the middle
    if (w >= 4) { const [mx, my] = P[floor(n / 2)], side = rnd(seed + 3) < .5 ? -1 : 1, l = L * .28; stroke(g, [[mx, my], [mx + (x1 - x0) / L * l * .5 + nx * side * l * .4, my + (y1 - y0) / L * l * .5 + ny * side * l * .4], [mx + (x1 - x0) / L * l + nx * side * l * .9, my + (y1 - y0) / L * l + ny * side * l * .9]], 2, H.red); }
  }
  // stones that lift off the ground while the will gathers
  function rising(g, x, y, t, u, seed, n, wide) {
    for (let i = 0; i < n; i++) { const k = (rnd(seed + i) + t * (.7 + rnd(seed + i + 2) * .6)) % 1, px = x + (rnd(seed + i + 4) - .5) * wide, py = y + (rnd(seed + i + 5) - .5) * wide * .35 - k * 60 * u, z = (2 + 4 * rnd(seed + i + 6)) * (1 - k); if (z > 1) poly(g, [[px - z, py], [px, py - z * 1.4], [px + z, py - z * .2], [px + z * .2, py + z]], i % 2 ? '#8a7458' : '#c8b088', H.ink); }
  }

  // a crescent thrown on a slant: the diagonal of the cut stays in it
  function slant(g, x, y, a, r, thick, col, rim, tilt) {
    const n = 18, A = [], B = [], c = cos(a), s = sin(a), ct = cos(tilt), st = sin(tilt), turn = (u, v) => { const px = c * u - s * v, py = s * u + c * v; return [x + px * ct - py * st, y + px * st + py * ct]; };
    for (let i = 0; i <= n; i++) { const b = (i / n * 2 - 1) * 1.45, u = cos(b) * r * .6, v = sin(b) * r, k = cos(b / 1.45 * PI / 2); A.push(turn(u, v)); B.push(turn(u - thick * k, v)); }
    poly(g, [...A, ...B.reverse()], col, rim);
  }
  // a jagged mass of black with a red edge
  function burst(g, x, y, rx, ry, seed, col, rim) { if (rx < 4) return; poly(g, Array.from({ length: 26 }, (_, i) => { const a = i * TAU / 26, k = i % 2 ? .62 + .18 * rnd(seed + i) : .9 + .35 * rnd(seed + i + 40); return [x + cos(a) * rx * k, y + sin(a) * ry * k]; }), col, rim); }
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
    // ---------- the pictures ----------
    draw: {
      ace1charge: {
        dim: (e) => .5 * ramp(e.t, 0, ACE.ace1.wu * .8),
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace1.wu), c = cos(q.face), s = sin(q.face), hx = q.x - c * 6, hy = q.y - HIP - s * 4, f = floor(now / 60);
          // black lightning crawling out along the steel, a little further each moment
          const len = 34 * ramp(u, .1, .8), tx = hx - c * len * .85, ty = hy - s * len * .5 - len * .55;
          if (len > 6) { bolt(g, hx, hy, tx, ty, f, 2 + 3 * u, .4); bolt(g, hx, hy - 3, tx + 4, ty + 4, f + 31, 2, .55); }
          for (let i = 0; i < 2 + floor(7 * u); i++) { const k = (rnd(i + 5) + e.t * .9) % 1, px = hx + (tx - hx) * k, py = hy + (ty - hy) * k, b = rnd(i + f * 3) * TAU, R = 8 + 26 * u * rnd(i + f * 3 + 1); bolt(g, px, py, px + cos(b) * R, py + sin(b) * R * .8, i * 11 + f, i < 2 ? 3 : 2, .5); }
          rising(g, q.x, q.y, e.t, u, 920, 10, 80);
          if (u > .82) star(g, tx, ty, 6 + 18 * ramp(u, .82, 1), H.white, .5, H.red);
        },
      },
      ace1: {
        dim(e) { return .6 * (1 - ramp(e.t, e.far + .5, e.far + 1)); },
        flash(e) { return .45 * (1 - ramp(e.t, 0, .08)); },
        ground(g, e) {
          const c = cos(e.a), s = sin(e.a), gone = min(e.d, ACE.ace1.speed * e.t), fade = 1 - ramp(e.t, e.far + .55, e.dur); if (gone < 8) return;
          blade(g, e.x - c * 40, e.y - s * 40, e.x + c * (gone + 24), e.y + s * (gone + 24), 22 * fade, H.ink, H.red, null);
          if (e.t < .3) { ring(g, e.x - c * 34, e.y, 14 + 90 * out(ramp(e.t, 0, .3)), 8 * (1 - ramp(e.t, .06, .3)), H.white, e.t * 5); }
        },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .24), tilt = (c < 0 ? -1 : 1) * .55, f = floor(now / 45);
          // the whole view goes dark red for a moment
          tint(g, e, '#3a0008', .62 * (1 - ramp(e.t, .12, .42)));
          if (die < .7) {
            const R = (62 + 58 * out(ramp(e.t, 0, .14))) * (1 + die * .3), thin = 1 - die;
            // the step itself
            if (e.t < .16) blade(g, e.x - c * 120, y - s * 120, e.x - c * 6, y - s * 6, 20 * (1 - e.t / .16), H.red, H.ink, H.white);
            for (let i = 0; i < 9; i++) { const off = (rnd(i + 950) - .5) * R * 1.5, len = min(gone + 40, 150) * (.4 + .6 * rnd(i + f + 951)) * thin, px = x - s * off - c * abs(off) * .5, py = hy + c * off - s * abs(off) * .5; blade(g, px - c * len, py - s * len, px, py, (4 + 9 * rnd(i + 952)) * thin, i % 3 ? H.deep : H.red, i % 3 ? H.ink : null, null); }
            slant(g, x + c * 8, hy + s * 8, e.a, R * 1.12, 52 * thin, H.ink, H.red, tilt);
            slant(g, x + c * 10, hy + s * 10, e.a, R * 1.08, 28 * thin, H.red, null, tilt);
            slant(g, x + c * 12, hy + s * 12, e.a, R, 7 * thin, H.white, null, tilt);
            for (let i = 0; i < 5; i++) { const b = (rnd(i + f * 5) - .5) * 2.6, px = x + c * cos(b) * R * .6 - s * sin(b) * R, py = hy + s * cos(b) * R * .6 + c * sin(b) * R; bolt(g, px - c * 46, py - s * 46 + (rnd(i + f) - .5) * 30, px, py, i * 9 + f, 3 * thin, .4); }
          }
          // lightning left hanging in the air, still, then it is gone
          const q = e.t - e.far * .7;
          if (q >= 0) for (let i = 0; i < 13; i++) {
            const end = .55 + .42 * rnd(i + 970); if (q > end || (q > end - .14 && floor(now / 40) % 2)) continue;
            const k = rnd(i + 971) * .25 + i / 13, px = e.x + c * e.d * k - s * (rnd(i + 972) - .5) * 70, py = y + s * e.d * k + c * (rnd(i + 972) - .5) * 50 - 30 * (rnd(i + 973) - .5), b = e.a + (i % 2 ? 1 : -1) * (.5 + rnd(i + 974)), l = 22 + 44 * rnd(i + 975);
            bolt(g, px - cos(b) * l / 2, py - sin(b) * l / 2, px + cos(b) * l / 2, py + sin(b) * l / 2, i * 23 + 7, i % 4 ? 3 : 5, .45);
          }
          if (e.t > e.far && e.t < e.far + .35) { const k = e.t - e.far; shards(g, x, hy, k, 14, 980, 230, .35, H.red, H.ink); }
        },
      },
      // silence: the light drains and everything that was drifting stands still in the air
      ace2charge: {
        dim: (e) => .8 * ramp(e.t, 0, ACE.ace2.wu * .45),
        over(g, e) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace2.wu), x = q.x + cos(q.face) * 2, y = q.y - HIP - 22;
          for (let i = 0; i < 46; i++) { if (rnd(i + 1010) > u * 1.6) continue; const px = q.x + (rnd(i + 1011) - .5) * 340, py = q.y + (rnd(i + 1012) - .7) * 190, z = i % 5 ? 2 : 4; poly(g, [[px - z, py], [px, py - z], [px + z, py], [px, py + z]], i % 3 ? '#c8b0a8' : H.red, H.ink); }
          if (u > .35) { const h = 90 * out(ramp(u, .35, .8)); blade(g, x, y + 10, x, y - h, 6 + 3 * ramp(u, .6, 1), H.ink, H.red, null); }
          if (u > .75) star(g, x, y - 4, 6 + 16 * ramp(u, .75, 1), H.white, 0, H.red);
        },
      },
      // the weight of it lands on one spot, then breaks open, then runs out across the floor
      ace2: {
        dim(e) { return .82 * (1 - ramp(e.t, 1.05, 1.5)); },
        flash(e) { const d = e.t - ACE.ace2.press; return d >= 0 ? .16 * (1 - ramp(d, 0, .1)) : 0; },
        ground(g, e) {
          const M = ACE.ace2, k = out(ramp(e.t, 0, M.press)), d = e.t - M.press, fade = 1 - ramp(e.t, 1.1, e.dur);
          // the floor dents before anything is seen to hit it
          poly(g, Array.from({ length: 20 }, (_, i) => [e.x + cos(i * TAU / 20) * M.radius * k * fade, e.y + sin(i * TAU / 20) * M.radius * .5 * k * fade]), H.ink, H.deep);
          if (d < 0) return;
          for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + rnd(i + 1100) * .35, R = (90 + 90 * rnd(i + 1101)) * out(ramp(d, 0, .14)), mx = e.x + cos(a) * R * .55, my = e.y + sin(a) * R * .28; blade(g, e.x, e.y, mx, my, 15 * fade, H.ink, H.red, null); blade(g, mx - cos(a) * 8, my - sin(a) * 4, e.x + cos(a + .14) * R, e.y + sin(a + .14) * R * .5, 9 * fade, H.ink, H.red, null); }
        },
        over(g, e, now) {
          const M = ACE.ace2, x = e.x, y = e.y - HIP, d = e.t - M.press, f = floor(now / 45);
          tint(g, e, '#2a0006', .4 * ramp(d, 0, .05) * (1 - ramp(d, .15, .5)));
          if (d < 0) {
            // nothing touches them: the air comes down on the spot
            const k = ramp(e.t, 0, M.press);
            for (let i = 0; i < 16; i++) { const px = x + (rnd(i + 1110) - .5) * M.radius * 2, h = 120 + 120 * rnd(i + 1111), top = e.y - 300 + 250 * k; blade(g, px, top - h * (1 - k), px, top + h * k * .4, 2 + 3 * rnd(i), i % 4 ? H.deep : H.red, null, null); }
            for (const j of [0, 1]) ring(g, x, e.y, (M.radius * 2.2 - j * 50) * (1 - k) + 20, 3 + 3 * k, j ? H.red : H.white, -e.t * 4);
            return;
          }
          // the pressure wave, round, along the floor
          for (const [born, w, col] of [[.08, 13, H.red], [.16, 6, H.white], [.34, 7, H.deep]]) { const age = d - born; if (age < 0 || age > .75) continue; const R = 40 + 260 * out(ramp(age, 0, .75)); stroke(g, SWORDS.pix.arc(e.x, e.y, R, R * .5, 0, 0, PI), w * (1 - ramp(age, .25, .75)) + 1, col); stroke(g, SWORDS.pix.arc(e.x, e.y, R, R * .5, 0, PI, TAU), w * (1 - ramp(age, .25, .75)) + 1, col); }
          const grow = out(ramp(d, 0, .13)), die = ramp(d, .24, .62);
          if (die < 1) {
            const R = M.radius * 1.15 * grow * (1 + die * .25), h = R * .8 * (1 - die * .6);
            burst(g, x, y, R * (1 - die), h * (1 - die), 1120 + f, H.ink, H.red);
            burst(g, x, y, R * .62 * (1 - die), h * .62 * (1 - die), 1121 + f, H.red, null);
            burst(g, x, y, R * .36 * (1 - ramp(d, .04, .24)), h * .36 * (1 - ramp(d, .04, .24)), 1122 + f, H.white, null);
          }
          for (let i = 0; i < 18; i++) { const born = .08 * rnd(i + 1130), age = d - born; if (age < 0 || age > .5) continue; const out1 = ramp(age, .15, .5), a = i * TAU / 18 + rnd(i + 1131) * .3, far = (140 + 90 * rnd(i + 1132)) * out(ramp(age, 0, .12)); bolt(g, x + cos(a) * far * out1 * .8, y + sin(a) * far * out1 * .5, x + cos(a) * far, y + sin(a) * far * .65, i * 17 + f * 3, (i % 3 ? 4 : 8) * (1 - out1), .28); }
          shards(g, x, y, d, 26, 1140, 320, .7, H.red, H.ink); shards(g, x, y + 12, d - .05, 20, 1150, 240, .65, '#c8b088', H.ink);
          const live = 1 - ramp(d, .7, 1.05);
          if (d > .3 && live > 0) for (let i = 0; i < 9; i++) { const px = x + (rnd(i + f + 1160) - .5) * 200, py = e.y + (rnd(i + f + 1161) - .5) * 90; bolt(g, px, py, px + (rnd(i + f + 1162) - .5) * 40, py - 12 - 36 * rnd(i + 1163), i + f * 9, 3 * live, .4); }
        },
      },
    },
  });
})();
