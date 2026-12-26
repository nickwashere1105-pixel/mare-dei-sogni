// node tools/test_magu.js — the Magu Magu no Mi, in a headless browser (Node and Playwright with Chromium)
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
  const home = await ev(() => [window.__game.player.x, window.__game.player.y]);
  const fresh = () => ev((h) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.fruit = 'magu'; p.claw = 1; p.state = 'move'; p.move = null; p.combo = 0; p.face = 0; p.st = p.maxSt; p.hp = p.maxHp; const e = window.GAME.DEV.spawn('brute', p.x + 32, p.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; }, home);
  const idle = async () => { for (let t = 0; t < 80 && (await ev(() => window.__game.player.state)) === 'attack'; t++) await wait(50); };
  await page.mouse.move(900, 360);
  for (const weapon of ['unarmed', 'cutlass']) {
    await ev((w) => window.__game.equip(w), weapon); await wait(300); await fresh();
    const clips = []; let hit = 0, burned = 0;
    for (let i = 0; i < 4; i++) {
      await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 32; e.y = p.y; e.vx = e.vy = 0; e.burnT = 0; p.face = 0; p.st = p.maxSt; });
      const was = await ev(() => window.__game.enemies[0].hp);
      await page.mouse.down(); await wait(50); await page.mouse.up(); await wait(90);
      clips.push(await ev(() => { const m = window.__game.player.move; return m && m.clip; }));
      await idle();
      const [hp, burn] = await ev(() => [window.__game.enemies[0].hp, window.__game.enemies[0].burnT]); if (hp < was) hit++; if (burn > 0) burned++;
    }
    check(weapon + ': four magma blows in order', clips.join() === 'cast:magujab,cast:maguleft,cast:maguupper,cast:maguslam', clips.join());
    check(weapon + ': the four blows hit', hit === 4, hit);
    check(weapon + ': each one burns', burned === 4, burned);
  }
  // the right click: lunge in, one hit going in, a second from inside
  for (const weapon of ['unarmed', 'cutlass']) {
    await ev((w) => window.__game.equip(w), weapon); await wait(300); await fresh();
    await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 80; window.__x = p.x; });
    await page.mouse.down({ button: 'right' }); await wait(50); await page.mouse.up({ button: 'right' });
    const seen = []; let last = 9000;
    for (let i = 0; i < 90; i++) { const hp = await ev(() => window.__game.enemies[0].hp); if (hp < last - 20) seen.push(last - hp); last = hp; await wait(20); }
    check(weapon + ': right click lunges to them', (await ev(() => window.__game.player.x - window.__x)) > 25);
    check(weapon + ': it hits going in and again from inside, harder', seen.length === 2 && seen[1] > seen[0] * 1.8, JSON.stringify(seen));
    check(weapon + ': and leaves them burning', (await ev(() => window.__game.enemies[0].burnT)) > 0);
  }
  await ev(() => { window.__game.player.claw = 0; }); await fresh(); await ev(() => { window.__game.player.claw = 0; });
  await page.mouse.down(); await wait(50); await page.mouse.up(); await wait(90);
  check('with the technique key the weapon attacks', !/magu/.test(await ev(() => (window.__game.player.move || {}).clip || '')));
  check('it never drops while unfinished', await ev(() => window.COMBAT.FRUITS.magu.off === true));
  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
