// node tools/check_levelpass.js: the level pass (levelpass-data.js). No browser needed.
'use strict';
require('./load.js'); require('../data.js'); require('../levelpass-data.js');
const P = window.LEVELPASS, DB = window.ITEMS.DB, CC = window.CC;
let bad = 0; const check = (name, ok, more = '') => { console.log((ok ? 'ok    ' : 'FAIL  ') + name + (ok ? '' : '  ' + more)); if (!ok) bad++; };
const all = [], wrong = [];
for (const g of CC.STYLE_GROUPS) for (const s of g.styles) for (const p of CC.PROFESSIONS) for (let l = 2; l <= 100; l++) {
  const rw = P.at(l, { group: g.id, style: s.id, prof: p.id }); if (!rw.length) wrong.push(`nothing at ${l} ${s.id} ${p.id}`);
  for (const r of rw) if (typeof r !== 'number') all.push(r[0]);
}
check('every style and profession has a reward at every level from 2 to 100', !wrong.length, wrong.slice(0, 5).join(' · '));
const ids = [...new Set(all)], missing = ids.filter((id) => !DB[id]);
check('every id exists', !missing.length, missing.join(' '));
check('nothing legendary or mythical', ids.every((id) => DB[id] && !/legend|myth/.test(DB[id].rarity)), ids.filter((id) => DB[id] && /legend|myth/.test(DB[id].rarity)).join(' '));
check('every style group has its three rewards', CC.STYLE_GROUPS.every((g) => (P.STYLE[g.id] || []).length === 3));
check('every profession has its three rewards', CC.PROFESSIONS.every((p) => (P.ROLE[p.id] || []).length === 3));
const who = { group: 'swords', style: 'oneblade', prof: 'nav' };
check('the tracks go in turn, over the milestones', JSON.stringify([2, 4, 6, 8, 12, 3, 5, 9].map((l) => P.at(l, who)[0])) === JSON.stringify([['ironingot', 3], ['stamtonic', 2], ['steelplate', 1], ['ironingot', 3], ['stamtonic', 2], 300, ['rope', 4], 300]));
check('level 30: the great blade has the mace', P.at(30, { group: 'swords', style: 'heavy', prof: 'nav' })[0][0] === 'alvidamace' && P.at(30, who)[0][0] === 'kitetsu');
const sum = (a, b) => { const m = new Map(a.items); for (const [k, n] of b.items) m.set(k, (m.get(k) || 0) + n); return JSON.stringify([a.coins + b.coins, [...m].sort()]); }, whole = P.owed(1, 100, who);
check('paid in two goes is the same as in one: no level twice', sum(P.owed(1, 37, who), P.owed(37, 100, who)) === sum(whole, { coins: 0, items: [] }));
const none = P.owed(40, 40, who), down = P.owed(40, 12, who);
check('a level already paid pays nothing, also after going back down', !none.coins && !none.items.length && !down.coins && !down.items.length);
console.log(bad ? bad + ' failed' : 'all passed'); process.exit(bad ? 1 : 0);
