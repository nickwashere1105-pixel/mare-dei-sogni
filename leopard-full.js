// The Full Leopard: the beast on four legs. Its pictures are art/leopard/full.png, drawn by tools/leopard_art.py
// (the order of the frames and of the sides is written there). This file only chooses which picture to show.
window.LEO = (() => {
  const W = 112, H = 100, FOOT = 16, PXL = 2 /* canvas pixels for one pixel of the picture, as for every character */, img = new Image(); let ready = false, asked = false;
  const load = () => { if (asked) return; asked = true; img.onload = () => { ready = true; }; img.src = 'art/leopard/full.png'; };
  // the side he is seen from: [degrees on the screen, row of the sheet, mirrored]
  const SIDES = [[32, 0, 0], [58, 1, 0], [90, 2, 0], [122, 1, 1], [148, 0, 1], [235, 4, 1], [270, 3, 0], [305, 4, 0]];
  const side = (a) => { const d = (a * 180 / Math.PI % 360 + 360) % 360; let best = SIDES[0], bd = 999; for (const s of SIDES) { const q = Math.abs((d - s[0] + 540) % 360 - 180); if (q < bd) { bd = q; best = s; } } return best; };
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function frame(p, clip, now) {
    const m = p.state === 'attack' ? p.move : null, spd = Math.hypot(p.vx || 0, p.vy || 0), dt = clamp((now - (p.leoA || now)) / 1000, 0, .05); p.leoA = now;
    if (m && (clip === 'cast:leoon' || clip === 'cast:leooff')) { const u = p.t / (m.wu + m.act + m.rec); if (clip === 'cast:leooff') return u < .25 ? 27 : u < .4 ? 25 : 24; return u < .52 ? 24 : u < .6 ? 25 : u < .85 ? 26 + (Math.floor(p.t * 12) & 1) : 27; }
    if (p.state === 'dead') return 24;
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
  function burst(ctx, p, m, S, front) {
    const u = p.t / (m.wu + m.act + m.rec), k = Math.sin(Math.PI * clamp((u - .08) / .84, 0, 1)); if (!(k > 0)) return;
    const rx = Math.round(46 * S), H = (front ? 34 : 118) * S * Math.pow(k, .7), x0 = Math.round(p.x / 2) * 2, y0 = Math.round(p.y / 2) * 2;
    for (let x = -rx; x <= rx; x += 2) {
      const e = Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)), saw = ((x / 19 + p.t * 2.6) % 1 + 1) % 1, tongue = .5 + .5 * Math.pow(1 - Math.abs(saw * 2 - 1), 1.7), h = Math.round(H * (.35 + .65 * e) * tongue / 2) * 2, base = y0 + Math.round((front ? 1 : -1) * 14 * S * e / 2) * 2;
      if (h < 2) continue;
      for (let y = 0; y < h; y += 2) { const top = h - y, side = rx - Math.abs(x); ctx.fillStyle = top <= 4 || side < 4 ? '#8046be' : top <= 12 ? '#3a1b5e' : '#11091c'; ctx.fillRect(x0 + x + Math.round(Math.sin(y / 17 - p.t * 9) * 3 * y / (H + 1)) * 2, base - y - 2, 2, 2); }
    }
  }
  function draw(ctx, p, clip, S, now, alpha, tint) {
    load(); if (!ready) return false;
    const s = side(p.face), f = frame(p, clip, now), x = p.x, y = p.y - (p.z || 0), atk = p.state === 'attack' && p.move && !p.move.parts, up = Math.sin(p.face) < -.3;
    shadow(ctx, x, p.y, p.z || 0, S);
    const turning = p.state === 'attack' && p.move && /^cast:leo/.test(clip || ''); if (turning) burst(ctx, p, p.move, S, false);
    if (p.state === 'dodge' || (p.sprinting && Math.hypot(p.vx || 0, p.vy || 0) > 140)) for (let i = 2; i > 0; i--) blit(ctx, f, s, x - (p.vx || 0) * i * .045, y - (p.vy || 0) * i * .045, S, .34 / i, '#3a1b5e');
    if (atk && up) slash(ctx, p, clip, S);        // facing away, the blow is on the far side of him
    blit(ctx, f, s, x, y, S, alpha, tint);
    if (atk && !up) slash(ctx, p, clip, S);
    if (turning) burst(ctx, p, p.move, S, true);
    return true;
  }
  return { load, draw, burst, frame, side, get ready() { return ready; } };
})();
