// Mare dei Sogni — the big pirate of the menus: a half figure in fine pixels, put together from the same choices as the small one of the world (chunk.js).
// Few flat colours, big black shapes, hard shadows. Every part is a path drawn by hand on a sheet of 160x192; nothing here is ever half transparent.
// The light comes from the upper left; the face looks a little to the right of the sheet.
'use strict';
window.BUST = (() => {
  const W = 160, H = 192, INK = '#0c0812', { mix } = WEAR;
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  const test = mk(); let page = new Uint32Array(W * H);
  const rgb = (c) => { const n = parseInt(c.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
  let M = null; // the place where the head (or the body) is drawn: [a, b, c, d, e, f] of a canvas
  // what a path covers, without half pixels. put = what to do with every pixel inside
  function stencil(paint, put) { test.setTransform(1, 0, 0, 1, 0, 0); test.clearRect(0, 0, W, H); if (M) test.setTransform(...M); test.fillStyle = test.strokeStyle = '#000'; test.lineJoin = 'round'; test.lineCap = 'round'; paint(test); const d = new Uint32Array(test.getImageData(0, 0, W, H).data.buffer); for (let n = 0; n < d.length; n++) if (d[n] >>> 24 > 127) put(n); }
  const over = (c, on) => { const v = rgb(c), s = on && new Set([].concat(on).map(rgb)); return s ? (n) => { if (s.has(page[n])) page[n] = v; } : (n) => { page[n] = v; }; };
  // a closed shape with its black line. w = how thick the line is (0 = none), on = only over these colours
  const fill = (d, c, w = 2, on) => { const p = new Path2D(d); if (w) stencil((g) => { g.lineWidth = w * 2; g.stroke(p); }, over(INK)); stencil((g) => g.fill(p), over(c, on)); };
  const pen = (d, w, c = INK, on) => { const p = new Path2D(d); stencil((g) => { g.lineWidth = w; g.stroke(p); }, over(c, on)); };
  // a stroke of the brush: points [x, y, width]
  const brush = (L, c = INK, on) => stencil((g) => { for (let i = 0; i < L.length - 1; i++) { const p = L[Math.max(0, i - 1)], a = L[i], b = L[i + 1], q = L[Math.min(L.length - 1, i + 2)]; for (let k = 0; k <= 1; k += .04) { const h = (n) => .5 * (2 * a[n] + (b[n] - p[n]) * k + (2 * p[n] - 5 * a[n] + 4 * b[n] - q[n]) * k * k + (3 * a[n] - p[n] - 3 * b[n] + q[n]) * k ** 3); g.beginPath(); g.arc(h(0), h(1), Math.max(.4, h(2) / 2), 0, 7); g.fill(); } } }, over(c, on));
  const dots = (L, c, on) => { const o = over(c, on); for (const [x, y, w = 1, h = 1] of L) for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const X = Math.round(x + (M ? M[4] : 0)) + i, Y = Math.round(y + (M ? M[5] : 0)) + j; if (X >= 0 && Y >= 0 && X < W && Y < H) o(Y * W + X); } };
  const flesh = (c) => ({ m: c, l: mix(c, '#fff4dc', .5), d: mix(mix(c, '#a0303c', .34), '#30103c', .16), k: mix(mix(c, '#8a2038', .5), '#1c0a28', .45), r: mix(c, '#e8505a', .5) });
  const cloth = (c) => ({ m: c, l: mix(c, '#fff0c8', .36), d: mix(c, '#1e1040', .42), k: mix(c, '#120a24', .72) });

  // ================= the hair: what is behind the head, and what falls over the face =================
  // The head is seen three quarters from the front, looking to the right: the middle of the face is at x = 7, the back of the skull goes far to the left behind the ear, the far side is narrow. Locks start from the crown (-6,-44) or from the parting (6,-45). ink = the dark shapes that make the locks
  const HAIR = {
    short: {
      back: 'M20,-8 L26,-14 L23,-19 L29,-27 L23,-31 L25,-40 L15,-41 L13,-50 L4,-46 L-5,-53 L-12,-46 L-23,-49 L-25,-40 L-35,-39 L-34,-29 L-43,-24 L-36,-17 L-42,-8 L-34,-4 L-37,5 L-29,5 L-28,14 L-20,12 L-19,0 Z',
      top: 'M19,-8 L24,-14 L21,-19 L27,-27 L21,-31 L23,-39 L13,-40 L11,-48 L3,-44 L-5,-51 L-11,-44 L-22,-47 L-23,-39 L-33,-37 L-31,-28 L-40,-23 L-33,-17 L-39,-8 L-31,-6 L-32,3 L-26,-4 L-21,-8 L-18,3 L-15,-10 L-11,-18 L-8,-5 L-2,-20 L2,-8 L8,-22 L10,-10 L14,-21 L16,-11 L18,-16 Z',
      ink: ['M23,-39 L13,-40 L17,-33 L12,-29 L17,-24 L18,-16 L19,-8 L24,-14 L21,-19 L27,-27 L21,-31 Z', 'M-39,-8 L-31,-6 L-32,3 L-26,-4 L-21,-8 L-23,-17 L-30,-13 Z', 'M-8,-5 L-11,-18 L-9,-29 L-5,-17 Z', 'M2,-8 L-2,-20 L1,-31 L5,-17 Z', 'M-18,3 L-15,-10 L-17,-23 L-21,-8 Z', 'M10,-10 L8,-22 L10,-30 L13,-19 Z'],
      light: ['M-30,-26 L-23,-36 L-14,-40 L-19,-32 L-14,-31 L-23,-21 L-24,-27 Z', 'M-9,-42 L-3,-45 L0,-40 L-6,-32 L-5,-39 Z'] },
    long: {
      back: 'M6,-47 C-14,-52 -36,-42 -39,-20 C-41,-4 -38,6 -42,18 C-46,30 -40,40 -46,54 L-35,49 L-32,63 L-23,50 L-17,58 L-12,42 L12,42 L17,52 L22,42 L28,48 C27,36 30,26 26,16 C24,6 26,-4 26,-14 C28,-32 20,-44 6,-47 Z',
      top: 'M6,-45 C-14,-50 -34,-40 -37,-20 C-38,-8 -36,2 -34,11 C-30,9 -25,4 -22,-4 C-18,-8 -14,-12 -11,-17 C-4,-20 4,-26 8,-34 C10,-28 14,-24 17,-18 C19,-12 20,-4 20,4 C24,-4 26,-16 24,-26 C22,-38 16,-44 6,-45 Z',
      ink: ['M8,-34 C10,-28 14,-24 17,-18 C19,-12 20,-4 20,4 C24,-4 26,-16 24,-26 C22,-36 18,-41 12,-44 C14,-38 12,-36 8,-34 Z', 'M-11,-17 C-4,-20 4,-26 8,-34 C2,-28 -6,-25 -14,-23 C-22,-17 -28,-8 -34,11 C-30,9 -25,4 -22,-4 C-18,-8 -14,-12 -11,-17 Z', 'M6,-45 L9,-34 L6,-36 L4,-42 Z'],
      light: ['M-33,-17 C-31,-30 -22,-39 -9,-42 L-16,-35 L-11,-35 C-19,-31 -24,-25 -26,-16 L-29,-25 Z', 'M-4,-42 L2,-42 L4,-36 L-3,-31 L0,-37 Z'],
      fall: [['M-34,4 C-41,16 -36,24 -41,34 C-45,44 -38,50 -43,60 L-34,52 L-29,63 C-24,48 -30,38 -25,28 C-21,18 -25,10 -23,-2 Z', 'M-27,3 C-30,14 -26,22 -31,32 C-35,42 -31,50 -29,63 C-24,48 -30,38 -25,28 C-21,18 -25,10 -23,-2 Z', 'M-34,8 C-38,16 -34,24 -38,34 L-34,29 C-32,20 -34,14 -31,6 Z'], ['M20,2 C25,12 21,20 26,30 C29,38 26,44 29,53 L21,46 C18,36 21,28 19,20 C18,14 19,8 18,6 Z', 'M20,2 C25,12 21,20 26,30 C29,38 26,44 29,53 L25,48 C24,38 23,30 21,22 C20,14 20,8 19,4 Z', null]] },
  };
  HAIR.wavy = HAIR.long;
  function hairBack(q) { const e = HAIR[q.hair] || HAIR.short; if (e.back) fill(e.back, q.H.k, 1.4); }
  function hairFall(q) { const e = HAIR[q.hair] || HAIR.short; if (e.fall) for (const [d, ink, li] of e.fall) { fill(d, q.H.m, 1.2); fill(ink, q.H.k, 0, q.H.m); if (li) fill(li, q.H.l, 0, q.H.m); } }
  function hairTop(q) { const e = HAIR[q.hair] || HAIR.short; if (!e.top) return; fill(e.top, q.H.m, 1.2); for (const d of e.ink) fill(d, q.H.k, 0, q.H.m); for (const d of e.light) fill(d, q.H.l, 0, q.H.m); }

  // ================= the face =================
  function face(q) {
    const S = q.S, f = q.fem, old = q.age === 'elder' || q.age === 'seasoned', young = q.age === 'young';
    // ear
    fill('M-22,-4 C-28,-8 -29,4 -25,9 C-23,12 -20,11 -19,8 Z', S.m, 1.2); pen('M-25,-1 C-26,2 -24,5 -22,6', 1, S.d);
    const jaw = f ? 'M-21,-20 L-21,2 C-20,12 -14,20 -5,27 C-1,30 3,31 6,29 C12,24 18,15 18.5,8 C19,3 17.5,0 18,-4 L20,-20 C14,-38 -14,-38 -21,-20 Z' : young ? 'M-21,-20 L-21,4 C-19,14 -11,23 -4,27 C0,29 5,29 8,27 C14,22 18,15 18.5,9 C19.5,4 17.5,1 18,-4 L20,-20 C14,-38 -14,-38 -21,-20 Z' : 'M-21,-20 L-21,8 L-18,18 C-13,25 -7,30 -2,32 L7,32 C12,30 17,22 18.5,11 C19.5,5 17.5,1 18,-4 L20,-20 C14,-38 -14,-38 -21,-20 Z';
    fill(jaw, S.m, 1.4);
    // shadows: under the hair, along the jaw behind, beside the nose
    fill('M-22,-30 L22,-30 L21,-6 L16,-12 L10,-8 L4,-13 L-3,-7 L-10,-12 L-15,-3 L-18,6 L-22,10 Z', S.d, 0, S.m);
    fill(f ? 'M-22,4 C-18,14 -12,20 -5,27 L-9,28 L-24,14 Z' : 'M-22,2 L-17,8 L-14,18 L-4,27 L2,33 L-12,32 L-24,18 Z', S.d, 0, S.m);
    if (!f) fill('M12,10 L15,13 L12,21 L10,17 Z', S.d, 0, S.m);
    // eyes
    const sharp = q.face === 'sharp', stern = q.face === 'stern', soft = q.face === 'soft', E = q.eye, wh = '#fffaf0';
    if (f) {
      fill('M-15,1 C-11,-5 -4,-6 0,0 C-3,6 -10,7 -15,1 Z', wh, 0); fill('M8,0 C9,-5 15,-6 18,-1 C16,5 10,6 8,0 Z', wh, 0);
      fill('M-9,-5 L-3,-5 L-3,4 L-5,6 L-8,5 Z', E.m, 0); fill('M10,-5 L15,-5 L15,4 L12,6 L10,4 Z', E.m, 0); dots([[-7, -3, 3, 6], [11, -3, 3, 6]], INK); dots([[-8, 3, 5, 2], [11, 3, 3, 2]], E.l); dots([[-5, -3, 2, 2], [13, -3, 2, 2]], '#ffffff');
      brush([[-21, -4, 1], [-15, -2, 3], [-7, -6, 4.4], [1, -1, 1.8]]); brush([[-18, 2, .8], [-14, 0, 2.4]]); brush([[7, -1, 1.2], [11, -6, 3.8], [18, -4, 3], [23, -7, .8]]); brush([[-10, 7, .8], [-6, 7.6, 1.2], [-3, 6, .8]]); brush([[10, 7, .8], [14, 6, .8]]);
      brush(stern || sharp ? [[-15, -12, 1.2], [-8, -13, 2.6], [-1, -9, 1.6]] : [[-16, -11, 1], [-9, -15, 2.2], [-2, -13, 1.2]], q.H.k); brush(stern || sharp ? [[8, -9, 1.6], [13, -13, 2.2], [19, -13, .8]] : [[8, -13, 1.2], [13, -15, 2], [19, -12, .8]], q.H.k);
    } else {
      fill('M-15,0 L-10,-3 L-3,-3 L1,1 L-3,3 L-11,4 Z', wh, 0); fill('M8,1 L10,-3 L16,-3 L18,0 L15,3 L9,3 Z', wh, 0);
      fill('M-8,-4 L-3,-4 L-3,3 L-8,3 Z', E.m, 0); fill('M10,-4 L15,-4 L15,3 L11,3 Z', E.m, 0); dots([[-6, -2, 2, 4], [12, -2, 2, 4]], INK); dots([[-8, -2, 2, 2], [10, -2, 1, 2]], '#ffffff'); dots([[-7, 2, 3, 1], [12, 2, 3, 1]], E.l);
      brush([[-18, 1, 1], [-13, -3, 2.6], [-6, -5, 3.4], [0, -3, 2.4], [2, 1, 1]]); brush([[7, 0, 1.2], [10, -4, 2.8], [16, -4.5, 3], [20, -1, 1]]); brush([[-11, 6, .8], [-5, 6, 1.2]]); brush([[10, 5.5, .8], [15, 5.5, 1]]);
      brush(soft ? [[-17, -9, 1.6], [-9, -12, 3.2], [-1, -9, 2.4]] : [[-17, -13, 1.6], [-9, -12, 3.6], [1, -6, 2.8]], q.H.k); brush(soft ? [[7, -9, 2.4], [12, -12, 3], [19, -9, 1]] : [[7, -6, 2.8], [12, -11, 3.4], [20, -13, 1]], q.H.k);
      dots([[-9, 8, 5, 1], [11, 7, 3, 1]], S.d);
    }
    if (q.face === 'weary') { dots([[-11, 9, 7, 1], [10, 8, 5, 1]], S.k); }
    if (q.face === 'freckles') dots([[-12, 11], [-9, 13], [-7, 10], [-5, 13], [11, 11], [13, 9], [14, 12]], S.k); if (f || young) fill('M-14,10 L-7,9 L-6,12 L-12,13 Z', S.r, 0, S.m), fill('M12,9 L17,8 L16,12 L12,12 Z', S.r, 0, S.m);
    // nose and mouth
    if (f) { brush([[8, 9, 1], [9, 13, 1.6], [6, 14, 1]], S.k); } else { brush([[7, -3, .8], [9, 6, 1], [11, 12, 1.4]], S.k); brush([[11, 12, 1.8], [7, 14, 1.8], [4, 13, 1]], S.k); fill('M5,2 L7,4 L8,11 L4,12 Z', S.d, 0, S.m); }
    if (f) { fill('M-1,20 C2,18 4,19 6,18.5 C8,18 10,19 11,20 C9,24 3,25 -1,20 Z', '#c83c50', 0); brush([[-3, 20, 1], [5, 20.6, 1.6], [12, 19.6, .8]]); dots([[3, 23, 4, 1]], '#f08088'); } else { brush(stern ? [[-3, 23, 1.2], [5, 21, 2], [12, 23, 1]] : [[-4, 20, 1], [3, 22.5, 2], [10, 21, 1.6], [13, 18, 1]]); brush([[2, 26, .8], [7, 26, 1]], S.k); }
    if (old) { brush([[-13, 12, .8], [-9, 18, 1.2], [-7, 22, .8]], S.k); brush([[15, 11, .8], [15, 17, 1]], S.k); }
    beard(q); scar(q);
  }
  function beard(q) { const b = q.beard, h = q.H; if (b === 'none' || !b) return; if (b === 'stubble') { for (let i = 0; i < 26; i++) dots([[-14 + (i * 7) % 28, 20 + (i * 5) % 10]], h.k, [q.S.m, q.S.d]); } if (b === 'mustache' || b === 'full') fill('M-7,20 C-3,15 3,16 6,17 C9,15 13,16 15,19 C11,20 8,20 6,19 C2,21 -3,22 -7,20 Z', h.k, 0); if (b === 'goatee') fill('M0,25 L9,25 L8,33 L4,37 L0,32 Z', h.k, .5); if (b === 'full') { fill('M-21,4 L-17,10 L-10,20 L-2,24 L10,24 L16,14 L18,16 C16,28 10,38 3,41 C-8,40 -20,26 -21,4 Z', h.k, .5); for (const L of [[[-14, 20, 1], [-8, 29, 2], [-3, 36, 1]], [[-4, 27, 1], [0, 32, 2], [3, 38, 1]], [[12, 22, 1], [10, 30, 2]]]) brush(L, h.m, h.k); } if (b === 'sideburns') fill('M-22,-6 L-17,-4 L-15,14 L-19,14 L-22,8 Z', h.k, 0); }
  function scar(q) { const r = '#c8483c', d = q.S.k, cut = (L) => { brush(L.map(([x, y, w]) => [x + 1, y + 1, w]), d); brush(L, r); }; if (q.scar === 'eye') cut([[-8, -16, 1], [-7, -2, 1.6], [-9, 14, 1]]); if (q.scar === 'cheek') cut([[-15, 11, 1], [-9, 14, 1.6], [-4, 18, 1]]); if (q.scar === 'cross') { cut([[-14, 9, 1], [-6, 18, 1.4]]); cut([[-6, 9, 1], [-14, 18, 1.4]]); } if (q.scar === 'nose') cut([[-1, 6, 1], [6, 7, 1.6], [13, 5, 1]]); if (q.scar === 'chin') cut([[2, 27, 1], [7, 31, 1.4]]); }

  // ================= the body =================
  function man(q) {
    const S = q.S, c = q.C;
    // the arm that hangs, far from the light
    fill('M112,98 C124,100 130,110 131,126 L136,150 L134,184 L114,184 L112,140 Z', S.m); fill('M124,104 C130,112 130,124 131,132 L136,150 L134,184 L122,184 L124,150 L118,130 Z', S.d, 0, S.m);
    farSleeve(q, 0);
    // chest
    fill('M66,82 C60,92 44,92 36,100 C32,112 36,130 42,144 L44,184 L112,184 L116,140 C122,124 124,108 118,99 C108,93 98,92 94,82 Z', S.m);
    // neck
    fill('M66,66 L66,88 L80,102 L95,86 L95,68 Z', S.m, 1.2); fill('M66,70 C74,80 84,86 95,82 L95,88 L82,96 L68,88 Z', S.k, 0, S.m);
    dress(q, 0);
    // the near arm, hanging
    fill('M40,99 C27,101 20,114 20,130 L16,152 C15,164 18,175 20,184 L41,184 L42,164 L45,140 C50,122 49,107 40,99 Z', S.m); fill('M45,108 C46,124 38,134 38,150 L36,168 L35,184 L41,184 L42,164 L45,140 C50,122 49,112 45,105 Z', S.d, 0, S.m); brush([[22, 146, 1], [28, 150, 1.6], [32, 147, 1]], S.d); brush([[30, 156, 1], [27, 168, 1.4], [28, 178, 1]], S.d); sleeve(q, 0);
  }
  function woman(q) {
    const S = q.S;
    fill('M104,100 C114,102 118,112 119,126 L124,150 L120,184 L106,184 L108,150 Z', S.m); fill('M113,106 C118,114 119,126 120,132 L124,150 L120,184 L113,184 L115,150 L110,130 Z', S.d, 0, S.m);
    farSleeve(q, 1);
    fill('M70,82 C66,94 54,96 48,102 C44,112 50,120 50,130 C54,142 60,146 60,152 C56,164 50,172 47,184 L113,184 C110,172 102,164 100,152 C102,146 110,138 112,128 C112,118 114,110 108,102 C100,97 92,94 90,82 Z', S.m);
    fill('M71,64 L71,92 L81,106 L90,90 L90,66 Z', S.m, 1.2); fill('M71,72 C76,80 84,84 90,80 L90,88 L82,96 L72,88 Z', S.k, 0, S.m); pen('M80,108 L76,103 M86,106 L92,101', 1, S.d);
    dress(q, 1);
    fill('M51,101 C41,103 36,113 36,127 L32,150 C31,164 34,176 35,184 L49,184 L51,162 L53,136 C56,122 57,108 51,101 Z', S.m); fill('M54,110 C54,124 47,134 46,150 L45,184 L49,184 L51,162 L53,136 C56,122 57,114 54,106 Z', S.d, 0, S.m); brush([[37, 148, 1], [41, 151, 1.4], [44, 149, 1]], S.d); sleeve(q, 1);
  }
  const TORSO = ['M66,86 C60,94 44,93 37,101 C33,112 37,130 43,144 L44,184 L112,184 L116,140 C122,124 123,108 117,100 C108,94 98,93 94,86 L82,102 Z', 'M69,90 C64,97 54,97 49,103 C45,112 50,120 50,130 C54,142 60,146 60,152 C56,164 50,172 47,184 L113,184 C110,172 102,164 100,152 C102,146 110,138 112,128 C112,118 113,110 107,103 C100,98 93,97 91,90 L81,108 Z'];
  function dress(q, f) {
    const c = q.C, w = q.wear, base = cloth('#ece4d0');
    const lit = (e) => { if (f) { fill('M98,104 C106,112 108,122 106,132 C100,140 96,146 98,154 C102,166 108,174 112,184 L122,184 L122,98 Z', e.d, 0, e.m); fill('M50,132 C60,142 72,142 80,134 C88,142 98,142 108,130 L104,140 C96,148 86,148 80,142 C72,150 60,148 54,142 Z', e.d, 0, e.m); fill('M62,152 L70,150 L66,160 L60,168 Z', e.d, 0, e.m); } else { fill('M102,98 C112,110 110,130 104,146 L98,184 L124,184 L126,96 Z', e.d, 0, e.m); fill('M44,132 C54,142 68,142 78,136 L80,140 C66,148 52,146 46,142 Z M84,136 C92,142 102,140 110,132 L106,142 C96,146 88,144 84,140 Z', e.d, 0, e.m); } };
    if (w === 'shirt') { fill(TORSO[f], base.m); for (let y = 106; y < 184; y += 13) { const r = f ? 3 : 1; stencil((g) => { g.lineWidth = 6; g.beginPath(); g.moveTo(30, y - 2); g.bezierCurveTo(55, y + 5 + r, 65, y + 6 + r, 82, y + 2); g.bezierCurveTo(98, y + 6 + r, 108, y + 4, 128, y - 3); g.stroke(); }, over(c.m, base.m)); } lit2(base, c, f); }
    if (w === 'vest' || w === 'coat' || w === 'jacket') {
      if (w === 'vest' && !f) { pen('M80,112 L80,138 M58,128 C64,136 74,136 79,131 M82,131 C88,136 98,134 104,126', 1.4, q.S.d); fill('M72,146 L78,144 L78,154 L71,156 Z M83,144 L90,146 L90,156 L83,154 Z M72,160 L78,158 L78,170 L73,172 Z M83,158 L89,160 L88,172 L83,170 Z', q.S.d, 0, q.S.m); }
      else if (f) { fill('M52,116 C58,110 70,110 80,122 C90,110 102,110 110,116 C114,128 106,140 98,146 L98,156 L62,156 L62,146 C52,138 48,128 52,116 Z', base.m, 1.4); lit(base); pen('M80,122 L80,136', 1.2); }
      else { fill(TORSO[0], base.m); lit(base); pen('M81,104 L81,150', 1, base.d); }
      const L = f ? 'M69,89 C62,97 54,97 48,103 C44,112 49,122 50,132 C54,143 58,147 58,153 C54,165 48,174 45,184 L70,184 C64,166 60,152 58,138 C58,120 62,104 71,95 Z' : 'M66,86 C60,94 44,93 36,101 C32,112 36,130 42,144 L42,184 L68,184 C62,160 58,140 60,120 C61,108 65,100 70,94 Z', Rr = f ? 'M91,89 C98,97 104,99 109,103 C115,112 112,122 111,130 C108,142 103,147 102,153 C106,165 112,174 115,184 L94,184 C100,166 102,152 103,138 C102,120 98,104 90,95 Z' : 'M94,86 C98,94 110,94 119,100 C125,110 122,126 117,142 L114,184 L92,184 C98,160 102,140 101,120 C100,108 96,100 91,94 Z';
      fill(L, c.m); fill(Rr, c.d); fill(f ? 'M50,108 C54,102 60,102 63,100 C58,112 56,124 57,134 L52,130 Z' : 'M40,106 C46,100 54,100 61,98 C56,110 54,124 56,138 L46,132 Z', c.l, 0, c.m); if (q.T) { const e = f ? ['M71,95 C62,104 58,120 58,138 C60,152 64,166 70,184', 'M90,95 C98,104 102,120 103,138 C102,152 100,166 94,184'] : ['M70,94 C65,100 61,108 60,120 C58,140 62,160 68,184', 'M91,94 C96,100 100,108 101,120 C102,140 98,160 92,184']; for (const d of e) { pen(d, 5); pen(d, 2.6, q.T); } }
      if (w !== 'vest') { fill(f ? 'M69,88 L58,100 L64,112 L74,100 Z' : 'M66,84 L54,98 L62,114 L74,98 Z', c.l, 1.4); fill(f ? 'M91,88 L102,100 L97,112 L88,100 Z' : 'M94,84 L106,97 L99,114 L88,98 Z', c.m, 1.4); }
    }
    // a closed top; the bands of cloth, the rags and the tunic are the same top with something on it
    if (!['shirt', 'vest', 'coat', 'jacket'].includes(w)) {
      const e = w === 'wrap' || w === 'rags' || w === 'bare' ? cloth(w === 'rags' ? '#a89468' : '#ddd4bc') : c, band = f ? 'M50,112 C58,107 70,107 80,112 C90,107 102,107 111,112 C114,126 106,139 99,145 L98,154 L62,154 L61,145 C52,138 47,126 50,112 Z' : 'M36,122 C52,130 68,130 80,127 C94,130 108,128 121,120 L117,140 L113,172 L43,172 L42,144 Z';
      if (w !== 'bare' || f) { fill(w === 'wrap' || w === 'bare' ? band : TORSO[f], e.m); lit(e); }
      if (w === 'wrap') for (let y = 118; y < (f ? 154 : 172); y += 8) pen(f ? `M48,${y} C64,${y + 7} 92,${y + 5} 114,${y - 3}` : `M36,${y + 6} C62,${y + 14} 96,${y + 11} 121,${y + 1}`, 1.2, e.k, [e.m, e.d]);
      if (w === 'rags') { fill('M81,102 L76,120 L82,114 L86,122 L92,96 Z', q.S.d, 0, [e.m, e.d]); fill('M54,150 L66,146 L62,158 L70,162 L58,168 Z', c.m, 1); pen('M57,150 L60,154 M63,149 L62,153 M58,163 L61,160', 1); }
      if (w === 'tunic') { pen('M81,104 L81,128', 1.6); for (const y of [109, 116, 123]) pen(`M77,${y} L85,${y + 4} M85,${y} L77,${y + 4}`, 1.4, '#efe4c4'); }
    }
    // the belt
    const y = 176; if (!f) { fill(`M42,${y - 3} C60,${y + 2} 98,${y + 2} 115,${y - 4} L115,184 L42,184 Z`, '#5a3420', 1.4); fill(`M72,${y - 3} L88,${y - 3} L88,184 L72,184 Z`, '#f0c040', 1.4); }
    else { fill('M50,170 C64,178 96,178 110,169 L113,178 C96,186 64,186 47,179 Z', '#5a3420', 1.4); fill('M76,172 L87,172 L87,184 L76,184 Z', '#f0c040', 1.4); }
  }
  function farSleeve(q, f) {
    const w = q.wear, c = w === 'shirt' ? cloth('#ece4d0') : w === 'rags' ? cloth('#a89468') : q.C; if (['vest', 'wrap', 'bare', 'leather', 'plate'].includes(w)) return;
    if (w !== 'coat' && w !== 'jacket') { const d = f ? 'M103,99 C114,101 119,112 120,128 L107,131 Z' : 'M111,97 C125,99 131,110 132,128 L114,133 Z'; fill(d, c.d); if (w === 'shirt') for (const y of f ? [108, 121] : [108, 121]) stencil((g) => { g.lineWidth = 6; g.beginPath(); g.moveTo(100, y + 3); g.quadraticCurveTo(116, y + 6, 134, y); g.stroke(); }, over(q.C.d, c.d)); return; }
    fill(f ? 'M103,99 C115,101 119,112 120,126 L125,150 L122,172 L107,172 L108,150 Z' : 'M111,97 C125,99 131,110 132,126 L137,150 L135,172 L113,172 L111,140 Z', c.d); fill(f ? 'M112,120 L118,130 L125,150 L122,172 L116,172 L118,150 Z' : 'M124,118 L130,130 L137,150 L135,172 L126,172 L128,150 Z', c.k, 0, c.d); fill(f ? 'M106,168 L123,168 L123,176 L106,176 Z' : 'M112,167 L136,167 L136,176 L112,176 Z', q.T || c.m, 1.4);
  }
  function lit2(base, c, f) { const go = (d) => { fill(d, base.d, 0, base.m); fill(d, c.d, 0, c.m); }; if (f) { go('M98,104 C106,112 108,122 106,132 C100,140 96,146 98,154 C102,166 108,174 112,184 L122,184 L122,98 Z'); go('M50,130 C60,142 72,142 80,132 C88,142 98,142 108,128 L104,140 C96,150 86,150 80,144 C72,152 60,150 54,142 Z'); go('M62,152 L70,150 L66,160 L60,168 Z'); } else { go('M102,98 C112,110 110,130 104,146 L98,184 L124,184 L126,96 Z'); go('M44,130 C54,142 68,142 78,134 L80,139 C66,150 52,147 46,142 Z M84,134 C92,142 102,140 110,130 L106,142 C96,148 88,145 84,139 Z'); } }
  function sleeve(q, f) {
    const c = q.C, w = q.wear; if (['vest', 'wrap', 'bare', 'leather', 'plate'].includes(w)) return; const long = w === 'coat' || w === 'jacket', m = w === 'shirt' ? cloth('#ece4d0') : w === 'rags' ? cloth('#a89468') : c;
    if (long) { fill(f ? 'M52,100 C41,102 35,113 35,127 L30,150 C29,162 31,170 32,176 L51,176 L53,160 L54,136 C57,122 58,108 52,100 Z' : 'M41,98 C26,100 19,114 19,130 L14,152 C13,162 15,170 17,176 L44,176 L44,164 L47,140 C52,122 51,107 41,98 Z', m.m); fill(f ? 'M55,108 C55,124 48,134 47,150 L45,176 L51,176 L53,160 L54,136 C57,122 58,112 55,105 Z' : 'M46,106 C48,124 40,134 39,150 L36,176 L44,176 L44,164 L47,140 C52,122 51,112 46,103 Z', m.d, 0, m.m); fill(f ? 'M42,106 C39,112 38,120 38,130 L36,144 L41,128 C41,118 43,110 47,105 Z' : 'M30,106 C25,112 23,122 23,132 L20,148 L28,128 C28,118 31,110 37,104 Z', m.l, 0, m.m); brush(f ? [[33, 148, 1], [39, 153, 2], [45, 150, 1]] : [[17, 148, 1], [26, 154, 2.4], [35, 150, 1]]); fill(f ? 'M30,170 L52,170 L52,179 L31,179 Z' : 'M13,169 L45,169 L44,179 L15,179 Z', q.T || m.l, 1.4); }
    else { fill(f ? 'M51,100 C40,102 35,113 34,126 L49,132 C54,122 57,108 51,100 Z' : 'M39,98 C25,101 20,114 19,128 L41,134 C48,121 49,106 39,98 Z', m.m); if (w === 'shirt') for (const y of f ? [110, 122] : [109, 122]) stencil((g) => { g.lineWidth = 6; g.beginPath(); g.moveTo(f ? 34 : 18, y); g.quadraticCurveTo(f ? 44 : 32, y + 6, f ? 56 : 48, y + 2); g.stroke(); }, over(c.m, m.m)); fill(f ? 'M50,102 C55,110 53,124 49,132 L45,130 C48,122 50,112 50,102 Z' : 'M40,100 C48,108 47,122 41,134 L36,132 C42,122 43,110 40,100 Z', m.d, 0, m.m); }
  }

  // ================= everything =================
  // s = a pirate as sprite.js knows it. The answer is a canvas of 160x192
  function paint(s) {
    const lk = s.look, f = s.gender === 'fem', L = CC.LOOK, skins = L.skin.concat(L.skinTide, L.skinOni || []), O = lk.wear && WEAR.of(lk), clothes = O ? O.body.cut : lk.clothes || 'shirt', c = (O && O.body.c) || lk.clothHex || L.clothColor[lk.clothColor] || '#2f4a7a';
    const h = L.hairColor[lk.hairColor] || '#2a2a2a', q = { fem: f, age: s.age, body: s.body, race: s.race, S: flesh(skins[lk.skin] || skins[1]), H: { m: h, l: mix(h, '#ffe8b0', .5), d: mix(h, '#1a0a28', .4), k: mix(h, INK, .8) }, eye: cloth(L.eyeColor[lk.eye] || '#5a3a1e'), hair: lk.hair, face: lk.face, beard: lk.beard, scar: lk.scar, wear: clothes, C: cloth(c), T: (O && O.body.trim) || lk.trimHex || (clothes === 'coat' ? '#f0c040' : null) };
    page = new Uint32Array(W * H); const BODY = [1, 0, 0, 1, 0, 8], z = f ? 1.04 : 1.07, AT = [z, 0, 0, z, 80, 60];
    M = AT; hairBack(q); M = BODY; (f ? woman : man)(q); M = AT;
    face(q); hairFall(q); hairTop(q); M = null;
    const out = mk(), im = out.createImageData(W, H); new Uint32Array(im.data.buffer).set(page); out.putImageData(im, 0, 0); return out.canvas;
  }
  return { W, H, paint };
})();
