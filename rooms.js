// Mare dei Sogni: rooms. The inside of a building, as a place of places.js. A room is small, stays in the middle of the screen, and has one way out.
// add({ id, name, look, shop?, ware?, people?, looks? }) makes the room; the two doors (street and room) are written by house(), so you always come back to the same front door.
// look = one of LOOKS · shop = the id of the shop on its counter (shops.js) · looks = small things to read: [[x, y, text]]
// Other islands use it as it is: only LOOKS is about the taste of Sabaody.
'use strict';
window.ROOMS = (() => {
  const { T, TS } = PLACES, { Sheet, P } = SABAODYART, { floor, round, sin, abs, hypot, max } = Math, W = 24, H = 15, mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  // the plan. # wall · . floor · = counter and what is behind it · o a table or a chest: it stops the feet
  const PLAN = ['########################', '########################', '########################', '########################', '#oo....==========....oo#', '#oo....==========....oo#', '#......................#', '#......................#', '#oo..................oo#', '#oo..................oo#', '#......................#', '#oo..................oo#', '#oo..................oo#', '#......................#', '###########..###########'];
  const LOOKS = {
    sword: { wall: 'plum', skirt: 'wood', floor: 'wood', rug: 'red', table: 'wood', coat: '#3f4f86', hair: 'bun' }, weapon: { wall: 'dark', skirt: 'stone', floor: 'stone', rug: 'gold', table: 'wood', coat: '#7a4a3a', hair: 'short' },
    medical: { wall: 'mint', skirt: 'white', floor: 'white', rug: 'teal', table: 'white', coat: '#f0f4f4', hair: 'ponytail' }, general: { wall: 'cream', skirt: 'wood', floor: 'wood', rug: 'green', table: 'wood', coat: '#6fa05a', hair: 'curly' },
    materials: { wall: 'stone', skirt: 'wood', floor: 'stone', rug: 'teal', table: 'wood', coat: '#8a6a4a', hair: 'swept' }, clothing: { wall: 'pink', skirt: 'white', floor: 'wood', rug: 'lilac', table: 'white', coat: '#b06ac0', hair: 'curly' },
  };
  const rnd = (n) => { const v = sin(n * 91.7 + 17.3) * 43758.5; return v - floor(v); };

  // ================= the picture =================
  function pane(S, x, y) { for (let j = -2; j < 26; j++) for (let i = -9; i <= 9; i++) { const d = j < 9 ? hypot(i, j - 9) : abs(i); if (d > 9.5) continue; const e = d > 7.4 || j < 0 || j > 23 || i === 0 || j === 12; S.px(x + i, y + j, e ? P.white[e && d > 8.6 ? 2 : 4] : i + j < 10 ? P.mint[5] : i - j > -8 ? P.sky[4] : P.mint[4]); } S.rect(x - 11, y + 25, 23, 3, P.stone[4]); for (let k = 0; k < 7; k++) S.rect(x - 9 + rnd(x + k) * 18, y + 22 + rnd(k * 3) * 4, 3, 2, P.moss[3 + (k & 1)]); }
  // painted in small steps (generators), like the streets: a room gets ready while you walk toward its door
  function* groundSteps(g, L) {
    const S = new Sheet(W * TS, H * TS), A = P[L.wall], K = P[L.skirt], F = P[L.floor], wood = L.floor === 'wood', pw = W * TS, bottom = H * TS;
    for (let y = 64; y < bottom; y++) { if (!(y & 15)) yield; for (let x = 0; x < pw; x++) { // floor: long planks, or big tiles
      if (wood) { const r = floor(y / 7), c = floor((x + r * 37) / 58), e = y % 7 === 0 || (x + r * 37) % 58 === 0; S.px(x, y, e ? F[1] : mix(F[2], F[4], .28 + rnd(r * 13 + c * 7) * .34 + (y % 7 === 1 ? .12 : 0))); } else { const c = (floor(x / 16) + floor(y / 16)) & 1, e = x % 16 === 0 || y % 16 === 0; S.px(x, y, F[e ? 2 : c ? 4 : 5]); } } }
    yield;
    for (let y = 0; y < 64; y++) for (let x = 0; x < pw; x++) { if (y < 8) S.tone(x, y, P.wood, .32 + (y === 7 ? .3 : 0)); else if (y > 46) S.tone(x, y, K, .7 - (y - 46) * .012 - (x % 24 === 0 ? .2 : 0) + (y === 47 ? .25 : 0)); else S.tone(x, y, A, .62 - (y < 14 ? (14 - y) * .03 : 0) + (((x + y) % 32 === 0 || (x - y + 512) % 32 === 0) ? .07 : 0)); }
    yield; for (let x = 0; x < pw; x++) for (let k = 0; k < 7; k++) if ((x + k) % 2 || k < 4) S.px(x, 64 + k, F[1], .4 - k * .05); // the shade of the wall on the floor
    // the rug
    { const R = P[L.rug].map((c) => mix(c, P.wood[2], .34)); for (let y = 104; y < 204; y++) for (let x = 112; x < 272; x++) { const a = Math.min(x - 112, 271 - x), b = Math.min(y - 104, 203 - y), d = Math.min(a, b); S.px(x, y, d < 2 ? R[1] : d < 5 ? P.cream[4] : d < 7 ? R[2] : ((x + y) % 20 < 2 || (x - y + 400) % 20 < 2) ? mix(R[4], R[3], .45) : hypot((x + y) % 20 - 11, (x - y + 400) % 20 - 11) < 2.4 ? R[4] : R[3]); } }
    yield;
    // the walls around, seen from above, with a mat of light in the doorway
    for (let y = 0; y < bottom; y++) for (const x0 of [0, pw - TS]) for (let i = 0; i < TS; i++) S.tone(x0 + i, y, P.wood, .3 + (x0 ? (i === 0 ? .4 : 0) : i === TS - 1 ? .4 : 0)); for (let x = 0; x < pw; x++) for (let y = bottom - TS; y < bottom; y++) { const gap = x >= 176 && x < 208; if (gap) S.px(x, y, mix(P.cream[4], P.mint[5], (y - bottom + TS) / TS)); else S.tone(x, y, P.wood, .3 + (y === bottom - TS ? .4 : 0)); }
    // a root of the great tree has found its way in
    for (let y = 8; y < 208; y++) { const k = (y - 8) / 200, x = pw - 14 + sin(y / 17) * 3 - k * 6, r = 9 * (1 - k * .7); for (let t = -r; t <= r; t++) if (x + t < pw) S.tone(round(x + t), y, sin(y / 9 + t * .5) + sin(y / 23 + 2) > .7 && t < r * .5 ? P.moss : P.root, .82 - (t + r) / (2 * r) * .55 + (abs(t - r * .2) < 1 ? -.14 : 0)); if (y % 31 === 0) for (let q = 0; q < 16; q++) S.rect(round(x - r - q), y + round(q * .7), 3, 3 - (q >> 3), P.root[4 - (q & 1)]); }
    yield; pane(S, 60, 14); pane(S, 324, 14); g.putImageData(new ImageData(S.d, S.w, S.h), 0, 0);
  }
  const mix = (a, b, k) => [0, 1, 2].map((i) => a[i] + (b[i] - a[i]) * k);
  // the wares are the real icons of what the shop sells: on the wall behind the counter and on the tables
  const icon = (id) => { const d = window.ITEMS.DB[id]; return d.cat === 'weapon' ? PX.weaponIcon(d.kind, 1, d.blade) : PX.icon(d.icon[0], 1, d.icon[1]); };
  function shelves(g, L, ware) {
    const x0 = 112, big = ware.length && window.ITEMS.DB[ware[0]].cat === 'weapon', c = (a) => `rgb(${a.map(floor)})`; g.fillStyle = c(P.wood[1]); g.fillRect(x0 - 2, 10, 164, 42); g.fillStyle = c(P[L.skirt][3]); g.fillRect(x0, 12, 160, 38); g.fillStyle = c(mix(P[L.wall][2], P.dark[2], .35)); g.fillRect(x0 + 2, 14, 156, 34);
    const rows = big ? 1 : 3, step = big ? 22 : 13, h = 34 / rows; for (let r = 0; r < rows; r++) { g.fillStyle = c(P.wood[4]); g.fillRect(x0 + 2, round(14 + (r + 1) * h) - 2, 156, 2); for (let i = 0; i < floor(154 / step); i++) { const k = icon(ware[(i + r * 5) % ware.length]); g.drawImage(k, x0 + 4 + i * step, round(14 + (r + 1) * h) - 2 - k.height - (big ? 5 : 0)); } }
  }
  function* spriteSteps(L, ware) {
    const out = [], put = (S, x, y, base, after) => { S.line(); const c = S.canvas(); if (after) after(c.getContext('2d')); out.push({ c, x, y, base }); }, wood = P[L.table], some = (g, n, x, y, step, from = 0) => { if (ware.length) for (let i = 0; i < n; i++) { const k = icon(ware[(i * 3 + 1 + from * 2) % ware.length]); g.drawImage(k, x + i * step, y - k.height); } };
    yield; { const S = new Sheet(168, 40); for (let y = 10; y < 38; y++) for (let x = 3; x < 165; x++) S.tone(x, y, y < 19 ? P.cream : wood, y < 19 ? .86 - (y === 18 ? .3 : 0) : .66 - (y - 19) * .012 - ((x - 3) % 27 < 2 ? .2 : 0) + ((x - 3) % 27 === 2 ? .1 : 0)); S.rect(3, 35, 162, 2, wood[1]); put(S, 108, 58, 95, (g) => { some(g, 3, 14, 18, ware.length && window.ITEMS.DB[ware[0]].cat === 'weapon' ? 24 : 14); g.fillStyle = '#c8a030'; g.fillRect(132, 6, 12, 9); g.fillStyle = '#f0d070'; g.fillRect(133, 7, 10, 3); g.fillStyle = '#6a4a1a'; g.fillRect(136, 11, 4, 2); }); }
    for (const [tx, ty, n] of [[1, 4, 0], [21, 4, 1], [1, 8, 2], [21, 8, 3], [1, 11, 4], [21, 11, 5]]) { yield; const S = new Sheet(40, 48), crate = n % 3 === 2; if (crate) { for (let y = 14; y < 44; y++) for (let x = 5; x < 35; x++) S.tone(x, y, P.wood, .76 - (y > 24 ? .16 : 0) - ((y - 14) % 8 === 0 ? .2 : 0) - (x < 8 || x > 31 ? .12 : 0)); } else { for (let y = 18; y < 44; y++) for (let x = 3; x < 37; x++) { if (y > 28 && x > 7 && x < 32) { S.px(x, y, P.dark[1], .5); continue; } S.tone(x, y, y < 26 ? P.cream : wood, y < 26 ? .85 : .55); } } put(S, tx * TS - 4, ty * TS - 14, (ty + 2) * TS - 2, (g) => some(g, 2, 5, crate ? 17 : 23, 14, n)); }
    { const S = new Sheet(30, 40); S.lathe(15, 24, 34, (t) => 9 - t * 2, P.tile, { bend: 3 }); for (let i = 0; i < 26; i++) { const a = rnd(i) * 6.28, d = rnd(i * 5) * 10; for (let k = 0; k < 9; k++) S.tone(round(15 + Math.cos(a) * d + (k % 3)), round(14 + sin(a) * d * .8 + floor(k / 3)), P.leaf, .4 + rnd(i * 9 + k) * .6); } for (const x of [66, 288]) { const c = new Sheet(30, 40); c.d.set(S.d); put(c, x, 40, 76); } }
    return out;
  }
  // what the engine asks of a place with art (see scene in sabaody-art.js)
  function scene(LIST) {
    return { inside: true, sprites: LIST, arches: [], heaps: [], springs: [], under() {}, over() {}, list: () => LIST.map((q) => ({ y: q.base, f: (g) => g.drawImage(q.c, q.x, q.y) })),
      light(g, cx, cy, VW, VH, now) { g.save(); g.beginPath(); g.rect(-cx, -cy, W * TS, H * TS); g.clip(); g.fillStyle = 'rgba(255,214,150,.10)'; g.fillRect(-cx, -cy, W * TS, H * TS); for (const x of [60, 324]) { g.fillStyle = `rgba(214,255,238,${(.13 + .02 * sin(now / 1700 + x)).toFixed(3)})`; g.beginPath(); g.moveTo(x - 9 - cx, 18 - cy); g.lineTo(x + 9 - cx, 18 - cy); g.lineTo(x + (x < 190 ? 62 : -26) - cx, 176 - cy); g.lineTo(x + (x < 190 ? 14 : -74) - cx, 176 - cy); g.fill(); } g.restore(); } };
  }

  // ================= the room as a place =================
  const keeper = (L, id) => { const k = id.length + id.charCodeAt(id.length - 1); return { a: { x: 192, y: 78 }, b: { x: 192, y: 78 }, id: 3, pace: 20, keeper: true, sprite: { gender: k % 2 ? 'fem' : 'masc', body: ['avg', 'broad', 'heavy'][k % 3], age: ['adult', 'elder', 'seasoned'][k % 3], race: 'human', style: 'bare', weapon: 'unarmed', look: { skin: k % 6, hair: L.hair, hairColor: k % 8, eye: k % 6, face: 'soft', scar: 'none', tattoo: 'none', beard: k % 2 ? 'none' : 'full', clothes: 'vest', clothColor: 0, clothHex: L.coat, trimHex: '#fff3d8', pantsHex: '#4a4a6a', acc: 'none' } } }; };
  function add({ id, name, look, shop = null, ware = [], label = 'Look at the wares', looks = [], people = [] }) {
    const L = LOOKS[look]; if (!L) throw new Error(`${id}: no room called ${look}`);
    PLACES.add({ id, name, make: () => {
      const M = PLACES.sketch(PLAN, { '#': [T.WALL], '.': [T.FLOOR], '=': [T.HULL], o: [T.HULL] }), props = looks.map(([x, y, text]) => ({ kind: 'look', ...mid(x, y), r: 0, label: 'Look closer', say: text }));
      if (shop) [9, 12, 15].forEach((x, i) => props.push({ kind: 'counter', ...mid(x - .5, 5.2), r: 0, label, shop, first: i === 1 })); // the counter answers along its whole front
      return { ...M, high: null, spawn: mid(11.5, 11), props, obstacles: [], folk: [...(shop ? [keeper(L, id)] : []), ...people], room: true, *steps() { const c = document.createElement('canvas'); c.width = W * TS; c.height = H * TS; const g = c.getContext('2d'); yield* groundSteps(g, L); yield; if (ware.length) shelves(g, L, ware); this.ready = { c, S: scene(yield* spriteSteps(L, ware)) }; },
        paint(g) { let q = this.ready; this.ready = null; if (!q) { for (const _ of this.steps()); q = this.ready; this.ready = null; } if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = q.S; } };
    } });
  }
  // the two doors of a building. from = the place outside, at = [x, y] of its front door in tiles, id = the room. lock as in places.js
  function house({ id, from, at: [x, y], label, lock = null, open = true }) {
    PLACES.door({ id: `${id}-in`, from, to: id, at: `${id}-out`, ...mid(x, y), label, lock, open, look: 'house', arrive: { ...mid(x, y + 1), face: Math.PI / 2 } });
    PLACES.door({ id: `${id}-out`, from: id, to: from, at: `${id}-in`, ...mid(11.5, 14), w: 32, h: 16, walk: true, label: '', arrive: { ...mid(11.5, 12), face: -Math.PI / 2 } });
  }
  return { W, H, LOOKS, add, house };
})();
