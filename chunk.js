// Mare dei Sogni — the small pirates. Every ordinary body in the game is drawn here by hand on big pixels: one art pixel is 2x2 on the 640x360 screen, and a grown pirate is about 22 of them tall (see ART-STYLE.md).
// sprite.js works out the pose (where shoulders, hands, hips and feet are) exactly as before and hands it over; wear.js says what is worn and in which colours. Nothing here decides anything: it only draws.
// The paper is a grid of cells. A cell (i, j) covers the pixels 2i, 2i+1 across and 2j+1, 2j+2 down of the 48x64 sheet of sprite.js: the middle of the body is the line between cells 11 and 12, the soles are on row 29.
'use strict';
window.CHUNK = (() => {
  const { mix } = WEAR, R = Math.round, F = Math.floor, D = Math.PI / 180;
  const CW = 54, CH = 49, OX = 15, OY = 11, cells = new Array(CW * CH), arms = new Array(CW * CH); // cells = body, arms = what is held (it gets no black edge)
  let page = cells;
  const at = (i, j) => (i < -OX || j < -OY || i >= CW - OX || j >= CH - OY ? -1 : (j + OY) * CW + i + OX);
  const put = (i, j, c) => { const n = at(i, j); if (n >= 0 && c) page[n] = c; }, cut = (i, j) => { const n = at(i, j); if (n >= 0) page[n] = null; }, get = (i, j) => { const n = at(i, j); return n < 0 ? null : page[n]; };
  const box = (i, j, w, h, c) => { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) put(i + x, j + y, c); };
  // a picture made of letters
  const stamp = (i, j, rows, ink) => { for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) { const c = ink[rows[y][x]]; if (c) put(i + x, j + y, c); } };
  // ---------- colours ----------
  // three tones of a colour, like in the old consoles: the light one goes toward yellow, the dark one toward violet
  const RAMPS = new Map(), ramp = (c) => { let q = RAMPS.get(c); if (!q) { const n = parseInt(c.slice(1), 16), l = ((n >> 16) * 3 + (n >> 8 & 255) * 6 + (n & 255)) / 2550, was = c; if (l < .17) c = mix(c, '#5a6090', .2); /* a very dark thing is still seen on dark ground */ q = { l: mix(c, l > .82 ? '#ffffff' : '#fff0b0', l < .2 ? .2 : .28), m: c, d: mix(mix(c, '#000000', .28), '#3a1850', .2), k: mix(mix(c, '#000000', .5), '#28103c', .3) }; if (RAMPS.size > 900) RAMPS.clear(); RAMPS.set(was, q); } return q; };
  const flesh = (c) => { const n = parseInt(c.slice(1), 16), l = (n >> 16) + (n >> 8 & 255) + (n & 255), warm = (n >> 16) >= (n & 255); return { l: mix(c, '#fff0d0', l > 560 ? .45 : .22), m: c, d: mix(mix(c, '#000000', .16), warm ? '#b0402c' : '#28306c', .3), k: mix(mix(c, '#000000', .45), '#4c1428', .3) }; };
  const skinOf = (s) => { const L = CC.LOOK.skin.concat(CC.LOOK.skinTide, CC.LOOK.skinOni || []); return L[s.look.skin] || L[1]; }; // the skin a pirate was born with
  const dim = (c, k = .22) => c && mix(c, '#1a1030', k);
  // ---------- heads ----------
  // 12 cells wide; the face is on columns 2-9. up = how many rows are above the top of the skull. q light, h hair, H dark, r ribbon
  const T = (s) => s.trim().split(/\s+/);
  const FRONT = {
    short: [1, T('...qqhhh.... ..qqhhhhhH.. ..qhhhhhHH.. ..hhhhhHhH.. ..hh.h..HH.. ..h......H..')],
    spiky: [2, T('....q..h.... ..q.qhhh.H.. ..qqqhhhhH.. .qqhhhhhhHH. ..qhhhhHhH.. .qh.h.h.HHH. ..h......H.. .h........H.')],
    swept: [1, T('....qqqhh... ..qqqhhhhH.. ..qhhhhhhHH. ..qhhhhhhHH. ..hhhhh..HH. ..hhh.....H. ..h.........')],
    long: [1, T('...qqqhhh... ..qqhhhhhH.. .qqhhhhhhHH. .qhhhhhhHHH. .qhh.hh.HHH. .qh......HH. .qh......HH. .qh......HH. .hh......HH. .hH......HH. .h........H.')],
    ponytail: [1, T('...qqhhh.... ..qqhhhhh.qh ..qhhhhhhrhh ..qhhhhhhHhH ..hh.h.hHHhH ..h......HhH ..........hH ..........H.')],
    bun: [3, T('.....qhh.... .....hhH.... ...qqHHhh... ..qqhhhhhH.. ..qhhhhhHH.. ..qhh..hhH.. ..hh....HH.. ..h......H..')],
    braids: [1, T('...qqhhhh... ..qqhhhhhH.. ..qhhhhhHH.. ..qhhhhhhH.. ..hh.hh.HH.. ..h......H.. .q........h. .hh......hH. .q........h. .hh......hH. .q........h. .h........H.')],
    wild: [2, T('..q.qq.h.h.. .qqqqhhhhH.. qqqhhhhhhhH. .qqhhhhhhHHH qqhhhhhhhHH. .qhh.h.h.HHH qhh......HH. .qh......HHH ..h......H.. .h........H.')],
    mohawk: [3, T('.....qh..... ....qqhH.... ....qqhH.... ....qhhH.... ....qhH..... .....h......')],
    bob: [1, T('...qqqhhh... ..qqhhhhhH.. .qqhhhhhhHH. .qhhhhhhhHH. .qhhhhhhHHH. .qh......HH. .hh......HH. .hhh....HHH. ..hH....HH..')],
    twintail: [1, T('...qqhhhh... .rqqhhhhhHr. qhqhhhhhhHhh qhqhhhhhhHhH qhhh.hh.HHhH qhh......HhH qh........hH qh........hH hh........HH .h........H.')],
    wavy: [1, T('...qqqhhh... ..qqhhhhhH.. .qqhhhhhhHH. .qhhhhhhhHH. qqhh..hhHHHH .qh......HH. .qh......HH. qqh......HHH qh........HH .qh......HH. qqh......HHH .h........H.')],
    curly: [2, T('...qqhqhh... .qqhqhhhhH.. qqhhhhqhhHH. qhhqhhhhhHHH qhhhhqhhHhHH qhhh.hh.hHHH qhh......HHH .hh......HH. .hH......HH.')],
    buzz: [0, T('...hhhhhh... ..hhhhhhHH.. ..h......H..')],
    bald: [0, []],
  };
  const SIDE = {
    short: [1, T('...hqqqhh... ..Hhhqqqhh.. ..Hhhhqqqh.. ..HHhhhhhh.. ..HHhhh.hh.. ..HHhh...... ..HHh....... ...H........')],
    spiky: [2, T('...h.q..q... .h.hhqqqhq.. ..Hhhqqqhh.. .HHhhhqqqhh. ..HHhhhhhh.. .HHHhhh.h.h. ..HHhh...... .HHHh....... ..HH........')],
    swept: [1, T('...hhqqqq... ..Hhhhqqqq.. ..HhhhhqqqH. ..HHhhhhhhh. ..HHhhh..hh. ..HHhh....h. ..HHh....... ...H........')],
    long: [1, T('...hqqqhh... ..Hhhqqqhh.. .HHhhhqqqh.. .HHhhhhhhh.. .HHhhhh.hh.. .HHhhh...... .HHhhh...... .HHhhh...... .HHhh....... .HHhh....... .HHhh....... .HHh........ ..Hh........')],
    ponytail: [1, T('...hqqqhh... .hHhhqqqhh.. hhrhhhqqqh.. HhHHhhhhhh.. HhHHhhh.hh.. HhHHhh...... Hh.Hh....... Hh.......... .H..........')],
    bun: [2, T('..hq........ ..Hhqqqhh... ..HHhqqqhh.. ..Hhhhqqqh.. ..HHhhhhhh.. ..HHhh...h.. ..HHh....... ...H........')],
    braids: [1, T('...hqqqhh... ..Hhhqqqhh.. ..Hhhhqqqh.. ..HHhhhhhh.. ..HHhhh.hh.. ..HHhh...... ..HHh....... ...hh....... ...q........ ...hh....... ...q........ ...h........')],
    wild: [2, T('..h.hq.q.q.. .hhhhqqqqq.. HhhhhhqqqhH. .HHhhhhqqqhh HHHhhhhhhhh. .HHhhhh.h.h. HHHhhh...... .HHhhh...... HHHhh....... .HHh........ .H..........')],
    mohawk: [3, T('....hqqq.... ..hhhqqqqq.. .Hhhhhqqqh.. .HHhhhhhh... ..HHh....... ..Hh........')],
    bob: [1, T('...hqqqhh... ..Hhhqqqhh.. .HHhhhqqqh.. .HHhhhhhhh.. .HHhhhhhhh.. .HHhhh...... .HHhhh...... .HHhhhh..... ..HHhh......')],
    twintail: [1, T('...hqqqhh... ..Hhhqqqhh.. ..Hrhhqqqh.. .qhrhhhhhh.. qhhHhhh.hh.. qhHHhh...... qhH.h....... qhH......... qhH......... .hH......... ..H.........')],
    wavy: [1, T('...hqqqhh... ..Hhhqqqhh.. .HHhhhqqqh.. .HHhhhhhhh.. HHHhhh..hh.. .HHhhh...... .HHhhh...... HHHhhh...... HHhhh....... .HHhh....... HHHhh....... HHhh........ .Hh.........')],
    curly: [2, T('...hqhqqh... .hhhhqqhqq.. HhhqhhhqqhH. HHhhhqhhhhh. HHhqhhhhhhh. HHhhhhh.hh.. HHhhhh...... .HHhh....... .HHh........')],
    buzz: [0, T('...hhhhhh... ..HHhhhhhh.. ..HHh.......')],
    bald: [0, []],
  };
  const FACE = T('.ssssss. ssssssss ssssssss ssssssss skkssKKs swEssEws .sssssS. ..sSSS..'), FACES = T('.ssssss. ssssssss ssssssss Ssssssss SSssskks SSssswEs .SSsssss ..SSSss.');
  // from behind: the same head with the face closed by hair, a little darker in the middle
  const BACK = {}; for (const n in FRONT) { const [up, g] = FRONT[n], deep = { mohawk: 7 + up, buzz: 5, bald: 0 }[n] ?? 7 + up, rows = g.slice(); while (rows.length && rows.length < deep) rows.push('..h......H..');
    BACK[n] = [up, rows.map((r, y) => { if (n === 'mohawk') return y < g.length ? r : '....hhH.....'; if (y < up + 3 && !/^\.\.h\.\./.test(r) && n !== 'buzz') return r.replace(/(?<=[a-zA-Z].*)\.(?=.*[a-zA-Z])/g, 'h'); let a = r.search(/[a-zA-Z]/), b = r.length - 1 - [...r].reverse().join('').search(/[a-zA-Z]/); if (y < deep && n !== 'buzz') { a = Math.min(a, 2); b = Math.max(b, 9); } return [...r].map((c, x) => (c !== '.' || x < a || x > b ? c : (x + (y >> 1)) % 3 === 0 ? 'H' : 'h')).join(''); })];
    if (n !== 'bald' && n !== 'mohawk') { const q = BACK[n][1]; if (q.length <= 8 + up) q.push('...HHHHHH...'); } }
  BACK.ponytail = [1, T('...qqhhhh... ..qqhhhhhH.. ..qhhrrhhH.. ..qhqhhHhH.. ..hhqhhHHH.. ..hHqhhHHH.. ..HHqhhHHH.. ...HqhhHH... ....qhhH.... .....hH..... .....hH.....')];
  // what hangs behind the shoulders when the pirate looks at you
  const BEHIND = { long: [1, 4, 10, 9], wavy: [0, 4, 12, 10], wild: [1, 4, 10, 5], curly: [1, 3, 10, 5] };

  // ---------- the body ----------
  // a limb: from a to b, w cells thick. tone(k) = [light, dark] at k, from 0 to 1
  function limb(a, b, w, tone, k0 = 0, k1 = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 1.5)), flat = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]);
    for (let s = 0; s <= n; s++) { const v = s / n, x = a[0] + (b[0] - a[0]) * v, y = a[1] + (b[1] - a[1]) * v, q = tone(k0 + (k1 - k0) * v), i = R(x - w / 2), j = R(y - w / 2); if (flat) for (let e = 0; e < w; e++) put(F(x), j + e, q[e === w - 1 && w > 1 ? 1 : 0]); else for (let e = 0; e < w; e++) put(i + e, F(y), q[e === w - 1 && w > 1 ? 1 : 0]); } }
  const SHAPE = { slim: [4, 1], avg: [6, 2], broad: [7, 2], heavy: [8, 2] };

  function paint(q) {
    const { s, k, O, ps, dir, going, L, fine, o, kind, WA } = q, lk = s.look, side = dir === 1 || dir === 3, back = dir === 2, front = !side && !back, t = q.t, young = s.age === 'young', fem = s.gender === 'fem', lady = fem && !young;
    cells.fill(null); arms.fill(null); page = cells;
    const skin = o.flesh || (q.hot ? JETBODY.red(skinOf(s), .5, q.hot) : flesh(q.skin)), hair = { q: q.hc, h: q.hc, H: q.hc }, hr = ramp(q.hc); hair.q = hr.l; hair.H = hr.d; hair.r = '#d83848';
    // ---------- where things are ----------
    const G = 30 + F((q.gy - 61) / 2), legN = Math.max(3, R((q.gy - 2 - q.legTop) / 2) + 1), hipJ = G - legN, torN = young ? 5 : 6 + (q.th > 13 ? 1 : 0), ty = hipJ - torN + (q.breathe > 0 ? 1 : 0), leanC = q.lean / 2, cx = 12 + (side ? R(leanC) : R((back ? -leanC : leanC) * .6)), hj = ty - 8;
    const B = O ? O.body : { cut: 'tee', c: q.cc, d: q.cc, sleeve: q.sleeveLen }, c = ramp(B.c), pan = (n, wh) => { const g = O ? O.legs.near[Math.min(23, F(n * 24))] : n > .8 ? q.shoe : q.pants; const r = g ? ramp(g) : skin; return wh === 'far' ? [r.d, r.k] : wh === 'dim' ? [r.m, r.d] : g ? [r.l === r.m ? r.m : r.m, r.d] : [r.l, r.d]; };
    const boot = O ? (O.legs.boot ? ramp(O.legs.boot) : skin) : ramp(q.shoe);
    // the outline of the chest, row by row: [first cell, width]
    const W0 = (SHAPE[s.body] || SHAPE.avg)[0], AW = lady ? 1 : young ? 1 : (SHAPE[s.body] || SHAPE.avg)[1];
    const rowOf = (r) => { const u = r / (torN - 1); let w; if (side) { if (lady) { const m = [3, 5, 5, 3, 3, 5, 5][r] || 4; return [cx - 2 + (r === 1 || r === 2 ? 0 : r >= torN - 1 ? -1 : 0), m]; } w = s.body === 'heavy' ? (u < .3 ? 5 : 6) : s.body === 'slim' ? 3 : 4; return [cx - 2, w]; }
      if (lady) w = ({ slim: [4, 6, 6, 4, 4, 6, 6], avg: [6, 6, 6, 4, 6, 8, 8], broad: [6, 8, 6, 6, 6, 8, 8], heavy: [6, 8, 8, 8, 8, 10, 10] }[s.body] || [6, 6, 6, 4, 6, 8, 8])[r]; else if (young) w = 4; else { w = W0; if (w > 6 && u > .55 && s.body !== 'heavy') w = 6; if (w % 2) w++; }
      return [cx - w / 2, w]; };
    const shX = side ? cx : 0, wideS = side ? 0 : (lady ? 3 : young ? 2 : W0 >= 7 ? 4 : W0 / 2) + AW / 2; // how far the arms are from the middle
    const fineS = Math.abs(q.shR[0] - 24 - (side ? 0 : (back ? -q.lean : q.lean))) / 2;
    const handOf = (h, sg) => { const x = h[0] / 2 + .5, y = (h[1] - 1) / 2 + .3 + (ty - (q.torsoTop - 1) / 2); return side ? [x, y] : [x + sg * (wideS - fineS + (Math.abs(x - 12) > fineS ? (lady ? 1.1 : .5) : 0)), y]; };
    const sg = back ? -1 : 1, SR = side ? [shX + .2, ty + 1] : [cx + sg * wideS, ty + 1], SL = side ? [shX - .2, ty + 1] : [cx - sg * wideS, ty + 1], HR = handOf(q.rh, sg), HL = handOf(q.lh, -sg);

    // ---------- arms ----------
    const U = O && O.under, AB = U && !B.sleeve ? U : B; /* a coat without sleeves shows the sleeves of what is under it */ const slen = AB.sleeve >= 90 ? 1 : AB.sleeve / 11, cuff = AB.cuff && ramp(AB.cuff), slv = ramp(AB.arm || (AB.cut === 'shirt' || AB.cut === 'rags' ? AB.base : AB.c || B.c)), glove = O && O.gloves[0], fist = O && WA.armed(O, kind) && O.arms[0].art === 'fist' ? O.arms[0] : null;
    const sleeveOf = (right, far, n) => { const f = (e) => (far ? [e.d, e.k] : [e.l, e.d]), g = (e) => (far ? [e.d, e.k] : [e.m, e.d]); return (v) => { if (glove && v > .72) return g(ramp(glove.c)); if (fist && v > 1 - (fist.arm || 1) / 9) return g(ramp(fist.c)); if (cuff && slen === 1 && v > .7 && v < .92) return g(cuff); if (v <= slen && slen) return AB.cut === 'shirt' && R(v * n) % 2 ? g(ramp(AB.c)) : g(slv); if (AB.wrist && v > .6 && v < .9) return g(ramp(AB.wrist)); if (!far && lk.tattoo === 'bands' && v > .55 && v < .7) return ['#2a3a4a', '#1a2430']; if (!far && !right && lk.tattoo === 'anchor' && v > .4 && v < .55) return ['#2a4a6a', '#2a4a6a']; return f(skin); }; }; // the colours along an arm, from the shoulder (0) to the hand (1)
    const arm = (sh, hd, right, far) => { if (o.pull && o.pull[right ? 'R' : 'L']) return; /* stretched: gumart.js draws it */ const dx = hd[0] - sh[0], dy = hd[1] - sh[1], n = Math.hypot(dx, dy), g = (e) => (far ? [e.d, e.k] : [e.m, e.d]);
      const tone = sleeveOf(right, far, n);
      // when the hand is near the shoulder the elbow goes out: nobody has rubber arms
      const full = 5.2 * (s.race === 'reach' ? 1.5 : 1), bend = n < full - .6 ? Math.sqrt(Math.max(0, full * full - n * n)) / 2 * .8 : 0, m = [(sh[0] + hd[0]) / 2, (sh[1] + hd[1]) / 2], away = side ? -1 : sh[0] < cx ? -1 : 1; let e = null; if (bend > .5 && n > .5) { const nx = -dy / n, ny = dx / n, z = (Math.abs(nx) > .25 ? Math.sign(nx) === away : ny > 0) ? 1 : -1; e = [m[0] + nx * z * bend, m[1] + ny * z * bend]; }
      const w = Math.max(1, AW - (side && AW > 1 && far ? 1 : 0)); if (e) { limb(sh, e, w, tone, 0, .5); limb(e, hd, w, tone, .5, 1); } else limb(sh, hd, w, tone);
      const hc = glove ? ramp(glove.c) : fist ? ramp(fist.c) : B.sleeve > 90 && false ? slv : skin, hi = F(hd[0] - AW / 2 + .5), hh = F(hd[1]); put(hi, hh, far ? hc.d : hc.l); if (AW > 1) put(hi + 1, hh, far ? hc.k : hc.d); const ring = O && O.hand[right ? 'R' : 'L']; if (ring) put(hi, hh, ring.band[0]); if (O && window.WEARACC) WEARACC.chunkArm({ put, sh, e, hd, w, right, far, O, t });
      if (B.epaulet && !far) { const i = F(sh[0] - AW / 2), g2 = ramp(B.epaulet); box(i, ty, AW, 1, g2.m); put(i + (sh[0] < cx ? 0 : AW - 1), ty + 1, g2.d); } if (B.pad && !far) { const i = F(sh[0] - AW / 2), p2 = ramp(B.pad); box(i, ty, AW + (side ? 1 : 0), 1, p2.l); box(i, ty + 1, AW + (side ? 1 : 0), 1, p2.d); } };

    const LY = o.layer; if (LY) for (const n of ['back', 'mane', 'legs', 'trunk', 'head']) LY[n] = new Array(CW * CH); const sheet = (n) => { if (LY) page = LY[n]; }; sheet('back'); // the body in pieces, for whoever moves them alone (jetbody.js)
    if (o.meet) Object.assign(o.meet, { R: SR, L: SL, hR: HR, hL: HL, top: ty, hip: hipJ, skin, sleeve: slv, long: B.sleeve ? slen * 5.2 : 0, glove: glove ? ramp(glove.c) : null }); // whoever stretches asks where the shoulders are
    // ---------- things on the back ----------
    const wait = O ? WA.waiting(k) : { back: [], hip: [], belt: [] }, slung = () => { const was = page; wait.back.forEach(([w], n) => { const long = w.art === 'staff' || w.art === 'spear', a = (side ? 112 + n * 10 : back ? 54 - n * 74 : 126 - n * 72) * D; held(w, (side ? cx - 2 - n : cx + (back ? -2 : 2) - (n && !side ? (back ? -4 : 4) : 0)), ty + (long ? 2 : 0) - (side ? 0 : 1), a, back ? -1 : 1); }); page = was; };
    const saya = () => wait.hip.forEach(([w, full, sd, n]) => { const near = dir === 3 ? 'w' : 'o', far = side && near !== sd, e = side ? -1 : (front ? sd === 'o' : sd === 'w') ? -1 : 1, x = side ? cx - 1 : cx + e * 3 - (e > 0 ? 1 : 0), y = ty + torN - 1 - n, a = side ? (140 + n * 12) * D : (90 - e * (40 + n * 12)) * D, len = Math.min(w.long ? 11 : 7, R((w.len + 1) / 2)), z = ramp(w.saya); for (let i = 0; i <= len; i++) put(R(x + Math.cos(a) * i), R(y + Math.sin(a) * i), i === 0 || i === len ? w.guard || '#d8ac3c' : w.band && i === 2 ? w.band : w.cross && i % 3 === 0 ? w.cross : far ? z.d : z.m); if (full) { const b = a + Math.PI; for (let i = 1; i < 4; i++) put(R(x + Math.cos(b) * i), R(y + Math.sin(b) * i), i === 1 ? w.guard || '#d8ac3c' : i % 2 ? w.wrap || w.hilt : w.hilt); } });
    // wings and fire of the peoples of the sky, behind the body
    const luna = s.race === 'lunarian' || s.race === 'seraphim', winged = luna || s.race === 'cloud';
    const wings = () => { const w = s.race === 'cloud' ? ['#fffaf0', '#ddd4c4', '#a89e98'] : s.race === 'seraphim' ? ['#6a6078', '#3c3648', '#2a2434'] : ['#565068', '#302c40', '#201c2c'], flap = R(Math.sin(t / 300) * .8), big = luna, W1 = big ? T('...ab.... .aabbb... aabbbbb.. abbbbbbb. bbbbcbbc. bbcbbc.bc bc.bc.... c..c.....') : T('..aab .aabb aabbb abbcb bbcb. .bc..'), ink2 = { a: w[0], b: w[1], c: w[2] }, half = big ? 9 : 5; const right = W1, left = W1.map((r) => [...r.padEnd(half, '.')].reverse().join('')), y = ty - (big ? 2 : 1) + (flap > 0 ? 1 : 0); void right;
      if (side) { stamp(cx - 2 - half, y, left.map((r) => [...r].reverse().join('')).map((r) => [...r].reverse().join('')), ink2); } else { stamp(cx - 3 - half, y, left, ink2); stamp(cx + 3, y, W1, ink2); } };
    const fire = () => { if (s.flame === 0) return; const c3 = s.race === 'seraphim' ? ['#3a1020', '#a02430', '#ff6a4a'] : ['#f0641c', '#ffb02a', '#fff4b0'], x0 = side ? cx - 4 : cx, y0 = back ? ty + 3 : side ? ty + 1 : ty, z = side || back ? 1 : 1.5; for (let i = -3; i <= 2; i++) { const e = Math.abs(i + .5), h = Math.max(1, R((7 - e * 1.7) * z + Math.sin(F(t / 90) * 1.3 + i * 1.9) * 1.2)); for (let j = 0; j < h; j++) put(x0 + i, y0 - j, j < h * .35 && e < 1 ? c3[2] : j < h * .7 && e < 2 ? c3[1] : c3[0]); } };
    if (winged && !back) { if (o.wings !== false) wings(); if (luna) fire(); }
    if (!back) slung(); if (front) saya();
    // coat tails, behind the legs
    const tailN = B.tail ? Math.max(2, R((legN - 1) * B.tail) + 1) : 0, blow = (n, N) => R((n / N) ** 1.3 * (k ? k.trail : 0) * .8), sway = k ? Math.sign(k.sway) : 0;
    if (O && B.tail && !back) { for (let n = 0; n < tailN; n++) if (side) box(cx - 2 - blow(n, tailN), hipJ + n, 3, 1, c.k); else box(cx - 4 - (n > 2 ? 1 : 0) + (n > 2 ? sway : 0), hipJ + n, 8 + (n > 2 ? 2 : 0), 1, c.k); }
    if (O && B.cut === 'cape' && !back) for (let n = 0; n < torN + tailN; n++) if (side) box(cx - 3 - blow(n, torN + tailN), ty + n, 3, 1, c.m); else box(cx - 5 - (n > 4 ? 1 : 0), ty + n, 10 + (n > 4 ? 2 : 0), 1, n > torN ? c.d : c.m);
    if (s.race === 'pelt' && !back) for (const [x, y] of [[0, 0], [1, 0], [2, -1], [3, -2], [3, -3], [3, -4]]) box(side ? cx - 3 - x : cx + 3 + x, hipJ + y, 1, 2, y < -2 ? hr.l : hr.m);
    // famous clothes (wear-outfits.js) add their own drawing to the cut they are sewn from: behind the body, on the legs, on the chest, and last over the arms
    // a piece on the head, on the body, on the legs or an accessory may each bring one. Stages: rear (behind the body), legs, waist, body, over. The trousers only have the legs and the waist
    const worn = O ? [O.head && !s.hatOff && O.head, O.under, B, O.legs, ...O.extra.map((e) => e.q)].filter((q) => q && q.deco && WEAR.DECO[q.deco]).sort((a, b) => (a.z || 0) - (b.z || 0)) : [], DL = O && O.legs.deco && WEAR.DECO[O.legs.deco];
    const K = worn.length ? { put, box, stamp, get, ramp, B, G: O.legs, c, skin, cx, ty, torN, hipJ, legN, tailN, floor: G, side, back, front, lady, t, sway, blow, pan, O } : null;
    const deco = (stage) => { for (const q of worn) { const f = WEAR.DECO[q.deco][stage]; if (f && (q === O.legs) === (stage === 'legs' || stage === 'waist') && !(stage === 'body' && O.under && (q === O.under || (q === B && !back)))) f(K, q); } };
    if (K) deco('rear');
    sheet('mane'); const mane = BEHIND[lk.hair]; if (mane && front) box(cx - 6 + mane[0], hj + mane[1], mane[2], mane[3], hr.k); sheet('legs');
    if (side && !ps.l) arm(SL, HL, false, true);
    const hold = () => { if (LY && !o.grip) return; page = LY ? LY.arms = new Array(CW * CH) : arms; if (O && WA.armed(O, kind)) { const g = O.arms, a = q.wAng * D, turn = back ? -1 : 1; if (g[0].art === 'daggers' || g[0].art === 'axes') { held(g[0], HR[0], HR[1], a, turn); if (q.other) held(g[0], HL[0], HL[1], q.other[2] * D, turn); } else if (g[0].art !== 'fist') { held(g[0], HR[0], HR[1], q.wA * D, turn); if (q.other && g[1] && kind !== 'katana' && q.other[2] != null) held(g[1], HL[0], HL[1], q.other[2] * D, turn); } } else if (!O && kind !== 'unarmed') held(PLAIN[kind] || PLAIN.katana, HR[0], HR[1], q.wA * D, back ? -1 : 1); page = cells; };

    // ---------- legs ----------
    const bare = DL && DL.legs ? page.slice() : null;
    const LW = lady || W0 >= 7 ? 3 : 2, foot = (i, j, w, far, d) => { const b = far ? [boot.d, boot.k] : [boot.m, boot.d]; box(i, j, w, 1, b[0]); put(d < 0 ? i : i + w - 1, j, b[d === 0 ? 1 : 0]); if (O && O.legs.sole) box(i, j, w, 1, far ? b[1] : b[0]); };
    if (side) { const hip = [cx + (lady ? 0 : 0) - R(leanC) + R(leanC * .5) + .1, hipJ], n = legN - 1;
      for (const far of [true, false]) { const wh = far ? 'far' : 'near'; let a, b2;
        if (!far && ps.ka != null) { const e = ps.ka * D, m = ps.kl / 2; const f = [hip[0] + Math.cos(e) * m, hip[1] + 1 + Math.sin(e) * m]; limb([hip[0], hip[1] + 1], f, 2, (v) => pan(v, wh)); box(R(f[0] - .5), R(f[1] - 1.5), 2, 2, boot.m); continue; }
        if (ps.cyc != null) { const amp = ps.amp ?? 1, [th, kn] = ps.lunge ? (far ? [-52, 18] : [62, 78]) : q.stride(ps.cyc + (far ? .5 : 0)); a = th * amp * D; b2 = a - kn * (.35 + .65 * amp) * D; }
        else { const dx = (far ? -1 : 1) * (going ? (ps.leg || 0) * (ps.stride ? 4 : 2) : R((ps.wide || 0) / 2) * 2) / 2; a = b2 = Math.atan2(dx + (far ? -.5 : .5), n); }
        const kx = hip[0] + Math.sin(a) * n * .52, ky = hip[1] + Math.cos(a) * n * .52, ex = kx + Math.sin(b2) * n * .5, ey = Math.min(G - 1.2, ky + Math.cos(b2) * n * .5);
        limb(hip, [kx, ky], LW, (v) => pan(v, wh), 0, .5); limb([kx, ky], [ex, ey], 2, (v) => pan(v, wh), .5, .95); if (b2 < -1) box(R(ex - 1.5), R(ey - 1), 1, 3, far ? boot.k : boot.d); else foot(R(ex - 1), Math.min(G - 1, F(ey + .8)), 3, far, 1); } }
    else { const wide = R((ps.wide || 0) / 2 / 2), lf = ps.lf || [(ps.leg || 0) > 0 ? 1 : 0, (ps.leg || 0) < 0 ? 1 : 0], hw = lady ? 4 : W0 >= 7 ? 4 : young ? 2 : 3;
      for (const g of [0, 1]) { const e = g ? 1 : -1, up = Math.min(3, R(lf[g])), wh = g ? 'dim' : 'near', x0 = cx - (cx - 12);
        if (g && ps.ka != null) { const a = (back ? 180 - ps.ka : ps.ka) * D, m = ps.kl / 2, h = [x0 + e * 1.5, hipJ + 1], f = [h[0] + Math.cos(a) * m, h[1] + Math.sin(a) * m]; limb(h, f, 2, (v) => pan(v, wh)); box(R(f[0] - .5), R(f[1] - 1), 2, 2, boot.m); continue; }
        const n = legN - 1 - up; for (let j = 0; j < n; j++) { const v = j / Math.max(1, legN - 2), w = j < 2 || (lady && v < .5) ? Math.min(hw, lady ? (j < 2 ? 4 : 3) : 3) : 2, outX = hw + R(wide * Math.min(1, v * 1.5)) - (lady && j > 2 ? 1 : 0) - (hw > 3 && !lady && j > 2 ? 1 : 0), i = e < 0 ? x0 - outX : x0 + outX - w, tone = pan(v, wh); for (let x = 0; x < w; x++) put(i + x, hipJ + j, x === w - 1 ? tone[1] : tone[0]); }
        const outX = hw + wide - (lady ? 1 : 0) - (hw > 3 && !lady ? 1 : 0); foot(e < 0 ? x0 - outX - 1 : x0 + outX - 2, G - 1 - up, 3, false, g ? 1 : 0); } }

    if (!side && ps.ka == null) for (let j = 0; j < 5 && j < legN - 2; j++) for (const i of [11, 12]) if (!get(i, hipJ + j)) put(i, hipJ + j, pan(j / legN, 'dim')[1]); // no holes between two strong legs
    if (K) { K.legCells = bare && ((f) => { for (let n = 0; n < page.length; n++) if (page[n] && page[n] !== bare[n]) f(n % CW - OX, F(n / CW) - OY, page[n]); }); deco('legs'); }
    // ---------- chest and clothes ----------
    sheet('trunk'); const behindArms = back; if (behindArms) { arm(SL, HL, false, false); arm(SR, HR, true, false); if (HR[0] !== HL[0]) hold(); }
    const each = (f) => { for (let r = 0; r < torN; r++) { const [i, w] = rowOf(r); f(r, i, w); } }, fill = (e, from = 0) => each((r, i, w) => { if (r < from) return; for (let x = 0; x < w; x++) put(i + x, ty + r, x === 0 && !side ? e.l : x >= w - Math.max(1, F(w / 4)) ? e.d : e.m); }), mid = (r, col, w = 2) => { if (side) put(cx + 1, ty + r, col); else box(cx - w / 2, ty + r, w, 1, col); }, band = (r, a, b) => { const [i, w] = rowOf(r); box(i, ty + r, w, 1, a); put(i + w - 1, ty + r, b || a); };
    const chest = () => { fill(skin); if (!back && !side && !lady) { put(cx - 1, ty + 1, skin.m); put(cx, ty + 1, skin.d); box(cx - 2, ty + 2, 4, 1, skin.d); put(cx - 1, ty + 2, skin.m); put(cx, ty + 4, skin.d); } if (lady) { const e = ramp(B.cut === 'vest' ? '#f0ece0' : B.base || '#ddd4bc'); for (const r of [1, 2]) band(r, r === 1 ? e.l : e.m, e.d); } };
    // an open garment: the two sides, w cells each
    const open = (e, w, trim, from = 0) => each((r, i, W) => { if (r < from) return; if (back) { for (let x = 0; x < W; x++) put(i + x, ty + r, x === 0 ? e.l : x > W - 2 ? e.d : e.m); return; } if (side) { const n = Math.max(2, W - 2); for (let x = 0; x < n; x++) put(i + x, ty + r, x === 0 ? e.d : e.m); if (trim) put(i + n - 1, ty + r, trim); return; } const n = Math.min(w, (W >> 1) - 1); for (let x = 0; x < n; x++) { put(i + x, ty + r, x === n - 1 && trim ? trim : x ? e.m : e.l); put(i + W - 1 - x, ty + r, x === n - 1 && trim ? trim : x ? e.m : e.d); } });
    const belt = (col = '#5a3a20', buckle = '#e8b83c') => { band(torN - 1, col, dim(col)); if (!back) mid(torN - 1, buckle, 2); };
    const skirt = (n, e, hem) => { for (let j = 0; j < n; j++) { const w = side ? 5 : (lady ? 8 : W0 >= 7 ? 8 : 6) + (j > 1 ? 2 : 0), i = side ? cx - 2 - (j ? 1 : 0) : 12 - w / 2; for (let x = 0; x < w; x++) put(i + x, hipJ + j, j === n - 1 && hem ? hem : x === 0 ? e.l : x > w - 3 ? e.d : e.m); } };
    const tails = (e, hem) => { for (let j = 0; j < tailN; j++) { const last = j === tailN - 1 && hem, w = j > 2 ? 1 : 0; if (side) { const b = blow(j, tailN); box(cx - 3 - b, hipJ + j, 3, 1, last ? hem : e.m); put(cx - 3 - b, hipJ + j, last ? hem : e.d); } else if (back) { for (let x = -4 - w; x < 4 + w; x++) put(12 + x + w * sway, hipJ + j, last ? hem : x === -1 && j > 0 ? e.k : x < -3 ? e.l : x > 1 ? e.d : e.m); } else { box(12 - 4 - w + w * sway, hipJ + j, 2 + w, 1, last ? hem : e.m); put(12 - 4 - w + w * sway, hipJ + j, last ? hem : e.l); box(14 + w * sway, hipJ + j, 2 + w, 1, last ? hem : e.d); } } };
    const V = (n = 1) => { if (!back) for (let r = 0; r < n; r++) mid(r, r ? skin.d : skin.m, 2); };
    const garment = (B, c) => { switch (B.cut) {
      case 'bare': chest(); break;
      case 'shirt': { const e = ramp(B.base); fill(e); for (let r = 1; r < torN - 1; r += 2) { const [i, w] = rowOf(r); for (let x = 0; x < w; x++) put(i + x, ty + r, x >= w - 1 ? c.d : c.m); } V(1); belt(); break; }
      case 'tee': fill(c); V(1); if (O && !back) { put(side ? cx + 1 : cx - 1, ty + 2, B.print); if (!side) { put(cx, ty + 2, B.print); put(cx, ty + 3, B.print); } } break;
      case 'vest': chest(); open(c, 2, B.trim || null); if (B.dots) each((r, i, w) => { if (r % 2) { put(i, ty + r, B.dots); if (!side) put(i + w - 1, ty + r, B.dots); } }); belt(); break;
      case 'tunic': fill(c); V(1); if (!back) mid(1, B.lace); band(torN - 2, B.belt, dim(B.belt)); if (!back) mid(torN - 2, '#e8b83c'); skirt(3, c, c.l); break;
      case 'wrap': chest(); { const e = ramp(B.base); for (let r = 1; r < torN - 1; r++) band(r, r % 2 ? e.m : e.l, e.d); if (!side) for (let r = 0; r < 2; r++) put(back ? cx - 2 + r : cx + 1 - r, ty + r, e.m); band(torN - 1, c.m, c.d); if (!back) { put(side ? cx : cx + 2, hipJ, c.m); put(side ? cx : cx + 2, hipJ + 1, c.d); } } break;
      case 'rags': { const e = ramp(B.base); fill(e); V(2); if (!side) { put(cx - 3, ty + 3, c.m); put(cx - 2, ty + 3, c.d); put(cx + 1, ty + 4, skin.m); } band(torN - 1, B.rope, dim(B.rope)); each((r, i, w) => { if (r < 4) for (let x = 0; x < w; x += 2) put(i + x + (r === 2 ? 1 : 0), hipJ, e.d); }); break; }
      case 'jacket': fill(ramp(B.under)); V(1); belt(); open(c, 2, null); if (!back) { if (side) put(cx + 1, ty, B.trim); else { put(cx - 2, ty, B.trim); put(cx + 1, ty, B.trim); } } band(torN - 1, c.d, c.k); if (front) { mid(torN - 1, '#e8b83c'); } break;
      case 'hood': fill(c); if (back) { box(cx - 2, ty, 4, 2, c.d); box(cx - 1, ty + 2, 2, 1, c.d); } else { V(1); if (side) { put(cx - 3, ty, c.d); put(cx - 2, ty, c.k); put(cx + 1, ty + 1, B.trim); } else { put(cx - 2, ty, c.d); put(cx + 1, ty, c.d); put(cx - 1, ty + 1, B.trim); put(cx - 1, ty + 2, B.trim); put(cx, ty + 1, B.trim); box(cx - 2, ty + 3, 4, 1, c.k); box(cx - 2, ty + 4, 4, 1, c.d); } } band(torN - 1, c.k); break;
      case 'coat': case 'sky': fill(ramp(B.under)); V(1); if (B.star && front) { put(cx - 1, ty + 2, B.star); put(cx, ty + 4, B.star); } if (!back) { band(torN - 1, B.sash || '#e8b83a'); mid(torN - 1, B.trim); } open(c, 2, B.trim); if (back) { band(torN - 1, c.k); if (B.star) { put(cx - 2, ty + 2, B.star); put(cx + 1, ty + 1, B.star); put(cx, ty + 4, B.star); } } tails(c, B.trim); break;
      case 'cape': fill(ramp(B.under)); if (back) { for (let n = 0; n < torN + tailN; n++) { const w = 10 + (n > 4 ? 2 : 0), last = n === torN + tailN - 1; for (let x = 0; x < w; x++) put(12 - w / 2 + x, ty + n, last ? B.trim : x === 0 ? c.l : x > w - 3 ? c.d : c.m); } stamp(cx - 2, ty + 1, ['####', '.##.', '####', '#..#'], { '#': B.word }); } else { V(1); mid(1, B.tie); mid(2, B.tie, side ? 1 : 2); if (front) put(cx - 1, ty + 3, B.tie); belt(); if (front) { put(cx - 3, ty, c.l); put(cx + 2, ty, c.d); put(cx - 3, ty + 1, B.trim); put(cx + 2, ty + 1, B.trim); } } break;
      case 'double': fill(c); if (!back) { V(1); if (side) { put(cx + 1, ty + 1, B.trim); put(cx + 1, ty + 3, B.trim); } else for (const r of [1, 3]) { put(cx - 2, ty + r, B.trim); put(cx + 1, ty + r, B.trim); } mid(torN - 1, B.trim); } else box(cx - 2, ty, 4, 1, B.trim); band(torN - 1, c.k); if (!back) mid(torN - 1, B.trim); tails(c, B.trim); break;
      case 'bubble': fill(c); band(0, B.trim); if (front) for (let r = 1; r < torN; r++) put(cx, ty + r, r % 2 ? '#ffffff' : B.trim); { const z = B.shine[F(t / 420) % 4], z2 = B.shine[F(t / 420 + 2) % 4], [i] = rowOf(2); put(i + 1, ty + 2, z); put(i, ty + 4, z2); } tails(c, B.trim); break;
      case 'leather': fill(c); band(3, c.k); V(1); if (!side) for (let r = 0; r < torN - 1; r++) { const [i, w] = rowOf(r); put(back ? i + r : i + w - 1 - r, ty + r, '#3a2414'); } each((r, i, w) => { if (r === 1 || r === 4) { put(i + 1, ty + r, B.stud); put(i + w - 2, ty + r, B.stud); } }); belt('#3a2414'); skirt(2, c); break;
      case 'plate': fill(c); band(0, c.l, c.m); if (!side) { box(cx - 2, ty + 1, 1, 2, '#e8ecf4'); for (let r = 1; r < torN - 1; r++) put(cx, ty + r, c.d); } else put(cx + 1, ty + 1, '#e8ecf4'); belt('#4a2e1a'); skirt(2, c, c.d); break;
      case 'scale': fill(c); each((r, i, w) => { for (let x = 0; x < w; x++) { const v = (x + (r & 1) * 2) % 4; if (v === 0) put(i + x, ty + r, B.hi); else if (v === 2) put(i + x, ty + r, B.lo); } }); if (!side) for (let r = 0; r < torN; r += 2) put(cx - (r & 2 ? 1 : 0), ty + r, B.fin); tails(c, B.fin); break;
    }
    if (lady && !back && !['bare', 'vest', 'plate', 'scale'].includes(B.cut)) { const [i, w] = rowOf(2); if (side) put(i + w - 1, ty + 2, dim(get(i + w - 1, ty + 1), .35)); else { put(i + 1, ty + 2, dim(get(i + 1, ty + 2), .3)); put(i + w - 2, ty + 2, dim(get(i + w - 2, ty + 2), .3)); } } }; // a soft shadow under the chest
    const layered = U && !back; // a coat over other clothes: from the front they are what you see, between the edges of the coat
    if (layered) garment(U, ramp(U.c || B.c)); else garment(B, c);
    if (s.body === 'heavy' && !side && !back) { const [i, w] = rowOf(3); put(i, ty + 3, get(i + 1, ty + 3)); }
    if (K) { K.rowOf = rowOf; const f = layered && U.deco && WEAR.DECO[U.deco] && WEAR.DECO[U.deco].body; if (f) f(K, U); }
    if (layered) for (let r = 0; r < torN; r++) { const [i, w] = rowOf(r); put(i, ty + r, c.m); if (!side) put(i + w - 1, ty + r, c.d); }
    if (K) { deco('body'); deco('waist'); }
    // what hangs on the chest and on the belt
    const bit = (i, j, e) => { const p = e.pic, w = p[0].length, h = p.length; for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) { const v = [p[y][x], p[y][x + 1], p[y + 1] && p[y + 1][x], p[y + 1] && p[y + 1][x + 1]].map((a) => e.ink[a]).filter(Boolean); if (v.length > 1 || (v.length && w < 3)) put(i + (x >> 1), j + (y >> 1), v[0]); } };
    if (O) { const nearS = dir === 3 ? 'w' : 'o', left = (sd) => (front ? sd === 'o' : sd === 'w');
      if (!back) O.neck.forEach((e, n) => { const x = side ? cx + 1 : cx - 1; put(side ? cx : cx - 2, ty, e.cord); if (!side) put(cx + 1, ty, e.cord); bit(x, ty + 1 + n * 2, e); }); else O.neck.forEach((e) => box(cx - 1, ty, 2, 1, e.cord));
      for (const { q: e, side: sd } of O.chest) { if (side && nearS !== sd) continue; const x = side ? cx : left(sd) ? cx - 3 : cx + 1; if (e.braid) { box(x, ty, 2, 1, e.braid[0]); put(x + (left(sd) ? 0 : 1), ty + 1, e.braid[1]); put(x + (left(sd) ? 1 : 0), ty + 2, e.braid[0]); } else if (!back) { put(x, ty + 1, e.ink.r || e.ink.w); put(x + 1, ty + 1, e.ink.w); put(x, ty + 2, e.ink.g); put(x + 1, ty + 2, e.ink.g); } }
      if (o.rear) { LY.rear = new Array(CW * CH); sheet('rear'); } if (!front) saya(); if (back) slung(); }
    if (winged && back) { if (o.rear) { LY.rear = LY.rear || new Array(CW * CH); sheet('rear'); } if (o.wings !== false) wings(); if (luna) fire(); }
    if (O) { const nearS = dir === 3 ? 'w' : 'o', left = (sd) => (front ? sd === 'o' : sd === 'w');
      for (const { q: e, side: sd } of O.hip) { if (side && nearS !== sd) continue; const w = rowOf(torN - 1); bit(side ? cx - 1 : left(sd) ? w[0] - 1 : w[0] + w[1] - 1, hipJ, e); }
      for (const { q: e, side: sd } of O.shoulder) { if (side && nearS !== sd) continue; const l = left(sd), x = side ? cx - 2 : l ? cx - F(wideS) - 1 : cx + F(wideS) - 1; put(x, ty - 1, e.ink.b); put(x + 1, ty - 1, e.ink.p); put(x, ty - 2, e.ink.e); } }
    if (O && window.WEARACC) WEARACC.chunkBody({ put, box, rowOf, cx, ty, torN, hipJ, side, back, front, near: dir === 3 ? 'w' : 'o', O, t });
    // ---------- head ----------
    sheet('head'); const f0 = [cx - 4 + (side ? 0 : 0), hj + (q.stoop ? 1 : 0)], hx = f0[0], hy = f0[1]; // the corner of the face
    if (!back) mid(-1, skin.d, 2); if (lk.tattoo === 'wave') mid(0, '#2a5a7a');
    const ec = q.ec, eye = { s: skin.l, S: skin.d, k: lk.face === 'soft' && !fem ? skin.k : '#1c0f18', K: lk.face === 'soft' && !fem ? skin.k : '#1c0f18', w: '#fcfcf4', E: ec }; if (back) stamp(hx, hy, T('.ssssss. ssssssss ssssssss ssssssss SssssssS SssssssS .SssssS. ..SSSS..'), { s: skin.m, S: skin.d }); else stamp(hx, hy, side ? FACES : FACE, eye);
    if (!back) { const e1 = side ? [5] : [1, 5], er = hy + 4;
      if (lk.face === 'stern' || lk.face === 'sharp') { if (side) { put(hx + 5, er - 1, hr.k); put(hx + 6, er, '#1c0f18'); } else { put(hx + 2, er - 1, hr.k); put(hx + 5, er - 1, hr.k); if (lk.face === 'stern') { put(hx + 1, er - 1, hr.k); put(hx + 6, er - 1, hr.k); } } }
      if (lk.face === 'bright') { if (side) { put(hx + 6, er, ec); put(hx + 5, er, '#fcfcf4'); } else for (const [x, c1] of [[1, '#fcfcf4'], [2, ec], [5, ec], [6, '#fcfcf4']]) put(hx + x, er, c1); }
      if (lk.face === 'weary') for (const x of side ? [5, 6] : [1, 2, 5, 6]) put(hx + x, er + 2, skin.d);
      if (lk.face === 'freckles') for (const x of side ? [6] : [2, 5]) put(hx + x, er + 2, mix(skin.d, '#a04818', .4));
      if (s.age === 'elder' || s.age === 'seasoned') for (const x of side ? [5] : [1, 6]) put(hx + x, er + 2, skin.d);
      const red = '#c04838'; if (lk.scar === 'eye') { put(hx + e1[0] + (side ? 1 : 0), er - 1, red); put(hx + e1[0] + (side ? 1 : 0), er + 2, red); } if (lk.scar === 'cheek') { put(hx + (side ? 4 : 6), er + 2, red); } if (lk.scar === 'cross') { put(hx + (side ? 4 : 1), er + 2, red); put(hx + (side ? 5 : 2), er + 2, red); } if (lk.scar === 'nose') { put(hx + (side ? 7 : 3), er + 1, red); put(hx + (side ? 6 : 4), er + 2, red); } if (lk.scar === 'chin') put(hx + (side ? 5 : 4), er + 3, red);
      if (lk.tattoo === 'face') for (const x of side ? [6] : [1, 6]) put(hx + x, er + 2, '#2a5a7a');
      const bd = lk.beard; if (bd === 'stubble') for (const x of side ? [4, 6] : [2, 4]) put(hx + x, er + 3, mix(skin.d, q.hc, .5)); if (bd === 'mustache' || bd === 'full') box(hx + (side ? 5 : 2), er + 2, side ? 3 : 4, 1, hr.m);
      if (bd === 'goatee') { box(hx + (side ? 5 : 3), er + 3, 2, 2, hr.m); put(hx + (side ? 6 : 4), er + 4, hr.d); } if (bd === 'full') { box(hx + (side ? 3 : 1), er + 3, side ? 5 : 6, 1, hr.m); box(hx + (side ? 4 : 2), er + 4, side ? 4 : 4, 1, hr.d); put(hx + (side ? 6 : 3), er + 3, skin.k); if (!side) { put(hx, er + 2, hr.m); put(hx + 1, er + 2, hr.m); put(hx + 6, er + 2, hr.d); put(hx + 7, er + 2, hr.d); } } if (bd === 'sideburns') { if (side) box(hx + 3, er, 1, 3, hr.m); else { box(hx, er, 1, 3, hr.m); box(hx + 7, er, 1, 3, hr.d); } }
      if (o.fierce) { const n = '#1c0f18'; if (side) { box(hx + 5, er, 2, 1, n); put(hx + 4, er - 1, n); box(hx + 5, er + 2, 3, 1, '#fcfcf4'); put(hx + 4, er + 2, skin.k); } else { box(hx + 1, er, 2, 1, n); box(hx + 5, er, 2, 1, n); box(hx + 2, er + 2, 4, 1, '#fcfcf4'); put(hx + 6, er + 2, skin.k); box(hx + 2, er + 3, 4, 1, skin.k); } } // Gear 4: hard eyes and all the teeth
      const angry = q.angry; if (angry && !side) { put(hx + 2, er - 1, hr.k); put(hx + 5, er - 1, hr.k); } if (angry && q.shout) { box(hx + (side ? 5 : 3), er + 2, 2, 1, '#5a1410'); } }
    const hat = O && O.head && !s.hatOff ? O.head : null, flat = hat && hat.flat;
    if (s.race === 'pelt') { for (const x of side ? [2] : [0, 6]) { box(hx + x, hy - 2, 2, 2, hr.m); put(hx + x + (x ? 1 : 0), hy - 3, hr.l); if (!back) put(hx + x + (x ? 0 : 1), hy - 1, '#e8a0a0'); } }
    { const g = (side ? SIDE : back ? BACK : FRONT)[lk.hair] || FRONT.short; const up = g[0], rows = flat ? g[1].slice(up) : g[1], y0 = hy - (flat ? 0 : up); stamp(hx - 2, y0, flat ? rows.map((r, y) => (y < 2 ? '..' + r.slice(2, 10) + '..' : r)) : rows, hair); if (lk.hair === 'buzz') { /* thin: the skin shows */ } if (lk.hair === 'bald' || lk.hair === 'mohawk') { put(hx + 2, hy + 1, mix(skin.l, '#ffffff', .4)); } }
    if (s.race === 'oni') { const hn = '#f4ecd4', hd = '#c0aa80'; for (const [x, e] of side ? [[5, 1]] : [[0, -1], [7, 1]]) { put(hx + x, hy, hd); put(hx + x + (side ? 0 : e), hy - 1, hn); put(hx + x + e, hy - 2, hn); } }
    if (s.race === 'tide') { put(hx + 3, hy - 1, skin.d); put(hx + 4, hy - 1, skin.d); put(hx + (side ? 2 : 3), hy - 2, skin.m); if (!back) { put(hx + (side ? 3 : 0), hy + 6, skin.k); } }
    if (s.race === 'seraphim' && !back) for (const x of side ? [5, 6] : [0, 7]) put(hx + x, hy + 6, '#241a28');
    if (s.race === 'seer' && !back) { put(hx + (side ? 6 : 3), hy + 2, '#1c0f18'); put(hx + (side ? 6 : 4), hy + 2, ec); }
    if (lk.acc === 'patch') { if (!back) { box(hx + (side ? 5 : 1), hy + 4, 2, 2, '#16101a'); } box(hx + (side ? 1 : 0), hy + 3, side ? 6 : 8, 1, '#2a1e28'); } if (lk.acc === 'earring' && !back) put(hx + (side ? 3 : 8), hy + 6, '#f4cc40');
    if (lk.acc === 'scarf') { box(cx - (side ? 2 : 3), ty - 1, side ? 5 : 6, 1, '#d83c34'); put(side ? cx - 3 : cx + 1, ty, '#a02830'); put(side ? cx - 3 : cx + 1, ty + 1, '#a02830'); }
    if (O && !back) { O.eyes.forEach((e, n) => { const y = hy + 4 - n * 3, m = e.cut === 'dark'; if (HATS[e.cut]) return HATS[e.cut]({ q: e, hx, hy: y - 4, side, back, t }); if (side) { box(hx + 3, y, 2, 1, e.rim); box(hx + 5, y, 3, m ? 2 : 1, m ? e.lens : e.rim); if (m) put(hx + 6, y, e.shine); else { put(hx + 7, y + 1, e.rim); } } else { box(hx, y, 8, 1, e.rim); if (m) { box(hx + 1, y + 1, 2, 1, e.lens); box(hx + 5, y + 1, 2, 1, e.lens); put(hx + 1, y, e.shine); put(hx + 5, y, e.shine); } else { put(hx, y + 1, e.rim); put(hx + 3, y + 1, e.rim); put(hx + 4, y + 1, e.rim); put(hx + 7, y + 1, e.rim); put(hx + 3, y, skin.m); put(hx + 4, y, skin.m); } } }); O.mouth.forEach((e, n) => { const y = hy + 6 + n * 2, x = side ? 4 : 1, w = side ? 4 : 6; box(hx + x, y, w, 1, e.c); box(hx + x + (side ? 0 : 1), y + 1, w - (side ? 0 : 2), 1, e.lo); for (let i = 1; i < w - 1; i += 2) put(hx + x + i, y, e.teeth); }); }
    if (hat) (HATS[hat.cut] || (() => {}))({ q: hat, e: ramp(hat.c), hx, hy, side, back, t });
    if (O) for (const { q: e, side: sd } of O.ear) { if (side && (dir === 3 ? 'w' : 'o') !== sd) continue; const l = (back ? sd === 'w' : sd === 'o') && !side; const x = side ? hx + 1 : l ? hx - 1 : hx + 8, g = side ? -1 : l ? -1 : 1; put(x, hy + 3, e.plume[0]); put(x + g, hy + 2, e.plume[0]); put(x + g, hy + 1, e.plume[1]); put(x + g * 2, hy, e.plume[2]); }
    if (O && window.WEARACC) WEARACC.chunkHead({ put, hx, hy, side, back, near: dir === 3 ? 'w' : 'o', O });
    // ---------- arms in front ----------
    if (front) { arm(SL, HL, false, false); arm(SR, HR, true, false); hold(); } if (side) { arm(SR, HR, true, false); if (ps.l) arm(SL, HL, false, false); hold(); }
    if (K) { const was = page; page = cells; deco('over'); page = was; }
    if (kind === 'katana3') { page = arms; const m = O && O.arms[2] || PLAIN.katana, a = ps.angM || 0; if (side) held(m, hx + 8, hy + 6, (8 + a) * D, 1); else held(m, cx + (back ? -3 : 3), hy + 6, ((back ? 0 : 180) + (back ? -a : a)) * D, back ? -1 : 1); page = cells; }
    if (LY) { Object.assign(LY, { cx, ty, hipJ, torN, AW, LW: LW, wideS, skin, pan, boot, back, side, tone: sleeveOf, sole: O && O.legs.sole }); page = cells; return LAST; }
    // ---------- on the paper of sprite.js ----------
    if (q.grow) grow(cells, q.grow), grow(arms, q.grow); ink(q.sheet); const z = q.grow || 1, spot = ([i, j]) => [((F(i) + .5 - 12) * z + 12) * 2, ((F(j) + .5 - 30) * z + 30) * 2 + 1];
    LAST = { r: spot(HR), l: spot(HL), get held() { const L = []; for (let n = 0; n < arms.length; n++) if (arms[n]) L.push([(n % CW - OX) * 2, (F(n / CW) - OY) * 2 + 1, arms[n]]); return L; } }; return [hx * 2, hy * 2 + 1];
  }
  // where the last pirate that was painted has its hands (the middle of the cell), and the cells of what it holds, [x, y, colour] each one 2x2: all on the 48x64 sheet, looking right when seen from the side. held is read from the paper when asked: ask before the next pirate is painted
  let LAST = null;
  // a giant: the same drawing on more cells, from the soles up. The cells stay as big as everybody's
  const spare = new Array(CW * CH); function grow(p, k) { for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const x = F((i - OX - 12 + .5) / k + 12) + OX, y = F((j - OY - 30 + .5) / k + 30) + OY; spare[j * CW + i] = (x < 0 || y < 0 || x >= CW || y >= CH) ? null : p[y * CW + x]; } for (let n = 0; n < spare.length; n++) p[n] = spare[n]; }
  const EDGE = '#08060a'; // the black line of everybody who lives (Nick). Things and places have a soft one, in their own colour: line() in sabaody-art.js
  // the black edge is only at the sides and in the gaps, never above or below, and not between two tufts of hair: it cuts the figure out of the ground without closing it in a box
  function ink(C) {
    const set = (n, c) => { C.fillStyle = c; C.fillRect((n % CW - OX) * 2, (F(n / CW) - OY) * 2 + 1, 2, 2); };
    for (let j = 0; j < CH; j++) for (let i = 0; i < CW; i++) { const n = j * CW + i, v = arms[n] || cells[n]; if (v) set(n, v); else if (((i && cells[n - 1]) || (i < CW - 1 && cells[n + 1])) && !(j && j < CH - 1 && cells[n + CW] && !cells[n - CW] && cells[n - 1] && cells[n + 1])) set(n, EDGE); }
  }
  // ---------- hats ----------
  const HATS = {
    bandana({ q, e, hx, hy, side, back, t }) { box(hx + 1, hy - 1, 6, 1, e.l); box(hx, hy, 8, 1, e.m); box(hx, hy + 1, 8, 1, e.m); box(hx, hy + 2, 8, 1, e.d); for (const [x, y] of [[2, 0], [5, 1], [6, -1]]) put(hx + x, hy + y, q.dot); const w = F(t / 240) % 2; if (back) { box(hx + 3, hy + 3, 2, 1, e.d); put(hx + 2 + w, hy + 4, e.d); } else if (side) { put(hx - 1, hy + 2, e.d); put(hx - 2, hy + 2 + w, e.m); put(hx - 2, hy + 3, e.d); } else { put(hx + 8, hy + 2, e.d); put(hx + 9, hy + 3 - w, e.m); } },
    tricorn({ q, e, hx, hy, side }) { box(hx + 1, hy - 3, 6, 1, e.l); box(hx, hy - 2, 8, 2, e.m); if (side) { box(hx - 2, hy, 12, 1, e.m); put(hx - 2, hy - 1, q.trim); put(hx + 9, hy, q.trim); put(hx + 10, hy + 1, e.d); box(hx - 1, hy + 1, 10, 1, e.d); box(hx, hy - 1, 8, 1, q.trim); } else { stamp(hx - 3, hy - 3, T('.t..........t. mm..........mm mmt........tmm .mmtt....ttmm. ..mmmttttmmm.. ...dddddddd...'), { m: e.m, t: q.trim, d: e.d }); put(hx + 4, hy - 1, q.knot); } },
    helm({ e, hx, hy, side, back }) { box(hx + 1, hy - 2, 6, 1, e.l); box(hx, hy - 1, 8, 2, e.m); box(hx + 1, hy - 1, 2, 1, '#f0f4fc'); box(hx + 6, hy - 1, 2, 3, e.d); box(hx - 1, hy + 1, 10, 1, e.d); box(hx - 1, hy + 2, 10, 1, e.k); if (!back && !side) box(hx + 3, hy + 2, 2, 2, e.m); if (side) box(hx + 2, hy + 3, 2, 3, e.m); else { box(hx - 1, hy + 3, 1, 3, e.m); box(hx + 8, hy + 3, 1, 3, e.d); } },
    goggles({ q, hx, hy, side, back }) { box(hx - 1, hy + 2, 10, 1, q.c); if (back) return; for (const x of side ? [5] : [1, 5]) { box(hx + x, hy + 1, 2, 2, q.rim); put(hx + x, hy + 1, '#e8ffff'); put(hx + x + 1, hy + 1, q.lens); } },
    wide({ q, e, hx, hy }) { box(hx + 1, hy - 3, 6, 1, e.l); box(hx, hy - 2, 8, 1, e.m); box(hx, hy - 1, 8, 1, q.band); box(hx - 3, hy, 14, 1, e.m); box(hx - 3, hy, 4, 1, e.l); box(hx - 2, hy + 1, 12, 1, e.d); },
    headband({ e, hx, hy, side, back, t }) { box(hx, hy + 2, 8, 1, e.m); put(hx + 7, hy + 2, e.d); const w = F(t / 250) % 2; if (back) { put(hx + 3, hy + 3, e.m); put(hx + 4 + w, hy + 4, e.d); } else if (side) { put(hx - 1, hy + 2, e.m); put(hx - 2, hy + 3, e.m); put(hx - 3, hy + 3 + w, e.d); } else { put(hx + 8, hy + 3, e.m); put(hx + 9, hy + 4 - w, e.d); } },
    plumed({ q, e, hx, hy, side, back, t }) { box(hx + 1, hy - 3, 6, 1, e.l); box(hx + 1, hy - 2, 6, 1, e.m); box(hx + 1, hy - 1, 6, 1, q.band); box(hx - 2, hy, 12, 1, e.m); put(hx - 3, hy - 1, e.l); put(hx + 10, hy - 1, e.m); box(hx - 1, hy + 1, 10, 1, e.d); const w = F(t / 500) % 2, g = side || back ? -1 : 1, x0 = g > 0 ? hx + 6 : hx + 1; for (const [a, b, n] of [[0, -2, 0], [1, -3, 1], [1, -4, 0], [2, -4, 0], [2, -5, 1], [3, -5, 0], [3, -6 + w, 1], [4, -5 + w, 2], [4, -6 + w, 0]]) put(x0 + g * a, hy + b, q.plume[n]); },
    lamp({ q, e, hx, hy, side, back, t }) { box(hx, hy - 3, 8, 1, e.l); box(hx, hy - 2, 8, 1, e.m); box(hx, hy - 1, 8, 1, q.band); box(hx - 2, hy, 12, 1, e.m); box(hx - 1, hy + 1, 10, 1, e.d); if (back) return; const x = side ? hx + 7 : hx + 3; box(x, hy - 2, 2, 2, F(t / 130) % 9 ? q.lamp[1] : q.lamp[0]); box(x, hy - 3, 2, 1, q.lamp[2]); },
    coral({ q, hx, hy, side }) { box(hx, hy + 1, 8, 1, q.c); box(hx, hy + 2, 8, 1, q.lo); for (const [x, h] of side ? [[0, 2], [3, 3], [6, 4]] : [[0, 2], [2, 3], [4, 4], [6, 3], [7, 1]]) { box(hx + x, hy + 1 - h, 1, h, q.c); put(hx + x, hy + 1 - h, q.hi); if (h > 2) put(hx + x + (x < 4 ? -1 : 1), hy + 2 - h, q.c); } },
  };
  // ---------- what is held ----------
  // w = its look, i, j = the hand, a = the angle, turn = -1 seen from behind
  const PLAIN = { katana: WEAR.LOOKS.katana, katana2: WEAR.LOOKS.katana, katana3: WEAR.LOOKS.katana, cutlass: WEAR.LOOKS.cutlass, greatsword: WEAR.LOOKS.greatsword, daggers: WEAR.LOOKS.daggers, staff: WEAR.LOOKS.staff, spear: WEAR.LOOKS.spear, pistol: WEAR.LOOKS.pistol, rifle: WEAR.LOOKS.rifle, slingshot: WEAR.LOOKS.slingshot, knuckles: WEAR.LOOKS.knuckles };
  function held(w, i, j, a, turn = 1) {
    const ca = Math.cos(a), sa = Math.sin(a), n = Math.max(2, R(w.len / 2)), p = (d, c, o = 0) => put(F(i + ca * d - sa * o), F(j + sa * d + ca * o), c), way = (d0, d1, c, o) => { for (let d = d0; d <= d1; d += .5) { const v = typeof c === 'function' ? c(d) : c; if (v) p(d, v, o); } }, up = -turn; // up = the side of the back of the blade
    switch (w.art) {
      // a sword with comb-like teeth down its edge (King's): they stick out under the blade, a dark cell between each
      case 'katana': if (w.brush) { way(-3, 0, (d) => (R(d) % 2 ? w.wrap : w.hilt)); p(-3.5, w.tassel, 1); p(-4, w.tassel, 1); p(-4, w.tassel, 2); for (const k of [-1, 0, 1]) p(1, w.guard, k); way(1.5, n - 5, (d) => (R(d) % 4 ? w.blade : w.edge)); for (const k of [-1, 0, 1]) p(n - 5, w.guard, k); [1, 1.5, 2, 2, 2, 2, 1.5, 1.5, 1, 1, .5, .5, 0, 0, 0].forEach((r, i) => { for (let k = -r; k <= r; k += .5) p(n - 4 + i / 2, k === -1 * up && i < 9 ? w.sheen : w.ink, k); }); break; }
        if (w.comb) for (let d = 3; d <= n - .5; d += 2) { p(d, w.blade, up); p(d, '#14141c', up * 2); p(d + 1, '#14141c', up); }
        way(-(w.grip || 2), 0, (d) => (R(d) % 2 ? w.wrap : w.hilt)); if (w.tassel) { p(-2.5, w.tassel, 1); p(-3, w.tassel, 1); p(-3, w.tassel, 2); } way(1.5, n + 1, (d) => (d > n + .4 ? '#ffffff' : w.edge && R(d) % 3 === 0 ? w.edge : w.blade)); if (Math.abs(ca) > .85) way(2, n - 1, w.spine, up); if (w.fish) { for (let k = -3; k <= 3; k++) p(1, w.guard, k * up); for (let k = -1; k <= 2; k++) { p(2, w.fin, k * up); p(0, w.fin, k * up); } p(0, w.fin, -4 * up); p(2, w.fin, -4 * up); p(1, '#14141c', 2 * up); } else { p(1, w.guard); p(1, w.guard, 1); p(1, w.guard, -1); } break;
      case 'cutlass': if (w.pendant) { way(-3, 0, w.hilt); p(-3.5, w.gem); for (let k = -3; k <= 3; k++) p(1, w.guard, k); p(1, w.gem); p(2, w.guard, 1); p(2, w.guard, -1); way(2, n + 1, (d) => (d > n ? '#ffffff' : w.blade)); way(2, n - 1, w.spine, up); break; }
        { way(-1, 0, w.hilt); let x = i, y = j; for (let d = .5; d <= n + 1; d += .5) { const b = a + w.bend * (d / (n + 1)) ** 1.4 * .9 * up; x += Math.cos(b) * .5; y += Math.sin(b) * .5; if (d < 1.5) continue; put(F(x), F(y), w.spots && R(d) % 3 === 0 ? w.spots : d > n + .4 ? '#ffffff' : w.blade); if (d < n) put(F(x - Math.sin(b) * up), F(y + Math.cos(b) * up), w.spine); } p(1, w.guard); p(1, w.guard, 1); p(1, w.guard, -1); if (w.basket) p(0, w.guard, -up); if (w.bow) { p(1, w.guard, 2 * up); p(1, w.guard, -2 * up); p(1, w.spine, up); p(.5, w.guard, -2 * up); p(0, w.guard, -3 * up); p(-.5, w.guard, -3 * up); p(-1, w.guard, -3 * up); p(-1.5, w.guard, -2 * up); p(-2, w.guard); p(-2, w.guard, -up); p(-2.5, w.guard); way(2, n - 2, w.spine, up); } if (w.bicorne) { const up1 = up; for (let o = -4; o <= 4; o += .5) { const a1 = Math.abs(o); p(.5, '#1c1a26', o); if (a1 <= 3) p(1.5, '#1c1a26', o); if (a1 <= 1.5) p(2.5, '#1c1a26', o); if (a1 >= 3.5) p(-.5, '#1c1a26', o); } for (let o = -2.5; o <= 2.5; o += .5) p(0, w.bicorne, o); p(1.5, '#ffffff', -1.5); p(1.5, '#ffffff', 1.5); p(.5, '#d83c34', 0); p(.5, '#d83c34', .5 * up1); } if (w.ribbon) { const back = Math.cos(a) < -.05 ? 1 : -1; for (let t = 0; t <= 17; t += .5) { const rx = x - back * (t * .42 + Math.sin(t * .5) * 2.4), ry = y + t * .72 + Math.sin(t * .7) * 1.6; put(F(rx), F(ry), w.ribbon); if (t < 13) put(F(rx), F(ry) + 1, '#7a1420'); } } if (w.tusks) { for (const s of [1, -1]) { p(1, '#f4ecd0', 2 * s); p(2, '#f4ecd0', 3 * s); p(3, '#f4ecd0', 3 * s); p(4, '#ffffff', 3 * s); } p(-2, w.hilt); p(-3, w.hilt, up); p(-4, w.hilt, up); p(-5, '#3c4048', up); p(-5, '#3c4048', 2 * up); } break; }
      // a war axe: a long haft, a broad half moon of steel on one side and a spike on the other
      case 'axes': { way(-2.5, n + 1.5, (d) => (d < -2 ? w.guard : d < .5 && R(d) % 2 ? w.wrap : w.hilt));
        const HEAD = [[-3.5, 2], [-3, 3], [-2, 3.5], [-1.5, 2.5], [-1, 2], [-.5, 2.5], [.5, 3.5], [1.5, 4], [2, 2.5]], INK = '#14141c';
        for (const [dd, reach] of HEAD) p(n + dd, INK, (reach + 1) * up); for (let o = .5; o <= 3; o += .5) { p(n - 4.5, INK, o * up); p(n + 3, INK, o * up); }
        for (const [dd, reach] of HEAD) for (let o = .5; o <= reach; o += .5) p(n + dd, o > reach - 1 ? w.edge : o > reach - 2.5 ? w.blade : w.spine, o * up);
        p(n - 1.5, w.blade, -up); p(n - 1.5, w.spine, -up * 2); p(n - .5, w.spine, -up); p(n - 1, w.guard); break; }
      // a pair of full swords held like daggers: a curved blade two cells wide with a dark line round it, a broad guard, a wrapped hilt
      // a gauntlet on the fist with a sickle on it: a steel cuff, a thick blade that runs out and hooks round, dark line all round
      case 'daggers': if (w.tonfa) { // Gin's: a short side grip, a long bar past it both ways, an iron ball on the end
        p(0, w.wrap); p(0, w.wrap, -up); p(0, w.wrap, -up * 2); way(-3, n, (d) => (d < -2 ? w.blade : w.spine), up); way(-2, n - 1, w.lo, 0.01 * up);
        for (let h = -2; h <= 2; h += .5) for (let e = -2; e <= 2; e += .5) if (h * h + e * e <= 5) p(n + 1 + h, e * up > .6 && h < 1 ? w.hi : e * up < -.8 ? w.lo : w.blade, e + up);
        break; } if (w.sickle) { const INK = '#14141c', reach = n + 1, at = (k, o) => [1 + reach * Math.sin(k * 2.1) / Math.sin(1.55), (5.5 * (1 - Math.cos(k * 2.1)) - o) * up];
          const dot = (k, o, c) => { const [d, s] = at(k, o); p(d, c, s); };
          for (let k = 0; k <= 1; k += .04) { dot(k, 1.8 * (1 - k) + 1, INK); dot(k, -1, INK); }
          for (let k = 0; k <= 1; k += .04) { for (let o = 0; o <= 1.8 * (1 - k); o += .5) dot(k, o, w.blade); dot(k, 0, k > .85 ? '#ffffff' : w.edge); if (k < .8) dot(k, 1.8 * (1 - k), w.spine); }
          for (const e of [-1.5, -.5, .5, 1.5]) { p(0, w.guard, e); p(-1, w.hilt, e); p(1, INK, e); } break; }
        if (w.long) { const INK = '#14141c', bow = (d) => -up * .9 * Math.sin(Math.PI * Math.min(1, d / (n + 2)));
          way(1.5, n + 2, INK, 0); for (let d = 1.5; d <= n + 1.5; d += .5) { p(d, INK, bow(d) + up * 2); p(d, INK, bow(d) - up); } p(n + 2.5, INK, 0);
          for (let d = 1.5; d <= n + 1.5; d += .5) { p(d, d > n + .5 ? w.edge || '#ffffff' : w.blade, bow(d)); if (d < n + .5) p(d, w.spine, bow(d) + up); }
          way(-2, 0, (d) => (R(d) % 2 ? w.wrap || w.guard : w.hilt)); for (const e of [-1.5, -.5, .5, 1.5]) p(1, w.guard, e); p(-2.5, w.guard); break; }
        p(-1, w.hilt); way(1, n, (d) => (d > n - .6 ? '#ffffff' : w.blade), w.bend ? up * .4 : 0); if (w.guard) p(.6, w.guard); break;
      // Pretzel: a huge double-edged blade on a round biscuit for a guard, dark line all round
      // a claymore: a long straight double-edged blade, the arms of the guard slanting up the blade with a knob at each end, a long grip
      // a bastard sword: long, straight and narrow, a plain straight crossbar, a jointed grip like bamboo
      // a northern broadsword: very wide, a dark groove down the middle, a heavy bar and a round pommel
      case 'great': if (w.end === 'maul') { // Dosun's: a crooked wooden haft swelling into a knob, a ridged collar, and a long dark head, flat and flared at one end, curving to a split point at the other
        for (let d = -9; d <= n - 4; d += .5) { const k = Math.min(1, (d + 9) / (n + 3)), bend = Math.sin(d * .42) * .9 * (1 - k * .6), t = d > n - 8 ? 2 : .2 + k * 1.1; for (let e = -t; e <= t; e += .5) p(d, e * up > t * .4 ? w.wrap : e * up < -t * .5 ? w.lo2 : w.hilt, (bend + e) * up); }
        for (let d = n - 6; d <= n - 3; d += .5) for (let e = -3.5; e <= 3.5; e += .5) p(d, d > n - 5 && d < n - 4 ? w.shine : Math.abs(e) > 2.8 ? '#141418' : w.guard, e * up);
        const at = (e, h) => { e /= .82; h /= .82; if (e > 7 || e < -11) return false; const mid = e < 0 ? -.032 * e * e : 0, half = e > 0 ? 3.6 + 2 * Math.pow(e / 7, 2) : e > -7 ? 3.6 + e * .14 : 2.6 + (e + 7) * .3; if (Math.abs(h - mid) > half) return false; return !(e < -8.5 && Math.abs(h - mid) < (-8.5 - e) * .45); };
        for (let e = -11; e <= 7; e += .5) for (let h = -9; h <= 6; h += .5) {
          const E = -e * up, m = e < 0 ? -.04 * e * e : 0;
          if (at(e, h)) p(n + h, e >= 4.5 ? w.hi : e >= 3.5 ? w.lo : h > m + 1.4 ? w.shine : h < m - 1.4 ? w.lo : w.blade, E);
          else if (at(e - 1, h) || at(e + 1, h) || at(e, h - 1) || at(e, h + 1)) p(n + h, '#141418', E);
        }
        break; }
      case 'great': if (w.viking) { const INK = '#14141c', z = n + 2, wide = (d) => (d > z - 3.5 ? (z - d) * .6 : 2.1);
          for (let d = 1.5; d <= z; d += .5) { const h = wide(d); for (let o = -h - 1; o <= h + 1; o += .5) p(d, Math.abs(o) > h ? INK : Math.abs(o) < .6 && d < z - 5 ? w.spine : o * up > 1 ? w.hi : w.blade, o); } p(z + .5, INK); p(z, '#ffffff');
          way(-4, 0, (d) => (R(d * 2) % 3 === 0 ? w.wrap : w.hilt)); for (let o = -1.5; o <= 1.5; o += .5) { p(-4.5, w.guard, o); p(-5, w.guard, o * .6); } p(-5.5, INK);
          for (let o = -4.5; o <= 4.5; o += .5) { p(.5, w.guard, o); p(1, w.guard, o); p(0, INK, o); } p(.5, INK, 5); p(1, INK, 5); p(.5, INK, -5); p(1, INK, -5);
          break; }
      case 'great': if (w.bastard) { const INK = '#14141c', z = n + 2, wide = (d) => (d > z - 2.5 ? (z - d) * .4 : 1.1);
          for (let d = 1; d <= z; d += .5) { const h = wide(d); for (let o = -h - 1; o <= h + 1; o += .5) p(d, Math.abs(o) > h ? INK : o * up > .4 ? w.hi : Math.abs(o) < .3 ? w.spine : w.blade, o); } p(z + .5, INK); p(z, '#ffffff');
          way(-4.5, 0, (d) => (R(d * 2) % 3 === 0 ? w.wrap : w.hilt)); p(-5, INK);
          for (let o = -3.5; o <= 3.5; o += .5) { p(.5, w.guard, o); p(-.2, INK, o); } p(.5, INK, 4.2); p(.5, INK, -4.2);
          break; }
      case 'great': if (w.claymore) { const INK = '#14141c', z = n + 2, wide = (d) => (d > z - 3 ? (z - d) * .4 : 1.3);
          for (let d = 1.5; d <= z; d += .5) { const h = wide(d); for (let o = -h - 1; o <= h + 1; o += .5) p(d, Math.abs(o) > h ? INK : o * up > .6 ? w.hi : Math.abs(o) < .3 ? w.spine : w.blade, o); } p(z + .5, INK); p(z, '#ffffff');
          way(-4, 0, (d) => (R(d * 2) % 2 ? w.wrap : w.hilt)); p(-4.5, w.guard); p(-5, w.guard);
          for (const s of [-1, 1]) { for (let o = 0; o <= 3.5; o += .5) { p(.5 + o * .6, w.guard, s * o); p(o * .6 - .2, INK, s * o); } p(3, w.guard, s * 4); p(3.5, w.guard, s * 4); p(3, INK, s * 4.8); }
          break; }
      case 'great': if (w.biscuit) { const INK = '#14141c', z = n + 3;
          const wide = (d) => (d > z - 4 ? (z - d) * .45 : 1.8);
          for (let d = 3; d <= z; d += .5) { const h = wide(d); for (let o = -h - 1; o <= h + 1; o += .5) p(d, Math.abs(o) > h ? INK : o * up > .8 ? w.hi : Math.abs(o) < .4 ? w.spine : w.blade, o); } p(z + .5, INK); p(z, '#ffffff');
          way(-4, 0, (d) => (d < -3 ? w.guard : R(d * 2) % 2 ? w.wrap : w.hilt));
          for (let d = -.5; d <= 4.5; d += .5) for (let o = -4; o <= 4; o += .5) { const r = Math.hypot((d - 2) * 1.35, o), edge = 3 + .5 * Math.cos(Math.atan2(o, d - 2) * 8); if (r > edge + 1) continue; p(d, r > edge ? INK : r > edge - 1 ? w.crust : w.guard, o); }
          for (const [d, o] of [[2, 0], [2, 2], [2, -2], [1, 1], [3, -1]]) p(d, w.crust, o); break; } else if (w.end === 'hammer') { // Ragnir: a brown handle and a plain grey block of a head across it
        way(-4, n - 4, (d) => (d < -3 ? w.lo2 : w.hilt)); way(-2, n - 4, w.wrap, up);
        const pts = []; for (let h = -4; h <= 4; h += .5) for (let e = -7; e <= 7; e += .5) pts.push([h, e]);
        for (const [h, e] of pts) if (Math.abs(h) === 4 || Math.abs(e) === 7) for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) p(n + h + x * ca + y * sa, '#1a1a1e', e - x * sa + y * ca);
        for (const [h, e] of pts) { const H = R(h), E = R(e) * up; p(n + h, H >= 3 || E >= 6 ? w.hi : H <= -3 || E <= -6 ? w.lo : w.blade, e); }
        break;
      } else if (w.end === 'bat') { // Mr. 4's: a great bat of solid metal, thin at the wrapped grip and fat at the round end, a 4 painted on it
        way(-3, 2.5, (d) => (d < -2.2 ? w.lo : R(d) % 2 ? w.wrap : w.hilt)); p(-3, w.lo, 1); p(-3, w.lo, -1);
        for (let d = 3; d <= n + 3; d += .5) { const r = d < n * .45 ? .5 : d < n * .7 ? 1 : d > n + 2.2 ? 1 : 1.7; for (let e = -r; e <= r; e += .5) p(d, e * up > r * .35 && r > .9 ? w.hi : e * up < -r * .45 ? w.lo : w.blade, e); }
        for (let e = -1.5; e <= 1.5; e += .5) p(n - .5, w.paint, e); break;
      } else if (w.end === 'mace') { // Alvida's: a short wrapped haft and a great round head of iron, spiked all round
        way(-3, n - 5, (d) => (d < -2.5 ? w.guard : d < 3 ? (R(d) % 2 ? w.wrap : w.hilt) : w.blade)); p(n - 5, w.guard); p(n - 5, w.guard, 1); p(n - 5, w.guard, -1);
        for (let h = -4; h <= 4; h += .5) for (let e = -4; e <= 4; e += .5) { const q = h * h + e * e; if (q <= 17) p(n + h, q > 9 && (e * up < 0 || h < -2) ? w.lo : e * up > 1 && q < 12 ? w.hi : w.blade, e); }
        for (const [h, e] of [[5.5, 0], [0, 5.5], [0, -5.5], [4, 4], [4, -4], [-4, 4], [-4, -4]]) { p(n + h, w.stud, e); p(n + h * .85, w.blade, e * .85); } p(n - 1, w.stud, up); break;
      } else if (w.end === 'kanabo') { // an iron club: a wrapped grip, then a shaft that thickens to the head, studded on both sides
        way(-3, 1.5, (d) => (d < -2.5 ? w.guard : R(d) % 2 ? w.wrap : w.hilt)); p(2, w.guard); p(2, w.guard, 1); p(2, w.guard, -1);
        const z = n + 2; for (let d = 2.5; d <= z; d += .5) { if (d < n * .4) { p(d, w.blade); p(d, w.hi, up); continue; } p(d, w.blade); p(d, w.blade, up); p(d, w.lo, -up); }
        for (let d = Math.ceil(n * .45); d <= z; d += 3) for (const e of [-2, 2]) { p(d, w.stud, e); p(d, w.hi, e / 2); }
        p(z + .5, w.lo); p(z + .5, w.blade, up); p(z + .5, w.lo, -up); break;
      } else { const z = n + (w.end === 'bulb' ? 0 : 1); way(-2.5, 0, (d) => (d < -2 ? w.guard : R(d) % 2 ? mix(w.hilt, '#ffffff', .18) : w.hilt)); way(1.5, z - (w.end === 'flat' ? 0 : 1), w.blade); way(1.5, z, w.hi, up); if (w.wide > 3) way(2, z - 1, w.blade, -up); if (w.end === 'bulb') for (const e of [-1, 0, 1]) way(z - 1, z + 1, e === up ? w.hi : w.blade, e); for (const e of [-2, -1, 0, 1]) p(1, w.guard, e * -up); if (w.mark) for (let d = 3; d < z - 3; d += 2.5) p(d, w.mark); break; }
      case 'staff': if (w.nodes) { // Vergo's: a thick bamboo pole, black with Haki, ringed at every joint
        way(-w.tail / 2, n + 1, (d) => (d < 0 ? w.lo : w.wood)); way(-w.tail / 2 + 1, n, (d) => (d < 0 ? w.wood : w.hi), up);
        for (let d = -w.tail / 2 + 1; d <= n + .5; d += 4) for (const e of [-1, 0, 1]) p(d, w.nodes, e); p(n + 1.5, w.nodes); break; } if (w.khakkhara) { // Kumadori's: a ringed pilgrim's staff, a gold loop at the end with rings hanging from it
        way(-w.tail / 2, n, (d) => (d > n - 1.2 || d < -w.tail / 2 + 1.2 ? w.gold : d < 0 ? w.lo : w.wood));
        for (let t = 0; t < 6.3; t += .2) p(n + 3 + Math.cos(t) * 3, w.gold, Math.sin(t) * 3);
        for (const e of [-4, 4]) { p(n + 2, w.ring, e); p(n + 1, w.ring, e); } p(n + 6.5, w.gold); p(n + 7, w.ring); break; } if (w.jitte) { // Smoker's jitte: a long steel rod, one hook above a wrapped grip, the end of Seastone
        way(-w.tail / 2, n, (d) => (d > n - 4 ? w.stone : d < 2 && d > -w.tail / 2 + 1 ? (R(d) % 2 ? w.wrap : w.lo) : w.wood)); way(5, n - 4, w.hi, up); way(n - 4, n, w.stone, up); p(n + .5, w.glint); p(n, w.glint, up);
        for (const e of [1, 2, 3]) p(3, w.lo, e * up); way(3, 8, w.wood, 3 * up); p(8.5, w.hi, 3 * up); break; } way(-w.tail / 2, n, (d) => (w.rings && (d > n - 1.2 || d < -w.tail / 2 + 1.2) ? w.rings[0] : R(d) % 4 === 0 ? w.hi : d < 0 ? w.lo : w.wood)); if (w.leaf) { p(n, w.leaf[0], 1); p(n - 1, w.leaf[1], -1); p(n + 1, w.leaf[0]); } break;
      case 'spear': if (w.tip === 'bisento') { // Murakumogiri: a striped pole with a ball on its end, a brass bolster with its straps, and a straight blade
        const h = R(w.head / 2), t0 = -w.tail / 2;
        for (let d = t0; d <= n; d += .5) { const band = Math.floor((d - t0) / 1.5) % 2; p(d, band ? w.stripe : w.wood); p(d, band ? w.stripeLo : w.lo, -up); }
        for (const [d, o] of [[t0 - 1, 0], [t0 - 2, 0], [t0 - 1.5, 1], [t0 - 1.5, -1]]) p(d, w.collar, o); p(t0 - 2, w.hi, up);
        for (let d = 0; d <= h; d += .5) { const u = d / h, half = u < .75 ? .55 : .55 * (1 - u) / .25; // straight, coming to a point on the line of the pole
          p(n + 1.5 + d, '#1a1420', -(half + 1)); p(n + 1.5 + d, '#1a1420', half + 1);
          for (let o = -half; o <= half; o += .5) p(n + 1.5 + d, o * up > .2 ? w.spine : o * up < -.2 ? '#ffffff' : w.blade, o); }
        for (const d of [n, n + .5, n + 1]) for (const o of [-2, -1, 0, 1, 2]) p(d, o === up ? w.hi : w.collar, o * (d > n + .5 ? .5 : 1)); // the bolster
        p(n + 2.5, w.collar); p(n + 3.5, w.collar); p(n + 1.5, w.hi, up);
        break; } else { const h = R(w.head / 2); if (w.joust) { // Gan Fall's: a knight's lance, a long cone behind a round guard
        way(-w.tail / 2, 2, w.wood); p(-w.tail / 2, w.collar); for (let e = -3.5; e <= 3.5; e += .5) { p(2.5, w.collar, e); if (Math.abs(e) < 2.6) p(3.5, w.collar, e); }
        for (let d = 4.5; d <= n + h + 1; d += .5) { const k = 2.2 * (1 - (d - 4.5) / (n + h - 3)); for (let e = -k; e <= k; e += .5) p(d, R(d / 3) % 2 && d < n + h - 3 ? (e * up > 0 ? w.hi : w.spine) : e * up > 0 ? w.blade : w.spine, e); } p(n + h + 1.5, '#ffffff'); break; } if (w.war) { // Krieg's: a great lance with a thick iron charge behind the point
        way(-w.tail / 2, n, (d) => (d < 0 ? w.lo : w.wood)); p(n, w.collar); p(n, w.collar, 1); p(n, w.collar, -1);
        for (let d = n + 1; d <= n + 5; d += .5) for (let e = -2.5; e <= 2.5; e += .5) p(d, d > n + 3 && d < n + 4 ? w.collar : e * up > 1 ? w.blade : w.spine, e);
        for (let d = n + 5.5; d <= n + h + 3; d += .5) { const k = 1.5 * (1 - (d - n - 5.5) / (h - 2)); for (let e = -k; e <= k; e += .5) p(d, e * up > 0 ? w.blade : w.spine, e); } p(n + h + 3.5, '#ffffff'); break; } if (w.dial) { // the Burn Blade: a plain stick, a shell of a Breath Dial on the end, and the flame it throws for a blade
        way(-w.tail / 2, n - 1, (d) => (d < 0 ? w.lo : w.wood)); p(n - 2, w.collar); p(n - 2, w.collar, 1); p(n - 2, w.collar, -1);
        for (let a = 0; a <= 3; a += .5) for (let e = -a; e <= a; e += .5) { const d = n - 1 + a; p(d, Math.abs(e) > 1.8 || a > 2.5 ? w.lo : (R(a + Math.abs(e)) % 2 ? w.collar : w.hi), e); }
        for (let d = n + 2.5; d <= n + h + 6; d += .5) { const t = (d - n - 2.5) / (h + 3.5), k = 2.6 * (1 - t) * (t < .2 ? .6 + t * 2 : 1), o = Math.sin(t * 9) * 1.4 * t; for (let e = -k; e <= k; e += .5) p(d, Math.abs(e) < k * .35 ? '#fff4c8' : Math.abs(e) < k * .7 ? w.blade : w.spine, e + o); } break; } if (w.tribal) { // Kalgara's: a plain warrior's spear, a broad leaf head lashed on with cord, feathers hanging under it
        way(-w.tail / 2, n, (d) => (d < 0 ? w.lo : w.wood)); for (let d = n - 2.5; d <= n + .5; d += .5) { p(d, R(d * 2) % 2 ? w.collar : w.lo); p(d, w.collar, .7); p(d, w.lo, -.7); }
        for (let d = n + 1; d <= n + h + 3; d += .5) { const t = (d - n - 1) / (h + 2), k = t < .3 ? .8 + t * 4.6 : 2.2 * (1 - (t - .3) / .7); for (let e = -k; e <= k; e += .5) p(d, e * up > 0 ? w.blade : w.spine, e); } way(n + 1, n + h + 2, w.spine); way(n + h + 2, n + h + 3, '#ffffff');
        for (const [s, l, c] of [[1, 6, w.tassel], [-1, 5, w.hi]]) for (let k = 0; k <= l; k += .5) { const x = n - 2 - k * .8, e = s * (1.2 + k * .7); p(x, c, e); if (k > 1 && k < l - .5) p(x, c, e + s * .8); } break; } if (w.royal) { // King Neptune's: huge and gold, side prongs that sweep out and up, a red stone in the crown
        for (const e of [0, .8]) way(-w.tail / 2, n, (d) => (d < 0 ? w.lo : R(d) % 7 === 3 ? w.collar : w.wood), e * up);
        for (let e = -5.5; e <= 5.5; e += .5) { p(n + .5, w.spine, e); p(n + 1.5, w.blade, e); p(n + 2.5, w.collar, e * .5); } way(n + 3, n + h + 4, w.blade); way(n + 3, n + h + 3, w.hi, up); way(n + 3, n + h + 1, w.spine, -up);
        for (const s of [-1, 1]) { for (let d = 0; d <= h; d += .5) { const e = s * (5 + 2 * Math.pow(d / h, 3)); p(n + 1 + d, w.blade, e); p(n + 1 + d, w.spine, e - s * .7); } p(n + h + 1.5, '#ffffff', s * 7); }
        p(n + 2, '#d0243c'); p(n + 2, '#d0243c', up); p(n + h + 3.5, '#ffffff'); break; } if (w.big) { // Mogura: a great trident, a crossbar with a long point and two barbed prongs
        way(-w.tail / 2, n, (d) => (d < 0 ? w.lo : w.wood)); p(n, w.collar); for (let e = -4; e <= 4; e += .5) { p(n + 1, w.spine, e); p(n + 1.5, w.blade, e); } way(n + 2, n + h + 2, (d) => (d > n + h + 1.4 ? '#ffffff' : w.blade)); way(n + 2, n + h, w.spine, up); for (const s of [-4, 4]) { way(n + 2, n + h, w.blade, s); p(n + h - 1.5, w.spine, s + Math.sign(s)); p(n + h + .5, '#ffffff', s); } break; } 
        // a naginata with a sword's blade on each end: dark line round the haft and round both curved blades, a guard under each
        if (w.twin) { const INK = '#14141c', t = R(w.tail / 2) + 1;
          for (let d = -t; d <= n - .5; d += .5) { p(d, INK, 1); p(d, INK, -1); p(d, R(d) % 3 === 0 ? w.lo : w.wood); }
          for (const [s, from] of [[1, n - 1], [-1, t]]) { const at = (d, o, c) => p(s * (from + d), c, s * (o - .8 * Math.sin(Math.PI * Math.min(1, d / (h + 1)))) * up);
            for (let d = .5; d <= h + 1; d += .5) { at(d, 2, INK); at(d, -1, INK); } at(h + 2, 0, INK);
            for (let d = .5; d <= h + 1; d += .5) { at(d, 0, d > h ? '#ffffff' : w.blade); if (d < h) at(d, 1, w.spine); }
            for (const o of [-1.5, -.5, .5, 1.5]) p(s * from, w.collar, o); }
          break; } way(-w.tail / 2, n, (d) => (d < 0 ? w.lo : w.wood)); if (w.collar) p(n, w.collar); if (w.tassel) { p(n - 1, w.tassel, 1); p(n - 1, w.tassel, -1); } way(n + 1, n + h, (d) => (d > n + h - .6 ? '#ffffff' : w.blade)); if (w.tip === 'fork') { for (const e of [-1.5, 1.5]) way(n + 1, n + h, w.spine, e); p(n + 1, w.spine, 1); p(n + 1, w.spine, -1); } else if (w.tip === 'glaive') way(n + 1, n + h - 1, w.spine, up); else p(n + 1, w.spine, up); break; }
      case 'pistol': p(.4, w.wood, turn); p(0, w.wood); way(1, n, (d) => (d > n - .6 && w.ring ? w.brass : w.barrel)); if (n > 3) p(2, w.hi); p(1, w.brass, 0); break;
      case 'rifle': if (w.bazooka) { // Wyper's: a fat grey tube, a flared exhaust behind, an engraved plate on its side, a grip below
          for (let e = -1.5; e <= 1.5; e += .5) way(-4, n, e < -.5 ? w.lo : e > 1 ? w.hi : w.barrel, e * up);
          for (let e = -3; e <= 3; e += .5) way(-6.5, -4, e < -1.5 ? w.lo : e > 1.5 ? w.hi : w.barrel, e * up);
          for (let e = -2; e <= 2; e += .5) { way(n, n + 1.5, e > 1 ? w.hi : w.lo, e * up); way(n * .35, n * .6, Math.abs(e) > 1.5 ? w.lo : w.brass, e * up); }
          p(0, w.wood, -up * 2.5); p(0, w.wood, -up * 3.5); p(n * .5, w.lo); break; } if (w.flare) { way(3, n, w.barrel, -up); for (let k = 0; k <= 2.5; k += .5) for (let e = -(.8 + k * .5); e <= .8 + k * .5; e += .5) way(n + k, n + k + .5, k > 1.5 ? w.brass : w.barrel, e * up); } way(-2, 2, (d) => (d < -1 ? w.lo : w.wood)); way(2.5, n + 1, (d) => (w.brass && R(d) === 3 ? w.brass : w.barrel)); if (w.scope) { p(1, '#2c2c36', up); p(2, '#8adcec', up); } break;
      case 'whip': { // Kalifa's: a short grip, then a long thorned lash that hangs and curls
        way(-3, 1.5, (d) => (d < -2 ? w.cap : R(d) % 2 ? w.wrap : w.hilt)); p(2, w.cap);
        const dot = (t) => { const d = 2 + n * t, o = Math.sin(t * 8) * 3.2 * t; return [i + ca * d - sa * o, j + sa * d + ca * o + 9 * t * t]; };
        for (let t = 0; t <= 1; t += .012) { const [x, y] = dot(t); put(F(x), F(y) + 1, w.lo); put(F(x), F(y), t > .9 ? w.hi : t < .6 ? w.hi2 : w.cord); }
        for (let k = 1; k <= 6; k++) { const [x, y] = dot(k / 7); put(F(x), F(y) + (k % 2 ? -1 : 1), w.thorn); }
        break; }
      case 'sling': if (w.big) { // Kuro Kabuto: a long black staff that opens into a great fork
        way(-5, 5, (d) => (d < -4 ? w.hi : d >= -1 && d <= 1 ? w.lo : w.wood)); way(-4, 5, w.lo, -up);
        for (let k = 0; k <= 4; k += .5) for (const s of [-1, 1]) { p(5 + k * .8, w.wood, s * k); p(4.5 + k * .8, w.hi, s * k); }
        for (let d = 8; d <= 11; d += .5) for (const s of [-1, 1]) p(d, d > 10.4 ? w.gem : w.wood, s * 4);
        for (let e = -4; e <= 4; e += .5) p(10 - (4 - Math.abs(e)) * .7, w.band, e); p(5, w.gem, 0); break; }
      p(0, w.wood); p(1, w.wood); p(2, w.hi, 1); p(2, w.wood, -1); p(3, w.hi, 1); p(3, w.wood, -1); p(3, w.gem || w.band, 0); break;
    } }
  // everything else that moves (sparks, waves, smoke, the forms that still have finer pixels): the whole picture goes through a paper of half the size. What already stands on big pixels comes out exactly as it was
  // Kizaru keeps the fine points of his own sheet: whoever draws a picture like that says so with sharp(), and where it stands the finished frame is put back over the big pixels, with whatever is in front of it
  let half = null, keep = null; const FINE = [];
  function sharp(g, c, u, v, w, h, x, y) { if (FINE.length < 40) FINE.push([g.getTransform(), c, u, v, w, h, x, y]); }
  function whole(ctx, cv, w, h) { const n = FINE.length; if (n) { if (!keep) { keep = document.createElement('canvas'); keep.width = w; keep.height = h; } const k = keep.getContext('2d'); k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, w, h); k.imageSmoothingEnabled = false; for (const [m, ...a] of FINE) { k.setTransform(m); k.drawImage(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[3], a[4]); } k.setTransform(1, 0, 0, 1, 0, 0); k.globalCompositeOperation = 'source-in'; k.drawImage(cv, 0, 0); FINE.length = 0; }
    if (!half) { half = document.createElement('canvas'); half.width = w >> 1; half.height = h >> 1; } const g = half.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'low'; g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0, w, h, 0, 0, w >> 1, h >> 1); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.imageSmoothingEnabled = false; ctx.drawImage(half, 0, 0, w >> 1, h >> 1, 0, 0, w, h); if (n) ctx.drawImage(keep, 0, 0); ctx.restore(); }
  // a hat alone, for a head that is painted elsewhere (leopard.js): hx, hy = the corner of a head 8 cells wide, every cell of the hat goes to out(i, j, colour)
  const alone = new Array(CW * CH); function hatOnly(q, hx, hy, side, back, t, out) { const was = page; page = alone; alone.fill(null); (HATS[q.cut] || (() => {}))({ q, e: ramp(q.c), hx, hy, side, back, t }); page = was; for (let n = 0; n < alone.length; n++) if (alone[n]) out(n % CW - OX, F(n / CW) - OY, alone[n]); }
  return { get last() { return LAST; }, hatOnly, HATS, brush: { box, put, stamp, T: (s) => s.trim().split(/\s+/) }, skinOf, paint, whole, sharp, stamp, ramp, flesh, FRONT, SIDE, BACK };
})();
