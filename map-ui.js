// Mare dei Sogni — the Map screen: the place as it looks, close up, with a picture marker on what matters. The wheel, Q / E or the buttons zoom;
// dragging or the arrows move. It only draws: game.js hands it the picture of the place and the list of marks.
'use strict';
window.MAPUI = (() => {
  // what a mark can be: [words in the list, colour of its rim, how its little drawing is made (in a box of 24 × 24, centred)]
  const P = (g, d) => g.fill(new Path2D(d)), L = (g, d, w = 2) => { g.lineWidth = w; g.stroke(new Path2D(d)); };
  const KIND = {
    you: ['You', '#ffffff', null],
    friend: ['Friends', '#5cc4ff', (g) => P(g, 'M12 5a3.6 3.6 0 1 1 0 7.2a3.6 3.6 0 0 1 0-7.2zM5.5 20c0-4 3-6.4 6.5-6.4s6.5 2.4 6.5 6.4z')],
    enemy: ['Enemies', '#ff4a52', (g) => { P(g, 'M12 4c-4.4 0-7 2.8-7 6.4c0 2.2 1 3.6 2.4 4.4v3.2h9.2v-3.2c1.4-.8 2.4-2.2 2.4-4.4c0-3.6-2.6-6.4-7-6.4z'); g.fillStyle = '#0b0b0e'; P(g, 'M9 9a2 2 0 1 1 0 4a2 2 0 0 1 0-4zM15 9a2 2 0 1 1 0 4a2 2 0 0 1 0-4zM10.500 15.500h1v2.500h-1zM13 15.500h1v2.500h-1z'); }],
    fire: ['Campfire', '#ff9a3c', (g) => { P(g, 'M12.500 3c.5 3.500 5 5.500 5 10a5.500 5.500 0 0 1-11 0c0-2 1-3.500 2.200-4.500c0 1.500.8 2.400 1.800 2.600c-.6-3 .2-6 2-8.100z'); L(g, 'M6 20.500h12'); }],
    chest: ['Chests', '#d9a25a', (g) => { P(g, 'M4 11c0-3.500 2.500-5.500 5-5.500h6c2.500 0 5 2 5 5.500zM4 12.500h16V19H4z'); g.fillStyle = '#0b0b0e'; P(g, 'M10.500 11h3v4h-3z'); }],
    bell: ['Marine bell', '#f4d45a', (g) => P(g, 'M12 3.500a1.600 1.600 0 0 1 1.600 1.600c2.600.8 3.600 3 3.800 5.400c.2 3 .8 4.600 2.100 5.800v1.200h-15v-1.200c1.300-1.200 1.900-2.800 2.100-5.800c.2-2.400 1.200-4.600 3.800-5.400A1.600 1.600 0 0 1 12 3.500zM9.800 18.500h4.400a2.200 2.200 0 0 1-4.400 0z')],
    sign: ['Signs', '#c8b48a', (g) => { P(g, 'M5 6h11l3.500 3.500L16 13H5z'); P(g, 'M10.500 13h3v7.500h-3zM10.500 4h3v2h-3z'); }],
    person: ['People', '#6fe0a0', (g) => { P(g, 'M12 6.500a3.200 3.200 0 1 1 0 6.400a3.200 3.200 0 0 1 0-6.400zM5.500 20c0-3.800 3-5.800 6.500-5.800s6.500 2 6.500 5.800z'); L(g, 'M6.500 7.500Q12 2.500 17.500 7.500', 1.800); }],
    shop: ['Shops', '#f0c860', (g) => { P(g, 'M9 4h6l-1.800 3.500h-2.400zM10.600 8.500h2.800c3.200 2 5.100 5 5.100 7.800c0 2.800-2 3.700-6.500 3.700s-6.500-.9-6.500-3.700c0-2.800 1.900-5.800 5.100-7.800z'); }],
    game: ['Games', '#c48aff', (g) => { P(g, 'M5 5h14v14H5z'); g.fillStyle = '#0b0b0e'; for (const [x, y] of [[8.500, 8.500], [15.500, 8.500], [12, 12], [8.500, 15.500], [15.500, 15.500]]) P(g, `M${x - 1.400} ${y}a1.400 1.400 0 1 0 2.800 0a1.400 1.400 0 1 0-2.800 0z`); }],
    train: ['Training', '#e0e0e6', (g) => { L(g, 'M12 4.500a7.500 7.500 0 1 1 0 15a7.500 7.500 0 0 1 0-15z'); L(g, 'M12 8.500a3.500 3.500 0 1 1 0 7a3.500 3.500 0 0 1 0-7z'); P(g, 'M10.800 10.800h2.400v2.400h-2.400z'); }],
    stone: ['Old stones', '#a8b4c4', (g) => { P(g, 'M7 20V9c0-3 2-5 5-5s5 2 5 5v11z'); g.strokeStyle = '#0b0b0e'; L(g, 'M9.500 10h5M9.500 13h5M9.500 16h3', 1.400); }],
    look: ['Something to look at', '#8fd8e8', (g) => { L(g, 'M10.500 5a5.500 5.500 0 1 1 0 11a5.500 5.500 0 0 1 0-11z', 2.200); L(g, 'M14.500 14.500L19.500 19.500', 2.800); }],
    door: ['Ways in', '#d8d8de', (g) => { P(g, 'M7 20V5h10v15z'); g.fillStyle = '#0b0b0e'; P(g, 'M13.500 12h1.800v1.800h-1.800z'); }],
    ship: ['Your ship', '#8ab8ff', (g) => P(g, 'M11.200 3h1.600v11h-1.600zM13.500 4.500l5 7.500h-5zM10.500 6L6 12h4.500zM3.500 15h17l-3 5h-11z')]
  };
  function badge(g, kind, x, y, r) {
    const [, col, art] = KIND[kind]; g.save(); g.translate(x, y);
    if (!art) { g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = r * .25; const a = new Path2D(`M0 ${-r}L${r * .8} ${r * .8}L0 ${r * .35}L${-r * .8} ${r * .8}Z`); g.stroke(a); g.fill(a); g.restore(); return; }
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = 'rgba(10,10,13,.92)'; g.fill(); g.lineWidth = r * .16; g.strokeStyle = col; g.stroke();
    g.scale(r / 14, r / 14); g.translate(-12, -12); g.fillStyle = col; g.strokeStyle = col; g.lineCap = 'round'; art(g); g.restore();
  }
  const small = new Map();
  const pic = (kind) => { let u = small.get(kind); if (!u) { const c = document.createElement('canvas'); c.width = c.height = 44; badge(c.getContext('2d'), kind, 22, 22, 19); small.set(kind, (u = c.toDataURL())); } return u; };
  const legend = (marks) => Object.keys(KIND).filter((k) => marks.some((m) => m.kind === k)).map((k) => `<div class="loc"><img src="${pic(k)}" alt="">${KIND[k][0]}</div>`).join('');

  // ---------- the view: the middle of what is seen (in the world) and how close ----------
  let V = null, S = null; // S: what is on screen now {c, world, marks, numbers}
  const clampV = () => { const W = S.world, c = S.c, least = Math.min(c.width / W.width, c.height / W.height); V.z = Math.max(least, Math.min(least * 12, V.z)); const hx = c.width / 2 / V.z, hy = c.height / 2 / V.z; V.x = W.width < hx * 2 ? W.width / 2 : Math.max(hx, Math.min(W.width - hx, V.x)); V.y = W.height < hy * 2 ? W.height / 2 : Math.max(hy, Math.min(W.height - hy, V.y)); };
  function draw() {
    if (!S || !S.c.isConnected) return; const { c, world, marks } = S, g = c.getContext('2d'); clampV();
    const X = (x) => (x - V.x) * V.z + c.width / 2, Y = (y) => (y - V.y) * V.z + c.height / 2;
    g.fillStyle = '#0c1014'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = V.z < 1.5; g.imageSmoothingQuality = 'high'; g.drawImage(world, X(0), Y(0), world.width * V.z, world.height * V.z);
    const r = Math.max(9, c.height / 46);
    if (S.numbers) { g.font = `600 ${Math.round(r * 2)}px Card, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = r * .45; g.lineJoin = 'round'; for (const n of S.numbers) { g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(n.n, X(n.x), Y(n.y)); g.fillStyle = '#fff'; g.fillText(n.n, X(n.x), Y(n.y)); } }
    const order = (m) => (m.kind === 'you' ? 3 : m.kind === 'friend' ? 2 : m.kind === 'enemy' ? 1 : 0);
    for (const m of [...marks].sort((a, b) => order(a) - order(b) || a.y - b.y)) { const x = X(m.x), y = Y(m.y); if (x > -r && y > -r && x < c.width + r && y < c.height + r) badge(g, m.kind, x, y, m.kind === 'you' ? r * 1.15 : r); }
  }
  const zoom = (k, px, py) => { if (!S) return; const c = S.c, dx = (px ?? c.width / 2) - c.width / 2, dy = (py ?? c.height / 2) - c.height / 2, wx = V.x + dx / V.z, wy = V.y + dy / V.z; V.z *= k; clampV(); V.x = wx - dx / V.z; V.y = wy - dy / V.z; draw(); };
  const move = (dx, dy) => { if (!S) return; V.x += dx * S.c.width * .12 / V.z; V.y += dy * S.c.height * .12 / V.z; draw(); };
  // world: the picture of the whole place, one pixel for each of the world. you: where to start looking
  function show(canvas, world, marks, numbers, you, fresh) {
    const b = canvas.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); canvas.width = Math.max(320, Math.round(b.width * dpr)); canvas.height = Math.max(200, Math.round(b.height * dpr));
    S = { c: canvas, world, marks, numbers };
    if (fresh || !V) V = { x: you.x, y: you.y, z: canvas.width / 620 };
    const at = (e) => { const r = canvas.getBoundingClientRect(), k = canvas.width / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    canvas.onwheel = (e) => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, ...at(e)); };
    let from = null;
    canvas.onpointerdown = (e) => { from = at(e); canvas.setPointerCapture(e.pointerId); };
    canvas.onpointermove = (e) => { if (!from) return; const to = at(e); V.x -= (to[0] - from[0]) / V.z; V.y -= (to[1] - from[1]) / V.z; from = to; draw(); };
    canvas.onpointerup = canvas.onpointercancel = () => (from = null);
    draw();
  }
  return { KIND, show, zoom, move, legend, get view() { return V; } };
})();
