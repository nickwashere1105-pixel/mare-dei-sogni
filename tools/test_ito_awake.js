// node tools/test_ito_awake.js — the String Awakening, in a headless browser with a clock of its own (see tools/test_ito.js)
'use strict';
const { start } = require('./test_ito.js');
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
(async () => {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  const info = () => ev(() => { const p = window.__game.player; return { awake: p.awake || 0, cd: p.awakeCd || 0, clip: p.state === 'attack' && p.move.clip, sky: p.itoG || 0, link: p.itoLink || 0, fcd: p.fcd[0], hp: window.__game.enemies.map((e) => Math.round(e.maxHp - e.hp)) }; });
  const calm = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; p.face = 0; p.lock = null; p.itoG = 0; p.itoLink = 0; p.itoLast = null; });
  const master = (on) => ev((on) => { window.__game.player.tf.max = on; window.COMBAT.RULES.brace.on = false; }, on);
  await master(false); await calm(); await T.key('KeyG', 80); await run(100); let a = await info(); check('below full mastery the key is Sky Path at once', a.clip === 'cast:itosky', JSON.stringify(a));
  await run(2000); await master(true); await calm(); await T.key('KeyG', 80); await run(200); a = await info(); check('at full mastery a tap is still Sky Path', a.clip === 'cast:itosky' && !a.awake, JSON.stringify(a));
  await run(2000); await calm(); await T.key('KeyG', 900); await run(300); a = await info(); check('holding the key awakens, without Sky Path', a.awake > 18 && !a.sky, JSON.stringify(a));
  await run(500); await calm(); await T.foes([['marine', 110, 0], ['marine', 150, 30], ['marine', -90, 0], ['marine', 320, 0]]); await T.key('KeyZ', 50); await run(200); a = await info(); check('awake, Z is the nest', a.clip === 'cast:itoweb', JSON.stringify(a));
  await run(350); const first = (await info()).hp; await run(900); a = await info(); check('it cuts those inside its patch, not behind or far off', a.hp[0] > 0 && a.hp[1] > 0 && a.hp[2] === 0 && a.hp[3] === 0, JSON.stringify(a));
  check('three cuts: it goes on hurting', a.hp[0] > first[0] && first[0] > 0, JSON.stringify([first, a.hp]));
  check('one link of the chain for the whole nest', a.link === 1, JSON.stringify(a));
  check('it has a cooldown', a.fcd > 5, JSON.stringify(a));
  await calm(); await T.foes([['marine', 120, 0], ['marine', 190, 60], ['marine', -90, 0], ['marine', 320, 0]]); await T.key('KeyX', 50); await run(200); a = await info(); check('awake, X is God Thread', a.clip === 'cast:itogod' && a.hp.every((h) => !h), JSON.stringify(a));
  await run(550); const one = (await info()).hp; await run(900); a = await info(); check('it spears those ahead, not behind or too far', a.hp[0] > 0 && a.hp[1] > 0 && a.hp[2] === 0 && a.hp[3] === 0, JSON.stringify(a));
  check('again and again, one chain link', a.hp[0] > one[0] && one[0] > 0 && a.link === 1 && a.fcd === 0, JSON.stringify([one, a]));
  await ev(() => { window.__game.player.awake = 0.5; }); await run(1200); a = await info(); check('it ends and the wait starts', !a.awake && a.cd > 55 && a.fcd === 0, JSON.stringify(a));
  await calm(); await T.key('KeyG', 80); await run(150); check('during the wait the key is Sky Path at once', (await info()).clip === 'cast:itosky');
  await run(2000); await calm(); await T.key('KeyZ', 50); await run(150); check('afterwards Z is Bullet Thread again', (await info()).clip === 'cast:itobullet');
  check('no errors in the game', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
