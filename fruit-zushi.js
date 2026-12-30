// Mare dei Sogni: the Zushi Zushi no Mi, gravity. Everything of this fruit goes in this file (and in files whose names begin with fruit-zushi-), through FRUITKIT.add: see docs/fruits/zushi.md
// Built one move at a time, each one shown to Nick before the next. So far: M1, four hits, the heavy attack (Gravity Lift), Z (Gravity Blade), X (Jigoku Tabi), and C (Meteor).
// 1 = the weight falls on the enemy · 2 = "down" turns sideways, and the enemy falls away from you · 3 = "down" is where you stand: the enemy is dragged to you · 4 = everything at once: a wide ring of ground is pressed in, and whoever stands in it is flattened
// No weapon of its own: the strike is made with whatever is in the hand, or with the bare hand. Rules first, drawing below.
'use strict';
(() => {
  const K = window.FRUITKIT; if (!K) return;
  const { PI, sin, cos, round, min, max, abs, hypot } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (i) => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================= rules =================
  // the first hit takes the numbers of the weapon's own first hit (strength, reach, and its speed made heavier): gravity changes how it looks and how the enemy takes it
  const CFG = { slow: 1.4, built: 4, pressReach: 70, pressArc: 150, press: 1.45, pressStag: 30, pressSlow: 1.2, flat: .7, lift: 1.2, liftM: .8, liftReach: 48, liftArc: 130, shove: 36, tugReach: 44, tug: 40, near: 16, drag: .18, gunReach: 36, thud: .42, burning: 2 }; // slow = (Nick) heavier than the weapon's own: the whole blow, and the moment it lands, take this many times as long · gunReach = a gun or a sling strikes up close · thud = seconds an enemy takes the weight · built = hits of the chain made so far · shove = how hard the second hit pushes · the third reaches at least tugReach, drags by tug pixels at most, never closer than near, in drag seconds · the last one reaches pressReach over pressArc degrees, hits at least press times a normal blow, adds pressStag stagger, is pressSlow slower again and leaves them flat for flat seconds · Gravity Lift: lift = seconds off the ground, liftM = its share of the weapon's own heavy blow (it also holds), over liftArc degrees up to at least liftReach
  // Gravity Lift (right click): the weapon's own heavy blow, swung upward. Who is hit loses their weight, floats, and is dropped
  function heavy(p) {
    const base = { ...p.wb.prof.heavy, ...p.wb.set.heavy.mv }, q = p.wb.set.tempo || 1;
    const mv = { ...base, m: (base.m ?? 1) * CFG.liftM, wu: base.wu * q, act: base.act * q, rec: base.rec * q, stam: (base.stam || 0) * (p.wb.stamMul || 1), arc: CFG.liftArc, sweep: 0, range: max(CFG.liftReach, base.range || p.wb.range || 0), lunge: min(10, base.lunge || 0), knock: 1, zs: 5, jetBlow: 1 };
    delete mv.radius; delete mv.hits;
    return { cast: 'zs_h', mv, atk: p.wb.old };
  }
  function attack(kind, p) {
    if (kind === 'heavy') return heavy(p);
    if (kind !== 'light') return; // the other attacks are not built yet: the weapon's own
    const n = p.combo % CFG.built, L = p.wb.prof.light, A = p.wb.set.light, base = { ...L[n % L.length], ...A[n % A.length].mv }, q = (p.wb.set.tempo || 1) * CFG.slow * (n === 3 ? CFG.pressSlow : 1); // the weapon's own first, second... hit
    const mv = { ...base, m: base.m ?? 1, wu: base.wu * q, act: base.act * q, rec: base.rec * q, stam: (base.stam || 0) * (p.wb.stamMul || 1), arc: max(90, base.arc || p.wb.prof.arc || 100), sweep: 1, zs: n + 1, jetBlow: 1 }; // jetBlow: the common white trail stays away, this blow leaves its own
    if (p.wb.prof.ranged) mv.range = CFG.gunReach;
    if (n === 2) { mv.range = max(CFG.tugReach, mv.range || p.wb.range || 0); mv.knock = 1; } // no push at all: the drag is the only movement (0 would mean "the weapon's own")
    if (n === 1) mv.knock = max(CFG.shove, base.knock || p.wb.prof.knock || 0);
    if (n === 3) { mv.m = max(CFG.press, base.m || 1); mv.stag = (base.stag || 0) + CFG.pressStag; mv.arc = CFG.pressArc; mv.sweep = 0; delete mv.radius; delete mv.hits; mv.range = max(CFG.pressReach, mv.range || p.wb.range || 0); mv.knock = 1; }
    return { cast: 'zs_m' + (n + 1), mv, atk: p.wb.old };
  }
  // ---------- Z, Gravity Blade: tap = everyone in a line is shoved away · hold = everyone in it is dragged to you ----------
  // wu / act / rec, damage, stamina, stagger, cooldown are the move's own. tap = let go before this and it is the push · pullWu = the charge of the pull · len, half = the line · shove = pixels pushed · near = where the dragged stop · drag = most pixels dragged · slide = seconds they are on the way · weak = the pull's share of the damage
  const Z = { wu: .36, act: .2, rec: .4, tap: .24, pullWu: .66, len: 165, half: 28, shove: 90, near: 38, drag: 120, slide: .28, after: .8, weak: .85 };
  function blade(p, m, dt, W) {
    if (!m.zb && p.t >= Z.tap && W.input.down('fruit1')) { m.zb = 'pull'; m.clip = 'cast:zs_zp'; m.wu = Z.pullWu; m.atk = round(m.atk * Z.weak); W.tone(120, .4, 'sine', .08, 160); }
    if (p.t < m.wu || p.t > m.wu + m.act + .05) return;
    const pull = m.zb === 'pull', k = min(1, (p.t - m.wu) / m.act), front = pull ? Z.len * (1 - k) : Z.len * k, c = cos(p.face), sn = sin(p.face);
    if (!pull) m.zb = 'push'; // decided: from here on a held key changes nothing
    for (const t of W.targets()) {
      if (p.hitSet.has(t)) continue;
      const dx = t.x - p.x, dy = t.y - p.y, along = dx * c + dy * sn, across = abs(dy * c - dx * sn);
      if (along < -6 || along > Z.len + t.r || across > Z.half + t.r || (pull ? along < front - t.r : along > front + 20 + t.r)) continue;
      p.hitSet.add(t); W.damage(t, m, pull ? Math.atan2(dy, dx) : p.face);
    }
  }
  // v = pixels to move x 100 + the angle of the line from the pirate to where the enemy was (push: the way you face)
  const moveOf = (v) => ({ px: Math.floor(v / 100), a: v % 100 });
  function slid(sign) {
    return (W, e, dt, mark) => {
      const q = moveOf(mark.v), left = q.px - (mark.gone || 0); if (left <= 0 || !W.movable(e)) return;
      const step = min(left, q.px / Z.slide * dt), x = e.x + sign * cos(q.a) * step, y = e.y + sign * sin(q.a) * step; mark.gone = (mark.gone || 0) + step;
      if (W.walkable(x, y) && W.clear(e.x, e.y, x, y) && !W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + (e.r || 6))) { e.x = x; e.y = y; }
    };
  }
  // off their feet while they travel, then they hit the ground
  function swept(e, now, mark) {
    const t = Z.after * (e.def.weak ? 1 : .55) - mark.t, k = t / Z.slide, H = e.def.weak ? 12 : 6;
    if (k < 0) return null; if (k < 1) return { lift: round(sin(k * PI) * H / 2) * 2 };
    return k < 1.35 ? { sx: 1.3, sy: .7 } : null;
  }

  // ---------- X, Jigoku Tabi (Hell's Journey): a circle of ground where the weight is many times what it should be ----------
  // rx, ry = the circle on the ground · reach = as far as it is thrown after a locked enemy · ahead = without one · beats = when the weight comes down, and share of the damage each time · pin = seconds flat · slow = seconds heavy after that
  const X = { wu: .55, act: .25, rec: .4, rx: 100, ry: 56, reach: 200, ahead: 138, beats: [[0, .4], [.35, .2], [.7, .2], [1.05, .2]], pin: 1.25, slow: 3 };
  const FIELDS = []; // the circles of this pirate that are still pressing: only the owner strikes with them
  const centre = (p) => (p.move && p.move.x ? [p.x + p.move.x[0], p.y + p.move.x[1]] : [p.x + cos(p.face) * X.ahead, p.y + sin(p.face) * X.ahead * .8]);
  function tabi(p, m, dt, W) {
    if (p.t < m.wu) { // aiming: the circle follows a locked enemy until the weight comes down
      const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < X.reach ? p.lock : null;
      m.x = L ? [round(L.x - p.x), round(L.y - p.y)] : [round(cos(p.face) * X.ahead), round(sin(p.face) * X.ahead * .8)];
    } else if (!m.sent) { m.sent = 1; const [x, y] = centre(p); FIELDS.push({ x, y, t: 0, n: 0, m: { ...m } }); }
  }
  function press(W, dt) {
    for (let i = FIELDS.length - 1; i >= 0; i--) {
      const f = FIELDS[i]; f.t += dt;
      while (f.n < X.beats.length && f.t >= X.beats[f.n][0]) {
        const share = X.beats[f.n][1], m = { ...f.m, m: share, stag: f.n ? 0 : f.m.stag, // one stagger, when it first comes down
           zx: f.n === X.beats.length - 1 ? 2 : 1 }; f.n++;
        for (const t of W.targets()) if (((t.x - f.x) / (X.rx + t.r)) ** 2 + ((t.y - f.y) / (X.ry + t.r * .6)) ** 2 <= 1) { W.damage(t, m, Math.atan2(t.y - f.y, t.x - f.x)); if (f.n > 1) t.flash = min(t.flash || 0, .04); } // the later beats only blink them: they must be seen lying there
      }
      if (f.n >= X.beats.length) FIELDS.splice(i, 1);
    }
  }
  // under each pinned body its own dent, and arrows that keep pushing down on it
  function held(g, e, now, mark) {
    paint(g, (P) => { if (mark.t < .08) return; for (const s of [-1, 1]) { const x = e.x + s * 17, y = e.y - 30 + (Math.floor(now / 80 + (s > 0 ? 2 : 0)) % 4) * 4; B(P, x, y - 10, 2, 5, C.deep); B(P, x, y - 8, 2, 4, C.violet); for (let j = 0; j < 4; j++) B(P, x - (3 - j) * 2 + 1, y + j * 2, 7 - j * 2, 1, j ? C.violet : C.white); } });
  }
  // pinned: flat on the ground, shaking under it, and a spring up when it lets go
  function pinned(e, now, mark) {
    const t = since(e, mark); if (t < 0) return null; if (mark.t < .1) return { sx: .9, sy: 1.14 }; // the spring up
    // thrown down full length. A quarter turn keeps every big pixel sharp, which squeezing does not
    return { rot: PI / 2 * (e.id % 2 ? 1 : -1), lift: Math.floor(t * 14) & 1 ? -12 : -14 };
  }
  const heavied = (e) => (e.def.weak ? { sx: 1.08, sy: .9 } : { sx: 1.05, sy: .95 });
  // still heavy: two arrows over the head, pointing down
  function weighed(g, e, now) {
    paint(g, (P) => { for (const s of [-1, 1]) { const x = e.x + s * 13, y = e.y - 40 + (Math.floor(now / 110 + (s > 0 ? 2 : 0)) % 4) * 3; B(P, x, y - 8, 1, 4, C.deep); B(P, x, y - 6, 1, 3, C.violet); for (let j = 0; j < 3; j++) B(P, x - (2 - j) * 2, y + j * 2, 5 - j * 2, 1, j ? C.violet : C.pale); } });
  }

  // ---------- C, Meteor: the ground is marked, and then a rock from the sky lands on the mark ----------
  // fall = seconds from the end of the gesture to the ground · rx, ry = the blast · core = the inner share that takes it all, further out takes edge · push = pixels thrown · down = seconds off their feet
  const M9 = { wu: .55, act: .25, rec: .45, rx: 105, ry: 60, reach: 230, ahead: 165, fall: 1.25, core: .55, edge: .7, push: 70, down: 1.3 };
  const METEORS = []; // this pirate's rocks that are still in the air
  function meteor(p, m, dt, W) {
    if (p.t < m.wu) {
      const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < M9.reach ? p.lock : null;
      m.x = L ? [round(L.x - p.x), round(L.y - p.y)] : [round(cos(p.face) * M9.ahead), round(sin(p.face) * M9.ahead * .8)];
    } else if (!m.sent) { m.sent = 1; const [x, y] = centre(p); METEORS.push({ x, y, t: -.02, m: { ...m } }); /* a frame behind: the picture lands first */ }
  }
  function falling(W, dt) {
    for (let i = METEORS.length - 1; i >= 0; i--) {
      const f = METEORS[i]; if ((f.t += dt) < M9.fall) continue; METEORS.splice(i, 1);
      for (const t of W.targets()) {
        const d = hypot((t.x - f.x) / (M9.rx + t.r), (t.y - f.y) / (M9.ry + t.r * .6)); if (d > 1) continue;
        const share = d < M9.core ? 1 : M9.edge; W.damage(t, { ...f.m, m: share, zc: 1 }, Math.atan2(t.y - f.y, t.x - f.x));
      }
      W.smash(f.x, f.y, M9.rx * .6, 2);
    }
  }
  // thrown outward through the air, lands on the back, gets up
  function blasted(e, now, mark) {
    const dur = M9.down * (e.def.weak ? 1 : .55), t = dur - mark.t, u = clamp(t / dur, 0, 1), side = cos(moveOf(mark.v).a) < 0 ? -1 : 1;
    if (u < .34) return { lift: round(sin(u / .34 * PI) * (e.def.weak ? 40 : 20) / 2) * 2, rot: u > .1 && u < .24 ? side * PI / 2 : 0 };
    if (u < .88) return { rot: side * PI / 2, lift: -12 };
    return { sx: .9, sy: 1.12 };
  }

  // ================= the Awakening: the form key at full mastery. 20 s awake, then 60 s of rest (as the Ice). Three new moves on Z, X and C =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (q, me) => (q === me ? q.awake > 0 : !!(q.fk && q.fk[0]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const max = (window.COMBAT.FRUITS.zushi.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Gravity mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', '#e6dcff', true); W.shake(10); W.noise(1.1, .22, 120); W.tone(40, 1, 'sine', .22, -10); [110, 165, 247].forEach((f, i) => W.tone(f, .5, 'sawtooth', .05, 90, i * .09));
    return true;
  }
  const awakeTick = (p, dt) => { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt); };

  // ---------- Z awakened, Naraku: the ground itself caves into one spiral pit, everything slides to the bottom, and the whole weight comes down on it ----------
  // reach = how far after a locked enemy · ahead = without one · rx, ry = who is caught · drag = most pixels dragged · near = where the dragged stop · slide = seconds on the way · grips = when the pit wrings them, share each time · slam = when the weight comes down, its share and its own reach · held = seconds they cannot move
  const N = { wu: .7, act: .3, rec: .45, reach: 260, ahead: 140, rx: 170, ry: 96, drag: 120, near: 16, slide: 1.1, grips: [.25, .6, .95], grip: .12, slam: 1.6, share: .7, brx: 96, bry: 58, held: 2.3, life: 2.7 };
  const WELLS = []; // this pirate's own pits: only the owner strikes with them
  const PITS = []; // every pit that is seen
  const aimAt = (p, reach, ahead) => { const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < reach ? p.lock : null; return L ? [round(L.x - p.x), round(L.y - p.y)] : [round(cos(p.face) * ahead), round(sin(p.face) * ahead * .8)]; };
  function naraku(p, m, dt, W) {
    if (p.t < m.wu) m.x = aimAt(p, N.reach, N.ahead);
    else if (!m.sent) { m.sent = 1; const [x, y] = centre(p); WELLS.push({ x, y, t: 0, n: 0, got: new Set(), m: { ...m } }); }
  }
  const within = (t, f, rx, ry) => ((t.x - f.x) / (rx + t.r)) ** 2 + ((t.y - f.y) / (ry + t.r * .6)) ** 2 <= 1;
  function wells(W, dt) {
    for (let i = WELLS.length - 1; i >= 0; i--) {
      const f = WELLS[i]; f.t += dt;
      if (f.t < N.slam) for (const t of W.targets()) if (!f.got.has(t) && within(t, f, N.rx, N.ry)) { f.got.add(t); W.damage(t, { ...f.m, m: .01, stag: 0, knock: 1, zw: 1, cx: f.x, cy: f.y, left: N.held - f.t }, Math.atan2(f.y - t.y, f.x - t.x)); } // whoever is inside is taken hold of, the moment they are
      while (f.n < N.grips.length && f.t >= N.grips[f.n]) { for (const t of W.targets()) if (within(t, f, N.brx, N.bry)) { W.damage(t, { ...f.m, m: N.grip, stag: f.n ? 0 : f.m.stag, knock: 1, zw: 2 }, Math.atan2(f.y - t.y, f.x - t.x)); t.flash = min(t.flash || 0, .04); } f.n++; }
      if (f.t >= N.slam) { for (const t of W.targets()) if (within(t, f, N.brx, N.bry)) W.damage(t, { ...f.m, m: N.share, knock: 1, zw: 2 }, Math.atan2(t.y - f.y, t.x - f.x)); W.smash(f.x, f.y, 70, 2); WELLS.splice(i, 1); }
    }
  }
  // dragged along on their back, still while the pit has them, pressed flat by the last weight, then up
  function sunk(e, now, mark) {
    const dur = N.held * (e.def.weak ? 1 : .55), t = dur - mark.t, side = cos(moveOf(mark.v).a) < 0 ? 1 : -1;
    if (t < 0) return null; if (t < .12) return { sx: .9, sy: 1.14 };
    if (t < dur - .25) return { rot: side * PI / 2, lift: Math.floor(t * 12) & 1 ? -10 : -12 };
    return { sx: .9, sy: 1.12 };
  }
  // the bending of the island: what is drawn so far is taken up, twisted round the pit and drawn into it, on the same big pixels
  // the ground bends first, under everything; then, round the outside of the pit, whatever stands there (trees, chests, signs) is bent toward it too
  // hw, hh = half the bent patch, in big pixels · from, to = the ring that bends (the bend is greatest half way for a ring, at the heart for the ground)
  const WARP = { quake: { hw: 400, hh: 225, twist: 0, pull: 0 }, wave: { hw: 200, hh: 116, twist: 0, pull: 0 }, ground: { hw: 140, hh: 84, from: 0, to: 140, twist: 2.5, pull: 40 }, things: { hw: 180, hh: 104, from: 78, to: 180, twist: .5, pull: 30 } };
  const bent = {};
  const back = (v, n) => clamp(v < 0 ? -v : v >= n ? 2 * n - 2 - v : v, 0, n - 1); // past the edge of the screen it folds back: held at the edge it smeared into stripes
  function bend(g, f, k, id, more) {
    const S = more ? { ...WARP[id], ...more } : WARP[id], T = g.getTransform(), cx = round((f.x * T.a + T.e) / 2), cy = round((f.y * T.d + T.f) / 2), w = S.hw * 2, h = S.hh * 2;
    const sx = max(0, cx - S.hw), sy = max(0, cy - S.hh), W2 = min(g.canvas.width >> 1, cx + S.hw) - sx, H2 = min(g.canvas.height >> 1, cy + S.hh) - sy; if (W2 < 8 || H2 < 8 || k <= .02) return;
    let c = bent[id]; if (!c) { c = bent[id] = document.createElement('canvas'); c.width = w; c.height = h; c.g = c.getContext('2d', { willReadFrequently: true }); c.out = new ImageData(w, h); }
    c.g.imageSmoothingEnabled = false; c.g.drawImage(g.canvas, sx * 2, sy * 2, W2 * 2, H2 * 2, 0, 0, W2, H2);
    const img = c.g.getImageData(0, 0, w, h), src = new Uint32Array(img.data.buffer), out = new Uint32Array(c.out.data.buffer);
    for (let j = 0; j < H2; j++) for (let i = 0; i < W2; i++) {
      const u = sx + i - cx, v = (sy + j - cy) / .56, r = hypot(u, v); let q = j * w + i;
      if (r > S.from && r < S.to) { const e = (r - S.from) / (S.to - S.from), fall = (S.from || S.push ? sin(e * PI) ** 2 : (1 - e * e) ** 2) * k, a = Math.atan2(v, u) - S.twist * fall, rr = S.push ? r - S.push * fall : r + S.pull * fall * min(1, r / 18); q = back(round(cy + sin(a) * rr * .56) - sy, H2) * w + back(round(cx + cos(a) * rr) - sx, W2); }
      out[j * w + i] = src[q];
    }
    c.g.putImageData(c.out, 0, 0);
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(c, 0, 0, W2, H2, sx * 2, sy * 2, W2 * 2, H2 * 2); g.restore();
  }
  // its drawings are painted ahead of time (tools/make_well.py): 6 opening, 12 turning, 8 of the slam, 6 closing; row 0 under the bodies, row 1 over them
  const pic = () => (typeof Image === 'function' ? new Image() : {}); // the check_*.js tools load this file without a browser
  const SHEET = pic(); SHEET.src = 'fx/zushi-well.png';
  const FW = 232, FH = 180, FX0 = 116, FY0 = 104;
  const frameOf = (t) => (t < .36 ? Math.floor(t / .06) : t < N.slam ? 6 + Math.floor((t - .36) * 18) % 12 : t < N.slam + .56 ? 18 + Math.floor((t - N.slam) / .07) : 26 + min(5, Math.floor((t - N.slam - .56) / .09)));
  function pitDraw(g, f, row) {
    if (!SHEET.width) return; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    g.drawImage(SHEET, frameOf(f.t) * FW, row * FH, FW, FH, round(f.x / 2) * 2 - FX0 * 2, round(f.y / 2) * 2 - FY0 * 2, FW * 2, FH * 2); g.imageSmoothingEnabled = sm;
  }
  const strength = (f) => clamp(f.t / .45, 0, 1) * (1 - clamp((f.t - N.slam - .3) / .7, 0, 1));
  // the pits that are seen: one for whoever is casting, mine or a friend's
  function seePits(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:zs_w' && !p.away ? p.move : null, on = !!m && p.t >= m.wu && !!m.x;
      if (on && !p.zsPit) { const f = { x: p.x + m.x[0], y: p.y + m.x[1], t: p.t - m.wu, mine: p === W.player }; PITS.push(f); if (hypot(f.x - W.player.x, f.y - W.player.y) < 420) { W.noise(1.7, .26, 110); W.noise(.9, .12, 1500); W.tone(34, 1.6, 'sine', .28, 10); W.tone(300, 1.5, 'sawtooth', .05, -260); W.shake(10); } }
      p.zsPit = on;
    }
    for (let i = PITS.length - 1; i >= 0; i--) {
      const f = PITS[i], was = f.t; f.t += dt; const close = hypot(f.x - W.player.x, f.y - W.player.y) < 420;
      if (close && f.t < N.slam) W.shake(2 + round(3 * f.t / N.slam));
      if (close && was < N.slam && f.t >= N.slam) { W.noise(1.2, .34, 80); W.noise(.4, .22, 1800); W.noise(.15, .2, 4200); W.tone(30, 1.3, 'sine', .34, -10); W.tone(80, .6, 'sawtooth', .1, -55); W.shake(20); if (f.mine) W.freeze(.14); }
      if (f.t > N.life) PITS.splice(i, 1);
    }
  }
  const bendAll = (g, id) => { for (const f of PITS) bend(g, f, strength(f), id); };

  // ---------- X awakened, Tenchi Gyakuten: down is up. The island breaks into blocks and everything on them falls into the sky, hangs there, and crashes back ----------
  // rx, ry = who is caught · tear = when the blocks break loose, and its share · rise, top = seconds to the top, and when they start down · slam = when they land, and its share · high = how far up, in pixels
  const U = { wu: .7, act: .3, rec: .45, reach: 260, ahead: 140, rx: 130, ry: 76, tear: .15, share: .35, rise: .75, top: 1.55, slam: 1.8, fall: .75, high: 78, held: 2.35, life: 3.1 };
  const SKIES = []; // this pirate's own: only the owner strikes with them
  const FLOATS = []; // every one that is seen
  function tenchi(p, m, dt, W) {
    if (p.t < m.wu) m.x = aimAt(p, U.reach, U.ahead);
    else if (!m.sent) { m.sent = 1; const [x, y] = centre(p); SKIES.push({ x, y, t: 0, n: 0, got: new Set(), m: { ...m } }); }
  }
  function skies(W, dt) {
    for (let i = SKIES.length - 1; i >= 0; i--) {
      const f = SKIES[i]; f.t += dt;
      if (!f.n && f.t >= U.tear) { f.n = 1; for (const t of W.targets()) if (within(t, f, U.rx, U.ry)) { f.got.add(t); W.damage(t, { ...f.m, m: U.share, knock: 1, zu: 1, left: U.held - f.t }, -PI / 2); t.flash = min(t.flash || 0, .06); } }
      if (f.t >= U.slam) { for (const t of W.targets()) if (f.got.has(t) || within(t, f, U.rx, U.ry)) W.damage(t, { ...f.m, m: U.fall, stag: 0, knock: 1, zu: 2 }, PI / 2); W.smash(f.x, f.y, 90, 2); SKIES.splice(i, 1); }
    }
  }
  // how high the sky has them, 0 to 1, so many seconds after
  const height01 = (t) => (t < U.tear ? 0 : t < U.rise ? 1 - (1 - (t - U.tear) / (U.rise - U.tear)) ** 3 : t < U.top ? 1 : t < U.slam ? 1 - ((t - U.top) / (U.slam - U.top)) ** 2 : 0);
  // off the ground, turned on their backs at the top (a quarter turn keeps every big pixel sharp), then flat where they land
  function skyward(e, now, mark) {
    const dur = U.held * (e.def.weak ? 1 : .55), t = (dur - mark.t) * U.held / dur, h = height01(t), H = U.high * (e.def.weak ? 1 : .45);
    if (t >= U.slam) return t < U.held - .2 ? { rot: e.id % 2 ? PI / 2 : -PI / 2, lift: -12 } : { sx: .9, sy: 1.12 };
    const lift = round((h * H + (h === 1 ? sin(t * 7 + e.id) * 3 : 0)) / 2) * 2;
    return e.def.weak && h > .55 ? { lift: lift + 4, rot: e.id % 2 ? PI / 2 : -PI / 2 } : { lift }; // near the top they have no up or down left: they float on their backs
  }
  // the pictures (tools/make_well.py): five blocks of island (hole, root, shape of the top, lip), then the air round them
  const ISLE = pic(); ISLE.src = 'fx/zushi-sky.png';
  const AIR = pic(); AIR.src = 'fx/zushi-sky-air.png';
  const BW = 112, BH = 104, BX0 = 56, BY0 = 40;
  // where each block is, from the middle · its drawing · how much higher or lower it floats · when it breaks loose
  const LAYOUT = [[62, -46, 2, 1.1, .03], [-78, -40, 1, .86, .06], [-6, 6, 0, 1, 0], [82, 36, 4, .92, .08], [-70, 46, 3, 1.18, .1]]; // from the farthest to the nearest, so that each covers the one behind
  // the very ground that was there is lifted off the screen, once, before anything is drawn over it
  function cutTops(g, f) {
    const T = g.getTransform(); f.tops = LAYOUT.map(([dx, dy, v]) => {
      const c = document.createElement('canvas'); c.width = BW * 2; c.height = BH * 2; const q = c.getContext('2d'); q.imageSmoothingEnabled = false;
      q.fillStyle = '#5f9a4a'; q.fillRect(0, 0, c.width, c.height);
      const x = round((f.x + dx - BX0 * 2) / 2) * 2, y = round((f.y + dy - BY0 * 2) / 2) * 2; q.drawImage(g.canvas, x * T.a + T.e, y * T.d + T.f, BW * 2 * T.a, BH * 2 * T.d, 0, 0, BW * 2, BH * 2);
      q.globalCompositeOperation = 'destination-in'; q.drawImage(ISLE, v * BW, 2 * BH, BW, BH, 0, 0, BW * 2, BH * 2); q.globalCompositeOperation = 'source-over';
      return c;
    });
  }
  function blocksDraw(g, f) {
    if (!ISLE.width) return; const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    const fade = 1 - clamp((f.t - U.slam - .7) / (U.life - U.slam - .7), 0, 1), shake = f.t < U.tear ? (round(f.t * 40) & 1) * 2 : 0;
    g.globalAlpha = fade;
    for (const [dx, dy, v] of LAYOUT) g.drawImage(ISLE, v * BW, 0, BW, BH, round((f.x + dx - BX0 * 2) / 2) * 2, round((f.y + dy - BY0 * 2) / 2) * 2, BW * 2, BH * 2);
    for (let i = 0; i < LAYOUT.length; i++) {
      const [dx, dy, v, share, late] = LAYOUT[i], t = f.t - (f.t < U.top ? late : 0), h = height01(t);
      const up = h * U.high * share + (h === 1 ? sin(f.t * 5 + i * 2) * 3 : 0), x = round((f.x + dx - BX0 * 2 + shake) / 2) * 2, y = round((f.y + dy - BY0 * 2 - up) / 2) * 2;
      if (h > .04) g.drawImage(ISLE, v * BW, BH, BW, BH, x, y, BW * 2, BH * 2);
      g.drawImage(f.tops[i], x, y); g.drawImage(ISLE, v * BW, 3 * BH, BW, BH, x, y, BW * 2, BH * 2);
    }
    g.globalAlpha = 1; g.imageSmoothingEnabled = sm;
  }
  // the storm round them, painted: 6 frames as it tears loose, 12 while it hangs, 16 of the crash · row 0 behind the blocks, row 1 in front
  const AW = 300, AH = 250, AX = 150, AY = 148;
  function airDraw(g, f, layer) {
    if (!AIR.width || f.t < U.tear) return; const t = f.t - U.tear, n = f.t >= U.slam ? 18 + Math.floor((f.t - U.slam) / .065) : t < .3 ? Math.floor(t / .05) : 6 + Math.floor((t - .3) * 18) % 12; if (n > 33) return;
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(AIR, (n % 9) * AW, (layer * 4 + Math.floor(n / 9)) * AH, AW, AH, round(f.x / 2) * 2 - AX * 2, round(f.y / 2) * 2 - AY * 2, AW * 2, AH * 2); g.imageSmoothingEnabled = sm;
  }
  // the instant of the crash: two frames of white, then violet, over the whole picture
  function flash(g, f, W) {
    const a = f.t - U.slam; if (a < 0 || a > .2 || hypot(f.x - W.player.x, f.y - W.player.y) > 420) return; const [x, y] = W.camera();
    g.fillStyle = a < .07 ? 'rgba(250,246,255,.82)' : `rgba(150,100,240,${.5 * (1 - (a - .07) / .13)})`; g.fillRect(x - 8, y - 8, 1300, 740);
  }
  // a wave through the air itself: everything it passes is shoved outward for a moment, as it tears loose and as it crashes
  function waves(g, f) {
    for (const [at, dur, push] of [[U.tear, .42, 16], [U.slam + .05, .55, 26]]) { const a = (f.t - at) / dur; if (a > 0 && a < 1) bend(g, f, 1 - a, 'wave', { from: max(0, a * 190 - 34), to: a * 190 + 34, push }); }
  }
  const skyDusk = (f) => clamp(f.t / .3, 0, 1) * (1 - clamp((f.t - U.slam - .4) / .7, 0, 1));
  // the ones that are seen: for whoever is casting, mine or a friend's
  function seeSkies(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:zs_s' && !p.away ? p.move : null, on = !!m && p.t >= m.wu && !!m.x;
      if (on && !p.zsSky) { const f = { x: p.x + m.x[0], y: p.y + m.x[1], t: p.t - m.wu, mine: p === W.player }; FLOATS.push(f); if (hypot(f.x - W.player.x, f.y - W.player.y) < 420) { W.noise(.9, .3, 130); W.noise(.5, .16, 1900); W.tone(46, 1, 'sine', .26, 40); W.tone(140, 1.4, 'sawtooth', .05, 260); W.shake(14); } }
      p.zsSky = on;
    }
    for (let i = FLOATS.length - 1; i >= 0; i--) {
      const f = FLOATS[i], was = f.t; f.t += dt; const close = hypot(f.x - W.player.x, f.y - W.player.y) < 420;
      if (close && was < U.top && f.t >= U.top) W.tone(520, .26, 'sawtooth', .07, -440);
      if (close && was < U.slam && f.t >= U.slam) { W.noise(1.2, .36, 80); W.noise(.4, .24, 1600); W.noise(.15, .2, 4200); W.tone(30, 1.2, 'sine', .34, -10); W.tone(90, .5, 'sawtooth', .1, -60); W.shake(22); if (f.mine) W.freeze(.14); }
      if (f.t > U.life) FLOATS.splice(i, 1);
    }
  }

  // ---------- C awakened, Hoshi Otoshi: a star as wide as the village is pulled down on the island ----------
  // grab = when the weight takes hold of them, and its share · hit = when it lands, and the rest · reach = the whole of Dawn Island · away = how far elsewhere · view = how far the camera draws back
  const H = { wu: 1, act: .4, rec: .8, grab: .35, share: .2, hit: 2.2, life: 5.8, reach: 1400, away: 430, view: 2.5 };
  const STARS = []; // this pirate's own: only the owner strikes with them
  const SHOWS = []; // every one that is seen
  function aimStar(p, W) { // on Dawn Island it comes down on the middle of the island; elsewhere a little ahead
    const P = W.place(), dawn = !!P && P.id === 'dawn', TS = window.PLACES.TS;
    return { x: round((dawn ? P.w * TS / 2 : p.x + cos(p.face) * 140) / 2) * 2, y: round((dawn ? P.h * TS / 2 : p.y + sin(p.face) * 110) / 2) * 2, x0: p.x, y0: p.y, dawn, size: dawn ? 1 : .5 };
  }
  function hoshi(p, m, dt, W) { if (p.t >= m.wu && !m.sent) { m.sent = 1; STARS.push({ ...aimStar(p, W), t: 0, n: 0, got: new Set(), m: { ...m } }); } }
  const underStar = (W, f, t) => hypot(t.x - f.x0, t.y - f.y0) - t.r <= (f.dawn ? H.reach : H.away) && (f.dawn || W.clear(f.x0, f.y0, t.x, t.y));
  function stars(W, dt) {
    for (let i = STARS.length - 1; i >= 0; i--) {
      const f = STARS[i]; f.t += dt;
      if (!f.n && f.t >= H.grab) { f.n = 1; for (const t of W.targets()) if (underStar(W, f, t)) { f.got.add(t); W.damage(t, { ...f.m, m: H.share, knock: .1, zv: 1, left: H.hit - f.t }, PI / 2); } }
      if (f.t >= H.hit) { for (const t of W.targets()) if (f.got.has(t) || underStar(W, f, t)) W.damage(t, { ...f.m, m: 1 - H.share, stag: 0, knock: 1, zv: 2 }, Math.atan2(t.y - f.y, t.x - f.x)); W.smash(f.x, f.y, 180 * f.size, 2); STARS.splice(i, 1); }
    }
  }
  // pressed down where they stand, harder and harder as it comes
  function crushed(e, now, mark) {
    const u = clamp(1 - mark.t / (H.hit - H.grab), 0, 1), k = e.def.weak ? 1 : .4;
    return { sx: 1 + .24 * u * k, sy: 1 - .24 * u * k, lift: u > .5 && Math.floor(now / 50) & 1 ? -2 : 0 };
  }
  const STAR = pic(); STAR.src = 'fx/zushi-star.png';
  const HITS = pic(); HITS.src = 'fx/zushi-impact.png';
  const PEBBLE = pic(); PEBBLE.src = 'fx/zushi-rocks.png';
  const SLAB = pic(); SLAB.src = 'fx/zushi-slabs.png';
  const NAME = pic(); NAME.src = 'fx/zushi-name.png';
  const hsize = (f, v) => round(v * f.size / 2) * 2;
  function sheet(g, img, n, cols, w, h, ax, ay, x, y, k) { // a frame of a sheet of big pixels, its anchor at x, y
    const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(img, (n % cols) * w, Math.floor(n / cols) * h, w, h, round((x - ax * 2 * k) / 2) * 2, round((y - ay * 2 * k) / 2) * 2, round(w * k) * 2, round(h * k) * 2); g.imageSmoothingEnabled = sm;
  }
  const starDusk = (f) => clamp((f.t + H.wu) / H.wu, 0, 1) * (1 - clamp((f.t - H.hit - 2.4) / 1.1, 0, 1));
  function starUnder(g, W) {
    const V = W.view();
    for (const f of SHOWS) {
      g.fillStyle = `rgba(16,5,40,${.55 * starDusk(f)})`; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16);
      if (f.t < 0) { // the call: the ground under the caller cracks into rings of weight that run outward
        const k = f.t + H.wu; paint(g, (P) => { for (let i = 0; i < 4; i++) { const u = (k * 1.5 + i / 4) % 1; if (k * 1.5 >= i / 4) { ring(P, f.x0, f.y0 + 4, 14 + 150 * u, 7 + 74 * u, u > .6 ? C.deep : C.violet, { w: 2, h: 1 }); ring(P, f.x0, f.y0 + 4, 11 + 150 * u, 6 + 74 * u, C.pale, { dash: 3, turn: k * 2 }); } } });
      }
      if (!HITS.width || f.t < 0) continue;
      if (f.t < H.hit) {
        const u = f.t / H.hit, rx = hsize(f, 70 + 300 * u * u), ry = round(rx * .56);
        g.fillStyle = `rgba(20,2,34,${.3 + .34 * u})`; for (let j = -ry; j < ry; j += 4) { const w = round(rx * Math.sqrt(1 - ((j + 2) / ry) ** 2) / 4) * 4; g.fillRect(f.x - w, round((f.y + j) / 2) * 2, w * 2, 4); }
        const c = clamp((f.t - .2) / 1.3, 0, 1); // the ground splits outward from the middle
        if (c > 0) { const w = round(640 * (.12 + .88 * c) / 2) * 2, h = round(460 * (.12 + .88 * c) / 2) * 2, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(HITS, 320 - w / 2, 268 - h / 2 - (268 - 230) * c, w, h, f.x - hsize(f, w), f.y - hsize(f, h), hsize(f, w) * 2, hsize(f, h) * 2); g.imageSmoothingEnabled = sm; }
        if (f.t > .25) sheet(g, HITS, 1 + Math.floor(f.t * 14) % 4, 5, 640, 460, 320, 268, f.x, f.y, f.size);
      } else {
        const a = f.t - H.hit, fade = 1 - clamp((a - 2.7) / (H.life - H.hit - 2.7), 0, 1);
        seaWave(g, f, a);
        g.globalAlpha = fade; sheet(g, HITS, 5 + min(9, Math.floor(a / .17)), 5, 640, 460, 320, 268, f.x, f.y, f.size); g.globalAlpha = 1;
      }
    }
  }
  // the blow throws the sea back: walls of foam running out from the shore
  function seaWave(g, f, a) {
    for (const [late, wide] of [[.12, 26], [.42, 16], [.8, 10]]) {
      const u = (a - late) / 1.3; if (u <= 0 || u >= 1) continue;
      const rx = hsize(f, 560 + 420 * (1 - (1 - u) ** 2)), ry = rx * .6, n = 260;
      for (let i = 0; i < n; i++) {
        const q = i / n * PI * 2, j = rnd(i * 3.7 + late * 9), w = max(4, round(wide * (1 - u) * (.5 + j) / 2) * 2), x = round((f.x + cos(q) * (rx + j * 16)) / 2) * 2, y = round((f.y + sin(q) * (ry + j * 10)) / 2) * 2;
        g.fillStyle = `rgba(150,214,255,${.8 * (1 - u)})`; g.fillRect(x - w, y - w / 2 + 4, w * 2, w);
        g.fillStyle = `rgba(245,252,255,${1 - u})`; g.fillRect(x - w / 2, y - w, w, w);
      }
    }
  }
  // the island thrown in the air, and burning pieces of the star raining back down on it
  function debris(g, f, a) {
    if (SLAB.width) for (let i = 0; i < 18; i++) {
      const born = .1 + rnd(i * 5.1) * .25, t = (a - born) / (1.5 + rnd(i) * .7); if (t <= 0 || t >= 1) continue;
      const q = i * 2.4, far = hsize(f, 130 + rnd(i + 3) * 420), x = f.x + cos(q) * far * (.25 + .75 * t), y = f.y + sin(q) * far * .56 * (.25 + .75 * t), up = hsize(f, sin(t * PI) * (150 + rnd(i + 8) * 250));
      g.fillStyle = 'rgba(20,4,34,.4)'; g.fillRect(round((x - 30) / 2) * 2, round(y / 2) * 2, 60, 8);
      sheet(g, SLAB, i % 6, 6, 64, 56, 32, 24, x, y - up, 1);
    }
    if (PEBBLE.width) for (let i = 0; i < 46; i++) {
      const born = .25 + rnd(i * 2.9) * .9, t = (a - born) / (.9 + rnd(i + 2) * .8); if (t <= 0 || t >= 1.25) continue;
      const q = i * 2.39996, far = hsize(f, 80 + rnd(i + 6) * 520), top = hsize(f, 220 + rnd(i + 11) * 260);
      const at = (u) => [f.x + cos(q) * far * u, f.y + sin(q) * far * .56 * u - sin(u * PI) * top];
      if (t < 1) {
        for (let k = 7; k >= 1; k--) { const [x, y] = at(max(0, t - k * .025)), z = max(4, 16 - k * 2); g.fillStyle = k < 3 ? '#ffe28a' : k < 5 ? '#ff8c38' : '#b0346e'; g.fillRect(round((x - z / 2) / 2) * 2, round((y - z / 2) / 2) * 2, z, z); }
        const [x, y] = at(t); sheet(g, PEBBLE, 2 + i % 4, 6, 32, 32, 16, 16, x, y, 1);
      } else { // it bursts where it lands
        const [x, y] = at(1), u = (t - 1) / .25; g.fillStyle = u < .4 ? '#fff6dc' : '#ff8c38';
        for (let k = 0; k < 10; k++) { const r = 8 + u * 30; g.fillRect(round((x + cos(k * .63) * r) / 2) * 2, round((y + sin(k * .63) * r * .56 - u * 10) / 2) * 2, u < .5 ? 6 : 4, u < .5 ? 6 : 4); }
      }
    }
  }
  function starOver(g, W) {
    const V = W.view(), now = performance.now() / 1000;
    for (const f of SHOWS) {
      const close = hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1500;
      if (f.t < 0) { // grit and stones leave the ground round the caller, faster and faster
        const k = f.t + H.wu;
        if (PEBBLE.width) for (let i = 0; i < 26; i++) { const a = k - rnd(i * 2.3) * .5; if (a < 0) continue; const x = f.x0 + cos(i * 2.4) * (16 + rnd(i) * 80), y = f.y0 + sin(i * 2.4) * (8 + rnd(i) * 44), up = a * a * 130 * (.4 + rnd(i + 5)); g.fillStyle = 'rgba(214,190,255,.7)'; g.fillRect(round(x / 2) * 2, round((y - up) / 2) * 2, 2, min(up, 30)); sheet(g, PEBBLE, i % 4, 6, 32, 32, 16, 16, x, y - up, 1); }
        continue;
      }
      if (f.t < H.hit) {
        // stones torn off the ground, falling upward toward the star
        if (PEBBLE.width) for (let i = 0; i < 80; i++) {
          const born = .15 + rnd(i * 3.1) * 1.4, a = f.t - born; if (a < 0) continue;
          const x = f.x + hsize(f, (rnd(i) - .5) * 900), y = f.y + hsize(f, (rnd(i + 40) - .5) * 440), up = hsize(f, min(230, a * a * 90 + a * 40)) * (.5 + rnd(i + 9));
          g.fillStyle = 'rgba(214,190,255,.7)'; g.fillRect(round(x / 2) * 2, round((y - up) / 2) * 2, 2, min(up, 36)); sheet(g, PEBBLE, i % 6, 6, 32, 32, 16, 16, x, y - up, 1);
        }
        const u = clamp((f.t - .1) / (H.hit - .1), 0, 1), d = 380 * (1 - u ** 1.6) * 2 * f.size, shake = u > .7 ? (round(now * 30) & 1) * 2 : 0;
        if (STAR.width) sheet(g, STAR, Math.floor(now * 14) % 6, 3, 620, 600, 196, 404, f.x + d * .62 + shake, f.y - 110 * f.size - d * .78, f.size);
        if (NAME.width && close && f.t > .3) { // the name slams onto the screen
          const a = f.t - .3, k = V.w / 1600 < .7 ? .5 : 1, z = k * (1 + 1.2 * clamp(1 - a / .14, 0, 1)), j = a < .3 ? (round(now * 30) & 1) * 4 : 0, x = V.x + V.w / 2 + j, y = V.y + V.h * .72;
          const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
          for (const n of [Math.floor(now * 12) % 2, 2]) g.drawImage(NAME, 0, n * 200, 800, 200, round((x - 800 * z) / 2) * 2, round((y - 200 * z) / 2) * 2, round(800 * z) * 2, round(200 * z) * 2);
          g.imageSmoothingEnabled = sm;
        }
      } else {
        const a = f.t - H.hit, fade = 1 - clamp((a - 2) / .8, 0, 1);
        if (HITS.width && fade > 0 && a > .08) { g.globalAlpha = fade; sheet(g, HITS, 15 + min(15, Math.floor((a - .08) / .13)), 5, 640, 460, 320, 268, f.x, f.y, f.size); g.globalAlpha = 1; }
        debris(g, f, a);
        for (const [at, dur, push] of [[.1, .55, 40], [.85, .5, 22]]) { const q = (a - at) / dur; if (q > 0 && q < 1) bend(g, f, 1 - q, 'quake', { from: max(0, q * 430 - 55), to: q * 430 + 55, push }); }
        if (close && a < .24) { // impact frames: negative, hard black and white, then burning
          const c = g.canvas, n = a < .08 ? 0 : a < .16 ? 1 : 2; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.filter = ['grayscale(1) contrast(4) invert(1)', 'grayscale(1) contrast(3)', 'grayscale(1) contrast(3.5)'][n]; const z = [1.12, 1.07, 1.03][n]; g.drawImage(c, c.width * (1 - z) / 2, c.height * (1 - z) / 2, c.width * z, c.height * z); g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = ['#efe4ff', '#b490ff', '#ff8a3c'][n]; g.fillRect(0, 0, c.width, c.height); g.restore();
        } else if (close && a < .6) { g.fillStyle = `rgba(255,244,226,${.9 * (1 - (a - .24) / .36)})`; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); }
      }
    }
  }
  function seeStars(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:zs_v' && !p.away ? p.move : null, on = !!m;
      if (on && !p.zsStar) { const f = { ...aimStar(p, W), t: p.t - m.wu, mine: p === W.player, by: p }; SHOWS.push(f); if (hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1500) { W.noise(1.2, .2, 120); W.tone(40, 1.2, 'sine', .22, 40); W.tone(90, 1.1, 'sawtooth', .05, 200); } }
      p.zsStar = on;
    }
    for (let i = SHOWS.length - 1; i >= 0; i--) {
      const f = SHOWS[i], was = f.t; f.t += dt; const close = hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1500;
      if (f.t < 0 && !(f.by.state === 'attack' && f.by.move && f.by.move.clip === 'cast:zs_v')) { SHOWS.splice(i, 1); continue; } // the call was broken off
      if (close && was < 0 && f.t >= 0) { W.noise(2.3, .26, 90); W.noise(1.8, .12, 900); W.tone(520, 2.2, 'sawtooth', .06, -440); W.tone(34, 2.2, 'sine', .28, 14); W.shake(8); }
      if (close && f.t > 0 && f.t < H.hit) W.shake(2 + round(8 * (f.t / H.hit) ** 2));
      if (close && was < H.hit && f.t >= H.hit) { W.noise(2, .42, 70); W.noise(.8, .3, 500); W.noise(.3, .26, 3800); W.tone(26, 2, 'sine', .4, -8); W.tone(70, .9, 'sawtooth', .12, -45); W.tone(1600, .3, 'square', .04, -1300); W.shake(40); if (f.mine) W.freeze(.22); }
      if (close && was < H.hit + .5 && f.t >= H.hit + .5) { W.noise(1.6, .3, 160); W.tone(40, 1.4, 'sine', .28, -16); W.shake(24); }
      if (close && was < H.hit + .9 && f.t >= H.hit + .9) { W.noise(1.4, .2, 1100); W.noise(1.4, .2, 90); W.shake(16); }
      if (close && f.t > H.hit && f.t < H.hit + 1.8) W.shake(10 - round(4 * (f.t - H.hit)));
      if (f.t > H.life) SHOWS.splice(i, 1);
    }
  }
  // the camera draws back over the whole island while the star is in the sky
  let wide = 1;
  function zoom(Z, W) {
    const p = W.player, casting = p.state === 'attack' && p.move && p.move.clip === 'cast:zs_v', big = casting || SHOWS.some((f) => hypot(f.x0 - p.x, f.y0 - p.y) < 1500 && f.t < H.hit + 2.6);
    wide += max(-.04, min(.05, (big ? H.view : 1) - wide)); Z.v = max(Z.v, round(wide * 32) / 32);
  }

  // The two passives. Gravity's prey: whoever your gravity has hold of takes more. Rooted: stand your ground and you are harder to hurt and to shove
  const PASSIVE = { prey: 1.12, held: ['zs_star', 'zs_sink', 'zs_sky', 'zs_tug', 'zs_flat', 'zs_lift', 'zs_shoved', 'zs_drawn', 'zs_pinned', 'zs_heavy', 'zs_blasted'], after: .5, take: .9, poise: .7, push: .7 };
  const rooted = (p) => (p.zsStill || 0) >= PASSIVE.after;
  function deal(t, m) {
    if (m.zx || m.zw || m.zu || m.zv || !t.marks || !PASSIVE.held.some((k) => t.marks[k])) return 1; // Jigoku Tabi's own beats do not feed on themselves
    t.zsPrey = performance.now(); return PASSIVE.prey;
  }
  const hurt = (e, dmg, poise, p) => (rooted(p) ? { dmg: dmg * PASSIVE.take, poise: poise * PASSIVE.poise } : undefined);
  const stat = (k, p) => (k === 'push' && rooted(p) ? PASSIVE.push : 1);
  // how long each gravity pirate has not moved (friends too: it is seen on them)
  function root(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const still = p.fruit === 'zushi' && !p.away && !['dodge', 'dead', 'hurt', 'stagger'].includes(p.state) && hypot(p.x - (p.zsX ?? p.x), p.y - (p.zsY ?? p.y)) < 12 * dt;
      p.zsStill = still ? (p.zsStill || 0) + dt : 0; p.zsX = p.x; p.zsY = p.y;
    }
  }
  // rooted: a ring of weight closes on the feet, then grains of dust are held down round them
  function anchor(g, p) {
    const t = p.zsStill - PASSIVE.after, beat = round(t * 10);
    if (t < .3) ring(g, p.x, p.y, 40 - 76 * t, 18 - 34 * t, t < .15 ? C.violet : C.pale, { w: 2, h: 1 });
    ring(g, p.x, p.y, 17, 8, C.deep, { dash: 2, turn: t * .8, w: 2, h: 1 }); ring(g, p.x, p.y, 17, 8, C.violet, { dash: 5, turn: t * .8 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + .4, u = (t * .9 + rnd(i)) % 1, x = p.x + cos(a) * 19, y = p.y + sin(a) * 9 - 16 * (1 - u * u); B(g, x, y, 1, u > .5 && (beat + i) % 2 ? 2 : 1, u > .7 ? C.pale : C.violet); }
  }
  // the bonus seen: two violet arrowheads driven down onto them
  function prey(g, e, now) {
    const u = (now - e.zsPrey) / 360; if (u >= 1) return;
    for (let n = 0; n < 2; n++) { const y = e.y - 84 + 14 * min(1, u * 2.5) + n * 10; for (let i = -6; i <= 6; i++) { const x = e.x + i * 2 - 1, v = y - abs(i) * 2; B(g, x, v + 4, 1, 1, C.deep); B(g, x, v + 2, 1, 1, C.violet); B(g, x, v, 1, 1, abs(i) < 3 ? C.white : C.pale); } }
  }

  function hit(t, m, ang, dmg, W) {
    if (m.zv) {
      if (t.def && (t.def.figure || t.def.king)) return; // the Admiral and a Sea King only take the weight
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zv === 1) return { k: 'zs_star', time: m.left, v: m.left, ...more };
      return { k: 'zs_blasted', time: M9.down, v: round(120 * (t.def && t.def.weak ? 1 : .4)) * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...more };
    }
    if (m.zu) {
      if (m.zu !== 1 || (t.def && (t.def.figure || t.def.king))) return; // nothing lifts the Admiral or a Sea King
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn;
      return { k: 'zs_sky', time: m.left, v: m.left, ...(burn ? { burn } : {}) };
    }
    if (m.zw) {
      if (m.zw !== 1 || (t.def && (t.def.figure || t.def.king))) return; // nothing drags the Admiral or a Sea King: they only take the weight
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, px = round(clamp(hypot(t.x - m.cx, t.y - m.cy) - N.near, 0, N.drag) * (t.def && t.def.weak ? 1 : .5)), a = round(((Math.atan2(m.cy - t.y, m.cx - t.x) + PI * 2) % (PI * 2)) * 100) / 100;
      return { k: 'zs_sink', time: m.left, v: px * 100 + a, ...(burn ? { burn } : {}) };
    }
    if (m.zc) {
      if (t.def && (t.def.figure || t.def.king)) return; // the Admiral only takes the blow
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, px = round(M9.push * (t.def && t.def.weak ? 1 : .4));
      return { k: 'zs_blasted', time: M9.down, v: px * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...(burn ? { burn } : {}) };
    }
    if (m.zx) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zx === 2 || (t.def && (t.def.figure || t.def.king))) return { k: 'zs_heavy', time: X.slow, v: X.slow, ...more }; // nothing pins the Admiral: it only slows
      return { k: 'zs_pinned', time: X.pin, v: X.pin, ...more };
    }
    if (m.zb) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, a = round((ang + PI * 2) % (PI * 2) * 100) / 100;
      const half = t.def && t.def.weak ? 1 : .5, d = hypot(t.x - W.player.x, t.y - W.player.y), px = round((m.zb === 'pull' ? clamp(d - Z.near, 0, Z.drag) : Z.shove) * half);
      return { k: m.zb === 'pull' ? 'zs_drawn' : 'zs_shoved', time: burn ? CFG.burning : Z.after, v: px * 100 + a, ...(burn ? { burn } : {}) };
    }
    if (!m.zs) return;
    // a status replaces the burn of a lit back (Lunarians): keep it, and let the mark last as long as the fire
    const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, time = burn ? CFG.burning : CFG.thud;
    // v = how long the mark lasts; for the sideways hit its sign is the way the body tips
    if (m.zs === 5 && !(t.def && (t.def.figure || t.def.king))) { const d = burn ? CFG.burning : CFG.lift; return { k: 'zs_lift', time: d, v: d, ...(burn ? { burn } : {}) }; } // nothing lifts the Admiral or a Sea King: they only take the weight
    if (m.zs === 3) { // v = burning x 100000 + pixels to drag x 100 + the angle the blow went (0 to 2 pi)
      const d = hypot(t.x - W.player.x, t.y - W.player.y), pull = round(clamp(d - CFG.near, 0, CFG.tug) * (t.def && t.def.weak ? 1 : .5)), a = (ang + PI * 2) % (PI * 2);
      return { k: 'zs_tug', time, v: (burn ? 100000 : 0) + pull * 100 + round(a * 100) / 100, ...(burn ? { burn } : {}) };
    }
    if (m.zs === 4) { const t = burn ? CFG.burning : CFG.flat; return { k: 'zs_flat', time: t, v: t, ...(burn ? { burn } : {}) }; }
    return m.zs === 2 ? { k: 'zs_tip', time, v: cos(ang) < 0 ? -time : time, ...(burn ? { burn } : {}) } : { k: 'zs_thud', time, v: time, ...(burn ? { burn } : {}) };
  }

  // ================= how an enemy takes the weight =================
  // five drawings: it is driven down and wide, stays there for a moment, comes back up a little too far, stands
  const SAG = [[0, 1.3, .68], [.1, 1.42, .56], [.24, 1.2, .78], [.31, .93, 1.1], [.37, 1, 1]];
  const since = (e, mark) => abs(mark.v) * (e.def.weak ? 1 : .55) - mark.t;
  function shape(e, now, mark) {
    const t = since(e, mark); let q = SAG[0]; for (const s of SAG) if (t >= s[0]) q = s; const k = e.def.weak ? 1 : .55; // the strong ones hold up better
    return t < 0 || q[1] === 1 ? null : { sx: 1 + (q[1] - 1) * k, sy: 1 + (q[2] - 1) * k };
  }

  // the second hit: they tip over backwards, hang there, swing back. [moment, lean, stretch]
  const TIP = [[0, .28, 1.12], [.1, .5, 1.18], [.24, .3, 1.06], [.31, -.1, 1], [.37, 0, 1]];
  function tip(e, now, mark) {
    const t = since(e, mark); let q = TIP[0]; for (const s of TIP) if (t >= s[0]) q = s; const k = e.def.weak ? 1 : .55;
    return t < 0 || !q[1] ? null : { rot: q[1] * k * (mark.v < 0 ? -1 : 1), sx: 1 + (q[2] - 1) * k };
  }

  // the third hit: dragged by the middle of the body, head and feet lag behind
  const tugOf = (v) => ({ time: v >= 100000 ? CFG.burning : CFG.thud, pull: Math.floor((v % 100000) / 100), a: v % 100 });
  // only the machine that runs the enemies moves them
  function drag3(W, e, dt, mark) {
    const q = tugOf(mark.v), left = q.pull - (mark.gone || 0); if (left <= 0 || !W.movable(e)) return;
    const step = min(left, q.pull / CFG.drag * dt), x = e.x - cos(q.a) * step, y = e.y - sin(q.a) * step; mark.gone = (mark.gone || 0) + step;
    if (W.walkable(x, y) && W.clear(e.x, e.y, x, y) && !W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + (e.r || 6))) { e.x = x; e.y = y; }
  }
  const YANK = [[0, -.22, 1.2], [.08, -.46, 1.3], [.2, -.24, 1.1], [.3, .1, 1], [.37, 0, 1]];
  function yank(e, now, mark) {
    const m = tugOf(mark.v), t = m.time * (e.def.weak ? 1 : .55) - mark.t; let q = YANK[0]; for (const s of YANK) if (t >= s[0]) q = s; const k = e.def.weak ? 1 : .55;
    return t < 0 || !q[1] ? null : { rot: q[1] * k * (cos(m.a) < 0 ? -1 : 1), sx: 1 + (q[2] - 1) * k };
  }

  // the last hit: flat on the ground, held there by the weight, then they spring back up
  const FLAT = [[0, 1.5, .5], [.08, 1.75, .34], [.4, 1.6, .42], [.5, 1.3, .72], [.57, .9, 1.12], [.63, 1, 1]];
  function flat(e, now, mark) {
    const t = since(e, mark); let q = FLAT[0]; for (const s of FLAT) if (t >= s[0]) q = s; const k = e.def.weak ? 1 : .5;
    return t < 0 || q[1] === 1 ? null : { sx: 1 + (q[1] - 1) * k, sy: 1 + (q[2] - 1) * k };
  }

  // Gravity Lift: up fast, hangs and turns slowly, falls, lands hard. The moments are shares of the whole time, so the strong (shorter) go through all of it too
  const liftAt = (e, mark) => { const dur = mark.v * (e.def.weak ? 1 : .55), t = dur - mark.t; return { t, u: clamp(t / dur, 0, 1), H: e.def.weak ? 30 : 18 }; };
  const height = (q) => (q.u < .18 ? q.H * (1 - (1 - q.u / .18) ** 2) : q.u < .74 ? q.H + sin(q.t * 7) * 2 : q.u < .84 ? q.H * (1 - ((q.u - .74) / .1) ** 2) : 0);
  function floating(e, now, mark) {
    const q = liftAt(e, mark), lift = round(height(q) / 2) * 2; // even steps: the body stays on the big pixels
    if (q.u < .84) return { lift }; // no turning or stretching in the air: a turned body loses its sharp pixels
    return q.u < .92 ? { sx: 1.45, sy: .58 } : q.u < .97 ? { sx: 1.18, sy: .84 } : null;
  }
  // stones that lost their weight with them, lines that point the way (thick end leading: up, then down), and the dust of the landing
  function aloft(g, e, now, mark) {
    const q = liftAt(e, mark), h = height(q);
    paint(g, (P) => {
      if (q.u < .84) {
        for (let i = 0; i < 6; i++) { const a = i * 1.047 + q.t * 1.2, x = e.x + cos(a) * 17, y = e.y + sin(a) * 7; if (sin(a) < -.2) continue; pebble(P, x, y - h * (.5 + .7 * rnd(i)), i % 3 === 0 ? 2 : 1); }
        const up = q.u < .74;
        if (h > 8) for (let i = -1; i <= 1; i++) { const X = e.x + i * 9, top = e.y - h + 5 + abs(i) * 3, n = max(0, (e.y - 2 - top) / 2); for (let j = 0; j < n; j++) { const v = j / n, c = up ? (v < .25 ? C.white : v < .6 ? C.violet : C.deep) : (v > .75 ? C.white : v > .4 ? C.violet : C.deep); if (i && j % 3 === 2) continue; B(P, X, top + j * 2, 1, 1, c); } }
      } else {
        const k = (q.u - .84) / .16, r = 10 + 20 * k, s = k < .4 ? 3 : k < .75 ? 2 : 1;
        for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, X = e.x + cos(a) * r, Y = e.y + sin(a) * r * .45; if (sin(a) < -.3) continue; B(P, X - s, Y - s + 2, s, s, C.dustD); B(P, X - s, Y - s, s, max(1, s - 1), C.dust); }
      }
    });
  }

  // ================= drawing: big pixels (2x2), on even places =================
  // (Nick) what the fruit makes is edged in a darker shade of its own colour, never in black: black is for bodies
  const C = { deep: '#3b2a72', violet: '#7a5ac8', pale: '#c9b8f4', white: '#f4f0ff', rock: '#9a8468', rockD: '#5c4a3a', rockL: '#c4ae8c', dust: '#d8c8a8', dustD: '#a8946c' };
  const B = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(round(x / 2) * 2, round(y / 2) * 2, w * 2, h * 2); };
  // a pebble of one to three big pixels, edged in the darker shade of its own stone (things of the world have no black edge)
  function pebble(g, x, y, s) {
    if (s <= 1) { B(g, x, y, 1, 1, C.rockD); return; }
    B(g, x - 2, y, s + 2, s, C.rockD); B(g, x, y - 2, s, s + 2, C.rockD); B(g, x, y, s, s, C.rock); B(g, x, y, 1, 1, C.rockL);
  }
  // where the blow comes down, on the ground
  const spot = (q) => { const d = q.d; return [q.x + cos(q.face) * d, q.y + sin(q.face) * d * .8]; };

  // --- the marks a blow leaves: a dent that sinks, cracks, dust squeezed out flat, stones that drop hard ---
  const LAND = []; const LIFE = .9;
  function dent(g, L) {
    const k = L.t / LIFE, grow = min(1, L.t / .07), rx = 22 * grow, ry = 10 * grow; if (k > .8 && (round(L.t * 30) & 1)) return; // it blinks out, big pixels do not fade
    for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; B(g, L.x + cos(a) * rx, L.y + sin(a) * ry, 1, 1, sin(a) < 0 ? C.rockD : C.dustD); } // the far edge is in shadow, the near one catches light: a hollow
    for (let j = 0; j < 6; j++) { const a = j * 1.05 + L.sd, l = (.9 + rnd(j + L.sd) * .6); for (let s = 3; s <= 8; s++) { const u = s / 8 * l * grow, w = (rnd(j * 9 + s) - .5) * 4; B(g, L.x + cos(a) * 24 * u + w, L.y + sin(a) * 12 * u, 1, 1, C.rockD); } }
  }
  function burst(g, L) {
    // dust: pressed outward along the ground, never upward
    if (L.t < .34) { const k = L.t / .34, r = 16 + 18 * (1 - (1 - k) * (1 - k)); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + L.sd, s = k < .4 ? 3 : k < .75 ? 2 : 1, x = L.x + cos(a) * r, y = L.y + sin(a) * r * .45; B(g, x - s, y - s + 2, s, s, C.dustD); B(g, x - s, y - s, s, max(1, s - 1), C.dust); } }
    // stones: they barely leave the ground and are slammed back
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1 + L.sd, out = 10 + 18 * rnd(i + L.sd), up = 8 + 8 * rnd(i + 3), dur = .2 + .08 * rnd(i + 7), u = min(1, L.t / dur); if (L.t > .6 && (round(L.t * 30 + i) & 1)) continue;
      const x = L.x + cos(a) * (8 + (out - 8 + 6) * u), y = L.y + sin(a) * (4 + out * .4 * u) - (u < .4 ? sin(u / .4 * PI / 2) * up : up * (1 - ((u - .4) / .6) ** 2)); pebble(g, x, y, i % 3 === 0 ? 2 : 1);
    }
  }
  // --- while the blow is on its way: stones lift from the ground (weight is taken away), then everything is pulled down (weight is given back) ---
  function gather(g, q) {
    const k = clamp(q.u / .75, 0, 1);
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + .5, x = q.x + cos(a) * (18 - 5 * k), y0 = q.y + sin(a) * 7, h = clamp((k - i * .06) / .7, 0, 1) * (14 + 10 * rnd(i)); if (k < i * .06) continue;
      pebble(g, x, y0 - h, i % 3 === 0 ? 2 : 1); if (h > 6) { B(g, x, y0 - h + 8, 1, 1, C.pale); B(g, x, y0 - h + 12, 1, 1, C.violet); } // the short trail under a rising stone
    }
  }
  // lines that fall: thick at the leading end, thin behind. That is the direction of the force
  function fall(g, q) {
    const k = clamp((q.u - .72) / .5, 0, 1), [x, y] = spot(q); if (q.u < .72 || q.u > 1.9) return;
    for (let i = 0; i < 5; i++) {
      const X = x + (i - 2) * 9 + (i & 1 ? 2 : 0), top = y - 62 + abs(i - 2) * 6, head = top + (y - 4 - top) * min(1, k * 1.25 - abs(i - 2) * .06), tail = max(top, head - 30 * (1 - max(0, q.u - 1.45) * 2.2)); if (head <= top + 2 || tail >= head - 2) continue;
      B(g, X, tail, 1, max(1, round((head - tail) / 4)), C.deep); B(g, X, tail + (head - tail) * .45, 1, max(1, round((head - tail) / 4)), C.violet); B(g, X - 2, head - 6, 2, 3, C.violet); B(g, X, head - 4, 1, 2, C.white);
    }
  }
  // the path of the hand: a thick curve from high above the head down into the ground in front, in four drawings
  // the path of the hand, in four drawings: [from, to] of the curve · thick and white at the leading end, edged in deep violet
  function ribbon(g, q, at) {
    const st = q.u < .8 ? -1 : q.u < .92 ? 0 : q.u < 1.2 ? 1 : q.u < 1.5 ? 2 : q.u < 1.8 ? 3 : -1; if (st < 0) return;
    const [from, to] = [[0, .5], [0, 1], [.35, 1], [.75, 1]][st];
    for (const edge of [true, false]) for (let i = 0; i <= 18; i++) { const u = from + (to - from) * i / 18, v = i / 18, [x, y] = at(u), w = st === 3 ? 1 : v < .35 ? 1 : v < .7 ? 2 : 3; if (edge) B(g, x - w, y - w, w + 1, w + 1, C.deep); else B(g, x - w + 2, y - w + 2, max(1, w - 1), max(1, w - 1), v > .7 ? C.white : v > .4 ? C.pale : C.violet); }
  }
  // first hit: from high above the head down into the ground in front
  function arc(g, q) {
    const fx = cos(q.face), fy = sin(q.face), side = abs(fx) > .45 ? (fx > 0 ? 1 : -1) : 1;
    ribbon(g, q, (u) => { const a = -PI * .62 + u * PI * .86, reach = cos(a) * q.d, high = sin(a) * 26; return abs(fx) > .45 ? [q.x + fx * reach, q.y - 26 + high + fy * reach * .6] : [q.x + side * (6 + cos(a) * 10), q.y - 26 + high + fy * reach * .55]; });
  }
  // second hit: flat, from behind, round the side you see, to the front
  function sweep(g, q) {
    const s = cos(q.face) < -.1 ? -1 : 1;
    ribbon(g, q, (u) => { const a = q.face + s * (2.5 - 2.9 * u); return [q.x + cos(a) * q.d * 1.1, q.y - 22 + sin(a) * q.d * .5]; });
  }

  // --- the second hit: "down" is where you swing. Stones are dragged back with the arm, then everything slides forward ---
  // a point so far along the way you face and so far across it, on the ground
  const way = (x, y, a, along, across = 0) => [x + cos(a) * along - sin(a) * across, y + (sin(a) * along + cos(a) * across) * .6];
  function drag(g, q) {
    const k = clamp(q.u / .75, 0, 1);
    for (let i = 0; i < 6; i++) {
      const across = (i - 2.5) * 6, along = 16 - 34 * clamp((k - i * .05) / .7, 0, 1) - rnd(i) * 6, [x, y] = way(q.x, q.y, q.face, along, across); if (k < i * .05) continue;
      pebble(g, x, y, i % 3 === 0 ? 2 : 1); for (let j = 1; j < 3; j++) { const [X, Y] = way(q.x, q.y, q.face, along + 5 * j, across); B(g, X, Y, 1, 1, j === 1 ? C.pale : C.violet); } // the trail shows where it came from
    }
  }
  // lines that fly: thick at the leading end, thin behind
  function rush(g, q) {
    const k = clamp((q.u - .82) / .45, 0, 1); if (q.u < .82 || q.u > 1.9) return;
    for (let i = 0; i < 3; i++) {
      const across = (i - 1) * 10, head = -10 + (q.d + 28) * min(1, k * 1.25 - abs(i - 1) * .08), tail = max(-18, head - 30 * (1 - max(0, q.u - 1.45) * 2.2)); if (tail >= head - 4) continue;
      for (let a = tail; a <= head; a += 2) { const v = (a - tail) / (head - tail), [x, y] = way(q.x, q.y, q.face, a, across); B(g, x, y - [40, 10, 30][i], 1, 1, v > .9 ? C.white : v > .45 ? C.violet : C.deep); }
    }
  }
  function furrows(g, L) {
    const k = L.t / LIFE, grow = min(1, L.t / .12); if (k > .8 && (round(L.t * 30) & 1)) return;
    for (let i = 0; i < 2; i++) { const across = i ? 7 : -5, len = (24 + 10 * rnd(i + L.sd)) * grow; for (let j = 0; j * 2 < len; j++) { if (j < 5 && (j & 1)) continue; const [x, y] = way(L.x, L.y, L.a, j * 2 - 8 + i * 4 - (L.n === 3 ? 8 : 0), across); B(g, x, y, 1, 1, C.rockD); } }
  }
  function slide(g, L) {
    for (let i = 0; i < 6; i++) { // stones skid along the ground the same way, and stop
      const u = min(1, L.t / (.3 + .12 * rnd(i + 2))), along = -8 + (30 + 22 * rnd(i + L.sd)) * (1 - (1 - u) * (1 - u)), [x, y] = way(L.x, L.y, L.a, along, (rnd(i + 5) - .5) * 30); if (L.t > .6 && (round(L.t * 30 + i) & 1)) continue;
      pebble(g, x, y, i % 3 === 0 ? 2 : 1);
    }
    if (L.t < .34) { const k = L.t / .34, s = k < .4 ? 3 : k < .75 ? 2 : 1; for (let i = 0; i < 8; i++) { const [x, y] = way(L.x, L.y, L.a, 4 + 30 * k - rnd(i) * 16, (i - 3.5) * 5); B(g, x - s, y - s + 2, s, s, C.dustD); B(g, x - s, y - s, s, max(1, s - 1), C.dust); } }
  }

  // --- the third hit: everything runs toward you ---
  // loose things ahead of you start to creep in while the arm goes back
  function lure(g, q) {
    const k = clamp(q.u / .75, 0, 1);
    for (let i = 0; i < 6; i++) {
      if (k < i * .05) continue; const along = 52 + rnd(i) * 8 - 18 * clamp((k - i * .05) / .7, 0, 1), [x, y] = way(q.x, q.y, q.face, along, (i - 2.5) * 6);
      pebble(g, x, y, i % 3 === 0 ? 2 : 1); for (let j = 1; j < 3; j++) { const [X, Y] = way(q.x, q.y, q.face, along + 5 * j, (i - 2.5) * 6); B(g, X, Y, 1, 1, j === 1 ? C.pale : C.violet); }
    }
  }
  // arrows of force: the point leads, and it comes to you
  function inward(g, q) {
    if (q.u < 1.05 || q.u > 2.1) return;
    for (let i = 0; i < 3; i++) {
      const k = clamp((q.u - 1.05 - abs(i - 1) * .06) / .6, 0, 1), head = 60 - 52 * k, tail = head + 26 * (1 - max(0, q.u - 1.6) * 2), across = (i - 1) * 11, high = [34, 20, 6][i];
      for (let a = head; a <= tail; a += 2) { const v = (tail - a) / max(1, tail - head), [x, y] = way(q.x, q.y, q.face, a, across); B(g, x, y - high, 1, 1, v > .9 ? C.white : v > .45 ? C.violet : C.deep); }
      for (const s of [-1, 1]) for (let j = 1; j < 3; j++) { const [x, y] = way(q.x, q.y, q.face, head + j * 3, across); B(g, x, y - high + s * j * 2, 1, 1, C.pale); } // the point of the arrow
    }
  }
  // out to take hold, then back
  function hook(g, q) { ribbon(g, q, (u) => [q.x + cos(q.face) * (6 + u * q.d * 1.15), q.y - 24 + sin(q.face) * u * q.d * .7]); }
  function reel(g, L) {
    for (let i = 0; i < 6; i++) {
      const u = min(1, L.t / (.24 + .1 * rnd(i + 2))), along = 44 + 14 * rnd(i + L.sd) - (30 + 14 * rnd(i + 1)) * u * u, [x, y] = way(L.x, L.y, L.a, along - 26, (rnd(i + 5) - .5) * 28); if (L.t > .6 && (round(L.t * 30 + i) & 1)) continue;
      pebble(g, x, y, i % 3 === 0 ? 2 : 1);
    }
    if (L.t > .08 && L.t < .42) { const k = (L.t - .08) / .34, s = k < .4 ? 3 : k < .75 ? 2 : 1; for (let i = 0; i < 6; i++) { const [x, y] = way(L.x, L.y, L.a, 16 - 30 * k + rnd(i + L.sd) * 30 - 10, (i % 2 ? 1 : -1) * (6 + 3 * i)); B(g, x - s, y - s + 2, s, s, C.dustD); B(g, x - s, y - s, s, max(1, s - 1), C.dust); } }
  }

  // --- the last hit: a whole ring of ground. It is the big one, and it happens in front, so the pirate stays clear ---
  const RX = 42, RY = 22;
  // while the arms go up: the edge of the ring shows on the ground, and stones rise high all along it
  function raise(g, q) {
    const k = clamp(q.u / .8, 0, 1), [x, y] = spot(q);
    for (let i = 0; i < 36; i++) { if (i / 36 > k * 1.4) continue; const a = i / 36 * PI * 2 + k; if (i % 3 !== 2) B(g, x + cos(a) * RX, y + sin(a) * RY, 1, 1, i % 3 ? C.violet : C.pale); }
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * PI * 2 + .3, u = clamp((k - rnd(i) * .3) / .7, 0, 1), h = u * (22 + 30 * rnd(i + 4)); if (!u) continue; const X = x + cos(a) * (RX - 4), Y = y + sin(a) * (RY - 2);
      pebble(g, X, Y - h, i % 4 === 0 ? 3 : i % 2 ? 2 : 1); for (let j = 8; j < min(h, 24); j += 4) B(g, X, Y - h + j, 1, 1, j < 14 ? C.pale : C.violet);
    }
  }
  // the weight arrives: a whole ceiling of lines comes down at once
  function column(g, q) {
    if (q.u < .8 || q.u > 2) return; const k = clamp((q.u - .8) / .25, 0, 1), gone = max(0, q.u - 1.4) * 1.7, [x, y] = spot(q);
    for (let i = 0; i < 11; i++) {
      const a = (i - 5) / 5, X = x + a * (RX - 2), floor = y + (i & 1 ? -1 : 1) * RY * .7 * cos(a * PI / 2), top = floor - 96 + 14 * rnd(i), head = top + (floor - top) * clamp(k * 1.3 - rnd(i + 2) * .3, 0, 1), tail = top + (head - top) * min(1, gone); if (head - tail < 8) continue;
      const w = i % 3 === 0 ? 2 : 1, n = (head - tail) / 2;
      B(g, X, tail, 1, round(n * .45), C.deep); B(g, X, tail + (head - tail) * .42, w, round(n * .4), C.violet); B(g, X - 2, head - 14, w + 2, 2, C.violet); B(g, X, head - 14, w, 4, C.pale); B(g, X, head - 8, 1, 4, C.white);
    }
  }
  // the ground gives way: two steps down, long cracks
  function crater(g, L) {
    if (L.t > L.life * .8 && (round(L.t * 30) & 1)) return; const grow = min(1, L.t / .1);
    for (const [rx, ry] of [[RX, RY], [RX * .62, RY * .62]]) for (let i = 0; i < rx * 2; i++) { const a = i / (rx * 2) * PI * 2, X = L.x + cos(a) * rx * grow, Y = L.y + sin(a) * ry * grow, back = sin(a) < 0; B(g, X, Y, 1, back ? 2 : 1, back ? C.rockD : C.dust); if (back) B(g, X, Y - 2, 1, 1, C.dustD); }
    for (let j = 0; j < 6; j++) { const a = j * 1.05 + L.sd, l = .9 + rnd(j + L.sd) * .55; let lx = L.x + cos(a) * 8, ly = L.y + sin(a) * 4; for (let s = 1; s <= 7; s++) { const u = s / 7 * l * grow, X = L.x + cos(a) * (8 + 46 * u) + (rnd(j * 9 + s) - .5) * 8, Y = L.y + sin(a) * (4 + 24 * u) + (rnd(j * 5 + s) - .5) * 4; for (let k = 0; k < 4; k++) B(g, lx + (X - lx) * k / 4, ly + (Y - ly) * k / 4, s < 4 ? 2 : 1, 1, C.rockD); lx = X; ly = Y; } }
  }
  function rubble(g, L) {
    // slabs tipped up at the rim, standing for a moment
    const up = L.t < .08 ? L.t / .08 : L.t < .5 ? 1 : max(0, 1 - (L.t - .5) / .2);
    if (up > 0) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + L.sd, X = L.x + cos(a) * (RX + 3), Y = L.y + sin(a) * (RY + 2), h = round((3 + 4 * rnd(i + 1)) * up), w = 2 + (i % 3); B(g, X - w, Y - h * 2, w, h, C.rockD); B(g, X - w + 2, Y - h * 2 + 2, max(1, w - 1), max(1, h - 1), C.rock); B(g, X - w + 2, Y - h * 2, max(1, w - 1), 1, C.rockL); }
    // a ring of dust rolls outward along the ground
    if (L.t < .5) { const k = L.t / .5, e = 1 - (1 - k) * (1 - k); for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2 + L.sd, s = k < .35 ? 4 : k < .65 ? 3 : k < .85 ? 2 : 1, X = L.x + cos(a) * (RX * .7 + 30 * e), Y = L.y + sin(a) * (RY * .7 + 15 * e); B(g, X - s, Y - s + 2, s, s, C.dustD); B(g, X - s, Y - s, s, max(1, s - 1), C.dust); } }
  }
  function quake(g, L) {
    // the stones that were up there come down all at once
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + .3, u = min(1, L.t / (.1 + .08 * rnd(i))), h = (22 + 30 * rnd(i + 4)) * (1 - u * u), r = 1 + max(0, L.t - .18) * .3 * (L.t < .5 ? 1 : 0); if (L.t > L.life * .7 && (round(L.t * 30 + i) & 1)) continue; pebble(g, L.x + cos(a) * (RX - 4) * r, L.y + sin(a) * (RY - 2) * r - h, i % 4 === 0 ? 3 : i % 2 ? 2 : 1); }
  }

  // --- Gravity Lift: the ground in front loses its weight and everything on it goes up ---
  // while the arm goes down and back: stones tremble where they lie, dust is drawn in toward the spot
  function tremble(g, q) {
    const k = clamp(q.u / .8, 0, 1), [x, y] = spot(q);
    for (let i = 0; i < 36; i++) { if (i / 36 > k * 1.4) continue; const a = i / 36 * PI * 2 - k; if (i % 3 !== 2) B(g, x + cos(a) * 34, y + sin(a) * 17, 1, 1, i % 3 ? C.violet : C.pale); }
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + .3, r = 30 - 8 * k; pebble(g, x + cos(a) * r, y + sin(a) * r * .5 - (round(q.u * 24 + i) & 1 ? 2 : 0), i % 4 === 0 ? 2 : 1); }
  }
  // the path of the hand: from low behind, under, and up over the head
  function rise(g, q) {
    const fx = cos(q.face), fy = sin(q.face), side = abs(fx) > .45 ? (fx > 0 ? 1 : -1) : 1;
    ribbon(g, q, (u) => { const a = PI * .72 - u * PI * 1.2, reach = max(0, cos(a)) * q.d, high = sin(a) * 26; return abs(fx) > .45 ? [q.x + fx * reach + side * min(0, cos(a)) * 20, q.y - 24 + high + fy * reach * .6] : [q.x + side * (6 + cos(a) * 12), q.y - 24 + high + fy * reach * .55]; });
  }
  // a wall of lines shooting up out of the ground, thick at the top
  function geyser(g, q) {
    if (q.u < 1 || q.u > 2) return; const k = clamp((q.u - 1) / .3, 0, 1), gone = clamp((q.u - 1.35) / .6, 0, 1), [x, y] = spot(q);
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) / 3, X = x + a * 34, floor = y + (i & 1 ? -1 : 1) * 12 * cos(a * PI / 2), top = floor - 84 + 26 * rnd(i), head = floor + (top - floor) * clamp(k * 1.4 - rnd(i + 2) * .4, 0, 1), tail = floor + (head - floor) * gone; if (tail - head < 8) continue;
      const w = i % 3 === 0 ? 2 : 1, n = (tail - head) / 2;
      B(g, X - 2, head + 2, w + 2, 2, C.violet); B(g, X, head, w, 1, C.white); B(g, X, head + 2, w, 3, C.pale); B(g, X, head + 8, w, round(n * .35), C.violet); B(g, X, head + (tail - head) * .55, 1, round(n * .4), C.deep);
    }
  }
  function hollow(g, L) {
    if (L.t > L.life * .8 && (round(L.t * 30) & 1)) return; const grow = min(1, L.t / .1);
    for (let i = 0; i < 64; i++) { const a = i / 64 * PI * 2, X = L.x + cos(a) * 34 * grow, Y = L.y + sin(a) * 17 * grow; B(g, X, Y, 1, 1, sin(a) < 0 ? C.rockD : C.dustD); }
    for (let j = 0; j < 5; j++) { const a = j * 1.26 + L.sd; for (let s = 3; s <= 9; s++) { const u = s / 9 * grow, w = (rnd(j * 9 + s) - .5) * 5; B(g, L.x + cos(a) * 36 * u + w, L.y + sin(a) * 18 * u, 1, 1, C.rockD); } }
  }
  // stones and slabs torn out of the ground: up fast, hang, turn over, drop all together
  function updraft(g, L) {
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * PI * 2 + .3, r = .45 + .6 * rnd(i), H = 26 + 44 * rnd(i + 4), up = min(1, L.t / (.22 + .1 * rnd(i))), down = clamp((L.t - .8 - .08 * rnd(i + 2)) / .2, 0, 1), h = H * (1 - (1 - up) ** 2) * (1 - down * down) + (down ? 0 : sin(L.t * 6 + i) * 2);
      if (L.t > L.life * .85 && (round(L.t * 30 + i) & 1)) continue; const X = L.x + cos(a) * 34 * r, Y = L.y + sin(a) * 17 * r; pebble(g, X, Y - h, i % 5 === 0 ? 3 : i % 2 ? 2 : 1);
      if (up < 1) for (let j = 6; j < min(h, 22); j += 4) B(g, X, Y - h + j, 1, 1, j < 14 ? C.pale : C.violet);
    }
    if (L.t < .3 || (L.t > 1 && L.t < 1.3)) { const k = L.t < .3 ? L.t / .3 : (L.t - 1) / .3, s = k < .4 ? 3 : k < .75 ? 2 : 1; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + L.sd, X = L.x + cos(a) * (22 + 22 * k), Y = L.y + sin(a) * (11 + 11 * k); B(g, X - s, Y - s + 2, s, s, C.dustD); B(g, X - s, Y - s, s, max(1, s - 1), C.dust); } }
  }

  // --- Z, Gravity Blade: a blade of weight as tall as a man, along a line ---
  // while it is being made: arrows on the ground say which way it will throw, stones along the line let go, and the weight gathers at the weapon
  function aim(g, q, pull) {
    const k = clamp(q.u / .85, 0, 1), dir = pull ? -1 : 1;
    for (let i = 0; i < 6; i++) {
      if (i / 6 > k * 1.3) continue; const along = 34 + i * 25 + dir * ((q.u * 40) % 12);
      for (let j = -3; j <= 3; j++) { const [x, y] = way(q.x, q.y, q.face, along - dir * abs(j) * 3, j * 4); B(g, x, y, 1, 1, abs(j) < 2 ? C.pale : C.violet); }
    }
    for (let i = 0; i < 12; i++) {
      const u = clamp((k - rnd(i) * .4) / .6, 0, 1); if (!u) continue; const [x, y] = way(q.x, q.y, q.face, 30 + i * 12 + dir * q.u * 8, (i % 2 ? 1 : -1) * (Z.half * .6 + 8 * rnd(i + 2)));
      pebble(g, x, y - u * (6 + 16 * rnd(i + 5)), i % 4 === 0 ? 2 : 1);
    }
    // the ball of weight: it grows, rings close on it, sparks fall into it, lightning jumps off it
    const [bx, by] = [q.x + cos(q.face) * (pull ? 22 : -24), q.y - 24 + sin(q.face) * (pull ? 12 : -8)], r = round(2 + 3 * k), beat = round(q.u * 18);
    disc(g, bx, by, r * 2 + 4, C.deep, beat & 1); disc(g, bx, by, r * 2, C.deep); disc(g, bx, by, r * 1.5, C.violet); disc(g, bx, by, r, C.pale); disc(g, bx, by, max(2, r * .5), C.white);
    for (let j = 0; j < 2; j++) { const u = 1 - (q.u * 2.4 + j * .5) % 1, R = r * 2 + 4 + 22 * u; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2; if (i % 4 !== 3) B(g, bx + cos(a) * R, by + sin(a) * R * .8, 1, 1, u < .4 ? C.white : C.violet); } }
    for (let i = 0; i < 12; i++) { const a = i * .52 + q.u * 3, u = 1 - (q.u * 3 + rnd(i)) % 1, R = 10 + 30 * u; B(g, bx + cos(a) * R, by + sin(a) * R, u < .4 ? 2 : 1, u < .4 ? 2 : 1, u > .5 ? C.violet : C.white); }
    if (k > .25) for (let i = 0; i < 4; i++) { const a = i * 1.57 + rnd(i + beat) * 1.4, R = 16 + 20 * k * rnd(i + beat + 3); bolt(g, bx, by, bx + cos(a) * R, by + sin(a) * R, beat + i * 7); }
  }
  // a round blot of big pixels · every other one, when thin
  function disc(g, x, y, r, col, thin) { for (let j = -r; j <= r; j += 2) { const w = round(Math.sqrt(max(0, r * r - j * j)) / 2) * 2; if (thin) { for (let i = -w; i < w; i += 4) B(g, x + i + (j & 2), y + j, 1, 1, col); } else if (w) B(g, x - w, y + j, w, 1, col); } }
  // gravity lightning: a jagged line, dark violet around a white heart
  function bolt(g, x0, y0, x1, y1, sd) {
    const n = 4, P = []; for (let i = 0; i <= n; i++) { const u = i / n, k = i % n ? 9 : 0; P.push([x0 + (x1 - x0) * u + (rnd(sd + i * 3) - .5) * k * 1.6, y0 + (y1 - y0) * u + (rnd(sd + i * 5) - .5) * k * 1.6]); }
    for (const white of [false, true]) for (let i = 0; i < n; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], m = max(1, round(hypot(bx - ax, by - ay) / 2)); for (let j = 0; j <= m; j++) { const x = ax + (bx - ax) * j / m, y = ay + (by - ay) * j / m; if (white) B(g, x, y, 1, 1, i < 3 ? C.white : C.pale); else B(g, x, y + 2, 1, 1, C.violet); } }
  }
  // a four pointed flash
  function star(g, x, y, R) {
    for (const [dx, dy, l] of [[1, 0, 1], [-1, 0, 1], [0, 1, .8], [0, -1, .8], [.7, .7, .5], [-.7, .7, .5], [.7, -.7, .5], [-.7, -.7, .5]]) for (let d = 2; d < R * l; d += 2) { const v = d / (R * l); B(g, x + dx * d, y + dy * d, v < .35 ? 2 : 1, v < .35 ? 2 : 1, v < .4 ? C.white : v < .7 ? C.pale : C.violet); }
    disc(g, x, y, max(2, round(R * .16)), C.white);
  }
  // where the blade is: out to the end of the line, or from the end of the line home
  const frontOf = (L) => { const k = min(1, L.t / Z.act); return L.n === 7 ? Z.len - (Z.len - 26) * k : 26 + (Z.len - 26) * k; };
  // taller than two men: a white edge, then pale, violet and the deep of the fruit, inside a broken halo
  function crescent(g, L, front, dir, ghost) {
    const H = ghost ? 48 - ghost * 6 : 58, beat = round(L.t * 30);
    for (let th = -1.4; th <= 1.4; th += .036) {
      const c = cos(th), sn = sin(th), across = sn * H, thick = 2 + 20 * c * c * c, high = 22 + 10 * c; // the middle rides higher: it stands up from the ground
      for (let d = -8; d < thick + (ghost ? 0 : 8 * rnd(round(th * 20) + beat)); d += 2) {
        const v = d / thick, along = front - dir * (48 * (1 - c) + d); if (along < 24) continue;
        const odd = (round((along + across) / 2) & 1);
        let col = d < -4 ? C.violet : d < 0 ? C.pale : d < 2 ? C.white : v < .28 ? C.white : v < .46 ? C.pale : v < .7 ? C.violet : C.deep;
        if ((d < 0 && odd) || (v > 1 && odd)) continue;
        if (ghost) { if (d < 4 || odd || (round(along / 2) & 1)) continue; col = ghost > 1 ? C.deep : C.violet; }
        const [x, y] = way(L.x, L.y, L.a, along, across); B(g, x, y - high, 1, 3, col);
      }
    }
    if (ghost) return;
    // lightning crawls along the edge and jumps from both tips
    for (const end of [-1, 1]) { // one fork off each tip, and a third that wanders
      const th = end * 1.38, [x, y] = way(L.x, L.y, L.a, front - dir * 48 * (1 - cos(th)), sin(th) * H), [X, Y] = way(L.x, L.y, L.a, front - dir * (52 + 24 * rnd(beat + end * 3)), sin(th) * H * (1.05 + .25 * rnd(beat + end)));
      if (front - dir * 60 > 20) bolt(g, x, y - 24, X, Y - 24 - 14 * rnd(beat + end + 5), beat * 11 + end);
    }
    { const th = (rnd(beat) - .5) * 1.6, [x, y] = way(L.x, L.y, L.a, front - dir * 48 * (1 - cos(th)), sin(th) * H), [X, Y] = way(L.x, L.y, L.a, front + dir * 18, sin(th) * H * 1.2); if (beat & 1) bolt(g, x, y - 30, X, Y - 36, beat * 17); }
    const [tx, ty] = way(L.x, L.y, L.a, front + dir * 4, 0); star(g, tx, ty - 32, 14 + 8 * (beat & 1));
  }
  function wave(g, L) {
    const dir = L.n === 7 ? -1 : 1, f = frontOf(L), beat = round(L.t * 30);
    // the moment it lets go: a flash and two rings where the blade is born
    if (L.t < .2) {
      const u = L.t / .2, [x, y] = way(L.x, L.y, L.a, L.n === 7 ? Z.len : 56); star(g, x, y - 26, 40 * (1 - u * .7));
      for (let j = 0; j < 2; j++) { const R = (10 + 34 * u) * (j ? .65 : 1); for (let i = 0; i < 44; i++) { const a = i / 44 * PI * 2; if (u > .5 && i % 2) continue; B(g, x + cos(a) * R, y - 26 + sin(a) * R * .8, u < .5 ? 2 : 1, u < .5 ? 2 : 1, j ? C.white : C.violet); } }
    }
    // rings of weight left standing along the way, one after another
    for (let j = 0; j < 4; j++) {
      const at = 36 + j * 40, due = Z.act * (L.n === 7 ? (Z.len - at) / (Z.len - 26) : (at - 26) / (Z.len - 26)), t = L.t - due; if (t < 0 || t > .32) continue;
      const u = t / .32, R = 14 + 34 * u, [x, y] = way(L.x, L.y, L.a, at); for (let i = 0; i < 36; i++) { const a = i / 36 * PI * 2; if (u > .55 && i % 2) continue; const [X, Y] = way(x, y, L.a, cos(a) * R * .34, sin(a) * R); B(g, X, Y - 22 - cos(a) * R * .3, u < .5 ? 2 : 1, u < .5 ? 2 : 1, i % 4 ? C.violet : C.white); }
    }
    // stones and dust thrown the way the weight goes
    for (let i = 0; i < 34; i++) {
      const at = 26 + (Z.len - 26) * rnd(i), due = Z.act * (L.n === 7 ? (Z.len - at) / (Z.len - 26) : (at - 26) / (Z.len - 26)), t = L.t - due; if (t < 0 || t > .6 || (t > .45 && (round(L.t * 30 + i) & 1))) continue;
      const u = t / .6, along = max(16, at + dir * (30 + 46 * rnd(i + 3)) * (1 - (1 - u) * (1 - u))), across = (rnd(i + 7) - .5) * (Z.half * 3.2), [x, y] = way(L.x, L.y, L.a, along, across), h = sin(min(1, u * 1.25) * PI) * (10 + 38 * rnd(i + 9));
      pebble(g, x, y - h, i % 6 === 0 ? 4 : i % 5 === 0 ? 3 : i % 2 ? 2 : 1); if (u < .4) { const s = u < .2 ? 4 : 2, [X, Y] = way(L.x, L.y, L.a, along - dir * 8, across); B(g, X - s, Y - s + 2, s, s, C.dustD); B(g, X - s, Y - s, s, max(1, s - 1), C.dust); }
    }
    // lines of force, the thick end leading
    if (L.t < .42) for (let i = 0; i < 9; i++) { const across = (i - 4) * 13, tail = f - dir * (56 + 50 * rnd(i)) * (1 - L.t), high = 6 + 46 * rnd(i + 2); for (let a = 0; a <= 1; a += .04) { const along = tail + (f - dir * 26 - tail) * a; if (along < 16) continue; const [x, y] = way(L.x, L.y, L.a, along, across); B(g, x, y - high, 1, a > .7 && i % 2 ? 2 : 1, a > .82 ? C.white : a > .45 ? C.violet : C.deep); } }
    // the blade, and the two it leaves behind itself · it is born clear of the pirate
    const F = dir > 0 ? max(f, 74) : f;
    if (L.t < Z.act + .14) { if (L.t > .1) crescent(g, L, F - dir * 56, dir, 2); if (L.t > .05) crescent(g, L, F - dir * 30, dir, 1); crescent(g, L, F, dir, 0); }
    // where it stops it breaks: a great flash, shards and two rings of the weight that was carried
    if (L.t > Z.act + .08 && L.t < Z.act + .5) {
      const u = (L.t - Z.act - .08) / .42, [x, y] = way(L.x, L.y, L.a, L.n === 7 ? 52 : Z.len);
      if (u < .4) star(g, x, y - 26, 52 * (1 - u));
      for (let j = 0; j < 2; j++) { const R = (10 + (L.n === 7 ? 34 : 54) * u) * (j ? .6 : 1); for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; if (u > .5 && (i + j) % 2) continue; B(g, x + cos(a) * R, y - 22 + sin(a) * R * .72, u < .5 ? 2 : 1, u < .5 ? 2 : 1, j ? C.white : i % 3 ? C.violet : C.pale); } }
      for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2 + L.sd, R = 14 + (44 + 24 * rnd(i)) * u, s = u < .35 ? 3 : u < .7 ? 2 : 1; for (let k = 0; k < 3; k++) B(g, x + cos(a) * (R - k * 4), y - 22 + sin(a) * (R - k * 4) * .72, max(1, s - k), max(1, s - k), k ? (k > 1 ? C.deep : C.violet) : C.white); }
    }
  }
  // on each one the blade takes: a flash where it cuts in, then streaks behind them as they fly
  function cut(g, e, now, mark) {
    const t = Z.after * (e.def.weak ? 1 : .55) - mark.t; if (t < 0 || t > Z.slide) return;
    const q = moveOf(mark.v), sign = e.marks.zs_drawn === mark ? -1 : 1, dx = cos(q.a) * sign, dy = sin(q.a) * sign;
    paint(g, (P) => {
      if (t < .14) { star(P, e.x, e.y - 24, 30 * (1 - t * 3)); for (let i = -1; i <= 1; i += 2) bolt(P, e.x - 18, e.y - 24 - 16 * i, e.x + 18, e.y - 24 + 16 * i, round(t * 30) + i + 4); }
      else for (let i = 0; i < 4; i++) for (let d = 10; d < 34 - i * 4; d += 2) B(P, e.x - dx * d, e.y - 10 - i * 9 - dy * d, 1, 1, d < 16 ? C.white : d < 24 ? C.violet : C.deep);
    });
  }
  // the ground the blade went over: two torn edges and broken ground between
  function trench(g, L) {
    if (L.t > L.life * .75 && (round(L.t * 30) & 1)) return; const k = min(1, L.t / Z.act), a = L.n === 7 ? Z.len - (Z.len - 26) * k : 26, b = L.n === 7 ? Z.len : 26 + (Z.len - 26) * k;
    for (let along = a; along < b; along += 3) for (const s of [-1, 1]) {
      const j = round(along / 3), across = s * (Z.half * .7 + (rnd(j * 3 + s) - .5) * 6), [x, y] = way(L.x, L.y, L.a, along, across); B(g, x, y, 2, 1, C.rockD); B(g, x, y - 2, 1, 1, L.t < .7 ? (j + round(L.t * 20)) % 5 ? C.violet : C.white : C.rockL);
      if (L.t < .55 && s > 0 && j % 5 === 0) { const [X, Y] = way(L.x, L.y, L.a, along, (rnd(j) - .5) * Z.half), h = 26 * (L.t / .55) + 8 * rnd(j + 2); B(g, X, Y - h, 1, 2, C.violet); B(g, X, Y - h - 4, 1, 2, C.pale); }
      if (j % 4 === 0) { const [X, Y] = way(L.x, L.y, L.a, along + 4, across + s * 8); pebble(g, X, Y, 2); }
      if (j % 3 === 0) { const [X, Y] = way(L.x, L.y, L.a, along, (rnd(j + s) - .5) * Z.half); B(g, X, Y, 2, 1, C.dustD); }
    }
  }

  // --- X, Jigoku Tabi: a pillar of weight from the sky to the ground ---
  const SKY = 140; // how high above the ground the weight gathers
  const ring = (g, x, y, rx, ry, col, o = {}) => { const n = o.n || round(rx * 2.4); for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + (o.turn || 0), sn = sin(a); if ((o.back && sn > 0) || (o.front && sn <= 0) || (o.dash && i % o.dash === 0)) continue; B(g, x + cos(a) * rx, y + sn * ry, o.w || 1, o.h || o.w || 1, col); } };
  // while the arm is up: the circle burns itself into the ground, stones leave it, and something very heavy opens in the sky
  function doom(g, q) {
    const k = clamp(q.u / .85, 0, 1), [x, y] = q.c, beat = round(q.u * 20);
    ring(g, x, y, X.rx * (1.5 - .5 * k), X.ry * (1.5 - .5 * k), C.pale, { turn: q.u, dash: 3 }); ring(g, x, y, X.rx, X.ry, C.violet, { turn: -q.u, w: 2, h: 1 });
    ring(g, x, y, X.rx * .62, X.ry * .62, C.violet, { turn: q.u * 2, dash: 2 });
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + q.u * 1.3; for (let j = 4; j < 30; j += 2) B(g, x + cos(a) * X.rx * j / 32, y + sin(a) * X.ry * j / 32, 1, 1, j % 6 ? C.violet : C.white); } // spokes
    for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2 + .2, u = clamp((k - rnd(i) * .4) / .6, 0, 1); if (!u) continue; const X0 = x + cos(a) * X.rx * (.35 + .65 * rnd(i + 2)), Y0 = y + sin(a) * X.ry * (.35 + .65 * rnd(i + 2)), h = u * (14 + 40 * rnd(i + 5)); pebble(g, X0, Y0 - h, i % 5 === 0 ? 3 : i % 2 ? 2 : 1); for (let j = 8; j < min(h, 24); j += 4) B(g, X0, Y0 - h + j, 1, 1, j < 14 ? C.pale : C.violet); }
  }
  // the sky turns to night while the weight is here (drawn under the bodies, so they stay bright)
  function night(g, W, a) {
    if (a <= 0) return; const [x, y] = W.camera(), rock = LAND.some((L) => L.n === 9) || blows(W).some((q) => q.n === 9);
    g.fillStyle = rock ? `rgba(52,8,98,${a * 1.05})` : `rgba(18,8,44,${a})`; g.fillRect(x - 8, y - 8, 656, 376);
    if (rock) { const now = performance.now() / 1000; for (let i = 0; i < 90; i++) { if ((round(now * 8) + i) % 5 === 0) continue; B(g, x + rnd(i) * 640, y + ((rnd(i + 7) * 360 - now * (14 + 40 * rnd(i + 3))) % 360 + 360) % 360, i % 11 ? 1 : 2, i % 11 ? 1 : 2, i % 3 ? C.violet : i % 2 ? C.pale : C.white); } }
  }
  function dusk(W) {
    let a = 0;
    for (const q of blows(W)) if (q.n >= 8 && q.u < 1) a = max(a, .5 * clamp(q.u / .7, 0, 1));
    for (const L of LAND) if (L.n >= 8) a = max(a, .5 * clamp((L.life - L.t) / .5, 0, 1));
    for (const f of PITS) a = max(a, .5 * strength(f));
    for (const f of FLOATS) a = max(a, .5 * skyDusk(f));
    return a;
  }
  // the instant it lands: the picture turns white with black lines, then black with white ones
  function impact(g, W, L) {
    const age = (performance.now() - L.born) / 1000; // by the real clock: the world holds its breath on impact, and a long white screen hurts the eyes
    if (age >= .09) { if (L.n === 9 && age > .2 && age < .25) { const [x0, y0] = W.camera(); g.fillStyle = 'rgba(190,120,255,.6)'; g.fillRect(x0 - 8, y0 - 8, 656, 376); } return; } const [cx, cy] = W.camera(), white = age < .05; // two short frames, no more: a long white screen hurts the eyes
    g.fillStyle = white ? '#f4f0ff' : '#160a30'; g.fillRect(cx - 8, cy - 8, 656, 376);
    for (let i = 0; i < 46; i++) { const a = i / 46 * PI * 2 + rnd(i) * .1, from = 60 + 80 * rnd(i + 5); for (let d = from; d < 460; d += 4) { const w = 1 + round((d - from) / 90); B(g, L.x + cos(a) * d, L.y + sin(a) * d * .8, w, w, white ? C.deep : i % 3 ? C.white : C.violet); } }
  }
  // slabs of ground torn up all round the edge, leaning outward; when the weight lets go they float off
  function spires(g, L, front) {
    if (L.t > L.life * .9 && (round(L.t * 30) & 1)) return;
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * PI * 2 + .12; if ((sin(a) > .1) !== !!front) continue;
      const up = clamp((L.t - .02 * (i % 3)) / .12, 0, 1), off = clamp((L.t - 1.3) / .6, 0, 1), H = (front ? 12 + 12 * rnd(i) : 24 + 34 * rnd(i)) * (1 - (1 - up) ** 3), W0 = 5 + (i % 3) * 2;
      const x = L.x + cos(a) * (X.rx + 10 + 26 * off), y = L.y + sin(a) * (X.ry + 7 + 12 * off) - off * off * (30 + 40 * rnd(i + 2)), lean = cos(a) * .45;
      for (let h = 0; h < H; h += 2) { const v = h / max(1, H), w = max(1, round(W0 * (1 - v * .85))), X0 = x + lean * h + (rnd(i * 13 + round(h / 6)) - .5) * 3; B(g, X0 - w - 2, y - h, w + 2, 1, C.rockD); B(g, X0 - w, y - h, w, 1, C.rock); B(g, X0 - w, y - h, max(1, round(w * .4)), 1, C.rockL); if (L.t < 1.3 && i % 3 === 0 && h < H * .7) B(g, X0 - 2 + (round(h / 4) & 1) * 2, y - h, 1, 1, C.violet); }
      if (off) for (let j = 4; j < 16; j += 4) B(g, x, y + j, 1, 1, j < 9 ? C.pale : C.violet);
    }
  }

  const fading = (L, from) => L.t > from && (round(L.t * 30) & 1);
  // the sides of the pillar: streaks that run downward, the thick end leading. Half behind the bodies, half in front
  function pillar(g, L, front) {
    const k = min(1, L.t / .12), out = clamp((L.t - 1.3) / .35, 0, 1); if (out >= 1) return;
    const n = front ? 8 : 26;
    for (let i = 0; i < n; i++) {
      const a = (i + .5) / n * PI + (front ? 0 : PI); if (front && abs(cos(a)) < .55) continue; // the middle stays open: whoever is pinned there must be seen
      const x = L.x + cos(a) * X.rx, floor = L.y + sin(a) * X.ry, len = 34 + 40 * rnd(i + 2);
      for (let j = 0; j < 2; j++) {
        const u = (L.t * (2.6 + rnd(i)) + rnd(i * 3 + j) + j * .5) % 1, head = floor - SKY + SKY * min(1, u * 1.15) * k, tail = max(floor - SKY + SKY * out, head - len); if (head - tail < 6) continue;
        const w = (i + j) % 3 === 0 && !front ? 2 : 1, h = head - tail;
        B(g, x, tail, 1, round(h * .22), C.deep); B(g, x, tail + h * .45, w, round(h * .2), C.violet); B(g, x, head - h * .16, w, max(1, round(h * .08)), C.pale); B(g, x - 2, head - 4, w + 2, 2, front ? C.violet : C.pale); B(g, x, head - 2, w, 1, C.white);
      }
    }
  }
  // one beat: a great ring falls out of the sky and slams into the circle
  function hoops(g, L, front) {
    for (const [at] of X.beats) {
      const t = L.t - at + .14; if (t < 0 || t > .5) continue;
      if (t < .14) { const u = (t / .14) ** 2, y = L.y - SKY * (1 - u), grow = .72 + .28 * u, o = front ? { front: 1 } : { back: 1 }; ring(g, L.x, y, X.rx * grow, X.ry * grow, C.white, { ...o, w: 2, h: 1 }); ring(g, L.x, y - 4, X.rx * grow, X.ry * grow, C.violet, { ...o, w: 2 }); ring(g, L.x, y - 10, X.rx * grow, X.ry * grow, C.deep, { ...o, dash: 2 }); }
      else { const u = (t - .14) / .36, o = front ? { front: 1 } : { back: 1 }; if (u > .6 && (round(t * 30) & 1)) continue; ring(g, L.x, L.y, X.rx * (1 + .42 * u), X.ry * (1 + .42 * u), u < .3 ? C.white : C.violet, { ...o, w: u < .5 ? 2 : 1 }); ring(g, L.x, L.y - 6 * (1 - u), X.rx * (1 + .2 * u), X.ry * (1 + .2 * u), C.pale, { ...o, dash: 3 }); }
    }
  }
  // the ground sinks in two steps and breaks, light in the cracks while the weight is on it
  function abyss(g, L) {
    if (L.t > L.life * .82 && (round(L.t * 30) & 1)) return; const grow = min(1, L.t / .1), on = L.t < 1.3;
    for (const [s, w] of [[1.04, 2], [.7, 2], [.38, 1]]) { const rx = X.rx * s * grow, ry = X.ry * s * grow; ring(g, L.x, L.y, rx, ry, C.rockD, { back: 1, w, h: w }); ring(g, L.x, L.y - 2 * w, rx, ry, C.dustD, { back: 1 }); ring(g, L.x, L.y, rx, ry, C.dust, { front: 1 }); ring(g, L.x, L.y - 2, rx, ry, C.rockD, { front: 1, dash: 3 }); }
    for (let j = 0; j < 9; j++) {
      const a = j * .7 + L.sd, l = .85 + rnd(j + L.sd) * .5; let lx = L.x + cos(a) * 6, ly = L.y + sin(a) * 3;
      for (let s = 1; s <= 8; s++) { const u = s / 8 * l * grow, x = L.x + cos(a) * (6 + X.rx * 1.2 * u) + (rnd(j * 9 + s) - .5) * 9, y = L.y + sin(a) * (3 + X.ry * 1.2 * u) + (rnd(j * 5 + s) - .5) * 5; for (let k = 0; k < 4; k++) { const cx = lx + (x - lx) * k / 4, cy = ly + (y - ly) * k / 4; B(g, cx, cy, s < 4 ? 2 : 1, 1, C.rockD); if (on && s < 4) B(g, cx, cy + 2, 1, 1, (s + round(L.t * 18)) % 4 ? C.violet : C.white); } lx = x; ly = y; }
    }
  }
  function hell(g, L) {
    spires(g, L, 1); pillar(g, L, 1); hoops(g, L, 1);
    if (L.t < .2) star(g, L.x, L.y - 4, 60 * (1 - L.t * 3)); // small: a long ray upward would read as a beam
    // two shockwaves that run far past the circle
    for (const [late, far, col] of [[0, 2.5, C.white], [.1, 2, C.violet]]) { const u = (L.t - late) / .5; if (u < 0 || u > 1) continue; const e = 1 - (1 - u) ** 2, m = 1 + (far - 1) * e; if (u > .6 && (round(L.t * 30) & 1)) continue; ring(g, L.x, L.y, X.rx * m, X.ry * m, col, { w: u < .4 ? 3 : u < .7 ? 2 : 1, n: 220 }); ring(g, L.x, L.y - 5, X.rx * m * .93, X.ry * m * .93, C.pale, { dash: 3, n: 200 }); }
    if (L.t > .1 && L.t < .42) for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2 + rnd(i), u = (L.t - .1) / .32, d0 = X.rx * (1 + 1.2 * u), len = 18 + 30 * rnd(i + 2); for (let d = d0; d < d0 + len * (1 - u); d += 4) B(g, L.x + cos(a) * d, L.y + sin(a) * d * .58, 2, 1, d - d0 < len * .4 ? C.white : C.violet); }
    // boulders circle the circle
    if (L.t > .1 && L.t < 1.5) for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + L.t * 5, sn = sin(a), h = 62 + 26 * sin(L.t * 3 + i * 2); if (sn > .3) continue; pebble(g, L.x + cos(a) * X.rx * 1.08, L.y + sn * X.ry * 1.08 - h, i % 3 === 0 ? 4 : 2); }
    for (let b = 0; b < X.beats.length; b++) {
      const t = L.t - X.beats[b][0]; if (t < 0 || t > .34) continue; const k = t / .34, s = k < .35 ? 4 : k < .65 ? 3 : k < .85 ? 2 : 1;
      for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + b, R = .9 + .45 * k, x = L.x + cos(a) * X.rx * R, y = L.y + sin(a) * X.ry * R; B(g, x - s, y - s + 2, s, s, C.dustD); B(g, x - s, y - s, s, max(1, s - 1), C.dust); }
      for (let i = 0; i < 16; i++) { const a = i * .393 + b * .4 + L.sd, R = 1.02 + .4 * k, h = sin(k * PI) * (16 + 30 * rnd(i + b)); pebble(g, L.x + cos(a) * X.rx * R, L.y + sin(a) * X.ry * R - h, i % 4 === 0 ? 4 : i % 2 ? 2 : 1); }
    }
    // lightning runs round the rim
    if (L.t < 1.3) { const beat = round(L.t * 14); for (let i = 0; i < 2; i++) { const a = PI * (1 + rnd(beat + i * 7)), b = a + .5 + rnd(beat + i) * .5; bolt(g, L.x + cos(a) * X.rx, L.y + sin(a) * X.ry - 2, L.x + cos(b) * X.rx * 1.08, L.y + sin(b) * X.ry * 1.08 - 6 - 20 * rnd(beat + i + 4), beat * 13 + i); } }
    // it lets go: the broken ground jumps up once
    if (L.t > 1.3 && L.t < 1.85) { const u = (L.t - 1.3) / .55; if (!(u > .75 && (round(L.t * 30) & 1))) for (let i = 0; i < 20; i++) { const a = i / 20 * PI * 2 + .2, R = .3 + .75 * rnd(i), h = sin(u * PI) * (10 + 34 * rnd(i + 3)); pebble(g, L.x + cos(a) * X.rx * R, L.y + sin(a) * X.ry * R - h, i % 5 === 0 ? 3 : i % 2 ? 2 : 1); } }
  }

  // --- C, Meteor ---
  const FIRE = ['#fff6ff', '#ffd35a', '#ff7a3a', '#d0407a', '#6a2aa8'], SMOKE = ['#2e1a54', '#4c3478', '#76609c']; // a fire from outside the world: gold at the heart, purple at the edge
  // the mark on the ground: it closes in and beats faster as the rock comes
  function mark9(g, x, y, k, t) {
    const beat = round(t * (8 + 14 * k)) & 1;
    ring(g, x, y, M9.rx, M9.ry, beat ? FIRE[1] : FIRE[3], { w: 2, h: 1, n: 260 }); ring(g, x, y, M9.rx * M9.core, M9.ry * M9.core, C.violet, { turn: t * 2, dash: 3 });
    const c = 1.6 - ((t * 1.8) % 1) * .9; ring(g, x, y, M9.rx * c, M9.ry * c, C.pale, { dash: 2 });
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; for (let j = 0; j < 9; j++) { const r = .98 - j * .035 - .2 * ((t * 2.5) % 1); B(g, x + cos(a) * M9.rx * r, y + sin(a) * M9.ry * r, 2, 1, j < 3 ? FIRE[1] : FIRE[3]); } }
    disc(g, x, y, 4 + 4 * beat, FIRE[2], 0);
  }
  function call(g, q) { // while the hand is up
    const [x, y] = q.c, k = clamp(q.u / .9, 0, 1); mark9(g, x, y, k * .3, q.u * M9.wu);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2, u = clamp((k - rnd(i) * .4) / .6, 0, 1); if (!u) continue; pebble(g, x + cos(a) * M9.rx * (.3 + .7 * rnd(i + 2)), y + sin(a) * M9.ry * (.3 + .7 * rnd(i + 3)) - u * (8 + 26 * rnd(i + 5)), i % 4 === 0 ? 2 : 1); }
  }
  // where the rock is: it comes in from high up, on the side behind the pirate, faster and faster
  const rockAt = (L, k) => { const side = cos(L.a) < 0 ? 1 : -1, u = 1 - k ** 1.7; return [L.x + side * 260 * u, L.y - 24 - 390 * u, side]; };
  function boulder(g, x, y, R, spin) {
    const edge = (a) => R * (1 + .16 * sin(a * 3 + spin) + .09 * sin(a * 7 - spin * 2));
    for (let j = -R - 6; j <= R + 6; j += 2) for (let i = -R - 6; i <= R + 6; i += 2) {
      const d = hypot(i, j), a = Math.atan2(j, i), e = edge(a); if (d > e) continue;
      const lit = (i + j) / R, crack = abs(sin(a * 4 + spin * 1.3 + d * .11)) < .13 && d > R * .25;
      B(g, x + i, y + j, 1, 1, d > e - 4 ? (lit > 0 ? FIRE[2] : FIRE[4]) : crack ? (d > R * .7 ? FIRE[0] : d > R * .45 ? '#d8a0ff' : C.violet) : lit < -.55 ? '#b49ab8' : lit < .25 ? '#7a6280' : '#3e2c52');
    }
  }
  function descend(g, L) {
    const k = L.t / M9.fall; if (k >= 1) return; const [x, y, side] = rockAt(L, k), R = 40 + 40 * k, beat = round(L.t * 30);
    // the fire it drags behind: thick and white at the rock, red and smoke far away
    const [px, py] = rockAt(L, max(0, k - .22)), dx = px - x, dy = py - y, len = hypot(dx, dy) || 1, ux = dx / len, uy = dy / len, tail = 130 + 250 * k;
    // a halo of bent space round the rock, and the tears it left in the sky
    for (let i = 0; i < 3; i++) { const r = R * (1.35 + .22 * i + .06 * sin(beat + i)); ring(g, x, y, r, r, i ? C.violet : C.pale, { turn: L.t * (i & 1 ? -3 : 3), dash: 2 + i }); }
    for (let i = 0; i < 4; i++) { const v = .25 + .24 * i, X0 = x + ux * v * tail, Y0 = y + uy * v * tail, s2 = i & 1 ? 1 : -1; if ((beat + i) % 4) bolt(g, X0, Y0, X0 - uy * s2 * (R + 30 + 30 * rnd(i + beat)) + ux * 30, Y0 + ux * s2 * (R + 30 + 30 * rnd(i + beat)) + uy * 30, beat * 5 + i * 13); }
    // ragged tongues, not rings: every flame is small and jumps every frame, the hottest colours last
    for (const [from, to, col, wide] of [[.5, 1.25, SMOKE[1], 1.5], [.4, 1.05, FIRE[4], 1.35], [.22, .82, FIRE[3], 1.1], [.08, .6, FIRE[2], .9], [0, .36, FIRE[1], .7], [0, .16, FIRE[0], .5]]) {
      for (let i = 0; i < 34; i++) { const v = from + (to - from) * rnd(i * 7 + beat + wide * 10), off = (rnd(i * 3 + beat * 2 + wide * 30) - .5) * R * wide * 1.7 * (1 - v * .45), X = x + ux * v * tail - uy * off, Y = y + uy * v * tail + ux * off; disc(g, X, Y, round(R * wide * (.34 - .18 * min(1, v)) * (.6 + .8 * rnd(i + beat))), col, v > .9); }
    }
    for (let i = 0; i < 14; i++) { const v = (rnd(i) + L.t * 2.5) % 1, off = (rnd(i + 4) - .5) * R * 2.6; pebble(g, x + ux * v * tail - uy * off, y + uy * v * tail + ux * off, i % 3 ? 1 : 2); }
    boulder(g, x, y, round(R), L.t * 7);
    // the air burns in front of it
    for (let i = 0; i < 22; i++) { const a = Math.atan2(-uy, -ux) + (i / 21 - .5) * 2.4, r = R * (1.02 + .2 * rnd(i + beat)), c = abs(i / 21 - .5); disc(g, x + cos(a) * r, y + sin(a) * r, round(R * (.2 - .22 * c) * (.6 + .7 * rnd(i + beat * 3))), c < .16 ? FIRE[0] : c < .32 ? FIRE[1] : FIRE[2]); }
    for (let i = 0; i < 6; i++) { const a = rnd(beat + i) * PI * 2; bolt(g, x + cos(a) * R * .8, y + sin(a) * R * .8, x + cos(a) * (R + 50), y + sin(a) * (R + 50), beat * 9 + i); }
    // pieces of it in orbit
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2 + L.t * 6, X0 = x + cos(a) * R * 1.55, Y0 = y + sin(a) * R * .5 + cos(a) * R * .4; pebble(g, X0, Y0, i % 3 === 0 ? 4 : 2); }
  }
  // under it the ground knows: a purple shadow grows, cracks open, everything loose floats up
  function dread(g, L) {
    const k = L.t / M9.fall; if (k >= 1) return;
    disc2(g, L.x, L.y, M9.rx * (.25 + .75 * k), M9.ry * (.25 + .75 * k), C.deep);
    for (let j = 0; j < 9; j++) { const a = j * .7 + L.sd; for (let n = 1; n <= round(8 * k); n++) { const u = n / 9; B(g, L.x + cos(a) * M9.rx * u + (rnd(j * 9 + n) - .5) * 10, L.y + sin(a) * M9.ry * u + (rnd(j + n * 3) - .5) * 6, 2, 1, (n + round(L.t * 20)) % 4 ? C.violet : C.white); } }
    for (let i = 0; i < 34; i++) { const a = i * 2.4 + L.sd, r = .25 + 1.2 * rnd(i), up = clamp(k * 1.6 - rnd(i + 1) * .6, 0, 1), h = up * up * (20 + 90 * rnd(i + 2)); if (!up) continue; const X0 = L.x + cos(a) * M9.rx * r, Y0 = L.y + sin(a) * M9.ry * r; pebble(g, X0, Y0 - h, i % 6 === 0 ? 4 : i % 2 ? 2 : 1); for (let n = 6; n < min(h, 20); n += 4) B(g, X0, Y0 - h + n, 1, 1, n < 12 ? C.pale : C.violet); }
  }
  // a dithered oval
  function disc2(g, x, y, rx, ry, col) { for (let j = -round(ry / 2) * 2; j <= ry; j += 2) { const w = round(rx * Math.sqrt(max(0, 1 - (j / (ry + 1)) ** 2)) / 2) * 2; for (let i = -w; i < w; i += 4) B(g, x + i + (j & 2), y + j, 1, 1, col); } }
  // a rain of small ones round the great one (only to be seen)
  function shower(g, L) {
    for (let i = 0; i < 11; i++) {
      const at = .15 + i * .1, a = i * 2.4 + L.sd, x = L.x + cos(a) * M9.rx * (1.35 + .6 * rnd(i)), y = L.y + sin(a) * M9.ry * (1.35 + .6 * rnd(i)), t = L.t - at, side = cos(L.a) < 0 ? 1 : -1;
      if (t >= 0 && t < .34) { const u = 1 - t / .34, X0 = x + side * 130 * u, Y0 = y - 200 * u; for (let n = 9; n >= 1; n--) disc(g, X0 + side * n * 5, Y0 - n * 8, max(2, 8 - n), FIRE[min(4, 1 + (n >> 1))], n > 6); disc(g, X0, Y0, 7, '#3e2c52'); disc(g, X0 - side * 2, Y0 + 3, 4, FIRE[1]); }
      else if (t >= .34 && t < .7) { const u = (t - .34) / .36; if (u < .35) star(g, x, y - 6, 26 * (1 - u)); ring(g, x, y, 8 + 30 * u, 4 + 15 * u, u < .4 ? C.white : C.violet, { w: u < .5 ? 2 : 1 }); for (let n = 0; n < 6; n++) pebble(g, x + cos(n) * 26 * u, y + sin(n) * 12 * u - sin(u * PI) * 22, 2); }
    }
  }

  // the ground after: a bowl with fire in its cracks
  function hole(g, L) {
    const t = L.t - M9.fall; if (t < 0 || (L.t > L.life * .85 && (round(L.t * 30) & 1))) return;
    for (const [s, w] of [[.86, 3], [.6, 2], [.34, 1]]) { const rx = M9.rx * s, ry = M9.ry * s; ring(g, L.x, L.y, rx, ry, C.rockD, { back: 1, w, h: w }); ring(g, L.x, L.y - 2 * w, rx, ry, C.dustD, { back: 1 }); ring(g, L.x, L.y, rx, ry, C.dust, { front: 1, w: 2, h: 1 }); ring(g, L.x, L.y - 2, rx, ry, C.rockD, { front: 1, dash: 3 }); }
    for (let j = 0; j < 11; j++) { const a = j * .571 + L.sd, l = .8 + rnd(j + L.sd) * .6; let lx = L.x, ly = L.y; for (let n = 1; n <= 9; n++) { const u = n / 9 * l, X = L.x + cos(a) * M9.rx * 1.15 * u + (rnd(j * 9 + n) - .5) * 10, Y = L.y + sin(a) * M9.ry * 1.15 * u + (rnd(j * 5 + n) - .5) * 6; for (let q = 0; q < 4; q++) { const cx = lx + (X - lx) * q / 4, cy = ly + (Y - ly) * q / 4; B(g, cx, cy, n < 5 ? 2 : 1, 1, C.rockD); if (t < 1.3 && n < 6) B(g, cx, cy + 2, 1, 1, t < .5 ? FIRE[(n + round(t * 20)) % 3] : C.violet); } lx = X; ly = Y; } }
    if (t < 1.5) { const beat = round(L.t * 14); for (let i = 0; i < 4; i++) { const a = rnd(beat + i * 7) * PI * 2, b = a + .4 + rnd(beat + i) * .5; bolt(g, L.x + cos(a) * M9.rx * .8, L.y + sin(a) * M9.ry * .8, L.x + cos(b) * M9.rx, L.y + sin(b) * M9.ry - 10 - 26 * rnd(beat + i + 4), beat * 13 + i); } }
  }
  // a filled burst with sharp points, scanned in big pixels · hole eats it from the middle · free hangs in the air, else its foot is on the ground
  function burstShape(g, x, y, R, n, col, seed, hole, free) {
    const P = [];
    for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * PI * 2 + rnd(seed) * .5, r = R * (i & 1 ? .56 + .16 * rnd(seed + i) : .86 + .4 * rnd(seed * 3 + i)); P.push([x + cos(a) * r, y + sin(a) * r * (free ? .72 : sin(a) < 0 ? .95 : .46)]); }
    let top = 1e9, bot = -1e9; for (const p of P) { top = min(top, p[1]); bot = max(bot, p[1]); }
    const in2 = R * hole * .8;
    for (let j = round(top / 2) * 2; j <= bot; j += 2) {
      const X = [];
      for (let i = 0; i < P.length; i++) { const [ax, ay] = P[i], [bx, by] = P[(i + 1) % P.length]; if ((ay <= j + 1) !== (by <= j + 1)) X.push(ax + (bx - ax) * (j + 1 - ay) / (by - ay)); }
      X.sort((a, b) => a - b);
      const dy = (j - y) / .72, cut = abs(dy) < in2 ? Math.sqrt(in2 * in2 - dy * dy) : 0;
      for (let i = 0; i + 1 < X.length; i += 2) for (const [a, b] of cut ? [[X[i], min(X[i + 1], x - cut)], [max(X[i], x + cut), X[i + 1]]] : [[X[i], X[i + 1]]]) if (b - a >= 2) B(g, a, j, round((b - a) / 2), 1, col);
    }
  }

  // the explosion
  function blast(g, L) {
    const t = L.t - M9.fall; if (t < 0) return; const beat = round(L.t * 30);
    // first burst: a ragged crown of fire, tall above the ground and squat below it
    if (t < .34) {
      const u = t / .34, R = M9.rx * 1.35 * (.45 + .55 * (1 - (1 - min(1, u * 2)) ** 3));
      for (const [k, col, n] of [[1.12, FIRE[4], 17], [.92, FIRE[3], 15], [.72, FIRE[2], 13], [.5, FIRE[1], 11], [.3, FIRE[0], 9]]) burstShape(g, L.x, L.y, R * k, n, col, beat + n, u > .7 ? (u - .7) * 2.6 : 0);
    }
    // then gravity takes the fire back: it is dragged into a black heart, smaller and heavier
    if (t >= .24 && t < .66) {
      const u = clamp((t - .24) / .4, 0, 1), y = L.y - 34 - 14 * sin(u * PI), core = round(16 + 20 * sin(min(1, u * 1.5) * PI / 2) - 26 * clamp((u - .8) / .2, 0, 1));
      for (let i = 0; i < 46; i++) { const a = i * 2.4 + u * 2.6, v = (rnd(i) + u * 2.2) % 1, far = (1 - v) * (M9.rx * 1.7) + core, len = 12 + 36 * v; for (let d = 0; d < len; d += 3) { const r = far + d, w = a + r * .012; B(g, L.x + cos(w) * r, y + sin(w) * r * .66, d < len * .3 ? 2 : 1, d < len * .3 ? 2 : 1, d < len * .25 ? FIRE[0] : d < len * .55 ? FIRE[1 + i % 3] : C.violet); } }
      burstShape(g, L.x, y, core * 2.1, 14, FIRE[3], beat, 0, 1); burstShape(g, L.x, y, core * 1.6, 12, FIRE[1], beat + 3, 0, 1);
      disc(g, L.x, y, core + 5, C.white); disc(g, L.x, y, core + 2, C.violet); disc(g, L.x, y, core, '#12061f'); disc(g, L.x - core * .2, y - core * .2, round(core * .45), '#2a0e48');
      for (let i = 0; i < 6; i++) { const a = rnd(beat + i) * PI * 2, r = core + 24 + 40 * rnd(beat + i + 2); bolt(g, L.x + cos(a) * core, y + sin(a) * core, L.x + cos(a) * r, y + sin(a) * r * .8, beat * 11 + i); }
    }
    // and lets go of all of it at once
    if (t >= .64 && t < 1.15) {
      const u = (t - .64) / .51, R = M9.rx * (.5 + 1.5 * (1 - (1 - u) ** 3)), y = L.y - 30;
      burstShape(g, L.x, y, R, 22, FIRE[4], beat, u * 1.05, 1); burstShape(g, L.x, y, R * .78, 18, FIRE[3], beat + 5, u * 1.2, 1); if (u < .6) burstShape(g, L.x, y, R * .55, 14, FIRE[1], beat + 9, u * 1.5, 1); if (u < .35) burstShape(g, L.x, y, R * .36, 10, FIRE[0], beat + 2, 0, 1);
      // splinters of white hot stone, long and pointed
      for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2 + rnd(i + 3) * .3, d0 = 24 + (150 + 110 * rnd(i)) * (1 - (1 - u) ** 2), len = (18 + 26 * rnd(i + 1)) * (1 - u); for (let d = 0; d < len; d += 2) { const v = d / len, w = max(1, round(3 * sin(v * PI))); B(g, L.x + cos(a) * (d0 + d) - w, y + sin(a) * (d0 + d) * .7 - w, w, w, v > .6 ? C.white : v > .3 ? FIRE[1] : i % 2 ? C.violet : FIRE[3]); } }
      if (u < .3) star(g, L.x, y, 190 * (1 - u * 2));
    }
    // the nova: lines of light thrown to the edges of the world
    if (t < .55) for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2 + rnd(i) * .2, u = t / .55, d0 = 40 + 320 * (1 - (1 - u) ** 2), len = (40 + 70 * rnd(i + 2)) * (1 - u); for (let d = d0; d < d0 + len; d += 4) B(g, L.x + cos(a) * d, L.y + sin(a) * d * .62, d - d0 < len * .35 ? 2 : 1, 1, d - d0 < len * .35 ? C.white : i % 2 ? C.violet : FIRE[3]); }
    for (const [late, far, col] of [[0, 3.6, C.white], [.08, 2.9, C.violet], [.16, 2.2, FIRE[1]], [.64, 3.9, C.white], [.7, 3, C.violet], [.78, 2.1, FIRE[1]]]) { const u = (t - late) / .6; if (u < 0 || u > 1 || (u > .6 && beat & 1)) continue; const m = .5 + (far - .5) * (1 - (1 - u) ** 2); ring(g, L.x, L.y, M9.rx * m, M9.ry * m, col, { w: u < .4 ? 4 : u < .7 ? 2 : 1, n: 420 }); }
    // the rock in pieces: thrown in arcs, burning, bouncing once, lying still
    for (let i = 0; i < 48; i++) {
      const a = i * 2.4 + L.sd, far = M9.rx * (.35 + 1.7 * rnd(i + 2)), dur = .6 + .45 * rnd(i + 3), u = min(1, t / dur), h = sin(u * PI) * (30 + 110 * rnd(i + 5)) + (u >= 1 && t < dur + .22 ? sin((t - dur) / .22 * PI) * 10 : 0);
      if (L.t > L.life * .8 && (beat + i) & 1) continue;
      const x = L.x + cos(a) * far * (1 - (1 - u) ** 1.6), y = L.y + sin(a) * far * .56 * (1 - (1 - u) ** 1.6) - h, sz = i % 7 === 0 ? 8 : i % 3 === 0 ? 5 : 2;
      if (u < .8 && i % 2 === 0) for (let j = 1; j < 5; j++) { const U = max(0, u - j * .045), X = L.x + cos(a) * far * (1 - (1 - U) ** 1.6), Y = L.y + sin(a) * far * .56 * (1 - (1 - U) ** 1.6) - sin(U * PI) * (30 + 110 * rnd(i + 5)); B(g, X, Y, max(1, 3 - j), max(1, 3 - j), FIRE[min(4, j)]); }
      pebble(g, x, y, sz);
    }
    // embers that hang in the air
    if (t > .15 && t < 2) for (let i = 0; i < 60; i++) { if ((beat + i) % 3 === 0) continue; const x = L.x + (rnd(i) - .5) * M9.rx * 2.2, y = L.y + (rnd(i + 1) - .5) * M9.ry * 1.6 - t * (16 + 40 * rnd(i + 2)); B(g, x, y, i % 5 ? 1 : 2, i % 5 ? 1 : 2, i % 2 ? FIRE[1 + i % 3] : i % 4 ? C.violet : C.white); }
  }

  // every pirate who is in the middle of this blow, mine and the friends'
  const moment = (m, t) => (t < m.wu ? t / m.wu : t < m.wu + m.act ? 1 + (t - m.wu) / m.act : min(3, 2 + (t - m.wu - m.act) / m.rec));
  function blows(W) {
    const L = [];
    for (const p of [W.player, ...W.mates.values()]) { const m = p.state === 'attack' && p.move; const n = m && /^cast:zs_(m[1-4]|h|z|zp|x|c)$/.exec(m.clip); if (!n || p.away) continue; const k = { h: 5, z: 6, zp: 7, x: 8, c: 9 }[n[1]] || +n[1][1]; L.push({ p, n: k, c: k >= 8 ? centre(p) : null, x: p.x, y: p.y, face: p.face, u: moment(m, p.t), d: k === 4 ? 52 : k === 5 ? 34 : k > 5 ? 0 : 26 }); }
    return L;
  }
  function world(W, dt) {
    for (let i = LAND.length - 1; i >= 0; i--) if ((LAND[i].t += dt) >= LAND[i].life) LAND.splice(i, 1);
    root(W, dt); press(W, dt); falling(W, dt); wells(W, dt); seePits(W, dt); skies(W, dt); seeSkies(W, dt); stars(W, dt); seeStars(W, dt);
    for (const L of LAND) if (L.n === 9 && !L.boom && L.t >= M9.fall) { L.boom = 1; L.born = performance.now(); if (hypot(L.x - W.player.x, L.y - W.player.y) < 340) { W.noise(1, .3, 90); W.noise(.4, .22, 900); W.noise(.15, .2, 4000); W.tone(40, 1.3, 'sine', .28, -14); W.tone(90, .6, 'sawtooth', .09, -60); W.shake(12); W.noise(1.6, .16, 60); if (L.mine) W.freeze(.1); } }
    for (const L of LAND) if (L.n === 9 && !L.again && L.t >= M9.fall + .64) { L.again = 1; if (hypot(L.x - W.player.x, L.y - W.player.y) < 340) { W.noise(.6, .24, 140); W.noise(.3, .14, 2600); W.tone(46, .8, 'sine', .22, -20); W.shake(9); } } // the second burst
    for (const L of LAND) if (L.n === 9 && !L.boom && hypot(L.x - W.player.x, L.y - W.player.y) < 340) W.shake(1 + round(3 * L.t / M9.fall)); // the ground trembles more the nearer it is
    for (const L of LAND) if (L.n === 8) { const b = X.beats.filter(([at]) => L.t >= at).length; if (b > (L.beat || 1) && hypot(L.x - W.player.x, L.y - W.player.y) < 320) { W.noise(.35, .24, 160); W.noise(.15, .12, 2400); W.tone(52, .45, 'sine', .22, -26); W.shake(5); } L.beat = max(1, b); }
    const now = new Set();
    for (const q of blows(W)) if (q.u >= 1) { now.add(q.p); if (!q.p.zsLanded) { q.p.zsLanded = 1; const [x, y] = q.c || spot(q); LAND.push({ x, y, a: q.face, n: q.n, t: 0, born: performance.now(), mine: q.p === W.player, life: q.n === 9 ? 3.6 : q.n === 8 ? 1.9 : q.n >= 4 ? 1.3 : LIFE, sd: Math.random() * 9 }); if (hypot(x - W.player.x, y - W.player.y) < 320) { if (q.n === 9) { W.noise(M9.fall, .1, 500); W.tone(420, M9.fall, 'sawtooth', .05, -330); } else if (q.n === 8) { W.noise(.6, .24, 120); W.noise(.3, .14, 1600); W.tone(48, 1.2, 'sine', .24, -20); W.tone(96, .7, 'sawtooth', .06, -60); W.freeze(q.p === W.player ? .07 : 0); W.noise(.12, .2, 4200); } else if (q.n >= 6) { W.noise(.18, .14, 3200); W.tone(q.n === 6 ? 900 : 300, .25, 'sawtooth', .05, q.n === 6 ? -700 : 900); W.noise(.4, .16, q.n === 6 ? 900 : 500); W.tone(q.n === 6 ? 180 : 60, .35, 'sine', .18, q.n === 6 ? -110 : 140); W.tone(330, .2, 'square', .04, q.n === 6 ? -200 : 200); } else if (q.n === 5) { W.noise(.4, .12, 700); W.tone(70, .45, 'sine', .18, 120); W.tone(220, .5, 'triangle', .06, 260); } else if (q.n === 4) { W.noise(.45, .2, 110); W.noise(.25, .12, 900); W.tone(64, .5, 'sine', .22, -40); W.tone(120, .18, 'square', .05, -80); } else if (q.n === 3) { W.noise(.16, .1, 300); W.tone(58, .28, 'sine', .14, 70); } else if (q.n === 2) { W.noise(.2, .12, 420); W.tone(130, .2, 'sine', .11, -50); } else { W.noise(.12, .14, 170); W.tone(92, .22, 'sine', .14, -46); } W.shake(q.n === 9 ? 1 : q.n === 8 ? 9 : q.n === 4 || q.n >= 6 ? 6 : q.n === 5 ? 4 : 2); if (q.n >= 6 && q.n < 8 && q.p === W.player) W.freeze(.07); } } }
    for (const p of [W.player, ...W.mates.values()]) if (!now.has(p)) p.zsLanded = 0;
  }
  const paint = (g, fn) => { const P = window.PX.pen(g); fn(P); P.flush(); };
  const under = (g, now, W) => {
    const up = W.enemies().filter((e) => e.alive && e.marks && e.marks.zs_lift), flats = W.enemies().some((e) => e.alive && e.marks && e.marks.zs_pinned);
    for (const f of FLOATS) if (!f.tops && ISLE.width) cutTops(g, f); // before anything: the ground that will be lifted
    bendAll(g, 'ground'); // then: the island is bent before anything else is drawn on it
    night(g, W, dusk(W));
    for (const f of FLOATS) { airDraw(g, f, 0); if (f.tops) blocksDraw(g, f); }
    starUnder(g, W);
    for (const f of PITS) pitDraw(g, f, 0); // the pit itself is not darkened: it is the light in the dusk
    const still = [W.player, ...W.mates.values()].filter((p) => p.fruit === 'zushi' && rooted(p));
    if (still.length) paint(g, (P) => { for (const p of still) anchor(P, p); });
    for (const L of LAND) if (L.n === 8 || L.boom) impact(g, W, L);
    if (LAND.length || up.length || flats) paint(g, (P) => {
      for (const L of LAND) { [dent, furrows, furrows, crater, hollow, trench, trench, abyss, hole][L.n - 1](P, L); if (L.n === 9 && !L.boom) { dread(P, L); mark9(P, L.x, L.y, L.t / M9.fall, M9.wu + L.t); } if (L.n === 8) { spires(P, L, 0); pillar(P, L, 0); hoops(P, L, 0); } if (L.n === 4) rubble(P, L); if (L.n === 5) updraft(P, L); }
      for (const e of W.enemies()) if (e.alive && e.marks && e.marks.zs_pinned) { for (const [k, c] of [[1, C.deep], [.72, C.violet]]) for (let i = 0; i < 30; i++) { const a = i / 30 * PI * 2; B(P, e.x + cos(a) * 22 * k, e.y + sin(a) * 9 * k, 2, 1, c); } }
      for (const e of up) { const q = liftAt(e, e.marks.zs_lift); if (q.u < .84) for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2 + q.t * 2; if (i % 4 !== 3) B(P, e.x + cos(a) * 15, e.y + sin(a) * 7, 1, 1, i % 4 ? C.violet : C.pale); } } // the ring of ground that has let go of them
    });
  };
  const over = (g, now, W) => { const pr = W.enemies().filter((e) => e.alive && now - (e.zsPrey || -1e9) < 360); bendAll(g, 'things'); for (const f of PITS) pitDraw(g, f, 1); for (const f of FLOATS) { airDraw(g, f, 1); waves(g, f); flash(g, f, W); } starOver(g, W); if (pr.length) paint(g, (P) => { for (const e of pr) prey(P, e, now); }); if (LAND.some((l) => l.n === 9 && l.t < 1.9)) paint(g, (P) => { for (const l of LAND) if (l.n === 9) { shower(P, l); descend(P, l); } }); const L = blows(W); if (L.length || LAND.length) paint(g, (P) => { for (const l of LAND) [burst, slide, reel, quake, null, wave, wave, hell, blast][l.n - 1]?.(P, l); for (const q of L) { if (q.u < (q.n === 8 ? 1 : .85)) [gather, drag, lure, raise, tremble, aim, (g, w) => aim(g, w, 1), doom, call][q.n - 1](P, q); if (q.n >= 8) { /* the weight comes from the sky, not from the hand */ } else if (q.n === 6) sweep(P, { ...q, d: 30 }); else if (q.n === 7) { /* the pull has no swing: the blade coming home is the picture */ } else if (q.n === 5) { geyser(P, q); rise(P, q); } else if (q.n === 4) column(P, q); else if (q.n === 3) { inward(P, q); hook(P, q); } else if (q.n === 2) { rush(P, q); sweep(P, q); } else { fall(P, q); arc(P, q); } } }); };
  const reset = (p) => { FIELDS.length = 0; METEORS.length = 0; WELLS.length = 0; PITS.length = 0; SKIES.length = 0; FLOATS.length = 0; STARS.length = 0; SHOWS.length = 0; if (p) p.awake = p.awakeCd = 0; }, leave = () => { LAND.length = 0; reset(); };

  const gravityBlade = K.move('Gravity Blade', 'Tap: a blade of weight runs along the ground and throws everyone in its line away. Hold: it runs home instead and drags them to you.', 'zs_z', 200, [Z.wu, Z.act, Z.rec], 22, 55, 7, { parts: 'zs_blade', icon: 'fruit_zushi_z', knock: 1 });
  const jigoku = K.move('Jigoku Tabi', 'A circle where everything weighs many times too much: whoever stands in it is pinned flat, struck four times, and stays heavy for a while after.', 'zs_x', 365, [X.wu, X.act, X.rec], 36, 120, 15, { parts: 'zs_tabi', icon: 'fruit_zushi_x', knock: 1 });
  const meteorMove = K.move('Meteor', 'The ground is marked, and a burning rock as wide as a house comes down on the mark. Whoever is under it is thrown.', 'zs_c', 560, [M9.wu, M9.act, M9.rec], 46, 150, 22, { parts: 'zs_meteor', icon: 'fruit_zushi_c', knock: 1 });
  const narakuMove = K.move('Naraku', 'The island caves into a spiral pit that drags everyone near down to its heart, wrings them, and drops the whole weight on them.', 'zs_w', 420, [N.wu, N.act, N.rec], 40, 120, 14, { parts: 'zs_naraku', icon: 'fruit_zushi_z', knock: 1 });
  const tenchiMove = K.move('Tenchi Gyakuten', 'Down is up: the island breaks into blocks and everyone on them falls into the sky, then all of it comes crashing back.', 'zs_s', 460, [U.wu, U.act, U.rec], 44, 140, 17, { parts: 'zs_tenchi', icon: 'fruit_zushi_x', knock: 1 });

  const hoshiMove = K.move('Hoshi Otoshi', 'A star is pulled out of the sky and comes down on the whole island. Everyone under it is pressed down, then blown away.', 'zs_v', 750, [H.wu, H.act, H.rec], 60, 130, 60, { parts: 'zs_hoshi', icon: 'fruit_zushi_c', knock: 1 });

  K.add({
    id: 'zushi',
    fruit: { name: 'Zushi Zushi no Mi', type: 'Paramecia', rarity: 'legendary', color: '#9a7ae0', dark: '#3b2a72', role: 'Gravity', passive: 'Whoever your gravity holds takes 12% more from you. Stand still and you are rooted: 10% less damage, harder to stagger and to push.', desc: 'A heavy, dark fruit that is hard to lift from the ground. They say whoever eats it decides which way things fall.',
      moves: [gravityBlade, jigoku, meteorMove], awake: [narakuMove, tenchiMove, hoshiMove] },
    casts: {
      // M1, first hit, eight drawings: draw back, weightless at the top, over, contact as the wind-up ends, driven down, held there, settle, stance
      zs_m1: [[0, {}], [.35, { r: [0, 0], l: [3, 5], ang: -40, lean: -1, crouch: 2, wide: 2 }], [.68, { r: [-3, -10], l: [7, 0], ang: -120, lean: -3, crouch: 0, wide: 2, hop: 3 }], [.86, { r: [6, -7], l: [4, 3], ang: -65, lean: 1, crouch: 1, wide: 3, hop: 1 }], [1, { r: [12, 2], l: [-3, 5], ang: 15, lean: 5, crouch: 4, wide: 5 }], [1.3, { r: [9, 10], l: [-5, 4], ang: 68, lean: 6, crouch: 6, wide: 5 }], [2.35, { r: [8, 10], l: [-4, 5], ang: 72, lean: 4, crouch: 4, wide: 4 }], [3, {}]],

      // M1, second hit, eight drawings: the arm goes across, far back, low past the knees, out as the wind-up ends, through and up, held, settle, stance
      zs_m2: [[0, {}], [.35, { r: [-2, 4], l: [4, 4], ang: 150, lean: -2, crouch: 3, wide: 3 }], [.68, { r: [-7, 2], l: [7, 2], ang: 182, lean: -4, crouch: 4, wide: 4 }], [.86, { r: [0, 8], l: [3, 4], ang: 100, lean: 0, crouch: 5, wide: 5 }], [1, { r: [11, 3], l: [-4, 4], ang: 8, lean: 4, crouch: 3, wide: 5 }], [1.3, { r: [12, -2], l: [-7, 3], ang: -32, lean: 6, crouch: 2, wide: 5 }], [2.35, { r: [11, -3], l: [-6, 4], ang: -42, lean: 4, crouch: 2, wide: 4 }], [3, {}]],

      // M1, third hit, eight drawings: the arm comes back, cocked at the hip, shoots out, takes hold as the wind-up ends, is yanked home, held, settle, stance
      zs_m3: [[0, {}], [.35, { r: [-3, 4], l: [5, 3], ang: -5, lean: -2, crouch: 2, wide: 3 }], [.68, { r: [-6, 3], l: [8, 2], ang: 0, lean: -4, crouch: 4, wide: 4 }], [.86, { r: [8, 1], l: [2, 4], ang: 0, lean: 3, crouch: 3, wide: 5 }], [1, { r: [14, 0], l: [-5, 4], ang: -4, lean: 7, crouch: 3, wide: 6 }], [1.3, { r: [-4, 3], l: [6, 1], ang: -35, lean: -6, crouch: 5, wide: 6 }], [2.35, { r: [-5, 4], l: [5, 2], ang: -40, lean: -4, crouch: 4, wide: 5 }], [3, {}]],

      // M1, last hit, eight drawings: both hands come together, lift, hang high off the ground, start down, hit the ground as the wind-up ends, sink into it, rise, stance
      // Z, the push, eight drawings: draw back low, all the way back, wound up, coming round, thrown forward as the wind-up ends, through, held, stance
      zs_z: [[0, {}], [.35, { r: [-5, 2], l: [6, 2], ang: 172, lean: -3, crouch: 4, wide: 4 }], [.68, { r: [-9, 0], l: [9, 0], ang: 190, lean: -5, crouch: 6, wide: 6 }], [.86, { r: [0, 6], l: [4, 3], ang: 100, lean: 0, crouch: 6, wide: 6 }], [1, { r: [14, 0], l: [-6, 3], ang: 0, lean: 7, crouch: 4, wide: 7 }], [1.3, { r: [11, -6], l: [-8, 3], ang: -55, lean: 6, crouch: 3, wide: 7 }], [2.35, { r: [10, -6], l: [-7, 4], ang: -62, lean: 4, crouch: 2, wide: 6 }], [3, {}]],

      // Z, the pull, eight drawings: (already drawing back) reach out, reach far, hold on, strain, haul it home as the wind-up ends, lean back, held, stance
      zs_zp: [[0, {}], [.3, { r: [6, 1], l: [3, 3], ang: 0, lean: 2, crouch: 3, wide: 4 }], [.55, { r: [13, -1], l: [6, 1], ang: -4, lean: 5, crouch: 4, wide: 6 }], [.82, { r: [14, -2], l: [9, 0], ang: -8, lean: 6, crouch: 6, wide: 7 }], [1, { r: [-4, 3], l: [-1, 2], ang: -30, lean: -6, crouch: 6, wide: 7 }], [1.3, { r: [-9, 2], l: [-4, 2], ang: -48, lean: -8, crouch: 5, wide: 7 }], [2.35, { r: [-8, 3], l: [-3, 3], ang: -52, lean: -5, crouch: 4, wide: 5 }], [3, {}]],

      // X, eight drawings: gather, both hands rise, held high off the ground, coming down, driven at the ground as the wind-up ends, leaning the whole weight on it, held, stance
      // awakened Z, eight drawings: gather low, hands to the ground, tear it upward, both high and straining, gripping the air, wrenched down as the wind-up ends, held down with all the weight, stance
      zs_w: [[0, {}], [.3, { r: [7, 9], l: [6, 9], ang: 80, lean: 4, crouch: 9, wide: 8 }], [.62, { r: [4, -11], l: [3, -10], ang: -92, lean: -4, crouch: 1, wide: 6, hop: 4 }], [.86, { r: [0, -13], l: [5, -12], ang: -110, lean: -6, crouch: 2, wide: 7, hop: 5 }], [1, { r: [12, 7], l: [9, 7], ang: 60, lean: 8, crouch: 9, wide: 9 }], [1.35, { r: [11, 11], l: [8, 11], ang: 82, lean: 9, crouch: 11, wide: 9 }], [2.45, { r: [11, 10], l: [8, 10], ang: 80, lean: 7, crouch: 9, wide: 8 }], [3, {}]],

      // awakened X, eight drawings: crouch, hands low, palms turn up, both arms flung high as the blocks break loose, straining, holding it all up, brought down, stance
      zs_s: [[0, {}], [.3, { r: [8, 9], l: [6, 10], ang: 85, lean: 3, crouch: 10, wide: 8 }], [.62, { r: [9, 4], l: [7, 5], ang: 20, lean: 0, crouch: 8, wide: 8 }], [1, { r: [5, -13], l: [-4, -12], ang: -80, lean: -5, crouch: 0, wide: 7, hop: 5 }], [1.4, { r: [6, -14], l: [-5, -13], ang: -88, lean: -6, crouch: 1, wide: 8, hop: 3 }], [2.2, { r: [5, -12], l: [-4, -12], ang: -90, lean: -4, crouch: 2, wide: 8 }], [2.6, { r: [10, 6], l: [8, 7], ang: 65, lean: 6, crouch: 8, wide: 8 }], [3, {}]],

      // awakened C: look up, the hand rises to the sky, held on tiptoe calling, clenched, dragged down as the wind-up ends, pointed at the island, held, stance
      zs_v: [[0, {}], [.2, { r: [3, -6], l: [3, 4], ang: -75, lean: -2, crouch: 2, wide: 4 }], [.45, { r: [1, -14], l: [-4, 4], ang: -92, lean: -4, crouch: 0, wide: 5, hop: 3 }], [.82, { r: [0, -15], l: [-5, 3], ang: -102, lean: -5, crouch: 0, wide: 6, hop: 5 }], [1, { r: [12, 4], l: [-5, 4], ang: 40, lean: 6, crouch: 6, wide: 8 }], [1.4, { r: [13, 7], l: [-6, 4], ang: 55, lean: 8, crouch: 9, wide: 8 }], [2.5, { r: [12, 7], l: [-5, 4], ang: 55, lean: 6, crouch: 8, wide: 7 }], [3, {}]],

      zs_x: [[0, {}], [.3, { r: [4, 1], l: [5, 2], ang: -65, lean: -1, crouch: 4, wide: 4 }], [.62, { r: [1, -12], l: [3, -11], ang: -92, lean: -3, crouch: 0, wide: 4, hop: 5 }], [.86, { r: [6, -9], l: [6, -8], ang: -40, lean: 0, crouch: 1, wide: 5, hop: 3 }], [1, { r: [13, 4], l: [9, 4], ang: 45, lean: 6, crouch: 5, wide: 8 }], [1.35, { r: [12, 9], l: [9, 9], ang: 75, lean: 7, crouch: 9, wide: 8 }], [2.45, { r: [12, 8], l: [9, 8], ang: 72, lean: 6, crouch: 8, wide: 7 }], [3, {}]],

      // C, eight drawings: look up, the hand rises, high over the head, held on tiptoe calling, starts down, points at the mark as the wind-up ends, held, stance
      zs_c: [[0, {}], [.28, { r: [3, -4], l: [3, 4], ang: -70, lean: -1, crouch: 2, wide: 3 }], [.55, { r: [2, -13], l: [-3, 4], ang: -90, lean: -3, crouch: 0, wide: 4, hop: 2 }], [.82, { r: [0, -14], l: [-4, 3], ang: -100, lean: -4, crouch: 0, wide: 5, hop: 4 }], [1, { r: [13, -1], l: [-5, 4], ang: -5, lean: 5, crouch: 3, wide: 6 }], [1.35, { r: [14, 3], l: [-6, 4], ang: 20, lean: 6, crouch: 4, wide: 6 }], [2.4, { r: [12, 3], l: [-5, 4], ang: 20, lean: 4, crouch: 3, wide: 5 }], [3, {}]],

      // Gravity Lift, eight drawings: down, lower, all the way down behind, coming under, up through them as the wind-up ends, high above the head, held, stance
      zs_h: [[0, {}], [.35, { r: [-2, 6], l: [4, 5], ang: 120, lean: 0, crouch: 4, wide: 4 }], [.68, { r: [-7, 8], l: [7, 4], ang: 152, lean: 1, crouch: 7, wide: 6 }], [.86, { r: [3, 10], l: [4, 5], ang: 80, lean: 4, crouch: 7, wide: 6 }], [1, { r: [12, -1], l: [-3, 4], ang: -30, lean: 2, crouch: 2, wide: 5 }], [1.3, { r: [5, -12], l: [3, -9], ang: -95, lean: -3, crouch: 0, wide: 4, hop: 4 }], [2.35, { r: [4, -11], l: [2, -8], ang: -100, lean: -2, crouch: 0, wide: 4, hop: 1 }], [3, {}]],

      zs_m4: [[0, {}], [.3, { r: [4, 2], l: [6, 3], ang: -50, lean: -1, crouch: 4, wide: 3 }], [.62, { r: [0, -11], l: [3, -10], ang: -100, lean: -3, crouch: 0, wide: 3, hop: 7 }], [.85, { r: [3, -10], l: [5, -9], ang: -70, lean: -1, crouch: 0, wide: 4, hop: 5 }], [1, { r: [10, 8], l: [8, 8], ang: 45, lean: 6, crouch: 6, wide: 7 }], [1.35, { r: [8, 12], l: [6, 12], ang: 80, lean: 7, crouch: 8, wide: 7 }], [2.4, { r: [7, 11], l: [5, 11], ang: 78, lean: 5, crouch: 6, wide: 6 }], [3, {}]],
    },
    status: { zs_star: { hold: true, max: 2.2, slow: .4, shape: crushed }, zs_sky: { hold: true, max: 2.4, slow: .4, shape: skyward }, zs_sink: { hold: true, max: 2.4, slow: .4, shape: sunk, tick: slid(1) }, zs_thud: { slow: .6, shape }, zs_tip: { slow: .6, shape: tip }, zs_tug: { slow: .6, shape: yank, tick: drag3 }, zs_flat: { slow: .45, shape: flat }, zs_lift: { hold: true, max: 2, slow: .6, shape: floating, draw: aloft }, zs_shoved: { slow: .5, shape: swept, tick: slid(1), draw: cut }, zs_drawn: { slow: .5, shape: swept, tick: slid(-1), draw: cut }, zs_pinned: { hold: true, max: 2, slow: .45, shape: pinned, draw: held }, zs_heavy: { slow: .45, shape: heavied, draw: weighed }, zs_blasted: { hold: true, max: 2, slow: .5, shape: blasted, tick: slid(1) } },
    run: { 'cast:zs_z': blade, 'cast:zs_zp': blade, 'cast:zs_x': tabi, 'cast:zs_c': meteor, 'cast:zs_w': naraku, 'cast:zs_s': tenchi, 'cast:zs_v': hoshi }, cast: () => true, sound: () => true,
    attack, hit, deal, hurt, stat, world, under, over, zoom, reset, leave, style: 'Gravity', gear: wake, tick: awakeTick, pack: (p) => [p.awake > 0 ? 1 : 0],
    hud: (p, F, W) => { const max = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < max && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`, // names that start with fruit_ are shown as written: on the fruit c and d are its own two purples (dark purple outline, not black); in the move bar k is the fruit's colour
    icons: {
      fruit_zushi: ['....dd...', '...de.ee.', '..ddddd..', '.dccwccd.', 'dcwdddccd', 'dcwdwcdcd', 'dccddddcd', '.dccccdd.', '..ddddd..'], // a heavy purple fruit with its swirl
      fruit_zushi_z: ['..kkw....', '....kkw..', 'kkk..kww.', '......kww', '.kkkk.kww', '......kww', 'kkk..kww.', '....kkw..', '..kkw....'], // the blade of weight, running
      fruit_zushi_x: ['k...w...k', 'kk.kwk.kk', '.kkkwkkk.', '..k.w.k..', '..kwwwk..', '...kwk...', '.k..w..k.', 'wwkkkkkkw', '.kkkkkkk.'], // everything pressed to the ground
      fruit_zushi_c: ['w........', '.w..w....', '..kwk....', '.w.kwkk..', '..kwwwkk.', '...kwkkkk', '...kkkkkk', '....kkkk.', '.....kk..'], // the stone coming down
    },
  });
})();
