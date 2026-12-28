// node tools/test_wado.js — the named swords (Wado Ichimonji, Sandai Kitetsu, Shusui, Enma) and their moves, in a headless browser with a clock of its own. Needs Node and Playwright with Chromium.
// node tools/test_wado.js online — two browsers in one room: a guest's sword moves on the host. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { start } = require('./test_ope.js');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

async function main() {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  await ev(() => { window.__game.player.fruit = null; });
  await T.hold('wado'); await run(1500);
  const state = () => ev(() => { const p = window.__game.player; return { clip: p.state === 'attack' && p.move.clip, st: p.st, x: p.x, wcd: { ...(p.wcd || {}) }, hp: window.__game.enemies.map((e) => e.hp), w: p.wb.w.id, skill: p.wb.skill.name }; });
  const ready = () => ev(() => { const p = window.__game.player; p.wcd = {}; p.st = p.maxSt; p.state = 'move'; p.move = null; p.face = 0; p.lock = null; });
  const press = async (k, ms = 1700) => { await T.key(k, 50); await run(ms); };
  check('the sword is in the hand', (await state()).w === 'wado' && (await state()).skill === 'Shishi Sonson');
  for (const [kind, name] of [['marine', 'an ordinary enemy'], ['brute', 'a captain']]) {
    await T.foes([[kind, 70, 0], [kind, -70, 0]]); await ready(); const x0 = (await state()).x;
    await T.key('KeyF', 50); await run(450); const mid = await state(); await run(1300); const s = await state();
    check(`Shishi Sonson cuts ${name} (${9000 - s.hp[0]}), once, and not behind`, s.hp[0] < 9000 && s.hp[1] === 9000, JSON.stringify(s));
    check('the cuts open after the pass, not during it', mid.hp[0] === 9000 && mid.x > x0 + 60 && mid.clip === 'cast:wado1', JSON.stringify([mid, x0]));
    check(`it carries the pirate through (${(s.x - x0).toFixed(0)}) and ends by itself`, s.x - x0 > 100 && !s.clip, JSON.stringify(s));
  }
  await T.foes([['brute', 70, 0]]); await ready(); const st0 = (await state()).st; await T.key('KeyF', 50); let s = await state();
  check(`stamina and a ${s.wcd.wado1.toFixed(1)}s cooldown`, s.st <= st0 - 29 && s.wcd.wado1 > 6, JSON.stringify(s)); await run(1700);
  const h = (await state()).hp[0]; await ev(() => { const p = window.__game.player; p.st = p.maxSt; p.state = 'move'; p.move = null; }); await press('KeyF', 300); check('it cannot be used again while it waits', !(await state()).clip && (await state()).hp[0] === h);
  await T.foes([['brute', 200, 0], ['marine', 230, 12], ['marine', -120, 0], ['marine', 340, 0]]); await ready(); await press('KeyY'); s = await state();
  check(`36 Pound Phoenix flies through both and hurts each once (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] < 900, JSON.stringify(s));
  check('not behind, not past its range', s.hp[2] === 9000 && s.hp[3] === 9000 && !s.clip && s.wcd.wado2 > 5, JSON.stringify(s));
  // a wall of nothing left behind
  await ev(() => window.GAME.DEV.clear()); await ready(); await T.key('KeyF', 50); await run(250); await ev(() => { const p = window.__game.player; p.state = 'move'; p.move = null; }); await run(1500); check('broken off mid-way, nothing stays', !(await state()).clip);
  await T.hold('unarmed'); await T.foes([['brute', 40, 0]]); await ready(); await press('KeyY', 400); s = await state(); check('bare-handed, Y does nothing and F is the style skill', !s.clip && s.hp[0] === 9000, JSON.stringify(s));
  await T.hold('katana'); await ready(); await T.key('KeyF', 50); s = await state(); check('another blade keeps the style skill', s.clip === 'skill', JSON.stringify(s)); await run(1500);
  // Sandai Kitetsu
  await T.hold('kitetsu'); await run(1500); check('Sandai Kitetsu is in the hand', (await state()).w === 'kitetsu' && (await state()).skill === 'Yakkodori');
  await T.foes([['brute', 180, 0], ['marine', 280, 8], ['marine', -100, 0], ['marine', 390, 0]]); await ready(); await press('KeyF'); s = await state();
  check(`Yakkodori flies through both, far, once each (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] < 700, JSON.stringify(s));
  check('not behind, not past its range, and a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && !s.clip && s.wcd.kite1 > 3, JSON.stringify(s));
  await T.foes([['brute', 70, 0], ['marine', 150, 10], ['marine', -70, 0], ['marine', 70, 90], ['marine', 250, 0]]); await ready(); const k0 = (await state()).st; await T.key('KeyY', 50); await run(300);
  check('Baki lands only when the blade comes down', (await state()).hp[0] === 9000 && (await state()).clip === 'cast:kite2'); await run(1700); s = await state();
  check(`Baki splits everyone on its line (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000, JSON.stringify(s));
  check('not behind, beside or past it; stamina and a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.hp[4] === 9000 && s.wcd.kite2 > 8 && s.st < k0 && !s.clip, JSON.stringify(s));
  // Shusui
  await T.hold('shusui'); await run(1500); check('Shusui is in the hand', (await state()).w === 'shusui' && (await state()).skill === 'Daishinkan');
  await T.foes([['brute', 110, 0], ['marine', 260, 8], ['marine', -90, 0], ['marine', 150, 100]]); await ready(); const sx = (await state()).x, s0 = (await state()).st; await T.key('KeyF', 50); await run(350);
  check('Daishinkan runs in before it strikes', (await state()).x > sx + 30 && (await state()).hp[0] === 9000, JSON.stringify(await state())); await run(1700); s = await state();
  check(`the shock runs on through both (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000, JSON.stringify(s));
  check('not behind or beside; stamina and a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.shu1 > 7 && s.st < s0 && !s.clip, JSON.stringify(s));
  await T.foes([['brute', 120, 0], ['marine', 260, 14], ['marine', -90, 0], ['marine', 400, 0]]); await ready(); await press('KeyY', 2600); s = await state();
  check(`360 Pound Phoenix bores through both, once each (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] < 1400, JSON.stringify(s));
  check('not behind, not past its range; a long cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.shu2 > 11 && !s.clip, JSON.stringify(s));
  // Enma
  await T.hold('enma'); await run(1500); check('Enma is in the hand', (await state()).w === 'enma' && (await state()).skill === 'Hiryu Kaen');
  await T.foes([['brute', 150, 0], ['marine', 165, 30], ['marine', -90, 0], ['marine', 320, 0]]); await ready(); const ex = (await state()).x, es = (await state()).st; await T.key('KeyF', 50); await run(350);
  check('Hiryu Kaen leaps before it cuts', (await state()).x > ex + 40 && (await state()).hp[0] === 9000, JSON.stringify(await state())); await run(560); const first = await state();
  await run(1800); s = await state();
  check(`it cuts where it lands (${9000 - first.hp[0]}) and both burn on (${first.hp[0] - s.hp[0]}, ${first.hp[1] - s.hp[1]})`, first.hp[0] < 9000 && first.hp[1] < 9000 && s.hp[0] < first.hp[0] && s.hp[1] < first.hp[1], JSON.stringify([first.hp, s.hp]));
  check('nobody else; stamina and a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.enma1 > 7 && s.st < es + 1 && !s.clip, JSON.stringify(s));
  await T.foes([['brute', 120, 0], ['marine', 240, 48], ['marine', -90, 0], ['marine', 440, 0]]); await ready(); await press('KeyY', 3400); s = await state();
  check(`1080 Pound Phoenix: three cuts, the middle of them hurting most (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] > 9000 - s.hp[1], JSON.stringify(s));
  check('not behind, not past its range; the longest cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.enma2 > 15 && !s.clip, JSON.stringify(s));
  // Ame no Habakiri
  await T.hold('habakiri'); await run(1500); check('Ame no Habakiri is in the hand', (await state()).w === 'habakiri' && (await state()).skill === 'Heavenly Severance');
  await T.foes([['brute', 120, 0], ['marine', 300, 20], ['marine', -90, 0], ['marine', 150, 120]]); await ready(); const hs = (await state()).st; await T.key('KeyF', 50); await run(2800); s = await state();
  check(`Heavenly Severance cuts through both, far out (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000, JSON.stringify(s));
  check('not behind or beside; stamina and a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.hab1 > 8 && s.st < hs + 1 && !s.clip, JSON.stringify(s));
  await T.foes([['brute', 150, 0], ['marine', 150, 150], ['marine', -200, 0], ['marine', 340, 0]]); await ready(); await T.key('KeyY', 50); await run(900); const calm = await state();
  check('Ama no Ryu strikes only once the blade comes down', calm.hp[0] === 9000, JSON.stringify(calm.hp)); await run(2600); s = await state();
  check(`it lands hard, its circle reaches farther but weaker (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000 && 9000 - s.hp[0] > 2 * (9000 - s.hp[1]), JSON.stringify(s));
  check('not past the circle; the longest cooldown', s.hp[2] === 9000 && s.wcd.hab2 > 19 && !s.clip, JSON.stringify(s));
  // Yoru
  await T.hold('yoru'); await run(1500); check('Yoru is in the hand', (await state()).w === 'yoru' && (await state()).skill === "World's Edge");
  await T.foes([['brute', 130, 0], ['marine', 420, 10], ['marine', -90, 0], ['marine', 150, 130]]); await ready(); await press('KeyF', 2800); s = await state();
  check(`World's Edge crosses the field through both (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000, JSON.stringify(s));
  check('not behind or beside; a cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.yoru1 > 11 && !s.clip, JSON.stringify(s));
  await T.foes([['brute', 130, 0], ['marine', 340, 0], ['marine', -90, 0], ['marine', 200, 90]]); await ready(); await T.key('KeyY', 50); await run(1100); const still = await state();
  check('Black Horizon strikes only after the blade has been raised', still.hp[0] === 9000, JSON.stringify(still.hp)); await run(2800); s = await state();
  check(`it divides both along the line (${9000 - s.hp[0]}, ${9000 - s.hp[1]})`, s.hp[0] < 9000 && s.hp[1] < 9000, JSON.stringify(s));
  check('narrow: not beside, not behind; the longest cooldown', s.hp[2] === 9000 && s.hp[3] === 9000 && s.wcd.yoru2 > 24 && !s.clip, JSON.stringify(s));
  // obtaining it: the weapon chest
  await ev(() => { window.GAME.equipSlot('main', null); window.__game.openMenu('weaponchest'); }); await run(300);
  await ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Wado Ichimonji')).click()); await run(300); check('the weapon chest hands it over', (await state()).w === 'wado');
  await ev(() => { window.GAME.equipSlot('main', null); window.__game.openMenu('weaponchest'); }); await run(300);
  await ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Sandai Kitetsu')).click()); await run(300); check('and the other one', (await state()).w === 'kitetsu');
  await ev(() => { window.GAME.equipSlot('main', null); window.__game.openMenu('weaponchest'); }); await run(300);
  await ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Shusui')).click()); await run(300); check('and the black blade', (await state()).w === 'shusui');
  await ev(() => { window.GAME.equipSlot('main', null); window.__game.openMenu('weaponchest'); }); await run(300);
  await ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Enma')).click()); await run(300); check('and Enma', (await state()).w === 'enma');
  await ev(() => { window.GAME.equipSlot('main', null); window.__game.openMenu('weaponchest'); }); await run(300);
  await ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Ame no Habakiri')).click()); await run(300); check('and Ame no Habakiri', (await state()).w === 'habakiri');
  await ev(() => { window.GAME.equipSlot('main', null); window.__game.openMenu('weaponchest'); }); await run(300);
  await ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Yoru')).click()); await run(300); check('and Yoru', (await state()).w === 'yoru');
  await T.hold('wado');
  // the Admiral of Light, in her own grove
  await ev(() => { window.GAME.travel(window.GROVE13.ID); }); await run(4000); await ev(() => { window.ADMIRAL.start(true); if (window.ADMIRAL.S.cine) { window.ADMIRAL.S.cine.t = 9; window.ADMIRAL.skip(); } }); await run(1500);
  for (const [k, name, dx] of [['KeyF', 'Shishi Sonson', 80], ['KeyY', '36 Pound Phoenix', 140]]) {
    await ready(); const b = await ev((d) => { const p = window.__game.player, e = window.__game.enemies.find((q) => q.def.figure); window.GAME.DEV.put(p, e.x - d, e.y); p.face = 0; p.hp = p.maxHp; e.cd = 9; return { hp: e.hp, post: e.posture }; }, dx);
    await T.key(k, 50); await run(1700); const a = await ev(() => { const e = window.__game.enemies.find((q) => q.def.figure); return { hp: e.hp, post: e.posture }; });
    check(`${name} reaches the Admiral`, a.hp < b.hp || a.post !== b.post, JSON.stringify([b, a]));
  }
  check('no errors', !T.errors.length, T.errors.slice(0, 4).join(' | '));
  await T.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}

async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9131, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9131, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await require('./fixtures/test-weapons.js')(page); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await require('./fixtures/test-weapons.js')(J.page);
  await require('./fixtures/test-weapons.js')(H.page);
  await J.page.evaluate(() => { const G = window.__game, u = G.player; u.fruit = null; window.GAME.equipSlot('main', window.GAME.inv.add('wado', 1).uid ?? null); u.face = 0; }); await wait(900);
  const press = async (k) => { await J.page.keyboard.down(k); await wait(90); await J.page.keyboard.up(k); };
  const foes = async (dx) => { await H.page.evaluate((d) => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + d, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }, dx); await wait(900); await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.lock = null; p.st = p.maxSt; p.wcd = {}; p.state = 'move'; p.move = null; }); };
  // the host's copy of the guest, and what the host draws of the move
  await H.page.evaluate(() => { window.__clips = []; setInterval(() => { const q = [...window.__game.mates.values()][0]; if (q && q.move) window.__clips.push(q.move.clip); }, 30); });
  for (const [k, clip, dx] of [['KeyF', 'cast:wado1', 70], ['KeyY', 'cast:wado2', 150]]) {
    await foes(dx); await H.page.evaluate(() => { window.__clips.length = 0; }); await press(k); await wait(2500);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  await J.page.evaluate(() => window.GAME.equipSlot('main', window.GAME.inv.add('kitetsu', 1).uid ?? null)); await wait(900);
  for (const [k, clip, dx] of [['KeyF', 'cast:kite1', 180], ['KeyY', 'cast:kite2', 70]]) {
    await foes(dx); await H.page.evaluate(() => { window.__clips.length = 0; }); await press(k); await wait(2500);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  await J.page.evaluate(() => window.GAME.equipSlot('main', window.GAME.inv.add('shusui', 1).uid ?? null)); await wait(900);
  for (const [k, clip, dx] of [['KeyF', 'cast:shu1', 150], ['KeyY', 'cast:shu2', 160]]) {
    await foes(dx); await H.page.evaluate(() => { window.__clips.length = 0; }); await press(k); await wait(3200);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  await J.page.evaluate(() => window.GAME.equipSlot('main', window.GAME.inv.add('enma', 1).uid ?? null)); await wait(900);
  for (const [k, clip, dx] of [['KeyF', 'cast:enma1', 150], ['KeyY', 'cast:enma2', 160]]) {
    await foes(dx); await H.page.evaluate(() => { window.__clips.length = 0; }); await press(k); await wait(4000);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  await J.page.evaluate(() => window.GAME.equipSlot('main', window.GAME.inv.add('habakiri', 1).uid ?? null)); await wait(900);
  for (const [k, clip, dx] of [['KeyF', 'cast:hab1', 120], ['KeyY', 'cast:hab2', 140]]) {
    await foes(dx); await H.page.evaluate(() => { window.__clips.length = 0; }); await press(k); await wait(4000);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  await J.page.evaluate(() => window.GAME.equipSlot('main', window.GAME.inv.add('yoru', 1).uid ?? null)); await wait(900);
  for (const [k, clip, dx] of [['KeyF', 'cast:yoru1', 150], ['KeyY', 'cast:yoru2', 140]]) {
    await foes(dx); await H.page.evaluate(() => { window.__clips.length = 0; }); await press(k); await wait(4000);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    check(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
(process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
