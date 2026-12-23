// node tools/check_sabaody.js: is the map data of Sabaody complete and without contradictions?
// problems(S, text) can also be called by tests: S = the data, text = the file as written (JavaScript hides a repeated key, the text does not)
'use strict';
const RULES = { lawless: [1, 29], amusement: [30, 39], tourist: [40, 49], shipyard: [50, 59], marine: [60, 69], hotel: [70, 79] }; // from the roadmap
const FIXED = { 1: 'auction', 8: 'hounds', 13: 'bar', 27: 'port', 33: 'dome', 66: 'base' }; // the six established landmarks: these and no others may be `sure`
// what the map of the archipelago says. The data must agree with it, not the other way round
const CROSSINGS = ['0-10', '0-50', '0-60', '0-70', '10-20', '10-30', '10-50', '10-70', '20-30', '20-70', '30-40', '40-50', '50-60', '60-70'];
const LIES = [[30, 'west', 40], [30, 'north', 40], [50, 'south', 40], [50, 'east', 10], [50, 'east', 0], [60, 'south', 0], [60, 'south', 50], [70, 'west', 0], [70, 'west', 10], [70, 'south', 20], [20, 'west', 30], [20, 'west', 10], [10, 'south', 30], [0, 'south', 10], [10, 'west', 40], [60, 'south', 70]];
const SIDE = { west: [-1, 0], east: [1, 0], north: [0, -1], south: [0, 1] };
// size(id) = [width, height] of a section already built, or null
function geography(S, size = () => null) {
  const bad = [], ok = (v, t) => { if (!v) bad.push(t); }, all = Object.keys(S.SECTIONS), key = (a, b) => [a, b].sort((p, q) => p - q).join('-'), drawn = S.BRIDGES.map(([a, b]) => key(a, b));
  for (const c of CROSSINGS) ok(drawn.includes(c), `the crossing ${c} of the map is missing`); for (const c of drawn) ok(CROSSINGS.includes(c), `the crossing ${c} is not on the map`); ok(new Set(drawn).size === drawn.length, 'a crossing is written twice');
  for (const [a, side, b] of LIES) { const d = [S.CHART[a][0] - S.CHART[b][0], S.CHART[a][1] - S.CHART[b][1]]; ok(d[0] * SIDE[side][0] + d[1] * SIDE[side][1] > 0, `groves ${a} must lie ${side} of groves ${b}`); }
  for (const k of all) for (const l of S.SECTIONS[k].links) if (S.SECTIONS[l]) ok(S.kind(k, l), `${k} → ${l}: the map has no crossing between their groves`);
  for (const [a, b] of S.BRIDGES) { const A = all.filter((k) => S.rounds(k).includes(a)), B = all.filter((k) => S.rounds(k).includes(b)); ok(A.some((k) => B.some((l) => k === l || S.SECTIONS[k].links.includes(l))), `the crossing ${key(a, b)} of the map is used by no section`); }
  const dir = (a, b) => { const p = S.spot(a), q = S.spot(b), n = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / n, (q[1] - p[1]) / n]; };
  for (const d of S.DOORS) { if (!d.walk || !S.SECTIONS[d.from] || !S.SECTIONS[d.to]) continue; const Z = size(d.from); if (!Z) continue; const v = [d.x / Z[0] * 2 - 1, d.y / Z[1] * 2 - 1], out = Math.abs(v[0]) > Math.abs(v[1]) ? [Math.sign(v[0]), 0] : [0, Math.sign(v[1])], t = dir(d.from, d.to); ok(out[0] * t[0] + out[1] * t[1] > .6, `door ${d.id}: it leaves on the wrong side, ${d.to} lies the other way`); }
  return bad;
}
function problems(S, text = '') {
  const bad = [], ok = (v, t) => { if (!v) bad.push(t); }, twice = (L) => [...new Set(L.filter((v, i) => L.indexOf(v) !== i))], grove = (n) => Number.isInteger(n) && n >= 1 && n <= 79;
  ok(S.GROVES.length === 79, 'there must be 79 groves'); S.GROVES.forEach((g, i) => ok(g.n === i + 1, `position ${i + 1} holds grove ${g.n}`));
  ok(Object.keys(S.DISTRICTS).length === 6, 'there must be six districts'); for (const [k, [a, b]] of Object.entries(RULES)) ok(S.DISTRICTS[k] && S.DISTRICTS[k].from === a && S.DISTRICTS[k].to === b, `${k}: must hold groves ${a}-${b}`);
  for (const g of S.GROVES) {
    const D = Object.keys(S.DISTRICTS).filter((k) => g.n >= S.DISTRICTS[k].from && g.n <= S.DISTRICTS[k].to), E = Object.keys(S.SECTIONS).filter((k) => S.SECTIONS[k].groves.some(([a, b]) => g.n >= a && g.n <= b));
    ok(D.length === 1 && D[0] === g.district, `grove ${g.n}: in ${D.length} districts`); ok(E.length === 1 && E[0] === g.section, `grove ${g.n}: in ${E.length} sections`); if (E.length === 1) ok(S.SECTIONS[E[0]].district === g.district, `grove ${g.n}: its section is in another district`);
  }
  for (const [k, s] of Object.entries(S.SECTIONS)) {
    ok(S.DISTRICTS[s.district], `${k}: unknown district ${s.district}`); ok(s.groves.length, `${k}: no groves`); for (const [a, b] of s.groves) ok(grove(a) && grove(b) && a <= b, `${k}: groves ${a}-${b} do not exist`);
    for (const l of twice(s.links)) bad.push(`${k} → ${l}: the same bridge twice`); ok(!s.links.includes(k), `${k}: a bridge to itself`); for (const l of s.links) ok(S.SECTIONS[l], `${k} → ${l}: no such section`); for (const l of s.links) if (S.SECTIONS[l]) ok(S.SECTIONS[l].links.includes(k), `${k} → ${l}: no way back`);
  }
  const walk = (keys) => { const seen = new Set([keys[0]]), todo = [keys[0]]; while (todo.length) for (const l of S.SECTIONS[todo.pop()].links) if (keys.includes(l) && !seen.has(l)) { seen.add(l); todo.push(l); } return seen.size === keys.length; }, all = Object.keys(S.SECTIONS);
  ok(walk(all), 'some sections cannot be reached'); ok(walk(all.filter((k) => S.SECTIONS[k].first)), 'the main route needs a section that is not in the first version');
  for (const [n, L] of Object.entries(S.LANDMARKS)) { ok(grove(+n), `landmark ${L.id}: grove ${n} does not exist`); ok(typeof L.sure === 'boolean', `landmark ${L.id}: say if it is sure`); ok(!L.sure || FIXED[n] === L.id, `landmark ${L.id}: not confirmed by the roadmap, it cannot be sure`); }
  for (const [n, id] of Object.entries(FIXED)) { const L = S.LANDMARKS[n]; ok(L && L.id === id && L.sure && S.GROVES[n - 1].landmark === L, `grove ${n}: the landmark ${id} is missing`); }
  const names = [...Object.values(S.LANDMARKS).map((l) => l.id), ...all, ...Object.keys(S.DISTRICTS), ...['PEOPLE', 'FOES', 'TRIGGERS', 'DOORS'].flatMap((t) => S[t].map((v) => v.id))]; for (const v of twice(names)) bad.push(`the id ${v} is used twice`);
  for (const t of ['PEOPLE', 'FOES', 'TRIGGERS']) for (const v of S[t]) ok(S.SECTIONS[v.section], `${t} ${v.id}: unknown section ${v.section}`);
  for (const d of S.DOORS) { const o = S.DOORS.find((q) => q.id === d.at); for (const k of [d.from, d.to]) ok(S.SECTIONS[k] || k === 'dawn', `door ${d.id}: unknown place ${k}`); if (S.SECTIONS[d.from] && S.SECTIONS[d.to]) ok(S.SECTIONS[d.from].links.includes(d.to), `door ${d.id}: the master map has no bridge from ${d.from} to ${d.to}`); ok(!d.at || (o && o.from === d.to && o.to === d.from), `door ${d.id}: no way back`); }
  for (const part of ['DISTRICTS', 'LANDMARKS', 'SECTIONS']) { const m = new RegExp(`const ${part} = \\{\\n([\\s\\S]*?)\\n  \\};`).exec(text); if (m) for (const v of twice([...m[1].matchAll(/^ {4}'?([\w-]+)'?:/gm)].map((q) => q[1]))) bad.push(`${part}: the key ${v} is written twice`); }
  return bad;
}
module.exports = { problems, geography };
if (require.main === module) {
  global.window = {}; const file = require.resolve('../sabaody-data.js'); require(file); const S = window.SABAODY, SIZE = { 'sab-shore': [112, 72], 'sab-tourist': [120, 80], 'sab-road': [84, 58], 'sab-grove13': [124, 112] }, bad = [...problems(S, require('fs').readFileSync(file, 'utf8')), ...geography(S, (id) => SIZE[id])];
  for (const [k, d] of Object.entries(S.DISTRICTS)) console.log(k.padEnd(10), S.GROVES.filter((g) => g.district === k).length, 'groves', `${d.from}-${d.to}`);
  for (const [k, s] of Object.entries(S.SECTIONS)) console.log(k.padEnd(12), s.links.map((l) => `${l.slice(4)}${S.kind(k, l) === 'split' ? ' (same round, cut for gameplay)' : ''}`).join(', ')); const B = Object.values(S.SECTIONS).reduce((n, s) => n + s.links.length, 0) / 2, L = Object.values(S.LANDMARKS);
  console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : `OK: 79 groves, ${Object.keys(S.SECTIONS).length} sections, ${B} bridges with a way back, ${L.filter((l) => l.sure).length} established landmarks, ${L.filter((l) => !l.sure).length} unconfirmed`); process.exitCode = bad.length ? 1 : 0;
}
