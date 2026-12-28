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
  ITEMS.add([sword('ace', 'Ace', 'cutlass', 158, 4.8, { str: 'B', dex: 'B', tec: 'A' }, 'legendary', 'One of the 12 Supreme Grade swords. The King of the Pirates swung it, and the air around it still remembers.', 'Kamusari', 'Conqueror\'s Clash')]);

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

  const ACE = {
    // Kamusari, Divine Departure: the sword drawn far back, one swing, and a wall of Haki leaves it
    ace1: { name: 'Kamusari', tone: [50, 260], m: 3.4, wu: .6, act: .1, rec: .58, stam: 42, stag: 95, knock: 210, cd: 12, range: 310, speed: 600, half: 46, ahead: 150 },
    // the clash that split the sky: a lunge, and the whole of the Haki let go on one spot
    ace2: { name: 'Conqueror\'s Clash', tone: [40, 420], m: 4.4, wu: .82, act: .12, rec: .8, stam: 52, stag: 150, knock: 240, cd: 20, dash: 70, radius: 98, reach: 42, ahead: 80 },
  };

  // ---------- what harms, on the owner's machine ----------
  ACE.ace1.tick = (p, mv) => { if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1; SWORDS.fly(p, mv); };
  ACE.ace2.tick = (p, mv, dt, W) => {
    const M = ACE.ace2;
    if (!mv.go && p.t >= .16) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
    const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / (mv.wu - .16)); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .1); }
    if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
    const d = split(W, p.x, p.y, p.face, M.reach), x = p.x + cos(p.face) * d, y = p.y + sin(p.face) * d; let n = 0;
    for (const e of W.targets()) if (hypot(e.x - x, e.y - y) < M.radius + (e.r || 8) && W.clear(p.x, p.y, e.x, e.y)) { W.damage(e, { ...mv, type: 'skill' }, atan2(e.y - p.y, e.x - p.x)); n++; }
    if (n) { W.freeze(.18); W.shake(14); }
  };
  // ---------- what everybody hears, and what is put on the screen ----------
  ACE.ace1.see = (W, q, S) => {
    const M = ACE.ace1, a = S.a, x = q.x + cos(a) * 16, y = q.y + sin(a) * 12, d = split(W, x, y, a, M.range), far = d / M.speed;
    if (S.near) { W.tone(46, 1, 'sawtooth', .22, -24); W.noise(.8, .3, 380); W.noise(.35, .28, 3200); W.tone(900, .4, 'sawtooth', .08, -760); W.shake(14); W.later(far * .6, () => W.shake(9)); W.later(far + .05, () => { W.noise(.55, .28, 900); W.tone(60, .6, 'square', .15, -30); W.shake(11); }); }
    return { ...S, k: 'ace1', x, y, d, far, dur: far + .85 };
  };
  ACE.ace2.see = (W, q, S) => {
    const d = split(W, q.x, q.y, S.a, ACE.ace2.reach);
    if (S.near) { W.tone(34, 1.3, 'sawtooth', .24, -14); W.noise(1.1, .3, 240); W.noise(.25, .3, 4800); W.tone(1400, .25, 'square', .08, -1200); W.shake(16); W.later(.24, () => { W.noise(.7, .28, 1600); W.tone(52, .8, 'square', .16, -26); W.shake(13); }); W.later(.55, () => { W.noise(.6, .16, 600); W.shake(6); }); }
    return { ...S, k: 'ace2', x: q.x + cos(S.a) * d, y: q.y + sin(S.a) * d, dur: 1.45 };
  };

  SWORDS.add({
    moves: ACE, by: { ace: ['ace1', 'ace2'] },
    casts: {
      ace1: [[0, {}], [.45, { r: [-6, 3], ang: 194, l: [-2, 5], lean: -4, crouch: 4, wide: 8 }], [1, { r: [-8, -2], ang: 226, l: [3, 3], lean: -7, crouch: 6, wide: 10 }], [1.25, { r: [12, 2], ang: -8, l: [-7, 5], lean: 11, crouch: 5, wide: 11 }], [2.2, { r: [10, -4], ang: -72, l: [-6, 5], lean: 6, crouch: 3, wide: 9 }], [3, {}]],
      ace2: [[0, {}], [.3, { r: [-5, 4], ang: 186, l: [0, 6], lean: 7, crouch: 5, wide: 9 }], [.72, { r: [0, -10], ang: -125, l: [2, -9], lean: -4, wide: 7, hop: 10 }], [1, { r: [-4, -11], ang: -165, l: [-2, -10], lean: -8, wide: 7, hop: 12 }], [1.18, { r: [12, 4], ang: 14, l: [9, 4], lean: 12, crouch: 6, wide: 12 }], [2.35, { r: [12, 4], ang: 18, l: [9, 4], lean: 11, crouch: 6, wide: 12 }], [3, {}]],
    },
    // ---------- the pictures ----------
    draw: {
      ace1charge: {
        dim: (e) => .66 * ramp(e.t, 0, ACE.ace1.wu * .7),
        ground(g, e) { const u = ramp(e.t, 0, ACE.ace1.wu), q = e.q; for (let i = 0; i < 9; i++) { const a = i * TAU / 9 + rnd(i) * .5, R = (20 + 46 * rnd(i + 4)) * u; bolt(g, q.x, q.y, q.x + cos(a) * R, q.y + sin(a) * R * .45, i + 900, 2, .3); } },
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace1.wu), c = cos(q.face), s = sin(q.face), x = q.x - c * 12, y = q.y - HIP - 6 - s * 8, f = floor(now / 50);
          inward(g, x, y, e.t, u, 910, 26, H.red); rising(g, q.x, q.y, e.t, u, 920, 18, 110);
          ring(g, q.x, q.y, 70 - 44 * u, 3, H.red, e.t * 5); ring(g, q.x, q.y, 110 - 76 * u, 2, H.deep, -e.t * 4);
          // the will leaking off the steel and off the man
          for (let i = 0; i < 7; i++) { const b = rnd(i + f * 3) * TAU, R = 16 + 60 * u * rnd(i + f * 3 + 1); bolt(g, x, y, x + cos(b) * R, y + sin(b) * R * .8, i * 11 + f, i < 2 ? 4 : 2, .35); }
          const bx = x - c * 22, by = y - 16 - s * 10; bolt(g, x, y, bx, by, f + 40, 6, .25);
          if (u > .6) star(g, x, y, 6 + 28 * ramp(u, .6, 1) * (f % 2 ? 1 : .75), H.white, e.t * 6, H.red);
        },
      },
      ace1: {
        dim(e) { return .7 * (1 - ramp(e.t, e.far + .25, e.far + .65)); },
        flash(e) { return .55 * (1 - ramp(e.t, 0, .1)); },
        // the ground torn open behind it
        ground(g, e) {
          const c = cos(e.a), s = sin(e.a), gone = min(e.d, ACE.ace1.speed * e.t), fade = 1 - ramp(e.t, e.far + .4, e.dur); if (gone < 8) return;
          blade(g, e.x - c * 8, e.y - s * 8, e.x + c * gone, e.y + s * gone, 24 * fade, H.ink, H.red, null);
          for (let i = 1; i * 26 < gone; i++) { const px = e.x + c * i * 26, py = e.y + s * i * 26, side = i % 2 ? 1 : -1, len = (20 + 34 * rnd(i + 930)) * fade; bolt(g, px, py, px + c * len * .5 - s * side * len, py + s * len * .5 + c * side * len * .5, i + 940, 2, .35); }
        },
        over(g, e, now) {
          const M = ACE.ace1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, f = floor(now / 45), die = ramp(e.t, e.far, e.far + .2);
          if (e.t < .26) { ring(g, e.x - c * 14, e.y, 20 + 150 * out(ramp(e.t, 0, .26)), 9 * (1 - ramp(e.t, .06, .26)), H.white, e.t * 6); ring(g, e.x - c * 14, e.y, 8 + 100 * out(ramp(e.t, 0, .26)), 5 * (1 - ramp(e.t, .06, .26)), H.red, -e.t * 5); }
          if (die < 1) {
            const R = (40 + 42 * ramp(e.t, 0, .16)) * (1 + die * .45), tail = min(gone, 210) * (1 - die);
            // the body of it: red air dragged behind, then the lightning woven through
            for (let i = 0; i < 14; i++) { const off = (rnd(i + 950) - .5) * R * 1.7, len = tail * (.4 + .6 * rnd(i + f + 951)), px = x - s * off - c * off * off / R * .4, py = hy + c * off - s * off * off / R * .4; blade(g, px - c * len, py - s * len, px, py, (5 + 13 * rnd(i + 952)) * (1 - die), i % 3 ? H.deep : H.red, i % 3 ? H.ink : null, i % 4 ? null : H.white); }
            for (let i = 0; i < 9; i++) { const o0 = (rnd(i + f * 2 + 960) - .5) * R * 2.2, o1 = (rnd(i + f * 2 + 961) - .5) * R * 1.2, len = tail * (.35 + .75 * rnd(i + f + 962)); bolt(g, x - s * o1 - c * len, hy + c * o1 - s * len, x - s * o0 - c * abs(o0) * .3, hy + c * o0 - s * abs(o0) * .3, i * 13 + f * 5, (i < 3 ? 7 : 3) * (1 - die), .28); }
            // the edge itself: tall and very thin. Gone before it is so thin that only a straight line is left of it
            if (die < .6) {
            crescent(g, x + c * 6, hy + s * 6, e.a, R * 1.3, 11 * (1 - die), H.red, H.ink, 1.5, .6);
            crescent(g, x + c * 8, hy + s * 8, e.a, R * 1.24, 4 * (1 - die), H.white, null, 1.45, .6);
            }
          }
          // and the whole road it took goes up in lightning
          const q = e.t - e.far - .04;
          if (q >= 0) {
            for (let i = 0; i < 16; i++) { const born = .14 * rnd(i + 970), life = ramp(q, born, born + .3); if (q < born || life >= 1) continue; const k = .12 + .9 * rnd(i + 971), px = e.x + c * gone * k + (rnd(i + 972) - .5) * 40, py = e.y + s * gone * k + (rnd(i + 973) - .5) * 22, h = (40 + 120 * rnd(i + 974)) * out(ramp(q, born, born + .06)); bolt(g, px, py, px + (rnd(i + 975) - .5) * h * .8, py - h, i * 5 + f, (i % 4 ? 3 : 7) * (1 - life), .3); }
            ring(g, x, hy + HIP, 16 + 130 * out(ramp(q, 0, .35)), 8 * (1 - ramp(q, .05, .35)), H.white, q * 4);
            for (let i = 0; i < 3; i++) { const k = gone * (.35 + .32 * i); shards(g, e.x + c * k, y + s * k, q, 11, 980 + i * 17, 210, .48, H.red, H.ink); }
          }
        },
      },
      ace2charge: {
        dim: (e) => .76 * ramp(e.t, 0, ACE.ace2.wu * .7),
        ground(g, e) { const u = ramp(e.t, 0, ACE.ace2.wu), q = e.q; for (let i = 0; i < 12; i++) { const a = i * TAU / 12 + rnd(i + 1) * .4, R = (30 + 70 * rnd(i + 7)) * u; bolt(g, q.x, q.y, q.x + cos(a) * R, q.y + sin(a) * R * .45, i + 1000, i % 3 ? 2 : 4, .3); } },
        over(g, e, now) {
          const q = e.q, u = ramp(e.t, 0, ACE.ace2.wu), x = q.x - cos(q.face) * 3, y = q.y - HIP - 18 - 10 * u, f = floor(now / 50);
          rising(g, q.x, q.y, e.t, u, 1010, 30, 190); inward(g, x, y, e.t, u, 1020, 30, H.red);
          ring(g, q.x, q.y, 100 - 70 * u, 4 * u + 1, H.red, e.t * 5); ring(g, q.x, q.y, 150 - 108 * u, 2, H.deep, -e.t * 4);
          // the sky answers: lightning comes down onto the raised blade
          if (u > .3) for (let i = 0; i < 4; i++) if (rnd(i + f * 7) < u) bolt(g, x + (rnd(i + f * 7 + 1) - .5) * 260, y - 220 - 80 * rnd(i + f), x, y - 14, i * 19 + f * 3, i ? 3 : 7, .26);
          for (let i = 0; i < 8; i++) { const b = rnd(i + f * 3 + 50) * TAU, R = 14 + 50 * u * rnd(i + f * 3 + 51); bolt(g, x, y - 6, x + cos(b) * R, y - 6 + sin(b) * R * .8, i * 11 + f + 60, i < 2 ? 4 : 2, .35); }
          if (u > .55) { star(g, x, y - 12, 10 + 38 * ramp(u, .55, 1) * (f % 2 ? 1 : .75), H.white, e.t * 5, H.red); }
        },
      },
      ace2: {
        dim(e) { return .78 * (1 - ramp(e.t, .95, 1.4)); },
        flash(e) { return max(.7 * (1 - ramp(e.t, 0, .11)), e.t >= .24 ? .35 * (1 - ramp(e.t, .24, .34)) : 0); },
        ground(g, e) {
          const k = out(ramp(e.t, 0, .16)), fade = 1 - ramp(e.t, 1, e.dur);
          for (let i = 0; i < 14; i++) { const a = i * TAU / 14 + rnd(i + 1100) * .35, R = (70 + 90 * rnd(i + 1101)) * k, mx = e.x + cos(a) * R * .55, my = e.y + sin(a) * R * .27; blade(g, e.x, e.y, mx, my, 16 * fade, H.ink, H.red, null); blade(g, mx - cos(a) * 8, my - sin(a) * 4, e.x + cos(a + .12) * R, e.y + sin(a + .12) * R * .5, 9 * fade, H.ink, H.red, null); }
        },
        over(g, e, now) {
          const t = e.t, x = e.x, y = e.y - HIP, f = floor(now / 45), live = 1 - ramp(t, .7, 1.15);
          // the sky parts: a white seam straight up, the dark thrown to either side of it
          const open = out(ramp(t, 0, .16)), seam = 30 * open * (1 - ramp(t, .35, .9));
          if (seam > 1) { blade(g, x, y + 14, x + 6, y - 460 * open, seam * 2.2, H.red, H.ink, null); blade(g, x, y + 6, x + 5, y - 440 * open, seam, H.white, null, null); }
          for (let i = 0; i < 10; i++) { const side = i % 2 ? 1 : -1, h = 40 + i * 34, born = .02 * i, life = ramp(t, born + .2, born + .65); if (t >= born && life < 1) bolt(g, x + 4, y - h * open, x + side * (70 + 130 * rnd(i + 1110)) * out(ramp(t, born, born + .14)), y - h - 30 - 60 * rnd(i + 1111), i * 7 + f, (i % 3 ? 4 : 7) * (1 - life), .3); }
          // two bursts of lightning all round
          for (const [born, n, far, w] of [[0, 16, 170, 9], [.24, 14, 130, 6]]) {
            const age = t - born; if (age < 0 || age > .6) continue; const die = ramp(age, .18, .6), R = far * out(ramp(age, 0, .12));
            for (let i = 0; i < n; i++) { const a = i * TAU / n + rnd(i + born * 100 + 1120) * .4, r = R * (.6 + .6 * rnd(i + 1121)), from = R * die * .7; bolt(g, x + cos(a) * from, y + sin(a) * from * .6, x + cos(a) * r, y + sin(a) * r * .6, i * 17 + f * 3 + born * 50, (i % 3 ? w * .55 : w) * (1 - die), .26); }
          }
          // the clash itself
          if (t < .5) { const k = out(ramp(t, 0, .1)); for (const [a, len] of [[e.a + 1.1, 300], [e.a - 1.0, 260], [e.a, 210]]) cut(g, x, y, a, len * k, 30 * (1 - ramp(t, .08, .42)), H.white, H.red, null); star(g, x, y, (30 + 60 * k) * (1 - ramp(t, .1, .5)), H.white, t * 6, H.red); }
          // shock waves over the floor
          for (const born of [0, .14, .3]) { const age = t - born; if (age >= 0 && age < .45) ring(g, x, e.y, 20 + 210 * out(ramp(age, 0, .45)), 10 * (1 - ramp(age, .06, .45)), born === .14 ? H.red : H.white, age * 5); }
          shards(g, x, y, t - .03, 26, 1130, 300, .7, H.red, H.ink); shards(g, x, y + 10, t - .24, 18, 1150, 220, .6, '#c8b088', H.ink);
          // what is left crackling over the ground
          if (live > 0 && t > .3) for (let i = 0; i < 9; i++) { const px = x + (rnd(i + f + 1160) - .5) * 220, py = e.y + (rnd(i + f + 1161) - .5) * 100; bolt(g, px, py, px + (rnd(i + f + 1162) - .5) * 50, py - 12 - 40 * rnd(i + 1163), i + f * 9, 3 * live, .4); }
        },
      },
    },
  });
})();
