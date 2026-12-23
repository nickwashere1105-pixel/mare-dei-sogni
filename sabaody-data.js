// Sabaody Archipelago: the facts of the island. Its shapes are in sabaody.js. Check it with: node tools/check_sabaody.js
'use strict';
window.SABAODY = (() => {
  // DISTRICTS: from, to = first and last grove. mood = what the place must say without a label (Step 5)
  const DISTRICTS = {
    lawless: { name: 'Lawless District', from: 1, to: 29, mood: 'dangerous, crowded, unpredictable' },
    amusement: { name: 'Amusement District', from: 30, to: 39, mood: 'colourful, cheerful, with a dangerous reputation behind it' },
    tourist: { name: 'Tourist District', from: 40, to: 49, mood: 'lively, commercial' },
    shipyard: { name: 'Shipping and Shipyard District', from: 50, to: 59, mood: 'busy, industrial' },
    marine: { name: 'Marine District', from: 60, to: 69, mood: 'orderly, fortified, intimidating' },
    hotel: { name: 'Hotel District', from: 70, to: 79, mood: 'peaceful, luxurious' },
  };

  // LANDMARKS: the groves that have a name. Add one here and it appears on its grove.
  // sure: true = fixed by the roadmap · false = from the manga according to the fan wiki, optional, to confirm before it is built
  const LANDMARKS = {
    1: { id: 'auction', name: 'Human Auctioning House', sure: true },
    8: { id: 'hounds', name: 'Hound Pets hideout', sure: true },
    13: { id: 'bar', name: 'Shakky’s Rip-off Bar', sure: true },
    22: { id: 'humanshop', name: 'Human shop', sure: false },
    24: { id: 'restaurant', name: 'Restaurant', sure: false },
    27: { id: 'port', name: 'Port', sure: true },
    30: { id: 'mall', name: 'Shopping mall', sure: false },
    33: { id: 'dome', name: 'Sabao Dome', sure: true },
    35: { id: 'graman', name: 'Graman shop', sure: false },
    42: { id: 'fishmonger', name: 'Fishmonger', sure: false },
    66: { id: 'base', name: 'Marine base', sure: true },
  };

  // CHART: where the groves lie, read from the map of the archipelago shown in the series. x goes east, y goes south; only the relations matter.
  // Each round is a group of ten groves (0 = 1-9). BRIDGES are the crossings drawn on that map: established geography, nothing may be added here
  const CHART = { 0: [583, 790], 10: [545, 550], 20: [250, 365], 30: [560, 220], 40: [880, 330], 50: [900, 675], 60: [565, 1010], 70: [200, 715] };
  const BRIDGES = [[20, 30], [20, 10], [20, 70], [30, 10], [30, 40], [40, 50], [50, 10], [50, 0], [50, 60], [10, 0], [10, 70], [0, 70], [0, 60], [70, 60]];

  // SECTIONS: the maps you really walk on, one loaded at a time. Every grove belongs to exactly one.
  // links = where its bridges go · first: true = needed by the main route of the roadmap · spot = its place on the chart, when it is only a part of a round
  // Two sections may be linked only if the chart has a crossing between their groves, or if they were cut out of the same round to keep the maps small (that is gameplay, not geography: see kind())
  // A grove that deserves its own scene later: take it out of its range, give it a new section, and link the two.
  const SECTIONS = {
    'sab-shore': { name: 'Arrival Shore', district: 'tourist', groves: [[41, 42]], links: ['sab-tourist'], first: true, spot: [985, 340] }, // the outer coast, where the sea is open: the ship on the chart lies east of the forties
    'sab-tourist': { name: 'Tourist District', district: 'tourist', groves: [[40, 40], [43, 49]], links: ['sab-shore', 'sab-park', 'sab-yard', 'sab-road'], first: true, spot: [850, 330] },
    'sab-road': { name: 'Grove 50: the quay road', district: 'shipyard', groves: [[50, 50]], links: ['sab-tourist', 'sab-yard', 'sab-grove13'], first: true, spot: [780, 640] }, // the northern tip of the fifties: the road from the forties to the tens
    'sab-grove13': { name: 'Grove 13: Abandoned District', district: 'lawless', groves: [[13, 13]], links: ['sab-bar', 'sab-road'], first: true, spot: [690, 480] }, // Shakky’s grove, on the eastern side of the tens. Kizuna arrives here (grove13.js)
    'sab-bar': { name: 'Lawless groves: around the bar', district: 'lawless', groves: [[8, 12], [14, 21]], links: ['sab-auction', 'sab-port', 'sab-park', 'sab-yard', 'sab-hotel', 'sab-grove13'], first: true, spot: [530, 570] },
    'sab-auction': { name: 'Lawless groves: the auction house', district: 'lawless', groves: [[1, 7]], links: ['sab-bar', 'sab-yard', 'sab-hotel', 'sab-marine'], first: true },
    'sab-port': { name: 'Lawless groves: the port', district: 'lawless', groves: [[22, 29]], links: ['sab-bar', 'sab-park', 'sab-hotel'], first: false },
    'sab-park': { name: 'Sabaody Park', district: 'amusement', groves: [[30, 39]], links: ['sab-tourist', 'sab-port', 'sab-bar'], first: true },
    'sab-yard': { name: 'Shipyard and coating docks', district: 'shipyard', groves: [[51, 59]], links: ['sab-tourist', 'sab-bar', 'sab-auction', 'sab-marine', 'sab-road'], first: true, spot: [850, 760] },
    'sab-marine': { name: 'Marine district', district: 'marine', groves: [[60, 69]], links: ['sab-yard', 'sab-auction', 'sab-hotel'], first: true },
    'sab-hotel': { name: 'Hotel town', district: 'hotel', groves: [[70, 79]], links: ['sab-port', 'sab-bar', 'sab-auction', 'sab-marine'], first: false },
  };
  // the rounds a section has groves in, its place on the chart, and what a link is: 'chart' = a crossing of the map, 'split' = one round cut in two, null = it contradicts the map
  const rounds = (id) => [...new Set(SECTIONS[id].groves.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => Math.floor((a + i) / 10) * 10)))];
  const spot = (id) => { const s = SECTIONS[id], R = rounds(id); return s.spot || [0, 1].map((k) => R.reduce((n, r) => n + CHART[r][k], 0) / R.length); };
  const kind = (a, b) => { const A = rounds(a), B = rounds(b); return BRIDGES.some(([p, q]) => (A.includes(p) && B.includes(q)) || (A.includes(q) && B.includes(p))) ? 'chart' : A.some((r) => B.includes(r)) ? 'split' : null; };

  // SHOPS: which houses can be entered. door = the tile in front of the entrance of a building of that section (see HOUSES in sabaody.js), category = what it sells (shops.js), lock as for a door
  // The other houses stay closed. A new shop: choose a house, write a line. refresh: hours changes how often this one restocks
  const SHOPS = [
    { id: 'sab-sword', section: 'sab-tourist', door: [39, 34], category: 'sword', label: 'Enter the sword shop', looks: [[3, 7, 'A straw dummy, cut clean through. The cut is older than the shop.'], [20, 7, 'Blades waiting to be polished. Each has a paper tag with a name on it.']] },
    { id: 'sab-weapon', section: 'sab-tourist', door: [97, 34], category: 'weapon', label: 'Enter the weapon shop', lock: { level: 3, why: 'A voice behind the door: “Come back when you look less like trouble for yourself. Level 3.”' }, looks: [[3, 10, 'A target full of holes. The best shot missed the middle by a hair.']] },
    { id: 'sab-medical', section: 'sab-tourist', door: [15, 34], category: 'medical', label: 'Enter the medical shop', looks: [[3, 10, 'Jars of dried roots. The biggest label says: NOT for tea.']] },
    { id: 'sab-general', section: 'sab-tourist', door: [68, 51], category: 'general', label: 'Enter the general store', looks: [[20, 10, 'Souvenir bubbles in a box. The box is empty: they have all popped.']] },
    { id: 'sab-materials', section: 'sab-tourist', door: [15, 51], category: 'materials', label: 'Enter the materials shop', looks: [[3, 10, 'Planks sorted by the sound they make when you knock on them.']] },
    { id: 'sab-clothing', section: 'sab-tourist', door: [39, 51], category: 'clothing', label: 'Enter the clothing shop', looks: [[20, 10, 'A mirror. You look exactly as dangerous as you feel.']] },
  ];

  // BOAT: the ship on the shore of Dawn Island that brings you here. false = nobody can reach Sabaody, and Dawn Island has no ship
  const BOAT = true;

  // Positions are always in tiles, inside their section.
  // PEOPLE  { id, name, section, x, y, talk, from, to }       from, to = story step in which they are there (Step 8)
  // FOES    { id, section, kind, x, y, area, from, to }       kind = a key of COMBAT.ENEMIES (Step 9)
  // TRIGGERS{ id, section, x, y, r, when, does }              zones that move a quest forward (Step 10)
  // DOORS   the same fields as PLACES.door in places.js: { id, from, to, at, x, y, w, h, walk, arrive, label, open, lock }   (Step 7)
  const PEOPLE = [], TRIGGERS = [], F = (id, section, kind, x, y) => ({ id, section, kind, x, y });
  // the greybox has only enemies that already existed, to try the streets. The real ones come with Step 9
  const FOES = [F('shore-1', 'sab-shore', 'scamp', 85, 36), F('shore-2', 'sab-shore', 'scamp', 37, 34), F('shore-3', 'sab-shore', 'marine', 16, 23), F('shore-4', 'sab-shore', 'marine', 23, 42),
    F('tour-1', 'sab-tourist', 'scamp', 25, 26), F('tour-2', 'sab-tourist', 'marine', 48, 31), F('tour-3', 'sab-tourist', 'marine', 76, 48), F('tour-4', 'sab-tourist', 'scamp', 104, 48), F('tour-5', 'sab-tourist', 'scamp', 86, 19), F('tour-6', 'sab-tourist', 'marine', 60, 65), F('tour-7', 'sab-tourist', 'marine', 24, 56)];
  const W = -Math.PI / 2, E = 0, X = Math.PI, away = (id, to, x, y, w, h, arrive) => ({ id, from: 'sab-tourist', to, at: null, x, y, w, h, walk: true, label: '', open: false, arrive });
  const DOORS = [
    { id: 'dawn-ship', from: 'dawn', to: 'sab-shore', at: 'shore-ship', x: 14, y: 33.5, arrive: { x: 15.4, y: 33.5, face: E }, label: 'Sail to Sabaody Archipelago', look: 'boat' },
    { id: 'shore-ship', from: 'sab-shore', to: 'dawn', at: 'dawn-ship', x: 75, y: 65, arrive: { x: 75, y: 63.4, face: W }, label: 'Sail back to Dawn Island', look: 'plank' },
    { id: 'shore-tourist', from: 'sab-shore', to: 'sab-tourist', at: 'tourist-shore', x: 0, y: 32, w: 1, h: 6, walk: true, label: '', arrive: { x: 4, y: 32, face: E } },
    { id: 'tourist-shore', from: 'sab-tourist', to: 'sab-shore', at: 'shore-tourist', x: 119, y: 39.5, w: 1, h: 7, walk: true, label: '', arrive: { x: 115, y: 39.5, face: X } },
    // the other bridges of the master map. They open when their section exists: write the door on the other side, its id in `at`, and take away `open: false`
away('tourist-park', 'sab-park', 0, 39.5, 1, 7, { x: 5, y: 39.5, face: E }),
    // over the southern bridge to grove 50, and from there north into grove 13
    { id: 'tourist-road', from: 'sab-tourist', to: 'sab-road', at: 'road-tourist', x: 59.5, y: 79, w: 7, h: 1, walk: true, label: '', arrive: { x: 59.5, y: 75, face: W } }, { id: 'road-tourist', from: 'sab-road', to: 'sab-tourist', at: 'tourist-road', x: 63.5, y: 0, w: 7, h: 1, walk: true, label: '', arrive: { x: 63.5, y: 4, face: -W } },
    { id: 'road-grove13', from: 'sab-road', to: 'sab-grove13', at: 'grove13-road', x: 19.5, y: 0, w: 7, h: 1, walk: true, label: '', arrive: { x: 19.5, y: 4, face: -W } }, { id: 'grove13-road', from: 'sab-grove13', to: 'sab-road', at: 'road-grove13', x: 61.5, y: 111, w: 7, h: 1, walk: true, label: '', arrive: { x: 61.5, y: 107, face: W } },
    { ...away('road-yard', 'sab-yard', 41.5, 57, 7, 1, { x: 41.5, y: 52, face: W }), from: 'sab-road' },
  ];

  // the 79 groves, built from the tables above: { n, district, section, landmark }
  const inside = (list, n) => list.some(([a, b]) => n >= a && n <= b);
  const GROVES = Array.from({ length: 79 }, (_, i) => {
    const n = i + 1, of = (T, ok) => Object.keys(T).find((k) => ok(T[k])) || null;
    return { n, district: of(DISTRICTS, (d) => n >= d.from && n <= d.to), section: of(SECTIONS, (s) => inside(s.groves, n)), landmark: LANDMARKS[n] || null };
  });
  const grove = (n) => GROVES[n - 1] || null;

  return { BOAT, CHART, BRIDGES, rounds, spot, kind, DISTRICTS, LANDMARKS, SECTIONS, PEOPLE, FOES, TRIGGERS, DOORS, SHOPS, GROVES, grove };
})();
