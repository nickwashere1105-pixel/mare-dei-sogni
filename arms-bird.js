// Mare dei Sogni: the bird of Usopp's Firebird Star. It is nothing but fire: a stylized phoenix drawn as heat (bright = hot),
// and the flames are then pulled off it, backwards and upwards, through rolling noise. One cell = one big pixel of the world (2 units).
'use strict';
const PLUMES = (() => {
  const { sin, cos, PI, min, max, round, floor, ceil, hypot } = Math, TAU = PI * 2;
  const rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); };
  const NT = Float32Array.from({ length: 4096 }, (_, i) => rnd(i * 1.37 + 5.1));
  const vn = (x, y) => { const X = floor(x), Y = floor(y), fx = x - X, fy = y - Y, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), a = NT[(Y & 63) * 64 + (X & 63)], b = NT[(Y & 63) * 64 + (X + 1 & 63)], c = NT[(Y + 1 & 63) * 64 + (X & 63)], d = NT[(Y + 1 & 63) * 64 + (X + 1 & 63)]; return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const C32 = (h) => (255 << 24 | parseInt(h.slice(5, 7), 16) << 16 | parseInt(h.slice(3, 5), 16) << 8 | parseInt(h.slice(1, 3), 16)) >>> 0;
  const RAMP = ['#4a0c06', '#7e1606', '#b02408', '#da3c0a', '#f55c0e', '#ff8214', '#ffa620', '#ffc636', '#ffe05c', '#fff098', '#fffacc', '#fffef4'].map(C32), BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const mask = document.createElement('canvas'), out = document.createElement('canvas');

  // fire over whatever the painter draws. box = [x0, y0, x1, y1] in the world; the painter draws in the world's own measures, in greys (the lighter, the hotter)
  // flow = which way the flames are pulled (a unit way), reach = how long the longest tongues are, in big pixels
  // keep = [x, y, rx, ry, wayx, wayy] in the world: somebody the fire leaves to be seen
  function fire(g, cam, box, t, flow, reach, paint, keep) {
    const x0 = floor(max(box[0], cam[0] - 8) / 2), y0 = floor(max(box[1], cam[1] - 8) / 2), x1 = ceil(min(box[2], cam[0] + 648) / 2), y1 = ceil(min(box[3], cam[1] + 368) / 2), w = x1 - x0, h = y1 - y0; if (w < 4 || h < 4) return;
    if (mask.width < w || mask.height < h) { mask.width = out.width = max(mask.width, w); mask.height = out.height = max(mask.height, h); }
    const m = mask.getContext('2d', { willReadFrequently: true }); m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, mask.width, mask.height); m.setTransform(.5, 0, 0, .5, -x0, -y0); paint(m);
    const d = m.getImageData(0, 0, w, h).data, src = new Float32Array(w * h); let lx = w, ly = h, hx = 0, hy = 0; for (let j = 0, i = 0; j < h; j++) for (let x = 0; x < w; x++, i++) if (d[i * 4 + 3]) { src[i] = d[i * 4] * d[i * 4 + 3] / 65025; if (x < lx) lx = x; if (x > hx) hx = x; if (j < ly) ly = j; if (j > hy) hy = j; }
    const o = out.getContext('2d'), im = o.createImageData(w, h), px = new Uint32Array(im.data.buffer), [fx, fy] = flow, step = 3, n = max(1, round(reach / step)), drift = t * 62;
    // flames only ever lie near what was painted: look nowhere else
    const far0 = reach + 30, ax0 = max(0, lx + floor(min(0, fx * far0)) - 8), ax1 = min(w, hx + ceil(max(0, fx * far0)) + 8), ay0 = max(0, ly + floor(min(0, fy * far0)) - 8), ay1 = min(h, hy + ceil(max(0, fy * far0)) + 8);
    for (let j = ay0; j < ay1; j++) for (let i = ax0; i < ax1; i++) {
      const X = x0 + i, Y = y0 + j, ax = X - fx * drift, ay = Y - fy * drift;
      // two slow rolls bend the flames, a quick one tears their edges
      const r1 = vn(ax * .055, ay * .055) - .5, r2 = vn(ax * .055 + 31, ay * .055 + 17) - .5, fine = vn(ax * .19 + 7, ay * .19 + 3) - .5;
      let heat = 0, far = 0;
      // (and, with a way given in keep[4], keep[5], nothing at all behind them, so no scrap of flame is cut off on their far side)
      if (keep && (hypot((X * 2 - keep[0]) / keep[2], (Y * 2 - keep[1]) / keep[3]) < 1 + fine * .7 || (X * 2 - keep[0]) * keep[4] + (Y * 2 - keep[1]) * keep[5] < fine * 14)) continue;
      for (let k = 0; k <= n; k++) {
        const s = k * step, q = s / (reach + step), bend = 1.5 + s * .55;
        const u = round(i - fx * s + r1 * bend + fine * 3), v = round(j - fy * s + r2 * bend + fine * 3); if (u < 0 || v < 0 || u >= w || v >= h) continue;
        const a = src[v * w + u] * (k ? (1 - q) * (1 - q * .35) * .8 : 1); if (a > heat) { heat = a; far = q; }
      }
      if (heat <= 0) continue;
      heat += fine * (.16 + .36 * far) + r1 * .3 * far;
      heat += (BAY[((Y & 3) * 4) + (X & 3)] / 16 - .47) * .055;
      if (heat < .13) continue;
      px[j * w + i] = RAMP[min(11, floor((heat - .13) / .87 * 11.99))];
    }
    o.clearRect(0, 0, out.width, out.height); o.putImageData(im, 0, 0);
    const was = g.imageSmoothingEnabled; g.imageSmoothingEnabled = false; g.drawImage(out, 0, 0, w, h, x0 * 2, y0 * 2, w * 2, h * 2); g.imageSmoothingEnabled = was;
  }

  const grey = (v) => { const c = round(max(0, min(1, v)) * 255); return `rgb(${c},${c},${c})`; };
  // put a painter into the bird's own frame: nose to +x, size 1 = about 200 big pixels from tail to beak
  function frame(m, x, y, a, size) { m.translate(x, y); m.rotate(a); m.scale(size * 2, size * 2 * (cos(a) < -.01 ? -1 : 1)); }
  const path = (m, list) => { m.beginPath(); m.moveTo(list[0], list[1]); for (let i = 2; i + 3 < list.length; i += 4) m.quadraticCurveTo(list[i], list[i + 1], list[i + 2], list[i + 3]); m.closePath(); };
  const blade = (m, list, v) => { path(m, list); m.fillStyle = grey(v); m.fill(); };
  const line = (m, list, wid, v) => { m.beginPath(); m.moveTo(list[0], list[1]); for (let i = 2; i + 3 < list.length; i += 4) m.quadraticCurveTo(list[i], list[i + 1], list[i + 2], list[i + 3]); m.lineWidth = wid; m.lineCap = 'round'; m.strokeStyle = grey(v); m.stroke(); };
  // one great sickle of a wing: the leading edge sweeps up and back to a point, the back of it is a row of long curved blades
  function wing(m, flap, dim) {
    m.save(); m.translate(6, -4); m.scale(1, flap);
    // long curved blades with clear air between their points, the longest at the tip
    const tips = [[-86, -124], [-98, -98], [-100, -72], [-90, -48], [-70, -28]], roots = [[-18, -86], [-6, -68], [0, -50], [0, -34], [-4, -20]];
    for (let i = 0; i < 5; i++) { const [tx, ty] = tips[i], [rx, ry] = roots[i]; blade(m, [rx + 8, ry - 9, (rx + tx) / 2, ry - 16, tx, ty, (rx + tx) / 2 + 2, ry - 3, rx - 2, ry + 7], .6 - dim); line(m, [rx + 6, ry - 3, (rx + tx) / 2 + 2, (ry + ty) / 2 - 8, tx + 10, ty + 3], 2.4, .9 - dim); }
    blade(m, [14, 0, 36, -58, -46, -126, -4, -84, -2, -48, 2, -26, -10, -2], .56 - dim);
    line(m, [14, -2, 33, -58, -42, -122], 6, 1 - dim);
    m.restore();
  }
  // the whole phoenix, as heat
  function bird(m, x, y, a, size, flap, t) {
    m.save(); frame(m, x, y, a, size);
    // far wing, a little forward and cooler
    m.save(); m.translate(42, -2); m.scale(.7, .8); m.rotate(.12); wing(m, flap, .2); m.restore();
    // tail: three long ribbons in S curves, each ending in a curl
    for (const [n, [dy, bend, len, wid]] of [[-30, -24, 118, 9], [30, 24, 112, 9], [2, -14, 158, 12]].entries()) {
      const s = sin(t * 7 + n * 2.1) * 7, ex = -20 - len, ey = 4 + dy + s;
      blade(m, [-12, -6, -20 - len * .3, -8 + bend, -20 - len * .55, 2 + dy * .55, -20 - len * .8, 6 + dy - bend * .5, ex, ey, -20 - len * .72, 8 + dy - bend * .4 + wid, -20 - len * .48, 6 + dy * .5 + wid, -20 - len * .25, 6 + bend * .5 + wid, -12, 10], .5);
      line(m, [-14, 2, -20 - len * .32, 2 + bend * .75, -20 - len * .55, 5 + dy * .52, -20 - len * .78, 8 + dy - bend * .4, ex + 10, ey], 3, .93);
      line(m, [ex + 2, ey, ex - 16, ey + (dy < 0 ? -2 : 2), ex - 14, ey + (dy < 0 ? -15 : 13)], 4, .7);
    }
    // body and the S of the neck
    blade(m, [-26, 3, -4, -18, 20, -9, 34, -8, 38, -22, 44, -36, 56, -31, 62, -24, 52, -20, 48, -16, 46, -6, 40, 10, 16, 13, -4, 17, -26, 3], .7);
    line(m, [-14, 3, 8, -1, 24, 0, 38, -4, 42, -18, 46, -28, 53, -27], 6, .98);
    // head: hooked beak
    m.save(); m.translate(50, -28); m.scale(1.35, 1.35); m.translate(-50, 28);
    blade(m, [50, -33, 66, -36, 78, -17, 72, -19, 70, -14, 68, -24, 56, -21, 52, -26, 50, -33], 1);
    // crest: three flames combed back
    for (const [n, [ex, ey, b]] of [[2, -58, -12], [-10, -40, -6], [6, -70, -8]].entries()) { const s = sin(t * 9 + n * 1.7) * 4; blade(m, [52, -33, 34, -46 + b, ex, ey + s, 30, -38 + b, 44, -27], .74 - n * .03); }
    m.restore();
    // talons tucked under
    for (const k of [0, 9]) line(m, [6 + k, 12, 2 + k, 24, -10 + k, 24], 3.6, .78);
    line(m, [-10, 24, -16, 24, -17, 31], 2.4, .7); line(m, [-1, 24, -7, 25, -7, 32], 2.4, .7);
    // the near wing over all of it, with a dark seam so it stands off the body
    m.save(); m.translate(-2, 2); line(m, [16, -4, 24, -30, 12, -52], 3, .3); wing(m, flap, 0); m.restore();
    m.restore();
  }
  // its eye, painted over the flames so that the head reads
  function eye(g, x, y, a, size) {
    const k = size * 2, f = cos(a) < -.01 ? -1 : 1, to = (u, v) => [round((x + (u * cos(a) - v * f * sin(a)) * k) / 2) * 2, round((y + (u * sin(a) + v * f * cos(a)) * k) / 2) * 2];
    // a slanted slit under a brow, one white spark in it
    const at = (u, v, col) => { const [px, py] = to(50 + (u - 50) * 1.35, -28 + (v + 28) * 1.35); g.fillStyle = col; g.fillRect(px, py, 2, 2); };
    for (let u = 53; u <= 63; u += .7) { at(u, -31.6 + (u - 53) * .34, '#3a0802'); if (u > 55 && u < 61) at(u, -29.6 + (u - 53) * .22, '#3a0802'); }
    at(58, -29.6, '#ffffff');
  }
  return { fire, bird, eye, grey, line, blade };
})();
