// The pictures of the story: the people and their little habits, the things they stand by, the arrival and the other moving pictures, and Pappag, who is no pirate shape at all.
// The world is drawn on the same big pixels as everything else: one art pixel = 2x2 on the 640x360 screen.
'use strict';
window.STORYART = (() => {
  const { floor, round, sin, cos, abs, min, max, PI, hypot } = Math;
  const INK = '#16101a', rnd = (n) => { const v = sin(n * 127.1 + 311.7) * 43758.5453; return v - floor(v); }, ease = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; return [c, g]; };
  const R = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  // a filled shape with hard edges: rows of pixels, no half tones
  function poly(g, pts, c) { let y0 = 1e9, y1 = -1e9; for (const [, y] of pts) { y0 = min(y0, y); y1 = max(y1, y); } g.fillStyle = c; for (let y = floor(y0); y <= y1; y++) { const X = []; for (let i = 0; i < pts.length; i++) { const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length]; if ((ay <= y + .5) !== (by <= y + .5)) X.push(ax + (y + .5 - ay) / (by - ay) * (bx - ax)); } X.sort((a, b) => a - b); for (let i = 0; i + 1 < X.length; i += 2) g.fillRect(round(X[i]), y, max(1, round(X[i + 1]) - round(X[i])), 1); } }
  const disc = (g, x, y, r, c) => { g.fillStyle = c; for (let j = -r; j <= r; j++) { const w = floor(Math.sqrt(max(0, r * r - j * j)) + .5); g.fillRect(round(x) - w, round(y) + j, w * 2 + 1, 1); } };
  // a soap bubble of Sabaody: a thin ring with a shine, you see through it
  function bubble(g, x, y, r, a = .8) { x = round(x); y = round(y); r = max(1, round(r)); g.globalAlpha = a * .16; disc(g, x, y, r, '#dff8ff'); g.globalAlpha = a; g.fillStyle = '#dff8ff'; const n = max(8, r * 7); for (let i = 0; i < n; i++) { const t = i / n * PI * 2; g.fillRect(x + round(cos(t) * r), y + round(sin(t) * r), 1, 1); } if (r > 2) { g.fillStyle = '#fff'; g.fillRect(x - round(r * .5), y - round(r * .5), r > 6 ? 2 : 1, r > 6 ? 2 : 1); g.fillStyle = '#ffb8e0'; g.fillRect(x + round(r * .6), y + round(r * .3), 1, 1); g.fillStyle = '#a8ffe0'; g.fillRect(x - round(r * .2), y + round(r * .75), 1, 1); } g.globalAlpha = 1; }

  // ================= the people =================
  // Pappag: a small starfish with strong opinions and a better hat than yours
  const STAR = { k: INK, o: '#ec6a34', O: '#b0402a', l: '#ffb070', w: '#fff8ec', h: '#c8343c', H: '#2f9a94', y: '#f4cc64', r: '#dc4c6a' };
  const STARPIX = [
    ['.....kkkk.....', '....khhhhk....', '....khHHhk....', '...kyyyyyyk...', '.kkhhhhhhhhkk.', '......kok.....', '.....kooOk....', 'kkkkkkwokwkkkk', 'koooookokoooOk', '.kkoooooooOkk.', '...kooorooOk..', '...koolooOOk..', '..koookkkoOOk.', '..kook...kOOk.', '.kkk......kkk.'],
    ['.....kkkk.....', '....khhhhk....', '....khHHhk.kk.', '...kyyyyyykoOk', '.kkhhhhhhhhoOk', '......kok.koOk', '.....kooOkoOk.', '....kkwokwoOk.', '...koookokoOk.', '..kooooooooOk.', '.koOkoorooOk..', '.kOk.kolooOk..', '..k.koookoOOk.', '...kook.kOOk..', '..kkk....kkk..'],
  ];
  function starfish(g, x, y, now, talking) {
    const f = talking ? (floor(now / 320) % 2) : (now % 5200 > 3800 ? 1 : 0), L = STARPIX[f], bob = talking ? (floor(now / 160) % 2) * 2 : (sin(now / 420) > .6 ? 2 : 0);
    R(g, 'rgba(0,0,0,.25)', x - 10, y - 2, 20, 4);
    L.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') R(g, STAR[c], x - 14 + i * 2, y - 30 + j * 2 - bob, 2, 2); }));
    if (f && !talking && now % 5200 < 4600) glint(g, x + 14, y - 30, now);
  }
  // the little habit of each one: where the free arm goes, what is in the hand. t runs for ever; the habit comes round again and again
  function habit(act, t, talking) {
    if (talking) return { to: [6, 2 - (floor(t / 260) % 2) * 2], w: 1, open: true };
    const c = (p, from, len) => { const u = (t % p) - from; return u > 0 && u < len ? ease(min(u, len - u) / 320) : 0; };
    if (act === 'drink') return { to: [3, -3], w: c(6400, 3000, 1800) || 0, open: false };
    if (act === 'smoke') return { to: [3, -2], w: c(4600, 1400, 1500), open: false };
    if (act === 'wave') return { to: [6 + (floor(t / 180) % 2) * 2, -8], w: c(5000, 500, 1600), open: true };
    if (act === 'wipe') return { to: [2, -7], w: c(5600, 2000, 1100), open: true };
    if (act === 'hammer') { const u = t % 900; return { to: u < 560 ? [6, -5] : [9, 6], w: 1, open: false }; }
    if (act === 'read') return { to: [3, -1 + (floor(t / 700) % 2)], w: 1, open: false };
    if (act === 'count') return { to: [2, 1 - (floor(t / 300) % 2) * 2], w: c(4200, 800, 2000), open: true };
    if (act === 'nervous') return { to: [2, -9], w: c(3600, 1200, 900), open: true };
    if (act === 'pose') return null;
    return null;
  }
  // figure = drawChar of the game, giving back where the hands are. n = { id, act, x, y, dir, marine, sprite }
  function person(g, figure, n, now, talking) {
    if (n.id === 'pappag') return starfish(g, n.x, n.y, now, talking);
    const t = now + (n.x * 37 + n.y * 13) % 4000; let act = n.act, dir = n.dir;
    if (act === 'watch' && !talking) dir = [0, 0, 1, 0, 0, 3][floor(t / 1300) % 6];
    if (act === 'hammer' && !talking) dir = 1;
    if (act === 'nervous' && !talking) dir = floor(t / 900) % 5 === 4 ? 1 : n.dir; // he keeps looking over at the Marines
    const h = habit(act, t, talking), o = { dir, pose: 'idle', t }; if (h && h.w > 0) o.hold = { arm: 'r', to: h.to, w: h.w, open: h.open };
    const H = figure(n.sprite, n.x, n.y, o); if (!H || !H.r) return;
    const flip = dir === 3 ? -1 : 1, hx = round(n.x + (H.r[0] - 24) * flip), hy = round(n.y + H.r[1] - 61), bx = hx - (hx & 1), by = hy - (hy & 1);
    if (act === 'drink') { R(g, INK, bx - 2, by - 8, 6, 12); R(g, '#3f7a52', bx, by - 6, 2, 8); R(g, '#8ac89a', bx, by - 4, 2, 2); R(g, '#c8a05a', bx, by - 10, 2, 2); }
    if (act === 'smoke') { R(g, '#f8f4ea', bx, by - 2, 6, 2); R(g, '#ff8a3a', bx + 6, by - 2, 2, 2); for (let i = 0; i < 4; i++) { const u = ((t / 1400 + i / 4) % 1); g.globalAlpha = .6 * (1 - u); R(g, '#e8e4f0', round((bx + 8 + sin(u * 7 + i) * 4) / 2) * 2, round((by - 4 - u * 26) / 2) * 2, u > .5 ? 4 : 2, 2); } g.globalAlpha = 1; }
    if (act === 'hammer') { R(g, '#80503a', bx, by - 4, 2, 8); R(g, INK, bx - 4, by - 10, 10, 6); R(g, '#8a96aa', bx - 2, by - 8, 6, 2); if (t % 900 > 560 && t % 900 < 700) glint(g, bx + 4, by + 6, now); }
    if (act === 'wave') { R(g, '#80503a', bx, by - 10, 2, 12); bubble(g, bx + 1, by - 16, 7, .95); }
    if (act === 'read') { R(g, INK, bx - 4, by - 8, 10, 12); R(g, '#efdfb8', bx - 2, by - 6, 6, 8); R(g, '#80503a', bx - 2, by - 4, 4, 1); R(g, '#80503a', bx - 2, by - 1, 6, 1); }
  }
  // ================= the things =================
  function glint(g, x, y, now) { const u = (now / 140) % 8 | 0, s = [0, 2, 4, 2, 0, 0, 0, 0][u]; if (!s) return; x = round(x / 2) * 2; y = round(y / 2) * 2; R(g, '#fff6c8', x, y - s, 2, s * 2 + 2); R(g, '#fff6c8', x - s, y, s * 2 + 2, 2); }
  // the sign of what the journal asks for: a small golden arrow that bobs over it
  function marker(g, x, y, now) { x = round(x / 2) * 2; y = round((y + sin(now / 240) * 3) / 2) * 2; R(g, INK, x - 8, y - 10, 18, 6); R(g, INK, x - 6, y - 4, 14, 4); R(g, INK, x - 4, y, 10, 4); R(g, INK, x - 2, y + 4, 6, 4); R(g, '#f4cc64', x - 6, y - 8, 14, 4); R(g, '#f4cc64', x - 4, y - 4, 10, 4); R(g, '#f4cc64', x - 2, y, 6, 4); R(g, '#f4cc64', x, y + 4, 2, 2); R(g, '#fff0c0', x - 6, y - 8, 14, 2); }
  function thing(g, kind, x, y, now) {
    if (kind === 'board') { R(g, INK, x - 16, y - 38, 34, 26); R(g, '#985c3e', x - 14, y - 36, 30, 22); R(g, '#efdfb8', x - 10, y - 34, 12, 14); R(g, '#efdfb8', x + 6, y - 30, 8, 12); for (let i = 0; i < 4; i++) R(g, '#80503a', x - 8, y - 30 + i * 3, 8 - (i & 1) * 2, 1); R(g, '#dc4c4c', x + 2, y - 34, 10, 4); R(g, INK, x - 12, y - 12, 4, 14); R(g, INK, x + 8, y - 12, 4, 14); R(g, '#744331', x - 10, y - 12, 2, 12); R(g, '#744331', x + 10, y - 12, 2, 12); }
    if (kind === 'gate') { for (const s of [-22, 20]) { R(g, INK, x + s - 2, y - 26, 8, 28); R(g, '#744331', x + s, y - 24, 4, 24); R(g, '#f4cc64', x + s, y - 26, 4, 2); } for (let i = 0; i <= 20; i++) { const u = i / 20, cx = x - 20 + u * 40, cy = y - 18 + sin(u * PI) * 8; R(g, i & 1 ? '#8a96aa' : '#ccd4de', round(cx / 2) * 2, round(cy / 2) * 2, 2, 2); } R(g, INK, x - 8, y - 14, 18, 14); R(g, '#efdfb8', x - 6, y - 12, 14, 10); R(g, '#2f4a8a', x - 4, y - 10, 10, 2); R(g, '#dc4c4c', x - 2, y - 6, 6, 4); }
    if (kind === 'spring') { g.globalAlpha = .5; R(g, '#bfeaff', x - 12, y - 2, 24, 2); R(g, '#bfeaff', x - 8, y - 4, 16, 2); g.globalAlpha = 1; for (let i = 0; i < 5; i++) { const u = (now / 2600 + i / 5) % 1; bubble(g, x + sin(u * 5 + i * 2) * 8, y - 4 - u * 70, 2 + (i % 3) * 2 + u * 3, 1 - u * .8); } }
    if (kind === 'carrier') { const f = round(sin(now / 700) * 3); R(g, 'rgba(0,0,0,.22)', x - 14, y - 2, 28, 4); bubble(g, x, y - 46 + f, 18, .95); R(g, INK, x - 1, y - 28 + f, 2, 14); R(g, INK, x - 14, y - 16 + f, 28, 8); R(g, '#c08a56', x - 12, y - 14 + f, 24, 4); R(g, '#744331', x - 12, y - 22 + f, 4, 8); }
    if (kind === 'lever') { R(g, INK, x - 10, y - 8, 22, 10); R(g, '#744331', x - 8, y - 6, 18, 6); const lean = x + 6; R(g, INK, lean - 2, y - 28, 6, 22); R(g, '#c8a05a', lean, y - 26, 2, 18); R(g, INK, lean - 5, y - 36, 12, 10); R(g, '#dc4c4c', lean - 3, y - 34, 8, 6); return; }
    if (kind === 'stop') { R(g, INK, x + 14, y - 30, 6, 30); R(g, '#985c3e', x + 16, y - 28, 2, 26); R(g, INK, x + 8, y - 44, 18, 14); R(g, '#efdfb8', x + 10, y - 42, 14, 10); bubble(g, x + 17, y - 37, 4, 1); const f = round(sin(now / 700 + x) * 2) * 2; R(g, 'rgba(0,0,0,.22)', x - 18, y - 2, 28, 4); bubbleCraft(g, 11, x - 4, y - 6 + f, now); }
    if (kind === 'demo') demo(g, x, y, now);
    if (kind === 'plank') { R(g, INK, x - 10, y - 10, 20, 10); R(g, '#c8a878', x - 8, y - 8, 16, 2); R(g, '#a8845c', x - 8, y - 6, 16, 2); R(g, '#c8a878', x - 8, y - 4, 16, 2); }
  }

  // the yard shows how it is done: a brush goes over a small boat and the bubble swells round it, lets go and starts again
  function demo(g, x, y, now) {
    const u = (now / 7000) % 1, k = ease(u / .72);
    R(g, 'rgba(0,0,0,.25)', x - 22, y - 2, 44, 4); for (const s of [-14, 12]) { R(g, INK, x + s - 2, y - 10, 6, 10); R(g, '#744331', x + s, y - 8, 2, 8); }
    poly(g, [[x - 22, y - 24], [x + 24, y - 26], [x + 16, y - 10], [x - 14, y - 10]], INK); poly(g, [[x - 19, y - 22], [x + 20, y - 24], [x + 14, y - 12], [x - 12, y - 12]], '#b2724c'); R(g, '#744331', x - 16, y - 18, 32, 2); R(g, INK, x, y - 46, 2, 22); poly(g, [[x + 2, y - 44], [x + 16, y - 34], [x + 2, y - 30]], '#efdfb8');
    const bx = x - 18 + round(abs((now / 900) % 2 - 1) * 34), by = y - 20; if (u < .72) { R(g, INK, bx - 2, by - 14, 6, 16); R(g, '#80503a', bx, by - 12, 2, 10); R(g, '#f4cc64', bx - 2, by - 2, 6, 4); for (let i = 0; i < 6; i++) { const p = (now / 520 + i / 6) % 1; g.globalAlpha = 1 - p; R(g, i & 1 ? '#fff6c8' : '#a8ffe0', bx + round((rnd(i) - .5) * 24 * p / 2) * 2, by - round(p * 18 / 2) * 2, 2, 2); } g.globalAlpha = 1; }
    if (k > .05) bubble(g, x, y - 26, 6 + k * 27, u > .94 ? (1 - u) / .06 : .95);
  }

  // Rayleigh on his bench. k = 0 sitting with his bottle … 1 on his feet: each height of the rise is a drawing of its own legs
  function seated(g, figure, sprite, x, y, k, now, talking) {
    const step = k <= 0 ? 0 : k < .25 ? 1 : k < .5 ? 2 : k < .75 ? 3 : 4; if (k >= 1) return figure(sprite, x, y, { dir: 0, pose: 'idle', t: now });
    // the bench
    R(g, INK, x - 26, y - 18, 52, 8); R(g, '#c08a56', x - 24, y - 16, 48, 2); R(g, '#985c3e', x - 24, y - 14, 48, 2); for (const s of [-22, 18]) { R(g, INK, x + s - 2, y - 10, 6, 10); R(g, '#744331', x + s, y - 10, 2, 8); R(g, INK, x + s - 2, y - 30, 6, 14); R(g, '#744331', x + s, y - 28, 2, 12); } R(g, INK, x - 26, y - 34, 52, 6); R(g, '#985c3e', x - 24, y - 32, 48, 2);
    const down = [8, 8, 5, 3, 1][step], sip = !talking && !step && (now % 6400) > 3600 && (now % 6400) < 5200, breath = !step && (now % 2600) < 1300 ? 0 : 1;
    const o = { dir: 0, pose: 'idle', t: now }; if (sip) o.hold = { arm: 'r', to: [3, -3], w: 1 }; else if (talking) o.hold = { arm: 'r', to: [6, 2 - (floor(now / 260) % 2) * 2], w: 1, open: true }; else if (!step) o.hold = { arm: 'r', to: [7, 5], w: 1 };
    g.save(); g.beginPath(); g.rect(x - 40, y - 120, 80, 120 - 13 + down); g.clip(); const H = figure(sprite, x, y + down + (breath && !step ? 0 : 0), o); g.restore();
    // trousers and boots: thighs towards us when seated, straighter at every drawing
    const top = y - 15 + down, knee = [y - 3, y - 3, y - 5, y - 7, y - 8][step], spread = [9, 9, 7, 6, 5][step];
    for (const s of [-1, 1]) { const hip = x + s * 4, kx = x + s * spread; poly(g, [[hip - 5, top], [hip + 5, top], [kx + 5, knee], [kx - 5, knee]], INK); poly(g, [[hip - 3, top], [hip + 3, top], [kx + 3, knee - 1], [kx - 3, knee - 1]], '#5a4a3a'); R(g, INK, kx - 5, knee - 1, 10, y - knee + 1); R(g, '#5a4a3a', kx - 3, knee - 1, 6, y - knee - 3); R(g, '#3a2a24', kx - 3, y - 4, 6, 3); }
    // the bottle: in the hand when he drinks, on the plank when he does not
    if (sip && H && H.r) { const bx = x + H.r[0] - 24, by = y + down + H.r[1] - 61; bottle(g, bx - (bx & 1), by - (by & 1) - 4); } else bottle(g, x + 18, y - 24);
    return H;
  }
  const bottle = (g, x, y) => { R(g, INK, x - 2, y - 4, 6, 14); R(g, '#3f7a52', x, y - 2, 2, 10); R(g, '#c8a05a', x, y - 6, 2, 2); };

  // ================= Nick's picture of Sabaody =================
  const PICTURE = typeof Image === 'function' ? new Image() : null; if (PICTURE) PICTURE.src = 'art/story/arrival.webp';
  // k from 0 to 1: from the roots and the water at the left, up the trunks, out to the whole grove
  function picture(g, k, t) {
    if (!PICTURE || !PICTURE.complete || !PICTURE.width) return false; const W = PICTURE.width, Hh = PICTURE.height;
    const stops = [[0, .06, 1, .5], [.38, .1, .72, .5], [.72, .5, .02, .62], [1, 0, 0, 1]]; let i = 0; while (i < stops.length - 2 && k > stops[i + 1][0]) i++;
    const [a, ax, ay, as] = stops[i], [b, bx, by, bs] = stops[i + 1], u = ease((k - a) / (b - a)), s = as + (bs - as) * u, sw = W * s, sh = Hh * s;
    g.imageSmoothingEnabled = true; g.drawImage(PICTURE, (ax + (bx - ax) * u) * (W - sw), (ay + (by - ay) * u) * (Hh - sh), sw, sh, 0, 0, 640, 360); g.imageSmoothingEnabled = false;
    for (let j = 0; j < 46; j++) { const v = (t / (6 + rnd(j) * 8) + rnd(j * 3)) % 1; bubble(g, rnd(j * 7) * 660 - 10 + sin(t * .8 + j) * 9, 370 - v * 400, 3 + rnd(j * 11) * (j % 8 === 0 ? 20 : 8), min(1, (1 - v) * 2) * .85); }
    return true;
  }

  // ================= the port she comes to =================
  // Nick's picture behind, and in front of it the archipelago as the map has it, painted by the same painters as the streets and shown half as big
  // (their pixels are 2x2, so half is still crisp): grove 41, the shops, the coating dock, the carousel of the park
  const PW = 720, [qc, qg] = mk(PW, 360); let jobs = null;
  const half = (g, o, x, base) => { if (o) g.drawImage(o.c, round(x - o.ox / 2), round(base - o.oy / 2), o.c.width >> 1, o.c.height >> 1); };
  const part = (name, x, base, v = 0) => () => half(qg, SABPARTS.PARTS[name].make(v), x, base);
  function ground(g) {
    R(g, '#66cfd8', 0, 250, PW, 110); R(g, '#4fb8cc', 0, 290, PW, 70); R(g, '#3a9fc0', 0, 326, PW, 34);
    R(g, '#e4f8f4', 0, 265, PW, 3); R(g, '#8bdc6e', 0, 230, PW, 28); R(g, '#b4f08a', 0, 230, PW, 3); for (let i = 0; i < 260; i++) R(g, i & 1 ? '#6cc45c' : '#a4e87c', floor(rnd(i) * PW), 233 + floor(rnd(i * 3) * 22), 2, 2);
    R(g, '#f0e0bc', 0, 240, PW, 13); for (let x = 0; x < PW; x += 12) { R(g, '#d8c498', x, 246, 1, 7); R(g, '#d8c498', x + 6, 240, 1, 6); } R(g, '#d8c498', 0, 246, PW, 1);
    R(g, INK, 0, 256, PW, 1); R(g, '#b2724c', 0, 257, PW, 5); R(g, '#744331', 0, 262, PW, 3); for (let x = 6; x < PW; x += 22) R(g, '#4a2a26', x, 257, 2, 10);
    // the pier, coming out to where she ties up
    R(g, INK, 231, 256, 32, 58); R(g, '#b2724c', 233, 256, 28, 56); for (let y = 261; y < 312; y += 6) R(g, '#744331', 233, y, 28, 1); for (const x of [231, 259]) for (let y = 270; y <= 312; y += 21) { R(g, INK, x - 1, y - 6, 6, 9); R(g, '#985c3e', x, y - 5, 4, 7); }
  }
  function portJobs() {
    const house = (i, x, w) => () => half(qg, SABAODYART.house({ x: 0, y: 0, w, h: 4, door: w >> 1 }, i), x + w * 4 - 2, 238);
    return [
      () => ground(qg),
      () => half(qg, SABAODYART.trunk(40, 41, 7), 40, 240),
      house(1, 68, 9), house(0, 142, 10), house(3, 270, 9), house(4, 345, 10),
      () => { half(qg, SABAODYART.stall(0), 222, 244); half(qg, SABAODYART.stall(1), 280, 245); for (const x of [132, 210, 340, 428, 598]) half(qg, SABAODYART.lamp(), x, 248); },
      part('coated', 520, 250), () => { part('coatsign', 442, 246)(); part('resin', 590, 248, 1)(); part('resin', 606, 252)(); },
      () => half(qg, SABAODYART.trunk(34, 53, 3), 610, 238),
    ];
  }
  const paintPort = (all) => { jobs = jobs || portJobs(); while (jobs.length) { const job = jobs.shift(); try { job(); } catch (e) { console.error(e); } if (!all) break; } };
  let wheel = null;
  function port(ctx, real, doc, figure, crew, now) {
    paintPort(true); const t = real - 20, cam = round(ease(t / 14) * 40) * 2, k = ease(t / 8);
    ctx.save(); ctx.imageSmoothingEnabled = true; if (PICTURE && PICTURE.complete && PICTURE.width) ctx.drawImage(PICTURE, -cam, -80, PW, 360); ctx.imageSmoothingEnabled = false;
    ctx.drawImage(qc, -cam, 0);
    if (!wheel) try { wheel = SABAODYART.finish(SABPARTS.PARTS.carousel.frames(0)); } catch (e) { wheel = {}; console.error(e); }
    if (wheel.L) half(ctx, { c: wheel.L[floor(now / 130) % wheel.L.length], ox: wheel.ox, oy: wheel.oy }, 668 - cam, 252);
    for (let i = 0; i < 26; i++) R(ctx, i % 3 ? '#8cdce4' : '#d8f6f4', ((i * 67 + floor(real * (6 + i % 5))) % 660) - 10, 270 + (i * 11) % 84, 10 + (i % 4) * 3, 2);
    // she comes in from the left, bow first, and stops beside the pier
    const sx = round(-190 + k * 194) - (cam - 80) * (1 - k), sy = 318 + round(sin(real * 1.7) * (k < 1 ? 1.5 : .8)), P = berth(doc);
    for (let i = 0; i < 14; i++) { const u = (real * .8 + i / 14) % 1; if (k < .97) R(ctx, '#f0fcfc', round(sx + 20 - u * 80), sy - 3 + (i % 3) * 3, 8, 2); }
    turned(ctx, P, round(sx), sy - P.height + 6); ctx.globalAlpha = .8; R(ctx, '#3a9fc0', round(sx) + 8, sy, P.width - 16, 4); ctx.globalAlpha = 1;
    // ashore, one behind the other: along her rail to the pier, up it, and out on to the path
    crew.forEach((c, i) => { const u = (t - 8.6 - i * .9) / 4.4; if (u <= 0) return; const px = 247 - cam, way = [[px - 26, 300, 0], [px, 303, .2], [px, 249, .7], [px + 60 - i * 26, 248, 1]]; let j = 0; while (j < 2 && u > way[j + 1][2]) j++; const [ax, ay, a] = way[j], [bx, by, b] = way[j + 1], v = min(1, (u - a) / (b - a)); figure(c.sprite, round((ax + (bx - ax) * v) / 2) * 2, round((ay + (by - ay) * v) / 2) * 2, { dir: u >= 1 ? 0 : j === 1 ? 2 : bx >= ax ? 1 : 3, pose: u < 1 ? 'walk' : 'idle', t: now + i * 300 }); });
    for (let i = 0; i < 30; i++) { const u = (real / (7 + rnd(i) * 7) + rnd(i * 3)) % 1; bubble(ctx, rnd(i * 7) * 660 - 10 + sin(real + i) * 6, 320 - u * 320, 3 + rnd(i * 11) * (i % 8 === 0 ? 18 : 7), min(1, (1 - u) * 2) * .85); }
    ctx.restore(); if (real < 20.7) { ctx.fillStyle = `rgba(5,7,11,${1 - (real - 20) / .7})`; ctx.fillRect(0, 0, 640, 360); }
  }
  let berthPic = null, berthDoc = null;
  function berth(doc) { if (!berthPic || berthDoc !== doc) { const [c, g] = mk(150, 100); try { SHIPSIDE.preview(g, 150, 100, doc, 0, true); } catch (e) {} berthPic = c; berthDoc = doc; } return berthPic; }

  // ================= the arrival =================
  // drawn 320 x 180 and shown twice as big. u = seconds. The camera starts on the open sea and ends at the landing
  const AW = 320, AH = 180, [ac, ag] = mk(AW, AH), LEN = 36;
  let shipPic = null, shipDoc = null;
  function ship(doc) { if (!shipPic || shipDoc !== doc) { const [c, g] = mk(130, 86); try { SHIPSIDE.preview(g, 130, 86, doc, 0, true); shipPic = c; shipDoc = doc; } catch (e) { shipPic = c; } } return shipPic; }
  function mangrove(g, x, base, w, c, s, hi) { // one of the great striped trunks, its roots standing in the sea
    R(g, c, x - w / 2, 0, w, base - w); for (let y = 6; y < base - w; y += 13) { R(g, s, x - w / 2, y + round(sin(x + y) * 2), w, 3); } R(g, hi, x - w / 2 + 2, 0, max(1, w / 8), base - w);
    for (const [k, l] of [[-1.5, 1], [-.75, .7], [0, .5], [.75, .75], [1.5, 1.05]]) { const tx = x + k * w; poly(g, [[x + k * w * .2 - w * .16, base - w * 1.5], [x + k * w * .2 + w * .16, base - w * 1.5], [tx + w * .14, base - w * .5 * l], [tx + w * .1, base], [tx - w * .1, base], [tx - w * .14, base - w * .5 * l]], c); R(g, s, round(tx - w * .1), base - 2, round(w * .2), 2); }
  }
  function otherShip(g, x, y, s, t) { poly(g, [[x - 16 * s, y - 6 * s], [x + 18 * s, y - 7 * s], [x + 11 * s, y + 2 * s], [x - 11 * s, y + 2 * s]], '#3a2a32'); R(g, '#3a2a32', x, y - 30 * s, 2, 24 * s); R(g, '#3a2a32', x - 10 * s, y - 24 * s, 1, 18 * s); poly(g, [[x + 2, y - 28 * s], [x + 13 * s, y - 24 * s], [x + 11 * s, y - 12 * s], [x + 2, y - 11 * s]], '#cfc8b8'); poly(g, [[x - 9 * s, y - 23 * s], [x - 2, y - 20 * s], [x - 3, y - 10 * s], [x - 9 * s, y - 9 * s]], '#cfc8b8'); g.globalAlpha = .9; R(g, '#e8f8ff', x - 18 * s, y + 2 * s + round(sin(t * 2 + x)), 36 * s, 1); g.globalAlpha = 1; }
  // 0–9 the open sea · 9–20 Nick's picture · then back to the ship as she comes alongside
  function arrival(ctx, real, doc, figure, crew, now) {
    if (real >= 20) return port(ctx, real, doc, figure, crew, now);
    paintPort(false); // the port is painted a piece at a time while we are still at sea
    const t = min(real, 9);
    if (real >= 9 && real < 20 && picture(ctx, (real - 9) / 11, real)) { const f = min(1, (real - 9) / .7, (20 - real) / .7); if (f < 1) { ctx.fillStyle = `rgba(5,7,11,${1 - max(0, f)})`; ctx.fillRect(0, 0, 640, 360); } return; }
    const g = ag, pan = ease((t - 4) / 14) * 420, sea = 112;
    // sky and sea
    const sky = ['#5aa8d8', '#70bce2', '#8ccfe8', '#aee0ea', '#d4efe6', '#f4f4da']; for (let i = 0; i < sky.length; i++) R(g, sky[i], 0, i * sea / 6 | 0, AW, (sea / 6 | 0) + 2);
    for (let i = 0; i < 6; i++) { const x = ((i * 97 + t * 2 - pan * .05) % (AW + 80) + AW + 80) % (AW + 80) - 40, y = 14 + (i * 29) % 46; R(g, '#f8fcf4', x, y, 30, 4); R(g, '#f8fcf4', x + 6, y - 3, 16, 3); R(g, '#e4f2ee', x - 6, y + 4, 40, 2); }
    // the island: it comes into view from the right as the camera turns
    const far = 300 - pan * .42; for (let i = 0; i < 9; i++) mangrove(g, far + i * 62 + (i % 2) * 14, sea + 2, 12 + (i % 3) * 3, '#6f9aa8', '#88b2ba', '#98c0c4');
    const sc = 1 - ease((t - 7) / 3); if (sc > 0) { g.globalAlpha = sc * .7; R(g, '#f4f4da', 0, 70, AW, 46); g.globalAlpha = 1; } // the haze it comes out of
    R(g, '#2f7fae', 0, sea, AW, AH - sea); for (let j = 0; j < 14; j++) { const y = sea + 2 + j * j * .34 + j * 1.4; for (let i = 0; i < 16; i++) { const x = ((i * 41 + j * 67 + t * (4 + j) - pan * (.3 + j * .05)) % (AW + 30) + AW + 30) % (AW + 30) - 15; R(g, j < 4 ? '#8cc8d8' : (i + j) % 3 ? '#4a9cc4' : '#1f5f8c', x, round(y), 4 + j, 1); } }
    // the near trunks, the town under them and the bubble domes
    const mid = 470 - pan; for (const [dx, w] of [[0, 30], [150, 42], [330, 34], [455, 48]]) { const x = mid + dx; if (x > -90 && x < AW + 90) mangrove(g, x, 134, w, '#6a5468', '#a8b86a', '#8a708a'); }
    R(g, '#4a7a4a', mid + 36, 124, 520, 6); R(g, '#8ab85a', mid + 36, 122, 520, 3); R(g, '#2f5a48', mid + 36, 130, 520, 4);
    for (const [dx, w, roof, wall] of [[52, 22, '#d8645a', '#f4e4c4'], [82, 16, '#4a8ab8', '#f0d8b0'], [200, 26, '#e8a04a', '#f8ecd0'], [236, 18, '#7a5aa8', '#f4e4c4'], [266, 22, '#4aa890', '#f0d8b0'], [382, 28, '#d8645a', '#f8ecd0']]) { const x = mid + dx; if (x < -40 || x > AW + 10) continue; const h = w * .8 | 0; R(g, INK, x - 1, 122 - h - 1, w + 2, h + 1); R(g, wall, x, 122 - h, w, h); poly(g, [[x - 3, 122 - h], [x + w / 2, 122 - h - w * .5], [x + w + 3, 122 - h]], roof); R(g, '#5a3a3a', x + w / 2 - 2, 114, 4, 8); R(g, '#7ac8e8', x + 3, 122 - h + 3, 4, 4); R(g, '#7ac8e8', x + w - 7, 122 - h + 3, 4, 4); }
    for (const [dx, r] of [[120, 17], [305, 22]]) { const x = mid + dx; if (x < -30 || x > AW + 30) continue; R(g, '#f4e4c4', x - 9, 110, 18, 12); poly(g, [[x - 11, 110], [x, 102], [x + 11, 110]], '#4a8ab8'); bubble(g, x, 122 - r + 3, r, .9); }
    // bubble carriages on their way between the groves
    for (let i = 0; i < 3; i++) { const x = ((mid + 80 + i * 170 + t * (9 + i * 4)) % 620 + 620) % 620 - 60, y = 62 + i * 14 + round(sin(t * 1.6 + i) * 3); if (t < 7) break; bubble(g, x, y - 9, 8, .95); R(g, INK, x - 6, y + 2, 12, 3); R(g, '#c08a56', x - 5, y + 2, 10, 1); R(g, INK, x, y - 2, 1, 4); R(g, '#4a3a5a', x - 2, y - 2, 4, 4); R(g, '#e8b890', x - 1, y - 5, 3, 3); }
    // the other ships, waiting at their piers
    for (const [dx, s, y] of [[30, .8, 137], [150, 1, 143], [262, .7, 135]]) { const x = 500 - pan * 1.05 + dx; if (x > -30 && x < AW + 30) { otherShip(g, x, y, s, t); R(g, '#6a4a38', x + 20 * s, y - 2, 14, 3); R(g, '#3a2a28', x + 20 * s + 2, y + 1, 2, 7); R(g, '#3a2a28', x + 20 * s + 10, y + 1, 2, 7); } }
    // our ship: on the open sea at first, then she comes alongside
    const sx = t < 8 ? 40 + t * 6 : 88 + (t - 8) * 8, sy = 152 + round(sin(t * 1.7) * 1.4);
    turned(g, ship(doc), round(sx - 34), sy - 78);
    g.globalAlpha = .85; R(g, '#2f7fae', sx - 40, sy + 2, 150, 5); for (let i = 0; i < 16; i++) { const u = (t * .9 + i / 16) % 1; R(g, '#e8f8ff', sx - 20 - u * 56 + (i % 4) * 3, sy + 1 + (i % 3) * 2, 5, 1); R(g, '#bfe8f4', sx + (i * 7) % 66, sy + 2 + (i % 2), 3, 1); } g.globalAlpha = 1;
    // bubbles rise from the roots, more of them the nearer we come
    const many = ease((t - 6) / 6) * 34; for (let i = 0; i < many; i++) { const u = (t / (7 + rnd(i) * 7) + rnd(i * 3)) % 1, x = ((rnd(i * 7) * 700 - pan * .9 + 130) % 420 + 420) % 420 - 50 + sin(t + i) * 5; bubble(g, x, 150 - u * 170, 2 + rnd(i * 11) * (i % 9 === 0 ? 11 : 5), min(1, (1 - u) * 2) * .9); }
    ctx.drawImage(ac, 0, 0, AW * 2, AH * 2);
  }

  // the preview draws her with the figurehead to the left: turned round, so that she goes bow first to the right
  function turned(g, P, x, y) { g.save(); g.translate(x + P.width, y); g.scale(-1, 1); g.drawImage(P, 0, 0); g.restore(); }

  // the cove the ship scenes play in: Nick's picture, and at its foot the sea in the colours of the map
  function cove(g, x, y, w, water, t) {
    if (PICTURE && PICTURE.complete && PICTURE.width) { g.imageSmoothingEnabled = true; g.drawImage(PICTURE, round(x), y, w, round(w / 2)); g.imageSmoothingEnabled = false; }
    const u = w / 1120, W = g.canvas.width, Hh = g.canvas.height, band = (c, at) => R(g, c, 0, round(water + at * u), W, Hh);
    band('#e4f8f4', 0); band('#66cfd8', 4); band('#4fb8cc', 34); band('#3a9fc0', 70);
    for (let i = 0; i < 46; i++) R(g, i % 3 ? '#8cdce4' : '#d8f6f4', round(((i * 67 + t * (6 + i % 5)) % (W + 40)) - 20), round(water + (10 + (i * 11) % 90) * u), round((10 + (i % 4) * 4) * u), u > .6 ? 2 : 1);
  }

  // ================= along the hull =================
  const [hc, hg] = mk(520, 344), [bc, bg] = mk(320, 180);
  // the look over the ship: the view glides after the words, and he walks the length of her at one steady pace, turning at the ends
  const LOOK = { last: -1e9, t0: 0, k: 0 };
  function hull(ctx, word, doc, figure, rayleigh, now, coating) { // word = 0 at the first line, 1 at the last. coating: he has started work
    if (now - LOOK.last > 500) { LOOK.t0 = now; LOOK.k = word; } LOOK.k += (word - LOOK.k) * min(1, max(0, now - LOOK.last) / 450); LOOK.last = now; const k = LOOK.k;
    try { SHIPSIDE.preview(hg, 520, 344, doc, now); } catch (e) {}
    const g = bg, sx = round(-20 - k * 170), t = now / 1000;
    cove(ctx, -k * 220, -190, 1120, 238, t);
    g.clearRect(0, 0, 320, 180); g.drawImage(hc, sx, -188, 520, 344);
    R(g, '#4fb8cc', 0, 150, 320, 8); for (let i = 0; i < 20; i++) R(g, '#e8f8ff', (i * 37 + now / 120) % 330 - 5, 150 + (i % 3) * 2, 6, 1);
    R(g, INK, 0, 157, 320, 2); R(g, '#b2724c', 0, 159, 320, 6); R(g, '#744331', 0, 165, 320, 15); for (let x = -((k * 170) % 26); x < 320; x += 26) R(g, '#4a2a26', round(x), 159, 1, 21);
    for (let i = 0; i < 14; i++) { const u = (now / 6000 + rnd(i)) % 1; bubble(g, rnd(i * 5) * 320, 160 - u * 150, 2 + rnd(i * 9) * 5, (1 - u) * .8); }
    ctx.drawImage(bc, 0, 0, 640, 360);
    if (coating) return working(ctx, k, figure, rayleigh, now);
    if (rayleigh) { const SPAN = 300, gone = (now - LOOK.t0) * .055, u = gone % (SPAN * 2), x = 140 + round(u < SPAN ? u : SPAN * 2 - u); big(ctx, figure, rayleigh, x, 340, { dir: u < SPAN ? 1 : 3, pose: 'walk', t: gone * 4 }); }
  }

  const big = (ctx, figure, sprite, x, y, o) => { ctx.save(); ctx.translate(x, y); ctx.scale(2, 2); const H = figure(sprite, 0, 0, o); ctx.restore(); return H; };
  // his brush, the fist closed round its handle, the head to the left of (hx, hy)
  function brush(ctx, hx, hy) {
    R(ctx, INK, hx - 16, hy - 4, 26, 8); R(ctx, '#985c3e', hx - 14, hy - 2, 22, 4); R(ctx, '#c08a56', hx - 14, hy - 2, 22, 2);
    R(ctx, INK, hx - 24, hy - 10, 10, 20); R(ctx, '#9aa4b8', hx - 22, hy - 8, 6, 16);
    R(ctx, INK, hx - 36, hy - 12, 14, 24); R(ctx, '#f4cc64', hx - 34, hy - 10, 10, 20); for (let j = -8; j < 10; j += 4) R(ctx, '#c89838', hx - 34, hy + j, 8, 2); R(ctx, '#a8ffe0', hx - 36, hy - 10, 4, 20);
    // the fist, closed round the handle
    R(ctx, INK, hx - 6, hy - 6, 12, 12); R(ctx, '#e8b890', hx - 4, hy - 4, 8, 8); R(ctx, '#c88a68', hx - 4, hy + 2, 8, 2);
  }
  // the brush and the resin
  function working(ctx, k, figure, rayleigh, now) {
    const x = 196 + round(sin(now / 1100) * 14) * 2, y = 340, lift = abs((now / 800) % 2 - 1);
    const H = big(ctx, figure, rayleigh, x, y, { dir: 3, pose: 'idle', t: now, hold: { arm: 'r', to: [9, -6 + round(lift * 10)], w: 1 } }); if (!H || !H.r) return;
    // where the hand is (he looks to the left, and he is drawn twice as big): the handle goes through the fist, the head of the brush out in front of it
    const hx = round((x - (H.r[0] - 24) * 2) / 2) * 2, hy = round((y + (H.r[1] - 61) * 2) / 2) * 2;
    brush(ctx, hx, hy);
    for (let i = 0; i < 22; i++) { const p = (now / 900 + rnd(i)) % 1; ctx.globalAlpha = 1 - p; R(ctx, i % 3 ? '#fff6c8' : '#a8ffe0', round((hx - 36 - rnd(i * 5) * 46 * p) / 2) * 2, round((hy + (rnd(i * 9) - .5) * 70 * p) / 2) * 2, 4, 4); } ctx.globalAlpha = 1;
    R(ctx, INK, x + 26, 320, 26, 18); R(ctx, '#80503a', x + 28, 322, 22, 14); R(ctx, '#f4cc64', x + 28, 318, 22, 4);
  }

  // ================= the other moving pictures, drawn 320 x 180 =================
  const [mc, mg] = mk(AW, AH);
  function sea(g, pan, t) { const sky = ['#5aa8d8', '#70bce2', '#8ccfe8', '#aee0ea', '#d4efe6', '#f4f4da']; for (let i = 0; i < 6; i++) R(g, sky[i], 0, i * 18, AW, 20); for (let i = 0; i < 8; i++) mangrove(g, ((i * 67 - pan * .4) % 520 + 520) % 520 - 60, 108, 12 + (i % 3) * 3, '#6f9aa8', '#88b2ba', '#98c0c4'); R(g, '#2f7fae', 0, 108, AW, AH - 108); for (let j = 0; j < 14; j++) { const y = 110 + j * j * .34 + j * 1.4; for (let i = 0; i < 16; i++) { const x = ((i * 41 + j * 67 + t * (4 + j) - pan * (.3 + j * .05)) % 350 + 350) % 350 - 15; R(g, j < 4 ? '#8cc8d8' : (i + j) % 3 ? '#4a9cc4' : '#1f5f8c', x, round(y), 4 + j, 1); } } }
  const rising = (g, n, t) => { for (let i = 0; i < n; i++) { const u = (t / (7 + rnd(i) * 7) + rnd(i * 3)) % 1; bubble(g, rnd(i * 7) * 340 - 10 + sin(t + i) * 5, 182 - u * 195, 2 + rnd(i * 11) * (i % 9 === 0 ? 10 : 5), min(1, (1 - u) * 2) * .85); } };
  // she is taken round to a quiet cove: the picture slides by behind her
  function relocate(ctx, k, doc, figure, rayleigh, now) {
    const t = now / 1000, e = ease(k);
    cove(ctx, -e * 440, -150, 1100, 292, t);
    const P = ship(doc), sx = round(20 + e * 300), sy = 326 + round(sin(t * 1.7) * 2);
    for (let i = 0; i < 16; i++) { const u = (t * .7 + i / 16) % 1; if (k < .92) R(ctx, '#f0fcfc', round(sx + 30 - u * 130), sy - 4 + (i % 3) * 5, 12, 2); }
    ctx.save(); ctx.translate(sx, sy - 140); ctx.scale(2, 2); turned(ctx, P, 0, 0); ctx.restore();
    ctx.globalAlpha = .85; R(ctx, '#4fb8cc', sx + 16, sy, P.width * 2 - 32, 10); ctx.globalAlpha = 1; for (let i = 0; i < 12; i++) R(ctx, '#d8f6f4', sx + 20 + ((i * 47 + floor(t * 30)) % (P.width * 2 - 50)), sy + 1 + (i % 3) * 3, 12, 2);
    for (let i = 0; i < 26; i++) { const u = (t / (7 + rnd(i) * 7) + rnd(i * 3)) % 1; bubble(ctx, rnd(i * 7) * 660 - 10 + sin(t + i) * 6, 340 - u * 340, 3 + rnd(i * 11) * (i % 9 === 0 ? 18 : 7), min(1, (1 - u) * 2) * .85); }
  }
  // the camera draws back: Rayleigh at work, the roots, the bubbles, and far off a patrol
  const [ec, eg] = mk(AW, AH);
  function ending(ctx, k, doc, figure, rayleigh, now) {
    const g = mg, t = now / 1000; cove(g, -20 - k * 30, -34, 392, 126, t);
    // the far bridge and the patrol on it
    R(g, '#4a3a4e', 196, 92, 124, 3); for (let x = 200; x < 320; x += 16) R(g, '#4a3a4e', x, 95, 2, 13); const lead = 322 - ((k * 120) % 130); for (let i = 0; i < 4; i++) { const x = round(lead + i * 7), b = floor(t * 4 + i) & 1; if (x < 196 || x > 318) continue; R(g, '#f4f6fa', x, 83 - b, 4, 7); R(g, '#2f5fae', x, 87 - b, 4, 2); R(g, '#e8b890', x + 1, 80 - b, 3, 3); R(g, '#f4f6fa', x + 1, 78 - b, 3, 2); R(g, '#2a2a3a', x + (b ? 0 : 2), 90, 2, 2); }
    const sx = 108, sy = 142 + round(sin(t * 1.5)); turned(g, ship(doc), sx, sy - 66); for (let i = 0; i < 26; i++) R(g, i & 1 ? '#4a9cc4' : '#8cc8d8', sx - 6 + (i * 23 + floor(t * 6)) % 140, sy + 14 + (i % 3) * 2, 6, 1);
    // the bubble has begun at her stern: an arc of it, and no more
    g.globalAlpha = .9; for (let i = 0; i <= 90; i++) { const a = PI * (.62 + i / 90 * .8); R(g, '#dff8ff', round(sx + 44 + cos(a) * 46), round(sy - 20 + sin(a) * 46), 1, 1); } g.globalAlpha = 1;
    // the raft he works from
    const rx = sx + 8, ry = sy + 12, up = floor(t * 2.4) & 1; R(g, INK, sx - 17, ry - 1, 36, 5); R(g, '#6a4a38', sx - 16, ry, 34, 3);
    rising(g, 30, t);
    // drawing back: from close on him to the whole cove
    const z = 2.6 - 1.6 * ease(min(1, k / .75)), w = AW / z, h = AH / z, x0 = min(AW - w, max(0, rx + 20 - w / 2)), y0 = min(AH - h, max(0, ry - 20 - h / 2)); eg.clearRect(0, 0, AW, AH); eg.drawImage(mc, x0, y0, w, h, 0, 0, AW, AH); ctx.drawImage(ec, 0, 0, AW * 2, AH * 2);
    // him on the raft, drawn as he is in the world, the same brush going up and down in his hand
    ctx.save(); ctx.translate((rx - x0) * z * 2, (ry - y0) * z * 2); ctx.scale(z, z);
    const H = figure(rayleigh, 0, 0, { dir: 1, pose: 'idle', t: now, hold: { arm: 'r', to: [9, up ? -10 : -2], w: 1 } });
    if (H && H.r) { const hx = H.r[0] - 24, hy = H.r[1] - 61; ctx.save(); ctx.translate(hx, hy); ctx.scale(-.5, .5); brush(ctx, 0, 0); ctx.restore(); if (up) glint(ctx, round(hx + 22), round(hy - 3), now); }
    ctx.restore();
  }
  // the bubble craft of Sabaody, one model for the ride and for its posts: a great soap bubble in a rope net, a wicker car with a brass rim,
  // two small floats at its sides and a pennant. Drawn in two sheets, so that the rider sits between the back of the car and its front. r = the bubble's radius
  const CRAFT = {};
  function craft(r) {
    if (CRAFT[r]) return CRAFT[r];
    const w = r * 3, cx = w >> 1, cy = r + 8, top = round(cy + r * 1.55), bw = round(r * .9), bh = round(r * .62), h = top + bh + 6, big = r > 20;
    const [back, b] = mk(w, h), [front, g] = mk(w, h);
    // the bubble: thin film, a rim that turns through the colours, two windows of light
    b.globalAlpha = .16; disc(b, cx, cy, r, '#dff8ff'); b.globalAlpha = .14; disc(b, cx - round(r * .22), cy - round(r * .22), round(r * .7), '#ffffff'); b.globalAlpha = 1;
    const ring = (rad, cols, a, from = 0, to = PI * 2) => { b.globalAlpha = a; for (let i = 0, n = round(rad * 9); i <= n; i++) { const u = from + (to - from) * i / n; R(b, cols[floor((u / (PI * 2) + 1) * 9) % cols.length], round(cx + cos(u) * rad), round(cy + sin(u) * rad)); } b.globalAlpha = 1; };
    ring(r, ['#ffffff', '#bff2ff', '#ffc4ec', '#fff2b0', '#baffd8'], 1); ring(r - 1, ['#8fd8f0', '#c8e8ff', '#f0b0e0'], .75);
    ring(r - round(r * .18), ['#ffffff'], .9, PI * 1.08, PI * 1.42); ring(r - round(r * .18) - 1, ['#ffffff'], .9, PI * 1.12, PI * 1.36); ring(r - round(r * .14), ['#baffd8', '#ffc4ec'], .7, PI * .14, PI * .4);
    R(b, '#ffffff', cx - round(r * .34), cy - round(r * .62), big ? 4 : 2, big ? 3 : 2);
    // the net over its lower half, down to the car
    const rope = (c, x0, y0, x1, y1) => { const n = round(hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) R(c, i % 4 < 2 ? '#c8a05a' : '#8a6438', round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)); };
    for (const s of [-1, 1]) { rope(b, cx + s * r * .96, cy + r * .2, cx + s * bw, top); rope(b, cx + s * r * .55, cy + r * .82, cx + s * bw * .9, top); rope(b, cx + s * r * .96, cy + r * .2, cx + s * r * .55, cy + r * .82); }
    rope(b, cx - r * .55, cy + r * .82, cx, cy + r); rope(b, cx + r * .55, cy + r * .82, cx, cy + r);
    // the back of the car
    R(b, INK, cx - bw - 1, top - 2, bw * 2 + 2, 5); R(b, '#744331', cx - bw, top - 1, bw * 2, 4);
    // its front: wicker, round at the bottom, a brass rim
    const seat = top + 3; poly(g, [[cx - bw - 3, seat - 1], [cx + bw + 3, seat - 1], [cx + bw - 2, seat + bh * .7], [cx + bw * .6, seat + bh], [cx - bw * .6, seat + bh], [cx - bw + 2, seat + bh * .7]], INK);
    poly(g, [[cx - bw - 1, seat + 1], [cx + bw + 1, seat + 1], [cx + bw - 3, seat + bh * .66], [cx + bw * .56, seat + bh - 2], [cx - bw * .56, seat + bh - 2], [cx - bw + 3, seat + bh * .66]], '#b2724c');
    for (let y = seat + 4; y < seat + bh - 2; y += 3) for (let x = -bw + 4; x < bw - 4; x += 4) R(g, ((x + y) >> 1) & 1 ? '#c8905a' : '#8a5636', cx + x, y, 3, 2);
    R(g, INK, cx - bw - 4, seat - 3, bw * 2 + 8, 5); R(g, '#f4cc64', cx - bw - 3, seat - 2, bw * 2 + 6, 3); R(g, '#fff0b8', cx - bw - 3, seat - 2, bw * 2 + 6, 1); R(g, '#a87a2a', cx - bw - 3, seat, bw * 2 + 6, 1);
    // the floats at its sides
    for (const s of [-1, 1]) { const fx = cx + s * (bw + round(r * .2)), fy = seat + round(bh * .5), fr = max(3, round(r * .2)); g.globalAlpha = .4; disc(g, fx, fy, fr, '#dff8ff'); g.globalAlpha = 1; g.fillStyle = '#dff8ff'; for (let i = 0; i < fr * 9; i++) { const u = i / (fr * 9) * PI * 2; g.fillRect(round(fx + cos(u) * fr), round(fy + sin(u) * fr), 1, 1); } R(g, '#ffffff', fx - (fr >> 1), fy - (fr >> 1), 2, 2); R(g, '#8a6438', fx - s * fr, fy, 2, 1); }
    return (CRAFT[r] = { back, front, cx, top, seat, foot: seat + bh, pennant: [cx + bw, top - 2] });
  }
  // x, y = where the bottom of the car is, in pixels of the screen (or the street); every pixel of the model is 2 x 2. rider = a function that draws who sits in it
  function bubbleCraft(g, r, x, y, now, rider) {
    const c = craft(r), x0 = round((x - c.cx * 2) / 2) * 2, y0 = round((y - c.foot * 2) / 2) * 2;
    g.imageSmoothingEnabled = false; g.drawImage(c.back, x0, y0, c.back.width * 2, c.back.height * 2);
    if (rider) { const seatY = y0 + c.seat * 2; g.save(); g.beginPath(); g.rect(x0, y0, c.back.width * 2, c.seat * 2 + 2); g.clip(); rider(x0 + c.cx * 2, seatY); g.restore(); }
    g.drawImage(c.front, x0, y0, c.front.width * 2, c.front.height * 2);
    // the pennant at the back post
    const px = x0 + c.pennant[0] * 2, py = y0 + c.pennant[1] * 2, len = r > 20 ? 26 : 14; R(g, INK, px, py - len, 2, len); for (let i = 0; i < (r > 20 ? 9 : 5); i++) R(g, '#dc4c6a', px + 2 + i * 2, py - len + (floor(now / 140 + i / 2) % 2) * 2 + (i >> 1), 2, (r > 20 ? 10 : 6) - i);
  }

  // the bubble ride: Nick's picture goes by behind, the map's own quay and houses underneath, nearer and so faster
  function ride(ctx, k, figure, sprite, now) {
    const t = now / 1000, e = ease(k); paintPort(true);
    ctx.save(); ctx.imageSmoothingEnabled = true; if (PICTURE && PICTURE.complete && PICTURE.width) ctx.drawImage(PICTURE, -round(e * 480), -150, 1120, 560); ctx.imageSmoothingEnabled = false;
    const near = round(e * 360) * 2; for (let x = -near; x < 640; x += PW) ctx.drawImage(qc, x, 50); ctx.restore();
    for (let i = 0; i < 30; i++) { const u = (t / (7 + rnd(i) * 7) + rnd(i * 3)) % 1; bubble(ctx, rnd(i * 7) * 660 - 10 + sin(t + i) * 6, 340 - u * 340, 3 + rnd(i * 11) * (i % 9 === 0 ? 18 : 7), min(1, (1 - u) * 2) * .85); }
    const x = round(120 + ease(k) * 60) * 2, y = round(136 + sin(t * 2.2) * 4 - sin(k * PI) * 26 + (k > .8 ? (k - .8) * 200 : 0) + (k < .2 ? (.2 - k) * 120 : 0)) * 2;
    bubbleCraft(ctx, 30, x, y, now, (sx, sy) => big(ctx, figure, sprite, sx, sy + 30, { dir: 1, pose: 'idle', t: now }));
  }

  // what the big figure of the menus cannot wear: a Marine’s cap, painted on his finished portrait (160 x 192)
  function dress(g) { poly(g, [[46, 36], [50, 17], [68, 8], [96, 8], [112, 18], [114, 36]], INK); poly(g, [[49, 34], [53, 19], [69, 11], [95, 11], [109, 20], [111, 34]], '#f4f6fa'); poly(g, [[49, 29], [111, 29], [111, 35], [49, 35]], '#2f5fae'); poly(g, [[68, 35], [116, 35], [120, 41], [72, 40]], INK); poly(g, [[72, 36], [114, 36], [117, 39], [74, 39]], '#24488a'); poly(g, [[74, 18], [90, 18], [87, 23], [77, 23]], '#2f5fae'); R(g, '#f4cc64', 80, 30, 4, 4); }

  // the coating shown off on a small boat by the worker's shed (A1-02)
  function showing(ctx, k, doc, figure, rayleigh, now) {
    const g = mg, t = now / 1000; cove(g, -70, -40, 392, 122, t); const sx = 118, sy = 140 + round(sin(t * 1.5)), P = ship(doc); turned(g, P, sx, sy - 66);
    R(g, INK, 0, 156, 320, 2); R(g, '#b2724c', 0, 158, 120, 6); R(g, '#744331', 0, 164, 120, 16);
    const grow = max(0, min(1, (k - .4) / .5)); if (grow > 0) { const r = 26 + grow * 58, cx = sx + 64, cy = sy - 24; g.globalAlpha = .16 * grow; disc(g, cx, cy, round(r), '#dff8ff'); g.globalAlpha = .9; for (let i = 0, n = round(r * 8); i < n; i++) { const a = i / n * PI * 2; if (a > PI * (.5 - grow) && a < PI * (.5 + grow)) continue; R(g, i % 7 ? '#dff8ff' : '#ffc4ec', round(cx + cos(a) * r), round(cy + sin(a) * r)); } R(g, '#ffffff', cx - round(r * .5), cy - round(r * .6), 3, 2); g.globalAlpha = 1; }
    rising(g, 24, t); ctx.imageSmoothingEnabled = false; ctx.drawImage(mc, 0, 0, 640, 360);
    const stroke = abs((now / 600) % 2 - 1); ctx.save(); ctx.translate(214, 316); ctx.scale(2, 2); const H = figure(WORKER, 0, 0, { dir: 1, pose: 'idle', t: now, hold: { arm: 'r', to: [9, -4 - round(stroke * 8)], w: 1 } }); if (H && H.r) { ctx.translate(H.r[0] - 24, H.r[1] - 61); ctx.scale(-.5, .5); brush(ctx, 0, 0); } ctx.restore();
  }
  // Rayleigh's work (A1-10): the resin, the hull, the brush, the strokes, and one bubble that closes slowly round her
  function coat(ctx, k, doc, figure, rayleigh, now) {
    const t = now / 1000, part = k < .17 ? 0 : k < .32 ? 1 : k < .46 ? 2 : k < .66 ? 3 : 4;
    if (part < 4) {
      hull(ctx, .25 + part * .12, doc, figure, null, now, false);
      const pot = (x) => { R(ctx, INK, x, 316, 30, 24); R(ctx, '#80503a', x + 2, 318, 26, 20); R(ctx, '#f4cc64', x + 2, 314, 26, 6); };
      if (part === 0) { pot(300); big(ctx, figure, rayleigh, 270, 340, { dir: 1, pose: 'idle', t: now, hold: { arm: 'r', to: [9, 2 + round(sin(t * 7) * 3)], w: 1 } }); }
      else if (part === 1) { pot(120); big(ctx, figure, rayleigh, 200 + round((k - .17) * 1200), 340, { dir: 1, pose: 'walk', t: now / 3 }); }
      else if (part === 2) { pot(360); const H = big(ctx, figure, rayleigh, 320, 340, { dir: 3, pose: 'idle', t: now, hold: { arm: 'r', to: [8, -12], w: 1 } }); if (H && H.r) brush(ctx, 320 - (H.r[0] - 24) * 2, 340 + (H.r[1] - 61) * 2); }
      else working(ctx, k, figure, rayleigh, now);
      return;
    }
    const g = mg; cove(g, -30, -34, 392, 126, t); const sx = 108, sy = 142 + round(sin(t * 1.5)); turned(g, ship(doc), sx, sy - 66);
    const u = min(1, (k - .66) / .26), cx = sx + 64, cy = sy - 26, r = 84; g.globalAlpha = .12 * u; disc(g, cx, cy, r, '#dff8ff'); g.globalAlpha = .9; for (let i = 0; i <= 300; i++) { const a = PI - PI * u + i / 300 * PI * 2 * u; R(g, i % 9 ? '#dff8ff' : '#ffc4ec', round(cx + cos(a) * r), round(cy + sin(a) * r)); } if (u >= 1) { R(g, '#ffffff', cx - 44, cy - 52, 5, 2); R(g, '#ffffff', cx - 50, cy - 45, 2, 3); } g.globalAlpha = 1;
    const rx = 66, ry = 156; R(g, INK, rx - 17, ry - 1, 36, 5); R(g, '#6a4a38', rx - 16, ry, 34, 3); rising(g, 30, t); ctx.imageSmoothingEnabled = false; ctx.drawImage(mc, 0, 0, 640, 360);
    ctx.save(); ctx.translate(rx * 2, ry * 2); const H = figure(rayleigh, 0, 0, { dir: 1, pose: 'idle', t: now }); ctx.restore();
  }
  const WORKER = { gender: 'masc', body: 'avg', age: 'adult', race: 'human', style: 'bare', weapon: 'unarmed', look: { skin: 2, hair: 'swept', hairColor: 2, eye: 0, face: 'soft', scar: 'none', tattoo: 'none', beard: 'stubble', clothes: 'vest', clothColor: 0, clothHex: '#4f7fa8', trimHex: '#f3e6c4', pantsHex: '#3a3a52', acc: 'goggles' } };
  return { showing, coat, person, seated, thing, marker, glint, bubble, arrival, hull, relocate, ending, ride, dress, LEN };
})();
