// node tools/test_arms.js — the weapons of arms.js (Hassaikai) and their moves, in a headless browser with a clock of its own. Needs Node and Playwright with Chromium.
// node tools/test_arms.js online — two browsers in one room: a guest's moves on the host. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const { start } = require('./test_ope.js');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

async function main() {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  await ev(() => { window.__game.player.fruit = null; });
  await T.hold('hassaikai'); await run(1500);
  const state = () => ev(() => { const p = window.__game.player; return { clip: p.state === 'attack' && p.move.clip, st: p.st, x: p.x, wcd: { ...(p.wcd || {}) }, hp: window.__game.enemies.map((e) => e.hp), w: p.wb.w.id, kind: p.wb.kind, skill: p.wb.skill.name }; });
  const ready = () => ev(() => { const p = window.__game.player; p.wcd = {}; p.st = p.maxSt; p.state = 'move'; p.move = null; p.face = 0; p.lock = null; });
  const press = async (k, ms) => { await T.key(k, 50); await run(ms); };
  let s = await state(); check('the club is in the hand', s.w === 'hassaikai' && s.kind === 'greatsword' && s.skill === 'Thunder Bagua', JSON.stringify(s));
  // Thunder Bagua: one in the way, one at the end of the run, one behind, one far past it
  await T.foes([['brute', 70, 0], ['marine', 190, 10], ['marine', -90, 0], ['marine', 340, 0]]); await ready(); const x0 = (await state()).x, st0 = (await state()).st;
  await T.key('KeyF', 50); await run(400); s = await state(); check('Thunder Bagua waits for its wind-up', s.hp[0] === 9000 && Math.abs(s.x - x0) < 8 && s.clip === 'cast:hass1', JSON.stringify(s));
  await run(370); check('the pirate is gone while running', await ev(() => ARMS.gone(window.__game.player))); await run(1800); s = await state();
  check(`it carries the pirate across (${(s.x - x0).toFixed(0)})`, s.x - x0 > 110 && !s.clip, JSON.stringify(s));
  check(`both are struck once (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] < 1500, JSON.stringify(s));
  check('not behind, not past it; stamina and a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.st < st0 && s.wcd.hass1 > 8, JSON.stringify(s));
  const h = s.hp[0]; await ev(() => { const p = window.__game.player; p.st = p.maxSt; }); await press('KeyF', 300); check('it cannot be used again while it waits', !(await state()).clip && (await state()).hp[0] === h);
  // Ragnaraku: one under the club, one out on the shock, one far outside
  await T.foes([['brute', 45, 0], ['marine', 110, 120], ['marine', 110, -20], ['marine', 420, 0]]); await ready(); const y0 = (await state()).x;
  await T.key('KeyY', 50); await run(800); s = await state(); check('Ragnaraku lands nothing while the club goes up', s.hp.every((v) => v === 9000) && Math.abs(s.x - y0) < 8 && s.clip === 'cast:hass2', JSON.stringify(s));
  await run(2600); s = await state();
  const under = 9000 - s.hp[0], far = 9000 - s.hp[1];
  check(`the club crushes who is under it (${under}) and the shock reaches farther, weaker (${far})`, under > 0 && far > 0 && far < under * .8 && s.hp[2] < 9000, JSON.stringify(s));
  check('not past the shock; a long cooldown; it ends by itself', s.hp[3] === 9000 && s.wcd.hass2 > 18 && !s.clip, JSON.stringify(s));
  // Takeru: Raimei Hakke charges into the first one in the way and strikes that one alone
  await ev(() => window.GAME.DEV.clear()); await T.hold('takeru'); await run(1500);
  s = await state(); check('Takeru is in the hand', s.w === 'takeru' && s.skill === 'Raimei Hakke', JSON.stringify(s));
  await T.foes([['brute', 110, 0], ['marine', 190, 0], ['marine', 100, 110]]); await ready(); const z0 = (await state()).x;
  await T.key('KeyF', 50); await run(350); s = await state(); check('Raimei Hakke waits for its wind-up', s.hp.every((v) => v === 9000) && s.clip === 'cast:take1', JSON.stringify(s));
  await run(2200); s = await state();
  check(`one heavy blow on the first only (${9000 - s.hp[0]}), the charge stops there (${(s.x - z0).toFixed(0)})`, 9000 - s.hp[0] > 600 && s.hp[1] === 9000 && s.hp[2] === 9000 && s.x - z0 > 50 && s.x - z0 < 140 && s.wcd.take1 > 8 && !s.clip, JSON.stringify(s));
  await T.foes([['marine', -200, 0]]); await ready(); await T.key('KeyF', 50); await run(1700); check('a miss leaves the pirate open for longer', (await state()).clip === 'cast:take1'); await run(900); check('and then it ends', !(await state()).clip);
  // Shinsoku Hakujaku: everyone round the front and along the lane, once; nobody behind or past it
  await T.foes([['marine', 70, 0], ['marine', 40, 80], ['marine', 225, 0], ['marine', -100, 0], ['marine', 380, 0]]); await ready();
  await T.key('KeyY', 50); await run(500); s = await state(); check('the serpent waits for the wind-up', s.hp.every((v) => v === 9000) && s.clip === 'cast:take2', JSON.stringify(s));
  await run(2600); s = await state();
  check(`it takes the three in front (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not behind, not past`, s.hp.slice(0, 3).every((v) => v < 9000 && 9000 - v < 1500) && s.hp[3] === 9000 && s.hp[4] === 9000 && s.wcd.take2 > 15 && !s.clip, JSON.stringify(s));
  // Ragnir: Thorheim takes everyone round the crater, the near one hardest; nobody far off
  await ev(() => window.GAME.DEV.clear()); await T.hold('ragnir'); await run(1500);
  s = await state(); check('Ragnir is in the hand', s.w === 'ragnir' && s.skill === 'Thorheim', JSON.stringify(s));
  await T.foes([['brute', 60, 0], ['marine', 160, 50], ['marine', -90, 0], ['marine', 420, 0]]); await ready();
  await T.key('KeyF', 50); await run(900); s = await state(); check('Thorheim waits while the hammer goes up', s.hp.every((v) => v === 9000) && s.clip === 'cast:thor', JSON.stringify(s));
  let stunned = false; for (let i = 0; i < 12; i++) { await run(100); stunned = stunned || await ev(() => window.__game.enemies.some((e) => e.state === 'stagger' && e.stunFor > .5) && !window.__game.enemies.some((e) => e.iceT > 0)); } check('an ordinary enemy is stunned, none turned to ice', stunned); await run(2100); s = await state();
  const near = 9000 - s.hp[0], out2 = 9000 - s.hp[1];
  check(`the crater hits hardest (${near}), the wave reaches round (${out2}, ${9000 - s.hp[2]})`, near > out2 && out2 > 0 && s.hp[2] < 9000 && s.hp[3] === 9000 && s.wcd.thor > 24 && !s.clip, JSON.stringify(s));
  // Ragna Izuchi: everyone in one straight line ahead, far too; nobody beside it or behind
  await ev(() => window.GAME.DEV.clear()); await T.hold('ragnir'); await run(3000);
  await T.foes([['brute', 80, 0], ['marine', 250, 0], ['marine', 120, 120], ['marine', -90, 0]]); await ready();
  await T.key('KeyY', 50); await run(300); s = await state(); check('Ragna Izuchi waits for the swing', s.hp.every((v) => v === 9000) && s.clip === 'cast:izuchi', JSON.stringify(s));
  await run(2500); s = await state();
  check(`the bolt runs through the line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside or behind`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.izuchi > 16 && !s.clip, JSON.stringify(s));
  // Thunder Lance Tempo: a lance on every enemy near, on any side; nobody far off; with nobody near, straight ahead
  await ev(() => window.GAME.DEV.clear()); await T.hold('climatact'); await run(3000);
  s = await state(); check('the Clima-Tact is in the hand', s.w === 'climatact' && s.skill === 'Thunder Lance Tempo', JSON.stringify(s));
  await T.foes([['brute', 90, 0], ['marine', -140, 40], ['marine', 20, -170], ['marine', 400, 0]]); await ready();
  await T.key('KeyF', 50); await run(500); s = await state(); check('the lance waits for the cloud', s.hp.every((v) => v === 9000) && s.clip === 'cast:lance', JSON.stringify(s));
  await run(1900); s = await state();
  check(`a lance on each of the three near (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not the far one`, s.hp.slice(0, 3).every((v) => v < 9000 && 9000 - v < 700) && s.hp[3] === 9000 && s.wcd.lance > 8 && !s.clip, JSON.stringify(s));
  // Thunderbolt Tempo: everyone on the ring round her, not the middle and not far off
  await ev(() => window.GAME.DEV.clear()); await run(1000);
  await T.foes([['brute', 150, 0], ['marine', -140, 20], ['marine', 0, -90], ['marine', 30, 0], ['marine', 330, 0]]); await ready();
  await T.key('KeyY', 50); await run(600); s = await state(); check('Thunderbolt Tempo waits for the storm', s.hp.every((v) => v === 9000) && s.clip === 'cast:ring', JSON.stringify(s));
  await run(2400); s = await state();
  check(`the ring takes all round (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not the middle, not far`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp[3] === 9000 && s.hp[4] === 9000 && s.wcd.ring > 20 && !s.clip, JSON.stringify(s));
  // Devil: a plant on every enemy near, on any side; nobody far off
  await ev(() => window.GAME.DEV.clear()); await T.hold('kurokabuto'); await run(3000);
  s = await state(); check('Kuro Kabuto is in the hand', s.w === 'kurokabuto' && s.skill === 'Devil', JSON.stringify(s));
  await T.foes([['brute', 90, 0], ['marine', -140, 40], ['marine', 20, -170], ['marine', 400, 0]]); await ready();
  await T.key('KeyF', 50); await run(800); s = await state(); check('the plants bite only after the seeds have grown', s.hp.every((v) => v === 9000) && s.clip === 'cast:devil', JSON.stringify(s));
  await run(2600); s = await state();
  check(`a plant bites each of the three near (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not the far one`, s.hp.slice(0, 3).every((v) => v < 9000 && 9000 - v < 700) && s.hp[3] === 9000 && s.wcd.devil > 9 && !s.clip, JSON.stringify(s));
  // Firebird Star: the great bird goes through everyone in its road, far ones too; nobody beside it or behind
  await ev(() => window.GAME.DEV.clear()); await T.hold('kurokabuto'); await run(3000);
  await T.foes([['brute', 90, 0], ['marine', 300, 20], ['marine', 120, 150], ['marine', -90, 0]]); await ready();
  await T.key('KeyY', 50); await run(800); s = await state(); check('Firebird Star waits for the draw', s.hp.every((v) => v === 9000) && s.clip === 'cast:firebird', JSON.stringify(s));
  await run(2600); s = await state();
  check(`the bird burns everyone in its road (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside or behind`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.firebird > 18 && !s.clip, JSON.stringify(s));
  // Triple Jab: three quick stabs take whoever stands just ahead; nobody far, beside or behind
  await ev(() => window.GAME.DEV.clear()); await T.hold('mogura'); await run(3000);
  s = await state(); check('Mogura is in the hand', s.w === 'mogura' && s.skill === 'Triple Jab', JSON.stringify(s));
  await T.foes([['brute', 60, 0], ['marine', 90, 14], ['marine', 230, 0], ['marine', 20, 90], ['marine', -70, 0]]); await ready();
  await T.key('KeyF', 50); await run(150); s = await state(); check('the jabs wait for the draw back', s.hp.every((v) => v === 9000) && s.clip === 'cast:jabs', JSON.stringify(s));
  await run(1500); s = await state();
  check(`the jabs take the two just ahead (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not far, beside or behind`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.jabs > 3 && !s.clip, JSON.stringify(s));
  // Spiral Drill: she drives through everyone in one line; nobody beside it or behind
  await ev(() => window.GAME.DEV.clear()); await run(3000);
  await T.foes([['brute', 70, 0], ['marine', 220, 8], ['marine', 110, 110], ['marine', -80, 0]]); await ready();
  const from = await ev(() => window.__game.player.x);
  await T.key('KeyY', 50); await run(300); s = await state(); check('Spiral Drill waits for the draw back', s.hp.every((v) => v === 9000) && s.clip === 'cast:drill', JSON.stringify(s));
  await run(1800); s = await state(); const moved = await ev(() => window.__game.player.x) - from;
  check(`the drill takes the line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside or behind, and carries her ${Math.round(moved)}`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp[2] === 9000 && s.hp[3] === 9000 && moved > 60 && s.wcd.drill > 9 && !s.clip, JSON.stringify(s));
  // Seastone Thrust: one stab through whoever stands in a narrow line; nobody far, beside or behind
  await ev(() => window.GAME.DEV.clear()); await T.hold('jitte'); await run(3000);
  s = await state(); check('the jitte is in the hand', s.w === 'jitte' && s.skill === 'Seastone Thrust', JSON.stringify(s));
  await T.foes([['brute', 60, 0], ['marine', 120, 8], ['marine', 260, 0], ['marine', 80, 90], ['marine', -70, 0]]); await ready();
  await T.key('KeyF', 50); await run(150); s = await state(); check('the thrust waits for the draw back', s.hp.every((v) => v === 9000) && s.clip === 'cast:seastone', JSON.stringify(s));
  await run(1400); s = await state();
  check(`the thrust takes the two in line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not far, beside or behind`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.seastone > 5 && !s.clip, JSON.stringify(s));
  // Tidal Swing: everyone round her, behind too; nobody far off
  await ev(() => window.GAME.DEV.clear()); await run(3000);
  await T.foes([['brute', 80, 0], ['marine', -90, 0], ['marine', 0, 60], ['marine', 260, 0]]); await ready();
  await T.key('KeyY', 50); await run(250); s = await state(); check('Tidal Swing waits for the draw back', s.hp.every((v) => v === 9000) && s.clip === 'cast:tidal', JSON.stringify(s));
  await run(1700); s = await state();
  check(`the swing takes all three round her (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not the far one`, s.hp.slice(0, 3).every((v) => v < 9000 && 9000 - v < 700) && s.hp[3] === 9000 && s.wcd.tidal > 9 && !s.clip, JSON.stringify(s));
  // Iron Swing: everyone in front, high and low; nobody behind or far off
  await ev(() => window.GAME.DEV.clear()); await T.hold('alvidamace'); await run(3000);
  s = await state(); check('the iron mace is in the hand', s.w === 'alvidamace' && s.skill === 'Iron Swing', JSON.stringify(s));
  await T.foes([['brute', 70, 0], ['marine', 30, -70], ['marine', 40, 70], ['marine', -80, 0], ['marine', 220, 0]]); await ready();
  await T.key('KeyF', 50); await run(200); s = await state(); check('the swing waits for the mace to go back', s.hp.every((v) => v === 9000) && s.clip === 'cast:ironswing', JSON.stringify(s));
  await run(1500); s = await state();
  check(`the swing takes the three in front (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not behind, not far`, s.hp.slice(0, 3).every((v) => v < 9000 && 9000 - v < 900) && s.hp[3] === 9000 && s.hp[4] === 9000 && s.wcd.ironswing > 5 && !s.clip, JSON.stringify(s));
  // Iron Twister: everyone round her, behind too; nobody far off
  await ev(() => window.GAME.DEV.clear()); await run(3000);
  await T.foes([['brute', 80, 0], ['marine', -90, 0], ['marine', 0, 60], ['marine', 260, 0]]); await ready();
  await T.key('KeyY', 50); await run(200); s = await state(); check('Iron Twister waits for the draw back', s.hp.every((v) => v === 9000) && s.clip === 'cast:twister', JSON.stringify(s));
  await run(1900); s = await state();
  check(`the twister takes all three round her (${s.hp.slice(0, 3).map((v) => 9000 - v)}), not the far one`, s.hp.slice(0, 3).every((v) => v < 9000 && 9000 - v < 1000) && s.hp[3] === 9000 && s.wcd.twister > 9 && !s.clip, JSON.stringify(s));
  // Golden Bolt: everyone along the bolt, far too; nobody beside it or behind
  await ev(() => window.GAME.DEV.clear()); await T.hold('nonosama'); await run(3000);
  s = await state(); check('the golden staff is in the hand', s.w === 'nonosama' && s.skill === 'Golden Bolt', JSON.stringify(s));
  await T.foes([['brute', 80, 0], ['marine', 260, 18], ['marine', 100, 120], ['marine', -80, 0], ['marine', 420, 0]]); await ready();
  await T.key('KeyF', 50); await run(200); s = await state(); check('the bolt waits for the gathering', s.hp.every((v) => v === 9000) && s.clip === 'cast:goldbolt', JSON.stringify(s));
  await run(1500); s = await state();
  check(`the bolt takes the two along it (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.goldbolt > 6 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 160, 0], ['marine', 190, 50], ['marine', 40, 0], ['marine', 340, 0], ['marine', -160, 0]]); await ready();
  await T.key('KeyY', 50); await run(500); s = await state(); check('the sky move waits for the call', s.hp.every((v) => v === 9000) && s.clip === 'cast:goldsky', JSON.stringify(s));
  await run(1800); s = await state();
  check(`the pillar takes the two under it (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not short, past or behind`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.goldsky > 12 && !s.clip, JSON.stringify(s));
  await T.hold('sabopipe'); await run(1500);
  s = await state(); check('the pipe is in the hand', s.w === 'sabopipe' && s.skill === 'Pipe Storm', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 70, 0], ['marine', 110, 30], ['marine', 40, 100], ['marine', -70, 0], ['marine', 300, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the storm takes the two in front (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.pipestorm > 5 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 90, 0], ['marine', 220, 60], ['marine', 40, 110], ['marine', -80, 0], ['marine', 400, 0]]); await ready();
  await T.key('KeyY', 50); await run(2200); s = await state();
  check(`the crescent takes the two it flies over (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.pipegale > 8 && !s.clip, JSON.stringify(s));
  await T.hold('kumadoristaff'); await run(1500);
  s = await state(); check('the ringed staff is in the hand', s.w === 'kumadoristaff' && s.skill === 'Spiral Thrust', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 70, 0], ['marine', 180, 10], ['marine', 90, 80], ['marine', -70, 0], ['marine', 340, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the thrust pierces the two in line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.kspiral > 6 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 70, 0], ['marine', 110, 60], ['marine', 10, 130], ['marine', -70, 0], ['marine', 340, 0]]); await ready();
  await T.key('KeyY', 50); await run(2200); s = await state();
  check(`the waves reach the two in front (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.kchime > 10 && !s.clip, JSON.stringify(s));
  await T.hold('onitake'); await run(1500);
  s = await state(); check('the bamboo is in the hand', s.w === 'onitake' && s.skill === 'Demon Sweep', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 80, 0], ['marine', 20, -70], ['marine', -90, 20], ['marine', 220, 0], ['marine', 0, 200]]); await ready();
  await T.key('KeyF', 50); await run(1900); s = await state();
  check(`the sweep takes the one ahead and the one to the side (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.onisweep > 7 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 96, 0], ['marine', 130, 60], ['marine', -40, 0], ['marine', 280, 0], ['marine', 0, 190]]); await ready();
  await T.key('KeyY', 50); await run(2400); s = await state();
  check(`the blow takes the two under it (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.onicrush > 12 && !s.clip, JSON.stringify(s));
  await T.hold('daisenso'); await run(1500);
  s = await state(); check('the war spear is in the hand', s.w === 'daisenso' && s.skill === 'Blast Wheel', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 80, 0], ['marine', -80, 0], ['marine', 200, 0], ['marine', 0, 160]]); await ready();
  await T.key('KeyF', 50); await run(2000); s = await state();
  check(`the wheel takes the ones ahead and behind (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not past it`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.blastwheel > 8 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 110, 0], ['marine', 140, 45], ['marine', -60, 0], ['marine', 300, 0], ['marine', 0, 150]]); await ready();
  await T.key('KeyY', 50); await run(2400); s = await state();
  check(`the blast takes the one struck and the one beside it (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.pointblank > 12 && !s.clip, JSON.stringify(s));
  await T.hold('fukaboshi'); await run(1500);
  s = await state(); check('the golden trident is in the hand', s.w === 'fukaboshi' && s.skill === 'Maelstrom', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 80, 0], ['marine', -80, 0], ['marine', 220, 0], ['marine', 0, 160]]); await ready();
  await T.key('KeyF', 50); await run(2000); s = await state();
  check(`the whirlpool takes the ones ahead and behind (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not past it`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.maelstrom > 8 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 130, 0], ['marine', 160, 50], ['marine', -50, 0], ['marine', 320, 0], ['marine', 0, 170]]); await ready();
  await T.key('KeyY', 50); await run(2500); s = await state();
  check(`the sea falls on the two under it (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.seafall > 12 && !s.clip, JSON.stringify(s));
  await T.hold('beckman'); await run(1500);
  s = await state(); check('the rifle is in the hand', s.w === 'beckman' && s.skill === 'Piercing Shot', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 90, 0], ['marine', 260, 6], ['marine', 100, 80], ['marine', -70, 0], ['marine', 440, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the shot goes through the two in line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.longshot > 6 && !s.clip, JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 100, 0], ['marine', 140, 55], ['marine', -70, 0], ['marine', 330, 0], ['marine', 0, 120]]); await ready();
  await T.key('KeyY', 50); await run(2000); s = await state();
  check(`the fan takes the two in front (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.volley > 8 && !s.clip, JSON.stringify(s));
  await T.hold('izopistol'); await run(1500);
  s = await state(); check('a pistol of Izo is in the hand', s.w === 'izopistol' && s.skill === 'Ricochet', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 100, 0], ['marine', 160, 80], ['marine', 90, 150], ['marine', -200, 0], ['marine', 520, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the ball leaps from one to the next (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not to the far ones`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.ricochet > 5 && !s.clip, JSON.stringify(s));
  await T.hold('izopistol'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 130, 0], ['marine', 220, 0], ['marine', 80, 130]]); await ready();
  await T.key('KeyY', 50); await run(1800); s = await state();
  check(`the weaving shots strike the first in the line (${9000 - s.hp[0]}) and no other`, s.hp[0] < 9000 && s.hp[1] === 9000 && s.hp[2] === 9000 && s.wcd.weave > 9 && !s.clip, JSON.stringify(s));
  await T.hold('mr4bat'); await run(1500);
  s = await state(); check('the bat of Mr. 4 is in the hand', s.w === 'mr4bat' && s.skill === 'Punk Knock', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['brute', 160, 0], ['marine', 165, -52], ['marine', 165, 46], ['marine', -160, 0], ['marine', 430, 0]]); await ready();
  await T.key('KeyF', 50); await run(1900); s = await state();
  check(`the flight of bombs strikes all in the fan (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not behind or far off`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.punkknock > 8 && !s.clip, JSON.stringify(s));
  await T.hold('mr4bat'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 150, 0], ['marine', 180, 30], ['marine', -90, 0], ['marine', 380, 0]]); await ready();
  const rushed = (await state()).x; await T.key('KeyY', 50); await run(1900); s = await state();
  check(`the charge rushes in (${Math.round(s.x - rushed)}) and swings (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not behind or far off`, s.x - rushed > 80 && s.x - rushed < 145 && s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.cleanup > 9 && !s.clip, JSON.stringify(s));
  await T.hold('kalifawhip'); await run(1500);
  s = await state(); check('the whip of Kalifa is in the hand', s.w === 'kalifawhip' && s.skill === 'Thorn Whirl', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 70, 0], ['marine', -80, 0], ['marine', 0, 60], ['marine', 220, 0], ['marine', -230, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the whirl strikes all round (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not the far ones`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.whirl > 6 && !s.clip, JSON.stringify(s));
  await T.hold('kalifawhip'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 90, 45], ['marine', 90, -45], ['marine', 180, 0], ['marine', -90, 0], ['marine', 330, 0]]); await ready();
  await T.key('KeyY', 50); await run(1900); s = await state();
  check(`the three lashes take all they close on (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not behind or far off`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.cage > 9 && !s.clip, JSON.stringify(s));
  await T.hold('sadiwhip'); await run(1500);
  s = await state(); check('the whip of Sadi is in the hand', s.w === 'sadiwhip' && s.skill === 'Red Storm', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 172, -66], ['marine', 150, 3], ['marine', 165, 62], ['marine', -90, 0], ['marine', 340, 0]]); await ready();
  await T.key('KeyF', 50); await run(1900); s = await state();
  check(`the flurry of lashes takes a wide front (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not behind or far off`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.flurry > 7 && !s.clip, JSON.stringify(s));
  await T.hold('sadiwhip'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 90, 0], ['marine', 200, 0], ['marine', 110, 100], ['marine', -90, 0], ['marine', 340, 0]]); await ready();
  await T.key('KeyY', 50); await run(1900); s = await state();
  check(`the viper strikes all in its line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or far off`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.viper > 9 && !s.clip, JSON.stringify(s));
  await T.hold('ironfist'); await run(1500);
  s = await state(); check('the iron knuckles are on the hands', s.w === 'ironfist' && s.skill === 'Iron Quake', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 70, 0], ['marine', -55, 0], ['marine', 10, 45], ['marine', 220, 0], ['marine', -230, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the quake takes those all round (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not the far ones`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.quake > 6 && !s.clip, JSON.stringify(s));
  await T.hold('ironfist'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 90, 0], ['marine', 170, 36], ['marine', 70, 90], ['marine', -90, 0], ['marine', 340, 0]]); await ready();
  await T.key('KeyY', 50); await run(1900); s = await state();
  check(`the cannon takes its widening lane (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or far off`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.cannon > 9 && !s.clip, JSON.stringify(s));
  await T.hold('ganfalllance'); await run(1500);
  s = await state(); check('the lance of Gan Fall is in the hand', s.w === 'ganfalllance' && s.skill === 'Sky Whirlwind', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 70, 0], ['marine', 180, 14], ['marine', 110, 100], ['marine', -90, 0], ['marine', 360, 0]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the whirlwind bores through all in its line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not beside, behind or far off`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.gale > 6 && !s.clip, JSON.stringify(s));
  await T.hold('ganfalllance'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 130, 0], ['marine', 160, 30], ['marine', 30, 0], ['marine', -90, 0], ['marine', 330, 0]]); await ready();
  await T.key('KeyY', 50); await run(2000); s = await state();
  check(`the dive comes down out ahead (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), passing over the one beside, not behind or far off`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.dive > 10 && !s.clip, JSON.stringify(s));
  await T.hold('gintonfa'); await run(1500);
  s = await state(); check("Gin's tonfas are in the hand", s.w === 'gintonfa' && s.skill === 'Man-Demon Whirl', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 70, 0], ['marine', -70, 0], ['marine', 0, 60], ['marine', 220, 0], ['marine', 0, -180]]); await ready();
  await T.key('KeyF', 50); await run(1800); s = await state();
  check(`the whirl takes those all round (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not the far ones`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.whirlballs > 6 && !s.clip, JSON.stringify(s));
  await T.hold('gintonfa'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 96, 0], ['marine', 130, 30], ['marine', -90, 0], ['marine', 270, 0], ['marine', 90, 150]]); await ready();
  await T.key('KeyY', 50); await run(1900); s = await state();
  check(`the smash crushes those where it lands (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not behind, beside or far off`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.demonsmash > 9 && !s.clip, JSON.stringify(s));
  await T.hold('burnbazooka'); await run(1500);
  s = await state(); check("Wyper's bazooka is in the hand", s.w === 'burnbazooka' && s.skill === 'Burn Shell', JSON.stringify(s));
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 160, 0], ['marine', 190, 36], ['marine', 40, 0], ['marine', -90, 0], ['marine', 340, 0]]); await ready();
  await T.key('KeyF', 50); await run(1900); s = await state();
  check(`the shell bursts far out (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), not on the one close by, behind or past`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp.slice(2).every((v) => v === 9000) && s.wcd.burstshell > 7 && !s.clip, JSON.stringify(s));
  await T.hold('burnbazooka'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await T.foes([['marine', 165, 0], ['marine', 155, 68], ['marine', 155, -68], ['marine', -90, 0], ['marine', 40, 0]]); await ready();
  await T.key('KeyY', 50); await run(1900); s = await state();
  check(`the three shells burst across the fan (${9000 - s.hp[0]}, ${9000 - s.hp[1]}, ${9000 - s.hp[2]}), not behind or close by`, s.hp.slice(0, 3).every((v) => v < 9000) && s.hp.slice(3).every((v) => v === 9000) && s.wcd.tripleshell > 9 && !s.clip, JSON.stringify(s));
  await T.hold('hassaikai'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await ready(); await T.key('KeyY', 50); await run(400); await ev(() => { const p = window.__game.player; p.state = 'move'; p.move = null; }); await run(2000); check('broken off mid-way, nothing stays', !(await state()).clip);
  check('no errors on the page', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}
async function online() {
  const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
  const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
  const S = await new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9137, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9137, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await H.page.evaluate(() => { window.__clips = []; setInterval(() => { const q = [...window.__game.mates.values()][0]; if (q && q.move) window.__clips.push(q.move.clip); }, 30); });
  for (const [weapon, moves] of [['hassaikai', [['KeyF', 'cast:hass1', 70, 3500], ['KeyY', 'cast:hass2', 45, 4500]]], ['takeru', [['KeyF', 'cast:take1', 110, 3500], ['KeyY', 'cast:take2', 70, 4000]]], ['ragnir', [['KeyF', 'cast:thor', 60, 4500], ['KeyY', 'cast:izuchi', 200, 4000]]], ['climatact', [['KeyF', 'cast:lance', 120, 3800], ['KeyY', 'cast:ring', 150, 4200]]], ['kurokabuto', [['KeyF', 'cast:devil', 120, 3000], ['KeyY', 'cast:firebird', 150, 3500]]], ['mogura', [['KeyF', 'cast:jabs', 70, 2500], ['KeyY', 'cast:drill', 70, 2500]]], ['jitte', [['KeyF', 'cast:seastone', 70, 2500], ['KeyY', 'cast:tidal', 70, 2500]]], ['alvidamace', [['KeyF', 'cast:ironswing', 70, 2500], ['KeyY', 'cast:twister', 70, 2800]]], ['nonosama', [['KeyF', 'cast:goldbolt', 200, 2500], ['KeyY', 'cast:goldsky', 160, 3000]]], ['sabopipe', [['KeyF', 'cast:pipestorm', 70, 2800], ['KeyY', 'cast:pipegale', 180, 2800]]], ['kumadoristaff', [['KeyF', 'cast:kspiral', 150, 2500], ['KeyY', 'cast:kchime', 130, 2800]]], ['onitake', [['KeyF', 'cast:onisweep', 80, 2500], ['KeyY', 'cast:onicrush', 100, 2800]]], ['daisenso', [['KeyF', 'cast:blastwheel', 80, 2800], ['KeyY', 'cast:pointblank', 100, 2800]]], ['fukaboshi', [['KeyF', 'cast:maelstrom', 80, 2800], ['KeyY', 'cast:seafall', 130, 2800]]], ['beckman', [['KeyF', 'cast:longshot', 200, 2500], ['KeyY', 'cast:volley', 110, 2500]]], ['izopistol', [['KeyF', 'cast:ricochet', 130, 2500], ['KeyY', 'cast:weave', 130, 2500]]], ['mr4bat', [['KeyF', 'cast:punkknock', 140, 2500], ['KeyY', 'cast:cleanup', 140, 2500]]], ['kalifawhip', [['KeyF', 'cast:whirl', 70, 2500], ['KeyY', 'cast:cage', 120, 2500]]], ['sadiwhip', [['KeyF', 'cast:flurry', 140, 2500], ['KeyY', 'cast:viper', 140, 2500]]], ['ironfist', [['KeyF', 'cast:quake', 60, 2500], ['KeyY', 'cast:cannon', 120, 2500]]], ['ganfalllance', [['KeyF', 'cast:gale', 130, 2500], ['KeyY', 'cast:dive', 120, 2500]]], ['gintonfa', [['KeyF', 'cast:whirlballs', 70, 2500], ['KeyY', 'cast:demonsmash', 90, 2500]]], ['burnbazooka', [['KeyF', 'cast:burstshell', 150, 2500], ['KeyY', 'cast:tripleshell', 150, 2500]]]]) {
    await J.page.evaluate((w) => { window.__game.player.fruit = null; const u = window.GAME.inv.add(w, 1); window.GAME.equipSlot('main', typeof u === 'object' ? u.uid : u); }, weapon); await wait(1200);
    for (const [k, clip, dx, ms] of moves) {
      if (process.env.ONLY && !process.env.ONLY.split(',').includes(clip)) continue;
      await H.page.evaluate((d) => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + d, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; window.__clips.length = 0; }, dx); await wait(900);
      await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.lock = null; p.st = p.maxSt; p.wcd = {}; p.state = 'move'; p.move = null; });
      await J.page.keyboard.down(k); await wait(90); await J.page.keyboard.up(k); await wait(ms);
      const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
      check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
    }
  }
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
(process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
