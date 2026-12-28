// node tools/test_abyss.js [online] — the Yami Yami no Mi (id abyss) in a headless browser, on a clock that only moves when this script says so
//   online   two browsers in one room: a friend's dark on the host. Also needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const CLOCK = eval('(' + fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8').match(/const CLOCK = (\(\) => \{[\s\S]*?\n\});/)[1] + ')');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || ROOT] })); PeerServer({ port: 9126, host: '127.0.0.1', path: '/' });
  const S = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => S.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => {
    const page = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(), errors = [];
    page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
    await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9126, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; });
    await page.goto(`http://127.0.0.1:${S.address().port}/game.html`); await page.waitForFunction(() => window.__game && document.fonts.status === 'loaded', null, { timeout: 60000 });
    await require('./fixtures/test-weapons.js')(page);
    return { page, errors };
  };
  const H = await open(), J = await open();
  const press = (page, label) => page.evaluate((l) => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes(l)).click(); }, label);
  await press(H.page, 'Open a new room'); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
  for (const P of [J, H]) await P.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 });
  await J.page.evaluate(() => window.__game.eatFruit('abyss')); await wait(1500);
  for (const [name, key, dx, mark, clipName] of [['basic attack', 'mouse', 32, 'ab_dim', 'ab_m1'], ['Void Grip', 'KeyZ', 90, 'ab_held', 'ab_z'], ['Event Horizon', 'KeyX', 100, 'ab_sunk', 'ab_x'], ['Supernova', 'KeyC', 130, 'ab_up', 'ab_c']]) {
    await H.page.evaluate((dx) => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + dx, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }, dx);
    await wait(900);
    await J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; });
    if (key === 'mouse') { await J.page.mouse.move(900, 360); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); } else { await J.page.keyboard.down(key); await wait(80); await J.page.keyboard.up(key); }
    let host = false, friend = false, clip = false, wide = 0, shot = false;
    for (let i = 0; i < 60; i++) {
      await wait(90);
      const h = await H.page.evaluate(() => { const e = window.__game.enemies[0], q = [...window.__game.mates.values()][0]; return { marks: Object.keys((e && e.marks) || {}), hp: e && e.hp, clip: (q.move && q.move.clip) || '', t: q.t, w: document.getElementById('game').width }; });
      const j = await J.page.evaluate(() => Object.keys((window.__game.enemies[0] && window.__game.enemies[0].marks) || {}));
      host = host || (h.marks.includes(mark) && h.hp < 9000); friend = friend || j.includes(mark); clip = clip || h.clip.includes(clipName); wide = Math.max(wide, h.w);
      if (key === 'KeyC' && !shot && h.clip.includes('ab_c') && h.t > 1.2 && process.env.SHOT) { shot = true; fs.writeFileSync(process.env.SHOT, await H.page.screenshot()); }
    }
    check(`online, ${name}: hurts and marks on the host`, host); check(`online, ${name}: the friend who did it sees the mark`, friend); check(`online, ${name}: the host sees the friend's move`, clip);
    if (key === 'KeyC') check('online, Supernova: the view draws back for the one watching too', wide > 800, String(wide));
  }
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}

if (process.argv[2] === 'online') online(); else (async () => {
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
      await page.keyboard.down('KeyC'); await run(60); await page.keyboard.up('KeyC'); await run(2300); const mid = await ev(() => [window.__game.enemies[0].hp, window.__game.enemies[0].x, window.__game.player.abFed]); await run(3000);
      return { x, mid, took: 9000 - (await ev(() => window.__game.enemies[0].hp)), marks: await ev(() => Object.keys(window.__game.enemies[0].marks || {})) };
    };
    const empty = await cast(0), full = await cast(5);
    check('C: draws them in, then bursts', empty.mid[1] < empty.x - 5 && empty.took > 3 * (9000 - empty.mid[0]) && !empty.marks.length, JSON.stringify(empty));
    check('C: five swallows make it hit harder, and are spent', full.took > empty.took * 1.25 && !full.mid[2], JSON.stringify([empty.took, full]));
  }
  {
    await run(9000);
    const price = await ev(() => { const G = window.__game, F = window.FRUITKIT, p = G.player, W = { player: p }; return [F.ask(p, 'deal', {}, {}, p, W), F.ask(p, 'hurt', {}, 100, 10, p, W).dmg]; });
    check('passive: deals and takes a tenth more', price[0] === 1.1 && price[1] === 110, JSON.stringify(price));
    await ev(([home]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); G.equip('unarmed'); p.x = home[0]; p.y = home[1]; p.face = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.hp = p.maxHp; p.haki = 0; p.fcd = [0, 0, 0]; const e = window.GAME.DEV.spawn('admiral', p.x + 90, p.y); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; }, [home]);
    await run(100); await page.keyboard.down('KeyZ'); await run(60); await page.keyboard.up('KeyZ');
    let seen = false, hp = [];
    for (let t = 0; t < 1400; t += 50) { await run(50); const q = await ev(() => { const e = window.__game.enemies[0]; return [!!(e.marks && e.marks.ab_snuff), e.hp, e.b && e.b.lit !== false]; }); seen = seen || q[0]; hp.push(q[1]); }
    const took = 9000 - hp[hp.length - 1];
    check('passive: the grip turns the Admiral solid, and the crush lands in full', seen && took > 120, JSON.stringify([seen, took]));
    await run(4000); check('passive: and it wears off', await ev(() => !(window.__game.enemies[0].marks || {}).ab_snuff));
  }
  check('no page errors', !errors.length, errors.join(' | '));
  console.log(`${passed} passed, ${failed} failed`); await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})();
