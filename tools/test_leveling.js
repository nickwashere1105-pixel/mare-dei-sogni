// node tools/test_leveling.js — the price of a level, and the one-time reset of pirates who levelled at the old prices (progression.js). No browser needed.
'use strict';
global.window = { CC: { ATTRS: ['vit', 'end', 'str', 'dex', 'tec', 'wil'].map((id) => ({ id })) } };
require('../progression.js');
const P = window.PROG; let bad = 0;
const check = (name, ok, more = '') => { console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '  ' + more)); if (!ok) bad++; };
const CR = Object.fromEntries(P.ATTRS.map((a) => [a.id, { total: 8 }]));
const reach = (berry) => { let l = 1; while (l < 100 && berry >= P.costFor(l)) berry -= P.costFor(l++); return l; };
check('quest 1 (3,700 Berry) ends at level 4', reach(3700) === 4, reach(3700));
check('with the fights of quest 1 still level 4', reach(4500) === 4, reach(4500));
check('both quests stay within level 6', reach(9000) <= 6, reach(9000));
console.log('      cost to 10 / 20 / 50 / 100:', [10, 20, 50, 100].map((l) => P.costRange(1, l - 1)).join(' / '));
const old = () => P.sanitize({ v: 1, bought: { vit: 8, dex: 6, str: 1 } }, CR);
let r = old(); let q = P.fairReset(r, { quest1: true });
check('level 16 after quest 1 goes back to 4', P.levelOf(r) === 4 && q.from === 16 && q.to === 4, JSON.stringify([r, q]));
check('the three points stay where most were', r.bought.vit === 2 && r.bought.dex === 1, JSON.stringify(r.bought));
// old price of levels 4..15: what 1→16 cost (3,135) less what 1→4 cost (200)
check('the Berry of the levels taken comes back', q.refund === 2940, q.refund);
r = old(); q = P.fairReset(r, {}); check('with no quest done: level 1, all Berry back', P.levelOf(r) === 1 && q.refund === 3135, JSON.stringify(q));
r = old(); q = P.fairReset(r, { quest1: true, quest2: true }); check('after quest 2: level 6', P.levelOf(r) === 6, P.levelOf(r));
r = P.sanitize({ v: 1, bought: { vit: 2 } }, CR); check('a low pirate is left alone', P.fairReset(r, { quest1: true }) === null && P.levelOf(r) === 3);
check('a record is now marked as the new prices', old().v === 2);

// ---- in the game: an old save is reset once, a level is bought at the new price (needs Playwright) ----
(async () => {
  let chromium; try { ({ chromium } = require('playwright')); } catch (e) { return console.log('no Playwright: the game part is skipped'), process.exit(bad ? 1 : 0); }
  const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '..');
  const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2' };
  const s = http.createServer((q, r) => { const f = path.join(ROOT, q.url.split('?')[0]); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
  await new Promise((ok) => s.listen(0, '127.0.0.1', ok));
  const browser = await chromium.launch(), page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage(), errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const wait = (ms) => new Promise((q) => setTimeout(q, ms)), go = async () => { await page.waitForFunction(() => window.__game); await wait(1500); };
  await page.goto(`http://127.0.0.1:${s.address().port}/game.html`); await go();
  const read = () => page.evaluate(() => ({ lv: window.GAME.level(), coins: window.GAME.inv.coins, v: JSON.parse(localStorage.getItem('mds.save.v1')).prog.v }));
  // write the save as the game wrote it before: prog v 1, level 16, quest 1 paid out
  await page.evaluate(() => { window.GAME.inv.earn(100, 'test'); }); await wait(600);
  await page.addInitScript(() => { if (sessionStorage.getItem('old')) return; sessionStorage.setItem('old', '1'); const q = JSON.parse(localStorage.getItem('mds.save.v1')); if (!q) return; q.prog = { v: 1, bought: { vit: 8, dex: 6, str: 1 } }; q.inv.coins = 500; localStorage.setItem('mds.save.v1', JSON.stringify(q)); localStorage.setItem(`mds.quest1.v1:${q.owner}:mine`, JSON.stringify({ paid: { done: 1 } })); });
  await page.reload(); await go(); await wait(2000);
  const toast = await page.evaluate(() => document.querySelector('#toast').textContent);
  let a = await read(); check('old save: level 4, Berry back, marked v 2', a.lv === 4 && a.coins === 3440 && a.v === 2, JSON.stringify(a));
  check('and the pirate is told', /level 4 \(from 16\)/.test(toast), toast);
  const bag = () => page.evaluate(() => { const q = JSON.parse(localStorage.getItem('mds.save.v1')); return { pass: q.pass, coins: q.inv.coins, n: q.inv.items.reduce((t, e) => t + e.qty, 0) }; });
  await wait(2500); const p1 = await bag(), said = await page.evaluate(() => document.querySelector('#toast').textContent);
  check('the level pass pays an old save up to its level, and says so', p1.pass === 4 && /^Level pass: /.test(said), JSON.stringify([p1, said]));
  await page.reload(); await go(); const b = await read(); check('loading again changes nothing', b.lv === 4 && b.coins === 3440, JSON.stringify(b));
  await wait(2000); const p2 = await bag(); check('and the pass is not paid twice', JSON.stringify(p2) === JSON.stringify(p1), JSON.stringify([p1, p2]));
  const r = await page.evaluate(() => window.GAME.levelUp({ vit: 1 }));
  check('level 5 costs the new price', r.ok && r.cost === window_cost(4), JSON.stringify(r));
  await page.evaluate(() => { const q = JSON.parse(localStorage.getItem('mds.save.v1')); sessionStorage.setItem('two', q.owner); });
  await page.addInitScript(() => { const o = sessionStorage.getItem('two'); if (!o || sessionStorage.getItem('done2')) return; sessionStorage.setItem('done2', '1'); const q = JSON.parse(localStorage.getItem('mds.save.v1')); q.prog = { v: 1, bought: { vit: 15 } }; localStorage.setItem('mds.save.v1', JSON.stringify(q)); localStorage.setItem(`mds.quest2.v1:${o}:mine`, JSON.stringify({ paid: { pay: 1 }, seen: {} })); });
  await page.reload(); await go(); const c = await read(); check('after quest 2 the fair level is 6', c.lv === 6, JSON.stringify(c));
  check('no errors in the game', !errors.length, errors.join(' | '));
  await browser.close(); s.close(); console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
})();
function window_cost(l) { return window.PROG.costFor(l); }
