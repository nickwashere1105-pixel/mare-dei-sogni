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
  await require('./fixtures/test-weapons.js')(page);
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
  // Z: it winds round, holds, squeezes three times, and lets go
  const press = async () => { await page.keyboard.down('KeyZ'); await wait(70); await page.keyboard.up('KeyZ'); };
  const foe = () => ev(() => { const e = window.__game.enemies[0]; return { lost: 9000 - e.hp, held: !!(e.marks && e.marks.ya_snare), n: window.FRUITKIT && 0 }; });
  await fresh([110]); await ev(() => { window.__game.player.fcd = [0, 0, 0]; }); await press(); await wait(700); const a = await foe();
  check('Z hits at a distance and holds', a.lost > 0 && a.held, JSON.stringify(a));
  await wait(1800); const b = await foe(); check('Z squeezes on and then lets go', b.lost > a.lost && !b.held, JSON.stringify([a, b]));
  const st = await ev(() => window.__game.player.st); await press(); await wait(500); check('Z waits for its cooldown', (await foe()).lost === b.lost, st);
  const boss = async (kind, strong) => { await fresh(); await ev(([k, st]) => { const p = window.__game.player; p.fcd = [0, 0, 0]; const e = window.GAME.DEV.spawn(k, p.x + 90, p.y); e.cd = 99; e.def = { ...e.def, detect: 0 }; if (st) e.def.weak = false; window.__hp = e.hp; }, [kind, strong]); await press(); await wait(450); const held = await ev(() => { const e = window.__game.enemies[0]; return !!(e.marks && e.marks.ya_snare); }); await wait(1800); return { held, lost: await ev(() => window.__hp - window.__game.enemies[0].hp) }; };
  const big = await boss('rogue', true); check('a strong enemy is held and hurt', big.held && big.lost > 0, JSON.stringify(big));
  const adm = await boss('admiral'); check('the Admiral is hurt and never held', !adm.held && adm.lost > 0, JSON.stringify(adm));
  // the training dummy has no description of its own: the snare must wind round it like round anybody else
  await fresh(); await ev(() => { const p = window.__game.player, d = window.__game.dummy; window.GAME.DEV.put(p, d.x - 80, d.y); p.face = 0; p.fcd = [0, 0, 0]; d.dps.length = 0; }); await press(); await wait(2600);
  const hits = await ev(() => window.__game.dummy.dps.length); check('the snare hits and squeezes the training dummy', hits === 4 && !errors.length, JSON.stringify([hits, errors.slice(0, 2)]));
  // X: shoves what is in front, and turns away what comes from there
  const pressX = async () => { await page.keyboard.down('KeyX'); await wait(70); await page.keyboard.up('KeyX'); };
  await fresh([60]); await ev(() => { window.__game.player.fcd = [0, 0, 0]; window.__x = window.__game.enemies[0].x; }); await pressX(); await wait(1500);
  const sh = await ev(() => ({ moved: window.__game.enemies[0].x - window.__x, lost: 9000 - window.__game.enemies[0].hp })); check('X hurts and shoves', sh.lost > 0 && sh.moved > 15 && sh.moved <= 130, JSON.stringify(sh));
  const bite = async (dx) => { await fresh(); await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.invuln = 0; }); await pressX(); await wait(200); return ev((d) => { const p = window.__game.player; p.invuln = 0; const e = window.GAME.DEV.spawn('brute', p.x + d, p.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; const r = window.__game.hitPlayer(e, 40, 10); return [r, p.maxHp - p.hp]; }, dx); };
  const ahead = await bite(150), behind = await bite(-40); check('a blow from the front is turned away, one from behind lands', ahead[0] === 'dodged' && ahead[1] === 0 && behind[0] === 'hit' && behind[1] > 0, JSON.stringify([ahead, behind]));
  await bite(150); await wait(900); check('a shot from far off is sent back', (await took())[0] > 0, JSON.stringify(await took()));
  // C: nothing at once, then the rain and the great arrow on everyone inside, and nothing left
  const pressC = async () => { await page.keyboard.down('KeyC'); await wait(70); await page.keyboard.up('KeyC'); };
  await fresh([130, 180]); await ev(() => { window.__game.player.fcd = [0, 0, 0]; }); await pressC(); await wait(900);
  check('C does not hurt while the marks show', (await took()).every((d) => d === 0), JSON.stringify(await took()));
  await wait(900); const r1 = await took(); await wait(2500); const r2 = await took();
  check('the rain hurts both, and the great arrow more', r1.every((d) => d > 0) && r2.every((d, i) => d > r1[i] * 1.5), JSON.stringify([r1, r2]));
  check('C waits for its cooldown and leaves nothing behind', await ev(() => window.__game.player.fcd[2] > 10));
  // passives
  await fresh(); await ev(() => { const p = window.__game.player; p.yaBent = 0; p.invuln = 0; });
  const shoot = (d) => ev((dx) => { const p = window.__game.player; p.invuln = 0; p.state = 'move'; p.hp = p.maxHp; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', p.x + dx, p.y); e.cd = 99; e.def = { ...e.def, detect: 0 }; return window.__game.hitPlayer(e, 20, 5); }, d);
  const s1 = await shoot(160), s2 = await shoot(160); await wait(900); await ev(() => { window.__game.player.yaBent = 0; }); const s3 = await shoot(30);
  check('Bent Flight: one far blow in eight seconds bends away, close ones land', s1 === 'dodged' && s2 === 'hit' && s3 === 'hit', [s1, s2, s3].join());
  // the same dart, on a free enemy and on a bound one (a squeeze may land meanwhile, so the dart is measured by itself)
  const mult = await ev(() => { const K = window.FRUITKIT, p = window.__game.player, t = window.__game.enemies[0], free = K.ask(p, 'deal', t, { fruit: 'ya', clip: 'cast:yam1' }); return free; });
  check('Marked Prey: nothing extra on a free enemy', mult === 1, mult);
  await fresh([110]); await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; }); await press(); await wait(550);
  const prey = await ev(() => { const K = window.FRUITKIT, p = window.__game.player, t = window.__game.enemies[0], m = { fruit: 'ya', clip: 'cast:yam1' }; return [K.ask(p, 'deal', t, { kit: 1, clip: 'light1' }), K.ask(p, 'deal', t, m), K.ask(p, 'deal', t, m)]; });
  check('Marked Prey: 15% more from the next arrow only', prey.join() === '1,1.15,1', prey.join());
  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
