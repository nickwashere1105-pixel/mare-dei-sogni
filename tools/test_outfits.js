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
// pick a piece in the open Clothing Chest by its name
const pick = (page, id) => page.evaluate((i) => { window.__game.openMenu('clothingchest'); const name = window.ITEMS.DB[i].name, e = [...document.querySelectorAll('.mi')].find((b) => b.querySelector('b') && b.querySelector('b').textContent === name); if (e) e.click(); return !!e; }, id);
const worn = (page) => page.evaluate(() => { const v = window.GAME.inv; return ['body', 'legs'].map((s) => (v.get(v.equip[s]) || {}).id || null); });

async function main() {
  const online = process.argv[2] === 'online', S = await serve(), browser = await chromium.launch();
  if (online) { const { PeerServer } = require(require.resolve('peer', { paths: [process.env.PEER_DIR || HERE] })); PeerServer({ port: 9133, host: '127.0.0.1', path: '/' }); }
  const open = async () => { const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 } }), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(e.message)); await page.route(/^(?!http:\/\/127\.0\.0\.1).*/, (r) => r.abort()); await page.addInitScript(() => { window.MDS_BROKER = { host: '127.0.0.1', port: 9133, path: '/', secure: false }; window.MDS_RELAYS = ['ws://127.0.0.1:9']; }); await page.goto(S.url); await page.waitForFunction(() => window.__game); await wait(1500); return { page, errors }; };
  const H = await open(), { body, legs } = await H.page.evaluate(() => window.OUTFITS);
  if (!online) {
    for (const id of [...body, ...legs]) { const found = await pick(H.page, id); await wait(60); const w = await worn(H.page); if (!found || !w.includes(id)) check(`the chest puts on ${id}`, false, JSON.stringify(w)); }
    check(`${body.length} coats and outfits and ${legs.length} trousers can be taken from the chest`, !failed);
    await pick(H.page, legs.at(-1)); check('picked again, it comes off', (await worn(H.page))[1] === null);
    // every piece, on both bodies, from every side, in every stance
    const bad = await H.page.evaluate(() => { const out = [], born = window.WEAR.born({}), O = window.OUTFITS; for (const id of [...O.body, ...O.legs]) for (const gender of ['masc', 'fem']) for (let dir = 0; dir < 4; dir++) for (const pose of ['idle', 'walk', 'run', 'attack', 'hurt', 'guard']) { const row = [null, null, null, null, O.body.includes(id) ? id : 'vest', O.legs.includes(id) ? id : 'trousers', null, null]; try { window.PX.paint({ race: 'human', gender, body: 'avg', age: 'adult', style: 'boxer', weapon: 'unarmed', look: window.WEAR.dress(born, row, window.ITEMS.DB) }, { dir, pose, t: 200, clip: 'light0', u: 1.4 }); } catch (e) { out.push(`${id} ${gender} ${dir} ${pose}: ${e.message}`); break; } } return out; });
    check('every piece is drawn on both bodies, every side and stance', !bad.length, bad.slice(0, 4).join(' | '));
    // a whole set of one character, with one button
    await H.page.evaluate(() => { window.__game.openMenu('clothingchest'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('whole Imu set')).click(); }); await wait(200);
    const all = await H.page.evaluate(() => { const v = window.GAME.inv; return ['head', 'body', 'legs', 'acc1', 'acc2'].map((s) => (v.get(v.equip[s]) || {}).id); });
    check('the Imu set goes on whole', all.join() === 'imu_crown,imu_cape,imu_skirt,imu_bands,imu_tail', all.join());
    const drawn = await H.page.evaluate(() => { const out = [], row = [null, null, null, 'imu_crown', 'imu_cape', 'imu_skirt', 'imu_bands', 'imu_tail']; for (const gender of ['masc', 'fem']) for (let dir = 0; dir < 4; dir++) for (const pose of ['idle', 'walk', 'run', 'attack', 'hurt', 'guard']) try { window.PX.paint({ race: 'human', gender, body: 'avg', age: 'adult', style: 'boxer', weapon: 'unarmed', look: window.WEAR.dress(window.WEAR.born({}), row, window.ITEMS.DB) }, { dir, pose, t: 200, clip: 'light0', u: 1.4 }); } catch (e) { out.push(e.message); } return out; });
    check('and is drawn from every side, in every stance', !drawn.length, drawn[0]);
    await H.page.evaluate(() => window.__game.openMenu('equipment')); await wait(800);
  } else {
    await H.page.evaluate(() => { window.__game.openMenu('online'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Open a new room')).click(); }); await H.page.waitForFunction(() => document.querySelector('.roomcode'), null, { timeout: 30000 });
    const code = await H.page.evaluate(() => document.querySelector('.roomcode').textContent.trim()), J = await open();
    await J.page.evaluate((c) => { window.__game.openMenu('online'); document.querySelector('#roomin').value = c; [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('Join this room')).click(); }, code); await J.page.waitForFunction(() => window.__game.mates.size === 1, null, { timeout: 30000 }); await H.page.waitForFunction(() => window.__game.mates.size === 1); await wait(1500);
    const seen = (page) => page.evaluate(() => { const q = [...window.__game.mates.values()][0], w = q.sprite.look.wear || []; return [w[4], w[5]]; });
    for (const [who, other, b, l, name] of [[J, H, 'op_whitebeard', 'op_redhakama', 'a guest'], [H, J, 'op_doflamingo', 'op_stripetrousers', 'the host']]) { await pick(who.page, b); await pick(who.page, l); await who.page.evaluate(() => window.__game.closeMenu && window.__game.closeMenu()); await wait(1500); const s = await seen(other.page); check(`${name} dresses, the friend sees it`, s[0] === b && s[1] === l, JSON.stringify(s)); check(`and ${name} keeps it on`, (await worn(who.page)).join() === [b, l].join()); }
    await J.page.evaluate(() => { window.__game.openMenu('clothingchest'); [...document.querySelectorAll('.mi')].find((b) => b.textContent.includes('whole Imu set')).click(); window.__game.closeMenu && window.__game.closeMenu(); }); await wait(2000);
    const set = await H.page.evaluate(() => ([...window.__game.mates.values()][0].sprite.look.wear || []).slice(3).join()); check('the friend sees the whole Imu set', set === 'imu_crown,imu_cape,imu_skirt,imu_bands,imu_tail', set);
    check('no errors on the guest', !J.errors.length, J.errors.join(' | '));
  }
  check('no errors in the game', !H.errors.length, H.errors.join(' | '));
  await browser.close(); S.close(); console.log(failed ? `${failed} failed` : 'all passed'); process.exit(failed ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
