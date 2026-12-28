// node tools/test_outfits.js — the famous coats, outfits and trousers (wear-outfits.js) in a headless browser: the Clothing Chest gives them, the game draws them in every stance.
// PEER_DIR=/path/with/node_modules node tools/test_outfits.js online — two browsers in one room: what one wears, the other sees. Needs the npm package `peer`
'use strict';
const http = require('http'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const HERE = path.join(__dirname, '..'), TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
let failed = 0;
const check = (name, ok, extra = '') => { if (!ok) failed++; console.log((ok ? 'ok   ' : 'FAIL ') + name + (ok ? '' : ' ' + extra)); };
const serve = () => new Promise((done) => { const s = http.createServer((q, r) => { const p = path.join(HERE, q.url.split('?')[0]); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); r.end(d); }); }); s.listen(0, '127.0.0.1', () => done({ url: `http://127.0.0.1:${s.address().port}/game.html`, close: () => s.close() })); });
const wait = (ms) => new Promise((q) => setTimeout(q, ms));
const SETS = { Imu: ['imu_crown', 'imu_cape', 'imu_skirt', 'imu_tail'], Rocks: ['rocks_earring', 'rocks_coat', 'rocks_trousers', 'rocks_cuffs'], Roger: ['roger_coat', 'roger_trousers', 'roger_shirt', 'roger_sash'], Garp: ['garp_coat', 'garp_trousers', 'garp_jacket', 'garp_shirt'], Whitebeard: ['wb_hat', 'wb_coat', 'wb_shirt', 'wb_trousers'], Harald: ['harald_cape', 'harald_armor', 'harald_trousers', 'harald_gauntlets'], Loki: ['loki_helm', 'loki_coat', 'loki_trousers', 'loki_gloves'], Kaido: ['kaido_coat', 'kaido_trousers', 'kaido_bands'], Dragon: ['dragon_cloak', 'dragon_jacket', 'dragon_trousers', 'dragon_scarf'], Mihawk: ['mihawk_hat', 'mihawk_coat', 'mihawk_trousers', 'mihawk_cross'], Shanks: ['shanks_cape', 'shanks_shirt', 'shanks_trousers', 'shanks_sash'], Luffy: ['strawhat', 'luffy_shirt', 'luffy_shorts', 'luffy_sash'], Sengoku: ['sengoku_glasses', 'sengoku_coat', 'sengoku_shirt', 'sengoku_shorts', 'sengoku_tie'], 'Big Mom': ['bigmom_hat', 'bigmom_coat', 'bigmom_blouse', 'bigmom_trousers', 'bigmom_sash'], Kizaru: ['kizaru_glasses', 'kizaru_coat', 'kizaru_jacket', 'kizaru_trousers', 'kizaru_tie'], Akainu: ['akainu_cap', 'akainu_coat', 'akainu_jacket', 'akainu_trousers', 'akainu_gloves'], Aokiji: ['aokiji_mask', 'aokiji_coat', 'aokiji_vest', 'aokiji_trousers', 'aokiji_tie'], Blackbeard: ['teach_hat', 'teach_coat', 'teach_trousers', 'teach_belt'], Shiki: ['shiki_mantle', 'shiki_kimono', 'shiki_hakama', 'shiki_sash'], Shamrock: ['shamrock_cloak', 'shamrock_jacket', 'shamrock_breeches', 'shamrock_gloves'], Gunko: ['gunko_cap', 'gunko_cape', 'gunko_jacket', 'gunko_boots', 'gunko_wrap'] };
const whole = (page, set) => page.evaluate((n) => { window.__game.openMenu('clothingchest'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes(`whole ${n} set`)).click(); }, set);
// pick a piece in the open Clothing Chest by its name
const pick = (page, id) => page.evaluate((i) => { window.__game.openMenu('clothingchest'); const name = window.ITEMS.DB[i].name, e = [...document.querySelectorAll('.mi')].find((b) => b.querySelector('b') && b.querySelector('b').textContent === name); if (e) e.click(); return !!e; }, id);
// what is on the body (or the coat over it) and on the legs
const worn = (page) => page.evaluate(() => { const v = window.GAME.inv, on = (s) => (v.get(v.equip[s]) || {}).id || null, coat = ['acc1', 'acc2'].map(on).find((i) => i && window.WEAR.LOOKS[i] && window.WEAR.LOOKS[i].coat); return [coat || on('body'), on('legs')]; });

async function main() {
  const online = process.argv[2] === 'online', S = await serve(), browser = await chromium.launch();
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9133, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9133, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const H = await open(), { body, legs } = await H.page.evaluate(() => window.OUTFITS);
  if (!online) {
    for (const id of [...body, ...legs]) { const found = await pick(H.page, id); await wait(60); const w = await worn(H.page); if (!found || !w.includes(id)) check(`the chest puts on ${id}`, false, JSON.stringify(w)); if (await H.page.evaluate((i) => !!window.WEAR.LOOKS[i].coat, id)) await pick(H.page, id); }
    check(`${body.length} coats and outfits and ${legs.length} trousers can be taken from the chest`, !failed);
    await pick(H.page, legs.at(-1)); check('picked again, it comes off', (await worn(H.page))[1] === null);
    // every piece, on both bodies, from every side, in every stance
    const bad = await H.page.evaluate(() => { const out = [], born = window.WEAR.born({}), O = window.OUTFITS; for (const id of [...O.body, ...O.legs]) for (const gender of ['masc', 'fem']) for (let dir = 0; dir < 4; dir++) for (const pose of ['idle', 'walk', 'run', 'attack', 'hurt', 'guard']) { const coat = !!window.WEAR.LOOKS[id].coat, row = [null, null, null, null, O.body.includes(id) && !coat ? id : 'vest', O.legs.includes(id) ? id : 'trousers', coat ? id : null, null]; try { window.PX.paint({ race: 'human', gender, body: 'avg', age: 'adult', style: 'boxer', weapon: 'unarmed', look: window.WEAR.dress(born, row, window.ITEMS.DB) }, { dir, pose, t: 200, clip: 'light0', u: 1.4 }); } catch (e) { out.push(`${id} ${gender} ${dir} ${pose}: ${e.message}`); break; } } return out; });
    check('every piece is drawn on both bodies, every side and stance', !bad.length, bad.slice(0, 4).join(' | '));
    // a whole set of one character, with one button; each piece also on its own
    for (const [set, ids] of Object.entries(SETS)) {
      await whole(H.page, set); await wait(200);
      const all = await H.page.evaluate(() => { const v = window.GAME.inv; return ['head', 'body', 'legs', 'acc1', 'acc2'].map((s) => (v.get(v.equip[s]) || {}).id); });
      check(`the ${set} set goes on whole, and nothing else stays on`, ids.every((i) => all.includes(i)) && all.filter(Boolean).length === ids.length, all.join());
      for (const id of ids) { await pick(H.page, id); await wait(60); const off = await H.page.evaluate((i) => !['head', 'body', 'legs', 'acc1', 'acc2'].some((s) => (window.GAME.inv.get(window.GAME.inv.equip[s]) || {}).id === i), id); await pick(H.page, id); await wait(60); if (!off) check(`${id} comes off on its own`, false); }
      const drawn = await H.page.evaluate((ids) => { const rowOf = (list) => { const row = [null, null, null, null, null, null, null, null]; let acc = 6; for (const id of list) { const q = window.WEAR.LOOKS[id]; row[q.slot === 'acc' ? acc++ : { head: 3, body: 4, legs: 5 }[q.slot]] = id; } return row; }; const out = [], rows = [rowOf(ids), ...ids.map((id) => rowOf([id]))]; for (const row of rows) for (const gender of ['masc', 'fem']) for (let dir = 0; dir < 4; dir++) for (const pose of ['idle', 'walk', 'run', 'attack', 'hurt', 'guard']) try { window.PX.paint({ race: 'human', gender, body: 'avg', age: 'adult', style: 'boxer', weapon: 'unarmed', look: window.WEAR.dress(window.WEAR.born({}), row, window.ITEMS.DB) }, { dir, pose, t: 200, clip: 'light0', u: 1.4 }); } catch (e) { out.push(e.message); } return out; }, ids);
      check(`and is drawn whole and piece by piece, from every side, in every stance`, !drawn.length, drawn[0]);
    }
    // a coat goes over what is on the body, and only one coat at a time
    await H.page.evaluate(() => { for (const s of ['body', 'acc1', 'acc2']) window.GAME.inv.setSlot(s, null); }); await pick(H.page, 'op_marine'); await pick(H.page, 'op_whitebeard'); await pick(H.page, 'op_mihawk');
    const layers = await H.page.evaluate(() => { const v = window.GAME.inv; return ['body', 'acc1', 'acc2'].map((s) => (v.get(v.equip[s]) || {}).id || null); });
    check('a coat sits over the shirt, and a second coat takes its place', layers.join() === 'op_marine,op_mihawk,', layers.join());
    const seenUnder = await H.page.evaluate(() => { const born = window.WEAR.born({}), draw = (body, coat) => { const t = document.createElement('canvas'); t.width = t.height = 128; const g = t.getContext('2d'); window.PX.place(g, window.PX.paint({ race: 'human', gender: 'masc', body: 'avg', age: 'adult', style: 'boxer', weapon: 'unarmed', look: window.WEAR.dress(born, [null, null, null, null, body, null, coat, null], window.ITEMS.DB) }, { dir: 0, pose: 'idle', t: 200, clip: 'idle', u: .3 }), { x: 40, y: 40 }); return t.toDataURL(); };
      return ['imu_cape', 'rocks_coat', 'roger_coat', 'garp_coat', 'op_whitebeard', 'op_mihawk', 'op_kizaru'].filter((c) => draw('op_marine', c) === draw('roger_shirt', c) || draw('roger_shirt', c) === draw(null, c)); });
    check('what is under each coat shows from the front', !seenUnder.length, seenUnder.join());
    // every piece gives something (wear-buffs.js), and the game counts it
    const none = await H.page.evaluate(() => Object.values(window.ITEMS.DB).filter((d) => d.wardrobe && (!window.WEARBUFFS.PIECES[d.id] || !d.passive || d.passive === 'Worn for the look.')).map((d) => d.id));
    check('every piece in the chest has a bonus', !none.length, none.join());
    const hp = async () => H.page.evaluate(() => window.__game.player.maxHp);
    await whole(H.page, 'Roger'); await wait(200); const on = await hp(); await pick(H.page, 'roger_coat'); await wait(200); const off = await hp();
    check('taking off Roger’s coat takes its max HP away', on - off === 40, `${on} -> ${off}`);
    await pick(H.page, 'roger_coat'); await wait(200); check('putting it back gives it again', (await hp()) === on);
    await H.page.evaluate(() => window.__game.openMenu('equipment')); await wait(800);
  } else {
    await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open();
    await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    const seen = (page) => page.evaluate(() => { const q = [...window.__game.mates.values()][0], w = q.sprite.look.wear || [], coat = [w[6], w[7]].find((i) => i && window.WEAR.LOOKS[i] && window.WEAR.LOOKS[i].coat); return [coat || w[4], w[5]]; });
    for (const [who, other, b, l, name] of [[J, H, 'op_whitebeard', 'op_redhakama', 'a guest'], [H, J, 'op_doflamingo', 'op_stripetrousers', 'the host']]) { await pick(who.page, b); await pick(who.page, l); await who.page.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await wait(1500); const s = await seen(other.page); check(`${name} dresses, the friend sees it`, s[0] === b && s[1] === l, JSON.stringify(s)); check(`and ${name} keeps it on`, (await worn(who.page)).join() === [b, l].join()); }
    for (const [set, ids] of Object.entries(SETS)) {
      await whole(J.page, set); await J.page.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await wait(2000);
      const got = await H.page.evaluate(() => ([...window.__game.mates.values()][0].sprite.look.wear || []).slice(3)); check(`the friend sees the whole ${set} set`, ids.every((i) => got.includes(i)), got.join());
    }
    check('no errors on the guest', !J.errors.length, J.errors.join(' | '));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
