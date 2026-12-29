// Dawn Island, the west cove: a small bay with a wooden pier, where the ship of the crew lies when she comes home. Same painter and same rules as Sabaody (sabaody-art.js), but no mangroves and no bubbles: palms, sand, and a hut that belongs to somebody who is always out fishing.
// The island itself (game.js) is not touched: from its west beach a path leads here.
'use strict';
window.COVE = (() => {
  const { T, TS } = PLACES, M = SABAODYMAP, A = SABAODYART, { Sheet, P, tones, rnd } = A, { beam, ell, PARTS } = SABPARTS, { sin, cos, floor, round, abs, max, min, PI } = Math, ID = 'dawn-cove', W = 66, H = 52, px = (v) => v * TS + 8, WOODY = [52, 34, 52];
  const BARK = tones('#b58a62', '#4a2a3e'), LEAF = tones('#55b04e', '#1c4f5c', '#f4ffc0'), THATCH = tones('#dcb562', '#6a4030');

  // ================= pictures =================
  function palm(v) {
    const S = new Sheet(116, 122), by = 112, cx = 58, lean = [11, -13, 6, -8, 15][v % 5], h = 58 + (v * 7) % 17, at = (t) => [cx + lean * t * t, by - h * t]; for (let i = 0; i <= h * 2; i++) { const t = i / (h * 2), [x, y] = at(t), w = 4.2 - 1.7 * t + max(0, .09 - t) * 34; for (let k = -w; k <= w; k++) S.tone(round(x + k), round(y), BARK, .76 - k / w * .27 - ((floor(t * h / 3.4) & 1) ? .13 : 0)); }
    const [hx, hy] = at(1), n = 10, L = Array.from({ length: n }, (_, j) => ({ a: j / n * 2 * PI + v * .7, l: 35 + rnd(v * 13 + j) * 11 })).sort((a, b) => sin(a.a) - sin(b.a)); // the leaves at the back first
    for (const { a, l } of L) { const s = cos(a), d = sin(a); for (let i = 0; i <= l; i++) { const t = i / l, x = hx + s * l * t, y = hy + d * l * .4 * t - sin(t * PI * .75) * 13 + t * t * 17, w = 11 * sin(min(1, .1 + t * 1.02) * PI) ** .6 + 1; for (let k = 0; k < w; k++) { if (k > w * .45 && (i + (k >> 1)) % 4 > 1) continue; S.tone(round(x + k * .34 * s), round(y + k * (.72 + .28 * abs(s))), LEAF, .8 - k / w * .5 + d * .1 - (s > 0 ? .1 : -.04) + (k < 1.6 ? .14 : 0)); } } }
    for (const [x, y] of [[-3, 3], [3, 4], [0, 6]]) ell(S, hx + x, hy + y, 3, 3, P.wood, .7); return { c: (S.line(WOODY), S.canvas()), ox: cx, oy: by - 1 };
  }
  // the hut of the fisherman: planks, straw, a round window with the light on
  function hut() {
    const S = new Sheet(136, 118), x0 = 26, by = 106, w = 84; for (let j = 0; j < 36; j++) for (let i = 0; i < w; i++) S.tone(x0 + i, by - 36 + j, P.wood, .72 - i / w * .16 - (i % 9 === 0 ? .2 : i % 9 === 1 ? -.07 : 0) - (j < 5 ? .22 : 0) - (rnd(floor(i / 9) * 7 + floor(j / 12)) - .5) * .1);
    for (let j = 0; j < 27; j++) for (let i = -9; i <= 9; i++) if (j > 3 || abs(i) < 7) S.tone(70 + i, by - 27 + j, P.teal, abs(i) > 7 || j < 2 ? .3 : .66 - (i % 5 === 0 ? .16 : 0)); S.rect(76, by - 13, 2, 3, P.gold[4]); ell(S, 45, by - 17, 7, 7, P.cream, 0, (a, b, d) => (d > .76 ? .8 : null)); ell(S, 45, by - 17, 5.4, 5.4, P.gold, 0, (a, b) => (abs(a) < .8 || abs(b) < .8 ? .2 : .92));
    for (let j = 0; j < 50; j++) { const t = j / 50, a = 20 + 40 * t ** .72; for (let i = -a; i <= a; i++) { const x = round(68 + i), y = 22 + j + round(3 * (i / a) ** 2); S.tone(x, y, THATCH, .86 - t * .24 - i / a * .16 - ((x * 3 + floor(j / 7) * 5) % 7 < 2 ? .13 : 0) - (j % 9 > 6 ? .15 : 0)); } } for (let i = -62; i <= 62; i++) if (abs(i * 7) % 5 < 3) S.tone(68 + i, 74 + abs(i * 13) % 4, THATCH, .5); beam(S, 46, 20, 90, 20, 5, BARK, .74); for (const x of [50, 68, 86]) beam(S, x, 16, x + 3, 30, 2, BARK, .6);
    for (let i = 0; i < 24; i++) for (let j = 0; j < 20; j++) if ((i + j) % 5 === 0 || (i - j + 40) % 5 === 0) S.px(86 + i, by - 30 + j + round(sin(i / 23 * PI) * 5), P.mint[4]); for (const [x, y, R] of [[88, 9, P.red], [98, 6, P.gold], [107, 9, P.red]]) ell(S, x, by - y, 3.4, 3.4, R, .8); S.line(WOODY); const c = S.canvas(), g = c.getContext('2d'); g.fillStyle = 'rgba(255,214,120,.28)'; g.beginPath(); g.arc(45, by - 17, 11, 0, 7); g.fill(); return { c, ox: 68, oy: by };
  }
  // a bush of the beach
  function bush(v) { const S = new Sheet(44, 34); A.clump(S, 22, 18, 13, 7, LEAF, v * 5, 18); if (v % 2) for (let i = 0; i < 5; i++) S.rect(12 + rnd(v + i) * 20, 12 + rnd(v + i * 3) * 10, 2, 2, [P.pink, P.gold, P.white][i % 3][4]); S.line([34, 60, 66]); return { c: S.canvas(), ox: 22, oy: 27 }; }

  // ================= the shape =================
  const PALMS = [[57.5, 13], [62, 11.5], [64, 19], [56.5, 30], [61, 33], [49, 37.5], [45, 44], [38.5, 36], [31, 38], [26, 44], [19, 45], [36, 47], [55, 45], [62.5, 46], [50, 48], [22, 38.6], [64, 27]], BUSHES = [[59.5, 27], [52, 41], [33.5, 42.5], [28, 40], [41, 40], [58, 42], [63, 41.5], [60, 15.6], [47, 48.4], [23.5, 47]];
  function make() {
    const B = M.board(W, H), { rect, road } = B, on = (t) => (t === T.GRASS || t === T.SAND ? T.STREET : null); B.land(42, 49, 32, 18, .8); B.land(73, 24, 19, 22, .84); B.land(60, 42, 12, 12, .86);
    road([[55, 25], [58, 29], [57, 36], [61, 38], [66, 38]], 4, on); road([[56, 37], [47, 41], [36, 43]], 2, on); road([[58, 27], [60, 22]], 2, on);
    rect(9, 24, 48, 3, T.DECK); rect(23, 27, 3, 8, T.DECK);
    const O = M.finish(ID, B, { spawn: [44, 25], decor: { horizon: 0, lamps: [[14, 26], [31, 26], [48, 26], [59, 31]], benches: [[39, 34.6]], bits: [[17, 26, 'coil'], [36, 26, 'fishbox'], [51, 33, 'anchor']], stones: [[30, 35], [47, 35], [57, 40], [20, 48], [62, 25], [40, 46]] },
      props: [{ kind: 'beacon', x: px(43), y: px(38), r: 7, label: 'Rest at the campfire' }, M.post(54, 28, 'The west cove of Dawn Island. The path leads to the beach and to the camp.'), M.look(60, 21, 'A key under the mat, and under the key a note: “Out fishing. Back when they stop biting.” The note is four years old.'), M.look(33, 33, 'A net that has been mended so many times that there is more mending than net.')],
      breaks: M.things([[19, 24, 'crate'], [20, 25, 'barrel'], [46, 24, 'crate'], [52, 36, 'barrel']]), stones: M.rocks([[36, 41, 9], [52, 46, 10], [16, 47, 8], [63, 30, 9]]) });
    const steps = O.steps, paint = O.paint, L = [], solid = (x, y, r) => O.obstacles.push({ x, y, r, kind: 'decor' }); for (const [i, [x, y]] of PALMS.entries()) { L.push([() => palm(i), px(x), px(y) + 4, px(y) + 4, true]); solid(px(x), px(y), 6); } for (const [i, [x, y]] of BUSHES.entries()) { L.push([() => bush(i), px(x), px(y) + 4]); solid(px(x), px(y), 8); }
    L.push([hut, px(60), px(20) + 4, px(20) + 4, true]); for (const x of [57.6, 59, 60.6, 62.2]) solid(px(x), px(19.3), 12); for (const [n, x, y, v] of [['nets', 33, 32, 1], ['rowboat', 29, 29.4, 1], ['rowboat', 49.6, 29.6, 3], ['sloop', 6.5, 31, 1]]) { L.push([() => PARTS[n].make(v), px(x), px(y)]); for (const [a, b, r] of PARTS[n].foot) solid(px(x) + a, px(y) + b, r); }
    O.steps = function* () { yield* steps.call(this); this.more = yield* A.makeSteps(L); }; O.paint = function (g) { const Q = this.more || A.make(L); this.more = null; paint.call(this, g); this.art.sprites.push(...Q); this.art = sunny(this.art); }; return O;
  }
  // the light of home: no bubbles, no mint. Warm air, and the shade of a cloud now and then
  function sunny(S) { return { ...S, dry: true, light(g, cx, cy, VW, VH, now) { if (window.NEWLOOK && NEWLOOK.active) return NEWLOOK.light(g, cx, cy, VW, VH, now); g.fillStyle = 'rgba(255,232,180,.06)'; g.fillRect(0, 0, VW, VH); const x = ((now / 40) % 2600) - 700 - cx * .6; g.fillStyle = 'rgba(20,50,90,.06)'; g.beginPath(); g.ellipse(x, VH * .55, 260, 92, .15, 0, 7); g.fill(); } }; }
  PLACES.add({ id: ID, name: 'The West Cove', make: () => A.finish(SHIPBERTH.moor(ID, (function* () { return make(); })())) });
  PLACES.door({ id: 'cove-dawn', from: ID, to: 'dawn', at: 'dawn-cove-path', x: W * TS - 10, y: px(38), w: 20, h: 70, walk: true, label: 'Dawn Island', arrive: { x: px(62.4), y: px(38), face: PI } });
  PLACES.door({ id: 'dawn-cove-path', from: 'dawn', to: ID, at: 'cove-dawn', x: 13.2 * TS, y: 27.4 * TS, label: 'Take the path to the west cove', look: 'path', arrive: { x: 14.8 * TS, y: 27.4 * TS, face: 0 } });
  return { ID, palm, hut, sunny };
})();
