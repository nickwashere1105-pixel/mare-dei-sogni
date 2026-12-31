// node tools/test_forge.js — the shipwright's forge: the order, the minigame, the grade, the blade in the hand, its training to a black blade, the save and the chest.
// node tools/test_forge.js online — the shipwright hands a forged blade to a friend in the room. Needs the npm package `peer`: PEER_DIR=/path/with/node_modules
'use strict';
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');
const { start } = require('./test_ope.js');
const SHOTS = process.env.SHOTS || '';
let passed = 0, failed = 0;
const check = (name, ok, extra = '') => { if (ok) passed++; else failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };

async function main() {
  const T = await start(), { page, run, errors } = T, ev = (f, a) => page.evaluate(f, a), real = (ms) => new Promise((q) => setTimeout(q, ms));
  const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png') }); };
  const click = (a, v) => ev(([a, v]) => { const el = [...document.querySelectorAll('#sw [data-a="' + a + '"]')].find((q) => v == null || q.dataset.v === v); if (!el || el.disabled) return false; el.click(); return true; }, [a, v]);
  const bag = () => ev(() => window.GAME.inv.items.filter((e) => FORGE.parse(e.id)).map((e) => ({ uid: e.uid, id: e.id, xp: e.xp || 0 })));

  await ev(() => window.SHIPUI.open('forge')); await run(300);
  check('who is not the shipwright cannot light the forge', !(await click('light')) && (await ev(() => document.querySelector('#sw .side').textContent.includes('Only the shipwright'))));
  await ev(() => { window.SHIPUI.close(); window.GAME.profession = () => 'wright'; window.SHIPUI.open('forge'); }); await run(300);
  check('without materials the fire stays cold', !(await click('light')));
  await ev(() => { for (const [k, n] of [['ironingot', 9], ['steelplate', 3], ['bronzefit', 9], ['copper', 9], ['leather', 6], ['rope', 3], ['plank', 9], ['pitch', 3]]) window.GAME.inv.add(k, n); window.SHIPUI.render(); }); await run(200);
  for (const v of ['bc:2', 'g:2', 'gm:0', 'w:1', 's:1', 'sc:2', 'cd:5']) await click('set', v);
  await run(200);
  // the forger names it, with the real keys: letters that are shortcuts of the game must only write
  await page.click('#sw [data-name]'); await page.keyboard.type("Sea King's <Bite> mijk", { delay: 5 }); await run(200);
  check('the name can be typed in the forge', (await ev(() => document.querySelector('#sw [data-name]').value)) === "Sea King's <Bite> mi" && (await ev(() => window.SHIPUI.isOpen && window.SHIPUI.state.page)) === 'forge');
  await page.keyboard.press('Enter'); await click('set', 'bc:2'); await run(100);
  check('the name stays when a part is changed', (await ev(() => document.querySelector('#sw [data-name]').value)).startsWith("Sea King's"));
  for (let i = 0; i < 40 && !(await ev(() => { const im = document.querySelector('#sw [data-preview] img'); return !!(im && im.naturalWidth); })); i++) await real(100);
  check('the preview is painted from the sword art', await ev(() => document.querySelector('#sw [data-preview] img').naturalWidth === 512)); await shot('forge-menu');
  const before = await ev(() => window.GAME.inv.count('ironingot'));
  check('the forge lights', await click('light')); await run(200); await shot('anvil-start');
  // leave half way: nothing is used
  await page.keyboard.press('Space'); await run(500); await page.keyboard.press('Escape'); await run(300);
  check('leaving the anvil uses nothing', (await ev(() => window.GAME.inv.count('ironingot'))) === before && !(await bag()).length && (await ev(() => window.SHIPUI.isOpen)));
  // a perfect forging: the fire kept in the band, every blow on the glow, plunged at the mark
  await click('light'); await run(200); await page.keyboard.press('Space'); await run(100);
  await ev(() => new Promise((done) => { const A = FORGEUI.anvil; let n = 0; const step = () => { const s = A.state; if (s.job !== 'heat' || ++n > 900) return done(); const want = s.heat < .72; dispatchEvent(new KeyboardEvent(want ? 'keydown' : 'keyup', { code: 'Space' })); window.__run(1000 / 60); step(); }; step(); }));
  await run(100); await shot('anvil-hammer');
  await ev(() => { const A = FORGEUI.anvil; let n = 0; while (A.state.job === 'hammer' && ++n < 40) { window.__run(250); A.state.x = A.state.spot; A.press(); if (n === 5) break; } }); await run(50); await shot('anvil-hammer2');
  await ev(() => { const A = FORGEUI.anvil; let n = 0; while (A.state.job === 'hammer' && ++n < 40) { window.__run(250); A.state.x = A.state.spot; A.press(); } }); await run(100); await shot('anvil-quench');
  await ev(() => { const A = FORGEUI.anvil; let n = 0; while (A.state.cool > .46 && ++n < 600) window.__run(1000 / 60); A.press(); }); await run(1100); await shot('anvil-done');
  const score = await ev(() => FORGEUI.anvil.state.score);
  await page.keyboard.press('Space'); await run(600); for (let i = 0; i < 20 && !(await bag()).length; i++) { await run(100); await real(50); }
  let L = await bag();
  check(`a perfect forging is Supreme Grade (${score} of 100)`, score >= 92 && L.length === 1 && /-4~Sea_King's_Bite_mi$/.test(L[0].id), JSON.stringify([score, L]));
  check('the materials are used once', (await ev(() => window.GAME.inv.count('ironingot'))) === before - 3 && (await ev(() => window.GAME.inv.count('bronzefit'))) === 6);
  let id = L[0].id; const info = await ev((i) => ({ d: ITEMS.DB[i], look: WEAR.LOOKS[i] }), id);
  check('it is a katana of its own with its colours', info.d.kind === 'katana' && info.d.name === "Sea King's Bite mi" && info.d.dmg === 162 && info.look.blade === '#e06a6a' && info.look.saya === '#a82a30', JSON.stringify(info));
  check('it is not offered in the weapon chest', info.d.hidden === true);
  check('damage rises with every grade', (await ev(() => [0, 1, 2, 3, 4].map((q) => { const i = 'forge-0000000-' + q; FORGE.ensure(i); return ITEMS.DB[i].dmg; }).join())) === '122,134,144,154,162');
  // grades follow the score
  check('grades follow the work', (await ev(() => [0, 44, 45, 64, 65, 79, 80, 91, 92, 100].map((q) => FORGE.gradeOf(q)).join())) === '0,0,1,1,2,2,3,3,4,4');
  await ev(() => window.SHIPUI.close());
  // whoever holds it chooses its two moves, from the inventory
  check('before the choice it has no moves of its own', (await ev((i) => SWORDS.of(i), id)) === null);
  await ev(() => window.INVUI.open('inventory')); await run(300);
  await ev(() => { const L = window.INVUI.state; for (let i = 0; i < 80; i++) { L.cur = i; window.INVUI.render(); const n = document.querySelector('.tile.cur .nm span'); if (n && n.textContent.includes('Sea King')) break; } }); await real(300);
  await page.keyboard.press('t'); await run(400);
  check('T in the inventory opens the choice of moves', (await ev(() => window.SHIPUI.isOpen && window.SHIPUI.state.page)) === 'bladeart');
  const offered = await ev(() => ({ n: document.querySelectorAll('#sw [data-a="pick"]').length, swords: FORGE.blades().length, miss: FORGE.blades().filter((b) => !b.moves.every((m) => SWORDS.MOVES[m])).length }));
  check('every blade move is offered', offered.swords === 37 && offered.n === 74 && !offered.miss, JSON.stringify(offered));
  await click('pick', 'wado1'); await click('pick', 'yoru2'); await run(100);
  check('no choosing in the middle of a fight', (await ev(() => window.GAME.danger())) && (await ev(() => SWORDS.of(window.GAME.inv.items.find((q) => FORGE.parse(q.id)).id))) === null);
  await ev(() => { window.__game.enemies.length = 0; }); await real(300);
  await click('pick', 'wado1'); await run(100); await click('pick', 'yoru2'); await run(300); await shot('moves-menu');
  const chosen = await ev(() => { const e = window.GAME.inv.items.find((q) => FORGE.parse(q.id)); return { id: e.id, of: SWORDS.of(e.id), uid: e.uid }; });
  check('the two moves are written into the sword', JSON.stringify(chosen.of) === '["wado1","yoru2"]' && chosen.uid === L[0].uid, JSON.stringify(chosen));
  id = chosen.id; await ev(() => window.SHIPUI.close()); await run(300);
  // in the hand, and training
  await ev((u) => { window.GAME.equipSlot('main', u); window.__game.player.state = 'move'; }, L[0].uid); await run(1000);
  check('the pirate holds it', (await ev(() => window.__game.player.wb.w.id)) === id);
  await shot('in-hand');
  const press = async (k) => { await ev(() => { const p = window.__game.player; p.st = p.maxSt; p.wcd = {}; p.state = 'move'; p.move = null; }); await T.foes([['brute', 80, 0]]); await page.keyboard.press(await ev((k) => window.GAME.IN.binds[k].kb.replace('Key', '').toLowerCase(), k)); await run(120); const clip = await ev(() => window.__game.player.move && window.__game.player.move.clip); await run(250); await shot('move-' + k); await run(3000); return clip; };
  const c1 = await press('skill'), c2 = await press('skill2');
  check('F and Y do the chosen moves', c1 === 'cast:wado1' && c2 === 'cast:yoru2', JSON.stringify([c1, c2]));
  const swing = async (haki) => { await T.foes([['brute', 40, 0]]); await ev((h) => { window.__game.player.haki = h ? 30 : 0; }, haki); await T.click(); await run(700); };
  await swing(false); check('a hit without Haki teaches it nothing', (await bag())[0].xp === 0);
  await swing(true); check('a hit with Armament Haki counts', (await bag())[0].xp === 1, JSON.stringify(await bag()));
  // the save keeps it, and the private chest
  const kept = await ev(() => { const a = ITEMS.Inventory.from(JSON.parse(JSON.stringify(window.GAME.inv.toJSON()))); return a.items.filter((e) => FORGE.parse(e.id)).map((e) => [e.id, e.xp]); });
  check('the save keeps the blade and its training', JSON.stringify(kept) === JSON.stringify([[id, 1]]), JSON.stringify(kept));
  const chest = await ev(() => { const u = window.GAME.inv.items.find((e) => FORGE.parse(e.id)).uid; window.GAME.equipSlot('main', null); const a = CREWSHIP.chestPut(u, 1), c = CREWSHIP.mem.chest.find((e) => FORGE.parse(e.id)), b = c && CREWSHIP.chestTake(c.uid, 1); const e = window.GAME.inv.items.find((q) => FORGE.parse(q.id)); return { a, b, xp: e && e.xp, uid: e && e.uid }; });
  check('the private chest keeps the training', chest.xp === 1, JSON.stringify(chest));
  const hold = await ev(() => CREWSHIP.ask({ t: 'put' }, { pay: { [window.GAME.inv.items.find((e) => FORGE.parse(e.id)).id]: 1 } }));
  check('it does not go into the crew hold, and stays in the bag', !hold.ok && (await bag()).length === 1, JSON.stringify(hold));
  // the last hit turns it black
  await ev((u) => { const e = window.GAME.inv.get(u); e.xp = FORGE.BLACK.need - 1; window.GAME.equipSlot('main', u); }, chest.uid); await run(800); await swing(true);
  L = await bag(); const black = await ev((i) => ({ d: ITEMS.DB[i], hand: window.__game.player.wb.w.id, atk: window.__game.player.wb.w.dmg, look: WEAR.LOOKS[i].blade }), L[0].id);
  check('the 1,500th Haki hit turns it black, +15% damage, and it stays in the hand', /-4k~wado1\.yoru2~Sea_King's_Bite_mi$/.test(L[0].id) && black.d.name === "Sea King's Bite mi" && black.d.dmg === Math.round(162 * 1.15) && black.hand === L[0].id && black.atk === black.d.dmg && black.look === '#34303c', JSON.stringify([L, black.hand, black.atk]));
  await run(500); await shot('black-in-hand');
  await run(9000); await ev(() => window.INVUI.open('inventory')); await run(600); await ev(() => { const u = window.GAME.inv.items.find((e) => FORGE.parse(e.id)).uid; const L = window.INVUI.state; for (let i = 0; i < 80; i++) { L.cur = i; window.INVUI.render(); const n = document.querySelector('.tile.cur .nm span'); if (n && n.textContent.includes('Black Blade')) break; } }); await real(900); await run(100); await shot('inventory-black');
  check('no errors', !errors.length, errors.join(' | '));
  await T.close(); console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}

async function online() {
  const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || path.join(__dirname, '..')] })); PeerServer({ port: 9131, host: '127.0.0.1', path: '/' });
  const T = await start(), url = T.S.url, wait = (ms) => new Promise((q) => setTimeout(q, ms));
  await T.browser.close();
  const browser = await chromium.launch({ args: ['--disable-features=WebRtcHideLocalIpsWithMdns'] });
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9131, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(url); await page.waitForFunction(() => window.__game && window.GAME); return { page, errors }; };
  const H = await open(), J = await open();
  await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
  const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent); await H.page.keyboard.press('Escape');
  await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code);
  await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await J.page.keyboard.press('Escape'); await H.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await wait(1500);
  const blades = (p) => p.evaluate(() => window.GAME.inv.items.filter((e) => FORGE.parse(e.id)).map((e) => [e.id, e.xp || 0]));
  for (const [from, to, who] of [[J, H, 'the guest to the host'], [H, J, 'the host to the guest']]) {
    const id = await from.page.evaluate(() => { let e = window.GAME.inv.items.find((q) => FORGE.parse(q.id)); if (!e) { const id = "forge-3211042-3~The_Tide"; FORGE.ensure(id); e = window.GAME.inv.add(id, 1); e.xp = 77; } const q = window.GAME.nearby()[0]; window.GAME.hand(e.uid, q.id); return e.id; });
    await wait(1500);
    check(`${who}: it changes hands with its training`, JSON.stringify(await blades(to.page)) === JSON.stringify([[id, 77]]) && !(await blades(from.page)).length, JSON.stringify([await blades(from.page), await blades(to.page)]));
    await to.page.evaluate(() => window.GAME.equipSlot('main', window.GAME.inv.items.find((q) => FORGE.parse(q.id)).uid)); await wait(2000);
    const seen = await from.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return { main: q.put && q.put[0], look: q.put && WEAR.LOOKS[q.put[0]] && WEAR.LOOKS[q.put[0]].saya }; });
    check(`${who}: the friend is seen holding it, in its colours`, seen.main === id && seen.look === '#2f6a40' || (seen.main === id && !!seen.look), JSON.stringify(seen));
    if (to === H) {
      // the one who was given it chooses its moves, and the friend sees them
      const now = await to.page.evaluate(() => { const e = window.GAME.inv.items.find((q) => FORGE.parse(q.id)); window.SHIPUI.open('bladeart', e.uid); const click = (v) => document.querySelector('#sw [data-a="pick"][data-v="' + v + '"]').click(); click('shu2'); click('enma1'); window.SHIPUI.close(); return { id: e.id, name: ITEMS.DB[e.id].name, of: SWORDS.of(e.id) }; });
      check('the one who was given it chooses its moves, the name stays', now.name === 'The Tide' && JSON.stringify(now.of) === '["shu2","enma1"]', JSON.stringify(now));
      await wait(1200); await to.page.keyboard.press('f');
      let clip = ''; for (let i = 0; i < 30 && clip !== 'cast:shu2'; i++) { await wait(50); clip = await from.page.evaluate(() => { const q = [...window.__game.mates.values()][0]; return q.move && q.move.clip; }); }
      check('the friend sees the chosen move', clip === 'cast:shu2', String(clip));
      await wait(2000);
    }
    await to.page.evaluate(() => window.GAME.equipSlot('main', null)); await wait(800);
  }
  check('no errors', !H.errors.length && !J.errors.length, [...H.errors, ...J.errors].join(' | '));
  await browser.close(); console.log(`${passed} passed, ${failed} failed`); process.exit(failed ? 1 : 0);
}
(process.argv[2] === 'online' ? online() : main()).catch((e) => { console.error(e); process.exit(1); });
