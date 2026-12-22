// node tools/check_sabaody.js: is the map data of Sabaody complete and without contradictions?
'use strict';
global.window = {}; require('../sabaody-data.js');
const S = window.SABAODY, bad = [], ok = (v, t) => { if (!v) bad.push(t); };
ok(S.GROVES.length === 79, 'there must be 79 groves');
S.GROVES.forEach((g, i) => { ok(g.n === i + 1, `grove ${i + 1}: wrong number`); ok(g.district, `grove ${g.n}: no district`); ok(g.section, `grove ${g.n}: no section`);
  const D = Object.values(S.DISTRICTS).filter((d) => g.n >= d.from && g.n <= d.to).length, E = Object.values(S.SECTIONS).filter((s) => s.groves.some(([a, b]) => g.n >= a && g.n <= b)).length;
  ok(D === 1, `grove ${g.n}: in ${D} districts`); ok(E === 1, `grove ${g.n}: in ${E} sections`); ok(g.section && S.SECTIONS[g.section].district === g.district, `grove ${g.n}: its section is in another district`); });
for (const [k, s] of Object.entries(S.SECTIONS)) for (const l of s.links) ok(S.SECTIONS[l] && S.SECTIONS[l].links.includes(k), `${k} → ${l}: no way back`);
const seen = new Set(['sab-shore']), todo = ['sab-shore']; while (todo.length) for (const l of S.SECTIONS[todo.pop()].links) if (S.SECTIONS[l] && !seen.has(l)) { seen.add(l); todo.push(l); }
ok(seen.size === Object.keys(S.SECTIONS).length, 'some sections cannot be reached');
const F = Object.keys(S.SECTIONS).filter((k) => S.SECTIONS[k].first), r = new Set([F[0]]), q = [F[0]]; while (q.length) for (const l of S.SECTIONS[q.pop()].links) if (F.includes(l) && !r.has(l)) { r.add(l); q.push(l); }
ok(r.size === F.length, 'the main route needs a section that is not in the first version');
for (const [n, id] of [[1, 'auction'], [8, 'hounds'], [13, 'bar'], [27, 'port'], [33, 'dome'], [66, 'base']]) ok(S.grove(n).landmark && S.grove(n).landmark.id === id && S.grove(n).landmark.sure, `grove ${n}: landmark ${id} is missing`);
for (const [k, d] of Object.entries(S.DISTRICTS)) console.log(k.padEnd(10), S.GROVES.filter((g) => g.district === k).length, 'groves', `${d.from}-${d.to}`);
console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : `OK: 79 groves, ${Object.keys(S.SECTIONS).length} sections, ${Object.keys(S.LANDMARKS).length} landmarks`); process.exitCode = bad.length ? 1 : 0;
