// node tools/test_hana.js — the Hana Hana no Mi in a headless browser: the four blows of M1, the right click, Clutch on Z, Gigante Fleur on X, Mil Fleur on C and the passive.
// With the npm package `peer` installed (PEER_DIR=/folder/that/has/node_modules) it also opens a room with two players. Needs Node, and Playwright with Chromium.
'use strict';
const fs = require('fs'), path = require('path'), http = require('http');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8');
const cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
// the server, the page and the clock of test_fruits.js
const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, http);

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else { failed++; console.log('FAIL', name, more); } };

async function alone(browser, S) {
  const { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms);
  await run(1500);
  await require('./fixtures/test-weapons.js')(page);
  // a fresh fight: these enemies, this far in front, and a pirate with a full bar
  const fight = async (list) => {
    await run(3500);
    await page.evaluate((list) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); p.fruit = null; G.eatFruit('hana');
      p.face = 0; p.lock = null; p.combo = 0; p.state = 'move'; p.move = null; p.st = p.maxSt; p.hp = p.maxHp; p.fcd = [0, 0, 0]; p.exhausted = false;
      for (const [kind, dx, dy] of list) { const e = window.GAME.DEV.spawn(kind, p.x + dx, p.y + (dy || 0)); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; e.wm = false; e.wander = 999; }
    }, list);
    await run(100);
  };
  const press = async (code) => { await page.keyboard.down(code); await run(60); await page.keyboard.up(code); };
  const click = async (button = 'left') => { await page.mouse.move(900, 360); await page.mouse.down({ button }); await run(60); await page.mouse.up({ button }); };
  const look = () => page.evaluate(() => { const G = window.__game, p = G.player; return { st: p.st, cd: [...p.fcd], clip: p.move && p.move.clip, state: p.state, e: G.enemies.map((e) => ({ hp: e.hp, marks: e.marks ? Object.keys(e.marks) : [], state: e.state, x: e.x, y: e.y })) }; });
  const strong = () => page.evaluate(() => { for (const e of window.__game.enemies) e.def = { ...e.def, weak: false }; });
  const mark = (k) => page.evaluate((k) => { const e = window.__game.enemies[0]; return e.marks && e.marks[k] ? e.marks[k].t : 0; }, k);

  await page.evaluate(() => window.__game.player.x -= 60);
  await fight([['brute', 30]]);
  const F = await page.evaluate(() => { const f = window.COMBAT.FRUITS.hana; return { off: f.off, moves: f.moves.map((m) => m.name) }; });
  check('three moves, and it can drop in the normal game', !F.off && F.moves.join() === 'Seis Fleur: Clutch,Gigante Fleur,Mil Fleur', JSON.stringify(F));

  // M1 and right click, bare handed and with a weapon
  for (const w of ['unarmed', 'cutlass']) {
    await fight([['brute', 30]]); await page.evaluate((k) => window.__game.equip(k), w); await run(200);
    const clips = []; let hits = 0, last = 9000;
    for (let i = 0; i < 4; i++) { await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 30; e.y = p.y; e.vx = e.vy = 0; p.face = 0; p.st = p.maxSt; }); await click(); clips.push((await look()).clip); await run(480); const hp = (await look()).e[0].hp; if (hp < last) hits++; last = hp; }
    check(`M1 with ${w}: four different blows that land`, hits === 4 && clips.join() === 'cast:hana1,cast:hana2,cast:hana3,cast:hana4', `${hits} ${clips}`);
    await fight([['brute', 34]]); await click('right'); const c = (await look()).clip; await run(1100);
    check(`right click with ${w}: the braided arm`, c === 'cast:hana5' && (await look()).e[0].hp < 9000, c);
  }

  // Z
  await fight([['marine', 110]]); let st = (await look()).st; await press('KeyZ'); let q = await look();
  check('Z takes stamina and starts its cooldown', q.clip === 'cast:hana_z' && q.st < st && q.cd[0] > 5, JSON.stringify(q));
  await run(340); q = await look(); check('the six arms catch and hold', q.e[0].marks.includes('hana_clutch') && q.e[0].state === 'stagger', JSON.stringify(q.e[0])); const caught = 9000 - q.e[0].hp;
  await run(600); q = await look(); const z = 9000 - q.e[0].hp; check('then they wrench, inside the budget of a Z', z > caught && z >= 80 && z <= 260, `${caught} then ${z}`);
  await run(2000); check('the hold ends by itself', !(await look()).e[0].marks.length);
  await fight([['brute', 420]]); await page.evaluate(() => { const d = window.__game.dummy; window.__dx = d.x; d.x += 2000; }); st = (await look()).st; await press('KeyZ'); q = await look(); check('with nobody in sight nothing is spent', q.clip !== 'cast:hana_z' && q.st >= st - .01 && !q.cd[0], JSON.stringify(q));
  await page.evaluate(() => { window.__game.dummy.x = window.__dx; });

  // X
  await fight([['marine', 110], ['marine', 140, 10], ['marine', 110, 90]]); st = (await look()).st; await press('KeyX'); q = await look();
  check('X takes stamina and starts its cooldown', q.clip === 'cast:hana_x' && q.st < st && q.cd[1] > 9, JSON.stringify(q));
  await run(1500); q = await look(); const x = 9000 - q.e[0].hp;
  check('the giant arm hits everyone along it', q.e[0].hp < 9000 && q.e[1].hp < 9000, JSON.stringify(q.e));
  check('and nobody beside it', q.e[2].hp === 9000, JSON.stringify(q.e[2])); check('inside the budget of an X', x >= 100 && x <= 320, String(x));

  // C
  await fight([['marine', 90], ['marine', 130, -50], ['marine', 170, 30], ['marine', 400]]); st = (await look()).st; await press('KeyC'); q = await look();
  check('C takes stamina and starts its cooldown', q.clip === 'cast:hana_c' && q.st < st && q.cd[2] > 18, JSON.stringify(q));
  await run(900); check('it slows whoever is in the field', (await mark('hana_mil')) > 0);
  await run(2200); q = await look(); const c = 9000 - q.e[0].hp;
  check('it hits everyone in the field', q.e.slice(0, 3).every((e) => e.hp < 9000), JSON.stringify(q.e)); check('and nobody far off', q.e[3].hp === 9000);
  check('inside the budget of a C', c >= 250 && c <= 500, String(c)); await run(2000); check('the slow ends by itself', !(await look()).e.some((e) => e.marks.length));

  // a captain and the Admiral
  await fight([['rogue', 100]]); await strong(); await press('KeyZ'); await run(360); const held = await mark('hana_clutch');
  check('a captain is held for a shorter time', held > 0 && held < .7, String(held)); await run(800); check('and still wrenched', (await look()).e[0].hp < 9000);
  for (const [key, ms] of [['KeyZ', 1400], ['KeyX', 1700], ['KeyC', 3000]]) {
    await fight([['admiral', 90]]); await press(key); await run(ms); q = await look();
    check(`admiral, ${key}: hurt, never held, the game goes on`, q.e.length > 0 && q.e[0].hp < 9000 && !q.e[0].marks.includes('hana_clutch'), JSON.stringify(q.e[0]));
  }

  // passive
  await fight([['brute', 30]]);
  const bite = (dx) => page.evaluate((dx) => { const p = window.__game.player; p.hp = p.maxHp; p.invuln = 0; p.state = 'move'; p.move = null; p.face = 0; const r = window.__game.hitPlayer({ x: p.x + dx, y: p.y, atk: { name: 'swing' } }, 100, 5); return p.maxHp - p.hp; }, dx);
  const front = await bite(20), back = await bite(-20);
  check('a blow from behind hurts less', back < front && back > front * .75, `front ${front}, behind ${back}`);

  // nothing stays behind
  await fight([['brute', 110]]); await press('KeyC'); await run(800);
  await page.evaluate(() => { const G = window.__game, p = G.player; p.invuln = 0; G.hitPlayer(G.enemies[0], 1e6, 0); }); await run(300); const dead = (await look()).e[0].hp; await run(2500);
  check('the field stops when you die', (await look()).e[0].hp === dead);
  await run(6000);
  await fight([['brute', 110]]); await press('KeyX'); await run(200); await page.evaluate(() => { const G = window.__game; G.player.fruit = null; G.player.state = 'move'; G.player.move = null; G.eatFruit('gomu'); }); await run(1500);
  check('changing fruit in the middle leaves nothing that hits', (await look()).e[0].hp === 9000);
  check('the fruit page lists the moves', await page.evaluate(() => { window.__game.player.fruit = null; window.__game.eatFruit('hana'); window.__game.openMenu('fruits'); return ['Clutch', 'Gigante Fleur', 'Mil Fleur'].every((n) => document.body.innerHTML.includes(n)); }));
  check('no errors', !errors.length, errors.slice(0, 4).join(' | '));

  // how long a frame takes with the field open in a crowd
  await page.evaluate(() => window.__game.openMenu(null)).catch(() => {}); await page.keyboard.press('Escape'); await run(300);
  await fight([['brute', 110], ['brute', 60, -40], ['brute', 150, 30], ['marine', 90, 50], ['marine', 140, -50], ['scamp', 70, 20]]); await press('KeyC');
  const ms = await page.evaluate(() => { const g = document.getElementById('game').getContext('2d'); const out = []; for (let i = 0; i < 150; i++) { const t = window.__real(); window.__run(1000 / 60); g.getImageData(0, 0, 1, 1); out.push(window.__real() - t); } out.sort((a, b) => a - b); return { mid: out[75], high: out[142] }; });
  console.log(`frame with Mil Fleur and six enemies: ${ms.mid.toFixed(1)} ms in the middle, ${ms.high.toFixed(1)} ms for the slow ones`);
  return page;
}

// two browsers in one room: what a guest's moves do on the host, and what the host sees
async function together(browser, S) {
  let PeerServer; try { ({ PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] }))); } catch { console.log('two players: skipped, the npm package peer is not installed'); return; }
  PeerServer({ port: 9124, host: '127.0.0.1', path: '/' });
  const init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9124, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const H = await open(browser, S.url, false, init), J = await open(browser, S.url, false, init);
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await H.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 60000 }); await wait(1500);
  await J.page.evaluate(() => { const G = window.__game, p = G.player; p.fruit = null; G.eatFruit('hana'); });
  for (const [name, key, clip, time] of [['M1', 'm', 'cast:hana1', 900], ['right click', 'r', 'cast:hana5', 1400], ['Z', 'KeyZ', 'cast:hana_z', 1600], ['X', 'KeyX', 'cast:hana_x', 2000], ['C', 'KeyC', 'cast:hana_c', 3200]]) {
    await H.page.evaluate(() => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 34, q.y); e.cd = 999; e.def = { ...e.def, detect: 0 }; e.hp = e.maxHp = 9000; e.wm = false; e.wander = 999; }); await wait(900);
    await J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; });
    if (key === 'm' || key === 'r') { const button = key === 'r' ? 'right' : 'left'; await J.page.mouse.move(900, 360); await J.page.mouse.down({ button }); await wait(80); await J.page.mouse.up({ button }); } else { await J.page.keyboard.down(key); await wait(80); await J.page.keyboard.up(key); }
    let seen = false, at = false; for (let t = 0; t < time; t += 80) { await wait(80); const v = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return { clip: q.move && q.move.clip, fk: q.fk }; }); if (v.clip === clip) { seen = true; if (Array.isArray(v.fk) && v.fk.length === 2) at = true; } }
    const hp = await H.page.evaluate(() => window.__game.enemies[0].hp);
    check(`two players, ${name}: the guest's blow hurts on the host`, hp < 9000, String(hp)); check(`two players, ${name}: the host sees the move and where the arms are`, seen && at, `${seen} ${at}`);
  }
  check('two players: no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(HERE);
  const boot = browser.newContext.bind(browser); browser.newContext = async (o) => { const ctx = await boot(o); await ctx.addInitScript(() => { window.__real = performance.now.bind(performance); }); return ctx; };
  await alone(browser, S);
  await together(browser, S);
  console.log(passed, 'passed,', failed, 'failed');
  await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
