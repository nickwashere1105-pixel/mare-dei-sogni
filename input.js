// Mare dei Sogni — centralized input: every gameplay system reads actions from here, never raw keys.
'use strict';
window.INPUT = (() => {
  // kb = keyboard/mouse code, pad = gamepad button code. '' = unassigned. fixed = cannot be rebound.
  const ACTIONS = [
    { id: 'up', label: 'Move Up', group: 'Movement', kb: 'KeyW' },
    { id: 'down', label: 'Move Down', group: 'Movement', kb: 'KeyS' },
    { id: 'left', label: 'Move Left', group: 'Movement', kb: 'KeyA' },
    { id: 'right', label: 'Move Right', group: 'Movement', kb: 'KeyD' },
    { id: 'walk', label: 'Walk (hold)', group: 'Movement', kb: 'ControlLeft', note: 'Controller: tilt the stick gently.' },
    { id: 'sprint', label: 'Sprint (hold)', group: 'Movement', kb: 'ShiftLeft', pad: 'Pad4' },
    { id: 'dodge', label: 'Dodge / Roll', group: 'Movement', kb: 'Space', pad: 'Pad1' },
    { id: 'jump', label: 'Jump (Gear 5, Leopard, Tremor, Seiryu)', group: 'Movement', kb: '', pad: '', note: 'Dodge while sprinting also jumps, so this key is optional.' },
    { id: 'light', label: 'Light Attack', group: 'Combat', kb: 'Mouse0', pad: 'Pad2' },
    { id: 'heavy', label: 'Heavy Attack (hold to charge)', group: 'Combat', kb: 'Mouse2', pad: 'Pad3' },
    { id: 'block', label: 'Block (hold) / Parry (tap)', group: 'Combat', kb: 'KeyQ', pad: 'Pad6', note: 'Tap just before a hit lands to parry.' },
    { id: 'lock', label: 'Lock-on Target (toggle)', group: 'Combat', kb: 'Mouse1', pad: 'Pad11' },
    { id: 'targetNext', label: 'Switch Target (next)', group: 'Combat', kb: 'WheelDown', share: 'cycleNext', note: 'Shared with Cycle Weapon: switches target while locked on.' },
    { id: 'targetPrev', label: 'Switch Target (previous)', group: 'Combat', kb: 'WheelUp', share: 'cyclePrev', note: 'Shared with Cycle Weapon: switches target while locked on.' },
    { id: 'skill', label: 'Weapon Skill', group: 'Combat', kb: 'KeyF', pad: 'Pad7' },
    { id: 'skill2', label: 'Weapon Skill 2 (named swords)', group: 'Combat', kb: 'KeyY', pad: '' },
    { id: 'styletech', label: 'Style Technique (with a weapon in hand)', group: 'Combat', kb: 'KeyU', pad: '' },
    { id: 'fruit1', label: 'Devil Fruit: ability 1', group: 'Combat', kb: 'KeyZ', pad: 'PadFn2' },
    { id: 'fruit2', label: 'Devil Fruit: ability 2', group: 'Combat', kb: 'KeyX', pad: 'PadFn3' },
    { id: 'fruit3', label: 'Devil Fruit: ability 3', group: 'Combat', kb: 'KeyC', pad: 'PadFn1' },
    { id: 'gear', label: 'Transform · Gear: tap = on / off, hold = choose · ROOM', group: 'Combat', kb: 'KeyG', pad: 'PadFn4' },
    { id: 'tech', label: 'Gear 5: next set · Leopard, Tremor, Seiryu: hands or weapon', group: 'Combat', kb: 'Tab', pad: 'PadFn15' },
    { id: 'flame', label: 'Racial Flame (Lunarian, Seraphim)', group: 'Combat', kb: 'KeyH', pad: 'PadFn0' },
    { id: 'haki', label: 'Haki', group: 'Combat', kb: 'KeyV', pad: 'Pad10', note: 'Learned on the Haki tree. Press to harden, press again for the Haki of the Supreme King.' },
    { id: 'heal', label: 'Use Quick Item (healing etc.)', group: 'Combat', kb: 'KeyR', pad: 'Pad12' },
    { id: 'quickNext', label: 'Next Quick Slot', group: 'Combat', kb: 'KeyT', pad: 'Pad13' },
    { id: 'quick1', label: 'Use Quick Slot 1', group: 'Combat', kb: 'Digit1' },
    { id: 'quick2', label: 'Use Quick Slot 2', group: 'Combat', kb: 'Digit2' },
    { id: 'quick3', label: 'Use Quick Slot 3', group: 'Combat', kb: 'Digit3' },
    { id: 'quick4', label: 'Use Quick Slot 4', group: 'Combat', kb: 'Digit4' },
    { id: 'interact', label: 'Interact', group: 'Interaction', kb: 'KeyE', pad: 'Pad0' },
    { id: 'inventory', label: 'Open Inventory', group: 'Inventory and Menus', kb: 'KeyI', pad: 'Pad8' },
    { id: 'character', label: 'Character / Attributes', group: 'Inventory and Menus', kb: 'KeyK' },
    { id: 'hakitree', label: 'Haki Tree', group: 'Inventory and Menus', kb: 'KeyN' },
    { id: 'equipment', label: 'Equipment', group: 'Inventory and Menus', kb: 'KeyB' },
    { id: 'map', label: 'Map', group: 'Inventory and Menus', kb: 'KeyM' },
    { id: 'quests', label: 'Quest Log', group: 'Inventory and Menus', kb: 'KeyJ' },
    { id: 'pause', label: 'Pause Menu', group: 'Inventory and Menus', kb: 'Escape', pad: 'Pad9' },
    { id: 'cycleNext', label: 'Cycle Weapon (next)', group: 'Inventory and Menus', kb: 'WheelDown', pad: 'Pad15', share: 'targetNext' },
    { id: 'cyclePrev', label: 'Cycle Weapon (previous)', group: 'Inventory and Menus', kb: 'WheelUp', pad: 'Pad14', share: 'targetPrev' },
  ];
  const FIXED_PAD = [['Left Stick', 'Move (gentle tilt = walk)'], ['Right Stick ← →', 'Switch target while locked on'], ['D-pad / Left Stick', 'Navigate menus'], ['A / B', 'Confirm / Back in menus'], ['Hold RB', 'Then A, B, X, Y or LB: Devil Fruit, flame and Gear']];
  const KEY = 'mds.controls.v1', PREV = 'mds.controls.prev.v1';
  const defaults = () => Object.fromEntries(ACTIONS.map((a) => [a.id, { kb: a.kb || '', pad: a.pad || '' }]));
  let binds = defaults();
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) for (const k in s) if (binds[k]) binds[k] = { ...binds[k], ...s[k] };
    // Z X C now belong to the Devil Fruit: controls saved before that move the two old actions, unless they were changed by hand
    if (s && !s.fruit1) { if (binds.quickNext.kb === 'KeyX') binds.quickNext.kb = 'KeyT'; if (binds.character.kb === 'KeyC') binds.character.kb = 'KeyK'; } } catch (e) {}

  const held = new Set(); let pressed = new Set(), released = new Set(), pcount = {};
  const pressT = {};
  let device = 'kb', listeners = [], capture = null, mouse = { x: 0, y: 0 };
  const padCode = {}; // which code each held button sent (RB changes the face buttons)
  let padPrev = {}, padAxes = [0, 0, 0, 0], rsLatch = 0;
  const setDevice = (d) => { if (device !== d) { device = d; listeners.forEach((f) => f(d)); } };

  function down(code) { if (capture) { const c = capture; capture = null; c(code); return true; } if (!held.has(code)) { held.add(code); pressed.add(code); pcount[code] = (pcount[code] || 0) + 1; pressT[code] = performance.now(); } return false; }
  function up(code) { if (held.has(code)) { held.delete(code); released.add(code); } }

  addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT')) return;
    setDevice('kb'); if (e.repeat) { if (!capture) e.preventDefault(); return; }
    if (capture) { e.preventDefault(); down(e.code); return; }
    if (['Space', 'Enter', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Escape'].includes(e.code) || e.code.startsWith('Key') || e.code.startsWith('Shift') || e.code.startsWith('Control')) e.preventDefault();
    down(e.code);
  });
  addEventListener('keyup', (e) => up(e.code));
  addEventListener('blur', () => { held.forEach((c) => released.add(c)); held.clear(); });
  // Ctrl (walk) with W (up) is also how browsers close a page, and a page cannot forbid it: it can only ask first
  addEventListener('beforeunload', (e) => { if (held.has('ControlLeft') || held.has('ControlRight')) { e.preventDefault(); e.returnValue = ''; } });
  addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; });
  addEventListener('mousedown', (e) => {
    setDevice('kb');
    if (e.target.closest && e.target.closest('button, .ui-click, [data-act]') && !capture) return; // UI clicks are not attacks
    if (e.button === 1) e.preventDefault();
    if (down('Mouse' + e.button)) e.preventDefault();
  });
  addEventListener('mouseup', (e) => up('Mouse' + e.button));
  addEventListener('contextmenu', (e) => e.preventDefault());
  addEventListener('wheel', (e) => {
    setDevice('kb'); e.preventDefault();
    const c = e.deltaY > 0 ? 'WheelDown' : 'WheelUp';
    if (capture) { down(c); return; }
    pressed.add(c); released.add(c);
  }, { passive: false });

  function pollPad() {
    const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
    const p = pads[0]; if (!p) return;
    p.buttons.forEach((b, i) => {
      const v = b.pressed || b.value > 0.5;
      if (v && !padPrev[i]) { setDevice('pad'); const code = (i < 5 || i === 15) && padPrev[5] ? 'PadFn' + i : 'Pad' + i; padCode[i] = code; down(code); }
      if (!v && padPrev[i]) up(padCode[i] || 'Pad' + i);
      padPrev[i] = v;
    });
    padAxes = [p.axes[0] || 0, p.axes[1] || 0, p.axes[2] || 0, p.axes[3] || 0];
    if (Math.hypot(padAxes[0], padAxes[1]) > 0.35) setDevice('pad');
    // right stick flick = switch target
    if (Math.abs(padAxes[2]) > 0.7) { if (!rsLatch) { rsLatch = 1; const c = padAxes[2] > 0 ? 'RSRight' : 'RSLeft'; pressed.add(c); released.add(c); setDevice('pad'); } } else rsLatch = 0;
    // left stick as menu navigation
    const dirs = [['LSUp', padAxes[1] < -0.6], ['LSDown', padAxes[1] > 0.6], ['LSLeft', padAxes[0] < -0.6], ['LSRight', padAxes[0] > 0.6]];
    for (const [c, on] of dirs) { if (on && !held.has(c)) down(c); if (!on && held.has(c)) up(c); }
  }

  const codesOf = (id) => { const b = binds[id]; const out = []; if (b.kb) out.push(b.kb); if (b.pad) out.push(b.pad); if (id === 'targetNext') out.push('RSRight'); if (id === 'targetPrev') out.push('RSLeft'); return out; };
  const api = {
    muted: false, // online with a menu open: the pirate gets no input, menus still do
    ACTIONS, FIXED_PAD,
    get device() { return device; }, onDevice(f) { listeners.push(f); },
    get binds() { return binds; },
    poll: pollPad,
    endFrame() { pressed = new Set(); released = new Set(); pcount = {}; },
    down: (id) => !api.muted && codesOf(id).some((c) => held.has(c)),
    pressed: (id) => !api.muted && codesOf(id).some((c) => pressed.has(c)),
    released: (id) => !api.muted && codesOf(id).some((c) => released.has(c)),
    heldFor: (id) => { let t = 0; for (const c of codesOf(id)) if (held.has(c)) t = Math.max(t, performance.now() - pressT[c]); return t / 1000; },
    rawPressed: (c) => pressed.has(c),
    // menu navigation (fixed keys so a bad binding can never lock you out of menus)
    nav: () => {
      const c = (...k) => k.reduce((n, x) => n + (pcount[x] || 0), 0);
      return {
        up: c('ArrowUp', 'KeyW', 'Pad12', 'LSUp'), down: c('ArrowDown', 'KeyS', 'Pad13', 'LSDown'),
        left: c('ArrowLeft', 'KeyA', 'Pad14', 'LSLeft'), right: c('ArrowRight', 'KeyD', 'Pad15', 'LSRight'),
        ok: c('Enter', 'Space', 'Pad0'), back: c('Escape', 'Backspace', 'Pad1'), tabL: c('KeyQ', 'Pad4'), tabR: c('KeyE', 'Pad5'),
      };
    },

    move() {
      if (api.muted) return { x: 0, y: 0, mag: 0 };
      let x = 0, y = 0;
      if (api.down('left')) x -= 1; if (api.down('right')) x += 1; if (api.down('up')) y -= 1; if (api.down('down')) y += 1;
      let mag = Math.hypot(x, y);
      if (mag) return { x: x / mag, y: y / mag, mag: api.down('walk') ? 0.45 : 1 };
      const ax = padAxes[0], ay = padAxes[1]; mag = Math.hypot(ax, ay);
      if (mag < 0.2) return { x: 0, y: 0, mag: 0 };
      return { x: ax / mag, y: ay / mag, mag: mag < 0.65 ? 0.45 : 1 };
    },
    mouse,
    // rebinding
    capture(fn) { capture = fn; }, cancelCapture() { capture = null; }, get capturing() { return !!capture; },
    save(b) { try { localStorage.setItem(PREV, JSON.stringify(binds)); } catch (e) {} binds = JSON.parse(JSON.stringify(b)); try { localStorage.setItem(KEY, JSON.stringify(binds)); } catch (e) {} },
    previous() { try { return JSON.parse(localStorage.getItem(PREV)); } catch (e) { return null; } },
    defaults,
    conflicts(b, id, slot, code) {
      if (!code) return [];
      const me = ACTIONS.find((a) => a.id === id);
      return ACTIONS.filter((a) => a.id !== id && b[a.id][slot] === code && a.id !== me.share).map((a) => a.label);
    },
    // human labels
    name(code) {
      if (!code) return '—';
      const M = { Mouse0: 'LMB', Mouse1: 'Middle Mouse', Mouse2: 'RMB', Mouse3: 'Mouse 4', Mouse4: 'Mouse 5', WheelUp: 'Wheel Up', WheelDown: 'Wheel Down', Space: 'Space', ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl', AltLeft: 'L-Alt', Escape: 'Esc', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
        PadFn0: 'RB+A', PadFn1: 'RB+B', PadFn2: 'RB+X', PadFn3: 'RB+Y', PadFn4: 'RB+LB', PadFn15: 'RB+D-Right', Pad0: 'A', Pad1: 'B', Pad2: 'X', Pad3: 'Y', Pad4: 'LB', Pad5: 'RB', Pad6: 'LT', Pad7: 'RT', Pad8: 'View', Pad9: 'Menu', Pad10: 'LS', Pad11: 'RS', Pad12: 'D-Up', Pad13: 'D-Down', Pad14: 'D-Left', Pad15: 'D-Right' };
      if (M[code]) return M[code];
      if (code.startsWith('Key')) return code.slice(3);
      if (code.startsWith('Digit')) return code.slice(5);
      return code;
    },
    // HTML prompt for the current device
    prompt(id, text) {
      const b = binds[id], pad = device === 'pad';
      const code = pad ? (b.pad || (id === 'targetNext' ? 'RSRight' : '')) : b.kb;
      if (!code) return '';
      const n = code === 'RSRight' ? 'RS →' : api.name(code);
      const cls = pad ? 'pad pad-' + n.replace(/[^A-Za-z]/g, '') : 'key';
      return `<span class="pr"><span class="${cls}">${n}</span>${text}</span>`;
    },
  };
  return api;
})();
