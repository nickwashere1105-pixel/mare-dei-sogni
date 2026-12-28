// node tools/test_nikyu.js — the Nikyu Nikyu no Mi, in a headless browser (Node and Playwright with Chromium)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
(async () => {
  const S = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, u === '/' ? 'index.html' : u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => S.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${S.address().port}/game.html`);
  await page.waitForFunction(() => window.__game && document.fonts.status === 'loaded', null, { timeout: 60000 });
  await require('./fixtures/test-weapons.js')(page);
  const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms);
  await wait(1500);
  const home = await ev(() => [window.__game.player.x, window.__game.player.y]);
  // a fresh pirate on the same spot, and tough enemies that stand still, at these distances ahead
  const fresh = (dx = []) => ev(([at, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.fruit = 'nikyu'; p.claw = 1; p.state = 'move'; p.move = null; p.combo = 0; p.face = 0; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.hp = p.maxHp; p.invuln = 0; for (const d of at) { const e = window.GAME.DEV.spawn('brute', p.x + d, p.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; } }, [dx, home]);
  const took = () => ev(() => window.__game.enemies.map((e) => 9000 - e.hp));
  const press = async (key) => { await page.keyboard.down(key); await wait(70); await page.keyboard.up(key); };
  const idle = async () => { for (let t = 0; t < 80 && (await ev(() => window.__game.player.state)) === 'attack'; t++) await wait(50); };
  await page.mouse.move(900, 360);

  for (const weapon of ['unarmed', 'cutlass']) {
    await ev((w) => window.__game.equip(w), weapon); await wait(300);
    await fresh([30]); const clips = []; let hit = 0;
    for (let i = 0; i < 4; i++) {
      await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 30; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; });
      const was = (await took())[0];
      await page.mouse.down(); await wait(50); await page.mouse.up(); await wait(90);
      clips.push(await ev(() => { const m = window.__game.player.move; return m && (m.nk4 ? 'nk4' : m.clip); }));
      await idle(); if ((await took())[0] > was) hit++;
    }
    if (weapon === 'unarmed') check('bare hands: four palm strikes', clips.join() === 'cast:nikyum1,cast:nikyum2,cast:nikyum3,cast:nikyum4', clips.join());
    else check('cutlass: every fourth blow throws a paw', clips[3] === 'nk4' && clips[0] !== 'nk4', clips.join());
    check(weapon + ': the four blows hit', hit === 4, hit);

    await fresh([80]); await press('KeyZ'); await wait(1200);
    check(weapon + ': Z throws a paw that hits', (await took())[0] > 0, JSON.stringify(await took()));

    await fresh([60, 120]); await ev(() => { window.__x = window.__game.player.x; }); await press('KeyX'); await wait(1600);
    const gone = await ev(() => window.__game.player.x - window.__x);
    check(weapon + ': X launches the pirate about 200 px', gone > 170 && gone < 230, gone);
    check(weapon + ': X hits everything passed', (await took()).every((d) => d > 0), JSON.stringify(await took()));
    check(weapon + ': the pirate is solid again', await ev(() => !window.__game.player.ghost));

    await fresh([120, 170]); await press('KeyC'); await wait(900);
    check(weapon + ': C does nothing while the paw floats', (await took()).every((d) => d === 0), JSON.stringify(await took()));
    await ev(() => { window.__game.enemies[0].y += 50; }); await wait(1700);
    check(weapon + ': C bursts over both, following the first', (await took()).every((d) => d > 0), JSON.stringify(await took()));
  }

  // Z catches a blow
  await ev(() => window.__game.equip('unarmed')); await wait(300); await fresh([24]);
  await ev(() => { const e = window.__game.enemies[0]; e.def = { ...e.def, detect: 400 }; e.cd = 0; e.state = 'chase'; e.face = Math.PI; });
  let caught = false;
  for (let t = 0; t < 120 && !caught; t++) {
    if (await ev(() => { const e = window.__game.enemies[0], p = window.__game.player; return /wind|tele|attack/.test(e.state) && p.state === 'move'; })) { await ev(() => { window.__game.player.fcd = [0, 0, 0]; window.__game.player.st = window.__game.player.maxSt; }); await press('KeyZ'); await wait(500); caught = await ev(() => window.__game.player.nkC > 0); }
    else await wait(30);
  }
  check('Z sends a blow back', caught);

  // passive: how far a dodge carries, with the fruit and without
  const roll = async (fruit) => { await fresh(); await ev((f) => { const p = window.__game.player; p.fruit = f; p.claw = f ? 1 : 0; }, fruit); await wait(400); const a = await ev(() => window.__game.player.x); await page.keyboard.down('KeyD'); await page.keyboard.press('Space'); await wait(30); await page.keyboard.up('KeyD'); await wait(120); const d = await ev(() => window.__game.player.dodgeDist); await wait(900); return { d, x: (await ev(() => window.__game.player.x)) - a }; };
  const plain = await roll(null), paw = await roll('nikyu');
  check('the dodge goes 15% further', Math.abs(paw.d / plain.d - 1.15) < .001, JSON.stringify([plain, paw]));
  check('and the pirate really gets further', paw.x > plain.x * 1.08, JSON.stringify([plain, paw]));

  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
