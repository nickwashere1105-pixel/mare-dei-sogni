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
  };
  Object.assign(E, add);
  Object.assign(COMBAT.FOE_AI.kinds, { q1_grunt: 'brawler', q1_rifle: 'gunner', q1_bruiser: 'heavy' });
  COMBAT.FOE_AI.tier['q1-hold'] = 1;
  COMBAT.FOE.kinds.push(...Object.keys(add));
  // the Enforcer and his fight are enforcer.js
  const WHO = { g1: 'q1_grunt', g2: 'q1_grunt', rifle: 'q1_rifle', bruiser: 'q1_bruiser', boss: 'q1_boss' };
  const sprite = (who) => (who === 'boss' ? { boss: 1 } : WHO[who] ? E[WHO[who]].sprite : null);
  const PLACE = D.FIGHT.place, px = ([x, y]) => [x * TS + 8, y * TS + 8];

  // ---------- who is there ----------
  const CREW = [['q1_grunt', 43, 13], ['q1_grunt', 44, 20], ['q1_rifle', 48, 13], ['q1_bruiser', 45, 16]];
  const BOSS = ['q1_boss', 40, 19];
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
    if (step === 'confront') { if (!crew.length && near(38, 14, 9)) { CREW.forEach((c) => put(c, true)); spawnedAt = now; H.noise(.5, .09, 900); H.tone(110, .5, 'square', .05, -40); } return; }
    if (step === 'crew') {
      if (!crew.length) { CREW.forEach((c) => put(c, false)); fightAt = now; reinforced = false; return; }
      crew.forEach(wake);
      if (!S.flags.ALARM_OFF && !S.flags.ALARM_RUNG && now - fightAt > 14000 && !beaten(crew)) { rungAt = now; emit({ t: 'flag', id: 'ALARM_RUNG' }); }
      if (rungAt && !reinforced && now - rungAt > 3200 && !S.flags.ALARM_OFF) { reinforced = true; put(['q1_grunt', 52, 9], false); if (H.NET.online) put(['q1_rifle', 51, 10], false); return; }
      if (beaten(crew) && !(rungAt && !reinforced && !S.flags.ALARM_OFF)) { deadAt = deadAt || now; if (now - deadAt > 1500) emit({ t: 'won', id: 'crew' }); }
      return;
    }
    if (step === 'arrive') { if (!boss) { put(BOSS, true); spawnedAt = now; chainScrape(); } return; }
    if (step === 'boss') {
      if (!boss) { put(BOSS, false); return; }
      if (boss.alive) ENFORCER.call(); // he begins when somebody walks up (enforcer.js)
      else { deadAt = deadAt || now; if (now - deadAt > 1200) emit({ t: 'won', id: 'boss' }); }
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
  }

  // ---------- the beam that breaks, at two fifths of his health ----------
  const WARN = 1500, SLIDE = 500, LANDS = [{ x: 21 * TS, y: 27.2 * TS, r: 17 }, { x: 24 * TS, y: 26.8 * TS, r: 17 }];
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

  // over the world: his name and health, and the falling of the cargo
  function screen(g, api, VW, VH, now) {
    H = api; if (H.place() !== PLACE) return;
    if (broke && now - broke < WARN + SLIDE) { const V = H.view(), sx = VW / V.w; for (const q of LANDS) { const x = (q.x - V.x) * sx, y = (q.y - V.y) * sx, k = min(1, (now - broke) / WARN); g.fillStyle = floor(now / 110) % 2 ? 'rgba(255,120,60,.55)' : 'rgba(255,210,90,.45)'; for (let i = 0; i < 28; i++) { const v = i / 28 * PI * 2; g.fillRect(round((x + cos(v) * 22 * sx) / 2) * 2, round((y + sin(v) * 14 * sx) / 2) * 2, 4, 2); } g.fillStyle = `rgba(20,12,28,${k * .45})`; g.fillRect(round(x - 18 * k), round(y - 8 * k), round(36 * k), round(16 * k)); } }

  }
  return { tick, sceneReady, screen, sprite, broken, slide, pulsing };
})();
