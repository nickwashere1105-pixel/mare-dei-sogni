// Mare dei Sogni — the main menu: what you see when the game is opened. New Journey (the character creator), Continue Journey (your saved pirates), Settings.
// It keeps nothing of its own: the pirates and their progress are read from the saves the game already makes ('mds.pirates.v2', 'mds.player', 'mds.save.v1'), and a saved pirate is only chosen, never changed.
'use strict';
window.START = (() => {
  const { make, figure, esc } = window.SCREENS, CC = window.CC, STYLES = CC.STYLE_GROUPS.flatMap((g) => g.styles);
  const S = make('start'), shade = S.el.querySelector('.shade');
  let view = 'main', on = false, shut = -1e9, list = [], picked = null, t0 = 0;

  const read = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const keyOf = (r) => r.created || r.name, isPirate = (r) => r && typeof r === 'object' && typeof r.name === 'string' && r.look && r.equipment;
  // one pirate is in 'mds.save.v1' at a time, the others were put aside under their own name (game.js)
  const saveOf = (r) => { const now = read('mds.save.v1'); return now && now.owner === keyOf(r) ? now : read('mds.save.v1:' + keyOf(r)); };
  function journeys() {
    const byKey = new Map(), ros = read('mds.pirates.v2'), cur = read('mds.player');
    for (const r of [...(Array.isArray(ros) ? ros : []), cur]) if (isPirate(r)) byKey.set(keyOf(r), r);
    const when = (j) => (j.save && +j.save.t) || Date.parse(j.rec.created) || 0;
    return [...byKey.values()].map((rec) => ({ rec, save: saveOf(rec) })).sort((a, b) => (cur && keyOf(b.rec) === keyOf(cur)) - (cur && keyOf(a.rec) === keyOf(cur)) || when(b) - when(a));
  }
  const nameIn = (L, id) => ((L || []).find((q) => q.id === id) || { name: '—' }).name;
  const berry = (n) => '฿' + Math.round(+n || 0).toLocaleString('en-US');
  const where = (sv) => { if (!sv) return 'Not set out yet'; const at = sv.at && sv.at.place; if (at === 'ship-deck') return 'Aboard the ship'; if (sv.pn) return sv.pn; if (!at || at === 'dawn') return 'Dawn Island'; return at === 'ship-deck' ? 'Aboard the ship' : /^sab/.test(at) ? 'Sabaody Archipelago' : 'On the road'; };
  const played = (sv) => (!sv ? 'Never' : sv.t ? new Date(+sv.t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Saved before this date was kept');
  const level = (j) => { try { return j.save && j.save.prog && j.save.prog.bought ? window.PROG.levelOf(j.save.prog) : j.rec.level || 1; } catch (e) { return j.rec.level || 1; } };
  const money = (j) => (j.save && j.save.inv && Number.isFinite(+j.save.inv.coins) ? +j.save.inv.coins : j.rec.coin || 0);
  const spriteOf = (j) => ({ gender: (j.rec.identity || {}).gender, body: (j.rec.identity || {}).body, age: (j.rec.identity || {}).age, race: j.rec.race, style: j.rec.style, look: (j.save && j.save.look) || j.rec.look });

  // ---- choosing ----
  function toLobby(j) {
    const rec = j.rec;
    try {
      const cur = read('mds.player'), ros = read('mds.pirates.v2') || [];
      for (const r of [cur, rec]) if (isPirate(r) && !ros.some((q) => keyOf(q) === keyOf(r))) ros.push(r); // whoever was chosen before stays in the list
      localStorage.setItem('mds.pirates.v2', JSON.stringify(ros));
      if (!j.save && !rec.voyage) rec.voyage = 'new'; // made, and never set out: the journey begins like any new one
      localStorage.setItem('mds.player', JSON.stringify(rec));
      sessionStorage.setItem('mds.lobby', '1');
    } catch (e) { picked = null; show('main'); return; }
    location.href = 'game.html';
  }

  const ACTS = {
    new: () => close(),
    cont: () => show('list'),
    settings: () => { location.href = 'game.html?settings'; },
    back: () => show(view === 'sheet' ? 'list' : 'main'),
    pick: (i) => { picked = list[+i]; show('sheet'); },
    go: () => picked && toLobby(picked),
  };
  const btn = (b, label, cls = '') => `<button class="b row ${cls}" data-b="${b}">${label}</button>`;
  const HTML = {
    main: () => `<h1>Mare<br>dei Sogni</h1><div class="sub">A One Piece fan game</div><div class="items"><button class="b" data-b="new">New Journey<small>Make a new pirate. Your saved ones stay as they are.</small></button><button class="b" data-b="cont">Continue Journey<small>${list.length ? `${list.length} saved pirate${list.length > 1 ? 's' : ''}` : 'No saved pirate yet'}</small></button><button class="b" data-b="settings">Settings<small>Controls, sound, camera, key hints</small></button></div><div class="foot"><span>Arrows and Enter · or the mouse · or a controller</span></div>`,
    list: () => `<div class="head"><h2>Continue Journey</h2><p class="lead">Choose your pirate.</p></div>${list.length ? `<div class="list">${list.map((j, i) => `<button class="b" data-b="pick" data-v="${i}"><canvas data-i="${i}" width="64" height="76"></canvas><div class="nm">${esc(j.rec.name)}<small>${esc(nameIn(CC.RACES, j.rec.race))} · ${esc(where(j.save))}</small></div><div class="kv"><span>Level <b>${level(j)}</b></span><span><b>${berry(money(j))}</b></span><span>Last played <b>${esc(played(j.save))}</b></span></div></button>`).join('')}</div><div class="btns">${btn('back', 'Back')}</div>` : `<div class="empty">You have no saved journey in this browser yet.</div><div class="btns">${btn('new', 'Start a New Journey', 'gold')}${btn('back', 'Back')}</div>`}`,
    sheet: () => {
      const j = picked, r = j.rec, sv = j.save || {}, row = (a, b) => `<div><span>${a}</span><b>${esc(b)}</b></div>`;
      return `<div class="head"><h2>${r.epithet ? `“${esc(r.epithet)}” ` : ''}${esc(r.name)}</h2><p class="lead">Is this your pirate?</p></div><div class="sheet"><canvas data-big width="80" height="95"></canvas><div class="kv">${row('Level', level(j))}${row('Race', nameIn(CC.RACES, r.race))}${row('Home', nameIn(CC.ORIGINS, r.origin))}${row('Past', nameIn(CC.BACKGROUNDS, r.background))}${row('Trade', nameIn(CC.PROFESSIONS, r.profession))}${row('Fighting style', nameIn(STYLES, r.style))}${row('Dream', nameIn(CC.DREAMS, r.dream))}${row('Berry', berry(money(j)))}${row('Bounty', berry(sv.bounty || r.bounty))}${row('Devil Fruit', sv.fruit ? sv.fruitName || 'Eaten' : 'None')}${row('Last place', where(j.save))}${row('Last played', played(j.save))}</div></div><div class="btns">${btn('go', 'To the crew lobby', 'gold')}${btn('back', 'Back')}</div>`;
    },
  };
  function portraits() { S.st.querySelectorAll('canvas[data-i]').forEach((c) => figure(c, spriteOf(list[+c.dataset.i]), t0)); const big = S.st.querySelector('canvas[data-big]'); if (big && picked) figure(big, spriteOf(picked), t0); }
  function show(v) {
    view = v; list = journeys(); if (v === 'sheet' && !picked) view = 'list';
    shade.classList.toggle('full', view !== 'main'); S.cur = 0; S.draw(HTML[view](), ACTS); portraits();
  }
  function open() { on = true; S.el.classList.remove('out'); S.el.hidden = false; S.fit(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); show('main'); }
  function close() { on = false; shut = performance.now(); S.el.classList.add('out'); setTimeout(() => { if (!on) S.el.hidden = true; }, 520); }

  // ---- keys and controller ----
  function act(a) {
    if (a === 'up' || a === 'left') S.move(-1); else if (a === 'down' || a === 'right') S.move(1); else if (a === 'ok') S.ok(); else if (a === 'back' && view !== 'main') ACTS.back();
  }
  addEventListener('keydown', (e) => {
    if (!on) return; const a = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', Tab: e.shiftKey ? 'up' : 'down' }[e.key];
    if (a) { e.preventDefault(); act(a); }
  });
  const held = {};
  function frame(now) {
    requestAnimationFrame(frame); if (!on) return;
    const p = navigator.getGamepads && [...navigator.getGamepads()].find(Boolean);
    if (p) { const ax = p.axes[1] || 0, B = { ok: p.buttons[0], back: p.buttons[1], up: p.buttons[12] || {}, down: p.buttons[13] || {} }; for (const [a, b] of Object.entries(B)) { const v = !!(b && b.pressed) || (a === 'up' && ax < -0.6) || (a === 'down' && ax > 0.6); if (v && !held[a]) act(a); held[a] = v; } }
    if (now - t0 > 120) { t0 = now; portraits(); }
  }
  requestAnimationFrame(frame);
  addEventListener('pageshow', (e) => { if (e.persisted && on) show('main'); }); // back from the game with the browser's Back button
  open();
  return { open, close, show, journeys, get on() { return on || performance.now() - shut < 250; } };
})();
