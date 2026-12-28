// Murakumogiri: the item, the weapon chest, and what its two moves strike. node tools/test_mura.js
const { start } = require('./test_ope.js');
(async () => {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${name} ${x}`); };
  await ev(() => { window.__game.player.fruit = null; });
  await T.hold('murakumogiri'); await run(2000);
  ok('it is held', await ev(() => window.__game.player.wb && window.SWORDS.of('murakumogiri').length === 2));
  const lost = () => ev(() => window.__game.enemies.map((e) => Math.round(9000 - e.hp)));
  await T.foes([['marine', 120, 0], ['marine', 300, 40], ['marine', -90, 0]]); await ev(() => { window.__game.player.face = 0; }); await run(300);
  await T.key('f'); await run(2200);
  let L = await lost(); ok('Quakebreaker strikes near and far ahead', L[0] > 0 && L[1] > 0, L); ok('and nothing behind', L[2] === 0);
  await run(4000); await T.foes([['marine', 90, 0], ['marine', -230, 0], ['marine', 760, 0]]); await run(300);
  await T.key('y'); await run(1500); L = await lost(); ok("World's Collapse has not struck during the raise", L.every((v) => v === 0), L);
  await run(700); const first = await lost(); ok('the blow strikes the near one first', first[0] > 0 && first[1] === 0, first);
  await run(1800); L = await lost(); ok('later stages strike it again', L[0] > first[0], L); ok('and reach the one far behind', L[1] > 0); ok('but not the one out of range', L[2] === 0);
  ok('no errors', T.errors.length === 0, T.errors);
  console.log(`${pass} passed, ${fail} failed`); await T.close(); process.exit(fail ? 1 : 0);
})();
