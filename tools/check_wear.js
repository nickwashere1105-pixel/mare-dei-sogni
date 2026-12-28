// Every piece of equipment must be seen on the pirate who wears it. This paints them all, one by one, on the pirate and on the bodies of the Devil Fruits, and counts pixels.
// node tools/check_wear.js        (a few seconds)
'use strict';
const fs = require('fs'), path = require('path'), at = (f) => path.join(__dirname, '..', f);
// a page made of nothing: canvases that remember the last picture they were given
const DOES = new Set('clearRect fillRect drawImage save restore translate scale rotate beginPath closePath moveTo lineTo arc rect ellipse fill stroke clip setTransform createRadialGradient createLinearGradient fillText measureText'.split(' '));
let film = null; const mk = () => ({ width: 0, height: 0, style: {}, getContext() { const g = { canvas: this, createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }), putImageData: (im) => { film = { width: im.width, height: im.height, data: im.data.slice() }; }, getImageData: (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) }; return new Proxy(g, { get: (o, k) => (k in o ? o[k] : DOES.has(k) ? () => ({ addColorStop() {} }) : undefined), set: (o, k, v) => { if (k === 'fillStyle') { v = String(v).toLowerCase(); v = /^#[0-9a-f]{3}$/.test(v) ? '#' + [...v.slice(1)].map((c) => c + c).join('') : v; if (!/^#[0-9a-f]{6}$|^rgba?\(/.test(v)) return true; } o[k] = v; return true; } }); } });
global.ImageData = class { constructor(w, h) { this.width = w; this.height = h; this.data = new Uint8ClampedArray(w * h * 4); } };
global.document = { createElement: mk }; global.window = global; global.addEventListener = () => {};
<<<<<<< HEAD
for (const [f, k] of [['data', 'CC'], ['combat-data', 'COMBAT'], ['anims', 'ANIMS'], ['wear', 'WEAR'], ['sprite', 'PX'], ['wear-art', 'WEARART'], ['items', 'ITEMS'], ['materials', 'MATERIALS'], ['treasure-data', null], ['wear-outfits', null], ['neko', 'NEKO'], ['leopard', 'HYB'], ['quake', 'QUAKE'], ['seiryu', 'SEIRYU'], ['dragon', 'DRAGON']]) { require(at(f + '.js')); if (k && !global[k]) global[k] = global.window[k]; }
=======
for (const [f, k] of [['data', 'CC'], ['combat-data', 'COMBAT'], ['anims', 'ANIMS'], ['wear', 'WEAR'], ['sprite', 'PX'], ['wear-art', 'WEARART'], ['items', 'ITEMS'], ['materials', 'MATERIALS'], ['treasure-data', null], ['neko', 'NEKO'], ['leopard', 'HYB'], ['quake', 'QUAKE'], ['seiryu', 'SEIRYU'], ['dragon', 'DRAGON']]) { require(at(f + '.js')); if (k && !global[k]) global[k] = global.window[k]; }
for (const f of ['wear-hats']) require(at(f + '.js'));
>>>>>>> origin/claude/project-thread-3vhuli
const DB = ITEMS.DB, L = WEAR.LOOKS, SL = ITEMS.SLOTS; let bad = 0, n = 0; const ok = (v, m) => { n++; if (!v) { bad++; if (bad < 40) console.log('  ✗ ' + m); } };
const KIND = { weapon: () => 'weapon', armor: (d) => d.part, accessory: () => 'acc' }, all = Object.values(DB).filter((d) => KIND[d.cat] && d.id !== 'unarmed');

// ---------- the list: whoever can be worn has a look, and it belongs to the right place ----------
for (const d of all) ok(L[d.id] && L[d.id].slot === KIND[d.cat](d), `${d.id} (${d.name}) can be worn and has no look for its place`);
for (const id in L) ok(DB[id] || L[id].art, `the look "${id}" belongs to no item`); // the drawings of weapons stay for the new ones
{ const seen = new Map(); for (const id in L) { const { id: _, ...q } = L[id], k = JSON.stringify(q); ok(!seen.has(k), `${id} and ${seen.get(k)} look the same`); seen.set(k, id); } }
ok(JSON.stringify(WEAR.SLOTS) === JSON.stringify(SL.filter((s) => s.quick == null).map((s) => s.id)), 'the slots of wear.js are not the slots of items.js');

// ---------- the ordinary drawing ----------
const born = { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothColor: 0, acc: 'none' }, slotOf = (id) => (L[id].slot === 'weapon' ? 0 : L[id].slot === 'acc' ? 6 : WEAR.SLOTS.indexOf(L[id].slot)), base = [null, null, null, null, 'shirt', 'trousers', null, null], wearing = (id, i = slotOf(id)) => { const w = [...base]; w[i] = id; return w; };
const who = (row, kind, more = {}) => ({ race: 'human', gender: 'masc', body: 'avg', age: 'adult', style: 'boxer', look: WEAR.dress(born, row, DB), weapon: kind, ...more });
const flat = (row, kind, dir, pose, t = 0, more) => { film = null; PX.place(mk().getContext('2d'), PX.paint(who(row, kind, more), { dir, pose, t, clip: 'light0', u: 1.4 }), { x: 0, y: 0 }); return new Uint32Array(film.data.slice().buffer); };
const apart = (a, b) => { let k = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) k++; return k; };
const POSES = [['idle', 0], ['walk', 260], ['run', 200], ['attack', 0]], few = {};
const plain2 = {}; for (let dir = 0; dir < 4; dir++) for (const [p, t] of POSES) plain2[dir + p] = flat(base, 'unarmed', dir, p, t);
const pics = {}; for (const d of all) {
  if (!L[d.id]) continue; const row = wearing(d.id), kind = d.cat === 'weapon' ? d.kind : 'unarmed', same = d.id === 'shirt' || d.id === 'trousers', bare = same ? base.map((v) => (v === d.id ? null : v)) : base, P = []; let seen = 0, most = 0, sides = 0;
  for (let dir = 0; dir < 4; dir++) { let side = 0; for (const [p, t] of POSES) { const a = flat(row, kind, dir, p, t), b = same ? flat(bare, 'unarmed', dir, p, t) : plain2[dir + p], k = apart(a, b); if (p === 'idle') P.push(a); if (k > 1) seen++; side = Math.max(side, k); most = Math.max(most, k); } if (side > 1) sides++; }
  ok(most >= 5, `${d.id}: the ordinary drawing changes by ${most} pixels only`); ok(sides >= 2, `${d.id}: it is seen from ${sides} side only`); few[d.id] = most;
  pics[d.id] = { P, slot: L[d.id].slot }; }
// two different things never give the same picture
{ const I = Object.keys(pics); for (let i = 0; i < I.length; i++) for (let j = i + 1; j < I.length; j++) { const a = pics[I[i]], b = pics[I[j]]; if (a.slot !== b.slot) continue; ok(a.P.some((p, k) => apart(p, b.P[k]) > 1), `${I[i]} and ${I[j]} cannot be told apart`); } }

// ---------- the bodies of Neko, Gura and Seiryu ----------
// claws and fists: the human forms while they move (NEKO.draw). leopard, dragon: the hybrids, with painters of their own: clothes tear, but nothing that is worn disappears. Weapons wait on the back and at the hip, or are in the hand; the iron of a boxer is on the fists of Gura and Seiryu, at the belt of the others (game.js)
require(at('chunk.js')); global.CHUNK = global.window.CHUNK; delete require.cache[require.resolve(at('wear-hats.js'))]; require(at('wear-hats.js')); // the clothes files again, now with big pixels to paint on // the big pixels: the leopard is painted on them. Loaded only here, so the ordinary drawing above is measured as before
const FORMS = { claws: [NEKO, {}], fists: [NEKO, { fist: 1 }], leopard: [HYB, { k: 1 }], dragon: [DRAGON, { part: DRAGON.PART(1) }] };
const body = (form, row, dir, kind, held, more, mode = 'alert', t = 0) => { film = null; const [F, x] = FORMS[form], st = { S: 1, t, a: 0, fer: 0, acc: 0 }, bare = kind === 'unarmed' || kind === 'knuckles', s = who(row, held && !bare ? kind : 'unarmed', { ...more, ...(F === NEKO ? {} : { form: 'hybrid', hung: true }), stow: held || bare ? null : kind, iron: form === 'fists' && kind === 'knuckles' }); F.draw(mk().getContext('2d'), { x: 0, y: 0, z: 0, vx: 0, vy: 0 }, F.stance(mode, t, st), PX.parts(s, { dir, pose: 'idle', t: 0 }, 0), { dir, a: [Math.PI / 2, 0, -Math.PI / 2, Math.PI][dir], S: 1, lv: 0, now: 1000, weapon: held && !bare, ...x }); return new Uint32Array(film.data.slice().buffer); };
for (const form in FORMS) { const few = {}, shot = (row, kind = 'unarmed', held = false) => [0, 1, 2, 3].map((d) => body(form, row, d, kind, held)), P0 = shot(base), all2 = {};
  for (const d of all) { if (!L[d.id]) continue; const same = d.id === 'shirt' || d.id === 'trousers', arm = d.cat === 'weapon', q = shot(wearing(d.id), arm ? d.kind : 'unarmed'), z = same ? shot(base.map((v) => (v === d.id ? null : v))) : P0, most = Math.max(...q.map((v, i) => apart(v, z[i]))); ok(most >= 5, `${form}: ${d.id} changes ${most} pixels only`); few[d.id] = most; all2[d.id] = q; if (arm) { const h = Math.max(...shot(wearing(d.id), d.kind, true).map((v, i) => apart(v, P0[i]))); ok(h >= 5, `${form}: ${d.id} in the hand changes ${h} pixels only`); } }
  const I = Object.keys(all2); for (let i = 0; i < I.length; i++) for (let j = i + 1; j < I.length; j++) if (L[I[i]].slot === L[I[j]].slot) ok(all2[I[i]].some((v, k) => apart(v, all2[I[j]][k]) > 1), `${form}: ${I[i]} and ${I[j]} cannot be told apart`);
  console.log(`${form}, least visible: ${Object.entries(few).sort((a, b) => a[1] - b[1]).slice(0, 5).map(([k, v]) => `${k} ${v}`).join(', ')}`); }

// ---------- one slot never touches another ----------
const by = (s) => all.filter((d) => L[d.id] && L[d.id].slot === s).map((d) => d.id), R = ((s) => () => (s = s * 16807 % 2147483647) / 2147483647)(4242), pick = (a) => a[Math.floor(R() * a.length)], some = (a) => (R() < .25 ? null : pick(a)), swords = by('weapon').filter((id) => DB[id].kind === 'katana');
const any = () => [some(by('weapon')), some(by('weapon')), some(swords), some(by('head')), some(by('body')), some(by('legs')), some(by('acc')), some(by('acc'))]; let combos = 0;
for (let i = 0; i < 1500; i++) { const a = any(), k = Math.floor(R() * 8), b = [...a]; b[k] = any()[k]; const A = WEAR.of(WEAR.dress(born, a, DB)), B = WEAR.of(WEAR.dress(born, b, DB)); combos++;
  if (k !== 4) ok(JSON.stringify(A.body) === JSON.stringify(B.body), `changing ${WEAR.SLOTS[k]} changed the body`); if (k !== 5) ok(JSON.stringify(A.legs) === JSON.stringify(B.legs), `changing ${WEAR.SLOTS[k]} changed the legs`); if (k !== 3) ok(JSON.stringify(A.head) === JSON.stringify(B.head), `changing ${WEAR.SLOTS[k]} changed the head`); for (let q = 0; q < 3; q++) if (k !== q) ok(A.arms[q] === B.arms[q], `changing ${WEAR.SLOTS[k]} changed ${WEAR.SLOTS[q]}`);
  const list = (O) => [...O.neck, ...O.chest.map((e) => e.q), ...O.shoulder.map((e) => e.q), ...O.ear.map((e) => e.q), ...O.hip.map((e) => e.q), ...Object.values(O.hand), ...O.eyes, ...O.mouth, ...O.gloves].map((q) => q.id).sort().join(); ok(list(A) === [a[6], a[7]].filter(Boolean).sort().join(), `accessories ${a[6]} + ${a[7]} became ${list(A)}`); const back = WEAR.of(WEAR.dress(born, a, DB)); ok(back === A || back.key === A.key, 'putting it back does not give the same outfit'); }
// whole outfits on every kind of body and in every one of those forms: nothing breaks
const RACES = CC.RACES.map((r) => r.id); for (let i = 0; i < 600; i++) { const row = any(), m = row[0] && DB[row[0]].kind, kind = m === 'katana' && row[1] && DB[row[1]].kind === 'katana' ? (row[2] ? 'katana3' : 'katana2') : m || 'unarmed', more = { race: pick(RACES), gender: pick(['masc', 'fem']), body: pick(['slim', 'avg', 'broad', 'heavy']), age: pick(['young', 'adult', 'elder']) }; try { flat(row, kind, Math.floor(R() * 4), pick(['idle', 'walk', 'run', 'guard', 'attack', 'hurt', 'jump', 'fall', 'land']), R() * 3000, more); body(pick(Object.keys(FORMS)), row, Math.floor(R() * 4), kind, R() < .5, more, pick(['idle', 'alert', 'walk', 'run', 'guard', 'hurt', 'dodge', 'jump', 'fall', 'land', 'stagger', 'dead']), R()); n++; } catch (e) { ok(false, `${row.join()}: ${e.message} ${(e.stack || '').split('\n')[1]}`); } }

// ---------- the host: nobody shows what they do not have ----------
for (let i = 0; i < 4000; i++) { const own = {}; for (let k = 0; k < 6; k++) { const d = pick(all); own[d.id] = 1 + (R() < .2); } const junk = [null, 'nothing', '__proto__', 'constructor', 7, {}, ['x'], 'x'.repeat(300), 'crimson', 'medkit'], ask = Array.from({ length: Math.floor(R() * 11) }, () => (R() < .3 ? pick(junk) : R() < .6 ? pick(Object.keys(own)) : pick(all).id)), got = WEAR.allow(R() < .05 ? pick(junk) : ask, DB, SL, own), used = {};
  ok(Array.isArray(got) && got.length === 8, 'the answer of the host is not a row of eight'); got.forEach((id, s) => { if (id === null) return; used[id] = (used[id] || 0) + 1; const d = DB[id], q = SL.find((v) => v.id === WEAR.SLOTS[s]); ok(d && q.accepts.includes(d.cat) && (!q.part || d.part === q.part) && (!q.kind || d.kind === q.kind), `${id} was allowed in ${q.id}`); ok(used[id] <= (own[id] || 0), `${id} was allowed without being owned`); }); }
{ const f = WEAR.born({ clothHex: '#ff0000', acc: 'tricorn', wear: ['yoru'], hat: 'helm', skin: 3, extra: 1 }); ok(!f.clothHex && !f.wear && !f.hat && !f.extra && f.skin === 3 && f.mine === 'tricorn', 'the portrait of a friend carries clothes with it'); }

const least = Object.entries(few).sort((a, b) => a[1] - b[1]).slice(0, 6).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`${all.length} things to wear, ${Object.keys(L).length} looks · least visible in the ordinary drawing (pixels): ${least}`); console.log(bad ? `${bad} of ${n} checks failed` : `OK: ${n} checks, ${combos} pairs of outfits`); process.exit(bad ? 1 : 0);
