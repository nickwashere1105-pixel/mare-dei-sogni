// node tools/check_shops.js [hours] : are the tables of shops.js right, and what do the shops of Sabaody put out over time?
'use strict';
global.window = global; global.PX = { ICONS: {} }; for (const f of ['combat-data', 'places', 'items', 'shops', 'materials', 'kitchen', 'sabaody-data']) require(`../${f}.js`);
for (const q of SABAODY.SHOPS) SHOPS.add({ id: q.id, category: q.category, ...(q.refresh ? { refresh: q.refresh } : {}) });
const bad = SHOPS.check(), W = { flag: () => false, taken: () => false }, N = 100000, D = ITEMS.DB; let L = SHOPS.ids();
for (const id of L) { const s = SHOPS.get(id), n = {}; let size = 0; for (let w = 0; w < N; w++) { const g = SHOPS.generate(s, w, 'check', W), v = g.find((q) => q.star); size += g.length; if (v) n[D[v.id].rarity] = (n[D[v.id].rarity] || 0) + 1; if (g.some((q) => q.legend)) bad.push(`${id}: a blade with a name, and no flag is set`); if (g.some((q) => q.qty < 1)) bad.push(`${id}: an empty place in a new stock`); if (g.filter((q) => q.star).length > 1) bad.push(`${id}: two rarities in one restock`); }
  console.log(id.padEnd(14), `${(size / N).toFixed(1)} things on the counter,`, ['rare', 'epic', 'legendary', 'mythical'].map((r) => `${r} ${((n[r] || 0) / N * 100).toFixed(2)}%`).join(', '), `· every ${s.refresh} h`); }
console.log(bad.length ? 'PROBLEMS\n' + [...new Set(bad)].join('\n') : `OK: ${L.length} shops, ${Object.keys(SHOPS.PRICE).length} prices, ${Object.keys(SHOPS.LEGENDS).length} weapons with a name, all still with their owners`); process.exitCode = bad.length ? 1 : 0;
