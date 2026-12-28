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

  // ================= the items =================
  L.imu_crown = { id: 'imu_crown', slot: 'head', cut: 'imucrown', c: INK, deco: 'imu_ring' };
  L.imu_cape = { id: 'imu_cape', slot: 'body', cut: 'cape', c: RED, sleeve: 0, under: '#d89c6c', trim: REDD, tail: 1, deco: 'imu_cape' };
  L.imu_skirt = { id: 'imu_skirt', slot: 'legs', pants: INK, hem: 1, knee: YEL, boot: null, top: 1, sole: null, deco: 'imu_skirt' };
  L.imu_bands = { id: 'imu_bands', slot: 'acc', at: 'wrist', side: 'o', both: 1, kind: 'spikes', c: INK, d: '#4a4258', pic: ['b.b.b', 'aaaaa', 'b.b.b'], ink: { a: INK, b: '#c8ccd8' } };
  L.imu_tail = { id: 'imu_tail', slot: 'acc', at: 'tail', side: 'o', deco: 'imu_tail', c: INK, d: SHEEN, pic: ['.a.', 'aaa', '.a.', '.a.'], ink: { a: INK } };
  // the finer head of the menus and of the forms: the same horns, stretched
  if (window.WEARART) WEARART.HAT.imucrown = (k) => { const s = k.hw / 8; horns((x, y, c) => WEARART.brush(k.hx + R((x - k.hx) * s), k.hy + R((y - k.hy) * s), Math.max(1, R(s)), Math.max(1, R(s)), c), k.hx, k.hy, k.side); };

  const set = 'Imu', items = [
    { id: 'imu_crown', name: 'Imu’s Horns and Ring of Eyes', cat: 'armor', part: 'head', def: 5, weight: .6, poise: 0, desc: 'Two black horns, and behind them a black ring that looks back at whoever looks.', sprite: { acc: 'imucrown' }, icon: ['imu_crown', { a: INK, b: '#f08a28' }] },
    { id: 'imu_cape', name: 'Imu’s Red Cape', cat: 'armor', part: 'body', def: 14, weight: 5.5, poise: 5, desc: 'A great red cape with a standing collar, dark inside, burning black and white at the hem.', sprite: { clothes: 'coat', clothHex: RED, trimHex: REDD }, icon: ['coat', { c: RED, d: REDD, w: LINING, g: WHITE }] },
    { id: 'imu_skirt', name: 'Imu’s Skirt of Skulls', cat: 'armor', part: 'legs', def: 2, weight: 1, poise: 0, desc: 'A furred belt with steel rings, over stripes, black and gold, and three horned skulls.', sprite: { pantsHex: INK }, icon: ['imu_skirt', { a: INK, b: YEL, c: BONE, d: FUR }] },
    { id: 'imu_bands', name: 'Imu’s Spiked Wristbands', cat: 'accessory', passive: 'Worn for the look.', weight: .2, desc: 'A black band with points for each wrist.', icon: ['imu_bands', { a: INK, b: '#c8ccd8' }] },
    { id: 'imu_tail', name: 'Imu’s Arrow Tail', cat: 'accessory', passive: 'Worn for the look.', weight: .2, desc: 'A long black tail that ends in an arrow head.', icon: ['imu_tail', { a: INK }] },
  ];
  if (window.ITEMS) ITEMS.add(items.map((d) => ({ rarity: 'mythical', wardrobe: true, set, ...d })));
  Object.assign(PX.ICONS, {
    imu_crown: ['a.......a', 'aa.....aa', '.a.aaa.a.', '.aab.baa.', '.aa...aa.', '.ab...ba.', '..a...a..', '.........', '.........'],
    imu_skirt: ['.ddddddd.', '.abababa.', '.aaaaaaa.', 'bbccbbccb', 'aaaaaaaaa', 'bbbbccbbb', 'aaaaaaaaa', '.........', '.........'],
    imu_bands: ['.........', '.b.b.b...', '.aaaaa...', '.b.b.b...', '...b.b.b.', '...aaaaa.', '...b.b.b.', '.........', '.........'],
    imu_tail: ['......a..', '.....aaa.', '....aaaaa', '......a..', '......a..', '.....a...', '....a....', '.aaa.....', 'a........'],
  });
})();
