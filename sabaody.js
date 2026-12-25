// Sabaody Archipelago: the shape of the sections you walk on, and what stands in them. How it is drawn is in sabaody-art.js.
// Facts (groves, districts, doors, enemies) are in sabaody-data.js; here only where things stand. Positions are in tiles.
'use strict';
window.SABAODYMAP = (() => {
  const { T, TS } = PLACES, S = SABAODY, { sin, cos, hypot, atan2, round, floor, PI } = Math;

  // ================= the drawing board =================
  function board(w, h) {
    const tiles = new Uint8Array(w * h), high = new Uint8Array(w * h), under = new Uint8Array(w * h), B = { w, h, tiles, high, under, trunks: [], blocks: [], roots: [], arches: [] }; // under = the natural ground below what was built
    const set = (x, y, t, l = 0) => { if (x >= 0 && y >= 0 && x < w && y < h) { const i = y * w + x; tiles[i] = t; high[i] = l; if (t <= T.DARK) under[i] = t; else if ((t === T.STREET || t === T.FLOOR) && under[i] < 2) under[i] = T.GRASS; } }, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : tiles[y * w + x]);
    B.set = set; B.at = at; B.rect = (x, y, a, b, t, l) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) set(i, j, t, l); };
    // a piece of land with a wavy coast: shallows, sand, grass
    B.land = (cx, cy, rx, ry, grass = .84) => { const far = 1.06 + 3 / rx; for (let y = Math.max(0, floor(cy - ry * far)); y < Math.min(h, cy + ry * far + 1); y++) for (let x = Math.max(0, floor(cx - rx * far)); x < Math.min(w, cx + rx * far + 1); x++) { const a = atan2(y - cy, x - cx), d = hypot((x - cx) / rx, (y - cy) / ry) + sin(a * 3 + cx) * .035 + sin(a * 7 + cy) * .02, k = d < grass ? T.GRASS : d < 1 ? T.SAND : d < 1 + 3 / rx ? T.SHALLOW : -1; if (k > at(x, y)) set(x, y, k); } };
    B.disc = (cx, cy, r, t, l) => { for (let y = floor(cy - r); y <= cy + r; y++) for (let x = floor(cx - r); x <= cx + r; x++) if (hypot(x - cx, y - cy) <= r + .3) set(x, y, t, l); };
    // a road through points. over(tile) says what it becomes on each ground: a street on land, a bridge on water
    B.road = (P, wide, over) => { for (let s = 1; s < P.length; s++) { const [ax, ay] = P[s - 1], [bx, by] = P[s], n = Math.ceil(hypot(bx - ax, by - ay) * 2); for (let i = 0; i <= n; i++) { const X = ax + (bx - ax) * i / n, Y = ay + (by - ay) * i / n; for (let b = 0; b < wide; b++) for (let a = 0; a < wide; a++) { const x = round(X - (wide - 1) / 2 + a), y = round(Y - (wide - 1) / 2 + b), t = over(at(x, y)); if (t != null) set(x, y, t); } } } };
    // a mangrove: a round trunk that nobody crosses, and roots that stop the feet but not the eyes. roots = [angle in degrees, length]
    B.trunk = (cx, cy, r, grove, roots = []) => { for (const [deg, len] of roots) { let a = deg * PI / 180, x = cx + cos(a) * r, y = cy + sin(a) * r; const pts = [[(cx + cos(a) * (r - 1)) * TS + 8, (cy + sin(a) * (r - 1)) * TS + 8]]; for (let i = 0; i < len * 2; i++) { a += .05 * (deg % 2 ? 1 : -1); x += cos(a) * .5; y += sin(a) * .5; const W = i < len ? 2 : 1; pts.push([(x + W / 2) * TS, (y + W / 2) * TS]); for (let b = 0; b < W; b++) for (let c = 0; c < W; c++) if (at(round(x) + c, round(y) + b) !== T.TRUNK) set(round(x) + c, round(y) + b, T.ROOT); } B.roots.push({ pts, seed: cx + deg }); } B.disc(cx, cy, r, T.TRUNK); B.trunks.push({ x: cx, y: cy, r, grove }); };
    // a root high above the street: from a trunk to a foot of 2 × 2 tiles. high = how high, thick = its radius in pixels
    B.arch = (x0, y0, x1, y1, tall, thick) => { B.rect(x1, y1, 2, 2, T.ROOT); B.arches.push([x0, y0, x1 + .5, y1 + .8, tall, thick, true]); };
    // and one that joins two trunks, high enough to walk under it
    B.span = (x0, y0, x1, y1, tall, thick) => B.arches.push([x0, y0, x1, y1, tall, thick, false]);
    // bridges only where there is really water beside them, with straight ends
    B.tidy = () => { const wet = (x, y) => at(x, y) < 2 && x >= 0 && y >= 0 && x < w && y < h; for (let k = 0; k < 3; k++) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { if (at(x, y) !== T.BRIDGE || high[y * w + x] || y < 3 || y > h - 4 || x < 3 || x > w - 4) continue; let n = 0; for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) if (wet(x + a, y + b)) n++; if (n < 9) { set(x, y, T.STREET); under[y * w + x] = T.GRASS; } }
      const seen = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) { if (tiles[i] !== T.BRIDGE || high[i] || seen[i]) continue; const Q = [i], C = []; seen[i] = 1; while (Q.length) { const j = Q.pop(); C.push(j); for (const d of [1, -1, w, -w]) if (tiles[j + d] === T.BRIDGE && !high[j + d] && !seen[j + d]) { seen[j + d] = 1; Q.push(j + d); } } const X = C.map((j) => j % w), Y = C.map((j) => floor(j / w)), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y); if ((x1 - x0 + 1) * (y1 - y0 + 1) > 150) continue; for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (at(x, y) === T.STREET) { set(x, y, T.BRIDGE); under[y * w + x] = T.SHALLOW; } } };
    // a building: nobody enters yet. door = where its entrance is on the south front, in tiles from the left (none: just a block)
    B.block = (x, y, a, b, door = null, c = 0) => { B.rect(x, y, a, b, T.BLOCK); B.blocks.push({ x, y, w: a, h: b, door, c: (x * 7 + y * 3 + c) % 5 }); };
    // ground that cannot be reached from the start becomes roots: nobody can end up closed in a hole. sealed = how many tiles (checked by the tools)
    B.sealSteps = function* (sx, sy) { const ok = (x, y) => { const X = x * TS + 8, Y = y * TS + 8; return PLACES.body(B, X, Y, X, Y, 6); }, seen = new Uint8Array(w * h), Q = [[sx, sy]]; seen[sy * w + sx] = 1; let n = 0; while (Q.length) { if (!(++n & 511)) yield; const [x, y] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h || seen[Y * w + X] || !ok(X, Y) || !PLACES.join(B, x * TS + 8, y * TS + 8, X * TS + 8, Y * TS + 8)) continue; seen[Y * w + X] = 1; Q.push([X, Y]); } } B.sealed = 0; for (let i = 0; i < w * h; i++) if (PLACES.TILES[tiles[i]].walk && !seen[i]) { const x = i % w, y = floor(i / w); if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && seen[(y + b) * w + x + a])) { tiles[i] = T.ROOT; high[i] = 0; B.sealed++; } } };
    return B;
  }
  const mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  const post = (x, y, text) => ({ kind: 'post', ...mid(x, y), r: 5, text, label: 'Read the sign', say: text });
  const shut = (x, y, text) => ({ kind: 'post', ...mid(x, y), r: 5, text: 'CLOSED', label: 'Read the sign', say: text });
  const things = (L) => L.map(([x, y, kind], id) => ({ ...mid(x, y), r: COMBAT.OBJECTS[kind].r, kind, gone: 0, id }));
  const rocks = (L) => L.map(([x, y, r]) => ({ ...mid(x, y), r, kind: 'rock' }));
  // what every section hands to PLACES
  // decor = lamps, stalls, planters, benches … (see scene in sabaody-art.js): they take room on the street too. folk = people who only live there: [x0, y0, x1, y1] is their walk, two equal points = they stand
  const ROOM = { lamps: 4, stalls: 15, planters: 9, benches: 9, signs: 4, bits: 9 };
  const look = (x, y, text) => ({ kind: 'look', ...mid(x, y), r: 0, label: 'Look closer', say: text }); // a decoration that has something to say
  // turn: true = the section was drawn the other way round: left and right change places, here and only here
  const SWAP = { [T.STAIR_E]: T.STAIR_W, [T.STAIR_W]: T.STAIR_E };
  function turned(B, O) {
    const { w, h } = B, X = (x) => w - 1 - x, P = (p) => ({ ...p, x: w * TS - p.x }), row = (L) => { for (let y = 0; y < h; y++) L.subarray(y * w, y * w + w).reverse(); }; row(B.tiles); row(B.high); row(B.under); for (let i = 0; i < w * h; i++) B.tiles[i] = SWAP[B.tiles[i]] || B.tiles[i];
    B.trunks = B.trunks.map((t) => ({ ...t, x: X(t.x) })); B.blocks = B.blocks.map((b) => ({ ...b, x: w - b.x - b.w, door: b.door == null ? null : b.w - 1 - b.door })); B.roots = B.roots.map((r) => ({ ...r, pts: r.pts.map(([x, y]) => [w * TS - x, y]) })); B.arches = B.arches.map(([a, b, c, d, ...r]) => [X(a), b, X(c), d, ...r]);
    return { ...O, spawn: [X(O.spawn[0]), O.spawn[1]], props: O.props.map(P), breaks: (O.breaks || []).map(P), stones: (O.stones || []).map(P), folk: (O.folk || []).map(([a, b, c, d]) => [X(a), b, X(c), d]), decor: Object.fromEntries(Object.entries(O.decor || {}).map(([k, L]) => [k, Array.isArray(L) ? L.map(([x, ...r]) => [X(x), ...r]) : L])) };
  }
  const finish = (...a) => SABAODYART.finish(finishSteps(...a)); function* finishSteps(id, B, O) { // in small steps, so that a place can be built while somebody plays
    if (O.turn) O = turned(B, O); const { spawn, props, breaks = [], stones = [], decor = {}, folk = [] } = O;
    const solid = Object.entries(ROOM).flatMap(([k, r]) => (decor[k] || []).map(([x, y]) => ({ ...mid(x, y), r, kind: 'decor' })));
    yield* B.sealSteps(...spawn); yield; for (const q of S.SHOPS) if (q.section === id) { const b = B.blocks.find((v) => v.x + v.door === q.door[0] && v.y + v.h === q.door[1]); if (b) b.icon = { sword: 'sword', weapon: 'gun', medical: 'cross', general: 'sack', materials: 'log', chandler: 'log', black: 'log', clothing: 'shirt' }[q.category]; } const open = new Set([...S.SHOPS, ...S.INNS].filter((q) => q.section === id).map((q) => q.door.join())), shops = B.blocks.filter((b) => b.door != null && !open.has(`${b.x + b.door},${b.y + b.h}`)).map((b, i) => ({ kind: 'shop', ...mid(b.x + b.door, b.y + b.h), r: 0, label: 'Knock on the door', say: ['Nobody answers.', 'A voice from inside: “We are closed!”', 'The door is locked. Somebody is snoring behind it.'][i % 3] })), all = [...props, ...shops];
    return { w: B.w, h: B.h, tiles: B.tiles, high: B.high, sealed: B.sealed, trunks: B.trunks, blocks: B.blocks, spawn: mid(...spawn), props: all, breaks, obstacles: [...all.filter((p) => p.r).map((p) => ({ x: p.x, y: p.y, r: p.r, kind: p.kind })), ...breaks, ...stones, ...solid], folk: folk.map((f, i) => person(f, i)), foes: S.FOES.filter((f) => f.section === id).map((f) => [f.kind, f.x * TS + 8, f.y * TS + 8]), *steps() { const c = yield* SABAODYART.canvasSteps(yield* SABAODYART.groundSteps(B)), S = yield* SABAODYART.sceneSteps(B, decor); yield* SABAODYART.sharedSteps(this.obstacles, decor.horizon); this.ready = { c, S }; }, // the slow part of paint(), done little by little before it is needed. c = the canvas of the ground: game.js goes on with that one
      paint(g) { const q = this.ready; this.ready = null; if (!q) SABAODYART.ground(g, B); else if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); this.art = q ? q.S : SABAODYART.scene(B, decor); } };
  }

  // ================= Arrival Shore, groves 41 and 42 =================
  function shore() {
    const B = board(112, 72), { rect, road, trunk } = B; B.land(36, 34, 24, 21); B.land(85, 32, 20, 18); B.land(90, 61, 9, 6, .7); B.land(10, 62, 7, 7, .7);
    const street = (t) => (t === T.GRASS || t === T.SAND ? T.STREET : t < 2 ? T.BRIDGE : null), plank = (t) => (t < 2 ? T.DECK : null);
    // the way in: from the pier, around grove 41, over the channel, past grove 42, out to the east
    road([[36, 53], [36, 46], [43, 39], [54, 35], [68, 35], [76, 39], [90, 38], [99, 32], [111, 32]], 5, street);
    // side paths: the northern walkway, the western jetty and its islet, the southern islet
    road([[44, 22], [54, 20], [70, 20], [78, 17]], 3, (t) => (t < 2 ? T.BRIDGE : null)); road([[86, 47], [87, 58]], 3, (t) => (t < 2 ? T.BRIDGE : null)); road([[16, 48], [13, 58]], 3, plank); rect(4, 34, 11, 3, T.DECK);
    // the docks
    rect(34, 53, 5, 13, T.DECK); rect(26, 61, 21, 5, T.DECK); rect(27, 67, 17, 4, T.HULL); rect(44, 68, 2, 2, T.HULL);
    // raised platforms: a terrace west of grove 41 with a lookout on it, and one east of grove 42
    rect(17, 24, 10, 8, T.DECK, 1); rect(17, 24, 4, 5, T.DECK, 2); rect(21, 25, 1, 3, T.STAIR_W, 1); rect(22, 32, 4, 1, T.STAIR_N);
    rect(92, 20, 8, 6, T.DECK, 1); rect(91, 21, 1, 4, T.STAIR_E);
    trunk(36, 27, 5, 41, [[20, 6], [75, 5], [235, 6], [300, 6]]); trunk(83, 26, 5, 42, [[15, 4], [130, 6], [200, 6], [285, 5]]);
    for (const [x, y, r, a] of [[26, 42, 2, 100], [49, 28, 2, 20], [48, 45, 2, 60], [22, 18, 0, 0], [73, 29, 2, 190], [94, 43, 2, 70], [97, 28, 0, 0], [72, 44, 1, 40], [92, 60, 1, 200], [9, 62, 1, 330]]) if (r) trunk(x, y, r, null, [[a, 4], [a + 151, 3]]);
    B.tidy(); B.arch(36, 27, 54, 40, 170, 17); B.arch(83, 26, 100, 38, 180, 18); B.span(36, 27, 49, 28, 120, 13);
    return finish('sab-shore', B, { turn: true, spawn: [36, 58], // the way inland leaves toward the west: the shore is the outer, eastern coast of the forties
      decor: { horizon: 10, lamps: [[34, 55], [38, 55], [27, 61], [46, 61], [41, 44], [57, 32], [66, 38], [80, 42], [101, 29], [101, 35]], benches: [[33, 49], [70, 32]], planters: [[40, 52], [98, 29]], ships: [[36, 69]], signs: [[45, 40], [92, 35]], bits: [[27, 65, 'anchor'], [44, 54, 'coil'], [40, 62, 'fishbox'], [95, 41, 'cart'], [25, 40, 'pots']], stones: [[24, 44], [52, 46], [60, 42], [76, 46], [30, 21], [100, 40], [92, 64], [86, 16]], islets: [[72, 66], [104, 12], [58, 63], [106, 62], [3, 14], [66, 7]],
        clusters: [[47, 27, 6], [27, 45, 5], [68, 29, 6], [98, 45, 6], [14, 65, 5], [97, 59, 5], [42, 21, 5], [76, 24, 5], [57, 27, 6], [22, 58, 6], [50, 57, 7], [66, 52, 7], [18, 14, 7]], springs: [[24, 58, 18], [50, 60, 27], [70, 50, 40], [60, 27, 18], [30, 60, 12], [104, 40, 27], [8, 44, 18], [20, 12, 27], [62, 14, 40], [96, 10, 27]] },
      folk: [[31, 63, 31, 63], [42, 63, 42, 63], [37, 47, 45, 38], [30, 47, 30, 47], [29, 48, 29, 48], [48, 37, 66, 34], [78, 40, 88, 39], [92, 38, 104, 31], [22, 28, 25, 28], [70, 34, 70, 34]],
      props: [{ kind: 'beacon', ...mid(31, 49), r: 7, label: 'Rest at the campfire' }, post(41, 50, 'Arrival Shore. Follow the street west to reach the Tourist District.'), post(103, 28, 'Tourist District, groves 40 and 43 to 49'), look(28, 65, 'An anchor as tall as you. The rust says it has not been needed for a while.'), look(40, 61, 'Fresh fish on ice. The fishmonger has gone for a chat.')],
      breaks: things([[28, 62, 'crate'], [29, 64, 'barrel'], [45, 62, 'crate'], [44, 64, 'crate'], [12, 64, 'barrel'], [93, 63, 'crate'], [94, 62, 'barrel'], [19, 26, 'barrel'], [40, 64, 'stack'], [80, 36, 'stack']]), stones: rocks([[20, 40, 9], [55, 42, 8], [78, 45, 9], [99, 36, 7], [60, 30, 7], [30, 18, 9], [47, 24, 14], [94, 46, 15]]) });
  }

  // ================= Tourist District, groves 40 and 43-49 =================
  function tourist() {
    const B = board(120, 80), { rect, trunk, block, road } = B;
    // the ground: one piece of land for every grove, and two in the middle. Where they do not touch there is water, and the streets become bridges
    for (const [x, y, a, b] of [[17, 19, 16, 16], [46, 17, 14, 14], [74, 17, 14, 14], [104, 19, 13, 15], [17, 60, 16, 15], [46, 62, 14, 14], [74, 62, 14, 14], [104, 60, 13, 16], [59, 40, 21, 11], [103, 42, 11, 7], [15, 40, 9, 5], [83, 39, 8, 9]]) B.land(x, y, a, b, .9);
    const under = (x, y, a, b) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) if (B.at(i, j) < 3) B.set(i, j, T.GRASS); }, way = (P, wide) => road(P, wide, (t) => (t < 2 ? T.BRIDGE : t === T.GRASS || t === T.SAND || t === T.FLOOR ? T.STREET : null));
    // shops and houses [x, y, width, depth, door]: fronts to the south, with ground in front of every door
    const HOUSES = [[12, 7, 3], [21, 7, 3], [35, 9, 4], [51, 5, 2], [79, 7, 3], [94, 6, 3], [103, 6, 2]].map(([x, w, d]) => [x, 29, w, 5, d]).concat([[12, 7, 3], [21, 7, 3], [35, 9, 4], [64, 9, 4], [79, 7, 3], [93, 7, 3]].map(([x, w, d]) => [x, 45, w, 6, d]), [[51, 14, 5, 6, 2], [51, 59, 5, 5, 2], [78, 60, 8, 5, 4], [79, 4, 8, 4, 4], [14, 72, 7, 3, null], [66, 72, 7, 3, null], [38, 5, 7, 3, 3]]); for (const [x, y, w, h] of HOUSES) under(x - 2, y - 1, w + 4, h + 4);
    // squares around the groves, open places for people and stalls
    for (const [x, y, r] of [[20, 17, 7], [40, 17, 5], [68, 17, 5], [101, 17, 7], [20, 62, 6], [40, 62, 5], [68, 62, 5], [104, 63, 6]]) B.disc(x, y, r, T.FLOOR); rect(50, 44, 7, 9, T.FLOOR); rect(64, 28, 10, 8, T.FLOOR); rect(101, 44, 9, 9, T.FLOOR);
    // streets: two main ones cross in the middle; the others bend from grove to grove and close the rings
    way([[8, 11], [20, 8], [34, 11], [48, 11], [60, 9], [75, 9]], 4); way([[9, 69], [22, 69], [36, 70], [48, 69], [60, 70], [75, 69]], 4); way([[111, 13], [103, 8], [97, 9]], 4); way([[112, 68], [104, 72], [98, 73]], 4);
    way([[8, 26], [20, 26], [32, 25], [47, 26], [60, 25], [76, 26], [90, 25], [111, 26]], 4); way([[8, 56], [24, 55], [40, 56], [58, 55], [76, 56], [92, 55], [111, 56]], 4);
    way([[8, 11], [7, 26], [9, 40], [7, 56], [9, 69]], 4); way([[48, 11], [47, 26], [49, 40], [47, 56], [48, 69]], 4); way([[75, 9], [76, 26], [75, 40], [76, 56], [75, 69]], 4); way([[111, 13], [110, 26], [112, 40], [110, 56], [112, 68]], 4);
    way([[59.5, 5], [59.5, 8], [60.5, 24], [59.5, 40], [58.5, 56], [59.5, 71], [59.5, 80]], 6); way([[0, 39.5], [120, 39.5]], 6);
    trunk(20, 17, 4, 40, [[40, 3], [150, 3], [265, 2]]); trunk(40, 17, 3, 43, [[60, 2], [225, 2]]); trunk(68, 17, 3, 44, [[120, 2], [320, 2]]); trunk(101, 17, 4, 45, [[35, 3], [140, 2], [290, 3]]);
    trunk(20, 62, 3, 46, [[20, 3], [200, 3]]); trunk(40, 62, 3, 47, [[130, 2], [310, 2]]); trunk(68, 62, 3, 48, [[45, 2], [215, 2]]); trunk(104, 63, 3, 49, [[80, 3], [300, 2]]);
    for (const [x, y, w, h, d] of HOUSES) block(x, y, w, h, d);
    // the raised walks: a terrace on each side of the eastern canal, joined by a high bridge, with two more levels on the western one
    under(77, 10, 11, 14); under(92, 10, 5, 14); rect(78, 11, 10, 10, T.DECK, 1); rect(92, 11, 4, 10, T.DECK, 1); rect(88, 18, 1, 6, T.SHALLOW); rect(88, 14, 4, 4, T.BRIDGE, 1); rect(81, 21, 4, 1, T.STAIR_N); rect(92, 21, 4, 1, T.STAIR_N); rect(78, 11, 6, 7, T.DECK, 2); rect(84, 12, 1, 4, T.STAIR_W, 1); rect(78, 11, 3, 4, T.DECK, 3); rect(81, 11, 1, 3, T.STAIR_W, 2);
    // and one around grove 49
    under(90, 58, 10, 16); rect(92, 60, 5, 12, T.DECK, 1); rect(97, 64, 1, 4, T.STAIR_W); rect(93, 59, 3, 1, T.STAIR_S);
    B.tidy(); B.span(20, 17, 40, 17, 135, 17); B.span(40, 62, 68, 62, 120, 15); B.arch(68, 17, 56, 27, 165, 15); B.arch(101, 17, 113, 31, 170, 16); B.arch(20, 62, 30, 53, 120, 14);
    return finish('sab-tourist', B, { spawn: [53, 50],
      decor: { horizon: 5, lamps: [[11, 36], [19, 36], [28, 43], [45, 36], [56, 36], [63, 43], [73, 43], [78, 36], [92, 43], [101, 36], [50, 23], [57, 23], [79, 23], [98, 23], [24, 53], [45, 53], [63, 53], [79, 53], [100, 53], [57, 60], [62, 67], [57, 12], [62, 12]],
        stalls: [[66, 31], [70, 30], [103, 46], [107, 50], [51, 51], [55, 51], [25, 14], [105, 13], [24, 66], [44, 65]], planters: [[12, 35], [23, 43], [38, 43], [68, 43], [84, 43], [99, 35], [105, 35], [66, 36], [71, 28], [102, 52], [55, 44], [27, 18], [35, 13], [64, 12], [108, 61], [71, 66]], benches: [[52, 44], [68, 35], [106, 44], [13, 16], [44, 13], [97, 61]],
        signs: [[45, 43], [63, 36], [104, 42], [57, 26], [45, 58]], bits: [[27, 36, 'pots'], [73, 34, 'cart'], [85, 36, 'fishbox'], [43, 52, 'pots'], [100, 46, 'cart'], [25, 52, 'coil']], stones: [[13, 24], [30, 30], [44, 20], [72, 21], [108, 22], [14, 65], [35, 66], [73, 65], [110, 64], [88, 35], [31, 50]], islets: [[31, 78], [88, 77], [2, 78], [118, 78], [117, 3]], clusters: [[27, 12, 5], [14, 22, 5], [45, 21, 4], [73, 21, 4], [108, 21, 5], [14, 66, 5], [36, 66, 4], [73, 58, 4], [109, 66, 5], [31, 34, 6], [31, 45, 6], [89, 31, 6], [89, 48, 5], [30, 74, 7], [89, 70, 6], [3, 34, 6], [117, 46, 6]], springs: [[31, 32, 27], [31, 46, 27], [89, 30, 27], [89, 50, 27], [90, 65, 18], [3, 35, 40], [3, 46, 27], [117, 33, 40], [31, 74, 27], [60, 40, 8], [53, 48, 8], [68, 31, 8], [104, 48, 8]] },
      folk: [[17, 36, 17, 36], [18, 37, 18, 37], [22, 38, 34, 39], [40, 41, 54, 40], [41, 36, 41, 36], [42, 36, 42, 36], [53, 35, 53, 35], [65, 33, 65, 33], [67, 34, 67, 34], [70, 33, 72, 30], [66, 40, 84, 41], [82, 35, 82, 35], [83, 36, 83, 36], [95, 36, 95, 36], [94, 39, 108, 38], [104, 50, 104, 50], [105, 50, 105, 50], [54, 47, 54, 47], [52, 48, 52, 48], [60, 44, 60, 54], [48, 28, 48, 36], [26, 24, 42, 26], [64, 25, 74, 26], [96, 25, 108, 26], [14, 55, 26, 55], [36, 55, 50, 56], [68, 52, 68, 52], [64, 56, 74, 55], [82, 52, 82, 52], [13, 12, 20, 9], [44, 10, 54, 11], [84, 19, 92, 16], [94, 66, 94, 69], [58, 62, 59, 68]],
      props: [{ kind: 'beacon', ...mid(53, 46), r: 7, label: 'Rest at the campfire' }, post(112, 36, 'Tourist District, groves 40 and 43 to 49. East: the Arrival Shore.'), post(4, 36, 'West: Sabaody Park, groves 30 to 39. Follow the music.'), post(56, 74, 'South: grove 50 and the Shipyard. Notice of the Marines: grove 13 is being evacuated. Turn back.'), post(62, 7, 'North: open sea. Nothing but bubbles from here on.'), look(73, 35, 'Flowers for sale. The price is written on a petal, and the petal has blown away.'), look(100, 47, 'A cart of flowers. Somebody has already chosen the best ones.')],
      breaks: things([[50, 52, 'crate'], [51, 53, 'barrel'], [108, 45, 'crate'], [107, 46, 'crate'], [28, 32, 'barrel'], [87, 33, 'crate'], [86, 12, 'crate'], [65, 29, 'barrel'], [94, 71, 'crate'], [26, 71, 'barrel'], [43, 43, 'stack'], [62, 53, 'stack'], [86, 52, 'stack']]), stones: rocks([[27, 24, 9], [112, 22, 15], [33, 21, 8], [73, 13, 9], [30, 67, 14], [112, 62, 9]]) });
  }

  // ================= the people of the streets =================
  // nobody with a name: every look is drawn by lot, always the same for the same place
  const PICK = { hair: ['short', 'swept', 'ponytail', 'bun', 'curly', 'spiky'], cloth: ['shirt', 'vest', 'jacket', 'tunic', 'coat', 'shirt'], hue: ['#e8877a', '#f3c34f', '#6fb7e0', '#8ed1a0', '#c79be0', '#f2e6cf', '#e07aa8', '#5b8a8a'], legs: ['#3f5a86', '#7a5a4a', '#e6dcc8', '#4a4a6a', '#8a6a9a'], acc: ['none', 'wide', 'none', 'headband', 'none', 'scarf'], body: ['avg', 'slim', 'broad', 'heavy', 'slim'], age: ['adult', 'young', 'adult', 'elder', 'seasoned'] };
  function person([x0, y0, x1, y1], i) { const q = (L, k) => L[(i * k + (i >> 2) + x0) % L.length]; return { a: mid(x0, y0), b: mid(x1, y1), id: i, pace: 17 + (i * 7) % 12, sprite: { gender: i % 2 ? 'fem' : 'masc', body: q(PICK.body, 3), age: q(PICK.age, 7), race: 'human', style: 'bare', weapon: 'unarmed', look: { skin: (i * 5 + x0) % 6, hair: q(PICK.hair, 5), hairColor: (i * 3 + y0) % 8, eye: i % 6, face: 'soft', scar: 'none', tattoo: 'none', beard: i % 6 === 2 ? 'full' : 'none', clothes: q(PICK.cloth, 7), clothColor: 0, clothHex: q(PICK.hue, 3), trimHex: '#fff3d8', pantsHex: q(PICK.legs, 3), acc: q(PICK.acc, 5) } } }; }

  // ================= hand it over =================
  const BUILT = { 'sab-shore': shore, 'sab-tourist': tourist };
  for (const [id, make] of Object.entries(BUILT)) PLACES.add({ id, name: S.SECTIONS[id].name, make });
  for (const d of S.DOORS) PLACES.door({ ...d, x: d.x * TS + 8, y: d.y * TS + 8, w: (d.w || 1.5) * TS, h: (d.h || 1.5) * TS, arrive: { x: d.arrive.x * TS + 8, y: d.arrive.y * TS + 8, face: d.arrive.face }, open: d.open !== false && (S.BOAT || (d.from !== 'dawn' && d.to !== 'dawn')) });
  // the shops: a shop, its room and its two doors, from one line of the data
  for (const q of S.SHOPS) {
    const C = SHOPS.CATEGORIES[q.category];
    SHOPS.add({ id: q.id, category: q.category, name: q.name || C.name, island: 'sabaody', ...(q.refresh ? { refresh: q.refresh } : {}) }); ROOMS.add({ id: q.id, name: q.name || C.name, look: q.look || C.look || q.category, shop: q.id, ware: [...C.always, ...C.rotate], looks: q.looks }); ROOMS.house({ id: q.id, from: q.section, at: q.door, label: q.label, lock: q.lock });
  }
  // the houses that sell nothing: a hotel, a tavern. Their guests are people of the street who came in to sit down
  for (const q of S.INNS) { if (q.hall === 'casino') { CASINO.add({ id: q.id, name: q.name, person }); ROOMS.house({ id: q.id, from: q.section, at: q.door, label: q.label, lock: q.lock, out: CASINO.OUT }); continue; } ROOMS.add({ id: q.id, name: q.name, look: q.look, looks: q.looks, rest: q.rest, host: q.host, people: (q.guests || []).map(([x, y], i) => ({ ...person([x, y, x, y], i + 5), keeper: true })) }); ROOMS.house({ id: q.id, from: q.section, at: q.door, label: q.label, lock: q.lock }); }
  return { BUILT: Object.keys(BUILT), board, shut, mid, finish, finishSteps, post, look, things, rocks };
})();
