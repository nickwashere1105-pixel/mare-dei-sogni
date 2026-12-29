// Mare dei Sogni: places. What a place is, what the ground is made of, and the doors between places.
// Only rules and data live here. What happens on screen when you travel is in game.js, section PLACES.
'use strict';
window.PLACES = (() => {
  const TS = 16, { floor, hypot, sign, max, ceil, abs } = Math;

  // ================= the ground =================
  // walk = you can stand on it · water = it is sea · swim = it can be swum without a Devil Fruit · wall = solid: stops bodies, shots and blows
  // stair = the way up (n, s, e, w): it joins its own level with the next one. 0-4 are the grounds of Dawn Island: never change them
  const TILES = [
    { name: 'deep water', water: 1 }, { name: 'shallows', water: 1, swim: 1 }, { name: 'sand', walk: 1 }, { name: 'grass', walk: 1 }, { name: 'dark grass', walk: 1 },
    { name: 'floor', walk: 1 }, { name: 'bridge', walk: 1 }, { name: 'gap' }, { name: 'wall', wall: 1 },
    { name: 'stairs north', walk: 1, stair: 'n' }, { name: 'stairs south', walk: 1, stair: 's' }, { name: 'stairs east', walk: 1, stair: 'e' }, { name: 'stairs west', walk: 1, stair: 'w' },
    { name: 'root', low: 1 }, { name: 'deck', walk: 1 }, { name: 'street', walk: 1 }, { name: 'building', wall: 1 }, { name: 'trunk', wall: 1 }, { name: 'hull', low: 1 }, // low = it stops the feet, not the eyes, the shots or the blows
  ];
  const T = { DEEP: 0, SHALLOW: 1, SAND: 2, GRASS: 3, DARK: 4, FLOOR: 5, BRIDGE: 6, GAP: 7, WALL: 8, STAIR_N: 9, STAIR_S: 10, STAIR_E: 11, STAIR_W: 12, ROOT: 13, DECK: 14, STREET: 15, BLOCK: 16, TRUNK: 17, HULL: 18 };
  const UP = { n: [0, -1], s: [0, 1], e: [1, 0], w: [-1, 0] }, TOP = 3; // height levels go from 0 to 3
  const cell = (P, px, py) => { const x = floor(px / TS), y = floor(py / TS); return x < 0 || y < 0 || x >= P.w || y >= P.h ? -1 : y * P.w + x; };
  const kindAt = (P, px, py) => { const i = cell(P, px, py); return i < 0 ? 0 : P.tiles[i]; }; // outside the map it is deep water
  const tile = (P, px, py) => TILES[kindAt(P, px, py)] || TILES[0];
  const levelAt = (P, px, py) => { const i = cell(P, px, py); return i < 0 || !P.high ? 0 : P.high[i]; };
  const stands = (t, swim) => !!(t.walk || (swim && t.swim));

  // one step from a tile to a tile next to it (or to itself). Levels only meet on stairs, and stairs are entered from their two ends, never from the side
  function join(P, ax, ay, bx, by, swim) {
    const b = tile(P, bx, by); if (!stands(b, swim)) return false; if (!P.high) return true;
    const a = tile(P, ax, ay), i = cell(P, ax, ay), j = cell(P, bx, by); if (i === j) return true;
    const la = P.high[i] || 0, lb = P.high[j] || 0, dx = sign(floor(bx / TS) - floor(ax / TS)), dy = sign(floor(by / TS) - floor(ay / TS));
    if (!a.stair && !b.stair) return la === lb;
    if (a.stair && b.stair) { if (a.stair !== b.stair) return false; const u = UP[a.stair], along = dx * u[0] + dy * u[1]; return along ? lb === la + along : la === lb; }
    const s = a.stair ? a : b, l = a.stair ? la : lb, o = a.stair ? lb : la, u = UP[s.stair], along = (dx * u[0] + dy * u[1]) * (a.stair ? 1 : -1); // from the stairs toward the flat ground: 1 = off the top, -1 = off the foot
    return along > 0 ? o === l + 1 : along < 0 ? o === l : false;
  }
  // the whole way in a straight line, tile after tile. Returns how much of it is free, 0-1
  function reach(P, ax, ay, bx, by, swim) {
    const n = max(1, ceil(hypot(bx - ax, by - ay) / 4)); let x = ax, y = ay;
    for (let i = 1; i <= n; i++) { const X = ax + (bx - ax) * i / n, Y = ay + (by - ay) * i / n; if (!join(P, x, y, X, Y, swim) && !(floor(x / TS) !== floor(X / TS) && floor(y / TS) !== floor(Y / TS) && ((join(P, x, y, X, y, swim) && join(P, X, y, X, Y, swim)) || (join(P, x, y, x, Y, swim) && join(P, x, Y, X, Y, swim))))) return (i - 1) / n; x = X; y = Y; }
    return 1;
  }
  // can a body of radius r stand here, coming from (ax, ay)? The four points are the ones game.js has always used
  const POINTS = [[-1, 0], [1, 0], [0, -.6], [0, .4]];
  const body = (P, ax, ay, x, y, r, swim) => reach(P, ax, ay, x, y, swim) === 1 && POINTS.every(([a, b]) => join(P, x, y, x + a * r, y + b * r, swim));
  // no wall between two points
  function clear(P, ax, ay, bx, by) { if (!P.walls) return true; const n = max(1, ceil(hypot(bx - ax, by - ay) / 5)); for (let i = 1; i < n; i++) if (tile(P, ax + (bx - ax) * i / n, ay + (by - ay) * i / n).wall) return false; return true; }
  // the free spot nearest to (x, y): never in a wall, in the sea, on the edge of a platform, inside an object
  function settle(P, x, y, r = 6) {
    const free = (X, Y) => stands(tile(P, X, Y)) && body(P, X, Y, X, Y, r) && P.obstacles.every((o) => hypot(X - o.x, (Y - o.y) * 1.4) >= r + o.r);
    if (free(x, y)) return { x, y }; for (let d = 4; d < 400; d += 4) for (let i = 0; i < 16; i++) { const X = x + Math.cos(i * Math.PI / 8) * d, Y = y + Math.sin(i * Math.PI / 8) * d; if (free(X, Y)) return { x: X, y: Y }; }
    return null;
  }

  // ================= the places =================
  // add({ id, name, make }): make() runs once, the first time somebody goes there, and returns
  //   { w, h, tiles, high?, spawn: {x, y}, obstacles, props, breaks, foes: [[kind, x, y]], loot, dummy?, paint(g) | ground }
  // doors belong to the table of doors, so a place can be described before it is built
  const PLACE = new Map(), DOOR = new Map();
  const add = (P) => { if (PLACE.has(P.id)) throw new Error('Two places with the same id: ' + P.id); PLACE.set(P.id, { ...P, data: null }); };
  const has = (id) => PLACE.has(id), ids = () => [...PLACE.keys()]; const nameOf = (id) => (PLACE.has(id) ? PLACE.get(id).name : null);
  function get(id) { const S = PLACE.get(id); return !S ? null : S.data || keep(S, window.NEWLOOK ? NEWLOOK.during(id, () => S.make()) : S.make()); }
  // the same, a little at a time: a place with grow() can be built while somebody plays (see prepare in game.js)
  function* raise(id) { const S = PLACE.get(id); if (!S) return null; if (S.data) return S.data; const N = window.NEWLOOK, made = S.grow ? yield* (N ? N.steps(id, S.grow()) : S.grow()) : N ? N.during(id, () => S.make()) : S.make(); return S.data || keep(S, made); }
  // dressers: whoever has something to put into places that are described elsewhere (the treasures) is called once for every place, when it is made
  const dressers = [];
  function keep(S, made) {
    const D = { id: S.id, name: S.name, high: null, obstacles: [], props: [], breaks: [], foes: [], loot: [], dummy: null, ground: null, paint: null, ...made };
    for (const f of dressers) f(D); D.walls = D.tiles.some((t) => TILES[t].wall); D.rough = D.walls || (!!D.high && D.high.some((v) => v > 0)); // flat ground without walls (Dawn Island) never pays for the new checks
    return (S.data = D);
  }

  // ================= the doors =================
  // door({ id, from, to, at, x, y, arrive: {x, y, face} … })
  //   from, to = places · at = the door you come out of on the other side (without it: the start of that place) · arrive = where you stand when you come out of THIS door
  //   walk: true + w, h = you only have to step on it (a bridge, an open road); without it you press Interact · label = the words on screen
  //   open: false = it exists but cannot be used yet, and shows nothing · lock = { quest | item | flag | level, why }
  function door(D) { if (DOOR.has(D.id)) throw new Error('Two doors with the same id: ' + D.id); const d = { open: true, walk: false, lock: null, label: 'Go through', w: 24, h: 24, at: null, ...D }; DOOR.set(d.id, d); return d; }
  const built = (id) => !!(PLACE.get(id) || {}).data; // has it been made already?
  const doorOf = (id) => DOOR.get(id) || null, doorsOf = (place) => [...DOOR.values()].filter((d) => d.from === place);
  // K = what the pirate has: { quest(id), item(id), flag(id), level }. Returns null when the door opens, or the reason why it does not
  function locked(d, K) {
    const L = d.lock; if (!d.open) return 'This way is closed.'; if (!PLACE.has(d.to)) return 'Nobody has been there yet.'; if (!L) return null;
    const ok = (L.quest == null || K.quest(L.quest)) && (L.item == null || K.item(L.item)) && (L.flag == null || K.flag(L.flag)) && (L.level == null || K.level >= L.level);
    return ok ? null : L.why || 'It is locked.';
  }
  const inside = (d, x, y) => abs(x - d.x) <= d.w / 2 && abs(y - d.y) <= d.h / 2;
  // where a pirate appears: at a door, or at the start of the place
  function arrival(id, at) { const P = get(id), d = at && DOOR.get(at), a = d && d.from === id ? d.arrive : P.spawn, s = settle(P, a.x, a.y, 9) || P.spawn; return { x: s.x, y: s.y, face: a.face || 0, door: d && d.from === id ? at : null }; }

  // everything that can be wrong, in words. tools/check_places.js and the tests read it
  function check() {
    const bad = [];
    for (const id of ids()) { const P = get(id); if (P.tiles.length !== P.w * P.h) bad.push(`${id}: the map has the wrong size`); if (P.high && P.high.some((v) => v > TOP)) bad.push(`${id}: a level above ${TOP}`); if (P.tiles.some((t) => !TILES[t])) bad.push(`${id}: unknown ground`); if (!settle(P, P.spawn.x, P.spawn.y) || !stands(tile(P, P.spawn.x, P.spawn.y))) bad.push(`${id}: you would start in a wall or in the sea`); }
    for (const d of DOOR.values()) {
      if (!PLACE.has(d.from)) { bad.push(`${d.id}: it stands in a place that does not exist (${d.from})`); continue; } if (!PLACE.has(d.to)) { if (d.open) bad.push(`${d.id}: it leads nowhere (${d.to})`); continue; }
      const o = d.at && DOOR.get(d.at); if (d.at && !o) bad.push(`${d.id}: the door ${d.at} does not exist`); if (o && o.from !== d.to) bad.push(`${d.id}: the door ${d.at} is not in ${d.to}`); if (o && o.to !== d.from && !o.moves) bad.push(`${d.id}: ${d.at} does not lead back`); // moves: it leads now here, now there (the gangplank of a ship)
      if (!d.arrive) bad.push(`${d.id}: no arrival point`); else { const P = get(d.from), s = settle(P, d.arrive.x, d.arrive.y, 9); if (!s || s.x !== d.arrive.x || s.y !== d.arrive.y) bad.push(`${d.id}: you would come out inside something`); if (d.walk && inside(d, d.arrive.x, d.arrive.y)) bad.push(`${d.id}: you would come out on the door itself`); }
    }
    return bad;
  }

  // a small map drawn with letters. key = { letter: [ground, level] }
  function sketch(rows, key) { const h = rows.length, w = rows[0].length, tiles = new Uint8Array(w * h), high = new Uint8Array(w * h); rows.forEach((r, y) => { if (r.length !== w) throw new Error(`Row ${y} has ${r.length} letters instead of ${w}`); [...r].forEach((c, x) => { const k = key[c]; if (!k) throw new Error('Unknown letter ' + c); tiles[y * w + x] = k[0]; high[y * w + x] = k[1] || 0; }); }); return { w, h, tiles, high }; }

  return { dressers, TS, T, TILES, TOP, cell, kindAt, tile, levelAt, stands, join, reach, body, clear, settle, add, has, ids, nameOf, get, raise, door, doorOf, doorsOf, built, locked, inside, arrival, check, sketch };
})();
