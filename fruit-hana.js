// Mare dei Sogni: the Hana Hana no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-hana-), through FRUITKIT.add: see docs/fruits/hana.md
// Built so far: the four hits of M1 and the right click. Then Z, Seis Fleur: Clutch, X, Gigante Fleur, and C, Mil Fleur. And the passive. Each part was shown to Nick and approved before the next. The arms are Nick's own pictures (fruit-hana-art.js)
'use strict';
(() => {
  const K = window.FRUITKIT;

  // ================= rules =================
  // M1. 1: an arm blooms out of the ground before whoever stands in front of you and strikes upwards. 2: a second one blooms halfway to them, stands up and snaps forward at head height. 3: a long one blooms behind them and shoots back into them. 4: two big ones grow under them and close
  // right click: one slow heavy blow, a pillar of braided arms that shoots up under them
  const HEAVY = { wu: .42, act: .12, rec: .44, m: 2.2, stam: 26, stag: 40, knock: 34, range: 62, arc: 70, lunge: 0 };
  const M1 = [{ wu: .16, act: .08, rec: .26, m: .9, stam: 8, stag: 8, knock: 3, range: 58, arc: 80, lunge: 0 }, { wu: .2, act: .08, rec: .28, m: 1.0, stam: 9, stag: 12, knock: 6, range: 58, arc: 80, lunge: 0 }, { wu: .18, act: .1, rec: .3, m: 1.1, stam: 10, stag: 16, knock: 4, range: 58, arc: 90, lunge: 0 }, { wu: .26, act: .1, rec: .36, m: 1.35, stam: 14, stag: 28, knock: 40, range: 58, arc: 110, lunge: 0, last: true }];
  const ART = ['arm', 'hook', 'palm', 'clasp', 'braid', 'linked', 'giant']; // the picture of each hit, then of the right click (number 4), of Z (5) and of X (6)
  const nOf = (p) => (p.state === 'attack' && p.move && /^cast:hana([1-5]|_[zxc])$/.test(p.move.clip || '') ? ({ z: 5, x: 6, c: 7 }[p.move.clip.slice(-1)] ?? +p.move.clip.slice(-1) - 1) : -1);
  const casts = { hana1: [[0, {}], [.6, { r: [2, 0], l: [6, 1], lean: -1, crouch: 1, wide: 2 }], [1, { r: [5, -2], l: [7, -1], lean: -1, crouch: 1, wide: 2 }], [1.5, { r: [6, -3], l: [7, -2], wide: 2 }], [2.3, { r: [6, -3], l: [7, -2], wide: 2 }], [3, {}]] };
  casts.hana3 = [[0, {}], [.6, { r: [1, -1], l: [3, -1], lean: -2, crouch: 2, wide: 3 }], [1, { r: [-1, 0], l: [2, 0], lean: -3, crouch: 2, wide: 3 }], [1.25, { r: [10, 1], l: [11, 2], lean: 4, wide: 4 }], [2.3, { r: [10, 2], l: [11, 3], lean: 4, wide: 4 }], [3, {}]];
  casts.hana4 = [[0, {}], [.6, { r: [2, -6], l: [4, -6], lean: -2, crouch: 2, wide: 3 }], [1, { r: [1, -10], l: [3, -10], lean: -3, crouch: 1, wide: 4 }], [1.3, { r: [8, -2], l: [5, -2], lean: 2, crouch: 3, wide: 4 }], [2.4, { r: [8, -1], l: [5, -1], lean: 2, crouch: 3, wide: 4 }], [3, {}]];
  casts.hana5 = [[0, {}], [.55, { r: [3, 2], l: [6, 3], lean: 1, crouch: 2, wide: 3 }], [1, { r: [2, 3], l: [5, 4], lean: 2, crouch: 4, wide: 4 }], [1.2, { r: [4, -11], l: [6, -11], lean: -3, wide: 4 }], [2.3, { r: [4, -10], l: [6, -10], lean: -2, wide: 4 }], [3, {}]];
  casts.hana_z = [[0, {}], [.6, { r: [-1, -4], l: [8, -4], lean: -1, crouch: 1, wide: 2 }], [1, { r: [-2, -5], l: [9, -5], lean: -1, crouch: 1, wide: 3 }], [1.55, { r: [-2, -5], l: [9, -5], crouch: 1, wide: 3 }], [1.75, { r: [-4, -1], l: [11, -1], lean: 2, crouch: 3, wide: 4 }], [2.3, { r: [-4, -1], l: [11, -1], lean: 2, crouch: 3, wide: 4 }], [3, {}]];
  casts.hana_zz = [[0, {}], [.6, { r: [-1, -6], l: [9, -6], lean: -2, crouch: 2, wide: 3 }], [1, { r: [-2, -8], l: [10, -8], lean: -2, crouch: 1, wide: 4 }], [1.75, { r: [-2, -9], l: [10, -9], lean: -2, crouch: 1, wide: 4 }], [1.83, { r: [8, -2], l: [5, -2], lean: 3, crouch: 4, wide: 5 }], [2.5, { r: [8, -1], l: [5, -1], lean: 2, crouch: 3, wide: 4 }], [3, {}]];
  casts.hana_xx = [[0, {}], [.6, { r: [-3, 2], l: [11, 2], lean: -1, crouch: 4, wide: 5 }], [1, { r: [-4, -7], l: [12, -7], lean: -3, crouch: 1, wide: 5 }], [1.18, { r: [8, 1], l: [6, 1], lean: 3, crouch: 3, wide: 5 }], [1.32, { r: [-4, -7], l: [12, -7], lean: -3, crouch: 1, wide: 5 }], [1.44, { r: [8, 1], l: [6, 1], lean: 3, crouch: 3, wide: 5 }], [1.64, { r: [-4, -9], l: [12, -9], lean: -4, crouch: 0, wide: 5 }], [1.75, { r: [10, 3], l: [8, 3], lean: 5, crouch: 5, wide: 7 }], [2.4, { r: [8, 3], l: [7, 3], lean: 3, crouch: 4, wide: 6 }], [3, {}]];
  casts.hana_x = [[0, {}], [.5, { r: [0, -7], l: [8, -7], lean: -1, crouch: 2, wide: 3 }], [1, { r: [-2, -12], l: [10, -12], lean: -3, wide: 4 }], [1.3, { r: [-2, -12], l: [10, -12], lean: -3, wide: 4 }], [1.6, { r: [8, 3], l: [11, 4], lean: 4, crouch: 4, wide: 5 }], [2.4, { r: [8, 3], l: [11, 4], lean: 3, crouch: 3, wide: 4 }], [3, {}]];
  casts.hana_c = [[0, {}], [.5, { r: [2, -3], l: [6, -3], crouch: 2, wide: 3 }], [1, { r: [-1, -6], l: [9, -6], lean: -2, crouch: 1, wide: 4 }], [1.8, { r: [-1, -6], l: [9, -6], lean: -2, crouch: 1, wide: 4 }], [1.95, { r: [0, 2], l: [8, 2], lean: 2, crouch: 4, wide: 5 }], [2.4, { r: [0, 2], l: [8, 2], lean: 2, crouch: 4, wide: 5 }], [3, {}]];
  casts.hana2 = [[0, {}], [.6, { r: [3, -5], l: [5, -4], lean: -2, crouch: 1, wide: 2 }], [1, { r: [2, -8], l: [4, -7], lean: -3, crouch: 1, wide: 3 }], [1.3, { r: [8, 3], l: [9, 4], lean: 3, crouch: 2, wide: 3 }], [2.3, { r: [8, 4], l: [9, 5], lean: 3, crouch: 2, wide: 3 }], [3, {}]];
  // Z, Seis Fleur: Clutch: six arms bloom round one enemy you can see, hold them, then bend them over and wrench
  // reach = how far away they may stand · wrench = seconds from the catch to the wrench · grab = the share of the damage and of the posture that the catch takes
  const Z = { reach: 200, wrench: .35, grab: .2, hold: 1 };
  function prey(W, reach = Z.reach) {
    const p = W.player; let best = null, bs = 1e9; const c = Math.cos(p.face), s = Math.sin(p.face);
    for (const t of W.targets()) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy); if (d > reach + (t.r || 6) || !W.clear(p.x, p.y, t.x, t.y)) continue; const score = t === p.lock ? -1 : (dx * c + dy * s) > d * .5 ? d : d + 1000; if (score < bs) { bs = score; best = t; } }
    return best;
  }
  function clutch(p, m, dt, W) {
    if (p.t < m.wu) { const t = m.prey && m.prey.alive !== false ? m.prey : (m.prey = prey(W)); if (t) { p.hanaAt = [t.x, t.y + 4]; p.face = Math.atan2(t.y - p.y, t.x - p.x); } return; }
    const t = m.prey; if (!t || t.alive === false) return; const a = Math.atan2(t.y - p.y, t.x - p.x);
    if (!m.got) { m.got = 1; W.damage(t, { ...m, m: Z.grab, stag: m.stag * Z.grab, knock: .1, grab: 1 }, a); }
    if (!m.done && p.t >= m.wu + Z.wrench) { m.done = 1; if (Math.hypot(t.x - p.hanaAt[0], t.y + 4 - p.hanaAt[1]) < 34) { W.damage(t, { ...m, m: 1 - Z.grab, stag: m.stag * (1 - Z.grab) }, a); W.shake(6); W.freeze(.08); } } // a captain who broke out and left is not wrenched
  }
  // X, Gigante Fleur: one giant arm rises beside whoever you aim at and falls on them, and on everything along its length
  // reach = how far away they may stand · span = the pixels the fallen arm covers · half = half the width of that strip · land = how far along the strip the one aimed at stands · fall = seconds from the end of the rise to the ground
  const X = { reach: 220, span: 130, half: 30, land: 80, fall: .18 };
  function gigante(p, m, dt, W) {
    if (p.t < m.wu) {
      const t = m.prey && m.prey.alive !== false ? m.prey : (m.prey = prey(W, X.reach));
      if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x); const side = Math.cos(p.face) < 0 ? -1 : 1;
      p.hanaAt = t ? [t.x - side * X.land, t.y + 4] : [p.x + side * 20, p.y + 4]; return;
    }
    if (m.done || p.t < m.wu + X.fall) return; m.done = 1; const [x, y] = p.hanaAt, side = Math.cos(p.face) < 0 ? -1 : 1;
    for (const t of W.targets()) { const along = (t.x - x) * side, r = t.r || 6; if (along < -r || along > X.span + r || Math.abs(t.y + 4 - y) > X.half + r) continue; W.damage(t, { ...m, m: 1 }, side > 0 ? 0 : Math.PI); }
    W.shake(10); W.freeze(.1);
  }
  // C, Mil Fleur: a whole field of arms round whoever you aim at. It grabs at everyone in it again and again, slows them, and then all of it strikes at once
  // reach = how far away its middle may be · rx, ry = half the width and depth of the field · ticks = seconds (after it has grown) of the small blows · tick = the share of each · last = the second of the great one
  const C = { reach: 240, ahead: 90, rx: 140, ry: 80, ticks: [.12, .3, .48, .66], tick: .1, last: .86, slow: 1.5 };
  function milFleur(p, m, dt, W) {
    if (p.t < m.wu) {
      const t = m.prey && m.prey.alive !== false ? m.prey : (m.prey = prey(W, C.reach)); if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x);
      p.hanaAt = t ? [t.x, t.y + 4] : [p.x + Math.cos(p.face) * C.ahead, p.y + Math.sin(p.face) * C.ahead + 4]; return;
    }
    const q = p.t - m.wu, [x, y] = p.hanaAt, inside = (t) => ((t.x - x) / (C.rx + (t.r || 6))) ** 2 + ((t.y + 4 - y) / (C.ry + (t.r || 6))) ** 2 <= 1;
    const blowAt = (share, last) => { for (const t of W.targets()) if (inside(t)) W.damage(t, { ...m, m: share, stag: m.stag * share, knock: last ? 24 : .1, mil: 1 }, Math.atan2(t.y + 4 - y, t.x - x)); };
    m.n = m.n || 0; if (m.n < C.ticks.length && q >= C.ticks[m.n]) { m.n++; blowAt(C.tick, false); W.shake(2); }
    if (!m.done && q >= C.last) { m.done = 1; blowAt(1 - C.tick * C.ticks.length, true); W.shake(12); W.freeze(.12); }
  }
  // the clusters of the field: where each stands (from the middle, in halves of the width and depth) and when it comes up
  const FIELD = [[0, 0, 0], [-.42, -.6, .1], [.46, -.62, .18], [-.92, -.06, .28], [.92, .04, .36], [-.46, .66, .46], [.44, .68, .56]];
  // which drawing a cluster shows: it sprouts, then grabs and pounds on its own beat until all of them strike together and sink
  function beat(t, wu, born) {
    const q = t - wu; if (q >= C.last) { const k = q - C.last; return k < .1 ? 8 : k < .34 ? 9 : k < .46 ? 4 : k < .58 ? 10 : 11; }
    if (q >= C.last - .14) return 7; const age = t - born * wu * .8; if (age < 0) return -1; if (age < .28) return Math.floor(age / .07); // 0..3
    return [4, 5, 6, 7, 8, 9][Math.floor((age - .28) / .09) % 6];
  }
  // passive: eyes can bloom anywhere, so nothing comes from behind unseen. take = the share of such a blow that still lands
  const EYES = { take: .85, behind: -.3 };
  function eyes(e, dmg, poise, p) {
    if (!e || !Number.isFinite(e.x)) return undefined; const d = Math.hypot(e.x - p.x, e.y - p.y); if (!d || ((e.x - p.x) * Math.cos(p.face) + (e.y - p.y) * Math.sin(p.face)) / d > EYES.behind) return undefined;
    BOOM.push({ x: p.x - Math.cos(p.face) * 10, y: p.y, at: performance.now(), eyes: 1 }); return { dmg: dmg * EYES.take, poise };
  }
  // where the arm comes out: under the nearest enemy the blow can reach, otherwise a little way ahead
  function spot(p, n, W) {
    let best = null, bd = 1e9; const c = Math.cos(p.face), s = Math.sin(p.face);
    for (const t of W.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < M1[0].range + t.r && ((t.x - p.x) * c + (t.y - p.y) * s) > d * .65 && d < bd) { bd = d; best = t; } }
    // the pillar comes up right under them
    if (n === 4) return best ? [best.x - (c < 0 ? -1 : 1) * 6, best.y + 4] : [p.x + c * 42, p.y + s * 42 + 4];
    // the first arm comes out just before them, the second halfway, so that it does not cover you
    if (n === 0) return best ? [best.x - (c < 0 ? -1 : 1) * 15, best.y + 3] : [p.x + c * 38, p.y + s * 38];
    // the third comes from the far side and points back at you: nothing of it stands between you and them
    if (n === 2) { const side = c < -.01 ? -1 : 1; return best ? [best.x + side * 48, best.y + 4] : [p.x + c * 40 + side * 48, p.y + s * 40 + 4]; }
    if (n === 3) { const side = c < -.01 ? -1 : 1; return best ? [best.x - side * 6, best.y + 4] : [p.x + c * 38 - side * 3, p.y + s * 38 + 4]; }
    const d = best ? Math.hypot(best.x - p.x, best.y - p.y) : 42, a = best ? Math.atan2(best.y - p.y, best.x - p.x) : p.face, far = Math.max(22, d * .55); return [p.x + Math.cos(a) * far, p.y + Math.sin(a) * far + 3];
  }

  // ================= pictures =================
  // the sheet, in the skin of the pirate: the three tones of the picture and its edge take the pirate's colour
  const sheets = {}, skins = new Map();
  const TONES = { '248,200,144': 0, '208,120,56': -.24, '128,56,32': -.45, '88,40,24': -.62 };
  function arms(name, skin) {
    let sheet = sheets[name]; if (!sheet) { sheet = sheets[name] = new Image(); sheet.src = window.HANAART[name].src; } if (!sheet.complete || !sheet.width) return null;
    let c = skins.get(name + skin); if (c) return c; c = document.createElement('canvas'); c.width = sheet.width; c.height = sheet.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(sheet, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, ink = Object.fromEntries(Object.entries(TONES).map(([k, a]) => [k, parseInt(window.PX.shade(skin, a).slice(1), 16)]));
    for (let i = 0; i < d.length; i += 4) { const v = ink[d[i] + ',' + d[i + 1] + ',' + d[i + 2]]; if (d[i + 3] && v !== undefined) { d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255; } }
    g.putImageData(im, 0, 0); skins.set(name + skin, c); return c;
  }
  // which of the seven pictures: it blooms during the wind-up, strikes when the damage lands, and goes back during the recovery
  function frameOf(n, m, t) {
    const k = (t - m.wu - m.act) / m.rec; if (k >= 1) return -1;
    if (n === 1) { if (t < m.wu) return t < m.wu * .3 ? 0 : t < m.wu * .55 ? 1 : 2; if (t < m.wu + m.act) return 3; return k < .4 ? 4 : k < .6 ? 3 : k < .8 ? 2 : 1; }
    if (n === 2) { if (t < m.wu) return t < m.wu * .55 ? 0 : 1; if (t < m.wu + m.act) return t < m.wu + m.act * .5 ? 2 : 3; return k < .4 ? 4 : k < .65 ? 5 : k < .85 ? 1 : 0; }
    if (n === 6) { if (t < m.wu) return t < m.wu * .3 ? 0 : t < m.wu * .5 ? 1 : t < m.wu * .75 ? 2 : 3; const q = t - m.wu; if (q < .1) return 4; if (q < X.fall) return 5; if (q < X.fall + .16) return 6; if (t < m.wu + m.act + m.rec * .4) return 7; return k < .7 ? 8 : 9; }
    if (n === 5) { if (t < m.wu) return Math.min(2, Math.floor(t / m.wu * 3)); const q = t - m.wu; if (q < Z.wrench) return 3; if (t < m.wu + m.act) return q < Z.wrench + .06 ? 4 : q < Z.wrench + .14 ? 5 : 6; return k < .25 ? 4 : k < .5 ? 2 : k < .75 ? 1 : 0; }
    if (n === 4) { if (t < m.wu) return t < m.wu * .55 ? 0 : t < m.wu * .8 ? 1 : 2; if (t < m.wu + m.act) return t < m.wu + m.act * .5 ? 3 : 4; return k < .4 ? 4 : k < .6 ? 5 : k < .8 ? 6 : 7; }
    if (n === 3) { if (t < m.wu) return t < m.wu * .3 ? 0 : t < m.wu * .6 ? 1 : 2; if (t < m.wu + m.act) return t < m.wu + m.act * .5 ? 3 : 4; return k < .45 ? 5 : k < .65 ? 2 : k < .85 ? 1 : 0; }
    if (t < m.wu) return Math.min(2, Math.floor(t / m.wu * 3)); if (t < m.wu + m.act) return 3; return k < .3 ? 4 : k < .65 ? 5 : 6;
  }
  function draw(g, p, at, W) {
    const h = nOf(p), n = frameOf(h, p.move, p.t), img = arms(ART[h], p.hanaSkin || '#e9b98f'), A = window.HANAART[ART[h]]; if (n < 0 || !img) return;
    const even = (v) => Math.round(v / 2) * 2, x = even(at[0]), y = even(at[1]), rise = h === 0 && p.t > p.move.wu - .05 && p.t < p.move.wu + .08 ? 4 : 0;
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); if (h === 2 ? Math.cos(p.face) >= -.01 : Math.cos(p.face) < 0) g.scale(-1, 1); const put = (i, up = 0) => g.drawImage(img, i * A.w, 0, A.w, A.h, -(A.ax ?? A.w / 2) * 2, -A.h * 2 - up, A.w * 2, A.h * 2); if (h === 1) put(5); put(n, rise); // petals stay at the root of the second arm
    if (h === 5 && p.t >= p.move.wu + Z.wrench && p.t < p.move.wu + Z.wrench + .07) { g.globalCompositeOperation = 'lighter'; put(n, rise); g.globalCompositeOperation = 'source-over'; } // the six flash white as they wrench
    if (h === 4 && p.t >= p.move.wu) { const k = (p.t - p.move.wu - p.move.act) / p.move.rec; if (k < .7) put(p.t < p.move.wu + p.move.act ? 8 : k < .35 ? 9 : 10, k < .35 ? 0 : 6); }
    g.restore();
  }
  // ---------- petals and the blow of Clutch ----------
  // the petals are Nick's too. Everything here follows from the clock of the move, so a friend sees the same
  let petalImg = null; const BOOM = [];
  const even = (v) => Math.round(v / 2) * 2, rnd = (i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };
  function petal(g, i, x, y, size = 1) {
    const A = window.HANAART.petals; if (!petalImg) { petalImg = new Image(); petalImg.src = A.src; } if (!petalImg.complete || !petalImg.width) return;
    const w = A.w * 2 * size; g.drawImage(petalImg, (i % A.n) * A.w, 0, A.w, A.h, even(x - w / 2), even(y - w / 2), w, w);
  }
  // a flat ring on the ground, made of square pixels
  function ring(g, x, y, r, color, size = 2) { g.fillStyle = color; const n = Math.max(12, Math.round(r * 1.1)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; g.fillRect(even(x + Math.cos(a) * r), even(y + Math.sin(a) * r * .45), size, size); } }
  // before the wrench: petals whirl in from all round, then climb round whoever is held. front = the half of the whirl that passes before them
  function whirl(g, p, at, front) {
    const q = p.t - p.move.wu, [x, y] = at;
    if (q < 0) { const k = p.t / p.move.wu; if (!front) { ring(g, x, y - 2, 44 - 22 * k, '#e83090'); if (k > .5) ring(g, x, y - 2, 34 - 16 * k, '#ffb0d8'); } }
    for (let i = 0; i < 18; i++) {
      const k = q < 0 ? p.t / p.move.wu : 1, a = rnd(i) * 7 + p.t * (7 + rnd(i + 40) * 3), r = q < 0 ? 22 + (1 - k) * (40 + rnd(i + 9) * 34) : 20 + rnd(i + 9) * 18 + (q < .1 ? (.1 - q) * 160 : 0);
      if ((Math.sin(a) > 0) !== front) continue;
      const up = q < 0 ? rnd(i + 20) * 30 * k : (rnd(i + 20) * 56 + q * 90) % 56;
      petal(g, i, x + Math.cos(a) * r, y + Math.sin(a) * r * .4 - up, i % 5 ? 1 : 1.5);
    }
  }
  // the wrench: a flash, two rings that run over the ground, streaks, and a great burst of petals that sinks slowly
  function boom(g, b, age) {
    const x = b.x, y = b.y;
    if (age < .24) { const k = age / .24; ring(g, x, y - 2, 14 + k * 62, '#ffffff', 4); ring(g, x, y - 2, 8 + k * 44, '#e83090', 4); }
    if (age < .2) { g.fillStyle = age < .1 ? '#ffffff' : '#ffb0d8'; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + .2, r0 = 22 + age * 260 + rnd(i) * 8; for (let j = 0; j < (i % 2 ? 4 : 7); j++) g.fillRect(even(x + Math.cos(a) * (r0 + j * 4)), even(y - 24 + Math.sin(a) * (r0 + j * 4) * .7), 4, 4); } }
    if (age < .09) { g.fillStyle = '#ffffff'; for (const [w, h] of [[36, 8], [8, 36], [20, 20]]) g.fillRect(even(x - w / 2), even(y - 26 - h / 2), w, h); }
    for (let i = 0; i < 34; i++) {
      if (age > .55 + rnd(i + 60) * .55) continue;
      const a = rnd(i) * Math.PI * 2, far = (26 + rnd(i + 11) * 58) * (1 - Math.exp(-age * 7)), up = 24 + (rnd(i + 22) * 46 - 8) * (1 - Math.exp(-age * 7)) - age * age * 34;
      petal(g, i + Math.floor(age * 9), x + Math.cos(a) * far + Math.sin(age * 9 + i) * 3, y + Math.sin(a) * far * .4 - Math.max(0, up), i % 4 ? 1 : 1.5);
    }
  }
  // the giant lands: a white crash along the whole arm, rings at three places, dust, and petals thrown up from end to end
  function slam(g, b, age) {
    const { x, y, side } = b, at = (d) => x + side * d;
    if (age < .3) { const k = age / .3; for (const [d, big] of [[30, 34], [75, 44], [120, 58]]) { ring(g, at(d), y - 2, 10 + k * big, '#ffffff', 4); ring(g, at(d), y - 2, 4 + k * big * .7, '#e83090', 4); } }
    if (age < .16) { g.fillStyle = age < .08 ? '#ffffff' : '#ffb0d8'; for (let i = 0; i < 22; i++) { const d = 4 + i * 6, h = (18 + rnd(i) * 40) * (1 - age * 3); for (let j = 0; j < h; j += 4) g.fillRect(even(at(d) + (rnd(i + 5) - .5) * j * .5), even(y - 8 - j), 4, 4); } }
    if (age < .7) for (let i = 0; i < 40; i++) { const k = age / .7; if (rnd(i + 70) < k) continue; const d = rnd(i) * X.span, up = rnd(i + 1) > .5 ? 1 : -1; g.fillStyle = i % 3 ? '#e8d8b0' : '#c8ac80'; const sz = i % 5 ? 4 : 6; g.fillRect(even(at(d) + (rnd(i + 2) - .5) * 50 * k), even(y + up * (4 + rnd(i + 3) * 20) * (.3 + k) - 12 * k), sz, sz); }
    for (let i = 0; i < 60; i++) {
      if (age > .6 + rnd(i + 60) * .6) continue;
      const d = rnd(i) * (X.span + 16) - 8, up = 14 + (20 + rnd(i + 22) * 62) * (1 - Math.exp(-age * 6)) - age * age * 40;
      petal(g, i + Math.floor(age * 9), at(d) + Math.sin(age * 7 + i) * 6 + (rnd(i + 8) - .5) * 60 * age, y + (rnd(i + 9) - .5) * 30 - Math.max(0, up), i % 4 ? 1 : 1.5);
    }
  }
  // while the giant grows, petals whirl round its root
  function grow(g, p, at, front) {
    const k = p.t / p.move.wu, [x, y] = at; if (!front) { ring(g, x, y - 2, 50 - 24 * k, '#e83090', 4); if (k > .4) ring(g, x, y - 2, 36 - 14 * k, '#ffb0d8'); }
    for (let i = 0; i < 24; i++) { const a = rnd(i) * 7 + p.t * (8 + rnd(i + 40) * 3); if ((Math.sin(a) > 0) !== front) continue; const r = 14 + (1 - k) * 40 + rnd(i + 9) * 20; petal(g, i, x + Math.cos(a) * r, y + Math.sin(a) * r * .4 - rnd(i + 20) * 100 * k, i % 5 ? 1 : 1.5); }
  }
  // the field: rings on the ground, the clusters sorted among the bodies, petals raining over all of it
  function field(add, g, p, at) {
    const [x, y] = at, t = p.t, wu = p.move.wu, q = t - wu, img = arms('crowd', p.hanaSkin || '#e9b98f'), A = window.HANAART.crowd; if (!img) return;
    add(y - C.ry - 20, () => { // on the ground, under everyone
      const k = Math.min(1, t / wu); if (q >= C.last + .4) return; ring(g, x, y, C.rx * k, '#e83090', 4); if (k > .5) ring(g, x, y, C.rx * (k - .18), '#ffb0d8');
      if (q >= 0 && q < C.last) ring(g, x, y, C.rx * ((q * 2.2) % 1), '#ff70b8');
    });
    FIELD.forEach(([fx, fy, born], i) => {
      const n = beat(t, wu, born); if (n < 0) return; const cx = even(x + fx * C.rx * .82), cy = even(y + fy * C.ry * .9), flip = i % 2 ? -1 : 1, white = q >= C.last && q < C.last + .08;
      add(Math.abs(cx - p.x) < 52 && cy > p.y - 4 && cy < p.y + 56 ? p.y - 2 : cy, () => { g.save(); /* never in front of the one who calls them */ g.imageSmoothingEnabled = false; g.translate(cx, cy); g.scale(flip, 1); const put = () => g.drawImage(img, n * A.w, 0, A.w, A.h, -A.w, -A.h * 2, A.w * 2, A.h * 2); put(); if (white) { g.globalCompositeOperation = 'lighter'; put(); } g.restore(); });
    });
    add(y + C.ry + 30, () => { // over everyone: the petals
      if (q >= C.last) return; const k = Math.min(1, t / wu);
      for (let i = 0; i < 64; i++) { const a = rnd(i) * 7 + t * (1.5 + rnd(i + 3) * 2), r = Math.sqrt(rnd(i + 5)), fall = (rnd(i + 7) * 90 + t * (40 + rnd(i + 2) * 40)) % 90; if (rnd(i + 1) > k) continue; petal(g, i, x + Math.cos(a) * r * C.rx * 1.05, y + Math.sin(a) * r * C.ry - 90 + fall, i % 5 ? 1 : 1.5); }
    });
  }
  // and its last blow: a flash at every cluster, rings that run out to the edge, and petals thrown up everywhere
  function burst(g, b, age) {
    const { x, y } = b;
    if (age < .34) { const k = age / .34; ring(g, x, y, 20 + k * C.rx * 1.15, '#ffffff', 6); ring(g, x, y, 10 + k * C.rx * .85, '#e83090', 4); ring(g, x, y, 6 + k * C.rx * .55, '#ffb0d8', 4); }
    FIELD.forEach(([fx, fy], i) => { const cx = x + fx * C.rx * .82, cy = y + fy * C.ry * .9; if (age < .14) { g.fillStyle = age < .07 ? '#ffffff' : '#ffb0d8'; for (let j = 0; j < 5; j++) { const h = 26 + rnd(i * 7 + j) * 34; for (let d = 0; d < h; d += 4) g.fillRect(even(cx - 24 + j * 12), even(cy - 6 - d - age * 120), 4, 4); } } });
    for (let i = 0; i < 90; i++) {
      if (age > .7 + rnd(i + 60) * .7) continue;
      const a = rnd(i) * Math.PI * 2, r = Math.sqrt(rnd(i + 5)) * (1 + age * .5), up = 18 + (24 + rnd(i + 22) * 70) * (1 - Math.exp(-age * 5)) - age * age * 36;
      petal(g, i + Math.floor(age * 9), x + Math.cos(a) * r * C.rx + Math.sin(age * 6 + i) * 6, y + Math.sin(a) * r * C.ry - Math.max(0, up), i % 4 ? 1 : 1.5);
    }
  }
  function glance(g, b, age) { if (age < .4) for (let i = 0; i < 10; i++) petal(g, i, b.x + Math.cos(i * .63) * (6 + age * 44), b.y - 24 + Math.sin(i * .63) * (6 + age * 30) + age * age * 60); }
  function sounds(p, mine, W) {
    const near = mine || Math.hypot(p.x - W.player.x, p.y - W.player.y) < 300, blow = { 'cast:hana_z': Z.wrench, 'cast:hana_x': X.fall, 'cast:hana_c': C.last }[p.move.clip], at = p.t < p.move.wu ? 1 : blow && p.t >= p.move.wu + blow ? 3 : 2, was = p.hanaT || 0; if (p.t < (p.hanaLast ?? 9)) p.hanaT = 0; p.hanaLast = p.t;
    if (near && at > (p.hanaT || 0)) { if (at === 1) { W.tone(520, .09, 'triangle', .05, 300); W.tone(780, .1, 'triangle', .035, 300, .05); W.noise(.12, .05, 3200); } else if (at === 2) { W.noise(.07, .09, 900); W.tone(150, .09, 'square', .05, -60); } else { W.noise(.12, .14, 500); W.tone(90, .22, 'square', .09, -40); W.tone(1400, .04, 'square', .05, -700); if (p.move.clip === 'cast:hana_x') { W.noise(.5, .2, 110); W.noise(.25, .14, 900); W.tone(56, .5, 'sine', .22, -30); } if (p.move.clip === 'cast:hana_c') { W.noise(.7, .22, 100); W.noise(.4, .14, 700); W.tone(48, .7, 'sine', .24, -20); W.tone(330, .4, 'triangle', .06, 500); } } p.hanaT = at; }
    return was;
  }

  // ================= awakened: the form key. Z becomes the Slap Storm (the look Nick picked) =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (q, me) => (q === me ? q.awake > 0 : !!(q.fk && q.fk[2]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const top = (window.COMBAT.FRUITS.hana.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < top ? `Awakening: needs Flower mastery ${top} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0]; BOOM.push({ x: p.x, y: p.y, at: performance.now(), eyes: 1 });
    W.floater(p.x, p.y - 70, 'AWAKENING', '#ff78be', true); W.shake(12); W.freeze(.08); W.noise(.9, .2, 2600); W.tone(90, .8, 'sine', .2, -30); [520, 660, 880].forEach((f, i) => W.tone(f, .35, 'triangle', .05, 260, i * .08));
    return true;
  }
  // reach = how far away its middle may be · rx, ry = half the width and depth it covers · ticks = the small slaps (seconds after the arms are out) · last = the second when all of them strike at once
  const S = { reach: 270, ahead: 100, rx: 130, ry: 84, ticks: [.1, .22, .34, .46, .58, .7, .82, .94, 1.06, 1.18], tick: .055, last: 1.38, most: 6, period: .34 };
  const within = (t, x, y) => ((t.x - x) / (S.rx + (t.r || 6))) ** 2 + ((t.y + 4 - y) / (S.ry + (t.r || 6))) ** 2 <= 1;
  function slapStorm(p, m, dt, W) {
    if (p.t < m.wu) {
      const t = m.prey && m.prey.alive !== false ? m.prey : (m.prey = prey(W, S.reach)); if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x);
      p.hanaAt = t ? [t.x, t.y + 4] : [p.x + Math.cos(p.face) * S.ahead, p.y + Math.sin(p.face) * S.ahead + 4]; return;
    }
    const q = p.t - m.wu, [x, y] = p.hanaAt, blow = (share, knock) => { for (const t of W.targets()) if (within(t, x, y) && W.clear(p.x, p.y, t.x, t.y)) W.damage(t, { ...m, m: share, stag: m.stag * share, knock, mil: 1 }, Math.atan2(t.y + 4 - y, t.x - x || 1)); };
    m.n = m.n || 0;
    if (m.n < S.ticks.length && q >= S.ticks[m.n]) { m.n++; blow(S.tick, .1); W.shake(2 + m.n % 3); }
    if (!m.done && q >= S.last) { m.done = 1; blow(1 - S.tick * S.ticks.length, 44); W.shake(15); W.freeze(.15); }
  }
  // the arms round one of them: where each is rooted (from their feet), its drawing, which way it faces and how it is turned
  const SLOTS = [['hook', -34, 4, 1, 0], ['hook', 34, 2, -1, 0], ['arm', 0, -54, 1, 2], ['palm', -40, 16, 1, 0], ['hook', 26, -16, -1, 0], ['palm', 40, 18, -1, 0], ['hook', -26, -18, 1, 0], ['arm', 8, 28, -1, 0]];
  // in the storm each arm wears a deep rose edge, so that it stands out from the grass: a sheet with room for it round every picture
  const RIMS = new Map();
  function rimmed(key, sheet) {
    let c = RIMS.get(key); if (c) return c;
    const name = Object.keys(window.HANAART).find((k) => key.startsWith(k)), A = window.HANAART[name];
    c = document.createElement('canvas'); c.width = (A.w + 2) * A.n; c.height = A.h + 2; const g = c.getContext('2d');
    for (let i = 0; i < A.n; i++) { const x = i * (A.w + 2) + 1; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) g.drawImage(sheet, i * A.w, 0, A.w, A.h, x + dx, 1 + dy, A.w, A.h); }
    g.globalCompositeOperation = 'source-in'; g.fillStyle = '#80104c'; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'source-over';
    for (let i = 0; i < A.n; i++) g.drawImage(sheet, i * A.w, 0, A.w, A.h, i * (A.w + 2) + 1, 1, A.w, A.h);
    RIMS.set(key, c); return c;
  }
  function limb(g, p, name, n, x, y, side, turn) {
    const skinned = arms(name, p.hanaSkin || '#e9b98f'), A = window.HANAART[name]; if (!skinned) return;
    const img = rimmed(name + (p.hanaSkin || ''), skinned);
    g.save(); g.imageSmoothingEnabled = false; g.translate(even(x), even(y)); if (turn) g.rotate(turn * Math.PI / 2); if (side < 0) g.scale(-1, 1);
    g.drawImage(img, (n % A.n) * (A.w + 2), 0, A.w + 2, A.h + 2, -(A.ax ?? A.w / 2) * 2 - 2, -A.h * 2 - 2, (A.w + 2) * 2, (A.h + 2) * 2); g.restore();
  }
  // the smack: white needles and pink ones flying off the place
  function smack(g, x, y, k, seed, big) {
    const n = big ? 16 : 9, R = big ? 40 : 22;
    if (k < .45) { const core = R * (.55 - k * .6); for (let j = -core; j <= core; j += 2) { const half = core * (1 - Math.abs(j) / core) ** .6; g.fillStyle = '#ff78be'; g.fillRect(even(x - half - 2), even(y + j), even(half * 2 + 4), 2); g.fillStyle = '#fffafd'; g.fillRect(even(x - half), even(y + j), even(half * 2), 2); } }
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + rnd(seed + i) * .5, r0 = R * (.25 + k * .7), len = R * (.5 + rnd(seed + i * 3) * .6) * (1 - k * .6), c = Math.cos(a), sn = Math.sin(a);
      for (let d = 0; d < len; d += 2) { const w = Math.sin(Math.PI * (d / len * .85 + .08)) > .7 && k < .6 ? 4 : 2; g.fillStyle = i % 3 ? '#fffafd' : '#ff78be'; g.fillRect(even(x + c * (r0 + d)) - w / 2, even(y + sn * (r0 + d)) - w / 2, w, w); } }
  }
  function soilAt(g, x, y, i) { for (let j = 0; j < 9; j++) { const dx = (rnd(i + j) - .5) * 24, dy = (rnd(i + j * 5) - .5) * 7, w = j % 3 ? 4 : 6; g.fillStyle = '#5a3c24'; g.fillRect(even(x + dx) + 1, even(y + dy) + 1, w, 4); g.fillStyle = j % 2 ? '#c8a680' : '#96704e'; g.fillRect(even(x + dx), even(y + dy), w, 4); } }
  // everyone the storm is round, for whoever is looking: worked out from its middle, so that a friend sees the same
  function held(at, W) { return W.targets().filter((t) => within(t, at[0], at[1])).slice(0, S.most); }
  function storm(add, g, p, at, W) {
    const q = p.t - p.move.wu; if (q < -.2 || p.t > p.move.wu + p.move.act + p.move.rec) return;
    const list = held(at, W), after = q - S.last, seen = list.map((t) => [t.x, t.y + 4, t.id || 0]);
    // and arms that slap at the air between them, so that the whole patch is in motion
    for (let i = 0; i < Math.max(3, 8 - list.length * 2); i++) { const fx = at[0] + Math.cos(i * 2.4 + 1) * S.rx * (.35 + .55 * rnd(i + 3)), fy = at[1] + Math.sin(i * 2.4 + 1) * S.ry * (.35 + .55 * rnd(i + 9)); if (Math.hypot(fx - p.x, fy - p.y) > 70) seen.push([fx, fy, -1 - i]); }
    seen.forEach(([x, y, id], i) => {
      const real = i < list.length, slots = real ? SLOTS : [SLOTS[i % 2], SLOTS[(i + 3) % 6]];
      slots.forEach(([name, dx, dy, side, turn], j) => {
        const born = .02 * j + .03 * i, age = q - born; if (age < 0) return;
        const u = ((age + j * S.period / slots.length + i * .05) % S.period) / S.period;
        let n, hit = false;
        if (after >= .28) n = after < .4 ? 1 : 0; else if (after >= 0) n = 3; else if (after >= -.12) n = 1; else if (age < .1) n = 0; else { n = u < .22 ? 1 : u < .4 ? 2 : u < .72 ? 3 : 4; hit = u >= .4 && u < .72; }
        if (after > .5) return;
        // they draw back and lunge into the blow
        const lunge = after < 0 ? (u < .4 ? -8 * Math.sin(u / .4 * Math.PI / 2) : u < .5 ? -8 + 20 * (u - .4) / .1 : 12 * (1 - (u - .5) / .5)) : 0, jx = turn ? 0 : side * lunge, jy = turn ? lunge : 0;
        add(y + dy + (turn ? 40 : 1), () => { if (!turn) soilAt(g, x + dx, y + dy, i * 7 + j); limb(g, p, name, n, x + dx + jx, y + dy + jy, side, turn); });
        if (after < 0 && u >= .4 && u < .55 && !turn) add(y + dy + 2, () => { for (let m = 0; m < 3; m++) for (let d = 0; d < 26 - m * 5; d += 2) { g.fillStyle = d < 10 ? '#fffafd' : '#ff78be'; g.fillRect(even(x + dx * .55 - side * d), even(y + dy - 30 + m * 9 + d * d * .012), 2, d < 8 ? 4 : 2); } });
        const cx = x + dx * .28, cy = y - 22 + dy * .25;
        if (hit && j % 2 === Math.floor(age / S.period) % 2) add(y + 60, () => { const k = (u - .4) / .32; smack(g, cx, cy, k, i * 13 + j + Math.floor(age / S.period)); for (let m = 0; m < 1; m++) petal(g, m + j, cx + side * (6 + k * 26) * (.5 + rnd(m + j)), cy + (rnd(m * 5 + i) - .5) * 30 + k * 10); });
      });
    });
    // petals whirling over the whole patch
    add(at[1] + S.ry + 20, () => { for (let i = 0; i < 20; i++) { const v = (q * (.6 + rnd(i)) + rnd(i + 2)) % 1, a = i * 2.4 + q * 3, r = .3 + .8 * rnd(i + 5); petal(g, i, at[0] + Math.cos(a) * S.rx * r, at[1] + Math.sin(a) * S.ry * r - v * 60); } });
  }
  // the last one, all together: two long arms clap shut on each of them
  function clap(g, b, age) {
    const out = age < .06 ? 1 : age < .14 ? 2 : age < .42 ? 3 : age < .52 ? 4 : age < .62 ? 5 : -1;
    for (const [x, y] of b.list) {
      if (out >= 0) { limb(g, b, 'palm', out, x - 40, y + 2, 1, 0); limb(g, b, 'palm', out, x + 40, y + 2, -1, 0); }
      if (age < .4) { smack(g, x, y - 24, age / .4, x, true); ring(g, x, y, 16 + age * 110, age < .2 ? '#fffafd' : '#ff78be', 4); }
      for (let i = 0; i < 18; i++) { const a = i * .35, r = 10 + age * (70 + rnd(i) * 90); petal(g, i, x + Math.cos(a) * r, y - 24 + Math.sin(a) * r * .6 + age * age * 50); }
    }
  }
  // ---------- X awakened, Cien Fleur: Wing (the look Nick picked): two great wings of arms grow from the pirate's back and beat forward ----------
  // flaps = seconds (after the wings are out) of the three beats · share = of the damage for each · reach, half = how far and how wide the wind of them goes
  const WING = { flaps: [.22, .55, .92], share: [.22, .22, .56], knock: [12, 12, 62], reach: 230, half: 1.25, near: 56 };
  function wings(p, m, dt, W) {
    if (p.t < m.wu) { const t = m.prey && m.prey.alive !== false ? m.prey : (m.prey = prey(W, WING.reach)); if (t) p.face = Math.atan2(t.y - p.y, t.x - p.x); return; }
    const q = p.t - m.wu; m.n = m.n || 0; if (m.n >= WING.flaps.length || q < WING.flaps[m.n]) return;
    const k = m.n++, c = Math.cos(p.face), sn = Math.sin(p.face);
    for (const t of W.targets()) { const dx = t.x - p.x, dy = t.y - p.y, d = Math.hypot(dx, dy), r = t.r || 6; if (d > WING.reach + r || (d > WING.near + r && (dx * c + dy * sn) < d * Math.cos(WING.half)) || !W.clear(p.x, p.y, t.x, t.y)) continue; W.damage(t, { ...m, m: WING.share[k], stag: m.stag * WING.share[k], knock: WING.knock[k] }, Math.atan2(dy, dx || 1)); }
    W.shake(k === 2 ? 15 : 7); if (k === 2) W.freeze(.13);
  }
  // one wing, put together out of the arm pictures for how high it is raised and how far it has grown: kept, so each is made once
  const WINGS = new Map(), WW = 150, WH = 180, OX = 16, OY = 90;
  function wingArt(p, side, lift, grown) {
    const skin = p.hanaSkin || '#e9b98f', key = skin + side + ':' + lift + ':' + grown; let c = WINGS.get(key); if (c) return c;
    const sheet = {}; for (const n of ['braid', 'arm', 'crowd', 'linked']) { const img = arms(n, skin); if (!img) return null; sheet[n] = rimmed(n + skin, img); }
    c = document.createElement('canvas'); c.width = WW; c.height = WH; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    const ox = side > 0 ? OX : WW - OX, L = lift / 4;
    const put = (name, f, x, y, flip, hang) => { const A = window.HANAART[name], w = A.w + 2, h = A.h + 2; g.save(); g.translate(Math.round(ox + x), Math.round(OY + y)); if (hang) g.rotate(Math.PI); if (flip) g.scale(-1, 1); g.drawImage(sheet[name], (f % A.n) * w, 0, w, h, -Math.floor(w / 2), -h, w, h); g.restore(); };
    const edge = []; for (let i = 0; i < 9; i++) { const t = i / 8; edge.push([side * (6 + t * 96 * (1 - .12 * Math.max(0, -L))), -12 - Math.sin(t * 2.5) * 50 * L + t * t * (6 + 30 * Math.max(0, -L))]); }
    for (let i = Math.min(grown, 9) - 1; i >= 0; i--) { const [x, y] = edge[i]; if (i >= 3) put('braid', 4 + i % 2, x + side * 3, y - 6, side < 0, true); else put('arm', 3, x, y - 4, side < 0, true); } // the feathers, longest toward the tip
    for (let i = 0; i < Math.min(grown, 9); i++) { const [x, y] = edge[i]; put(i % 2 ? 'crowd' : 'linked', i % 2 ? 6 : 4, x, y + 8, side < 0, false); } // the bone of the wing: arms gripping arms
    WINGS.set(key, c); return c;
  }
  // how high the wings are at a moment (in quarters): raised, and down hard on each beat
  function liftAt(q) {
    let v = 4; for (const f of WING.flaps) { const d = q - f; if (d > -.17 && d <= -.07) v = 5; else if (d > -.07 && d <= 0) v = 1; else if (d > 0 && d <= .09) v = -2; else if (d > .09 && d <= .18) v = 1; }
    return v;
  }
  function gust(g, x, y, a, r, w, col) {
    for (let i = -26; i <= 26; i++) { const k = 1 - Math.abs(i) / 27, b = a + i / 26 * 1.15, s = Math.max(2, even(w * k)); if (rnd(i + Math.floor(r / 26)) < .12) continue; const X = x + Math.cos(b) * r, Y = y + Math.sin(b) * r * .7;
      g.fillStyle = '#80104c'; g.fillRect(even(X) - s / 2 + 2, even(Y) - s / 2 + 2, s, s); g.fillStyle = col; g.fillRect(even(X) - s / 2, even(Y) - s / 2, s, s); }
  }
  function winged(add, g, p, W) {
    const q = p.t - p.move.wu, end = p.move.act + p.move.rec; if (q < -.3 || q > end) return;
    const grown = q < 0 ? Math.ceil((q + .3) / .3 * 9) : q > end - .22 ? Math.ceil((end - q) / .22 * 9) : 9, lift = q < 0 ? 4 : liftAt(q), bob = lift < 0 ? 6 : lift > 4 ? -4 : 0;
    add(p.y - 3, () => { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
      for (const side of [-1, 1]) { const c = wingArt(p, side, lift, grown); if (c) g.drawImage(c, even(p.x - (side > 0 ? OX : WW - OX) * 2), even(p.y - 24 + bob - OY * 2), WW * 2, WH * 2); }
      g.imageSmoothingEnabled = sm; });
    // the wind of each beat, and the petals it carries
    add(p.y + 90, () => {
      WING.flaps.forEach((f, k) => { const u = (q - f) / .34; if (u < 0 || u > 1) return; const big = k === 2;
        for (let n = 0; n < (big ? 3 : 2); n++) { const v = u - n * .14; if (v > 0) gust(g, p.x, p.y - 14, p.face, 24 + v * WING.reach, (big ? 24 : 14) * (1 - v) + 3, v < .45 ? '#fffafd' : '#ff78be'); }
        for (let i = 0; i < (big ? 60 : 26); i++) { const b = p.face + (rnd(i + k * 31) - .5) * 2.2, r = 20 + u * WING.reach * (.5 + rnd(i * 3 + k)); petal(g, i, p.x + Math.cos(b) * r, p.y - 30 + Math.sin(b) * r * .7 + (rnd(i * 7) - .5) * 44 + u * u * 26); }
      });
      if (q >= 0) for (let i = 0; i < 16; i++) { const v = (q * (.7 + rnd(i)) + rnd(i + 4)) % 1; petal(g, i + 2, p.x + (rnd(i * 5) - .5) * 360, p.y - 110 + v * 120); }
    });
  }

  function aura(add, g, now, W) {
    for (const q of [W.player, ...W.mates.values()]) {
      if (q.away || q.fruit !== 'hana' || q.state === 'dead' || !awakeOf(q, W.player)) continue;
      for (const front of [false, true]) add(q.y + (front ? 2 : -2), () => { for (let i = 0; i < 12; i++) { const a = now / 420 + i / 12 * Math.PI * 2; if (Math.sin(a) > 0 !== front) continue; petal(g, i + Math.floor(now / 90), q.x + Math.cos(a) * 20, q.y - 6 - ((now / 26 + i * 17) % 46) + Math.sin(a) * 8); } });
    }
  }

  const clutchMove = K.move('Seis Fleur: Clutch', 'Six arms bloom round one enemy you can see, hold them and wrench. Captains break out sooner, and a boss only loses its guard.', 'hana_z', 200, [.3, .55, .35], 22, 60, 7, { parts: 'hana_z', short: 'Clutch', icon: 'fruit_hana', knock: 1 });
  const giganteMove = K.move('Gigante Fleur', 'A giant arm rises and falls on the one you aim at and on everything along its length.', 'hana_x', 280, [.5, .35, .5], 32, 100, 12, { parts: 'hana_x', short: 'Gigante', icon: 'fruit_hana', knock: 34 });
  const milMove = K.move('Mil Fleur', 'A field of arms blooms round the one you aim at. It grabs again and again, slows everyone in it, and then all of it strikes at once.', 'hana_c', 420, [.7, 1.1, .6], 44, 120, 21, { parts: 'hana_c', short: 'Mil Fleur', icon: 'fruit_hana', knock: 1 });
  const wingMove = K.move('Cien Fleur: Wing', 'Two great wings of arms grow from your back and beat forward three times. The wind of them throws back everyone in front.', 'hana_xx', 560, [.45, 1.25, .4], 40, 150, 14, { parts: 'hana_xx', short: 'Wing', icon: 'fruit_hana', knock: 60 });
  const slapMove = K.move('Treinta Fleur: Slap Storm', 'Arms bloom round every enemy in the patch and slap them from all sides without stopping, then all clap shut at once.', 'hana_zz', 460, [.35, 1.7, .35], 36, 130, 11, { parts: 'hana_zz', short: 'Slap storm', icon: 'fruit_hana', knock: 1 });
  K.add({
    id: 'hana',
    fruit: {
      name: 'Hana Hana no Mi', type: 'Paramecia', rarity: 'epic', color: '#e83090', dark: '#80104c', role: 'Control',
      passive: 'Eyes everywhere: blows from behind you hurt 15% less.', desc: 'Parts of your body bloom wherever you can see.',
      moves: [clutchMove, giganteMove, milMove], awake: [slapMove, wingMove, milMove],
    },
    icons: { fruit_hana: window.PX && window.PX.ICONS.fruit },
    casts,
    hurt: eyes,
    status: { hana_clutch: { hold: true, max: Z.hold }, hana_mil: { slow: .5, max: C.slow } },
    gear: wake,
    hud: (p, F, W) => { const top = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < top && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    reset: (p) => { BOOM.length = 0; if (p) p.awake = p.awakeCd = 0; }, leave: () => { BOOM.length = 0; },
    run: { 'cast:hana_zz': slapStorm, 'cast:hana_xx': wings, 'cast:hana_z': clutch, 'cast:hana_x': gigante, 'cast:hana_c': milFleur },
    veto: (kind, m, p, W) => (m.cast === 'hana_z' && !prey(W) ? 'No one in sight' : undefined),
    cast: () => true, sound: () => true,
    hit: (t, m) => (m.grab ? { k: 'hana_clutch', time: Z.hold } : m.mil ? { k: 'hana_mil', time: C.slow } : undefined),
    style: 'Hana Hana',
    attack: (kind, p, W) => { if (kind === 'heavy') return { cast: 'hana5', mv: { ...HEAVY } }; if (kind !== 'light') return null; const n = p.combo % M1.length; return { cast: 'hana' + (n + 1), mv: { ...M1[n] } }; },
    tick: (p, dt, W) => { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = Math.max(0, (p.awakeCd || 0) - dt); if (nOf(p) >= 0 && nOf(p) < 5 && p.t < p.move.wu) p.hanaAt = spot(p, nOf(p), W); },
    pack: (p) => { const at = p.state === 'attack' && p.move && p.hanaAt && (nOf(p) >= 0 || p.move.clip === 'cast:hana_zz') ? [Math.round(p.hanaAt[0]), Math.round(p.hanaAt[1])] : null; return p.awake > 0 ? [...(at || [0, 0]), 1] : at || 0; },
    // every pirate's body passes here: only their skin colour is read
    body: (g, p, s) => { const key = s.race + ':' + (s.look && s.look.skin); if (p.hanaKey !== key) { p.hanaKey = key; p.hanaSkin = window.PX.parts({ ...s, form: null, gear: null }, { dir: 1, pose: 'idle', t: 0 }, 1).look.skin; } return false; },
    things: (add, g, now, W) => {
      // the burst lives on after the move, on its own clock
      while (BOOM.length && now - BOOM[0].at > 1300) BOOM.shift();
      for (const b of BOOM) if (now >= b.at) add(b.field ? b.y + C.ry + 30 : b.y + 6, () => (b.clap ? clap : b.eyes ? glance : b.field ? burst : b.side ? slam : boom)(g, b, (now - b.at) / 1000));
      aura(add, g, now, W);
      for (const p of [W.player, ...W.mates.values()]) {
        if (p.away || p.fruit !== 'hana') continue;
        if (p.state === 'attack' && p.move && p.move.clip === 'cast:hana_zz') {
          const at = p === W.player ? p.hanaAt : Array.isArray(p.fk) && p.fk.length >= 2 && p.fk[0] ? p.fk : null; if (!at) continue;
          const near = p === W.player || Math.hypot(p.x - W.player.x, p.y - W.player.y) < 340, beatNo = Math.floor((p.t - p.move.wu) / .085);
          if (p.t < (p.hanaSlapT ?? 9)) { p.hanaBoom = 0; p.hanaBeat = -1; } p.hanaSlapT = p.t;
          if (near && beatNo > (p.hanaBeat ?? -1) && p.t < p.move.wu + S.last) { p.hanaBeat = beatNo; W.noise(.06, .11, 1400 + rnd(beatNo) * 1800); W.tone(180 + rnd(beatNo + 3) * 120, .05, 'square', .04, -90); }
          if (p.t >= p.move.wu + S.last && !p.hanaBoom) { p.hanaBoom = 1; const who = held(at, W).map((t) => [t.x, t.y + 4]); BOOM.push({ clap: 1, x: at[0], y: at[1] + 40, at: now, hanaSkin: p.hanaSkin, list: who.length ? who : [[at[0], at[1]]] }); if (near) { W.noise(.5, .3, 500); W.noise(.2, .2, 3000); W.tone(70, .45, 'square', .12, -35); } }
          storm(add, g, p, at, W); continue;
        }
        if (p.state === 'attack' && p.move && p.move.clip === 'cast:hana_xx') {
          const near = p === W.player || Math.hypot(p.x - W.player.x, p.y - W.player.y) < 340, q = p.t - p.move.wu, done = WING.flaps.filter((f) => q >= f).length;
          if (p.t < (p.hanaWingT ?? 9)) p.hanaFlap = -1; p.hanaWingT = p.t;
          if (near && (p.hanaFlap ?? -1) < 0 && q > -.3) { p.hanaFlap = 0; W.noise(.35, .1, 2400); W.tone(300, .3, 'triangle', .06, 420); }
          if (near && done > (p.hanaFlap || 0)) { p.hanaFlap = done; const big = done === 3; W.noise(big ? .6 : .3, big ? .3 : .18, big ? 420 : 700); W.tone(big ? 60 : 90, big ? .5 : .25, 'sine', big ? .24 : .14, -30); }
          winged(add, g, p, W); continue;
        }
        if (nOf(p) < 0) continue;
        const mine = p === W.player, at = mine ? p.hanaAt : Array.isArray(p.fk) && p.fk.length >= 2 && p.fk[0] ? p.fk : null; if (!at) continue;
        if (p.move.clip === 'cast:hana_z') {
          const hit = p.t >= p.move.wu + Z.wrench; if (!hit) { p.hanaBoom = 0; add(at[1] - 7, () => whirl(g, p, at, false)); add(at[1] + 2, () => whirl(g, p, at, true)); }
          else if (!p.hanaBoom) { p.hanaBoom = 1; BOOM.push({ x: at[0], y: at[1], at: now }); }
        }
        if (p.move.clip === 'cast:hana_x') {
          if (p.t < p.move.wu) { add(at[1] - 7, () => grow(g, p, at, false)); add(at[1] + 2, () => grow(g, p, at, true)); }
          if (p.t < p.move.wu + X.fall) p.hanaBoom = 0; else if (!p.hanaBoom) { p.hanaBoom = 1; BOOM.push({ x: at[0], y: at[1], at: now, side: Math.cos(p.face) < 0 ? -1 : 1 }); }
        }
        if (p.move.clip === 'cast:hana_c') {
          sounds(p, mine, W); if (p.t < p.move.wu + C.last) p.hanaBoom = 0; else if (!p.hanaBoom) { p.hanaBoom = 1; BOOM.push({ x: at[0], y: at[1], at: now, field: 1 }); }
          if (p.t < p.move.wu + p.move.act + p.move.rec) field(add, g, p, at); continue;
        }
        sounds(p, mine, W); const back = p.move.clip === 'cast:hana_z' && p.t < p.move.wu + Z.wrench; // the six rise behind whoever they catch, and come over to the front to wrench
        add(at[1] + (back ? -6 : 1), () => draw(g, p, at, W));
      }
    },
  });
})();
