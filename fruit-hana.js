// Mare dei Sogni: the Hana Hana no Mi. Everything of this fruit goes in this file (and in files whose names begin with fruit-hana-), through FRUITKIT.add: see docs/fruits/hana.md
// Built so far: the first hit of M1. Every other part waits for Nick to see the one before it. The arms are Nick's own pictures (fruit-hana-art.js)
'use strict';
(() => {
  const K = window.FRUITKIT;

  // ================= rules =================
  // M1, first hit: an arm blooms out of the ground under whoever stands in front of you and strikes upwards
  const M1 = [{ wu: .16, act: .08, rec: .26, m: .9, stam: 8, stag: 8, knock: 3, range: 58, arc: 80, lunge: 0 }];
  const casts = { hana1: [[0, {}], [.6, { r: [2, 0], l: [6, 1], lean: -1, crouch: 1, wide: 2 }], [1, { r: [5, -2], l: [7, -1], lean: -1, crouch: 1, wide: 2 }], [1.5, { r: [6, -3], l: [7, -2], wide: 2 }], [2.3, { r: [6, -3], l: [7, -2], wide: 2 }], [3, {}]] };
  const clipOn = (p) => p.state === 'attack' && p.move && p.move.clip === 'cast:hana1';
  // where the arm comes out: under the nearest enemy the blow can reach, otherwise a little way ahead
  function spot(p, W) {
    let best = null, bd = 1e9; const c = Math.cos(p.face), s = Math.sin(p.face);
    for (const t of W.targets()) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (d < M1[0].range + t.r && ((t.x - p.x) * c + (t.y - p.y) * s) > d * .65 && d < bd) { bd = d; best = t; } }
    return best ? [best.x - (c < 0 ? -1 : 1) * 15, best.y + 3] : [p.x + c * 38, p.y + s * 38];
  }

  // ================= pictures =================
  // the sheet, in the skin of the pirate: the three tones of the picture and its edge take the pirate's colour
  let sheet = null; const skins = new Map();
  const TONES = { '248,200,144': 0, '208,120,56': -.24, '128,56,32': -.45, '88,40,24': -.62 };
  function arms(skin) {
    const A = window.HANAART.arm; if (!sheet) { sheet = new Image(); sheet.src = A.src; } if (!sheet.complete || !sheet.width) return null;
    let c = skins.get(skin); if (c) return c; c = document.createElement('canvas'); c.width = sheet.width; c.height = sheet.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(sheet, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data, ink = Object.fromEntries(Object.entries(TONES).map(([k, a]) => [k, parseInt(window.PX.shade(skin, a).slice(1), 16)]));
    for (let i = 0; i < d.length; i += 4) { const v = ink[d[i] + ',' + d[i + 1] + ',' + d[i + 2]]; if (d[i + 3] && v !== undefined) { d[i] = v >> 16; d[i + 1] = v >> 8 & 255; d[i + 2] = v & 255; } }
    g.putImageData(im, 0, 0); skins.set(skin, c); return c;
  }
  // which of the seven pictures: it blooms during the wind-up, is whole when the blow lands, and goes back during the recovery
  function frameOf(m, t) { if (t < m.wu) return Math.min(2, Math.floor(t / m.wu * 3)); if (t < m.wu + m.act) return 3; const k = (t - m.wu - m.act) / m.rec; return k < .3 ? 4 : k < .65 ? 5 : k < 1 ? 6 : -1; }
  function draw(g, p, at, W) {
    const n = frameOf(p.move, p.t), img = arms(p.hanaSkin || '#e9b98f'), A = window.HANAART.arm; if (n < 0 || !img) return;
    const even = (v) => Math.round(v / 2) * 2, x = even(at[0]), y = even(at[1]), rise = p.t > p.move.wu - .05 && p.t < p.move.wu + .08 ? 4 : 0;
    g.save(); g.imageSmoothingEnabled = false; g.translate(x, y); if (Math.cos(p.face) < 0) g.scale(-1, 1); g.drawImage(img, n * A.w, 0, A.w, A.h, -A.w, -A.h * 2 - rise, A.w * 2, A.h * 2); g.restore();
  }
  function sounds(p, mine, W) {
    const near = mine || Math.hypot(p.x - W.player.x, p.y - W.player.y) < 300, at = p.t < p.move.wu ? 1 : 2, was = p.hanaT || 0; if (p.t < (p.hanaLast ?? 9)) p.hanaT = 0; p.hanaLast = p.t;
    if (near && at > (p.hanaT || 0)) { if (at === 1) { W.tone(520, .09, 'triangle', .05, 300); W.tone(780, .1, 'triangle', .035, 300, .05); W.noise(.12, .05, 3200); } else { W.noise(.07, .09, 900); W.tone(150, .09, 'square', .05, -60); } p.hanaT = at; }
    return was;
  }

  K.add({
    id: 'hana',
    fruit: {
      name: 'Hana Hana no Mi', type: 'Paramecia', rarity: 'epic', color: '#e83090', dark: '#80104c', role: 'Control', off: true,
      passive: 'Still being built.', desc: 'Parts of your body bloom wherever you can see.',
      moves: [K.move('Seis Fleur: Clutch', 'Still being built.', 'hana1', 0, [.16, .08, .26], 0, 0, 1, { short: 'Clutch', icon: 'fruit_hana' })],
    },
    icons: { fruit_hana: window.PX && window.PX.ICONS.fruit },
    casts,
    style: 'Hana Hana',
    attack: (kind, p, W) => (kind === 'light' ? { cast: 'hana1', mv: { ...M1[0] } } : null),
    use: (i, a, W) => { W.floater(W.player.x, W.player.y - 54, 'Clutch is not built yet', '#aaa'); return true; },
    tick: (p, dt, W) => { if (clipOn(p) && p.t < p.move.wu) p.hanaAt = spot(p, W); },
    pack: (p) => (clipOn(p) && p.hanaAt ? [Math.round(p.hanaAt[0]), Math.round(p.hanaAt[1])] : 0),
    // every pirate's body passes here: only their skin colour is read
    body: (g, p, s) => { const key = s.race + ':' + (s.look && s.look.skin); if (p.hanaKey !== key) { p.hanaKey = key; p.hanaSkin = window.PX.parts({ ...s, form: null, gear: null }, { dir: 1, pose: 'idle', t: 0 }, 1).look.skin; } return false; },
    things: (add, g, now, W) => {
      for (const p of [W.player, ...W.mates.values()]) {
        if (p.away || p.fruit !== 'hana' || !clipOn(p)) continue;
        const mine = p === W.player, at = mine ? p.hanaAt : Array.isArray(p.fk) && p.fk.length === 2 ? p.fk : null; if (!at) continue;
        sounds(p, mine, W); add(at[1] + 1, () => draw(g, p, at, W));
      }
    },
  });
})();
