// node tools/test_ito.js — the Ito Ito no Mi alone, in a headless browser with a clock of its own. Needs Node and Playwright with Chromium.
// node tools/test_ito.js online — two browsers in one room: what a guest's moves do on the host. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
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
  // the fruit, and a weapon in the hand ('unarmed' = none)
  const hold = async (id) => { await page.evaluate((w) => { if (w === 'unarmed') window.GAME.equipSlot('main', null); else { const u = window.GAME.inv.add(w, 1); window.GAME.equipSlot('main', typeof u === 'object' ? u.uid : u); } window.__game.player.face = 0; }, id); await run(300); };
  await page.evaluate(() => { const G = window.__game, p = G.player; G.openMenu('fruits'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Ito Ito')).click(); document.activeElement.blur(); window.__home = [p.x - 40, p.y + 110]; window.GAME.DEV.put(p, ...window.__home); }); // open ground, where nothing is in the way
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
  const state = () => ev(() => { const p = window.__game.player; return { fruit: p.fruit, clip: p.state === 'attack' && p.move.clip, weapon: p.wb.kind, st: p.st, hp: window.__game.enemies.map((e) => e.hp) }; });
  check('the Test Chest gives the fruit', (await state()).fruit === 'ito');
  for (const w of ['katana', 'unarmed', 'greatsword', 'spear', 'pistol']) {
    await T.hold(w); await run(1500); await T.foes([['brute', 56, 0], ['marine', 44, 30], ['marine', -60, 0]]); const got = [], clips = [], other = [];
    for (let i = 0; i < 4; i++) { const before = (await state()).hp; await T.click(); await run(34); clips.push((await state()).clip); await run(i === 3 ? 600 : 420); const after = (await state()).hp; got.push(before[0] - after[0]); other.push(before[1] - after[1]); }
    const h = (await state()).hp;
    check(`${w}: four string blows (${got.join(' / ')})`, (await state()).weapon === w && clips.join() === 'cast:itocut1,cast:itocut2,cast:itocut3,cast:itocut4' && got.every((d) => d > 0), JSON.stringify([clips, got]));
    check(`${w}: several at once, nothing behind`, other.some((d) => d > 0) && h[2] === 9000, JSON.stringify([other, h]));
    check(`${w}: the claw is the strongest`, got[3] > got[0] && got[3] > got[2], JSON.stringify(got));
  }
  await run(1500); check('the blows end by themselves', !(await state()).clip);
  await T.hold('katana'); await run(1200); await T.key('Tab'); await run(100); await T.foes([['brute', 56, 0]]); await ev(() => { for (const e of window.__game.enemies) { e.wander = 1e9; e.wm = false; } }); /* it stands still: whether it strolled into reach was down to the dice */ await T.click(); await run(34); const c = await state(); await run(900); check('the technique key puts the plain weapon back', c.clip === 'light0' && (await state()).hp[0] === 9000, JSON.stringify(c)); await T.key('Tab'); await run(200);
  // Z, Bullet Thread
  const ready = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; });
  const where = () => ev(() => { const p = window.__game.player; return { e: window.__game.enemies.map((q) => ({ hp: q.hp, d: Math.hypot(q.x - p.x, q.y - p.y), state: q.state })), cd: p.fcd[0], st: p.st, clip: p.state === 'attack' && p.move.clip }; });
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(1500); await T.foes([['marine', 150, 0], ['marine', -80, 0]]); await ready(); await T.key('KeyZ', 50); const early = await where(); await run(1300); let z = await where();
    check(`${w}: the thread hits far and yanks them in (${early.e[0].d.toFixed(0)} to ${z.e[0].d.toFixed(0)})`, z.e[0].hp < 9000 && z.e[0].d < 50 && z.e[1].hp === 9000 && !z.clip, JSON.stringify([early, z]));
    check(`${w}: cooldown ${early.cd.toFixed(1)}s and stamina`, early.cd > 4.5 && early.st <= 91, JSON.stringify(early));
  }
  await T.foes([['brute', 150, 0]]); await ready(); await T.key('KeyZ', 50); await run(900); let z = await where(); check(`a captain is dragged part of the way (150 to ${z.e[0].d.toFixed(0)})`, z.e[0].hp < 9000 && z.e[0].d > 60 && z.e[0].d < 100, JSON.stringify(z));
  await T.foes([['marine', 230, 0]]); await ready(); await T.key('KeyZ', 50); await run(900); z = await where(); check('too far: it finds nobody', z.e[0].hp === 9000 && z.e[0].d > 200, JSON.stringify(z));
  // X, Parasite
  const ready2 = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; });
  const hung = () => ev(() => { const p = window.__game.player, E = window.__game.enemies; return { e: E.map((q) => ({ hp: q.hp, d: Math.hypot(q.x - p.x, q.y - p.y), x: q.x, y: q.y, held: !!(q.marks && q.marks.ito_para), t: q.holdT })), cd: p.fcd[1], st: p.st, clip: p.state === 'attack' && p.move.clip }; });
  const spread = (z) => Math.hypot(z.e[0].x - z.e[1].x, z.e[0].y - z.e[1].y);
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(1500); await T.foes([['marine', 100, -50], ['marine', 100, 50], ['marine', -90, 0]]); await ready2(); await T.key('KeyX', 50); await run(450); const a = await hung(); await run(1200); const b = await hung();
    check(`${w}: the strings hold everybody in front, nobody behind`, a.e[0].held && a.e[1].held && !a.e[2].held && a.e[0].hp < 9000 && a.e[2].hp === 9000, JSON.stringify(a));
    check(`${w}: then they are dashed together (${spread(a).toFixed(0)} to ${spread(b).toFixed(0)} apart) and hurt again`, spread(b) < spread(a) - 40 && 9000 - b.e[0].hp > 2.4 * (9000 - a.e[0].hp) && !b.clip, JSON.stringify([a, b]));
    check(`${w}: Parasite cooldown ${a.cd.toFixed(1)}s and stamina`, a.cd > 9 && a.st <= 80, JSON.stringify(a));
    await run(1200); const c = await hung(); check(`${w}: the hold ends`, !c.e[0].held, JSON.stringify(c));
  }
  await T.foes([['brute', 90, 0]]); await ready2(); await T.key('KeyX', 50); await run(450); const cap = await hung(); check(`a captain is held for less (${cap.e[0].t.toFixed(2)}s left)`, cap.e[0].held && cap.e[0].t < .9, JSON.stringify(cap)); await run(2500);
  // C, Birdcage
  const ready3 = () => ev(() => { const p = window.__game.player; p.fcd = [0, 0, 0]; p.st = p.maxSt; p.state = 'move'; p.move = null; });
  const cage = () => ev(() => { const p = window.__game.player, E = window.__game.enemies, c = p.itoCage; return { hp: E.map((q) => q.hp), d: c ? E.map((q) => Math.hypot(q.x - c.x, q.y - c.y)) : null, c: !!c, near: Math.max(...E.map((q) => Math.hypot(q.x - p.x, q.y - p.y))), apart: Math.hypot(E[0].x - E[1].x, E[0].y - E[1].y), cd: p.fcd[2], st: p.st, clip: p.state === 'attack' && p.move.clip }; });
  const home = await ev(() => window.__home.slice()); await ev(() => { window.__home = [720, 480]; }); // the middle of the island: land on every side
  const view = () => ev(() => [document.getElementById('game').width, parseInt(document.getElementById('game').style.width, 10)]);
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(1500); await T.foes([['marine', 120, 0], ['marine', 260, 40], ['marine', -330, 0]]); await ready3(); const v0 = await view(); await T.key('KeyC', 50); await run(1100); const a = await cage(), v1 = await view(); await run(900); const mid = await cage(); await run(5200); const b = await cage(), v2 = await view();
    check(`${w}: the cage is as wide as the island and cuts everybody on every side of you`, a.c && a.hp.every((h) => h < 9000), JSON.stringify(a));
    check(`${w}: you are free while it shrinks and slices again`, !mid.clip && mid.c && mid.hp.every((h, i) => h < a.hp[i]), JSON.stringify(mid));
    check(`${w}: it drags them in to you (${a.d?.[2].toFixed(0)} to ${b.near.toFixed(0)}) and then is gone (${9000 - b.hp[2]} damage in all)`, a.d[2] > 200 && b.near < 90 && !b.c && b.hp.every((h, i) => h < mid.hp[i]), JSON.stringify([a, mid, b]));
    check(`${w}: the view draws back and comes home again (${v0[0]} to ${v1[0]} to ${v2[0]}), at the same size on the page`, v0[0] === 640 && v1[0] === 1280 && v2[0] === 640 && v0[1] === v1[1], JSON.stringify([v0, v1, v2]));
    check(`${w}: Birdcage cooldown ${a.cd.toFixed(1)}s and stamina`, a.cd > 18 && a.st <= 70, JSON.stringify(a));
  }
  // G, Sky Path
  const sky = () => ev(() => { const p = window.__game.player; return { x: p.x, z: p.z || 0, ghost: !!p.ghost, st: p.st, cd: p.itoG || 0, hp: window.__game.enemies.map((q) => q.hp), clip: p.state === 'attack' && p.move.clip }; });
  for (const w of ['katana', 'unarmed']) {
    await T.hold(w); await run(1500); await T.foes([['marine', 90, 0], ['marine', 212, 0]]); await ready3(); await ev(() => { window.__game.player.itoG = 0; }); const s0 = await sky(); await T.key('KeyG', 50); await run(600); const up = await sky(); await run(1000); const down = await sky();
    check(`${w}: Sky Path swings high (${up.z.toFixed(0)}) over the first enemy`, up.z > 60 && up.ghost && up.hp[0] === 9000 && up.clip === 'cast:itosky', JSON.stringify(up));
    check(`${w}: it dives ${(down.x - s0.x).toFixed(0)} ahead and strikes where it lands`, down.x - s0.x > 180 && down.z === 0 && !down.ghost && !down.clip && down.hp[1] < 9000, JSON.stringify([s0, down]));
    await T.key('KeyG', 50); await run(200); const again = await sky(); check(`${w}: it has a cooldown and costs stamina`, !again.clip && again.cd > 4 && up.st <= 90, JSON.stringify([up, again]));
    await ev(() => { window.__game.player.itoG = 0; });
  }
  // the passive: the chain
  { await T.hold('katana'); await run(1500); await ev(() => { const p = window.__game.player; p.itoLink = 0; p.itoT = 0; }); await T.foes([['brute', 50, 0], ['marine', 52, 22]]); const got = [], n = [];
    for (let i = 0; i < 7; i++) { await ev(() => { const p = window.__game.player, E = window.__game.enemies; p.combo = 0; p.st = p.maxSt; p.face = 0; E.forEach((e, k) => { e.x = p.x + 50 + k * 2; e.y = p.y + k * 22; }); }); const a = await ev(() => window.__game.enemies[0].hp); await T.click(); await run(500); got.push(a - (await ev(() => window.__game.enemies[0].hp))); n.push(await ev(() => window.__game.player.itoLink)); }
    check(`each swing adds one link however many it hits (${n.join(' ')})`, n.join() === '1,2,3,4,5,5,5', JSON.stringify(n));
    const one = async (links) => { await ev((k) => { const p = window.__game.player, E = window.__game.enemies; p.itoLink = k; p.itoT = 3; p.itoLast = null; p.combo = 0; p.st = p.maxSt; p.face = 0; E.forEach((e, i) => { e.x = p.x + 50 + i * 2; e.y = p.y + i * 22; }); }, links); const a = await ev(() => window.__game.enemies[0].hp); await T.click(); await run(500); return a - (await ev(() => window.__game.enemies[0].hp)); };
    const weak = await one(0), strong = await one(5); check(`a full chain makes the same swing 15% stronger (${weak} to ${strong})`, Math.abs(strong / weak - 1.15) < .025, JSON.stringify([weak, strong, got]));
    await run(3600); const gone = await ev(() => window.__game.player.itoLink); check('it comes apart after 3 seconds without a blow', gone === 0, String(gone)); }
  await ev((h) => { window.__home = h; }, home);
  await ev(() => { window.GAME.travel(window.GROVE13.ID); }); await run(4000); await ev(() => { window.ADMIRAL.start(true); if (window.ADMIRAL.S.cine) { window.ADMIRAL.S.cine.t = 9; window.ADMIRAL.skip(); } }); await run(1500);
  const boss = () => ev(() => { const e = window.__game.enemies.find((q) => q.def.boss), p = window.__game.player; return e && { hp: e.hp, poise: e.poise, d: Math.hypot(e.x - p.x, e.y - p.y) }; });
  await ev(() => { const G = window.__game, p = G.player, e = G.enemies.find((q) => q.def.boss); window.GAME.DEV.put(p, e.x - 120, e.y); p.face = 0; p.hp = p.maxHp; p.st = p.maxSt; p.state = 'move'; p.move = null; p.fcd = [0, 0, 0]; e.cd = 99; e.poise = 1000; e.b.lit = false; e.b.solidT = 1e9; e.state = 'stagger'; e.t = 0; e.stunFor = 9; e.b.gapT = 99; });
  const b0 = await boss(); await T.key('KeyZ', 50); await run(900); const b1 = await boss(); check('the Admiral is hit but not dragged', b1.hp < b0.hp && Math.abs(b1.d - b0.d) < 12, JSON.stringify([b0, b1]));
  let held = false, c0, c1; // he is quick and may step out of one cast: up to three
  for (let i = 0; i < 3; i++) {
    await ev(() => { const G = window.__game, p = G.player, e = G.enemies.find((q) => q.def.boss); window.GAME.DEV.put(p, e.x - 80, e.y); p.face = 0; p.hp = p.maxHp; p.st = p.maxSt; p.state = 'move'; p.move = null; p.fcd = [0, 0, 0]; e.cd = 99; e.poise = 1000; e.b.lit = false; e.b.solidT = 1e9; e.state = 'stagger'; e.t = 0; e.stunFor = 9; e.b.gapT = 99; });
    c0 = await boss(); await T.key('KeyX', 50); await run(500); held = held || await ev(() => !!window.__game.enemies.find((q) => q.def.boss).marks?.ito_para); await run(800); c1 = await boss(); if (c1.hp < c0.hp) break;
  }
  check('Parasite cannot hold the Admiral: it costs him posture', !held && c1.hp < c0.hp && c1.poise < c0.poise, JSON.stringify([held, c0, c1]));
  await ev(() => { const G = window.__game, p = G.player, e = G.enemies.find((q) => q.def.boss); window.GAME.DEV.put(p, e.x - 90, e.y); p.face = 0; p.hp = p.maxHp; p.st = p.maxSt; p.state = 'move'; p.move = null; p.fcd = [0, 0, 0]; e.cd = 99; e.poise = 1000; e.b.lit = false; e.b.solidT = 1e9; e.state = 'stagger'; e.t = 0; e.stunFor = 9; e.b.gapT = 99; });
  const d0 = await boss(); await T.key('KeyC', 50); await run(1300); const d1 = await boss(); const bv = await ev(() => document.getElementById('game').width); check('in the other places the view stays as it is', bv === 640, String(bv)); check('Birdcage cuts the Admiral without dragging him', d1.hp < d0.hp && Math.abs(d1.d - d0.d) < 12, JSON.stringify([d0, d1]));
  check('no errors in the page', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9125, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9125, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await require('./fixtures/test-weapons.js')(page); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await require('./fixtures/test-weapons.js')(J.page);
  await require('./fixtures/test-weapons.js')(H.page);
  await J.page.evaluate(() => { window.__game.openMenu('fruits'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Ito Ito')).click(); document.activeElement.blur(); }); await wait(800);
  await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 46, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }); await wait(900);
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.combo = 0; });
  const clips = new Set(); await J.page.mouse.move(900, 360); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); for (let i = 0; i < 20; i++) { await wait(40); const c = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; }); if (c) clips.add(c); }
  const hp = await H.page.evaluate(() => window.__game.enemies[0].hp);
  check('a guest cuts: the host takes the damage and sees the move', hp < 9000 && clips.has('cast:itocut1'), JSON.stringify([hp, [...clips]]));
  await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('marine', q.x + 140, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }); await wait(900);
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.state = 'move'; p.move = null; }); await J.page.keyboard.down('KeyZ'); await wait(90); await J.page.keyboard.up('KeyZ'); await wait(1700);
  const y = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0], e = window.__game.enemies[0]; return { hp: e.hp, d: Math.hypot(e.x - q.x, e.y - q.y) }; });
  check(`a guest's thread yanks the enemy on the host (140 to ${y.d.toFixed(0)})`, y.hp < 9000 && y.d < 60, JSON.stringify(y));
  await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); for (const dy of [-45, 45]) { const e = window.GAME.DEV.spawn('marine', q.x + 90, q.y + dy); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; } }); await wait(900);
  const two = () => H.page.evaluate(() => { const E = window.__game.enemies; return { hp: E.map((e) => e.hp), held: E.map((e) => !!e.marks?.ito_para), apart: Math.hypot(E[0].x - E[1].x, E[0].y - E[1].y) }; });
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.state = 'move'; p.move = null; }); await J.page.keyboard.down('KeyX'); await wait(90); await J.page.keyboard.up('KeyX'); await wait(450);
  const g0 = await two(), seen = await J.page.evaluate(() => window.__game.enemies.map((e) => !!e.marks?.ito_para)); await wait(1400); const g1 = await two();
  check(`a guest's Parasite holds them on the host and dashes them together (${g0.apart.toFixed(0)} to ${g1.apart.toFixed(0)} apart)`, g0.held.every(Boolean) && g1.apart < g0.apart * .6 && g1.apart < 45 && g1.hp.every((h, i) => h < g0.hp[i]), JSON.stringify([g0, g1]));
  check('the guest sees the strings on them', seen.length === 2 && seen.every(Boolean), JSON.stringify(seen));
  await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); for (const [dx, dy] of [[90, 0], [150, 25]]) { const e = window.GAME.DEV.spawn('marine', q.x + dx, q.y + dy); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; } }); await wait(900);
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; p.fcd = [0, 0, 0]; p.state = 'move'; p.move = null; }); await J.page.keyboard.down('KeyC'); await wait(90); await J.page.keyboard.up('KeyC'); await wait(1300);
  const c0 = await two(), friend = await H.page.evaluate(() => { const f = [...window.__game.mates.values()][0].fk; return Array.isArray(f) && f.length >= 3 && f[2] >= 0; }); await wait(5500); const c1 = await two();
  check(`a guest's Birdcage cuts on the host (${9000 - c0.hp[0]} then ${9000 - c1.hp[0]}) and drags them together`, c0.hp.every((h) => h < 9000) && c1.hp.every((h, i) => h < c0.hp[i] - 150), JSON.stringify([c0, c1]));
  check('the host is told where the guest\'s cage stands', friend);
  await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('marine', q.x + 210, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }); await wait(900);
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.st = p.maxSt; p.itoG = 0; p.state = 'move'; p.move = null; p.lock = null; }); await J.page.keyboard.down('KeyG'); await wait(90); await J.page.keyboard.up('KeyG');
  let high = 0; for (let i = 0; i < 12; i++) { await wait(80); high = Math.max(high, await H.page.evaluate(() => [...window.__game.mates.values()][0].z || 0)); } await wait(900);
  const hp1 = await H.page.evaluate(() => window.__game.enemies[0].hp);
  check(`a guest's Sky Path is seen in the air by the host (${high.toFixed(0)}) and its dive hurts`, high > 40 && hp1 < 9000, JSON.stringify([high, hp1]));
  await wait(3800); const at = await J.page.evaluate(() => [window.__game.player.x, window.__game.player.y]); // where the guest really stands: the host's picture of them lags
  await H.page.evaluate(([x, y]) => { window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', x + 46, y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }, at); await wait(900);
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.combo = 0; p.st = p.maxSt; p.state = 'move'; p.move = null; }); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); await wait(600);
  const link = await H.page.evaluate(() => { const f = [...window.__game.mates.values()][0].fk; return Array.isArray(f) ? [f[2], f[3]] : f; });
  check('the host sees the guest\'s chain', Array.isArray(link) && link[1] >= 1, JSON.stringify(link));
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
if (require.main === module) (process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
