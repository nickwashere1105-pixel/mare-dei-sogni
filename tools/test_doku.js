// node tools/test_doku.js — the Doku Doku no Mi in a headless browser: the four strikes of M1, their poison, and Hydra on Z. Needs Node, and Playwright with Chromium.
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
  await require('./fixtures/test-weapons.js')(page);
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
    // walk the enemy out of reach of the aura, or it would be poisoned again
    await page.evaluate(() => { const G = window.__game; G.enemies[0].x = G.player.x + 300; G.enemies[0].def = { ...G.enemies[0].def, speed: 0 }; }); await run(4000); const end = await look(); await run(1500); check(`M1 with ${w}: and wears off`, !(await look()).v && (await look()).hp === end.hp, JSON.stringify(end));
  }
  await page.evaluate(() => window.__game.equip('unarmed'));
  await fight('brute', null); await strike(); await strike(); check('without the fruit there is no poison', !(await look()).v);
  await fight('marine'); await strike(); await page.evaluate(() => { window.__game.enemies[0].hp = 2; }); await run(2000);
  check('poison can finish an enemy', await page.evaluate(() => !window.__game.enemies[0] || !window.__game.enemies[0].alive));
  await fight('admiral'); let q2 = null; for (let i = 0; i < 6 && !(q2 && q2.v); i++) { await strike(); q2 = await look(); }
  const a0 = q2.hp; await run(1200); const a1 = (await look()).hp;
  check('admiral: poisoned too', !!q2.v && a1 < a0, `${q2.v}: ${a0} then ${a1}`);
  // Z, Hydra
  await fight('brute'); await page.evaluate(() => { const G = window.__game, p = G.player; p.fcd = [0, 0, 0]; G.enemies[0].x = p.x + 80; for (const [dx, dy] of [[190, 6], [90, 110], [330, 0]]) { const e = window.GAME.DEV.spawn('brute', p.x + dx, p.y + dy); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; } });
  await run(100); const st = await page.evaluate(() => window.__game.player.st);
  await page.keyboard.down('KeyZ'); await run(60); await page.keyboard.up('KeyZ');
  check('Z is Hydra, takes stamina and starts its cooldown', await page.evaluate((st) => { const p = window.__game.player; return p.move && p.move.clip === 'cast:doku_hydra' && p.st < st && p.fcd[0] > 5; }, st));
  await run(1400);
  const all = await page.evaluate(() => window.__game.enemies.map((e) => ({ d: 9000 - e.hp, v: !!(e.marks && e.marks.doku_venom) })));
  check('it bites both enemies in its way, and poisons them', all[0].d > 0 && all[1].d > 0 && all[0].v && all[1].v, JSON.stringify(all));
  check('it misses who stands aside or too far', !all[2].d && !all[3].d, JSON.stringify(all));
  check('one bite is inside the budget of a Z', all[0].d >= 100 && all[0].d <= 300, JSON.stringify(all));
  await run(1200);
  // X, Chloro Ball
  await fight('brute'); await page.evaluate(() => { const G = window.__game, p = G.player; p.fcd = [0, 0, 0]; G.enemies[0].x = p.x + 130; const e = window.GAME.DEV.spawn('brute', p.x + 40, p.y + 150); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; });
  await run(100); const st2 = await page.evaluate(() => window.__game.player.st);
  await page.keyboard.down('KeyX'); await run(60); await page.keyboard.up('KeyX');
  check('X is Chloro Ball, takes stamina and starts its cooldown', await page.evaluate((st) => { const p = window.__game.player; return p.move && p.move.clip === 'cast:doku_ball' && p.st < st && p.fcd[1] > 9; }, st2));
  await run(1100); const b1 = await look();
  check('the ball bursts on the enemy and poisons it', b1.hp < 9000 && !!b1.v, JSON.stringify(b1));
  await run(2500); const b2 = await look(); check('the cloud stays and keeps hurting', b2.hp < b1.hp - 30, `${b1.hp} then ${b2.hp}`);
  await run(7000); const b3 = await look(); await run(1000); const b4 = await look();
  check('the cloud and the poison end', b3.hp === b4.hp, `${b3.hp} then ${b4.hp}`);
  check('one Chloro Ball is inside the budget of an X', 9000 - b4.hp >= 100 && 9000 - b4.hp <= 340, `${9000 - b4.hp}`);
  check('it misses who stands outside the cloud', await page.evaluate(() => window.__game.enemies[1].hp === 9000));
  // C, Venom Demon
  await fight('brute'); await page.evaluate(() => { const G = window.__game, p = G.player; p.fcd = [0, 0, 0]; p.st = p.maxSt = 200; G.enemies[0].x = p.x + 120; for (const [dx, dy] of [[-90, 40], [260, 0]]) { const e = window.GAME.DEV.spawn('brute', p.x + dx, p.y + dy); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; } });
  await run(100); const st3 = await page.evaluate(() => window.__game.player.st);
  await page.keyboard.down('KeyC'); await run(60); await page.keyboard.up('KeyC');
  check('C is Venom Demon, takes stamina and starts its cooldown', await page.evaluate((st) => { const p = window.__game.player; return p.move && p.move.clip === 'cast:doku_demon' && p.st < st && p.fcd[2] > 18; }, st3));
  const hps = () => page.evaluate(() => window.__game.enemies.map((e) => ({ d: 9000 - e.hp, v: !!(e.marks && e.marks.doku_venom) })));
  await run(400); check('nothing is hurt before the fists land', (await hps()).every((e) => !e.d));
  await run(1100); const d1 = await hps(); check('the flood reaches all sides and poisons', d1[0].d > 0 && d1[1].d > 0 && d1[0].v && d1[1].v, JSON.stringify(d1));
  check('not past its reach', !d1[2].d, JSON.stringify(d1));
  await run(2000); const d2 = await hps(); check('the venom on the ground keeps hurting', d2[0].d > d1[0].d + 30, `${d1[0].d} then ${d2[0].d}`);
  await run(9000); const d3 = await hps(); await run(1000); const d4 = await hps();
  check('it all ends', d3[0].d === d4[0].d, `${d3[0].d} then ${d4[0].d}`);
  check('one Venom Demon is inside the budget of a C', d4[0].d >= 320 && d4[0].d <= 520, JSON.stringify(d4));
  // passives: standing close poisons, standing away does not, and poison never takes hold of the user
  await fight('brute'); await page.evaluate(() => { const G = window.__game, p = G.player, E = G.enemies; E[0].x = p.x + 30; E[0].y = p.y; E[0].def = { ...E[0].def, speed: 0 }; const e = window.GAME.DEV.spawn('brute', p.x - 130, p.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; });
  await run(300); const n1 = await hps(); check('a moment close does nothing yet', !n1[0].d && !n1[0].v, JSON.stringify(n1));
  await run(1700); const n2 = await hps(); check('whoever stays close is poisoned, who keeps away is not', n2[0].d > 5 && n2[0].v && !n2[1].d, JSON.stringify(n2));
  check('it is a small hurt', n2[0].d < 40, JSON.stringify(n2));
  await page.evaluate(() => { const p = window.__game.player; p.poison = 8; }); await run(200);
  check('poison cannot hold on to the user', await page.evaluate(() => window.__game.player.poison === 0 && window.__game.player.poisonImm > 0));
  check('no errors', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(`${passed} passed, ${failed} failed`);
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})();
