// node tools/test_quest2.js         — the second quest from start to end, by one pirate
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
      for (let i = 0; i < 30 && await ev(() => STORYUI.isOpen); i++) { await key('KeyE'); await run(300); } // whatever is still being said
      await ev(([x, y]) => { GAME.DEV.clear(); GAME.DEV.put(window.__game.player, x * 16 + 8, y * 16 + 8); }, [x, y]); await run(500); await key('KeyE'); await run(400);
      for (let i = 0; i < 60; i++) { if (!(await ev(() => STORYUI.isOpen))) break; await key('KeyE'); await run(300); }
    },
  };
  return P;
}
const AT = { cav: [72.5, 55.8], fountain: [79, 56.4], roof: [48.6, 88], diner: [117.2, 94.8], glass1: [85.5, 75.6], glass2: [103, 75.1], glass3: [109.5, 69.1], lock: [96.5, 73.4], schedule: [7, 7.8], propmirror: [11.5, 9.4], recording: [29, 9], mirror: [33.5, 7.8] };
// the three plates of the trapdoor: one alone, a wait, two close together
async function plates(P, wait, rhythm) {
  const at = (x, y) => P.ev(([x, y]) => { GAME.DEV.put(window.__game.player, x * 16 + 8, y * 16 + 8); }, [x, y]);
  if (rhythm) { await at(17, 9); await wait(300); await at(17, 11); await wait(1400); await at(19.5, 9); await wait(300); await at(22, 9); await wait(300); } else { await at(19.5, 9); await wait(300); }
  await at(19.5, 12); await wait(300);
}
// in through the theatre's door and whatever is said on coming in
const inside = async (P, wait, key) => { await P.use(...AT.lock); await wait(3500); for (let i = 0; i < 30 && await P.ev(() => STORYUI.isOpen); i++) { await key('KeyE'); await wait(300); } };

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
  const key = async (k) => T.key(k, 60);
  await inside(A, run, key); check('into the theatre', (await A.ev(() => GAME.place().id)) === 'q2-theatre');
  for (const id of ['schedule', 'propmirror', 'recording']) await A.use(...AT[id]); check('the stage searched', (await A.st()).s === 'backstage', JSON.stringify(await A.st()));
  await A.use(...AT.mirror); check('behind the mirror', (await A.st()).s === 'plates');
  await plates(A, run, false); check('a wrong plate breaks nothing', (await A.st()).s === 'plates' && (await A.ev(() => QUEST2.state.miss)) === 1);
  await plates(A, run, true); check('the knock rhythm opens the trapdoor', (await A.st()).s === 'descend', JSON.stringify(await A.st()));
  check('the journal keeps the witnesses', (await A.ev(() => QUEST2.journal())).includes('Restaurant Worker'));
  await page.reload(); await page.waitForFunction(() => window.__game); await run(1500); check('after reloading it is where it was', (await A.ev(() => QUEST2CORE.at(QUEST2.state))) === 'descend');
  await beneath(A, run, key, T.errors);
  check('no errors', !T.errors.length, T.errors); await T.close(); end();
}

// from the open trapdoor to the end
const place = (P) => P.ev(() => GAME.place().id), put = (P, x, y) => P.ev(([x, y]) => { GAME.DEV.put(window.__game.player, x * 16 + 8, y * 16 + 8); window.__game.player.hp = window.__game.player.maxHp; }, [x, y]);
const talkOut = async (P, wait, key) => { for (let i = 0; i < 60 && await P.ev(() => STORYUI.isOpen); i++) { await key('KeyE'); await wait(300); } };
const foes = (P) => P.ev(() => window.__game.enemies.filter((e) => e.alive).map((e) => e.kind));
const fell = (P) => P.ev(() => { for (const e of window.__game.enemies) if (e.alive && !e.def.figure) { e.hp = 0; e.alive = false; e.state = 'dead'; e.deadT = 0; } });
async function beneath(A, run, key, errors) {
  await A.go('q2-theatre'); await run(500); await A.use(19.5, 9.2); await run(1500); check('down the trapdoor', (await place(A)) === 'q2-house', await place(A));
  await run(500); await talkOut(A, run, key); check('below, the operators are next', (await A.st()).s === 'operators', JSON.stringify(await A.st()));
  await put(A, 20, 11.5); await run(1500); check('three masked operators', (await foes(A)).sort().join() === 'q2_far,q2_near,q2_near', await foes(A));
  await talkOut(A, run, key); await fell(A); await run(3500); await talkOut(A, run, key); check('beaten: the gallery is next', (await A.st()).s === 'gallery', JSON.stringify(await A.st()));
  await A.use(25, 14); check('the slate is read', await A.ev(() => !!QUEST2.state.flags.SLATE));
  await put(A, 41, 13); await run(800); await talkOut(A, run, key); // what Cavendish says on coming into the gallery
  await A.use(42.5, 9.2); await A.use(46, 9.2); check('a half-turned gallery stays shut', (await A.st()).s === 'gallery');
  for (const x of [46, 46, 49.5, 49.5]) await A.use(x, 9.2); check('the three mirrors open the passage', (await A.st()).s === 'weights', JSON.stringify([await A.st(), await A.ev(() => QUEST2.state.turns)]));
  await put(A, 41, 26); await run(800); await talkOut(A, run, key); await A.use(43, 23.2); check('a weight out of order goes back', (await A.st()).k === 0 && (await A.ev(() => QUEST2.state.miss)) === 1);
  for (const x of [39, 43, 47, 51]) await A.use(x, 23.2); check('the counterweights', (await A.st()).s === 'rootstage', JSON.stringify(await A.st()));
  await A.use(51.5, 27.4); await run(1500); check('down the stairs', (await place(A)) === 'q2-root', await place(A));
  await run(500); await talkOut(A, run, key); check('in the Rootstage, the bell is next', (await A.st()).s === 'bell', JSON.stringify(await A.st()));
  await put(A, 40, 11); await run(1000); check('somebody holds the Root Bridge', (await foes(A)).length === 3, await foes(A)); await fell(A); await run(2500); check('the bridge stays clear', await A.ev(() => !!QUEST2.state.flags.BEAM_WARNED));
  await put(A, 46, 22); await run(800); await talkOut(A, run, key); await put(A, 12, 33); await run(1000); check('the Masked Swordmaster waits', (await foes(A)).join() === 'q2_sword', await foes(A)); await fell(A); await run(2500); check('beaten, once', await A.ev(() => !!QUEST2.state.flags.SWORDMASTER));
  await A.use(33.5, 32); check('the lever opens the way back', await A.ev(() => !!QUEST2.state.flags.SHORTCUT_GATE));
  for (const x of [27, 35, 45]) await A.use(x, 33.2); await run(1000); await talkOut(A, run, key); check('the Bell Chamber wakes', (await A.st()).s === 'rehearsal', JSON.stringify(await A.st()));
  await A.use(37, 39.4); await run(1500); check('into the rehearsal room', (await place(A)) === 'q2-floor', await place(A));
  await talkOut(A, run, key); await A.use(17, 9.4); await run(500); await talkOut(A, run, key); check('the recording', (await A.st()).s === 'hakuba', JSON.stringify(await A.st()));
  await run(9000); const hk = await A.ev(() => ({ on: HAKUBA.running, cine: !!HAKUBA.S.cine, boss: window.__game.enemies.filter((e) => e.kind === 'q2_hakuba' && e.alive).length })); check('Hakuba stands up and the fight is on', hk.on && !hk.cine && hk.boss === 1, JSON.stringify(hk));
  // every move of his is run once, with a pirate who cannot fall
  const seen = []; for (const m of ['first', 'crossing', 'silent', 'threefold', 'curtain', 'reflected', 'desperate']) {
    await A.ev((m) => { const p = window.__game.player, e = HAKUBA.boss(); p.hp = p.maxHp; p.state = 'move'; e.state = 'chase'; e.b.cast = null; HAKUBA.cast(e, m); }, m); let hits = 0;
    for (let i = 0; i < 40; i++) { await run(200); const q = await A.ev(() => { const p = window.__game.player, e = HAKUBA.boss(), B = GAME.place().arena.box; const n = HAKUBA.S.strikes.length; p.hp = p.maxHp; return { n, busy: !!e.b.cast, out: e.x < B.x0 || e.x > B.x1 || e.y < B.y0 || e.y > B.y1 }; }); hits += q.n; if (q.out) errors.push('Hakuba left the floor in ' + m); if (!q.busy) break; }
    seen.push([m, hits > 0, !(await A.ev(() => !!HAKUBA.boss().b.cast))]); }
  check('all seven moves warn, strike and end', seen.every((v) => v[1] && v[2]), JSON.stringify(seen));
  await A.ev(() => { const e = HAKUBA.boss(); e.b.cast = null; e.state = 'chase'; e.hp = 0; }); await run(9000); await talkOut(A, run, key); await run(1500); await talkOut(A, run, key);
  check('he drops to one knee and the fight is over', (await A.st()).s === 'plate', JSON.stringify([await A.st(), await A.ev(() => ({ b: HAKUBA.beaten, s: ENCOUNTER.state }))]));
  check('no Hakuba left standing', (await foes(A)).length === 0, await foes(A));
  const money = () => A.ev(() => GAME.inv.coins);
  await A.use(17, 15.2); await run(500); check('the measurement plate is his to keep', (await A.st()).s === 'farewell' && await A.ev(() => GAME.inv.items.some((x) => x.id === 'q2_plate')), JSON.stringify(await A.st()));
  const before = await money(); await A.use(20, 13.2); await run(500); await talkOut(A, run, key); check('Cavendish takes his leave: the quest is done', (await A.st()).s === 'done', JSON.stringify(await A.st()));
  check('2500 Berry, once', (await money()) - before === 2500, (await money()) - before);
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
    return { errors, page, key, ...pirate(page, wait, key) };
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
  await inside(J, wait, J.key); await inside(H, wait, H.key);
  await J.use(...AT.schedule); await H.use(...AT.propmirror); await J.use(...AT.recording); await same('backstage', 'the stage, searched by two');
  await H.use(...AT.mirror); await same('plates', 'behind the mirror');
  await plates(J, wait, true); await same('descend', 'the guest works the plates, the trapdoor opens for both');
  // ---- beneath, together ----
  const down = async (P) => { await talkOut(P, wait, P.key); await P.use(19.5, 9.2); await wait(2500); await talkOut(P, wait, P.key); };
  await down(J); await down(H); await same('operators', 'both below');
  const keeper = async (P) => P.ev(() => window.__game.enemies.filter((e) => e.alive).length);
  await put(J, 20, 11.5); await put(H, 20, 12); await wait(2500); check('both see three operators', (await keeper(H)) === 3 && (await keeper(J)) === 3, JSON.stringify([await keeper(H), await keeper(J)]));
  const slay = async () => { await both((P) => fell(P)); };
  await talkOut(H, wait, H.key); await talkOut(J, wait, J.key); await slay(); await wait(4000); await same('gallery', 'the operators, for both');
  for (const P of [J, H]) { await put(P, 41, 13); await wait(1200); await talkOut(P, wait, P.key); }
  await J.use(42.5, 9.2); await H.use(46, 9.2); await J.use(46, 9.2); await H.use(46, 9.2); await J.use(49.5, 9.2); await H.use(49.5, 9.2); await same('weights', 'the mirrors, turned by two');
  for (const P of [J, H]) { await put(P, 41, 26); await wait(1200); await talkOut(P, wait, P.key); }
  await J.use(39, 23.2); await H.use(43, 23.2); await J.use(47, 23.2); await H.use(51, 23.2); await same('rootstage', 'the counterweights, by two');
  for (const P of [J, H]) { await P.use(51.5, 27.4); await wait(2500); await talkOut(P, wait, P.key); } await same('bell', 'both in the Rootstage');
  await J.use(27, 33.2); await H.use(35, 33.2); await J.use(45, 33.2); await wait(1500); await talkOut(H, wait, H.key); await talkOut(J, wait, J.key); await same('rehearsal', 'the bell, by two');
  for (const P of [J, H]) { await P.use(37, 39.4); await wait(2500); await talkOut(P, wait, P.key); }
  await J.use(17, 9.4); await wait(800); await talkOut(J, wait, J.key); await same('hakuba', 'the recording, by the guest');
  await wait(10000);
  const fight = (P) => P.ev(() => ({ on: HAKUBA.running, n: window.__game.enemies.filter((e) => e.kind === 'q2_hakuba' && e.alive).length, state: ENCOUNTER.state }));
  const f = await both(fight); check('both are in the fight with one Hakuba', f.every((v) => v.on && v.n === 1), JSON.stringify(f));
  const moves = await both((P) => P.ev(() => window.__game.enemies.find((e) => e.kind === 'q2_hakuba').hp));
  await J.ev(() => { window.__seen = 0; setInterval(() => { window.__seen = Math.max(window.__seen, HAKUBA.S.strikes.length); }, 50); }); // his mind runs on one of the two machines: whichever of them that is, the other has to be shown the same
  await H.ev(() => { window.__seen = 0; setInterval(() => { window.__seen = Math.max(window.__seen, HAKUBA.S.strikes.length); }, 50); }); await both((P) => P.ev(() => { window.__game.player.hp = window.__game.player.maxHp; })); await wait(9000);
  const shown = await both((P) => P.ev(() => window.__seen)); check('both are shown his strikes', shown.every((n) => n > 0), JSON.stringify(shown));
  await both((P) => P.ev(() => { const p = window.__game.player; p.hp = p.maxHp; const e = HAKUBA.boss(); if (e.b && e.b.cast && !e.b.cast.scene) { e.b.cast = null; } e.state = 'chase'; e.hp = 0; })); await wait(9000); for (const P of [H, J, H, J]) { await talkOut(P, wait, P.key); await wait(600); }
  await same('plate', 'he is down for both');
  const gone = await both(fight); check('and nobody is left standing', gone.every((v) => v.n === 0), JSON.stringify(gone));
  await J.use(17, 15.2); await wait(800); await talkOut(J, wait, J.key); await same('farewell', 'the plate');
  const money = (P) => P.ev(() => GAME.inv.coins), before = await both(money); await H.use(20, 13.2); await wait(1500); await talkOut(H, wait, H.key); await wait(1500);
  await same('done', 'the quest ends for both');
  const after = await both(money); check('each is paid 2500 once', after.every((v, i) => v - before[i] === 2500), JSON.stringify([before, after]));
  check('no errors', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors]); await browser.close(); server.close(); end(); process.exit(failed ? 1 : 0);
}

(process.argv[2] === 'online' ? online() : solo()).catch((e) => { console.error(e); process.exit(1); });
