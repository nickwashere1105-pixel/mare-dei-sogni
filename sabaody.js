// Sabaody Archipelago: the shape of the sections you walk on. Greybox (Step 3): plain colours and simple shapes, to test how the place plays. The art comes later.
// Facts (groves, districts, doors, enemies) are in sabaody-data.js; here only where things stand. Positions are in tiles.
'use strict';
window.SABAODYMAP = (() => {
  const { T, TS } = PLACES, S = SABAODY, { sin, cos, hypot, atan2, round, floor, PI } = Math;

  // ================= the drawing board =================
  function board(w, h) {
    const tiles = new Uint8Array(w * h), high = new Uint8Array(w * h), B = { w, h, tiles, high, trunks: [], blocks: [] };
    const set = (x, y, t, l = 0) => { if (x >= 0 && y >= 0 && x < w && y < h) { tiles[y * w + x] = t; high[y * w + x] = l; } }, at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : tiles[y * w + x]);
    B.set = set; B.at = at; B.rect = (x, y, a, b, t, l) => { for (let j = y; j < y + b; j++) for (let i = x; i < x + a; i++) set(i, j, t, l); };
    // a piece of land with a wavy coast: shallows, sand, grass
    B.land = (cx, cy, rx, ry, grass = .84) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const a = atan2(y - cy, x - cx), d = hypot((x - cx) / rx, (y - cy) / ry) + sin(a * 3 + cx) * .035 + sin(a * 7 + cy) * .02, k = d < grass ? T.GRASS : d < 1 ? T.SAND : d < 1 + 3 / rx ? T.SHALLOW : -1; if (k > at(x, y)) set(x, y, k); } };
    B.disc = (cx, cy, r, t, l) => { for (let y = floor(cy - r); y <= cy + r; y++) for (let x = floor(cx - r); x <= cx + r; x++) if (hypot(x - cx, y - cy) <= r + .3) set(x, y, t, l); };
    // a road through points. over(tile) says what it becomes on each ground: a street on land, a bridge on water
    B.road = (P, wide, over) => { for (let s = 1; s < P.length; s++) { const [ax, ay] = P[s - 1], [bx, by] = P[s], n = Math.ceil(hypot(bx - ax, by - ay) * 2); for (let i = 0; i <= n; i++) { const X = ax + (bx - ax) * i / n, Y = ay + (by - ay) * i / n; for (let b = 0; b < wide; b++) for (let a = 0; a < wide; a++) { const x = round(X - (wide - 1) / 2 + a), y = round(Y - (wide - 1) / 2 + b), t = over(at(x, y)); if (t != null) set(x, y, t); } } } };
    // a mangrove: a round trunk that nobody crosses, and roots that stop the feet but not the eyes. roots = [angle in degrees, length]
    B.trunk = (cx, cy, r, grove, roots = []) => { for (const [deg, len] of roots) { let a = deg * PI / 180, x = cx + cos(a) * r, y = cy + sin(a) * r; for (let i = 0; i < len * 2; i++) { a += .05 * (deg % 2 ? 1 : -1); x += cos(a) * .5; y += sin(a) * .5; const W = i < len ? 2 : 1; for (let b = 0; b < W; b++) for (let c = 0; c < W; c++) if (at(round(x) + c, round(y) + b) !== T.TRUNK) set(round(x) + c, round(y) + b, T.ROOT); } } B.disc(cx, cy, r, T.TRUNK); B.trunks.push({ x: cx, y: cy, r, grove }); };
    // a building: nobody enters yet. door = where its entrance is on the south front, in tiles from the left (none: just a block)
    B.block = (x, y, a, b, door = null, c = 0) => { B.rect(x, y, a, b, T.BLOCK); B.blocks.push({ x, y, w: a, h: b, door, c: (x * 7 + y * 3 + c) % 5 }); };
    // ground that cannot be reached from the start becomes roots: nobody can end up closed in a hole. sealed = how many tiles (checked by the tools)
    B.seal = (sx, sy) => { const ok = (x, y) => { const X = x * TS + 8, Y = y * TS + 8; return PLACES.body(B, X, Y, X, Y, 6); }, seen = new Uint8Array(w * h), Q = [[sx, sy]]; seen[sy * w + sx] = 1; while (Q.length) { const [x, y] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= w || Y >= h || seen[Y * w + X] || !ok(X, Y) || !PLACES.join(B, x * TS + 8, y * TS + 8, X * TS + 8, Y * TS + 8)) continue; seen[Y * w + X] = 1; Q.push([X, Y]); } } B.sealed = 0; for (let i = 0; i < w * h; i++) if (PLACES.TILES[tiles[i]].walk && !seen[i]) { const x = i % w, y = floor(i / w); if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => x + a >= 0 && x + a < w && y + b >= 0 && y + b < h && seen[(y + b) * w + x + a])) { tiles[i] = T.ROOT; high[i] = 0; B.sealed++; } } };
    return B;
  }
  const mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  const post = (x, y, text) => ({ kind: 'post', ...mid(x, y), r: 5, text, label: 'Read the sign', say: text });
  const shut = (x, y, text) => ({ kind: 'post', ...mid(x, y), r: 5, text: 'CLOSED', label: 'Read the sign', say: text });
  const things = (L) => L.map(([x, y, kind], id) => ({ ...mid(x, y), r: COMBAT.OBJECTS[kind].r, kind, gone: 0, id }));
  const rocks = (L) => L.map(([x, y, r]) => ({ ...mid(x, y), r, kind: 'rock' }));
  // what every section hands to PLACES
  function finish(id, B, { spawn, props, breaks = [], stones = [] }) {
    B.seal(...spawn); const shops = B.blocks.filter((b) => b.door != null).map((b) => ({ kind: 'shop', ...mid(b.x + b.door, b.y + b.h), r: 0, label: 'Knock on the door', say: 'Nobody answers. This shop will open in a later stage.' })), all = [...props, ...shops];
    return { w: B.w, h: B.h, tiles: B.tiles, high: B.high, sealed: B.sealed, trunks: B.trunks, blocks: B.blocks, spawn: mid(...spawn), props: all, breaks, obstacles: [...all.filter((p) => p.r).map((p) => ({ x: p.x, y: p.y, r: p.r, kind: p.kind })), ...breaks, ...stones], foes: S.FOES.filter((f) => f.section === id).map((f) => [f.kind, f.x * TS + 8, f.y * TS + 8]), paint: (g) => paint(g, B) };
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
    return finish('sab-shore', B, { spawn: [36, 58],
      props: [{ kind: 'beacon', ...mid(31, 49), r: 7, label: 'Rest at the campfire' }, post(41, 50, 'Arrival Shore. Follow the street east to reach the Tourist District.'), post(103, 28, 'Tourist District, groves 40 and 43 to 49')],
      breaks: things([[28, 62, 'crate'], [29, 64, 'barrel'], [45, 62, 'crate'], [44, 64, 'crate'], [12, 64, 'barrel'], [93, 63, 'crate'], [94, 62, 'barrel'], [19, 26, 'barrel']]), stones: rocks([[20, 40, 9], [55, 42, 8], [78, 45, 9], [99, 36, 7], [60, 30, 7], [30, 18, 9]]) });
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
    way([[59.5, 0], [59.5, 8], [60.5, 24], [59.5, 40], [58.5, 56], [59.5, 71], [59.5, 80]], 6); way([[0, 39.5], [120, 39.5]], 6);
    trunk(20, 17, 4, 40, [[40, 3], [150, 3], [265, 2]]); trunk(40, 17, 3, 43, [[60, 2], [225, 2]]); trunk(68, 17, 3, 44, [[120, 2], [320, 2]]); trunk(101, 17, 4, 45, [[35, 3], [140, 2], [290, 3]]);
    trunk(20, 62, 3, 46, [[20, 3], [200, 3]]); trunk(40, 62, 3, 47, [[130, 2], [310, 2]]); trunk(68, 62, 3, 48, [[45, 2], [215, 2]]); trunk(104, 63, 3, 49, [[80, 3], [300, 2]]);
    for (const [x, y, w, h, d] of HOUSES) block(x, y, w, h, d);
    // the raised walks: a terrace on each side of the eastern canal, joined by a high bridge, with two more levels on the western one
    under(77, 10, 11, 14); under(92, 10, 5, 14); rect(78, 11, 10, 10, T.DECK, 1); rect(92, 11, 4, 10, T.DECK, 1); rect(88, 18, 1, 6, T.SHALLOW); rect(88, 14, 4, 4, T.BRIDGE, 1); rect(81, 21, 4, 1, T.STAIR_N); rect(92, 21, 4, 1, T.STAIR_N); rect(78, 11, 6, 7, T.DECK, 2); rect(84, 12, 1, 4, T.STAIR_W, 1); rect(78, 11, 3, 4, T.DECK, 3); rect(81, 11, 1, 3, T.STAIR_W, 2);
    // and one around grove 49
    under(90, 58, 10, 16); rect(92, 60, 5, 12, T.DECK, 1); rect(97, 64, 1, 4, T.STAIR_W); rect(93, 59, 3, 1, T.STAIR_S);
    // roads that are not open yet: a barrier across each of them
    rect(57, 2, 6, 1, T.BLOCK); rect(57, 77, 6, 1, T.BLOCK); rect(117, 37, 1, 6, T.BLOCK);
    return finish('sab-tourist', B, { spawn: [53, 50],
      props: [{ kind: 'beacon', ...mid(53, 46), r: 7, label: 'Rest at the campfire' }, post(9, 36, 'Tourist District, groves 40 and 43 to 49. West: the Arrival Shore.'), shut(62, 5, 'The road to the Shipyard, groves 50 to 59, is closed for now.'), shut(57, 74, 'The road to the Lawless District, groves 1 to 29, is closed for now.'), shut(115, 37, 'The road to Sabaody Park, groves 30 to 39, is closed for now.')],
      breaks: things([[50, 52, 'crate'], [51, 53, 'barrel'], [108, 45, 'crate'], [107, 46, 'crate'], [28, 32, 'barrel'], [87, 33, 'crate'], [86, 12, 'crate'], [65, 29, 'barrel'], [94, 71, 'crate'], [26, 71, 'barrel']]) });
  }

  // ================= the picture =================
  // each ground has its own colour; higher is lighter, and a dark edge shows where a level ends. Solid things have an outline
  const COL = { [T.DEEP]: '#17486e', [T.SHALLOW]: '#3f8fae', [T.SAND]: '#d8c594', [T.GRASS]: '#5f8f5a', [T.STREET]: '#a89d86', [T.DECK]: '#8f6c48', [T.BRIDGE]: '#a27a4c', [T.ROOT]: '#4f3a2e', [T.TRUNK]: '#5d4336', [T.HULL]: '#5a3626' }, FLOORS = ['#93949c', '#a4a6ae', '#b6b8c0', '#c8cad2'], DECKS = ['#8f6c48', '#a98258', '#c39a6c', '#dcb484'], ROOF = ['#7a4a52', '#4a6480', '#7a6a3e', '#5c5280', '#47705c'], FACE = ['#4e2e34', '#2e4056', '#4c4226', '#393354', '#2b463a'];
  const BITS = [[7, 5, 5, 5, 7], [2, 6, 2, 2, 7], [7, 1, 7, 4, 7], [7, 1, 7, 1, 7], [5, 5, 7, 1, 1], [7, 4, 7, 1, 7], [7, 4, 7, 5, 7], [7, 1, 1, 1, 1], [7, 5, 7, 5, 7], [7, 5, 7, 1, 7]];
  function number(g, n, x, y, k, c) { const s = String(n); let X = round(x - (s.length * 4 - 1) * k / 2); for (const d of s) { BITS[+d].forEach((b, j) => { for (let i = 0; i < 3; i++) if (b & (4 >> i)) { g.fillStyle = c; g.fillRect(X + i * k, round(y - 2.5 * k) + j * k, k, k); } }); X += 4 * k; } }
  function paint(g, B) {
    const { w, h, tiles, high } = B, R = PLACES.TILES, solid = (t) => t === T.TRUNK || t === T.ROOT || t === T.HULL;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, t = tiles[i], l = high[i], X = x * TS, Y = y * TS, st = R[t].stair;
      g.fillStyle = t === T.FLOOR ? FLOORS[l] : t === T.DECK || st || (t === T.BRIDGE && l) ? DECKS[l] : t === T.BLOCK ? '#3a3440' : COL[t] || '#000'; g.fillRect(X, Y, TS, TS);
      if (t === T.DECK || t === T.BRIDGE) { g.fillStyle = 'rgba(0,0,0,.16)'; for (let k = 0; k < 4; k++) g.fillRect(X, Y + k * 4 + 3, TS, 1); g.fillRect(X + ((x + y) % 2 ? 3 : 11), Y, 1, TS); }
      if (t === T.STREET || t === T.FLOOR) { g.fillStyle = 'rgba(0,0,0,.09)'; g.fillRect(X, Y + 15, TS, 1); g.fillRect(X + (y % 2 ? 7 : 15), Y, 1, TS); }
      if (t === T.GRASS || t === T.SAND) { g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(X + (x * 5 + y * 3) % 13, Y + (x * 3 + y * 7) % 13, 2, 1); }
      if (st) { g.fillStyle = 'rgba(255,240,210,.4)'; for (let k = 0; k < 4; k++) if (st === 'n' || st === 's') g.fillRect(X, Y + k * 4, TS, 2); else g.fillRect(X + k * 4, Y, 2, TS); }
      if (R[t].walk && !st) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= w || v >= h) continue; const j = v * w + u, o = R[tiles[j]]; if (o.walk && high[j] < l && !o.stair) { g.fillStyle = b > 0 ? '#3d2c20' : '#5a4230'; if (b > 0) g.fillRect(X, Y + 9, TS, 7); else if (b < 0) g.fillRect(X, Y, TS, 2); else g.fillRect(a > 0 ? X + 13 : X, Y, 3, TS); } else if ((t === T.DECK || t === T.BRIDGE) && !o.walk && !o.wall && !o.low) { g.fillStyle = '#4e3826'; if (b) g.fillRect(X, b > 0 ? Y + 13 : Y, TS, b > 0 ? 3 : 2); else g.fillRect(a > 0 ? X + 14 : X, Y, 2, TS); } }
      if (solid(t)) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (B.at(x + a, y + b) !== t && !(t === T.ROOT && B.at(x + a, y + b) === T.TRUNK)) { g.fillStyle = '#241812'; if (b) g.fillRect(X, b > 0 ? Y + 14 : Y, TS, 2); else g.fillRect(a > 0 ? X + 14 : X, Y, 2, TS); }
      if (t === T.ROOT) { g.fillStyle = '#7b5c48'; g.fillRect(X + 4, Y + 4, 8, 3); } if (t === T.HULL) { g.fillStyle = '#7a4c36'; g.fillRect(X, Y + 5, TS, 2); }
    }
    for (const t of B.trunks) { const X = t.x * TS + 8, Y = t.y * TS + 8; for (const [k, c] of [[.82, '#6e5142'], [.55, '#80604e'], [.28, '#93725e']]) { g.fillStyle = c; g.beginPath(); g.ellipse(X, Y, t.r * TS * k, t.r * TS * k * .92, 0, 0, 7); g.fill(); } if (t.grove) { g.fillStyle = '#efe6d0'; g.fillRect(X - 25, Y - 16, 50, 32); g.fillStyle = '#241812'; g.fillRect(X - 23, Y - 14, 46, 28); number(g, t.grove, X, Y, 4, '#f4ecd8'); } }
    for (const b of B.blocks) { const X = b.x * TS, Y = b.y * TS, W = b.w * TS, H = b.h * TS; g.fillStyle = '#17131c'; g.fillRect(X, Y, W, H); g.fillStyle = ROOF[b.c]; g.fillRect(X + 2, Y + 2, W - 4, H - 28); g.fillStyle = 'rgba(255,255,255,.12)'; for (let k = 8; k < H - 30; k += 9) g.fillRect(X + 2, Y + k, W - 4, 2); g.fillStyle = FACE[b.c]; g.fillRect(X + 2, Y + H - 26, W - 4, 24); if (b.door != null) { const D = X + b.door * TS + 8; g.fillStyle = '#e8d9a8'; g.fillRect(D - 24, Y + H - 26, 48, 4); g.fillStyle = '#17131c'; g.fillRect(D - 9, Y + H - 21, 18, 21); g.fillStyle = '#c9a25a'; g.fillRect(D - 7, Y + H - 19, 14, 19); g.fillStyle = 'rgba(232,217,168,.5)'; g.fillRect(D - 12, Y + H + 1, 24, 12); } }
  }

  // ================= hand it over =================
  const BUILT = { 'sab-shore': shore, 'sab-tourist': tourist };
  for (const [id, make] of Object.entries(BUILT)) PLACES.add({ id, name: S.SECTIONS[id].name, make });
  for (const d of S.DOORS) PLACES.door({ ...d, x: d.x * TS + 8, y: d.y * TS + 8, w: (d.w || 1.5) * TS, h: (d.h || 1.5) * TS, arrive: { x: d.arrive.x * TS + 8, y: d.arrive.y * TS + 8, face: d.arrive.face }, open: d.open !== false && (S.BOAT || (d.from !== 'dawn' && d.to !== 'dawn')) });
  return { BUILT: Object.keys(BUILT), board, paint };
})();
