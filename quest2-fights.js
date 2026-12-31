// The second quest's enemies under the theatre: the masked operators (two up close, one from afar), the Masked Swordmaster, and what falls on the Root Bridge.
// They are ordinary enemies of the game (same health, poise, parry and roll rules), drawn from Nick's sheets (quest2.png). Whoever runs the enemies of the place spawns them.
'use strict';
window.QUEST2FIGHTS = (() => {
  const D = QUEST2_DATA, E = COMBAT.ENEMIES, TS = 16, { hypot, sin, min, random, floor, PI } = Math;

  // ---------- their drawings, for mobs.js ----------
  const F = QUEST2_FRAMES, sheet = (name, set) => MOBS.add(name, F.rects, set, 'art/quest2/quest2.png');
  { const n = F.sets.near, f = F.sets.far, s = F.sets.swordmaster;
    sheet('q2near', { left: true, idle: n.idle, walk: n.walk, wind: [n.act[0]], act: [n.act[1], n.act[2]], rec: [n.act[2], n.idle[0]], hurt: [n.idle[1]] });
    sheet('q2far', { left: true, idle: f.idle, walk: f.walk, wind: [f.act[0]], act: [f.act[1]], rec: [f.act[1], f.idle[0]], hurt: [f.idle[0]] });
    sheet('q2sword', { left: false, idle: s.idle, walk: [s.walk[0], s.idle[1]], wind: [s.act[0], s.act[1]], act: [s.act[2], s.act[3]], rec: [s.act[4], s.idle[0]], hurt: s.hurt, down: s.down }); }

  // ---------- who they are ----------
  const like = (base, more, sheetName) => ({ ...E[base], bounty: 0, detect: 200, ...more, sprite: { ...E[base].sprite, sheet: sheetName } });
  const add = {
    q2_near: like('rogue', { name: 'Masked Operator', hp: 210, dmg: 30, speed: 66 }, 'q2near'),
    q2_far: like('gunner', { name: 'Masked Operator', hp: 140, dmg: 26 }, 'q2far'),
    q2_sword: like('hunter', { name: 'Masked Swordmaster', hp: 1100, dmg: 40, poise: 70, elite: true, scale: 1.1, speed: 62, detect: 150 }, 'q2sword'),
  };
  Object.assign(E, add);
  Object.assign(COMBAT.FOE_AI.kinds, { q2_near: 'brawler', q2_far: 'gunner', q2_sword: 'duelist' });
  Object.assign(COMBAT.FOE_AI.tier, { 'q2-house': 1, 'q2-root': 2 });
  COMBAT.FOE.kinds.push(...Object.keys(add));

  // ---------- where they stand ----------
  const GROUPS = {
    operators: { place: 'q2-house', who: [['q2_near', 27, 9], ['q2_near', 27, 14], ['q2_far', 31, 11.5]] },
    bridge: { place: 'q2-root', who: [['q2_near', 50, 11], ['q2_near', 58, 9], ['q2_far', 60, 12]] },
    sword: { place: 'q2-root', who: [['q2_sword', 10, 33]] },
  };
  let H = null, spawned = {}, deadAt = 0, barkAt = 0, was = null;
  const of = (kindsOf) => H.enemies.filter((e) => e.group === kindsOf);
  function put(group) {
    spawned[group] = performance.now();
    for (const [kind, x, y] of GROUPS[group].who) { const e = H.spawn(kind, x * TS + 8, y * TS + 8); e.face = PI; e.group = group; e.cd = .8 + random(); }
    H.tone(180, .2, 'square', .05, -60); H.noise(.2, .05, 900);
  }
  const reset = () => { spawned = {}; deadAt = 0; };

  // ---------- what falls on the Root Bridge: a shadow that grows, then a beam. It hurts whoever stands there and leaves nothing behind ----------
  const DROPS = [[42, 11], [46.5, 10.5], [44, 11.5], [53, 11], [48.5, 11], [51, 10.5]], EVERY = 2600, WARN = 1300;
  let hitTick = -1;
  const beam = () => { const t = Date.now(), k = floor(t / EVERY), [x, y] = DROPS[k % DROPS.length]; return { k, x: x * TS + 8, y: y * TS + 8, t: t % EVERY }; };
  const onBridge = (p) => p.x > 38 * TS && p.x < 56 * TS && p.y > 9 * TS && p.y < 14 * TS;
  function debris() {
    const p = H.player; if (!onBridge(p) || p.state === 'dead') return;
    const b = beam(); if (b.t < WARN || hitTick === b.k) return; hitTick = b.k;
    H.noise(.3, .1, 260); H.tone(70, .3, 'sine', .1, -20); H.shake(3);
    if (b.t < WARN + 120 && hypot(p.x - b.x, p.y - b.y) < 17) H.lend.hit({ id: 0, x: b.x, y: b.y - 2, r: 0, def: null, state: 'attack', atk: { name: 'light' } }, 36, 20);
  }
  // drawn on the ground of the bridge: the warning shadow, then the fallen beam for a moment
  function ground(g) {
    const b = beam(), x = b.x, y = b.y;
    if (b.t < WARN) { const k = b.t / WARN; g.fillStyle = `rgba(20,10,20,${(.2 + k * .35).toFixed(2)})`; g.beginPath(); g.ellipse(x, y, 6 + 11 * k, 4 + 7 * k, 0, 0, 2 * PI); g.fill(); g.fillStyle = `rgba(255,150,70,${(.35 + .4 * (floor(b.t / 110) % 2)).toFixed(2)})`; for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; g.fillRect(Math.round((x + Math.cos(a) * 17) / 2) * 2, Math.round((y + sin(a) * 11) / 2) * 2, 2, 2); }
      for (let i = 0; i < 4; i++) { g.fillStyle = '#c49a6a'; g.fillRect(x - 10 + i * 6, y - 60 + ((b.t / 3 + i * 17) % 56), 2, 4); } }
    else if (b.t < WARN + 700) { const s = (c, dx, dy, w, h) => { g.fillStyle = c; g.fillRect(x + dx, y + dy, w, h); }; s('#24101a', -18, -10, 36, 14); s('#8a5a36', -16, -8, 32, 10); s('#c08a54', -16, -8, 32, 2); s('#5a3424', -16, 0, 32, 2); s('#e8c490', 14, -8, 4, 10); if (b.t < WARN + 250) for (let i = 0; i < 6; i++) s('rgba(230,210,180,.7)', -22 + i * 8, 2 - (i % 2) * 6, 6, 4); }
  }

  // ---------- every step of the game ----------
  // S, step = the quest's record; emit sends what happened to it. Returns nothing
  function tick(api, S, step, emit) {
    H = api; const here = H.place(), now = performance.now();
    if (here !== was) { reset(); was = here; }
    if (here !== 'q2-house' && here !== 'q2-root') return;
    if (here === 'q2-root') debris();
    if (!H.keeps()) return;
    const p = H.player;
    if (step === 'operators' && here === 'q2-house') {
      if (!spawned.operators && (p.x > 18.5 * TS || H.NET.online)) put('operators');
      const L = of('operators');
      if (spawned.operators && L.every((e) => !e.alive) && now - spawned.operators > 1500) { deadAt = deadAt || now; if (now - deadAt > 900) emit({ t: 'won', id: 'operators' }); }
      if (L.some((e) => e.alive && e.state !== 'idle') && now > barkAt) { barkAt = now + 4200 + random() * 3000; const alive = L.filter((e) => e.alive), e = alive[floor(random() * alive.length)]; H.floater(e.x, e.y - 56, D.BARKS.operators[floor(random() * D.BARKS.operators.length)], '#ffd9a8', true); }
    }
    if (here === 'q2-root' && ['rootstage', 'bell', 'rehearsal'].includes(step)) {
      if (!spawned.bridge && onBridge(p) && !S.flags.BEAM_WARNED) { put('bridge'); }
      if (spawned.bridge && !S.flags.BEAM_WARNED && of('bridge').every((e) => !e.alive) && now - spawned.bridge > 1500) emit({ t: 'flag', id: 'BEAM_WARNED' }); // beaten once, the bridge stays clear
    }
    if (here === 'q2-root' && !S.flags.SWORDMASTER) {
      if (!spawned.sword && p.x < 19 * TS && p.y > 28 * TS) put('sword');
      const [e] = of('sword');
      if (e && e.alive) { // feints: now and then he holds a blow back before letting it go
        if (e.state === 'windup' && e.atk && e.atk !== e.held) { if (random() < .45) { e.atk = { ...e.atk, wu: e.atk.wu * 1.7 }; H.floater(e.x, e.y - 62, '…', '#d8c8ff', true); } e.held = e.atk; }
      } else if (e && !e.alive && e.deadT > 1) emit({ t: 'flag', id: 'SWORDMASTER' });
    }
  }
  return { tick, ground, reset };
})();
