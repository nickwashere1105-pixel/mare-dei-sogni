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

  const flags = async () => (await st()).flags;
  const has = async (...f) => { const F = await flags(); check(f.join(', '), f.every((x) => F.includes(x)), JSON.stringify(F.slice(-8))); };
  const foes = () => ev(() => STORY.host.enemies.filter((e) => e.def.story).map((e) => ({ k: e.kind, alive: e.alive, x: e.x, y: e.y })));
  // put everybody of the fight down, as the last blow would
  const win = async (name) => { await ev(() => { for (const e of STORY.host.enemies) if (e.def.story) { e.alive = false; e.state = 'dead'; e.deadT = 0; e.hp = 0; } }); await run(2200); };
  const coins = () => ev(() => window.GAME.coins ? window.GAME.coins() : +document.body.textContent.match(/([0-9,.]+) Berry/)[1].replace(/\D/g, ''));
  const read1 = async (shotName) => { for (let i = 0; i < 8 && !(await st()).talking; i++) await run(400); check(`${shotName}: the talk starts`, (await st()).talking); return read(0, shotName); };
  const calm = () => ev(() => { const p = window.__game.player; p.hp = p.maxHp; });

  await ev(() => { window.GAME.DEV.clear(); });
  check('the pirate has no face, the three he drew have theirs', await ev(() => STORY.picture('you') === null && ['pappag', 'shakky', 'rayleigh'].every((id) => (STORY.picture(id).src || '').endsWith('art/story/' + id + '.png'))));
  check('before the landing the journal is silent', !(await st()).on && !(await ev(() => STORY.journal())));
  await go('sab-shore', 'shore-ship'); let v = await st();
  check('landing starts the story and the arrival scene', v.on === 1 && v.cine, JSON.stringify(v));
  await watch('arrival', 3400);
  check('every person and thing of the story can be stood on', await ev(() => { const bad = [], D = STORY_DATA; const spots = [...Object.entries(D.CAST).flatMap(([k, c]) => c.spots.map((s) => [k, s])), ...Object.entries(D.THINGS)]; for (const [id, s] of spots) { const P = PLACES.get(s.place), x = s.x * 16 + 8, y = s.y * 16 + 8, q = PLACES.settle(P, x, y, 6); if (!q || Math.hypot(q.x - x, q.y - y) > 34) bad.push(id + '@' + s.x + ',' + s.y + '>' + (q ? Math.round(q.x / 16) + ',' + Math.round(q.y / 16) : '-')); } window.__bad = bad; return !bad.length; }), await ev(() => window.__bad.join(' ')));
  await at('M01', 1, 'the scene ends'); await stand(75, 52); await at('M01', 2, 'regrouped on the landing');
  await talk('root'); await talk('water'); await talk('carrier'); await talk('ships');
  await go('sab-tourist'); await at('M01', 3, 'into the Shopping District'); await watch('commerce'); await at('M02', 0, 'quest 2 begins'); await has('A1_01_COMPLETE');
  let r = await talk('pappag', 1, 'pappag'); check('Pappag: the first meeting', r.asked === 1 && r.n > 8, JSON.stringify(r)); await has('PAPPAG_FIRST_MET');
  await go('sab-shore', 'shore-tourist'); await talk('hull', 0, 'inspect-ship'); await at('M02', 1, 'the ship is inspected'); await has('SHIP_INSPECTION_COMPLETE');
  await go('sab-yard'); await at('M02', 2, 'at the Shipyard'); await watch('yardview'); await at('M02', 3, 'the yard seen');
  await talk('wright', 0, 'worker'); await watch('demo', 1200); await at('M03', 0, 'coating explained'); await has('COATING_REQUIRED', 'A1_02_COMPLETE');
  await stand(94, 40); await watch('patrol'); await at('M03', 2, 'the closed docks'); await shot('closed');
  await stand(103, 34); await walk('KeyW', 1500); check('the checkpoint turns you back', await ev(() => { const p = window.__game.player; return Math.hypot(p.x / 16 - 103.5, p.y / 16 - 30.5) >= 5.4; }));
  for (const id of ['dockhand', 'notice', 'ledger', 'gate', 'route']) await talk(id, 0, id); await at('M04', 0, 'the restrictions are known'); await has('SHIPYARD_RESTRICTIONS_DISCOVERED', 'MARINE_PRESENCE_NOTICED');
  await stand(84, 76); await run(1200); await read1('thieves'); await at('M04', 2, 'the fight step'); await run(900);
  let F = await foes(); check('three pirates for one pirate: blade, heavy, gun', F.length === 3 && ['st_cut', 'st_heavy', 'st_gun'].every((k) => F.some((e) => e.k === k)), JSON.stringify(F)); await shot('fight-1');
  const hp0 = await ev(() => window.__game.player.hp); await stand(93, 84); let aimed = false; for (let i = 0; i < 40; i++) { await run(150); if (!aimed && await ev(() => STORY.host.enemies.some((e) => e.def.gun && e.state === 'windup'))) { aimed = true; await shot('aim'); } }
  check('they attack, and the gunner takes aim', aimed && (await ev(() => window.__game.player.hp)) < hp0); await shot('fight-2'); await calm();
  await win('thieves'); await at('M04', 3, 'the pirates are beaten'); await has('SHIPYARD_THIEVES_DEFEATED'); await calm();
  await talk('victim', 0, 'victim'); await at('M05', 0, 'the worker is saved'); await has('SHIPYARD_WORKER_SAVED', 'A1_04_COMPLETE');
  await go('sab-tourist'); await at('M05', 1, 'back in town'); await talk('pappag', 0, 'pappag-shakky'); await at('M06', 0, 'Shakky is named'); await has('SHAKKY_DISCOVERED');
  await run(900); if ((await st()).talking) await read(0, 'shipment'); else await talk('pappag', 0, 'shipment'); await has('SHIPMENT_TAKEN');
  await talk('crates'); await talk('straw'); await shot('thief'); await talk('awning'); await has('SHIPMENT_CLUE_3');
  await stand(100, 55); await run(900); check('the thieves of the shipment', (await foes()).length === 2); await shot('shipment-fight'); await win('shipment'); await has('SHIPMENT_FIGHT_WON'); await calm();
  await talk('pappag', 0, 'shipment-done'); await has('PAPPAG_SHIPMENT_RECOVERED');
  await talk('pappag', 0, 'pappag-eye'); await has('PAPPAG_QUEST_STARTED'); await ev(() => { const k = Object.keys(localStorage).find((q) => q.endsWith(':eye')); localStorage.setItem(k, 'something else'); }); await talk('pappag', 0, 'pappag-done'); await has('PAPPAG_QUEST_COMPLETED');
  await go('sab-grove13'); await run(1500);
  check('grove 13: the bar’s door is open now', await ev(() => window.GAME.flags().includes('story.bar')));
  await ev(() => { const d = window.GAME.props().find((p) => p.kind === 'door' && p.door.id === 'shakky-in'), p = window.__game.player; window.GAME.DEV.put(p, d.x, d.y + 14); }); await run(800); await key('KeyE'); for (let i = 0; i < 40 && (await st()).place !== 'shakky'; i++) await run(200);
  await at('M06', 1, 'inside the bar'); await watch('barintro'); await read1('customer'); await at('M06', 3, 'the bill is settled');
  r = await talk('shakky', 0, 'shakky'); await at('M07', 0, 'she has given the lead'); await has('SHAKKY_MET', 'RAYLEIGH_IDENTIFIED');
  await talk('shakky', 0, 'shakky-after'); await talk('shakky', 0, 'shakky-drink');
  await go('sab-park'); await at('M07', 1, 'at the park');
  check('no arrow gives Rayleigh away', await ev(() => !STORY.goals().some((g) => Math.hypot(g.x - 99 * 16, g.y - 50 * 16) < 200)));
  await stand(76, 73); await run(900); check('the park’s thieves (optional)', (await foes()).length === 2); await win('park'); await has('PARK_THIEVES_DEFEATED'); await calm();
  await talk('visitor', 0, 'visitor'); await talk('visitor2', 0, 'visitor2');
  await meet('skyIn');  for (let i = 0; i < 40 && (await st()).place !== 'skywalk'; i++) await run(200); check('up on the bubble walk', (await st()).place === 'skywalk'); await run(600); await shot('skywalk');
  // ride the platforms: stand on the mark and wait for it
  const hop = async (from, to) => { await ev(([x, y]) => { const p = window.__game.player; window.GAME.DEV.put(p, x * 16 + 8 + 12, y * 16 + 8); p.state = 'move'; }, from); await run(100); await ev(([x, y]) => { const p = window.__game.player; window.GAME.DEV.put(p, x * 16 + 8, y * 16 + 8); }, from); let ok = false; for (let i = 0; i < 90 && !ok; i++) { await run(150); if (i === 14) await shot('ride-' + from.join('-')); ok = await ev(([x, y]) => { const p = window.__game.player; return !STORYPLACES.riding && Math.hypot(p.x - x * 16 - 8, p.y - y * 16 - 8) < 14; }, to); } check(`bubble platform ${from} → ${to}`, ok); };
  await hop([6, 11], [12, 11]); await hop([26, 11], [32, 11]); await talk('lookout', 0, 'lookout'); await at('M07', 2, 'the park is seen');
  await hop([14, 9], [14, 4]); await hop([16, 3], [23, 3]); await hop([26, 3], [33, 3]); await talk('prize', 0, 'prize'); await has('BUBBLE_CHALLENGE_DONE');
  await meet('skyOut');  for (let i = 0; i < 40 && (await st()).place !== 'sab-park'; i++) await run(200); await run(600);
  await stand(99, 54); await watch('found', 1200); await shot('bench');
  r = await talk('rayleigh', 2, 'rayleigh'); await at('M08', 0, 'Rayleigh found'); await has('RAYLEIGH_FOUND');
  await talk('rayleigh', 0, 'rayleigh-help'); await at('M08', 1, 'he will look'); await run(1700); await walk('KeyS', 1200); await walk('KeyA', 900); await shot('following');
  check('Rayleigh walks behind', await ev(() => { const pr = window.GAME.props().find((q) => q.story && q.story.id === 'rayleigh'), p = window.__game.player; return !!pr && Math.hypot(pr.x - p.x, pr.y - p.y) < 90; }));
  await go('sab-yard'); await run(800); await stand(36, 108); await walk('KeyA', 500); await at('M08', 2, 'at the ship with him'); await read1('inspect'); await at('M09', 0, 'he agrees'); await has('RAYLEIGH_AGREED_TO_COAT', 'A1_08_COMPLETE');
  await talk('rayleigh', 0, 'berth-ask'); await at('M09', 1, 'a quieter berth'); await stand(52, 93); await at('M09', 2, 'on the overlook'); await read1('quietlook'); await at('M09', 3, 'the berth is occupied');
  await talk('walkway'); await talk('lever'); await has('BERTH_BYPASS', 'BERTH_LIFT'); await talk('gear'); await talk('tools'); await talk('damage'); await talk('empty'); await talk('crane');
  await stand(40, 94); await run(900); F = await foes(); check('two ways in leave fewer to fight', F.length === 1 && F[0].k, JSON.stringify(F)); await shot('berth-fight'); await win('berth'); await at('M09', 4, 'the berth is clear'); await calm();
  await talk('rayleigh', 0, 'berth-clear'); await at('M10', 0, 'the berth is secured'); await has('SHIP_BERTH_SECURED', 'SHIPYARD_ENEMIES_DEFEATED', 'A1_09_COMPLETE');
  await watch('relocate'); await at('M10', 1, 'the ship is moved'); await talk('rayleigh', 0, 'berth-ready'); await watch('coat', 2400); await at('M10', 3, 'the first layer'); await read1('threedays'); await watch('ending', 2500);
  await run(1500); v = await st(); check('Act I is complete', v.q === 'M11' && v.done.length === 10, JSON.stringify([v.q, v.s, v.done])); await has('A1_10_COMPLETE', 'ACT1_COMPLETED', 'SHIP_COATING_STARTED'); check('three days to go, not finished', !(await flags()).includes('SHIP_COATING_COMPLETE') && await ev(() => STORY.state.days === 3));
  await key('KeyJ'); await run(400); await shot('journal'); await key('Escape'); await run(400);
  // beneath the walkways
  await go('sab-yard'); await meet('hatch');  for (let i = 0; i < 40 && (await st()).place !== 'underyard'; i++) await run(200); check('down in the maintenance passage', (await st()).place === 'underyard'); await run(600); await shot('under');
  const turn = async (id) => { await meet(id); await read(); for (let i = 0; i < 60; i++) { if (await ev((n) => !STORYPLACES.passing(STORY_DATA.THINGS[n]), id)) break; await run(100); } for (let i = 0; i < 60; i++) { if (await ev((n) => STORYPLACES.passing(STORY_DATA.THINGS[n]), id)) break; await run(100); } await key('KeyE'); await run(300); await read(); };
  await hop([8, 9], [12, 9]); await hop([15, 7], [15, 3]); await turn('valveA'); await has('UNDER_VALVE_A'); await hop([15, 3], [15, 7]);
  await hop([15, 11], [15, 13]); await turn('valveB'); await has('UNDER_VALVE_B', 'UNDER_FLOW'); await hop([15, 13], [15, 11]); await hop([17, 9], [23, 9]);
  await stand(28, 8); await run(900); check('somebody lives down here', (await foes()).length === 1); await shot('under-fight'); await win('under'); await has('UNDER_CLEARED'); await calm(); await talk('stash'); await has('UNDER_STORE_OPENED');
  // the bubble ride to the new stop
  await go('sab-yard'); await meet('stopYard'); await read(2, 'ride-choice'); await watch('ride'); check('the bubble riders take me somewhere', (await st()).place !== '' );
  check('the save holds it', await ev(() => { const k = Object.keys(localStorage).find((q) => q.startsWith('mds.story.v1:') && !/:(eye|paid)$/.test(q)); const S = JSON.parse(localStorage.getItem(k)); return S.q === 'M11' && S.flags.ACT1_COMPLETED === 1 && S.v === 2; }));
  check('each reward is paid once', await ev(() => { const k = Object.keys(localStorage).find((q) => q.endsWith(':paid')); const L = JSON.parse(localStorage.getItem(k)); return L.length === Object.keys(STORY_DATA.REWARDS).length && new Set(L).size === L.length; }), await ev(() => localStorage.getItem(Object.keys(localStorage).find((q) => q.endsWith(':paid')))));
  await page.reload(); for (let i = 0; !(await ev(() => !!window.__game)); i++) { if (i > 300) break; await run(100); await new Promise((q) => setTimeout(q, 50)); } await run(1500);
  v = await st(); check('after loading the page again the story is where it was', v.q === 'M11' && v.on === 1, JSON.stringify(v));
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
