// node tools/make_ya_letters.js <folder of @fontsource/noto-sans-jp> — paints fx/ya-armageddon.png, the name of Arrow Armageddon (アローアルマゲドン) as it slams on the screen.
// Letters from Noto Sans JP Black (SIL Open Font Licence). One cell of 132 x 150 art pixels for each sign, in one row.
'use strict';
const fs = require('fs'), path = require('path');
const { chromium } = require('playwright');
const dir = process.argv[2], text = [...'アローアルマゲドン'];
(async () => {
  const css = fs.readFileSync(path.join(dir, '900.css'), 'utf8').replace(/url\(\.\/files\/([^)]+\.woff2)\)[^;]*;/g, (_, f) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(dir, 'files', f)).toString('base64')}) format('woff2');`);
  const browser = await chromium.launch(), page = await browser.newPage();
  await page.setContent(`<style>${css}</style>`);
  const png = await page.evaluate(async (text) => {
    await document.fonts.load('900 100px "Noto Sans JP"', text.join(''));
    const CW = 132, CH = 150, out = document.createElement('canvas'); out.width = CW * text.length; out.height = CH; const O = out.getContext('2d');
    const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
    text.forEach((ch, n) => {
      const c = document.createElement('canvas'); c.width = CW; c.height = CH; const g = c.getContext('2d', { willReadFrequently: true });
      g.font = '900 96px "Noto Sans JP"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.setTransform(1, 0, -.2, 1, CW / 2 + 6, CH / 2); g.fillText(ch, 0, 0);
      const a = g.getImageData(0, 0, CW, CH).data, on = (x, y) => x >= 0 && y >= 0 && x < CW && y < CH && a[(y * CW + x) * 4 + 3] > 120;
      const near = (x, y, r) => { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r + 1 && on(x + i, y + j)) return true; return false; };
      const face = new Uint8Array(CW * CH); for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) face[y * CW + x] = near(x, y, 6) ? 1 : 0;
      // a hole in the sign itself (the two dots and the loops) stays a hole
      const out_ = new Uint8Array(CW * CH), todo = [0]; while (todo.length) { const i = todo.pop(), x = i % CW, y = (i - x) / CW; if (out_[i] || on(x, y)) continue; out_[i] = 1; if (x) todo.push(i - 1); if (x < CW - 1) todo.push(i + 1); if (y) todo.push(i - CW); if (y < CH - 1) todo.push(i + CW); }
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) if (!on(x, y) && !out_[y * CW + x] && !near(x, y, 1)) face[y * CW + x] = 0;
      const at = (x, y) => x >= 0 && y >= 0 && x < CW && y < CH && face[y * CW + x];
      // the forks of light that run across the letter
      const crack = new Set(); for (let k = 0; k < 3; k++) { let x = rnd(n * 7 + k) * CW, y = 20 + rnd(n * 9 + k) * 30; for (let i = 0; i < 26; i++) { const nx = x + (rnd(n * 31 + k * 7 + i) - .5) * 16, ny = y + 3 + rnd(i * 3 + k) * 5; for (let t = 0; t <= 8; t++) crack.add(Math.round(x + (nx - x) * t / 8) + Math.round(y + (ny - y) * t / 8) * CW); x = nx; y = ny; } }
      const img = g.createImageData(CW, CH), d = img.data, set = (x, y, hex) => { const i = (y * CW + x) * 4, v = parseInt(hex.slice(1), 16); d[i] = v >> 16; d[i + 1] = (v >> 8) & 255; d[i + 2] = v & 255; d[i + 3] = 255; };
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
        if (at(x, y)) {
          const edge = (r) => !at(x - r, y) || !at(x + r, y) || !at(x, y - r) || !at(x, y + r);
          if (edge(2)) set(x, y, '#0b0d18'); else if (edge(4)) set(x, y, '#ffffff'); else if (edge(5)) set(x, y, '#8f9ac8');
          else { const v = (y - 30) / 90 + ((x + y * 2) % 4 < 2 ? .03 : -.03); set(x, y, crack.has(y * CW + x) ? '#ffffff' : v < .2 ? '#ffffff' : v < .36 ? '#eef1fb' : v < .52 ? '#c2cae8' : v < .7 ? '#8f9ac8' : v < .86 ? '#46527e' : '#262c48'); }
          continue;
        }
        let deep = 0; for (let k = 1; k <= 10; k++) if (at(x - k, y - k)) { deep = k; break; }
        if (deep) set(x, y, deep > 8 ? '#0b0d18' : deep % 4 < 2 ? '#262c48' : '#46527e');
        else if (at(x - 11, y - 11) || at(x - 12, y - 12) || at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1)) set(x, y, '#0b0d18');
      }
      g.setTransform(1, 0, 0, 1, 0, 0); g.putImageData(img, 0, 0); O.drawImage(c, n * CW, 0);
    });
    return out.toDataURL();
  }, text);
  fs.writeFileSync(path.join(__dirname, '..', 'fx', 'ya-armageddon.png'), Buffer.from(png.split(',')[1], 'base64'));
  await browser.close();
})();
