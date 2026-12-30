// The two little places of the first quest: the captain's cabin of the ship that came back, and the service compartment under it.
// What can be looked at or changes is drawn by story.js over these; here are the walls, the floors and the furniture.
'use strict';
{
  const { T, TS } = PLACES, { floor, sin, hypot } = Math;
  const mid = (x, y) => ({ x: x * TS + 8, y: y * TS + 8 });
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const rand = (i, j) => { const v = sin(i * 127.1 + j * 311.7) * 43758.5453; return v - floor(v); };
  const box = (g, x, y, w, h, c, lit, dark, edge = '#1c121c') => { R(g, edge, x - 2, y - 2, w + 4, h + 4); R(g, c, x, y, w, h); R(g, lit, x, y, w, 2); R(g, lit, x, y, 2, h); R(g, dark, x, y + h - 2, w, 2); R(g, dark, x + w - 2, y, 2, h); };
  // boards running left to right, each of its own shade, with their joints and nails
  function boards(g, x0, y0, w, h, cols, joint) {
    for (let j = 0; j * 12 < h; j++) { const y = y0 + j * 12, th = Math.min(12, h - j * 12); R(g, cols[floor(rand(j, 3) * cols.length)], x0, y, w, th); R(g, joint, x0, y + th - 2, w, 2);
      for (let x = x0 + floor(rand(j, 7) * 40) * 2; x < x0 + w; x += 96) { R(g, joint, x, y, 2, th); R(g, '#3a2420', x - 6, y + 4, 2, 2); R(g, '#3a2420', x + 6, y + 4, 2, 2); }
      for (let i = 0; i < w / 22; i++) R(g, 'rgba(40,20,16,.18)', x0 + floor(rand(i, j) * (w - 12) / 2) * 2, y + 2 + floor(rand(j, i) * 4) * 2, 6 + floor(rand(i, i + j) * 4) * 2, 2); }
  }
  // the shade a wall throws on the floor under it
  const skirt = (g, x, y, w) => { R(g, 'rgba(14,8,20,.45)', x, y, w, 4); R(g, 'rgba(14,8,20,.22)', x, y + 4, w, 6); };
  const plan = (w, h, solid, gap) => { const tiles = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const wall = y < 4 || x === 0 || x === w - 1 || (y === h - 1 && !(gap && x >= gap[0] && x <= gap[1])); tiles[y * w + x] = wall ? T.WALL : solid.some(([a, b, c, d]) => x >= a && x <= c && y >= b && y <= d) ? T.HULL : T.FLOOR; } return tiles; };
  const room = (w, h, tiles, spawn, obstacles, paint) => ({ w, h, tiles, high: null, spawn: mid(...spawn), props: [], obstacles, folk: [], foes: [], breaks: [], sealed: 0, room: true,
    *steps() { const c = document.createElement('canvas'); c.width = w * TS; c.height = h * TS; paint(c.getContext('2d')); this.ready = { c }; },
    paint(g) { const q = this.ready; this.ready = null; if (!q) paint(g); else if (g.canvas !== q.c) g.drawImage(q.c, 0, 0); } });

  // ---------- the captain's cabin ----------
  function cabin(g) {
    const W = 24 * TS, H = 15 * TS;
    R(g, '#150e18', 0, 0, W, H);
    // the back wall: the curve of the stern, ribs and three little windows with the sea light in them
    for (let x = TS; x < W - TS; x += 2) { const k = (x - W / 2) / (W / 2), y = 4 + Math.round(k * k * 7) * 2; R(g, floor(x / 14) % 2 ? '#5e3c34' : '#6a4438', x, y, 2, 64 - y); R(g, '#8a5c46', x, y, 2, 2); if (x % 14 === 0) R(g, '#3e2624', x, y, 2, 64 - y); }
    for (const x of [40, W / 2 - 2, W - 44]) box(g, x - 3, 8, 10, 54, '#744a34', '#9a6a48', '#4a2e26');
    for (const x of [96, 174, 252]) { box(g, x, 20, 36, 28, '#3a6a9a', '#9ad0e8', '#24486c', '#1c121c'); R(g, '#5a94bc', x + 2, 34, 32, 12); R(g, '#c8f0fa', x + 6, 24, 8, 2); R(g, '#744a34', x + 16, 20, 4, 28); R(g, '#744a34', x, 32, 36, 4); for (let i = 0; i < 3; i++) R(g, '#d8fbff', x + 6 + i * 10, 40 - (i % 2) * 6, 2, 2); }
    boards(g, TS, 64, W - 2 * TS, H - 64 - TS, ['#9a6844', '#8e5e40', '#a46e48'], '#5a3628');
    skirt(g, TS, 64, W - 2 * TS);
    for (const x of [0, W - TS]) { box(g, x + 2, 4, TS - 4, H - 8, '#5e3c34', '#7a5040', '#3e2624'); for (let y = 30; y < H - 20; y += 40) R(g, '#3e2624', x + 2, y, TS - 4, 4); }
    R(g, '#3e2624', TS, H - TS, W - 2 * TS, 4); R(g, '#5e3c34', TS, H - TS + 4, W - 2 * TS, TS - 4); // the near bulkhead, with its door
    R(g, '#8e5e40', 11 * TS, H - TS, 2 * TS, TS); R(g, '#f4e4b8', 11 * TS + 2, H - 4, 2 * TS - 4, 4); R(g, 'rgba(255,236,190,.25)', 11 * TS, H - 3 * TS, 2 * TS, 2 * TS);
    // a worn rug
    box(g, 8 * TS, 8 * TS, 8 * TS, 4 * TS, '#7a3040', '#9a4454', '#54202c', '#2a141c'); for (let x = 8 * TS + 8; x < 16 * TS - 8; x += 12) { R(g, '#d8a848', x, 8 * TS + 6, 4, 2); R(g, '#d8a848', x, 12 * TS - 8, 4, 2); }
    // the captain's desk, its chair pushed back a little, a lamp and a cup left upright
    R(g, 'rgba(14,8,20,.35)', 4 * TS - 4, 6 * TS - 2, 6 * TS + 8, 8);
    for (const x of [4 * TS + 2, 10 * TS - 10]) box(g, x, 5 * TS + 6, 8, 10, '#5a3624', '#83532f', '#3e2418');
    box(g, 4 * TS, 4 * TS + 6, 6 * TS, 20, '#83532f', '#b9804e', '#5a3624'); R(g, '#5a3624', 4 * TS, 4 * TS + 22, 6 * TS, 4); box(g, 4 * TS + 42, 5 * TS + 12, 12, 4, '#d8a848', '#f8dc80', '#96682a');
    box(g, 4 * TS + 8, 4 * TS + 4, 8, 10, '#d8a848', '#f8dc80', '#96682a'); R(g, '#ffe8a0', 4 * TS + 10, 4 * TS - 2, 4, 6); // the lamp
    box(g, 9 * TS - 4, 4 * TS + 10, 8, 8, '#e4e0d8', '#fdfbf2', '#aaa2b6'); R(g, '#e4e0d8', 9 * TS + 6, 4 * TS + 12, 2, 4); // the cup
    R(g, 'rgba(236,224,200,.55)', 4 * TS + 20, 4 * TS + 10, 14, 10); // the clean shape in the dust
    box(g, 7 * TS - 6, 7 * TS + 8, 28, 24, '#744a34', '#9a6a48', '#4a2e26'); box(g, 7 * TS - 2, 7 * TS + 12, 20, 12, '#7a3040', '#9a4454', '#54202c'); // the chair
    // the storage boards, with coils and jars
    R(g, 'rgba(14,8,20,.35)', 17 * TS - 4, 6 * TS - 2, 5 * TS + 8, 8);
    box(g, 17 * TS, 4 * TS + 8, 5 * TS, 8, '#83532f', '#b9804e', '#5a3624'); box(g, 17 * TS, 5 * TS + 8, 5 * TS, 8, '#83532f', '#b9804e', '#5a3624'); for (const x of [17 * TS + 2, 22 * TS - 8]) box(g, x, 4 * TS - 6, 6, 40, '#5a3624', '#83532f', '#3e2418');
    for (const [x, c, l] of [[17 * TS + 14, '#5aa890', '#9adcc4'], [17 * TS + 30, '#c8743c', '#e89c64'], [21 * TS - 4, '#646a9c', '#98a0d0']]) box(g, x, 4 * TS - 6, 10, 12, c, l, '#38304a');
    for (let k = 0; k < 3; k++) box(g, 18 * TS + k * 3, 5 * TS - 2 + k * 3, 20 - k * 6, 4, '#c8a870', '#e8d0a0', '#90744c');
    // a chest and two barrels
    box(g, TS + 8, 11 * TS, 40, 26, '#744a34', '#9a6a48', '#4a2e26'); R(g, '#98a0ae', TS + 8, 11 * TS + 8, 40, 2); box(g, TS + 24, 11 * TS + 8, 8, 8, '#d8a848', '#f8dc80', '#96682a');
    for (const [x, y] of [[21 * TS, 10 * TS], [21 * TS - 14, 11 * TS + 8]]) { R(g, 'rgba(14,8,20,.35)', x - 2, y + 22, 26, 6); box(g, x + 2, y, 18, 26, '#8e5e40', '#b9804e', '#5a3624'); R(g, '#646a7c', x, y + 4, 22, 2); R(g, '#646a7c', x, y + 20, 22, 2); }
  }
  PLACES.add({ id: 'q1-cabin', name: 'The captain’s cabin', make: () => room(24, 15, plan(24, 15, [[4, 4, 9, 5], [17, 4, 21, 5], [1, 11, 3, 12]], [11, 12]), [12, 11],
    [{ ...mid(21, 10), r: 13, kind: 'decor' }, { ...mid(20, 11), r: 12, kind: 'decor' }], cabin) });

  // ---------- the service compartment under the ship ----------
  function hold(g) {
    const W = 44 * TS, H = 24 * TS;
    R(g, '#0c0a14', 0, 0, W, H);
    // the back wall: wet planking between ribs, mangrove roots pushing through, two pipes
    for (let x = TS; x < W - TS; x += 16) { R(g, floor(x / 16) % 3 ? '#3c3446' : '#433a4c', x, 4, 16, 60); R(g, '#282230', x, 4, 2, 60); }
    for (let x = 48; x < W - 30; x += 112) box(g, x, 2, 12, 62, '#5a3e3a', '#7a564a', '#382626');
    for (const [y, c, l, d] of [[14, '#4f8a82', '#7ab8a8', '#30585c'], [30, '#8a6a48', '#b89468', '#5a4230']]) { box(g, TS + 2, y, W - 2 * TS - 4, 8, c, l, d); for (let x = 60; x < W - 40; x += 88) box(g, x, y - 2, 6, 12, '#98a0ae', '#d0d6e0', '#646a7c'); }
    for (let x = TS; x < W - TS; x += 6) if (rand(x, 1) > .7) R(g, '#8ce0d0', x, 6 + floor(rand(x, 2) * 4) * 2, 2, 2); // damp, and small bubbles clinging above
    boards(g, TS, 64, W - 2 * TS, H - 64 - 2 * TS, ['#4e4454', '#453c4c', '#57495a'], '#2a2232');
    skirt(g, TS, 64, W - 2 * TS);
    for (let k = 0; k < 90; k++) { const x = TS + 8 + floor(rand(k, 11) * (W - 3 * TS) / 2) * 2, y = 72 + floor(rand(k, 12) * (H - 72 - 3 * TS) / 2) * 2; if (k % 9 === 0) { R(g, 'rgba(120,200,210,.16)', x, y, 26, 8); R(g, 'rgba(120,200,210,.16)', x + 6, y - 2, 14, 12); R(g, 'rgba(226,252,255,.35)', x + 8, y + 2, 6, 2); } else R(g, 'rgba(20,14,26,.35)', x, y, 4, 2); }
    for (const x of [0, W - TS]) { box(g, x + 2, 4, TS - 4, H - 8, '#3a2e3c', '#524254', '#241c2a'); for (let y = 40; y < H - 20; y += 48) box(g, x + 2, y, TS - 4, 6, '#5a3e3a', '#7a564a', '#382626'); }
    box(g, TS, H - 2 * TS + 4, W - 2 * TS, 2 * TS - 8, '#342a38', '#524254', '#1c1622');
    // the hatch overhead: a square of harbour light and the ladder down to it
    R(g, 'rgba(190,230,255,.14)', 2 * TS, 4 * TS, 5 * TS, 3 * TS); R(g, 'rgba(190,230,255,.12)', 3 * TS, 4 * TS, 3 * TS, 4 * TS);
    box(g, 3 * TS, 8, 40, 30, '#a8d8f0', '#e8fcff', '#5a8ab0'); for (const x of [3 * TS + 6, 3 * TS + 30]) box(g, x, 10, 4, 86, '#83532f', '#b9804e', '#5a3624'); for (let y = 20; y < 96; y += 14) box(g, 3 * TS + 8, y, 24, 4, '#a8713f', '#c89058', '#744a2c');
    // resin channels, from the mechanism along the floor to the keel
    for (const P of [[[30, 6], [30, 9], [24, 9], [24, 17], [6, 17]], [[30, 9], [38, 9], [41, 9]], [[24, 13], [12, 13], [12, 18]]]) for (let i = 1; i < P.length; i++) { const [a, b] = P[i - 1], [c, d] = P[i], x = Math.min(a, c) * TS + 6, y = Math.min(b, d) * TS + 6, w = Math.abs(c - a) * TS + 4, h = Math.abs(d - b) * TS + 4; R(g, '#241c2a', x - 2, y - 2, w + 4, h + 4); R(g, '#3f8a86', x, y, w, h); R(g, '#7ad0bc', x, y, w > h ? w : 2, w > h ? 2 : h); }
    // the empty cargo frames, bolted down
    for (let k = 0; k < 3; k++) { const x = (12 + k * 2.6) * TS, y = 5 * TS; R(g, 'rgba(14,8,20,.35)', x - 2, y + 26, 34, 8); for (const dy of [0, 26]) box(g, x, y + dy, 30, 4, '#8a6a48', '#b89468', '#5a4230'); for (const dx of [0, 26]) box(g, x + dx, y - 14, 4, 46, '#8a6a48', '#b89468', '#5a4230'); for (const [dx, dy] of [[1, 1], [27, 1], [1, 27], [27, 27]]) R(g, '#d0d6e0', x + dx, y + dy, 2, 2); }
    // the cable over its wheel, into a narrow tunnel between the roots
    R(g, '#08060e', 34 * TS, 10, 4 * TS, 54); R(g, '#08060e', 34 * TS + 8, 4, 4 * TS - 16, 8);
    for (const [x, w] of [[34 * TS - 6, 10], [38 * TS - 6, 12], [36 * TS + 8, 6]]) for (let y = 4; y < 64; y += 2) { const s = Math.round(sin(y / 11 + x) * 2) * 2; R(g, '#2a1a1c', x + s - 2, y, w + 4, 2); R(g, '#5e4038', x + s, y, w, 2); R(g, '#83604c', x + s, y, 2, 2); }
    for (let x = 0; x < 58; x += 2) R(g, '#c8b080', 35 * TS - 8 + x, 76 - Math.round(x * .7), 2, 2);
    box(g, 35 * TS - 14, 68, 16, 16, '#646a7c', '#98a0ae', '#464a5c'); R(g, '#1c121c', 35 * TS - 8, 74, 4, 4); box(g, 35 * TS - 10, 84, 8, 12, '#5a3e3a', '#7a564a', '#382626');
    // the metal contact plate under the mechanism
    box(g, 28 * TS, 7 * TS + 4, 4 * TS, 18, '#646a7c', '#98a0ae', '#464a5c'); for (let x = 28 * TS + 6; x < 32 * TS - 6; x += 10) { R(g, '#98a0ae', x, 7 * TS + 9, 4, 2); R(g, '#464a5c', x + 4, 7 * TS + 15, 4, 2); }
    // boot prints: several people, heading for the mechanism
    for (let i = 0; i < 16; i++) { const x = 7 * TS + i * 20 + (i % 3) * 6, y = 12 * TS - floor(i * 3.5) + (i & 1 ? 14 : 0); for (const [dx, dy, w, h] of [[0, 0, 8, 6], [2, -2, 6, 2], [-6, 2, 4, 4]]) R(g, 'rgba(206,190,160,.5)', x + dx, y + dy, w, h); R(g, 'rgba(20,14,26,.4)', x + 2, y + 2, 2, 2); }
    // the service passage east, shut by a pressure door, with the pipe that leaves into the roots
    R(g, '#08060e', W - 3 * TS, 4 * TS + 2, 2 * TS, 5 * TS); box(g, W - 3 * TS + 6, 5 * TS, 22, 62, '#4c5268', '#6c748c', '#323648'); for (const dy of [8, 30, 52]) for (const dx of [3, 17]) R(g, '#d0d6e0', W - 3 * TS + 6 + dx, 5 * TS + dy, 2, 2); box(g, W - 3 * TS + 10, 6 * TS + 10, 14, 14, '#d8a848', '#f8dc80', '#96682a'); R(g, '#1c121c', W - 3 * TS + 15, 6 * TS + 15, 4, 4);
    // coils, a drum and crates along the walls
    for (const [x, y] of [[2, 19], [3.4, 20], [39, 18], [40.4, 19.4]]) { R(g, 'rgba(14,8,20,.35)', x * TS - 2, y * TS + 14, 26, 6); box(g, x * TS, y * TS - 8, 22, 24, '#744a34', '#9a6a48', '#4a2e26'); R(g, '#98a0ae', x * TS, y * TS - 2, 22, 2); }
  }
  PLACES.add({ id: 'q1-hold', name: 'Beneath the ship', make: () => room(44, 24, plan(44, 24, [[12, 4, 18, 6], [28, 4, 32, 5], [41, 4, 42, 9]]), [5, 8],
    [{ x: 19 * TS + 8, y: 16 * TS + 6, r: 11, kind: 'decor' }, { x: 2.7 * TS, y: 19.6 * TS, r: 18, kind: 'decor' }, { x: 40 * TS, y: 19 * TS, r: 18, kind: 'decor' }], hold) });

  // the ways in and out. They are walked by the story (story.js calls travel with these names), so the doors themselves lie where no foot can go
  const way = (id, from, to, at, arrive, face) => PLACES.door({ id, from, to, at, x: 8, y: 8, w: 2, h: 2, walk: true, label: '', arrive: { ...mid(...arrive), face } });
  way('q1-plank', 'sab-yard', 'q1-cabin', 'q1-gang', [174, 51], Math.PI / 2);
  way('q1-gang', 'q1-cabin', 'sab-yard', 'q1-plank', [12, 12], -Math.PI / 2);
  way('q1-hatch', 'sab-yard', 'q1-hold', 'q1-ladder', [170, 51], Math.PI / 2);
  way('q1-ladder', 'q1-hold', 'sab-yard', 'q1-hatch', [4, 8], 0);
}
