// The salvage crew under the ship: two grunts, a rifleman, a bruiser, the warning line, and the Salvage Enforcer with his anchor.
// They are ordinary enemies of the game (same health, poise, parry and roll rules); only the anchor has attacks of its own.
// Whoever runs the enemies of the place (keeper) spawns them and says when they are beaten; what is seen and heard, every machine works out for itself.
'use strict';
window.STORYFIGHTS = (() => {
  const D = STORY_DATA, C = STORYCORE, E = COMBAT.ENEMIES, TS = 16, { hypot, cos, sin, atan2, abs, min, max, random, round, floor, PI } = Math;
  const gear = (base, sprite, look) => ({ ...E[base].sprite, ...sprite, look: { ...E[base].sprite.look, ...look } });
  const like = (base, more) => ({ ...E[base], bounty: 0, detect: 600, ...more });
  const add = {
    q1_grunt: like('rogue', { name: 'Salvage Grunt', hp: 180, dmg: 28, sprite: gear('rogue', { sheet: ['cutlass', 'cutlass-pink', 'cutlass-yellow'] }, { hair: 'short', clothes: 'vest', clothHex: '#3f6a6a', pantsHex: '#4a3a32', acc: 'bandana' }) }),
    q1_rifle: like('gunner', { name: 'Salvage Rifleman', hp: 120, dmg: 26, sprite: gear('gunner', { sheet: 'knife' }, { hair: 'ponytail', hairColor: 1, clothes: 'vest', clothHex: '#5a6a3a', trimHex: '#c8a05a', pantsHex: '#3a3438', acc: 'goggles' }) }),
    q1_bruiser: like('thug', { name: 'Salvage Bruiser', hp: 380, dmg: 46, sprite: gear('thug', { sheet: 'cutlass-black' }, { clothes: 'vest', clothHex: '#6a4a2a', pantsHex: '#2f4a4a', acc: 'goggles' }) }),
    q1_boss: { loot: 'brute', chief: true, name: 'Salvage Enforcer', bounty: 0, hp: 1150, dmg: 44, poise: 70, poiseRegen: 2.4, speed: 46, detect: 600, attackRange: 46, windup: 0.85, active: 0.2, recover: 1.1, cooldown: 1.15, defense: 18, reach: 46, arc: 130, r: 10, noHeavy: true, mass: 2, scale: 1.5,
      sprite: { big: 1.5, gender: 'masc', body: 'heavy', age: 'seasoned', race: 'human', weapon: 'unarmed', anim: 'heavy', look: { skin: 3, hair: 'buzz', hairColor: 0, eye: 2, face: 'stern', scar: 'cheek', tattoo: 'none', beard: 'full', clothes: 'vest', clothColor: 0, clothHex: '#2f5f66', trimHex: '#c8a05a', pantsHex: '#3a3030', acc: 'goggles' } } },
  };
  Object.assign(E, add);
  Object.assign(COMBAT.FOE_AI.kinds, { q1_grunt: 'brawler', q1_rifle: 'gunner', q1_bruiser: 'heavy', q1_boss: 'anchor' });
  COMBAT.FOE_AI.tier['q1-hold'] = 1;
  COMBAT.FOE.kinds.push(...Object.keys(add));
  const WHO = { g1: 'q1_grunt', g2: 'q1_grunt', rifle: 'q1_rifle', bruiser: 'q1_bruiser', boss: 'q1_boss' };
  const sprite = (who) => (WHO[who] ? E[WHO[who]].sprite : null);
  const PLACE = D.FIGHT.place, px = ([x, y]) => [x * TS + 8, y * TS + 8];

  // ---------- who is there ----------
  const CREW = [['q1_grunt', 35, 9], ['q1_grunt', 36, 14], ['q1_rifle', 39, 9], ['q1_bruiser', 37, 11]];
  const BOSS = ['q1_boss', 39, 10];
  let spawnedAt = 0, deadAt = 0, fightAt = 0, rungAt = 0, reinforced = false, seenStep = null, H = null;
  const crewOf = () => H.enemies.filter((e) => e.kind !== 'q1_boss' && e.kind.startsWith('q1_'));
  const bossOf = () => H.enemies.find((e) => e.kind === 'q1_boss');
  const beaten = (L) => L.length > 0 && L.every((e) => !e.alive);
  function put([kind, x, y], wait) {
    const [X, Y] = px([x, y]), e = H.spawn(kind, X, Y); e.face = PI; e.cd = 1;
    if (wait) e.def = { ...e.def, detect: 0 }; else e.state = 'chase';
    return e;
  }
  const wake = (e) => { if (!e.def.detect) { e.def = E[e.kind]; e.state = 'chase'; e.cd = .8 + random() * .6; } };

  // ---------- every step of the game ----------
  let broke = 0, shoutAt = 0, hurtAt = 0, barkAt = 0, lastHp = null, known = new Map(), shaken = false, pullOn = null;
  function reset() { broke = 0; shaken = false; lastHp = null; known = new Map(); rungAt = 0; reinforced = false; fightAt = 0; deadAt = 0; spawnedAt = 0; }
  function tick(api, S, now, free, emit) {
    H = api; const step = C.at(S), here = H.place() === PLACE;
    if (!here) { if (seenStep) reset(); seenStep = null; return; }
    if (step !== seenStep) { if (step === 'crew' || step === 'boss') fightAt = now; deadAt = 0; seenStep = step; }
    if (H.player.state === 'dead') lastHp = null;
    const crew = crewOf(), boss = bossOf();
    if (H.keeps()) keeper(S, step, now, crew, boss, emit);
    shouts(now, step, crew, boss);
    beam(now, C.past(S, 'boss'), boss);
    if (pullOn) { const p = H.player, k = (now - pullOn.t) / 180; if (k >= 1 || p.state === 'dead') pullOn = null; else { p.vx = cos(pullOn.a) * 330; p.vy = sin(pullOn.a) * 330; } }
  }
  function keeper(S, step, now, crew, boss, emit) {
    const near = (x, y, r) => hypot(H.player.x / TS - x, H.player.y / TS - y) <= r || H.NET.online; // with friends around, the one who runs the enemies need not be the one who walks up
    if (step === 'confront') { if (!crew.length && near(30, 11, 9)) { CREW.forEach((c) => put(c, true)); spawnedAt = now; H.noise(.5, .09, 900); H.tone(110, .5, 'square', .05, -40); } return; }
    if (step === 'crew') {
      if (!crew.length) { CREW.forEach((c) => put(c, false)); fightAt = now; reinforced = false; return; }
      crew.forEach(wake);
      if (!S.flags.ALARM_OFF && !S.flags.ALARM_RUNG && now - fightAt > 14000 && !beaten(crew)) { rungAt = now; emit({ t: 'flag', id: 'ALARM_RUNG' }); }
      if (rungAt && !reinforced && now - rungAt > 3200 && !S.flags.ALARM_OFF) { reinforced = true; put(['q1_grunt', 40, 8], false); if (H.NET.online) put(['q1_rifle', 40, 9], false); return; }
      if (beaten(crew) && !(rungAt && !reinforced && !S.flags.ALARM_OFF)) { deadAt = deadAt || now; if (now - deadAt > 1500) emit({ t: 'won', id: 'crew' }); }
      return;
    }
    if (step === 'arrive') { if (!boss) { put(BOSS, true); spawnedAt = now; chainScrape(); } return; }
    if (step === 'boss') {
      if (!boss) { put(BOSS, false); return; }
      wake(boss);
      if (!boss.alive) { deadAt = deadAt || now; if (now - deadAt > 1200) emit({ t: 'won', id: 'boss' }); }
    }
  }
  const chainScrape = () => { for (let i = 0; i < 7; i++) { H.noise(.09, .06, 2200 + (i % 3) * 500, i * .16); H.tone(90 + (i % 2) * 30, .1, 'square', .04, -20, i * .16); } };
  // may the talk that opens a fight start?
  function sceneReady(api, S, scene, now) {
    H = api;
    if (scene === 'fallen') { const b = bossOf(); deadAt = deadAt || now; return !b || (!b.alive && b.deadT > 1.2) || now - deadAt > 2500; }
    const L = scene === 'crew' ? crewOf() : bossOf() ? [bossOf()] : []; if (!L.length) return false;
    if (!known.has('scene' + scene)) known.set('scene' + scene, now);
    return now - known.get('scene' + scene) > 700;
  }

  // ---------- what is shouted ----------
  const say = (e, text, c = '#ffe9a8') => H.floater(e.x, e.y - (e.kind === 'q1_boss' ? 92 : 68), text, c, true);
  function shouts(now, step, crew, boss) {
    const alive = crew.filter((e) => e.alive);
    for (const e of crew) if (!known.has(e.id)) { const late = step === 'crew' && now - fightAt > 9000; known.set(e.id, e); if (late && e.alive) { say(e, D.SHOUTS.signal[e.kind === 'q1_rifle' ? 1 : 0], '#ff9a8a'); shoutAt = now + 4000; } }
    if (step === 'crew' && alive.length && now > shoutAt) {
      shoutAt = now + 5200 + random() * 3500; const e = alive[floor(random() * alive.length)], who = e.kind === 'q1_rifle' ? 'rifle' : e.kind === 'q1_bruiser' ? 'bruiser' : alive.filter((q) => q.kind === 'q1_grunt').indexOf(e) ? 'g2' : 'g1';
      const L = D.SHOUTS[who]; say(e, L[floor(random() * L.length)]);
    }
    if (!boss || !boss.alive) { lastHp = null; return; }
    // the shout that warns of each attack
    const a = boss.atk; if (a && boss.state === 'windup' && known.get('n') !== boss.n) { known.set('n', boss.n); const t = D.SHOUTS[a.tag]; if (t) { say(boss, t, '#ffb060'); H.tone(120, .18, 'sawtooth', .07, -30); barkAt = now; } }
    if (lastHp != null && boss.hp < lastHp && now > hurtAt && now - barkAt > 1800) { hurtAt = now + 7000; say(boss, D.SHOUTS.hurt[floor(random() * D.SHOUTS.hurt.length)], '#ffd0c0'); }
    lastHp = boss.hp;
  }

  // ---------- the beam that breaks, at two fifths of his health ----------
  const WARN = 1500, SLIDE = 500, LANDS = [{ x: 19.6 * TS, y: 18.6 * TS, r: 17 }, { x: 21.6 * TS, y: 19.2 * TS, r: 17 }];
  function beam(now, over, boss) {
    if (!broke && boss && boss.alive && boss.hp > 0 && boss.hp <= boss.maxHp * .4) {
      broke = now; say(boss, D.SHOUTS.beam, '#ff9a8a'); H.noise(.7, .14, 320); H.tone(60, .9, 'sawtooth', .1, -20); H.tone(420, .12, 'square', .06, -260, .15); H.shake(5); H.flasks();
    }
    if (over && !broke) broke = now - 1e6;
    if (broke && !shaken && now - broke > WARN + SLIDE) { shaken = true; if (now - broke < 1e5) { H.noise(.8, .16, 200); H.shake(7); H.toast('The cargo shifts. The arena has changed.'); } }
    if (shaken) { const O = H.obstacles; for (const q of LANDS) if (!O.some((o) => o.cargo === q)) O.push({ x: q.x, y: q.y, r: q.r, kind: 'decor', cargo: q }); }
  }
  const broken = () => !!broke && performance.now() - broke > 200;
  const slide = (now) => (!broke ? 0 : max(0, min(1, (now - broke - WARN) / SLIDE)));
  const pulsing = (now) => !!rungAt && now - rungAt < 4000;

  // ---------- the Enforcer ----------
  const BLOWS = {
    q1sweep: { name: 'swing', wu: .9, act: .24, rec: 1.2, k: 1, stag: 40, reach: 66, arc: 220, lunge: 10 },
    q1chain: { name: 'swing', wu: .85, act: .32, rec: 1.25, k: .7, stag: 20, reach: 170, arc: 30, lunge: 0 },
    q1slam: { name: 'slam', wu: 1.05, act: .18, rec: 1.35, k: 1.35, stag: 60, reach: 80, arc: 360, lunge: 0 },
    q1drag: { name: 'slam', wu: .85, act: .24, rec: 1.05, k: 1.1, stag: 80, reach: 52, arc: 110, lunge: 62 },
    q1swing: { name: 'swing', wu: .85, act: .22, rec: .25, k: 1.05, stag: 40, reach: 66, arc: 200, lunge: 18 },
    q1back: { name: 'swing', wu: .72, act: .16, rec: 1.8, k: .85, stag: 35, reach: 52, arc: 170, lunge: 30 },
  };
  const blow = (e, tag) => { const b = BLOWS[tag]; return { ...b, tag, dmg: e.def.dmg * b.k }; };
  const SLAM = { at: 46, r: 38 };
  function chase(e, p, d, dt, m, G) {
    const toP = atan2(p.y - e.y, p.x - e.x), ux = cos(toP), uy = sin(toP), desperate = e.hp <= e.maxHp * .4; m.seq.length = 0; e.face = toP;
    const sees = window.PLACES.clear(G.place(), e.x, e.y, p.x, p.y);
    if (e.cd <= 0 && sees && p.state !== 'dead' && p.state !== 'dodge') {
      let tag = null; const r = random();
      if (p.blocking && d < 90) tag = 'q1drag';
      else if (d < 66) tag = desperate && m.last !== 'q1swing' && r < .45 ? 'q1swing' : r < .5 ? 'q1sweep' : r < .8 ? 'q1slam' : 'q1drag';
      else if (d < 165) tag = r < (m.last === 'q1chain' ? .2 : .6) ? 'q1chain' : d < 90 ? 'q1slam' : null;
      if (tag && tag === m.last && tag !== 'q1sweep' && d < 66) tag = 'q1sweep';
      if (tag) { m.last = tag; G.swingNow(e, blow(e, tag)); if (tag === 'q1swing') m.seq = [blow(e, 'q1back')]; return [0, 0, 1]; }
      if (d >= 90) e.cd = .5;
    }
    if (d > e.def.attackRange) return [ux, uy, desperate ? 1.2 : 1];
    const side = e.id & 1 ? 1 : -1; return [-uy * side, ux * side, .35];
  }
  // where the head of the anchor is, round him (angle from the way he faces) and how far out
  function head(e, now) {
    const a = e.atk, s = e.state, k = a ? min(1, e.t / (s === 'windup' ? a.wu : s === 'attack' ? a.act : a.rec)) : 0, tag = a && a.tag, f = e.face;
    const at = (ang, r, z = 0) => ({ x: e.x + cos(f + ang) * r, y: e.y + sin(f + ang) * r * .8, z, ang: f + ang });
    const trail = () => at(PI - .5, 34);
    if (!e.alive) return at(.9, 48);
    if (!tag || tag[0] !== 'q') return trail();
    const ease = k * k * (3 - 2 * k), half = (BLOWS[tag].arc / 2) * PI / 180, lerp = (p, q, t) => ({ x: p.x + (q.x - p.x) * t, y: p.y + (q.y - p.y) * t, z: p.z + (q.z - p.z) * t, ang: q.ang });
    if (tag === 'q1sweep' || tag === 'q1swing' || tag === 'q1back') {
      const dir = tag === 'q1back' ? -1 : 1, start = at(-half * dir, 52, 14), end = at(half * dir, 52, 6);
      if (s === 'windup') return lerp(tag === 'q1back' ? at(1.75, 52, 6) : trail(), start, ease);
      if (s === 'attack') return at((-half + 2 * half * k) * dir, 56, 12 - 6 * k);
      return tag === 'q1sweep' && k < .7 ? { ...end, z: 0 } : end; // on a miss it bites into the floor
    }
    if (tag === 'q1chain') {
      if (s === 'windup') { const spin = now / 70; return k < .75 ? { x: e.x - cos(f) * 14 + cos(spin) * 16, y: e.y - sin(f) * 14 + sin(spin) * 8, z: 30, ang: spin } : at(PI, 26, 26); }
      if (s === 'attack') return at(0, 20 + (BLOWS.q1chain.reach - 20) * min(1, k / .7), 18);
      return at(0, 20 + (BLOWS.q1chain.reach - 20) * max(0, 1 - k * 1.3), 8);
    }
    if (tag === 'q1slam') { if (s === 'windup') return lerp(trail(), at(PI, 8, 70), min(1, k * 1.5)); if (s === 'attack') return lerp(at(PI, 8, 70), at(0, SLAM.at), min(1, k * 2.5)); return at(0, SLAM.at); }
    if (s === 'windup') return lerp(trail(), at(PI - .25, 44), ease); // the drag
    if (s === 'attack') return at(PI - .25 - (PI + .35) * ease, 48, 8 * sin(PI * k));
    return at(-.5, 44);
  }
  // the pirate on this machine: does the anchor reach them now?
  function hit(e, a, p, strike) {
    if (e.hitDone) return false;
    const dx = p.x - e.x, dy = p.y - e.y, d = hypot(dx, dy), rel = atan2(sin(atan2(dy, dx) - e.face), cos(atan2(dy, dx) - e.face)), k = min(1, e.t / a.act), half = (a.arc / 2) * PI / 180;
    let on = false;
    if (a.tag === 'q1slam') on = e.t > .05 && hypot(p.x - (e.x + cos(e.face) * SLAM.at), p.y - (e.y + sin(e.face) * SLAM.at * .8)) < SLAM.r + p.r;
    else if (a.tag === 'q1chain') { const len = 20 + (a.reach - 20) * min(1, k / .7), along = dx * cos(e.face) + dy * sin(e.face), off = abs(-dx * sin(e.face) + dy * cos(e.face)); on = along > 0 && along < len + p.r && off < 9 + p.r && along > len - 46; }
    else if (a.tag === 'q1drag') on = k > .3 && d < a.reach + p.r && abs(rel) < half;
    else { const dir = a.tag === 'q1back' ? -1 : 1; on = d < a.reach + p.r && abs(rel) < half && rel * dir < (-half + 2 * half * k) + .25; } // the swing reaches you when the anchor comes by
    if (!on || !window.PLACES.clear(window.GAME.place(), e.x, e.y, p.x, p.y)) return false;
    e.hitDone = true; const before = p.hp, r = strike();
    if (a.tag === 'q1chain' && r !== 'parry' && p.hp < before && p.state !== 'dead') pullOn = { t: performance.now(), a: atan2(e.y - p.y, e.x - p.x) }; // dragged in, never held: he recovers long after
    return r === 'parry';
  }
  // him, half as big again as anyone, on the same pixel grid: each art pixel is first rounded out at its corners, then taken one and a half times
  const BIG = new WeakMap(), small = document.createElement('canvas'), tinted = document.createElement('canvas');
  function grown(PX, R) {
    let c = BIG.get(R); if (c) return c;
    const W = 80, H = 75, full = document.createElement('canvas'); full.width = W * 2; full.height = H * 2;
    const f = full.getContext('2d', { willReadFrequently: true }); PX.place(f, R, { x: SPX - 24, y: SPY - 61 });
    const d = new Uint32Array(f.getImageData(0, 0, W * 2, H * 2).data.buffer), at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * 2 * W * 2 + x * 2]);
    const w = W * 3 / 2, h = floor(H * 3 / 2); c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h), o = new Uint32Array(img.data.buffer);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const X = floor((x + .25) * 4 / 3), Y = floor((y + .25) * 4 / 3), sx = X >> 1, sy = Y >> 1, P = at(sx, sy), A = at(sx, sy - 1), B = at(sx + 1, sy), Cc = at(sx - 1, sy), Dd = at(sx, sy + 1);
      let v = P; const left = !(X & 1), top = !(Y & 1);
      if (top && left && Cc === A && Cc !== Dd && A !== B) v = A; else if (top && !left && A === B && A !== Cc && B !== Dd) v = B; else if (!top && left && Dd === Cc && Dd !== B && Cc !== A) v = Cc; else if (!top && !left && B === Dd && B !== A && Dd !== Cc) v = B;
      o[y * w + x] = v;
    }
    g.putImageData(img, 0, 0); BIG.set(R, c); return c;
  }
  const SPX = 80, SPY = 108;
  function big(ctx, PX, R, x, y, fx) {
    let c = grown(PX, R);
    if (fx.tint) { tinted.width = c.width; tinted.height = c.height; const t = tinted.getContext('2d'); t.drawImage(c, 0, 0); t.globalCompositeOperation = 'source-atop'; t.fillStyle = fx.tint; t.fillRect(0, 0, c.width, c.height); c = tinted; }
    ctx.save(); ctx.imageSmoothingEnabled = false; ctx.translate(x, y); if (fx.alpha != null) ctx.globalAlpha = fx.alpha;
    if (fx.rot) { ctx.translate(0, -26); ctx.rotate(fx.rot); ctx.translate(0, 26); } if (fx.squash) ctx.scale(1 + fx.squash, 1 - fx.squash);
    ctx.drawImage(c, -SPX * 3 / 2, -SPY * 3 / 2, c.width * 2, c.height * 2); ctx.restore();
  }
  const sq = (g, c, x, y, w = 2, h = 2) => { g.fillStyle = c; g.fillRect(round(x / 2) * 2, round(y / 2) * 2, w, h); };
  // on the floor, before the blow: where it will land
  function warn(g, e, now) {
    const a = e.atk; if (e.state !== 'windup') return; const k = min(1, e.t / a.wu), c = cos(e.face), s = sin(e.face), flash = floor(now / 90) % 2;
    if (a.tag === 'q1slam') {
      const X = e.x + c * SLAM.at, Y = e.y + s * SLAM.at * .8, R = SLAM.r + 2;
      for (let y = -R; y <= R; y += 4) for (let x = -R; x <= R; x += 4) if (hypot(x, y) < R * k && ((x + y) / 4) & 1) sq(g, 'rgba(255,90,40,.45)', X + x, Y + y * .7, 4, 2);
      for (let i = 0; i < 52; i++) { const v = i / 52 * PI * 2; sq(g, flash && k > .7 ? '#fff0c0' : '#ff7030', X + cos(v) * R, Y + sin(v) * R * .7, 4, 2); }
    } else if (a.tag === 'q1chain') {
      for (let d = 24; d < a.reach; d += 10) for (const o of [-9, 9]) sq(g, `rgba(255,170,60,${.25 + k * .65})`, e.x + c * d - s * o, e.y + s * d + c * o, 4, 2);
      for (let i = -9; i <= 9; i += 3) sq(g, `rgba(255,170,60,${.25 + k * .65})`, e.x + c * a.reach - s * i, e.y + s * a.reach + c * i, 2, 2);
    } else {
      const half = (a.arc / 2) * PI / 180, R = a.reach, col = `rgba(255,${a.tag === 'q1drag' ? 70 : 140},50,${.25 + k * .6})`;
      for (let i = 0; i <= 40; i++) { const v = e.face - half + (i / 40) * half * 2; sq(g, col, e.x + cos(v) * R, e.y + sin(v) * R * .8, 4, 2); }
      for (const v of [e.face - half, e.face + half]) for (let d = 16; d < R; d += 6) sq(g, col, e.x + cos(v) * d, e.y + sin(v) * d * .8);
    }
  }
  // the anchor and its chain, drawn over him
  function anchorAt(g, x, y, ang) {
    const c = cos(ang), s = sin(ang), dot = (u, v, col, w = 4) => sq(g, col, x + c * u - s * v - w / 2, y + s * u + c * v - w / 2, w, w);
    for (const [col, w] of [['#1c121c', 8], ['#5c6478', 4]]) { for (let u = -14; u <= 10; u += 3) dot(u, 0, col, w); for (let v = -8; v <= 8; v += 3) dot(-9, v, col, w); for (let t = -1.25; t <= 1.25; t += .16) dot(-3 + cos(t) * 15, sin(t) * 17, col, w); }
    for (let u = -13; u <= 9; u += 3) dot(u, -1, '#a8b2c8', 2); for (const t of [-1.25, 1.25]) { dot(-3 + cos(t) * 15, sin(t) * 17, '#d0d6e0', 4); }
  }
  function dress(g, e, now) {
    if (!e.alive && e.deadT > 2.5) return;
    const h = head(e, now), hx = e.x + cos(e.face + .9) * 18, hy = e.y - 38 + sin(e.face + .9) * 6, ex = h.x, ey = h.y - h.z - 6, taut = e.state === 'attack' || (e.atk && e.state === 'windup' && e.atk.tag === 'q1chain');
    if (e.alive) { g.fillStyle = 'rgba(20,12,28,.3)'; g.fillRect(round(h.x / 2) * 2 - 16, round(h.y / 2) * 2 - 2, 32, 6); }
    const n = max(2, floor(hypot(ex - hx, ey - hy) / 6)), drop = taut ? 2 : min(24, 40 - n);
    for (let i = 0; i <= n; i++) { const t = i / n, x = hx + (ex - hx) * t, y = hy + (ey - hy) * t + sin(t * PI) * max(0, drop); sq(g, '#1c121c', x - 3, y - 3, 6, 6); sq(g, i & 1 ? '#98a0ae' : '#646a7c', x - 1, y - 1, i & 1 ? 2 : 4, i & 1 ? 4 : 2); }
    if (e.state === 'attack' && e.atk && (e.atk.tag === 'q1sweep' || e.atk.tag === 'q1swing' || e.atk.tag === 'q1back')) for (let i = 1; i < 6; i++) { const q = head({ ...e, t: max(0, e.t - i * .018) }, now); sq(g, `rgba(255,244,220,${.6 - i * .09})`, q.x - 6, q.y - q.z - 8, 12, 4); }
    anchorAt(g, ex, ey, h.z > 40 ? -PI / 2 : h.ang);
    if (e.atk && e.atk.tag === 'q1slam' && ((e.state === 'attack') || (e.state === 'recover' && e.t < .25))) { const k = e.state === 'attack' ? e.t / e.atk.act * .5 : .5 + e.t / .5; for (let i = 0; i < 26; i++) { const v = i / 26 * PI * 2; sq(g, '#fff4d8', h.x + cos(v) * (14 + k * 30), h.y + sin(v) * (10 + k * 20), 4, 4); } for (let i = 0; i < 9; i++) sq(g, '#8a7868', h.x + cos(i * 2.3) * (10 + k * 36), h.y - sin(PI * min(1, k)) * (6 + i * 2), 4, 4); }
    if (e.atk && e.atk.tag === 'q1drag' && e.state === 'windup') for (let i = 0; i < 5; i++) sq(g, i & 1 ? '#fff0a0' : '#ff9a3a', h.x + random() * 20 - 10, h.y - random() * 10, 2, 2);
  }
  // over the world: his name and health, and the falling of the cargo
  function screen(g, api, VW, VH, now) {
    H = api; if (H.place() !== PLACE) return;
    if (broke && now - broke < WARN + SLIDE) { const V = H.view(), sx = VW / V.w; for (const q of LANDS) { const x = (q.x - V.x) * sx, y = (q.y - V.y) * sx, k = min(1, (now - broke) / WARN); g.fillStyle = floor(now / 110) % 2 ? 'rgba(255,120,60,.55)' : 'rgba(255,210,90,.45)'; for (let i = 0; i < 28; i++) { const v = i / 28 * PI * 2; g.fillRect(round((x + cos(v) * 22 * sx) / 2) * 2, round((y + sin(v) * 14 * sx) / 2) * 2, 4, 2); } g.fillStyle = `rgba(20,12,28,${k * .45})`; g.fillRect(round(x - 18 * k), round(y - 8 * k), round(36 * k), round(16 * k)); } }
    const b = bossOf(); if (!b || !b.alive || !b.def.detect) return;
    const W = 300, X = round(VW / 2 - W / 2), Y = VH - 34;
    g.font = '18px "Sticker", "Card", sans-serif'; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText('SALVAGE ENFORCER', VW / 2 + 1, Y - 5); g.fillStyle = '#f8ecd4'; g.fillText('SALVAGE ENFORCER', VW / 2, Y - 6); g.textAlign = 'left';
    g.fillStyle = '#120a10'; g.fillRect(X - 2, Y - 2, W + 4, 12); g.fillStyle = '#4a2a26'; g.fillRect(X, Y, W, 8); g.fillStyle = '#c8343c'; g.fillRect(X, Y, round(W * max(0, b.hp) / b.maxHp / 2) * 2, 8); g.fillStyle = '#f08078'; g.fillRect(X, Y, round(W * max(0, b.hp) / b.maxHp / 2) * 2, 2); g.fillStyle = '#f4cc64'; g.fillRect(X + W * .4, Y - 2, 2, 12);
  }
  return { big, tick, sceneReady, chase, hit, warn, dress, screen, sprite, broken, slide, pulsing, BLOWS };
})();
