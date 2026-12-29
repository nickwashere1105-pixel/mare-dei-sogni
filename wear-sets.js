// Mare dei Sogni — whole outfits of one character, head to foot. Each set is a few ordinary items (head, body, legs, two accessories) that carry `set`: the Clothing Chest can put them all on at once.
// The drawings are on the big pixels (look.deco, painted by chunk.js); wear-art.js gets what it needs for the menus and the forms of the fruits.
'use strict';
(() => {
  const L = WEAR.LOOKS, D = WEAR.DECO, R = Math.round, F = Math.floor;

  // ================= Imu =================
  const INK = '#17121c', SHEEN = '#40364e', RED = '#c4242c', REDD = '#851822', REDL = '#e8483c', LINING = '#2c1220', BONE = '#f4f0e4', BONED = '#b8b0a4', YEL = '#f0bc2c', YELD = '#b8821c', WHITE = '#f8f6ee', STEEL = '#aab0bc', STEELD = '#5c6272', FUR = '#dcb474', FURD = '#a87c44', HIDE = '#5c3418';
  const line = (k, x0, y0, x1, y1, c) => { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) k.put(R(x0 + (x1 - x0) * i / n), R(y0 + (y1 - y0) * i / n), c); };

  // ---------- the horns, and the black ring of eyes behind the head ----------
  const HORN = { front: [[1, 0], [1, -1], [0, -2], [0, -3], [1, -4]], side: [[4, 0], [4, -1], [3, -2], [3, -3], [4, -4]] };
  const horns = (put, hx, hy, side) => { const paint = (P, m) => P.forEach(([x, y], n) => { put(hx + (m ? 7 - x : x), hy + y, INK); if (n < 2) put(hx + (m ? 6 - x : x + 1), hy + y, n ? INK : SHEEN); }); if (side) paint(HORN.side); else { paint(HORN.front); paint(HORN.front, 1); } };
  if (window.CHUNK) CHUNK.HATS.imucrown = ({ hx, hy, side }) => horns(CHUNK.brush.put, hx, hy, side);
  const eye = (k, x, y, n) => { k.put(x, y, n % 3 ? '#f08a28' : '#e03424'); };
  const ring = (k) => { const hy = k.ty - 8, flick = F(k.t / 160);
    if (k.side) { for (let y = -7; y <= 7; y++) { const x = k.cx - 6 + R((y * y) / 18); k.put(x, hy + 1 + y, INK); k.put(x - 1, hy + 1 + y, INK); if ((y + flick) % 4 === 0) k.put(x - 2, hy + y, INK); if (y % 4 === 1) eye(k, x - 1, hy + 1 + y, y + 8); } return; }
    const cx = k.cx - .5, cy = hy;
    for (let j = -10; j <= 6; j++) for (let i = -11; i <= 11; i++) { const r = Math.hypot(i / 1.12, j), a = Math.atan2(j, i); if (j > 6 || r < 7 || r > 9.4) continue; k.put(Math.ceil(cx + i), cy + j, INK); }
    for (let n = 0; n < 16; n++) { const a = Math.PI * (.86 + n * 1.28 / 15), h = 1 + ((n * 5 + flick) % 3); line(k, cx + Math.cos(a) * 9.8 + .5, cy + Math.sin(a) * 9, cx + Math.cos(a + .14) * (9.8 + h) + .5, cy + Math.sin(a + .14) * (9 + h * .6), INK); }
    for (let n = 0; n < 9; n++) { const a = Math.PI * (.93 + n * 1.14 / 8); eye(k, Math.ceil(cx + Math.cos(a) * 9), cy + R(Math.sin(a) * 8), n + 1); } };
  D.imu_ring = { rear(k) { if (!k.back) ring(k); }, over(k) { if (k.back) ring(k); } };

  // ---------- the red cape: a high collar, a dark lining, black and white flames at the hem ----------
  const FLAME = [3, 1, 2, 4, 2, 1, 3];
  const flames = (k, x0, x1, bottom) => { for (let x = x0; x <= x1; x++) { const h = FLAME[(x + 70 + F(k.t / 220)) % 7]; for (let j = 0; j < h; j++) k.put(x, bottom - j, j === h - 1 ? WHITE : INK); k.put(x, bottom + 1, x % 3 ? INK : WHITE); } };
  const cape = (k) => { const top = k.ty, bottom = k.floor - 2, n = bottom - top;
    for (let y = 0; y <= n; y++) { const g = R(y * 3 / n);
      if (k.side) { const b = k.blow(y, n), x0 = k.cx - 4 - g - b, x1 = k.cx - 1 - (b >> 1); for (let x = x0; x <= x1; x++) k.put(x, top + y, x === x0 ? REDD : x < x1 - 1 ? RED : LINING); }
      else { const x0 = k.cx - 6 - g, x1 = k.cx + 5 + g; for (let x = x0; x <= x1; x++) { const edge = Math.min(x - x0, x1 - x); k.put(x, top + y, k.back ? (edge === 0 ? REDD : x < k.cx - 2 ? REDL : (x - k.cx + 40) % 4 === 3 && y > 2 ? REDD : RED) : edge === 0 ? REDD : edge < 2 ? RED : LINING); } } }
    if (k.side) flames(k, k.cx - 8 - k.blow(n, n), k.cx - 2, bottom); else flames(k, k.cx - 9, k.cx + 8, bottom); };
  // the collar stands up on both sides of the head
  const points = (k) => { const hy = k.ty - 8; if (k.side) { for (let y = 3; y < 10; y++) { const w = Math.min(4, y - 2); for (let x = 0; x < w; x++) k.put(k.cx - 7 + x, hy + y, x === 0 ? REDD : x === w - 1 ? REDL : RED); } return; }
    for (const s of [-1, 1]) for (let y = 2; y < 10; y++) { const w = Math.min(4, 1 + (y >> 1)); for (let x = 0; x < w; x++) { const i = s < 0 ? k.cx - 8 + x + (y < 4 ? 0 : 0) : k.cx + 7 - x; k.put(i, hy + y, x === 0 ? REDD : x === w - 1 ? REDL : RED); } } };
  D.imu_cape = {
    rear(k) { if (!k.back) { cape(k); points(k); } },
    body(k, q) { if (k.back) { cape(k); return; }
      // bare under the cape: the pirate's own skin, a band across a woman's chest
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: REDD, d: LINING } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); }
      if (!k.lady && !k.side) { k.box(k.cx - 2, k.ty + 2, 4, 1, k.skin.d); k.put(k.cx, k.ty + 4, k.skin.d); }
      if (!k.side) { k.put(k.cx - 3, k.ty, RED); k.put(k.cx + 2, k.ty, RED); } },
    over(k) { if (k.back) { const hy = k.ty - 8; k.box(k.cx - 5, hy + 7, 10, 2, RED); k.box(k.cx - 5, hy + 7, 10, 1, REDL); for (const x of [k.cx - 6, k.cx + 5]) for (let y = 4; y < 9; y++) k.put(x, hy + y, y === 4 ? REDD : RED); } },
  };

  // ---------- the furred belt with steel rings, the yellow and white stripes, the skirt of black and yellow with horned skulls ----------
  const steel = (k, x, y) => { for (const [i, j] of [[1, 0], [2, 0], [0, 1], [0, 2], [1, 3], [2, 3], [3, 1], [3, 2]]) k.put(x + i, y + j, j < 2 ? STEEL : STEELD); };
  // a skull four cells wide with a horn curling down at each side
  const skull = (k, x, y) => { k.box(x, y, 3, 1, BONE); k.put(x, y + 1, INK); k.put(x + 1, y + 1, BONE); k.put(x + 2, y + 1, INK); k.put(x - 1, y, BONED); k.put(x + 3, y, BONED); k.put(x - 1, y + 1, BONED); k.put(x + 3, y + 1, BONED); };
  // few and clear: the striped apron, then wide bands of black and gold, a skull on each side
  const skirt = (k) => { const top = k.hipJ - 1, n = Math.max(7, k.floor - top), BAND = n > 8 ? 'wwkkyyykyyyk' : 'wwkyyyk';
    for (let y = 0; y < n; y++) { const g = R(y * 3 / n), x0 = k.side ? k.cx - 3 - g - (y > n / 2 ? k.blow(y, n) >> 1 : 0) : k.cx - 4 - g, x1 = k.side ? k.cx + 2 + (g >> 1) : k.cx + 3 + g, band = BAND[Math.min(BAND.length - 1, y)];
      for (let x = x0; x <= x1; x++) { const u = x - k.cx + 40; k.put(x, top + y, band === 'w' ? (u % 3 === 0 ? YEL : WHITE) : band === 'y' ? (u % 5 === 2 ? YELD : YEL) : INK); } }
    if (k.side) skull(k, k.cx - 1, top + 3); else if (!k.back) { skull(k, k.cx - 5, top + 3); skull(k, k.cx + 2, top + 3); }
    // the belt: fur and leather, and one great ring at the hip
    const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 3, x % 3 === 1 ? FURD : FUR); k.put(i + x, k.hipJ - 2, HIDE); }
    k.put(i - 1, k.hipJ - 3, FUR); k.put(i + w, k.hipJ - 3, FUR);
    if (!k.back) steel(k, k.side ? k.cx - 2 : k.cx - 5, k.hipJ - 2); };
  D.imu_skirt = { waist(k) { if (!(k.back && k.B.cut === 'cape')) skirt(k); } };

  // ---------- the tail with its arrow head ----------
  const arrow = (k, x, y) => { for (let r = 0; r < 5; r++) { const w = r < 4 ? r : 1; for (let i = -w; i <= w; i++) k.put(x + i, y + r, i === -w || r === 0 ? SHEEN : INK); } };
  const tail = (k) => { const s = R(Math.sin(k.t / 420)), h = k.hipJ, d = k.side ? -1 : 1, x = k.side ? k.cx - 2 : k.cx + 2, far = k.side ? 9 : 10;
    const way = [[x, h + 1], [x + d * 4, h + 3], [x + d * far, h + 2], [x + d * (far + 2 + s), h - 2], [x + d * (far + s), k.ty + 3]];
    for (let i = 1; i < way.length; i++) { line(k, way[i - 1][0], way[i - 1][1], way[i][0], way[i][1], INK); line(k, way[i - 1][0], way[i - 1][1] + 1, way[i][0], way[i][1] + 1, i < 3 ? INK : null); }
    arrow(k, x + d * (far + s), k.ty - 1); };
  D.imu_tail = { rear(k) { if (!k.back) tail(k); }, over(k) { if (k.back) tail(k); } };

  // ================= Rocks D. Xebec =================
  const COAT = '#191520', COATL = '#3c3450', COATD = '#09070d', PANTS = '#4c3e74', BOOTS = '#131018', PELT = '#f2efe4', PELTD = '#b9b6c4', GOLD = '#f4c838', GOLDD = '#a8781c', SASH = '#f09a20', SASHD = '#b86410', LEATHER = '#121016';

  // ---------- the great black coat: ragged, spread wide, a thick collar of fur on both shoulders ----------
  const RAG = [0, 1, 2, 1, 0, 2, 1];
  const coat = (k, P = [COAT, COATL, COATD]) => { const [COAT, COATL, COATD] = P, top = k.ty - 1, bottom = k.floor - 2, n = bottom - top, flap = F(k.t / 260);
    for (let y = 0; y <= n; y++) { const g = R(Math.min(1, y / (n * .6)) * 2), jag = RAG[(y + flap) % 7] >> 1;
      const x0 = k.side ? k.cx - 4 - (g >> 1) - jag - k.blow(y, n) : k.cx - 6 - g - jag, x1 = k.side ? k.cx - 1 - (k.blow(y, n) >> 1) : k.cx + 5 + g + jag;
      for (let x = x0; x <= x1; x++) { if (y > n - RAG[(x + 70) % 7] || (!k.side && !k.back && top + y > k.hipJ && x >= k.cx - 4 && x <= k.cx + 3)) continue; const u = x + 70, edge = x === x0 || (!k.side && x === x1);
        k.put(x, top + y, edge ? COATD : (u * 2 + y * 3) % 11 === 0 || (u * 2 + y * 3) % 11 === 1 && y % 3 === 0 ? COATL : (u + y) % 5 === 0 ? COATD : COAT); } } };
  // the fur on the shoulders, in tufts
  const tuft = (k, x, y, w, P = [COAT, COATL, COATD]) => { const [COAT, COATL, COATD] = P; for (let i = 0; i < w; i++) { k.put(x + i, y, (i % 3 === 1) ? COATL : COAT); k.put(x + i, y + 1, COAT); if (i % 2 === 0) { k.put(x + i, y - 1, COAT); k.put(x + i, y + 2, COATD); } } };
  const collar = (k, P) => { const y = k.ty, tu = (x, j, w) => tuft(k, x, j, w, Array.isArray(P) ? P : undefined); if (k.side) { tu(k.cx - 5, y - 1, 5); tu(k.cx - 4, y + 1, 3); return; }
    if (k.back) { tu(k.cx - 6, y - 1, 12); tu(k.cx - 6, y + 1, 4); tu(k.cx + 2, y + 1, 4); return; }
    tu(k.cx - 7, y - 1, 3); tu(k.cx + 4, y - 1, 3); };
  D.rocks_coat = {
    rear(k) { if (!k.back) coat(k); },
    body(k) { if (k.back) { coat(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: COAT, d: COATD } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); }
      if (!k.lady && !k.side) { k.box(k.cx - 2, k.ty + 2, 4, 1, k.skin.d); k.put(k.cx, k.ty + 4, k.skin.d); } },
    over: collar,
  };

  // ---------- dark trousers: the orange sash hanging at both hips, a gold chain, white fur over the boots ----------
  const flap = (k, x, y, lean) => { for (let j = 0; j < 5; j++) { const w = j < 3 ? 2 : 1, i = x + (j > 1 ? lean : 0); for (let n = 0; n < w; n++) k.put(i + n, y + j, n === w - 1 || j === 4 ? SASHD : SASH); } };
  const sash = (k) => { const y = k.hipJ + 1; if (k.side) { flap(k, k.cx - 3, y, -1); return; }
    flap(k, k.cx - 5, y, -1); flap(k, k.cx + 3, y, 1);
    if (!k.back) [[0, 1], [1, 2], [2, 2], [3, 1], [4, 0]].forEach(([x, j], n) => k.put(k.cx + x, y + j, n % 2 ? GOLDD : GOLD)); };
  D.rocks_trousers = {
    legs(k) { if (k.legCells) k.legCells((x, y) => { const d = k.floor - y; if (d === 3) k.put(x, y, x % 2 ? PELT : PELTD); else if (d === 4 && x % 2 === 0) k.put(x, y, PELT); }); },
    waist(k) { if (!(k.back && k.B.cut === 'cape')) sash(k); },
  };

  // ---------- the wide black belt with gold studs, white fur above and below ----------
  const belt = (k) => { const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 3, x % 2 ? PELTD : PELT); k.put(i + x, k.hipJ - 2, x % 3 === 0 ? GOLD : LEATHER); k.put(i + x, k.hipJ - 1, x % 3 === 2 ? GOLDD : LEATHER); k.put(i + x, k.hipJ, x % 2 ? PELT : PELTD); }
    for (const x of [i - 1, i + w]) { k.put(x, k.hipJ - 3, PELT); k.put(x, k.hipJ, PELTD); }
    if (!k.back) { const x = k.side ? i + w - 2 : k.cx - 1; k.box(x, k.hipJ - 2, 2, 2, GOLD); k.put(x + 1, k.hipJ - 1, LEATHER); } };
  D.rocks_belt = { body(k) { if (!(k.back && k.B.cut === 'cape')) belt(k); } };

  // ---------- the gold ring in the ear ----------
  const hoop = (put, hx, hy, side, back) => { const x = side ? hx + 3 : back ? hx + 8 : hx - 1, g = back ? 1 : -1; put(x, hy + 5, GOLD); put(x + g, hy + 6, GOLD); put(x, hy + 7, GOLDD); };
  if (window.CHUNK) CHUNK.HATS.rocksring = ({ hx, hy, side, back }) => hoop(CHUNK.brush.put, hx, hy, side, back);

  L.rocks_coat = { id: 'rocks_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: COAT, sleeve: 0, under: '#d89c6c', trim: COATL, deco: 'rocks_coat' };
  L.rocks_trousers = { id: 'rocks_trousers', slot: 'legs', pants: PANTS, hem: 1, boot: BOOTS, top: .8, sole: COATD, with: 'rocks_belt', deco: 'rocks_trousers' };
  L.rocks_belt = { id: 'rocks_belt', slot: 'acc', at: 'waist', side: 'o', kind: 'studbelt', deco: 'rocks_belt', c: LEATHER, d: GOLD, pic: ['aaaaa', 'babab', 'aaaaa'], ink: { a: PELT, b: GOLD } };
  L.rocks_cuffs = { id: 'rocks_cuffs', slot: 'acc', at: 'wrist', side: 'o', both: 1, kind: 'cuffs', c: LEATHER, d: GOLD, pic: ['bbbb', 'aaaa', 'bbbb'], ink: { a: LEATHER, b: GOLD } };
  L.rocks_earring = { id: 'rocks_earring', slot: 'head', cut: 'rocksring', c: GOLD };
  if (window.WEARART) WEARART.HAT.rocksring = (k) => { const s = k.hw / 8; hoop((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= Gol D. Roger =================
  const CRIM = '#a81e34', CRIMD = '#70121f', CRIML = '#cc3a48', INSIDE = '#423a50', INSIDED = '#2a2436', BRAID = '#f4c838', BRAIDD = '#b4821e', PINK = '#dc7890', PINKD = '#9c5064', PINKL = '#f098ac', GEM = '#8cc83c';

  // ---------- the captain's coat: red, dark inside, gold along every edge, fringed gold on the shoulders, a chain of gold across the chest ----------
  const long = (k, P = [CRIM, CRIMD, CRIML, INSIDE]) => { const [CRIM, CRIMD, CRIML, INSIDE, BRAID = '#f4c838', BRAIDD = '#b4821e'] = P, top = k.ty, bottom = k.floor - 2, n = bottom - top;
    for (let y = 0; y <= n; y++) { const g = R(y * 2 / n);
      const x0 = k.side ? k.cx - 4 - g - k.blow(y, n) : k.cx - 6 - g, x1 = k.side ? k.cx - 1 - (k.blow(y, n) >> 1) : k.cx + 5 + g;
      for (let x = x0; x <= x1; x++) { if (!k.side && !k.back && top + y > k.hipJ && x >= k.cx - 4 && x <= k.cx + 3) continue;
        const edge = k.side ? (x === x1) : k.back ? false : (top + y > k.hipJ && (x === k.cx - 5 || x === k.cx + 4));
        k.put(x, top + y, y === n ? BRAID : edge ? (y % 2 ? BRAID : BRAIDD) : (x === x0 || (!k.side && x === x1)) ? CRIMD : k.back && (x === k.cx - 1 || x === k.cx) ? CRIMD : !k.back && !k.side && (x === k.cx - 6 || x === k.cx + 5) && top + y > k.hipJ ? INSIDE : x === x0 + 1 ? CRIML : CRIM); } } };
  const shoulder = (k, x, y, w) => { for (let i = 0; i < w; i++) { k.put(x + i, y, BRAID); k.put(x + i, y + 1, i % 2 ? BRAIDD : BRAID); if (i % 2 === 0) k.put(x + i, y + 2, BRAIDD); } };
  const shoulders = (k) => { const y = k.ty - 1; if (k.side) { shoulder(k, k.cx - 3, y, 4); return; } shoulder(k, k.cx - 7, y, 4); shoulder(k, k.cx + 3, y, 4); };
  D.roger_coat = {
    rear(k) { if (!k.back) long(k); },
    body(k) { if (k.back) { long(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? INSIDED : INSIDE) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over(k) { if (!k.back) { for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r); if (k.side) k.put(i, k.ty + r, CRIM); else { k.put(i, k.ty + r, r % 2 ? BRAIDD : BRAID); k.put(i + w - 1, k.ty + r, r % 2 ? BRAIDD : BRAID); } }
        if (!k.side) { for (let x = -3; x < 3; x++) k.put(k.cx + x, k.ty + 2 + (x === -1 || x === 0 ? 1 : 0), x % 2 ? BRAIDD : BRAID); k.put(k.cx, k.ty + 3, GEM); } }
      shoulders(k); },
  };

  // ---------- the pink shirt, open down the chest, its sleeves turned up  ----------
  const shirt = (k) => { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r < 2 ? 2 : r < 4 ? 1 : 0, band = k.lady && (r === 1 || r === 2);
      for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open && !band) continue; k.put(x, k.ty + r, x >= i + w - 2 ? PINKD : PINK); } }
    if (!k.back && !k.side) { k.put(k.cx - 3, k.ty, PINKL); k.put(k.cx + 2, k.ty, PINKL); } };
  D.roger_shirt = { body: shirt };

  // ---------- the wide gold sash with a string of grey beads slung across it ----------
  const obi = (k) => { if (k.back && k.B.cut === 'cape') return; const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let j = 0; j < 3; j++) for (let x = 0; x < w; x++) k.put(i + x, k.hipJ - 2 + j, j === 1 ? (x % 4 === 3 ? BRAIDD : '#fbe070') : x >= w - 1 ? BRAIDD : BRAID);
    if (!k.back) for (let x = 0; x < w; x += 2) k.put(i + x, k.hipJ - 2 + R(x * 2 / w), '#cfc8c0');
    const kx = k.side ? k.cx - 3 : k.cx - 4; for (let j = 1; j < 4; j++) k.put(kx - (j > 2 ? 1 : 0), k.hipJ + j, j === 3 ? BRAIDD : BRAID); };
  D.roger_sash = { body: obi };

  L.roger_coat = { id: 'roger_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: CRIM, sleeve: 0, under: '#d89c6c', trim: BRAID, deco: 'roger_coat' };
  L.roger_trousers = { id: 'roger_trousers', slot: 'legs', pants: '#eaa428', hem: 1, seam: '#b87418', boot: '#502c1e', top: .8, sole: '#24120c' };
  L.roger_shirt = { id: 'roger_shirt', slot: 'body', cut: 'vest', c: PINK, sleeve: 5, arm: PINK, deco: 'roger_shirt' };
  L.roger_sash = { id: 'roger_sash', slot: 'acc', at: 'waist', side: 'o', kind: 'obi', deco: 'roger_sash', c: BRAID, d: BRAIDD, pic: ['aaaaa', 'bbbbb', 'a....'], ink: { a: BRAID, b: BRAIDD } };

  // ================= Monkey D. Garp, in his prime =================
  const SNOW = '#f2f3f7', SNOWD = '#b6bccc', SNOWL = '#ffffff', NAVY = '#2c58a8', NAVYD = '#1c3870', NIGHT = '#17151e';
  const WHITECOAT = [SNOW, SNOWD, SNOWL, NIGHT];
  // the word on the back of a Marine's coat, in two small signs
  const JUSTICE = [['#####', '..#..', '#.###', '#.#..', '#####'], ['.#.#.', '#####', '.###.', '#####', '.#.##']];
  const word = (k) => JUSTICE.forEach((sign, n) => sign.forEach((row, j) => { for (let i = 0; i < 5; i++) if (row[i] === '#') k.put(k.cx - 6 + n * 6 + i, k.ty + 4 + j, NIGHT); }));
  D.garp_coat = {
    rear(k) { if (!k.back) long(k, WHITECOAT); },
    body(k) { if (k.back) { long(k, WHITECOAT); word(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? SNOWD : SNOW) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over: shoulders,
  };
  // the white double-breasted jacket, its gold buttons 
  D.garp_jacket = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r === 0 ? 2 : r === 1 ? 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, x >= i + w - 2 ? SNOWD : SNOW); } }
    if (!k.back) for (let r = 2; r < k.torN; r += 2) { if (k.side) k.put(k.cx + 1, k.ty + r, BRAID); else { k.put(k.cx - 2, k.ty + r, BRAID); k.put(k.cx + 1, k.ty + r, BRAID); } } } };
  // the striped shirt: all of it on its own, only the open collar above a jacket (the cuffs: wear-acc.js)
  const stripe = (x) => (((x % 2) + 2) % 2 ? NAVY : SNOW);
  D.garp_shirt = { body(k) { if (k.back && k.B.cut === 'cape') return; const jacket = [k.O.body, k.O.under].some((q) => q && q.id === 'garp_jacket');
    if (!jacket) for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r < 2 ? 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, x >= i + w - 1 ? NAVYD : stripe(x)); } }
    if (k.back) return;
    if (k.side) { k.put(k.cx + 1, k.ty, NAVY); k.put(k.cx + 2, k.ty, SNOW); k.put(k.cx + 2, k.ty + 1, NAVY); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(2), k.ty, NAVY); k.put(x(1), k.ty, SNOW); k.put(x(1), k.ty + 1, NAVY); k.put(x(0), k.ty + 2, NAVY); if (!jacket) continue; k.put(x(3), k.ty, NAVYD); } } };

  L.garp_coat = { id: 'garp_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: SNOW, sleeve: 0, under: '#d89c6c', trim: NAVY, deco: 'garp_coat' };
  L.garp_trousers = { id: 'garp_trousers', slot: 'legs', pants: '#eceef4', hem: 1, seam: SNOWD, boot: '#24222c', top: .85, sole: '#0e0d12' };
  L.garp_jacket = { id: 'garp_jacket', slot: 'body', cut: 'vest', c: SNOW, sleeve: 99, arm: SNOW, deco: 'garp_jacket' };
  L.garp_shirt = { id: 'garp_shirt', slot: 'acc', at: 'shirt', side: 'o', both: 1, kind: 'stripedcuffs', z: 1, deco: 'garp_shirt', c: NAVY, d: SNOW, pic: ['ab.ba', 'ababa', 'ababa'], ink: { a: NAVY, b: SNOW } };

  // ================= Edward Newgate, Whitebeard, in his prime =================
  const WB = '#eef0f6', WBD = '#b4b8cc', WBL = '#ffffff', MAROON = '#8c2438', MAROOND = '#5a1424', GREEN = '#8ccc5c', GREEND = '#5c9440', MOSS = '#47682c', BOOT = '#1c1a22';
  const WBCOAT = [WB, WBD, WBL, MAROON, MAROON, MAROOND];
  // his mark on the back: the bones crossed upright, the skull with the white crescent moustache
  const MARK = ['..#.#..', '...#...', '.#####.', '.#.#.#.', 'w#####w', '.wwwww.', '...#...', '.#####.', '..#.#..'];
  const mark = (k) => MARK.forEach((row, j) => { if (k.ty + 3 + j >= k.floor - 2) return; for (let i = 0; i < 7; i++) if (row[i] !== '.') k.put(k.cx - 4 + i, k.ty + 3 + j, row[i] === 'w' ? WBL : MAROON); });
  // the sleeves nobody wears: their red cuffs hang at both sides
  const cuffs = (k) => { const y = k.hipJ - 1; for (const x of k.side ? [k.cx - 5] : [k.cx - 8, k.cx + 6]) { k.box(x, y, 2, 2, MAROON); k.put(x, y + 1, MAROOND); k.put(x + 1, y, '#f4c838'); } };
  // the collar stands up, red, on both sides of the neck
  const redCollar = (k) => { const y = k.ty - 2; if (k.side) { k.box(k.cx - 4, y, 2, 2, MAROON); return; } for (const x of [k.cx - 5, k.cx + 3]) { k.box(x, y, 2, 2, MAROON); k.put(x, y, MAROOND); } };
  D.wb_coat = {
    rear(k) { if (!k.back) { long(k, WBCOAT); cuffs(k); redCollar(k); } },
    body(k) { if (k.back) { long(k, WBCOAT); mark(k); cuffs(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? WBD : WB) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over(k) { shoulders(k); if (k.back) redCollar(k); },
  };
  // the green shirt, open to the belly
  D.wb_shirt = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r < 3 ? 2 : r < k.torN - 1 ? 1 : 0, band = k.lady && (r === 1 || r === 2); for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open && !band) continue; k.put(x, k.ty + r, x >= i + w - 2 ? GREEND : GREEN); } }
    if (!k.back && !k.side) { k.put(k.cx - 3, k.ty, '#b4e488'); k.put(k.cx + 2, k.ty, '#b4e488'); } } };
  // wide green trousers that balloon over black boots, a dark sash knotted at the waist
  D.wb_trousers = { waist(k) { if (k.back && k.B.cut === 'cape') return;
    for (let y = k.hipJ; y < k.floor - 3; y++) for (const x of k.side ? [k.cx - 3, k.cx + 2] : [k.cx - 5, k.cx + 4]) k.put(x, y, x > k.cx ? GREEND : GREEN);
    const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8]; for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 1, x % 3 === 2 ? '#2e4620' : MOSS); k.put(i + x, k.hipJ, '#2e4620'); }
    if (!k.back) { const x = k.side ? k.cx : k.cx - 2; k.put(x, k.hipJ + 1, MOSS); k.put(x, k.hipJ + 2, '#2e4620'); } } };
  // the hat: white, its wide brim turned up at both ends, the red skull, a string of gold beads, the red cloth under it
  const hat = (put, hx, hy, side, back) => { const row = (y, a, b, c) => { for (let x = a; x <= b; x++) put(hx + x, hy + y, c); };
    row(-4, 2, 5, WB); row(-3, 1, 6, WB); row(-2, 0, 7, WB); for (let x = 0; x <= 7; x++) put(hx + x, hy - 1, x % 2 ? '#b4821e' : '#f4c838');
    const a = side ? -2 : -3, b = side ? 10 : 10; row(0, a, b, WB); row(0, a + 2, a + 3, WBD); put(hx + a, hy - 1, WB); put(hx + a - 1, hy - 2, WBD); put(hx + b, hy - 1, WB); put(hx + b + 1, hy - 2, WBD); row(1, 0, 7, MAROON);
    if (!back) { const x = side ? 5 : 3; put(hx + x, hy - 3, MAROON); put(hx + x + 1, hy - 3, MAROON); put(hx + x - 1, hy - 2, MAROON); put(hx + x + 2, hy - 2, MAROON); put(hx + x, hy - 2, WBL); put(hx + x + 1, hy - 2, MAROON); } };
  if (window.CHUNK) CHUNK.HATS.wbhat = ({ hx, hy, side, back }) => hat(CHUNK.brush.put, hx, hy, side, back);

  L.wb_hat = { id: 'wb_hat', slot: 'head', cut: 'wbhat', c: WB, flat: 1 };
  L.wb_coat = { id: 'wb_coat', slot: 'acc', at: 'coat', coat: 1, with: 'wb_bangle', cut: 'cape', c: WB, sleeve: 0, under: '#d89c6c', trim: MAROON, deco: 'wb_coat' };
  L.wb_shirt = { id: 'wb_shirt', slot: 'body', cut: 'vest', c: GREEN, sleeve: 8, arm: GREEN, deco: 'wb_shirt' };
  L.wb_trousers = { id: 'wb_trousers', slot: 'legs', pants: GREEN, hem: 1, boot: BOOT, top: .72, sole: '#0e0d12', deco: 'wb_trousers' };
  L.wb_bangle = { id: 'wb_bangle', slot: 'acc', at: 'wrist', side: 'o', kind: 'bangle', c: GREEN, d: GREEND, pic: ['.aa.', 'a..a', 'b..b', '.bb.'], ink: { a: GREEN, b: GREEND } };
  if (window.WEARART) WEARART.HAT.wbhat = (k) => { const s = k.hw / 8; hat((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= King Harald of Elbaf =================
  const KRED = '#861220', KREDD = '#4c0914', KREDL = '#aa222c', KINSIDE = '#30060f', SCALE = '#f4c430', SCALEL = '#ffe678', SCALED = '#a8701c', EDGEK = '#1c1418', NAVYK = '#17161c', PINKF = '#e0487c', PINKFD = '#a82456', PINKFL = '#f4789c', GREYF = '#d8d4cc', GREYFD = '#96929a', STRAP = '#2a2432';
  const KCAPE = [KRED, KREDD, KREDL, KINSIDE, KREDD, KINSIDE];
  // the two great points that stand up from his shoulders
  const HORN2 = [[0, -5], [0, -4], [0, -3], [1, -3], [0, -2], [1, -2], [0, -1], [1, -1], [2, -1], [0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1]];
  const peaks = (k) => { const y = k.ty; if (k.side) { HORN2.forEach(([x, j]) => k.put(k.cx - 6 + x, y + j, x === 0 ? KREDD : j < -2 ? KREDL : KRED)); return; }
    for (const s of [-1, 1]) HORN2.forEach(([x, j]) => k.put(s < 0 ? k.cx - 8 + x : k.cx + 7 - x, y + j, x === 0 ? KREDD : j < -2 || x === 2 ? KREDL : KRED)); };
  D.harald_cape = {
    rear(k) { if (!k.back) long(k, KCAPE); },
    body(k) { if (k.back) { long(k, KCAPE); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? KINSIDE : KRED) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over: peaks,
  };
  // golden scales, a black edge cut in a deep V, a string of gold beads round the neck
  D.harald_armor = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r === 0 ? 2 : r === 1 ? 1 : 0;
      for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; const v = (x + (r & 1) * 2 + 40) % 4; k.put(x, k.ty + r, open && (x === k.cx - open - 1 || x === k.cx + open) ? EDGEK : v === 0 ? SCALEL : v === 3 ? SCALED : SCALE); } }
    if (!k.back && !k.side) { k.put(k.cx - 1, k.ty + 2, EDGEK); k.put(k.cx, k.ty + 2, EDGEK); for (const [x, j] of [[-3, -1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, -1]]) k.put(k.cx + x, k.ty + j, x % 2 ? SCALEL : EDGEK); }
    if (k.side) { k.put(k.cx + 1, k.ty - 1, SCALEL); k.put(k.cx + 2, k.ty, EDGEK); } } };
  // dark trousers, a skirt of pink fur, the broad belt with its round gold seal, grey fur at the top of the boots
  const furskirt = (k) => { const top = k.hipJ; for (let j = 0; j < 2; j++) { const x0 = k.side ? k.cx - 3 : k.cx - 5, x1 = k.side ? k.cx + 2 : k.cx + 4; for (let x = x0; x <= x1; x++) { const u = x + 70; if (j === 1 && u % 3 === 0) continue; k.put(x, top + j, (u + j * 2) % 5 === 0 ? PINKFL : (u + j) % 3 === 0 || x === x1 ? PINKFD : PINKF); } } };
  const broad = (k) => { const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8]; for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 3, x % 2 ? GREYFD : STRAP); k.put(i + x, k.hipJ - 2, x % 3 === 1 ? SCALED : STRAP); k.put(i + x, k.hipJ - 1, x % 2 ? GREYF : GREYFD); }
    if (!k.back) { const x = k.side ? i + w - 2 : k.cx - 2; k.box(x, k.hipJ - 3, k.side ? 2 : 3, 3, SCALE); k.put(x + 1, k.hipJ - 2, SCALED); k.put(x, k.hipJ - 3, SCALEL); } };
  D.harald_trousers = {
    legs(k) { if (k.legCells) k.legCells((x, y) => { const d = k.floor - y; if (d === 3) k.put(x, y, x % 2 ? GREYF : GREYFD); else if (d === 4 && x % 2 === 0) k.put(x, y, GREYF); }); },
    waist(k) { if (k.back && k.B.cut === 'cape') return; furskirt(k); broad(k); },
  };

  L.harald_cape = { id: 'harald_cape', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: KRED, sleeve: 0, under: '#d89c6c', trim: KREDD, deco: 'harald_cape' };
  L.harald_armor = { id: 'harald_armor', slot: 'body', cut: 'vest', c: SCALE, sleeve: 0, trim: EDGEK, stud: SCALEL, deco: 'harald_armor' };
  L.harald_trousers = { id: 'harald_trousers', slot: 'legs', pants: NAVYK, hem: 1, boot: '#6a2c1c', top: .72, sole: '#2a100a', deco: 'harald_trousers' };
  L.harald_gauntlets = { id: 'harald_gauntlets', slot: 'acc', at: 'wrist', side: 'o', both: 1, kind: 'gauntlet', c: '#7a4022', d: '#4a2414', pic: ['.aaa.', 'acaca', 'aaaaa'], ink: { a: '#7a4022', c: SCALE } };

  // ================= Prince Loki of Elbaf =================
  const VIO = ['#7c4c9c', '#a878c4', '#4c2868'], HELM = '#1e1a24', HELML = '#453c52', HORNW = '#ece8dc', HORND = '#a8a294', RIM = '#c8a44c', WRAP = '#f2f0ea', ROYAL = '#3c3496', ROYALD = '#241e62', OLIVE = '#a89c54', OLIVED = '#6c6030', BLK = '#15141c';
  D.loki_coat = {
    rear(k) { if (!k.back) coat(k, VIO); },
    body(k) { if (k.back) { coat(k, VIO); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: VIO[0], d: VIO[2] } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over(k) { collar(k, VIO); },
  };
  // the black helmet with its two long curved horns, and the white cloth bound over his eyes
  const HORNS = [[-1, 0], [-2, -1], [-3, -2], [-3, -3], [-3, -4], [-2, -5], [-1, -6]];
  const helm = (put, hx, hy, side, back) => {
    const horn = (x0, s) => HORNS.forEach(([x, y], n) => { const c = n < 2 ? HELML : HORNW; put(x0 + s * x, hy + y, c); if (n > 0 && n < 5) put(x0 + s * (x + 1), hy + y, n < 2 ? HELM : HORND); });
    if (side) { horn(hx + 2, 1); horn(hx + 7, -1); } else { horn(hx, 1); horn(hx + 7, -1); }
    for (let x = 1; x <= 6; x++) put(hx + x, hy - 2, HELM); for (let y = -1; y <= 1; y++) for (let x = 0; x <= 7; x++) put(hx + x, hy + y, x === 1 ? HELML : HELM); for (let x = 0; x <= 7; x++) put(hx + x, hy + 2, x % 3 === 1 ? HORNW : RIM);
    put(hx + 3, hy - 3, HORNW); put(hx + 4, hy - 3, HORND); put(hx + 3, hy - 4, HORNW);
    for (let y = back ? 5 : 3; y <= 5; y++) for (let x = side ? 3 : 0; x <= 7; x++) put(hx + x, hy + y, y < 5 && x % 3 === 2 ? '#c8c4bc' : WRAP); };
  if (window.CHUNK) CHUNK.HATS.lokihelm = ({ hx, hy, side, back }) => helm(CHUNK.brush.put, hx, hy, side, back);
  // black trousers into black boots with pale fur, a broad belt with a great buckle, the blue cloth hanging in front
  const cloth = (k) => { const x = k.side ? k.cx + 1 : k.cx - 2, w = k.side ? 2 : 4; for (let j = 0; j < 5; j++) for (let n = 0; n < w; n++) { if (j === 4 && (n === 0 || n === w - 1)) continue; k.put(x + n, k.hipJ + j, j === 3 ? RIM : n === w - 1 ? ROYALD : ROYAL); } };
  const lbelt = (k) => { const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8]; for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 3, OLIVE); k.put(i + x, k.hipJ - 2, x % 2 ? OLIVED : OLIVE); k.put(i + x, k.hipJ - 1, OLIVED); }
    if (!k.back) { const x = k.side ? i + w - 2 : k.cx - 2; k.box(x, k.hipJ - 3, k.side ? 2 : 4, 3, RIM); k.put(x + 1, k.hipJ - 2, BLK); if (!k.side) k.put(x + 2, k.hipJ - 2, BLK); } };
  D.loki_trousers = {
    legs(k) { if (k.legCells) k.legCells((x, y) => { const d = k.floor - y; if (d === 3) k.put(x, y, x % 2 ? '#e8dcb4' : '#b8a878'); else if (d === 4 && x % 2 === 0) k.put(x, y, '#e8dcb4'); }); },
    waist(k) { if (k.back && k.B.cut === 'cape') return; cloth(k); lbelt(k); },
  };

  L.loki_helm = { id: 'loki_helm', slot: 'head', cut: 'lokihelm', c: HELM, flat: 1 };
  L.loki_coat = { id: 'loki_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: VIO[0], sleeve: 0, under: '#d89c6c', trim: VIO[1], deco: 'loki_coat' };
  L.loki_trousers = { id: 'loki_trousers', slot: 'legs', pants: BLK, hem: 1, boot: '#0c0b10', top: .72, sole: '#050407', deco: 'loki_trousers' };
  L.loki_gloves = { id: 'loki_gloves', slot: 'acc', at: 'gloves', c: '#1c1a24', lo: '#0c0b10', cuff: '#4c4458' };
  if (window.WEARART) WEARART.HAT.lokihelm = (k) => { const s = k.hw / 8; helm((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= Kaido, King of the Beasts =================
  const DUSK = ['#2e2660', '#4a3e8c', '#171232'], ROPE = '#f0eee6', ROPED = '#b4b2ac', STRAW = '#b8983c', PLEAT = '#8c2c5c', PLEATD = '#5c1a3e', WRAPP = '#7c589c', WRAPPD = '#54387a', DRAB = '#586250', DRABD = '#3c4436';
  D.kaido_coat = {
    rear(k) { if (!k.back) coat(k, DUSK); },
    body(k) { if (k.back) { coat(k, DUSK); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: DUSK[0], d: DUSK[2] } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); }
      if (!k.lady && !k.side) { k.box(k.cx - 2, k.ty + 2, 4, 1, k.skin.d); k.put(k.cx, k.ty + 4, k.skin.d); } },
    over(k) { collar(k, DUSK); },
  };
  // baggy grey-green trousers, the purple cloth tied round the hips, red pleats, the holy rope with its white papers, gold chains
  const rope = (k) => { if (k.back && k.B.cut === 'cape') return;
    for (let y = k.hipJ; y < k.floor - 3; y++) for (const x of k.side ? [k.cx - 3, k.cx + 2] : [k.cx - 5, k.cx + 4]) k.put(x, y, x > k.cx ? DRABD : DRAB);
    const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let j = 0; j < 2; j++) for (let x = 0; x < w; x++) k.put(i + x, k.hipJ + j, x % 2 ? PLEATD : PLEAT);
    for (let x = 0; x < w; x++) k.put(i + x, k.hipJ - 1, x % 2 ? '#8a6c24' : STRAW);
    for (let j = 0; j < 2; j++) for (let x = -1; x <= w; x++) k.put(i + x, k.hipJ - 3 + j, (x + j + 40) % 3 === 0 ? ROPED : ROPE);
    for (const x of [i - 1, i + w]) { for (let j = -1; j < 3; j++) k.put(x, k.hipJ + j, j > 1 ? WRAPPD : WRAPP); k.put(x, k.hipJ + 3, '#f4c838'); k.put(x + (x < k.cx ? 1 : -1), k.hipJ + 4, '#b4821e'); k.put(x + (x < k.cx ? 2 : -2), k.hipJ + 3, '#f4c838'); }
    if (!k.back) for (const x of k.side ? [k.cx + 1] : [k.cx - 2, k.cx + 1]) { k.put(x, k.hipJ - 1, ROPE); k.put(x + 1, k.hipJ, ROPED); k.put(x, k.hipJ + 1, ROPE); k.put(x + 1, k.hipJ + 2, ROPE); } };
  D.kaido_trousers = { waist: rope };

  L.kaido_coat = { id: 'kaido_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: DUSK[0], sleeve: 0, under: '#d89c6c', trim: DUSK[1], deco: 'kaido_coat' };
  L.kaido_trousers = { id: 'kaido_trousers', slot: 'legs', pants: DRAB, hem: 1, boot: '#121014', top: .72, sole: '#050406', deco: 'kaido_trousers' };
  L.kaido_bands = { id: 'kaido_bands', slot: 'acc', at: 'wrist', side: 'o', both: 1, kind: 'spikes', c: '#1c1a22', d: '#5a5c6c', tip: '#d8d478', pic: ['b.b.b', 'aaaaa', 'b.b.b'], ink: { a: '#1c1a22', b: '#d8d478' } };

  // ================= Monkey D. Dragon, the Revolutionary =================
  const DGRN = '#24523a', DGRND = '#153624', DGRNL = '#347050', DLINE = '#0e2417', SUIT = '#20283c', SUITD = '#121828', SUITL = '#33405c', ORANGE = '#e0682c', ORANGED = '#a84418', CUFFW = '#d8dce8';
  const CLOAK = [DGRN, DGRND, DGRNL, DLINE, DGRN, DGRND];
  // the high collar, turned up on both sides of the head
  const highCollar = (k) => { const y = k.ty; if (k.side) { for (let j = -3; j <= 0; j++) { k.put(k.cx - 4, y + j, j === -3 ? DGRNL : DGRN); if (j > -3) k.put(k.cx - 3, y + j, DGRND); } return; }
    if (k.back) { k.box(k.cx - 5, y - 2, 10, 3, DGRN); for (let x = k.cx - 5; x < k.cx + 5; x++) k.put(x, y - 2, DGRNL); k.box(k.cx - 3, y + 1, 6, 1, DGRND); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(5), y - 4, DGRNL); for (let j = -3; j <= -1; j++) { k.put(x(4), y + j, DGRNL); k.put(x(5), y + j, DGRN); } for (let d = 3; d <= 6; d++) { k.put(x(d), y, DGRN); k.put(x(d), y + 1, d > 4 ? DGRN : DGRND); } k.put(x(3), y - 1, DGRND); } };
  D.dragon_cloak = {
    rear(k) { if (!k.back) long(k, CLOAK); },
    body(k) { if (k.back) { long(k, CLOAK); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: SUIT, d: SUITD } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over: highCollar,
  };
  // the dark suit jacket, buttoned to the breast, long over the hips
  D.dragon_jacket = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r === 0 ? 2 : r === 1 ? 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, x >= i + w - 2 ? SUITD : SUIT); } }
    if (k.back) return;
    if (k.side) { k.put(k.cx + 1, k.ty, SUITL); k.put(k.cx + 1, k.ty + 1, SUITL); for (let r = 3; r < k.torN; r += 2) k.put(k.cx + 1, k.ty + r, SUITL); return; }
    k.put(k.cx - 3, k.ty, SUITL); k.put(k.cx - 2, k.ty + 1, SUITL); k.put(k.cx + 2, k.ty, SUITL); k.put(k.cx + 1, k.ty + 1, SUITL);
    for (let r = 2; r < k.torN; r++) { k.put(k.cx, k.ty + r, SUITD); if (r % 2) k.put(k.cx - 1, k.ty + r, '#6a7490'); } } };
  // the orange scarf, wrapped round the neck and tucked in at the breast
  D.dragon_scarf = { body(k) { if (k.back && k.B.cut === 'cape') return; const y = k.ty;
    if (k.side) { k.box(k.cx - 2, y - 1, 5, 2, ORANGE); k.put(k.cx - 2, y - 1, ORANGED); k.put(k.cx + 1, y + 1, ORANGED); return; }
    k.box(k.cx - 3, y - 1, 6, 1, ORANGE); if (k.back) return;
    for (let x = -3; x < 3; x++) k.put(k.cx + x, y, x === -3 || x === 2 ? ORANGED : ORANGE);
    for (let x = -2; x < 2; x++) k.put(k.cx + x, y + 1, x === -2 || x === 1 ? ORANGED : ORANGE);
    k.put(k.cx - 1, y + 2, ORANGE); k.put(k.cx, y + 2, ORANGED); } };

  L.dragon_cloak = { id: 'dragon_cloak', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: DGRN, sleeve: 0, under: '#d89c6c', trim: DGRNL, deco: 'dragon_cloak' };
  L.dragon_jacket = { id: 'dragon_jacket', slot: 'body', cut: 'vest', c: SUIT, sleeve: 99, arm: SUIT, cuff: CUFFW, deco: 'dragon_jacket' };
  L.dragon_trousers = { id: 'dragon_trousers', slot: 'legs', pants: SUIT, hem: 1, seam: SUITD, boot: '#14121a', top: .88, sole: '#050406' };
  L.dragon_scarf = { id: 'dragon_scarf', slot: 'acc', at: 'collar', side: 'o', kind: 'dscarf', z: 2, deco: 'dragon_scarf', c: ORANGE, d: ORANGED, pic: ['aaaaa', '.aba.', '..a..'], ink: { a: ORANGE, b: ORANGED } };

  // ================= Dracule Mihawk, Hawk-Eyes =================
  const M_BLK = '#1e1b24', M_BLKD = '#100e16', M_BLKL = '#363042', M_LINE = '#7a1c2c', M_LINEL = '#a82c3c', M_BROC = '#d89a28', M_BROCD = '#7c4c10', M_PLUME = '#cfe8c4', M_PLUMED = '#94bc8c', M_LILAC = '#d8d0e4', M_LILACD = '#a89cbc', M_HGOLD = '#f4c838', M_HGOLDD = '#b4821e';
  const M_HCOAT = [M_BLK, M_BLKD, M_BLKL, M_LINE, M_LINEL, M_LINE];
  const stand = (k) => { const y = k.ty; if (k.side) { k.box(k.cx - 4, y - 2, 2, 3, M_BLK); k.put(k.cx - 3, y - 2, M_LINEL); return; }
    if (k.back) { k.box(k.cx - 4, y - 1, 8, 2, M_BLK); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(4), y - 2, M_BLK); k.put(x(3), y - 1, M_LINEL); k.put(x(4), y - 1, M_BLK); k.put(x(5), y - 1, M_BLKD); k.put(x(3), y, M_LINE); k.put(x(4), y, M_BLK); } };
  // the gold flowers worked into the sleeves
  const brocade = (k) => { const e = k.ramp(M_BROC); for (let y = k.ty - 1; y <= k.hipJ + 5; y++) for (let x = k.cx - 11; x <= k.cx + 10; x++) { const c = k.get(x, y); if ((c === e.m || c === e.l || c === e.d) && ((x + y * 2 + 60) % 4 === 0)) k.put(x, y, M_BROCD); } };
  D.mihawk_coat = {
    rear(k) { if (!k.back) long(k, M_HCOAT); },
    body(k) { if (k.back) { long(k, M_HCOAT); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: M_BLK, d: M_BLKD } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over(k) { brocade(k); stand(k); },
  };
  // the cross-shaped knife on its cord
  D.mihawk_cross = { body(k) { if (k.back) return; const y = k.ty, x = k.side ? k.cx + 1 : k.cx;
    if (k.side) k.put(x - 1, y, M_HGOLDD); else { k.put(x - 3, y, M_HGOLDD); k.put(x + 2, y, M_HGOLDD); k.put(x - 2, y + 1, M_HGOLDD); k.put(x + 1, y + 1, M_HGOLDD); }
    for (let j = 1; j < 5; j++) k.put(x - (k.side ? 0 : 1), y + j, j === 4 ? M_HGOLDD : M_HGOLD); k.put(x - (k.side ? 1 : 2), y + 2, M_HGOLD); k.put(x + (k.side ? 1 : 0), y + 2, M_HGOLDD); } };
  // pale trousers, a brown belt with a gold buckle, buckles on the tall boots
  D.mihawk_trousers = { waist(k) { if (k.back && k.B.cut === 'cape') return; const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let x = 0; x < w; x++) k.put(i + x, k.hipJ, x % 3 === 1 ? '#8a6040' : '#4c3020');
    if (!k.back) { const x = k.side ? i + w - 2 : k.cx - 1; k.put(x, k.hipJ, M_HGOLD); k.put(x + 1, k.hipJ, M_HGOLDD); }
    for (const x of k.side ? [k.cx] : [k.cx - 3, k.cx + 2]) k.put(x, k.floor - 4, M_HGOLD); } };
  // the wide black hat, its red band, the great pale plume falling to the shoulder
  const hawk = (put, hx, hy, side, back) => {
    for (let y = -3; y <= 0; y++) for (let x = y === -3 ? 1 : 0; x <= (y === -3 ? 6 : 7); x++) put(hx + x, hy + y, y === -3 ? M_BLKL : x === 0 ? M_BLKL : x >= 6 ? M_BLKD : M_BLK);
    for (let x = 0; x <= 7; x++) put(hx + x, hy + 1, x % 4 === 3 ? M_LINEL : M_LINE);
    for (let x = -4; x <= 11; x++) put(hx + x, hy + 2, x < -2 ? M_BLKL : M_BLK);
    for (let x = -2; x <= 9; x++) put(hx + x, hy + 3, M_BLKD);
    put(hx - 5, hy + 1, M_BLKL); put(hx + 12, hy + 1, M_BLK);
    const at = side || back ? (x) => hx + 7 - x : (x) => hx + x;
    for (const [x, y, c] of [[7, -3], [8, -4], [9, -4], [10, -3], [8, -3], [9, -3], [9, -2], [10, -2], [11, -2, 1], [8, -2, 1], [9, -1], [10, -1], [11, -1, 1], [10, 0], [11, 0], [9, 0, 1], [10, 1], [11, 1], [12, 0, 1], [9, 4, 1], [10, 3], [11, 3], [12, 3, 1], [10, 4], [11, 4], [10, 5], [11, 5, 1], [9, 6], [10, 6], [11, 6, 1], [9, 7, 1], [10, 7, 1]]) put(at(x), hy + y, c ? M_PLUMED : M_PLUME);
  };
  if (window.CHUNK) CHUNK.HATS.mihawkhat = ({ hx, hy, side, back }) => hawk(CHUNK.brush.put, hx, hy, side, back);

  L.mihawk_hat = { id: 'mihawk_hat', slot: 'head', cut: 'mihawkhat', c: M_BLK, flat: 1 };
  L.mihawk_coat = { id: 'mihawk_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: M_BLK, sleeve: 99, arm: M_BROC, under: '#d89c6c', trim: M_LINEL, deco: 'mihawk_coat' };
  L.mihawk_trousers = { id: 'mihawk_trousers', slot: 'legs', pants: M_LILAC, hem: 1, seam: M_LILACD, boot: '#17151c', top: .6, sole: '#08070a', deco: 'mihawk_trousers' };
  L.mihawk_cross = { id: 'mihawk_cross', slot: 'acc', at: 'collar', side: 'o', kind: 'hawkcross', z: 2, deco: 'mihawk_cross', c: M_HGOLD, d: M_HGOLDD, pic: ['.a.', 'aaa', '.a.', '.b.'], ink: { a: M_HGOLD, b: M_HGOLDD } };
  if (window.WEARART) WEARART.HAT.mihawkhat = (k) => { const s = k.hw / 8; hawk((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= Red-Haired Shanks =================
  const S_CAPE = '#221c34', S_CAPED = '#120e20', S_CAPEL = '#3a3254', S_SHIRT = '#f0ede4', S_SHIRTD = '#bcb8cc', S_PANT = '#8a7478', S_PANTD = '#604e56', S_FLOWER = '#e8d880', S_VINE = '#5c7038', S_SASH = '#b8343c', S_SASHD = '#7c1c28', S_STRAP = '#5a3824';
  const SCOAT = [S_CAPE, S_CAPED, S_CAPEL, '#0c0a16', S_CAPE, S_CAPED];
  // the great stiff collar, its points standing out past the shoulders
  const wings = (k) => { const y = k.ty; if (k.side) { for (let x = k.cx - 6; x < k.cx - 2; x++) k.put(x, y - 2, S_CAPEL); k.box(k.cx - 5, y - 1, 3, 2, S_CAPE); return; }
    if (k.back) { k.box(k.cx - 5, y - 2, 10, 2, S_CAPE); for (let x = k.cx - 5; x < k.cx + 5; x++) k.put(x, y - 2, S_CAPEL); k.box(k.cx - 4, y, 8, 1, S_CAPED); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(5), y - 3, S_CAPEL); for (let d = 4; d <= 5; d++) k.put(x(d), y - 2, S_CAPEL); for (let d = 3; d <= 5; d++) k.put(x(d), y - 1, S_CAPE); for (let d = 3; d <= 5; d++) k.put(x(d), y, d === 3 ? S_CAPED : S_CAPE); } };
  D.shanks_cape = {
    rear(k) { if (!k.back) long(k, SCOAT); },
    body(k) { if (k.back) { long(k, SCOAT); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: S_CAPE, d: S_CAPED } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over: wings,
  };
  // the white shirt, open down the chest, a row of buttons
  D.shanks_shirt = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r < 2 ? 2 : r < 4 ? 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, x >= i + w - 2 ? S_SHIRTD : S_SHIRT); } }
    if (k.back) return;
    for (let r = 2; r < k.torN; r += 2) k.put(k.side ? k.cx + 1 : k.cx - (r < 4 ? 2 : 1), k.ty + r, '#7a6c80'); } };
  // the flowered trousers, cut off at the calf, over bare shins and sandals
  D.shanks_trousers = {
    legs(k) { if (!k.legCells) return; const p = k.ramp(S_PANT), mine = (c) => c === p.m || c === p.d || c === p.l;
      k.legCells((x, y, c) => { if (!mine(c)) return; if (y >= k.floor - 3) { k.put(x, y, c === p.d ? k.skin.d : k.skin.m); return; }
        const a = (x + 40) % 4, b = (y + 40) % 4; if ((a === 1 && b === 1)) k.put(x, y, '#fff4b0'); else if ((a === 1 && (b === 0 || b === 2)) || (b === 1 && (a === 0 || a === 2))) k.put(x, y, S_FLOWER); else if (a === 3 && b !== 1) k.put(x, y, S_VINE); }); },
    waist(k) { if (k.back && k.B.cut === 'cape') return; const y = k.floor - 1; for (let x = k.cx - 6; x <= k.cx + 6; x++) { const c = k.get(x, y); if (c === k.skin.m || c === k.skin.d || c === k.skin.l) k.put(x, y, (x + 40) % 3 ? S_STRAP : '#2e1a10'); } },
  };

  L.shanks_cape = { id: 'shanks_cape', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: S_CAPE, sleeve: 0, under: '#d89c6c', trim: '#6e4478', button: '#d8c47a', deco: 'shanks_cape' };
  L.shanks_shirt = { id: 'shanks_shirt', slot: 'body', cut: 'vest', c: S_SHIRT, sleeve: 99, arm: S_SHIRT, deco: 'shanks_shirt' };
  L.shanks_trousers = { id: 'shanks_trousers', slot: 'legs', pants: S_PANT, hem: 1, seam: S_PANTD, deco: 'shanks_trousers' };
  L.shanks_sash = { id: 'shanks_sash', slot: 'acc', at: 'waist', side: 'o', kind: 'sash', c: S_SASH, d: S_SASHD, pic: ['aaaaa', 'bbbbb', 'a....'], ink: { a: S_SASH, b: S_SASHD } };

  // ================= Monkey D. Luffy, after the two years =================
  const L_RED = '#d42c24', L_REDD = '#901a18', L_REDL = '#ee4c38', L_BLUE = '#4a6a9c', L_BLUED = '#324a74', L_FUR = '#f6f4ec', L_FURD = '#c0c0cc', L_YEL = '#f6bc1c', L_YELD = '#b87c10', L_GOLD = '#fcd84c';
  // the red shirt, open to the sash, gold buttons down one side
  D.luffy_shirt = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r < 3 ? 2 : 1; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, x >= i + w - 1 ? L_REDD : L_RED); } }
    if (k.back) return;
    if (!k.side) { k.put(k.cx - 3, k.ty, L_REDL); k.put(k.cx + 2, k.ty, L_REDL); }
    for (let r = 1; r < k.torN; r += 2) k.put(k.side ? k.cx + 1 : k.cx - (r < 3 ? 3 : 2), k.ty + r, L_GOLD); } };
  // the shaggy white cuffs of the blue shorts
  D.luffy_shorts = { legs(k) { if (!k.legCells) return; const f = k.ramp(L_FUR), fur = (c) => c === f.m || c === f.d || c === f.l;
    const at = []; k.legCells((x, y, c) => { if (fur(c)) at.push([x, y]); }); for (const [x, y] of at) if ((x + 40) % 2 === 0) k.put(x, y + 1, L_FURD); } };

  L.luffy_shirt = { id: 'luffy_shirt', slot: 'body', cut: 'vest', c: L_RED, sleeve: 6, arm: L_RED, cuff: L_REDD, deco: 'luffy_shirt' };
  L.luffy_shorts = { id: 'luffy_shorts', slot: 'legs', pants: L_BLUE, hem: .5, roll: L_FUR, boot: '#c8a050', top: .95, sole: '#7a5a28', deco: 'luffy_shorts' };
  L.luffy_sash = { id: 'luffy_sash', slot: 'acc', at: 'waist', side: 'o', kind: 'sash', wide: 1, c: L_YEL, d: L_YELD, pic: ['aaaaa', 'aaaaa', 'bb...'], ink: { a: L_YEL, b: L_YELD } };

  // ================= Sengoku, the retired Fleet Admiral =================
  const SG_LINE = '#43226e', SG_BLUE = '#1c8ac4', SG_BLUED = '#106090', SG_LEAF = '#d4402c', SG_PALE = '#d4e4f0', SG_PALED = '#a8bcd0', SG_NAVY = '#2c3c64', SG_TIE = '#e85420', SG_TIE2 = '#f8d028', SG_RIM = '#a07c30', SG_SLIP = '#9a4c24';
  const SGCOAT = [SNOW, SNOWD, SNOWL, SG_LINE, SNOWD, SNOWD];
  const sgCollar = (k) => { const y = k.ty; if (k.side) { for (let j = -3; j <= 0; j++) { k.put(k.cx - 4, y + j, SNOWL); if (j > -3) k.put(k.cx - 3, y + j, SG_PALED); } return; }
    if (k.back) { k.box(k.cx - 5, y - 2, 10, 2, SNOW); for (let x = k.cx - 5; x < k.cx + 5; x++) k.put(x, y - 2, SNOWL); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(5), y - 3, SNOWL); for (let d = 4; d <= 5; d++) { k.put(x(d), y - 2, SNOWL); k.put(x(d), y - 1, SNOW); } k.put(x(3), y - 1, SG_PALED); } };
  D.sengoku_coat = {
    rear(k) { if (!k.back) long(k, SGCOAT); },
    body(k) { if (k.back) { long(k, SGCOAT); word(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? SNOWD : SNOW) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over(k) { shoulders(k); sgCollar(k); },
  };
  // the blue holiday shirt with red leaves
  D.sengoku_shirt = { body(k) { if (k.back && k.B.cut === 'cape') return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r === 0 ? 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; const leaf = r >= k.torN - 3 && (x + r * 3 + 40) % 5 < 2; k.put(x, k.ty + r, leaf ? SG_LEAF : x >= i + w - 1 ? SG_BLUED : SG_BLUE); } }
    if (!k.back && !k.side) { k.put(k.cx - 2, k.ty, '#48aadc'); k.put(k.cx + 1, k.ty, '#48aadc'); } } };
  // the loud tie: red at the knot, yellow at the point, white zigzags
  D.sengoku_tie = { body(k) { if (k.back) return; const x = k.side ? k.cx + 1 : k.cx - 1, w = k.side ? 1 : 2, n = k.torN + 2;
    for (let y = 0; y < n; y++) { const c = y < n / 2 ? SG_TIE : y % 2 ? '#fff4e0' : SG_TIE2; for (let i = 0; i < w; i++) k.put(x + i, k.ty + y, c); if (!k.side && y >= n / 2 && y < n - 1) { k.put(x - 1, k.ty + y, c); k.put(x + 2, k.ty + y, c); } } } };
  // pale shorts scattered with dark squares, bare shins, brown slippers
  D.sengoku_shorts = {
    legs(k) { if (!k.legCells) return; const p = k.ramp(SG_PALE), mine = (c) => c === p.m || c === p.d || c === p.l;
      k.legCells((x, y, c) => { if (!mine(c)) return; if (y >= k.floor - 3) { k.put(x, y, c === p.d ? k.skin.d : k.skin.m); return; } if ((x + y * 2 + 60) % 5 < 2 && (y + 40) % 3 !== 2) k.put(x, y, SG_NAVY); }); },
    waist(k) { if (k.back && k.B.cut === 'cape') return; const y = k.floor - 1; for (let x = k.cx - 6; x <= k.cx + 6; x++) { const c = k.get(x, y); if (c === k.skin.m || c === k.skin.d || c === k.skin.l) k.put(x, y, (x + 40) % 4 ? SG_SLIP : '#6a3014'); } },
  };
  // small round spectacles
  const specs = (put, hx, hy, side, back) => { if (back) return; const at = side ? [[2, 4], [3, 4], [4, 5], [7, 5], [5, 6], [6, 6]] : [[0, 5], [3, 5], [4, 5], [7, 5], [1, 6], [2, 6], [5, 6], [6, 6]];
    for (const [x, y] of at) put(hx + x, hy + y, SG_RIM); };
  if (window.CHUNK) CHUNK.HATS.sengokuspecs = ({ hx, hy, side, back }) => specs(CHUNK.brush.put, hx, hy, side, back);

  L.sengoku_glasses = { id: 'sengoku_glasses', slot: 'head', cut: 'sengokuspecs', c: SG_RIM };
  L.sengoku_coat = { id: 'sengoku_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: '#ece8f6', sleeve: 0, under: '#d89c6c', trim: SG_LINE, button: SG_LINE, deco: 'sengoku_coat' };
  L.sengoku_shirt = { id: 'sengoku_shirt', slot: 'body', cut: 'vest', c: SG_BLUE, sleeve: 5, arm: SG_BLUE, deco: 'sengoku_shirt' };
  L.sengoku_shorts = { id: 'sengoku_shorts', slot: 'legs', pants: SG_PALE, hem: 1, seam: SG_PALED, deco: 'sengoku_shorts' };
  L.sengoku_tie = { id: 'sengoku_tie', slot: 'acc', at: 'collar', side: 'o', kind: 'stie', z: 2, deco: 'sengoku_tie', c: SG_TIE, d: SG_TIE2, pic: ['.a.', 'aaa', 'bbb', '.b.'], ink: { a: SG_TIE, b: SG_TIE2 } };
  if (window.WEARART) WEARART.HAT.sengokuspecs = (k) => { const s = k.hw / 8; specs((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= Charlotte Linlin, Big Mom =================
  const BM_COAT = '#f6dcec', BM_COATD = '#c8a0c0', BM_COATL = '#fff4fc', BM_LINE = '#b84880', BM_GOLD = '#f4cc48', BM_GOLDD = '#b8881c', BM_PINK = '#e4649c', BM_PINKD = '#ac3c70', BM_DOT = '#781c48', BM_HAT = '#a82464', BM_HATD = '#6c123e', BM_HATL = '#d0447c', BM_PANT = '#eee2ee', BM_SKULL = '#f8f4ec';
  const BMCOAT = [BM_COAT, BM_COATD, BM_COATL, BM_LINE, BM_GOLD, BM_GOLDD];
  const bmCollar = (k) => { const y = k.ty; if (k.side) { for (let j = -2; j <= 0; j++) k.put(k.cx - 4, y + j, BM_COATL); return; }
    if (k.back) { k.box(k.cx - 5, y - 1, 10, 2, BM_COAT); for (let x = k.cx - 5; x < k.cx + 5; x++) k.put(x, y - 1, BM_GOLD); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(5), y - 3, BM_GOLD); k.put(x(4), y - 2, BM_GOLD); k.put(x(5), y - 2, BM_COATL); k.put(x(4), y - 1, BM_COATL); k.put(x(5), y - 1, BM_COAT); k.put(x(3), y - 1, BM_GOLDD); } };
  D.bigmom_coat = {
    rear(k) { if (!k.back) long(k, BMCOAT); },
    body(k) { if (k.back) { long(k, BMCOAT); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? BM_PINKD : BM_PINK) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over(k) { shoulders(k); bmCollar(k); },
  };
  // the dotted pink blouse, its frill flaring over the hips
  D.bigmom_blouse = { body(k) { if (k.back && k.B.cut === 'cape') return; const dot = (x, y) => (x * 2 + y * 3 + 60) % 7 === 0 || (x * 2 + y * 3 + 60) % 7 === 1 && y % 2 === 0;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r === 0 ? 2 : r === 1 ? 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, dot(x, r) ? BM_DOT : x >= i + w - 1 ? BM_PINKD : BM_PINK); } }
    const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8]; for (let x = -1; x <= w; x++) { k.put(i + x, k.hipJ, x % 2 ? BM_PINK : BM_PINKD); if (x % 2 === 0) k.put(i + x, k.hipJ + 1, BM_PINK); } } };
  // the great captain's hat, curled up at the sides, a skull and crossed bandages on the front
  const bmhat = (put, hx, hy, side, back) => {
    for (let y = -5; y <= 1; y++) { const a = y === -5 ? 2 : y === -4 ? 1 : 0; for (let x = a; x <= 7 - a; x++) put(hx + x, hy + y, x === a ? BM_HATL : x >= 6 - a ? BM_HATD : BM_HAT); }
    for (let x = -3; x <= 10; x++) { put(hx + x, hy + 1, BM_HAT); put(hx + x, hy + 2, x < -1 || x > 8 ? BM_HATD : BM_GOLD); }
    for (const [x, y] of [[-4, 1], [-5, 0], [-5, -1], [-4, -2], [11, 1], [12, 0], [12, -1], [11, -2]]) put(hx + x, hy + y, BM_GOLD);
    for (const [x, y] of [[-4, 0], [-4, -1], [-3, 0], [11, 0], [11, -1], [10, 0]]) put(hx + x, hy + y, BM_HAT);
    for (let x = 0; x <= 7; x++) put(hx + x, hy + 3, '#7c4cac');
    if (back) return;
    const o = side ? 3 : 2;
    for (let x = 0; x < 4; x++) { put(hx + o + x, hy - 3, BM_SKULL); put(hx + o + x, hy - 2, x === 1 || x === 2 ? BM_SKULL : BM_GOLDD); } put(hx + o + 1, hy - 1, BM_SKULL); put(hx + o + 2, hy - 1, BM_SKULL);
    for (const x of [-2, -1, 4, 5]) put(hx + o + x, hy - (x === -2 || x === 5 ? 1 : 0), '#e8d8b0');
  };
  if (window.CHUNK) CHUNK.HATS.bigmomhat = ({ hx, hy, side, back }) => bmhat(CHUNK.brush.put, hx, hy, side, back);

  L.bigmom_hat = { id: 'bigmom_hat', slot: 'head', cut: 'bigmomhat', c: BM_HAT, flat: 1 };
  L.bigmom_coat = { id: 'bigmom_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: BM_COAT, sleeve: 0, under: '#d89c6c', trim: BM_GOLD, button: BM_LINE, deco: 'bigmom_coat' };
  L.bigmom_blouse = { id: 'bigmom_blouse', slot: 'body', cut: 'vest', c: BM_PINK, sleeve: 99, arm: BM_PINK, cuff: BM_PINKD, deco: 'bigmom_blouse' };
  L.bigmom_trousers = { id: 'bigmom_trousers', slot: 'legs', pants: BM_PANT, hem: 1, seam: BM_COATD, boot: '#d8488c', top: .95, sole: '#8c2058' };
  L.bigmom_sash = { id: 'bigmom_sash', slot: 'acc', at: 'waist', side: 'o', kind: 'sash', wide: 1, c: '#f0a030', d: '#b86810', pic: ['aaaaa', 'bbbbb', '...ab'], ink: { a: '#f0a030', b: '#b86810' } };
  if (window.WEARART) WEARART.HAT.bigmomhat = (k) => { const s = k.hw / 8; bmhat((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= the three admirals: Kizaru, Akainu, Aokiji =================
  // one Marine coat each, gold on the shoulders, justice on the back; the lining tells them apart
  const admCollar = (k) => { const y = k.ty; if (k.side) { for (let j = -2; j <= 0; j++) k.put(k.cx - 4, y + j, SNOWL); return; }
    if (k.back) { k.box(k.cx - 5, y - 1, 10, 2, SNOW); for (let x = k.cx - 5; x < k.cx + 5; x++) k.put(x, y - 1, SNOWL); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(5), y - 3, SNOWL); for (let d = 4; d <= 5; d++) { k.put(x(d), y - 2, SNOWL); k.put(x(d), y - 1, SNOW); } k.put(x(3), y - 1, SNOWD); } };
  const admCoat = (lining) => { const P = [SNOW, SNOWD, SNOWL, lining, SNOWD, SNOWD]; return {
    rear(k) { if (!k.back) long(k, P); },
    body(k) { if (k.back) { long(k, P); word(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? SNOWD : SNOW) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over(k) { shoulders(k); admCollar(k); } }; };
  D.kizaru_coat = admCoat('#d89420'); D.akainu_coat = admCoat('#8a1824'); D.aokiji_coat = admCoat('#2c58a8');
  // a buttoned double-breasted jacket or vest, `paint` gives each cell its colour
  const suit = (k, paint, button, v = 2) => { for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), open = k.back || k.side ? 0 : r === 0 ? v : r === 1 ? v - 1 : 0; for (let x = i; x < i + w; x++) { if (x >= k.cx - open && x < k.cx + open) continue; k.put(x, k.ty + r, paint(x, r, x >= i + w - 1)); } }
    if (!k.back) for (let r = 2; r < k.torN; r += 2) { if (k.side) k.put(k.cx + 1, k.ty + r, button); else { k.put(k.cx - 2, k.ty + r, button); k.put(k.cx + 1, k.ty + r, button); } } };
  const hidden = (k) => k.back && k.B.cut === 'cape';
  // Kizaru: yellow-orange stripes
  const KZ = '#f4c440', KZD = '#b8801c', KZS = '#e0702c', KZSHIRT = '#3c6c9c';
  D.kizaru_jacket = { body(k) { if (hidden(k)) return; suit(k, (x, r, edge) => ((x + 40) % 2 ? KZS : edge ? KZD : KZ), '#6a4010');
    if (!k.back && !k.side) { for (const x of [-2, 1]) k.put(k.cx + x, k.ty, KZSHIRT); k.put(k.cx - 1, k.ty, KZSHIRT); k.put(k.cx, k.ty, KZSHIRT); k.put(k.cx - 1, k.ty + 1, KZSHIRT); k.put(k.cx, k.ty + 1, KZSHIRT); } } };
  D.kizaru_trousers = { legs(k) { if (!k.legCells) return; const p = k.ramp(KZ); k.legCells((x, y, c) => { if ((c === p.m || c === p.d || c === p.l) && (x + 40) % 2) k.put(x, y, KZS); }); } };
  // Akainu: crimson suit, the flowered collar turned out, a rose on the breast
  const AK = '#8c1c28', AKD = '#5a0e1a', AKF = '#d04848';
  D.akainu_jacket = { body(k) { if (hidden(k)) return; suit(k, (x, r, edge) => (edge ? AKD : AK), '#f4c838');
    if (k.back) return; if (k.side) { k.put(k.cx + 1, k.ty, AKF); k.put(k.cx + 1, k.ty + 1, '#f0a0a8'); return; }
    for (const x of [-4, -3, 2, 3]) k.put(k.cx + x, k.ty, x % 2 ? AKF : '#f0b070'); k.put(k.cx - 3, k.ty + 1, AKF); k.put(k.cx + 2, k.ty + 1, AKF);
    const x = k.cx + 2; k.put(x, k.ty + 2, '#ffc4d4'); k.put(x + 1, k.ty + 2, '#f07894'); k.put(x, k.ty + 3, '#f07894'); k.put(x + 1, k.ty + 3, '#c04868'); } };
  // Aokiji: a white vest over a blue shirt
  const AOB = '#2c58b0', AOBD = '#1c387c';
  D.aokiji_vest = { body(k) { if (hidden(k)) return; suit(k, (x, r, edge) => (edge ? AOBD : (x === k.cx - (k.side ? 3 : 4) && !k.back) ? AOB : edge ? SNOWD : SNOW), AOB);
    if (!k.back && !k.side) for (const x of [-3, -2, 1, 2]) k.put(k.cx + x, k.ty, AOB); } };
  // the ties
  const tie = (c, c2) => ({ body(k) { if (k.back) return; const x = k.side ? k.cx + 1 : k.cx - 1, w = k.side ? 1 : 2, n = k.torN;
    for (let y = 0; y < n; y++) for (let i = 0; i < w; i++) k.put(x + i, k.ty + y, y === 1 || i ? c2 : c); } });
  D.kizaru_tie = tie('#b48cdc', '#805cac'); D.aokiji_tie = tie('#f8cc30', '#c08c14');
  // heads: Kizaru's amber glasses, Akainu's Marine cap, Aokiji's quilted sleep mask
  const HEADS = {
    kzshades: (put, hx, hy, side, back) => { if (back) { return; } for (const [x, c] of side ? [[2, 0], [3, 0], [4, 1], [5, 1], [6, 2], [7, 1]] : [[0, 0], [1, 1], [2, 2], [3, 1], [4, 1], [5, 2], [6, 1], [7, 0]]) { put(hx + x, hy + 5, c === 2 ? '#ffd890' : c ? '#e88c28' : '#704818'); if (c) put(hx + x, hy + 4, '#704818'); } },
    akcap: (put, hx, hy, side, back) => { for (let y = -3; y <= 1; y++) for (let x = y === -3 ? 1 : 0; x <= (y === -3 ? 6 : 7); x++) put(hx + x, hy + y, x >= 6 ? SNOWD : SNOW);
      for (const x of [3, 4]) for (let y = -3; y <= -2; y++) put(hx + x + (side ? 1 : 0), hy + y, '#2c58a8');
      for (let x = 0; x <= 7; x++) put(hx + x, hy, !back && x % 2 ? '#1c2c50' : SNOW);
      for (let x = side ? 3 : 0; x <= (side ? 8 : 7); x++) put(hx + x, hy + 2, back ? SNOWD : '#c4ccdc'); },
    aomask: (put, hx, hy, side, back) => { if (back) { for (let x = 0; x <= 7; x++) put(hx + x, hy + 2, '#14402c'); return; } for (let x = side ? 2 : 0; x <= 7; x++) for (let y = 0; y <= 2; y++) { if ((y === 0 && (x === 0 || x === 7)) || (!side && y === 2 && (x === 3 || x === 4)) || (side && x < 4 && y !== 1)) continue; put(hx + x, hy + y, side && x < 4 ? '#14402c' : (x + y) % 2 ? '#3ca470' : '#247050'); } },
  };
  for (const [cut, f] of Object.entries(HEADS)) {
    if (window.CHUNK) CHUNK.HATS[cut] = ({ hx, hy, side, back }) => f(CHUNK.brush.put, hx, hy, side, back);
    if (window.WEARART) WEARART.HAT[cut] = (k) => { const s = k.hw / 8; f((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };
  }

  const coatLook = (id, c, trim) => ({ id, slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c, sleeve: 0, under: '#d89c6c', trim, button: trim, deco: id });
  const tieLook = (id, c, d) => ({ id, slot: 'acc', at: 'collar', side: 'o', kind: 'admtie', z: 2, deco: id, c, d, pic: ['.a.', 'aaa', '.a.', '.b.'], ink: { a: c, b: d } });
  L.kizaru_glasses = { id: 'kizaru_glasses', slot: 'head', cut: 'kzshades', c: '#e88c28' };
  L.kizaru_coat = coatLook('kizaru_coat', '#f4f0de', '#d89420');
  L.kizaru_jacket = { id: 'kizaru_jacket', slot: 'body', cut: 'vest', c: KZ, sleeve: 99, arm: KZ, cuff: KZS, deco: 'kizaru_jacket' };
  L.kizaru_trousers = { id: 'kizaru_trousers', slot: 'legs', pants: KZ, hem: 1, seam: KZD, boot: '#e8e0d0', top: .9, sole: '#8a6a40', deco: 'kizaru_trousers' };
  L.kizaru_tie = tieLook('kizaru_tie', '#b48cdc', '#805cac');
  L.akainu_cap = { id: 'akainu_cap', slot: 'head', cut: 'akcap', c: SNOW, flat: 1 };
  L.akainu_coat = coatLook('akainu_coat', '#f4e4e4', '#8a1824');
  L.akainu_jacket = { id: 'akainu_jacket', slot: 'body', cut: 'vest', c: AK, sleeve: 99, arm: AK, cuff: AKD, deco: 'akainu_jacket' };
  L.akainu_trousers = { id: 'akainu_trousers', slot: 'legs', pants: '#781422', hem: 1, seam: AKD, boot: '#121014', top: .85, sole: '#050406' };
  L.akainu_gloves = { id: 'akainu_gloves', slot: 'acc', at: 'gloves', c: '#241c20', lo: '#100a0e', cuff: '#6a1c24' };
  L.aokiji_mask = { id: 'aokiji_mask', slot: 'head', cut: 'aomask', c: '#2c8458' };
  L.aokiji_coat = coatLook('aokiji_coat', '#e4ecfa', '#2c58a8');
  L.aokiji_vest = { id: 'aokiji_vest', slot: 'body', cut: 'vest', c: '#f4f6fc', sleeve: 99, arm: AOB, cuff: AOBD, deco: 'aokiji_vest' };
  L.aokiji_trousers = { id: 'aokiji_trousers', slot: 'legs', pants: '#e4eaf6', hem: 1, seam: '#aab4cc', boot: '#2c2430', top: .85, sole: '#0e0a10' };
  L.aokiji_tie = tieLook('aokiji_tie', '#f8cc30', '#c08c14');

  // ================= Marshall D. Teach, Blackbeard =================
  const BB_C = '#1e1a22', BB_CD = '#100d14', BB_CL = '#342e3c', BB_FUR = '#eca024', BB_FURD = '#b86c10', BB_FURL = '#fcc44c', BB_RED = '#a81c38', BB_REDD = '#6e1024', BB_PANT = '#3c3060', BB_FLOW = '#8c80cc', BB_LEATH = '#7a4c28', BB_LEATHD = '#4c2c14', BB_GOLD = '#f4c838', BB_PURP = '#4c2c84';
  const BBCOAT = [BB_C, BB_CD, BB_CL, BB_PURP, BB_RED, BB_REDD];
  // orange fur round the whole coat, shaggy
  const fur = (k) => { const top = k.ty, n = k.floor - 2 - top; for (let y = 0; y <= n; y++) { const g = R(y * 2 / n), b = k.side ? k.blow(y, n) : 0, x0 = (k.side ? k.cx - 5 - b : k.cx - 7) - g, x1 = k.cx + 6 + g;
      k.put(x0, top + y, y % 2 ? BB_FUR : BB_FURD); if (y % 3 === 0) k.put(x0 - 1, top + y, BB_FUR); if (!k.side) { k.put(x1, top + y, y % 2 ? BB_FUR : BB_FURD); if (y % 3 === 1) k.put(x1 + 1, top + y, BB_FUR); } }
    for (let x = k.side ? k.cx - 6 : k.cx - 8; x <= (k.side ? k.cx - 1 : k.cx + 7); x++) if (k.side || k.back || x < k.cx - 4 || x > k.cx + 3) k.put(x, k.floor - 1, x % 2 ? BB_FUR : BB_FURD); };
  const furCollar = (k) => { const y = k.ty - 1; const tu = (x, j, w) => { for (let i = 0; i < w; i++) { k.put(x + i, j, (x + i) % 2 ? BB_FURL : BB_FUR); k.put(x + i, j + 1, (x + i) % 3 ? BB_FUR : BB_FURD); if ((x + i) % 2 === 0) k.put(x + i, j - 1, BB_FUR); } };
    if (k.side) { tu(k.cx - 5, y, 3); return; } if (k.back) { tu(k.cx - 6, y, 12); return; } tu(k.cx - 6, y, 2); tu(k.cx + 4, y, 2); };
  D.teach_coat = {
    rear(k) { if (!k.back) { long(k, BBCOAT); fur(k); } },
    body(k) { if (k.back) { long(k, BBCOAT); fur(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), band = k.lady && (r === 1 || r === 2); for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, band ? (x >= w - 1 ? BB_CD : BB_C) : x >= w - 1 ? k.skin.d : k.skin.m); } },
    over(k) { if (!k.back) for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r); if (k.side) k.put(i, k.ty + r, BB_RED); else { k.put(i, k.ty + r, r % 2 ? '#f0ecdc' : BB_RED); k.put(i + w - 1, k.ty + r, r % 2 ? '#f0ecdc' : BB_RED); } } furCollar(k); },
  };
  // the belts, a great buckle, two pistols stuck in them
  D.teach_belt = { body(k) { if (hidden(k)) return; const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 2, BB_LEATH); k.put(i + x, k.hipJ - 1, x % 2 ? BB_LEATHD : BB_LEATH); k.put(i + x, k.hipJ, BB_LEATHD); }
    if (k.back) return; const bx = k.side ? i + w - 2 : k.cx - 1; for (let j = -2; j <= -1; j++) { k.put(bx, k.hipJ + j, BB_GOLD); k.put(bx + 1, k.hipJ + j, '#b8881c'); }
    for (const [x, s] of k.side ? [[k.cx, 1]] : [[k.cx - 3, -1], [k.cx + 2, 1]]) { k.put(x, k.hipJ - 4, '#a86c34'); k.put(x + (s < 0 ? 1 : 0), k.hipJ - 3, '#a86c34'); k.put(x, k.hipJ - 3, '#c8ccd8'); k.put(x, k.hipJ + 1, '#8c909c'); } } };
  // flowered trousers, striped stockings, brown shoes
  D.teach_trousers = { legs(k) { if (!k.legCells) return; const p = k.ramp(BB_PANT); k.legCells((x, y, c) => { if (c !== p.m && c !== p.d && c !== p.l) return; if (y >= k.floor - 3) { k.put(x, y, y % 2 ? '#f0e8ec' : '#b83058'); return; } if ((x + y * 2 + 60) % 5 === 0) k.put(x, y, BB_FLOW); }); } };
  // the black captain's hat: three skulls, a red plume and an orange one
  const bbhat = (put, hx, hy, side, back) => {
    for (let y = -4; y <= 1; y++) { const a = y === -4 ? 2 : y === -3 ? 1 : 0; for (let x = a; x <= 7 - a; x++) put(hx + x, hy + y, x === a ? BB_CL : x >= 6 - a ? BB_CD : BB_C); }
    for (let x = -3; x <= 10; x++) { put(hx + x, hy + 1, BB_C); put(hx + x, hy + 2, x < -1 || x > 8 ? BB_CL : BB_CD); }
    for (const [x, y] of [[-4, 1], [-4, 0], [-3, 0], [11, 1], [11, 0], [10, 0]]) put(hx + x, hy + y, BB_C);
    const at = side || back ? (x) => hx + 7 - x : (x) => hx + x;
    for (const [x, y, c] of [[8, -4, '#d8283c'], [9, -5, '#d8283c'], [9, -4, '#f4f0e8'], [8, -3, '#d8283c'], [9, -3, BB_FUR], [10, -3, BB_FUR], [9, -2, BB_FUR], [10, -2, BB_FURD], [11, -2, BB_FUR], [9, -1, BB_FURD], [10, -1, BB_FUR], [10, -4, BB_FUR]]) put(at(x), hy + y, c);
    if (back) return; const o = side ? 4 : 0, W = '#f4f0e8';
    for (const x of side ? [o] : [1, 5]) { put(hx + x, hy - 1, W); put(hx + x + 1, hy - 1, W); put(hx + x, hy, W); }
    for (let x = 0; x < 2; x++) { put(hx + (side ? 5 : 3) + x, hy - 2, W); put(hx + (side ? 5 : 3) + x, hy - 1, W); } put(hx + (side ? 5 : 3), hy, W);
  };
  if (window.CHUNK) CHUNK.HATS.teachhat = ({ hx, hy, side, back }) => bbhat(CHUNK.brush.put, hx, hy, side, back);

  L.teach_hat = { id: 'teach_hat', slot: 'head', cut: 'teachhat', c: BB_C, flat: 1 };
  L.teach_coat = { id: 'teach_coat', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: BB_C, sleeve: 99, arm: BB_C, cuff: BB_RED, under: '#d89c6c', trim: BB_FUR, button: BB_FUR, deco: 'teach_coat' };
  L.teach_trousers = { id: 'teach_trousers', slot: 'legs', pants: BB_PANT, hem: 1, seam: '#261c44', boot: '#6c3c1c', top: .95, sole: '#341a0a', deco: 'teach_trousers' };
  L.teach_belt = { id: 'teach_belt', slot: 'acc', at: 'waist', side: 'o', kind: 'teachbelt', z: 1, deco: 'teach_belt', c: BB_LEATH, d: BB_LEATHD, buckle: BB_GOLD, pic: ['aaaaa', 'abcba', 'aaaaa'], ink: { a: BB_LEATH, b: BB_GOLD, c: BB_LEATHD } };
  if (window.WEARART) WEARART.HAT.teachhat = (k) => { const s = k.hw / 8; bbhat((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= Shiki, the Golden Lion =================
  const SK_Y = '#fcc838', SK_O = '#d88410', SK_OD = '#a05c08', SK_M = '#ffe878', SK_K = '#201c24', SK_KD = '#100e14', SK_KL = '#38323e', SK_PINK = '#e87884', SK_OLIVE = '#707c2c', SK_OLIVED = '#47501c', SK_RED = '#a82c38', SK_REDD = '#701824', SK_HAK = '#c87010', SK_HAKD = '#8c4a08', SK_GOLD = '#f4c838';
  // the great striped mantle with its pale mane, falling far past the shoulders
  const mantle = (k) => { const top = k.ty - 1, n = k.floor - 1 - top; for (let y = 0; y <= n; y++) { const g = y < 3 ? 0 : R(y * 2 / n), b = k.side ? k.blow(y, n) : 0, x0 = (k.side ? k.cx - 5 - b : k.cx - 5) - g, x1 = k.side ? k.cx - 1 - (b >> 1) : k.cx + 4 + g;
      for (let x = x0; x <= x1; x++) { if (!k.side && !k.back && top + y > k.hipJ && x >= k.cx - 4 && x <= k.cx + 3) continue; const edge = x === x0 || (!k.side && x === x1); k.put(x, top + y, edge ? (y % 2 ? SK_M : SK_Y) : (x + 40) % 3 === 0 ? SK_O : y === n ? SK_OD : SK_Y); }
      if (y % 4 === 2) { k.put(x0 - 1, top + y, SK_M); if (!k.side) k.put(x1 + 1, top + y, SK_M); } } };
  const mane = (k) => { const y = k.ty - 1; const tu = (x, j, w) => { for (let i = 0; i < w; i++) { k.put(x + i, j, SK_M); k.put(x + i, j + 1, (x + i) % 2 ? SK_M : SK_Y); if ((x + i) % 2 === 0) k.put(x + i, j - 1, SK_M); } };
    if (k.side) { tu(k.cx - 6, y, 4); return; } if (k.back) { tu(k.cx - 7, y, 14); return; } tu(k.cx - 8, y, 4); tu(k.cx + 4, y, 4); for (let j = 1; j < 5; j++) { k.put(k.cx - 6 + (j % 2), y + j, SK_M); k.put(k.cx + 5 - (j % 2), y + j, SK_M); } };
  D.shiki_mantle = {
    rear(k) { if (!k.back) mantle(k); },
    body(k) { if (k.back) { mantle(k); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: SK_K, d: SK_KD } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over: mane,
  };
  // the black kimono top, a pink collar crossed under it
  D.shiki_kimono = { body(k) { if (hidden(k)) return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r); for (let x = i; x < i + w; x++) k.put(x, k.ty + r, x >= i + w - 2 ? SK_KD : SK_K); }
    if (k.back) return; if (k.side) { k.put(k.cx + 1, k.ty, SK_PINK); k.put(k.cx + 1, k.ty + 1, SK_PINK); return; }
    for (let r = 0; r < 3; r++) { k.put(k.cx - 3 + r, k.ty + r, SK_PINK); k.put(k.cx + 2 - r, k.ty + r, SK_PINK); if (r < 2) { k.put(k.cx - 2 + r, k.ty + r, k.skin.m); k.put(k.cx + 1 - r, k.ty + r, k.skin.m); } } } };
  // the olive sash knotted at the front, a gold chain slung across it
  D.shiki_sash = { body(k) { if (hidden(k)) return; const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8];
    for (let x = 0; x < w; x++) { k.put(i + x, k.hipJ - 2, SK_OLIVE); k.put(i + x, k.hipJ - 1, SK_OLIVE); k.put(i + x, k.hipJ, SK_OLIVED); k.put(i + x, k.hipJ + 1 + (x === 0 || x === w - 1 ? -1 : 0), x % 2 ? SK_GOLD : '#b4821e'); }
    if (k.back) return; const x = k.side ? k.cx + 1 : k.cx - 1; k.put(x, k.hipJ - 2, SK_OLIVED); k.put(x + 1, k.hipJ - 2, SK_OLIVED); for (let j = 0; j < 5; j++) { k.put(x - (j > 1 ? 1 : 0), k.hipJ + j, j === 4 ? SK_OLIVED : SK_OLIVE); if (!k.side) k.put(x + 1 + (j > 1 ? 1 : 0), k.hipJ + j, j === 4 ? SK_OLIVED : SK_OLIVE); } } };
  // a torn red cloth over wide orange hakama
  D.shiki_hakama = { waist(k) { if (hidden(k)) return; const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 5, 10];
    for (let x = 0; x < w; x++) for (let j = 0; j < 3; j++) { if (j === 2 && x % 3 === 1) continue; k.put(i + x, k.hipJ + j, x % 4 === 3 ? SK_REDD : SK_RED); } } };

  L.shiki_mantle = { id: 'shiki_mantle', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: SK_Y, sleeve: 0, under: '#d89c6c', trim: SK_O, button: SK_M, deco: 'shiki_mantle' };
  L.shiki_kimono = { id: 'shiki_kimono', slot: 'body', cut: 'vest', c: SK_K, sleeve: 8, arm: SK_K, cuff: SK_KL, deco: 'shiki_kimono' };
  L.shiki_hakama = { id: 'shiki_hakama', slot: 'legs', pants: SK_HAK, hem: 1, seam: SK_HAKD, boot: '#7c2430', top: .9, sole: '#c0a050', deco: 'shiki_hakama' };
  L.shiki_sash = { id: 'shiki_sash', slot: 'acc', at: 'waist', side: 'o', kind: 'shikisash', z: 1, deco: 'shiki_sash', c: SK_OLIVE, d: SK_OLIVED, pic: ['aaaaa', 'bcbcb', '.a.a.'], ink: { a: SK_OLIVE, b: SK_OLIVED, c: SK_GOLD } };

  // ================= Figarland Shamrock =================
  const SR_BLUE = '#3862b0', SR_BLUED = '#22407c', SR_BLUEL = '#4c7cc8', SR_RED = '#8c1418', SR_REDL = '#b03440', SR_BLK = '#1c1a20', SR_BLKD = '#0e0d11', SR_GOLD = '#f0c038', SR_GOLDD = '#a87c18', SR_WHITE = '#e4e6ea', SR_WHITED = '#aeb4c0', SR_TAN = '#988878', SR_STEEL = '#8c94a4';
  const SRCOAT = [SR_BLUE, SR_BLUED, SR_BLUEL, SR_RED, SR_BLUE, SR_BLUED];
  // the high black collar worked in gold, and the cloak's folds wound round the shoulders
  const srCollar = (k) => { const y = k.ty; if (k.side) { for (let j = -2; j <= 0; j++) k.put(k.cx - 4, y + j, j === -2 ? SR_GOLD : SR_BLK); k.box(k.cx - 5, y + 1, 5, 2, SR_BLUE); return; }
    if (k.back) { k.box(k.cx - 4, y - 2, 8, 2, SR_BLK); for (let x = k.cx - 4; x < k.cx + 4; x++) k.put(x, y - 2, SR_GOLD); k.box(k.cx - 6, y, 12, 2, SR_BLUE); for (let x = k.cx - 6; x < k.cx + 6; x++) k.put(x, y + 1, SR_BLUED); return; }
    for (const s of [-1, 1]) { const x = (d) => (s < 0 ? k.cx - 1 - d : k.cx + d); k.put(x(4), y - 2, SR_GOLD); k.put(x(3), y - 1, SR_GOLD); k.put(x(4), y - 1, SR_BLK); k.put(x(3), y, SR_BLK); for (let d = 4; d <= 5; d++) { k.put(x(d), y, SR_BLUEL); k.put(x(d), y + 1, SR_BLUE); k.put(x(d), y + 2, SR_BLUED); } }
    for (let i = -3; i < 3; i++) { k.put(k.cx + i, y + 1, i < 0 ? SR_BLUE : SR_BLUEL); k.put(k.cx + i, y + 2, SR_BLUED); } };
  // seen from the front the cloak hangs open: all of its red inside, blue only along the outer edges
  const srInside = (k) => { const top = k.ty, n = k.floor - 2 - top; for (let y = 0; y <= n; y++) { const g = R(y * 2 / n), b = k.side ? k.blow(y, n) : 0;
      const x0 = k.side ? k.cx - 4 - g - b : k.cx - 6 - g, x1 = k.side ? k.cx - 1 - (b >> 1) : k.cx + 5 + g;
      for (let x = x0; x <= x1; x++) { const out = k.side ? x < x0 + 2 : x === x0 || x === x1, fold = (x + 40) % 4 === 0; k.put(x, top + y, y === n ? SR_BLUED : out ? (x === x0 + 1 ? SR_BLUEL : SR_BLUE) : fold ? '#6c0c10' : SR_RED); } } };
  D.shamrock_cloak = {
    rear(k) { if (!k.back) srInside(k); },
    body(k) { if (k.back) { long(k, SRCOAT); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: SR_BLK, d: SR_BLKD } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over: srCollar,
  };
  // the black dress jacket: gold frogging and buttons, gold along the hem
  D.shamrock_jacket = { body(k) { if (hidden(k)) return;
    for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r); for (let x = i; x < i + w; x++) k.put(x, k.ty + r, r === k.torN - 1 ? SR_GOLD : x >= i + w - 2 ? SR_BLKD : SR_BLK); }
    if (k.back) return; if (k.side) { for (let r = 1; r < k.torN - 1; r += 2) k.put(k.cx + 1, k.ty + r, SR_GOLD); return; }
    for (let r = 1; r < k.torN - 1; r += 2) { k.put(k.cx - 2, k.ty + r, SR_GOLD); k.put(k.cx - 1, k.ty + r, SR_GOLDD); k.put(k.cx, k.ty + r, SR_GOLDD); k.put(k.cx + 1, k.ty + r, SR_GOLD); } } };
  // white breeches, tall black boots with steel knee guards and gold-fringed tops
  D.shamrock_breeches = { legs(k) { if (!k.legCells) return; const p = k.ramp(SR_WHITE); k.legCells((x, y, c) => { if (c !== p.m && c !== p.d && c !== p.l) return; if (y === k.floor - 5) k.put(x, y, SR_GOLD); else if (y === k.floor - 4) k.put(x, y, x % 2 ? SR_GOLD : SR_TAN); else if (y === k.floor - 3) k.put(x, y, x % 2 ? SR_STEEL : '#b4bccc'); else if (y > k.floor - 3) k.put(x, y, SR_BLK); }); },
    waist(k) { if (hidden(k)) return; const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8]; for (let x = 0; x < w; x++) k.put(i + x, k.hipJ, SR_BLKD); } };

  L.shamrock_cloak = { id: 'shamrock_cloak', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: SR_BLUE, sleeve: 0, under: '#d89c6c', trim: SR_GOLD, button: SR_RED, deco: 'shamrock_cloak' };
  L.shamrock_jacket = { id: 'shamrock_jacket', slot: 'body', cut: 'vest', c: SR_BLK, sleeve: 99, arm: SR_BLK, cuff: SR_GOLD, deco: 'shamrock_jacket' };
  L.shamrock_breeches = { id: 'shamrock_breeches', slot: 'legs', pants: SR_WHITE, hem: 1, seam: SR_WHITED, boot: '#141218', top: .9, sole: '#060608', deco: 'shamrock_breeches' };
  L.shamrock_gloves = { id: 'shamrock_gloves', slot: 'acc', at: 'gloves', c: '#a42c44', lo: '#681428', cuff: '#f0c038' };

  // ================= Gunko =================
  const GK_PINK = '#f49890', GK_PINKD = '#c46a68', GK_PINKL = '#ffb8b0', GK_RED = '#d83c30', GK_REDD = '#a8261e', GK_BLK = '#1e1e28', GK_BLKD = '#0f0f16', GK_BLKL = '#32323e', GK_GOLD = '#f0c040', GK_LENS = '#48c0c8', GK_WRAP = '#f0eee8', GK_WRAPD = '#bcb8b0', GK_BOOT = '#4c2868';
  // the pink cape hanging open, its red inside behind the legs
  const gkInside = (k) => { const top = k.ty, n = k.floor - 2 - top; for (let y = 0; y <= n; y++) { const g = R(y * 2 / n), b = k.side ? k.blow(y, n) : 0;
      const x0 = k.side ? k.cx - 4 - g - b : k.cx - 6 - g, x1 = k.side ? k.cx - 1 - (b >> 1) : k.cx + 5 + g;
      for (let x = x0; x <= x1; x++) { const out = k.side ? x < x0 + 2 : x === x0 || x === x1; k.put(x, top + y, y === n ? GK_PINKD : out ? GK_PINK : (x + 40) % 4 === 0 ? GK_REDD : GK_RED); } } };
  D.gunko_cape = {
    rear(k) { if (!k.back) gkInside(k); },
    body(k) { if (k.back) { long(k, [GK_PINK, GK_PINKD, GK_PINKL, GK_RED, GK_PINK, GK_PINKD]); return; }
      for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r), s = k.lady && (r === 1 || r === 2) ? { m: GK_BLK, d: GK_BLKD } : k.skin; for (let x = 0; x < w; x++) k.put(i + x, k.ty + r, x >= w - 1 ? s.d : s.m); } },
    over(k) { const y = k.ty; if (k.side) { k.box(k.cx - 5, y, 5, 2, GK_PINK); return; } if (k.back) { k.box(k.cx - 5, y - 1, 10, 3, GK_PINK); for (let x = k.cx - 5; x < k.cx + 5; x++) k.put(x, y + 1, GK_PINKD); return; }
      for (let x = k.cx - 5; x < k.cx + 5; x++) { const mid = x >= k.cx - 2 && x < k.cx + 2; k.put(x, y + (mid ? 1 : 0), GK_PINKL); k.put(x, y + (mid ? 2 : 1), GK_PINK); } } };
  // the long black jacket, two rows of gold buttons, a high zipped collar
  D.gunko_jacket = {
    body(k) { if (hidden(k)) return; for (let r = 0; r < k.torN; r++) { const [i, w] = k.rowOf(r); for (let x = i; x < i + w; x++) k.put(x, k.ty + r, x >= i + w - 2 ? GK_BLKD : GK_BLK); }
      const [i, w] = k.side ? [k.cx - 3, 6] : [k.cx - 4, 8]; for (let x = 0; x < w; x++) for (let j = 0; j < 2; j++) k.put(i + x, k.hipJ + j, x >= w - 2 || j ? GK_BLKD : GK_BLK);
      if (k.back) return; for (let r = 1; r <= k.torN; r += 2) { if (k.side) k.put(k.cx + 1, k.ty + r, GK_GOLD); else { k.put(k.cx - 2, k.ty + r, GK_GOLD); k.put(k.cx + 1, k.ty + r, GK_GOLD); } } },
    over(k) { if (hidden(k)) return; const y = k.ty - 1; if (k.side) { k.box(k.cx - 2, y, 5, 1, GK_BLK); return; } k.box(k.cx - 3, y, 6, 1, GK_BLK); k.put(k.cx - 1, y, GK_BLKL); } };
  // short black shorts, bare legs, bandaged shins, tall purple boots
  D.gunko_boots = { legs(k) { if (!k.legCells) return; const p = k.ramp(GK_BLK); k.legCells((x, y, c) => { if (c !== p.m && c !== p.d && c !== p.l) return; if (y <= k.hipJ) return;
    if (y >= k.floor - 5) k.put(x, y, y % 2 ? GK_WRAPD : GK_WRAP); else k.put(x, y, c === p.d ? k.skin.d : k.skin.m); }); },
    // a cell wider on the outside than the leg, so the boots stand out
    waist(k) { if (hidden(k)) return; const b = k.ramp(GK_BOOT), mine = (c) => c === b.m || c === b.d || c === b.l || c === b.k;
      for (let y = k.floor - 4; y < k.floor; y++) { const at = []; for (let x = k.cx - 8; x <= k.cx + 8; x++) if (mine(k.get(x, y))) at.push(x); if (!at.length) continue; const a = at[0], z = at[at.length - 1]; if (!k.side) k.put(a - 1, y, b.m); k.put(z + 1, y, b.d); if (y === k.floor - 4) { if (!k.side) k.put(a, y, b.l); k.put(z, y, b.l); } } } };
  // the black cap, gold goggles pushed up on it
  const gkcap = (put, hx, hy, side, back) => {
    for (let y = -4; y <= 1; y++) { const a = y === -4 ? 1 : y === 1 ? 0 : -1; for (let x = a; x <= 7 - a; x++) put(hx + x, hy + y, x === a ? GK_BLKL : x >= 6 - a ? GK_BLKD : GK_BLK); }
    for (let x = 0; x <= 7; x++) put(hx + x, hy + 2, back ? GK_BLKD : GK_GOLD);
    if (back) return;
    for (let x = side ? 4 : 0; x <= (side ? 9 : 5); x++) put(hx + x, hy + 3, '#3a3a48');
    for (const o of side ? [4] : [0, 4]) { for (let x = 0; x < 4; x++) for (let y = -2; y <= 0; y++) { if ((x === 0 || x === 3) && y !== -1) continue; put(hx + o + x, hy + y, x === 0 || x === 3 || y !== -1 ? GK_GOLD : x === 1 ? '#c0f0f0' : GK_LENS); } } };
  if (window.CHUNK) CHUNK.HATS.gunkocap = ({ hx, hy, side, back }) => gkcap(CHUNK.brush.put, hx, hy, side, back);
  L.gunko_cap = { id: 'gunko_cap', slot: 'head', cut: 'gunkocap', c: GK_BLK, flat: 1 };
  L.gunko_cape = { id: 'gunko_cape', slot: 'acc', at: 'coat', coat: 1, cut: 'cape', c: GK_PINK, sleeve: 0, under: '#d89c6c', trim: GK_RED, button: GK_PINKD, deco: 'gunko_cape' };
  L.gunko_jacket = { id: 'gunko_jacket', slot: 'body', cut: 'vest', c: GK_BLK, sleeve: 99, arm: GK_BLK, cuff: GK_BLKL, deco: 'gunko_jacket' };
  L.gunko_boots = { id: 'gunko_boots', slot: 'legs', pants: GK_BLK, hem: 1, boot: GK_BOOT, top: .65, sole: '#1c0c28', deco: 'gunko_boots' };
  L.gunko_wrap = { id: 'gunko_wrap', slot: 'acc', at: 'mouth', c: GK_WRAP, lo: GK_WRAPD, teeth: '#d8d4cc', strap: GK_WRAPD };
  if (window.WEARART) WEARART.HAT.gunkocap = (k) => { const s = k.hw / 8; gkcap((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side, k.back); };

  // ================= the items =================
  L.imu_crown = { id: 'imu_crown', slot: 'head', cut: 'imucrown', c: INK, deco: 'imu_ring' };
  L.imu_cape = { id: 'imu_cape', slot: 'acc', at: 'coat', coat: 1, with: 'imu_bands', cut: 'cape', c: RED, sleeve: 0, under: '#d89c6c', trim: REDD, tail: 1, deco: 'imu_cape' };
  L.imu_skirt = { id: 'imu_skirt', slot: 'legs', pants: INK, hem: 1, knee: YEL, boot: null, top: 1, sole: null, deco: 'imu_skirt' };
  L.imu_bands = { id: 'imu_bands', slot: 'acc', at: 'wrist', side: 'o', both: 1, kind: 'spikes', c: INK, d: '#4a4258', pic: ['b.b.b', 'aaaaa', 'b.b.b'], ink: { a: INK, b: '#c8ccd8' } };
  L.imu_tail = { id: 'imu_tail', slot: 'acc', at: 'tail', side: 'o', deco: 'imu_tail', c: INK, d: SHEEN, pic: ['.a.', 'aaa', '.a.', '.a.'], ink: { a: INK } };
  // the finer head of the menus and of the forms: the same horns, stretched
  if (window.WEARART) WEARART.HAT.imucrown = (k) => { const s = k.hw / 8; horns((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side); };

  const set = 'Imu', items = [
    { id: 'imu_crown', name: 'Imu’s Horns and Ring of Eyes', cat: 'armor', part: 'head', def: 5, weight: .6, poise: 0, desc: 'Two black horns, and behind them a black ring that looks back at whoever looks.', sprite: { acc: 'imucrown' }, icon: ['imu_crown', { a: INK, b: '#f08a28' }] },
    { id: 'imu_cape', name: 'Imu’s Red Cape and Wristbands', cat: 'accessory', def: 14, weight: 5.5, poise: 5, desc: 'A great red cape with a standing collar, dark inside, burning black and white at the hem, with spiked wristbands.', sprite: { clothes: 'coat', clothHex: RED, trimHex: REDD }, icon: ['coat', { c: RED, d: REDD, w: LINING, g: WHITE }] },
    { id: 'imu_skirt', name: 'Imu’s Skirt of Skulls', cat: 'armor', part: 'legs', def: 2, weight: 1, poise: 0, desc: 'A furred belt with steel rings, over stripes, black and gold, and three horned skulls.', sprite: { pantsHex: INK }, icon: ['imu_skirt', { a: INK, b: YEL, c: BONE, d: FUR }] },
    { id: 'imu_tail', name: 'Imu’s Arrow Tail', cat: 'accessory', passive: 'Worn for the look.', weight: .2, desc: 'A long black tail that ends in an arrow head.', icon: ['imu_tail', { a: INK }] },
  ];
  if (window.ITEMS) ITEMS.add(items.map((d) => ({ rarity: 'mythical', wardrobe: true, set, ...d })));
  Object.assign(PX.ICONS, {
    imu_crown: ['a.......a', 'aa.....aa', '.a.aaa.a.', '.aab.baa.', '.aa...aa.', '.ab...ba.', '..a...a..', '.........', '.........'],
    imu_skirt: ['.ddddddd.', '.abababa.', '.aaaaaaa.', 'bbccbbccb', 'aaaaaaaaa', 'bbbbccbbb', 'aaaaaaaaa', '.........', '.........'],
    imu_bands: ['.........', '.b.b.b...', '.aaaaa...', '.b.b.b...', '...b.b.b.', '...aaaaa.', '...b.b.b.', '.........', '.........'],
    imu_tail: ['......a..', '.....aaa.', '....aaaaa', '......a..', '......a..', '.....a...', '....a....', '.aaa.....', 'a........'],
  });

  const rocks = [
    { id: 'rocks_earring', name: 'Rocks’s Gold Earring', cat: 'armor', part: 'head', def: 1, weight: .1, poise: 0, desc: 'One gold ring, worn by a man who meant to be king of the world.', sprite: { acc: 'rocksring' }, icon: ['rocks_earring', { a: '#f4c838', b: '#a8781c' }] },
    { id: 'rocks_coat', name: 'Rocks’s Black Coat', cat: 'accessory', def: 16, weight: 6, poise: 6, desc: 'A huge ragged black coat with a thick collar, thrown over a bare chest.', sprite: { clothes: 'coat', clothHex: '#191520', trimHex: '#3c3450' }, icon: ['coat', { c: '#3c3450', d: '#191520', w: '#09070d', g: '#3c3450' }] },
    { id: 'rocks_trousers', name: 'Rocks’s Belt and Trousers', cat: 'armor', part: 'legs', def: 3, weight: 1.2, poise: 0, desc: 'A wide studded belt edged in fur, dark trousers, an orange sash and a gold chain.', sprite: { pantsHex: '#4c3e74' }, icon: ['rocks_trousers', { a: '#3c3450', b: '#f09a20', c: '#f4c838', d: '#f2efe4' }] },
    { id: 'rocks_cuffs', name: 'Rocks’s Wrist Cuffs', cat: 'accessory', passive: 'Worn for the look.', weight: .2, desc: 'A black cuff with gold edges for each wrist.', icon: ['rocks_cuffs', { a: '#3c3450', b: '#f4c838' }] },
  ];
  if (window.ITEMS) ITEMS.add(rocks.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Rocks', ...d })));
  Object.assign(PX.ICONS, {
    rocks_earring: ['.........', '...aaa...', '..a...a..', '..a...a..', '..a...b..', '...abb...', '.........', '.........', '.........'],
    rocks_trousers: ['.aaaaaaa.', 'bbacacabb', 'bbaacaabb', 'b.aa.aa.b', '..aa.aa..', '..dd.dd..', '..aa.aa..', '..aa.aa..', '.........'],
    rocks_belt: ['.........', '.........', 'ccccccccc', 'abababaaa', 'aaabbbaaa', 'abababaaa', 'ccccccccc', '.........', '.........'],
    rocks_cuffs: ['.........', 'bbbbb....', 'aaaaa....', 'aaaaa....', 'bbbbbbbb.', '...aaaaa.', '...aaaaa.', '...bbbbb.', '.........'],
  });

  const roger = [
    { id: 'roger_coat', name: 'Roger’s Captain’s Coat', cat: 'accessory', def: 16, weight: 5.5, poise: 6, desc: 'The long red coat of the King of the Pirates, braided in gold, with a gold chain across the chest.', sprite: { clothes: 'coat', clothHex: '#a81e34', trimHex: '#f4c838' }, icon: ['coat', { c: '#a81e34', d: '#70121f', w: '#423a50', g: '#f4c838' }] },
    { id: 'roger_trousers', name: 'Roger’s Gold Trousers', cat: 'armor', part: 'legs', def: 3, weight: 1.1, poise: 0, desc: 'Gold-orange trousers tucked into brown boots.', sprite: { pantsHex: '#eaa428' }, icon: ['roger_trousers', { a: '#eaa428', b: '#b87418', c: '#502c1e' }] },
    { id: 'roger_shirt', name: 'Roger’s Open Shirt', cat: 'armor', part: 'body', def: 3, weight: .8, poise: 0, sprite: { clothes: 'vest', clothHex: '#dc7890' }, desc: 'A pink shirt, open down the chest, the sleeves turned up.', icon: ['roger_shirt', { a: '#dc7890', b: '#9c5064' }] },
    { id: 'roger_sash', name: 'Roger’s Gold Sash', cat: 'accessory', passive: 'Worn for the look.', weight: .3, desc: 'A wide gold sash with a string of beads slung across it.', icon: ['roger_sash', { a: '#f4c838', b: '#b4821e', c: '#cfc8c0' }] },
  ];
  if (window.ITEMS) ITEMS.add(roger.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Roger', ...d })));
  Object.assign(PX.ICONS, {
    roger_trousers: ['.aaaaaaa.', '.abaaaba.', '.aaa.aaa.', '.aa...aa.', '.aa...aa.', '.ab...ba.', '.cc...cc.', 'ccc...ccc', '.........'],
    roger_shirt: ['.aa...aa.', 'aaaa.aaaa', 'aaaa.aaaa', 'bbaa.aabb', '.baa.aab.', '..aaaaa..', '..aaaaa..', '..bbbbb..', '.........'],
    roger_sash: ['.........', '.........', 'aaaaaaaaa', 'aacaaaaaa', 'bbbbcbbbb', 'aaaaaacaa', '.a.......', '.b.......', '.........'],
  });

  const garp = [
    { id: 'garp_coat', name: 'Garp’s Marine Coat', cat: 'accessory', def: 16, weight: 5.5, poise: 6, desc: 'The white coat of a Marine hero, black inside, gold on the shoulders and Justice on the back.', sprite: { clothes: 'coat', clothHex: '#f2f3f7', trimHex: '#f4c838' }, icon: ['coat', { c: '#f2f3f7', d: '#b6bccc', w: '#17151e', g: '#f4c838' }] },
    { id: 'garp_trousers', name: 'Garp’s White Trousers', cat: 'armor', part: 'legs', def: 3, weight: 1.1, poise: 0, desc: 'Plain white uniform trousers over black boots.', sprite: { pantsHex: '#eceef4' }, icon: ['garp_trousers', { a: '#eceef4', b: '#b6bccc', c: '#24222c' }] },
    { id: 'garp_jacket', name: 'Garp’s Buttoned Jacket', cat: 'armor', part: 'body', def: 9, weight: 3, poise: 3, sprite: { clothes: 'jacket', clothHex: '#f2f3f7' }, desc: 'A white double-breasted officer’s jacket with gold buttons.', icon: ['garp_jacket', { a: '#f2f3f7', b: '#b6bccc', c: '#f4c838' }] },
    { id: 'garp_shirt', name: 'Garp’s Striped Shirt', cat: 'accessory', weight: .3, desc: 'A blue and white striped shirt, collar open, the cuffs showing.', icon: ['garp_shirt', { a: '#2c58a8', b: '#f2f3f7' }] },
  ];
  if (window.ITEMS) ITEMS.add(garp.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Garp', ...d })));
  Object.assign(PX.ICONS, {
    garp_trousers: ['.aaaaaaa.', '.abaaaba.', '.aaa.aaa.', '.aa...aa.', '.aa...aa.', '.ab...ba.', '.cc...cc.', 'ccc...ccc', '.........'],
    garp_jacket: ['.aa...aa.', 'aaaa.aaaa', 'aaaaaaaaa', 'abacacaba', 'abaaaaaba', '..acacb..', '..aaaab..', '..bbbbb..', '.........'],
    garp_shirt: ['.ba...ab.', 'abab.baba', 'ababababa', 'ab.bab.ba', '..ababa..', '..ababa..', '..ababa..', '.........', '.........'],
  });

  const wb = [
    { id: 'wb_hat', name: 'Prime Whitebeard’s Hat', cat: 'armor', part: 'head', def: 5, weight: .8, poise: 2, desc: 'A great white hat with a red skull and a string of gold beads, over a red cloth.', sprite: { acc: 'wbhat' }, icon: ['wb_hat', { a: '#eef0f6', b: '#8c2438', c: '#f4c838' }] },
    { id: 'wb_coat', name: 'Prime Whitebeard’s Captain Coat', cat: 'accessory', def: 16, weight: 6, poise: 6, desc: 'A white coat with his mark on the back, red inside, gold on the shoulders. A green bangle comes with it.', sprite: { clothes: 'coat', clothHex: '#eef0f6', trimHex: '#8c2438' }, icon: ['coat', { c: '#eef0f6', d: '#b4b8cc', w: '#8c2438', g: '#f4c838' }] },
    { id: 'wb_shirt', name: 'Prime Whitebeard’s Open Shirt', cat: 'armor', part: 'body', def: 3, weight: .8, poise: 0, desc: 'A bright green shirt, open to the belly.', sprite: { clothes: 'vest', clothHex: '#8ccc5c' }, icon: ['wb_shirt', { a: '#8ccc5c', b: '#5c9440' }] },
    { id: 'wb_trousers', name: 'Prime Whitebeard’s Trousers and Sash', cat: 'armor', part: 'legs', def: 3, weight: 1.3, poise: 0, desc: 'Wide green trousers tucked into black boots, a dark sash at the waist.', sprite: { pantsHex: '#8ccc5c' }, icon: ['wb_trousers', { a: '#8ccc5c', b: '#47682c', c: '#1c1a22' }] },
  ];
  if (window.ITEMS) ITEMS.add(wb.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Whitebeard', ...d })));
  Object.assign(PX.ICONS, {
    wb_hat: ['.........', '...aaa...', '..ababa..', '..aabaa..', '..ccccc..', 'aaaaaaaaa', '.a.bbb.a.', '.........', '.........'],
    wb_shirt: ['.aa...aa.', 'aaa...aaa', 'aaaa.aaaa', 'bbaa.aabb', '.baa.aab.', '..aa.aa..', '..aaaaa..', '..bbbbb..', '.........'],
    wb_trousers: ['.bbbbbbb.', '.aaaaaaa.', 'aaaa.aaaa', 'aaa...aaa', 'aaa...aaa', '.aa...aa.', '.cc...cc.', 'ccc...ccc', '.........'],
  });

  const harald = [
    { id: 'harald_cape', name: 'King Harald’s Red Cape', cat: 'accessory', def: 14, weight: 5.5, poise: 6, desc: 'The long red cape of the king of Elbaf, two great points standing from its shoulders.', sprite: { clothes: 'coat', clothHex: '#861220', trimHex: '#4c0914' }, icon: ['harald_cape', { a: '#861220', b: '#aa222c', c: '#4c0914' }] },
    { id: 'harald_armor', name: 'King Harald’s Golden Scales', cat: 'armor', part: 'body', def: 18, weight: 9, poise: 8, desc: 'A breastplate of golden scales and a string of gold beads.', sprite: { clothes: 'vest', clothHex: '#f4c430' }, icon: ['harald_armor', { a: '#f4c430', b: '#a8701c', c: '#1c1418' }] },
    { id: 'harald_trousers', name: 'King Harald’s Belt and Trousers', cat: 'armor', part: 'legs', def: 4, weight: 1.6, poise: 1, desc: 'A broad belt with a round gold seal, a skirt of pink fur, dark trousers and fur-topped boots.', sprite: { pantsHex: '#17161c' }, icon: ['harald_trousers', { a: '#17161c', b: '#e0487c', c: '#f4c430', d: '#d8d4cc' }] },
    { id: 'harald_gauntlets', name: 'King Harald’s Gauntlets', cat: 'accessory', weight: .8, desc: 'Studded leather gauntlets, and a red ring round each arm.', icon: ['harald_gauntlets', { a: '#7a4022', b: '#b41c2c', c: '#f4c430' }] },
  ];
  if (window.ITEMS) ITEMS.add(harald.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Harald', ...d })));
  Object.assign(PX.ICONS, {
    harald_cape: ['b.......b', 'ba.....ab', 'baa...aab', '.aaaaaaa.', '.aacccaa.', '.aacccaa.', 'aaac.caaa', 'aa.....aa', '.........'],
    harald_armor: ['.cc...cc.', 'caac.caac', 'ababcbaba', '.abababa.', '.bababab.', '.abababa.', '.bbbbbbb.', '.........', '.........'],
    harald_trousers: ['.ddddddd.', '.aaacaaa.', '.dddcddd.', 'bbbbbbbbb', '.bbbbbbb.', '.aa...aa.', '.aa...aa.', '.dd...dd.', '.........'],
    harald_gauntlets: ['.bb......', '.........', '.aaa.....', 'acaca.bb.', 'aaaaa....', '.aaa.aaa.', '....acaca', '....aaaaa', '.........'],
  });

  const loki = [
    { id: 'loki_helm', name: 'Loki’s Horned Helm', cat: 'armor', part: 'head', def: 7, weight: 1.5, poise: 3, desc: 'A black helm with two long curved horns, and a white cloth bound over the eyes.', sprite: { acc: 'lokihelm' }, icon: ['loki_helm', { a: '#1e1a24', b: '#ece8dc', c: '#c8a44c' }] },
    { id: 'loki_coat', name: 'Loki’s Violet Fur Cloak', cat: 'accessory', def: 16, weight: 6, poise: 6, desc: 'A great ragged cloak of violet fur, thrown over a bare chest.', sprite: { clothes: 'coat', clothHex: '#7c4c9c', trimHex: '#a878c4' }, icon: ['coat', { c: '#7c4c9c', d: '#4c2868', w: '#4c2868', g: '#a878c4' }] },
    { id: 'loki_trousers', name: 'Loki’s Belt and Trousers', cat: 'armor', part: 'legs', def: 4, weight: 1.5, poise: 1, desc: 'A broad belt with a great buckle, a blue cloth hanging in front, black trousers and fur-topped boots.', sprite: { pantsHex: '#15141c' }, icon: ['loki_trousers', { a: '#15141c', b: '#3c3496', c: '#c8a44c', d: '#e8dcb4' }] },
    { id: 'loki_gloves', name: 'Loki’s Black Gloves', cat: 'accessory', weight: .4, desc: 'Heavy black gloves, made to hold a very heavy hammer.', icon: ['glove', { c: '#2c2838', d: '#0c0b10', l: '#4c4458' }] },
  ];
  if (window.ITEMS) ITEMS.add(loki.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Loki', ...d })));
  Object.assign(PX.ICONS, {
    loki_helm: ['b.......b', 'b.......b', 'bb..b..bb', '.b.aaa.b.', '..aaaaa..', '.aaaaaaa.', '.ccccccc.', '.bbbbbbb.', '.........'],
    loki_trousers: ['.ccccccc.', '.aacccaa.', '.aabbbaa.', '.aabbbaa.', '.aa.b.aa.', '.aa...aa.', '.dd...dd.', '.aa...aa.', '.........'],
  });

  const kaido = [
    { id: 'kaido_coat', name: 'Kaido’s Fur Cloak', cat: 'accessory', def: 16, weight: 6, poise: 6, desc: 'A great dark blue cloak of fur, worn open over a chest nothing could cut, until something did.', sprite: { clothes: 'coat', clothHex: '#2e2660', trimHex: '#4a3e8c' }, icon: ['coat', { c: '#2e2660', d: '#171232', w: '#171232', g: '#4a3e8c' }] },
    { id: 'kaido_trousers', name: 'Kaido’s Rope and Trousers', cat: 'armor', part: 'legs', def: 5, weight: 2, poise: 3, desc: 'A holy rope with white papers, gold chains, a purple sash over red pleats, and baggy trousers in black boots.', sprite: { pantsHex: '#586250' }, icon: ['kaido_trousers', { a: '#586250', b: '#f0eee6', c: '#8c2c5c', d: '#f4c838' }] },
    { id: 'kaido_bands', name: 'Kaido’s Spiked Wristbands', cat: 'accessory', weight: .5, desc: 'A thick black band with pale spikes for each wrist.', icon: ['kaido_bands', { a: '#3c3a48', b: '#d8d478' }] },
  ];
  if (window.ITEMS) ITEMS.add(kaido.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Kaido', ...d })));
  Object.assign(PX.ICONS, {
    kaido_trousers: ['.bbbbbbb.', '.bbbbbbb.', '.cbcccbc.', 'dabaaabad', 'd.aa.aa.d', '.daa.aad.', '..aa.aa..', '..aa.aa..', '.........'],
    kaido_bands: ['.........', '.b.b.b...', '.aaaaa...', '.b.b.b...', '...b.b.b.', '...aaaaa.', '...b.b.b.', '.........', '.........'],
  });

  const dragon = [
    { id: 'dragon_cloak', name: 'Dragon’s Green Cloak', cat: 'accessory', def: 14, weight: 4, poise: 5, desc: 'A long deep green cloak with a high collar. The wind is never far behind it.', sprite: { clothes: 'coat', clothHex: '#24523a', trimHex: '#347050' }, icon: ['coat', { c: '#24523a', d: '#153624', w: '#0e2417', g: '#347050' }] },
    { id: 'dragon_jacket', name: 'Dragon’s Dark Jacket', cat: 'armor', part: 'body', def: 8, weight: 2, poise: 2, desc: 'A plain dark suit jacket, buttoned up, worn by the most wanted man alive.', sprite: { clothes: 'jacket', clothHex: '#20283c' }, icon: ['dragon_jacket', { a: '#20283c', b: '#33405c', c: '#8a94b0' }] },
    { id: 'dragon_trousers', name: 'Dragon’s Trousers', cat: 'armor', part: 'legs', def: 4, weight: 1.5, poise: 1, desc: 'Dark straight trousers over black shoes.', sprite: { pantsHex: '#20283c' }, icon: ['dragon_trousers', { a: '#20283c', b: '#121828', c: '#14121a' }] },
    { id: 'dragon_scarf', name: 'Dragon’s Orange Scarf', cat: 'accessory', weight: .2, desc: 'A bright orange scarf, tucked into the jacket.', icon: ['dragon_scarf', { a: '#e0682c', b: '#a84418' }] },
  ];
  if (window.ITEMS) ITEMS.add(dragon.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Dragon', ...d })));
  Object.assign(PX.ICONS, {
    dragon_jacket: ['..b...b..', '.aab.baa.', 'aaab.baaa', 'aaaabaaaa', 'aa.acaa.a', 'aa.aaaa.a', 'aa.acaa.a', '...aaaa..', '.........'],
    dragon_trousers: ['.aaaaaaa.', '.abbbbba.', '.aaaaaaa.', '.aaa.aaa.', '.aa...aa.', '.aa...aa.', '.aa...aa.', '.cc...cc.', '.........'],
    dragon_scarf: ['.........', 'aaaaaaaaa', 'baaaaaaab', '.baaaaab.', '..baaab..', '...aab...', '....a....', '.........', '.........'],
  });

  const mihawk = [
    { id: 'mihawk_hat', name: 'Mihawk’s Plumed Hat', cat: 'armor', part: 'head', def: 5, weight: .7, poise: 1, desc: 'A very wide black hat with one enormous plume.', sprite: { acc: 'mihawkhat' }, icon: ['mihawk_hat', { a: '#24202c', b: '#a82c3c', c: '#cfe8c4' }] },
    { id: 'mihawk_coat', name: 'Mihawk’s Long Coat', cat: 'accessory', def: 15, weight: 4, poise: 5, desc: 'Black outside, blood red inside, with gold flowers worked into the sleeves. Worn open to the waist.', sprite: { clothes: 'coat', clothHex: '#1e1b24', trimHex: '#a82c3c' }, icon: ['coat', { c: '#1e1b24', d: '#100e16', w: '#d89a28', g: '#a82c3c' }] },
    { id: 'mihawk_trousers', name: 'Mihawk’s Trousers and Boots', cat: 'armor', part: 'legs', def: 4, weight: 2, poise: 1, desc: 'Pale loose trousers, a belt with a gold buckle, tall buckled black boots.', sprite: { pantsHex: '#d8d0e4' }, icon: ['mihawk_trousers', { a: '#d8d0e4', b: '#f4c838', c: '#24202c' }] },
    { id: 'mihawk_cross', name: 'Mihawk’s Cross Knife', cat: 'accessory', weight: .2, desc: 'A small blade shaped like a cross, worn on a cord. It once stopped a three-sword rush.', icon: ['mihawk_cross', { a: '#f4c838', b: '#b4821e' }] },
  ];
  if (window.ITEMS) ITEMS.add(mihawk.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Mihawk', ...d })));
  Object.assign(PX.ICONS, {
    mihawk_hat: ['......cc.', '.....cccc', '..aaaa.cc', '..aaaaa.c', '..bbbbb..', 'aaaaaaaaa', '.aaaaaaa.', '.........', '.........'],
    mihawk_trousers: ['.bbbbbbb.', '.aaaaaaa.', '.aaaaaaa.', '.aaa.aaa.', '.aa...aa.', '.cb...bc.', '.cc...cc.', 'ccc...ccc', '.........'],
    mihawk_cross: ['b.......b', '.b.....b.', '..b...b..', '....a....', '..aaaaa..', '....a....', '....a....', '....b....', '.........'],
  });

  const shanks = [
    { id: 'shanks_cape', name: 'Shanks’s Black Cape', cat: 'accessory', def: 15, weight: 4, poise: 5, desc: 'A long black cape with a great stiff collar, worn over the shoulders like it weighs nothing.', sprite: { clothes: 'coat', clothHex: '#221c34', trimHex: '#3a3254' }, icon: ['coat', { c: '#221c34', d: '#120e20', w: '#f0ede4', g: '#3a3254' }] },
    { id: 'shanks_shirt', name: 'Shanks’s Open Shirt', cat: 'armor', part: 'body', def: 6, weight: 1, poise: 2, desc: 'A loose white shirt, buttoned only where it has to be.', sprite: { clothes: 'jacket', clothHex: '#f0ede4' }, icon: ['shanks_shirt', { a: '#f0ede4', b: '#bcb8cc', c: '#7a6c80' }] },
    { id: 'shanks_trousers', name: 'Shanks’s Flowered Trousers', cat: 'armor', part: 'legs', def: 3, weight: 1, poise: 1, desc: 'Loose trousers with yellow flowers, cut at the calf, and sandals.', sprite: { pantsHex: '#8a7478' }, icon: ['shanks_trousers', { a: '#8a7478', b: '#e8d880', c: '#5c7038' }] },
    { id: 'shanks_sash', name: 'Shanks’s Red Sash', cat: 'accessory', weight: .2, desc: 'A red sash wound at the waist, where a sabre hangs.', icon: ['shanks_sash', { a: '#b8343c', b: '#7c1c28' }] },
  ];
  if (window.ITEMS) ITEMS.add(shanks.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Shanks', ...d })));
  Object.assign(PX.ICONS, {
    shanks_shirt: ['.aa...aa.', 'aaa...aaa', 'aaaa.caaa', 'aaaa.aaaa', 'aaaacaaaa', 'bb.acaa.b', '...aaaa..', '...bbbb..', '.........'],
    shanks_trousers: ['.aaaaaaa.', '.abaaaca.', '.bbbacaa.', '.abc.aba.', '.ac...bbb', '.ba...ab.', '.........', '.........', '.........'],
    shanks_sash: ['.........', '.........', 'aaaaaaaaa', 'bbbbbbbbb', 'aaaaaaaaa', '.ab......', '.ab......', '.a.......', '.........'],
  });

  const luffy = [
    { id: 'luffy_shirt', name: 'Luffy’s Open Red Shirt', cat: 'armor', part: 'body', def: 6, weight: .8, poise: 3, desc: 'A red shirt with gold buttons, worn open, the sleeves to the elbow.', sprite: { clothes: 'vest', clothHex: '#d42c24' }, icon: ['luffy_shirt', { a: '#d42c24', b: '#901a18', c: '#fcd84c' }] },
    { id: 'luffy_shorts', name: 'Luffy’s Furry Shorts', cat: 'armor', part: 'legs', def: 3, weight: .8, poise: 1, desc: 'Blue shorts with shaggy white cuffs, and straw sandals.', sprite: { pantsHex: '#4a6a9c' }, icon: ['luffy_shorts', { a: '#4a6a9c', b: '#f6f4ec', c: '#324a74' }] },
    { id: 'luffy_sash', name: 'Luffy’s Wide Yellow Sash', cat: 'accessory', weight: .2, desc: 'A wide yellow sash wound at the waist, its ends flying.', icon: ['luffy_sash', { a: '#f6bc1c', b: '#b87c10' }] },
  ];
  if (window.ITEMS) ITEMS.add(luffy.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Luffy', ...d })));
  Object.assign(PX.ICONS, {
    luffy_shirt: ['.aa...aa.', 'aaa...aaa', 'aaac.baaa', 'aaaa.baaa', 'bbac.babb', '..aa.ba..', '..ac.ba..', '..aa.ba..', '.........'],
    luffy_shorts: ['.ccccccc.', '.aaaaaaa.', '.aaaaaaa.', '.aaa.aaa.', '.aa...aa.', '.bbb.bbb.', '.b.b.b.b.', '.........', '.........'],
    luffy_sash: ['.........', 'aaaaaaaaa', 'aaaaaaaaa', 'bbbbbbbbb', '.aa......', '.aa.a....', '.ab.a....', '.a..b....', '.........'],
  });

  const sengoku = [
    { id: 'sengoku_glasses', name: 'Sengoku’s Round Glasses', cat: 'armor', part: 'head', def: 1, weight: .1, poise: 1, desc: 'Small round spectacles. They have read every strategy there is.', sprite: { acc: 'sengokuspecs' }, icon: ['sengoku_glasses', { a: '#d8a838' }] },
    { id: 'sengoku_coat', name: 'Sengoku’s Marine Coat', cat: 'accessory', def: 16, weight: 4, poise: 5, desc: 'The white coat of command, gold on the shoulders, purple inside, justice on the back.', sprite: { clothes: 'coat', clothHex: '#f2f3f7', trimHex: '#43226e' }, icon: ['coat', { c: '#f2f3f7', d: '#b6bccc', w: '#43226e', g: '#f4c838' }] },
    { id: 'sengoku_shirt', name: 'Sengoku’s Leaf Shirt', cat: 'armor', part: 'body', def: 5, weight: .8, poise: 2, desc: 'A bright blue holiday shirt with red maple leaves. Retirement suits him.', sprite: { clothes: 'vest', clothHex: '#1c8ac4' }, icon: ['sengoku_shirt', { a: '#1c8ac4', b: '#d4402c' }] },
    { id: 'sengoku_shorts', name: 'Sengoku’s Patterned Shorts', cat: 'armor', part: 'legs', def: 3, weight: .7, poise: 1, desc: 'Pale shorts scattered with dark squares, and brown slippers.', sprite: { pantsHex: '#d4e4f0' }, icon: ['sengoku_shorts', { a: '#d4e4f0', b: '#2c3c64' }] },
    { id: 'sengoku_tie', name: 'Sengoku’s Loud Tie', cat: 'accessory', weight: .1, desc: 'Orange and yellow with white zigzags. Nobody dares to mention it.', icon: ['sengoku_tie', { a: '#e85420', b: '#f8d028', c: '#ffffff' }] },
  ];
  if (window.ITEMS) ITEMS.add(sengoku.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Sengoku', ...d })));
  Object.assign(PX.ICONS, {
    sengoku_glasses: ['.........', '.........', '.aa...aa.', 'a..aaa..a', 'a..a.a..a', '.aa...aa.', '.........', '.........', '.........'],
    sengoku_shirt: ['.aa...aa.', 'aaaa.aaaa', 'aaaa.aaaa', 'aaaaaaaaa', '..aaaaa..', '..baaab..', '..bbabb..', '..abbba..', '.........'],
    sengoku_shorts: ['.aaaaaaa.', '.abaabaa.', '.aaaaaaa.', '.baa.aab.', '.aab.baa.', '.ba...ab.', '.........', '.........', '.........'],
    sengoku_tie: ['...aaa...', '...aaa...', '....a....', '...aaa...', '...cbc...', '..bcbcb..', '..cbbbc..', '...bbb...', '....b....'],
  });

  const bigmom = [
    { id: 'bigmom_hat', name: 'Big Mom’s Captain Hat', cat: 'armor', part: 'head', def: 6, weight: 1.5, poise: 3, desc: 'A great rose captain’s hat with a skull on the front.', sprite: { acc: 'bigmomhat' }, icon: ['bigmom_hat', { a: '#a82464', b: '#f4cc48', c: '#f8f4ec' }] },
    { id: 'bigmom_coat', name: 'Big Mom’s Captain Coat', cat: 'accessory', def: 18, weight: 7, poise: 8, desc: 'A pale pink captain’s coat with gold on the shoulders, worn like a throne.', sprite: { clothes: 'coat', clothHex: '#f6dcec', trimHex: '#f4cc48' }, icon: ['coat', { c: '#f6dcec', d: '#c8a0c0', w: '#b84880', g: '#f4cc48' }] },
    { id: 'bigmom_blouse', name: 'Big Mom’s Dotted Blouse', cat: 'armor', part: 'body', def: 7, weight: 2, poise: 4, desc: 'A pink blouse with dark dots and a frill over the hips.', sprite: { clothes: 'jacket', clothHex: '#e4649c' }, icon: ['bigmom_blouse', { a: '#e4649c', b: '#781c48' }] },
    { id: 'bigmom_trousers', name: 'Big Mom’s Pale Trousers', cat: 'armor', part: 'legs', def: 4, weight: 1.5, poise: 2, desc: 'Pale loose trousers and pink shoes.', sprite: { pantsHex: '#eee2ee' }, icon: ['bigmom_trousers', { a: '#eee2ee', b: '#c8a0c0', c: '#d8488c' }] },
    { id: 'bigmom_sash', name: 'Big Mom’s Orange Sash', cat: 'accessory', weight: .3, desc: 'A broad orange sash, tied after a very large meal.', icon: ['bigmom_sash', { a: '#f0a030', b: '#b86810' }] },
  ];
  if (window.ITEMS) ITEMS.add(bigmom.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Big Mom', ...d })));
  Object.assign(PX.ICONS, {
    bigmom_hat: ['...aaa...', '..aaaaa..', 'b.accca.b', 'baacacaab', 'baaacaaab', '.aaaaaaa.', '.bbbbbbb.', '.........', '.........'],
    bigmom_blouse: ['.aa...aa.', 'aaaa.aaaa', 'aabaaabaa', 'aaaabaaaa', '..abaaa..', '..aaaba..', '.abaaaaa.', '.a.a.a.a.', '.........'],
    bigmom_trousers: ['.bbbbbbb.', '.aaaaaaa.', '.aaaaaaa.', '.aaa.aaa.', '.aa...aa.', '.aa...aa.', '.aa...aa.', 'ccc...ccc', '.........'],
    bigmom_sash: ['.........', 'aaaaaaaaa', 'bbbbbbbbb', 'aaaaaaaaa', '.....aa..', '.....ab..', '......a..', '.........', '.........'],
  });

  const adm = (set, list) => { if (window.ITEMS) ITEMS.add(list.map((d) => ({ rarity: 'mythical', wardrobe: true, set, ...d }))); };
  const marine = (id, name, hex, lining, desc) => ({ id, name, cat: 'accessory', def: 14, weight: 4, poise: 5, desc, sprite: { clothes: 'coat', clothHex: hex, trimHex: lining }, icon: ['coat', { c: hex, d: '#b6bccc', w: lining, g: '#f4c838' }] });
  const head = (id, name, def, cut, desc, a) => ({ id, name, cat: 'armor', part: 'head', def, weight: .2, poise: 1, desc, sprite: { acc: cut }, icon: [id, { a }] });
  const wear = (id, name, part, def, poise, desc, sprite, a, b) => ({ id, name, cat: 'armor', part, def, weight: part === 'body' ? 2 : 1.5, poise, desc, sprite, icon: [id, { a, b }] });
  const tied = (id, name, desc, a, b) => ({ id, name, cat: 'accessory', weight: .1, desc, icon: [id, { a, b }] });
  adm('Kizaru', [
    head('kizaru_glasses', 'Kizaru’s Amber Glasses', 1, 'kzshades', 'Amber lenses. He looks as if nothing could hurry him.', '#e88c28'),
    marine('kizaru_coat', 'Kizaru’s Marine Coat', '#f4f0de', '#d89420', 'An admiral’s white coat, lined in amber.'),
    wear('kizaru_jacket', 'Kizaru’s Striped Jacket', 'body', 7, 3, 'A yellow double-breasted jacket with orange stripes.', { clothes: 'jacket', clothHex: '#f4c440' }, '#f4c440', '#e0702c'),
    wear('kizaru_trousers', 'Kizaru’s Striped Trousers', 'legs', 4, 1, 'Striped yellow trousers and pale shoes.', { pantsHex: '#f4c440' }, '#f4c440', '#e0702c'),
    tied('kizaru_tie', 'Kizaru’s Lilac Tie', 'A neat lilac tie.', '#b48cdc', '#805cac'),
  ]);
  adm('Akainu', [
    head('akainu_cap', 'Akainu’s Marine Cap', 2, 'akcap', 'A white Marine cap, pulled low.', '#f2f3f7'),
    marine('akainu_coat', 'Akainu’s Marine Coat', '#f4e4e4', '#8a1824', 'An admiral’s white coat, lined in deep red.'),
    wear('akainu_jacket', 'Akainu’s Crimson Jacket', 'body', 8, 3, 'A crimson suit jacket, a flowered collar and a rose.', { clothes: 'jacket', clothHex: '#8c1c28' }, '#8c1c28', '#f07894'),
    wear('akainu_trousers', 'Akainu’s Crimson Trousers', 'legs', 4, 1, 'Crimson trousers and polished black shoes.', { pantsHex: '#781422' }, '#781422', '#121014'),
    { id: 'akainu_gloves', name: 'Akainu’s Black Gloves', cat: 'accessory', weight: .4, desc: 'Black leather gloves.', icon: ['glove', { c: '#241c20', d: '#100a0e', l: '#6a1c24' }] },
  ]);
  adm('Aokiji', [
    head('aokiji_mask', 'Aokiji’s Sleep Mask', 1, 'aomask', 'A green quilted sleep mask, pushed up and ready.', '#3ca470'),
    marine('aokiji_coat', 'Aokiji’s Marine Coat', '#e4ecfa', '#2c58a8', 'An admiral’s white coat, lined in blue.'),
    wear('aokiji_vest', 'Aokiji’s White Vest', 'body', 7, 3, 'A white vest over a blue shirt.', { clothes: 'jacket', clothHex: '#f4f6fc' }, '#f4f6fc', '#2c58b0'),
    wear('aokiji_trousers', 'Aokiji’s White Trousers', 'legs', 4, 1, 'White trousers and dark shoes.', { pantsHex: '#e4eaf6' }, '#e4eaf6', '#2c2430'),
    tied('aokiji_tie', 'Aokiji’s Yellow Tie', 'A yellow tie, loosely knotted.', '#f8cc30', '#c08c14'),
  ]);
  const TROUSERS = ['.aaaaaaa.', '.ababaca.', '.aaaaaaa.', '.aaa.aaa.', '.aa...aa.', '.ab...ba.', '.aa...aa.', '.bb...bb.', '.........'];
  const JACKET = ['.aa...aa.', 'aaab.baaa', 'aaaa.aaaa', 'aaabababa', 'aa.aaaa.a', 'aa.abab.a', 'aa.aaaa.a', '...aaaa..', '.........'];
  const TIE = ['...aaa...', '...bbb...', '....a....', '...aab...', '...aab...', '..aaabb..', '..aaabb..', '...aab...', '....b....'];
  Object.assign(PX.ICONS, {
    kizaru_glasses: ['.........', '.........', '.........', 'aaaa.aaaa', 'a.aaaaa.a', 'aaa...aaa', '.........', '.........', '.........'],
    akainu_cap: ['.........', '..aaaaa..', '.aaaaaaa.', '.aaaaaaa.', '.aaaaaaa.', 'aaaaaaaaa', '.........', '.........', '.........'],
    aokiji_mask: ['.........', '.........', '.aaaaaaa.', 'aaaaaaaaa', 'aaaaaaaaa', '.aaa.aaa.', '.........', '.........', '.........'],
    kizaru_jacket: JACKET, akainu_jacket: JACKET, aokiji_vest: JACKET, kizaru_trousers: TROUSERS, akainu_trousers: TROUSERS, aokiji_trousers: TROUSERS, kizaru_tie: TIE, aokiji_tie: TIE,
  });

  const teach = [
    { id: 'teach_hat', name: 'Blackbeard’s Skull Hat', cat: 'armor', part: 'head', def: 5, weight: 1, poise: 3, desc: 'A black captain’s hat with three skulls and a bright plume.', sprite: { acc: 'teachhat' }, icon: ['teach_hat', { a: '#342e3c', b: '#f4f0e8', c: '#eca024' }] },
    { id: 'teach_coat', name: 'Blackbeard’s Great Coat', cat: 'accessory', def: 18, weight: 7, poise: 7, desc: 'A black coat with red edges, buried in orange fur.', sprite: { clothes: 'coat', clothHex: '#1e1a22', trimHex: '#eca024' }, icon: ['coat', { c: '#1e1a22', d: '#100d14', w: '#a81c38', g: '#eca024' }] },
    { id: 'teach_trousers', name: 'Blackbeard’s Flowered Trousers', cat: 'armor', part: 'legs', def: 4, weight: 1.5, poise: 2, desc: 'Flowered trousers, striped stockings and brown shoes.', sprite: { pantsHex: '#3c3060' }, icon: ['teach_trousers', { a: '#3c3060', b: '#8c80cc', c: '#6c3c1c' }] },
    { id: 'teach_belt', name: 'Blackbeard’s Belts and Pistols', cat: 'accessory', weight: 1, desc: 'Heavy belts with a great buckle and pistols stuck in them.', icon: ['teach_belt', { a: '#7a4c28', b: '#f4c838', c: '#c8ccd8' }] },
  ];
  if (window.ITEMS) ITEMS.add(teach.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Blackbeard', ...d })));
  Object.assign(PX.ICONS, {
    teach_hat: ['.......cc', '..aaaaacc', '.aabbbaac', '.abababaa', '.aabbbaaa', 'aaaaaaaaa', '.aaaaaaa.', '.........', '.........'],
    teach_trousers: ['.aaaaaaa.', '.abaaaba.', '.aaabaaa.', '.aba.aab.', '.aa...aa.', '.ab...ba.', '.aa...aa.', 'ccc...ccc', '.........'],
    teach_belt: ['.........', '..c...c..', '..cc.cc..', 'aaaaaaaaa', 'aaabbbaaa', 'aaabbbaaa', 'aaaaaaaaa', '.........', '.........'],
  });

  const shiki = [
    { id: 'shiki_mantle', name: 'Shiki’s Lion Mantle', cat: 'accessory', def: 17, weight: 6, poise: 6, desc: 'A huge golden mantle with a lion’s mane of fur.', sprite: { clothes: 'coat', clothHex: '#fcc838', trimHex: '#d88410' }, icon: ['coat', { c: '#fcc838', d: '#a05c08', w: '#ffe878', g: '#d88410' }] },
    { id: 'shiki_kimono', name: 'Shiki’s Black Kimono', cat: 'armor', part: 'body', def: 6, weight: 1.5, poise: 3, desc: 'A black kimono top with a pink collar.', sprite: { clothes: 'jacket', clothHex: '#201c24' }, icon: ['shiki_kimono', { a: '#2c2832', b: '#e87884' }] },
    { id: 'shiki_hakama', name: 'Shiki’s Orange Hakama', cat: 'armor', part: 'legs', def: 4, weight: 1.5, poise: 1, desc: 'Wide orange hakama under a torn red cloth.', sprite: { pantsHex: '#c87010' }, icon: ['shiki_hakama', { a: '#c87010', b: '#a82c38' }] },
    { id: 'shiki_sash', name: 'Shiki’s Sash and Chain', cat: 'accessory', weight: .8, desc: 'An olive sash with a long gold chain slung across it.', icon: ['shiki_sash', { a: '#707c2c', b: '#f4c838' }] },
  ];
  if (window.ITEMS) ITEMS.add(shiki.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Shiki', ...d })));
  Object.assign(PX.ICONS, {
    shiki_kimono: ['.ab...ba.', 'aaab.baaa', 'aaaaba.aa', 'aaaabaaaa', 'aa.aaaa.a', 'aa.aaaa.a', '...aaaa..', '...aaaa..', '.........'],
    shiki_hakama: ['.aaaaaaa.', '.bbbbbbb.', '.bbbbbbb.', '.b.ba.bb.', '.aaa.aaa.', 'aaaa.aaaa', 'aaaa.aaaa', 'aaa...aaa', '.........'],
    shiki_sash: ['.........', 'aaaaaaaaa', 'aaaaaaaaa', 'b..aaa..b', '.bbaaabb.', '...a.abb.', '..aa.aa..', '..a...a..', '.........'],
  });

  const shamrock = [
    { id: 'shamrock_cloak', name: 'Shamrock’s Blue Cloak', cat: 'accessory', def: 16, weight: 4, poise: 5, desc: 'A long blue cloak lined in red, with a high collar worked in gold.', sprite: { clothes: 'coat', clothHex: '#3862b0', trimHex: '#f0c038' }, icon: ['coat', { c: '#3862b0', d: '#22407c', w: '#8c1418', g: '#f0c038' }] },
    { id: 'shamrock_jacket', name: 'Shamrock’s Dress Jacket', cat: 'armor', part: 'body', def: 8, weight: 2, poise: 3, desc: 'A black jacket with gold buttons and braid, the dress of a holy knight.', sprite: { clothes: 'jacket', clothHex: '#1c1a20' }, icon: ['shamrock_jacket', { a: '#2a2830', b: '#f0c038' }] },
    { id: 'shamrock_breeches', name: 'Shamrock’s Breeches and Boots', cat: 'armor', part: 'legs', def: 5, weight: 2, poise: 2, desc: 'White breeches and tall black boots with steel knee guards.', sprite: { pantsHex: '#e4e6ea' }, icon: ['shamrock_breeches', { a: '#e4e6ea', b: '#8c94a4', c: '#2a2830' }] },
    { id: 'shamrock_gloves', name: 'Shamrock’s Red Gloves', cat: 'accessory', weight: .3, desc: 'Red leather gloves with gold cuffs.', icon: ['glove', { c: '#a42c44', d: '#681428', l: '#f0c038' }] },
  ];
  if (window.ITEMS) ITEMS.add(shamrock.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Shamrock', ...d })));
  Object.assign(PX.ICONS, {
    shamrock_jacket: ['.bb...bb.', 'aaab.baaa', 'aaaaaaaaa', 'aabbbbbaa', 'aa.aaaa.a', 'aabbbbbaa', 'bb.aaaa.b', '...bbbb..', '.........'],
    shamrock_breeches: ['.aaaaaaa.', '.aaaaaaa.', '.aaa.aaa.', '.aa...aa.', '.bb...bb.', '.cc...cc.', '.cc...cc.', 'ccc...ccc', '.........'],
  });

  const gunko = [
    { id: 'gunko_cap', name: 'Gunko’s Goggled Cap', cat: 'armor', part: 'head', def: 3, weight: .5, poise: 1, desc: 'A black cap with gold goggles pushed up on it.', sprite: { acc: 'gunkocap' }, icon: ['gunko_cap', { a: '#2c2c38', b: '#f0c040', c: '#48c0c8' }] },
    { id: 'gunko_cape', name: 'Gunko’s Pink Cape', cat: 'accessory', def: 12, weight: 3, poise: 4, desc: 'A long pink cape, red inside, folded round the shoulders.', sprite: { clothes: 'coat', clothHex: '#f49890', trimHex: '#d83c30' }, icon: ['coat', { c: '#f49890', d: '#c46a68', w: '#d83c30', g: '#ffb8b0' }] },
    { id: 'gunko_jacket', name: 'Gunko’s Long Jacket', cat: 'armor', part: 'body', def: 6, weight: 1.5, poise: 2, desc: 'A long black jacket with two rows of gold buttons and sleeves too long for any arm.', sprite: { clothes: 'jacket', clothHex: '#1e1e28' }, icon: ['gunko_jacket', { a: '#2c2c38', b: '#f0c040' }] },
    { id: 'gunko_boots', name: 'Gunko’s Wraps and Boots', cat: 'armor', part: 'legs', def: 3, weight: 1.5, poise: 1, desc: 'Short black shorts, bandaged shins and tall purple boots.', sprite: { pantsHex: '#1e1e28' }, icon: ['gunko_boots', { a: '#f0eee8', b: '#4c2868' }] },
    { id: 'gunko_wrap', name: 'Gunko’s Face Bandage', cat: 'accessory', weight: .1, desc: 'White bandages wound over nose and mouth.', icon: ['gunko_wrap', { a: '#f0eee8', b: '#bcb8b0' }] },
  ];
  if (window.ITEMS) ITEMS.add(gunko.map((d) => ({ rarity: 'mythical', wardrobe: true, set: 'Gunko', ...d })));
  Object.assign(PX.ICONS, {
    gunko_cap: ['.........', '..aaaaa..', '.aaaaaaa.', '.bbbabbb.', '.bcbabcb.', '.bbbbbbb.', '..aaaaa..', '.........', '.........'],
    gunko_jacket: ['...aaa...', '.aaaaaaa.', 'aaabababa', 'aaaaaaaaa', 'aaabaabaa', 'aaaaaaaaa', 'aaabaabaa', 'aa.aaaa.a', '.........'],
    gunko_boots: ['.aa...aa.', '.aa...aa.', '.aa...aa.', '.bb...bb.', '.bb...bb.', '.bb...bb.', 'bbb...bbb', 'b.b...b.b', '.........'],
    gunko_wrap: ['.........', '.........', 'aaaaaaaaa', 'bbaabbaab', 'aaaaaaaaa', '.bbaabba.', '..aaaaa..', '.........', '.........'],
  });
})();
