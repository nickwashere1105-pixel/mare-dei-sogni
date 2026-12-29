// node tools/test_azure_load.js — the drawings of the Full Dragon over a slow line: the dragon shows as soon as the first four files are in, not after all 28.
'use strict';
const { start } = require('./test_ope.js');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
(async () => {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  // every file waits until the test lets it through
  const held = [], asked = [];
  await page.route(/\/art\/azure\//, (r) => { const n = r.request().url().split('/').pop().split('.')[0]; asked.push(n); held.push({ n, go: () => r.fallback() }); });
  const release = async (names) => { for (let i = 0; i < 100 && names.length; i++) { for (const h of held.filter((h) => names.includes(h.n))) { held.splice(held.indexOf(h), 1); names.splice(names.indexOf(h.n), 1); await h.go(); } await wait(50); await run(20); } };
  await ev(() => { const p = window.__game.player; p.fruit = null; window.__game.eatFruit('seiryu'); p.tf.dragon = p.tf.azure = p.tf.hybrid = p.tf.seiryu = true; const F = window.COMBAT.FRUITS.seiryu; for (const k of ['seiryu', F.hybrid.key, F.full.key]) p.mastery[k] = 99999; });
  await T.hold('unarmed'); await ev(() => { window.__shown = []; const show = window.AZART.show; window.AZART.show = (ctx, p, w, o) => { const r = show(ctx, p, w, o); window.__shown.push(r ? p.azF && p.azF[0].id.replace(/-?\d.*$/, '') : null); return r; }; });
  await ev(() => { const p = window.__game.player; p.form = 'hybrid'; p.st = p.maxSt; p.formCd = 0; }); await run(300); await T.key('KeyG', 700); await run(600); await wait(200);
  check('the standing, walking, hovering and transforming drawings are asked for first', asked.slice(0, 4).sort().join() === 'azon,idle,stand,walk', asked.join());
  await release(['stand', 'walk', 'idle', 'azon']); await run(4000); await wait(500); await run(500);
  const s = await ev(() => ({ form: window.__game.player.form, part: window.AZART.part, ready: window.AZART.ready, seen: [...new Set(window.__shown.slice(-20))] }));
  check(`with those four the dragon is drawn (${Math.round(s.part * 100)}% here)`, s.form === 'dragon' && !s.ready && s.part < .3 && s.seen.some(Boolean), JSON.stringify(s));
  // a blow whose drawings are still on the way: the dragon stays, and its file goes first
  const before = asked.length; await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; window.__shown.length = 0; }); await T.click(); await run(300);
  check('a blow not here yet leaves the dragon on the screen', await ev(() => window.__shown.length > 0 && window.__shown.every(Boolean)), JSON.stringify(await ev(() => [...new Set(window.__shown)])));
  for (let i = 0; i < 200 && held.length + (await ev(() => (window.AZART.ready ? 0 : 1))); i++) { for (const h of held.splice(0)) await h.go(); await wait(50); await run(20); }
  check('then everything arrives', await ev(() => window.AZART.ready), JSON.stringify([before, asked.length, held.length]));
  check('each file asked for once', new Set(asked).size === asked.length && asked.length === 28, asked.join());
  await run(1000); check('no errors', !T.errors.length, T.errors.slice(0, 3).join(' | '));
  await T.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
