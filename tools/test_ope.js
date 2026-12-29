// node tools/test_ope.js — the Ope Ope no Mi alone, in a headless browser with a clock of its own. Needs Node and Playwright with Chromium.
// node tools/test_ope.js online — two browsers in one room: what a guest's moves do on the host. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
const CLOCK = () => {
  let now = 1000, id = 0, raf = [], timers = [], s = 12345; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  performance.now = () => now; Date.now = () => 1.8e12 + now; window.requestAnimationFrame = (f) => { raf.push(f); return ++id; }; window.cancelAnimationFrame = () => {};
  window.setTimeout = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a }); return id; }; window.setInterval = (f, ms = 0, ...a) => { timers.push({ id: ++id, at: now + ms, f, a, every: Math.max(1, ms) }); return id; }; window.clearTimeout = window.clearInterval = (i) => { timers = timers.filter((t) => t.id !== i); };
  window.__run = (ms) => { for (let k = Math.round(ms / (1000 / 60)); k > 0; k--) { now += 1000 / 60; for (const t of timers.filter((t) => t.at <= now)) { if (!timers.includes(t)) continue; if (t.every) t.at += t.every; else timers.splice(timers.indexOf(t), 1); if (typeof t.f === 'function') t.f(...t.a); } const q = raf; raf = []; for (const f of q) f(now); } };
};
async function start() {
  const browser = await chromium.launch(), S = await serve(), page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(CLOCK); await page.goto(S.url);
  const run = (ms) => page.evaluate((t) => window.__run(t), ms);
  for (let i = 0; !(await page.evaluate(() => !!window.__game && document.fonts.status === 'loaded')); i++) { if (i > 300) throw new Error('the game did not start: ' + errors.join(' | ')); await run(100); await new Promise((q) => setTimeout(q, 50)); }
  await run(1500);
  await require('./fixtures/test-weapons.js')(page);
  await page.evaluate(() => { window.COMBAT.RULES.brace.on = false; }); // these checks are about the moves: enemies that fight back sooner would interrupt the casts (tools/test_balance.js covers that)
  // the fruit, and a weapon in the hand ('unarmed' = none)
  const hold = async (id) => { await page.evaluate((w) => { if (w === 'unarmed') window.GAME.equipSlot('main', null); else { const u = window.GAME.inv.add(w, 1); window.GAME.equipSlot('main', typeof u === 'object' ? u.uid : u); } window.__game.player.face = 0; }, id); await run(300); };
  await page.evaluate(() => { const G = window.__game, p = G.player; G.player.fruit = null; G.eatFruit('ope'); window.__home = [p.x - 40, p.y + 110]; window.GAME.DEV.put(p, ...window.__home); }); // open ground, where nothing is in the way
  await hold('katana'); await run(3000);
  const key = async (k, ms = 60) => { await page.keyboard.down(k); await run(ms); await page.keyboard.up(k); };
  const click = async () => { await page.mouse.move(900, 360); await page.mouse.down(); await run(34); await page.mouse.up(); };
  const foes = (list) => page.evaluate((L) => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, ...window.__home); p.hp = p.maxHp; p.st = p.maxSt; p.state = 'move'; p.move = null; p.face = 0; p.combo = 0; for (const [k, dx, dy] of L) { const e = window.GAME.DEV.spawn(k, p.x + dx, p.y + dy); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; } }, list);
  return { browser, S, page, errors, run, key, click, foes, hold, close: async () => { await browser.close(); S.close(); } };
}
module.exports = { start };

let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
async function main() {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  const state = () => ev(() => { const p = window.__game.player; return { clip: p.state === 'attack' && p.move.clip, weapon: p.wb.kind, st: p.st, hp: window.__game.enemies.map((e) => e.hp), room: !!p.rm, x: p.x, claw: p.claw }; });
  const blow = async () => { await T.click(); await run(34); const s = await state(); await run(900); return { ...s, after: await state() }; };
  await T.foes([['brute', 66, 0]]); let r = await blow();
  check('outside the ROOM the katana attacks as always', r.weapon === 'katana' && r.clip === 'light0' && r.after.hp[0] === 9000, JSON.stringify(r));
  await ev(() => window.GAME.DEV.clear()); await T.key('KeyG', 100); await run(2500); check('the ROOM opens', (await state()).room);
  for (const [kind, name] of [['marine', 'an ordinary enemy'], ['brute', 'a captain']]) {
    await T.foes([[kind, 66, 0]]); const got = [], clips = [];
    for (let i = 0; i < 3; i++) { const before = (await state()).hp[0]; await T.click(); await run(34); clips.push((await state()).clip); await run(420); got.push(before - (await state()).hp[0]); }
    check(`three cuts reach ${name} beyond the blade`, clips.join() === 'cast:opecut1,cast:opecut2,cast:opecut3' && got.every((d) => d > 0), JSON.stringify([clips, got]));
    check(`the third cut is the strongest (${got.join(' / ')})`, got[2] > got[0]);
  }
  await run(1500); await T.foes([['brute', 66, 0]]); r = await blow(); check('a cut costs stamina and ends by itself', r.st < 1e9 && !r.after.clip && r.after.st > 0, JSON.stringify(r));
  await T.foes([['brute', -66, 0]]); r = await blow(); check('nothing behind you is cut', r.after.hp[0] === 9000, JSON.stringify(r));
  await T.key('Tab'); await run(100); await T.foes([['brute', 66, 0]]); r = await blow(); check('the technique key puts the plain weapon back', r.clip === 'light0' && r.after.hp[0] === 9000, JSON.stringify(r)); await T.key('Tab'); await run(100);
  await T.key('KeyG', 100); await run(2500); await ev(() => { window.__game.player.fcd = [0, 0, 0]; }); await T.foes([['brute', 40, 0]]); await T.key('KeyC', 50); await run(900); check('Gamma Knife needs the ROOM', (await state()).hp[0] === 9000 && !(await state()).clip); await T.foes([['brute', 66, 0]]); r = await blow(); check('with the ROOM closed the cuts are gone', !r.after.room && r.clip === 'light0' && r.after.hp[0] === 9000, JSON.stringify(r));
  // X, Amputate
  const amp = () => ev(() => window.__game.enemies.map((e) => ({ hp: e.hp, state: e.state, apart: !!(e.marks && e.marks.ope_apart), x: e.x })));
  const press = async () => { await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; }); await T.key('KeyX', 50); await run(550); };
  await T.hold('katana'); await run(1200); await T.foes([['marine', 100, 0]]); await press(); let a = await amp(); check('Amputate needs the ROOM', a[0].hp === 9000 && !a[0].apart, JSON.stringify(a));
  await T.key('KeyG', 100); await run(2500);
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(6000); await T.foes([['marine', 100, 0], ['brute', 70, 70], ['marine', -90, 0], ['marine', 200, 0]]); await press(); a = await amp();
    check(`${w}: everybody in front comes apart`, a[0].apart && a[1].apart && a[0].hp < 9000 && a[1].hp < 9000 && a[0].state === 'stagger', JSON.stringify(a));
    check(`${w}: not behind, not past its reach`, a[2].hp === 9000 && a[3].hp === 9000, JSON.stringify(a));
    await run(900); const b = await amp(); check(`${w}: a captain is free sooner`, b[0].apart && !b[1].apart, JSON.stringify(b));
    await run(1200); check(`${w}: and then everybody is whole again`, (await amp()).every((e) => !e.apart));
  }
  const before = await ev(() => { const p = window.__game.player; p.st = p.maxSt; p.state = 'move'; p.move = null; p.fcd = [0, 0, 0]; return p.st; }); await T.key('KeyX', 50); const c = await ev(() => ({ cd: window.__game.player.fcd[1], st: window.__game.player.st })); check(`cooldown ${c.cd.toFixed(1)}s and stamina`, c.cd > 9 && c.st <= before - 29, JSON.stringify(c)); await run(1500);
  // C, Gamma Knife
  const knife = async () => { await ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; }); await T.key('KeyC', 50); await run(900); };
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(2000); await T.foes([['brute', 70, 0], ['marine', 100, 6], ['marine', -50, 0]]); const x0 = (await state()).x; await knife(); const h = (await state()).hp;
    check(`${w}: Gamma Knife steps in and goes into one enemy, the nearest (${9000 - h[0]})`, 9000 - h[0] > 200 && h[1] === 9000 && h[2] === 9000 && (await state()).x > x0 + 12, JSON.stringify([h, x0, (await state()).x]));
    await run(1500); check(`${w}: and ends by itself`, !(await state()).clip);
  }
  await T.foes([['marine', 130, 0]]); await knife(); check('too far: it finds nobody', (await state()).hp[0] === 9000); await run(1500);
  const b4 = await ev(() => { const p = window.__game.player; p.st = p.maxSt; p.state = 'move'; p.move = null; p.fcd = [0, 0, 0]; return p.st; }); await T.key('KeyC', 50); const g = await ev(() => ({ cd: window.__game.player.fcd[2], st: window.__game.player.st })); check(`cooldown ${g.cd.toFixed(1)}s and stamina`, g.cd > 16 && g.st <= b4 - 44, JSON.stringify(g)); await run(2000);
  // MES: hold X to take the heart; a moment later the fist closes by itself
  const mes = () => ev(() => { const p = window.__game.player; return { heart: !!p.opeHeart, cd: p.fcd[1], mcd: p.opeCd, st: p.st, clip: p.state === 'attack' && p.move.clip, hp: window.__game.enemies.map((e) => e.hp), hole: window.__game.enemies.map((e) => !!(e.marks && e.marks.ope_heartless)) }; });
  const ready = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.opeCd = 0; p.opeHeart = null; p.st = p.maxSt; p.state = 'move'; p.move = null; });
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(2000); await T.foes([['brute', 66, 0], ['marine', -80, 0]]); await ready(); await T.key('KeyX', 1300); let k = await mes();
    check(`${w}: holding X takes the heart, and Amputate is given back`, k.heart && k.hole[0] && !k.hole[1] && k.cd === 0 && k.mcd > 27 && k.hp[0] < 9000 && k.hp[0] > 8900, JSON.stringify(k));
    await ev(() => { const p = window.__game.player; window.GAME.DEV.put(p, p.x - 150, p.y); }); const h0 = k.hp[0]; await run(2200); k = await mes();
    check(`${w}: with no second press it is crushed, from afar (${h0 - k.hp[0]})`, h0 - k.hp[0] > 250 && !k.heart && k.hp[1] === 9000 && !k.clip, JSON.stringify(k));
  }
  // only the move that happens shows its name
  const names = (hold) => ev(() => { window.__said = []; const f = CanvasRenderingContext2D.prototype.fillText; if (!window.__spy) { window.__spy = 1; CanvasRenderingContext2D.prototype.fillText = function (t, ...a) { window.__said.push(String(t)); return f.call(this, t, ...a); }; } }).then(() => T.key('KeyX', hold)).then(() => run(900)).then(() => ev(() => ['AMPUTATE!', 'MES!'].filter((n) => window.__said.includes(n)).join()));
  await T.foes([['brute', 66, 0]]); await ready(); let said = await names(1700); check('a held X shows only MES', said === 'MES!', said);
  await T.foes([['brute', 66, 0]]); await ready(); await run(1500); said = await names(60); check('a tapped X shows only Amputate', said === 'AMPUTATE!', said);
  await T.foes([['marine', 100, 0]]); await ready(); await run(1500); said = await names(1700); check('a held X with nobody near shows only Amputate', said === 'AMPUTATE!', said);
  await T.foes([['brute', 66, 0]]); await ready(); await T.key('KeyX', 1300); for (let i = 0; i < 12; i++) { await T.click(); await run(300); } let busy = await mes(); check('it is crushed even while you keep attacking', !busy.heart && busy.hp[0] < 8700, JSON.stringify(busy)); await run(1000);
  await T.foes([['brute', 66, 0]]); await ready(); await T.key('KeyX', 1300); await run(200); await ev(() => { window.__game.player.state = 'move'; window.__game.player.move = null; }); await T.key('KeyX', 60); busy = await mes(); check('a tap on X with the cube in hand is Amputate', busy.clip === 'cast:opeamp', JSON.stringify(busy)); await run(3000);
  await T.foes([['marine', 100, 0]]); await ready(); await T.key('KeyX', 1300); let n = await mes(); check('nobody near enough: holding X is just Amputate', !n.heart && n.hp[0] < 9000 && n.cd > 9, JSON.stringify(n));
  await T.foes([['brute', 66, 0]]); await ready(); await ev(() => { window.__game.player.fcd = [0, 9, 0]; }); await T.key('KeyX', 1300); check('MES also works while Amputate waits', (await mes()).heart);
  await ev(() => window.GAME.DEV.clear()); await run(300); check('the heart goes with its owner', !(await mes()).heart);
  // the passive: in your ROOM a dodge goes farther, and a staggered enemy is hit harder
  const roll = async () => { await ev(() => { const p = window.__game.player; window.GAME.DEV.clear(); window.GAME.DEV.put(p, ...window.__home); p.face = 0; p.lock = null; p.st = p.maxSt; p.state = 'move'; p.move = null; }); await run(100); const x = (await state()).x; await T.key('Space', 40); await run(900); return (await state()).x - x; };
  const gammaOn = async (stopped) => { await T.foes([['brute', 66, 0]]); await ev((s) => { const e = window.__game.enemies[0]; if (s) { e.state = 'stagger'; e.t = 0; e.stunFor = 9; } }, stopped); await knife(); const d = 9000 - (await state()).hp[0]; await run(1500); return d; };
  await T.hold('katana'); await run(2000);
  const inD = await roll(), plain = await gammaOn(false), deep = await gammaOn(true);
  check(`passive: a staggered captain is cut deeper (${plain} to ${deep})`, Math.abs(deep / plain - 1.15) < .02, JSON.stringify([plain, deep]));
  await T.key('KeyG', 100); await run(2500);
  const outD = await roll(); await T.foes([['brute', 30, 0]]); const off = async (s) => { await T.foes([['brute', 30, 0]]); if (s) await ev(() => { const e = window.__game.enemies[0]; e.state = 'stagger'; e.t = 0; e.stunFor = 9; }); await T.click(); await run(900); return 9000 - (await state()).hp[0]; };
  const o1 = await off(false), o2 = await off(true);
  check(`passive: the dodge goes farther in the ROOM (${outD.toFixed(0)} to ${inD.toFixed(0)})`, inD / outD > 1.1 && inD / outD < 1.2, JSON.stringify([outD, inD]));
  check(`passive: nothing extra outside the ROOM (${o1} / ${o2})`, o1 > 0 && o1 === o2, JSON.stringify([o1, o2]));
  await T.key('KeyG', 100); await run(2500);
  for (const w of ['greatsword', 'spear', 'pistol', 'unarmed']) {
    await T.hold(w); await run(1200); await T.foes([['brute', 66, 0]]); const got = [], clips = [];
    for (let i = 0; i < 3; i++) { const before = (await state()).hp[0]; await T.click(); await run(34); clips.push((await state()).clip); await run(420); got.push(before - (await state()).hp[0]); }
    check(`${w}: the same three cuts (${got.join(' / ')})`, (await state()).weapon === w && clips.join() === 'cast:opecut1,cast:opecut2,cast:opecut3' && got.every((d) => d > 0), JSON.stringify([(await state()).weapon, clips, got]));
  }
  // the Admiral of Light, in her own grove: nothing holds her, Amputate costs her balance, Gamma Knife cuts
  await ev(() => { window.GAME.travel(window.GROVE13.ID); }); await run(4000);
  await ev(() => { window.ADMIRAL.start(true); if (window.ADMIRAL.S.cine) { window.ADMIRAL.S.cine.t = 9; window.ADMIRAL.skip(); } }); await run(1500);
  const boss = () => ev(() => { const e = window.__game.enemies.find((q) => q.def.boss); return e && { hp: e.hp, poise: e.poise, state: e.state, apart: !!(e.marks && e.marks.ope_apart) }; });
  const face = (state) => ev((st) => { const G = window.__game, p = G.player, e = G.enemies.find((q) => q.def.boss); window.GAME.DEV.put(p, e.x - 60, e.y); p.face = 0; p.hp = p.maxHp; p.st = p.maxSt; p.state = 'move'; p.move = null; p.fcd = [0, 0, 0]; e.cd = 99; e.poise = 1000; e.hp = e.maxHp; e.b.lit = false; e.b.solidT = 1e9; e.state = st; e.t = 0; e.stunFor = 9; e.b.gapT = 99; }, state);
  await face('stagger'); check('the Admiral is here', !!(await boss()), JSON.stringify(await boss()));
  await T.key('KeyG', 100); await run(2500); await face('stagger'); let h0 = (await boss()).hp; await T.key('KeyC', 50); await run(900); let z = await boss();
  check(`Gamma Knife cuts the Admiral (${Math.round(h0 - z.hp)})`, h0 - z.hp > 100, JSON.stringify([h0, z])); await run(1500);
  await face('chase'); h0 = (await boss()).hp; await T.key('KeyX', 50); await run(550); z = await boss();
  check('Amputate costs the Admiral balance and does not hold her', z.hp < h0 && z.poise < 1000 && !z.apart, JSON.stringify([h0, z])); await run(1500);
  await face('chase'); await ev(() => { window.__game.player.opeCd = 0; window.__game.player.opeHeart = null; }); h0 = (await boss()).hp; await T.key('KeyX', 1300); z = await boss();
  check(`MES takes no heart from the Admiral: she loses balance (${1000 - z.poise})`, z.poise <= 870 && !(await ev(() => !!window.__game.player.opeHeart)), JSON.stringify([h0, z]));

  check('no errors in the page', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9124, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9124, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await require('./fixtures/test-weapons.js')(page); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await require('./fixtures/test-weapons.js')(J.page);
  await require('./fixtures/test-weapons.js')(H.page);
  const press = async (k) => { await J.page.keyboard.down(k); await wait(90); await J.page.keyboard.up(k); };
  await J.page.evaluate(() => { const G = window.__game; G.player.fruit = null; G.eatFruit('ope'); G.player.face = 0; }); await wait(800); await press('KeyG'); await wait(2500); 
  const foes = async () => { await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 46, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }); await wait(900); await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.state = 'move'; p.move = null; p.combo = 0; }); };
  const seen = async (act) => { const clips = new Set(); let apart = false, mine = false; await act(); for (let i = 0; i < 25; i++) { await wait(60); const h = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0], e = window.__game.enemies[0]; return { clip: q.move && q.move.clip, apart: !!(e.marks && e.marks.ope_apart), hp: e.hp }; }); if (h.clip) clips.add(h.clip); apart = apart || h.apart; mine = mine || (await J.page.evaluate(() => { const e = window.__game.enemies[0]; return !!(e && e.marks && e.marks.ope_apart); })); } return { clips: [...clips], apart, mine, hp: await H.page.evaluate(() => window.__game.enemies[0].hp) }; };
  await foes(); let r = await seen(async () => { await J.page.mouse.move(900, 360); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); });
  check('a guest cuts: the host takes the damage and sees the move', r.hp < 9000 && r.clips.includes('cast:opecut1'), JSON.stringify(r));
  await foes(); r = await seen(() => press('KeyX'));
  check('a guest uses Amputate: damage and hold on the host', r.hp < 9000 && r.apart && r.clips.includes('cast:opeamp'), JSON.stringify(r));
  check('and the guest sees the enemy come apart', r.mine, JSON.stringify(r));
  await foes(); r = await seen(() => press('KeyC'));
  check('a guest uses Gamma Knife: the host takes the damage and sees the move', r.hp < 8800 && r.clips.includes('cast:opegamma'), JSON.stringify(r));
  await foes(); await J.page.keyboard.down('KeyX'); await wait(1300); await J.page.keyboard.up('KeyX'); await wait(200);
  const m1 = await H.page.evaluate(() => { const e = window.__game.enemies[0], q = [...window.__game.mates.values()][0]; return { hp: e.hp, hole: !!(e.marks && e.marks.ope_heartless), cube: !!(q.fk && q.fk[0]) }; });
  check('a guest takes a heart: the host sees the hole and the cube in their hand', m1.hp < 9000 && m1.hp > 8900 && m1.hole && m1.cube, JSON.stringify(m1));
  await wait(2500);
  const m2 = await H.page.evaluate(() => { const e = window.__game.enemies[0], q = [...window.__game.mates.values()][0]; return { hp: e.hp, cube: !!(q.fk && q.fk[0]) }; });
  check(`and it is crushed by itself (${m1.hp - m2.hp} on the host)`, m1.hp - m2.hp > 250 && !m2.cube, JSON.stringify([m1, m2]));
  // the passive as a guest: the staggered enemy is cut deeper, and the dodge goes farther
  const cut = async (stopped) => { await foes(); if (stopped) { await H.page.evaluate(() => { const e = window.__game.enemies[0]; e.state = 'stagger'; e.t = 0; e.stunFor = 9; }); await wait(700); } await press('KeyC'); await wait(1800); return 9000 - (await H.page.evaluate(() => window.__game.enemies[0].hp)); };
  const plain = await cut(false), deep = await cut(true);
  check(`passive as a guest: a staggered captain is cut deeper (${plain} to ${deep})`, plain > 200 && Math.abs(deep / plain - 1.15) < .02, JSON.stringify([plain, deep]));
  const roll = async () => { await H.page.evaluate(() => window.GAME.DEV.clear()); await wait(600); const d = await J.page.evaluate(() => { const p = window.__game.player; p.face = Math.PI; p.lock = null; p.st = p.maxSt; p.state = 'move'; p.move = null; return !!window.__game.player.rm; }); await press('Space'); await wait(120); const far = await J.page.evaluate(() => window.__game.player.dodgeDist); await wait(900); return { far, room: d }; };
  const inR = await roll(); await press('KeyG'); await wait(2000); const out = await roll(); await press('KeyG'); await wait(2000);
  check(`passive as a guest: the dodge goes farther in the ROOM (${out.far.toFixed(0)} to ${inR.far.toFixed(0)})`, inR.room && !out.room && Math.abs(inR.far / out.far - 1.15) < .01, JSON.stringify([inR, out]));
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
if (require.main === module) (process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
