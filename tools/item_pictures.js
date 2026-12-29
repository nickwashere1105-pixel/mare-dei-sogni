// node tools/item_pictures.js <folder> — puts the smooth pictures of items into the menus.
// The folder holds PNGs with a transparent ground, named like the item (Enma.png). Each is cut to its edges, made square,
// sized to 256 and saved as art/items/<id>.png; the list in items.js is rewritten. Needs Node and Playwright with Chromium.
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const { start } = require('./test_ope.js');
const R = path.join(__dirname, '..'), OUT = path.join(R, 'art/items'), plain = (s) => s.toLowerCase().replace(/’/g, "'").replace(/[\\/:*?"<>|]/g, '');
(async () => {
  const from = process.argv[2]; if (!from) { console.log('node tools/item_pictures.js <folder>'); process.exit(1); }
  const T = await start(), names = await T.page.evaluate(() => Object.values(window.ITEMS.DB).map((d) => [d.name, d.id]));
  const ids = new Map(names.map(([n, id]) => [plain(n), id])); let missed = 0; fs.mkdirSync(OUT, { recursive: true });
  for (const f of fs.readdirSync(from).filter((q) => /\.png$/i.test(q)).sort()) {
    const id = ids.get(plain(f.slice(0, -4))); if (!id) { console.log('no item is called', f); missed++; continue; }
    const url = await T.page.evaluate(async (src) => {
      const im = new Image(); im.src = src; await im.decode();
      const a = document.createElement('canvas'), g = a.getContext('2d'); a.width = im.width; a.height = im.height; g.drawImage(im, 0, 0);
      const D = g.getImageData(0, 0, a.width, a.height).data; let x0 = a.width, y0 = a.height, x1 = 0, y1 = 0;
      for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) if (D[(y * a.width + x) * 4 + 3] > 8) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      const w = x1 - x0 + 1, h = y1 - y0 + 1, k = 244 / Math.max(w, h), c = document.createElement('canvas'), q = c.getContext('2d'); c.width = c.height = 256; q.imageSmoothingQuality = 'high';
      const bit = await createImageBitmap(a, x0, y0, w, h, { resizeWidth: Math.max(1, Math.round(w * k)), resizeHeight: Math.max(1, Math.round(h * k)), resizeQuality: 'high' });
      q.drawImage(bit, Math.round((256 - bit.width) / 2), Math.round((256 - bit.height) / 2)); return c.toDataURL('image/png');
    }, 'data:image/png;base64,' + fs.readFileSync(path.join(from, f)).toString('base64'));
    fs.writeFileSync(path.join(OUT, id + '.png'), Buffer.from(url.split(',')[1], 'base64')); console.log(f, '->', id);
  }
  await T.close();
  const list = fs.readdirSync(OUT).filter((q) => q.endsWith('.png')).sort().map((q) => `${JSON.stringify(q.slice(0, -4))}: '${crypto.createHash('sha1').update(fs.readFileSync(path.join(OUT, q))).digest('hex').slice(0, 8)}'`);
  const file = path.join(R, 'items.js'), src = fs.readFileSync(file, 'utf8').replace(/const PICTURES = \{[^\n]*\};/, () => `const PICTURES = { ${list.join(', ')} };`);
  fs.writeFileSync(file, src); console.log(list.length, 'pictures;', missed, 'files without an item. Now run node tools/stamp.js');
})().catch((e) => { console.error(e); process.exit(1); });
