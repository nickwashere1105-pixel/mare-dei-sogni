// Mare dei Sogni — the crew lobby: between the pirate and the journey. Alone, or with a crew of up to five in one room (the same rooms as ever: net.js and the CO-OP part of game.js).
// The host starts, when everybody who is in is ready. Then all of them stand aboard the ship. Nothing of a pirate is kept here: only who is ready.
// Messages: k 'lob' — guest to host { ready } · host to guests { ready: { id: true } } · { go } the journey begins · { late } the crew is already sailing.
'use strict';
window.LOBBY = (() => {
  const esc = window.SCREENS.esc;
  let G = null, S = null, on = false, mode = 'choose', ready = new Map(), note = '', code = '', said = '', t0 = 0;
  const flag = (v) => { try { if (v) sessionStorage.setItem('mds.lobby', '1'); else sessionStorage.removeItem('mds.lobby'); } catch (e) {} };
  const max = 5;

  function init(api) { G = api; }
  function open(m) {
    if (!S) S = window.SCREENS.make('lobby', true);
    on = true; flag(true); said = ''; S.cur = 0; ready = new Map(); note = ''; mode = m || (G.NET.online || G.hosting() ? 'room' : 'choose'); S.el.classList.remove('out'); S.el.hidden = false; S.fit(); document.body.classList.remove('boarding'); render();
  }
  function close() { if (!on) return; on = false; flag(false); S.el.classList.add('out'); setTimeout(() => { if (!on) S.el.hidden = true; }, 520); }

  // ---- who is in ----
  const N = () => G.NET;
  function crew() {
    const me = { id: N().online ? N().id : 0, me: true, host: !N().isGuest, name: G.name, sprite: G.sprite() };
    const others = G.mates().map(([id, q]) => ({ id: G.wire(id), me: false, host: !!q.host, name: q.name, sprite: q.sprite }));
    return [me, ...others].sort((a, b) => (b.host - a.host) || (a.id - b.id)).map((q) => ({ ...q, ready: q.host || !!ready.get(q.id) }));
  }
  const allReady = () => crew().every((q) => q.ready);

  // ---- the host keeps who is ready ----
  const tellAll = () => { if (N().isHost) N().all({ k: 'lob', ready: Object.fromEntries(ready) }); };
  function joined(id) { if (on && mode === 'room') { ready.set(id, false); tellAll(); render(); } else N().send(id, { k: 'lob', late: 1 }); }
  function left(id) { if (!N().isHost) return; ready.delete(id); tellAll(); if (on) render(); }
  function message(from, m) {
    if (N().isHost) { if (on && typeof m.ready === 'number') { ready.set(from, !!m.ready); tellAll(); render(); } return; }
    if (from !== 0) return;
    if (m.go) { if (on) begin(); return; }
    if (m.late) { if (on) { close(); G.late(); } return; }
    if (on && m.ready && typeof m.ready === 'object') { ready = new Map(Object.entries(m.ready).slice(0, max).map(([k, v]) => [+k, !!v])); mode = 'room'; render(); }
  }
  // the room has gone. again = the line dropped and the game is knocking again by itself
  function ended(why, again) { if (!on) return; ready = new Map(); mode = again ? 'room' : 'choose'; note = again ? 'Connection lost. Getting back into the room…' : why || ''; S.cur = 0; said = ''; render(); }

  // ---- what can be done ----
  function begin() { close(); G.start(); }
  const ACTS = {
    solo: () => { mode = 'solo'; note = ''; S.cur = 0; render(); },
    open: async () => { mode = 'room'; note = ''; S.cur = 0; const p = G.goHost(); render(); await p; if (!N().online) { mode = 'choose'; note = G.netNote() || 'The room could not be opened.'; } S.cur = 0; if (on) render(); },
    join: async () => { const i = S.st.querySelector('#lobcode'); code = N().cleanCode(i ? i.value : code); if (!code) { note = 'Write the code of the room first.'; render(); return; } note = ''; mode = 'room'; S.cur = 0; const p = G.goJoin(code); render(); await p; if (!N().online) { mode = 'choose'; note = G.netNote() || 'The room could not be reached.'; } S.cur = 0; if (on) render(); },
    cancel: () => { G.leave(); mode = 'choose'; note = ''; S.cur = 0; render(); },
    leave: () => { const was = N().online; G.leave(); mode = 'choose'; ready = new Map(); note = ''; S.cur = 0; if (!was) render(); else render(); },
    back: () => { mode = 'choose'; note = ''; S.cur = 0; render(); },
    home: () => { G.leave(); flag(false); G.home(); },
    link: () => G.copy(N().link(), 'Link copied. Send it to your crew.'),
    code: () => G.copy(N().code, 'Code copied.'),
    ready: () => { const v = !ready.get(N().id); ready.set(N().id, v); N().send(0, { k: 'lob', ready: v ? 1 : 0 }); render(); },
    start: () => {
      if (mode === 'solo') return begin();
      if (!N().isHost || !allReady()) return;
      begin(); N().all({ k: 'lob', go: 1 }); // the ship is put where the journey begins first, so that the crew gets her that way
    },
  };

  // ---- the screen ----
  const btn = (b, label, cls = '') => `<button class="b row ${cls}" data-b="${b}">${label}</button>`;
  function cards(list) {
    return `<div class="slots">${Array.from({ length: max }, (_, i) => { const q = list[i]; if (!q) return '<div class="card open">Open slot</div>'; return `<div class="card full"><div class="tag">${q.host ? 'Host' : ''}${q.me ? (q.host ? ' · you' : 'You') : ''}</div><canvas data-i="${i}" width="64" height="76"></canvas><div class="nm">${esc(q.name)}</div><div class="rd${q.ready ? ' on' : ''}">${q.ready ? 'Ready' : 'Not ready'}</div></div>`; }).join('')}</div>`;
  }
  function view() {
    const net = N();
    if (mode === 'choose') return `<div class="head"><h2>Crew Lobby</h2><p class="lead">Who sails with ${esc(G.name)}?</p></div><div class="choose"><button class="b" data-b="solo">Play Alone<small>A private journey: you can set out at once.</small></button><button class="b" data-b="open">Let Other Pirates Join<small>Open a room for a crew of up to ${max}. You are the host.</small></button><label><input id="lobcode" maxlength="${net.CODE_LEN}" value="${esc(code)}" autocomplete="off" spellcheck="false" placeholder="CODE" aria-label="Room code">${btn('join', 'Join a crew')}</label></div>${note ? `<div class="note">${esc(note)}</div>` : ''}<div class="btns">${btn('home', 'Main Menu')}</div>`;
    if (mode === 'solo') return `<div class="head"><h2>Crew Lobby</h2><p class="lead">A private journey.</p></div>${cards([{ me: true, host: true, ready: true, name: G.name, sprite: G.sprite() }])}<div class="btns">${btn('start', 'Start Journey', 'gold')}${btn('back', 'Back')}</div>`;
    if (!net.online) return `<div class="head"><h2>Crew Lobby</h2></div><div class="note" style="bottom:520px">${esc(note || (G.hosting() ? 'Opening your room again…' : 'Looking for the room…'))}</div><div class="btns">${btn('cancel', 'Cancel')}</div>`;
    const list = crew(), me = list.find((q) => q.me), waiting = list.filter((q) => !q.ready).length;
    const line = net.isHost ? (waiting ? `Waiting for ${waiting} pirate${waiting > 1 ? 's' : ''} to be ready.` : list.length > 1 ? 'Everybody is ready.' : 'Send the code to your crew, or start whenever you like.') : me.ready ? 'You are ready. The host starts the journey.' : 'Say when you are ready.';
    return `<div class="head"><h2>Crew Lobby</h2><p class="lead">${net.isHost ? 'Your crew meets here.' : 'You are aboard with this crew.'} ${list.length} of ${max} pirates.</p></div><div class="code"><small>Room code</small><b>${esc(net.code)}</b></div>${cards(list)}<div class="note">${esc(note || line)}</div><div class="btns">${net.isHost ? btn('start', 'Start Journey', allReady() ? 'gold' : 'dis') : btn('ready', me.ready ? 'Not Ready' : 'Ready', 'gold')}${btn('link', 'Copy invite link')}${btn('code', 'Copy code')}${btn('leave', net.isHost ? 'Close the room' : 'Leave')}</div>`;
  }
  function render() {
    if (!on) return; const html = view(); if (html === said) return; said = html;
    const typed = document.activeElement && document.activeElement.id === 'lobcode';
    S.draw(html, ACTS);
    const i = S.st.querySelector('#lobcode'); if (i) { i.oninput = () => { i.value = N().cleanCode(i.value); code = i.value; said = view(); }; i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); ACTS.join(); } if (e.key === 'Escape') i.blur(); }; if (typed) i.focus(); }
    portraits();
  }
  function portraits() { const list = mode === 'solo' ? [{ sprite: G.sprite() }] : crew(); S.st.querySelectorAll('canvas[data-i]').forEach((c) => { const q = list[+c.dataset.i]; if (q) window.SCREENS.figure(c, q.sprite, t0); }); }
  // called every frame by game.js while the lobby is in front. nav = what the keys or the controller asked for
  function tick(nav, now) {
    render(); // only when something changed: names, ready, who is in
    if (now - t0 > 90) { t0 = now; portraits(); }
    if (nav.up || nav.left) S.move(-1); else if (nav.down || nav.right) S.move(1);
    else if (nav.ok) S.ok();
    else if (nav.back) { if (mode === 'solo') ACTS.back(); }
  }
  return { init, open, close, tick, render, joined, left, message, ended, get on() { return on; } };
})();
