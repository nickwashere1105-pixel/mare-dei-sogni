// node tools/test_step4.js — the Step 4 core combat rules in a headless browser, with a clock and dice of its own.
//   PEER_DIR=/path/with/node_modules node tools/test_step4.js online   two browsers in one room: what a guest's riposte, stagger and guard do (needs the npm package `peer`)
//   node tools/test_step4.js kizaru <folder>   plays the Admiral's fight in this copy and in <folder> (a worktree of main) with the same inputs, and says whether anything differs
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = (root, swap = {}) => new Promise((ok) => {
  const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = swap[u] || path.join(root, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() }));
});
const DICE = () => { let s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; };
// time that only moves when this script says so: frames, timers and the clock are all counted here, so both copies live exactly the same moments
const CLOCK = () => {
  let now = 1000, id = 0, raf = [], timers = [];
  performance.now = () => now; Date.now = () => 1.8e12 + now;
  window.requestAnimationFrame = (f) => { raf.push(f); return ++id; }; window.cancelAnimationFrame = () => {};
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a }); return id; }; window.setInterval = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a, every: Math.max(1, ms) }); return id; };
  window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
  window.__run = (ms) => { for (let k = Math.round(ms / (1000 / 60)); k > 0; k--) { now += 1000 / 60; for (const t of timers.filter((t) => t.at <= now).sort((a, b) => a.at - b.at || a.id - b.id)) { if (!timers.includes(t)) continue; if (t.every) t.at += t.every; else timers.splice(timers.indexOf(t), 1); if (typeof t.f === 'function') t.f(...t.a); } const q = raf; raf = []; for (const f of q) f(now); } };
};
async function open(browser, url, clock, init) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  if (clock) { await page.addInitScript(CLOCK); await page.addInitScript(DICE); }
  if (init) await page.addInitScript(init);
  await page.goto(url);
  for (let i = 0; !(await page.evaluate(() => !!window.__game && document.fonts.status === 'loaded'));  i++) { if (i > 300) throw new Error('the game did not start: ' + errors.join(' | ')); if (clock) await page.evaluate(() => window.__run(100)); await new Promise((q) => setTimeout(q, 100)); }
  return { page, ctx, errors };
}

let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

async function rules(browser) {
  const S = await serve(HERE), { page: P, errors } = await open(browser, S.url, true);
  const run = (ms) => P.evaluate((m) => window.__run(m), ms), ev = (f, a) => P.evaluate(f, a);
  // a fresh pirate and one enemy just in front. calm = it neither walks nor strikes
  const scene = (kind, o = {}) => ev(([kind, o]) => { const g = window.__game, G = window.GAME, p = g.player; G.DEV.clear(); G.DEV.refill(); Object.assign(p, { state: 'move', t: 0, move: null, buffer: null, invuln: 0, parryT: 0, counterT: 0, exhausted: false, vx: 0, vy: 0, blocking: false, face: 0, combo: 0 }); g.equip(o.weapon || 'unarmed'); p.maxHp = p.hp = 1e6;
    G.DEV.put(p, g.spawnPoint.x, g.spawnPoint.y + 60); G.DEV.spawn(kind, p.x + (o.at || 22), p.y); const e = g.enemies.at(-1); e.hp = e.maxHp = o.hp || 1e6; e.face = Math.PI; if (o.calm) { e.def = { ...e.def, detect: 0, speed: 0 }; e.state = 'idle'; e.wander = 1e9; e.wm = false; } if (!o.free) p.lock = e; }, [kind, o]);
  const look = () => ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1) || {}; return { s: p.state, st: p.st, ex: p.exhausted, hp: p.hp, clip: p.move && p.move.clip, charge: p.move && p.move.charge, es: e.state, ehp: e.hp, poise: e.poise }; });
  const click = async (button = 'left', ms = 60) => { await P.mouse.down({ button }); await run(ms); await P.mouse.up({ button }); };
  // ---- nobody is kept down forever ----
  await scene('marine'); let swings = 0, stag = 0, last = '';
  for (let t = 0; t < 20000; t += 50) { if (t % 100 === 0) await P.mouse.down(); else await P.mouse.up(); await run(50); const r = await ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); if (Math.hypot(e.x - p.x, e.y - p.y) > 30) window.GAME.DEV.put(p, e.x - 22, e.y); p.lock = e; return e.state; }); if (r !== last) { if (r === 'attack') swings++; if (r === 'stagger') stag++; last = r; } }
  await P.mouse.up(); await run(800);
  check('a Marine under 20 s of light attacks still gets blows out', swings >= 3, swings);
  check('and is still staggered now and then', stag >= 2, stag);
  // ---- one parry, one riposte ----
  await scene('brute', { calm: 1, weapon: 'wado' }); await ev(() => { const e = window.__game.enemies.at(-1); e.ripMove = null; e.state = 'parried'; e.t = 0; });
  const hits = []; let h = 1e6; for (let t = 0; t < 1600; t += 50) { if (t % 100 === 0) await P.mouse.down(); else await P.mouse.up(); await run(50); const r = await look(); if (r.ehp < h) { hits.push(h - r.ehp); h = r.ehp; } }
  await P.mouse.up(); check('the first blow after a parry is critical and the next ones are not', hits.length >= 2 && hits[0] > hits[1] * 1.8 && hits.slice(1).every((d) => d < hits[0] * .7), JSON.stringify(hits));
  // ---- exhaustion ----
  await run(1500); await scene('marine', { calm: 1, at: 200 }); await ev(() => { const p = window.__game.player; p.st = 0; p.exhausted = true; p.stUsedT = 0; });
  await run(900); check('an empty bar waits longer before it recovers', (await look()).st === 0, (await look()).st);
  await ev(() => { window.__game.player.st = 5; }); await P.keyboard.down('Space'); await run(50); await P.keyboard.up('Space'); check('no roll while exhausted', (await look()).s !== 'dodge');
  await click('right'); check('no heavy blow while exhausted', !(await look()).clip);
  await run(2500); check('recovered', !(await look()).ex); await P.keyboard.down('Space'); await run(50); await P.keyboard.up('Space'); check('rolls again', (await look()).s === 'dodge');
  // ---- charged heavy ----
  const heavy = async (hold) => { await run(1500); await scene('brute', { calm: 1, weapon: 'wado' }); const st = (await look()).st; await click('right', hold); let dmg = 0, mid = 0, used = 0; for (let t = 0; t < 2000; t += 50) { await run(50); const r = await look(); dmg = 1e6 - r.ehp; used = Math.max(used, st - r.st); } return { dmg, used }; };
  const tap = await heavy(60), full = await heavy(1400);
  check('holding the heavy button hits harder', full.dmg > tap.dmg * 1.45 && full.dmg < tap.dmg * 1.75, JSON.stringify([tap, full]));
  check('and costs more stamina', full.used > tap.used * 1.35, JSON.stringify([tap, full]));
  // ---- running attack ----
  await run(1500); await scene('marine', { calm: 1, at: 400, free: 1 }); await P.keyboard.down('ShiftLeft'); await P.keyboard.down('KeyD'); await run(500); await click('left', 30); const r = await look(); await P.keyboard.up('KeyD'); await P.keyboard.up('ShiftLeft');
  check('a light attack out of a sprint is a running attack', r.clip === 'dodge', JSON.stringify(r));
  await run(1500); await scene('marine', { calm: 1, at: 400, free: 1 }); await click('left', 30); check('standing still it is the ordinary one', (await look()).clip === 'light0', JSON.stringify(await look()));
  // ---- the blow nothing stops ----
  const crush = async (how) => { await run(1500); await scene('brute'); await ev(() => { const e = window.__game.enemies.at(-1); e.atk = { name: 'crush', wu: 1, act: .14, rec: .9, dmg: 100, stag: 70, reach: 38, lunge: 30 }; e.state = 'windup'; e.t = 0; e.hitDone = false; e.n++; });
    let st = 'none'; if (how === 'block') await P.keyboard.down('KeyQ'); for (let t = 0; t < 1600; t += 20) { if (how === 'parry' && t === 920) await P.keyboard.down('KeyQ'); if (how === 'roll' && t === 940) { await P.keyboard.down('KeyA'); await P.keyboard.down('Space'); } await run(20); } await P.keyboard.up('KeyQ'); await P.keyboard.up('Space'); await P.keyboard.up('KeyA'); const r = await look(); return { lost: 1e6 - r.hp, es: r.es }; };
  const b = await crush('block'), q = await crush('parry'), d = await crush('roll');
  check('a guard does not stop a crushing blow', b.lost > 40, JSON.stringify(b)); check('nor does a parry', q.lost > 40 && q.es !== 'parried', JSON.stringify(q)); check('a roll gets you out', d.lost === 0, JSON.stringify(d));
  await scene('gorm'); let seen = 0; await P.keyboard.down('KeyQ'); for (let t = 0; t < 30000 && !seen; t += 100) { await run(100); seen = await ev(() => { const g = window.__game, p = g.player; p.st = p.maxSt; const e = g.enemies.at(-1); return e.atk && e.atk.name === 'crush' ? 1 : 0; }); } await P.keyboard.up('KeyQ'); check('a big enemy crushes a pirate who hides behind a guard', seen === 1);
  // ---- what an enemy has committed to ----
  const poke = async (kind, atk, state, button = 'left', weapon = 'wado') => { await run(1500); await scene(kind, { weapon }); await ev(([atk, state]) => { const e = window.__game.enemies.at(-1); e.poise = 1; e.steady = 0; e.atk = { name: atk, wu: 3, act: .14, rec: .9, dmg: 1, stag: 1, reach: 30, lunge: 0 }; e.state = state; e.t = 0; e.hitDone = false; e.n++; }, [atk, state]); await click(button, 60); await run(900); return ev(() => window.__game.enemies.at(-1).state); };
  check('a light blow still breaks an ordinary swing of an elite', (await poke('brute', 'swing', 'windup')) === 'stagger');
  check('but not its heavy blow', (await poke('brute', 'slam', 'windup')) === 'windup');
  check('nor its crushing blow', (await poke('brute', 'crush', 'windup')) === 'windup');
  check('a heavy blow does break it', (await poke('brute', 'slam', 'windup', 'right')) === 'stagger');
  check('a captain’s swing is not broken by a light blow', (await poke('gorm', 'swing', 'windup')) === 'windup');
  check('a heavy blow breaks that too', (await poke('gorm', 'swing', 'windup', 'right')) === 'stagger');
  // ---- guard ----
  const guard = async (weapon, atk, dmg = 60, st) => { await run(2500); await scene('brute', { weapon }); await ev((st) => { const p = window.__game.player; p.st = st ?? p.maxSt; p.exhausted = false; }, st); await P.keyboard.down('KeyQ'); await run(400); const before = (await look()).st;
    await ev(([atk, dmg]) => { const e = window.__game.enemies.at(-1); e.atk = { name: atk, wu: .1, act: .14, rec: 2, dmg, stag: 30, reach: 40, lunge: 0 }; e.state = 'windup'; e.t = 0; e.hitDone = false; e.n++; }, [atk, dmg]); let low = before, broke = false; for (let t = 0; t < 400; t += 20) { await run(20); const r = await look(); low = Math.min(low, r.st); broke = broke || (r.s === 'stagger' && r.st < 1); } await P.keyboard.up('KeyQ'); return { cost: before - low, broke }; };
  const gs = await guard('ragnir', 'swing'), kt = await guard('wado', 'swing'), sl = await guard('wado', 'slam');
  check('a great blade is a steadier guard than a katana', gs.cost < kt.cost * .85, JSON.stringify([gs, kt]));
  check('a heavy blow presses the guard harder', sl.cost > kt.cost * 1.3, JSON.stringify([sl, kt]));
  const br = await guard('wado', 'slam', 200, 30); check('the guard breaks when the breath runs out', br.broke, JSON.stringify(br)); await run(900);
  const up = await look(), maxSt = await ev(() => window.__game.player.maxSt); check('after a broken guard you stand with breath to roll', !up.ex && up.st >= maxSt * .24, JSON.stringify(up));
  // ---- no crushing blow on somebody who cannot move ----
  await run(1500); await scene('gorm'); let cruel = 0, chosen = 0; for (let i = 0; i < 80; i++) { const r = await ev(() => { const g = window.__game, p = g.player, e = g.enemies.at(-1); Object.assign(p, { state: 'stagger', t: 0, stunFor: 9 }); Object.assign(e, { state: 'chase', cd: 0, atk: null, x: p.x + 22, y: p.y }); window.__run(34); return e.atk ? e.atk.name : ''; }); if (r) chosen++; if (r === 'crush') cruel++; }
  check('nobody starts a crushing blow on a staggered pirate', chosen > 20 && cruel === 0, JSON.stringify([chosen, cruel]));
  // ---- running and charged attacks by weapon ----
  const running = async (weapon) => { await run(2500); await scene('marine', { calm: 1, at: 400, free: 1, weapon }); await ev(() => { const p = window.__game.player; p.st = p.maxSt; }); await P.keyboard.down('ShiftLeft'); await P.keyboard.down('KeyD'); await run(500); const st = (await look()).st; await click('left', 30); const m = await ev(() => { const m = window.__game.player.move; return m && { wu: m.wu, rec: m.rec, stam: m.stam, lunge: m.lunge }; }); await P.keyboard.up('KeyD'); await P.keyboard.up('ShiftLeft'); return m; };
  const rg = await running('ragnir'), rw = await running('wado'), rs = await running('mogura');
  check('a great blade’s running attack starts and recovers slower and costs more', rg.wu > rw.wu * 1.5 && rg.rec > rw.rec * 1.4 && rg.stam > rw.stam, JSON.stringify([rg, rw]));
  check('a spear’s reaches further', rs.lunge > rw.lunge * 1.3, JSON.stringify([rs, rw]));
  // ---- blows with Armament Haki on ----
  await run(1500); await scene('brute', { calm: 1, weapon: 'wado' }); await ev(() => { window.__game.player.haki = 9; }); await click('left', 60); await run(600); check('a blow with Armament Haki on does damage', (await look()).ehp < 1e6, JSON.stringify(await look()));
  check('no errors on the page', !errors.length, errors.join(' | ')); S.close();
}

// two browsers in one room, in real time: the host runs the enemies, the guest fights them
async function online(browser) {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9137, host: '127.0.0.1', path: '/' });
  const S = await serve(HERE), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const init = () => { window.MDS_BROKER = { host: '127.0.0.1', port: 9137, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; };
  const H = await open(browser, S.url, false, init), P = H.page;
  await P.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await P.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await P.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open(browser, S.url, false, init), Q = J.page;
  await Q.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await Q.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await wait(1500);
  for (const q of [P, Q]) { for (let i = 0; i < 4 && (await q.evaluate(() => !!document.querySelector('.mi') && !!document.querySelector('.mi').offsetParent)); i++) { await q.keyboard.press('Escape'); await wait(300); } }
  // the host's enemy, the guest beside it
  const place = async (kind) => { await P.evaluate((k) => { const g = window.__game, G = window.GAME, p = g.player; G.DEV.clear(); G.DEV.put(p, g.spawnPoint.x - 120, g.spawnPoint.y + 60); G.DEV.spawn(k, g.spawnPoint.x + 30, g.spawnPoint.y + 60); const e = g.enemies.at(-1); e.hp = e.maxHp = 5000; e.def = { ...e.def, detect: 0, speed: 0 }; e.wander = 1e9; e.wm = false; }, kind);
    await Q.evaluate(() => { const g = window.__game, G = window.GAME, p = g.player; Object.assign(p, { state: 'move', move: null, buffer: null, combo: 0, face: 0, exhausted: false }); g.equip('wado'); p.maxHp = p.hp = 1e6; p.st = p.maxSt; G.DEV.put(p, g.spawnPoint.x + 8, g.spawnPoint.y + 60); }); await wait(700); await Q.evaluate(() => { const g = window.__game, p = g.player; p.lock = g.enemies[0]; }); };
  const hostFoe = () => P.evaluate(() => { const e = window.__game.enemies.at(-1); return { s: e.state, hp: e.hp, poise: e.poise, steady: e.steady || 0 }; });
  const click = async () => { await Q.mouse.move(900, 360); await Q.mouse.down(); await wait(60); await Q.mouse.up(); };
  await place('brute'); await P.evaluate(() => { const e = window.__game.enemies.at(-1); e.ripMove = null; e.state = 'parried'; e.t = 0; }); await wait(350);
  let h = (await hostFoe()).hp; const hits = []; for (let i = 0; i < 3; i++) { await click(); await wait(600); const f = await hostFoe(); hits.push(Math.round(h - f.hp)); h = f.hp; if (i === 0) check('the guest’s riposte ends the host’s parried state', f.s !== 'parried', JSON.stringify(f)); }
  check('a guest gets one riposte from one parry', hits[0] > hits[1] * 1.8 && hits[2] < hits[0] * .7, JSON.stringify(hits));
  await place('marine'); let stagger = 0, steady = 0; for (let i = 0; i < 8; i++) { await click(); await wait(250); const f = await hostFoe(); if (f.s === 'stagger') stagger++; if (f.steady > 0) steady++; }
  check('the host’s enemy is left steady after a guest staggers it', stagger > 0 && steady > stagger, JSON.stringify([stagger, steady]));
  await place('brute'); await Q.keyboard.down('KeyQ'); await wait(200); const before = await Q.evaluate(() => window.__game.player.hp);
  await P.evaluate(() => { const e = window.__game.enemies.at(-1); e.atk = { name: 'crush', wu: 1, act: .14, rec: .9, dmg: 100, stag: 70, reach: 60, lunge: 30 }; e.face = Math.PI; e.state = 'windup'; e.t = 0; e.hitDone = false; e.n++; }); await wait(400);
  check('the guest is warned of a crushing blow', await Q.evaluate(() => { const e = window.__game.enemies[0]; return !!e.atk && e.atk.name === 'crush'; }));
  await wait(1400); await Q.keyboard.up('KeyQ'); check('and the guest’s guard does not stop it', before - (await Q.evaluate(() => window.__game.player.hp)) > 40);
  check('no errors on either side', !H.errors.length && !J.errors.length, H.errors.concat(J.errors).join(' | ')); S.close();
}

// the Admiral's fight must be the same as on main: the same clock, the same dice, the same keys, and everything that happens written down
async function fight(browser, root) {
  const S = await serve(root), { page: P, errors } = await open(browser, S.url, true);
  const run = (ms) => P.evaluate((m) => window.__run(m), ms);
  await P.evaluate(() => { window.GAME.DEV.clear(); window.GAME.travel(window.GROVE13.ID); }); await run(4000);
  const started = await P.evaluate(() => { const p = window.__game.player; p.maxHp = p.hp = 4000; window.ADMIRAL.start(true); return window.ADMIRAL.running; }); await run(200); await P.evaluate(() => window.ADMIRAL.skip()); await run(1500);
  const log = [], keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD'];
  for (let i = 0; i < 2400; i++) { // 4 minutes
    const q = await P.evaluate(() => { const g = window.__game, p = g.player, e = g.enemies.find((v) => v.def.boss); if (e && !p.lock && i_()) p.lock = e; function i_() { return true; } return { x: p.x, y: p.y, hp: Math.round(p.hp), st: Math.round(p.st), s: p.state, clip: p.move && p.move.clip, ex: e ? Math.round(e.x) : 0, ey: e ? Math.round(e.y) : 0, bh: e ? e.hp : 0, bs: e ? e.state : '', running: window.ADMIRAL.running }; });
    log.push(JSON.stringify(q));
    const want = [q.ey < q.y - 14, q.ex < q.x - 14, q.ey > q.y + 14, q.ex > q.x + 14]; for (let k = 0; k < 4; k++) await P.keyboard[want[k] ? 'down' : 'up'](keys[k]);
    const c = i % 40; if (c === 1 || c === 4 || c === 7) await P.mouse.down(); if (c === 2 || c === 5 || c === 8) await P.mouse.up();
    if (c === 12) await P.mouse.down({ button: 'right' }); if (c === 24) await P.mouse.up({ button: 'right' }); // a long hold: main has no charge, and neither may his fight
    if (c === 26) await P.keyboard.down('ShiftLeft'); if (c === 30) await P.mouse.down(); if (c === 31) { await P.mouse.up(); await P.keyboard.up('ShiftLeft'); }
    if (c === 33) await P.keyboard.down('Space'); if (c === 34) await P.keyboard.up('Space'); if (c === 36) await P.keyboard.down('KeyQ'); if (c === 39) await P.keyboard.up('KeyQ');
    await run(100);
  }
  S.close(); return { started, log, errors };
}

(async () => {
  const browser = await chromium.launch();
  if (process.argv[2] === 'kizaru') {
    const a = await fight(browser, HERE), b = await fight(browser, path.resolve(process.argv[3]));
    const at = a.log.findIndex((v, i) => v !== b.log[i]), boss = JSON.parse(a.log.at(-1));
    check('the fight started in both', a.started && b.started);
    check(`4 minutes of the Admiral are the same as on main (${new Set(a.log).size} different moments)`, at < 0, `first difference at ${at / 10}s: here ${a.log[at]} main ${b.log[at]}`);
    const low = Math.min(...a.log.map((v) => JSON.parse(v).bh).filter(Boolean)); console.log(`     the Admiral went down to ${Math.round(low)} health, the pirate ended with ${boss.hp}`);
    check('no errors on either page', !a.errors.length && !b.errors.length, a.errors.concat(b.errors).join(' | '));
  } else if (process.argv[2] === 'online') await online(browser);
  else await rules(browser);
  await browser.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
})();
