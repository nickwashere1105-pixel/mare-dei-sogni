// node tools/test_mochi.js [online] — the Mochi Mochi no Mi in a headless browser: the four blows of M1, Yaki Mochi on Z, Yanagi Mochi on X and Zan Giri Mochi on C.
// Needs Node and Playwright with Chromium; "online" also needs the npm package peer (PEER_DIR=...) and plays all three as a friend who joined.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8');
const cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
// the server, the page and the clock of test_fruits.js
const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, require('http'));

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else { failed++; console.log('FAIL', name, more); } };
const MOVES = [['Z', 'KeyZ', 'cast:mochiyaki', 'Yaki Mochi'], ['X', 'KeyX', 'cast:mochiyanagi', 'Yanagi Mochi'], ['C', 'KeyC', 'cast:mochizangiri', 'Zan Giri Mochi']];

async function alone() {
  const browser = await chromium.launch(), S = await serve(HERE), { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms);
  await run(1500);
  await require('./fixtures/test-weapons.js')(page);
  // a fresh fight: these enemies, this far in front, and a pirate with a full bar. The pirate always starts from the same open spot
  const fight = async (list, weapon = 'unarmed') => {
    await page.evaluate((w) => { window.GAME.DEV.clear(); const p = window.__game.player; p.state = 'move'; p.move = null; window.__game.equip(w); }, weapon);
    await run(3000);
    await page.evaluate((list) => {
      const G = window.__game, p = G.player; window.__home = window.__home || [p.x, p.y + 56]; [p.x, p.y] = window.__home; p.fruit = null; G.eatFruit('mochi');
      p.face = 0; p.lock = null; p.buffer = null; p.combo = 0; p.comboT = 0; p.st = p.maxSt; p.hp = p.maxHp; p.fcd = [0, 0, 0]; p.exhausted = false;
      for (const [kind, dx, dy] of list) { const e = window.GAME.DEV.spawn(kind, p.x + dx, p.y + (dy || 0)); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; }
    }, list);
    await run(100);
  };
  const press = async (code) => { await page.keyboard.down(code); await run(60); await page.keyboard.up(code); };
  const look = () => page.evaluate(() => { const G = window.__game, p = G.player; return { x: p.x, y: p.y, st: p.st, cd: p.fcd.slice(), state: p.state, clip: p.move && p.move.clip, e: G.enemies.map((e) => ({ hp: e.hp, down: !!(e.marks && e.marks.mochidown), boss: !!e.def.boss, x: e.x, y: e.y })) }; });
  const over = async () => { for (let i = 0; i < 80 && (await look()).state === 'attack'; i++) await run(50); };

  await fight([]);
  const F = await page.evaluate(() => { const f = window.COMBAT.FRUITS.mochi; return { name: f.name, moves: f.moves.map((m) => m.name) }; });
  check('it is the Mochi Mochi with its three moves', F.name === 'Mochi Mochi no Mi' && F.moves.join() === MOVES.map((m) => m[3]).join(), JSON.stringify(F));

  for (const w of ['unarmed', 'cutlass', 'pistol']) {
    await fight([['brute', 34]], w); const got = [], clips = [];
    for (let i = 0; i < 4; i++) {
      const was = await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 34; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; return e.hp; });
      await page.mouse.move(900, 360); await page.mouse.down(); await run(50); await page.mouse.up(); await run(34); clips.push((await look()).clip); await run(i === 3 ? 900 : 420);
      got.push(Math.round(was - (await look()).e[0].hp));
    }
    check(`M1 with ${w}: four different blows`, new Set(clips.map((c) => String(c).replace(/hook[lr]/, 'hook'))).size === 4 && clips.every((c) => /mochi/.test(c)), clips.join());
    check(`M1 with ${w}: each one lands`, got.every((d) => d > 0), got.join(' / '));
  }

  for (const [i, [key, code, clip, name]] of MOVES.entries()) {
    for (const w of ['unarmed', 'greatsword']) {
      await fight([['brute', 70]], w); const st = (await look()).st; await press(code); let q = await look();
      check(`${key} with ${w}: ${name} starts, takes stamina and cools down`, q.clip === clip && q.st < st && q.cd[i] > 5, JSON.stringify(q));
      await over(); await run(400); q = await look(); const hp = q.e[0].hp;
      check(`${key} with ${w}: it hurts a captain and never throws them down`, hp < 9000 && !q.e[0].down, JSON.stringify(q.e[0]));
      await press(code); await run(300); check(`${key}: not again before the cooldown`, (await look()).clip !== clip && (await look()).e[0].hp === hp);
    }
    await fight([['marine', 70]]); await press(code); await over(); let q = await look();
    check(`${key}: an ordinary enemy is hurt`, q.e[0].hp < 9000, JSON.stringify(q.e[0]));
    check(`${key}: ${i ? 'and thrown down' : 'and stays on their feet'}`, q.e[0].down === !!i, JSON.stringify(q.e[0]));
    await run(2500); check(`${key}: they get up again`, !(await look()).e[0].down);
    await fight([['admiral', 80]]); await press(code); await over(); q = await look();
    check(`${key}: the Admiral is hurt and never thrown down`, q.e[0].boss && q.e[0].hp < 9000 && !q.e[0].down, JSON.stringify(q.e[0]));
    await fight([['brute', 420]]); await press(code); await over(); check(`${key}: nobody is hit far out of reach`, (await look()).e[0].hp === 9000);
    // knocked out of the move before it lands: nothing lands later
    await fight([['brute', 90]]); await press(code); await run(150); await page.evaluate(() => { const p = window.__game.player; p.state = 'move'; p.move = null; }); await run(2000);
    check(`${key}: cut short, it does no harm afterwards`, (await look()).e[0].hp === 9000, JSON.stringify((await look()).e[0]));
    // the fruit is gone in the middle of it
    await fight([['brute', 90]]); await press(code); await run(150); await page.evaluate(() => { const p = window.__game.player; p.fruit = null; p.state = 'move'; p.move = null; }); await run(2000);
    check(`${key}: nothing is left behind when the fruit is gone`, (await look()).e[0].hp === 9000);
  }

  await fight([]); const a = await look(); await press('KeyC'); await over(); const b = await look();
  check('C with nobody there: rolls forward, no further than it should', b.x - a.x > 40 && b.x - a.x <= 172, `${a.x} to ${b.x}`);
  await fight([['brute', 120]]); await press('KeyC'); await over(); const c = await look();
  check('C stops short of the one it is after', c.e[0].x - c.x > 30 && c.e[0].hp < 9000, JSON.stringify(c));

  // the passive: the first blow is halved, the next is whole, and it comes back after 8 seconds
  await fight([['brute', 40]]);
  const blow = () => page.evaluate(() => { const G = window.__game, p = G.player; p.invuln = 0; p.hp = p.maxHp; p.state = 'move'; p.move = null; G.hitPlayer(G.enemies[0], 100, 5); return { took: p.maxHp - p.hp, hole: !!(p.mochiHole && p.mochiHole.t > 0) }; });
  const one = await blow(); await run(300); const two = await blow();
  check('passive: the first blow is half as hard, through a hole', one.hole && one.took > 0 && Math.abs(one.took - two.took / 2) <= 1, JSON.stringify([one, two]));
  await run(9000); const three = await blow(); check('passive: ready again after 8 seconds', three.took === one.took, JSON.stringify([one, three]));
  await run(9000); await page.keyboard.down('KeyQ'); await run(600); const guard = await page.evaluate(() => { const G = window.__game, p = G.player, e = G.enemies[0]; p.invuln = 0; p.hp = p.maxHp; p.face = Math.atan2(e.y - p.y, e.x - p.x); G.hitPlayer(e, 100, 5); return { cd: p.mochiCd || 0, blocking: p.blocking }; }); await page.keyboard.up('KeyQ');
  check('passive: a blocked blow leaves it for later', guard.blocking && !(guard.cd > 0), JSON.stringify(guard));

  // the longest a frame takes while each move is out
  for (const [key, code] of MOVES) {
    await fight([['brute', 70], ['marine', 90, 30], ['marine', 60, -30]]); await press(code); const t = Date.now(); let n = 0;
    for (; n < 70; n++) await page.evaluate(() => { window.__run(17); document.getElementById('game').getContext('2d').getImageData(0, 0, 1, 1); });
    const ms = (Date.now() - t) / n; console.log(`${key}: ${ms.toFixed(1)} ms a frame`); check(`${key}: frames stay under 25 ms in a headless browser`, ms < 25, ms.toFixed(1));
  }

  check('no errors', !errors.length, errors.slice(0, 4).join(' | '));
  await browser.close(); S.close();
}

// a friend who joined eats the fruit and uses all three: the keeper must see each one and take the damage
async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9125, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9125, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const wait = (ms) => new Promise((q) => setTimeout(q, ms)), S = await serve(HERE), H = await open(browser, S.url, false, init), J = await open(browser, S.url, false, init);
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); });
  await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
  await J.page.waitForFunction(() => window.__game && window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await J.page.evaluate(() => { const G = window.__game; G.player.fruit = null; G.eatFruit('mochi'); });
  for (const [key, k, clip] of MOVES) {
    await H.page.evaluate(() => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 70, q.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; });
    await wait(900); await J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.state = 'move'; p.move = null; });
    await J.page.keyboard.down(k); await wait(80); await J.page.keyboard.up(k);
    let seen = false; for (let i = 0; i < 40; i++) { await wait(80); seen = seen || (await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; })) === clip; }
    const took = await H.page.evaluate(() => 9000 - window.__game.enemies[0].hp);
    check(`${key} as a friend: the other player sees it`, seen); check(`${key} as a friend: it hurts`, took > 0, String(took));
  }
  await J.page.evaluate(() => { const G = window.__game, p = G.player; p.invuln = 0; p.mochiCd = 0; p.hp = p.maxHp; p.state = 'move'; p.move = null; G.hitPlayer({ x: p.x + 40, y: p.y, state: 'idle', atk: null, def: {} }, 20, 5); });
  let fk = null; for (let i = 0; i < 20 && !fk; i++) { await wait(40); fk = await H.page.evaluate(() => [...window.__game.mates.values()][0].fk || null); }
  check('passive as a friend: the other player sees the hole', Array.isArray(fk) && fk[0] > 0, JSON.stringify(fk));
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close();
}

(process.argv[2] === 'online' ? online() : alone()).then(() => { console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0); }).catch((e) => { console.error(e); process.exit(1); });
