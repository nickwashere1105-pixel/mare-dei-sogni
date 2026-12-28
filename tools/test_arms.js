// node tools/test_arms.js — the weapons of arms.js (Hassaikai) and their moves, in a headless browser with a clock of its own. Needs Node and Playwright with Chromium.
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
  // Takeru: Narikabura flies through everyone in its line, and not past its range
  await ev(() => window.GAME.DEV.clear()); await T.hold('takeru'); await run(1500);
  s = await state(); check('Takeru is in the hand', s.w === 'takeru' && s.skill === 'Narikabura', JSON.stringify(s));
  await T.foes([['marine', 90, 0], ['marine', 220, 8], ['marine', 140, 110], ['marine', 440, 0]]); await ready(); const z0 = (await state()).x;
  await T.key('KeyF', 50); await run(400); s = await state(); check('Narikabura waits for its wind-up', s.hp.every((v) => v === 9000) && s.clip === 'cast:take1', JSON.stringify(s));
  await run(1700); s = await state();
  check(`the arrow goes through both in line (${9000 - s.hp[0]}, ${9000 - s.hp[1]}), the pirate stays`, s.hp[0] < 9000 && s.hp[1] < 9000 && s.hp[2] === 9000 && s.hp[3] === 9000 && Math.abs(s.x - z0) < 30 && s.wcd.take1 > 6 && !s.clip, JSON.stringify(s));
  // White Snake Dash
  await T.foes([['marine', 70, 0], ['marine', 160, 14], ['marine', -90, 0], ['marine', 380, 0]]); await ready(); const d0 = (await state()).x;
  await T.key('KeyY', 50); await run(590); check('the pirate is gone while dashing', await ev(() => ARMS.gone(window.__game.player))); await run(1600); s = await state();
  check(`the dash carries across (${(s.x - d0).toFixed(0)}) and strikes those passed, once`, s.x - d0 > 140 && s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] < 1500 && s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.take2 > 14 && !s.clip, JSON.stringify(s));
  await T.hold('hassaikai'); await run(1500);
  await ev(() => window.GAME.DEV.clear()); await ready(); await T.key('KeyY', 50); await run(400); await ev(() => { const p = window.__game.player; p.state = 'move'; p.move = null; }); await run(2000); check('broken off mid-way, nothing stays', !(await state()).clip);
  check('no errors on the page', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
