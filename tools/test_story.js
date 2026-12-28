// node tools/test_story.js — Act I of the story played in a headless browser: every objective walked up to and used with the keys, the save read back, the journal, Kizaru.
// node tools/test_story.js shots /some/folder — also writes a picture of every meeting. node tools/test_story.js online — two browsers in one room (PEER_DIR = a folder whose node_modules has `peer`)
'use strict';
const fs = require('fs'), path = require('path');
const { start } = require('./test_ope.js'), { chromium } = require('playwright');
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const SHOTS = process.argv[2] === 'shots' ? process.argv[3] : null;

async function main() {
  const T = await start(), { page, run, key } = T, ev = (f, a) => page.evaluate(f, a);
  const st = () => ev(() => { const S = STORY.state, G = window.__game; return { q: S.q, s: S.s, on: S.on, got: S.got, done: Object.keys(S.done), flags: Object.keys(S.flags), ch: S.ch, place: window.GAME.place().id, talking: !!(window.STORYUI.isOpen), cine: !!STORY.cine, x: G.player.x, y: G.player.y }; });
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const go = async (id, door) => { await ev(([i, d]) => window.GAME.travel(i, d), [id, door || null]); for (let i = 0; i < 80 && (await st()).place !== id; i++) await run(100); await run(600); };
  // stand next to a person or a thing of the story, as somebody who walked there, and press Interact
  const meet = async (id, name) => {
    const at = await ev((i) => { const pr = STORY.built.find((q) => q.story.id === i); if (!pr) return null; const P = window.GAME.place(), p = window.__game.player; for (const [dx, dy] of [[0, 22], [0, 18], [-22, 0], [22, 0], [0, -20], [0, 26], [-16, 16], [16, 16]]) { const c = PLACES.settle(P, pr.x + dx, pr.y + dy, 6); if (c && Math.hypot(c.x - pr.x, c.y - pr.y) < 29) { window.GAME.DEV.put(p, c.x, c.y); p.state = 'move'; return { label: pr.label }; } } return { far: true }; }, id);
    if (!at || at.far) { check(`${name || id} can be reached`, false, JSON.stringify(at)); return false; }
    await run(900); const label = await ev(() => document.querySelector('#interact').textContent); await key('KeyE'); await run(300);
    if (!label.includes(at.label)) check(`${name || id}: the words on screen are “${at.label}”`, false, label);
    return true;
  };
  // read to the end. pick = which answer to choose at a question
  const read = async (pick = 0, shotName) => { let n = 0, asked = 0; while ((await st()).talking && n++ < 80) { if (n === 1 && shotName) await shot(shotName); const q = await ev(() => !!document.querySelector('#talk .opt')); if (q) { asked++; if (shotName && asked === 1) await shot(shotName + '-choice'); await run(300); for (let i = 0; i < pick; i++) await key('ArrowDown', 40); await key('Enter', 40); } else await key('KeyE', 40); await run(220); } return { n, asked }; };
  const talk = async (id, pick, shotName) => { if (!(await meet(id))) return { n: 0 }; const open = (await st()).talking; if (!open) check(`${id}: the talk opens`, false); return read(pick, shotName); };
  const at = async (q, s, name) => { await run(1300); const v = await st(); check(`${name}: ${q}.${s + 1}`, v.q === q && v.s === s, JSON.stringify([v.q, v.s, v.got, v.place])); return v; };

  // wait until a scene has played, taking a picture now and then
  const watch = async (name, step = 2000) => { for (let i = 0; i < 6 && !(await st()).cine; i++) await run(300); const seen = (await st()).cine; check(`${name}: the scene plays`, seen); for (let i = 0; i < 40 && (await st()).cine; i++) { await run(step); if ((await st()).cine) await shot(name + '-' + i); } await run(700); };
  const stand = async (x, y) => { await ev(([tx, ty]) => { const p = window.__game.player; window.GAME.DEV.clear(); const c = PLACES.settle(window.GAME.place(), tx * 16 + 8, ty * 16 + 8, 6); window.GAME.DEV.put(p, c.x, c.y); p.state = 'move'; }, [x, y]); await run(600); };
  const walk = async (k, ms) => { await page.keyboard.down(k); await run(ms); await page.keyboard.up(k); await run(300); };

  await ev(() => { window.GAME.DEV.clear(); });
  check('the pirate has no face, the three he drew have theirs', await ev(() => STORY.picture('you') === null && ['pappag', 'shakky', 'rayleigh'].every((id) => (STORY.picture(id).src || '').endsWith('art/story/' + id + '.png'))));
  check('before the landing the journal is silent', !(await st()).on && !(await ev(() => STORY.journal())));
  await go('sab-shore', 'shore-ship'); let v = await st();
  check('landing starts the story and the arrival scene', v.on === 1 && v.cine, JSON.stringify(v));
  const x0 = v.x; await walk('KeyA', 1500); check('the pirate stands still while the scene plays', (await st()).x === x0);
  await watch('arrival', 3400); v = await at('M01', 1, 'the scene ends on the landing');
  check('every place of the story can be stood on', await ev(() => { const bad = [], D = STORY_DATA; const spots = [...Object.entries(D.CAST).flatMap(([k, c]) => c.spots.map((s) => [k, s])), ...Object.entries(D.THINGS)]; for (const [id, s] of spots) { if (!PLACES.has(s.place)) continue; const P = PLACES.get(s.place); if (!PLACES.built(s.place)) continue; if (!PLACES.settle(P, s.x * 16 + 8, s.y * 16 + 30, 6)) bad.push(id); } return !bad.length; }));
  check('the quest box shows the quest and one objective', await ev(() => { const q = document.querySelector('#quest'); return q.textContent.includes('A Place Between Two Worlds') && q.querySelectorAll(':scope > div').length === 1; }), await ev(() => document.querySelector('#quest').textContent));
  check('nothing of the next quests in the journal', await ev(() => { const h = STORY.journal(); return !STORY_DATA.QUESTS.slice(1).some((q) => h.includes(q.title)) && !h.includes('Rayleigh'); }));
  await shot('landing'); await talk('bubbles'); await talk('carrier'); await talk('ships');
  await stand(75, 52); await at('M01', 3, 'on the platform, regrouped'); await shot('platform');
  await go('sab-tourist'); await at('M01', 4, 'into the shopping district'); await watch('commerce');
  await at('M02', 0, 'The Deep Road begins'); await shot('tourist');
  let r = await talk('pappag', 1, 'pappag'); check('Pappag: first meeting with two questions', r.asked === 2 && r.n > 8, JSON.stringify(r)); v = await st(); check('PAPPAG_FIRST_MET', v.flags.includes('PAPPAG_FIRST_MET'));
  await go('sab-shore', 'shore-tourist'); await talk('hull', 0, 'inspect-ship'); await at('M02', 1, 'the ship is inspected');
  await go('sab-yard'); await at('M02', 2, 'at the Shipyard'); await watch('yardview');
  await at('M02', 3, 'the yard seen'); await stand(73, 41); await shot('demo'); await stand(68, 38); await run(1500); await shot('demo-2');
  r = await talk('wright', 0, 'worker'); await at('M03', 0, 'the worker has explained coating'); v = await st(); check('coating flags', v.flags.includes('COATING_REQUIRED') && v.flags.includes('COATING_LOCATION_DISCOVERED'));
  await talk('watch1', 0, 'marine'); await at('M03', 0, 'the Marine alone moves nothing');
  await talk('dockhand', 0, 'dockhand'); await watch('patrol'); await at('M03', 2, 'the patrol seen');
  await talk('dockhand', 0, 'dockhand-2'); await at('M04', 0, 'told of the shops');
  await go('sab-tourist'); await at('M04', 1, 'back in town'); await talk('pappag', 0, 'pappag-clue'); await at('M04', 2, 'Shakky is named');
  await go('sab-grove13'); await run(1500);
  check('grove 13: the bar’s door is there and open now', await ev(() => window.GAME.props().some((p) => p.kind === 'door' && p.door.id === 'shakky-in') && window.GAME.flags().includes('story.bar')));
  await ev(() => { const d = window.GAME.props().find((p) => p.kind === 'door' && p.door.id === 'shakky-in'), p = window.__game.player; window.GAME.DEV.put(p, d.x, d.y + 14); }); await run(800); await shot('bar-door'); await key('KeyE'); for (let i = 0; i < 40 && (await st()).place !== 'shakky'; i++) await run(100);
  await at('M05', 0, 'inside the bar by its own door'); await watch('barintro'); await at('M05', 1, 'the bar is seen'); await shot('bar');
  r = await talk('shakky', 0, 'shakky'); check('Shakky asks three times', r.asked === 3, JSON.stringify(r)); await at('M06', 0, 'she has given the lead');
  await talk('shakky', 0, 'shakky-drink'); v = await st(); await talk('shakky', 0, 'shakky-return');
  await go('sab-yard'); await stand(58, 40); await shot('stop');
  await meet('stopYard'); await read(1, 'ride-choice'); await run(1500); await shot('ride'); await watch('ride'); v = await st(); check('the bubble takes me to the park', v.place === 'sab-park' && v.flags.includes('BUBBLE_TRANSPORT_DISCOVERED'), v.place);
  check('no arrow gives Rayleigh away', await ev(() => STORY.goals().length === 0));
  await talk('visitor', 0, 'visitor'); await stand(99, 54); await watch('found', 1200); await shot('bench'); await run(3000); await shot('bench-drink');
  r = await talk('rayleigh', 2, 'rayleigh'); v = await at('M06', 1, 'Rayleigh met'); check('RAYLEIGH_DISCOVERED', v.flags.includes('RAYLEIGH_DISCOVERED'));
  await shot('rise-0'); await run(500); await shot('rise-1'); await run(1200); await walk('KeyS', 1200); await walk('KeyA', 900); await shot('following');
  check('Rayleigh walks behind', await ev(() => { const pr = window.GAME.props().find((q) => q.story && q.story.id === 'rayleigh'), p = window.__game.player; return !!pr && Math.hypot(pr.x - p.x, pr.y - p.y) < 90; }));
  await go('sab-yard'); await run(800); await stand(36, 108); await walk('KeyA', 500); await at('M06', 2, 'at the berth with him');
  for (let i = 0; i < 6 && !(await st()).talking; i++) await run(500); check('the inspection starts by itself', (await st()).talking); await shot('hull-scene-0'); for (let i = 0; i < 6; i++) { await run(300); await key('KeyE', 40); } await run(300); await shot('hull-scene-5'); await read(0, 'hull-end'); await at('M07', 0, 'the ship has been looked over');
  await talk('rayleigh', 0, 'rayleigh-berth'); await at('M07', 1, 'a place is found');
  await meet('prepare'); await read(); await watch('relocate'); await at('M07', 3, 'the ship is moved');
  for (let i = 0; i < 6 && !(await st()).talking; i++) await run(500); check('the work begins by itself', (await st()).talking); await shot('coating-0'); for (let i = 0; i < 4; i++) { await run(300); await key('KeyE', 40); } await run(400); await shot('coating-4'); await read(0, 'coating-end'); await at('M07', 4, 'the coating has begun'); v = await st(); check('SHIP_COATING_STARTED, not complete', v.flags.includes('SHIP_COATING_STARTED') && !v.flags.includes('SHIP_COATING_COMPLETE'));
  await talk('rayleigh', 0, 'rayleigh-last'); await meet('leave'); await read(); await watch('ending', 2500);
  await run(1500); v = await st(); check('Act I is complete', v.q === 'M08' && v.done.length === 7 && v.flags.includes('ACT1_COMPLETED'), JSON.stringify([v.q, v.s, v.done]));
  check('the answers are kept', v.ch.pappag_hello === 1 && v.ch.ray_who === 2 && v.ch.ray_wait === 0, JSON.stringify(v.ch));
  check('the journal lists seven quests done', await ev(() => (STORY.journal().match(/◆/g) || []).length === 7 && STORY.journal().includes('next part')));
  await key('KeyJ'); await run(400); await shot('journal'); await key('Escape'); await run(400);
  // the side stories: Pappag's Eye and the drink
  await go('sab-tourist'); await talk('pappag', 0, 'pappag-eye'); v = await st(); check('Pappag’s Eye taken', v.flags.includes('PAPPAG_QUEST_STARTED'));
  await talk('pappag', 0, 'pappag-again'); await ev(() => window.__story_wear && 0); await ev(() => { const k = Object.keys(localStorage).find((q) => q.endsWith(':eye')); localStorage.setItem(k, 'something else'); }); await talk('pappag', 0, 'pappag-done'); v = await st(); check('a changed look finishes it', v.flags.includes('PAPPAG_QUEST_COMPLETED'));
  check('the save holds it', await ev(() => { const k = Object.keys(localStorage).find((q) => q.startsWith('mds.story.v1:') && !q.endsWith(':eye')); const S = JSON.parse(localStorage.getItem(k)); return S.q === 'M08' && S.flags.RAYLEIGH_DISCOVERED === 1; }));
  await page.reload(); for (let i = 0; !(await ev(() => !!window.__game)); i++) { if (i > 300) break; await run(100); await new Promise((q) => setTimeout(q, 50)); } await run(1500);
  v = await st(); check('after loading the page again the story is where it was', v.q === 'M08' && v.on === 1, JSON.stringify(v));
  check('Kizaru is not held back while the story has no M25', await ev(() => !STORY.holdsAdmiral()));
  check('no errors in the page', !T.errors.length, T.errors.slice(0, 4).join(' | '));
  await T.close();
}

async function online() {
  let PeerServer; try { ({ PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] }))); } catch (e) { console.log('skipped: the package `peer` is not here (PEER_DIR)'); return; }
  PeerServer({ port: 9137, host: '127.0.0.1', path: '/' });
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] }), S = await serve(), wait = (ms) => new Promise((q) => setTimeout(q, ms));
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 640, height: 360 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9137, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game && window.STORY); return { page, errors, ev: (f, a) => page.evaluate(f, a) }; };
  const until = async (P, f, a, ms = 40000) => { try { await P.page.waitForFunction(f, a, { timeout: ms, polling: 200 }); return true; } catch (e) { return false; } };
  const at = (P, q, s) => until(P, ([q, s]) => STORY.state.q === q && STORY.state.s === s, [q, s]);
  const all = async (crew, name, q, s) => { const got = []; for (const P of crew) got.push(await at(P, q, s)); const now = []; for (const P of crew) now.push(await P.ev(() => STORY.state.q + '.' + STORY.state.s)); check(`${name}: everybody is at ${q}.${s + 1}`, got.every(Boolean), now.join(' ')); };
  const key = async (P, k) => { await P.page.keyboard.down(k); await wait(90); await P.page.keyboard.up(k); };
  const H = await open(); await H.ev(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.ev(() => document.querySelector('.roomcode').textContent); await key(H, 'Escape');
  const join = async () => { const J = await open(); await J.ev((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size > 0, null, { timeout: 40000 }); await J.ev(() => window.__game.openMenu && document.querySelector('#menu.on') && null); await key(J, 'Escape'); return J; };
  const A = await join(), B = await join(), C = await join(), crew = [H, A, B, C];
  check('four pirates in one room', await until(H, () => window.__game.mates.size === 3));
  // the host sails to Sabaody: everybody comes, and everybody sees the arrival
  await H.ev(() => window.GAME.travel('sab-shore', 'shore-ship'));
  const cines = []; for (const P of crew) cines.push(await until(P, () => !!STORY.cine && window.GAME.place().id === 'sab-shore'));
  check('all four are brought to the landing and see the arrival', cines.every(Boolean), JSON.stringify(cines));
  await wait(1500); for (const P of [A, B, C, H]) { let n = 0; while (n++ < 20 && (await P.ev(() => !!STORY.cine))) { await key(P, 'Enter'); await wait(400); } console.log('    skipped after', n - 1, 'presses:', JSON.stringify(await P.ev(() => [!!STORY.cine, STORY.cine && STORY.cine.t, !!document.querySelector('#menu.on')]))); }
  await all(crew, 'the arrival is over', 'M01', 1);
  // one of the friends looks at something: it counts for all
  const meet = async (P, id) => { const ok = await P.ev((i) => { const pr = STORY.built.find((q) => q.story.id === i); if (!pr) return false; const p = window.__game.player; for (const [dx, dy] of [[0, 22], [0, 18], [-22, 0], [22, 0], [0, -20], [0, 26], [-16, 16], [16, 16]]) { const c = PLACES.settle(window.GAME.place(), pr.x + dx, pr.y + dy, 6); if (c && Math.hypot(c.x - pr.x, c.y - pr.y) < 29) { window.GAME.DEV.put(p, c.x, c.y); p.state = 'move'; return true; } } return false; }, id); if (!ok) return false; await wait(900); await key(P, 'KeyE'); await wait(500); return true; };
  const read = async (P, pick = 0) => { for (let n = 0; n < 80 && (await P.ev(() => STORYUI.isOpen)); n++) { if (await P.ev(() => !!document.querySelector('#talk .opt'))) { await wait(350); for (let i = 0; i < pick; i++) await key(P, 'ArrowDown'); await key(P, 'Enter'); } else await key(P, 'KeyE'); await wait(260); } };
  const talk = async (P, id, pick) => { check(`talking to ${id}`, await meet(P, id)); await read(P, pick); };
  const go = async (P, id, door) => { await P.ev(([i, d]) => window.GAME.travel(i, d), [id, door || null]); await until(P, (i) => window.GAME.place().id === i, id); await wait(900); };
  await talk(A, 'bubbles'); const seenIt = [await until(H, () => STORY.state.got.bubbles === 1), await until(B, () => STORY.state.got.bubbles === 1)]; check('a friend’s look is counted for the whole crew', seenIt.every(Boolean), JSON.stringify(seenIt));
  for (const P of crew) await P.ev(() => { const p = window.__game.player, c = PLACES.settle(window.GAME.place(), 75 * 16 + 8, 52 * 16 + 8, 6); window.GAME.DEV.put(p, c.x + Math.random() * 20 - 10, c.y); p.state = 'move'; });
  await all(crew, 'all four stand on the platform', 'M01', 3);
  await go(B, 'sab-tourist'); await all(crew, 'one friend finds the shopping district', 'M01', 4);
  for (let n = 0; n < 20 && (await B.ev(() => !!STORY.cine)); n++) { await key(B, 'Enter'); await wait(400); }
  await all(crew, 'the friend’s look at the district counts for all', 'M02', 0);
  await talk(C, 'hull'); await all(crew, 'a friend inspects the ship', 'M02', 1);
  await go(H, 'sab-tourist'); await go(A, 'sab-tourist');
  await B.ev(() => { window.__subs = []; new MutationObserver(() => window.__subs.push(document.querySelector('#sub').textContent)).observe(document.querySelector('#sub'), { childList: true, subtree: true }); });
  await talk(A, 'pappag', 2); check('a friend’s answer is kept by the host', await until(H, () => STORY.state.ch.pappag_hello === 2));
  check('a friend in the same place reads along', await B.ev(() => window.__subs.some((t) => t.includes('Pappag'))), await B.ev(() => JSON.stringify(window.__subs.slice(0, 3))));
  // somebody leaves and comes back: the story is handed to them
  await C.page.reload(); await C.page.waitForFunction(() => window.__game); let back = await until(C, () => window.__game.mates.size === 3, null, 30000);
  if (!back) { console.log('    the page did not get back by itself: ' + JSON.stringify(await C.ev(() => [!!document.querySelector('#menu.on'), document.querySelector('#mbody') && document.querySelector('#mbody').textContent.slice(0, 160)]))); await C.ev((c) => { window.__game.openMenu('online'); const i = document.querySelector('#roomin'); if (i) { i.value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); } }, code); back = await until(C, () => window.__game.mates.size === 3, null, 40000); await key(C, 'Escape'); }
  check('a friend who loads the page again is told the story', back && await at(C, 'M02', 1), JSON.stringify([back, await C.ev(() => [STORY.state.q, STORY.state.s, location.search, window.__game.mates.size, window.GAME.ONLINE, sessionStorage.getItem('mds.was'), sessionStorage.getItem('mds.host')])]));
  await go(C, 'sab-yard'); await all(crew, 'at the Shipyard', 'M02', 2);
  await H.ev(() => window.GAME.save());
  check('the host and the friends have it saved', (await Promise.all(crew.map((P) => P.ev(() => Object.keys(localStorage).some((k) => k.startsWith('mds.story.v1:') && JSON.parse(localStorage.getItem(k)).q === 'M02'))))).every(Boolean));
  const errors = crew.flatMap((P) => P.errors); check('no errors on any side', !errors.length, errors.slice(0, 4).join(' | '));
  await browser.close(); S.close();
}

const http = require('http');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const serve = () => new Promise((ok) => { const s = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); fs.readFile(path.join(HERE, u), (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(u)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });

(process.argv[2] === 'online' ? online() : main()).then(() => { console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0); }).catch((e) => { console.error(e); process.exit(1); });
