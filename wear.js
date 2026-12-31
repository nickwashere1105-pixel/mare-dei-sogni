// Mare dei Sogni — how every piece of equipment looks on a body. One entry for every item that can be worn or held: nothing is worn without being seen.
// Nothing here draws. wear-art.js dresses the pirate; the bodies that are painted elsewhere (Gear 4 and Gear 5: bound.js, snake.js, nika.js; the hybrids: leopard.js, dragon.js) wear the same clothes and ask wear-art.js for what hangs on them: all of them read this list, so a thing looks the same everywhere.
// An outfit is a row of eight item ids, always in the order of SLOTS. That row is all that travels between friends: each machine dresses the others by itself.
// To add an item: write it in items.js (or materials.js, treasure-data.js), then give it a line here. tools/check_wear.js complains about whoever is missing, and about two things that look the same.
'use strict';
(typeof self !== 'undefined' ? self : globalThis).WEAR = (() => {
  const SLOTS = ['main', 'off', 'third', 'head', 'body', 'legs', 'acc1', 'acc2'], NONE = Object.freeze([null, null, null, null, null, null, null, null]);
  // from the back to the front, for a pirate who looks at you. Seen from behind the order of what hangs on the back is turned around, from the side the far arm and the far hip go behind the body
  const LAYERS = ['back: weapons, cape, coat tails', 'far arm (from the side)', 'legs, boots', 'clothes', 'belt', 'chest: pendants, medals', 'hips: scabbards and what hangs from the belt', 'shoulder', 'head, hair', 'face: glasses, mask', 'hat, feather', 'arms: sleeves, cuffs, gloves, rings', 'weapon in the hand'];

  // ================= colours =================
  const parts = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }, join = (q) => '#' + q.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const p = parts(a), q = parts(b); return join(p.map((v, i) => v + (q[i] - v) * k)); }, shade = (h, k) => mix(h, k < 0 ? '#000000' : '#ffffff', Math.abs(k));

  const LOOKS = Object.create(null), put = (slot, list) => { for (const id in list) LOOKS[id] = { id, slot, ...list[id] }; };
  // ================= clothes =================
  // cut = how it is sewn (a function of wear-art.js) · c = its colour, null = the colour you chose when you made your pirate · sleeve = how much of the arm it covers in pixels (99 = to the wrist)
  // tail = how far a coat reaches down the legs (0-1) · tuck = the shirt goes into the trousers, so the belt lies on top
  put('body', {
    shirt: { cut: 'shirt', c: null, base: '#e8e4d8', sleeve: 4, tuck: 1 },
    tee: { cut: 'tee', c: null, sleeve: 4, print: '#f4eedc' },
    vest: { cut: 'vest', c: null, sleeve: 0, button: '#d8b04a', tuck: 1 },
    festival: { cut: 'vest', c: '#e8963a', sleeve: 0, trim: '#3fb0ac', dots: '#ffe890', button: '#ffe890', tuck: 1 },
    tunic: { cut: 'tunic', c: null, sleeve: 5, belt: '#5a3a1e', lace: '#efe4c4', hem: 1 },
    wraps: { cut: 'wrap', c: null, base: '#ddd4bc', sleeve: 0, wrist: '#ddd4bc', tuck: 1 },
    rags: { cut: 'rags', c: null, base: '#8a7552', sleeve: 3, rope: '#cdb98c' },
    jacket: { cut: 'jacket', c: '#6a4422', sleeve: 99, under: '#e8e4d8', cuff: '#3a2414', trim: '#a8763e' },
    hoodie: { cut: 'hood', c: '#4f7a72', sleeve: 99, trim: '#efe8d4', cuff: '#38584f' },
    piratecoat: { cut: 'coat', c: '#7a2424', sleeve: 99, under: '#f0ead8', trim: '#d8a838', cuff: '#d8a838', epaulet: '#d8a838', tail: .72, buttons: 1, sash: '#2a2028' },
    guardcoat: { cut: 'cape', c: '#e4e8ea', sleeve: 99, arm: '#c3d3de', under: '#c3d3de', tie: '#23486a', trim: '#2a8a8a', cuff: '#2a8a8a', epaulet: '#e8b83a', tail: .78, word: '#2a6a72' },
    harbourcoat: { cut: 'double', c: '#2f4a6e', sleeve: 99, trim: '#d8b04a', cuff: '#d8b04a', epaulet: '#d8b04a', tail: .46, buttons: 2 },
    bubblecoat: { cut: 'bubble', c: '#bfe8e2', sleeve: 99, trim: '#f4c0d8', cuff: '#f4c0d8', tail: .58, shine: ['#ffffff', '#f8d4ec', '#cfe4ff', '#e4ffdc'] },
    skycoat: { cut: 'sky', c: '#3f7fd0', sleeve: 99, under: '#1f3a78', trim: '#ffd86a', cuff: '#ffd86a', tail: .8, star: '#fff6c0' },
    reinforced: { cut: 'leather', c: '#6a4424', sleeve: 99, arm: '#a88a5c', stud: '#e0c890', pad: '#7e5430', cuff: '#5a3a1e', tasset: 1 },
    ironarmor: { cut: 'plate', c: '#8a8e98', sleeve: 99, arm: '#5a5e68', mail: '#7c818d', pad: '#a8acb6', cuff: '#a8acb6', tasset: 1 },
    scalecoat: { cut: 'scale', c: '#2f7a8c', sleeve: 99, hi: '#8adce8', lo: '#1c4c5e', fin: '#a8f0f4', cuff: '#8adce8', tail: .3 },
  });
  const BARE = { id: null, slot: 'body', cut: 'bare', c: '#ddd4bc', sleeve: 0, tuck: 1 }; // nothing on: the chest, and a band of cloth where one is needed
  // ================= trousers and boots =================
  // everything is measured along the leg: 0 = hip, 1 = ankle. hem = where the trousers end, top = where the boots begin
  put('legs', {
    trousers: { pants: '#2a3550', hem: .76, roll: '#4a5a80', boot: '#33241a', top: .95, sole: '#1c130d' },
    shorts: { pants: '#4a6a94', hem: .4, fray: '#a8c0dc', boot: '#8a5a32', top: .95, sole: '#5a3a1e' },
    dockpants: { pants: '#8a7850', hem: .58, fray: '#b8a678', patch: '#4f6a7a', boot: '#d0b478', top: .95, sole: '#8a6a3a' },
    boots: { pants: '#3c3e48', hem: 1, boot: '#7a4e28', cuff: '#b07c46', top: .58, strap: '#3a2414', sole: '#2a1a10' },
    greaves: { pants: '#5a3a1e', hem: 1, seam: '#3e2612', knee: '#a07040', boot: '#3a2414', cuff: '#6a4424', top: .74, sole: '#1e120a' },
    irongreaves: { pants: '#3a3c46', hem: 1, knee: '#c8ccd4', plate: ['#8a8e98', '#c8ccd4', '#5f636e'], from: .52, boot: '#4a4e58', top: .9, sole: '#23252c', toe: '#a8acb6' },
    rootboots: { pants: '#3a5a4a', hem: 1, boot: '#6fbcb8', cuff: '#2f6f7c', top: .56, root: '#8a6238', leaf: '#8fd85a', sole: '#6a4626' },
  });
  const LINEN = { id: null, slot: 'legs', pants: '#b3a27e', hem: .46, fray: '#cdbf9c', boot: null, top: 1, sole: null }; // nothing on: short linen trousers and bare feet
  // ================= on the head =================
  // flat = the hair lies down under it
  put('head', {
    bandana: { cut: 'bandana', c: '#b0302a', dot: '#f0e0d0', flat: 1 },
    tricorn: { cut: 'tricorn', c: '#2f2430', trim: '#d8ac3c', knot: '#b0302a', flat: 1 },
    ironhelm: { cut: 'helm', c: '#8a8e98', flat: 1 },
    goggles: { cut: 'goggles', c: '#3a2a1e', rim: '#c0943c', lens: '#8adcec' },
    featherhat: { cut: 'plumed', c: '#5a7a4a', band: '#33261a', plume: ['#e8743a', '#ffc070', '#a83e1c'], flat: 1 },
    lanternhat: { cut: 'lamp', c: '#3a3a52', band: '#20202e', lamp: ['#f0a830', '#fff6c8', '#8a5a20'], flat: 1 },
    coralcrown: { cut: 'coral', c: '#f0806a', lo: '#a83a4a', hi: '#ffd0bc' },
  });
  // what a pirate has on the head from the day they were made (creator). It is no item: it is how they look with the head slot empty, and a hat that is put on takes its place
  const OWNHAT = Object.assign(Object.create(null), { bandana: LOOKS.bandana, tricorn: LOOKS.tricorn, goggles: LOOKS.goggles, wide: { slot: 'head', cut: 'wide', c: '#6a4a2a', band: '#3a2414', flat: 1 }, headband: { slot: 'head', cut: 'headband', c: '#e8e4d8' } });
  // the clothes of the first day: what was chosen in the creator, as items
  const START = { shirt: 'shirt', vest: 'vest', jacket: 'jacket', coat: 'piratecoat', tunic: 'tunic', wrap: 'wraps', rags: 'rags' }, first = (look, weapon, n = 1) => [weapon, n > 1 ? weapon : null, n > 2 ? weapon : null, null, START[look.clothes] || 'shirt', 'trousers', null, null];
  // ================= accessories =================
  // at = where it is worn. Two things that go to the same place share it: a short and a long cord, one hip and the other, one hand and the other. pic = its pixels, letters are colours, '.' is nothing
  put('acc', {
    seaglass: { at: 'neck', cord: '#5a4a3a', pic: ['.a.', 'abc', 'bbc', '.c.'], ink: { a: '#c8ffe8', b: '#4ab890', c: '#22705c' } },
    fangcharm: { at: 'neck', cord: '#2a2018', pic: ['kkk', 'aab', '.ab', '.a.'], ink: { k: '#7a6a8e', a: '#fffaf0', b: '#c4b8a4' } },
    soapglass: { at: 'neck', cord: '#dfe8f2', pic: ['.ab.', 'abbc', 'bbbc', '.cc.'], ink: { a: '#ffffff', b: '#8fd8ec', c: '#4a9ab8' } },
    glassbreath: { at: 'neck', cord: '#e0b8e8', pic: ['.ab.', 'abbc', 'bcbd', '.dd.'], ink: { a: '#ffffff', b: '#f4b8e4', c: '#c0a8ff', d: '#9a6ac8' }, float: 1 },
    medal: { at: 'chest', side: 'o', pic: ['rw', 'rw', 'gp', 'Gg'], ink: { r: '#c8322e', w: '#fff4ec', g: '#ffd24a', G: '#b87c1c', p: '#ff9cbc' } },
    lightinsignia: { at: 'chest', side: 'w', braid: ['#ffd84a', '#fff8d0', '#b87c1c'] },
    shell: { at: 'shoulder', side: 'o', pic: ['e.e.', 'bbpp', 'bkPp', 'bbbb'], ink: { e: '#ffffff', b: '#f2dc9c', k: '#3a2a1a', p: '#d8764a', P: '#8a3a2a' } },
    gullfeather: { at: 'ear', side: 'o', plume: ['#ffffff', '#c8d2de', '#6a7686'] },
    compass: { at: 'hip', pic: ['ww.', 'wvw', 'www', 'bw.'], ink: { w: '#fffbea', v: '#c8b888', b: '#8a5a2a' }, restless: 1 },
    luckycoin: { at: 'hip', chain: '#c8942c', pic: ['.a.', 'aba', 'bcb', '.c.'], ink: { a: '#fff4b0', b: '#f4c040', c: '#a86c18' }, glint: 1 },
    nightbell: { at: 'hip', chain: '#6a7a9a', pic: ['.a.', 'aab', 'abb', 'aab', '.k.'], ink: { a: '#f4f8ff', b: '#a4b4d4', k: '#4a5878' }, swing: 1 },
    firefly: { at: 'hip', chain: '#4a3420', pic: ['.k.', 'kkk', 'yly', 'ylY', 'kkk'], ink: { k: '#5a3c20', y: '#ffd84a', Y: '#e89a28', l: '#fffde0' }, blink: 1 },
    rattle: { at: 'hip', chain: '#8a5a2a', pic: ['.gg.', 'grwG', 'gwkG', '.GG.'], ink: { g: '#f4d070', G: '#a86c28', w: '#fff8e0', r: '#e0342c', k: '#3a5a8a' }, tremble: 1 },
    ironring: { at: 'hand', band: ['#b4bac6', '#5a6070'] },
    tidering: { at: 'hand', band: ['#7feaf0', '#2a90a8'], gem: '#ffffff' },
    spectacles: { at: 'eyes', cut: 'round', rim: '#e8c04a', lens: '#dff4fa' },
    darkglasses: { at: 'eyes', cut: 'dark', rim: '#16121c', lens: '#2a2436', shine: '#8a7ab0' },
    grinmask: { at: 'mouth', c: '#f4efe2', lo: '#c4baa4', teeth: '#b0302a', strap: '#4a2a22' },
    ropegloves: { at: 'gloves', c: '#a8743a', lo: '#6a4420', cuff: '#e0c490' },
  });
  // ================= weapons =================
  // art = its shape (a function of wear-art.js). len = from the hand to the point. saya = the scabbard on the hip. carry = where it waits when it is not in the hand: 'hip' or 'back'
  const sword = (blade, spine, hilt, wrap, guard, saya, more = {}) => ({ art: 'katana', carry: 'hip', len: 15, blade, spine, hilt, wrap, guard, saya, ...more });
  put('weapon', {
    katana: sword('#dfe5ee', '#9ca6b6', '#3a2a4a', '#75668a', '#d4a838', '#33283f'),
    ironkatana: sword('#c8d4ee', '#7486b4', '#20345a', '#e8e4d8', '#c8ccd4', '#22406e'),
    finekatana: sword('#d6e6ee', '#82a2b0', '#2f5a4a', '#c0e0c8', '#b08a3a', '#2f6a54'),
    masterkatana: sword('#cfd8f4', '#7c86ba', '#7a1e2a', '#f0cc6a', '#f0c850', '#1e1a24', { band: '#f0c850', len: 16 }),
    tidecaller: sword('#b8e0d0', '#549a86', '#8a2424', '#f0d0a8', '#a8b0b8', '#9a2a26', { wave: '#ffffff' }),
    wado: sword('#ffffff', '#bcc8d4', '#f0f0ec', '#b8bcc4', '#e8c040', '#f6f6f2'),
    kitetsu: sword('#e8e2ee', '#9a86a8', '#8a1626', '#f0c8b8', '#c89c40', '#a8182c', { wave: '#ffffff' }),
    shigure: sword('#f0f6ff', '#a8b8cc', '#2a3a5a', '#8ea0c0', '#d4a838', '#7a1f2a'),
    shusui: sword('#4a4258', '#1c1822', '#24666c', '#0f2c30', '#d8a838', '#1a161e', { edge: '#c06a9a', band: '#a02a3a', thick: 1 }),
    kikoku: sword('#e8eef4', '#9aa6b8', '#241420', '#e8e4d8', '#f4f0e8', '#1a1418', { len: 22, cross: '#f4f0e8', tassel: '#d0342c', long: 1 }),
    soulsolid: sword('#eefcf8', '#9ac8c0', '#4a2a1a', '#6a4028', '#4a2a1a', '#5a3620', { len: 16, long: 1 }),
    yubashiri: sword('#f6faff', '#a4b0c4', '#20202a', '#c8ccd8', '#d8b04c', '#181820'),
    shodaikitetsu: sword('#dff8f4', '#6aa8c0', '#10101c', '#3a5a8a', '#8a9ab0', '#141428', { wave: '#ffffff' }),
    nidaikitetsu: sword('#eadcff', '#8a6ac0', '#5a2a8a', '#9a62c8', '#e8c040', '#4a2070', { wave: '#4a9cff', band: '#c89cff' }),
    raiu: sword('#f6f8ff', '#2a2a36', '#b01824', '#f0e8e8', '#c8ccd8', '#ece8e8', { len: 22, long: 1, band: '#b01824' }),
    kazemachi: sword('#eef6fa', '#8a9aac', '#3a2a22', '#a89470', '#c8a848', '#4a3628'),
    habakiri: sword('#eadcff', '#a084d4', '#f4e8fa', '#9a62c8', '#d892e0', '#d8b4ec', { band: '#9a62c8', len: 16 }),
    hassaikai: { art: 'great', end: 'kanabo', carry: 'back', len: 24, wide: 5, blade: '#423a52', hi: '#5c5474', lo: '#282234', stud: '#c4c0d8', guard: '#b08a3a', hilt: '#5a2a26', wrap: '#2a1418' },
    takeru: { art: 'great', end: 'kanabo', carry: 'back', len: 25, wide: 5, blade: '#3c5062', hi: '#5a7488', lo: '#24303e', stud: '#e4f2f4', guard: '#c04858', hilt: '#e8e0d8', wrap: '#a83848' },
    dosunhammer: { art: 'great', end: 'maul', carry: 'back', len: 22, wide: 5, blade: '#3e4048', hi: '#aeb2bc', shine: '#666a74', lo: '#282a31', guard: '#30333f', hilt: '#7c4c2a', wrap: '#9c6a3e', lo2: '#4a2c16' },
    ragnir: { art: 'great', end: 'hammer', carry: 'back', len: 22, wide: 5, blade: '#8a8d93', hi: '#b7bac0', lo: '#5c5f66', hilt: '#7a4a28', wrap: '#5a3218', lo2: '#4a2a14', guard: '#8a8d93' },
    enma: sword('#9a78dc', '#3e2a78', '#1c1426', '#8a56c8', '#e8c86a', '#46296e', { edge: '#ecd8ff', band: '#c080ff' }),
    cutlass: { art: 'cutlass', carry: 'hip', len: 12, bend: .35, blade: '#b0a294', spine: '#8a7a6a', spots: '#8a4a2a', guard: '#a07c30', hilt: '#6a3a1e', saya: '#5a3a22' },
    officercutlass: { art: 'cutlass', carry: 'hip', len: 13, bend: .35, blade: '#e6ecf4', spine: '#93a2b8', guard: '#f0c850', basket: 1, hilt: '#24365a', saya: '#1f2c48', band: '#f0c850' },
    crescentsabre: { art: 'cutlass', carry: 'hip', len: 13, bend: 1.05, belly: 1, blade: '#fbeebc', spine: '#c09c50', guard: '#dfe6f4', hilt: '#2a2a62', saya: '#2a2a62', band: '#fbeebc' },
    durandal: { art: 'cutlass', carry: 'hip', len: 15, bend: .2, blade: '#f4f8ff', spine: '#93a2b8', guard: '#f0c850', basket: 1, hilt: '#7a1f4a', saya: '#e8e0cc', band: '#f0c850' },
    napoleon: { art: 'cutlass', carry: 'hip', len: 19, bend: .55, belly: 1, blade: '#eef3fb', spine: '#93a2b8', guard: '#1c1a26', hilt: '#6a1a2a', saya: '#1c1a26', band: '#f0c850', bicorne: '#f0c850' },
    gabanaxes: { art: 'axes', carry: 'belt', len: 15, blade: '#aab6c8', spine: '#5e6a82', edge: '#f4f8ff', hilt: '#4a2c14', wrap: '#9a6a34', guard: '#d8a838' },
    shikiswords: { art: 'daggers', carry: 'hip', len: 17, long: 1, bend: .3, blade: '#dfe8f8', spine: '#6a7692', edge: '#ffffff', wrap: '#c8a048', hilt: '#5a1420', guard: '#f0c040', saya: '#8a1a24' },
    vistaswords: { art: 'daggers', carry: 'hip', len: 18, long: 1, bend: .15, blade: '#e8eef8', spine: '#7a86a0', edge: '#ffffff', wrap: '#d8d0c0', hilt: '#2a2430', guard: '#d8a838', saya: '#2a3a2a' },
    punishers: { art: 'daggers', carry: 'hip', len: 12, sickle: 1, bend: 1.6, blade: '#cfd8e8', spine: '#6a7692', edge: '#f4f8ff', hilt: '#2a3048', guard: '#8a94a8', saya: '#2a3048' },
    daggers: { art: 'daggers', carry: 'hip', len: 7, bend: 0, blade: '#d8dee8', spine: '#98a0ae', hilt: '#5a3820', saya: '#5a3820' },
    fangs: { art: 'daggers', carry: 'hip', len: 8, bend: 0, blade: '#f6faff', spine: '#7f8ea8', hilt: '#1c1c26', guard: '#b4bcca', saya: '#1c1c26' },
    twinterns: { art: 'daggers', carry: 'hip', len: 9, bend: 1.1, blade: '#eafcff', spine: '#62b8cc', hilt: '#f6f0e0', guard: '#62b8cc', saya: '#c8e8ee' },
    pretzel: { art: 'great', carry: 'back', len: 30, wide: 4, biscuit: 1, blade: '#d8dce8', hi: '#ffffff', spine: '#8a90a8', guard: '#e8b45a', crust: '#a86a28', hilt: '#5a1e2a', wrap: '#8a3040', end: 'point' },
    kingsword: { art: 'katana', carry: 'hip', len: 22, comb: 1, blade: '#e4e8f4', edge: '#ffffff', hilt: '#b84a14', wrap: '#ffa040', guard: '#f0c040', saya: '#e8741c', band: '#c02020' },
    smoothiesword: { art: 'great', carry: 'back', len: 28, wide: 3, claymore: 1, blade: '#dce4f0', hi: '#ffffff', spine: '#8a96b0', guard: '#e8b840', hilt: '#3a1430', wrap: '#9a2a60', end: 'point' },
    bamboo: { art: 'great', carry: 'back', len: 28, wide: 2, bastard: 1, blade: '#d4dce8', hi: '#ffffff', spine: '#8a96a8', guard: '#c8ccd8', hilt: '#5a8a3a', wrap: '#2a4a1c', end: 'point' },
    haraldsword: { art: 'great', carry: 'back', len: 30, wide: 4, viking: 1, blade: '#c6ced8', hi: '#ffffff', spine: '#5a6478', guard: '#b08a3a', hilt: '#4a2a1a', wrap: '#8a5a30', end: 'point' },
    sotomuso: { art: 'katana', carry: 'hip', len: 20, blade: '#dfe8ee', edge: '#ffffff', hilt: '#1a5a4a', wrap: '#e8e0c8', guard: '#c8a040', saya: '#14483c', band: '#e8e0c8' },
    shirauo: { art: 'katana', carry: 'hip', len: 28, long: true, grip: 5, fish: true, fin: '#6a9ad0', blade: '#e4edf4', edge: '#ffffff', hilt: '#5a3a7a', wrap: '#b8c8e0', guard: '#ffffff', saya: '#d8d4e4', band: '#5a3a7a' },
    funkfreed: { art: 'cutlass', carry: 'hip', len: 22, long: true, bend: .7, tusks: true, blade: '#d4dae2', spine: '#8c96a2', hilt: '#8f959e', guard: '#a8aeb6', saya: '#7c828c', band: '#f4ecd0' },
    tsujishibai: { art: 'katana', carry: 'hip', len: 24, long: true, brush: true, blade: '#b8823a', edge: '#e8c070', hilt: '#7a1c22', wrap: '#e8e0c8', guard: '#d8ac3c', ink: '#14141c', sheen: '#4a4a6a', tassel: '#d8303a', saya: '#14141c', band: '#d8ac3c' },
    kogatana: { art: 'cutlass', carry: 'hip', len: 7, bend: 0, pendant: true, blade: '#eef3f8', spine: '#9aa8bc', hilt: '#d8ac3c', guard: '#ffd76a', gem: '#2ab070', saya: '#8a6a24', band: '#2ab070' },
    eclipse: { art: 'cutlass', carry: 'hip', len: 24, long: true, bend: .5, bow: true, blade: '#cfd4de', spine: '#3a3446', hilt: '#3a1a22', guard: '#d8ac3c', saya: '#e8e0cc', band: '#d8ac3c' },
    cerberus: { art: 'cutlass', carry: 'hip', len: 21, long: true, bend: .25, bow: true, blade: '#6a6488', spine: '#1c1830', hilt: '#3a1c1c', guard: '#a85a44', saya: '#e0d8d0', band: '#a85a44', ribbon: '#b4202e' },
    garlingsword: { art: 'cutlass', carry: 'hip', len: 23, long: true, bend: .45, bow: true, blade: '#e6ecf6', spine: '#9aa4bc', hilt: '#eeeae0', wrap: '#cfc8b8', guard: '#fdfaf0', saya: '#f2efe6', band: '#c8ccd8' },
    greatsword: { art: 'great', carry: 'back', len: 16, wide: 3, blade: '#7e828c', hi: '#acb0ba', notch: 1, guard: '#8a6a32', hilt: '#4a2e1a', end: 'flat' },
    saber: { art: 'great', carry: 'back', len: 19, wide: 4, blade: '#8f99a8', hi: '#e4eaf2', cutting: 1, guard: '#33333d', hilt: '#8a2a24', end: 'slant' },
    temperedgreat: { art: 'great', carry: 'back', len: 18, wide: 3, blade: '#b4c0d0', hi: '#f6fbff', guard: '#e0b84c', hilt: '#23304e', end: 'point' },
    yoru: { art: 'great', carry: 'back', len: 20, wide: 3, blade: '#26242f', hi: '#5e5a78', guard: '#e4b848', guardW: 9, hilt: '#3a1e2a', end: 'point', mark: '#9a1c30' },
    bellbreaker: { art: 'great', carry: 'back', len: 15, wide: 3, blade: '#c89c48', hi: '#fff0b4', guard: '#7a5420', hilt: '#5a3420', end: 'bulb' },
    mogura: { art: 'spear', big: 1, carry: 'back', len: 16, tail: 11, wood: '#5a3050', lo: '#402038', head: 11, blade: '#eef2f8', spine: '#9aa4b8', tip: 'fork', collar: '#f0c850' },
    jitte: { art: 'staff', jitte: 1, carry: 'back', len: 26, tail: 12, wood: '#6c7282', hi: '#c2c8d6', lo: '#444a58', wrap: '#7a3428', stone: '#2f8a86', glint: '#8ae0d4' },
    alvidamace: { art: 'great', end: 'mace', carry: 'back', len: 17, wide: 4, blade: '#6e7482', hi: '#c6ccd8', lo: '#42464f', stud: '#e8ecf4', guard: '#b08a3a', hilt: '#a83c62', wrap: '#6e2440' },
    mr4bat: { art: 'great', end: 'bat', carry: 'back', len: 18, wide: 4, blade: '#77808f', hi: '#d0d8e6', lo: '#454b58', paint: '#c8342c', hilt: '#3a2a24', wrap: '#6e5040', guard: '#454b58' },
    kalifawhip: { art: 'whip', carry: 'hip', len: 16, cord: '#1a1620', hi2: '#2e2838', lo: '#050408', hi: '#6a6278', thorn: '#d8d4e4', hilt: '#1c1a24', wrap: '#4a4460', cap: '#d0a840' },
    sadiwhip: { art: 'whip', carry: 'hip', len: 18, cord: '#b81c24', hi2: '#e0383c', lo: '#58080e', hi: '#ff8a78', thorn: '#e0383c', hilt: '#2a2a34', wrap: '#686878', cap: '#d8dce4' },
    ironfist: { art: 'fist', carry: 'hip', style: 'iron', c: '#aab4c8', lo: '#505868', hi: '#ffffff', arm: 3 },
    ganfalllance: { art: 'spear', joust: 1, carry: 'back', len: 20, tail: 8, head: 12, wood: '#6a3a22', hi: '#e8404c', lo: '#3a1c0c', collar: '#f0c850', spine: '#98a2b8', blade: '#eef2fa' },
    gintonfa: { art: 'daggers', tonfa: 1, carry: 'hip', len: 13, bend: 0, blade: '#8a909e', hi: '#e4e8f2', lo: '#3c404c', spine: '#565c6c', wrap: '#7a3c2c', hilt: '#565c6c', guard: '#3c404c' },
    nonosama: { art: 'staff', carry: 'back', len: 22, tail: 13, wood: '#e0a81e', hi: '#ffe680', lo: '#96680c', rings: ['#fff0a0', '#b8860b'] },
    sabopipe: { art: 'staff', carry: 'back', len: 22, tail: 13, wood: '#7c879c', hi: '#d4dce8', lo: '#454d60', rings: ['#aab4c6', '#3a4254'] },
    kumadoristaff: { art: 'staff', khakkhara: 1, carry: 'back', len: 22, tail: 13, wood: '#7a4c2c', hi: '#b07c48', lo: '#4a2a14', gold: '#f0c038', ring: '#ffe890' },
    onitake: { art: 'staff', carry: 'back', len: 23, tail: 14, wood: '#2c2634', hi: '#6e5c86', lo: '#16121c', nodes: '#8c8a4c' },
    daisenso: { art: 'spear', war: 1, carry: 'back', len: 20, tail: 11, head: 12, wood: '#5a3a28', hi: '#8a6444', lo: '#341f14', collar: '#d8a838', spine: '#6a7080', blade: '#c4ccd8' },
    fukaboshi: { art: 'spear', big: 1, tip: 'fork', carry: 'back', len: 20, tail: 11, head: 11, wood: '#e0a81e', hi: '#ffe680', lo: '#a87410', collar: '#fff0a0', spine: '#c8900f', blade: '#ffd84a' },
    beckman: { art: 'rifle', carry: 'back', len: 17, wood: '#5a3018', lo: '#3a1c0c', barrel: '#8a94a8', brass: '#e8c050' },
    burnbazooka: { art: 'rifle', bazooka: 1, carry: 'back', len: 11, wood: '#5a3018', lo: '#33363f', barrel: '#636975', hi: '#a9afbd', brass: '#c9a24c' },
    senriku: { art: 'rifle', flare: 1, carry: 'back', len: 19, wood: '#4a2c1c', lo: '#2a170c', barrel: '#4c515e', brass: '#b89448' },
    izopistol: { art: 'pistol', carry: 'hip', len: 8, wood: '#8a1c2c', barrel: '#8a94a8', hi: '#d8e0ee', brass: '#f0c850', ring: 1 },
    climatact: { art: 'staff', carry: 'back', len: 17, tail: 11, wood: '#3f9fd6', hi: '#a8e2f8', lo: '#2a6f9a', rings: ['#ffd24a', '#a8781e'] },
    staff: { art: 'staff', carry: 'back', len: 15, tail: 9, wood: '#8e5a2a', hi: '#b07a44', lo: '#7a4a22' },
    ironstaff: { art: 'staff', carry: 'back', len: 16, tail: 10, wood: '#6a4020', hi: '#8e5e34', lo: '#52301a', rings: ['#c8ccd4', '#6a6e78'] },
    rootstaff: { art: 'staff', carry: 'back', len: 16, tail: 9, wood: '#5f9c8c', hi: '#a8e8d8', lo: '#3a6a5e', twist: 1, leaf: ['#7ae04a', '#3a8a2a'] },
    spear: { art: 'spear', carry: 'back', len: 13, tail: 8, wood: '#8e5a2a', lo: '#7a4a22', head: 6, blade: '#e8ecf2', spine: '#a8aeb8', tip: 'leaf' },
    steelspear: { art: 'spear', carry: 'back', len: 13, tail: 9, wood: '#40323a', lo: '#2c2028', head: 8, blade: '#ffffff', spine: '#8d9ab0', tip: 'leaf', wide: 1, tassel: '#d0342c' },
    murakumogiri: { art: 'spear', carry: 'back', len: 18, tail: 14, wood: '#c0392f', lo: '#8e2620', stripe: '#f0c040', stripeLo: '#b8862a', head: 17, blade: '#eef3fb', spine: '#8494ba', tip: 'bisento', collar: '#d99a34', hi: '#ffe08a' },
    kessui: { art: 'spear', carry: 'back', len: 9, tail: 9, twin: 1, wood: '#5a2a3a', lo: '#3a1824', head: 12, blade: '#eef4ff', spine: '#7a88a8', tip: 'glaive', collar: '#e8c048' },
    neptunetrident: { art: 'spear', big: 1, royal: 1, tip: 'fork', carry: 'back', len: 18, tail: 12, head: 11, wood: '#d89a18', hi: '#ffe680', lo: '#9a6a0c', collar: '#fff0a0', spine: '#c8880c', blade: '#ffd040' },
    heatjavelin: { art: 'spear', joust: 1, carry: 'back', len: 18, tail: 9, head: 13, wood: '#7a3a1c', hi: '#ff9a30', lo: '#3a1c0c', collar: '#c0341c', spine: '#d8461c', blade: '#ffd090' },
    kalgaraspear: { art: 'spear', tribal: 1, carry: 'back', len: 17, tail: 10, head: 11, wood: '#7a4c26', hi: '#f4f0e4', lo: '#4a2c14', collar: '#d8c090', spine: '#8a8e98', blade: '#dce0ea', tassel: '#c8342c' },
    burnblade: { art: 'spear', dial: 1, carry: 'back', len: 14, tail: 9, head: 12, wood: '#8a5a2e', hi: '#fff0c8', lo: '#4e3018', collar: '#c8a46c', spine: '#e8601c', blade: '#ffb030' },
    tidefork: { art: 'spear', carry: 'back', len: 13, tail: 9, wood: '#2f6f7c', lo: '#1f4e5a', head: 7, blade: '#8ff0f4', spine: '#34a4b4', tip: 'fork', collar: '#eafcff' },
    pistol: { art: 'pistol', carry: 'hip', len: 6, wood: '#6a3a1e', barrel: '#4a4a54', hi: '#6e6e7c', brass: '#c8a030' },
    finepistol: { art: 'pistol', carry: 'hip', len: 8, wood: '#8a3020', barrel: '#7f8a9c', hi: '#c4d0e0', brass: '#f0c850', ring: 1 },
    lastword: { art: 'pistol', carry: 'hip', len: 8, wood: '#f4f0e4', barrel: '#dfe8f2', hi: '#ffffff', brass: '#6478a8', ring: 1, word: '#7486b0' },
    rifle: { art: 'rifle', carry: 'back', len: 13, wood: '#7a4422', lo: '#5a2f16', barrel: '#3e3e48' },
    longrifle: { art: 'rifle', carry: 'back', len: 17, wood: '#4e2218', lo: '#33140e', barrel: '#66707e', brass: '#e8c050', scope: 1 },
    kurokabuto: { art: 'sling', big: 1, carry: 'back', len: 9, tail: 10, wood: '#2c2c36', hi: '#55556a', lo: '#17171e', band: '#d8c098', gem: '#6fd04a' },
    slingshot: { art: 'sling', carry: 'hip', len: 3, wood: '#7a4a22', hi: '#a06a38', band: '#e0d0b0' },
    starling: { art: 'sling', carry: 'hip', len: 4, wood: '#eee6d4', hi: '#ffffff', band: '#3fc4dc', gem: '#ffd84a' },
    knuckles: { art: 'fist', carry: 'hip', style: 'wraps', c: '#efe4cc', lo: '#b8a88a', arm: 4 },
    brass: { art: 'fist', carry: 'hip', style: 'brass', c: '#f0c040', lo: '#9a6c18', hi: '#fff8c0' },
    gauntlets: { art: 'fist', carry: 'hip', style: 'plate', c: '#a8acb6', lo: '#5a5e68', hi: '#f0f4fa', arm: 6 },
    dockfists: { art: 'fist', carry: 'hip', style: 'hooks', c: '#e0953a', lo: '#8a4e18', hi: '#ffe0a0', arm: 2 },
  });

  // ================= an outfit =================
  // the eight ids, whoever sends them: anything that is not an id becomes an empty slot
  const row = (w) => SLOTS.map((_, i) => { const v = Array.isArray(w) && typeof w[i] === 'string' && (w[i].length < 32 || (window.FORGE && FORGE.parse(w[i]))) ? w[i] : null; if (v && window.FORGE) FORGE.ensure(v); return v; }); // a forged blade is made here from its id, also one that only a friend has
  const slotKind = (i) => (i < 3 ? 'weapon' : i > 5 ? 'acc' : SLOTS[i]);
  // the skin, hair and marks of a pirate, without anything that can be put on: clothes only ever come from the row of ids
  const OWN = ['skin', 'hair', 'hairColor', 'eye', 'face', 'scar', 'tattoo', 'beard', 'clothColor'], MINE = ['patch', 'earring', 'scarf'];
  function born(look) { const q = look && typeof look === 'object' ? look : {}, o = {}, L = (typeof CC !== 'undefined' && CC.LOOK) || null; for (const k of OWN) { const v = q[k], list = L && L[k]; if (typeof v === 'number') o[k] = Number.isInteger(v) && v >= 0 && v < 40 ? v : 0; else if (typeof v === 'string') o[k] = list && Array.isArray(list[0]) ? (list.some((e) => e[0] === v) ? v : list[0][0]) : v.slice(0, 16); } o.acc = MINE.includes(q.acc) ? q.acc : 'none'; o.mine = typeof q.acc === 'string' && OWNHAT[q.acc] ? q.acc : typeof q.mine === 'string' && OWNHAT[q.mine] ? q.mine : null; return o; }
  // the look of a pirate who wears these things. The old names (clothes, clothHex, pantsHex, acc…) stay in it for the bodies that dress themselves; hat = what is on the head by its old name
  function dress(look, wear, DB) {
    const o = born(look), w = row(wear), get = (i) => (w[i] && DB && DB[w[i]]) || null, body = get(4), legs = get(5), head = get(3); o.wear = w; o.clothes = 'vest'; o.hat = null;
    const B = LOOKS[w[4]], G = LOOKS[w[5]] || LINEN; if (body && body.sprite) { Object.assign(o, body.sprite); if (B && B.c) o.clothHex = B.c; if (B && B.trim) o.trimHex = B.trim; } else { o.clothes = 'wrap'; o.clothHex = '#3a2a1a'; }
    const coat = [w[6], w[7]].find((id) => id && LOOKS[id] && LOOKS[id].coat), C = coat && DB && DB[coat]; if (C && C.sprite) { const q = LOOKS[coat]; Object.assign(o, C.sprite); if (q.c) o.clothHex = q.c; if (q.trim) o.trimHex = q.trim; }
    if (legs && legs.sprite) Object.assign(o, legs.sprite); o.pantsHex = G.pants; o.bootsHex = G.boot && G.top < .9 ? G.boot : undefined;
    if (head && head.sprite) { const { acc, ...more } = head.sprite; Object.assign(o, more); o.hat = acc || null; } else if (!LOOKS[w[3]]) o.hat = o.mine; return o; }

  const FITS = new Map(), BY = new WeakMap(), OWNC = ['#2f4a7a', '#8a2a2a', '#3a6a3a', '#6a4a2a', '#2a2a30', '#d8d0b8', '#6a3a7a', '#a8782a'];
  const tones = (q, own) => { const c = q.c || own, dark = parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5), 16) < 170; return { ...q, c, d: shade(c, -.3), dd: shade(c, -.5), l: shade(c, dark ? .28 : .2) }; };
  // the leg in 24 pieces from the hip to the ankle: null = skin. near, dim = the leg on the other side, far = behind the body
  function legOf(q) {
    const N = 24, near = []; for (let i = 0; i < N; i++) { const t = (i + .5) / N; let c = q.pants;
      if (q.top <= t) c = t < q.top + .1 && q.cuff ? q.cuff : q.boot; else if (t >= q.hem) c = null; else if (q.roll && t >= q.hem - .12) c = q.roll; else if (q.fray && t >= q.hem - .07) c = q.fray; else if (q.plate && t >= q.from) c = q.plate[0]; else if (q.knee && Math.abs(t - .47) < .07) c = q.knee; else if (q.patch && Math.abs(t - .32) < .06) c = q.patch;
      if (q.strap && Math.abs(t - (q.top + .24)) < .04) c = q.strap; near.push(c); }
    const down = (k) => near.map((c) => c && shade(c, k)); return { ...q, near, dim: down(-.1), far: down(-.24) }; }
  // everything an outfit is made of, with its colours ready and every accessory in its place. Made once for every outfit and kept
  function of(look) {
    if (!look || !look.wear) return null; let O = BY.get(look); if (O) return O; const w = row(look.wear), own = OWNC[look.clothColor] || OWNC[0], mine = OWNHAT[look.mine] || null, key = w.join() + '/' + (look.clothColor | 0) + (mine ? '/' + look.mine : ''); O = FITS.get(key); if (O) { BY.set(look, O); return O; }
    const see = (i) => { const q = LOOKS[w[i]]; return q && q.slot === slotKind(i) ? q : null; }, coat = [see(6), see(7)].find((q) => q && q.coat) || null, under = coat && see(4) ? tones(see(4), own) : null, body = tones(coat || see(4) || BARE, own), hat = see(3) || mine, head = hat && tones(hat, own);
    const top = coat || see(4), second = top && (top.trim || top.lace || top.button || top.rope || top.stud || top.pad || top.hi) || null; // second = the other colour of what is on the chest: the edge that still tells one coat from another when a body has torn it or bleached it
    O = { key, wear: w, own, under, second, bare: !top, band: top && top.cut === 'wrap' ? top.base : null, body, legs: legOf(see(5) || LINEN), head, arms: [see(0), see(1), see(2)], extra: [], neck: [], chest: [], shoulder: [], ear: [], hip: [], hand: {}, eyes: [], mouth: [], gloves: [] };
    const other = { o: 'w', w: 'o' }, swords = O.arms.some((q) => q && q.carry === 'hip' && q.saya), hips = swords ? ['w', 'o'] : ['o', 'w'];
    for (const i of [6, 7]) { const q = see(i); if (!q || q.coat) continue; const L = O[q.at];
      if (!L) { const first = q.side || 'o'; O.extra.push({ q, side: O.extra.some((e) => e.q.at === q.at && e.side === first) ? (first === 'o' ? 'w' : 'o') : first, k: q.at === 'waist' ? .3 : .8 }); } // wear-acc.js
      else if (q.at === 'hand') { const h = O.hand.L ? 'R' : 'L'; O.hand[h] = q; } else if (q.at === 'hip') L.push({ q, side: hips[L.length] }); else if (q.side) L.push({ q, side: L.some((e) => e.side === q.side) ? other[q.side] : q.side }); else L.push(q); }
    for (const q of [see(4), coat, see(5)]) if (q && q.with) O.extra.push({ q: LOOKS[q.with], side: 'o', k: .5 }); // what comes sewn to a piece: a belt with its trousers, wristbands with their cape
    if (FITS.size > 200) FITS.clear(); FITS.set(key, O); BY.set(look, O); return O; }

  // ================= who may wear what =================
  // the host asks this about every change (game.js). own = the things a friend has shown the host, id -> how many. Returns the row that is allowed: what does not exist, does not fit or is not owned leaves its slot empty
  function allow(wear, DB, SL, own) {
    const left = own ? { ...own } : null, w = row(wear); return w.map((id, i) => { const d = id && Object.prototype.hasOwnProperty.call(DB, id) ? DB[id] : null, s = SL.find((q) => q.id === SLOTS[i]); if (!d || !s || !s.accepts.includes(d.cat) || (s.part && d.part !== s.part) || (s.kind && d.kind !== s.kind)) return null; if (left) { if (!(left[id] > 0)) return null; left[id]--; } return id; }); }
  // the small lights and sounds that some things carry around (treasure-art.js draws them)
  const aura = (wear, DB) => { const o = { glow: 0, bubbles: 0, rattle: 0 }; row(wear).forEach((id, i) => { const d = id && i > 2 && DB[id]; if (d) for (const k in o) o[k] = Math.max(o[k], d[k] || 0); }); return o; };
  // the icons of the clothes that take the colour you chose for your pirate
  const iconInk = (id, look) => { const q = LOOKS[id], own = OWNC[look && look.clothColor] || OWNC[0]; return !q || q.slot !== 'body' || q.c ? null : id === 'shirt' ? { d: own } : id === 'wraps' || id === 'rags' ? { e: own } : id === 'tunic' ? { c: own } : { c: own, d: shade(own, -.35) }; };
  const same = (a, b) => row(a).every((v, i) => v === row(b)[i]);
  // which of the three swords are in the hands, from the way of fighting: katana3 = all of them, katana2 = the first two
  const held = (kind) => (kind === 'katana3' ? 3 : kind === 'katana2' ? 2 : 1);
  // drawings that a look adds on top of its cut (look.deco): filled by wear-outfits.js, called by chunk.js
  const DECO = Object.create(null);
  return { DECO, SLOTS, NONE, LAYERS, LOOKS, BARE, LINEN, OWNHAT, START, first, row, born, dress, of, allow, aura, iconInk, same, held, slotKind, shade, mix };
})();
