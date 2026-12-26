// node tools/test_jiki.js — the basic attacks of the Jiki Jiki no Mi, in a headless browser (Node and Playwright with Chromium)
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
  const fresh = () => ev(() => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fruit = 'jiki'; p.claw = 1; p.state = 'move'; p.move = null; p.combo = 0; p.face = 0; p.st = p.maxSt; p.hp = p.maxHp; const e = window.GAME.DEV.spawn('brute', p.x + 30, p.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; });
  // four blows, one after another: what each one was and what it took
  async function chain() {
    const out = [];
    for (let i = 0; i < 4; i++) {
      await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 30; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; });
      const was = await ev(() => window.__game.enemies[0].hp);
      await page.mouse.move(900, 360); await page.mouse.down(); await wait(50); await page.mouse.up(); await wait(90);
      const m = await ev(() => { const m = window.__game.player.move; return m && { clip: m.clip, jk4: !!m.jk4 }; });
      for (let t = 0; t < 30 && (await ev(() => window.__game.player.state)) === 'attack'; t++) await wait(50);
      out.push({ ...m, took: was - (await ev(() => window.__game.enemies[0].hp)) });
    }
    return out;
  }
  await ev(() => window.__game.equip('unarmed')); await wait(300); await fresh(); const fists = await chain();
  check('bare hands: four different blows of the gauntlet', fists.map((q) => q.clip).join() === 'cast:jikim1,cast:jikim2,cast:jikim3,cast:jikim4', JSON.stringify(fists));
  check('each one hits', fists.every((q) => q.took > 0), JSON.stringify(fists));
  check('the fourth is the hardest', fists[3].took > fists[0].took * 1.3, JSON.stringify(fists));
  check('the scrap is on the pirate', await ev(() => !!window.FRUITKIT && window.__game.player.fruit === 'jiki'));
  // with a sword in the hand
  const had = await ev(() => window.__game.player.wb.kind);
  await ev(() => window.__game.equip('cutlass'));
  await wait(300); const kind = await ev(() => window.__game.player.wb.kind);
  await fresh(); const blade = await chain();
  check('a weapon keeps its own blows', kind === 'cutlass' && blade.every((q) => q.clip && !/jikim/.test(q.clip)), had + ' ' + kind + ' ' + JSON.stringify(blade));
  check('and they hit', blade.every((q) => q.took > 0), JSON.stringify(blade));
  check('the fourth is made heavier, only the fourth', blade.map((q) => q.jk4).join() === 'false,false,false,true', JSON.stringify(blade));
  const K = () => ev(() => [...window.FRUITKIT.of(window.__game.player)._.MEM.keys()].length);
  check('the scrap is worn while fighting', (await K()) === 1); await wait(2600); check('and falls off by itself', (await K()) === 0);
  await fresh(); await ev(() => { window.__game.player.claw = 0; }); const off = await chain();
  check('put away with the technique key: plain blows', off.every((q) => !q.jk4 && !/jikim/.test(q.clip || '')) && (await K()) === 0, JSON.stringify(off));
  // Z, Repel
  for (const weapon of ['unarmed', 'cutlass']) {
    await ev((w) => window.__game.equip(w), weapon); await wait(300); await fresh(); await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; const e = window.__game.enemies[0]; e.x = p.x + 90; });
    const was = await ev(() => ({ hp: window.__game.enemies[0].hp, x: window.__game.enemies[0].x, st: window.__game.player.st }));
    await page.keyboard.down('KeyZ'); await wait(80); await page.keyboard.up('KeyZ'); await wait(1300);
    const now = await ev(() => ({ hp: window.__game.enemies[0].hp, x: window.__game.enemies[0].x, cd: window.__game.player.fcd[0], state: window.__game.player.state }));
    check(weapon + ': Repel hits from a distance and pushes back', now.hp < was.hp && now.x > was.x + 4, JSON.stringify([was, now]));
    check(weapon + ': and then has to cool down', now.cd > 4 && now.state === 'move', JSON.stringify(now));
    await page.keyboard.down('KeyZ'); await wait(80); await page.keyboard.up('KeyZ'); await wait(300);
    check(weapon + ': not before', (await ev(() => window.__game.enemies[0].hp)) === now.hp);
  }
  await wait(600); check('nothing of Repel stays', (await K()) === 0);
  await fresh(); await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; const e = window.__game.enemies[0]; e.x = p.x - 90; });
  const behind = await ev(() => window.__game.enemies[0].hp); await page.keyboard.down('KeyZ'); await wait(80); await page.keyboard.up('KeyZ'); await wait(1300);
  check('it does not hit behind', (await ev(() => window.__game.enemies[0].hp)) === behind);
  // X, Punk Gibson: a swipe. It reaches to both sides, not behind; a Marine is carried off with it, a Captain is not
  const gib = async (kind, weapon, angle = 0, dist = 85) => {
    await ev((w) => window.__game.equip(w), weapon); await wait(300); await fresh();
    await ev(([k, a, d]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fcd = [0, 0, 0]; const e = window.GAME.DEV.spawn(k, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, speed: 0 }; e.hp = e.maxHp = 9000; }, [kind, angle, dist]);
    const look = () => ev(() => { const e = window.__game.enemies[0], p = window.__game.player; return { hp: e.hp, x: e.x - p.x, y: e.y - p.y, cd: p.fcd[1], state: p.state }; });
    const was = await look();
    await page.keyboard.down('KeyX'); await wait(80); await page.keyboard.up('KeyX'); await wait(1900);
    const now = await look();
    return { was, now, moved: Math.hypot(now.x - was.x, now.y - was.y) };
  };
  for (const weapon of ['unarmed', 'cutlass']) {
    const weak = await gib('marine', weapon), strong = await gib('brute', weapon);
    check(weapon + ': Punk Gibson hits far ahead', weak.now.hp < weak.was.hp && strong.now.hp < strong.was.hp, JSON.stringify([weak, strong]));
    check(weapon + ': a Marine is swept sideways', weak.now.y - weak.was.y > 25, JSON.stringify(weak));
    check(weapon + ': a Captain is barely moved', strong.moved < 20, JSON.stringify(strong));
    check(weapon + ': and it has to cool down', strong.now.cd > 8 && strong.now.state === 'move', JSON.stringify(strong.now));
  }
  for (const [name, angle, dist, hit] of [['up to one side', -1.5, 80, true], ['down to the other', 1.5, 80, true], ['behind', Math.PI, 80, false], ['past the fist', 0, 175, false]]) {
    const r = await gib('brute', 'unarmed', angle, dist);
    check('the swipe ' + (hit ? 'reaches ' : 'does not reach ') + name, (r.now.hp < r.was.hp) === hit, JSON.stringify(r));
  }
  await wait(600); check('nothing of the arm stays', (await K()) === 0);
  // C, Damned Punk: a ray that bites six times, far down a straight line
  const beam = async (weapon, dist, off = 0) => {
    await ev((w) => window.__game.equip(w), weapon); await wait(300); await fresh();
    await ev(([d, o]) => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fcd = [0, 0, 0]; const e = window.GAME.DEV.spawn('brute', p.x + d, p.y + o); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, speed: 0 }; e.hp = e.maxHp = 9000; window.__hits = []; let last = 9000; window.__iv = setInterval(() => { if (e.hp < last) { window.__hits.push(last - e.hp); last = e.hp; } }, 20); }, [dist, off]);
    await page.keyboard.down('KeyC'); await wait(80); await page.keyboard.up('KeyC'); await wait(3400);
    return ev(() => { clearInterval(window.__iv); const p = window.__game.player; return { hits: window.__hits, cd: p.fcd[2], state: p.state }; });
  };
  for (const weapon of ['unarmed', 'cutlass']) {
    const r = await beam(weapon, 220);
    check(weapon + ': Damned Punk bites several times far away', r.hits.length >= 4, JSON.stringify(r));
    check(weapon + ': and has to cool down', r.cd > 15 && r.state === 'move', JSON.stringify(r));
  }
  for (const [name, d, o] of [['beside the ray', 200, 90], ['past its end', 520, 0]]) { const r = await beam('unarmed', d, o); check('the ray misses one ' + name, !r.hits.length, JSON.stringify(r)); }
  await wait(600); check('nothing of the blaster stays', (await K()) === 0);
  // the passive: scrap armour
  await ev(() => window.__game.equip('unarmed')); await wait(300); await fresh();
  await ev(() => { const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.jikiN = 0; });
  const plates = () => ev(() => window.__game.player.jikiN | 0);
  check('no plates out of nothing', (await plates()) === 0, await plates());
  await ev(() => { const p = window.__game.player; window.__crate = { x: p.x + 40, y: p.y + 20, r: 8, kind: 'crate', gone: 0 }; window.GAME.obstacles().push(window.__crate); });
  await wait(700); const one = await plates(); check('a crate near by gives a plate', one >= 1 && one < 5, one);
  await wait(7500); check('five at the most', (await plates()) === 5, await plates());
  await ev(() => { const O = window.GAME.obstacles(); O.splice(O.indexOf(window.__crate), 1); });
  const sums = await ev(() => { const p = window.__game.player, K = window.FRUITKIT, e = { x: p.x + Math.cos(p.face + 3) * 20, y: p.y + Math.sin(p.face + 3) * 20 }; const dmg = K.ask(p, 'deal', {}, { fruit: 'jiki' }, p); const h = K.ask(p, 'hurt', e, 100, 10, p); return { dmg, taken: h.dmg, left: p.jikiN }; });
  check('five plates: 15% off a blow and 10% more on a move', Math.abs(sums.taken - 85) < .01 && Math.abs(sums.dmg - 1.1) < .001, JSON.stringify(sums));
  check('the blow knocks one plate off', sums.left === 4, sums.left);
  await ev(() => { const G = window.__game, p = G.player; p.jikiN = 3; p.hp = p.maxHp; p.invuln = 0; const e = window.GAME.DEV.spawn('marine', p.x + 24, p.y); e.hp = e.maxHp = 9000; });
  for (let i = 0; i < 60 && (await plates()) === 3; i++) await wait(200);
  check('a real enemy blow takes a plate', (await plates()) < 3, await plates());
  await ev(() => { window.GAME.DEV.clear(); const p = window.__game.player; p.jikiN = 4; p.jikiIdle = 24.8; }); await wait(600);
  check('left alone, they drop off', (await plates()) === 3, await plates());
  await ev(() => { const p = window.__game.player; p.jikiN = 0; p.jikiWait = 0; p.st = p.maxSt; p.state = 'move'; p.hp = p.maxHp; const e = window.GAME.DEV.spawn('marine', p.x + Math.cos(p.face) * 30, p.y + Math.sin(p.face) * 30); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, speed: 0 }; e.hp = e.maxHp = 9000; });
  await page.keyboard.down('KeyZ'); await wait(80); await page.keyboard.up('KeyZ'); await wait(1200);
  check('striking an armed enemy tears a plate off it', (await plates()) >= 1, await plates());
  check('no errors in the page', !errors.length, errors.join(' | '));
  console.log(passed, 'passed,', failed, 'failed'); await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
