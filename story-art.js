// The pictures of the quest: Den, the ship that came back, and the things you can look at. One art pixel is 2x2 on the screen, like everything that stands in the world.
'use strict';
window.STORYART = (() => {
  const { round, floor, sin, cos, max, min, abs, hypot, PI } = Math, D = STORY_DATA;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  // ---------- Den in the world: drawn like any pirate (the same head, body and arms), with their hat, beard, mark and tail put on ----------
  const DEN_SPRITE = { gender: 'masc', body: 'heavy', age: 'seasoned', race: 'human', weapon: 'unarmed', anim: 'punch', look: { skin: 1, hair: 'curly', hairColor: 6, eye: 0, face: 'bright', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'tunic', clothColor: 0, clothHex: '#2c2a34', pantsHex: '#76bcd6', trimHex: '#f4cc64', acc: 'none' } };
  const DC = { k: '#14101a', t: '#fffdf2', H: '#24384c', h: '#4c6a82', G: '#f6cc3c', B: '#8a2e26', g: '#9ce03a', n: '#5c9a28', U: '#76bcd6', u: '#4a86ac', V: '#b2e2ee', Y: '#fdbc48', y: '#ffe070', O: '#de842c', D: '#74361a', F: '#c8440f', i: '#ec6c22', f: '#80220c', Z: '#ffffff', z: '#8ab0f4', R: '#84402a', K: '#dce4ea', T: '#8a2c72' };
  // [x, y, rows] in art pixels, from the top left corner of the pirate under them
  const HAT = [-2, -2, ['.....kkkkkk.....', '....kHhHHHHk....', '....kHhHHHHk....', '.kkkkHHHHHHkkkk.', 'khhhhhhhhhhhhhhk', '.kkkkkkkkkkkkkk.']];
  const TAIL = [-3, 9, [
    '.....................kkk.',
    '....................kiiik',
    '...................kiiFfk',
    '...................kFiFffk',
    '...................kFFfFfk',
    '....................kfkfk',
    '.....................kYYk',
    '.....................kYDk',
    '....kRRRKKKRRRk.....kYYk.',
    '....kVUUuVUUUUk.....kYDk.',
    '....kUVuUUUuUUk....kYYk..',
    '..zzkkUVuUUuUkkkk.kYDYk..',
    '.zZkkkkkUUkUkyyYYkkYYYk..',
    '.zZzzzzzzzzzzzzzzzZDYOk..',
    '..kZZZZZZZZZZZZZZZOOOk...',
    '...kkkOOOOOOOOOOOkkkk....',
  ]];
  let denPic = null;
  function denSheet() {
    if (denPic) return denPic;
    const full = mk(160, 150), f = full.getContext('2d', { willReadFrequently: true }); PX.place(f, PX.paint(DEN_SPRITE, { dir: 0, pose: 'idle', t: 0 }), { x: 56, y: 47 });
    // one art pixel each; the legs are left off
    const d = f.getImageData(0, 0, 160, 150).data; let x0 = 80, y0 = 75;
    for (let y = 0; y < 75; y++) for (let x = 0; x < 80; x++) if (d[(y * 2 * 160 + x * 2) * 4 + 3] > 128) { x0 = min(x0, x); y0 = min(y0, y); }
    const body = mk(30, 30), bg = body.getContext('2d');
    for (let y = 0; y < 17; y++) for (let x = 0; x < 18; x++) { const k = ((y0 + y) * 2 * 160 + (x0 + x) * 2) * 4; if (d[k + 3] > 128) R(bg, `rgb(${d[k]},${d[k + 1]},${d[k + 2]})`, 5 + x, 4 + y, 1, 1); }
    const put = (g, [px, py, rows]) => rows.forEach((row, j) => [...row].forEach((ch, i) => { if (DC[ch]) R(g, DC[ch], 5 + px + i, 4 + py + j, 1, 1); }));
    put(bg, [5, 6, ['k..k', 'k..k']]); put(bg, [4, 8, ['tttttt']]); // the eyes and the wide grin
    put(bg, [5, 9, ['BBBB', '.BB.', '.BB.']]); // the goatee
    put(bg, [1, 8, ['G']]); put(bg, [10, 8, ['G']]); // earrings
    put(bg, [3, 11, ['G....G', '.GGGG.']]); // the necklace
    put(bg, [3, 12, ['......', '..gg..', 'ggnggg', 'ggnngg', '..n...']]);
    put(bg, [1, 13, ['T']]); put(bg, [11, 13, ['T']]); // the marks on their arms
    denPic = mk(136, 64); const g = denPic.getContext('2d'); g.imageSmoothingEnabled = false;
    for (const [n, dy] of [[0, 0], [1, 1]]) { // two frames: they breathe, the tail stays still
      const c = mk(36, 32), q = c.getContext('2d'); q.drawImage(body, 0, dy); q.save(); q.translate(0, dy); put(q, HAT); q.restore(); put(q, TAIL); g.drawImage(c, 0, 0, 34, 32, n * 68, 0, 68, 64);
    }
    return denPic;
  }
  // x, y = where they rest on the ground. low = bent over their work
  function den(g, x, y, low, flip, now) {
    g.fillStyle = 'rgba(20,12,28,.3)'; g.fillRect(x - 18, y - 2, 36, 4); g.fillRect(x - 12, y - 4, 26, 8);
    const s = denSheet(), n = floor(now / (low ? 800 : 560)) & 1;
    g.drawImage(s, n * 68, 0, 68, 64, x - 24, y - 56 + (low ? 2 : 0), 68, 64);
  }
  // the two dockworkers, unnamed: Nick's sprites in new clothes (tools/make_dockers.py): A shut, A talking, B shut, B talking, facing left. A is turned to face B
  const DOCK = { w: 32, h: 58 };
  let dockPic = null;
  const dockFaces = {};
  function dockPortrait(who) { if (!dockFaces[who]) { dockFaces[who] = new Image(); dockFaces[who].src = `art/story/dockers-${who.toLowerCase()}.png`; } return dockFaces[who]; }
  function dockworker(g, who, x, y, talking, now) {
    if (!dockPic) { dockPic = new Image(); dockPic.src = 'art/story/dockers.png'; }
    g.fillStyle = 'rgba(20,12,28,.3)'; g.fillRect(x - 14, y - 2, 28, 4); g.fillRect(x - 10, y - 4, 20, 8);
    if (!dockPic.complete || !dockPic.width) return;
    const { w, h } = DOCK, sx = ((who === 'A' ? 0 : 2) + (talking && floor(now / 170) % 2 ? 1 : 0)) * w, bob = !talking && floor(now / 900 + (who === 'A' ? 0 : .5)) % 2 ? 1 : 0;
    g.save(); g.imageSmoothingEnabled = false; g.translate(even(x), even(y)); if (who === 'A') g.scale(-1, 1); g.drawImage(dockPic, sx, 0, w, h, -w / 2, -h + bob, w, h);
    if (window.CHUNK) CHUNK.sharp(g, dockPic, sx, 0, w, h, -w / 2, -h + bob); // every one of their pixels stays, like the other sheets
    g.restore();
  }
  let portraitPic = null;
  function denPortrait() { if (!portraitPic) { portraitPic = new Image(); portraitPic.src = 'art/story/den-portrait.png'; } return portraitPic; }
  const load = () => { denPortrait(); };

  // ---------- the ship that came back: a night-blue hull, sails furled, no emblem and no name ----------
  const LOOK = { frame: 'caravel', wood: 'ash', paint: 'night', band: 'sky', sail: 'white', pattern: 'plain', onsail: 'none', head: 'none', flag: 'white', flagink: 'none', shape: 'furled' };
  let record = null;
  function shipPic() { if (!record) { record = SHIPCORE.create({ id: 'quest', name: 'quest' }, 1); record.id = 'ship-quest'; record.crewId = 'crew-quest'; record.tip = 'quest'; Object.assign(record.look, LOOK); record.name = 'returned'; } return SHIPSIDE.cached(record, true); }
  const R = (g, c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const even = (v) => round(v / 2) * 2;
  // fx = { opened: ms since the hatch gave way (or big), pull }
  function ship(g, now, fx = {}) {
    const s = shipPic(), p = s.p, X = D.SHIP.x, Y = D.SHIP.y, X0 = X - p.ox, Y0 = Y - p.oy, t = fx.opened;
    g.fillStyle = 'rgba(10,40,84,.24)'; g.fillRect(X - 190, Y - 4, 380, 10);
    g.drawImage(p.c, X0, Y0); g.drawImage(s.f[floor(now / 160) % 8], X0 + p.big[0] - 62, Y0 + p.big[1] - 5);
    // the second coat of resin: two thin bands round the keel that catch the light now and then
    const glint = (now / 2600) % 1;
    for (let x = -150; x < 168; x += 4) { const y = even(Y - 26 + sin((x + 150) / 318 * PI) * 8); R(g, 'rgba(190,255,240,.35)', X + x, y, 4, 2); if (abs((x + 150) / 318 - glint) < .06) R(g, '#f0fffa', X + x, y, 4, 2); if (x > -130 && x < 150) R(g, 'rgba(190,255,240,.2)', X + x, y + 8, 4, 2); }
    // the water at her side
    for (let x = -170; x < 180; x += 6) if ((abs(x) * 7 + floor(now / 300)) % 3) R(g, 'rgba(226,252,255,.8)', X + x, even(Y + 1 + sin(x / 16 + now / 520)), 4, 2);
    // bubbles still rise from under a ship that is not moving. When the hatch gives way they pull inward first
    const pull = t != null && t > 300 && t < 1500 ? min(1, (t - 300) / 900) : 0;
    for (let i = 0; i < 26; i++) { const life = (now / (2200 + (i % 5) * 300) + i * .137) % 1, x0 = -160 + ((i * 97) % 330), x = x0 * (1 - pull * .7) + sin(now / 400 + i) * 3, y = Y + 2 - life * (18 + (i % 4) * 12) * (1 - pull), r = i % 5 === 0 ? 3 : i % 2 ? 2 : 1; bubble(g, even(X + x), even(y), r, (1 - life) * .9); }
  }
  function bubble(g, x, y, r, a = 1) { g.globalAlpha = a; if (r === 1) R(g, '#d8fbff', x, y, 2, 2); else if (r === 2) { R(g, '#d8fbff', x, y - 2, 2, 2); R(g, '#a8e4f4', x - 2, y, 2, 2); R(g, '#a8e4f4', x + 2, y, 2, 2); R(g, '#d8fbff', x, y + 2, 2, 2); } else { R(g, '#a8e4f4', x - 2, y - 4, 6, 2); R(g, '#a8e4f4', x - 2, y + 4, 6, 2); R(g, '#a8e4f4', x - 4, y - 2, 2, 6); R(g, '#a8e4f4', x + 4, y - 2, 2, 6); R(g, '#ffffff', x - 2, y - 2, 2, 2); } g.globalAlpha = 1; }

  // ---------- on the quay ----------
  const box = (g, x, y, w, h, c, lit, dark, edge = '#2a1a22') => { R(g, edge, x - 2, y - 2, w + 4, h + 4); R(g, c, x, y, w, h); R(g, lit, x, y, w, 2); R(g, lit, x, y, 2, h); R(g, dark, x, y + h - 2, w, 2); R(g, dark, x + w - 2, y, 2, h); };
  const shadow = (g, x, y, w) => { R(g, 'rgba(20,12,28,.3)', x - w / 2, y - 2, w, 4); R(g, 'rgba(20,12,28,.3)', x - w / 2 + 4, y - 4, w - 8, 8); };
  const stroke = (g, pts, c, t = 2) => { g.fillStyle = c; for (let i = 1; i < pts.length; i++) { const [a, b] = pts[i - 1], [e, f] = pts[i], n = max(abs(e - a), abs(f - b)) / 2 || 1; for (let k = 0; k <= n; k++) g.fillRect(even(a + ((e - a) * k) / n), even(b + ((f - b) * k) / n), t, t); } };
  const sag = (a, b, drop, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sin(t * PI) * drop]; });
  // the mooring post: its rope is still tied to it, and ends in a cut. The other half hangs from the ship and knocks against her side
  function mooring(g, x, y, now) {
    const shipX = x + 34, top = D.SHIP.y - 84, sway = even(sin(now / 640) * 4);
    stroke(g, [[shipX, top], [shipX - 2 + sway / 2, top + 30], [shipX - 6 + sway, top + 58]], '#2a1a22', 4); stroke(g, [[shipX, top], [shipX - 2 + sway / 2, top + 30], [shipX - 6 + sway, top + 58]], '#dcc08c'); for (const dx of [-4, 0, 4]) R(g, '#e8d4a8', shipX - 6 + sway + dx, top + 58 + (dx ? 4 : 6), 2, 4);
    shadow(g, x, y, 24); box(g, x - 8, y - 26, 16, 24, '#83532f', '#a8713f', '#5a3624'); box(g, x - 10, y - 32, 20, 6, '#98a0ae', '#d0d6e0', '#646a7c');
    stroke(g, [[x - 10, y - 18], [x + 10, y - 16]], '#dcc08c'); stroke(g, [[x - 10, y - 14], [x + 10, y - 12]], '#b89864');
    stroke(g, [[x + 8, y - 16], [x + 20, y - 6], [x + 30, y - 4]], '#2a1a22', 4); stroke(g, [[x + 8, y - 16], [x + 20, y - 6], [x + 30, y - 4]], '#dcc08c'); for (const [dx, dy] of [[34, -8], [36, -4], [34, 0]]) R(g, '#e8d4a8', x + dx, y + dy, 4, 2);
  }
  function gangplank(g, x) {
    const top = D.SHIP.y - 74, foot = D.SHIP.y + 16;
    for (let y = top; y < foot; y += 2) { const k = (y - top) / (foot - top), w = 22 + even(k * 8), lx = even(x - w / 2); R(g, '#2a1a22', lx - 2, y, w + 4, 2); R(g, (y - top) % 12 < 2 ? '#83532f' : (y - top) % 12 < 4 ? '#dcae70' : '#b9804e', lx, y, w, 2); R(g, '#83532f', lx, y, 2, 2); R(g, '#5a3624', lx + w - 2, y, 2, 2); }
    R(g, '#2a1a22', x - 19, foot, 38, 6); R(g, '#83532f', x - 17, foot, 34, 4);
    for (const side of [-1, 1]) { const a = [x + side * 14, top - 12], b = [x + side * 18, foot - 14]; for (const [px, py] of [a, b]) box(g, px - 2, py, 4, 14, '#83532f', '#b9804e', '#5a3624'); stroke(g, sag(a, b, 6), '#e8dcc0'); }
  }
  // a pressure valve in the hull: a brass wheel on a plate, one, two or three deep grooves cut in the ring under it
  function valve(g, x, y, n, turned, now) {
    const cy = y - 34, a = (turned ? PI / 2 : 0) + PI / 4;
    box(g, x - 14, cy - 14, 28, 28, '#5c5468', '#857d94', '#3c3648', '#1c121c'); for (const [dx, dy] of [[-12, -12], [10, -12], [-12, 10], [10, 10]]) R(g, '#c8c0d0', x + dx, cy + dy, 2, 2);
    for (let t = 0; t < PI * 2; t += .12) { R(g, '#2a1a12', even(x + cos(t) * 11 - 1), even(cy + sin(t) * 11 - 1), 4, 4); } for (let t = 0; t < PI * 2; t += .12) R(g, sin(t) < -.2 ? '#f8dc80' : sin(t) > .5 ? '#96682a' : '#d8a848', even(x + cos(t) * 10 - 1), even(cy + sin(t) * 10 - 1), 2, 2);
    for (const k of [0, PI / 2]) stroke(g, [[x - cos(a + k) * 9, cy - sin(a + k) * 9], [x + cos(a + k) * 9, cy + sin(a + k) * 9]], '#d8a848'); box(g, x - 2, cy - 2, 4, 4, '#f8dc80', '#fff4c8', '#96682a');
    box(g, x - 14, cy + 18, 28, 12, '#d8a848', '#f8dc80', '#96682a', '#1c121c'); for (let i = 0; i < n; i++) { const gx = even(x - (n - 1) * 4) + i * 8 - 1; R(g, '#2a1a12', gx - 1, cy + 18, 4, 12); R(g, '#fff4c8', gx + 3, cy + 18, 2, 12); }
    if (turned) { R(g, '#9cf8e0', x + 10, cy - 18, 4, 4); R(g, 'rgba(156,248,224,.35)', x + 8, cy - 20, 8, 8); }
    if (n === 3) for (let i = 0; i < 3; i++) { const t = (now / 1400 + i / 3) % 1; bubble(g, even(x + 16 + sin(i * 3 + now / 200)), even(cy + 4 - t * 22), i ? 1 : 2, 1 - t); }
  }
  // the hidden panel under the ship: it shifts aside and lets bubbles out
  function hatch(g, x, y, t, now) {
    const k = min(1, max(0, (t - 1500) / 900)), top = D.SHIP.y - 40;
    R(g, '#0c0812', x - 18, top, 36, 34); R(g, '#1a1424', x - 16, top + 2, 32, 30);
    for (let i = 0; i < 3; i++) { R(g, '#83532f', x - 10, top + 8 + i * 9, 20, 2); } R(g, '#5a3624', x - 10, top + 2, 2, 30); R(g, '#5a3624', x + 8, top + 2, 2, 30);
    box(g, x - 16 + even(k * 34), top + even(k * 4), 32, 30, '#343c62', '#4a5484', '#252a48', '#1c121c'); for (const dy of [6, 22]) for (const dx of [-12, 8]) R(g, '#8a96b8', x + dx + even(k * 34), top + dy + even(k * 4), 2, 2);
    for (let i = 0; i < 8; i++) { const life = (now / 900 + i / 8) % 1; bubble(g, even(x - 12 + ((i * 11) % 24) + sin(now / 200 + i) * 3), even(top + 30 - life * 46), i % 3 ? 1 : 2, (1 - life) * k); }
  }
  // Den's tools, laid out neatly, and the coating sample beside a standard one
  function bench(g, x, y, samples) {
    shadow(g, x, y, 52); for (const dx of [-22, 18]) box(g, x + dx, y - 14, 4, 14, '#83532f', '#b9804e', '#5a3624'); box(g, x - 26, y - 22, 52, 8, '#b9804e', '#dcae70', '#83532f');
    box(g, x - 22, y - 28, 12, 4, '#98a0ae', '#d0d6e0', '#646a7c'); box(g, x - 20, y - 24, 4, 2, '#83532f', '#b9804e', '#5a3624', '#83532f'); stroke(g, [[x - 6, y - 24], [x + 2, y - 30]], '#646a7c', 4); box(g, x + 4, y - 28, 6, 6, '#d8a848', '#f8dc80', '#96682a');
    if (samples) { box(g, x + 12, y - 30, 6, 8, '#a8e4f4', '#e8fcff', '#5a9ac0'); box(g, x + 20, y - 30, 6, 8, '#c8f0c8', '#f0fff0', '#5aa878'); }
  }
  // a crate with a folded newspaper under it
  function crate(g, x, y) { shadow(g, x, y, 34); box(g, x - 18, y - 6, 26, 6, '#ece2c8', '#fdf6e0', '#b4a888'); R(g, '#4a3a42', x - 14, y - 4, 14, 2); box(g, x - 12, y - 28, 24, 22, '#a8713f', '#c89058', '#744a2c'); stroke(g, [[x - 12, y - 28], [x + 10, y - 8]], '#744a2c'); for (const dy of [-28, -8]) R(g, '#c89058', x - 12, y + dy, 24, 2); }
  // two boards of the quay, and something small that shines between them
  function animal(g, x, y, now, there) { box(g, x - 14, y - 8, 28, 6, '#83532f', '#a8713f', '#5a3624'); R(g, '#1c121c', x - 14, y - 2, 28, 4); box(g, x - 14, y + 2, 28, 6, '#83532f', '#a8713f', '#5a3624'); if (!there) return; const on = floor(now / 240) % 9 < 2; R(g, '#8cd8e8', x - 2, y - 2, 6, 4); R(g, '#d8fbff', x + 2, y - 4, 4, 2); R(g, '#8cd8e8', x - 4, y, 2, 2); if (on) R(g, '#ffffff', x + 2, y - 2, 2, 2); }

  // ---------- in the cabin and below ----------
  function logbook(g, x, y) { box(g, x - 14, y - 8, 28, 16, '#8e3c30', '#b85a40', '#5e2424'); R(g, '#f4ead0', x - 12, y - 6, 11, 12); R(g, '#e4d8b8', x + 1, y - 6, 11, 12); R(g, '#8e3c30', x - 1, y - 8, 2, 16); for (let i = 0; i < 4; i++) { R(g, '#8a7868', x - 10, y - 4 + i * 3, 8 - (i & 1) * 2, 2); R(g, '#b4a490', x + 3, y - 4 + i * 3, 7, 2); } R(g, '#c8b890', x - 1, y - 6, 2, 3); }
  // the Den Den Mushi: a tired snail with a cracked shell, wired to a metal plate. up = eyes open
  function snail(g, x, y, now, up, talking) {
    const nod = talking ? (floor(now / 120) & 1) * 2 : (floor(now / 900) & 1) * 2;
    box(g, x + 18, y - 6, 16, 10, '#98a0ae', '#d0d6e0', '#646a7c'); R(g, '#646a7c', x + 22, y - 2, 8, 2); stroke(g, sag([x + 4, y - 2], [x + 18, y - 2], 8), '#c8743c');
    box(g, x - 18, y - 4, 30, 6, '#e8c89c', '#f8e0bc', '#b4906c'); // the foot
    R(g, '#2a1a22', x - 8, y - 24, 16, 22); R(g, '#2a1a22', x - 12, y - 20, 24, 16); R(g, '#b86a44', x - 8, y - 22, 16, 18); R(g, '#b86a44', x - 10, y - 18, 20, 12); R(g, '#d8905c', x - 8, y - 22, 12, 4); R(g, '#8a4a34', x - 8, y - 8, 16, 4);
    for (const [dx, dy, w, h] of [[-4, -16, 10, 2], [4, -16, 2, 8], [-4, -10, 8, 2], [-4, -14, 2, 4]]) R(g, '#f0b884', x + dx, y + dy, w, h); stroke(g, [[x + 2, y - 22], [x - 2, y - 18], [x + 4, y - 14]], '#3a1c18'); // the crack
    for (const dx of [-18, -10]) { const h = up ? 16 : 6; R(g, '#2a1a22', x + dx - 2, y - 4 - h + nod, 6, h); R(g, '#e8c89c', x + dx, y - 4 - h + nod, 2, h); R(g, '#2a1a22', x + dx - 2, y - 10 - h + nod, 8, 8); R(g, '#fcfcf4', x + dx, y - 8 - h + nod, 4, 4); R(g, '#1c0f18', x + dx + (up ? 0 : 0), y - (up ? 8 : 6) - h + nod, 2, up ? 4 : 2); }
  }
  function bell(g, x, y, clapper) { box(g, x - 16, y - 46, 32, 4, '#646a7c', '#98a0ae', '#464a5c'); box(g, x - 2, y - 42, 4, 6, '#646a7c', '#98a0ae', '#464a5c'); for (const [w, h, dy] of [[12, 4, -36], [18, 8, -32], [22, 8, -24], [28, 6, -16]]) box(g, x - w / 2, y + dy, w, h, '#b88c3c', '#e8bc60', '#80602a'); R(g, '#80602a', x - 14, y - 12, 28, 2); if (!clapper) { box(g, x + 18, y - 4, 10, 4, '#646a7c', '#98a0ae', '#464a5c'); box(g, x + 28, y - 6, 6, 8, '#646a7c', '#98a0ae', '#464a5c'); } else box(g, x - 3, y - 10, 6, 8, '#646a7c', '#98a0ae', '#464a5c'); }
  // a lever at the foot of the far wall. state: 0 armed, 1 pulsing (it has rung), 2 disabled
  function alarm(g, x, y, state, now) { shadow(g, x, y, 22); box(g, x - 10, y - 14, 20, 14, '#5c5468', '#857d94', '#3c3648'); const off = state === 2; stroke(g, [[x, y - 14], [x + (off ? 10 : -8), y - 28]], '#2a1a22', 6); stroke(g, [[x, y - 14], [x + (off ? 10 : -8), y - 28]], '#98a0ae'); box(g, x + (off ? 8 : -12), y - 32, 8, 8, off ? '#5aa878' : '#d8484a', off ? '#8cd8a8' : '#f88078', off ? '#386c4c' : '#8e2c3a'); if (state === 1 && floor(now / 180) % 2) { for (const r of [14, 22]) for (let t = 0; t < PI * 2; t += .35) R(g, '#ff8078', even(x + cos(t) * r), even(y - 24 + sin(t) * r * .7), 2, 2); } }
  // the mechanism: waist high against the wall, three round contacts and a slot. pin = still in it
  function mech(g, x, y, pin, now) {
    shadow(g, x, y, 72); box(g, x - 34, y - 40, 68, 40, '#4c5268', '#6c748c', '#323648'); box(g, x - 38, y - 48, 76, 10, '#98a0ae', '#d0d6e0', '#646a7c');
    [-20, 0, 20].forEach((dx, i) => { const live = pin && i === 2, j = live ? (floor(now / 90) & 1) * 2 - 1 : 0; box(g, x + dx - 6 + j, y - 32, 12, 12, '#d8a848', '#f8dc80', '#96682a'); R(g, '#2a1a12', x + dx - 2 + j, y - 28, 4, 4); if (live) { const t = (now / 600) % 1; g.globalAlpha = 1 - t; for (let a = 0; a < PI * 2; a += .5) R(g, '#9cf8e0', even(x + dx + cos(a) * (8 + t * 8)), even(y - 26 + sin(a) * (8 + t * 8)), 2, 2); g.globalAlpha = 1; } });
    R(g, '#1c121c', x - 4, y - 14, 8, 12); for (let i = 0; i < 6; i++) R(g, '#3fa8a0', x - 34 - i * 8, y - 8 + (i & 1) * 2, 8, 4);
    if (pin) { box(g, x - 2, y - 24, 4, 20, '#d0d6e0', '#ffffff', '#7a8096'); box(g, x - 4, y - 28, 8, 4, '#d0d6e0', '#ffffff', '#7a8096'); for (const dy of [-20, -16, -12]) R(g, '#3c3648', x - 2, y + dy, 4, 2); if (floor(now / 300) % 6 === 0) R(g, '#ffffff', x + 2, y - 28, 2, 2); }
  }
  function frag(g, x, y) { box(g, x - 10, y - 30, 20, 16, '#e4d0a4', '#f4e8c4', '#b49c70'); R(g, '#646a7c', x - 4, y - 34, 8, 6); stroke(g, [[x - 8, y - 20], [x - 2, y - 24], [x + 2, y - 18], [x + 8, y - 22]], '#8a6a5a'); R(g, '#1c0f18', x + 2, y - 28, 2, 6); R(g, '#1c0f18', x + 6, y - 28, 4, 2); R(g, '#1c0f18', x + 8, y - 26, 2, 4); R(g, '#1c0f18', x + 6, y - 24, 4, 2); }
  // the anchor, lying where it fell, with its chain
  function anchor(g, x, y) { shadow(g, x, y, 56); for (let i = 0; i < 9; i++) box(g, x + 18 + i * 8, y - 6 + even(sin(i * 1.3) * 4), i & 1 ? 8 : 6, i & 1 ? 4 : 6, '#646a7c', '#98a0ae', '#464a5c'); box(g, x - 22, y - 8, 40, 6, '#5c6478', '#8a94a8', '#3c4254'); box(g, x + 8, y - 18, 6, 26, '#5c6478', '#8a94a8', '#3c4254'); box(g, x - 26, y - 14, 6, 8, '#5c6478', '#8a94a8', '#3c4254'); box(g, x - 24, y - 20, 12, 6, '#5c6478', '#8a94a8', '#3c4254'); box(g, x - 26, y - 4, 6, 8, '#5c6478', '#8a94a8', '#3c4254'); box(g, x - 24, y + 4, 12, 6, '#5c6478', '#8a94a8', '#3c4254'); box(g, x + 18, y - 8, 6, 8, '#98a0ae', '#d0d6e0', '#646a7c'); }
  // the things of the landing under the ship, painted with the brush of Sabaody (sabaody-art.js) once and kept
  const MADE = new Map();
  function made(key, w, h, paint) { if (!MADE.has(key)) { const S = new SABAODYART.Sheet(w + 4, h + 4); paint(S, SABAODYART.P); S.line(); MADE.set(key, S.canvas()); } return MADE.get(key); }
  const slab = (S, x, y, w, h, R, v = .7) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) S.tone(x + i, y + j, R, v - j / h * .22 - i / w * .1 + (j < 2 || i < 2 ? .2 : 0)); };
  const stand = (g, c, x, y) => g.drawImage(c, even(x - c.width / 2), even(y - c.height + 4));
  // a mooring post: something to get behind
  // the support beam: whole and cracked, or broken with its cargo slid off
  function beam(g, x, y, broken) {
    shadow(g, x, y, broken ? 44 : 30);
    if (!broken) stand(g, made('beam', 30, 86, (S, P) => { slab(S, 9, 8, 16, 72, P.wood, .82); slab(S, 2, 2, 30, 10, P.wood, .95); slab(S, 6, 78, 22, 10, P.stone, .75); for (let i = 0; i < 22; i++) S.rect(10 + (i < 8 ? i : i < 14 ? 16 - i : i - 6), 34 + i, 2, 2, P.dark[1]); }), x, y);
    else { stand(g, made('stump', 26, 34, (S, P) => { slab(S, 8, 8, 14, 22, P.wood, .78); slab(S, 4, 28, 22, 8, P.stone, .7); for (let i = 0; i < 14; i++) S.rect(8 + i, 8 - Math.abs((i % 6) - 3) * 2, 2, 6, P.cream[3]); }), x, y); g.drawImage(made('fallen', 62, 22, (S, P) => { slab(S, 2, 4, 56, 14, P.wood, .74); slab(S, 52, 2, 10, 18, P.wood, .9); for (let i = 0; i < 12; i++) S.rect(2 + (i % 3) * 2, 4 + i, 4, 2, P.cream[3]); }), even(x + 8), even(y - 14)); }
  }
  function cargo(g, x, y) { shadow(g, x, y, 34); stand(g, made('cargo', 34, 32, (S, P) => { slab(S, 2, 2, 34, 11, P.wood, 1); slab(S, 2, 13, 34, 21, P.wood, .66); for (const a of [6, 28]) slab(S, a, 2, 4, 32, P.teal, .7); slab(S, 14, 18, 10, 9, P.cream, .85); }), x, y); }

  return { load, den, dockworker, dockPortrait, denPortrait, shipPic, ship, bubble, mooring, gangplank, valve, hatch, bench, crate, animal, logbook, snail, bell, alarm, mech, frag, anchor, beam, cargo, box, stroke, shadow, even };
})();
