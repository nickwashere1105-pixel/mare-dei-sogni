// two pirates in one room play the first quest together (node tools/test_story.js online)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const HERE = path.join(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
module.exports = async (check, pirate, end) => {
  const { chromium } = require(require.resolve('playwright', { paths: [process.env.PEER_DIR || HERE, HERE] }));
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9127, host: '127.0.0.1', path: '/' });
  const server = http.createServer((q, r) => { fs.readFile(path.join(HERE, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/game.html`;
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
    await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9127, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(url); await page.waitForFunction(() => window.__game);
    const key = async (k) => { await page.keyboard.down(k); await wait(90); await page.keyboard.up(k); };
    return { page, errors, key, ...pirate(page, wait, key) };
  };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  const both = async (f) => [await f(H), await f(J)], god = () => both((P) => P.god());
  const same = async (step, name) => { await wait(900); const [a, b] = await both((P) => P.st()); check(name, a.s === step && b.s === step, JSON.stringify([a, b])); };
  const go = async (to, door) => { await both((P) => P.ev(([to, door]) => { window.GAME.travel(to, door); }, [to, door])); await wait(3500); };
  await go('sab-yard');
  await J.use(167.4, 50.6); await same('clues', 'the guest accepts, both have the quest');
  await H.use(156.8, 50.4); await go('q1-cabin', 'q1-gang'); await J.use(18, 10.4); await H.use(33, 9.6); await same('report', 'the clues count for the crew, whoever finds them');
  await go('sab-yard', 'q1-plank'); await J.use(167.4, 50.6); await same('valves', 'the report');
  await H.use(178.5, 50.4); await J.use(160, 50.4); await H.use(163.4, 50.4); await wait(5000); await both((P) => P.through()); await same('enter', 'the valves turned by two people open the hatch');
  await go('q1-hold', 'q1-ladder'); await H.put(39, 13); await J.put(38, 13); await wait(2500);
  const n = async (P) => (await P.foes()).filter((e) => e.alive).length;
  let [a, b] = await both(n); check('one salvage crew, the same for both', a === 4 && b === 4, `${a} ${b}`);
  await H.through(); await J.through(); await same('crew', 'the crew fight'); await H.use(39, 13); await god();
  await H.ev(() => { for (const e of window.__game.enemies) { e.hp = 0; e.alive = false; e.state = 'dead'; e.deadT = 0; } }); await wait(4500); await god();
  await same('arrive', 'crew beaten for both');
  [a, b] = await both(n); check('one Enforcer, the same for both', a === 1 && b === 1, `${a} ${b}`);
  await H.through(); await J.through(); await same('boss', 'the Enforcer fight');
  for (let i = 0; i < 8; i++) { await wait(700); await god(); }
  const marks = await J.ev(() => window.__game.enemies.find((e) => e.kind === 'q1_boss') && window.__game.enemies.find((e) => e.kind === 'q1_boss').hp); check('the guest sees him', marks > 0, marks);
  await H.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); e.hp = Math.floor(e.maxHp * .39); }); for (let i = 0; i < 5; i++) { await wait(700); await god(); }
  [a, b] = await both((P) => P.ev(() => STORYFIGHTS.broken())); check('the beam breaks on both screens', a && b, `${a} ${b}`);
  // the two screens show the same man doing the same thing, and his blows land on the guest
  const look = (P) => P.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); return { x: Math.round(e.x), y: Math.round(e.y), pose: e.b.pose, hp: Math.round(e.hp) }; });
  await H.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); e.b.cast = null; e.b.queue = []; ENFORCER.cast(e, 'cargo'); }); await wait(900); [a, b] = await both(look); check('the guest sees the same move, in the same place', a.pose === b.pose && Math.hypot(a.x - b.x, a.y - b.y) < 24, JSON.stringify([a, b]));
  await wait(4000); await god(); const was = await J.ev(() => window.__game.player.hp);
  await H.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'), p = window.__game.player; e.b.cast = null; e.b.queue = []; }); await J.put(27, 20); await H.put(20, 25);
  await H.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); e.b.cast = null; e.b.queue = []; e.x = 30 * 16; e.y = 20 * 16; ENFORCER.cast(e, 'grave'); }); let low = was; for (let i = 0; i < 24; i++) { await wait(500); low = Math.min(low, await J.ev(() => window.__game.player.hp)); await H.god(); } check('his blows hurt the guest', low < was, `${was} ${low}`); await god(); await wait(1500);
  await H.ev(() => { const e = window.__game.enemies.find((e) => e.kind === 'q1_boss'); e.hp = 0; }); for (let i = 0; i < 14; i++) { await wait(1000); await god(); } await H.through(); await J.through(); await same('recover', 'he falls for both');
  await J.use(39, 8); await H.use(41.5, 8); await same('return', 'pin found by one, map by the other');
  [a, b] = await both((P) => P.bag()); check('both have one pin and one map', a.items.length === 2 && b.items.length === 2 && [...a.items, ...b.items].every((i) => i.endsWith('×1')), JSON.stringify([a, b]));
  const before = [a.coins, b.coins]; // the bonus for the silenced warning line is already in here
  await go('sab-yard'); await H.use(167.4, 50.6); await wait(2000); await same('done', 'complete for both');
  [a, b] = await both((P) => P.bag()); check('each is paid once, the same', a.coins - before[0] === 2500 && b.coins - before[1] === 2500, JSON.stringify([before, a.coins, b.coins]));
  check('no errors on either side', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].slice(0, 5).join(' | '));
  await browser.close(); server.close(); end(); process.exit(process.exitCode || 0);
};
