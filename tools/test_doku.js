// node tools/test_doku.js — the Doku Doku no Mi in a headless browser: the four strikes of M1 and their poison. Needs Node, and Playwright with Chromium.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8');
const cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
// the server, the page and the clock of test_fruits.js
const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, require('http'));

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else { failed++; console.log('FAIL', name, more); } };

(async () => {
  const browser = await chromium.launch(), S = await serve(HERE), { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms);
  await run(1500);
  await page.evaluate(() => window.__game.player.x -= 60);
  const fight = async (kind, fruit = 'doku', hp = 9000) => {
    await page.evaluate(([kind, fruit, hp]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fruit = null; if (fruit) G.eatFruit(fruit);
      p.face = 0; p.state = 'move'; p.move = null; p.combo = 0; p.st = p.maxSt; p.hp = p.maxHp;
      const e = window.GAME.DEV.spawn(kind, p.x + 28, p.y); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = hp; e.maxHp = 9000;
    }, [kind, fruit, hp]);
    await run(100);
  };
  const strike = async () => { await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 28; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; }); await page.mouse.move(900, 360); await page.mouse.down(); await run(60); await page.mouse.up(); await run(520); };
  const look = () => page.evaluate(() => { const e = window.__game.enemies[0]; return e ? { hp: e.hp, alive: e.alive, v: e.marks && e.marks.doku_venom ? e.marks.doku_venom.v : 0 } : null; });

  for (const w of ['unarmed', 'cutlass']) {
    await fight('brute'); await page.evaluate((k) => window.__game.equip(k), w); await run(200);
    let hits = 0, last = 9000;
    for (let i = 0; i < 4; i++) { await strike(); const q = await look(); if (q.hp < last) hits++; last = q.hp; }
    check(`M1 with ${w}: the blows land`, hits >= 3, `${hits} of 4`);
    const q = await look(); check(`M1 with ${w}: they poison`, q.v >= 3, JSON.stringify(q));
    await run(2000); const later = await look(); check(`M1 with ${w}: the poison keeps hurting`, later.hp < q.hp, `${q.hp} then ${later.hp}`);
    await run(4000); const end = await look(); await run(1500); check(`M1 with ${w}: and wears off`, !(await look()).v && (await look()).hp === end.hp, JSON.stringify(end));
  }
  await page.evaluate(() => window.__game.equip('unarmed'));
  await fight('brute', null); await strike(); await strike(); check('without the fruit there is no poison', !(await look()).v);
  await fight('marine'); await strike(); await page.evaluate(() => { window.__game.enemies[0].hp = 2; }); await run(2000);
  check('poison can finish an enemy', await page.evaluate(() => !window.__game.enemies[0] || !window.__game.enemies[0].alive));
  await fight('admiral'); const a0 = (await look()).hp; await strike(); await run(1500);
  check('admiral: struck, and nothing breaks', (await look()).hp <= a0);
  check('no errors', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(`${passed} passed, ${failed} failed`);
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})();
