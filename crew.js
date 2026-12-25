// Mare dei Sogni: who is where. In a room everybody goes where they want; the host keeps this book, wherever the host's own pirate is.
// For every place where somebody is, one of them is its keeper: the machine that runs the enemies there. Nothing here knows about pictures, enemies or messages, so tests can read it alone.
'use strict';
window.CREW = (() => {
  // numbers of the room: the host is 0, the guests 1, 2, 3… A place is the id of places.js, null = on the way between two of them
  function book() {
    const who = new Map(), keep = new Map(); let n = 0;
    const at = (id) => (who.has(id) ? who.get(id).at : null), here = (pl) => (pl == null ? [] : [...who].filter(([, q]) => q.at === pl).sort((a, b) => a[1].n - b[1].n).map(([id]) => id)), keeper = (pl) => (keep.has(pl) ? keep.get(pl) : null);
    // whoever keeps a place goes on as long as they are there; then it is the turn of the one who has been there the longest. not = somebody who does not answer: only if nobody else is there
    function settle(pl, not = null) { const L = here(pl), cur = keeper(pl); if (!L.length) { keep.delete(pl); return; } if (cur != null && cur !== not && L.includes(cur)) return; const next = L.find((id) => id !== not); keep.set(pl, next == null ? L[0] : next); }
    return {
      at, here, keeper, places: () => [...new Set([...who.values()].map((q) => q.at).filter((v) => v != null))], ids: () => [...who.keys()],
      // somebody goes from one place to another. Returns the places where something changed. Being in two places at once cannot happen: there is only one line for each pirate
      move(id, pl) { const was = at(id); if (who.has(id) && was === pl) return pl == null ? [] : [pl]; who.set(id, { at: pl, n: ++n }); const L = [was, pl].filter((v) => v != null); L.forEach((v) => settle(v)); return L; },
      leave(id) { const was = at(id); who.delete(id); if (was == null) return []; settle(was); return [was]; },
      pass(pl) { const was = keeper(pl); settle(pl, was); return keeper(pl) !== was; }, // the keeper has gone silent: somebody else goes on
      clear() { who.clear(); keep.clear(); n = 0; },
    };
  }
  return { book };
})();
