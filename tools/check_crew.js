// node tools/check_crew.js : the book of who is where (crew.js), alone. Nobody is ever in two places, and every place with somebody in it has exactly one keeper who is really there
'use strict';
global.window = global; require('../crew.js'); let ok = 0; const bad = [], T = (n, v) => { if (v) ok++; else bad.push(n); }, b = CREW.book();
b.move(0, 'a'); b.move(1, 'a'); b.move(2, 'b'); T('the host keeps the place where he is', b.keeper('a') === 0); T('a guest alone keeps theirs', b.keeper('b') === 2); b.move(3, 'b'); T('first come goes on', b.keeper('b') === 2);
const c = b.move(2, null); T('leaving is told to that place only', c.join() === 'b' && b.keeper('b') === 3 && b.at(2) === null); b.move(2, 'a'); T('arriving takes nothing over', b.keeper('a') === 0); b.move(0, null); T('the host leaves: a guest goes on', b.keeper('a') === 1);
b.move(0, 'b'); T('the host arrives and only follows', b.keeper('b') === 3); T('one place each', b.here('a').join() === '1,2' && b.here('b').join() === '3,0'); T('a silent keeper is replaced', b.pass('b') && b.keeper('b') === 0);
b.leave(0); b.leave(3); b.move(5, 'z'); T('alone and silent stays', !b.pass('z') && b.keeper('z') === 5); b.leave(5); T('an empty place has no keeper', b.keeper('z') === null && !b.here('z').length);
let good = true; const P = ['a', 'b', 'c', 'd', null]; b.clear();
for (let i = 0; i < 20000; i++) {
  const id = Math.random() * 5 | 0, r = Math.random(); if (r < .05) b.leave(id); else if (r < .1) b.pass(P[Math.random() * 4 | 0]); else b.move(id, P[Math.random() * 5 | 0]);
  for (const p of P.slice(0, 4)) { const L = b.here(p), k = b.keeper(p); if (L.length ? !L.includes(k) : k !== null) good = false; } const all = P.slice(0, 4).flatMap((p) => b.here(p)); if (new Set(all).size !== all.length) good = false;
}
T('20000 random journeys of five pirates', good); console.log(bad.length ? 'PROBLEMS\n' + bad.join('\n') : `OK: ${ok} rules hold`); process.exitCode = bad.length ? 1 : 0;
