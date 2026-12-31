// node tools/test_menus.js — the pause menu and what hangs from it, in a headless browser with a clock of its own. Needs Node and Playwright with Chromium.
'use strict';
const { start } = require('./test_ope.js');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
(async () => {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  const items = () => ev(() => [...document.querySelectorAll('#mbody .mi')].map((b) => b.textContent.trim()));
  const press = async (text) => { await ev((t) => [...document.querySelectorAll('#mbody .mi')].find((b) => b.textContent.includes(t)).click(), text); await run(200); };
  await ev(() => { window.__game.openMenu('pause'); }); await run(200);
  let L = await items();
  check('the pause menu shows the keys', L.includes('Inventory I') && L.includes('Quest Log J'), JSON.stringify(L));
  await press('Devil Fruit moves'); check('what the moves of your fruit do can be read', await ev(() => /Shambles/.test(document.querySelector('#mbody').textContent)));
  await press('Back'); await ev(() => { window.__game.player.fruit = null; window.__game.openMenu('pause'); }); await run(200);
  check('without a fruit there is no such line', !(await items()).some((t) => t.includes('Devil Fruit moves')));
  await ev(() => { window.__game.openMenu('quests'); }); await run(300);
  const cur = () => ev(() => [...document.querySelectorAll('#mbody .mi')].findIndex((b) => b.classList.contains('cur')));
  const rows = () => ev(() => [...document.querySelectorAll('#mbody .mi.quest')].map((b) => b.textContent));
  const page1 = () => ev(() => document.querySelector('#mbody .entry').textContent);
  check('the Journal opens on the first story quest, and lists nothing else', (await cur()) === 0 && (await rows()).join() === 'The Ship That Returned EmptyNot started yet' && /Returned Empty/.test(await page1()), JSON.stringify(await rows()));
  await ev(() => { const s = STORY.state; s.s = STORYCORE.N; s.flags.ALARM_OFF = 1; s.flags.ANIMAL = 1; STORY.state = s; const q = QUEST2.state; q.s = 1; q.got = { fountain: 1, roof: 1, diner: 1 }; QUEST2.state = q; window.__game.openMenu('quests'); }); await run(300);
  let R = await rows(); check('the quest under way stands on top, the finished one below', R.length === 2 && R[0] === 'A Beautiful DisasterIn progress' && R[1] === 'The Ship That Returned EmptyDone' && /Witnesses/.test(await page1()), JSON.stringify(R));
  await T.key('ArrowDown'); await run(200); check('a key goes down to the next one, and the page shows it', (await cur()) === 1 && /Bell Beneath/.test(await page1()));
  const top = () => ev(() => document.querySelector('#mbody .entry').scrollTop);
  await page.mouse.move(700, 400); await page.mouse.wheel(0, 300); await new Promise((q) => setTimeout(q, 200)); await run(200); const low = await top(); check('the mouse wheel scrolls a long page', low > 0, low);
  await T.key('KeyQ'); await run(200); check('and Q scrolls it back up', (await top()) < low, await top());
  await T.key('Tab'); await run(300); check('Tab turns from the Journal to the Inventory', await ev(() => !window.__game.menu.open && window.INVUI.isOpen));
  await T.key('Tab'); await run(200); await T.key('Tab'); await run(300); check('and on to the Map', await ev(() => window.__game.menu.open === 'map' && !window.INVUI.isOpen));
  await ev(() => { window.__game.menu.stack = []; window.__game.menu.open = null; document.querySelector('#menu').classList.remove('on'); }); await run(200);
  await ev(() => { window.__game.openMenu('settings'); }); await run(200); await press('Sound: On');
  check('sound can be switched off', (await items()).includes('Sound: Off'));
  await page.reload();
  for (let i = 0; !(await ev(() => !!window.__game && document.fonts.status === 'loaded')); i++) { if (i > 300) throw new Error('no start'); await run(100); await new Promise((q) => setTimeout(q, 50)); }
  await run(1500); await ev(() => { window.__game.openMenu('settings'); }); await run(200);
  check('and it stays off after a reload', (await items()).includes('Sound: Off'), JSON.stringify(await items()));
  // a controller: the menu names its buttons, not the keys
  await ev(() => { const pad = { id: 'test', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.__pad = pad; navigator.getGamepads = () => [pad]; window.__game.openMenu('pause'); }); await run(100);
  await ev(() => { window.__pad.buttons[13] = { pressed: true, value: 1 }; }); await run(100); await ev(() => { window.__pad.buttons[13] = { pressed: false, value: 0 }; }); await run(300);
  L = await items(); const keys = await ev(() => { const I = window.INPUT; return I ? I.device : null; });
  check('with a controller the pause menu shows no keyboard letters', !L.includes('Inventory I') && !L.includes('Quest Log J'), JSON.stringify([keys, L]));
  check('no errors', !T.errors.length, T.errors.slice(0, 3).join(' | '));
  await T.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
