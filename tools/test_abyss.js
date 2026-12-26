// node tools/test_abyss.js — the Abyss Abyss Fruit's basic attack in a headless browser, on a clock that only moves when this script says so
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const CLOCK = eval('(' + fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8').match(/const CLOCK = (\(\) => \{[\s\S]*?\n\});/)[1] + ')');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

(async () => {
  const S = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => S.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  await page.addInitScript(CLOCK); await page.goto(`http://127.0.0.1:${S.address().port}/game.html`);
  const ev = (f, a) => page.evaluate(f, a), run = (ms) => ev((t) => window.__run(t), ms);
  for (let i = 0; i < 300 && !(await ev(() => !!window.__game && document.fonts.status === 'loaded')); i++) { await run(100); await new Promise((q) => setTimeout(q, 100)); }
  await run(1500); await ev(() => { window.GAME.DEV.clear(); window.__game.eatFruit('abyss'); }); await run(4000);
  check('the fruit can be eaten', await ev(() => window.__game.player.fruit === 'abyss'));
  const home = await ev(() => [window.__game.player.x, window.__game.player.y]);
  for (const weapon of ['unarmed', 'katana']) {
    await run(4000);
    await ev(([weapon, home]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); G.equip(weapon); p.x = home[0]; p.y = home[1]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; const e = window.GAME.DEV.spawn('brute', p.x + 32, p.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }, [weapon, home]);
    await page.mouse.move(900, 360); await run(100);
    const clips = [], took = [], marks = new Set();
    for (let i = 0; i < 4; i++) {
      const was = await ev(() => { const G = window.__game, p = G.player, e = G.enemies[0]; e.x = p.x + 32; e.y = p.y; e.vx = e.vy = 0; p.st = p.maxSt; return e.hp; });
      await page.mouse.down(); await run(50); await page.mouse.up(); await run(60); clips.push(await ev(() => window.__game.player.move && window.__game.player.move.clip));
      for (let t = 0; t < 40 && (await ev(() => { const p = window.__game.player, m = p.move; return p.state === 'attack' && p.t < m.wu + m.act + m.rec * .5; })); t++) { await run(50); (await ev(() => Object.keys(window.__game.enemies[0].marks || {}))).forEach((k) => marks.add(k)); }
      took.push(was - (await ev(() => window.__game.enemies[0].hp)));
    }
    check(weapon + ': four different blows', clips.join() === 'cast:ab_m1,cast:ab_m2,cast:ab_m3,cast:ab_m4', clips.join());
    check(weapon + ': each one hits', took.every((d) => d > 0), JSON.stringify(took));
    check(weapon + ': the lash tugs and the last one throws', marks.has('ab_tug') && marks.has('ab_up'), [...marks].join());
    await run(3000); check(weapon + ': nothing stays on the enemy', await ev(() => !window.__game.enemies[0].marks));
  }
  for (const [name, dx, kind] of [['marine-sized', 120, 'scamp'], ['brute', 90, 'brute']]) {
    await run(9000);
    await ev(([dx, kind, home]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.x = home[0]; p.y = home[1]; p.face = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.fcd = [0, 0, 0]; const e = window.GAME.DEV.spawn(kind, p.x + dx, p.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }, [dx, kind, home]);
    await run(100); await page.keyboard.down('KeyZ'); await run(60); await page.keyboard.up('KeyZ');
    const marks = new Set(); let closest = 999;
    for (let t = 0; t < 1600; t += 50) { await run(50); const q = await ev(() => { const G = window.__game, e = G.enemies[0]; return [Object.keys(e.marks || {}), e.x - G.player.x]; }); q[0].forEach((k) => marks.add(k)); if (q[0].includes('ab_held')) closest = Math.min(closest, q[1]); }
    const q = await ev(() => ({ hp: window.__game.enemies[0].hp, cd: window.__game.player.fcd[0] }));
    check(`Z on a ${name}: held, dragged in, hurt, cooling down`, marks.has('ab_held') && closest < dx - 30 && q.hp < 9000 && q.cd > 1, JSON.stringify([[...marks], closest, q]));
  }
  {
    await run(16000);
    await ev(([home]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.x = home[0]; p.y = home[1]; p.face = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.fcd = [0, 0, 0]; for (const [k, dx, dy] of [['scamp', 60, 30], ['brute', 150, -10]]) { const e = window.GAME.DEV.spawn(k, p.x + dx, p.y + dy); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; } }, [home]);
    await run(100); const was = await ev(() => window.__game.enemies.map((e) => [e.x, e.y]));
    await page.keyboard.down('KeyX'); await run(60); await page.keyboard.up('KeyX'); await run(1200);
    const mid = await ev(() => window.__game.enemies.map((e) => ({ hp: e.hp, m: Object.keys(e.marks || {}), x: e.x, y: e.y }))); await run(2300);
    const end = await ev(() => window.__game.enemies.map((e) => ({ hp: e.hp, m: Object.keys(e.marks || {}) })));
    check('X: everyone on the pool is slowed and drawn in', mid.every((e, i) => e.m.includes('ab_sunk') && Math.hypot(e.x - was[i][0], e.y - was[i][1]) > 8), JSON.stringify([was, mid]));
    check('X: most of the damage comes when it shuts', end.every((e, i) => 9000 - e.hp > 2 * (9000 - mid[i].hp)), JSON.stringify([mid.map((e) => e.hp), end.map((e) => e.hp)]));
    check('X: nothing stays', end.every((e) => !e.m.length), JSON.stringify(end));
  }
  {
    const cast = async (fed) => {
      await run(24000);
      await ev(([home, fed]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.x = home[0]; p.y = home[1]; p.face = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.abFed = fed; const e = window.GAME.DEV.spawn('brute', p.x + 160, p.y + 20); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }, [home, fed]);
      await run(100); const x = await ev(() => window.__game.enemies[0].x);
      await page.keyboard.down('KeyC'); await run(60); await page.keyboard.up('KeyC'); await run(2000); const mid = await ev(() => [window.__game.enemies[0].hp, window.__game.enemies[0].x, window.__game.player.abFed]); await run(3000);
      return { x, mid, took: 9000 - (await ev(() => window.__game.enemies[0].hp)), marks: await ev(() => Object.keys(window.__game.enemies[0].marks || {})) };
    };
    const empty = await cast(0), full = await cast(5);
    check('C: draws them in, then bursts', empty.mid[1] < empty.x - 5 && empty.took > 3 * (9000 - empty.mid[0]) && !empty.marks.length, JSON.stringify(empty));
    check('C: five swallows make it hit harder, and are spent', full.took > empty.took * 1.25 && !full.mid[2], JSON.stringify([empty.took, full]));
  }
  check('no page errors', !errors.length, errors.join(' | '));
  console.log(`${passed} passed, ${failed} failed`); await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})();
