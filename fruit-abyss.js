// Mare dei Sogni: the Yami Yami no Mi (name: Nick), with a darkness of our own that takes things in. Everything of this fruit goes in this file (and in files whose names begin with fruit-abyss-), through FRUITKIT.add: see docs/fruits/abyss.md
// Built one move at a time, each one shown to Nick before the next. So far: the basic attack, four hits, Z (Void Grip), X (Event Horizon) and C (Supernova).
// 1 = a dark-wrapped blow from above · 2 = the same back the other way · 3 = a black lash that tugs them in · 4 = the ground turns into a hole and a great black one opens over it
// No weapon of its own: the strike is made with whatever is in the hand, or with the bare hand. Rules first, drawing below.
'use strict';
(() => {
  const K = window.FRUITKIT; if (!K) return;
  const { PI, sin, cos, atan2, round, min, max, abs, hypot, sqrt } = Math, clamp = (v, a, b) => max(a, min(b, v)), rnd = (i) => { const v = sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };

  // ================= rules =================
  // built = hits in the chain · slow = the whole blow takes this many times the weapon's own · lashReach, tug, near, drag = the third hit (how far, pixels dragged at most, never closer than, seconds) · last* = the fourth
  const CFG = { slow: 1.15, built: 4, gunReach: 36, lashReach: 72, lashArc: 60, tug: 34, near: 22, drag: .2, lastReach: 68, lastArc: 130, last: 1.45, lastStag: 30, lastSlow: 1.3, mark: .8, up: .7, burning: 2 };
  function attack(kind, p) {
    if (kind !== 'light') return; // the other attacks stay the weapon's own
    const n = p.combo % CFG.built, L = p.wb.prof.light, A = p.wb.set.light, base = { ...L[n % L.length], ...A[n % A.length].mv }, q = (p.wb.set.tempo || 1) * CFG.slow * (n === 3 ? CFG.lastSlow : 1);
    const mv = { ...base, m: base.m ?? 1, wu: base.wu * q, act: base.act * q, rec: base.rec * q, stam: (base.stam || 0) * (p.wb.stamMul || 1), arc: max(90, base.arc || p.wb.prof.arc || 100), sweep: 1, ab: n + 1, jetBlow: 1 }; // jetBlow: the common white trail stays away, this blow leaves its own
    if (p.wb.prof.ranged) mv.range = CFG.gunReach;
    if (n === 2) { mv.range = max(CFG.lashReach, mv.range || p.wb.range || 0); mv.arc = CFG.lashArc; mv.sweep = 0; mv.knock = 1; delete mv.radius; delete mv.hits; } // no push: the tug is the only movement
    if (n === 3) { mv.m = max(CFG.last, base.m || 1); mv.stag = (base.stag || 0) + CFG.lastStag; mv.arc = CFG.lastArc; mv.sweep = 0; mv.range = max(CFG.lastReach, mv.range || p.wb.range || 0); mv.knock = 1; delete mv.radius; delete mv.hits; }
    return { cast: 'ab_m' + (n + 1), mv, atk: p.wb.old };
  }
  // ---------- Z, Void Grip: a hole opens in your palm, drags one enemy into your hand, and you crush them ----------
  // reach, arc = who can be taken · drag = most pixels dragged · near = where they stop · pull = seconds on the way · crush = seconds after the wind-up when the blow comes · held = how long they cannot act · first = the share of the damage that takes hold
  const Z = { wu: .34, act: .55, rec: .38, reach: 140, arc: 120, drag: 120, near: 22, pull: .26, crush: .4, held: 1, first: .15 };
  const HOLDS = new WeakMap(); // the move -> who it has
  const still = (t) => t.def && (t.def.figure || t.def.king); // nothing drags or lifts the Admiral or a Sea King
  function pick(p, W) {
    const ok = (t) => { const d = hypot(t.x - p.x, t.y - p.y); let a = Math.atan2(t.y - p.y, t.x - p.x) - p.face; a = Math.atan2(sin(a), cos(a)); return d < Z.reach + t.r && (abs(a) < Z.arc * PI / 360 || d < 30); };
    const L = W.targets(); if (p.lock && L.includes(p.lock) && ok(p.lock)) return p.lock;
    return L.filter(ok).sort((a, b) => hypot(a.x - p.x, a.y - p.y) - hypot(b.x - p.x, b.y - p.y))[0] || null;
  }
  function grip(p, m, dt, W) {
    if (p.t < m.wu) return;
    if (!m.sent) {
      m.sent = 1; const t = pick(p, W); HOLDS.set(m, t);
      if (t) { p.face = Math.atan2(t.y - p.y, t.x - p.x); W.damage(t, { ...m, m: Z.first, stag: 0, knock: 1, zg: 1 }, p.face); }
    }
    const t = HOLDS.get(m); // m.x = where they are from the pirate: friends draw from it
    m.x = t && t.alive ? [round(t.x - p.x), round(t.y - p.y)] : m.x || [round(cos(p.face) * 80), round(sin(p.face) * 60)];
    if (!m.done && p.t >= m.wu + Z.crush) { m.done = 1; if (t && t.alive) W.damage(t, { ...m, m: 1 - Z.first, knock: 70, zg: 2 }, Math.atan2(t.y - p.y, t.x - p.x)); }
  }

  // ---------- X, Event Horizon: the ground becomes one wide hole. They sink, are drawn to the middle, and it shuts on them ----------
  // rx, ry = the pool · reach / ahead = after a locked enemy, or without one · shut = seconds it stays open · first = share of the damage on stepping in, the rest when it shuts · tug = most pixels drawn inward
  const X = { wu: .5, act: .25, rec: .4, rx: 92, ry: 52, reach: 190, ahead: 100, shut: 1.5, first: .15, tug: 60 };
  const FIELDS = []; // the pools of this pirate that are still open: only the owner strikes with them
  const inside = (f, t) => { const R = f.R || X; return ((t.x - f.x) / (R.rx + t.r)) ** 2 + ((t.y - f.y) / (R.ry + t.r * .6)) ** 2 <= 1; };
  // X, and awakened X, open where a locked enemy stands, or ahead: R = the rules of the one that is cast
  const opens = (R) => (p, m, dt, W) => {
    if (p.t < m.wu) { // the mark follows a locked enemy until the palm hits the ground
      const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < R.reach ? p.lock : null;
      m.x = L ? [round(L.x - p.x), round(L.y - p.y)] : [round(cos(p.face) * R.ahead), round(sin(p.face) * R.ahead * .8)];
    } else if (!m.sent) { m.sent = 1; FIELDS.push({ R, x: p.x + m.x[0], y: p.y + m.x[1], t: 0, got: new Set(), m: { ...m } }); }
  };
  const horizon = opens(X);
  function drink(W, dt) {
    for (let i = FIELDS.length - 1; i >= 0; i--) {
      const f = FIELDS[i], R = f.R; f.t += dt; const shut = f.t >= R.shut;
      for (const t of W.targets()) {
        if (!inside(f, t)) continue; const ang = Math.atan2(t.y - f.y, t.x - f.x);
        if (shut) W.damage(t, { ...f.m, m: 1 - R.first, knock: 1, zx: R.toss ? 3 : 2 }, ang);
        else if (!f.got.has(t)) { f.got.add(t); W.damage(t, { ...f.m, m: R.first, stag: 0, knock: 1, zx: 1, tug: R.tug, pool: [f.x, f.y, R.shut - f.t] }, ang); }
      }
      if (shut) FIELDS.splice(i, 1);
    }
  }

  // ---------- C, Supernova: a great black hole gathers them up, then throws back everything it has taken ----------
  // pull = seconds it draws in before it bursts · rx, ry = the blast · tug = most pixels drawn in · first = share of the damage on being caught · fed = the most swallows kept, each = more damage for each
  const N = { wu: 1.5, act: .3, rec: .8, reach: 210, ahead: 120, pull: .7, rx: 125, ry: 72, tug: 90, first: .1, push: 90, down: 1, fed: 5, each: .08 };
  const STARS = [];
  const within = (f, t) => ((t.x - f.x) / (N.rx + t.r)) ** 2 + ((t.y - f.y) / (N.ry + t.r * .6)) ** 2 <= 1;
  const feed = (p) => { p.abFed = min(N.fed, (p.abFed || 0) + 1); };
  function nova(p, m, dt, W) {
    if (p === W.player) { const k = clamp(p.t / 1.1, 0, 1); p.cmy = -200 * k * k * (3 - 2 * k); } // the camera looks up at what is growing over the head
    if (p.t < m.wu) {
      const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < N.reach ? p.lock : null;
      m.x = L ? [round(L.x - p.x), round(L.y - p.y)] : [round(cos(p.face) * N.ahead), round(sin(p.face) * N.ahead * .8)];
    } else if (!m.sent && p.t >= m.wu + m.act) { m.sent = 1; STARS.push({ x: p.x + m.x[0], y: p.y + m.x[1], t: 0, got: new Set(), fed: p.abFed || 0, m: { ...m } }); p.abFed = 0; }
  }
  function collapse(W, dt) {
    for (let i = STARS.length - 1; i >= 0; i--) {
      const f = STARS[i]; f.t += dt; const boom = f.t >= N.pull;
      for (const t of W.targets()) {
        if (!within(f, t)) continue; const ang = Math.atan2(t.y - f.y, t.x - f.x);
        if (boom) W.damage(t, { ...f.m, m: (1 - N.first) * (1 + N.each * f.fed), knock: N.push, zc: 2 }, ang);
        else if (!f.got.has(t)) { f.got.add(t); W.damage(t, { ...f.m, m: N.first, stag: 0, knock: 1, zc: 1, pool: [f.x, f.y, N.pull - f.t] }, ang); }
      }
      if (boom) STARS.splice(i, 1);
    }
  }
  const pack = (p) => [p.abFed || 0, p.awake > 0 ? 1 : 0];

  // ================= the Awakening: the form key at full mastery. 20 s awake, then 60 s of rest (as the Ice). New moves on the keys, built one at a time: all three built =================
  const AWAKE = { time: 20, cd: 60 };
  const awakeOf = (q, me) => (q === me ? q.awake > 0 : !!(q.fk && q.fk[1]));
  function wake(p, W) {
    if (p.awake > 0 || p.state === 'dead') return true;
    const max = (window.COMBAT.FRUITS.abyss.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Darkness mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return true; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', '#e2c4ff', true); W.shake(10); W.noise(1.1, .22, 140); W.tone(46, .9, 'sine', .2, -14); [220, 165, 110].forEach((f, i) => W.tone(f, .5, 'sawtooth', .05, -60, i * .09));
    LAND.push({ x: p.x, y: p.y, n: 6, t: 0, life: .5, sd: Math.random() * 9 });
    return true;
  }
  function tick(p, dt) { if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt); }

  // ---------- Z awakened, Black Tide: a wave of dark full of hands rears up and rolls over them, carries them off and breaks ----------
  // far = how far it rolls · fly = seconds it rolls · side = how far to each side it takes · blast = how wide it breaks · path / burst = shares of its damage
  const TIDE = { wu: .6, act: .3, rec: .4, from: 20, far: 230, fly: 1, side: 52, blast: 86, path: .6, burst: .5, gone: .5 };
  const tideAt = (f) => { const k = clamp(f.t / TIDE.fly, 0, 1), d = TIDE.from + TIDE.far * k * k * (2 - k); return { x: f.x + cos(f.a) * d, y: f.y + sin(f.a) * d, d }; };
  const SURGE = []; // this pirate's own waves: only the owner strikes with them
  const TIDES = []; // every wave that is seen
  function surge(W, dt) {
    for (let i = SURGE.length - 1; i >= 0; i--) {
      const f = SURGE[i]; f.t += dt; const q = tideAt(f), end = f.t >= TIDE.fly;
      for (const t of W.targets()) {
        const along = (t.x - f.x) * cos(f.a) + (t.y - f.y) * sin(f.a), across = (t.y - f.y) * cos(f.a) - (t.x - f.x) * sin(f.a);
        if (!f.got.has(t) && along > 0 && along < q.d + 34 + t.r && abs(across) < TIDE.side + t.r) { f.got.add(t); W.damage(t, { ...f.m, m: TIDE.path, knock: 1, zt: 1, carry: [round(max(0, TIDE.from + TIDE.far + 16 - along)), TIDE.fly - f.t, f.a] }, f.a); }
        if (end && hypot(t.x - q.x, t.y - q.y) < TIDE.blast + t.r) W.damage(t, { ...f.m, m: TIDE.burst, knock: 80, zt: 2 }, Math.atan2(t.y - q.y, t.x - q.x));
      }
      if (end) SURGE.splice(i, 1);
    }
  }
  function tide(p, m, dt, W) {
    if (p.t < m.wu || m.sent) return; m.sent = 1;
    const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < TIDE.far + 60 ? p.lock : null; if (L) p.face = Math.atan2(L.y - p.y, L.x - p.x);
    SURGE.push({ x: p.x, y: p.y, a: p.face, t: 0, got: new Set(), m: { ...m } });
  }
  // the waves that are seen: one for whoever is casting, mine or a friend's
  function seeTides(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:ab_tide' && !p.away ? p.move : null, on = !!m && p.t >= m.wu;
      if (on && !p.abTide) { TIDES.push({ x: p.x, y: p.y, a: p.face, t: p.t - m.wu, mine: p === W.player, who: p }); if (hypot(p.x - W.player.x, p.y - W.player.y) < 420) { W.noise(1.3, .24, 220); W.noise(.8, .14, 900); W.tone(52, 1.1, 'sine', .2, -12); W.tone(180, .8, 'sawtooth', .06, -130); W.shake(9); } }
      p.abTide = on;
    }
    for (let i = TIDES.length - 1; i >= 0; i--) {
      const f = TIDES[i], was = f.t; f.t += dt; if (f.t < .08 && f.who.move) f.a = f.who.face; // a locked enemy turns the pirate as it goes
      if (was < TIDE.fly && f.t >= TIDE.fly) { const q = tideAt(f); LAND.push({ x: q.x, y: q.y, n: 6, t: 0, life: .5, sd: Math.random() * 9 }); if (hypot(q.x - W.player.x, q.y - W.player.y) < 420) { W.noise(.9, .3, 110); W.noise(.4, .16, 1600); W.tone(38, 1, 'sine', .28, -14); W.shake(16); if (f.mine) W.freeze(.1); } }
      if (f.t > TIDE.fly + TIDE.gone) TIDES.splice(i, 1);
    }
  }
  // its drawings are painted ahead of time (tools/make_tide.py): 5 rising, 16 rolling, 7 breaking; the body in the first row goes behind whoever is caught, the claws of the second in front
  const pic = () => (typeof Image === 'function' ? new Image() : {}); // the check_*.js tools load this file without a browser
  const SHEET = pic(); SHEET.src = 'fx/abyss-tide.png';
  const FW = 200, FH = 170, FX0 = 96, FY0 = 134;
  function tideDraw(g, f, row) {
    if (!SHEET.width) return;
    const n = f.t >= TIDE.fly ? 21 + min(6, Math.floor((f.t - TIDE.fly) / TIDE.gone * 7)) : f.t < .25 ? Math.floor(f.t / .05) : 5 + Math.floor((f.t - .25) * 24) % 16;
    const q = tideAt(f), flip = cos(f.a) < -.01, sm = g.imageSmoothingEnabled;
    g.save(); g.imageSmoothingEnabled = false; g.translate(round(q.x / 2) * 2, round(q.y / 2) * 2); if (flip) g.scale(-1, 1); g.drawImage(SHEET, n * FW, row * FH, FW, FH, -FX0 * 2, -FY0 * 2, FW * 2, FH * 2); g.restore(); g.imageSmoothingEnabled = sm;
  }
  function things(add, g, now, W) {
    for (const f of TIDES) { const q = tideAt(f); add(q.y - 30, () => tideDraw(g, f, 0), f); add(q.y + 26, () => tideDraw(g, f, 1), f); }
    for (const f of CROWNS) { add(f.y - CROWN.ry - 14, () => crownDraw(g, f, 0), f); add(f.y + CROWN.ry * .6, () => crownDraw(g, f, 1), f); }
  }
  // ---------- X awakened, Fang Crown: a wider hole, a crown of fangs rises round it and shuts over whoever it has ----------
  // the rules as X's; bite = seconds the fangs take to meet, ending as it shuts · gone = seconds to sink back
  const CROWN = { wu: .6, act: .3, rec: .4, rx: 132, ry: 66, reach: 200, ahead: 115, shut: 1.8, first: .15, tug: 80, toss: 1, rise: .45, bite: .24, gone: .45 };
  const CROWNS = []; // every crown that is seen, mine or a friend's
  function seeCrowns(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:ab_crown' && !p.away ? p.move : null, on = !!(m && p.t >= m.wu && m.x);
      if (on && !p.abCrown) { const f = { x: p.x + m.x[0], y: p.y + m.x[1], t: p.t - m.wu, mine: p === W.player }; CROWNS.push(f); if (hypot(f.x - W.player.x, f.y - W.player.y) < 420) { W.noise(.9, .24, 120); W.noise(.6, .14, 800); W.tone(60, 1.6, 'sine', .24, -24); W.tone(200, .9, 'sawtooth', .06, -150); W.shake(10); } }
      p.abCrown = on;
    }
    for (let i = CROWNS.length - 1; i >= 0; i--) {
      const f = CROWNS[i], was = f.t; f.t += dt;
      if (was < CROWN.shut && f.t >= CROWN.shut) { LAND.push({ x: f.x, y: f.y, n: 6, t: 0, life: .5, sd: Math.random() * 9 }); if (hypot(f.x - W.player.x, f.y - W.player.y) < 420) { W.noise(.7, .3, 130); W.noise(.4, .2, 2200); W.tone(40, 1.1, 'sine', .3, -14); W.tone(130, .6, 'sawtooth', .09, -90); W.shake(18); if (f.mine) W.freeze(.16); } }
      if (f.t > CROWN.shut + CROWN.gone) CROWNS.splice(i, 1);
    }
  }
  // painted ahead of time (tools/make_crown.py): 8 rising, 16 standing, 6 closing, 7 sinking; the first row goes behind whoever is inside, the second in front
  const TEETH = pic(); TEETH.src = 'fx/abyss-crown.png';
  const CW = 200, CH = 170, CX0 = 100, CY0 = 122;
  function crownDraw(g, f, row) {
    if (!TEETH.width) return;
    const t = f.t, bite = CROWN.shut - CROWN.bite;
    const n = t >= CROWN.shut ? 30 + min(6, Math.floor((t - CROWN.shut) / CROWN.gone * 7)) : t >= bite ? 24 + min(5, Math.floor((t - bite) / CROWN.bite * 6)) : t < CROWN.rise ? Math.floor(t / CROWN.rise * 8) : 8 + Math.floor((t - CROWN.rise) * 18) % 16;
    const sm = g.imageSmoothingEnabled; g.save(); g.imageSmoothingEnabled = false; g.drawImage(TEETH, n * CW, row * CH, CW, CH, round(f.x / 2) * 2 - CX0 * 2, round(f.y / 2) * 2 - CY0 * 2, CW * 2, CH * 2); g.restore(); g.imageSmoothingEnabled = sm;
  }

  // ---------- C awakened, Black Sun: a sun of darkness as wide as the island rises over it, drags the land and everyone up into itself, falls in on itself and bursts (Nick: island level) ----------
  // reach = how far it takes on Dawn Island (all of it), away = elsewhere · grow = seconds to full size · engulf, black = when it starts to swallow everything, and when nothing but dark is left · hold = until it explodes · first = share of the damage on being taken · view = how far the camera draws back
  const SUN = { wu: 1.3, act: .4, rec: .7, reach: 1200, away: 330, ahead: 90, high: 208, grow: 1.2, engulf: 2.3, black: 3, hold: 4.1, gone: 2, first: .2, view: 2.5 };
  const SUNS = []; // every sun that is seen
  const PULLS = []; // this pirate's own: only the owner strikes with them
  const dawnOf = (W) => { const P = W.place(); return P && P.id === 'dawn' ? P : null; };
  function blacksun(p, m, dt, W) {
    if (p.t < m.wu || m.sent) return; m.sent = 1;
    const P = dawnOf(W), L = window.PLACES, x = P ? P.w * L.TS / 2 : p.x + cos(p.face) * SUN.ahead, y = P ? P.h * L.TS / 2 : p.y + sin(p.face) * SUN.ahead;
    m.x = [round(x - p.x), round(y - p.y)];
    PULLS.push({ x, y, x0: p.x, y0: p.y, dawn: !!P, t: 0, got: new Set(), m: { ...m } });
  }
  function pulls(W, dt) {
    for (let i = PULLS.length - 1; i >= 0; i--) {
      const f = PULLS[i]; f.t += dt; const boom = f.t >= SUN.hold;
      if (!boom && f.t >= SUN.grow * .5) for (const t of W.targets()) {
        if (f.got.has(t) || hypot(t.x - f.x0, t.y - f.y0) - t.r > (f.dawn ? SUN.reach : SUN.away) || !(f.dawn || W.clear(f.x0, f.y0, t.x, t.y))) continue;
        f.got.add(t); W.damage(t, { ...f.m, m: SUN.first, stag: 0, knock: .1, uid: {}, zs: 1, pool: [f.x, f.y, SUN.hold - f.t] }, Math.atan2(t.y - f.y0, t.x - f.x0));
      }
      if (boom) { for (const t of f.got) if (t.alive !== false && W.targets().includes(t)) W.damage(t, { ...f.m, m: 1 - SUN.first, knock: 90, uid: {}, zs: 2 }, Math.atan2(t.y - f.y, t.x - f.x)); PULLS.splice(i, 1); }
    }
  }
  const heard = (f, W) => hypot(f.x0 - W.player.x, f.y0 - W.player.y) < 1200;
  function seeSuns(W, dt) {
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:ab_sun' && !p.away ? p.move : null, on = !!(m && p.t >= m.wu && m.x);
      if (m && p.t < m.wu && heard({ x0: p.x, y0: p.y }, W)) { if (!p.abRise) { W.noise(m.wu, .18, 180); W.tone(28, m.wu + 1, 'sine', .24, 40); W.tone(55, m.wu, 'sawtooth', .08, 200); } p.abRise = 1; W.shake(2 + round(5 * p.t / m.wu)); } else p.abRise = 0;
      if (on && !p.abSun) { const f = { x: p.x + m.x[0], y: p.y + m.x[1], x0: p.x, y0: p.y, big: dawnOf(W) ? 1 : .5, mine: p === W.player, t: p.t - m.wu }; SUNS.push(f); if (heard(f, W)) { W.shake(14); W.noise(2.4, .22, 90); W.tone(34, 2.6, 'sine', .28, -8); W.tone(90, 2.4, 'sawtooth', .08, 120); } }
      p.abSun = on;
    }
    for (let i = SUNS.length - 1; i >= 0; i--) {
      const f = SUNS[i], was = f.t; f.t += dt; const near = heard(f, W);
      if (near && f.t > SUN.grow && f.t < SUN.engulf) W.shake(6);
      for (const at of [1.3, 1.8]) if (near && was < at && f.t >= at) { W.noise(.4, .14, 700); W.tone(60 + at * 20, .4, 'sine', .14, -20); }
      if (near && was < SUN.engulf && f.t >= SUN.engulf) { W.noise(1, .26, 160); W.tone(200, 1, 'sawtooth', .1, -180); W.shake(16); }
      if (near && was < SUN.black && f.t >= SUN.black) W.tone(28, 1.1, 'sine', .3, 10); // silence but for one low note in the dark
      if (near && f.t > SUN.hold - .35 && f.t < SUN.hold) W.shake(5 + round((f.t - SUN.hold + .35) * 40));
      if (near && was < SUN.hold && f.t >= SUN.hold) { W.noise(2.2, .4, 60); W.noise(1, .3, 900); W.noise(.5, .28, 3800); W.tone(28, 2.2, 'sine', .4, -12); W.tone(90, 1.2, 'sawtooth', .14, -70); W.tone(600, .5, 'square', .06, -560); W.shake(36); if (f.mine) W.freeze(.25); }
      for (const at of [.3, .55, .85, 1.2]) if (near && was < SUN.hold + at && f.t >= SUN.hold + at) { W.noise(.7, .24, 110 + at * 200); W.tone(44, .6, 'sine', .22, -16); W.shake(round(28 - at * 14)); }
      if (f.t > SUN.hold + SUN.gone) SUNS.splice(i, 1);
    }
  }
  // painted ahead of time (tools/make_sun.py): 10 growing, 16 turning, 6 falling in
  const ORB = pic(); ORB.src = 'fx/abyss-sun.png';
  const sunAt = (f) => ({ x: round(f.x / 2) * 2, y: round((f.y - SUN.high * f.big) / 2) * 2 });
  function sunDraw(g, f) {
    const t = f.t; if (!ORB.width || t >= SUN.black) return;
    const n = t < SUN.grow ? Math.floor(t / SUN.grow * 10) : 10 + Math.floor((t - SUN.grow) * 16) % 16;
    const { x, y } = sunAt(f), w = round(300 * f.big) * 2, sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(ORB, n * 300, 0, 300, 300, x - w / 2, y - w / 2, w, w); g.imageSmoothingEnabled = sm;
  }
  // a slab of ground torn loose, seen from the same side as the land: grass on top, rock under it. Painted once for each size
  const SLABS = new Map();
  function slab(r, sd) {
    const key = r * 100 + sd; let c = SLABS.get(key); if (c) return c;
    c = document.createElement('canvas'); c.width = r * 2 + 6; c.height = round(r * 2.1) + 6; const g = c.getContext('2d'), cx = r + 3, cy = round(r * .5) + 3;
    const put = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    const edge = (x) => sqrt(max(0, 1 - ((x - cx) / r) ** 2)), jag = (x, k) => (rnd(sd * 31 + Math.floor(x / 3) * k) - .5);
    for (let x = cx - r; x <= cx + r; x++) {
      const u = 1 - abs(x - cx) / r, top = round(cy - edge(x) * r * .42 + jag(x, 3) * 2), mid = round(cy + edge(x) * r * .38 + jag(x, 5) * 2), low = round(mid + u * r * (.7 + jag(x, 7) * .8) + 1);
      for (let y = mid; y <= low; y++) put(x, y, rnd(x * 7 + round(y / 3) * 13 + sd) > .8 ? '#c09868' : x > cx + r * .2 ? '#6e4a3c' : '#96684c');
      for (let y = top; y <= mid; y++) { const v = rnd(x * 3 + y * 17 + sd); put(x, y, y >= mid - 1 ? '#3f5c2a' : v > .9 ? '#8fb85a' : v > .55 ? '#678f43' : '#587f3a'); }
      put(x, top - 1, '#b45cf0'); put(x, low + 1, '#b45cf0'); put(x, low + 2, '#4a1478');
    }
    SLABS.set(key, c); return c;
  }
  // the island comes up in pieces: each tears off, turns toward the sun and is gone into its edge
  function torn(g, f) {
    const t = f.t; if (t < .5) return; const s = sunAt(f), sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false;
    const lay = (c, x, y) => g.drawImage(c, round((x - c.width) / 2) * 2, round((y - c.height * .5) / 2) * 2, c.width * 2, c.height * 2);
    if (t >= SUN.hold) { // the burst gives it all back: it is flung out over the island and comes down
      for (let i = 0; i < 34; i++) { const v = (t - SUN.hold - .1) / (.8 + .45 * rnd(i + 2)); if (v <= 0 || v >= 1) continue; const a = i * 2.4, R = 90 + 560 * (1 - (1 - v) ** 2) * (.4 + .6 * rnd(i + 4)); lay(slab(round((6 + 20 * rnd(i + 9) ** 2) * (1 - v * .5) * f.big / 2) * 2 + 2, i % 5), s.x + cos(a) * R * f.big, s.y + (sin(a) * R * .55 - sin(v * PI) * 150 + 220 * v * v) * f.big); }
      g.imageSmoothingEnabled = sm; return;
    }
    for (let i = 0; i < 30; i++) {
      const u = (t - .5 - rnd(i * 3.1) * 1.5) / (1.1 + rnd(i) * .9); if (u <= 0 || u >= 1) continue; const a = i * 2.4, far = .35 + .6 * rnd(i + 4);
      const x0 = f.x + cos(a) * 620 * far * f.big, y0 = f.y + sin(a) * 340 * far * f.big, k = u * u, x = x0 + (s.x - x0) * k, y = y0 + (s.y - y0) * k - sin(u * PI) * 60 * f.big;
      const r = round((12 + 34 * rnd(i + 9) ** 2) * (1 - k * .6) * f.big / 2) * 2; if (r < 4) continue;
      lay(slab(r, i % 5), x, y);
    }
    g.imageSmoothingEnabled = sm;
  }
  // its shadow on the land
  function shade(g, f) {
    const k = clamp(f.t / SUN.grow, 0, 1) * (1 - clamp((f.t - SUN.hold) / .3, 0, 1)); if (k <= 0) return;
    for (const [m, a] of [[1, .22], [.78, .22], [.56, .24]]) { const rx = 400 * m * k * f.big, ry = 190 * m * k * f.big; g.fillStyle = `rgba(8,2,20,${a})`; for (let j = -round(ry / 2) * 2; j <= ry; j += 2) { const w = round(rx * sqrt(max(0, 1 - (j / ry) ** 2)) / 2) * 2; if (w > 0) g.fillRect(round(f.x / 2) * 2 - w, round(f.y / 2) * 2 + j, w * 2, 2); } }
  }
  // real lightning (Nick), as it is in the sky: one crooked channel that thins as it goes, forks that leave it at a slant, twigs on the forks, never an even zigzag
  function channel(a, b, sd, deep) {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy); if (!deep || l < 6) return [a, b];
    const o = (rnd(sd) - .5) * l * .42, t = .38 + rnd(sd + 5) * .24, mid = [a[0] + dx * t - dy / l * o, a[1] + dy * t + dx / l * o];
    return [...channel(a, mid, sd * 1.37 + 1.1, deep - 1), ...channel(mid, b, sd * 1.91 + 2.3, deep - 1).slice(1)];
  }
  // one stroke and all that leaves it: [points, rank] · rank 0 the channel, 1 a fork, 2 a twig
  function stroke(out, a, b, sd, rank = 0) {
    const P = channel(a, b, sd, rank ? 4 : 6); out.push([P, rank]); if (rank > 1) return out;
    const l = hypot(b[0] - a[0], b[1] - a[1]), head = atan2(b[1] - a[1], b[0] - a[0]), n = rank ? 2 : 5;
    for (let i = 0; i < n; i++) { const at = .1 + .76 * (i + rnd(sd + i * 9.7)) / n, q = P[Math.floor(at * (P.length - 1))], turn = head + (rnd(sd + i * 3.3) < .5 ? -1 : 1) * (.35 + .6 * rnd(sd + i * 5.1)), len = l * (.12 + .28 * rnd(sd + i * 7.9)) * (1 - at * .5); stroke(out, q, [q[0] + cos(turn) * len, q[1] + sin(turn) * len], sd * 1.13 + i * 17.7 + 4, rank + 1); }
    return out;
  }
  // many strokes as one body, on the half-size sheet: all the glow first, then the light, then the white heart. thick = how heavy, a = how bright
  function strikes(g, L, thick = 1, a = 1) {
    if (!L.length || a <= 0) return; g.lineCap = 'round'; g.lineJoin = 'round';
    for (const [w, col, alpha, ranks] of [[13, '#7a22d8', .16, 1], [7, '#9b3ee0', .34, 2], [3.4, '#c48cff', .9, 3], [1.5, '#ffffff', 1, 2]]) {
      g.strokeStyle = col; g.globalAlpha = alpha * a;
      for (let rank = 0; rank < ranks; rank++) for (let part = 0; part < 3; part++) { // each thins toward its tip
        g.lineWidth = max(.8, w * thick * [1, .55, .34][rank] * [1, .72, .46][part]); g.beginPath();
        for (const [P, r] of L) { if (r !== rank) continue; const n = P.length - 1, i0 = Math.floor(n * part / 3), i1 = Math.floor(n * (part + 1) / 3); if (i1 <= i0) continue; g.moveTo(P[i0][0], P[i0][1]); for (let i = i0 + 1; i <= i1; i++) g.lineTo(P[i][0], P[i][1]); }
        g.stroke();
      }
    }
    g.globalAlpha = 1;
  }
  // the light where a bolt meets the ground
  function flare(g, x, y, r, a) { for (const [q, col, al] of [[1, '#7a22d8', .3], [.6, '#c48cff', .55], [.28, '#ffffff', 1]]) { g.globalAlpha = al * a; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, r * q, r * q * .5, 0, 0, PI * 2); g.fill(); } g.globalAlpha = 1; }

  // fire and dark that churn: a sheet of soft noise, read round and outward from the heart of a burst, so that no edge is ever a neat shape
  let CHURN = null;
  function churn() {
    if (CHURN) return CHURN; CHURN = new Float32Array(65536);
    for (const [cell, amp] of [[64, .46], [32, .27], [16, .17], [8, .1]]) { const n = 256 / cell, at = (i, j) => rnd(((i % n) * 57 + (j % n)) * 1.31 + cell * 7.7);
      for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const i = Math.floor(x / cell), j = Math.floor(y / cell), u = x / cell - i, v = y / cell - j, su = u * u * (3 - 2 * u), sv = v * v * (3 - 2 * v); CHURN[y * 256 + x] += amp * ((at(i, j) * (1 - su) + at(i + 1, j) * su) * (1 - sv) + (at(i, j + 1) * (1 - su) + at(i + 1, j + 1) * su) * sv); } }
    return CHURN;
  }
  const abgr = (hex, a = 255) => ((a << 24) | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;
  const BLAST = [[.3, abgr('#ffffff')], [.42, abgr('#eeddff')], [.54, abgr('#c48cff')], [.66, abgr('#8a30e0')], [.78, abgr('#4a1478')], [1, abgr('#06020e')], [1.06, abgr('#4a1478', 150)]];
  const SWALLOW = [[.95, abgr('#000000')], [.975, abgr('#06020e')], [.995, abgr('#4a1478')], [1.012, abgr('#c48cff')], [1.03, abgr('#8a30e0')], [1.09, abgr('#4a1478', 120)]];
  const fireBuf = typeof document === 'object' ? document.createElement('canvas') : {}; let fireImg = null, firePix = null;
  function fireOpen(w, h) { if (fireBuf.width !== w || fireBuf.height !== h || !fireImg) { fireBuf.width = w; fireBuf.height = h; fireImg = fireBuf.getContext('2d').createImageData(w, h); firePix = new Uint32Array(fireImg.data.buffer); } firePix.fill(0); }
  // one round of it: R = how far, hole = how much of the middle has already burnt away, rough = how ragged, flow = how fast it pours outward
  function ball(cx, cy, R, pal, sd, flow, rough = .7, hole = 0, rim = 0) {
    const N = churn(), W = fireBuf.width, H = fireBuf.height, last = pal[pal.length - 1][0], reach = R * (last + rough * .5);
    if (R < 2) return;
    for (let y = max(0, Math.floor(cy - reach * .82)), y1 = min(H, Math.ceil(cy + reach * .82)); y < y1; y++) {
      const dy = (y - cy) / .82;
      for (let x = max(0, Math.floor(cx - reach)), x1 = min(W, Math.ceil(cx + reach)); x < x1; x++) {
        const dx = x - cx, r = Math.sqrt(dx * dx + dy * dy); if (r > reach) continue;
        const ax = (Math.atan2(dy, dx) * 40.744 + sd * 37) & 255, n = N[(((r * 220 / (R + 60) - flow) & 255) << 8) | ax], n2 = N[(((r * .9 - flow * 1.7 + 90) & 255) << 8) | ((ax * 3 + 31) & 255)];
        if (hole > 0 && r * (1 + (n2 - .5) * .9) < hole) { if (rim && r * (1 + (n2 - .5) * .9) > hole - rim) firePix[y * W + x] = BLAST[3][1]; continue; }
        const q = r / R + (n * .72 + n2 * .28 - .5) * rough * 2;
        for (let i = 0; i < pal.length; i++) if (q < pal[i][0]) { firePix[y * W + x] = pal[i][1]; break; }
      }
    }
  }
  function fireShow(g, a) { fireBuf.getContext('2d').putImageData(fireImg, 0, 0); g.globalAlpha = a; g.drawImage(fireBuf, 0, 0); g.globalAlpha = 1; }

  // while it hangs there, lightning leaves it and strikes the island, and crawls over its own skin
  function thunder(g, f, s, vx, vy, m) {
    const t = f.t, cx = (s.x - vx) / 2, cy = (s.y - vy) / 2, R = 118 * f.big * clamp(t / SUN.grow, .15, 1) * m, L = [], S = [], hits = [];
    for (let i = 0; i < 6; i++) { // each its own clock: it cracks, holds a moment bright, and is gone
      const p = t * (2.6 + rnd(i) * 1.4) + rnd(i + 3) * 3, n = Math.floor(p), u = p - n; if (u > .5 || t < .55) continue;
      const sd = n * 13.7 + i * 101, a = rnd(sd + 1) * PI * 2, x = (f.x + cos(a) * (130 + 420 * rnd(sd + 2)) * f.big - vx) / 2, y = (f.y + sin(a) * (60 + 170 * rnd(sd + 3)) * f.big - vy) / 2;
      const from = atan2(y - cy, x - cx) + (rnd(sd + 4) - .5) * .7, fade = u < .18 ? 1 : 1 - (u - .18) / .32;
      stroke(L, [cx + cos(from) * R * .86, cy + sin(from) * R * .86], [x, y], sd + Math.floor(u * 7) * .01); hits.push([x, y, fade]);
    }
    for (let i = 0; i < 4; i++) { const sd = Math.floor(t * 14) * 7.3 + i * 31, a = rnd(sd) * PI * 2, b = a + (.5 + rnd(sd + 1)) * (i % 2 ? 1 : -1); stroke(S, [cx + cos(a) * R, cy + sin(a) * R], [cx + cos(b) * R * 1.12, cy + sin(b) * R * 1.12], sd, 1); }
    for (const [x, y, a] of hits) flare(g, x, y, 34 * m * f.big, a);
    strikes(g, L, 1.1 * m); strikes(g, S, .9 * m);
  }

  // the end of it, painted on a sheet half the view's size and laid on two for one, so it keeps the game's pixels
  const veil = typeof document === 'object' ? document.createElement('canvas') : {};
  function cataclysm(ctx, W, f) {
    const t = f.t; if (t < .55) return;
    const V = W.view(), GW = Math.ceil(V.w / 2) + 2, GH = Math.ceil(V.h / 2) + 2, vx = Math.floor(V.x / 2) * 2, vy = Math.floor(V.y / 2) * 2;
    if (veil.width !== GW || veil.height !== GH) { veil.width = GW; veil.height = GH; }
    const g = veil.getContext('2d'), s = sunAt(f), cx = (s.x - vx) / 2, cy = (s.y - vy) / 2, D = hypot(GW, GH), m = GW / 800;
    g.clearRect(0, 0, GW, GH); g.globalAlpha = 1;
    if (t < SUN.engulf) thunder(g, f, s, vx, vy, m);
    else if (t < SUN.hold) { // the sun swells past its own edge and eats the whole of the world
      const k = clamp((t - SUN.engulf) / (SUN.black - SUN.engulf), 0, 1), R = (105 * f.big + D * 1.15 * k * k * k) * m;
      if (k < 1) {
        fireOpen(GW, GH); ball(cx, cy, R, SWALLOW, 3, t * 70, .16); fireShow(g, 1);
        const L = []; for (let i = 0; i < 9; i++) { const sd = Math.floor(t * 13 + i * .37) * 11.3 + i * 77, a = i * .698 + rnd(sd) * .6, far = R + (70 + 190 * rnd(sd + 2)) * m; stroke(L, [cx + cos(a) * R * .9, cy + sin(a) * R * .75], [cx + cos(a) * far, cy + sin(a) * far * .82], sd, i % 3 ? 1 : 0); }
        strikes(g, L, m);
      } else { g.fillStyle = '#000000'; g.fillRect(0, 0, GW, GH); }
      const c = clamp((t - SUN.hold + .4) / .4, 0, 1); // in the dark, one point of light trembles, and lightning splits the black
      if (c > 0) {
        const L = []; for (let i = 0; i < 8; i++) { const sd = i * 31 + Math.floor(t * 20) * .73, a = i * .785 + rnd(i) * .5, far = D * .72 * c * c * (.5 + .7 * rnd(i + 3)); stroke(L, [cx, cy], [cx + cos(a) * far, cy + sin(a) * far], sd, i % 2); }
        strikes(g, L, (.6 + c) * m);
        fireOpen(GW, GH); ball(cx, cy, (8 + 40 * c * c) * m, BLAST, 5, t * 300, .6); fireShow(g, 1);
      }
    } else { // and it all blows apart
      const d = t - SUN.hold, beat = Math.floor(d * 24);
      if (d < .2) { // two hard stills and a third: white, black, white
        const white = d < .07 || d >= .14; g.fillStyle = white ? '#ffffff' : '#000000'; g.fillRect(0, 0, GW, GH);
        const L = []; for (let i = 0; i < 12; i++) { const sd = i * 19 + beat * 53, a = i / 12 * PI * 2 + rnd(sd) * .4; stroke(L, [cx + cos(a) * 30 * m, cy + sin(a) * 30 * m], [cx + cos(a) * D * .8, cy + sin(a) * D * .8], sd, i % 3 ? 1 : 0); }
        if (white) { g.strokeStyle = '#06020e'; g.lineCap = 'round'; for (const [P, rank] of L) { g.lineWidth = [8, 4, 2][rank] * m; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.stroke(); } }
        else strikes(g, L, 1.8 * m);
        fireOpen(GW, GH); ball(cx, cy, 80 * m, white ? [[.45, BLAST[0][1]], [1, BLAST[5][1]]] : [[.45, BLAST[5][1]], [1, BLAST[0][1]]], 9 + beat, beat * 40, .8); fireShow(g, 1);
      } else {
        const u = d - .2, k = clamp(u / .55, 0, 1), e = 1 - (1 - k) ** 3, R = (60 + D * 1.05 * e) * m;
        if (u < .8) { // the fireball of the dark pours outward, then it burns open from the middle and the world shows through
          fireOpen(GW, GH); ball(cx, cy, R, BLAST, 2, u * 260, .62, u > .14 ? D * 1.5 * ((u - .14) / .66) ** 1.5 * m : 0, 14 * m); fireShow(g, 1 - clamp((u - .56) / .24, 0, 1));
        }
        // shock rings, one after another, thin and see-through
        for (const [late, col, th, al] of [[0, '#ffffff', 9, .9], [.14, '#d3a4ff', 7, .7], [.32, '#8a30e0', 5, .6]]) {
          const v = (u - late) / .8; if (v <= 0 || v >= 1) continue; const r = (20 + D * (1 - (1 - v) ** 2)) * m;
          g.strokeStyle = col; g.lineWidth = max(1, th * (1 - v) * m); g.globalAlpha = al * (1 - v); g.beginPath(); g.ellipse(cx, cy, r, r * .62, 0, 0, PI * 2); g.stroke(); g.globalAlpha = 1;
        }
        // embers and torn dark flung out, each a short hot streak that slows and falls
        for (let i = 0; i < 150; i++) { const v = u / (.5 + .9 * rnd(i)); if (v >= 1) continue; const a = i * 2.4 + rnd(i + 1), go = (q) => { const far = (30 + D * .85 * (1 - (1 - q) ** 2) * (.4 + .7 * rnd(i + 4))) * m; return [cx + cos(a) * far, cy + sin(a) * far * .7 + q * q * 90 * m]; }, p = go(v), o = go(max(0, v - .09));
          g.strokeStyle = ['#ffffff', '#c48cff', '#06020e'][i % 3]; g.lineWidth = max(1, (1 - v) * (1.5 + 2.5 * rnd(i + 2)) * m); g.globalAlpha = 1 - v * v; g.beginPath(); g.moveTo(o[0], o[1]); g.lineTo(p[0], p[1]); g.stroke(); }
        g.globalAlpha = 1;
        // lightning thrown out of the heart of it
        if (u < .55) { const L = []; for (let i = 0; i < 9; i++) { const sd = i * 17 + beat * 101, a = i * .698 + rnd(sd) * .5, far = D * (.3 + .6 * rnd(sd + 1)); stroke(L, [cx, cy], [cx + cos(a) * far, cy + sin(a) * far * .75], sd, i % 2); } strikes(g, L, 1.5 * m, 1 - clamp((u - .3) / .25, 0, 1)); }
        // and it goes on going off all over the island, each struck from the sky
        fireOpen(GW, GH); const L = [], lit = [];
        for (let i = 0; i < 14; i++) { const v = (u - .2 - i * .075) / .45; if (v <= -.18 || v >= 1) continue; const x = (f.x + (rnd(i * 4.3) - .5) * 1100 * f.big - vx) / 2, y = (f.y + (rnd(i * 9.1) - .5) * 560 * f.big - vy) / 2, r = (16 + 62 * (1 - (1 - max(0, v)) ** 3)) * m * (.6 + .7 * rnd(i));
          if (v < .16) { stroke(L, [x + (rnd(i + beat) - .5) * 120, y - 260 * m], [x, y], i * 7 + beat * 3.1); lit.push([x, y]); }
          if (v > 0) ball(x, y, r, BLAST, i + 11, v * 90, .68, v > .35 ? r * 1.7 * ((v - .35) / .65) : 0, 4 * m); }
        fireShow(g, 1); for (const [x, y] of lit) flare(g, x, y, 40 * m, 1); strikes(g, L, m);
        const flash = clamp(1 - u / .3, 0, 1); if (flash > 0) { g.globalAlpha = flash * .6; g.fillStyle = '#f4eaff'; g.fillRect(0, 0, GW, GH); g.globalAlpha = 1; }
      }
    }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(veil, vx, vy, GW * 2, GH * 2); ctx.restore();
  }
  function sunOver(g, W, f) {
    const s = sunAt(f), t = f.t;
    if (t < SUN.black) { paint(g, (P) => sky(P, s.x, s.y, t)); torn(g, f); sunDraw(g, f); }
    else if (t >= SUN.hold) torn(g, f);
    cataclysm(g, W, f);
  }

  // ---------- its name, as on a Mega card (Nick): big slanted Japanese lettering, "burakku san" (Black Sun), slammed on letter by letter ----------
  const TITLE = { from: 2.55, gap: .06, out: SUN.hold - .25, gone: .25, cw: 132, ch: 150, step: 93, rise: 11, n: 6, art: pic() };
  TITLE.art.src = 'fx/black-sun.png';
  const blank = () => (typeof document === 'object' ? document.createElement('canvas') : {});
  const titleBuf = blank(), letterBuf = blank();
  // a flat shape filled row by row, so that its edges stay on the pixel grid
  function poly(g, col, P) {
    let lo = 1e9, hi = -1e9; for (const p of P) { lo = min(lo, p[1]); hi = max(hi, p[1]); }
    g.fillStyle = col;
    for (let y = max(0, round(lo)); y < min(g.canvas.height, round(hi)); y++) {
      const xs = []; for (let i = 0; i < P.length; i++) { const [x0, y0] = P[i], [x1, y1] = P[(i + 1) % P.length]; if ((y0 <= y + .5) !== (y1 <= y + .5)) xs.push(x0 + (y + .5 - y0) * (x1 - x0) / (y1 - y0)); }
      xs.sort((a, b) => a - b); for (let i = 0; i + 1 < xs.length; i += 2) g.fillRect(round(xs[i]), y, max(1, round(xs[i + 1]) - round(xs[i])), 1);
    }
  }
  function title(ctx, W) {
    const q = SUNS.find((o) => o.t >= TITLE.from && o.t < TITLE.out + TITLE.gone && heard(o, W)); if (!q || !TITLE.art.complete || !TITLE.art.width) return;
    const V = W.view(), GW = Math.ceil(V.w / 2), GH = Math.ceil(V.h / 2);
    if (titleBuf.width !== GW || titleBuf.height !== GH) { titleBuf.width = GW; titleBuf.height = GH; }
    const g = titleBuf.getContext('2d'), a = q.t - TITLE.from, out = max(0, (q.t - TITLE.out) / TITLE.gone), fade = 1 - out, m = GW / 800, big = 1.13;
    const cx = GW / 2, cy = GH * .76, beat = Math.floor(a * 24), R = hypot(GW, GH);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    // rays wheeling out from behind the name
    g.globalAlpha = max(0, (.3 - min(.16, a * .25)) * fade);
    for (let i = 0; i < 22; i++) { const t = i * .2856 + a * .45, half = .035 + rnd(i * 2.3) * .05; poly(g, ['#f0dcff', '#ab63f2', '#06020e', '#8a30e0'][i % 4], [[cx, cy], [cx + cos(t - half) * R, cy + sin(t - half) * R], [cx + cos(t + half) * R, cy + sin(t + half) * R]]); }
    // speed lines rushing in from the edges, new every beat
    g.globalAlpha = .8 * fade;
    for (let i = 0; i < 46; i++) { const t = rnd(i * 9.7 + beat) * 6.283, r0 = (.3 + rnd(i * 3.1 + beat) * .14) * GW, w = .006 + rnd(i + beat * 2.2) * .008; poly(g, i % 3 ? '#06020e' : '#d3a4ff', [[cx + cos(t) * r0, cy + sin(t) * r0 * .7], [cx + cos(t - w) * R, cy + sin(t - w) * R], [cx + cos(t + w) * R, cy + sin(t + w) * R]]); }
    g.globalAlpha = 1;
    if (out < .3) { const L = []; for (let i = 0; i < 3; i++) { const n = Math.floor(a * 9) * 13 + i * 101; if (rnd(n) > .3) stroke(L, [rnd(n + 1) * GW, -8], [cx + (rnd(n + 2) - .5) * GW * .7, GH * (.3 + rnd(n + 3) * .4)], n); } strikes(g, L, m); }
    // rings from the slam
    for (let j = 0; j < 3; j++) { const k = (a - j * .13) / .5; if (k <= 0 || k >= 1) continue; const r = k * GW * .62, t = (1 - k) * 14; g.globalAlpha = 1 - k; for (let i = 0; i < 40; i++) { const u = i * .15708, v = u + .15708; poly(g, j === 1 ? '#8a30e0' : '#f0dcff', [[cx + cos(u) * r, cy + sin(u) * r * .55], [cx + cos(v) * r, cy + sin(v) * r * .55], [cx + cos(v) * (r - t), cy + sin(v) * (r - t) * .55], [cx + cos(u) * (r - t), cy + sin(u) * (r - t) * .55]]); } }
    g.globalAlpha = 1;
    // the name: each letter drops in huge, flashes white, then shakes; a light sweeps across; at the end it breaks apart
    const { cw, ch, step, rise, n } = TITLE, L = letterBuf.getContext('2d');
    if (letterBuf.width !== cw || letterBuf.height !== ch) { letterBuf.width = cw; letterBuf.height = ch; }
    for (let i = 0; i < n; i++) {
      const d = a - i * TITLE.gap; if (d < 0) continue;
      const k = min(1, d / .11), size = (1 + (1 - k) * (1 - k) * 2.2) * m * big, jolt = d < .34 ? (.34 - d) * 30 : 1;
      const x = cx + (i - (n - 1) / 2) * step * big * m + round((rnd(beat * 7 + i) - .5) * jolt) * m, y = cy - (i - (n - 1) / 2) * rise * big * m + round((rnd(beat * 11 + i) - .5) * jolt) * m + sin(a * 7 - i * .8) * 3 * m;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, cw, ch); L.drawImage(TITLE.art, i * cw, 0, cw, ch, 0, 0, cw, ch);
      L.globalCompositeOperation = 'source-atop';
      const sweep = ((a * 1.5) % 1) * 1300 - 200 - i * step;
      L.fillStyle = 'rgba(255,255,255,.75)'; for (let yy = 0; yy < ch; yy++) { L.fillRect(round(sweep - yy * .6), yy, 16, 1); L.fillRect(round(sweep - yy * .6) + 24, yy, 5, 1); }
      if (d >= .11 && d < .2) { L.fillStyle = '#ffffff'; L.fillRect(0, 0, cw, ch); }
      if (!out) g.drawImage(letterBuf, round(x - cw * size / 2), round(y - ch * size / 2), round(cw * size), round(ch * size));
      else for (let p = 0; p < 6; p++) { // six pieces of the letter, drawn back up into the dark
        const sx = (p % 2) * (cw / 2), sy = Math.floor(p / 2) * (ch / 3), u = out * out, ox = x + (sx + cw / 4 - cw / 2) * size, oy = y + (sy + ch / 6 - ch / 2) * size;
        g.save(); g.globalAlpha = fade; g.translate(ox + (cx - ox) * u, oy + (GH * .28 - oy) * u); g.rotate((rnd(i + p * 9) - .5) * 6 * out); g.drawImage(letterBuf, sx, sy, cw / 2, ch / 3, -cw * size / 4 * (1 - u), -ch * size / 6 * (1 - u), cw / 2 * size * (1 - u), ch / 3 * size * (1 - u)); g.restore();
      }
    }
    g.save(); ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(titleBuf, V.x, V.y, GW * 2, GH * 2); ctx.restore(); g.restore();
  }

  // being awake: the dark spreads at your feet and crawls up round you
  function aura(g, q, now) {
    const t = now / 1000, x = round(q.x / 2) * 2, y = round(q.y / 2) * 2;
    for (let dy = -10; dy <= 10; dy += 2) { const w = round((30 + sin(t * 3 + dy) * 4) * sqrt(max(0, 1 - (dy / 11) ** 2)) / 2) * 2; g.fillStyle = '#b45cf0'; g.fillRect(x - w - 2, y + dy, w * 2 + 4, 2); g.fillStyle = abs(dy) > 8 ? '#b45cf0' : '#05020c'; g.fillRect(x - w, y + dy, w * 2, 2); }
    for (let i = 0; i < 12; i++) { const u = (t * .8 + rnd(i * 3.7)) % 1, a = i * 2.4 + t, px = round((q.x + cos(a) * (10 + rnd(i) * 20)) / 2) * 2, py = round((q.y + sin(a) * 6 - u * 40) / 2) * 2, h = 2 + round((1 - u) * 3) * 2; g.fillStyle = i % 3 ? '#05020c' : '#8a3ce0'; g.fillRect(px, py, 2, h); g.fillStyle = '#d9b0ff'; g.fillRect(px, py, 2, 2); }
  }

  // ---------- passives ----------
  // Snuffed: whoever your grip takes loses their power for a while (the Admiral's body of light turns solid). The price: you deal and take a tenth more
  const P = { deal: 1.1, hurt: 1.1, snuff: 3 };
  const deal = () => P.deal, hurt = (e, dmg, poise) => ({ dmg: round(dmg * P.hurt), poise });
  function hit(t, m, ang, dmg, W) {
    if (m.zg === 1 || m.zx === 1 || m.ab === 4) feed(W.player); // what the dark has had a taste of, it keeps for the burst
    if (m.zs) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zs === 1) feed(W.player);
      if (still(t)) return { k: 'ab_dim', time: CFG.mark, v: CFG.mark, ...more };
      if (m.zs === 2) return { k: 'ab_up', time: N.down, v: N.down, ...more };
      const [cx, cy, left] = m.pool, d = hypot(t.x - cx, t.y - cy), pull = round(clamp(d - 40, 0, 320) * (t.def && t.def.weak ? .7 : .35)), a = (Math.atan2(t.y - cy, t.x - cx) + PI * 2) % (PI * 2);
      return { k: 'ab_sun', time: left, v: pull * 100 + round(a * 100) / 100, ...more };
    }
    if (m.zt) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zt === 1) feed(W.player);
      if (still(t)) return { k: 'ab_dim', time: CFG.mark, v: CFG.mark, ...more };
      if (m.zt === 2) return { k: 'ab_up', time: N.down, v: N.down, ...more };
      const [far, left, a] = m.carry, pull = round(far * (t.def && t.def.weak ? 1 : .5)); // carried along: tugged() draws towards the angle turned round
      return { k: 'ab_swept', time: max(.1, left), v: pull * 100 + round(((a + PI * 3) % (PI * 2)) * 100) / 100, ...more };
    }
    if (m.zc) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (still(t)) return { k: 'ab_dim', time: CFG.mark, v: CFG.mark, ...more };
      if (m.zc === 2) return { k: 'ab_up', time: N.down, v: N.down, ...more };
      const [cx, cy, left] = m.pool, d = hypot(t.x - cx, t.y - cy), pull = round(clamp(d - 14, 0, N.tug) * (t.def && t.def.weak ? 1 : .5)), a = (Math.atan2(t.y - cy, t.x - cx) + PI * 2) % (PI * 2);
      return { k: 'ab_sunk', time: left, v: pull * 100 + round(a * 100) / 100, ...more };
    }
    if (m.zx) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zx === 3 && !still(t)) return { k: 'ab_up', time: N.down, v: N.down, ...more }; // the jaws toss them as they let go
      if (m.zx >= 2 || still(t)) return { k: 'ab_dim', time: CFG.mark, v: CFG.mark, ...more };
      const [cx, cy, left] = m.pool, d = hypot(t.x - cx, t.y - cy), pull = round(clamp(d - 10, 0, m.tug) * (t.def && t.def.weak ? 1 : .5)), a = (Math.atan2(t.y - cy, t.x - cx) + PI * 2) % (PI * 2);
      return { k: 'ab_sunk', time: left, v: pull * 100 + round(a * 100) / 100, ...more };
    }
    if (m.zg) {
      const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {};
      if (m.zg === 1 && t.def && t.def.figure) { if (!(t.marks && t.marks.ab_snuff)) W.floater(t.x, t.y - 100, 'LIGHT SNUFFED', '#b45cf0', true); return { k: 'ab_snuff', time: P.snuff, v: P.snuff, ...more }; }
      if (m.zg === 2 || still(t)) return { k: 'ab_dim', time: CFG.mark, v: CFG.mark, ...more };
      const d = hypot(t.x - W.player.x, t.y - W.player.y), pull = round(clamp(d - Z.near, 0, Z.drag) * (t.def && t.def.weak ? 1 : .5));
      return { k: 'ab_held', time: Z.held, v: pull * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...more };
    }
    if (!m.ab) return;
    // a status replaces the burn of a lit back (Lunarians): keep it, and let the mark last as long as the fire
    const F = window.COMBAT.RACE_FLAME[W.player.sprite && W.player.sprite.race], burn = W.player.flame && F && F.on.burn, more = burn ? { burn } : {}, time = burn ? CFG.burning : CFG.mark;
    if (m.ab === 3 && !still(t)) { // v = pixels to drag x 100 + the angle the blow went (0 to 2 pi)
      const d = hypot(t.x - W.player.x, t.y - W.player.y), pull = round(clamp(d - CFG.near, 0, CFG.tug) * (t.def && t.def.weak ? 1 : .5));
      return { k: 'ab_tug', time, v: pull * 100 + round((ang + PI * 2) % (PI * 2) * 100) / 100, ...more };
    }
    if (m.ab === 4 && !still(t)) { const d = burn ? CFG.burning : CFG.up; return { k: 'ab_up', time: d, v: d, ...more }; }
    return { k: 'ab_dim', time, v: time, ...more };
  }
  // only the machine that runs the enemies moves them
  function tugged(W, e, dt, mark, over = CFG.drag) {
    const px = Math.floor(mark.v / 100), a = mark.v % 100, left = px - (mark.gone || 0); if (left <= 0 || !W.movable(e)) return;
    const step = min(left, px / over * dt), x = e.x - cos(a) * step, y = e.y - sin(a) * step; mark.gone = (mark.gone || 0) + step;
    if (W.walkable(x, y) && W.clear(e.x, e.y, x, y) && !W.obstacles().some((o) => !o.gone && hypot(o.x - x, o.y - y) < o.r + (e.r || 6))) { e.x = x; e.y = y; }
  }
  // drawn up into the hole, dropped, settles. Even steps and no turning in the air, so the big pixels stay sharp
  function thrown(e, now, mark) {
    const dur = mark.v * (e.def.weak ? 1 : .55), u = clamp((dur - mark.t) / dur, 0, 1), H = e.def.weak ? 24 : 12;
    if (u < .7) return { lift: round(sin(u / .7 * PI) * H / 2) * 2 };
    return u < .84 ? { sx: 1.3, sy: .7 } : null;
  }

  // ================= drawing: big pixels (2x2), on even places =================
  // (Nick) black like a black hole, with a purple shine round its edge
  const BLACK = '#000000', EDGE = ['#4a1478', '#9b3ee0', '#d9a0ff'];
  const B = (g, x, y, w, h, c = BLACK) => { g.fillStyle = c; g.fillRect(round(x / 2) * 2, round(y / 2) * 2, w * 2, h * 2); };
  const disc = (g, x, y, r, c) => { for (let j = -r; j <= r; j += 2) { const w = round(sqrt(max(0, r * r - j * j)) / 2) * 2; if (w) B(g, x - w, y + j, w, 1, c); } };
  // many round blots that flow into one body of black
  const ink = (g, L) => { for (const [x, y, r] of L) if (r >= 4) disc(g, x, y, r + 4, EDGE[0]); for (const [x, y, r] of L) if (r >= 4) disc(g, x, y, r + 2, EDGE[1]); for (const [x, y, r] of L) disc(g, x, y, max(2, r)); }; // all the edges first, so no edge is left inside a shape
  // the shine: a bright stretch of the edge that runs round a hole
  const shine = (g, x, y, rx, ry, t) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 16; i++) { const a = t * 7 + k * PI + i / 16 * 1.5; B(g, x + cos(a) * rx - 1, y + sin(a) * ry - 1, 1, 1, i > 4 && i < 13 ? EDGE[2] : EDGE[1]); } };
  // the points of one stroke, set close enough that it reads as a single body and not a string of beads
  const dense = (P) => { const L = [P[0]]; for (let i = 1; i < P.length; i++) { const [ax, ay, ar] = P[i - 1], [bx, by, br] = P[i], n = max(1, Math.ceil(hypot(bx - ax, by - ay) / 2)); for (let j = 1; j <= n; j++) L.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n, round(ar + (br - ar) * j / n)]); } return L; };
  const way = (x, y, a, along, across = 0) => [x + cos(a) * along - sin(a) * across, y + (sin(a) * along + cos(a) * across) * .7];
  // round a hole the light thins out: every other pixel black near the edge, fewer further away
  function halo(g, x, y, r, R, flat = 1) {
    for (let j = -round(R * flat / 2) * 2; j <= R * flat; j += 2) for (let i = -round(R / 2) * 2; i <= R; i += 2) {
      const d = hypot(i, j / flat); if (d <= r || d > R) continue; const u = (d - r) / (R - r), odd = (i + j) / 2 & 1, sparse = !(i / 2 & 1) && !(j / 2 & 1);
      if (u < .45 ? odd : sparse) B(g, x + i, y + j, 1, 1);
    }
  }
  // matter on its way in: curved streaks that turn round the hole, thin far out and thick where they arrive
  function spiral(g, x, y, r, R, n, t, flat = 1) {
    for (let i = 0; i < n; i++) {
      const u = (t * (1.6 + rnd(i) * .7) + rnd(i + 3)) % 1, from = i / n * PI * 2 + rnd(i + 9);
      for (let j = 0; j < 16; j++) { const v = u - j * .022; if (v < 0) break; const d = R - (R - r * .6) * v * v, a = from + v * 3.6 + t * 2, s = v > .7 && j < 9 ? 2 : 1; B(g, x + cos(a) * d, y + sin(a) * d * flat, s, s); }
    }
  }
  const hole = (g, x, y, r, t, R = r * 2.2, n = 9) => { if (r < 2) return; halo(g, x, y, r, r + 8); spiral(g, x, y, r, R, n, t); disc(g, x, y, r + 4, EDGE[0]); disc(g, x, y, r + 2, EDGE[1]); disc(g, x, y, r); shine(g, x, y, r + 1, r + 1, t); };
  // a little flame of black that rises and thins
  const wisp = (g, x, y, t, sd) => ink(g, [[x + sin(t * 9 + sd) * 2, y - t * 18, round(4 * (1 - t))], [x + sin(t * 9 + sd + 1) * 2, y - t * 18 + 5, round(3 * (1 - t))]]);

  // the hand: a small black hole grows in it while the blow is drawn back, pulling threads out of the air
  function gather(g, q) {
    const k = clamp(q.u / .85, 0, 1), c = cos(q.face), s = sin(q.face), hx = q.x - c * 12, hy = q.y - 28 - s * 6;
    hole(g, hx, hy, round(2 + 6 * k), q.u * .9, 14 + 22 * k, 7);
  }
  // a crescent of dark: it rushes to its end, then its tail catches up and breaks into drops
  function crescent(g, q, at) {
    const t = q.u - .82; if (t < 0 || t > 1.35) return; const head = min(1, t / .3), tail = clamp((t - .28) / .8, 0, 1); if (head - tail < .03) return;
    const L = []; for (let i = 0; i <= 26; i++) { const v = i / 26, u = tail + (head - tail) * v, [x, y] = at(u); L.push([x, y, round((2 + 9 * sin(min(1, v * 1.05) * PI * .72)) * (1 - tail * .65))]); }
    ink(g, dense(L));
    for (let i = 0; i < 9; i++) { const u = tail + (head - tail) * rnd(i + 1), [x, y] = at(u), k = (t * 2.2 + rnd(i)) % 1; for (let j = 0; j < 7; j++) { const d = 26 * (1 - k) + j * 3, b = i * .7 + k * 2 - j * .12; B(g, x + cos(b) * d, y + sin(b) * d * .8, 1, 1); } } // the air runs into the cut
  }
  const over1 = (g, q) => { const fx = cos(q.face), fy = sin(q.face), side = fx < -.1 ? -1 : 1; crescent(g, q, (u) => { const a = -PI * .66 + u * PI * .92, reach = cos(a) * 42, high = sin(a) * 36; return abs(fx) > .45 ? [q.x + fx * reach, q.y - 26 + high + fy * reach * .6] : [q.x + side * (8 + cos(a) * 18), q.y - 26 + high + fy * reach * .6]; }); };
  const over2 = (g, q) => { const s = cos(q.face) < -.1 ? -1 : 1; crescent(g, q, (u) => { const a = q.face + s * (2.4 - 3.3 * u); return [q.x + cos(a) * 44, q.y - 24 + sin(a) * 20 + 6 * sin(u * PI)]; }); };

  // the third hit: a lash of shadow that runs along the ground, whips, takes hold and comes home
  function lash(g, q) {
    const t = q.u - .55; if (t < 0 || t > 2) return;
    const reach = CFG.lashReach * (t < .55 ? 1 - (1 - t / .55) ** 3 : 1 - clamp((t - .8) / 1, 0, 1) ** 2); if (reach < 8) return;
    const L = []; for (let i = 0; i <= 32; i++) { const v = i / 32, wave = sin(v * 9 - t * 16) * 9 * (1 - v * .55) * clamp(1.1 - t * .8, .15, 1), [x, y] = way(q.x, q.y, q.face, 6 + reach * v, wave); L.push([x, y - sin(v * PI * .8) * 20 * clamp(1.3 - t, .2, 1) - 6 * v, max(3, round(6 * (1 - v) + 3))]); } // it rears up off the ground and strikes at the chest
    // it ends in three hooks that close as it takes hold
    const [ex, ey] = L[L.length - 1], open = clamp(1 - (t - .45) / .3, 0, 1);
    for (const s of [-1, 0, 1]) for (let j = 1; j <= 4; j++) { const a = q.face + s * (.35 + .8 * open) - s * j * .16 * (1 - open) * 2; L.push([ex + cos(a) * j * 4, ey + sin(a) * j * 3, max(1, 5 - j)]); }
    ink(g, dense(L));
    hole(g, ex, ey, 5, q.u, 18, 6);
  }

  // --- Z: a thick rope of black from the palm to whoever it has, a hole at each end ---
  function rope(g, x0, y0, x1, y1, reach, t) {
    const n = hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / n, ny = (x1 - x0) / n;
    for (const [off, r0, phase] of [[1, 5, 0], [-1, 3, 2]]) { // two strands twisting round each other
      const P = []; for (let i = 0; i <= 20; i++) { const v = i / 20 * reach, w = sin(v * 11 - t * 22 + phase) * 7 * sin(min(1, i / 20) * PI) * off; P.push([x0 + (x1 - x0) * v + nx * w, y0 + (y1 - y0) * v + ny * w, max(4, round(r0 * (1 - .4 * sin(i / 20 * PI))))]); }
      ink(g, dense(P));
    }
  }
  const palm = (p) => [p.x + cos(p.face) * 18, p.y - 26 + sin(p.face) * 12];
  function grasp(g, p, front) { // the rope and the far hole lie behind the bodies, so whoever is held is seen; the hole in the palm is in front
    const m = p.move, t = p.t, [x, y] = palm(p), after = t - m.wu;
    if (after < 0) { if (!front) return; const k = t / m.wu; hole(g, x, y, round(3 + 9 * k), t * 2, 20 + 26 * k, 10); return; }
    const to = m.x ? [p.x + m.x[0], p.y + m.x[1] - 24] : [x + cos(p.face) * 60, y + sin(p.face) * 45];
    if (after < Z.crush) { const out = min(1, after / .08); if (front) { hole(g, x, y, 7, t * 2, 20, 7); return; } rope(g, x, y, to[0], to[1], out, t); hole(g, x + (to[0] - x) * out, y + (to[1] - y) * out, round(11 + 3 * sin(t * 30)), t * 2.4, 30, 10); debris(g, to[0], to[1], t, 34, .8); }
    else if (front && after < Z.crush + .12) hole(g, x, y, round(9 * (1 - (after - Z.crush) / .12)), t * 2, 22, 6);
  }
  const grips = (W) => [W.player, ...W.mates.values()].filter((p) => p.state === 'attack' && p.move && p.move.clip === 'cast:ab_z' && !p.away);

  // --- X: the pool. It opens fast, turns, drinks, and at the end closes on its middle ---
  const POOLS = [], OPEN = .22;
  const lake = (g, x, y, rx, ry) => { for (const [more, c] of [[4, EDGE[0]], [2, EDGE[1]], [0, BLACK]]) for (let j = -round((ry + more) / 2) * 2; j <= ry + more; j += 2) { const v = j / (ry + more), lip = sin(Math.atan2(v, sqrt(max(0, 1 - v * v))) * 9) * 2, w = round((rx + more + lip) * sqrt(max(0, 1 - v * v)) / 2) * 2; if (w > 0) B(g, x - w, y + j, w, 1, c); } };
  function pool(g, f) {
    const t = f.t, grow = t < OPEN ? sin(t / OPEN * PI / 2) : t < X.shut ? 1 + .03 * sin(t * 14) : max(0, 1 - ((t - X.shut) / .16) ** 2), rx = X.rx * grow, ry = X.ry * grow; if (rx < 6) return;
    halo(g, f.x, f.y, rx, rx + 14, X.ry / X.rx); lake(g, f.x, f.y, rx, ry);
    // the current: faint purple arms turning into the middle
    for (let arm = 0; arm < 5; arm++) for (let i = 0; i < 40; i++) { const v = i / 40, a = arm * PI * .4 + v * 4.2 - t * 5, k = 1 - v * .92; if ((i + round(t * 24)) % 7 < 3) continue; B(g, f.x + cos(a) * rx * k * .94, f.y + sin(a) * ry * k * .94, 1, 1, v < .3 ? EDGE[1] : EDGE[0]); }
    shine(g, f.x, f.y, rx + 1, ry + 1, t * .5);
    if (t < X.shut) debris(g, f.x, f.y, t, rx * 1.5, X.ry / X.rx);
    for (let i = 0; i < 9; i++) { const u = (t * 1.1 + rnd(i)) % 1, x = f.x + (rnd(i + 3) - .5) * rx * 1.4, y = f.y + (rnd(i + 7) - .5) * ry * 1.2; if (t > OPEN && t < X.shut) disc(g, x, y - u * 22, max(1, round(4 * (1 - u))), BLACK); } // drops that leave it and fall back
  }
  // --- more of it (Nick): the light goes down, the ground cracks, purple lightning, rocks in orbit, and a blast when it shuts ---
  const AFTER = .75;
  function dusk(g, W) {
    let a = 0; for (const f of POOLS) a = max(a, .42 * clamp(f.t / .3, 0, 1) * (1 - clamp((f.t - X.shut - .25) / .4, 0, 1)));
    for (const f of NOVAS) a = max(a, .72 * (1 - clamp((f.t - boomAt(f) - .4) / .7, 0, 1)));
    for (const p of growing(W)) a = max(a, .72 * clamp(p.t / p.move.wu * 1.4, 0, 1));
    for (const f of SUNS) a = max(a, .66 * clamp(f.t / .6, 0, 1) * (1 - clamp((f.t - SUN.hold - 1) / .9, 0, 1)));
    for (const f of CROWNS) a = max(a, .55 * clamp(f.t / .25, 0, 1) * (1 - clamp((f.t - CROWN.shut - .1) / .4, 0, 1)));
    for (const f of TIDES) a = max(a, .5 * clamp(f.t / .2, 0, 1) * (1 - clamp((f.t - TIDE.fly - .1) / .4, 0, 1)));
    if (a <= 0) return; const [x, y] = W.camera(); g.fillStyle = `rgba(20,4,40,${a})`; g.fillRect(x - 8, y - 8, 1620, 920);
  }
  function bolt(g, x0, y0, x1, y1, sd) {
    const P = []; for (let i = 0; i <= 5; i++) { const u = i / 5, k = i % 5 ? 14 : 0; P.push([x0 + (x1 - x0) * u + (rnd(sd + i * 3) - .5) * k, y0 + (y1 - y0) * u + (rnd(sd + i * 5) - .5) * k]); }
    for (const [dy, c] of [[2, EDGE[0]], [0, EDGE[2]]]) for (let i = 0; i < 5; i++) { const [ax, ay] = P[i], [bx, by] = P[i + 1], n = max(1, round(hypot(bx - ax, by - ay) / 2)); for (let j = 0; j <= n; j++) B(g, ax + (bx - ax) * j / n, ay + (by - ay) * j / n + dy, 1, 1, c); }
  }
  // cracks that run out from the pool into the ground, lit from below
  function cracks(g, f) {
    const grow = clamp(f.t / .25, 0, 1); if (f.t > X.shut + .55 && (round(f.t * 30) & 1)) return;
    for (let j = 0; j < 11; j++) { const a = j * PI * 2 / 11 + rnd(j) * .4; let lx = f.x + cos(a) * X.rx * .9, ly = f.y + sin(a) * X.ry * .9;
      for (let k = 1; k <= 5; k++) { const u = 1 + k / 5 * (.35 + .35 * rnd(j + 3)) * grow, x = f.x + cos(a) * X.rx * u + (rnd(j * 9 + k) - .5) * 9, y = f.y + sin(a) * X.ry * u + (rnd(j * 5 + k) - .5) * 6; for (let i = 0; i < 4; i++) { const cx = lx + (x - lx) * i / 4, cy = ly + (y - ly) * i / 4; B(g, cx, cy, k < 3 ? 2 : 1, 1); if (k < 4 && f.t < X.shut) B(g, cx, cy + 2, 1, 1, (k + round(f.t * 14)) % 4 ? EDGE[0] : EDGE[1]); } lx = x; ly = y; } }
  }
  function storm(g, f) {
    if (f.t < OPEN || f.t > X.shut) return; const beat = round(f.t * 12);
    for (let i = 0; i < 3; i++) { const a = rnd(beat * 3 + i) * PI * 2, b = a + .6 + rnd(beat + i) * .7; bolt(g, f.x + cos(a) * X.rx, f.y + sin(a) * X.ry, f.x + cos(b) * X.rx * .55, f.y + sin(b) * X.ry * .55 - 16 * rnd(beat + i + 2), beat * 7 + i); }
    // rocks torn loose circle it, lower and faster as the end comes
    const k = clamp(f.t / X.shut, 0, 1);
    for (let i = 0; i < 12; i++) { const a = i * PI / 6 + f.t * (2 + 4 * k * k), R = 1.14 - .5 * k * k, x = f.x + cos(a) * X.rx * R, y = f.y + sin(a) * X.ry * R - (30 + 14 * sin(i * 2 + f.t * 5)) * (1 - .6 * k); B(g, x - 2, y, 4, 2); B(g, x, y - 2, 2, 4); B(g, x, y, 1, 1, '#6a5a78'); }
  }
  // the opening: a ring rushes out and light is flung up
  function burst(g, f) {
    if (f.t > .36) return; const u = f.t / .36, e = 1 - (1 - u) ** 2;
    for (const [m, c, w] of [[1 + .7 * e, EDGE[2], 2], [1 + .45 * e, EDGE[1], 1]]) for (let i = 0; i < 90; i++) { if (u > .55 && i % 2) continue; const a = i / 90 * PI * 2; B(g, f.x + cos(a) * X.rx * m, f.y + sin(a) * X.ry * m, w, 1, c); }
    for (let i = 0; i < 16; i++) { const x = f.x + (rnd(i) - .5) * X.rx * 1.7, y = f.y + (rnd(i + 5) - .5) * X.ry * 1.4 - 46 * e * (.5 + rnd(i + 2)); B(g, x, y, 1, round(6 * (1 - u)) + 1, i % 3 ? EDGE[1] : EDGE[2]); }
  }
  // when it shuts: a column of black punches up, two rings roll out, lightning and rubble
  function blast(g, f, t = f.t - X.shut) {
    if (t < 0 || t > AFTER) return;
    if (t < .42) { const up = sin(min(1, t / .1) * PI / 2), thin = 1 - clamp((t - .16) / .26, 0, 1), w = round(18 * thin), H = 190 * up; if (w > 2) { for (const [more, c] of [[4, EDGE[0]], [2, EDGE[1]], [0, BLACK]]) for (let h = 0; h < H; h += 2) { const r = round((w * (1 - .8 * h / 190) + sin(h * .11 - t * 50) * 4) / 2) * 2; if (r + more > 0) B(g, f.x - r - more, f.y - h, r + more, 1, c); } for (let i = 0; i < 12; i++) { const h = (t * 420 + rnd(i) * 190) % 190; B(g, f.x + (rnd(i + 3) - .5) * w * 3.2, f.y - h, 1, 5, i % 2 ? EDGE[1] : EDGE[2]); } } }
    const u = t / .55; if (u < 1) { const e = 1 - (1 - u) ** 2; for (const [m, c, w] of [[.3 + 1.7 * e, EDGE[2], 3], [.2 + 1.3 * e, EDGE[1], 2], [.1 + 1.1 * e, BLACK, 2]]) for (let i = 0; i < 130; i++) { if (u > .6 && i % 2) continue; const a = i / 130 * PI * 2; B(g, f.x + cos(a) * X.rx * m, f.y + sin(a) * X.ry * m, u < .4 ? w : 1, u < .4 ? 2 : 1, c); } }
    if (t < .3) for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7 + rnd(i), beat = round(t * 24); bolt(g, f.x, f.y - 20, f.x + cos(a) * X.rx * 1.3, f.y - 20 + sin(a) * X.ry * 1.6, beat * 11 + i); }
    for (let i = 0; i < 26; i++) { const v = t / (.5 + .25 * rnd(i)); if (v >= 1) continue; const a = i * 2.4, R = .2 + 1.3 * v, x = f.x + cos(a) * X.rx * R, y = f.y + sin(a) * X.ry * R - sin(v * PI) * (20 + 60 * rnd(i + 2)); if (i % 3) disc(g, x, y, max(2, round(5 * (1 - v))), BLACK); else { B(g, x - 2, y, 4, 3); B(g, x, y, 2, 1, '#6a5a78'); } }
  }

  // --- C: the grand one (Nick: a huge black hole). Night falls, the whole screen runs into it, the ground is torn up, it shrinks to a point and gives everything back ---
  const NOVAS = [], GONE_C = 1.3, UP = 70, BIG = 220, HANG = 210, WIDE = 1.5; // where it bursts over the spot, how big it grows, how high it hangs once thrown, how far the view draws back
  const boomAt = (f) => f.throw + N.pull;
  // over the head: a marble at first, then bigger and faster until it is enormous
  const heldR = (u) => 5 + (BIG - 5) * clamp((u - .08) / .9, 0, 1) ** 2.2;
  // where the thrown one is: it falls from over the head to the spot, hangs there, and shrinks to a point before it bursts
  function orbAt(f) {
    if (f.t < f.throw) { const k = (f.t / f.throw) ** 2; return { x: f.ox + (f.x - f.ox) * k, y: (f.oy - 48 - BIG) + (f.y - HANG - f.oy + 48 + BIG) * k, r: BIG }; }
    const q = clamp((f.t - boomAt(f) + .24) / .22, 0, 1); return { x: f.x, y: f.y - HANG + (HANG - UP) * q * q, r: BIG * (1 - .96 * q * q) };
  }
  // the whole sky falls into it: long streaks from the edges of the screen
  function sky(g, x, y, t) {
    for (let i = 0; i < 90; i++) { const u = (t * (.7 + rnd(i) * .8) + rnd(i + 2)) % 1, a = i * 2.4 + u * 1.3, d = 720 * (1 - u * u) + 20, len = 4 + u * 30; for (let k = 0; k < len; k += 3) { const R = d + k, A = a - k * .004; B(g, x + cos(A) * R, y + sin(A) * R * .7, u > .6 ? 2 : 1, 1, k < 6 ? (i % 4 ? EDGE[2] : '#ffffff') : i % 3 ? EDGE[1] : BLACK); } }
  }
  // slabs of ground torn loose, turning as they rise into it
  function slabs(g, f, x, y, r) {
    for (let i = 0; i < 22; i++) {
      const u = clamp((f.t - .25 - rnd(i) * .9) / .8, 0, 1); if (u <= 0 || u >= 1) continue; const a = i * 2.4 + u * 2.2, far = 1 - u * u, X = x + cos(a) * (N.rx * (.5 + .7 * rnd(i + 3))) * far, Y = f.y + sin(a) * N.ry * (.5 + .6 * rnd(i + 5)) * far + (y - f.y) * u * u, w = round(3 + 5 * rnd(i + 1)) * (1 - u * .6);
      B(g, X - w, Y - w / 2, w + 1, w / 2 + 2, BLACK); B(g, X - w + 2, Y - w / 2, max(1, w - 1), 1, '#8a7a66'); B(g, X - w + 2, Y - w / 2 + 2, max(1, w - 1), max(1, w / 2), '#4a3e34');
    }
  }
  function star(g, f) { // on the ground, under the bodies
    const t = f.t - f.throw; if (t < 0) return;
    if (t < N.pull) {
      const k = sin(min(1, t / .35) * PI / 2), rx = N.rx * k, ry = N.ry * k; if (rx < 8) return;
      lake(g, f.x, f.y, rx * .5, ry * .5); spiral(g, f.x, f.y, 14, rx * 1.3, 30, t * 1.3, N.ry / N.rx);
      cracks(g, { x: f.x, y: f.y, t });
    } else if (t < N.pull + .7) { cracks(g, { x: f.x, y: f.y, t: X.shut + .1 + (t - N.pull) * .7 }); }
  }
  // the hole itself, wherever it is
  function body(g, x, y, r, t) {
    r = round(r / 2) * 2; const beat = round(t * 16), rim = r > 90 ? 2 : 1;
    disc(g, x, y, r + 6 * rim, EDGE[0]); disc(g, x, y, r + 4 * rim, EDGE[1]); disc(g, x, y, r + 2 * rim, EDGE[2]); disc(g, x, y, r);
    shine(g, x, y, r + 3 * rim, r + 3 * rim, t);
    for (let i = 0; i < 4 + round(r / 30); i++) { const a = rnd(beat * 7 + i) * PI * 2, R = r * 1.25 + 40 * rnd(beat + i); bolt(g, x + cos(a) * r, y + sin(a) * r, x + cos(a) * R, y + sin(a) * R, beat * 13 + i); }
  }
  // being made: the pirate holds it up while it grows
  function held(g, p, u) {
    const t = u * p.move.wu, r = heldR(u), x = p.x, y = p.y - 48 - r;
    if (u > .25) sky(g, x, y, t);
    body(g, x, y, r + sin(t * 34) * 2.5 * u, t);
    for (let i = 0; i < 16; i++) { const v = (t * 1.8 + rnd(i)) % 1, a = i * 2.4, R = (r + 90) * (1 - v); if (R > r * .4) for (let d = 0; d < 10; d += 2) B(g, x + cos(a) * (R + d), y + sin(a) * (R + d), 1, 1, i % 3 ? EDGE[1] : '#ffffff'); }
    wisp(g, p.x - 8, p.y - 40, (t * 2) % 1, 1); wisp(g, p.x + 8, p.y - 40, (t * 2 + .5) % 1, 2); // it pours up out of both hands
    slabs(g, { t, y: p.y }, x, y, r);
  }
  function orb(g, f) { // thrown, then pulling
    const t = f.t, B0 = boomAt(f); if (t >= B0) return;
    const { x, y, r } = orbAt(f);
    sky(g, x, y, t + 1.5);
    body(g, x, y, r + sin(t * 34) * 2.5, t + 1.5);
    if (t >= f.throw) slabs(g, { t: (t - f.throw) * 2, y: f.y }, x, y, r);
    if (t > B0 - .24) { const u = clamp((t - B0 + .24) / .24, 0, 1); for (let i = 0; i < 24; i++) { const a = i / 24 * PI * 2 + rnd(i), R = r + 200 * (1 - u); for (let d = R; d < R + 40; d += 2) B(g, x + cos(a) * d, y + sin(a) * d, 1, 1, i % 2 ? '#ffffff' : EDGE[2]); } } // everything left snaps in
  }
  // the instant it bursts: two very short frames, white with black lines and then black with white ones
  function impact(g, W, f) {
    const t = f.t - boomAt(f); if (t < 0 || t >= .1) return; const [cx, cy] = W.camera(), white = t < .05, x = f.x, y = f.y - UP;
    g.fillStyle = white ? '#f4eaff' : BLACK; g.fillRect(cx - 8, cy - 8, 1620, 920);
    for (let i = 0; i < 52; i++) { const a = i / 52 * PI * 2 + rnd(i) * .1, from = 50 + 70 * rnd(i + 5); for (let d = from; d < 900; d += 4) { const w = 1 + round((d - from) / 110); B(g, x + cos(a) * d, y + sin(a) * d * .8, w, w, white ? BLACK : i % 3 ? '#ffffff' : EDGE[1]); } }
    disc(g, x, y, 34, white ? BLACK : '#ffffff'); disc(g, x, y, 24, white ? '#f4eaff' : BLACK);
  }
  function shatter(g, f) { // it gives everything back
    const t = f.t - boomAt(f) - .1; if (t < 0 || t > GONE_C - .1) return; const x = f.x, y = f.y - UP, big = 1 + .06 * f.fed;
    blast(g, f, t * .8);
    if (t < .5) { const u = t / .5, r = round((60 + 230 * (1 - (1 - u) ** 3)) * big / 2) * 2, open = u > .12 ? (u - .12) * 1.14 : 0; // a shell that swells across the screen and opens from the middle
      for (let j = -r; j <= r; j += 2) { const w = round(sqrt(max(0, r * r - j * j)) / 2) * 2, h = round(sqrt(max(0, (r * open) ** 2 - j * j)) / 2) * 2; if (!w) continue; for (const [a, b] of h ? [[-w, -h], [h, w]] : [[-w, w]]) if (b > a) { const n = (b - a) / 2; B(g, x + a - 6, y + j, n + 6, 1, u < .3 ? '#ffffff' : EDGE[2]); B(g, x + a - 2, y + j, n + 2, 1, EDGE[1]); B(g, x + a, y + j, n, 1); } } }
    for (const [late, far, c, w] of [[0, 560, '#ffffff', 3], [.08, 480, EDGE[2], 2], [.18, 400, EDGE[1], 2], [.3, 320, BLACK, 2]]) { const u = (t - late) / .65; if (u < 0 || u >= 1) continue; const R = 20 + far * (1 - (1 - u) ** 2), n = round(R * 2); for (let i = 0; i < n; i++) { if (u > .6 && i % 2) continue; const a = i / n * PI * 2; B(g, x + cos(a) * R, y + sin(a) * R * .62, u < .4 ? w : 1, u < .4 ? 2 : 1, c); } }
    for (let i = 0; i < 40; i++) { const u = t / (.55 + .2 * rnd(i)); if (u >= 1) continue; const a = i / 40 * PI * 2 + rnd(i), R = 30 + 540 * (1 - (1 - u) ** 2) * (.7 + .5 * rnd(i + 1)), len = 44 * (1 - u) + 4; for (let d = R; d < R + len; d += 2) B(g, x + cos(a) * d, y + sin(a) * d * .72, u < .3 ? 2 : 1, 1, i % 3 ? BLACK : d > R + len * .6 ? '#ffffff' : EDGE[1]); }
    for (let i = 0; i < 30 + 6 * f.fed; i++) { const v = t / (.7 + .4 * rnd(i)); if (v >= 1) continue; const a = i * 2.4 + 1, R = 24 + 340 * v, X = x + cos(a) * R, Y = y + sin(a) * R * .7 - sin(v * PI) * 46 * rnd(i + 2) + 60 * v * v; if (i % 3 === 0 && v < .75) dot(g, X, Y); else { B(g, X, Y, v < .5 ? 4 : 2, v < .5 ? 3 : 1); if (i % 2) B(g, X, Y, 2, 1, '#8a7a66'); } }
    if (t > .35 && t < 1.1) for (let i = 0; i < 16; i++) { const u = (t - .35) / .75; wisp(g, x + (rnd(i) - .5) * 180, f.y + (rnd(i + 4) - .5) * 90, clamp(u + rnd(i + 8) * .3 - .15, 0, 1), i); }
  }

  // a small round hole, five big pixels across: a disc that size would come out square
  const dot = (g, x, y) => { B(g, x - 2, y - 4, 3, 5, EDGE[1]); B(g, x - 4, y - 2, 5, 3, EDGE[1]); B(g, x - 2, y - 2, 3, 3); };
  // what has been swallowed so far circles the pirate, one small hole each
  function kept(g, p, now) {
    const n = p === null ? 0 : p.fk && p.abFed === undefined ? (p.fruit === 'abyss' ? p.fk[0] | 0 : 0) : p.abFed | 0;
    for (let i = 0; i < min(N.fed, n); i++) { const a = now / 600 + i * PI * 2 / n, x = p.x + cos(a) * 18, y = p.y - 24 + sin(a) * 7; dot(g, x, y); }
  }

  // over whoever stands in it: black up to the ankles, climbing
  function sunk(g, f, W) {
    if (f.t < OPEN || f.t >= X.shut) return;
    for (const e of W.enemies()) { if (!e.alive || still(e) || !inside(f, e)) continue; const h = round(4 + 6 * clamp((f.t - OPEN) / 1, 0, 1)), w = e.r + 4;
      for (let j = 0; j <= h; j += 2) B(g, e.x - w, e.y - h + j + 2, w, 1); // black over the feet, no rim of its own: it is the same black as the pool
      for (let i = -w - 2; i <= w + 2; i += 2) { const v = i / (w + 2), y = e.y - h + 2 + 2 * sqrt(max(0, 1 - v * v)) + (((i / 2 + round(f.t * 12)) & 3) === 0 ? 2 : 0); B(g, e.x + i, y, 1, 1, EDGE[1]); } } // one ripple where they go under
  }

  // --- where a blow lands: a black hole opens on them, drinks, and shuts to nothing. Nothing flies out ---
  const LAND = [];
  const swell = (t, grow, shut, end) => (t < grow ? sin(t / grow * PI / 2) : t < shut ? 1 + .08 * sin(t * 40) : max(0, 1 - ((t - shut) / (end - shut)) ** 2));
  // thin lines that snap into the point where the hole shut
  const snap = (g, x, y, u, n, R, sd) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + sd, far = R * (1 - u), len = R * .6 * (1 - u) + 4; for (let d = far; d < far + len; d += 2) B(g, x + cos(a) * d, y + sin(a) * d, 1, 1); } };
  function swallow(g, L) {
    const t = L.t, [x, y] = [L.x, L.y - 24], big = L.n >= 5, k = swell(t, .09, .26, .38);
    if (k > 0) hole(g, x, y, round((L.n === 6 ? 30 : big ? 20 : 13) * k), t * 1.6 + L.sd, 16 + (big ? 40 : 20) * k, big ? 16 : 10);
    else if (t < .5) snap(g, x, y, (t - .38) / .12, big ? 14 : 8, big ? 48 : 26, L.sd);
  }
  // --- the fourth hit: the ground turns into a hole, and a great black one opens over it ---
  const RX = 40, RY = 20, LIFE4 = 1.3, SHUT = .72, GONE = .95;
  const spot = (q) => [q.x + cos(q.face) * 56, q.y + sin(q.face) * 42];
  function maw(g, x, y, grow, t) {
    const rx = RX * grow, ry = RY * grow; if (rx < 4) return;
    halo(g, x, y, rx, rx + 12, .5);
    for (const [more, c] of [[4, EDGE[0]], [2, EDGE[1]], [0, BLACK]]) for (let j = -round((ry + more) / 2) * 2; j <= ry + more; j += 2) { const w = round((rx + more) * sqrt(max(0, 1 - (j / (ry + more)) ** 2)) / 2) * 2; if (w) B(g, x - w, y + j, w, 1, c); }
    shine(g, x, y, rx + 1, ry + 1, t * .6);
    spiral(g, x, y, rx, rx * 1.9, 12, t, .5);
  }
  // loose stones drawn in from all round, stretched as they fall
  function debris(g, x, y, t, R, flat) {
    for (let i = 0; i < 16; i++) { const u = (t * 1.5 + rnd(i)) % 1, a = i * 2.4 + u * 2.5, d = R * (1 - u * u); for (let j = 0; j < 1 + round(u * 3); j++) B(g, x + cos(a - j * .07) * (d + j * 2), y + sin(a - j * .07) * (d + j * 2) * flat, u > .6 || i % 3 ? 1 : 2, u > .6 || i % 3 ? 1 : 2); }
  }
  // while the arm is up: it opens under them
  function open4(g, q) {
    const k = clamp((q.u - .1) / .9, 0, 1); if (!k || q.u >= 1) return; const [x, y] = spot(q);
    maw(g, x, y, k, q.u); debris(g, x, y, q.u, 70, .5);
  }
  function erupt(g, L, front) {
    const t = L.t; if (t > LIFE4) return;
    if (!front) { maw(g, L.x, L.y, t < SHUT ? 1 : 1 - clamp((t - SHUT) / (LIFE4 - SHUT), 0, 1), 1 + t); return; }
    const x = L.x, y = L.y - 24, k = swell(t, .14, SHUT, GONE);
    if (k > 0) { const r = round(26 * k); hole(g, x, y, r, t * 1.8 + L.sd, 30 + 40 * k, 18); debris(g, x, y, t, 30 + 44 * k, .8); }
    else if (t < GONE + .16) snap(g, x, y, (t - GONE) / .16, 14, 56, L.sd);
    if (t < .3) { const u = 1 - t / .3; for (let i = 0; i < 40; i++) { const a = i / 40 * PI * 2; B(g, x + cos(a) * (18 + 52 * u), y + sin(a) * (18 + 52 * u) * .8, 1, 1); } } // a ring that closes instead of spreading
  }

  // --- on the enemy: the dark clings to them for a moment ---
  function clings(g, e, now, mark) {
    const t = now / 1000, P = window.PX.pen(g);
    for (let i = 0; i < 4; i++) { const u = (t * 1.6 + i * .27 + e.id * .13) % 1; wisp(P, e.x + [-10, 9, -3, 6][i], e.y - [6, 14, 26, 2][i] - (thrownLift(e, now, mark) || 0), u, i + e.id); }
    P.flush();
  }
  const thrownLift = (e, now, mark) => (e.marks && e.marks.ab_up === mark ? (thrown(e, now, mark) || {}).lift : 0);

  // ================= the world =================
  const moment = (m, t) => (t < m.wu ? t / m.wu : t < m.wu + m.act ? 1 + (t - m.wu) / m.act : min(3, 2 + (t - m.wu - m.act) / m.rec));
  function blows(W) {
    const L = [];
    for (const p of [W.player, ...W.mates.values()]) { const m = p.state === 'attack' && p.move, n = m && /^cast:ab_m([1-4])$/.exec(m.clip); if (!n || p.away) continue; L.push({ p, n: +n[1], x: p.x, y: p.y, face: p.face, u: moment(m, p.t) }); }
    return L;
  }
  function world(W, dt) {
    surge(W, dt); seeTides(W, dt); seeCrowns(W, dt); pulls(W, dt); seeSuns(W, dt);
    for (let i = LAND.length - 1; i >= 0; i--) if ((LAND[i].t += dt) >= LAND[i].life) LAND.splice(i, 1);
    const now = new Set();
    for (const q of blows(W)) if (q.u >= 1) {
      now.add(q.p); if (q.p.abLanded) continue; q.p.abLanded = 1;
      const [x, y] = q.n === 4 ? spot(q) : [q.x + cos(q.face) * (q.n === 3 ? CFG.lashReach : 30), q.y + sin(q.face) * (q.n === 3 ? CFG.lashReach * .7 : 24)];
      LAND.push({ x, y, n: q.n, t: q.n === 3 ? -.04 : 0, life: q.n === 4 ? LIFE4 : .5, sd: Math.random() * 9 });
      if (hypot(x - W.player.x, y - W.player.y) > 320) continue;
      if (q.n === 4) { W.noise(.5, .24, 130); W.noise(.3, .14, 1800); W.tone(44, .8, 'sine', .25, -18); W.tone(150, .4, 'sawtooth', .06, -110); W.shake(8); if (q.p === W.player) W.freeze(.08); }
      else if (q.n === 3) { W.noise(.22, .14, 900); W.tone(260, .25, 'sawtooth', .05, -200); W.tone(60, .3, 'sine', .15, -20); W.shake(3); }
      else { W.noise(.14, .14, 340); W.tone(q.n === 1 ? 110 : 140, .24, 'sine', .15, -60); W.tone(420, .12, 'sawtooth', .03, -320); W.shake(2); }
    }
    for (const p of [W.player, ...W.mates.values()]) if (!now.has(p)) p.abLanded = 0;
    // X: a pool opens where each palm came down (friends see it too), turns, and shuts
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:ab_x' && !p.away ? p.move : null, on = m && p.t >= m.wu && m.x;
      if (on && !p.abPool) { const f = { x: p.x + m.x[0], y: p.y + m.x[1], t: 0, mine: p === W.player }; POOLS.push(f); if (hypot(f.x - W.player.x, f.y - W.player.y) < 340) { W.noise(.7, .2, 120); W.noise(.4, .12, 700); W.tone(70, 1.4, 'sine', .22, -30); W.tone(220, .6, 'sawtooth', .05, -180); W.shake(5); } }
      p.abPool = on ? 1 : 0;
    }
    drink(W, dt); collapse(W, dt);
    for (const p of [W.player, ...W.mates.values()]) {
      const m = casting(p), near = hypot(p.x - W.player.x, p.y - W.player.y) < 420;
      if (m && p.t < m.wu) { if (near) { if (!p.abGrow) { W.noise(m.wu, .16, 200); W.tone(30, m.wu, 'sine', .2, 50); W.tone(60, m.wu, 'sawtooth', .07, 260); } W.shake(1 + round(5 * p.t / m.wu)); } p.abGrow = 1; } else p.abGrow = 0;
      const on = m && p.t >= m.wu && m.x;
      if (on && !p.abStar) { const f = { x: p.x + m.x[0], y: p.y + m.x[1], ox: p.x, oy: p.y, throw: m.act, who: p, t: 0, fed: p === W.player ? p.abFed || 0 : p.abHad || 0, mine: p === W.player }; NOVAS.push(f); if (near) { W.noise(N.pull + m.act, .18, 400); W.tone(420, N.pull + m.act, 'sine', .09, -380); } }
      p.abStar = on ? 1 : 0; if (p !== W.player && p.fk && p.fk[0]) p.abHad = p.fk[0];
    }
    for (let i = NOVAS.length - 1; i >= 0; i--) {
      const f = NOVAS[i], was = f.t, B0 = boomAt(f); f.t += dt; const near = hypot(f.x - W.player.x, f.y - W.player.y) < 420;
      if (f.t < f.throw && !casting(f.who)) { NOVAS.splice(i, 1); continue; } // struck out of it before it left the hands
      if (near && was < f.throw && f.t >= f.throw) { W.noise(.8, .25, 110); W.tone(45, .9, 'sine', .25, -15); W.shake(14); }
      if (near && f.t < B0 - .22) W.shake(5);
      if (near && was < B0 && f.t >= B0) { W.noise(1.4, .3, 80); W.noise(.5, .2, 1200); W.noise(.2, .2, 4000); W.tone(36, 1.5, 'sine', .3, -14); W.tone(110, .7, 'sawtooth', .1, -80); W.shake(22); W.noise(2, .2, 50); W.tone(70, 1.8, 'triangle', .12, -40); if (f.mine) W.freeze(.2); }
      if (f.t > B0 + GONE_C) NOVAS.splice(i, 1);
    }
    for (let i = POOLS.length - 1; i >= 0; i--) {
      const f = POOLS[i], was = f.t; f.t += dt;
      if (was < X.shut && f.t >= X.shut) { LAND.push({ x: f.x, y: f.y, n: 6, t: 0, life: .5, sd: Math.random() * 9 }); if (hypot(f.x - W.player.x, f.y - W.player.y) < 340) { W.noise(.6, .26, 130); W.noise(.3, .14, 1800); W.tone(42, .9, 'sine', .27, -16); W.shake(14); W.noise(1.1, .16, 70); W.tone(150, .5, 'sawtooth', .08, -120); if (f.mine) W.freeze(.12); } }
      if (f.t > X.shut + AFTER) POOLS.splice(i, 1);
    }
    // Z: heard when the hole opens, seen and heard again when it crushes
    for (const p of [W.player, ...W.mates.values()]) {
      const m = p.state === 'attack' && p.move && p.move.clip === 'cast:ab_z' && !p.away ? p.move : null, at = !m ? 0 : p.t >= m.wu + Z.crush ? 2 : p.t >= m.wu ? 1 : 0, was = p.abGrip || 0; p.abGrip = at; if (at <= was) continue;
      const near = hypot(p.x - W.player.x, p.y - W.player.y) < 320; if (!near) continue;
      if (at === 1) { W.noise(.4, .14, 500); W.tone(300, .35, 'sawtooth', .05, -260); W.tone(55, .5, 'sine', .18, 20); }
      else if (m.x) { LAND.push({ x: p.x + m.x[0], y: p.y + m.x[1], n: 5, t: 0, life: .5, sd: Math.random() * 9 }); W.noise(.4, .22, 160); W.noise(.2, .12, 1800); W.tone(46, .6, 'sine', .24, -18); W.shake(6); if (p === W.player) W.freeze(.07); }
    }
  }
  const casting = (p) => (p && p.state === 'attack' && p.move && p.move.clip === 'cast:ab_c' && !p.away ? p.move : null);
  const growing = (W) => [W.player, ...W.mates.values()].filter((p) => casting(p) && p.t < p.move.wu);
  // the view draws back while one grows or hangs on this screen
  function zoom(Z, W) {
    const me = W.player, soft = (k) => k * k * (3 - 2 * k); let v = 0;
    for (const p of growing(W)) if (hypot(p.x - me.x, p.y - me.y) < 420) v = max(v, soft(clamp(p.t / 1.1, 0, 1)));
    for (const f of NOVAS) if (hypot(f.x - me.x, f.y - me.y) < 420) v = max(v, soft(1 - clamp((f.t - boomAt(f) - .7) / .55, 0, 1)));
    if (v > 0) Z.v = max(Z.v, round((1 + (WIDE - 1) * v) * 16) / 16);
    // the black sun: all of the island
    let u = 0; if (me.state === 'attack' && me.move && me.move.clip === 'cast:ab_sun' && me.t < me.move.wu) u = soft(clamp(me.t / me.move.wu, 0, 1));
    for (const f of SUNS) if (heard(f, W)) u = max(u, soft(1 - clamp((f.t - SUN.hold - 1.4) / .6, 0, 1)));
    if (u > 0) Z.v = max(Z.v, round((1 + (SUN.view - 1) * u) * 32) / 32);
  }
  const paint = (g, fn) => { const P = window.PX.pen(g); fn(P); P.flush(); };
  // below the bodies: the hole in the ground
  function under(g, now, W) {
    const L = blows(W), G = grips(W); const up = [W.player, ...W.mates.values()].filter((p) => p.fruit === 'abyss' && !p.away && p.state !== 'dead' && awakeOf(p, W.player));
    if (!L.length && !LAND.length && !G.length && !POOLS.length && !NOVAS.length && !growing(W).length && !TIDES.length && !CROWNS.length && !SUNS.length && !up.length) return;
    dusk(g, W); for (const f of SUNS) shade(g, f); for (const p of up) aura(g, p, now); paint(g, (P) => { for (const f of NOVAS) star(P, f); for (const f of POOLS) { cracks(P, f); pool(P, f); } for (const p of G) grasp(P, p, 0); for (const l of LAND) if (l.n === 4 && l.t >= 0) erupt(P, l, 0); for (const q of L) { if (q.n === 4) open4(P, q); } });
  }
  // above them: what is in the hand, the crescents, the lash, the black holes where blows land
  function over(g, now, W) {
    const L = blows(W), G = grips(W), fed = [W.player, ...W.mates.values()].filter((p) => p.fruit === 'abyss' && !p.away); if (!L.length && !LAND.length && !G.length && !POOLS.length && !NOVAS.length && !SUNS.length && !fed.length) return;
    paint(g, (P) => { for (const p of fed) kept(P, p, now); for (const p of growing(W)) held(P, p, clamp(p.t / p.move.wu, 0, 1)); for (const f of NOVAS) { orb(P, f); impact(P, W, f); shatter(P, f); } for (const f of POOLS) { sunk(P, f, W); storm(P, f); burst(P, f); blast(P, f); } for (const p of G) grasp(P, p, 1); for (const q of L) { if (q.u < .85) gather(P, q); if (q.n === 1) over1(P, q); if (q.n === 2) over2(P, q); if (q.n === 3) lash(P, q); } for (const l of LAND) { if (l.t < 0) continue; if (l.n === 4) erupt(P, l, 1); else swallow(P, l); } });
    for (const f of SUNS) sunOver(g, W, f);
  }
  const reset = (p) => { FIELDS.length = 0; STARS.length = 0; SURGE.length = 0; TIDES.length = 0; CROWNS.length = 0; SUNS.length = 0; PULLS.length = 0; if (p) p.abFed = p.awake = p.awakeCd = 0; }, leave = () => { SUNS.length = 0; PULLS.length = 0; CROWNS.length = 0; TIDES.length = 0; SURGE.length = 0; LAND.length = 0; POOLS.length = 0; NOVAS.length = 0; FIELDS.length = 0; STARS.length = 0; };

  const voidGrip = K.move('Void Grip', 'A black hole opens in your palm, drags one enemy into your hand and crushes them. They cannot act while you have them.', 'ab_z', 200, [Z.wu, Z.act, Z.rec], 22, 55, 7, { parts: 'ab_grip', icon: 'fruit_abyss_z', knock: 1 });
  const horizonMove = K.move('Event Horizon', 'The ground turns into one wide black hole. Whoever stands on it sinks, is drawn to the middle, and it shuts on them.', 'ab_x', 300, [X.wu, X.act, X.rec], 32, 100, 13, { parts: 'ab_horizon', icon: 'fruit_abyss_x', knock: 1 });
  const supernova = K.move('Supernova', 'Raise a black hole over your head until it is enormous, then hurl it. It gathers everyone in, bursts and throws back all it has taken. Stronger for every enemy your dark has swallowed.', 'ab_c', 440, [N.wu, N.act, N.rec], 45, 140, 22, { parts: 'ab_nova', icon: 'fruit_abyss_c', knock: 1 });
  const blackTide = K.move('Black Tide', 'A wave of darkness full of grasping hands rears up, rolls over everyone ahead, carries them off and breaks on them.', 'ab_tide', 420, [TIDE.wu, TIDE.act, TIDE.rec], 40, 120, 12, { parts: 'ab_grip', icon: 'fruit_abyss_z', knock: 1 });

  const fangCrown = K.move('Fang Crown', 'A wide black hole opens and a crown of huge fangs rises round it. Whoever is inside is dragged to the middle, and the jaws close on them.', 'ab_crown', 560, [CROWN.wu, CROWN.act, CROWN.rec], 42, 140, 13, { parts: 'ab_horizon', icon: 'fruit_abyss_x', knock: 1 });

  const blackSun = K.move('Black Sun', 'A sun of darkness as wide as the island rises over it, drags the land and everyone up into itself, then falls in and bursts.', 'ab_sun', 750, [SUN.wu, SUN.act, SUN.rec], 60, 130, 60, { parts: 'ab_nova', icon: 'fruit_abyss_c', knock: 1 });

  K.add({
    id: 'abyss',
    fruit: { name: 'Yami Yami no Mi', type: 'Logia', rarity: 'legendary', color: '#b45cf0', dark: '#000000', role: 'Darkness', moves: [voidGrip, horizonMove, supernova], awake: [blackTide, fangCrown, blackSun], passive: 'Your grip snuffs out power: a body of light turns solid. You deal and take 10% more damage.', desc: 'A black fruit with a hollow in its side that no light comes back out of. It is strangely cold, and your hand wants to stay on it.' },
    casts: {
      // eight drawings each. 1: draw back low, coil, up high, over, contact as the wind-up ends, follow through, held, stance
      ab_m1: [[0, {}], [.3, { r: [-4, 2], l: [4, 4], ang: -60, lean: -2, crouch: 3, wide: 2 }], [.66, { r: [-6, -10], l: [7, 0], ang: -130, lean: -4, crouch: 1, wide: 3, hop: 2 }], [.86, { r: [5, -8], l: [4, 2], ang: -70, lean: 2, crouch: 1, wide: 4 }], [1, { r: [13, 1], l: [-4, 4], ang: 20, lean: 6, crouch: 4, wide: 5 }], [1.35, { r: [8, 9], l: [-6, 3], ang: 75, lean: 6, crouch: 6, wide: 5 }], [2.35, { r: [6, 9], l: [-4, 4], ang: 80, lean: 3, crouch: 4, wide: 4 }], [3, {}]],
      // 2: the backhand. across the body, far round, turn, out as the wind-up ends, through, held high, settle
      ab_m2: [[0, {}], [.3, { r: [-3, 5], l: [4, 4], ang: 140, lean: -2, crouch: 3, wide: 3 }], [.66, { r: [-9, 2], l: [8, 1], ang: 186, lean: -5, crouch: 4, wide: 4 }], [.86, { r: [0, 7], l: [3, 3], ang: 95, lean: 0, crouch: 4, wide: 5 }], [1, { r: [12, 1], l: [-5, 3], ang: 0, lean: 5, crouch: 3, wide: 5 }], [1.35, { r: [11, -6], l: [-7, 3], ang: -50, lean: 6, crouch: 2, wide: 5 }], [2.35, { r: [9, -6], l: [-5, 4], ang: -55, lean: 3, crouch: 2, wide: 4 }], [3, {}]],
      // 3: the lash. sink, hand to the ground, coil, flick, the whole arm out as it flies, haul back, settle
      ab_m3: [[0, {}], [.3, { r: [-3, 7], l: [4, 3], ang: 100, lean: -1, crouch: 5, wide: 4 }], [.66, { r: [-7, 9], l: [8, 1], ang: 120, lean: -3, crouch: 7, wide: 5 }], [.86, { r: [5, 9], l: [2, 3], ang: 40, lean: 4, crouch: 6, wide: 6 }], [1, { r: [15, 4], l: [-6, 3], ang: 5, lean: 8, crouch: 5, wide: 6 }], [1.4, { r: [14, 2], l: [-6, 3], ang: -5, lean: 7, crouch: 4, wide: 6 }], [2.35, { r: [-5, 0], l: [6, 1], ang: -45, lean: -5, crouch: 3, wide: 4 }], [3, {}]],
      // Z: the open palm goes out, held as the hole grows, out as it takes hold, hauled back to the hip, cocked, driven in, held, stance
      ab_z: [[0, {}], [.4, { r: [6, -2], l: [-2, 4], ang: -10, lean: 1, crouch: 3, wide: 4 }], [1, { r: [15, -3], l: [-6, 3], ang: -5, lean: 5, crouch: 3, wide: 6 }], [1.45, { r: [4, 1], l: [-3, 3], ang: 0, lean: -3, crouch: 4, wide: 6 }], [1.6, { r: [-5, 2], l: [8, 1], ang: -20, lean: -5, crouch: 5, wide: 6 }], [1.73, { r: [15, 1], l: [-7, 4], ang: 0, lean: 8, crouch: 4, wide: 7 }], [2.4, { r: [12, 3], l: [-5, 4], ang: 15, lean: 5, crouch: 4, wide: 5 }], [3, {}]],
      // X: rise on the toes, both arms high, held, down, palm to the ground as the wind-up ends, pressed there, rising, stance
      ab_x: [[0, {}], [.35, { r: [-2, -10], l: [3, -9], ang: -100, lean: -2, crouch: 0, wide: 3, hop: 3 }], [.7, { r: [-3, -15], l: [4, -14], ang: -95, lean: -5, crouch: 0, wide: 3, hop: 8 }], [.88, { r: [6, -2], l: [2, 2], ang: 20, lean: 3, crouch: 4, wide: 5, hop: 2 }], [1, { r: [11, 11], l: [-3, 6], ang: 90, lean: 8, crouch: 10, wide: 8 }], [2, { r: [11, 12], l: [-4, 6], ang: 90, lean: 9, crouch: 11, wide: 8 }], [2.5, { r: [6, 5], l: [-2, 4], ang: 50, lean: 4, crouch: 5, wide: 5 }], [3, {}]],
      // C: hands together at the chest, raised, both arms high as it swells, straining under it, leaning back, hurled down, held there, stance
      ab_c: [[0, {}], [.16, { r: [1, 1], l: [3, 1], ang: -80, lean: 1, crouch: 4, wide: 4 }], [.38, { r: [-3, -13], l: [4, -13], ang: -90, lean: -2, crouch: 1, wide: 5, hop: 2 }], [.75, { r: [-5, -15], l: [6, -15], ang: -95, lean: -5, crouch: 4, wide: 7 }], [1, { r: [-9, -12], l: [2, -14], ang: -125, lean: -8, crouch: 6, wide: 8 }], [1.75, { r: [14, 4], l: [10, 5], ang: 30, lean: 9, crouch: 9, wide: 8 }], [2.5, { r: [13, 5], l: [9, 6], ang: 40, lean: 7, crouch: 8, wide: 8 }], [3, {}]],
      // awakened Z: sink low, sweep both arms back, rise, and throw them forward with all the dark behind them
      // awakened C: hands to the chest, lifted slowly, both arms straight up under it, then clenched and dragged down
      ab_sun: [[0, {}], [.2, { r: [1, 2], l: [3, 2], ang: -80, lean: 1, crouch: 6, wide: 5 }], [.55, { r: [-3, -12], l: [4, -12], ang: -90, lean: -3, crouch: 2, wide: 6, hop: 2 }], [1, { r: [-6, -16], l: [7, -16], ang: -95, lean: -7, crouch: 0, wide: 6, hop: 10 }], [1.8, { r: [-7, -15], l: [8, -15], ang: -100, lean: -7, crouch: 2, wide: 8, hop: 6 }], [2.4, { r: [10, 6], l: [6, 6], ang: 60, lean: 7, crouch: 9, wide: 8 }], [3, {}]],
      // awakened X: both arms high on the toes, then both palms to the ground
      ab_crown: [[0, {}], [.35, { r: [-4, -10], l: [4, -10], ang: -100, lean: -3, crouch: 0, wide: 5, hop: 3 }], [.75, { r: [-7, -15], l: [8, -15], ang: -100, lean: -6, crouch: 0, wide: 5, hop: 8 }], [1, { r: [11, 11], l: [4, 11], ang: 90, lean: 9, crouch: 11, wide: 9 }], [2.3, { r: [11, 12], l: [3, 12], ang: 90, lean: 9, crouch: 11, wide: 9 }], [3, {}]],
      ab_tide: [[0, {}], [.3, { r: [-6, 8], l: [6, 8], ang: 120, lean: -3, crouch: 7, wide: 6 }], [.65, { r: [-10, -4], l: [2, -6], ang: -140, lean: -7, crouch: 3, wide: 6 }], [.88, { r: [-6, -14], l: [2, -14], ang: -100, lean: -5, crouch: 0, wide: 4, hop: 6 }], [1, { r: [14, 2], l: [8, 3], ang: 10, lean: 9, crouch: 8, wide: 8 }], [1.7, { r: [13, 3], l: [8, 4], ang: 20, lean: 7, crouch: 8, wide: 8 }], [3, {}]],
      // 4: both arms rise slowly over the head, a little hop, and everything comes down as the wind-up ends
      ab_m4: [[0, {}], [.25, { r: [0, 0], l: [2, 0], ang: -60, lean: -1, crouch: 4, wide: 4 }], [.6, { r: [-2, -13], l: [2, -13], ang: -100, lean: -3, crouch: 0, wide: 3, hop: 4 }], [.86, { r: [1, -15], l: [4, -14], ang: -90, lean: -4, crouch: 0, wide: 3, hop: 9 }], [1, { r: [11, 8], l: [6, 8], ang: 70, lean: 7, crouch: 9, wide: 7 }], [1.5, { r: [10, 10], l: [5, 10], ang: 80, lean: 6, crouch: 10, wide: 7 }], [2.45, { r: [7, 6], l: [3, 7], ang: 60, lean: 3, crouch: 5, wide: 5 }], [3, {}]],
    },
    run: { 'cast:ab_tide': tide, 'cast:ab_crown': opens(CROWN), 'cast:ab_sun': blacksun, 'cast:ab_z': grip, 'cast:ab_x': horizon, 'cast:ab_c': nova }, cast: () => true, sound: () => true,
    status: { ab_sunk: { slow: .45, max: 2, tick: (W, e, dt, mark) => tugged(W, e, dt, mark, .9), draw: clings },
      ab_sun: { hold: true, max: SUN.hold, tick: (W, e, dt, mark) => tugged(W, e, dt, mark, 2.2), shape: (e, now, mark) => ({ lift: round(min(40, max(0, SUN.hold - SUN.grow - mark.t) * 24) / 2) * 2 }), draw: clings },
      ab_swept: { hold: true, max: 1.2, tick: (W, e, dt, mark) => tugged(W, e, dt, mark, TIDE.fly * .8), draw: clings },
      ab_held: { hold: true, max: 2, tick: (W, e, dt, mark) => tugged(W, e, dt, mark, Z.pull), draw: clings },
      ab_snuff: { snuff: true, light: true, boss: 1, max: P.snuff, draw: clings }, ab_dim: { slow: .7, draw: clings }, ab_tug: { slow: .6, tick: tugged, draw: clings }, ab_up: { slow: .5, shape: thrown, draw: clings } },
    attack, hit, deal, hurt, pack, world, zoom, fine: (ctx, now, W) => title(ctx, W), under, over, reset, leave, style: 'Darkness', things, tick, gear: wake,
    hud: (p, F, W) => { const top = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < top && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Form key: Awakening'}</small>`; },
    hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`,
    icons: { fruit_abyss: ['....cc...', '...cc....', '..dddd...', '.dccccdd.', 'dccddccd.', 'dcddddcd.', 'dccddccd.', '.dccccdd.', '..ddddd..'],
      fruit_abyss_x: ['.........', '.........', '...kkk...', '.kkwwwkk.', 'kwwwkwwwk', 'kwwkkkwwk', 'kwwwwwwwk', '.kkwwwkk.', '...kkk...'],
      fruit_abyss_c: ['w...w...w', '.w..w..w.', '..wkkkw..', '..kkkkk..', 'wwkkkkkww', '..kkkkk..', '..wkkkw..', '.w..w..w.', 'w...w...w'],
      fruit_abyss_z: ['..kkk....', '.kwwwk...', 'kw...wk..', 'kw...wkkk', 'kw...wk.k', '.kwwwk..k', '..kkk..kk', '.......k.', '......kk.'] },
  });
})();
