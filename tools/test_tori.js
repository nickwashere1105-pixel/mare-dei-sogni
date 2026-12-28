// node tools/test_tori.js — the Tori Tori no Mi, Model: Phoenix in a headless browser: M1, Z, X, C, the hybrid form on G and the passives.
// With the npm package `peer` installed (PEER_DIR=/folder/that/has/node_modules) it also opens a room with two players. Needs Node, and Playwright with Chromium.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8');
const cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
// the server, the page and the clock of test_fruits.js
const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, http);

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else failed++; console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : more); };

async function alone(browser, S) {
  const { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms), ev = (f, a) => page.evaluate(f, a);
  await run(1500); await require('./fixtures/test-weapons.js')(page);
  await ev(() => { window.GAME.DEV.clear(); window.__game.player.fruit = null; window.__game.eatFruit('tori'); }); await run(3000);
  check('the fruit can be eaten', await ev(() => window.__game.player.fruit === 'tori'));
  const home = await ev(() => [window.__game.player.x, window.__game.player.y]);
  // a fresh fight: these enemies, this far in front, and a rested pirate
  const fight = async (list, weapon = 'unarmed') => {
    await run(3500);
    await ev(([list, weapon, home]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); G.equip(weapon); p.x = home[0]; p.y = home[1]; p.vx = p.vy = 0; p.face = 0; p.lock = null; p.combo = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.hp = p.maxHp; p.fcd = [0, 0, 0]; p.exhausted = false; p.poison = 0; p.invuln = 0; p.hyCd = 0; p.claw = 1;
      for (const [kind, dx, dy] of list) { const e = window.GAME.DEV.spawn(kind, p.x + dx, p.y + (dy || 0)); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; e.wm = false; e.wander = 999; }
    }, [list, weapon, home]);
    await page.mouse.move(900, 360); await run(100);
  };
  const press = async (code) => { await page.keyboard.down(code); await run(60); await page.keyboard.up(code); };
  const click = async () => { await page.mouse.move(900, 360); await page.mouse.down(); await run(60); await page.mouse.up(); };
  const look = () => ev(() => { const G = window.__game, p = G.player; return { hp: p.hp, max: p.maxHp, st: p.st, cd: [...p.fcd], x: p.x, y: p.y, clip: p.move && p.move.clip, range: p.move && p.move.range, state: p.state, hy: p.hyT || 0, hycd: p.hyCd || 0, mend: !!p.trMend, ghost: !!p.ghost, fly: !!p.trFly, e: G.enemies.map((e) => ({ hp: e.hp, marks: e.marks ? Object.keys(e.marks) : [] })) }; });
  const settle = async () => { for (let t = 0; t < 120 && (await ev(() => window.__game.player.state === 'attack')); t++) await run(100); await run(800); };

  // M1, bare handed and with weapons
  for (const w of ['unarmed', 'katana', 'daggers']) {
    await fight([['brute', 30]], w);
    const clips = []; let hits = 0, last = 9000;
    for (let i = 0; i < 4; i++) {
      await ev(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 30; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; });
      await click(); await run(60); clips.push((await look()).clip);
      for (let t = 0; t < 60 && (await ev(() => { const p = window.__game.player, m = p.move; return p.state === 'attack' && p.t < m.wu + m.act + m.rec * .6; })); t++) await run(50);
      const hp = (await look()).e[0].hp; if (hp < last) hits++; last = hp;
    }
    check(`M1 with ${w}: four blows that land`, hits === 4, `${hits} of 4, ${clips}`);
  }
  await fight([['brute', 120]], 'katana');
  for (let i = 0; i < 4; i++) { await ev(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; }); await click(); await run(60); for (let t = 0; t < 60 && (await ev(() => { const p = window.__game.player, m = p.move; return p.state === 'attack' && p.t < m.wu + m.act + m.rec * .6; })); t++) await run(50); }
  await run(900);
  check('with a weapon the fourth blow throws a crescent that reaches further', (await look()).e[0].hp < 9000);

  // Z, X, C: an ordinary enemy, a captain and the Admiral
  const MOVES = [['KeyZ', 'Z', 0, 110, 2600], ['KeyX', 'X', 1, 70, 2800], ['KeyC', 'C', 2, 70, 3800]];
  for (const [key, name, i, far, ms] of MOVES) {
    for (const [kind, who] of [['marine', 'a marine'], ['rogue', 'a captain'], ['admiral', 'the Admiral']]) {
      await fight([[kind, far]]); const was = await look(); await press(key); await run(60); const q = await look();
      if (who === 'a marine') check(`${name} takes stamina and starts its cooldown`, q.st < was.st && q.cd[i] > 5, JSON.stringify([was.st, q.st, q.cd]));
      await run(ms); await settle(); const now = await look();
      check(`${name} on ${who}: hurt, and the pirate is free again`, now.e.length > 0 && now.e[0].hp < 9000 && now.state !== 'attack' && !now.ghost && !now.fly, JSON.stringify(now));
    }
    await press(key); await run(100);
    check(`${name}: not again until it has cooled down`, (await look()).state !== 'attack');
    await settle();
  }

  // X heals
  await fight([['marine', 60]]); await ev(() => { window.__game.player.hp = Math.round(window.__game.player.maxHp * .4); }); let was = await look(); await press('KeyX'); await run(7000); let now = await look();
  const gain = (now.hp - was.hp) / now.max;
  check('X heals a quarter of your health', gain > .22 && gain < .3, gain.toFixed(3));

  // G
  await fight([]); await press('KeyG'); await run(600); let q = await look();
  check('G: the hybrid form is on', q.hy > 13 && q.hy <= 15, String(q.hy));
  const walk = async () => { await ev((h) => { const p = window.__game.player; p.x = h[0]; p.y = h[1]; p.vx = p.vy = 0; }, home); await run(100); const x = (await look()).x; await page.keyboard.down('KeyD'); await run(600); await page.keyboard.up('KeyD'); await run(200); return (await look()).x - x; };
  const fast = await walk(); await press('KeyG'); await run(600); q = await look();
  check('G again: the wings fold and it cools down', q.hy === 0 && q.hycd > 40, JSON.stringify([q.hy, q.hycd]));
  const slow = await walk();
  check('the form is faster', fast > slow * 1.08, `${slow} then ${fast}`);
  await press('KeyG'); await run(200);
  check('G: not again until it has cooled down', (await look()).hy === 0);
  const third = async () => { let r = 0; for (let i = 0; i < 3; i++) { await ev(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; }); await click(); await run(60); r = (await look()).range; for (let t = 0; t < 60 && (await ev(() => { const p = window.__game.player, m = p.move; return p.state === 'attack' && p.t < m.wu + m.act + m.rec * .6; })); t++) await run(50); } return r; };
  await fight([]); const short = await third(); await fight([]); await press('KeyG'); await run(600); const long = await third();
  check('in the form the wing blows reach further', long > short * 1.25, `${short} then ${long}`);
  await settle(); await ev(() => { window.__game.player.hyT = .3; }); await run(900); q = await look();
  check('when the time is up the wings fold', q.hy === 0 && q.hycd > 40, JSON.stringify([q.hy, q.hycd]));
  // over water
  const sea = await ev(() => { const L = window.PLACES, Q = L.get('dawn'), p = window.__game.player, wet = (x, y) => x > L.TS && y > L.TS && x < (Q.w - 1) * L.TS && y < (Q.h - 1) * L.TS && !!L.tile(Q, x, y).water; for (let r = 40; r < 2400; r += 16) for (let a = 0; a < 6.28; a += .1) { const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r; if (wet(x, y) && wet(x + Math.cos(a) * 60, y + Math.sin(a) * 60)) return [x + Math.cos(a) * 30, y + Math.sin(a) * 30]; } return null; });
  if (sea) {
    await fight([]); await press('KeyG'); await run(600); await ev((s) => { const p = window.__game.player; p.x = s[0]; p.y = s[1]; p.vx = p.vy = 0; }, sea); await run(800); q = await look();
    check('over water the form keeps you up', q.state !== 'dead' && q.hy > 0 && Math.hypot(q.x - sea[0], q.y - sea[1]) < 20 && q.hp === q.max, JSON.stringify(q));
    await press('KeyG'); await run(200); check('and G will not drop you in', (await look()).hy > 0);
    await ev(() => { window.__game.player.hyT = .2; }); await run(1500); check('past its time it holds a moment over water', (await look()).hy > 0);
    await run(3000); q = await look(); check('then carries you back to land', q.hy === 0 && Math.hypot(q.x - sea[0], q.y - sea[1]) > 20 && q.state !== 'dead', JSON.stringify(q));
  } else check('there is water to test on', false);

  // passives
  await fight([]); const flasks = () => ev(() => (window.GAME.inv.items.find((x) => x.id === 'crimson') || {}).qty || 0); const had = await flasks();
  const bite = () => ev(() => { const p = window.__game.player; p.hp = p.maxHp; p.invuln = 0; p.state = 'move'; p.move = null; window.__game.hitPlayer({ x: p.x + 20, y: p.y, atk: { name: 'swing' } }, 100, 5); return p.maxHp - p.hp; });
  const lost = await bite(); await run(2000); const half = (await look()); await run(2500); now = await look();
  check('15% of a blow grows back over 4 seconds', lost > 0 && Math.abs(now.hp - (now.max - lost) - lost * .15) < .6 && half.mend && !now.mend, `lost ${lost}, back ${(now.hp - now.max + lost).toFixed(2)}`);
  await ev(() => { const p = window.__game.player; p.hp = p.maxHp; p.poison = 8; }); await run(3000); const still = await ev(() => window.__game.player.poison); await run(1500);
  check('poison runs out twice as fast', still > 1 && still < 3 && (await ev(() => window.__game.player.poison)) <= 0, String(still));
  check('healing adds no flasks', (await flasks()) === had, `${had} then ${await flasks()}`);

  // nothing stays behind
  const die = () => ev(() => { const G = window.__game, p = G.player; p.invuln = 0; p.state = 'move'; p.move = null; G.hitPlayer({ x: p.x + 20, y: p.y, atk: { name: 'swing' } }, 1e7, 0); });
  await fight([]); await press('KeyG'); await run(600); await bite(); await run(200); await die(); await run(100); q = await look();
  check('death ends the form and the healing: it does not bring you back', q.state === 'dead' && q.hy === 0 && !q.mend && q.hp <= 0, JSON.stringify(q));
  await run(6000);
  await fight([['brute', 110]]); await ev(() => { window.__foe = window.__game.enemies[0]; }); await press('KeyC'); await run(900); await die(); await run(100); const foeHp = () => ev(() => window.__foe.hp), hp = await foeHp(); await run(3000);
  check('death in the middle of C: nothing goes on hitting', (await foeHp()) >= hp, `${hp} then ${await foeHp()}`);
  await run(5000);
  await fight([['brute', 110]]); await press('KeyZ'); await run(900); await ev(() => { const G = window.__game, p = G.player; p.state = 'move'; p.move = null; G.eatFruit('gomu'); }); await run(1500); q = await look();
  check('changing fruit in the middle leaves nothing behind', q.e[0].hp === 9000 && !q.ghost && !q.fly && q.hy === 0, JSON.stringify(q));
  check('the fruit page lists the moves', await ev(() => { window.__game.player.fruit = null; window.__game.eatFruit('tori'); window.__game.openMenu('fruits'); return ['Phoenix Brand', 'Phoenix Pyreapple', 'Blue Transmigration Flame', 'Hybrid Form'].every((n) => document.body.innerHTML.includes(n)); }));
  check('no errors', !errors.length, errors.slice(0, 4).join(' | '));
}

async function online(browser, S, dir) {
  const { PeerServer } = require(require.resolve('peer', { paths: [dir] })); PeerServer({ port: 9126, host: '127.0.0.1', path: '/' });
  const init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9126, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }, wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const H = await open(browser, S.url, false, init), J = await open(browser, S.url, false, init);
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); });
  await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
  for (const P of [J, H]) await P.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 });
  await J.page.evaluate(() => { window.__game.player.fruit = null; window.__game.eatFruit('tori'); }); await wait(1500);
  const foe = (dx) => H.page.evaluate((dx) => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + dx, q.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0 }; e.hp = e.maxHp = 9000; e.wm = false; e.wander = 999; }, dx);
  const rest = () => J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; p.claw = 1; });
  const tap = async (key) => { if (key === 'mouse') { await J.page.mouse.move(900, 360); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); } else { await J.page.keyboard.down(key); await wait(80); await J.page.keyboard.up(key); } };
  const mate = () => H.page.evaluate(() => { const q = [...window.__game.mates.values()][0], e = window.__game.enemies[0]; return { fruit: q.fruit, fk: q.fk || 0, clip: q.move && q.move.clip, hp: e && e.hp }; });
  for (const [name, key, dx] of [['M1', 'mouse', 30], ['Z', 'KeyZ', 100], ['X', 'KeyX', 70], ['C', 'KeyC', 70]]) {
    await foe(dx); await wait(900); await rest();
    if (name === 'X') await H.page.evaluate(() => { const G = window.__game, p = G.player, q = [...G.mates.values()][0]; p.x = q.x - 40; p.y = q.y; p.hp = Math.round(p.maxHp * .4); });
    await wait(300); await tap(key); let hurt = false, seen = false;
    for (let i = 0; i < 70; i++) { await wait(100); const h = await mate(); hurt = hurt || h.hp < 9000; seen = seen || !!h.clip; }
    check(`online, ${name}: hurts on the host`, hurt); check(`online, ${name}: the host sees the friend's move`, seen);
    if (name === 'X') { await wait(2500); const got = await H.page.evaluate(() => window.__game.player.hp / window.__game.player.maxHp - .4); check("online, X: a friend's flames heal the host", got > .14 && got < .24, got.toFixed(3)); }
  }
  await foe(400); await rest(); await J.page.evaluate(() => { window.__game.player.hyCd = 0; }); await tap('KeyG'); await wait(900); let h = await mate();
  check('online, G: the host sees the friend in the form', h.fruit === 'tori' && h.fk && h.fk[0] === 1, JSON.stringify(h));
  await H.page.screenshot({ path: path.join(require('os').tmpdir(), 'tori-friend-form.png') });
  await tap('KeyG'); await wait(900); h = await mate(); check('online, G: and sees it end', !h.fk || !h.fk[0], JSON.stringify(h));
  await J.page.evaluate(() => { const p = window.__game.player; p.invuln = 0; p.state = 'move'; window.__game.hitPlayer({ x: p.x + 20, y: p.y, atk: { name: 'swing' } }, 100, 5); }); await wait(900); h = await mate();
  check('online, passive: the host sees the friend healing', h.fk && h.fk[1] === 1, JSON.stringify(h));
  await H.page.screenshot({ path: path.join(require('os').tmpdir(), 'tori-friend-aura.png') });
  await wait(4500); h = await mate(); check('online, passive: and the aura go out', !h.fk || !h.fk[1], JSON.stringify(h));
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
}

(async () => {
  const S = await serve(HERE), browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  await alone(browser, S);
  const dir = process.env.PEER_DIR || HERE; let peer = true; try { require.resolve('peer', { paths: [dir] }); } catch { peer = false; }
  if (peer) await online(browser, S, dir); else console.log('two players: skipped, the package peer is not installed');
  console.log(passed, 'passed,', failed, 'failed'); await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
