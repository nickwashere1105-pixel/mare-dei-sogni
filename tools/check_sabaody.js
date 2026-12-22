// node tools/check_sabaody.js: is the map data of Sabaody complete and without contradictions?
// problems(S, text) can also be called by tests: S = the data, text = the file as written (JavaScript hides a repeated key, the text does not)
'use strict';
const RULES = { lawless: [1, 29], amusement: [30, 39], tourist: [40, 49], shipyard: [50, 59], marine: [60, 69], hotel: [70, 79] }; // from the roadmap
const FIXED = { 1: 'auction', 8: 'hounds', 13: 'bar', 27: 'port', 33: 'dome', 66: 'base' }; // the six established landmarks: these and no others may be `sure`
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
module.exports = { problems };
if (require.main === module) {
  global.window = {}; const file = require.resolve('../sabaody-data.js'); require(file); const S = window.SABAODY, bad = problems(S, require('fs').readFileSync(file, 'utf8'));
  for (const [k, d] of Object.entries(S.DISTRICTS)) console.log(k.padEnd(10), S.GROVES.filter((g) => g.district === k).length, 'groves', `${d.from}-${d.to}`);
  const B = Object.values(S.SECTIONS).reduce((n, s) => n + s.links.length, 0) / 2, L = Object.values(S.LANDMARKS);
  console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : `OK: 79 groves, ${Object.keys(S.SECTIONS).length} sections, ${B} bridges with a way back, ${L.filter((l) => l.sure).length} established landmarks, ${L.filter((l) => !l.sure).length} unconfirmed`); process.exitCode = bad.length ? 1 : 0;
}
