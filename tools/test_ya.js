// node tools/test_ya.js — the Ya Ya no Mi, in a headless browser (Node and Playwright with Chromium)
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
  const ev = (f, a) => page.evaluate(f, a), wait = (ms) => page.waitForTimeout(ms);
  await wait(1500);
  const home = await ev(() => [window.__game.player.x, window.__game.player.y + 62]);
  const fresh = (dx = []) => ev(([at, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.fruit = 'ya'; p.claw = 1; p.state = 'move'; p.move = null; p.combo = 0; p.face = 0; p.st = p.maxSt; p.hp = p.maxHp; for (const d of at) { const e = window.GAME.DEV.spawn('brute', p.x + d, p.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; } }, [dx, home]);
  const took = () => ev(() => window.__game.enemies.map((e) => 9000 - e.hp));
  const idle = async () => { for (let t = 0; t < 80 && (await ev(() => window.__game.player.state)) === 'attack'; t++) await wait(50); await wait(500); };
  const click = async () => { await page.mouse.down(); await wait(50); await page.mouse.up(); await wait(90); };
  await page.mouse.move(900, 360);
  for (const weapon of ['unarmed', 'cutlass']) {
    await ev((w) => window.__game.equip(w), weapon); await wait(300);
    await fresh(); const clips = [], did = [];
    for (let i = 0; i < 4; i++) {
      await ev(([i, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); const e = window.GAME.DEV.spawn('brute', p.x + 36, p.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; p.face = 0; p.st = p.maxSt; p.combo = i; p.comboT = 0; }, [i, home]);
      await wait(200); await click();
      clips.push(await ev(() => { const m = window.__game.player.move; return m && (m.ya4 ? 'ya4' : m.clip); }));
      await idle(); did.push((await took())[0]);
    }
    if (weapon === 'unarmed') check('bare hands: the four arrow blows', clips.join() === 'cast:yam1,cast:yam2,cast:yam3,cast:yam4', clips.join());
    else check('cutlass: keeps its blows, the fourth looses an arrow', clips[3] === 'ya4' && clips.slice(0, 3).every((c) => /^light/.test(c)), clips.join());
    check(weapon + ': every blow hits', did.every((d) => d > 0), JSON.stringify(did));
  }
  await ev(() => window.__game.equip('unarmed')); await wait(300);
  await fresh([90]); await click(); await idle(); check('a dart hits at a distance', (await took())[0] > 0);
  await fresh([80, 140]); await ev(() => { window.__game.player.combo = 3; window.__game.player.comboT = 0; }); await click(); await idle(); check('the bolt goes through both', (await took()).every((d) => d > 0), JSON.stringify(await took()));
  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
