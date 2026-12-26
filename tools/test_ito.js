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
  await T.hold('katana'); await run(1200); await T.key('Tab'); await run(100); await T.foes([['brute', 56, 0]]); await T.click(); await run(34); const c = await state(); await run(900); check('the technique key puts the plain weapon back', c.clip === 'light0' && (await state()).hp[0] === 9000, JSON.stringify(c)); await T.key('Tab'); await run(200);
  await ev(() => window.GAME.DEV.clear()); await T.key('KeyZ'); await run(500); await T.key('KeyX'); await run(500); await T.key('KeyG'); await run(500);
  check('no errors in the page', !T.errors.length, T.errors.join(' | '));
  await T.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9125, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9125, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await J.page.evaluate(() => { window.__game.openMenu('fruits'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Ito Ito')).click(); document.activeElement.blur(); }); await wait(800);
  await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + 46, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; }); await wait(900);
  await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.combo = 0; });
  const clips = new Set(); await J.page.mouse.move(900, 360); await J.page.mouse.down(); await wait(80); await J.page.mouse.up(); for (let i = 0; i < 20; i++) { await wait(40); const c = await H.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; }); if (c) clips.add(c); }
  const hp = await H.page.evaluate(() => window.__game.enemies[0].hp);
  check('a guest cuts: the host takes the damage and sees the move', hp < 9000 && clips.has('cast:itocut1'), JSON.stringify([hp, [...clips]]));
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(passed, 'passed,', failed, 'failed'); process.exit(failed ? 1 : 0);
}
if (require.main === module) (process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
