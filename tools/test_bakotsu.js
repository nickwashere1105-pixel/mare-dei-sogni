// node tools/test_bakotsu.js — Uma Uma no Mi, Model: Bakotsu in a headless browser: the basic attacks. Needs Node, and Playwright with Chromium.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8');
const cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
// the server, the page and the clock of test_fruits.js
const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, require('http'));

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + more)); };

(async () => {
  const browser = await chromium.launch(), S = await serve(HERE), { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms);
  await run(1500);
  await page.evaluate(() => window.__game.player.x -= 60);
  const fight = async (kind, weapon) => {
    await page.evaluate(([kind, weapon]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); G.equip(weapon); p.fruit = 'bakotsu';
      p.face = 0; p.state = 'move'; p.move = null; p.combo = 0; p.st = p.maxSt; p.hp = p.maxHp; p.claw = 1;
      const e = window.GAME.DEV.spawn(kind, p.x + 36, p.y); e.cd = 999; e.def = { ...e.def, detect: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000;
    }, [kind, weapon]);
    await run(200);
  };
  // one blow: put the enemy back in front, click, and say what the move was and what it left
  const blow = async () => {
    await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; if (e.def.id !== 'admiral') { e.x = p.x + 34; e.y = p.y; } p.face = Math.atan2(e.y - p.y, e.x - p.x); p.st = p.maxSt; });
    const hp = await page.evaluate(() => window.__game.enemies[0].hp);
    await page.mouse.down(); await run(40); await page.mouse.up();
    const clip = await page.evaluate(() => { const m = window.__game.player.move; return m && m.clip; });
    let marks = [];
    for (let i = 0; i < 40 && (await page.evaluate(() => window.__game.player.state)) === 'attack'; i++) { await run(30); const now = await page.evaluate(() => Object.keys(window.__game.enemies[0].marks || {})); if (now.length) marks = now; }
    return { clip, marks, hurt: hp - await page.evaluate(() => window.__game.enemies[0].hp) };
  };
  const four = async () => { const L = []; for (let i = 0; i < 4; i++) L.push(await blow()); return L; };
  await page.mouse.move(900, 360);

  await fight('brute', 'unarmed');
  let q = await four();
  check('bare hands: hoof, hoof, stamp, cut', q.map((b) => b.clip).join() === 'cast:bakom1,cast:bakom2,cast:bakom3,cast:bakom4', JSON.stringify(q));
  check('all four hurt', q.every((b) => b.hurt > 0), JSON.stringify(q));
  check('the first three chill, the fourth freezes a captain', q.slice(0, 3).every((b) => b.marks.includes('bako_chill')) && q[3].marks.includes('bako_freeze'), JSON.stringify(q));
  await run(2500);
  check('the frost leaves by itself', await page.evaluate(() => !window.__game.enemies[0].marks));

  await fight('marine', 'cutlass');
  q = await four();
  check('a cutlass keeps its own blows', q.every((b) => /^light/.test(b.clip)), JSON.stringify(q));
  check('they chill, and the fourth freezes', q.every((b) => b.hurt > 0) && q[0].marks.includes('bako_chill') && q[3].marks.includes('bako_freeze'), JSON.stringify(q));

  await fight('admiral', 'unarmed');
  q = await four();
  check('the Admiral is hurt and never held', q.some((b) => b.hurt > 0) && q.every((b) => !b.marks.includes('bako_freeze')), JSON.stringify(q));

  await fight('brute', 'unarmed');
  await page.evaluate(() => { window.__game.player.claw = 0; });
  q = [await blow()];
  check('with the weapon back in the hand there is no frost', !q[0].marks.length && !/bako/.test(q[0].clip), JSON.stringify(q));

  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); if (S.close) S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
