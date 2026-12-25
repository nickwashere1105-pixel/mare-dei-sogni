// Mare dei Sogni: the ship on her way. Which harbour the gangplank leads to, what everybody sees and hears when she leaves, meets something large, or arrives. When and for how long is decided by the record of the ship (ship-core.js, ship.js): here only what this pirate notices of it.
'use strict';
window.VOYAGE = (() => {
  const S = SHIP, SH = CREWSHIP, SPOT = SHIPBERTH.SPOT, { max, min, round, floor, ceil } = Math, doc = () => SH.doc; let G = null, was = null, el = null, said = '';
  const play = (n) => SHIPFX.play(n), aboard = () => SH.isAboard(G.place().id), short = (id) => (S.PORTS[id] || { short: 'the sea' }).short, the = (n) => (/^(the|il|la|lo|le|i|gli|l’|l') ?/i.test(n) ? n : 'The ' + n);
  // the doors follow the ship: the gangplank leads to the harbour she lies in, and in a harbour without her there is nothing to climb
  function doors() { const d = doc(), out = PLACES.doorOf('deck-ramp'), P = SPOT[d.dock]; if (out) { out.open = !d.trip && !!P; if (P) { out.to = d.dock; out.at = P.way; } } for (const [id, q] of Object.entries(SPOT)) { const o = PLACES.doorOf(q.way); if (o) o.open = SHIPBERTH.here(id); } }
  // the record has changed: what is new about the voyage? first = it is another ship, or the game has just begun: nothing to tell
  function news(first) {
    const d = doc(), t = d.trip, w = was; was = { id: d.id, t0: t ? t.t0 : 0, king: t && t.king ? t.king.s : -1 }; doors(); if (!G || !w || first || w.id !== d.id) return; const here = G.place().id, on = aboard();
    if (!w.t0 && t) { if (on) { G.done('sail'); play('chain'); setTimeout(() => play('sail'), 500); G.banner(t.cruise ? 'Once around the archipelago' : 'To ' + short(t.to), 'gold', 2600); G.toast('The anchor is up. Everybody on board comes along.'); } else { if (here === t.from) play('sail'); G.toast(t.cruise ? `${the(d.name)} leaves for a cruise. She will be back at the same quay.` : `${the(d.name)} has set sail for ${short(t.to)}.`); } }
    else if (w.t0 && !t) { if (on) { play('bell'); play('chain'); G.banner(short(d.dock), 'gold', 2600); G.toast(`${S.PORTS[d.dock].name}. The gangplank is down.`); } else { if (here === d.dock) play('bell'); G.toast(`${the(d.name)} has reached ${short(d.dock)}.`); } }
    if (t && t.king && on) { if (w.king === 0 && t.king.s === 1) { play('roar'); G.shake(7); G.banner('A Sea King!', 'red', 2600); G.toast(here === 'ship-deck' ? 'It is holding the ship. Strike when it bites into the deck, or stand next to a cannon and press E.' : 'Something has taken hold of the ship. Everybody on deck!'); } if (w.king === 1 && t.king.s === 2 && !t.king.won) { play('splash'); G.toast('It has had enough of the taste of wood, and lets go.'); } }
  }
  // how far she is from her place in a harbour, in pixels, for whoever stands on the quay: she comes and goes along the pier. null = nowhere to be seen
  const OUT = 760; function slide(pl) { const t = doc().trip; if (!t) return doc().dock === pl ? 0 : null; const a = SHIPCORE.elapsed(t, SH.clock()), b = max(0, t.dur - a); if (t.from === pl && a < 14) { const x = a * a * 5; if (x < OUT) return -x; } if (t.to === pl && b < 14) { const x = b * b * 5; if (x < OUT) return x; } return null; }
  // the strip at the top of the screen, only for whoever is on board
  function strip() {
    const t = doc().trip, on = !!t && aboard() && !G.busy() && !(SHIPKING.beast && G.place().id === 'ship-deck'); /* the bar of the Sea King stands there */ if (!el) { el = document.createElement('div'); el.id = 'voyage'; document.querySelector('#hud').appendChild(el); } let h = ''; if (on) { const left = ceil(SH.secs), k = min(100, round((1 - SH.secs / t.dur) * 100)), hold = t.king && t.king.s === 1; h = `<b>${short(t.from)}</b><i><u style="left:${k}%"></u></i><b>${short(t.to)}</b><s>${hold ? 'held fast' : `${floor(left / 60)}:${String(left % 60).padStart(2, '0')}`}</s>`; }
    if (h !== said) { said = h; if (h) el.innerHTML = h; el.className = h ? (t.king && t.king.s === 1 ? 'on held' : 'on') : ''; }
  }
  let wait = 0; function tick(dt) { wait -= dt; if (wait > 0) return; wait = .25; strip(); }
  function init(lend) { G = lend; news(true); SH.on((what, more = {}) => { if (what === 'ship') news(more.first); }); }
  return { init, tick, slide, doors };
})();
