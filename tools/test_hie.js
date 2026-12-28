// node tools/test_hie.js — the Hie Hie no Mi in a headless browser: the four blows of M1, the spears of Z, Ice Time on X and Ice Age on C. Needs Node, and Playwright with Chromium.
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
  // a fresh fight: these enemies, this far in front, and a pirate with a full bar
  const fight = async (list, fruit = 'hie') => {
    await page.evaluate(([list, fruit]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fruit = null; if (fruit) G.eatFruit(fruit);
      p.face = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.hp = p.maxHp; p.fcd = [0, 0, 0]; p.exhausted = false;
      for (const [kind, dx, dy] of list) { const e = window.GAME.DEV.spawn(kind, p.x + dx, p.y + (dy || 0)); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; }
    }, [list, fruit]);
    await run(100);
  };
  const press = async (code) => { await page.keyboard.down(code); await run(60); await page.keyboard.up(code); };
  const look = () => page.evaluate(() => { const G = window.__game, p = G.player; return { st: p.st, cd: p.fcd[0], clip: p.move && p.move.clip, e: G.enemies.map((e) => ({ hp: e.hp, marks: e.marks ? Object.keys(e.marks) : [], state: e.state, x: e.x, y: e.y })) }; });

  await page.evaluate(() => window.__game.player.x -= 60);
  await fight([['brute', 70]]);
  const F = await page.evaluate(() => { const f = window.COMBAT.FRUITS.hie; return { name: f.name, off: f.off, move: f.moves[0].name }; });
  check('it is the Hie Hie, with Ice Block: Partisan, and it drops in the normal game', F.name === 'Hie Hie no Mi' && F.move === 'Ice Block: Partisan' && !F.off, JSON.stringify(F));
  const st = (await look()).st; await press('KeyZ');
  let q = await look(); check('Z takes stamina and starts its cooldown', q.st < st && q.cd > 5 && q.clip === 'cast:hie_partisan', JSON.stringify(q));
  await run(900); q = await look();
  check('all three spears hit one enemy in front', q.e[0].hp < 9000 && q.e[0].marks.includes('hie_chill'), JSON.stringify(q.e[0]));
  const three = 9000 - q.e[0].hp, one = await page.evaluate(() => Math.round(window.__game.enemies[0].def.defense));
  check('their damage is inside the budget of a Z', three >= 100 && three <= 260, `${three} against defense ${one}`);
  await run(400); const before = (await look()).cd; await press('KeyZ'); q = await look(); check('a second Z waits for the cooldown', q.cd < before, `${before} then ${q.cd}`);
  await run(3500); check('the slow ends by itself', !(await look()).e[0].marks.length);

  await fight([['brute', 340]]); await press('KeyZ'); await run(1800); q = await look();
  check('nobody is hit beyond their reach', q.e[0].hp === 9000, JSON.stringify(q.e[0]));

  await fight([['rogue', 70]]); await page.evaluate(() => { const e = window.__game.enemies[0]; e.def = { ...e.def, weak: false }; }); await press('KeyZ'); await run(700); q = await look();
  check('a strong enemy is hit and slowed, never frozen', q.e[0].hp < 9000 && q.e[0].marks.join() === 'hie_chill', JSON.stringify(q.e[0]));

  for (const boss of ['admiral']) {
    await fight([[boss, 80]]); await press('KeyZ'); await run(900); q = await look();
    check(`${boss}: the spears do not stop the game and nothing holds it`, q.e.length > 0 && !q.e[0].marks.some((k) => k !== 'hie_chill'), JSON.stringify(q.e[0]));
  }

  // X, Ice Time
  const frozen = () => page.evaluate(() => { const e = window.__game.enemies[0]; return e.marks && e.marks.hie_freeze ? e.marks.hie_freeze.t : 0; });
  await fight([['marine', 70]]); const st2 = (await look()).st; await press('KeyX'); q = await look();
  check('X is Ice Time, takes stamina and starts its cooldown', q.clip === 'cast:hie_icetime' && q.st < st2 && await page.evaluate(() => window.__game.player.fcd[1] > 9), JSON.stringify(q));
  await run(800); q = await look(); const at = q.e[0].x, held = await frozen();
  check('it hurts and freezes the enemy in front', q.e[0].hp < 9000 && held > 1.3 && q.e[0].state === 'stagger', `${held} ${JSON.stringify(q.e[0])}`);
  await run(800); check('a frozen enemy does not move', Math.abs((await look()).e[0].x - at) < 2);
  await run(1400); q = await look(); check('the ice breaks by itself within two seconds', !q.e[0].marks.includes('hie_freeze') && q.e[0].state !== 'stagger', JSON.stringify(q.e[0]));
  await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; p.fcd = [0, 0, 0]; p.st = p.maxSt; e.x = p.x + 60; e.y = p.y; p.face = 0; }); const hp0 = (await look()).e[0].hp; await press('KeyX'); await run(700); q = await look();
  check('nobody is frozen again straight after', q.e[0].hp < hp0 && !(await frozen()), JSON.stringify(q.e[0]));

  await fight([['rogue', 70]]); await page.evaluate(() => { const e = window.__game.enemies[0]; e.def = { ...e.def, weak: false }; }); await press('KeyX'); await run(620);
  const strong = await frozen(); check('a strong enemy is held for about half the time', strong > .5 && strong < 1.11, String(strong));

  for (const boss of ['admiral']) {
    await fight([[boss, 80]]); await press('KeyX'); await run(700);
    check(`${boss}: never frozen`, !(await frozen()));
  }

  await fight([['marine', 80, 4], ['marine', 40]]); await press('KeyX'); await run(700);
  const two = await page.evaluate(() => window.__game.enemies.map((e) => !!(e.marks && e.marks.hie_freeze)));
  check('of two in front, only the nearer one is frozen', !two[0] && two[1], JSON.stringify(two));

  await fight([['brute', 340]]); await press('KeyX'); await run(900); q = await look();
  check('with nobody in reach the frost is spent on the ground', q.e[0].hp === 9000 && !q.e[0].marks.length);

  // C, Ice Age
  const holds = () => page.evaluate(() => window.__game.enemies.map((e) => (e.marks && e.marks.hie_age ? e.marks.hie_age.t : 0)));
  await fight([['marine', 70], ['marine', -90, 20], ['marine', 0, -130], ['marine', 260]]); const st3 = (await look()).st; await press('KeyC'); q = await look();
  check('C is Ice Age, takes stamina and starts its cooldown', q.clip === 'cast:hie_iceage' && q.st < st3 && await page.evaluate(() => window.__game.player.fcd[2] > 18), JSON.stringify(q));
  await run(1500); q = await look(); const all = await holds();
  check('it freezes everyone near, on every side', all.slice(0, 3).every((t) => t > .5) && q.e.slice(0, 3).every((e) => e.hp < 9000), `${all} ${JSON.stringify(q.e)}`);
  check('it does not reach far off', q.e[3].hp === 9000 && !all[3], JSON.stringify(q.e[3]));
  const big = 9000 - q.e[0].hp; check('its damage is inside the budget of a C', big >= 250 && big <= 500, String(big));
  await run(2500); check('all of the ice breaks by itself', (await holds()).every((t) => !t));
  await fight([['admiral', 80]]); await press('KeyC'); await run(1400); check('admiral: Ice Age hurts and never freezes', (await look()).e[0].hp < 9000 && !(await holds())[0]);

  // passives: the chill round you
  await fight([['brute', 30], ['brute', 130]]); await run(600);
  const near = await page.evaluate(() => window.__game.enemies.map((e) => !!(e.marks && e.marks.hie_frost)));
  check('whoever stands close is chilled, whoever stands off is not', near[0] && !near[1], JSON.stringify(near));
  await fight([['brute', 30]], null); await run(600);
  check('without the fruit nobody is chilled', await page.evaluate(() => !window.__game.enemies[0].marks));

  // walking on the sea, on flat Dawn Island and on the platforms of Sabaody, then back to land
  for (const place of ['dawn', 'grove13']) {
    for (const fruit of ['hie', 'gomu']) {
      await fight([], fruit);
      if (place !== 'dawn') { await page.evaluate(() => window.GAME.travel(window.GROVE13.ID)); await run(2500); await page.evaluate(() => window.GAME.DEV.clear()); }
      const shore = await page.evaluate((place) => {
        const L = window.PLACES, P = L.get(place === 'dawn' ? 'dawn' : window.GROVE13.ID), T = L.TS, p = window.__game.player, at = (x, y) => L.TILES[P.tiles[y * P.w + x]];
        for (let y = 3; y < P.h - 3; y++) for (let x = 3; x < P.w - 9; x++) {
          if (![0, 1, 2].every((i) => at(x + i, y).walk && at(x + i, y - 1).walk && at(x + i, y + 1).walk) || ![3, 4, 5, 6, 7].every((i) => at(x + i, y).water && at(x + i, y - 1).water && at(x + i, y + 1).water)) continue;
          const X = x * T + T / 2, Y = y * T + T / 2; if (P.obstacles.some((o) => Math.abs(o.y - Y) < o.r + 12 && o.x > X - 20 && o.x < X + 9 * T)) continue;
          p.x = X; p.y = Y; p.vx = p.vy = 0; p.safe = null; return { x: X, edge: (x + 3) * T };
        }
        return null;
      }, place);
      if (!shore) { check(`${place}: found a shore to walk from`, false); continue; }
      const walk = async (key) => { await page.evaluate(() => { const p = window.__game.player; p.st = p.maxSt; p.hp = p.maxHp; p.state = 'move'; }); await page.keyboard.down(key); await run(1100); await page.keyboard.up(key); await run(150); return page.evaluate(() => window.__game.player.x); };
      const out = await walk('KeyD');
      if (fruit === 'hie') { check(`${place}: with the Hie Hie you walk out on the sea`, out > shore.edge + 16, `${out} shore ${shore.edge}`); const back = await walk('KeyA'); check(`${place}: and walk back to land`, back < shore.edge - 8, `${back} shore ${shore.edge}`); }
      else check(`${place}: with another fruit the sea still stops you`, out <= shore.edge + 1, `${out} shore ${shore.edge}`);
    }
    if (place !== 'dawn') { await page.evaluate(() => window.GAME.travel('dawn')); await run(2500); }
  }

  // M1: bare hands and with a weapon
  for (const w of ['unarmed', 'cutlass']) {
    await fight([['brute', 28]]); await page.evaluate((k) => window.__game.equip(k), w); await run(200);
    let last = 9000, hits = 0;
    for (let i = 0; i < 4; i++) { await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 28; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; }); await page.mouse.move(900, 360); await page.mouse.down(); await run(50); await page.mouse.up(); await run(500); const hp = (await look()).e[0].hp; if (hp < last) hits++; last = hp; }
    check(`M1 with ${w}: the blows land`, hits >= 3, `${hits} of 4`);
  }

  // nothing stays behind
  await fight([['brute', 70]]); await press('KeyZ'); await run(350);
  await page.evaluate(() => { const G = window.__game, p = G.player; p.invuln = 0; G.hitPlayer(G.enemies[0], 1e6, 0); }); await run(1500); q = await look(); // you die with the spears in the air
  check('spears in the air are gone when you die', q.e[0].hp === 9000, JSON.stringify(q.e[0]));
  await run(6000);
  check('the fruit page lists the move', await page.evaluate(() => { window.__game.player.fruit = null; window.__game.eatFruit('hie'); window.__game.openMenu('fruits'); return document.body.innerHTML.includes('Ice Block: Partisan'); }));

  check('no errors', !errors.length, errors.slice(0, 4).join(' | '));
  console.log(passed, 'passed,', failed, 'failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
