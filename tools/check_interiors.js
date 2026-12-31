// the insides of quest 2: furniture stands on a floor, clear of everything that can be used or fought, and every floor can still be walked to
'use strict';
require('./load.js');
const fs = require('fs'), { T, TS } = PLACES;
const q2 = fs.readFileSync(__dirname + '/../quest2.js', 'utf8'), fights = fs.readFileSync(__dirname + '/../quest2-fights.js', 'utf8');
const spots = [];
for (const m of q2.matchAll(/(\w+): \{ place: '(q2-\w+)', x: ([\d.]+), y: ([\d.]+) \}/g)) spots.push([m[2], m[1], +m[3], +m[4]]);
for (const line of q2.split('\n')) { const m = line.match(/^\s*'(q2-\w+)': \{ (\w+: \[.*) \},?$/); if (m) for (const c of m[2].matchAll(/(\w+): \[([\d.]+), ([\d.]+)\]/g)) spots.push([m[1], 'company ' + c[1], +c[2], +c[3]]); }
for (const m of fights.matchAll(/(\w+): \{ place: '(q2-\w+)', who: \[(.*)\] \}/g)) for (const w of m[3].matchAll(/'q2_\w+', ([\d.]+), ([\d.]+)/g)) spots.push([m[2], 'foe ' + m[1], +w[1], +w[2]]);
let ok = 0, bad = 0; const check = (c, t) => { if (c) ok++; else { bad++; console.log('FAIL ' + t); } };
for (const id of ['q2-theatre', 'q2-house', 'q2-root', 'q2-floor']) {
  const M = PLACES.get(id), at = (x, y) => (x < 0 || y < 0 || x >= M.w || y >= M.h ? T.WALL : M.tiles[y * M.w + x]), open = (x, y) => at(x, y) === T.FLOOR;
  const seen = new Uint8Array(M.w * M.h), todo = [[Math.floor(M.spawn.x / TS), Math.floor(M.spawn.y / TS)]]; check(open(...todo[0]), id + ': the spawn is on a floor');
  while (todo.length) { const [x, y] = todo.pop(); if (!open(x, y) || seen[y * M.w + x]) continue; seen[y * M.w + x] = 1; todo.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]); }
  let lost = 0; for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (open(x, y) && !seen[y * M.w + x]) lost++;
  check(!lost, `${id}: ${lost} floor tiles cut off by furniture`);
  const near = (px, py) => { for (let y = 0; y < M.h; y++) for (let x = 0; x < M.w; x++) if (seen[y * M.w + x] && Math.hypot(x + .5 - px, y + .5 - py) <= 1.9) return true; return false; };
  for (const [p, name, x, y] of spots) if (p === id) { check(near(x, y), `${id}: ${name} at ${x},${y} cannot be reached`); if (/company|foe/.test(name)) check(open(Math.floor(x), Math.floor(y)), `${id}: ${name} at ${x},${y} stands in something`); }
}
console.log(`${ok} checks passed, ${bad} failed (${spots.length} spots)`); process.exit(bad ? 1 : 0);
