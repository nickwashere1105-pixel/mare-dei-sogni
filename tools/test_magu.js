// node tools/test_magu.js — the Magu Magu no Mi, in a headless browser (Node and Playwright with Chromium)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const HERE = path.join(__dirname, '..');
// two browsers in one room: what a guest's moves do on the host, and what the host sees of them
async function together(browser) {
  let PeerServer; try { ({ PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] }))); } catch { console.log('two players: skipped, the npm package peer is not installed'); return; }
  const T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8'), cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
  const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, http);
  const P = PeerServer({ port: 9125, host: '127.0.0.1', path: '/' }), S = await serve(HERE);
  const init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9125, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const H = await open(browser, S.url, false, init), J = await open(browser, S.url, false, init);
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await H.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 60000 }); await wait(1500);
  await J.page.evaluate(() => { const G = window.__game, p = G.player; p.fruit = null; G.eatFruit('magu'); });
  const put = (kind, dx, cd) => H.page.evaluate(([k, x, c]) => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn(k, q.x + x, q.y); e.cd = c; if (c) e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; e.wm = false; e.wander = 999; }, [kind, dx, cd]);
  const ready = () => J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; p.lock = null; p.maguCd = 0; });
  for (const [name, key, clip, time, dx] of [['M1', 'm', 'cast:magujab', 900, 34], ['right click', 'r', 'cast:magumeigo', 1600, 50], ['Z', 'KeyZ', 'cast:magufunka', 2400, 110], ['X', 'KeyX', 'cast:maguimpact', 2400, 120], ['C', 'KeyC', 'cast:magurain', 5200, 110]]) {
    await put('brute', dx, 999); await wait(900); await ready();
    if (key === 'm' || key === 'r') { const button = key === 'r' ? 'right' : 'left'; await J.page.mouse.move(900, 360); await J.page.mouse.down({ button }); await wait(80); await J.page.mouse.up({ button }); } else { await J.page.keyboard.down(key); await wait(80); await J.page.keyboard.up(key); }
    let seen = false, shot = false; for (let t = 0; t < time; t += 80) { await wait(80); const c = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; }); if (c === clip) seen = true; if (process.env.SHOTS && !shot && t >= time * .4) { shot = true; await H.page.screenshot({ path: `${process.env.SHOTS}/host-${clip.slice(5)}.png` }); } }
    const hp = await H.page.evaluate(() => window.__game.enemies[0].hp);
    check(`two players, ${name}: the guest's blow hurts on the host`, hp < 9000, String(hp)); check(`two players, ${name}: the host sees the move`, seen);
  }
  await H.page.evaluate(() => window.GAME.DEV.clear()); await J.page.evaluate(() => { window.__game.player.x += 120; }); await wait(1200); // apart from the host, so that he goes for the guest
  await ready(); await put('marine', 24, 0);
  let hole = false, burn = false, mine = false; for (let t = 0; t < 4000 && !(hole && burn && mine); t += 40) { await wait(40); const v = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return { fk: q.fk, burn: window.__game.enemies[0] && window.__game.enemies[0].burnT }; }); if (Array.isArray(v.fk) && v.fk.length === 2) hole = true; if (v.burn > 0) burn = true; if (await J.page.evaluate(() => window.__game.player.maguCd > 0)) mine = true; }
  check('two players, passives: the blow goes through the guest', mine, JSON.stringify(await J.page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; return { x: p.x, hp: p.hp, max: p.maxHp, cd: p.maguCd, e: e && { x: e.x, s: e.state, hp: e.hp } }; }))); check('two players, passives: the host sees the magma body', hole); check('two players, passives: the attacker burns on the host', burn);
  check('two players: no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  S.close && S.close();
}
(async () => {
  const S = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(ROOT, u === '/' ? 'index.html' : u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => S.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  await page.goto(`http://127.0.0.1:${S.address().port}/game.html`);
  await page.waitForFunction(() => window.__game && document.fonts.status === 'loaded', null, { timeout: 60000 });
  await require('./fixtures/test-weapons.js')(page);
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
  // Z: the magma runs under the ground and punches up from below, once per cooldown
  await ev(() => window.__game.equip('unarmed')); await wait(300); await fresh();
  await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 90; window.__st = p.st; p.fcd = [0, 0, 0]; });
  const press = async () => { await page.keyboard.down('KeyZ'); await wait(70); await page.keyboard.up('KeyZ'); };
  await press(); await wait(150);
  const [cd, st] = await ev(() => [window.__game.player.fcd[0], window.__st - window.__game.player.st]);
  check('Z costs stamina and starts its cooldown', cd > 5 && st > 15, JSON.stringify([cd, st]));
  await wait(2200);
  check('Z: a fist comes up under a far enemy', (await ev(() => 9000 - window.__game.enemies[0].hp)) > 80);
  check('Z: and leaves them burning', (await ev(() => window.__game.enemies[0].burnT)) > 0);
  const after = await ev(() => window.__game.enemies[0].hp); await press(); await wait(1500);
  check('Z does nothing while it cools down', (await ev((h) => h - window.__game.enemies[0].hp, after)) < 60);
  const three = await ev((h) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.face = 0; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; const L = [[110, 0], [60, -90], [20, 110], [-170, 0]].map(([dx, dy]) => { const e = window.GAME.DEV.spawn('brute', p.x + dx, p.y + dy); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000, poise: 9000 }; e.hp = e.maxHp = 9000; return e; }); window.__L = L; return L.length; }, home);
  await press(); await wait(2500);
  const took = await ev(() => window.__L.map((e) => 9000 - e.hp));
  check('Z goes after the three closest, not the fourth', took.slice(0, 3).every((d) => d > 80) && took[3] === 0, JSON.stringify(took));
  for (const [kind, what] of [['brute', 'a captain'], ['admiral', 'the Admiral']]) {
    const ok = await ev(([k, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.face = 0; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; const e = window.GAME.DEV.spawn(k, p.x + 80, p.y); if (!e) return false; e.cd = 99; window.__e = e; window.__hp = e.hp; return true; }, [kind, home]);
    if (!ok) { console.log('skip ' + what + ': cannot be spawned here'); continue; }
    await press(); await wait(2200);
    check('Z hurts ' + what, (await ev(() => window.__hp - window.__e.hp)) > 0);
  }
  // X: a dash, one punch, and the cone of magma out of their back
  const pressX = async () => { await page.keyboard.down('KeyX'); await wait(70); await page.keyboard.up('KeyX'); };
  await fresh(); await ev(() => { const G = window.__game, p = G.player, e = G.enemies[0]; e.x = p.x + 100; e.y = p.y; p.fcd = [0, 0, 0]; window.__st = p.st; window.__x = p.x;
    for (const dx of [190, -70]) { const q = window.GAME.DEV.spawn('brute', p.x + dx, p.y); q.cd = 99; q.def = { ...q.def, detect: 0 }; q.hp = q.maxHp = 9000; } });
  await pressX(); await wait(150);
  const [xcd, xst] = await ev(() => [window.__game.player.fcd[1], window.__st - window.__game.player.st]);
  check('X costs stamina and starts its cooldown', xcd > 8 && xst > 20, JSON.stringify([xcd, xst]));
  await wait(1600);
  const [moved, lost] = await ev(() => [window.__game.player.x - window.__x, window.__game.enemies.map((e) => 9000 - e.hp)]);
  check('X dashes up to them', moved > 40 && moved < 140, String(moved));
  check('X hits them and whoever is behind them, not whoever is behind you', lost[0] > 100 && lost[1] > 100 && lost[2] === 0, JSON.stringify(lost));
  check('X leaves them burning', (await ev(() => window.__game.enemies[0].burnT)) > 0);
  for (const kind of ['brute', 'admiral']) {
    await ev(([k, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.face = 0; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; const e = window.GAME.DEV.spawn(k, p.x + 100, p.y); e.cd = 99; window.__e = e; window.__hp = e.hp; }, [kind, home]);
    await pressX(); await wait(2200);
    check('X hurts ' + kind, (await ev(() => window.__hp - window.__e.hp)) > 0);
  }
  // C: the lava goes up, the meteors come down, the giant one last
  const pressC = async () => { await page.keyboard.down('KeyC'); await wait(70); await page.keyboard.up('KeyC'); };
  await fresh(); await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 110; e.y = p.y - 30; p.fcd = [0, 0, 0]; p.st = p.maxSt; window.__st = p.st; });
  await pressC(); await wait(150);
  const [ccd, cst] = await ev(() => [window.__game.player.fcd[2], window.__st - window.__game.player.st]);
  check('C costs stamina and starts its cooldown', ccd > 18 && cst > 30, JSON.stringify([ccd, cst]));
  const falls = []; let prev = await ev(() => window.__game.enemies[0].hp); const full = prev;
  for (let i = 0; i < 260; i++) { const hp = await ev(() => window.__game.enemies[0].hp); if (hp < prev - 25) falls.push(prev - hp); prev = hp; await wait(20); }
  const sum = full - prev;
  check('C rains meteors on them, and the last is the biggest', falls.length >= 3 && falls[falls.length - 1] > falls[0] * 3, JSON.stringify(falls));
  check('C never does more than its 500 and the burning', sum > 250 && sum < 620, String(sum));
  check('C leaves them burning', (await ev(() => window.__game.enemies[0].burnT)) > 0);
  for (const kind of ['brute', 'admiral']) {
    await ev(([k, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.face = 0; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; const e = window.GAME.DEV.spawn(k, p.x + 110, p.y); e.cd = 99; window.__e = e; window.__hp = e.hp; }, [kind, home]);
    await pressC(); await wait(5200);
    check('C hurts ' + kind, (await ev(() => window.__hp - window.__e.hp)) > 0);
  }
  // passives: the first ordinary blow goes through, the next lands; captains land theirs; whoever hits from close catches fire
  for (const kind of ['marine', 'brute']) {
    await ev(([k, h]) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, h[0], h[1]); p.maguCd = 0; p.state = 'move'; p.move = null; p.hp = p.maxHp = 9000; const e = window.GAME.DEV.spawn(k, p.x + 24, p.y); e.cd = 0; window.__e = e; }, [kind, home]);
    let first = null;
    for (let i = 0; i < 200 && !first; i++) { const r = await ev(() => ({ cd: window.__game.player.maguCd, lost: 9000 - window.__game.player.hp, burn: window.__e.burnT })); if (r.cd > 0 || r.lost > 0) first = r; else await wait(20); }
    if (kind === 'marine') {
      check('a Marine\u2019s first blow goes through', first && first.lost === 0 && first.cd > 8, JSON.stringify(first));
      await wait(150); check('and he catches fire', (await ev(() => window.__e.burnT)) > 0);
      let lost = 0; for (let i = 0; i < 300 && !lost; i++) { lost = await ev(() => 9000 - window.__game.player.hp); await wait(20); }
      check('his next one lands', lost > 0, String(lost));
    } else {
      check('the Captain lands his', first && first.lost > 0 && !(first.cd > 0), JSON.stringify(first));
      await wait(150); check('and he catches fire too', (await ev(() => window.__e.burnT)) > 0);
    }
  }
  await ev(() => { window.__game.player.claw = 0; }); await fresh(); await ev(() => { window.__game.player.claw = 0; });
  await page.mouse.down(); await wait(50); await page.mouse.up(); await wait(90);
  check('with the technique key the weapon attacks', !/magu/.test(await ev(() => (window.__game.player.move || {}).clip || '')));
  check('it can drop in the normal game', await ev(() => !window.COMBAT.FRUITS.magu.off));
  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  await together(browser);
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
