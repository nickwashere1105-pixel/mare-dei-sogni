// Napoleon: what its two moves strike, alone and for a guest. node tools/test_napoleon.js [online]
// node tools/test_napoleon.js online — two browsers in one room: a guest's moves on the host. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const { start } = require('./test_ope.js');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
async function online() {
  let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${name} ${x}`); };
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9135, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9135, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  await J.page.evaluate(() => { const u = window.__game.player; u.fruit = null; window.GAME.equipSlot('main', window.GAME.inv.add('napoleon', 1).uid ?? null); u.face = 0; }); await wait(900);
  await H.page.evaluate(() => { window.__clips = []; setInterval(() => { const q = [...window.__game.mates.values()][0]; if (q && q.move) window.__clips.push(q.move.clip); }, 30); });
  for (const [k, clip, dx] of [['KeyF', 'cast:nap1', 150], ['KeyY', 'cast:nap2', 120]]) {
    await H.page.evaluate((d) => { const q = [...window.__game.mates.values()][0]; window.GAME.DEV.clear(); const e = window.GAME.DEV.spawn('brute', q.x + d, q.y); e.cd = 99; e.def = { ...e.def, detect: 0, hp: 9000 }; e.hp = e.maxHp = 9000; window.__clips.length = 0; }, dx); await wait(900);
    await J.page.evaluate(() => { const p = window.__game.player; p.face = 0; p.lock = null; p.st = p.maxSt; p.wcd = {}; p.state = 'move'; p.move = null; });
    await J.page.keyboard.down(k); await wait(90); await J.page.keyboard.up(k); await wait(4000);
    const r = await H.page.evaluate(() => ({ hp: window.__game.enemies[0].hp, clips: [...new Set(window.__clips)] }));
    ok(`a guest uses ${clip}: the host takes the damage (${9000 - r.hp}) and sees the move`, r.hp < 9000 && r.clips.includes(clip), JSON.stringify(r));
  }
  ok('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 4).join(' | '));
  await browser.close(); S.close(); console.log(`${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
}
async function main() {
  const T = await start(), { page, run } = T, ev = (f, a) => page.evaluate(f, a);
  let pass = 0, fail = 0; const ok = (name, c, x = '') => { c ? pass++ : fail++; console.log(`${c ? 'ok  ' : 'FAIL'} ${name} ${x}`); };
  await ev(() => { window.__game.player.fruit = null; });
  await T.hold('napoleon'); await run(2000);
  ok('it is held, with its two moves', await ev(() => window.__game.player.wb.w.id === 'napoleon' && window.SWORDS.of('napoleon').length === 2));
  const lost = () => ev(() => window.__game.enemies.map((e) => Math.round(9000 - e.hp)));
  const ready = () => ev(() => { const p = window.__game.player; p.face = 0; p.lock = null; p.st = p.maxSt; p.wcd = {}; p.state = 'move'; p.move = null; });
  await T.foes([['marine', 100, 0], ['marine', 330, 20], ['marine', -90, 0], ['marine', 200, 130]]); await ready(); await run(300);
  await T.key('f'); await run(500); let L = await lost(); ok('Ikoku gathers before it fires', L.every((v) => v === 0), L);
  await run(1500); L = await lost(); ok('then blasts near and far ahead', L[0] > 0 && L[1] > 0, L); ok('not behind, not beside', L[2] === 0 && L[3] === 0, L);
  await run(9000); await T.foes([['marine', 100, -40], ['marine', 60, 70], ['marine', -130, 0], ['marine', 290, 0]]); await ready(); await run(300);
  await T.key('y'); await run(700); L = await lost(); ok('Maser Saber charges first', L.every((v) => v === 0), L);
  await run(1300); L = await lost(); ok('then sweeps above and below', L[0] > 0 && L[1] > 0, L); ok('not behind, not past the blade', L[2] === 0 && L[3] === 0, L);
  ok('no errors', T.errors.length === 0, T.errors);
  console.log(`${pass} passed, ${fail} failed`); await T.close(); process.exit(fail ? 1 : 0);
}
(process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
