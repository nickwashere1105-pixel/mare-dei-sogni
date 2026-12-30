// node tools/test_ope_awake.js — the Ope Awakening, in a headless browser with a clock of its own (see tools/test_ope.js)
'use strict';
const { start } = require('./test_ope.js');
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
(async () => {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  const info = () => ev(() => { const p = window.__game.player; return { awake: p.awake || 0, cd: p.awakeCd || 0, clip: p.state === 'attack' && p.move.clip, room: !!p.rm, fcd: p.fcd[0], hp: window.__game.enemies.map((e) => Math.round(e.maxHp - e.hp)) }; });
  const calm = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; p.face = 0; p.lock = null; });
  const master = (on) => ev((on) => { window.__game.player.tf.max = on; }, on);
  await master(false); await T.key('KeyG', 900); await run(2500); let a = await info(); check('without full mastery it does not awaken', !a.awake, JSON.stringify(a));
  await T.key('KeyG', 80); await run(1500); check('a tap closes the ROOM again', !(await info()).room);
  await master(true); await T.key('KeyG', 80); await run(2500); a = await info(); check('a tap only opens the ROOM', a.room && !a.awake, JSON.stringify(a));
  await T.key('KeyG', 80); await run(1500); await calm(); await T.key('KeyG', 900); await run(400); a = await info(); check('holding the key awakens', a.awake > 18, JSON.stringify(a));
  await run(2000); await T.foes([['marine', 100, 0], ['marine', 220, 10], ['marine', -90, 0], ['marine', 150, -120]]); await T.key('KeyZ', 50); await run(200); a = await info(); check('awake, Z is Anesthesia', a.clip === 'cast:opeanes', JSON.stringify(a));
  await run(900); a = await info(); check('the blade takes those in line, not behind or to the side', a.hp[0] > 0 && a.hp[1] > 0 && a.hp[2] === 0 && a.hp[3] === 0, JSON.stringify(a));
  check('it has a cooldown', a.fcd > 5, JSON.stringify(a));
  await calm(); await T.foes([['marine', 120, 0], ['marine', -90, 20], ['marine', 60, -110], ['marine', 260, 0]]); await T.key('KeyX', 50); await run(200); a = await info(); check('awake, X is Shock Wille', a.clip === 'cast:opeshock', JSON.stringify(a));
  await run(1400); a = await info(); check('the lightning strikes all round, not past its reach', a.hp[0] > 0 && a.hp[1] > 0 && a.hp[2] > 0 && a.hp[3] === 0, JSON.stringify(a));
  await ev(() => { window.__game.player.awake = 0.5; }); await run(1200); a = await info(); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
  await calm(); await T.key('KeyG', 900); await run(400); check('it can not be awakened again before the wait is over', !(await info()).awake);
  await run(2000); await calm(); await T.key('KeyZ', 50); await run(200); check('afterwards Z is Shambles again', (await info()).clip !== 'cast:opeanes');
  check('no errors in the game', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
