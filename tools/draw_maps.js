// node tools/draw_maps.js [address of the game, usually http://127.0.0.1:8123] : draws the sketches of the treasure maps again and writes them into treasure-maps.js. Run it when a place that a map shows has changed.
// It needs Playwright and the game running on a local server. It opens the game, takes the real place, and draws it the way somebody would with a pen: the coast, the streets, and the outline of everything that is big enough to be recognised. 176 × 120 points, two tones of ink.
'use strict';
const fs = require('fs'), path = require('path'), { chromium } = require('playwright'), AT = process.argv[2] || 'http://127.0.0.1:8123';
// name: { to: the chest it leads to, wide: how many tiles fit on the paper, at: the middle of the paper, in tiles away from the treasure, plain: only land, water and streets, big: pictures of this size are drawn larger than they are, because the one who drew the map found them important: [w, h, how much] }
const WANT = {
  anchor: { to: 'dig-anchor', wide: 34, at: [-3, -3], big: [[36, 40, 1.5]] }, swans: { to: 'dig-swans', wide: 44, at: [11, 0], big: [[54, 52, 1.4]] },
  wrecks: { to: 'dig-wrecks', wide: 46, at: [6, -2] }, halves: { to: 'dig-halves', wide: 46, at: [-9, 1] }, pond: { to: 'dig-pond', wide: 58, at: [2, -6], plain: 1 },
};
(async () => {
  const b = await chromium.launch({ args: ['--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', (e) => console.log('ERR', e.message)); await p.route(/fonts\.g/, (r) => r.abort());
  await p.addInitScript(() => localStorage.setItem('mds.player', JSON.stringify({ created: 'X', identity: { gender: 'masc', body: 'avg', age: 'adult' }, race: 'human', origin: 'dawn', background: 'wander', profession: 'sword', style: 'boxer', look: { skin: 1, hair: 'short', hairColor: 1, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'none', clothes: 'shirt', clothColor: 0, acc: 'none' }, attributes: { vit: 40, end: 40, str: 14, dex: 14, tec: 12, wil: 26 }, equipment: { weapon: 'unarmed', body: 'shirt' }, inventory: [], coin: 100 })));
  await p.goto(AT + '/game.html'); await p.waitForFunction(() => window.GAME);
  const out = await p.evaluate((WANT) => {
    const W = 176, H = 120, R = {}, { round, floor, max, min, abs } = Math, sheet = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; return g; };
    for (const [name, M] of Object.entries(WANT)) {
      const q = TREASURECORE.CHEST[M.to], P = GAME.painted(q.place), w = M.wide * 16, sc = W / w, h = H / sc, X = q.X + M.at[0] * 16 - w / 2, Y = q.Y + M.at[1] * 16 - h / 2, B = new Uint8Array(W * H), set = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H && B[y * W + x] < v) B[y * W + x] = v; };
      // land and water: 0 water, 1 land, 2 street or square, 3 bridge, 4 wall, 5 the foot of a trunk
      const kind = (x, y) => { const tx = floor((X + (x + .5) / sc) / 16), ty = floor((Y + (y + .5) / sc) / 16); if (tx < 0 || ty < 0 || tx >= P.w || ty >= P.h) return 0; const n = PLACES.TILES[P.tiles[ty * P.w + tx]].name; return /water|shallows/.test(n) ? 0 : /street|square|plaza|floor|terrace/.test(n) ? 2 : /bridge|deck/.test(n) ? 3 : /building|wall/.test(n) ? 4 : /trunk/.test(n) ? 5 : 1; };
      const K = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) K[y * W + x] = kind(x, y); const at = (x, y) => K[min(H - 1, max(0, y)) * W + min(W - 1, max(0, x))];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const a = at(x, y), R4 = [at(x + 1, y), at(x, y + 1), at(x - 1, y), at(x, y - 1)];
        if (a && R4.includes(0)) set(x, y, 2); else if (!a) { let d = 9; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (at(x + i, y + j)) d = min(d, abs(i) + abs(j)); if (d === 3 && (x + y * 2) % 5 < 3) set(x, y, 1); else if (d > 3 && y % 8 === 3 && (x + (y >> 3) * 9) % 22 < 5) set(x, y, 1); }
        if (a === 3) { if (R4.some((v) => v !== 3 && v !== 0)) set(x, y, 1); if ((x + (at(x, y - 3) === 3 && at(x, y + 3) === 3 && at(x - 6, y) !== 3 ? 0 : 0)) % 3 === 0) set(x, y, 1); }
        if (a === 2 && R4.some((v) => v === 1)) { if ((x + y) % 3) set(x, y, 1); }
        if (M.plain && (a === 4 || a === 5)) { if (R4.some((v) => v !== a)) set(x, y, 2); else if (a === 4 && (x + y) % 4 === 0) set(x, y, 1); else if (a === 5 && x % 3 === 0) set(x, y, 1); }
      }
      if (!M.plain) { // everything that stands there, from the back to the front: the paper under it is wiped clean, then its outline, then a few lines inside
        const L = P.art.sprites.map((s) => ({ s, base: s.base ?? s.y + s.h, c: s.c || (s.get && s.get(0)) })).filter((v) => v.c && v.c.width).sort((a, b) => a.base - b.base);
        for (const { s, base, c } of L) {
          const z = (M.big || []).find((v) => v[0] === s.w && v[1] === s.h), k = z ? z[2] : 1, cx = s.x + s.w / 2, x0 = (cx - s.w * k / 2 - X) * sc, y0 = (base - (base - s.y) * k - Y) * sc, dw = s.w * k * sc, dh = s.h * k * sc; if (x0 > W || y0 > H || x0 + dw < 0 || y0 + dh < 0) continue;
          const g = sheet(); g.drawImage(c, x0, y0, dw, dh); const D = g.getImageData(0, 0, W, H).data, on = (x, y) => x >= 0 && y >= 0 && x < W && y < H && D[(y * W + x) * 4 + 3] > 118, lum = (x, y) => D[(y * W + x) * 4] * .4 + D[(y * W + x) * 4 + 1] * .45 + D[(y * W + x) * 4 + 2] * .15; let area = 0; for (let y = max(0, floor(y0)); y < min(H, y0 + dh + 1); y++) for (let x = max(0, floor(x0)); x < min(W, x0 + dw + 1); x++) if (on(x, y)) area++; if (area < 16 && !z) continue;
          const cut = s.r ? (base - s.r * 2.1 - Y) * sc : -1e9; // of a trunk only the foot fits on a map: the lines simply end
          for (let y = max(0, floor(y0)); y < min(H, y0 + dh + 1); y++) for (let x = max(0, floor(x0)); x < min(W, x0 + dw + 1); x++) {
            if (!on(x, y) || y < cut) continue; const edge = !on(x + 1, y) || !on(x - 1, y) || !on(x, y + 1) || !on(x, y - 1), fade = s.r && y < cut + 5 && (y + x) % 2; let v = edge ? (fade ? 0 : 2) : 0;
            if (!edge) { if (s.r) v = (x - floor(x0)) % 5 === 2 && (y * 7 + x * 3) % 11 > 3 && y > cut + 3 ? 1 : 0; else if (abs(lum(x, y) - lum(x + 1, y)) > 34 || abs(lum(x, y) - lum(x, y + 1)) > 34) v = 1; } B[y * W + x] = v;
          }
        }
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) if (B[y * W + x] === 2) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if ((i || j) && B[(y + j) * W + x + i]) n++; if (!n) B[y * W + x] = 0; }
      }
      // two bits for every point, repeated points are counted
      let s = ''; const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; for (let i = 0; i < B.length;) { let n = 1; while (n < 21 && i + n < B.length && B[i + n] === B[i]) n++; s += A[B[i] * 21 + n - 1]; i += n; } R[name] = { x: round((q.X - X) * sc), y: round((q.Y - Y) * sc), s };
    } return R;
  }, WANT); await b.close();
  const f = path.join(__dirname, '../treasure-maps.js'), t = fs.readFileSync(f, 'utf8'), a = t.indexOf('  const DATA = {'), e = t.indexOf('\n  };\n', a); fs.writeFileSync(f, t.slice(0, a) + '  const DATA = {\n' + Object.entries(out).map(([k, v]) => `    ${k}: { x: ${v.x}, y: ${v.y}, s: '${v.s}' },`).join('\n') + t.slice(e)); console.log(Object.entries(out).map(([k, v]) => `${k} ${v.x},${v.y} ${v.s.length}`).join(' · '));
})();
