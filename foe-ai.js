// Mare dei Sogni: how ordinary enemies and elites fight (Stage E). Who does what, and every number, is COMBAT.FOE_AI in combat-data.js.
// game.js keeps the state machine (idle, chase, windup, attack, recover, stagger, parried). This file only decides: where to walk while chasing, when to strike and with what,
// what follows a blow, when to raise a guard, and whom to go for. It runs on the machine that runs the enemies of the place; friends replay the blows as before.
// Rules of fairness: every blow has a wind-up you can see (never under AI.link), it stops following you at 60% of it, nothing starts through a wall,
// and only so many may strike one pirate at once. Kizaru and the quest fighters have no role here and are left as they were.
'use strict';
window.FOEAI = (() => {
  const C = window.COMBAT, AI = C.FOE_AI;
  const { hypot, cos, sin, atan2, PI, abs, min, max, random } = Math;
  let G = null; // what game.js lends
  const init = (g) => { G = g; };
  const off = (a, b) => abs(atan2(sin(a - b), cos(a - b)));
  const role = (e) => AI.kinds[e.kind] || null;
  // a passive copy (speed 0) and the fighters of a trial keep the old ways
  const has = (e) => !!role(e) && e.def.speed > 0 && !G.trial();
  const tier = () => { const t = AI.tier[G.place().id]; return t == null ? 1 : t; };
  const M = (e) => e.mind || (e.mind = { hits: [], seq: [], react: 0, rush: 0, sweep: 1, guard: 0, heal: 0, uses: AI.medic.uses, drink: 0, block: 0, rolled: 0, back: 0, around: 0, counter: false, called: false, by: null, gt: 0, gmax: 0 });
  const clear = (a, b) => window.PLACES.clear(G.place(), a.x, a.y, b.x, b.y);
  const openRoad = (a, b) => window.PLACES.reach(G.place(), a.x, a.y, b.x, b.y) === 1 && !G.obstacles().some((o) => { const dx = b.x - a.x, dy = b.y - a.y, u = max(0, min(1, ((o.x - a.x) * dx + (o.y - a.y) * dy) / (dx * dx + dy * dy || 1))); return hypot(a.x + dx * u - o.x, a.y + dy * u - o.y) < o.r + (a.r || 6) - 1; });
  // how many of the others are striking, or about to strike, the same pirate
  function busy(e, p) { let n = 0; for (const q of G.enemies()) if (q !== e && q.alive && q.tg === e.tg && (q.state === 'windup' || q.state === 'attack') && q.atk && q.atk.tag !== 'heal' && hypot(q.x - p.x, q.y - p.y) < (q.def.gun ? q.def.gun : 150)) n++; return n; }
  const free = (e, p) => busy(e, p) < AI.tokens[tier()];
  const near = (e, r) => G.crew().filter(([, q]) => q.state !== 'dead' && hypot(q.x - e.x, q.y - e.y) < r);

  // ---- making blows ----
  const windup = (e, share = 1) => e.def.windup * share * (e.quick || 1);
  const plain = (e, o = {}) => ({ name: 'swing', wu: windup(e, G.braced(e.def) ? C.RULES.brace.windup : 1), act: e.def.active, rec: e.def.recover, dmg: e.def.dmg, stag: 30, reach: e.def.reach, lunge: 14, ...o });
  const link = (e, share, o = {}) => plain(e, { wu: max(AI.link, windup(e, share)), ...o });
  const slam = (e) => plain(e, { name: 'slam', wu: windup(e, 1.55), rec: e.def.recover * 1.2, dmg: e.def.dmg * 1.6, stag: 60, reach: e.def.reach + 6, lunge: 26 });
  const rush = (e, o = {}) => { const R = AI.rush; return plain(e, { tag: 'rush', wu: R.wu * (e.quick || 1), act: R.act, rec: e.def.recover * R.rec, lunge: R.lunge, dmg: e.def.dmg * 1.15, ...o }); };
  const sweep = (e) => { const S = AI.sweep; return plain(e, { name: 'slam', tag: 'sweep', wu: S.wu * (e.quick || 1), rec: e.def.recover * 1.4, dmg: e.def.dmg * S.dmg, stag: 60, reach: e.def.reach + S.reach, arc: 360, lunge: 0 }); };
  // a chain: the first blow now, the others follow with their own wind-up. The long recovery comes after the last
  function begin(e, list) { const m = M(e); m.seq = list.slice(1); const a = list[0]; if (m.seq.length) a.rec = min(a.rec, .4); G.swingNow(e, a); }
  function delayed(e, atk, m) { if (tier() >= 2 && m.rolled > 0 && atk.name === 'swing' && random() < .5) atk.wu *= AI.delayed; return atk; }

  // ---- what each role strikes with, once it is close enough and may strike. null = not now ----
  const combo = {
    grunt: (e) => (tier() >= 1 && random() < .3 ? [plain(e), link(e, .75)] : [plain(e)]),
    brawler: (e) => (tier() >= 2 && random() < .5 ? [plain(e), link(e, .7), link(e, 1.1, { dmg: e.def.dmg * 1.2, lunge: 24, stag: 45 })] : tier() >= 1 ? [plain(e), link(e, .75)] : [plain(e)]),
    assassin: (e) => [plain(e, { lunge: 24 })],
    heavy: (e, p) => [G.blow(e, p)],
    duelist: (e) => (tier() >= 2 && random() < .45 ? [plain(e), link(e, .8)] : [plain(e)]),
    gunner: (e) => [plain(e)],
    medic: (e) => [plain(e)],
    captain: (e, p) => { const r = random(); if (p.blocking || r < .25) return [G.blow(e, p)]; if (r < .7) { const L = [link(e, 1), link(e, .7), slam(e)]; if (e.hp < e.maxHp / 2) L.splice(2, 0, link(e, .6)); return L; } return [G.blow(e, p)]; },
    veteran: (e) => (random() < .5 ? [link(e, 1), link(e, .7), link(e, 1.3, { dmg: e.def.dmg * 1.35, lunge: 34, stag: 55, name: 'slam' })] : [plain(e), link(e, .8)]),
    enforcer: (e, p) => (!p.blocking && random() < .4 ? [slam(e), slam(e)] : [G.blow(e, p)]),
  };
  const CHARGES = { brawler: 1, duelist: 1, veteran: 2, enforcer: 1, captain: 1, heavy: 2 }; // the lowest tier at which each one charges (the elites always)
  const GUARDS = { duelist: 1, veteran: 1, captain: 1 };
  const SWEEPS = { heavy: 1, enforcer: 1, captain: 1 };
  const PUNISHES = { brawler: 1, assassin: 1, duelist: 1, veteran: 1, captain: 1, enforcer: 1 };

  function guardUp(e, m, t = AI.guard.time) { e.state = 'guard'; e.t = 0; m.gmax = t; m.counter = false; m.guard = AI.guard.cd; e.atk = null; m.seq = []; }
  function stepBack(e, p, m) { const a = atan2(e.y - p.y, e.x - p.x) + (e.id & 1 ? .5 : -.5); e.vx += cos(a) * AI.step; e.vy += sin(a) * AI.step; e.cd = max(e.cd, .35); G.dust(e.x, e.y); }

  // ---- walking while chasing. Returns [x, y, speed] ----
  function chase(e, p, d, dt) {
    const E = e.def, m = M(e), r = role(e), T = tier(), elite = !!E.elite || r === 'captain', toP = atan2(p.y - e.y, p.x - e.x), ux = (p.x - e.x) / (d || 1), uy = (p.y - e.y) / (d || 1), side = e.id & 1 ? 1 : -1;
    if (r === 'anchor') return window.STORYFIGHTS.chase(e, p, d, dt, m, G); // the Salvage Enforcer of the first quest: story-fights.js
    m.seq.length = 0; m.react -= dt; m.rush -= dt; m.sweep -= dt; m.guard -= dt; m.heal -= dt; m.back -= dt; m.rolled -= dt;
    e.face = toP;
    const eye = clear(e, p);
    m.drink = p.state === 'useItem' && eye && d < max(AI.heal.range, E.gun || 0) ? m.drink + dt : 0; m.block = p.blocking ? m.block + dt : 0; if (p.state === 'dodge') m.rolled = 3;
    const punish = T >= 1 && m.drink >= AI.heal.see; // you drink in front of them: they come
    // too many blows in a row: get out, or cover up
    const H = AI.mash, now = performance.now(); m.hits = m.hits.filter((t) => now - t < H.within * 1000);
    if (m.hits.length >= (T ? H.hits : H.hits + 1) && m.react <= 0 && d < 60) { m.hits.length = 0; m.react = H.cd; if (GUARDS[r] && m.guard <= 0) { guardUp(e, m); return [0, 0, 1]; } if (!SWEEPS[r]) stepBack(e, p, m); else if (T >= 1 && free(e, p)) { begin(e, [sweep(e)]); m.sweep = AI.sweep.cd; return [0, 0, 1]; } }
    if (r === 'gunner') return gunner(e, p, d, m, eye, ux, uy, side, punish);
    if (r === 'medic' && medic(e, m)) return [0, 0, 1];
    if (GUARDS[r] && m.guard <= 0 && p.state === 'attack' && p.move && d < AI.guard.near && off(atan2(e.y - p.y, e.x - p.x), p.face) < 1 && (p.t || 0) < (p.move.wu || .1) && random() < (elite ? .6 : T >= 2 ? .5 : .3)) { guardUp(e, m); return [0, 0, 1]; }
    else if (GUARDS[r] && p.state === 'attack' && p.t < .05) m.guard = max(m.guard, .6); // it saw that one and did not answer: not on every frame of it again
    if (punish && PUNISHES[r]) e.cd = min(e.cd, 0);
    // captains and elites under half health call for help, once
    if ((r === 'captain' || E.elite) && !m.called && e.hp < e.maxHp / 2 && T >= 0) { m.called = true; if (alert(e, p, AI.call)) { G.floater(e.x, e.y - 78, 'TO ME!', '#ffb060', true); G.tell({ k: 'say', i: e.id, t: 'TO ME!', c: '#ffb060' }); } }
    const ready = e.cd <= 0 && eye && m.back <= 0, rolling = p.state === 'dodge';
    if (ready && !rolling && free(e, p)) {
      // one behind, or two close: the blow all around
      if (SWEEPS[r] && (T >= 1 || elite) && m.sweep <= 0 && d < E.reach + AI.sweep.reach && (near(e, E.reach + AI.sweep.near).length >= 2 || (p.lock !== e && off(p.face, toP + PI) > 2.2 && random() < .4))) { m.sweep = AI.sweep.cd; begin(e, [sweep(e)]); return [0, 0, 1]; }
      if (CHARGES[r] != null && (T >= CHARGES[r] || elite) && m.rush <= 0 && d > AI.rush.from && d < AI.rush.to && openRoad(e, p)) { m.rush = AI.rush.cd * (.8 + random() * .5); begin(e, r === 'duelist' || r === 'veteran' ? [rush(e, { dmg: E.dmg * 1.35 })] : [rush(e)]); return [0, 0, 1]; }
    }
    // the assassin wants your back
    if (r === 'assassin' && T >= 1 && !punish && d < 80 && d > 0) {
      const behind = off(atan2(e.y - p.y, e.x - p.x), p.face) > 1.9;
      if (!behind && m.around < 2.6 && m.back <= 0) { m.around += dt; const a = atan2(e.y - p.y, e.x - p.x), s = sin(a - p.face) >= 0 ? 1 : -1, gx = p.x + cos(a + s * .8) * 32, gy = p.y + sin(a + s * .8) * 32, q = hypot(gx - e.x, gy - e.y) || 1; return [(gx - e.x) / q, (gy - e.y) / q, 1.1]; }
    }
    if (m.back > 0) return [-ux - uy * side * .4, -uy + ux * side * .4, .9];
    const flank = T >= 2 && m.block > .7 && (r === 'brawler' || r === 'grunt' || r === 'assassin') && off(atan2(e.y - p.y, e.x - p.x), p.face) < 1.2;
    if (flank && d < 70) { const a = atan2(e.y - p.y, e.x - p.x), s = sin(a - p.face) >= 0 ? 1 : -1, gx = p.x + cos(a + s * .7) * (E.attackRange + 8), gy = p.y + sin(a + s * .7) * (E.attackRange + 8), q = hypot(gx - e.x, gy - e.y) || 1; return [(gx - e.x) / q, (gy - e.y) / q, 1]; }
    const waiting = !free(e, p), ring = E.attackRange + AI.wait;
    if (d > (waiting ? ring + 8 : E.attackRange)) return [ux, uy, punish ? AI.heal.speed : 1];
    if (ready && !waiting && !rolling) { begin(e, (combo[r] || combo.grunt)(e, p).map((a, i) => (i ? a : delayed(e, a, m)))); m.around = 0; return [0, 0, 1]; }
    if (rolling && e.cd <= 0) e.cd = .25; // it waits for you to come up rather than strike the air
    // waiting: circle, keep the ring, do not stand in each other
    let x = -uy * side, y = ux * side; const out = waiting ? max(-1, min(1, (d - ring) / 12)) : 0; x += ux * out; y += uy * out;
    for (const q of G.enemies()) if (q !== e && q.alive) { const dx = e.x - q.x, dy = e.y - q.y, k = hypot(dx, dy); if (k > 0 && k < 30) { x += dx / k; y += dy / k; } }
    const k = max(1, hypot(x, y)); return [x / k, y / k, .5];
  }

  function gunner(e, p, d, m, eye, ux, uy, side, punish) {
    const E = e.def, g = AI.gun;
    if (d < g.shove) { if (e.cd <= 0 && free(e, p)) { begin(e, [plain(e, { dmg: E.dmg * .6, reach: 26, lunge: 6 })]); return [0, 0, 1]; } return [-ux, -uy, 1]; }
    if (!eye || d > E.gun * .9) return [ux, uy, 1];
    if (punish) e.cd = min(e.cd, 0);
    if (e.cd <= 0 && free(e, p)) { G.swingNow(e, { name: 'swing', tag: 'shot', wu: windup(e), act: E.active, rec: E.recover, dmg: E.dmg, stag: 26, reach: E.gun, arc: g.arc, lunge: 0 }); return [0, 0, 1]; }
    if (d < g.keep) return [-ux - uy * side * .5, -uy + ux * side * .5, .85];
    return [-uy * side, ux * side, .4];
  }
  // a medic looks for a comrade who is hurt. true = the treatment has begun
  function medic(e, m) {
    const H = AI.medic; if (m.uses <= 0 || m.heal > 0) return false;
    let best = null; for (const q of G.enemies()) if (q !== e && q.alive && !q.def.figure && q.hp < q.maxHp * H.below && hypot(q.x - e.x, q.y - e.y) < H.range && clear(e, q) && (!best || q.hp / q.maxHp < best.hp / best.maxHp)) best = q;
    if (!best) return false; m.who = best.id; e.face = atan2(best.y - e.y, best.x - e.x);
    G.swingNow(e, { name: 'swing', tag: 'heal', wu: H.wu, act: .1, rec: .8, dmg: 0, stag: 0, reach: 0, lunge: 0 }); return true;
  }
  // ---- the moments of the state machine ----
  // the wind-up is over
  function acted(e) {
    if (!e.atk || e.atk.tag !== 'heal') return; const m = M(e), H = AI.medic, q = G.enemies().find((v) => v.id === m.who && v.alive); m.uses--; m.heal = H.cd;
    if (!q || hypot(q.x - e.x, q.y - e.y) > H.range * 1.2) return; const n = min(q.maxHp - q.hp, Math.round(q.maxHp * H.heal)); if (n <= 0) return; q.hp += n;
    G.floater(q.x, q.y - 60, '+' + n, '#7ae08a', true); G.tell({ k: 'say', i: q.id, t: '+' + n, c: '#7ae08a' }); G.tone(520, .2, 'triangle', .05, 200);
  }
  // one blow of a chain is over: the next one, or false
  function chain(e, p) { const m = e.mind; if (!m || !m.seq.length) return false; if (p.state === 'dead' || hypot(p.x - e.x, p.y - e.y) > e.def.attackRange + 46 || !clear(e, p)) { m.seq.length = 0; return false; } const a = m.seq.shift(); e.face = atan2(p.y - e.y, p.x - e.x); G.swingNow(e, a); return true; }
  // recovered: the assassin leaves, the rifleman moves on
  function rested(e) { if (!has(e)) return; const m = M(e), r = role(e); if (r === 'assassin') { m.back = .8; m.around = 0; } if (r === 'brawler' && tier() >= 1 && random() < .35) { m.back = .7; m.rush = min(m.rush, .5); } if (e.def.elite) e.cd *= .8; }
  function guarding(e, p, dt) {
    const m = M(e), A = AI.guard, to = atan2(p.y - e.y, p.x - e.x), diff = atan2(sin(to - e.face), cos(to - e.face)); e.face += max(-A.turn * dt, min(A.turn * dt, diff));
    if (m.counter && (m.gt += dt) >= .2) { G.swingNow(e, plain(e, { wu: A.counter, lunge: 22 })); m.counter = false; return; }
    if (e.t >= m.gmax) { e.state = 'chase'; e.t = 0; e.cd = min(e.cd, .3); }
  }
  // a blow on a guard, as the one who strikes sees it: from the front only a heavy blow or a weapon skill gets through, and it breaks the guard
  function guarded(t, m, dmg, stag, through) {
    const P = window.__game.player; if (through || off(atan2(P.y - t.y, P.x - t.x), t.face) > AI.guard.arc) return [dmg, stag];
    if (m.type === 'heavy' || m.type === 'skill' || m.type === 'skill2' || m.breaks) { G.floater(t.x, t.y - 78, 'GUARD BROKEN', '#ff93a4', true); return [dmg, max(stag, t.def.poise + 1)]; }
    G.floater(t.x, t.y - 78, 'blocked', '#9ab0c8'); G.tone(900, .05, 'square', .04, -300); return [max(1, Math.round(dmg * AI.guard.takes)), 0];
  }
  // somebody hurt it (on the machine that runs it)
  function hurt(e, by, stag) {
    if (!has(e)) return; const m = M(e); m.by = by; m.hits.push(performance.now());
    if (e.state === 'guard') { if (stag > 0) { e.state = 'chase'; e.t = 0; } else { m.counter = true; m.gt = 0; } }
  }
  // one has seen a pirate: whoever stands near and can see the same has too
  function alert(e, p, r) {
    let n = 0; for (const q of G.enemies()) if (q !== e && q.alive && q.state === 'idle' && has(q) && !(q.calm > 0) && q.def.detect && hypot(q.x - e.x, q.y - e.y) < r && clear(e, q)) { q.state = 'chase'; q.back = false; q.seen = { x: p.x, y: p.y }; q.lost = q.look = q.noRoad = 0; q.sore = G.sore; q.tg = e.tg; q.tgT = 0; q.cd = max(q.cd, AI.alarm.delay); G.floater(q.x, q.y - 64, '!', '#ffb060', true); n++; }
    return n;
  }
  function spotted(e, p) { if (has(e) && tier() >= 1) alert(e, p, AI.alarm.r); }
  // whom to go for: the game compares distances, this makes one pirate seem nearer or farther (smaller = liked more)
  function liking(e, id, q) {
    if (!has(e)) return 1; const m = M(e), r = role(e); let k = 1;
    if (tier() >= 1 && m.by === id) k *= .7;
    if (tier() >= 2 && (r === 'assassin' || r === 'gunner') && (q.state === 'useItem' || q.hp < q.maxHp * .4)) k *= .65;
    let n = 0; for (const v of G.enemies()) if (v !== e && v.alive && v.tg === id && v.state !== 'idle' && hypot(v.x - q.x, v.y - q.y) < 120) n++;
    return k * (1 + n * .18); // they spread over the crew instead of all taking the same one
  }
  // the warnings that are not a mark over the head: the line a rifle aims along, the ring of a blow all around
  function draw(g, e, now) {
    const a = e.atk; if (!e.alive || !a || !a.tag || (e.state !== 'windup' && e.state !== 'attack')) return; const k = min(1, e.t / a.wu), fire = e.state === 'attack';
    if (a.tag === 'shot') {
      const c = cos(e.face), s = sin(e.face); let len = 14; while (len < a.reach && window.PLACES.clear(G.place(), e.x, e.y, e.x + c * len, e.y + s * len)) len += 6;
      for (let d = 14; d < len; d += fire ? 4 : 10) { g.fillStyle = fire ? (d % 8 ? '#fff6c8' : '#ffb040') : `rgba(255,70,60,${.25 + k * .65})`; g.fillRect(Math.round((e.x + c * d) / 2) * 2, Math.round((e.y - 20 + s * d) / 2) * 2, fire ? 4 : 2, 2); }
      if (fire && !e.shotN) G.noise(.16, .12, 700); e.shotN = fire ? 1 : 0;
    } else if (a.tag[0] === 'q') window.STORYFIGHTS.warn(g, e, now);
    else if (a.tag === 'sweep') {
      const R = a.reach + 6, n = 44; g.fillStyle = fire ? '#ffe0a0' : `rgba(248,152,48,${.3 + k * .6})`;
      for (let i = 0; i < n; i++) { const v = i / n * 2 * PI; if (!fire && i / n > k) break; g.fillRect(Math.round((e.x + cos(v) * R) / 2) * 2, Math.round((e.y + sin(v) * R * .7) / 2) * 2, 2, 2); }
    }
  }
  return { init, has, role, tier, chase, acted, chain, rested, guarding, guarded, hurt, spotted, liking, draw };
})();
