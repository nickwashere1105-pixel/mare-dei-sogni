// Mare dei Sogni — pixel-art character renderer and icons.
// Characters are drawn procedurally on a 48x64 grid, outlined, then scaled up with no smoothing.
'use strict';
window.PX = (() => {
  const W = 48, H = 64, MX = 30, MT = 22, MB = 12, W2 = W + MX * 2, H2 = MT + H + MB; // the body stands on 48x64; the paper around it is wider, so that a long blade at the end of a stretched arm is not cut
  const shade = (hex, a) => {
    let n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const f = a < 0 ? 0 : 255, t = Math.abs(a);
    r = Math.round(r + (f - r) * t); g = Math.round(g + (f - g) * t); b = Math.round(b + (f - b) * t);
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  };
  const blend = (a, b, k) => { const p = parseInt(a.slice(1), 16), q = parseInt(b.slice(1), 16), m = (s) => Math.round(((p >> s) & 255) + (((q >> s) & 255) - ((p >> s) & 255)) * k); return '#' + ((1 << 24) | (m(16) << 16) | (m(8) << 8) | m(0)).toString(16).slice(1); };
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  // ---------- a sheet of pixels in memory ----------
  // A character is hundreds of tiny rectangles, painted again every time it moves. They are painted here, in plain memory, and a canvas receives only the finished picture:
  // the pixels are the same a canvas would give, for a small part of the time. A colour is one number: alpha, blue, green, red, already multiplied by alpha (as canvases keep it).
  const inks = new Map(), judge = mk(1, 1).getContext('2d');
  function ink(c) {
    let v = inks.get(c); if (v !== undefined) return v; if (inks.size > 6000) inks.clear();
    const read = (from) => { judge.fillStyle = from; judge.fillStyle = c; return judge.fillStyle; }, q = read('#010203'); v = null; // null = not a colour: the one before stays
    if (q === read('#040506')) { const m = q[0] === '#' ? [1, 3, 5].map((i) => parseInt(q.slice(i, i + 2), 16)) : q.match(/[\d.]+/g).map(Number), A = q[0] === '#' ? 255 : Math.round((m[3] ?? 1) * 255), k = (n) => { const t = n * A + 128; return (t + (t >> 8)) >> 8; }; v = A << 24 | k(m[2]) << 16 | k(m[1]) << 8 | k(m[0]); }
    inks.set(c, v); return v;
  }
  class Sheet {
    constructor(w = W, h = H, ox = 0, oy = 0) { this.w = w; this.h = h; this.ox = ox; this.oy = oy; this.px = new Int32Array(w * h); this.ink = -16777216; this.wipe(); } // ox, oy = where the corner of the 48x64 lies on it
    wipe() { this.px.fill(0); this.x0 = this.w; this.y0 = this.h; this.x1 = this.y1 = 0; } // x0…y1 = the part that has been painted
    set fillStyle(c) { const v = ink(c); if (v !== null) this.ink = v; }
    clearRect(x, y, w, h) { x += this.ox; y += this.oy; const W = this.w, X = Math.min(W, x + w), Y = Math.min(this.h, y + h), px = this.px; if (x < 0) x = 0; for (y = Math.max(0, y); y < Y; y++) for (let i = y * W + x, e = y * W + X; i < e; i++) px[i] = 0; }
    fillRect(x, y, w, h) {
      if (h % 1) { const e = (Math.floor(Math.fround(y + Math.fround(h)) * 65536) + 128) >> 8, f = e >> 8; if (f > y) { this.fillRect(x, y, w, f - y); this.veil(x, f, w, e & 255); } else this.veil(x, y, w, (e & 255) - 1); return; } // only flames end in the middle of a pixel
      const W = this.w, H = this.h; x += this.ox; y += this.oy; let X = x + w, Y = y + h; if (x < 0) x = 0; if (y < 0) y = 0; if (X > W) X = W; if (Y > H) Y = H; if (!(X > x && Y > y)) return;
      if (x < this.x0) this.x0 = x; if (y < this.y0) this.y0 = y; if (X > this.x1) this.x1 = X; if (Y > this.y1) this.y1 = Y;
      const px = this.px, c = this.ink; if (c >>> 24 < 255) { for (; y < Y; y++) for (let i = y * W + x, e = y * W + X; i < e; i++) px[i] = lay(c, px[i]); return; }
      for (; y < Y; y++) for (let i = y * W + x, e = y * W + X; i < e; i++) px[i] = c;
    }
    // one row of a picture 48 pixels wide (its first pixel is src[o]) on the rows y … y + n - 1. d = where the picture begins, counted from x; f = -1: seen in a mirror; s = size of a pixel
    line(src, o, x, d, f, s, y, n) {
      y += this.oy; let a = y < 0 ? 0 : y, b = Math.min(this.h, y + n); const N = Math.ceil(W * s - .5), W2 = this.w, px = this.px; x += this.ox; let lo = W2, hi = -1; if (a >= b) return;
      for (let i = 0; i < N; i++) { const v = src[o + (s === 1 ? i : Math.floor((i + .5) / s))]; if (!v) continue; const X = f > 0 ? x + d + i : x - d - 1 - i; if (X < 0 || X >= W2) continue; if (X < lo) lo = X; if (X > hi) hi = X; if (v >>> 24 === 255) for (let j = a; j < b; j++) px[j * W2 + X] = v; else { const c = soak(v); for (let j = a; j < b; j++) px[j * W2 + X] = lay(c, px[j * W2 + X]); } }
      if (hi < 0) return; if (lo < this.x0) this.x0 = lo; if (hi >= this.x1) this.x1 = hi + 1; if (a < this.y0) this.y0 = a; if (b > this.y1) this.y1 = b;
    }
    // light and shadow: only where something has already been painted
    over(x, y, w, h) { x += this.ox; y += this.oy; const W2 = this.w, px = this.px, c = this.ink, A = 255 - (c >>> 24), X = Math.min(W2, x + w), Y = Math.min(this.h, y + h); if (x < 0) x = 0; for (y = Math.max(0, y); y < Y; y++) for (let i = y * W2 + x, e = y * W2 + X; i < e; i++) { const d = px[i], a = d >>> 24; if (a) px[i] = a << 24 | ((c >>> 16 & 255) * a + (d >>> 16 & 255) * A + 255 >> 8) << 16 | ((c >>> 8 & 255) * a + (d >>> 8 & 255) * A + 255 >> 8) << 8 | (c & 255) * a + (d & 255) * A + 255 >> 8; } }
    veil(x, y, w, k) { const c = this.ink, m = (s) => (((c >>> s & 255) * (k + 1)) >> 8) << s; if (k <= 0) return; this.ink = m(24) | m(16) | m(8) | m(0); this.fillRect(x, y, w, 1); this.ink = c; } // a row covered only in part
  }
  const lay = (c, d) => { const k = 256 - (c >>> 24); return (c + (((d >>> 24) * k >> 8) << 24 | ((d >>> 16 & 255) * k >> 8) << 16 | ((d >>> 8 & 255) * k >> 8) << 8 | (d & 255) * k >> 8)) | 0; };
  const soak = (v) => { const A = v >>> 24, k = (n) => { const t = n * A + 128; return (t + (t >> 8)) >> 8; }; return (A << 24 | k(v >>> 16 & 255) << 16 | k(v >>> 8 & 255) << 8 | k(v & 255)) | 0; }; // a colour multiplied by its alpha
  // from a sheet to the pixels of a picture (there the colours are not multiplied by alpha). line = with the dark line around everything, flip = seen in a mirror
  const OUT = 0xff0d1116 | 0, plain = (v) => { const a = v >>> 24, u = (s) => Math.min(255, Math.round((v >>> s & 255) * 255 / a)); return a << 24 | u(16) << 16 | u(8) << 8 | u(0); };
  function develop(q, out, line, flip, clean) { // clean = the paper is already empty
    const px = q.px, W = q.w, H = q.h, X0 = Math.max(0, q.x0 - 1), X1 = Math.min(W, q.x1 + 1), Y1 = Math.min(H, q.y1 + 1); if (!clean) out.fill(0);
    for (let y = Math.max(0, q.y0 - 1); y < Y1; y++) for (let x = X0, i = y * W + X0; x < X1; x++, i++) { let v = px[i]; if (v) { if (v >>> 24 < 255) v = plain(v); } else if (line && ((x > 0 && px[i - 1]) || (x < W - 1 && px[i + 1]) || (y > 0 && px[i - W]) || (y < H - 1 && px[i + W]))) v = OUT; else continue; out[flip ? i + W - 1 - 2 * x : i] = v; }
  }
  // ---------- an easel ----------
  // The forms of Neko, Gura and Seiryu paint a whole body in memory, on a sheet much bigger than the body (px). Only the part with something on it goes on a canvas, with two empty pixels around it (for pictures that are stretched or turned),
  // on the smallest paper that holds it: the browser copies the whole canvas every time it is used.
  class Easel {
    constructor(w, h) { this.w = w; this.h = h; this.im = new ImageData(w, h); this.px = new Uint32Array(this.im.data.buffer); this.papers = [[68, 88], [128, 108], [w, h]].map(([a, b]) => ({ a: Math.min(a, w), b: Math.min(b, h), g: null })); this.c = null; this.x = this.y = this.a = this.b = 0; }
    // tint = a colour over everything
    hang(tint, sheet) {
      const { w, h, px } = this; let x0 = w, x1 = 0, y0 = h, y1 = 0; if (sheet) { x0 = sheet.x0; x1 = sheet.x1; y0 = sheet.y0; y1 = sheet.y1; } else for (let y = 0; y < h; y++) { const r = y * w; let l = 0; while (l < w && !px[r + l]) l++; if (l === w) continue; let e = w; while (!px[r + e - 1]) e--; if (y < y0) y0 = y; y1 = y + 1; if (l < x0) x0 = l; if (e > x1) x1 = e; }
      if (x1 <= x0 || y1 <= y0) { this.a = 0; return this; } x0 = Math.max(0, x0 - 2); y0 = Math.max(0, y0 - 2); x1 = Math.min(w, x1 + 2); y1 = Math.min(h, y1 + 2); const a = x1 - x0, b = y1 - y0, p = this.papers.find((q) => q.a >= a && q.b >= b), g = p.g || (p.g = paper(p.a, p.b));
      if (sheet) { px.fill(0); for (let y = y0; y < y1; y++) for (let i = y * w + x0, e = y * w + x1; i < e; i++) { const v = sheet.px[i]; px[i] = !v || v >>> 24 === 255 ? v : plain(v); } }
      g.putImageData(this.im, -x0, -y0, x0, y0, a, b); if (tint) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, a, b); g.globalCompositeOperation = 'source-over'; } this.c = g.canvas; this.x = x0; this.y = y0; this.a = a; this.b = b; return this;
    }
    // x, y = where the corner of the whole sheet lies, s = size of a pixel
    show(ctx, x, y, s = 1) { if (this.a) ctx.drawImage(this.c, 0, 0, this.a, this.b, x + this.x * s, y + this.y * s, this.a * s, this.b * s); }
    copy(g) { g.clearRect(0, 0, this.w, this.h); this.show(g, 0, 0); } // for the echoes: the whole sheet as it is now
  }
  // ---------- a shelf ----------
  // Keeps what has been painted. When it is full, what nobody has asked for in a long time goes away and the rest stays: emptying it all at once made everything be painted again in the same second.
  class Shelf {
    constructor(n) { this.n = n; this.near = new Map(); this.far = new Map(); }
    get(k) { let v = this.near.get(k); if (v !== undefined) return v; v = this.far.get(k); if (v !== undefined) this.set(k, v); return v; }
    set(k, v) { if (this.near.size >= this.n) { this.far = this.near; this.near = new Map(); } this.near.set(k, v); }
    get size() { return this.near.size + this.far.size; }
  }
  // ---------- a pen ----------
  // The bodies of Gear 4 and Gear 5 are hundreds of round stamps and little rectangles on one canvas. A pen is used like that canvas, but it collects stamps and rectangles in memory
  // and hands them over together, just before something else (a picture, a cut, a colour over everything) goes on top. Whatever it cannot do exactly the same way, it leaves to the canvas.
  const SLIDES = new Map(), whole = (v) => (v | 0) === v;
  function slide(w, h) { const k = w * 4096 + h; let q = SLIDES.get(k); if (q) return q; if (SLIDES.size > 60) SLIDES.clear(); const c = mk(w, h), im = new ImageData(w, h); q = { c, g: c.getContext('2d', { willReadFrequently: true }), im, px: new Int32Array(im.data.buffer) }; SLIDES.set(k, q); return q; }
  class Pen {
    constructor(ctx) { this.ctx = ctx; this.W = ctx.canvas.width; this.H = ctx.canvas.height; this.px = new Int32Array(this.W * this.H); this.past = []; this.col = '#000000'; this.ink = -16777216; this.tx = this.ty = 0; this.sx = this.sy = 1; this.still = this.solid = true; this.cut = false; this.none(); }
    none() { this.x0 = this.W; this.y0 = this.H; this.x1 = this.y1 = 0; }
    // still = the canvas is only moved by whole pixels (or mirrored): then a stamp in memory is the same as a stamp there. solid = nothing is see-through
    at(a, b, c, d, e, f) { this.sx = a; this.sy = d; this.tx = e; this.ty = f; this.still = !b && !c && (a === 1 || a === -1) && (d === 1 || d === -1) && whole(e) && whole(f); }
    begin() { const m = this.ctx.getTransform(); this.at(m.a, m.b, m.c, m.d, m.e, m.f); this.solid = this.ctx.globalAlpha === 1 && this.ctx.globalCompositeOperation === 'source-over'; return this; }
    get fillStyle() { return this.col; }
    set fillStyle(c) { const v = ink(c); if (v !== null) { this.col = c; this.ink = v; } }
    get globalAlpha() { return this.ctx.globalAlpha; }
    set globalAlpha(v) { this.ctx.globalAlpha = v; this.solid = this.ctx.globalAlpha === 1 && this.ctx.globalCompositeOperation === 'source-over'; }
    get globalCompositeOperation() { return this.ctx.globalCompositeOperation; }
    set globalCompositeOperation(v) { this.ctx.globalCompositeOperation = v; this.solid = this.ctx.globalAlpha === 1 && v === 'source-over'; }
    set imageSmoothingEnabled(v) { this.ctx.imageSmoothingEnabled = v; }
    save() { this.past.push([this.sx, this.sy, this.tx, this.ty, this.still, this.solid, this.col, this.ink, this.cut]); this.cut = false; this.ctx.save(); }
    restore() { if (this.cut) this.flush(); const q = this.past.pop(); if (q) [this.sx, this.sy, this.tx, this.ty, this.still, this.solid, this.col, this.ink, this.cut] = q; this.ctx.restore(); }
    setTransform(a, b, c, d, e, f) { this.at(a, b, c, d, e, f); this.ctx.setTransform(a, b, c, d, e, f); }
    translate(x, y) { this.tx += this.sx * x; this.ty += this.sy * y; if (this.still) this.still = whole(this.tx) && whole(this.ty); this.ctx.translate(x, y); }
    scale(x, y) { if ((x !== 1 && x !== -1) || (y !== 1 && y !== -1)) this.still = false; this.sx *= x; this.sy *= y; this.ctx.scale(x, y); }
    rotate(a) { if (a) this.still = false; this.ctx.rotate(a); }
    clip(...a) { this.flush(); this.cut = true; this.ctx.clip(...a); }
    fillRect(x, y, w, h) {
      if (!this.still || !this.solid || this.ink >>> 24 !== 255 || !whole(x) || !whole(y) || !whole(w) || !whole(h) || w < 0 || h < 0) { this.flush(); this.ctx.fillStyle = this.col; this.ctx.fillRect(x, y, w, h); return; }
      let X = this.sx > 0 ? this.tx + x : this.tx - x - w, Y = this.sy > 0 ? this.ty + y : this.ty - y - h, X1 = X + w, Y1 = Y + h; if (X < 0) X = 0; if (Y < 0) Y = 0; if (X1 > this.W) X1 = this.W; if (Y1 > this.H) Y1 = this.H; if (X >= X1 || Y >= Y1) return;
      if (X < this.x0) this.x0 = X; if (Y < this.y0) this.y0 = Y; if (X1 > this.x1) this.x1 = X1; if (Y1 > this.y1) this.y1 = Y1; const px = this.px, c = this.ink, W = this.W; for (; Y < Y1; Y++) for (let i = Y * W + X, e = Y * W + X1; i < e; i++) px[i] = c;
    }
    // a round stamp: q = { n: size, a: where each row begins }, the same on the left and on the right. false = it cannot be done here, use a picture
    stamp(q, c, x, y) {
      const v = ink(c), n = q.n, a = q.a; if (!this.still || !this.solid || v === null || v >>> 24 !== 255) return false; const W = this.W, H = this.H, px = this.px, X = this.sx > 0 ? this.tx + x : this.tx - x - n, Y = this.sy > 0 ? this.ty + y : this.ty - y - n; if (X >= W || Y >= H || X + n <= 0 || Y + n <= 0) return true;
      if (X < this.x0) this.x0 = X < 0 ? 0 : X; if (Y < this.y0) this.y0 = Y < 0 ? 0 : Y; if (X + n > this.x1) this.x1 = X + n > W ? W : X + n; if (Y + n > this.y1) this.y1 = Y + n > H ? H : Y + n;
      for (let r = Y < 0 ? -Y : 0, R = Math.min(n, H - Y); r < R; r++) { const o = (Y + r) * W; let i = X + a[r], e = X + n - a[r]; if (i < 0) i = 0; if (e > W) e = W; for (i += o, e += o; i < e; i++) px[i] = v; } return true;
    }
    flush() {
      const { x0, y0, x1, y1, W, px, ctx } = this, w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return; this.none(); const w2 = (w + 31) & ~31, q = slide(w2, (h + 31) & ~31); q.px.fill(0);
      for (let y = 0; y < h; y++) { const o = (y0 + y) * W; q.px.set(px.subarray(o + x0, o + x1), y * w2); px.fill(0, o + x0, o + x1); } q.g.putImageData(q.im, 0, 0);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.drawImage(q.c, x0, y0); ctx.restore();
    }
  }
  for (const m of ['beginPath', 'closePath', 'moveTo', 'lineTo', 'arc', 'ellipse', 'rect', 'quadraticCurveTo', 'bezierCurveTo']) Pen.prototype[m] = function (...a) { this.ctx[m](...a); };
  for (const m of ['fill', 'stroke', 'drawImage', 'clearRect', 'fillText']) Pen.prototype[m] = function (...a) { this.flush(); if (m[0] === 'f') this.ctx.fillStyle = this.col; this.ctx[m](...a); };
  for (const m of ['strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign']) Object.defineProperty(Pen.prototype, m, { get() { return this.ctx[m]; }, set(v) { this.ctx[m] = v; } });
  const pens = new WeakMap(), pen = (ctx, fresh) => { if (ctx instanceof Pen) return ctx; let q = fresh ? null : pens.get(ctx); if (!q || q.W !== ctx.canvas.width || q.H !== ctx.canvas.height) pens.set(ctx, q = new Pen(ctx)); return q.begin(); };
  const film = new ImageData(W2, H2), film32 = new Int32Array(film.data.buffer);
  // the finished picture goes on a canvas: a small one for almost everybody, a big one for giants of the pose (long blades, high hats). The browser copies the whole canvas every time it is used, so its size counts
  const FITS = [52, 68], paper = (w, h) => mk(w, h).getContext('2d', { willReadFrequently: true }), small = [paper(...FITS), paper(...FITS)], large = [paper(W2 + 4, H2 + 4), paper(W2 + 4, H2 + 4)];
  const body = new Sheet(W2, H2, MX, MT), glow = new Sheet(W2, H2, MX, MT); // the character, and the sparks around it (they have no dark line)
  let C = body;
  // ---------- separate body parts ----------
  // The same drawing code can paint every part on its own canvas: part('armR') says where the next pixels go. Nothing happens in a normal draw.
  // headB and torsoB are what hangs behind head and torso (long hair, wings, tail, coat): they always follow them.
  let PB = null; const POOL = [{}, {}];
  function part(n) { if (!PB) return; const q = PB.all[n] || (PB.all[n] = new Piece(n)), L = PB.order; if (!PB.used[n]) { PB.used[n] = 1; q.sheet.wipe(); q.old = q.dull = true; L.push(n); } else if (L[L.length - 1] !== n) { L.splice(L.indexOf(n), 1); L.push(n); } C = q.sheet; }
  // one part: its sheet, and the pixels and the canvas that are made of it only when somebody asks (often nobody does)
  class Piece {
    constructor(n) { this.n = n; this.sheet = new Sheet(); this.dull = this.old = true; this.film = this.cv = this.cx = null; }
    get px() { if (!this.film) { this.film = new ImageData(W, H); this.film32 = new Uint32Array(this.film.data.buffer); } if (this.dull) { this.dull = false; develop(this.sheet, new Int32Array(this.film.data.buffer), true); } return this.film32; }
    get x() { if (!this.cv) { this.cv = mk(W, H); this.cx = this.cv.getContext('2d', { willReadFrequently: true }); } if (this.old) { this.px; this.old = false; this.cx.putImageData(this.film, 0, 0); } return this.cx; }
    get c() { this.x; return this.cv; }
  }
  const P = (x, y, w = 1, h = 1, c) => { if (c) C.fillStyle = c; C.fillRect(Math.round(x), Math.round(y), w, h); };
  const line = (x0, y0, ang, len, c, th = 1, start = 0) => {
    const ca = Math.cos(ang), sa = Math.sin(ang); C.fillStyle = c;
    for (let i = start; i <= len; i += 0.5) C.fillRect(Math.round(x0 + ca * i - (th - 1) / 2), Math.round(y0 + sa * i - (th - 1) / 2), th, th);
  };
  const D = Math.PI / 180;

  // ---------- poses ----------
  // offsets for the weapon hand (r) and other hand (l) relative to their shoulders; ang = weapon angle (deg); dx positive = outward/forward
  function pose(anim, kind, p, t) {
    const R = { r: null, l: null, ang: null, leg: null, lift: 0, fx: null, body: 0 };
    const ranged = kind === 'pistol' || kind === 'rifle' || kind === 'slingshot';
    const pole = kind === 'staff' || kind === 'spear';
    if (p === 'idle' || p === 'walk') {
      if (pole) { R.r = [1, 7]; R.ang = -96; }
      else if (kind === 'rifle') { R.r = [1, 8]; R.ang = -95; }
      else if (ranged) { R.r = [1, 10]; R.ang = 100; }
      else if (kind === 'greatsword') { R.r = [1, 10]; R.ang = 84; }
      else { R.r = [1, 10]; R.ang = 78; }
      if (p === 'walk') { const f = Math.floor(t / 140) % 4; R.leg = [0, 1, 0, -1][f]; R.swing = [1, 0, -1, 0][f]; R.bob = f % 2; }
      return R;
    }
    if (p === 'guard') {
      if (pole) { R.r = [-2, 6]; R.l = [3, 6]; R.ang = -70; }
      else if (ranged) { R.r = [4, 3]; R.ang = 0; }
      else if (kind === 'unarmed' || kind === 'knuckles') { R.r = [-3, 4]; R.l = [3, 4]; }
      else { R.r = [-2, 5]; R.ang = -82; R.l = [3, 7]; }
      return R;
    }
    // attack: 8-step loop, each step 110ms
    const s = Math.floor(t / 110) % 9;
    const A = (frames) => frames[Math.min(s, frames.length - 1)];
    switch (anim) {
      case 'slash': case 'draw': {
        const f = A(anim === 'draw' ? [0, 0, 1, 2, 2, 2, 3, 3, 3] : [0, 0, 1, 2, 3, 3, 3, 4, 4]);
        const k = anim === 'draw'
          ? [[[-4, 9], 160], [[-2, 7], 175], [[9, 1], 2], [[7, 3], 10]][Math.min(f, 3)]
          : [[[3, -6], -70], [[4, -7], -80], [[8, 0], -5], [[3, 8], 95], [[1, 10], 78]][f];
        R.r = k[0]; R.ang = k[1]; if (f === 2 || (anim === 'slash' && f === 3)) R.fx = anim === 'draw' ? 'streak' : 'arc'; break;
      }
      case 'heavy': {
        const f = A([0, 0, 0, 1, 2, 2, 2, 3, 3]);
        const k = [[[1, -9], -100], [[2, -10], -105], [[6, 6], 70], [[2, 9], 85]][f];
        R.r = k[0]; R.ang = k[1]; R.l = f < 2 ? [-2, -8] : null; if (f === 2) R.fx = 'dust'; break;
      }
      case 'flurry': {
        const f = s % 2; R.r = f ? [7, 2] : [2, 6]; R.l = f ? [1, 7] : [6, 3]; R.ang = f ? 0 : 60; R.angL = f ? 60 : 180; if (s > 1) R.fx = 'spark'; break;
      }
      case 'punch': case 'jab': case 'counter': case 'slam': case 'palm': {
        if (anim === 'slam') { const f = A([0, 0, 1, 1, 2, 2, 2, 3, 3]); R.r = [[-1, -8], [-1, -9], [3, 7], [1, 9]][f]; R.l = [[1, -8], [1, -9], [-3, 7], [-1, 9]][f]; if (f === 2) R.fx = 'dust'; break; }
        if (anim === 'counter') { const f = A([0, 0, 0, 0, 1, 2, 2, 0, 0]); R.r = [[-3, 4], [-1, 3], [9, 2]][f]; R.l = [3, 4]; if (f === 2) R.fx = 'spark'; break; }
        const fast = anim === 'jab';
        const f = fast ? s % 3 : A([0, 0, 1, 2, 2, 1, 0, 0, 0]);
        R.r = [[2, 5], [5, 3], [10, 2]][f]; R.l = [2, 4]; if (f === 2) R.fx = anim === 'palm' ? 'ripple' : 'spark'; break;
      }
      case 'guard': {
        const f = A([0, 0, 0, 1, 2, 2, 0, 0, 0]);
        if (pole) { R.r = [[-2, 6], [3, 4], [8, 3]][f]; R.ang = [-70, -20, 0][f]; R.l = [3, 5]; }
        else { R.r = [[-3, 4], [2, 3], [8, 2]][f]; R.l = [3, 4]; if (f === 2) R.fx = 'spark'; }
        break;
      }
      case 'kick': case 'aerial': {
        const f = A([0, 0, 1, 2, 2, 2, 1, 0, 0]);
        R.kick = f; R.r = [[2, 6], [1, 5], [-1, 3]][f]; R.l = [[2, 6], [2, 4], [3, 2]][f];
        if (anim === 'aerial') R.body = [0, -4, -7][f];
        if (f === 2) R.fx = 'kick'; break;
      }
      case 'thrust': {
        const f = A([0, 0, 1, 2, 2, 1, 0, 0, 0]); R.r = [[0, 5], [3, 4], [9, 3]][f]; R.l = [[-3, 5], [0, 4], [5, 3]][f]; R.ang = 0; R.back = [5, 6, 3][f]; if (f === 2) R.fx = 'tip'; break;
      }
      case 'sweep': {
        const f = A([0, 1, 2, 3, 3, 4, 4, 0, 0]); R.r = [[2, 2], [4, 0], [6, 3], [5, 7], [2, 7]][f]; R.ang = [-120, -60, 0, 50, 80][f]; R.l = [0, 5]; if (f === 2 || f === 3) R.fx = 'arcwide'; break;
      }
      case 'shoot': {
        const f = A([0, 1, 1, 2, 3, 3, 1, 1, 0]); R.r = [[3, 6], [9, 1], [9, 1], [8, 0], [9, 1]][f]; R.ang = [40, 0, 0, -8, 0][f];
        if (kind === 'rifle') R.l = [5, 2]; if (kind === 'slingshot') R.l = [3, 2];
        if (f === 2 || f === 3) R.fx = kind === 'slingshot' ? 'pebble' : 'flash'; break;
      }
      default: R.r = [1, 10]; R.ang = 78;
    }
    return R;
  }

  // ---------- weapons ----------
  // one katana: hilt, guard and blade, any length and color
  function blade(x, y, ang, len = 15, col = '#dfe5ee', hilt = '#3a2a4a') { const a = ang * D; line(x, y, a + Math.PI, 3, hilt, 1); line(x + Math.cos(a + Math.PI / 2) * -1.5, y + Math.sin(a + Math.PI / 2) * -1.5, a + Math.PI / 2, 3, '#d4a838'); line(x + Math.sin(a) * 0.8, y - Math.cos(a) * 0.8, a, len - 2, shade(col, -0.3), 1, 2); line(x, y, a, len, col, 1, 1); return [x + Math.cos(a) * (len + 1), y + Math.sin(a) * (len + 1)]; }
  const BLADES = ['#dfe5ee', '#e8d8f4', '#f2f2ea'], HILTS = ['#3a2a4a', '#7a1e1a', '#e8e4d8'];
  function weapon(kind, x, y, ang, other, cols) {
    if (kind === 'katana2' || kind === 'katana3') { if (other) { part('handL'); blade(other[0], other[1], other[2], 15, (cols && cols[1]) || BLADES[1], HILTS[1]); part('handR'); } return blade(x, y, ang, 15, (cols && cols[0]) || BLADES[0], HILTS[0]); }
    const a = ang * D, ca = Math.cos(a), sa = Math.sin(a), b = a + Math.PI;
    const tip = (len) => [x + ca * len, y + sa * len];
    switch (kind) {
      case 'katana': blade(x, y, ang, 15, (cols && cols[0]) || undefined); break;
      case 'cutlass': line(x, y, b, 2, '#6a3a1e', 1); P(x - 1, y - 1, 3, 3, '#c89a32'); for (let i = 1; i < 12; i++) { const aa = a + (i / 12) * 0.35; const px = x + Math.cos(a) * i + Math.cos(aa) * 0, py = y + Math.sin(a) * i + (i * i / 60); P(px, py, 2, 2, i % 4 === 2 ? '#8a4a2a' : '#b0a294'); } break;
      case 'greatsword': line(x, y, b, 4, '#4a2e1a', 2); line(x - Math.sin(a) * -3, y + Math.cos(a) * -3, a + Math.PI / 2, 6, '#8a6a32', 1); line(x, y, a, 17, cols && cols[0] ? shade(cols[0], -.3) : '#7a7e88', 3, 2); line(x, y, a, 16, cols && cols[0] ? shade(cols[0], .25) : '#a8acb6', 1, 3); { const [tx, ty] = tip(10); C.clearRect(Math.round(tx + sa * 1.5), Math.round(ty - ca * 1.5), 1, 1); } break;
      case 'daggers': line(x, y, b, 2, '#4a2e1a'); line(x, y, a, 7, '#d8dee8', 1, 1); if (other) { part('handL'); const [ox, oy, oa] = other; const aa = oa * D; line(ox, oy, aa + Math.PI, 2, '#4a2e1a'); line(ox, oy, aa, 7, '#d8dee8', 1, 1); part('handR'); } break;
      case 'staff': line(x, y, b, 9, '#7a4a22', 2); line(x, y, a, 15, '#8e5a2a', 2); line(x, y, a, 14, '#b07a44', 1); break;
      case 'spear': line(x, y, b, 8, '#7a4a22', 2); line(x, y, a, 13, '#8e5a2a', 2); { const [tx, ty] = tip(13); line(tx, ty, a, 4, cols && cols[0] ? shade(cols[0], -.2) : '#c8ccd4', 2); line(tx, ty, a, 6, (cols && cols[0]) || '#e8ecf2', 1); } break;
      case 'pistol': line(x, y, a + 100 * D, 3, '#6a3a1e', 2); line(x, y - 1, a, 6, '#4a4a54', 2); P(x - 1, y - 2, 2, 1, '#c8a030'); break;
      case 'rifle': line(x, y, b, 5, '#7a4422', 2); line(x, y, a, 13, '#3e3e48', 1); line(x, y, a, 6, '#7a4422', 2); break;
      case 'slingshot': line(x, y, a + 90 * D, 2, '#7a4a22'); { const tx = x + ca * 2, ty = y + sa * 2; line(tx, ty, a - 30 * D, 3, '#7a4a22'); line(tx, ty, a + 30 * D, 3, '#7a4a22'); } break;
      case 'knuckles': P(x - 1, y - 1, 3, 3, '#e8dcc0'); P(x - 1, y, 3, 1, '#b8a88a'); if (other) { part('handL'); P(other[0] - 1, other[1] - 1, 3, 3, '#e8dcc0'); P(other[0] - 1, other[1], 3, 1, '#b8a88a'); part('handR'); } break;
    }
    return tip(kind === 'rifle' ? 14 : kind === 'pistol' ? 7 : kind === 'slingshot' ? 4 : 16);
  }

  // ---------- body ----------
  function layout(s) {
    const body = [...({ slim: [7, 2], avg: [9, 2], broad: [11, 3], heavy: [11, 3] }[s.body] || [9, 2])];
    let legLen = 12, torsoH = 12, hw = 10, hh = 10, stoop = 0;
    if (s.age === 'young') { legLen = 9; torsoH = 10; hw = 11; hh = 11; }
    if (s.age === 'elder') { legLen = 11; stoop = 1; }
    if (s.race === 'stride') legLen += 6;
    if (s.race === 'titan') { legLen += 2; torsoH += 2; body[0] += 1; }
    if (s.race === 'oni') { torsoH += 1; body[0] += 2; body[1] = Math.max(3, body[1]); }
    let armLen = torsoH - 1; if (s.race === 'reach') armLen += 5;
    return { tw: body[0], aw: body[1], belly: s.body === 'heavy', legLen, torsoH, hw, hh, stoop, armLen, lw: s.body === 'slim' ? 2 : s.body === 'heavy' ? 4 : 3 };
  }

  // the fire of the Lunarians, drawn behind the back (it burns above the shoulders). Seraphim: dark core, red edge
  let flameRace = '', flameT = 0;
  function flameAt(x, y, z = 1) { const C2 = flameRace === 'seraphim' ? ['#1a0a14', '#7a1220', '#ff5a3a'] : ['#ff7a1a', '#ffb02a', '#fff0a0']; for (let i = 0; i < 11; i++) { const k = i - 5, h = 13 * z - Math.abs(k) * 1.6 + Math.sin(flameT / 70 + i * 1.9) * 2.4; P(x + k, y - h, 1, h, C2[0]); if (Math.abs(k) < 4) P(x + k, y - h * 0.65, 1, h * 0.65, C2[1]); if (Math.abs(k) < 2) P(x + k, y - h * 0.35, 1, h * 0.35, C2[2]); } }

  // the sparks of a small body are made of the same big pixels
  function coarse(q) { if (!(q.x1 > 0)) return; const px = q.px, W3 = q.w, x0 = q.x0 & ~1, y0 = q.y0 - 1 | 1, X = Math.min(W3, q.x1 + 1 & ~1), Y = Math.min(q.h - 1, q.y1 | 1); for (let y = y0; y < Y; y += 2) for (let x = x0; x < X; x += 2) { const i = y * W3 + x, v = px[i] || px[i + 1] || px[i + W3] || px[i + W3 + 1]; px[i] = px[i + 1] = px[i + W3] = px[i + W3 + 1] = v; } q.x0 = x0; q.y0 = y0; q.x1 = X; q.y1 = Math.max(Y, q.y1); }
  const BRUSH = { P, part, sheet: () => C }; // what wear-art.js paints with
  // paints a character in memory, and says what is needed to show it. Then place() or stand() shows it. draw = both together
  function paint(s, o = {}) {
    flameRace = s.race; flameT = o.t || 0;
    // s: { gender, body, age, race, look, weapon(kind), anim }
    const L = layout(s), lk = s.look, p = o.pose || 'idle', going = p === 'walk' || p === 'run', mo0 = !going ? null : o.m || { c: (o.t || 0) / (p === 'run' ? 400 : 640), v: p === 'run' ? 118 : 62, lean: 0 }; let mo = mo0, t = o.t || 0; if (going && o.m && ANIMS.CLOCK[s.gear]) t = (((o.m.c % 1) + 1) % 1) * ANIMS.CLOCK[s.gear][p]; let dir = o.dir || 0;
    let face = null; const kind = s.weapon || 'unarmed', small = !PB && !o.limbs && !o.fine && (!s.gear || ((s.gear === 'gear2' || s.gear === 'gear3') && !!window.JETBODY && JETBODY.on)) && !s.form && !!window.CHUNK;
    if (small && mo) mo = { ...mo, c: Math.floor((((mo.c % 1) + 1) % 1) * 8 + .001) / 8 }; // a stride is eight whole drawings
    const styled = !!(s.style && window.ANIMS); let ps = styled ? ANIMS.pose(s.style, kind, p, t, o.clip, o.u, dir) : pose(s.anim, kind, p === 'run' ? 'walk' : ['aim', 'reload', 'hurt', 'roll', 'jump', 'fall', 'land'].includes(p) ? 'idle' : p, t); if (going && !(styled && (s.gear === 'gear2' || s.gear === 'gear3'))) ANIMS.gait(ps, mo, p === 'run', dir === 1 || dir === 3, dir === 2, kind);
    if (o.limbs) { Object.assign(ps, { r: [L.armLen + 1, 0], l: [L.armLen + 1, 0], ang: 0, angL: 0, ka: 0, kl: L.legLen + 1, lean: 0, wide: 0, crouch: 0, hop: 0, turn: 0 }); } // arms and legs straight ahead: the pieces that fly
    const cutAt = o.cut || {}, HOLE = '#1c0608';
    const g2 = s.gear === 'gear2' ? Math.ceil((s.gk ?? 1) * 4) / 4 : 0; if (g2 > .5 && styled && p !== 'attack') ANIMS.gear(ps, p, t, kind, dir === 1 || dir === 3, s.low);
    const g4 = s.gear === 'bounceman' || s.gear === 'snakeman', g3 = s.gear === 'gear3'; if (g3 && styled && p !== 'attack') ANIMS.heavy(ps, p, t, dir === 1 || dir === 3, s.low);
    if (small && (kind === 'unarmed' || kind === 'knuckles') && (p === 'idle' || going)) { // with empty hands the arms hang down and swing; a woman who stands still has her hands on her hips
      const lady = s.gender === 'fem' && s.age !== 'young', side = dir & 1, sw = going ? Math.cos(mo.c * Math.PI * 2) : 0; if (p === 'idle') Object.assign(ps, { r: side ? [1, 10] : lady ? [-.5, 7] : [1, 10], l: side ? null : lady ? [.5, 7] : [-1, 10], wide: 0, crouch: 0, lean: 0 }); else if (!side) { const run = p === 'run'; ps.r = [run ? 2 : 1.4, (run ? 7 : 9) + sw * (run ? 3 : 1.6)]; ps.l = [run ? -2 : -1.4, (run ? 7 : 9) - sw * (run ? 3 : 1.6)]; } }
    if (small && going && !(dir & 1)) { const n = Math.round(mo.c * 8) % 8, up = [0, 1, 2, 1, 0, 0, 0, 0], k = p === 'run' ? 1.5 : 1; ps.lf = dir === 2 ? [up[(n + 4) % 8] * k, up[n] * k] : [up[n] * k, up[(n + 4) % 8] * k]; }
    if (o.mem && styled) ps = ANIMS.blend(o.mem, ps, p + ':' + (p === 'attack' ? o.clip : ''), o.now);
    if (o.hold) { const h = o.hold, q = ps[h.arm] || [1, 10]; ps[h.arm] = [q[0] + (h.to[0] * (h.arm === 'l' && !(dir & 1) ? -1 : 1) - q[0]) * h.w, q[1] + (h.to[1] - q[1]) * h.w]; ps[h.arm === 'r' ? 'openR' : 'openL'] = h.open; ps.lean = (ps.lean || 0) + (h.lean || 0) * h.w * (dir & 1 ? 1 : 0); ps.crouch = Math.max(ps.crouch || 0, (h.crouch || 0) * h.w); } // one arm does something of its own while the body goes on with what it was doing
    if (ps.turn) dir = [0, 1, 2, 3].includes(dir) ? [dir, [1, 2, 3, 0][dir], [2, 3, 0, 1][dir], [3, 0, 1, 2][dir]][ps.turn] : dir; // spinning attacks really turn around
    L.legLen -= Math.min(6, Math.round(ps.crouch || 0));
    C = body; if (!PB) body.wipe(); part('torsoB');
    const skinList = CC.LOOK.skin.concat(CC.LOOK.skinTide, CC.LOOK.skinOni || []);
    const skin0 = s.form === 'leopard' ? '#e0a83a' : skinList[lk.skin] || skinList[1], skin = g2 ? blend(skin0, '#e8402e', .4 * g2) : skin0, // Gear 2: the blood runs faster
      skinD = shade(skin, -0.2), skinL = shade(skin, 0.15);
    const luna = s.race === 'lunarian' || s.race === 'seraphim'; // both have white hair, black wings and a fire on the back
    const hc = luna ? '#f2f0ea' : CC.LOOK.hairColor[lk.hairColor] || '#2a2a2a', hcD = shade(hc, -0.3), hcL = shade(hc, 0.25);
    const ec = CC.LOOK.eyeColor[lk.eye] || '#3a2a1a';
    const O = lk.wear && window.WEARART ? WEAR.of(lk) : null, WA = O && WEARART; // a pirate with equipment is dressed piece by piece (wear.js, wear-art.js); everybody else keeps the simple clothes painted below
    const cc = lk.clothHex || CC.LOOK.clothColor[lk.clothColor] || '#2f4a7a', ccD = shade(cc, -0.3), ccL = lk.trimHex || shade(cc, 0.2);
    const pants = O ? O.legs.pants : lk.pantsHex ? lk.pantsHex : lk.clothes === 'rags' ? '#5a4632' : lk.clothes === 'shirt' ? '#2a3550' : shade(cc, -0.55);
    const shoe = O ? O.legs.boot || skin : lk.bootsHex || '#2a1d16', tallBoots = !O && !!lk.bootsHex;
    const side = dir === 1 || dir === 3, back = dir === 2;
    const lean = Math.round(ps.lean || 0), wide = Math.round((ps.wide || 0) / 2), hop = Math.round(ps.hop || 0), kicking = ps.ka != null;
    const breathe = p === 'idle' ? (Math.sin(t / 380) > 0.55 ? 1 : 0) : Math.round(ps.bob || 0);
    const by = (ps.body || 0) + breathe - hop; // upper body offset
    const gy = 61 + (ps.body || 0) - hop;
    const legTop = gy - 2 - L.legLen;
    const torsoTop = legTop - L.torsoH + by + hop;
    const hh = L.hh, hw = side ? L.hw - 1 : L.hw;
    const headTop = torsoTop - 1 - hh + L.stoop;
    const fcx = 24, cx = 24 + (back ? -lean : lean); // feet and body
    const tw = side ? Math.max(5, Math.round(L.tw * 0.65)) : L.tw;
    const tx = cx - Math.floor(tw / 2);
    const hx = cx - Math.floor(hw / 2) + (side ? 1 : 0);
    const fem = s.gender === 'fem', curvy = fem && s.age !== 'young'; // adult feminine bodies get their own silhouette; the Young look keeps the plain one
    const bust = curvy ? (s.body === 'slim' ? 1 : 2) : 0;

    // -- shoulders and hands
    const shR = side ? [cx, torsoTop + 2] : back ? [tx - 1, torsoTop + 1] : [tx + tw, torsoTop + 1];
    const shL = side ? [cx - 1, torsoTop + 2] : back ? [tx + tw, torsoTop + 1] : [tx - 1, torsoTop + 1];
    const out = back ? -1 : 1; // outward direction for the weapon arm on screen
    const armScale = L.armLen / 11;
    const rOff = ps.r || [1, 10], lOff = ps.l || [-1, 10];
    const sw = ps.swing || 0;
    let rh = [shR[0] + out * rOff[0], shR[1] + rOff[1] * armScale];
    let lh = side ? [shL[0] + lOff[0] * (ps.l ? 1 : 0) - (ps.l ? 0 : sw * 2), shL[1] + lOff[1] * armScale]
                  : [shL[0] - out * (ps.l ? -lOff[0] : 1), shL[1] + lOff[1] * armScale];
    if (!ps.r) rh = [shR[0] + out, shR[1] + L.armLen];
    if (going && side && !styled) { rh[0] += sw * 2; }
    if (!ps.l && !side) lh = [shL[0] - out, shL[1] + L.armLen];
    if (side && !ps.l) lh = [shL[0] - sw * 2, shL[1] + L.armLen];
    const wAng = ps.ang == null ? 78 : (back ? 180 - ps.ang : ps.ang), dual = kind === 'katana2' || kind === 'katana3';

    if (PB) { PB.sh = { R: shR, L: shL }; const cl = lk.clothes; PB.hip = [fcx + (side ? 1 : back ? -2 : 2), legTop + 1]; PB.look = { hair: lk.hair, hx, hw, hh, hy: headTop, cx, tx, ty: torsoTop, tw, th: L.torsoH, tw0: L.tw, legLen: L.legLen, back, side, hc, ec, fem, pants, shoe, lw: L.lw, skin, sleeve: O ? O.body.arm || (O.body.sleeve && O.body.base) || O.body.c : cl === 'shirt' ? '#e8e4d8' : cl === 'rags' ? '#8a7552' : cc, hung: !!s.hung, iron: !!s.iron, sleeveLen: O ? O.body.sleeve : { shirt: 4, vest: 0, jacket: 99, coat: 99, tunic: 5, wrap: 0, rags: 3, plate: 99, leather: 99 }[cl] ?? 4, aw: L.aw, O }; }
    const k = O && { O, kind, tx, ty: torsoTop, tw, th: L.torsoH, cx, fcx, hx, hy: headTop, hw, hh, legTop, gy, lw: L.lw, side, back, front: !side && !back, near: side ? (dir === 3 ? 'w' : 'o') : null, belly: L.belly ? 1 : 0, bust, fem, skin, skinD, pants, t, lean, go: going, shook: s.shook, onBack: g4 || !!s.bk, low: !!s.bk, hung: !!s.hung, iron: !!s.iron, hatOff: s.hatOff,
      armW: o.limbs ? Math.max(3, L.aw) : L.aw, trail: o.trail != null ? o.trail : going ? Math.min(5, Math.round((mo.v || 0) / 32)) : p === 'jump' || p === 'fall' ? 1 : p === 'attack' ? 2 : 0, sway: going && !side ? Math.round(Math.sin((mo.c || 0) * Math.PI * 2) * .8) : 0, air: p === 'fall' ? 1 : 0,
      fill: (c) => { P(tx, torsoTop, tw, L.torsoH, c); if (L.belly) P(tx - (side ? 0 : 1), torsoTop + 5, tw + 2, L.torsoH - 6, c); }, row: (i, c) => { const b = L.belly && i > 4 ? 1 : 0; P(tx - (side ? 0 : b), torsoTop + i, tw + b * 2, 1, c); } };
    if (k && PB) Object.assign(PB.look, WA.limbs(O)); if (k) { WA.lend(BRUSH); if (s.bk) part('backW'); WA.rear(k); if (s.bk) part('torsoB'); } // s.bk: a body that is painted elsewhere wants what crosses the back as a piece of its own (Gear 5)
    function finish(tipPt) {
    // ---------- effects (no outline) ----------
    C = glow; glow.wipe();
    const fxk = ps.fx, ox = out;
    if (fxk === 'arc' || fxk === 'arcwide') { const r = fxk === 'arcwide' ? 18 : 14; for (let a = -80; a <= 60; a += 6) { const aa = (back ? 180 - a : a) * D; P(shR[0] + Math.cos(aa) * r, shR[1] + Math.sin(aa) * r, 1, 1, a % 12 ? 'rgba(255,255,255,.55)' : '#ffffff'); } }
    if (fxk === 'streak') for (let i = 0; i < 22; i += 1) P(shR[0] + ox * (2 + i), shR[1] + 2, 1, 1, i % 3 ? 'rgba(220,240,255,.7)' : '#fff');
    if (fxk === 'dust') for (let i = 0; i < 8; i++) P(cx - 10 + i * 3, gy - 1 - (i % 3), 2, 1, 'rgba(200,190,170,.8)');
    if (fxk === 'spark') { const [sx, sy] = rh; P(sx + ox * 3, sy - 1, 1, 3, '#fff4b0'); P(sx + ox * 2, sy, 3, 1, '#fff4b0'); P(sx + ox * 5, sy - 3, 1, 1, '#ffd060'); P(sx + ox * 5, sy + 2, 1, 1, '#ffd060'); }
    if (fxk === 'ripple') { const [sx, sy] = rh; for (let a = 0; a < 360; a += 30) P(sx + ox * 4 + Math.cos(a * D) * 4, sy + Math.sin(a * D) * 4, 1, 1, '#8ad8ff'); }
    if (fxk === 'kick' && !kicking) { const fxp = side ? cx + L.legLen + 2 : cx + 1 + ox * (L.legLen + 4); for (let i = 0; i < 4; i++) P(fxp, legTop - 4 + i * 2, 1, 1, '#fff4b0'); }
    if ((fxk === 'flash' || fxk === 'pebble') && tipPt) { const [mx, my] = tipPt; if (fxk === 'flash') { P(mx, my - 1, 3, 3, '#fff0a0'); P(mx + ox * 2, my, 3, 1, '#ff9a30'); P(mx + ox, my - 2, 1, 1, '#ffd060'); P(mx + ox, my + 2, 1, 1, '#ffd060'); P(mx + ox * 6, my - 2, 2, 2, 'rgba(200,200,200,.6)'); } else P(mx + ox * 4, my - 1, 2, 2, '#9a9a9a'); }
    if (fxk === 'impact' || fxk === 'claw') { const h = (ps.l[0] > ps.r[0]) ? lh : rh; if (fxk === 'impact') { P(h[0] + ox * 3, h[1] - 2, 1, 5, '#fff4b0'); P(h[0] + ox * 2, h[1], 4, 1, '#fff4b0'); } else for (let i = -1; i < 2; i++) line(h[0] + ox * 1, h[1] + i * 2 - 2, (back ? 180 - 30 : 30) * D, 6, '#ffe0a0'); }
    if (fxk === 'shot' && tipPt && ps.u < 1.5 && kind !== 'slingshot') { const [mx, my] = tipPt; P(mx, my - 1, 3, 3, '#fff0a0'); P(mx + ox * 2, my, 3, 1, '#ff9a30'); P(mx + ox, my - 3, 1, 1, '#ffd060'); P(mx + ox, my + 2, 1, 1, '#ffd060'); }
    if (fxk === 'tip' && tipPt) P(tipPt[0] + ox * 2, tipPt[1], 4, 1, '#ffffff');

    C = body; if (small) coarse(glow);
    // Gear 2 leans the whole upper body forward, one row of pixels at a time
    const bow = g2 > .5 && side && styled && p !== 'attack' ? (s.low ? 5 : { idle: 3, walk: 3, run: 5, hurt: -5, guard: 3 }[p] || 0) : 0;
    return { flip: dir === 3, small, face, big: s.race === 'titan' && !o.flat && !small ? 1.4 : 1, bow, legTop, sparks: glow.x1 > 0, hand: { r: rh, l: lh }, headTop, headX: hx, headW: hw, gy };
    }
    // the ordinary bodies are drawn by hand on big pixels (chunk.js), from the same shoulders, hands and hips. The forms of the fruits still take the finer parts below
    if (small) {
      const st = ((ps.ang ?? 78) % 360 + 360) % 360, lying = !side && kind === 'greatsword' && p !== 'attack' && st > 205 && st < 300, wA = lying ? (back ? 264 : 276) + Math.round((st - 240) * (back ? .15 : -.15)) : wAng, two = kind === 'daggers' || dual;
      // two war axes at rest are carried out from the sides, one to each hand, heads low and clear of the body
      const axes = O && WEARART.armed(O, kind) && O.arms[0].art === 'axes' && p !== 'attack', outR = side ? 30 : rh[0] >= lh[0] ? 48 : 132, outL = side ? 150 : 180 - outR;
      face = CHUNK.paint({ hot: g2, s, k, O, WA: WEARART, ps, dir, going, o, kind, t, lean, breathe, gy, legTop, torsoTop, th: L.torsoH, stoop: L.stoop, shR, shL, rh, lh, wAng: axes ? outR : wAng, wA, other: two ? [lh[0], lh[1], axes ? outL : ps.angL != null ? (back ? 180 - ps.angL : ps.angL) : 80] : null, skin, hc, ec, cc, pants, shoe, sleeveLen: 4, stride, sheet: body, grow: s.race === 'titan' && !o.flat ? 1.4 : 0 });
      const n = kind === 'unarmed' || kind === 'knuckles' ? 0 : 16, tip = [rh[0] + Math.cos(wAng * D) * n, rh[1] + Math.sin(wAng * D) * n]; return finish(n ? tip : null);
    }
    // the weapon waits on the back while both hands are busy (s.stow = its kind)
    const stowed = () => { const k = s.stow, n = k === 'katana3' ? 3 : k === 'katana2' || k === 'daggers' ? 2 : 1; for (let i = 0; i < n; i++) weapon(n > 1 && k !== 'daggers' ? 'katana' : k, side ? cx - 3 - i : cx + 5 - i * 2, torsoTop - 1 + i, (side ? 112 : back ? 52 : 128) + (i === 1 ? (side ? 14 : back ? 76 : -76) : i * 7), null, s.blades && [s.blades[i]]); };
    if (s.stow && !back && !O) stowed();
    // ---------- behind the body ----------
    if (s.form === 'leopard') for (let i = 0; i < 10; i++) P(cx + (side ? -3 - i * 0.7 : 3 + i * 0.6), legTop - 1 - i * 0.5 + (i > 6 ? (i - 6) : 0), 2, 2, i % 3 === 2 ? '#4a2e10' : '#e0a83a');
    if (s.form === 'phoenix') { const fl = Math.round(Math.sin(t / 160) * 2); const w = (x0, g) => { for (let i = 0; i < 13; i++) { const h = 11 - Math.abs(i - 4); P(x0 + g * i, torsoTop - 2 - Math.round(i * 0.8) + (i > 4 ? fl : 0), 1, h, i % 2 ? '#3ac8f0' : '#2a7ae0'); P(x0 + g * i, torsoTop - 2 - Math.round(i * 0.8) + h + (i > 4 ? fl : 0), 1, 2, '#ffd84a'); } }; if (side) w(cx - 2, -1); else { w(tx - 1, -1); w(tx + tw, 1); } }
    if (s.race === 'cloud' && !side) { // wings
      const wy = torsoTop + 1, wc = '#f4f0e6', wd = '#c8c0b0';
      for (const sgn of [-1, 1]) { const bxp = sgn < 0 ? tx - 1 : tx + tw; for (let i = 0; i < 5; i++) { P(bxp + sgn * i - (sgn < 0 ? 1 : 0), wy - Math.floor(i / 2) + (i > 2 ? 1 : 0), 1, 4 - Math.floor(i / 2), i % 2 ? wd : wc); } }
    }
    if (s.race === 'cloud' && side) { P(cx - 4, torsoTop, 3, 4, '#f4f0e6'); P(cx - 5, torsoTop - 1, 2, 3, '#c8c0b0'); }
    if (luna) { // big black wings and the fire on the back
      const wc = s.race === 'seraphim' ? '#2a2630' : '#1c1a22', wd = s.race === 'seraphim' ? '#4a4454' : '#34303e', wy = torsoTop - 1, flap = Math.round(Math.sin(t / 300) * 1.2);
      const wing = (x0, g, n) => { for (let i = 0; i < n; i++) { const h = 5 + Math.round(Math.sin((i / n) * Math.PI) * 6) - (i > n - 3 ? 2 : 0), y = wy - Math.round(i * 0.7) + (i > 5 ? flap : 0); P(x0 + g * i, y, 1, h, i % 3 === 2 ? wd : wc); if (i % 3 === 0) P(x0 + g * i, y + h, 1, 2, wd); } };
      if (side) wing(cx - 3, -1, 10); else { wing(tx - 1, -1, 10); wing(tx + tw, 1, 10); }
      if (s.flame !== 0 && !back) flameAt(side ? cx - 6 : cx, side ? torsoTop + 2 : torsoTop - 2, side ? 1 : 1.45);
    }
    if (s.race === 'pelt') { // tail
      const tc = hc, tbx = back ? cx : side ? cx - 4 : cx + 4, tby = legTop - 1;
      for (let i = 0; i < 7; i++) P(tbx + (side ? -i * 0.6 : (back ? 0 : i * 0.5)), tby + (back ? -i : -i * 0.6) + (i > 4 ? (i - 4) : 0), 2, 2, i > 4 ? hcL : tc);
    }
    // long hair back layer
    part('headB');
    const hs = lk.hair;
    if (!back && (hs === 'long' || hs === 'braids')) P(hx - 1, headTop + 2, hw + 2, hh + 3, hcD);
    if (!back && hs === 'ponytail') { const px = side ? hx - 2 : hx + hw; for (let i = 0; i < 8; i++) P(px + (side ? -Math.min(i, 2) * 0.5 : Math.min(i, 2) * 0.5), headTop + 3 + i, 2, 1, i % 3 ? hc : hcD); }
    if (!back && hs === 'wavy') { P(hx - 1, headTop + 2, hw + 2, hh + 5, hcD); }
    if (!back && hs === 'curly') P(hx - 2, headTop + 1, hw + 4, hh, hcD);
    if (!back && hs === 'wild') P(hx - 2, headTop + 3, hw + 4, hh - 1, hcD);
    if (k && side) WA.feather(k, 1);
    part('torsoB'); if (k) WA.behind(k);
    if (!O && lk.clothes === 'coat' && !back) { const ct = torsoTop + L.torsoH; P(tx - (side ? 0 : 1) - Math.round((back ? -lean : lean) / 2), ct, tw + (side ? 0 : 2), Math.round(L.legLen * 0.65), ccD); }
    // back arm in side view + weapon behind when facing away
    const armW = o.limbs ? Math.max(3, L.aw) : L.aw;
    const sleeveLen = O ? O.body.sleeve : { shirt: 4, vest: 0, jacket: 99, coat: 99, tunic: 5, wrap: 0, rags: 3, plate: 99, leather: 99 }[lk.clothes] ?? 4;
    // an open hand, the palm toward where the arm points: four fingers up, the thumb ahead
    const two = (x, y, a, c) => { const ca = Math.cos(a), sa = Math.sin(a), up = ca < 0 ? -1 : 1, tip = shade(c, .16), low = shade(c, -.24); for (const [f, u, q] of [[1, -1.6, low], [2, -1, low], [2, .8, c], [2, -.2, low], [3, .8, c], [3, -.2, low], [4, .8, c], [4, -.2, low], [5, .8, c], [5, -.2, low], [6, .8, tip]]) P(x + ca * f + sa * u * up, y + sa * f - ca * u * up, 1, 1, q); }; // two fingers out, the others closed
    const spread = (x, y, a, c) => { const ca = Math.cos(a), sa = Math.sin(a), up = Math.cos(a) < 0 ? -1 : 1, tip = shade(c, .16), low = shade(c, -.2); for (const [f, u, q] of [[1, 3.4, low], [1, 2.4, c], [1, -1.6, low], [2, 4.2, tip], [2, 3.2, c], [2, 2.2, c], [2, 1.2, c], [2, .2, c], [2, -.8, c], [2, -1.8, low], [3, .4, tip]]) P(x + ca * f + sa * u * up, y + sa * f - ca * u * up, 1, 1, q); };
    const drawArm = (sh, hd, dark) => {
      const len = Math.hypot(hd[0] - sh[0], hd[1] - sh[1]) || 1, ang = Math.atan2(hd[1] - sh[1], hd[0] - sh[0]);
      const right = sh === shR, an = right ? 'armR' : 'armL', hn = right ? 'handR' : 'handL', wr = PB ? Math.max(2, len - 3) : len; part(an);
      const sk = dark ? skinD : skin, sl = O ? WA.sleeve(k, dark) : dark ? ccD : (lk.clothes === 'shirt' ? '#e8e4d8' : lk.clothes === 'rags' ? '#8a7552' : cc);
      line(sh[0], sh[1], ang, wr, sk, armW);
      if (g2 && !dark && len > sleeveLen + 3) line(sh[0] + Math.sin(ang), sh[1] - Math.cos(ang), ang, Math.min(wr, sleeveLen + 5), blend(skin, '#ffffff', .55), 1, sleeveLen + 1); // sweat shines on the red skin
      if (sleeveLen && !O) line(sh[0], sh[1], ang, Math.min(wr, sleeveLen), sl, armW);
      if (s.race === 'reach') P(sh[0] + Math.cos(ang) * len * 0.5, sh[1] + Math.sin(ang) * len * 0.5, armW, 1, skinD);
      if (!dark && lk.tattoo === 'anchor' && sleeveLen < 6 && sh === shL) { P(sh[0] + Math.cos(ang) * 5, sh[1] + Math.sin(ang) * 5, 1, 2, '#2a4a6a'); }
      if (!dark && lk.tattoo === 'bands' && sleeveLen < 8) P(sh[0] + Math.cos(ang) * (len - 3) - 1, sh[1] + Math.sin(ang) * (len - 3), armW + 1, 1, '#2a3a4a');
      if (k) WA.arm(k, sh, ang, len, wr, right, dark);
      if (PB) {
        const ca = Math.cos(ang), sa = Math.sin(ang), rim = shade(sk, 0.3);
        if (cutAt[an]) { line(sh[0], sh[1], ang, 2, rim, armW); line(sh[0] - ca, sh[1] - sa, ang, 1.5, HOLE, armW); }
        if (cutAt[hn]) { line(sh[0] + ca * (wr - 1), sh[1] + sa * (wr - 1), ang, 0.5, rim, armW); line(sh[0] + ca * wr, sh[1] + sa * wr, ang, 0.5, HOLE, armW); }
        PB.at[an] = [sh[0] + ca * wr / 2, sh[1] + sa * wr / 2]; PB.at[hn] = [hd[0], hd[1]]; part(hn);
        line(sh[0] + ca * (wr + 1), sh[1] + sa * (wr + 1), ang, 2, cutAt[hn] ? HOLE : sleeveLen > 20 ? sl : sk, armW);
      }
      if (!O && lk.clothes === 'wrap') P(hd[0] - 1, hd[1] - 2, armW + 1, 1, '#e0d4b8');
      if (o.limbs) { const f = armW + 2, fy = hd[1] - Math.ceil(armW / 2) - 1, light = shade(sk, 0.22); P(hd[0] - 2, fy, f, f, sk); P(hd[0] - 1, fy, f - 1, 1, light); P(hd[0] - 2, fy + f - 1, f, 1, shade(sk, -0.22)); for (let i = 1; i < f - 1; i += 2) P(hd[0] - 3 + f, fy + i, 1, 1, shade(sk, -0.4)); P(hd[0] - 2, fy + f - 2, 2, 1, shade(sk, -0.3)); } // a closed fist, thumb below
      else { P(hd[0] - 1, hd[1] - 1, armW + 1, armW, sk); if (k) WA.hand(k, hd[0], hd[1], ang, right, dark); if ((right ? ps.openR : ps.openL) > .5) spread(hd[0], hd[1], ang, O && O.gloves[0] ? O.gloves[0].c : sk); else if ((right ? ps.twoR : ps.twoL) > .5) two(hd[0], hd[1], ang, O && O.gloves[0] ? O.gloves[0].c : sk); }
    };
    const arms = k && WA.armed(O, kind), held = (hx1, hy1, a, other) => (arms ? WA.weapon(kind, hx1, hy1, a, other, arms, back) : weapon(kind, hx1, hy1, a, other, s.blades)); // the weapon in the hand: the very one that is equipped
    if (side && !(PB && ps.l)) drawArm(shL, lh, true);
    const daggersOther = kind === 'daggers' || dual ? [lh[0], lh[1], ps.angL != null ? (back ? 180 - ps.angL : ps.angL) : 80] : kind === 'knuckles' ? [lh[0], lh[1]] : null;
    let tipPt = null; // a great sword at rest leans on the shoulder of its own hand: beside the head and behind it, never across the face
    const steep = ((ps.ang ?? 78) % 360 + 360) % 360, rest = k && !PB && !side && kind === 'greatsword' && p !== 'attack' && steep > 205 && steep < 300, wA = rest ? (back ? 264 : 276) + Math.round((steep - 240) * (back ? .15 : -.15)) : wAng;
    part('handR');
    if (back) tipPt = held(rh[0], rh[1], wA, daggersOther);
    const mouth = () => { // the third sword, held in the teeth: across the face from the front, pointing ahead from the side
      const m = ps.angM || 0, my = headTop + hh - 2, col = (s.blades && s.blades[2]) || BLADES[2]; part(s.form === 'hybrid' ? 'mouth' : 'head'); if (arms && arms[2]) { if (side) WA.teeth(cx + Math.floor(hw / 2) + 1, my, 8 + m, arms[2], 9); else WA.teeth(cx + (back ? -5 : 5), my, (back ? 0 : 180) + (back ? -m : m), arms[2], 17); return; }
      if (side) blade(cx + Math.floor(hw / 2) + 1, my, 8 + m, 9, col, HILTS[2]); else blade(cx + (back ? -5 : 5), my, (back ? 0 : 180) + (back ? -m : m), 17, col, HILTS[2]); };
    if (kind === 'katana3' && back) mouth();

    // ---------- legs ----------
    const legC = lk.clothes === 'coat' || lk.clothes === 'jacket' ? pants : pants;
    // a line along a leg, from t0 to t1 (0 = hip, 1 = ankle): with equipment every part has its own colour, otherwise it is one colour
    const limb = (x, y, a, n, c, w, t0 = 0, t1 = 1, which = 'near') => { if (!k) { line(x, y, a, n, c, w); return; } const ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i <= n; i += .5) { C.fillStyle = WA.leg(k, t0 + (t1 - t0) * i / n, which); C.fillRect(Math.round(x + ca * i - (w - 1) / 2), Math.round(y + sa * i - (w - 1) / 2), w, w); } }, toe = (x, y, w, h, dark) => { if (k) WA.shoe(k, x, y, w, h, dark); else P(x, y, w, h, shoe); };
    const kickF = ps.kick || 0, legR = back ? 'L' : 'R', legL = back ? 'R' : 'L', leg = (x, y, a, n, c, w) => { part('leg' + legR); limb(x, y, a, n - (PB ? 2 : 0), c, w); if (PB) { if (cutAt['leg' + legR]) { line(x, y, a, 1.5, shade(c, 0.3), w); line(x - Math.cos(a), y - Math.sin(a), a, 1, HOLE, w); } PB.at['leg' + legR] = [x + Math.cos(a) * n / 2, y + Math.sin(a) * n / 2]; PB.at['foot' + legR] = [x + Math.cos(a) * n, y + Math.sin(a) * n]; part('foot' + legR); } toe(x + Math.cos(a) * n - 1, y + Math.sin(a) * n - 1, 3, 2); };
    // cut ends of a standing leg, and its shoe on the foot's own canvas
    const legEnds = (sd, x0, x1, up) => { const c = shade(legC, 0.35); if (cutAt['leg' + sd]) { P(x0, legTop + 1, L.lw, 1, c); P(x0, legTop, L.lw, 1, HOLE); } PB.at['leg' + sd] = [(x0 + x1 + L.lw) / 2, legTop + L.legLen / 2]; PB.at['foot' + sd] = [x1 + 1, gy - 2 - up]; if (cutAt['foot' + sd]) { P(x1, gy - 5 - up, L.lw, 1, c); P(x1, gy - 4 - up, L.lw, 1, HOLE); C.clearRect(x1 - 1, gy - 3 - up, L.lw + 3, 4); } part('foot' + sd); if (cutAt['foot' + sd]) P(x1, gy - 3 - up, L.lw, 1, HOLE); };
    if (side) {
      const spread = going ? (ps.leg || 0) * (ps.stride ? 4 : 2) : wide * 2;
      for (const [dx, dk] of [[-spread, true], [spread, false]]) {
        const lx = fcx - 1 + dx, sd = dk ? 'L' : 'R'; part('leg' + sd);
        if (ps.cyc != null) { // legs with a knee, running under the body
          const amp = ps.amp ?? 1, [th, kn] = ps.lunge ? (dk ? [-52, 18] : [62, 78]) : stride(ps.cyc + (dk ? .5 : 0)), a = th * amp * D, b = a - kn * (.35 + .65 * amp) * D, n = L.legLen, hx0 = fcx + 1 + Math.round(lean * .7), c = dk ? shade(legC, -0.2) : legC, kx = hx0 + Math.sin(a) * n * .52, ky = legTop + Math.cos(a) * n * .52, ex = kx + Math.sin(b) * n * .5, ey = Math.min(gy - 2, ky + Math.cos(b) * n * .5);
          limb(hx0, legTop, Math.atan2(ky - legTop, kx - hx0), Math.hypot(kx - hx0, ky - legTop), c, L.lw, 0, .5, dk ? 'far' : 'near'); limb(kx, ky, Math.atan2(ey - ky, ex - kx), Math.hypot(ex - kx, ey - ky), c, L.lw, .5, 1, dk ? 'far' : 'near');
          if (PB) { PB.at['leg' + sd] = [kx, ky]; PB.at['foot' + sd] = [ex, ey]; part('foot' + sd); }
          if (tallBoots) { const r = Math.min(3, Math.hypot(ex - kx, ey - ky)); line(ex - Math.sin(b) * r, ey - Math.cos(b) * r, Math.atan2(Math.cos(b), Math.sin(b)), r, shoe, L.lw); }
          if (kn > 60 && !ps.lunge) { if (k) { P(ex - 1, ey - 1, 1, L.lw + 1, dk ? shade(shoe, -.2) : shoe); P(ex - 2, ey - 1, 1, L.lw + 1, O.legs.sole || skinD); } else P(ex - 2, ey - 1, 2, L.lw + 1, shoe); } else toe(ex - 1, ey, L.lw + 1, 2, dk); continue; }
        if (!dk && kicking) { leg(fcx, legTop + 1, ps.ka * D, ps.kl, legC, L.lw); continue; }
        if (!dk && kickF === 2) { limb(fcx, legTop + 1, -10 * D, L.legLen, legC, L.lw); toe(fcx + L.legLen - 1, legTop - 1, 3, 2); continue; }
        { const hipX = fcx - 1 + Math.round(lean / 2), n = L.legLen, wh = dk ? 'far' : 'near'; C.fillStyle = dk ? shade(legC, -0.2) : legC; for (let i = 0; i < n; i++) { if (k) C.fillStyle = WA.leg(k, i / (n - 1), wh); C.fillRect(Math.round(hipX + (lx - hipX) * (i / (n - 1))), legTop + i, L.lw, 1); } if (k) WA.calf(k, (q) => hipX + (lx - hipX) * q, legTop, n, L.lw, 0, wh); if (PB) legEnds(sd, hipX, lx, 0); } toe(lx, gy - 2, L.lw + 1, 2, dk);
      }
    } else {
      const l1 = fcx - L.lw - wide, l2 = fcx + 1 + wide, lift = ps.leg || 0, lf = ps.lf || [lift > 0 ? 1 : 0, lift < 0 ? 1 : 0], upL = Math.round(lf[0]), upR = Math.round(lf[1]);
      const slant = (x0, x1, n, c, wh, out1) => { C.fillStyle = c; const X = (q) => Math.round(x0 + (x1 - x0) * Math.min(1, q / .7)); for (let i = 0; i < n; i++) { if (k) C.fillStyle = WA.leg(k, i / Math.max(1, n - 1), wh); C.fillRect(X(i / n), legTop + i, L.lw, 1); } if (k) WA.calf(k, X, legTop, n, L.lw, out1, wh); };
      part('leg' + legL); slant(fcx - L.lw, l1, L.legLen - upL, legC, 'near', -1); if (PB) legEnds(legL, fcx - L.lw, l1, upL); toe(l1 - 1, gy - 2 - upL, L.lw + 1, 2);
      if (kicking) leg(l2 + 1, legTop + 1, (back ? 180 - ps.ka : ps.ka) * D, ps.kl + 1, shade(legC, -0.1), L.lw);
      else if (kickF === 2) { const kx = back ? -1 : 1; limb(l2 + 1, legTop + 1, (back ? 190 : -10) * D, L.legLen + 1, shade(legC, -0.1), L.lw); const fxp = l2 + 1 + kx * (L.legLen + 1); toe(fxp - 1, legTop - 2, 3, 2); }
      else if (kickF === 1) { if (k) for (let i = 0; i < L.legLen - 4; i++) P(l2, legTop + i, L.lw, 1, WA.leg(k, i / (L.legLen - 4), 'dim')); else P(l2, legTop, L.lw, L.legLen - 4, shade(legC, -0.1)); toe(l2 + 1, legTop + L.legLen - 5, L.lw, 3); }
      else { part('leg' + legR); slant(fcx + 1, l2, L.legLen - upR, shade(legC, -0.1), 'dim', 1); if (PB) legEnds(legR, fcx + 1, l2, upR); toe(l2, gy - 2 - upR, L.lw + 1, 2); }
    }
    part('torso');
    if (curvy && !side && !kickF && !kicking && !cutAt.legL) { P(fcx - L.lw - 1, legTop, L.lw * 2 + 2, 2, legC); }
    if (tallBoots && kickF !== 2 && !kicking && !wide && !PB) { const lf = ps.lf ? ps.lf.map(Math.round) : [(ps.leg || 0) > 0 ? 1 : 0, (ps.leg || 0) < 0 ? 1 : 0]; if (side) { if (ps.cyc == null) P(fcx - 1, gy - 5, L.lw + 1, 3, shoe); } else { P(fcx - L.lw, gy - 5 - lf[0], L.lw, 3, shoe); if (!kickF) P(fcx + 1, gy - 5 - lf[1], L.lw, 3, shoe); } }
    if (!O && lk.clothes === 'tunic') P(tx - lean * out, legTop, tw, 2, ccD);
    if (!O && lk.clothes === 'rags') for (let i = 0; i < tw; i += 2) P(tx - lean * out + i, legTop, 1, 1 + (i % 4 ? 1 : 0), '#7a6546');

    // ---------- torso ----------
    const th = L.torsoH, ty = torsoTop;
    const drawTorso = () => {
      if (k) { WA.body(k); } else {
      const bare = lk.clothes === 'vest' || lk.clothes === 'wrap';
      P(tx, ty, tw, th, bare ? skin : lk.clothes === 'shirt' ? '#e8e4d8' : lk.clothes === 'rags' ? '#8a7552' : cc);
      if (L.belly) P(tx - (side ? 0 : 1), ty + 5, tw + (side ? 2 : 2), th - 6, bare ? skin : lk.clothes === 'shirt' ? '#e8e4d8' : lk.clothes === 'rags' ? '#8a7552' : cc);
      if (bare) { P(tx + tw - 1, ty, 1, th, skinD); if (!back && !side) P(cx - 1, ty + 3, 2, 1, skinD); }
      switch (lk.clothes) {
        case 'shirt': for (let i = 1; i < th - 1; i += 2) P(tx, ty + i, tw + (L.belly && i > 4 ? 1 : 0), 1, cc); P(cx - 1, ty, 3, 2, '#e8e4d8'); break;
        case 'vest': if (back) P(tx, ty, tw, th - 1, cc); else { P(tx, ty, side ? 2 : 3, th - 1, cc); if (!side) P(tx + tw - 3, ty, 3, th - 1, cc); P(tx, ty, 1, th - 1, ccD); } break;
        case 'jacket': if (!back) { P(cx - (side ? -1 : 0), ty + 1, 1, th - 2, ccD); if (!side) { P(cx - 2, ty, 2, 2, ccL); P(cx + 1, ty, 2, 2, ccL); P(cx - 1, ty + 2, 2, 4, '#e8e4d8'); } } break;
        case 'coat': if (!back && !side) { P(cx - 1, ty, 2, th, '#e8e4d8'); P(cx - 2, ty, 1, th, ccD); P(cx + 1, ty, 1, th, ccD); P(cx - 3, ty, 2, 3, ccL); P(cx + 2, ty, 2, 3, ccL); for (let i = 3; i < th; i += 3) P(cx - 3, ty + i, 1, 1, '#d4a838'); } if (back) P(cx, ty + 2, 1, th - 2, ccD); break;
        case 'tunic': P(tx, ty + th - 3, tw, 1, '#5a3a1e'); if (!back) P(cx - 1, ty + th - 3, 2, 1, '#d4a838'); P(cx - 1, ty, 2, 2, ccD); break;
        case 'wrap': for (let i = 0; i < th - 2; i++) P(tx + Math.round(i * (tw - 2) / (th - 2)), ty + i, 2, 1, cc); P(tx, ty + th - 3, tw, 2, ccD); break;
        case 'plate': { const pl = '#8a8e98', pd = '#5a5e68'; P(tx, ty, tw, th, pl); P(tx, ty + th - 3, tw, 1, pd); P(tx - (side ? 0 : 1), ty, side ? 3 : tw + 2, 3, '#a8acb6'); if (!back && !side) { P(cx - 1, ty + 3, 2, th - 5, pd); for (const rx of [tx + 1, tx + tw - 2]) P(rx, ty + 4, 1, 1, '#d8dce4'); } P(tx, ty + th - 2, tw, 1, '#4a2e1a'); break; }
        case 'leather': P(tx, ty, tw, th, cc); if (!back) { for (let i = 0; i < th - 2; i++) P(tx + Math.round(i * (tw - 1) / (th - 2)), ty + i, 1, 1, '#3a2414'); P(tx + 1, ty + 5, tw - 2, 1, ccD); P(tx + 1, ty + 8, tw - 2, 1, ccD); } break;
        case 'rags': P(tx + 1, ty + 3, 2, 2, cc); P(tx + tw - 3, ty + 6, 2, 3, ccD); P(tx + 2, ty + 8, 1, 1, '#5a4632'); break;
      }
      if (lk.clothes !== 'tunic' && lk.clothes !== 'wrap') P(tx, ty + th - 2, tw, 1, '#4a2e1a');
      if (lk.clothes !== 'tunic' && lk.clothes !== 'wrap' && !back && !side) P(cx - 1, ty + th - 2, 2, 1, '#c8a030');
      if (curvy) {
        if ((lk.clothes === 'vest' || lk.clothes === 'wrap') && !back) P(tx + (side ? 1 : lk.clothes === 'vest' ? 2 : 0), ty + 3, tw - (side ? 1 : lk.clothes === 'vest' ? 4 : 0), 4, lk.clothes === 'vest' ? '#e8e4d8' : cc); // chest wrap under open clothes
        const tone = (i) => lk.clothes === 'shirt' ? (i % 2 ? cc : '#e8e4d8') : lk.clothes === 'vest' ? '#e8e4d8' : lk.clothes === 'rags' ? '#8a7552' : lk.clothes === 'plate' ? '#8a8e98' : cc;
        if (side) { for (let i = 3; i < 7; i++) { const w = bust + (i === 4 || i === 5 ? 1 : 0); P(tx + tw, ty + i, w, 1, tone(i)); } P(tx + tw - 1, ty + 7, bust + 1, 1, 'rgba(20,10,10,.35)'); P(tx + tw - 1, ty + 3, 1, 1, 'rgba(255,255,255,.3)'); if (!L.belly) C.clearRect(tx, ty + 7, 1, 2); }
        else {
          if (!L.belly) for (const wx of [tx, tx + tw - 1]) C.clearRect(wx, ty + 7, 1, Math.max(2, th - 9)); // waist
          if (!back) { const w = Math.floor((tw - 1) / 2), l = tx + (tw - 1 - w * 2 >> 1), r = l + w + 1; // two soft shapes: light on top, shadow below
            const base = lk.clothes === 'shirt' ? '#e8e4d8' : lk.clothes === 'coat' ? cc : tone(4), dk = shade(base, -0.42), hi = shade(base, 0.22), n = bust + 2;
            for (const bx0 of [l, r]) { P(bx0, ty + 3, w, n - 1, base); P(bx0 + 1, ty + 3, Math.max(1, w - 2), 1, hi); if (lk.clothes === 'shirt') P(bx0, ty + 4, w, 1, cc); P(bx0, ty + 2 + n, w, 1, dk); }
            P(l + w, ty + 3, 1, n, dk); P(l, ty + 2 + n, 1, 1, base); P(r + w - 1, ty + 2 + n, 1, 1, base); }
        }
      } }
      if (PB) {
        PB.at.torso = PB.at.torsoB = [cx, ty + th / 2]; PB.at.neck = [cx, ty - 1]; const rim = shade(skin, 0.3);
        if (cutAt.neck || cutAt.head) { P(cx - 2, ty, 5, 1, rim); P(cx - 1, ty, 3, 1, HOLE); }
        for (const [n, q] of [['armR', shR], ['armL', shL]]) if (cutAt[n]) { const hx0 = side ? cx - 1 : q[0] < cx ? tx : tx + tw - 2; P(hx0 - 1 + (side ? 0 : q[0] < cx ? 1 : 0), q[1] - 1, 3, 4, rim); P(side ? hx0 : q[0] < cx ? tx : tx + tw - 1, q[1], side ? 2 : 1, 2, HOLE); }
        if (cutAt.legL || cutAt.legR) { P(tx, ty + th - 1, tw, 1, shade(legC, 0.35)); P(tx + 1, ty + th, tw - 2, 1, HOLE); }
        part('neck'); P(cx - 1, ty - 2, 3, 3, skin); if (cutAt.neck) { P(cx - 1, ty - 3, 3, 1, HOLE); P(cx - 1, ty - 2, 3, 1, rim); P(cx - 1, ty + 1, 3, 1, HOLE); } part('torso');
      }
      if (!PB) P(cx - 1, ty - 1, 3, 1, skin); // neck
      if (s.race === 'tide') { P(cx - 2, ty - 1, 1, 1, skinD); P(cx + 2, ty - 1, 1, 1, skinD); }
      if (lk.tattoo === 'wave') P(cx - 1 - (side ? 0 : 1), ty - 1, side ? 2 : 4, 1, '#2a5a7a');
      if (lk.acc === 'scarf') { P(tx - (side ? 0 : 1), ty - 1, tw + (side ? 0 : 2), 2, '#b0302a'); P(side ? tx - 1 : tx + tw - 2, ty + 1, 2, 4, '#8a2420'); }
    };
    // seen from behind, a hand in front of the chest is hidden by the body (and both arms are under a coat that lies on the shoulders)
    const inside = (hd) => k && back && (WA.covers(k) || (hd[0] > tx && hd[0] < tx + tw - 1)), underL = inside(lh), underR = inside(rh); if (underL) drawArm(shL, lh, false); if (underR) drawArm(shR, rh, false); if (underL || underR) part('torso');
    drawTorso(); if (k && back) { if (s.bk) part('backW'); else if (g4 || s.gear === 'gear2') part('backT'); WA.over(k); } if (s.stow && back && !O) { if (g4 || s.gear === 'gear2') part('backT'); stowed(); }
    if (rest && !back) tipPt = held(rh[0], rh[1], wA, daggersOther);

    // ---------- head ----------
    const hy = headTop; part('head'); if (PB) PB.at.head = PB.at.headB = [cx, hy + hh / 2];
    const drawHead = () => {
      P(hx, hy, hw, hh, skin); C.clearRect(hx, hy, 1, 1); C.clearRect(hx + hw - 1, hy, 1, 1); C.clearRect(hx, hy + hh - 1, 1, 1); C.clearRect(hx + hw - 1, hy + hh - 1, 1, 1);
      P(hx + hw - 1, hy + 2, 1, hh - 4, skinD);
      if (s.age === 'young') P(hx, hy + hh - 2, hw, 1, null);
      const er = hy + Math.floor(hh * 0.5);
      if (!back) {
        if (!side) { P(hx - 1, er, 1, 2, skinD); P(hx + hw, er, 1, 2, skinD); }
        else P(hx + 1, er, 1, 2, skinD);
        const eyes = side ? [hx + hw - 3] : [hx + 2, hx + hw - 4];
        const tall = lk.face === 'bright' ? 1 : 0, fierce = (g4 && !s.puff) || g2 > .5 || (g3 && p === 'attack' && !s.puff);
        for (const ex of eyes) {
          P(ex, er - tall, side ? 1 : 2, 1, '#1a1410');
          P(ex, er + 1 - tall, 1, 1 + tall, side ? ec : '#f4f0e6'); if (!side) P(ex + 1, er + 1 - tall, 1, 1 + tall, ec);
          if (fem) P(ex + (ex < cx ? -1 : 2), er - tall, 1, 1, '#1a1410');
          if (lk.face === 'weary') P(ex, er + 2, 2, 1, skinD);
        }
        if (fierce) for (const ex of eyes) { const l = ex < cx && !side; P(ex + (l ? -1 : side ? 1 : 2), er - 2, 1, 1, '#1a1410'); P(ex + (l ? 0 : side ? 0 : 1), er - 2, 1, 1, '#1a1410'); P(ex + (l ? 1 : side ? -1 : 0), er - 1, 1, 1, '#1a1410'); P(ex + (l ? -1 : side ? 0 : 2), er + 2, 1, 1, blend(skin, '#ffffff', .5)); } // brows down, cheeks shining
        else if (lk.face === 'sharp') for (const ex of eyes) { P(ex + (ex < cx ? 0 : 1), er - 2, 1, 1, hcD); P(ex + (ex < cx ? 1 : 0), er - 3 + 0, 1, 1, hcD); }
        else if (lk.face === 'stern') for (const ex of eyes) P(ex - (side ? 0 : 0), er - 2, side ? 2 : 3, 1, hcD);
        else for (const ex of eyes) P(ex, er - 2, side ? 1 : 2, 1, shade(hc, -0.1));
        if (lk.face === 'freckles' && !side) { P(hx + 1, er + 2, 1, 1, '#b8743a'); P(hx + 3, er + 3, 1, 1, '#b8743a'); P(hx + hw - 2, er + 2, 1, 1, '#b8743a'); P(hx + hw - 4, er + 3, 1, 1, '#b8743a'); }
        if (side) P(hx + hw, er + 2, 1, 1, skin); else P(cx, er + 2, 1, 1, skinD); // nose
        const mouthY = hy + hh - 2;
        P(side ? hx + hw - 2 : cx - 1, mouthY, side ? 2 : 3, 1, fem ? '#a84a4a' : shade(skin, -0.35));
        if (fierce) { const shout = p === 'attack' || p === 'hurt', mx = side ? hx + hw - 3 : cx - 2, mw = side ? 3 : 5; P(mx, mouthY - (shout ? 1 : 0), mw, shout ? 2 : 1, shout ? '#5a1410' : '#ffffff'); if (shout) P(mx, mouthY - 1, mw, 1, '#ffffff'); else P(mx + 1, mouthY, 1, 1, '#d8c8c0'); } // teeth clenched; a shout when striking
        if (s.age === 'elder' || s.age === 'seasoned') { P(eyes[0] - 1, er + 2, 1, 1, skinD); if (s.age === 'elder' && !side) P(eyes[1] + 2, er + 2, 1, 1, skinD); }
        // scars
        const scc = shade(skin, 0.35), sccD = '#a8584a';
        if (lk.scar === 'eye') { P(eyes[0] + (side ? 0 : 0), er - 3, 1, 6, sccD); }
        if (lk.scar === 'cheek') { const sx = side ? hx + hw - 4 : hx + hw - 3; P(sx, er + 2, 1, 1, sccD); P(sx + 1, er + 3, 1, 1, sccD); P(sx - 1, er + 1, 1, 1, sccD); }
        if (lk.scar === 'cross' && !side) { P(hx + 1, er + 2, 1, 1, sccD); P(hx + 3, er + 2, 1, 1, sccD); P(hx + 2, er + 3, 1, 1, sccD); P(hx + 1, er + 4, 1, 1, sccD); P(hx + 3, er + 4, 1, 1, sccD); }
        if (lk.scar === 'nose') P(side ? hx + hw - 3 : cx - 2, er + 2, side ? 3 : 5, 1, sccD);
        if (lk.scar === 'chin') P(side ? hx + hw - 3 : cx + 1, hy + hh - 1, 1, 1, scc);
        if (lk.tattoo === 'face') { for (const ex of eyes) { P(ex, er + 3, 1, 2, '#2a5a7a'); if (!side) P(ex + 1, er + 3, 1, 2, '#2a5a7a'); } }
        if (s.race === 'tide') { P(side ? hx + 2 : hx + 1, er + 3, 1, 1, skinD); P(side ? hx + 3 : hx + hw - 2, er + 3, 1, 1, skinD); }
        // facial hair
        const bd = lk.beard;
        if (bd === 'stubble') for (let i = 0; i < hw; i += 2) P(hx + i + ((i / 2) % 2), hy + hh - 3 + (i % 4 ? 1 : 0), 1, 1, shade(hc, 0.3));
        if (bd === 'mustache' || bd === 'full') P(side ? hx + hw - 3 : cx - 2, hy + hh - 3, side ? 3 : 5, 1, hc);
        if (bd === 'goatee') { P(side ? hx + hw - 3 : cx - 1, hy + hh - 1, side ? 2 : 3, 2, hc); P(side ? hx + hw - 3 : cx - 1, hy + hh - 3, side ? 3 : 3, 1, hc); }
        if (bd === 'full') { P(hx, er + 2, side ? 1 : 1, hh - (er - hy) - 2, hc); if (!side) P(hx + hw - 1, er + 2, 1, hh - (er - hy) - 2, hc); P(hx + (side ? 2 : 1), hy + hh - 1, hw - (side ? 2 : 2), 2, hc); P(side ? hx + hw - 2 : cx - 1, hy + hh - 2, side ? 1 : 3, 1, shade(skin, -0.35)); }
        if (bd === 'sideburns') { P(hx, er, 1, 4, hc); if (!side) P(hx + hw - 1, er, 1, 4, hc); }
      }
    };
    drawHead();

    if (s.puff && !back) { // cheeks full of air, eyes shut
      const cy = hy + hh - 5; if (side) { P(hx + hw - 2, cy - 1, 4, 5, skin); P(hx + hw - 1, cy - 1, 2, 1, skinL); P(hx + hw - 2, cy + 3, 4, 1, skinD); } else { P(hx - 2, cy, 4, 4, skin); P(hx + hw - 2, cy, 4, 4, skin); P(hx - 1, cy, 2, 1, skinL); P(hx + hw - 1, cy, 2, 1, skinL); P(hx - 2, cy + 3, 4, 1, skinD); P(hx + hw - 2, cy + 3, 4, 1, skinD); P(cx - 1, cy + 2, 2, 2, '#5a1c14'); }
      const er = hy + Math.floor(hh * 0.5); for (const ex of side ? [hx + hw - 4] : [hx + 2, hx + hw - 5]) { P(ex, er - 2, 3, 4, skin); P(ex, er, 3, 1, '#1a1410'); P(ex + 1, er - 1, 1, 1, skinD); } }
    // race head features before hair where needed
    if (s.race === 'pelt') { // ears
      const ex = side ? [hx + 1] : [hx, hx + hw - 2];
      for (const e of ex) { P(e, hy - 3, 2, 3, hc); P(e + (side ? 0 : (e < cx ? 0 : 1)), hy - 4, 1, 1, hc); P(e + (e < cx ? 1 : 0), hy - 2, 1, 2, back ? hc : '#e8a0a0'); }
      if (!back) P(side ? hx + hw : cx, hy + Math.floor(hh * 0.5) + 2, 1, 1, '#2a1a14');
    }

    // ---------- hair ----------
    const flat = !!k && WA.hides(k); // a hat presses down what stands up on the head
    const drawHair = () => {
      if (hs === 'bald') { P(hx + 2, hy + 1, 2, 1, skinL); return; }
      if (hs === 'buzz') { for (let i = 0; i < hw; i++) P(hx + i, hy + (i % 2), 1, 1, shade(hc, 0.15)); P(hx + 1, hy, hw - 2, 1, hc); if (back) P(hx, hy, hw, hh - 3, shade(hc, 0.2)); return; }
      if (hs === 'mohawk') { if (!flat) { P(cx - 1 + (side ? 0 : 0), hy - 4, side ? 5 : 3, 5, hc); P(cx, hy - 4, 1, 2, hcL); } if (back) P(cx - 1, hy, 3, hh - 2, hc); for (let i = 0; i < hw; i += 2) P(hx + i, hy + 1, 1, 1, shade(skin, -0.15)); return; }
      // cap
      P(hx + 1, hy - 1, hw - 2, 1, hc); P(hx, hy, hw, 2, hc); P(hx + 2, hy - 1, 3, 1, hcL);
      if (back) { P(hx, hy, hw, hh - 2, hc); P(hx + 2, hy + 2, 1, hh - 5, hcD); P(hx + hw - 3, hy + 2, 1, hh - 5, hcD); }
      else if (side) { P(hx, hy, 4, hh - 3, hc); P(hx + 4, hy, hw - 5, 3, hc); P(hx + 2, hy + 3, 1, 3, hcD); }
      else { P(hx, hy, 1, 5, hc); P(hx + hw - 1, hy, 1, 5, hc); }
      switch (hs) {
        case 'short': if (!back && !side) for (let i = 1; i < hw - 1; i += 2) P(hx + i, hy + 2, 1, 1, hc); break;
        case 'spiky': if (!flat) for (let i = 0; i < hw + 2; i += 2) { const h = 2 + (i % 4 ? 1 : 0); P(hx - 1 + i, hy - 1 - h, 1, h, hc); P(hx - 1 + i + 1, hy - h, 1, h - 1, hcD); } P(hx - 1, hy + 1, 1, 2, hc); P(hx + hw, hy + 1, 1, 2, hc); break;
        case 'swept': if (!back) { const n = side ? 3 : Math.ceil(hw * 0.6); for (let i = 0; i < n; i++) P(hx + (side ? hw - 4 + i : i), hy + 2, 1, 2 - Math.floor(i / 3) + (side ? 0 : 1), hc); } break;
        case 'long': P(hx - 1, hy + 1, 2, hh + 3, hc); if (!side) P(hx + hw - 1, hy + 1, 2, hh + 3, hc); if (back) P(hx - 1, hy, hw + 2, hh + 3, hc); P(hx - 1, hy + 3, 1, hh, hcD); break;
        case 'ponytail': if (back) { P(cx - 1, hy + hh - 2, 3, 7, hc); P(cx - 1, hy + 2, 3, 1, '#c84a3a'); } else if (!side) P(hx + 1, hy + 2, 2, 1, hc); break;
        case 'bun': if (flat) { if (side) { P(hx - 2, hy + 4, 3, 4, hc); P(hx - 2, hy + 4, 1, 1, hcL); } else if (back) { P(cx - 2, hy + 4, 5, 4, hc); P(cx - 1, hy + 4, 2, 1, hcL); } break; } P(cx - 2, hy - 4, 4, 3, hc); P(cx - 1, hy - 4, 2, 1, hcL); break;
        case 'braids': if (!side) { for (const bxp of [hx - 1, hx + hw]) for (let i = 0; i < hh + 4; i++) P(bxp, hy + 2 + i, 1, 1, i % 2 ? hcD : hc); } else for (let i = 0; i < hh + 3; i++) P(hx - 1, hy + 2 + i, 1, 1, i % 2 ? hcD : hc); if (back) P(hx, hy, hw, hh - 1, hc); break;
        case 'bob': P(hx - 1, hy + 1, 2, hh - 1, hc); if (!side) P(hx + hw - 1, hy + 1, 2, hh - 1, hc); if (back) P(hx - 1, hy + 1, hw + 2, hh - 1, hc); else P(hx + (side ? 4 : 1), hy + 2, hw - (side ? 5 : 2), 1, hc); P(hx - 1, hy + hh - 1, 2, 1, hcD); break;
        case 'twintail': for (const [px, d] of side ? [[hx - 2, -1]] : [[hx - 3, -1], [hx + hw + 1, 1]]) { P(px + (d < 0 ? 1 : 0), hy + 1, 1, 2, '#c84a3a'); for (let i = 0; i < 11; i++) P(px + (i > 2 && i < 8 && d < 0 ? -1 : 0) + (i > 2 && i < 8 && d > 0 ? 1 : 0), hy + 2 + i, i > 8 ? 1 : 2, 1, i % 4 === 3 ? hcD : hc); } if (!back && !side) { P(hx + 1, hy + 2, 2, 1, hc); P(hx + hw - 3, hy + 2, 2, 1, hc); } break;
        case 'wavy': for (let i = 0; i < hh + 5; i++) { const w = Math.floor(i / 3) % 2; P(hx - 1 - w, hy + 1 + i, 2, 1, i % 3 ? hc : hcD); if (!side) P(hx + hw - 1 + w, hy + 1 + i, 2, 1, i % 3 ? hc : hcD); } if (back) { P(hx - 1, hy, hw + 2, hh + 5, hc); for (let i = 1; i < hh + 4; i += 3) P(hx + (i % 2), hy + i, hw - 1, 1, hcD); } else if (!side) P(hx + 1, hy + 2, 4, 1, hc); break;
        case 'curly': if (!flat) { P(hx + 1, hy - 4, hw - 2, 1, hc); P(hx - 1, hy - 3, hw + 2, 4, hc); P(hx - 2, hy - 2, hw + 4, 5, hc); } if (back) P(hx - 2, hy, hw + 4, hh - 1, hc); else { P(hx - 2, hy + 2, 2, 5, hc); if (!side) P(hx + hw, hy + 2, 2, 5, hc); } if (!flat) for (let i = 0; i < 9; i++) P(hx - 1 + (i * 5) % (hw + 2), hy - 3 + (i * 3) % 5, 1, 1, i % 2 ? hcL : hcD); break;
        case 'wild': if (!flat) { P(hx - 2, hy - 2, hw + 4, 4, hc); for (let i = 0; i < hw + 4; i += 3) P(hx - 2 + i, hy - 3, 2, 1, hc); } P(hx - 2, hy + 2, 2, 5, hc); if (!side) P(hx + hw, hy + 2, 2, 5, hc); P(hx, hy - 2, 3, 1, hcL); if (!back && !side) P(hx + 1, hy + 2, 3, 1, hc); break;
      }
    };
    drawHair();

    if (s.race === 'oni') { const hn = '#f0e6cc', hd = '#c0aa80'; const horn = (x, g) => { P(x, hy - 1, 2, 3, hd); P(x + (g > 0 ? 1 : 0), hy - 4, 2, 3, hn); P(x + g * 2 + (g > 0 ? 1 : 0), hy - 7, 1, 4, hn); }; if (side) { horn(hx + hw - 4, 1); } else { horn(hx, -1); horn(hx + hw - 2, 1); } if (!back) P(side ? hx + hw - 2 : cx - 1, hy + hh - 2, 1, 1, '#fff'); }
    if (s.race === 'seraphim' && !back) { P(side ? hx + hw - 3 : hx + 1, hy + Math.floor(hh * 0.5) + 2, side ? 2 : 1, 2, '#1a1418'); if (!side) P(hx + hw - 2, hy + Math.floor(hh * 0.5) + 2, 1, 2, '#1a1418'); }
    if (s.race === 'tide') { const fx0 = side ? hx + 2 : cx - 1; P(fx0, hy - 3, 2, 3, skinD); P(fx0 + (side ? -1 : 0), hy - 4, 1, 1, skinD); }
    if (s.form === 'leopard') { for (const [a, b] of [[1, 1], [4, 0], [6, 2], [2, 3]]) P(hx + a, hy + b, 1, 1, '#4a2e10'); const ear = side ? [hx + 1] : [hx - 1, hx + hw - 1]; for (const e of ear) { P(e, hy - 3, 2, 4, '#e0a83a'); P(e, hy - 2, 1, 2, '#4a2e10'); } if (!back) { P(side ? hx + hw : cx - 1, hy + hh - 3, side ? 2 : 3, 2, '#f4e0b0'); P(side ? hx + hw + 1 : cx, hy + hh - 4, 1, 1, '#1a1410'); } }
    if (s.race === 'seer' && !back) { const sx = side ? hx + hw - 2 : cx; P(sx, hy + 2, 1, 2, '#1a1410'); P(sx, hy + 3, 1, 1, ec); P(sx - (side ? 0 : 1), hy + 1, side ? 1 : 3, 1, skin); }

    // ---------- accessories ----------
    const er = hy + Math.floor(hh * 0.5);
    switch (lk.acc) {
      case 'bandana': P(hx - 1, hy - 1, hw + 2, 3, '#b0302a'); P(hx + 1, hy, 1, 1, '#f0e0d0'); P(hx + 5, hy, 1, 1, '#f0e0d0'); P(side ? hx - 2 : hx + hw, hy + 1, 2, 3, '#8a2420'); break;
      case 'tricorn': P(hx - 2, hy - 1, hw + 4, 2, '#2a2028'); P(hx, hy - 4, hw, 3, '#2a2028'); P(hx - 3, hy - 3, 2, 2, '#2a2028'); P(hx + hw + 1, hy - 3, 2, 2, '#2a2028'); P(hx - 2, hy, hw + 4, 1, '#d4a838'); break;
      case 'wide': P(hx - 3, hy - 1, hw + 6, 1, '#6a4a2a'); P(hx - 2, hy, hw + 4, 1, '#5a3a1e'); P(hx + 1, hy - 4, hw - 2, 3, '#6a4a2a'); P(hx + 1, hy - 2, hw - 2, 1, '#3a2414'); break;
      case 'headband': P(hx - 1, hy + 1, hw + 2, 1, '#e8e4d8'); P(side ? hx - 2 : hx + hw, hy + 1, 2, 3, '#e8e4d8'); break;
      case 'goggles': P(hx - 1, hy + 1, hw + 2, 1, '#3a2a1e'); if (!back) { P(hx + 1, hy, 3, 3, '#8a6a32'); P(hx + 2, hy + 1, 1, 1, '#8ad0e0'); if (!side) { P(hx + hw - 4, hy, 3, 3, '#8a6a32'); P(hx + hw - 3, hy + 1, 1, 1, '#8ad0e0'); } } break;
      case 'patch': if (!back) { const ex = side ? hx + hw - 3 : hx + 2; P(ex, er - 1, side ? 2 : 2, 3, '#1a1410'); } P(hx - (side ? 0 : 0), er - 3, hw, 1, '#1a1410'); break;
      case 'helm': P(hx - 1, hy - 2, hw + 2, 4, '#8a8e98'); P(hx - 1, hy + 1, hw + 2, 1, '#5a5e68'); P(hx + 1, hy - 2, 3, 1, '#c8ccd4'); if (!back && !side) P(cx - 1, hy + 2, 2, 3, '#8a8e98'); break;
      case 'earring': if (!back) P(side ? hx + 1 : hx + hw, er + 2, 1, 1, '#f0c838'); break;
    }

    if (k) WA.head(k);
    if (PB && (cutAt.head || cutAt.neck)) { P(cx - 2, hy + hh, 4, 1, HOLE); P(cx - 2, hy + hh - 1, 4, 1, skinL); }
    if (luna && back) part(g4 ? 'backT' : 'torso');
    if (luna && back && s.flame !== 0) flameAt(cx, torsoTop + 6, 1);
    // ---------- arms & weapon ----------
    if (!back && !side) drawArm(shL, lh, false);
    if (back && !underL) { drawArm(shL, lh, false); }
    if (!underR) drawArm(shR, rh, false);
    if (!back && !side && kind !== 'daggers' && kind !== 'knuckles') {} // other hand already drawn
    if (side && (ps.l)) drawArm(shL, lh, false);
    if (kind === 'katana3' && !back) mouth();
    part('handR');
    if (!back && !rest) tipPt = held(rh[0], rh[1], wAng, daggersOther);

    if (PB) { C = body; return { flip: dir === 3 }; }
    return finish(tipPt);
  }
  // the character on canvases: the body, and the sparks if there are any. Only the part with something on it is taken, and it lies two pixels from the corner (an empty edge, for pictures that are stretched)
  function lay1(n, q, line, flip) {
    let x0 = Math.max(0, q.x0 - 1), x1 = Math.min(W2, q.x1 + 1); if (flip) [x0, x1] = [W2 - x1, W2 - x0]; const y0 = Math.max(0, q.y0 - 1), y1 = Math.min(H2, q.y1 + 1), w = Math.max(0, x1 - x0), h = Math.max(0, y1 - y0), g = w <= FITS[0] - 4 && h <= FITS[1] - 4 ? small[n] : large[n], was = g.was || [0, 0];
    if (was[0] > w || was[1] > h) g.clearRect(0, 0, was[0] + 2, was[1] + 2); g.was = [w, h]; if (w && h) { develop(q, film32, line, flip, 1); g.putImageData(film, 2 - x0, 2 - y0, x0, y0, w, h); for (let y = y0; y < y1; y++) film32.fill(0, y * W2 + x0, y * W2 + x1); } // the film is left empty for the next one
    return { g, c: g.canvas, x0, y0, w, h };
  }
  const show = (R, flip) => (R.sparks ? [lay1(0, body, !R.small, flip), lay1(1, glow, false, flip)] : [lay1(0, body, !R.small, flip)]);
  // puts the character that was just painted on a canvas. o = { x, y, s }: the corner of its 48x64 sheet, and the scale
  function place(ctx, R, o = {}) {
    const { big, bow, legTop } = R, os = (o.s || 1) * big, dx = (o.x || 0) - (big - 1) * 24 * (o.s || 1), dy = (o.y || 0) - (big - 1) * 61 * (o.s || 1), layers = show(R); // giants grow from their feet
    ctx.save(); ctx.imageSmoothingEnabled = false; if (R.flip) { ctx.translate(dx + W * os, dy); ctx.scale(-1, 1); } else ctx.translate(dx, dy);
    for (const q of layers) { if (!q.w || !q.h) continue;
      if (bow) for (let i = 0; i < q.h; i++) { const y = q.y0 + i - MT, o2 = Math.round(bow * Math.max(0, Math.min(1.25, (legTop + 1 - y) / 28)) ** 1.25); ctx.drawImage(q.c, 0, i + 2, q.w + 4, 1, (o2 - MX + q.x0 - 2) * os, y * os, (q.w + 4) * os, os > 1 ? Math.ceil(os) : 1); }
      else ctx.drawImage(q.c, 0, 0, q.w + 4, q.h + 4, (q.x0 - 2 - MX) * os, (q.y0 - 2 - MT) * os, (q.w + 4) * os, (q.h + 4) * os); }
    ctx.restore();
  }
  function draw(ctx, s, o = {}) { const R = paint(s, o); place(ctx, R, o); return R; }
  // the same, straight on the screen with the feet at x, y: only for a character that is not turned, stretched or half made of sparks (then: false, and it has to pass through a canvas of its own)
  function stand(ctx, R, x, y, tint, alpha) {
    if (R.small) { x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; }
    if (R.big !== 1 || R.bow || (R.sparks && (tint || alpha != null))) return false;
    const L = show(R, R.flip); if (tint) { const { g, w, h } = L[0]; g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(2, 2, w, h); g.globalCompositeOperation = 'source-over'; }
    const g = ctx.globalAlpha; if (alpha != null) ctx.globalAlpha = alpha;
    for (const q of L) if (q.w && q.h) ctx.drawImage(q.c, 2, 2, q.w, q.h, x - 24 - MX + q.x0, y - 61 - MT + q.y0, q.w, q.h);
    ctx.globalAlpha = g; return true;
  }

  // every part on its own canvas, in drawing order, with its center (at). pool: 0 or 1, so that two sets can live together
  function parts(s, o = {}, pool = 0) {
    PB = { all: POOL[pool], used: {}, order: [], at: {} }; const q = PB;
    try { const r = paint(s, o); return { flip: r.flip, sh: q.sh, hip: q.hip, look: q.look, big: s.race === 'titan' && !o.flat ? 1.4 : 1, list: q.order.map((n) => { const v = q.all[n]; return { n, at: q.at[n] || q.at[n.replace('B', '')] || [24, 40], get c() { return v.c; }, get x() { return v.x; }, get px() { return v.px; } }; }) }; }
    finally { PB = null; C = body; }
  }

  // ---------- icons (9x9 bitmaps) ----------
  // ---------- running legs ----------
  // one full stride of a leg in 8 drawings: [thigh, knee] in degrees (thigh + = forward, knee = how much the shin folds back).
  // contact, weight, under the body, push, toe off, heel up, knee through, reach
  const STRIDE = [[34, 10], [20, 28], [0, 14], [-20, 6], [-34, 30], [-16, 92], [22, 96], [46, 52]];
  const stride = (c) => { const x = ((c % 1) + 1) % 1 * 8, i = Math.floor(x), k = x - i, a = STRIDE[i], b = STRIDE[(i + 1) % 8]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };

  const PAL = { c: '#8a5a32', d: '#4a2e1a', k: '#1a1410', g: '#d8b04a', G: '#9a7428', w: '#efe6d0', r: '#c0392b', R: '#7a1e1a', b: '#5a8ac8', B: '#2a4a7a', n: '#8a5a32', N: '#4a2e1a', s: '#c8ccd4', S: '#7a7e88', e: '#4a9a4a', o: '#e08a2a', y: '#f0d040', p: '#e0cc98', t: '#f8ecd4' };
  const ICONS = {
    heart: ['.kk...kk.', 'krrk.krrk', 'krwrkrrrk', 'krrrrrrrk', 'krrrrrrRk', '.krrrrRk.', '..krrRk..', '...kRk...', '....k....'],
    shambles: ['.kkkk....', 'k....k...', 'k...kkk..', 'k....k...', '.........', '...w....w', '..www...w', '...w....w', '....wwww.'],
    wind: ['.........', '..bbbbb..', '.......b.', 'bbbbbbbb.', '.........', 'bbbbbbbbb', '........b', '..bbbbbb.', '.........'],
    fist: ['.........', '.kkkkkkk.', 'kpkpkpkpk', 'kpkpkpkpk', 'kpppppppk', 'kkkkppppk', 'kpppkpppk', '.kpppppk.', '..kkkkk..'],
    boot: ['...kkkk..', '...knnk..', '...knnk..', '...knnk..', '...knnk..', '..knnnk..', '.knnnnkk.', 'knnnnnnnk', 'kkkkkkkkk'],
    gear: ['....s....', '.s.sss.s.', '..sssss..', '.sssSsss.', 'sssS.Ssss', '.sssSsss.', '..sssss..', '.s.sss.s.', '....s....'],
    flame: ['....o....', '...oo....', '...ooo.o.', '..oyoo.o.', '.ooyyooo.', '.oyyyyoo.', 'ooyywyyoo', '.oyywyyo.', '..ooooo..'],
    mask: ['..kkkkk..', '.kpppppk.', 'kpppppppk', 'kpkkpkkpk', 'kpppppppk', 'kpppppppk', '.kppkppk.', '..kpppk..', '...kkk...'],
    race: ['...kkk...', '..kpppk..', '..kpppk..', '...kkk...', '..kbbbk..', '.kbbbbbk.', '.kbbbbbk.', '.kbbbbbk.', '.kkkkkkk.'],
    anchor: ['...ggg...', '...g.g...', '...ggg...', '.ggggggg.', '....g....', 'g...g...g', 'gg..g..gg', '.ggggggg.', '...ggg...'],
    wheel: ['....n....', '.n.nnn.n.', '..n.n.n..', '.nn.n.nn.', 'nnnnGnnnn', '.nn.n.nn.', '..n.n.n..', '.n.nnn.n.', '....n....'],
    fistI: ['.........', '.kkkkkkk.', 'kpkpkpkpk', 'kpkpkpkpk', 'kpppppppk', 'kkkkppppk', 'kpppkpppk', '.kpppppk.', '..kkkkk..'],
    sword: ['........s', '.......sw', '......sw.', '.....sw..', '....sw...', '.g.sw....', '..gg.....', '.nng.....', 'nn..g....'],
    scroll: ['.kkkkkkk.', 'kpppppppk', '.kpnnnpk.', '.kpppppk.', '.kpnnnpk.', '.kpppppk.', '.kpnnpk..', 'kpppppppk', '.kkkkkkk.'],
    mirror: ['..ggggg..', '.gbbbbwg.', 'gbbbbbwbg', 'gbbbbbbbg', 'gbbbbbbbg', '.gbbbbbg.', '..ggggg..', '....n....', '...nnn...'],
    chest: ['.........', '.nnnnnnn.', 'nNNNNNNNn', 'nnnnnnnnn', 'ggggygggg', 'nnnnynnnn', 'nnnnnnnnn', 'nNNNNNNNn', '.........'],
    flag: ['k........', 'krrrrr...', 'krwrwrr..', 'krrwrrrr.', 'krwrwrr..', 'krrrrr...', 'k........', 'k........', 'k........'],
    lock: ['..kkkkk..', '.k.....k.', '.k.....k.', 'kgggggggk', 'kgggkgggk', 'kgggkgggk', 'kgggggggk', 'kkkkkkkkk', '.........'],
    none: ['..SSSSS..', '.S.....S.', 'S.......S', 'S.......S', 'S.......S', 'S.......S', 'S.......S', '.S.....S.', '..SSSSS..'],
    medkit: ['.........', '...kkk...', 'kkkkkkkkk', 'kwwwrwwwk', 'kwwrrrwwk', 'kwwwrwwwk', 'kwwwwwwwk', 'kkkkkkkkk', '.........'],
    compass: ['..ggggg..', '.gwwwwwg.', 'gwwwrwwwg', 'gwwwrwwwg', 'gwwwkwwwg', 'gwwwbwwwg', 'gwwwbwwwg', '.gwwwwwg.', '..ggggg..'],
    repair: ['.SS......', 'SssS.....', 'SsssS....', '.SssS....', '..SnN....', '...nN....', '....nN...', '.....nN..', '......nN.'],
    needle: ['..bbbbb..', '.bwbbbbb.', 'bwbbrbbbb', 'bbbbrbbbb', 'bbbbsbbbb', '.bbbbbbb.', '..bbbbb..', '.ggggggg.', '..nnnnn..'],
    shell: ['....pp...', '...pppp..', '..ppnppp.', '.ppnnpppo', '.pnppnpp.', 'ppnppnpp.', 'pppnnppp.', '.pppppp..', '..oooo...'],
    map: ['ppppppp..', 'pnpppppp.', 'ppprrppp.', 'pppprpnp.', '.ppppppp.', 'pppprppp.', 'ppprrrpp.', 'pppprppp.', '.ppppppp.'],
    bandana: ['.........', '..ccccc..', '.ccwcccc.', 'cccccwccc', 'ccccccccc', 'dd.....dd', 'd.......d', '.........', '.........'],
    hat: ['...ddd...', '..ddddd..', '..ddddd..', '..ggggg..', 'ccccccccc', '.ccccccc.', '.........', '.........', '.........'],
    helm: ['...sss...', '..sssss..', '.sssssss.', '.sSsssSs.', '.s.....s.', '.s.....s.', '.........', '.........', '.........'],
    goggles: ['.........', '.........', 'nnnnnnnnn', '.ggg.ggg.', 'gbbgngbbg', '.ggg.ggg.', '.........', '.........', '.........'],
    shirt: ['.cc...cc.', 'ccccccccc', 'ccccccccc', '.ccccccc.', '.ccccccc.', '.ccccccc.', '.ccccccc.', '.ddddddd.', '.........'],
    striped: ['.cc...cc.', 'ccccccccc', 'ddddddddd', '.ccccccc.', '.ddddddd.', '.ccccccc.', '.ddddddd.', '.ccccccc.', '.........'],
    tee: ['.cc...cc.', 'ccccccccc', 'ccccwcccc', '.ccwcwwc.', '.cwccccc.', '.ccccccc.', '.ccccccc.', '.ddddddd.', '.........'],
    vest: ['.cc...cc.', '.ccc.ccc.', '..cc.cc..', '.ccc.ccc.', '.ccg.gcc.', '.ccc.ccc.', '.ccg.gcc.', '.ddd.ddd.', '.........'],
    tunic: ['.cc...cc.', 'cccw.wccc', 'ccccwcccc', '.ccccccc.', '.ddgdddd.', '.ccccccc.', 'ccccccccc', 'ccccccccc', '.........'],
    wraps: ['.........', '..ccc....', '.cccccd..', '.cdccccc.', '.cccdccc.', '.cdccccc.', '.cccccdc.', '.eeeeeee.', '..ee.....'],
    rags: ['.cc...cc.', 'cccc.cccc', '.cccccccc', '.cccceec.', '.dcccccc.', '..ccccdc.', '.ccc.ccc.', '.c.c..cc.', '.........'],
    hoodie: ['..ddddd..', '.dd...dd.', 'ccdd.ddcc', 'cccdwdccc', '.cccwwcc.', '.ccccccc.', '.cdddddc.', '.cdddddc.', '.........'],
    jacket: ['.cc...cc.', 'cccdwdccc', 'cccdwdccc', '.ccdwdcc.', '.ccdwdcc.', '.ccdwdcc.', '.dddwddd.', '.........', '.........'],
    plumed: ['......opo', '..ddd.p..', '..dddop..', '..ddddd..', '..ggggg..', 'ccccccccc', '.ccccccc.', '.........', '.........'],
    lamphat: ['..ddddd..', '..ddgdd..', '..dgygd..', '..dgyyg..', '..ggggg..', 'ccccccccc', '.ccccccc.', '.........', '.........'],
    coat: ['.cc...cc.', 'cccwwwccc', 'ccdwwwdcc', 'ccdwwwdcc', '.cdwwwdc.', '.cdgggdc.', '.cd...dc.', '.cd...dc.', '.dd...dd.'],
    plate: ['.ss...ss.', 'sSsssssSs', 'sssSSSsss', '.sssssss.', '.sSsssSs.', '.sssssss.', '.SSSSSSS.', '.s.....s.', '.........'],
    legs: ['.ccccccc.', '.ccccccc.', '.ccc.ccc.', '.ccc.ccc.', '.ccc.ccc.', '.ccc.ccc.', '.ccc.ccc.', '.ddd.ddd.', '.........'],
    boots: ['.........', '.cc...cc.', '.cc...cc.', '.cc...cc.', '.cc...cc.', '.ccd..ccd', 'cccd.cccd', 'dddd.dddd', '.........'],
    ring: ['.........', '...rrr...', '..ggggg..', '.gg...gg.', '.g.....g.', '.g.....g.', '.gg...gg.', '..ggggg..', '.........'],
    charm: ['....g....', '...g.g...', '....g....', '...ccc...', '..ccwcc..', '..ccccc..', '..ccccc..', '...ccc...', '.........'],
    feather: ['.......w.', '......ww.', '.....wws.', '....wws..', '...wws...', '..wws....', '.wws.....', '.s.......', 's........'],
    glasses: ['.........', '.........', '.ggg.ggg.', 'gbwgggbwg', 'gbbg.gbbg', 'gbbg.gbbg', '.ggg.ggg.', '.........', '.........'],
    halfmask: ['.........', '.........', 'n.ccccc.n', 'ncccccccn', 'cdddddddc', 'cdwdwdwdc', '.cdddddc.', '..ccccc..', '.........'],
    glove: ['...cc....', '.c.cc.c..', '.c.cc.c.c', '.cccccc.c', '.ccccccc.', '.cccccc..', '..cccc...', '..llll...', '..dddd...'],
    shorts: ['.........', '.ccccccc.', '.ccccccc.', '.ccc.ccc.', '.ccc.ccc.', '.ddd.ddd.', '.........', '.........', '.........'],
    potion: ['...nnn...', '...www...', '...w.w...', '..wcccw..', '.wcccccw.', '.wcwcccw.', '.wcccccw.', '..wwwww..', '.........'],
    jet_pistol: ['.........', 'r.r...kkk', '.....kwpk', 'rrkkkkppk', 'RpppppppR', 'rrkkkkppk', '.....kppk', 'r.r...kkk', '.........'],
    jet_gatling: ['r.kkk..r.', 'ppwk.kkk.', '.kkkppwk.', 'r..r.kkk.', '.kkkk.r.r', 'ppppwkkk.', '.kkkkppwk', 'r..r..kkk', '.r..r....'],
    jet_bazooka: ['r.r..p.p.', '.kkk.pppk', 'rppppppwk', '.kkk.pppk', 'r.r..kkk.', '.kkk.pppk', 'rppppppwk', '.kkk.pppk', 'r.r..p.p.'],
    g3_gun: ['....k.k.k', '...kkkkkk', '...kwwkkk', '...kwkkkk', '...kkkkkk', '...kkkkkk', '..p.kkkk.', '.pp......', 'pp.......'],
    g3_grizzly: ['.....kkk.', '....kwkkk', 'ppkkkkkkk', '....kkkkk', '.....kkk.', '....kwkkk', 'ppkkkkkkk', '....kkkkk', '.....kkk.'],
    g3_roc: ['..o.r.o..', '.oy.oyokk', 'royokkkkk', '.oykwwkkk', 'oyokwkkkr', 'royokkkrk', '.oyokkkk.', 'r.oyoo...', '..r.o.r..'],
    hybrid: ['.y.....y.', 'yky...yky', 'yyyyyyyyy', 'ykyykyyky', 'yrkyykrky', 'yyykkkyyy', 'wwwwkwwww', '.wkwwwkw.', '..wwwww..'],
    q_air: ['....w....', '.w..b..w.', '..b.w.b..', '...www...', 'wbwwewwbw', '...www...', '..b.w.b..', '.w..b..w.', '....w....'],
    q_punch: ['.....b...', '.kkkk.b..', 'kssssk.b.', 'ksksskb.w', 'kssssk.bw', 'ksssskb.w', '.kkkk.b..', '.....b...', '.........'],
    dragon: ['w.......w', 'wk.....kw', '.kk.k.kk.', '..kkkkk..', '.kkkkkkk.', '.kykkkyk.', 'b.kkkkk.b', '.bwkkkwb.', '..bbbbb..'],
    azure: ['w..w.w..w', '.ww...ww.', '..kkkkk..', '.kkkkkkk.', 'kkykkkykk', '.kkkkkkk.', 'b.kkkkk.b', '.b.www.b.', 'b..b.b..b'],
    az_boro: ['kk.......', 'kwkk...rr', 'kkkkrryyr', 'kkryywwyy', 'bbwwwwwww', 'kkryywwyy', 'kkkkrryyr', 'kwkk...rr', 'kk.......'],
    az_kaifu: ['.ww...ww.', '...w....w', 'b...w....', '.b..ww...', '..b..w..w', '.b..ww...', 'b...w....', '...w....w', '.ww...ww.'],
    az_tatsu: ['bbbbbbbbb', '.wwwwwww.', 'b.......b', '.bbbbbb..', '..wwwww..', '...bbbb..', '...www...', '....bb...', '....w....'],
    dz_bagua: ['w..w..w..', '.w..w..wb', '..w..w..w', 'b..wkkw..', '.bbkssk..', 'bbbksskbb', '.bbkkkb..', 'b.bb..b..', '.........'],
    dz_twist: ['..wwwww..', 'bb.....w.', '..kkkk..w', '.k....k.w', 'k..bb..k.', 'k.b..b.kk', '.k....b.k', '..kkkk..k', '.......kk'],
    dz_breath: ['kk.......', 'kwk....r.', 'kkkk.ryyr', 'kk..ryywr', '...rywwyr', 'kk..ryywr', 'kkkk.ryyr', 'kwk....r.', 'kk.......'],
    sz_bagua: ['......ww.', 'bb...wwb.', '..bbwwb..', 'bbbwwkk..', '...kssk.b', 'bbbksskbw', '..bbkk.b.', 'bb..b....', '.........'],
    sz_crush: ['....w....', '..b.w.b..', '.b.kkk.b.', '..kssk...', 'wwksskwww', '..kssk...', '.b.kkk.b.', '..b.w.b..', '....w....'],
    sz_wave: ['..bbbbb..', '.b.....b.', 'b..www..b', 'b.w.k.w.b', 'b.w.k.w.b', 'b.wk.kw.b', '.b.www.b.', '..bbbbb..', '.........'],
    fruit_seiryu: ['.....ke..', '....kk...', '..cwccc..', '.cwdcdcd.', 'cwcdccddc', 'ccdccdccd', 'cdccdccdc', '.dccdcdd.', '..cdddc..'],
    q_slam: ['..kk.kk..', '..ks.sk..', '..ks.sk..', '..kk.kk..', '.b.....b.', 'b..w.w..b', 'nnnknknnn', '.nknnnkn.', 'n..n.n..n'],
    nk_pounce: ['......y..', '....yy.y.', '..kk..y.y', '.kppk..y.', '.kpppk...', 'kkpppkkk.', 'kpkkpppk.', 'k..k.kkk.', '........y'],
    nk_barrage: ['y..y..y..', '.y..y..y.', '..y..y..y', 'w..w..w..', '.w..w..w.', '..w..w..w', 'y..y..y..', '.y..y..y.', '..y..y..y'],
    nk_bite: ['w.w.w.w.w', 'wywywywyw', '.y.y.y.y.', '.........', '..rrrrr..', '.........', '.y.y.y.y.', 'wywywywyw', 'w.w.w.w.w'],
    n_rocket: ['.....www.', '....wkkkw', 'y..wkpwpk', '.yywkpppk', 'yyyywkkk.', '.ywwyyw..', 'yyw.y.w..', 'yy..yy...', 'y....y...'],
    n_gatling: ['.kkk..y..', 'wwpk.kkk.', '.kkkwwpk.', 'y..y.kkk.', '.kkkk....', 'wwwwpk..y', '.kkkk.kkk', '..y.wwwpk', 'y.....kkk'],
    n_bajrang: ['wwwwwwwww', '.kkkkkkk.', 'kkkkkkkkk', 'kwkwkwkwk', 'krkrkrkrk', 'kkkkkkkkk', '.kkkkkkk.', 'y..y.y..y', '.y..p..y.'],
    n_whip: ['..yyyyy..', '.y.....y.', 'y..kk...y', 'y..kpwwww', '....kppp.', '.....kkpp', 'y......kk', '.y..kkkkk', '..yyknnnk'],
    n_stamp: ['...wpw...', '...wpw...', '..kkkkk..', '.kppppnk.', '.kpppnnk.', 'kknnnnnkk', 'kwwwwwwwk', 'y..y.y..y', '.y..y..y.'],
    n_cymbal: ['.k.....k.', 'kpk.y.kpk', 'kppk.kppk', 'kppkykppk', 'kppk.kppk', 'kppkykppk', 'kppk.kppk', 'kpk.y.kpk', '.k.....k.'],
    n_mole: ['...kkk...', '..kpwpk..', '..kpppk..', '...kpk...', 'yy.kpk.yy', 'nnnkpknnn', 'nnnnnnnnn', 'nkkkknnnn', 'nnnnnnnnn'],
    n_bolt: ['.....yyy.', '....yyy..', '...yyy...', '..yyyyyy.', '....yyy..', '...yyy...', '..yyy....', '.yy......', 'y........'],
    n_gigant: ['.wwwww...', '.wkwkw...', '.wwwww...', 'ppwwwpp..', 'p.www.p..', '..www....', '..w.w..w.', '.ww.ww.p.', '.........'],
    gear5: ['..w.w.w..', '.w.www.w.', 'w.wwwww.w', 'w.wkwkw.w', '..wwwww..', '.w.kkk.w.', '..wwwww..', '.ww.p.ww.', '..w...w..'],
    sn_culverin: ['kk.......', 'kpk......', '.kpk.kkk.', '..kpkkpwk', '...kpkppk', '....kkkk.', '......r..', '.......r.', '.........'],
    sn_mamba: ['kkk...kkk', 'kwpk.kpwk', '.kkpkpkk.', '...kpk...', 'kkkpkpkkk', 'kwpk.kpwk', '.kk...kk.', '....r....', '..r...r..'],
    sn_cobra: ['..kkkkk..', '.kpppppk.', 'kprwpwrpk', 'kpppppppk', '.kpkkkpk.', '..kpppk..', '...kpk...', '..kpk....', '.kpk.....'],
    snakeman: ['..k.k.k..', '..kkkkk..', '..kpppk..', '...kpk...', 'kkkpppkkk', 'k..kpk..k', '...kkk...', '..k...k..', '.kk...kk.'],
    bm_kong: ['....kkkk.', '.kkkpppwk', 'kpkpkpppk', 'krkrkpkpk', 'krkrkpppk', 'krkrkpkpk', 'kpkpkpppk', '.kkkpppk.', '....kkkk.'],
    bm_organ: ['r.kkkkk..', '..rrkpwk.', 'r.kkkkkk.', '..kkkkkkk', 'r.rrrkpwk', '..kkkkkkk', 'r.kkkkkk.', '..rrkpwk.', 'r.kkkkk..'],
    bm_king: ['...kkkkk.', '..kpppppk', 'r.kpwpppk', 'kkkppkkpk', 'pppppppkk', 'kkkppkkpk', 'r.kpppppk', '..kpppppk', '...kkkkk.'],
    bounceman: ['...kkk...', '.k.kpk.k.', 'kkkkpkkkk', 'kpkpppkpk', 'kkkpppkkk', '..kpppk..', '..kkkkk..', '..kk.kk..', '..k...k..'],
    gear3: ['..kkkkk..', '.kpkpkpk.', 'kpkpkpkpk', 'kpkpkpkpk', 'kpppppppk', 'kppkkkkpk', 'kpppppwpk', '.kpppppk.', '..kkkkk..'],
    gear2: ['.w.....w.', 'w.w.k.w.w', '..krrrk..', 'w.rkrkr.w', '..rrrrr..', '.krwwwrk.', 'w.krrrk.w', '.w.kkk.w.', 'w.w...w.w'],
    gum_pistol: ['.........', '......kkk', '.....kwpk', 'kkkkkkppk', 'pppppppRk', 'kkkkkkppk', '.....kppk', '......kkk', '.........'],
    gum_gatling: ['.kkk..y..', 'ppwk....y', '.kkk.kkk.', '..y.ppwk.', '.kkk.kkk.', 'ppwk....y', '.kkk.kkk.', '.y..ppwk.', '.....kkk.'],
    gum_bazooka: ['.....p.p.', 'kkkk.pppk', 'pppppppwk', 'kkkk.pppk', '.....kkk.', 'kkkk.pppk', 'pppppppwk', 'kkkk.pppk', '.....p.p.'],
    bara_fist: ['.........', '.....kkk.', 'kk..kwwpk', '.kkkkwwpk', 'krrr.wwpk', 'krrr.pppk', '.kkkkppkk', 'kk..kkkk.', '.........'],
    bara_split: ['...kkk...', '..kppk...', '...kk....', '.........', 'pk.krrk.k', 'k..krrk.p', '.........', '.bk...kb.', 'kk.....kk'],
    bara_fest: ['p..y..y..', '..kkk..pp', 'y.kppk...', '....k..y.', 'pp.krrk..', '.y.krrk.p', '......y..', '.bb..bb.y', 'kk.y..kk.'],
    fruit_bara: ['....ke...', '..cckcc..', '.c.ccc.c.', 'cc.....cc', '.ccc.ccc.', 'cc.....cc', '.c.ccc.c.', '..cc.cc..', '.........'],
    fruit_gomu: ['.....kke.', '....k....', '..cdcc...', '.cdccdc..', '.ccdccc..', '..cccdc..', '.dccdccc.', '.ccdcccd.', '..ccccc..'],
    fruit_suna: ['..eke....', '...k.....', '.ccccccc.', '..cdcdc..', '...cdc...', '....c....', '...cwc...', '..cwcdc..', '.ccccccc.'],
    fruit_hie: ['....k..e.', '....ke...', '..w.c.w..', '..cwcwc..', 'w.cccdc.w', '.cwcdcwc.', '..cdcwc..', '...cdc...', '....c....'],
    fruit_mera: ['......ke.', '.....k...', '....cy...', '...ccy...', '..cycyc..', '.ccyywcc.', '.cdywydc.', '..cdydc..', '...ddd...'],
    fruit_goro: ['..e......', '..kk.....', '...cccc..', '..cwcc...', '.cwcd....', '.cccccc..', '...dcwc..', '..dcw....', '..dc.....'],
    fruit_gura: ['....ek...', '....k....', '..cckcc..', '.cc.kccc.', 'cc.kccccc', 'ccc.k.ccc', 'cck..kccc', '.cckcccc.', '..ccccc..'],
    fruit_ope: ['....ke...', '.cc.k.cc.', 'cwdcddccd', 'cddtttddd', 'ccccdcccd', '.cdtttdd.', '..ccdcd..', '...cdd...', '....d....'],
    fruit_tori: ['....k....', '...eke...', 'c...c...c', 'cd.cyc.dc', 'ccdcccdcc', '.cwcdcwc.', '..cdcdc..', '...cyc...', '....y....'],
    fruit_neko: ['.....ke..', '....k....', '.cc...cc.', '.ccccccc.', 'cckcckccc', 'ccccccckc', 'ckcckcccc', '.cccccck.', '..ckccc..'],
    fruit: ['....ke...', '...ke....', '..ccccc..', '.cdcccdc.', 'cccdcdccc', 'cdcccccdc', 'cccdcdccc', '.cdcccdc.', '..ccccc..'],
    bomb: ['......o..', '.....n.y.', '....n....', '..kkkk...', '.kSkkkk..', '.kkkkkk..', '.kkkkkk..', '..kkkk...', '.........'],
    riceball: ['.........', '....k....', '...kwk...', '..kwwwk..', '.kwwwwwk.', '.kwkkkwk.', 'kwwkkkwwk', 'kwwkkkwwk', '.kkkkkkk.'],
    biscuit: ['.........', '..kkkkk..', '.kpppppk.', 'kppnpnppk', 'kpppppppk', 'kpnpnpnpk', '.kpppppk.', '..kkkkk..', '.........'],
    fish: ['.........', '......k..', '..kkkk.k.', '.kssssksk', 'kskssssk.', '.kssssksk', '..kkkk.k.', '......k..', '.........'],
    meat: ['......kk.', '.....kwwk', '....kwwwk', '..kkkwkk.', '.knnnNk..', 'knnNnnk..', 'knnnnNk..', '.kNnnk...', '..kkk....'],
    wood: ['.........', '.........', 'nnnnnnnn.', 'nNnnnnnNn', 'nnnnnnnn.', '.nnnnnnnn', '.nNnnnnNn', '.nnnnnnnn', '.........'],
    scrap: ['.........', '..ss.....', '.sSss.s..', '.sssSss..', '..sSsss..', '...ssSs..', '....ss...', '.........', '.........'],
    salt: ['...nn....', '..n..n...', '..wwww...', '.wwwwww..', '.wwwwww..', '.wwwwww..', '..wwww...', '.........', '.........'],
    tooth: ['.........', '..wwwww..', '.wwwwwww.', '.wwwwwww.', '..wwwww..', '..ww.ww..', '..w...w..', '.........', '.........'],
    coins: ['...ggg...', '..gyyyg..', '..gGyGg..', '..gyyyg..', '.ggggggg.', 'gyyygyyyg', 'gGyGgGyGg', 'gyyygyyyg', '.ggg.ggg.'],
    bag: ['...nn....', '..n..n...', '..nnnn...', '.nnnnnn..', 'nnngnnnn.', 'nnnnnnnn.', '.nnnnnn..', '.........', '.........'],
    star: ['....g....', '....g....', '...ggg...', 'ggggggggg', '.ggggggg.', '..ggggg..', '..gg.gg..', '.gg...gg.', '.........'],
  };
  // an icon is written on 9x9 letters and shown on 18x18: the corners are rounded off, then every colour gets its own dark edge, a light on the upper left and a shade on the lower right.
  // The pictures of the fruits and of their moves are still the plain letters: they change one at a time (see ART-STYLE.md)
  const PLAINS = /^(fruit|gum_|bara_|jet_|g3_|gear|hybrid$|dragon$|azure$|q_|az_|dz_|sz_|nk_|n_|sn_|bm_|snakeman$|bounceman$|shambles$|none$)/, FINE = new Map();
  function fineIcon(name, rows, P2, key) {
    let c = FINE.get(key); if (c) return c; const N = 18, B = new Array(N * N).fill(null), a = (x, y) => (rows[y] && P2[rows[y][x]]) || null, b = (x, y) => (x < 0 || y < 0 || x >= N || y >= N ? null : B[y * N + x]), lum = (q) => { const n = parseInt(q.slice(1), 16); return ((n >> 16) * 3 + (n >> 8 & 255) * 6 + (n & 255)) / 2550; }, mix = (q, w, k) => { const n = parseInt(q.slice(1), 16), m = parseInt(w.slice(1), 16); return '#' + [16, 8, 0].map((h) => Math.round((n >> h & 255) * (1 - k) + (m >> h & 255) * k).toString(16).padStart(2, '0')).join(''); };
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { const e = a(x, y), u = a(x, y - 1), d = a(x, y + 1), l = a(x - 1, y), r = a(x + 1, y), n = y * 2 * N + x * 2; B[n] = l === u && l !== d && u !== r ? l : e; B[n + 1] = u === r && u !== l && r !== d ? r : e; B[n + N] = l === d && l !== u && d !== r ? l : e; B[n + N + 1] = d === r && d !== l && r !== u ? r : e; }
    c = mk(N, N); const g = c.getContext('2d');
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const q = b(x, y); if (!q) continue; let k = q; if (lum(q) > .12) { const edge = (dx, dy) => !b(x + dx, y + dy) && b(x - dx, y - dy) && b(x - dx * 2, y - dy * 2), near = (dx, dy) => b(x + dx, y + dy) === q && !b(x + dx * 2, y + dy * 2);
      if (edge(0, 1) || edge(1, 0) || edge(0, -1) || edge(-1, 0)) k = mix(q, '#14080f', .7); else if (near(0, -1) || near(-1, 0)) k = mix(q, '#fff4d0', .35); else if (near(0, 1) || near(1, 0)) k = mix(q, '#301838', .28); } g.fillStyle = k; g.fillRect(x, y, 1, 1); }
    if (FINE.size > 600) FINE.clear(); FINE.set(key, c); return c;
  }
  function icon(name, scale = 3, pal) {
    const rows = ICONS[name] || ICONS.none, c = mk(9 * scale, 9 * scale), x = c.getContext('2d'), P2 = pal ? { ...PAL, ...pal } : PAL; c.className = 'pxi';
    if (scale > 1 && ICONS[name] && !PLAINS.test(name)) { x.imageSmoothingEnabled = false; x.drawImage(fineIcon(name, rows, P2, name + (pal ? JSON.stringify(pal) : '')), 0, 0, c.width, c.height); return c; }
    rows.forEach((r, y) => [...r].forEach((ch, xx) => { if (P2[ch]) { x.fillStyle = P2[ch]; x.fillRect(xx * scale, y * scale, scale, scale); } }));
    return c;
  }
  function weaponIcon(kind, scale = 3, col = null, id = null) { // id = the very weapon, as it looks in the hand
    const n = 20, c = mk(n * scale, n * scale), x = c.getContext('2d');
    const t = mk(n, n), tx = t.getContext('2d');
    const prev = C; C = tx;
    const own = id && window.WEARART && WEAR.LOOKS[id]; if (own) { WEARART.lend({ P, part, sheet: () => C }); const at = { katana: [4, 16, -45], cutlass: [4, 14, -45], whip: [5, 13, -45], great: [5, 15, -45], daggers: [5, 14, -55], axes: [6, 15, -60], staff: [9, 11, -45], spear: [6, 14, -45], pistol: [6, 10, 0], rifle: [6, 13, -30], sling: [10, 15, -90], fist: [10, 10, 0] }[own.art]; WEARART.alone(id, at[0], at[1], at[2], [10, 16, -35]); }
    else if (kind === 'katana2' || kind === 'katana3') { blade(4, 16, -45, 14); blade(16, 16, -135, 14, BLADES[1], HILTS[1]); if (kind === 'katana3') blade(16, 9, 180, 12, BLADES[2], HILTS[2]); }
    const k = { katana: [4, 16, -45], cutlass: [5, 15, -45], greatsword: [4, 16, -45], daggers: [5, 14, -45], staff: [9, 11, -45], spear: [8, 12, -45], pistol: [6, 10, 0], rifle: [6, 13, -30], slingshot: [10, 15, -90], knuckles: [10, 10, 0], unarmed: [10, 10, 0] }[kind] || [10, 10, 0];
    if (own) { /* painted above */ } else if (kind === 'unarmed') { tx.fillStyle = '#e9b98f'; tx.fillRect(7, 7, 6, 6); tx.fillStyle = '#c8986a'; tx.fillRect(7, 9, 6, 1); tx.fillRect(9, 7, 1, 2); tx.fillRect(11, 7, 1, 2); }
    else if (kind === 'daggers') { weapon('daggers', 5, 15, -60, [9, 16, -30]); }
    else if (kind === 'knuckles') { tx.fillStyle = '#e8dcc0'; tx.fillRect(6, 7, 8, 6); tx.fillStyle = '#b8a88a'; tx.fillRect(6, 9, 8, 1); tx.fillRect(6, 11, 8, 1); }
    else if (kind !== 'katana2' && kind !== 'katana3') weapon(kind, k[0], k[1], k[2], null, col ? [col] : undefined);
    C = prev;
    // outline
    const im = tx.getImageData(0, 0, n, n), d = im.data, o = new Uint8ClampedArray(d);
    for (let y = 0; y < n; y++) for (let xx = 0; xx < n; xx++) { const i = (y * n + xx) * 4; if (d[i + 3]) continue; if ((xx > 0 && d[i - 1]) || (xx < n - 1 && d[i + 7]) || (y > 0 && d[i - n * 4 + 3]) || (y < n - 1 && d[i + n * 4 + 3])) { o[i] = 22; o[i + 1] = 17; o[i + 2] = 13; o[i + 3] = 255; } }
    im.data.set(o); tx.putImageData(im, 0, 0);
    x.imageSmoothingEnabled = false; x.drawImage(t, 0, 0, n * scale, n * scale);
    c.className = 'pxi'; return c;
  }
  // thumbnail of a character: crop 'head' or 'body'
  const tmp = mk(W, H), tctx = tmp.getContext('2d');
  function thumb(s, crop = 'body', size = 64, o = {}) {
    tctx.clearRect(0, 0, W, H);
    const m = draw(tctx, o.keepWeapon ? s : { ...s, weapon: 'unarmed' }, { pose: o.pose || 'idle', t: o.t || 0, dir: 0, flat: true });
    const c = mk(size, size), x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    const tall = s.look && s.look.wear ? Math.max(0, Math.min(m.headTop, m.headTop - 5 - (body.y0 - MT)) ) : 0; // a high hat: the picture takes one step back
    if (m.small && crop === 'head') { const up = Math.max(0, m.face[1] - 6 - (body.y0 - MT)) & ~1, sz = 28 + up; x.drawImage(tmp, 24 - sz / 2, m.face[1] - 6 - up, sz, sz, 0, 0, size, size); }
    else if (crop === 'head') { const sz = 22 + tall, cxh = m.headX + m.headW / 2, sy = Math.max(0, m.headTop - 5 - tall); x.drawImage(tmp, Math.round(cxh - sz / 2), sy, sz, sz, 0, 0, size, size); }
    else { const top = Math.max(0, m.headTop - 6 - tall), hgt = m.gy + 2 - top, wdt = Math.max(hgt * 0.8, 30); x.drawImage(tmp, Math.round(24 - wdt / 2), top, wdt, hgt, (size - size * wdt / hgt) / 2, 0, size * wdt / hgt, size); }
    c.className = 'pxi'; return c;
  }

  // Everything that glides toward a value while it is drawn (the camera, a body that changes, a wall that lets you see through) was tuned at 60 pictures a second. pace = how many sixtieths have passed since the last picture, set by game.js: ease(k) is the same glide on every screen
  let pace = 1; const ease = (k) => (pace === 1 ? k : 1 - (1 - k) ** pace);

  return { ICONS, get pace() { return pace; }, set pace(v) { pace = v; }, ease, W, H, Sheet, Easel, parts, paint, place, stand, draw, pen, Shelf, icon, weaponIcon, thumb, shade, layout };
})();
