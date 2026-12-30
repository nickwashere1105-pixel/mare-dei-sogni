// Mare dei Sogni — the accessories of the sea: earrings, neck cloths, sashes and belts, what is tied to an arm or a wrist. Items, looks, icons and painters in one place.
// They are accessories like the others (wear.js: two places), but they have places of their own on the body: lobe, neck (collar), waist, wrist, armband, hook. wear.js keeps them in O.extra; gloves and necklaces use the places that were there already.
// Painted three times, like everything: on the big pixels of chunk.js (what you see in the game), on the fine pixels of sprite.js (wear-art.js), and as a small charm at the belt of the bodies that change their shape (hang() in wear-art.js, dragon.js).
'use strict';
(() => {
  const W = typeof window !== 'undefined' ? window : globalThis, { shade } = WEAR, R = Math.round, F = Math.floor, C = Math.cos, S = Math.sin;
  const GOLD = '#f2c23c', GOLD2 = '#a8741c', GLINT = '#fff6c0';

  // ================= the pieces =================
  // [id, name, rarity, what it says, look, icon rows, icon colours]
  const EAR = ['.........', '..a...a..', '.a.a.a.a.', '.a.a.a.a.', '..a...a..', '.........', '.........', '.........', '.........'];
  const BEADS = ['.a.....a.', '.b.....b.', '.a.....a.', '..b...b..', '..a...a..', '...b.b...', '....a....', '.........', '.........'];
  const SASH = ['.........', '.........', 'aaaaaaaaa', 'aaabbbaaa', 'bbbaaabbb', '..a.a....', '..a..a...', '..b..b...', '.........'];
  const PIECES = [
    ['zoroearrings', 'Three Gold Earrings', 'rare', 'Three gold drops, all in the left ear. They ring against each other just before he draws.', { at: 'lobe', kind: 'three', c: GOLD }, ['.........', '..a.a.a..', '..b.b.b..', '..a.a.a..', '..a.a.a..', '..a.a.a..', '...b.b...', '.........', '.........'], { a: GOLD, b: GOLD2 }],
    ['lawhoops', 'Surgeon’s Gold Hoops', 'uncommon', 'Two small gold hoops in each ear, worn by a doctor who calls himself a surgeon of death.', { at: 'lobe', kind: 'hoop', c: '#ffd85a' }, EAR, { a: '#ffd85a' }],
    ['snakeearrings', 'Snake Earrings', 'epic', 'Golden snakes coiled under the ears, as the Pirate Empress of Amazon Lily wears them.', { at: 'lobe', kind: 'snake', c: '#e8b030', eye: '#38d878' }, ['.........', '..a...a..', '.b...b...', '.a...a...', '..a...a..', '...a...a.', '..a...a..', '.........', '.........'], { a: '#e8b030', b: '#38d878' }],
    ['acebeads', 'Red Bead Necklace', 'rare', 'A string of big red beads, worn on a bare chest by a man who never buttoned anything.', { at: 'neck', kind: 'beads', c: '#e0302a', d: '#8c1420', deep: 0 }, BEADS, { a: '#e0302a', b: '#8c1420' }],
    ['urougebeads', 'Monk’s Prayer Beads', 'rare', 'Wooden beads each as big as a fist, as the Mad Monk wears them.', { at: 'neck', kind: 'beads', c: '#9a6432', d: '#4e2c16', deep: 1 }, BEADS, { a: '#9a6432', b: '#4e2c16' }],
    ['sabocravat', 'Noble’s Cravat', 'uncommon', 'A white ruffled cravat from a high-born childhood that its owner walked out of.', { at: 'neck', kind: 'cravat', c: '#fbfbff', d: '#b9c2da', pin: '#3a78d0' }, ['.........', '.aaaaaaa.', '..aacaa..', '..baaab..', '...aaa...', '...bab...', '....a....', '.........', '.........'], { a: '#fbfbff', b: '#b9c2da', c: '#3a78d0' }],
    ['haramaki', 'Green Haramaki', 'uncommon', 'A thick green band around the belly. It keeps the middle warm and three scabbards in place.', { at: 'waist', kind: 'wrap', c: '#4e8a46', d: '#2c5a30' }, ['.........', '.........', 'aaaaaaaaa', 'bbbbbbbbb', 'aaaaaaaaa', 'bbbbbbbbb', 'aaaaaaaaa', '.........', '.........'], { a: '#4e8a46', b: '#2c5a30' }],
    ['luffysash', 'Yellow Sash', 'uncommon', 'A long yellow sash knotted at the hip, with two ends that never stay still.', { at: 'waist', kind: 'sash', c: '#f4c62c', d: '#b8841a' }, SASH, { a: '#f4c62c', b: '#b8841a' }],
    ['shankssash', 'Red Sash', 'rare', 'A dark red sash worn by a red-haired captain who keeps his promises.', { at: 'waist', kind: 'sash', c: '#b8242c', d: '#701420' }, SASH, { a: '#b8242c', b: '#701420' }],
    ['marcosash', 'Blue Sash', 'rare', 'The wide blue sash of the First Division’s commander.', { at: 'waist', kind: 'sash', c: '#3a74c8', d: '#1e4488', wide: 1 }, SASH, { a: '#3a74c8', b: '#1e4488' }],
    ['acebelt', 'Buckle Belt', 'rare', 'An orange belt with a great round buckle and a letter on it.', { at: 'waist', kind: 'belt', c: '#e8782c', d: '#9c4414', buckle: '#e4e8f0', mark: '#c0282c' }, ['.........', '.........', '...ccc...', 'aacccccaa', 'aaccdccaa', 'bbcccccbb', '...ccc...', '.........', '.........'], { a: '#e8782c', b: '#9c4414', c: '#e4e8f0', d: '#c0282c' }],
    ['kaidorope', 'Shimenawa Rope', 'epic', 'A sacred straw rope as thick as an arm, tied in a great bow at the back.', { at: 'waist', kind: 'rope', c: '#e2cc8a', d: '#8a7038' }, ['.........', 'aa.....aa', 'a.a...a.a', 'aa.aaa.aa', 'ababababa', 'babababab', '..a...a..', '..b...b..', '.........'], { a: '#e2cc8a', b: '#8a7038' }],
    ['sabogloves', 'Revolutionary Gloves', 'uncommon', 'Long dark gloves made for gripping a pipe, or a skull.', { at: 'gloves', c: '#4a2c28', lo: '#2a1618', cuff: '#1c1418' }, null, ['glove', { c: '#4a2c28', d: '#2a1618', l: '#1c1418' }]],
    ['buggygloves', 'Clown’s White Gloves', 'common', 'Spotless white gloves. They have been places without the rest of the arm.', { at: 'gloves', c: '#f8f8fc', lo: '#b4bcd4', cuff: '#e0486a' }, null, ['glove', { c: '#f8f8fc', d: '#b4bcd4', l: '#e0486a' }]],
    ['crochook', 'Golden Hook', 'epic', 'A great golden hook strapped over the left hand, as a former Warlord of the Sea wears it.', { at: 'hook', side: 'o', c: GOLD, d: GOLD2 }, ['.........', '...aaaa..', '..a....a.', '.......a.', '......a..', '....aa...', '....cc...', '...bbbb..', '.........'], { a: GOLD, b: '#3a2a3a', c: GOLD2 }],
    ['zorocloth', 'Black Arm Cloth', 'uncommon', 'A black cloth tied round the left arm. When it goes on the head, somebody is in trouble.', { at: 'armband', side: 'o', c: '#241e2c', d: '#4a4258' }, ['.........', '.........', '.aaaaaa..', '.abbbbaa.', '.aaaaaa.a', '.......a.', '........a', '.........', '.........'], { a: '#241e2c', b: '#4a4258' }],
    ['logpose', 'Wrist Log Pose', 'uncommon', 'A glass bead with a needle in it, strapped to the wrist. On the Grand Line it is the only compass that works.', { at: 'wrist', side: 'o', kind: 'pose', c: '#aee8f8', d: '#7a4a2a', needle: '#e0302a' }, ['.........', '...aaa...', '..awaaa..', '..aacaa..', '..aaaca..', '...aaa...', 'bbbbbbbbb', 'bbbbbbbbb', '.........'], { a: '#aee8f8', w: '#ffffff', c: '#e0302a', b: '#7a4a2a' }],
    ['namibangle', 'Navigator’s Bangle', 'common', 'A broad gold bangle. It was bought with money somebody else thought was theirs.', { at: 'wrist', side: 'o', kind: 'bangle', c: '#ffd24a', d: '#c08a20' }, ['.........', '...aaa...', '..a...a..', '.a.....a.', '.a.....a.', '.b.....b.', '..b...b..', '...bbb...', '.........'], { a: '#ffd24a', b: '#c08a20' }],
  ];
  // the little picture of a piece that hangs from the belt of a body that has changed
  const CHARM = { three: ['a.a.a', 'a.a.a', 'b.b.b'], hoop: ['.aa.', 'a..a', 'a..a', '.aa.'], snake: ['aa.', '.ba', 'a..', '.aa'], beads: ['a...a', 'b...b', '.a.a.', '..b..'], cravat: ['aaaa', '.aa.', '.bb.', '.a..'], wrap: ['aaaaa', 'bbbbb', 'aaaaa'], sash: ['aaaa', 'bbaa', '.a.a', '.b.b'], belt: ['.cc.', 'acda', '.cc.'], rope: ['a...a', '.aaa.', 'babab', '.a.a.'], hook: ['.aa.', '...a', '..a.', '.bb.'], armband: ['aaaa', 'abba', '...a'], pose: ['.aa.', 'awca', '.aa.', 'bbbb'], bangle: ['.aa.', 'a..a', 'b..b', '.bb.'] };

  for (const [id, name, rarity, desc, look, rows, ink] of PIECES) {
    const kind = look.kind || look.at, extra = look.at === 'gloves' ? {} : { pic: CHARM[kind], ink: { a: look.c, b: look.d || GOLD2, c: look.buckle || look.needle || look.pin || look.c, d: look.mark || look.d, w: '#ffffff' }, ...(look.at === 'neck' ? { at: 'collar', cord: look.d } : {}) };
    WEAR.LOOKS[id] = { id, slot: 'acc', ...look, ...extra };
    if (rows && W.PX) PX.ICONS['acc_' + id] = rows;
    ITEMS.add([{ id, name, cat: 'accessory', rarity, desc, passive: 'Worn for the look.', weight: 0.2, wardrobe: true, icon: rows ? ['acc_' + id, ink] : ink }]);
  }

  // ================= the big pixels (chunk.js) =================
  // k: put, box, cx, ty, torN, hipJ, rowOf, side, back, front, near ('o' or 'w', from the side), O, t
  const onLeft = (k, sd) => (k.front ? sd === 'o' : sd === 'w');
  function chunkBody(k) {
    const { put, box, cx, ty, torN, hipJ, rowOf, side, back, O, t } = k;
    for (const { q } of O.extra) {
      if (q.at === 'waist') {
        const [i, w] = rowOf(torN - 1), y = ty + torN - 1, left = k.front || k.near === 'o', sway = F(t / 300) % 2;
        const row = (j, c, c2) => { box(i, j, w, 1, c); put(i + w - 1, j, c2 || c); };
        if (q.kind === 'wrap') for (let n = 0; n < 3; n++) row(y - n, n % 2 ? q.d : q.c, q.d);
        if (q.kind === 'sash' && !(back && O.body && O.body.cut === 'cape')) { row(y, q.c, q.d); if (q.wide) row(y - 1, q.c, q.d); const x = back ? (left ? i + w - 1 : i + 1) : side ? i : left ? i : i + w - 1; put(x, hipJ, q.c); put(x, hipJ + 1, q.c); put(x + (left ? -1 : 1) * sway, hipJ + 2, q.d); put(x + (left ? -1 : 1), hipJ, q.d); }
        if (q.kind === 'belt') { row(y, q.c, q.d); if (!back) { const x = side ? i + w - 2 : cx - 1; box(x, y - 1, 2, 2, q.buckle); put(x + 1, y, q.mark); } }
        if (q.kind === 'rope') { for (let x = 0; x < w; x++) { put(i + x, y, x % 2 ? q.d : q.c); put(i + x, y - 1, x % 2 ? q.c : q.d); }
          if (back) { box(cx - 4, y - 3, 3, 2, q.c); box(cx + 1, y - 3, 3, 2, q.c); put(cx - 3, y - 2, q.d); put(cx + 2, y - 2, q.d); box(cx - 1, y - 2, 2, 3, q.d); box(cx - 3, y + 1, 1, 3, q.c); box(cx + 2, y + 1, 1, 3, q.c); }
          else if (side) { box(i - 2, y - 3, 2, 2, q.c); box(i - 2, y, 2, 1, q.c); put(i - 1, y + 1, q.d); } else { box(i - 2, y - 2, 2, 1, q.c); put(i - 2, y - 1, q.d); box(i + w, y - 2, 2, 1, q.c); put(i + w + 1, y - 1, q.d); } }
      }
      if (q.kind === 'cravat') { if (back) box(cx - 2, ty - 1, 4, 1, q.c); else if (side) { box(cx + 1, ty, 2, 1, q.c); put(cx + 2, ty + 1, q.c); put(cx + 1, ty + 1, q.d); put(cx + 2, ty + 2, q.d); } else { box(cx - 2, ty, 4, 1, q.c); box(cx - 1, ty + 1, 2, 2, q.c); put(cx - 1, ty + 2, q.d); put(cx, ty + 3, q.d); put(cx - 1, ty, q.pin); } }
      if (q.kind === 'beads') {
        const bead = (x, y, n) => { put(x, y, n % 2 ? q.d : q.c); if (q.deep) put(x, y + 1, n % 2 ? q.c : q.d); };
        if (back) for (let x = -3; x < 3; x++) bead(cx + x, ty - 1, x & 1);
        else if (side) [[-1, -1], [0, 0], [1, 1], [2, 2], [3, 2]].forEach(([x, y], n) => bead(cx + x, ty + y, n));
        else [[-3, 0], [-3, 1], [-2, 2], [-1, 3], [0, 3], [1, 2], [2, 1], [2, 0]].forEach(([x, y], n) => bead(cx + x, ty + y, n));
      }
    }
  }
  // the head is 8 cells wide, hx and hy its corner
  function chunkHead(k) {
    const { put, hx, hy, side, back, O } = k;
    for (const { q } of O.extra) {
      if (q.at !== 'lobe') continue;
      // one ear from the side (three drops hang in the left one only), both from the front and from behind
      const ears = side ? (q.kind === 'three' && k.near !== 'o' ? [] : [[hx + 3, -1]]) : q.kind === 'three' ? [[hx - 1, -1]] : [[hx - 1, -1], [hx + 8, 1]];
      for (const [x, g] of ears) {
        const y = hy + 5;
        if (q.kind === 'three') { put(x, y + 1, q.c); put(x, y + 2, GOLD2); put(x, y + 3, q.c); }
        if (q.kind === 'hoop') { put(x, y + 1, q.c); put(x + g, y + 2, q.c); put(x, y + 3, q.c); }
        if (q.kind === 'snake') { put(x, y, q.eye); put(x + g, y + 1, q.c); put(x, y + 2, q.c); put(x + g, y + 3, q.c); }
      }
    }
  }
  // an arm: from the shoulder sh by the elbow e (null: straight) to the hand hd, w cells thick. right = the arm of the weapon
  function chunkArm(k) {
    const { put, sh, e, hd, w, right, far, O, t } = k, me = right ? 'w' : 'o';
    const along = (v) => { const [a, b, u] = !e ? [sh, hd, v] : v < .5 ? [sh, e, v * 2] : [e, hd, v * 2 - 1]; return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
    const flat = Math.abs(hd[0] - sh[0]) > Math.abs(hd[1] - sh[1]), dim = (c) => (far ? shade(c, -.25) : c);
    const ring = (v, c, c2 = c) => { const [x, y] = along(v), i = flat ? F(x) : R(x - w / 2), j = flat ? R(y - w / 2) : F(y); for (let n = 0; n < w; n++) put(flat ? i : i + n, flat ? j + n : j, dim(n === w - 1 && w > 1 ? c2 : c)); return [i, j]; };
    for (const { q, side: sd } of O.extra) {
      if (sd !== me && !q.both) continue;
      if (q.kind === 'stripedcuffs') { ring(.8, q.c); ring(.87, q.d); ring(.94, q.c); continue; }
      if (q.kind === 'gauntlet') { ring(.28, '#b41c2c', '#6e0f1c'); for (let v = .62; v < .97; v += .07) ring(v, q.c, q.d); const [i, j] = ring(.64, '#f4c430'), x = F(hd[0] - w / 2 + .5), y = F(hd[1]); for (let n = 0; n < w; n++) put(x + n, y, dim(n ? q.d : q.c)); continue; }
      if (q.kind === 'cuffs') { ring(.68, q.d); ring(.78, q.c); ring(.88, q.d); continue; }
      if (q.kind === 'spikes') { ring(.7, q.c); const [i, j] = ring(.84, q.c, q.d), x = i + (right ? w : -1); put(x, j, dim(q.tip || '#c8ccd8')); put(x, j - 2, dim(q.tip || '#c8ccd8')); put(x, j - 1, dim(q.c)); continue; }
      if (q.at === 'armband') { ring(.3, q.c); const [i, j] = ring(.42, q.d, q.c); put(i + (right ? w : -1), j + (F(t / 260) % 2), dim(q.c)); }
      if (q.at === 'wrist') { if (q.kind === 'pose') { ring(.68, q.d); const [i, j] = ring(.82, q.d), x = i + (right ? w : -1); put(x, j, dim(q.needle)); put(x, j - 1, dim(q.c)); } else { ring(.72, q.c, q.d); ring(.86, q.d); } }
      if (q.at === 'hook') { ring(.8, '#3a2a3a'); ring(.92, q.d); const x = R(hd[0] - .5), y = F(hd[1]), o = right ? 1 : -1; for (const [dx, dy, c] of [[0, 0, q.c], [0, 1, q.c], [0, 2, q.c], [o, 3, q.c], [o * 2, 3, q.d], [o * 3, 2, q.c], [o * 3, 1, GLINT]]) put(x + dx, y + dy, dim(c)); }
    }
  }

  // ================= the fine pixels (wear-art.js) =================
  const P = (x, y, w, h, c) => WEARART.brush(x, y, w, h, c);
  function body(k) {
    const { tx, ty, tw, th, cx, side, back, front, near, O, t, hung } = k;
    if (hung) return; // a beast: the pieces hang from its belt (hang() in wear-art.js)
    for (const { q } of O.extra) {
      if (q.kind === 'hawkcross') { if (!back) { const x = side ? cx + 1 : cx - 1; for (let n = 0; n < 5; n++) { P(x - 4 + n, ty + n, 1, 1, q.d); if (!side) P(x + 5 - n, ty + n, 1, 1, q.d); } P(x, ty + 4, 2, 9, q.c); P(x - 3, ty + 6, 8, 2, q.c); P(x, ty + 12, 2, 2, q.d); } }
      if (q.kind === 'stie') { if (!back) { const x = side ? cx + 2 : cx - 2; for (let n = 0; n < 16; n++) P(x - (n > 8 && n < 14 ? 1 : 0), ty + n, n > 8 && n < 14 ? 6 : 4, 1, n < 7 ? q.c : n % 3 === 0 ? '#fff4e0' : q.d); } }
      if (q.kind === 'admtie') { if (!back) { const x = side ? cx + 2 : cx - 2; for (let n = 0; n < 14; n++) P(x - (n > 8 && n < 12 ? 1 : 0), ty + n, n > 8 && n < 12 ? 6 : 4, 1, n === 3 ? q.d : q.c); } }
      if (q.kind === 'teachbelt') { const y = ty + th - 7; P(tx - 1, y, tw + 2, 6, q.c); P(tx - 1, y + 3, tw + 2, 1, q.d); if (!back) { const x = side ? tx + tw - 4 : cx - 3; P(x, y, side ? 4 : 6, 6, '#f4c838'); P(x + 1, y + 2, 2, 2, q.d); for (const g of side ? [x - 4] : [cx - 9, cx + 6]) { P(g, y - 5, 2, 5, '#a86c34'); P(g, y - 5, 4, 2, '#c8ccd8'); } } }
      if (q.kind === 'shikisash') { const y = ty + th - 6; P(tx - 1, y, tw + 2, 5, q.c); P(tx - 1, y + 4, tw + 2, 1, q.d); for (let x = 0; x < tw; x += 2) P(tx + x, y + 6 - (x === 0 ? 1 : 0), 2, 2, '#f4c838'); if (!back) { const x = side ? tx + tw - 4 : cx - 4; P(x, y, side ? 3 : 8, 4, q.d); P(x, y + 4, 3, 12, q.c); if (!side) P(x + 5, y + 4, 3, 12, q.c); } }
      if (q.kind === 'dscarf') { const x = side ? cx - 3 : cx - 5; P(x, ty - 2, side ? 7 : 10, 3, q.c); P(x, ty, side ? 7 : 10, 1, q.d); if (front) for (let n = 0; n < 6; n++) P(cx - 3 + (n >> 1), ty + 1 + n, 6 - (n >> 1) * 2, 1, n % 2 ? q.d : q.c); }
      if (q.at === 'tail') { const y = ty + th - 2, d = side ? -1 : back ? -1 : 1, x = side ? tx : cx; for (let n = 0; n < 11; n++) P(x + d * n, y + Math.min(n, 4), 2, 2, q.c); for (let n = 0; n < 10; n++) P(x + d * 11, y + 4 - n, 2, 1, q.c); for (let r = 0; r < 4; r++) P(x + d * 11 - r, y - 10 + r, 2 + r * 2, 1, q.c); }
      if (q.at === 'waist') {
        const y = ty + th - 3, left = front || near === 'o', sway = R(S(t / 300));
        if (q.kind === 'obi') { for (let n = 0; n < 5; n++) P(tx, y - 2 + n, tw, 1, n === 2 ? '#fbe070' : n === 4 ? q.d : q.c); if (!back) for (let x = 0; x < tw; x += 2) P(tx + x, y - 2 + R(x * 4 / tw), 1, 1, '#cfc8c0'); P(tx, y + 3, 2, 5, q.c); }
        if (q.kind === 'studbelt') { P(tx - 1, y - 3, tw + 2, 2, '#f2efe4'); P(tx, y - 1, tw, 5, q.c); for (let x = 1; x < tw; x += 3) { P(tx + x, y, 1, 1, q.d); P(tx + x, y + 2, 1, 1, q.d); } P(tx - 1, y + 4, tw + 2, 2, '#f2efe4'); if (!back) { const x = side ? tx + tw - 3 : cx - 2; P(x, y, side ? 3 : 4, 3, q.d); P(x + 1, y + 1, 1, 1, q.c); } }
        if (q.kind === 'wrap') for (let n = 0; n < 6; n++) P(tx, y + 2 - n, tw, 1, n % 2 ? q.d : q.c);
        if (q.kind === 'sash') { const h = q.wide ? 4 : 3; P(tx, y + 3 - h, tw, h - 1, q.c); P(tx, y + 2, tw, 1, q.d); const x = back ? (left ? tx + tw - 2 : tx) : side ? tx : left ? tx : tx + tw - 2; P(x - 1, y + 1, 3, 3, q.c); P(x, y + 4, 2, 4, q.c); P(x + (left ? -1 : 1) + sway, y + 5, 1, 4, q.d); }
        if (q.kind === 'belt') { P(tx, y, tw, 2, q.c); P(tx, y + 2, tw, 1, q.d); if (!back) { const x = side ? tx + tw - 3 : cx - 2; P(x, y - 1, side ? 3 : 5, 5, q.buckle); P(x + 1, y, 1, 3, q.mark); P(x + 1, y, 2, 1, q.mark); P(x + 1, y + 2, 2, 1, q.mark); } }
        if (q.kind === 'rope') { for (let x = 0; x < tw; x++) for (let n = 0; n < 4; n++) P(tx + x, y - 1 + n, 1, 1, (x + n) % 4 < 2 ? q.c : q.d);
          const loop = (x, ly) => { P(x, ly, 4, 1, q.c); P(x, ly + 3, 4, 1, q.c); P(x, ly + 1, 1, 2, q.c); P(x + 3, ly + 1, 1, 2, q.d); };
          if (back) { loop(cx - 7, y - 5); loop(cx + 3, y - 5); P(cx - 2, y - 3, 4, 5, q.d); P(cx - 5, y + 3, 2, 6, q.c); P(cx + 3, y + 3, 2, 6, q.c); } else if (side) { loop(tx - 4, y - 5); P(tx - 3, y + 1, 3, 2, q.c); } else { loop(tx - 4, y - 4); loop(tx + tw, y - 4); } }
      }
      if (q.kind === 'stripedcuffs' && !back) { const x = side ? tx + tw - 4 : cx - 3; P(x, ty, 6, 2, q.c); P(x + 1, ty, 1, 4, q.d); P(x + 4, ty, 1, 4, q.d); }
      if (q.kind === 'cravat') { if (back) P(tx + 1, ty - 1, tw - 2, 2, q.c); else if (side) { P(tx + tw - 3, ty, 4, 2, q.c); P(tx + tw - 2, ty + 2, 3, 2, q.c); P(tx + tw - 2, ty + 4, 2, 1, q.d); } else { P(cx - 3, ty, 7, 2, q.c); P(cx - 2, ty + 2, 5, 2, q.c); P(cx - 1, ty + 4, 3, 2, q.c); P(cx - 2, ty + 3, 1, 1, q.d); P(cx + 2, ty + 3, 1, 1, q.d); P(cx, ty + 3, 1, 3, q.d); P(cx, ty + 1, 1, 1, q.pin); } }
      if (q.kind === 'beads') {
        const n = q.deep ? 3 : 2, bead = (x, y, i) => { P(x, y, n, n, i % 2 ? q.d : q.c); P(x, y, 1, 1, shade(q.c, .35)); };
        if (back) { for (let i = 0; i < 4; i++) bead(tx + 1 + i * n, ty - 1, i); continue; }
        const deep = q.deep ? 8 : 5;
        if (side) { for (let i = 0; i < 4; i++) bead(tx + 2 + i * 2, ty + R(i * deep / 3.6), i); continue; }
        for (let i = 0; i <= 6; i++) { const u = i / 3 - 1; bead(cx + R(u * (tw / 2 - 1)) - 1, ty + R((1 - u * u) * deep), i); }
      }
    }
  }
  function head(k) {
    const { hx, hy, hw, hh, side, back, near, O, hung } = k; if (hung) return;
    for (const { q } of O.extra) {
      if (q.at !== 'lobe') continue;
      const ear = (x, g) => { const y = hy + Math.floor(hh * .66);
        if (q.kind === 'three') for (const d of [0, 1, 2]) { P(x + g * (d * 2 - 1), y + d % 2, 1, 2, q.c); P(x + g * (d * 2 - 1), y + 2 + d % 2, 1, 2, GOLD2); }
        if (q.kind === 'hoop') { P(x - 1, y, 3, 1, q.c); P(x - 1, y + 4, 3, 1, q.c); P(x - 2, y + 1, 1, 3, q.c); P(x + 2, y + 1, 1, 3, q.c); }
        if (q.kind === 'snake') { P(x, y, 2, 2, q.c); P(x, y, 1, 1, q.eye); P(x + g, y + 2, 2, 1, q.c); P(x - g, y + 3, 2, 1, q.c); P(x, y + 4, 2, 1, q.c); P(x + g, y + 5, 1, 2, q.c); } };
      if (side) { if (q.kind !== 'three' || near === 'o') ear(hx + Math.floor(hw / 2) - 3, -1); } else if (q.kind === 'three') { if (back) ear(hx - 1, -1); else ear(hx - 1, -1); } else { ear(hx - 1, -1); ear(hx + hw, 1); }
    }
  }
  // sh = shoulder, ang and len as in wear-art.js arm(). end = where this piece of the arm stops
  function arm(k, sh, ang, len, end, right, dark) {
    const { O, armW: w, t } = k, me = right ? 'w' : 'o', f = (c) => (dark ? shade(c, -.2) : c), at = (i) => [R(sh[0] + C(ang) * i - (w - 1) / 2), R(sh[1] + S(ang) * i - (w - 1) / 2)];
    const ring = (i, c) => { if (i > end) return; const [x, y] = at(i); P(x, y, w, w, f(c)); };
    for (const { q, side: sd } of O.extra) {
      if ((sd !== me && !q.both) || len < 4) continue;
      if (q.kind === 'stripedcuffs') { for (let i = len * .8; i < len * .96; i++) ring(i, Math.floor(i / 2) % 2 ? q.d : q.c); }
      if (q.at === 'armband') { for (let i = len * .2; i <= len * .5; i++) ring(i, q.c); ring(len * .34, q.d); const [x, y] = at(len * .4), o = right ? 1 : -1, w2 = R(S(t / 260)); if (len * .4 <= end) { P(x + (o > 0 ? w : -3), y + w2, 3, 1, f(q.c)); P(x + (o > 0 ? w + 2 : -4), y + 1 + w2, 2, 2, f(q.c)); } }
      if (q.at === 'wrist') { if (q.kind === 'gauntlet') { ring(len * .25, '#b41c2c'); ring(len * .32, '#b41c2c'); for (let i = len * .58; i < len; i++) ring(i, q.c); ring(len * .6, '#f4c430'); } else if (q.kind === 'cuffs') { ring(len * .6, q.d); for (let i = len * .65; i < len * .83; i++) ring(i, q.c); ring(len * .85, q.d); } else if (q.kind === 'pose') { ring(len * .62, q.d); ring(len * .75, q.d); const [x, y] = at(Math.min(end, len * .7)), X = x + (right ? w : -3); P(X, y - 1, 3, 3, f(q.c)); P(X + 1, y - 2, 1, 1, f(q.c)); P(X, y - 1, 1, 1, '#ffffff'); P(X + 1, y, 2, 1, f(q.needle)); } else { ring(len * .55, q.c); ring(len * .65, q.c); ring(len * .82, q.d); } }
    }
  }
  function hand(k, x, y, ang, right, dark) {
    const { O, armW: w } = k, me = right ? 'w' : 'o', f = (c) => (dark ? shade(c, -.2) : c), o = right ? 1 : -1;
    for (const { q, side: sd } of O.extra) if (q.at === 'hook' && sd === me) { const X = R(x), Y = R(y); P(X - 1, Y - 2, w + 1, 2, '#3a2a3a'); P(X - 1, Y, w + 1, 2, f(q.d)); P(X, Y + 2, 2, 5, f(q.c)); P(X + o, Y + 7, 2, 2, f(q.c)); P(X + o * 3, Y + 8, 2, 2, f(q.d)); P(X + o * 5, Y + 6, 2, 3, f(q.c)); P(X + o * 5, Y + 3, 2, 3, f(q.c)); P(X + o * 5, Y + 2, 1, 1, GLINT); }
  }
  // on a body that paints its own arms (neko.js): the colour at t (0 shoulder, 1 wrist) of the arm of the weapon (right) or of the other. null = nothing here
  function armAt(O, t, right) {
    const me = right === undefined ? null : right ? 'w' : 'o';
    for (const { q, side: sd } of O.extra) { if (me && sd !== me && !q.both) continue; if (q.at === 'armband' && t > .24 && t < .46) return t > .32 && t < .39 ? q.d : q.c; if (q.at === 'wrist' && t > .68 && t < .9) return q.kind === 'pose' ? (t > .8 ? q.c : q.d) : q.c; if (q.at === 'hook' && t > .55) return t > .66 ? q.c : '#3a2a3a'; }
    return null;
  }

  W.WEARACC = { PIECES, chunkBody, chunkHead, chunkArm, body, head, arm, hand, armAt };
})();
