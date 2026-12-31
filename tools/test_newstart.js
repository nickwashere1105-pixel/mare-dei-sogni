// node tools/test_newstart.js — the start of the game in a real browser: main menu, New and Continue Journey, the crew lobby, aboard the ship, the first course to Sabaody.
// node tools/test_newstart.js online — the same with a crew in one room. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
// SHOTS=/some/folder keeps the pictures.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
const SHOTS = process.env.SHOTS, ONLINE = process.argv[2] === 'online', wait = (ms) => new Promise((q) => setTimeout(q, ms));
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u === '/' ? 'index.html' : u; fs.readFile(path.join(HERE, f), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, close: () => s.close() })); });
let S, browser;
async function open(seed) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOTS ? 2 : 1 }), page = await ctx.newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message)); await ctx.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort());
  if (ONLINE) await ctx.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9127, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; });
  if (seed) await ctx.addInitScript((s) => { if (!localStorage.getItem('seeded')) { for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); localStorage.setItem('seeded', '1'); } }, seed);
  const ev = (f, a) => page.evaluate(f, a);
  const P = {
    page, ctx, errors, ev,
    go: async (to = 'index.html') => { await page.goto(S.url + to); await wait(900); },
    shot: async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png') }); },
    b: async (name, i = 0) => { await page.locator(`[data-b=${name}]`).nth(i).click(); await wait(350); },
    lobby: () => page.waitForFunction(() => window.__game && window.LOBBY && LOBBY.on, null, { timeout: 90000 }),
    game: () => page.waitForFunction(() => window.__game, null, { timeout: 90000 }),
    // make a pirate with the creator, as a player does
    create: async (name) => {
      await P.b('new'); await ev((n) => { window.__cc.randomize(); window.__cc.state.name = n; window.__cc.state.race = 'human'; }, name); await wait(200);
      await page.keyboard.press('f'); await wait(250); await page.keyboard.press('f'); await wait(250); await page.click('#mr .btn.gold'); await wait(900);
      await page.click('#journey .btn.gold'); await P.lobby(); await wait(500);
    },
    st: () => ev(() => { const g = window.__game, sv = JSON.parse(localStorage.getItem('mds.save.v1') || 'null') || {}; return { lobby: LOBBY.on, place: GAME.place().id, x: Math.round(g.player.x), y: Math.round(g.player.y), dock: CREWSHIP.doc.dock, trip: !!CREWSHIP.doc.trip, ship: CREWSHIP.doc.id, done: [...g.done], level: GAME.level(), coins: g.inv.coins, items: g.inv.items.map((e) => e.id).sort().join(), fruit: g.player.fruit, at: sv.at && sv.at.place, cards: [...document.querySelectorAll('#lobby .card.full')].map((c) => c.querySelector('.nm').textContent + ':' + c.querySelector('.rd').textContent), start: (document.querySelector('[data-b=start]') || { classList: { contains: () => null } }).classList.contains('dis'), note: (document.querySelector('#lobby .note') || {}).textContent || '', mates: g.crewmates.size }; }),
    sail: async () => { await ev(() => SHIPUI.open('chart', 'sail')); await wait(500); await page.locator('[data-a=to][data-v=sab-yard]').click(); await wait(300); },
    confirm: async () => { await page.locator('[data-a=sail]').click(); await wait(300); await page.locator('[data-a=sail]').click(); await wait(700); },
  };
  return P;
}
const noErrors = (name, ...L) => check(name + ': no errors on the page', L.every((P) => !P.errors.length), L.map((P) => P.errors.join(' | ')).join(' || '));

// an old save, as the game wrote it before this change: no date, no look, no "embarked", a level bought, a fruit eaten, things in the bag
const OLD = () => {
  const rec = (name, created) => ({ version: 2, created, name, epithet: '', dream: 'allblue', identity: { gender: 'masc', body: 'average', age: 'adult' }, race: 'human', origin: 'east', background: 'wander', profession: 'cook', style: 'oneblade', look: { skin: 0, hair: 'short', hairColor: 0, eye: 0, face: 'calm', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'vest', clothColor: 0, acc: 'none' }, level: 1, xp: 0, bounty: 0, coin: 100, attributes: { str: 10, dex: 8, end: 9, vit: 10, tec: 9, wil: 8 }, equipment: { weapon: 'katana', body: 'vest', gift: null }, inventory: [] });
  const a = rec('Oldsalt', '2026-12-01T10:00:00.000Z'), b = rec('Second', '2026-12-02T10:00:00.000Z');
  const inv = (coins, extra) => ({ coins, items: [{ uid: 'u1', id: 'katana', qty: 1 }, { uid: 'u2', id: 'shirt', qty: 1 }, { uid: 'u3', id: 'trousers', qty: 1 }, { uid: 'u4', id: 'crimson', qty: 3 }, ...extra], equip: { main: 'u1', body: 'u2', legs: 'u3', q1: 'u4' }, picked: [] });
  const save = (owner, coins, extra, o) => JSON.stringify({ owner, inv: inv(coins, extra), quick: 0, haki: {}, mastery: {}, bounty: 0, blades: 1, done: ['move', 'combo'], places: { seen: ['dawn', 'sab-shore', 'sab-yard'], flags: {} }, ...o });
  return { a, b, seed: { 'mds.player': JSON.stringify(b), 'mds.pirates.v2': JSON.stringify([a, b]), 'mds.save.v1': save(b.created, 50, [], { at: { place: 'sab-yard', door: null }, prog: { bought: { str: 0, dex: 0, end: 0, vit: 0, tec: 0, wil: 0 } } }), ['mds.save.v1:' + a.created]: save(a.created, 4321, [{ uid: 'u9', id: 'medkit', qty: 2 }], { fruit: 'ope', bounty: 12000000, prog: { bought: { str: 3, dex: 0, end: 0, vit: 2, tec: 0, wil: 0 } }, at: { place: 'sab-park', door: null } }) } };
};

async function solo() {
  // ---- a new player ----
  const N = await open(); await N.go(); await N.shot('1-main-menu');
  check('the game opens on the main menu', await N.ev(() => START.on && /New Journey/.test(document.querySelector('#start').textContent) && /Continue Journey/.test(document.querySelector('#start').textContent) && /Settings/.test(document.querySelector('#start').textContent)));
  await N.b('cont'); check('no saves: it says so and offers a New Journey', await N.ev(() => /no saved journey/i.test(document.querySelector('#start').textContent) && !!document.querySelector('#start [data-b=new]')));
  await N.b('back'); await N.b('settings'); await N.game(); await wait(800); await N.shot('settings');
  check('Settings opens the settings of the game', await N.ev(() => window.__game.menu.open === 'settings' && !LOBBY.on));
  await N.ev(() => [...document.querySelectorAll('.mi')].find((b) => b.textContent === 'Back').click()); await wait(1500);
  check('Back from Settings returns to the main menu', await N.ev(() => !!window.START && START.on));
  await N.b('new'); await N.shot('2-character-creation'); await N.page.keyboard.press('Escape'); await wait(500); check('Back from the creator returns to the menu', await N.ev(() => START.on));
  await N.create('Nami Test'); await N.shot('3-lobby-choose');
  let s = await N.st(); check('after creation: the lobby, nothing started yet', s.lobby && s.at === undefined && !s.done.includes('board'), JSON.stringify(s));
  await N.page.reload(); await N.lobby(); check('a page loaded again in the lobby stays in the lobby', (await N.st()).lobby);
  await N.b('solo'); await N.shot('3b-lobby-alone'); s = await N.st(); check('Play Alone: host, ready, can start at once', s.cards.join() === 'Nami Test:Ready' && s.start === false, JSON.stringify(s.cards));
  await N.b('start'); await wait(3000); await N.shot('4-starting-ship');
  s = await N.st(); check('aboard the ship, on the open sea, not on Dawn Island', !s.lobby && s.place === 'ship-deck' && s.dock === 'open-sea' && !s.trip && s.at === 'ship-deck', JSON.stringify(s));
  check('Dawn Island is not on this pirate’s chart, and no lesson is forced', await N.ev(() => !GAME.WORLD.seen.has('dawn') && /Sabaody/.test(document.querySelector('#quest').textContent) && !/island|Sprint/i.test(document.querySelector('#quest').textContent)));
  check('the gangplank is up at sea', await N.ev(() => !PLACES.doorOf('deck-ramp').open));
  const x0 = s.x; await N.page.keyboard.down('a'); await wait(700); await N.page.keyboard.up('a'); check('the pirate can walk', (await N.st()).x < x0 - 20);
  await N.page.reload(); await N.game(); await wait(2500); s = await N.st(); check('reload: still aboard, the start is not played again', !s.lobby && s.place === 'ship-deck' && s.dock === 'open-sea', JSON.stringify(s));
  await N.sail(); await N.shot('5-wheel');
  check('at the wheel: only Sabaody to set a course for', await N.ev(() => [...document.querySelectorAll('[data-a=to]')].map((e) => e.dataset.v).join() === 'sab-yard'));
  check('not sailing before it is confirmed', !(await N.st()).trip);
  await N.confirm(); s = await N.st(); check('confirmed: the voyage has begun', s.trip, JSON.stringify(s));
  await wait(66000); s = await N.st(); check('she arrives at the Shipyard Dock', s.dock === 'sab-yard' && !s.trip, JSON.stringify(s));
  check('the gangplank is down', await N.ev(() => PLACES.doorOf('deck-ramp').open && PLACES.doorOf('deck-ramp').to === 'sab-yard'));
  await N.ev(() => GAME.travel('sab-yard', PLACES.doorOf('deck-ramp').at)); await wait(3500); await N.shot('6-sabaody-dock'); s = await N.st(); check('ashore at Sabaody', s.place === 'sab-yard', s.place);
  await N.page.reload(); await N.game(); await wait(2500); s = await N.st(); check('reload ashore: stays at Sabaody', !s.lobby && s.place === 'sab-yard', JSON.stringify(s));
  noErrors('new journey', N);

  // ---- old saves ----
  const { a, b, seed } = OLD(), C = await open(seed); await C.go(); await C.b('cont'); await C.shot('continue-list');
  const rows = await C.ev(() => [...document.querySelectorAll('#start [data-b=pick]')].map((e) => e.textContent));
  check('Continue lists both saved pirates', rows.length === 2 && rows.some((t) => /Oldsalt.*Level 6.*4,321/s.test(t)) && rows.some((t) => /Second/.test(t)), JSON.stringify(rows));
  const before = await C.ev((k) => [localStorage.getItem('mds.save.v1'), localStorage.getItem(k)], 'mds.save.v1:' + a.created);
  await C.b('pick', rows.findIndex((t) => t.includes('Oldsalt'))); await C.shot('continue-review');
  check('the review shows the pirate as saved', await C.ev(() => { const t = document.querySelector('#start .sheet').textContent; return /Level6/.test(t) && /Devil FruitEaten/.test(t) && /4,321/.test(t); }));
  check('looking changes nothing', JSON.stringify(await C.ev((k) => [localStorage.getItem('mds.save.v1'), localStorage.getItem(k)], 'mds.save.v1:' + a.created)) === JSON.stringify(before));
  await C.b('go'); await C.lobby(); await wait(600); await C.b('solo'); await C.b('start'); await wait(3000);
  let t = await C.st(); check('aboard, with level, Berry, fruit, bag and quests as saved', t.place === 'ship-deck' && t.level === 6 && (t.coins === 4321 || t.coins === 4361) /* the game's own reward for going aboard the first time */ && t.fruit === 'ope' && /medkit/.test(t.items) && t.done.includes('move') && t.done.includes('combo'), JSON.stringify(t));
  check('the ship is not moved to sea for a saved journey', t.dock === 'sab-yard', t.dock);
  check('the other pirate’s save is put aside, unchanged', await C.ev(([k, was]) => { const q = localStorage.getItem('mds.save.v1:' + k); if (!q) return false; const x = JSON.parse(q), y = JSON.parse(was); return JSON.stringify(x.inv) === JSON.stringify(y.inv) && JSON.stringify(x.done) === JSON.stringify(y.done) && x.at.place === y.at.place; }, [b.created, before[0]]));
  check('both pirates are still in the list', await C.ev(() => JSON.parse(localStorage.getItem('mds.pirates.v2')).map((r) => r.name).join() === 'Oldsalt,Second'));
  // a New Journey on the same computer leaves them all as they are
  // the latest save of each pirate: the one in use, or the one put aside under their name
  const latest = () => C.ev(() => { const o = {}; const all = Object.keys(localStorage).filter((k) => k.startsWith('mds.save.v1')).sort((x, y) => y.length - x.length); for (const k of all) { const q = JSON.parse(localStorage.getItem(k)); o[q.owner] = JSON.stringify([q.inv, q.done, q.prog, q.fruit]); } return o; });
  await C.go(); const kept = await latest();
  const shipWas = t.ship; await C.create('Third'); await C.b('solo'); await C.b('start'); await wait(3000); t = await C.st();
  check('a new pirate starts fresh, on the same ship of the crew', t.level === 1 && t.coins < 1000 && !t.fruit && t.ship === shipWas && t.dock === 'open-sea', JSON.stringify(t));
  const now = await latest(); check('the old saves are all still there, as they were', Object.entries(kept).every(([k, v]) => now[k] === v), JSON.stringify([kept, now]));
  check('three pirates to continue with', await C.ev(() => JSON.parse(localStorage.getItem('mds.pirates.v2')).length === 3));
  noErrors('old saves', C);

  // ---- an old save opened straight in the game, as from a bookmark: nothing moves ----
  const D = await open(OLD().seed); await D.go('game.html'); await D.game(); await wait(2000); let d = await D.st(); check('an old save opened directly is where it was', !d.lobby && d.place === 'sab-yard' && d.coins === 50, JSON.stringify(d)); noErrors('direct', D);
}

async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9127, host: '127.0.0.1', path: '/' });
  const H = await open(), J = await open(), K = await open();
  await H.go(); await H.create('Host'); await J.go(); await J.create('Jinny'); await K.go(); await K.create('Kai');
  await H.b('open'); await H.page.waitForSelector('#lobby .code b', { timeout: 30000 }); const code = await H.ev(() => document.querySelector('#lobby .code b').textContent);
  const join = async (P) => { await P.page.fill('#lobcode', code); await P.b('join'); await P.page.waitForFunction(() => document.querySelectorAll('#lobby .card.full').length >= 2, null, { timeout: 30000 }); await wait(700); };
  await join(J); let h = await H.st(), j = await J.st();
  check('both appear in the lobby, the newcomer not ready', h.cards.join() === 'Host:Ready,Jinny:Not ready' && j.cards.join() === 'Host:Ready,Jinny:Not ready', JSON.stringify([h.cards, j.cards]));
  check('the host cannot start yet', h.start === true); await H.b('start'); check('pressing Start does nothing then', (await H.st()).lobby && (await J.st()).lobby);
  check('a guest has no Start button', (await J.st()).start === null);
  await J.b('ready'); await wait(600); h = await H.st(); check('ready is seen at once, and the host can start', h.cards[1] === 'Jinny:Ready' && h.start === false, JSON.stringify(h.cards)); await H.shot('3c-lobby-crew');
  await join(K); await wait(600); h = await H.st(); check('a third one joins: not ready, Start locked again', h.cards.length === 3 && h.start === true, JSON.stringify(h.cards));
  await K.b('leave'); await wait(900); h = await H.st(); check('who leaves is gone from the list, and the check is made again', h.cards.length === 2 && h.start === false && (await J.st()).cards.length === 2, JSON.stringify(h.cards));
  await join(K); await K.page.close(); await H.page.waitForFunction(() => document.querySelectorAll('#lobby .card.full').length === 2, null, { timeout: 20000 }).catch(() => {}); h = await H.st(); check('a lost connection is taken off the list', h.cards.length === 2 && h.start === false, JSON.stringify(h.cards));
  await J.page.reload(); await J.lobby(); await J.page.waitForFunction(() => document.querySelectorAll('#lobby .card.full').length === 2, null, { timeout: 40000 }); await wait(1500); h = await H.st();
  check('a guest who loads the page again is back, not ready', h.cards.join() === 'Host:Ready,Jinny:Not ready' && h.start === true, JSON.stringify(h.cards));
  await H.page.reload(); await H.lobby(); await H.page.waitForFunction(() => document.querySelectorAll('#lobby .card.full').length === 2, null, { timeout: 60000 }).catch(() => {}); await wait(1500);
  h = await H.st(); j = await J.st(); check('the host loads the page again: same room, the crew is back', h.cards.length === 2 && j.cards.length === 2 && (await H.ev(() => document.querySelector('#lobby .code b').textContent)) === code, JSON.stringify([h.cards, j.cards, h.note, j.note]));
  await J.b('ready'); await wait(700); await H.b('start'); await wait(4000);
  h = await H.st(); j = await J.st(); await H.shot('4-starting-ship-crew');
  check('both aboard the same ship', !h.lobby && !j.lobby && h.place === 'ship-deck' && j.place === 'ship-deck' && h.ship === j.ship && h.dock === 'open-sea' && j.dock === 'open-sea', JSON.stringify([h, j]));
  check('not on top of each other', Math.hypot(h.x - j.x, h.y - j.y) > 12, JSON.stringify([h.x, h.y, j.x, j.y]));
  check('each keeps their own save', await J.ev(() => JSON.parse(localStorage.getItem('mds.save.v1')).owner === JSON.parse(localStorage.getItem('mds.player')).created));
  for (const [P, key] of [[H, 'a'], [J, 'w']]) { await P.page.bringToFront(); await P.page.keyboard.down(key); await wait(600); await P.page.keyboard.up(key); } await wait(800);
  const seen = async (A, B) => { const me = await B.st(); return A.ev(([x, y]) => [...window.__game.mates.values()].some((q) => Math.hypot(q.x - x, q.y - y) < 30), [me.x, me.y]); };
  check('each sees the other move', (await seen(H, J)) && (await seen(J, H)));
  await J.sail(); const off = await J.page.locator('[data-a=sail]').isDisabled(), asked = await J.ev(() => CREWSHIP.ask({ t: 'sail', to: 'sab-yard' })); await wait(700); j = await J.st(); h = await H.st(); check('the guest cannot set the course: button off, and the ship says no to asking anyway', off && !asked.ok && !j.trip && !h.trip, JSON.stringify([off, asked, j.trip, h.trip])); await J.ev(() => SHIPUI.close());
  await H.page.bringToFront(); await H.sail(); await H.confirm(); await wait(1500); h = await H.st(); j = await J.st(); check('the host confirms: both are under way', h.trip && j.trip, JSON.stringify([h.trip, j.trip]));
  await wait(66000); h = await H.st(); j = await J.st(); check('both arrive at the Shipyard Dock', h.dock === 'sab-yard' && j.dock === 'sab-yard' && !h.trip && !j.trip, JSON.stringify([h.dock, j.dock]));
  for (const P of [H, J]) { await P.page.bringToFront(); await P.ev(() => GAME.travel('sab-yard', PLACES.doorOf('deck-ramp').at)); await wait(3500); }
  h = await H.st(); j = await J.st(); check('both can walk ashore', h.place === 'sab-yard' && j.place === 'sab-yard' && h.mates === 1 && j.mates === 1, JSON.stringify([h.place, j.place]));
  // somebody who comes late, when the crew is already sailing, is not held in a lobby
  const L = await open(); await L.go(); await L.create('Late'); await L.page.fill('#lobcode', code); await L.b('join'); await L.page.waitForFunction(() => !LOBBY.on, null, { timeout: 30000 }).catch(() => {}); await wait(3000); const l = await L.st(); check('a late comer goes straight to the host', !l.lobby && l.mates === 2 && l.place === 'sab-yard', JSON.stringify(l));
  // the host closes the room from the lobby
  const M = await open(), O = await open(); await M.go(); await M.create('Mira'); await O.go(); await O.create('Otto'); await M.b('open'); await M.page.waitForSelector('#lobby .code b', { timeout: 30000 }); const c2 = await M.ev(() => document.querySelector('#lobby .code b').textContent);
  await O.page.fill('#lobcode', c2); await O.b('join'); await O.page.waitForFunction(() => document.querySelectorAll('#lobby .card.full').length === 2, null, { timeout: 30000 }); await M.b('leave'); await wait(2500);
  const o = await O.st(), m = await M.st(); check('the host leaves: the guest is told and can choose again', o.lobby && m.lobby && o.cards.length === 0 && /host/i.test(o.note), JSON.stringify([o, m]));
  await O.b('solo'); await O.b('start'); await wait(2500); check('and can then start alone', (await O.st()).place === 'ship-deck');
  noErrors('crew', H, J, L, M, O);
}

(async () => {
  S = await serve(); browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  try { await (ONLINE ? online() : solo()); } catch (e) { failed++; console.log('FAIL the test stopped: ' + e.stack); }
  console.log(`${passed} passed, ${failed} failed`); await browser.close(); S.close(); process.exit(failed ? 1 : 0);
})();
