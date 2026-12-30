// Mare dei Sogni: the Ope Ope no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-ope-), through FRUITKIT.add: see docs/fruits/ope.md
// ROOM and Shambles are older and live in room.js, shambles.js and game.js.
//
// The basic attack: inside your own ROOM the blows are three cuts that open farther away than the hand reaches, whatever you hold in it, or nothing. Outside it you fight as always.
'use strict';
(() => {
  const { PI, sin, cos, atan2, hypot, floor, round, min, max } = Math;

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
  function reset(p) { p.opeHeart = null; p.opeCd = 0; p.opeX = 0; p.opeG = 0; p.awake = p.awakeCd = 0; }
  const gammaOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:opegamma';
  const hit = (t, m) => (m.parts === 'opeanes' ? (great(t) ? null : { k: 'ope_numb', time: ANES.numb, v: 0 }) : m.parts === 'opeamp' ? { k: 'ope_apart', time: AMP.hold, v: 0 } : great(t) ? null : m.parts === 'opemes' ? { k: 'ope_heartless', time: MES.hole, v: 0 } : m.parts === 'opecrush' ? { k: 'ope_heartless', time: .5, v: 1 } : null);
  const veto = (kind, m, p) => ((m.parts === 'opeamp' || m.parts === 'opegamma') && !inRoom(p) ? `${m.name} needs your ROOM` : null);
  const ampOf = (q) => q.state === 'attack' && q.move && q.move.clip === 'cast:opeamp';
  const cutOf = (q) => (q.state === 'attack' && q.move && /^cast:opecut[1-3]$/.test(q.move.clip) ? +q.move.clip.slice(-1) - 1 : -1);
  const crewOf = (W) => W.crew().map((c) => c[1]).filter((q) => !q.away);

  // ================= the Awakening: hold the ROOM key at full mastery. 20 s awake, then 60 s of rest (as the Ice). New moves on Z X C, built one at a time: Z so far. A tap of the key is the ROOM, as always =================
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
  // Z awakened, K-Room: Anesthesia: one giant blade thrust, with whatever you hold, through everyone in a straight line. It leaves them numb. far = how far it goes · side = how far to each side it takes
  const ANES = { far: 270, side: 26, numb: 2 };
  const anes = window.FRUITKIT.move('K-Room: Anesthesia', 'A giant blade of ROOM light bursts from your hand through everyone in a long straight line and leaves them numb. Bosses only lose balance. No ROOM needed.', 'opeanes', 420, [.65, .25, .6], 40, 140, 12, { short: 'Anesthesia', parts: 'opeanes', icon: 'ope_gamma', knock: 20, pierce: .4 });
  const lined = (p, t) => { const dx = t.x - p.x, dy = t.y - p.y, along = dx * cos(p.face) + dy * sin(p.face), across = dy * cos(p.face) - dx * sin(p.face); return along > 0 && along < ANES.far + t.r && Math.abs(across) < ANES.side + t.r; };
  function lance(p, m, dt, W) {
    if (m.done) return; const L = p.lock && p.lock.alive && hypot(p.lock.x - p.x, p.lock.y - p.y) < ANES.far ? p.lock : null; if (L && p.t < m.wu) p.face = atan2(L.y - p.y, L.x - p.x);
    if (p.t < m.wu) return; m.done = 1; for (const t of W.targets()) if (lined(p, t)) W.damage(t, m, p.face);
  }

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
  function under(g, now, W) { for (const q of crewOf(W)) trail(g, q, now); for (const q of crewOf(W)) if (cutOf(q) >= 0 || ampOf(q) || gammaOf(q) || mesOf(q)) q.move.jetBlow = 1; } // also for friends, before they are drawn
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
  }
  // the sound of the blade and of the space that opens: once for each cut, for whoever is near enough to hear it
  function world(W) {
    for (const q of crewOf(W)) {
      const mes = mesOf(q); if (mes && !q.move.opeHeard && q.t >= q.move.wu) { q.move.opeHeard = 1; if (hypot(q.x - W.player.x, q.y - W.player.y) <= 340) { if (mes === 'take') { W.noise(.1, .1, 1400); W.tone(330, .12, 'sine', .08, 500); W.tone(90, .14, 'sine', .12, 0, .2); W.tone(90, .14, 'sine', .1, 0, .42); } else { W.noise(.25, .16, 2600); W.tone(1900, .25, 'triangle', .06, -1600); W.tone(80, .45, 'sine', .15, -30, .03); W.shake(5); } } continue; }
      if (gammaOf(q) && !q.move.opeHeard) { q.move.opeHeard = 1; if (hypot(q.x - W.player.x, q.y - W.player.y) <= 340) { W.tone(220, .65, 'triangle', .045, 900); W.tone(440, .5, 'sine', .035, 1500, .15); } continue; }
      const n = cutOf(q); if (n < 0 || q.move.opeHeard || q.t < q.move.wu) continue; q.move.opeHeard = 1;
      if (hypot(q.x - W.player.x, q.y - W.player.y) > 340) continue;
      W.noise(.08, .08, 3800); W.tone([760, 900, 520][n], n === 2 ? .22 : .1, 'triangle', .05, n === 2 ? -300 : 420);
      if (n === 2) { W.tone(1560, .3, 'sine', .035, -900, .03); W.noise(.2, .07, 1100); }
    }
  }

  // the fruit page: what the three technique rows there do not say
  function sheet(F, W) {
    const key = (a) => W.input.name(W.input.binds[a][W.input.device === 'pad' ? 'pad' : 'kb']), row = (k, name, small, text) => `<div class="fr"><kbd>${k}</kbd><div><b>${name}</b><small>${small}</small><p>${text}</p></div></div>`;
    return row('LMB', 'ROOM cuts', 'inside your ROOM · with any weapon or bare hands', 'Three cuts that reach farther than your blade. Outside the ROOM your weapon attacks as always, and the technique key puts it back inside too.')
      + row(key('fruit2'), 'MES · hold the key', `${W.abilityDamage(F, MES.crush)} damage · ${MES.stam} stamina · ${W.cooldownOf(F, { cd: MES.cd })}s cooldown`, 'Your hand takes the heart of one enemy close to you, and a moment later closes on it. Bosses keep theirs and lose balance.')
      + row('◆', 'Surgeon of the ROOM', 'passive · only while you stand in your own ROOM', `Your dodge carries you ${Math.round((PASSIVE.far - 1) * 100)}% farther, and staggered, held or parried enemies take ${Math.round((PASSIVE.deep - 1) * 100)}% more damage from you.`);
  }

  window.FRUITKIT.add({
    id: 'ope', style: 'ROOM cuts', sheet, moves: [amputate, gamma], casts, attack, deal, tick, reset, leave: (W) => reset(W.player), pack: (p) => [p.opeHeart ? 1 : 0, p.awake > 0 ? 1 : 0], hud: (p, F, W) => { const full = (F.mast || window.COMBAT.MASTERY).xp.length; return W.mastery() < full && !(p.awake > 0) ? '' : `<small class="gh">${p.awake > 0 ? `<b>Awakened ${Math.ceil(p.awake)}s</b>` : p.awakeCd > 0 ? `Awakening in ${Math.ceil(p.awakeCd)}s` : 'Hold ROOM key: Awakening'}</small>`; }, hudKey: (p) => `${Math.ceil(p.awake || 0)}.${Math.ceil(p.awakeCd || 0)}`, under, over, world, hit, veto, cast, sound: () => true, run: { 'cast:opeamp': sweep, 'cast:opegamma': thrust, 'cast:opeanes': lance, 'cast:opemes': take, 'cast:opecrush': crush },
    status: { ope_numb: { hold: true, max: ANES.numb, draw: () => {} }, ope_apart: { hold: true, max: AMP.hold, draw: apart }, ope_heartless: { max: MES.hole, boss: 1, draw: heartless } },
    icons: { ope_gamma: ['.......kk', '......kwk', '.....kwbk', '....kwbk.', '...kwbk..', '..kwbk...', '.kbbk....', 'kpkk.....', 'kk.......'], ope_amputate: ['.........', '..kkkkk..', '.kwwwwwk.', '.kkkkkkk.', '.........', 'bbbbbbbbb', '.kkkkkkk.', '.kwwwwwk.', '..kkkkk..'] },
  });
  window.COMBAT.FRUITS.ope.awake = [anes]; // after add: it makes the fruit anew with the moves above
})();
