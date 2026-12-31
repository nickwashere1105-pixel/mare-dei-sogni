// node tools/check_story.js: the rules of the first quest, without a browser
'use strict';
const D = require('../story-data.js'), C = require('../story-core.js');
let n = 0, bad = 0; const ok = (v, t) => { n++; if (!v) { bad++; console.log('WRONG', t); } };
const S = C.fresh(), at = () => C.at(S), ev = (t, id) => C.apply(S, { t, id });
ok(!ev('do', 'rope') && at() === 'meet', 'a clue before Den was asked'); ev('do', 'den'); ok(at() === 'clues', 'accept');
ev('do', 'snail'); ev('do', 'snail'); ev('do', 'log'); ok(at() === 'clues', 'two clues are not three'); ev('do', 'rope'); ok(at() === 'report', 'three clues, any order');
ev('do', 'den'); ok(at() === 'valves', 'report');
ok(ev('valve', 1).wrong && S.miss === 1 && S.v3 === 0, 'a wrong valve resets'); ev('valve', 0); ok(!ev('valve', 0) && S.v3 === 1, 'a turned valve stays'); ok(ev('valve', 2).wrong && S.v3 === 0, 'wrong in the middle');
ev('valve', 0); ev('valve', 1); ok(ev('valve', 2).opened && at() === 'enter', 'one, two, three'); ok(!ev('valve', 0), 'open stays open');
ev('enter', 'q1-hold'); ok(at() === 'confront', 'enter'); ev('scene', 'crew'); ok(!ev('won', 'boss') && at() === 'crew', 'only the crew fight is running'); ev('won', 'crew'); ev('scene', 'boss'); ev('won', 'boss'); ev('scene', 'fallen'); ok(at() === 'recover', 'both fights');
ev('do', 'frag'); ok(at() === 'recover', 'pin still missing'); ev('do', 'pin'); ok(at() === 'return', 'pin and map'); ev('do', 'den'); ok(at() === 'done' && !ev('do', 'den'), 'done once');
for (const f of D.FLAGS) { ok(ev('flag', f), 'flag ' + f); ok(!ev('flag', f), 'flag only once ' + f); } ok(!ev('flag', 'nonsense'), 'unknown flag');
ok(JSON.stringify(C.clean(JSON.parse(JSON.stringify(S)))) === JSON.stringify(S), 'a save reads back the same'); ok(C.clean({ v: 9, s: 4 }).s === 0 && C.clean({ v: 1, s: 999 }).s === C.N, 'a strange save');
const named = Object.entries(D.CAST).filter(([k]) => !['den', 'voice', 'log', 'paper'].includes(k)).map(([, v]) => v); ok(named.every((v) => /^(Salvage |Dockworker [AB]$)/.test(v)), 'only Den has a name');
console.log(bad ? `${bad} of ${n} checks failed` : `OK: ${n} checks`); process.exitCode = bad ? 1 : 0;
