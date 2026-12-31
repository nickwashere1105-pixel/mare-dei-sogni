// Hakuba: the boss on the Rehearsal Floor. One health bar, built the way the other boss fights are (enforcer.js), with moves of his own: cuts and footwork, nothing falls from anywhere.
// He is not killed: at the end he drops to one knee and the sword falls. How it looks is in hakuba-view.js.
//
// Who decides: the machine that runs the enemies. It runs his mind and the SCRIPT of each move, and sends out STRIKES: a shape on the floor, how long it warns, when it lands.
// Everybody sees the same warning for the same time and checks their own hits. A script is a generator: `yield 0.4` = wait 0.4 seconds.
'use strict';
window.HAKUBA = (() => {
  const { sin, cos, atan2, hypot, min, max, abs, round, floor, PI, random } = Math, rnd = (a, b) => a + random() * (b - a), pick = (L) => L[floor(random() * L.length)], clamp = (v, a, b) => max(a, min(b, v)), r1 = (v) => round(v * 10) / 10;
  const CFG = { hp: 4400, hpLevel: .035, dmgLevel: .011, levels: 45, poise: 110, poiseBack: 12, rest: 6, stun: 2, parried: 1.7, grace: .45, speed: 58, keep: 80, falls: 3, flasks: 2, parry: .012, low: .35, mid: .7 };
  // warn = the words on the screen · stop = breaking his posture stops it halfway
  const MOVES = {
    first: { name: 'First Cut', cd: 3, warn: 'He drops his shoulder: step aside', stop: 1 },
    crossing: { name: 'Crossing Lines', cd: 7, warn: 'Two diagonals: wait for the second' },
    silent: { name: 'Silent Step', cd: 6, warn: 'Watch where the air moves' },
    threefold: { name: 'Threefold Cut', cd: 6, warn: 'Three cuts: punish the third', stop: 1 },
    curtain: { name: 'Curtain Call', cd: 13, warn: 'Stand in the empty lane' },
    reflected: { name: 'Reflected Approach', cd: 9, warn: 'The pale one is only a reflection' },
    desperate: { name: 'Desperate Finish', cd: 11, warn: 'Dash, then one heavy cut' },
  };
  let G = null;
  const S = { strikes: [], fx: [], cine: null, cam: null, warn: null, card: null, result: null, shown: 1, falls: 0, run: 0, hold: 0, want: 0, beaten: false };
  let seq = 0, clock = 0, out = [], book = null;

  const base = COMBAT.ENEMIES.brute;
  COMBAT.ENEMIES.q2_hakuba = { ...base, name: 'Hakuba', figure: true, boss: true, mind: 'HAKUBA', bounty: 0, loot: { coins: [0, 0] }, hp: CFG.hp, poise: CFG.poise, detect: 1e5, speed: CFG.speed, r: 10, mass: 6, noHeavy: true, arc: 140, reach: 80, attackRange: 56, scale: 1 };

  const arena = () => { const a = ENCOUNTER.arena(); return a && a.hakuba ? a : null; }, here = () => !!G && !!arena(), on = () => here() && ENCOUNTER.on;
  const boss = () => (G ? G.enemies().find((e) => e.kind === 'q2_hakuba' && e.alive) || null : null);
  const inBox = (q, m = 0) => { const B = arena().box; return q.x > B.x0 - m && q.x < B.x1 + m && q.y > B.y0 - m && q.y < B.y1 + m; }, party = () => G.party().filter((q) => q.state !== 'dead' && inBox(q, 20)), dist = (a, b) => hypot(a.x - b.x, a.y - b.y);
  const send = (m) => G.tell({ k: 'hak', ...m });
  const levels = () => { const L = G.party().map((q) => q.lv || 1); return clamp(L.reduce((a, v) => a + v, 0) / max(1, L.length), 1, CFG.levels) - 1; }, hpFor = () => CFG.hp * (1 + CFG.hpLevel * levels()), dmgFor = () => 1 + CFG.dmgLevel * levels();
  const newBody = () => ({ pose: 'idle', pt: 0, pd: 0, left: true, guard: 0, cast: null, queue: [], cds: {}, hist: [], rest: 0, gapT: 1.2, tg: 0, tgT: 0 });
  // never pushed into a corner: every place he picks keeps a margin from the walls
  function stand(x, y) { const B = arena().box; const s = G.settle(clamp(x, B.x0 + 44, B.x1 - 44), clamp(y, B.y0 + 36, B.y1 - 30), 10); return s && inBox(s) ? s : { x: arena().boss.x, y: arena().boss.y }; }

  // ---------- sounds: steel, breath and the three knocks ----------
  const SND = {
    knock: () => { for (const t of [0, .16, .32]) { G.tone(196, .09, 'square', .05, -90, t); G.noise(.04, .04, 1800, t); } },
    tell: () => { G.tone(1400, .12, 'sine', .04, 500); G.noise(.1, .03, 5200); },
    swing: () => { G.noise(.18, .1, 3200); G.tone(520, .14, 'sawtooth', .035, -320); },
    dash: () => { G.noise(.3, .11, 1700); G.tone(260, .22, 'sawtooth', .04, 240); },
    heavy: () => { G.noise(.45, .16, 260); G.tone(64, .5, 'sine', .14, -26); G.noise(.14, .08, 4000); },
    open: () => { G.tone(640, .3, 'triangle', .06, -300); G.tone(880, .2, 'triangle', .045, -200, .08); },
    fall: () => { G.tone(1900, .5, 'triangle', .05, -900); G.noise(.12, .07, 3000, .42); G.tone(1100, .3, 'sine', .04, -100, .5); },
    won: () => { [392, 330, 294, 262].forEach((f, i) => G.tone(f, .6, 'triangle', .05, 0, i * .28)); },
  };
  const sound = (n) => { if (SND[n]) SND[n](); };
  function fx(o) { addFx(o); send({ q: 'fx', o }); } const addFx = (o) => { S.fx.push({ ...o, t: 0 }); if (S.fx.length > 60) S.fx.shift(); if (o.s) sound(o.s); if (o.shake) G.shake(o.shake); };
  function warn(k) { const m = MOVES[k]; S.warn = { k, name: m.name, t: m.warn, at: 0 }; send({ q: 'warn', m: k }); sound('tell'); }
  const camera = (x, y) => { S.cam = x == null ? null : { x, y }; send({ q: 'cam', x: x == null ? null : round(x), y: round(y || 0) }); };

  // ---------- music: a waltz that is slightly too fast, over the knocks ----------
  let beat = 0, beatAt = 0;
  function music() {
    if (!on() || (S.cine && S.cine.n !== 'intro')) return; const e = boss(), hot = e && e.hp < e.maxHp * CFG.low, step = hot ? .2 : .25; if (clock < beatAt) return; beatAt = max(beatAt + step, clock); const i = beat++ % 24;
    const bass = [73, 0, 0, 73, 0, 0, 69, 0, 0, 69, 0, 0, 65, 0, 0, 65, 0, 0, 62, 0, 0, 69, 0, 0][i]; if (bass) G.tone(bass, step * 2, 'triangle', .07, 0);
    if (i % 3 === 1 || i % 3 === 2) G.tone(i < 12 ? 220 : 208, .07, 'square', .012, 0);
    const tune = [587, 0, 698, 880, 0, 831, 698, 0, 659, 587, 0, 0, 523, 0, 587, 698, 0, 659, 587, 0, 554, 587, 0, 0][i]; if (tune && (hot || (beat / 24 | 0) % 2)) G.tone(tune, step * 1.4, 'triangle', .022, 0);
    if (i === 0 && !hot) sound('knock');
  }

  // ---------- strikes ----------
  // { s: 'line' | 'circle' | 'arc', x, y, x2, y2, half | r | f, h · wu, act, dmg, st, push, parry, look, sx, sy }
  function strike(o, own) { const s = { i: ++seq, own: own.id, sx: own.x, sy: own.y, act: .1, st: 26, wu: .7, ...o, dmg: round((o.dmg || 0) * dmgFor()) }; for (const k of ['x', 'y', 'x2', 'y2', 'sx', 'sy']) if (s[k] != null) s[k] = r1(s[k]); S.strikes.push({ ...s, t: 0 }); out.push(s); return s; }
  function flush() { while (out.length) send({ q: 'st', l: out.splice(0, 12) }); }
  function clear() { S.strikes = S.strikes.filter((s) => s.t >= s.wu); out = []; send({ q: 'stop' }); }
  function touches(s, p) {
    const r = p.r * .8;
    if (s.s === 'circle') return hypot(p.x - s.x, p.y - s.y) < s.r + r;
    if (s.s === 'arc') { const a = atan2(p.y - s.y, p.x - s.x) - s.f, d = hypot(p.x - s.x, p.y - s.y); return d < s.r + r && (d < 12 || abs(atan2(sin(a), cos(a))) < s.h + .06); }
    const dx = s.x2 - s.x, dy = s.y2 - s.y, L = dx * dx + dy * dy || 1, k = clamp(((p.x - s.x) * dx + (p.y - s.y) * dy) / L, 0, 1); return hypot(p.x - s.x - dx * k, p.y - s.y - dy * k) < s.half + r;
  }
  function stepStrikes(dt) {
    for (const s of S.strikes) { s.t += dt; if (!s.hot && s.t >= s.wu) { s.hot = 1; sound(s.look === 'heavy' ? 'heavy' : s.look === 'arc' ? 'swing' : 'dash'); G.shake(s.look === 'heavy' ? 7 : 2); } if (s.hot && !s.done && s.t < s.wu + s.act && !S.cine && touches(s, G.player)) { s.done = 1; hitMe(s); } } S.strikes = S.strikes.filter((s) => s.t < s.wu + s.act + .35);
  }
  function hitMe(s) {
    const p = G.player; if (p.state === 'dead') return;
    const e = { id: s.own, x: s.sx, y: s.sy, r: 0, def: null, state: 'attack', atk: { name: s.parry ? 'swing' : 'light' } }, pt = p.parryT; if (!s.parry) p.parryT = 0; const res = G.hit(e, s.dmg, s.st); if (!s.parry) p.parryT = pt;
    if (res === 'parry') { S.fx.push({ f: 'parry', x: (p.x + s.sx) / 2, y: p.y - 24, t: 0 }); const o = G.enemies().find((q) => q.id === s.own); if (o && G.host()) parried(o); return; } if (res !== 'hit' && res !== 'block') return;
    if (p.state !== 'dead' && res === 'hit') p.invuln = max(p.invuln, CFG.grace);
    if (s.push && p.state !== 'dead') { const f = s.s === 'line' ? atan2(s.y2 - s.y, s.x2 - s.x) : atan2(p.y - s.y, p.x - s.x), k = res === 'block' ? .4 : 1; p.vx = cos(f) * s.push * k; p.vy = sin(f) * s.push * k; }
  }

  // ---------- his body ----------
  // poses are the movements of Nick's sheet (quest2-frames.js). d = seconds to play it once through, 0 = round and round
  const pose = (e, n, d = 0) => { e.b.pose = n; e.b.pt = 0; e.b.pd = d; }, face = (e, p) => { e.face = atan2(p.y - e.y, p.x - e.x); if (abs(p.x - e.x) > 4) e.b.left = p.x < e.x; };
  function halt(e) { e.b.cast = null; clear(); flush(); }
  function stagger(e, t, name) { halt(e); e.state = name; e.t = 0; e.stunFor = t; e.poise = CFG.poise; e.b.rest = CFG.rest; e.b.queue = []; pose(e, 'hurt', .4); G.floater(e.x, e.y - 66, name === 'parried' ? 'PARRIED' : 'STAGGER', '#ffd060', true); send({ q: 'open' }); sound('open'); }
  const movable = (e) => !!e.b && ENCOUNTER.on && !S.cine && !e.b.guard, hold = (e) => { halt(e); pose(e, 'hurt', .3); }, moved = (e) => { e.b.gapT = COMBAT.SHAMBLES.bossStun; e.b.queue = []; e.vx = e.vy = 0; pose(e, 'hurt', .3); };
  function parried(e, by = 0) { if (!e.b || e.b.guard || e.state === 'parried' || e.state === 'stagger' || !ENCOUNTER.on) return; credit(by, CFG.parry); stagger(e, CFG.parried, 'parried'); }
  const soften = (t, m, dmg, stag) => (!on() || (t.b && t.b.guard) ? null : [dmg, stag]);
  function hit(e, dmg, stag, kb, ang, by, st) {
    const b = e.b; if (!b || b.guard || !ENCOUNTER.on) return; const was = e.hp; e.hp = max(0, e.hp - dmg); credit(by, (was - e.hp) / e.maxHp); if (by !== b.tg && random() < .3 && !b.cast) { b.tg = by; b.tgT = 3; }
    if (st) { if (st.burn) { e.burnT = max(e.burnT || 0, st.time || 2); e.burnD = st.burn; e.burnBy = by; } if (st.stun) stag += st.stun * 45; if (st.slow) e.slowT = min(1, st.time || 1); }
    if (stag > 0 && !['stagger', 'parried'].includes(e.state)) { e.poise = max(0, e.poise - stag * (b.rest > 0 ? .33 : 1)); e.poiseT = 0; const k = b.cast && b.cast.k; if (e.poise <= 0) { if (!k || (MOVES[k] || {}).stop) stagger(e, CFG.stun, 'stagger'); else e.poise = 1; } }
  }

  // ---------- moves ----------
  // he moves himself from here to there in t seconds
  function* go(e, x, y, t) { const x0 = e.x, y0 = e.y, n = max(2, round(t / .034)); for (let i = 1; i <= n; i++) { const k = i / n; e.x = x0 + (x - x0) * k; e.y = y0 + (y - y0) * k; e.safe = null; yield t / n; } }
  // walk to within d of p before a swing
  function* near(e, d) { pose(e, 'walk'); for (let i = 0; i < 36; i++) { const p = target(e); face(e, p); if (dist(e, p) <= d) return; const f = atan2(p.y - e.y, p.x - e.x); G.move(e, cos(f) * 190 * .04, sin(f) * 190 * .04); yield .04; } }
  // a straight dash along a lane: first the lane and the lowered shoulder, then he goes
  function* rush(e, end, o) {
    const W = o.wu; face(e, end); pose(e, o.ready || 'ready', W * .6);
    strike({ s: 'line', x: e.x, y: e.y, x2: end.x, y2: end.y, half: o.half || 15, wu: W, act: o.act || .22, dmg: o.dmg, st: o.st || 40, push: o.push || 220, look: 'dash', parry: true }, e); flush(); yield W; pose(e, o.blow || 'dash', o.act || .22); yield* go(e, end.x, end.y, o.act || .22);
  }
  const beyond = (e, p, past_) => { const f = atan2(p.y - e.y, p.x - e.x); return stand(p.x + cos(f) * past_, p.y + sin(f) * past_); };
  function* cut(e, p, o) {
    const W = o.wu, f = atan2(p.y - e.y, p.x - e.x); face(e, p); pose(e, o.ready || 'ready', W);
    strike({ s: 'arc', x: e.x, y: e.y, r: o.r || 74, f, h: (o.deg || 150) * PI / 360, wu: W, act: .12, dmg: o.dmg, st: o.st || 26, push: o.push || 90, look: 'arc', parry: true }, e); flush(); yield W; pose(e, o.blow || 'slash', .28); yield .28;
  }
  const SCRIPT = {
    *first(e) { const p = target(e); yield* rush(e, beyond(e, p, 62), { wu: .78, dmg: 36 }); pose(e, 'lunge', .3); yield .3; const q = target(e); if (dist(e, q) > 70) { pose(e, 'kneel'); e.state = 'recover'; yield .95; } else { pose(e, 'idle'); yield .7; } },
    *crossing(e) {
      // two diagonals through where you stand, one after the other, with time between them
      for (let i = 0; i < 2; i++) { const p = target(e), a = (i ? 3 : 1) * PI / 4 + (p.x < e.x ? PI / 2 : 0), from = stand(p.x - cos(a) * 110, p.y - sin(a) * 80), to = stand(p.x + cos(a) * 110, p.y + sin(a) * 80);
        pose(e, 'dashwind', .3); yield* go(e, from.x, from.y, .3); yield* rush(e, to, { wu: .72, dmg: 30, ready: 'dashwind', blow: 'cross', act: .24 }); yield .22; }
      pose(e, 'idle'); yield .8;
    },
    // a flank, never out of nowhere: the air shimmers where he will be, he crosses the floor to it, and only then cuts
    *silent(e) {
      const p = target(e), f = atan2(p.y - e.y, p.x - e.x), side = random() < .5 ? 1.7 : -1.7, q = stand(p.x + cos(f + side) * 58, p.y + sin(f + side) * 48);
      pose(e, 'step', .5); fx({ f: 'cue', x: r1(q.x), y: r1(q.y), s: 'tell', d: .8 }); yield .55; pose(e, 'dash', .2); fx({ f: 'ghost', x: r1(e.x), y: r1(e.y), left: e.b.left ? 1 : 0, d: .35 }); yield* go(e, q.x, q.y, .2); yield .06; yield* cut(e, target(e), { wu: .55, dmg: 32, r: 70, deg: 130 }); pose(e, 'idle'); yield .7;
    },
    *threefold(e) {
      yield* near(e, 66);
      for (let i = 0; i < 3; i++) { const p = target(e); if (i && dist(e, p) > 52) { const f = atan2(p.y - e.y, p.x - e.x); G.move(e, cos(f) * 24, sin(f) * 24); }
        yield* cut(e, p, i < 2 ? { wu: i ? .4 : .62, dmg: 22, st: 20 } : { wu: .78, dmg: 40, r: 88, deg: 180, st: 55, push: 220, ready: 'raise', blow: 'smite' }); }
      pose(e, 'kneel'); e.state = 'recover'; yield 1.25;
    },
    // rapid passes down marked lanes. One lane is always empty, and it moves by no more than one
    *curtain(e) {
      const B = arena().box, n = 5, h = (B.y1 - B.y0) / n; let gap = floor(rnd(1, n - 1)), left = e.x > (B.x0 + B.x1) / 2;
      pose(e, 'raise', .6); sound('knock'); yield .7;
      for (let w = 0; w < 3; w++) {
        const lanes = []; for (let i = 0; i < n; i++) if (i !== gap) lanes.push(B.y0 + h * (i + .5));
        lanes.forEach((y, i) => strike({ s: 'line', x: left ? B.x1 : B.x0, y, x2: left ? B.x0 : B.x1, y2: y, half: h / 2 - 8, wu: 1.05 + i * .07, act: .24, dmg: 30, st: 36, push: 120, look: 'dash' }, e)); flush();
        const y = pick(lanes), a = stand(left ? B.x1 : B.x0, y), b = stand(left ? B.x0 : B.x1, y); pose(e, 'dashwind', .5); yield* go(e, a.x, a.y, .5); face(e, b); yield .58; pose(e, 'call'); yield* go(e, b.x, b.y, .3); yield .35; left = !left; gap = clamp(gap + (random() < .5 ? -1 : 1), 0, n - 1);
      }
      pose(e, 'kneel'); e.state = 'recover'; yield 1.3;
    },
    // the mirrors show him coming from one side, pale and slow to move; the real one comes from the other, bright
    *reflected(e) {
      const p = target(e), side = random() < .5 ? -1 : 1, fake = stand(p.x + side * 120, p.y - 8), real = stand(p.x - side * 120, p.y + 8);
      pose(e, 'step', .4); yield* go(e, real.x, real.y, .35); face(e, p); fx({ f: 'mirage', x: r1(fake.x), y: r1(fake.y), left: side > 0 ? 1 : 0, d: 1.15, s: 'tell' }); yield .25;
      const q = target(e); yield* rush(e, beyond(e, q, 56), { wu: .92, dmg: 36, half: 16 }); pose(e, 'idle'); yield .85;
    },
    // low on health: everything into one dash and one heavy cut, told long before, and open for a long while after
    *desperate(e) {
      pose(e, 'raise', .9); fx({ f: 'gather', x: r1(e.x), y: r1(e.y), d: 1, s: 'knock' }); yield .7; const p = target(e), end = beyond(e, p, -26); yield* rush(e, end, { wu: .8, dmg: 30, st: 40, push: 80 });
      const q = target(e), f = atan2(q.y - e.y, q.x - e.x); face(e, q); pose(e, 'raise', .6);
      strike({ s: 'arc', x: e.x, y: e.y, r: 104, f, h: 1.25, wu: .82, act: .14, dmg: 52, st: 80, push: 280, look: 'heavy', parry: true }, e); flush(); yield .82; pose(e, 'smite', .35); yield .4; pose(e, 'kneel'); e.state = 'recover'; G.floater(e.x, e.y - 66, 'OPEN', '#ffd060', true); e.b.rest = 0; yield 2.1;
    },
  };

  // ---------- his mind ----------
  const target = (e) => party().find((q) => q.id === e.b.tg) || party()[0] || { x: e.x + 60, y: e.y, r: 6, id: 0, state: 'move' };
  function choose(e, dt) { const b = e.b, L = party(); b.tgT -= dt; if (!L.length) return null; const cur = L.find((q) => q.id === b.tg); if (cur && b.tgT > 0) return cur; b.tgT = rnd(3.5, 6); const w = (q) => 300 / (120 + dist(e, q)) + (q.state === 'useItem' ? 1 : 0) + (q.id === b.tg ? -.5 : 0) + random() * .7; const best = [...L].sort((a, c) => w(c) - w(a))[0]; b.tg = best.id; e.tg = best.id; return best; }
  const phase = (e) => (e.hp > e.maxHp * CFG.mid ? 1 : e.hp > e.maxHp * CFG.low ? 2 : 3);
  // what he may do: first the moves that teach his tells, then two of them together, then the two big ones more often
  function decide(e) {
    const d = dist(e, target(e)), k = phase(e);
    const WANT = k === 1 ? { first: d > 70 ? 4 : 2, threefold: d < 110 ? 4 : 1, silent: 2 }
      : k === 2 ? { first: 2, crossing: 3, silent: 3, threefold: d < 130 ? 3 : 1, reflected: 2 }
        : { first: 1.5, crossing: 2, silent: 2, threefold: 2, reflected: 2, curtain: 4, desperate: 4 };
    const K = Object.keys(WANT).filter((m) => !(e.b.cds[m] > clock) && m !== e.b.hist[e.b.hist.length - 1]); if (!K.length) return 'first';
    let r = random() * K.reduce((a, m) => a + WANT[m], 0); for (const m of K) { r -= WANT[m]; if (r <= 0) return m; } return K[0];
  }
  const COMBOS = { first: 'threefold', silent: 'first', crossing: 'silent', reflected: 'threefold' };
  function cast(e, k) { const b = e.b; b.cds[k] = clock + MOVES[k].cd; b.hist.push(k); if (b.hist.length > 6) b.hist.shift(); e.state = 'windup'; e.t = 0; warn(k); b.cast = { k, g: SCRIPT[k](e), w: 0 }; }
  function castEnd(e) { const b = e.b, k = b.cast.k; b.cast = null; e.state = 'chase'; e.t = 0; b.gapT = phase(e) === 3 ? rnd(.45, .8) : rnd(.75, 1.25); if (!b.queue.length && phase(e) > 1 && COMBOS[k] && random() < .4) { b.queue.push(COMBOS[k]); b.gapT = .35; } }
  function think(e, dt) {
    if (!here()) return; if (!e.b) { e.b = newBody(); e.b.guard = 1; } const b = e.b; e.t += dt; e.flash = max(0, e.flash - dt); e.flinch = max(0, (e.flinch || 0) - dt); b.pt += dt; b.rest = max(0, b.rest - dt); e.iceT = 0; e.slowT = max(0, (e.slowT || 0) - dt); e.poiseT = (e.poiseT || 0) + dt; if (e.poiseT > 2.5) e.poise = min(CFG.poise, e.poise + CFG.poiseBack * dt);
    if (e.burnT > 0 && !b.guard) { e.burnT -= dt; b.burn = (b.burn || 0) + dt; if (b.burn > .5) { b.burn -= .5; const d = max(1, round((e.burnD || 2) / 4)); e.hp = max(0, e.hp - d); credit(e.burnBy, d / e.maxHp); G.floater(e.x + 6, e.y - 54, d, '#ff9a3a'); } }
    if (b.cast) { const c = b.cast; c.w -= dt; let n = 0; while (b.cast === c && c.w <= 0 && n++ < 40) { const r = c.g.next(); if (b.cast !== c) break; if (r.done) { if (c.scene) sceneEnd(e); else castEnd(e); break; } c.w += r.value || 0; } flush(); if (b.cast && !b.cast.scene && ENCOUNTER.on && e.hp <= 0) finish(e); return; }
    if (!ENCOUNTER.on) { e.state = 'idle'; return; }
    if (e.hp <= 0) return finish(e);
    if (e.state === 'stagger' || e.state === 'parried') { if (e.t >= (e.stunFor || 1)) { e.state = 'chase'; e.t = 0; b.gapT = .4; pose(e, 'idle'); } return; }
    e.state = 'chase'; const p = choose(e, dt); if (!p) { if (b.pose !== 'idle') pose(e, 'idle'); return; }
    b.gapT -= dt; if (p.state === 'useItem' && b.gapT > .25) b.gapT = .25;
    if (b.gapT <= 0) { cast(e, b.queue.shift() || decide(e)); return; }
    walk(e, p, dt);
  }
  // he circles, light on his feet
  function walk(e, p, dt) {
    const b = e.b, f = atan2(p.y - e.y, p.x - e.x), d = dist(e, p), k = clamp((d - CFG.keep) / 40, -.6, 1); b.side = b.side || 1; if (random() < dt * .4) b.side = -b.side; const s = abs(k) < .5 ? .7 : .2; let vx = cos(f) * k - sin(f) * b.side * s, vy = sin(f) * k + cos(f) * b.side * s; const L = hypot(vx, vy); if (L > 1) { vx /= L; vy /= L; }
    const x = e.x, y = e.y, sp = CFG.speed * (e.slowT > 0 ? .5 : 1) * (phase(e) === 3 ? 1.25 : 1); G.move(e, vx * sp * dt, vy * sp * dt); face(e, p);
    const went = hypot(e.x - x, e.y - y) / dt; if (went < sp * .2 && L > .3) b.side = -b.side; const want = went > 10 ? 'walk' : 'idle'; if (b.pose !== want) pose(e, want);
  }
  function finish(e) { if (ENCOUNTER.state !== 'running') return; e.hp = 0; S.beaten = true; ENCOUNTER.set('won', 1); scene(e, 'end'); }

  // ---------- scenes ----------
  const card = () => { S.card = { at: 0 }; send({ q: 'card' }); };
  const SCENES = {
    // three knocks, and Cavendish's head drops. When it comes up it is not him
    intro: { len: 5.2, *run(e) { const P = arena().boss; e.x = P.x; e.y = P.y; e.b.left = false; camera(P.x, P.y - 20); pose(e, 'kneel'); yield .5; sound('knock'); yield 1.1; sound('knock'); yield .9; pose(e, 'ready', .6); yield .8; pose(e, 'raise', .5); sound('swing'); card(); yield 1.3; pose(e, 'idle'); yield .6; }, fin(e) { begin(e); } },
    again: { len: 2.2, *run(e) { const P = arena().boss; e.x = P.x; e.y = P.y; camera(P.x, P.y - 20); pose(e, 'ready', .5); sound('knock'); card(); yield 1.7; pose(e, 'idle'); yield .4; }, fin(e) { begin(e); } },
    // he drops to one knee. The sword falls. The knocks stop
    end: { len: 4.6, *run(e) { const P = arena().boss; camera(e.x, e.y - 16); pose(e, 'hurt', .4); yield .7; pose(e, 'step', .5); yield* go(e, P.x, P.y, .7); e.b.left = false; pose(e, 'kneel', .6); yield .8; fx({ f: 'sword', x: r1(e.x + 20), y: r1(e.y), s: 'fall', d: 2.6 }); yield 2.3; }, fin(e) { e.alive = false; e.state = 'dead'; e.deadT = 9; S.result = { at: 0 }; sound('won'); } },
    lost: { len: 3.4, *run(e) { camera(e.x, e.y - 16); pose(e, 'idle'); S.card = { at: 0, lost: 1 }; send({ q: 'card', l: 1 }); yield 3.4; }, fin() { S.hold = 3; ENCOUNTER.reset(); } },
  };
  function begin(e) { const b = e.b; b.guard = 0; b.queue = []; b.hist = []; b.gapT = 1.1; e.poise = CFG.poise; e.state = 'chase'; pose(e, 'idle'); }
  function scene(e, name) { const Q = SCENES[name]; halt(e); e.b.guard = 1; e.state = 'idle'; e.b.cast = { k: '', scene: name, g: Q.run(e), w: 0 }; S.cine = { n: name, t: 0, len: Q.len }; send({ q: 'cine', n: name, l: Q.len }); }
  function sceneEnd(e) { const n = e.b.cast.scene; e.b.cast = null; S.strikes = S.strikes.filter((s) => s.hot); clear(); S.cine = null; S.cam = null; send({ q: 'cineend', n }); SCENES[n].fin(e); flush(); }
  function skip() { if (!S.cine || S.cine.t < .5 || S.cine.n === 'end') return; if (!G.host()) { G.tell({ k: 'hak', q: 'skip' }); return; } const e = boss(); if (e && e.b.cast && e.b.cast.scene) { e.b.cast.g.return(); sceneEnd(e); } }

  // ---------- the crew: flasks and falls ----------
  const newBook = () => ({ run: 1 + floor(random() * 1e9), falls: 0, crew: new Map() }), entry = (id) => { const k = G.key(id); if (!k || !book) return null; let q = book.crew.get(k); if (!q) book.crew.set(k, q = { score: 0, flask: 0, down: false }); q.name = G.nameOf(id); return q; };
  function credit(id, share) { if (!G.host() || !ENCOUNTER.on || !(share > 0)) return; const q = entry(id || 0); if (q) q.score += share; }
  function flasks() { if (S.cine || !ENCOUNTER.on || !book) return; for (const [id] of G.crew()) { const q = entry(id); if (!q || q.flask) continue; q.flask = 1; if (!id) G.flasks(CFG.flasks); else G.whisper(id, { k: 'hak', q: 'flask' }); } }
  const tellFalls = (id, who = '') => { const m = { k: 'hak', q: 'falls', run: book ? book.run : 0, n: S.falls, w: who }; if (id == null) G.tell(m); else G.whisper(id, m); };
  function fell() { if (!on()) return; if (G.host()) count(0, book && book.run); else G.tell({ k: 'hak', q: 'dead', run: S.run }); }
  function count(id, run) { if (!book || run !== book.run || !ENCOUNTER.on) return; const q = entry(id); if (!q || q.down) return; q.down = true; S.falls = ++book.falls; fallen(q.name); tellFalls(null, q.name); if (book.falls >= CFG.falls) lose(); }
  function fallen(who) { if (who) G.toast(`${who} has fallen. Crew deaths: ${S.falls} of ${CFG.falls}.`); }
  function lose() { const e = boss(); ENCOUNTER.set('lost', 1); if (!e) { ENCOUNTER.reset(); return; } if (e.b.cast && e.b.cast.g) e.b.cast.g.return(); scene(e, 'lost'); flush(); }

  // ---------- begin and end ----------
  // the quest says the time has come (quest2.js): he is there, and begins
  const call = () => { S.want = 1; };
  function start() {
    if (!G.host() || ENCOUNTER.state !== 'idle' || S.cine || S.beaten) return false; let e = boss(); const P = arena().boss; if (!e) e = G.spawn('q2_hakuba', P.x, P.y); if (!e) return false;
    const met = G.flag('q2-hakuba-met'); book = newBook(); S.falls = 0; e.b = newBody(); e.maxHp = e.hp = round(hpFor() * G.scale()); e.poise = CFG.poise; ENCOUNTER.start(); S.run = book.run; tellFalls(); scene(e, met ? 'again' : 'intro'); G.setFlag('q2-hakuba-met'); return true;
  }
  function reset() { S.strikes.length = S.fx.length = 0; out.length = 0; S.cine = S.cam = S.warn = S.card = null; S.shown = 1; beatAt = 0; }
  function onState(now, was) { if (!here()) return; if (now === 'running' && was !== 'running') { reset(); S.result = null; S.falls = 0; S.run = G.host() && book ? book.run : S.run; G.pull(); } if (now === 'idle') { reset(); if (was === 'lost') G.back(); if (G.host()) for (const e of G.enemies().filter((q) => q.def.mind === 'HAKUBA')) G.remove(e); } }
  function clearAway() { S.cine = S.cam = null; for (const e of G.enemies().filter((q) => q.def.mind === 'HAKUBA')) G.remove(e); }
  function leave() { reset(); S.result = null; S.falls = 0; S.want = 0; S.beaten = false; book = null; }
  let wasHere = false;
  function tick(dt) {
    if (!here()) { if (wasHere) leave(); wasHere = false; return; } wasHere = true; clock += dt; S.want = max(0, S.want - dt); S.hold = max(0, S.hold - dt);
    if (G.host() && book) { for (const q of G.party()) if (q.state !== 'dead') { const w = book.crew.get(G.key(q.id)); if (w && w.down && (w.up = (w.up || 0) + dt) > .5) { w.down = false; w.up = 0; } } flasks(); }
    if (G.host() && ENCOUNTER.state === 'idle' && S.want && !S.hold && G.player.state !== 'dead') start();
    if (S.cine) { S.cine.t += dt; if (!G.host() && S.cine.t > S.cine.len + 4) { S.cine = null; S.cam = null; } } stepStrikes(dt); flush(); music();
    for (const q of S.fx) q.t += dt; S.fx = S.fx.filter((q) => q.t < (q.d || 1.1)); for (const k of ['warn', 'card', 'result']) if (S[k]) { S[k].at += dt; if (S[k].at > { warn: 1.8, card: S[k].lost ? 3.4 : 2.6, result: 5 }[k]) S[k] = null; }
    const e = boss(); if (e) S.shown += (e.hp / e.maxHp - S.shown) * min(1, dt * 5);
  }

  // ---------- online ----------
  const POSES = ['idle', 'walk', 'ready', 'dashwind', 'dash', 'lunge', 'cross', 'step', 'slash', 'call', 'spin', 'raise', 'smite', 'kneel', 'hurt', 'down'];
  const pack = (e) => { const b = e.b || newBody(); return [max(0, POSES.indexOf(b.pose)), (b.left ? 1 : 0) | (b.guard ? 2 : 0), round(b.pd * 100), round(b.pt * 100)]; };
  const num = (v, a, b, d = 0) => (Number.isFinite(+v) ? clamp(+v, a, b) : d);
  function unpack(e, L) { if (!Array.isArray(L)) return; const b = e.b || (e.b = newBody()), p = POSES[num(L[0], 0, POSES.length - 1) | 0], at = num(L[3], 0, 1e6) / 100; if (p !== b.pose || abs(at - b.pt) > .3) { b.pose = p; b.pt = at; } b.pd = num(L[2], 0, 900) / 100; const f = num(L[1], 0, 3) | 0; b.left = !!(f & 1); b.guard = f & 2 ? 1 : 0; }
  function follow(e, dt) { if (e.b) e.b.pt += dt; }
  const LOOKS = ['dash', 'arc', 'heavy'];
  function cleanStrike(q) { if (!q || typeof q !== 'object' || !['line', 'circle', 'arc'].includes(q.s)) return null; const o = { t: 0, i: q.i | 0, own: q.own | 0, s: q.s, look: LOOKS.includes(q.look) ? q.look : 'arc', parry: !!q.parry }; for (const k of ['x', 'y', 'x2', 'y2', 'sx', 'sy']) o[k] = num(q[k], -900, 4000); for (const [k, a, b] of [['half', 1, 80], ['r', 1, 600], ['f', -10, 10], ['h', 0, 4], ['wu', .02, 6], ['act', .02, 3], ['dmg', 0, 2000], ['st', 0, 200], ['push', 0, 600]]) if (q[k] != null) o[k] = num(q[k], a, b); return o; }
  // messages from the host; `skip` and `dead` are the only ones a guest can send
  function message(m, from) {
    if (!here()) return; if (G.host()) { if (m.q === 'dead') count(from, m.run); if (m.q === 'skip') skip(); return; }
    if (m.q === 'st' && Array.isArray(m.l)) for (const q of m.l.slice(0, 12)) { const s = cleanStrike(q); if (s && S.strikes.length < 80) S.strikes.push(s); }
    if (m.q === 'stop') S.strikes = S.strikes.filter((s) => s.hot); if (m.q === 'warn' && MOVES[m.m]) { const v = MOVES[m.m]; S.warn = { k: m.m, name: v.name, t: v.warn, at: 0 }; sound('tell'); }
    if (m.q === 'open') sound('open');
    if (m.q === 'fx' && m.o && typeof m.o === 'object') { const o = { f: String(m.o.f).slice(0, 8), s: m.o.s ? String(m.o.s).slice(0, 8) : null }; for (const k of ['x', 'y', 'd', 'shake', 'left']) if (m.o[k] != null) o[k] = num(m.o[k], -500, 4000); addFx(o); }
    if (m.q === 'cam') S.cam = m.x == null ? null : { x: num(m.x, 0, 4000), y: num(m.y, -200, 4000) }; if (m.q === 'cine' && SCENES[m.n]) S.cine = { n: m.n, t: 0, len: num(m.l, 1, 30) }; if (m.q === 'cineend') { S.cine = null; S.cam = null; S.strikes = S.strikes.filter((s) => s.hot); if (m.n === 'end') { S.beaten = true; S.result = { at: 0 }; sound('won'); } } if (m.q === 'card') S.card = { at: 0, lost: m.l ? 1 : 0 }; if (m.q === 'falls') { S.run = num(m.run, 0, 2e9); S.falls = num(m.n, 0, 9) | 0; if (m.w) fallen(String(m.w).slice(0, 24)); }
    if (m.q === 'flask') G.flasks(CFG.flasks);
  }
  function welcome(id) { if (ENCOUNTER.on) { tellFalls(id); if (S.cine) G.whisper(id, { k: 'hak', q: 'cine', n: S.cine.n, l: S.cine.len - S.cine.t }); } }

  return { init(g) { G = g; }, S, CFG, MOVES, think, hit, soften, parried, movable, hold, moved, follow, pack, unpack, message, onState, clearAway, tick, start, skip, fell, welcome, call, boss, party, hpFor, SCRIPT, cast, halt,
    get here() { return here(); }, get running() { return on(); }, get frozen() { return here() && !!S.cine; }, get beaten() { return S.beaten && !S.cine; }, respawnTime: () => (G.party().some((q) => q.state !== 'dead') ? 9 : 4) };
})();
