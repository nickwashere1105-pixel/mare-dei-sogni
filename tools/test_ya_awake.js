// node tools/test_ya_awake.js — the Arrow Awakening, in a headless browser with a clock of its own (the one of tools/test_ito.js)
'use strict';
const { start } = require('./test_ito.js');
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
(async () => {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  const info = () => ev(() => { const p = window.__game.player; return { awake: p.awake || 0, cd: p.awakeCd || 0, clip: p.state === 'attack' && p.move.clip, fcd: p.fcd[0], nets: window.FRUITKIT && 0, hp: window.__game.enemies.map((e) => Math.round(e.maxHp - e.hp)), at: window.__game.enemies.map((e) => [Math.round(e.x - p.x), Math.round(e.y - p.y)]) }; });
  const calm = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; p.face = 0; p.lock = null; });
  await ev(() => { const g = window.__game, p = g.player; p.fruit = null; g.eatFruit('ya'); window.COMBAT.RULES.brace.on = false; }); await run(1000);
  await calm(); await T.key('KeyG', 80); await run(200); let a = await info(); check('below full mastery G does not awaken', !a.awake, JSON.stringify(a));
  await ev(() => { window.__game.player.tf.max = true; }); await calm(); await T.key('KeyG', 80); await run(800); a = await info(); check('at full mastery G awakens', a.awake > 18, JSON.stringify(a));
  await calm(); await T.foes([['marine', 62, 6], ['marine', -110, -40], ['marine', 420, 0]]); await ev(() => { for (const e of window.__game.enemies) e.def = { ...e.def, evade: null, speed: 0 }; }); const before = (await info()).at;
  await T.key('KeyZ', 50); await run(200); a = await info(); check('awake, Z is the network', a.clip === 'cast:yanet' && a.hp.every((h) => !h), JSON.stringify(a));
  await run(900); const early = await info(); check('it catches those on the arrows, not those far off', early.hp[0] > 0 && early.hp[1] > 0 && early.hp[2] === 0, JSON.stringify(early));
  const path = [early.at]; for (let i = 0; i < 4; i++) { await run(500); path.push((await info()).at); }
  const moved = (i) => path.slice(1).reduce((s, q, k) => s + Math.hypot(q[i][0] - path[k][i][0], q[i][1] - path[k][i][1]), 0);
  check('the caught are carried along the arrows', moved(0) > 90 && moved(1) > 90, JSON.stringify([before, path]));
  check('and never off the network', path.every((q) => [0, 1].every((i) => Math.hypot(q[i][0], q[i][1] / .7) < 215)), JSON.stringify(path));
  a = await info(); check('it goes on cutting them', a.hp[0] > early.hp[0] && a.hp[1] > early.hp[1], JSON.stringify([early.hp, a.hp])); check('it has a cooldown', a.fcd > 5, JSON.stringify(a));
  await run(3500); const end = await info(); await run(1500); a = await info(); check('it ends and lets go', a.hp.join() === end.hp.join() && await ev(() => !window.__game.enemies.some((e) => e.marks && e.marks.ya_net)), JSON.stringify([end, a]));
  await calm(); await T.foes([['marine', 70, 0], ['marine', 160, 0], ['marine', -90, 0]]); await ev(() => { for (const e of window.__game.enemies) e.def = { ...e.def, evade: null, speed: 0 }; });
  await T.key('KeyX', 50); await run(200); a = await info(); check('awake, X is the giant limbs', a.clip === 'cast:yagiant' && a.hp.every((h) => !h), JSON.stringify(a));
  await run(700); const one = (await info()).hp; check('the punches land ahead, not behind', one[0] > 0 && one[2] === 0, JSON.stringify(one));
  await run(1100); const two = (await info()).hp; check('the drill goes farther', two[1] > one[1], JSON.stringify([one, two]));
  await run(3000); a = await info(); check('and it goes on to the last arrows', a.hp[0] > two[0] && a.hp[1] > two[1] && a.hp[2] === 0 && !a.clip, JSON.stringify([two, a]));
  await calm(); await T.foes([['marine', 90, 0], ['marine', 500, -60], ['marine', -200, -180]]); await ev(() => { for (const e of window.__game.enemies) { e.def = { ...e.def, evade: null, speed: 0 }; e.hp = e.maxHp = 9000; } });
  await T.key('KeyC', 50); await run(300); a = await info(); check('awake, C is the bombardment, and nothing is hurt yet', a.clip === 'cast:yasky' && a.hp.every((h) => !h), JSON.stringify(a));
  await run(2900); const mid = await info(); check('you are free while the arrows fall, and they reach the whole island', !mid.clip && mid.hp.every((h) => h > 0), JSON.stringify(mid));
  await run(1900); const late = await info(); await run(1400); a = await info(); check('then the colossal arrow strikes harder than any wave', a.hp.every((h, i) => h - late.hp[i] > 200), JSON.stringify([late, a]));
  await run(2500); check('and it is over', await ev(() => !window.__game.player.yaSky) && a.fcd >= 0);
  await ev(() => { window.__game.player.awake = 0.5; }); await run(1200); a = await info(); check('the awakening ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
  await calm(); await T.key('KeyZ', 50); await run(150); check('afterwards Z is Snare Shaft again', (await info()).clip === 'cast:yaz');
  check('no errors in the game', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
