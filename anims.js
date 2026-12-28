// Mare dei Sogni — combat animations. One set per fighting style: stance, walk, run, guard, combo, heavy, dodge attack, counter, skill.
// A clip is a list of keys [moment, pose]. Moments: 0 start · 1 end of the wind-up · 2 end of the active frames · 3 end of the recovery,
// so the drawing can never drift from the hitbox. Between keys the pose is interpolated. sprite.js draws the pose, game.js reads `mv` (arc, hits, lunge…).
// Pose: r / l = hands from their shoulders [forward, down] · ang / angL / angM = blade angle of right hand, left hand, mouth (0 forward, -90 up)
//       lean = body forward · crouch = knees · wide = feet apart · ka, kl = kicking leg angle and length · hop = off the ground
'use strict';
window.ANIMS = (() => {
  const D = Math.PI / 180, pol = (a, r = 9) => [Math.cos(a * D) * r, 4 + Math.sin(a * D) * r];
  const clip = (keys, mv = {}, x = {}) => ({ keys, mv, ...x });
  const arcOf = (a0, a1) => ({ arc: Math.max(80, Math.min(200, Math.abs(a1 - a0))), sweep: Math.sign(a1 - a0) });
  // one-handed cut from a0 to a1 (h = hand). two: both hands on the hilt
  const S = (a0, a1, o = {}, mv = {}) => { const s = Math.sign(a1 - a0), k = o.h || 'r', g = k === 'r' ? 'ang' : 'angL', two = (p) => (o.two && k === 'r' ? { l: [p[0] - 2, p[1] + 1] } : {}); const A = pol(a0, o.rad), B = pol(a1, o.rad);
    return clip([[0, {}], [0.7, { [k]: A, [g]: a0 - 30 * s, lean: -(o.lean ?? 2), crouch: o.crouch || 0, wide: 1, ...two(A), ...o.pre }], [1, { [k]: A, [g]: a0 - 38 * s, lean: -(o.lean ?? 2), crouch: o.crouch || 0, wide: 1, ...two(A), ...o.pre }], [2, { [k]: B, [g]: a1 + 24 * s, lean: o.lean ?? 2, crouch: (o.crouch || 0) + (o.drop || 0), wide: 2, ...two(B), ...o.post }], [2.45, { [k]: B, [g]: a1 + 30 * s, lean: o.lean ?? 2, wide: 2, ...two(B), ...o.post }], [3, {}]], { ...arcOf(a0, a1), ...mv }, { fx: 'cut', spin: o.spin, hop: o.hop }); };
  // two blades at once: right a0→a1, left b0→b1, optional mouth blade m0→m1
  const X = (a0, a1, b0, b1, o = {}, mv = {}) => { const f = (a, b, m, w) => ({ r: pol(a), ang: a, l: pol(b), angL: b, ...(m != null ? { angM: m } : {}), ...w }); const s = Math.sign(a1 - a0) || 1, q = Math.sign(b1 - b0) || 1;
    return clip([[0, {}], [0.75, f(a0, b0, o.m0, { ang: a0 - 25 * s, angL: b0 - 25 * q, lean: -(o.lean ?? 2), crouch: o.crouch || 0, wide: 1 })], [1, f(a0, b0, o.m0, { ang: a0 - 30 * s, angL: b0 - 30 * q, lean: -(o.lean ?? 2), crouch: o.crouch || 0, wide: 2 })], [2, f(a1, b1, o.m1, { ang: a1 + 20 * s, angL: b1 + 20 * q, lean: o.lean ?? 3, wide: 3, crouch: o.drop || 0 })], [2.5, f(a1, b1, o.m1, { ang: a1 + 24 * s, angL: b1 + 24 * q, lean: o.lean ?? 3, wide: 3 })], [3, {}]], { arc: o.arc || 150, sweep: o.sweep ?? 0, ...mv }, { fx: o.fx || 'cross', spin: o.spin, hop: o.hop }); };
  // thrust with a weapon
  const T = (y0, y1, o = {}, mv = {}) => clip([[0, {}], [1, { r: [-3, y0], ang: o.a0 || 0, l: o.two ? [2, y0] : [4, 5], lean: -2, crouch: 1, wide: 2, ...o.pre }], [1.4, { r: [11, y1], ang: o.a1 || 0, l: o.two ? [5, y1 + 1] : [-3, 6], lean: 4, crouch: 1, wide: 4, ...o.post }], [2.3, { r: [11, y1], ang: o.a1 || 0, l: o.two ? [5, y1 + 1] : [-3, 6], lean: 4, wide: 4, ...o.post }], [3, {}]], { arc: 44, sweep: 0, ...mv }, { fx: 'tip', spin: o.spin });
  // punches: jab, cross, hook, upper, slam, body, palm, claw, finger
  const PN = { jab: [[2, 4], [11, 2]], cross: [[-4, 4], [12, 3]], hook: [[-2, 0], [9, 4]], upper: [[1, 10], [7, -6]], slam: [[-2, -9], [6, 9]], body: [[-3, 8], [9, 8]], palm: [[-3, 5], [11, 4]], claw: [[-3, -4], [10, 5]], finger: [[-5, 3], [12, 3]] };
  const P = (h, type, o = {}, mv = {}) => { const [a, b] = PN[type], u = h === 'r' ? 'l' : 'r', big = type === 'slam' || type === 'upper' || type === 'cross'; const g = o.both ? { [u]: b } : { [u]: o.guard || [3, 3] }, g0 = o.both ? { [u]: a } : { [u]: [4, 3] };
    return clip([[0, {}], [1, { [h]: a, ...g0, lean: big ? -3 : -1, crouch: type === 'upper' ? 3 : 1, wide: 2 }], [1.45, { [h]: b, ...g, lean: type === 'upper' ? 1 : big ? 5 : 3, crouch: type === 'slam' ? 3 : 0, wide: 3, hop: type === 'upper' && o.hop ? 4 : 0 }], [2.1, { [h]: b, ...g, lean: big ? 5 : 3, wide: 3, crouch: type === 'slam' ? 3 : 0, hop: type === 'upper' && o.hop ? 4 : 0 }], [3, {}]], { arc: type === 'hook' ? 130 : type === 'slam' ? 110 : 80, sweep: type === 'hook' ? (h === 'r' ? -1 : 1) : 0, ...mv }, { fx: o.fx || (type === 'palm' ? 'ripple' : type === 'claw' ? 'claw' : 'impact'), spin: o.spin }); };
  // kicks: from angle a0 to a1 (0 = straight ahead, -60 = head height, 40 = shin)
  const K = (a0, a1, o = {}, mv = {}) => { const arms = o.arms || [[-2, 6], [3, 5]], len = o.len || 13; return clip([[0, {}], [1, { ka: a0, kl: 6, r: arms[0], l: arms[1], lean: o.back ?? -1, crouch: o.crouch || 1, hop: 0 }], [1.35, { ka: (a0 + a1) / 2, kl: len, r: arms[1], l: arms[0], lean: o.back ?? -2, hop: o.hop || 0, crouch: o.crouch || 0 }], [2, { ka: a1, kl: len, r: arms[1], l: arms[0], lean: o.back ?? -2, hop: o.hop || 0, crouch: o.crouch || 0 }], [2.4, { ka: a1, kl: 8, r: arms[1], l: arms[0], lean: 0, hop: 0 }], [3, {}]], { arc: Math.max(80, Math.min(180, Math.abs(a1 - a0) + 60)), sweep: Math.sign(a1 - a0), ...mv }, { fx: 'kick', spin: o.spin }); };
  // shot: raise, fire, recoil, lower
  const G = (o = {}, mv = {}) => { const hold = o.long ? { r: [5, 2], l: [10, 2] } : o.sling ? { r: [10, 1], l: [o.pull ? -3 : 2, 1] } : { r: [11, 1], l: o.two ? [9, 2] : [-3, 7] }; const back = { ...hold, r: [hold.r[0] - (o.kick || 3), hold.r[1] - 1], ang: -(o.rise ?? 24), lean: -2 };
    return clip([[0, {}], [0.6, { ...hold, ang: o.a || 0, lean: o.low ? 2 : 0, crouch: o.low ? 4 : 0, wide: 2 }], [1, { ...hold, ang: o.a || 0, lean: o.low ? 2 : 1, crouch: o.low ? 4 : 0, wide: 2 }], [1.6, { ...back, crouch: o.low ? 4 : 0, wide: 2 }], [2.3, { ...hold, ang: -6, crouch: o.low ? 3 : 0, wide: 2 }], [3, {}]], mv, { fx: 'shot', spin: o.spin }); };
  const spun = (c, n) => ({ ...c, spin: n });

  const SETS = {
    // ---------------- swords ----------------
    oneblade: { tempo: 1, stance: { r: [4, 7], ang: -38, l: [-1, 8], lean: 0, wide: 1 }, walk: { r: [3, 8], ang: -20 }, run: { r: [-4, 8], ang: 160, lean: 3 }, guard: { r: [3, 4], ang: -78, l: [5, 3], lean: -1, wide: 2 },
      light: [S(-115, 40), S(50, -80, { lean: 3 }), S(-90, 95, { two: 1, drop: 2 }, { arc: 100 })], heavy: S(-135, 80, { two: 1, lean: 4, drop: 3 }, { arc: 120 }), dodge: T(6, 4, { post: { crouch: 3 } }, { lunge: 26 }), counter: S(60, -110, { lean: 4, pre: { crouch: 3 } }, { arc: 150 }), skill: T(3, 3, { pre: { crouch: 3 } }, { arc: 70 }) },
    twin: { tempo: 0.84, stance: { r: [5, 5], ang: -48, l: [2, 8], angL: 18, lean: 1, wide: 2 }, walk: { r: [4, 7], ang: -25, l: [0, 9], angL: 35 }, run: { r: [-4, 7], ang: 165, l: [-5, 8], angL: 150, lean: 4 }, guard: { r: [4, 3], ang: -55, l: [5, 6], angL: -125, lean: -1, wide: 2 },
      light: [S(-100, 45, { lean: 3 }), S(-100, 50, { h: 'l', lean: 4 }), S(70, -60, { lean: 3 }), X(-20, 60, -70, 20, { lean: 4, arc: 130 }, { hits: 2 }), X(-125, 45, 125, -45, { lean: 5 }, { hits: 2 })], heavy: X(-120, 70, -95, 85, { lean: 5, drop: 3, arc: 120, sweep: 1 }, { hits: 2 }), dodge: X(20, -80, 60, -40, { lean: 4, crouch: 4 }, { lunge: 24, hits: 2 }), counter: spun(X(-30, 40, 150, 210, { arc: 360 }, { radius: 34, hits: 2 }), 1), skill: X(-150, 30, -160, 20, { lean: 6, arc: 140 }, { hits: 2 }) },
    santoryu: { tempo: 1.12, stance: { r: [6, 6], ang: -35, l: [5, 8], angL: 32, angM: 0, lean: 1, crouch: 1, wide: 3 }, walk: { r: [4, 8], ang: 20, l: [1, 9], angL: 40, angM: 4 }, run: { r: [-5, 6], ang: 170, l: [-6, 8], angL: 155, angM: -4, lean: 5 }, guard: { r: [7, 2], ang: -125, l: [6, 5], angL: -55, angM: 0, lean: -1, wide: 3, crouch: 1 },
      light: [X(-95, 35, -60, 60, { lean: 4, arc: 130, sweep: 1, m0: -14, m1: 10 }, { hits: 1 }), X(65, -65, 85, -40, { lean: 4, arc: 130, sweep: -1, m0: 16, m1: -14 }, { hits: 1 }), spun(X(0, 20, 170, 190, { arc: 360, m0: 0, m1: 0 }, { radius: 33, hits: 2 }), 1), X(-135, 45, 135, -45, { lean: 6, drop: 2, m0: -20, m1: 20, arc: 160 }, { hits: 3 })],
      heavy: X(-130, 85, -110, 95, { lean: 6, drop: 4, arc: 130, sweep: 1, m0: -25, m1: 25 }, { hits: 3 }), dodge: X(-10, 0, 10, 0, { lean: 7, arc: 80, m0: 0, m1: 0 }, { lunge: 34, hits: 3 }), counter: X(100, -100, -100, 100, { lean: 5, arc: 170, m0: 20, m1: -20 }, { hits: 3 }), skill: spun(X(-20, 20, 160, 200, { arc: 360, m0: -10, m1: 10 }, { radius: 46, hits: 4 }), 3) },
    daggers: { tempo: 0.8, stance: { r: [6, 5], ang: -20, l: [4, 6], angL: 20, lean: 2, crouch: 2, wide: 2 }, walk: { r: [4, 7], ang: 40, l: [2, 8], angL: 60 }, run: { r: [-3, 8], ang: 170, l: [-4, 8], angL: 170, lean: 5 }, guard: { r: [6, 3], ang: -80, l: [6, 5], angL: -100, lean: -1, crouch: 2 },
      light: [T(5, 3), S(-60, 40, { h: 'l', rad: 8 }), S(50, -50, { rad: 8 }), X(-50, 30, 50, -30, { lean: 5 }, { hits: 2 })], heavy: X(-100, 60, -80, 70, { lean: 6, hop: 5, arc: 90 }, { hits: 2 }), dodge: S(140, -20, { crouch: 4, rad: 8 }, { lunge: 24 }), counter: spun(S(-40, 60, { rad: 8 }, { arc: 360, radius: 26 }), 1), skill: spun(X(-30, 30, 150, 210, { arc: 360 }, { radius: 30, hits: 3 }), 2) },
    heavy: { tempo: 1.12, stance: { r: [2, 3], ang: -118, l: [1, 4], lean: -1, wide: 3 }, walk: { r: [2, 3], ang: -140, l: [1, 5] }, run: { r: [-3, 9], ang: 160, l: [2, 6], lean: 4 }, guard: { r: [5, 6], ang: -90, l: [6, 3], lean: -2, wide: 3, crouch: 1 },
      light: [S(-150, 60, { two: 1, lean: 4, drop: 2 }), S(100, -100, { two: 1, lean: 4, crouch: 2 }, { arc: 170 })], heavy: S(-170, 95, { two: 1, lean: 6, drop: 5, hop: 1 }, { arc: 100 }), dodge: S(150, 10, { two: 1, crouch: 4 }, { arc: 150, lunge: 16 }), counter: S(170, -60, { two: 1, lean: 5 }, { arc: 180 }), skill: spun(S(-40, 40, { two: 1, lean: 2 }, { arc: 360, radius: 46, hits: 2 }), 2) },
    katana: { tempo: 0.96, stance: { r: [-3, 9], ang: 168, l: [-4, 9], lean: 2, crouch: 2, wide: 3 }, walk: { r: [-3, 9], ang: 160, l: [-4, 9], lean: 1 }, run: { r: [-4, 9], ang: 172, l: [-4, 9], lean: 5 }, guard: { r: [0, 5], ang: -88, l: [-3, 8], lean: 0, wide: 2 },
      light: [S(165, -25, { lean: 5, crouch: 2 }, { arc: 150 }), S(-60, 60, { lean: 2 }), T(5, 3, { post: { crouch: 2 } })], heavy: S(172, -5, { lean: 7, crouch: 4 }, { arc: 170, lunge: 44 }), dodge: S(170, -60, { crouch: 5, lean: 5 }, { arc: 170, lunge: 20 }), counter: S(170, -90, { lean: 6, crouch: 3 }, { arc: 190 }), skill: S(175, 0, { lean: 8, crouch: 4 }, { arc: 120, lunge: 84 }) },
    // ---------------- brawling ----------------
    bare: { tempo: 1, stance: { r: [4, 5], l: [6, 4], lean: 1, wide: 3 }, walk: { r: [3, 7], l: [3, 6] }, run: { r: [5, 5], l: [-4, 6], lean: 4 }, guard: { r: [4, 0], l: [6, 0], lean: -2, crouch: 1, wide: 2 },
      light: [P('r', 'cross'), P('l', 'hook'), P('r', 'body'), P('r', 'upper', { hop: 1 })], heavy: P('r', 'slam', { both: 1 }), dodge: P('r', 'body', {}, { lunge: 22 }), counter: P('r', 'upper', { hop: 1 }, { arc: 120 }), skill: P('r', 'cross', { both: 1 }, { arc: 120 }) },
    boxer: { tempo: 0.8, stance: { r: [3, 2], l: [6, 1], lean: 1, crouch: 1, wide: 2, bounce: 1 }, walk: { r: [3, 2], l: [6, 2], bounce: 1 }, run: { r: [3, 3], l: [5, 2], lean: 3 }, guard: { r: [4, -2], l: [5, -2], lean: -3, crouch: 3 },
      light: [P('l', 'jab', { guard: [3, 1] }), P('l', 'jab', { guard: [3, 1] }, { lunge: 6 }), P('r', 'cross', { guard: [3, 0] }), P('l', 'hook', { guard: [3, 0] }), P('r', 'upper', { guard: [3, 0] })], heavy: P('r', 'hook', { guard: [3, 0], spin: 0 }, { arc: 150 }), dodge: P('l', 'body', { guard: [3, 0] }, { lunge: 18 }), counter: P('r', 'cross', { guard: [3, 0] }, { lunge: 20 }), skill: P('r', 'upper', { guard: [3, 0], hop: 1 }, { hits: 3 }) },
    bruiser: { tempo: 1.18, stance: { r: [7, 7], l: [7, 8], lean: 3, crouch: 2, wide: 4 }, walk: { r: [5, 10], l: [5, 10], lean: 3 }, run: { r: [6, 7], l: [6, 7], lean: 6 }, guard: { r: [6, 2], l: [7, 5], lean: 1, crouch: 2, wide: 4 },
      light: [P('r', 'hook', { both: 0, guard: [7, 6] }, { arc: 150 }), P('l', 'slam', { guard: [6, 7] })], heavy: P('r', 'slam', { both: 1 }, { arc: 360, radius: 34 }), dodge: P('r', 'body', { both: 1 }, { lunge: 30 }), counter: P('l', 'upper', { both: 1 }, { arc: 140 }), skill: P('r', 'body', { both: 1 }, { arc: 130 }) },
    // ---------------- martial arts ----------------
    flow: { tempo: 0.92, stance: { r: [6, 3], l: [2, 7], lean: 1, crouch: 2, wide: 3 }, walk: { r: [5, 5], l: [1, 8], lean: 1 }, run: { r: [-3, 5], l: [6, 4], lean: 5 }, guard: { r: [7, 1], l: [5, 5], lean: -1, crouch: 2, wide: 3 },
      light: [P('r', 'claw'), P('l', 'claw'), P('r', 'finger', { fx: 'claw' }), P('r', 'claw', { both: 1 }, { hits: 2 })], heavy: P('r', 'claw', { both: 1, spin: 1 }, { arc: 130 }), dodge: P('l', 'claw', {}, { lunge: 28 }), counter: P('r', 'finger', { fx: 'claw' }, { lunge: 16 }), skill: P('r', 'claw', { both: 1 }, { hits: 2 }) },
    counter: { tempo: 0.98, stance: { r: [1, 7], l: [5, 6], lean: -2, wide: 1, sway: 1 }, walk: { r: [0, 9], l: [3, 8], lean: -1, sway: 1 }, run: { r: [-3, 9], l: [-4, 9], lean: 5 }, guard: { r: [3, 6], l: [6, 2], lean: -4, sway: 1, wide: 2 },
      light: [P('r', 'finger', {}, { arc: 50 }), P('l', 'finger', {}, { arc: 50 }), K(20, -50, { back: -4 })], heavy: P('r', 'finger', { both: 1 }, { arc: 60, hits: 2 }), dodge: P('r', 'finger', {}, { lunge: 30, arc: 50 }), counter: P('r', 'palm', { spin: 1 }, { arc: 150 }), skill: P('r', 'finger', {}, { hits: 5, arc: 60 }) },
    guardd: { tempo: 1.08, stance: { r: [5, 6], l: [5, 3], lean: 0, crouch: 3, wide: 5 }, walk: { r: [4, 8], l: [4, 6], crouch: 2 }, run: { r: [2, 7], l: [4, 6], lean: 3 }, guard: { r: [6, 1], l: [6, 4], lean: 0, crouch: 4, wide: 5 },
      light: [P('r', 'palm'), P('l', 'body', { guard: [5, 2] }), P('r', 'jab', { both: 1 })], heavy: P('r', 'cross', { guard: [5, 2] }, { arc: 100 }), dodge: K(60, 10, { crouch: 5 }, { arc: 160 }), counter: P('l', 'palm', { both: 1 }, { arc: 140 }), skill: P('r', 'palm', { both: 1 }, { arc: 110 }) },
    tidefist: { tempo: 1.04, stance: { r: [-2, 7], l: [7, 4], lean: 1, crouch: 2, wide: 4 }, walk: { r: [-1, 8], l: [5, 6] }, run: { r: [-5, 6], l: [4, 6], lean: 4 }, guard: { r: [4, 7], l: [7, 0], lean: -1, crouch: 3, wide: 4 },
      light: [P('l', 'palm', { guard: [-3, 7] }), P('r', 'cross', { guard: [-2, 6], fx: 'ripple' }), K(40, 5, { len: 12 })], heavy: P('r', 'cross', { guard: [-4, 7], fx: 'ripple' }, { arc: 110, lunge: 20 }), dodge: K(70, 0, { crouch: 5, spin: 1 }, { arc: 360, radius: 28 }), counter: P('l', 'palm', { spin: 1, both: 1 }, { arc: 150 }), skill: P('r', 'palm', { both: 1 }, { radius: 40 }) },
    // ---------------- kicks ----------------
    quick: { tempo: 0.9, stance: { r: [-3, 9], l: [-3, 8], lean: -1, wide: 1 }, walk: { r: [-3, 9], l: [-3, 9] }, run: { r: [-4, 8], l: [-4, 8], lean: 4 }, guard: { r: [-3, 8], l: [-2, 8], ka: -10, kl: 9, lean: -2 },
      light: [K(40, -10), K(20, -45), K(-20, 30, { back: -3 }), K(60, -65, { back: -5, len: 14 })], heavy: K(-90, 40, { hop: 6, len: 14 }, { arc: 120 }), dodge: K(70, 10, { crouch: 5 }, { arc: 170, lunge: 14 }), counter: K(0, -80, { back: -5, len: 14 }, { arc: 140 }), skill: K(0, 6, { crouch: 5, spin: 3, arms: [[0, 12], [2, 12]] }, { hits: 4 }) },
    windstep: { tempo: 0.82, dash: 1, stance: { r: [2, 8], l: [4, 7], lean: 2, crouch: 2, wide: 3 }, walk: { r: [1, 9], l: [3, 8], lean: 2 }, run: { r: [-6, 6], l: [-6, 7], lean: 7 }, guard: { r: [5, 3], l: [6, 2], lean: -3, wide: 3 },
      light: [K(10, -20, { len: 14 }, { lunge: 12 }), K(50, -30, { spin: 1 }, { arc: 200 }), K(-60, 20, { hop: 4 }, { lunge: 16 })], heavy: K(70, -60, { len: 15, back: -4 }, { arc: 150 }), dodge: K(0, -10, { hop: 3, len: 15 }, { lunge: 40 }), counter: K(-20, 40, { spin: 1 }, { arc: 360, radius: 32 }), skill: K(60, -40, { len: 15, spin: 1 }, {}) },
    aerial: { tempo: 1.04, stance: { r: [4, 4], l: [-2, 4], lean: 0, wide: 1, ka: 55, kl: 9 }, walk: { r: [3, 7], l: [-1, 7] }, run: { r: [5, 4], l: [-5, 5], lean: 4 }, guard: { r: [5, 1], l: [4, 2], ka: 20, kl: 8, lean: -1 },
      light: [K(30, -40, { hop: 3 }), K(-70, 10, { hop: 7, len: 14 }), K(-20, 50, { hop: 9, spin: 1, len: 14 }, { arc: 200 })], heavy: K(-110, 60, { hop: 12, len: 15 }, { arc: 120, lunge: 40 }), dodge: K(40, -50, { hop: 6 }, { lunge: 22 }), counter: K(-90, 30, { hop: 8, spin: 1 }, { arc: 180 }), skill: K(-60, 50, { hop: 14, spin: 2, len: 15 }, { hits: 3 }) },
    // ---------------- poles ----------------
    thrust: { tempo: 1, stance: { r: [-1, 7], ang: -12, l: [5, 6], lean: 1, crouch: 1, wide: 4 }, walk: { r: [0, 7], ang: -60, l: [3, 7] }, run: { r: [-4, 7], ang: 0, l: [2, 6], lean: 5 }, guard: { r: [-1, 5], ang: -55, l: [5, 4], lean: -2, wide: 3 },
      light: [T(6, 4, { two: 1 }), T(8, 6, { two: 1, a1: 8 }), T(3, 1, { two: 1, a1: -12 })], heavy: T(4, 3, { two: 1, post: { lean: 7, crouch: 2 } }, { arc: 40 }), dodge: T(9, 7, { two: 1, pre: { crouch: 5 } }, { lunge: 24 }), counter: S(80, -70, { two: 1 }, { arc: 140 }), skill: T(3, 2, { two: 1, post: { lean: 8 } }, { arc: 40, hits: 3 }) },
    sweep: { tempo: 1.08, stance: { r: [0, 4], ang: -150, l: [4, 7], lean: 0, wide: 4 }, walk: { r: [1, 6], ang: -100, l: [2, 7] }, run: { r: [-3, 6], ang: -165, l: [2, 7], lean: 4 }, guard: { r: [3, 5], ang: -90, l: [4, 8], lean: -1, wide: 4 },
      light: [S(-130, 50, { two: 1, lean: 3 }, { arc: 180 }), S(120, -60, { two: 1, lean: 3 }, { arc: 180 }), S(-160, 90, { two: 1, drop: 3 }, { arc: 100 })], heavy: spun(S(-30, 40, { two: 1 }, { arc: 360, radius: 48 }), 1), dodge: S(110, 20, { two: 1, crouch: 5 }, { arc: 190 }), counter: S(150, -120, { two: 1, lean: 4 }, { arc: 200 }), skill: spun(S(-20, 20, { two: 1 }, { arc: 360, hits: 3 }), 3) },
    space: { tempo: 0.98, stance: { r: [3, 6], ang: -88, l: [1, 5], lean: -1, wide: 2 }, walk: { r: [3, 7], ang: -92, l: [-1, 9] }, run: { r: [-3, 7], ang: -140, l: [3, 6], lean: 4 }, guard: { r: [5, 4], ang: -90, l: [5, 7], lean: -2, wheel: 1, wide: 2 },
      light: [T(5, 4), S(-80, 20, {}, { arc: 110 }), T(7, 2, { a1: -25 })], heavy: S(-120, 90, { drop: 2 }, { arc: 120 }), dodge: T(5, 4, { post: { lean: -3 } }, { lunge: -18 }), counter: T(4, 3, {}, { arc: 90, lunge: 12 }), skill: spun(S(-60, 60, {}, { arc: 360, hits: 2 }), 2) },
    // ---------------- guns ----------------
    flint: { tempo: 1, gun: 1, stance: { r: [2, 9], ang: 60, l: [-2, 8], lean: 0, wide: 2 }, walk: { r: [1, 9], ang: 75, l: [-1, 10] }, run: { r: [4, 3], ang: -60, l: [-4, 7], lean: 4 }, aim: { r: [11, 1], ang: 0, l: [-3, 7], wide: 2 }, guard: { r: [5, 2], ang: -80, l: [5, 4], lean: -2 }, reload: { r: [5, 6], ang: -60, l: [6, 4], lean: 1 },
      light: [G({ kick: 4, rise: 34 })], heavy: S(-110, 60, { rad: 9 }, { arc: 100 }), dodge: G({ low: 1, kick: 3 }), counter: P('l', 'hook', {}, { arc: 120 }), skill: G({ two: 1, kick: 6, rise: 44 }) },
    rifle: { tempo: 1.04, gun: 1, stance: { r: [2, 7], ang: -55, l: [6, 5], lean: 0, wide: 3 }, walk: { r: [2, 8], ang: -80, l: [4, 6] }, run: { r: [1, 7], ang: -35, l: [6, 6], lean: 4 }, aim: { r: [5, 2], ang: 0, l: [10, 2], lean: 1, wide: 4 }, guard: { r: [2, 4], ang: -30, l: [8, 1], lean: -2 }, reload: { r: [2, 8], ang: -85, l: [4, 1], crouch: 1 },
      light: [G({ long: 1, kick: 4, rise: 14 })], heavy: S(60, -50, { two: 1, lean: 4 }, { arc: 110 }), dodge: G({ long: 1, low: 1 }), counter: T(5, 4, { two: 1 }, { arc: 80 }), skill: G({ long: 1, low: 1, kick: 6, rise: 20 }) },
    sling: { tempo: 0.86, gun: 1, stance: { r: [6, 5], ang: -20, l: [3, 6], lean: 1, crouch: 1, wide: 2, bounce: 1 }, walk: { r: [4, 8], ang: 20, l: [1, 8] }, run: { r: [3, 6], ang: 0, l: [-4, 7], lean: 5 }, aim: { r: [10, 1], ang: 0, l: [-2, 1], wide: 3 }, guard: { r: [5, 3], ang: -60, l: [6, 2], lean: -3, crouch: 2 }, reload: { r: [5, 5], ang: -20, l: [-3, 9] },
      light: [G({ sling: 1, pull: 1, kick: 1, rise: 8 }), G({ sling: 1, pull: 1, kick: 1, rise: 8, low: 1 })], heavy: K(40, -20, {}, { arc: 90 }), dodge: G({ sling: 1, pull: 1, low: 1, kick: 1 }), counter: P('l', 'jab', {}, {}), skill: G({ sling: 1, pull: 1, a: -18, kick: 3 }) },
    deadeye: { tempo: 1.1, gun: 1, stance: { r: [4, 6], ang: -5, l: [2, 5], lean: -1, crouch: 2, wide: 4 }, walk: { r: [4, 7], ang: 15, l: [3, 7] }, run: { r: [2, 7], ang: 30, l: [3, 7], lean: 3 }, aim: { r: [9, 1], ang: 0, l: [8, 2], lean: 0, crouch: 3, wide: 5 }, guard: { r: [3, 3], ang: -45, l: [6, 3], lean: -2, crouch: 2 }, reload: { r: [3, 7], ang: -70, l: [5, 5], crouch: 3 },
      light: [G({ two: 1, low: 1, kick: 5, rise: 18 })], heavy: S(-70, 70, { rad: 9, lean: 3 }, { arc: 110 }), dodge: G({ two: 1, kick: 4, spin: 1 }), counter: G({ two: 1, kick: 6 }), skill: G({ two: 1, low: 1, kick: 7, rise: 30 }) },
  };
  // the style only applies to weapons it was made for; anything else is held the ordinary way
  const PLAIN = { katana: 'oneblade', cutlass: 'oneblade', katana2: 'twin', katana3: 'santoryu', greatsword: 'heavy', daggers: 'daggers', staff: 'thrust', spear: 'thrust', pistol: 'flint', rifle: 'rifle', slingshot: 'sling', knuckles: 'boxer', unarmed: 'bare' };
  const OK = { oneblade: ['katana', 'cutlass'], twin: ['katana2'], santoryu: ['katana3'], heavy: ['greatsword', 'cutlass'], katana: ['katana'], bare: ['unarmed', 'knuckles'], boxer: ['unarmed', 'knuckles'], bruiser: ['unarmed', 'knuckles'], flow: ['unarmed', 'knuckles'], counter: ['unarmed', 'knuckles'], guardd: ['unarmed', 'knuckles'], tidefist: ['unarmed', 'knuckles'], quick: ['unarmed'], windstep: ['unarmed'], aerial: ['unarmed'], thrust: ['staff', 'spear'], sweep: ['staff', 'spear'], space: ['staff', 'spear'], flint: ['pistol'], rifle: ['rifle'], sling: ['slingshot'], deadeye: ['rifle', 'pistol'] };
  const setId = (style, kind) => ((OK[style] || []).includes(kind) ? style : PLAIN[kind] || 'bare');
  const setOf = (style, kind) => SETS[setId(style, kind)];
  const clipOf = (set, name) => { const m = /^light(\d+)$/.exec(name); return m ? set.light[+m[1] % set.light.length] : set[name] && set[name].keys ? set[name] : set.light[0]; };

  // powers: poses shared by abilities that move the same way
  const CASTS = {
    // Seiryu, normal form: a clawed swipe with the right hand, with the left, with both
    seistomp: [[0, {}], [1, { ka: 15, kl: 9, r: [-5, 3], l: [6, 2], lean: -3, hop: 2 }], [1.15, { r: [8, 8], l: [-5, 7], lean: 4, crouch: 6, wide: 7 }], [2.3, { r: [7, 8], l: [-5, 7], lean: 3, crouch: 5, wide: 6 }], [3, {}]],
    seiraimei: [[0, {}], [1, { r: [-7, 3], l: [5, 3], lean: -2, crouch: 4, wide: 5 }], [1.08, { r: [12, 2], l: [-6, 5], lean: 6, crouch: 3, wide: 7 }], [2.4, { r: [12, 2], l: [-6, 5], lean: 5, crouch: 3, wide: 6 }], [3, {}]],
    seihorai: [[0, {}], [.25, { r: [-5, 8], l: [-5, 8], lean: 2, crouch: 6, wide: 6 }], [.6, { r: [5, -8], l: [-4, -8], lean: -2, crouch: 2, wide: 2 }], [.95, { r: [3, -7], l: [-2, -7], lean: 1, crouch: 3 }], [1.05, { r: [9, 8], l: [-6, 8], lean: 4, crouch: 7, wide: 8 }], [2.3, { r: [8, 8], l: [-6, 8], lean: 3, crouch: 5, wide: 7 }], [3, {}]],
    seiclawr: P('r', 'claw').keys, seiclawl: P('l', 'claw').keys, seiclaw2: P('r', 'claw', { both: 1 }).keys,
    push: [[0, {}], [1, { r: [-4, 5], l: [-3, 6], lean: -3, crouch: 2, wide: 3 }], [1.3, { r: [11, 3], l: [9, 4], lean: 5, wide: 4 }], [2.4, { r: [11, 3], l: [9, 4], lean: 5, wide: 4 }], [3, {}]],
    fist: [[0, {}], [1, { r: [-6, 3], l: [5, 3], lean: -4, crouch: 2, wide: 4 }], [1.25, { r: [12, 3], l: [-3, 6], lean: 6, wide: 5 }], [2.3, { r: [12, 3], l: [-3, 6], lean: 6, wide: 5 }], [3, {}]],
    slam: [[0, {}], [1, { r: [1, -10], l: [1, -10], lean: -2, hop: 5 }], [1.3, { r: [5, 11], l: [4, 11], lean: 5, crouch: 6, wide: 4, hop: 0 }], [2.4, { r: [5, 11], l: [4, 11], lean: 5, crouch: 6, wide: 4 }], [3, {}]],
    raise: [[0, {}], [1, { r: [2, 9], l: [2, 9], crouch: 4, lean: 1, wide: 3 }], [1.4, { r: [5, -9], l: [2, -9], lean: -2, wide: 3 }], [2.4, { r: [5, -9], l: [2, -9], lean: -2, wide: 3 }], [3, {}]],
    rush: [[0, {}], [1, { r: [-5, 6], l: [-5, 7], lean: 2, crouch: 5, wide: 3 }], [1.2, { r: [9, 4], l: [-6, 5], lean: 8, wide: 5 }], [2.2, { r: [9, 4], l: [-6, 5], lean: 8, wide: 5 }], [3, {}]],
    gatling: [[0, {}], [1, { r: [-4, 4], l: [-4, 4], lean: -2, wide: 4 }], [1.1, { r: [12, 2], l: [-3, 5], lean: 4 }], [1.25, { r: [-3, 5], l: [12, 3], lean: 5 }], [1.4, { r: [12, 1], l: [-3, 5], lean: 4 }], [1.55, { r: [-3, 5], l: [12, 4], lean: 5 }], [1.7, { r: [12, 2], l: [-3, 5], lean: 4 }], [1.85, { r: [-3, 5], l: [12, 2], lean: 5 }], [2, { r: [12, 3], l: [11, 3], lean: 6 }], [3, {}]],
    twist: [[0, {}], [1, { r: [-5, 2], l: [5, 2], lean: -3, crouch: 2, wide: 4 }], [1.4, { r: [8, 0], l: [-6, 5], lean: 3, wide: 4 }], [2.4, { r: [9, 5], l: [-6, 6], lean: 4, wide: 4 }], [3, {}]],
    focus: [[0, {}], [1, { r: [4, 2], l: [4, 2], lean: -1, crouch: 2 }], [1.5, { r: [6, -3], l: [-5, -3], lean: 0, hop: 3 }], [2.4, { r: [5, -4], l: [-4, -4], hop: 2 }], [3, {}]],
    claw: [[0, {}], [1, { r: [-3, -7], l: [4, 5], lean: -3, crouch: 3 }], [1.4, { r: [11, 7], l: [-4, 6], lean: 6, crouch: 1, wide: 4 }], [2.3, { r: [11, 7], l: [-4, 6], lean: 6, wide: 4 }], [3, {}]],
    talon: [[0, {}], [1, { ka: 60, kl: 6, r: [-6, -2], l: [-6, 0], crouch: 3 }], [1.4, { ka: -10, kl: 15, r: [-7, -4], l: [-7, -2], lean: -3, hop: 7 }], [2.2, { ka: 5, kl: 15, r: [-7, -4], l: [-7, -2], lean: -3, hop: 5 }], [3, {}]],
    // Gomu Gomu no Mi: legs and hips; the arms are drawn by rubber.js
    gumpistol: [[0, {}], [0.7, { lean: -2, crouch: 2, wide: 5 }], [1, { lean: -3, crouch: 3, wide: 6 }], [1.05, { lean: 4, crouch: 1, wide: 7 }], [2, { lean: 3, crouch: 1, wide: 6 }], [2.3, { lean: -1, crouch: 0, wide: 3 }], [3, {}]],
    gumgatling: [[0, {}], [1, { lean: 0, crouch: 4, wide: 7 }], [1.1, { lean: 2, crouch: 3, wide: 7 }], [1.78, { lean: 1, crouch: 3, wide: 7 }], [1.9, { lean: -3, crouch: 4, wide: 7 }], [1.96, { lean: 4, crouch: 1, wide: 8 }], [2.2, { lean: 3, crouch: 1, wide: 7 }], [2.6, { lean: 1, crouch: 3, wide: 4 }], [3, {}]],
    gumbazooka: [[0, {}], [0.7, { lean: -3, crouch: 1, wide: 7 }], [1, { lean: -4, crouch: 3, wide: 8 }], [1.2, { lean: 5, crouch: 1, wide: 8 }], [2, { lean: 4, crouch: 1, wide: 7 }], [2.4, { lean: 2, crouch: 4, wide: 5 }], [3, {}]],
    // Gear 2
    jetpistol: [[0, {}], [0.8, { lean: -3, crouch: 4, wide: 7 }], [1, { lean: -3, crouch: 5, wide: 8 }], [1.03, { lean: 6, crouch: 2, wide: 9 }], [2, { lean: 5, crouch: 2, wide: 8 }], [3, {}]],
    jetgatling: [[0, {}], [1, { lean: 3, crouch: 5, wide: 8 }], [1.78, { lean: 5, crouch: 4, wide: 9 }], [1.9, { lean: -3, crouch: 6, wide: 8 }], [1.94, { lean: 7, crouch: 2, wide: 10 }], [2.2, { lean: 5, crouch: 3, wide: 8 }], [3, {}]],
    jetbazooka: [[0, {}], [0.7, { lean: 3, crouch: 3, wide: 8 }], [1, { lean: 4, crouch: 4, wide: 9 }], [1.2, { lean: 5, crouch: 2, wide: 9 }], [2, { lean: -1, crouch: 5, wide: 9 }], [2.6, { lean: 0, crouch: 4, wide: 8 }], [3, {}]],
    gear2on: [[0, {}], [0.45, { lean: 3, crouch: 6, wide: 8 }], [1, { lean: 4, crouch: 6, wide: 9 }], [1.5, { lean: -1, crouch: 0, wide: 6, hop: 2 }], [2.1, { lean: 0, crouch: 2, wide: 7 }], [3, {}]],
    gear2off: [[0, {}], [1, { lean: 2, crouch: 3, wide: 4 }], [2, { lean: 3, crouch: 4, wide: 3 }], [3, {}]],
    // Gear 3: hips and legs under a giant limb
    gear3on: [[0, {}], [0.25, { lean: -2, crouch: 2, wide: 6 }], [1, { lean: -4, crouch: 4, wide: 9 }], [1.6, { lean: 3, crouch: 2, wide: 8 }], [2.1, { lean: 2, crouch: 6, wide: 8 }], [3, {}]],
    gear3off: [[0, {}], [1, { lean: 1, crouch: 4, wide: 5 }], [2.2, { lean: 2, crouch: 3, wide: 4 }], [3, {}]],
    elephantgun: [[0, {}], [3, {}]], // grand.js draws everything
    grizzlymagnum: [[0, {}], [3, {}]], // grand.js draws everything
    redroc: [[0, {}], [3, {}]], // grand.js draws everything
    // Gear 4 Bounceman: bound.js draws the body, here only the first moment of the transformation
    bouncemanon: [[0, {}], [0.12, { lean: -1, crouch: 2, wide: 6 }], [0.4, { lean: -3, crouch: 4, wide: 9 }], [1, { crouch: 4, wide: 9 }], [3, {}]], bouncemanoff: [[0, {}], [3, {}]], konggun: [[0, {}], [3, {}]], kongorgan: [[0, {}], [3, {}]], kingkong: [[0, {}], [3, {}]],
    snakemanon: [[0, {}], [0.2, { lean: 1, crouch: 3, wide: 7 }], [0.5, { lean: 2, crouch: 5, wide: 9 }], [3, {}]], snakemanoff: [[0, {}], [3, {}]], jetculverin: [[0, {}], [3, {}]], blackmamba: [[0, {}], [3, {}]], kingcobra: [[0, {}], [3, {}]],
    // Neko Neko no Mi: neko.js draws everything
    ...Object.fromEntries(['nekopounce', 'nekobarrage', 'nekobite', 'hybpounce', 'hybbarrage', 'hybsavage', 'hybshigan', 'hybgaicho', 'hybroku', 'hybridon', 'hybridoff', 'quakeair', 'quakepunch', 'quakeslam', 'seibagua', 'seidemolition', 'seipressure', 'drgbagua', 'drgtwister', 'drgbreath', 'drgon', 'drgoff', 'azboro', 'azkaifu', 'aztatsu', 'azon', 'azoff'].map((k) => [k, [[0, {}], [3, {}]]])),
    // Gear 5: nika.js draws everything
    ...Object.fromEntries(['gear5on', 'gear5off', 'dawnrocket', 'dawngatling', 'bajrang', 'dawnwhip', 'dawnstamp', 'dawncymbal', 'molepistol', 'gumlightning', 'gigant'].map((k) => [k, [[0, {}], [3, {}]]])),
    // Bara Bara no Mi: the body that stays behind while its parts fly
    barapunch: [[0, {}], [0.55, { r: [-3, -5], l: [5, 4], lean: -2, crouch: 1, wide: 3 }], [1, { r: [-7, -1], l: [6, 3], lean: -4, crouch: 3, wide: 5 }], [1.06, { r: [10, 2], l: [-4, 6], lean: 5, crouch: 1, wide: 6 }], [2, { r: [10, 2], l: [-4, 6], lean: 4, crouch: 1, wide: 5 }], [2.3, { r: [6, 5], l: [1, 7], lean: -1, crouch: 1, wide: 3 }], [3, {}]],
    baraescape: [[0, {}], [3, {}]],
    barafest: [[0, {}], [0.3, { r: [2, 9], l: [2, 9], lean: 0, crouch: 4, wide: 3 }], [1, { r: [5, -7], l: [5, -7], lean: -1, crouch: 0, wide: 3 }], [2, { r: [5, -7], l: [5, -7], lean: 0, wide: 3 }], [2.35, { r: [-2, 9], l: [6, 5], lean: 2, crouch: 5, wide: 5 }], [2.7, { r: [-2, 9], l: [6, 5], lean: 2, crouch: 3, wide: 5 }], [3, {}]],
    // Ope Ope no Mi, ROOM (room.js). The body sinks and leans, one arm goes out, the hand opens; it holds the light still for a moment, then the palm pushes the space open.
    // bare = the right arm does it, held = the left one because the right hand has a weapon. From the front and from behind the arm goes out to the side
    roomon: {
      side: { bare: [[0, {}], [.3, { r: [0, 9], l: [-3, 8], lean: 0, crouch: 2, wide: 3 }], [.62, { r: [6, 7], l: [-5, 6], lean: 3, crouch: 5, wide: 5, openR: 1 }], [1, { r: [9, 4], l: [-6, 5], lean: 4, crouch: 6, wide: 6, openR: 1 }], [1.16, { r: [13, 1], l: [-7, 3], lean: 1, crouch: 4, wide: 7, openR: 1 }], [1.45, { r: [12, 1], l: [-7, 4], lean: 0, crouch: 3, wide: 6, openR: 1 }], [2, { r: [12, 2], l: [-6, 5], lean: 0, crouch: 3, wide: 6, openR: 1 }], [2.55, { r: [5, 7], l: [-2, 8], lean: 0, crouch: 1, wide: 3 }], [3, {}]],
        held: [[0, {}], [.3, { l: [0, 9], r: [-3, 8], ang: 70, lean: 0, crouch: 2, wide: 3 }], [.62, { l: [7, 7], r: [-4, 7], ang: 108, lean: 3, crouch: 5, wide: 5, openL: 1 }], [1, { l: [11, 4], r: [-5, 6], ang: 122, lean: 4, crouch: 6, wide: 6, openL: 1 }], [1.16, { l: [14, 1], r: [-6, 5], ang: 132, lean: 1, crouch: 4, wide: 7, openL: 1 }], [1.45, { l: [13, 1], r: [-6, 5], ang: 126, lean: 0, crouch: 3, wide: 6, openL: 1 }], [2, { l: [13, 2], r: [-5, 6], ang: 118, lean: 0, crouch: 3, wide: 6, openL: 1 }], [2.55, { l: [5, 7], r: [-1, 8], ang: 70, lean: 0, crouch: 1, wide: 3 }], [3, {}]] },
      flat: { bare: [[0, {}], [.3, { r: [-2, 9], l: [-1, 8], lean: 0, crouch: 2, wide: 3 }], [.62, { r: [5, 8], l: [-2, 7], lean: 1, crouch: 5, wide: 5, openR: 1 }], [1, { r: [8, 6], l: [-2, 6], lean: 1, crouch: 6, wide: 6, openR: 1 }], [1.16, { r: [11, 2], l: [-5, 6], lean: -1, crouch: 4, wide: 7, openR: 1 }], [1.45, { r: [10, 2], l: [-4, 7], lean: 0, crouch: 3, wide: 6, openR: 1 }], [2, { r: [10, 3], l: [-4, 7], lean: 0, crouch: 3, wide: 6, openR: 1 }], [2.55, { r: [4, 8], l: [-2, 9], lean: 0, crouch: 1, wide: 3 }], [3, {}]],
        held: [[0, {}], [.3, { l: [2, 9], lean: 0, crouch: 2, wide: 3 }], [.62, { l: [-5, 8], lean: -1, crouch: 5, wide: 5, openL: 1 }], [1, { l: [-8, 6], lean: -1, crouch: 6, wide: 6, openL: 1 }], [1.16, { l: [-11, 2], lean: 1, crouch: 4, wide: 7, openL: 1 }], [1.45, { l: [-10, 2], lean: 0, crouch: 3, wide: 6, openL: 1 }], [2, { l: [-10, 3], lean: 0, crouch: 3, wide: 6, openL: 1 }], [2.55, { l: [-4, 8], lean: 0, crouch: 1, wide: 3 }], [3, {}]] } },
    // Ope Ope no Mi, Shambles (shambles.js): the hand comes up to the chest, two fingers go out toward the other one, a small push, and it is over. bare / held as in ROOM
    shambles: {
      side: { bare: [[0, {}], [.4, { r: [4, 3], l: [-2, 9], lean: -1, crouch: 1, wide: 3, twoR: 1 }], [.75, { r: [10, 0], l: [-3, 8], lean: 0, crouch: 1, wide: 4, twoR: 1 }], [1, { r: [10, -1], l: [-3, 8], lean: 0, crouch: 1, wide: 4, twoR: 1 }], [1.4, { r: [13, 1], l: [-5, 7], lean: 3, crouch: 2, wide: 5, twoR: 1 }], [2, { r: [13, 1], l: [-4, 7], lean: 2, crouch: 2, wide: 5, twoR: 1 }], [2.5, { r: [6, 6], l: [-2, 9], lean: 0, crouch: 1, wide: 3 }], [3, {}]],
        held: [[0, {}], [.4, { l: [4, 3], r: [-3, 8], ang: 84, lean: -1, crouch: 1, wide: 3, twoL: 1 }], [.75, { l: [11, 0], r: [-4, 7], ang: 104, lean: 0, crouch: 1, wide: 4, twoL: 1 }], [1, { l: [11, -1], r: [-4, 7], ang: 108, lean: 0, crouch: 1, wide: 4, twoL: 1 }], [1.4, { l: [14, 1], r: [-6, 6], ang: 122, lean: 3, crouch: 2, wide: 5, twoL: 1 }], [2, { l: [14, 1], r: [-5, 6], ang: 116, lean: 2, crouch: 2, wide: 5, twoL: 1 }], [2.5, { l: [6, 6], r: [-2, 8], ang: 80, lean: 0, crouch: 1, wide: 3 }], [3, {}]] },
      flat: { bare: [[0, {}], [.4, { r: [1, 2], l: [-1, 9], crouch: 1, wide: 3, twoR: 1 }], [.75, { r: [6, -2], l: [-2, 9], crouch: 1, wide: 4, twoR: 1 }], [1, { r: [6, -3], l: [-2, 9], crouch: 1, wide: 4, twoR: 1 }], [1.4, { r: [9, 0], l: [-4, 8], lean: 1, crouch: 2, wide: 5, twoR: 1 }], [2, { r: [9, 0], l: [-3, 8], crouch: 2, wide: 5, twoR: 1 }], [2.5, { r: [3, 7], l: [-1, 9], crouch: 1, wide: 3 }], [3, {}]],
        held: [[0, {}], [.4, { l: [-1, 2], crouch: 1, wide: 3, twoL: 1 }], [.75, { l: [-6, -2], crouch: 1, wide: 4, twoL: 1 }], [1, { l: [-6, -3], crouch: 1, wide: 4, twoL: 1 }], [1.4, { l: [-9, 0], lean: -1, crouch: 2, wide: 5, twoL: 1 }], [2, { l: [-9, 0], crouch: 2, wide: 5, twoL: 1 }], [2.5, { l: [-3, 7], crouch: 1, wide: 3 }], [3, {}]] } },
    stance: [[0, {}], [1, { r: [-3, 9], l: [-3, 9], crouch: 3, wide: 4, lean: 0 }], [1.6, { r: [-5, 5], l: [7, 5], crouch: 1, wide: 5, lean: -1 }], [3, {}]],
  };
  const NUM = ['ang', 'angL', 'angM', 'lean', 'crouch', 'wide', 'ka', 'kl', 'hop', 'openR', 'openL', 'twoR', 'twoL'];
  const ease = (k) => k * k * (3 - 2 * k);
  function mix(a, b, k) {
    const o = {}; for (const h of ['r', 'l']) { const p = a[h] || [1, 10], q = b[h] || [1, 10]; o[h] = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; }
    for (const n of NUM) { const p = a[n], q = b[n]; if (p == null && q == null) continue; if ((n === 'ka' || n === 'kl') && (p == null || q == null)) { if (k > 0.5 ? q != null : p != null) o[n] = k > 0.5 ? q : p; continue; } o[n] = (p || 0) + ((q || 0) - (p || 0)) * k; }
    return o;
  }
  function sample(keys, u, base) { let i = 0; while (i < keys.length - 2 && u >= keys[i + 1][0]) i++; const [ta, a] = keys[i], [tb, b] = keys[i + 1]; const k = Math.max(0, Math.min(1, (u - ta) / (tb - ta || 1))); const full = (p) => (p === keys[0][1] || Object.keys(p).length === 0 ? base : { ...base, ka: null, kl: null, ...p }); return mix(full(a), full(b), u >= 1 && u < 2 ? k : ease(k)); }
  // current pose. p = idle | walk | run | guard | aim | reload | hurt | attack (clip name + u, or a looping preview when there is no clip)
  function pose(style, kind, p, t, clip, u, dir = 1) {
    const set = setOf(style, kind); let o;
    if (p === 'attack') {
      if (!clip) { const list = [...set.light.map((_, i) => 'light' + i), 'heavy', 'skill'], T = 760, i = Math.floor(t / T) % list.length; clip = list[i]; u = ((t % T) / T) * 3; }
      let cast = clip.startsWith('cast:') && CASTS[clip.slice(5)]; if (cast && cast.side) cast = cast[dir & 1 ? 'side' : 'flat'][kind === 'unarmed' || kind === 'knuckles' ? 'bare' : 'held']; /* a gesture with drawings of its own for every side, and for a hand that is busy */ const c = cast ? { keys: cast } : clipOf(set, clip); o = sample(c.keys, u, { ...set.stance, ka: null, kl: null });
      if (c.spin && u >= 1 && u < 2) o.turn = Math.floor((u - 1) * 4 * c.spin) % 4;
      if (u >= 1 && u < 2.25) o.fx = c.fx; o.u = u; return o;
    }
    const still = { ...set.stance }, over = p === 'walk' ? set.walk : p === 'run' ? set.run : p === 'guard' ? set.guard : p === 'aim' ? set.aim : p === 'reload' ? set.reload : null;
    o = { ...still, ...(p === 'walk' || p === 'run' ? { ka: null, kl: null, crouch: 0, wide: 0 } : {}), ...over }; o.r = [...o.r]; o.l = [...o.l];
    const b = Math.sin(t / (o.bounce ? 150 : 420));
    if (p === 'idle' || p === 'aim') { o.r[1] += b * 0.7; o.l[1] += b * 0.7; if (o.ang != null) o.ang += b * 2; if (o.angL != null) o.angL -= b * 2; if (o.sway) o.lean = (o.lean || 0) + Math.sin(t / 520) * 1.6; if (o.bounce) o.bob = b > 0 ? 1 : 0; else o.bob = b > 0.55 ? 1 : 0; }
    if (p === 'walk' || p === 'run') { const f = Math.floor(t / (p === 'run' ? 95 : 140)) % 4; o.leg = [0, 1, 0, -1][f]; o.bob = f % 2; const w = [1, 0, -1, 0][f] * (p === 'run' ? 2 : 1); o.r[0] += w; o.l[0] -= w; if (p === 'run') o.stride = 1; }
    if (p === 'roll') { o.r = [6, 9]; o.l = [5, 10]; o.lean = 4; o.crouch = 6; o.wide = 0; o.ka = o.kl = null; o.bob = 2; }
    if (p === 'jump') { o.r = [6, -2]; o.l = [-5, -1]; o.lean = 1; o.crouch = 3; o.wide = 1; o.ka = o.kl = null; }
    if (p === 'fall') { o.r = [7, -5]; o.l = [-6, -5]; o.lean = -1; o.crouch = 1; o.wide = 4; o.ka = o.kl = null; }
    if (p === 'land') { o.r = [5, 10]; o.l = [-3, 10]; o.lean = 2; o.crouch = 5; o.wide = 5; o.ka = o.kl = null; }
    if (p === 'reload') { const k = Math.sin(t / 90); o.l = [o.l[0] + k * 2, o.l[1] + Math.abs(k) * 3]; }
    if (p === 'guard' && o.wheel) { o.ang = (t / 1.4) % 360; }
    if (p === 'hurt') { const sty = set.gun || set.dash ? 1 : 0; o.lean = sty ? -5 : -4; o.r = [-2, set.stance.r[1] - 4]; o.l = [-3, set.stance.l[1] - 1]; o.crouch = sty ? 1 : 3; o.wide = 3; if (o.ang != null) o.ang -= 45; if (o.angL != null) o.angL += 45; if (o.angM != null) o.angM = -10; o.ka = o.kl = null; }
    return o;
  }
  // ---------- walking and running, for everybody ----------
  // m = the motion of a body: c = phase of the stride (it advances with the ground really covered, so feet never slide), v = speed, lean = push of starting and stopping, turn of the head not included
  const CYCLE = (v) => 25 + .26 * v; // ground covered by one stride (two steps) at that speed
  const stridePower = (v) => Math.max(0, Math.min(1.12, .2 + v * .0082)) * Math.min(1, v / 14);
  function gait(o, m, run, side, back, kind) {
    const a = stridePower(m.v), q = m.c * Math.PI * 2, cs = Math.cos(q), busy = !['unarmed', 'knuckles'].includes(kind), two = ['staff', 'spear', 'greatsword', 'rifle', 'katana3'].includes(kind), fly = Math.max(0, Math.min(1, (m.v - 70) / 45));
    o.ka = o.kl = null; o.leg = 0; o.stride = 0; o.crouch = Math.min(o.crouch || 0, 2); o.amp = a; o.cyc = side ? m.c : null;
    const up = -Math.cos(2 * q - .63); o.bob = Math.max(0, -up) * a * 1.1; o.hop = Math.max(0, up) * a * (.5 + 2.1 * fly); // the weight goes down on each step; when running both feet leave the ground
    o.lean = side ? (o.lean || 0) * a + m.lean : cs * .9 * a; // from the front the hips sway instead
    if (o.r) { // the arm swings against the leg of its own side
      const w = cs * a * (run ? 5.4 : 3.6), kr = busy ? .45 : 1, kl = two ? .3 : 1, trail = o.r[0] < -3 && o.l && o.l[0] < -3 ? .35 : 1;
      if (side) { o.r = [o.r[0] - w * kr * trail, o.r[1] - Math.abs(w) * .22 * kr]; if (o.l) o.l = [o.l[0] + w * kl * trail, o.l[1] - Math.abs(w) * .22 * kl]; }
      else { o.r = [o.r[0], o.r[1] - w * .55 * kr * trail]; if (o.l) o.l = [o.l[0], o.l[1] + w * .55 * kl * trail]; }
      if (busy && o.ang != null) o.ang += cs * a * 5; if (o.angL != null) o.angL -= cs * a * 5;
    }
    o.swing = -cs * a * 1.5;
    if (!side) { const foot = (f) => { f = ((f % 1) + 1) % 1; const pos = f < .5 ? 1 - 4 * f : -1 + 4 * (f - .5), air = f < .5 ? 0 : Math.sin((f - .5) * 2 * Math.PI); return a * (1.35 * (1 - (back ? -pos : pos)) + (2.2 + 1.6 * fly) * air); }; o.lf = [foot(m.c), foot(m.c + .5)]; o.wide = Math.min(1, o.wide || 0); }
    return o;
  }
  // from one pose to the next without a jump: the pose that was on screen melts into the new one. M = the memory of one body
  const SOFT = ['lean', 'crouch', 'wide', 'hop', 'bob', 'body', 'swing', 'amp'], near = (a, b, k) => a + (((b - a + 540) % 360 + 360) % 360 - 180) * k;
  const TIMES = { attack: 55, hurt: 45, roll: 70, jump: 70, land: 45, guard: 80, walk: 120, run: 120, idle: 150, fall: 130 };
  function blend(M, o, key, now) {
    const kind = key.split(':')[0]; if (now - (M.at ?? -1e9) > 220) { M.from = null; M.key = key; } else if (key !== M.key) { M.from = M.out; M.key = key; M.t0 = M.at; M.d = TIMES[kind] || 90; }
    M.at = now; if (M.from) {
      const t = (now - M.t0) / M.d; if (t >= 1) M.from = null; else {
        const k = ease(Math.max(0, t)), A = M.from, q = { ...o }; for (const h of ['r', 'l']) if (o[h] && A[h]) q[h] = [A[h][0] + (o[h][0] - A[h][0]) * k, A[h][1] + (o[h][1] - A[h][1]) * k];
        for (const n of SOFT) q[n] = (A[n] || 0) + ((o[n] || 0) - (A[n] || 0)) * k; for (const n of ['ang', 'angL', 'angM']) if (o[n] != null && A[n] != null) q[n] = near(A[n], o[n], k);
        if (o.cyc == null && A.cyc != null && o.ka == null && !o.lf && k < .75) { q.cyc = A.cyc; q.amp = (A.amp || 0) * (1 - k); } // the last step is finished, not cut
        if (o.lf || A.lf) { const a = A.lf || [0, 0], b = o.lf || [0, 0]; q.lf = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; }
        o = q;
      }
    }
    M.out = o; return o;
  }
  // Gear 2 changes how the body stands and moves, on top of any fighting style: low, leaning forward, never still
  function gear(o, p, t, kind, side, low) {
    const bare = kind === 'unarmed' || kind === 'knuckles', b = Math.sin(t / 105), up = Math.sin(t / 210); o.ka = o.ka ?? null;
    if (low) return Object.assign(o, { lean: side ? 6 : 3, crouch: 4, wide: 6, hop: 0, bob: 0, leg: 0, cyc: side ? 0 : null, lunge: 1, r: bare ? [-8, 3] : o.r, l: [-7, 5] }); // dash: flat to the ground, arms behind
    if (p === 'idle') { const foot = Math.floor(t / 420) % 7 === 5 ? 1 : 0; o.lean = (o.lean || 0) + (side ? 3 : 1); o.crouch = 4 + (b > .3 ? 1 : 0); o.wide = 7 + foot * 2; o.bob = b > .3 ? 0 : 1; if (bare) { o.r = side ? [7, 7 + up] : [3, 8 + up]; o.l = side ? [4, 9 - up] : [-3, 8 - up]; } else { o.r = [o.r[0], o.r[1] + up]; } }
    if (p === 'walk') { const f = Math.floor(t / 95) % 4, w8 = (t / 62) % 8; if (side) { o.cyc = w8 / 8; o.amp = .72; } o.lean = side ? 3 : 2; o.crouch = 3; o.leg = [0, 1.5, 0, -1.5][f]; o.bob = f % 2; const w = [1, 0, -1, 0][f] * 3; if (bare) { o.r = side ? [3 + w, 6] : [2, 7 + w * .5]; o.l = side ? [3 - w, 7] : [-2, 7 - w * .5]; } }
    if (p === 'run') { const f = Math.floor(t / 58) % 6, L = [2.1, 1.2, -.4, -2.1, -1.2, .4][f], r8 = (t / 46) % 8; if (side) { o.cyc = r8 / 8; o.amp = 1.05; } o.lean = side ? 5 : 3; o.crouch = side ? 1 : 3 + (f % 3 === 1 ? 1 : 0); o.leg = L; o.stride = 1; o.bob = f % 3 === 0 ? 0 : 1; o.hop = side ? Math.max(0, -Math.cos(r8 / 8 * Math.PI * 4 - .9)) * 3 : f % 3 === 0 ? 2 : 0; if (side) o.bob = 0; const w = side ? -Math.sin((r8 / 8 + .19) * Math.PI * 2) * 8 : -L * 3.6; if (bare) { o.r = side ? [w, 5 - Math.abs(w) * .25] : [2, 5 + w * .7]; o.l = side ? [-w, 6 - Math.abs(w) * .25] : [-2, 5 - w * .7]; } else o.l = side ? [-w, 6] : [-2, 5 - w * .7]; }
    if (p === 'guard') { o.crouch = 4; o.wide = 7; } if (p === 'hurt') { o.lean = -6; o.crouch = 4; o.wide = 6; }
    return o;
  }
  // Gear 3: slow feet, a body that balances a weight. Arms are drawn by rubber.js
  function heavy(o, p, t, side, low) {
    if (low) return Object.assign(o, { lean: 3, crouch: 5, wide: 9, hop: 0, leg: 0, bob: 0, cyc: null });
    if (p === 'idle') { const f = Math.floor(t / 1900) % 3 === 2 ? 1 : 0; o.lean = side ? 1 : 0; o.crouch = 3 + (Math.sin(t / 530) > .2 ? 1 : 0); o.wide = 7 + f * 2; o.bob = Math.sin(t / 530) > .2 ? 0 : 1; }
    if (p === 'walk') { const v = (t / 150) % 8, w = Math.floor(v); o.lean = side ? 3 : 1; o.crouch = 3; o.leg = [0, 1, 0, -1][w >> 1]; if (side) { o.cyc = v / 8; o.amp = .55; } o.bob = 1 + Math.sin(v / 8 * Math.PI * 4); }
    if (p === 'run') { const v = (t / 84) % 8, w = Math.floor(v); o.lean = side ? 3 : 1; o.crouch = 2; o.leg = [0, 1.6, 0, -1.6][w >> 1]; if (side) { o.cyc = v / 8; o.amp = .85; } o.bob = Math.max(0, Math.sin(v / 8 * Math.PI * 4)) * 2; o.hop = Math.max(0, -Math.sin(v / 8 * Math.PI * 4)) * 2; }
    if (p === 'guard') { o.crouch = 5; o.wide = 9; } if (p === 'hurt') { o.lean = -4; o.crouch = 5; o.wide = 8; }
    o.ka = o.kl = null; return o;
  }
  // how long one stride lasts, in the clock of gear() and heavy()
  const CLOCK = { gear2: { walk: 496, run: 368 }, gear3: { walk: 1200, run: 672 } };
  return { gear, heavy, gait, blend, CYCLE, CLOCK, SETS, CASTS, setId, setOf, clipOf, pose };
})();
