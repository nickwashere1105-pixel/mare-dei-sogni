// node tools/test_bakotsu.js — Uma Uma no Mi, Model: Bakotsu in a headless browser: the basic attacks, Z, X and C. Needs Node, and Playwright with Chromium.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), T = fs.readFileSync(path.join(__dirname, 'test_fruits.js'), 'utf8');
const cut = (a, b) => T.slice(T.indexOf(a), T.indexOf(b));
// the server, the page and the clock of test_fruits.js
const { serve, open } = new Function('require', 'chromium', 'path', 'fs', 'HERE', 'http', cut('const TYPES', 'const FRUITS = [') + cut('async function open', '// ---------- the same fight') + 'return { serve, open };')(require, chromium, path, fs, HERE, require('http'));

let passed = 0, failed = 0;
const check = (name, ok, more = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + more)); };

// two browsers in one room: what a guest's moves do on the host, and what the host is shown
async function together(browser, S) {
  let PeerServer; try { ({ PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] }))); } catch { console.log('two players: skipped, the npm package peer is not installed'); return; }
  PeerServer({ port: 9126, host: '127.0.0.1', path: '/' });
  const init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9126, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const H = await open(browser, S.url, false, init), J = await open(browser, S.url, false, init);
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await H.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 60000 }); await wait(1500);
  await J.page.evaluate(() => { window.__game.equip('unarmed'); const p = window.__game.player; p.fruit = 'bakotsu'; p.claw = 1; });
  const form = () => J.page.evaluate(() => window.__game.player.bkH | 0);
  const tap = async (k) => { await J.page.keyboard.down(k); await wait(80); await J.page.keyboard.up(k); };
  for (const [name, horse, key, clip, time, shot] of [['M1', 0, 'm', 'cast:bakom1', 1200, 200], ['Z Grave Cut', 0, 'KeyZ', 'cast:bakoz', 2400, 700], ['X Bone Gallop', 0, 'KeyX', 'cast:bakox', 2600, 700], ['C Thousand Graves', 0, 'KeyC', 'cast:bakoc', 4200, 1300],
    ['half-horse Z', 1, 'KeyZ', 'cast:bakohz', 3200, 850], ['half-horse X', 1, 'KeyX', 'cast:bakohx', 3800, 1500], ['half-horse C', 1, 'KeyC', 'cast:bakohc', 5600, 1500]]) {
    if (await form() !== horse) { await wait(700); await tap('KeyG'); await wait(700); }
    // most of these moves carry the guest off: bring them back beside the host each time
    const home = await H.page.evaluate(() => [window.__game.player.x, window.__game.player.y]);
    await J.page.evaluate(([x, y]) => window.GAME.DEV.put(window.__game.player, x - 110, y + 30), home); await wait(700); // let the host see where the guest now stands
    await J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.combo = 0; p.state = 'move'; p.move = null; });
    await H.page.evaluate(() => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 34, q.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; e.wm = false; e.wander = 999; }); await wait(900);
    if (key === 'm') { await J.page.mouse.move(900, 360); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); } else await tap(key);
    let seen = false, shown = false, pic = false; const clips = new Set();
    for (let t = 0; t < time; t += 80) {
      await wait(80);
      const v = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return { clip: q.move && q.move.clip, fk: q.fk }; });
      clips.add(v.clip); if (v.clip === clip) { seen = true; if (Array.isArray(v.fk) && (v.fk[4] | 0) === horse) shown = true; }
      if (!pic && t >= shot && process.env.SHOTS) { pic = true; await H.page.screenshot({ path: path.join(process.env.SHOTS, clip.slice(5) + '.png') }); }
    }
    const hp = await H.page.evaluate(() => window.__game.enemies[0].hp);
    check(`two players, ${name}: the guest's blow hurts on the host`, hp < 9000, String(hp)); check(`two players, ${name}: the host sees the move, in the right form`, seen && shown, `${seen} ${shown} ${[...clips]}`);
  }
  { // the awakening, from the guest's side
    await wait(1500); await J.page.evaluate(() => { window.__game.player.tf.max = true; });
    if (await form() !== 1) { await tap('KeyG'); await wait(900); }
    await tap('KeyG'); await wait(900);
    const home = await H.page.evaluate(() => [window.__game.player.x, window.__game.player.y]);
    await J.page.evaluate(([x, y]) => window.GAME.DEV.put(window.__game.player, x - 110, y + 30), home); await wait(700);
    await J.page.evaluate(() => { const p = window.__game.player; p.hp = p.maxHp; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.face = 0; p.state = 'move'; p.move = null; });
    await H.page.evaluate(() => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 34, q.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; e.wm = false; e.wander = 999; }); await wait(900);
    await tap('KeyZ'); let seen = false, pic = false;
    for (let t = 0; t < 3200; t += 80) { await wait(80); const v = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return { clip: q.move && q.move.clip, fk: q.fk }; }); if (v.clip === 'cast:bakowz' && Array.isArray(v.fk) && v.fk[5] === 1) seen = true; if (!pic && t >= 900 && process.env.SHOTS) { pic = true; await H.page.screenshot({ path: path.join(process.env.SHOTS, 'bakowz.png') }); } }
    const hp = await H.page.evaluate(() => window.__game.enemies[0].hp);
    check("two players, awakened Z: the guest's storm hurts on the host", hp < 9000, String(hp)); check('two players, awakened Z: the host sees the move and the awakened horse', seen);
    await wait(2500); await J.page.evaluate(() => { const p = window.__game.player; p.awake = 18; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.state = 'move'; p.move = null; });
    await H.page.evaluate(() => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 60, q.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; e.wm = false; e.wander = 999; }); await wait(900);
    await tap('KeyX'); let seenX = false, picX = false;
    for (let t = 0; t < 3200; t += 80) { await wait(80); const v = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; }); if (v === 'cast:bakowx') seenX = true; if (!picX && t >= 800 && process.env.SHOTS) { picX = true; await H.page.screenshot({ path: path.join(process.env.SHOTS, 'bakowx.png') }); } }
    const hpX = await H.page.evaluate(() => window.__game.enemies[0].hp);
    check("two players, awakened X: the guest's quake hurts on the host", hpX < 9000, String(hpX)); check('two players, awakened X: the host sees the move', seenX);
    await wait(2500); await J.page.evaluate(() => { const p = window.__game.player; p.awake = 18; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.state = 'move'; p.move = null; });
    await H.page.evaluate(() => { const G = window.__game, q = [...G.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 300, q.y); e.cd = 999; e.def = { ...e.def, detect: 0, speed: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; e.wm = false; e.wander = 999; }); await wait(900);
    await tap('KeyC'); let seenC = false, picC = false;
    for (let t = 0; t < 4800; t += 80) { await wait(80); const v = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; }); if (v === 'cast:bakowc') seenC = true; if (!picC && t >= 2400 && process.env.SHOTS) { picC = true; await H.page.screenshot({ path: path.join(process.env.SHOTS, 'bakowc.png') }); } }
    const hpC = await H.page.evaluate(() => window.__game.enemies[0].hp);
    check("two players, awakened C: the guest's thousand cuts hurt on the host", hpC < 9000, String(hpC)); check('two players, awakened C: the host sees the move', seenC);
  }
  check('two players: no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
}

(async () => {
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(HERE), { page, errors } = await open(browser, S.url, true), run = (ms) => page.evaluate((t) => window.__run(t), ms);
  await run(1500);
  await require('./fixtures/test-weapons.js')(page);
  await page.evaluate(() => window.__game.player.x -= 60);
  const fight = async (kind, weapon) => {
    await page.evaluate(([kind, weapon]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); G.equip(weapon); p.fruit = 'bakotsu';
      p.face = 0; p.state = 'move'; p.move = null; p.combo = 0; p.st = p.maxSt; p.hp = p.maxHp; p.claw = 1;
      const e = window.GAME.DEV.spawn(kind, p.x + 36, p.y); e.cd = 999; e.def = { ...e.def, detect: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000;
    }, [kind, weapon]);
    await run(200);
  };
  // one blow: put the enemy back in front, click, and say what the move was and what it left
  const blow = async () => {
    await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; if (e.def.id !== 'admiral') { e.x = p.x + 34; e.y = p.y; } p.face = Math.atan2(e.y - p.y, e.x - p.x); p.st = p.maxSt; });
    const hp = await page.evaluate(() => window.__game.enemies[0].hp);
    await page.mouse.down(); await run(40); await page.mouse.up();
    const clip = await page.evaluate(() => { const m = window.__game.player.move; return m && m.clip; });
    let marks = [];
    for (let i = 0; i < 40 && (await page.evaluate(() => window.__game.player.state)) === 'attack'; i++) { await run(30); const now = await page.evaluate(() => Object.keys(window.__game.enemies[0].marks || {})); if (now.length) marks = now; }
    return { clip, marks, hurt: hp - await page.evaluate(() => window.__game.enemies[0].hp) };
  };
  const four = async () => { const L = []; for (let i = 0; i < 4; i++) L.push(await blow()); return L; };
  await page.mouse.move(900, 360);

  await fight('brute', 'unarmed');
  let q = await four();
  check('bare hands: hoof, hoof, stamp, cut', q.map((b) => b.clip).join() === 'cast:bakom1,cast:bakom2,cast:bakom3,cast:bakom4', JSON.stringify(q));
  check('all four hurt', q.every((b) => b.hurt > 0), JSON.stringify(q));
  check('the first three chill, the fourth freezes a captain', q.slice(0, 3).every((b) => b.marks.includes('bako_chill')) && q[3].marks.includes('bako_freeze'), JSON.stringify(q));
  await run(2500);
  check('the frost leaves by itself', await page.evaluate(() => !window.__game.enemies[0].marks));

  await fight('marine', 'cutlass');
  q = await four();
  check('a cutlass keeps its own blows', q.every((b) => /^light/.test(b.clip)), JSON.stringify(q));
  check('they chill, and the fourth freezes', q.every((b) => b.hurt > 0) && q[0].marks.includes('bako_chill') && q[3].marks.includes('bako_freeze'), JSON.stringify(q));

  await fight('admiral', 'unarmed');
  q = await four();
  check('the Admiral is hurt and never held', q.some((b) => b.hurt > 0) && q.every((b) => !b.marks.includes('bako_freeze')), JSON.stringify(q));

  await fight('brute', 'unarmed');
  await page.evaluate(() => { window.__game.player.claw = 0; });
  q = [await blow()];
  check('with the weapon back in the hand there is no frost', !q[0].marks.length && !/bako/.test(q[0].clip), JSON.stringify(q));

  // Z, Grave Cut
  const press = async (code) => { await page.keyboard.down(code); await run(60); await page.keyboard.up(code); };
  const state = () => page.evaluate(() => { const G = window.__game, p = G.player; return { x: p.x, y: p.y, st: p.st, cd: p.fcd[0], ghost: !!p.ghost, clip: p.move && p.move.clip, e: G.enemies.map((e) => ({ hp: e.hp, marks: Object.keys(e.marks || {}) })) }; });
  const set = async (list, weapon = 'unarmed') => {
    await run(2500);
    await page.evaluate(([list, weapon, home]) => {
      const G = window.__game, p = G.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, home[0], home[1]); G.equip(weapon); p.fruit = 'bakotsu'; p.claw = 1; p.state = 'move'; p.move = null; p.face = 0; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.hp = p.maxHp;
      for (const [kind, dx, dy] of list) { const e = window.GAME.DEV.spawn(kind, p.x + dx, p.y + (dy || 0)); e.cd = 999; e.def = { ...e.def, detect: 0, poise: 9000 }; e.hp = e.maxHp = 9000; e.poise = 9000; }
    }, [list, weapon, home]);
    await run(200);
  };
  const home = await page.evaluate(() => [window.__game.player.x, window.__game.player.y]);
  for (const weapon of ['unarmed', 'cutlass']) {
    await set([['marine', 90], ['marine', 110, 80]], weapon);
    const a = await state(); await press('KeyZ'); await run(640); let b = await state();
    check(weapon + ': Z takes stamina, starts its cooldown and carries the pirate past the enemy', b.st < a.st && b.cd > 6 && b.x - a.x > 110 && b.x - a.x < 160, JSON.stringify([a, b]));
    check(weapon + ': nothing is hurt before the cut opens', b.e.every((e) => e.hp === 9000), JSON.stringify(b.e));
    await run(500); b = await state();
    check(weapon + ': then it hurts and freezes that one only', b.e[0].hp < 9000 && b.e[0].marks.includes('bako_grave') && b.e[1].hp === 9000, JSON.stringify(b.e));
    check(weapon + ': the pirate is solid again', !b.ghost, JSON.stringify(b));
    const cd = b.cd, x = b.x; await press('KeyZ'); await run(300); b = await state();
    check(weapon + ': a second Z waits for the cooldown', b.cd < cd && Math.abs(b.x - x) < 2, JSON.stringify(b));
    await run(2200); check(weapon + ': the freeze ends by itself', !(await state()).e[0].marks.length);
  }
  await set([['brute', 90]]); await press('KeyZ'); await run(1200); q = await state();
  check('a captain is hurt and frozen', q.e[0].hp < 9000 && q.e[0].marks.includes('bako_grave'), JSON.stringify(q.e));
  await set([['admiral', 90]]); await press('KeyZ'); await run(1200); q = await state();
  check('the Admiral is hurt and never held', q.e[0].hp < 9000 && !q.e[0].marks.includes('bako_grave'), JSON.stringify(q.e));
  await set([]); const a = await state(); await press('KeyZ'); await run(1200); const b = await state();
  check('with nobody there it is a short run', b.x - a.x > 60 && b.x - a.x <= 141 && !b.ghost, JSON.stringify([a, b]));

  // X, Bone Gallop
  for (const weapon of ['unarmed', 'cutlass']) {
    await set([['marine', 80], ['marine', 110, 60], ['marine', 40, -70], ['brute', 150, -10], ['marine', 330]], weapon);
    const a = await state(); await press('KeyX'); await run(700); let b = await state();
    check(weapon + ': X takes stamina and starts its cooldown', b.st < a.st && b.cd >= 0 && await page.evaluate(() => window.__game.player.fcd[1] > 11), JSON.stringify([a, b]));
    check(weapon + ': nothing is hurt while it gallops', b.e.every((e) => e.hp === 9000), JSON.stringify(b.e));
    await run(1100); b = await state();
    check(weapon + ': then everyone in reach is hurt and frozen together', b.e.slice(0, 4).every((e) => e.hp < 9000 && e.marks.includes('bako_grave')), JSON.stringify(b.e));
    check(weapon + ': the far one is untouched and the pirate is solid', b.e[4].hp === 9000 && !b.ghost, JSON.stringify(b));
    await run(2400); check(weapon + ': the freeze ends by itself', (await state()).e.every((e) => !e.marks.length));
  }
  await set([['admiral', 90]]); await press('KeyX'); await run(1800); q = await state();
  check('X: the Admiral is hurt and never held', q.e[0].hp < 9000 && !q.e[0].marks.includes('bako_grave'), JSON.stringify(q.e));
  await set([]); { const a = await state(); await press('KeyX'); await run(1800); const b = await state();
    check('X with nobody there is one short gallop', b.x - a.x > 60 && b.x - a.x <= 161 && !b.ghost, JSON.stringify([a, b])); }

  // C, Thousand Graves
  for (const weapon of ['unarmed', 'cutlass']) {
    await set([['marine', 90], ['brute', 190, 90], ['marine', 400, -40], ['marine', -170, 0]], weapon);
    const a = await state(); await press('KeyC'); await run(400); let b = await state();
    check(weapon + ': C takes stamina and starts its cooldown', b.st < a.st && b.e.every((e) => e.hp === 9000) && await page.evaluate(() => window.__game.player.fcd[2] > 20), JSON.stringify([a, b]));
    await run(1400); b = await state();
    check(weapon + ': nothing is hurt while the cuts are made', b.e.every((e) => e.hp === 9000) && Math.abs(b.x - a.x) < 20, JSON.stringify(b.e));
    await run(2100); b = await state();
    check(weapon + ': then everyone in the ground is hurt and frozen together', b.e.slice(0, 3).every((e) => e.hp < 9000) && b.e[0].marks.includes('bako_grave'), JSON.stringify(b.e));
    check(weapon + ': not the one behind', b.e[3].hp === 9000, JSON.stringify(b.e));
    await run(1600); b = await state();
    check(weapon + ': the pirate is where they stood, and solid again', Math.abs(b.x - a.x) < 20 && !b.ghost && b.clip === null, JSON.stringify([a, b]));
  }
  { const seeds = [];
    for (let n = 0; n < 2; n++) { await set([]); await press('KeyC'); await run(1200); seeds.push(await page.evaluate(() => window.__game.player.bkS)); await run(3000); }
    check('C: every cast draws its own way (a new number each time)', seeds[0] > 0 && seeds[1] > 0 && seeds[0] !== seeds[1], JSON.stringify(seeds)); }
  await set([['admiral', 120]]); await press('KeyC'); await run(3800); q = await state();
  check('C: the Admiral is hurt and never held', q.e[0].hp < 9000 && !q.e[0].marks.includes('bako_grave'), JSON.stringify(q.e));

  // the passives
  { const walk = async (ms) => { const a = (await state()).x; await run(ms); return (await state()).x - a; };
    await set([]); await page.keyboard.down('KeyD'); await run(150); const early = await walk(500); await run(800); const late = await walk(500);
    const hoof = await page.evaluate(() => window.__game.player.bkGo); await page.keyboard.up('KeyD'); await run(400);
    check('passive: 15% faster after a second of running', early > 20 && late / early > 1.1 && late / early < 1.2 && hoof >= 1, JSON.stringify([early, late, hoof]));
    check('passive: stopping ends it', await page.evaluate(() => window.__game.player.bkGo === 0));
    const hitOne = async (frozen) => { await set([['brute', 30]]); if (frozen) await page.evaluate(() => { window.__game.enemies[0].marks = { bako_freeze: { t: 5, v: 0 } }; }); await page.mouse.down(); await run(60); await page.mouse.up(); await run(600); return 9000 - (await state()).e[0].hp; };
    const plain = await hitOne(false), cold = await hitOne(true);
    check('passive: a frozen enemy takes 15% more', plain > 0 && cold / plain > 1.1 && cold / plain < 1.2, JSON.stringify([plain, cold])); }

  // G, the half-horse
  { const me = () => page.evaluate(() => { const p = window.__game.player; return { x: p.x, z: p.z || 0, h: p.bkH | 0 }; });
    const walk = async () => { await page.keyboard.down('KeyD'); await run(100); const a = (await me()).x; await run(500); const b = (await me()).x; await page.keyboard.up('KeyD'); await run(500); return b - a; };
    await set([]); const foot = await walk();
    await set([]); await press('KeyG'); await run(600); const on = await me(), horse = await walk();
    check('G: the half-horse form, 30% faster', on.h === 1 && horse / foot > 1.2 && horse / foot < 1.4, JSON.stringify([on, foot, horse]));
    await press('Space'); let top = 0; for (let i = 0; i < 12; i++) { await run(50); top = Math.max(top, (await me()).z); } await run(600);
    check('G: the dodge is a high leap that comes down', top > 30 && (await me()).z === 0, JSON.stringify([top, await me()]));
    for (const [key, ms, slot] of [['KeyZ', 2000, 0], ['KeyX', 2200, 1], ['KeyC', 3800, 2]]) { await set([['brute', 80]]); await page.evaluate(() => { window.__game.player.bkH = 1; }); await press(key); await run(ms); check('G: ' + key.slice(3) + ' works from the half-horse, and the form stays', (await state()).e[0].hp < 9000 && (await me()).h === 1, JSON.stringify(await state())); }
    await set([]); await page.evaluate(() => { window.__game.player.bkH = 1; }); await press('KeyG'); await run(600);
    check('G again: back on two legs', (await me()).h === 0); }

  // Z on horseback, Passing Slash
  for (const weapon of ['unarmed', 'cutlass']) {
    await set([['marine', 70], ['brute', 150, 25], ['marine', 210, -20], ['marine', 120, 130]], weapon); await press('KeyG'); await run(600);
    // they wander while the pirate changes form: put them back on their marks
    await page.evaluate(() => { const G = window.__game, p = G.player; [[70, 0], [150, 25], [210, -20], [120, 130]].forEach(([x, y], i) => { const e = G.enemies[i]; e.x = p.x + x; e.y = p.y + y; e.def = { ...e.def, speed: 0 }; }); });
    const a = await state(); await press('KeyZ'); await run(250); let b = await state();
    check(weapon + ': mounted Z is Passing Slash, and nothing is hurt while it gathers', b.clip === 'cast:bakohz' && b.e.every((e) => e.hp === 9000), JSON.stringify(b));
    await run(2000); b = await state();
    check(weapon + ': everyone along the charge is cut and frozen, the one aside is not', b.e.slice(0, 3).every((e) => e.hp < 9000) && b.e[0].marks.includes('bako_grave') && b.e[3].hp === 9000, JSON.stringify(b.e));
    check(weapon + ': the rider ends well past them, solid', b.x - a.x > 180 && b.x - a.x <= 232 && !b.ghost, JSON.stringify([a.x, b.x]));
    await press('KeyG'); await run(600);
    check(weapon + ': back on foot, Z is Grave Cut again', await page.evaluate(() => window.COMBAT.FRUITS.bakotsu.moves[0].name === 'Grave Cut'));
  }

  // X on horseback, Six Riders
  for (const weapon of ['unarmed', 'cutlass']) {
    const spots = [[90, 0], [170, -20], [140, 50], [490, 0]];
    await set([['marine', 90], ['brute', 170, -20], ['marine', 140, 50], ['marine', 490, 0]], weapon); await press('KeyG'); await run(600);
    await page.evaluate((spots) => { const G = window.__game, p = G.player; spots.forEach(([x, y], i) => { G.enemies[i].x = p.x + x; G.enemies[i].y = p.y + y; }); }, spots);
    const a = await state(); await press('KeyX'); await run(800); let b = await state();
    check(weapon + ': mounted X is Six Riders, and nothing is hurt while they cross', b.clip === 'cast:bakohx' && b.e.every((e) => e.hp === 9000), JSON.stringify(b));
    await run(1900); b = await state();
    check(weapon + ': everyone in the ring is cut and frozen, the one outside is not', b.e.slice(0, 3).every((e) => e.hp < 9000) && b.e[0].marks.includes('bako_grave') && b.e[3].hp === 9000, JSON.stringify(b.e));
    check(weapon + ': the rider is one again, where he started, solid', Math.abs(b.x - a.x) < 20 && Math.abs(b.y - a.y) < 20 && !b.ghost && !b.clip, JSON.stringify([a, b]));
    await press('KeyG'); await run(600);
    check(weapon + ': back on foot, X is Bone Gallop again', await page.evaluate(() => window.COMBAT.FRUITS.bakotsu.moves[1].name === 'Bone Gallop'));
  }

  // C on horseback, World Split
  for (const weapon of ['unarmed', 'cutlass']) {
    const spots = [[90, 0], [-150, 60], [280, -120], [600, 0]];
    await set([['marine', 90], ['brute', -150, 60], ['marine', 280, -120], ['marine', 600, 0]], weapon); await press('KeyG'); await run(600);
    await page.evaluate((spots) => { const G = window.__game, p = G.player; spots.forEach(([x, y], i) => { G.enemies[i].x = p.x + x; G.enemies[i].y = p.y + y; }); }, spots);
    const a = await state(); await press('KeyC'); await run(900); let b = await state();
    check(weapon + ': mounted C is World Split, and nothing is hurt while it hangs', b.clip === 'cast:bakohc' && b.e.every((e) => e.hp === 9000), JSON.stringify(b));
    await run(3600); b = await state();
    check(weapon + ': everyone on the screen is cut and frozen, the one far off is not', b.e.slice(0, 3).every((e) => e.hp < 9000) && b.e[0].marks.includes('bako_grave') && b.e[3].hp === 9000, JSON.stringify(b.e));
    check(weapon + ': the horse lands ahead, solid', b.x - a.x > 100 && b.x - a.x <= 152 && !b.ghost && !b.clip, JSON.stringify([a, b]));
    await press('KeyG'); await run(600);
    check(weapon + ': back on foot, C is Thousand Graves again', await page.evaluate(() => window.COMBAT.FRUITS.bakotsu.moves[2].name === 'Thousand Graves'));
  }

  // the awakening: G again on horseback at full mastery, and Storm of Cuts on Z
  await run(3000); await fight('brute', 'unarmed');
  const G1 = async () => { await page.keyboard.down('KeyG'); await run(60); await page.keyboard.up('KeyG'); await run(900); };
  const who = () => page.evaluate(() => { const p = window.__game.player; return { h: p.bkH | 0, awake: p.awake || 0, cd: p.awakeCd || 0 }; });
  await page.evaluate(() => { const p = window.__game.player; p.tf.max = false; p.awake = p.awakeCd = 0; p.state = 'move'; p.move = null; });
  if ((await who()).h) await G1();
  await G1(); await G1(); let w = await who(); check('without full mastery G only changes form', !w.awake && w.h === 0, JSON.stringify(w));
  await page.evaluate(() => { window.__game.player.tf.max = true; });
  await G1(); await G1(); w = await who(); check('G again on horseback awakens it', w.h === 1 && w.awake > 17, JSON.stringify(w));
  await page.evaluate(() => { const p = window.__game.player, e = window.__game.enemies[0]; e.x = p.x + 60; e.y = p.y; p.face = 0; p.st = p.maxSt; p.fcd = [0, 0, 0]; });
  await page.keyboard.down('KeyZ'); await run(60); await page.keyboard.up('KeyZ');
  const clipZ = await page.evaluate(() => window.__game.player.move && window.__game.player.move.clip); await run(1000);
  const early = await page.evaluate(() => 9000 - window.__game.enemies[0].hp); await run(1600);
  const late = await page.evaluate(() => 9000 - window.__game.enemies[0].hp);
  check('awake, Z is Storm of Cuts', clipZ === 'cast:bakowz', String(clipZ)); check('nothing is taken until the great slash, then it all is', early === 0 && late > 0, `${early} ${late}`);
  await run(2000); await page.evaluate(() => { const G = window.__game, p = G.player, e = G.enemies[0]; e.x = p.x - 100; e.y = p.y; p.state = 'move'; p.move = null; p.st = p.maxSt; p.fcd = [0, 0, 0]; });
  const hp0 = await page.evaluate(() => window.__game.enemies[0].hp);
  await page.keyboard.down('KeyX'); await run(60); await page.keyboard.up('KeyX');
  const clipX = await page.evaluate(() => window.__game.player.move && window.__game.player.move.clip); await run(1000);
  const bite = hp0 - await page.evaluate(() => window.__game.enemies[0].hp); await run(1400);
  const whole = hp0 - await page.evaluate(() => window.__game.enemies[0].hp);
  check('awake, X is Hoof Quake', clipX === 'cast:bakowx', String(clipX)); check('it bites behind too, then the eruption takes much more', bite > 0 && whole > bite * 2, `${bite} ${whole}`);
  await run(2500); await page.evaluate(() => { const G = window.__game, p = G.player, e = G.enemies[0]; e.x = p.x - 400; e.y = p.y; p.awake = 18; p.state = 'move'; p.move = null; p.st = p.maxSt; p.fcd = [0, 0, 0]; });
  const hp1 = await page.evaluate(() => window.__game.enemies[0].hp);
  await page.keyboard.down('KeyC'); await run(60); await page.keyboard.up('KeyC');
  const clipC = await page.evaluate(() => window.__game.player.move && window.__game.player.move.clip); await run(2400);
  const bite1 = hp1 - await page.evaluate(() => window.__game.enemies[0].hp); await run(2000);
  const all1 = hp1 - await page.evaluate(() => window.__game.enemies[0].hp);
  check('awake, C is Thousand Cuts', clipC === 'cast:bakowc', String(clipC)); check('it reaches across the island, a bite and then the rest', bite1 > 0 && all1 > bite1 * 2, `${bite1} ${all1}`);
  await run(1500); await G1(); w = await who(); check('G once more ends it and goes back to two legs', !w.awake && w.h === 0 && w.cd > 55, JSON.stringify(w));
  check('no errors on the page', !errors.length, errors.slice(0, 3).join(' | '));
  await together(browser, S);
  console.log(passed + ' passed, ' + failed + ' failed');
  await browser.close(); if (S.close) S.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
