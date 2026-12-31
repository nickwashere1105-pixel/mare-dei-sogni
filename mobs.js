// The fodder pirates and the Marines as drawn on the sheets Nick sent (art/mobs, cut by tools/make_mobs.py). One pixel of a sheet is one pixel of the world.
// A sprite spec that has `sheet` is drawn from here instead of being painted by PX: sheet = the name of a set of mobs-frames.js, or a list of them, one for each body (spec.n).
'use strict';
window.MOBS = (() => {
  const F = () => window.MOB_FRAMES, { floor, max, min, round, abs } = Math;
  let atlas = null; const pic = () => { if (!atlas) { atlas = new Image(); atlas.src = 'art/mobs/mobs.png'; } return atlas; };
  const nameOf = (s, n) => (Array.isArray(s.sheet) ? s.sheet[abs(n | 0) % s.sheet.length] : s.sheet);
  const tinted = typeof document === 'undefined' ? null : document.createElement('canvas');
  // which drawing: o as drawChar gets it. The attack clock of the game: 0-2.4 wind-up, 2.5-4.5 the blow, from 4.5 the way back (in steps of 110)
  function frame(set, o) {
    const at = (L, k) => L[max(0, min(L.length - 1, floor(k * L.length)))];
    if (o.down != null) return o.down < .18 ? set.hurt[0] : set.down[0];
    if (o.pose === 'attack') { const k = o.t / 110; return k < 2.45 ? at(set.wind, k / 2.45) : k < 4.5 ? at(set.act, (k - 2.45) / 2.05) : at(set.rec, (k - 4.5) / 4.4); }
    if (o.pose === 'walk') return at(set.walk, o.c != null ? o.c % 1 : (o.t / 600) % 1);
    if (o.pose === 'hurt') return set.hurt[0];
    if (o.pose === 'guard') return set.wind[0];
    return set.idle[floor(o.t / 220) % set.idle.length];
  }
  // sets cut from another sheet (the second quest's enemies): add(name, its rects, its movements, the sheet)
  const extra = {};
  const add = (name, rects, set, src) => { const img = new Image(); img.src = src; extra[name] = { rects, sets: { [name]: set }, img }; };
  // one figure with its feet at (x, y). left = which way it looks
  function one(g, name, x, y, o, fx, left) {
    const M = extra[name] || F(), set = M.sets[name]; if (!set) return;
    if (o.down != null && !set.down) { fx = { ...fx, rot: (left ? 1 : -1) * Math.PI / 2 * min(1, o.down / .18), alpha: max(0, 1 - max(0, o.down - .9) * 1.4) }; o = { ...o, down: null, pose: 'hurt' }; } // a sheet with no drawing of the fall
    const sheet = M.img || pic(), [sx, sy, w, h, ax] = M.rects[frame(set, o)]; let img = sheet; if (!img.complete || !img.width) return;
    let ux = sx, uy = sy;
    if (fx.tint && tinted) { tinted.width = w; tinted.height = h; const t = tinted.getContext('2d'); t.drawImage(img, sx, sy, w, h, 0, 0, w, h); t.globalCompositeOperation = 'source-atop'; t.fillStyle = fx.tint; t.fillRect(0, 0, w, h); img = tinted; ux = uy = 0; }
    g.save(); g.imageSmoothingEnabled = false; if (fx.alpha != null) g.globalAlpha = fx.alpha;
    g.translate(round(x / 2) * 2, round(y / 2) * 2 - round((fx.lift || 0) / 2) * 2); // on even places, like the world, so that nothing shivers or blurs
     if (fx.rot) { g.translate(0, -h / 2); g.rotate(fx.rot); g.translate(0, h / 2); }
    g.scale((left === !!set.left ? 1 : -1) * (1 + (fx.squash || 0)) * (fx.sx || 1), (1 - (fx.squash || 0)) * (fx.sy || 1));
    g.drawImage(img, ux, uy, w, h, -ax, -h + 1, w, h);
    if (window.CHUNK) CHUNK.sharp(g, sheet, sx, sy, w, h, -ax, -h + 1); // the game halves the finished picture into big pixels: these keep every one of theirs, like Kizaru
    g.restore();
  }
  // drawChar hands over here. o.dir: 1 right, 3 left; seen from the front or the back the figure keeps the side it last showed (fx.left says it, when the caller knows)
  function draw(g, spec, x, y, o, fx = {}) {
    const left = fx.left != null ? fx.left : o.dir === 3 ? true : o.dir === 1 ? false : o.dir === 0;
    one(g, nameOf(spec, spec.n), x, y, { pose: o.pose, t: o.t, c: o.m && o.m.c, down: fx.down }, fx, left);
  }
  // the face in the talk window: the figure standing, four times as big
  function portrait(spec, done) {
    const c = document.createElement('canvas'), name = nameOf(spec, spec.n), M = extra[name] || F(), set = M.sets[name], [sx, sy, w, h] = M.rects[set.idle[0]], img = M.img || pic(); c.width = w * 4; c.height = h * 4;
    const paint = () => { const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(img, sx, sy, w, h, 0, 0, w * 4, h * 4); if (done) done(c); };
    if (img.complete && img.width) paint(); else img.addEventListener('load', paint, { once: true });
    return c;
  }
  return { draw, one, add, portrait, load: pic, nameOf };
})();
