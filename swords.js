// Mare dei Sogni: the named swords and their two signature moves (F = the first, Y = the second).
// Rules and pictures are apart. The owner's machine does the harm (tick); everybody draws from what every pirate is doing (watch),
// so a friend sees the same move without any message of its own: the clip 'cast:<move>' and its clock already travel.
'use strict';
window.SWORDS = (() => {
  const { sin, cos, round, min, max, floor, ceil, hypot, atan2, abs, sqrt, PI } = Math, clamp = (v, a, b) => max(a, min(b, v));
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); }, ev = (v) => round(v / 2) * 2;
  const wrap = (a) => atan2(sin(a), cos(a));

  // ================= rules =================
  // m = share of the sword's attack · cd = seconds before it can be used again
  const MOVES = {
    // Ittoryu Iai: Shishi Sonson. The blade is sheathed, the pirate passes through, and the cuts open when the hilt clicks home
    wado1: { name: 'Shishi Sonson', m: 3, wu: .34, act: .12, rec: .55, stam: 30, stag: 70, knock: 120, cd: 7, dash: 132, half: 24, click: .45 },
    // Sanjuroku Pound Ho: a cut that flies
    wado2: { name: '36 Pound Phoenix', m: 2.5, wu: .42, act: .1, rec: .44, stam: 32, stag: 55, knock: 160, cd: 9, range: 250, speed: 460, half: 34 },
    // Sandai Kitetsu, the cursed blade. Yakkodori: a lean, very fast cut of pressed air that carries far
    kite1: { name: 'Yakkodori', m: 2.1, wu: .28, act: .08, rec: .34, stam: 26, stag: 40, knock: 110, cd: 6, range: 310, speed: 780, half: 22 },
    // Baki: from overhead, one cut straight down that splits the ground
    kite2: { name: 'Baki', m: 3.5, wu: .56, act: .1, rec: .52, stam: 36, stag: 95, knock: 150, cd: 11, range: 160, half: 26 },
    // Shusui, the black blade. Daishinkan: a run, a two-handed blow from overhead, and the shock runs on through the floor
    shu1: { name: 'Daishinkan', m: 3.3, wu: .62, act: .1, rec: .52, stam: 36, stag: 90, knock: 170, cd: 10, dash: 90, range: 230, speed: 620, half: 30 },
    // Sanbyakurokuju Pound Ho: a full turn of the blade, and a spiral of pressed air that bores through everything
    shu2: { name: '360 Pound Phoenix', m: 4.2, wu: .72, act: .12, rec: .85, stam: 44, stag: 110, knock: 220, cd: 15, range: 290, speed: 400, half: 46, ahead: 150 },
    // Enma, the blade that drinks your Haki. Hiryu Kaen: a leap, one cut from above, and whoever it opens goes up in flames
    enma1: { name: 'Hiryu Kaen', m: 2.6, wu: .66, act: .1, rec: .5, stam: 40, stag: 85, knock: 150, cd: 11, dash: 130, radius: 52, burn: .4, burns: 3 },
    // Sen Hachiju Pound Ho: three full turns, three cuts of fire one after another
    enma2: { name: '1080 Pound Phoenix', m: 2.1, wu: .9, act: .34, rec: .7, stam: 52, stag: 60, knock: 120, cd: 20, range: 340, speed: 520, half: 34, waves: 3, fan: .2, every: .15, ahead: 140 },
    // Ame no Habakiri, Oden's other blade. Nick's two moves.
    // Heavenly Severance: one stroke, one line across the whole view, and a breath later it cuts
    hab1: { name: 'Heavenly Severance', m: 3.8, wu: .9, act: .1, rec: .7, stam: 44, stag: 90, knock: 160, cd: 12, dash: 34, range: 460, half: 48, delay: .3, ahead: 90 },
    // Ama no Ryu: the stroke comes down, a column of heaven's light stands on the place, and the blow runs out in a circle
    hab2: { name: 'Ama no Ryu', m: 4.6, wu: 1.2, act: .2, rec: .9, stam: 58, stag: 130, knock: 210, cd: 24, range: 150, radius: 82, ring: 230, weak: .28, drop: .2, ahead: 70 },
    // Yoru, the black blade of the strongest swordsman. Nick's two moves.
    // World's Edge: one unhurried horizontal swing; a long narrow crescent that crosses the whole field
    yoru1: { name: "World's Edge", m: 4.8, wu: .62, act: .1, rec: .85, stam: 48, stag: 110, knock: 260, cd: 15, range: 720, speed: 1100, half: 56, ahead: 140, freeze: .1, shake: 8 },
    // Black Horizon: both hands, straight down; the field is divided along one line
    yoru2: { name: 'Black Horizon', m: 6.2, wu: 1.35, act: .12, rec: 1.25, stam: 70, stag: 190, knock: 240, cd: 30, range: 430, speed: 1000, half: 32, ahead: 120, freeze: .16, shake: 14 },
  };
  const BY = { wado: ['wado1', 'wado2'], kitetsu: ['kite1', 'kite2'], shusui: ['shu1', 'shu2'], enma: ['enma1', 'enma2'], habakiri: ['hab1', 'hab2'], yoru: ['yoru1', 'yoru2'] };
  const of = (id) => BY[id] || null;
  const idOf = (clip) => (clip && clip.startsWith('cast:') && MOVES[clip.slice(5)] ? clip.slice(5) : null);

  // the body: r / l = hands, ang = the blade (0 forward, -90 up, 180 behind)
  const CASTS = {
    wado1: [[0, {}], [.45, { r: [-4, 7], ang: 168, l: [-3, 8], lean: 3, crouch: 4, wide: 6 }], [1, { r: [-6, 7], ang: 178, l: [-4, 8], lean: 7, crouch: 6, wide: 9 }], [1.2, { r: [12, 3], ang: 4, l: [-7, 6], lean: 10, crouch: 4, wide: 10 }], [2, { r: [12, 0], ang: -38, l: [-7, 4], lean: 8, crouch: 4, wide: 9 }], [2.3, { r: [6, 5], ang: 95, l: [-3, 7], lean: 3, crouch: 4, wide: 7 }], [2.55, { r: [-3, 7], ang: 172, l: [-3, 8], lean: 2, crouch: 3, wide: 6 }], [3, {}]],
    wado2: [[0, {}], [.4, { r: [-5, 2], ang: 196, l: [-2, 4], lean: -3, crouch: 3, wide: 6 }], [1, { r: [-7, -1], ang: 222, l: [2, 3], lean: -6, crouch: 5, wide: 8 }], [1.3, { r: [5, 3], ang: 60, l: [-4, 5], lean: 3, crouch: 4, wide: 9 }], [1.7, { r: [12, 1], ang: -12, l: [-6, 5], lean: 8, crouch: 3, wide: 9 }], [2.2, { r: [8, -5], ang: -82, l: [-5, 5], lean: 4, crouch: 2, wide: 7 }], [2.6, { r: [8, -3], ang: -70, l: [-3, 6], lean: 2, crouch: 1, wide: 5 }], [3, {}]],
    kite1: [[0, {}], [.5, { r: [-5, 5], ang: 182, l: [-2, 6], lean: -3, crouch: 4, wide: 7 }], [1, { r: [-8, 4], ang: 204, l: [2, 4], lean: -5, crouch: 6, wide: 9 }], [1.25, { r: [12, 4], ang: -4, l: [-7, 4], lean: 9, crouch: 5, wide: 10 }], [2, { r: [10, -2], ang: -66, l: [-6, 5], lean: 6, crouch: 3, wide: 9 }], [2.5, { r: [8, -1], ang: -52, l: [-4, 6], lean: 3, crouch: 2, wide: 6 }], [3, {}]],
    kite2: [[0, {}], [.3, { r: [3, -4], ang: -86, l: [4, -3], lean: -1, crouch: 4, wide: 6 }], [.75, { r: [-2, -10], ang: -140, l: [0, -9], lean: -5, crouch: 0, wide: 6, hop: 6 }], [1, { r: [-4, -11], ang: -168, l: [-2, -10], lean: -7, wide: 7, hop: 9 }], [1.2, { r: [12, 7], ang: 40, l: [9, 6], lean: 10, crouch: 7, wide: 11 }], [2.3, { r: [11, 9], ang: 52, l: [8, 8], lean: 9, crouch: 7, wide: 11 }], [3, {}]],
    shu1: [[0, {}], [.3, { r: [-5, 4], ang: 186, l: [0, 6], lean: 7, crouch: 4, wide: 9 }], [.68, { r: [-7, 3], ang: 192, l: [1, 5], lean: 10, crouch: 2, wide: 11 }], [.86, { r: [0, -10], ang: -125, l: [2, -9], lean: -4, wide: 7, hop: 9 }], [1, { r: [-4, -11], ang: -170, l: [-2, -10], lean: -8, wide: 7, hop: 10 }], [1.2, { r: [12, 7], ang: 36, l: [9, 6], lean: 11, crouch: 7, wide: 11 }], [2.35, { r: [11, 9], ang: 52, l: [8, 8], lean: 9, crouch: 7, wide: 11 }], [3, {}]],
    shu2: [[0, {}], [.22, { r: [9, -1], ang: -30, l: [6, 2], lean: 2, crouch: 2, wide: 7 }], [.45, { r: [0, -9], ang: -120, l: [-1, -7], lean: -3, crouch: 3, wide: 8 }], [.68, { r: [-7, 1], ang: -210, l: [-4, 4], lean: -5, crouch: 5, wide: 9 }], [.9, { r: [-1, 9], ang: -290, l: [2, 8], lean: 1, crouch: 6, wide: 10 }], [1, { r: [-5, 3], ang: -205, l: [0, 5], lean: -6, crouch: 6, wide: 10 }], [1.2, { r: [12, 2], ang: -362, l: [-7, 4], lean: 10, crouch: 4, wide: 11 }], [2.2, { r: [10, -3], ang: -420, l: [-6, 4], lean: 7, crouch: 3, wide: 9 }], [2.75, { r: [-3, 9], ang: -192, l: [-4, 9], lean: 2, crouch: 2, wide: 3 }], [3, { r: [-3, 9], ang: -192, l: [-4, 9], lean: 2, crouch: 2, wide: 3 }]],
    enma1: [[0, {}], [.2, { r: [-4, 7], ang: 172, l: [-3, 8], lean: 6, crouch: 7, wide: 9 }], [.55, { r: [-2, -9], ang: -125, l: [0, -8], lean: -2, wide: 6, hop: 30 }], [1, { r: [-5, -11], ang: -172, l: [-3, -10], lean: -8, wide: 6, hop: 36 }], [1.18, { r: [12, 8], ang: 52, l: [9, 7], lean: 11, crouch: 8, wide: 11, hop: 0 }], [2.35, { r: [11, 9], ang: 58, l: [8, 8], lean: 9, crouch: 7, wide: 11 }], [3, {}]],
    enma2: [[0, {}], [.14, { r: [9, -1], ang: -30, l: [5, 2], crouch: 3, wide: 8 }], [.34, { r: [-7, 2], ang: -360, l: [-3, 4], lean: -4, crouch: 4, wide: 9 }], [.6, { r: [8, -3], ang: -720, l: [4, 0], lean: 3, crouch: 5, wide: 10 }], [1, { r: [-8, 0], ang: -930, l: [2, 4], lean: -8, crouch: 7, wide: 11 }], [1.25, { r: [12, 1], ang: -1085, l: [-7, 4], lean: 11, crouch: 4, wide: 11 }], [1.55, { r: [0, -9], ang: -1210, l: [-4, 4], lean: -2, crouch: 4, wide: 10 }], [1.85, { r: [12, 5], ang: -1050, l: [-6, 5], lean: 10, crouch: 6, wide: 11 }], [2.4, { r: [8, -2], ang: -1125, l: [-5, 5], lean: 5, crouch: 3, wide: 8 }], [2.8, { r: [-3, 9], ang: -912, l: [-4, 9], lean: 2, crouch: 2, wide: 3 }], [3, { r: [-3, 9], ang: -912, l: [-4, 9], lean: 2, crouch: 2, wide: 3 }]],
    hab1: [[0, {}], [.3, { r: [-6, 6], ang: 181, l: [-2, 7], lean: -2, crouch: 4, wide: 8 }], [1, { r: [-8, 6], ang: 180, l: [-3, 7], lean: -5, crouch: 7, wide: 11 }], [1.2, { r: [10, -6], ang: -46, l: [-8, 4], lean: 12, crouch: 2, wide: 13 }], [2.4, { r: [8, -9], ang: -58, l: [-8, 4], lean: 9, crouch: 2, wide: 12 }], [3, {}]],
    hab2: [[0, {}], [.55, { r: [1, -9], ang: -90, l: [0, -8], lean: -2, crouch: 3, wide: 9 }], [1, { r: [-1, -12], ang: -97, l: [0, -11], lean: -5, crouch: 1, wide: 10 }], [1.6, { r: [12, 8], ang: 56, l: [9, 7], lean: 13, crouch: 8, wide: 12 }], [2.55, { r: [12, 9], ang: 60, l: [9, 8], lean: 11, crouch: 7, wide: 12 }], [3, {}]],
    yoru1: [[0, {}], [.6, { r: [-7, 3], ang: 190, l: [-2, 6], crouch: 1, wide: 7 }], [1, { r: [-9, 2], ang: 208, l: [-2, 6], lean: -3, crouch: 2, wide: 9 }], [1.3, { r: [12, 2], ang: 2, l: [-4, 6], lean: 8, crouch: 3, wide: 10 }], [1.6, { r: [8, -2], ang: -44, l: [-4, 6], lean: 6, crouch: 2, wide: 10 }], [2.55, { r: [8, -2], ang: -48, l: [-3, 6], lean: 4, crouch: 1, wide: 9 }], [3, {}]],
    yoru2: [[0, {}], [.55, { r: [1, -9], ang: -92, l: [2, -8], lean: -2, crouch: 3, wide: 11 }], [1, { r: [-3, -11], ang: -126, l: [-2, -10], lean: -7, crouch: 3, wide: 12 }], [1.16, { r: [12, 9], ang: 62, l: [11, 8], lean: 14, crouch: 10, wide: 13 }], [2.6, { r: [12, 10], ang: 66, l: [11, 9], lean: 12, crouch: 9, wide: 13 }], [3, {}]],
  };
  if (window.ANIMS) Object.assign(window.ANIMS.CASTS, CASTS);

  // may it start? a text says why not
  const veto = (p, id) => { const left = (p.wcd && p.wcd[id]) || 0; return left > 0 ? `${MOVES[id].name}: ${ceil(left)}s` : null; };
  // what game.js needs to start it
  const move = (p, id) => { const M = MOVES[id]; return { m: M.m, wu: M.wu, act: M.act, rec: M.rec, stam: M.stam, stag: M.stag, knock: M.knock, lunge: 0, parts: 'sword', id, atk: p.wb.atk, ...(M.ahead ? { ahead: M.ahead } : {}) }; };
  const used = (p, id) => { (p.wcd || (p.wcd = {}))[id] = MOVES[id].cd; };

  // how far the draw-cut carries: up to the first wall or thing that stands
  function reach(W, x, y, a, far) {
    let d = 0;
    while (d < far) { const n = min(far, d + 6), nx = x + cos(a) * n, ny = y + sin(a) * n; if (!W.walkable(nx, ny) || !W.clear(x, y, nx, ny) || W.obstacles().some((o) => !o.gone && hypot(o.x - nx, o.y - ny) < o.r + 4)) break; d = n; }
    return d;
  }
  const onPath = (S, e, half = MOVES.wado1.half) => { const dx = e.x - S.x, dy = e.y - S.y, c = cos(S.a), s = sin(S.a), along = clamp(dx * c + dy * s, -4, S.d + 26); return hypot(dx - c * along, dy - s * along) < half + (e.r || 8); };
  const FLYING = [], CUTS = [], FIRES = [], LATER = []; // flying slashes and draw-cuts that will harm (the owner's only)

  function split(W, x, y, a, far) { let d = 0; while (d < far) { const n = min(far, d + 6); if (!W.clear(x, y, x + cos(a) * n, y + sin(a) * n)) break; d = n; } return d; }

  // ---------- every step of the move, on the owner's machine ----------
  function tick(p, mv, dt, W) {
    const M = MOVES[mv.id];
    if (M.tick) return M.tick(p, mv, dt, W); // a weapon from another file (see add)
    if (mv.id === 'wado1') {
      if (p.t < mv.wu) return;
      if (!mv.go) { mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 }; CUTS.push({ p, mv, ...mv.go, at: M.click }); }
      const G = mv.go; if (G.t >= 1) return;
      G.t = min(1, G.t + dt / mv.act); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .12);
      return;
    }
    if (mv.id === 'kite2') {
      if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const S = { x: p.x, y: p.y, a: p.face, d: split(W, p.x, p.y, p.face, M.range) }; let n = 0;
      for (const e of W.targets()) if (onPath(S, e, M.half)) { W.damage(e, { ...mv, type: 'skill' }, S.a); n++; }
      if (n) { W.freeze(.16); W.shake(10); }
      return;
    }
    if (mv.id === 'shu1') {
      // the run in, blade held out behind
      if (!mv.go && p.t >= .14) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
      const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / (mv.wu - .24)); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .1); }
    }
    if (mv.id === 'enma1') {
      // up and across to where the cut will fall
      if (!mv.go && p.t >= .14) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
      const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / (mv.wu - .14)); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; p.invuln = max(p.invuln, .1); }
      if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const x = p.x + cos(p.face) * 26, y = p.y + sin(p.face) * 18; let n = 0;
      for (const e of W.targets()) if (hypot(e.x - x, e.y - y) < M.radius + (e.r || 8)) { W.damage(e, { ...mv, type: 'skill' }, p.face); n++; FIRES.push({ p, e, mv: { ...mv, m: M.burn, stag: 0, knock: 0 }, left: M.burns, wait: .4 }); }
      if (n) { W.freeze(.14); W.shake(10); }
      return;
    }
    if (mv.id === 'hab1') {
      if (!mv.go && p.t >= mv.wu - .06) mv.go = { x: p.x, y: p.y, a: p.face, d: reach(W, p.x, p.y, p.face, M.dash), t: 0 };
      const G = mv.go; if (G && G.t < 1) { G.t = min(1, G.t + dt / .14); p.x = G.x + cos(G.a) * G.d * G.t; p.y = G.y + sin(G.a) * G.d * G.t; }
      if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const S = { x: p.x, y: p.y, a: p.face, d: split(W, p.x, p.y, p.face, M.range) };
      after(M.delay, (V) => { if (p.state === 'dead') return; let n = 0; for (const e of V.targets()) if (onPath(S, e, M.half)) { V.damage(e, { ...mv, type: 'skill' }, S.a); n++; } if (n) { V.freeze(.2); V.shake(11); } });
      return;
    }
    if (mv.id === 'hab2') {
      if (p.t < mv.wu || mv.loosed) return; mv.loosed = 1;
      const d = split(W, p.x, p.y, p.face, M.range), x = p.x + cos(p.face) * d, y = p.y + sin(p.face) * d, a = p.face, struck = new Set();
      after(M.drop, (V) => {
        if (p.state === 'dead') return; let n = 0;
        for (const e of V.targets()) if (hypot(e.x - x, e.y - y) < M.radius + (e.r || 8)) { struck.add(e); V.damage(e, { ...mv, type: 'skill' }, atan2(e.y - y, e.x - x)); n++; }
        V.freeze(n ? .18 : .06); V.shake(14);
      });
      // the circle of the blow reaches those farther off a moment later, much weaker
      after(M.drop + .18, (V) => { if (p.state === 'dead') return; for (const e of V.targets()) if (!struck.has(e) && hypot(e.x - x, e.y - y) < M.ring + (e.r || 8)) V.damage(e, { ...mv, m: M.m * M.weak, stag: M.stag * M.weak, type: 'skill' }, atan2(e.y - y, e.x - x)); });
      return;
    }
    if (mv.id === 'enma2') {
      // one cut for each turn of the blade
      mv.sent = mv.sent || 0;
      while (mv.sent < M.waves && p.t >= mv.wu + mv.sent * M.every) { const a = p.face + [0, -M.fan, M.fan][mv.sent++]; FLYING.push({ p, mv, x: p.x + cos(a) * 16, y: p.y + sin(a) * 12, a, left: M.range, hit: new Set() }); }
      return;
    }
    if (p.t >= mv.wu && !mv.loosed) { mv.loosed = 1; FLYING.push({ p, mv, x: p.x + cos(p.face) * 16, y: p.y + sin(p.face) * 12, a: p.face, left: M.range, hit: new Set() }); }
  }
  function harm(W, dt) {
    for (let i = LATER.length - 1; i >= 0; i--) if ((LATER[i].wait -= dt) <= 0) LATER.splice(i, 1)[0].f(W);
    for (let i = CUTS.length - 1; i >= 0; i--) {
      const C = CUTS[i]; C.at -= dt; if (C.at > 0) continue; CUTS.splice(i, 1);
      if (C.p.state === 'dead') continue;
      let n = 0; for (const e of W.targets()) if (onPath(C, e)) { W.damage(e, { ...C.mv, type: 'skill' }, C.a); n++; }
      if (n) { W.freeze(.14); W.shake(8); }
    }
    for (let i = FIRES.length - 1; i >= 0; i--) {
      const F = FIRES[i]; F.wait -= dt; if (F.wait > 0) continue; F.wait = .4;
      if (F.p.state === 'dead' || F.e.alive === false || !W.targets().includes(F.e)) { FIRES.splice(i, 1); continue; }
      W.damage(F.e, { ...F.mv, type: 'skill' }, 0); if (--F.left <= 0) FIRES.splice(i, 1);
    }
    for (let i = FLYING.length - 1; i >= 0; i--) {
      const F = FLYING[i], M = MOVES[F.mv.id], d = min(M.speed * dt, F.left), x = F.x + cos(F.a) * d, y = F.y + sin(F.a) * d;
      if (F.p.state === 'dead' || !W.clear(F.x, F.y, x, y)) { FLYING.splice(i, 1); continue; }
      F.x = x; F.y = y; F.left -= d;
      // wide across the way it flies, shallow along it
      for (const e of W.targets()) { if (F.hit.has(e)) continue; const dx = e.x - F.x, dy = e.y - F.y, along = dx * cos(F.a) + dy * sin(F.a), off = abs(dy * cos(F.a) - dx * sin(F.a)); if (abs(along) > 14 + (e.r || 8) || off > M.half + (e.r || 8)) continue; F.hit.add(e); W.damage(e, { ...F.mv, type: 'skill' }, F.a); W.freeze(M.freeze || .07); W.shake(M.shake || 5); }
      if (F.left <= 0) FLYING.splice(i, 1);
    }
  }

  // ================= what everybody sees and hears =================
  const FX = [], SEEN = new WeakMap();
  let place = null;
  const TONE = { wado1: [190, 500], wado2: [150, 240], kite1: [120, 420], kite2: [70, 330], shu1: [60, 220], shu2: [45, 380], enma1: [90, 520], enma2: [50, 600], hab1: [220, 500], hab2: [48, 260], yoru1: [640, 260], yoru2: [46, 90] };
  function watch(W, q) {
    const id = q.state === 'attack' && q.move ? idOf(q.move.clip) : null;
    if (!id) { SEEN.delete(q); return; }
    let S = SEEN.get(q);
    if (!S || S.id !== id || q.t < S.t - .12) { S = { id, t: q.t, out: false }; SEEN.set(q, S); if (DRAW[id + 'charge']) FX.push({ k: id + 'charge', q, t: q.t, S, near: isNear(W, q), calm: W.calm() }); if (MOVES[id].prelude) near(W, q, () => MOVES[id].prelude(W, q, S)); if (!MOVES[id].hush) near(W, q, () => { W.tone(TONE[id][0], MOVES[id].wu, 'sine', .08, TONE[id][1]); W.noise(MOVES[id].wu, .05, 2800); }); }
    S.t = q.t; if (S.out || q.t < MOVES[id].wu) return;
    S.out = true; const M = MOVES[id], a = q.face, seen = { near: isNear(W, q), calm: W.calm() };
    if (MOVES[id].tick) { const e = M.see && M.see(W, q, { x: q.x, y: q.y, a, ...seen }); if (e) FX.push({ q, t: 0, ...e }); return; }
    if (id === 'wado1') {
      // from where the pirate stood: whoever is already on the way is taken back to the start
      const gone = clamp((q.t - M.wu) / M.act, 0, 1); let x = q.x, y = q.y; if (gone > 0) { x -= cos(a) * M.dash * gone; y -= sin(a) * M.dash * gone; }
      const d = q === W.player ? reach(W, q.x, q.y, a, M.dash) : M.dash;
      FX.push({ k: 'wado1', x, y, a, d, t: 0, at: M.click, dur: M.click + .66, q, ...seen });
      near(W, q, () => { W.noise(.22, .2, 5200); W.tone(1500, .16, 'sawtooth', .07, -1100); W.shake(4); });
    } else if (id === 'kite1') {
      const x = q.x + cos(a) * 16, y = q.y + sin(a) * 12, far = M.range / M.speed, d = split(W, x, y, a, M.range);
      // who it will pass: the curse opens on each a moment after
      const on = W.enemies().filter((n) => n.alive !== false && onPath({ x, y, a, d }, n, M.half)).map((n) => ({ x: n.x, y: n.y, at: hypot(n.x - x, n.y - y) / M.speed + .2 }));
      FX.push({ k: 'kite1', x, y, a, d, on, t: 0, far: d / M.speed, dur: far + .75, ...seen });
      near(W, q, () => { W.noise(.3, .22, 4600); W.tone(1100, .2, 'sawtooth', .08, -900); W.shake(6); W.later(.24, () => { W.noise(.25, on.length ? .2 : .06, 5200); W.tone(80, .3, 'sawtooth', .11, -40); }); });
    } else if (id === 'kite2') {
      FX.push({ k: 'kite2', x: q.x, y: q.y, a, d: split(W, q.x, q.y, a, M.range), t: 0, dur: 1.15, ...seen });
      near(W, q, () => { W.tone(55, .8, 'sawtooth', .18, -30); W.noise(.3, .3, 1800); W.noise(.8, .2, 320); W.shake(12); W.later(.24, () => { W.noise(.45, .22, 3800); W.tone(95, .45, 'square', .12, -55); W.shake(8); }); });
    } else if (id === 'shu1') {
      const x = q.x + cos(a) * 16, y = q.y + sin(a) * 10, d = split(W, x, y, a, M.range);
      FX.push({ k: 'shu1', x, y, a, d, t: 0, far: d / M.speed, dur: d / M.speed + .8, ...seen });
      near(W, q, () => { W.tone(48, .9, 'sawtooth', .2, -26); W.noise(.9, .28, 260); W.noise(.3, .25, 2600); W.shake(13); W.later(.18, () => { W.noise(.6, .2, 600); W.shake(9); }); });
    } else if (id === 'shu2') {
      const x = q.x + cos(a) * 18, y = q.y + sin(a) * 12, d = split(W, x, y, a, M.range), far = d / M.speed;
      FX.push({ k: 'shu2', x, y, a, d, t: 0, far, dur: far + .9, ...seen });
      near(W, q, () => { W.noise(far + .2, .24, 1500); W.tone(300, .7, 'sawtooth', .1, -220); W.tone(52, .9, 'square', .15, -20); W.shake(11); W.later(far * .5, () => W.shake(8)); W.later(far + .08, () => { W.noise(.6, .3, 3000); W.tone(70, .7, 'sawtooth', .18, -40); W.shake(14); }); });
    } else if (id === 'enma1') {
      const x = q.x + cos(a) * 26, y = q.y + sin(a) * 18;
      // whoever it opens burns: followed on every screen
      const on = W.enemies().filter((n) => n.alive !== false && hypot(n.x - x, n.y - y) < M.radius + (n.r || 8));
      FX.push({ k: 'enma1', x, y, a, on, t: 0, dur: 1.75, ...seen });
      near(W, q, () => { W.noise(.7, .28, 700); W.tone(70, .7, 'sawtooth', .18, -35); W.noise(1.5, .12, 1500); W.shake(12); W.later(.15, () => W.noise(.8, .2, 2400)); });
    } else if (id === 'hab1') {
      FX.push({ k: 'hab1', x: q.x, y: q.y, a, t: 0, hit: M.delay, dur: M.delay + .95, ...seen });
      near(W, q, () => { W.tone(3000, .3, 'sine', .08, -200); W.later(M.delay, () => { W.noise(.5, .24, 6500); W.tone(52, .9, 'sine', .28, -24); W.tone(1900, .6, 'sine', .1, -900); W.shake(9); }); });
    } else if (id === 'hab2') {
      const d = split(W, q.x, q.y, a, M.range);
      FX.push({ k: 'hab2', x: q.x, y: q.y, a, tx: q.x + cos(a) * d, ty: q.y + sin(a) * d, hit: M.drop, t: 0, dur: 2.2, ...seen });
      near(W, q, () => { W.noise(.5, .2, 1500); W.tone(300, .4, 'sawtooth', .08, -220); W.later(M.drop, () => { W.tone(523, 1.2, 'sine', .09, 20); W.tone(784, 1.2, 'sine', .07, 30); W.noise(1.1, .32, 1200); W.tone(52, 1.1, 'sine', .28, -28); W.tone(880, .9, 'sine', .08, -200); W.shake(16); }); W.later(M.drop + .9, () => { W.tone(1800, .8, 'sine', .06, 700); W.tone(2700, .7, 'sine', .035, 500); }); });
    } else if (id === 'yoru1' || id === 'yoru2') {
      const e = { x: q.x, y: q.y, a, d: split(W, q.x, q.y, a, M.range) };
      FX.push({ k: id, ...e, t: 0, far: e.d / M.speed, dur: id === 'yoru1' ? 2.7 : 3.4, on: inPath(W.enemies(), e, M.half, M.speed), cuts: inPath(W.obstacles().filter((o) => /palm|tree|rock/.test(o.kind)), e, M.half, M.speed), ...seen });
      near(W, q, () => {
        if (id === 'yoru1') { W.noise(.16, .24, 7000); W.tone(2600, .3, 'sawtooth', .08, -1900); W.tone(64, .8, 'sine', .24, -30); W.later(.08, () => { W.noise(.7, .16, 1600); W.shake(7); }); }
        else { W.noise(.2, .3, 5000); W.tone(1800, .25, 'sawtooth', .09, -1500); W.tone(46, 1.2, 'sine', .32, -22); W.shake(15); W.later(.12, () => { W.noise(1.2, .3, 600); W.shake(10); }); }
      });
    } else if (id === 'enma2') {
      const waves = [0, -M.fan, M.fan].map((turn, i) => { const b = a + turn, x = q.x + cos(b) * 16, y = q.y + sin(b) * 12, d = split(W, x, y, b, M.range); return { x, y, a: b, d, born: i * M.every, far: d / M.speed }; });
      const end = waves[2].born + waves[2].far;
      FX.push({ k: 'enma2', x: q.x, y: q.y, a, waves, end, t: 0, dur: end + .8, ...seen });
      near(W, q, () => { for (const w of waves) W.later(w.born, () => { W.noise(.4, .26, 1900); W.tone(520 - w.born * 800, .35, 'sawtooth', .09, -360); W.tone(60, .35, 'square', .12, -25); W.shake(9); }); W.later(end + .06, () => { W.noise(.8, .3, 1100); W.tone(55, .8, 'sawtooth', .2, -30); W.shake(14); }); });
    } else {
      const far = M.range / M.speed;
      FX.push({ k: 'wado2', x: q.x + cos(a) * 16, y: q.y + sin(a) * 12, a, t: 0, far, dur: far + .72, seed: floor(q.x) % 97, ...seen });
      near(W, q, () => { W.noise(.45, .22, 2400); W.tone(620, .4, 'sawtooth', .07, -420); W.tone(70, .4, 'square', .12, -30); W.shake(8); W.later(far + .08, () => { W.noise(.35, .24, 3600); W.tone(110, .4, 'sawtooth', .13, -60); W.shake(7); }); });
    }
  }
  const isNear = (W, q) => hypot(q.x - W.player.x, q.y - W.player.y) < 340, near = (W, q, f) => { if (isNear(W, q)) f(); };

  function world(W, dt) {
    const P = W.player;
    if (W.place().id !== place) { place = W.place().id; FX.length = FLYING.length = CUTS.length = FIRES.length = LATER.length = 0; }
    if (P.wcd) for (const k in P.wcd) P.wcd[k] = max(0, P.wcd[k] - dt);
    harm(W, dt);
    watch(W, P); for (const q of W.mates.values()) if (q.seen) watch(W, q);
    for (let i = FX.length - 1; i >= 0; i--) {
      const e = FX[i];
      if (/charge$/.test(e.k)) { if (!idOf(e.q.move && e.q.move.clip) || e.q.state !== 'attack' || SEEN.get(e.q) !== e.S || e.S.out) FX.splice(i, 1); else e.t = e.q.t; continue; }
      const was = e.t; e.t += dt;
      // the hilt comes home: a click, and the cuts open on whoever was passed
      if (e.k === 'wado1' && was < e.at && e.t >= e.at) {
        e.on = W.enemies().filter((n) => n.alive !== false && onPath(e, n)).map((n) => ({ x: n.x, y: n.y }));
        near(W, e.q, () => { W.tone(2400, .05, 'square', .09, -900); W.tone(95, .55, 'sawtooth', .14, -45); W.later(.05, () => { W.noise(.45, e.on.length ? .26 : .12, 3200); W.noise(.6, .13, 420); W.shake(9); }); });
      }
      if (e.t >= e.dur) FX.splice(i, 1);
    }
  }

  // ---------- what the swords look like: hard-edged blades of light and air. Laid on the pirate's own pixel grid ----------
  const C = { ink: '#0a0e1c', rim: '#2c4a86', deep: '#5c9ee8', ice: '#a8e4ff', white: '#ffffff', gold: '#ffe27a' };
  const TAU = PI * 2, ramp = (t, a, b) => clamp((t - a) / (b - a), 0, 1), out = (k) => 1 - (1 - k) ** 3;
  // ---------- one pixel grid with the pirate ----------
  // The pirate is made of pixels two units wide. Every shape of a sword is laid on that same grid, cell by cell, with hard edges:
  // nothing is smoothed, so nothing comes out finer or softer than whoever swings it.
  const CELL = 2;
  const cells = (g, P) => { const m = g.getTransform(); return P.map(([x, y]) => [(m.a * x + m.c * y + m.e) / CELL, (m.b * x + m.d * y + m.f) / CELL]); };
  const put = (R, row, a, b) => { (R.get(row) || R.set(row, []).get(row)).push([a, b]); };
  function scan(R, Q, H) { // the cells inside a closed shape; a sliver thinner than a cell still gets one
    let lo = Infinity, hi = -Infinity; for (const p of Q) { lo = min(lo, p[1]); hi = max(hi, p[1]); }
    for (let row = max(-1, floor(lo)); row <= min(H, floor(hi)); row++) {
      const y = row + .5, X = [];
      for (let i = 0; i < Q.length; i++) { const [x0, y0] = Q[i], [x1, y1] = Q[(i + 1) % Q.length]; if ((y0 <= y) !== (y1 <= y)) X.push(x0 + (x1 - x0) * (y - y0) / (y1 - y0)); }
      X.sort((u, v) => u - v);
      for (let i = 0; i + 1 < X.length; i += 2) { let a = ceil(X[i] - .5), b = floor(X[i + 1] - .5) + 1; if (b <= a) { a = floor((X[i] + X[i + 1]) / 2); b = a + 1; } put(R, row, a, b); }
    }
  }
  function walk(R, x0, y0, x1, y1, W, H) { // a line one cell thick, never broken
    // only the part that is on the screen
    let t0 = 0, t1 = 1; const dx = x1 - x0, dy = y1 - y0;
    for (const [p, q] of [[-dx, x0 + 1], [dx, W + 1 - x0], [-dy, y0 + 1], [dy, H + 1 - y0]]) { if (!p) { if (q < 0) return; } else if (p < 0) t0 = max(t0, q / p); else t1 = min(t1, q / p); }
    if (t0 > t1) return; const n = max(1, ceil(max(abs(dx), abs(dy)) * (t1 - t0)));
    for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, x = floor(x0 + dx * t), y = floor(y0 + dy * t); put(R, y, x, x + 1); }
  }
  function paint(g, R, col) {
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col;
    for (const [row, L] of R) { L.sort((u, v) => u[0] - v[0]); let [a, b] = L[0]; const done = () => g.fillRect(a * CELL, row * CELL, (b - a) * CELL, CELL); for (const [c, d] of L) { if (c > b) { done(); a = c; b = d; } else b = max(b, d); } done(); }
    g.restore();
  }
  function poly(g, P, col, rim) {
    const Q = cells(g, P), W = g.canvas.width / CELL, H = g.canvas.height / CELL, R = new Map();
    scan(R, Q, H);
    // a needle too thin to fill cells is drawn as the line from tip to tip
    let far = 0, ends = null, area = 0; for (let i = 0; i < Q.length; i++) { const [x, y] = Q[i], [u, v] = Q[(i + 1) % Q.length]; area += x * v - u * y; for (let j = i + 1; j < Q.length; j++) { const d = hypot(Q[j][0] - x, Q[j][1] - y); if (d > far) { far = d; ends = [x, y, Q[j][0], Q[j][1]]; } } }
    if (ends && abs(area) / 2 / far < 1.5) walk(R, ...ends, W, H);
    if (!R.size) return;
    // the rim: one cell all round
    if (rim) { const O = new Map(); for (const [row, L] of R) for (const [a, b] of L) { put(O, row, a - 1, b + 1); put(O, row - 1, a, b); put(O, row + 1, a, b); } paint(g, O, rim); }
    paint(g, R, col);
  }
  // a line through points, w units wide
  function stroke(g, P, w, col) {
    const Q = cells(g, P), W = g.canvas.width / CELL, H = g.canvas.height / CELL, R = new Map(), T = max(1, round(w / CELL));
    for (let i = 0; i + 1 < Q.length; i++) {
      const [x0, y0] = Q[i], [x1, y1] = Q[i + 1], L = hypot(x1 - x0, y1 - y0); walk(R, x0, y0, x1, y1, W, H);
      if (T > 1 && L > .01) { const nx = -(y1 - y0) / L * T / 2, ny = (x1 - x0) / L * T / 2; scan(R, [[x0 + nx, y0 + ny], [x1 + nx, y1 + ny], [x1 - nx, y1 - ny], [x0 - nx, y0 - ny]], H); }
    }
    if (R.size) paint(g, R, col);
  }
  // the points of a piece of an ellipse, as canvas would draw it
  const arc = (x, y, rx, ry, turn, from, to) => Array.from({ length: 13 }, (_, i) => { const a = from + (to - from) * i / 12, u = cos(a) * rx, v = sin(a) * ry; return [x + u * cos(turn) - v * sin(turn), y + u * sin(turn) + v * cos(turn)]; });
  // a needle of light: sharp at both ends, fat a little past the middle, a white heart in it
  function blade(g, x0, y0, x1, y1, w, col = C.ice, rim = C.rim, core = C.white) {
    const L = hypot(x1 - x0, y1 - y0); if (L < 4 || w < .8) return; const nx = -(y1 - y0) / L, ny = (x1 - x0) / L, mx = x0 + (x1 - x0) * .56, my = y0 + (y1 - y0) * .56;
    const shape = (h, a, b) => [[x0 + (mx - x0) * a, y0 + (my - y0) * a], [mx + nx * h, my + ny * h], [x1 + (mx - x1) * b, y1 + (my - y1) * b], [mx - nx * h, my - ny * h]];
    poly(g, shape(w / 2, 0, 0), col, rim); if (core && w > 3) poly(g, shape(w / 4.2, .12, .12), core);
  }
  const cut = (g, x, y, a, len, w, col, rim, core) => blade(g, x - cos(a) * len / 2, y - sin(a) * len / 2, x + cos(a) * len / 2, y + sin(a) * len / 2, w, col, rim, core);
  // a crescent whose back faces the way a: r = half its height, thick = how fat in the middle, sweep = how far round it goes
  function crescent(g, x, y, a, r, thick, col, rim, sweep = 1.45, flat = .8) {
    const n = 16, A = [], B = [], c = cos(a), s = sin(a);
    for (let i = 0; i <= n; i++) { const b = (i / n * 2 - 1) * sweep, u = cos(b) * r * flat, v = sin(b) * r, k = cos(b / sweep * PI / 2); A.push([x + c * u - s * v, y + s * u + c * v]); B.push([x + c * (u - thick * k) - s * v, y + s * (u - thick * k) + c * v]); }
    poly(g, [...A, ...B.reverse()], col, rim);
  }
  function star(g, x, y, r, col = C.white, turn = 0, rim = C.rim) { const P = []; for (let i = 0; i < 8; i++) { const a = turn + i * PI / 4, R = i % 2 ? r * .16 : i % 4 ? r * .55 : r; P.push([x + cos(a) * R, y + sin(a) * R]); } poly(g, P, col, rim, 2); }
  // a ring of dashes opening on the ground
  function ring(g, x, y, r, w, col, turn = 0) { if (w < .8) return; for (let i = 0; i < 14; i++) stroke(g, arc(x, y, r, r * .45, 0, turn + i * TAU / 14, turn + i * TAU / 14 + .3), w, col); }
  // pieces of the world coming off, t seconds after the break
  function shards(g, x, y, t, n, seed, speed, life, col = C.ice, rim = C.rim) {
    if (t < 0 || t > life) return; const left = 1 - t / life;
    for (let i = 0; i < n; i++) {
      const a = rnd(seed + i) * TAU, v = speed * (.35 + rnd(seed + i + 40)), px = x + cos(a) * v * out(min(1, t / life)) * life, py = y + sin(a) * v * .6 * out(min(1, t / life)) * life + 150 * t * t - 60 * t, z = (3 + 7 * rnd(seed + i + 80)) * left, turn = a + t * (6 + 9 * rnd(seed + i + 9));
      poly(g, [[px + cos(turn) * z * 1.7, py + sin(turn) * z * 1.7], [px + cos(turn + 2.4) * z, py + sin(turn + 2.4) * z], [px + cos(turn - 2.4) * z * .7, py + sin(turn - 2.4) * z * .7]], i % 3 ? col : C.white, rim, 2);
    }
  }
  // needles rushing into a point while power gathers
  function inward(g, x, y, t, u, seed, n = 28, col = C.ice) {
    for (let i = 0; i < n; i++) { const k = (rnd(seed + i) + t * (2.6 + rnd(seed + i + 3) * 2)) % 1, a = rnd(seed + i + 7) * TAU, R = 150 * (1 - k) + 16, len = 16 + 46 * k * u; blade(g, x + cos(a) * (R + len), y + sin(a) * (R + len) * .65, x + cos(a) * R, y + sin(a) * R * .65, 1 + 5 * k * u, col, null); }
  }

  const HIP = 16; // how high the hands are above the feet
  const DRAW = {
    // low over the sheath: the light goes out of the world, everything rushes to the hilt, a gleam grows on the guard
    wado1charge: {
      dim: (e) => .6 * ramp(e.t, 0, MOVES.wado1.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.wado1.wu), c = cos(q.face), s = sin(q.face), hx = q.x - c * 4, hy = q.y - HIP + 2 - s * 3;
        inward(g, hx, hy, e.t, u, 3);
        ring(g, q.x, q.y, 58 - 36 * u, 2 + 2 * u, C.ice, e.t * 5); ring(g, q.x, q.y, 90 - 60 * u, 2, C.deep, -e.t * 3);
        // white light standing up from the ground round the swordsman
        for (let i = 0; i < 16; i++) { const k = (rnd(i + 60) + e.t * 2.2) % 1, x = q.x + (rnd(i + 70) - .5) * 44, y = q.y + 4 - k * 34; blade(g, x, y + 6, x, y - 8 - 22 * u * (1 - k), 4 * (1 - k) + 1, i % 3 ? C.ice : C.white, null); }
        blade(g, hx - c * 2, hy - s, hx - c * 24, hy - s * 15 + 8, 6, C.white, C.rim);
        if (u > .4) { const r = 5 + 34 * ramp(u, .4, 1) * (floor(now / 40) % 2 ? 1 : .75); star(g, hx + c * 5, hy - 1, r, C.white, .1); if (u > .75) { star(g, hx + c * 5, hy - 1, r * .45, C.gold, .1); cut(g, hx + c * 5, hy - 1, 0, 90 * ramp(u, .75, 1), 3, C.white, null); } }
      },
    },
    // one line through the world, a held breath, and then all of it opens at once
    wado1: {
      dim(e) { return e.t < .12 ? .45 : e.t < e.at ? .5 + .22 * ramp(e.t, .12, .24) : .72 * (1 - ramp(e.t, e.at + .22, e.at + .55)); },
      flash(e) { const d = e.t - e.at; return max(.8 * (1 - ramp(e.t, 0, .1)), d >= .06 ? .85 * (1 - ramp(d, .06, .2)) : 0); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, 0, .1)), fade = 1 - ramp(e.t, e.at + .3, e.dur);
        blade(g, e.x - c * 10, e.y - s * 10, e.x + c * (e.d * k + 30), e.y + s * (e.d * k + 30), 9 * fade, C.ink, C.ice, null);
      },
      over(g, e, now) {
        const c = cos(e.a), s = sin(e.a), y = e.y - HIP, t = e.t, d = t - e.at, ex = e.x + c * e.d, ey = y + s * e.d, mx = e.x + c * e.d * .6, my = y + s * e.d * .6;
        if (d < 0) {
          // the pass, and the line it leaves across the whole view
          const k = out(ramp(t, 0, .07)), far = -240 + (e.d + 600) * k, w = t < .12 ? 1 : .5 + .14 * (floor(now / 60) % 2);
          blade(g, e.x - c * 250, y - s * 250, e.x + c * far, y + s * far, 15 * w, C.white, C.ink, null);
          if (t < .2) { blade(g, e.x - c * 40, y - s * 40, ex + c * 50 * k, ey + s * 50 * k, 34 * (1 - ramp(t, .04, .2)), C.ice, C.rim); }
          for (let i = 0; i < 18; i++) { const off = (i - 8.5) * 6 + (rnd(i) - .5) * 8, from = rnd(i + 2) * .5 + t * 2, len = (.7 - t * 2.4) * (.5 + rnd(i + 5)); if (len > .04) blade(g, e.x + c * e.d * from - s * off, y + s * e.d * from + c * off, e.x + c * e.d * (from + len) - s * off, y + s * e.d * (from + len) + c * off, 3 + 4 * rnd(i + 8), i % 3 ? C.ice : C.white, null); }
          // the breath held: motes hang along the cut, and the hilt catches the light
          if (t > .14) { for (let i = 0; i < 26; i++) { const f = rnd(i + 30) * 1.5 - .25, off = (rnd(i + 31) - .5) * 46, up = (t - .14) * (10 + 18 * rnd(i + 32)); cut(g, e.x + c * e.d * f - s * off, y + s * e.d * f + c * off - up, -PI / 2, 5 + 7 * rnd(i + 33), 2, C.white, null); } }
          if (t > e.at - .12) star(g, ex - c * 6, ey, 26 * ramp(t, e.at - .12, e.at), C.gold, .2);
          return;
        }
        // where the cuts are: round everyone who was passed, and down the whole line
        const at = (e.on || []).map((n) => [n.x, n.y - HIP]), hubs = at.length ? [...at, [mx, my]] : [[mx, my], [ex, ey]];
        if (d < .06 && !e.calm) {
          g.fillStyle = C.ink; g.fillRect(e.cam[0] - 60, e.cam[1] - 60, 1500, 900);
          for (let i = 0; i < 16; i++) { const [hx, hy] = hubs[i % hubs.length], wide = i < 4; cut(g, hx + (wide ? 0 : (rnd(i + 21) - .5) * 420), hy + (wide ? 0 : (rnd(i + 22) - .5) * 220), e.a + (i % 2 ? 1 : -1) * (.35 + 1.1 * rnd(i + 3)), wide ? 900 : 200 + 420 * rnd(i + 4), wide ? 16 + 20 * rnd(i) : 2 + 6 * rnd(i), i % 5 === 4 ? C.ice : C.white, null); }
          return;
        }
        const q = d - .06;
        // the storm: long thin cuts opening one over another
        for (let i = 0; i < 58; i++) {
          const born = .17 * rnd(i + 100), life = ramp(q, born, born + .3); if (q < born || life >= 1) continue;
          const [hx, hy] = hubs[i % hubs.length], a = rnd(i + 101) * PI, len = (120 + 340 * rnd(i + 102)) * out(ramp(q, born, born + .05)), big = i % 9 === 0;
          cut(g, hx + (rnd(i + 103) - .5) * (i % 3 ? 90 : 320), hy + (rnd(i + 104) - .5) * (i % 3 ? 60 : 160), a, len, (big ? 24 : 4 + 6 * rnd(i + 105)) * (1 - life), big ? C.deep : i % 4 === 1 ? C.ice : C.white, big || i % 3 === 0 ? C.rim : null, C.white);
        }
        // the great line bursts open, and a cross on everyone
        blade(g, e.x - c * 260, y - s * 260, e.x + c * (e.d + 320), y + s * (e.d + 320), 46 * (1 - ramp(q, .02, .26)), C.ice, C.rim);
        for (const [hx, hy] of at) {
          const k = out(ramp(q, 0, .06)), w = 22 * (1 - ramp(q, .16, .4));
          for (const b of [e.a + .8, e.a - .85]) cut(g, hx, hy, b, 150 * k, w, C.white, C.ink, null);
          if (q < .14) star(g, hx, hy, 14 + 300 * q, C.white, .4);
          ring(g, hx, hy + HIP, 12 + 90 * out(ramp(q, 0, .35)), 5 * (1 - ramp(q, .05, .35)), C.white, q * 4);
        }
        for (let i = 0; i < hubs.length; i++) shards(g, hubs[i][0], hubs[i][1], q, 14, 200 + i * 31, 210, .5);
      },
    },
    // the air is wound tight round the blade
    wado2charge: {
      dim: (e) => .5 * ramp(e.t, 0, MOVES.wado2.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.wado2.wu), c = cos(q.face), s = sin(q.face), x = q.x - c * 10, y = q.y - HIP - 6 - s * 8;
        inward(g, x, y, e.t, u, 50, 22);
        for (let i = 0; i < 9; i++) { const b = e.t * (11 + i * 1.7) * (i % 2 ? 1 : -.8) + i * 2.4; crescent(g, x, y, b, (10 + i * 5) * (.45 + .75 * u), 2 + 5 * u * (1 - i / 12), i % 3 === 0 ? C.white : i % 3 === 1 ? C.ice : C.deep, i < 3 ? C.rim : null, .85, 1); }
        ring(g, q.x, q.y, 22 + 26 * u, 3, C.ice, e.t * 7);
        for (let i = 0; i < 14; i++) { const k = (rnd(i + 20) + e.t * 1.8) % 1, px = q.x + (rnd(i + 30) - .5) * 76, py = q.y + 6 - k * 40 * u, z = 2 + 4 * rnd(i + 31) * (1 - k); poly(g, [[px - z, py], [px, py - z * 1.3], [px + z, py + 1], [px, py + z * .6]], i % 2 ? '#8a7a5a' : '#c8b890', C.ink, 2); }
        if (u > .6) { const r = 6 + 26 * ramp(u, .6, 1) * (floor(now / 40) % 2 ? 1 : .7); star(g, x, y, r, C.white, e.t * 4); }
      },
    },
    // thirty-six pounds of it: a flying storm of cuts and torn air, the ground split under it, and the whole path bursting after
    wado2: {
      dim(e) { return .5 * (1 - ramp(e.t, e.far + .18, e.far + .5)); },
      flash(e) { return max(.75 * (1 - ramp(e.t, 0, .1)), e.t >= e.far + .08 ? .6 * (1 - ramp(e.t, e.far + .08, e.far + .2)) : 0); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), gone = MOVES.wado2.speed * min(e.t, e.far); if (gone < 8) return; const fade = 1 - ramp(e.t, e.far + .35, e.dur);
        blade(g, e.x, e.y, e.x + c * gone, e.y + s * gone, 15 * fade, C.ink, C.ice, null);
        for (let i = 1; i * 24 < gone; i++) { const px = e.x + c * i * 24, py = e.y + s * i * 24, side = i % 2 ? 1 : -1, len = (12 + 18 * rnd(i + e.seed)) * fade; blade(g, px, py, px - c * len * .5 - s * side * len, py - s * len * .5 + c * side * len * .6, 6 * fade, C.ink, C.ice, null); }
      },
      over(g, e, now) {
        const M = MOVES.wado2, c = cos(e.a), s = sin(e.a), t = min(e.t, e.far), gone = M.speed * t, y = e.y - HIP, x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .14), f = floor(now / 45);
        // the release
        if (e.t < .24) { ring(g, e.x - c * 14, e.y, 16 + 100 * out(ramp(e.t, 0, .24)), 7 * (1 - ramp(e.t, .05, .24)), C.white, e.t * 6); }
        if (die < 1) {
          const R = (34 + 30 * ramp(t, 0, .18)) * (1 + die * .5), jit = (k) => rnd(k + f * 7) - .5;
          // torn air streaming back off it, never the same twice
          for (let i = 0; i < 22; i++) { const off = (rnd(i + 40) - .5) * R * 2, lead = sqrt(max(0, 1 - (off / R) ** 2)) * R * .5, len = min(gone, 30 + 190 * rnd(i + f * 3 + 41)) * (1 - die), px = x + c * (lead - 12) - s * off, py = hy + s * (lead - 12) + c * off; blade(g, px - c * len - s * jit(i) * 22, py - s * len + c * jit(i) * 22, px, py, 3 + 9 * rnd(i + f + 42) * (1 - abs(off) / R), i % 4 === 0 ? C.deep : i % 4 === 1 ? C.white : C.ice, i % 4 ? null : C.rim); }
          // the storm riding with it
          for (let i = 0; i < 34; i++) { const back = rnd(i + f * 3) * min(gone, 130), off = (rnd(i + f * 3 + 7) - .5) * R * 2.3; cut(g, x - c * back - s * off, hy - s * back + c * off, rnd(i + f + 11) * PI, (30 + 70 * rnd(i + f + 5)) * (1 - die), 2 + 4 * rnd(i + 17), i % 3 ? C.white : C.ice, i % 4 ? null : C.rim); }
          // the big cut itself: very tall, very thin, sharp at both tips, leading the storm
          crescent(g, x + c * 4, hy + s * 4, e.a, R * 1.35, 9 * (1 - die), C.ice, C.rim, 1.5, .6);
          crescent(g, x + c * 5, hy + s * 5, e.a, R * 1.3, 4 * (1 - die), C.white, null, 1.45, .6);
        }
        // and then the whole way it came opens
        const q = e.t - e.far - .08;
        if (q >= 0) {
          for (let i = 0; i < 30; i++) {
            const born = .09 * rnd(i + 300), life = ramp(q, born, born + .26); if (q < born || life >= 1) continue;
            const along = gone * (.15 + .9 * rnd(i + 301)), off = (rnd(i + 302) - .5) * 40, big = i % 8 === 0;
            cut(g, e.x + c * along - s * off, y + s * along + c * off, e.a + (i % 2 ? 1 : -1) * (.6 + .9 * rnd(i + 303)), (70 + 130 * rnd(i + 304)) * out(ramp(q, born, born + .05)), (big ? 20 : 4 + 5 * rnd(i + 305)) * (1 - life), big ? C.deep : i % 3 ? C.white : C.ice, big || i % 3 === 0 ? C.rim : null);
          }
          ring(g, x, hy + HIP, 14 + 110 * out(ramp(q, 0, .3)), 6 * (1 - ramp(q, .05, .3)), C.white, q * 4);
          for (let i = 0; i < 4; i++) { const along = gone * (.25 + .25 * i); shards(g, e.x + c * along, y + s * along, q, 9, 400 + i * 17, 170, .42); }
        }
        // stones torn up as it goes over them
        for (let i = 0; i < 16; i++) { const at = i / 16 * M.range; if (at > gone) break; const age = e.t - at / M.speed; if (age > .4) continue; const side = i % 2 ? 1 : -1, off = side * (8 + 90 * age), px = e.x + c * at - s * off, py = e.y + s * at + c * off - 130 * age + 300 * age * age, z = 6 * (1 - age / .4); poly(g, [[px - z, py], [px - z * .2, py - z], [px + z, py - z * .2], [px + z * .3, py + z * .8]], i % 3 ? '#c8b890' : '#8a7a5a', C.ink, 2); }
      },
    },
  };

  // the cursed blade: white heart, blood red, black rim
  const K = { ink: '#14040a', rim: '#4a0622', deep: '#b0143c', hot: '#ff4a68', white: '#fff2f4' };
  // a jagged red crackle from one point to another
  function crackle(g, x0, y0, x1, y1, seed, w, col = K.hot) {
    const P = [[x0, y0]]; for (let i = 1; i < 6; i++) P.push([x0 + (x1 - x0) * i / 6 + (rnd(seed + i) - .5) * 18, y0 + (y1 - y0) * i / 6 + (rnd(seed + i + 9) - .5) * 18]); P.push([x1, y1]);
    stroke(g, P, w + 4, K.ink); stroke(g, P, w, col);
  }
  // the curse standing up off the steel
  function curse(g, x, y, t, u, seed, n = 14, tall = 40) {
    for (let i = 0; i < n; i++) { const k = (rnd(seed + i) + t * (1.8 + rnd(seed + i + 2))) % 1, px = x + (rnd(seed + i + 4) - .5) * 30, py = y + 6 - k * tall * u; blade(g, px + (rnd(seed + i + 6) - .5) * 10, py + 8, px, py - 10 - 24 * u * (1 - k), (7 * (1 - k) + 1) * u, i % 3 ? K.deep : K.ink, i % 3 ? K.ink : K.deep, i % 4 ? null : K.hot); }
  }
  Object.assign(DRAW, {
    kite1charge: {
      dim: (e) => .55 * ramp(e.t, 0, MOVES.kite1.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.kite1.wu), c = cos(q.face), s = sin(q.face), x = q.x - c * 14, y = q.y - HIP + 1 - s * 10;
        inward(g, x, y, e.t, u, 500, 24, K.hot); curse(g, x, y, e.t, u, 520);
        ring(g, q.x, q.y, 56 - 34 * u, 3, K.hot, e.t * -6);
        for (let i = 0; i < 4; i++) { const a = rnd(i + floor(now / 50) * 3) * TAU, R = 18 + 26 * u; crackle(g, x, y, x + cos(a) * R, y + sin(a) * R * .7, i + floor(now / 50), 2); }
        if (u > .55) star(g, x, y, 8 + 26 * ramp(u, .55, 1) * (floor(now / 40) % 2 ? 1 : .7), K.white, .2, K.deep);
      },
    },
    // one lean red-edged cut, faster than the eye; a breath later the curse opens on everything it went through
    kite1: {
      dim(e) { return .55 * (1 - ramp(e.t, e.far + .28, e.far + .6)); },
      flash(e) { return .7 * (1 - ramp(e.t, 0, .09)); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), gone = min(e.d, MOVES.kite1.speed * e.t), fade = 1 - ramp(e.t, .5, e.dur); if (gone < 8) return;
        blade(g, e.x, e.y, e.x + c * gone, e.y + s * gone, 8 * fade, K.ink, K.deep, null);
      },
      over(g, e, now) {
        const M = MOVES.kite1, c = cos(e.a), s = sin(e.a), y = e.y - HIP, gone = min(e.d, M.speed * e.t), x = e.x + c * gone, hy = y + s * gone, f = floor(now / 40), die = ramp(e.t, e.far, e.far + .16);
        if (die < 1) {
          const R = (46 + 34 * ramp(e.t, 0, .12)) * (1 + die * .4);
          // the air it drags: long needles back to the hand
          for (let i = 0; i < 16; i++) { const off = (rnd(i + 540) - .5) * R * 1.5, len = min(gone, 60 + 200 * rnd(i + f + 541)) * (1 - die), px = x - s * off - c * abs(off) * .3, py = hy + c * off - s * abs(off) * .3; blade(g, px - c * len + s * (rnd(i + f + 543) - .5) * len * .35, py - s * len - c * (rnd(i + f + 543) - .5) * len * .35, px, py, 2 + 5 * rnd(i + 542) * (1 - die), i % 3 === 0 ? K.hot : i % 3 === 1 ? K.white : K.deep, i % 3 === 2 ? K.ink : null, i % 4 ? null : K.white); }
          crescent(g, x, hy, e.a, R * 1.18, 11 * (1 - die), K.deep, K.ink, 1.5, .62);
          crescent(g, x + c * 2, hy + s * 2, e.a, R * 1.12, 6 * (1 - die), K.hot, null, 1.45, .62);
          crescent(g, x + c * 3, hy + s * 3, e.a, R * 1.06, 3 * (1 - die), K.white, null, 1.4, .62);
          if (!die) for (const side of [-1, 1]) crackle(g, x - s * side * R, hy + c * side * R, x - c * 46 - s * side * R * .7, hy - s * 46 + c * side * R * .7, f + side * 7, 2);
        }
        // the line it leaves hangs a moment
        if (e.t > e.far * .5 && e.t < .42) blade(g, e.x - c * 30, y - s * 30, e.x + c * (e.d + 40), y + s * (e.d + 40), 5 * (1 - ramp(e.t, .25, .42)), K.white, K.deep, null);
        (e.on || []).forEach((n, j) => {
          const q = e.t - n.at; if (q < 0 || q > .45) return; const nx = n.x, ny = n.y - HIP, k = out(ramp(q, 0, .05)), w = 20 * (1 - ramp(q, .14, .4));
          for (const [b, lag, len] of [[e.a + 1.05, 0, 170], [e.a - .6, .04, 130], [e.a + .25, .07, 100]]) if (q >= lag) cut(g, nx, ny, b, len * k, w * (len / 170), K.white, K.deep, null);
          for (let i = 0; i < 10; i++) { const a = rnd(j * 17 + i + 560) * PI, born = .1 * rnd(i + 561), life = ramp(q, born, born + .2); if (q >= born && life < 1) cut(g, nx + (rnd(i + 562) - .5) * 50, ny + (rnd(i + 563) - .5) * 34, a, 40 + 80 * rnd(i + j), 5 * (1 - life), i % 2 ? K.hot : K.white, i % 3 ? null : K.ink); }
          if (q < .12) star(g, nx, ny, 14 + 260 * q, K.white, .3, K.deep);
          shards(g, nx, ny, q, 12, 600 + j * 23, 200, .42, K.hot, K.ink);
        });
      },
    },
    // the blade goes up and the whole light with it
    kite2charge: {
      dim: (e) => .7 * ramp(e.t, 0, MOVES.kite2.wu * .7),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.kite2.wu), x = q.x - cos(q.face) * 4, y = q.y - HIP - 18 - 8 * u;
        inward(g, x, y, e.t, u, 700, 30, K.hot); curse(g, q.x, q.y, e.t, u, 720, 22, 70);
        ring(g, q.x, q.y, 80 - 52 * u, 4 * u + 1, K.hot, e.t * 4); ring(g, q.x, q.y, 120 - 84 * u, 2, K.deep, -e.t * 5);
        if (u > .35) { const h = 260 * out(ramp(u, .35, .95)), w = 16 * ramp(u, .35, 1) * (floor(now / 45) % 2 ? 1 : .8); blade(g, x, y + 8, x, y - h, w, K.deep, K.ink, K.white); for (let i = 0; i < 5; i++) { const a = rnd(i + floor(now / 50)) * h; crackle(g, x, y - a, x + (rnd(i + floor(now / 50) + 3) - .5) * 60, y - a - 14, i * 9 + floor(now / 50), 2); } }
        if (u > .7) star(g, x, y, 10 + 30 * ramp(u, .7, 1), K.white, e.t * 5, K.deep);
      },
    },
    // it comes down: black and white for an instant, a blade as tall as the sky, the ground opens, then the curse erupts out of the crack
    kite2: {
      dim(e) { return .68 * (1 - ramp(e.t, .55, .95)); },
      flash(e) { return max(e.t >= .07 ? .85 * (1 - ramp(e.t, .07, .2)) : 0, e.t >= .24 ? .5 * (1 - ramp(e.t, .24, .36)) : 0); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), k = out(ramp(e.t, .02, .12)), fade = 1 - ramp(e.t, .8, e.dur), far = (e.d + 30) * k; if (far < 6) return;
        for (let i = 1; i * 20 < far; i++) { const px = e.x + c * i * 20, py = e.y + s * i * 20, side = i % 2 ? 1 : -1, len = (16 + 30 * rnd(i + 800)) * fade, tx = px + c * len * .7 - s * side * len, ty = py + s * len * .7 + c * side * len * .55; blade(g, px, py, tx, ty, 8 * fade, K.ink, K.deep, null); blade(g, (px + tx) / 2, (py + ty) / 2, tx + c * len * .6, ty + s * len * .6 - side * len * .2, 5 * fade, K.ink, K.deep, null); }
        blade(g, e.x - c * 4, e.y - s * 4, e.x + c * far, e.y + s * far, 26 * fade, K.ink, K.hot, null);
        blade(g, e.x + c * 10, e.y + s * 10, e.x + c * far * .92, e.y + s * far * .92, 8 * fade * (.7 + .3 * rnd(floor(e.t * 20))), K.deep, null, K.hot);
      },
      over(g, e, now) {
        const c = cos(e.a), s = sin(e.a), t = e.t, mx = e.x + c * e.d * .5, my = e.y + s * e.d * .5;
        if (t < .07 && !e.calm) {
          g.fillStyle = K.ink; g.fillRect(e.cam[0] - 60, e.cam[1] - 60, 1500, 900);
          blade(g, mx - c * 90, my - 520, mx + c * 60, my + 260, 74, K.white, K.deep, null);
          for (let i = 0; i < 12; i++) { const side = i % 2 ? 1 : -1; cut(g, mx + (rnd(i + 810) - .5) * 200, my + (rnd(i + 811) - .5) * 100, side * (.15 + .5 * rnd(i + 812)), 180 + 380 * rnd(i + 813), 2 + 6 * rnd(i + 814), i % 3 ? K.white : K.hot, null, null); }
          return;
        }
        // the falling edge: a wall of steel light standing on the whole crack
        const w = 1 - ramp(t, .1, .42);
        if (w > 0) for (let i = 0; i <= 6; i++) { const f = i / 6, px = e.x + c * (14 + e.d * f), py = e.y + s * (14 + e.d * f), h = (150 + 190 * sin(f * PI * .9 + .2)) * out(ramp(t, 0, .1)); blade(g, px - 16, py - h, px + 3, py + 8, (i % 2 ? 9 : 22) * w, i % 2 ? K.hot : K.white, K.deep, i % 2 ? K.white : null); }
        if (t < .3) { crescent(g, e.x + c * 34, e.y + s * 34 - 34, e.a + .5 * (c < 0 ? -1 : 1), 70 + 60 * out(ramp(t, 0, .1)), 14 * (1 - ramp(t, .06, .3)), K.white, K.deep, 1.6, .7); ring(g, e.x + c * e.d * .6, e.y + s * e.d * .6, 20 + 180 * out(ramp(t, 0, .3)), 8 * (1 - ramp(t, .05, .3)), K.white, t * 5); }
        // the eruption out of the crack
        const q = t - .24;
        if (q >= 0) {
          for (let i = 0; i < 34; i++) { const born = .14 * rnd(i + 820), life = ramp(q, born, born + .28); if (q < born || life >= 1) continue; const f = rnd(i + 821), px = e.x + c * e.d * f + (rnd(i + 822) - .5) * 26, py = e.y + s * e.d * f, h = (60 + 150 * rnd(i + 823)) * out(ramp(q, born, born + .06)), lean = (rnd(i + 824) - .5) * h * .9, big = i % 7 === 0; blade(g, px, py + 6, px + lean, py - h, (big ? 20 : 4 + 6 * rnd(i + 825)) * (1 - life), big ? K.deep : i % 3 ? K.white : K.hot, big || i % 3 === 0 ? K.ink : null, i % 2 ? K.white : null); }
          for (let i = 0; i < 14; i++) { const a = rnd(i + 830) * PI, born = .1 * rnd(i + 831), life = ramp(q, born, born + .24); if (q >= born && life < 1) cut(g, mx + (rnd(i + 832) - .5) * e.d, my - 20 + (rnd(i + 833) - .5) * 70, a, 90 + 200 * rnd(i + 834), 6 * (1 - life), i % 3 ? K.white : K.hot, i % 2 ? K.ink : null); }
          for (let i = 0; i < 4; i++) shards(g, e.x + c * e.d * (.2 + .27 * i), e.y + s * e.d * (.2 + .27 * i) - 8, q, 10, 840 + i * 13, 190, .5, K.hot, K.ink);
        }
        // slabs of ground thrown up
        for (let i = 0; i < 18; i++) { const age = t - .02 - .1 * rnd(i + 850); if (age < 0 || age > .6) continue; const f = rnd(i + 851), side = i % 2 ? 1 : -1, off = side * (10 + 110 * age * (.5 + rnd(i + 852))), px = e.x + c * e.d * f - s * off, py = e.y + s * e.d * f + c * off * .6 - (170 + 90 * rnd(i + 853)) * age + 380 * age * age, z = (4 + 7 * rnd(i + 854)) * (1 - age / .6), r = age * (5 + 6 * rnd(i)); poly(g, [0, 1, 2, 3].map((j) => [px + cos(r + j * PI / 2) * z * (j % 2 ? .7 : 1.3), py + sin(r + j * PI / 2) * z * (j % 2 ? .7 : 1)]), i % 3 ? '#8a7458' : '#c8b088', K.ink, 2); }
      },
    },
  });

  // the black blade: black steel with a violet edge and a white spark in it
  const V = { ink: '#07030f', edge: '#b46cff', deep: '#4a1c82', pale: '#e6ccff', white: '#ffffff' };
  // a black cut: violet rim, black body, a thread of white
  const dark = (g, x0, y0, x1, y1, w, core = V.white) => blade(g, x0, y0, x1, y1, w, V.ink, V.edge, w > 7 ? core : null);
  const darkCut = (g, x, y, a, len, w, core) => dark(g, x - cos(a) * len / 2, y - sin(a) * len / 2, x + cos(a) * len / 2, y + sin(a) * len / 2, w, core);
  function slab(g, px, py, z, r, i) { poly(g, [0, 1, 2, 3].map((j) => [px + cos(r + j * PI / 2) * z * (j % 2 ? .7 : 1.3), py + sin(r + j * PI / 2) * z * (j % 2 ? .7 : 1)]), i % 3 ? '#6e5c50' : '#a8927a', V.ink, 2); }
  Object.assign(DRAW, {
    // the run: the light drains, black wind tears off the blade
    shu1charge: {
      dim: (e) => .62 * ramp(e.t, 0, MOVES.shu1.wu * .6),
      over(g, e, now) {
        const q = e.q, c = cos(q.face), s = sin(q.face), u = ramp(e.t, 0, MOVES.shu1.wu), x = q.x, y = q.y - HIP, run = ramp(e.t, .14, .24) * (1 - ramp(e.t, .46, .56)), f = floor(now / 40);
        for (let i = 0; i < 22; i++) { const off = (rnd(i + 900) - .5) * 54, len = (40 + 130 * rnd(i + f + 901)) * run; if (len > 8) blade(g, x - c * (18 + len) - s * off, y - s * (18 + len) + c * off, x - c * 10 - s * off * .7, y - s * 10 + c * off * .7, 2 + 6 * rnd(i + 902), i % 3 ? V.ink : V.pale, i % 3 ? V.edge : null, null); }
        if (e.t > .42) { const k = ramp(e.t, .42, MOVES.shu1.wu); inward(g, x, y - 30, e.t, k, 910, 26, V.edge); ring(g, q.x, q.y, 64 - 40 * k, 3 + 2 * k, V.edge, e.t * 6); dark(g, x, y - 16, x - c * 6, y - 40 - 130 * k, 12 * k * (f % 2 ? 1 : .8)); for (let i = 0; i < 4; i++) crackle(g, x, y - 26, x + (rnd(i + f) - .5) * 80, y - 26 - 80 * rnd(i + f + 3) * k, i * 5 + f, 2, V.edge); if (k > .5) star(g, x, y - 30 - 10 * k, 8 + 30 * ramp(k, .5, 1), V.white, e.t * 6, V.deep); }
        else curse2(g, q.x - c * 16, q.y - 8, e.t, u);
      },
    },
    // the blow lands and the shock goes on: black blades bursting out of the floor one after another, far ahead
    shu1: {
      dim(e) { return .66 * (1 - ramp(e.t, e.far + .35, e.far + .75)); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), gone = min(e.d, MOVES.shu1.speed * e.t), fade = 1 - ramp(e.t, e.far + .4, e.dur); if (gone < 8) return;
        blade(g, e.x - c * 8, e.y - s * 8, e.x + c * gone, e.y + s * gone, 34 * fade, V.ink, V.edge, null);
        for (let i = 1; i * 22 < gone; i++) for (const side of [-1, 1]) { const px = e.x + c * i * 22, py = e.y + s * i * 22, len = (22 + 30 * rnd(i * 3 + side + 920)) * fade; blade(g, px, py, px + c * len * .5 - s * side * len, py + s * len * .5 + c * side * len * .55, 8 * fade, V.ink, V.edge, null); }
      },
      over(g, e, now) {
        const M = MOVES.shu1, c = cos(e.a), s = sin(e.a), t = e.t, gone = min(e.d, M.speed * t), bx = e.x, by = e.y - HIP;
        // the swing itself, and the ring of the blow
        if (t < .28) { const k = out(ramp(t, 0, .09)); crescent(g, bx + c * 14, by - 18, e.a + .55 * (c < 0 ? -1 : 1), 60 + 70 * k, 24 * (1 - ramp(t, .05, .28)), V.ink, V.edge, 1.7, .72); ring(g, e.x, e.y, 20 + 150 * out(ramp(t, 0, .28)), 9 * (1 - ramp(t, .05, .28)), V.pale, t * 5); }
        // the shock: walls of black edges rising where it has got to, taller the farther it runs
        for (let i = 0; i * 26 < e.d; i++) {
          const along = 10 + i * 26; if (along > gone) break; const age = t - along / M.speed, life = ramp(age, .02, .42); if (life >= 1) continue;
          const px = e.x + c * along, py = e.y + s * along, h = (55 + 95 * along / e.d) * (.6 + .8 * rnd(i + 940)) * out(ramp(age, 0, .06));
          // never two alike: each burst leans its own way, and they cross one another
          for (let j = 0; j < 4; j++) { const r = rnd(i * 7 + j + 941), lean = (r - .5) * 1.7 + (j % 2 ? .25 : -.25) * (i % 2 ? 1 : -1), hh = h * (j ? .4 + .5 * rnd(i + j * 13) : 1.1), w = (j ? 8 + 6 * r : 24) * (1 - life), ox = (rnd(i + j + 948) - .5) * 26; dark(g, px + ox - sin(lean) * 8, py + 8, px + ox + sin(lean) * hh, py - cos(lean) * hh, w, j % 2 ? V.pale : V.white); }
          if (age < .12) star(g, px, py - 4, 10 + 140 * age, V.white, i, V.deep);
          for (let j = 0; j < 3; j++) { if (age > .4) break; const side = j % 2 ? 1 : -1, off = side * (8 + 100 * age * (.4 + rnd(i + j + 942))); slab(g, px - s * off, py + c * off * .6 - (150 + 80 * rnd(i * j + 943)) * age + 380 * age * age, (4 + 7 * rnd(i + j + 944)) * (1 - age / .4), age * 9 + j, i + j); }
        }
        // where it dies out, it all lets go
        const q = t - e.far - .1;
        if (q >= 0) {
          const ex = e.x + c * e.d, ey = e.y + s * e.d - HIP;
          for (let i = 0; i < 24; i++) { const born = .1 * rnd(i + 950), life = ramp(q, born, born + .3); if (q < born || life >= 1) continue; darkCut(g, ex - c * e.d * .4 * rnd(i + 951), ey - s * e.d * .4 * rnd(i + 951) + (rnd(i + 952) - .5) * 60, rnd(i + 953) * PI, (80 + 220 * rnd(i + 954)) * out(ramp(q, born, born + .05)), (i % 6 ? 6 : 20) * (1 - life)); }
          shards(g, ex, ey, q, 24, 960, 260, .5, V.edge, V.ink);
        }
      },
    },
    // the full turn: the air is dragged round and round the black blade
    shu2charge: {
      dim: (e) => .72 * ramp(e.t, 0, MOVES.shu2.wu * .7),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.shu2.wu), x = q.x, y = q.y - HIP - 4, f = floor(now / 40);
        inward(g, x, y, e.t, u, 970, 40, V.edge); inward(g, x, y, e.t + .4, u, 975, 18, V.pale);
        // the circle the blade draws, drawn again and again, wider each turn
        for (let i = 0; i < 7; i++) { const b = e.t * (13 + i * 1.3) + i * 1.9, r = (14 + i * 9) * (.35 + .8 * u); crescent(g, x, y + 4, b, r, (3 + 9 * u) * (1 - i / 9), i % 2 ? V.ink : V.deep, V.edge, 1.25, 1); }
        ring(g, q.x, q.y, 34 + 70 * u, 4 + 3 * u, V.edge, e.t * 8); ring(g, q.x, q.y, 130 - 80 * u, 2, V.pale, -e.t * 5);
        for (let i = 0; i < 22; i++) { const k = (rnd(i + 980) + e.t * 1.5) % 1, a = rnd(i + 981) * TAU + e.t * 7, R = 26 + 56 * rnd(i + 982); slab(g, q.x + cos(a) * R, q.y + sin(a) * R * .45 - k * 70 * u, (2 + 5 * rnd(i + 983)) * u * (1 - k * .6), a, i); }
        if (u > .5) { for (let i = 0; i < 5; i++) crackle(g, x, y, x + (rnd(i + f) - .5) * 190 * u, y + (rnd(i + f + 7) - .5) * 130 * u, i * 11 + f, 2, V.edge); star(g, x, y, 10 + 34 * ramp(u, .5, 1) * (f % 2 ? 1 : .75), V.white, e.t * 7, V.deep); }
      },
    },
    // three hundred and sixty pounds: a drill of spiralling edges, rings of cut air round it, the floor ploughed under it, and a burst where it ends
    shu2: {
      dim(e) { return .7 * (1 - ramp(e.t, e.far + .4, e.far + .85)); },
      flash(e) { return max(.85 * (1 - ramp(e.t, 0, .12)), e.t >= e.far + .14 ? .9 * (1 - ramp(e.t, e.far + .14, e.far + .32)) : 0); },
      ground(g, e) {
        const c = cos(e.a), s = sin(e.a), gone = min(e.d, MOVES.shu2.speed * e.t), fade = 1 - ramp(e.t, e.far + .45, e.dur); if (gone < 10) return;
        blade(g, e.x - c * 6, e.y - s * 6, e.x + c * gone, e.y + s * gone, 44 * fade, V.ink, V.deep, null);
        for (const side of [-1, 1]) blade(g, e.x - s * side * 26, e.y + c * side * 16, e.x + c * gone - s * side * 34, e.y + s * gone + c * side * 20, 8 * fade, V.ink, V.edge, null);
      },
      over(g, e, now) {
        const M = MOVES.shu2, c = cos(e.a), s = sin(e.a), t = min(e.t, e.far), gone = min(e.d, M.speed * t), y = e.y - HIP, x = e.x + c * gone, hy = y + s * gone, die = ramp(e.t, e.far, e.far + .14), f = floor(now / 40);
        const at = (along, off) => [x - c * along - s * off, hy - s * along + c * off];
        if (e.t < .3) ring(g, e.x - c * 14, e.y, 24 + 150 * out(ramp(e.t, 0, .3)), 10 * (1 - ramp(e.t, .06, .3)), V.pale, e.t * 6);
        if (die < 1) {
          const R = 56 * out(ramp(t, 0, .16)) * (1 + die * .6), len = min(gone, 170), turn = e.t * 26;
          // rings round the drill: thin ovals, one behind the other, turning
          for (let i = 5; i >= 0; i--) { const along = i * len / 6, r = R * (1 - i * .09) * (1 + .08 * sin(turn + i)), P = arc(...at(along, 0), r * .26, r, e.a, turn * .5 + i, turn * .5 + i + 4.4); if (die < .9) { stroke(g, P, 7 * (1 - die) * (1 - i / 9), V.ink); stroke(g, P, 3 * (1 - die) * (1 - i / 9), i % 2 ? V.edge : V.pale); } }
          // the spiral: four edges wound round the way it flies
          for (let h = 0; h < 4; h++) for (let i = 0; i < 9; i++) { const k0 = i / 9, k1 = (i + 1.6) / 9, p0 = turn + h * PI / 2 - k0 * 7, p1 = turn + h * PI / 2 - k1 * 7; const [x0, y0] = at(k0 * len, sin(p0) * R * (1 - k0 * .5)), [x1, y1] = at(k1 * len, sin(p1) * R * (1 - k1 * .5)); if (len > 20) (h % 2 ? dark : (g2, a, b, cc, d, w) => blade(g2, a, b, cc, d, w, h ? V.edge : V.white, V.deep, null))(g, x1, y1, x0, y0, (15 - i) * (.55 + .45 * cos(p0)) * (1 - die)); }
          // loose edges flung off it
          for (let i = 0; i < 24; i++) { const back = rnd(i + f * 3 + 990) * min(gone, 200), off = (rnd(i + f * 3 + 991) - .5) * R * 2.8; const [px, py] = at(back, off); if (i % 2) darkCut(g, px, py, e.a + (rnd(i + f) - .5) * 1.4, (20 + 70 * rnd(i + f + 992)) * (1 - die), 6); else cut(g, px, py, e.a + (rnd(i + f) - .5) * .7, (30 + 90 * rnd(i + f + 993)) * (1 - die), 3, V.white, null); }
          // the point of the drill
          if (!die) { darkCut(g, x + c * 6, hy + s * 6, e.a + PI / 2, R * 2.5, 9); darkCut(g, x + c * 10, hy + s * 10, e.a, 78, 22); star(g, x + c * 22, hy + s * 22, 16 + 8 * (f % 2), V.white, turn, V.deep); }
        }
        // what it ploughs up
        for (let i = 0; i < 44; i++) { const along = i / 44 * M.range; if (along > gone) break; const age = e.t - along / M.speed; if (age > .55) continue; const side = i % 2 ? 1 : -1, off = side * (10 + 130 * age * (.4 + rnd(i + 994))); slab(g, e.x + c * along - s * off, e.y + s * along + c * off * .6 - (190 + 110 * rnd(i + 995)) * age + 400 * age * age, (4 + 8 * rnd(i + 996)) * (1 - age / .55), age * 8 + i, i); }
        // and the burst
        const q = e.t - e.far - .08, ex = e.x + c * e.d, ey = y + s * e.d;
        if (q >= 0) {
          if (q >= .0 && q < .07 && !e.calm) {
            g.fillStyle = V.ink; g.fillRect(e.cam[0] - 60, e.cam[1] - 60, 1500, 900);
            for (let i = 0; i < 22; i++) cut(g, ex, ey, i * PI / 11 + rnd(i + 997) * .2, 300 + 700 * rnd(i + 998), i % 4 ? 6 : 26, i % 3 ? V.white : V.edge, null, null);
            star(g, ex, ey, 90, V.white, .2, V.deep); return;
          }
          for (let i = 0; i < 46; i++) { const born = .06 + .14 * rnd(i + 1000), life = ramp(q, born, born + .3); if (q < born || life >= 1) continue; const big = i % 7 === 0; darkCut(g, ex + (rnd(i + 1001) - .5) * 130, ey + (rnd(i + 1002) - .5) * 90, rnd(i + 1003) * PI, (100 + 300 * rnd(i + 1004)) * out(ramp(q, born, born + .05)), (big ? 26 : 5 + 7 * rnd(i + 1005)) * (1 - life)); }
          for (let i = 0; i < 3; i++) ring(g, ex, ey + HIP, 20 + (200 - i * 50) * out(ramp(q, i * .05, .45)), 10 * (1 - ramp(q, .08, .45)), i === 1 ? V.edge : V.white, q * 4 + i);
          if (q < .2) star(g, ex, ey, 70 * (1 - q * 4), V.white, q * 6, V.deep);
          shards(g, ex, ey, q, 40, 1010, 300, .6, V.edge, V.ink);
        }
      },
    },
  });
  // black wisps standing off the blade as it is carried in
  function curse2(g, x, y, t, u) { for (let i = 0; i < 10; i++) { const k = (rnd(i + 915) + t * 2.4) % 1, px = x + (rnd(i + 916) - .5) * 24, py = y + 4 - k * 30; blade(g, px, py + 6, px, py - 10 - 20 * u * (1 - k), 5 * (1 - k) + 1, V.ink, V.edge, null); } }

  // Enma's fire: black outline, deep and bright green, a pale heart
  const E = { ink: '#02060e', dark: '#07404a', deep: '#0a8f98', hot: '#3ef5d0', pale: '#f0fffa' };
  // a tongue of fire from (x, y) the way a: hard edges, barbs that jump from frame to frame, a needle point
  function flame(g, x, y, a, len, w, t, seed, layers = 3) {
    if (len < 4 || w < 1.5) return; const c = cos(a), s = sin(a), f = floor(t * 24) * 7 + seed;
    const at = (u, v) => [x + c * len * u - s * v * w, y + s * len * u + c * v * w];
    const tip = (rnd(f) - .5) * .8, j = (i) => (rnd(f + i) - .5) * .12;
    const shape = (ku, kv) => [at(0, .12 * kv), at((.22 + j(1)) * ku, .55 * kv), at((.3 + j(2)) * ku, .24 * kv), at((.6 + j(3)) * ku, .48 * kv), at((.55 + j(4)) * ku, .12 * kv), at(ku, tip * kv), at((.42 + j(5)) * ku, -.16 * kv), at((.5 + j(6)) * ku, -.56 * kv), at((.18 + j(7)) * ku, -.3 * kv), at(.12 * ku, -.46 * kv), at(0, -.12 * kv)];
    poly(g, shape(1, 1), E.deep, E.ink); if (layers > 1) poly(g, shape(.76, .6), E.hot); if (layers > 2 && w > 6) poly(g, shape(.5, .28), E.pale);
  }
  // one body of fire: a single shape whose edge breaks into many points, never a row of separate strands.
  // base = points along the root; up(i) = how the point over stretch i reaches; down(i) = the same for the other side, when the fire stands off both
  function blaze(g, base, up, t, seed, down) {
    const n = base.length - 1; if (n < 1) return; const f = floor(t * 24) * 13 + seed;
    const edge = (reach, k, s0) => { const P = []; for (let i = 0; i < n; i++) {
      const [x0, y0] = base[i], [x1, y1] = base[i + 1], [dx, dy] = reach(i), j = .7 + .55 * rnd(f + i + s0), sway = sin(t * 17 + i * 1.9 + seed) * .16, mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
      // the valley stays high, so neighbours are one flame; then a barb, then the point
      P.push([x0 + dx * k * .34, y0 + dy * k * .34], [mx + dx * k * j * .66 - (x1 - x0) * .42, my + dy * k * j * .66 - (y1 - y0) * .42], [mx + dx * k * j * .58 - (x1 - x0) * .1, my + dy * k * j * .58 - (y1 - y0) * .1], [mx + dx * k * j - dy * k * sway, my + dy * k * j + dx * k * sway]);
    } const [ex, ey] = base[n], [dx, dy] = reach(n - 1); P.push([ex + dx * k * .25, ey + dy * k * .25]); return P; };
    for (const [k, col, ink, s0] of [[1, E.deep, E.ink, 0], [.68, E.hot, null, 3], [.24, E.pale, null, 7]]) poly(g, [...edge(up, k, s0), ...(down ? edge(down, k, s0 + 40).reverse() : [...base].reverse())], col, ink);
  }
  // fire standing along a path on the ground: tall points upward and a ragged skirt, joined from end to end whichever way the path runs
  function wall(g, x, y, a, from, to, high, t, seed) {
    const L = to - from; if (L < 8) return; const n = max(2, round(L / 17)), c = cos(a), s = sin(a), base = [];
    for (let i = 0; i <= n; i++) { const d = from + L * i / n; base.push([x + c * d, y + s * d]); }
    const taper = (i) => high(from + L * (i + .5) / n) * (.5 + .5 * sin(PI * (i + .6) / (n + .2))), flip = c < 0 ? -1 : 1;
    blaze(g, base, (i) => { const h = taper(i) * (i % 2 ? .72 : 1); return [s * flip * h * .4, -c * flip * h * .4 - h * .75]; }, t, seed, (i) => { const h = taper(i); return [-s * flip * h * .32, c * flip * h * .32]; });
  }
  // a turning wheel of fire: one band, its outer edge all points leaning with the turn
  function wheel(g, x, y, R, tall, turn, way, t, seed) {
    const n = 14, base = [], rim = (i) => turn + way * i / n * TAU;
    for (let i = 0; i <= n; i++) base.push([x + cos(rim(i)) * R, y + sin(rim(i)) * R * .45]);
    blaze(g, base, (i) => { const b = rim(i + .5) - way * .55; return [cos(b) * tall, sin(b) * tall * .55 - tall * .35]; }, t, seed);
  }
  // a slash that is itself the fire: its front is the sharp cutting edge, and the flames are the back of the same shape
  function burning(g, edge, ux, uy, deep, t, seed) {
    const n = edge.length - 1; if (deep < 3) return;
    blaze(g, edge, (i) => { const u = (i + .5) / n, h = deep * sin(PI * (.06 + .88 * u)) * (i % 2 ? .66 : 1.08); return [ux * h, uy * h]; }, t, seed);
    stroke(g, edge, 2, E.pale);
  }
  // the edge of a crescent facing a, and of a straight cut, bowed a little
  const bowEdge = (x, y, a, r, sweep = 1.45, flat = .62) => Array.from({ length: 10 }, (_, i) => { const b = (i / 9 * 2 - 1) * sweep, u = cos(b) * r * flat, v = sin(b) * r; return [x + cos(a) * u - sin(a) * v, y + sin(a) * u + cos(a) * v]; });
  function fireCut(g, x, y, a, len, deep, t, seed) {
    if (len < 12 || deep < 3) return; const c = cos(a), s = sin(a), up = c < 0 ? -1 : 1, n = clamp(round(len / 17), 6, 14);
    burning(g, Array.from({ length: n + 1 }, (_, i) => { const u = i / n - .5, bow = (.25 - u * u) * len * .14; return [x + c * len * u + s * up * bow, y + s * len * u - c * up * bow]; }), -s * up - c * .5, c * up - s * .5, deep, t, seed);
  }
  const haki = (g, x, y, r, f, n = 4) => { for (let i = 0; i < n; i++) crackle(g, x, y, x + (rnd(i + f) - .5) * r * 2, y + (rnd(i + f + 7) - .5) * r * 1.5, i * 13 + f, 2, '#7a2ab8'); };
  Object.assign(DRAW, {
    // the blade drinks: fire climbs it, dark Haki snaps round it, and the swordsman leaves the ground
    enma1charge: {
      dim: (e) => .68 * ramp(e.t, 0, MOVES.enma1.wu * .6),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.enma1.wu), up = 36 * sin(min(1, u * 1.1) * PI / 2) * ramp(u, .12, .4), x = q.x, y = q.y - HIP - up, f = floor(now / 45);
        ring(g, q.x, q.y, 20 + 50 * u, 3 + 2 * u, E.hot, e.t * 6);
        const low = (1 - ramp(u, .3, .8)); if (low > .05) wall(g, q.x, q.y + 6, 0, -30, 30, () => 48 * low, e.t, 1100);
        blaze(g, [[x - 14, y + 4], [x - 7, y - 2], [x, y - 4], [x + 7, y - 2], [x + 14, y + 4]], (i) => [(i - 1.5) * 9 * u, -(34 + 52 * (i === 1 || i === 2 ? 1 : .2)) * u - 8], e.t, 1110);
        // the trail of the leap
        if (u > .2) wall(g, x, y + 16, q.face + PI, 6, 52, (d) => 24 * (1 - d / 60), e.t, 1115);
        haki(g, x, y - 16, 20 + 50 * u, f, 5);
        if (u > .6) star(g, x, y - 26, 8 + 30 * ramp(u, .6, 1) * (f % 2 ? 1 : .75), E.pale, e.t * 6, E.dark);
      },
    },
    // one cut from the sky to the ground; then everything it touched goes up
    enma1: {
      dim(e) { return .68 * (1 - ramp(e.t, 1.1, 1.6)); },
      flash(e) { return .45 * (1 - ramp(e.t, 0, .14)); },
      ground(g, e) {
        const k = out(ramp(e.t, 0, .14)), fade = 1 - ramp(e.t, 1.2, e.dur);
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU + rnd(i + 1120) * .4, len = (40 + 40 * rnd(i + 1121)) * k; blade(g, e.x, e.y, e.x + cos(a) * len, e.y + sin(a) * len * .5, 9 * fade, E.ink, E.deep, null); }
      },
      over(g, e, now) {
        const t = e.t, x = e.x, y = e.y, side = cos(e.a) < 0 ? -1 : 1, f = floor(now / 45);
        // the cut itself: one tall burning edge from high above
        if (t < .34) {
          const w = 1 - ramp(t, .08, .34);
          burning(g, Array.from({ length: 10 }, (_, i) => { const u = i / 9; return [x - side * (90 - 114 * u) + side * sin(u * PI) * 22, y - 190 + 204 * u - sin(u * PI) * 12]; }), -side * .9, -.25, 64 * w, t, 1300);
          burning(g, bowEdge(x + side * 4, y - 34, side > 0 ? .45 : PI - .45, 44 + 50 * out(ramp(t, 0, .1)), 1.6, .7), -side, -.3, 40 * w, t, 1320);
          ring(g, x, y, 16 + 130 * out(ramp(t, 0, .34)), 9 * (1 - ramp(t, .08, .34)), E.pale, t * 5);
        }
        // the fire that comes out of it: a column where it fell, and one on everyone it opened
        const q = t - .1;
        if (q >= 0) {
          const hubs = [[x, y, 1.35], ...(e.on || []).map((n) => [n.x, n.y, .9])], rise = out(ramp(q, 0, .18)), die = ramp(q, .95, 1.5);
          hubs.forEach(([hx, hy, size], j) => {
            const h = size * (120 - 40 * ramp(q, .25, .9)) * rise * (1 - die);
            if (die < 1 && h > 6) {
              const w = 34 * size * (1 - die * .5), base = []; for (let i = 0; i <= 6; i++) { const off = (i / 3 - 1) * w; base.push([hx + off, hy + 5 - abs(off) * .16 + 3 * sin(PI * i / 6)]); }
              blaze(g, base, (i) => { const off = (i - 2.5) / 3; return [off * 30 * size + sin(t * 9 + i + j) * 7, -h * (1 - abs(off) * .6) * (i % 2 ? .8 : 1.08)]; }, t, i0(j));
            }
            for (let i = 0; i < 10; i++) { const k = (rnd(i + j * 31 + 1130) + q * 1.4) % 1; if (die < 1) cut(g, hx + (rnd(i + 1131) - .5) * 60 * size, hy - k * 150 * size, -PI / 2, 8 + 14 * (1 - k), 3 * (1 - die), i % 2 ? E.hot : E.pale, null, null); }
          });
          for (let i = 0; i < 16; i++) { const born = .06 * rnd(i + 1140), life = ramp(q, born, born + .26); if (q >= born && life < 1) if (i < 7) fireCut(g, x + (rnd(i + 1141) - .5) * 80, y - 30 + (rnd(i + 1142) - .5) * 70, rnd(i + 1143) * PI, (60 + 180 * rnd(i + 1144)) * out(ramp(q, born, born + .05)), 50 * (1 - life), t, 1340 + i * 5); }
          shards(g, x, y - 10, q, 26, 1150, 240, .55, E.hot, E.ink);
          if (q < .3) haki(g, x, y - 40, 110, f, 6);
        }
      },
    },
    // three turns: the fire is wound up round the swordsman
    enma2charge: {
      dim: (e) => .75 * ramp(e.t, 0, MOVES.enma2.wu * .6),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.enma2.wu), x = q.x, y = q.y - HIP, f = floor(now / 45), turns = 1 + floor(u * 2.999);
        inward(g, x, y, e.t, u, 1160, 36, E.hot);
        // one ring of fire more with every turn
        for (let k = turns - 1; k >= 0; k--) wheel(g, x, q.y - 4, (22 + k * 20) * (.7 + .3 * u), 18 + 7 * k, e.t * (9 - k * 2) * (k % 2 ? -1 : 1), k % 2 ? -1 : 1, e.t, 1160 + k * 31);
        for (let i = 0; i < 4; i++) { const b = e.t * (16 + i * 2) + i * 1.7; crescent(g, x, y, b, (16 + i * 9) * (.5 + .6 * u), 5 * u, i % 2 ? E.hot : E.pale, E.dark, 1.2, 1); }
        haki(g, x, y - 6, 40 + 70 * u, f, 3 + turns);
        if (u > .7) star(g, x, y - 8, 10 + 36 * ramp(u, .7, 1) * (f % 2 ? 1 : .75), E.pale, e.t * 8, E.dark);
      },
    },
    // three cuts of fire, each on its own line, and when the last one dies all three paths go up
    enma2: {
      dim(e) { return .75 * (1 - ramp(e.t, e.end + .35, e.end + .75)); },
      flash(e) { return max(...e.waves.map((w) => (e.t >= w.born ? .4 * (1 - ramp(e.t, w.born, w.born + .1)) : 0)), e.t >= e.end + .08 ? .6 * (1 - ramp(e.t, e.end + .08, e.end + .26)) : 0); },
      ground(g, e) {
        const fade = 1 - ramp(e.t, e.end + .4, e.dur);
        for (const w of e.waves) { const gone = min(w.d, MOVES.enma2.speed * (e.t - w.born)); if (gone > 8) blade(g, w.x, w.y, w.x + cos(w.a) * gone, w.y + sin(w.a) * gone, 18 * fade, E.ink, E.deep, null); }
      },
      over(g, e, now) {
        const f = floor(now / 45), t = e.t;
        e.waves.forEach((w, j) => {
          const age = t - w.born; if (age < 0) return; const M = MOVES.enma2, c = cos(w.a), s = sin(w.a), gone = min(w.d, M.speed * age), y = w.y - HIP, x = w.x + c * gone, hy = y + s * gone, die = ramp(age, w.far, w.far + .18);
          if (age < .2) ring(g, w.x, w.y, 20 + 110 * out(ramp(age, 0, .2)), 8 * (1 - ramp(age, .05, .2)), E.pale, age * 6 + j);
          // the fire burning on where it has passed
          const burnt = max(0, (age - .42) * M.speed); if (gone - burnt > 12) wall(g, w.x, w.y + 3, w.a, burnt, gone, (d) => 34 * (1 - ramp(age - d / M.speed, .05, .42)), t, 1170 + j * 19);
          if (die >= 1) return;
          const R = (52 + 26 * ramp(age, 0, .14)) * (1 + die * .5);
          // flames dragged behind the edge
          burning(g, bowEdge(x + c * 6, hy + s * 6, w.a, R * 1.2, 1.5, .62), -c, -s, min(gone + 12, 115) * (1 - die), t, 1180 + j * 29);
          if (!die) { for (const side of [-1, 1]) crackle(g, x - s * side * R, hy + c * side * R, x - c * 55 - s * side * R * .6, hy - s * 55 + c * side * R * .6, f + side * 9 + j, 2, '#7a2ab8'); }
        });
        const q = t - e.end - .08; if (q < 0) return;
        // all three paths go up at once
        e.waves.forEach((w, j) => {
          const c = cos(w.a), s = sin(w.a), rise = out(ramp(q, 0, .14)), die = ramp(q, .3, .68);
          if (die < 1) wall(g, w.x, w.y + 4, w.a, w.d * .14, w.d + 8, (d) => (80 + 60 * sin(d * .045 + j * 2)) * rise * (1 - die), t, 1190 + j * 23);
          for (let i = 0; i < 12; i++) { const born = .12 * rnd(i + j * 41 + 1200), life = ramp(q, born, born + .28); if (q < born || life >= 1) continue; const along = w.d * (.3 + .75 * rnd(i + j + 1201)); if (i < 4) fireCut(g, w.x + c * along, w.y - HIP + s * along + (rnd(i + 1202) - .5) * 40, rnd(i + j + 1203) * PI, (90 + 190 * rnd(i + 1204)) * out(ramp(q, born, born + .05)), 52 * (1 - life), t, 1400 + i * 7 + j * 41); }
          shards(g, w.x + c * w.d, w.y - HIP + s * w.d, q, 18, 1210 + j * 19, 280, .55, E.hot, E.ink);
          ring(g, w.x + c * w.d, w.y + s * w.d, 20 + 130 * out(ramp(q, 0, .4)), 9 * (1 - ramp(q, .08, .4)), E.pale, q * 4 + j);
        });
      },
    },
  });

  const i0 = (j) => 1120 + j * 17;

  // Ame no Habakiri: the light of heaven. White, a pale blue round it, a thread of gold
  const H = { ink: '#14264a', deep: '#5a8fd8', blue: '#a6d4ff', pale: '#e2f3ff', white: '#ffffff', gold: '#ffd76a' };
  // one cell of light on the pirate's grid
  function dot(g, x, y, col, size = 1) { const m = g.getTransform(), X = floor((m.a * x + m.c * y + m.e) / CELL) * CELL, Y = floor((m.b * x + m.d * y + m.f) / CELL) * CELL; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = col; g.fillRect(X, Y, CELL * size, CELL * size); g.restore(); }
  // small white motes going up
  function motes(g, x, y, t, n, seed, wide, tall, u = 1) { for (let i = 0; i < n * u; i++) { const k = (rnd(seed + i) + t * (.35 + .5 * rnd(seed + i + 1))) % 1; dot(g, x + (rnd(seed + i + 2) - .5) * wide * 2 + sin(t * 3 + i) * 3, y + 14 - k * tall - rnd(seed + i + 3) * 26, i % 5 ? H.white : i % 10 ? H.blue : H.gold, rnd(seed + i + 4) > .86 && k < .6 ? 2 : 1); } }

  const facing = (a) => (cos(a) < -.05 ? -1 : 1);
  // the world itself slides apart along the line: what is above goes one way, what is below the other
  let SNAP = null;
  function sunder(g, x, y, th, by) {
    if (by < 2) return; const cv = g.canvas; SNAP = SNAP || document.createElement('canvas'); if (SNAP.width !== cv.width || SNAP.height !== cv.height) { SNAP.width = cv.width; SNAP.height = cv.height; }
    const h = SNAP.getContext('2d'); h.clearRect(0, 0, cv.width, cv.height); h.drawImage(cv, 0, 0);
    const m = g.getTransform(), X = x + m.e, Y = y + m.f, c = cos(th), s = sin(th), L = 2000, dx = round(c * by / 2) * 2, dy = round(s * by / 2) * 2;
    for (const side of [1, -1]) {
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.moveTo(X - c * L, Y - s * L); g.lineTo(X + c * L, Y + s * L); g.lineTo(X + c * L + s * L * side, Y + s * L - c * L * side); g.lineTo(X - c * L + s * L * side, Y - s * L - c * L * side); g.closePath(); g.clip();
      g.drawImage(SNAP, dx * side, dy * side); g.restore();
    }
  }
  Object.assign(DRAW, {
    // the blade level at the hip. Only a faint light on it; the colour drains out of everything else
    hab1charge: {
      grey: (e) => .92 * ramp(e.t, 0, MOVES.hab1.wu * .75),
      dim: (e) => .38 * ramp(e.t, 0, MOVES.hab1.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.hab1.wu), f = facing(q.face), x = q.x - cos(q.face) * 6, y = q.y - HIP + 5;
        motes(g, q.x, q.y, e.t, 34, 1500, 44, 70, u);
        blade(g, x + f * 12, y, x - f * (26 + 20 * u), y, 3 + 7 * u, H.pale, H.deep, H.white);
      },
    },
    // one line across the whole view. It hangs as fine as a hair, then the world parts along it
    hab1: {
      grey: (e) => .92 * (1 - ramp(e.t, e.hit + .45, e.dur - .05)),
      dim: (e) => (e.t < e.hit ? .6 : .5 * (1 - ramp(e.t, e.hit + .4, e.dur - .05))),
      flash(e) { const d = e.t - e.hit; return d >= 0 ? .5 * (1 - ramp(d, 0, .12)) : 0; },
      over(g, e, now) {
        const d = e.t - e.hit, c = cos(e.a), x = e.x + c * 150, y = e.y - HIP + sin(e.a) * 150, th = atan2(sin(e.a) - abs(c) * .3, c), u = cos(th), v = sin(th);
        const line = (w, col, rim, core, from = -760, to = 760) => blade(g, x + u * from, y + v * from, x + u * to, y + v * to, w, col, rim, core);
        if (d < 0) { line(5, H.white, H.blue, null, -760, -760 + 1520 * out(ramp(e.t, 0, .07))); return; }
        const shut = 1 - ramp(d, .1, .75), open = out(ramp(d, 0, .05));
        if (!e.calm) sunder(g, x, y, th, 22 * open * (1 - ramp(d, .3, .8)));
        line(46 * open * shut, H.gold, null, null); line(40 * open * shut, H.blue, null, null); line(30 * open * shut, H.pale, null, null); line(18 * open * shut, H.white, null, null);
        line(3 * (1 - ramp(d, .6, .95)), H.white, null, null);
      },
    },
    // the blade goes up and a thread of light climbs from it into the sky
    hab2charge: {
      grey: (e) => .7 * ramp(e.t, 0, MOVES.hab2.wu * .7),
      dim: (e) => .7 * ramp(e.t, 0, MOVES.hab2.wu * .7),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.hab2.wu), x = q.x, y = q.y - HIP - 6, up = 60 + 420 * out(ramp(u, .15, .9)), w = 4 + 12 * ramp(u, .3, 1) + (floor(now / 70) % 2);
        for (const [col, share] of [[H.gold, 1.5], [H.blue, 1.15], [H.pale, .75], [H.white, .4]]) poly(g, [[x - w * share / 2, y], [x - w * share / 4, y - up], [x + w * share / 4, y - up], [x + w * share / 2, y], [x, y + 6 * share]], col, null);
        motes(g, q.x, q.y, e.t, 26, 1600, 34, 90, u);
      },
    },
    // the stroke comes down; heaven answers with one clear round column of light on the place
    hab2: {
      grey: (e) => .7 * (1 - ramp(e.t, 1.35, e.dur - .15)),
      dim: (e) => .7 * (1 - ramp(e.t, 1.3, e.dur - .1)),
      flash(e) { const q = e.t - e.hit; return q >= 0 ? .5 * (1 - ramp(q, 0, .18)) : 0; },
      over(g, e, now) {
        const q = e.t - e.hit, x = e.tx, y = e.ty + 6, top = y - 520, was = g.globalAlpha;
        const flat = (rx, w, col) => { stroke(g, arc(x, y, rx, rx * .34, 0, 0, PI), w, col); stroke(g, arc(x, y, rx, rx * .34, 0, PI, TAU), w, col); };
        if (q < 0) { // first only a hair of light, falling on to the place
          const k = out(ramp(e.t, 0, e.hit)); blade(g, x, top, x, top + (y - top) * k, 6, H.white, H.gold, null); return;
        }
        // it opens from the line, a little past its width, breathes, and draws shut again
        const open = out(ramp(q, 0, .12)), over = 1 + .16 * sin(ramp(q, .06, .3) * PI), shut = 1 - ramp(q, .85, 1.2) ** 2;
        const R = 80 * open * over * shut * (1 + .025 * sin(e.t * 26));
        if (R > 1) {
          const column = (rx, col, al) => { const Q = [[x - rx, top], [x + rx, top]]; for (let i = 0; i <= 18; i++) { const b = i / 18 * PI; Q.push([x + cos(b) * rx, y + sin(b) * rx * .34]); } g.globalAlpha = was * al; poly(g, Q, col, null); };
          column(R, H.deep, .5); column(R * .78, H.blue, .62); column(R * .5, H.pale, .78); column(R * .22, H.white, 1);
          // light running up inside it
          for (let i = 0; i < 34; i++) { const b = rnd(i + 1700) * 2 - 1, k = (rnd(i + 1701) + e.t * (1.4 + rnd(i + 1702))) % 1, px = x + b * R * .9, py = y + 10 - k * 420, len = 24 + 60 * rnd(i + 1703); g.globalAlpha = was * (.9 - .5 * k); stroke(g, [[px, py], [px, py - len]], 2, H.white); }
          g.globalAlpha = was;
          for (const side of [-1, 1]) stroke(g, [[x + side * R, top], [x + side * R, y]], 2, H.gold);
          stroke(g, arc(x, y, R, R * .34, 0, 0, PI), 4, H.gold);
        }
        g.globalAlpha = was;
        // the circle of the blow, out across the whole ground
        const k = ramp(q, 0, .65);
        if (k < 1) { const r = 80 + 290 * out(k), w = 12 * (1 - k) + 2; flat(r, w + 4, H.blue); flat(r, w, H.white); }
        // what is left of the light goes up in points
        if (q > .85) for (let i = 0; i < 240; i++) { const age = q - .85 - rnd(i + 1710) * .35; if (age < 0 || age > .75) continue; const b = rnd(i + 1711) * 2 - 1; dot(g, x + b * 80, y - rnd(i + 1712) * 220 - age * (80 + 150 * rnd(i + 1713)), age < .15 ? H.white : i % 7 === 0 ? H.gold : i % 3 ? H.pale : H.blue, age < .25 ? 2 : 1); }
      },
    },
  });

  // Yoru: the blade stays black. What it throws is pale green at the heart and emerald at the edges
  const Y = { ink: '#03110c', dark: '#0a3d2a', deep: '#12875a', edge: '#3cf09a', pale: '#c8ffe4', white: '#f6fff9', dust: '#c9b48c', soil: '#7a6446' };
  // the screen behind a wave of air ripples: thin bands of it pushed a little to either side
  function ripple(g, x, y, wide, tall, t, push = 1) {
    const m = g.getTransform(), cv = g.canvas, X = round((x - wide / 2 + m.e) / CELL) * CELL, W0 = round(wide / CELL) * CELL, top = max(0, round((y - tall / 2 + m.f) / CELL) * CELL), end = min(cv.height - 4, y + tall / 2 + m.f);
    if (X < 4 || X + W0 > cv.width - 4) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
    for (let row = top; row < end; row += 4) { const d = round(sin(row * .13 + t * 34) * push) * CELL; if (d) g.drawImage(cv, X, row, W0, 4, X + d, row, W0, 4); }
    g.restore();
  }
  // whatever stands in the way is seen to come apart for a moment: its top slips off along a bright line
  function slice(g, o, q, dir) {
    if (q < 0 || q > .7) return; const m = g.getTransform(), X = round((o.x - 26 + m.e) / CELL) * CELL, Y0 = round((o.y - 62 + m.f) / CELL) * CELL, slip = round(5 * out(ramp(q, 0, .12)) * (1 - ramp(q, .45, .7))) * CELL;
    if (slip && X > 0 && Y0 > 0 && X + 64 < g.canvas.width && Y0 + 48 < g.canvas.height) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(g.canvas, X, Y0, 52, 48, X + slip * dir, Y0 + (slip >> 1), 52, 48); g.restore(); }
    blade(g, o.x - 24, o.y - 14 - 3 * dir, o.x + 24, o.y - 14 + 3 * dir, 4 * (1 - ramp(q, .04, .22)), Y.pale, Y.edge, Y.white);
  }
  // dust thrown off both sides of a cut, which then settles
  function dust(g, e, gone, speed, per, push, seed) {
    const c = cos(e.a), s = sin(e.a);
    for (let i = 0; i < per; i++) { const along = rnd(seed + i) * e.d; if (along > gone) continue; const age = e.t - along / speed; if (age < 0 || age > 1.5) continue;
      const side = i % 2 ? 1 : -1, off = side * (5 + push * (.3 + rnd(seed + i + 1)) * out(ramp(age, 0, .5))), up = (10 + 26 * rnd(seed + i + 2)) * sin(min(1, age / .9) * PI);
      if (age < 1.05 || rnd(seed + i + 3) > (age - 1.05) * 2.2) dot(g, e.x + c * along - s * off, e.y + s * along + c * off * .6 - up, i % 3 ? Y.dust : Y.soil, age < .55 && i % 3 === 0 ? 2 : 1); }
  }
  // the long mark in the ground: straight, pointed at both ends, open as wide as asked
  function mark(g, e, gone, open) {
    if (gone < 12 || open < .5) return; const c = cos(e.a), s = sin(e.a), at = (d, o) => [e.x + c * d - s * o, e.y + s * d + c * o * .8];
    const shape = (w) => [at(4, 0), at(gone * .12, w / 2), at(gone * .85, w / 2), at(gone + 8, 0), at(gone * .85, -w / 2), at(gone * .12, -w / 2)];
    poly(g, shape(open), Y.ink, Y.deep); if (open > 6) stroke(g, [at(gone * .1, 0), at(gone * .9, 0)], 2, Y.dark);
  }
  // the ground split by a great blow: a jagged crack with side cracks running out of it and slabs heaved up along both lips
  function fracture(g, e, gone, speed, open, fade) {
    if (gone < 12 || open < .5) return; const c = cos(e.a), s = sin(e.a), at = (d, o, up = 0) => [e.x + c * d - s * o, e.y + s * d + c * o * .8 - up];
    const step = 16, n = max(2, floor(gone / step)), mid = (i) => (i <= 0 || i >= n ? 0 : (rnd(i + 3600) - .5 + (i % 2 ? .1 : -.1)) * open * 1.7), wide = (i) => open * (.3 + .55 * rnd(i + 3601)) * min(1, i / 3, (n - i) / 3 + .15);
    const L = [], R = []; for (let i = 0; i <= n; i++) { const d = min(gone, i * step); L.push(at(d, mid(i) + wide(i))); R.push(at(d, mid(i) - wide(i))); }
    // side cracks first, so that they run out of the main one
    for (let i = 2; i < n - 1; i += 2) { const side = i % 4 ? 1 : -1; let d = i * step, o = mid(i), w = 4; for (let j = 0; j < 3; j++) { const nd = d + (rnd(i * 7 + j) - .25) * 22, no = o + side * (10 + 16 * rnd(i * 7 + j + 3)) * fade; stroke(g, [at(d, o), at(nd, no)], max(2, w - j), Y.ink); d = nd; o = no; } }
    poly(g, [...L, ...R.reverse()], Y.ink, Y.soil);
    // the light still down in it
    const heat = 1 - ramp(e.t, .5, 1.9); if (heat > 0) { const A = [], B = []; for (let i = 0; i <= n; i++) { const d = min(gone, i * step), w = wide(i) * .55 * heat * (.7 + .3 * sin(e.t * 17 + i * 2)); A.push(at(d, mid(i) + w)); B.push(at(d, mid(i) - w)); } poly(g, [...A, ...B.reverse()], Y.edge, Y.deep); }
    // both lips heaved up into one broken ridge of rock slabs: a lit top sloping back to the field, and the torn face down into the crack
    for (const side of c >= 0 ? [-1, 1] : [1, -1]) {
      const lip = [], out_ = [];
      for (let i = 0; i <= n; i++) { const k = i * 2 + (side > 0 ? 1 : 0), d = min(gone, i * step), age = e.t - d / speed, rise = out(ramp(age, 0, .18)) * fade * min(1, i / 2, (n - i) / 2 + .2), o = mid(i) + side * wide(i);
        lip.push([at(d, o), at(d + (rnd(k + 3701) - .5) * 10, o + side * 3 * rise, (3 + 13 * rnd(k + 3702) * rnd(k + 3705) * 1.3) * rise)]);
        out_.push(at(d + (rnd(k + 3703) - .5) * 12, o + side * (6 + 20 * rnd(k + 3704)) * rise)); }
      for (let i = 0; i < n; i++) { const k = i * 2 + (side > 0 ? 1 : 0), top = ['#8a7050', '#a08660', '#6e5638'][floor(rnd(k + 3710) * 3)];
        poly(g, [lip[i][1], lip[i + 1][1], out_[i + 1], out_[i]], top, '#4a3a26');
        poly(g, [lip[i][0], lip[i + 1][0], lip[i + 1][1], lip[i][1]], i % 2 ? '#4a3a26' : '#3a2c1c', Y.ink); }
    }
  }
  // what is in the way, so that each viewer sees it struck and sliced as the wave gets there
  const inPath = (L, e, half, speed) => L.filter((n) => n.alive !== false && !n.gone && onPath(e, n, half)).map((n) => ({ x: n.x, y: n.y, at: max(0, hypot(n.x - e.x, n.y - e.y)) / speed }));

  const AIR = ENERGY.palette(['#04241a', '#0a5038', '#12875a', '#3cf09a', '#a8ffd6', '#f6fff9']), CLOUD = ENERGY.palette(['#4a3a26', '#6e5638', '#8a7050', '#a08660', '#c9b48c', '#e0cda8']);
  // the shared energy (energy.js) wants the camera, which is where this canvas is looking
  const flare = (g, x0, y0, x1, y1, t) => { const m = g.getTransform(); return ENERGY.field([-m.e, -m.f], x0, y0, x1, y1, t); };
  // what the wave leaves along the ground: dust rolling off both sides of the cut, and energy standing up out of it
  function wake(g, e, gone, speed, tall, push, life, rough = 0) {
    const c = cos(e.a), s = sin(e.a), box = () => flare(g, min(e.x, e.x + c * gone) - push - 70, min(e.y, e.y + s * gone) - tall - 70, max(e.x, e.x + c * gone) + push + 70, max(e.y, e.y + s * gone) + push + 50, e.t);
    const along = (step, f) => { for (let d = 14, i = 0; d < gone; d += step, i++) { const age = e.t - d / speed; if (age >= 0 && age < life * 1.7) f(e.x + c * d, e.y + s * d, age, i); } };
    if (!box()) return;
    along(22, (px, py, age, i) => { for (const side of [-1, 1]) { const off = side * (10 + push * out(min(1, age / .7)) * (.5 + rnd(i * 3 + side))), thin = 1 - ramp(age, .4, life * 1.7), r = (9 + 24 * out(min(1, age / .6)) * (.4 + rnd(i + side + 3200))) * thin; ENERGY.blob(px - s * off, py + c * off * .6 - 14 * age - 4, r, r * .66, .52 - .3 * min(1, age), 1.6); } });
    ENERGY.paint(g, CLOUD);
    if (!box()) return;
    // rough: the energy bursts up in uneven places out of broken ground, and does not run along it as one straight bar
    along(11, (px, py, age, i) => { const k = age / life; if (k >= 1 || (rough && rnd(i + 3120) < .3)) return; const h = tall * (.45 + .75 * rnd(i + 3100)) * (1 - k), o = (rnd(i + 3130) - .5) * rough, X = px - s * o, Y0 = py + c * o * .6; ENERGY.blob(X, Y0 - h * .42, 11 + 8 * (1 - k), h * .62, .86 - .5 * k, 1.7); if (!rough) ENERGY.blob(X, Y0, 13, 6, .95 - .45 * k, .9); });
    ENERGY.paint(g, AIR);
  }
  // a knot of energy where something is struck
  function knot(g, x, y, q, size, t) {
    const k = out(ramp(q, 0, .1)), die = ramp(q, .1, .42); if (die >= 1 || !flare(g, x - size * 2.4, y - size * 2.4, x + size * 2.4, y + size * 2.4, t)) return;
    for (let i = 0; i < 11; i++) { const b = i / 11 * TAU + rnd(i + 3300), r = size * k * (.5 + .9 * rnd(i + 3301)); ENERGY.blob(x + cos(b) * r, y + sin(b) * r * .7 - 24 * die, size * .65 * (1 - die), size * .5 * (1 - die), .72 - .3 * die, 1.7); }
    ENERGY.blob(x, y, size * 1.3 * (1 - die), size * (1 - die), 1.05 - die * .5, 1.2); ENERGY.paint(g, AIR);
  }
  Object.assign(DRAW, {
    // upright and unhurried: the blade beside the body, a thin line of green along its edge
    yoru1charge: {
      dim: (e) => .34 * ramp(e.t, 0, MOVES.yoru1.wu),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.yoru1.wu), f = facing(q.face), x0 = q.x - f * 12, y0 = q.y - HIP + 2, x1 = q.x - f * (30 + 26 * u), y1 = y0 - 5 - 4 * u;
        if (u > .3 && flare(g, min(x0, x1) - 24, y0 - 34, max(x0, x1) + 24, y0 + 20, e.t)) { for (let i = 0; i < 9; i++) ENERGY.blob(x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8 - 3, 12, 6 + 9 * u, .34 + .26 * u, 1.8); ENERGY.paint(g, AIR); }
        if (u > .2) blade(g, x0, y0, x1, y1, 2 + 3 * u, Y.edge, null, null);
        const k = (e.t * 2.6) % 1; if (u > .35) star(g, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 4 + 5 * sin(k * PI), Y.white, 0, Y.edge);
        for (let i = 0; i < 16 * u; i++) { const p = rnd(i + 2200), k2 = (rnd(i + 2201) + e.t * 1.8) % 1, r = 26 * (1 - k2); dot(g, x0 + (x1 - x0) * p + cos(i * 2.4) * r, y0 + (y1 - y0) * p + sin(i * 2.4) * r * .7, i % 3 ? Y.edge : Y.white); }
      },
    },
    // World's Edge: one swing, and a crescent as wide as a street goes through everything to the far side of the field
    yoru1: {
      dim: (e) => .42 * (1 - ramp(e.t, .7, 1.3)),
      flash: (e) => .3 * (1 - ramp(e.t, 0, .09)),
      ground(g, e) {
        const gone = min(e.d, MOVES.yoru1.speed * e.t), fade = 1 - ramp(e.t, e.dur - .7, e.dur);
        mark(g, e, gone, 7 * fade); dust(g, e, gone, MOVES.yoru1.speed, 150, 34, 2300);
      },
      over(g, e, now) {
        const M = MOVES.yoru1, t = e.t, c = cos(e.a), s = sin(e.a), free = e.d >= M.range - 6, gone = free ? M.speed * t : min(e.d, M.speed * t), die = free ? ramp(gone, 1000, 1300) : ramp(t, e.far, e.far + .14), x = e.x + c * (24 + gone), y = e.y - HIP + s * (24 + gone);
        for (const o of e.cuts) slice(g, o, t - o.at, facing(e.a));
        wake(g, e, min(e.d, M.speed * t), M.speed, 34, 40, .55);
        if (die < 1) {
          const R = (64 + 58 * out(ramp(t, 0, .12))) * (1 - die);
          // a band of air, bent a little along its length
          const band = (shift, size, thick, col) => { const A = [], B = []; for (let i = 0; i <= 28; i++) { const k = i / 28 * 2 - 1, b = k * 1.38, twist = sin(k * 4 + t * 26) * 3, u = (cos(b) - 1) * R * size * .62 + shift + twist, v = sin(b) * R * size, w = thick * cos(k * PI / 2) + 1; A.push([x + c * u - s * v, y + s * u + c * v * .85]); B.push([x + c * (u - w) - s * v, y + s * (u - w) + c * v * .85]); } poly(g, [...A, ...B.reverse()], col, null); };
          if (abs(c) > .7) ripple(g, x - c * 62, y, 46, R * 1.7, t);
          if (flare(g, x - R * 1.6 - 180 * abs(c), y - R * 1.3 - 180 * abs(s), x + R * 1.6 + 180 * abs(c), y + R * 1.3 + 180 * abs(s), t)) {
            // the back of the slash is one body with what trails off it: hottest against the edge, boiling away behind
            const trail = min(1, gone / 90);
            for (let i = 0; i <= 34; i++) { const k = i / 34 * 2 - 1, v = sin(k * 1.38) * R * 1.01, u = (cos(k * 1.38) - 1) * R * .62, thick = cos(k * PI / 2);
              for (const [back, z, heat, wob] of [[7, 19, 1.02, .35], [20, 24, .8, .8], [36, 27, .63, 1.2], [56, 28, .46, 1.6]]) { const uu = u - back * (.35 + .65 * thick) * (back > 20 ? trail : 1), r = z * (.3 + .7 * thick) * (1 - die) + 3; ENERGY.blob(x + c * uu - s * v, y + s * uu + c * v * .85, r, r * .8, heat, wob); } }
            for (let i = 0; i < 84; i++) { const k = rnd(i + 3400) * 2 - 1, q = (rnd(i + 3401) + t * (2.4 + rnd(i + 3402))) % 1, v = sin(k * 1.38) * R * (1 + .12 * q), u = (cos(k * 1.38) - 1) * R * .62 - 8 - q * (60 + 90 * rnd(i + 3403)) * min(1, gone / 90), z = (30 - 20 * q) * (1 - .55 * abs(k)) * (1 - die) + 6; ENERGY.blob(x + c * u - s * v, y + s * u + c * v * .85, z * 1.25, z * .8, .84 - .62 * q, 1.7); }
            ENERGY.paint(g, AIR);
          }
          band(4, .99, 13, Y.pale); band(6, 1.02, 5, Y.white);
          for (let i = 0; i < 46; i++) { const side = i % 2 ? 1 : -1, k = rnd(i + 2400), back = 14 + 130 * ((rnd(i + 2401) + t * 3) % 1), v = side * R * (.35 + .72 * k), u = (cos(v / R * 1.38) - 1) * R * .62 - back; if (u + gone > 0) dot(g, x + c * u - s * v, y + s * u + c * v * .85 - back * .08, i % 3 ? Y.edge : Y.pale, back < 60 ? 2 : 1); }
        }
        // on each one it meets
        for (const n of e.on) {
          const q = t - n.at; if (q < 0 || q > .5) continue; const nx = n.x, ny = n.y - HIP, k = out(ramp(q, 0, .1)), w = 1 - ramp(q, .14, .5);
          knot(g, nx, ny, q, 20, t);
          crescent(g, nx + c * (20 + 26 * k), ny + s * (20 + 26 * k), e.a, 18 + 30 * k, 12 * w, Y.pale, Y.deep, 1.4, .6);
          if (q < .09) star(g, nx, ny, 26, Y.white, .3, Y.edge);
          for (let i = 0; i < 16; i++) { const b = e.a + (rnd(i + 2450) - .5) * 2.2, r = (24 + 70 * rnd(i + 2451)) * k; if (rnd(i + 2452) < w + .15) dot(g, nx + cos(b) * r, ny + sin(b) * r * .7 + 40 * q * q, i % 4 ? Y.edge : Y.dust, q < .2 ? 2 : 1); }
        }
      },
    },
    // both hands, the blade straight up. The world goes quiet; a line of green grows along the edge
    yoru2charge: {
      grey: (e) => .55 * ramp(e.t, 0, MOVES.yoru2.wu * .8),
      dim: (e) => .66 * ramp(e.t, 0, MOVES.yoru2.wu * .8),
      over(g, e, now) {
        const q = e.q, u = ramp(e.t, 0, MOVES.yoru2.wu), f = facing(q.face), x0 = q.x - f * 2, y0 = q.y - HIP - 14, x1 = q.x - f * (4 + 22 * ramp(u, .45, .9)), y1 = y0 - 52, raised = ramp(u, .2, .55);
        // pebbles of light lift off the ground
        for (let i = 0; i < 34 * u; i++) { const k = (rnd(i + 2500) + e.t * (.5 + .5 * rnd(i + 2501))) % 1; dot(g, q.x + (rnd(i + 2502) - .5) * 130, q.y + 16 - k * 60 * rnd(i + 2503), i % 3 ? Y.dust : Y.edge, i % 7 === 0 ? 2 : 1); }
        if (raised <= 0) return;
        if (u > .4) ripple(g, (x0 + x1) / 2, (y0 + y1) / 2, 30, 60, e.t, .8);
        if (u > .5 && flare(g, x1 - 46, y1 - 46, x1 + 46, y0 + 24, e.t)) { const w = ramp(u, .5, 1); for (let i = 0; i <= 8; i++) { const k = i / 8; ENERGY.blob(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 10 + 8 * k * w, 14 + 10 * k * w, .3 + .45 * k * w, 1.8); } ENERGY.blob(x1, y1, 22 * w + 6, 22 * w + 6, .5 + .45 * w, 1.6); ENERGY.paint(g, AIR); }
        blade(g, x0, y0 + 4, x1, y1 - 6, 2 + 4 * u, u > .7 ? Y.pale : Y.edge, u > .55 ? Y.deep : null, null);
        for (let i = 0; i < 24; i++) { const k = (rnd(i + 2510) + e.t * 2.1) % 1, p = rnd(i + 2511), b = rnd(i + 2512) * TAU, r = 40 * (1 - k); dot(g, x0 + (x1 - x0) * p + cos(b) * r, y0 + (y1 - y0) * p + sin(b) * r, k > .7 ? Y.white : Y.edge); }
        const k = (e.t * 3) % 1; star(g, x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, 4 + 6 * sin(k * PI), Y.white, 0, Y.edge);
        if (u > .7) star(g, x1, y1 - 4, 7 + 13 * ramp(u, .7, 1) * (floor(now / 50) % 2 ? 1 : .75), Y.pale, .2, Y.deep);
      },
    },
    // Black Horizon: down, and the air stands divided from the ground to the top of the view. It runs forward and the field comes apart behind it
    yoru2: {
      grey: (e) => .55 * (1 - ramp(e.t, 1.1, 1.8)),
      dim: (e) => .66 * (1 - ramp(e.t, 1.1, 1.9)),
      flash: (e) => .55 * (1 - ramp(e.t, 0, .14)),
      ground(g, e) {
        const M = MOVES.yoru2, gone = min(e.d, M.speed * e.t), fade = 1 - ramp(e.t, e.dur - .8, e.dur);
        fracture(g, e, gone, M.speed, 22 * out(ramp(e.t, .02, .3)) * (.4 + .6 * fade), fade); dust(g, e, gone, M.speed, 230, 58, 2600);
      },
      over(g, e, now) {
        const M = MOVES.yoru2, t = e.t, c = cos(e.a), s = sin(e.a), gone = min(e.d, M.speed * t), x = e.x + c * (20 + gone), y = e.y + s * (20 + gone), shut = 1 - ramp(t, e.far + .22, e.far + .6);
        // the field slides apart along the cut, then settles
        if (!e.calm) { const open = 18 * out(ramp(t, .04, .2)) * (1 - ramp(t, .75, 1.15)); sunder(g, e.x + c * 60, e.y + s * 60, e.a, open); }
        for (const o of e.cuts) slice(g, o, t - o.at, facing(e.a));
        wake(g, e, gone, M.speed, 110, 74, .8, 44);
        // pieces of the ground lifted, and falling back
        const along = (i) => rnd(i + 2700) * e.d;
        for (let i = 0; i < 34; i++) { const d = along(i), age = t - d / M.speed; if (d > gone || age < 0 || age > .8) continue; const side = i % 2 ? 1 : -1, off = side * (12 + 40 * age * (.5 + rnd(i + 2701))), px = e.x + c * d - s * off, py = e.y + s * d + c * off * .6 - (110 + 70 * rnd(i + 2702)) * age + 270 * age * age, z = (3 + 5 * rnd(i + 2703)) * (1 - age / .8), r = age * 7 + i; poly(g, [0, 1, 2, 3].map((j) => [px + cos(r + j * PI / 2) * z * (j % 2 ? .7 : 1.3), py + sin(r + j * PI / 2) * z * (j % 2 ? .7 : 1)]), i % 3 ? Y.soil : Y.dust, Y.ink); }
        if (shut > 0) {
          const open = out(ramp(t, 0, .07)) * shut;
          // a sheet of cut air standing on the line: a razor's front edge, and the colours trailing back off it
          const wall = (long, tall, col, lead) => { const bx = x - c * long, by = y - s * long, fx = x + c * lead, fy = y + s * lead;
            poly(g, [[fx, fy + 8], [fx + c * 10, fy - tall * .3], [fx + c * 4, fy - tall * .72], [x, y - tall], [x - c * long * .1 - 5 * open, y - tall * .8], [x - c * long * .22 - 8 * open, y - tall * .5], [bx + c * long * .45, by - tall * .24], [bx, by + 2]], col, null); };
          if (!e.calm) sunder(g, x, y - 60, -PI / 2, 16 * open);
          ripple(g, x - 58 * open, y - 110, 30, 240, t, 1.4); ripple(g, x + 58 * open, y - 110, 30, 240, t + 1, 1.4);
          if (flare(g, x - 260, y - 460, x + 260, y + 40, t)) {
            for (let i = 0; i < 90; i++) { const q = (rnd(i + 3500) + t * (1.8 + rnd(i + 3501))) % 1, h = rnd(i + 3502), back = (26 + 150 * (1 - h) ** 1.6 + 46 * q) * open, z = (34 - 22 * q) * open; ENERGY.blob(x - c * back, y - s * back - h * 330 - q * 50, z, z * 1.5, .8 - .55 * q, 1.8); }
            ENERGY.paint(g, AIR);
          }
          wall(190 * open, 440, Y.dark, 6 * open); wall(132 * open, 430, Y.deep, 5 * open); wall(84 * open, 425, Y.edge, 4 * open); wall(46 * open, 418, Y.pale, 3 * open); wall(18 * open, 410, Y.white, 1);
          // its foot: dust thrown off both sides and energy bursting out of the broken ground
          const foot = () => flare(g, x - 300, y - 150, x + 300, y + 150, t), put = (back, off, up) => [x - c * back - s * off, y - s * back + c * off * .7 - up];
          if (foot()) { for (let i = 0; i < 44; i++) { const q = (rnd(i + 3800) + t * (1.5 + rnd(i + 3801))) % 1, side = i % 2 ? 1 : -1, [px, py] = put((rnd(i + 3802) * 190 - 20) * open, side * (18 + 70 * q) * open, 14 * sin(q * PI)), r = (30 - 14 * q) * open; ENERGY.blob(px, py, r, r * .62, .62 - .4 * q, 1.7); } ENERGY.paint(g, CLOUD); }
          if (foot()) {
            for (let i = 0; i <= 10; i++) { const [px, py] = put((i * 20 - 14) * open, 0, 4); ENERGY.blob(px, py, (46 - i * 2.4) * open, (26 - i) * open, 1.02 - i * .05, 1.3); }
            for (let i = 0; i < 40; i++) { const q = (rnd(i + 3810) + t * (2.6 + rnd(i + 3811))) % 1, [px, py] = put(rnd(i + 3812) * 180 * open, (rnd(i + 3813) - .5) * 80 * open, q * (30 + 46 * rnd(i + 3814))), r = (20 - 13 * q) * open; ENERGY.blob(px, py, r, r * 1.6, .86 - .5 * q, 1.6); }
            ENERGY.paint(g, AIR);
          }
          // black flakes and green sparks peel off it
          for (let i = 0; i < 40; i++) { const k = (rnd(i + 2800) + t * (1.6 + rnd(i + 2801))) % 1, side = i % 2 ? 1 : -1, off = side * (20 + 60 * k) * open, py = y - 300 * rnd(i + 2802) - 40 * k, z = (2 + 4 * rnd(i + 2803)) * (1 - k) * open;
            if (i % 3 === 0 && z > 1) poly(g, [[x + off - z, py], [x + off, py - z * 2], [x + off + z, py], [x + off, py + z]], Y.ink, Y.deep); else dot(g, x + off, py, i % 4 ? Y.edge : Y.white, k < .4 ? 2 : 1); }
        }
        // on each one it meets: a line straight up through them, and the air knocked out in a ring
        for (const n of e.on) {
          const q = t - n.at; if (q < 0 || q > .6) continue; const k = out(ramp(q, 0, .2)), w = 1 - ramp(q, .15, .55);
          knot(g, n.x, n.y - HIP, q, 30, t);
          blade(g, n.x, n.y - HIP - 90, n.x, n.y + 16, 15 * w, Y.white, Y.edge, null);
          if (q < .4) { const R = 14 + 50 * out(ramp(q, 0, .4)); stroke(g, arc(n.x, n.y, R, R * .45, 0, 0, PI), 6 * (1 - q / .4), Y.pale); stroke(g, arc(n.x, n.y, R, R * .45, 0, PI, TAU), 6 * (1 - q / .4), Y.pale); }
          for (let i = 0; i < 18; i++) { const b = rnd(i + 2850) * TAU, r = (18 + 60 * rnd(i + 2851)) * k; if (rnd(i + 2852) < w + .15) dot(g, n.x + cos(b) * r, n.y - HIP + sin(b) * r * .6 + 60 * q * q, i % 3 ? Y.edge : Y.soil, q < .25 ? 2 : 1); }
        }
        // green motes left hanging over the mark
        if (t > e.far) for (let i = 0; i < 40; i++) { const d = rnd(i + 2900) * e.d, k = ramp(t, e.far, e.dur); if (rnd(i + 2901) > k) dot(g, e.x + c * d + (rnd(i + 2902) - .5) * 26, e.y + s * d - 40 * k * (.4 + rnd(i + 2903)), i % 3 ? Y.edge : Y.pale); }
      },
    },
  });

  const SEE_THROUGH = new Set(['enma1charge', 'enma1', 'enma2charge', 'enma2']);
  let SHEET = null;

  function under(g) { for (const e of FX) if (DRAW[e.k].ground) DRAW[e.k].ground(g, e); }
  function over(g, now, W) {
    if (!FX.length) return; const [cx, cy] = W.camera(), was = g.globalAlpha; let dim = 0, flash = 0, grey = 0;
    for (const e of FX) { if (!e.near) continue; const D = DRAW[e.k]; if (D.dim) dim = max(dim, D.dim(e)); if (D.grey) grey = max(grey, D.grey(e)); if (D.flash && !e.calm) flash = max(flash, D.flash(e)); e.cam = [cx, cy]; }
    const wash = (col, a) => { if (a <= .01) return; g.globalAlpha = was * a; g.fillStyle = col; g.fillRect(cx - 60, cy - 60, 1500, 900); g.globalAlpha = was; };
    if (grey > .01) { g.save(); g.globalCompositeOperation = 'saturation'; wash('#808080', grey); g.restore(); g.globalAlpha = was; } // the colour drains from the world
    wash(C.ink, dim);
    g.save(); let sheet = null;
    const thin = () => { // the see-through layer, laid over the world in one piece
      if (!sheet) { SHEET = SHEET || document.createElement('canvas'); if (SHEET.width !== g.canvas.width || SHEET.height !== g.canvas.height) { SHEET.width = g.canvas.width; SHEET.height = g.canvas.height; } sheet = SHEET.getContext('2d'); sheet.setTransform(1, 0, 0, 1, 0, 0); sheet.clearRect(0, 0, SHEET.width, SHEET.height); sheet.setTransform(1, 0, 0, 1, -cx, -cy); }
      return sheet;
    };
    for (const e of FX) {
      e.cam = e.cam || [cx, cy]; const D = DRAW[e.k];
      if (D.ghost) D.ghost(thin(), e, now);
      D.over(SEE_THROUGH.has(e.k) ? thin() : g, e, now);
    }
    if (sheet) { g.globalAlpha = was * .6; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(SHEET, 0, 0); g.globalAlpha = was; }
    g.restore();
    wash('#eaf8ff', flash);
  }

  // ---------- weapons kept in other files ----------
  // SWORDS.add({ by: { weaponId: [fMove, yMove] }, moves, casts, draw, seeThrough })
  //  moves[id]: { name, m, wu, act, rec, stam, stag, knock, cd, ahead?, tone: [hz, rise], tick(p, mv, dt, W), see(W, q, { x, y, a, near, calm }) }
  //    tick = the owner's machine, every step of the move: do the harm here. Delayed harm: SWORDS.after(sec, (W) => ...); a flying cut: SWORDS.fly(...)
  //    see  = everybody, once, when the wind-up ends: return { k: id, t: 0, dur, x, y, a, near, calm } for draw[k] to paint
  //  draw[id + 'charge'] (the wind-up) and draw[id]: { over(g, e, now), ghost?(g, e, now) see-through, ground?(g, e), dim?(e), grey?(e), flash?(e) }
  function add(set) {
    Object.assign(MOVES, set.moves); Object.assign(BY, set.by); Object.assign(DRAW, set.draw);
    for (const id in set.moves) TONE[id] = set.moves[id].tone || [120, 300];
    Object.assign(CASTS, set.casts); if (window.ANIMS) Object.assign(window.ANIMS.CASTS, set.casts);
    for (const k of set.seeThrough || []) SEE_THROUGH.add(k);
  }
  // a sword made in play (forge.js) is given two moves that already exist
  const give = (id, pair) => { BY[id] = pair; };
  const after = (wait, f) => LATER.push({ wait, f });
  // needs speed, half and range in moves[id]
  const fly = (p, mv, a = p.face) => FLYING.push({ p, mv, x: p.x + cos(a) * 16, y: p.y + sin(a) * 12, a, left: MOVES[mv.id].range, hit: new Set() });
  const pix = { poly, stroke, arc, ring, blade, cut, crescent, star, shards, inward, dot, rnd, ramp, out, HIP };

  return { add, give, after, fly, pix, MOVES, CASTS, of, idOf, move, veto, used, tick, world, under, over };
})();
