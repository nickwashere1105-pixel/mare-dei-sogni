// node tools/test_quest2.js         — the second quest as far as it is built (to the theatre's lock), by one pirate
// node tools/test_quest2.js online  — two browsers in one room (needs the npm package `peer`: PEER_DIR=/path/with/node_modules)
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
let passed = 0, failed = 0; const check = (name, v, more = '') => { if (v) passed++; else failed++; console.log(v ? '  ok  ' : '  FAIL', name, v ? '' : more); };
const end = () => { console.log(passed, 'passed,', failed, 'failed'); process.exitCode = failed ? 1 : 0; };

// the first quest done: what the second one waits for (it also hands over the signal pin)
const firstDone = () => { window.__game.player.fruit = null; const s = STORY.state; s.s = STORYCORE.N; STORY.state = s; };
function pirate(page, run, key) {
  const ev = (f, a) => page.evaluate(f, a);
  const P = {
    ev,
    st: () => ev(() => ({ s: QUEST2CORE.at(QUEST2.state), k: QUEST2.state.k, got: Object.keys(QUEST2.state.got).sort() })),
    go: async (to) => { await ev((to) => { window.GAME.travel(to); }, to); await run(3000); },
    use: async (x, y) => {
      await ev(([x, y]) => { GAME.DEV.clear(); GAME.DEV.put(window.__game.player, x * 16 + 8, y * 16 + 8); }, [x, y]); await run(500); await key('KeyE'); await run(400);
      for (let i = 0; i < 60; i++) { if (!(await ev(() => STORYUI.isOpen))) break; await key('KeyE'); await run(300); }
    },
  };
  return P;
}
const AT = { cav: [72.5, 55.8], fountain: [79, 56.4], roof: [48.6, 88], diner: [117.2, 94.8], glass1: [113.5, 81.6], glass2: [136.5, 81.6], glass3: [134.5, 73.4], lock: [124.5, 79.4] };

async function solo() {
  const { start } = require('./test_ope.js'); const T = await start(), { page, run } = T, A = pirate(page, run, async (k) => T.key(k, 60));
  const here = () => A.ev(() => QUEST2.built.map((p) => p.at));
  await A.go('sab-town'); await run(500); check('nothing of it before the first quest is done', (await here()).length === 0, await here());
  await A.ev(firstDone); await run(500); const have = await here(); check('Cavendish and the witnesses are there', ['cav', 'fountain', 'roof', 'diner'].every((id) => have.includes(id)), have);
  await A.use(...AT.cav); check('Cavendish: the quest begins', (await A.st()).s === 'witnesses');
  await A.use(...AT.fountain); await A.use(...AT.roof); check('two witnesses heard', (await A.st()).got.join() === 'fountain,roof', JSON.stringify(await A.st()));
  await A.use(...AT.diner); check('all three', (await A.st()).s === 'theatre');
  await A.use(...AT.cav); check('back to Cavendish', (await A.st()).s === 'reflections');
  await A.go('sab-auction'); await A.use(...AT.glass2); check('the second glass shows nothing before the first', (await A.st()).k === 0);
  for (const g of ['glass1', 'glass2', 'glass3']) await A.use(...AT[g]); check('three reflections', (await A.st()).s === 'lock', JSON.stringify(await A.st()));
  await A.use(...AT.lock); check('the pin opens the lock', (await A.st()).s === 'stage');
  check('the journal keeps the witnesses', (await A.ev(() => QUEST2.journal())).includes('Restaurant Worker'));
  await page.reload(); await page.waitForFunction(() => window.__game); await run(1500); check('after reloading it is where it was', (await A.ev(() => QUEST2CORE.at(QUEST2.state))) === 'stage');
  check('no errors', !T.errors.length, T.errors); await T.close(); end();
}

async function online() {
  const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
  const { chromium } = require(require.resolve('playwright', { paths: [process.env.PEER_DIR || HERE, HERE] }));
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9131, host: '127.0.0.1', path: '/' });
  const server = http.createServer((q, r) => { fs.readFile(path.join(HERE, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => server.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${server.address().port}/game.html`;
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] }), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
    await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9131, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(url); await page.waitForFunction(() => window.__game);
    await page.evaluate(firstDone);
    const key = async (k) => { await page.keyboard.down(k); await wait(90); await page.keyboard.up(k); };
    return { errors, page, ...pirate(page, wait, key) };
  };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
  const both = async (f) => [await f(H), await f(J)];
  const same = async (step, name) => { await wait(900); const [a, b] = await both((P) => P.st()); check(name, a.s === step && b.s === step, JSON.stringify([a, b])); };
  await both((P) => P.go('sab-town'));
  await J.use(...AT.cav); await same('witnesses', 'the guest begins it, both have the quest');
  await J.use(...AT.fountain); await H.use(...AT.roof); await J.use(...AT.diner); await same('theatre', 'a witness counts for the crew, whoever hears them');
  await H.use(...AT.cav); await same('reflections', 'back to Cavendish');
  await both((P) => P.go('sab-auction'));
  await J.use(...AT.glass1); await H.use(...AT.glass2); await J.use(...AT.glass3); await same('lock', 'the reflections, by two');
  await J.use(...AT.lock); await same('stage', 'the lock');
  check('no errors', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors]); await browser.close(); server.close(); end(); process.exit(failed ? 1 : 0);
}

(process.argv[2] === 'online' ? online() : solo()).catch((e) => { console.error(e); process.exit(1); });
