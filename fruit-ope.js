// Mare dei Sogni: the Ope Ope no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-ope-), through FRUITKIT.add: see docs/fruits/ope.md
// ROOM and Shambles are older and live in room.js, shambles.js and game.js.
//
// The basic attack: inside your own ROOM the blows are three cuts that open farther away than the hand reaches, whatever you hold in it, or nothing. Outside it you fight as always.
'use strict';
(() => {
  const { PI, sin, cos, atan2, hypot, floor, round, min, max, sqrt } = Math;

  // ================= rules =================
  // m adds up to 3.8 (budget of the fruit standard: 3.5-4.6) · range = how far a cut opens (a katana reaches 32)
  const CUTS = [
    { wu: .11, act: .09, rec: .22, m: 1.05, stam: 12, stag: 12, lunge: 8, range: 56, arc: 110, sweep: 1, knock: 12 },
    { wu: .1, act: .09, rec: .22, m: 1.15, stam: 12, stag: 12, lunge: 8, range: 56, arc: 110, sweep: -1, knock: 12 },
    { wu: .17, act: .1, rec: .34, m: 1.6, stam: 18, stag: 24, lunge: 14, range: 68, arc: 56, sweep: 0, knock: 30, last: 1 },
  ];
  const inRoom = (p) => !!p.rm && window.ROOM.inside(p);
  function attack(kind, p) {
    if (kind !== 'light' || !inRoom(p)) return null;
    const n = p.combo % 3;
    return { cast: 'opecut' + (n + 1), mv: { ...CUTS[n], jetBlow: 1 } }; // jetBlow: no common weapon trail, the cut is its own picture
  }
  // X, Amputate: one wide sweep. Everybody in front, inside the ROOM, comes apart and stays so for a moment. Little damage: it is there to stop them
  const AMP = { range: 130, arc: 150, hold: 1.6 };
  const amputate = window.FRUITKIT.move('Amputate', 'One wide sweep inside your ROOM: everybody in front of you comes apart and cannot move for a moment. Little damage. Captains shake it off sooner; the greatest only lose balance. Hold the key: MES, your hand takes one heart and closes on it a moment later. Bosses keep theirs and lose balance.', 'opeamp', 130, [.4, .2, .45], 30, 60, 12, { cry: 1, parts: 'opeamp', icon: 'ope_amputate', knock: 1 });
  const ampTargets = (W, p, list) => { const q = p.room; return !q ? [] : list.filter((t) => { if (t.alive === false) return false; const dx = t.x - p.x, dy = t.y - p.y, d = hypot(dx, dy); if (d > AMP.range + t.r || hypot(t.x - q.x, t.y - q.y) > window.ROOM.CFG.R + t.r) return false; let a = atan2(dy, dx) - p.face; a = atan2(sin(a), cos(a)); return Math.abs(a) <= AMP.arc * PI / 360 + atan2(t.r, max(6, d)); }); };
  // its name is shouted only once it is sure to be an Amputate: the key let go, or too late to become MES (cry: 1 keeps game.js from shouting it at the press)
  function sweep(p, m, dt, W) { if (!m.opeCried && (!W.input.down('fruit2') || p.t >= MES.late)) { m.opeCried = 1; W.cry('Amputate!'); } if (m.done || p.t < m.wu) return; m.done = 1; for (const t of ampTargets(W, p, W.targets())) W.damage(t, m, atan2(t.y - p.y, t.x - p.x)); }
  // C, Gamma Knife: a blade of light, driven into one enemy. It harms from the inside, so armour counts for little. Slow to start, and short: the biggest blow of the fruit
  const GAMMA = { reach: 50, half: .75, step: 34, near: 28 };
  const gamma = window.FRUITKIT.move('Gamma Knife', 'A blade of light grows from your hand, with whatever you hold, and you drive it into one enemy inside your ROOM. It harms from the inside, through armour. Slow to start: miss your moment and you are wide open.', 'opegamma', 380, [.65, .18, .7], 45, 100, 20, { parts: 'opegamma', icon: 'ope_gamma', knock: 60, pierce: .6 });
  // the one it goes into: who you are locked on, otherwise the nearest in front
  const gammaTarget = (W, p, reach) => { let best = null, bd = 1e9; for (const t of W.targets()) { const dx = t.x - p.x, dy = t.y - p.y, d = hypot(dx, dy); if (d > reach + t.r) continue; let a = atan2(dy, dx) - p.face; a = atan2(sin(a), cos(a)); if (Math.abs(a) > GAMMA.half + atan2(t.r, max(6, d))) continue; const v = t === p.lock ? 0 : d; if (v < bd) { bd = v; best = t; } } return best; };
  function thrust(p, m, dt, W) {
    if (p.t > m.wu - .15 && p.t < m.wu) { const t = gammaTarget(W, p, GAMMA.reach + GAMMA.step); if (t) { const d = hypot(t.x - p.x, t.y - p.y); p.face = atan2(t.y - p.y, t.x - p.x); if (d > GAMMA.near + t.r) { const k = min(d - GAMMA.near - t.r, GAMMA.step / .15 * dt); W.walk(p, cos(p.face) * k, sin(p.face) * k); } } } // the last step
    if (m.done || p.t < m.wu) return; m.done = 1; const t = gammaTarget(W, p, GAMMA.reach); if (t) W.damage(t, m, atan2(t.y - p.y, t.x - p.x));
  }
  // The passive, only while you stand in your own ROOM: a dodge carries you farther, and whoever cannot answer (held, staggered or parried) is cut deeper
  const PASSIVE = { far: 1.15, deep: 1.15 };
  function deal(t, m, p) { if (!inRoom(p) || !['stagger', 'parried'].includes(t.state)) return 1; t.opeDeep = performance.now(); return PASSIVE.deep; }
  function tick(p, dt, W) { awakeTick(p, dt, W); holdX(p, dt, W); if (p.state === 'dodge' && p.dodgeDist !== p.opeFar && inRoom(p)) p.opeFar = p.dodgeDist *= PASSIVE.far; }
  // MES, on a held X: your hand goes to one enemy's chest inside your ROOM and comes back with the heart, in a glass cube. A moment later your fist closes on it by itself, wherever the enemy has gone.
  // Nobody takes the heart of the greatest (bosses): they lose balance instead
  // show = how long you look at the cube before the fist closes · force = if you are never free to do it, it happens anyway · hole = how long the chest stays open
  const MES = { hold: .3, late: .35, reach: 70, show: .8, force: 3, hole: 8, cd: 30, stam: 40,
    take: { name: 'Mes', dmg: 40, wu: .5, act: .14, rec: .5, stag: 20, boss: 150, knock: 1 },
    crush: { name: 'Mes: crush', dmg: 420, wu: .4, act: .1, rec: .5, stag: 150, knock: 1, pierce: .8 } };
  const great = (t) => !!(t.def && (t.def.boss || t.def.figure));
  function mesStart(p, W, a, clip) {
    const F = window.COMBAT.FRUITS.ope; p.state = 'move'; p.move = null;
    return W.startMove('gear', { ...a, stam: 0, lunge: 0, m: 1, none: false, fruit: 'ope', atk: W.abilityDamage(F, a), parts: clip, clip: 'cast:' + clip });
  }
  // X held: out of the start of an Amputate (which is given back), or by itself while Amputate is not ready
  function holdX(p, dt, W) {
    if (p.opeCd > 0) p.opeCd = max(0, p.opeCd - dt);
    if (p.opeHeart) heart(p, dt, W);
    if (!W.input.down('fruit2') || p.awake > 0) { p.opeX = 0; p.opeUsed = false; return; }
    p.opeX = (p.opeX || 0) + dt; if (p.opeUsed || p.opeHeart || p.opeX < MES.hold || p.opeCd > 0 || !inRoom(p)) return;
    const amp = p.state === 'attack' && p.move && p.move.clip === 'cast:opeamp' && !p.move.opeCried ? p.move : null; if (!amp && p.state !== 'move') return;
    if (!gammaTarget(W, p, MES.reach) || p.st + (amp ? amp.stam : 0) <= 0) return; // nobody near: the Amputate goes on
    p.opeUsed = true; if (amp) { p.fcd[1] = 0; p.st = min(p.maxSt, p.st + amp.stam); }
    if (mesStart(p, W, MES.take, 'opemes')) { p.opeCd = W.cooldownOf(window.COMBAT.FRUITS.ope, { cd: MES.cd }); W.spend(MES.stam); W.floater(p.x, p.y - 66, 'MES!', '#a8f2fa', true); }
  }
  // the heart in your hand: you look at it, then the fist closes
  function heart(p, dt, W) {
    const H = p.opeHeart; if (!H.e.alive || !W.enemies().includes(H.e)) { p.opeHeart = null; return; }
    if (p.state === 'attack' && p.move && p.move.clip === 'cast:opemes') return; // still on its way into the hand
    H.t += dt; if (H.t < MES.show) return;
    if ((p.state === 'move' || p.state === 'dodgeRec') && mesStart(p, W, MES.crush, 'opecrush')) return;
    if (H.t >= MES.force && p.state !== 'attack') { p.opeHeart = null; const a = MES.crush; W.damage(H.e, { ...a, m: 1, fruit: 'ope', parts: 'opecrush', atk: W.abilityDamage(window.COMBAT.FRUITS.ope, a) }, atan2(H.e.y - p.y, H.e.x - p.x)); }
  }
  function take(p, m, dt, W) {
    if (m.done || p.t < m.wu) return; m.done = 1; const t = gammaTarget(W, p, MES.reach); if (!t) return;
    if (great(t)) m.stag = MES.take.boss; const open = !(t.evD > 0); W.damage(t, m, atan2(t.y - p.y, t.x - p.x));
    if (open && !great(t)) p.opeHeart = { e: t, t: 0 };
    m.opeFrom = [t.x, t.y - 18, great(t) ? 0 : 1];
  }
  function crush(p, m, dt, W) { if (m.done || p.t < m.wu) return; m.done = 1; const H = p.opeHeart; p.opeHeart = null; if (H && H.e.alive) W.damage(H.e, m, atan2(H.e.y - p.y, H.e.x - p.x)); }
  const mesOf = (q) => (q.state === 'attack' && q.move && (q.move.clip === 'cast:opemes' ? 'take' : q.move.clip === 'cast:opecrush' ? 'crush' : '')) || '';
  function reset(p) { FXA.length = 0; WORLDS.length = 0; p.opeHeart = null; p.opeCd = 0; p.opeX = 0; p.opeG = 0; p.awake = p.awakeCd = 0; }
  const gammaOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:opegamma';
  const hit = (t, m) => (m.parts === 'opeworld' ? (great(t) ? null : { k: 'ope_numb', time: ANES.numb, v: 0 }) : m.parts === 'opeshock' ? (great(t) ? null : { k: 'ope_numb', time: SHOCK.numb, v: 0 }) : m.parts === 'opeanes' ? (great(t) ? null : { k: 'ope_numb', time: ANES.numb, v: 0 }) : m.parts === 'opeamp' ? { k: 'ope_apart', time: AMP.hold, v: 0 } : great(t) ? null : m.parts === 'opemes' ? { k: 'ope_heartless', time: MES.hole, v: 0 } : m.parts === 'opecrush' ? { k: 'ope_heartless', time: .5, v: 1 } : null);
  const veto = (kind, m, p) => ((m.parts === 'opeamp' || m.parts === 'opegamma') && !inRoom(p) ? `${m.name} needs your ROOM` : null);
  const ampOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:opeamp';
  const cutOf = (q) => (q.state === 'attack' && q.move && /^cast:opecut[1-3]$/.test(q.move.clip) ? +q.move.clip.slice(-1) - 1 : -1);
  const crewOf = (W) => W.crew().map((c) => c[1]).filter((q) => !q.away);

  // ================= the Awakening: hold the ROOM key at full mastery. 20 s awake, then 60 s of rest (as the Ice). New moves on Z X C. A tap of the key is the ROOM, as always =================
  const AWAKE = { time: 20, cd: 60, hold: .6 };
  function wake(p, W) {
    const max = (window.COMBAT.FRUITS.ope.mast || window.COMBAT.MASTERY).xp.length, no = W.mastery() < max ? `Awakening: needs Ope mastery ${max} (now ${W.mastery()})` : p.awakeCd > 0 ? `Awakening: ${Math.ceil(p.awakeCd)}s` : '';
    if (no) { W.floater(p.x, p.y - 54, no, '#c8a0a0'); return; }
    p.awake = AWAKE.time; p.fcd = [0, 0, 0];
    W.floater(p.x, p.y - 70, 'AWAKENING', C.pale, true); W.shake(10); W.noise(1, .2, 900); W.tone(55, .8, 'sine', .18, -14); [440, 660, 990, 1480].forEach((f, i) => W.tone(f, .35, 'triangle', .05, 240, i * .07));
  }
  function awakeTick(p, dt, W) {
    if (p.awake > 0) { p.awake -= dt; if (p.awake <= 0) { p.awake = 0; p.awakeCd = AWAKE.cd; p.fcd = [0, 0, 0]; } } else p.awakeCd = max(0, (p.awakeCd || 0) - dt);
    if (p.state === 'dead' || !W.input.down('gear')) { p.opeG = 0; return; }
    const was = p.opeG || 0; p.opeG = was + dt; if (was < AWAKE.hold && p.opeG >= AWAKE.hold && !(p.awake > 0)) wake(p, W);
  }
  // Z awakened, K-Room: Anesthesia: one giant blade thrust, with whatever you hold, through everyone in a straight line. It leaves them numb. far = how far it goes · near, wide = how far to each side it takes, at the hand and at its far end (as wide as its aura)
  const ANES = { far: 284, near: 20, wide: 56, numb: 2 };
  const anes = window.FRUITKIT.move('K-Room: Anesthesia', 'A giant blade of ROOM light bursts from your hand through everyone in a long straight line and leaves them numb. Bosses only lose balance. No ROOM needed.', 'opeanes', 420, [.65, .25, .6], 40, 140, 12, { short: 'Anesthesia', parts: 'opeanes', icon: 'ope_gamma', knock: 20, pierce: .4 });
  const lined = (p, t) => { const dx = t.x - p.x, dy = t.y - p.y, along = dx * cos(p.face) + dy * sin(p.face), across = dy * cos(p.face) - dx * sin(p.face); return along > 0 && along < ANES.far + t.r && Math.abs(across) < ANES.near + (ANES.wide - ANES.near) * min(1, along / ANES.far) + t.r; };
  function lance(p, m, dt, W) {
    if (m.done) return; const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < ANES.far ? p.lock : null; if (L && p.t < m.wu) p.face = atan2(L.y - p.y, L.x - p.x);
    if (p.t < m.wu) return; m.done = 1; for (const t of W.targets()) if (lined(p, t)) W.damage(t, m, p.face);
  }

  // X awakened, R-Room: Shock Wille: your hand drives the shock into the ground, and lightning races out all round. radius = how far it reaches · numb = seconds they shake
  const SHOCK = { radius: 220, numb: 1.5 };
  const shock = window.FRUITKIT.move('R-Room: Shock Wille', 'You drive the shock into the ground and forked lightning races out all round you. Everyone near is struck and left shaking. Bosses only lose balance. No ROOM needed.', 'opeshock', 460, [.7, .3, .65], 45, 160, 16, { short: 'Shock Wille', parts: 'opeshock', icon: 'ope_gamma', knock: 30, pierce: .5 });
  function discharge(p, m, dt, W) { if (m.done || p.t < m.wu) return; m.done = 1; for (const t of W.targets()) if (hypot(t.x - p.x, t.y - p.y) < SHOCK.radius + t.r) W.damage(t, m, atan2(t.y - p.y, t.x - p.x)); }

  // ================= the body =================
  // eight drawings for each cut: guard, back, high, over, strike, through, settle, guard. Moments: 1 = end of the wind-up, 2 = end of the blow
  const casts = {
    opecut1: [[0, {}], [.45, { r: [-3, 1], ang: -148, angL: -130, l: [-2, 8], lean: -2, crouch: 1, wide: 2 }], [.85, { r: [-7, -2], ang: -166, angL: -148, l: [3, 6], lean: -3, crouch: 2, wide: 3 }], [1, { r: [-8, -3], ang: -174, angL: -156, l: [3, 5], lean: -3, crouch: 2, wide: 3 }],
      [1.35, { r: [10, -1], ang: -30, angL: -12, l: [-4, 6], lean: 3, crouch: 2, wide: 5 }], [2, { r: [10, 8], ang: 55, angL: 73, l: [-6, 5], lean: 5, crouch: 3, wide: 6 }], [2.5, { r: [8, 9], ang: 78, angL: 96, l: [-5, 6], lean: 4, crouch: 3, wide: 5 }], [3, {}]],
    opecut2: [[0, {}], [.45, { r: [5, 9], ang: 105, angL: 123, l: [-4, 6], lean: 3, crouch: 3, wide: 4 }], [.85, { r: [-1, 9], ang: 148, angL: 166, l: [2, 6], lean: 1, crouch: 4, wide: 4 }], [1, { r: [-3, 8], ang: 162, angL: 180, l: [3, 5], lean: 0, crouch: 4, wide: 4 }],
      [1.35, { r: [10, 4], ang: 18, angL: 36, l: [-3, 6], lean: 3, crouch: 2, wide: 5 }], [2, { r: [11, -4], ang: -55, angL: -37, l: [-6, 6], lean: 2, crouch: 1, wide: 5 }], [2.5, { r: [7, -6], ang: -95, angL: -77, l: [-4, 7], lean: 0, crouch: 1, wide: 4 }], [3, {}]],
    opecut3: [[0, {}], [.45, { r: [2, -4], ang: -92, angL: -74, l: [1, -3], lean: -2, crouch: 1, wide: 3 }], [.85, { r: [-4, -9], ang: -156, angL: -138, l: [-3, -8], lean: -4, crouch: 2, wide: 4, hop: 2 }], [1, { r: [-6, -9], ang: -172, angL: -154, l: [-4, -9], lean: -4, crouch: 1, wide: 4, hop: 4 }],
      [1.35, { r: [11, -2], ang: -18, angL: 0, l: [9, -1], lean: 5, crouch: 2, wide: 6, hop: 0 }], [2, { r: [10, 9], ang: 42, angL: 60, l: [8, 9], lean: 7, crouch: 6, wide: 7 }], [2.5, { r: [9, 9], ang: 48, angL: 66, l: [7, 9], lean: 6, crouch: 5, wide: 6 }], [3, {}]],
    // Amputate: the arm is drawn far back across the body, waits, and sweeps flat all the way round
    opeamp: [[0, {}], [.45, { r: [-3, 3], ang: -165, angL: -147, l: [3, 4], lean: -2, crouch: 2, wide: 3 }], [.85, { r: [-7, 2], ang: 182, angL: 200, l: [6, 3], lean: -4, crouch: 4, wide: 5 }], [1, { r: [-8, 2], ang: 184, angL: 202, l: [7, 3], lean: -4, crouch: 4, wide: 5 }],
      [1.3, { r: [6, 1], ang: -18, angL: 0, l: [-2, 5], lean: 2, crouch: 3, wide: 6 }], [2, { r: [12, 0], ang: 0, angL: 18, l: [-7, 4], lean: 5, crouch: 3, wide: 7 }], [2.5, { r: [8, -4], ang: -48, angL: -30, l: [-5, 5], lean: 2, crouch: 2, wide: 5 }], [3, {}]],
    // Gamma Knife: the hand is drawn back to the hip and held there while the light grows, then driven straight in
    opegamma: [[0, {}], [.3, { r: [-2, 4], ang: -10, angL: 8, l: [4, 4], lean: -2, crouch: 2, wide: 3 }], [.7, { r: [-6, 3], ang: -6, angL: 12, l: [7, 1], lean: -4, crouch: 4, wide: 5 }], [1, { r: [-8, 2], ang: -4, angL: 14, l: [8, 0], lean: -5, crouch: 5, wide: 6 }],
      [1.2, { r: [13, 1], ang: 0, angL: 18, l: [-7, 4], lean: 6, crouch: 3, wide: 7 }], [2, { r: [13, 1], ang: 0, angL: 18, l: [-7, 4], lean: 6, crouch: 3, wide: 7 }], [2.55, { r: [8, 4], ang: 20, angL: 38, l: [-3, 6], lean: 2, crouch: 2, wide: 4 }], [3, {}]],
    // MES: the open hand is drawn back, driven into the chest, and pulled out again with the heart
    opemes: [[0, {}], [.3, { r: [-2, 3], ang: -20, angL: -2, l: [3, 4], lean: -2, crouch: 1, wide: 3 }], [.8, { r: [-7, 2], ang: -8, angL: 10, l: [6, 2], lean: -4, crouch: 3, wide: 5 }], [1, { r: [-8, 1], ang: -6, angL: 12, l: [7, 1], lean: -4, crouch: 4, wide: 5 }],
      [1.3, { r: [13, 0], ang: 0, angL: 18, l: [-6, 4], lean: 6, crouch: 3, wide: 7 }], [2, { r: [13, 0], ang: 0, angL: 18, l: [-6, 4], lean: 5, crouch: 3, wide: 7 }], [2.5, { r: [5, -3], ang: -40, angL: -22, l: [-2, 6], lean: -1, crouch: 2, wide: 4 }], [3, {}]],
    // the crush: the cube is held out, looked at, and the fist closes
    opecrush: [[0, {}], [.4, { r: [6, -3], ang: -50, angL: -32, l: [-2, 6], lean: 0, crouch: 1, wide: 3 }], [.8, { r: [9, -5], ang: -60, angL: -42, l: [-3, 6], lean: -1, crouch: 1, wide: 4 }], [1, { r: [9, -6], ang: -60, angL: -42, l: [-3, 6], lean: -2, crouch: 2, wide: 4 }],
      [1.2, { r: [7, -2], ang: 20, angL: 38, l: [-5, 5], lean: 3, crouch: 3, wide: 5 }], [2, { r: [7, -1], ang: 25, angL: 43, l: [-5, 5], lean: 3, crouch: 4, wide: 5 }], [2.5, { r: [6, 2], ang: 40, angL: 58, l: [-4, 6], lean: 1, crouch: 2, wide: 4 }], [3, {}]],
  };
  casts.opeanes = casts.opegamma;
  // Shock Wille: the hand is raised high, held there as it crackles, and driven down into the ground
  casts.opeshock = [[0, {}], [.3, { r: [2, -5], ang: -96, angL: -78, l: [-1, -2], lean: -2, crouch: 1, wide: 3 }], [.8, { r: [-1, -9], ang: -100, angL: -82, l: [-2, -5], lean: -3, crouch: 1, wide: 4, hop: 3 }], [1, { r: [0, -10], ang: -98, angL: -80, l: [-2, -6], lean: -3, crouch: 0, wide: 4, hop: 5 }],
    [1.2, { r: [10, 9], ang: 82, angL: 100, l: [-6, 4], lean: 6, crouch: 6, wide: 7, hop: 0 }], [2, { r: [10, 9], ang: 84, angL: 102, l: [-6, 4], lean: 6, crouch: 6, wide: 7 }], [2.55, { r: [6, 5], ang: 50, angL: 68, l: [-3, 6], lean: 2, crouch: 3, wide: 4 }], [3, {}]];

  // ================= pictures =================
  const C = { navy: '#0d2170', deep: '#1656c8', blue: '#2f8cf0', cyan: '#35d0e6', pale: '#a8f2fa', white: '#ffffff' };
  // one art pixel is 2 x 2 on the picture, always on even places
  const dot = (g, x, y, c, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(floor(x / 2) * 2, floor(y / 2) * 2, w, h); };
  const bar = (g, x0, y0, x1, y1, c) => { const n = max(1, round(max(Math.abs(x1 - x0), Math.abs(y1 - y0)) / 2)); for (let i = 0; i <= n; i++) dot(g, x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c); };
  // eight drawings, on the clock of the move: two before the blow, two while it hits, four while it goes away
  const drawing = (m, t) => (t < m.wu * .55 ? -1 : t < m.wu * .8 ? 0 : t < m.wu ? 1 : t < m.wu + m.act * .5 ? 2 : t < m.wu + m.act ? 3 : min(7, 4 + floor((t - m.wu - m.act) / m.rec * 4)));
  // the middle of the body a cut starts from · a circle lying around it looks flat
  const hub = (q) => [q.x, q.y - 16 - (q.z || 0)], FLAT = .74;

  // sixteen directions, as the art style asks: nothing is turned freely
  const way = (q) => round(q.face / (PI / 8)) * (PI / 8);
  // a curved cut in the air. from the fourth drawing on, its two halves slide apart: it is space that has been cut, not only air
  function arcCut(g, q, n, i) {
    const [cx, cy] = hub(q), R = CUTS[n].range - 8, half = CUTS[n].arc * PI / 360, turn = CUTS[n].sweep * (cos(q.face) < -.1 ? -1 : 1);
    const at = (u, r) => { const a = way(q) + (u * 2 - 1) * half * turn; return [cx + cos(a) * r, cy + sin(a) * r * FLAT, a]; };
    if (i === 0) { const [x, y] = at(0, R); bar(g, x - 6, y, x + 6, y, C.pale); bar(g, x, y - 6, x, y + 6, C.pale); dot(g, x, y, C.white); return; }
    const shown = i === 1 ? .55 : 1, thick = [0, 3, 5, 7, 5, 4, 3, 2][i], gap = [0, 0, 0, 0, 3, 6, 8, 9][i], slide = [0, 0, 0, 0, .06, .12, .17, .2][i], steps = 46;
    for (let k = 0; k <= steps; k++) {
      const u = k / steps; if (u > shown) break;
      if (i === 6 && (k % 6) > 2) continue; if (i === 7 && (k % 8) > 1) continue; // it breaks into dashes, then into points
      const th = max(1, round(sin(u * PI) * thick)); // thin at both ends, full in the middle
      for (let j = 0; j < th; j++) {
        const d = j - th / 2, outer = j >= th / 2, r = R + d * 2 + (outer ? gap : -gap) / 2, [x, y] = at(u + (outer ? slide : -slide), r);
        dot(g, x, y, i >= 6 ? C.cyan : j === 0 || j === th - 1 ? (th > 2 ? C.deep : C.cyan) : j === floor(th / 2) ? C.white : C.pale);
      }
      if (i === 3 && k % 9 === 4) { const [x, y] = at(u, R + thick + 5); dot(g, x, y, C.white); } // splinters thrown outward
    }
  }
  // the last cut: one straight incision along the way you look. It opens, shows the dark inside, and is stitched shut
  function longCut(g, q, i) {
    const [cx, cy] = hub(q), a = way(q), c = cos(a), s = sin(a) * FLAT, l = hypot(c, s) || 1, ux = c / l, uy = s / l, nx = -uy, ny = ux;
    const from = 20, to = [34, 52, 74, 76, 76, 74, 70, 66][i] * hypot(c, s), open = [0, 1, 3, 6, 6, 4, 2, 0][i];
    const P = (d, o) => [cx + ux * d + nx * o, cy + uy * d + ny * o];
    if (i === 0) { const [x, y] = P(30, 0); bar(g, x - 8, y, x + 8, y, C.pale); bar(g, x, y - 8, x, y + 8, C.pale); dot(g, x, y, C.white); return; }
    for (let d = from; d <= to; d += 1.5) {
      const u = (d - from) / (to - from), w = sin(min(1, u * 1.05) * PI) * open; if (i === 7 && floor(d / 6) % 2) continue;
      for (let o = -w; o <= w; o += 2) dot(g, ...P(d, o), C.navy);
      dot(g, ...P(d, -w - 2), i >= 6 ? C.cyan : C.white); dot(g, ...P(d, w + 2), i >= 6 ? C.cyan : C.pale);
      if (open > 2) { dot(g, ...P(d, -w - 4), C.blue); dot(g, ...P(d, w + 4), C.blue); }
    }
    if (i >= 4 && i <= 6) for (let d = from + 8; d < to - 6; d += 10) { const w = open + 5; bar(g, ...P(d - 2, -w), ...P(d + 2, w), C.white); } // the stitches
    if (i === 3) { const [x, y] = P(to + 4, 0); bar(g, x - 10, y, x + 10, y, C.white); bar(g, x, y - 12, x, y + 12, C.white); }
  }
  // Amputate: a flat blade of light that runs out from the pirate to the edge of its reach, and never past the ROOM
  function fan(g, q, i) {
    const [cx, cy] = hub(q), a0 = way(q), half = AMP.arc * PI / 360, R = [14, 18, 56, 100, 126, 130, 132, 134][i], room = q.room;
    if (i < 2) { const x = cx - cos(a0) * 8, y = cy - sin(a0) * 6, l = 6 + i * 8; bar(g, x - l, y, x + l, y, C.pale); bar(g, x, y - l / 2, x, y + l / 2, C.cyan); dot(g, x, y, C.white); return; }
    const thick = [0, 0, 7, 6, 5, 4, 3, 2][i], gap = [0, 0, 0, 2, 6, 8, 10, 10][i], turn = cos(q.face) < -.1 ? -1 : 1, shown = i === 2 ? .6 : 1;
    for (let k = 0; k <= 130; k++) {
      const u = k / 130; if (u > shown) break; if (i === 6 && (k % 8) > 3) continue; if (i === 7 && (k % 10) > 1) continue;
      const th = max(1, round(sin(u * PI) * thick));
      for (let j = 0; j < th; j++) {
        const outer = j >= th / 2, r = R + (j - th / 2) * 2 + (outer ? gap : -gap) / 2, a = a0 + (u * 2 - 1) * half * turn + (outer ? .04 : -.04) * (gap / 6), x = cx + cos(a) * r, y = cy + sin(a) * r * FLAT;
        if (room && hypot(x - room.x, y + 16 - room.y) > window.ROOM.CFG.R) continue;
        dot(g, x, y, i >= 6 ? C.cyan : j === 0 || j === th - 1 ? (th > 2 ? C.deep : C.cyan) : j === floor(th / 2) ? C.white : C.pale);
      }
    }
  }
  // Gamma Knife. Four drawings while the light gathers, one long one of the whole blade, three in which it breaks
  function knife(g, q, now) {
    const m = q.move, t = q.t, a = way(q), c = cos(a), s = sin(a) * FLAT, l = hypot(c, s) || 1, ux = c / l, uy = s / l, nx = -uy, ny = ux;
    const out = t < m.wu - .15 ? -8 : t < m.wu ? -8 + (t - m.wu + .15) / .15 * 22 : 14, [hx, hy] = [q.x + ux * out, q.y - 14 - (q.z || 0) + uy * out];
    const P = (d, o) => [hx + ux * d + nx * o, hy + uy * d + ny * o];
    const blade = (from, len, wide, broken) => { for (let d = from; d <= len; d += 1.5) { const w = max(0, round((d < len * .7 ? wide : wide * (len - d) / (len * .3)) / 2) * 2); if (broken && floor((d + broken * 3) / 7) % 2) continue; for (let o = -w; o <= w; o += 2) { const e = Math.abs(o) >= w - 1; dot(g, ...P(d, o + (broken ? (floor(d / 7) % 4 < 2 ? broken : -broken) : 0)), e ? (w > 2 ? C.deep : C.cyan) : Math.abs(o) <= w * .35 ? C.white : C.cyan); } } };
    if (t < m.wu) {
      const k = t / m.wu, i = floor(k * 4);
      for (let j = 0; j < 10; j++) { const u = (k * 2.6 + j * .37) % 1, b = j * 2.4, r = 24 * (1 - u) + 3; dot(g, hx + cos(b) * r, hy + sin(b) * r * .8, u > .6 ? C.white : C.cyan); } // light drawn into the hand
      const rad = [2, 4, 4, 6][i]; for (let y = -rad; y <= rad; y += 2) for (let x = -rad; x <= rad; x += 2) if (x * x + y * y <= rad * rad + 2) dot(g, hx + x, hy + y, x * x + y * y < rad * rad * .35 ? C.white : C.pale);
      if (i >= 2) blade(4, [0, 0, 18, 32][i], [0, 0, 2, 4][i]);
      return;
    }
    const after = t - m.wu;
    if (after < m.act + .12) { const flick = floor(now / 60) % 2; blade(0, 44 + flick * 4, 6); const [x, y] = P(44, 0); if (after < m.act) { bar(g, x - 14, y, x + 14, y, C.white); bar(g, x, y - 14, x, y + 14, C.white); } return; }
    const i = floor((after - m.act - .12) / .09); if (i < 3) blade(6 + i * 8, 44, 4 - i * 2 || 1, 2 + i * 2);
  }
  // the harm inside: three rings that open from the middle of the body, one after another, and needles of light that come out of it
  function inside(g, e, k) {
    const x = e.x, y = e.y - 16 - (e.z || 0);
    for (let j = 0; j < 3; j++) { const u = k * 1.8 - j * .35; if (u <= 0 || u >= 1) continue; const r = 4 + u * 22, n = max(12, round(r * 2.4)); for (let i = 0; i < n; i++) { if (u > .6 && i % 3) continue; const a = i / n * PI * 2; dot(g, x + cos(a) * r, y + sin(a) * r * .8, u < .3 ? C.white : u < .65 ? C.pale : C.cyan); } }
    if (k < .5) for (let j = 0; j < 8; j++) { const a = j * PI / 4 + .3, r0 = 4 + k * 20, r1 = r0 + 16 * (1 - k * 2) + 2; bar(g, x + cos(a) * r0, y + sin(a) * r0 * .8, x + cos(a) * r1, y + sin(a) * r1 * .8, j % 2 ? C.cyan : C.white); }
  }
  // MES. The heart sits in a small cube of glass: a front face, a lid and a side seen a little from above, a bright corner, and a heart of its own that beats
  const RED = '#e0415c', ROSE = '#ff93a4', WINE = '#8a1538';
  const HEART = [['.kk.kk.', 'krrkrrk', 'krwrrrk', 'krrrrrk', '.krrrk.', '..krk..', '...k...'], ['.......', '.kk.kk.', 'krwkrrk', 'krrrrrk', '.krrrk.', '..kkk..', '.......']];
  function cube(g, x, y, now, crack) {
    x = floor(x / 2) * 2; y = floor(y / 2) * 2; const R = 10;
    g.globalAlpha = .35; g.fillStyle = C.pale; g.fillRect(x - R, y - R, R * 2, R * 2); g.globalAlpha = 1;
    const beat = floor(now / 260) % 3 === 2 ? 1 : 0; HEART[beat].forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') dot(g, x - 8 + i * 2 + (crack > 1 ? (j % 2) * 2 - 1 : 0), y - 6 + j * 2, c === 'k' ? WINE : c === 'w' ? ROSE : RED); }));
    for (const [x0, y0, x1, y1, c] of [[-R, -R, R, -R, C.white], [-R, R, R, R, C.cyan], [-R, -R, -R, R, C.white], [R, -R, R, R, C.cyan], [-R, -R, -R + 4, -R - 4, C.pale], [R, -R, R + 4, -R - 4, C.pale], [R, R, R + 4, R - 4, C.cyan], [-R + 4, -R - 4, R + 4, -R - 4, C.pale], [R + 4, -R - 4, R + 4, R - 4, C.cyan]]) bar(g, x + x0, y + y0, x + x1, y + y1, c);
    dot(g, x - R + 2, y - R + 2, C.white, 4, 2); dot(g, x - R + 2, y - R + 4, C.white);
    if (crack) { bar(g, x - R, y - 4, x - 2, y + 2, C.white); bar(g, x - 2, y + 2, x + 4, y - R, C.white); if (crack > 1) { bar(g, x - 2, y + 2, x + R, y + 6, C.white); bar(g, x - 2, y + 2, x - 6, y + R, C.white); } }
  }
  // where the cube rests: just past the hand, on the side you look to
  const held = (q, now) => [q.x + (cos(q.face) < -.1 ? -22 : 22), q.y - 24 - (q.z || 0) + [0, 0, 2, 2][floor(now / 220) % 4]];
  function mesArt(g, q, now) {
    const m = q.move, t = q.t, a = way(q), hx = q.x + cos(a) * 16, hy = q.y - 16 - (q.z || 0) + sin(a) * 12;
    if (mesOf(q) === 'take') {
      if (t < m.wu) { const k = t / m.wu; for (let j = 0; j < 8; j++) { const u = (k * 2 + j * .41) % 1, b = j * 2.3, r = 18 * (1 - u) + 3; dot(g, hx + cos(b) * r, hy + sin(b) * r * .8, u > .6 ? C.white : C.cyan); } const r = [2, 2, 4, 4][floor(k * 4)]; dot(g, hx - r, hy - r, C.pale, r * 2, r * 2); dot(g, hx - 2, hy - 2, C.white, 4, 4); return; }
      if (m.opeFrom === undefined) m.opeFrom = null; if (!m.opeFrom) return; const [ex, ey, got] = m.opeFrom, k = min(1, (t - m.wu) / (m.act + m.rec * .6));
      if (k < .5) { const r = 8 + k * 30; for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { bar(g, ex + sx * r, ey + sy * r, ex + sx * (r - 8), ey + sy * r, C.white); bar(g, ex + sx * r, ey + sy * r, ex + sx * r, ey + sy * (r - 8), C.white); } }
      if (!got) return; const [tx, ty] = held(q, now), u = k * k * (3 - 2 * k), x = ex + (tx - ex) * u, y = ey + (ty - ey) * u - sin(u * PI) * 16;
      for (let j = 1; j < 5; j++) { const v = max(0, u - j * .08); dot(g, ex + (tx - ex) * v, ey + (ty - ey) * v - sin(v * PI) * 16, j < 3 ? C.pale : C.cyan); }
      cube(g, x, y, now, 0); return;
    }
    const [x, y] = held(q, now);
    if (t < m.wu) { const k = t / m.wu, shake = k > .5 ? (floor(now / 40) % 2) * 2 : 0; cube(g, x + shake, y, now, k < .5 ? 0 : k < .8 ? 1 : 2); return; }
    const k = (t - m.wu) / (m.act + m.rec * .6); if (k >= 1) return; // the glass and the heart burst
    for (let j = 0; j < 14; j++) { const b = j * 2 * PI / 14 + .2, r = 6 + k * (j % 2 ? 30 : 20), px = x + cos(b) * r, py = y + sin(b) * r * .8 + k * k * 14; if (k < .7 || j % 3) dot(g, px, py, j % 2 ? (k < .4 ? C.white : C.cyan) : (j % 4 ? RED : WINE), k < .4 ? 4 : 2, k < .4 ? 4 : 2); }
    if (k < .25) { bar(g, x - 16, y, x + 16, y, C.white); bar(g, x, y - 16, x, y + 16, C.white); }
  }
  // the enemy whose heart is out: a square hole of light in the chest. When the fist closes, the harm comes out of them
  function heartless(g, e, now, mark) {
    const x = floor(e.x / 2) * 2, y = floor((e.y - 18 - (e.z || 0)) / 2) * 2;
    if (mark.v === 1) { if (!e.opeBurst || now - e.opeBurst.seen > 250) e.opeBurst = { at: now }; e.opeBurst.seen = now; const k = (now - e.opeBurst.at) / 450; if (k < 1) { inside(g, e, k); if (k < .6) for (let j = 0; j < 6; j++) dot(g, x + cos(j * 1.05) * (4 + k * 30), y + sin(j * 1.05) * (3 + k * 20), RED, 4, 4); } return; }
    dot(g, x - 4, y - 4, C.navy, 8, 8); const c = floor(now / 200) % 2 ? C.cyan : C.white;
    for (let o = -6; o <= 4; o += 2) { dot(g, x + o, y - 6, c); dot(g, x + o, y + 4, c); dot(g, x - 6, y + o, c); dot(g, x + 4, y + o, c); }
  }
  // Whoever has come apart: the upper half floats above the rest and to one side, and you see through the gap. It rises, hangs, and settles back
  function apart(g, e, now, mark) {
    let S = e.opeApart; if (!S || now - S.seen > 250 || mark.t > S.top + .05) S = e.opeApart = { top: mark.t }; S.seen = now;
    const age = S.top - mark.t, lift = mark.t < .1 ? 2 : mark.t < .2 ? 4 : age < .05 ? 2 : age < .1 ? 4 : [6, 8][floor(now / 180) % 2];
    const big = e.def && e.def.sprite && e.def.sprite.race === 'titan' ? 1.4 : 1, x = round(e.x / 2) * 2, waist = round((e.y - (e.z || 0) - 16 * big) / 2) * 2, w = round(24 * big / 2) * 2, h = round(32 * big / 2) * 2;
    const up = lift + 2, slide = lift, T = g.getTransform(), copy = (x0, y0, ww, hh, x1, y1) => g.drawImage(g.canvas, T.a * x0 + T.e, T.d * y0 + T.f, ww * T.a, hh * T.d, x1, y1, ww, hh);
    copy(x - w / 2, waist - h, w, h, x - w / 2 + slide, waist - h - up); // the upper half: lifted, and slid along the cut
    copy(x - w * 1.5 - 2, waist - up, w, up, x - w / 2, waist - up); // between the two you see the ground behind
    const half = round(w * .36 / 2) * 2; g.fillStyle = C.white; g.fillRect(x - half + slide, waist - up - 2, half * 2, 2); g.fillStyle = C.navy; g.fillRect(x - half, waist, half * 2, 2); g.fillStyle = C.cyan; g.fillRect(x - half - 2, waist - 2, half * 2 + 4, 2);
    for (let j = 0; j < 3; j++) { const u = (now / 420 + j / 3) % 1; dot(g, x - half - 4 + j * (half + 4), waist - up / 2 - u * 10, u < .5 ? C.pale : C.cyan); }
  }
  // the sound of the sweep, for whoever is near
  function cast(F, m, c, mine, W) {
    if (hypot(c.x - W.player.x, c.y - W.player.y) >= 340) return true;
    if (m.parts === 'opeamp') { W.noise(.3, .11, 2600); W.tone(520, .26, 'triangle', .07, 900); W.tone(1400, .4, 'sine', .04, -1000, .06); W.shake(2.5); }
    else { W.noise(.22, .15, 1800); W.tone(1800, .3, 'triangle', .07, -1500); W.tone(70, .5, 'sine', .14, -22, .04); W.tone(2400, .5, 'sine', .03, -600, .08); W.shake(5); }
    return true;
  }
  // on whoever the cut goes through: a short clean line across the body, that comes apart and closes
  function seam(g, e, n, k) {
    const x = e.x, y = e.y - 16 - (e.z || 0), i = min(7, floor(k * 8)), tilt = [-.6, .6, -1.35][n], len = [8, 18, 24, 24, 22, 18, 12, 6][i], off = [0, 0, 1, 3, 4, 3, 1, 0][i], c = cos(tilt), s = sin(tilt);
    for (const side of off ? [-1, 1] : [0]) bar(g, x - c * len / 2 - s * off * side + c * off * side, y - s * len / 2 + c * off * side, x + c * len / 2 - s * off * side + c * off * side, y + s * len / 2 + c * off * side, i < 6 ? (side > 0 ? C.pale : C.white) : C.cyan);
    if (i >= 1 && i <= 3) for (let j = 0; j < 6; j++) { const a = j * 1.05 + n, r = 8 + i * 5; dot(g, x + cos(a) * r, y + sin(a) * r * .8, j % 2 ? C.cyan : C.white); }
  }
  // who a cut goes through, worked out on every screen from what is on it
  function struck(W, q, n) {
    const C0 = CUTS[n], full = C0.arc * PI / 360; return W.enemies().filter((e) => { if (!e.alive) return false; const dx = e.x - q.x, dy = e.y - q.y, d = hypot(dx, dy); if (d > C0.range + e.r) return false; let a = atan2(dy, dx) - q.face; a = atan2(sin(a), cos(a)); return Math.abs(a) <= full + atan2(e.r, max(6, d)); });
  }

  // the passive on screen: thin lines of space left behind a dodge, and a small blue cross on whoever is cut deeper
  function trail(g, q, now) {
    const T = q.opeTrail || (q.opeTrail = []); if (q.state === 'dodge' && inRoom(q)) T.push({ x: q.x, y: q.y - 14 - (q.z || 0), at: now }); while (T.length && (now - T[0].at > 240 || T.length > 24)) T.shift();
    for (let i = 1; i < T.length; i++) { const a = T[i - 1], b = T[i], age = now - b.at; if (hypot(b.x - a.x, b.y - a.y) > 40) continue; for (const [dy, c] of [[-8, C.cyan], [0, C.pale], [8, C.blue]]) if (age < 120 || i % 2) bar(g, a.x, a.y + dy, b.x, b.y + dy, c); }
  }
  function deeper(g, e, now) {
    const age = now - e.opeDeep; if (!(age >= 0 && age < 260)) return; const x = e.x, y = e.y - 16 - (e.z || 0), i = floor(age / 44), r = [6, 14, 16, 16, 14, 12][i], c = i < 3 ? C.white : C.cyan;
    for (const s of [-1, 1]) { bar(g, x - r, y - r * s, x + r, y + r * s, c); if (i > 0 && i < 4) bar(g, x - r + 2, y - r * s, x + r + 2, y + r * s, C.blue); }
  }
  function under(g, now, W) { for (const q of WORLDS) worldUnder(g, q, W); anesUnder(g, now, W); for (const q of crewOf(W)) trail(g, q, now); for (const q of crewOf(W)) if (cutOf(q) >= 0 || ampOf(q) || gammaOf(q) || mesOf(q)) q.move.jetBlow = 1; } // also for friends, before they are drawn
  function over(g, now, W) {
    for (const e of W.enemies()) if (e.opeDeep) deeper(g, e, now);
    for (const q of crewOf(W)) {
      if (mesOf(q)) { mesArt(g, q, now); continue; }
      if (q === W.player ? q.opeHeart : q.fruit === 'ope' && q.fk && q.fk[0]) cube(g, ...held(q, now), now, 0);
      if (ampOf(q)) { const i = drawing(q.move, q.t); if (i >= 0) fan(g, q, i); continue; }
      if (gammaOf(q)) {
        const m = q.move; knife(g, q, now);
        if (q.t >= m.wu) { if (m.opeHit === undefined) { const [dx, dy] = [cos(q.face), sin(q.face)]; m.opeHit = W.enemies().filter((e) => e.alive && hypot(e.x - q.x, e.y - q.y) <= GAMMA.reach + e.r && (e.x - q.x) * dx + (e.y - q.y) * dy > 0).sort((a, b) => hypot(a.x - q.x, a.y - q.y) - hypot(b.x - q.x, b.y - q.y))[0] || null; } if (m.opeHit) inside(g, m.opeHit, (q.t - m.wu) / (m.act + m.rec * .8)); }
        continue;
      }
      const n = cutOf(q); if (n < 0) continue; const m = q.move, i = drawing(m, q.t); if (i < 0) continue;
      if (n === 2) longCut(g, q, i); else arcCut(g, q, n, i);
      if (q.t >= m.wu + m.act * .3) { if (!m.opeHit) m.opeHit = struck(W, q, n); const k = (q.t - m.wu - m.act * .3) / (m.act * .7 + m.rec); for (const e of m.opeHit) seam(g, e, n, k); }
    }
    anesOver(g, now, W);
    for (const q of WORLDS) worldOver(g, q, W);
  }
  // the sound of the blade and of the space that opens: once for each cut, for whoever is near enough to hear it
  function world(W, dt) {
    seeThrusts(W, dt); seeWorlds(W, dt);
    for (const q of crewOf(W)) {
      const mes = mesOf(q); if (mes && !q.move.opeHeard && q.t >= q.move.wu) { q.move.opeHeard = 1; if (hypot(q.x - W.player.x, q.y - W.player.y) <= 340) { if (mes === 'take') { W.noise(.1, .1, 1400); W.tone(330, .12, 'sine', .08, 500); W.tone(90, .14, 'sine', .12, 0, .2); W.tone(90, .14, 'sine', .1, 0, .42); } else { W.noise(.25, .16, 2600); W.tone(1900, .25, 'triangle', .06, -1600); W.tone(80, .45, 'sine', .15, -30, .03); W.shake(5); } } continue; }
      if (gammaOf(q) && !q.move.opeHeard) { q.move.opeHeard = 1; if (hypot(q.x - W.player.x, q.y - W.player.y) <= 340) { W.tone(220, .65, 'triangle', .045, 900); W.tone(440, .5, 'sine', .035, 1500, .15); } continue; }
      const n = cutOf(q); if (n < 0 || q.move.opeHeard || q.t < q.move.wu) continue; q.move.opeHeard = 1;
      if (hypot(q.x - W.player.x, q.y - W.player.y) > 340) continue;
      W.noise(.08, .08, 3800); W.tone([760, 900, 520][n], n === 2 ? .22 : .1, 'triangle', .05, n === 2 ? -300 : 420);
      if (n === 2) { W.tone(1560, .3, 'sine', .035, -900, .03); W.noise(.2, .07, 1100); }
    }
  }

  // ================= the pictures of the Awakening =================
  // Everything is painted art pixel by art pixel (2 x 2), in its own frame: u = how far along the thrust, v = how far across it. So it points anywhere and stays on the grid
  const ink = (hex, a = 1) => { const n = parseInt(hex.slice(1), 16); return ((Math.round(a * 255) << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
  const K = { out: ink('#070d36'), navy: ink(C.navy), deep: ink(C.deep), blue: ink(C.blue), cyan: ink(C.cyan), pale: ink(C.pale), white: ink(C.white), glass: ink('#2f8cf0', .2), haze: ink(C.deep, .8), flame: ink(C.blue, .88), hot: ink(C.cyan, .94) };
  // a sheet of art pixels laid over a piece of the world
  function makeSheet() { const c = document.createElement('canvas'), g = c.getContext('2d'); let im = null, px = null, w = 0, h = 0, x0 = 0, y0 = 0;
    return {
      open(ax, ay, bx, by) { x0 = floor(ax / 2) * 2; y0 = floor(ay / 2) * 2; w = max(1, Math.ceil((bx - x0) / 2)); h = max(1, Math.ceil((by - y0) / 2)); if (c.width < w || c.height < h) { c.width = max(c.width, w); c.height = max(c.height, h); im = null; } if (!im) { im = g.createImageData(c.width, c.height); px = new Uint32Array(im.data.buffer); } px.fill(0); },
      each(fn) { const W0 = c.width; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const col = fn(x0 + i * 2 + 1, y0 + j * 2 + 1); if (col) px[j * W0 + i] = col; } },
      set(x, y, col) { const i = floor((x - x0) / 2), j = floor((y - y0) / 2); if (i >= 0 && j >= 0 && i < w && j < h) px[j * c.width + i] = col; },
      line(ax, ay, bx, by, col) { const n = max(1, Math.ceil(max(Math.abs(bx - ax), Math.abs(by - ay)) / 2)); for (let k = 0; k <= n; k++) this.set(ax + (bx - ax) * k / n, ay + (by - ay) * k / n, col); },
      put(out) { g.putImageData(im, 0, 0); const s0 = out.imageSmoothingEnabled; out.imageSmoothingEnabled = false; out.drawImage(c, 0, 0, w, h, x0, y0, w * 2, h * 2); out.imageSmoothingEnabled = s0; },
    };
  }
  let SHEET = null; const sheetOf = () => SHEET || (SHEET = makeSheet());
  const hash = (n) => { const v = sin(n * 127.1 + 31.7) * 43758.5453; return v - floor(v); };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + .5) / 16), dith = (x, y) => BAYER[((y >> 1) & 3) * 4 + ((x >> 1) & 3)];
  const frac = (v) => v - floor(v), clamp01 = (v) => max(0, min(1, v)), ease = (k) => 1 - (1 - k) ** 3;
  const BLADE = { hand: 14, len: ANES.far - 14, half: 13, aura: 54, out: .13, hold: .72, gone: 1.15 };
  const FXA = []; // every thrust that is seen, mine or a friend's: x, y = the hand, a = where it points, t = seconds since the blow (negative while it gathers)
  // the net of the ROOM: triangles and six-sided holes
  const net = (u, turn) => { const a = u / 19, b = turn * 3.1; return min(Math.abs(frac(b) - .5), Math.abs(frac(a + b * .5) - .5), Math.abs(frac(a - b * .5) - .5)); };
  // a frame of one thrust: at(u, v) -> the world, and the box that holds a stretch of it
  function frameOf(f) {
    const c = cos(f.a), n = sin(f.a);
    return { c, n, at: (u, v) => [f.x + c * u - n * v, f.y + n * u + c * v], uv: (x, y) => [(x - f.x) * c + (y - f.y) * n, (y - f.y) * c - (x - f.x) * n],
      box(u0, u1, v) { const P = [this.at(u0, -v), this.at(u0, v), this.at(u1, -v), this.at(u1, v)]; return [min(...P.map((p) => p[0])), min(...P.map((p) => p[1])), max(...P.map((p) => p[0])), max(...P.map((p) => p[1]))]; } };
  }
  const lengthOf = (f) => BLADE.len * ease(clamp01(f.t / BLADE.out));
  // how far the aura reaches to each side of the blade
  const reach = (u) => BLADE.half + BLADE.aura * sin(clamp01(u / BLADE.len * .92 + .04) * PI) ** .55;
  // ROOM light boiling off the whole blade: one body of flame-like tongues that stream back toward the hand, joined to it
  function auraAt(f, u, v, L, t, fade, x, y) {
    if (u < -4 || u > L + 26) return 0;
    const q = clamp01(u / (L + 18)); v += 13 * q ** 2.2 * clamp01(L / BLADE.len) * (f.c < -.05 ? -1 : 1);
    const ad = Math.abs(v), side = v > 0 ? 1 : 0, wx = u + t * 210 + 6 * sin(ad / 6 + u / 29 + t * 11) + 3 * sin(v / 4.3 + u / 11 - t * 17), back = ad * ad * .018;
    const tongue = (ph, a, b) => Math.abs(frac((wx + ph + ad * a + back) / b) - .5) * 2;
    const body = (sc, ph) => {
      const half = BLADE.half + sc * sin(clamp01(q * .92 + .04) * PI) ** .55, k = min(1, min(tongue(ph, 1.15, 37), tongue(ph + 13, .8, 23) * 1.25));
      const h = half * (1.34 - .86 * k ** .6) * (1 + .2 * sin(wx / 31 + ph * 2 + side * 2.3 + t * 7) + .1 * sin(wx / 13 + side * 4)) * fade;
      const past = L + 12 * (1 - min(1, (ad / (BLADE.half + sc)) ** 2)); return u < past ? h * min(1, sqrt(max(0, u + 5) / 46)) - ad : -1;
    };
    const o = body(BLADE.aura, 0); if (o < 0) return body(BLADE.aura + 7, 0) > 0 && dith(x, y) < .4 ? K.glass : 0;
    if (body(5, 15) >= 0) return K.pale; if (body(14, 9) >= 0) return K.hot; if (body(27, 4) >= 0) return K.flame;
    return o < 2.5 ? K.navy : K.haze;
  }
  // one curved katana of light, the length of the thrust: blunt dark back, ridge, wavy white temper line, the point swept up
  function bladeAt(f, F, L, x, y, grow) {
    let [u, v] = F.uv(x, y); if (u < -6 || u > L + 18) return 0;
    const up = F.c < -.05 ? -1 : 1; v *= up; const q = clamp01(u / (L + 18)), half = 13 * grow, k = clamp01((q - .84) / .16), lift = -13 * q ** 2.2 * clamp01(L / BLADE.len);
    const top = -half * .55 + lift, edge = half * (1 - .15 * q) + lift, bot = edge * (1 - k ** 1.7) + (top + 1) * k ** 1.7;
    // the guard of light at the hand
    const gd = ((u - 2) / 5) ** 2 + (v / (half * 1.8)) ** 2; if (gd <= 1) return gd < .25 ? K.white : gd < .7 ? K.cyan : K.navy;
    if (u < 0) return 0; if (v < top - 3 || v > bot + 3) return 0;
    if (v < top - 1 || v > bot + 1) return dith(x, y) < .6 ? K.blue : 0;
    if (v < top + 1 || v > bot - .5) return v > bot - .5 ? K.pale : K.out;
    const w = (v - top) / max(1, bot - top), wave = .66 + .1 * sin(u / 9 - f.t * 30) + .05 * sin(u / 4);
    if (w > wave) return K.white; if (w > wave - .12) return K.cyan; if (w < .22) return K.navy; if (w < .34) return K.deep; if (Math.abs(w - .44) < .07) return K.pale; return K.blue;
  }
  // lightning as it is in the sky: one bright crooked channel, forks that leave it at a slant and thin out, twigs on the forks. No even zigzag
  function channel(a, b, seed, deep) {
    if (!deep) return [a, b]; const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, o = (hash(seed) - .5) * l * .42, t = .38 + hash(seed + 5) * .24, m = [a[0] + dx * t - dy / l * o, a[1] + dy * t + dx / l * o];
    return l < 7 ? [a, b] : [...channel(a, m, seed * 1.37 + 1.1, deep - 1), ...channel(m, b, seed * 1.91 + 2.3, deep - 1).slice(1)];
  }
  // a whole stroke: [points, rank] · rank 0 = the channel, 1 = a fork, 2 = a twig. flat = how much the ground squashes it
  function stroke(out, a, b, seed, rank = 0, flat = 1) {
    const P = channel(a, b, seed, rank ? 4 : 6); out.push([P, rank]); if (rank > 1) return out;
    const l = hypot(b[0] - a[0], (b[1] - a[1]) / flat), way = atan2((b[1] - a[1]) / flat, b[0] - a[0]), n = rank ? 2 : 5;
    for (let i = 0; i < n; i++) { const at = .12 + .76 * (i + hash(seed + i * 9.7)) / n, q = P[floor(at * (P.length - 1))], side = hash(seed + i * 3.3) < .5 ? -1 : 1, turn = way + side * (.35 + .6 * hash(seed + i * 5.1)), len = l * (.14 + .3 * hash(seed + i * 7.9)) * (1 - at * .5); stroke(out, q, [q[0] + cos(turn) * len, q[1] + sin(turn) * len * flat], seed * 1.13 + i * 17.7 + 4, rank + 1, flat); }
    return out;
  }
  // many strokes as one body: the glow of all of them first, then twigs, forks and channels, so that the brightest is always on top
  function weave(S, strokes) {
    const walk = (P, fn) => { const N = P.length - 1; for (let i = 1; i <= N; i++) { const a = P[i - 1], b = P[i], n = max(1, Math.ceil(max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) / 2)); for (let k = 0; k <= n; k++) fn(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, (i - 1 + k / n) / N); } };
    for (const [P, rank] of strokes) if (rank < 2) walk(P, (x, y, u) => { const r = rank ? 4 : 8 - floor(u * 3) * 2; for (let dy = -r; dy <= r; dy += 2) for (let dx = -r; dx <= r; dx += 2) { const d = hypot(dx, dy) / r; if (d <= 1 && dith(x + dx, y + dy) < (1 - d) * (rank ? .7 : 1.1)) S.set(x + dx, y + dy, d < .5 ? K.blue : K.deep); } });
    for (const [P, rank] of strokes) if (rank === 2) walk(P, (x, y, u) => { if (u < .8 || dith(x, y) < .5) S.set(x, y, u < .5 ? K.cyan : K.blue); });
    for (const [P, rank] of strokes) if (rank === 1) walk(P, (x, y, u) => { S.set(x, y, u < .45 ? K.white : u < .75 ? K.pale : K.cyan); if (u < .3) S.set(x, y + 2, K.cyan); });
    for (const [P, rank] of strokes) if (!rank) walk(P, (x, y, u) => { if (u < .8) { S.set(x + 2, y, K.cyan); S.set(x, y + 2, K.cyan); S.set(x - 2, y, K.cyan); } if (u < .45) { S.set(x + 2, y, K.white); S.set(x, y - 2, K.cyan); } });
    for (const [P, rank] of strokes) if (!rank) walk(P, (x, y) => S.set(x, y, K.white));
  }
  // forks of lightning along the blade
  function forks(S, F, seed, u0, u1, v0, v1) { weave(S, stroke([], F.at(u0, v0), F.at(u1, v1), seed)); }
  // a star of light with uneven spikes, where the point is and on whoever it goes through
  function star(S, cx, cy, R, seed, turn) {
    for (let y = -R * 1.4; y <= R * 1.4; y += 2) for (let x = -R * 1.4; x <= R * 1.4; x += 2) {
      const d = hypot(x, y * 1.1), a = (atan2(y, x) / PI / 2 + 1 + turn) % 1 * 14, i = floor(a), len = R * (i % 2 ? .42 : .8 + .55 * hash(seed + i)), sharp = 1 - Math.abs(frac(a) - .5) * 2, edge = R * .3 + (len - R * .3) * sharp ** 1.6;
      if (d > edge + 3) continue; S.set(cx + x, cy + y, d > edge ? K.deep : d < R * .25 ? K.white : d < R * .45 ? K.pale : K.cyan);
    }
  }
  // the blade in its aura, the lightning and the stars at the point and the hand. The outer light is thin enough to see through
  function thrustArt(g, f) {
    if (f.t < 0 || f.t >= BLADE.hold) return; const F = frameOf(f), L = lengthOf(f), S = sheetOf(); S.open(...F.box(-22, L + 46, BLADE.half + BLADE.aura * 1.9));
    const fade = clamp01((BLADE.hold - f.t) / .1), grow = min(1, .5 + f.t / .08) * (.6 + .4 * fade), t = floor(f.t * 30) / 30;
    S.each((x, y) => { const b = bladeAt(f, F, L, x, y, grow); if (b) return b; const [u, v] = F.uv(x, y); return auraAt({ c: F.c }, u, v, L, t, (.55 + .45 * fade) * min(1, .45 + f.t / .12), x, y); });
    if (f.t > .03) { const tick = floor(f.t * 14); for (let i = 0; i < 3; i++) { const seed = tick * 17 + i * 101 + f.sd, u0 = hash(seed) * L * .5, u1 = u0 + 60 + hash(seed + 1) * L * .5, side = i === 1 ? 1 : -1; forks(S, F, seed, u0, min(L + 20, u1), side * reach(u0) * .4, side * reach(min(L, u1)) * (.7 + hash(seed + 2) * .7)); } }
    const tip = F.at(L + 18, -13 * (F.c < -.05 ? -1 : 1)); star(S, tip[0], tip[1], 26 * (f.t < .2 ? 1.5 : 1) * fade, f.sd, f.t * .7);
    const hand = F.at(2, 0); star(S, hand[0], hand[1], 12 * fade, f.sd + 5, -f.t * 1.1);
    for (const h of f.hits) if (f.t < .4) star(S, h[0], h[1], 14 * (1 - f.t / .55), f.sd + h[0], f.t);
    S.put(g);
  }
  // it goes out: the aura tears into wisps that drift off, and the blade thins to a line and is gone
  function breaking(g, f) {
    const k = (f.t - BLADE.hold) / (BLADE.gone - BLADE.hold); if (k < 0 || k >= 1) return; const F = frameOf(f), S = sheetOf(); S.open(...F.box(-30, BLADE.len + 80, BLADE.half + BLADE.aura * 2.4));
    for (let i = 0; i < 80; i++) {
      const u = hash(i * 3.1) * BLADE.len, side = i % 2 ? 1 : -1, v = side * (4 + hash(i * 5.7) * reach(u) + ease(k) * (10 + hash(i) * 30)), far = u - ease(k) * (20 + hash(i * 9) * 40), len = (1 - k) * (8 + hash(i * 2) * 16);
      if (k > .6 && i % 2) continue;
      const a = F.at(far, v), b = F.at(far - len * .6, v + side * len * .35), c = F.at(far - len, v + side * len * .75);
      S.line(a[0], a[1] + 2, b[0], b[1] + 2, K.navy); S.line(a[0], a[1], b[0], b[1], k < .35 ? K.pale : K.cyan); S.line(b[0], b[1], c[0], c[1], K.blue); if (i % 4 === 0) S.set(a[0], a[1], K.white);
    }
    if (k < .5) { const a = F.at(0, 0), b = F.at(BLADE.len, -13 * (F.c < -.05 ? -1 : 1) * .6); for (const [dy, col] of k < .2 ? [[-4, K.navy], [-2, K.cyan], [0, K.white], [2, K.pale], [4, K.blue]] : [[0, K.pale], [2, K.blue]]) S.line(a[0], a[1] + dy, b[0], b[1] + dy, col); }
    S.put(g);
  }
  // before the blow: light is drawn into the hand and curls round it like fire
  function gather(g, f) {
    const k = clamp01(1 + f.t / f.wu), F = frameOf(f), S = sheetOf(); S.open(f.x - 70, f.y - 70, f.x + 70, f.y + 70);
    const [hx, hy] = F.at(8, 0), R = 8 + 20 * ease(k);
    S.each((x, y) => { const dx = x - hx, dy = y - hy, d = hypot(dx, dy); if (d > R * 1.5) return 0; const a = atan2(dy, dx), tongue = Math.abs(frac((a * 7) / (PI * 2) + d / 26 - f.t * 5) - .5) * 2, edge = R * (1.45 - .75 * sqrt(tongue)); if (d > edge) return 0; if (d > edge - 2.5) return K.navy; return d < R * .3 ? K.pale : d < R * .6 ? K.hot : K.flame; });
    for (let i = 0; i < 18; i++) { const u = frac(k * 2.7 + hash(i)), a = hash(i * 7) * PI * 2, r0 = 64 * (1 - u) + 4, r1 = r0 + 10 * u; S.line(hx + cos(a) * r0, hy + sin(a) * r0 * .8, hx + cos(a) * r1, hy + sin(a) * r1 * .8, u > .6 ? K.white : K.cyan); }
    star(S, hx, hy, 4 + k * 10, f.sd, f.t * 2);
    if (k > .7) { const tip = F.at((k - .7) / .3 * 30, 0); S.line(f.x, f.y - 2, tip[0], tip[1] - 2, K.cyan); S.line(f.x, f.y, tip[0], tip[1], K.white); S.line(f.x, f.y + 2, tip[0], tip[1] + 2, K.blue); }
    S.put(g);
  }
  // ---- Shock Wille ----
  const STORM = { out: .14, hold: .8, gone: 1.2, flat: .62 };
  // a broken line: the middle of every piece is pushed aside, again and again
  function jag(a, b, push, seed, deep = 4) {
    if (!deep) return [a, b]; const dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1, o = (hash(seed) - .5) * 2 * push, m = [(a[0] + b[0]) / 2 - dy / l * o, (a[1] + b[1]) / 2 + dx / l * o];
    return [...jag(a, m, push * .55, seed * 1.7 + 1, deep - 1), ...jag(m, b, push * .55, seed * 2.3 + 2, deep - 1).slice(1)];
  }
  // the storm on the ground: a stroke from the hand's mark to the edge in every direction, and one to everyone struck
  function stormBolts(f, grow) {
    const seed = f.sd + floor(f.t * 13) * 37.3, R = SHOCK.radius, out = [], N = 9, keep = f.sd;
    const ends = [...Array(N)].map((_, i) => { const a = i / N * PI * 2 + (hash(keep + i) - .5) * .5, r = R * (.7 + .38 * hash(keep + i * 7)); return [f.x + cos(a) * r, f.y + sin(a) * r * STORM.flat]; });
    for (const h of f.hits) ends.push([h[0], h[1] + 14]);
    ends.forEach(([ex, ey], i) => stroke(out, [f.x, f.y], [f.x + (ex - f.x) * grow, f.y + (ey - f.y) * grow], (i % 3 === floor(f.t * 13) % 3 ? seed : keep) + i * 13.1, 0, STORM.flat));
    return out;
  }
  const stormBox = (S, f) => S.open(f.x - SHOCK.radius - 60, f.y - SHOCK.radius * STORM.flat - 60, f.x + SHOCK.radius + 60, f.y + SHOCK.radius * STORM.flat + 60);
  const thinning = (f) => clamp01((f.t - STORM.hold) / (STORM.gone - STORM.hold));
  // on the ground, under everybody: the light it throws, the split earth, and the bolts
  function stormGround(g, f) {
    if (f.t < 0) return; const S = sheetOf(), grow = ease(clamp01(f.t / STORM.out)), k = thinning(f); stormBox(S, f);
    if (k < .6) { const R = SHOCK.radius * grow; S.each((x, y) => { const d = hypot(x - f.x, (y - f.y) / STORM.flat) / R; if (d > 1) return 0; return dith(x, y) < (1 - d) * .9 * (1 - k) ? K.glass : 0; }); }
    for (let i = 0; i < 11; i++) { const a = i / 11 * PI * 2 + hash(f.sd + i * 3), r = SHOCK.radius * (.45 + .4 * hash(f.sd + i)) * grow, P = jag([f.x, f.y], [f.x + cos(a) * r, f.y + sin(a) * r * STORM.flat], 12, f.sd + i * 71); for (let j = 1; j < P.length; j++) { S.line(P[j - 1][0], P[j - 1][1] + 2, P[j][0], P[j][1] + 2, K.out); if (k < .7) S.line(P[j - 1][0], P[j - 1][1], P[j][0], P[j][1], j < P.length / 2 ? K.blue : K.out); } }
    if (f.t < STORM.hold) weave(S, stormBolts(f, grow));
    else if (k < 1) for (const [P, rank] of stormBolts(f, 1)) for (let j = 1; j < P.length; j++) if (hash(j + P[j][0]) > k + .1 + rank * .2) S.line(P[j - 1][0], P[j - 1][1], P[j][0], P[j][1], k < .3 ? K.pale : k < .6 ? K.cyan : K.blue);
    S.put(g);
  }
  // over everybody: the burst at the hand, arcs that leap into the air, and the bolts that climb whoever is struck
  function stormAir(g, f) {
    if (f.t < 0 || f.t >= STORM.hold) return; const S = sheetOf(), grow = ease(clamp01(f.t / STORM.out)), seed = f.sd + floor(f.t * 15) * 53, fade = clamp01((STORM.hold - f.t) / .2); stormBox(S, f);
    const air = [];
    for (let i = 0; i < 7; i++) { const side = i % 2 ? 1 : -1, x1 = f.x + side * (24 + hash(seed + i) * 100) * grow, y1 = f.y - (30 + hash(seed + i * 3) * 80) * grow * fade; stroke(air, [f.x, f.y - 6], [x1, y1], seed + i * 19, i < 3 ? 0 : 1); }
    if (grow > .8) f.hits.forEach((h, i) => { stroke(air, [h[0], h[1] + 12], [h[0] + (hash(seed + i) - .5) * 30, h[1] - 34 - hash(seed + i * 5) * 20], seed + i * 41, 1); });
    weave(S, air);
    star(S, f.x, f.y - 6, (f.t < .25 ? 34 : 20) * fade, f.sd, f.t * .9);
    if (grow > .8) for (const h of f.hits) if (f.t < .45) star(S, h[0], h[1], 16 * (1 - f.t / .6), f.sd + h[0], -f.t);
    S.put(g);
  }
  // before it: sparks crawl over the ground to the pirate, and the raised hand crackles harder and harder
  function stormGather(g, f) {
    const k = clamp01(1 + f.t / f.wu), S = sheetOf(), seed = f.sd + floor(f.t * 18) * 29, hx = f.who.x + 2, hy = f.who.y - 40 - (f.who.z || 0); S.open(f.x - 100, f.y - 120, f.x + 100, f.y + 70);
    const P = [];
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2 + hash(seed + i), r0 = 80 - 56 * k + hash(seed + i * 3) * 16, r1 = r0 - 22; stroke(P, [f.x + cos(a) * r0, f.y + sin(a) * r0 * STORM.flat], [f.x + cos(a) * r1, f.y + sin(a) * r1 * STORM.flat], seed + i, 1); }
    for (let i = 0; i < 2 + floor(k * 5); i++) { const a = hash(seed + i * 11) * PI * 2, r = 8 + k * 24 * hash(seed + i); stroke(P, [hx, hy], [hx + cos(a) * r, hy + sin(a) * r], seed + i * 5, i < 2 && k > .6 ? 0 : 1); }
    weave(S, P); star(S, hx, hy, 4 + k * 14, f.sd, f.t * 2); S.put(g);
  }

  function seeThrusts(W, dt) {
    for (const p of crewOf(W)) {
      const m = p.state === 'attack' && p.move && (p.move.clip === 'cast:opeanes' || p.move.clip === 'cast:opeshock') ? p.move : null;
      if (m && !m.opeFx) {
        const a = p.face; m.opeFx = { x: p.x + cos(a) * BLADE.hand, y: p.y - 16 - (p.z || 0) + sin(a) * BLADE.hand, a, t: p.t - m.wu, wu: m.wu, sd: floor(Math.random() * 900), who: p, m, hits: [], x2: m.clip === 'cast:opeshock' }; if (m.opeFx.x2) Object.assign(m.opeFx, { x: p.x + (cos(a) < -.1 ? -10 : 10), y: p.y + 2 }); FXA.push(m.opeFx);
        if (hypot(p.x - W.player.x, p.y - W.player.y) < 420) { W.tone(180, m.wu, 'triangle', .06, 900); W.tone(90, m.wu, 'sine', .1, 120); }
      }
    }
    for (let i = FXA.length - 1; i >= 0; i--) {
      const f = FXA[i], was = f.t, on = f.who.state === 'attack' && f.who.move === f.m;
      if (was < 0 && !on) { FXA.splice(i, 1); continue; } // hit before the blow: nothing comes out
      f.t += dt; const T = f.x2 ? STORM : BLADE;
      if (was < 0) { f.a = f.who.face; if (f.x2) { f.x = f.who.x + (cos(f.a) < -.1 ? -10 : 10); f.y = f.who.y + 2; } else { f.x = f.who.x + cos(f.a) * BLADE.hand; f.y = f.who.y - 16 - (f.who.z || 0) + sin(f.a) * BLADE.hand; } }
      if (was < 0 && f.t >= 0) {
        const F = frameOf(f); for (const e of W.enemies()) { if (!e.alive) continue; const [u, v] = F.uv(e.x, e.y - 16); if (f.x2 ? hypot(e.x - f.who.x, e.y - f.who.y) < SHOCK.radius + e.r : u > 0 && u < BLADE.len + e.r && Math.abs(v) < reach(u) * .8 + e.r) f.hits.push([e.x, e.y - 18]); }
        if (f.x2 && hypot(f.who.x - W.player.x, f.who.y - W.player.y) < 420) { W.noise(.9, .26, 5200); W.noise(.5, .22, 1200); [90, 62, 45].forEach((n, j) => W.tone(n, .5, 'sawtooth', .09, -14, j * .09)); W.shake(18); }
        if (hypot(f.who.x - W.player.x, f.who.y - W.player.y) < 420) { W.noise(.45, .26, 2600); W.noise(.9, .18, 300); W.tone(2200, .4, 'triangle', .08, -1900); W.tone(60, .8, 'sine', .24, -22); [523, 784, 1046].forEach((n, j) => W.tone(n, .7, 'sine', .04, 60, .05 + j * .04)); W.shake(14); }
      }
      if (was < T.out && f.t >= T.out && f.who === W.player) W.freeze(f.x2 ? .1 : .08); // the impact frame, when the point is all the way out
      if (was < T.hold && f.t >= T.hold && hypot(f.who.x - W.player.x, f.who.y - W.player.y) < 420) { W.noise(.4, .16, 5200); [1800, 1400, 1000].forEach((n, j) => W.tone(n, .18, 'triangle', .04, -500, j * .06)); }
      if (f.x2 && f.t > 0 && f.t < T.hold && floor(f.t * 12) !== floor(was * 12) && hypot(f.who.x - W.player.x, f.who.y - W.player.y) < 420) { W.noise(.06, .08, 6000); W.tone(1400 + hash(f.t) * 900, .05, 'square', .02, -700); }
      if (f.t >= T.gone) FXA.splice(i, 1);
    }
  }
  // thrust away from the eye: the blade passes behind the pirate who casts it, and over everything farther off
  function lanceArt(g, f) {
    const behind = sin(f.a) < -.5; if (behind) { const x = f.who.x, y = f.who.y - (f.who.z || 0); g.save(); g.beginPath(); g.rect(x - 600, y - 600, 1200, 1200); g.rect(floor(x / 2) * 2 - 10, floor(y / 2) * 2 - 34, 20, 36); g.clip('evenodd'); }
    thrustArt(g, f); if (behind) g.restore();
  }
  function anesUnder(g, now, W) {
    let dim = 0; for (const f of FXA) dim = max(dim, .5 * clamp01((f.t + f.wu) / .25) * (1 - clamp01((f.t - (f.x2 ? STORM : BLADE).hold) / .35)));
    if (dim > 0) { const [x, y] = W.camera(); g.fillStyle = `rgba(6,14,58,${dim})`; g.fillRect(x - 8, y - 8, 1300, 740); }
    for (const q of crewOf(W)) if (awakeSeen(q, W.player)) feet(g, q, now);
    for (const f of FXA) if (f.x2) stormGround(g, f);
  }
  function anesOver(g, now, W) {
    for (const f of FXA) {
      if (f.x2) { if (f.t < 0) { stormGather(g, f); continue; } if (f.t >= STORM.out && f.t < STORM.out + .06 && !W.calm()) { const [x, y] = W.camera(); g.fillStyle = 'rgba(4,8,34,.86)'; g.fillRect(x - 8, y - 8, 1300, 740); stormGround(g, f); } stormAir(g, f); continue; }
      if (f.t < 0) { gather(g, f); continue; }
      // the impact frame: for an instant there is only the blade
      if (f.t >= BLADE.out && f.t < BLADE.out + .06 && !W.calm()) { const [x, y] = W.camera(); g.fillStyle = 'rgba(4,8,34,.86)'; g.fillRect(x - 8, y - 8, 1300, 740); }
      lanceArt(g, f);
      breaking(g, f);
    }
    for (const q of crewOf(W)) if (awakeSeen(q, W.player) && q.state !== 'dead') motesUp(g, q, now);
  }
  // being awake: the net of the ROOM lies under your feet and turns, and pieces of light climb round you
  const awakeSeen = (q, me) => q.fruit === 'ope' && (q === me ? q.awake > 0 : !!(q.fk && q.fk[1])); // p.awake is every fruit's: ask for the fruit first, also for yourself
  function feet(g, q, now) {
    const S = sheetOf(), x = floor(q.x / 2) * 2, y = floor(q.y / 2) * 2, t = now / 1000, R = 34 + sin(t * 4) * 2; S.open(x - 42, y - 22, x + 42, y + 22);
    S.each((px, py) => { const dx = px - x, dy = (py - y) * 2.1, d = hypot(dx, dy); if (d > R + 3) return 0; if (d > R) return K.navy; if (d > R - 3) return K.cyan; return net(d * 2.4 - t * 30, atan2(dy, dx) + t * .9) < .075 ? K.blue : dith(px, py) < d / R * .5 ? K.glass : 0; });
    S.put(g);
  }
  function motesUp(g, q, now) {
    const t = now / 1000; for (let i = 0; i < 9; i++) { const u = frac(t * .7 + hash(i * 3.7)), a = i * 2.4 + t * 1.6, x = q.x + cos(a) * (16 + hash(i) * 14), y = q.y - 4 + sin(a) * 7 - u * 46, l = u < .7 ? 4 : 2; if (sin(a) < 0 && u < .6) continue; dot(g, x, y, C.deep, 2, l + 2); dot(g, x, y, u < .4 ? C.white : C.cyan, 2, l); }
  }
  // whoever the thrust leaves numb: a patch of the net clings to the body and crackles
  function numb(g, e, now, mark) {
    const x = floor(e.x / 2) * 2, y = floor((e.y - 18 - (e.z || 0)) / 2) * 2, t = now / 1000, S = sheetOf(); S.open(x - 18, y - 24, x + 18, y + 22);
    S.each((px, py) => { const w = (px - x) / 13, h = (py - y) / 19, d = w * w + h * h; if (d > 1 || mark.t < .25 && dith(px, py) > mark.t * 4) return 0; return net(py - t * 26, Math.asin(max(-1, min(1, w))) + t) < .06 && d > .25 ? (d > .7 ? K.cyan : K.blue) : 0; });
    const n = floor(t * 9); for (let i = 0; i < 2; i++) { const a = hash(n + i * 31) * PI * 2; let ax = x + cos(a) * 6, ay = y + sin(a) * 10; for (let j = 0; j < 3; j++) { const bx = ax + cos(a) * 5 + (hash(n + j + i * 7) - .5) * 10, by = ay + sin(a) * 5 + (hash(n * 3 + j) - .5) * 10; S.line(ax, ay, bx, by, j ? K.pale : K.white); ax = bx; ay = by; } }
    S.put(g);
  }

  // ---- C awakened, Puncture Wille: World Piercer. The blade, coated in ROOM, goes down under the island, and a shock bursts out of it from inside: the island splits and the sea floor round it is blasted bare ----
  // first = the part of the blow when the blade goes in (the rest at the burst) · reach = how far it takes on Dawn Island (all of it) · away = elsewhere · times are seconds after the stab
  const PW = { reach: 960, away: 430, first: .25, burst: 1.15, open: .32, close: 3.3, gone: 4.3, view: 3.6, gap: 60 };
  const piercer = window.FRUITKIT.move('Puncture Wille: World Piercer', 'Your ROOM grows over the whole island, your ROOM-coated blade runs deep beneath it and a shock bursts out from inside: the island splits and the sea floor is blasted open. Everyone in sight is struck. Bosses only lose balance. No ROOM needed.', 'opeworld', 750, [1.2, .4, .7], 60, 160, 60, { short: 'World Piercer', parts: 'opeworld', icon: 'ope_gamma', knock: 1, pierce: .5 });
  casts.opeworld = casts.opeshock;
  const WORLDS = [];
  const even = (v) => floor(v / 2) * 2;
  const hears = (q, W) => hypot(q.x0 - W.player.x, q.y0 - W.player.y) < 1000;
  const BIG = () => BIGSHEET || (BIGSHEET = makeSheet()); let BIGSHEET = null;
  // noise out of a table made once: thousands of points are asked for every frame
  const TAB = new Float32Array(65536); for (let i = 0; i < 65536; i++) TAB[i] = hash(i * .731 + 5);
  const vnoise = (x, y, s) => { const i = floor(x), j = floor(y), u = x - i, v = y - j, o = (i + j * 241 + s * 137) | 0, a = TAB[o & 65535], b = TAB[(o + 1) & 65535], c = TAB[(o + 241) & 65535], d = TAB[(o + 242) & 65535], ku = u * u * (3 - 2 * u), kv = v * v * (3 - 2 * v); return (a + (b - a) * ku) * (1 - kv) + (c + (d - c) * ku) * kv; };
  const rnd = (n) => TAB[(n | 0) & 65535];
  const R = { // rock, sand and water, dark to light
    rock: ['#150d14', '#2b1b22', '#47302c', '#6b4a38', '#946a47', '#bd9461'].map((c) => ink(c)),
    bed: ['#241c2a', '#443845', '#6d5a55', '#96805f', '#bda877'].map((c) => ink(c)),
    sea: ['#10306a', '#1b55a0', '#2f86c4', '#58b4d8', '#b8ecf5', '#ffffff'].map((c) => ink(c)),
  };
  // where it goes: the middle of Dawn Island, elsewhere a spot ahead of you
  function begin(p, m, W) {
    const P = W.place(), L = window.PLACES, dawn = !!P && P.id === 'dawn', a = p.face;
    const x0 = p.x, y0 = p.y, cx = even(dawn ? P.w * L.TS / 2 : p.x + cos(a) * 170), cy = even(dawn ? P.h * L.TS / 2 : p.y + sin(a) * 110);
    const ex = p.x + (cos(a) < -.1 ? -10 : 10), ey = p.y + 2; let way = atan2(cy - ey, cx - ex); const far = hypot(cx - ex, cy - ey); if (far < 60) way = a;
    const len = max(dawn ? 430 : 260, far + (dawn ? 420 : 160));
    const had = !!p.room && p.room.k !== 'close' && p.room.k !== 'wait' || (p !== W.player && !!p.room);
    const q = { x: cx, y: cy, x0, y0, had, hx: had ? p.room.x : x0, hy: had ? p.room.y - 20 : y0 - 20, ex: even(ex), ey: even(ey), way, len, dawn, size: dawn ? 1 : .55, reach: dawn ? PW.reach : PW.away, t: p.t - m.wu, wu: m.wu, m, who: p, mine: p === W.player, sd: floor(Math.random() * 900), done: new Set(), jag: [] };
    // the line the island breaks along: through the middle, the way the blade lies. jag[i] = how far to the side, every 8 px
    let o = 0; for (let i = 0; i <= 260; i++) { o = o * .72 + (hash(q.sd + i * 7.7) - .5) * 26; q.jag.push(o + sin(i * .21 + q.sd) * 14); }
    q.sheet = seabed(q, W); return q;
  }
  const jagAt = (q, s) => { const u = clamp01((s + 1040) / 2080) * 259, i = floor(u); return (q.jag[i] + (q.jag[i + 1] - q.jag[i]) * (u - i)) * q.size; };
  const wetAt = (W) => { const P = W.place(), L = window.PLACES; return (x, y) => !!P && (L.cell(P, x, y) < 0 || !!L.tile(P, x, y).water); };
  // the sea floor laid bare: ragged hollows in the water round the land, painted once. The far wall of each is seen, the near one is only a lip
  function seabed(q, W) {
    const gw = q.dawn ? 1180 : 420, gh = q.dawn ? 670 : 250, X = q.x - gw, Y = q.y - gh, wet = wetAt(W);
    const c = document.createElement('canvas'); c.width = gw; c.height = gh; const g = c.getContext('2d'), img = g.createImageData(gw, gh), d = new Uint32Array(img.data.buffer);
    const open = new Uint8Array(gw * gh);
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) {
      const wx = X + x * 2 + 1, wy = Y + y * 2 + 1; if (!wet(wx, wy) || !wet(wx - 22, wy) || !wet(wx + 22, wy) || !wet(wx, wy - 16) || !wet(wx, wy + 16)) continue;
      const a = atan2(wy - q.y, wx - q.x), arm = vnoise(a * 7 + 40, hypot(wx - q.x, wy - q.y) / 260, q.sd), patch = vnoise(x / 70, y / 48, q.sd + 3) * .78 + vnoise(x / 13, y / 9, q.sd + 4) * .22;
      if (patch * .55 + arm * .45 > .56) open[y * gw + x] = 1;
    }
    for (let y = 1; y < gh - 1; y++) for (let x = 1; x < gw - 1; x++) {
      const i = y * gw + x, wx = X + x * 2 + 1, wy = Y + y * 2 + 1;
      if (!open[i]) { // the water standing round the hole: a lip of foam, broken, and a shadowed swell behind it
        if (!wet(wx, wy)) continue;
        if (open[i + 1] || open[i - 1] || open[i + gw] || open[i - gw]) d[i] = R.sea[vnoise(x / 5, y / 4, 31) > .66 ? 5 : vnoise(x / 9, y / 7, 33) > .45 ? 4 : 3];
        else if ((y < gh - 4 && open[i + gw * 3]) || (y > 3 && open[i - gw * 3]) || open[i + 3] || open[i - 3]) d[i] = R.sea[1];
        continue;
      }
      let up = 0; while (up < 18 && y - up - 1 >= 0 && open[i - (up + 1) * gw]) up++;
      if (up < 18) { const fall = frac(x / 9 + rnd(x / 3)) < .16 && vnoise(x / 2, up / 5, 35) > .5; d[i] = R.sea[up < 1 ? 4 : fall && up < 14 ? 3 : up < 4 ? 2 : up < 10 ? 1 : 0]; continue; } // the wall of standing water, with falls running down it
      const n = vnoise(x / 8, y / 6, q.sd + 9), stone = vnoise(x / 4, y / 3, q.sd + 11), crack = Math.abs(vnoise(x / 15, y / 11, q.sd + 13) - .5) < .022;
      d[i] = crack ? R.bed[0] : stone > .74 ? R.bed[stone > .84 && dith(x * 2, y * 2) < .7 ? 4 : 3] : stone > .68 ? R.bed[0] : R.bed[n > .6 ? 3 : n > .34 + dith(x * 2, y * 2) * .1 ? 2 : 1];
    }
    g.putImageData(img, 0, 0); return { img: c, x: X, y: Y };
  }
  // how far the two halves stand apart
  const gapOf = (q) => { const t = q.t - PW.burst; if (t < 0 || q.t >= PW.gone) return 0; const k = clamp01(t / PW.open), shut = clamp01((q.t - PW.close) / (PW.gone - PW.close)); return PW.gap * q.size * ease(k) * (1 + .14 * sin(k * PI)) * (1 - shut * shut * (3 - 2 * shut)); };
  // on the ground, under everybody: the dark of the awakening, the ROOM over the whole island, the sea floor, the blade going down and the cracks
  function worldUnder(g, q, W) {
    const t = q.t, V = W.view(), out = clamp01((t - PW.close) / (PW.gone - PW.close)), dim = .42 * clamp01((t + q.wu) / .4) * (1 - out);
    if (dim > 0) { g.fillStyle = `rgba(6,14,58,${dim})`; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); }
    if (t > PW.burst) { // the hollows open outward from the middle, and the sea runs back over them at the end
      const S = q.sheet, k = ease(clamp01((t - PW.burst) / .55)), r = 1200 * k * q.size + 40; g.save(); g.beginPath(); for (let i = 0; i <= 48; i++) { const a = i * PI / 24, w = r * (1 + (hash((i % 48) * 3.7) - .5) * .2); g.lineTo(q.x + cos(a) * w, q.y + sin(a) * w * .66); } g.clip();
      g.imageSmoothingEnabled = false; g.globalAlpha = 1 - clamp01((t - PW.close - .2) / (PW.gone - PW.close - .2)); g.drawImage(S.img, S.x, S.y, S.img.width * 2, S.img.height * 2); g.restore();
    }
    const S = BIG(); S.open(V.x - 8, V.y - 8, V.x + V.w + 8, V.y + V.h + 8);
    if (t >= 0 && t < PW.close) stab(S, q, t);
    if (t >= PW.burst && out < 1) splits(S, q, t, out);
    S.put(g);
  }
  // the ROOM itself swells until the whole island is inside it: the same sphere and net of triangles, grown huge. When it is over it draws back to the size it was
  // the net: a twenty-sided ball cut four times, turned as the ROOM's own, only the lines
  const NET = (() => {
    const f = (1 + sqrt(5)) / 2, V = [[-1, f, 0], [1, f, 0], [-1, -f, 0], [1, -f, 0], [0, -1, f], [0, 1, f], [0, -1, -f], [0, 1, -f], [f, 0, -1], [f, 0, 1], [-f, 0, -1], [-f, 0, 1]], F = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const turn = ([x, y, z]) => { const l = hypot(x, y, z); x /= l; y /= l; z /= l; [y, z] = [y * cos(.31) - z * sin(.31), y * sin(.31) + z * cos(.31)]; [x, z] = [x * cos(.52) - z * sin(.52), x * sin(.52) + z * cos(.52)]; return [x * cos(.2) - y * sin(.2), x * sin(.2) + y * cos(.2), z]; };
    const lines = new Map(), q = 4;
    for (const T of F) { const [a, b, c] = T.map((i) => V[i]), at = (i, j) => turn([0, 1, 2].map((d) => (a[d] * (q - i - j) + b[d] * i + c[d] * j) / q)), join = (m, n) => { const k = [m, n].map((v) => v.map((x) => round(x * 300)).join()).sort().join(); if (m[2] + n[2] > 0) lines.set(k, [m, n]); }; for (let i = 0; i < q; i++) for (let j = 0; i + j < q; j++) { join(at(i, j), at(i + 1, j)); join(at(i, j), at(i, j + 1)); join(at(i + 1, j), at(i, j + 1)); } }
    return [...lines.values()];
  })();
  const LINE = [ink('#68bcff', .3), ink('#68bcff', .55), ink('#9ee2ff', .8)];
  // where the sphere is now: from the ROOM you had (or your hand) to the island, and back
  function domeOf(q) {
    const grow = clamp01((q.t + q.wu) / (q.wu * .95)), back = clamp01((q.t - PW.close) / (PW.gone - PW.close)), k = grow * grow * (3 - 2 * grow) * (1 - back * back * (3 - 2 * back)), r0 = q.had ? window.ROOM.CFG.R : 24;
    const at = (a, b) => a + (b - a) * k, over = 1 + .035 * sin(clamp01((grow - .7) / .3) * PI);
    const r = at(r0, q.dawn ? 632 : 420) * over; return { x: at(q.hx, q.x), y: at(q.hy, q.y - (q.dawn ? 20 : 20)), rx: r, ry: r, k };
  }
  function dome(g, S, q) {
    const D = domeOf(q), t = q.t; if (!q.had && D.rx < 30) return;
    g.save(); g.fillStyle = 'rgba(34,104,244,.13)'; g.beginPath(); g.ellipse(even(D.x), even(D.y), D.rx, D.ry, 0, 0, PI * 2); g.fill(); g.restore();
    // the net, faint, brighter where a pulse passes over it
    const sweep = frac(t * .45) * 2.6 - 1.3;
    for (const [a, b] of NET) { const z = (a[2] + b[2]) / 2, h = (a[1] + b[1]) / 2, lit = Math.abs(h - sweep) < .16 ? 2 : z < .45 ? 1 : 0; S.line(D.x + a[0] * D.rx, D.y + a[1] * D.ry, D.x + b[0] * D.rx, D.y + b[1] * D.ry, LINE[lit]); }
    // the rim: thick, bright on the upper left, with the haze lying inside it
    const n = floor((D.rx + D.ry) * 1.7);
    for (let i = 0; i < n; i++) {
      const a = i / n * PI * 2, c = cos(a), s = sin(a), hi = max(0, cos(a + 2.36)) + .6 * max(0, cos(a - .8)) ** 4 + .35 * sin(a * 3 + t * 2.5), x = D.x + c * D.rx, y = D.y + s * D.ry, deep = 14 + 12 * max(0, hi);
      for (let j = 6; j < deep; j += 2) { const ix = x - c * j, iy = y - s * j; if (dith(ix, iy) < .8 * (1 - j / deep)) S.set(ix, iy, K.blue); }
      S.set(x, y, hi > .7 ? K.white : hi > .2 ? K.pale : K.cyan); S.set(x - c * 2, y - s * 2, hi > .5 ? K.pale : K.cyan); S.set(x - c * 4, y - s * 4, K.blue); S.set(x + c * 2, y + s * 2, K.deep); S.set(x + c * 4, y + s * 4, K.navy);
    }
  }
  // the stab: the ground torn where the hand drove in, and light gathering deep under the middle before it bursts
  function stab(S, q, t) {
    const size = q.size, swell = clamp01((t - .15) / (PW.burst - .15));
    if (t < PW.burst + .5) for (let i = 0; i < 22; i++) { const a = i / 22 * PI * 2, r = 16 + hash(q.sd + i) * 22; const P = jag([q.ex + cos(a) * 7, q.ey + sin(a) * 4], [q.ex + cos(a) * r, q.ey + sin(a) * r * .6], 5, q.sd + i * 9, 2); for (let j = 1; j < P.length; j++) { S.line(P[j - 1][0], P[j - 1][1] + 2, P[j][0], P[j][1] + 2, K.out); S.line(P[j - 1][0], P[j - 1][1], P[j][0], P[j][1], i % 2 ? K.pale : K.cyan); } }
    if (swell > 0 && t < PW.burst) {
      const beat = .85 + .15 * sin(t * 40 * (.4 + swell)), rx = (30 + 150 * swell * swell) * size * beat;
      for (let y = -rx * .6; y <= rx * .6; y += 2) for (let x = -rx; x <= rx; x += 2) { const d = hypot(x, y / .6) / rx; if (d < 1 && dith(q.x + x, q.y + y) < (1 - d) * 1.3 * swell) S.set(q.x + x, q.y + y, d < .2 ? K.white : d < .42 ? K.pale : d < .7 ? K.cyan : K.blue); }
      for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2 + hash(q.sd + i), r = (60 + 170 * hash(q.sd + i * 3)) * size * swell; crackLine(S, jag([q.x, q.y], [q.x + cos(a) * r, q.y + sin(a) * r * .62], 18 * size, q.sd + i * 31), swell > .6 ? K.pale : K.cyan); }
    }
  }
  const crackLine = (S, P, col) => { for (let j = 1; j < P.length; j++) { const [ax, ay] = P[j - 1], [bx, by] = P[j]; S.line(ax, ay + 2, bx, by + 2, K.out); S.line(ax + 2, ay + 2, bx + 2, by + 2, K.out); S.line(ax, ay, bx, by, col); } };
  // cracks running out from the great one to the coasts
  function splits(S, q, t, out) {
    const k = ease(clamp01((t - PW.burst) / .4)), c = cos(q.way), s = sin(q.way);
    for (let i = 0; i < 18; i++) {
      const at = (hash(q.sd + i * 5) - .5) * 620 * q.size, side = i % 2 ? 1 : -1, o = jagAt(q, at) + side * (gapOf(q) + 2), x = q.x + c * at - s * o, y = q.y + s * at + c * o;
      const way = q.way + side * PI / 2 + (hash(q.sd + i * 9) - .5) * 1.5, r = (60 + 200 * hash(q.sd + i * 13)) * q.size * k;
      if (hash(i) < out) continue;
      const P = jag([x, y], [x + cos(way) * r, y + sin(way) * r * .7], 20 * q.size, q.sd + i * 57); crackLine(S, P, t < PW.burst + .7 ? K.cyan : R.rock[1]);
      const m = P[floor(P.length / 2)], w2 = way + (i % 4 < 2 ? .9 : -.9); crackLine(S, jag(m, [m[0] + cos(w2) * r * .45, m[1] + sin(w2) * r * .3], 8, q.sd + i * 61, 3), R.rock[1]);
    }
  }
  // the island comes apart: the picture is cut along the line and the two halves stand away from each other. What shows between is the chasm
  let SNAP = null;
  function split(g, q, W) {
    const d = even(gapOf(q)); if (d < 2) return;
    const cv = g.canvas, T = g.getTransform(), c = cos(q.way), s = sin(q.way), nx = -s, ny = c, V = W.view();
    if (!SNAP) SNAP = document.createElement('canvas'); if (SNAP.width !== cv.width || SNAP.height !== cv.height) { SNAP.width = cv.width; SNAP.height = cv.height; }
    const sg = SNAP.getContext('2d'); sg.clearRect(0, 0, SNAP.width, SNAP.height); sg.drawImage(cv, 0, 0);
    const E = 1600, line = []; for (let u = -1040; u <= 1040; u += 8) { const o = jagAt(q, u); line.push([even(q.x + c * u + nx * o), even(q.y + s * u + ny * o)]); }
    for (const side of [-1, 1]) {
      const ox = even(nx * d * side), oy = even(ny * d * side);
      g.save(); g.beginPath(); for (const [x, y] of line) g.lineTo(x + ox, y + oy);
      const [ax, ay] = line[0], [bx, by] = line[line.length - 1]; g.lineTo(bx + ox + nx * E * side, by + oy + ny * E * side); g.lineTo(ax + ox + nx * E * side, ay + oy + ny * E * side); g.closePath(); g.clip();
      g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = false; g.drawImage(SNAP, round(ox * T.a), round(oy * T.d)); g.restore();
    }
    chasm(g, q, W, d, V);
  }
  // inside the split: rock walls where there was land, standing water and the bare floor where there was sea, and the light of the shock far down
  function chasm(g, q, W, d, V) {
    const c = cos(q.way), s = sin(q.way), nx = -s, ny = c, wet = wetAt(W), S = BIG(), t = q.t, flip = ny < 0 ? -1 : 1, level = Math.abs(ny);
    const far = 14 + 42 * level, near = 5 + 12 * (1 - level), hot = 1 - clamp01((t - PW.close) / .7); // the wall across from the eye shows tall, the near one only as a lip
    S.open(V.x - 8, V.y - 8, V.x + V.w + 8, V.y + V.h + 8);
    const cache = new Map(), landAt = (u, side) => { const key = floor(u / 6) * 2 + (side > 0 ? 1 : 0); let v = cache.get(key); if (v === undefined) { const o = jagAt(q, u) + side * 3; cache.set(key, (v = !wet(q.x + c * u + nx * o, q.y + s * u + ny * o))); } return v; };
    S.each((x, y) => {
      const off = (x - q.x) * nx + (y - q.y) * ny; if (off < -d - 90 || off > d + 90) return 0; // far from the split: most of the screen
      const u = (x - q.x) * c + (y - q.y) * s, o = off - jagAt(q, u); if (o < -d || o > d) return 0;
      const a = o * flip + d, b = d - o * flip, land = landAt(u, -flip), D = dith(x, y); // a = from the far rim, b = from the near rim
      if (a < far * min(1, d / 24)) {
        if (!land) return a < 3 ? R.sea[5] : frac(u / 14 + rnd(u / 6)) < .3 && frac(a / 16 - t * 4 + rnd(u / 4 + 900)) < .6 ? R.sea[4] : R.sea[a < far * .4 ? 3 : a < far * .7 ? 2 : 1];
        const ledge = a + vnoise(u / 9, a / 14, q.sd) * 9, groove = frac(u / 17 + vnoise(u / 23, a / 9, q.sd + 2) * 1.4);
        return a < 3 ? R.rock[5] : groove < .14 ? R.rock[1] : frac(ledge / 9) < .22 ? R.rock[1] : R.rock[max(0, (a < far * .35 ? 4 : a < far * .66 ? 3 : 2) - (groove > .62 ? 1 : 0) + (D < .12 ? 1 : 0))];
      }
      if (b < near * min(1, d / 24)) return landAt(u, flip) ? R.rock[b < 3 ? 4 : D < .5 ? 2 : 1] : R.sea[b < 3 ? 5 : 3];
      // far down
      const mid = Math.abs(o - d * .2 * flip + sin(u / 29 + t * 6) * d * .12) / d;
      if (!land) { // the floor of the sea, with water running over it
        if (frac(u / 41 - t * 2.2 + vnoise(u / 30, o / 12, 4)) < .12 && D < .7) return R.sea[2];
        const st = vnoise(u / 9, o / 7, q.sd + 5); if (mid < .12 && D < hot) return K.cyan; return R.bed[st > .72 ? 3 : st > .66 ? 0 : st > .4 ? 2 : 1];
      }
      if (mid < (.035 + .03 * vnoise(u / 21, t * 9, 8)) * hot) return hot > .5 ? K.white : K.pale;
      if (mid < .22 * hot) return D < .8 ? K.cyan : K.blue;
      if (mid < .46 * hot) return D < .7 - mid ? K.blue : K.out;
      return D < .2 && mid < .7 ? R.rock[0] : K.out;
    });
    S.put(g);
  }
  // a thrown piece of rock: a lit top, a shaded side and an outline, tumbling
  function chip(S, x, y, r, turn) {
    const P = [0, 1, 2, 3, 4].map((i) => { const a = turn + i * 1.2566, k = r * (.65 + .55 * hash(i + r)); return [cos(a) * k, sin(a) * k * .8]; });
    const inside = (px, py) => { let n = false; for (let i = 0, j = 4; i < 5; j = i++) if ((P[i][1] > py) !== (P[j][1] > py) && px < (P[j][0] - P[i][0]) * (py - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) n = !n; return n; };
    for (let py = -r - 2; py <= r + 2; py += 2) for (let px = -r - 2; px <= r + 2; px += 2) {
      if (inside(px, py)) S.set(x + px, y + py, py < -r * .15 && px < r * .35 ? R.rock[py < -r * .45 ? 5 : 4] : px > r * .2 || py > r * .3 ? R.rock[1] : R.rock[3]);
      else if (inside(px - 2, py) || inside(px + 2, py) || inside(px, py - 2) || inside(px, py + 2)) S.set(x + px, y + py, K.out);
    }
  }
  // the sea thrown up: a splash of three jets that taper and lean apart, out of one wide skirt of foam, lit on one side, with spray torn off the tips
  function column(S, x, y, h, w, t, seed) {
    if (h < 6) return;
    const jets = [[0, 1, .62, 0], [-.75, .62, .46, -.34], [.8, .5, .42, .4]].map(([at, tall, wide, lean], i) => ({ at: at * w, h: h * tall * (1 + .1 * sin(t * 11 + seed + i * 2)), w: w * wide * 1.5, lean, i }));
    const top = floor(h * 1.12 / 2) + 2, half = floor(w * 1.6) + 2, W0 = half * 2 + 1, H = top + 6, M = new Float32Array(W0 * H); // the shape first, then its colours and outline
    const span = (row, cx, r) => { if (r <= 0) return; for (let i = max(0, Math.ceil((cx - r) / 2) + half); i <= min(W0 - 1, floor((cx + r) / 2) + half); i++) M[row * W0 + i] = (((i - half) * 2 - cx) / r) || .01; };
    for (let row = 1; row < H - 1; row++) {
      const py = (row - top) * 2;
      if (py > 0) { if (py <= 6) span(row, 0, w * 2 * sqrt(1 - (py / 7) ** 2)); continue; }
      for (const j of jets) { const u = -py / j.h; if (u <= 1) span(row, j.at + j.lean * -py * u, j.w * ((1 - u) ** .45 + .25 * sin(clamp01((u - .7) / .3) * PI)) * (1 + .8 * (vnoise(py / 8 + t * 12, seed + j.i * 7, 3) - .5)) + 1); }
      const skirt = 1 + py / (h * .22); if (skirt > 0) span(row, 0, w * 1.9 * skirt * skirt + 2);
    }
    for (let row = 0; row < H; row++) for (let i = 0; i < W0; i++) {
      const k = row * W0 + i, v = M[k], px = (i - half) * 2, py = (row - top) * 2;
      if (!v) { if (py > -h * .35 && ((i && M[k - 1]) || (i < W0 - 1 && M[k + 1]) || M[k - W0] || M[k + W0])) S.set(x + px, y + py, R.sea[1]); continue; }
      const torn = -py / h - .45; if (torn > 0 && vnoise((px + seed) / 4, (py + t * 260) / 6, 11) < torn * 1.05) continue;
      const n = vnoise((px + seed) / 5, (py + t * 210) / 17, 7), low = py > -h * .14 && n > .5;
      S.set(x + px, y + py, low ? R.sea[n > .7 ? 5 : 4] : v < -.4 ? R.sea[n > .66 ? 5 : 4] : v > .35 ? R.sea[n > .6 ? 2 : 1] : R.sea[n > .7 ? 4 : n > .38 ? 3 : 2]);
    }
    for (let i = 0; i < 18; i++) { const j = jets[i % 3], u = frac(t * 1.5 + hash(seed + i)), side = hash(seed + i * 3) - .5, sx = x + j.at + j.lean * j.h + side * w * 3 * u, sy = y - j.h * .9 - u * 34 + u * u * 80; S.set(sx, sy, R.sea[u < .4 ? 5 : 4]); if (u < .5) S.set(sx, sy + 2, R.sea[3]); }
  }
  // over everybody: the chasm, the burst from inside, the wave it sends, thrown rock and water, and lightning
  function worldOver(g, q, W) {
    const t = q.t, V = W.view(), since = t - PW.burst; split(g, q, W);
    const S = BIG(); S.open(V.x - 8, V.y - 8, V.x + V.w + 8, V.y + V.h + 8);
    const c = cos(q.way), s = sin(q.way), size = q.size, out = clamp01((t - PW.close) / (PW.gone - PW.close));
    if (t < 0) { // light is drawn into the raised hand
      const k = clamp01(1 + t / q.wu), hx = q.who.x + 2, hy = q.who.y - 40 - (q.who.z || 0);
      for (let i = 0; i < 30; i++) { const u = frac(k * 3 + hash(i)), a = hash(i * 7) * PI * 2, r0 = 110 * (1 - u) + 4, r1 = r0 + 16 * u; S.line(hx + cos(a) * r0, hy + sin(a) * r0 * .8, hx + cos(a) * r1, hy + sin(a) * r1 * .8, u > .6 ? K.white : K.cyan); }
      star(S, hx, hy, 6 + 18 * k, q.sd, t * 2);
    }
    if (since >= 0) {
      // columns of the sea where the split reaches it, and in a broken ring round the land
      const rise = clamp01((since - .12) / .35), sink = clamp01((t - 2.3) / .9), H = ease(rise) * (1 - sink * sink);
      const wet = wetAt(W), C0 = [];
      for (const dir of [-1, 1]) { let u = 40; while (u < 900 * size && !wet(q.x + c * u * dir, q.y + s * u * dir)) u += 16; if (u < 900 * size) C0.push([q.x + c * (u + 50) * dir, q.y + s * (u + 50) * dir, 150, 22]); }
      for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2 + hash(q.sd + i), x = q.x + cos(a) * (640 + hash(i) * 60) * size, y = q.y + sin(a) * (360 + hash(i * 2) * 40) * size; if (wet(x, y)) C0.push([x, y, 60 + hash(i * 5) * 70, 11 + hash(i * 3) * 7]); }
      C0.sort((a, b) => a[1] - b[1]).forEach(([x, y, h, w], i) => column(S, even(x), even(y), h * H * size, w * size, t, q.sd + i * 9));
      // rock thrown out of the split, with its shadow on the ground
      for (let i = 0; i < 46; i++) {
        const at = (hash(q.sd + i * 3) - .5) * 520 * size, side = i % 2 ? 1 : -1, born = hash(i * 7) * .5, a = since - born; if (a <= 0) continue;
        const vz = 230 + hash(i * 11) * 260, z = vz * a - 330 * a * a; if (z < 0) continue;
        const out_ = (20 + hash(i * 13) * 130) * a * side, x = q.x + c * at - s * (jagAt(q, at) + out_), y = q.y + s * at + c * (jagAt(q, at) + out_), r = (4 + hash(i * 17) * 11) * (.6 + .4 * size);
        for (let px = -r; px <= r; px += 2) for (let py = -r * .4; py <= r * .4; py += 2) if ((px / r) ** 2 + (py / r / .4) ** 2 <= 1 && dith(x + px, y + py) < .6) S.set(x + px, y + py, K.out);
        chip(S, even(x), even(y - z * size), r, i + a * (4 + hash(i) * 6) * side);
      }
      // the shock: a torn wave that runs out over land and sea, its front thick and ragged
      for (let j = 0; j < 3; j++) {
        const k = (since - j * .2) / .75; if (k <= 0 || k >= 1) continue; const rx = 40 + ease(k) * 800 * size, n = floor(rx * 3);
        for (let i = 0; i < n; i++) {
          const a = i / n * PI * 2, torn = vnoise(a * 26 + j * 9, k * 3, 21); if (torn < .25 + k * .4) continue;
          const th = (26 - j * 6) * (1 - k) * (.5 + torn) + 4, lift = (1 - k) * 22 * torn;
          for (let v = 0; v < th; v += 2) { const r = rx * (1 + (vnoise(a * 14 + j * 5, k * 2, 23) - .5) * .16) - v, x = q.x + cos(a) * r, y = q.y + sin(a) * r * .62 - lift * sin(PI * v / th); if (v > 4 && dith(x, y) < v / th * .8) continue; S.set(x, y, v < 4 ? K.white : v < th * .35 ? K.pale : v < th * .65 ? K.cyan : K.blue); }
        }
      }
      // lightning out of the depths: along the split and up into the sky
      if (t < PW.close && since > .04) {
        const beat = floor(t * 12), bolts = [];
        for (let i = 0; i < 6; i++) { const seed = q.sd + beat * 31 + i * 101, at = (hash(seed) - .5) * 440 * size, x = q.x + c * at - s * jagAt(q, at), y = q.y + s * at + c * jagAt(q, at); stroke(bolts, [x, y], [x + (hash(seed + 1) - .5) * 190 * size, y - (80 + hash(seed + 2) * 190) * size * (1 - out)], seed, since > 1.2 || i > 2 ? 1 : 0); }
        weave(S, bolts);
      }
      // the burst: a dome of light heaved up out of the middle
      if (since < .5) { const k = since / .5, rx = (50 + 190 * ease(k)) * size; for (let y = -rx; y <= rx * .45; y += 2) for (let x = -rx; x <= rx; x += 2) { const d = hypot(x, y < 0 ? y * 1.15 : y * 2.3) / rx; if (d > 1) continue; const e = d + vnoise((q.x + x) / 16, (q.y + y) / 16, floor(t * 20)) * .24; const X = q.x + x, Y = q.y + y; if (e > 1 || dith(X, Y) < k * 1.25 - .25) continue; S.set(X, Y, e < .45 ? K.white : e < .66 ? K.pale : e < .84 ? K.cyan : K.blue); } star(S, q.x, q.y, 120 * size * (1 - k * .6), q.sd, t); }
    }
    dome(g, S, q);
    S.put(g);
    // the impact frame: black, and only the island breaking
    if (since >= 0 && since < .09 && !W.calm()) {
      g.fillStyle = 'rgba(3,6,26,.93)'; g.fillRect(V.x - 8, V.y - 8, V.w + 16, V.h + 16); S.open(V.x - 8, V.y - 8, V.x + V.w + 8, V.y + V.h + 8); const bolts = [];
      for (let i = 0; i < 9; i++) { const a = i < 2 ? q.way + i * PI : i / 9 * PI * 2 + hash(q.sd + i); const r = (i < 2 ? 620 : 260 + hash(i) * 260) * size; stroke(bolts, [q.x, q.y], [q.x + cos(a) * r, q.y + sin(a) * r * .66], q.sd + i * 43, i < 4 ? 0 : 1); }
      weave(S, bolts); star(S, q.x, q.y, 90 * size, q.sd, .3); S.put(g);
    }
  }
  // the name, huge: パンクチャー・ヴィレ, slammed on letter by letter (painted by tools/make_ope_letters.js)
  const TITLE = { from: 1.5, gap: .05, out: 3.3, gone: .6, cw: 132, ch: 150, step: 87, rise: 9, n: 10, art: typeof Image === 'function' ? new Image() : {} };
  TITLE.art.src = 'fx/ope-world.png';
  let titleBuf = null, letterBuf = null;
  function title(ctx, W) {
    const q = WORLDS.find((o) => o.t >= TITLE.from && o.t < TITLE.out + TITLE.gone && hears(o, W)); if (!q || !TITLE.art.complete || !TITLE.art.width) return;
    if (!titleBuf) { titleBuf = document.createElement('canvas'); letterBuf = document.createElement('canvas'); }
    const V = W.view(), GW = Math.ceil(V.w / 2), GH = Math.ceil(V.h / 2); if (titleBuf.width !== GW || titleBuf.height !== GH) { titleBuf.width = GW; titleBuf.height = GH; }
    const g = titleBuf.getContext('2d'), a = q.t - TITLE.from, out = max(0, (q.t - TITLE.out) / TITLE.gone), fade = 1 - out, m = GW / 800, big = .84, cx = GW / 2, cy = GH * .76, beat = floor(a * 24), far = hypot(GW, GH);
    g.imageSmoothingEnabled = false; g.clearRect(0, 0, GW, GH);
    const poly = (col, P) => { g.fillStyle = col; g.beginPath(); for (const [x, y] of P) g.lineTo(even(x), even(y)); g.fill(); };
    // blades of light wheeling out from behind the name
    g.globalAlpha = max(0, (.32 - min(.18, a * .25)) * fade);
    for (let i = 0; i < 18; i++) { const t = i * .349 - a * .4, half = .025 + hash(i * 2.3) * .05; poly([C.white, C.cyan, C.blue, C.pale][i % 4], [[cx, cy], [cx + cos(t - half) * far, cy + sin(t - half) * far], [cx + cos(t + half) * far, cy + sin(t + half) * far]]); }
    g.globalAlpha = .85 * fade;
    for (let i = 0; i < 44; i++) { const t = hash(i * 9.7 + beat) * 6.283, r0 = (.34 + hash(i * 3.1 + beat) * .14) * GW, w = .005 + hash(i + beat * 2.2) * .008; poly(i % 3 ? C.white : C.cyan, [[cx + cos(t) * r0, cy + sin(t) * r0 * .5], [cx + cos(t - w) * far, cy + sin(t - w) * far], [cx + cos(t + w) * far, cy + sin(t + w) * far]]); }
    // a band of dark torn across the screen, for the letters to stand on
    g.globalAlpha = .7 * fade; const open = ease(clamp01(a / .12)); const top = [], bot = [];
    for (let i = 0; i <= 40; i++) { const x = i / 40 * GW, y = cy - (i / 40 - .5) * TITLE.rise * 10 * big * m; top.push([x, y - (62 + hash(i * 3.3 + beat) * 18) * m * open]); bot.push([x, y + (62 + hash(i * 5.7 + beat) * 18) * m * open]); }
    poly('#070d36', [...top, ...bot.reverse()]); g.globalAlpha = 1;
    // the name: each letter drops in huge, flashes white, shakes; a shine runs across; at the end it is cut in two, as the ROOM cuts
    const { cw, ch, step, rise, n } = TITLE, L = letterBuf.getContext('2d'); if (letterBuf.width !== cw) { letterBuf.width = cw; letterBuf.height = ch; }
    for (let i = 0; i < n; i++) {
      const d = a - i * TITLE.gap; if (d < 0) continue;
      const k = min(1, d / .11), size = (1 + (1 - k) * (1 - k) * 2.2) * m * big, jolt = d < .34 ? (.34 - d) * 30 : 1;
      const x = cx + (i - (n - 1) / 2) * step * big * m + round((hash(beat * 7 + i) - .5) * jolt) * m, y = cy - (i - (n - 1) / 2) * rise * big * m + round((hash(beat * 11 + i) - .5) * jolt) * m + sin(a * 7 - i * .8) * 3 * m;
      L.globalCompositeOperation = 'source-over'; L.clearRect(0, 0, cw, ch); L.drawImage(TITLE.art, i * cw, 0, cw, ch, 0, 0, cw, ch); L.globalCompositeOperation = 'source-atop';
      const shine = ((a * 1.4) % 1) * 1600 - 200 - i * step; L.fillStyle = 'rgba(255,255,255,.75)'; for (let yy = 0; yy < ch; yy++) { L.fillRect(round(shine - yy * .6), yy, 16, 1); L.fillRect(round(shine - yy * .6) + 24, yy, 5, 1); }
      if (d >= .11 && d < .2) { L.fillStyle = C.white; L.fillRect(0, 0, cw, ch); }
      if (!out) g.drawImage(letterBuf, round(x - cw * size / 2), round(y - ch * size / 2), round(cw * size), round(ch * size));
      else for (const half of [0, 1]) { g.globalAlpha = fade; const dir = half ? 1 : -1; g.drawImage(letterBuf, 0, half * ch / 2, cw, ch / 2, round(x - cw * size / 2 + dir * ease(out) * 160 * m), round(y - ch * size / 2 + half * ch / 2 * size + dir * ease(out) * 36 * m), round(cw * size), round(ch / 2 * size)); g.globalAlpha = 1; }
    }
    if (out > 0 && out < .5) { g.globalAlpha = 1 - out * 2; poly(C.white, [[0, cy + 36 * m], [GW, cy - 36 * m - 3], [GW, cy - 36 * m + 3], [0, cy + 36 * m + 6]]); g.globalAlpha = 1; }
    // forks of light off the letters, and glints
    if (!out) { const S = BIG(), bolts = []; S.open(0, 0, GW * 2, GH * 2); for (let i = 0; i < 4; i++) { const seed = q.sd + floor(a * 10) * 13 + i * 101; if (hash(seed) < .35) continue; const x = cx + (hash(seed + 1) - .5) * step * n * big * m, y = cy - (x - cx) * rise / step, up = i % 2 ? 1 : -1; stroke(bolts, [x * 2, (y + up * 50 * m) * 2], [(x + (hash(seed + 2) - .5) * 220 * m) * 2, (y + up * (130 + hash(seed + 3) * 90) * m) * 2], seed, 1); } weave(S, bolts); g.save(); g.scale(.5, .5); S.put(g); g.restore();
      for (let i = 0; i < 14 && a > .4; i++) { const t = (a * 2.6 + hash(i * 5.1)) % 1, s0 = floor(a * 2.6 + hash(i * 5.1)) * 31 + i, r = even(sin(t * PI) * (5 + hash(s0 + 2) * 11) * m), x = even(cx + (hash(s0) - .5) * step * n * big * m), y = even(cy - (x - cx) * rise / step + (hash(s0 + 1) - .5) * 110 * m); if (r < 4) continue; g.fillStyle = C.white; g.fillRect(x - r, y, r * 2 + 2, 2); g.fillRect(x, y - r, 2, r * 2 + 2); g.fillRect(x - 2, y - 2, 6, 6); } }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; ctx.drawImage(titleBuf, V.x, V.y, GW * 2, GH * 2); ctx.restore();
  }
  // it lives on its own once the blade is in: what my own cast strikes, the noise and the shake
  function seeWorlds(W, dt) {
    for (const p of crewOf(W)) { const m = p.state === 'attack' && p.move && p.move.clip === 'cast:opeworld' ? p.move : null; if (m && !m.opeW) { m.opeW = begin(p, m, W); WORLDS.push(m.opeW); if (hears(m.opeW, W)) { W.tone(70, m.wu, 'sine', .16, 160); W.tone(220, m.wu, 'triangle', .06, 1100); W.noise(m.wu, .1, 500); } } }
    for (let i = WORLDS.length - 1; i >= 0; i--) {
      const q = WORLDS[i], was = q.t; if (was < 0 && !(q.who.state === 'attack' && q.who.move === q.m)) { WORLDS.splice(i, 1); continue; } // hit before the stab: nothing happens
      q.t += dt; const near = hears(q, W);
      if (q.who.room && q.t < PW.gone - .05) q.who.room.hide = performance.now() + 250;
      const strike = (share) => { if (!q.mine) return; for (const e of W.targets()) if (share === PW.first ? hypot(e.x - q.x0, e.y - q.y0) - e.r <= q.reach && (q.dawn || W.clear(q.x0, q.y0, e.x, e.y)) : q.done.has(e) && e.alive !== false) { q.done.add(e); W.damage(e, { ...q.m, m: share, lunge: 0, type: 'fruit', fruit: 'ope', clip: 'cast:opeworld', uid: {} }, atan2(e.y - q.y, e.x - q.x)); } };
      if (was < 0 && q.t >= 0) { strike(PW.first); if (near) { W.noise(.35, .24, 2600); W.tone(1800, .3, 'triangle', .08, -1600); W.tone(60, 1.2, 'sine', .2, -20, .1); W.shake(10); } if (q.mine) W.freeze(.07); }
      for (const [at, k] of [[.45, 3], [.65, 5], [.85, 7], [1, 9]]) if (was < at && q.t >= at && near) { W.shake(k); W.noise(.2, .08 + k * .01, 400); W.tone(40 + k * 5, .2, 'sine', .14, -10); }
      if (was < PW.burst && q.t >= PW.burst) { strike(1 - PW.first); if (near) { W.shake(24); W.noise(1.4, .3, 900); W.noise(.8, .26, 5200); W.noise(1.8, .22, 180); [88, 60, 42].forEach((n, j) => W.tone(n, .9, 'sawtooth', .11, -18, j * .08)); W.tone(2400, .5, 'triangle', .07, -2100); } if (q.mine) W.freeze(.16); }
      for (const at of [1.6, 2, 2.5]) if (was < at && q.t >= at && near) { W.shake(8); W.noise(.6, .12, 700); W.tone(46, .5, 'sine', .12, -12); }
      if (was < TITLE.from && q.t >= TITLE.from && near) [392, 587, 784, 1175].forEach((f, j) => W.tone(f, .5, 'sine', .05, 70, j * .07));
      if (was < PW.close && q.t >= PW.close && near) { W.noise(1, .14, 600); W.shake(9); W.tone(50, .7, 'sine', .16, -18, .5); }
      if (q.t >= PW.gone) WORLDS.splice(i, 1);
    }
  }
  // the view draws back over the whole island while it happens
  let wide = 1;
  function zoom(Z, W) {
    const p = W.player, big = (p.state === 'attack' && p.move && p.move.clip === 'cast:opeworld') || WORLDS.some((q) => hears(q, W) && q.t < PW.close + .25);
    wide += max(wide > 1.2 ? -.04 : -.012, min(big ? .075 : 0, (big ? PW.view : 1) - wide)); Z.v = max(Z.v, round(wide * 32) / 32);
  }

  // the fruit page: what the three technique rows there do not say
  function sheet(F, W) {
    const key = (a) => W.input.name(W.input.binds[a][W.input.device === 'pad' ? 'pad' : 'kb']), row = (k, name, small, text) => `<div class="fr"><kbd>${k}</kbd><div><b>${name}</b><small>${small}</small><p>${text}</p></div></div>`;
    return row('LMB', 'ROOM cuts', 'inside your ROOM · with any weapon or bare hands', 'Three cuts that reach farther than your blade. Outside the ROOM your weapon attacks as always, and the technique key puts it back inside too.')
      + row(key('fruit2'), 'MES · hold the key', `${W.abilityDamage(F, MES.crush)} damage · ${MES.stam} stamina · ${W.cooldownOf(F, { cd: MES.cd })}s cooldown`, 'Your hand takes the heart of one enemy close to you, and a moment later closes on it. Bosses keep theirs and lose balance.')
      + row('◆', 'Surgeon of the ROOM', 'passive · only while you stand in your own ROOM', `Your dodge carries you ${Math.round((PASSIVE.far - 1) * 100)}% farther, and staggered, held or parried enemies take ${Math.round((PASSIVE.deep - 1) * 100)}% more damage from you.`);
  }

  window.FRUITKIT.add({
    id: 'ope', style: 'ROOM cuts', sheet, moves: [amputate, gamma], casts, attack, deal, tick, reset, leave: (W) => reset(W.player), pack: (p) => [p.opeHeart ? 1 : 0, p.awake > 0 ? 1 : 0], hud: (p, F, W) => { const full = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < full && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Hold ROOM key: Awakening'}</small>`; }, hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`, under, over, world, zoom, fine: (ctx, now, W) => title(ctx, W), hit, veto, cast, sound: () => true, run: { 'cast:opeamp': sweep, 'cast:opegamma': thrust, 'cast:opeanes': lance, 'cast:opeshock': discharge, 'cast:opeworld': () => {}, 'cast:opemes': take, 'cast:opecrush': crush },
    status: { ope_numb: { hold: true, max: ANES.numb, draw: numb }, ope_apart: { hold: true, max: AMP.hold, draw: apart }, ope_heartless: { max: MES.hole, boss: 1, draw: heartless } },
    icons: { ope_gamma: ['.......kk', '......kwk', '.....kwbk', '....kwbk.', '...kwbk..', '..kwbk...', '.kbbk....', 'kpkk.....', 'kk.......'], ope_amputate: ['.........', '..kkkkk..', '.kwwwwwk.', '.kkkkkkk.', '.........', 'bbbbbbbbb', '.kkkkkkk.', '.kwwwwwk.', '..kkkkk..'] },
  });
  window.COMBAT.FRUITS.ope.awake = [anes, shock, piercer]; // after add: it makes the fruit anew with the moves above
})();
