// The Salvage Enforcer: the boss under the ship that came back. One phase, built the way the Admiral's fight is built (admiral.js), with moves of his own. How it looks is in enforcer-view.js.
//
// Who decides: the machine that runs the enemies. It runs his mind and the SCRIPT of each move, and sends out STRIKES: a shape on the ground, how long it warns, when it lands.
// Everybody sees the same warning for the same time and checks their own hits. A script is a generator: `yield 0.4` = wait 0.4 seconds.
'use strict';
window.ENFORCER = (() => {
  const { sin, cos, atan2, hypot, min, max, abs, round, floor, PI, random } = Math, TAU = PI * 2, rnd = (a, b) => a + random() * (b - a), pick = (L) => L[floor(random() * L.length)], clamp = (v, a, b) => max(a, min(b, v)), r1 = (v) => round(v * 10) / 10;
  const CFG = {
    hp: 4200, hpLevel: .035, dmgLevel: .011, levels: 45, poise: 120, poiseBack: 12, rest: 7, stun: 1.8, parried: 1.6, grace: .42,
    last: .25,   // at this share of health he brings out the last move, once
    speed: 52, keep: 76, gap: [.55, 1.05], respawn: 9, respawnAlone: 4, falls: 3, flasks: 2, parry: .012,
  };
  // cd = seconds before he can use it again · area = takes much ground: never more than two in a row · warn = the words on the screen · stop = breaking his posture stops it halfway
  const MOVES = {
    sweep:  { name: 'Twin Chop', cd: 2.2, warn: 'Parry or roll', stop: 1 },
    triple: { name: 'Three Cuts', cd: 7, warn: 'Three swings', stop: 1 },
    drop:   { name: 'Falling Axes', cd: 6, warn: 'Leap: leave the circle' },
    shot:   { name: 'Axe Throw', cd: 4, warn: 'It comes back' },
    reel:   { name: 'Dash Cut', cd: 8, warn: 'He goes through you' },
    whirl:  { name: 'Whirlwind', cd: 10, warn: 'Roll through the ring', area: 1 },
    kicks:  { name: 'Kick Flurry', cd: 7, warn: 'Three kicks: the last one throws you', stop: 1 },
    volley: { name: 'Knife Fan', cd: 8, warn: 'Stand between the knives', area: 1 },
    cargo:  { name: 'Loose Cargo', cd: 13, warn: 'The cargo falls', area: 1 },
    slide:  { name: 'Cargo Slide', cd: 14, warn: 'Find the empty lane', area: 1 },
    punt:   { name: 'Crate Kick', cd: 7, warn: 'The crate bursts where it stops' },
    charge: { name: 'Hull Breaker', cd: 9, warn: 'He charges twice: put a wall behind you' },
    grave:  { name: 'Break the Hold', cd: 999, warn: 'Get behind a crate', area: 1 },
  };
  const LINES = {
    intro: ['Last warning was the last warning.', 'Whatever you read down here stays down here with you.'],
    again: 'Back? There’s a crate with your name on it.',
    idle: ['Salvage is salvage.', 'You’re standing on my payday.', 'Nobody was supposed to see the plate.'],
    hurt: ['Gah!', 'That all?', 'You’ll pay for the coat.'],
    heal: ['Drinking? Down here?', 'No time for that.'],
    low: 'Fine. Nobody walks out of this hold.',
    grave: 'I’ll bring the hold down on you!',
    down: ['One less.', 'Stay down.'],
    lost: 'Stay down. All of you.',
    end: ['The thirteen… was never ours to find.', 'He’ll just send… somebody worse.'],
  };
  let G = null; // what game.js lends
  const S = { strikes: [], fx: [], crates: [], rest: null, cine: null, cam: null, warn: null, say: null, card: null, result: null, shown: 1, falls: 0, run: 0, hold: 0, want: 0 };
  let seq = 0, saidAt = -9, clock = 0, out = [], book = null;

  const base = COMBAT.ENEMIES.brute;
  COMBAT.ENEMIES.q1_boss = { ...base, name: 'Salvage Enforcer', figure: true, boss: true, mind: 'ENFORCER', bounty: 0, loot: { coins: [0, 0] }, hp: CFG.hp, poise: CFG.poise, detect: 1e5, speed: CFG.speed, r: 12, mass: 9, noHeavy: true, arc: 140, reach: 80, attackRange: 56, scale: 1 };

  const arena = () => { const a = ENCOUNTER.arena(); return a && a.enforcer ? a : null; }, here = () => !!G && !!arena(), on = () => here() && ENCOUNTER.on;
  const boss = () => (G ? G.enemies().find((e) => e.kind === 'q1_boss' && e.alive) || null : null);
  const inBox = (q, m = 0) => { const B = arena().box; return q.x > B.x0 - m && q.x < B.x1 + m && q.y > B.y0 - m && q.y < B.y1 + m; }, party = () => G.party().filter((q) => q.state !== 'dead' && inBox(q, 20)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const send = (m) => G.tell({ k: 'enf', ...m });
  const levels = () => { const L = G.party().map((q) => q.lv || 1); return clamp(L.reduce((a, v) => a + v, 0) / max(1, L.length), 1, CFG.levels) - 1; }, hpFor = () => CFG.hp * (1 + CFG.hpLevel * levels()), dmgFor = () => 1 + CFG.dmgLevel * levels();
  const newBody = () => ({ pose: 'idle', pt: 0, pd: 0, left: true, z: 0, guard: 0, cast: null, queue: [], cds: {}, hist: [], evT: 3, rest: 0, gapT: 1.4, tg: 0, tgT: 0, last: 0, burn: 0, hurt: 0, still: new Map() });
  function stand(x, y) { const B = arena().box; const s = G.settle(clamp(x, B.x0 + 26, B.x1 - 26), clamp(y, B.y0 + 24, B.y1 - 16), 12); return s && inBox(s) ? s : { x: arena().boss.x, y: arena().boss.y }; }

  // ---------- words, sounds, pictures that everybody sees ----------
  const line = (t) => { S.say = { t, at: 0, dur: 2.2 + t.length * .035 }; G.voice(); };
  function say(pool, sure) { if (!pool || (!sure && clock - saidAt < 5.5)) return; saidAt = clock; const t = Array.isArray(pool) ? pick(pool) : pool; line(t); send({ q: 'say', t }); }
  const talk = (k, chance = 1) => { if (random() < chance) say(LINES[k]); };
  // the sounds of the fight: iron and wood
  const SND = {
    chain: () => { for (let i = 0; i < 6; i++) { G.noise(.07, .05, 2400 + (i % 3) * 500, i * .07); G.tone(100 + (i % 2) * 30, .08, 'square', .035, -20, i * .07); } },
    swing: () => { G.noise(.28, .09, 700); G.tone(150, .25, 'sawtooth', .05, -90); },
    slam: () => { G.noise(.5, .16, 180); G.tone(58, .55, 'sine', .16, -26); G.noise(.12, .08, 3000); },
    throw: () => { G.noise(.35, .08, 1400); G.tone(220, .3, 'sawtooth', .04, 180); },
    wood: () => { G.noise(.25, .12, 420); G.tone(130, .2, 'square', .05, -70); },
    roar: () => { G.tone(96, .9, 'sawtooth', .12, -34); G.tone(143, .7, 'sawtooth', .07, -50, .05); G.noise(.6, .07, 300); },
    open: () => { G.tone(640, .3, 'triangle', .07, -300); G.tone(880, .2, 'triangle', .05, -200, .08); },
    won: () => { [262, 330, 392, 523].forEach((f, i) => G.tone(f, .5, 'square', .05, 0, i * .16)); },
  };
  const sound = (n) => { if (SND[n]) SND[n](); };
  function fx(o) { addFx(o); send({ q: 'fx', o }); } const addFx = (o) => { S.fx.push({ ...o, t: 0 }); if (S.fx.length > 70) S.fx.shift(); if (o.s) sound(o.s); if (o.shake) G.shake(o.shake); };
  function warn(k) { const m = MOVES[k]; S.warn = { k, name: m.name, t: m.warn, at: 0, big: k === 'grave' }; send({ q: 'warn', m: k }); sound(k === 'grave' ? 'roar' : 'chain'); }
  const setCrates = (L) => { S.crates = L; send({ q: 'crates', l: L.map((c) => [c.x, c.y]) }); };
  const camera = (x, y, z = 1) => { S.cam = x == null ? null : { x, y, z }; send({ q: 'cam', x: x == null ? null : round(x), y: round(y || 0), z }); };

  // ---------- music: a slow sea shanty beaten on the hull ----------
  let beat = 0, beatAt = 0;
  function music() {
    if (!on() || (S.cine && S.cine.n !== 'intro')) return; const e = boss(), hot = e && e.hp < e.maxHp * .4, step = hot ? .23 : .28; if (clock < beatAt) return; beatAt = max(beatAt + step, clock); const i = beat++ % 16;
    const bass = [55, 55, 0, 55, 65, 0, 55, 0, 49, 49, 0, 49, 58, 0, 62, 65][i]; if (bass) G.tone(bass, step * .9, 'sawtooth', .045, 0);
    if (i % 4 === 0) { G.tone(72, .18, 'sine', .11, -40); G.noise(.07, .045, 160); } if (i % 8 === 4) G.noise(.09, .05, 1900);
    const tune = [220, 0, 262, 0, 247, 0, 220, 196, 220, 0, 175, 0, 196, 0, 165, 0][i]; if (tune && (hot || (beat >> 4) % 2)) G.tone(tune, step * 1.3, 'square', .02, 0);
  }

  // ---------- strikes ----------
  // { s: 'line' | 'circle' | 'arc' | 'ring', x, y, x2, y2, half | r | f, h · wu, act, dmg, st, push, parry, look, sx, sy, cover }
  function strike(o, own) { const s = { i: ++seq, own: own.id, sx: own.x, sy: own.y, act: .1, st: 30, wu: .7, ...o, dmg: round((o.dmg || 0) * dmgFor()) }; for (const k of ['x', 'y', 'x2', 'y2', 'sx', 'sy']) if (s[k] != null) s[k] = r1(s[k]); for (const k of ['f', 'h', 'wu', 'act']) if (s[k] != null) s[k] = round(s[k] * 1000) / 1000; S.strikes.push({ ...s, t: 0 }); out.push(s); return s; }
  function flush() { while (out.length) send({ q: 'st', l: out.splice(0, 12) }); }
  function clear() { S.strikes = S.strikes.filter((s) => s.t >= s.wu); out = []; send({ q: 'stop' }); }
  const reachOf = (s) => s.r * clamp((s.t - s.wu) / s.act, 0, 1);
  // a fallen crate between (x, y) and the pirate
  function covered(x, y, p) { const L = hypot(p.x - x, p.y - y) || 1; return [...(arena().posts || []), ...S.crates].some((o) => { const u = ((o.x - x) * (p.x - x) + (o.y - y) * (p.y - y)) / L; return u > 12 && u < L - 3 && abs((o.x - x) * (p.y - y) - (o.y - y) * (p.x - x)) / L < o.r + 3; }); }
  function touches(s, p) {
    const r = p.r * .8; if (s.look === 'slide' || s.look === 'punt') { const k = clamp((s.t - s.wu) / s.act, 0, 1); return hypot(p.x - s.x - (s.x2 - s.x) * k, p.y - s.y - (s.y2 - s.y) * k) < s.half + r; } // a crate hits where it is if (s.s === 'ring') { const d = hypot(p.x - s.x, p.y - s.y); return abs(d - reachOf(s)) < s.half + r && !(s.cover && covered(s.x, s.y, p)); }
    if (s.s === 'circle') return hypot(p.x - s.x, p.y - s.y) < s.r + r && !(s.cover && covered(s.x, s.y, p));
    if (s.s === 'arc') { const a = atan2(p.y - s.y, p.x - s.x) - s.f, d = hypot(p.x - s.x, p.y - s.y); return d < s.r + r && (d < 12 || abs(atan2(sin(a), cos(a))) < s.h + .06); }
    const dx = s.x2 - s.x, dy = s.y2 - s.y, L = dx * dx + dy * dy || 1, k = clamp(((p.x - s.x) * dx + (p.y - s.y) * dy) / L, 0, 1); if (s.ring && hypot(p.x - s.x2, p.y - s.y2) < s.ring + r) return true; return hypot(p.x - s.x - dx * k, p.y - s.y - dy * k) < s.half + r;
  }
  function stepStrikes(dt) {
    for (const s of S.strikes) { s.t += dt; if (!s.hot && s.t >= s.wu) { s.hot = 1; land(s); } if (s.hot && !s.done && s.t < s.wu + s.act && !S.cine && touches(s, G.player)) { s.done = 1; hitMe(s); } } S.strikes = S.strikes.filter((s) => s.t < s.wu + s.act + .45);
  }
  const LAND = { sweep: [2, 'swing'], drop: [7, 'slam'], shot: [2, 'chain'], harpoon: [2, 'throw'], cargo: [3, 'wood'], slide: [3, 'wood'], punt: [3, 'wood'], burst: [4, 'wood'], charge: [4, 'swing'], ring: [2, 'slam'], reel: [3, 'chain'], grave: [9, 'slam'], snap: [3, 'chain'] };
  function land(s) { const [shake, snd] = LAND[s.look] || [1, 'swing']; G.shake(shake); sound(snd); }
  function hitMe(s) {
    const p = G.player; if (p.state === 'dead') return;
    const e = { id: s.own, x: s.sx, y: s.sy, r: 0, def: null, state: 'attack', atk: { name: s.parry ? 'swing' : 'light' } }, pt = p.parryT, was = p.hp; if (!s.parry) p.parryT = 0; const res = G.hit(e, s.dmg, s.st); if (!s.parry) p.parryT = pt;
    if (res === 'parry') { S.fx.push({ f: 'parry', x: (p.x + s.sx) / 2, y: p.y - 24, t: 0 }); const o = G.enemies().find((q) => q.id === s.own); if (o && G.host()) parried(o); return; } if (res !== 'hit' && res !== 'block') return;
    if (p.state === 'dead') { if (G.host()) say(LINES.down); return; } if (res === 'hit') p.invuln = max(p.invuln, CFG.grace); if (G.host() && was - p.hp > p.maxHp * .14) talk('idle', .4);
    if (s.push) { const f = s.s === 'line' ? atan2(s.y2 - s.y, s.x2 - s.x) : atan2(p.y - s.y, p.x - s.x), k = res === 'block' ? .4 : 1; p.vx = cos(f) * s.push * k; p.vy = sin(f) * s.push * k; }
  }

  // ---------- his body ----------
  // pose(e, movement, d): the movements are the ones of his sheets (enforcer-frames.js). d = seconds to play it once through, 0 = round and round
  const pose = (e, n, d = 0) => { e.b.pose = n; e.b.pt = 0; e.b.pd = d; }, face = (e, p) => { e.face = atan2(p.y - e.y, p.x - e.x); if (abs(p.x - e.x) > 6) e.b.left = p.x < e.x; };
  function halt(e) { e.b.cast = null; e.b.z = 0; if (S.crates.length) setCrates([]); clear(); flush(); }
  function stagger(e, t, name) { halt(e); e.state = name; e.t = 0; e.stunFor = t; e.poise = CFG.poise; e.b.rest = CFG.rest; e.b.queue = []; pose(e, name === 'parried' ? 'hurt' : 'bent', .4); G.floater(e.x, e.y - 100, name === 'parried' ? 'PARRIED' : 'STAGGER', '#ffd060', true); send({ q: 'open', w: name === 'parried' ? 1 : 0 }); sound('open'); }
  const movable = (e) => !!e.b && ENCOUNTER.on && !S.cine && !e.b.guard && !(e.b.z > 6), hold = (e) => { halt(e); pose(e, 'hurt', .3); }, moved = (e) => { e.b.gapT = COMBAT.SHAMBLES.bossStun; e.b.queue = []; e.vx = e.vy = 0; pose(e, 'hurt', .3); };
  function parried(e, by = 0) { if (!e.b || e.b.guard || e.state === 'parried' || e.state === 'stagger' || !ENCOUNTER.on) return; credit(by, CFG.parry, 'parries'); stagger(e, CFG.parried, 'parried'); talk('hurt', .6); }
  const soften = (t, m, dmg, stag) => (!on() || (t.b && t.b.guard) ? null : [dmg, stag]);
  function wound(e, n) { const lim = e.b.last ? 0 : e.maxHp * CFG.last, was = e.hp; e.hp = max(lim, e.hp - n); if (was > e.maxHp * .12 && e.hp <= e.maxHp * .12) say(LINES.low, true); return was - e.hp; }
  function hit(e, dmg, stag, kb, ang, by, st) {
    const b = e.b; if (!b || b.guard || !ENCOUNTER.on) return; const n = wound(e, dmg); credit(by, n / e.maxHp, 'dmg', n); b.hurt += n; if (b.hurt > e.maxHp * .07) { b.hurt = 0; talk('hurt', .6); } if (by !== b.tg && random() < .3 && !b.cast) { b.tg = by; b.tgT = 3; }
    if (st) { if (st.burn) { e.burnT = max(e.burnT || 0, st.time || 2); e.burnD = st.burn; e.burnBy = by; } if (st.stun) stag += st.stun * 45; if (st.slow) e.slowT = min(1, st.time || 1); }
    if (stag > 0 && !['stagger', 'parried'].includes(e.state)) { e.poise = max(0, e.poise - stag * (b.rest > 0 ? .33 : 1)); e.poiseT = 0; const k = b.cast && b.cast.k; if (e.poise <= 0) { if (!k || (MOVES[k] || {}).stop) stagger(e, CFG.stun, 'stagger'); else e.poise = 1; } }
  }

  // ---------- moves ----------
  // walk him to within d of p, so that a swing is not started from across the hold
  function* near(e, d) { pose(e, 'walk'); for (let i = 0; i < 40; i++) { const p = target(e); face(e, p); if (dist(e, p) <= d) return; const f = atan2(p.y - e.y, p.x - e.x); G.move(e, cos(f) * 165 * .04, sin(f) * 165 * .04); yield .04; } }
  // he moves himself from here to there in t seconds, up = how high the way goes
  function* go(e, x, y, t, up = 0) { const x0 = e.x, y0 = e.y, n = max(2, round(t / .034)); for (let i = 1; i <= n; i++) { const k = i / n; e.x = x0 + (x - x0) * k; e.y = y0 + (y - y0) * k; e.b.z = up * sin(k * PI); e.safe = null; yield t / n; } e.b.z = 0; }
  // a line from him toward angle a, as far as the hull lets it
  const reach = (e, a, most) => { let n = 30; while (n < most && !G.stops(e.x + cos(a) * (n + 8), e.y + sin(a) * (n + 8))) n += 8; return n; };
  // one blow with both axes through an arc
  function* cleave(e, p, o) {
    const W = o.wu, f = atan2(p.y - e.y, p.x - e.x), h = o.deg * PI / 360; face(e, p); pose(e, o.ready, W);
    strike({ s: 'arc', x: e.x, y: e.y, r: o.r, f, h, wu: W, act: .14, dmg: o.dmg, st: o.st || 30, push: o.push || 120, look: 'sweep', parry: true }, e); flush(); yield W; pose(e, o.blow, .3); sound('swing'); yield .3;
  }
  const SCRIPT = {
    *sweep(e) { yield* near(e, 76); yield* cleave(e, target(e), { ready: 'raise', blow: 'chop', wu: .72, r: 92, deg: 150, dmg: 40, push: 180 }); pose(e, 'ready'); yield .5; },
    *triple(e) { yield* near(e, 80); const L = [['raise', 'chop', .66, 86, 130, 30], ['low', 'rise', .46, 90, 130, 32], ['swing', 'reap', .72, 106, 190, 56]]; for (let i = 0; i < 3; i++) { const [ready, blow, wu, r, deg, dmg] = L[i], p = target(e); if (i && dist(e, p) > 56) { const f = atan2(p.y - e.y, p.x - e.x); G.move(e, cos(f) * 26, sin(f) * 26); } yield* cleave(e, p, { ready, blow, wu, r, deg, dmg, st: i > 1 ? 60 : 24, push: i > 1 ? 260 : 90 }); } pose(e, 'ready'); yield .9; },
    // three kicks, each aimed when it begins: the last one is a straight drive that throws you
    *kicks(e) {
      yield* near(e, 62); for (let i = 0; i < 2; i++) { const p = target(e), f = atan2(p.y - e.y, p.x - e.x), W = i ? .34 : .56; face(e, p); pose(e, i ? 'kick2' : 'kick', W + .2); strike({ s: 'arc', x: e.x, y: e.y, r: 74, f, h: .7, wu: W, act: .12, dmg: 22, st: 20, push: 90, look: 'sweep', parry: true }, e); flush(); yield W + .12; G.move(e, cos(f) * 22, sin(f) * 22); yield .1; }
      const p = target(e), f = atan2(p.y - e.y, p.x - e.x), W = .7, len = reach(e, f, min(190, dist(e, p) + 70)); face(e, p); pose(e, 'flip', W); strike({ s: 'line', x: e.x, y: e.y, x2: e.x + cos(f) * len, y2: e.y + sin(f) * len, half: 16, wu: W, act: .24, dmg: 48, st: 70, push: 420, look: 'reel', parry: true }, e); flush(); yield W; pose(e, 'kick', .5); yield* go(e, e.x + cos(f) * (len - 20), e.y + sin(f) * (len - 20), .2); yield .75;
    },
    // he leaps with both axes over his head and comes down where you stood
    *drop(e) {
      const p = target(e); face(e, p); pose(e, 'raise', .3); yield .32; const q = target(e), c = stand(q.x, q.y), W = .95; face(e, c);
      strike({ s: 'circle', x: c.x, y: c.y, r: 58, wu: W, dmg: 62, push: 260, look: 'drop', st: 70, parry: true, sx: c.x, sy: c.y - 2 }, e); flush(); pose(e, 'leap', W - .14); yield* go(e, c.x, c.y, W - .14, 88); pose(e, 'dive', .2); yield .14; if (e.hp < e.maxHp * .5) { strike({ s: 'ring', x: c.x, y: c.y, r: 160, half: 9, wu: .42, act: .7, dmg: 30, st: 30, push: 140, look: 'ring' }, e); flush(); } fx({ f: 'burst', x: r1(e.x), y: r1(e.y), shake: 6, s: 'slam' }); yield .8; pose(e, 'ready'); yield .3;
    },
    // an axe thrown end over end: it goes out, and it comes back
    *shot(e) {
      const p = target(e); face(e, p); const f = atan2(p.y - e.y, p.x - e.x), W = .82, len = reach(e, f, min(330, dist(e, p) + 110)), ex = e.x + cos(f) * len, ey = e.y + sin(f) * len; pose(e, 'heave', W);
      strike({ s: 'line', x: e.x, y: e.y, x2: ex, y2: ey, half: 13, wu: W, act: .34, dmg: 44, st: 40, push: 200, look: 'shot', parry: true }, e); strike({ s: 'line', x: ex, y: ey, x2: e.x, y2: e.y, half: 13, wu: W + .72, act: .34, dmg: 34, st: 35, push: 160, look: 'shot', parry: true, sx: ex, sy: ey }, e); flush(); yield W; pose(e, 'hurl', .4); sound('throw'); yield .72; pose(e, 'flick', .3); yield .55; pose(e, 'ready'); yield .3;
    },
    // he drops low and goes through you with both axes out
    *reel(e) {
      const p = target(e); face(e, p); pose(e, 'low', .4); yield .3; const q = target(e), f = atan2(q.y - e.y, q.x - e.x), len = reach(e, f, dist(e, q) + 100), end = stand(e.x + cos(f) * len, e.y + sin(f) * len), W = .62; face(e, end);
      strike({ s: 'line', x: e.x, y: e.y, x2: end.x, y2: end.y, half: 17, ring: 40, wu: W, act: .26, dmg: 54, st: 60, push: 300, look: 'reel', parry: true }, e); flush(); pose(e, 'stance', W); yield W; pose(e, 'dash'); sound('swing'); yield* go(e, end.x, end.y, .24); pose(e, 'reap', .3); fx({ f: 'burst', x: r1(e.x), y: r1(e.y), s: 'slam', shake: 4 }); yield .7; pose(e, 'ready'); yield .25;
    },
    // he whirls on the spot: rings of cut air run out over the floor. The floor lifts in dust and splinters
    *whirl(e) {
      face(e, target(e)); const W = .95; pose(e, 'cross', W); for (let i = 0; i < 2; i++) strike({ s: 'ring', x: e.x, y: e.y, r: 230, half: 9, wu: W + i * .7, act: 1.15, dmg: 40, look: 'ring', cover: true, st: 30, push: 140 }, e); flush(); sound('chain');
      yield W - .1; pose(e, 'whirl'); for (let i = 0; i < 4; i++) { sound('swing'); yield .3; } pose(e, 'ready'); yield .9;
    },
    // knives, a fan of them, twice
    *volley(e) {
      for (let w = 0; w < 2; w++) { const p = target(e); face(e, p); pose(e, 'knife', .7); const f = atan2(p.y - e.y, p.x - e.x); for (let i = 0; i < 5; i++) { const a = f + (i - 2) * .27 + (w ? .135 : 0), len = reach(e, a, 420); strike({ s: 'line', x: e.x + cos(a) * 18, y: e.y + sin(a) * 14, x2: e.x + cos(a) * len, y2: e.y + sin(a) * len, half: 6, wu: .78 + i * .045, act: .12, dmg: 32, look: 'harpoon', parry: true }, e); } flush(); yield .8; pose(e, 'flick', .3); sound('throw'); yield .34; } pose(e, 'ready'); yield .7;
    },
    // he throws up his arms and the cargo comes down
    *cargo(e) {
      pose(e, 'arms', .5); sound('wood'); yield .5; const B = arena().box;
      for (let w = 0; w < 3; w++) { const P = party(), spots = P.map((q) => ({ x: q.x, y: q.y })); for (let i = 0; i < 6; i++) spots.push({ x: rnd(B.x0 + 40, B.x1 - 40), y: rnd(B.y0 + 40, B.y1 - 30) }); spots.forEach((q, i) => strike({ s: 'circle', x: q.x, y: q.y, r: 30, wu: 1.05 + (i % 3) * .12, dmg: 36, look: 'cargo', st: 35 }, e)); flush(); yield .75; }
      yield .7; pose(e, 'ready'); yield .4;
    },
    // he cuts the lashings: the cargo slides across the hold in lanes, one lane empty, from one side and then the other
    *slide(e) {
      face(e, target(e)); pose(e, 'raise', .5); yield .5; pose(e, 'dive', .2); yield .2; fx({ f: 'burst', x: r1(e.x), y: r1(e.y), s: 'wood', shake: 5 });
      const M = arena(), n = 5, h = 56, W = 250, y0 = M.y - n * h / 2; let gap = floor(rnd(0, n));
      for (let w = 0; w < 3; w++) { const left = w % 2 === 0; for (let i = 0; i < n; i++) if (i !== gap) strike({ s: 'line', x: M.x + (left ? -W : W), y: y0 + h * (i + .5), x2: M.x + (left ? W : -W), y2: y0 + h * (i + .5), half: 20, wu: 1.3, act: .8, dmg: 38, st: 45, push: 230, look: 'slide' }, e); flush(); yield 1.35; gap = clamp(gap + (random() < .5 ? -1 : 1), 0, n - 1); }
      yield .35; pose(e, 'ready'); yield .6;
    },
    // he boots a crate at you: it skids the whole way and bursts into splinters. Low on health, he has three
    *punt(e) {
      yield* near(e, 260); const N = e.hp < e.maxHp * .5 ? 3 : 2;
      for (let i = 0; i < N; i++) {
        const p = target(e), f = atan2(p.y - e.y, p.x - e.x), W = i ? .55 : .75, len = reach(e, f, min(320, dist(e, p) + 6)), x = e.x + cos(f) * 22, y = e.y + sin(f) * 22, ex = e.x + cos(f) * len, ey = e.y + sin(f) * len; face(e, p); pose(e, i % 2 ? 'kick2' : 'kick', W + .2);
        strike({ s: 'line', x, y, x2: ex, y2: ey, half: 15, wu: W, act: .3, dmg: 36, st: 40, push: 210, look: 'punt', parry: true }, e); strike({ s: 'circle', x: ex, y: ey, r: 50, wu: W + .3, act: .14, dmg: 30, st: 30, push: 160, look: 'burst' }, e); flush(); yield W; sound('wood'); yield .3;
      }
      pose(e, 'ready'); yield .7;
    },
    // flat out across the hold, spinning. Into the hull, he is left dazed
    *charge(e) {
      let crash = false, ex = e.x, ey = e.y;
      for (let n = 0; n < 2 && !crash; n++) {
        const p = target(e); face(e, p); pose(e, 'gather', n ? .42 : .7); const W = n ? .52 : .82, f = atan2(p.y - e.y, p.x - e.x), want = min(420, dist(e, p) + 150), posts = arena().posts || []; let len = 16;
        while (len < want) { const x = e.x + cos(f) * (len + 10), y = e.y + sin(f) * (len + 10); if (G.stops(x, y) || posts.some((o) => hypot(o.x - x, o.y - y) < o.r + 6)) { crash = true; break; } len += 8; }
        ex = e.x + cos(f) * len; ey = e.y + sin(f) * len; strike({ s: 'line', x: e.x, y: e.y, x2: ex, y2: ey, half: 20, wu: W, act: .34, dmg: n ? 46 : 58, st: 70, push: 340, look: 'charge' }, e); flush(); yield W; pose(e, 'fly', .34); sound('swing'); yield* go(e, ex, ey, .34); yield .12;
      }
      if (crash) { fx({ f: 'burst', x: r1(ex), y: r1(ey), s: 'wood', shake: 6 }); G.floater(e.x, e.y - 100, 'DAZED', '#ffd060', true); pose(e, 'bent', .4); e.state = 'recover'; yield 2; } else { pose(e, 'ready'); yield .7; } pose(e, 'idle'); yield .2;
    },
    // the last move, once. He cannot be touched until it lands: thrown axes cross the hold, then he brings everything down
    *grave(e) {
      e.b.guard = 1; e.b.last = 1; const M = stand(arena().x, arena().y); face(e, M); pose(e, 'flip', .6); yield* go(e, M.x, M.y, .6, 70);
      pose(e, 'crossed'); say(LINES.grave, true); sound('roar'); yield .9; const B = arena().box;
      for (let i = 0; i < 8; i++) { const p = party()[i % max(1, party().length)] || M, a = [0, PI / 2, PI / 4, -PI / 4, .2, PI / 2 + .3, -PI / 3, PI / 3][i], L = 700; strike({ s: 'line', x: p.x - cos(a) * L / 2, y: p.y - sin(a) * L / 2, x2: p.x + cos(a) * L / 2, y2: p.y + sin(a) * L / 2, half: 11, wu: .85, act: .3, dmg: 34, look: 'snap', st: 20 }, e); flush(); pose(e, i % 2 ? 'hurl' : 'heave', .38); yield .38; }
      yield .7; pose(e, 'gather', .6); const C = [PI / 6, PI * 5 / 6, PI * 1.5].map((a) => ({ x: r1(M.x + cos(a) * 92), y: r1(M.y + sin(a) * 74), r: 19 }));
      for (const c of C) strike({ s: 'circle', x: c.x, y: c.y, r: 30, wu: .6, dmg: 24, push: 220, look: 'cargo' }, e); flush(); yield .6; setCrates(C); warn('grave'); const F = 3.2; strike({ s: 'circle', x: M.x, y: M.y, r: max(B.x1 - B.x0, B.y1 - B.y0), wu: F, act: .14, dmg: 150, st: 120, push: 220, look: 'grave', cover: true, sx: M.x, sy: M.y - 1 }, e); flush(); fx({ f: 'swell', x: r1(M.x), y: r1(M.y), d: F }); yield .7; pose(e, 'lift', .4); yield F - 1; pose(e, 'smite', .6); yield .3; fx({ f: 'quake', x: r1(M.x), y: r1(M.y), s: 'slam', shake: 12 }); yield .2; for (const c of C) fx({ f: 'burst', x: c.x, y: c.y, s: 'wood' }); setCrates([]); yield .6;
      e.b.guard = 0; e.state = 'stagger'; e.t = 0; e.stunFor = 3; pose(e, 'bent', .4); G.floater(e.x, e.y - 100, 'SPENT', '#ffd060', true); sound('open'); e.b.rest = 3;
    },
  };

  // ---------- his mind ----------
  const target = (e) => party().find((q) => q.id === e.b.tg) || party()[0] || { x: e.x + 60, y: e.y, r: 6, id: 0, state: 'move' };
  function choose(e, dt) { const b = e.b, L = party(); b.tgT -= dt; if (!L.length) return null; const cur = L.find((q) => q.id === b.tg); if (cur && b.tgT > 0) return cur; b.tgT = rnd(3.5, 6.5); const w = (q) => 300 / (120 + dist(e, q)) + (q.hp / q.maxHp < .4 ? .7 : 0) + (q.state === 'useItem' ? 1.2 : 0) + (q.id === b.tg ? -.5 : 0) + random() * .7; const best = [...L].sort((a, c) => w(c) - w(a))[0]; b.tg = best.id; e.tg = best.id; return best; }
  function decide(e) {
    const L = party(), p = target(e), d = dist(e, p), healing = p.state === 'useItem', hidden = covered(e.x, e.y, p), close = L.filter((q) => dist(e, q) < 100).length;
    const WANT = { kicks: d < 120 ? 3 : .6, sweep: d < 110 ? 4 : .6, triple: d < 130 ? 3 : .8, drop: d > 80 ? 3 : 1.2, shot: hidden ? .3 : d > 100 ? 3.5 + (healing ? 4 : 0) : 1, reel: d > 140 ? 3.5 : .6, whirl: close > 1 ? 4 : d < 130 ? 2 : .8, volley: hidden ? .2 : d > 90 ? 2.6 + (healing ? 3 : 0) : .8, cargo: 1.6 + (L.length > 1 ? 1 : 0), slide: 1.8, punt: d > 90 ? 2.8 : 1, charge: d > 110 && d < 340 ? 2.5 : .4 };
    const areas = e.b.hist.slice(-2).filter((k) => (MOVES[k] || {}).area).length; let K = Object.keys(WANT).filter((k) => !(e.b.cds[k] > clock) && !(areas > 1 && MOVES[k].area) && k !== e.b.hist[e.b.hist.length - 1]); if (e.hp > e.maxHp * .7) K = K.filter((k) => k !== 'slide' && k !== 'cargo'); if (!K.length) return 'sweep';
    let r = random() * K.reduce((a, k) => a + WANT[k], 0); for (const k of K) { r -= WANT[k]; if (r <= 0) return k; } return K[0];
  }
  const COMBOS = { shot: 'reel', reel: 'triple', drop: 'sweep', sweep: 'kicks', charge: 'sweep', kicks: 'punt', punt: 'reel', slide: 'charge' };
  function cast(e, k) {
    const b = e.b; b.cds[k] = clock + MOVES[k].cd; b.hist.push(k); if (b.hist.length > 6) b.hist.shift(); e.state = 'windup'; e.t = 0; warn(k); b.cast = { k, g: SCRIPT[k](e), w: 0 };
  }
  function castEnd(e) { const b = e.b, k = b.cast.k; b.cast = null; e.state = 'chase'; e.t = 0; b.gapT = rnd(...CFG.gap) * (e.hp < e.maxHp * .4 ? .65 : 1); if (!b.queue.length && COMBOS[k] && random() < (e.hp < e.maxHp * .4 ? .45 : .25)) { b.queue.push(COMBOS[k]); b.gapT = .2; } }
  function think(e, dt) {
    if (!here()) return; if (!e.b) { e.b = newBody(); e.b.guard = 1; } const b = e.b; e.t += dt; e.flash = max(0, e.flash - dt); e.flinch = max(0, (e.flinch || 0) - dt); b.pt += dt; b.rest = max(0, b.rest - dt); e.iceT = 0; e.slowT = max(0, (e.slowT || 0) - dt); e.poiseT = (e.poiseT || 0) + dt; if (e.poiseT > 2.5) e.poise = min(CFG.poise, e.poise + CFG.poiseBack * dt);
    if (e.burnT > 0 && !b.guard) { e.burnT -= dt; b.burn += dt; if (b.burn > .5) { b.burn -= .5; const d = max(1, round((e.burnD || 2) / 4)), n = wound(e, d); credit(e.burnBy, n / e.maxHp, 'dmg', n); G.floater(e.x + 6, e.y - 80, d, '#ff9a3a'); } }
    if (b.cast) { const c = b.cast; c.w -= dt; let n = 0; while (b.cast === c && c.w <= 0 && n++ < 40) { const r = c.g.next(); if (b.cast !== c) break; if (r.done) { if (c.scene) sceneEnd(e); else castEnd(e); break; } c.w += r.value || 0; } flush(); if (b.cast && ENCOUNTER.on && e.hp <= 0) finish(e); return; }
    if (!ENCOUNTER.on) { e.state = 'idle'; if (b.pose !== 'idle' && b.pose !== 'down') pose(e, 'idle'); return; }
    if (e.hp <= 0) return finish(e);
    if (e.state === 'stagger' || e.state === 'parried') { if (e.t >= (e.stunFor || 1)) { e.state = 'chase'; e.t = 0; b.gapT = .4; pose(e, 'idle'); } return; }
    if (!b.last && e.hp <= e.maxHp * CFG.last + 1) { b.queue = []; return cast(e, 'grave'); }
    e.state = 'chase'; const p = choose(e, dt); if (!p) { if (b.pose !== 'idle') pose(e, 'idle'); return; }
    b.gapT -= dt; if (dodge(e)) return; if (p.state === 'useItem' && b.gapT > .15) { b.gapT = .15; talk('heal', .5); }
    if (b.gapT <= 0) { cast(e, b.queue.shift() || decide(e)); return; }
    walk(e, p, dt); if (random() < dt * .02) talk('idle');
  }
  // he comes on, heavy, and circles when he is close enough
  function walk(e, p, dt) {
    const b = e.b, f = atan2(p.y - e.y, p.x - e.x), d = dist(e, p), k = clamp((d - CFG.keep) / 40, -.6, 1); b.side = b.side || 1; if (random() < dt * .35) b.side = -b.side; const s = abs(k) < .5 ? .55 : .15; let vx = cos(f) * k - sin(f) * b.side * s, vy = sin(f) * k + cos(f) * b.side * s; const L = hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; } const x = e.x, y = e.y, sp = CFG.speed * (e.slowT > 0 ? .5 : 1) * (e.hp < e.maxHp * .4 ? 1.3 : 1); G.move(e, vx * sp * dt, vy * sp * dt); face(e, p);
    const went = hypot(e.x - x, e.y - y) / dt; if (went < sp * .2 && L > .3) b.side = -b.side; const want = went > 10 ? 'walk' : 'idle'; if (b.pose !== want) pose(e, want);
  }
  // a blow is coming: now and then he steps out of it
  function dodge(e) { const b = e.b; b.evT -= .016; if (b.evT > 0) return false; const q = party().find((v) => v.state === 'attack' && v.move && v.t < v.move.wu + v.move.act && dist(v, e) < 70); if (!q) return false; b.evT = 4; if (random() < .7) return false; const f = atan2(e.y - q.y, e.x - q.x) + (random() < .5 ? .9 : -.9); b.cast = { k: '', g: hop(e, f), w: 0 }; return true; }
  function* hop(e, f) { pose(e, 'flip', .24); const q = stand(e.x + cos(f) * 70, e.y + sin(f) * 60); yield* go(e, q.x, q.y, .23, 18); pose(e, 'idle'); yield .12; }
  function finish(e) { if (ENCOUNTER.state !== 'running') return; e.hp = 0; ENCOUNTER.set('won', 1); payout(); scene(e, 'end'); }

  // ---------- scenes ----------
  const card = () => { S.card = { at: 0 }; send({ q: 'card' }); };
  const SCENES = {
    // out of the dark passage overhead: he drops into the middle of the hold, axes first
    intro: { len: 9.4, *run(e) {
      const P = arena().boss; face(e, target(e)); camera(e.x, e.y - 30); pose(e, 'jump', .5); sound('chain'); yield .25; for (let i = 1; i <= 10; i++) { e.b.z = 440 * (i / 10) ** 2; yield .034; } e.x = P.x; e.y = P.y; e.b.left = true; pose(e, 'leap'); camera(P.x, P.y - 40); yield .7; sound('chain'); yield .5;
      for (let i = 1; i <= 12; i++) { e.b.z = 420 * (1 - (i / 12) ** 2); yield .034; } e.b.z = 0; pose(e, 'dive', .24); fx({ f: 'quake', x: r1(P.x), y: r1(P.y), s: 'slam', shake: 10 }); yield 1.1;
      pose(e, 'idle'); yield .4; say(LINES.intro[0], true); pose(e, 'cross', .5); yield 2; pose(e, 'raise', .5); yield .6; pose(e, 'crossed'); sound('roar'); card(); yield 1; pose(e, 'whirl'); sound('swing'); yield .3; sound('swing'); yield .3; say(LINES.intro[1], true); pose(e, 'stance', .8); yield 1.6; pose(e, 'ready');
    }, fin(e) { begin(e); } },
    again: { len: 3, *run(e) { const P = arena().boss; e.x = P.x; e.y = P.y; e.b.left = true; camera(P.x, P.y - 30); pose(e, 'stance', .8); say(LINES.again, true); card(); sound('roar'); yield 2.4; }, fin(e) { begin(e); } },
    end: { len: 11.4, *run(e) {
      e.b.z = 0; const p = target(e); face(e, p); pose(e, 'hurt', .5); camera(e.x, e.y - 24); sound('roar'); yield 1.2; pose(e, 'bent', .5); sound('slam'); yield .9; say(LINES.end[0], true); yield 2.8; say(LINES.end[1], true); yield 2; pose(e, 'down'); fx({ f: 'quake', x: r1(e.x), y: r1(e.y), s: 'slam', shake: 6 }); yield 1;
     pose(e, 'vanish', 1.2); fx({ f: 'gone', x: r1(e.x), y: r1(e.y), s: 'swing', d: 1.6 }); yield 1.3; pose(e, 'gone'); yield .9;
    }, fin(e) { pose(e, 'gone'); rest(e); e.alive = false; e.state = 'dead'; e.deadT = 0; finale(); } },
    lost: { len: 4.4, *run(e) { e.b.z = 0; pose(e, 'cross', .5); camera(e.x, e.y - 24); S.card = { at: 0, lost: 1 }; send({ q: 'card', l: 1 }); yield .8; say(LINES.lost, true); pose(e, 'stance', .6); yield 3.4; }, fin(e) { S.hold = 3; ENCOUNTER.reset(); } },
  };
  const rest = (e) => { S.rest = { x: r1(e.x), y: r1(e.y) }; }; // where the axes are left
  function begin(e) { const b = e.b; b.z = 0; b.guard = 0; b.queue = []; b.hist = []; b.gapT = 1.1; e.poise = CFG.poise; e.state = 'chase'; pose(e, 'idle'); }
  function scene(e, name) { const Q = SCENES[name]; halt(e); e.b.guard = 1; e.state = 'idle'; e.b.cast = { k: '', scene: name, g: Q.run(e), w: 0 }; S.cine = { n: name, t: 0, len: Q.len }; send({ q: 'cine', n: name, l: Q.len }); }
  function sceneEnd(e) { const n = e.b.cast.scene; e.b.cast = null; S.strikes = S.strikes.filter((s) => s.hot); clear(); S.cine = null; S.cam = null; send({ q: 'cineend', n }); SCENES[n].fin(e); flush(); }
  function skip() { if (!S.cine || S.cine.t < .5) return; if (!G.host()) { G.tell({ k: 'enf', q: 'skip' }); return; } const e = boss(); if (e && e.b.cast && e.b.cast.scene) { e.b.cast.g.return(); sceneEnd(e); } }

  // ---------- the crew: who did what, flasks, falls ----------
  const newBook = () => ({ run: 1 + floor(random() * 1e9), falls: 0, crew: new Map() }), entry = (id) => { const k = G.key(id); if (!k || !book) return null; let q = book.crew.get(k); if (!q) book.crew.set(k, q = { dmg: 0, parries: 0, score: 0, flask: 0, down: false }); q.name = G.nameOf(id); return q; };
  function credit(id, share, what, n = 1) { if (!G.host() || !ENCOUNTER.on || !(share > 0)) return; const q = entry(id || 0); if (q) { q.score += share; q[what] += n; } }
  function payout() { const L = book ? [...book.crew].map(([key, q]) => ({ key, ...q })).sort((a, b) => b.score - a.score) : [], all = L.reduce((a, q) => a + q.score, 0) || 1; for (const [id] of G.crew()) { const k = G.key(id), l = L.map((q) => [q.name, round(100 * q.score / all), q.parries, q.key === k ? 1 : 0, round(q.dmg)]); if (!id) S.pay = l; else G.whisper(id, { k: 'enf', q: 'pay', l }); } }
  function flasks() { if (S.cine || !ENCOUNTER.on || !book) return; for (const [id] of G.crew()) { const q = entry(id); if (!q || q.flask) continue; q.flask = 1; if (!id) G.flasks(CFG.flasks); else G.whisper(id, { k: 'enf', q: 'flask' }); } }
  const tellFalls = (id, who = '') => { const m = { k: 'enf', q: 'falls', run: book ? book.run : 0, n: S.falls, w: who }; if (id == null) G.tell(m); else G.whisper(id, m); };
  function fell() { if (!on()) return; if (G.host()) count(0, book && book.run); else G.tell({ k: 'enf', q: 'dead', run: S.run }); }
  function count(id, run) { if (!book || run !== book.run || !ENCOUNTER.on) return; const q = entry(id); if (!q || q.down) return; q.down = true; S.falls = ++book.falls; fallen(q.name); tellFalls(null, q.name); if (book.falls >= CFG.falls) lose(); }
  function fallen(who) { if (who) G.toast(`${who} has fallen. Crew deaths: ${S.falls} of ${CFG.falls}.`); }
  function lose() { const e = boss(); ENCOUNTER.set('lost', 1); if (!e) { ENCOUNTER.reset(); return; } if (e.b.cast && e.b.cast.g) e.b.cast.g.return(); scene(e, 'lost'); flush(); }

  // ---------- begin and end ----------
  // the story says the time has come (story-fights.js); he begins when somebody walks up
  const call = () => { S.want = 2; };
  function start() {
    const e = boss(); if (!e || !G.host() || ENCOUNTER.state === 'running' || S.cine) return false; const met = G.flag('q1-enforcer-met'); book = newBook(); S.falls = 0; ENCOUNTER.start(); S.run = book.run; tellFalls();
    e.b = newBody(); e.maxHp = e.hp = round(hpFor() * G.scale()); e.poise = CFG.poise; scene(e, met ? 'again' : 'intro'); G.setFlag('q1-enforcer-met'); return true;
  }
  function reset() { S.strikes.length = S.fx.length = 0; S.crates = []; out.length = 0; S.cine = S.cam = S.warn = S.say = S.card = null; S.shown = 1; beatAt = 0; }
  function onState(now, was) { if (!here()) return; if (now === 'running' && was !== 'running') { reset(); S.rest = null; S.result = null; S.pay = null; S.falls = 0; S.run = G.host() && book ? book.run : S.run; G.pull(); } if (now === 'idle') { reset(); if (was === 'lost') G.back(); if (G.host()) for (const e of G.enemies().filter((q) => q.def.mind === 'ENFORCER')) G.remove(e); } }
  function finale() { S.result = { at: 0, crew: S.pay || [] }; S.pay = null; sound('won'); }
  function clearAway() { S.cine = S.cam = null; for (const e of G.enemies().filter((q) => q.def.mind === 'ENFORCER')) G.remove(e); }
  function leave() { reset(); S.result = S.pay = null; S.falls = 0; S.want = 0; book = null; }
  let wasHere = false;
  function tick(dt) {
    if (!here()) { if (wasHere) leave(); wasHere = false; return; } wasHere = true; clock += dt; S.want = max(0, S.want - dt); S.hold = max(0, S.hold - dt);
    if (G.host() && book) { for (const q of G.party()) if (q.state !== 'dead') { const w = book.crew.get(G.key(q.id)); if (w && w.down && (w.up = (w.up || 0) + dt) > .5) { w.down = false; w.up = 0; } } flasks(); }
    if (G.host() && ENCOUNTER.state === 'idle' && S.want && !S.hold) { const X = arena().trigger; if (G.party().some((q) => q.state !== 'dead' && hypot(q.x - X.x, q.y - X.y) < X.r)) start(); }
    if (S.cine) { S.cine.t += dt; if (!G.host() && S.cine.t > S.cine.len + 4) { S.cine = null; S.cam = null; } } stepStrikes(dt); flush(); music();
    for (const q of S.fx) q.t += dt; S.fx = S.fx.filter((q) => q.t < (q.d || 1.1)); for (const k of ['warn', 'say', 'card', 'result']) if (S[k]) { S[k].at += dt; if (S[k].at > { warn: S[k].big ? 2.8 : 1.8, say: S[k].dur, card: S[k].lost ? 4 : 3.2, result: 9 }[k]) S[k] = null; }
    const e = boss(); if (e) S.shown += (e.hp / e.maxHp - S.shown) * min(1, dt * 5);
  }

  // ---------- online ----------
  const POSES = [...Object.keys(ENFORCER_FRAMES.anims), 'vanish', 'gone'];
  const pack = (e) => { const b = e.b || newBody(); return [max(0, POSES.indexOf(b.pose)), (b.left ? 1 : 0) | (b.guard ? 2 : 0), round(b.z), round(b.pd * 100), round(b.pt * 100)]; };
  const num = (v, a, b, d = 0) => (Number.isFinite(+v) ? clamp(+v, a, b) : d);
  function unpack(e, L) { if (!Array.isArray(L)) return; const b = e.b || (e.b = newBody()), p = POSES[num(L[0], 0, POSES.length - 1) | 0], at = num(L[4], 0, 1e6) / 100; if (p !== b.pose || abs(at - b.pt) > .3) { b.pose = p; b.pt = at; } b.pd = num(L[3], 0, 900) / 100; const f = num(L[1], 0, 3) | 0; b.left = !!(f & 1); b.guard = f & 2 ? 1 : 0; b.z = num(L[2], 0, 500); }
  function follow(e, dt) { if (e.b) e.b.pt += dt; }
  const LOOKS = Object.keys(LAND);
  function cleanStrike(q) { if (!q || typeof q !== 'object' || !['line', 'circle', 'arc', 'ring'].includes(q.s)) return null; const o = { t: 0, i: q.i | 0, own: q.own | 0, s: q.s, look: LOOKS.includes(q.look) ? q.look : 'sweep', parry: !!q.parry, cover: !!q.cover }; for (const k of ['x', 'y', 'x2', 'y2', 'sx', 'sy']) o[k] = num(q[k], -900, 4000); for (const [k, a, b] of [['half', 1, 80], ['ring', 0, 80], ['r', 1, 1200], ['f', -10, 10], ['h', 0, 4], ['wu', .02, 6], ['act', .02, 3], ['dmg', 0, 2000], ['st', 0, 200], ['push', 0, 600]]) if (q[k] != null) o[k] = num(q[k], a, b); return o; }
  // messages from the host; `skip` and `dead` are the only ones a guest can send
  function message(m, from) {
    if (!here()) return; if (G.host()) { if (m.q === 'dead') count(from, m.run); if (m.q === 'skip') skip(); return; }
    if (m.q === 'st' && Array.isArray(m.l)) for (const q of m.l.slice(0, 12)) { const s = cleanStrike(q); if (s && S.strikes.length < 120) S.strikes.push(s); }
    if (m.q === 'stop') S.strikes = S.strikes.filter((s) => s.hot); if (m.q === 'say') line(String(m.t || '').slice(0, 120)); if (m.q === 'warn' && MOVES[m.m]) { const v = MOVES[m.m]; S.warn = { k: m.m, name: v.name, t: v.warn, at: 0, big: m.m === 'grave' }; sound(m.m === 'grave' ? 'roar' : 'chain'); }
    if (m.q === 'open') sound('open');
    if (m.q === 'crates' && Array.isArray(m.l)) S.crates = m.l.slice(0, 6).map((c) => ({ x: num(c[0], 0, 4000), y: num(c[1], 0, 4000), r: 19 }));
    if (m.q === 'fx' && m.o && typeof m.o === 'object') { const o = { f: String(m.o.f).slice(0, 8), s: m.o.s ? String(m.o.s).slice(0, 8) : null }; for (const k of ['x', 'y', 'd', 'shake']) if (m.o[k] != null) o[k] = num(m.o[k], -500, 4000); addFx(o); }
    if (m.q === 'cam') S.cam = m.x == null ? null : { x: num(m.x, 0, 4000), y: num(m.y, -200, 4000), z: num(m.z, .5, 2, 1) }; if (m.q === 'cine' && SCENES[m.n]) S.cine = { n: m.n, t: 0, len: num(m.l, 1, 30) }; if (m.q === 'cineend') { S.cine = null; S.cam = null; S.strikes = S.strikes.filter((s) => s.hot); if (m.n === 'end') { const q = G.enemies().find((o) => o.kind === 'q1_boss'); if (q) rest(q); finale(); } } if (m.q === 'card') S.card = { at: 0, lost: m.l ? 1 : 0 }; if (m.q === 'falls') { S.run = num(m.run, 0, 2e9); S.falls = num(m.n, 0, 9) | 0; if (m.w) fallen(String(m.w).slice(0, 24)); }
    if (m.q === 'flask') G.flasks(CFG.flasks); if (m.q === 'pay' && Array.isArray(m.l)) S.pay = m.l.slice(0, 8).map((q) => [String(q[0]).slice(0, 24), num(q[1], 0, 100), num(q[2], 0, 999), q[3] ? 1 : 0, num(q[4], 0, 1e7)]);
  }
  function welcome(id) { if (ENCOUNTER.on) { tellFalls(id); if (S.cine) G.whisper(id, { k: 'enf', q: 'cine', n: S.cine.n, l: S.cine.len - S.cine.t }); } }

  return { init(g) { G = g; }, S, CFG, MOVES, think, hit, soften, parried, movable, hold, moved, follow, pack, unpack, message, onState, clearAway, tick, start, skip, fell, welcome, call, boss, party, hpFor, reachOf, SCRIPT, cast, halt,
    get here() { return here(); }, get running() { return on(); }, get frozen() { return here() && !!S.cine; }, respawnTime: () => (G.party().some((q) => q.state !== 'dead') ? CFG.respawn : CFG.respawnAlone) };
})();
