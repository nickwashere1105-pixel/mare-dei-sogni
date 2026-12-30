// The Full Leopard: the beast on four legs. Its pictures are art/leopard/full.png, drawn by tools/leopard_art.py
// (the order of the frames and of the sides is written there). This file only chooses which picture to show.
window.LEO = (() => {
  const W = 112, H = 100, FOOT = 16, PXL = 2 /* canvas pixels for one pixel of the picture, as for every character */, img = new Image(); let ready = false, asked = false;
  const load = () => { if (asked) return; asked = true; img.onload = () => { ready = true; }; img.src = 'art/leopard/full.png'; };
  // the side he is seen from: [degrees on the screen, row of the sheet, mirrored]
  const SIDES = [[32, 0, 0], [58, 1, 0], [90, 2, 0], [122, 1, 1], [148, 0, 1], [235, 4, 1], [270, 3, 0], [305, 4, 0]];
  const side = (a) => { const d = (a * 180 / Math.PI % 360 + 360) % 360; let best = SIDES[0], bd = 999; for (const s of SIDES) { const q = Math.abs((d - s[0] + 540) % 360 - 180); if (q < bd) { bd = q; best = s; } } return best; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // the comet's tail: the road he flew, filled with black fire that is thickest behind him. One shape: a violet rim, a dim band, a black heart
  function disc(ctx, x, y, r) { for (let j = -r; j <= r; j++) { const w = Math.floor(Math.sqrt(r * r - j * j + r * .8)); ctx.fillRect((x - w) * 2, (y + j) * 2, (2 * w + 1) * 2, 2); } }
  function comet(ctx, p, m, clip, now, S) {
    const on = p.state === 'attack' && m && clip === 'cast:lcomet' && p.t > m.wu; let T = p.leoC;
    if (on && p.t < m.wu + .56) { if (!T || T.m !== m.wu + '' || now - T.at > 300) T = p.leoC = { m: m.wu + '', pts: [], at: now }; T.at = now; const x = p.x, y = p.y - (p.z || 0) - 30 * S, q = T.pts[T.pts.length - 1]; if (!q || Math.hypot(x - q[0], y - q[1]) > 2) T.pts.push([x, y]); }
    if (!T || T.pts.length < 2) return;
    const fade = clamp((now - T.at) / 320, 0, 1); if (fade >= 1) { p.leoC = null; return; }
    // the road again in even steps
    const P = []; for (let i = 1; i < T.pts.length; i++) { const [a, b] = [T.pts[i - 1], T.pts[i]], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < n; k++) P.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]); }
    P.push(T.pts[T.pts.length - 1]); const L = P.length, from = Math.floor(L * fade), dots = [];
    for (let i = from; i < L; i++) { const u = (i - from) / Math.max(1, L - 1 - from), r = (3 + 17 * u) * S * (1 - fade * .5); dots.push([P[i][0], P[i][1], r]);
      if (i % 12 === 6 && i < L - 8 && u > .08) { const q = P[Math.min(L - 1, i + 3)], tx = q[0] - P[i][0], ty = q[1] - P[i][1], len = Math.hypot(tx, ty) || 1; let nx = -ty / len, ny = tx / len; if (ny > 0) { nx = -nx; ny = -ny; } const s = (16 + 30 * u) * S * (1 - fade * .5);   // a tongue of flame that rises and curls back
          for (let k = 0; k <= 10; k++) { const v = k / 10, back = s * 1.2 * v * v, out = r * .6 + s * Math.sin(v * 1.9); dots.push([P[i][0] + nx * out - tx / len * back, P[i][1] + ny * out - ty / len * back, r * .8 * (1 - v) + 1]); } } }
    paint(ctx, dots);
  }
  function paint(ctx, dots) { for (const [col, cut] of [['#8046be', 0], ['#3a1b5e', 2], ['#11091c', 4]]) { ctx.fillStyle = col; for (const [x, y, r] of dots) { const k = Math.round((r - cut) / 2); if (k >= (cut ? 1 : 0)) disc(ctx, Math.round(x / 2), Math.round(y / 2), k); } } }
  // the whirlwind: ONE ribbon winding up round him, two turns. The half behind him is painted before he is drawn, the half before him after
  function spiral(ctx, p, m, S, front) {
    const T = p.t - m.wu, grow = clamp(T / .45, 0, 1), fade = clamp((T - m.act) / (m.rec * .8), 0, 1); if (T < 0 || fade >= 1) return;
    const dots = [], N = 420;
    for (let i = Math.floor(N * fade * .8); i <= N * grow; i++) {
      const u = i / N, a = u * Math.PI * 4 + T * 13, c = Math.cos(a), s = Math.sin(a); if ((s > 0) !== front) continue;
      const rx = (54 + 40 * u) * S, ry = (20 + 6 * u) * S, x = p.x + rx * c, y = p.y - 2 - 104 * Math.pow(u, 1.5) * S + ry * s, r = (4 + 9 * Math.sin(Math.PI * Math.min(1, u * 1.1 + .04))) * S * (front ? .5 : 1) * (1 - fade * .7);
      dots.push([x, y, r]);
      if (i % 38 === 19) { const h = (14 + 18 * u) * S * (1 - fade); for (let k = 0; k <= 9; k++) { const v = k / 9; dots.push([x + s * h * 1.3 * v * v, y - h * Math.sin(v * 1.8) - c * ry / rx * h * v, r * .8 * (1 - v) + 1]); } }
    }
    paint(ctx, dots);
  }
  // the pillar: one column of black fire that roars up where he holds it, with two tongues that split off its sides
  function pillar(ctx, p, m, x, y, S) {
    const T = p.t - m.wu - (m.rig.fireAt - .18); if (T < 0 || m.miss) return;
    const up = clamp(T / .2, 0, 1), end = clamp((T - .42) / .35, 0, 1); if (end >= 1) return;
    const dots = [], H = 190 * S * Math.pow(up, .6), w = (1 - end * .85) * S;
    for (let k = 0; k <= 70; k++) { const v = k / 70; if (v < end * .7) continue; const sx = x + Math.sin(v * 8 - T * 16) * 14 * v * S, sy = y - H * v;
      dots.push([sx, sy, (30 * Math.pow(1 - v, .8) + 2) * w]);
      if (k === 18 || k === 34) { const side = k === 18 ? -1 : 1, h = H * (k === 18 ? .34 : .4); for (let i = 0; i <= 24; i++) { const u = i / 24; dots.push([sx + side * (16 + 20 * Math.sin(u * 2)) * S * up, sy - h * u, (13 * (1 - u) + 1.5) * w]); } } }
    paint(ctx, dots);
  }
  // the claws coming round: one bright crescent on the ground ring, for a moment after each cut
  function ringSlash(ctx, p, m, S) {
    const T = p.t - m.wu; let n = -1; for (let i = 0; i < m.rig.at.length; i++) if (T >= m.rig.at[i] - .05 && T < m.rig.at[i] + .14) n = i; if (n < 0) return;
    const k = (T - m.rig.at[n] + .05) / .19, big = n === m.rig.at.length - 1 ? 1.25 : 1, a0 = n * 1.7 + k * 4, R = 78 * S * big;
    for (let i = 0; i <= 70; i++) { const u = i / 70, a = a0 + u * 2.9, th = Math.sin(u * Math.PI) * 13 * S * big + 1; for (let j = 0; j < th; j += 2) { ctx.fillStyle = j < 2 ? '#8046be' : j < th * .55 ? '#ffffff' : '#ffe9a0'; ctx.fillRect(Math.round((p.x + Math.cos(a) * (R - j)) / 2) * 2, Math.round((p.y - 16 * S + Math.sin(a) * (R - j) * .42) / 2) * 2, 2, 2); } }
  }
  function frame(p, clip, now) {
    const m = p.state === 'attack' ? p.move : null, spd = Math.hypot(p.vx || 0, p.vy || 0), dt = clamp((now - (p.leoA || now)) / 1000, 0, .05); p.leoA = now;
    if (m && (clip === 'cast:leoon' || clip === 'cast:leooff')) { const u = p.t / (m.wu + m.act + m.rec); if (clip === 'cast:leooff') return u < .25 ? 27 : u < .4 ? 25 : 24; return u < .52 ? 24 : u < .6 ? 25 : u < .85 ? 26 + (Math.floor(p.t * 12) & 1) : 27; }
    if (p.state === 'dead') return 24;
    if (m && clip === 'cast:ljaw') { const T = p.t - m.wu; return T < 0 ? (p.t < m.wu * .4 ? 25 : 22 + (Math.floor(now / 90) & 1)) : T < (m.rig ? m.rig.fireAt + .3 : 1) ? 28 + (Math.floor(T * 9) & 1) : 0; }
    if (m && clip === 'cast:lspin') return p.t < m.wu ? 25 : p.t < m.wu + m.act ? 15 + (Math.floor((p.t - m.wu) * 7) & 1) : 16;
    if (m && clip === 'cast:lcomet') return p.t < m.wu ? 25 : p.t < m.wu + .55 ? 22 + (Math.floor(now / 90) & 1) : p.t < m.wu + .7 ? 15 : 16;
    if (m) {
      if (p.z > 2 || /pounce|leap|dash|air|dive|rush|savage|shigan/i.test(clip || '')) return p.t < m.wu * .7 && !(p.z > 2) ? 24 : 22 + (Math.floor(now / 90) & 1);
      const left = /light1|light3/.test(clip || ''), base = left ? 18 : 14, t = p.t;
      return base + (t < m.wu * .8 ? 0 : t < m.wu + m.act * .7 ? 1 : t < m.wu + m.act + m.rec * .45 ? 2 : 3);
    }
    if (p.z > 2 || p.state === 'dodge') return 22 + (Math.floor(now / 90) & 1);
    if (p.state === 'hurt' || p.state === 'stagger') return 24 + 1;
    if (spd > 12) { p.leoW = ((p.leoW || 0) + dt * clamp(spd / 80, .7, 2.4)) % 1; return 6 + Math.floor(p.leoW * 8); }
    return Math.floor(now / 140) % 6;
  }
  let pad = null;
  function blit(ctx, f, s, x, y, S, alpha, tint) {
    const [, row, flip] = s; let src = img, sx = f * W, sy = row * H;
    if (tint) { if (!pad) { pad = document.createElement('canvas'); pad.width = W; pad.height = H; } const g = pad.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.drawImage(img, sx, sy, W, H, 0, 0, W, H); g.globalCompositeOperation = 'source-atop'; g.fillStyle = tint; g.fillRect(0, 0, W, H); src = pad; sx = sy = 0; }
    ctx.save(); ctx.imageSmoothingEnabled = false; if (alpha != null) ctx.globalAlpha *= alpha; ctx.translate(Math.round(x), Math.round(y)); if (flip) ctx.scale(-1, 1); ctx.drawImage(src, sx, sy, W, H, Math.round(-W / 2 * PXL * S), Math.round(-(H - FOOT) * PXL * S), Math.round(W * PXL * S), Math.round(H * PXL * S)); ctx.restore();
  }
  // the blow of a paw: one crescent, thick in the middle, that sweeps across in front of him
  function slash(ctx, p, clip, S) {
    const m = p.move, k = (p.t - m.wu * .8) / (m.act + m.rec * .25); if (k < 0 || k > 1) return;
    const dir = /light1|light3/.test(clip || '') ? -1 : 1, a = p.face, big = m.big ? 1.35 : 1, R = 60 * S * big, head = -1.3 + 2.6 * Math.min(1, k * 1.6), tail = -1.3 + 2.6 * clamp(k * 1.6 - .6, 0, 1);
    const cx = p.x, cy = p.y - (p.z || 0) - 28 * S;
    for (let i = 0; i <= 40; i++) { const u = i / 40, q = tail + (head - tail) * u, th = Math.sin(u * Math.PI) * 13 * S * big + 1, t = a + q * dir; for (let j = 0; j < th; j += 2) { const r = R - j; ctx.fillStyle = j < 2 ? '#8046be' : j < th * .55 ? '#ffffff' : '#ffe9a0'; ctx.fillRect(Math.round((cx + Math.cos(t) * r) / 2) * 2, Math.round((cy + Math.sin(t) * r * .7) / 2) * 2, 2, 2); } }
  }
  // the shadow under all four paws, in the same big pixels as he is
  function shadow(ctx, x, y, z, S) { const k = 1 - Math.min(.5, z / 80); ctx.fillStyle = 'rgba(20,30,10,.32)'; for (let j = -6; j <= 6; j += 2) { const w = Math.round(30 * S * k * Math.sqrt(1 - j * j / 49)) * 2; ctx.fillRect(Math.round(x - w / 2), Math.round(y + j), w, 2); } }
  // the change: one crown of black fire that shoots up round him and falls again. front = the low rim that stands before his legs
  function burst(ctx, p, m, S, front, land) {
    const u = land != null ? land : p.t / (m.wu + m.act + m.rec), k = Math.sin(Math.PI * clamp((u - .08) / .84, 0, 1)); if (!(k > 0)) return;
    const rx = Math.round((land != null ? 40 + 34 * u : 46) * S), H = (land != null ? (front ? 20 : 46) : front ? 34 : 118) * S * Math.pow(k, .7), x0 = Math.round(p.x / 2) * 2, y0 = Math.round(p.y / 2) * 2;
    for (let x = -rx; x <= rx; x += 2) {
      const e = Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)), saw = ((x / 19 + p.t * 2.6) % 1 + 1) % 1, tongue = .5 + .5 * Math.pow(1 - Math.abs(saw * 2 - 1), 1.7), h = Math.round(H * (.35 + .65 * e) * tongue / 2) * 2, base = y0 + Math.round((front ? 1 : -1) * 14 * S * e / 2) * 2;
      if (h < 2) continue;
      for (let y = 0; y < h; y += 2) { const top = h - y, side = rx - Math.abs(x); ctx.fillStyle = top <= 4 || side < 4 ? '#8046be' : top <= 12 ? '#3a1b5e' : '#11091c'; ctx.fillRect(x0 + x + Math.round(Math.sin(y / 17 - p.t * 9) * 3 * y / (H + 1)) * 2, base - y - 2, 2, 2); }
    }
  }
  function draw(ctx, p, clip, S, now, alpha, tint) {
    load(); if (!ready) return false;
    const spin = p.state === 'attack' && p.move && clip === 'cast:lspin', turned = spin ? Math.max(0, Math.min(p.move.act, p.t - p.move.wu)) / p.move.act * Math.PI * 6 : 0, s = side(p.face + turned), f = frame(p, clip, now), x = p.x, y = p.y - (p.z || 0), m = p.move, landed = p.state === 'attack' && m && clip === 'cast:lcomet' && p.t > m.wu + .55 ? (p.t - m.wu - .55) / .4 : null, atk = p.state === 'attack' && p.move && !p.move.parts, up = Math.sin(p.face) < -.3;
    shadow(ctx, x, p.y, p.z || 0, S);
    const turning = p.state === 'attack' && p.move && /^cast:leo/.test(clip || ''); if (turning) burst(ctx, p, p.move, S, false);
    if (p.state === 'dodge' || (p.sprinting && Math.hypot(p.vx || 0, p.vy || 0) > 140)) for (let i = 2; i > 0; i--) blit(ctx, f, s, x - (p.vx || 0) * i * .045, y - (p.vy || 0) * i * .045, S, .34 / i, '#3a1b5e');
    if (landed != null && landed < 1) burst(ctx, p, m, S, false, landed);
    if (!up) comet(ctx, p, m, clip, now, S);
    // where the jaws are: the pillar stands there, behind him unless that place is nearer to you than he is
    const jaws = p.state === 'attack' && m && clip === 'cast:ljaw' && m.rig ? { x: p.x + Math.cos(p.face) * 36 * S, y: p.y + Math.sin(p.face) * 26 * S, t: p.t } : null, nearer = Math.sin(p.face) > .5, fire = jaws ? (p.t - m.wu - (m.rig.fireAt - .18)) / .77 : -1;
    if (jaws && !nearer) pillar(ctx, p, m, jaws.x, jaws.y, S);
    if (spin) spiral(ctx, p, m, S, false);
    if (atk && up) slash(ctx, p, clip, S);        // facing away, the blow is on the far side of him
    blit(ctx, f, s, x, y, S, alpha, tint);
    if (atk && !up) slash(ctx, p, clip, S);
    if (turning) burst(ctx, p, p.move, S, true);
    if (up) comet(ctx, p, m, clip, now, S);      // coming away from you, his tail is the nearer thing
    if (jaws) { if (nearer) pillar(ctx, p, m, jaws.x, jaws.y, S); if (fire > 0 && fire < 1 && !m.miss) burst(ctx, jaws, m, S, true, fire); }
    if (spin) { spiral(ctx, p, m, S, true); ringSlash(ctx, p, m, S); }
    if (landed != null && landed < 1) burst(ctx, p, m, S, true, landed);
    return true;
  }
  return { load, draw, burst, frame, side, get ready() { return ready; } };
})();
